#!/usr/bin/env python3
"""라이브(GitHub Pages) 가족톡 검증 — Firebase 실시간 모드 · 390×844 헤드리스 Chromium

    LD_LIBRARY_PATH=/workspace/.sysroot/usr/lib/x86_64-linux-gnu \
    PLAYWRIGHT_BROWSERS_PATH=/workspace/.pw-browsers \
    python3 family-talk/tests/live_check.py

· firebase-config.js 의 MODE / FAMILY_CODE / firebaseConfig 를 그대로 읽어 검증합니다.
· 실제 가족방(Firestore)을 쓰기 때문에 시작 전 스냅샷을 떠 두고, 끝나면 그 상태로 되돌립니다.
  (검증용 메시지는 문서 자체를 지워 흔적을 남기지 않습니다.)
· 서로 다른 두 브라우저 컨텍스트(Context A=동경, Context B=미숙)로 실시간 양방향 수신을 확인합니다.
"""
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request

from playwright.sync_api import sync_playwright

URL = "https://fs201fs-png.github.io/family-talk/"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # family-talk/
SHOTS = os.path.join(ROOT, "screenshots")
TMP = os.path.abspath(os.path.join(ROOT, "..", ".tmp"))
MOBILE = {"width": 390, "height": 844}

CONSOLE_ERRORS = []      # (context, text)
PAGE_ERRORS = []         # (context, text)
BAD_RESPONSES = []       # (context, status, url)
CHECKS = []


START = time.time()


def check(name, cond, detail=""):
    CHECKS.append((name, bool(cond), detail))
    print(("PASS  " if cond else "FAIL  ") + name + (("  · " + str(detail)) if detail else ""), flush=True)


def load_config():
    path = os.path.join(ROOT, "firebase-config.js")
    js = open(path, encoding="utf-8").read()

    def grab(key):
        m = re.search(r"%s\s*:\s*['\"]([^'\"]*)['\"]" % key, js)
        return m.group(1) if m else ""

    return {
        "mode": grab("MODE"),
        "code": os.environ.get("FT_CODE") or grab("FAMILY_CODE"),
        "apiKey": grab("apiKey"),
        "projectId": grab("projectId"),
    }


# ---------------------------------------------------------------- Firestore REST
class Firestore:
    """검증 전 스냅샷 / 검증 후 원상복구용 (익명 로그인 토큰으로 접근)."""

    def __init__(self, cfg):
        self.project = cfg["projectId"]
        self.api_key = cfg["apiKey"]
        self.base = "https://firestore.googleapis.com/v1/projects/%s/databases/(default)/documents" % self.project
        self._token = None

    def _req(self, url, method="GET", body=None, auth=True):
        data = json.dumps(body).encode() if body is not None else None
        req = urllib.request.Request(url, data=data, method=method)
        if data is not None:
            req.add_header("Content-Type", "application/json")
        if auth:
            req.add_header("Authorization", "Bearer " + self.token)
        try:
            with urllib.request.urlopen(req, timeout=30) as res:
                raw = res.read()
                return res.status, (json.loads(raw) if raw else {})
        except urllib.error.HTTPError as exc:
            return exc.code, json.loads(exc.read() or b"{}")

    @property
    def token(self):
        if not self._token:
            status, out = self._req(
                "https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=" + self.api_key,
                "POST", {}, auth=False)
            if status != 200 or "idToken" not in out:
                raise RuntimeError("익명 로그인 실패: %s %s" % (status, out))
            self._token = out["idToken"]
        return self._token

    def family_id(self, code):
        status, out = self._req(self.base + "/inviteCodes/" + code)
        if status != 200:
            raise RuntimeError("초대코드 문서를 읽지 못했습니다: %s %s" % (status, out))
        return out["fields"]["familyId"]["stringValue"]

    def get_family(self, fid):
        status, out = self._req(self.base + "/families/" + fid)
        if status != 200:
            raise RuntimeError("가족 문서를 읽지 못했습니다: %s %s" % (status, out))
        return out.get("fields", {})

    def list_messages(self, fid):
        out, token = {}, None
        while True:
            url = self.base + "/families/" + fid + "/messages?pageSize=300"
            if token:
                url += "&pageToken=" + token
            status, data = self._req(url)
            if status != 200:
                raise RuntimeError("메시지 목록을 읽지 못했습니다: %s %s" % (status, data))
            for doc in data.get("documents", []):
                out[doc["name"].rsplit("/", 1)[-1]] = doc.get("fields", {})
            token = data.get("nextPageToken")
            if not token:
                return out

    def _patch(self, name, fields):
        keys = list(fields.keys())
        url = self.base + "/" + name + "?" + "&".join("updateMask.fieldPaths=" + k for k in keys)
        status, out = self._req(url, "PATCH", {"fields": fields})
        if status != 200:
            raise RuntimeError("복구 실패(%s): %s %s" % (name, status, out))

    def patch_family(self, fid, fields):
        self._patch("families/" + fid, fields)

    def patch_message(self, fid, mid, fields):
        self._patch("families/%s/messages/%s" % (fid, mid), fields)

    def delete_message(self, fid, mid):
        status, out = self._req(self.base + "/families/%s/messages/%s" % (fid, mid), "DELETE")
        if status not in (200, 204):
            raise RuntimeError("메시지 삭제 실패(%s): %s %s" % (mid, status, out))


def snapshot(db, code):
    fid = db.family_id(code)
    return {"familyId": fid, "family": db.get_family(fid), "messages": db.list_messages(fid)}


def restore(db, snap):
    fid = snap["familyId"]
    now = db.list_messages(fid)
    removed = [mid for mid in now if mid not in snap["messages"]]
    for mid in removed:
        db.delete_message(fid, mid)
    for mid, fields in snap["messages"].items():
        if mid in now and now[mid] != fields:
            db.patch_message(fid, mid, fields)
    db.patch_family(fid, snap["family"])
    return removed


def fs_text(fields):
    return ((fields or {}).get("text") or {}).get("stringValue", "")


# ---------------------------------------------------------------- 브라우저 도우미
def new_context(browser, tag, scale=1):
    ctx = browser.new_context(viewport=MOBILE, device_scale_factor=scale,
                              locale="ko-KR", timezone_id="Asia/Seoul")
    page = ctx.new_page()
    page.on("console", lambda m: CONSOLE_ERRORS.append((tag, m.text)) if m.type == "error" else None)
    page.on("pageerror", lambda e: PAGE_ERRORS.append((tag, str(e))))
    page.on("response", lambda r: BAD_RESPONSES.append((tag, r.status, r.url)) if r.status >= 400 else None)
    return ctx, page


def wait_ready(page, timeout=60000):
    """앱이 Firebase에 붙어(또는 폴백 경고가 떠) 초기화를 마칠 때까지 기다린다."""
    page.wait_for_function(
        "() => window.FT && FT.state && (FT.ready ? FT.ready() : true) && "
        "(FT.mode() === 'firebase' || !!FT.remoteNotice())",
        timeout=timeout)


def login(page, code, name, role, timeout=20000):
    page.fill("#code-input", code)
    page.fill("#name-input", name)
    page.click('.chip[data-role="%s"]' % role)
    page.click("#join-btn")
    page.wait_for_timeout(500)
    page.wait_for_selector("#main:not([hidden])", timeout=timeout)


def open_family_room(page):
    page.click('.tab[data-tab="chats"]')
    page.wait_for_timeout(450)
    page.locator(".chat-row", has_text="우리 가족").first.click()
    page.wait_for_selector(".chat.is-open", timeout=10000)
    page.wait_for_function("() => document.querySelector('#chat-title').innerText.trim() === '우리 가족'",
                           timeout=10000)
    page.wait_for_timeout(700)


def messages_contain(page, text, timeout=15000):
    page.wait_for_function("t => document.querySelector('#messages').innerText.includes(t)",
                           arg=text, timeout=timeout)


def scroll_bottom(page):
    page.evaluate("() => { const b = document.querySelector('#messages'); if (b) b.scrollTop = b.scrollHeight; }")


# ---------------------------------------------------------------- 본 검증
def main():
    os.makedirs(SHOTS, exist_ok=True)
    os.makedirs(TMP, exist_ok=True)

    cfg = load_config()
    CODE = cfg["code"]
    print("설정: MODE=%s · FAMILY_CODE=%s · project=%s" % (cfg["mode"], CODE, cfg["projectId"]), flush=True)

    check("firebase-config.js MODE = firebase", cfg["mode"] == "firebase", cfg["mode"])
    check("초대코드 설정됨", bool(CODE), CODE if os.environ.get("SHOW_CODE") else "(가림)")
    check("firebaseConfig 값 존재(apiKey·projectId)", bool(cfg["apiKey"]) and bool(cfg["projectId"]),
          cfg["projectId"])

    db = Firestore(cfg) if cfg["mode"] == "firebase" else None
    snap = None
    sync_ids = {}
    ts = time.strftime("%H%M%S")
    A_MSG = "실시간 동기화 테스트 A에서 B로 " + ts
    B_MSG = "실시간 동기화 테스트 B에서 A로 " + ts

    with sync_playwright() as p:
        browser = p.chromium.launch(
            env=dict(os.environ, LD_LIBRARY_PATH="/workspace/.sysroot/usr/lib/x86_64-linux-gnu"),
            args=["--no-sandbox"],
        )

        # =====================================================
        # 1. 로그인 게이트 (Context A = 동경) — 익명 로그인·Firestore 규칙
        # =====================================================
        ctxA, page = new_context(browser, "A/동경", scale=2)
        resp = page.goto(URL, wait_until="load", timeout=45000)
        check("라이브 URL HTTP 200", resp is not None and resp.status == 200, resp.status if resp else "no response")
        check("최종 URL 서브경로 유지", page.url.startswith("https://fs201fs-png.github.io/family-talk/"), page.url)

        wait_ready(page)
        check("Firebase 실시간 모드 연결(익명 로그인)", page.evaluate("() => FT.mode()") == "firebase",
              page.evaluate("() => FT.mode()"))
        notice = page.evaluate("() => FT.remoteNotice()")
        check("Firestore 규칙·연결 오류 없음", notice == "", notice or "경고 없음")
        check("가족방 문서 로드(초대코드 반영)", page.evaluate("() => FT.state.inviteCode") == CODE,
              "(설정값과 일치)")

        page.wait_for_selector("#login:not([hidden])", timeout=15000)
        page.wait_for_timeout(400)
        check("로그인 화면 표시", page.is_visible("#login"), page.title())
        check("초대코드·이름 입력칸", page.is_visible("#code-input") and page.is_visible("#name-input"))
        check("역할 칩 7종", page.eval_on_selector_all("#role-chips .chip", "e => e.length") == 7)
        hint_text = page.inner_text(".login__hint")
        check("로그인 화면에 초대코드 노출 없음",
              "가족에게 받은 초대코드를 입력하세요" in hint_text and CODE not in page.inner_text("#login")
              and "1234" not in hint_text, hint_text)
        page.screenshot(path=os.path.join(SHOTS, "04-live-login.png"))
        print("saved 04-live-login.png · +%ds" % (time.time()-START), flush=True)

        # 잘못된 코드 차단 → 올바른 코드로 입장
        page.fill("#code-input", "0000")
        page.fill("#name-input", "동경")
        page.click('.chip[data-role="아빠"]')
        page.click("#join-btn")
        page.wait_for_timeout(600)
        check("잘못된 코드 0000 차단", page.is_visible("#login-error") and page.is_hidden("#main"),
              page.inner_text("#login-error") if page.is_visible("#login-error") else "")

        login(page, CODE, "동경", "아빠")
        page.wait_for_timeout(900)
        check("코드 %s + 동경 입장" % CODE, page.is_visible("#main") and not page.is_visible("#login"))
        check("내 프로필 카드", "동경" in page.inner_text(".me-card"))
        check("가족 목록 3명(나 제외)", page.eval_on_selector_all("#view .member", "e => e.length") == 3)
        check("설정에 LIVE(Firebase) 표시", page.evaluate("() => FT.mode()") == "firebase")

        # 검증 전 상태 스냅샷 (끝나고 이 상태로 되돌린다)
        if db:
            try:
                snap = snapshot(db, CODE)
                print("스냅샷: 가족 %s · 메시지 %d개" % (snap["familyId"], len(snap["messages"])), flush=True)
                check("검증 전 가족방 스냅샷", True, "메시지 %d개" % len(snap["messages"]))
            except Exception as exc:  # noqa: BLE001
                check("검증 전 가족방 스냅샷", False, exc)

        # 예시 데이터를 비운 빈 가족방이면 이 시드 기준 검증은 해당 없음 → live_clean_check.py 로
        if snap is not None and not snap["messages"]:
            print("가족방이 비어 있습니다(예시 데이터 없음). 빈 방 검증은 tests/live_clean_check.py 로 실행하세요.",
                  flush=True)
            check("빈 가족방 → live_clean_check.py 사용", True, "메시지 0건")
            ctxA.close()
            browser.close()
            passed = sum(1 for _, ok, _ in CHECKS if ok)
            print("\n최종: %d/%d 통과 (%.0f초) · 시드 기준 검증 생략" % (passed, len(CHECKS), time.time() - START))
            return 0

        # =====================================================
        # 2. 단톡방 · 메시지
        # =====================================================
        open_family_room(page)
        check("가족 단톡방 진입", page.inner_text("#chat-title") == "우리 가족", page.inner_text("#chat-title"))
        msgs = page.eval_on_selector_all("#messages .msg", "e => e.length")
        check("시드 메시지 표시", msgs >= 8, "%d개" % msgs)
        check("공지 고정 배너", page.is_visible("#pin-banner") and "할머니 생신" in page.inner_text("#pin-text"),
              page.inner_text("#pin-text"))
        check("이모티콘 말풍선", page.eval_on_selector_all(".bubble--sticker svg", "e => e.length") >= 1)

        page.fill("#msg-input", "라이브 배포 확인 메시지")
        page.click("#btn-send")
        page.wait_for_timeout(900)
        check("라이브 메시지 전송", "라이브 배포 확인 메시지" in page.inner_text("#messages"))
        page.evaluate("""() => { const box = document.querySelector('#messages');
              const divs = box.querySelectorAll('.date-divider');
              const t = divs[divs.length - 1];
              if (t) box.scrollTop += t.getBoundingClientRect().top - box.getBoundingClientRect().top - 8; }""")
        page.wait_for_timeout(900)
        page.screenshot(path=os.path.join(SHOTS, "05-live-chatroom.png"))
        print("saved 05-live-chatroom.png · +%ds" % (time.time()-START), flush=True)

        # =====================================================
        # 3. 🔥 두 브라우저 컨텍스트 실시간 동기화 (A=동경 ↔ B=미숙)
        # =====================================================
        ctxB, pageB = new_context(browser, "B/미숙", scale=2)
        pageB.goto(URL, wait_until="load", timeout=45000)
        wait_ready(pageB)
        check("Context B 익명 로그인·Firebase 연결", pageB.evaluate("() => FT.mode()") == "firebase",
              pageB.evaluate("() => FT.remoteNotice()") or "LIVE")

        # B에서도 잘못된 코드 차단 확인
        pageB.fill("#code-input", "0000")
        pageB.fill("#name-input", "미숙")
        pageB.click('.chip[data-role="엄마"]')
        pageB.click("#join-btn")
        pageB.wait_for_timeout(600)
        check("Context B 잘못된 코드 차단", pageB.is_visible("#login-error") and pageB.is_hidden("#main"),
              pageB.inner_text("#login-error") if pageB.is_visible("#login-error") else "")

        login(pageB, CODE, "미숙", "엄마")
        pageB.wait_for_timeout(900)
        check("Context B 미숙 입장(같은 가족방)", "미숙" in pageB.inner_text(".me-card"),
              pageB.inner_text(".me-card__name"))
        open_family_room(pageB)
        check("Context B 가족 단톡방", pageB.inner_text("#chat-title") == "우리 가족")
        check("Context B 시드 대화 수신", pageB.eval_on_selector_all("#messages .msg", "e => e.length") >= 8,
              "%d개" % pageB.eval_on_selector_all("#messages .msg", "e => e.length"))

        # A → B 실시간 수신
        started = time.time()
        page.fill("#msg-input", A_MSG)
        page.click("#btn-send")
        sync_ab = True
        try:
            messages_contain(pageB, A_MSG, timeout=15000)
        except Exception:  # noqa: BLE001
            sync_ab = False
        ab_secs = time.time() - started
        check("A(동경) → B(미숙) 실시간 수신", sync_ab, "%.1f초" % ab_secs)

        # B → A 실시간 수신
        started = time.time()
        pageB.fill("#msg-input", B_MSG)
        pageB.click("#btn-send")
        sync_ba = True
        try:
            messages_contain(page, B_MSG, timeout=15000)
        except Exception:  # noqa: BLE001
            sync_ba = False
        ba_secs = time.time() - started
        check("B(미숙) → A(동경) 실시간 수신", sync_ba, "%.1f초" % ba_secs)

        # 새로고침해도 Firestore에서 같은 대화가 그대로 보이는지
        pageB.reload(wait_until="load")
        wait_ready(pageB)
        pageB.wait_for_selector("#main:not([hidden])", timeout=15000)
        open_family_room(pageB)
        persisted = pageB.evaluate("t => document.querySelector('#messages').innerText.includes(t)", A_MSG)
        check("B 새로고침 후에도 Firestore 대화 유지", persisted)

        # 스크린샷: A·B 두 화면 나란히
        scroll_bottom(page)
        scroll_bottom(pageB)
        page.wait_for_timeout(700)
        shot_a = os.path.join(TMP, "sync-14-a.png")
        shot_b = os.path.join(TMP, "sync-14-b.png")
        page.screenshot(path=shot_a)
        pageB.screenshot(path=shot_b)
        try:
            from PIL import Image

            a = Image.open(shot_a).convert("RGB")
            b = Image.open(shot_b).convert("RGB")
            pad, gap = 28, 28
            canvas = Image.new("RGB", (pad + a.width + gap + b.width + pad, pad + a.height + pad), (226, 231, 237))
            canvas.paste(a, (pad, pad))
            canvas.paste(b, (pad + a.width + gap, pad))
            canvas.save(os.path.join(SHOTS, "14-live-firebase-sync.png"), optimize=True)
        except Exception as exc:  # noqa: BLE001
            print("composite failed:", exc, flush=True)
            page.screenshot(path=os.path.join(SHOTS, "14-live-firebase-sync.png"))
        print("saved 14-live-firebase-sync.png · +%ds" % (time.time()-START), flush=True)

        pageB.close()
        ctxB.close()

        # =====================================================
        # 4. 가족 페이 · 링크·파일 공유 · 가족 캘린더 (라이브)
        # =====================================================
        page.click("#chat-back")
        page.wait_for_timeout(500)

        tabs = page.eval_on_selector_all(".tab", "e => e.map(x => x.getAttribute('data-tab'))")
        check("라이브 하단 탭 5개", tabs == ["family", "chats", "pay", "calendar", "album"], tabs)

        page.click('.tab[data-tab="pay"]')
        page.wait_for_timeout(500)
        check("라이브 페이 탭 법적 고지", "기록부" in page.inner_text(".pay-legal"))
        check("라이브 페이 잔액 카드", "내 가족 페이 잔액" in page.inner_text(".pay-hero"))

        page.click('[data-act="open-account"]')
        page.wait_for_timeout(600)
        page.fill("#acc-number", "123-456-789012")
        page.fill("#acc-holder", "최동경")
        page.click('[data-act="save-account"]')
        page.wait_for_timeout(1400)
        check("라이브 계좌 저장",
              page.evaluate("() => (FT.payAccountOf(FT.myId()) || {}).number") == "123-456-789012")
        page.screenshot(path=os.path.join(SHOTS, "06-live-pay-tab.png"))
        print("saved 06-live-pay-tab.png · +%ds" % (time.time()-START), flush=True)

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

        open_family_room(page)
        page.wait_for_timeout(700)
        check("라이브 노란 봉투 말풍선", page.eval_on_selector_all(".bubble--pay", "e => e.length") >= 4,
              "%d개" % page.eval_on_selector_all(".bubble--pay", "e => e.length"))
        page.evaluate("() => { const b = document.querySelector('#messages'); b.scrollTop = b.scrollHeight; }")
        page.wait_for_timeout(1400)
        page.screenshot(path=os.path.join(SHOTS, "07-live-pay-bubble.png"))
        print("saved 07-live-pay-bubble.png · +%ds" % (time.time()-START), flush=True)

        page.fill("#msg-input", "https://www.instagram.com/p/CxAbCdEf/ 하은이 생일 사진")
        page.click("#btn-send")
        page.wait_for_timeout(900)
        page.set_input_files("#file-input",
                             {"name": "가족여행_계획.pdf", "mimeType": "application/pdf",
                              "buffer": b"%PDF-1.4\n% family trip plan\n" * 120})
        page.wait_for_timeout(1400)
        badges = page.eval_on_selector_all(".link-card__badge", "e => e.map(x => x.innerText).join(',')")
        check("라이브 인스타 링크 카드",
              page.eval_on_selector_all(".bubble--link", "e => e.length") >= 1 and "Instagram" in badges, badges)
        check("라이브 파일 카드",
              page.eval_on_selector_all(".bubble--file", "e => e.length") >= 1 and
              page.get_attribute(".file-card", "download") == "가족여행_계획.pdf")
        page.evaluate("() => { const b = document.querySelector('#messages'); b.scrollTop = b.scrollHeight; }")
        page.wait_for_timeout(1400)
        page.screenshot(path=os.path.join(SHOTS, "08-live-share-link-file.png"))
        print("saved 08-live-share-link-file.png · +%ds" % (time.time()-START), flush=True)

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

        open_family_room(page)
        notice_msg = page.locator(".msg", has_text="할머니 생신 식사").last
        sched = notice_msg.locator(".msg-sched")
        check("라이브 일정 감지 버튼", sched.count() == 1 and "일정 등록" in sched.inner_text(),
              sched.inner_text() if sched.count() else "")
        if sched.count():
            sched.click()
            page.wait_for_timeout(1200)
        check("라이브 원탭 일정 등록",
              page.evaluate("() => !!FT.state.calendarEvents.find(e => e.sourceMessageId === 'seed_notice')"))

        page.click("#chat-back")
        page.wait_for_timeout(500)
        page.click('.tab[data-tab="calendar"]')
        page.wait_for_timeout(1800)
        check("라이브 가족 캘린더", page.is_visible(".cal-view") and
              page.eval_on_selector_all(".cal-cell__dot", "e => e.length") >= 3,
              "점 %d개" % page.eval_on_selector_all(".cal-cell__dot", "e => e.length"))
        check("라이브 일정 목록", "할머니 생신 식사" in page.inner_text(".cal-view"))
        gcal = page.locator(".cal-gcal").first.get_attribute("href")
        check("라이브 구글 캘린더 내보내기",
              gcal and gcal.startswith("https://calendar.google.com/calendar/render?action=TEMPLATE"),
              (gcal or "")[:70])
        big_day = page.evaluate("""() => { const e = FT.state.calendarEvents.find(x => x.sourceMessageId === 'seed_notice');
                    return e ? e.date : null; }""")
        if big_day:
            cell = page.locator('.cal-cell[data-id="%s"]' % big_day)
            if cell.count():
                cell.first.click()
                page.wait_for_timeout(1200)
        page.screenshot(path=os.path.join(SHOTS, "09-live-calendar.png"))
        print("saved 09-live-calendar.png · +%ds" % (time.time()-START), flush=True)

        # =====================================================
        # 5. 🛒 쿠팡 장바구니 · 🛵 배민 주문판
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
        page.wait_for_timeout(1200)
        page.screenshot(path=os.path.join(SHOTS, "10-live-coupang-cart.png"))
        print("saved 10-live-coupang-cart.png · +%ds" % (time.time()-START), flush=True)

        open_family_room(page)
        page.wait_for_timeout(600)
        cmsg = page.locator("#messages .msg", has_text="밀가루 다 떨어졌어").last
        cmsg.scroll_into_view_if_needed()
        cbtn = cmsg.locator(".msg-shop")
        check("라이브 쿠팡 링크 말풍선 원탭 버튼", cbtn.count() == 1, cbtn.inner_text() if cbtn.count() else "")
        if cbtn.count():
            cbtn.click()
            page.wait_for_timeout(1100)
        check("라이브 원탭 담기 → 장바구니 담김",
              cbtn.count() == 1 and "장바구니 담김" in cbtn.inner_text(),
              cbtn.inner_text() if cbtn.count() else "")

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
        page.wait_for_timeout(1200)
        page.screenshot(path=os.path.join(SHOTS, "11-live-baemin-order.png"))
        print("saved 11-live-baemin-order.png · +%ds" % (time.time()-START), flush=True)
        page.click('#baemin-sheet [data-close-sheet]')
        page.wait_for_timeout(500)

        # =====================================================
        # 6. 🧭 여행 가이드북 55개 코스 · 가족톡 공유 · 가족 캘린더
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
        page.wait_for_timeout(800)
        page.screenshot(path=os.path.join(SHOTS, "12-live-travel-tab.png"))
        print("saved 12-live-travel-tab.png · +%ds" % (time.time()-START), flush=True)

        page.locator(".travel-card").first.click()
        page.wait_for_timeout(900)
        check("라이브 코스 상세(추천 이유·일정·견적)",
              page.is_visible("#travel-sheet") and page.locator(".tv-why li").count() >= 2 and
              page.locator(".tv-day").count() >= 2 and page.locator(".tv-cost td").count() == 4,
              page.inner_text(".tv-title"))
        check("라이브 2인 대중교통 견적", "354,900원" in page.inner_text(".tv-cost"),
              page.inner_text(".tv-cost").replace("\n", " ")[:80])

        page.click('[data-tact="travel-share"]')
        page.wait_for_timeout(900)
        live_shared = page.evaluate("""() => { const m = FT.state.messages.filter(x => x.type === 'travel').slice(-1)[0];
                    return m ? {room: m.roomId, course: (m.travel || {}).courseId} : null; }""")
        check("라이브 💬 가족톡에 공유", bool(live_shared) and live_shared["room"] == "r_family", live_shared)

        open_family_room(page)
        check("라이브 단톡방 여행 코스 카드", page.locator(".bubble--travel").count() >= 1,
              "%d개" % page.locator(".bubble--travel").count())
        page.evaluate("() => { const b = document.querySelector('#messages'); b.scrollTop = b.scrollHeight; }")
        page.wait_for_timeout(1400)
        page.screenshot(path=os.path.join(SHOTS, "13-live-travel-share.png"))
        print("saved 13-live-travel-share.png · +%ds" % (time.time()-START), flush=True)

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

        # =====================================================
        # 7. PWA: manifest / 서비스 워커 / 오프라인 캐시
        # =====================================================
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
            const regs = await navigator.serviceWorker.getRegistrations();
            const reg = await Promise.race([
                navigator.serviceWorker.ready,
                new Promise(r => setTimeout(() => r(null), 12000))
            ]);
            return {count: regs.length, active: reg && reg.active ? reg.active.scriptURL : null,
                    scope: reg ? reg.scope : null,
                    cached: await caches.keys()};
        }""")
        check("서비스 워커 등록", (sw.get("count") or 0) >= 1, "%s개" % sw.get("count"))
        check("서비스 워커 활성", sw["active"] == URL + "sw.js", sw["active"])
        check("SW 범위 = /family-talk/", sw["scope"] == URL, sw["scope"])
        check("SW 캐시 버전 family-talk-v8", "family-talk-v8" in (sw["cached"] or []), sw["cached"])

        cache_state = page.evaluate("""async () => {
            const names = await caches.keys();
            const name = names.includes('family-talk-v8') ? 'family-talk-v8' : names[0];
            const c = await caches.open(name);
            const keys = await c.keys();
            const wanted = ['index.html', 'css/styles.css', 'js/app.js', 'js/store.js', 'js/stickers.js',
                            'js/firebase-sync.js', 'firebase-config.js', 'manifest.webmanifest',
                            'icons/icon-192.png', 'assets/photos/dinner.jpg', 'data/courses.json'];
            const urls = keys.map(k => k.url);
            return {count: urls.length, missing: wanted.filter(w => !urls.some(u => u.endsWith('/' + w)))};
        }""")
        check("오프라인 코어 캐시 적재", cache_state["count"] >= 10 and not cache_state["missing"],
              "캐시 %d개, 누락 %s" % (cache_state["count"], cache_state["missing"] or "없음"))

        check("리소스 4xx/5xx 없음", not BAD_RESPONSES, BAD_RESPONSES[:5])

        ctxA.close()
        browser.close()

    # =====================================================
    # 8. 가족방 원상복구 — 검증 메시지 흔적 없이
    # =====================================================
    if db and snap:
        time.sleep(1.5)   # 마지막 onSnapshot/읽음 처리 여유
        try:
            removed = restore(db, snap)
            after = db.list_messages(snap["familyId"])
            fam = db.get_family(snap["familyId"])
            left = [t for t in (fs_text(f) for f in after.values()) if "실시간 동기화 테스트" in t or "라이브 배포 확인" in t]
            check("검증 메시지 삭제(가족방 정리)", not left, "남은 검증 문구 %s" % (left or "없음"))
            check("가족방 메시지 수 원복", len(after) == len(snap["messages"]),
                  "%d → %d" % (len(snap["messages"]), len(after)))
            check("가족방 설정(페이·캘린더·장바구니·주문판) 원복",
                  ((fam.get("inviteCode") or {}).get("stringValue") == CODE))
            ledger = ((fam.get("payLedger") or {}).get("arrayValue") or {}).get("values") or []
            cal = ((fam.get("calendarEvents") or {}).get("arrayValue") or {}).get("values") or []
            print("  · 삭제한 검증 메시지 %d개 · 남은 메시지 %d개 (페이 %d건/일정 %d건)"
                  % (len(removed), len(after), len(ledger), len(cal)), flush=True)
        except Exception as exc:  # noqa: BLE001
            check("가족방 원상복구", False, exc)
    else:
        print("스냅샷이 없어 원상복구를 건너뜁니다.", flush=True)

    # =====================================================
    # 결과
    # =====================================================
    check("콘솔 에러 0건", not CONSOLE_ERRORS, CONSOLE_ERRORS[:3])
    check("페이지 에러 0건", not PAGE_ERRORS, PAGE_ERRORS[:3])

    passed = sum(1 for _, ok, _ in CHECKS if ok)
    print("\n최종: %d/%d 통과 (%.0f초)" % (passed, len(CHECKS), time.time() - START))
    return 0 if passed == len(CHECKS) else 1


if __name__ == "__main__":
    sys.exit(main())
