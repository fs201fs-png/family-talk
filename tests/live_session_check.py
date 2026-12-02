#!/usr/bin/env python3
"""라이브(GitHub Pages) 재접속 자동 입장 검증 — 390×844 헤드리스 Chromium

    LD_LIBRARY_PATH=/workspace/.sysroot/usr/lib/x86_64-linux-gnu \
    PLAYWRIGHT_BROWSERS_PATH=/workspace/.pw-browsers \
    python3 family-talk/tests/live_session_check.py

· 실제 라이브 URL에서 초대코드(fs3182)로 1회 입장한 뒤
  새로고침 / 새 탭 / 앱 재실행(저장소만 남긴 새 컨텍스트)에서 초대코드 화면 없이 자동 입장되는지 확인합니다.
· 설정의 '이 기기에서 나가기'를 누른 뒤에만 다시 초대코드를 묻는지 확인합니다.
· 테스트 메시지는 보내지 않고, 시작 전 가족 문서 스냅샷으로 끝나면 원상복구합니다.
"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import live_check as lc  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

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
  if (window.__ftFlash.frames < 1800) requestAnimationFrame(tick);
})();
"""


def context(browser, storage_state=None, scale=1, tag="A/동경"):
    ctx = browser.new_context(viewport=lc.MOBILE, device_scale_factor=scale,
                              locale="ko-KR", timezone_id="Asia/Seoul",
                              storage_state=storage_state)
    page = ctx.new_page()
    page.on("console", lambda m: lc.CONSOLE_ERRORS.append((tag, m.text)) if m.type == "error" else None)
    page.on("pageerror", lambda e: lc.PAGE_ERRORS.append((tag, str(e))))
    page.on("response", lambda r: lc.BAD_RESPONSES.append((tag, r.status, r.url)) if r.status >= 400 else None)
    return ctx, page


def auto_enter(page, label, timeout=30000):
    """가족방 연결을 기다린 뒤 초대코드 화면 없이 main이 뜨는지."""
    try:
        page.wait_for_selector("#main:not([hidden])", timeout=timeout)
        ok = True
    except Exception:  # noqa: BLE001
        ok = False
    lc.check(label, ok and not page.is_visible("#login"),
             "login=%s main=%s" % (page.is_visible("#login"), page.is_visible("#main")))
    return ok


def main_page(browser, storage_state=None, tag="A/동경"):
    ctx, page = context(browser, storage_state=storage_state, tag=tag)
    page.goto(lc.URL, wait_until="load", timeout=60000)
    return ctx, page


def main():
    os.makedirs(lc.SHOTS, exist_ok=True)
    cfg = lc.load_config()
    if cfg["mode"] != "firebase":
        print("firebase 모드가 아닙니다:", cfg["mode"], flush=True)
        return 1
    CODE = cfg["code"]
    print("설정: MODE=%s · project=%s" % (cfg["mode"], cfg["projectId"]), flush=True)

    db = lc.Firestore(cfg)
    snap = lc.snapshot(db, CODE)
    print("  · 시작 스냅샷: 메시지 %d건 · 멤버 %d명"
          % (len(snap["messages"]), len(((snap["family"].get("members") or {}).get("arrayValue") or {}).get("values") or [])),
          flush=True)

    with sync_playwright() as p:
        browser = p.chromium.launch(
            env=dict(os.environ, LD_LIBRARY_PATH="/workspace/.sysroot/usr/lib/x86_64-linux-gnu"),
            args=["--no-sandbox"],
        )

        # ---------- 1. 한 번은 초대코드로 입장 ----------
        ctxA, page = main_page(browser)
        lc.wait_ready(page)
        page.wait_for_selector("#login:not([hidden])", timeout=30000)
        lc.check("처음 접속은 초대코드 화면",
                 page.is_visible("#login") and page.is_hidden("#main"))
        lc.login(page, CODE, "동경", "아빠")
        lc.check("초대코드 1회 입장 → 메인", page.is_visible("#main") and not page.is_visible("#login"))
        who = page.evaluate("() => { const m = FT.me(); return m ? m.name + '/' + m.role : ''; }")
        lc.check("가족 프로필로 입장(동경/아빠)", who == "동경/아빠", who)
        saved = page.evaluate("() => localStorage.getItem('familytalk.session.v2')")
        lc.check("입장 정보 localStorage 저장", bool(saved) and '"memberId"' in (saved or ""),
                 (saved or "")[:80])
        lc.check("sessionStorage에는 세션 없음",
                 page.evaluate("() => sessionStorage.getItem('familytalk.session.v1')") is None)

        # ---------- 2. 새 탭(앱 다시 열기와 같은 상태) ----------
        p2 = ctxA.new_page()
        p2.add_init_script(FLASH_WATCH)
        p2.on("console", lambda m: lc.CONSOLE_ERRORS.append(("A/new-tab", m.text)) if m.type == "error" else None)
        p2.on("pageerror", lambda e: lc.PAGE_ERRORS.append(("A/new-tab", str(e))))
        p2.goto(lc.URL, wait_until="load", timeout=60000)
        ok = auto_enter(p2, "새 탭 재접속: 초대코드 없이 자동 입장")
        if ok:
            who2 = p2.evaluate("() => { const m = FT.me(); return m ? m.name + '/' + m.role : ''; }")
            lc.check("새 탭도 같은 프로필(동경/아빠)", who2 == "동경/아빠", who2)
            lc.check("자동 입장 중 초대코드 화면 깜빡임 없음",
                     p2.evaluate("() => !(window.__ftFlash && window.__ftFlash.loginVisible)"))
            lc.check("새 탭에서도 Firebase 실시간 연결",
                     p2.evaluate("() => FT.mode()") == "firebase", p2.evaluate("() => FT.mode()"))
            p2.screenshot(path=os.path.join(lc.SHOTS, "16-live-auto-login.png"))

        # ---------- 3. 새로고침 ----------
        try:
            p2.reload(wait_until="load", timeout=60000)
            auto_enter(p2, "새로고침: 초대코드 없이 자동 입장")
        except Exception as exc:  # noqa: BLE001
            lc.check("새로고침: 초대코드 없이 자동 입장", False, exc)

        # ---------- 4. 브라우저/앱을 완전히 닫았다 연 상태 ----------
        state = ctxA.storage_state()
        ctxB, page3 = main_page(browser, storage_state=state, tag="A/재실행")
        page3.add_init_script(FLASH_WATCH)
        ok = auto_enter(page3, "앱 재실행(새 컨텍스트): 초대코드 없이 자동 입장")
        if ok:
            lc.check("앱 재실행 후에도 같은 프로필",
                     page3.evaluate("() => { const m = FT.me(); return m ? m.name : ''; }") == "동경")

        # ---------- 5. '나가기'를 눌렀을 때만 초대코드 화면 ----------
        p2.click('.appbar [data-act="open-settings"]')
        p2.wait_for_timeout(600)
        p2.once("dialog", lambda d: d.accept())
        p2.click('#settings-body [data-act="logout"]')
        try:
            p2.wait_for_selector("#login:not([hidden])", timeout=15000)
            out = True
        except Exception:  # noqa: BLE001
            out = False
        lc.check("나가기 → 초대코드 화면", out and p2.is_visible("#login") and p2.is_hidden("#main"))
        lc.check("나가기 → 저장된 입장 정보 삭제",
                 p2.evaluate("() => localStorage.getItem('familytalk.session.v2')") is None)
        p2.reload(wait_until="load", timeout=60000)
        try:
            p2.wait_for_selector("#login:not([hidden])", timeout=20000)
            still = True
        except Exception:  # noqa: BLE001
            still = False
        lc.check("나가기 후 새로고침에도 초대코드 화면", still and p2.is_visible("#login") and p2.is_hidden("#main"))

        # ---------- 6. 서비스 워커 캐시 버전 ----------
        sw = page.evaluate("""async () => {
            const regs = await navigator.serviceWorker.getRegistrations();
            for (const r of regs) { try { await r.update(); } catch (e) {} }
            await new Promise(r => setTimeout(r, 2500));
            const res = await fetch('sw.js', { cache: 'no-store' });
            const text = await res.text();
            const m = text.match(/const CACHE = '([^']+)'/);
            return { version: m ? m[1] : '', caches: await caches.keys() };
        }""")
        lc.check("배포된 sw.js 캐시 버전 family-talk-v9", sw.get("version") == "family-talk-v9", sw)
        lc.check("활성 캐시에 family-talk-v9 존재", "family-talk-v9" in (sw.get("caches") or []), sw.get("caches"))
        sw_page = page.evaluate("""async () => {
            const names = await caches.keys();
            const name = names.includes('family-talk-v9') ? 'family-talk-v9' : (names[0] || '');
            if (!name) return {name: '', urls: []};
            const c = await caches.open(name);
            const keys = await c.keys();
            return {name: name, urls: keys.map(k => k.url)};
        }""")
        lc.check("오프라인 캐시에 js/store.js·js/app.js 적재",
                 any(u.endswith('/js/store.js') for u in sw_page['urls']) and
                 any(u.endswith('/js/app.js') for u in sw_page['urls']), sw_page["name"])

        lc.check("리소스 4xx/5xx 없음", not lc.BAD_RESPONSES, lc.BAD_RESPONSES[:5])

        ctxA.close()
        ctxB.close()
        browser.close()

    # ---------- 7. 가족방 원상복구 ----------
    time.sleep(1.5)
    try:
        lc.restore(db, snap)
        after = db.list_messages(snap["familyId"])
        fam = db.get_family(snap["familyId"])
        texts = [lc.fs_text(f) for f in after.values()]
        lc.check("가족방 메시지 원복(검증 메시지 없음)",
                 len(after) == len(snap["messages"]) and not any(t for t in texts if "테스트" in t),
                 "시작 %d건 → 지금 %d건" % (len(snap["messages"]), len(after)))
        lc.check("초대코드·멤버 원복",
                 ((fam.get("inviteCode") or {}).get("stringValue") ==
                  (snap["family"].get("inviteCode") or {}).get("stringValue")) and
                 (fam.get("members") == snap["family"].get("members")))
    except Exception as exc:  # noqa: BLE001
        lc.check("가족방 원상복구", False, exc)

    lc.check("콘솔 에러 0건", not lc.CONSOLE_ERRORS, lc.CONSOLE_ERRORS[:3])
    lc.check("페이지 에러 0건", not lc.PAGE_ERRORS, lc.PAGE_ERRORS[:3])

    passed = sum(1 for _, ok, _ in lc.CHECKS if ok)
    print("\n최종: %d/%d 통과" % (passed, len(lc.CHECKS)), flush=True)
    return 0 if passed == len(lc.CHECKS) else 1


if __name__ == "__main__":
    sys.exit(main())
