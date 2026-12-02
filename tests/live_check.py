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
                            'assets/photos/dinner.jpg'];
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
