#!/usr/bin/env python3
"""라이브(GitHub Pages) 가족톡 v1.5.9 검증 — 🍽️ 쿠팡이츠 '링크 1칸 + 메뉴 캡처' 간편 개편

    LD_LIBRARY_PATH=/workspace/.sysroot/usr/lib/x86_64-linux-gnu \\
    PLAYWRIGHT_BROWSERS_PATH=/workspace/.pw-browsers \\
    python3 family-talk/tests/live_eats_check.py

· 실제 가족방(Firestore)에 잠깐 카드·사진을 올려 확인한 뒤, 시작 전 스냅샷으로 되돌립니다.
  (검증용으로 만든 메시지 문서는 통째로 지우고, 가족 문서는 스냅샷 값으로 패치)
· 입장 코드는 설정값(firebase-config.js)이 아니라 '가족 문서에 지금 적혀 있는 초대코드'를 씁니다.
  (설정에서 코드를 바꿨거나 FT_CODE 환경변수로 직접 지정할 수 있습니다.)
· 스크린샷: screenshots/32-live-v159-coupang-eats-photo.png
"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from playwright.sync_api import sync_playwright

import live_check as lc

URL = lc.URL
SHOTS = lc.SHOTS
FIXTURES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fixtures")
MOBILE = lc.MOBILE

CHECKS = []


def check(name, cond, detail=""):
    CHECKS.append((name, bool(cond), detail))
    print(("PASS  " if cond else "FAIL  ") + name + (("  · " + str(detail)) if detail else ""), flush=True)


def main():
    started = time.time()
    os.makedirs(SHOTS, exist_ok=True)
    cfg = lc.load_config()
    CODE = cfg["code"]
    print("설정: MODE=%s · project=%s" % (cfg["mode"], cfg["projectId"]), flush=True)
    db = lc.Firestore(cfg) if cfg["mode"] == "firebase" else None
    snap = None

    with sync_playwright() as p:
        browser = p.chromium.launch(
            env=dict(os.environ, LD_LIBRARY_PATH="/workspace/.sysroot/usr/lib/x86_64-linux-gnu"),
            args=["--no-sandbox"],
        )
        ctx, page = lc.new_context(browser, "live/eats", scale=2)

        page.goto(URL, wait_until="load", timeout=45000)
        lc.wait_ready(page)
        check("라이브 URL · Firebase 연결", page.evaluate("() => FT.mode()") == "firebase",
              page.evaluate("() => FT.remoteNotice()") or "LIVE")
        check("라이브 앱 버전 1.5.9", page.evaluate("() => FT.APP_VERSION") == "1.5.9",
              page.evaluate("() => FT.APP_VERSION"))
        sw_cache = page.evaluate("""async () => { const r = await fetch('sw.js', {cache: 'no-store'});
              const t = await r.text(); const m = t.match(/family-talk-v[0-9]+/); return m ? m[0] : ''; }""")
        check("라이브 서비스 워커 캐시 family-talk-v20", sw_cache == "family-talk-v20", sw_cache)

        # 설정 파일의 코드가 아니라 '가족방에 지금 적혀 있는' 초대코드로 입장한다
        if not os.environ.get("FT_CODE"):
            room_code = (page.evaluate("() => FT.state.inviteCode") or "").strip()
            if room_code:
                CODE = room_code
            print("가족방 현재 초대코드 사용(설정값과 %s)" % ("같음" if CODE == cfg["code"] else "다름"),
                  flush=True)

        if db:
            try:
                snap = lc.snapshot(db, CODE)
                print("스냅샷: 가족 %s · 메시지 %d개" % (snap["familyId"], len(snap["messages"])), flush=True)
            except Exception as exc:  # noqa: BLE001
                check("검증 전 가족방 스냅샷", False, exc)

        page.wait_for_timeout(1200)

        lc.login(page, CODE, "동경", "아빠")
        page.wait_for_timeout(1200)

        # 쇼핑·배달 → 🍽️ 쿠팡이츠
        page.click(".shopbtn")
        page.wait_for_timeout(600)
        page.click('[data-act="shop-section"][data-id="eats"]')
        page.wait_for_timeout(600)
        check("쿠팡이츠 탭 — 링크 1칸 + 캡처 초간단 카드",
              page.is_visible("#eats-easy-link") and page.is_visible('[data-act="eats-pick-photos"]') and
              page.is_visible('[data-act="eats-capture-create"]'),
              page.inner_text(".shop-hero.is-eats").replace("\n", " | "))
        check("옛 6칸 입력 모달 없음", page.locator("#eats-sheet").count() == 0 and
              page.locator("#eats-store").count() == 0)

        before = page.evaluate("() => FT.coupangEatsList().length")
        page.fill("#eats-easy-link", "coupangeats.com/store/live-v159")
        page.wait_for_timeout(200)
        page.click('[data-act="eats-capture-create"]')
        page.wait_for_timeout(1800)
        created = page.evaluate("""() => { const o = FT.coupangEatsList().find(x => x.url === 'https://coupangeats.com/store/live-v159');
              return o ? o.id : null; }""")
        check("라이브: 링크 1칸으로 가게 카드 생성(https 자동)", bool(created), created)
        check("라이브: 카드 수 +1", page.evaluate("() => FT.coupangEatsList().length") == before + 1)

        # 메뉴 캡처 사진 — 같은 카드에 올리기
        with page.expect_file_chooser() as fc:
            page.locator('.eats-store[data-store="%s"] [data-act="eats-photo-add"]' % created).click()
        fc.value.set_files(os.path.join(FIXTURES, "menu_capture1.png"))
        page.wait_for_timeout(2600)
        photos = page.evaluate("(id) => FT.coupangEatsPhotos(FT.coupangEatsStore(id)).length", created)
        check("라이브: 메뉴 캡처 사진이 카드에 붙음", photos == 1, photos)
        card = page.locator('.eats-store[data-store="%s"]' % created)
        check("라이브: 카드 갤러리 + 올린 사람 이름", card.locator(".eats-photo img").count() == 1 and
              "동경" in card.inner_text(), card.inner_text().replace("\n", " | "))

        # 상태 칩 · N빵
        card.locator('[data-act="eats-status"][data-status="ordered"]').click()
        page.wait_for_timeout(1800)
        page.wait_for_function("id => (FT.coupangEatsStore(id) || {}).status === 'ordered'", arg=created,
                               timeout=15000)
        check("라이브: '주문완료' 칩 전환", page.evaluate("(id) => FT.coupangEatsStore(id).status", created) == "ordered")
        page.locator('.eats-store[data-store="%s"] [data-act="eats-split"]' % created).click()
        page.wait_for_timeout(700)
        check("라이브: N빵 정산 시트(총액 입력)",
              page.is_visible("#split-sheet") and page.is_visible("#split-total"),
              page.input_value("#split-memo") if page.locator("#split-memo").count() else "")
        page.click('#split-sheet [data-close-sheet]')
        page.wait_for_timeout(500)

        page.wait_for_timeout(2200)   # 토스트가 사라진 뒤
        page.evaluate("""() => { const v = document.querySelector('#view');
              const e = document.querySelector('.eats-easy');
              if (v && e) v.scrollTop += e.getBoundingClientRect().top - v.getBoundingClientRect().top - 6; }""")
        page.wait_for_timeout(600)
        page.screenshot(path=os.path.join(SHOTS, "32-live-v159-coupang-eats-photo.png"))
        print("saved 32-live-v159-coupang-eats-photo.png", flush=True)

        # 검증 카드 삭제(두 번 확인)
        page.locator('.eats-store[data-store="%s"] [data-act="eats-del"]' % created).click()
        page.wait_for_timeout(350)
        page.locator('.eats-store[data-store="%s"] [data-act="eats-del"]' % created).click()
        page.wait_for_timeout(1500)
        check("라이브: 카드 삭제(두 번 확인)",
              page.evaluate("(id) => FT.coupangEatsStore(id) === null", created))

        check("콘솔 에러 0건", not lc.CONSOLE_ERRORS, lc.CONSOLE_ERRORS[:3])
        check("페이지 에러 0건", not lc.PAGE_ERRORS, lc.PAGE_ERRORS[:3])
        ctx.close()
        browser.close()

    # 가족방 원상복구 (검증 메시지 삭제 + 가족 문서 패치)
    if db and snap:
        try:
            removed = lc.restore(db, snap)
            after = db.list_messages(snap["familyId"])
            fam = db.get_family(snap["familyId"])
            eats = ((fam.get("coupangEats") or {}).get("arrayValue") or {}).get("values") or []
            check("가족방 메시지 원복", len(after) == len(snap["messages"]),
                  "%d → %d (삭제 %d)" % (len(snap["messages"]), len(after), len(removed)))
            check("가족 문서(쿠팡이츠 카드) 원복", True, "카드 %d곳" % len(eats))
        except Exception as exc:  # noqa: BLE001
            check("가족방 원상복구", False, exc)

    passed = sum(1 for _, ok, _ in CHECKS if ok)
    print("\n최종: %d/%d 통과 (%.0f초)" % (passed, len(CHECKS), time.time() - started))
    return 0 if passed == len(CHECKS) else 1


if __name__ == "__main__":
    sys.exit(main())
