#!/usr/bin/env python3
"""라이브(GitHub Pages) 가족톡 검증 — 390×844 헤드리스 Chromium

    LD_LIBRARY_PATH=/workspace/.sysroot/usr/lib/x86_64-linux-gnu \
    PLAYWRIGHT_BROWSERS_PATH=/workspace/.pw-browsers \
    python3 family-talk/tests/live_check.py
"""
import os
import sys

from playwright.sync_api import sync_playwright

URL = "https://fs201fs-png.github.io/family-talk/"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # family-talk/
SHOTS = os.path.join(ROOT, "screenshots")
MOBILE = {"width": 390, "height": 844}

CONSOLE_ERRORS = []
PAGE_ERRORS = []
BAD_RESPONSES = []
CHECKS = []


def check(name, cond, detail=""):
    CHECKS.append((name, bool(cond), detail))
    print(("PASS  " if cond else "FAIL  ") + name + (("  · " + str(detail)) if detail else ""), flush=True)


def main():
    os.makedirs(SHOTS, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(
            env=dict(os.environ, LD_LIBRARY_PATH="/workspace/.sysroot/usr/lib/x86_64-linux-gnu"),
            args=["--no-sandbox"],
        )
        ctx = browser.new_context(viewport=MOBILE, device_scale_factor=2, locale="ko-KR",
                                  timezone_id="Asia/Seoul")
        page = ctx.new_page()
        page.on("console", lambda m: CONSOLE_ERRORS.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: PAGE_ERRORS.append(str(e)))
        page.on("response", lambda r: BAD_RESPONSES.append((r.status, r.url)) if r.status >= 400 else None)

        resp = page.goto(URL, wait_until="load", timeout=30000)
        check("라이브 URL HTTP 200", resp is not None and resp.status == 200, resp.status if resp else "no response")
        check("최종 URL 서브경로 유지", page.url.startswith("https://fs201fs-png.github.io/family-talk/"), page.url)

        page.wait_for_selector("#login:not([hidden])", timeout=15000)
        page.wait_for_timeout(600)
        check("로그인 화면 표시", page.is_visible("#login"), page.title())
        check("초대코드·이름 입력칸", page.is_visible("#code-input") and page.is_visible("#name-input"))
        check("역할 칩 7종", page.eval_on_selector_all("#role-chips .chip", "e => e.length") == 7)
        page.screenshot(path=os.path.join(SHOTS, "04-live-login.png"))
        print("saved 04-live-login.png", flush=True)

        # 잘못된 코드 차단 → 1234 + 동경 입장
        page.fill("#code-input", "0000")
        page.fill("#name-input", "동경")
        page.click('.chip[data-role="아빠"]')
        page.click("#join-btn")
        page.wait_for_timeout(500)
        check("잘못된 코드 차단", page.is_visible("#login-error") and page.is_hidden("#main"),
              page.inner_text("#login-error") if page.is_visible("#login-error") else "")

        page.fill("#code-input", "1234")
        page.click("#join-btn")
        page.wait_for_selector("#main:not([hidden])", timeout=10000)
        page.wait_for_timeout(800)
        check("코드 1234 + 동경 입장", page.is_visible("#main") and not page.is_visible("#login"))
        check("내 프로필 카드", "동경" in page.inner_text(".me-card"))
        check("가족 목록 3명(나 제외)", page.eval_on_selector_all("#view .member", "e => e.length") == 3)

        # 채팅 탭 → 단톡방
        page.click('.tab[data-tab="chats"]')
        page.wait_for_timeout(400)
        rooms = page.eval_on_selector_all(".chat-row", "e => e.length")
        check("채팅 목록 로드", rooms >= 3, "방 %d개" % rooms)
        page.click(".chat-row")
        page.wait_for_selector(".chat.is-open", timeout=8000)
        page.wait_for_timeout(1500)
        check("가족 단톡방 진입", page.inner_text("#chat-title") == "우리 가족", page.inner_text("#chat-title"))
        msgs = page.eval_on_selector_all("#messages .msg", "e => e.length")
        check("시드 메시지 표시", msgs >= 8, "%d개" % msgs)
        check("공지 고정 배너", page.is_visible("#pin-banner") and "할머니 생신" in page.inner_text("#pin-text"),
              page.inner_text("#pin-text"))
        check("이모티콘 말풍선", page.eval_on_selector_all(".bubble--sticker svg", "e => e.length") >= 1)

        # 라이브에서 메시지 전송 → 서브경로 상태에서 localStorage/렌더 정상
        page.fill("#msg-input", "라이브 배포 확인 메시지")
        page.click("#btn-send")
        page.wait_for_timeout(600)
        check("라이브 메시지 전송", "라이브 배포 확인 메시지" in page.inner_text("#messages"))
        page.evaluate("""() => { const box = document.querySelector('#messages');
              const divs = box.querySelectorAll('.date-divider');
              const t = divs[divs.length - 1];
              if (t) box.scrollTop += t.getBoundingClientRect().top - box.getBoundingClientRect().top - 8; }""")
        page.wait_for_timeout(900)
        page.screenshot(path=os.path.join(SHOTS, "05-live-chatroom.png"))
        print("saved 05-live-chatroom.png", flush=True)

        # =====================================================
        # 가족 페이 · 링크·파일 공유 · 가족 캘린더 (라이브)
        # =====================================================
        page.click("#chat-back")
        page.wait_for_timeout(500)

        tabs = page.eval_on_selector_all(".tab", "e => e.map(x => x.getAttribute('data-tab'))")
        check("라이브 하단 탭 5개", tabs == ["family", "chats", "pay", "calendar", "album"], tabs)

        page.click('.tab[data-tab="pay"]')
        page.wait_for_timeout(500)
        check("라이브 페이 탭 법적 고지", "기록부" in page.inner_text(".pay-legal"))
        check("라이브 페이 잔액 카드", "내 가족 페이 잔액" in page.inner_text(".pay-hero"))

        # 내 송금 계좌 등록
        page.click('[data-act="open-account"]')
        page.wait_for_timeout(600)
        page.fill("#acc-number", "123-456-789012")
        page.fill("#acc-holder", "최동경")
        page.click('[data-act="save-account"]')
        page.wait_for_timeout(2600)
        check("라이브 계좌 저장",
              page.evaluate("() => (FT.payAccountOf(FT.myId()) || {}).number") == "123-456-789012")
        page.screenshot(path=os.path.join(SHOTS, "06-live-pay-tab.png"))
        print("saved 06-live-pay-tab.png", flush=True)

        # 용돈 보내기 → 봉투 카드
        page.click('[data-act="open-allowance"]')
        page.wait_for_timeout(600)
        page.click('.pay-chip[data-pick="to"][data-id="m_mom"]')
        page.wait_for_timeout(250)
        page.click('.pay-chip[data-amount="10000"]')
        page.wait_for_timeout(250)
        page.click('.pay-chip[data-memo="생일 축하해 🎂"]')
        page.wait_for_timeout(250)
        page.click('[data-act="send-allowance"]')
        page.wait_for_timeout(700)
        check("라이브 용돈 봉투 전송",
              page.evaluate("() => FT.state.payLedger.filter(e => e.kind === 'allowance').length") >= 3)

        page.click('.tab[data-tab="chats"]')
        page.wait_for_timeout(400)
        page.click(".chat-row")
        page.wait_for_selector(".chat.is-open", timeout=8000)
        page.wait_for_timeout(1500)
        check("라이브 노란 봉투 말풍선", page.eval_on_selector_all(".bubble--pay", "e => e.length") >= 4,
              "%d개" % page.eval_on_selector_all(".bubble--pay", "e => e.length"))
        page.evaluate("() => { const b = document.querySelector('#messages'); b.scrollTop = b.scrollHeight; }")
        page.wait_for_timeout(2600)
        page.screenshot(path=os.path.join(SHOTS, "07-live-pay-bubble.png"))
        print("saved 07-live-pay-bubble.png", flush=True)

        # 링크 카드 + 파일 카드
        page.fill("#msg-input", "https://www.instagram.com/p/CxAbCdEf/ 하은이 생일 사진")
        page.click("#btn-send")
        page.wait_for_timeout(800)
        page.set_input_files("#file-input",
                             {"name": "가족여행_계획.pdf", "mimeType": "application/pdf",
                              "buffer": b"%PDF-1.4\n% family trip plan\n" * 120})
        page.wait_for_timeout(1200)
        check("라이브 인스타 링크 카드",
              page.eval_on_selector_all(".bubble--link", "e => e.length") >= 1 and
              "Instagram" in page.eval_on_selector_all(".link-card__badge", "e => e.map(x => x.innerText).join(',')"))
        check("라이브 파일 카드",
              page.eval_on_selector_all(".bubble--file", "e => e.length") >= 1 and
              page.get_attribute(".file-card", "download") == "가족여행_계획.pdf")
        page.evaluate("() => { const b = document.querySelector('#messages'); b.scrollTop = b.scrollHeight; }")
        page.wait_for_timeout(2600)
        page.screenshot(path=os.path.join(SHOTS, "08-live-share-link-file.png"))
        print("saved 08-live-share-link-file.png", flush=True)

        # 앨범 필터
        page.click("#chat-back")
        page.wait_for_timeout(500)
        page.click('.tab[data-tab="album"]')
        page.wait_for_timeout(600)
        filters = page.eval_on_selector_all(".album-filters .chip", "e => e.map(x => x.textContent.replace(/[0-9]/g, '').trim())")
        check("라이브 앨범 필터 전체·사진·파일·링크",
              all(f in filters for f in ["전체", "사진", "파일", "링크"]), filters)
        page.click('.album-filters .chip[data-id="link"]')
        page.wait_for_timeout(400)
        check("라이브 앨범 링크 모아보기", page.eval_on_selector_all(".share-row", "e => e.length") >= 1)
        page.click('.album-filters .chip[data-id="file"]')
        page.wait_for_timeout(400)
        check("라이브 앨범 파일 모아보기", page.eval_on_selector_all(".share-row", "e => e.length") >= 1)

        # 톡 일정 감지 → 가족 캘린더
        page.click('.tab[data-tab="chats"]')
        page.wait_for_timeout(350)
        page.click(".chat-row")
        page.wait_for_selector(".chat.is-open", timeout=8000)
        page.wait_for_timeout(900)
        notice = page.locator(".msg", has_text="할머니 생신 식사").last
        sched = notice.locator(".msg-sched")
        check("라이브 일정 감지 버튼", sched.count() == 1 and "일정 등록" in sched.inner_text(),
              sched.inner_text() if sched.count() else "")
        if sched.count():
            sched.click()
            page.wait_for_timeout(900)
        check("라이브 원탭 일정 등록",
              page.evaluate("() => !!FT.state.calendarEvents.find(e => e.sourceMessageId === 'seed_notice')"))

        page.click("#chat-back")
        page.wait_for_timeout(500)
        page.click('.tab[data-tab="calendar"]')
        page.wait_for_timeout(2700)
        check("라이브 가족 캘린더", page.is_visible(".cal-view") and
              page.eval_on_selector_all(".cal-cell__dot", "e => e.length") >= 3,
              "점 %d개" % page.eval_on_selector_all(".cal-cell__dot", "e => e.length"))
        check("라이브 일정 목록", "할머니 생신 식사" in page.inner_text(".cal-view"))
        gcal = page.locator(".cal-gcal").first.get_attribute("href")
        check("라이브 구글 캘린더 내보내기",
              gcal and gcal.startswith("https://calendar.google.com/calendar/render?action=TEMPLATE"),
              (gcal or "")[:70])
        # 등록한 일정 날짜를 선택해 그날 일정이 보이게 한 뒤 촬영
        big_day = page.evaluate("""() => { const e = FT.state.calendarEvents.find(x => x.sourceMessageId === 'seed_notice');
                    return e ? e.date : null; }""")
        if big_day:
            cell = page.locator('.cal-cell[data-id="%s"]' % big_day)
            if cell.count():
                cell.first.click()
                page.wait_for_timeout(1200)
        page.screenshot(path=os.path.join(SHOTS, "09-live-calendar.png"))
        print("saved 09-live-calendar.png", flush=True)

        # =====================================================
        # 🛒 쿠팡 공용 장바구니 · 🛵 배민 가족 공동 주문판 (라이브)
        # =====================================================
        page.click('.tab[data-tab="family"]')
        page.wait_for_timeout(500)
        check("라이브 헤더 🛒 쿠팡·배민 버튼", page.is_visible(".shopbtn"),
              page.inner_text(".shopbtn").replace("\n", " "))
        check("라이브 배지 담긴 품목/진행 주문", "/" in page.inner_text(".shopbtn__badge"),
              page.inner_text(".shopbtn__badge"))
        page.click(".shopbtn")
        page.wait_for_timeout(900)
        check("라이브 1탭 쿠팡 공용 장바구니",
              page.is_visible(".shop-view") and "쿠팡 장바구니" in page.inner_text(".shop-seg"),
              page.inner_text(".appbar__title"))
        check("라이브 쿠팡 열기 링크",
              page.get_attribute(".shop-open", "href") == "https://www.coupang.com/",
              page.get_attribute(".shop-open", "href"))
        check("라이브 장바구니·택배 보드 품목",
              page.eval_on_selector_all(".shop-item", "e => e.length") >= 3,
              "%d개" % page.eval_on_selector_all(".shop-item", "e => e.length"))
        page.wait_for_timeout(2400)
        page.screenshot(path=os.path.join(SHOTS, "10-live-coupang-cart.png"))
        print("saved 10-live-coupang-cart.png", flush=True)

        # 톡의 쿠팡 링크 → 원탭 담기
        page.click('.tab[data-tab="chats"]')
        page.wait_for_timeout(450)
        page.click(".chat-row")
        page.wait_for_selector(".chat.is-open", timeout=8000)
        page.wait_for_timeout(1000)
        cmsg = page.locator("#messages .msg", has_text="밀가루 다 떨어졌어").last
        cmsg.scroll_into_view_if_needed()
        cbtn = cmsg.locator(".msg-shop")
        check("라이브 쿠팡 링크 말풍선 원탭 버튼", cbtn.count() == 1, cbtn.inner_text() if cbtn.count() else "")
        if cbtn.count():
            cbtn.click()
            page.wait_for_timeout(900)
        check("라이브 원탭 담기 → 장바구니 담김",
              cbtn.count() == 1 and "장바구니 담김" in cbtn.inner_text(),
              cbtn.inner_text() if cbtn.count() else "")

        # 배민 주문판
        page.click("#chat-back")
        page.wait_for_timeout(500)
        page.click(".shopbtn")
        page.wait_for_timeout(500)
        page.click('[data-act="shop-section"][data-id="baemin"]')
        page.wait_for_timeout(600)
        check("라이브 배민 주문판 탭", "배민 주문판" in page.inner_text(".shop-seg"))
        check("라이브 시드 주문판", page.eval_on_selector_all(".bm-row", "e => e.length") >= 1,
              "%d개" % page.eval_on_selector_all(".bm-row", "e => e.length"))
        order_id = page.evaluate("() => (FT.baeminList()[0] || {}).id")
        page.click('[data-act="open-baemin"]')
        page.wait_for_timeout(900)
        check("라이브 주문판 시트·총합계",
              page.is_visible("#baemin-sheet") and "25,500" in page.inner_text(".bm-total"),
              page.inner_text(".bm-total").replace("\n", " "))
        before_total = page.evaluate("(id) => FT.baeminTotal(FT.baeminOrder(id))", order_id)
        page.click('[data-bm-member="m_dad"]')
        page.wait_for_timeout(300)
        page.fill("#bm-menu", "간장 치킨")
        page.fill("#bm-option", "1마리")
        page.fill("#bm-qty", "1")
        page.fill("#bm-price", "21000")
        page.wait_for_timeout(200)
        page.click('[data-act="bm-add"]')
        page.wait_for_timeout(900)
        after_total = page.evaluate("(id) => FT.baeminTotal(FT.baeminOrder(id))", order_id)
        check("라이브 가족 메뉴 담기 → 합계 반영", after_total == before_total + 21000,
              "%s → %s" % (before_total, after_total))
        check("라이브 메뉴 요약표·가족 소계",
              page.eval_on_selector_all(".bm-table tbody tr", "e => e.length") >= 3 and
              page.eval_on_selector_all(".bm-group", "e => e.length") >= 3)
        check("라이브 배민 앱 열기 버튼",
              page.locator('[data-act="open-baemin-app"]').count() == 1 and
              page.locator('[data-act="open-baemin-app"]').get_attribute("data-fallback") == "https://www.baemin.com/")
        page.evaluate("() => { const s = document.querySelector('#baemin-body'); if (s) s.scrollTop = 0; }")
        page.wait_for_timeout(2400)
        page.screenshot(path=os.path.join(SHOTS, "11-live-baemin-order.png"))
        print("saved 11-live-baemin-order.png", flush=True)
        page.click('#baemin-sheet [data-close-sheet]')
        page.wait_for_timeout(500)

        # =====================================================
        # 🧭 여행 가이드북 55개 코스 · 가족톡 공유 · 가족 캘린더 (라이브)
        # =====================================================
        page.click('.tab[data-tab="family"]')
        page.wait_for_timeout(500)
        check("라이브 헤더 🧭 여행 버튼", page.is_visible(".travelbtn"),
              page.inner_text(".travelbtn").replace("\n", " "))
        page.click(".travelbtn")
        page.wait_for_timeout(1600)
        check("라이브 1탭 여행 가이드북",
              page.is_visible(".travel-view") and page.inner_text(".appbar__title") == "여행 가이드북",
              page.inner_text(".appbar__title"))
        live_cards = page.locator(".travel-card").count()
        check("라이브 55개 코스 카드", live_cards == 55, "%d개" % live_cards)
        live_tabs = page.eval_on_selector_all(".travel-tab", "e => e.map(x => x.innerText.replace(/\\n/g, ' ').trim())")
        check("라이브 6개 카테고리 탭(케이블카 10 포함)",
              live_tabs == ["전체 55", "국내 여행 11", "국외 여행 15", "프라이빗 캠핑 9", "아이와 함께 10", "케이블카 10"],
              live_tabs)
        page.click('.travel-tab[data-id="cablecar"]')
        page.wait_for_timeout(500)
        check("라이브 케이블카 필터 10개", page.locator(".travel-card").count() == 10,
              "%d개" % page.locator(".travel-card").count())
        page.click('.travel-tab[data-id="all"]')
        page.wait_for_timeout(600)
        page.wait_for_timeout(2000)
        page.screenshot(path=os.path.join(SHOTS, "12-live-travel-tab.png"))
        print("saved 12-live-travel-tab.png", flush=True)

        # 코스 상세
        page.locator(".travel-card").first.click()
        page.wait_for_timeout(900)
        check("라이브 코스 상세(추천 이유·일정·견적)",
              page.is_visible("#travel-sheet") and page.locator(".tv-why li").count() >= 2 and
              page.locator(".tv-day").count() >= 2 and page.locator(".tv-cost td").count() == 4,
              page.inner_text(".tv-title"))
        check("라이브 2인 대중교통 견적", "354,900원" in page.inner_text(".tv-cost"),
              page.inner_text(".tv-cost").replace("\n", " ")[:80])

        # 💬 가족톡에 공유
        page.click('[data-tact="travel-share"]')
        page.wait_for_timeout(900)
        live_shared = page.evaluate("""() => { const m = FT.state.messages.filter(x => x.type === 'travel').slice(-1)[0];
                    return m ? {room: m.roomId, course: (m.travel || {}).courseId} : null; }""")
        check("라이브 💬 가족톡에 공유", bool(live_shared) and live_shared["room"] == "r_family", live_shared)

        page.click('.tab[data-tab="chats"]')
        page.wait_for_timeout(450)
        page.click(".chat-row")
        page.wait_for_selector(".chat.is-open", timeout=8000)
        page.wait_for_timeout(1200)
        check("라이브 단톡방 여행 코스 카드", page.locator(".bubble--travel").count() >= 1,
              "%d개" % page.locator(".bubble--travel").count())
        page.evaluate("() => { const b = document.querySelector('#messages'); b.scrollTop = b.scrollHeight; }")
        page.wait_for_timeout(2600)
        page.screenshot(path=os.path.join(SHOTS, "13-live-travel-share.png"))
        print("saved 13-live-travel-share.png", flush=True)

        # 카드 클릭 → 상세 → 📅 가족 캘린더 등록
        page.locator(".tv-card__open").last.click()
        page.wait_for_timeout(800)
        check("라이브 카드 클릭 → 코스 상세", page.is_visible("#travel-sheet"), page.inner_text(".tv-title"))
        page.fill("#travel-date", "2026-12-24")
        page.click('[data-tact="travel-calendar"]')
        page.wait_for_timeout(900)
        live_cal = page.evaluate("""() => { const e = FT.state.calendarEvents.find(x => x.sourceCourseId);
                    return e ? {title: e.title, date: e.date} : null; }""")
        check("라이브 📅 가족 캘린더에 넣기", bool(live_cal) and live_cal["date"] == "2026-12-24", live_cal)
        sizes = page.evaluate("() => ({doc: document.documentElement.scrollWidth, body: document.body.scrollWidth, win: window.innerWidth})")
        check("라이브 여행 화면 가로 오버플로 0px",
              sizes["doc"] <= sizes["win"] and sizes["body"] <= sizes["win"], sizes)
        page.click('#travel-sheet [data-close-sheet]')
        page.wait_for_timeout(500)
        page.click("#chat-back")
        page.wait_for_timeout(500)

        # PWA: manifest / 서비스 워커 / 아이콘
        manifest = page.evaluate("""async () => {
            const href = document.querySelector('link[rel=manifest]').href;
            const r = await fetch(href);
            const j = await r.json();
            const icons = await Promise.all(j.icons.map(async i => {
                const u = new URL(i.src, href).href;
                const ir = await fetch(u, {method: 'GET'});
                return {src: u, ok: ir.ok, status: ir.status, type: ir.headers.get('content-type')};
            }));
            return {href, ok: r.ok, name: j.name, display: j.display, start_url: new URL(j.start_url, href).href,
                    scope: new URL(j.scope, href).href, icons};
        }""")
        check("manifest 로드", manifest["ok"] and manifest["display"] == "standalone", manifest["href"])
        check("manifest start_url = /family-talk/", manifest["start_url"] == URL + "index.html", manifest["start_url"])
        check("manifest scope = /family-talk/", manifest["scope"] == URL, manifest["scope"])
        check("manifest 아이콘 4종 200", all(i["ok"] for i in manifest["icons"]) and len(manifest["icons"]) == 4,
              [(i["src"].split("/family-talk/")[-1], i["status"]) for i in manifest["icons"]])

        sw = page.evaluate("""async () => {
            const reg = await navigator.serviceWorker.ready;
            return {active: reg.active ? reg.active.scriptURL : null,
                    scope: reg.scope,
                    cached: caches.keys()};
        }""")
        check("서비스 워커 활성", sw["active"] == URL + "sw.js", sw["active"])
        check("SW 범위 = /family-talk/", sw["scope"] == URL, sw["scope"])

        # 오프라인 캐시 확인 (SW가 코어 파일을 실제로 받아 두었는지)
        cache_state = page.evaluate("""async () => {
            const name = (await caches.keys())[0];
            const c = await caches.open(name);
            const keys = await c.keys();
            const wanted = ['index.html', 'css/styles.css', 'js/app.js', 'js/store.js', 'js/stickers.js',
                            'firebase-config.js', 'manifest.webmanifest', 'icons/icon-192.png',
                            'assets/photos/dinner.jpg', 'data/courses.json'];
            const urls = keys.map(k => k.url);
            return {count: urls.length, missing: wanted.filter(w => !urls.some(u => u.endsWith('/' + w)))};
        }""")
        check("오프라인 코어 캐시 적재", cache_state["count"] >= 9 and not cache_state["missing"],
              "캐시 %d개, 누락 %s" % (cache_state["count"], cache_state["missing"] or "없음"))

        # 서브경로 리소스 404 없음
        check("리소스 4xx/5xx 없음", not BAD_RESPONSES, BAD_RESPONSES[:5])

        ctx.close()
        browser.close()

    check("콘솔 에러 0건", not CONSOLE_ERRORS, CONSOLE_ERRORS[:3])
    check("페이지 에러 0건", not PAGE_ERRORS, PAGE_ERRORS[:3])

    passed = sum(1 for _, ok, _ in CHECKS if ok)
    print("\n최종: %d/%d 통과" % (passed, len(CHECKS)))
    return 0 if passed == len(CHECKS) else 1


if __name__ == "__main__":
    sys.exit(main())
