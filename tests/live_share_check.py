#!/usr/bin/env python3
"""라이브(GitHub Pages) 초대 원탭 공유 버튼 검증 — 390×844 헤드리스 Chromium

    LD_LIBRARY_PATH=/workspace/.sysroot/usr/lib/x86_64-linux-gnu \
    PLAYWRIGHT_BROWSERS_PATH=/workspace/.pw-browsers \
    python3 family-talk/tests/live_share_check.py

· 실제 라이브 URL에서 초대코드(fs3182)로 입장해 `가족` 탭 초대카드와 `설정` 시트에
  복사·공유 버튼이 한 줄에 표시되고 가로 오버플로가 0px인지 확인합니다.
· navigator.share 호출 인자(title·text·url)와 미지원 환경의 클립보드 폴백 문구를 확인합니다.
· 배포된 sw.js 가 family-talk-v9 인지 확인하고 screenshots/17-live-share-btn.png 를 남깁니다.
· 테스트 메시지는 보내지 않고, 시작 스냅샷으로 끝나면 가족 문서를 원상복구합니다.
"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import live_check as lc  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

LIVE_URL = "https://fs201fs-png.github.io/family-talk/"
SHOT_FAMILY = os.path.join(lc.TMP, "live-share-family.png")
SHOT_SETTINGS = os.path.join(lc.TMP, "live-share-settings.png")


def geometry(page, scope):
    return page.evaluate("""(scope) => {
        const box = document.querySelector(scope);
        const code = box.querySelector('b');
        const copy = box.querySelector('[data-act="copy-code"]');
        const share = box.querySelector('[data-act="share-invite"]');
        if (!box || !code || !copy || !share) return null;
        const c = copy.getBoundingClientRect(), s = share.getBoundingClientRect();
        const br = box.getBoundingClientRect(), kr = code.getBoundingClientRect();
        return {
            sameRow: Math.abs(c.top - s.top) < 2,
            order: c.left < s.left,
            overlap: c.right > s.left + 0.5,
            inside: s.right <= br.right + 0.5 && c.left >= br.left - 0.5 && kr.right <= c.left + 0.5,
            shareRight: Math.round(s.right), boxRight: Math.round(br.right),
            label: share.innerText.trim(), code: code.innerText.trim(),
            doc: document.documentElement.scrollWidth, body: document.body.scrollWidth,
            win: window.innerWidth
        };
    }""", scope)


def main():
    os.makedirs(lc.SHOTS, exist_ok=True)
    os.makedirs(lc.TMP, exist_ok=True)
    cfg = lc.load_config()
    if cfg["mode"] != "firebase":
        print("firebase 모드가 아닙니다:", cfg["mode"], flush=True)
        return 1
    CODE = cfg["code"]
    print("설정: MODE=%s · project=%s" % (cfg["mode"], cfg["projectId"]), flush=True)

    db = lc.Firestore(cfg)
    snap = lc.snapshot(db, CODE)
    print("  · 시작 스냅샷: 메시지 %d건" % len(snap["messages"]), flush=True)

    with sync_playwright() as p:
        browser = p.chromium.launch(
            env=dict(os.environ, LD_LIBRARY_PATH="/workspace/.sysroot/usr/lib/x86_64-linux-gnu"),
            args=["--no-sandbox"],
        )
        ctx, page = lc.new_context(browser, "A/동경", scale=2)
        page.goto(lc.URL, wait_until="load", timeout=60000)
        lc.wait_ready(page)
        page.wait_for_selector("#login:not([hidden])", timeout=30000)
        lc.login(page, CODE, "동경", "아빠")
        page.wait_for_timeout(1200)
        lc.check("라이브 입장(동경/아빠)",
                 page.is_visible("#main") and page.evaluate("() => FT.mode()") == "firebase")

        # ---------- 1. 가족 탭 초대카드 ----------
        tabs = page.eval_on_selector_all(".tab", "els => els.map(e => e.getAttribute('data-tab'))")
        if "family" in tabs:
            page.click('.tab[data-tab="family"]')
            page.wait_for_timeout(500)
        g = geometry(page, ".invite-card")
        lc.check("가족 탭 초대카드에 복사·공유 버튼", bool(g) and g["label"] == "공유", g and g["label"])
        lc.check("라이브 초대코드 표시", bool(g) and g["code"] == CODE, g and g["code"])
        lc.check("가족 탭 두 버튼 한 줄·안 겹침",
                 bool(g) and g["sameRow"] and g["order"] and not g["overlap"] and g["inside"], g)
        lc.check("가족 탭 가로 오버플로 0px",
                 bool(g) and g["doc"] <= g["win"] and g["body"] <= g["win"],
                 g and {"doc": g["doc"], "body": g["body"], "win": g["win"]})

        # ---------- 2. navigator.share 호출 ----------
        page.evaluate("""() => { window.__shares = [];
            navigator.share = (data) => { window.__shares.push(data); return Promise.resolve(); }; }""")
        page.click('.invite-card [data-act="share-invite"]')
        page.wait_for_timeout(400)
        arg = page.evaluate("() => (window.__shares || [])[0] || null")
        lc.check("공유 버튼 → navigator.share 호출", bool(arg) and arg.get("title") == "우리 가족톡 초대",
                 arg and arg.get("title"))
        lc.check("공유 문구에 라이브 초대코드", bool(arg) and CODE in arg.get("text", ""),
                 (arg or {}).get("text", "").replace("\n", " ")[:70])
        lc.check("공유 URL = 라이브 주소", bool(arg) and arg.get("url") == LIVE_URL, (arg or {}).get("url"))

        # ---------- 3. share 미지원 → 클립보드 폴백 ----------
        page.evaluate("""() => { window.__copies = [];
            navigator.share = undefined;
            navigator.clipboard.writeText = (t) => { window.__copies.push(t); return Promise.resolve(); }; }""")
        page.click('.invite-card [data-act="share-invite"]')
        page.wait_for_timeout(450)
        copied = page.evaluate("() => (window.__copies || [])[0] || ''")
        lc.check("share 미지원 → 클립보드 폴백(코드+URL)",
                 CODE in copied and LIVE_URL in copied, copied.replace("\n", " ")[:80])
        lc.check("폴백 안내 토스트",
                 page.is_visible("#toast") and "초대 문구를 복사했어요" in page.inner_text("#toast"),
                 page.inner_text("#toast"))

        # ---------- 4. 취소(AbortError)는 조용히 ----------
        page.evaluate("""() => { window.__copies = [];
            navigator.share = () => Promise.reject(new DOMException('cancel', 'AbortError')); }""")
        page.click('.invite-card [data-act="share-invite"]')
        page.wait_for_timeout(450)
        lc.check("공유 취소는 폴백하지 않음",
                 page.evaluate("() => (window.__copies || []).length") == 0)
        # 폴백 안내 토스트가 사라진 뒤 화면을 찍는다
        page.wait_for_function(
            "() => { const t = document.querySelector('#toast'); return !t || t.hidden || !t.classList.contains('is-on'); }",
            timeout=8000)

        # ---------- 5. 설정 시트 ----------
        page.evaluate("""() => { window.__shares = [];
            navigator.share = (data) => { window.__shares.push(data); return Promise.resolve(); }; }""")
        page.click('.appbar [data-act="open-settings"]')
        page.wait_for_timeout(800)
        g2 = geometry(page, ".set-code")
        lc.check("설정 초대코드에 복사·공유 버튼", bool(g2) and g2["label"] == "공유", g2 and g2["label"])
        lc.check("설정 두 버튼 한 줄·안 겹침",
                 bool(g2) and g2["sameRow"] and g2["order"] and not g2["overlap"] and g2["inside"], g2)
        lc.check("설정 시트 가로 오버플로 0px",
                 bool(g2) and g2["doc"] <= g2["win"] and g2["body"] <= g2["win"],
                 g2 and {"doc": g2["doc"], "body": g2["body"], "win": g2["win"]})
        page.screenshot(path=SHOT_SETTINGS)
        page.click('#settings-body [data-act="share-invite"]')
        page.wait_for_timeout(400)
        arg2 = page.evaluate("() => (window.__shares || [])[0] || null")
        lc.check("설정에서도 공유 시트 호출",
                 bool(arg2) and CODE in arg2.get("text", "") and arg2.get("url") == LIVE_URL,
                 arg2 and arg2.get("text", "").replace("\n", " ")[:60])
        page.click('#settings-sheet [data-close-sheet]')
        page.wait_for_timeout(500)

        # ---------- 6. 가족 탭 스크린샷 (토스트가 사라진 뒤) ----------
        page.wait_for_timeout(2200)
        page.screenshot(path=SHOT_FAMILY)

        # ---------- 7. 배포된 서비스 워커 ----------
        sw = page.evaluate("""async () => {
            const res = await fetch('sw.js?_=' + Date.now(), { cache: 'no-store' });
            const text = await res.text();
            const m = text.match(/const CACHE = '([^']+)'/);
            const regs = await navigator.serviceWorker.getRegistrations();
            for (const r of regs) { try { await r.update(); } catch (e) {} }
            await new Promise(r => setTimeout(r, 3000));
            return { version: m ? m[1] : '', caches: await caches.keys() };
        }""")
        lc.check("배포된 sw.js = family-talk-v9", sw.get("version") == "family-talk-v9", sw)
        lc.check("활성 캐시에 family-talk-v9", "family-talk-v9" in (sw.get("caches") or []), sw.get("caches"))
        try:
            appjs = page.evaluate("""async () => {
                const r = await fetch('js/app.js?_=' + Date.now(), { cache: 'no-store' });
                return await r.text();
            }""")
            lc.check("배포된 app.js에 share-invite 핸들러",
                     "share-invite" in appjs and "navigator.share" in appjs)
        except Exception as exc:  # noqa: BLE001
            lc.check("배포된 app.js에 share-invite 핸들러", False, exc)

        lc.check("리소스 4xx/5xx 없음", not lc.BAD_RESPONSES, lc.BAD_RESPONSES[:5])

        ctx.close()
        browser.close()

    # ---------- 8. 가족방 원상복구 ----------
    time.sleep(1.5)
    try:
        lc.restore(db, snap)
        after = db.list_messages(snap["familyId"])
        texts = [lc.fs_text(f) for f in after.values()]
        lc.check("가족방 메시지 원복(검증 메시지 없음)",
                 len(after) == len(snap["messages"]) and not any("테스트" in t for t in texts),
                 "시작 %d건 → 지금 %d건" % (len(snap["messages"]), len(after)))
    except Exception as exc:  # noqa: BLE001
        lc.check("가족방 원상복구", False, exc)

    # ---------- 9. 17-live-share-btn.png (가족 탭 + 설정 나란히) ----------
    try:
        from PIL import Image, ImageDraw

        def rounded(im, radius=40):
            mask = Image.new("L", im.size, 0)
            ImageDraw.Draw(mask).rounded_rectangle([0, 0, im.size[0] - 1, im.size[1] - 1],
                                                   radius=radius, fill=255)
            out = Image.new("RGB", im.size, (255, 255, 255))
            out.paste(im, (0, 0), mask)
            return out

        a = rounded(Image.open(SHOT_FAMILY).convert("RGB"))
        b = rounded(Image.open(SHOT_SETTINGS).convert("RGB"))
        pad, gap = 28, 28
        canvas = Image.new("RGB", (pad + a.width + gap + b.width + pad, pad + a.height + pad),
                           (226, 231, 237))
        canvas.paste(a, (pad, pad))
        canvas.paste(b, (pad + a.width + gap, pad))
        canvas.save(os.path.join(lc.SHOTS, "17-live-share-btn.png"), optimize=True)
        print("saved 17-live-share-btn.png (가족 탭 + 설정)", flush=True)
    except Exception as exc:  # noqa: BLE001
        print("composite failed:", exc, flush=True)
        try:
            import shutil
            shutil.copyfile(SHOT_FAMILY, os.path.join(lc.SHOTS, "17-live-share-btn.png"))
            print("saved 17-live-share-btn.png (가족 탭만)", flush=True)
        except Exception as exc2:  # noqa: BLE001
            lc.check("17-live-share-btn.png 저장", False, exc2)

    lc.check("콘솔 에러 0건", not lc.CONSOLE_ERRORS, lc.CONSOLE_ERRORS[:3])
    lc.check("페이지 에러 0건", not lc.PAGE_ERRORS, lc.PAGE_ERRORS[:3])

    passed = sum(1 for _, ok, _ in lc.CHECKS if ok)
    print("\n최종: %d/%d 통과" % (passed, len(lc.CHECKS)), flush=True)
    return 0 if passed == len(lc.CHECKS) else 1


if __name__ == "__main__":
    sys.exit(main())
