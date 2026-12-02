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
        real = [k for k, v in after_send.items() if (v.get("kind") or {}).get("stringValue") != "chunk"]
        check("Firestore에 전송 메시지 저장(2건)", len(real) == 2, "%d건" % len(real))

        # ---------- 10MB 파일: 1.5MB 전송 → 청크 저장 → 상대 조립 → 삭제 ----------
        pdf = b"%PDF-1.4\n% family file chunk test\n" + b"z" * (1536 * 1024)   # 약 1.5MB
        page.set_input_files("#file-input", {"name": "가족사진모음.pdf", "mimeType": "application/pdf",
                                             "buffer": pdf})
        file_ok = True
        try:
            page.wait_for_function("() => FT.state.messages.some(m => m.file && m.file.chunked)", timeout=20000)
        except Exception:  # noqa: BLE001
            file_ok = False
        check("1.5MB 파일 전송 → 청크 메시지 생성", file_ok)
        sent_file = page.evaluate("""() => { const m = FT.state.messages.find(x => x.file && x.file.chunked);
                     return m ? {id: m.id, name: m.file.name, size: m.file.size, chunks: m.file.chunks} : null; }""")
        check("청크 개수·원본 크기 기록", bool(sent_file) and sent_file["size"] > 500 * 1024 and
              sent_file["chunks"] >= 3, sent_file)

        # 업로드가 끝날 때까지(청크 문서 수가 file.chunks 와 같아질 때까지)
        chunks_ok = False
        n_chunks = 0
        for _ in range(60):
            docs = db.list_messages(fid)
            n_chunks = len([k for k, v in docs.items() if (v.get("kind") or {}).get("stringValue") == "chunk"])
            if sent_file and n_chunks >= sent_file["chunks"]:
                chunks_ok = True
                break
            page.wait_for_timeout(500)
        check("Firestore messages/{id}_cNNN 청크 문서 저장", chunks_ok, "%d개" % n_chunks)
        check("청크 문서가 메시지 목록에 노출되지 않음",
              page.eval_on_selector_all("#messages .msg", "e => e.length") == 3,
              "%d개(텍스트 2 + 파일 1 기대)" % page.eval_on_selector_all("#messages .msg", "e => e.length"))

        # 상대(B)가 파일 카드를 받고 조립해 내려받는지
        file_ok = True
        try:
            pageB.wait_for_function("() => FT.state.messages.some(m => m.file && m.file.chunked)", timeout=15000)
        except Exception:  # noqa: BLE001
            file_ok = False
        check("B(미숙)가 파일 카드 수신", file_ok)
        assembled = pageB.evaluate("""async () => {
            const m = FT.state.messages.find(x => x.file && x.file.chunked);
            if (!m) return null;
            const d = await FT.fileDataOf(m.id);
            if (!d) return null;
            const comma = d.indexOf(',');
            return {head: d.slice(0, comma + 1), bytes: Math.round((d.length - comma - 1) * 3 / 4)};
        }""")
        check("B에서 청크 조립 → 원본 크기 일치",
              bool(assembled) and assembled["head"].startswith("data:application/pdf;base64,") and
              abs(assembled["bytes"] - len(pdf)) <= 2, assembled)
        try:
            with pageB.expect_download(timeout=25000) as dl:
                pageB.locator("#messages .msg", has_text="가족사진모음.pdf").last.locator("[data-file-id]").click()
            check("B 파일 카드 클릭 → 내려받기", dl.value.suggested_filename == "가족사진모음.pdf",
                  dl.value.suggested_filename)
        except Exception as exc:  # noqa: BLE001
            check("B 파일 카드 클릭 → 내려받기", False, str(exc)[:90])

        # A에서 파일 메시지 삭제 → 청크까지 함께 삭제되는지
        target = page.locator("#messages .msg", has_text="가족사진모음.pdf").last
        target.scroll_into_view_if_needed()
        box = target.bounding_box()
        page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
        page.mouse.down()
        page.wait_for_timeout(650)
        page.mouse.up()
        page.wait_for_timeout(400)
        page.click('[data-action="delete"]')
        page.wait_for_timeout(1200)
        left_chunks = 0
        for _ in range(30):
            docs = db.list_messages(fid)
            left_chunks = len([k for k, v in docs.items() if (v.get("kind") or {}).get("stringValue") == "chunk"])
            if left_chunks == 0:
                break
            page.wait_for_timeout(500)
        check("파일 삭제 시 청크 문서도 삭제", left_chunks == 0, "남은 청크 %d개" % left_chunks)

        # ---------- 검증 메시지 정리: 문서 삭제 ----------
        for mid in db.list_messages(fid):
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

        # ---------- C: 예전 시드가 남아 있는 폰(로컬 캐시)로 열어도 빈 방이 되는지 ----------
        ctxC = browser.new_context(viewport=MOBILE, device_scale_factor=1, locale="ko-KR",
                                   timezone_id="Asia/Seoul")
        ctxC.add_init_script("""try {
            const now = Date.now();
            const stale = {
              version: 3, rev: 1, familyName: '우리 가족', inviteCode: '1234',
              members: [
                {id:'m_dad',name:'동경',role:'아빠',status:'',color:'#E9A23B'},
                {id:'m_mom',name:'미숙',role:'엄마',status:'',color:'#E77C7C'},
                {id:'m_daughter',name:'하은',role:'딸',status:'',color:'#7EA6E0'},
                {id:'m_son',name:'준호',role:'아들',status:'',color:'#67B98A'}],
              rooms: [{id:'r_family',type:'group',name:'우리 가족',
                       memberIds:['m_dad','m_mom','m_daughter','m_son'],createdAt:1}],
              messages: [{id:'seed_m1',roomId:'r_family',senderId:'m_mom',type:'text',
                          text:'다들 내일 아침 김치찌개 끓여놨어~',image:null,stickerId:null,replyTo:null,
                          createdAt: now - 7200000, readBy:['m_dad','m_mom'], deleted:false}],
              pins: {r_family: 'seed_m1'},
              payLedger: [{id:'seed_pay1',kind:'allowance',fromId:'m_mom',toId:'m_daughter',amount:10000,
                           memo:'생일 축하해',roomId:'r_family',messageId:null,createdAt:now-86400000,
                           transferredAt:null}],
              missions: [], payAccounts: {},
              calendarEvents: [{id:'seed_cal1',title:'하은 학원 데리러 가기',date:'2026-12-03',time:'19:00',
                                place:'수학학원 앞',memo:'',createdBy:'m_dad',createdAt:1}],
              shoppingItems: [{id:'seed_shop1',name:'곰표 밀가루 2kg',qty:1,price:8900,shipping:'rocket',
                               url:'',requesterId:'m_mom',status:'in_cart',ordererId:null,note:'',
                               messageId:null,createdAt:now-3600000}],
              baeminOrders: [], settings: {autoReply: false}, createdAt: 1, updatedAt: 1
            };
            localStorage.setItem('familytalk.state.v1', JSON.stringify(stale));
            localStorage.setItem('ft_autoreply', '0');
        } catch (e) {}""")
        pageC = ctxC.new_page()
        pageC.goto(URL, wait_until="load", timeout=45000)
        wait_ready(pageC)
        pageC.wait_for_selector("#login:not([hidden])", timeout=15000)
        login(pageC, CODE, "동경", "아빠")
        pageC.wait_for_timeout(1500)
        c = state_counts(pageC)
        check("예전 시드 캐시가 있는 폰도 빈 방으로 정리",
              c["msgs"] == 0 and c["pay"] == 0 and c["cal"] == 0 and
              c["shop"] == 0 and c["bm"] == 0 and c["pins"] == 0, c)
        open_family_room(pageC)
        check("예전 시드 대화가 화면에 남지 않음",
              "김치찌개" not in pageC.inner_text("#messages") and
              pageC.eval_on_selector_all("#messages .msg", "e => e.length") == 0)
        check("예전 시드 캐시 폰이 Firestore를 다시 채우지 않음", len(db.list_messages(fid)) == 0,
              "%d건" % len(db.list_messages(fid)))
        ctxC.close()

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
        check("SW 캐시 버전 family-talk-v8", "family-talk-v8" in (sw["cached"] or []), sw["cached"])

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
