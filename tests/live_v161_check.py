#!/usr/bin/env python3
"""라이브 v1.6.1 검증 — 채팅방 상단 장바구니 요약 배너 · 1탭 배송알림 · 송장번호 조회

    LD_LIBRARY_PATH=/workspace/.sysroot/usr/lib/x86_64-linux-gnu \
    PLAYWRIGHT_BROWSERS_PATH=/workspace/.pw-browsers \
    python3 family-talk/tests/live_v161_check.py

· 1부(실제 가족방): 라이브 URL 을 열어 Firebase 모드·버전 1.6.1·SW 캐시 v22·실제 장바구니 상태를 **읽기만** 합니다.
  (로그인하지 않으므로 Firestore 에 아무것도 쓰지 않고, 가족 폰에 알림도 가지 않습니다.)
· 2부(배포된 화면 그대로): 같은 라이브 주소를 **데모 모드**로 열어(로컬 시드 데이터) 배너·상태 칩 화면을 확인하고
  스크린샷 `screenshots/37-live-v161-cart-notice.png` 를 남깁니다. 서버·가족방에는 쓰지 않습니다.
"""
import os
import sys

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, "screenshots")
URL = "https://fs201fs-png.github.io/family-talk/"
MOBILE = {"width": 390, "height": 844}

CONSOLE_ERRORS = []
PAGE_ERRORS = []
CHECKS = []


def check(name, cond, detail=""):
    CHECKS.append((name, bool(cond), detail))
    print(("PASS  " if cond else "FAIL  ") + name + (("  · " + str(detail)) if detail else ""), flush=True)


def load_code():
    import re
    js = open(os.path.join(ROOT, "firebase-config.js"), encoding="utf-8").read()
    m = re.search(r"FAMILY_CODE\s*:\s*['\"]([^'\"]*)['\"]", js)
    return os.environ.get("FT_CODE") or (m.group(1) if m else "")


def watch(page, tag):
    page.on("console", lambda m: CONSOLE_ERRORS.append((tag, m.text))
            if m.type == "error" and "incognito mode" not in m.text else None)
    page.on("pageerror", lambda e: PAGE_ERRORS.append((tag, str(e))))


def main():
    code = load_code()

    with sync_playwright() as p:
        browser = p.chromium.launch()

        # ---------- 1부: 실제 가족방 (읽기 전용) ----------
        ctx = browser.new_context(viewport=MOBILE, device_scale_factor=2,
                                  locale="ko-KR", timezone_id="Asia/Seoul")
        page = ctx.new_page()
        watch(page, "live")
        resp = page.goto(URL, wait_until="load", timeout=45000)
        check("라이브 URL HTTP 200", resp is not None and resp.status == 200,
              resp.status if resp else "no response")
        page.wait_for_function(
            "() => window.FT && FT.state && (FT.ready ? FT.ready() : true) && "
            "(FT.mode() === 'firebase' || !!FT.remoteNotice())", timeout=60000)
        check("배포 버전 1.6.1", page.evaluate("() => FT.APP_VERSION") == "1.6.1",
              page.evaluate("() => FT.APP_VERSION"))
        check("Firebase 실시간 모드 연결", page.evaluate("() => FT.mode()") == "firebase",
              page.evaluate("() => FT.mode()"))
        check("가족방 연결 오류 없음", page.evaluate("() => FT.remoteNotice()") == "",
              page.evaluate("() => FT.remoteNotice()"))
        real = page.evaluate("""() => ({
            code: FT.state.inviteCode,
            shop: FT.shoppingCounts(),
            baemin: FT.baeminList().filter(o => o.status === 'open').length,
            eats: FT.coupangEatsCounts(),
            notice: FT.shopNotice(),
            track: FT.trackingUrl('1234567890')
        })""")
        print("실제 가족방 상태:", real, flush=True)
        check("가족 초대코드 반영", real["code"] == code, "(설정값과 일치)" if real["code"] == code else real["code"])
        check("배포본에 송장번호 → 택배 조회 링크", "search.naver.com" in (real["track"] or "") and
              "1234567890" in (real["track"] or ""), real["track"])
        check("배포본에 장바구니 요약 함수(shopNotice)", real["notice"] is None or
              bool(real["notice"].get("countsText")), real["notice"])

        page.wait_for_timeout(1500)
        caches = page.evaluate("""() => (navigator.serviceWorker && navigator.serviceWorker.ready)
            .then(() => caches.keys()).catch(() => [])""")
        check("배포 서비스워커 캐시 family-talk-v22", "family-talk-v22" in (caches or []), caches)
        ctx.close()

        # ---------- 2부: 배포된 화면 그대로 (데모 모드 · 쓰기 없음) ----------
        ctx2 = browser.new_context(viewport=MOBILE, device_scale_factor=2,
                                   locale="ko-KR", timezone_id="Asia/Seoul")
        ctx2.add_init_script("""try {
            window.FT_CONFIG = Object.assign({ MODE: 'demo', FAMILY_CODE: '1234' }, window.FT_CONFIG || {});
        } catch (e) {}""")
        ctx2.add_init_script("try{localStorage.setItem('ft_autoreply','0')}catch(e){}")
        v = ctx2.new_page()
        watch(v, "demo")
        v.goto(URL, wait_until="load", timeout=45000)
        v.wait_for_selector("#login:not([hidden])", timeout=20000)
        v.fill("#code-input", "1234")
        v.fill("#name-input", "동경")
        v.click('.chip[data-role="아빠"]')
        v.click("#join-btn")
        v.wait_for_selector("#main:not([hidden])", timeout=20000)
        v.wait_for_timeout(900)
        check("배포 화면이 데모 모드로 뜸(쓰기 없음)", v.evaluate("() => FT.mode()") == "demo",
              v.evaluate("() => FT.mode()"))

        v.click('.tab[data-tab="chats"]')
        v.wait_for_timeout(500)
        v.click('.chat-row[data-id="r_family"]')
        v.wait_for_timeout(2800)          # 환영 토스트가 사라진 뒤
        banner = v.inner_text("#cart-banner").replace("\n", " | ") if v.is_visible("#cart-banner") else ""
        check("라이브 화면 채팅방 상단 장바구니 배너", v.is_visible("#cart-banner"), banner)
        check("배너 문구 = 📌 장바구니 · 쿠팡·배민·쿠팡이츠",
              "장바구니" in banner and "쿠팡" in banner and "배민" in banner and "쿠팡이츠" in banner, banner)
        v.screenshot(path=os.path.join(SHOTS, "37-live-v161-cart-notice.png"))
        print("saved 37-live-v161-cart-notice.png", flush=True)

        v.click("#cart-banner")
        v.wait_for_timeout(800)
        check("배너 탭 → 쇼핑·배달 화면", v.is_visible(".shop-view") and
              v.inner_text(".appbar__title") == "쇼핑·배달",
              v.inner_text(".appbar__title") if v.locator(".appbar__title").count() else "")
        chips = v.locator(".shop-item").first.locator(".shop-step").count()
        check("쿠팡 품목 카드에 4단계 상태 칩", chips == 4, chips)
        v.locator(".shop-item").first.locator('[data-act="shop-ship"]').click()
        v.wait_for_timeout(2600)
        ship_msg = v.evaluate("""() => { const l = FT.state.messages.filter(m => (m.text || '').indexOf('쿠팡 배송 시작했어요') >= 0);
              return l.length ? l[l.length - 1].text : ''; }""")
        check("1탭 '배송중' → 가족방 배송 시작 알림", bool(ship_msg), ship_msg)
        v.screenshot(path=os.path.join(SHOTS, "38-live-v161-delivery-chips.png"))
        print("saved 38-live-v161-delivery-chips.png", flush=True)
        ctx2.close()

        browser.close()

    check("콘솔 에러 0건", not CONSOLE_ERRORS, CONSOLE_ERRORS[:3])
    check("페이지 에러 0건", not PAGE_ERRORS, PAGE_ERRORS[:3])

    passed = sum(1 for _, ok, _ in CHECKS if ok)
    total = len(CHECKS)
    print("\n라이브 v1.6.1 검증: %d/%d 통과" % (passed, total), flush=True)
    return 0 if passed == total else 1


if __name__ == "__main__":
    sys.exit(main())
