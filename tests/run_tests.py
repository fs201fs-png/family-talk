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
        pp.evaluate("sessionStorage.clear()")
        pp.reload()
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

        pp.evaluate("sessionStorage.clear()")
        pp.reload()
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
