#!/usr/bin/env python3
"""라이브 v1.6.3 검증 — 여행 가이드북 130개 코스(온천·스파 10) 동기화

    LD_LIBRARY_PATH=/workspace/.sysroot/usr/lib/x86_64-linux-gnu \\
    PLAYWRIGHT_BROWSERS_PATH=/workspace/.pw-browsers \\
    python3 family-talk/tests/live_v163_check.py

· 1부(실제 가족방): 라이브 URL 을 열어 Firebase 모드·버전 1.6.3·SW 캐시 v24·여행 데이터 130개를 **읽기만** 합니다.
  (로그인하지 않으므로 Firestore 에 아무것도 쓰지 않고, 가족 폰에 알림도 가지 않습니다.)
· 2부(배포된 화면 그대로): 같은 라이브 주소를 **데모 모드**로 열어(로컬 시드 데이터) 여행 탭 130개·카테고리·조건 필터를 확인하고
  스크린샷 `screenshots/43-live-v163-travel-130.png` · `44-live-v163-travel-spa.png` 를 남깁니다.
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

CATS = {"domestic": 21, "overseas": 25, "private-camping": 19, "kids": 20, "cablecar": 20, "train": 15, "spa": 10}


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


def counts_js():
    return """() => { const cs = FT.travelCourses();
        return { n: cs.length, uniq: new Set(cs.map(c => c.id)).size,
                 cats: cs.reduce((a, c) => { a[c.category] = (a[c.category] || 0) + 1; return a; }, {}) }; }"""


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
        check("배포 버전 1.6.3", page.evaluate("() => FT.APP_VERSION") == "1.6.3",
              page.evaluate("() => FT.APP_VERSION"))
        check("Firebase 실시간 모드 연결", page.evaluate("() => FT.mode()") == "firebase",
              page.evaluate("() => FT.mode()"))
        check("가족방 연결 오류 없음", page.evaluate("() => FT.remoteNotice()") == "",
              page.evaluate("() => FT.remoteNotice()"))
        real = page.evaluate("""() => ({ code: FT.state.inviteCode,
            n: FT.travelCourses().length,
            label: (FT.travelMeta() || {}).updated_label || '' })""")
        print("실제 가족방 상태:", real, flush=True)
        check("가족 초대코드 반영", real["code"] == code, "(설정값과 일치)" if real["code"] == code else real["code"])
        page.wait_for_function("() => FT.travelCourses().length > 0", timeout=30000)
        live_counts = page.evaluate(counts_js())
        check("실제 가족방에서도 130개 코스 로드", live_counts["n"] == 130 and live_counts["uniq"] == 130, live_counts)
        check("카테고리 21·25·19·20·20·15·10", live_counts["cats"] == CATS, live_counts["cats"])
        check("여행 데이터 갱신일 2026-12-04", str(real["label"]).startswith("2026-12-04"), real["label"])
        sw_txt = page.evaluate("() => fetch('sw.js', {cache: 'no-store'}).then(r => r.text())")
        check("배포 sw.js 캐시 family-talk-v24", "family-talk-v24" in (sw_txt or ""),
              (sw_txt or "")[:60].replace("\n", " "))
        page.wait_for_timeout(1500)
        caches = page.evaluate("""() => (navigator.serviceWorker && navigator.serviceWorker.ready)
            .then(() => caches.keys()).catch(() => [])""")
        check("배포 서비스워커 캐시 family-talk-v24 활성", "family-talk-v24" in (caches or []), caches)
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

        v.click(".travelbtn")
        v.wait_for_timeout(1200)
        check("1탭으로 여행 가이드북 열림", v.is_visible(".travel-view") and
              v.inner_text(".appbar__title") == "여행 가이드북", v.inner_text(".appbar__title"))
        check("라이브 데모 화면 여행 코스 카드 130개", v.locator(".travel-card").count() == 130,
              v.locator(".travel-card").count())
        tabs = v.eval_on_selector_all(".travel-tab", "e => e.map(x => x.innerText.replace(/\\n/g, ' ').trim())")
        check("8개 카테고리 탭 + 코스 수",
              tabs == ["전체 130", "국내 여행 21", "국외 여행 25", "프라이빗 캠핑 19", "아이와 함께 20",
                       "케이블카 20", "관광열차 15", "온천·스파 10"], tabs)
        v.wait_for_timeout(2600)          # 입장 환영 토스트가 사라진 뒤
        v.screenshot(path=os.path.join(SHOTS, "43-live-v163-travel-130.png"))
        print("saved 43-live-v163-travel-130.png", flush=True)

        v.click('.travel-filter__chip[data-kind="duration"][data-id="1n2d"]')
        v.wait_for_timeout(400)
        check("기간 1박2일 → 99개", v.locator(".travel-card").count() == 99, v.inner_text("#travel-count"))
        v.click('.travel-filter__chip[data-kind="duration"][data-id="all"]')
        v.wait_for_timeout(300)
        v.click('.travel-filter__chip[data-kind="mode"][data-id="transit"]')
        v.wait_for_timeout(400)
        check("이동수단 대중교통 → 111개", v.locator(".travel-card").count() == 111, v.inner_text("#travel-count"))
        v.click('[data-act="travel-filter-reset"]')
        v.wait_for_timeout(400)
        check("조건 지우기 → 130개 복귀", v.locator(".travel-card").count() == 130, v.inner_text("#travel-count"))

        v.click('.travel-tab[data-id="train"]')
        v.wait_for_timeout(600)
        check("관광열차 탭 15개", v.locator(".travel-card").count() == 15, v.locator(".travel-card").count())

        v.locator('.travel-tab[data-id="spa"]').click()
        v.wait_for_timeout(700)
        check("온천·스파 탭 10개", v.locator(".travel-card").count() == 10, v.locator(".travel-card").count())
        v.locator('.travel-card[data-id="hanam-aquafield-jjimjil-day"]').first.click()
        v.wait_for_timeout(700)
        check("신규 온천·스파 코스 상세(아쿠아필드 하남) 열림",
              v.is_visible("#travel-sheet") and "아쿠아필드" in v.inner_text(".tv-title"), v.inner_text(".tv-title"))
        check("온천·스파 상세 견적 표 4칸", v.locator(".tv-cost td").count() == 4,
              v.locator(".tv-cost td").count())
        v.click("#travel-sheet [data-close-sheet]")
        v.wait_for_timeout(400)
        v.locator('.travel-tab[data-id="spa"]').scroll_into_view_if_needed()
        v.wait_for_timeout(400)
        v.screenshot(path=os.path.join(SHOTS, "44-live-v163-travel-spa.png"))
        print("saved 44-live-v163-travel-spa.png", flush=True)
        check("여행 화면 390px 가로 오버플로 0px",
              v.evaluate("() => document.documentElement.scrollWidth") <=
              v.evaluate("() => window.innerWidth"),
              [v.evaluate("() => document.documentElement.scrollWidth"), v.evaluate("() => window.innerWidth")])
        ctx2.close()

        browser.close()

    check("콘솔 에러 0건", not CONSOLE_ERRORS, CONSOLE_ERRORS[:3])
    check("페이지 에러 0건", not PAGE_ERRORS, PAGE_ERRORS[:3])

    passed = sum(1 for _, ok, _ in CHECKS if ok)
    total = len(CHECKS)
    print("\n라이브 v1.6.3 검증: %d/%d 통과" % (passed, total), flush=True)
    return 0 if passed == total else 1


if __name__ == "__main__":
    sys.exit(main())
