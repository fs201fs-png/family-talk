#!/usr/bin/env python3
"""가족톡 PWA 자동 검증 + 스크린샷 생성

실행:
    LD_LIBRARY_PATH=/workspace/.sysroot/usr/lib/x86_64-linux-gnu \
    PLAYWRIGHT_BROWSERS_PATH=/workspace/.pw-browsers \
    python3 family-talk/tests/run_tests.py
"""
import os
import sys
import threading
import functools
import http.server
import socketserver

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # family-talk/
SHOTS = os.path.join(ROOT, "screenshots")
FIXTURES = os.path.join(ROOT, "tests", "fixtures")
BASE_URL = "http://127.0.0.1:{port}/index.html"

CONSOLE_ERRORS = []
PAGE_ERRORS = []
CHECKS = []
MOBILE = {"width": 390, "height": 844}
DESKTOP = {"width": 1280, "height": 800}


def check(name, cond, detail=""):
    CHECKS.append((name, bool(cond), detail))
    print(("PASS  " if cond else "FAIL  ") + name + (("  · " + str(detail)) if detail else ""), flush=True)


def serve():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    httpd.daemon_threads = True
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, httpd.server_address[1]


def new_page(browser, viewport=None, scale=1, quiet=False, autoreply=False):
    ctx = browser.new_context(viewport=viewport or MOBILE, device_scale_factor=scale,
                              locale="ko-KR", timezone_id="Asia/Seoul")
    if not autoreply:
        ctx.add_init_script("try{localStorage.setItem('ft_autoreply','0')}catch(e){}")
    page = ctx.new_page()
    if not quiet:
        page.on("console", lambda m: CONSOLE_ERRORS.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: PAGE_ERRORS.append(str(e)))
    return ctx, page


def login(page, code, name, role):
    page.fill("#code-input", code)
    page.fill("#name-input", name)
    page.click('.chip[data-role="%s"]' % role)
    page.click("#join-btn")
    page.wait_for_timeout(450)


def overflow(page):
    return page.evaluate(
        "() => ({doc: document.documentElement.scrollWidth, body: document.body.scrollWidth, win: window.innerWidth})"
    )


def long_press(page, locator):
    locator.scroll_into_view_if_needed()
    box = locator.bounding_box()
    page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    page.mouse.down()
    page.wait_for_timeout(650)
    page.mouse.up()
    page.wait_for_timeout(300)


def run():
    os.makedirs(SHOTS, exist_ok=True)
    httpd, port = serve()
    base = BASE_URL.format(port=port)

    with sync_playwright() as p:
        browser = p.chromium.launch(
            env=dict(os.environ, LD_LIBRARY_PATH="/workspace/.sysroot/usr/lib/x86_64-linux-gnu"),
            args=["--no-sandbox"],
        )

        # =====================================================
        # 1. 모바일 390×844 — 로그인 게이트 → 대화방 전체 흐름
        # =====================================================
        ctx, page = new_page(browser)
        page.goto(base)
        page.wait_for_selector("#login:not([hidden])", timeout=5000)
        page.wait_for_timeout(250)

        check("로그인 화면 표시", page.is_visible("#login"), "가족 초대코드 게이트")
        check("초대코드 입력칸", page.is_visible("#code-input"))
        check("이름 입력칸", page.is_visible("#name-input"))
        check("역할 선택지 6종+직접입력", page.eval_on_selector_all("#role-chips .chip", "els => els.length") == 7)

        # 잘못된 코드 차단
        login(page, "0000", "동경", "아빠")
        check("잘못된 가족코드 차단", page.is_visible("#login-error") and page.is_hidden("#main"),
              page.inner_text("#login-error") if page.is_visible("#login-error") else "")

        # 올바른 코드 입장
        page.fill("#code-input", "1234")
        page.click("#join-btn")
        page.wait_for_selector("#main:not([hidden])", timeout=5000)
        page.wait_for_timeout(350)
        check("올바른 코드로 입장", page.is_visible("#main") and not page.is_visible("#login"))
        check("가족 탭 멤버 4명 표시", page.eval_on_selector_all("#view .member", "els => els.length") == 3,
              "나 외 가족 3명 + 나")
        check("내 프로필 카드", "동경" in page.inner_text(".me-card"))
        check("가족 초대코드 표시", "1234" in page.inner_text(".invite-card"))

        # 채팅 탭
        page.click('.tab[data-tab="chats"]')
        page.wait_for_timeout(250)
        rows = page.eval_on_selector_all(".chat-row", "els => els.length")
        check("채팅 목록(단톡방+1:1)", rows >= 3, "방 %d개" % rows)
        check("안 읽은 배지", page.eval_on_selector_all(".unread-badge", "els => els.length") >= 1)
        check("채팅 탭 배지 점", page.evaluate("() => !!document.querySelector('.tab[data-tab=chats].has-unread')"))

        # 단톡방
        page.click(".chat-row")
        page.wait_for_selector(".chat.is-open", timeout=3000)
        page.wait_for_timeout(400)
        check("가족 단톡방 열림", page.inner_text("#chat-title") == "우리 가족", page.inner_text("#chat-title"))
        check("대화 메시지 불러오기", page.eval_on_selector_all("#messages .msg", "els => els.length") >= 8,
              "%d개" % page.eval_on_selector_all("#messages .msg", "els => els.length"))
        check("날짜 구분선", page.eval_on_selector_all(".date-divider", "els => els.length") >= 2)
        check("읽음 숫자(1) 표시", "1" in page.inner_text("#messages .msg--mine .msg__unread"))
        check("공지 고정 배너", page.is_visible("#pin-banner") and "할머니 생신" in page.inner_text("#pin-text"))
        check("이모티콘 말풍선", page.eval_on_selector_all(".bubble--sticker svg", "els => els.length") >= 1)

        # 텍스트 전송
        page.fill("#msg-input", "테스트 메시지입니다")
        page.click("#btn-send")
        page.wait_for_timeout(350)
        check("텍스트 전송", "테스트 메시지입니다" in page.inner_text("#messages"))
        check("보낸 뒤 입력창 비움", page.input_value("#msg-input") == "")

        # 답장(인용)
        target = page.locator("#messages .bubble", has_text="저녁엔 집에서 떡볶이")
        long_press(page, target)
        check("길게 눌러 메시지 메뉴", page.is_visible("#action-sheet") and page.is_visible("#action-list"))
        page.click('[data-action="reply"]')
        page.wait_for_timeout(250)
        check("답장 표시줄", page.is_visible("#reply-bar"))
        page.fill("#msg-input", "네, 떡볶이 좋아요!")
        page.click("#btn-send")
        page.wait_for_timeout(350)
        quotes = page.eval_on_selector_all(".quote", "els => els.map(e => e.innerText)")
        check("답장(인용) 말풍선", any("떡볶이" in q for q in quotes), quotes[-1] if quotes else "")

        # 삭제
        target_del = page.locator("#messages .bubble", has_text="테스트 메시지입니다")
        long_press(page, target_del)
        page.click('[data-action="delete"]')
        page.wait_for_timeout(400)
        check("메시지 삭제", "삭제된 메시지입니다" in page.inner_text("#messages"))

        # 공지 고정
        target2 = page.locator("#messages .bubble", has_text="그럼 9시 전에")
        long_press(page, target2)
        page.click('[data-action="pin"]')
        page.wait_for_timeout(350)
        check("공지로 고정", page.is_visible("#pin-banner") and "9시 전에" in page.inner_text("#pin-text"),
              page.inner_text("#pin-text"))

        # 이모티콘
        page.click("#btn-sticker")
        page.wait_for_timeout(250)
        check("이모티콘 팩 8종", page.eval_on_selector_all(".sticker-btn", "els => els.length") == 8)
        before = page.eval_on_selector_all(".bubble--sticker", "els => els.length")
        page.click(".sticker-btn")
        page.wait_for_timeout(350)
        after = page.eval_on_selector_all(".bubble--sticker", "els => els.length")
        check("이모티콘 전송", after == before + 1, "%d → %d" % (before, after))

        # 사진 첨부
        photo = os.path.join(FIXTURES, "test-photo.png")
        page.set_input_files("#photo-input", photo)
        page.wait_for_timeout(900)
        photo_count = page.eval_on_selector_all('#messages img[src^="data:image/jpeg"]', "els => els.length")
        loaded = page.evaluate(
            """() => { const imgs = [...document.querySelectorAll('#messages img[src^="data:image/jpeg"]')];
                       return imgs.length > 0 && imgs[imgs.length-1].naturalWidth > 0; }"""
        )
        check("사진 첨부·캔버스 리사이즈", photo_count >= 1 and loaded,
              "dataURL 사진 %d장, 로드 %s" % (photo_count, loaded))
        size_kb = page.evaluate(
            """() => { const imgs = [...document.querySelectorAll('#messages img[src^="data:image/jpeg"]')];
                       const s = imgs[imgs.length-1].src; return Math.round((s.length*3/4)/1024); }"""
        )
        check("사진 용량 최적화(<400KB)", size_kb < 400, "%dKB" % size_kb)

        # 1:1 대화
        page.click("#chat-back")
        page.wait_for_timeout(450)
        page.click('.tab[data-tab="family"]')
        page.wait_for_timeout(250)
        first_name = page.inner_text(".member .member__name")
        page.click(".member .chat-open")
        page.wait_for_selector(".chat.is-open", timeout=3000)
        page.wait_for_timeout(350)
        check("가족 목록에서 1:1 대화", page.inner_text("#chat-title") == first_name,
              "%s ↔ 나" % first_name)
        page.fill("#msg-input", "1:1 대화 테스트")
        page.click("#btn-send")
        page.wait_for_timeout(350)
        check("1:1 메시지 전송", "1:1 대화 테스트" in page.inner_text("#messages"))

        # 앨범
        page.click("#chat-back")
        page.wait_for_timeout(450)
        page.click('.tab[data-tab="album"]')
        page.wait_for_timeout(350)
        albums = page.eval_on_selector_all(".album-cell", "els => els.length")
        check("앨범 탭 사진 모아보기", albums >= 4, "%d장" % albums)
        page.click(".album-cell")
        page.wait_for_timeout(300)
        check("사진 크게 보기", page.is_visible("#lightbox"))
        page.click("#lightbox-close")
        page.wait_for_timeout(200)

        # 설정 — 초대코드 변경 / 멤버 목록
        page.click('.tab[data-tab="family"]')
        page.wait_for_timeout(200)
        page.click('.appbar [data-act="open-settings"]')
        page.wait_for_timeout(350)
        check("설정 시트 열림", page.is_visible("#settings-sheet"))
        check("설정 멤버 목록", page.eval_on_selector_all(".set-member", "els => els.length") == 4)
        page.click('[data-act="edit-code"]')
        page.fill("#set-code-input", "5678")
        page.click('[data-act="save-code"]')
        page.wait_for_timeout(350)
        check("가족 초대코드 변경", page.inner_text("#set-code-value") == "5678",
              page.inner_text("#set-code-value"))
        page.click('#settings-sheet [data-close-sheet]')
        page.wait_for_timeout(300)

        # 새로고침해도 로그인 세션 유지
        page.reload()
        page.wait_for_timeout(700)
        check("새로고침 후 세션 유지", page.is_visible("#main"))

        # 게이트 유지 확인: 세션 비우고 다시 로그인
        page.evaluate("sessionStorage.clear()")
        page.reload()
        page.wait_for_selector("#login:not([hidden])", timeout=5000)
        page.wait_for_timeout(300)
        login(page, "1234", "동경", "아빠")
        check("코드 변경 후 옛 코드 차단", page.is_visible("#login-error") and page.is_hidden("#main"))
        login(page, "5678", "동경", "아빠")
        check("새 코드로 재입장", page.is_visible("#main"))

        # 가로 오버플로 (모바일)
        sizes = overflow(page)
        check("모바일 가로 오버플로 0px", sizes["doc"] <= sizes["win"] and sizes["body"] <= sizes["win"], sizes)

        ctx.close()

        # =====================================================
        # 2. 멀티탭 실시간 동기화 (BroadcastChannel + localStorage)
        # =====================================================
        ctx2, p1 = new_page(browser)
        p1.goto(base)
        p1.wait_for_selector("#login:not([hidden])", timeout=5000)
        login(p1, "1234", "동경", "아빠")
        p1.wait_for_timeout(300)
        p1.click('.tab[data-tab="chats"]')
        p1.click(".chat-row")
        p1.wait_for_selector(".chat.is-open", timeout=3000)

        p2 = ctx2.new_page()
        p2.goto(base)
        p2.wait_for_selector("#login:not([hidden])", timeout=5000)
        login(p2, "1234", "미숙", "엄마")
        p2.wait_for_timeout(300)
        p2.click('.tab[data-tab="chats"]')
        p2.click(".chat-row")
        p2.wait_for_selector(".chat.is-open", timeout=3000)

        p1.fill("#msg-input", "멀티탭 실시간 확인")
        p1.click("#btn-send")
        try:
            p2.wait_for_selector("#messages :text('멀티탭 실시간 확인')", timeout=4000)
            synced = True
        except Exception:
            synced = False
        check("다른 탭 실시간 동기화", synced)
        p1.fill("#msg-input", "탭2에서 답장")
        p1.click("#btn-send")
        p2.wait_for_timeout(400)
        p2.fill("#msg-input", "탭1에 보이는 답장")
        p2.click("#btn-send")
        try:
            p1.wait_for_selector("#messages :text('탭1에 보이는 답장')", timeout=4000)
            back = True
        except Exception:
            back = False
        check("양방향 실시간 동기화", back)
        ctx2.close()

        # =====================================================
        # 3. 데스크톱 1280×800
        # =====================================================
        ctx3, d = new_page(browser, viewport=DESKTOP)
        d.goto(base)
        d.wait_for_selector("#login:not([hidden])", timeout=5000)
        d.wait_for_timeout(300)
        check("데스크톱 로그인 렌더", d.is_visible("#login"))
        login(d, "1234", "동경", "아빠")
        d.wait_for_timeout(350)
        sizes = overflow(d)
        check("데스크톱 가로 오버플로 0px", sizes["doc"] <= sizes["win"] and sizes["body"] <= sizes["win"], sizes)
        d.click('.tab[data-tab="chats"]')
        d.click(".chat-row")
        d.wait_for_selector(".chat.is-open", timeout=3000)
        d.wait_for_timeout(2600)
        sizes = overflow(d)
        check("데스크톱 채팅 오버플로 0px", sizes["doc"] <= sizes["win"] and sizes["body"] <= sizes["win"], sizes)
        d.screenshot(path=os.path.join(SHOTS, "_desktop-chatroom.png"))

        # PWA
        manifest_ok = d.evaluate(
            """async () => { const r = await fetch('manifest.webmanifest'); const j = await r.json();
                 return r.ok && j.icons.length >= 3 && j.display === 'standalone'; }"""
        )
        check("PWA manifest", manifest_ok)
        sw = d.evaluate("async () => { const r = await navigator.serviceWorker.getRegistrations(); return r.length; }")
        check("서비스 워커 등록", sw >= 1, "등록 %d개" % sw)
        ctx3.close()

        # =====================================================
        # 3-1. 가족 자동 응답 시뮬레이션 (데모)
        # =====================================================
        ctx4, ar = new_page(browser, autoreply=True)
        ar.goto(base)
        ar.wait_for_selector("#login:not([hidden])", timeout=5000)
        login(ar, "1234", "동경", "아빠")
        ar.click('.tab[data-tab="chats"]')
        ar.click(".chat-row")
        ar.wait_for_selector(".chat.is-open", timeout=3000)
        ar.fill("#msg-input", "자동 응답 테스트")
        ar.click("#btn-send")
        ar.wait_for_timeout(4800)
        last = ar.evaluate("() => { const s = FT.state.messages; const m = s[s.length-1]; return {sender: m.senderId, me: FT.myId(), text: m.text}; }")
        check("가족 자동 응답 시뮬레이션", last["sender"] != last["me"] and last["text"], last.get("text"))
        ctx4.close()

        # =====================================================
        # 3-2. 직접 입력 역할 + Firebase 미설정 시 안전한 폴백
        # =====================================================
        ctx5 = browser.new_context(viewport=MOBILE, locale="ko-KR")
        ctx5.add_init_script("""window.FT_CONFIG = { MODE: 'firebase', FAMILY_CODE: '1234', firebaseConfig: {} };
                                try { localStorage.setItem('ft_autoreply','0'); } catch(e) {} """)
        fb = ctx5.new_page()
        fb.on("pageerror", lambda e: PAGE_ERRORS.append(str(e)))
        fb.on("console", lambda m: CONSOLE_ERRORS.append(m.text) if m.type == "error" else None)
        fb.goto(base)
        fb.wait_for_selector("#login:not([hidden])", timeout=5000)
        fb.fill("#code-input", "1234")
        fb.fill("#name-input", "삼촌")
        fb.click('.chip[data-role="직접 입력"]')
        fb.fill("#role-custom", "삼촌")
        fb.click("#join-btn")
        fb.wait_for_timeout(900)
        check("직접 입력 역할로 입장", fb.is_visible("#main") and "삼촌" in fb.inner_text(".me-card"))
        fb.click('.appbar [data-act="open-settings"]')
        fb.wait_for_timeout(400)
        body_text = fb.inner_text("#settings-body")
        check("Firebase 미설정 시 데모 폴백", "Firebase 연결에 실패" in body_text, "경고 표시")
        ctx5.close()

        # =====================================================
        # 4. 스크린샷 (390×844, 2배 해상도)
        # =====================================================
        sc_ctx, sc = new_page(browser, viewport=MOBILE, scale=2, quiet=True)
        sc.goto(base)
        sc.wait_for_selector("#login:not([hidden])", timeout=5000)
        sc.wait_for_timeout(500)
        sc.screenshot(path=os.path.join(SHOTS, "01-login.png"))
        print("saved 01-login.png", flush=True)

        login(sc, "1234", "동경", "아빠")
        sc.wait_for_timeout(2600)  # 입장 토스트가 사라진 뒤 촬영
        sc.screenshot(path=os.path.join(SHOTS, "03a-family.png"))
        sc.click('.tab[data-tab="chats"]')
        sc.wait_for_timeout(450)
        sc.screenshot(path=os.path.join(SHOTS, "03b-chats.png"))
        sc.click(".chat-row")
        sc.wait_for_selector(".chat.is-open", timeout=3000)
        sc.wait_for_timeout(700)
        sc.evaluate("""() => { const box = document.querySelector('#messages');
                     const divs = box.querySelectorAll('.date-divider');
                     const target = divs[divs.length - 1];
                     if (target) {
                       box.scrollTop += target.getBoundingClientRect().top - box.getBoundingClientRect().top - 8;
                     } }""")
        sc.wait_for_timeout(900)
        sc.screenshot(path=os.path.join(SHOTS, "02-chatroom.png"))
        print("saved 02-chatroom.png, 03a/03b", flush=True)
        sc_ctx.close()
        browser.close()

    httpd.shutdown()

    # 03-family-list.png = 가족 목록 + 채팅 목록 나란히
    try:
        from PIL import Image, ImageDraw

        a = Image.open(os.path.join(SHOTS, "03a-family.png")).convert("RGB")
        b = Image.open(os.path.join(SHOTS, "03b-chats.png")).convert("RGB")

        def rounded(im, radius=40):
            mask = Image.new("L", im.size, 0)
            ImageDraw.Draw(mask).rounded_rectangle([0, 0, im.size[0] - 1, im.size[1] - 1], radius=radius, fill=255)
            out = Image.new("RGB", im.size, (255, 255, 255))
            out.paste(im, (0, 0), mask)
            return out

        a, b = rounded(a), rounded(b)
        pad, gap = 28, 28
        w = pad + a.width + gap + b.width + pad
        h = pad + a.height + pad
        canvas = Image.new("RGB", (w, h), (226, 231, 237))
        canvas.paste(a, (pad, pad))
        canvas.paste(b, (pad + a.width + gap, pad))
        canvas.save(os.path.join(SHOTS, "03-family-list.png"), optimize=True)
        print("saved 03-family-list.png (composite)", flush=True)
    except Exception as exc:  # noqa: BLE001
        print("composite failed:", exc, flush=True)

    # =====================================================
    # 결과
    # =====================================================
    print("\n" + "=" * 60)
    passed = sum(1 for _, ok, _ in CHECKS if ok)
    total = len(CHECKS)
    print("테스트 결과: %d/%d 통과" % (passed, total))
    if CONSOLE_ERRORS:
        print("콘솔 에러 %d건:" % len(CONSOLE_ERRORS))
        for e in CONSOLE_ERRORS[:10]:
            print("  -", e)
    else:
        print("콘솔 에러 0건")
    if PAGE_ERRORS:
        print("페이지 에러 %d건:" % len(PAGE_ERRORS))
        for e in PAGE_ERRORS[:10]:
            print("  -", e)
    else:
        print("페이지 에러 0건")
    check("콘솔 에러 0건", not CONSOLE_ERRORS, CONSOLE_ERRORS[:3])
    check("페이지 에러 0건", not PAGE_ERRORS, PAGE_ERRORS[:3])

    passed = sum(1 for _, ok, _ in CHECKS if ok)
    total = len(CHECKS)
    print("최종: %d/%d" % (passed, total))
    return 0 if passed == total else 1


if __name__ == "__main__":
    sys.exit(run())
