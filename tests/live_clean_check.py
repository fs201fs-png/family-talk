#!/usr/bin/env python3
"""라이브 가족톡 '빈 가족방' 검증 — Firebase 실시간 모드 · 390×844 헤드리스 Chromium

    LD_LIBRARY_PATH=/workspace/.sysroot/usr/lib/x86_64-linux-gnu \
    PLAYWRIGHT_BROWSERS_PATH=/workspace/.pw-browsers \
    python3 family-talk/tests/live_clean_check.py

예시 데이터를 비운 뒤의 라이브 상태를 검증합니다.
 · fs3182 로 입장했을 때 대화 0 · 장바구니 0 · 배민 0 · 페이 0 · 일정 0 인 빈 방
 · '우리 가족' 그룹 방과 가족 프로필은 그대로
 · 두 브라우저 컨텍스트(A=동경, B=미숙) 사이 실시간 톡 전송 1건 확인 → 문서 삭제로 원상복구
 · 예시 데이터가 다시 채워지지 않는지(새로고침·재입장) 확인
 · 스크린샷 screenshots/15-live-clean-room.png

검증에 쓴 메시지는 Firestore 문서 자체를 지우고, 끝나면 메시지 0건 상태로 돌아갑니다.
(시드 데모 데이터가 들어 있는 방을 검증하려면 tests/live_check.py 를 쓰세요.)
"""
import json
import os
import sys
import time
import importlib.util

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("lc", os.path.join(HERE, "live_check.py"))
lc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(lc)

ROOT = lc.ROOT
SHOTS = lc.SHOTS
URL = lc.URL
MOBILE = lc.MOBILE
check = lc.check
CHECKS = lc.CHECKS
CONSOLE_ERRORS = lc.CONSOLE_ERRORS
PAGE_ERRORS = lc.PAGE_ERRORS
BAD_RESPONSES = lc.BAD_RESPONSES
new_context = lc.new_context
wait_ready = lc.wait_ready
login = lc.login
open_family_room = lc.open_family_room
messages_contain = lc.messages_contain

START = time.time()


def state_counts(page):
    return page.evaluate("""() => ({
        msgs: FT.state.messages.length,
        pay: FT.state.payLedger.length,
        cal: FT.state.calendarEvents.length,
        shop: FT.state.shoppingItems.length,
        bm: FT.state.baeminOrders.length,
        missions: FT.state.missions.length,
        pins: Object.keys(FT.state.pins || {}).length,
        members: FT.state.members.length,
        group: (FT.state.rooms.find(r => r.type === 'group') || {}).name || ''
    })""")


def main():
    os.makedirs(SHOTS, exist_ok=True)
    cfg = lc.load_config()
    CODE = cfg["code"]
    print("설정: MODE=%s · FAMILY_CODE=%s · project=%s" % (cfg["mode"], "설정값", cfg["projectId"]), flush=True)

    check("firebase-config.js MODE = firebase", cfg["mode"] == "firebase", cfg["mode"])
    check("firebaseConfig 값 존재(apiKey·projectId)", bool(cfg["apiKey"]) and bool(cfg["projectId"]),
          cfg["projectId"])

    db = lc.Firestore(cfg)
    fid = db.family_id(CODE)
    snap = lc.snapshot(db, CODE)
    print("검증 전 상태: 가족 %s · 메시지 %d개" % (fid, len(snap["messages"])), flush=True)
    ts = time.strftime("%H%M%S")
    A_MSG = "빈 방 실시간 확인 A→B " + ts
    B_MSG = "빈 방 실시간 확인 B→A " + ts

    with sync_playwright() as p:
        browser = p.chromium.launch(
            env=dict(os.environ, LD_LIBRARY_PATH="/workspace/.sysroot/usr/lib/x86_64-linux-gnu"),
            args=["--no-sandbox"],
        )

        # ---------- A: 동경 ----------
        ctxA, page = new_context(browser, "A/동경", scale=2)
        resp = page.goto(URL, wait_until="load", timeout=45000)
        check("라이브 URL HTTP 200", resp is not None and resp.status == 200, resp.status if resp else "no response")
        wait_ready(page)
        check("Firebase 실시간 모드 연결(익명 로그인)", page.evaluate("() => FT.mode()") == "firebase")
        check("Firestore 연결 오류 없음", page.evaluate("() => FT.remoteNotice()") == "",
              page.evaluate("() => FT.remoteNotice()") or "경고 없음")

        login(page, CODE, "동경", "아빠")
        page.wait_for_timeout(1200)
        check("초대코드로 동경 입장", page.is_visible("#main") and not page.is_visible("#login"))
        check("가족 프로필 유지(나 외 3명)", page.eval_on_selector_all("#view .member", "e => e.length") == 3,
              "%d명" % page.eval_on_selector_all("#view .member", "e => e.length"))

        a = state_counts(page)
        check("라이브 상태: 대화 0건", a["msgs"] == 0, a)
        check("라이브 상태: 페이 0건", a["pay"] == 0, a)
        check("라이브 상태: 일정 0건", a["cal"] == 0, a)
        check("라이브 상태: 장바구니 0건 · 배민 0건", a["shop"] == 0 and a["bm"] == 0, a)
        check("라이브 상태: 공지 없음", a["pins"] == 0, a)
        check("'우리 가족' 그룹 방 유지", a["group"] == "우리 가족", a)

        open_family_room(page)
        check("가족 단톡방 진입", page.inner_text("#chat-title") == "우리 가족", page.inner_text("#chat-title"))
        check("메시지 말풍선 0개", page.eval_on_selector_all("#messages .msg", "e => e.length") == 0,
              "%d개" % page.eval_on_selector_all("#messages .msg", "e => e.length"))
        check("빈 방 안내 문구", "아직 주고받은 메시지가 없어요" in page.inner_text("#messages"),
              page.inner_text("#messages").replace("\n", " ")[:50])
        check("공지 배너 숨김", not page.is_visible("#pin-banner"))

        # 다른 탭(페이·캘린더·쿠팡·배민)도 비어 있는지
        page.click("#chat-back")
        page.wait_for_timeout(450)
        page.click('.tab[data-tab="pay"]')
        page.wait_for_timeout(600)
        check("페이 탭 거래 내역 0건", page.eval_on_selector_all(".pay-item", "e => e.length") == 0,
              page.inner_text(".pay-hero__amount"))
        check("페이 잔액 0원",
              page.inner_text(".pay-hero__amount").replace("\n", "").replace(" ", "") == "0원",
              page.inner_text(".pay-hero__amount").replace("\n", " "))
        page.click('.tab[data-tab="calendar"]')
        page.wait_for_timeout(700)
        check("캘린더 일정 점 0개", page.eval_on_selector_all(".cal-cell__dot", "e => e.length") == 0,
              "%d개" % page.eval_on_selector_all(".cal-cell__dot", "e => e.length"))
        check("캘린더 빈 안내", "등록된 일정이 없어요" in page.inner_text(".cal-view") or
              "아직" in page.inner_text(".cal-view"), page.inner_text(".cal-view")[:60].replace("\n", " "))
        page.click('.tab[data-tab="family"]')
        page.wait_for_timeout(400)
        page.click(".shopbtn")
        page.wait_for_timeout(800)
        check("쿠팡 장바구니 0건", page.eval_on_selector_all(".shop-item", "e => e.length") == 0,
              page.inner_text(".shop-stats").replace("\n", " "))
        page.click('[data-act="shop-section"][data-id="baemin"]')
        page.wait_for_timeout(600)
        check("배민 주문판 0건", page.eval_on_selector_all(".bm-row", "e => e.length") == 0)
        page.click('[data-act="shop-back"]') if page.locator('[data-act="shop-back"]').count() else None
        page.wait_for_timeout(400)

        # ---------- B: 미숙 ----------
        ctxB, pageB = new_context(browser, "B/미숙", scale=2)
        pageB.goto(URL, wait_until="load", timeout=45000)
        wait_ready(pageB)
        login(pageB, CODE, "미숙", "엄마")
        pageB.wait_for_timeout(1200)
        check("Context B 미숙 입장(같은 가족방)", "미숙" in pageB.inner_text(".me-card"),
              pageB.inner_text(".me-card__name"))
        b = state_counts(pageB)
        check("Context B도 빈 방(대화 0건)", b["msgs"] == 0, b)
        open_family_room(pageB)
        check("Context B 가족 단톡방", pageB.inner_text("#chat-title") == "우리 가족")
        check("Context B 메시지 0개", pageB.eval_on_selector_all("#messages .msg", "e => e.length") == 0)

        # ---------- 실시간 전송 A → B → A ----------
        open_family_room(page)
        started = time.time()
        page.fill("#msg-input", A_MSG)
        page.click("#btn-send")
        ok_ab = True
        try:
            messages_contain(pageB, A_MSG, timeout=15000)
        except Exception:  # noqa: BLE001
            ok_ab = False
        check("A(동경) → B(미숙) 실시간 수신", ok_ab, "%.1f초" % (time.time() - started))

        started = time.time()
        pageB.fill("#msg-input", B_MSG)
        pageB.click("#btn-send")
        ok_ba = True
        try:
            messages_contain(page, B_MSG, timeout=15000)
        except Exception:  # noqa: BLE001
            ok_ba = False
        check("B(미숙) → A(동경) 실시간 수신", ok_ba, "%.1f초" % (time.time() - started))

        # Firestore에 실제로 2건 들어갔는지
        time.sleep(1.5)
        after_send = db.list_messages(fid)
        check("Firestore에 전송 메시지 저장(2건)", len(after_send) == 2, "%d건" % len(after_send))

        # ---------- 검증 메시지 정리: 문서 삭제 ----------
        for mid in after_send:
            db.delete_message(fid, mid)
        left = db.list_messages(fid)
        check("검증 메시지 문서 삭제", len(left) == 0, "%d건" % len(left))

        # 새로고침해도 빈 방이 유지되고 예시 데이터가 다시 채워지지 않는지
        page.reload(wait_until="load")
        wait_ready(page)
        page.wait_for_selector("#main:not([hidden])", timeout=15000)
        page.wait_for_timeout(1200)
        open_family_room(page)
        page.wait_for_timeout(1200)
        after_reload = state_counts(page)
        check("새로고침 후 대화 0건(예시 데이터 재생성 없음)", after_reload["msgs"] == 0, after_reload)
        check("새로고침 후 페이·일정·장바구니·배민 0건",
              after_reload["pay"] == 0 and after_reload["cal"] == 0 and
              after_reload["shop"] == 0 and after_reload["bm"] == 0, after_reload)
        check("새로고침 후에도 빈 방 안내", "아직 주고받은 메시지가 없어요" in page.inner_text("#messages"))
        check("새로고침 후 Firestore 메시지 0건", len(db.list_messages(fid)) == 0,
              "%d건" % len(db.list_messages(fid)))

        # 스크린샷 15 — 깨끗한 빈 가족방
        page.wait_for_timeout(700)
        page.screenshot(path=os.path.join(SHOTS, "15-live-clean-room.png"))
        print("saved 15-live-clean-room.png · +%ds" % (time.time() - START), flush=True)

        # 서비스 워커 캐시 버전
        sw = page.evaluate("""async () => {
            const reg = await Promise.race([
                navigator.serviceWorker.ready,
                new Promise(r => setTimeout(() => r(null), 12000))
            ]);
            return {active: reg && reg.active ? reg.active.scriptURL : null, cached: await caches.keys()};
        }""")
        check("서비스 워커 활성", sw["active"] == URL + "sw.js", sw["active"])
        check("SW 캐시 버전 family-talk-v6", "family-talk-v6" in (sw["cached"] or []), sw["cached"])

        ctxB.close()
        ctxA.close()
        browser.close()

    check("리소스 4xx/5xx 없음", not BAD_RESPONSES, BAD_RESPONSES[:5])
    check("콘솔 에러 0건", not CONSOLE_ERRORS, CONSOLE_ERRORS[:3])
    check("페이지 에러 0건", not PAGE_ERRORS, PAGE_ERRORS[:3])

    fam = db.get_family(fid)


def _arr(fields, name):
    return ((fields.get(name) or {}).get("arrayValue") or {}).get("values") or []


def summary():
    cfg = lc.load_config()
    db = lc.Firestore(cfg)
    fid = db.family_id(cfg["code"])
    fam = db.get_family(fid)
    msgs = db.list_messages(fid)
    print("\n[최종 Firestore 상태] messages=%d · payLedger=%d · calendarEvents=%d · shoppingItems=%d · baeminOrders=%d · missions=%d"
          % (len(msgs), len(_arr(fam, "payLedger")), len(_arr(fam, "calendarEvents")),
             len(_arr(fam, "shoppingItems")), len(_arr(fam, "baeminOrders")), len(_arr(fam, "missions"))), flush=True)
    print("  pins=%s · payAccounts=%s" % (json.dumps(fam.get("pins"), ensure_ascii=False),
                                          json.dumps(fam.get("payAccounts"), ensure_ascii=False)), flush=True)
    print("  members=%d · rooms=%d" % (len(_arr(fam, "members")), len(_arr(fam, "rooms"))), flush=True)


if __name__ == "__main__":
    try:
        main()
    finally:
        summary()
    passed = sum(1 for _, ok, _ in CHECKS if ok)
    print("\n최종: %d/%d 통과 (%.0f초)" % (passed, len(CHECKS), time.time() - START))
    sys.exit(0 if passed == len(CHECKS) else 1)
