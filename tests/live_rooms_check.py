#!/usr/bin/env python3
"""라이브 v1.6.0 검증 — 카톡처럼 새 톡방 만들기 · 방 안 멤버 초대 · 방 나가기 · '우리 가족' 단톡방 복구

    LD_LIBRARY_PATH=/workspace/.sysroot/usr/lib/x86_64-linux-gnu \
    PLAYWRIGHT_BROWSERS_PATH=/workspace/.pw-browsers \
    python3 family-talk/tests/live_rooms_check.py

· 실제 가족방(Firestore)을 쓰기 때문에 시작 전 스냅샷을 떠 두고, 새 방 검증이 끝나면 그 상태로 되돌립니다.
  (되돌린 뒤, 마지막 단계에서는 사라진 '우리 가족' 단톡방을 실제로 복구해 둡니다 — 이건 되돌리지 않습니다.)
· 스크린샷: screenshots/33-live-v160-room-create.png · 36-live-v160-family-room-restored.png
· FT_LIVE_LIGHT=1 로 실행하면 Firestore에 아무것도 쓰지 않고 화면·버전만 확인합니다(배포 직후 확인용).
"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import live_check as lc   # Firestore REST · snapshot/restore · 로그인 도우미 재사용
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, "screenshots")
URL = lc.URL
MOBILE = lc.MOBILE

CONSOLE_ERRORS = []
PAGE_ERRORS = []
CHECKS = []


def check(name, cond, detail=""):
    CHECKS.append((name, bool(cond), detail))
    print(("PASS  " if cond else "FAIL  ") + name + (("  · " + str(detail)) if detail else ""), flush=True)


def rooms_of(db, fid):
    fam = db.get_family(fid)
    arr = fam.get("rooms", {}).get("arrayValue", {}).get("values", [])

    def val(v):
        if "stringValue" in v:
            return v["stringValue"]
        if "integerValue" in v:
            return int(v["integerValue"])
        if "arrayValue" in v:
            return [val(x) for x in v["arrayValue"].get("values", [])]
        if "mapValue" in v:
            return {k: val(x) for k, x in v["mapValue"].get("fields", {}).items()}
        return v

    return [val(r) for r in arr]


def wait_rooms(db, fid, pred, timeout=15):
    end = time.time() + timeout
    last = []
    while time.time() < end:
        last = rooms_of(db, fid)
        if pred(last):
            return last
        time.sleep(0.6)
    return last


def new_page(browser):
    ctx = browser.new_context(viewport=MOBILE, device_scale_factor=2,
                              locale="ko-KR", timezone_id="Asia/Seoul")
    ctx.grant_permissions(["clipboard-read", "clipboard-write"])
    page = ctx.new_page()
    page.on("console", lambda m: CONSOLE_ERRORS.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: PAGE_ERRORS.append(str(e)))
    return ctx, page


LIGHT = os.environ.get("FT_LIVE_LIGHT") == "1"


def main():
    cfg = lc.load_config()
    db = lc.Firestore(cfg)
    fid = db.family_id(cfg["code"])
    snap = lc.snapshot(db, cfg["code"])
    before_rooms = rooms_of(db, fid)
    print("시작 상태 · 방 %d개 · %s" % (len(before_rooms), [r.get("name") or r.get("type") for r in before_rooms]), flush=True)

    if LIGHT:
        # 쓰기 없이 화면·버전만 확인 (배포 직후 점검)
        with sync_playwright() as p:
            browser = p.chromium.launch()
            ctx, page = new_page(browser)
            page.goto(URL)
            page.wait_for_selector("#login:not([hidden])", timeout=30000)
            lc.login(page, cfg["code"], "동경", "아빠")
            lc.wait_ready(page)
            page.wait_for_timeout(1200)
            check("라이브 앱 버전 1.6.1", page.evaluate("() => window.FT && FT.APP_VERSION") == "1.6.1")
            page.click('.tab[data-tab="chats"]')
            page.wait_for_timeout(700)
            titles = page.evaluate("() => FT.visibleRooms().filter(r => r.memberIds.includes(FT.myId())).map(r => FT.roomTitle(r))")
            check("채팅 목록에 '우리 가족' 단톡방", "우리 가족" in (titles or []), titles)
            check("채팅 탭 '＋ 새 톡방' 버튼", page.locator('.new-room-btn').count() == 1)
            check("단톡방이 있으니 복구 안내는 숨김", page.locator('.room-restore').count() == 0)
            page.click('.new-room-btn')
            page.wait_for_timeout(600)
            check("새 톡방 시트 열림", page.is_visible('#new-room-sheet') and page.locator('.pick-row').count() >= 2)
            check("새 톡방 화면에 현재 초대코드", (cfg["code"] or "") in page.inner_text('#new-room-body'),
                  page.inner_text('#new-room-body')[:60].replace("\n", " | "))
            check("콘솔 에러 0건", not CONSOLE_ERRORS, CONSOLE_ERRORS[:3])
            check("페이지 에러 0건", not PAGE_ERRORS, PAGE_ERRORS[:3])
            ctx.close()
            browser.close()
        passed = sum(1 for _, ok, _ in CHECKS if ok)
        total = len(CHECKS)
        print("\n라이브 가벼운 점검: %d/%d 통과" % (passed, total), flush=True)
        return 0 if passed == total else 1

    with sync_playwright() as p:
        browser = p.chromium.launch()

        # =====================================================
        # 1. 새 톡방 만들기 · 방 안 초대 · 방 나가기 (라이브)
        # =====================================================
        ctx, page = new_page(browser)
        page.goto(URL)
        page.wait_for_selector("#login:not([hidden])", timeout=30000)
        lc.login(page, cfg["code"], "동경", "아빠")
        lc.wait_ready(page)
        page.wait_for_timeout(1200)

        ver = page.evaluate("() => window.FT && FT.APP_VERSION")
        check("라이브 앱 버전 1.6.1", ver == "1.6.1", ver)
        cache = page.evaluate("""async () => {
            const keys = await caches.keys();
            return keys.filter(k => k.indexOf('family-talk') === 0);
        }""")
        check("서비스 워커 캐시 family-talk-v22", "family-talk-v22" in (cache or []), cache)

        page.click('.tab[data-tab="chats"]')
        page.wait_for_timeout(600)
        check("채팅 탭 '＋ 새 톡방' 버튼", page.locator('.new-room-btn').count() == 1)

        page.click('.new-room-btn')
        page.wait_for_timeout(600)
        rows = page.locator('.pick-row').count()
        check("새 톡방 시트 — 가족 고르기", rows >= 2, "%d명" % rows)
        page.locator('.pick-row').nth(0).click()
        page.wait_for_timeout(200)
        page.locator('.pick-row').nth(1).click()
        page.wait_for_timeout(300)
        check("두 명 고르면 단톡방 안내", "단톡방" in page.inner_text('.room-pick__hint'),
              page.inner_text('.room-pick__hint'))
        page.fill('#new-room-name', '테스트 방')
        page.screenshot(path=os.path.join(SHOTS, "33-live-v160-room-create.png"))
        page.click('[data-act="create-room"]')
        page.wait_for_timeout(1500)

        live_rooms = wait_rooms(db, fid, lambda rs: any(r.get("name") == "테스트 방" for r in rs))
        made = [r for r in live_rooms if r.get("name") == "테스트 방"]
        check("새 단톡방이 Firestore에 저장됨", len(made) == 1, [r.get("name") for r in live_rooms])
        check("새 방은 3명(나+2명)", bool(made) and len(made[0].get("memberIds", [])) == 3,
              made[0].get("memberIds") if made else None)
        check("방을 만들면 바로 열림",
              page.is_visible('#chat') and page.inner_text('#chat-title') == "테스트 방")

        # 방 안에서 남은 가족 초대
        page.click('#chat-menu')
        page.wait_for_timeout(700)
        invites = page.locator('#info-body [data-act="invite-member"]').count()
        check("방 정보에 '멤버 초대(추가)'", invites >= 1, invites)
        page.locator('#info-body [data-act="invite-member"]').first.click()
        page.wait_for_timeout(1800)
        grown = wait_rooms(db, fid, lambda rs: any(r.get("name") == "테스트 방" and len(r.get("memberIds", [])) == 4 for r in rs))
        made4 = [r for r in grown if r.get("name") == "테스트 방"]
        check("+ 초대로 방 멤버가 늘어남(4명)", bool(made4) and len(made4[0].get("memberIds", [])) == 4,
              len(made4[0].get("memberIds", [])) if made4 else None)
        page.locator('#info-sheet [data-close-sheet]').click()
        page.wait_for_timeout(500)

        # 방 나가기 (두 번 확인)
        page.click('#chat-menu')
        page.wait_for_timeout(600)
        page.click('#info-body [data-act="leave-room"]')
        page.wait_for_timeout(300)
        armed = page.inner_text('#info-body [data-act="leave-room"]')
        still = [r for r in rooms_of(db, fid) if r.get("name") == "테스트 방"]
        check("방 나가기는 한 번 누르면 확인만", bool(still) and "정말" in armed, armed)
        page.click('#info-body [data-act="leave-room"]')
        page.wait_for_timeout(1800)
        after = [r for r in rooms_of(db, fid) if r.get("name") == "테스트 방"]
        me_left = bool(after) and len(after[0].get("memberIds", [])) == 3
        check("나가면 방은 남고 내가 멤버에서 빠짐", me_left,
              after[0].get("memberIds") if after else None)
        check("내 채팅 목록에서 사라짐",
              page.evaluate("() => FT.visibleRooms().filter(r => r.memberIds.includes(FT.myId())).every(r => (r.name || '') !== '테스트 방')"))
        ctx.close()

        # 스냅샷으로 되돌리기 (검증 흔적 제거)
        removed = lc.restore(db, snap)
        back = wait_rooms(db, fid, lambda rs: len(rs) == len(before_rooms), timeout=20)
        check("검증 뒤 가족방 원상 복구(방 개수)", len(back) == len(before_rooms),
              "%d → %d · 지운 메시지 %d" % (len(before_rooms), len(back), len(removed)))

        # =====================================================
        # 2. 사라진 '우리 가족' 단톡방 복구 (되돌리지 않음)
        # =====================================================
        ctx2, page2 = new_page(browser)
        page2.goto(URL)
        page2.wait_for_selector("#login:not([hidden])", timeout=30000)
        lc.login(page2, cfg["code"], "동경", "아빠")
        lc.wait_ready(page2)
        page2.wait_for_timeout(1200)
        page2.click('.tab[data-tab="chats"]')
        page2.wait_for_timeout(700)

        has_group = page2.evaluate("() => FT.hasGroupRoom()")
        strip = page2.locator('.room-restore').count()
        if has_group:
            check("단톡방이 이미 있으면 복구 안내는 숨김", strip == 0, "strip=%d" % strip)
        else:
            check("단톡방이 없으면 복구 안내가 보임", strip == 1,
                  "hasGroup=%s strip=%d" % (has_group, strip))
        if not has_group and strip:
            page2.click('.room-restore')
            page2.wait_for_timeout(2200)
            fixed = wait_rooms(db, fid, lambda rs: any(r.get("type") == "group" and r.get("name") == "우리 가족" for r in rs))
            group = [r for r in fixed if r.get("type") == "group" and r.get("name") == "우리 가족"]
            members = page2.evaluate("() => FT.state.members.length")
            check("'우리 가족' 단톡방이 라이브에 복구됨", len(group) == 1,
                  [r.get("name") or r.get("type") for r in fixed])
            check("복구한 방에 가족 전원 참여", bool(group) and len(group[0].get("memberIds", [])) == members,
                  "%s / %s" % (len(group[0].get("memberIds", [])) if group else None, members))
            check("복구한 단톡방이 바로 열림", page2.inner_text('#chat-title') == "우리 가족",
                  page2.inner_text('#chat-title'))
            page2.screenshot(path=os.path.join(SHOTS, "36-live-v160-family-room-restored.png"))

        check("콘솔 에러 0건", not CONSOLE_ERRORS, CONSOLE_ERRORS[:3])
        check("페이지 에러 0건", not PAGE_ERRORS, PAGE_ERRORS[:3])
        ctx2.close()
        browser.close()

    # 최종 상태
    final_rooms = rooms_of(db, fid)
    fam = db.get_family(fid)
    print("\n최종 방 목록:", flush=True)
    for r in final_rooms:
        print("  -", r.get("id"), r.get("type"), r.get("name") or "", "%d명" % len(r.get("memberIds", [])), flush=True)

    passed = sum(1 for _, ok, _ in CHECKS if ok)
    total = len(CHECKS)
    print("\n라이브 검증: %d/%d 통과" % (passed, total), flush=True)
    return 0 if passed == total else 1


if __name__ == "__main__":
    sys.exit(main())
