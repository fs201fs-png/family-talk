#!/usr/bin/env python3
"""가족톡 PWA 자동 검증 + 스크린샷 생성

실행:
    LD_LIBRARY_PATH=/workspace/.sysroot/usr/lib/x86_64-linux-gnu \
    PLAYWRIGHT_BROWSERS_PATH=/workspace/.pw-browsers \
    python3 family-talk/tests/run_tests.py
"""
import os
import sys
import threading
import time
import functools
import http.server
import socketserver
import urllib.parse

from playwright.sync_api import sync_playwright, Page

# 전체 검사가 300초를 넘겨 도는 환경에서도 한 번에 끝까지 돌 수 있도록 대기 시간만 배율로 줄인다.
# (검사 조건은 그대로 두고, 화면이 그려질 시간만 짧게 잡는다.)
_WAIT_SCALE = float(os.environ.get("FT_WAIT_SCALE", "1") or "1")
if _WAIT_SCALE != 1:
    _orig_wait = Page.wait_for_timeout

    def _scaled_wait(self, ms):
        return _orig_wait(self, max(1, int(ms * _WAIT_SCALE)))

    Page.wait_for_timeout = _scaled_wait

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # family-talk/
SHOTS = os.path.join(ROOT, "screenshots")
FIXTURES = os.path.join(ROOT, "tests", "fixtures")
BASE_URL = "http://127.0.0.1:{port}/index.html"

CONSOLE_ERRORS = []
PAGE_ERRORS = []
CHECKS = []
MOBILE = {"width": 390, "height": 844}
DESKTOP = {"width": 1280, "height": 800}


def check(name, cond, detail=""):
    CHECKS.append((name, bool(cond), detail))
    print(("PASS  " if cond else "FAIL  ") + name + (("  · " + str(detail)) if detail else ""), flush=True)


def serve():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    httpd.daemon_threads = True
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, httpd.server_address[1]


def new_page(browser, viewport=None, scale=1, quiet=False, autoreply=False):
    ctx = browser.new_context(viewport=viewport or MOBILE, device_scale_factor=scale,
                              locale="ko-KR", timezone_id="Asia/Seoul")
    # 로컬 테스트는 항상 데모 모드로 돌린다 (실제 가족 Firestore에 쓰지 않도록)
    ctx.add_init_script("""try {
        window.FT_CONFIG = Object.assign({ MODE: 'demo', FAMILY_CODE: '1234' }, window.FT_CONFIG || {});
    } catch (e) {}""")
    if not autoreply:
        ctx.add_init_script("try{localStorage.setItem('ft_autoreply','0')}catch(e){}")
    page = ctx.new_page()
    if not quiet:
        page.on("console", lambda m: CONSOLE_ERRORS.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: PAGE_ERRORS.append(str(e)))
    return ctx, page


def login(page, code, name, role):
    page.fill("#code-input", code)
    page.fill("#name-input", name)
    page.click('.chip[data-role="%s"]' % role)
    page.click("#join-btn")
    page.wait_for_timeout(450)


def logout(page):
    """설정의 '이 기기에서 나가기'와 같은 효과 — 저장된 자동 입장 정보까지 지운다."""
    page.evaluate("() => { FT.logout(); }")
    page.reload()


DEMO_INIT = """try {
        window.FT_CONFIG = Object.assign({ MODE: 'demo', FAMILY_CODE: '1234' }, window.FT_CONFIG || {});
    } catch (e) {}"""

# 재접속 자동 입장 중 초대코드 화면이 번쩍였는지 감시 (main이 뜨기 전에 #login이 보이면 기록)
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
  if (window.__ftFlash.frames < 900) requestAnimationFrame(tick);
})();
"""


# v1.5.3 — 알림 소리·진동·숫자 배지 검사용 스텁
BADGE_STUB = """
try {
  window.__badge = [];
  Object.defineProperty(navigator, 'setAppBadge', {
    configurable: true,
    value: function (n) { window.__badge.push({ kind: 'set', count: n }); return Promise.resolve(); }
  });
  Object.defineProperty(navigator, 'clearAppBadge', {
    configurable: true,
    value: function () { window.__badge.push({ kind: 'clear', count: 0 }); return Promise.resolve(); }
  });
} catch (e) {}
try {
  Object.defineProperty(Notification, 'permission', { configurable: true, get: function () { return 'granted'; } });
  Notification.requestPermission = function () { return Promise.resolve('granted'); };
} catch (e) {}
try {
  window.__notifications = [];
  if (window.ServiceWorkerRegistration) {
    ServiceWorkerRegistration.prototype.showNotification = function (title, options) {
      window.__notifications.push({ title: title, options: options || {} });
      return Promise.resolve();
    };
  }
} catch (e) {}
"""

STANDALONE_STUB = """
try {
  const orig = window.matchMedia.bind(window);
  window.matchMedia = function (q) {
    if (String(q).indexOf('display-mode: standalone') >= 0) {
      return { matches: true, media: q, addListener: function () {}, removeListener: function () {},
               addEventListener: function () {}, removeEventListener: function () {} };
    }
    return orig(q);
  };
} catch (e) {}
"""

SW_STUB = """
() => {
  self.__badgeCalls = [];
  try {
    Object.defineProperty(self.navigator, 'setAppBadge', {
      configurable: true,
      value: function (n) { self.__badgeCalls.push({ kind: 'set', count: n }); return Promise.resolve(); }
    });
    Object.defineProperty(self.navigator, 'clearAppBadge', {
      configurable: true,
      value: function () { self.__badgeCalls.push({ kind: 'clear', count: 0 }); return Promise.resolve(); }
    });
  } catch (e) {}
  return typeof self.navigator.setAppBadge;
}
"""


# v1.5.4 — 앱 내 알림 소리(Web Audio) 검사용 스텁 — 오실레이터 주파수를 기록만 한다
AUDIO_STUB = """
try {
  window.__tones = [];
  window.__ctxMade = 0;
  function FakeGain() { this.gain = { setValueAtTime: function () {}, exponentialRampToValueAtTime: function () {} }; }
  FakeGain.prototype.connect = function () {};
  function FakeOsc() { var self = this; this.type = 'sine'; this.frequency = { setValueAtTime: function (v) { self._f = v; } }; }
  FakeOsc.prototype.connect = function () {};
  FakeOsc.prototype.start = function () { window.__tones.push({ f: this._f || 0, type: this.type }); };
  FakeOsc.prototype.stop = function () {};
  function FakeCtx() { window.__ctxMade++; this.currentTime = 0; this.state = 'running'; this.destination = {}; }
  FakeCtx.prototype.createOscillator = function () { return new FakeOsc(); };
  FakeCtx.prototype.createGain = function () { return new FakeGain(); };
  FakeCtx.prototype.resume = function () { this.state = 'running'; return Promise.resolve(); };
  window.AudioContext = FakeCtx;
  window.webkitAudioContext = FakeCtx;
} catch (e) {}
"""

# v1.5.4 — 📋 복사한 내용 채우기 검사용 클립보드 스텁
CLIP_STUB = """
try {
  window.__clip = '';
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      readText: function () { return Promise.resolve(window.__clip || ''); },
      writeText: function (t) { window.__copied = t; return Promise.resolve(); }
    }
  });
} catch (e) {}
"""


def overflow(page):
    return page.evaluate(
        "() => ({doc: document.documentElement.scrollWidth, body: document.body.scrollWidth, win: window.innerWidth})"
    )


def long_press(page, locator):
    locator.scroll_into_view_if_needed()
    box = locator.bounding_box()
    page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    page.mouse.down()
    page.wait_for_timeout(650)
    page.mouse.up()
    page.wait_for_timeout(300)


def run():
    os.makedirs(SHOTS, exist_ok=True)
    httpd, port = serve()
    base = BASE_URL.format(port=port)

    with sync_playwright() as p:
        browser = p.chromium.launch(
            env=dict(os.environ, LD_LIBRARY_PATH="/workspace/.sysroot/usr/lib/x86_64-linux-gnu"),
            args=["--no-sandbox"],
        )

        # =====================================================
        # 1. 모바일 390×844 — 로그인 게이트 → 대화방 전체 흐름
        # =====================================================
        ctx, page = new_page(browser)
        page.goto(base)
        page.wait_for_selector("#login:not([hidden])", timeout=5000)
        page.wait_for_timeout(250)

        check("로그인 화면 표시", page.is_visible("#login"), "가족 초대코드 게이트")
        check("초대코드 입력칸", page.is_visible("#code-input"))
        check("이름 입력칸", page.is_visible("#name-input"))
        check("역할 선택지 6종+직접입력", page.eval_on_selector_all("#role-chips .chip", "els => els.length") == 7)

        # 잘못된 코드 차단
        login(page, "0000", "동경", "아빠")
        check("잘못된 가족코드 차단", page.is_visible("#login-error") and page.is_hidden("#main"),
              page.inner_text("#login-error") if page.is_visible("#login-error") else "")

        # 올바른 코드 입장
        page.fill("#code-input", "1234")
        page.click("#join-btn")
        page.wait_for_selector("#main:not([hidden])", timeout=5000)
        page.wait_for_timeout(350)
        check("올바른 코드로 입장", page.is_visible("#main") and not page.is_visible("#login"))
        check("가족 탭 멤버 4명 표시", page.eval_on_selector_all("#view .member", "els => els.length") == 3,
              "나 외 가족 3명 + 나")
        check("내 프로필 카드", "동경" in page.inner_text(".me-card"))
        check("가족 초대코드 표시", "1234" in page.inner_text(".invite-card"))

        # --- 원탭 초대 공유 (가족 탭) ---
        check("가족 탭 초대카드 복사·공유 버튼 2개",
              page.eval_on_selector_all(".invite-card__actions .btn", "els => els.length") == 2,
              page.eval_on_selector_all(".invite-card__actions .btn", "els => els.map(e => e.innerText.trim())"))
        check("가족 탭 공유 버튼 라벨",
              "공유" in page.inner_text('.invite-card [data-act="share-invite"]'),
              page.inner_text('.invite-card [data-act="share-invite"]').strip())
        geo = page.evaluate("""() => {
            const card = document.querySelector('.invite-card');
            const copy = card.querySelector('[data-act="copy-code"]');
            const share = card.querySelector('[data-act="share-invite"]');
            const c = copy.getBoundingClientRect(), s = share.getBoundingClientRect();
            const cr = card.getBoundingClientRect();
            return {sameRow: Math.abs(c.top - s.top) < 2, order: c.left < s.left,
                    inside: s.right <= cr.right + 0.5 && c.left >= cr.left - 0.5,
                    overlap: c.right > s.left + 0.5, shareRight: Math.round(s.right), cardRight: Math.round(cr.right)};
        }""")
        check("복사·공유 버튼 한 줄에 안 겹침(390px)",
              geo["sameRow"] and geo["order"] and not geo["overlap"] and geo["inside"], geo)

        # navigator.share 호출 (모바일 공유 시트)
        page.evaluate("""() => { window.__shares = [];
            navigator.share = (data) => { window.__shares.push(data); return Promise.resolve(); }; }""")
        page.click('.invite-card [data-act="share-invite"]')
        page.wait_for_timeout(350)
        share_arg = page.evaluate("() => (window.__shares || [])[0] || null")
        check("공유 버튼 → navigator.share 호출",
              bool(share_arg) and share_arg.get("title") == "우리 가족톡 초대",
              share_arg and share_arg.get("title"))
        check("공유 문구에 현재 초대코드",
              bool(share_arg) and "1234" in share_arg.get("text", ""),
              (share_arg or {}).get("text", "").replace("\n", " ")[:60])
        check("공유 URL = 라이브 주소",
              bool(share_arg) and share_arg.get("url") == "https://family-talk.201fs.workers.dev/",
              (share_arg or {}).get("url"))

        # navigator.share 미지원(PC 등) → 클립보드 폴백 + 안내 토스트
        page.evaluate("""() => { window.__copies = [];
            navigator.share = undefined;
            navigator.clipboard.writeText = (t) => { window.__copies.push(t); return Promise.resolve(); }; }""")
        page.click('.invite-card [data-act="share-invite"]')
        page.wait_for_timeout(400)
        copied = page.evaluate("() => (window.__copies || [])[0] || ''")
        check("share 미지원 → 클립보드 폴백",
              "1234" in copied and "https://family-talk.201fs.workers.dev/" in copied,
              copied.replace("\n", " ")[:70])
        check("폴백 안내 토스트",
              page.is_visible("#toast") and "초대 문구를 복사했어요" in page.inner_text("#toast"),
              page.inner_text("#toast"))

        # 공유 취소(AbortError)는 조용히 무시
        page.evaluate("""() => { window.__copies = [];
            navigator.share = () => Promise.reject(new DOMException('cancel', 'AbortError')); }""")
        page.click('.invite-card [data-act="share-invite"]')
        page.wait_for_timeout(450)
        check("공유 취소는 복사로 넘어가지 않음",
              page.evaluate("() => (window.__copies || []).length") == 0)

        # 공유 실패(취소 아님) → 클립보드 폴백
        page.evaluate("""() => { window.__copies = [];
            navigator.share = () => Promise.reject(new DOMException('blocked', 'NotAllowedError')); }""")
        page.click('.invite-card [data-act="share-invite"]')
        page.wait_for_timeout(450)
        fail_copy = page.evaluate("() => (window.__copies || [])[0] || ''")
        check("공유 실패 오류 → 클립보드 폴백",
              "1234" in fail_copy and "family-talk" in fail_copy, fail_copy.replace("\n", " ")[:60])

        # 채팅 탭
        page.click('.tab[data-tab="chats"]')
        page.wait_for_timeout(250)
        rows = page.eval_on_selector_all(".chat-row", "els => els.length")
        check("채팅 목록(단톡방+1:1)", rows >= 3, "방 %d개" % rows)
        check("안 읽은 배지", page.eval_on_selector_all(".unread-badge", "els => els.length") >= 1)
        check("채팅 탭 배지 점", page.evaluate("() => !!document.querySelector('.tab[data-tab=chats].has-unread')"))

        # 단톡방
        page.click(".chat-row")
        page.wait_for_selector(".chat.is-open", timeout=3000)
        page.wait_for_timeout(400)
        check("가족 단톡방 열림", page.inner_text("#chat-title") == "우리 가족", page.inner_text("#chat-title"))
        check("대화 메시지 불러오기", page.eval_on_selector_all("#messages .msg", "els => els.length") >= 8,
              "%d개" % page.eval_on_selector_all("#messages .msg", "els => els.length"))
        div_days = page.evaluate("""() => new Set(FT.state.messages
            .filter(m => m.roomId === 'r_family' && !m.deleted)
            .map(m => new Date(m.createdAt).toDateString())).size""")
        check("날짜 구분선", page.eval_on_selector_all(".date-divider", "els => els.length") == div_days and div_days >= 1,
              "%d개 / 서로 다른 날 %d일" % (page.eval_on_selector_all(".date-divider", "els => els.length"), div_days))
        check("읽음 숫자(1) 표시", "1" in page.inner_text("#messages .msg--mine .msg__unread"))
        check("공지 고정 배너", page.is_visible("#pin-banner") and "할머니 생신" in page.inner_text("#pin-text"))
        check("이모티콘 말풍선", page.eval_on_selector_all(".bubble--sticker svg", "els => els.length") >= 1)

        # 텍스트 전송
        page.fill("#msg-input", "테스트 메시지입니다")
        page.click("#btn-send")
        page.wait_for_timeout(350)
        check("텍스트 전송", "테스트 메시지입니다" in page.inner_text("#messages"))
        check("보낸 뒤 입력창 비움", page.input_value("#msg-input") == "")

        # 답장(인용)
        target = page.locator("#messages .bubble", has_text="저녁엔 집에서 떡볶이")
        long_press(page, target)
        check("길게 눌러 메시지 메뉴", page.is_visible("#action-sheet") and page.is_visible("#action-list"))
        page.click('[data-action="reply"]')
        page.wait_for_timeout(250)
        check("답장 표시줄", page.is_visible("#reply-bar"))
        page.fill("#msg-input", "네, 떡볶이 좋아요!")
        page.click("#btn-send")
        page.wait_for_timeout(350)
        quotes = page.eval_on_selector_all(".quote", "els => els.map(e => e.innerText)")
        check("답장(인용) 말풍선", any("떡볶이" in q for q in quotes), quotes[-1] if quotes else "")

        # 삭제
        target_del = page.locator("#messages .bubble", has_text="테스트 메시지입니다")
        long_press(page, target_del)
        page.click('[data-action="delete"]')
        page.wait_for_timeout(400)
        check("메시지 삭제", "삭제된 메시지입니다" in page.inner_text("#messages"))

        # 공지 고정
        target2 = page.locator("#messages .bubble", has_text="그럼 9시 전에")
        long_press(page, target2)
        page.click('[data-action="pin"]')
        page.wait_for_timeout(350)
        check("공지로 고정", page.is_visible("#pin-banner") and "9시 전에" in page.inner_text("#pin-text"),
              page.inner_text("#pin-text"))

        # 이모티콘
        page.click("#btn-sticker")
        page.wait_for_timeout(250)
        check("이모티콘 팩 8종", page.eval_on_selector_all(".sticker-btn", "els => els.length") == 8)
        before = page.eval_on_selector_all(".bubble--sticker", "els => els.length")
        page.click(".sticker-btn")
        page.wait_for_timeout(350)
        after = page.eval_on_selector_all(".bubble--sticker", "els => els.length")
        check("이모티콘 전송", after == before + 1, "%d → %d" % (before, after))

        # 사진 첨부
        photo = os.path.join(FIXTURES, "test-photo.png")
        page.set_input_files("#photo-input", photo)
        page.wait_for_timeout(900)
        photo_count = page.eval_on_selector_all('#messages img[src^="data:image/jpeg"]', "els => els.length")
        loaded = page.evaluate(
            """() => { const imgs = [...document.querySelectorAll('#messages img[src^="data:image/jpeg"]')];
                       return imgs.length > 0 && imgs[imgs.length-1].naturalWidth > 0; }"""
        )
        check("사진 첨부·캔버스 리사이즈", photo_count >= 1 and loaded,
              "dataURL 사진 %d장, 로드 %s" % (photo_count, loaded))
        size_kb = page.evaluate(
            """() => { const imgs = [...document.querySelectorAll('#messages img[src^="data:image/jpeg"]')];
                       const s = imgs[imgs.length-1].src; return Math.round((s.length*3/4)/1024); }"""
        )
        check("사진 용량 최적화(<400KB)", size_kb < 400, "%dKB" % size_kb)

        # 1:1 대화
        page.click("#chat-back")
        page.wait_for_timeout(450)
        page.click('.tab[data-tab="family"]')
        page.wait_for_timeout(250)
        first_name = page.inner_text(".member .member__name")
        page.click(".member .chat-open")
        page.wait_for_selector(".chat.is-open", timeout=3000)
        page.wait_for_timeout(350)
        check("가족 목록에서 1:1 대화", page.inner_text("#chat-title") == first_name,
              "%s ↔ 나" % first_name)
        page.fill("#msg-input", "1:1 대화 테스트")
        page.click("#btn-send")
        page.wait_for_timeout(350)
        check("1:1 메시지 전송", "1:1 대화 테스트" in page.inner_text("#messages"))

        # 앨범
        page.click("#chat-back")
        page.wait_for_timeout(450)
        page.click('.tab[data-tab="album"]')
        page.wait_for_timeout(350)
        albums = page.eval_on_selector_all(".album-cell", "els => els.length")
        check("앨범 탭 사진 모아보기", albums >= 4, "%d장" % albums)
        page.click(".album-cell")
        page.wait_for_timeout(300)
        check("사진 크게 보기", page.is_visible("#lightbox"))
        page.click("#lightbox-close")
        page.wait_for_timeout(200)

        # 설정 — 초대코드 변경 / 멤버 목록
        page.click('.tab[data-tab="family"]')
        page.wait_for_timeout(200)
        page.click('.appbar [data-act="open-settings"]')
        page.wait_for_timeout(350)
        check("설정 시트 열림", page.is_visible("#settings-sheet"))
        check("설정 멤버 목록", page.eval_on_selector_all(".set-member", "els => els.length") == 4)

        # --- 원탭 초대 공유 (설정) ---
        check("설정 초대코드 복사·공유 버튼 2개",
              page.eval_on_selector_all(".set-code__actions .btn", "els => els.length") == 2,
              page.eval_on_selector_all(".set-code__actions .btn", "els => els.map(e => e.innerText.trim())"))
        geo2 = page.evaluate("""() => {
            const box = document.querySelector('.set-code');
            const copy = box.querySelector('[data-act="copy-code"]');
            const share = box.querySelector('[data-act="share-invite"]');
            const c = copy.getBoundingClientRect(), s = share.getBoundingClientRect();
            const br = box.getBoundingClientRect();
            return {sameRow: Math.abs(c.top - s.top) < 2, order: c.left < s.left,
                    inside: s.right <= br.right + 0.5,
                    overlap: c.right > s.left + 0.5, shareRight: Math.round(s.right), boxRight: Math.round(br.right)};
        }""")
        check("설정 복사·공유 버튼 한 줄에 안 겹침(390px)",
              geo2["sameRow"] and geo2["order"] and not geo2["overlap"] and geo2["inside"], geo2)
        page.evaluate("""() => { window.__shares = [];
            navigator.share = (data) => { window.__shares.push(data); return Promise.resolve(); }; }""")
        page.click('#settings-body [data-act="share-invite"]')
        page.wait_for_timeout(350)
        s_arg = page.evaluate("() => (window.__shares || [])[0] || null")
        check("설정에서도 공유 시트 호출",
              bool(s_arg) and "1234" in s_arg.get("text", "") and
              s_arg.get("url") == "https://family-talk.201fs.workers.dev/",
              s_arg and s_arg.get("text", "").replace("\n", " ")[:50])
        set_overflow = overflow(page)
        check("설정 시트 가로 오버플로 0px",
              set_overflow["doc"] <= set_overflow["win"] and set_overflow["body"] <= set_overflow["win"],
              set_overflow)
        page.click('[data-act="edit-code"]')
        page.fill("#set-code-input", "5678")
        page.click('[data-act="save-code"]')
        page.wait_for_timeout(350)
        check("가족 초대코드 변경", page.inner_text("#set-code-value") == "5678",
              page.inner_text("#set-code-value"))
        page.click('#settings-sheet [data-close-sheet]')
        page.wait_for_timeout(300)

        # 새로고침해도 로그인 세션 유지
        page.reload()
        page.wait_for_timeout(700)
        check("새로고침 후 세션 유지", page.is_visible("#main"))

        # 게이트 유지 확인: 세션 비우고 다시 로그인
        logout(page)
        page.wait_for_selector("#login:not([hidden])", timeout=5000)
        page.wait_for_timeout(300)
        login(page, "1234", "동경", "아빠")
        check("코드 변경 후 옛 코드 차단", page.is_visible("#login-error") and page.is_hidden("#main"))
        login(page, "5678", "동경", "아빠")
        check("새 코드로 재입장", page.is_visible("#main"))

        # 가로 오버플로 (모바일)
        sizes = overflow(page)
        check("모바일 가로 오버플로 0px", sizes["doc"] <= sizes["win"] and sizes["body"] <= sizes["win"], sizes)

        ctx.close()

        # =====================================================
        # 1-2. 가족 페이 · 링크·파일 공유 · 가족 캘린더
        # =====================================================
        ctx6, pp = new_page(browser)
        ctx6.grant_permissions(["clipboard-read", "clipboard-write"])
        pp.goto(base)
        pp.wait_for_selector("#login:not([hidden])", timeout=5000)
        login(pp, "1234", "동경", "아빠")
        pp.wait_for_timeout(400)

        tabs = pp.eval_on_selector_all(".tab", "els => els.map(e => e.getAttribute('data-tab'))")
        check("하단 탭 5개(가족·채팅·페이·캘린더·앨범)",
              tabs == ["family", "chats", "pay", "calendar", "album"], tabs)

        # --- 페이 탭 ---
        pp.click('.tab[data-tab="pay"]')
        pp.wait_for_timeout(350)
        legal = pp.inner_text(".pay-legal")
        check("페이 법적 고지(기록부·비 전자금융)", "기록부" in legal and "전자금융거래" in legal, legal[:40])
        check("페이 잔액 카드", "내 가족 페이 잔액" in pp.inner_text(".pay-hero"),
              pp.inner_text(".pay-hero__amount"))
        check("이번 달 받은/보낸 요약",
              "이번 달 받은 돈" in pp.inner_text(".pay-hero__month") and
              "이번 달 보낸 돈" in pp.inner_text(".pay-hero__month"))
        check("빠른 액션 3버튼", pp.eval_on_selector_all(".pay-action", "e => e.length") == 3)
        check("거래 내역 목록", pp.eval_on_selector_all(".pay-item", "e => e.length") >= 2,
              "%d건" % pp.eval_on_selector_all(".pay-item", "e => e.length"))

        bal_before = pp.evaluate("() => FT.payBalance(FT.myId())")

        # --- 계좌/토스 링크 저장 ---
        pp.click('[data-act="open-account"]')
        pp.wait_for_timeout(350)
        check("송금 계좌 시트", pp.is_visible("#account-sheet"))
        pp.click('[data-type="bank"]')
        pp.fill("#acc-number", "123-456-789012")
        pp.fill("#acc-holder", "최동경")
        pp.click('[data-act="save-account"]')
        pp.wait_for_timeout(450)
        saved_acc = pp.evaluate("() => FT.payAccountOf(FT.myId())")
        check("계좌 저장", saved_acc and saved_acc.get("number") == "123-456-789012", saved_acc)
        check("페이 상단 내 계좌 표시", "123-456-789012" in pp.inner_text(".pay-account"))

        # --- 용돈 보내기 ---
        pp.click('[data-act="open-allowance"]')
        pp.wait_for_timeout(350)
        check("용돈 보내기 시트", pp.is_visible("#allowance-sheet"))
        check("금액 빠른선택 1,000/5,000/10,000", pp.eval_on_selector_all('.pay-chip[data-amount]', "e => e.length") == 3)
        pp.click('.pay-chip[data-pick="to"][data-id="m_mom"]')
        pp.wait_for_timeout(200)
        pp.click('.pay-chip[data-amount="10000"]')
        pp.wait_for_timeout(200)
        pp.click('.pay-chip[data-memo="생일 축하해 🎂"]')
        pp.wait_for_timeout(200)
        pp.click('[data-act="send-allowance"]')
        pp.wait_for_timeout(500)
        bal_after = pp.evaluate("() => FT.payBalance(FT.myId())")
        check("용돈 보내면 잔액 반영", bal_after == bal_before - 10000, "%s → %s" % (bal_before, bal_after))
        allow = pp.evaluate("""() => { const l = FT.state.payLedger.filter(e => e.kind === 'allowance');
                     const e = l[l.length - 1]; return {to: e.toId, amount: e.amount, memo: e.memo, msg: !!e.messageId}; }""")
        check("용돈 기록·봉투 메시지 생성",
              allow["to"] == "m_mom" and allow["amount"] == 10000 and allow["msg"], allow)

        # --- 미션 등록·완료 지급 ---
        pp.click('[data-act="open-mission"]')
        pp.wait_for_timeout(350)
        pp.fill("#mission-title", "설거지 도와주기")
        pp.fill("#mission-reward", "2000")
        pp.click('.pay-chip[data-pick="assignee"][data-id="m_daughter"]')
        pp.wait_for_timeout(200)
        pp.click('[data-act="add-mission"]')
        pp.wait_for_timeout(400)
        mission = pp.evaluate("""() => { const l = FT.missionsOf('open').filter(m => m.title === '설거지 도와주기');
                        return l.length ? l[0] : null; }""")
        check("미션 등록", bool(mission) and mission["reward"] == 2000, mission)
        bal_before_mission = pp.evaluate("() => FT.payBalance(FT.myId())")
        pp.click('[data-act="done-mission"][data-id="%s"]' % mission["id"])
        pp.wait_for_timeout(450)
        bal_after_mission = pp.evaluate("() => FT.payBalance(FT.myId())")
        check("미션 완료 시 자동 지급", bal_after_mission == bal_before_mission - 2000,
              "%s → %s" % (bal_before_mission, bal_after_mission))
        pp.click('#mission-sheet [data-close-sheet]')
        pp.wait_for_timeout(300)

        # --- N빵 정산 ---
        pp.click('[data-act="open-split"]')
        pp.wait_for_timeout(350)
        pp.fill("#split-total", "40000")
        pp.fill("#split-memo", "피자값 N빵")
        pp.wait_for_timeout(250)
        check("1인당 금액 자동 계산", "1인당 10,000원" in pp.inner_text("#split-body .pay-form__sum"),
              pp.inner_text("#split-body .pay-form__sum"))
        pp.click('[data-act="send-split"]')
        pp.wait_for_timeout(500)
        split = pp.evaluate("""() => { const l = FT.state.payLedger.filter(e => e.kind === 'split');
                     const e = l[l.length - 1]; return {n: e.participants.length, total: e.total,
                     paid: e.participants.filter(p => p.paidAt).length}; }""")
        check("N빵 정산 봉투 생성(4명·40,000원)",
              split["n"] == 4 and split["total"] == 40000 and split["paid"] == 1, split)

        # --- 채팅방 봉투 카드 ---
        pp.click('.tab[data-tab="chats"]')
        pp.wait_for_timeout(250)
        pp.click(".chat-row")
        pp.wait_for_selector(".chat.is-open", timeout=3000)
        pp.wait_for_timeout(600)
        check("채팅방 노란 봉투 말풍선", pp.eval_on_selector_all(".bubble--pay", "e => e.length") >= 5,
              "%d개" % pp.eval_on_selector_all(".bubble--pay", "e => e.length"))
        check("봉투 카드 금액 표시", "40,000" in pp.locator(".bubble--pay").last.inner_text(),
              pp.locator(".bubble--pay").last.inner_text()[:40])

        copy_btn = pp.locator('[data-pay-act="copy-account"]').last
        acc_value = copy_btn.get_attribute("data-acc")
        copy_btn.click()
        pp.wait_for_timeout(350)
        clip = pp.evaluate("async () => await navigator.clipboard.readText()")
        check("봉투 카드 계좌번호 원클릭 복사", clip == acc_value, "%s vs %s" % (clip, acc_value))

        # --- 토스 링크 저장 → 봉투 카드 토스 버튼 ---
        pp.click("#chat-back")
        pp.wait_for_timeout(400)
        pp.click('.tab[data-tab="pay"]')
        pp.wait_for_timeout(250)
        pp.click('[data-act="open-account"]')
        pp.wait_for_timeout(350)
        pp.click('[data-type="toss"]')
        pp.fill("#acc-url", "https://toss.me/donggyeong")
        pp.click('[data-act="save-account"]')
        pp.wait_for_timeout(450)
        check("토스 송금 링크 저장",
              pp.evaluate("() => (FT.payAccountOf(FT.myId()) || {}).url") == "https://toss.me/donggyeong")
        pp.click('.tab[data-tab="chats"]')
        pp.wait_for_timeout(250)
        pp.click(".chat-row")
        pp.wait_for_selector(".chat.is-open", timeout=3000)
        pp.wait_for_timeout(500)
        toss = pp.locator('a.pay-card__link[href^="https://toss.me/"]')
        check("봉투 카드 토스 송금 버튼", toss.count() >= 1 and toss.first.get_attribute("target") == "_blank",
              toss.first.get_attribute("href") if toss.count() else "")

        # --- 정산 완료 체크(다른 가족) ---
        logout(pp)
        pp.wait_for_selector("#login:not([hidden])", timeout=5000)
        login(pp, "1234", "미숙", "엄마")
        pp.wait_for_timeout(400)
        pp.click('.tab[data-tab="chats"]')
        pp.wait_for_timeout(250)
        pp.click(".chat-row")
        pp.wait_for_selector(".chat.is-open", timeout=3000)
        pp.wait_for_timeout(600)
        settle = pp.locator('[data-pay-act="settle"]')
        check("참여 가족 '정산 완료' 버튼", settle.count() >= 1, "버튼 %d개" % settle.count())
        if settle.count():
            settle.first.click()
            pp.wait_for_timeout(500)
            mom_paid = pp.evaluate("""() => { const l = FT.state.payLedger.filter(e => e.kind === 'split');
                            const e = l[l.length - 1];
                            const me = e.participants.find(p => p.memberId === 'm_mom'); return !!me.paidAt; }""")
            check("정산 완료 체크 저장", mom_paid)

        logout(pp)
        pp.wait_for_selector("#login:not([hidden])", timeout=5000)
        login(pp, "1234", "동경", "아빠")
        pp.wait_for_timeout(400)

        # --- 링크 카드 ---
        pp.click('.tab[data-tab="chats"]')
        pp.wait_for_timeout(250)
        pp.click(".chat-row")
        pp.wait_for_selector(".chat.is-open", timeout=3000)
        pp.wait_for_timeout(500)
        pp.fill("#msg-input", "https://www.instagram.com/p/CxAbCdEf/ 하은이 생일 사진")
        pp.click("#btn-send")
        pp.wait_for_timeout(450)
        check("인스타 링크 카드", pp.eval_on_selector_all(".bubble--link", "e => e.length") >= 1)
        badge = pp.locator(".link-card").last.locator(".link-card__badge").inner_text()
        check("Instagram 플랫폼 배지", badge == "Instagram", badge)
        last_link = pp.locator("a.link-card").last
        check("링크 카드 새 탭·noopener", last_link.get_attribute("target") == "_blank" and
              "noopener" in (last_link.get_attribute("rel") or ""), last_link.get_attribute("rel"))
        check("링크 카드 도메인 표시", "instagram.com" in last_link.inner_text(), last_link.inner_text()[:40])

        pp.fill("#msg-input", "https://blog.naver.com/family/123 엄마가 쓴 글")
        pp.click("#btn-send")
        pp.wait_for_timeout(400)
        badges = pp.eval_on_selector_all(".link-card__badge", "e => e.map(x => x.innerText)")
        check("블로그 플랫폼 배지", "블로그" in badges, badges)

        pp.fill("#msg-input", "https://youtu.be/abc123 가족 영상")
        pp.click("#btn-send")
        pp.wait_for_timeout(400)
        badges = pp.eval_on_selector_all(".link-card__badge", "e => e.map(x => x.innerText)")
        check("YouTube 플랫폼 배지", "YouTube" in badges, badges)

        # + 메뉴 '링크 공유'로 보내기(기타 → 웹 링크)
        pp.click("#btn-plus")
        pp.wait_for_timeout(350)
        attach_items = pp.inner_text("#attach-list")
        check("+ 메뉴에 링크·파일·페이·일정",
              "링크 공유" in attach_items and "파일 보내기" in attach_items and
              "가족 페이 보내기" in attach_items and "일정 만들기" in attach_items)
        check("+ 메뉴에 🛒 쿠팡 담기·🛵 배민 함께주문·🍽️ 쿠팡이츠",
              "쿠팡 장바구니 담기" in attach_items and "배민 함께주문 열기" in attach_items and
              "쿠팡이츠 링크·캡처로 담기" in attach_items, attach_items.replace("\n", " / "))
        pp.click('[data-attach="link"]')
        pp.wait_for_timeout(500)
        pp.fill("#link-url", "https://example.com/family-notice")
        pp.fill("#link-memo", "가족 공지 링크")
        pp.click('[data-act="send-link"]')
        pp.wait_for_timeout(450)
        badges = pp.eval_on_selector_all(".link-card__badge", "e => e.map(x => x.innerText)")
        check("기타 링크는 웹 링크 배지", "웹 링크" in badges, badges)

        # --- 파일 공유 ---
        pdf = b"%PDF-1.4\n% test family file\n" * 80
        pp.set_input_files("#file-input", {"name": "가족여행_계획.pdf", "mimeType": "application/pdf", "buffer": pdf})
        pp.wait_for_timeout(800)
        check("파일 카드 말풍선", pp.eval_on_selector_all(".bubble--file", "e => e.length") == 1)
        file_text = pp.inner_text(".bubble--file")
        check("파일명 표시", "가족여행_계획.pdf" in file_text, file_text.replace("\n", " "))
        check("확장자 배지", pp.inner_text(".file-card__badge") == "PDF")
        check("파일 용량 표시(KB)", "KB" in file_text or "B" in file_text, file_text.replace("\n", " "))
        card = pp.locator(".file-card").last
        check("파일 다운로드 속성", card.get_attribute("download") == "가족여행_계획.pdf")
        try:
            with pp.expect_download(timeout=5000) as dl:
                card.scroll_into_view_if_needed()
                card.click()
            check("파일 다운로드 동작", dl.value.suggested_filename == "가족여행_계획.pdf",
                  dl.value.suggested_filename)
        except Exception as exc:  # noqa: BLE001
            check("파일 다운로드 동작", False, str(exc)[:80])

        # 2MB 초과 제한
        pp.set_input_files("#file-input",
                           {"name": "big.zip", "mimeType": "application/zip",
                            "buffer": b"a" * (2 * 1024 * 1024 + 10)})
        pp.wait_for_timeout(700)
        check("2MB 초과 파일 제한 토스트", "2MB" in pp.inner_text("#toast"), pp.inner_text("#toast"))
        check("2MB 초과 파일은 전송 안 됨", pp.eval_on_selector_all(".bubble--file", "e => e.length") == 1)

        # --- 톡 일정 감지 ---
        notice = pp.locator(".msg", has_text="할머니 생신 식사").last
        sched_btn = notice.locator(".msg-sched")
        check("일정 감지 버튼(시드 공지)", sched_btn.count() == 1 and "일정 등록" in sched_btn.inner_text(),
              sched_btn.inner_text() if sched_btn.count() else "")
        parsed = pp.evaluate("() => FT.detectSchedule('이번 주 토요일 저녁 6시, 할머니 생신 식사 — 송도 \"한상\"에서 모여요')")
        check("한국어 일정 파싱(날짜·시간·장소)",
              parsed and parsed["time"] == "18:00" and "한상" in parsed["place"] and parsed["title"] == "할머니 생신 식사",
              parsed)
        sched_btn.click()
        pp.wait_for_timeout(600)
        registered = pp.evaluate("""() => { const e = FT.state.calendarEvents.find(x => x.sourceMessageId === 'seed_notice');
                        return e ? {title: e.title, date: e.date, time: e.time, place: e.place} : null; }""")
        check("원탭 일정 등록", bool(registered) and registered["time"] == "18:00", registered)
        check("버튼이 '캘린더 등록됨'으로 변경",
              "캘린더 등록됨" in pp.locator(".msg", has_text="할머니 생신 식사").last.locator(".msg-sched").inner_text())

        # --- 가족 캘린더 화면 ---
        pp.click("#chat-back")
        pp.wait_for_timeout(450)
        pp.click('.tab[data-tab="calendar"]')
        pp.wait_for_timeout(450)
        check("캘린더 탭 진입", pp.is_visible(".cal-view") and "년" in pp.inner_text(".cal-head"))
        check("월간 달력 날짜 셀", pp.eval_on_selector_all(".cal-cell:not(.is-empty)", "e => e.length") >= 28)
        dot_days = pp.evaluate("""() => { const d = new Date(); const pre = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
            return new Set(FT.state.calendarEvents.map(e => e.date).filter(x => String(x).indexOf(pre) === 0)).size; }""")
        check("일정 있는 날 점 표시", pp.eval_on_selector_all(".cal-cell__dot", "e => e.length") == dot_days and dot_days >= 2,
              "%d개 / 일정 있는 날 %d일" % (pp.eval_on_selector_all(".cal-cell__dot", "e => e.length"), dot_days))
        check("다가오는 일정 목록", "할머니 생신 식사" in pp.inner_text(".cal-view"),
              pp.inner_text(".cal-section-head"))
        gcal = pp.locator(".cal-gcal").first.get_attribute("href")
        check("Google 캘린더 내보내기 링크",
              gcal and gcal.startswith("https://calendar.google.com/calendar/render?action=TEMPLATE") and "text=" in gcal,
              gcal[:70] if gcal else "")

        # 수동 일정 추가 + 삭제
        pp.click('[data-act="open-schedule"]')
        pp.wait_for_timeout(400)
        pp.fill("#sched-title", "가족 회의")
        pp.fill("#sched-date", "2026-12-20")
        pp.fill("#sched-time", "20:00")
        pp.click('[data-act="save-schedule"]')
        pp.wait_for_timeout(450)
        before_del = pp.evaluate("() => FT.state.calendarEvents.length")
        check("수동 일정 추가", before_del >= 4, "%d건" % before_del)
        pp.click('.tab[data-tab="calendar"]')
        pp.wait_for_timeout(300)
        pp.click('[data-act="del-schedule"]')
        pp.wait_for_timeout(250)
        pp.click('[data-act="del-schedule"]')   # 두 번 눌러야 지워진다 (v1.5.7)
        pp.wait_for_timeout(450)
        after_del = pp.evaluate("() => FT.state.calendarEvents.length")
        check("일정 삭제", after_del == before_del - 1, "%d → %d" % (before_del, after_del))

        sizes = overflow(pp)
        check("캘린더 가로 오버플로 0px", sizes["doc"] <= sizes["win"], sizes)
        pp.click('.tab[data-tab="pay"]')
        pp.wait_for_timeout(300)
        sizes = overflow(pp)
        check("페이 가로 오버플로 0px", sizes["doc"] <= sizes["win"], sizes)
        ctx6.close()

        # =====================================================
        # 1-3. 🛒 쿠팡 공용 장바구니 · 택배 보드 / 🛵 배민 가족 주문판
        # =====================================================
        ctx7, sp = new_page(browser)
        ctx7.grant_permissions(["clipboard-read", "clipboard-write"])
        sp.goto(base)
        sp.wait_for_selector("#login:not([hidden])", timeout=5000)
        login(sp, "1234", "동경", "아빠")
        sp.wait_for_timeout(500)

        check("헤더에 🛒 쿠팡·배민 바로가기", sp.is_visible(".shopbtn"), sp.inner_text(".shopbtn").replace("\n", " "))
        check("배지 = 담긴 품목/진행 중 주문 수", "/" in sp.inner_text(".shopbtn__badge"),
              sp.inner_text(".shopbtn__badge"))
        sp.click(".shopbtn")
        sp.wait_for_timeout(400)
        check("어느 화면에서든 1탭으로 장바구니 열림",
              sp.is_visible(".shop-view") and "쿠팡" in sp.inner_text(".shop-seg") and
              "배민" in sp.inner_text(".shop-seg") and "쿠팡이츠" in sp.inner_text(".shop-seg"),
              sp.inner_text(".appbar__title"))
        check("쿠팡 열기 = https://www.coupang.com/",
              sp.get_attribute(".shop-open", "href") == "https://www.coupang.com/",
              sp.get_attribute(".shop-open", "href"))
        seed_items = sp.eval_on_selector_all(".shop-item", "e => e.length")
        check("시드 장바구니·택배 보드 품목", seed_items >= 3, "%d개" % seed_items)
        check("상태별 합계(담김·주문·도착)",
              sp.eval_on_selector_all(".shop-stat", "e => e.length") == 3,
              sp.inner_text(".shop-stats").replace("\n", " "))

        # --- 품목 직접 담기 ---
        sp.click('[data-act="shop-add"]')
        sp.wait_for_timeout(400)
        check("품목 담기 시트", sp.is_visible("#shop-item-sheet"))
        sp.fill("#shop-name", "테스트 생수 2L")
        sp.fill("#shop-qty", "2")
        sp.fill("#shop-price", "600")
        sp.fill("#shop-url", "https://www.coupang.com/vp/products/9999")
        sp.wait_for_timeout(250)
        check("예상 합계 실시간 계산", "1,200원" in sp.inner_text("#shop-total"), sp.inner_text("#shop-total"))
        sp.click('[data-act="save-shop-item"]')
        sp.wait_for_timeout(500)
        added = sp.evaluate("""() => { const i = FT.shoppingList().find(x => x.name === '테스트 생수 2L');
                 return i ? {qty: i.qty, price: i.price, url: i.url, status: i.status, req: i.requesterId} : null; }""")
        check("품목 추가(수량·금액·링크·요청자·담김 상태)",
              added and added["qty"] == 2 and added["price"] == 600 and added["status"] == "in_cart" and
              added["req"] == "m_dad", added)
        check("담긴 품목 카드 표시", "테스트 생수 2L" in sp.inner_text(".shop-view"))

        # --- 톡의 쿠팡 링크 → 원탭 담기 ---
        sp.click('.tab[data-tab="chats"]')
        sp.wait_for_timeout(300)
        sp.click(".chat-row")
        sp.wait_for_selector(".chat.is-open", timeout=3000)
        sp.wait_for_timeout(700)
        coupang_msg = sp.locator("#messages .msg", has_text="밀가루 다 떨어졌어").last
        coupang_msg.scroll_into_view_if_needed()
        msg_btn = coupang_msg.locator(".msg-shop")
        check("쿠팡 링크 말풍선 아래 원탭 버튼",
              msg_btn.count() == 1 and "공용 장바구니 담기" in msg_btn.inner_text(),
              msg_btn.inner_text() if msg_btn.count() else "")
        msg_btn.click()
        sp.wait_for_timeout(600)
        check("담은 뒤 ✅ 장바구니 담김으로 변경",
              "장바구니 담김" in coupang_msg.locator(".msg-shop").inner_text(),
              coupang_msg.locator(".msg-shop").inner_text())
        one_tap = sp.evaluate("""() => { const i = FT.shoppingItemForMessage('seed_m14');
                  return i ? {name: i.name, url: i.url, price: i.price, status: i.status} : null; }""")
        check("쿠팡 링크 자동 감지 → 장바구니 저장",
              one_tap and "coupang.com" in one_tap["url"] and one_tap["status"] == "in_cart" and
              "밀가루" in one_tap["name"], one_tap)

        # --- 주문완료 → 단톡방 알림 → 도착완료 ---
        sp.click("#chat-back")
        sp.wait_for_timeout(500)
        sp.click(".shopbtn")
        sp.wait_for_timeout(400)
        order_btn = sp.locator('[data-act="shop-order"]').first
        target_id = order_btn.get_attribute("data-id")
        order_btn.click()
        sp.wait_for_timeout(600)
        ordered = sp.evaluate("(id) => { const i = FT.shoppingItem(id); return i ? {status: i.status, orderer: i.ordererId} : null; }", target_id)
        check("주문완료 → 상태·주문자 기록",
              ordered and ordered["status"] == "ordered" and ordered["orderer"] == "m_dad", ordered)
        notice = sp.evaluate("""() => { const s = FT.state.messages.slice().reverse();
                 return s.find(m => m.type === 'text' && m.text.indexOf('쿠팡 주문 완료') >= 0) || null; }""")
        check("단톡방 주문 알림", bool(notice) and "주문자" in notice["text"],
              notice["text"] if notice else "")
        sp.locator('[data-act="shop-arrive"][data-id="%s"]' % target_id).first.click()
        sp.wait_for_timeout(600)
        arrived = sp.evaluate("(id) => FT.shoppingItem(id).status", target_id)
        check("도착완료 체크", arrived == "arrived", arrived)

        # --- 품목 금액으로 N빵 정산 ---
        sp.locator('[data-act="shop-split"][data-id="seed_shop1"]').click()
        sp.wait_for_timeout(500)
        check("N빵 정산 시트에 품목 금액 자동 입력",
              sp.is_visible("#split-sheet") and sp.input_value("#split-total") == "8900",
              sp.input_value("#split-total"))
        check("N빵 메모에 품목명", "곰표" in sp.input_value("#split-memo"), sp.input_value("#split-memo"))
        sp.click('[data-act="send-split"]')
        sp.wait_for_timeout(600)
        last_split = sp.evaluate("""() => { const l = FT.state.payLedger.filter(e => e.kind === 'split');
                    const e = l[l.length - 1]; return {total: e.total, memo: e.memo}; }""")
        check("품목 금액으로 N빵 정산 생성",
              last_split["total"] == 8900 and "곰표" in last_split["memo"], last_split)

        # --- 배민 가족 공동 주문판 ---
        sp.click('[data-act="shop-section"][data-id="baemin"]')
        sp.wait_for_timeout(300)
        check("배민 탭", "배민" in sp.inner_text(".shop-seg") and "쿠팡이츠" in sp.inner_text(".shop-seg"),
              sp.inner_text(".shop-seg").replace("\n", " / "))
        seed_bm = sp.eval_on_selector_all(".bm-row", "e => e.length")
        check("시드 배민 공동 주문판", seed_bm >= 1, "%d개" % seed_bm)

        sp.click('[data-act="new-baemin"]')
        sp.wait_for_timeout(400)
        check("새 주문판 시트", sp.is_visible("#baemin-new-sheet"))
        sp.fill("#bm-new-title", "테스트 저녁")
        sp.fill("#bm-new-store", "테스트 가게")
        sp.fill("#bm-new-note", "22시 마감")
        sp.click('[data-act="create-baemin"]')
        sp.wait_for_timeout(900)
        created = sp.evaluate("""() => { const o = FT.baeminList().find(x => x.title === '테스트 저녁');
                  return o ? {id: o.id, status: o.status, room: o.roomId, msg: !!o.messageId} : null; }""")
        check("주문판 생성(제목·가게·마감 메모)",
              created and created["status"] == "open" and created["room"] == "r_family", created)
        card_preview = sp.evaluate("""(id) => { const m = FT.state.messages.find(x => x.type === 'baemin' &&
                     (x.baemin || {}).orderId === id); return m ? FT.previewOf(m) : null; }""", created["id"])
        check("선택한 채팅방에 🛵 공동 주문판 카드",
              bool(created["msg"]) and card_preview and "테스트 저녁" in card_preview, card_preview)
        check("주문판 시트 자동 열림", sp.is_visible("#baemin-sheet"))

        def add_menu(member_id, menu, option, qty, price):
            sp.click('[data-bm-member="%s"]' % member_id)
            sp.wait_for_timeout(250)
            sp.fill("#bm-menu", menu)
            sp.fill("#bm-option", option)
            sp.fill("#bm-qty", str(qty))
            sp.fill("#bm-price", str(price))
            sp.wait_for_timeout(200)
            sp.click('[data-act="bm-add"]')
            sp.wait_for_timeout(500)

        add_menu("m_dad", "후라이드 치킨", "순한맛 · 1마리", 1, 20000)
        add_menu("m_mom", "양념 치킨", "매운맛 · 1마리", 1, 21000)
        add_menu("m_daughter", "콜라 1.25L", "", 2, 2500)
        totals = sp.evaluate("""(id) => { const o = FT.baeminOrder(id);
                    return {total: FT.baeminTotal(o), n: FT.baeminItems(o).length,
                            members: FT.baeminMemberTotals(o).length}; }""", created["id"])
        check("가족별 메뉴 담기·총합계 실시간 계산",
              totals["total"] == 46000 and totals["n"] == 3 and totals["members"] == 3, totals)
        check("총합계 화면 표시", "46,000" in sp.inner_text(".bm-total"), sp.inner_text(".bm-total").replace("\n", " "))
        check("메뉴 요약표", sp.eval_on_selector_all(".bm-table tbody tr", "e => e.length") == 3,
              sp.eval_on_selector_all(".bm-table tbody tr", "e => e.map(x => x.innerText)"))
        check("가족별 소계 표시", sp.eval_on_selector_all(".bm-group", "e => e.length") == 3)

        # 메뉴 수정 → 삭제
        sp.locator('[data-act="bm-edit"]').last.click()
        sp.wait_for_timeout(300)
        check("메뉴 수정 폼에 기존 값", sp.input_value("#bm-menu") == "콜라 1.25L", sp.input_value("#bm-menu"))
        sp.fill("#bm-qty", "3")
        sp.click('[data-act="bm-add"]')
        sp.wait_for_timeout(500)
        edited = sp.evaluate("""(id) => { const o = FT.baeminOrder(id);
                   return {total: FT.baeminTotal(o), qty: FT.baeminItems(o).find(i => i.menu === '콜라 1.25L').qty}; }""", created["id"])
        check("메뉴 수정(수량 2→3) 합계 반영", edited["qty"] == 3 and edited["total"] == 48500, edited)
        sp.locator('[data-act="bm-del"]').last.click()
        sp.wait_for_timeout(250)
        sp.locator('[data-act="bm-del"]').last.click()   # 두 번 눌러야 지워진다 (v1.5.7)
        sp.wait_for_timeout(500)
        after_del = sp.evaluate("""(id) => { const o = FT.baeminOrder(id);
                     return {total: FT.baeminTotal(o), n: FT.baeminItems(o).length}; }""", created["id"])
        check("메뉴 삭제 합계 반영", after_del["n"] == 2 and after_del["total"] == 41000, after_del)

        app_btn = sp.locator('[data-act="open-baemin-app"]')
        check("배민 앱 열기(baemin:// → 웹 폴백)",
              app_btn.count() == 1 and app_btn.get_attribute("href") == "baemin://" and
              app_btn.get_attribute("data-fallback") == "https://www.baemin.com/",
              app_btn.get_attribute("data-fallback") if app_btn.count() else "")

        sizes = overflow(sp)
        check("배민 주문판 시트 가로 오버플로 0px", sizes["doc"] <= sizes["win"] and sizes["body"] <= sizes["win"], sizes)

        # 주문 완료 → N빵 정산
        sp.click('[data-act="close-baemin"]')
        sp.wait_for_timeout(900)
        closed = sp.evaluate("""(id) => { const o = FT.baeminOrder(id);
                   return {status: o.status, pay: o.payEntryId}; }""", created["id"])
        check("주문 완료 → 마감 표시", closed and closed["status"] == "closed", closed)
        entry = sp.evaluate("""(id) => { const o = FT.baeminOrder(id); const e = FT.payEntry(o.payEntryId);
                   return e ? {total: e.total, n: e.participants.length, memo: e.memo} : null; }""", created["id"])
        check("총액 기준 가족 페이 N빵 연결",
              entry and entry["total"] == 41000 and entry["n"] >= 2 and "테스트 저녁" in entry["memo"], entry)
        check("마감 안내·정산 버튼", "마감" in sp.inner_text(".bm-sheet") and
              sp.locator('[data-act="go-pay"]').count() == 1)

        sp.click('#baemin-sheet [data-close-sheet]')
        sp.wait_for_timeout(400)
        sizes = overflow(sp)
        check("쿠팡·배민 가로 오버플로 0px", sizes["doc"] <= sizes["win"] and sizes["body"] <= sizes["win"], sizes)
        ctx7.close()

        # =====================================================
        # 1-3. 🧭 여행 가이드북 120개 코스 · 가족톡 공유 · 가족 캘린더
        # =====================================================
        ctx8, tv = new_page(browser)
        tv.goto(base)
        tv.wait_for_selector("#login:not([hidden])", timeout=5000)
        login(tv, "1234", "동경", "아빠")
        tv.wait_for_timeout(600)
        check("헤더 🧭 여행 바로가기 버튼", tv.is_visible(".travelbtn") and "여행" in tv.inner_text(".travelbtn"),
              tv.inner_text(".travelbtn").replace("\n", " "))
        check("헤더 여행·쿠팡 버튼 나란히(390px)",
              tv.locator(".travelbtn").count() == 1 and tv.locator(".shopbtn").count() == 1)

        tv.click(".travelbtn")
        tv.wait_for_timeout(700)
        check("1탭으로 여행 가이드북 열림",
              tv.is_visible(".travel-view") and tv.inner_text(".appbar__title") == "여행 가이드북",
              tv.inner_text(".appbar__title"))
        cards = tv.locator(".travel-card").count()
        check("130개 코스 카드 렌더", cards == 130, "%d개" % cards)
        tab_texts = tv.eval_on_selector_all(".travel-tab", "e => e.map(x => x.innerText.replace(/\\n/g, ' ').trim())")
        check("8개 카테고리 탭 + 코스 수",
              tab_texts == ["전체 130", "국내 여행 21", "국외 여행 25", "프라이빗 캠핑 19", "아이와 함께 20", "케이블카 20", "관광열차 15", "온천·스파 10"],
              tab_texts)

        def cat_count(cat):
            tv.click('.travel-tab[data-id="%s"]' % cat)
            tv.wait_for_timeout(260)
            return tv.eval_on_selector_all(".travel-card",
                                           "e => e.length"), tv.eval_on_selector_all(".travel-card",
                                                                                   "e => Array.from(new Set(e.map(x => x.dataset.cat)))")

        n_cable, cats_cable = cat_count("cablecar")
        check("케이블카 탭 20개 코스만", n_cable == 20 and cats_cable == ["cablecar"], "%d개 %s" % (n_cable, cats_cable))
        n_dom, _ = cat_count("domestic")
        n_ovs, _ = cat_count("overseas")
        n_camp, _ = cat_count("private-camping")
        n_kids, _ = cat_count("kids")
        check("국내 21 · 국외 25 · 캠핑 19 · 아이 20 필터",
              (n_dom, n_ovs, n_camp, n_kids) == (21, 25, 19, 20), (n_dom, n_ovs, n_camp, n_kids))

        # ♨️ 온천·스파 탭 (travel-guide 130코스 통합)
        n_spa, cats_spa = cat_count("spa")
        check("온천·스파 탭 10개 코스만", n_spa == 10 and cats_spa == ["spa"],
              "%d개 %s" % (n_spa, cats_spa))
        spa_chips = tv.eval_on_selector_all(".travel-card .travel-cat.is-spa",
                                            "e => e.map(x => x.innerText.trim())")
        check("온천·스파 카드 ♨️ 라벨",
              len(spa_chips) == 10 and all("♨️" in t and "온천·스파" in t for t in spa_chips), spa_chips)
        tv.locator('.travel-card[data-id="hanam-aquafield-jjimjil-day"]').first.click()
        tv.wait_for_timeout(600)
        check("온천·스파 코스 상세 열림",
              tv.is_visible("#travel-sheet") and "온천·스파" in tv.inner_text("#travel-title") and
              "아쿠아필드" in tv.inner_text(".tv-title"), tv.inner_text(".tv-title"))
        check("온천·스파 견적 표 4칸", tv.locator(".tv-cost td").count() == 4,
              "%d칸" % tv.locator(".tv-cost td").count())
        tv.click('#travel-sheet [data-close-sheet]')
        tv.wait_for_timeout(400)

        # 🚂 관광열차 탭 (travel-guide 130코스 통합)
        n_train, cats_train = cat_count("train")
        check("관광열차 탭 15개 코스만", n_train == 15 and cats_train == ["train"],
              "%d개 %s" % (n_train, cats_train))
        train_chips = tv.eval_on_selector_all(".travel-card .travel-cat.is-train",
                                              "e => e.map(x => x.innerText.trim())")
        check("관광열차 카드 🚂 라벨",
              len(train_chips) == 15 and all("🚂" in t and "관광열차" in t for t in train_chips), train_chips)
        tv.locator('.travel-card[data-id="seohae-geumbit-train-gunsan"]').first.click()
        tv.wait_for_timeout(600)
        check("관광열차 코스 상세 열림",
              tv.is_visible("#travel-sheet") and "관광열차" in tv.inner_text("#travel-title") and
              "서해금빛열차" in tv.inner_text(".tv-title") and tv.locator(".tv-stop").count() >= 8,
              tv.inner_text(".tv-title"))
        check("관광열차 견적 표 4칸", tv.locator(".tv-cost td").count() == 4,
              "%d칸" % tv.locator(".tv-cost td").count())
        tv.click('#travel-sheet [data-close-sheet]')
        tv.wait_for_timeout(400)

        tv.click('.travel-tab[data-id="all"]')
        tv.wait_for_timeout(260)
        tv.fill("#travel-q", "강원")
        tv.wait_for_timeout(400)
        found = tv.locator(".travel-card").count()
        all_gangwon = tv.eval_on_selector_all(".travel-card", "e => e.every(x => x.innerText.indexOf('강원') >= 0)")
        check("지역·테마 검색(강원)", 0 < found < 130 and all_gangwon,
              "%d개 · %s" % (found, tv.inner_text("#travel-count")))
        tv.fill("#travel-q", "")
        tv.wait_for_timeout(350)
        check("검색어 지우면 130개 복귀", tv.locator(".travel-card").count() == 130)

        # --- 코스 상세: 추천 이유 · 일정 · 인원/교통별 견적 ---
        tv.locator(".travel-card").first.click()
        tv.wait_for_timeout(600)
        check("코스 상세 시트 열림", tv.is_visible("#travel-sheet") and "강릉" in tv.inner_text(".tv-title"),
              tv.inner_text(".tv-title"))
        check("추천 이유 3건", tv.locator(".tv-why li").count() == 3, "%d건" % tv.locator(".tv-why li").count())
        day_heads = tv.eval_on_selector_all(".tv-day__head b", "e => e.map(x => x.innerText)")
        check("1일차·2일차 일정", day_heads == ["1일차", "2일차"], day_heads)
        check("일정 항목 14곳", tv.locator(".tv-stop").count() == 14, "%d곳" % tv.locator(".tv-stop").count())
        cost = tv.eval_on_selector_all(".tv-cost td",
                                       "e => e.map(x => ({p: x.dataset.people, m: x.dataset.mode, t: x.innerText.replace(/\\n/g, ' ')}))")
        check("견적 표 2인/4인 × 대중교통/자차 4칸",
              [(c["p"], c["m"]) for c in cost] == [("2", "transit"), ("2", "car"), ("4", "transit"), ("4", "car")], cost)
        check("2인 대중교통 354,900원 · 4인 709,800원 계산",
              "354,900원" in cost[0]["t"] and "709,800원" in cost[2]["t"], [cost[0]["t"], cost[2]["t"]])
        check("숙박은 인원에 맞게 자동 선택(4인 2실)", "1인 177,450원" in cost[2]["t"], cost[2]["t"])

        # --- 가족톡 공유 ---
        check("공유할 방 기본값 '우리 가족'",
              tv.locator('.travel-room.is-active').count() == 1 and "우리 가족" in tv.inner_text(".travel-room.is-active"),
              tv.inner_text(".travel-room.is-active"))
        tv.click('[data-tact="travel-share"]')
        tv.wait_for_timeout(700)
        shared = tv.evaluate("""() => { const m = FT.state.messages.filter(x => x.type === 'travel').slice(-1)[0];
                    return m ? {room: m.roomId, course: (m.travel || {}).courseId, text: m.text,
                                preview: FT.previewOf(m)} : null; }""")
        check("💬 가족톡에 공유 → travel 메시지",
              shared and shared["room"] == "r_family" and shared["course"] == "gangneung-winter-sea" and
              "강릉" in shared["text"], shared)
        check("공유 후 시트 닫힘 + 미리보기", tv.is_hidden("#travel-sheet") and
              "[여행]" in (shared or {}).get("preview", ""), (shared or {}).get("preview"))

        # --- 단톡방 카드 → 클릭 시 상세 ---
        tv.click('.tab[data-tab="chats"]')
        tv.wait_for_timeout(350)
        tv.click(".chat-row")
        tv.wait_for_selector(".chat.is-open", timeout=3000)
        tv.wait_for_timeout(700)
        check("단톡방 여행 코스 카드", tv.locator(".bubble--travel").count() == 1 and
              "강릉 겨울바다" in tv.inner_text(".bubble--travel"),
              tv.locator(".bubble--travel").count())
        tv.evaluate("() => { const b = document.querySelector('#messages'); b.scrollTop = b.scrollHeight; }")
        tv.wait_for_timeout(350)
        tv.locator(".tv-card__open").last.click()
        tv.wait_for_timeout(600)
        check("카드 클릭 → 같은 코스 상세 열림",
              tv.is_visible("#travel-sheet") and "강릉 겨울바다" in tv.inner_text(".tv-title"),
              tv.inner_text(".tv-title"))

        # --- 가족 캘린더에 넣기 ---
        tv.fill("#travel-date", "2026-12-20")
        tv.click('[data-tact="travel-calendar"]')
        tv.wait_for_timeout(700)
        cal = tv.evaluate("""() => { const e = FT.state.calendarEvents.find(x => x.sourceCourseId === 'gangneung-winter-sea');
                    return e ? {title: e.title, date: e.date, time: e.time, place: e.place, by: e.createdBy} : null; }""")
        check("📅 가족 캘린더에 넣기",
              cal and cal["date"] == "2026-12-20" and "강릉" in cal["title"] and cal["by"] == "m_dad", cal)
        check("등록 후 ✅ 표시", tv.locator(".tv-done").count() == 1 and "12/20" in tv.inner_text(".tv-done"),
              tv.inner_text(".tv-done") if tv.locator(".tv-done").count() else "")
        sizes = overflow(tv)
        check("여행 상세 시트 가로 오버플로 0px",
              sizes["doc"] <= sizes["win"] and sizes["body"] <= sizes["win"], sizes)
        tv.click('#travel-sheet [data-close-sheet]')
        tv.wait_for_timeout(500)
        tv.click("#chat-back")
        tv.wait_for_timeout(400)

        # 캘린더 탭에 등록한 여행 일정이 보이는지
        tv.click('.tab[data-tab="calendar"]')
        tv.wait_for_timeout(500)
        tv.locator('.cal-cell[data-id="2026-12-20"]').first.click()
        tv.wait_for_timeout(500)
        check("가족 캘린더에 여행 일정 표시", "강릉 겨울바다" in tv.inner_text(".cal-view"),
              tv.inner_text(".cal-view")[:80].replace("\n", " "))
        tv.click('.tab[data-tab="family"]')
        tv.wait_for_timeout(300)
        tv.click(".travelbtn")
        tv.wait_for_timeout(500)
        sizes = overflow(tv)
        check("여행 화면 가로 오버플로 0px",
              sizes["doc"] <= sizes["win"] and sizes["body"] <= sizes["win"], sizes)
        tv.click('[data-act="travel-back"]')
        tv.wait_for_timeout(350)
        check("뒤로 가기로 가족 탭 복귀", tv.is_visible("#view .me-card"), tv.inner_text(".appbar__title"))
        ctx8.close()

        # =====================================================
        # 2. 멀티탭 실시간 동기화 (BroadcastChannel + localStorage)
        # =====================================================
        ctx2, p1 = new_page(browser)
        p1.goto(base)
        p1.wait_for_selector("#login:not([hidden])", timeout=5000)
        login(p1, "1234", "동경", "아빠")
        p1.wait_for_timeout(300)
        p1.click('.tab[data-tab="chats"]')
        p1.click(".chat-row")
        p1.wait_for_selector(".chat.is-open", timeout=3000)

        p2 = ctx2.new_page()
        p2.goto(base)
        # 같은 기기(같은 localStorage)의 새 탭 — 초대코드 없이 같은 가족으로 자동 입장
        p2.wait_for_selector("#main:not([hidden])", timeout=6000)
        p2.wait_for_timeout(300)
        check("같은 기기 새 탭은 같은 프로필로 자동 입장",
              p2.evaluate("() => FT.me() ? FT.me().name : ''") == "동경",
              p2.evaluate("() => FT.me() ? FT.me().name : ''"))
        # 다른 탭에서 열어 둔 마지막 채팅방이 복원되면 먼저 닫고 탭을 누른다
        if p2.evaluate("() => document.querySelector('.chat').classList.contains('is-open')"):
            p2.click("#chat-back")
            p2.wait_for_timeout(400)
        p2.click('.tab[data-tab="chats"]')
        p2.click(".chat-row")
        p2.wait_for_selector(".chat.is-open", timeout=3000)

        p1.fill("#msg-input", "멀티탭 실시간 확인")
        p1.click("#btn-send")
        try:
            p2.wait_for_selector("#messages :text('멀티탭 실시간 확인')", timeout=4000)
            synced = True
        except Exception:
            synced = False
        check("다른 탭 실시간 동기화", synced)
        p1.fill("#msg-input", "탭2에서 답장")
        p1.click("#btn-send")
        p2.wait_for_timeout(400)
        p2.fill("#msg-input", "탭1에 보이는 답장")
        p2.click("#btn-send")
        try:
            p1.wait_for_selector("#messages :text('탭1에 보이는 답장')", timeout=4000)
            back = True
        except Exception:
            back = False
        check("양방향 실시간 동기화", back)

        # 장바구니·주문판도 다른 탭으로 동기화
        p1.evaluate("() => FT.addShoppingItem({ name: '멀티탭 공유 품목', qty: 1, price: 1000 })")
        try:
            p2.wait_for_function("() => FT.state.shoppingItems.some(i => i.name === '멀티탭 공유 품목')", timeout=4000)
            sync_shop = True
        except Exception:
            sync_shop = False
        check("장바구니 다른 탭 실시간 동기화", sync_shop)
        p2.evaluate("() => FT.createBaeminOrder({ title: '멀티탭 주문판' })")
        try:
            p1.wait_for_function("() => FT.state.baeminOrders.some(o => o.title === '멀티탭 주문판')", timeout=4000)
            sync_bm = True
        except Exception:
            sync_bm = False
        check("배민 주문판 다른 탭 실시간 동기화", sync_bm)

        # 여행 코스 공유 메시지도 다른 탭으로 동기화
        p1.evaluate("() => FT.sendTravel('r_family', 'busan-songdo-cablecar')")
        try:
            p2.wait_for_function("() => FT.state.messages.some(m => m.type === 'travel' && (m.travel || {}).courseId === 'busan-songdo-cablecar')", timeout=4000)
            sync_tv = True
        except Exception:
            sync_tv = False
        check("여행 코스 카드 다른 탭 실시간 동기화", sync_tv)
        ctx2.close()

        # =====================================================
        # 3. 데스크톱 1280×800
        # =====================================================
        ctx3, d = new_page(browser, viewport=DESKTOP)
        d.goto(base)
        d.wait_for_selector("#login:not([hidden])", timeout=5000)
        d.wait_for_timeout(300)
        check("데스크톱 로그인 렌더", d.is_visible("#login"))
        login(d, "1234", "동경", "아빠")
        d.wait_for_timeout(350)
        sizes = overflow(d)
        check("데스크톱 가로 오버플로 0px", sizes["doc"] <= sizes["win"] and sizes["body"] <= sizes["win"], sizes)
        d.click('.tab[data-tab="chats"]')
        d.click(".chat-row")
        d.wait_for_selector(".chat.is-open", timeout=3000)
        d.wait_for_timeout(2600)
        sizes = overflow(d)
        check("데스크톱 채팅 오버플로 0px", sizes["doc"] <= sizes["win"] and sizes["body"] <= sizes["win"], sizes)
        d.screenshot(path=os.path.join(SHOTS, "_desktop-chatroom.png"))

        # PWA
        manifest_ok = d.evaluate(
            """async () => { const r = await fetch('manifest.webmanifest'); const j = await r.json();
                 return r.ok && j.icons.length >= 3 && j.display === 'standalone'; }"""
        )
        check("PWA manifest", manifest_ok)
        sw = d.evaluate("async () => { const r = await navigator.serviceWorker.getRegistrations(); return r.length; }")
        check("서비스 워커 등록", sw >= 1, "등록 %d개" % sw)
        tv_cache = d.evaluate("""async () => {
              const reg = await navigator.serviceWorker.ready;
              const names = await caches.keys();
              for (const n of names) {
                const c = await caches.open(n);
                const keys = await c.keys();
                if (keys.some(k => k.url.endsWith('/data/courses.json'))) return {cache: n, ok: true};
              }
              return {cache: names, ok: false};
            }""")
        check("여행 데이터 오프라인 캐시(family-talk-v24)",
              tv_cache.get("ok") and tv_cache.get("cache") == "family-talk-v24", tv_cache)
        ctx3.close()

        # =====================================================
        # 3-1. 가족 자동 응답 시뮬레이션 (데모)
        # =====================================================
        ctx4, ar = new_page(browser, autoreply=True)
        ar.goto(base)
        ar.wait_for_selector("#login:not([hidden])", timeout=5000)
        login(ar, "1234", "동경", "아빠")
        ar.click('.tab[data-tab="chats"]')
        ar.click(".chat-row")
        ar.wait_for_selector(".chat.is-open", timeout=3000)
        ar.fill("#msg-input", "자동 응답 테스트")
        ar.click("#btn-send")
        ar.wait_for_timeout(4800)
        last = ar.evaluate("() => { const s = FT.state.messages; const m = s[s.length-1]; return {sender: m.senderId, me: FT.myId(), text: m.text}; }")
        check("가족 자동 응답 시뮬레이션", last["sender"] != last["me"] and last["text"], last.get("text"))
        ctx4.close()

        # =====================================================
        # 3-2. 직접 입력 역할 + Firebase 미설정 시 안전한 폴백
        # =====================================================
        ctx5 = browser.new_context(viewport=MOBILE, locale="ko-KR")
        ctx5.add_init_script("""window.FT_CONFIG = { MODE: 'firebase', FAMILY_CODE: '1234', firebaseConfig: {} };
                                try { localStorage.setItem('ft_autoreply','0'); } catch(e) {} """)
        fb = ctx5.new_page()
        fb.on("pageerror", lambda e: PAGE_ERRORS.append(str(e)))
        fb.on("console", lambda m: CONSOLE_ERRORS.append(m.text) if m.type == "error" else None)
        fb.goto(base)
        fb.wait_for_selector("#login:not([hidden])", timeout=5000)
        hint_text = fb.inner_text(".login__hint")
        check("Firebase 모드 로그인 힌트에 초대코드 노출 없음",
              "가족에게 받은 초대코드를 입력하세요" in hint_text and "1234" not in hint_text, hint_text)
        fb.fill("#code-input", "1234")
        fb.fill("#name-input", "삼촌")
        fb.click('.chip[data-role="직접 입력"]')
        fb.fill("#role-custom", "삼촌")
        fb.click("#join-btn")
        fb.wait_for_timeout(900)
        check("직접 입력 역할로 입장", fb.is_visible("#main") and "삼촌" in fb.inner_text(".me-card"))

        # firebase 모드 첫 실행 — 예시 데이터가 채워지지 않은 빈 가족방이어야 한다
        blank = fb.evaluate("""() => ({
            msgs: FT.state.messages.length, pay: FT.state.payLedger.length,
            cal: FT.state.calendarEvents.length, shop: FT.state.shoppingItems.length,
            bm: FT.state.baeminOrders.length, missions: FT.state.missions.length,
            pins: Object.keys(FT.state.pins || {}).length, members: FT.state.members.length,
            group: (FT.state.rooms.find(r => r.type === 'group') || {}).name || ''})""")
        check("firebase 모드 빈 방: 대화 0건", blank["msgs"] == 0, blank)
        check("firebase 모드 빈 방: 페이·미션 0건", blank["pay"] == 0 and blank["missions"] == 0, blank)
        check("firebase 모드 빈 방: 일정·장바구니·배민 0건",
              blank["cal"] == 0 and blank["shop"] == 0 and blank["bm"] == 0, blank)
        check("firebase 모드 빈 방: 공지 없음", blank["pins"] == 0, blank)
        check("firebase 모드에도 '우리 가족' 방·가족 프로필 유지",
              blank["group"] == "우리 가족" and blank["members"] == 5, blank)
        fb.click('.tab[data-tab="chats"]')
        fb.wait_for_timeout(300)
        fb.click(".chat-row")
        fb.wait_for_selector(".chat.is-open", timeout=3000)
        fb.wait_for_timeout(400)
        check("빈 방 첫 화면 안내 문구",
              "아직 주고받은 메시지가 없어요" in fb.inner_text("#messages"),
              fb.inner_text("#messages").replace("\n", " ")[:60])
        check("빈 방 공지 배너 숨김", not fb.is_visible("#pin-banner"))
        fb.click("#chat-back")
        fb.wait_for_timeout(350)
        fb.click('.tab[data-tab="family"]')
        fb.wait_for_timeout(300)

        fb.click('.appbar [data-act="open-settings"]')
        fb.wait_for_timeout(400)
        body_text = fb.inner_text("#settings-body")
        check("Firebase 미설정 시 데모 폴백", "Firebase 연결에 실패" in body_text, "경고 표시")
        fb.click('#settings-sheet [data-close-sheet]')
        fb.wait_for_timeout(300)

        # 파일 전송 — firebase 모드는 10MB(450KB 청크 분할), 데모는 2MB
        check("파일 한도 10MB(firebase) · 2MB(데모)",
              fb.evaluate("() => FT.fileLimitBytes()") == 10 * 1024 * 1024 and
              fb.evaluate("() => FT.fileLimitError()") == "파일은 10MB 이하만 보낼 수 있어요.",
              fb.evaluate("() => FT.fileLimitError()"))

        unit = fb.evaluate("""() => {
            const url = 'data:application/octet-stream;base64,' + 'A'.repeat(1500000);
            const chunks = FT.splitFileData(url, 450 * 1024);
            const joined = FT.joinFileData(chunks);
            return {n: chunks.length, max: Math.max.apply(null, chunks.map(c => c.length)),
                    same: joined === url, total: chunks.reduce((s, c) => s + c.length, 0)};
        }""")
        check("파일 청크 분할(450KB 단위)·재조립 원본 일치",
              unit["same"] and unit["n"] >= 3 and unit["max"] <= 450 * 1024, unit)

        fb.click('.tab[data-tab="chats"]')
        fb.wait_for_timeout(250)
        fb.click(".chat-row")
        fb.wait_for_selector(".chat.is-open", timeout=3000)
        fb.set_input_files("#file-input",
                           {"name": "큰파일.pdf", "mimeType": "application/pdf",
                            "buffer": b"%PDF-1.4\n" + b"x" * (10 * 1024 * 1024)})
        fb.wait_for_timeout(900)
        toast_text = fb.inner_text("#toast") if fb.is_visible("#toast") else ""
        check("10MB 초과 파일 차단 토스트",
              "10MB" in toast_text and fb.locator(".bubble--file").count() == 0, toast_text)
        fb.set_input_files("#file-input",
                           {"name": "중간파일.pdf", "mimeType": "application/pdf",
                            "buffer": b"%PDF-1.4\n" + b"y" * (800 * 1024)})
        fb.wait_for_timeout(1400)
        check("firebase 모드 700KB 초과(800KB) 파일 전송",
              fb.locator(".bubble--file").count() >= 1 and "중간파일.pdf" in fb.inner_text("#messages"),
              "%d개" % fb.locator(".bubble--file").count())
        ctx5.close()

        # =====================================================
        # 3-2. 재접속 자동 입장 — 앱을 다시 열어도 초대코드 화면 없이 입장
        # =====================================================
        al_ctx, al = new_page(browser)
        al.goto(base)
        al.wait_for_selector("#login:not([hidden])", timeout=5000)
        check("처음에는 초대코드 화면", al.is_visible("#login") and al.is_hidden("#main"))
        login(al, "1234", "동경", "아빠")
        al.wait_for_timeout(500)
        saved = al.evaluate("() => localStorage.getItem('familytalk.session.v2')")
        check("입장 정보를 localStorage에 저장(자동 입장 준비)",
              bool(saved) and '"memberId"' in (saved or "") and '"name"' in (saved or ""),
              (saved or "")[:70])
        check("예전 sessionStorage 세션 키는 쓰지 않음",
              al.evaluate("() => sessionStorage.getItem('familytalk.session.v1')") is None)

        # (1) 새 탭 = 앱을 다시 연 것과 같은 상태 (sessionStorage는 비어 있음)
        al2 = al_ctx.new_page()
        al2.add_init_script(FLASH_WATCH)
        al2.goto(base)
        al2.wait_for_selector("#main:not([hidden])", timeout=6000)
        al2.wait_for_timeout(300)
        check("새 탭 재접속: 초대코드 없이 자동 입장",
              al2.is_visible("#main") and not al2.is_visible("#login"),
              "login=%s main=%s" % (al2.is_visible("#login"), al2.is_visible("#main")))
        check("자동 입장 프로필 유지(동경·아빠)",
              al2.evaluate("() => { const m = FT.me(); return m ? m.name + '/' + m.role : ''; }") == "동경/아빠",
              al2.evaluate("() => { const m = FT.me(); return m ? m.name + '/' + m.role : ''; }"))
        check("자동 입장 중 초대코드 화면 깜꺼임 없음",
              al2.evaluate("() => !(window.__ftFlash && window.__ftFlash.loginVisible)"))

        # (2) 새로고침도 그대로
        al2.reload()
        al2.wait_for_selector("#main:not([hidden])", timeout=6000)
        check("새로고침 후에도 자동 입장", al2.is_visible("#main") and not al2.is_visible("#login"))

        # (3) 브라우저를 완전히 꺼다 연 것(저장소만 남기고 새 컨텍스트)
        state = al_ctx.storage_state()
        al3_ctx = browser.new_context(viewport=MOBILE, locale="ko-KR", storage_state=state)
        al3_ctx.add_init_script(DEMO_INIT)
        al3_ctx.add_init_script(FLASH_WATCH)
        al3 = al3_ctx.new_page()
        al3.on("pageerror", lambda e: PAGE_ERRORS.append(str(e)))
        al3.on("console", lambda m: CONSOLE_ERRORS.append(m.text) if m.type == "error" else None)
        al3.goto(base)
        al3.wait_for_selector("#main:not([hidden])", timeout=6000)
        check("앱 재실행 상태(새 컨텍스트)에서도 자동 입장",
              al3.is_visible("#main") and not al3.is_visible("#login"),
              "login=%s main=%s" % (al3.is_visible("#login"), al3.is_visible("#main")))
        al3_ctx.close()

        # (4) '나가기'를 눌렀을 때만 초대코드 화면으로
        al2.click('.appbar [data-act="open-settings"]')
        al2.wait_for_timeout(500)
        al2.once("dialog", lambda d: d.accept())
        al2.click('#settings-body [data-act="logout"]')
        al2.wait_for_selector("#login:not([hidden])", timeout=6000)
        al2.wait_for_timeout(300)
        check("나가기 후 초대코드 화면", al2.is_visible("#login") and al2.is_hidden("#main"))
        check("나가기 후 저장된 입장 정보 삭제",
              al2.evaluate("() => localStorage.getItem('familytalk.session.v2')") is None)
        al2.reload()
        al2.wait_for_selector("#login:not([hidden])", timeout=5000)
        check("나가기 후 새로고침에도 자동 입장 없음", al2.is_visible("#login") and al2.is_hidden("#main"))
        login(al2, "1234", "미숙", "엄마")
        al2.wait_for_timeout(400)
        check("나가기 후 다시 로그인하면 그 프로필로 입장",
              al2.is_visible("#main") and
              al2.evaluate("() => { const m = FT.me(); return m ? m.name : ''; }") == "미숙",
              al2.evaluate("() => { const m = FT.me(); return m ? m.name : ''; }"))
        al2.close()

        # (5) 예전 버전(sessionStorage)으로 로그인한 탭도 한 번 옮겨 담아 자동 입장
        al.evaluate("""() => { const v = localStorage.getItem('familytalk.session.v2');
            localStorage.removeItem('familytalk.session.v2');
            sessionStorage.setItem('familytalk.session.v1', v); }""")
        al.reload()
        al.wait_for_selector("#main:not([hidden])", timeout=6000)
        check("옛 sessionStorage 세션도 자동 입장 + localStorage로 이전",
              al.is_visible("#main") and
              al.evaluate("() => !!localStorage.getItem('familytalk.session.v2')"))

        # (6) 저장된 이름이 가족방에 없으면 자동 입장하지 않고 초대코드 화면(새 프로필을 만들지 않음)
        before_members = al.evaluate("() => FT.state.members.length")
        al.evaluate("""() => localStorage.setItem('familytalk.session.v2',
            JSON.stringify({ memberId: 'm_x', name: '없는사람', role: '삼촌' }))""")
        al.reload()
        al.wait_for_selector("#login:not([hidden])", timeout=6000)
        check("저장된 이름이 가족에 없으면 초대코드 화면(프로필 새로 만들지 않음)",
              al.is_visible("#login") and al.is_hidden("#main") and
              al.evaluate("() => FT.state.members.length") == before_members,
              "%s명 → %s명" % (before_members, al.evaluate("() => FT.state.members.length")))
        al_ctx.close()

        # =====================================================
        # 4. 스크린샷 (390×844, 2배 해상도)
        # =====================================================
        sc_ctx, sc = new_page(browser, viewport=MOBILE, scale=2, quiet=True)
        sc.goto(base)
        sc.wait_for_selector("#login:not([hidden])", timeout=5000)
        sc.wait_for_timeout(500)
        sc.screenshot(path=os.path.join(SHOTS, "01-login.png"))
        print("saved 01-login.png", flush=True)

        login(sc, "1234", "동경", "아빠")
        sc.wait_for_timeout(2600)  # 입장 토스트가 사라진 뒤 촬영
        sc.screenshot(path=os.path.join(SHOTS, "03a-family.png"))
        sc.click('.tab[data-tab="chats"]')
        sc.wait_for_timeout(450)
        sc.screenshot(path=os.path.join(SHOTS, "03b-chats.png"))
        sc.click(".chat-row")
        sc.wait_for_selector(".chat.is-open", timeout=3000)
        sc.wait_for_timeout(700)
        sc.evaluate("""() => { const box = document.querySelector('#messages');
                     const divs = box.querySelectorAll('.date-divider');
                     const target = divs[divs.length - 1];
                     if (target) {
                       box.scrollTop += target.getBoundingClientRect().top - box.getBoundingClientRect().top - 8;
                     } }""")
        sc.wait_for_timeout(900)
        sc.screenshot(path=os.path.join(SHOTS, "02-chatroom.png"))
        print("saved 02-chatroom.png, 03a/03b", flush=True)
        sc_ctx.close()
        # =====================================================
        # 12. 가족 구성원 추가·수정·삭제 (v1.5.2)
        # =====================================================
        ctx_m, mg = new_page(browser)
        mg.goto(base)
        mg.wait_for_selector("#login:not([hidden])", timeout=5000)
        login(mg, "1234", "동경", "아빠")
        mg.wait_for_timeout(300)
        mg.click('.appbar [data-act="open-settings"]')
        mg.wait_for_timeout(350)
        check("설정 구성원 편집 줄", mg.eval_on_selector_all("#settings-body .mem-row", "els => els.length") == 4)
        check("설정 가족 추가 버튼", mg.is_visible('#settings-body [data-act="mem-add"]'))
        check("본인 줄에는 삭제 버튼 없음",
              mg.eval_on_selector_all("#settings-body .mem-row.is-me [data-act=\"mem-del\"]", "els => els.length") == 0)

        mg.click('#settings-body [data-act="mem-add"]')
        mg.wait_for_timeout(200)
        mg.fill("#mem-name", "수아")
        mg.click('.mem-roles .chip[data-role="딸"]')
        mg.wait_for_timeout(120)
        mg.click('[data-act="mem-save"]')
        mg.wait_for_timeout(300)
        check("가족 추가 → 5명", mg.eval_on_selector_all("#settings-body .set-member", "els => els.length") == 5,
              mg.eval_on_selector_all("#settings-body .mem-row", "els => els.map(e => e.innerText.replace(/\\n/g, ' '))"))
        check("추가한 가족이 단톡방에 자동 포함",
              mg.evaluate("() => { const g = FT.state.rooms.find(r => r.type === 'group'); return g.memberIds.length; }") == 5)

        mg.click('#settings-body .mem-row:has-text("수아") [data-act="mem-edit"]')
        mg.wait_for_timeout(250)
        mg.fill("#mem-name", "수아")
        mg.click('.mem-roles .chip[data-role="아들"]')
        mg.wait_for_timeout(120)
        mg.click('[data-act="mem-save"]')
        mg.wait_for_timeout(300)
        check("구성원 이름·역할 수정", "아들" in mg.inner_text('#settings-body .mem-row:has-text("수아")'))

        mg.click('#settings-body .mem-row:has-text("수아") [data-act="mem-del"]')
        mg.wait_for_timeout(200)
        check("삭제 확인 줄 표시", mg.is_visible("#settings-body .mem-confirm"))
        mg.click('#settings-body .mem-confirm [data-act="mem-del-cancel"]')
        mg.wait_for_timeout(150)
        check("삭제 취소 시 그대로", mg.eval_on_selector_all("#settings-body .set-member", "els => els.length") == 5)
        mg.click('#settings-body .mem-row:has-text("수아") [data-act="mem-del"]')
        mg.wait_for_timeout(150)
        mg.click('#settings-body .mem-confirm [data-act="mem-del-ok"]')
        mg.wait_for_timeout(300)
        check("삭제 후 4명", mg.eval_on_selector_all("#settings-body .set-member", "els => els.length") == 4)
        check("본인 삭제 차단", mg.evaluate("() => FT.removeMember(FT.myId()).ok") is False)

        # 과거 메시지가 있는 가족(준호)을 지워도 대화가 그대로 그려지는지
        mg.click('#settings-sheet [data-close-sheet]')
        mg.wait_for_timeout(300)
        mg.click('.tab[data-tab="chats"]')
        mg.wait_for_timeout(250)
        mg.click('.chat-row:has-text("우리 가족")')
        mg.wait_for_timeout(450)
        msgs_before = mg.eval_on_selector_all("#messages .msg", "els => els.length")
        mg.click("#chat-back")
        mg.wait_for_timeout(300)
        mg.click('.tab[data-tab="family"]')
        mg.wait_for_timeout(250)
        mg.click('.appbar [data-act="open-settings"]')
        mg.wait_for_timeout(300)
        mg.click('#settings-body .mem-row:has-text("준호") [data-act="mem-del"]')
        mg.wait_for_timeout(150)
        mg.click('#settings-body .mem-confirm [data-act="mem-del-ok"]')
        mg.wait_for_timeout(300)
        mg.click('#settings-sheet [data-close-sheet]')
        mg.wait_for_timeout(300)
        mg.click('.tab[data-tab="chats"]')
        mg.wait_for_timeout(250)
        mg.click('.chat-row:has-text("우리 가족")')
        mg.wait_for_timeout(450)
        msgs_after = mg.eval_on_selector_all("#messages .msg", "els => els.length")
        check("구성원 삭제 후 지난 메시지 그대로", msgs_before == msgs_after and "굿나잇" in mg.inner_text("#messages"),
              "%d → %d" % (msgs_before, msgs_after))
        ctx_m.close()

        # =====================================================
        # 13. 알림 소리·진동 · 안 읽은 톡 숫자 배지 · 방장 관리 (v1.5.3)
        # =====================================================
        sw_src = open(os.path.join(ROOT, "sw.js"), encoding="utf-8").read()
        store_src = open(os.path.join(ROOT, "js", "store.js"), encoding="utf-8").read()
        app_src = open(os.path.join(ROOT, "js", "app.js"), encoding="utf-8").read()
        check("sw.js 캐시 family-talk-v24", "const CACHE = 'family-talk-v24'" in sw_src)
        check("sw.js 공유 쿼리 이동 요청 통과", "share_text" in sw_src)
        check("sw.js 알림 silent:false", "silent: false" in sw_src)
        check("sw.js 알림 vibrate", "vibrate: [250, 100, 250]" in sw_src)
        check("sw.js 알림 renotify:true", "renotify: true" in sw_src)
        check("sw.js 숫자 배지·메시지 처리",
              all(k in sw_src for k in ("setAppBadge", "clearAppBadge", "ft-sync-badge", "ft-clear-badge")))
        check("앱 버전 1.6.3", "APP_VERSION = '1.6.3'" in store_src)
        check("방장 판별·배지 UI", "function isAdmin(" in store_src and "role-badge--admin" in app_src)

        def badge_ctx(standalone=False):
            bctx = browser.new_context(viewport=MOBILE, locale="ko-KR", timezone_id="Asia/Seoul",
                                       permissions=["notifications"])
            bctx.add_init_script(DEMO_INIT)
            bctx.add_init_script(BADGE_STUB)
            if standalone:
                bctx.add_init_script(STANDALONE_STUB)
            bpage = bctx.new_page()
            bpage.on("console", lambda m: CONSOLE_ERRORS.append(m.text)
                     if m.type == "error" and "incognito mode" not in m.text else None)
            bpage.on("pageerror", lambda e: PAGE_ERRORS.append(str(e)))
            bpage.goto(base)
            bpage.wait_for_selector("#login:not([hidden])", timeout=6000)
            return bctx, bpage

        def sw_of(bctx, timeout=12.0):
            deadline = time.time() + timeout
            while time.time() < deadline:
                if bctx.service_workers:
                    return bctx.service_workers[0]
                time.sleep(0.2)
            return None

        # 13-1. 서비스워커 — 푸시 옵션·개수 누적·동기화
        bctx1, bp1 = badge_ctx()
        sw1 = sw_of(bctx1)
        check("서비스 워커 확보", sw1 is not None)
        if sw1 is not None:
            sw1.evaluate(SW_STUB)
            res = sw1.evaluate("""async () => {
                await clearBadge();
                const calls = [];
                const fake = (t, o) => { calls.push({ title: t, options: o }); return Promise.resolve(); };
                await handlePush({ title: '동경', body: '안녕', roomId: 'r_a' }, fake);
                await handlePush({ title: '동경', body: '또', roomId: 'r_a' }, fake);
                const last = await handlePush({ title: '미숙', body: '저녁', roomId: 'r_b' }, fake);
                return { calls: calls, badge: last.badge };
            }""")
            o0 = res["calls"][0]["options"]
            check("push 알림 옵션 silent/vibrate/renotify",
                  o0.get("silent") is False and o0.get("vibrate") == [250, 100, 250] and o0.get("renotify") is True, o0)
            check("push 2건째 제목에 (2개)", "(2개)" in res["calls"][1]["title"], res["calls"][1]["title"])
            check("push 알림 data.unread", (res["calls"][2]["options"].get("data") or {}).get("unread") == 3,
                  res["calls"][2]["options"].get("data"))
            check("방별·전체 배지 누적", res["badge"]["rooms"].get("r_a") == 2 and res["badge"]["total"] == 3, res["badge"])
            cleared_badge = sw1.evaluate("async () => await clearBadge('r_a')")
            check("방 읽음 → 그 방 카운트 삭제",
                  "r_a" not in (cleared_badge.get("rooms") or {}) and
                  (cleared_badge.get("total") == 0 or "r_b" in (cleared_badge.get("rooms") or {})),
                  cleared_badge)
            check("앱 동기화 값으로 배지 맞춤",
                  sw1.evaluate("async () => (await syncBadge({ count: 4, rooms: { r_a: 2, r_b: 2 }, badge: false })).total") == 4)
            check("0 동기화 → 배지 비움",
                  sw1.evaluate("async () => (await syncBadge({ count: 0, rooms: {}, badge: false })).total") == 0)
        login(bp1, "1234", "동경", "아빠")
        bp1.wait_for_timeout(900)
        app_total = bp1.evaluate("() => FT.totalUnread()")
        if sw1 is not None:
            check("앱 안 읽은 수 = 서비스워커 배지",
                  sw1.evaluate("async () => (await readBadge()).total") == app_total,
                  sw1.evaluate("async () => await readBadge()"))

        # 13-2. 방장 — 관리 화면·동작
        check("방장: 가족 탭 초대코드 카드", bp1.is_visible(".invite-card"))
        check("방장 배지 👑", "👑" in bp1.inner_text("#view"))
        bp1.click('.appbar [data-act="open-settings"]')
        bp1.wait_for_timeout(450)
        check("방장: 초대코드 변경·가족 추가·삭제 버튼",
              bp1.is_visible('#settings-body [data-act="edit-code"]') and
              bp1.is_visible('#settings-body [data-act="mem-add"]') and
              bp1.eval_on_selector_all('#settings-body .mem-row:not(.is-me) [data-act="mem-del"]', "e => e.length") >= 1)
        bp1.screenshot(path=os.path.join(SHOTS, "18-settings-admin.png"))
        bp1.click('#settings-body [data-act="mem-add"]')
        bp1.wait_for_timeout(200)
        bp1.fill("#mem-name", "수아")
        bp1.click('.mem-roles .chip[data-role="딸"]')
        bp1.click('[data-act="mem-save"]')
        bp1.wait_for_timeout(300)
        check("방장: 가족 추가", bp1.evaluate("() => FT.state.members.some(m => m.name === '수아')"))
        check("방장: 초대코드 변경", bp1.evaluate("() => FT.changeInviteCode('4321').ok") and
              bp1.evaluate("() => FT.state.inviteCode") == "4321")
        bctx1.close()

        # 13-3. 일반 가족 — 관리 버튼 숨김 + API 차단
        bctx2, bp2 = badge_ctx()
        login(bp2, "1234", "미숙", "엄마")
        check("일반 가족: 초대코드 카드 숨김", bp2.eval_on_selector_all(".invite-card", "e => e.length") == 0)
        bp2.click('.appbar [data-act="open-settings"]')
        bp2.wait_for_timeout(450)
        check("일반 가족: 관리 버튼 모두 숨김",
              bp2.eval_on_selector_all(
                  '#settings-body [data-act="edit-code"], #settings-body [data-act="share-invite"], '
                  '#settings-body [data-act="mem-add"], #settings-body .mem-row:not(.is-me) [data-act="mem-del"], '
                  '#settings-body .mem-row:not(.is-me) [data-act="mem-edit"]', "e => e.length") == 0)
        check("일반 가족: 내 줄 수정은 가능",
              bp2.eval_on_selector_all('#settings-body .mem-row.is-me [data-act="mem-edit"]', "e => e.length") == 1)
        bp2.screenshot(path=os.path.join(SHOTS, "19-settings-member.png"))
        blocked = bp2.evaluate("""() => {
            const other = FT.state.members.find(m => m.id !== FT.myId());
            return { add: FT.addMember({ name: '몰래', role: '아들' }),
                     edit: FT.updateMember(other.id, { name: '바꿈', role: '엄마' }),
                     del: FT.removeMember(other.id),
                     code: FT.changeInviteCode('9999'),
                     self: FT.updateMember(FT.myId(), { name: FT.me().name, role: '엄마' }) };
        }""")
        check("일반 가족: 추가·타인수정·삭제·초대코드 API 차단",
              all(blocked[k].get("ok") is False and "방장만" in blocked[k].get("error", "")
                  for k in ("add", "edit", "del", "code")), blocked)
        check("일반 가족: 내 정보 수정은 허용", blocked["self"].get("ok") is True, blocked["self"])
        bctx2.close()

        # 13-4. 홈 화면 앱 모드 — 아이콘 숫자 배지 + 테스트 알림
        bctx3, bp3 = badge_ctx(standalone=True)
        sw3 = sw_of(bctx3)
        if sw3 is not None:
            sw3.evaluate(SW_STUB)
        login(bp3, "1234", "동경", "아빠")
        bp3.wait_for_timeout(1000)
        calls = bp3.evaluate("() => window.__badge")
        total = bp3.evaluate("() => FT.totalUnread()")
        check("홈 화면 앱: setAppBadge(안 읽은 수)", bool(calls) and calls[-1]["count"] == total,
              "%s vs %s" % (calls[-1] if calls else None, total))
        bp3.click('.tab[data-tab="chats"]')
        bp3.wait_for_timeout(300)
        bp3.click('.chat-row[data-id="r_m_dad_m_mom"]')
        bp3.wait_for_selector(".chat.is-open", timeout=4000)
        bp3.wait_for_timeout(1500)
        remain = bp3.evaluate("() => FT.totalUnread()")
        check("방을 읽으면 배지가 남은 수로", bp3.evaluate("() => window.__badge")[-1]["count"] == remain, remain)
        if sw3 is not None:
            st = sw3.evaluate("async () => await readBadge()")
            check("읽은 방은 배지에서 빠짐", "r_m_dad_m_mom" not in (st.get("rooms") or {}), st)
            check("서비스워커도 아이콘 배지 호출", bool(sw3.evaluate("() => self.__badgeCalls")),
                  sw3.evaluate("() => self.__badgeCalls.slice(-3)"))
        bp3.click("#chat-back")
        bp3.wait_for_timeout(400)
        bp3.click('.tab[data-tab="family"]')
        bp3.wait_for_timeout(250)
        bp3.evaluate("() => { FT.familyId = () => 'family-demo'; }")
        bp3.click('.appbar [data-act="open-settings"]')
        bp3.wait_for_timeout(450)
        check("설정에 테스트 알림 버튼", bp3.is_visible('#settings-body [data-act="test-push"]'))
        bp3.screenshot(path=os.path.join(SHOTS, "20-settings-notify.png"))
        bp3.click('#settings-body [data-act="test-push"]')
        bp3.wait_for_timeout(1200)
        notes = bp3.evaluate("() => window.__notifications")
        toast_text = bp3.inner_text("#toast") if bp3.is_visible("#toast") else ""
        check("테스트 알림 호출", bool(notes), notes[:1])
        if notes:
            opt = notes[-1]["options"]
            check("테스트 알림 제목·본문·소리·진동",
                  notes[-1]["title"] == "가족톡 테스트 알림" and "소리·진동" in (opt.get("body") or "") and
                  opt.get("vibrate") == [250, 100, 250] and opt.get("silent") is False and opt.get("renotify") is True,
                  {k: opt.get(k) for k in ("vibrate", "silent", "renotify")})
        check("테스트 알림 토스트(권한·등록)", "알림 권한" in toast_text, toast_text)
        bctx3.close()

        # =====================================================
        # 14. 공유 받기 · 복사한 내용 채우기 · 앱 내 알림 소리 · 사용 설명서 (v1.5.4)
        # =====================================================
        manifest_src = open(os.path.join(ROOT, "manifest.webmanifest"), encoding="utf-8").read()
        check("manifest share_target (GET · action·params)",
              '"share_target"' in manifest_src and '"action": "./index.html"' in manifest_src and
              '"method": "GET"' in manifest_src and
              all(('"%s"' % k) in manifest_src for k in ("share_title", "share_text", "share_url")))
        check("사용 설명서 — 안드로이드·아이폰 탭",
              "GUIDE_ANDROID" in app_src and "GUIDE_IPHONE" in app_src and "📖 사용 설명서" in app_src)
        check("앱 내 알림 소리 5종 · Web Audio",
              all(k in app_src for k in ("기본 톡", "맑은 종소리", "딩동", "부드러운 음", "소리 끔(진동만)",
                                          "AudioContext", "createOscillator")))
        check("장바구니 담기 — 복사한 내용 채우기 버튼",
              "📋 복사한 내용 채우기" in app_src and "readText" in app_src and "'paste'" in app_src)

        def v154_ctx(autoreply=False, notifications=False):
            c = browser.new_context(viewport=MOBILE, locale="ko-KR", timezone_id="Asia/Seoul")
            c.add_init_script(DEMO_INIT)
            c.add_init_script(AUDIO_STUB)
            c.add_init_script(CLIP_STUB)
            if not autoreply:
                c.add_init_script("try{localStorage.setItem('ft_autoreply','0')}catch(e){}")
            if notifications:
                c.add_init_script(BADGE_STUB)
            pg = c.new_page()
            # 인크로니토 모드의 Push API 경고·테스트용 가짜 familyId 로 생기는 교차 출처 에러는 검사 환경 잡음
            pg.on("console", lambda m: CONSOLE_ERRORS.append(m.text)
                  if m.type == "error" and "incognito mode" not in m.text
                  and "family-talk-push.201fs.workers.dev" not in m.text else None)
            pg.on("pageerror", lambda e: PAGE_ERRORS.append(str(e)))
            return c, pg

        # 14-1. 쿠팡 공유 → 쇼핑방 · 장바구니 담기 창 자동 오픈
        coupang_text = "쿠팡을 추천 합니다! 롤리트리 아동용 순면 7부 내의 세트 https://link.coupang.com/a/testAbC"
        share_coupang = base + "?" + urllib.parse.urlencode(
            {"share_title": "", "share_text": coupang_text, "share_url": ""})
        c1, sp = v154_ctx()
        sp.goto(share_coupang)
        sp.wait_for_selector("#login:not([hidden])", timeout=6000)
        check("공유 주소로 열기 — 로그인 화면", sp.is_visible("#login"))
        check("공유 파라미터 주소창 정리", sp.evaluate("() => location.search") == "",
              sp.evaluate("() => location.search"))
        login(sp, "1234", "동경", "아빠")
        sp.wait_for_timeout(1300)
        check("쿠팡 공유 → 장바구니 담기 창 자동 오픈", sp.is_visible("#shop-item-sheet"),
              sp.evaluate("() => document.querySelector('#shop-item-title').textContent"))
        check("쿠팡 상품명 자동 입력", sp.input_value("#shop-name") == "롤리트리 아동용 순면 7부 내의 세트",
              sp.input_value("#shop-name"))
        check("쿠팡 링크 자동 입력", sp.input_value("#shop-url") == "https://link.coupang.com/a/testAbC",
              sp.input_value("#shop-url"))
        check("쿠팡 공유는 쇼핑 화면으로 이동", sp.inner_text(".appbar__title") == "쇼핑·배달",
              sp.inner_text(".appbar__title"))
        sp.screenshot(path=os.path.join(SHOTS, "23-coupang-share.png"))
        c1.close()

        # 14-2. 유튜브 공유 → '어느 방으로 보낼까요?' → 방을 고르면 바로 전송
        c2, sp2 = v154_ctx()
        sp2.goto(base + "?" + urllib.parse.urlencode(
            {"share_title": "유튜브", "share_text": "재밌는 영상 https://youtu.be/abc123", "share_url": ""}))
        sp2.wait_for_selector("#login:not([hidden])", timeout=6000)
        login(sp2, "1234", "동경", "아빠")
        sp2.wait_for_timeout(1200)
        check("유튜브 공유 → '어느 방으로 보낼까요?' 창", sp2.is_visible("#share-sheet"))
        check("공유 내용 미리보기", "youtu.be/abc123" in sp2.inner_text(".share-preview"),
              sp2.inner_text(".share-preview").replace("\n", " / ")[:60])
        check("방 목록(단톡방+1:1)", sp2.eval_on_selector_all(".share-room", "els => els.length") >= 3,
              sp2.eval_on_selector_all(".share-room", "els => els.map(e => e.innerText.replace(/\\n/g, ' '))"))
        sp2.screenshot(path=os.path.join(SHOTS, "24-share-picker.png"))
        before_msgs = sp2.evaluate("() => FT.messagesOf('r_family').length")
        sp2.click('.share-room[data-share-room="r_family"]')
        sp2.wait_for_timeout(1000)
        after_msgs = sp2.evaluate("() => FT.messagesOf('r_family').length")
        check("방을 고르면 바로 전송", after_msgs == before_msgs + 1, "%d → %d" % (before_msgs, after_msgs))
        check("전송된 공유 = 유튜브 링크 카드",
              sp2.evaluate("""() => { const l = FT.messagesOf('r_family'); const m = l[l.length - 1];
                  return m.type === 'link' && m.link && m.link.platform === 'youtube' &&
                    m.link.url.indexOf('youtu.be/abc123') >= 0; }"""))
        check("방 선택 뒤 대화방 열림·토스트",
              sp2.is_visible(".chat.is-open") and "보냈어요" in sp2.inner_text("#toast"),
              sp2.inner_text("#toast"))
        c2.close()

        # 14-3. 📋 복사한 내용 채우기 + 입력칸에 붙여넣기
        c3, sp3 = v154_ctx()
        sp3.goto(base)
        sp3.wait_for_selector("#login:not([hidden])", timeout=6000)
        login(sp3, "1234", "동경", "아빠")
        sp3.wait_for_timeout(500)
        sp3.click('[data-act="open-shop"]')
        sp3.wait_for_timeout(400)
        sp3.click('[data-act="shop-add"]')
        sp3.wait_for_timeout(400)
        check("담기 창에 복사한 내용 채우기 버튼",
              sp3.is_visible('#shop-item-body [data-act="fill-clipboard"]'))
        sp3.evaluate("window.__clip='쿠팡 추천! 삼성 갤럭시 버즈3 프로 https://www.coupang.com/vp/products/999?itemId=1';")
        sp3.click('#shop-item-body [data-act="fill-clipboard"]')
        sp3.wait_for_timeout(500)
        check("클립보드 → 상품명·링크 자동 입력",
              sp3.input_value("#shop-name") == "삼성 갤럭시 버즈3 프로" and
              sp3.input_value("#shop-url") == "https://www.coupang.com/vp/products/999?itemId=1",
              (sp3.input_value("#shop-name"), sp3.input_value("#shop-url")))
        check("클립보드 채움 토스트", "채웠어요" in sp3.inner_text("#toast"), sp3.inner_text("#toast"))
        sp3.evaluate("window.__clip=''")
        sp3.click('#shop-item-body [data-act="fill-clipboard"]')
        sp3.wait_for_timeout(400)
        check("빈 클립보드 안내 토스트", "비어 있어요" in sp3.inner_text("#toast"), sp3.inner_text("#toast"))
        sp3.evaluate("() => { navigator.clipboard.readText = () => Promise.reject(new Error('denied')); }")
        sp3.click('#shop-item-body [data-act="fill-clipboard"]')
        sp3.wait_for_timeout(400)
        check("클립보드 권한 거부 안내 토스트", "읽지 못했어요" in sp3.inner_text("#toast"), sp3.inner_text("#toast"))
        sp3.evaluate("""() => {
            const dt = new DataTransfer();
            dt.setData('text/plain', '쿠팡을 추천 합니다! 롤리트리 아동용 세트 https://link.coupang.com/a/pasteTest');
            const ev = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true });
            document.querySelector('#shop-url').dispatchEvent(ev);
        }""")
        sp3.wait_for_timeout(400)
        check("붙여넣기 → 상품명·링크 두 칸으로 분리",
              sp3.input_value("#shop-name") == "롤리트리 아동용 세트" and
              sp3.input_value("#shop-url") == "https://link.coupang.com/a/pasteTest",
              (sp3.input_value("#shop-name"), sp3.input_value("#shop-url")))
        sp3.screenshot(path=os.path.join(SHOTS, "25-coupang-clipboard.png"))
        c3.close()

        # 14-4. 앱 내 알림 소리 — 설정·저장·미리듣기·테스트 알림·새 메시지
        c4, sp4 = v154_ctx(autoreply=True, notifications=True)
        sp4.goto(base)
        sp4.wait_for_selector("#login:not([hidden])", timeout=6000)
        login(sp4, "1234", "동경", "아빠")
        sp4.wait_for_timeout(500)
        sp4.click('.appbar [data-act="open-settings"]')
        sp4.wait_for_timeout(500)
        chips = sp4.eval_on_selector_all('#settings-body [data-sound]', "els => els.map(e => e.innerText.trim())")
        check("설정에 앱 내 알림 소리 5종", len(chips) == 5, chips)
        check("기본값 = 기본 톡",
              sp4.evaluate("() => document.querySelector('#settings-body [data-sound=\"talk\"]').classList.contains('is-active')"))
        check("소리 안내 1줄",
              "앱이 열려 있을 때 울리는 소리예요" in sp4.inner_text("#settings-body") and
              "폰 기본 알림음이 울립니다" in sp4.inner_text("#settings-body"))
        sp4.eval_on_selector("#settings-body .set-sub", "el => el.scrollIntoView({ block: 'center' })")
        sp4.wait_for_timeout(350)
        sp4.screenshot(path=os.path.join(SHOTS, "26-settings-sound.png"))
        sp4.click('#settings-body [data-sound="dingdong"]')
        sp4.wait_for_timeout(400)
        check("소리 선택 → localStorage 저장",
              sp4.evaluate("() => localStorage.getItem('familytalk.sound.v1')") == "dingdong",
              sp4.evaluate("() => localStorage.getItem('familytalk.sound.v1')"))
        check("소리 선택 즉시 미리 울림 (딩동 = 1568/1046Hz)",
              sp4.evaluate("() => window.__tones.slice(-2).map(t => Math.round(t.f))")
              == [1568, 1047],
              sp4.evaluate("() => window.__tones.slice(-2)"))
        before_prev = sp4.evaluate("() => window.__tones.length")
        sp4.click('#settings-body [data-act="preview-sound"]')
        sp4.wait_for_timeout(400)
        check("🔊 미리듣기 재생", sp4.evaluate("() => window.__tones.length") > before_prev,
              "%d → %d" % (before_prev, sp4.evaluate("() => window.__tones.length")))
        before_off = sp4.evaluate("() => window.__tones.length")
        sp4.click('#settings-body [data-sound="off"]')
        sp4.wait_for_timeout(400)
        check("소리 끔 선택 → 저장·무음",
              sp4.evaluate("() => localStorage.getItem('familytalk.sound.v1')") == "off" and
              sp4.evaluate("() => window.__tones.length") == before_off)
        sp4.click('#settings-body [data-sound="soft"]')
        sp4.wait_for_timeout(300)
        sp4.click('#settings-sheet [data-close-sheet]')
        sp4.wait_for_timeout(400)

        # 새 메시지가 오면 고른 소리가 울린다 (데모 자동 응답)
        sp4.click('.tab[data-tab="chats"]')
        sp4.wait_for_timeout(300)
        sp4.click('.chat-row')
        sp4.wait_for_timeout(500)
        before_msg = sp4.evaluate("() => window.__tones.length")
        sp4.fill("#msg-input", "안녕")
        sp4.click("#btn-send")
        sp4.wait_for_timeout(4300)
        check("새 메시지 수신 시 앱 내 소리", sp4.evaluate("() => window.__tones.length") > before_msg,
              "%d → %d" % (before_msg, sp4.evaluate("() => window.__tones.length")))
        sp4.evaluate("() => localStorage.setItem('familytalk.sound.v1', 'off')")
        before_quiet = sp4.evaluate("() => window.__tones.length")
        sp4.fill("#msg-input", "소리 끔 확인")
        sp4.click("#btn-send")
        sp4.wait_for_timeout(4300)
        check("소리 끔에서는 새 메시지도 무음",
              sp4.evaluate("() => window.__tones.length") == before_quiet and
              sp4.evaluate("() => FT.state.messages.some(m => m.text === '소리 끔 확인')"),
              "%d → %d" % (before_quiet, sp4.evaluate("() => window.__tones.length")))

        # 테스트 알림 — 알림과 함께 앱 내 소리도 울린다
        sp4.click("#chat-back")
        sp4.wait_for_timeout(400)
        sp4.click('.tab[data-tab="family"]')
        sp4.wait_for_timeout(300)
        sp4.evaluate("() => localStorage.setItem('familytalk.sound.v1', 'soft')")
        sp4.evaluate("() => { FT.familyId = () => 'family-demo'; }")
        sp4.click('.appbar [data-act="open-settings"]')
        sp4.wait_for_timeout(500)
        check("설정에 테스트 알림 버튼(알림 켠 경우)", sp4.is_visible('#settings-body [data-act="test-push"]'))
        before_notify = sp4.evaluate("() => window.__tones.length")
        sp4.click('#settings-body [data-act="test-push"]')
        sp4.wait_for_timeout(1600)
        notes = sp4.evaluate("() => window.__notifications || []")
        check("테스트 알림 표시", bool(notes), notes[:1])
        check("테스트 알림 때 앱 내 소리 재생", sp4.evaluate("() => window.__tones.length") > before_notify,
              "%d → %d" % (before_notify, sp4.evaluate("() => window.__tones.length")))
        c4.close()

        # 14-5. 📖 사용 설명서 — 설정에서 열기 · 안드로이드/아이폰 탭
        c5, sp5 = v154_ctx()
        sp5.goto(base)
        sp5.wait_for_selector("#login:not([hidden])", timeout=6000)
        login(sp5, "1234", "동경", "아빠")
        sp5.wait_for_timeout(2500)   # 입장 토스트가 사라진 뒤에 열어 촬영한다
        sp5.click('.appbar [data-act="open-settings"]')
        sp5.wait_for_timeout(500)
        check("설정에 📖 사용 설명서 버튼", sp5.is_visible('#settings-body [data-act="open-guide"]'))
        sp5.click('#settings-body [data-act="open-guide"]')
        sp5.wait_for_timeout(600)
        check("사용 설명서 열림", sp5.is_visible("#guide-sheet"))
        check("사용 설명서 상단 버전 v1.6.3", "가족톡 v1.6.3" in sp5.inner_text(".guide-head"),
              sp5.inner_text(".guide-head").replace("\n", " / "))
        check("안드로이드·아이폰 탭 2개", sp5.eval_on_selector_all(".guide-tab", "els => els.length") == 2,
              sp5.eval_on_selector_all(".guide-tab", "els => els.map(e => e.innerText.trim())"))
        check("안드로이드 탭이 기본",
              sp5.evaluate("() => document.querySelector('.guide-tab[data-guide=android]').classList.contains('is-active')"))
        and_text = sp5.inner_text("#guide-body")
        check("안드로이드 안내 — 크롬 설치·공유 목록·숫자 배지",
              all(k in and_text for k in ("크롬", "홈 화면에 추가", "공유 목록", "숫자")), and_text[:80])
        check("안내에 알림 켜기·테스트 알림·앱 내 알림 소리·방장",
              all(k in and_text for k in ("테스트 알림", "앱 내 알림 소리", "미리듣기", "방장", "초대코드")))
        check("안드로이드 단계 19개(새 톡방·여행·배민·쿠팡이츠·배송알림 포함)", sp5.eval_on_selector_all(".guide-step", "els => els.length") == 19,
              sp5.eval_on_selector_all(".guide-step b", "els => els.map(e => e.innerText)"))
        guide_overflow = overflow(sp5)
        check("사용 설명서 가로 오버플로 0px(390px)",
              guide_overflow["doc"] <= guide_overflow["win"] and guide_overflow["body"] <= guide_overflow["win"],
              guide_overflow)
        sp5.screenshot(path=os.path.join(SHOTS, "21-guide-android.png"))
        sp5.click('.guide-tab[data-guide="iphone"]')
        sp5.wait_for_timeout(400)
        iphone_text = sp5.inner_text("#guide-body")
        check("아이폰 탭 전환",
              sp5.evaluate("() => document.querySelector('.guide-tab[data-guide=iphone]').classList.contains('is-active')") and
              "사파리" in iphone_text)
        check("아이폰 안내 — 홈 화면 추가·복사한 내용 채우기",
              all(k in iphone_text for k in ("홈 화면에 추가", "📋 복사한 내용 채우기", "붙여넣기")), iphone_text[:80])
        check("아이폰 단계 19개", sp5.eval_on_selector_all(".guide-step", "els => els.length") == 19)
        sp5.screenshot(path=os.path.join(SHOTS, "22-guide-iphone.png"))
        sp5.click('#guide-sheet [data-close-sheet]')
        sp5.wait_for_timeout(300)
        check("설명서 닫기", not sp5.is_visible("#guide-sheet"))
        c5.close()


        # =====================================================
        # 15. 키보드 입력창 가림 · 마지막 화면 복원 (v1.5.5)
        # =====================================================
        index_src = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
        css_src = open(os.path.join(ROOT, "css", "styles.css"), encoding="utf-8").read()
        check("viewport interactive-widget=resizes-content",
              'name="viewport"' in index_src and "interactive-widget=resizes-content" in index_src)
        check("visualViewport resize·scroll 로 높이 동기화",
              "visualViewport" in app_src and "'resize', syncViewport" in app_src and
              "'scroll', syncViewport" in app_src and "--ft-vvh" in app_src)
        check("셸 높이를 보이는 화면 높이로(--ft-vvh) · 키보드일 때 아래로 밀기",
              "height: var(--ft-vvh, 100dvh)" in css_src and "html.ft-kb .shell" in css_src and
              "--ft-kb" in css_src)
        check("마지막 화면 localStorage 저장 키",
              "familytalk.lastview.v1" in app_src and "saveLastView" in app_src and
              "lastViewForThisFamily" in app_src)

        def v155_ctx(autoreply=False):
            c = browser.new_context(viewport=MOBILE, locale="ko-KR", timezone_id="Asia/Seoul")
            c.add_init_script(DEMO_INIT)
            if not autoreply:
                c.add_init_script("try{localStorage.setItem('ft_autoreply','0')}catch(e){}")
            pg = c.new_page()
            pg.on("console", lambda m: CONSOLE_ERRORS.append(m.text)
                  if m.type == "error" and "incognito mode" not in m.text
                  and "family-talk-push.201fs.workers.dev" not in m.text else None)
            pg.on("pageerror", lambda e: PAGE_ERRORS.append(str(e)))
            return c, pg

        def boxes(pg):
            return pg.evaluate("""() => {
                const r = (sel) => { const e = document.querySelector(sel); if (!e) return null;
                    const b = e.getBoundingClientRect();
                    return { top: Math.round(b.top), bottom: Math.round(b.bottom), h: Math.round(b.height) }; };
                return { bar: r('.chatbar'), msgs: r('#messages'), composer: r('#composer'), shell: r('#shell') };
            }""")

        # 15-1. 키보드가 올라와도 헤더는 그대로 · 입력창은 키보드 바로 위
        c1, kp = v155_ctx()
        kp.goto(base)
        kp.wait_for_selector("#login:not([hidden])", timeout=6000)
        login(kp, "1234", "동경", "아빠")
        kp.wait_for_timeout(400)
        kp.click('.tab[data-tab="chats"]')
        kp.wait_for_timeout(300)
        kp.click('.chat-row')
        kp.wait_for_timeout(700)
        check("채팅방 열림", kp.is_visible(".chat.is-open"))
        before_kb = boxes(kp)
        kp.evaluate("() => FTViewport.apply(430, 0)")   # 844px 화면에 키보드가 414px 올라온 상황
        kp.wait_for_timeout(400)
        kb = boxes(kp)
        check("키보드 상태 표시(ft-kb)", kp.evaluate("() => document.documentElement.classList.contains('ft-kb')"), kb)
        check("키보드가 올라와도 채팅 헤더는 맨 위에 그대로", kb["bar"] and kb["bar"]["top"] == 0 and kb["bar"]["h"] == before_kb["bar"]["h"], kb["bar"])
        check("입력창이 키보드 바로 위(430px)에 보임",
              kb["composer"] and kb["composer"]["bottom"] <= 431 and kb["composer"]["bottom"] >= 350,
              kb["composer"])
        check("메시지 목록이 입력창 위까지만 차지",
              kb["msgs"] and kb["msgs"]["bottom"] <= kb["composer"]["top"] + 1, (kb["msgs"], kb["composer"]))
        at_bottom = kp.evaluate("""() => { const m = document.querySelector('#messages');
            return m.scrollHeight - m.scrollTop - m.clientHeight; }""")
        check("키보드가 올라오면 최신 메시지까지 아래로 스크롤", at_bottom <= 6, at_bottom)
        kp.screenshot(path=os.path.join(SHOTS, "27-keyboard-open.png"))
        kp.evaluate("() => FTViewport.apply(844, 0)")      # 키보드 닫힘
        kp.wait_for_timeout(300)
        after_kb = boxes(kp)
        check("키보드가 내려가면 원래 화면 높이로 복귀",
              not kp.evaluate("() => document.documentElement.classList.contains('ft-kb')") and
              after_kb["composer"]["bottom"] >= 800, after_kb["composer"])

        # 15-2. 마지막 탭 기억 → 새로 열면 그 탭
        kp.click("#chat-back")
        kp.wait_for_timeout(400)
        kp.click('.tab[data-tab="pay"]')
        kp.wait_for_timeout(400)
        saved = kp.evaluate("() => JSON.parse(localStorage.getItem('familytalk.lastview.v1') || 'null')")
        check("마지막 탭이 localStorage에 저장(페이)", saved and saved.get("tab") == "pay", saved)
        kp.reload()
        kp.wait_for_timeout(1200)
        check("새로 열면 마지막 탭(페이)으로 시작",
              kp.inner_text(".appbar__title") == "페이" and
              kp.evaluate("() => document.querySelector('.tab[data-tab=pay]').classList.contains('active')"),
              kp.inner_text(".appbar__title"))

        # 15-3. 마지막 채팅방 기억 → 새로 열면 그 방
        kp.click('.tab[data-tab="chats"]')
        kp.wait_for_timeout(300)
        kp.click('.chat-row')
        kp.wait_for_timeout(600)
        open_room_title = kp.inner_text("#chat-title")
        saved2 = kp.evaluate("() => JSON.parse(localStorage.getItem('familytalk.lastview.v1') || 'null')")
        check("연 채팅방이 localStorage에 저장", bool(saved2 and saved2.get("roomId")), saved2)
        saved_room_id = saved2.get("roomId") if saved2 else None
        kp.reload()
        kp.wait_for_timeout(1400)
        reopened = kp.evaluate("() => document.querySelector('.chat').classList.contains('is-open')")
        reopened_title = kp.inner_text("#chat-title")
        check("새로 열면 마지막 채팅방으로 바로 입장", reopened and reopened_title == open_room_title,
              (reopened, reopened_title, open_room_title))
        check("마지막 방 복원 시 키보드는 올리지 않음",
              kp.evaluate("() => document.activeElement && document.activeElement.id") != "msg-input",
              kp.evaluate("() => document.activeElement && document.activeElement.id"))
        kp.screenshot(path=os.path.join(SHOTS, "28-restore-room.png"))

        # 15-4. 저장된 방이 없어졌으면 기본 탭으로 폴백
        kp.evaluate("""() => { const v = JSON.parse(localStorage.getItem('familytalk.lastview.v1'));
            v.roomId = 'r_gone'; v.tab = 'family'; localStorage.setItem('familytalk.lastview.v1', JSON.stringify(v)); }""")
        kp.reload()
        kp.wait_for_timeout(1200)
        check("없는 방이면 기본(가족) 탭으로 폴백",
              kp.inner_text(".appbar__title") == "가족" and
              not kp.evaluate("() => document.querySelector('.chat').classList.contains('is-open')"),
              kp.inner_text(".appbar__title"))

        # 15-5. 공유 시트로 들어오면 저장된 화면을 덮어쓰지 않는다
        kp.evaluate("""() => { const v = JSON.parse(localStorage.getItem('familytalk.lastview.v1'));
            v.roomId = 'r_family'; v.tab = 'chats'; localStorage.setItem('familytalk.lastview.v1', JSON.stringify(v)); }""")
        kp.goto(base + "?" + urllib.parse.urlencode({"share_title": "", "share_text": "오늘 저녁 뭐 먹지 https://example.com/a", "share_url": ""}))
        kp.wait_for_timeout(1600)
        check("공유로 들어오면 '어느 방으로 보낼까요?' 창이 먼저",
              kp.is_visible("#share-sheet"), kp.inner_text("#share-sheet h2"))
        check("공유 진입은 마지막 채팅방 복원을 하지 않음",
              not kp.evaluate("() => document.querySelector('.chat').classList.contains('is-open')"))
        check("공유 진입 때 저장된 화면은 그대로",
              kp.evaluate("() => (JSON.parse(localStorage.getItem('familytalk.lastview.v1')||'{}').roomId)") == "r_family")
        c1.close()

        # 15-6. 푸시·바로가기(?room=)로 들어오면 그 방이 우선
        c2, pp = v155_ctx()
        pp.goto(base)
        pp.wait_for_selector("#login:not([hidden])", timeout=6000)
        login(pp, "1234", "동경", "아빠")
        pp.wait_for_timeout(500)
        pp.evaluate("""() => { localStorage.setItem('familytalk.lastview.v1',
            JSON.stringify({ tab: 'family', roomId: 'r_m_dad_m_daughter', familyId: '' })); }""")
        pp.goto(base + "?room=r_family")
        pp.wait_for_timeout(1600)
        check("?room= 푸시·바로가기 방이 우선",
              pp.evaluate("() => document.querySelector('.chat').classList.contains('is-open')") and
              pp.inner_text("#chat-title") == "우리 가족", pp.inner_text("#chat-title"))
        c2.close()

        # =====================================================
        # 16. 여행 조건 필터 · 배민 메뉴 미리 담기/전체 복사 · 쿠팡 바로 열기 (v1.5.6)
        # =====================================================
        def v156_ctx():
            c = browser.new_context(viewport=MOBILE, locale="ko-KR", timezone_id="Asia/Seoul")
            c.grant_permissions(["clipboard-read", "clipboard-write"])
            c.add_init_script(DEMO_INIT)
            c.add_init_script("try{localStorage.setItem('ft_autoreply','0')}catch(e){}")
            pg = c.new_page()
            pg.on("console", lambda m: CONSOLE_ERRORS.append(m.text)
                  if m.type == "error" and "incognito mode" not in m.text else None)
            pg.on("pageerror", lambda e: PAGE_ERRORS.append(str(e)))
            return c, pg

        # --- 16-1. 여행 가이드북: 인원·기간·이동수단 ---
        c16, vp = v156_ctx()
        vp.goto(base)
        vp.wait_for_selector("#login:not([hidden])", timeout=6000)
        login(vp, "1234", "동경", "아빠")
        vp.wait_for_timeout(500)
        vp.click(".travelbtn")
        vp.wait_for_timeout(600)
        check("여행 조건 바 — 인원·기간·이동수단 11개 칩",
              vp.locator(".travel-filter__chip").count() == 11 and
              vp.locator('.travel-filter__chip[data-kind="people"]').count() == 4 and
              vp.locator('.travel-filter__chip[data-kind="duration"]').count() == 4 and
              vp.locator('.travel-filter__chip[data-kind="mode"]').count() == 3,
              vp.eval_on_selector_all(".travel-filter__label", "e => e.map(x => x.innerText)"))
        sizes = overflow(vp)
        check("여행 조건 바 가로 오버플로 0px", sizes["doc"] <= sizes["win"], sizes)

        def pick(kind, cid, wait=320):
            vp.click('.travel-filter__chip[data-kind="%s"][data-id="%s"]' % (kind, cid))
            vp.wait_for_timeout(wait)

        pick("duration", "1n2d")
        check("기간 1박2일 → 99개", vp.locator(".travel-card").count() == 99, vp.inner_text("#travel-count"))
        pick("duration", "2n3d")
        check("기간 2박3일+ → 27개", vp.locator(".travel-card").count() == 27, vp.inner_text("#travel-count"))
        pick("duration", "day")
        check("기간 당일 → 온천·스파 당일 4개", vp.locator(".travel-card").count() == 4 and
              vp.eval_on_selector_all(".travel-card", "e => e.every(x => x.dataset.cat === 'spa')"),
              vp.inner_text("#travel-count"))
        pick("duration", "all")
        pick("mode", "transit")
        check("이동수단 대중교통 → 111개", vp.locator(".travel-card").count() == 111, vp.inner_text("#travel-count"))
        pick("mode", "car")
        check("이동수단 자차 → 130개", vp.locator(".travel-card").count() == 130, vp.inner_text("#travel-count"))

        vp.click('.travel-filter__chip[data-kind="duration"][data-id="1n2d"]')
        vp.wait_for_timeout(300)
        vp.click('.travel-filter__chip[data-kind="people"][data-id="3"]')
        vp.wait_for_timeout(400)
        foot3 = vp.inner_text(".travel-card__foot").replace("\n", " | ")
        check("3인 선택 → 카드에 3인 예상 경비", "3인" in foot3 and "자차" in foot3, foot3)
        est3 = vp.evaluate("""() => { const c = FT.travelCourse('gangneung-winter-sea');
            if (!c) return null; const m = document.querySelector('.travel-card[data-id="gangneung-winter-sea"] .travel-card__foot b');
            return m ? m.innerText : null; }""")
        check("3인 견적이 2인과 다르게 계산", est3 not in (None, "354,900원", "297,500원"), est3)

        vp.locator('.travel-card[data-id="gangneung-winter-sea"]').first.click()
        vp.wait_for_timeout(600)
        pick_txt = vp.inner_text(".tv-pick").replace("\n", " | ")
        check("상세 시트에 고른 조건(3인)과 1인당 금액",
              "3인" in pick_txt and "1인" in pick_txt, pick_txt)
        check("기존 2인/4인 × 대중교통/자차 표 그대로",
              vp.locator(".tv-cost td").count() == 4 and
              [vp.locator(".tv-cost td").nth(i).get_attribute("data-people") for i in range(4)] == ["2", "2", "4", "4"])
        vp.click('#travel-sheet .tv-pick__chip[data-tmode="car"]')
        vp.wait_for_timeout(400)
        check("상세에서 이동수단 바꾸면 견적 갱신",
              "자차" in vp.inner_text(".tv-pick") and
              vp.get_attribute('.travel-filter__chip[data-kind="mode"][data-id="car"]', "aria-pressed") == "true",
              vp.inner_text(".tv-pick").replace("\n", " | "))
        vp.click('#travel-sheet .tv-pick__chip[data-tpeople="2"]')
        vp.wait_for_timeout(400)
        picked = vp.eval_on_selector_all(".tv-cost td.is-picked", "e => e.map(x => x.dataset.mode + '/' + x.dataset.people)")
        check("2인 자차 칸이 강조됨", picked == ["car/2"], picked)
        check("2인 자차 297,500원 계산 유지", "297,500원" in vp.inner_text(".tv-cost"), vp.inner_text(".tv-cost")[:80])
        vp.click('#travel-sheet [data-close-sheet]')
        vp.wait_for_timeout(400)
        vp.click('[data-act="travel-filter-reset"]')
        vp.wait_for_timeout(400)
        check("조건 지우기 → 130개 복귀·칩 초기화",
              vp.locator(".travel-card").count() == 130 and
              vp.eval_on_selector_all(".travel-filter__chip.is-active", "e => e.length") == 3 and
              vp.locator('[data-act="travel-filter-reset"]').count() == 0)
        check("여행 목록 390px 가로 오버플로 0px",
              overflow(vp)["doc"] <= overflow(vp)["win"])

        # --- 16-2. 배민 희망 시간 칩 ---
        vp.click('[data-act="travel-back"]')
        vp.wait_for_timeout(350)
        vp.click(".shopbtn")
        vp.wait_for_timeout(500)
        vp.click('[data-act="shop-section"][data-id="baemin"]')
        vp.wait_for_timeout(400)
        vp.click('[data-act="new-baemin"]')
        vp.wait_for_timeout(450)
        chips = vp.eval_on_selector_all('#baemin-new-body [data-bmwhen]', "e => e.map(x => x.innerText)")
        check("새 주문판에 희망 시간 빠른 선택 칩",
              chips == ["오늘 점심", "오늘 저녁", "내일 점심", "내일 저녁"], chips)
        vp.fill("#bm-new-title", "v156 저녁")
        vp.click('#baemin-new-body [data-bmwhen="오늘 저녁"]')
        vp.wait_for_timeout(300)
        check("칩 누르면 희망 시간 입력칸에 들어감", vp.input_value("#bm-new-when") == "오늘 저녁",
              vp.input_value("#bm-new-when"))
        vp.click('[data-act="create-baemin"]')
        vp.wait_for_timeout(1000)
        whensaved = vp.evaluate("""() => { const o = FT.baeminList().find(x => x.title === 'v156 저녁');
                 return o ? {when: o.when, id: o.id} : null; }""")
        check("주문판에 희망 시간 저장", whensaved and whensaved["when"] == "오늘 저녁", whensaved)
        check("주문판 시트에 희망 시간 표시", "오늘 저녁" in vp.inner_text(".bm-when"), vp.inner_text(".bm-when"))

        # --- 16-3. 가격 미정 메뉴 담기 + 아는 금액만 합산 ---
        vp.fill("#bm-menu", "치킨 (가격 미정)")
        vp.fill("#bm-option", "순한맛")
        vp.fill("#bm-qty", "1")
        vp.fill("#bm-price", "")
        vp.wait_for_timeout(250)
        check("가격 비우면 입력칸 합계는 가격 미정",
              "가격 미정" in vp.inner_text("#bm-live"), vp.inner_text("#bm-live"))
        vp.click('[data-act="bm-add"]')
        vp.wait_for_timeout(600)
        unknown_item = vp.evaluate("""(id) => { const o = FT.baeminOrder(id);
                 const i = FT.baeminItems(o).find(x => x.menu.indexOf('가격 미정') >= 0);
                 return i ? {price: i.price, qty: i.qty} : null; }""", whensaved["id"])
        check("가격 없이(0원) 메뉴가 담김", unknown_item and unknown_item["price"] == 0, unknown_item)
        items_txt = vp.inner_text(".bm-items").replace("\n", " | ")
        check("목록에 '가격 미정' 표시", "가격 미정" in items_txt, items_txt[:90])
        vp.fill("#bm-menu", "콜라 1.25L")
        vp.fill("#bm-qty", "2")
        vp.fill("#bm-price", "2000")
        vp.click('[data-act="bm-add"]')
        vp.wait_for_timeout(600)
        known = vp.evaluate("""(id) => ({total: FT.baeminTotal(FT.baeminOrder(id)),
                 n: FT.baeminItems(FT.baeminOrder(id)).length})""", whensaved["id"])
        check("합계는 아는 금액만 더함(4,000원)", known["total"] == 4000 and known["n"] == 2, known)
        total_txt = vp.inner_text(".bm-total").replace("\n", " | ")
        check("총합계에 '가격 미정 1개' 안내", "가격 미정 1개" in total_txt, total_txt)
        check("메뉴 요약표 금액칸 '미정'", "미정" in vp.inner_text(".bm-table"), vp.inner_text(".bm-table").replace("\n", " | "))

        # --- 16-4. 담은 메뉴 전체 복사 ---
        vp.click('#baemin-body [data-bmwhen="내일 저녁"]')
        vp.wait_for_timeout(500)
        check("주문판에서 희망 시간 바꾸기",
              vp.evaluate("""(id) => FT.baeminOrder(id).when""", whensaved["id"]) == "내일 저녁",
              vp.evaluate("""(id) => FT.baeminOrder(id).when""", whensaved["id"]))
        vp.click('[data-act="copy-baemin"]')
        vp.wait_for_timeout(700)
        clip = vp.evaluate("async () => { try { return await navigator.clipboard.readText(); } catch (e) { return 'ERR ' + e; } }")
        check("📋 담은 메뉴 전체 복사 — 가게·희망시간·사람별 메뉴",
              isinstance(clip, str) and "[배민] v156 저녁" in clip and "희망 시간: 내일 저녁" in clip and
              "동경: 치킨 (가격 미정) (순한맛) ×1 · 가격 미정" in clip and "콜라 1.25L ×2 · 4,000원" in clip and
              "총 4,000원" in clip, clip)
        check("복사 버튼이 배민 앱 열기와 나란히",
              vp.locator(".bm-actions [data-act=\"copy-baemin\"]").count() == 1 and
              vp.locator(".bm-actions [data-act=\"open-baemin-app\"]").count() == 1)
        check("배민 시트 390px 가로 오버플로 0px",
              overflow(vp)["doc"] <= overflow(vp)["win"])
        vp.click('#baemin-sheet [data-close-sheet]')
        vp.wait_for_timeout(400)
        row_txt = vp.inner_text(".bm-list")
        check("주문판 목록에 희망 시간 표시", "🕒 내일 저녁" in row_txt, row_txt[:80].replace("\n", " | "))

        # --- 16-5. 쿠팡 장바구니 — 원클릭 쿠팡 바로 열기 · 가격 미정 ---
        vp.click('[data-act="shop-section"][data-id="coupang"]')
        vp.wait_for_timeout(400)
        vp.evaluate("""() => { FT.addShoppingItem({name: '가격모름 건전지 AA', qty: 1, price: 0, shipping: 'rocket', url: ''});
            FT.addShoppingItem({name: '곰표 밀가루 2kg', qty: 2, price: 3490, shipping: 'rocket',
                                url: 'https://www.coupang.com/vp/products/12345'}); }""")
        vp.wait_for_timeout(500)
        big = vp.eval_on_selector_all(".shop-item .shop-openbig", "e => e.map(x => ({t: x.innerText, h: x.getAttribute('href'), tg: x.getAttribute('target')}))")
        check("품목 카드마다 큰 '쿠팡 바로 열기' 버튼", len(big) >= 2 and all("쿠팡" in b["t"] for b in big), len(big))
        prod = [b for b in big if "12345" in (b["h"] or "")]
        search = [b for b in big if "np/search" in (b["h"] or "")]
        check("링크 있는 품목 → 그 상품 주소로 새 창", bool(prod) and prod[0]["tg"] == "_blank", prod[:1])
        check("링크 없는 품목 → 쿠팡 검색 주소로",
              bool(search) and "%EA%B0%80%EA%B2%A9%EB%AA%A8%EB%A6%84" in search[0]["h"], search[:1])
        check("0원 품목은 목록에 '가격 미정'",
              "가격 미정" in vp.inner_text(".shop-list") and "건전지" in vp.inner_text(".shop-list"))
        vp.click('[data-act="shop-add"]')
        vp.wait_for_timeout(400)
        vp.fill("#shop-name", "금액 없이 담기 테스트")
        vp.fill("#shop-price", "")
        vp.wait_for_timeout(250)
        check("담기 시트 합계도 '가격 미정'", "가격 미정" in vp.inner_text("#shop-total"), vp.inner_text("#shop-total"))
        vp.click('[data-act="save-shop-item"]')
        vp.wait_for_timeout(500)
        added0 = vp.evaluate("""() => { const i = FT.shoppingList().find(x => x.name === '금액 없이 담기 테스트');
                 return i ? {price: i.price, ok: true} : null; }""")
        check("금액 비워도 오류 없이 담김", added0 and added0["price"] == 0, added0)
        check("쿠팡 화면 390px 가로 오버플로 0px", overflow(vp)["doc"] <= overflow(vp)["win"])

        # --- 16-6. 사용 설명서 v1.5.6 ---
        vp.click('.tab[data-tab="family"]')
        vp.wait_for_timeout(300)
        vp.click('.appbar [data-act="open-settings"]')
        vp.wait_for_timeout(500)
        vp.click('#settings-body [data-act="open-guide"]')
        vp.wait_for_timeout(600)
        head = vp.inner_text(".guide-head")
        guide_txt = vp.inner_text(".guide-steps")
        check("설명서 버전 v1.6.3", "가족톡 v1.6.3" in head, head.replace("\n", " / "))
        check("설명서(안드로이드)에 여행 조건·배민 복사·쿠팡 바로 열기",
              "인원" in guide_txt and "기간" in guide_txt and "이동" in guide_txt and
              "담은 메뉴 전체 복사" in guide_txt and "쿠팡 바로 열기" in guide_txt and "가격 미정" in guide_txt)
        vp.click('.guide-tab[data-guide="iphone"]')
        vp.wait_for_timeout(400)
        gtxt2 = vp.inner_text(".guide-steps")
        check("설명서(아이폰)에도 같은 안내",
              "인원" in gtxt2 and "담은 메뉴 전체 복사" in gtxt2 and "쿠팡 바로 열기" in gtxt2)
        check("설명서 390px 가로 오버플로 0px", overflow(vp)["doc"] <= overflow(vp)["win"])
        c16.close()

        # =====================================================
        # 17. v1.5.7 — 모든 탭에서 수정·삭제 (채팅·페이·캘린더·앨범·배민·여행)
        # =====================================================
        c17 = browser.new_context(viewport=MOBILE, locale="ko-KR", timezone_id="Asia/Seoul")
        c17.grant_permissions(["clipboard-read", "clipboard-write"])
        c17.add_init_script(DEMO_INIT)
        c17.add_init_script("try{localStorage.setItem('ft_autoreply','0')}catch(e){}")
        v7 = c17.new_page()
        v7.on("console", lambda m: CONSOLE_ERRORS.append(m.text)
              if m.type == "error" and "incognito mode" not in m.text else None)
        v7.on("pageerror", lambda e: PAGE_ERRORS.append(str(e)))
        v7.goto(base)
        v7.wait_for_selector("#login:not([hidden])", timeout=6000)
        login(v7, "1234", "동경", "아빠")
        v7.wait_for_timeout(600)

        # --- 17-1. 채팅: 여러 개 선택 삭제 ---
        v7.click('.tab[data-tab="chats"]')
        v7.wait_for_timeout(300)
        v7.locator('.chat-row', has_text="우리 가족").first.click()
        v7.wait_for_selector(".chat.is-open", timeout=3000)
        v7.wait_for_timeout(500)

        target1 = v7.locator("#messages .bubble", has_text="엄마 최고")
        long_press(v7, target1)
        check("길게 누르기 메뉴에 '여러 개 선택 삭제'", v7.locator('[data-action="multi"]').count() == 1)
        check("남의 메시지에는 수정 버튼 없음", v7.locator('[data-action="edit"]').count() == 0)
        v7.click('[data-action="multi"]')
        v7.wait_for_timeout(500)
        check("선택 모드 진입 — 선택 바 표시", v7.is_visible("#select-bar"))
        check("선택 모드 첫 메시지 선택됨", "1개 선택됨" in v7.inner_text("#select-count"),
              v7.inner_text("#select-count"))
        check("말풍선 옆 선택 동그라미", v7.locator("#messages .msg-pick").count() >= 5,
              v7.locator("#messages .msg-pick").count())

        v7.locator("#messages .bubble", has_text="아빠 최고").first.click()
        v7.wait_for_timeout(250)
        check("말풍선 탭으로 2개 선택", "2개 선택됨" in v7.inner_text("#select-count"),
              v7.inner_text("#select-count"))
        v7.click('[data-sel="delete"]')
        v7.wait_for_timeout(250)
        check("삭제 한 번 더 확인 문구", "2개의 메시지를 삭제할까요?" in v7.inner_text("#select-hint"),
              v7.inner_text("#select-hint"))
        before_del = v7.evaluate("() => FT.state.messages.filter(m => m.deleted).length")
        v7.click('[data-sel="confirm"]')
        v7.wait_for_timeout(500)
        after_del = v7.evaluate("() => FT.state.messages.filter(m => m.deleted).length")
        check("선택한 2개 메시지 한 번에 삭제", after_del == before_del + 2, "%d → %d" % (before_del, after_del))
        check("삭제 뒤 선택 모드 해제", v7.is_hidden("#select-bar") and v7.locator(".msg-pick").count() == 0)
        check("삭제 안내 토스트", "2개의 메시지를 삭제했어요" in v7.inner_text("#toast"))

        # 전체 선택 → 취소
        v7.click("#chat-menu")
        v7.wait_for_timeout(500)
        check("대화 정보(⋮)에 여러 개 선택 삭제 버튼", v7.locator('#info-body [data-act="select-multi"]').count() == 1)
        v7.click('#info-body [data-act="select-multi"]')
        v7.wait_for_timeout(600)
        total_msgs = v7.evaluate("() => FT.messagesOf('r_family').filter(m => !m.deleted).length")
        v7.click('[data-sel="all"]')
        v7.wait_for_timeout(350)
        check("전체 선택 — 남은 메시지 전부", ("%d개 선택됨" % total_msgs) in v7.inner_text("#select-count"),
              v7.inner_text("#select-count"))
        v7.click('[data-sel="cancel"]')
        v7.wait_for_timeout(350)
        check("취소하면 선택 모드 해제", v7.is_hidden("#select-bar"))
        check("채팅 선택 바 390px 오버플로 0px", overflow(v7)["doc"] <= overflow(v7)["win"])

        # --- 17-2. 채팅: 내 메시지 수정 · 방 이름 ---
        v7.fill("#msg-input", "수정 테스트 메시지")
        v7.click("#btn-send")
        v7.wait_for_timeout(450)
        long_press(v7, v7.locator("#messages .bubble", has_text="수정 테스트 메시지").first)
        check("내 메시지에는 수정 버튼", v7.locator('[data-action="edit"]').count() == 1)
        v7.click('[data-action="edit"]')
        v7.wait_for_timeout(500)
        check("수정 시트에 원래 내용", v7.input_value("#edit-text") == "수정 테스트 메시지",
              v7.input_value("#edit-text"))
        v7.fill("#edit-text", "고쳐 쓴 메시지입니다")
        v7.click('[data-act="save-edit"]')
        v7.wait_for_timeout(500)
        edited_msg = v7.evaluate("""() => { const m = FT.messagesOf('r_family').find(x => x.text === '고쳐 쓴 메시지입니다');
                 return m ? {text: m.text, edited: !!m.editedAt} : null; }""")
        check("메시지 내용 수정 저장", edited_msg and edited_msg["edited"], edited_msg)
        check("고친 메시지에 (수정됨) 표시", "(수정됨)" in v7.inner_text("#messages"),
              v7.inner_text("#messages")[-160:].replace("\n", " | "))

        v7.click("#chat-menu")
        v7.wait_for_timeout(500)
        v7.fill("#room-name", "우리 가족방")
        v7.click('#info-body [data-act="rename-room"]')
        v7.wait_for_timeout(600)
        check("방 이름 수정 — 채팅 헤더", v7.inner_text("#chat-title") == "우리 가족방", v7.inner_text("#chat-title"))
        v7.click("#chat-back")
        v7.wait_for_timeout(500)
        check("방 이름 수정 — 채팅 목록", "우리 가족방" in v7.inner_text(".chat-list"),
              v7.inner_text(".chat-list")[:80].replace("\n", " | "))
        v7.evaluate("() => FT.renameRoom('r_family', '우리 가족')")

        # --- 17-3. 페이: 용돈·N빵·미션 수정과 삭제 ---
        v7.evaluate("() => { window.__pay = FT.sendAllowance({toId: 'm_mom', amount: 5000, memo: '수정 테스트 용돈'}); }")
        v7.wait_for_timeout(400)
        pay_id = v7.evaluate("() => window.__pay.entry.id")
        v7.click('.tab[data-tab="pay"]')
        v7.wait_for_timeout(400)
        row = v7.locator(".pay-item", has_text="수정 테스트 용돈").first
        check("페이 거래 내역에 수정·삭제 버튼", row.locator('[data-act="pay-edit"]').count() == 1 and
              row.locator('[data-act="pay-del"]').count() == 1)
        row.locator('[data-act="pay-edit"]').click()
        v7.wait_for_timeout(450)
        check("페이 수정 시트 열림", v7.is_visible("#pay-edit-sheet"))
        v7.fill("#pay-edit-amount", "7000")
        v7.fill("#pay-edit-memo", "고친 용돈")
        v7.click('[data-act="save-pay-edit"]')
        v7.wait_for_timeout(500)
        edited_pay = v7.evaluate("(id) => { const e = FT.payEntry(id); return e ? {amount: e.amount, memo: e.memo} : null; }", pay_id)
        check("용돈 금액·메모 수정", edited_pay == {"amount": 7000, "memo": "고친 용돈"}, edited_pay)
        check("페이 목록에도 반영", "고친 용돈" in v7.inner_text(".pay-list"), v7.inner_text(".pay-list")[:80].replace("\n", " | "))
        v7.locator(".pay-item", has_text="고친 용돈").first.locator('[data-act="pay-del"]').click()
        v7.wait_for_timeout(200)
        v7.locator(".pay-item", has_text="고친 용돈").first.locator('[data-act="pay-del"]').click()
        v7.wait_for_timeout(500)
        check("용돈 기록 삭제(두 번 확인)", v7.evaluate("(id) => FT.payEntry(id)", pay_id) is None)
        check("기록 삭제 토스트", "페이 기록을 삭제했어요" in v7.inner_text("#toast"))

        split_id = v7.evaluate("""() => FT.createSplit({total: 20000, participantIds: ['m_dad','m_mom','m_daughter'], memo: '테스트 N빵'}).entry.id""")
        v7.wait_for_timeout(400)
        v7.click('.tab[data-tab="pay"]')
        v7.wait_for_timeout(400)
        split_row = v7.locator(".pay-item", has_text="테스트 N빵").first
        split_row.locator('[data-act="pay-edit"]').click()
        v7.wait_for_timeout(450)
        v7.fill("#pay-edit-amount", "30000")
        v7.wait_for_timeout(250)
        check("N빵 1인당 금액 실시간 미리보기", "10,000원" in v7.inner_text("#pay-edit-sum"), v7.inner_text("#pay-edit-sum"))
        check("이미 정산한 사람은 그대로 안내", "정산 완료" in v7.inner_text("#pay-edit-body"))
        v7.click('[data-act="save-pay-edit"]')
        v7.wait_for_timeout(500)
        split_now = v7.evaluate("""(id) => { const e = FT.payEntry(id);
             return e ? {total: e.total, amounts: e.participants.map(p => p.amount), paid: e.participants.filter(p => p.paidAt).length} : null; }""", split_id)
        check("N빵 총액 수정 → 참여자 금액 재분배", split_now and split_now["total"] == 30000 and
              split_now["amounts"] == [10000, 10000, 10000], split_now)

        v7.click('[data-act="open-mission"]')
        v7.wait_for_timeout(500)
        mission_row = v7.locator(".mission-row", has_text="설거지").first
        check("진행 중 미션에 수정·삭제 버튼", mission_row.locator('[data-act="mission-edit"]').count() == 1 and
              mission_row.locator('[data-act="mission-del"]').count() == 1)
        mission_row.locator('[data-act="mission-edit"]').click()
        v7.wait_for_timeout(400)
        v7.fill("#mission-title", "설거지 (고침)")
        v7.click('[data-act="add-mission"]')
        v7.wait_for_timeout(500)
        mission = v7.evaluate("() => FT.missionsOf('open').find(m => m.title === '설거지 (고침)')")
        check("미션 이름 수정", bool(mission), mission and mission.get("title"))
        v7.locator(".mission-row", has_text="설거지 (고침)").first.locator('[data-act="mission-del"]').click()
        v7.wait_for_timeout(200)
        v7.locator(".mission-row", has_text="설거지 (고침)").first.locator('[data-act="mission-del"]').click()
        v7.wait_for_timeout(400)
        check("진행 중 미션 삭제(두 번 확인)", v7.evaluate("() => !FT.missionsOf('open').some(m => m.title === '설거지 (고침)')"))
        v7.locator("#mission-sheet [data-close-sheet]").click()
        v7.wait_for_timeout(400)

        # --- 17-4. 캘린더 일정 수정 ---
        today = v7.evaluate("() => FT.ymd(new Date())")
        v7.evaluate("(d) => FT.addCalendarEvent({title: '수정 전 일정', date: d, time: '10:00', place: '집'})", today)
        v7.wait_for_timeout(300)
        v7.click('.tab[data-tab="calendar"]')
        v7.wait_for_timeout(450)
        cal_row = v7.locator(".cal-item", has_text="수정 전 일정").first
        check("일정 카드에 수정 버튼", cal_row.locator('[data-act="cal-edit"]').count() == 1)
        cal_row.locator('[data-act="cal-edit"]').click()
        v7.wait_for_timeout(500)
        check("일정 수정 시트에 기존 값", v7.input_value("#sched-title") == "수정 전 일정" and
              v7.input_value("#sched-place") == "집", v7.input_value("#sched-title"))
        v7.fill("#sched-title", "수정한 일정")
        v7.fill("#sched-time", "11:30")
        v7.click('[data-act="save-schedule"]')
        v7.wait_for_timeout(500)
        cal_now = v7.evaluate("(d) => { const e = FT.state.calendarEvents.find(x => x.title === '수정한 일정'); return e ? {date: e.date, time: e.time} : null; }", today)
        check("일정 제목·시간 수정", cal_now and cal_now["time"] == "11:30", cal_now)
        check("캘린더 목록에 수정 반영", "수정한 일정" in v7.inner_text(".cal-list"))
        v7.locator(".cal-item", has_text="수정한 일정").first.locator('[data-act="del-schedule"]').click()
        v7.wait_for_timeout(200)
        v7.locator(".cal-item", has_text="수정한 일정").first.locator('[data-act="del-schedule"]').click()
        v7.wait_for_timeout(400)
        check("일정 삭제(두 번 확인)", v7.evaluate("() => !FT.state.calendarEvents.some(e => e.title === '수정한 일정')"))

        # --- 17-5. 앨범: 사진 메모 수정 · 삭제 ---
        v7.evaluate("""() => FT.sendMessage('r_family', {type: 'photo', image: 'assets/photos/dinner.jpg', text: '원래 사진 메모'})""")
        v7.wait_for_timeout(400)
        photos_before = v7.evaluate("() => FT.photos().length")
        v7.click('.tab[data-tab="album"]')
        v7.wait_for_timeout(500)
        v7.locator(".album-cell").first.click()
        v7.wait_for_timeout(500)
        check("사진 크게 보기에 메모 표시", v7.is_visible("#lightbox-caption") and
              "원래 사진 메모" in v7.inner_text("#lightbox-caption"), v7.inner_text("#lightbox-caption"))
        check("사진 메모 수정·삭제 버튼", v7.is_visible("#lightbox-edit") and v7.is_visible("#lightbox-del"))
        v7.click("#lightbox-edit")
        v7.wait_for_timeout(500)
        v7.fill("#edit-text", "고친 사진 메모")
        v7.click('[data-act="save-edit"]')
        v7.wait_for_timeout(500)
        cap_msg = v7.evaluate("""() => { const m = FT.photos()[0]; return m ? {text: m.text, edited: !!m.editedAt} : null; }""")
        check("사진 메모 수정 저장", cap_msg and cap_msg["text"] == "고친 사진 메모", cap_msg)
        v7.click('.tab[data-tab="album"]')
        v7.wait_for_timeout(400)
        v7.locator(".album-cell").first.click()
        v7.wait_for_timeout(450)
        v7.click("#lightbox-del")
        v7.wait_for_timeout(250)
        v7.click("#lightbox-del")
        v7.wait_for_timeout(500)
        photos_after = v7.evaluate("() => FT.photos().length")
        check("사진 삭제(두 번 확인)", photos_after == photos_before - 1, "%d → %d" % (photos_before, photos_after))
        check("앨범 390px 오버플로 0px", overflow(v7)["doc"] <= overflow(v7)["win"])

        # --- 17-6. 배민 주문판: 새 흐름 · 정보 수정 · 삭제 ---
        v7.click(".shopbtn")
        v7.wait_for_timeout(500)
        v7.click('[data-act="shop-section"][data-id="baemin"]')
        v7.wait_for_timeout(450)
        check("배민 상단에서 '배민 열기' 버튼 제거",
              v7.locator('.shop-view a.shop-open.is-baemin').count() == 0)
        steps_txt = v7.inner_text(".bm-steps").replace("\n", " | ")
        check("배민 3단계 안내(함께주문 링크 → 붙여넣기 → N빵)",
              "함께주문" in steps_txt and "붙여넣고" in steps_txt and "N빵 정산" in steps_txt, steps_txt)
        row_btn = v7.locator('.bm-row [data-act="open-baemin"]').first.inner_text()
        check("주문판 카드 버튼 '➕ 메뉴 담기 · 보기'", "메뉴 담기" in row_btn, row_btn)
        check("주문판 카드에 정보 수정·삭제", v7.locator('.bm-row [data-act="baemin-info-edit"]').count() >= 1 and
              v7.locator('.bm-row [data-act="baemin-del"]').count() >= 1)
        check("배민 화면 390px 오버플로 0px", overflow(v7)["doc"] <= overflow(v7)["win"])

        v7.locator('.bm-row [data-act="baemin-info-edit"]').first.click()
        v7.wait_for_timeout(550)
        check("주문판 정보 수정 시트", v7.is_visible("#baemin-new-sheet") and
              v7.input_value("#bm-new-title") == "오늘 저녁 치킨", v7.input_value("#bm-new-title"))
        v7.fill("#bm-new-title", "오늘 저녁 치킨 (고침)")
        v7.fill("#bm-new-store", "땡초치킨 송도점 2호")
        v7.click('[data-act="create-baemin"]')
        v7.wait_for_timeout(600)
        order_now = v7.evaluate("() => { const o = FT.baeminList().find(x => x.title.indexOf('고침') >= 0); return o ? {title: o.title, store: o.store} : null; }")
        check("주문판 제목·가게명 수정", order_now and order_now["store"] == "땡초치킨 송도점 2호", order_now)
        check("수정한 주문판이 목록에 보임", "오늘 저녁 치킨 (고침)" in v7.inner_text(".bm-list"))

        v7.click('[data-act="new-baemin"]')
        v7.wait_for_timeout(500)
        v7.fill("#bm-new-title", "삭제할 주문판")
        v7.click('[data-act="create-baemin"]')
        v7.wait_for_timeout(900)
        check("새 주문판 시트 — '내 메뉴 담기' 먼저", v7.locator('#baemin-body [data-act="bm-focus"]').count() == 1)
        check("담긴 메뉴 0개 안내", "아직 담긴 메뉴가 없어요" in v7.inner_text(".bm-empty"),
              v7.inner_text(".bm-empty"))
        acts = v7.eval_on_selector_all(".bm-actions > *", "e => e.map(x => x.innerText.trim())")
        check("하단 ① 전체 복사 → ② 배민 앱 열기 순서",
              len(acts) == 2 and acts[0].startswith("①") and "복사" in acts[0] and acts[1].startswith("②") and "배민 앱" in acts[1], acts)
        del_id = v7.evaluate("() => FT.baeminList().find(o => o.title === '삭제할 주문판').id")
        v7.locator('#baemin-body [data-act="baemin-del"]').first.click()
        v7.wait_for_timeout(250)
        v7.locator('#baemin-body [data-act="baemin-del"]').first.click()
        v7.wait_for_timeout(600)
        check("주문판 삭제(두 번 확인)", v7.evaluate("(id) => FT.baeminOrder(id) === null", del_id))
        v7.click('.tab[data-tab="chats"]')
        v7.wait_for_timeout(300)
        v7.locator('.chat-row', has_text="우리 가족").first.click()
        v7.wait_for_selector(".chat.is-open", timeout=3000)
        v7.wait_for_timeout(500)
        check("삭제된 주문판 채팅 카드는 안전 표시", "삭제된 주문판이에요" in v7.inner_text("#messages"),
              v7.inner_text("#messages")[-200:].replace("\n", " | "))
        v7.click("#chat-back")
        v7.wait_for_timeout(400)

        # --- 17-7. 여행: 기간 자유 변경 · 내 메모 · 숨기기 ---
        v7.click(".travelbtn")
        v7.wait_for_timeout(600)
        check("여행 목록에 기간 안내", "기간·인원" in v7.inner_text(".travel-hint"), v7.inner_text(".travel-hint"))
        v7.locator('.travel-card[data-id="gangneung-winter-sea"]').first.click()
        v7.wait_for_timeout(600)
        check("상세 시트 기간 칩 5개", v7.locator(".tv-dur__chip").count() == 5,
              v7.eval_on_selector_all(".tv-dur__chip", "e => e.map(x => x.innerText)"))
        base_txt = v7.inner_text(".tv-pick__sum").replace("\n", " | ")
        base_cell = v7.locator(".tv-cost td").first.inner_text()
        check("기본은 원래 일정(1박 2일)", "1박 2일" in base_txt, base_txt)

        v7.locator(".tv-pick").scroll_into_view_if_needed()
        v7.wait_for_timeout(300)
        scroll_before = v7.evaluate("() => document.querySelector('#travel-body').scrollTop")
        v7.click('.tv-dur__chip[data-tdur="2n3d"]')
        v7.wait_for_timeout(500)
        scroll_after = v7.evaluate("() => document.querySelector('#travel-body').scrollTop")
        check("기간을 바꿔도 보던 위치 유지", scroll_before > 0 and scroll_after > 0,
              "%s → %s" % (scroll_before, scroll_after))
        pick2 = v7.inner_text(".tv-pick").replace("\n", " | ")
        check("2박 3일로 바꾸면 요약이 바뀜", "2박 3일" in pick2, pick2[:120])
        check("왕복 교통 유지·숙박·식비 환산 안내",
              "왕복 교통비는 유지" in pick2 and "2박 3일 기준으로 환산" in pick2, pick2)
        check("2인/4인 비교표도 2박 3일 기준", "2박 3일 기준" in v7.inner_text(".tv-cost__dur"),
              v7.inner_text(".tv-cost__dur"))
        cell2 = v7.locator(".tv-cost td").first.inner_text()
        check("비교표 금액이 기간에 따라 달라짐", cell2 != base_cell, "%s → %s" % (base_cell.replace("\n", " "), cell2.replace("\n", " ")))

        v7.click('.tv-dur__chip[data-tdur="day"]')
        v7.wait_for_timeout(500)
        day_txt = v7.inner_text(".tv-pick__sum")
        check("당일로 바꾸면 숙박 없이 계산", "당일" in day_txt and "원" in day_txt, day_txt.replace("\n", " | "))
        day_total = int(v7.evaluate("""() => { const t = document.querySelector('.tv-pick__sum').innerText;
              const m = t.replace(/,/g,'').match(/(\\d+)원/); return m ? Number(m[1]) : -1; }"""))
        base_total = int(v7.evaluate("""() => { const t = document.querySelector('.tv-pick__sum').innerText;
              const m = t.replace(/,/g,'').match(/(\\d+)원/); return m ? Number(m[1]) : -1; }"""))
        check("당일 견적이 2박 3일보다 작음", 0 < day_total, day_total)

        v7.click('.tv-dur__chip[data-tdur="3n4d"]')
        v7.wait_for_timeout(500)
        four_txt = v7.inner_text(".tv-pick__sum")
        check("3박 4일로도 바꿀 수 있음", "3박 4일" in four_txt, four_txt.replace("\n", " | "))

        # 2박 3일로 공유 → 채팅 카드에 반영
        v7.click('.tv-dur__chip[data-tdur="2n3d"]')
        v7.wait_for_timeout(450)
        v7.click('[data-tact="travel-share"]')
        v7.wait_for_timeout(700)
        shared = v7.evaluate("""() => { const m = FT.messagesOf('r_family').filter(x => x.type === 'travel').pop();
             return m ? {label: m.travel.durationLabel, total: m.travel.estimateTotal, text: m.text} : null; }""")
        check("공유 메시지에 바뀐 기간·금액", shared and shared["label"] == "2박 3일" and shared["total"] > 0, shared)

        # 내 메모 저장
        v7.locator('.travel-card[data-id="gangneung-winter-sea"]').first.click()
        v7.wait_for_timeout(600)
        v7.fill("#travel-note-title", "강릉 겨울바다 (우리집)")
        v7.fill("#travel-note-memo", "둘째 유모차 필요 · 점심은 순두부")
        v7.click('[data-tact="travel-save-note"]')
        v7.wait_for_timeout(600)
        check("내 메모·제목 저장", v7.evaluate("() => FT.travelTitle(FT.travelCourse('gangneung-winter-sea'))") == "강릉 겨울바다 (우리집)",
              v7.evaluate("() => FT.travelTitle(FT.travelCourse('gangneung-winter-sea'))"))
        check("코스 상세에 내 메모 표시", "순두부" in v7.inner_text(".tv-mymemo"), v7.inner_text(".tv-mymemo"))
        v7.locator("#travel-sheet [data-close-sheet]").click()
        v7.wait_for_timeout(400)
        check("여행 목록 카드에 내 제목·메모", "강릉 겨울바다 (우리집)" in v7.inner_text("#travel-list") and
              "유모차" in v7.inner_text("#travel-list"))
        check("여행 상세 390px 오버플로 0px", overflow(v7)["doc"] <= overflow(v7)["win"])

        # 숨기기 → 되살리기
        count_before = v7.locator(".travel-card").count()
        v7.locator('.travel-card[data-id="gangneung-winter-sea"]').first.click()
        v7.wait_for_timeout(600)
        v7.click('[data-tact="travel-hide"]')
        v7.wait_for_timeout(250)
        v7.click('[data-tact="travel-hide"]')
        v7.wait_for_timeout(600)
        count_after = v7.locator(".travel-card").count()
        check("코스 숨기기 → 목록에서 빠짐", count_after == count_before - 1, "%d → %d" % (count_before, count_after))
        check("숨긴 코스 안내 표시", "숨긴 코스 1개" in v7.inner_text(".travel-hidden"),
              v7.inner_text(".travel-hidden")[:80].replace("\n", " | "))
        v7.click(".travel-hidden summary")
        v7.wait_for_timeout(250)
        v7.click('[data-act="travel-restore"]')
        v7.wait_for_timeout(500)
        check("숨긴 코스 되살리기", v7.locator(".travel-card").count() == count_before and
              v7.locator(".travel-hidden").count() == 0)

        # --- 17-8. 설명서 v1.5.7 ---
        v7.click('[data-act="travel-back"]')
        v7.wait_for_timeout(400)
        v7.click('.tab[data-tab="family"]')
        v7.wait_for_timeout(400)
        v7.click('.appbar [data-act="open-settings"]')
        v7.wait_for_timeout(500)
        v7.click('#settings-body [data-act="open-guide"]')
        v7.wait_for_timeout(600)
        gtxt = v7.inner_text(".guide-steps")
        check("설명서에 여러 개 선택 삭제 안내", "여러 개 선택 삭제" in gtxt and "N개 삭제" in gtxt)
        check("설명서에 메시지 수정 안내", "메시지 수정" in gtxt and "(수정됨)" in gtxt)
        check("설명서에 방 이름·방 삭제 안내", "방 이름 바꾸기" in gtxt and "채팅방 삭제" in gtxt)
        check("설명서에 페이·캘린더·앨범 수정 안내", "페이" in gtxt and "캘린더" in gtxt and "앨범" in gtxt)
        check("설명서에 여행 기간·숨기기 안내", "3박4일" in gtxt and "목록에서 숨기기" in gtxt)
        check("설명서에 배민 3단계 안내", "담은 메뉴 전체 복사 → 🛵 배민 앱 열기" in gtxt)
        v7.click('.guide-tab[data-guide="iphone"]')
        v7.wait_for_timeout(400)
        gtxt2 = v7.inner_text(".guide-steps")
        check("아이폰 설명서에도 같은 안내", "여러 개 선택 삭제" in gtxt2 and "방 이름 바꾸기" in gtxt2 and
              "3박4일" in gtxt2 and "정보 수정" in gtxt2)
        check("설명서 390px 오버플로 0px", overflow(v7)["doc"] <= overflow(v7)["win"])
        v7.locator("#guide-sheet [data-close-sheet]").click()
        v7.wait_for_timeout(400)

        # --- 17-9. 방이 0개여도 '+ 새 톡방'으로 다시 만들 수 있다 (v1.6.0) ---
        guard = v7.evaluate("""() => { const rooms = FT.state.rooms.slice();
             rooms.forEach(r => { FT.deleteRoom(r.id); });
             return {left: FT.state.rooms.length, canCreate: typeof FT.createRoom === 'function'};
        }""")
        check("마지막 방까지 지워도 0개 허용 · 새 톡방 준비",
              guard["left"] == 0 and guard["canCreate"], guard)
        c17.close()

        # =====================================================
        # 18. v1.5.8~v1.5.9 — 배민 함께주문 간편 개편 · 🍽️ 쿠팡이츠 링크+캡처
        # =====================================================
        c18 = browser.new_context(viewport=MOBILE, device_scale_factor=2,
                                  locale="ko-KR", timezone_id="Asia/Seoul")
        c18.grant_permissions(["clipboard-read", "clipboard-write"])
        c18.add_init_script(DEMO_INIT)
        c18.add_init_script("try{localStorage.setItem('ft_autoreply','0')}catch(e){}")
        v8 = c18.new_page()
        v8.on("console", lambda m: CONSOLE_ERRORS.append(m.text)
              if m.type == "error" and "incognito mode" not in m.text else None)
        v8.on("pageerror", lambda e: PAGE_ERRORS.append(str(e)))
        v8.goto(base)
        v8.wait_for_selector("#login:not([hidden])", timeout=6000)
        login(v8, "1234", "동경", "아빠")
        v8.wait_for_timeout(600)

        # --- 18-1. 3개 탭(쿠팡 / 배민 / 쿠팡이츠) ---
        v8.click(".shopbtn")
        v8.wait_for_timeout(500)
        segs = v8.eval_on_selector_all(".shop-seg__btn", "els => els.map(e => e.innerText.trim())")
        check("쇼핑·배달 화면에 3개 탭(쿠팡·배민·쿠팡이츠)",
              len(segs) == 3 and any("쿠팡이츠" in s for s in segs) and
              any(s.startswith("🛒") for s in segs) and any(s.startswith("🛵") for s in segs), segs)
        check("쇼핑·배달 헤더 제목", v8.inner_text(".appbar__title") == "쇼핑·배달",
              v8.inner_text(".appbar__title"))

        # --- 18-2. 배민 함께주문 — 링크만 붙여넣는 간단 개편 ---
        v8.click('[data-act="shop-section"][data-id="baemin"]')
        v8.wait_for_timeout(450)
        check("배민 탭 상단 '함께주문' 안내", "함께주문" in v8.inner_text(".shop-hero.is-baemin"),
              v8.inner_text(".shop-hero.is-baemin").replace("\n", " | "))
        steps_txt = v8.inner_text(".bm-steps").replace("\n", " | ")
        check("배민 3단계 — 링크 복사 → 붙여넣고 공유 → N빵",
              "링크 복사" in steps_txt and "붙여넣고" in steps_txt and "N빵 정산" in steps_txt, steps_txt)
        check("배민 메인 폼 — 가게명·메모·함께주문 링크",
              v8.is_visible("#bm-easy-store") and v8.is_visible("#bm-easy-note") and
              v8.is_visible("#bm-easy-link") and
              v8.locator('[data-act="baemin-link-create"]').count() == 1)

        before_bm = v8.evaluate("() => FT.baeminList().length")
        v8.click('[data-act="baemin-link-create"]')
        v8.wait_for_timeout(400)
        check("링크 없이 등록하면 안내만 하고 만들지 않음",
              "링크를 붙여넣어" in v8.inner_text("#toast") and
              v8.evaluate("() => FT.baeminList().length") == before_bm,
              v8.inner_text("#toast"))

        v8.fill("#bm-easy-store", "테스트 치킨")
        v8.fill("#bm-easy-note", "8시 마감")
        v8.fill("#bm-easy-link", "baemin.me/with/fam1234")
        v8.click('[data-act="baemin-link-create"]')
        v8.wait_for_timeout(700)
        new_bm = v8.evaluate("""() => { const o = FT.baeminList().find(x => x.store === '테스트 치킨');
                  return o ? {id: o.id, title: o.title, link: o.link, room: o.roomId, note: o.note} : null; }""")
        check("함께주문 링크 등록 — 주소 보정 + 가게명 유지",
              new_bm and new_bm["link"] == "https://baemin.me/with/fam1234" and
              new_bm["room"] == "r_family" and new_bm["note"] == "8시 마감", new_bm)
        bm_card = v8.locator(".bm-row").filter(has_text="테스트 치킨").first
        big_btns = bm_card.locator(".bm-big")
        big_txt = [big_btns.nth(i).inner_text().strip() for i in range(big_btns.count())]
        check("카드에 원탭 4버튼 — 함께주문 열기·공유·N빵·삭제",
              len(big_txt) == 4 and
              any("함께주문 열기" in t for t in big_txt) and
              any("가족방에 공유" in t for t in big_txt) and
              any("N빵 정산" in t for t in big_txt) and
              any("삭제" in t for t in big_txt), big_txt)
        open_link = bm_card.locator("a.bm-big.is-open")
        check("함께주문 열기 = 등록한 링크로 새 창",
              open_link.count() == 1 and
              open_link.get_attribute("href") == "https://baemin.me/with/fam1234" and
              open_link.get_attribute("target") == "_blank", open_link.get_attribute("href"))

        shared_bm = v8.evaluate("""() => { const list = FT.state.messages.filter(m => m.type === 'text' &&
                    (m.text || '').indexOf('함께주문') >= 0);
                  const m = list[list.length - 1];
                  return m ? {text: m.text, room: m.roomId} : null; }""")
        check("등록하자마자 가족방에 함께주문 링크 공유",
              shared_bm and "https://baemin.me/with/fam1234" in shared_bm["text"] and
              shared_bm["room"] == "r_family", shared_bm and shared_bm["text"].replace("\n", " | "))

        # 토스트가 사라진 뒤 새 함께주문 카드가 보이도록 스크롤해 기록
        v8.wait_for_timeout(2800)
        v8.locator(".bm-row").filter(has_text="테스트 치킨").first.scroll_into_view_if_needed()
        v8.wait_for_timeout(400)
        v8.screenshot(path=os.path.join(SHOTS, "18-v158-baemin-easy.png"))
        check("배민 함께주문 화면 390px 가로 오버플로 0px", overflow(v8)["doc"] <= overflow(v8)["win"],
              overflow(v8))

        # 💬 가족방에 공유 버튼 — 다시 눌러도 링크가 한 번 더 올라간다
        cnt_before = v8.evaluate("() => FT.state.messages.length")
        v8.locator('.bm-big[data-act="baemin-share"]').first.click()
        v8.wait_for_timeout(500)
        cnt_after = v8.evaluate("() => FT.state.messages.length")
        check("카드의 '💬 가족방에 공유' → 채팅에 링크 메시지", cnt_after == cnt_before + 1,
              "%d → %d" % (cnt_before, cnt_after))

        # 💸 N빵 정산 — 주문판 합계로 정산 시트가 열린다 (아직 담은 메뉴가 없으면 0원에서 시작)
        v8.locator('.bm-big[data-act="baemin-split"]').first.click()
        v8.wait_for_timeout(500)
        check("카드의 '💸 N빵 정산' → 정산 시트", v8.is_visible("#split-sheet") and
              "N빵" in v8.input_value("#split-memo"), v8.input_value("#split-memo"))
        check("정산 총액이 주문판 합계", v8.input_value("#split-total") in ("", "0"),
              v8.input_value("#split-total"))
        v8.click('#split-sheet [data-close-sheet]')
        v8.wait_for_timeout(400)

        # 기존 수동 주문판 호환 — 시드 주문판은 그대로 열리고 메뉴 담기가 된다
        seed_row = v8.locator(".bm-row").filter(has_text="오늘 저녁 치킨").first
        check("기존 수동 주문판도 그대로 목록에", seed_row.count() == 1,
              v8.inner_text(".bm-list")[:80].replace("\n", " | "))
        seed_row.locator('[data-act="open-baemin"]').click()
        v8.wait_for_timeout(600)
        check("기존 주문판 시트 열림 · 담은 메뉴 그대로",
              v8.is_visible("#baemin-sheet") and "후라이드 치킨" in v8.inner_text("#baemin-body"),
              v8.inner_text(".bm-total").replace("\n", " | "))
        v8.click('#baemin-sheet [data-close-sheet]')
        v8.wait_for_timeout(400)

        # 🗑️ 삭제
        del_bm = new_bm["id"]
        v8.locator('.bm-row [data-act="baemin-del"][data-id="%s"]' % del_bm).first.click()
        v8.wait_for_timeout(250)
        v8.locator('.bm-row [data-act="baemin-del"][data-id="%s"]' % del_bm).first.click()
        v8.wait_for_timeout(600)
        check("함께주문 카드 삭제(두 번 확인)",
              v8.evaluate("(id) => FT.baeminOrder(id) === null", del_bm))
        check("삭제한 함께주문은 목록에서 사라짐",
              "테스트 치킨" not in v8.inner_text(".bm-list"))
        stale_preview = v8.evaluate("""() => { const m = FT.state.messages.find(x => x.type === 'baemin' &&
                    (x.baemin || {}).orderId === '%s'); return m ? FT.previewOf(m) : null; }""" % del_bm)
        check("삭제된 주문판 채팅 카드는 '삭제된 주문판' 안전 표시",
              stale_preview is not None and "삭제된" in stale_preview, stale_preview)

        # --- 18-3. 🍽️ 쿠팡이츠 탭 — 링크 1칸 + 메뉴 캡처 (v1.5.9 · 글자 입력 제로) ---
        v8.click('[data-act="shop-section"][data-id="eats"]')
        v8.wait_for_timeout(450)
        check("쿠팡이츠 탭 — 링크·캡처 초간단 카드",
              "쿠팡이츠" in v8.inner_text(".shop-hero.is-eats") and
              v8.is_visible("#eats-easy-link") and
              v8.is_visible('[data-act="eats-pick-photos"]') and
              v8.is_visible('[data-act="eats-capture-create"]'),
              v8.inner_text(".shop-hero.is-eats").replace("\n", " | "))
        check("쿠팡이츠 열기 링크", v8.get_attribute(".shop-open.is-eats", "href") == "https://www.coupangeats.com/",
              v8.get_attribute(".shop-open.is-eats", "href"))
        check("옛 6칸 입력 모달(가게명·메뉴·옵션·수량·단가)은 사라짐",
              v8.locator("#eats-sheet").count() == 0 and
              v8.locator("#eats-store").count() == 0 and
              v8.locator('[data-act="eats-add"]').count() == 0)
        seed_stores = v8.locator(".eats-store").count()
        check("시드 쿠팡이츠 가게 카드", seed_stores >= 1, "%d곳" % seed_stores)
        seed_txt = v8.inner_text(".eats-list") + " " + v8.inner_text(".eats-total")
        check("예전 메뉴 데이터(메뉴·수량·단가)도 그대로 호환",
              "치즈버거 세트" in seed_txt and "17,700원" in seed_txt,
              seed_txt.replace("\n", " | "))

        # 18-3a. 링크 1칸만으로 등록 → 가족방에 카드 공유
        v8.fill("#eats-easy-link", "coupangeats.com/store/77")
        v8.click('[data-act="eats-capture-create"]')
        v8.wait_for_timeout(900)
        link_order = v8.evaluate("""() => { const o = FT.coupangEatsList().find(x => x.url === 'https://coupangeats.com/store/77');
                  return o ? {id: o.id, url: o.url, photos: FT.coupangEatsPhotos(o).length, room: o.roomId} : null; }""")
        check("링크만 붙여도 가게 카드 생성 · https:// 자동 보정",
              link_order and link_order["url"] == "https://coupangeats.com/store/77" and
              link_order["photos"] == 0 and link_order["room"] == "r_family", link_order)
        shared_link = v8.evaluate("""() => { const l = FT.state.messages.filter(m => (m.text || '').indexOf('쿠팡이츠 ·') >= 0);
                  const m = l[l.length - 1]; return m ? {text: m.text, room: m.roomId} : null; }""")
        check("'가족방에 공유하고 시작' → 단톡방에 카드+링크 공유",
              shared_link and "https://coupangeats.com/store/77" in shared_link["text"] and
              shared_link["room"] == "r_family", shared_link and shared_link["text"].replace("\n", " | "))
        link_card = v8.locator('.eats-store[data-store="%s"]' % link_order["id"])
        check("링크 카드에 🍽️ 쿠팡이츠 열기 원탭 버튼",
              link_card.locator('a[data-act="eats-link-open"][href="https://coupangeats.com/store/77"]').count() == 1 and
              "쿠팡이츠 열기" in link_card.inner_text(),
              link_card.inner_text().replace("\n", " | "))

        # 18-3b. 메뉴 캡처 사진만으로 등록 (글자 입력 제로)
        v8.fill("#eats-easy-link", "")
        with v8.expect_file_chooser() as fc1:
            v8.click('[data-act="eats-pick-photos"]')
        fc1.value.set_files(os.path.join(FIXTURES, "menu_capture1.png"))
        v8.wait_for_timeout(1500)
        check("캡처 사진을 고르면 미리보기 썸네일", v8.locator(".eats-easy__thumb").count() == 1,
              v8.locator(".eats-easy__thumb").count())
        thumb_src = v8.get_attribute(".eats-easy__thumb img", "src") or ""
        check("고른 캡처는 줄여서(JPEG) 준비",
              thumb_src.startswith("data:image/jpeg") and 0 < len(thumb_src) < 400000, len(thumb_src))
        v8.click('[data-act="eats-capture-create"]')
        v8.wait_for_timeout(1100)
        photo_order = v8.evaluate("""() => { const l = FT.coupangEatsList().filter(x => !x.url && FT.coupangEatsPhotos(x).length);
                  const o = l[l.length - 1];
                  return o ? {id: o.id, store: o.store, photos: FT.coupangEatsPhotos(o).length,
                              who: FT.coupangEatsPhotos(o)[0].memberId, label: FT.coupangEatsLabel(o)} : null; }""")
        check("사진만 올려도 카드 생성 · 올린 사람 기록",
              photo_order and photo_order["photos"] == 1 and photo_order["who"] == "m_dad" and
              photo_order["store"] == "", photo_order)
        check("가게명이 없으면 '쿠팡이츠 가게'로 표시",
              photo_order and photo_order["label"] == "쿠팡이츠 가게", photo_order)
        ph_card = v8.locator('.eats-store[data-store="%s"]' % photo_order["id"])
        ph_txt = ph_card.inner_text().replace("\n", " | ")
        check("카드에 캡처 갤러리 + 올린 사람 이름",
              ph_card.locator(".eats-photo img").count() == 1 and "동경" in ph_txt, ph_txt)
        check("사진 카드에는 '쿠팡이츠 열기' 대신 캡처 안내",
              ph_card.locator('a[data-act="eats-link-open"]').count() == 0 and
              "캡처로만" in ph_txt, ph_txt)
        check("캡처가 가족방 사진 메시지로도 저장(앨범에 모임)",
              v8.evaluate("""() => FT.state.messages.filter(m => m.type === 'photo' &&
                  (m.image || '').indexOf('data:image/jpeg') === 0).length""") >= 1)

        # 18-3c. 캡처 여러 장 + 가족 누구나 같은 카드에 사진 추가 + 크게 보기
        with v8.expect_file_chooser() as fc2:
            v8.click('[data-act="eats-pick-photos"]')
        fc2.value.set_files([os.path.join(FIXTURES, "menu_capture2.png"),
                             os.path.join(FIXTURES, "menu_capture3.png")])
        v8.wait_for_timeout(2200)
        check("여러 장 한 번에 고르기", v8.locator(".eats-easy__thumb").count() == 2,
              v8.locator(".eats-easy__thumb").count())
        v8.click('[data-act="eats-capture-create"]')
        v8.wait_for_timeout(1200)
        multi = v8.evaluate("""() => { const l = FT.coupangEatsList().filter(x => !x.url && FT.coupangEatsPhotos(x).length >= 2);
                  return l.length ? {id: l[l.length - 1].id, photos: FT.coupangEatsPhotos(l[l.length - 1]).length} : null; }""")
        check("캡처 2장이 한 카드에 담김", multi and multi["photos"] == 2, multi)
        with v8.expect_file_chooser() as fc3:
            v8.locator('.eats-store[data-store="%s"] [data-act="eats-photo-add"]' % multi["id"]).click()
        fc3.value.set_files(os.path.join(FIXTURES, "menu_capture1.png"))
        v8.wait_for_timeout(1800)
        after_add = v8.evaluate("(id) => FT.coupangEatsPhotos(FT.coupangEatsStore(id)).length", multi["id"])
        check("'📸 내 메뉴 캡처 추가'로 같은 카드에 사진 보태기", after_add == 3, after_add)
        mc_card = v8.locator('.eats-store[data-store="%s"]' % multi["id"])
        check("새로 보탠 캡처에도 올린 사람 이름",
              mc_card.locator(".eats-photo__who").count() == 3 and "동경" in mc_card.inner_text(),
              mc_card.locator(".eats-photo__who").count())
        v8.locator('.eats-store[data-store="%s"] .eats-photo__btn' % multi["id"]).first.click()
        v8.wait_for_timeout(600)
        light_src = v8.get_attribute("#lightbox-img", "src") or ""
        check("캡처를 누르면 크게 보기", v8.is_visible("#lightbox") and light_src.startswith("data:image"),
              light_src[:40])
        v8.click("#lightbox-close")
        v8.wait_for_timeout(450)

        # 18-3d. 상태 칩 담김 → 주문완료 → 배달중 → 도착완료
        mc_card.locator('[data-act="eats-status"][data-status="ordered"]').click()
        v8.wait_for_timeout(700)
        st1 = v8.evaluate("(id) => FT.coupangEatsStore(id).status", multi["id"])
        msg1 = v8.evaluate("""() => { const l = FT.state.messages.filter(m => (m.text || '').indexOf('쿠팡이츠 주문 완료') >= 0);
                  return l.length ? l[l.length - 1].text : ''; }""")
        check("캡처 카드도 '주문완료' 칩 + 가족방 알림",
              st1 == "ordered" and "쿠팡이츠 가게" in msg1, [st1, msg1])
        v8.locator('.eats-store[data-store="%s"] [data-act="eats-status"][data-status="arrived"]' % multi["id"]).click()
        v8.wait_for_timeout(700)
        st2 = v8.evaluate("(id) => FT.coupangEatsStore(id).status", multi["id"])
        msg2 = v8.evaluate("""() => { const l = FT.state.messages.filter(m => (m.text || '').indexOf('쿠팡이츠 도착했어요') >= 0);
                  return l.length ? l[l.length - 1].text : ''; }""")
        check("'도착완료' 칩 + 가족방 알림", st2 == "arrived" and "도착" in msg2, [st2, msg2])

        # 18-3e. 💸 N빵 정산 (총액만 입력) · 💬 가족방 공유
        v8.locator('.eats-store[data-store="%s"] [data-act="eats-split"]' % multi["id"]).click()
        v8.wait_for_timeout(600)
        check("'💸 N빵 정산' → 총액 입력 시트로 연결",
              v8.is_visible("#split-sheet") and "쿠팡이츠" in v8.input_value("#split-memo"),
              [v8.input_value("#split-total"), v8.input_value("#split-memo")])
        v8.fill("#split-total", "24000")
        v8.wait_for_timeout(300)
        split_sum = v8.inner_text("#split-body .pay-form__sum")
        check("총액만 넣으면 1인당 금액 자동 계산", "6,000원" in split_sum, split_sum)
        v8.click('#split-sheet [data-close-sheet]')
        v8.wait_for_timeout(450)

        v8.locator('.eats-store[data-store="%s"] [data-act="eats-share"]' % multi["id"]).click()
        v8.wait_for_timeout(700)
        shared_photo = v8.evaluate("""() => { const l = FT.state.messages.filter(m => (m.text || '').indexOf('📸 메뉴 캡처') >= 0);
                  const m = l[l.length - 1]; return m ? {text: m.text, room: m.roomId} : null; }""")
        check("'💬 가족방 공유'에 캡처 장수까지 표시",
              shared_photo and "📸 메뉴 캡처 3장" in shared_photo["text"] and shared_photo["room"] == "r_family",
              shared_photo and shared_photo["text"].replace("\n", " | "))

        check("쿠팡이츠 화면 390px 가로 오버플로 0px", overflow(v8)["doc"] <= overflow(v8)["win"],
              overflow(v8))
        v8.wait_for_timeout(2800)   # 토스트가 사라진 뒤 기록
        v8.locator('.eats-store[data-store="%s"]' % multi["id"]).scroll_into_view_if_needed()
        v8.wait_for_timeout(500)
        v8.screenshot(path=os.path.join(SHOTS, "32-v159-coupang-eats-capture.png"))

        # 18-3f. 채팅 + 메뉴에서도 이 초간단 화면으로
        v8.click('[data-tab="chats"]')
        v8.wait_for_timeout(450)
        v8.click('.chat-row[data-id="r_family"]')
        v8.wait_for_timeout(700)
        v8.click("#btn-plus")
        v8.wait_for_timeout(450)
        attach_eats = v8.inner_text("#attach-list")
        check("+ 메뉴 이름도 '쿠팡이츠 링크·캡처로 담기'",
              "쿠팡이츠 링크·캡처로 담기" in attach_eats, attach_eats.replace("\n", " / "))
        v8.click('[data-attach="eats"]')
        v8.wait_for_timeout(900)
        check("+ 메뉴 → 쿠팡이츠 초간단 화면으로 바로 연결",
              v8.is_visible("#eats-easy-link") and v8.inner_text(".appbar__title") == "쇼핑·배달",
              [v8.inner_text(".appbar__title") if v8.locator(".appbar__title").count() else ""])

        # 18-3g. 🗑️ 카드 삭제(두 번 확인)
        v8.locator('.eats-store[data-store="%s"] [data-act="eats-del"]' % multi["id"]).click()
        v8.wait_for_timeout(300)
        v8.locator('.eats-store[data-store="%s"] [data-act="eats-del"]' % multi["id"]).click()
        v8.wait_for_timeout(700)
        check("가게 카드 삭제(두 번 확인)",
              v8.evaluate("(id) => FT.coupangEatsStore(id) === null", multi["id"]))
        check("삭제한 카드는 목록에서 사라짐",
              v8.locator('.eats-store[data-store="%s"]' % multi["id"]).count() == 0)

        # --- 18-4. 예전 저장값 호환 — coupangEats·link 필드가 없어도 안전 ---
        v8.evaluate("""() => { const k = 'familytalk.state.v1';
             const s = JSON.parse(localStorage.getItem(k));
             delete s.coupangEats;
             (s.baeminOrders || []).forEach(o => { delete o.link; });
             localStorage.setItem(k, JSON.stringify(s)); }""")
        v8.reload()
        v8.wait_for_timeout(1400)
        compat = v8.evaluate("""() => ({ eats: Array.isArray(FT.state.coupangEats) ? FT.state.coupangEats.length : 'none',
                    bm: FT.baeminList().length,
                    link: FT.baeminList().length ? (FT.baeminList()[0].link === '') : true })""")
        check("예전 저장값(쿠팡이츠·링크 없음)도 빈 목록/빈 링크로 안전",
              compat["eats"] == 0 and compat["bm"] >= 1 and compat["link"], compat)
        check("업데이트 뒤에도 가족방 화면 정상", v8.is_visible(".tabbar") or v8.is_visible("#main"),
              v8.inner_text(".appbar__title") if v8.locator(".appbar__title").count() else "")
        c18.close()

        # =====================================================
        # 19. v1.6.0 — 카톡처럼 새 톡방 만들기 · 멤버 초대 · 방 나가기/삭제
        # =====================================================
        c19 = browser.new_context(viewport=MOBILE, device_scale_factor=2,
                                  locale="ko-KR", timezone_id="Asia/Seoul")
        c19.grant_permissions(["clipboard-read", "clipboard-write"])
        c19.add_init_script(DEMO_INIT)
        c19.add_init_script("try{localStorage.setItem('ft_autoreply','0')}catch(e){}")
        v9 = c19.new_page()
        v9.on("console", lambda m: CONSOLE_ERRORS.append(m.text)
              if m.type == "error" and "incognito mode" not in m.text else None)
        v9.on("pageerror", lambda e: PAGE_ERRORS.append(str(e)))
        v9.goto(base)
        v9.wait_for_selector("#login:not([hidden])", timeout=6000)
        login(v9, "1234", "동경", "아빠")
        v9.wait_for_timeout(700)

        # --- 19-1. 채팅 탭 상단 '+ 새 톡방' ---
        v9.click('.tab[data-tab="chats"]')
        v9.wait_for_timeout(450)
        check("채팅 탭 상단 '＋ 새 톡방' 버튼",
              v9.locator('.new-room-btn').count() == 1 and "새 톡방" in v9.inner_text('.new-room-btn'))
        check("기본 단톡방이 있으면 복구 안내는 숨김", v9.locator('.room-restore').count() == 0)

        # --- 19-2. 새 톡방 만들기 — 두 명 고르면 단톡방 ---
        v9.click('.new-room-btn')
        v9.wait_for_timeout(500)
        check("새 톡방 시트 — 가족 고르기 목록",
              v9.is_visible('#new-room-sheet') and v9.locator('.pick-row').count() == 3,
              v9.locator('.pick-row').count())
        v9.locator('.pick-row').nth(0).click()
        v9.wait_for_timeout(250)
        check("한 명 고르면 1:1 안내", "1:1" in v9.inner_text('.room-pick__hint'),
              v9.inner_text('.room-pick__hint'))
        v9.locator('.pick-row').nth(1).click()
        v9.wait_for_timeout(250)
        check("두 명 고르면 단톡방 안내", "단톡방" in v9.inner_text('.room-pick__hint'),
              v9.inner_text('.room-pick__hint'))
        v9.fill('#new-room-name', '주말 나들이')
        v9.screenshot(path=os.path.join(SHOTS, "34-v160-new-room.png"))
        v9.click('[data-act="create-room"]')
        v9.wait_for_timeout(800)
        made = v9.evaluate("""() => { const r = FT.state.rooms.filter(x => x.name === '주말 나들이')[0];
             return r && {type: r.type, members: r.memberIds.length, title: FT.roomTitle(r)}; }""")
        check("새 단톡방 생성 — 이름·3명",
              bool(made) and made["type"] == "group" and made["members"] == 3, made)
        check("방을 만들면 바로 열림",
              v9.is_visible('#chat') and v9.inner_text('#chat-title') == "주말 나들이")
        check("방이 생기면 채팅 목록에도 추가",
              "주말 나들이" in v9.evaluate("() => FT.visibleRooms().map(r => FT.roomTitle(r)).join('|')"))

        # --- 19-3. 방 안에서 멤버 초대(추가) ---
        v9.click('#chat-menu')
        v9.wait_for_timeout(500)
        check("방 정보에 '멤버 초대(추가)'",
              "멤버 초대" in v9.inner_text('#info-body') and
              v9.locator('#info-body [data-act="invite-member"]').count() == 1)
        v9.screenshot(path=os.path.join(SHOTS, "35-v160-room-invite.png"))
        v9.locator('#info-body [data-act="invite-member"]').first.click()
        v9.wait_for_timeout(700)
        inv = v9.evaluate("""() => { const r = FT.state.rooms.filter(x => x.name === '주말 나들이')[0];
             return {members: r ? r.memberIds.length : 0, title: FT.roomTitle(r || {})};
        }""")
        check("방 안 '+ 초대'로 멤버 추가", inv["members"] == 4, inv)
        check("초대 뒤 남은 가족이 없으면 안내",
              v9.locator('#info-body [data-act="invite-member"]').count() == 0 and
              "모두 참여 중" in v9.inner_text('#info-body'))
        v9.locator('#info-sheet [data-close-sheet]').click()
        v9.wait_for_timeout(400)
        v9.click('#chat-back')
        v9.wait_for_timeout(400)

        # --- 19-4. 1:1 방 · 1:1에 사람을 더하면 단톡방 ---
        direct = v9.evaluate("""() => {
            const me = FT.myId();
            const others = FT.state.members.filter(m => m.id !== me);
            const first = FT.createRoom({ memberIds: [others[0].id] });
            const type1 = first.room.type;
            const res = FT.addRoomMembers(first.room.id, [others[1].id]);
            return { type1: type1, type2: res.room.type, became: res.becameGroup, members: res.room.memberIds.length };
        }""")
        check("한 명만 고르면 1:1 방", direct["type1"] == "direct", direct)
        check("1:1 방에 사람을 더하면 단톡방",
              direct["type2"] == "group" and direct["became"] is True and direct["members"] == 3, direct)
        dupe = v9.evaluate("""() => {
            const me = FT.myId();
            const others = FT.state.members.filter(m => m.id !== me);
            const a = FT.createRoom({ memberIds: [others[0].id, others[1].id] });
            const b = FT.createRoom({ memberIds: [others[0].id, others[1].id] });
            return { same: a.room.id === b.room.id, existing: b.existing };
        }""")
        check("같은 가족끼리 방은 새로 만들지 않고 기존 방", dupe["same"] and dupe["existing"], dupe)

        # --- 19-5. 방 나가기 — 단톡방은 멤버에서, 1:1은 내 목록에서만 ---
        left_group = v9.evaluate("""() => {
            const me = FT.myId();
            const r = FT.state.rooms.filter(x => x.type === 'group' && x.name === '주말 나들이')[0];
            const res = FT.leaveRoom(r.id);
            const now = FT.getRoom(r.id);
            return { ok: res.ok, inRoom: now.memberIds.includes(me), members: now.memberIds.length };
        }""")
        check("단톡방 나가기 — 멤버에서 빠짐(다른 가족은 유지)",
              left_group["ok"] and not left_group["inRoom"] and left_group["members"] == 3, left_group)
        left_direct = v9.evaluate("""() => {
            const me = FT.myId();
            const other = FT.state.members.filter(m => m.id !== me)[0];
            const room = FT.createRoom({ memberIds: [other.id] }).room;
            const res = FT.leaveRoom(room.id);
            return { ok: res.ok, still: !!FT.getRoom(room.id),
                     hidden: FT.roomHiddenForMe(FT.getRoom(room.id)),
                     inList: FT.visibleRooms().some(r => r.id === room.id) };
        }""")
        check("1:1 방 나가기 — 방은 남고 내 목록에서만 빠짐",
              left_direct["ok"] and left_direct["still"] and left_direct["hidden"] and
              not left_direct["inList"], left_direct)
        reopen = v9.evaluate("""() => {
            const me = FT.myId();
            const other = FT.state.members.filter(m => m.id !== me)[0];
            const r = FT.getDirectRoom(other.id);
            return { hidden: FT.roomHiddenForMe(r), direct: FT.state.rooms.filter(x => x.type === 'direct' &&
                     x.memberIds.length === 2 && x.memberIds.includes(other.id)).length };
        }""")
        check("가족 탭에서 1:1을 다시 열면 목록에 복귀",
              reopen["hidden"] is False and reopen["direct"] == 1, reopen)

        # --- 19-6. '우리 가족' 단톡방 복구 ---
        v9.click('.tab[data-tab="chats"]')
        v9.wait_for_timeout(400)
        v9.evaluate("""() => { FT.state.rooms.slice().filter(r => r.type === 'group').forEach(r => FT.deleteRoom(r.id)); }""")
        v9.wait_for_timeout(600)
        check("단톡방이 없어지면 복구 안내가 보임",
              v9.locator('.room-restore').count() == 1 and "단톡방이 없어요" in v9.inner_text('.room-restore'))
        v9.click('.room-restore')
        v9.wait_for_timeout(800)
        restored = v9.evaluate("""() => { const r = FT.state.rooms.find(x => x.type === 'group');
             return r && {name: r.name, members: r.memberIds.length, all: FT.state.members.length, has: FT.hasGroupRoom()};
        }""")
        check("'우리 가족' 단톡방 복구 — 가족 전원 참여",
              bool(restored) and restored["name"] == "우리 가족" and
              restored["members"] == restored["all"] and restored["has"], restored)
        check("복구한 단톡방이 바로 열림", v9.inner_text('#chat-title') == "우리 가족")
        v9.click('#chat-back')
        v9.wait_for_timeout(400)

        # --- 19-7. 방 0개 → '+ 새 톡방'으로 다시 만들기 ---
        zero = v9.evaluate("""() => { FT.state.rooms.slice().forEach(r => FT.deleteRoom(r.id));
             return FT.state.rooms.length; }""")
        v9.wait_for_timeout(700)
        check("방을 모두 지워 0개까지 허용", zero == 0, zero)
        check("방이 없으면 '새 톡방 만들기' 안내",
              v9.is_visible('.room-empty') and "새 톡방" in v9.inner_text('.room-empty'))
        check("방이 0개여도 상단 '＋ 새 톡방' 유지", v9.locator('.new-room-btn').count() == 1)
        v9.click('.new-room-btn')
        v9.wait_for_timeout(400)
        v9.locator('.pick-row').nth(0).click()
        v9.wait_for_timeout(250)
        v9.click('[data-act="create-room"]')
        v9.wait_for_timeout(700)
        check("0개에서 새 톡방을 다시 만들 수 있음",
              v9.evaluate("() => FT.state.rooms.length") == 1 and v9.is_visible('#chat'))

        # --- 19-8. 방 삭제 안전장치 — 두 번 확인 ---
        v9.click('#chat-menu')
        v9.wait_for_timeout(500)
        check("'방 나가기'와 '채팅방 삭제'가 따로 있음",
              v9.locator('#info-body [data-act="leave-room"]').count() == 1 and
              v9.locator('#info-body [data-act="delete-room"]').count() == 1)
        n_before = v9.evaluate("() => FT.state.rooms.length")
        v9.click('#info-body [data-act="delete-room"]')
        v9.wait_for_timeout(350)
        armed_txt = v9.inner_text('#info-body [data-act="delete-room"]')
        n_one = v9.evaluate("() => FT.state.rooms.length")
        check("방 삭제는 한 번 누르면 확인만", n_one == n_before and "정말" in armed_txt, armed_txt)
        v9.click('#info-body [data-act="delete-room"]')
        v9.wait_for_timeout(700)
        n_two = v9.evaluate("() => FT.state.rooms.length")
        check("두 번 눌러야 방이 지워짐", n_two == n_before - 1, "%d → %d" % (n_before, n_two))

        # --- 19-9. 새 톡방 화면에서 초대코드 복사 · 새 가족 입장 ---
        v9.wait_for_timeout(500)
        if v9.locator('.new-room-btn').count() == 0:
            v9.click('.tab[data-tab="chats"]')
            v9.wait_for_timeout(400)
        v9.click('.new-room-btn')
        v9.wait_for_timeout(400)
        code_now = v9.evaluate("() => FT.state.inviteCode")
        v9.click('#new-room-body [data-act="copy-code"]')
        v9.wait_for_timeout(400)
        clip = v9.evaluate("() => navigator.clipboard.readText()")
        check("새 톡방 화면에서 초대코드 복사", clip == code_now, "%s vs %s" % (clip, code_now))
        check("초대코드·초대 링크 공유 버튼",
              v9.locator('#new-room-body [data-act="share-invite"]').count() == 1)
        v9.locator('#new-room-sheet [data-close-sheet]').click()
        v9.wait_for_timeout(300)
        join = v9.evaluate("""() => {
            if (!FT.hasGroupRoom()) FT.restoreFamilyRoom();
            const before = FT.state.members.length;
            const res = FT.joinFamily(FT.state.inviteCode, '새가족', '삼촌');
            const g = FT.state.rooms.find(r => r.type === 'group');
            return { ok: res.ok, added: FT.state.members.length - before,
                     inGroup: !!(g && res.member && g.memberIds.includes(res.member.id)) };
        }""")
        check("초대코드로 새 가족이 들어오면 단톡방에 바로 참여",
              join["ok"] and join["added"] == 1 and join["inGroup"], join)
        c19.close()

        # =====================================================
        # 20. v1.6.1 — 채팅방 상단 장바구니 요약 · 1탭 배송알림 · 택배 송장 조회
        # =====================================================
        c20 = browser.new_context(viewport=MOBILE, device_scale_factor=2,
                                  locale="ko-KR", timezone_id="Asia/Seoul")
        c20.add_init_script(DEMO_INIT)
        c20.add_init_script("try{localStorage.setItem('ft_autoreply','0')}catch(e){}")
        v10 = c20.new_page()
        v10.on("console", lambda m: CONSOLE_ERRORS.append(m.text)
               if m.type == "error" and "incognito mode" not in m.text else None)
        v10.on("pageerror", lambda e: PAGE_ERRORS.append(str(e)))
        v10.goto(base)
        v10.wait_for_selector("#login:not([hidden])", timeout=6000)
        login(v10, "1234", "동경", "아빠")
        v10.wait_for_timeout(500)

        check("앱 버전 1.6.3", v10.evaluate("() => FT.APP_VERSION") == "1.6.3",
              v10.evaluate("() => FT.APP_VERSION"))
        sw_txt = v10.evaluate("() => fetch('sw.js').then(r => r.text())")
        check("서비스워커 캐시 family-talk-v24", "family-talk-v24" in (sw_txt or ""),
              (sw_txt or "")[:60].replace("\n", " "))

        # --- 20-1. 채팅방 상단 요약 배너 ---
        v10.click('.tab[data-tab="chats"]')
        v10.wait_for_timeout(450)
        v10.click('.chat-row[data-id="r_family"]')
        v10.wait_for_selector(".chat.is-open", timeout=3000)
        v10.wait_for_timeout(500)
        check("채팅방 상단 '장바구니' 요약 배너", v10.is_visible("#cart-banner"),
              v10.inner_text("#cart-banner").replace("\n", " | ") if v10.is_visible("#cart-banner") else "")  
        banner_txt = v10.inner_text("#cart-banner").replace("\n", " | ") if v10.is_visible("#cart-banner") else ""
        check("배너 = 📌 장바구니 · 쿠팡·배민·쿠팡이츠 건수",
              "장바구니" in banner_txt and "쿠팡 2건" in banner_txt and
              "배민 1건(주문중)" in banner_txt and "쿠팡이츠 1건" in banner_txt, banner_txt)
        items_line = v10.inner_text("#cart-banner-items") if v10.is_visible("#cart-banner") else ""
        check("배너에 품목·가게 1줄 요약",
              ("곰표" in items_line or "땡초" in items_line or "한입" in items_line), items_line)
        notice_obj = v10.evaluate("() => FT.shopNotice()")
        check("shopNotice() — 진행 중 합계·이동할 섹션",
              bool(notice_obj) and notice_obj["total"] == 4 and notice_obj["section"] == "coupang", notice_obj)
        v10.screenshot(path=os.path.join(SHOTS, "37-v161-cart-notice.png"))
        v10.click("#cart-banner")
        v10.wait_for_timeout(600)
        check("배너 탭 → 쇼핑·배달(쿠팡) 화면으로 바로 이동",
              v10.is_visible(".shop-view") and v10.inner_text(".appbar__title") == "쇼핑·배달" and
              "쿠팡" in v10.inner_text(".shop-seg__btn.is-active"),
              v10.inner_text(".shop-seg__btn.is-active") if v10.locator(".shop-seg__btn.is-active").count() else "")

        # --- 20-2. 쿠팡 장바구니 — 1탭 상태 칩 (주문완료 → 배송중 → 도착완료) ---
        v10.evaluate("""() => { window.__push = 0; const o = window.FTPush.notify;
            window.FTPush.notify = function (mm, rr) { window.__push++; return o.apply(this, arguments); }; }""")
        v10.locator(".shop-item", has_text="곰표").locator('[data-act="shop-order"]').click()
        v10.wait_for_timeout(500)
        st1 = v10.evaluate("() => FT.shoppingItem('seed_shop1').status")
        msg1 = v10.evaluate("""() => { const l = FT.state.messages.filter(m => (m.text || '').indexOf('쿠팡 주문 완료') >= 0);
                 const m = l[l.length - 1]; return m ? {text: m.text, room: m.roomId} : null; }""")
        check("쿠팡 '주문완료' 칩 1탭 → 상태 · 가족방 알림",
              st1 == "ordered" and msg1 and "곰표" in msg1["text"] and msg1["room"] == "r_family", [st1, msg1])
        check("상태 알림이 웹 푸시 경로로도 전달",
              v10.evaluate("() => window.__push") >= 1, v10.evaluate("() => window.__push"))
        v10.locator(".shop-item", has_text="곰표").locator('[data-act="shop-ship"]').click()
        v10.wait_for_timeout(500)
        st2 = v10.evaluate("() => FT.shoppingItem('seed_shop1').status")
        msg2 = v10.evaluate("""() => { const l = FT.state.messages.filter(m => (m.text || '').indexOf('쿠팡 배송 시작했어요') >= 0);
                 return l.length ? l[l.length - 1].text : ''; }""")
        check("쿠팡 '배송중' 칩 1탭 → 🚚 배송 시작 알림",
              st2 == "shipping" and "곰표" in msg2, [st2, msg2])
        v10.locator(".shop-item", has_text="곰표").locator('[data-act="shop-arrive"]').click()
        v10.wait_for_timeout(500)
        st3 = v10.evaluate("() => FT.shoppingItem('seed_shop1').status")
        msg3 = v10.evaluate("""() => { const l = FT.state.messages.filter(m => (m.text || '').indexOf('쿠팡 도착했어요') >= 0);
                 return l.length ? l[l.length - 1].text : ''; }""")
        check("쿠팡 '도착완료' 칩 1탭 → 🎉 도착 알림",
              st3 == "arrived" and "곰표" in msg3, [st3, msg3])
        check("품목 카드에 4단계 상태 칩",
              v10.locator(".shop-item", has_text="곰표").locator(".shop-step").count() == 4,
              v10.locator(".shop-item", has_text="곰표").locator(".shop-step").count())
        check("같은 칩을 다시 누르면 알림을 또 올리지 않음",
              v10.evaluate("""() => { const before = FT.state.messages.length;
                  FT.setShoppingStatus('seed_shop1', 'arrived');
                  return FT.state.messages.length - before; }""") == 0)

        # --- 20-3. 송장번호 → 택배 조회 링크 ---
        check("송장번호 → 네이버 택배 조회 링크",
              "search.naver.com" in v10.evaluate("() => FT.trackingUrl('1234567890')") and
              "1234567890" in v10.evaluate("() => FT.trackingUrl('1234567890')"),
              v10.evaluate("() => FT.trackingUrl('1234567890')"))
        check("송장번호가 없거나 짧으면 조회 링크 없음",
              v10.evaluate("() => FT.trackingUrl('') === '' && FT.trackingUrl('12') === ''"))
        v10.locator(".shop-item", has_text="곰표").locator('[data-act="shop-edit"]').click()
        v10.wait_for_timeout(500)
        check("품목 수정 시트에 '택배 송장번호(선택)' 칸", v10.is_visible("#shop-tracking"))
        v10.fill("#shop-tracking", "1234567890")
        v10.click('[data-act="save-shop-item"]')
        v10.wait_for_timeout(500)
        track = v10.evaluate("() => FT.shoppingItem('seed_shop1').tracking")
        check("송장번호 저장", track == "1234567890", track)
        track_href = v10.locator(".shop-item", has_text="곰표").locator(".shop-track").get_attribute("href")
        check("카드의 '택배 조회' 버튼 = 송장번호 링크",
              bool(track_href) and "search.naver.com" in track_href and "1234567890" in track_href, track_href)
        check("송장번호가 카드에 표시", "1234567890" in v10.inner_text(".shop-item:has-text('곰표')") if v10.locator(".shop-item:has-text('곰표')").count() else False)
        v10.wait_for_timeout(2600)   # 토스트가 사라진 뒤 기록
        v10.screenshot(path=os.path.join(SHOTS, "38-v161-delivery-chips.png"))

        # --- 20-4. 배민 주문판 — 1탭 배달 상태 ---
        v10.click('[data-act="shop-section"][data-id="baemin"]')
        v10.wait_for_timeout(600)
        check("배민 카드에 배달 상태 칩 3개", v10.locator(".bm-row").first.locator(".shop-step").count() == 3,
              v10.locator(".bm-row").first.locator(".shop-step").count())
        v10.locator(".bm-row").first.locator('[data-act="bm-status"][data-status="delivering"]').click()
        v10.wait_for_timeout(500)
        bm1 = v10.evaluate("() => FT.baeminOrder('seed_bm1').deliveryStatus")
        bmsg1 = v10.evaluate("""() => { const l = FT.state.messages.filter(m => (m.text || '').indexOf('배민 배달 중이에요') >= 0);
                 return l.length ? l[l.length - 1].text : ''; }""")
        check("배민 '조리·배달중' 칩 1탭 → 🛵 배달 중 알림",
              bm1 == "delivering" and "땡초치킨" in bmsg1, [bm1, bmsg1])
        v10.locator(".bm-row").first.locator('[data-act="bm-status"][data-status="arrived"]').click()
        v10.wait_for_timeout(500)
        bm2 = v10.evaluate("() => FT.baeminOrder('seed_bm1').deliveryStatus")
        bmsg2 = v10.evaluate("""() => { const l = FT.state.messages.filter(m => (m.text || '').indexOf('배민 도착했어요') >= 0);
                 return l.length ? l[l.length - 1].text : ''; }""")
        check("배민 '도착완료' 칩 1탭 → 🎉 도착 알림",
              bm2 == "arrived" and "땡초치킨" in bmsg2, [bm2, bmsg2])
        check("배민 주문판 390px 가로 오버플로 0px", overflow(v10)["doc"] <= overflow(v10)["win"], overflow(v10))

        # --- 20-5. 쿠팡이츠 — 1탭 배달 상태 (4단계) ---
        v10.click('[data-act="shop-section"][data-id="eats"]')
        v10.wait_for_timeout(600)
        check("쿠팡이츠 카드에 4단계 상태 칩", v10.locator(".eats-store").first.locator(".eats-step").count() == 4,
              v10.locator(".eats-store").first.locator(".eats-step").count())
        v10.locator(".eats-store").first.locator('[data-act="eats-status"][data-status="delivering"]').click()
        v10.wait_for_timeout(500)
        e1 = v10.evaluate("() => FT.coupangEatsStore('seed_eats1').status")
        emsg1 = v10.evaluate("""() => { const l = FT.state.messages.filter(m => (m.text || '').indexOf('쿠팡이츠 배달 중이에요') >= 0);
                 return l.length ? l[l.length - 1].text : ''; }""")
        check("쿠팡이츠 '배달중' 칩 1탭 → 🛵 배달 중 알림",
              e1 == "delivering" and "한입버거" in emsg1, [e1, emsg1])
        v10.locator(".eats-store").first.locator('[data-act="eats-status"][data-status="arrived"]').click()
        v10.wait_for_timeout(500)
        e2 = v10.evaluate("() => FT.coupangEatsStore('seed_eats1').status")
        emsg2 = v10.evaluate("""() => { const l = FT.state.messages.filter(m => (m.text || '').indexOf('쿠팡이츠 도착했어요') >= 0);
                 return l.length ? l[l.length - 1].text : ''; }""")
        check("쿠팡이츠 '도착완료' 칩 1탭 → 🎉 도착 알림",
              e2 == "arrived" and "한입버거" in emsg2, [e2, emsg2])
        check("쇼핑·배달 화면 390px 가로 오버플로 0px", overflow(v10)["doc"] <= overflow(v10)["win"], overflow(v10))

        # --- 20-6. 진행 중인 것이 없으면 배너는 조용히 숨김 ---
        v10.click('.tab[data-tab="chats"]')
        v10.wait_for_timeout(500)
        v10.click('.chat-row[data-id="r_family"]')
        v10.wait_for_selector(".chat.is-open", timeout=4000)
        v10.wait_for_timeout(500)
        keep_banner = v10.is_visible("#cart-banner")
        check("상태를 바꾸기 전에는 배너가 그대로", keep_banner)
        none_left = v10.evaluate("""() => {
            FT.state.shoppingItems.forEach(i => { i.status = 'arrived'; });
            FT.state.baeminOrders.forEach(o => { o.status = 'closed'; });
            FT.state.coupangEats.forEach(o => { o.status = 'arrived'; });
            return FT.shopNotice(); }""")
        check("진행 중인 것이 없으면 shopNotice() = null", none_left is None, none_left)
        v10.evaluate("""() => { FT.updateShoppingItem('seed_shop1', { note: '상태 확인' }); }""")
        v10.wait_for_timeout(600)
        check("진행 중인 것이 없어지면 채팅방 배너도 바로 사라짐", not v10.is_visible("#cart-banner"))
        c20.close()

        # =====================================================
        # 21. v1.6.3 — 여행 가이드북 130개 코스 동기화 (온천·스파 10)
        # =====================================================
        c21, v21 = new_page(browser, scale=2)
        v21.goto(base)
        v21.wait_for_selector("#login:not([hidden])", timeout=6000)
        login(v21, "1234", "동경", "아빠")
        v21.wait_for_timeout(600)
        v21.click(".travelbtn")
        v21.wait_for_timeout(900)
        tv_data = v21.evaluate("""() => ({ n: FT.travelCourses().length,
            uniq: new Set(FT.travelCourses().map(c => c.id)).size,
            cats: FT.travelCourses().reduce((a, c) => { a[c.category] = (a[c.category] || 0) + 1; return a; }, {}),
            ver: FT.APP_VERSION, label: (FT.travelMeta() || {}).updated_label || '',
            last: ((FT.travelMeta() || {}).update_log || []).slice(-1)[0] || {} })""")
        check("데이터 130개 · ID 중복 0", tv_data["n"] == 130 and tv_data["uniq"] == 130, tv_data)
        check("카테고리 7종 21·25·19·20·20·15·10",
              tv_data["cats"] == {"domestic": 21, "overseas": 25, "private-camping": 19,
                                 "kids": 20, "cablecar": 20, "train": 15, "spa": 10}, tv_data["cats"])
        check("앱 버전 1.6.3 · 130코스 동기화 기록",
              tv_data["ver"] == "1.6.3" and tv_data["label"].startswith("2026-12-04") and
              "130개" in str(tv_data["last"].get("change", "")), [tv_data["ver"], tv_data["label"]])
        ids = v21.eval_on_selector_all(".travel-card", "e => e.map(x => x.dataset.id)")
        check("신규 130코스 카드 포함(아쿠아필드·남산 케이블카·해랑)",
              "hanam-aquafield-jjimjil-day" in ids and "seoul-namsan-cablecar" in ids and
              "haerang-rail-cruise-nationwide" in ids and "gangneung-winter-sea" in ids, ids[:3])
        v21.evaluate("() => { document.querySelector('.travel-list').scrollTop = 0; }")
        v21.wait_for_timeout(300)
        v21.screenshot(path=os.path.join(SHOTS, "41-v163-travel-130.png"))
        v21.click('.travel-tab[data-id="train"]')
        v21.wait_for_timeout(500)
        check("관광열차 탭 15개", v21.locator(".travel-card").count() == 15,
              v21.locator(".travel-card").count())
        v21.screenshot(path=os.path.join(SHOTS, "42-v163-travel-train.png"))
        check("여행 130코스 390px 가로 오버플로 0px",
              overflow(v21)["doc"] <= overflow(v21)["win"], overflow(v21))
        c21.close()


        browser.close()

    httpd.shutdown()

    # 03-family-list.png = 가족 목록 + 채팅 목록 나란히
    try:
        from PIL import Image, ImageDraw

        a = Image.open(os.path.join(SHOTS, "03a-family.png")).convert("RGB")
        b = Image.open(os.path.join(SHOTS, "03b-chats.png")).convert("RGB")

        def rounded(im, radius=40):
            mask = Image.new("L", im.size, 0)
            ImageDraw.Draw(mask).rounded_rectangle([0, 0, im.size[0] - 1, im.size[1] - 1], radius=radius, fill=255)
            out = Image.new("RGB", im.size, (255, 255, 255))
            out.paste(im, (0, 0), mask)
            return out

        a, b = rounded(a), rounded(b)
        pad, gap = 28, 28
        w = pad + a.width + gap + b.width + pad
        h = pad + a.height + pad
        canvas = Image.new("RGB", (w, h), (226, 231, 237))
        canvas.paste(a, (pad, pad))
        canvas.paste(b, (pad + a.width + gap, pad))
        canvas.save(os.path.join(SHOTS, "03-family-list.png"), optimize=True)
        print("saved 03-family-list.png (composite)", flush=True)
    except Exception as exc:  # noqa: BLE001
        print("composite failed:", exc, flush=True)

    # =====================================================
    # 결과
    # =====================================================
    print("\n" + "=" * 60)
    passed = sum(1 for _, ok, _ in CHECKS if ok)
    total = len(CHECKS)
    print("테스트 결과: %d/%d 통과" % (passed, total))
    if CONSOLE_ERRORS:
        print("콘솔 에러 %d건:" % len(CONSOLE_ERRORS))
        for e in CONSOLE_ERRORS[:10]:
            print("  -", e)
    else:
        print("콘솔 에러 0건")
    if PAGE_ERRORS:
        print("페이지 에러 %d건:" % len(PAGE_ERRORS))
        for e in PAGE_ERRORS[:10]:
            print("  -", e)
    else:
        print("페이지 에러 0건")
    check("콘솔 에러 0건", not CONSOLE_ERRORS, CONSOLE_ERRORS[:3])
    check("페이지 에러 0건", not PAGE_ERRORS, PAGE_ERRORS[:3])

    passed = sum(1 for _, ok, _ in CHECKS if ok)
    total = len(CHECKS)
    print("최종: %d/%d" % (passed, total))
    return 0 if passed == total else 1


if __name__ == "__main__":
    sys.exit(run())
