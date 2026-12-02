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
    # 로컬 테스트는 항상 데모 모드로 돌린다 (실제 가족 Firestore에 쓰지 않도록)
    ctx.add_init_script("""try {
        window.FT_CONFIG = Object.assign({ MODE: 'demo', FAMILY_CODE: '1234' }, window.FT_CONFIG || {});
    } catch (e) {}""")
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


def logout(page):
    """설정의 '이 기기에서 나가기'와 같은 효과 — 저장된 자동 입장 정보까지 지운다."""
    page.evaluate("() => { FT.logout(); }")
    page.reload()


DEMO_INIT = """try {
        window.FT_CONFIG = Object.assign({ MODE: 'demo', FAMILY_CODE: '1234' }, window.FT_CONFIG || {});
    } catch (e) {}"""

# 재접속 자동 입장 중 초대코드 화면이 번쩍였는지 감시 (main이 뜨기 전에 #login이 보이면 기록)
FLASH_WATCH = """
window.__ftFlash = { loginVisible: false, frames: 0 };
(function tick() {
  try {
    const l = document.querySelector('#login');
    const m = document.querySelector('#main');
    const mainShown = m && !m.hidden;
    if (l && !l.hidden && !mainShown) {
      const cs = getComputedStyle(l);
      if (cs.visibility !== 'hidden' && cs.display !== 'none' && l.getClientRects().length > 0) {
        window.__ftFlash.loginVisible = true;
      }
    }
  } catch (e) {}
  window.__ftFlash.frames++;
  if (window.__ftFlash.frames < 900) requestAnimationFrame(tick);
})();
"""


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

        # --- 원탭 초대 공유 (가족 탭) ---
        check("가족 탭 초대카드 복사·공유 버튼 2개",
              page.eval_on_selector_all(".invite-card__actions .btn", "els => els.length") == 2,
              page.eval_on_selector_all(".invite-card__actions .btn", "els => els.map(e => e.innerText.trim())"))
        check("가족 탭 공유 버튼 라벨",
              "공유" in page.inner_text('.invite-card [data-act="share-invite"]'),
              page.inner_text('.invite-card [data-act="share-invite"]').strip())
        geo = page.evaluate("""() => {
            const card = document.querySelector('.invite-card');
            const copy = card.querySelector('[data-act="copy-code"]');
            const share = card.querySelector('[data-act="share-invite"]');
            const c = copy.getBoundingClientRect(), s = share.getBoundingClientRect();
            const cr = card.getBoundingClientRect();
            return {sameRow: Math.abs(c.top - s.top) < 2, order: c.left < s.left,
                    inside: s.right <= cr.right + 0.5 && c.left >= cr.left - 0.5,
                    overlap: c.right > s.left + 0.5, shareRight: Math.round(s.right), cardRight: Math.round(cr.right)};
        }""")
        check("복사·공유 버튼 한 줄에 안 겹침(390px)",
              geo["sameRow"] and geo["order"] and not geo["overlap"] and geo["inside"], geo)

        # navigator.share 호출 (모바일 공유 시트)
        page.evaluate("""() => { window.__shares = [];
            navigator.share = (data) => { window.__shares.push(data); return Promise.resolve(); }; }""")
        page.click('.invite-card [data-act="share-invite"]')
        page.wait_for_timeout(350)
        share_arg = page.evaluate("() => (window.__shares || [])[0] || null")
        check("공유 버튼 → navigator.share 호출",
              bool(share_arg) and share_arg.get("title") == "우리 가족톡 초대",
              share_arg and share_arg.get("title"))
        check("공유 문구에 현재 초대코드",
              bool(share_arg) and "1234" in share_arg.get("text", ""),
              (share_arg or {}).get("text", "").replace("\n", " ")[:60])
        check("공유 URL = 라이브 주소",
              bool(share_arg) and share_arg.get("url") == "https://fs201fs-png.github.io/family-talk/",
              (share_arg or {}).get("url"))

        # navigator.share 미지원(PC 등) → 클립보드 폴백 + 안내 토스트
        page.evaluate("""() => { window.__copies = [];
            navigator.share = undefined;
            navigator.clipboard.writeText = (t) => { window.__copies.push(t); return Promise.resolve(); }; }""")
        page.click('.invite-card [data-act="share-invite"]')
        page.wait_for_timeout(400)
        copied = page.evaluate("() => (window.__copies || [])[0] || ''")
        check("share 미지원 → 클립보드 폴백",
              "1234" in copied and "https://fs201fs-png.github.io/family-talk/" in copied,
              copied.replace("\n", " ")[:70])
        check("폴백 안내 토스트",
              page.is_visible("#toast") and "초대 문구를 복사했어요" in page.inner_text("#toast"),
              page.inner_text("#toast"))

        # 공유 취소(AbortError)는 조용히 무시
        page.evaluate("""() => { window.__copies = [];
            navigator.share = () => Promise.reject(new DOMException('cancel', 'AbortError')); }""")
        page.click('.invite-card [data-act="share-invite"]')
        page.wait_for_timeout(450)
        check("공유 취소는 복사로 넘어가지 않음",
              page.evaluate("() => (window.__copies || []).length") == 0)

        # 공유 실패(취소 아님) → 클립보드 폴백
        page.evaluate("""() => { window.__copies = [];
            navigator.share = () => Promise.reject(new DOMException('blocked', 'NotAllowedError')); }""")
        page.click('.invite-card [data-act="share-invite"]')
        page.wait_for_timeout(450)
        fail_copy = page.evaluate("() => (window.__copies || [])[0] || ''")
        check("공유 실패 오류 → 클립보드 폴백",
              "1234" in fail_copy and "family-talk" in fail_copy, fail_copy.replace("\n", " ")[:60])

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

        # --- 원탭 초대 공유 (설정) ---
        check("설정 초대코드 복사·공유 버튼 2개",
              page.eval_on_selector_all(".set-code__actions .btn", "els => els.length") == 2,
              page.eval_on_selector_all(".set-code__actions .btn", "els => els.map(e => e.innerText.trim())"))
        geo2 = page.evaluate("""() => {
            const box = document.querySelector('.set-code');
            const copy = box.querySelector('[data-act="copy-code"]');
            const share = box.querySelector('[data-act="share-invite"]');
            const c = copy.getBoundingClientRect(), s = share.getBoundingClientRect();
            const br = box.getBoundingClientRect();
            return {sameRow: Math.abs(c.top - s.top) < 2, order: c.left < s.left,
                    inside: s.right <= br.right + 0.5,
                    overlap: c.right > s.left + 0.5, shareRight: Math.round(s.right), boxRight: Math.round(br.right)};
        }""")
        check("설정 복사·공유 버튼 한 줄에 안 겹침(390px)",
              geo2["sameRow"] and geo2["order"] and not geo2["overlap"] and geo2["inside"], geo2)
        page.evaluate("""() => { window.__shares = [];
            navigator.share = (data) => { window.__shares.push(data); return Promise.resolve(); }; }""")
        page.click('#settings-body [data-act="share-invite"]')
        page.wait_for_timeout(350)
        s_arg = page.evaluate("() => (window.__shares || [])[0] || null")
        check("설정에서도 공유 시트 호출",
              bool(s_arg) and "1234" in s_arg.get("text", "") and
              s_arg.get("url") == "https://fs201fs-png.github.io/family-talk/",
              s_arg and s_arg.get("text", "").replace("\n", " ")[:50])
        set_overflow = overflow(page)
        check("설정 시트 가로 오버플로 0px",
              set_overflow["doc"] <= set_overflow["win"] and set_overflow["body"] <= set_overflow["win"],
              set_overflow)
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
        logout(page)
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
        # 1-2. 가족 페이 · 링크·파일 공유 · 가족 캘린더
        # =====================================================
        ctx6, pp = new_page(browser)
        ctx6.grant_permissions(["clipboard-read", "clipboard-write"])
        pp.goto(base)
        pp.wait_for_selector("#login:not([hidden])", timeout=5000)
        login(pp, "1234", "동경", "아빠")
        pp.wait_for_timeout(400)

        tabs = pp.eval_on_selector_all(".tab", "els => els.map(e => e.getAttribute('data-tab'))")
        check("하단 탭 5개(가족·채팅·페이·캘린더·앨범)",
              tabs == ["family", "chats", "pay", "calendar", "album"], tabs)

        # --- 페이 탭 ---
        pp.click('.tab[data-tab="pay"]')
        pp.wait_for_timeout(350)
        legal = pp.inner_text(".pay-legal")
        check("페이 법적 고지(기록부·비 전자금융)", "기록부" in legal and "전자금융거래" in legal, legal[:40])
        check("페이 잔액 카드", "내 가족 페이 잔액" in pp.inner_text(".pay-hero"),
              pp.inner_text(".pay-hero__amount"))
        check("이번 달 받은/보낸 요약",
              "이번 달 받은 돈" in pp.inner_text(".pay-hero__month") and
              "이번 달 보낸 돈" in pp.inner_text(".pay-hero__month"))
        check("빠른 액션 3버튼", pp.eval_on_selector_all(".pay-action", "e => e.length") == 3)
        check("거래 내역 목록", pp.eval_on_selector_all(".pay-item", "e => e.length") >= 2,
              "%d건" % pp.eval_on_selector_all(".pay-item", "e => e.length"))

        bal_before = pp.evaluate("() => FT.payBalance(FT.myId())")

        # --- 계좌/토스 링크 저장 ---
        pp.click('[data-act="open-account"]')
        pp.wait_for_timeout(350)
        check("송금 계좌 시트", pp.is_visible("#account-sheet"))
        pp.click('[data-type="bank"]')
        pp.fill("#acc-number", "123-456-789012")
        pp.fill("#acc-holder", "최동경")
        pp.click('[data-act="save-account"]')
        pp.wait_for_timeout(450)
        saved_acc = pp.evaluate("() => FT.payAccountOf(FT.myId())")
        check("계좌 저장", saved_acc and saved_acc.get("number") == "123-456-789012", saved_acc)
        check("페이 상단 내 계좌 표시", "123-456-789012" in pp.inner_text(".pay-account"))

        # --- 용돈 보내기 ---
        pp.click('[data-act="open-allowance"]')
        pp.wait_for_timeout(350)
        check("용돈 보내기 시트", pp.is_visible("#allowance-sheet"))
        check("금액 빠른선택 1,000/5,000/10,000", pp.eval_on_selector_all('.pay-chip[data-amount]', "e => e.length") == 3)
        pp.click('.pay-chip[data-pick="to"][data-id="m_mom"]')
        pp.wait_for_timeout(200)
        pp.click('.pay-chip[data-amount="10000"]')
        pp.wait_for_timeout(200)
        pp.click('.pay-chip[data-memo="생일 축하해 🎂"]')
        pp.wait_for_timeout(200)
        pp.click('[data-act="send-allowance"]')
        pp.wait_for_timeout(500)
        bal_after = pp.evaluate("() => FT.payBalance(FT.myId())")
        check("용돈 보내면 잔액 반영", bal_after == bal_before - 10000, "%s → %s" % (bal_before, bal_after))
        allow = pp.evaluate("""() => { const l = FT.state.payLedger.filter(e => e.kind === 'allowance');
                     const e = l[l.length - 1]; return {to: e.toId, amount: e.amount, memo: e.memo, msg: !!e.messageId}; }""")
        check("용돈 기록·봉투 메시지 생성",
              allow["to"] == "m_mom" and allow["amount"] == 10000 and allow["msg"], allow)

        # --- 미션 등록·완료 지급 ---
        pp.click('[data-act="open-mission"]')
        pp.wait_for_timeout(350)
        pp.fill("#mission-title", "설거지 도와주기")
        pp.fill("#mission-reward", "2000")
        pp.click('.pay-chip[data-pick="assignee"][data-id="m_daughter"]')
        pp.wait_for_timeout(200)
        pp.click('[data-act="add-mission"]')
        pp.wait_for_timeout(400)
        mission = pp.evaluate("""() => { const l = FT.missionsOf('open').filter(m => m.title === '설거지 도와주기');
                        return l.length ? l[0] : null; }""")
        check("미션 등록", bool(mission) and mission["reward"] == 2000, mission)
        bal_before_mission = pp.evaluate("() => FT.payBalance(FT.myId())")
        pp.click('[data-act="done-mission"][data-id="%s"]' % mission["id"])
        pp.wait_for_timeout(450)
        bal_after_mission = pp.evaluate("() => FT.payBalance(FT.myId())")
        check("미션 완료 시 자동 지급", bal_after_mission == bal_before_mission - 2000,
              "%s → %s" % (bal_before_mission, bal_after_mission))
        pp.click('#mission-sheet [data-close-sheet]')
        pp.wait_for_timeout(300)

        # --- N빵 정산 ---
        pp.click('[data-act="open-split"]')
        pp.wait_for_timeout(350)
        pp.fill("#split-total", "40000")
        pp.fill("#split-memo", "피자값 N빵")
        pp.wait_for_timeout(250)
        check("1인당 금액 자동 계산", "1인당 10,000원" in pp.inner_text("#split-body .pay-form__sum"),
              pp.inner_text("#split-body .pay-form__sum"))
        pp.click('[data-act="send-split"]')
        pp.wait_for_timeout(500)
        split = pp.evaluate("""() => { const l = FT.state.payLedger.filter(e => e.kind === 'split');
                     const e = l[l.length - 1]; return {n: e.participants.length, total: e.total,
                     paid: e.participants.filter(p => p.paidAt).length}; }""")
        check("N빵 정산 봉투 생성(4명·40,000원)",
              split["n"] == 4 and split["total"] == 40000 and split["paid"] == 1, split)

        # --- 채팅방 봉투 카드 ---
        pp.click('.tab[data-tab="chats"]')
        pp.wait_for_timeout(250)
        pp.click(".chat-row")
        pp.wait_for_selector(".chat.is-open", timeout=3000)
        pp.wait_for_timeout(600)
        check("채팅방 노란 봉투 말풍선", pp.eval_on_selector_all(".bubble--pay", "e => e.length") >= 5,
              "%d개" % pp.eval_on_selector_all(".bubble--pay", "e => e.length"))
        check("봉투 카드 금액 표시", "40,000" in pp.locator(".bubble--pay").last.inner_text(),
              pp.locator(".bubble--pay").last.inner_text()[:40])

        copy_btn = pp.locator('[data-pay-act="copy-account"]').last
        acc_value = copy_btn.get_attribute("data-acc")
        copy_btn.click()
        pp.wait_for_timeout(350)
        clip = pp.evaluate("async () => await navigator.clipboard.readText()")
        check("봉투 카드 계좌번호 원클릭 복사", clip == acc_value, "%s vs %s" % (clip, acc_value))

        # --- 토스 링크 저장 → 봉투 카드 토스 버튼 ---
        pp.click("#chat-back")
        pp.wait_for_timeout(400)
        pp.click('.tab[data-tab="pay"]')
        pp.wait_for_timeout(250)
        pp.click('[data-act="open-account"]')
        pp.wait_for_timeout(350)
        pp.click('[data-type="toss"]')
        pp.fill("#acc-url", "https://toss.me/donggyeong")
        pp.click('[data-act="save-account"]')
        pp.wait_for_timeout(450)
        check("토스 송금 링크 저장",
              pp.evaluate("() => (FT.payAccountOf(FT.myId()) || {}).url") == "https://toss.me/donggyeong")
        pp.click('.tab[data-tab="chats"]')
        pp.wait_for_timeout(250)
        pp.click(".chat-row")
        pp.wait_for_selector(".chat.is-open", timeout=3000)
        pp.wait_for_timeout(500)
        toss = pp.locator('a.pay-card__link[href^="https://toss.me/"]')
        check("봉투 카드 토스 송금 버튼", toss.count() >= 1 and toss.first.get_attribute("target") == "_blank",
              toss.first.get_attribute("href") if toss.count() else "")

        # --- 정산 완료 체크(다른 가족) ---
        logout(pp)
        pp.wait_for_selector("#login:not([hidden])", timeout=5000)
        login(pp, "1234", "미숙", "엄마")
        pp.wait_for_timeout(400)
        pp.click('.tab[data-tab="chats"]')
        pp.wait_for_timeout(250)
        pp.click(".chat-row")
        pp.wait_for_selector(".chat.is-open", timeout=3000)
        pp.wait_for_timeout(600)
        settle = pp.locator('[data-pay-act="settle"]')
        check("참여 가족 '정산 완료' 버튼", settle.count() >= 1, "버튼 %d개" % settle.count())
        if settle.count():
            settle.first.click()
            pp.wait_for_timeout(500)
            mom_paid = pp.evaluate("""() => { const l = FT.state.payLedger.filter(e => e.kind === 'split');
                            const e = l[l.length - 1];
                            const me = e.participants.find(p => p.memberId === 'm_mom'); return !!me.paidAt; }""")
            check("정산 완료 체크 저장", mom_paid)

        logout(pp)
        pp.wait_for_selector("#login:not([hidden])", timeout=5000)
        login(pp, "1234", "동경", "아빠")
        pp.wait_for_timeout(400)

        # --- 링크 카드 ---
        pp.click('.tab[data-tab="chats"]')
        pp.wait_for_timeout(250)
        pp.click(".chat-row")
        pp.wait_for_selector(".chat.is-open", timeout=3000)
        pp.wait_for_timeout(500)
        pp.fill("#msg-input", "https://www.instagram.com/p/CxAbCdEf/ 하은이 생일 사진")
        pp.click("#btn-send")
        pp.wait_for_timeout(450)
        check("인스타 링크 카드", pp.eval_on_selector_all(".bubble--link", "e => e.length") >= 1)
        badge = pp.locator(".link-card").last.locator(".link-card__badge").inner_text()
        check("Instagram 플랫폼 배지", badge == "Instagram", badge)
        last_link = pp.locator("a.link-card").last
        check("링크 카드 새 탭·noopener", last_link.get_attribute("target") == "_blank" and
              "noopener" in (last_link.get_attribute("rel") or ""), last_link.get_attribute("rel"))
        check("링크 카드 도메인 표시", "instagram.com" in last_link.inner_text(), last_link.inner_text()[:40])

        pp.fill("#msg-input", "https://blog.naver.com/family/123 엄마가 쓴 글")
        pp.click("#btn-send")
        pp.wait_for_timeout(400)
        badges = pp.eval_on_selector_all(".link-card__badge", "e => e.map(x => x.innerText)")
        check("블로그 플랫폼 배지", "블로그" in badges, badges)

        pp.fill("#msg-input", "https://youtu.be/abc123 가족 영상")
        pp.click("#btn-send")
        pp.wait_for_timeout(400)
        badges = pp.eval_on_selector_all(".link-card__badge", "e => e.map(x => x.innerText)")
        check("YouTube 플랫폼 배지", "YouTube" in badges, badges)

        # + 메뉴 '링크 공유'로 보내기(기타 → 웹 링크)
        pp.click("#btn-plus")
        pp.wait_for_timeout(350)
        attach_items = pp.inner_text("#attach-list")
        check("+ 메뉴에 링크·파일·페이·일정",
              "링크 공유" in attach_items and "파일 보내기" in attach_items and
              "가족 페이 보내기" in attach_items and "일정 만들기" in attach_items)
        check("+ 메뉴에 🛒 쿠팡 담기·🛵 배민 주문 열기",
              "쿠팡 장바구니 담기" in attach_items and "배민 공동 주문 열기" in attach_items, attach_items.replace("\n", " / "))
        pp.click('[data-attach="link"]')
        pp.wait_for_timeout(500)
        pp.fill("#link-url", "https://example.com/family-notice")
        pp.fill("#link-memo", "가족 공지 링크")
        pp.click('[data-act="send-link"]')
        pp.wait_for_timeout(450)
        badges = pp.eval_on_selector_all(".link-card__badge", "e => e.map(x => x.innerText)")
        check("기타 링크는 웹 링크 배지", "웹 링크" in badges, badges)

        # --- 파일 공유 ---
        pdf = b"%PDF-1.4\n% test family file\n" * 80
        pp.set_input_files("#file-input", {"name": "가족여행_계획.pdf", "mimeType": "application/pdf", "buffer": pdf})
        pp.wait_for_timeout(800)
        check("파일 카드 말풍선", pp.eval_on_selector_all(".bubble--file", "e => e.length") == 1)
        file_text = pp.inner_text(".bubble--file")
        check("파일명 표시", "가족여행_계획.pdf" in file_text, file_text.replace("\n", " "))
        check("확장자 배지", pp.inner_text(".file-card__badge") == "PDF")
        check("파일 용량 표시(KB)", "KB" in file_text or "B" in file_text, file_text.replace("\n", " "))
        card = pp.locator(".file-card").last
        check("파일 다운로드 속성", card.get_attribute("download") == "가족여행_계획.pdf")
        try:
            with pp.expect_download(timeout=5000) as dl:
                card.scroll_into_view_if_needed()
                card.click()
            check("파일 다운로드 동작", dl.value.suggested_filename == "가족여행_계획.pdf",
                  dl.value.suggested_filename)
        except Exception as exc:  # noqa: BLE001
            check("파일 다운로드 동작", False, str(exc)[:80])

        # 2MB 초과 제한
        pp.set_input_files("#file-input",
                           {"name": "big.zip", "mimeType": "application/zip",
                            "buffer": b"a" * (2 * 1024 * 1024 + 10)})
        pp.wait_for_timeout(700)
        check("2MB 초과 파일 제한 토스트", "2MB" in pp.inner_text("#toast"), pp.inner_text("#toast"))
        check("2MB 초과 파일은 전송 안 됨", pp.eval_on_selector_all(".bubble--file", "e => e.length") == 1)

        # --- 톡 일정 감지 ---
        notice = pp.locator(".msg", has_text="할머니 생신 식사").last
        sched_btn = notice.locator(".msg-sched")
        check("일정 감지 버튼(시드 공지)", sched_btn.count() == 1 and "일정 등록" in sched_btn.inner_text(),
              sched_btn.inner_text() if sched_btn.count() else "")
        parsed = pp.evaluate("() => FT.detectSchedule('이번 주 토요일 저녁 6시, 할머니 생신 식사 — 송도 \"한상\"에서 모여요')")
        check("한국어 일정 파싱(날짜·시간·장소)",
              parsed and parsed["time"] == "18:00" and "한상" in parsed["place"] and parsed["title"] == "할머니 생신 식사",
              parsed)
        sched_btn.click()
        pp.wait_for_timeout(600)
        registered = pp.evaluate("""() => { const e = FT.state.calendarEvents.find(x => x.sourceMessageId === 'seed_notice');
                        return e ? {title: e.title, date: e.date, time: e.time, place: e.place} : null; }""")
        check("원탭 일정 등록", bool(registered) and registered["time"] == "18:00", registered)
        check("버튼이 '캘린더 등록됨'으로 변경",
              "캘린더 등록됨" in pp.locator(".msg", has_text="할머니 생신 식사").last.locator(".msg-sched").inner_text())

        # --- 가족 캘린더 화면 ---
        pp.click("#chat-back")
        pp.wait_for_timeout(450)
        pp.click('.tab[data-tab="calendar"]')
        pp.wait_for_timeout(450)
        check("캘린더 탭 진입", pp.is_visible(".cal-view") and "년" in pp.inner_text(".cal-head"))
        check("월간 달력 날짜 셀", pp.eval_on_selector_all(".cal-cell:not(.is-empty)", "e => e.length") >= 28)
        check("일정 있는 날 점 표시", pp.eval_on_selector_all(".cal-cell__dot", "e => e.length") >= 3,
              "%d개" % pp.eval_on_selector_all(".cal-cell__dot", "e => e.length"))
        check("다가오는 일정 목록", "할머니 생신 식사" in pp.inner_text(".cal-view"),
              pp.inner_text(".cal-section-head"))
        gcal = pp.locator(".cal-gcal").first.get_attribute("href")
        check("Google 캘린더 내보내기 링크",
              gcal and gcal.startswith("https://calendar.google.com/calendar/render?action=TEMPLATE") and "text=" in gcal,
              gcal[:70] if gcal else "")

        # 수동 일정 추가 + 삭제
        pp.click('[data-act="open-schedule"]')
        pp.wait_for_timeout(400)
        pp.fill("#sched-title", "가족 회의")
        pp.fill("#sched-date", "2026-12-20")
        pp.fill("#sched-time", "20:00")
        pp.click('[data-act="save-schedule"]')
        pp.wait_for_timeout(450)
        before_del = pp.evaluate("() => FT.state.calendarEvents.length")
        check("수동 일정 추가", before_del >= 4, "%d건" % before_del)
        pp.click('.tab[data-tab="calendar"]')
        pp.wait_for_timeout(300)
        pp.click('[data-act="del-schedule"]')
        pp.wait_for_timeout(450)
        after_del = pp.evaluate("() => FT.state.calendarEvents.length")
        check("일정 삭제", after_del == before_del - 1, "%d → %d" % (before_del, after_del))

        sizes = overflow(pp)
        check("캘린더 가로 오버플로 0px", sizes["doc"] <= sizes["win"], sizes)
        pp.click('.tab[data-tab="pay"]')
        pp.wait_for_timeout(300)
        sizes = overflow(pp)
        check("페이 가로 오버플로 0px", sizes["doc"] <= sizes["win"], sizes)
        ctx6.close()

        # =====================================================
        # 1-3. 🛒 쿠팡 공용 장바구니 · 택배 보드 / 🛵 배민 가족 주문판
        # =====================================================
        ctx7, sp = new_page(browser)
        ctx7.grant_permissions(["clipboard-read", "clipboard-write"])
        sp.goto(base)
        sp.wait_for_selector("#login:not([hidden])", timeout=5000)
        login(sp, "1234", "동경", "아빠")
        sp.wait_for_timeout(500)

        check("헤더에 🛒 쿠팡·배민 바로가기", sp.is_visible(".shopbtn"), sp.inner_text(".shopbtn").replace("\n", " "))
        check("배지 = 담긴 품목/진행 중 주문 수", "/" in sp.inner_text(".shopbtn__badge"),
              sp.inner_text(".shopbtn__badge"))
        sp.click(".shopbtn")
        sp.wait_for_timeout(400)
        check("어느 화면에서든 1탭으로 장바구니 열림",
              sp.is_visible(".shop-view") and "쿠팡 장바구니" in sp.inner_text(".shop-seg"),
              sp.inner_text(".appbar__title"))
        check("쿠팡 열기 = https://www.coupang.com/",
              sp.get_attribute(".shop-open", "href") == "https://www.coupang.com/",
              sp.get_attribute(".shop-open", "href"))
        seed_items = sp.eval_on_selector_all(".shop-item", "e => e.length")
        check("시드 장바구니·택배 보드 품목", seed_items >= 3, "%d개" % seed_items)
        check("상태별 합계(담김·주문·도착)",
              sp.eval_on_selector_all(".shop-stat", "e => e.length") == 3,
              sp.inner_text(".shop-stats").replace("\n", " "))

        # --- 품목 직접 담기 ---
        sp.click('[data-act="shop-add"]')
        sp.wait_for_timeout(400)
        check("품목 담기 시트", sp.is_visible("#shop-item-sheet"))
        sp.fill("#shop-name", "테스트 생수 2L")
        sp.fill("#shop-qty", "2")
        sp.fill("#shop-price", "600")
        sp.fill("#shop-url", "https://www.coupang.com/vp/products/9999")
        sp.wait_for_timeout(250)
        check("예상 합계 실시간 계산", "1,200원" in sp.inner_text("#shop-total"), sp.inner_text("#shop-total"))
        sp.click('[data-act="save-shop-item"]')
        sp.wait_for_timeout(500)
        added = sp.evaluate("""() => { const i = FT.shoppingList().find(x => x.name === '테스트 생수 2L');
                 return i ? {qty: i.qty, price: i.price, url: i.url, status: i.status, req: i.requesterId} : null; }""")
        check("품목 추가(수량·금액·링크·요청자·담김 상태)",
              added and added["qty"] == 2 and added["price"] == 600 and added["status"] == "in_cart" and
              added["req"] == "m_dad", added)
        check("담긴 품목 카드 표시", "테스트 생수 2L" in sp.inner_text(".shop-view"))

        # --- 톡의 쿠팡 링크 → 원탭 담기 ---
        sp.click('.tab[data-tab="chats"]')
        sp.wait_for_timeout(300)
        sp.click(".chat-row")
        sp.wait_for_selector(".chat.is-open", timeout=3000)
        sp.wait_for_timeout(700)
        coupang_msg = sp.locator("#messages .msg", has_text="밀가루 다 떨어졌어").last
        coupang_msg.scroll_into_view_if_needed()
        msg_btn = coupang_msg.locator(".msg-shop")
        check("쿠팡 링크 말풍선 아래 원탭 버튼",
              msg_btn.count() == 1 and "공용 장바구니 담기" in msg_btn.inner_text(),
              msg_btn.inner_text() if msg_btn.count() else "")
        msg_btn.click()
        sp.wait_for_timeout(600)
        check("담은 뒤 ✅ 장바구니 담김으로 변경",
              "장바구니 담김" in coupang_msg.locator(".msg-shop").inner_text(),
              coupang_msg.locator(".msg-shop").inner_text())
        one_tap = sp.evaluate("""() => { const i = FT.shoppingItemForMessage('seed_m14');
                  return i ? {name: i.name, url: i.url, price: i.price, status: i.status} : null; }""")
        check("쿠팡 링크 자동 감지 → 장바구니 저장",
              one_tap and "coupang.com" in one_tap["url"] and one_tap["status"] == "in_cart" and
              "밀가루" in one_tap["name"], one_tap)

        # --- 주문완료 → 단톡방 알림 → 도착완료 ---
        sp.click("#chat-back")
        sp.wait_for_timeout(500)
        sp.click(".shopbtn")
        sp.wait_for_timeout(400)
        order_btn = sp.locator('[data-act="shop-order"]').first
        target_id = order_btn.get_attribute("data-id")
        order_btn.click()
        sp.wait_for_timeout(600)
        ordered = sp.evaluate("(id) => { const i = FT.shoppingItem(id); return i ? {status: i.status, orderer: i.ordererId} : null; }", target_id)
        check("주문완료 → 상태·주문자 기록",
              ordered and ordered["status"] == "ordered" and ordered["orderer"] == "m_dad", ordered)
        notice = sp.evaluate("""() => { const s = FT.state.messages.slice().reverse();
                 return s.find(m => m.type === 'text' && m.text.indexOf('쿠팡 주문 완료') >= 0) || null; }""")
        check("단톡방 주문 알림", bool(notice) and "주문자" in notice["text"],
              notice["text"] if notice else "")
        sp.locator('[data-act="shop-arrive"][data-id="%s"]' % target_id).first.click()
        sp.wait_for_timeout(600)
        arrived = sp.evaluate("(id) => FT.shoppingItem(id).status", target_id)
        check("도착완료 체크", arrived == "arrived", arrived)

        # --- 품목 금액으로 N빵 정산 ---
        sp.locator('[data-act="shop-split"][data-id="seed_shop1"]').click()
        sp.wait_for_timeout(500)
        check("N빵 정산 시트에 품목 금액 자동 입력",
              sp.is_visible("#split-sheet") and sp.input_value("#split-total") == "8900",
              sp.input_value("#split-total"))
        check("N빵 메모에 품목명", "곰표" in sp.input_value("#split-memo"), sp.input_value("#split-memo"))
        sp.click('[data-act="send-split"]')
        sp.wait_for_timeout(600)
        last_split = sp.evaluate("""() => { const l = FT.state.payLedger.filter(e => e.kind === 'split');
                    const e = l[l.length - 1]; return {total: e.total, memo: e.memo}; }""")
        check("품목 금액으로 N빵 정산 생성",
              last_split["total"] == 8900 and "곰표" in last_split["memo"], last_split)

        # --- 배민 가족 공동 주문판 ---
        sp.click('[data-act="shop-section"][data-id="baemin"]')
        sp.wait_for_timeout(300)
        check("배민 주문판 탭", "배민 주문판" in sp.inner_text(".shop-seg"))
        seed_bm = sp.eval_on_selector_all(".bm-row", "e => e.length")
        check("시드 배민 공동 주문판", seed_bm >= 1, "%d개" % seed_bm)

        sp.click('[data-act="new-baemin"]')
        sp.wait_for_timeout(400)
        check("새 주문판 시트", sp.is_visible("#baemin-new-sheet"))
        sp.fill("#bm-new-title", "테스트 저녁")
        sp.fill("#bm-new-store", "테스트 가게")
        sp.fill("#bm-new-note", "22시 마감")
        sp.click('[data-act="create-baemin"]')
        sp.wait_for_timeout(900)
        created = sp.evaluate("""() => { const o = FT.baeminList().find(x => x.title === '테스트 저녁');
                  return o ? {id: o.id, status: o.status, room: o.roomId, msg: !!o.messageId} : null; }""")
        check("주문판 생성(제목·가게·마감 메모)",
              created and created["status"] == "open" and created["room"] == "r_family", created)
        card_preview = sp.evaluate("""(id) => { const m = FT.state.messages.find(x => x.type === 'baemin' &&
                     (x.baemin || {}).orderId === id); return m ? FT.previewOf(m) : null; }""", created["id"])
        check("선택한 채팅방에 🛵 공동 주문판 카드",
              bool(created["msg"]) and card_preview and "테스트 저녁" in card_preview, card_preview)
        check("주문판 시트 자동 열림", sp.is_visible("#baemin-sheet"))

        def add_menu(member_id, menu, option, qty, price):
            sp.click('[data-bm-member="%s"]' % member_id)
            sp.wait_for_timeout(250)
            sp.fill("#bm-menu", menu)
            sp.fill("#bm-option", option)
            sp.fill("#bm-qty", str(qty))
            sp.fill("#bm-price", str(price))
            sp.wait_for_timeout(200)
            sp.click('[data-act="bm-add"]')
            sp.wait_for_timeout(500)

        add_menu("m_dad", "후라이드 치킨", "순한맛 · 1마리", 1, 20000)
        add_menu("m_mom", "양념 치킨", "매운맛 · 1마리", 1, 21000)
        add_menu("m_daughter", "콜라 1.25L", "", 2, 2500)
        totals = sp.evaluate("""(id) => { const o = FT.baeminOrder(id);
                    return {total: FT.baeminTotal(o), n: FT.baeminItems(o).length,
                            members: FT.baeminMemberTotals(o).length}; }""", created["id"])
        check("가족별 메뉴 담기·총합계 실시간 계산",
              totals["total"] == 46000 and totals["n"] == 3 and totals["members"] == 3, totals)
        check("총합계 화면 표시", "46,000" in sp.inner_text(".bm-total"), sp.inner_text(".bm-total").replace("\n", " "))
        check("메뉴 요약표", sp.eval_on_selector_all(".bm-table tbody tr", "e => e.length") == 3,
              sp.eval_on_selector_all(".bm-table tbody tr", "e => e.map(x => x.innerText)"))
        check("가족별 소계 표시", sp.eval_on_selector_all(".bm-group", "e => e.length") == 3)

        # 메뉴 수정 → 삭제
        sp.locator('[data-act="bm-edit"]').last.click()
        sp.wait_for_timeout(300)
        check("메뉴 수정 폼에 기존 값", sp.input_value("#bm-menu") == "콜라 1.25L", sp.input_value("#bm-menu"))
        sp.fill("#bm-qty", "3")
        sp.click('[data-act="bm-add"]')
        sp.wait_for_timeout(500)
        edited = sp.evaluate("""(id) => { const o = FT.baeminOrder(id);
                   return {total: FT.baeminTotal(o), qty: FT.baeminItems(o).find(i => i.menu === '콜라 1.25L').qty}; }""", created["id"])
        check("메뉴 수정(수량 2→3) 합계 반영", edited["qty"] == 3 and edited["total"] == 48500, edited)
        sp.locator('[data-act="bm-del"]').last.click()
        sp.wait_for_timeout(500)
        after_del = sp.evaluate("""(id) => { const o = FT.baeminOrder(id);
                     return {total: FT.baeminTotal(o), n: FT.baeminItems(o).length}; }""", created["id"])
        check("메뉴 삭제 합계 반영", after_del["n"] == 2 and after_del["total"] == 41000, after_del)

        app_btn = sp.locator('[data-act="open-baemin-app"]')
        check("배민 앱 열기(baemin:// → 웹 폴백)",
              app_btn.count() == 1 and app_btn.get_attribute("href") == "baemin://" and
              app_btn.get_attribute("data-fallback") == "https://www.baemin.com/",
              app_btn.get_attribute("data-fallback") if app_btn.count() else "")

        sizes = overflow(sp)
        check("배민 주문판 시트 가로 오버플로 0px", sizes["doc"] <= sizes["win"] and sizes["body"] <= sizes["win"], sizes)

        # 주문 완료 → N빵 정산
        sp.click('[data-act="close-baemin"]')
        sp.wait_for_timeout(900)
        closed = sp.evaluate("""(id) => { const o = FT.baeminOrder(id);
                   return {status: o.status, pay: o.payEntryId}; }""", created["id"])
        check("주문 완료 → 마감 표시", closed and closed["status"] == "closed", closed)
        entry = sp.evaluate("""(id) => { const o = FT.baeminOrder(id); const e = FT.payEntry(o.payEntryId);
                   return e ? {total: e.total, n: e.participants.length, memo: e.memo} : null; }""", created["id"])
        check("총액 기준 가족 페이 N빵 연결",
              entry and entry["total"] == 41000 and entry["n"] >= 2 and "테스트 저녁" in entry["memo"], entry)
        check("마감 안내·정산 버튼", "마감" in sp.inner_text(".bm-sheet") and
              sp.locator('[data-act="go-pay"]').count() == 1)

        sp.click('#baemin-sheet [data-close-sheet]')
        sp.wait_for_timeout(400)
        sizes = overflow(sp)
        check("쿠팡·배민 가로 오버플로 0px", sizes["doc"] <= sizes["win"] and sizes["body"] <= sizes["win"], sizes)
        ctx7.close()

        # =====================================================
        # 1-3. 🧭 여행 가이드북 55개 코스 · 가족톡 공유 · 가족 캘린더
        # =====================================================
        ctx8, tv = new_page(browser)
        tv.goto(base)
        tv.wait_for_selector("#login:not([hidden])", timeout=5000)
        login(tv, "1234", "동경", "아빠")
        tv.wait_for_timeout(600)
        check("헤더 🧭 여행 바로가기 버튼", tv.is_visible(".travelbtn") and "여행" in tv.inner_text(".travelbtn"),
              tv.inner_text(".travelbtn").replace("\n", " "))
        check("헤더 여행·쿠팡 버튼 나란히(390px)",
              tv.locator(".travelbtn").count() == 1 and tv.locator(".shopbtn").count() == 1)

        tv.click(".travelbtn")
        tv.wait_for_timeout(700)
        check("1탭으로 여행 가이드북 열림",
              tv.is_visible(".travel-view") and tv.inner_text(".appbar__title") == "여행 가이드북",
              tv.inner_text(".appbar__title"))
        cards = tv.locator(".travel-card").count()
        check("55개 코스 카드 렌더", cards == 55, "%d개" % cards)
        tab_texts = tv.eval_on_selector_all(".travel-tab", "e => e.map(x => x.innerText.replace(/\\n/g, ' ').trim())")
        check("6개 카테고리 탭 + 코스 수",
              tab_texts == ["전체 55", "국내 여행 11", "국외 여행 15", "프라이빗 캠핑 9", "아이와 함께 10", "케이블카 10"],
              tab_texts)

        def cat_count(cat):
            tv.click('.travel-tab[data-id="%s"]' % cat)
            tv.wait_for_timeout(260)
            return tv.eval_on_selector_all(".travel-card",
                                           "e => e.length"), tv.eval_on_selector_all(".travel-card",
                                                                                   "e => Array.from(new Set(e.map(x => x.dataset.cat)))")

        n_cable, cats_cable = cat_count("cablecar")
        check("케이블카 탭 10개 코스만", n_cable == 10 and cats_cable == ["cablecar"], "%d개 %s" % (n_cable, cats_cable))
        n_dom, _ = cat_count("domestic")
        n_ovs, _ = cat_count("overseas")
        n_camp, _ = cat_count("private-camping")
        n_kids, _ = cat_count("kids")
        check("국내 11 · 국외 15 · 캠핑 9 · 아이 10 필터",
              (n_dom, n_ovs, n_camp, n_kids) == (11, 15, 9, 10), (n_dom, n_ovs, n_camp, n_kids))

        tv.click('.travel-tab[data-id="all"]')
        tv.wait_for_timeout(260)
        tv.fill("#travel-q", "강원")
        tv.wait_for_timeout(400)
        found = tv.locator(".travel-card").count()
        all_gangwon = tv.eval_on_selector_all(".travel-card", "e => e.every(x => x.innerText.indexOf('강원') >= 0)")
        check("지역·테마 검색(강원)", 0 < found < 55 and all_gangwon,
              "%d개 · %s" % (found, tv.inner_text("#travel-count")))
        tv.fill("#travel-q", "")
        tv.wait_for_timeout(350)
        check("검색어 지우면 55개 복귀", tv.locator(".travel-card").count() == 55)

        # --- 코스 상세: 추천 이유 · 일정 · 인원/교통별 견적 ---
        tv.locator(".travel-card").first.click()
        tv.wait_for_timeout(600)
        check("코스 상세 시트 열림", tv.is_visible("#travel-sheet") and "강릉" in tv.inner_text(".tv-title"),
              tv.inner_text(".tv-title"))
        check("추천 이유 3건", tv.locator(".tv-why li").count() == 3, "%d건" % tv.locator(".tv-why li").count())
        day_heads = tv.eval_on_selector_all(".tv-day__head b", "e => e.map(x => x.innerText)")
        check("1일차·2일차 일정", day_heads == ["1일차", "2일차"], day_heads)
        check("일정 항목 14곳", tv.locator(".tv-stop").count() == 14, "%d곳" % tv.locator(".tv-stop").count())
        cost = tv.eval_on_selector_all(".tv-cost td",
                                       "e => e.map(x => ({p: x.dataset.people, m: x.dataset.mode, t: x.innerText.replace(/\\n/g, ' ')}))")
        check("견적 표 2인/4인 × 대중교통/자차 4칸",
              [(c["p"], c["m"]) for c in cost] == [("2", "transit"), ("2", "car"), ("4", "transit"), ("4", "car")], cost)
        check("2인 대중교통 354,900원 · 4인 709,800원 계산",
              "354,900원" in cost[0]["t"] and "709,800원" in cost[2]["t"], [cost[0]["t"], cost[2]["t"]])
        check("숙박은 인원에 맞게 자동 선택(4인 2실)", "1인 177,450원" in cost[2]["t"], cost[2]["t"])

        # --- 가족톡 공유 ---
        check("공유할 방 기본값 '우리 가족'",
              tv.locator('.travel-room.is-active').count() == 1 and "우리 가족" in tv.inner_text(".travel-room.is-active"),
              tv.inner_text(".travel-room.is-active"))
        tv.click('[data-tact="travel-share"]')
        tv.wait_for_timeout(700)
        shared = tv.evaluate("""() => { const m = FT.state.messages.filter(x => x.type === 'travel').slice(-1)[0];
                    return m ? {room: m.roomId, course: (m.travel || {}).courseId, text: m.text,
                                preview: FT.previewOf(m)} : null; }""")
        check("💬 가족톡에 공유 → travel 메시지",
              shared and shared["room"] == "r_family" and shared["course"] == "gangneung-winter-sea" and
              "강릉" in shared["text"], shared)
        check("공유 후 시트 닫힘 + 미리보기", tv.is_hidden("#travel-sheet") and
              "[여행]" in (shared or {}).get("preview", ""), (shared or {}).get("preview"))

        # --- 단톡방 카드 → 클릭 시 상세 ---
        tv.click('.tab[data-tab="chats"]')
        tv.wait_for_timeout(350)
        tv.click(".chat-row")
        tv.wait_for_selector(".chat.is-open", timeout=3000)
        tv.wait_for_timeout(700)
        check("단톡방 여행 코스 카드", tv.locator(".bubble--travel").count() == 1 and
              "강릉 겨울바다" in tv.inner_text(".bubble--travel"),
              tv.locator(".bubble--travel").count())
        tv.evaluate("() => { const b = document.querySelector('#messages'); b.scrollTop = b.scrollHeight; }")
        tv.wait_for_timeout(350)
        tv.locator(".tv-card__open").last.click()
        tv.wait_for_timeout(600)
        check("카드 클릭 → 같은 코스 상세 열림",
              tv.is_visible("#travel-sheet") and "강릉 겨울바다" in tv.inner_text(".tv-title"),
              tv.inner_text(".tv-title"))

        # --- 가족 캘린더에 넣기 ---
        tv.fill("#travel-date", "2026-12-20")
        tv.click('[data-tact="travel-calendar"]')
        tv.wait_for_timeout(700)
        cal = tv.evaluate("""() => { const e = FT.state.calendarEvents.find(x => x.sourceCourseId === 'gangneung-winter-sea');
                    return e ? {title: e.title, date: e.date, time: e.time, place: e.place, by: e.createdBy} : null; }""")
        check("📅 가족 캘린더에 넣기",
              cal and cal["date"] == "2026-12-20" and "강릉" in cal["title"] and cal["by"] == "m_dad", cal)
        check("등록 후 ✅ 표시", tv.locator(".tv-done").count() == 1 and "12/20" in tv.inner_text(".tv-done"),
              tv.inner_text(".tv-done") if tv.locator(".tv-done").count() else "")
        sizes = overflow(tv)
        check("여행 상세 시트 가로 오버플로 0px",
              sizes["doc"] <= sizes["win"] and sizes["body"] <= sizes["win"], sizes)
        tv.click('#travel-sheet [data-close-sheet]')
        tv.wait_for_timeout(500)
        tv.click("#chat-back")
        tv.wait_for_timeout(400)

        # 캘린더 탭에 등록한 여행 일정이 보이는지
        tv.click('.tab[data-tab="calendar"]')
        tv.wait_for_timeout(500)
        tv.locator('.cal-cell[data-id="2026-12-20"]').first.click()
        tv.wait_for_timeout(500)
        check("가족 캘린더에 여행 일정 표시", "강릉 겨울바다" in tv.inner_text(".cal-view"),
              tv.inner_text(".cal-view")[:80].replace("\n", " "))
        tv.click('.tab[data-tab="family"]')
        tv.wait_for_timeout(300)
        tv.click(".travelbtn")
        tv.wait_for_timeout(500)
        sizes = overflow(tv)
        check("여행 화면 가로 오버플로 0px",
              sizes["doc"] <= sizes["win"] and sizes["body"] <= sizes["win"], sizes)
        tv.click('[data-act="travel-back"]')
        tv.wait_for_timeout(350)
        check("뒤로 가기로 가족 탭 복귀", tv.is_visible("#view .me-card"), tv.inner_text(".appbar__title"))
        ctx8.close()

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
        # 같은 기기(같은 localStorage)의 새 탭 — 초대코드 없이 같은 가족으로 자동 입장
        p2.wait_for_selector("#main:not([hidden])", timeout=6000)
        p2.wait_for_timeout(300)
        check("같은 기기 새 탭은 같은 프로필로 자동 입장",
              p2.evaluate("() => FT.me() ? FT.me().name : ''") == "동경",
              p2.evaluate("() => FT.me() ? FT.me().name : ''"))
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

        # 장바구니·주문판도 다른 탭으로 동기화
        p1.evaluate("() => FT.addShoppingItem({ name: '멀티탭 공유 품목', qty: 1, price: 1000 })")
        try:
            p2.wait_for_function("() => FT.state.shoppingItems.some(i => i.name === '멀티탭 공유 품목')", timeout=4000)
            sync_shop = True
        except Exception:
            sync_shop = False
        check("장바구니 다른 탭 실시간 동기화", sync_shop)
        p2.evaluate("() => FT.createBaeminOrder({ title: '멀티탭 주문판' })")
        try:
            p1.wait_for_function("() => FT.state.baeminOrders.some(o => o.title === '멀티탭 주문판')", timeout=4000)
            sync_bm = True
        except Exception:
            sync_bm = False
        check("배민 주문판 다른 탭 실시간 동기화", sync_bm)

        # 여행 코스 공유 메시지도 다른 탭으로 동기화
        p1.evaluate("() => FT.sendTravel('r_family', 'busan-songdo-cablecar')")
        try:
            p2.wait_for_function("() => FT.state.messages.some(m => m.type === 'travel' && (m.travel || {}).courseId === 'busan-songdo-cablecar')", timeout=4000)
            sync_tv = True
        except Exception:
            sync_tv = False
        check("여행 코스 카드 다른 탭 실시간 동기화", sync_tv)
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
        tv_cache = d.evaluate("""async () => {
              const reg = await navigator.serviceWorker.ready;
              const names = await caches.keys();
              for (const n of names) {
                const c = await caches.open(n);
                const keys = await c.keys();
                if (keys.some(k => k.url.endsWith('/data/courses.json'))) return {cache: n, ok: true};
              }
              return {cache: names, ok: false};
            }""")
        check("여행 데이터 오프라인 캐시(family-talk-v9)",
              tv_cache.get("ok") and tv_cache.get("cache") == "family-talk-v9", tv_cache)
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
        hint_text = fb.inner_text(".login__hint")
        check("Firebase 모드 로그인 힌트에 초대코드 노출 없음",
              "가족에게 받은 초대코드를 입력하세요" in hint_text and "1234" not in hint_text, hint_text)
        fb.fill("#code-input", "1234")
        fb.fill("#name-input", "삼촌")
        fb.click('.chip[data-role="직접 입력"]')
        fb.fill("#role-custom", "삼촌")
        fb.click("#join-btn")
        fb.wait_for_timeout(900)
        check("직접 입력 역할로 입장", fb.is_visible("#main") and "삼촌" in fb.inner_text(".me-card"))

        # firebase 모드 첫 실행 — 예시 데이터가 채워지지 않은 빈 가족방이어야 한다
        blank = fb.evaluate("""() => ({
            msgs: FT.state.messages.length, pay: FT.state.payLedger.length,
            cal: FT.state.calendarEvents.length, shop: FT.state.shoppingItems.length,
            bm: FT.state.baeminOrders.length, missions: FT.state.missions.length,
            pins: Object.keys(FT.state.pins || {}).length, members: FT.state.members.length,
            group: (FT.state.rooms.find(r => r.type === 'group') || {}).name || ''})""")
        check("firebase 모드 빈 방: 대화 0건", blank["msgs"] == 0, blank)
        check("firebase 모드 빈 방: 페이·미션 0건", blank["pay"] == 0 and blank["missions"] == 0, blank)
        check("firebase 모드 빈 방: 일정·장바구니·배민 0건",
              blank["cal"] == 0 and blank["shop"] == 0 and blank["bm"] == 0, blank)
        check("firebase 모드 빈 방: 공지 없음", blank["pins"] == 0, blank)
        check("firebase 모드에도 '우리 가족' 방·가족 프로필 유지",
              blank["group"] == "우리 가족" and blank["members"] == 5, blank)
        fb.click('.tab[data-tab="chats"]')
        fb.wait_for_timeout(300)
        fb.click(".chat-row")
        fb.wait_for_selector(".chat.is-open", timeout=3000)
        fb.wait_for_timeout(400)
        check("빈 방 첫 화면 안내 문구",
              "아직 주고받은 메시지가 없어요" in fb.inner_text("#messages"),
              fb.inner_text("#messages").replace("\n", " ")[:60])
        check("빈 방 공지 배너 숨김", not fb.is_visible("#pin-banner"))
        fb.click("#chat-back")
        fb.wait_for_timeout(350)
        fb.click('.tab[data-tab="family"]')
        fb.wait_for_timeout(300)

        fb.click('.appbar [data-act="open-settings"]')
        fb.wait_for_timeout(400)
        body_text = fb.inner_text("#settings-body")
        check("Firebase 미설정 시 데모 폴백", "Firebase 연결에 실패" in body_text, "경고 표시")
        fb.click('#settings-sheet [data-close-sheet]')
        fb.wait_for_timeout(300)

        # 파일 전송 — firebase 모드는 10MB(450KB 청크 분할), 데모는 2MB
        check("파일 한도 10MB(firebase) · 2MB(데모)",
              fb.evaluate("() => FT.fileLimitBytes()") == 10 * 1024 * 1024 and
              fb.evaluate("() => FT.fileLimitError()") == "파일은 10MB 이하만 보낼 수 있어요.",
              fb.evaluate("() => FT.fileLimitError()"))

        unit = fb.evaluate("""() => {
            const url = 'data:application/octet-stream;base64,' + 'A'.repeat(1500000);
            const chunks = FT.splitFileData(url, 450 * 1024);
            const joined = FT.joinFileData(chunks);
            return {n: chunks.length, max: Math.max.apply(null, chunks.map(c => c.length)),
                    same: joined === url, total: chunks.reduce((s, c) => s + c.length, 0)};
        }""")
        check("파일 청크 분할(450KB 단위)·재조립 원본 일치",
              unit["same"] and unit["n"] >= 3 and unit["max"] <= 450 * 1024, unit)

        fb.click('.tab[data-tab="chats"]')
        fb.wait_for_timeout(250)
        fb.click(".chat-row")
        fb.wait_for_selector(".chat.is-open", timeout=3000)
        fb.set_input_files("#file-input",
                           {"name": "큰파일.pdf", "mimeType": "application/pdf",
                            "buffer": b"%PDF-1.4\n" + b"x" * (10 * 1024 * 1024)})
        fb.wait_for_timeout(900)
        toast_text = fb.inner_text("#toast") if fb.is_visible("#toast") else ""
        check("10MB 초과 파일 차단 토스트",
              "10MB" in toast_text and fb.locator(".bubble--file").count() == 0, toast_text)
        fb.set_input_files("#file-input",
                           {"name": "중간파일.pdf", "mimeType": "application/pdf",
                            "buffer": b"%PDF-1.4\n" + b"y" * (800 * 1024)})
        fb.wait_for_timeout(1400)
        check("firebase 모드 700KB 초과(800KB) 파일 전송",
              fb.locator(".bubble--file").count() >= 1 and "중간파일.pdf" in fb.inner_text("#messages"),
              "%d개" % fb.locator(".bubble--file").count())
        ctx5.close()

        # =====================================================
        # 3-2. 재접속 자동 입장 — 앱을 다시 열어도 초대코드 화면 없이 입장
        # =====================================================
        al_ctx, al = new_page(browser)
        al.goto(base)
        al.wait_for_selector("#login:not([hidden])", timeout=5000)
        check("처음에는 초대코드 화면", al.is_visible("#login") and al.is_hidden("#main"))
        login(al, "1234", "동경", "아빠")
        al.wait_for_timeout(500)
        saved = al.evaluate("() => localStorage.getItem('familytalk.session.v2')")
        check("입장 정보를 localStorage에 저장(자동 입장 준비)",
              bool(saved) and '"memberId"' in (saved or "") and '"name"' in (saved or ""),
              (saved or "")[:70])
        check("예전 sessionStorage 세션 키는 쓰지 않음",
              al.evaluate("() => sessionStorage.getItem('familytalk.session.v1')") is None)

        # (1) 새 탭 = 앱을 다시 연 것과 같은 상태 (sessionStorage는 비어 있음)
        al2 = al_ctx.new_page()
        al2.add_init_script(FLASH_WATCH)
        al2.goto(base)
        al2.wait_for_selector("#main:not([hidden])", timeout=6000)
        al2.wait_for_timeout(300)
        check("새 탭 재접속: 초대코드 없이 자동 입장",
              al2.is_visible("#main") and not al2.is_visible("#login"),
              "login=%s main=%s" % (al2.is_visible("#login"), al2.is_visible("#main")))
        check("자동 입장 프로필 유지(동경·아빠)",
              al2.evaluate("() => { const m = FT.me(); return m ? m.name + '/' + m.role : ''; }") == "동경/아빠",
              al2.evaluate("() => { const m = FT.me(); return m ? m.name + '/' + m.role : ''; }"))
        check("자동 입장 중 초대코드 화면 깜꺼임 없음",
              al2.evaluate("() => !(window.__ftFlash && window.__ftFlash.loginVisible)"))

        # (2) 새로고침도 그대로
        al2.reload()
        al2.wait_for_selector("#main:not([hidden])", timeout=6000)
        check("새로고침 후에도 자동 입장", al2.is_visible("#main") and not al2.is_visible("#login"))

        # (3) 브라우저를 완전히 꺼다 연 것(저장소만 남기고 새 컨텍스트)
        state = al_ctx.storage_state()
        al3_ctx = browser.new_context(viewport=MOBILE, locale="ko-KR", storage_state=state)
        al3_ctx.add_init_script(DEMO_INIT)
        al3_ctx.add_init_script(FLASH_WATCH)
        al3 = al3_ctx.new_page()
        al3.on("pageerror", lambda e: PAGE_ERRORS.append(str(e)))
        al3.on("console", lambda m: CONSOLE_ERRORS.append(m.text) if m.type == "error" else None)
        al3.goto(base)
        al3.wait_for_selector("#main:not([hidden])", timeout=6000)
        check("앱 재실행 상태(새 컨텍스트)에서도 자동 입장",
              al3.is_visible("#main") and not al3.is_visible("#login"),
              "login=%s main=%s" % (al3.is_visible("#login"), al3.is_visible("#main")))
        al3_ctx.close()

        # (4) '나가기'를 눌렀을 때만 초대코드 화면으로
        al2.click('.appbar [data-act="open-settings"]')
        al2.wait_for_timeout(500)
        al2.once("dialog", lambda d: d.accept())
        al2.click('#settings-body [data-act="logout"]')
        al2.wait_for_selector("#login:not([hidden])", timeout=6000)
        al2.wait_for_timeout(300)
        check("나가기 후 초대코드 화면", al2.is_visible("#login") and al2.is_hidden("#main"))
        check("나가기 후 저장된 입장 정보 삭제",
              al2.evaluate("() => localStorage.getItem('familytalk.session.v2')") is None)
        al2.reload()
        al2.wait_for_selector("#login:not([hidden])", timeout=5000)
        check("나가기 후 새로고침에도 자동 입장 없음", al2.is_visible("#login") and al2.is_hidden("#main"))
        login(al2, "1234", "미숙", "엄마")
        al2.wait_for_timeout(400)
        check("나가기 후 다시 로그인하면 그 프로필로 입장",
              al2.is_visible("#main") and
              al2.evaluate("() => { const m = FT.me(); return m ? m.name : ''; }") == "미숙",
              al2.evaluate("() => { const m = FT.me(); return m ? m.name : ''; }"))
        al2.close()

        # (5) 예전 버전(sessionStorage)으로 로그인한 탭도 한 번 옮겨 담아 자동 입장
        al.evaluate("""() => { const v = localStorage.getItem('familytalk.session.v2');
            localStorage.removeItem('familytalk.session.v2');
            sessionStorage.setItem('familytalk.session.v1', v); }""")
        al.reload()
        al.wait_for_selector("#main:not([hidden])", timeout=6000)
        check("옛 sessionStorage 세션도 자동 입장 + localStorage로 이전",
              al.is_visible("#main") and
              al.evaluate("() => !!localStorage.getItem('familytalk.session.v2')"))

        # (6) 저장된 이름이 가족방에 없으면 자동 입장하지 않고 초대코드 화면(새 프로필을 만들지 않음)
        before_members = al.evaluate("() => FT.state.members.length")
        al.evaluate("""() => localStorage.setItem('familytalk.session.v2',
            JSON.stringify({ memberId: 'm_x', name: '없는사람', role: '삼촌' }))""")
        al.reload()
        al.wait_for_selector("#login:not([hidden])", timeout=6000)
        check("저장된 이름이 가족에 없으면 초대코드 화면(프로필 새로 만들지 않음)",
              al.is_visible("#login") and al.is_hidden("#main") and
              al.evaluate("() => FT.state.members.length") == before_members,
              "%s명 → %s명" % (before_members, al.evaluate("() => FT.state.members.length")))
        al_ctx.close()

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
