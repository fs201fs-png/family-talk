/* =========================================================
   가족톡 UI
   ========================================================= */
(function () {
  'use strict';

  const $ = function (sel, root) { return (root || document).querySelector(sel); };
  const $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  const ICON = {
    gear: '<svg viewBox="0 0 24 24" class="ico"><circle cx="12" cy="12" r="3.1"/><path d="M19.4 14.4a1.7 1.7 0 0 0 .34 1.88l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 8.9 19.3a1.7 1.7 0 0 0-1.88.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.88 1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.7 8.9a1.7 1.7 0 0 0-.34-1.88l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.88.34H9.1a1.7 1.7 0 0 0 1.03-1.56V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1.03 1.56 1.7 1.7 0 0 0 1.88-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.88V9.1a1.7 1.7 0 0 0 1.56 1.03H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1.03Z"/></svg>',
    key: '<svg viewBox="0 0 24 24" class="ico"><circle cx="8" cy="15.5" r="4.5"/><path d="M11.2 12.3 20 3.5M17 6.5l2.5 2.5M14 9.5l2.2 2.2"/></svg>',
    users: '<svg viewBox="0 0 24 24" class="ico"><path d="M9 11.2a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2Zm7.2.3a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2.5 19.2v-.6A5.4 5.4 0 0 1 7.9 13.2h2.2a5.4 5.4 0 0 1 5.4 5.4v.6M16.2 13.4h.7a4.6 4.6 0 0 1 4.6 4.6v1.2"/></svg>',
    copy: '<svg viewBox="0 0 24 24" class="ico"><rect x="8.5" y="8.5" width="12" height="12" rx="2.6"/><path d="M15.5 8.5V6.1A2.6 2.6 0 0 0 12.9 3.5H6.1A2.6 2.6 0 0 0 3.5 6.1v6.8a2.6 2.6 0 0 0 2.6 2.6h2.4"/></svg>',
    reply: '<svg viewBox="0 0 24 24" class="ico"><path d="M9 7 4 12l5 5"/><path d="M4 12h9a6 6 0 0 1 6 6v1"/></svg>',
    pin: '<svg viewBox="0 0 24 24" class="ico"><path d="M6.6 4.2a1.8 1.8 0 0 1 1.8-1.8h7.2a1.8 1.8 0 0 1 1.8 1.8v17.3l-5.4-4.1-5.4 4.1V4.2Z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" class="ico"><path d="M4 6.5h16M9.5 3.8h5M6.2 6.5l.8 13a2 2 0 0 0 2 1.9h6a2 2 0 0 0 2-1.9l.8-13M10 10.5v7M14 10.5v7"/></svg>',
    image: '<svg viewBox="0 0 24 24" class="ico"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M4.5 17.5 9 13a2 2 0 0 1 2.7 0l2.1 2 1.5-1.4a2 2 0 0 1 2.7 0l2.5 2.4"/></svg>',
    chat: '<svg viewBox="0 0 24 24" class="ico"><path d="M20.5 11.6c0 4.2-3.8 7.6-8.5 7.6-1 0-2-.2-2.9-.5-1.2.9-3 1.7-4.8 1.9-.5.1-.8-.5-.5-.8.9-1 1.5-2.3 1.7-3.6A7.3 7.3 0 0 1 3.5 11.6C3.5 7.4 7.3 4 12 4s8.5 3.4 8.5 7.6Z"/></svg>',
    check: '<svg viewBox="0 0 24 24" class="ico"><path d="M5 12.5 9.5 17 19 7"/></svg>',
    logout: '<svg viewBox="0 0 24 24" class="ico"><path d="M14.5 8V5.8A2.3 2.3 0 0 0 12.2 3.5H5.8A2.3 2.3 0 0 0 3.5 5.8v12.4a2.3 2.3 0 0 0 2.3 2.3h6.4a2.3 2.3 0 0 0 2.3-2.3V16"/><path d="M10 12h10.5M17.5 8.5 21 12l-3.5 3.5"/></svg>',
    pay: '<svg viewBox="0 0 24 24" class="ico"><rect x="2.8" y="5.4" width="18.4" height="13.2" rx="3.4"/><path d="M2.8 10.1h18.4"/><path d="M7.4 14.9h3.2"/></svg>',
    link: '<svg viewBox="0 0 24 24" class="ico"><path d="M10.2 13.8a3.8 3.8 0 0 0 5.4 0l3-3a3.8 3.8 0 0 0-5.4-5.4l-1.4 1.4"/><path d="M13.8 10.2a3.8 3.8 0 0 0-5.4 0l-3 3a3.8 3.8 0 0 0 5.4 5.4l1.4-1.4"/></svg>',
    file: '<svg viewBox="0 0 24 24" class="ico"><path d="M13.5 3.5H7.2a2.7 2.7 0 0 0-2.7 2.7v11.6a2.7 2.7 0 0 0 2.7 2.7h9.6a2.7 2.7 0 0 0 2.7-2.7V9.4l-6-5.9Z"/><path d="M13.4 3.6V9.3h5.9"/></svg>',
    download: '<svg viewBox="0 0 24 24" class="ico"><path d="M12 4v10.5M7.5 10.5 12 15l4.5-4.5"/><path d="M4.5 18.5h15"/></svg>',
    back: '<svg viewBox="0 0 24 24" class="ico"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>',
    share: '<svg viewBox="0 0 24 24" class="ico"><path d="M12 15.2V3.8"/><path d="M8 7.8 12 3.8l4 4"/><path d="M5.6 13.4v5.3a1.9 1.9 0 0 0 1.9 1.9h9a1.9 1.9 0 0 0 1.9-1.9v-5.3"/></svg>'
  };

  const ROLE_OPTIONS = ['아빠', '엄마', '아들', '딸', '할머니', '할아버지'];
  const CUSTOM_ROLE = '직접 입력';
  // 가족 초대 공유에 쓰는 라이브 주소 (받는 가족이 바로 열 수 있는 주소)
  const SHARE_URL = 'https://family-talk.201fs.workers.dev/';
  const SHARE_TITLE = '우리 가족톡 초대';

  const el = {};
  let currentTab = 'family';
  let currentRoomId = null;
  let replyTargetId = null;
  let actionTargetId = null;
  let selectMode = false;         // 메시지 여러 개 선택 삭제 모드
  const selectedIds = new Set();
  let selectConfirming = false;   // 선택 바에서 한 번 더 확인 중인지
  let editMessageId = null;       // 수정 중인 메시지 id
  let payEditId = null;           // 수정 중인 페이 기록 id
  let missionEditId = null;       // 수정 중인 미션 id
  let baeminEditId = null;        // 정보를 수정 중인 배민 주문판 id
  let lightboxMsgId = null;       // 크게 보는 사진 메시지 id
  let selectedRole = '아빠';
  let openSheetEl = null;
  let pressTimer = null;
  let pressStart = null;
  let lastLongPress = 0;
  let toastTimer = null;
  let typingState = null;
  let readTimer = null;
  let unsubState = null;
  let payFilter = 'all';
  let albumFilter = 'all';
  let allowanceForm = { toId: null, amount: 0, memo: '', roomId: null };
  let missionForm = { assigneeId: null, reward: 0, title: '' };
  let splitForm = { total: 0, ids: [], memo: '' };
  let accountForm = { type: 'bank', bank: '국민은행', number: '', holder: '', url: '' };
  let linkForm = { url: '', memo: '' };
  let attachRoomId = null;
  let calCursor = (function () { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() }; })();
  let calSelected = (function () { const d = new Date(); return FT_ymd(d); })();
  let scheduleForm = { title: '', date: '', time: '', place: '', memo: '', sourceMessageId: null, roomId: null };
  let shopSection = 'coupang';
  let shopPrevTab = 'family';
  let shopForm = { id: null, name: '', qty: 1, price: 0, shipping: 'rocket', url: '', note: '', messageId: null };
  let baeminNewForm = { title: '', store: '', note: '', when: '', link: '', roomId: null };
  let baeminItemForm = { orderId: null, itemId: null, memberId: null, menu: '', option: '', qty: 1, price: 0 };
  let baeminOpenId = null;
  let eatsCapturePhotos = [];       // 등록 전에 고른 메뉴 캡처(압축된 dataURL)
  let eatsCaptureLink = '';         // 등록 입력칸에 남겨 두는 가게 링크
  let eatsCaptureTarget = null;     // 사진을 더할 가게 카드 id (없으면 새 등록)
  let eatsCaptureRoomId = null;     // 채팅방 + 메뉴로 들어왔을 때 카드를 올릴 방
  let travelCat = 'all';
  let travelQuery = '';
  let travelPeople = 'all';      // all | 2 | 3 | 4
  let travelDuration = 'all';    // all | day | 1n2d | 2n3d
  let travelMode = 'all';        // all | car | transit
  let travelPrevTab = 'family';
  let travelOpenId = null;
  let travelForm = { roomId: null, date: '', durationId: 'orig', noteTitle: '', noteMemo: '' };
  let travelDurationId = 'orig';  // 상세 시트에서 고른 기간 (orig | day | 1n2d | 2n3d | 3n4d)
  let shareIntake = null;         // 공유 시트로 받은 내용 — '어느 방으로 보낼까요?' 창에 보여 준다
  let guideTab = 'android';       // 사용 설명서 탭 (android | iphone)
  function FT_ymd(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  /* ---------------- 공통 ---------------- */
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function memberById(id) {
    return FT.state.members.find(function (m) { return m.id === id; }) || null;
  }
  function avatarHTML(m, cls) {
    if (!m) return '';
    const color = m.color || '#9AA6B2';
    return '<div class="avatar ' + (cls || '') + '" style="background:' + esc(color) + '">' +
      esc((m.name || '?').slice(0, 1)) + '</div>';
  }

  /* =========================================================
     ⌨️ 키보드가 올라와도 입력창이 가려지지 않게
     ---------------------------------------------------------
     안드로이드 크롬(PWA)은 viewport 의 interactive-widget=resizes-content 로
     화면 높이가 줄고, 아이폰 사파리는 레이아웃은 그대로 둔 채 visualViewport 만
     줄어든다. 그래서 visualViewport 높이를 CSS 변수(--ft-vvh)로 넘겨 셸 높이를
     맞추고, 키보드가 가린 높이(--ft-kb)와 밀린 거리(--ft-vvtop)도 함께 넘긴다.
     이렇게 하면 상단 채팅 헤더는 그대로 있고 하단 입력창이 키보드 바로 위에 온다.
     ========================================================= */
  let viewportOpen = false;
  let lastViewportHeight = 0;

  function applyViewportSize(height, top) {
    const root = document.documentElement;
    const h = Math.max(240, Math.round(Number(height) || 0));
    const t = Math.max(0, Math.round(Number(top) || 0));
    const winH = Math.max(window.innerHeight || 0, h + t);
    const kb = Math.max(0, winH - h - t);
    const open = kb > 90;                 // 90px 넘게 줄었으면 키보드가 올라온 것으로 본다
    // 안드로이드(interactive-widget=resizes-content)는 kb 가 0 이어도 높이가 크게 줄어든다
    const shrank = lastViewportHeight > 0 && (lastViewportHeight - h) > 80;
    lastViewportHeight = h;
    root.style.setProperty('--ft-vvh', h + 'px');
    root.style.setProperty('--ft-vvtop', t + 'px');
    root.style.setProperty('--ft-kb', kb + 'px');
    root.classList.toggle('ft-kb', open);
    const justOpened = open && !viewportOpen;
    viewportOpen = open;
    // 키보드가 올라와 화면이 줄면 최신 메시지와 입력창이 함께 보이도록 맨 아래로 맞춘다
    if ((justOpened || shrank) && currentRoomId && el.chat && !el.chat.hidden) {
      setTimeout(function () { scrollToBottom(); }, 40);
    }
    return { height: h, top: t, kb: kb, open: open };
  }

  function syncViewport() {
    const vv = window.visualViewport;
    if (vv && vv.height) return applyViewportSize(vv.height, vv.offsetTop || 0);
    return applyViewportSize(window.innerHeight, 0);
  }

  function setupViewport() {
    syncViewport();
    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener('resize', syncViewport);
      vv.addEventListener('scroll', syncViewport);
    }
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', function () { setTimeout(syncViewport, 120); });
    window.addEventListener('pageshow', syncViewport);
  }

  /* 테스트에서 키보드가 올라온 상황을 흉내 낼 수 있게 열어 둔다 */
  window.FTViewport = { refresh: syncViewport, apply: applyViewportSize };

  /* =========================================================
     🗂 마지막으로 보던 화면 기억 (마지막 탭 · 열어 둔 채팅방)
     ---------------------------------------------------------
     앱을 다시 열면 '가족' 탭이 아니라 마지막에 보던 화면으로 연다.
     단, 공유 시트로 들어왔거나 푸시·바로가기로 방이 지정된 경우에는
     그 화면이 먼저다 (그때는 저장된 화면을 쓰지 않는다).
     ========================================================= */
  const LAST_VIEW_KEY = 'familytalk.lastview.v1';
  const VIEW_TABS = ['family', 'chats', 'pay', 'calendar', 'album', 'shop', 'travel'];
  let lastSavedViewKey = '';
  let restoreRoomTimer = null;
  let shareEntryHold = false;   // 공유 시트로 들어온 직후에는 저장된 마지막 화면을 덮어쓰지 않는다

  function currentFamilyId() {
    try { return (typeof FT.familyId === 'function' && FT.familyId()) || ''; } catch (e) { return ''; }
  }

  function readLastView() {
    let raw = null;
    try { raw = localStorage.getItem(LAST_VIEW_KEY); } catch (e) { return null; }
    if (!raw) return null;
    try {
      const v = JSON.parse(raw);
      return (v && typeof v === 'object') ? v : null;
    } catch (e) { return null; }
  }

  /* 이 기기 · 이 가족방에서 마지막으로 보던 화면 (다른 가족방 기록이면 무시) */
  function lastViewForThisFamily() {
    const v = readLastView();
    if (!v) return null;
    const family = currentFamilyId();
    if (v.familyId && family && v.familyId !== family) return null;
    return v;
  }

  function saveLastView(force) {
    if (!FT.myId()) return;               // 아직 입장 전이면 저장하지 않는다
    if (shareEntryHold) return;           // 공유로 들어온 화면 처리 중이면 그대로 둔다
    const view = {
      tab: VIEW_TABS.indexOf(currentTab) >= 0 ? currentTab : 'family',
      roomId: currentRoomId || null,
      familyId: currentFamilyId(),
      updatedAt: Date.now()
    };
    const key = view.familyId + '|' + view.tab + '|' + (view.roomId || '');
    if (!force && key === lastSavedViewKey) return;
    lastSavedViewKey = key;
    try { localStorage.setItem(LAST_VIEW_KEY, JSON.stringify(view)); } catch (e) {}
  }

  /* 방장(관리자) 표시 — 누가 가족 관리를 할 수 있는지 한눈에 */
  function isAdminMember(m) {
    return !!m && typeof FT.isAdmin === 'function' && FT.isAdmin(m.id);
  }
  function adminBadgeHTML(m) {
    return isAdminMember(m) ? '<span class="role-badge role-badge--admin">👑 방장</span>' : '';
  }
  function groupAvatarHTML(cls) {
    return '<div class="avatar avatar--group ' + (cls || '') + '">' + ICON.users + '</div>';
  }
  function toast(message) {
    const t = el.toast;
    t.textContent = message;
    t.hidden = false;
    requestAnimationFrame(function () { t.classList.add('is-on'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      t.classList.remove('is-on');
      setTimeout(function () { t.hidden = true; }, 200);
    }, 2200);
  }

  /* =========================================================
     📲 공유 시트로 받기 (안드로이드 Web Share Target)
     ---------------------------------------------------------
     manifest 의 share_target 이 './index.html?share_text=...' 로 열어 주면
     앱이 내용을 읽어 두었다가 로그인·자동입장이 끝난 뒤 처리한다.
     · 쿠팡 → 쇼핑·배달(쿠팡) 장바구니 담기 창에 품목명·링크를 채워서 연다
     · 그 밖(유튜브·인스타·글·링크) → '어느 방으로 보낼까요?' 창에서 방을 고르면 바로 전송
     ========================================================= */
  const SHARE_PENDING_KEY = 'familytalk.share.pending.v1';
  let pendingShare = readShareIntake();

  function readShareIntake() {
    let params = null;
    try { params = new URLSearchParams(window.location.search); } catch (e) { params = null; }
    const title = params ? String(params.get('share_title') || '').trim() : '';
    const text = params ? String(params.get('share_text') || '').trim() : '';
    const url = params ? String(params.get('share_url') || '').trim() : '';

    if (!title && !text && !url) {
      // 로그인 화면에서 새로고침해도 공유받은 내용이 남아 있게
      try {
        const saved = JSON.parse(sessionStorage.getItem(SHARE_PENDING_KEY) || 'null');
        if (saved && (saved.title || saved.text || saved.url)) return saved;
      } catch (e) {}
      return null;
    }

    // 주소창에 남은 공유 파라미터는 지운다 (새로고침해도 다시 뜨지 않게)
    try {
      params.delete('share_title');
      params.delete('share_text');
      params.delete('share_url');
      const q = params.toString();
      history.replaceState(null, '', window.location.pathname + (q ? '?' + q : '') + (window.location.hash || ''));
    } catch (e) {}

    const share = { title: title, text: text, url: url };
    try { sessionStorage.setItem(SHARE_PENDING_KEY, JSON.stringify(share)); } catch (e) {}
    return share;
  }

  function shareRawText(share) {
    if (!share) return '';
    return [share.title, share.text, share.url].filter(function (v) { return !!v; }).join('\n').trim();
  }

  function isCoupangShare(raw) {
    return /coupang\.com/i.test(String(raw || ''));
  }

  /* 공유받은 내용 처리 — enterApp(로그인·자동입장 완료) 뒤에 한 번만 */
  function handlePendingShare() {
    const share = pendingShare;
    if (!share || !FT.myId()) return;
    pendingShare = null;
    try { sessionStorage.removeItem(SHARE_PENDING_KEY); } catch (e) {}
    const raw = shareRawText(share);
    if (!raw) { shareEntryHold = false; return; }
    if (isCoupangShare(raw)) openCoupangShare(raw);
    else openSharePicker(raw);
    // 공유 내용 처리가 끝나면 평소처럼 마지막 화면을 기억한다 (공유 화면은 저장하지 않음)
    setTimeout(function () { shareEntryHold = false; }, 900);
  }

  /* 쿠팡 공유 문구/링크에서 상품명과 쿠팡 주소만 뽑아낸다 */
  function parseCoupangText(raw) {
    const text = String(raw == null ? '' : raw);
    const url = (typeof FT.coupangLink === 'function' ? FT.coupangLink(text) : null) ||
      (text.match(/https?:\/\/[^\s<>"']+/i) || [])[0] || '';
    let name = text.replace(/https?:\/\/[^\s<>"']+/gi, ' ');
    name = name.replace(/쿠팡\s*(을|에서|의)?\s*추천\s*(합니다|해요|드려요|드립니다)?\s*[!！.。~]*/gi, ' ');
    name = name.replace(/쿠팡\s*(장바구니|링크|공유|앱)\s*(담기|공유|입니다|이에요)?\s*[!！.。~]*/gi, ' ');
    name = name.replace(/[\[\(【]\s*쿠팡\s*[\]\)】]/gi, ' ');
    name = name.replace(/쿠팡/gi, ' ');
    name = name.replace(/^[\s\-–—·,:：|]+/, ' ').replace(/[\s\-–—·,:：|]+$/, ' ');
    name = name.replace(/\s+/g, ' ').trim();
    return { name: name.slice(0, 40), url: url };
  }

  /* 장바구니 담기 창의 품목명·쿠팡 링크 칸을 채운다 */
  function fillCoupangFields(raw) {
    const text = String(raw == null ? '' : raw);
    const looksCoupang = /coupang\.com|쿠팡/i.test(text);
    const nameEl = $('#shop-name');
    const urlEl = $('#shop-url');
    if (!looksCoupang || !nameEl || !urlEl) return { name: false, url: false };
    const parsed = parseCoupangText(text);
    if (parsed.url) urlEl.value = parsed.url;
    if (parsed.name) nameEl.value = parsed.name;
    readShopInputs();
    refreshShopTotal();
    return { name: !!parsed.name, url: !!parsed.url };
  }

  /* 📋 복사한 내용 채우기 — 아이폰·안드로이드 공통 */
  async function fillShopFromClipboard() {
    if (!navigator.clipboard || typeof navigator.clipboard.readText !== 'function') {
      toast('이 브라우저는 복사한 내용을 읽을 수 없어요. 입력칸을 길게 눌러 붙여넣어 주세요.');
      return;
    }
    let text = '';
    try {
      text = await navigator.clipboard.readText();
    } catch (e) {
      toast('복사한 내용을 읽지 못했어요. 입력칸을 길게 눌러 붙여넣어 주세요.');
      return;
    }
    if (!String(text || '').trim()) {
      toast('복사한 내용이 비어 있어요. 쿠팡에서 링크를 복사한 뒤 다시 눌러 주세요.');
      return;
    }
    const filled = fillCoupangFields(text);
    if (filled.name && filled.url) toast('복사한 내용에서 상품명과 쿠팡 링크를 채웠어요');
    else if (filled.url) toast('쿠팡 링크를 채웠어요 · 상품명은 직접 넣어 주세요');
    else if (filled.name) toast('상품명을 채웠어요 · 쿠팡 링크는 직접 넣어 주세요');
    else toast('쿠팡 상품 정보를 찾지 못했어요. 입력칸에 직접 붙여넣어 주세요.');
  }

  /* 쿠팡 공유 → 쇼핑방(쇼핑·배달)을 열고 담기 창을 띄운다 (그 방이 없으면 쿠팡 화면) */
  function openCoupangShare(raw) {
    const parsed = parseCoupangText(raw);
    const shopRoom = (FT.state.rooms || []).find(function (r) { return /쿠팡|쇼핑/.test(r.name || ''); });
    shopSection = 'coupang';
    if (shopRoom) openRoom(shopRoom.id);
    else openShop('coupang');
    setTimeout(function () {
      openShopItemSheet({ name: parsed.name, url: parsed.url });
      toast('🛒 쿠팡 상품을 담을 준비를 했어요');
    }, 240);
  }

  /* 그 밖의 공유 → '어느 방으로 보낼까요?' 창 */
  function shareRooms() {
    const rooms = FT.visibleRooms().filter(function (r) { return r.memberIds.indexOf(FT.myId()) >= 0; });
    return rooms.sort(function (a, b) {
      const ga = a.type === 'group' ? 0 : 1;
      const gb = b.type === 'group' ? 0 : 1;
      return ga - gb;
    });
  }

  function openSharePicker(raw) {
    shareIntake = { raw: raw };
    el.shareBody.innerHTML = sharePickerHTML();
    openSheet(el.shareSheet);
  }

  function sharePickerHTML() {
    const raw = (shareIntake && shareIntake.raw) || '';
    const preview = raw.length > 220 ? raw.slice(0, 220) + '…' : raw;
    const rows = shareRooms().map(function (room) {
      return '<li><button class="share-room" type="button" data-share-room="' + room.id + '">' +
        '<span class="share-room__ico" aria-hidden="true">' + (room.type === 'group' ? '👨‍👩‍👧' : '💬') + '</span>' +
        '<span class="share-room__body"><b>' + esc(FT.roomTitle(room)) + '</b>' +
        '<span>' + esc(FT.roomSub(room)) + '</span></span>' +
        '<span class="share-room__go">보내기</span></button></li>';
    }).join('');
    return '<p class="pay-form__label">공유한 내용</p>' +
      '<div class="share-preview">' + esc(preview) + '</div>' +
      '<p class="pay-form__label">어느 방으로 보낼까요?</p>' +
      '<ul class="share-rooms">' + rows + '</ul>' +
      '<p class="set-note">방을 누르면 바로 전송돼요.</p>';
  }

  function sendShareToRoom(roomId) {
    const raw = (shareIntake && shareIntake.raw) || '';
    const room = FT.getRoom(roomId);
    if (!room || !raw) { toast('보낼 내용을 찾지 못했어요'); return; }
    const url = (raw.match(/https?:\/\/[^\s<>"']+/i) || [])[0] || '';
    shareIntake = null;
    closeSheets();
    setTimeout(function () { openRoom(roomId); }, 80);
    if (url) {
      const linkInfo = FT.detectLink(url) || { url: url, domain: '', platform: 'web', label: '웹 링크' };
      const memo = raw.replace(url, ' ').replace(/\s+/g, ' ').trim();
      FT.sendMessage(roomId, { type: 'link', text: memo, link: linkInfo });
    } else {
      FT.sendMessage(roomId, { type: 'text', text: raw });
    }
    toast('「' + FT.roomTitle(room) + '」에 보냈어요');
  }

  /* =========================================================
     🔔 앱 내 알림 소리 (Web Audio API — 외부 음원 파일 없음)
     ========================================================= */
  const SOUND_KEY = 'familytalk.sound.v1';
  const SOUND_OPTIONS = [
    { id: 'talk', label: '기본 톡', wave: 'triangle', gain: 0.18,
      notes: [[880, 0, 0.09], [1174.7, 0.085, 0.12]] },
    { id: 'bell', label: '맑은 종소리', wave: 'sine', gain: 0.16,
      notes: [[1318.5, 0, 0.5], [1975.5, 0.02, 0.38]] },
    { id: 'dingdong', label: '딩동', wave: 'sine', gain: 0.2,
      notes: [[1568, 0, 0.16], [1046.5, 0.17, 0.3]] },
    { id: 'soft', label: '부드러운 음', wave: 'sine', gain: 0.2,
      notes: [[523.3, 0, 0.5], [659.3, 0.05, 0.55]] },
    { id: 'off', label: '소리 끔(진동만)', wave: 'sine', gain: 0, notes: [] }
  ];
  let audioCtx = null;
  let seenSoundIds = new Set();    // 이미 본(소리를 낼 필요 없는) 남의 메시지 id
  let soundClockReady = false;

  function soundSetting() {
    try {
      const saved = localStorage.getItem(SOUND_KEY);
      if (saved && SOUND_OPTIONS.some(function (o) { return o.id === saved; })) return saved;
    } catch (e) {}
    return 'talk';
  }

  function soundLabel(id) {
    const found = SOUND_OPTIONS.find(function (o) { return o.id === id; });
    return found ? found.label : '기본 톡';
  }

  function setSoundSetting(id) {
    if (!SOUND_OPTIONS.some(function (o) { return o.id === id; })) return;
    try { localStorage.setItem(SOUND_KEY, id); } catch (e) {}
  }

  function audioContext() {
    if (audioCtx) return audioCtx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { audioCtx = new AC(); } catch (e) { audioCtx = null; }
    return audioCtx;
  }

  /* 고른 소리를 짧게 재생한다. 소리 끔이면 아무것도 하지 않는다. */
  function playSound(id) {
    const opt = SOUND_OPTIONS.find(function (o) { return o.id === id; }) || SOUND_OPTIONS[0];
    if (!opt.notes.length) return false;
    const ctx = audioContext();
    if (!ctx) return false;
    try {
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        const p = ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      }
      const t0 = ctx.currentTime + 0.01;
      opt.notes.forEach(function (n) {
        const start = t0 + n[1];
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = opt.wave;
        osc.frequency.setValueAtTime(n[0], start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(opt.gain || 0.18, start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + n[2]);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + n[2] + 0.03);
      });
      return true;
    } catch (e) {
      return false;
    }
  }

  function soundChipsHTML() {
    const on = soundSetting();
    return SOUND_OPTIONS.map(function (o) {
      return '<button class="pay-chip' + (o.id === on ? ' is-active' : '') + '" type="button" ' +
        'data-act="sound" data-sound="' + o.id + '" aria-pressed="' + (o.id === on) + '">' +
        (o.id === 'off' ? '🔕 ' : '🔔 ') + esc(o.label) + '</button>';
    }).join('');
  }

  function markSoundChips(id) {
    $$('#settings-body [data-sound]').forEach(function (b) {
      const on = b.getAttribute('data-sound') === id;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* 내가 보내지 않은 메시지 중 '아직 못 본 것'만 골라 소리를 낸다.
     (시간 비교 대신 id 로 보므로, 기기 시각이 달라도 엉키지 않는다) */
  function resetSoundClock() {
    const meId = FT.myId();
    seenSoundIds = new Set();
    ((FT.state && FT.state.messages) || []).forEach(function (m) {
      if (m && m.senderId !== meId) seenSoundIds.add(m.id);
    });
    soundClockReady = true;
  }

  function maybePlayMessageSound() {
    const meId = FT.myId();
    let fresh = 0;
    ((FT.state && FT.state.messages) || []).forEach(function (m) {
      if (!m || m.deleted || m.senderId === meId) return;
      if (seenSoundIds.has(m.id)) return;
      seenSoundIds.add(m.id);
      fresh++;
    });
    if (!soundClockReady || !fresh) return;                 // 처음 불러온 지난 대화에는 울리지 않는다
    if (soundSetting() === 'off') return;
    if (document.visibilityState && document.visibilityState !== 'visible') return;
    playSound(soundSetting());
  }

  /* =========================================================
     📖 사용 설명서 (안드로이드 · 아이폰)
     ========================================================= */
  const GUIDE_ANDROID = [
    ['크롬에서 홈 화면에 추가', [
      '폰 크롬에서 <b>family-talk.201fs.workers.dev</b> 를 열어요.',
      '오른쪽 위 <b>⋮</b> → <b>홈 화면에 추가</b> → <b>추가</b> 를 눌러요.',
      '크롬으로 설치하면 공유 목록에 가족톡이 생기고, 아이콘에 안 읽은 톡 숫자도 보여요.'
    ]],
    ['초대코드로 들어가기', [
      '가족에게 받은 <b>초대코드 6자리</b>와 내 이름을 넣어요.',
      '한 번 들어가면 다음부터는 앱을 열 때 자동으로 들어가요.'
    ]],
    ['유튜브·인스타 보내기', [
      '유튜브·인스타에서 <b>공유</b> → 목록에서 <b>가족톡</b>을 골라요.',
      '<b>어느 방으로 보낼까요?</b> 가 뜨면 보낼 방을 눌러요. 누르는 즉시 전송돼요.'
    ]],
    ['쿠팡 상품 담기', [
      '쿠팡에서 상품을 열고 <b>공유</b> → <b>가족톡</b>을 골라요.',
      '품목명과 쿠팡 링크가 저절로 채워져요. 금액을 넣고 <b>🛒 장바구니에 담기</b>를 눌러요.',
      '금액을 모르면 비워 둔 채 담아도 되고, 목록에 <b>가격 미정</b>으로 보여요.'
    ]],
    ['쿠팡 장바구니에서 바로 열기', [
      '<b>🛒 쇼핑·배달 → 쿠팡</b>의 품목마다 <b>🛒 쿠팡 바로 열기</b> 버튼이 있어요.',
      '누르면 그 상품 화면이 바로 열리고, 링크가 없으면 <b>쿠팡에서 찾기</b>로 상품명 검색 결과가 열려요.'
    ]],
    ['배민 함께주문 — 링크만 붙여넣기', [
      '배민 앱에서 가게를 연 뒤 <b>함께주문</b> → <b>링크 복사</b>를 눌러요.',
      '<b>🛒 쇼핑·배달 → 배민</b> 입력칸에 링크를 붙여넣고 <b>🛵 가족방에 공유하고 시작</b>을 눌러요.',
      '카드의 <b>🛵 배민 함께주문 열기</b>로 같이 담고, 결제한 뒤 <b>💸 N빵 정산</b>을 누르면 끝이에요.'
    ]],
    ['쿠팡이츠 — 링크·캡처만 올리기', [
      '쿠팡이츠 앱에서 가게를 열고 링크를 복사해 <b>🛒 쇼핑·배달 → 🍽️ 쿠팡이츠</b> 위 입력칸에 붙여넣어요.',
      '링크가 없으면 메뉴 화면을 캡처해 <b>📸 메뉴 캡처 올리기</b>로 사진만 골라도 돼요. (글자 입력 없음)',
      '<b>🍽️ 가족방에 공유하고 시작</b>을 누르면 가족방에 카드와 사진이 올라가고, 가족 누구나 <b>📸 내 메뉴 캡처 추가</b>로 같은 카드에 사진을 보탤 수 있어요.'
    ]],
    ['여행 가이드북 조건 골라 보기', [
      '헤더 <b>🧭 여행</b> → 카테고리 아래 <b>👥 인원 · 🗓 기간 · 🚗 이동</b> 칩을 눌러요.',
      '카드 아래 예상 경비가 고른 인원·이동수단으로 바뀌고, <b>상세 → 예상 견적</b>에서 3인도 1인당 금액이 나와요.'
    ]],
    ['메시지 여러 개 지우기 · 내 글 고치기', [
      '채팅방에서 메시지를 길게 누르거나 오른쪽 위 <b>⋮</b> → <b>☑️ 여러 개 선택 삭제</b>를 눌러요.',
      '말풍선을 눌러 여러 개를 고르고 <b>삭제</b> → <b>N개 삭제</b>를 한 번 더 누르면 한 번에 지워져요.',
      '내가 보낸 글은 길게 눌러 <b>✏️ 메시지 수정</b>으로 고칠 수 있고, 고치면 <b>(수정됨)</b> 표시가 붙어요.'
    ]],
    ['새 톡방 만들기 · 가족 초대', [
      '채팅 탭 맨 위 <b>＋ 새 톡방</b>을 눌러요. 함께할 가족을 고르고 방 이름을 적으면 만들어져요.',
      '한 명만 고르면 <b>1:1 대화방</b>, 두 명 이상 고르면 <b>단톡방</b>이에요. 이름을 비우면 고른 가족 이름으로 자동으로 지어 드려요.',
      '방 안 <b>⋮ → 👥 멤버 초대(추가)</b> 에서 + 초대를 누르면 그 가족이 바로 방에 들어와요.',
      '아직 가족톡에 없는 가족은 초대코드나 <b>초대 링크 공유</b>로 들여보내면 들어오자마자 단톡방에 참여해요.'
    ]],
    ['채팅방 이름 바꾸기 · 방 지우기', [
      '채팅방 오른쪽 위 <b>⋮</b> → <b>방 이름 바꾸기</b>에 새 이름을 넣고 <b>저장</b>을 눌러요.',
      '<b>🚪 방 나가기</b>는 내 목록에서만 빠지고 다른 가족 대화는 그대로 남아요. (단톡방은 멤버에서 빠져요)',
      '<b>🗑 채팅방 삭제</b>는 두 번 눌러야 지워져요. 모든 가족의 목록에서 사라지고 대화도 지워져요.',
      '방이 하나도 없어도 <b>＋ 새 톡방</b>으로 언제든 새로 만들 수 있고, <b>🏠 우리 가족 단톡방 복구</b>도 쓸 수 있어요.'
    ]],
    ['페이·캘린더·앨범도 고치고 지우기', [
      '<b>페이</b> 거래 내역의 <b>✏️</b>로 금액·메모를 고치고 <b>🗑</b>로 지워요. 미션도 진행 중이면 고치고 지울 수 있어요.',
      '<b>캘린더</b> 일정의 <b>✏️</b>로 제목·날짜·시간·장소를 고치고 <b>✕</b>로 지워요.',
      '<b>앨범</b>에서 사진을 크게 열면 <b>✏️ 메모 수정</b>과 <b>🗑 사진 삭제</b>, 공유한 파일·링크도 목록에서 지울 수 있어요.'
    ]],
    ['여행 기간 바꾸기 · 내 메모', [
      '여행 코스를 열면 <b>🗓 기간</b> 칩으로 <b>당일 · 1박2일 · 2박3일 · 3박4일</b>을 골라요.',
      '숙박·식비가 고른 기간으로 다시 계산되고, 왕복 교통비는 그대로예요. 가족톡 공유도 바꾼 기간으로 나가요.',
      '<b>내 메모</b>에 제목·메모를 남기고 저장해요. 안 가는 코스는 <b>🙈 목록에서 숨기기</b>로 숨기고 숨긴 코스에서 되살려요.'
    ]],
    ['배민 주문판에 메뉴 미리 담기', [
      '<b>🛒 쇼핑·배달 → 배민 → 메뉴 직접 담기</b>로 주문판을 열고, <b>오늘 저녁</b> 같은 희망 시간 칩을 눌러 정해요.',
      '메뉴명과 옵션만 적고 가격은 비워도 담겨요. 합계는 아는 금액만 더해요.',
      '<b>📋 담은 메뉴 전체 복사 → 🛵 배민 앱 열기</b> 순서로 누르면 돼요. 카드의 <b>✏️ 정보 수정</b>도 쓸 수 있어요.'
    ]],
    ['알림 켜기 · 테스트 알림', [
      '아래 <b>가족</b> 탭 → <b>🔔 알림 켜기</b> → <b>허용</b> 을 눌러요.',
      '<b>설정(⚙️)</b> → 가족 알림 → <b>테스트 알림</b> 으로 소리·진동이 우는지 확인해요.'
    ]],
    ['앱 내 알림 소리 고르기', [
      '<b>설정(⚙️)</b> → 가족 알림 → <b>앱 내 알림 소리</b> 에서 5가지 중 하나를 골라요.',
      '<b>🔊 미리듣기</b> 로 소리를 먼저 들어 볼 수 있어요.',
      '이 소리는 앱이 열려 있을 때만 울려요. 앱이 꺼져 있을 때 오는 알림은 폰 기본 알림음이 울려요.'
    ]],
    ['방장(👑)만 하는 일', [
      '방장은 설정에서 <b>초대코드 변경</b>, <b>가족 추가·수정·삭제</b> 를 할 수 있어요.',
      '다른 가족에게는 이 버튼이 보이지 않아요.'
    ]],
    ['가족 초대하기', [
      '가족 탭의 <b>초대 카드 → 공유</b> → 카톡·문자로 보내요.',
      '받은 사람은 초대코드와 이름만 넣으면 들어와요.'
    ]],
    ['장바구니 요약 · 1탭 배송알림', [
      '담겨 있거나 진행 중인 쿠팡·배민·쿠팡이츠가 있으면 채팅방 위에 <b>📌 장바구니</b> 한 줄이 자동으로 떠요. 누르면 바로 그 화면으로 가요.',
      '품목·가게 카드의 <b>담김 → 주문완료 → 배송중 → 도착완료</b> 칩을 한 번 누르면 가족방에 <b>🚚 배송 시작했어요!</b> 처럼 알림이 올라가요.',
      '쿠팡 품목을 고쳐 <b>택배 송장번호</b>를 넣으면 카드에 <b>택배 조회</b> 버튼이 생겨요.'
    ]]
  ];

  const GUIDE_IPHONE = [
    ['사파리에서 홈 화면에 추가', [
      '사파리에서 <b>family-talk.201fs.workers.dev</b> 를 열어요.',
      '아래 <b>공유(⬆️)</b> → <b>홈 화면에 추가</b> → <b>추가</b> 를 눌러요.',
      '아이폰은 꼭 <b>홈 화면 아이콘</b>으로 열어야 알림을 켤 수 있어요.'
    ]],
    ['초대코드로 들어가기', [
      '가족에게 받은 <b>초대코드 6자리</b>와 내 이름을 넣어요.',
      '한 번 들어가면 다음부터는 앱을 열 때 자동으로 들어가요.'
    ]],
    ['쿠팡 상품 담기 (복사한 내용 채우기)', [
      '쿠팡 앱에서 상품 → <b>공유</b> → <b>링크 복사</b> 를 눌러요.',
      '가족톡 <b>🛒 쇼핑·배달 → 쿠팡 → + 품목 담기</b> (또는 채팅방 <b>+</b> → 🛒 쿠팡) → <b>📋 복사한 내용 채우기</b>.',
      '품목명과 쿠팡 링크가 저절로 채워져요. 입력칸을 길게 눌러 <b>붙여넣기</b> 해도 자동으로 나뉘어 들어가요.',
      '금액을 모르면 비워 둔 채 담아도 되고, 목록에 <b>가격 미정</b>으로 보여요.'
    ]],
    ['쿠팡 장바구니에서 바로 열기', [
      '<b>🛒 쇼핑·배달 → 쿠팡</b>의 품목마다 <b>🛒 쿠팡 바로 열기</b> 버튼이 있어요.',
      '누르면 그 상품 화면이 바로 열리고, 링크가 없으면 <b>쿠팡에서 찾기</b>로 상품명 검색 결과가 열려요.'
    ]],
    ['배민 함께주문 — 링크만 붙여넣기', [
      '배민 앱에서 가게를 연 뒤 <b>함께주문</b> → <b>링크 복사</b>를 눌러요.',
      '<b>🛒 쇼핑·배달 → 배민</b> 입력칸에 링크를 붙여넣고 <b>🛵 가족방에 공유하고 시작</b>을 눌러요.',
      '카드의 <b>🛵 배민 함께주문 열기</b>로 같이 담고, 결제한 뒤 <b>💸 N빵 정산</b>을 누르면 끝이에요.'
    ]],
    ['쿠팡이츠 — 링크·캡처만 올리기', [
      '쿠팡이츠 앱에서 가게를 열고 링크를 복사해 <b>🛒 쇼핑·배달 → 🍽️ 쿠팡이츠</b> 위 입력칸에 붙여넣어요.',
      '링크가 없으면 메뉴 화면을 캡처해 <b>📸 메뉴 캡처 올리기</b>로 사진만 골라도 돼요. (글자 입력 없음)',
      '<b>🍽️ 가족방에 공유하고 시작</b>을 누르면 가족방에 카드와 사진이 올라가고, 가족 누구나 <b>📸 내 메뉴 캡처 추가</b>로 같은 카드에 사진을 보탤 수 있어요.'
    ]],
    ['여행 가이드북 조건 골라 보기', [
      '헤더 <b>🧭 여행</b> → 카테고리 아래 <b>👥 인원 · 🗓 기간 · 🚗 이동</b> 칩을 눌러요.',
      '카드 아래 예상 경비가 고른 인원·이동수단으로 바뀌고, <b>상세 → 예상 견적</b>에서 3인도 1인당 금액이 나와요.'
    ]],
    ['메시지 여러 개 지우기 · 내 글 고치기', [
      '채팅방에서 메시지를 길게 누르거나 오른쪽 위 <b>⋮</b> → <b>☑️ 여러 개 선택 삭제</b>를 눌러요.',
      '말풍선을 눌러 여러 개를 고르고 <b>삭제</b> → <b>N개 삭제</b>를 한 번 더 누르면 한 번에 지워져요.',
      '내가 보낸 글은 길게 눌러 <b>✏️ 메시지 수정</b>으로 고칠 수 있고, 고치면 <b>(수정됨)</b> 표시가 붙어요.'
    ]],
    ['새 톡방 만들기 · 가족 초대', [
      '채팅 탭 맨 위 <b>＋ 새 톡방</b>을 눌러요. 함께할 가족을 고르고 방 이름을 적으면 만들어져요.',
      '한 명만 고르면 <b>1:1 대화방</b>, 두 명 이상 고르면 <b>단톡방</b>이에요. 이름을 비우면 고른 가족 이름으로 자동으로 지어 드려요.',
      '방 안 <b>⋮ → 👥 멤버 초대(추가)</b> 에서 + 초대를 누르면 그 가족이 바로 방에 들어와요.',
      '아직 가족톡에 없는 가족은 초대코드나 <b>초대 링크 공유</b>로 들여보내면 들어오자마자 단톡방에 참여해요.'
    ]],
    ['채팅방 이름 바꾸기 · 방 지우기', [
      '채팅방 오른쪽 위 <b>⋮</b> → <b>방 이름 바꾸기</b>에 새 이름을 넣고 <b>저장</b>을 눌러요.',
      '<b>🚪 방 나가기</b>는 내 목록에서만 빠지고 다른 가족 대화는 그대로 남아요. (단톡방은 멤버에서 빠져요)',
      '<b>🗑 채팅방 삭제</b>는 두 번 눌러야 지워져요. 모든 가족의 목록에서 사라지고 대화도 지워져요.',
      '방이 하나도 없어도 <b>＋ 새 톡방</b>으로 언제든 새로 만들 수 있고, <b>🏠 우리 가족 단톡방 복구</b>도 쓸 수 있어요.'
    ]],
    ['페이·캘린더·앨범도 고치고 지우기', [
      '<b>페이</b> 거래 내역의 <b>✏️</b>로 금액·메모를 고치고 <b>🗑</b>로 지워요. 미션도 진행 중이면 고치고 지울 수 있어요.',
      '<b>캘린더</b> 일정의 <b>✏️</b>로 제목·날짜·시간·장소를 고치고 <b>✕</b>로 지워요.',
      '<b>앨범</b>에서 사진을 크게 열면 <b>✏️ 메모 수정</b>과 <b>🗑 사진 삭제</b>, 공유한 파일·링크도 목록에서 지울 수 있어요.'
    ]],
    ['여행 기간 바꾸기 · 내 메모', [
      '여행 코스를 열면 <b>🗓 기간</b> 칩으로 <b>당일 · 1박2일 · 2박3일 · 3박4일</b>을 골라요.',
      '숙박·식비가 고른 기간으로 다시 계산되고, 왕복 교통비는 그대로예요. 가족톡 공유도 바꾼 기간으로 나가요.',
      '<b>내 메모</b>에 제목·메모를 남기고 저장해요. 안 가는 코스는 <b>🙈 목록에서 숨기기</b>로 숨기고 숨긴 코스에서 되살려요.'
    ]],
    ['배민 주문판에 메뉴 미리 담기', [
      '<b>🛒 쇼핑·배달 → 배민 → 메뉴 직접 담기</b>로 주문판을 열고, <b>오늘 저녁</b> 같은 희망 시간 칩을 눌러 정해요.',
      '메뉴명과 옵션만 적고 가격은 비워도 담겨요. 합계는 아는 금액만 더해요.',
      '<b>📋 담은 메뉴 전체 복사 → 🛵 배민 앱 열기</b> 순서로 누르면 돼요. 카드의 <b>✏️ 정보 수정</b>도 쓸 수 있어요.'
    ]],
    ['유튜브·인스타 보내기', [
      '사파리에서 <b>공유(⬆️)</b> → <b>복사</b> → 가족톡 채팅방 입력칸을 길게 눌러 <b>붙여넣기</b>.',
      '아이폰은 공유 목록에 가족톡이 아직 보이지 않아요.'
    ]],
    ['알림 켜기 · 테스트 알림', [
      '홈 화면 아이콘으로 열고 <b>가족</b> 탭 → <b>🔔 알림 켜기</b> → <b>허용</b>.',
      '<b>설정(⚙️)</b> → 가족 알림 → <b>테스트 알림</b> 으로 소리·진동을 확인해요.'
    ]],
    ['앱 내 알림 소리 고르기', [
      '<b>설정(⚙️)</b> → 가족 알림 → <b>앱 내 알림 소리</b> 에서 5가지 중 하나를 골라요.',
      '<b>🔊 미리듣기</b> 로 소리를 먼저 들어 볼 수 있어요.',
      '이 소리는 앱이 열려 있을 때만 울려요. 앱이 꺼져 있을 때 오는 알림은 폰 기본 알림음이 울려요.'
    ]],
    ['방장(👑)만 하는 일', [
      '방장은 설정에서 <b>초대코드 변경</b>, <b>가족 추가·수정·삭제</b> 를 할 수 있어요.',
      '다른 가족에게는 이 버튼이 보이지 않아요.'
    ]],
    ['장바구니 요약 · 1탭 배송알림', [
      '담겨 있거나 진행 중인 쿠팡·배민·쿠팡이츠가 있으면 채팅방 위에 <b>📌 장바구니</b> 한 줄이 자동으로 떠요. 누르면 바로 그 화면으로 가요.',
      '품목·가게 카드의 <b>담김 → 주문완료 → 배송중 → 도착완료</b> 칩을 한 번 누르면 가족방에 <b>🚚 배송 시작했어요!</b> 처럼 알림이 올라가요.',
      '쿠팡 품목을 고쳐 <b>택배 송장번호</b>를 넣으면 카드에 <b>택배 조회</b> 버튼이 생겨요.'
    ]],
    ['안 읽은 톡 숫자', [
      '홈 화면 아이콘의 안 읽은 톡 숫자는 아이폰 버전에 따라 안 보일 수 있어요.',
      '그때는 앱 안 <b>채팅</b> 탭의 숫자를 봐 주세요.'
    ]]
  ];

  function openGuide() {
    guideTab = (window.FTPush && FTPush.isIOS && FTPush.isIOS()) ? 'iphone' : 'android';
    el.guideBody.innerHTML = guideHTML();
    openSheet(el.guideSheet);
  }

  function renderGuide() {
    if (!el.guideBody) return;
    el.guideBody.innerHTML = guideHTML();
    try { el.guideBody.scrollTop = 0; } catch (e) {}
  }

  function guideHTML() {
    const version = (FT && FT.APP_VERSION) || '1.6.3';
    const tab = function (id, label) {
      const on = guideTab === id;
      return '<button class="guide-tab' + (on ? ' is-active' : '') + '" type="button" role="tab" ' +
        'data-guide="' + id + '" aria-selected="' + on + '">' + label + '</button>';
    };
    const steps = guideTab === 'iphone' ? GUIDE_IPHONE : GUIDE_ANDROID;
    return '<div class="guide-head"><b>가족톡 v' + esc(String(version)) + '</b>' +
        '<span>처음 쓰는 가족에게 이 화면을 그대로 보여 주세요</span></div>' +
      '<div class="guide-tabs" role="tablist" aria-label="휴대폰 종류">' +
        tab('android', '🤖 안드로이드') + tab('iphone', '🍎 아이폰') + '</div>' +
      '<ol class="guide-steps">' +
        steps.map(function (s, i) {
          return '<li class="guide-step"><b>' + (i + 1) + '. ' + esc(s[0]) + '</b>' +
            s[1].map(function (line) { return '<p>' + line + '</p>'; }).join('') +
            '</li>';
        }).join('') +
      '</ol>' +
      '<p class="set-note">막히면 가족 중 잘 아는 사람에게 이 화면을 보여 주세요.</p>';
  }

  /* ---------------- 로그인 ---------------- */
  function renderRoleChips() {
    const box = $('#role-chips');
    box.innerHTML = ROLE_OPTIONS.map(function (r) {
      return '<button type="button" class="chip' + (r === selectedRole ? ' is-active' : '') +
        '" data-role="' + esc(r) + '" role="radio" aria-checked="' + (r === selectedRole) + '">' + esc(r) + '</button>';
    }).join('') + '<button type="button" class="chip" data-role="' + CUSTOM_ROLE + '" role="radio" aria-checked="false">' + CUSTOM_ROLE + '</button>';
  }

  function selectRole(role) {
    selectedRole = role;
    $$('#role-chips .chip').forEach(function (c) {
      const on = c.getAttribute('data-role') === role;
      c.classList.toggle('is-active', on);
      c.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    el.roleCustom.hidden = role !== CUSTOM_ROLE;
    if (role === CUSTOM_ROLE) el.roleCustom.focus();
  }

  function loginError(message) {
    el.loginError.textContent = message;
    el.loginError.hidden = false;
    el.loginCard.classList.remove('shake');
    void el.loginCard.offsetWidth;
    el.loginCard.classList.add('shake');
  }

  function handleLogin(e) {
    e.preventDefault();
    el.loginError.hidden = true;
    const code = el.codeInput.value;
    const name = el.nameInput.value;
    const role = selectedRole === CUSTOM_ROLE ? el.roleCustom.value : selectedRole;
    const result = FT.joinFamily(code, name, role);
    if (!result.ok) { loginError(result.error); return; }
    el.codeInput.blur(); el.nameInput.blur();
    enterApp({ restore: false });
    scheduleBadgeSync();
    toast(result.member.role + ' ' + result.member.name + '님, 어서 오세요!');
  }

  /* opts.restore=false — 방금 직접 로그인한 경우(초대코드 입력)에는 저장된 마지막 화면을 열지 않는다.
     마지막 화면 복원은 앱을 다시 열어 자동 입장할 때만이다. */
  function enterApp(opts) {
    const restore = !(opts && opts.restore === false);
    el.login.hidden = true;
    el.main.hidden = false;

    // 푸시·바로가기(?room=)로 방이 지정됐는지, 공유 시트로 들어왔는지 먼저 본다.
    // 이런 경우에는 저장된 마지막 화면 대신 지정된 화면을 연다.
    let forcedRoomId = null;
    try { forcedRoomId = new URLSearchParams(window.location.search).get('room'); } catch (e) { forcedRoomId = null; }
    if (forcedRoomId && !FT.getRoom(forcedRoomId)) forcedRoomId = null;

    const last = (!restore || forcedRoomId || pendingShare) ? null : lastViewForThisFamily();
    if (pendingShare) shareEntryHold = true;
    const savedTab = last && VIEW_TABS.indexOf(last.tab) >= 0 ? last.tab : null;
    const savedRoomId = last && last.roomId && FT.getRoom(last.roomId) &&
      !FT.roomHiddenForMe(FT.getRoom(last.roomId)) ? last.roomId : null;

    currentTab = savedTab || 'family';
    renderAll();
    syncPushContext();
    scheduleBadgeSync();

    if (forcedRoomId) {
      // PWA 바로가기·푸시 알림(?room=...)로 들어온 경우 해당 대화방을 바로 연다
      setTimeout(function () { openRoom(forcedRoomId); }, 120);
    } else if (pendingShare) {
      // 공유 시트로 들어온 내용이 있으면 잠깐 뒤 처리한다 (로그인 뒤 한 번만)
      setTimeout(handlePendingShare, 300);
    } else if (savedRoomId) {
      // 마지막으로 보던 채팅방으로 — 키보드는 올리지 않고 대화만 보여 준다
      restoreRoomTimer = setTimeout(function () {
        restoreRoomTimer = null;
        if (!currentRoomId) openRoom(savedRoomId, { focus: false });
      }, 160);
    }
    // 저장해 둔 방으로 여는 중이면 그 방이 열릴 때(openRoom) 저장된다
    if (!savedRoomId) saveLastView();

    // 지난 대화에는 소리를 내지 않도록 기준 시각을 잡아 둔다
    resetSoundClock();
  }

  function showLogin() {
    el.main.hidden = true;
    el.chat.hidden = true;
    el.chat.classList.remove('is-open');
    el.login.hidden = false;
    currentRoomId = null;
    renderRoleChips();
  }

  /* ---------------- 탭 & 뷰 ---------------- */
  function renderAll() {
    if (!FT.myId()) { showLogin(); return; }
    renderAppbar();
    renderView();
    updateTabbar();
  }

  function renderAppbar() {
    const count = FT.state.members.length;
    const photoCount = FT.photos().length;
    const shareCount = FT.linksOf().length + FT.filesOf().length;
    const shopCount = FT.shoppingCounts();
    const openOrders = FT.baeminList().filter(function (o) { return o.status === 'open'; }).length;
    const eatsCounts = FT.coupangEatsCounts();
    const eatsOpen = eatsCounts.cart + eatsCounts.ordered;
    let title = '가족', sub = FT.state.familyName + ' · ' + count + '명';
    if (currentTab === 'chats') { title = '채팅'; sub = '가족과 나누는 대화'; }
    if (currentTab === 'pay') { title = '페이'; sub = '가족 용돈 · 정산'; }
    if (currentTab === 'calendar') {
      const up = FT.upcomingEvents(FT.ymd(new Date()), 99).length;
      title = '캘린더'; sub = '가족 일정 ' + up + '개';
    }
    if (currentTab === 'album') { title = '앨범'; sub = '사진 ' + photoCount + '장 · 링크·파일 ' + shareCount + '개'; }
    if (currentTab === 'shop') {
      const eats = FT.coupangEatsCounts();
      title = '쇼핑·배달';
      sub = '쿠팡 ' + (shopCount.cart + shopCount.ordered) + ' · 배민 ' + openOrders +
        ' · 쿠팡이츠 ' + (eats.cart + eats.ordered);
    }
    if (currentTab === 'travel') {
      const tc = FT.travelCourses();
      title = '여행 가이드북';
      sub = tc.length ? tc.length + '개 코스 · 가족과 바로 공유' : '코스 불러오는 중…';
    }
    let lead = '';
    if (currentTab === 'shop') {
      lead = '<button class="iconbtn" type="button" data-act="shop-back" aria-label="뒤로">' + ICON.back + '</button>';
    }
    if (currentTab === 'travel') {
      lead = '<button class="iconbtn" type="button" data-act="travel-back" aria-label="뒤로">' + ICON.back + '</button>';
    }
    let action = '';
    if (currentTab === 'family' || currentTab === 'pay' || currentTab === 'shop') {
      action = '<button class="iconbtn" type="button" data-act="open-settings" aria-label="설정">' + ICON.gear + '</button>';
    } else if (currentTab === 'calendar') {
      action = '<button class="iconbtn" type="button" data-act="open-schedule" aria-label="일정 추가">' +
        '<svg viewBox="0 0 24 24" class="ico"><path d="M12 5.5v13M5.5 12h13"/></svg></button>';
    } else if (currentTab === 'chats') {
      action = '<button class="iconbtn" type="button" data-act="go-family" aria-label="가족 목록">' + ICON.users + '</button>';
    }
    const shopBtn = currentTab === 'shop' ? '' :
      '<button class="shopbtn" type="button" data-act="open-shop" aria-label="쇼핑·배달 바로가기" ' +
        'title="쿠팡·배민·쿠팡이츠 · 담긴 품목 ' + shopCount.cart + ' · 진행 중 주문 ' + shopCount.ordered + ' · 쿠팡이츠 ' + eatsOpen + '">' +
        '<span class="shopbtn__emoji" aria-hidden="true">🛒</span>' +
        '<span class="shopbtn__label">쇼핑·배달</span>' +
        '<i class="shopbtn__badge">' + shopCount.cart + '/' + shopCount.ordered + '</i></button>';
    const travelBtn = currentTab === 'travel' ? '' :
      '<button class="travelbtn" type="button" data-act="open-travel-view" aria-label="여행 가이드북 바로가기" ' +
        'title="가족 여행 가이드북 · ' + FT.travelCourses().length + '개 코스">' +
        '<span class="travelbtn__emoji" aria-hidden="true">🧭</span>' +
        '<span class="travelbtn__label">여행</span></button>';
    el.appHeader.innerHTML = lead +
      '<div class="appbar__titles"><h1 class="appbar__title">' + title + '</h1>' +
      '<p class="appbar__sub">' + esc(sub) + '</p></div>' +
      '<div class="appbar__spacer"></div>' + travelBtn + shopBtn + action;
  }

  function renderView() {
    if (currentTab === 'family') el.view.innerHTML = familyHTML();
    else if (currentTab === 'chats') el.view.innerHTML = chatsHTML();
    else if (currentTab === 'pay') el.view.innerHTML = payHTML();
    else if (currentTab === 'calendar') el.view.innerHTML = calendarHTML();
    else if (currentTab === 'shop') el.view.innerHTML = shopHTML();
    else if (currentTab === 'travel') el.view.innerHTML = travelHTML();
    else el.view.innerHTML = albumHTML();
    el.view.scrollTop = 0;
  }
  function updateTabbar() {
    $$('.tab', el.tabbar).forEach(function (tab) {
      tab.classList.toggle('active', tab.getAttribute('data-tab') === currentTab);
    });
    const chatTab = $('.tab[data-tab="chats"]', el.tabbar);
    chatTab.classList.toggle('has-unread', FT.totalUnread() > 0);
    saveLastView();   // 탭을 바꾸거나 방을 열고 닫을 때마다 '마지막 화면'을 기억한다
  }

  function familyHTML() {
    const me = FT.me();
    if (!me) return '';
    const others = FT.state.members.filter(function (m) { return m.id !== me.id; });
    const rows = others.map(function (m) {
      return '<li class="member">' + avatarHTML(m) +
        '<div class="member__body"><div class="member__top"><span class="member__name">' + esc(m.name) + '</span>' +
        '<span class="role-badge">' + esc(m.role) + '</span>' + adminBadgeHTML(m) + '</div>' +
        '<button class="member__status" data-act="view-status" data-id="' + m.id + '" style="text-align:left;border:0;background:none;padding:0;cursor:pointer">' + esc(m.status || '상태메시지 없음') + '</button></div>' +
        '<button class="chat-open" type="button" data-act="open-direct" data-id="' + m.id + '">' +
        ICON.chat + '1:1 대화</button></li>';
    }).join('');

    return '<div class="family-view">' +
      '<section class="me-card">' + avatarHTML(me, 'avatar--lg') +
        '<div class="me-card__info"><div class="me-card__name">' + esc(me.name) +
          '<span class="role-badge">' + esc(me.role) + '</span>' + adminBadgeHTML(me) +
          '<span class="role-badge role-badge--me">나</span></div>' +
          '<p class="me-card__status">' + esc(me.status || '상태메시지를 남겨보세요') + '</p></div>' +
      '</section>' +
      '<h3 class="section-title">우리 가족 <span>' + FT.state.members.length + '명</span></h3>' +
      '<ul class="member-list">' + rows + '</ul>' +
      (pushCardHTML()) +
      (FT.isAdmin()
        ? '<section class="invite-card">' +
          '<div class="invite-card__head">' + ICON.key + ' 가족 초대코드</div>' +
          '<div class="invite-card__code"><b>' + esc(FT.state.inviteCode) + '</b>' +
            '<div class="invite-card__actions">' +
              '<button class="btn btn--ghost btn--sm" type="button" data-act="copy-code">복사</button>' +
              '<button class="btn btn--share btn--sm" type="button" data-act="share-invite">' + ICON.share + '공유</button>' +
            '</div></div>' +
          '<p class="invite-card__help">방장만 볼 수 있는 코드예요. 이 코드를 아는 우리 가족만 들어올 수 있고, 설정에서 언제든 바꿀 수 있습니다.</p>' +
          '</section>'
        : '') +
      '</div>';
  }

  function chatsHTML() {
    const id = FT.myId();
    const rooms = FT.visibleRooms().filter(function (r) { return r.memberIds.includes(id); });
    rooms.sort(function (a, b) {
      if (a.type === 'group' && b.type !== 'group') return -1;
      if (b.type === 'group' && a.type !== 'group') return 1;
      const la = FT.lastMessage(a.id), lb = FT.lastMessage(b.id);
      return (lb ? lb.createdAt : 0) - (la ? la.createdAt : 0);
    });

    const rows = rooms.map(function (room) {
      const last = FT.lastMessage(room.id);
      const other = FT.otherMember(room);
      const unread = FT.unreadCount(room.id);
      const av = room.type === 'group' ? groupAvatarHTML() : (other ? avatarHTML(other) : '');
      let preview = '';
      if (!last) preview = '아직 대화가 없어요';
      else {
        const sender = memberById(last.senderId);
        const who = sender ? (sender.id === id ? '나' : sender.name) : '';
        preview = (room.type === 'group' ? '<em>' + esc(who) + ':</em> ' : '') +
          esc(FT.previewOf(last));
      }
      return '<li><button class="chat-row" type="button" data-act="open-room" data-id="' + room.id + '">' +
        av +
        '<div class="chat-row__body"><div class="chat-row__top">' +
          '<span class="chat-row__name">' + esc(FT.roomTitle(room)) + '</span>' +
        '</div><div class="chat-row__preview">' + preview + '</div></div>' +
        '<div class="chat-row__meta"><span class="chat-row__time">' + (last ? FT.fmtListTime(last.createdAt) : '') + '</span>' +
          (unread ? '<span class="unread-badge">' + (unread > 99 ? '99+' : unread) + '</span>' : '') +
        '</div></button></li>';
    }).join('');

    const tools =
      '<div class="chats-tools">' +
        '<button class="new-room-btn" type="button" data-act="new-room">' +
          '<span class="new-room-btn__plus" aria-hidden="true">＋</span> 새 톡방</button>' +
      '</div>';
    const restore = FT.hasGroupRoom() ? '' :
      '<button class="room-restore" type="button" data-act="restore-family-room">' +
        '<span class="room-restore__ico" aria-hidden="true">🏠</span>' +
        '<span class="room-restore__body"><b>우리 가족 단톡방이 없어요</b>' +
          '<span>눌러서 다시 만들기 — 가족 전원이 함께 들어와요</span></span>' +
      '</button>';
    const empty = rooms.length ? '<ul class="chat-list">' + rows + '</ul>' :
      '<div class="room-empty">' +
        '<b>아직 대화방이 없어요</b>' +
        '<p>카톡처럼 새 톡방을 만들어<br>가족과 대화를 시작해 보세요.</p>' +
        '<button class="btn btn--primary" type="button" data-act="new-room">＋ 새 톡방 만들기</button>' +
      '</div>';
    return '<div class="chats-view">' + tools + restore + empty + '</div>';
  }

  const ALBUM_FILTERS = [['all', '전체'], ['photo', '사진'], ['file', '파일'], ['link', '링크']];

  function albumFilterChips() {
    const counts = {
      all: FT.photos().length + FT.filesOf().length + FT.linksOf().length,
      photo: FT.photos().length, file: FT.filesOf().length, link: FT.linksOf().length
    };
    return '<div class="album-filters">' + ALBUM_FILTERS.map(function (f) {
      return '<button class="chip' + (albumFilter === f[0] ? ' is-active' : '') + '" type="button" ' +
        'data-act="album-filter" data-id="' + f[0] + '" aria-pressed="' + (albumFilter === f[0]) + '">' +
        f[1] + '<span>' + counts[f[0]] + '</span></button>';
    }).join('') + '</div>';
  }

  function photoGridHTML(photos) {
    if (!photos.length) return '';
    let html = '<div class="album-grid">';
    let lastDay = '';
    photos.forEach(function (m) {
      const day = new Date(m.createdAt).toDateString();
      if (day !== lastDay) {
        html += '<div class="album-date">' + FT.fmtDateDivider(m.createdAt) + '</div>';
        lastDay = day;
      }
      const sender = memberById(m.senderId);
      html += '<button class="album-cell" type="button" data-act="open-photo" data-id="' + m.id + '" aria-label="사진 크게 보기">' +
        '<img src="' + esc(m.image) + '" alt="가족 사진" loading="lazy">' +
        '<span class="album-cell__tag">' + esc(sender ? sender.name : '') + '</span></button>';
    });
    return html + '</div>';
  }

  function shareRowHTML(m, kind) {
    const sender = memberById(m.senderId);
    const when = FT.fmtShortDate(m.createdAt).slice(5) + ' ' + FT.fmtTime(m.createdAt);
    const who = sender ? sender.name : '가족';
    const del = '<button class="share-del" type="button" data-act="del-share" data-id="' + m.id + '" aria-label="목록에서 삭제">🗑</button>';
    if (kind === 'link') {
      const l = m.link || {};
      return '<li class="share-line"><a class="share-row" href="' + esc(l.url || '#') + '" target="_blank" rel="noopener noreferrer">' +
        '<span class="share-row__badge is-' + esc(l.platform || 'web') + '">' + esc(l.label || '웹 링크') + '</span>' +
        '<span class="share-row__body"><b>' + esc(m.text || l.domain || '공유한 링크') + '</b>' +
        '<em>' + esc(l.domain || '') + ' · ' + esc(who) + ' · ' + esc(when) + '</em></span>' +
        '<span class="share-row__ico">' + ICON.link + '</span></a>' + del + '</li>';
    }
    const f = m.file || {};
    const ext = ((f.name || '').split('.').pop() || 'FILE').toUpperCase().slice(0, 5);
    const inner = '<span class="share-row__badge is-file">' + esc(ext) + '</span>' +
      '<span class="share-row__body"><b>' + esc(f.name || '파일') + '</b>' +
      '<em>' + esc(FT.fmtBytes(f.size)) + ' · ' + esc(who) + ' · ' + esc(when) + '</em></span>' +
      '<span class="share-row__ico">' + ICON.download + '</span>';
    if (!m.fileData) {
      if (f.chunked) {
        return '<li class="share-line"><button type="button" class="share-row" data-file-id="' + esc(m.id) + '" data-file-name="' +
          esc(f.name || 'family-file') + '" data-file-size="' + (Number(f.size) || 0) + '">' + inner + '</button>' + del + '</li>';
      }
      return '<li class="share-line"><div class="share-row is-void">' + inner + '</div>' + del + '</li>';
    }
    return '<li class="share-line"><a class="share-row" href="' + esc(m.fileData) + '" download="' + esc(f.name || 'family-file') + '">' + inner + '</a>' + del + '</li>';
  }

  function shareListHTML(list, kind, heading) {
    if (!list.length) return '';
    return '<div class="album-share">' + (heading ? '<h3 class="section-title">' + heading + '<span>' + list.length + '</span></h3>' : '') +
      '<ul class="share-list">' + list.map(function (m) { return shareRowHTML(m, kind); }).join('') + '</ul></div>';
  }

  function albumHTML() {
    const photos = FT.photos();
    const files = FT.filesOf();
    const links = FT.linksOf();
    let body = '';
    if (albumFilter === 'photo' || albumFilter === 'all') body += photoGridHTML(photos);
    if (albumFilter === 'file' || albumFilter === 'all') {
      body += shareListHTML(files, 'file', albumFilter === 'all' && photos.length ? '공유한 파일' : '');
    }
    if (albumFilter === 'link' || albumFilter === 'all') {
      body += shareListHTML(links, 'link', albumFilter === 'all' && photos.length ? '공유한 링크' : '');
    }
    if (!body) {
      const msg = albumFilter === 'photo' ? '아직 앨범에 사진이 없어요.<br>채팅방에서 사진을 보내면 여기에 모입니다.'
        : albumFilter === 'file' ? '공유한 파일이 없어요.<br>+ 메뉴에서 파일을 보내 보세요.'
          : albumFilter === 'link' ? '공유한 링크가 없어요.<br>인스타·블로그 링크를 보내면 여기에 모입니다.'
            : '아직 모아둔 사진·파일·링크가 없어요.';
      body = '<div class="list-empty" style="padding:44px 20px 20px">' + msg + '</div>';
    }
    return '<div class="album-view">' + albumFilterChips() + body + '</div>';
  }

  /* =========================================================
     페이 탭
     ========================================================= */
  function payHTML() {
    const me = FT.me();
    if (!me) return '';
    const balance = FT.payBalance(me.id);
    const month = FT.payMonthSummary(me.id);
    const account = FT.payAccountOf(me.id);
    const rows = FT.payTransactions(me.id, payFilter);
    const filters = [['all', '전체'], ['in', '입금'], ['out', '출금'], ['split', '정산']];

    const list = rows.length
      ? '<ul class="pay-list">' + rows.map(payRowHTML).join('') + '</ul>'
      : '<div class="list-empty" style="padding:24px 12px 8px">' +
        (payFilter === 'all' ? '아직 페이 기록이 없어요.<br>용돈 봉투를 보내 보세요 💛' : '해당하는 내역이 없어요.') + '</div>';

    return '<div class="pay-view">' +
      '<p class="pay-legal">' + ICON.pay + '<span>가족톡 페이는 실제 원화 충전·전자금융거래가 아닌 <b>가족 용돈·정산 기록부</b>예요. 실제 돈은 토스·계좌이체로 직접 보내요.</span></p>' +

      '<section class="pay-hero">' +
        '<div class="pay-hero__top"><span>내 가족 페이 잔액</span>' +
          '<span class="pay-hero__me">' + esc(me.name) + ' · ' + esc(me.role) + '</span></div>' +
        '<div class="pay-hero__amount ' + (balance < 0 ? 'is-minus' : 'is-plus') + '">' +
          (balance > 0 ? '+' : balance < 0 ? '-' : '') + FT.fmtWon(Math.abs(balance)) + '<span>원</span></div>' +
        '<div class="pay-hero__month">' +
          '<div><span>이번 달 받은 돈</span><b class="is-plus">+' + FT.fmtWon(month.received) + '원</b></div>' +
          '<div><span>이번 달 보낸 돈</span><b class="is-minus">-' + FT.fmtWon(month.sent) + '원</b></div>' +
        '</div>' +
      '</section>' +

      '<section class="pay-account">' +
        '<div class="pay-account__body">' +
          '<p class="pay-account__label">내 송금 계좌</p>' +
          '<p class="pay-account__value' + (account ? '' : ' is-empty') + '">' +
            (account
              ? esc(FT.accountLabel(account)) + (account.holder ? ' · ' + esc(account.holder) : '')
              : '아직 등록하지 않았어요') +
          '</p></div>' +
        '<div class="pay-account__btns">' +
          (account ? '<button class="btn btn--ghost btn--sm" type="button" data-act="copy-my-account">복사</button>' : '') +
          '<button class="btn btn--primary btn--sm" type="button" data-act="open-account">' +
            (account ? '변경' : '등록') + '</button>' +
        '</div>' +
      '</section>' +

      '<div class="pay-actions">' +
        '<button class="pay-action" type="button" data-act="open-allowance"><span class="pay-action__ico">🎁</span>' +
          '<b>용돈 보내기</b><em>봉투로 보내기</em></button>' +
        '<button class="pay-action" type="button" data-act="open-mission"><span class="pay-action__ico">🧹</span>' +
          '<b>미션·심부름</b><em>정산하기</em></button>' +
        '<button class="pay-action" type="button" data-act="open-split"><span class="pay-action__ico">🧾</span>' +
          '<b>N빵 정산</b><em>요청하기</em></button>' +
      '</div>' +

      '<div class="pay-history-head"><h3 class="section-title">거래 내역</h3>' +
        '<div class="pay-filters">' + filters.map(function (f) {
          return '<button class="chip' + (payFilter === f[0] ? ' is-active' : '') + '" type="button" ' +
            'data-act="pay-filter" data-id="' + f[0] + '" aria-pressed="' + (payFilter === f[0]) + '">' + f[1] + '</button>';
        }).join('') + '</div></div>' +
      list +
      '</div>';
  }

  function payRowHTML(row) {
    const e = row.entry;
    const meId = FT.myId();
    let emoji = '🎁';
    let title = '';
    let detail = '';
    if (e.kind === 'allowance') {
      const other = memberById(e.fromId === meId ? e.toId : e.fromId);
      emoji = e.fromId === meId ? '🎁' : '💛';
      title = (e.fromId === meId ? '보낸 용돈' : '받은 용돈') + (other ? ' · ' + other.name : '');
    } else if (e.kind === 'mission') {
      const other = memberById(e.fromId === meId ? e.toId : e.fromId);
      emoji = '🧹';
      title = '미션 보상' + (other ? ' · ' + other.name : '');
    } else {
      const parts = e.participants || [];
      const paid = parts.filter(function (p) { return p.paidAt; }).length;
      emoji = '🧾';
      title = 'N빵 정산 · ' + parts.length + '명 · 총 ' + FT.fmtWon(e.total) + '원';
      detail = '정산 ' + paid + '/' + parts.length;
    }
    const when = FT.fmtShortDate(e.createdAt).slice(5);
    const amount = row.amount;
    const amountHTML = amount === 0
      ? '<span class="pay-item__amount is-zero">—</span>'
      : '<span class="pay-item__amount ' + (amount > 0 ? 'is-plus' : 'is-minus') + '">' +
        (amount > 0 ? '+' : '-') + FT.fmtWon(Math.abs(amount)) + '원</span>';
    const acts = '<div class="pay-item__acts">' +
      '<button class="mini-act" type="button" data-act="pay-edit" data-id="' + e.id + '" aria-label="수정">✏️</button>' +
      '<button class="mini-act is-del" type="button" data-act="pay-del" data-id="' + e.id + '" aria-label="삭제">🗑</button>' +
      '</div>';
    return '<li class="pay-item"><span class="pay-item__ico">' + emoji + '</span>' +
      '<div class="pay-item__body"><b>' + esc(title) + '</b><p>' +
        esc(e.memo || '') + (detail ? ' · ' + esc(detail) : '') + ' · ' + esc(when) +
        (e.kind === 'mission' && e.missionId ? ' · <button class="mini-link" type="button" data-act="open-mission">미션에서</button>' : '') + '</p></div>' +
      amountHTML + acts + '</li>';
  }

  /* ---------------- 페이 기록 수정 시트 ---------------- */
  function openPayEditSheet(entryId) {
    const entry = FT.payEntry(entryId);
    if (!entry) { toast('내역을 찾을 수 없어요'); return; }
    payEditId = entryId;
    $('#pay-edit-title').textContent = entry.kind === 'split' ? '✏️ N빵 정산 수정'
      : entry.kind === 'mission' ? '✏️ 미션 보상 수정' : '✏️ 용돈 기록 수정';
    el.payedBody.innerHTML = payEditSheetHTML(entry);
    openSheet(el.payedSheet);
  }
  function payEditSheetHTML(entry) {
    if (entry.kind === 'split') {
      const parts = entry.participants || [];
      return '<p class="pay-form__note" style="margin-top:0">총액과 메모를 고치면 참여 가족 ' + parts.length +
          '명의 금액이 다시 나뉘어요. 이미 ‘정산 완료’한 사람은 그대로예요.</p>' +
        '<div class="pay-form__group">' +
          '<p class="pay-form__label">총액</p>' +
          '<input id="pay-edit-amount" class="pay-input" type="number" min="100" step="100" inputmode="numeric" value="' +
            (entry.total || '') + '" aria-label="정산 총액">' +
          '<p class="pay-form__label">메모</p>' +
          '<input id="pay-edit-memo" class="pay-input" type="text" maxlength="60" value="' + esc(entry.memo || '') + '" aria-label="메모">' +
        '</div>' +
        '<p class="pay-form__sum">1인당 <b id="pay-edit-sum">' + FT.fmtWon(Math.round((entry.total || 0) / Math.max(1, parts.length))) + '원</b></p>' +
        '<button class="btn btn--primary pay-submit" type="button" data-act="save-pay-edit">저장</button>';
    }
    return '<p class="pay-form__note" style="margin-top:0">금액과 메모를 고칠 수 있어요. 채팅방 카드에도 같이 반영돼요.</p>' +
      '<div class="pay-form__group">' +
        '<p class="pay-form__label">금액</p>' +
        '<input id="pay-edit-amount" class="pay-input" type="number" min="100" step="100" inputmode="numeric" value="' +
          (entry.amount || '') + '" aria-label="금액">' +
        '<p class="pay-form__label">메모</p>' +
        '<input id="pay-edit-memo" class="pay-input" type="text" maxlength="60" value="' + esc(entry.memo || '') + '" aria-label="메모">' +
      '</div>' +
      '<button class="btn btn--primary pay-submit" type="button" data-act="save-pay-edit">저장</button>';
  }
  function submitPayEdit() {
    if (!payEditId) return;
    const amountEl = $('#pay-edit-amount');
    const memoEl = $('#pay-edit-memo');
    const entry = FT.payEntry(payEditId);
    if (!entry) { closeSheets(); return; }
    const patch = { memo: memoEl ? memoEl.value : entry.memo };
    if (amountEl) patch[entry.kind === 'split' ? 'total' : 'amount'] = amountEl.value;
    const res = entry.kind === 'split' ? FT.updateSplit(payEditId, patch) : FT.updatePayEntry(payEditId, patch);
    if (!res.ok) { toast(res.error); return; }
    closeSheets();
    toast('페이 내역을 고쳤어요');
    if (currentTab === 'pay') renderView();
    if (currentRoomId) renderMessages(false);
  }

  /* ---------------- 페이 시트 ---------------- */
  function openAllowanceSheet(opts) {
    const o = opts || {};
    const others = FT.state.members.filter(function (m) { return m.id !== FT.myId(); });
    allowanceForm = {
      toId: o.toId || (others[0] ? others[0].id : null),
      amount: o.amount || 5000,
      memo: o.memo || '',
      room: o.room || 'group'
    };
    el.allowanceBody.innerHTML = allowanceSheetHTML();
    openSheet(el.allowanceSheet);
  }

  function allowanceSheetHTML() {
    const me = FT.myId();
    const others = FT.state.members.filter(function (m) { return m.id !== me; });
    const picks = others.map(function (m) {
      return '<button class="pay-chip pay-chip--person' + (allowanceForm.toId === m.id ? ' is-active' : '') + '" type="button" ' +
        'data-pick="to" data-id="' + m.id + '">' + avatarHTML(m, 'avatar--xs') + '<span>' + esc(m.name) + '</span>' +
        '<em>' + esc(m.role) + '</em></button>';
    }).join('');
    const quick = [1000, 5000, 10000].map(function (v) {
      return '<button class="pay-chip' + (allowanceForm.amount === v ? ' is-active' : '') + '" type="button" ' +
        'data-amount="' + v + '">' + FT.fmtWon(v) + '원</button>';
    }).join('');
    const memos = ['생일 축하해 🎂', '심부름 고마워', '용돈이야 💛'];
    const memoChips = memos.map(function (t) {
      return '<button class="pay-chip' + (allowanceForm.memo === t ? ' is-active' : '') + '" type="button" ' +
        'data-memo="' + esc(t) + '">' + esc(t) + '</button>';
    }).join('');
    const to = memberById(allowanceForm.toId);

    return '<div class="pay-form__group">' +
        '<p class="pay-form__label">받는 가족</p><div class="pay-chips">' + picks + '</div></div>' +
      '<div class="pay-form__group">' +
        '<p class="pay-form__label">금액</p><div class="pay-chips">' + quick + '</div>' +
        '<input id="allow-amount" class="pay-input" type="number" min="100" step="100" inputmode="numeric" ' +
          'value="' + (allowanceForm.amount || '') + '" placeholder="금액 직접 입력 (원)" aria-label="보낼 금액">' +
      '</div>' +
      '<div class="pay-form__group">' +
        '<p class="pay-form__label">메시지 <span>선택</span></p><div class="pay-chips">' + memoChips + '</div>' +
        '<input id="allow-memo" class="pay-input" type="text" maxlength="60" value="' + esc(allowanceForm.memo) + '" ' +
          'placeholder="봉투에 같이 보낼 한마디" aria-label="봉투 메시지">' +
      '</div>' +
      '<div class="pay-form__group">' +
        '<p class="pay-form__label">보낼 대화방</p><div class="pay-chips">' +
          '<button class="pay-chip' + (allowanceForm.room === 'group' ? ' is-active' : '') + '" type="button" data-room="group">👨‍👩‍👧‍👦 우리 가족 단톡방</button>' +
          '<button class="pay-chip' + (allowanceForm.room === 'direct' ? ' is-active' : '') + '" type="button" data-room="direct">1:1 대화</button>' +
        '</div></div>' +
      '<p class="pay-form__sum">' + (to ? '<b>' + esc(to.name) + '</b>에게 ' : '') +
        '<b>' + FT.fmtWon(allowanceForm.amount) + '원</b> 봉투를 보내요</p>' +
      '<p class="pay-form__note">앱 안에서는 기록만 남아요. 실제 돈은 봉투 카드의 계좌·토스 버튼으로 보내 주세요.</p>' +
      '<button class="btn btn--primary pay-submit" type="button" data-act="send-allowance">💌 봉투 보내기</button>';
  }

  function readAllowanceInputs() {
    const amountEl = $('#allow-amount');
    if (amountEl) allowanceForm.amount = Number(String(amountEl.value).replace(/[^0-9]/g, '')) || 0;
    const memoEl = $('#allow-memo');
    if (memoEl) allowanceForm.memo = memoEl.value;
  }

  function refreshAllowanceSum() {
    readAllowanceInputs();
    const to = memberById(allowanceForm.toId);
    const sum = el.allowanceBody.querySelector('.pay-form__sum');
    if (sum) {
      sum.innerHTML = (to ? '<b>' + esc(to.name) + '</b>에게 ' : '') +
        '<b>' + FT.fmtWon(allowanceForm.amount) + '원</b> 봉투를 보내요';
    }
  }

  function submitAllowance() {
    readAllowanceInputs();
    const roomId = allowanceForm.room === 'direct' && allowanceForm.toId
      ? (FT.getDirectRoom(allowanceForm.toId) || {}).id : null;
    const res = FT.sendAllowance({
      toId: allowanceForm.toId, amount: allowanceForm.amount, memo: allowanceForm.memo, roomId: roomId
    });
    if (!res.ok) { toast(res.error); return; }
    const to = memberById(allowanceForm.toId);
    const amount = allowanceForm.amount;
    closeSheets();
    toast((to ? to.name : '가족') + '에게 ' + FT.fmtWon(amount) + '원 봉투를 보냈어요');
    allowanceForm = { toId: null, amount: 0, memo: '', room: 'group' };
    if (currentTab !== 'pay') renderView();
  }

  function openMissionSheet() {
    missionEditId = null;
    el.missionBody.innerHTML = missionSheetHTML();
    openSheet(el.missionSheet);
  }

  function missionSheetHTML() {
    const me = FT.myId();
    const open = FT.missionsOf('open');
    const done = FT.missionsOf('done').slice(0, 5);
    const row = function (m) {
      const who = memberById(m.assigneeId);
      const by = memberById(m.createdBy);
      return '<li class="mission-row' + (m.status === 'done' ? ' is-done' : '') + ' data-id="' + m.id + '">' +
        '<div class="mission-row__body"><b>' + esc(m.title) + '</b>' +
        '<p>' + esc(who ? who.name : '가족') + ' · ' + FT.fmtWon(m.reward) + '원' +
          (by ? ' · ' + esc(by.name) + ' 등록' : '') + '</p>' +
        (m.status === 'done' ? '' :
          '<div class="row-acts">' +
            '<button class="mini-act" type="button" data-act="mission-edit" data-id="' + m.id + '" aria-label="미션 수정">✏️</button>' +
            '<button class="mini-act is-del" type="button" data-act="mission-del" data-id="' + m.id + '" aria-label="미션 삭제">🗑</button>' +
          '</div>') +
        '</div>' +
        (m.status === 'done'
          ? '<span class="mission-row__done">지급 완료 ✓</span>'
          : '<button class="btn btn--primary btn--sm" type="button" data-act="done-mission" data-id="' + m.id + '">완료 → 지급</button>') +
        '</li>';
    };
    const picks = FT.state.members.filter(function (m) { return m.id !== me; }).map(function (m) {
      return '<button class="pay-chip pay-chip--person' + (missionForm.assigneeId === m.id ? ' is-active' : '') + '" type="button" ' +
        'data-pick="assignee" data-id="' + m.id + '">' + avatarHTML(m, 'avatar--xs') + '<span>' + esc(m.name) + '</span></button>';
    }).join('');
    const editing = !!missionEditId;

    return '<div class="pay-form__group">' +
        '<p class="pay-form__label">진행 중인 미션 <span>' + open.length + '개</span></p>' +
        (open.length ? '<ul class="mission-list">' + open.map(row).join('') + '</ul>'
          : '<p class="pay-form__note">진행 중인 미션이 없어요. 아래에서 등록해 보세요.</p>') +
      '</div>' +
      '<div class="pay-form__group">' +
        '<p class="pay-form__label">' + (editing ? '미션 수정' : '새 미션 등록') + '</p>' +
        '<input id="mission-title" class="pay-input" type="text" maxlength="30" value="' + esc(missionForm.title) + '" ' +
          'placeholder="예: 설거지 / 분리수거 / 숙제 완료" aria-label="미션 이름">' +
        '<div class="pay-chips" style="margin-top:8px">' + [1000, 2000, 3000, 5000].map(function (v) {
          return '<button class="pay-chip' + (missionForm.reward === v ? ' is-active' : '') + '" type="button" data-reward="' + v + '">' + FT.fmtWon(v) + '원</button>';
        }).join('') + '</div>' +
        '<input id="mission-reward" class="pay-input" type="number" min="100" step="100" inputmode="numeric" ' +
          'value="' + (missionForm.reward || '') + '" placeholder="보상 금액 (원)" aria-label="미션 보상">' +
        '<p class="pay-form__label" style="margin-top:12px">담당 가족</p><div class="pay-chips">' + picks + '</div>' +
        '<button class="btn btn--primary pay-submit" type="button" data-act="add-mission">' +
          (editing ? '수정 저장' : '미션 등록') + '</button>' +
        (editing ? '<button class="btn btn--ghost pay-submit" type="button" data-act="mission-cancel-edit">수정 취소</button>' : '') +
      '</div>' +
      (done.length ? '<div class="pay-form__group"><p class="pay-form__label">최근 지급</p>' +
        '<ul class="mission-list">' + done.map(row).join('') + '</ul></div>' : '');
  }

  function readMissionInputs() {
    const titleEl = $('#mission-title');
    if (titleEl) missionForm.title = titleEl.value;
    const rewardEl = $('#mission-reward');
    if (rewardEl) missionForm.reward = Number(String(rewardEl.value).replace(/[^0-9]/g, '')) || 0;
  }

  function submitMission() {
    readMissionInputs();
    const payload = {
      title: missionForm.title,
      reward: missionForm.reward,
      assigneeId: missionForm.assigneeId || (FT.state.members.find(function (m) { return m.id !== FT.myId(); }) || {}).id
    };
    const res = missionEditId ? FT.updateMission(missionEditId, payload) : FT.addMission(payload);
    if (!res.ok) { toast(res.error); return; }
    const edited = !!missionEditId;
    missionEditId = null;
    missionForm = { assigneeId: null, reward: 0, title: '' };
    el.missionBody.innerHTML = missionSheetHTML();
    toast(edited ? '미션을 고쳤어요' : '미션을 등록했어요. 완료하면 바로 지급돼요');
    if (currentTab === 'pay') renderView();
  }

  function openSplitSheet(opts) {
    const o = opts || {};
    const memberIds = FT.state.members.map(function (m) { return m.id; });
    const ids = (o.ids && o.ids.length) ? o.ids : (splitForm.ids.length ? splitForm.ids : memberIds);
    splitForm = {
      total: o.total != null ? o.total : (splitForm.total || 0),
      ids: ids,
      memo: o.memo != null ? o.memo : (splitForm.memo || '')
    };
    el.splitBody.innerHTML = splitSheetHTML();
    openSheet(el.splitSheet);
  }

  function splitSheetHTML() {
    const me = FT.myId();
    const ids = splitForm.ids;
    const n = ids.length;
    const total = splitForm.total;
    const per = n ? Math.round(total / n) : 0;
    const people = FT.state.members.map(function (m) {
      const on = ids.indexOf(m.id) >= 0;
      return '<button class="pay-chip pay-chip--person' + (on ? ' is-active' : '') + '" type="button" ' +
        'data-pick="split" data-id="' + m.id + '" aria-pressed="' + on + '">' + avatarHTML(m, 'avatar--xs') +
        '<span>' + esc(m.name) + '</span>' + (m.id === me ? '<em>나</em>' : '') + '</button>';
    }).join('');

    return '<div class="pay-form__group">' +
        '<p class="pay-form__label">총액</p><div class="pay-chips">' +
          [10000, 30000, 50000].map(function (v) {
            return '<button class="pay-chip' + (total === v ? ' is-active' : '') + '" type="button" data-total="' + v + '">' + FT.fmtWon(v) + '원</button>';
          }).join('') + '</div>' +
        '<input id="split-total" class="pay-input" type="number" min="100" step="100" inputmode="numeric" ' +
          'value="' + (total || '') + '" placeholder="총액 직접 입력 (원)" aria-label="정산 총액">' +
        '<input id="split-memo" class="pay-input" type="text" maxlength="60" value="' + esc(splitForm.memo) + '" ' +
          'placeholder="무슨 비용인가요? (예: 피자값)" aria-label="정산 메모">' +
      '</div>' +
      '<div class="pay-form__group">' +
        '<p class="pay-form__label">참여 가족 <span>' + n + '명</span></p><div class="pay-chips">' + people + '</div>' +
      '</div>' +
      '<p class="pay-form__sum">' + n + '명이 나눠서 <b>1인당 ' + FT.fmtWon(per) + '원</b></p>' +
      '<p class="pay-form__note">단톡방에 정산 봉투를 보내면 각자 ‘정산 완료’를 체크할 수 있어요.</p>' +
      '<button class="btn btn--primary pay-submit" type="button" data-act="send-split">🧾 정산 봉투 보내기</button>';
  }

  function readSplitInputs() {
    const totalEl = $('#split-total');
    if (totalEl) splitForm.total = Number(String(totalEl.value).replace(/[^0-9]/g, '')) || 0;
    const memoEl = $('#split-memo');
    if (memoEl) splitForm.memo = memoEl.value;
  }

  function refreshSplitSum() {
    readSplitInputs();
    const n = splitForm.ids.length;
    const per = n ? Math.round(splitForm.total / n) : 0;
    const sum = el.splitBody.querySelector('.pay-form__sum');
    if (sum) sum.innerHTML = n + '명이 나눠서 <b>1인당 ' + FT.fmtWon(per) + '원</b>';
  }

  function submitSplit() {
    readSplitInputs();
    const res = FT.createSplit({ total: splitForm.total, participantIds: splitForm.ids, memo: splitForm.memo });
    if (!res.ok) { toast(res.error); return; }
    closeSheets();
    toast('N빵 정산 봉투를 보냈어요 · 1인당 ' + FT.fmtWon(Math.round(splitForm.total / splitForm.ids.length)) + '원');
    splitForm = { total: 0, ids: [], memo: '' };
    if (currentTab !== 'pay') renderView();
  }

  function openAccountSheet() {
    const acc = FT.payAccountOf(FT.myId());
    accountForm = acc
      ? { type: acc.type, bank: acc.bank || '국민은행', number: acc.number || '', holder: acc.holder || '', url: acc.url || '' }
      : { type: 'bank', bank: '국민은행', number: '', holder: '', url: '' };
    el.accountBody.innerHTML = accountSheetHTML();
    openSheet(el.accountSheet);
  }

  function accountSheetHTML() {
    const me = FT.me();
    const banks = ['국민은행', '신한은행', '카카오뱅크', '토스뱅크', '우리은행', '하나은행', '농협', '기업은행'];
    const isBank = accountForm.type === 'bank';
    return '<p class="pay-form__note" style="margin-top:0">내 계좌나 토스 링크를 등록해 두면, 가족이 봉투 카드에서 바로 송금할 수 있어요. (기록에만 저장되는 정보예요)</p>' +
      '<div class="pay-form__group">' +
        '<p class="pay-form__label">송금 방식</p><div class="pay-chips">' +
          '<button class="pay-chip' + (isBank ? ' is-active' : '') + '" type="button" data-type="bank">🏦 계좌번호</button>' +
          '<button class="pay-chip' + (!isBank ? ' is-active' : '') + '" type="button" data-type="toss">💙 토스 송금 링크</button>' +
        '</div></div>' +
      (isBank
        ? '<div class="pay-form__group">' +
            '<p class="pay-form__label">은행</p>' +
            '<select id="acc-bank" class="pay-input" aria-label="은행">' + banks.map(function (b) {
              return '<option' + (accountForm.bank === b ? ' selected' : '') + '>' + b + '</option>';
            }).join('') + '</select>' +
            '<input id="acc-number" class="pay-input" type="text" inputmode="numeric" maxlength="30" value="' + esc(accountForm.number) + '" placeholder="계좌번호 (숫자만)" aria-label="계좌번호">' +
            '<input id="acc-holder" class="pay-input" type="text" maxlength="20" value="' + esc(accountForm.holder || (me ? me.name : '')) + '" placeholder="예금주" aria-label="예금주">' +
          '</div>'
        : '<div class="pay-form__group">' +
            '<p class="pay-form__label">토스 송금 링크</p>' +
            '<input id="acc-url" class="pay-input" type="url" inputmode="url" maxlength="200" value="' + esc(accountForm.url) + '" placeholder="https://toss.me/내아이디" aria-label="토스 송금 링크">' +
            '<p class="pay-form__note">토스 앱 → 받기 → 링크 복사로 만든 주소를 붙여넣어 주세요.</p>' +
          '</div>') +
      '<button class="btn btn--primary pay-submit" type="button" data-act="save-account">저장</button>' +
      (FT.payAccountOf(FT.myId())
        ? '<button class="btn btn--ghost pay-submit" type="button" data-act="clear-account">등록 삭제</button>' : '');
  }

  function readAccountInputs() {
    const bankEl = $('#acc-bank');
    if (bankEl) accountForm.bank = bankEl.value;
    const numEl = $('#acc-number');
    if (numEl) accountForm.number = numEl.value;
    const holderEl = $('#acc-holder');
    if (holderEl) accountForm.holder = holderEl.value;
    const urlEl = $('#acc-url');
    if (urlEl) accountForm.url = urlEl.value;
  }

  function submitAccount() {
    readAccountInputs();
    const res = FT.savePayAccount({
      type: accountForm.type, bank: accountForm.bank, number: accountForm.number,
      holder: accountForm.holder, url: accountForm.url
    });
    if (!res.ok) { toast(res.error); return; }
    closeSheets();
    toast('송금 계좌를 저장했어요');
    if (currentTab === 'pay') renderView();
    refreshSettings();
  }

  /* ---------------- 봉투 카드 ---------------- */
  function payCardHTML(m) {
    const payload = m.pay || {};
    const entry = FT.payEntry(payload.entryId);
    const kind = (entry && entry.kind) || payload.kind || 'allowance';
    const meId = FT.myId();
    const headLabel = kind === 'split' ? '🧾 N빵 정산' : kind === 'mission' ? '🧹 미션 보상' : '💌 가족 페이';
    const memo = (entry && entry.memo) || m.text || payload.memo || '';
    if (!entry) {
      return '<div class="pay-card is-void"><div class="pay-card__head">' + headLabel + '</div>' +
        '<p class="pay-card__memo">' + esc(memo || '정산 항목을 찾을 수 없어요') + '</p></div>';
    }
    const to = memberById(entry.toId);
    const from = memberById(entry.fromId);
    let body = '';

    if (kind === 'split') {
      const parts = entry.participants || [];
      const paid = parts.filter(function (p) { return p.paidAt; }).length;
      body = '<div class="pay-card__head">' + headLabel + '<em>' + paid + '/' + parts.length + ' 정산</em></div>' +
        '<div class="pay-card__amount">' + FT.fmtWon(entry.total) + '<span>원</span><em>총액</em></div>' +
        (memo ? '<p class="pay-card__memo">' + esc(memo) + '</p>' : '') +
        '<ul class="pay-card__people">' + parts.map(function (p) {
          const who = memberById(p.memberId);
          const mine = p.memberId === meId;
          return '<li class="pay-person' + (p.paidAt ? ' is-paid' : '') + '">' +
            '<span>' + esc(who ? who.name : '가족') + (mine ? ' (나)' : '') + '</span>' +
            '<b>' + FT.fmtWon(p.amount) + '원</b>' +
            (p.paidAt ? '<i>완료 ✓</i>'
              : mine ? '<button class="pay-person__btn" type="button" data-pay-act="settle" data-entry="' + entry.id + '">정산 완료</button>'
              : '<i class="is-wait">대기</i>') +
            '</li>';
        }).join('') + '</ul>' +
        '<p class="pay-card__foot">' + esc(from ? from.name : '보낸 사람') + '이 걷는 정산이에요</p>' +
        payTransferHTML(entry, kind);
    } else {
      const mine = m.senderId === meId;
      body = '<div class="pay-card__head">' + headLabel + '<em>' + (mine ? '내가 보냄' : (from ? from.name : '가족')) + '</em></div>' +
        '<div class="pay-card__amount">' + FT.fmtWon(entry.amount) + '<span>원</span></div>' +
        (memo ? '<p class="pay-card__memo">' + esc(memo) + '</p>' : '') +
        '<p class="pay-card__foot">' + (to ? to.name + '에게' : '가족에게') + ' · ' + FT.fmtShortDate(entry.createdAt) +
          (entry.transferredAt ? ' · <b class="is-done">송금 완료 ✓</b>' : '') + '</p>' +
        payTransferHTML(entry, kind) +
        (!entry.transferredAt && entry.fromId === meId
          ? '<button class="pay-card__check" type="button" data-pay-act="mark-transferred" data-entry="' + entry.id + '">실제 송금 완료 체크</button>' : '');
    }
    return '<div class="pay-card">' + body + '</div>';
  }

  function payTransferHTML(entry, kind) {
    const targetId = kind === 'split' ? entry.fromId : entry.toId;
    const target = memberById(targetId);
    const acc = FT.payAccountOf(targetId);
    const iAmTarget = targetId === FT.myId();
    if (!acc) {
      return '<div class="pay-card__transfer is-empty">' +
        '<p class="pay-card__label">실제 송금</p>' +
        '<p class="pay-card__hint">' + esc(target ? target.name : '받는 분') + '님이 아직 계좌/토스 링크를 등록하지 않았어요.</p>' +
        '<button class="pay-card__linkbtn" type="button" data-pay-act="open-account">설정에서 계좌/토스 링크 등록하기</button>' +
        '</div>';
    }
    const label = kind === 'split' ? '걷는 사람 계좌' : '받는 사람 계좌';
    const buttons = acc.type === 'toss'
      ? '<a class="pay-card__link" href="' + esc(acc.url) + '" target="_blank" rel="noopener noreferrer" data-pay-act="open-toss">토스로 송금</a>'
      : '<button class="pay-card__link" type="button" data-pay-act="copy-account" data-acc="' + esc(acc.number) + '">계좌번호 복사</button>';
    return '<div class="pay-card__transfer">' +
      '<p class="pay-card__label">실제 송금 · ' + label + (iAmTarget ? ' (내 계좌)' : '') + '</p>' +
      '<p class="pay-card__acc"><b>' + esc(acc.type === 'toss' ? '토스' : acc.bank) + '</b> ' +
        esc(acc.type === 'toss' ? acc.url.replace(/^https?:\/\//, '') : acc.number) +
        (acc.holder ? ' <span>' + esc(acc.holder) + '</span>' : '') + '</p>' +
      '<div class="pay-card__btns">' + buttons + '</div></div>';
  }

  function handlePayAction(btn) {
    const act = btn.getAttribute('data-pay-act');
    if (act === 'copy-account') {
      copyText(btn.getAttribute('data-acc') || '');
    } else if (act === 'open-account') {
      closeSheets();
      setTimeout(openAccountSheet, 60);
    } else if (act === 'mark-transferred') {
      const res = FT.markTransferred(btn.getAttribute('data-entry'));
      toast(res.ok ? '실제 송금 완료로 표시했어요' : res.error);
    } else if (act === 'settle') {
      const res = FT.markSplitPaid(btn.getAttribute('data-entry'), FT.myId());
      toast(res.ok ? '정산 완료로 체크했어요' : res.error);
    } else if (act === 'open-toss') {
      const url = btn.getAttribute('href') || '';
      if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
        const opened = Date.now();
        window.location.href = 'supertoss://';
        setTimeout(function () {
          if (Date.now() - opened < 1800) window.open(url, '_blank', 'noopener');
        }, 900);
      }
    }
  }

  /* ---------------- 링크·파일 카드 ---------------- */
  function linkCardHTML(m) {
    const l = m.link || {};
    const platform = l.platform || 'web';
    const label = l.label || '웹 링크';
    return '<a class="link-card" href="' + esc(l.url || '#') + '" target="_blank" rel="noopener noreferrer">' +
      '<span class="link-card__badge is-' + esc(platform) + '">' + esc(label) + '</span>' +
      (m.text ? '<p class="link-card__memo">' + esc(m.text) + '</p>' : '') +
      '<p class="link-card__domain">' + ICON.link + '<span>' + esc(l.domain || '') + '</span></p>' +
      '<p class="link-card__url">' + esc(l.url || '') + '</p>' +
      '</a>';
  }

  function fileCardHTML(m) {
    const f = m.file || {};
    const ext = ((f.name || '').split('.').pop() || 'FILE').toUpperCase().slice(0, 5);
    const head = '<span class="file-card__badge">' + esc(ext) + '</span>' +
      '<div class="file-card__body"><b>' + esc(f.name || '파일') + '</b>' +
      '<p>' + esc(FT.fmtBytes(f.size)) + ' · ' + esc((f.mime || '파일').split('/').pop()) +
      (f.chunked && f.chunks ? ' · ' + f.chunks + '조각' : '') + '</p></div>' +
      '<span class="file-card__icon">' + ICON.download + '</span>';
    if (!m.fileData) {
      // 청크로 나뉘어 저장된 파일 — 누르면 모아서 내려받는다
      if (f.chunked) {
        return '<button type="button" class="file-card" data-file-id="' + esc(m.id) + '" data-file-name="' +
          esc(f.name || 'family-file') + '" data-file-size="' + (Number(f.size) || 0) + '">' + head + '</button>';
      }
      return '<div class="file-card is-void">' + head + '</div>';
    }
    return '<a class="file-card" href="' + esc(m.fileData) + '" download="' + esc(f.name || 'family-file') + '">' + head + '</a>';
  }

  function openLinkSheet() {
    linkForm = { url: '', memo: '' };
    el.linkBody.innerHTML = linkSheetHTML();
    openSheet(el.linkSheet);
  }

  function linkSheetHTML() {
    const preview = FT.detectLink(linkForm.url);
    return '<p class="pay-form__note" style="margin-top:0">인스타·블로그·유튜브 주소를 붙여넣으면 링크 카드로 보내요.</p>' +
      '<div class="pay-form__group">' +
        '<p class="pay-form__label">링크 주소</p>' +
        '<input id="link-url" class="pay-input" type="url" inputmode="url" maxlength="500" value="' + esc(linkForm.url) + '" placeholder="https://www.instagram.com/p/..." aria-label="공유할 링크">' +
        '<input id="link-memo" class="pay-input" type="text" maxlength="80" value="' + esc(linkForm.memo) + '" placeholder="한 줄 메모 (선택)" aria-label="링크 메모">' +
        (preview ? '<p class="pay-form__sum">' + esc(preview.label) + ' · <b>' + esc(preview.domain) + '</b></p>' : '') +
      '</div>' +
      '<button class="btn btn--primary pay-submit" type="button" data-act="send-link">🔗 링크 보내기</button>';
  }

  function submitLink() {
    const urlEl = $('#link-url');
    const memoEl = $('#link-memo');
    let url = urlEl ? urlEl.value.trim() : '';
    const memo = memoEl ? memoEl.value.trim().slice(0, 80) : '';
    if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;
    const link = FT.detectLink(url);
    if (!link) { toast('http:// 또는 https://로 시작하는 링크를 넣어 주세요'); return; }
    if (!currentRoomId) { toast('대화방을 먼저 열어 주세요'); return; }
    FT.sendMessage(currentRoomId, { type: 'link', link: link, text: memo });
    closeSheets();
    toast('링크 카드를 보냈어요');
    setTimeout(scrollToBottom, 40);
  }

  /* ---------------- 더보기(+) 메뉴 ---------------- */
  function openAttachSheet() {
    attachRoomId = currentRoomId;
    el.attachList.innerHTML =
      '<button class="action-item" type="button" data-attach="photo">' + ICON.image + '사진 보내기</button>' +
      '<button class="action-item" type="button" data-attach="sticker">' +
        '<svg viewBox="0 0 24 24" class="ico"><circle cx="12" cy="12" r="8.6"/><circle cx="9" cy="10" r="1.1" fill="currentColor" stroke="none"/><circle cx="15" cy="10" r="1.1" fill="currentColor" stroke="none"/><path d="M8.6 14.2c.9 1.5 2.1 2.2 3.4 2.2s2.5-.7 3.4-2.2"/></svg>이모티콘</button>' +
      '<button class="action-item" type="button" data-attach="file">' + ICON.file + '📎 파일 보내기</button>' +
      '<button class="action-item" type="button" data-attach="link">' + ICON.link + '🔗 링크 공유</button>' +
      '<button class="action-item" type="button" data-attach="pay">' + ICON.pay + '💸 가족 페이 보내기</button>' +
      '<button class="action-item" type="button" data-attach="coupang">' +
        '<span class="action-emoji">🛒</span>쿠팡 장바구니 담기</button>' +
      '<button class="action-item" type="button" data-attach="baemin">' +
        '<span class="action-emoji">🛵</span>배민 함께주문 열기</button>' +
      '<button class="action-item" type="button" data-attach="eats">' +
        '<span class="action-emoji">🍽️</span>쿠팡이츠 링크·캡처로 담기</button>' +
      '<button class="action-item" type="button" data-attach="schedule">' +
        '<svg viewBox="0 0 24 24" class="ico"><rect x="3.4" y="5.2" width="17.2" height="15.4" rx="3.2"/><path d="M3.4 9.8h17.2M8.2 3.4v3.2M15.8 3.4v3.2"/></svg>📅 일정 만들기</button>' +
      '<button class="action-item" type="button" data-attach="info">' + ICON.chat + '대화 정보</button>';
    openSheet(el.attachSheet);
  }

  /* =========================================================
     가족 캘린더
     ========================================================= */
  function calendarHTML() {
    const todayStr = FT_ymd(new Date());
    const y = calCursor.y;
    const m = calCursor.m;
    const first = new Date(y, m, 1);
    const startDow = first.getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();

    let cells = '';
    for (let i = 0; i < startDow; i++) cells += '<span class="cal-cell is-empty"></span>';
    for (let d = 1; d <= daysInMonth; d++) {
      const ds = y + '-' + FT.pad2(m + 1) + '-' + FT.pad2(d);
      const events = FT.calendarEventsOf(ds);
      cells += '<button class="cal-cell' + (ds === calSelected ? ' is-selected' : '') +
        (ds === todayStr ? ' is-today' : '') + '" type="button" data-act="cal-day" data-id="' + ds + '">' +
        '<span class="cal-cell__num">' + d + '</span>' +
        (events.length ? '<i class="cal-cell__dot"></i>' : '') +
        '</button>';
    }

    const dayEvents = FT.calendarEventsOf(calSelected);
    const upcoming = FT.upcomingEvents(todayStr, 6);
    const selectedLabel = (function () {
      const d = new Date(calSelected + 'T00:00:00');
      return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + '일월화수목금토'[d.getDay()] + ')';
    })();

    return '<div class="cal-view">' +
      '<section class="cal-card">' +
        '<div class="cal-head">' +
          '<button class="iconbtn iconbtn--sm" type="button" data-act="cal-prev" aria-label="이전 달">‹</button>' +
          '<b>' + y + '년 ' + (m + 1) + '월</b>' +
          '<button class="iconbtn iconbtn--sm" type="button" data-act="cal-next" aria-label="다음 달">›</button>' +
        '</div>' +
        '<div class="cal-week">' + ['일','월','화','수','목','금','토'].map(function (w) {
          return '<span>' + w + '</span>';
        }).join('') + '</div>' +
        '<div class="cal-grid">' + cells + '</div>' +
      '</section>' +

      '<div class="cal-section-head"><h3 class="section-title">' + selectedLabel + '</h3>' +
        '<button class="btn btn--ghost btn--sm" type="button" data-act="open-schedule">+ 일정 추가</button></div>' +
      (dayEvents.length
        ? '<ul class="cal-list">' + dayEvents.map(function (e) { return calEventHTML(e, false); }).join('') + '</ul>'
        : '<div class="list-empty" style="padding:18px 8px 10px">이날은 등록된 일정이 없어요.</div>') +

      (upcoming.length
        ? '<div class="cal-section-head" style="margin-top:16px"><h3 class="section-title">다가오는 가족 일정</h3>' +
          '<span class="cal-count">' + upcoming.length + '개</span></div>' +
          '<ul class="cal-list">' + upcoming.map(function (e) { return calEventHTML(e, true); }).join('') + '</ul>'
        : '') +
      '</div>';
  }

  function calEventHTML(e, withDate) {
    const who = memberById(e.createdBy);
    const d = new Date(e.date + 'T00:00:00');
    const dateLabel = (d.getMonth() + 1) + '/' + d.getDate() + ' (' + '일월화수목금토'[d.getDay()] + ')';
    return '<li class="cal-item" data-id="' + e.id + '">' +
      '<div class="cal-item__date"><b>' + (e.time ? e.time : '종일') + '</b>' +
        (withDate ? '<span>' + dateLabel + '</span>' : '') + '</div>' +
      '<div class="cal-item__body"><b>' + esc(e.title) + '</b>' +
        '<p>' + (e.place ? '📍 ' + esc(e.place) : '가족 일정') + (who ? ' · ' + esc(who.name) : '') + '</p></div>' +
      '<div class="cal-item__acts">' +
        '<a class="cal-gcal" href="' + esc(gcalLink(e)) + '" target="_blank" rel="noopener noreferrer" aria-label="구글 캘린더로 내보내기">G</a>' +
        '<button class="cal-del cal-edit" type="button" data-act="cal-edit" data-id="' + e.id + '" aria-label="일정 수정">✏️</button>' +
        '<button class="cal-del" type="button" data-act="del-schedule" data-id="' + e.id + '" aria-label="일정 삭제">✕</button>' +
      '</div></li>';
  }

  function gcalLink(e) {
    const pad = FT.pad2;
    let dates;
    if (e.time) {
      const startH = Number(e.time.split(':')[0]);
      const startM = Number(e.time.split(':')[1]);
      const endH = (startH + 1) % 24;
      dates = e.date.replace(/-/g, '') + 'T' + pad(startH) + pad(startM) + '00/' +
        e.date.replace(/-/g, '') + 'T' + pad(endH) + pad(startM) + '00';
    } else {
      const next = new Date(e.date + 'T00:00:00');
      next.setDate(next.getDate() + 1);
      dates = e.date.replace(/-/g, '') + '/' + FT_ymd(next).replace(/-/g, '');
    }
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE' +
      '&text=' + encodeURIComponent(e.title) +
      '&dates=' + dates + '&ctz=Asia/Seoul' +
      (e.place ? '&location=' + encodeURIComponent(e.place) : '') +
      (e.memo ? '&details=' + encodeURIComponent(e.memo) : '');
  }

  function openScheduleSheet(opts) {
    const o = opts || {};
    const editing = o.id ? (FT.state.calendarEvents || []).find(function (e) { return e.id === o.id; }) : null;
    scheduleForm = {
      id: editing ? editing.id : null,
      title: editing ? editing.title : (o.title || ''),
      date: editing ? editing.date : (o.date || calSelected || FT_ymd(new Date())),
      time: editing ? editing.time : (o.time || ''),
      place: editing ? (editing.place || '') : (o.place || ''),
      memo: editing ? (editing.memo || '') : (o.memo || ''),
      sourceMessageId: editing ? (editing.sourceMessageId || null) : (o.sourceMessageId || null),
      roomId: editing ? (editing.roomId || null) : (o.roomId || currentRoomId || null)
    };
    el.scheduleBody.innerHTML = scheduleSheetHTML();
    openSheet(el.scheduleSheet);
  }

  function scheduleSheetHTML() {
    const f = scheduleForm;
    const editing = !!f.id;
    return '<p class="pay-form__note" style="margin-top:0">' +
        (editing ? '일정 제목·날짜·시간·장소를 고쳐요.' : '제목·날짜·시간을 다듬어 가족 캘린더에 등록해요. 등록하면 다 같이 볼 수 있어요.') + '</p>' +
      '<div class="pay-form__group">' +
        '<p class="pay-form__label">제목</p>' +
        '<input id="sched-title" class="pay-input" type="text" maxlength="40" value="' + esc(f.title) + '" placeholder="예: 할머니 생신 식사" aria-label="일정 제목">' +
        '<p class="pay-form__label">날짜</p>' +
        '<input id="sched-date" class="pay-input" type="date" value="' + esc(f.date) + '" aria-label="일정 날짜">' +
        '<p class="pay-form__label">시간</p>' +
        '<input id="sched-time" class="pay-input" type="time" value="' + esc(f.time) + '" aria-label="일정 시간">' +
        '<p class="pay-form__label">장소</p>' +
        '<input id="sched-place" class="pay-input" type="text" maxlength="40" value="' + esc(f.place) + '" placeholder="(선택) 장소" aria-label="일정 장소">' +
      '</div>' +
      '<button class="btn btn--primary pay-submit" type="button" data-act="save-schedule">' +
        (editing ? '수정 저장' : '📅 캘린더에 등록') + '</button>';
  }

  function submitSchedule() {
    const titleEl = $('#sched-title');
    const dateEl = $('#sched-date');
    const timeEl = $('#sched-time');
    const placeEl = $('#sched-place');
    const payload = {
      title: titleEl ? titleEl.value : scheduleForm.title,
      date: dateEl ? dateEl.value : scheduleForm.date,
      time: timeEl ? timeEl.value : scheduleForm.time,
      place: placeEl ? placeEl.value : scheduleForm.place,
      sourceMessageId: scheduleForm.sourceMessageId,
      roomId: scheduleForm.roomId
    };
    const editingId = scheduleForm.id;
    const res = editingId
      ? FT.updateCalendarEvent(editingId, payload)
      : FT.addCalendarEvent(payload);
    if (!res.ok) { toast(res.error); return; }
    const saved = res.event;
    closeSheets();
    toast((editingId ? '일정을 고쳤어요 · ' : '가족 캘린더에 등록했어요 · ') +
      saved.date.slice(5).replace('-', '/') + (saved.time ? ' ' + saved.time : ''));
    if (currentRoomId) { renderMessages(false); renderPinnedBanner(); }
    if (currentTab === 'calendar') renderView();
  }

  function quickAddScheduleFromMessage(messageId) {
    const msg = FT.state.messages.find(function (m) { return m.id === messageId; });
    if (!msg) return;
    const parsed = FT.detectSchedule(msg.text || '') || {};
    openScheduleSheet({
      title: parsed.title || String(msg.text || '').slice(0, 40),
      date: parsed.date || '',
      time: parsed.time || '',
      place: parsed.place || '',
      sourceMessageId: msg.id,
      roomId: msg.roomId
    });
  }

  function addScheduleFromMessage(messageId) {
    const msg = FT.state.messages.find(function (m) { return m.id === messageId; });
    if (!msg) return;
    const parsed = FT.detectSchedule(msg.text || '');
    if (!parsed) { toast('이 메시지에서는 일정을 찾지 못했어요'); return; }
    const res = FT.addCalendarEvent({
      title: parsed.title, date: parsed.date, time: parsed.time, place: parsed.place,
      sourceMessageId: msg.id, roomId: msg.roomId
    });
    if (!res.ok) { toast(res.error); return; }
    toast('📅 가족 캘린더에 등록했어요 · ' + parsed.date.slice(5).replace('-', '/') + (parsed.time ? ' ' + parsed.time : ''));
  }

  /* =========================================================
     🛒 쿠팡 공용 장바구니 · 🛵 배민 가족 공동 주문판
     ========================================================= */
  function openShop(section) {
    if (section) shopSection = section;
    // 쇼핑 화면을 새로 열면, 채팅 + 메뉴에서 넘어온 '공유할 방' 기억은 지운다
    eatsCaptureRoomId = null;
    if (currentTab !== 'shop') shopPrevTab = currentTab;
    currentTab = 'shop';
    renderAppbar();
    renderView();
    updateTabbar();
  }

  const SHOP_SECTIONS = [
    { id: 'coupang', emoji: '🛒', label: '쿠팡' },
    { id: 'baemin', emoji: '🛵', label: '배민' },
    { id: 'eats', emoji: '🍽️', label: '쿠팡이츠' }
  ];

  function shopHTML() {
    const c = FT.shoppingCounts();
    const openOrders = FT.baeminList().filter(function (o) { return o.status === 'open'; }).length;
    const eats = FT.coupangEatsCounts();
    const counts = { coupang: c.cart + c.ordered, baemin: openOrders, eats: eats.cart + eats.ordered };
    const seg = '<div class="shop-seg" role="tablist" aria-label="쿠팡·배민·쿠팡이츠">' +
      SHOP_SECTIONS.map(function (s) {
        return '<button class="shop-seg__btn' + (shopSection === s.id ? ' is-active' : '') + '" type="button" ' +
          'data-act="shop-section" data-id="' + s.id + '" role="tab" aria-selected="' + (shopSection === s.id) + '">' +
          s.emoji + ' ' + s.label + ' <b>' + counts[s.id] + '</b></button>';
      }).join('') + '</div>';
    const body = shopSection === 'baemin'
      ? baeminSectionHTML()
      : (shopSection === 'eats' ? coupangEatsSectionHTML() : coupangSectionHTML());
    return '<div class="shop-view">' + seg + body + '</div>';
  }

  /* ---------------- 쿠팡 공용 장바구니 ---------------- */
  function coupangSectionHTML() {
    const c = FT.shoppingCounts();
    const cart = FT.shoppingByStatus('in_cart');
    // 배송중도 택배 보드에 남는다 (v1.6.1)
    const ordered = FT.shoppingByStatus('shipping').concat(FT.shoppingByStatus('ordered'))
      .sort(function (a, b) { return (b.orderedAt || b.createdAt) - (a.orderedAt || a.createdAt); });
    const arrived = FT.shoppingByStatus('arrived');
    const list = function (items, empty) {
      return items.length
        ? '<ul class="shop-list">' + items.map(shopItemHTML).join('') + '</ul>'
        : '<p class="shop-empty">' + empty + '</p>';
    };
    return '<div class="shop-hero">' +
        '<div class="shop-hero__text"><b>🛒 쿠팡 공용 장바구니</b>' +
          '<span>가족이 같이 담고, 주문·도착까지 한눈에</span></div>' +
        '<a class="shop-open" href="https://www.coupang.com/" target="_blank" rel="noopener noreferrer">쿠팡 열기 ↗</a>' +
      '</div>' +
      '<div class="shop-stats">' +
        '<span class="shop-stat is-cart">담김 <b>' + c.cart + '</b></span>' +
        '<span class="shop-stat is-ordered">주문 <b>' + c.ordered + '</b></span>' +
        '<span class="shop-stat is-arrived">도착 <b>' + c.arrived + '</b></span>' +
        '<button class="btn btn--primary btn--sm shop-add" type="button" data-act="shop-add">+ 품목 담기</button>' +
      '</div>' +
      '<h3 class="section-title">장바구니 <span>' + cart.length + '개</span></h3>' +
      list(cart, '담긴 품목이 없어요.<br>채팅의 쿠팡 링크에서 원탭으로 담아 보세요.') +
      '<h3 class="section-title">🚚 택배 보드 <span>주문 ' + ordered.length + ' · 도착 ' + arrived.length + '</span></h3>' +
      list(ordered.concat(arrived), '주문한 품목이 없어요.<br>장바구니에서 주문완료를 눌러 보세요.');
  }

  function shopStatusLabel(status) {
    return status === 'arrived' ? '도착완료' : status === 'shipping' ? '배송중'
      : status === 'ordered' ? '주문완료' : '담김';
  }

  /* 품목 카드의 진행 상태 칩 — 한 번 누르면 상태가 바뀌고 가족방에 알림이 간다 */
  function shopStepsHTML(item) {
    const rankNow = { in_cart: 0, ordered: 1, shipping: 2, arrived: 3 }[item.status] || 0;
    return [['in_cart', '담김'], ['ordered', '주문완료'], ['shipping', '배송중'], ['arrived', '도착완료']].map(function (s) {
      const rankThis = { in_cart: 0, ordered: 1, shipping: 2, arrived: 3 }[s[0]];
      const on = item.status === s[0];
      const act = s[0] === 'in_cart' ? 'shop-cart'
        : s[0] === 'ordered' ? 'shop-order'
        : s[0] === 'shipping' ? 'shop-ship' : 'shop-arrive';
      return '<button class="shop-step' + (on ? ' is-on' : '') + (rankThis < rankNow ? ' is-done' : '') + '" type="button" ' +
        'data-act="' + act + '" data-id="' + esc(item.id) + '" data-status="' + s[0] + '" aria-pressed="' + on + '">' + s[1] + '</button>';
    }).join('<i class="shop-step__line"></i>');
  }

  function shopItemHTML(item) {
    const who = memberById(item.requesterId);
    const orderer = memberById(item.ordererId);
    const lineTotal = FT.shoppingLineTotal(item);
    const statusLabel = shopStatusLabel(item.status);
    const ship = item.shipping === 'normal'
      ? '<span class="shop-ship is-normal">📦 일반배송</span>'
      : '<span class="shop-ship is-rocket">🚀 로켓배송</span>';
    const noteBits = [];
    if (orderer) noteBits.push('주문자 ' + orderer.name);
    if (item.note) noteBits.push(item.note);
    const openUrl = item.url
      ? item.url
      : 'https://www.coupang.com/np/search?q=' + encodeURIComponent(item.name);
    const trackUrl = item.tracking && FT.trackingUrl ? FT.trackingUrl(item.tracking) : '';
    return '<li class="shop-item is-' + esc(item.status) + '">' +
      '<div class="shop-item__top">' + ship +
        '<span class="shop-state is-' + esc(item.status) + '">' + statusLabel + '</span></div>' +
      '<b class="shop-item__name">' + esc(item.name) + '</b>' +
      '<p class="shop-item__meta">' +
        (item.price > 0
          ? FT.fmtWon(item.price) + '원 × ' + item.qty + ' = <b>' + FT.fmtWon(lineTotal) + '원</b>'
          : '<span class="shop-tbd">가격 미정</span> · ' + item.qty + '개') +
        (who ? ' · 요청 ' + esc(who.name) : '') + '</p>' +
      (noteBits.length ? '<p class="shop-item__note">🚚 ' + esc(noteBits.join(' · ')) + '</p>' : '') +
      (trackUrl
        ? '<p class="shop-item__track">📮 송장 <b>' + esc(item.tracking) + '</b>' +
          '<a class="shop-track" href="' + esc(trackUrl) + '" target="_blank" rel="noopener noreferrer">택배 조회 ↗</a></p>'
        : '') +
      '<a class="shop-openbig" href="' + esc(openUrl) + '" target="_blank" rel="noopener noreferrer" ' +
        'data-act="coupang-open" data-id="' + item.id + '">🛒 ' +
        (item.url ? '쿠팡 바로 열기' : '쿠팡에서 찾기') + '</a>' +
      '<div class="shop-steps" aria-label="진행 상태">' + shopStepsHTML(item) + '</div>' +
      '<div class="shop-item__acts">' +
        '<button class="shop-act" type="button" data-act="shop-edit" data-id="' + item.id + '">수정</button>' +
        '<button class="shop-act" type="button" data-act="shop-split" data-id="' + item.id + '">💸 N빵</button>' +
        '<button class="shop-act is-del" type="button" data-act="shop-del" data-id="' + item.id + '" aria-label="품목 삭제">✕</button>' +
      '</div></li>';
  }

  function openShopItemSheet(opts) {
    const o = opts || {};
    const item = o.id ? FT.shoppingItem(o.id) : null;
    shopForm = item
      ? { id: item.id, name: item.name, qty: item.qty, price: item.price, shipping: item.shipping,
          url: item.url || '', note: item.note || '', tracking: item.tracking || '', messageId: item.messageId || null }
      : { id: null, name: o.name || '', qty: o.qty || 1, price: o.price || 0, shipping: o.shipping || 'rocket',
          url: o.url || '', note: '', tracking: o.tracking || '', messageId: o.messageId || null };
    $('#shop-item-title').textContent = item ? '✏️ 품목 수정' : '🛒 쿠팡 장바구니 담기';
    el.shopItemBody.innerHTML = shopItemSheetHTML();
    openSheet(el.shopItemSheet);
  }

  function shopItemSheetHTML() {
    const f = shopForm;
    const ships = [['rocket', '🚀 로켓배송'], ['normal', '📦 일반배송']].map(function (s) {
      return '<button class="pay-chip' + (f.shipping === s[0] ? ' is-active' : '') + '" type="button" ' +
        'data-ship="' + s[0] + '" aria-pressed="' + (f.shipping === s[0]) + '">' + s[1] + '</button>';
    }).join('');
    const total = (Number(f.price) || 0) * (Number(f.qty) || 0);
    return '<p class="pay-form__note" style="margin-top:0">가족 모두가 보는 공용 장바구니예요. 금액은 나중에 채워도 됩니다.</p>' +
      '<button class="btn btn--ghost shop-paste" type="button" data-act="fill-clipboard">📋 복사한 내용 채우기</button>' +
      '<p class="set-note shop-paste__note">쿠팡에서 상품을 공유·복사한 뒤 누르면 품목명과 링크가 저절로 들어가요. 입력칸에 붙여넣어도 자동으로 나뉘어 들어가요.</p>' +
      '<div class="pay-form__group">' +
        '<p class="pay-form__label">품목명</p>' +
        '<input id="shop-name" class="pay-input" type="text" maxlength="40" value="' + esc(f.name) + '" ' +
          'placeholder="예: 곰표 밀가루 2kg" aria-label="품목명">' +
        '<div class="shop-row2">' +
          '<label class="shop-field"><span>수량</span>' +
            '<input id="shop-qty" class="pay-input" type="number" min="1" max="99" inputmode="numeric" value="' + (f.qty || 1) + '" aria-label="수량"></label>' +
          '<label class="shop-field"><span>예상 금액(개당)</span>' +
            '<input id="shop-price" class="pay-input" type="number" min="0" step="100" inputmode="numeric" value="' + (f.price || '') + '" placeholder="모르면 비워 두세요" aria-label="예상 금액"></label>' +
        '</div>' +
        '<p class="pay-form__label">배송</p><div class="pay-chips">' + ships + '</div>' +
        '<p class="pay-form__label">쿠팡 링크 <span>선택</span></p>' +
        '<input id="shop-url" class="pay-input" type="url" inputmode="url" maxlength="300" value="' + esc(f.url) + '" ' +
          'placeholder="https://www.coupang.com/..." aria-label="쿠팡 링크">' +
        '<p class="pay-form__label">메모 <span>선택</span></p>' +
        '<input id="shop-note" class="pay-input" type="text" maxlength="60" value="' + esc(f.note) + '" ' +
          'placeholder="예: 목요일 도착 예정" aria-label="메모">' +
        '<p class="pay-form__label">택배 송장번호 <span>선택</span></p>' +
        '<input id="shop-tracking" class="pay-input" type="text" inputmode="numeric" maxlength="24" value="' + esc(f.tracking || '') + '" ' +
          'placeholder="송장번호를 넣으면 택배 조회 버튼이 생겨요" aria-label="택배 송장번호">' +
      '</div>' +
      '<p class="pay-form__sum">예상 합계 <b id="shop-total">' +
        (total > 0 ? FT.fmtWon(total) + '원' : '가격 미정') + '</b></p>' +
      '<button class="btn btn--primary pay-submit" type="button" data-act="save-shop-item">' +
        (f.id ? '수정 저장' : '🛒 장바구니에 담기') + '</button>';
  }

  function readShopInputs() {
    const nameEl = $('#shop-name');
    if (nameEl) shopForm.name = nameEl.value;
    const qtyEl = $('#shop-qty');
    if (qtyEl) shopForm.qty = Math.max(1, Math.min(99, Number(qtyEl.value) || 1));
    const priceEl = $('#shop-price');
    if (priceEl) shopForm.price = Number(String(priceEl.value).replace(/[^0-9]/g, '')) || 0;
    const urlEl = $('#shop-url');
    if (urlEl) shopForm.url = urlEl.value.trim();
    const noteEl = $('#shop-note');
    if (noteEl) shopForm.note = noteEl.value;
    const trackEl = $('#shop-tracking');
    if (trackEl) shopForm.tracking = trackEl.value;
  }

  function refreshShopTotal() {
    readShopInputs();
    const box = $('#shop-total');
    if (!box) return;
    const total = shopForm.price * shopForm.qty;
    box.textContent = total > 0 ? FT.fmtWon(total) + '원' : '가격 미정';
  }

  function submitShopItem() {
    readShopInputs();
    const f = shopForm;
    const payload = { name: f.name, qty: f.qty, price: f.price, shipping: f.shipping, url: f.url, note: f.note, tracking: f.tracking };
    const res = f.id
      ? FT.updateShoppingItem(f.id, payload)
      : FT.addShoppingItem(Object.assign({ messageId: f.messageId }, payload));
    if (!res.ok) { toast(res.error); return; }
    closeSheets();
    toast(f.id ? '품목을 수정했어요'
      : ((Number(f.price) || 0) > 0
        ? '🛒 공용 장바구니에 담았어요'
        : '🛒 공용 장바구니에 담았어요 · 금액은 나중에 채워도 돼요'));
    if (currentTab === 'shop') { renderAppbar(); renderView(); }
    else renderAppbar();
  }

  function guessCoupangName(msg) {
    let t = String(msg.text || '').replace(/https?:\/\/[^\s<>"']+/gi, ' ').replace(/\s+/g, ' ').trim();
    t = t.replace(/^[\s·,\-–—]+/, '').replace(/[\s·,\-–—]+$/, '');
    return (t || '쿠팡 상품').slice(0, 40);
  }

  function addCoupangFromMessage(messageId) {
    const msg = FT.state.messages.find(function (m) { return m.id === messageId; });
    if (!msg) return;
    const url = FT.coupangLink(msg.text) || FT.coupangLink((msg.link || {}).url || '');
    if (!url) { toast('쿠팡 링크를 찾지 못했어요'); return; }
    if (FT.shoppingItemForMessage(msg.id)) { toast('이미 공용 장바구니에 담겼어요'); return; }
    const res = FT.addShoppingItem({
      name: guessCoupangName(msg), qty: 1, price: 0, url: url, shipping: 'rocket', messageId: msg.id
    });
    if (!res.ok) { toast(res.error); return; }
    toast('🛒 공용 장바구니에 담았어요 · 금액은 품목에서 채워 주세요');
  }

  /* ---------------- 배민 가족 공동 주문판 ---------------- */
  const BM_WHEN_CHIPS = ['오늘 점심', '오늘 저녁', '내일 점심', '내일 저녁'];

  function baeminWhenChipsHTML(current, attr) {
    const cur = String(current || '').trim();
    return BM_WHEN_CHIPS.map(function (w) {
      const on = cur === w;
      return '<button class="pay-chip' + (on ? ' is-active' : '') + '" type="button" ' +
        attr + '="' + esc(w) + '" aria-pressed="' + on + '">' + esc(w) + '</button>';
    }).join('');
  }

  function baeminSectionHTML() {
    const list = FT.baeminList();
    const openOrders = list.filter(function (o) { return o.status === 'open'; });
    const closed = list.length - openOrders.length;
    const openWithLink = openOrders.filter(function (o) { return !!o.link; }).length;
    return '<div class="shop-hero is-baemin">' +
        '<div class="shop-hero__text"><b>🛵 배민 함께주문</b>' +
          '<span>메뉴 하나하나 적지 않아도 돼요 · 링크만 붙여넣으면 끝</span></div>' +
      '</div>' +
      '<div class="bm-steps bm-steps--easy">' +
        '<b class="bm-steps__title">이렇게 쓰면 돼요</b>' +
        '<ol class="bm-steps__list">' +
          '<li><span>1</span><p>배민 앱 <b>가게에서</b> <b>함께주문</b> 링크 복사</p></li>' +
          '<li><span>2</span><p>여기 <b>붙여넣고</b> 가족방에 공유</p></li>' +
          '<li><span>3</span><p>다 담고 결제하면 <b>N빵 정산</b></p></li>' +
        '</ol>' +
      '</div>' +
      '<section class="bm-easy" aria-label="배민 함께주문 링크 등록">' +
        '<div class="bm-easy__head">🛵 함께주문 링크 등록</div>' +
        '<div class="pay-form__group">' +
          '<div class="shop-row2">' +
            '<label class="shop-field"><span>가게명 <em>선택</em></span>' +
              '<input id="bm-easy-store" class="pay-input" type="text" maxlength="30" placeholder="예: 땡초치킨" aria-label="가게명"></label>' +
            '<label class="shop-field"><span>메모 <em>선택</em></span>' +
              '<input id="bm-easy-note" class="pay-input" type="text" maxlength="40" placeholder="예: 8시 마감" aria-label="메모"></label>' +
          '</div>' +
          '<p class="pay-form__label">배민 함께주문 링크</p>' +
          '<input id="bm-easy-link" class="pay-input" type="url" inputmode="url" maxlength="300" ' +
            'placeholder="배민 앱에서 복사한 함께주문 주소를 붙여넣으세요" aria-label="배민 함께주문 링크">' +
          '<p class="shop-paste__note">배민 앱 → 가게 → <b>함께주문</b> → <b>링크 복사</b> 후 여기에 붙여넣어요.</p>' +
        '</div>' +
        '<button class="btn btn--primary bm-easy__submit" type="button" data-act="baemin-link-create">' +
          '🛵 가족방에 공유하고 시작</button>' +
      '</section>' +
      '<div class="shop-stats">' +
        '<span class="shop-stat is-cart">주문 중 <b>' + openOrders.length + '</b></span>' +
        (openWithLink ? '<span class="shop-stat is-arrived">링크 준비 <b>' + openWithLink + '</b></span>' : '') +
        '<span class="shop-stat is-arrived">마감 <b>' + closed + '</b></span>' +
        '<button class="btn btn--ghost btn--sm shop-add" type="button" data-act="new-baemin">메뉴 직접 담기</button>' +
      '</div>' +
      (list.length
        ? '<ul class="bm-list">' + list.map(baeminRowHTML).join('') + '</ul>'
        : '<p class="shop-empty">아직 공유한 함께주문이 없어요.<br>링크를 붙여넣고 가족방에 올려 보세요.</p>');
  }

  /* 배민 주문판의 1탭 배달 상태 칩 (v1.6.1) */
  function baeminDeliveryText(status) {
    return status === 'arrived' ? '도착완료' : status === 'delivering' ? '조리·배달중'
      : status === 'ordered' ? '주문완료' : '';
  }

  function baeminDeliveryChipsHTML(order) {
    const cur = order.deliveryStatus || 'none';
    const rankNow = { none: 0, ordered: 1, delivering: 2, arrived: 3 }[cur] || 0;
    const steps = [['ordered', '주문완료'], ['delivering', '조리·배달중'], ['arrived', '도착완료']].map(function (s) {
      const rankThis = { ordered: 1, delivering: 2, arrived: 3 }[s[0]];
      const on = cur === s[0];
      return '<button class="shop-step' + (on ? ' is-on' : '') + (rankThis < rankNow ? ' is-done' : '') + '" type="button" ' +
        'data-act="bm-status" data-id="' + esc(order.id) + '" data-status="' + s[0] + '" aria-pressed="' + on + '">' + s[1] + '</button>';
    }).join('<i class="shop-step__line"></i>');
    return '<div class="shop-steps bm-delivery" aria-label="배달 상태">' +
      '<span class="shop-steps__label">배달</span>' + steps + '</div>';
  }

  function baeminRowHTML(order) {
    const totals = FT.baeminMemberTotals(order);
    const qty = FT.baeminItems(order).reduce(function (s, i) { return s + (Number(i.qty) || 0); }, 0);
    const creator = memberById(order.createdBy);
    const closed = order.status === 'closed';
    const total = FT.baeminTotal(order);
    const acts = [
      (order.link && !closed
        ? '<a class="bm-big is-open" href="' + esc(order.link) + '" target="_blank" rel="noopener noreferrer" ' +
          'data-act="baemin-link-open" data-id="' + order.id + '">🛵 배민 함께주문 열기</a>'
        : ''),
      '<button class="bm-big" type="button" data-act="baemin-share" data-id="' + order.id + '">💬 가족방에 공유</button>',
      '<button class="bm-big" type="button" data-act="baemin-split" data-id="' + order.id + '">💸 N빵 정산</button>',
      '<button class="bm-big is-del" type="button" data-act="baemin-del" data-id="' + order.id + '" aria-label="주문판 삭제">🗑️ 삭제</button>'
    ].join('');
    return '<li class="bm-row is-' + esc(order.status) + '">' +
      '<div class="bm-row__head"><b>' + esc(order.title) + '</b>' +
        '<span class="bm-state is-' + esc(order.status) + '">' + (closed ? '마감' : '주문 중') + '</span></div>' +
      (order.store ? '<p class="bm-row__store">🏪 ' + esc(order.store) + '</p>' : '') +
      (order.when ? '<p class="bm-row__when">🕒 ' + esc(order.when) + '</p>' : '') +
      (order.note ? '<p class="bm-row__note">⏰ ' + esc(order.note) + '</p>' : '') +
      (order.link
        ? '<p class="bm-row__link">🔗 함께주문 링크 준비됨</p>'
        : '<p class="bm-row__nolink">🔗 함께주문 링크 없음 · 메뉴를 직접 담았어요</p>') +
      '<div class="bm-row__sum"><b>' + FT.fmtWon(total) + '원</b>' +
        '<span>' + totals.length + '명 · ' + qty + '개' + (creator ? ' · ' + esc(creator.name) + ' 열음' : '') + '</span></div>' +
      (closed ? '' : baeminDeliveryChipsHTML(order)) +
      '<div class="bm-bigbar">' + acts + '</div>' +
      '<div class="bm-row__acts">' +
        '<button class="mini-act" type="button" data-act="open-baemin" data-id="' + order.id + '">' +
          (closed ? '주문 내역 보기' : '➕ 메뉴 담기 · 보기') + '</button>' +
        (closed ? '' :
          '<button class="mini-act" type="button" data-act="baemin-info-edit" data-id="' + order.id + '" aria-label="주문판 정보 수정">✏️ 정보 수정</button>') +
      '</div></li>';
  }

  /* =========================================================
     🍽️ 쿠팡이츠 탭 — 링크 1칸 + 메뉴 캡처 (v1.5.9 · 글자 입력 제로)
     ========================================================= */
  function eatsStatusLabel(status) {
    return status === 'arrived' ? '도착완료' : status === 'delivering' ? '배달중'
      : status === 'ordered' ? '주문완료' : '담김';
  }

  function coupangEatsSectionHTML() {
    const c = FT.coupangEatsCounts();
    const list = FT.coupangEatsList();
    const total = FT.coupangEatsTotal();
    let photoCount = 0;
    list.forEach(function (o) { photoCount += FT.coupangEatsPhotos(o).length; });
    return '<div class="shop-hero is-eats">' +
        '<div class="shop-hero__text"><b>🍽️ 쿠팡이츠 가족 주문</b>' +
          '<span>링크 한 칸 + 메뉴 캡처면 끝 · 글자는 안 써도 돼요</span></div>' +
        '<a class="shop-open is-eats" href="https://www.coupangeats.com/" target="_blank" rel="noopener noreferrer">쿠팡이츠 열기 ↗</a>' +
      '</div>' +
      eatsEasyHTML() +
      '<div class="shop-stats">' +
        '<span class="shop-stat is-cart">담김 <b>' + c.cart + '</b></span>' +
        '<span class="shop-stat is-ordered">주문 <b>' + c.ordered + '</b></span>' +
        '<span class="shop-stat is-arrived">배달 <b>' + c.arrived + '</b></span>' +
        (photoCount ? '<span class="shop-stat is-photo">📸 캡처 <b>' + photoCount + '</b></span>' : '') +
      '</div>' +
      (total > 0
        ? '<div class="eats-total"><span>가게 합계</span><b>' + FT.fmtWon(total) + '<em>원</em></b>' +
          '<span class="eats-total__sub">' + list.length + '곳 · 메뉴 금액을 넣은 카드만 합산</span></div>'
        : (list.length
          ? '<p class="eats-hint">💡 메뉴 금액은 몰라도 돼요 · 결제한 뒤 <b>💸 N빵 정산</b>에 총액만 넣으면 1인당 금액이 나와요</p>'
          : '')) +
      (list.length
        ? '<ul class="eats-list">' + list.map(coupangEatsStoreHTML).join('') + '</ul>'
        : '<p class="shop-empty">아직 담은 가게가 없어요.<br>위에 가게 링크를 붙이거나 메뉴 캡처만 올려 보세요.</p>');
  }

  /* 가게 링크 1칸 + 캡처 사진 + 큰 등록 버튼 (배민 함께주문과 같은 방식) */
  function eatsEasyHTML() {
    const picked = eatsCapturePhotos || [];
    const thumbs = picked.length
      ? '<ul class="eats-easy__thumbs" id="eats-easy-thumbs">' + picked.map(function (src, i) {
          return '<li class="eats-easy__thumb">' +
            '<img src="' + esc(src) + '" alt="메뉴 캡처 ' + (i + 1) + '">' +
            '<button class="eats-easy__rm" type="button" data-act="eats-capture-remove" data-i="' + i + '" aria-label="이 캡처 빼기">✕</button>' +
          '</li>';
        }).join('') + '</ul>' +
        '<p class="eats-easy__count">📸 메뉴 캡처 ' + picked.length + '장 준비됨</p>'
      : '';
    return '<section class="eats-easy" aria-label="쿠팡이츠 링크와 메뉴 캡처로 등록">' +
        '<div class="eats-easy__head">🍽️ 링크 + 캡처, 이거면 끝</div>' +
        '<p class="eats-easy__hint">가게 링크를 붙여넣거나, 메뉴 화면을 캡처해 올려요. <b>둘 중 하나만</b> 해도 돼요.</p>' +
        '<input id="eats-easy-link" class="pay-input" type="text" inputmode="url" autocomplete="off" maxlength="300" ' +
          'value="' + esc(eatsCaptureLink) + '" placeholder="쿠팡이츠 가게 링크 붙여넣기 (https:// 자동)" aria-label="쿠팡이츠 가게 링크">' +
        '<button class="eats-easy__pick" type="button" data-act="eats-pick-photos">' +
          '📸 메뉴 캡처 올리기 <em>여러 장 OK</em></button>' +
        thumbs +
        '<button class="btn btn--primary eats-easy__submit" type="button" data-act="eats-capture-create">' +
          '🍽️ 가족방에 공유하고 시작</button>' +
      '</section>';
  }

  function coupangEatsStoreHTML(order) {
    const items = FT.coupangEatsItems(order);
    const photos = FT.coupangEatsPhotos(order);
    const label = FT.coupangEatsLabel(order);
    const total = FT.coupangEatsStoreTotal(order);
    const status = order.status;
    const steps = [['in_cart', '담김'], ['ordered', '주문완료'], ['delivering', '배달중'], ['arrived', '도착완료']].map(function (s) {
      const rankNow = status === 'arrived' ? 3 : status === 'delivering' ? 2 : status === 'ordered' ? 1 : 0;
      const rankThis = s[0] === 'arrived' ? 3 : s[0] === 'delivering' ? 2 : s[0] === 'ordered' ? 1 : 0;
      const on = status === s[0];
      return '<button class="eats-step' + (on ? ' is-on' : '') + (rankThis < rankNow ? ' is-done' : '') + '" type="button" ' +
        'data-act="eats-status" data-id="' + esc(order.id) + '" data-status="' + s[0] + '" aria-pressed="' + on + '">' + s[1] + '</button>';
    }).join('<i class="eats-step__line"></i>');
    const gallery = photos.length
      ? '<ul class="eats-photos">' + photos.map(function (p) {
          const who = memberById(p.memberId);
          const img = '<img src="' + esc(p.image) + '" alt="메뉴 캡처" loading="lazy">';
          return '<li class="eats-photo">' +
            (p.id
              ? '<button class="eats-photo__btn" type="button" data-act="eats-photo-open" data-id="' + esc(p.id) + '" aria-label="메뉴 캡처 크게 보기">' + img + '</button>'
              : '<span class="eats-photo__btn">' + img + '</span>') +
            '<span class="eats-photo__who">' + esc(who ? who.name : '가족') + '</span>' +
          '</li>';
        }).join('') + '</ul>'
      : '<p class="eats-empty">📸 메뉴 캡처를 올리면 가족 모두 같이 봐요</p>';
    const rows = items.length
      ? '<ul class="eats-items">' + items.map(function (i) { return coupangEatsItemHTML(order, i); }).join('') + '</ul>'
      : '';
    return '<li class="eats-store is-' + esc(status) + '" data-store="' + esc(order.id) + '">' +
      '<div class="eats-store__head">' +
        '<b>🏪 ' + esc(label) + '</b>' +
        '<span class="eats-state is-' + esc(status) + '">' + eatsStatusLabel(status) + '</span>' +
      '</div>' +
      (order.url
        ? '<p class="eats-link">🔗 ' + esc(eatsLinkLabel(order.url)) + '</p>'
        : '<p class="eats-nolink">🔗 링크 없이 캡처로만 담은 가게예요</p>') +
      gallery +
      '<button class="eats-photo-add" type="button" data-act="eats-photo-add" data-id="' + esc(order.id) + '">' +
        '📸 내 메뉴 캡처 추가</button>' +
      '<div class="eats-steps">' + steps + '</div>' +
      rows +
      (total > 0
        ? '<div class="eats-store__sum"><span>메뉴 합계</span><b>' + FT.fmtWon(total) + '원</b></div>'
        : '') +
      '<div class="eats-bigbar">' +
        (order.url
          ? '<a class="eats-openbig" href="' + esc(order.url) + '" target="_blank" rel="noopener noreferrer" data-act="eats-link-open" data-id="' + esc(order.id) + '">🍽️ 쿠팡이츠 열기</a>'
          : '') +
        '<button class="eats-big" type="button" data-act="eats-share" data-id="' + esc(order.id) + '">💬 가족방 공유</button>' +
        '<button class="eats-big" type="button" data-act="eats-split" data-id="' + esc(order.id) + '">💸 N빵 정산</button>' +
        '<button class="eats-big is-del" type="button" data-act="eats-del" data-id="' + esc(order.id) + '" aria-label="가게 카드 삭제">🗑️ 삭제</button>' +
      '</div></li>';
  }

  function eatsLinkLabel(url) {
    const t = String(url || '').replace(/^https?:\/\//i, '').replace(/\/+$/, '');
    return t.length > 34 ? t.slice(0, 34) + '…' : t;
  }

  /* 예전 버전에서 담은 메뉴 줄(가게명·메뉴·옵션·수량·단가)이 있으면 그대로 보여 준다 */
  function coupangEatsItemHTML(order, item) {
    const who = memberById(item.memberId);
    const lineTotal = Math.round((Number(item.price) || 0) * (Number(item.qty) || 0));
    return '<li class="eats-item">' +
      '<div class="eats-item__body">' +
        '<b>' + esc(item.menu) + '</b>' +
        (item.option ? '<em>' + esc(item.option) + '</em>' : '') +
        '<span class="eats-item__price">' + (Number(item.price) > 0
          ? FT.fmtWon(item.price) + '원 × ' + item.qty + ' = <b>' + FT.fmtWon(lineTotal) + '원</b>'
          : '가격 미정 · ' + item.qty + '개') + '</span>' +
        '<span class="eats-item__who">' + avatarHTML(who, 'avatar--xs') + esc(who ? who.name : '가족') + '</span>' +
      '</div></li>';
  }

  /* --- 캡처 사진 고르기 · 압축 · 등록 --- */
  // 메뉴판 글씨가 읽히면서도 가족 문서·사진 문서를 가볍게 두는 크기
  const EATS_CAPTURE_MAX_SIDE = 900;
  const EATS_CAPTURE_BUDGET = 180 * 1024;   // 사진 한 장 목표(바이트)

  function compressEatsCapture(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) { reject(new Error('not image')); return; }
      const reader = new FileReader();
      reader.onerror = function () { reject(new Error('read')); };
      reader.onload = function () {
        const img = new Image();
        img.onerror = function () { reject(new Error('decode')); };
        img.onload = function () {
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          const scale = Math.min(1, EATS_CAPTURE_MAX_SIDE / Math.max(w, h));
          w = Math.max(1, Math.round(w * scale));
          h = Math.max(1, Math.round(h * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          let url = canvas.toDataURL('image/jpeg', 0.78);
          const qualities = [0.62, 0.5];
          for (let i = 0; i < qualities.length && dataUrlBytes(url) > EATS_CAPTURE_BUDGET; i++) {
            url = canvas.toDataURL('image/jpeg', qualities[i]);
          }
          resolve(url);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function openEatsEasy() {
    // 채팅방의 + 메뉴로 들어오면 그 방에 카드를 올릴 수 있게 기억하고, 쇼핑 화면으로 넘어간다
    const fromRoom = currentRoomId;
    if (fromRoom) closeRoom();
    openShop('eats');
    eatsCaptureRoomId = fromRoom || null;
    const linkEl = $('#eats-easy-link');
    if (linkEl) linkEl.scrollIntoView({ block: 'center' });
  }

  function pickEatsPhotos(orderId) {
    eatsCaptureTarget = orderId || null;
    const input = el.eatsPhotoInput;
    if (!input) { toast('이 기기에서는 사진을 고를 수 없어요'); return; }
    input.value = '';
    input.click();
  }

  async function handleEatsPhotoFiles(files) {
    const list = Array.prototype.slice.call(files || []).slice(0, 8);
    if (!list.length) return;
    const target = eatsCaptureTarget;
    eatsCaptureTarget = null;
    const made = [];
    for (let i = 0; i < list.length; i++) {
      try {
        made.push(await compressEatsCapture(list[i]));
      } catch (err) { /* 이미지가 아닌 파일은 건너뛴다 */ }
    }
    if (!made.length) { toast('이미지 파일만 올릴 수 있어요'); return; }
    if (target) {
      const res = FT.addCoupangEatsPhotos(target, made);
      if (!res.ok) { toast(res.error); return; }
      const order = res.order;
      toast('📸 ' + FT.coupangEatsLabel(order) + '에 캡처 ' + res.count + '장을 더했어요');
      renderAppbar();
      if (currentTab === 'shop') renderView();
      if (currentRoomId) renderMessages(false);
      return;
    }
    eatsCapturePhotos = eatsCapturePhotos.concat(made);
    toast('📸 캡처 ' + made.length + '장 준비됨 · 🍽️ 가족방에 공유하고 시작을 눌러 주세요');
    if (currentTab === 'shop') {
      const keep = el.view.scrollTop;
      renderView();
      el.view.scrollTop = keep;
    }
  }

  function submitEatsCapture() {
    const linkEl = $('#eats-easy-link');
    const link = linkEl ? linkEl.value.trim() : eatsCaptureLink;
    eatsCaptureLink = link;
    const photos = (eatsCapturePhotos || []).slice();
    if (!link && !photos.length) {
      toast('가게 링크나 메뉴 캡처 중 하나만 넣어 주세요');
      if (linkEl) linkEl.focus();
      return;
    }
    const res = FT.createCoupangEatsCapture({ url: link, photos: photos, roomId: eatsCaptureRoomId || currentRoomId });
    if (!res.ok) { toast(res.error); return; }
    const shared = FT.shareCoupangEatsStore(res.order.id);
    eatsCapturePhotos = [];
    eatsCaptureLink = '';
    eatsCaptureRoomId = null;
    shopSection = 'eats';
    renderAppbar();
    if (currentTab === 'shop') renderView();
    const room = shared.ok ? FT.getRoom(shared.roomId) : null;
    toast(shared.ok
      ? '🍽️ ' + (room ? '「' + FT.roomTitle(room) + '」' : '가족방') + '에 공유했어요' +
        (photos.length ? ' · 캡처 ' + photos.length + '장' : '')
      : '🍽️ 가게 카드를 만들었어요 · 💬 가족방 공유를 눌러 보세요');
    if (currentRoomId) renderMessages(false);
  }

  /* 배민 함께주문 링크로 바로 주문판을 만들고 가족방에 공유 */
  function submitBaeminLinkOrder() {
    const storeEl = $('#bm-easy-store');
    const noteEl = $('#bm-easy-note');
    const linkEl = $('#bm-easy-link');
    const link = linkEl ? linkEl.value.trim() : '';
    if (!link) {
      toast('배민 함께주문 링크를 붙여넣어 주세요');
      if (linkEl) linkEl.focus();
      return;
    }
    const res = FT.createBaeminOrder({
      store: storeEl ? storeEl.value.trim() : '',
      note: noteEl ? noteEl.value.trim() : '',
      link: link,
      roomId: currentRoomId
    });
    if (!res.ok) { toast(res.error); return; }
    const shared = FT.shareBaeminOrder(res.order.id);
    shopSection = 'baemin';
    renderAppbar();
    renderView();
    const room = shared.ok ? FT.getRoom(shared.roomId) : null;
    toast(shared.ok
      ? '🛵 함께주문 링크를 ' + (room ? '「' + FT.roomTitle(room) + '」' : '가족방') + '에 공유했어요'
      : '🛵 함께주문을 열었어요 · 💬 가족방에 공유를 눌러 링크를 보내세요');
  }

  /* 배민 주문판 → N빵 정산 시트 */
  function openBaeminSplit(orderId) {
    const order = FT.baeminOrder(orderId);
    if (!order) { toast('주문판을 찾을 수 없어요'); return; }
    const total = FT.baeminTotal(order);
    openSplitSheet({ total: total, memo: (order.store || order.title) + ' N빵' });
  }

  function shareBaeminOrderFromUI(orderId) {
    const res = FT.shareBaeminOrder(orderId);
    if (!res.ok) { toast(res.error); return; }
    const room = FT.getRoom(res.roomId);
    toast('💬 ' + (room ? '「' + FT.roomTitle(room) + '」' : '가족방') + '에 함께주문 링크를 보냈어요');
    renderAppbar();
    if (currentTab === 'shop') renderView();
    if (currentRoomId) renderMessages(false);
  }

  /* 쿠팡이츠 → N빵 / 가족방 공유 / 상태 */
  function openEatsSplit(storeId) {
    const order = FT.coupangEatsStore(storeId);
    if (!order) { toast('가게 주문을 찾을 수 없어요'); return; }
    openSplitSheet({ total: FT.coupangEatsStoreTotal(order), memo: FT.coupangEatsLabel(order) + ' N빵' });
  }

  function shareEatsFromUI(storeId) {
    const res = FT.shareCoupangEatsStore(storeId);
    if (!res.ok) { toast(res.error); return; }
    const room = FT.getRoom(res.roomId);
    toast('💬 ' + (room ? '「' + FT.roomTitle(room) + '」' : '가족방') + '에 쿠팡이츠 주문을 보냈어요');
    renderAppbar();
    if (currentTab === 'shop') renderView();
    if (currentRoomId) renderMessages(false);
  }

  function setEatsStatus(storeId, status) {
    const res = FT.setCoupangEatsStatus(storeId, status);
    if (!res.ok) { toast(res.error); return; }
    const label = eatsStatusLabel(status);
    toast(res.changed === false ? '이미 ' + label + '예요'
      : '🍽️ ' + (res.order.store || '쿠팡이츠') + ' · ' + label + '로 바꿨어요 · 가족방에 알렸어요');
    renderAppbar();
    if (currentTab === 'shop') renderView();
    if (currentRoomId) { renderMessages(false); renderCartBanner(); }
  }

  function openBaeminNewSheet(opts) {
    const o = opts || {};
    const order = o.id ? FT.baeminOrder(o.id) : null;
    baeminEditId = order ? order.id : null;
    const group = FT.state.rooms.find(function (r) { return r.type === 'group'; });
    baeminNewForm = {
      title: order ? order.title : (o.title || ''),
      store: order ? (order.store || '') : (o.store || ''),
      note: order ? (order.note || '') : (o.note || ''),
      when: order ? (order.when || '') : (o.when || ''),
      link: order ? (order.link || '') : (o.link || ''),
      roomId: order ? order.roomId : (o.roomId || currentRoomId || (group ? group.id : null))
    };
    const titleEl = $('#baemin-new-sheet .sheet__header h2');
    if (titleEl) titleEl.textContent = order ? '🛵 주문판 정보 수정' : '🛵 배민 공동 주문판 열기';
    el.baeminNewBody.innerHTML = baeminNewSheetHTML();
    openSheet(el.baeminNewSheet);
  }

  function baeminNewSheetHTML() {
    const f = baeminNewForm;
    const me = FT.myId();
    const editing = !!baeminEditId;
    const rooms = FT.visibleRooms().filter(function (r) { return r.memberIds.includes(me); });
    const chips = rooms.map(function (r) {
      const mine = f.roomId === r.id;
      return '<button class="pay-chip' + (mine ? ' is-active' : '') + '" type="button" data-bmroom="' + r.id + '" ' +
        'aria-pressed="' + mine + '">' + (r.type === 'group' ? '👨‍👩‍👧‍👦 ' : '💬 ') + esc(FT.roomTitle(r)) + '</button>';
    }).join('');
    return '<p class="pay-form__note" style="margin-top:0">' +
        (editing ? '제목·가게명·희망 시간·마감 메모를 고쳐요. 담긴 메뉴는 그대로예요.'
          : '주문판을 열면 고른 채팅방에 카드가 올라가고, 가족이 각자 메뉴를 담을 수 있어요.') + '</p>' +
      '<div class="pay-form__group">' +
        '<p class="pay-form__label">제목</p>' +
        '<input id="bm-new-title" class="pay-input" type="text" maxlength="30" value="' + esc(f.title) + '" ' +
          'placeholder="예: 오늘 저녁 치킨" aria-label="주문판 제목">' +
        '<p class="pay-form__label">가게명 <span>선택</span></p>' +
        '<input id="bm-new-store" class="pay-input" type="text" maxlength="30" value="' + esc(f.store) + '" ' +
          'placeholder="예: 땡초치킨 송도점" aria-label="가게명">' +
        '<p class="pay-form__label">배민 함께주문 링크 <span>선택</span></p>' +
        '<input id="bm-new-link" class="pay-input" type="url" inputmode="url" maxlength="300" value="' + esc(f.link || '') + '" ' +
          'placeholder="배민 앱에서 복사한 함께주문 주소" aria-label="배민 함께주문 링크">' +
        '<p class="pay-form__label">희망 시간 <span>눌러서 바로 지정</span></p>' +
        '<div class="pay-chips">' + baeminWhenChipsHTML(f.when, 'data-bmwhen') + '</div>' +
        '<input id="bm-new-when" class="pay-input" type="text" maxlength="30" value="' + esc(f.when) + '" ' +
          'placeholder="예: 오늘 저녁" aria-label="희망 시간">' +
        '<p class="pay-form__label">마감 메모 <span>선택</span></p>' +
        '<input id="bm-new-note" class="pay-input" type="text" maxlength="40" value="' + esc(f.note) + '" ' +
          'placeholder="예: 오후 8시까지 담아 주세요" aria-label="마감 메모">' +
        (editing ? '' : '<p class="pay-form__label">올릴 채팅방</p><div class="pay-chips">' + chips + '</div>') +
      '</div>' +
      '<button class="btn btn--primary pay-submit" type="button" data-act="create-baemin">' +
        (editing ? '수정 저장' : '🛵 주문판 열기') + '</button>';
  }

  function readBaeminNewInputs() {
    const t = $('#bm-new-title');
    if (t) baeminNewForm.title = t.value;
    const s = $('#bm-new-store');
    if (s) baeminNewForm.store = s.value;
    const w = $('#bm-new-when');
    if (w) baeminNewForm.when = w.value;
    const l = $('#bm-new-link');
    if (l) baeminNewForm.link = l.value.trim();
    const n = $('#bm-new-note');
    if (n) baeminNewForm.note = n.value;
  }

  function submitBaeminOrder() {
    readBaeminNewInputs();
    if (baeminEditId) {
      const editingId = baeminEditId;
      const res = FT.updateBaeminOrder(editingId, {
        title: baeminNewForm.title, store: baeminNewForm.store,
        when: baeminNewForm.when, note: baeminNewForm.note, link: baeminNewForm.link
      });
      if (!res.ok) { toast(res.error); return; }
      baeminEditId = null;
      closeSheets();
      toast('주문판 정보를 고쳤어요');
      if (baeminOpenId === editingId) renderBaeminSheet();
      renderAppbar();
      if (currentTab === 'shop') renderView();
      return;
    }
    const res = FT.createBaeminOrder(baeminNewForm);
    if (!res.ok) { toast(res.error); return; }
    const orderId = res.order.id;
    closeSheets();
    shopSection = 'baemin';
    currentTab = 'shop';
    renderAppbar();
    renderView();
    updateTabbar();
    toast('🛵 주문판을 열었어요 · 가족이 메뉴를 담을 수 있어요');
    setTimeout(function () { openBaeminSheet(orderId); }, 260);
  }

  function openBaeminSheet(orderId) {
    const order = FT.baeminOrder(orderId);
    if (!order) return;
    baeminOpenId = orderId;
    baeminItemForm = { orderId: orderId, itemId: null, memberId: FT.myId(), menu: '', option: '', qty: 1, price: 0 };
    $('#baemin-title').textContent = '🛵 ' + order.title;
    renderBaeminSheet();
    if (el.baeminBody) el.baeminBody.scrollTop = 0;
    openSheet(el.baeminSheet);
  }

  function renderBaeminSheet() {
    const y = el.baeminBody ? el.baeminBody.scrollTop : 0;
    el.baeminBody.innerHTML = baeminSheetHTML();
    if (el.baeminBody) el.baeminBody.scrollTop = y;
  }

  function baeminPriceText(item) {
    const price = Number(item.price) || 0;
    return price > 0 ? FT.fmtWon(price * (Number(item.qty) || 0)) + '원' : '가격 미정';
  }
  function baeminUnknownCount(items) {
    return (items || []).filter(function (i) { return !(Number(i.price) > 0); }).length;
  }

  function baeminSheetHTML() {
    const order = FT.baeminOrder(baeminOpenId);
    if (!order) return '<p class="shop-empty">주문판을 찾을 수 없어요.</p>';
    const closed = order.status === 'closed';
    const items = FT.baeminItems(order);
    const total = FT.baeminTotal(order);
    const totals = FT.baeminMemberTotals(order);
    const qty = items.reduce(function (s, i) { return s + (Number(i.qty) || 0); }, 0);
    const creator = memberById(order.createdBy);
    const f = baeminItemForm;
    const editing = !!f.itemId;

    const groups = totals.map(function (mt) {
      const m = memberById(mt.memberId);
      const mine = items.filter(function (i) { return i.memberId === mt.memberId; });
      const unknownMine = baeminUnknownCount(mine);
      return '<div class="bm-group">' +
        '<div class="bm-group__head">' + avatarHTML(m, 'avatar--xs') +
          '<b>' + esc(m ? m.name : '가족') + '</b><span>' +
            (mt.amount > 0 ? FT.fmtWon(mt.amount) + '원' : '가격 미정') +
            (unknownMine && mt.amount > 0 ? ' · 미정 ' + unknownMine + '개' : '') + '</span></div>' +
        '<ul class="bm-items">' + mine.map(function (i) {
          return '<li><div class="bm-item__body"><b>' + esc(i.menu) + '</b>' +
            (i.option ? '<em>' + esc(i.option) + '</em>' : '') +
            '<span>' + i.qty + '개 · ' + baeminPriceText(i) + '</span></div>' +
            (closed ? '' : '<div class="bm-item__acts">' +
              '<button type="button" data-act="bm-edit" data-id="' + i.id + '">수정</button>' +
              '<button class="bm-del" type="button" data-act="bm-del" data-id="' + i.id + '" aria-label="메뉴 삭제">✕</button></div>') +
            '</li>';
        }).join('') + '</ul></div>';
    }).join('');

    const memberChips = FT.state.members.map(function (m) {
      const on = f.memberId === m.id;
      return '<button class="pay-chip pay-chip--person' + (on ? ' is-active' : '') + '" type="button" ' +
        'data-bm-member="' + m.id + '" aria-pressed="' + on + '">' + avatarHTML(m, 'avatar--xs') +
        '<span>' + esc(m.name) + '</span>' + (m.id === FT.myId() ? '<em>나</em>' : '') + '</button>';
    }).join('');

    const table = '<table class="bm-table"><thead><tr><th>메뉴</th><th>수량</th><th>금액</th></tr></thead><tbody>' +
      (items.length ? items.map(function (i) {
        return '<tr><td>' + esc(i.menu) + '</td><td>' + i.qty + '</td><td>' +
          (Number(i.price) > 0 ? FT.fmtWon(i.price * i.qty) : '<i class="bm-tbd">미정</i>') + '</td></tr>';
      }).join('') : '<tr><td colspan="3" class="bm-table__empty">아직 담긴 메뉴가 없어요</td></tr>') +
      '</tbody><tfoot><tr><td>총합계</td><td>' + qty + '개</td><td><b>' + FT.fmtWon(total) + '원</b></td></tr></tfoot></table>';

    const unknown = baeminUnknownCount(items);
    const shareN = totals.length >= 2 ? totals.length : FT.state.members.length;
    const per = shareN ? Math.round(total / shareN) : 0;

    return '<div class="bm-sheet">' +
      '<div class="bm-head">' +
        '<div><p>' + (order.store ? '🏪 ' + esc(order.store) + ' · ' : '') +
          (creator ? esc(creator.name) + ' 열음' : '가족 주문') + '</p></div>' +
        '<span class="bm-state is-' + esc(order.status) + '">' + (closed ? '마감' : '주문 중') + '</span>' +
      '</div>' +
      '<div class="bm-toolbar">' +
        (closed ? '' : '<button class="mini-act" type="button" data-act="baemin-info-edit" data-id="' + order.id + '">✏️ 주문판 정보 수정</button>') +
        '<button class="mini-act is-del" type="button" data-act="baemin-del" data-id="' + order.id + '">🗑 주문판 삭제</button>' +
      '</div>' +
      (order.when ? '<p class="bm-note bm-when">🕒 희망 시간 <b>' + esc(order.when) + '</b></p>'
        : (closed ? '' : '<p class="bm-note bm-when">🕒 희망 시간을 눌러 정해 보세요</p>')) +
      (closed ? '' : '<div class="pay-chips bm-when__chips">' + baeminWhenChipsHTML(order.when, 'data-bmwhen') + '</div>') +
      (order.note ? '<p class="bm-note">⏰ ' + esc(order.note) + '</p>' : '') +
      (closed ? '' : '<button class="btn btn--primary bm-quick" type="button" data-act="bm-focus">➕ 내 메뉴 담기</button>') +

      '<div class="bm-total"><span>총합계</span><b>' + FT.fmtWon(total) + '<em>원</em></b>' +
        '<span class="bm-total__sub">' + totals.length + '명 · ' + qty + '개 · 1인당 약 ' + FT.fmtWon(per) + '원' +
          (unknown ? ' · 가격 미정 ' + unknown + '개' : '') + '</span></div>' +

      (groups ? '<div class="bm-groups">' + groups + '</div>'
        : '<p class="shop-empty bm-empty">아직 담긴 메뉴가 없어요.<br>가족에게 채팅방에서 담으라고 하거나, ' +
          '<b>➕ 내 메뉴 담기</b>로 지금 바로 적어 보세요.</p>') +

      '<h3 class="section-title" style="margin:16px 4px 8px">메뉴 요약표</h3>' + table +

      (closed
        ? '<div class="bm-closed">✅ 주문 마감 · ' + FT.fmtWon(total) + '원 N빵 정산을 보냈어요</div>'
        : '<div class="bm-form">' +
            '<h3 class="section-title" style="margin:16px 4px 8px" id="bm-form-title">' + (editing ? '메뉴 수정' : '내 메뉴 담기') + '</h3>' +
            '<p class="pay-form__label">누구 메뉴인가요?</p><div class="pay-chips">' + memberChips + '</div>' +
            '<input id="bm-menu" class="pay-input" type="text" maxlength="30" value="' + esc(f.menu) + '" ' +
              'placeholder="메뉴명 (예: 후라이드 치킨)" aria-label="메뉴명">' +
            '<input id="bm-option" class="pay-input" type="text" maxlength="30" value="' + esc(f.option) + '" ' +
              'placeholder="옵션/맵기 (예: 순한맛 · 1마리)" aria-label="옵션">' +
            '<div class="shop-row2">' +
              '<label class="shop-field"><span>수량</span>' +
                '<input id="bm-qty" class="pay-input" type="number" min="1" max="20" inputmode="numeric" value="' + (f.qty || 1) + '" aria-label="수량"></label>' +
              '<label class="shop-field"><span>가격(원)</span>' +
                '<input id="bm-price" class="pay-input" type="number" min="0" step="100" inputmode="numeric" value="' + (f.price || '') + '" placeholder="모르면 비워 두세요" aria-label="가격"></label>' +
            '</div>' +
            '<p class="bm-live" id="bm-live">' + baeminLiveHTML() + '</p>' +
            '<button class="btn btn--primary pay-submit" type="button" data-act="bm-add">' +
              (editing ? '수정 저장' : '메뉴 담기') + '</button>' +
            (editing ? '<button class="btn btn--ghost pay-submit" type="button" data-act="bm-cancel-edit">수정 취소</button>' : '') +
          '</div>') +

      '<div class="bm-actions">' +
        '<button class="btn bm-copy" type="button" data-act="copy-baemin"><em class="bm-step">①</em> 📋 담은 메뉴 전체 복사</button>' +
        '<a class="btn btn--ghost bm-appbtn" href="baemin://" data-act="open-baemin-app" data-fallback="https://www.baemin.com/"><em class="bm-step">②</em> 🛵 배민 앱 열기</a>' +
      '</div>' +
      '<p class="pay-form__note bm-flow-note">①로 담은 메뉴를 복사한 뒤 ②로 배민 앱을 열어 붙여넣으면 돼요.</p>' +
      (closed
        ? '<button class="btn btn--ghost bm-close" type="button" data-act="go-pay">페이에서 정산 보기</button>'
        : '<button class="btn btn--primary bm-close" type="button" data-act="close-baemin">주문 완료 · N빵 정산</button>') +
      '<p class="pay-form__note">배민 앱에서 주문한 뒤, 총액으로 가족 페이 N빵 정산 봉투를 보내요.</p>' +
      '</div>';
  }

  function baeminLiveHTML() {
    const f = baeminItemForm;
    const amount = (Number(f.price) || 0) * (Number(f.qty) || 0);
    return amount > 0
      ? '이 메뉴 합계 <b>' + FT.fmtWon(amount) + '원</b>'
      : '이 메뉴 합계 <b>가격 미정</b> · 가격은 나중에 채워도 돼요';
  }

  function readBaeminInputs() {
    const menuEl = $('#bm-menu');
    if (menuEl) baeminItemForm.menu = menuEl.value;
    const optEl = $('#bm-option');
    if (optEl) baeminItemForm.option = optEl.value;
    const qtyEl = $('#bm-qty');
    if (qtyEl) baeminItemForm.qty = Math.max(1, Math.min(20, Number(qtyEl.value) || 1));
    const priceEl = $('#bm-price');
    if (priceEl) baeminItemForm.price = Number(String(priceEl.value).replace(/[^0-9]/g, '')) || 0;
  }

  function refreshBaeminLive() {
    readBaeminInputs();
    const box = $('#bm-live', el.baeminBody);
    if (box) box.innerHTML = baeminLiveHTML();
  }

  function submitBaeminItem() {
    readBaeminInputs();
    const f = baeminItemForm;
    const opts = { memberId: f.memberId, menu: f.menu, option: f.option, qty: f.qty, price: f.price };
    const res = f.itemId
      ? FT.updateBaeminItem(baeminOpenId, f.itemId, opts)
      : FT.addBaeminItem(baeminOpenId, opts);
    if (!res.ok) { toast(res.error); return; }
    toast(f.itemId ? '메뉴를 수정했어요'
      : ((Number(f.price) || 0) > 0
        ? '🛵 ' + FT.fmtWon(f.price * f.qty) + '원 메뉴를 담았어요'
        : '🛵 메뉴를 담았어요 · 가격은 나중에 채워도 돼요'));
    baeminItemForm = { orderId: baeminOpenId, itemId: null, memberId: f.memberId, menu: '', option: '', qty: 1, price: 0 };
    renderBaeminSheet();
    renderAppbar();
    if (currentTab === 'shop') renderView();
  }

  function loadBaeminItemForEdit(itemId) {
    const order = FT.baeminOrder(baeminOpenId);
    const item = order && (order.items || []).find(function (i) { return i.id === itemId; });
    if (!item) return;
    baeminItemForm = { orderId: baeminOpenId, itemId: item.id, memberId: item.memberId,
      menu: item.menu, option: item.option || '', qty: item.qty, price: item.price };
    renderBaeminSheet();
    const menuEl = $('#bm-menu');
    if (menuEl) menuEl.focus({ preventScroll: true });
  }

  function closeBaemin() {
    const res = FT.closeBaeminOrder(baeminOpenId);
    if (!res.ok) { toast(res.error); return; }
    toast('주문을 마감하고 N빵 정산 봉투를 보냈어요 · 1인당 ' + FT.fmtWon(Math.round(res.total / res.participants)) + '원');
    baeminItemForm = { orderId: baeminOpenId, itemId: null, memberId: FT.myId(), menu: '', option: '', qty: 1, price: 0 };
    renderBaeminSheet();
    renderAppbar();
    if (currentTab === 'shop') renderView();
  }

  /* 주문판 내용을 그대로 복사해 배민 앱·가족 단톡에 붙여넣기 */
  function baeminCopyText(order) {
    const items = FT.baeminItems(order);
    const lines = ['[배민] ' + order.title];
    if (order.store) lines.push('가게: ' + order.store);
    if (order.when) lines.push('희망 시간: ' + order.when);
    if (order.note) lines.push('메모: ' + order.note);
    lines.push('');
    if (!items.length) lines.push('(담은 메뉴 없음)');
    items.forEach(function (i) {
      const who = memberById(i.memberId);
      lines.push('· ' + (who ? who.name : '가족') + ': ' + i.menu +
        (i.option ? ' (' + i.option + ')' : '') + ' ×' + i.qty + ' · ' + baeminPriceText(i));
    });
    const unknown = baeminUnknownCount(items);
    lines.push('');
    lines.push('총 ' + FT.fmtWon(FT.baeminTotal(order)) + '원' + (unknown ? ' (가격 미정 ' + unknown + '개 별도)' : ''));
    return lines.join('\n');
  }

  function copyBaeminOrder() {
    const order = FT.baeminOrder(baeminOpenId);
    if (!order) { toast('주문판을 찾을 수 없어요'); return; }
    copyText(baeminCopyText(order), '📋 주문 내용을 복사했어요 · 배민 앱에 붙여넣으세요');
  }

  function setBaeminWhen(when) {
    const order = FT.baeminOrder(baeminOpenId);
    if (!order) return;
    const next = String(when || '').trim();
    const res = FT.updateBaeminOrder(baeminOpenId, { when: next });
    if (!res.ok) { toast(res.error); return; }
    toast(next ? '🕒 희망 시간을 ' + next + '(으)로 정했어요' : '희망 시간을 지웠어요');
    renderBaeminSheet();
    if (currentTab === 'shop') renderView();
  }

  function openBaeminApp(fallback) {
    const url = fallback || 'https://www.baemin.com/';
    if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
      window.location.href = 'baemin://';
      setTimeout(function () { window.open(url, '_blank', 'noopener'); }, 900);
    } else {
      window.open(url, '_blank', 'noopener');
    }
  }

  /* =========================================================
     🧭 여행 가이드북 (130개 코스 · 가족톡 공유 · 가족 캘린더)
     ========================================================= */
  const TRAVEL_CATS = [
    { id: 'all', label: '전체' },
    { id: 'domestic', label: '국내 여행' },
    { id: 'overseas', label: '국외 여행' },
    { id: 'private-camping', label: '프라이빗 캠핑' },
    { id: 'kids', label: '아이와 함께' },
    { id: 'cablecar', label: '케이블카' },
    { id: 'train', label: '관광열차' },
    { id: 'spa', label: '온천·스파' }
  ];
  const TRAVEL_EMOJI = { domestic: '🏞️', overseas: '✈️', 'private-camping': '🏕️', kids: '🧸', cablecar: '🚠', train: '🚂', spa: '♨️' };

  function openTravel() {
    if (currentTab !== 'travel') travelPrevTab = currentTab;
    currentTab = 'travel';
    renderAppbar();
    renderView();
    updateTabbar();
  }

  function travelCounts() {
    const counts = { all: 0 };
    TRAVEL_CATS.forEach(function (c) { if (c.id !== 'all') counts[c.id] = 0; });
    FT.travelCourses().forEach(function (c) {
      if (FT.travelHidden(c.id)) return;
      counts.all += 1;
      if (counts[c.category] != null) counts[c.category] += 1;
    });
    return counts;
  }

  /* ---- 여행 조건(인원·기간·이동수단) ---- */
  const TRAVEL_PEOPLE = [
    { id: 'all', label: '전체' }, { id: '2', label: '2인' },
    { id: '3', label: '3인' }, { id: '4', label: '4인' }
  ];
  const TRAVEL_DURATIONS = [
    { id: 'all', label: '전체' }, { id: 'day', label: '당일' },
    { id: '1n2d', label: '1박2일' }, { id: '2n3d', label: '2박3일+' }
  ];
  const TRAVEL_MODES = [
    { id: 'all', label: '전체' }, { id: 'car', label: '🚗 자차' },
    { id: 'transit', label: '🚌 대중교통' }
  ];

  /* duration 문자열("1박 2일", "3박 4일" …)을 세 갈래로 묶는다 */
  function travelDurationBucket(duration) {
    const s = String(duration || '');
    const m = s.match(/(\d+)\s*박/);
    if (!m) return 'day';
    const nights = Number(m[1]) || 0;
    if (nights <= 0) return 'day';
    if (nights === 1) return '1n2d';
    return '2n3d';
  }
  function travelModeLabel(modeId) {
    if (modeId === 'transit') return '대중교통';
    if (modeId === 'car') return '자차';
    return '이동수단';
  }
  function travelEstimatePeople() {
    if (travelPeople === 'all') return 2;
    return Number(travelPeople) || 2;
  }
  function travelEstimateMode(course) {
    if (travelMode !== 'all') return travelMode;
    return travelHasMode(course, 'transit') ? 'transit' : 'car';
  }
  function travelFilterActive() {
    return travelPeople !== 'all' || travelDuration !== 'all' || travelMode !== 'all';
  }

  function travelMatches(c) {
    if (travelCat !== 'all' && c.category !== travelCat) return false;
    if (travelDuration !== 'all' && travelDurationBucket(c.duration) !== travelDuration) return false;
    if (travelMode !== 'all' && !travelHasMode(c, travelMode)) return false;
    const q = travelQuery.trim().toLowerCase();
    if (!q) return true;
    const hay = [c.title, c.region, c.season, c.summary, c.category_label, (c.tags || []).join(' '),
      (c.itinerary || []).map(function (i) { return i.place + ' ' + i.title; }).join(' ')].join(' ').toLowerCase();
    return hay.indexOf(q) >= 0;
  }

  function travelFiltered() {
    return FT.travelCourses().filter(function (c) { return !FT.travelHidden(c.id) && travelMatches(c); });
  }

  /* ---- 코스별 예상 견적 (여행 가이드북과 같은 계산식) ---- */
  function travelModes(course) {
    return (course.cost_breakdown && course.cost_breakdown.transport_modes) || [];
  }
  function travelHasMode(course, modeId) {
    return travelModes(course).some(function (m) { return m.id === modeId; });
  }
  function travelLodging(course, people) {
    const list = ((course.cost_breakdown && course.cost_breakdown.lodging) || []).slice();
    if (!list.length) return null;
    const fit = list.filter(function (l) { return (l.max_people || 2) >= people; });
    const pool = fit.length ? fit : list;
    pool.sort(function (a, b) { return a.price - b.price; });
    return pool[0];
  }

  /* ---- 기간 (원래 일정 · 당일 · 1박2일 · 2박3일 · 3박4일) ---- */
  const TRAVEL_DURATION_PICKS = [
    { id: 'orig', label: '원래 일정', nights: null },
    { id: 'day', label: '당일', nights: 0 },
    { id: '1n2d', label: '1박 2일', nights: 1 },
    { id: '2n3d', label: '2박 3일', nights: 2 },
    { id: '3n4d', label: '3박 4일', nights: 3 }
  ];
  function travelBaseNights(course) {
    const m = String((course && course.duration) || '').match(/(\d+)\s*박/);
    return m ? (Number(m[1]) || 0) : 0;
  }
  function travelBaseDays(course) {
    const m = String((course && course.duration) || '').match(/(\d+)\s*일/);
    if (m) return Math.max(1, Number(m[1]) || 1);
    return travelBaseNights(course) + 1;
  }
  function travelDurationOf(course, id) {
    const baseNights = travelBaseNights(course);
    const baseDays = travelBaseDays(course);
    const pick = TRAVEL_DURATION_PICKS.filter(function (d) { return d.id === id; })[0];
    const useOrig = !pick || pick.id === 'orig';
    const nights = useOrig ? baseNights : pick.nights;
    const days = nights + 1;
    return {
      id: useOrig ? 'orig' : pick.id,
      label: useOrig ? (course.duration || (baseNights ? baseNights + '박 ' + (baseNights + 1) + '일' : '당일')) : pick.label,
      nights: nights, days: days,
      baseNights: baseNights, baseDays: baseDays,
      changed: nights !== baseNights
    };
  }

  function travelCalc(course, people, modeId, durationId) {
    const modes = travelModes(course);
    const mode = modes.filter(function (m) { return m.id === modeId; })[0];
    if (!mode) return null;
    const cb = course.cost_breakdown || {};
    const dur = travelDurationOf(course, durationId);
    const dayScale = dur.baseDays ? dur.days / dur.baseDays : 1;
    const lines = [];
    function push(group, item, scale) {
      const unit = item.unit || 'per_group';
      const qty = unit === 'per_person' ? people : 1;
      const amount = Math.round(item.price * qty * (scale == null ? 1 : scale));
      lines.push({ group: group, label: item.label, unit: unit, qty: qty, price: item.price, amount: amount, scaled: !!scale && scale !== 1 });
    }
    (mode.items || []).forEach(function (i) { push('이동', i); });      // 왕복 교통비는 기간과 상관없이 그대로
    const lod = travelLodging(course, people);
    if (dur.nights > 0) {
      if (lod && dur.baseNights > 0) {
        const perNight = Math.round(lod.price / dur.baseNights);
        lines.push({
          group: '숙박', label: lod.label + (dur.nights !== dur.baseNights ? ' · ' + dur.nights + '박' : ''),
          unit: 'per_group', qty: 1, price: perNight, amount: perNight * dur.nights,
          scaled: dur.nights !== dur.baseNights
        });
      } else {
        // 원래 당일 코스라 숙박 항목이 없는데 1박 이상을 고른 경우 — 합리적 추정치
        const perNight = people >= 4 ? 160000 : 120000;
        lines.push({
          group: '숙박', label: '숙박(추가 추정) · 1박 ' + fmtWon(perNight) + '원',
          unit: 'per_group', qty: 1, price: perNight, amount: perNight * dur.nights,
          scaled: true, estimated: true
        });
      }
    }
    (cb.food_items || []).forEach(function (i) { push('식비', i, dayScale); });
    (cb.admission_items || []).forEach(function (i) { push('입장·주차', i, dayScale); });
    const total = lines.reduce(function (s, l) { return s + l.amount; }, 0);
    return { mode: mode, lodging: lod, lines: lines, total: total, perPerson: total / people, duration: dur };
  }
  function travelMainEstimate(course, opts) {
    const o = opts || {};
    const people = o.people || travelEstimatePeople();
    const modeId = o.mode || travelEstimateMode(course);
    if (!travelHasMode(course, modeId)) return null;
    const r = travelCalc(course, people, modeId, o.durationId);
    if (!r) return null;
    return {
      people: people, modeId: modeId, modeLabel: travelModeLabel(modeId),
      total: r.total, perPerson: r.perPerson, duration: r.duration
    };
  }
  /* 채팅 말풍선 카드는 여행 화면 필터와 상관없이 늘 같은 기본값(2인)으로 */
  function travelDefaultEstimate(course) {
    const modeId = travelHasMode(course, 'transit') ? 'transit' : 'car';
    return travelMainEstimate(course, { people: 2, mode: modeId });
  }

  /* ---- 여행 화면 ---- */
  function travelHTML() {
    const counts = travelCounts();
    const total = counts.all;
    if (!FT.travelLoaded()) {
      const meta = FT.travelMeta();
      return '<div class="travel-view">' +
        '<div class="travel-empty">🧭 <b>여행 가이드북</b><br>' +
        (meta && meta.error === undefined && total === 0
          ? '여행 코스를 불러오는 중이에요…'
          : '여행 코스를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.') +
        '</div></div>';
    }
    const meta = FT.travelMeta();
    const tabs = TRAVEL_CATS.map(function (c) {
      const on = travelCat === c.id;
      return '<button class="travel-tab' + (on ? ' is-active' : '') + '" type="button" data-act="travel-cat" data-id="' + c.id + '" ' +
        'role="tab" aria-selected="' + on + '">' + esc(c.label) +
        '<b>' + (counts[c.id] || 0) + '</b></button>';
    }).join('');

    return '<div class="travel-view">' +
      '<div class="travel-hero">' +
        '<div class="travel-hero__text">' +
          '<b>가족 여행 가이드북 · ' + total + '개 코스</b>' +
          '<span>' + esc((meta.updated_label || '').slice(0, 10)) + ' 기준 확인된 장소·요금으로 짜여 있어요</span>' +
        '</div>' +
        '<span class="travel-hero__emoji" aria-hidden="true">🧭</span>' +
      '</div>' +
      '<div class="travel-tabs" role="tablist" aria-label="여행 카테고리">' + tabs + '</div>' +
      travelHiddenHTML() +
      travelFiltersHTML() +
      '<div class="travel-search">' +
        '<svg viewBox="0 0 24 24" class="ico travel-search__ico"><circle cx="11" cy="11" r="6.4"/><path d="M15.8 15.8 20.5 20.5"/></svg>' +
        '<input id="travel-q" class="travel-search__input" type="search" placeholder="지역·테마 검색 (예: 강원, 바다, 케이블카)" ' +
          'aria-label="여행 코스 검색" value="' + esc(travelQuery) + '">' +
      '</div>' +
      '<p class="travel-hint">💡 코스를 누르면 <b>기간·인원</b>을 내 일정에 맞게 바꿀 수 있어요.</p>' +
      '<p class="travel-count" id="travel-count">' + travelCountLabel() + '</p>' +
      '<div class="travel-list" id="travel-list">' + travelListHTML() + '</div>' +
      '<p class="travel-note">요금·영업시간은 코스별 확인일 기준이고, 숙소·식당 값은 날짜와 현장 사정에 따라 달라져요.</p>' +
      '</div>';
  }

  /* 숨긴 코스 — 목록 위에서 하나씩·모두 되살리기 */
  function travelHiddenHTML() {
    const hiddenIds = (FT.state.travelPrefs && FT.state.travelPrefs.hidden) || [];
    if (!hiddenIds.length) return '';
    const rows = hiddenIds.map(function (id) {
      const c = FT.travelCourse(id);
      if (!c) return '';
      return '<li><span>' + esc(FT.travelTitle(c)) + '</span>' +
        '<button class="mini-act" type="button" data-act="travel-restore" data-id="' + esc(c.id) + '">되살리기</button></li>';
    }).join('');
    return '<details class="travel-hidden">' +
        '<summary>🙈 숨긴 코스 ' + hiddenIds.length + '개 · 눌러서 되살리기</summary>' +
        '<ul class="travel-hidden__list">' + rows + '</ul>' +
        '<button class="btn btn--ghost btn--sm" type="button" data-act="travel-restore-all">모두 되살리기</button>' +
      '</details>';
  }

  /* 코드 탭 아래 · 검색 위 선택 바 (인원 · 기간 · 이동수단) */
  function travelFiltersHTML() {
    function row(kind, label, options, current, extra) {
      const chips = options.map(function (o) {
        const on = o.id === current;
        return '<button class="travel-filter__chip' + (on ? ' is-active' : '') + '" type="button" ' +
          'data-act="travel-filter" data-kind="' + kind + '" data-id="' + o.id + '" ' +
          'aria-pressed="' + on + '">' + esc(o.label) + '</button>';
      }).join('');
      return '<div class="travel-filter__row"><span class="travel-filter__label">' + label + '</span>' +
        '<div class="travel-filter__chips">' + chips + (extra || '') + '</div></div>';
    }
    const reset = travelFilterActive()
      ? '<div class="travel-filter__foot">' +
          '<button class="travel-filter__reset" type="button" data-act="travel-filter-reset">조건 지우기</button>' +
        '</div>'
      : '';
    return '<div class="travel-filters" aria-label="여행 조건">' +
      row('people', '👥 인원', TRAVEL_PEOPLE, travelPeople) +
      row('duration', '🗓 기간', TRAVEL_DURATIONS, travelDuration) +
      row('mode', '🚗 이동', TRAVEL_MODES, travelMode) +
      reset +
      '</div>';
  }

  function travelCountLabel() {
    const n = travelFiltered().length;
    const all = travelCounts().all;
    return n === all ? '전체 ' + all + '개 코스' : all + '개 중 ' + n + '개 코스';
  }

  function travelListHTML() {
    const list = travelFiltered();
    if (!list.length) {
      const hint = travelDuration !== 'all'
        ? '이 기간에 맞는 코스가 아직 없어요.<br><span>다른 기간을 골라 보세요.</span>'
        : travelMode !== 'all'
          ? '이 이동수단으로 갈 수 있는 코스가 없어요.<br><span>다른 이동수단을 골라 보세요.</span>'
          : '조건에 맞는 코스가 없어요.<br><span>다른 지역이나 테마로 찾아보세요.</span>';
      return '<div class="travel-empty">🔍 ' + hint + '</div>';
    }
    return list.map(travelCardItemHTML).join('');
  }

  function travelCardItemHTML(c) {
    const est = travelMainEstimate(c);
    const memo = FT.travelMemo(c.id);
    return '<button class="travel-card" type="button" data-act="travel-course" data-id="' + esc(c.id) + '" ' +
      'data-cat="' + esc(c.category) + '" aria-label="' + esc(FT.travelTitle(c)) + ' 상세 보기">' +
      '<span class="travel-card__top">' +
        '<em class="travel-cat is-' + esc(c.category) + '">' + (TRAVEL_EMOJI[c.category] || '🧭') + ' ' + esc(c.category_label || '') + '</em>' +
        '<span class="travel-card__dur">' + esc(c.duration || '') + '</span>' +
      '</span>' +
      '<b class="travel-card__title">' + esc(FT.travelTitle(c)) + '</b>' +
      '<span class="travel-card__region">📍 ' + esc(c.region || '') + (c.season ? ' · ' + esc(c.season) : '') + '</span>' +
      '<span class="travel-card__summary">' + esc(c.summary || '') + '</span>' +
      (memo ? '<span class="travel-card__memo">📝 ' + esc(memo) + '</span>' : '') +
      (c.tags && c.tags.length
        ? '<span class="travel-card__tags">' + c.tags.slice(0, 4).map(function (t) { return '<i>#' + esc(t) + '</i>'; }).join('') + '</span>'
        : '') +
      (est
        ? '<span class="travel-card__foot"><span>' + est.people + '인 · ' + est.modeLabel + ' 예상</span>' +
          '<b>' + FT.fmtWon(est.total) + '원</b><em>상세 ›</em></span>'
        : '') +
      '</button>';
  }

  function renderTravelList() {
    const box = $('#travel-list');
    if (box) box.innerHTML = travelListHTML();
    const cnt = $('#travel-count');
    if (cnt) cnt.textContent = travelCountLabel();
    $$('#view .travel-tab').forEach(function (b) {
      const on = b.getAttribute('data-id') === travelCat;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }

  /* 조건 칩만 다시 칠한다 (목록 스크롤·검색어를 건드리지 않는다) */
  function renderTravelFilters() {
    const box = $('#view .travel-filters');
    if (!box) return;
    box.outerHTML = travelFiltersHTML();
  }

  /* ---- 코스 상세 시트 ---- */
  function openTravelCourse(courseId) {
    const course = FT.travelCourse(courseId);
    if (!course) { toast('여행 코스를 찾을 수 없어요'); return; }
    travelOpenId = course.id;
    travelDurationId = 'orig';
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 3);
    travelForm = { roomId: FT.familyRoomId(), date: FT_ymd(tomorrow), durationId: 'orig', noteTitle: '', noteMemo: '' };
    renderTravelSheet();
    if (el.travelBody) el.travelBody.scrollTop = 0;
    openSheet(el.travelSheet);
  }

  function renderTravelSheet() {
    const course = FT.travelCourse(travelOpenId);
    if (!course) return;
    const y = el.travelBody ? el.travelBody.scrollTop : 0;
    $('#travel-title').textContent = '🧭 ' + (course.category_label || '여행 코스');
    el.travelBody.innerHTML = travelSheetHTML(course);
    if (el.travelBody) el.travelBody.scrollTop = y;
  }

  function travelSheetHTML(c) {
    const existing = FT.calendarForCourse(c.id);
    const rooms = FT.visibleRooms().filter(function (r) { return r.memberIds.indexOf(FT.myId()) >= 0; });
    const roomChips = rooms.map(function (r) {
      const on = r.id === (travelForm.roomId || FT.familyRoomId());
      const ico = r.type === 'group' ? '👨‍👩‍👧‍👦' : '💬';
      return '<button class="travel-room' + (on ? ' is-active' : '') + '" type="button" data-troom="' + esc(r.id) + '" ' +
        'aria-pressed="' + on + '">' + ico + ' ' + esc(FT.roomTitle(r)) + '</button>';
    }).join('');

    const days = [];
    (c.itinerary || []).forEach(function (i) {
      if (days.indexOf(i.day) < 0) days.push(i.day);
    });
    days.sort(function (a, b) { return a - b; });
    const itinerary = days.map(function (d) {
      const items = (c.itinerary || []).filter(function (i) { return i.day === d; });
      return '<div class="tv-day">' +
        '<p class="tv-day__head"><b>' + d + '일차</b><span>' + items.length + '곳</span></p>' +
        '<ol class="tv-stops">' + items.map(function (i) {
          return '<li class="tv-stop">' +
            '<span class="tv-stop__time">' + esc(i.time || '') + '</span>' +
            '<div class="tv-stop__body"><b>' + esc(i.title || '') + '</b>' +
              '<span class="tv-stop__place">' + esc(i.place || '') + (i.cost ? ' · ' + esc(i.cost) : '') + '</span>' +
              (i.tip ? '<span class="tv-stop__tip">💡 ' + esc(i.tip) + '</span>' : '') +
            '</div></li>';
        }).join('') + '</ol></div>';
    }).join('');

    const dur = travelDurationOf(c, travelDurationId);
    const pref = FT.travelPref(c.id) || {};
    const hidden = FT.travelHidden(c.id);
    return '<div class="tv-head">' +
        '<h3 class="tv-title">' + esc(FT.travelTitle(c)) + '</h3>' +
        '<p class="tv-meta">📍 ' + esc(c.region || '') + (c.season ? ' · ' + esc(c.season) : '') +
          ' · ' + esc(c.duration || '') + '</p>' +
        '<div class="tv-tags">' + (c.tags || []).map(function (t) { return '<span>#' + esc(t) + '</span>'; }).join('') + '</div>' +
        (c.private_badge ? '<p class="tv-badge">🔒 ' + esc(c.private_badge) + '</p>' : '') +
        (FT.travelMemo(c.id) ? '<p class="tv-mymemo">📝 ' + esc(FT.travelMemo(c.id)) + '</p>' : '') +
      '</div>' +
      '<p class="tv-summary">' + esc(c.summary || '') + '</p>' +

      '<section class="tv-section"><h4>왜 이 코스인가요</h4>' +
        '<ul class="tv-why">' + (c.why_recommend || []).map(function (w) {
          return '<li><b>' + esc(w.reason) + '</b><span>' + esc(w.detail) + '</span></li>';
        }).join('') + '</ul></section>' +

      '<section class="tv-section"><h4>일정 ' + esc(c.duration || '') + '</h4>' + itinerary + '</section>' +

      '<section class="tv-section"><h4>예상 견적 <span class="tv-sub">숙박 포함 · 확인일 ' + esc(c.verified_at || '') + '</span></h4>' +
        travelPickHTML(c) +
        travelCostGridHTML(c) +
        '<p class="tv-note">숙박은 인원에 맞는 가장 저렴한 상품으로 계산했어요. 식비·입장료 추정치가 포함되어 실제 결제액과 다를 수 있어요.</p>' +
      '</section>' +

      ((c.warnings && c.warnings.length)
        ? '<section class="tv-section"><h4>가기 전 확인</h4><ul class="tv-warn">' +
          c.warnings.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul></section>'
        : '') +

      '<section class="tv-section tv-mine">' +
        '<h4>내 메모</h4>' +
        '<p class="tv-sub">제목·메모를 내 식으로 바꿔 둘 수 있어요. 가족에게 공유할 때도 이 제목으로 나가요.</p>' +
        '<input id="travel-note-title" class="pay-input" type="text" maxlength="40" value="' + esc(pref.title || '') + '" ' +
          'placeholder="' + esc(c.title) + '" aria-label="내 코스 제목">' +
        '<textarea id="travel-note-memo" class="pay-input edit-text" rows="3" maxlength="400" ' +
          'placeholder="예: 유모차 필요 · 점심은 순두부집" aria-label="내 여행 메모">' + esc(pref.memo || '') + '</textarea>' +
        '<button class="btn btn--primary btn--sm" type="button" data-tact="travel-save-note">메모 저장</button>' +
        '<div class="tv-mine__foot">' +
          (hidden
            ? '<button class="btn btn--ghost btn--sm" type="button" data-tact="travel-show">👀 목록에 다시 보이기</button>'
            : '<button class="btn btn--ghost btn--sm" type="button" data-tact="travel-hide">🙈 목록에서 숨기기</button>') +
        '</div>' +
      '</section>' +

      '<section class="tv-section tv-actions">' +
        '<h4>가족과 함께 쓰기</h4>' +
        '<p class="tv-actions__label">💬 어느 방에 보낼까요</p>' +
        '<div class="travel-rooms">' + roomChips + '</div>' +
        '<button class="btn btn--primary tv-btn" type="button" data-tact="travel-share">💬 가족톡에 공유' +
          (dur.changed ? ' (' + esc(dur.label) + ' 기준)' : '') + '</button>' +
        '<p class="tv-actions__label">📅 출발 날짜를 고르면 가족 캘린더에 일정이 들어가요</p>' +
        '<input id="travel-date" class="pay-input" type="date" value="' + esc(travelForm.date) + '" aria-label="출발 날짜">' +
        (existing
          ? '<div class="tv-done">✅ 가족 캘린더에 등록됨 · ' + esc(existing.date.slice(5).replace('-', '/')) +
            (existing.time ? ' ' + esc(existing.time) : '') + '</div>'
          : '<button class="btn btn--primary tv-btn" type="button" data-tact="travel-calendar">📅 가족 캘린더에 넣기</button>') +
      '</section>';
  }

  /* 상세 시트 — 지금 고른 기간·인원·이동수단으로 계산한 총액/1인당 (3인·다른 기간도 여기서 바로) */
  function travelPickHTML(c) {
    const people = travelEstimatePeople();
    const modeId = travelEstimateMode(c);
    const dur = travelDurationOf(c, travelDurationId);
    const r = travelCalc(c, people, modeId, travelDurationId);
    const peopleChips = [2, 3, 4].map(function (n) {
      const on = people === n;
      return '<button class="tv-pick__chip' + (on ? ' is-active' : '') + '" type="button" ' +
        'data-tpeople="' + n + '" aria-pressed="' + on + '">' + n + '인</button>';
    }).join('');
    const modeChips = ['car', 'transit'].map(function (id) {
      const has = travelHasMode(c, id);
      const on = has && modeId === id;
      return '<button class="tv-pick__chip' + (on ? ' is-active' : '') + (has ? '' : ' is-off') + '" type="button" ' +
        'data-tmode="' + id + '"' + (has ? '' : ' disabled') + ' aria-pressed="' + on + '">' +
        (id === 'car' ? '🚗 자차' : '🚌 대중교통') + '</button>';
    }).join('');
    const durChips = TRAVEL_DURATION_PICKS.map(function (d) {
      const on = dur.id === d.id;
      return '<button class="tv-pick__chip tv-dur__chip' + (on ? ' is-active' : '') + '" type="button" ' +
        'data-tdur="' + d.id + '" aria-pressed="' + on + '">' + esc(d.label) + '</button>';
    }).join('');
    return '<div class="tv-pick">' +
        '<div class="tv-pick__bar">' +
          '<span class="tv-pick__sum">' +
            (r
              ? '<b>' + esc(dur.label) + ' · ' + people + '인 · ' + travelModeLabel(modeId) + '</b> ' + FT.fmtWon(Math.round(r.total)) + '원 ' +
                '<em>1인 ' + FT.fmtWon(Math.round(r.perPerson)) + '원</em>'
              : '이 이동수단으로는 계산할 수 없어요') +
          '</span>' +
        '</div>' +
        '<p class="tv-pick__label">🗓 기간</p>' +
        '<div class="tv-dur">' + durChips + '</div>' +
        (dur.changed
          ? '<p class="tv-pick__note">왕복 교통비는 유지하고 숙박·식비를 ' +
            (dur.nights ? dur.nights + '박 ' + dur.days + '일' : '당일') + ' 기준으로 환산했어요.' +
            (r && r.lines.some(function (l) { return l.estimated; })
              ? ' 숙박은 1박 ' + (people >= 4 ? '16만' : '12만') + '원으로 추정했어요.' : '') +
            '</p>'
          : '') +
        '<p class="tv-pick__label">👥 인원 · 🚗 이동</p>' +
        '<div class="tv-pick__chips">' + peopleChips + '<i></i>' + modeChips + '</div>' +
      '</div>';
  }

  function travelCostGridHTML(c) {
    const hasTransit = travelHasMode(c, 'transit');
    const hasCar = travelHasMode(c, 'car');
    const selPeople = travelPeople === 'all' ? 0 : Number(travelPeople);
    function cell(people, modeId, has) {
      if (!has) return '<span class="tv-cost__na">—</span>';
      const r = travelCalc(c, people, modeId, travelDurationId);
      if (!r) return '<span class="tv-cost__na">—</span>';
      return '<b>' + FT.fmtWon(Math.round(r.total)) + '원</b><em>1인 ' + FT.fmtWon(Math.round(r.perPerson)) + '원</em>';
    }
    function tdClass(people, modeId) {
      const pick = selPeople === people && (travelMode === 'all' || travelMode === modeId);
      return pick ? ' class="is-picked"' : '';
    }
    const dur = travelDurationOf(c, travelDurationId);
    return '<p class="tv-cost__dur">🗓 ' + esc(dur.label) + ' 기준</p>' +
      '<table class="tv-cost"><thead><tr><th></th><th>대중교통</th><th>자차</th></tr></thead><tbody>' +
      '<tr><th>2인</th><td' + tdClass(2, 'transit') + ' data-mode="transit" data-people="2">' + cell(2, 'transit', hasTransit) + '</td>' +
        '<td' + tdClass(2, 'car') + ' data-mode="car" data-people="2">' + cell(2, 'car', hasCar) + '</td></tr>' +
      '<tr><th>4인</th><td' + tdClass(4, 'transit') + ' data-mode="transit" data-people="4">' + cell(4, 'transit', hasTransit) + '</td>' +
        '<td' + tdClass(4, 'car') + ' data-mode="car" data-people="4">' + cell(4, 'car', hasCar) + '</td></tr>' +
      '</tbody></table>' +
      (!hasTransit ? '<p class="tv-note">이 코스는 자차 이동 기준으로 짜여 있어 대중교통 견적이 없어요.</p>' : '') +
      (!hasCar ? '<p class="tv-note">이 코스는 대중교통 기준으로 짜여 있어 자차 견적이 없어요.</p>' : '');
  }

  /* ---- 가족톡 공유 ---- */
  function shareTravelCourse() {
    const course = FT.travelCourse(travelOpenId);
    if (!course) { toast('여행 코스를 찾을 수 없어요'); return; }
    readTravelInputs();
    const roomId = travelForm.roomId || FT.familyRoomId();
    const room = FT.getRoom(roomId);
    const dur = travelDurationOf(course, travelDurationId);
    const people = travelEstimatePeople();
    const modeId = travelEstimateMode(course);
    const est = travelCalc(course, people, modeId, travelDurationId);
    const res = FT.sendTravel(roomId, course.id, {
      durationLabel: dur.changed ? dur.label : '',
      nights: dur.nights, days: dur.days,
      estimateTotal: est ? est.total : null,
      people: people, modeLabel: travelModeLabel(modeId)
    });
    if (!res.ok) { toast(res.error); return; }
    closeSheets();
    toast('💬 ' + FT.roomTitle(room) + '에 여행 코스를 보냈어요' +
      (dur.changed ? ' · ' + dur.label + ' 기준' : ''));
  }

  function readTravelInputs() {
    const dateEl = $('#travel-date');
    if (dateEl && dateEl.value) travelForm.date = dateEl.value;
  }

  function saveTravelNote() {
    const course = FT.travelCourse(travelOpenId);
    if (!course) return;
    const titleEl = $('#travel-note-title');
    const memoEl = $('#travel-note-memo');
    const res = FT.updateTravelNote(course.id, {
      title: titleEl ? titleEl.value : '',
      memo: memoEl ? memoEl.value : ''
    });
    if (!res.ok) { toast(res.error); return; }
    toast('내 메모를 저장했어요');
    renderTravelSheet();
    renderTravelList();
  }

  function addTravelToCalendar() {
    const course = FT.travelCourse(travelOpenId);
    if (!course) { toast('여행 코스를 찾을 수 없어요'); return; }
    readTravelInputs();
    const dur = travelDurationOf(course, travelDurationId);
    const res = FT.addCalendarEvent({
      title: FT.travelTitle(course) + (dur.changed ? ' (' + dur.label + ')' : ''),
      date: travelForm.date,
      time: '09:00',
      place: course.region || '',
      memo: (course.category_label || '여행') + ' · ' + dur.label + ' · 가족 여행 가이드북 코스',
      sourceCourseId: course.id
    });
    if (!res.ok) { toast(res.error); return; }
    toast('📅 가족 캘린더에 넣었어요 · ' + res.event.date.slice(5).replace('-', '/') + ' 출발');
    renderTravelSheet();
    renderAppbar();
  }

  /* ---- 채팅 말풍선 카드 ---- */
  function travelCardHTML(m) {
    const travel = m.travel || {};
    const course = FT.travelCourse(travel.courseId);
    const est = course ? travelDefaultEstimate(course) : null;
    const title = course ? FT.travelTitle(course) : (m.text || '여행 코스');
    const durLabel = travel.durationLabel || (course ? course.duration : '');
    const people = travel.people || (est ? est.people : 2);
    const modeLabel = travel.modeLabel || (est ? est.modeLabel : '');
    const total = travel.estimateTotal != null ? travel.estimateTotal : (est ? est.total : null);
    if (!course) {
      return '<div class="tv-card is-void"><div class="tv-card__head">🧭 여행 가이드북</div>' +
        '<b class="tv-card__title">' + esc(title) + '</b>' +
        '<p class="tv-card__meta">코스 정보를 불러오지 못했어요</p></div>';
    }
    return '<div class="tv-card" data-act="open-travel-course" data-id="' + esc(course.id) + '" role="button" tabindex="0">' +
      '<div class="tv-card__head">🧭 가족 여행 가이드북<em>' + esc(course.category_label || '') + '</em></div>' +
      '<b class="tv-card__title">' + esc(title) + '</b>' +
      '<p class="tv-card__meta">📍 ' + esc(course.region || '') + ' · ' + esc(durLabel) + '</p>' +
      (travel.durationLabel
        ? '<p class="tv-card__adjusted">🗓 ' + esc(travel.durationLabel) + ' 일정으로 조정 · 숙박·식비 환산</p>' : '') +
      (total != null
        ? '<div class="tv-card__cost"><span>' + people + '인 · ' + esc(modeLabel) + ' 예상</span>' +
          '<b>' + FT.fmtWon(Math.round(total)) + '원</b></div>' : '') +
      '<button class="tv-card__open" type="button" data-act="open-travel-course" data-id="' + esc(course.id) + '">코스 자세히 보기 ›</button></div>';
  }

  /* ---------------- 채팅방 ---------------- */
  function openRoom(roomId, opts) {
    const room = FT.getRoom(roomId);
    if (!room) return;
    if (selectMode) exitSelectMode();
    const focusInput = !(opts && opts.focus === false);
    currentRoomId = roomId;
    replyTargetId = null;
    cancelReply();
    hideStickerPanel();
    el.chat.hidden = false;
    requestAnimationFrame(function () { el.chat.classList.add('is-open'); });
    el.chat.setAttribute('aria-hidden', 'false');
    renderChatHeader();
    renderPinnedBanner();
    renderCartBanner();
    renderMessages(true);
    FT.markRead(roomId);
    scheduleBadgeSync(roomId);
    updateTabbar();
    // 앱을 다시 열어 마지막 방으로 들어올 때는 키보드를 올리지 않는다
    if (focusInput) setTimeout(function () { scrollToBottom(); el.msgInput.focus({ preventScroll: true }); }, 60);
    else setTimeout(scrollToBottom, 60);
    saveLastView();
  }

  function closeRoom() {
    if (selectMode) exitSelectMode();
    el.chat.classList.remove('is-open');
    el.chat.setAttribute('aria-hidden', 'true');
    currentRoomId = null;
    replyTargetId = null;
    typingState = null;
    hideStickerPanel();
    setTimeout(function () { if (!currentRoomId) el.chat.hidden = true; }, 260);
    renderView();
    saveLastView();
  }

  function renderChatHeader() {
    const room = FT.getRoom(currentRoomId);
    if (!room) return;
    $('#chat-title').textContent = FT.roomTitle(room);
    $('#chat-sub').textContent = FT.roomSub(room);
  }

  function renderPinnedBanner() {
    const pinned = FT.pinnedMessage(currentRoomId);
    const banner = el.pinBanner;
    if (!pinned) { banner.hidden = true; return; }
    banner.hidden = false;
    const sender = memberById(pinned.senderId);
    el.pinText.textContent = FT.previewOf(pinned);
    banner.setAttribute('data-id', pinned.id);
    banner.title = sender ? sender.name + '님의 공지' : '공지';
  }

  /* 채팅방 상단 '장바구니·배달' 요약 배너 (v1.6.1)
     담겨 있거나 진행 중인 쿠팡·배민·쿠팡이츠가 있으면 한 줄로 자동으로 띄운다 */
  function renderCartBanner() {
    const box = el.cartBanner;
    if (!box) return;
    const notice = FT.shopNotice ? FT.shopNotice() : null;
    if (!notice) { box.hidden = true; return; }
    box.hidden = false;
    box.setAttribute('data-section', notice.section);
    box.title = '쇼핑·배달 열기 · ' + notice.countsText;
    if (el.cartBannerText) el.cartBannerText.textContent = '📌 ' + notice.text;
    if (el.cartBannerItems) el.cartBannerItems.textContent = notice.itemsText;
  }

  function isTypingHere() {
    return typingState && typingState.roomId === currentRoomId;
  }

  function renderMessages(forceBottom) {
    if (!currentRoomId) return;
    const box = el.messages;
    const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 90;
    const list = FT.messagesOf(currentRoomId);
    const room = FT.getRoom(currentRoomId);
    const group = room && room.type === 'group';
    const prevCount = renderedCounts.get(currentRoomId) || 0;
    const last = list[list.length - 1];
    const grew = list.length > prevCount;
    let html = '';
    let prev = null;

    if (!list.length) {
      html = '<div class="list-empty" style="color:#5F7386">아직 주고받은 메시지가 없어요.<br>첫 인사를 건네 보세요 👋</div>';
    }

    list.forEach(function (m) {
      if (!prev || !FT.sameDay(prev.createdAt, m.createdAt)) {
        html += '<div class="date-divider">' + FT.fmtDateDivider(m.createdAt) + '</div>';
      }
      html += messageHTML(m, prev, group);
      prev = m;
    });

    if (isTypingHere()) {
      const who = memberById(typingState.memberId);
      html += '<div class="msg msg--other"><div class="msg__avatar">' + avatarHTML(who, 'avatar--sm') + '</div>' +
        '<div class="typing"><i></i><i></i><i></i></div></div>';
    }

    box.innerHTML = html;
    renderedCounts.set(currentRoomId, list.length);
    const stick = forceBottom || nearBottom || (grew && last && last.senderId === FT.myId());
    if (stick) scrollToBottom();
  }

  const renderedCounts = new Map();

  function scrollToBottom() {
    const box = el.messages;
    box.scrollTop = box.scrollHeight;
  }

  function messageHTML(m, prev, group) {
    const mine = m.senderId === FT.myId();
    // 구성원에서 빠진 가족이 보낸 지난 메시지도 이름·아바타가 비지 않게 (나간 가족)
    const sender = memberById(m.senderId) || { name: '가족', color: '#9AA6B2' };
    const seq = prev && prev.senderId === m.senderId && !prev.deleted && !m.deleted &&
      (m.createdAt - prev.createdAt < 180000) && FT.sameDay(prev.createdAt, m.createdAt);
    const showAvatar = !mine && !seq;
    const showName = !mine && group && !seq;

    let quote = '';
    if (m.replyTo) {
      const target = FT.state.messages.find(function (x) { return x.id === m.replyTo; });
      const tsender = target ? memberById(target.senderId) : null;
      quote = '<span class="quote"><b>' + esc(tsender ? tsender.name : '알 수 없음') + '</b><span>' +
        esc(target && !target.deleted ? FT.previewOf(target) : '삭제된 메시지') + '</span></span>';
    }

    let content = '';
    if (m.deleted) {
      content = '<div class="bubble">삭제된 메시지입니다</div>';
    } else if (m.type === 'photo') {
      content = '<div class="bubble bubble--photo">' + quote +
        '<img src="' + esc(m.image) + '" alt="사진" data-photo="' + m.id + '" loading="lazy">' +
        (m.text ? '<div style="font-size:12.5px;line-height:1.4;padding:5px 6px 4px;color:#3D4148;white-space:pre-wrap">' + esc(m.text) + '</div>' : '') +
        '</div>';
    } else if (m.type === 'sticker') {
      const sticker = window.getSticker ? window.getSticker(m.stickerId) : null;
      content = '<div class="bubble bubble--sticker">' + quote +
        (sticker ? sticker.svg : '<div class="bubble">이모티콘</div>') + '</div>';
    } else if (m.type === 'pay') {
      content = '<div class="bubble bubble--pay">' + quote + payCardHTML(m) + '</div>';
    } else if (m.type === 'link') {
      content = '<div class="bubble bubble--link">' + quote + linkCardHTML(m) + '</div>';
    } else if (m.type === 'file') {
      content = '<div class="bubble bubble--file">' + quote + fileCardHTML(m) + '</div>';
    } else if (m.type === 'baemin') {
      content = '<div class="bubble bubble--baemin">' + quote + baeminCardHTML(m) + '</div>';
    } else if (m.type === 'travel') {
      content = '<div class="bubble bubble--travel">' + quote + travelCardHTML(m) + '</div>';
    } else {
      content = '<div class="bubble">' + quote + esc(m.text) + '</div>';
    }

    const unread = mine ? FT.unreadForMessage(m) : 0;
    const meta = '<div class="msg__meta"><span>' + FT.fmtTime(m.createdAt) + '</span>' +
      (m.editedAt ? '<span class="msg__edited">(수정됨)</span>' : '') +
      (unread > 0 ? '<span class="msg__unread">' + unread + '</span>' : '') + '</div>';

    const pinned = FT.state.pins[m.roomId] === m.id;
    const classes = ['msg', mine ? 'msg--mine' : 'msg--other'];
    if (m.type !== 'text') classes.push('msg--' + m.type);
    if (seq) classes.push('msg--seq');
    if (pinned) classes.push('msg--pinned');
    if (m.deleted) classes.push('msg--deleted');
    if (selectMode && !m.deleted && selectedIds.has(m.id)) classes.push('is-picked');

    let schedBtn = '';
    if (!selectMode && !m.deleted && m.type === 'text' && m.text) {
      const parsed = FT.detectSchedule(m.text);
      if (parsed) {
        const done = FT.calendarFor(m.id);
        const label = parsed.date.slice(5).replace('-', '/') + (parsed.time ? ' ' + parsed.time : '');
        schedBtn = '<button class="msg-sched' + (done ? ' is-done' : '') + '" type="button" ' +
          'data-act="add-schedule" data-id="' + m.id + '">' +
          (done ? '✅ 캘린더 등록됨' : '📅 일정 등록 (' + esc(label) + ')') + '</button>';
      }
    }

    let shopBtn = '';
    if (!selectMode && !m.deleted && (m.type === 'text' || m.type === 'link')) {
      const cUrl = FT.coupangLink(m.text) || FT.coupangLink((m.link || {}).url || '');
      if (cUrl) {
        const inCart = FT.shoppingItemForMessage(m.id);
        shopBtn = '<button class="msg-shop' + (inCart ? ' is-done' : '') + '" type="button" ' +
          'data-act="add-coupang" data-id="' + m.id + '">' +
          (inCart ? '✅ 장바구니 담김' : '🛒 공용 장바구니 담기') + '</button>';
      }
    }

    const picker = selectMode && !m.deleted
      ? '<span class="msg-pick' + (selectedIds.has(m.id) ? ' is-on' : '') + '" aria-hidden="true">' +
        (selectedIds.has(m.id) ? '✓' : '') + '</span>'
      : '';
    return '<div class="' + classes.join(' ') + '" data-id="' + m.id + '">' + picker +
      (!mine ? '<div class="msg__avatar' + (showAvatar ? '' : ' is-hidden') + '">' +
        (showAvatar ? avatarHTML(sender, 'avatar--sm') : avatarHTML(sender, 'avatar--sm')) + '</div>' : '') +
      '<div class="msg__body">' +
        (showName ? '<span class="msg__sender">' + esc(sender.name) + '</span>' : '') +
        '<div class="msg__line">' + content + meta + '</div>' +
        schedBtn +
        shopBtn +
      '</div></div>';
  }

  /* ---------------- 배민 주문판 카드 (톡 말풍선) ---------------- */
  function baeminCardHTML(m) {
    const order = FT.baeminFor(m);
    if (!order) {
      return '<div class="bm-card is-void"><div class="bm-card__head">🛵 배민 공동 주문판</div>' +
        '<p class="bm-card__store">삭제된 주문판이에요</p></div>';
    }
    const total = FT.baeminTotal(order);
    const totals = FT.baeminMemberTotals(order);
    const qty = FT.baeminItems(order).reduce(function (s, i) { return s + (Number(i.qty) || 0); }, 0);
    const closed = order.status === 'closed';
    return '<div class="bm-card">' +
      '<div class="bm-card__head">🛵 배민 공동 주문판<em class="bm-state is-' + esc(order.status) + '">' +
        (closed ? '마감' : '주문 중') + '</em></div>' +
      '<b class="bm-card__title">' + esc(order.title) + '</b>' +
      (order.store ? '<p class="bm-card__store">🏪 ' + esc(order.store) + '</p>' : '') +
      (order.when ? '<p class="bm-card__memo">🕒 ' + esc(order.when) + '</p>' : '') +
      (order.note ? '<p class="bm-card__memo">⏰ ' + esc(order.note) + '</p>' : '') +
      '<div class="bm-card__total">' + FT.fmtWon(total) + '<span>원</span><em>' + totals.length + '명 · ' + qty + '개</em></div>' +
      '<ul class="bm-card__people">' + totals.map(function (t) {
        const who = memberById(t.memberId);
        return '<li><span>' + esc(who ? who.name : '가족') + '</span><b>' + FT.fmtWon(t.amount) + '원</b></li>';
      }).join('') + '</ul>' +
      (order.link
        ? '<a class="bm-card__open is-link" href="' + esc(order.link) + '" target="_blank" rel="noopener noreferrer">🛵 함께주문 열기</a>'
        : '') +
      '<button class="bm-card__open" type="button" data-act="open-baemin" data-id="' + order.id + '">' +
        (closed ? '주문 내역 보기' : '➕ 메뉴 담으러 가기') + '</button></div>';
  }

  /* ---------------- 여러 개 선택 삭제 ---------------- */
  function selectableMessages() {
    return FT.messagesOf(currentRoomId).filter(function (m) { return !m.deleted; });
  }
  function enterSelectMode(firstId) {
    if (!currentRoomId) return;
    selectMode = true;
    selectConfirming = false;
    selectedIds.clear();
    if (firstId) selectedIds.add(firstId);
    el.chat.classList.add('is-selecting');
    el.selectBar.hidden = false;
    renderMessages(false);
    renderSelectBar();
  }
  function exitSelectMode() {
    selectMode = false;
    selectConfirming = false;
    selectedIds.clear();
    if (el.chat) el.chat.classList.remove('is-selecting');
    if (el.selectBar) el.selectBar.hidden = true;
    if (currentRoomId) renderMessages(false);
  }
  function toggleSelect(messageId) {
    if (!selectMode) return;
    if (selectedIds.has(messageId)) selectedIds.delete(messageId);
    else selectedIds.add(messageId);
    selectConfirming = false;
    const row = el.messages.querySelector('.msg[data-id="' + messageId + '"]');
    if (row) {
      row.classList.toggle('is-picked', selectedIds.has(messageId));
      const pick = row.querySelector('.msg-pick');
      if (pick) {
        pick.classList.toggle('is-on', selectedIds.has(messageId));
        pick.textContent = selectedIds.has(messageId) ? '✓' : '';
      }
    }
    renderSelectBar();
  }
  function renderSelectBar() {
    if (!el.selectBar) return;
    const n = selectedIds.size;
    const count = $('#select-count');
    const hint = $('#select-hint');
    const btns = el.selectBar.querySelector('.select-bar__btns');
    if (count) count.textContent = n + '개 선택됨';
    if (hint) hint.textContent = selectConfirming
      ? n + '개의 메시지를 삭제할까요?'
      : '말풍선을 눌러 고르세요';
    if (!btns) return;
    if (selectConfirming) {
      btns.innerHTML =
        '<button class="select-btn is-danger" type="button" data-sel="confirm">' + n + '개 삭제</button>' +
        '<button class="select-btn" type="button" data-sel="back">취소</button>';
    } else {
      btns.innerHTML =
        '<button class="select-btn" type="button" data-sel="all">전체 선택</button>' +
        '<button class="select-btn is-danger" type="button" data-sel="delete"' + (n ? '' : ' disabled') + '>삭제</button>' +
        '<button class="select-btn" type="button" data-sel="cancel">취소</button>';
    }
    el.selectBar.classList.toggle('is-confirming', selectConfirming);
  }
  function handleSelectBar(act) {
    if (act === 'cancel') { exitSelectMode(); return; }
    if (act === 'back') { selectConfirming = false; renderSelectBar(); return; }
    if (act === 'all') {
      const list = selectableMessages();
      if (selectedIds.size === list.length) selectedIds.clear();
      else list.forEach(function (m) { selectedIds.add(m.id); });
      selectConfirming = false;
      renderMessages(false);
      renderSelectBar();
      return;
    }
    if (act === 'delete') {
      if (!selectedIds.size) return;
      selectConfirming = true;
      renderSelectBar();
      return;
    }
    if (act === 'confirm') {
      const ids = Array.from(selectedIds);
      const res = FT.deleteMessages(ids);
      exitSelectMode();
      toast(res.count ? res.count + '개의 메시지를 삭제했어요' : '삭제할 메시지가 없어요');
    }
  }

  /* ---------------- 내 메시지 수정 ---------------- */
  function openEditMessageSheet(messageId) {
    const msg = FT.state.messages.find(function (m) { return m.id === messageId; });
    if (!msg) return;
    if (msg.type !== 'text' && msg.type !== 'photo') { toast('이 메시지는 글을 고칠 수 없어요'); return; }
    editMessageId = messageId;
    $('#edit-title').textContent = msg.type === 'photo' ? '✏️ 사진 메모 수정' : '✏️ 메시지 수정';
    el.editBody.innerHTML = editMessageSheetHTML(msg);
    openSheet(el.editSheet);
  }
  function editMessageSheetHTML(msg) {
    const isPhoto = msg.type === 'photo';
    return '<p class="pay-form__note" style="margin-top:0">' +
        (isPhoto ? '사진에 붙은 메모를 고쳐요.' : '내가 보낸 글만 고칠 수 있어요. 고치면 (수정됨) 표시가 붙어요.') + '</p>' +
      '<div class="pay-form__group">' +
        '<p class="pay-form__label">' + (isPhoto ? '사진 메모' : '내용') + '</p>' +
        '<textarea id="edit-text" class="pay-input edit-text" rows="4" maxlength="' + (isPhoto ? 300 : 1000) + '" ' +
          'placeholder="' + (isPhoto ? '사진에 남길 메모 (비워도 돼요)' : '메시지 내용') + '" aria-label="수정할 내용">' +
          esc(msg.text || '') + '</textarea>' +
      '</div>' +
      '<button class="btn btn--primary pay-submit" type="button" data-act="save-edit">저장</button>' +
      (isPhoto ? '<button class="btn btn--ghost pay-submit is-danger-ghost" type="button" data-act="del-photo">🗑 사진 삭제</button>' : '');
  }
  function submitEditMessage() {
    const box = $('#edit-text');
    if (!box || !editMessageId) return;
    const res = FT.updateMessage(editMessageId, { text: box.value });
    if (!res.ok) { toast(res.error); return; }
    closeSheets();
    toast(res.changed ? '메시지를 고쳤어요' : '바뀐 내용이 없어요');
    if (currentRoomId) renderMessages(false);
  }

  /* ---------------- 메시지 액션 ---------------- */
  function openMessageActions(messageId) {
    const msg = FT.state.messages.find(function (m) { return m.id === messageId; });
    if (!msg) return;
    actionTargetId = messageId;
    const sender = memberById(msg.senderId);
    el.actionPreview.textContent = (sender ? sender.name + ': ' : '') +
      (msg.deleted ? '삭제된 메시지' : FT.previewOf(msg));
    const room = FT.getRoom(msg.roomId);
    const isPinned = FT.state.pins[msg.roomId] === msg.id;
    const canCopy = !msg.deleted && msg.type === 'text' && !!msg.text;

    let html = '';
    if (!msg.deleted) {
      html += '<button class="action-item" type="button" data-action="reply">' + ICON.reply + '답장</button>';
      html += '<button class="action-item" type="button" data-action="schedule">' +
        '<svg viewBox="0 0 24 24" class="ico"><rect x="3.4" y="5.2" width="17.2" height="15.4" rx="3.2"/><path d="M3.4 9.8h17.2M8.2 3.4v3.2M15.8 3.4v3.2"/></svg>📅 일정 만들기</button>';
      html += '<button class="action-item" type="button" data-action="pin">' + ICON.pin +
        (isPinned ? '공지 고정 해제' : '공지로 고정') + '</button>';
      if (canCopy) html += '<button class="action-item" type="button" data-action="copy">' + ICON.copy + '복사</button>';
      if (msg.senderId === FT.myId() && (msg.type === 'text' || msg.type === 'photo')) {
        html += '<button class="action-item" type="button" data-action="edit">✏️ ' +
          (msg.type === 'photo' ? '사진 메모 수정' : '메시지 수정') + '</button>';
      }
      html += '<button class="action-item" type="button" data-action="multi">☑️ 여러 개 선택 삭제</button>';
    }
    html += '<button class="action-item action-item--danger" type="button" data-action="delete">' + ICON.trash + '삭제</button>';
    el.actionList.innerHTML = html;
    openSheet(el.actionSheet);
  }

  function handleMessageAction(action) {
    const msg = FT.state.messages.find(function (m) { return m.id === actionTargetId; });
    closeSheets();
    if (!msg) return;
    if (action === 'reply') {
      replyTargetId = msg.id;
      const sender = memberById(msg.senderId);
      $('#reply-name').textContent = sender ? sender.name + '에게 답장' : '답장';
      $('#reply-text').textContent = FT.previewOf(msg);
      el.replyBar.hidden = false;
      el.msgInput.focus();
    } else if (action === 'pin') {
      const isPinned = FT.state.pins[msg.roomId] === msg.id;
      if (isPinned) { FT.unpin(msg.roomId); toast('공지 고정을 해제했어요'); }
      else { FT.pinMessage(msg.roomId, msg.id); toast('이 메시지를 공지로 고정했어요'); }
      if (currentRoomId === msg.roomId) renderPinnedBanner();
    } else if (action === 'copy') {
      copyText(msg.text);
    } else if (action === 'schedule') {
      setTimeout(function () { quickAddScheduleFromMessage(msg.id); }, 270);
    } else if (action === 'delete') {
      FT.deleteMessage(msg.id);
      toast('메시지를 삭제했어요');
    } else if (action === 'edit') {
      setTimeout(function () { openEditMessageSheet(msg.id); }, 270);
    } else if (action === 'multi') {
      enterSelectMode(msg.id);
    }
  }

  function cancelReply() {
    replyTargetId = null;
    el.replyBar.hidden = true;
  }

  function copyText(text, doneMessage) {
    if (!text) return;
    const done = doneMessage || '복사했어요';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(done); })
        .catch(function () { fallbackCopy(text, done); });
    } else fallbackCopy(text, done);
  }
  function fallbackCopy(text, doneMessage) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); toast(doneMessage || '복사했어요'); }
    catch (e) { toast('복사하지 못했어요'); }
    document.body.removeChild(ta);
  }

  /* ---------------- 가족 초대 공유 ---------------- */
  const SHARE_COPY_TOAST = '초대 문구를 복사했어요. 카톡이나 문자로 붙여넣어 보내세요!';

  function inviteShareText() {
    return '우리 가족만 모여 이야기하는 가족톡에 초대해요.\n' +
      '아래 링크를 열고 초대코드 ' + (FT.state.inviteCode || '') + ' 를 입력하면 바로 들어올 수 있어요.';
  }
  function inviteShareFullText() {
    return SHARE_TITLE + '\n' + inviteShareText() + '\n' + SHARE_URL;
  }
  function shareInvite() {
    const payload = { title: SHARE_TITLE, text: inviteShareText(), url: SHARE_URL };
    if (navigator.share) {
      try {
        navigator.share(payload).catch(function (err) {
          // 사용자가 공유 시트를 그냥 닫은 경우는 조용히 넘어간다
          if (err && err.name === 'AbortError') return;
          copyText(inviteShareFullText(), SHARE_COPY_TOAST);
        });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    // PC·일부 브라우저처럼 공유 시트가 없는 환경은 클립보드로 대신한다
    copyText(inviteShareFullText(), SHARE_COPY_TOAST);
  }

  /* ---------------- 입력 ---------------- */
  function sendText() {
    const text = el.msgInput.value.trim();
    if (!text || !currentRoomId) return;
    const link = FT.detectLink(text);
    if (link) {
      const memo = text.replace(/https?:\/\/[^\s<>"']+/i, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
      FT.sendMessage(currentRoomId, { type: 'link', link: link, text: memo, replyTo: replyTargetId });
    } else {
      FT.sendMessage(currentRoomId, { type: 'text', text: text, replyTo: replyTargetId });
    }
    el.msgInput.value = '';
    autosize();
    updateSendState();
    cancelReply();
    hideStickerPanel();
    setTimeout(scrollToBottom, 40);
  }

  function autosize() {
    el.msgInput.style.height = 'auto';
    el.msgInput.style.height = Math.min(el.msgInput.scrollHeight, 96) + 'px';
  }
  function updateSendState() {
    el.btnSend.disabled = el.msgInput.value.trim().length === 0;
  }

  function compressImage(file, quality) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) { reject(new Error('not image')); return; }
      const reader = new FileReader();
      reader.onerror = function () { reject(new Error('read')); };
      reader.onload = function () {
        const img = new Image();
        img.onerror = function () { reject(new Error('decode')); };
        img.onload = function () {
          const MAX = 1000;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          const scale = Math.min(1, MAX / Math.max(w, h));
          w = Math.max(1, Math.round(w * scale));
          h = Math.max(1, Math.round(h * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', quality || 0.82));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function handlePhotoFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) { toast('이미지 파일만 보낼 수 있어요'); return; }
    try {
      let dataUrl = await compressImage(file);
      // Firestore 문서 1MB 제한 — firebase 모드에서는 더 작게 다시 압축한다
      if (isFirebaseMode() && dataUrlBytes(dataUrl) > FIREBASE_DOC_LIMIT) {
        dataUrl = await compressImage(file, 0.6);
      }
      if (isFirebaseMode() && dataUrlBytes(dataUrl) > FIREBASE_DOC_LIMIT) {
        toast('사진이 너무 커요. 700KB 이하 사진을 골라 주세요 (' + FT.fmtBytes(dataUrlBytes(dataUrl)) + ')');
        return;
      }
      if (!currentRoomId) return;
      FT.sendMessage(currentRoomId, { type: 'photo', image: dataUrl });
      setTimeout(scrollToBottom, 40);
    } catch (err) {
      toast('사진을 불러오지 못했어요. 다른 사진으로 시도해 주세요.');
    }
  }

  const FILE_LIMIT = 2 * 1024 * 1024;   // 데모 모드 한도(참고용 — 실제 판단은 FT.fileLimitBytes)
  // Firestore 문서 1MB 제한에서 dataURL(약 1.33배)까지 감안해 사진은 700KB로 막는다
  // (파일은 450KB 청크로 나눠 저장하므로 모드별 한도가 따로 있다)
  const FIREBASE_DOC_LIMIT = 700 * 1024;

  function isFirebaseMode() {
    return !!(window.FT_CONFIG && window.FT_CONFIG.MODE === 'firebase');
  }

  function dataUrlBytes(dataUrl) {
    const s = String(dataUrl || '');
    const comma = s.indexOf(',');
    return Math.round((s.length - (comma + 1)) * 3 / 4);
  }

  function readFileAsDataURL(file) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onerror = function () { reject(new Error('read')); };
      reader.onload = function () { resolve(String(reader.result || '')); };
      reader.readAsDataURL(file);
    });
  }

  async function handleShareFile(file) {
    if (!file) return;
    // firebase 모드는 10MB(450KB 청크 분할 저장), 데모 모드는 2MB
    if (file.size > FT.fileLimitBytes()) {
      toast(FT.fileLimitError() + ' (' + FT.fmtBytes(file.size) + ')');
      return;
    }
    try {
      const dataUrl = await readFileAsDataURL(file);
      if (!currentRoomId) return;
      const big = isFirebaseMode() && file.size > 500 * 1024;
      if (big) toast('파일을 올리는 중이에요 · ' + FT.fmtBytes(file.size));
      const res = await FT.sendFile(currentRoomId, {
        name: file.name,
        size: file.size,
        mime: file.type || 'application/octet-stream',
        dataUrl: dataUrl
      });
      if (!res.ok) {
        toast(res.error);
        return;
      }
      toast(res.chunked
        ? '파일을 보냈어요 · ' + FT.fmtBytes(file.size) + ' · ' + res.chunks + '조각 저장'
        : '파일을 보냈어요 · ' + FT.fmtBytes(file.size));
      setTimeout(scrollToBottom, 40);
    } catch (err) {
      toast('파일을 읽지 못했어요. 다시 시도해 주세요.');
    }
  }

  async function downloadFileCard(btn) {
    const id = btn.getAttribute('data-file-id');
    if (!id || btn.getAttribute('data-loading') === '1') return;
    btn.setAttribute('data-loading', '1');
    toast('파일을 불러오는 중이에요…');
    try {
      const dataUrl = await FT.fileDataOf(id);
      if (!dataUrl) {
        toast('파일을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
        return;
      }
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = btn.getAttribute('data-file-name') || 'family-file';
      document.body.appendChild(a);
      a.click();
      a.remove();
      const size = Number(btn.getAttribute('data-file-size')) || 0;
      toast('파일을 내려받았어요' + (size ? ' · ' + FT.fmtBytes(size) : ''));
    } catch (err) {
      toast('파일을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
    } finally {
      btn.removeAttribute('data-loading');
    }
  }

  /* ---------------- 이모티콘 ---------------- */
  function renderStickerGrid() {
    $('#sticker-grid').innerHTML = window.STICKERS.map(function (s) {
      return '<button class="sticker-btn" type="button" data-sticker="' + s.id + '" aria-label="' + esc(s.label) + '">' + s.svg + '</button>';
    }).join('');
  }
  function showStickerPanel() {
    el.stickerPanel.hidden = false;
    el.btnSticker.classList.add('is-active');
    setTimeout(scrollToBottom, 20);
  }
  function hideStickerPanel() {
    el.stickerPanel.hidden = true;
    el.btnSticker.classList.remove('is-active');
  }

  /* ---------------- 가족 알림(웹 푸시) ---------------- */
  function pushSupported() {
    return !!(window.FTPush && FTPush.isSupported() &&
      typeof FT.familyId === 'function' && FT.familyId());
  }
  function pushOn() {
    return !!(window.FTPush && FTPush.permission() === 'granted');
  }
  function pushStateLabel() {
    if (!window.FTPush || !FTPush.isSupported()) return '지원 안 됨';
    if (FTPush.isIOS() && !FTPush.isStandalone()) return '홈 화면 추가 필요';
    return pushOn() ? '켜짐' : '꺼짐';
  }
  function pushNote() {
    if (!window.FTPush) return '';
    if (!FTPush.isSupported()) return '이 브라우저는 알림을 지원하지 않아요.';
    if (FTPush.isIOS() && !FTPush.isStandalone()) return '아이폰은 사파리에서 홈 화면에 추가한 뒤 그 아이콘으로 열면 알림을 켤 수 있어요.';
    if (FTPush.permission() === 'denied') return '브라우저 설정에서 이 사이트의 알림을 허용한 뒤 다시 켜 주세요.';
    return '';
  }
  function pushCardHTML() {
    if (!pushSupported() || pushOn()) return '';
    return '<section class="invite-card push-card">' +
      '<div class="invite-card__head">🔔 가족 알림</div>' +
      '<p class="invite-card__help">알림을 켜면 앱을 닫아 두어도 가족이 보낸 메시지가 휴대폰으로 와요.</p>' +
      '<button class="btn btn--primary btn--sm" type="button" data-act="enable-push">알림 켜기</button>' +
      '</section>';
  }
  function syncPushContext() {
    if (!window.FTPush) return;
    const me = FT.me();
    FTPush.setContext({
      familyId: typeof FT.familyId === 'function' ? FT.familyId() : null,
      memberId: FT.myId(),
      name: me ? me.name : ''
    });
  }
  async function enablePush() {
    if (!window.FTPush) return;
    syncPushContext();
    const res = await FTPush.enable();
    if (!res || !res.ok) { toast((res && res.error) || '알림을 켜지 못했어요'); renderView(); return; }
    toast('가족 알림을 켰어요');
    renderView();
  }
  async function togglePush() {
    if (!window.FTPush) return;
    if (pushOn()) {
      await FTPush.disable();
      toast('가족 알림을 껐어요');
    } else {
      const res = await FTPush.enable();
      if (!res || !res.ok) toast((res && res.error) || '알림을 켜지 못했어요');
      else toast('가족 알림을 켰어요');
    }
    if (openSheetEl === el.settingsSheet) refreshSettings();
    if (currentTab === 'family') renderView();
  }

  /* 설정 → 알림 영역의 '테스트 알림' — 소리·진동이 우는지 그 자리에서 확인 */
  async function sendTestNotification() {
    if (!window.FTPush || !FTPush.isSupported()) {
      toast('이 브라우저는 알림을 지원하지 않아요.');
      return;
    }
    if (FTPush.permission() === 'denied') {
      toast('알림이 꺼져 있어요. 폰 설정 > 앱 > 가족톡 > 알림에서 허용해 주세요.');
      return;
    }
    syncPushContext();
    let perm = FTPush.permission();
    if (perm === 'default') {
      try { perm = await Notification.requestPermission(); } catch (e) { perm = 'denied'; }
    }
    if (perm !== 'granted') {
      toast('알림 권한이 필요해요. 알림을 허용한 뒤 다시 눌러 주세요.');
      return;
    }
    let registered = false;
    try { registered = await FTPush.syncRegistration(); } catch (e) { registered = false; }
    if (openSheetEl === el.settingsSheet) refreshSettings();
    // 앱이 열려 있으니 고른 앱 내 알림 소리도 함께 들려준다 (소리 끔이면 진동만)
    playSound(soundSetting());
    try {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification('가족톡 테스트 알림', {
        body: '소리·진동이 정상적으로 울리는지 확인해 보세요 🔔',
        icon: './icons/icon-192.png',
        badge: './icons/icon-192.png',
        vibrate: [250, 100, 250],
        silent: false,
        renotify: true,
        tag: 'ft-test'
      });
      toast('알림 권한: 허용 · ' + (registered ? '기기 등록 완료' : '기기 등록 확인 필요'));
    } catch (e) {
      toast('테스트 알림을 띄우지 못했어요. 잠시 뒤 다시 시도해 주세요.');
    }
  }

  /* ---------------- 안 읽은 톡 숫자 배지 (홈 화면 아이콘 · 알림) ---------------- */
  function unreadBadgeMap() {
    const map = {};
    if (!FT.state || !FT.state.rooms) return map;
    FT.state.rooms.forEach(function (room) {
      const n = FT.unreadCount(room.id);
      if (n > 0) map[room.id] = n;
    });
    return map;
  }

  /* 폰 홈 화면 아이콘의 숫자 배지 (미지원 브라우저·일반 탭에서는 조용히 넘어간다) */
  function applyNavigatorBadge(count) {
    if (typeof navigator === 'undefined') return;
    if (!badgeApiAvailable()) return;
    try {
      if (count > 0) {
        if (typeof navigator.setAppBadge === 'function') {
          const p = navigator.setAppBadge(count);
          if (p && typeof p.catch === 'function') p.catch(function () {});
        }
      } else if (typeof navigator.clearAppBadge === 'function') {
        const p = navigator.clearAppBadge();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      } else if (typeof navigator.setAppBadge === 'function') {
        const p = navigator.setAppBadge(0);
        if (p && typeof p.catch === 'function') p.catch(function () {});
      }
    } catch (e) {}
  }

  function postToServiceWorker(message) {
    if (!('serviceWorker' in navigator)) return;
    try {
      const active = navigator.serviceWorker.controller;
      if (active) { active.postMessage(message); return; }
      navigator.serviceWorker.getRegistration().then(function (reg) {
        const sw = reg && (reg.active || reg.waiting || reg.installing);
        if (sw) sw.postMessage(message);
      }).catch(function () {});
    } catch (e) {}
  }

  /* 이 기기에서 아이콘 숫자 배지를 쓸 수 있는지 (배지 API 가 없는 환경에서는 서비스워커도 부르지 않는다) */
  function badgeApiAvailable() {
    try {
      if (typeof navigator === 'undefined') return false;
      if (typeof navigator.setAppBadge !== 'function' && typeof navigator.clearAppBadge !== 'function') return false;
      // 홈 화면에 추가해서 연 앱일 때만 아이콘 배지가 의미 있다 (브라우저 탭에는 아이콘이 없다)
      return isStandaloneApp();
    } catch (e) { return false; }
  }

  function isStandaloneApp() {
    try {
      if (window.navigator && window.navigator.standalone === true) return true;
      if (!window.matchMedia) return false;
      return ['standalone', 'minimal-ui', 'fullscreen', 'window-controls-overlay'].some(function (mode) {
        try { return window.matchMedia('(display-mode: ' + mode + ')').matches; } catch (e) { return false; }
      });
    } catch (e) { return false; }
  }

  /* 앱이 아는 안 읽은 개수를 아이콘 배지와 서비스워커에 함께 맞춘다 */
  function syncAppBadge(clearedRoomId) {
    if (!FT || !FT.state) return;
    let total = 0;
    try { total = FT.totalUnread(); } catch (e) { total = 0; }
    let rooms = {};
    try { rooms = unreadBadgeMap(); } catch (e) { rooms = {}; }
    const canBadge = badgeApiAvailable();
    applyNavigatorBadge(total);
    if (clearedRoomId) {
      postToServiceWorker({ type: 'ft-clear-badge', count: total, roomId: clearedRoomId, badge: canBadge });
    }
    postToServiceWorker({ type: 'ft-sync-badge', count: total, rooms: rooms, roomId: currentRoomId || '', badge: canBadge });
  }

  /* 메시지가 쏟아져도 한 번에 한 번만 맞추도록 살짝 모아서 호출 */
  let badgeTimer = null;
  let badgeClearedRoom = '';
  function scheduleBadgeSync(clearedRoomId) {
    if (clearedRoomId) badgeClearedRoom = clearedRoomId;
    clearTimeout(badgeTimer);
    badgeTimer = setTimeout(function () {
      const room = badgeClearedRoom;
      badgeClearedRoom = '';
      syncAppBadge(room);
    }, 120);
  }

  /* ---------------- 설정 ---------------- */
  function openSettings() {
    memberEditor = null;
    memberDeleteId = null;
    el.settingsBody.innerHTML = settingsHTML();
    openSheet(el.settingsSheet);
  }

  /* ---------------- 설정: 가족 구성원 관리 ---------------- */
  let memberEditor = null;      // { mode:'add'|'edit', id, name, role, custom, customRole, status }
  let memberDeleteId = null;    // 삭제 확인 중인 구성원 id

  function focusMemberName() {
    const input = $('#mem-name');
    if (input) { try { input.focus(); } catch (e) {} }
  }

  function newMemberEditor(mode, member) {
    const isCustom = !!(member && ROLE_OPTIONS.indexOf(member.role) < 0);
    memberEditor = {
      mode: mode,
      id: member ? member.id : null,
      name: member ? member.name : '',
      role: member ? member.role : ROLE_OPTIONS[0],
      custom: isCustom,
      customRole: isCustom ? member.role : '',
      status: member ? (member.status || '') : ''
    };
    memberDeleteId = null;
  }

  function readMemberInputs() {
    if (!memberEditor) return;
    const nameEl = $('#mem-name');
    if (nameEl) memberEditor.name = nameEl.value;
    const roleEl = $('#mem-role-custom');
    if (roleEl) memberEditor.customRole = roleEl.value;
    const statusEl = $('#mem-status');
    if (statusEl) memberEditor.status = statusEl.value;
  }

  function memberFormHTML(member, editing) {
    const ed = memberEditor;
    const chips = ROLE_OPTIONS.map(function (r) {
      const on = !ed.custom && ed.role === r;
      return '<button class="chip' + (on ? ' is-active' : '') + '" type="button" data-act="mem-role" data-role="' + esc(r) + '" aria-pressed="' + on + '">' + esc(r) + '</button>';
    }).join('') +
      '<button class="chip' + (ed.custom ? ' is-active' : '') + '" type="button" data-act="mem-role" data-role="__custom" aria-pressed="' + ed.custom + '">직접 입력</button>';
    const isMe = !!(editing && member && FT.myId() === member.id);
    return '<li class="mem-form">' +
      '<label class="set-field"><span>이름</span>' +
        '<input id="mem-name" type="text" maxlength="10" value="' + esc(ed.name) + '" placeholder="이름" autocomplete="off"></label>' +
      '<div class="set-field"><span>역할</span>' +
        '<div class="mem-roles">' + chips + '</div>' +
        (ed.custom
          ? '<input id="mem-role-custom" class="field__input field__input--sub" type="text" maxlength="10" value="' + esc(ed.customRole) + '" placeholder="역할 직접 입력" autocomplete="off">'
          : '') +
      '</div>' +
      (isMe
        ? '<label class="set-field"><span>상태메시지</span>' +
          '<input id="mem-status" type="text" maxlength="40" value="' + esc(ed.status) + '" placeholder="가족에게 보이는 한 줄"></label>'
        : '') +
      '<div class="mem-form__acts">' +
        '<button class="btn btn--primary" type="button" data-act="mem-save">' + (editing ? '저장' : '추가') + '</button>' +
        '<button class="btn btn--ghost" type="button" data-act="mem-cancel">취소</button>' +
      '</div></li>';
  }

  function memberRowsHTML() {
    const meId = FT.myId();
    const admin = FT.isAdmin();
    return FT.state.members.map(function (m) {
      const isMe = m.id === meId;
      if (memberEditor && memberEditor.mode === 'edit' && memberEditor.id === m.id) return memberFormHTML(m, true);
      return '<li class="mem-row' + (isMe ? ' is-me' : '') + '">' +
        '<div class="mem-row__main">' + avatarHTML(m, 'avatar--sm') +
          '<div class="mem-row__body">' +
            '<div class="mem-row__name set-member">' + esc(m.name) +
              '<span class="role-badge">' + esc(m.role) + '</span>' + adminBadgeHTML(m) +
              (isMe ? '<span class="role-badge role-badge--me">나</span>' : '') +
            '</div>' +
            (m.status ? '<div class="mem-row__status">' + esc(m.status) + '</div>' : '') +
          '</div>' +
          '<div class="mem-row__acts">' +
            ((isMe || admin)
              ? '<button class="btn btn--ghost btn--sm" type="button" data-act="mem-edit" data-id="' + m.id + '">수정</button>'
              : '') +
            ((admin && !isMe)
              ? '<button class="btn btn--del btn--sm" type="button" data-act="mem-del" data-id="' + m.id + '">삭제</button>'
              : '') +
          '</div>' +
        '</div>' +
        (memberDeleteId === m.id
          ? '<div class="mem-confirm"><span>' + esc(m.name) + ' 님을 삭제할까요?</span>' +
            '<button class="btn btn--danger btn--sm" type="button" data-act="mem-del-ok" data-id="' + m.id + '">삭제</button>' +
            '<button class="btn btn--ghost btn--sm" type="button" data-act="mem-del-cancel">취소</button></div>'
          : '') +
        '</li>';
    }).join('');
  }

  function saveMemberFromSettings() {
    if (!memberEditor) return;
    readMemberInputs();
    const role = memberEditor.custom ? String(memberEditor.customRole || '').trim() : memberEditor.role;
    const payload = { name: memberEditor.name, role: role };
    const editingSelf = memberEditor.mode === 'edit' && FT.myId() === memberEditor.id;
    if (editingSelf) payload.status = memberEditor.status;
    const res = memberEditor.mode === 'add' ? FT.addMember(payload) : FT.updateMember(memberEditor.id, payload);
    if (!res || !res.ok) { toast((res && res.error) || '저장하지 못했어요'); return; }
    const added = memberEditor.mode === 'add';
    memberEditor = null;
    memberDeleteId = null;
    if (editingSelf) {
      syncPushContext();
      if (pushOn() && window.FTPush && FTPush.syncRegistration) FTPush.syncRegistration();
    }
    el.settingsBody.innerHTML = settingsHTML();
    renderView();
    toast(added ? res.member.name + ' 님을 가족으로 추가했어요' : '구성원 정보를 저장했어요');
  }

  function removeMemberFromSettings(id) {
    const target = memberById(id);
    const res = FT.removeMember(id);
    if (!res || !res.ok) { toast((res && res.error) || '삭제하지 못했어요'); return; }
    memberEditor = null;
    memberDeleteId = null;
    if (currentRoomId && !FT.getRoom(currentRoomId)) closeRoom();
    el.settingsBody.innerHTML = settingsHTML();
    renderView();
    toast((target ? target.name : '가족') + ' 님을 삭제했어요');
  }

  /* 편집·삭제 확인 중에는 다른 상태 변화로 입력 내용을 지우지 않는다 */
  function refreshSettings() {
    if (openSheetEl !== el.settingsSheet) return;
    if (memberEditor || memberDeleteId) return;
    el.settingsBody.innerHTML = settingsHTML();
  }

  function settingsHTML() {
    const me = FT.me();
    if (!me) return '';
    const autoOn = !!(FT.state.settings && FT.state.settings.autoReply);
    const isDemo = FT.mode() !== 'firebase';
    const payAcc = FT.payAccountOf(me.id);

    return '' +
      '<div class="set-block">' +
        '<div class="set-profile">' + avatarHTML(me, 'avatar--lg') +
          '<div><div class="set-profile__name">' + esc(me.name) + '</div>' +
          '<div class="set-profile__role">' + esc(me.role) + ' · ' + esc(FT.state.familyName) + '</div></div></div>' +
        '<label class="set-field"><span>이름</span>' +
          '<input id="set-name" type="text" maxlength="10" value="' + esc(me.name) + '"></label>' +
        '<label class="set-field"><span>상태메시지</span>' +
          '<input id="set-status" type="text" maxlength="40" value="' + esc(me.status || '') + '" placeholder="가족에게 보이는 한 줄"></label>' +
        '<button class="btn btn--primary btn--save" type="button" data-act="save-profile">프로필 저장</button>' +
      '</div>' +

      (FT.isAdmin()
        ? '<div class="set-block">' +
          '<div class="set-block__title"><span>가족 초대코드</span>' +
            '<button class="btn btn--ghost btn--sm" type="button" data-act="edit-code">변경</button></div>' +
          '<div class="set-code"><b id="set-code-value">' + esc(FT.state.inviteCode) + '</b>' +
            '<div class="set-code__actions">' +
              '<button class="btn btn--ghost btn--sm" type="button" data-act="copy-code">복사</button>' +
              '<button class="btn btn--share btn--sm" type="button" data-act="share-invite">' + ICON.share + '공유</button>' +
            '</div></div>' +
          '<div id="code-editor" hidden>' +
            '<input id="set-code-input" class="field__input" maxlength="8" placeholder="새 초대코드 4~8자리" autocomplete="off">' +
            '<div style="display:flex;gap:6px;margin-top:8px">' +
              '<button class="btn btn--primary btn--sm" type="button" data-act="save-code">저장</button>' +
              '<button class="btn btn--ghost btn--sm" type="button" data-act="cancel-code">취소</button>' +
            '</div>' +
          '</div>' +
          '<p class="set-note">방장만 볼 수 있어요. 코드를 바꾸면 새 코드를 아는 가족만 들어올 수 있고, 이미 들어와 있는 가족은 그대로 이용합니다.</p>' +
        '</div>'
        : '') +

      '<div class="set-block">' +
        '<div class="set-block__title"><span>가족 구성원</span><span>' + FT.state.members.length + '명</span></div>' +
        '<ul class="mem-list">' + memberRowsHTML() +
          (memberEditor && memberEditor.mode === 'add' ? memberFormHTML(null, false) : '') +
        '</ul>' +
        (memberEditor && memberEditor.mode === 'add' ? '' :
          (FT.isAdmin()
            ? '<button class="btn btn--add" type="button" data-act="mem-add">+ 가족 추가</button>'
            : '<p class="set-note">가족 추가·수정·삭제와 초대코드는 방장만 할 수 있어요.</p>')) +
      '</div>' +

      '<div class="set-block">' +
        '<div class="set-block__title"><span>가족 페이 송금 계좌</span>' +
          '<button class="btn btn--ghost btn--sm" type="button" data-act="open-account">' +
            (payAcc ? '변경' : '등록') + '</button></div>' +
        '<div class="set-row"><div class="set-row__body">' +
          '<div class="set-row__label">' + (payAcc ? esc(FT.accountLabel(payAcc)) : '아직 등록하지 않았어요') + '</div>' +
          '<div class="set-row__desc">봉투 카드에서 가족이 바로 송금할 수 있는 계좌·토스 링크예요. 기록에만 저장됩니다.</div>' +
        '</div></div>' +
      '</div>' +

      '<div class="set-block">' +
        '<div class="set-block__title"><span>가족 알림</span><span>' + pushStateLabel() + '</span></div>' +
        '<div class="set-row"><div class="set-row__body">' +
          '<div class="set-row__label">' + (pushOn() ? '알림 켜짐' : '알림 꺼짐') + '</div>' +
          '<div class="set-row__desc">앱을 닫아 두어도 가족이 보낸 메시지가 휴대폰 알림으로 와요.</div>' +
        '</div>' +
        (pushSupported()
          ? '<button class="switch' + (pushOn() ? ' is-on' : '') + '" type="button" data-act="toggle-push" role="switch" aria-checked="' + pushOn() + '" aria-label="가족 알림"></button>'
          : '') +
        '</div>' +
        (pushNote() ? '<p class="set-note">' + esc(pushNote()) + '</p>' : '') +
        (pushSupported()
          ? '<button class="btn btn--ghost btn--sm set-test-notify" type="button" data-act="test-push">테스트 알림</button>'
          : '') +
        '<div class="set-sub">' +
          '<div class="set-sub__title">앱 내 알림 소리</div>' +
          '<div class="pay-chips sound-chips" role="group" aria-label="앱 내 알림 소리">' + soundChipsHTML() + '</div>' +
          '<div class="sound-actions">' +
            '<button class="btn btn--ghost btn--sm" type="button" data-act="preview-sound">🔊 미리듣기</button>' +
            '<span class="sound-now">지금: ' + esc(soundLabel(soundSetting())) + '</span>' +
          '</div>' +
          '<p class="set-note">앱이 열려 있을 때 울리는 소리예요. 앱이 꺼져 있을 때 오는 알림은 폰 기본 알림음이 울립니다.</p>' +
        '</div>' +
      '</div>' +

      '<div class="set-block">' +
        '<div class="set-block__title"><span>도움말</span><span>v' + esc(FT.APP_VERSION) + '</span></div>' +
        '<button class="btn btn--ghost guide-open" type="button" data-act="open-guide">📖 사용 설명서</button>' +
        '<p class="set-note">안드로이드·아이폰별 설치, 공유, 알림, 쿠팡 담기 방법을 순서대로 알려 드려요.</p>' +
      '</div>' +

      '<div class="set-block">' +
        '<div class="set-block__title"><span>연결 상태</span></div>' +
        '<div class="set-row"><div class="set-row__body">' +
          '<div class="set-row__label">' + (isDemo ? '데모 모드' : 'Firebase 실시간 모드') + '</div>' +
          '<div class="set-row__desc">' + (isDemo
            ? '이 브라우저 안에서 저장되고, 같은 브라우저의 다른 탭과 실시간으로 동기화됩니다.'
            : '가족의 모든 기기가 Firestore로 실시간 연결되어 있습니다.') + '</div></div>' +
          '<span class="role-badge ' + (isDemo ? '' : 'role-badge--me') + '">' + (isDemo ? 'DEMO' : 'LIVE') + '</span>' +
        '</div>' +
        (FT.remoteNotice() ? '<p class="set-note" style="color:#C25A2E">' + esc(FT.remoteNotice()) + '</p>' : '') +
        (isDemo ? '' :
          '<p class="set-note">여러 스마트폰에서 함께 쓰려면 FIREBASE_SETUP.md 안내를 따라 주세요.</p>') +
      '</div>' +

      (isDemo ? '<div class="set-block">' +
        '<div class="set-block__title"><span>데모 설정</span></div>' +
        '<div class="set-row"><div class="set-row__body">' +
          '<div class="set-row__label">가족 자동 응답</div>' +
          '<div class="set-row__desc">메시지를 보내면 가족이 잠시 뒤 답장하는 시뮬레이션</div></div>' +
          '<button class="switch' + (autoOn ? ' is-on' : '') + '" type="button" data-act="toggle-auto" role="switch" aria-checked="' + autoOn + '" aria-label="가족 자동 응답"></button>' +
        '</div></div>' : '') +

      '<div class="set-block">' +
        '<button class="set-danger" type="button" data-act="logout">' + ICON.logout + ' 이 기기에서 나가기</button>' +
        '<p class="set-version">가족톡 v' + FT.APP_VERSION + ' · 가족 전용 메신저</p>' +
      '</div>';
  }

  function saveProfileFromSettings() {
    const name = $('#set-name').value;
    const status = $('#set-status').value;
    if (!name.trim()) { toast('이름을 입력해 주세요'); return; }
    FT.updateProfile({ name: name, status: status });
    syncPushContext();
    if (pushOn() && window.FTPush && FTPush.syncRegistration) FTPush.syncRegistration();
    el.settingsBody.innerHTML = settingsHTML();
    toast('프로필을 저장했어요');
  }

  function saveCodeFromSettings() {
    const input = $('#set-code-input');
    if (!input) return;
    const res = FT.changeInviteCode(input.value);
    if (!res.ok) { toast(res.error); return; }
    el.settingsBody.innerHTML = settingsHTML();
    toast('가족 초대코드를 바꿨어요');
  }

  /* ---------------- 시트 ---------------- */
  function openSheet(sheet) {
    closeSheets(true);
    openSheetEl = sheet;
    sheet.hidden = false;
    el.scrim.hidden = false;
    requestAnimationFrame(function () {
      el.scrim.classList.add('is-visible');
      sheet.classList.add('is-open');
    });
  }
  function closeSheets(immediate) {
    if (!openSheetEl) {
      if (!immediate) { el.scrim.classList.remove('is-visible'); el.scrim.hidden = true; }
      return;
    }
    const sheet = openSheetEl;
    openSheetEl = null;
    sheet.classList.remove('is-open');
    el.scrim.classList.remove('is-visible');
    if (immediate) { sheet.hidden = true; el.scrim.hidden = true; return; }
    setTimeout(function () {
      if (!openSheetEl) { sheet.hidden = true; el.scrim.hidden = true; }
    }, 240);
  }

  function openInfo() {
    const room = FT.getRoom(currentRoomId);
    if (!room) return;
    const meId = FT.myId();
    const memberList = FT.roomMembers(room);
    const members = memberList.map(function (m) {
      return '<div class="info-member">' + avatarHTML(m, 'avatar--sm') +
        '<div><b>' + esc(m.name) + '</b> <span>' + esc(m.role) + '</span></div>' +
        (m.id === meId ? '<em class="info-member__me">나</em>' : '') + '</div>';
    }).join('');

    // 아직 이 방에 없는 가족 — 한 명씩 바로 초대할 수 있다
    const outside = FT.state.members.filter(function (m) { return room.memberIds.indexOf(m.id) < 0; });
    const inviteRows = outside.map(function (m) {
      return '<div class="info-invite-row">' + avatarHTML(m, 'avatar--sm') +
        '<div class="info-invite-row__who"><b>' + esc(m.name) + '</b><span>' + esc(m.role) + '</span></div>' +
        '<button class="btn btn--primary btn--sm" type="button" data-act="invite-member" data-id="' + m.id + '">+ 초대</button></div>';
    }).join('');
    const codeBlock = FT.isAdmin()
      ? '<div class="info-code"><span class="info-code__label">아직 가족톡에 없는 가족은 초대코드로</span>' +
          '<span class="info-code__value"><b>' + esc(FT.state.inviteCode) + '</b>' +
            '<button class="btn btn--ghost btn--sm" type="button" data-act="copy-code">복사</button>' +
            '<button class="btn btn--share btn--sm" type="button" data-act="share-invite">' + ICON.share + '공유</button>' +
          '</span></div>'
      : '<p class="set-note">아직 가족톡에 없는 가족은 방장에게 초대코드를 받아 들어오게 해 주세요.</p>';

    const photos = FT.photosOfRoom(room.id);
    const cells = photos.map(function (m) {
      return '<button class="album-cell" type="button" data-act="open-photo" data-id="' + m.id + '">' +
        '<img src="' + esc(m.image) + '" alt="사진" loading="lazy"></button>';
    }).join('');

    $('#info-title').textContent = FT.roomTitle(room);
    const roomCount = (FT.state.rooms || []).length;
    $('#info-body').innerHTML =
      '<div class="set-block invite-in-room"><div class="set-block__title"><span>👥 멤버 초대(추가)</span><span>' +
          (outside.length ? outside.length + '명 더 올 수 있어요' : '모두 참여 중') + '</span></div>' +
        (inviteRows ? '<div class="info-invites">' + inviteRows + '</div>' :
          '<p class="set-note">가족 전원이 이 방에 있어요.</p>') +
        (inviteRows ? '<p class="set-note">+ 초대를 누르면 바로 이 방에 들어와요. (1:1 방에 사람을 더하면 단톡방이 돼요)</p>' : '') +
        codeBlock +
      '</div>' +
      '<div class="set-block room-edit"><div class="set-block__title"><span>방 이름 바꾸기</span><span>' +
          (room.type === 'group' ? '가족 단톡방' : '1:1 대화') + '</span></div>' +
        '<div class="room-edit__row">' +
          '<input id="room-name" class="pay-input" type="text" maxlength="20" value="' + esc(FT.roomTitle(room)) + '" aria-label="방 이름">' +
          '<button class="btn btn--primary btn--sm" type="button" data-act="rename-room">저장</button></div>' +
      '</div>' +
      '<div class="set-block"><div class="set-block__title"><span>대화 상대</span><span>' + memberList.length + '명</span></div>' +
        '<div class="info-members">' + members + '</div></div>' +
      '<div class="set-block"><div class="set-block__title"><span>이 대화방 사진</span><span>' + photos.length + '장</span></div>' +
        (photos.length ? '<div class="album-mini">' + cells + '</div>' : '<p class="set-note">아직 사진이 없어요.</p>') +
      '</div>' +
      '<div class="set-block"><div class="set-block__title"><span>이 대화방 관리</span><span>' + roomCount + '개 방</span></div>' +
        '<button class="btn btn--ghost btn--sm info-act" type="button" data-act="select-multi">☑️ 여러 개 선택 삭제</button>' +
        '<button class="btn btn--ghost btn--sm info-act" type="button" data-act="leave-room">🚪 방 나가기</button>' +
        '<button class="btn btn--ghost btn--sm info-act is-danger-ghost" type="button" data-act="delete-room">🗑 채팅방 삭제(모든 가족)</button>' +
        '<p class="set-note"><b>방 나가기</b>는 내 목록에서만 빠져요. 다른 가족의 대화는 그대로 남아요' +
          (room.type === 'group' ? ' (단톡방은 멤버에서 빠집니다)' : '') + '.</p>' +
        '<p class="set-note"><b>채팅방 삭제</b>는 모든 가족에게서 방이 사라지고 대화도 지워져요. 두 번 눌러야 지워집니다.</p>' +
      '</div>';
    openSheet(el.infoSheet);
  }

  /* ---------------- 새 톡방 만들기 (카톡처럼) ---------------- */
  let newRoomPick = [];
  let newRoomName = '';

  function openNewRoom() {
    newRoomPick = [];
    newRoomName = '';
    renderNewRoomSheet();
    openSheet(el.newRoomSheet);
  }

  function renderNewRoomSheet() {
    const meId = FT.myId();
    const others = FT.state.members.filter(function (m) { return m.id !== meId; });
    const rows = others.map(function (m) {
      const on = newRoomPick.indexOf(m.id) >= 0;
      return '<button class="pick-row' + (on ? ' is-on' : '') + '" type="button" data-act="pick-member" data-id="' + m.id + '" aria-pressed="' + on + '">' +
        '<span class="pick-check" aria-hidden="true">' + (on ? '✓' : '') + '</span>' +
        avatarHTML(m, 'avatar--sm') +
        '<span class="pick-row__body"><b>' + esc(m.name) + '</b><span>' + esc(m.role) + '</span></span>' +
      '</button>';
    }).join('');
    const count = newRoomPick.length;
    const hint = count === 0 ? '함께할 가족을 한 명 이상 골라 주세요.'
      : count === 1 ? '한 명만 골랐어요 — 1:1 대화방이 열려요.'
      : count + '명이 함께하는 단톡방이 만들어져요.';
    el.newRoomBody.innerHTML =
      '<div class="set-block"><div class="set-block__title"><span>함께할 가족</span><span>' + count + '명 선택</span></div>' +
        (others.length ? '<div class="pick-list">' + rows + '</div>' :
          '<p class="set-note">아직 함께할 가족이 없어요. 설정에서 가족을 먼저 추가해 주세요.</p>') +
      '</div>' +
      '<div class="set-block"><div class="set-block__title"><span>방 이름</span><span>선택</span></div>' +
        '<input id="new-room-name" class="field__input" type="text" maxlength="20" value="' + esc(newRoomName) + '" ' +
          'placeholder="예: 우리 가족, 주말 나들이" autocomplete="off">' +
        '<p class="set-note">비워 두면 고른 가족 이름으로 자동으로 지어 드려요.</p>' +
      '</div>' +
      '<p class="room-pick__hint">' + esc(hint) + '</p>' +
      '<button class="btn btn--primary new-room-go" type="button" data-act="create-room"' + (count ? '' : ' disabled') + '>방 만들기</button>' +
      (FT.hasGroupRoom() ? '' :
        '<button class="btn btn--ghost info-act" type="button" data-act="restore-family-room">🏠 우리 가족 단톡방 복구</button>') +
      (FT.isAdmin()
        ? '<div class="new-room-invite">' +
          '<b>아직 가족톡에 없는 가족은</b>' +
          '<p>초대코드 <b>' + esc(FT.state.inviteCode) + '</b> 를 알려 주거나 초대 링크를 보내면 바로 들어올 수 있어요.</p>' +
          '<div class="new-room-invite__acts">' +
            '<button class="btn btn--ghost btn--sm" type="button" data-act="copy-code">초대코드 복사</button>' +
            '<button class="btn btn--share btn--sm" type="button" data-act="share-invite">' + ICON.share + '초대 링크 공유</button>' +
          '</div></div>'
        : '<div class="new-room-invite"><b>아직 가족톡에 없는 가족은</b>' +
          '<p>방장에게 초대코드를 받아 들어오게 해 주세요.</p></div>');
    const input = $('#new-room-name');
    if (input){
      input.addEventListener('input', function () { newRoomName = input.value; });
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && newRoomPick.length) {
          e.preventDefault();
          createRoomFromSheet();
        }
      });
    }
  }

  function createRoomFromSheet() {
    const res = FT.createRoom({ memberIds: newRoomPick.slice(), name: newRoomName });
    if (!res || !res.ok) { toast((res && res.error) || '방을 만들지 못했어요'); return; }
    const room = res.room;
    closeSheets();
    newRoomPick = [];
    newRoomName = '';
    if (res.existing) toast('이미 있는 방이에요 — 그 방을 열었어요');
    else toast(res.type === 'direct' ? '1:1 대화방을 열었어요' : '새 단톡방을 만들었어요');
    currentTab = 'chats';
    renderAppbar();
    renderView();
    updateTabbar();
    setTimeout(function () { openRoom(room.id); }, 120);
  }

  function restoreFamilyRoomFromUI() {
    const res = FT.restoreFamilyRoom();
    if (!res || !res.ok) { toast((res && res.error) || '단톡방을 복구하지 못했어요'); return; }
    closeSheets();
    currentTab = 'chats';
    renderAppbar();
    renderView();
    updateTabbar();
    toast(res.existing ? '우리 가족 단톡방으로 들어왔어요' : '🏠 우리 가족 단톡방을 다시 만들었어요');
    setTimeout(function () { openRoom(res.room.id); }, 120);
  }

  /* 두 번 눌러 확인하는 버튼 — 실수로 바로 지워지지 않게 */
  function armButton(btn, label) {
    if (btn.getAttribute('data-armed') === '1') return true;
    btn.setAttribute('data-armed', '1');
    btn.classList.add('is-armed');
    if (!btn.getAttribute('data-label')) btn.setAttribute('data-label', btn.textContent);
    btn.textContent = label || '한 번 더 누르면 삭제';
    setTimeout(function () {
      if (!btn.isConnected) return;
      btn.removeAttribute('data-armed');
      btn.classList.remove('is-armed');
      const old = btn.getAttribute('data-label');
      if (old) btn.textContent = old;
    }, 3200);
    return false;
  }

  /* ---------------- 사진 크게 보기 ---------------- */
  function openLightbox(messageId) {
    const msg = FT.state.messages.find(function (m) { return m.id === messageId; });
    if (!msg || !msg.image) return;
    lightboxMsgId = messageId;
    const sender = memberById(msg.senderId);
    $('#lightbox-img').src = msg.image;
    $('#lightbox-sender').textContent = sender ? sender.name + ' · ' + sender.role : '';
    $('#lightbox-date').textContent = FT.fmtDateDivider(msg.createdAt) + ' · ' + FT.fmtTime(msg.createdAt);
    const cap = $('#lightbox-caption');
    if (cap) {
      cap.hidden = !msg.text;
      cap.textContent = msg.text || '';
    }
    const editBtn = $('#lightbox-edit');
    if (editBtn) editBtn.hidden = msg.senderId !== FT.myId();
    const delBtn = $('#lightbox-del');
    if (delBtn) {
      delBtn.hidden = false;
      delBtn.removeAttribute('data-armed');
      delBtn.classList.remove('is-armed');
      delBtn.textContent = '🗑 사진 삭제';
    }
    el.lightbox.hidden = false;
  }
  function closeLightbox() {
    lightboxMsgId = null;
    el.lightbox.hidden = true;
    $('#lightbox-img').removeAttribute('src');
  }

  /* ---------------- 이벤트 ---------------- */
  function bindEvents() {
    /* 로그인 */
    $('#login-form').addEventListener('submit', handleLogin);
    $('#role-chips').addEventListener('click', function (e) {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      selectRole(chip.getAttribute('data-role'));
    });
    el.loginCode.addEventListener('input', function () {
      el.loginCode.value = el.loginCode.value.replace(/\s+/g, '');
      el.loginError.hidden = true;
    });

    /* 탭 */
    el.tabbar.addEventListener('click', function (e) {
      const tab = e.target.closest('.tab');
      if (!tab) return;
      currentTab = tab.getAttribute('data-tab');
      renderAppbar();
      renderView();
      updateTabbar();
    });

    /* 앱바 */
    el.appHeader.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      if (btn.getAttribute('data-act') === 'open-settings') openSettings();
      if (btn.getAttribute('data-act') === 'open-schedule') openScheduleSheet({ date: calSelected });
      if (btn.getAttribute('data-act') === 'open-shop') openShop();
      if (btn.getAttribute('data-act') === 'open-travel-view') openTravel();
      if (btn.getAttribute('data-act') === 'travel-back') {
        currentTab = travelPrevTab || 'family';
        renderAppbar(); renderView(); updateTabbar();
      }
      if (btn.getAttribute('data-act') === 'shop-back') {
        currentTab = shopPrevTab || 'family';
        renderAppbar(); renderView(); updateTabbar();
      }
      if (btn.getAttribute('data-act') === 'go-family') {
        currentTab = 'family'; renderAppbar(); renderView(); updateTabbar();
      }
    });

    /* 가족/채팅/앨범 뷰 */
    el.view.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const act = btn.getAttribute('data-act');
      const id = btn.getAttribute('data-id');
      if (act === 'open-settings') openSettings();
      else if (act === 'enable-push') enablePush();
      else if (act === 'copy-code') copyText(FT.state.inviteCode);
      else if (act === 'share-invite') shareInvite();
      else if (act === 'open-direct') {
        const room = FT.getDirectRoom(id);
        if (room) openRoom(room.id);
      } else if (act === 'open-room') openRoom(id);
      else if (act === 'new-room') openNewRoom();
      else if (act === 'restore-family-room') restoreFamilyRoomFromUI();
      else if (act === 'open-photo') openLightbox(id);
      else if (act === 'open-allowance') openAllowanceSheet({});
      else if (act === 'open-mission') openMissionSheet();
      else if (act === 'open-split') openSplitSheet();
      else if (act === 'open-account') openAccountSheet();
      else if (act === 'copy-my-account') {
        const acc = FT.payAccountOf(FT.myId());
        if (acc) copyText(acc.type === 'toss' ? acc.url : (acc.number || ''));
      } else if (act === 'pay-filter') { payFilter = id; renderView(); }
      else if (act === 'pay-edit') openPayEditSheet(id);
      else if (act === 'pay-del') {
        if (!armButton(btn, '정말 삭제?')) return;
        const r = FT.deletePayEntry(id);
        toast(r.ok ? '페이 기록을 삭제했어요' : r.error);
        renderView();
        if (currentRoomId) renderMessages(false);
      }
      else if (act === 'del-share') {
        if (!armButton(btn, '정말 삭제?')) return;
        FT.deleteMessage(id);
        toast('공유한 내용을 삭제했어요');
        renderView();
        if (currentRoomId) renderMessages(false);
      }
      else if (act === 'album-filter') { albumFilter = id; renderView(); }
      else if (act === 'open-shop') openShop();
      else if (act === 'travel-cat') {
        travelCat = id;
        renderTravelList();
      } else if (act === 'travel-filter') {
        const kind = btn.getAttribute('data-kind');
        if (kind === 'people') travelPeople = id;
        else if (kind === 'duration') travelDuration = id;
        else if (kind === 'mode') travelMode = id;
        renderTravelFilters();
        renderTravelList();
      } else if (act === 'travel-filter-reset') {
        travelPeople = 'all';
        travelDuration = 'all';
        travelMode = 'all';
        renderTravelFilters();
        renderTravelList();
      } else if (act === 'travel-course') openTravelCourse(id);
      else if (act === 'shop-section') { shopSection = id; renderAppbar(); renderView(); }
      else if (act === 'shop-add') openShopItemSheet({});
      else if (act === 'shop-edit') openShopItemSheet({ id: id });
      else if (act === 'shop-order' || act === 'shop-ship' || act === 'shop-arrive' || act === 'shop-cart') {
        const status = act === 'shop-order' ? 'ordered' : act === 'shop-ship' ? 'shipping'
          : act === 'shop-arrive' ? 'arrived' : 'in_cart';
        const r = FT.setShoppingStatus(id, status);
        if (!r.ok) { toast(r.error); return; }
        const done = { ordered: '🛒 주문 완료 · 가족방에 알렸어요', shipping: '🚚 배송중 · 가족방에 알렸어요',
          arrived: '🎉 도착 완료 · 가족방에 알렸어요', in_cart: '담김으로 되돌렸어요' }[status];
        toast(r.changed === false ? '이미 ' + shopStatusLabel(status) + '예요' : done);
        renderAppbar();
        if (currentTab === 'shop') renderView();
        if (currentRoomId) { renderMessages(false); renderCartBanner(); }
      } else if (act === 'bm-status') {
        const status = btn.getAttribute('data-status');
        const r = FT.setBaeminDeliveryStatus(id, status);
        if (!r.ok) { toast(r.error); return; }
        const done = { ordered: '🛵 배민 주문 완료 · 가족방에 알렸어요', delivering: '🛵 배달 중 · 가족방에 알렸어요',
          arrived: '🎉 도착 완료 · 가족방에 알렸어요' }[status];
        toast(r.changed === false ? '이미 ' + FT.baeminDeliveryLabel(status) + '예요' : done);
        renderAppbar();
        if (currentTab === 'shop') renderView();
        if (currentRoomId) { renderMessages(false); renderCartBanner(); }
      } else if (act === 'shop-split') {
        const item = FT.shoppingItem(id);
        const lineTotal = FT.shoppingLineTotal(item);
        if (!item) { toast('품목을 찾을 수 없어요'); return; }
        if (lineTotal <= 0) {
          toast('품목 금액을 먼저 채워 주세요');
          openShopItemSheet({ id: item.id });
          return;
        }
        openSplitSheet({ total: lineTotal, memo: item.name + ' N빵' });
      } else if (act === 'shop-del') {
        const r = FT.removeShoppingItem(id);
        toast(r.ok ? '품목을 지웠어요' : r.error);
        renderAppbar();
        if (currentTab === 'shop') renderView();
      } else if (act === 'new-baemin') openBaeminNewSheet({});
      else if (act === 'open-baemin') openBaeminSheet(id);
      else if (act === 'go-pay') {
        closeSheets();
        currentTab = 'pay';
        renderAppbar(); renderView(); updateTabbar();
      }
      else if (act === 'cal-prev' || act === 'cal-next') {
        const step = act === 'cal-prev' ? -1 : 1;
        const nd = new Date(calCursor.y, calCursor.m + step, 1);
        calCursor = { y: nd.getFullYear(), m: nd.getMonth() };
        renderView();
      } else if (act === 'cal-day') {
        calSelected = id;
        renderView();
      } else if (act === 'open-schedule') {
        openScheduleSheet({ date: calSelected });
      } else if (act === 'del-schedule') {
        if (!armButton(btn, '정말 삭제?')) return;
        const delRes = FT.removeCalendarEvent(id);
        toast(delRes.ok ? '일정을 삭제했어요' : delRes.error);
        renderView();
      } else if (act === 'cal-edit') {
        openScheduleSheet({ id: id, date: calSelected });
      } else if (act === 'baemin-info-edit') {
        openBaeminNewSheet({ id: id });
      } else if (act === 'baemin-link-create') {
        submitBaeminLinkOrder();
      } else if (act === 'baemin-share') {
        shareBaeminOrderFromUI(id);
      } else if (act === 'baemin-split') {
        openBaeminSplit(id);
      } else if (act === 'eats-pick-photos') {
        pickEatsPhotos(null);
      } else if (act === 'eats-capture-create') {
        submitEatsCapture();
      } else if (act === 'eats-capture-remove') {
        const at = Number(btn.getAttribute('data-i'));
        if (at >= 0 && at < eatsCapturePhotos.length) {
          eatsCapturePhotos.splice(at, 1);
          renderView();
        }
      } else if (act === 'eats-photo-add') {
        pickEatsPhotos(id);
      } else if (act === 'eats-photo-open') {
        if (id) openLightbox(id);
      } else if (act === 'eats-status') {
        setEatsStatus(id, btn.getAttribute('data-status'));
      } else if (act === 'eats-share') {
        shareEatsFromUI(id);
      } else if (act === 'eats-split') {
        openEatsSplit(id);
      } else if (act === 'eats-del') {
        if (!armButton(btn, '정말 삭제?')) return;
        const r = FT.deleteCoupangEatsStore(id);
        toast(r.ok ? '가게 주문을 삭제했어요' : r.error);
        renderAppbar();
        if (currentTab === 'shop') renderView();
      } else if (act === 'baemin-del') {
        if (!armButton(btn, '정말 삭제?')) return;
        const r = FT.deleteBaeminOrder(id);
        toast(r.ok ? '주문판을 삭제했어요' : r.error);
        renderAppbar();
        if (currentTab === 'shop') renderView();
        if (currentRoomId) renderMessages(false);
      } else if (act === 'travel-hide') {
        const r = FT.hideTravelCourse(id);
        if (!r.ok) { toast(r.error); return; }
        closeSheets();
        toast('이 코스를 목록에서 숨겼어요 · 여행 목록 위에서 되살릴 수 있어요');
        renderTravelList();
      } else if (act === 'travel-restore') {
        FT.showTravelCourse(id);
        toast('코스를 목록에 다시 보이게 했어요');
        renderTravelList();
      } else if (act === 'travel-restore-all') {
        FT.restoreTravelCourses();
        toast('숨긴 코스를 모두 되살렸어요');
        renderTravelList();
      } else if (act === 'view-status') {
        const m = memberById(id);
        if (m) toast(m.name + ' · ' + (m.status || '상태메시지 없음'));
      }
    });

    /* 여행 가이드북 검색 · 쿠팡이츠 링크 입력 */
    el.view.addEventListener('input', function (e) {
      if (e.target && e.target.id === 'travel-q') {
        travelQuery = e.target.value;
        renderTravelList();
      } else if (e.target && e.target.id === 'eats-easy-link') {
        eatsCaptureLink = e.target.value;
      }
    });

    /* 채팅방 */
    el.chatBack.addEventListener('click', closeRoom);
    el.chatMenu.addEventListener('click', openInfo);
    el.composer.addEventListener('submit', function (e) { e.preventDefault(); sendText(); });
    el.msgInput.addEventListener('input', function () { autosize(); updateSendState(); });
    el.msgInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        sendText();
      }
    });
    el.msgInput.addEventListener('focus', function () {
      hideStickerPanel();
      // 키보드가 올라오면 최신 메시지와 입력창이 함께 보이게 아래로 맞춘다
      setTimeout(function () { syncViewport(); scrollToBottom(); }, 220);
    });
    el.btnPlus.addEventListener('click', openAttachSheet);
    el.photoInput.addEventListener('change', function (e) {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      handlePhotoFile(file);
    });
    el.fileInput.addEventListener('change', function (e) {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      handleShareFile(file);
    });
    el.attachList.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-attach]');
      if (!btn) return;
      const what = btn.getAttribute('data-attach');
      closeSheets();
      setTimeout(function () {
        if (what === 'photo') el.photoInput.click();
        else if (what === 'sticker') showStickerPanel();
        else if (what === 'file') el.fileInput.click();
        else if (what === 'link') openLinkSheet();
        else if (what === 'pay') openAllowanceSheet({});
        else if (what === 'coupang') openShopItemSheet({});
        else if (what === 'baemin') openBaeminNewSheet({});
        else if (what === 'eats') openEatsEasy();
        else if (what === 'schedule') openScheduleSheet({});
        else if (what === 'info') openInfo();
      }, 260);
    });
    el.btnSticker.addEventListener('click', function () {
      if (el.stickerPanel.hidden) showStickerPanel(); else hideStickerPanel();
    });
    $('#sticker-grid').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-sticker]');
      if (!btn || !currentRoomId) return;
      FT.sendMessage(currentRoomId, { type: 'sticker', stickerId: btn.getAttribute('data-sticker'), replyTo: replyTargetId });
      cancelReply();
      setTimeout(scrollToBottom, 40);
    });
    el.replyCancel.addEventListener('click', cancelReply);
    el.pinClose.addEventListener('click', function () {
      if (currentRoomId) { FT.unpin(currentRoomId); renderPinnedBanner(); toast('공지 고정을 해제했어요'); }
    });
    el.pinBanner.addEventListener('click', function (e) {
      if (e.target.closest('#pin-close')) return;
      const id = el.pinBanner.getAttribute('data-id');
      const node = id ? el.messages.querySelector('.msg[data-id="' + id + '"]') : null;
      if (node) {
        node.scrollIntoView({ behavior: 'smooth', block: 'center' });
        node.classList.add('msg--flash');
        setTimeout(function () { node.classList.remove('msg--flash'); }, 1400);
      }
    });
    // 장바구니 요약 배너 — 탭 한 번에 쇼핑·배달 화면으로
    if (el.cartBanner) {
      el.cartBanner.addEventListener('click', function () {
        const section = el.cartBanner.getAttribute('data-section') || 'coupang';
        if (currentRoomId) closeRoom();
        openShop(section);
      });
    }

    /* 길게 누르기 */
    el.messages.addEventListener('pointerdown', function (e) {
      if (selectMode) return;
      const bubble = e.target.closest('.bubble');
      if (!bubble) return;
      const row = bubble.closest('.msg');
      if (!row) return;
      pressStart = { x: e.clientX, y: e.clientY };
      bubble.classList.add('msg--pressing');
      clearTimeout(pressTimer);
      pressTimer = setTimeout(function () {
        lastLongPress = Date.now();
        bubble.classList.remove('msg--pressing');
        openMessageActions(row.getAttribute('data-id'));
      }, 480);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
      el.messages.addEventListener(ev, clearPress);
    });
    el.messages.addEventListener('pointermove', function (e) {
      if (!pressStart) return;
      if (Math.abs(e.clientX - pressStart.x) > 9 || Math.abs(e.clientY - pressStart.y) > 9) clearPress();
    });
    el.messages.addEventListener('contextmenu', function (e) {
      if (selectMode) { e.preventDefault(); return; }
      const bubble = e.target.closest('.bubble');
      if (!bubble) return;
      e.preventDefault();
      const row = bubble.closest('.msg');
      if (row) openMessageActions(row.getAttribute('data-id'));
    });
    el.messages.addEventListener('click', function (e) {
      if (selectMode) {
        e.preventDefault();
        const row = e.target.closest('.msg');
        if (row && !row.classList.contains('msg--deleted')) toggleSelect(row.getAttribute('data-id'));
        return;
      }
      const fileBtn = e.target.closest('[data-file-id]');
      if (fileBtn) { e.preventDefault(); downloadFileCard(fileBtn); return; }
      const payBtn = e.target.closest('[data-pay-act]');
      if (payBtn) { handlePayAction(payBtn); return; }
      const shopBtn = e.target.closest('[data-act="add-coupang"]');
      if (shopBtn) { addCoupangFromMessage(shopBtn.getAttribute('data-id')); return; }
      const bmBtn = e.target.closest('[data-act="open-baemin"]');
      if (bmBtn) { openBaeminSheet(bmBtn.getAttribute('data-id')); return; }
      const tvBtn = e.target.closest('[data-act="open-travel-course"], [data-act="travel-course"]');
      if (tvBtn) { openTravelCourse(tvBtn.getAttribute('data-id')); return; }
      const schedBtn = e.target.closest('[data-act="add-schedule"]');
      if (schedBtn) { addScheduleFromMessage(schedBtn.getAttribute('data-id')); return; }
      if (Date.now() - lastLongPress < 420) return;
      const img = e.target.closest('[data-photo]');
      if (img) openLightbox(img.getAttribute('data-photo'));
    });

    /* 페이 내역 수정 시트 */
    el.payedBody.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-act="save-pay-edit"]');
      if (btn) submitPayEdit();
    });
    el.payedBody.addEventListener('input', function (e) {
      if (!e.target || e.target.id !== 'pay-edit-amount') return;
      const sum = $('#pay-edit-sum');
      const entry = payEditId ? FT.payEntry(payEditId) : null;
      if (!sum || !entry || entry.kind !== 'split') return;
      const total = Number(String(e.target.value).replace(/[^0-9]/g, '')) || 0;
      sum.textContent = FT.fmtWon(Math.round(total / Math.max(1, (entry.participants || []).length))) + '원';
    });

    /* 액션 시트 */
    el.actionList.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-action]');
      if (btn) handleMessageAction(btn.getAttribute('data-action'));
    });

    /* 여러 개 선택 바 */
    if (el.selectBar) {
      el.selectBar.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-sel]');
        if (btn && btn.getAttribute('disabled') == null) handleSelectBar(btn.getAttribute('data-sel'));
      });
    }

    /* 메시지 수정 시트 */
    el.editBody.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const act = btn.getAttribute('data-act');
      if (act === 'save-edit') submitEditMessage();
      else if (act === 'del-photo') {
        if (!armButton(btn, '정말 삭제?')) return;
        if (editMessageId) FT.deleteMessage(editMessageId);
        closeSheets();
        toast('사진을 삭제했어요');
        if (currentRoomId) renderMessages(false);
      }
    });
    $$('[data-close-sheet]').forEach(function (b) { b.addEventListener('click', function () { closeSheets(); }); });
    el.scrim.addEventListener('click', function () { closeSheets(); });

    /* 앨범 등 대화 밖의 청크 파일 카드 — 누르면 모아서 내려받는다 */
    document.addEventListener('click', function (e) {
      const fileBtn = e.target.closest('[data-file-id]');
      if (!fileBtn || el.messages.contains(fileBtn)) return;
      e.preventDefault();
      downloadFileCard(fileBtn);
    });

    /* 페이·공유 시트 */
    el.allowanceBody.addEventListener('input', refreshAllowanceSum);
    el.allowanceBody.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-pick],[data-amount],[data-memo],[data-room],[data-act]');
      if (!btn) return;
      if (btn.hasAttribute('data-pick')) {
        readAllowanceInputs();
        allowanceForm.toId = btn.getAttribute('data-id');
        el.allowanceBody.innerHTML = allowanceSheetHTML();
      } else if (btn.hasAttribute('data-amount')) {
        readAllowanceInputs();
        allowanceForm.amount = Number(btn.getAttribute('data-amount'));
        el.allowanceBody.innerHTML = allowanceSheetHTML();
      } else if (btn.hasAttribute('data-memo')) {
        readAllowanceInputs();
        allowanceForm.memo = btn.getAttribute('data-memo');
        el.allowanceBody.innerHTML = allowanceSheetHTML();
      } else if (btn.hasAttribute('data-room')) {
        readAllowanceInputs();
        allowanceForm.room = btn.getAttribute('data-room');
        el.allowanceBody.innerHTML = allowanceSheetHTML();
      } else if (btn.getAttribute('data-act') === 'send-allowance') {
        submitAllowance();
      }
    });

    el.missionBody.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-pick],[data-reward],[data-act]');
      if (!btn) return;
      readMissionInputs();
      if (btn.hasAttribute('data-pick')) {
        missionForm.assigneeId = btn.getAttribute('data-id');
        el.missionBody.innerHTML = missionSheetHTML();
      } else if (btn.hasAttribute('data-reward')) {
        missionForm.reward = Number(btn.getAttribute('data-reward'));
        el.missionBody.innerHTML = missionSheetHTML();
      } else if (btn.getAttribute('data-act') === 'add-mission') {
        submitMission();
      } else if (btn.getAttribute('data-act') === 'mission-cancel-edit') {
        missionEditId = null;
        missionForm = { assigneeId: null, reward: 0, title: '' };
        el.missionBody.innerHTML = missionSheetHTML();
      } else if (btn.getAttribute('data-act') === 'mission-edit') {
        const mission = FT.missionsOf().find(function (m) { return m.id === btn.getAttribute('data-id'); });
        if (!mission) return;
        missionEditId = mission.id;
        missionForm = { assigneeId: mission.assigneeId, reward: mission.reward, title: mission.title };
        el.missionBody.innerHTML = missionSheetHTML();
        const titleEl = $('#mission-title');
        if (titleEl) titleEl.focus({ preventScroll: true });
      } else if (btn.getAttribute('data-act') === 'mission-del') {
        if (!armButton(btn, '삭제?')) return;
        const res = FT.deleteMission(btn.getAttribute('data-id'));
        toast(res.ok ? '미션을 삭제했어요' : res.error);
        missionEditId = null;
        missionForm = { assigneeId: null, reward: 0, title: '' };
        el.missionBody.innerHTML = missionSheetHTML();
        if (currentTab === 'pay') renderView();
      } else if (btn.getAttribute('data-act') === 'done-mission') {
        const res = FT.completeMission(btn.getAttribute('data-id'));
        if (!res.ok) { toast(res.error); return; }
        const who = memberById(res.entry.toId);
        toast((who ? who.name : '가족') + '에게 ' + FT.fmtWon(res.entry.amount) + '원 지급 완료');
        el.missionBody.innerHTML = missionSheetHTML();
        if (currentTab === 'pay') renderView();
      }
    });

    el.splitBody.addEventListener('input', refreshSplitSum);
    el.splitBody.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-pick],[data-total],[data-act]');
      if (!btn) return;
      readSplitInputs();
      if (btn.hasAttribute('data-pick')) {
        const pid = btn.getAttribute('data-id');
        const at = splitForm.ids.indexOf(pid);
        if (at >= 0) splitForm.ids.splice(at, 1); else splitForm.ids.push(pid);
        el.splitBody.innerHTML = splitSheetHTML();
      } else if (btn.hasAttribute('data-total')) {
        splitForm.total = Number(btn.getAttribute('data-total'));
        el.splitBody.innerHTML = splitSheetHTML();
      } else if (btn.getAttribute('data-act') === 'send-split') {
        submitSplit();
      }
    });

    el.accountBody.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-type],[data-act]');
      if (!btn) return;
      if (btn.hasAttribute('data-type')) {
        readAccountInputs();
        accountForm.type = btn.getAttribute('data-type');
        el.accountBody.innerHTML = accountSheetHTML();
        return;
      }
      const act = btn.getAttribute('data-act');
      if (act === 'save-account') submitAccount();
      else if (act === 'clear-account') {
        FT.savePayAccount({ type: 'none' });
        closeSheets();
        toast('등록된 계좌를 지웠어요');
        if (currentTab === 'pay') renderView();
      }
    });

    el.linkBody.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-act="send-link"]');
      if (btn) submitLink();
    });

    el.scheduleBody.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-act="save-schedule"]');
      if (btn) submitSchedule();
    });

    /* 쿠팡 공용 장바구니 시트 */
    el.shopItemBody.addEventListener('input', refreshShopTotal);
    /* 쿠팡 공유 문구를 통째로 붙여넣으면 품목명·링크 두 칸으로 나눠 넣는다 */
    el.shopItemBody.addEventListener('paste', function (e) {
      const input = e.target;
      if (!input || (input.id !== 'shop-name' && input.id !== 'shop-url')) return;
      let text = '';
      try { text = (e.clipboardData || window.clipboardData).getData('text') || ''; } catch (err) { return; }
      if (!/coupang\.com|쿠팡/i.test(text)) return;
      e.preventDefault();
      const filled = fillCoupangFields(text);
      if (filled.name && filled.url) toast('붙여넣은 내용에서 상품명과 쿠팡 링크를 채웠어요');
      else if (filled.url) toast('쿠팡 링크를 채웠어요 · 상품명은 직접 넣어 주세요');
      else toast('상품명을 채웠어요 · 쿠팡 링크는 직접 넣어 주세요');
    });
    el.shopItemBody.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-act],[data-ship]');
      if (!btn) return;
      if (btn.hasAttribute('data-ship')) {
        readShopInputs();
        shopForm.shipping = btn.getAttribute('data-ship');
        el.shopItemBody.innerHTML = shopItemSheetHTML();
        return;
      }
      if (btn.getAttribute('data-act') === 'fill-clipboard') fillShopFromClipboard();
      if (btn.getAttribute('data-act') === 'save-shop-item') submitShopItem();
    });

    /* 여행 코스 상세 시트 */
    el.travelBody.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-troom],[data-tact],[data-tpeople],[data-tmode],[data-tdur]');
      if (!btn) return;
      if (btn.hasAttribute('data-tdur')) {
        travelDurationId = btn.getAttribute('data-tdur');
        renderTravelSheet();
        return;
      }
      if (btn.hasAttribute('data-troom')) {
        readTravelInputs();
        travelForm.roomId = btn.getAttribute('data-troom');
        renderTravelSheet();
        return;
      }
      if (btn.hasAttribute('data-tpeople')) {
        readTravelInputs();
        travelPeople = btn.getAttribute('data-tpeople');
        renderTravelSheet();
        renderTravelFilters();
        renderTravelList();
        return;
      }
      if (btn.hasAttribute('data-tmode')) {
        readTravelInputs();
        travelMode = btn.getAttribute('data-tmode');
        renderTravelSheet();
        renderTravelFilters();
        renderTravelList();
        return;
      }
      const act = btn.getAttribute('data-tact');
      if (act === 'travel-share') shareTravelCourse();
      else if (act === 'travel-calendar') addTravelToCalendar();
      else if (act === 'travel-save-note') saveTravelNote();
      else if (act === 'travel-hide') {
        if (!armButton(btn, '숨길까요?')) return;
        const r = FT.hideTravelCourse(travelOpenId);
        if (!r.ok) { toast(r.error); return; }
        closeSheets();
        toast('이 코스를 목록에서 숨겼어요 · 여행 목록 위에서 되살릴 수 있어요');
        renderTravelList();
      } else if (act === 'travel-show') {
        FT.showTravelCourse(travelOpenId);
        toast('코스를 목록에 다시 보이게 했어요');
        renderTravelSheet();
        renderTravelList();
      }
    });

    /* 쿠팡이츠 메뉴 캡처 — 고른 사진을 줄여서 바로 카드에 붙인다 */
    if (el.eatsPhotoInput) {
      el.eatsPhotoInput.addEventListener('change', function (e) {
        const files = e.target.files ? Array.prototype.slice.call(e.target.files) : [];
        e.target.value = '';
        handleEatsPhotoFiles(files);
      });
    }

    /* 배민 새 주문판 시트 */
    el.baeminNewBody.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-act],[data-bmroom],[data-bmwhen]');
      if (!btn) return;
      if (btn.hasAttribute('data-bmroom')) {
        readBaeminNewInputs();
        baeminNewForm.roomId = btn.getAttribute('data-bmroom');
        el.baeminNewBody.innerHTML = baeminNewSheetHTML();
        return;
      }
      if (btn.hasAttribute('data-bmwhen')) {
        readBaeminNewInputs();
        baeminNewForm.when = btn.getAttribute('data-bmwhen');
        el.baeminNewBody.innerHTML = baeminNewSheetHTML();
        return;
      }
      if (btn.getAttribute('data-act') === 'create-baemin') submitBaeminOrder();
    });

    /* 배민 주문판 시트 */
    el.baeminBody.addEventListener('input', function (e) {
      if (e.target && (e.target.id === 'bm-qty' || e.target.id === 'bm-price')) refreshBaeminLive();
    });
    el.baeminBody.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-act],[data-bm-member],[data-bmwhen]');
      if (!btn) return;
      if (btn.hasAttribute('data-bm-member')) {
        readBaeminInputs();
        baeminItemForm.memberId = btn.getAttribute('data-bm-member');
        el.baeminBody.innerHTML = baeminSheetHTML();
        return;
      }
      if (btn.hasAttribute('data-bmwhen')) { setBaeminWhen(btn.getAttribute('data-bmwhen')); return; }
      const act = btn.getAttribute('data-act');
      if (act === 'bm-add') submitBaeminItem();
      else if (act === 'bm-edit') loadBaeminItemForEdit(btn.getAttribute('data-id'));
      else if (act === 'bm-cancel-edit') {
        baeminItemForm = { orderId: baeminOpenId, itemId: null, memberId: baeminItemForm.memberId, menu: '', option: '', qty: 1, price: 0 };
        renderBaeminSheet();
      } else if (act === 'bm-del') {
        if (!armButton(btn, '삭제?')) return;
        const r = FT.removeBaeminItem(baeminOpenId, btn.getAttribute('data-id'));
        toast(r.ok ? '메뉴를 뺐어요' : r.error);
        renderAppbar();
        if (r.ok) renderBaeminSheet();
      } else if (act === 'bm-focus') {
        const menuEl = $('#bm-menu');
        if (menuEl) {
          menuEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          menuEl.focus({ preventScroll: true });
        }
        const titleEl = $('#bm-form-title');
        if (titleEl) titleEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (act === 'baemin-info-edit') {
        const orderId = btn.getAttribute('data-id') || baeminOpenId;
        closeSheets();
        setTimeout(function () { openBaeminNewSheet({ id: orderId }); }, 240);
      } else if (act === 'baemin-del') {
        if (!armButton(btn, '정말 삭제?')) return;
        const orderId = btn.getAttribute('data-id') || baeminOpenId;
        const r = FT.deleteBaeminOrder(orderId);
        toast(r.ok ? '주문판을 삭제했어요' : r.error);
        if (r.ok) {
          closeSheets();
          renderAppbar();
          if (currentTab === 'shop') renderView();
          if (currentRoomId) renderMessages(false);
        }
      } else if (act === 'close-baemin') closeBaemin();
      else if (act === 'copy-baemin') copyBaeminOrder();
      else if (act === 'open-baemin-app') { e.preventDefault(); openBaeminApp(btn.getAttribute('data-fallback')); }
      else if (act === 'go-pay') {
        closeSheets();
        currentTab = 'pay';
        renderAppbar(); renderView(); updateTabbar();
      }
    });

    /* 설정 */
    el.settingsBody.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const act = btn.getAttribute('data-act');
      if (act === 'save-profile') saveProfileFromSettings();
      else if (act === 'mem-add') {
        newMemberEditor('add', null);
        el.settingsBody.innerHTML = settingsHTML();
        focusMemberName();
      } else if (act === 'mem-edit') {
        const target = memberById(btn.getAttribute('data-id'));
        if (!target) { toast('구성원을 찾을 수 없어요'); return; }
        newMemberEditor('edit', target);
        el.settingsBody.innerHTML = settingsHTML();
        focusMemberName();
      } else if (act === 'mem-cancel') {
        memberEditor = null;
        memberDeleteId = null;
        el.settingsBody.innerHTML = settingsHTML();
      } else if (act === 'mem-role') {
        if (!memberEditor) return;
        readMemberInputs();
        const role = btn.getAttribute('data-role');
        if (role === '__custom') {
          memberEditor.custom = true;
          if (!memberEditor.customRole) memberEditor.customRole = memberEditor.role;
        } else {
          memberEditor.custom = false;
          memberEditor.role = role;
        }
        el.settingsBody.innerHTML = settingsHTML();
        const customEl = $('#mem-role-custom');
        if (customEl) customEl.focus();
      } else if (act === 'mem-save') saveMemberFromSettings();
      else if (act === 'mem-del') {
        memberEditor = null;
        memberDeleteId = btn.getAttribute('data-id');
        el.settingsBody.innerHTML = settingsHTML();
      } else if (act === 'mem-del-cancel') {
        memberDeleteId = null;
        el.settingsBody.innerHTML = settingsHTML();
      } else if (act === 'mem-del-ok') removeMemberFromSettings(btn.getAttribute('data-id'));
      else if (act === 'edit-code') {
        const editor = $('#code-editor');
        editor.hidden = false;
        $('#set-code-input').focus();
      } else if (act === 'cancel-code') {
        $('#code-editor').hidden = true;
      } else if (act === 'save-code') saveCodeFromSettings();
      else if (act === 'copy-code') copyText(FT.state.inviteCode);
      else if (act === 'share-invite') shareInvite();
      else if (act === 'open-account') { closeSheets(); setTimeout(openAccountSheet, 260); }
      else if (act === 'toggle-push') {
        togglePush();
      } else if (act === 'test-push') {
        sendTestNotification();
      } else if (act === 'sound') {
        const id = btn.getAttribute('data-sound');
        setSoundSetting(id);
        markSoundChips(id);
        const nowEl = $('.sound-now', el.settingsBody);
        if (nowEl) nowEl.textContent = '지금: ' + soundLabel(id);
        if (id === 'off') {
          toast('앱 내 알림 소리를 꺼어요 · 진동만 울려요');
        } else {
          playSound(id);
          toast(soundLabel(id) + ' 소리로 바꿨어요');
        }
      } else if (act === 'preview-sound') {
        const id = soundSetting();
        if (id === 'off') { toast('지금은 소리 끔이에요. 소리를 고른 뒤 미리듣기를 눌러 주세요.'); return; }
        playSound(id);
        toast(soundLabel(id) + ' 미리듣기');
      } else if (act === 'open-guide') {
        openGuide();
      } else if (act === 'toggle-auto') {
        FT.setAutoReply(!FT.state.settings.autoReply);
        el.settingsBody.innerHTML = settingsHTML();
        toast(FT.state.settings.autoReply ? '가족 자동 응답을 켰어요' : '가족 자동 응답을 껐어요');
      } else if (act === 'logout') {
        if (window.confirm('이 기기에서 가족톡을 나갈까요? 다시 들어오려면 초대코드가 필요해요.')) {
          try { localStorage.removeItem(LAST_VIEW_KEY); } catch (e) {}
          lastSavedViewKey = '';
          FT.logout();
          window.location.reload();
        }
      }
    });
    /* 설정 — 구성원 편집 중 입력값 유지 */
    el.settingsBody.addEventListener('input', function (e) {
      if (!memberEditor || !e.target) return;
      if (e.target.id === 'mem-name') memberEditor.name = e.target.value;
      else if (e.target.id === 'mem-role-custom') memberEditor.customRole = e.target.value;
      else if (e.target.id === 'mem-status') memberEditor.status = e.target.value;
    });
    el.settingsBody.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || !memberEditor) return;
      if (e.target && e.target.id === 'mem-name') { e.preventDefault(); saveMemberFromSettings(); }
    });
    el.infoBody.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const act = btn.getAttribute('data-act');
      if (act === 'open-photo') { closeSheets(); setTimeout(function () { openLightbox(btn.getAttribute('data-id')); }, 240); return; }
      if (act === 'rename-room') {
        const input = $('#room-name');
        const res = FT.renameRoom(currentRoomId, input ? input.value : '');
        if (!res.ok) { toast(res.error); return; }
        renderChatHeader();
        renderView();
        toast('방 이름을 바꿨어요');
        closeSheets();
        return;
      }
      if (act === 'select-multi') {
        closeSheets();
        setTimeout(function () { enterSelectMode(); }, 240);
        return;
      }
      if (act === 'invite-member') {
        const res = FT.addRoomMembers(currentRoomId, [btn.getAttribute('data-id')]);
        if (!res || !res.ok) { toast((res && res.error) || '초대하지 못했어요'); return; }
        const who = memberById(res.added[0]);
        renderChatHeader();
        openInfo();
        renderMessages(false);
        toast((who ? who.name : '가족') + ' 님을 초대했어요' + (res.becameGroup ? ' · 단톡방이 되었어요' : ''));
        if (res.becameGroup) renderView();
        return;
      }
      if (act === 'leave-room') {
        const infoRoom = FT.getRoom(currentRoomId);
        if (!armButton(btn, '정말 나갈까요?')) return;
        const res = FT.leaveRoom(currentRoomId);
        if (!res.ok) { toast(res.error); return; }
        closeSheets();
        closeRoom();
        toast(infoRoom && infoRoom.type === 'direct' ? '내 목록에서 이 대화를 뺐어요' : '방에서 나왔어요');
        return;
      }
      if (act === 'delete-room') {
        if (!armButton(btn, '정말 방을 지울까요?')) return;
        const res = FT.deleteRoom(currentRoomId);
        if (!res.ok) { toast(res.error); return; }
        closeSheets();
        closeRoom();
        toast('채팅방을 삭제했어요');
      }
    });

    /* 새 톡방 만들기 시트 */
    el.newRoomBody.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const act = btn.getAttribute('data-act');
      if (act === 'pick-member') {
        const id = btn.getAttribute('data-id');
        const at = newRoomPick.indexOf(id);
        if (at >= 0) newRoomPick.splice(at, 1);
        else newRoomPick.push(id);
        renderNewRoomSheet();
        return;
      }
      if (act === 'create-room') { createRoomFromSheet(); return; }
      if (act === 'restore-family-room') { restoreFamilyRoomFromUI(); return; }
      if (act === 'copy-code') { copyText(FT.state.inviteCode); return; }
      if (act === 'share-invite') { shareInvite(); return; }
    });

    /* 사용 설명서 — 안드로이드 / 아이폰 탭 전환 */
    el.guideBody.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-guide]');
      if (!btn) return;
      const tab = btn.getAttribute('data-guide');
      if (tab === guideTab) return;
      guideTab = tab;
      renderGuide();
    });

    /* 공유받은 내용 — 방을 고르면 그 방으로 바로 전송 */
    el.shareBody.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-share-room]');
      if (btn) sendShareToRoom(btn.getAttribute('data-share-room'));
    });

    /* 라이트박스 */
    el.lightboxClose.addEventListener('click', closeLightbox);
    el.lightbox.addEventListener('click', function (e) {
      if (e.target === el.lightbox) closeLightbox();
    });
    if (el.lightboxEdit) el.lightboxEdit.addEventListener('click', function () {
      const id = lightboxMsgId;
      if (!id) return;
      closeLightbox();
      setTimeout(function () { openEditMessageSheet(id); }, 60);
    });
    if (el.lightboxDel) el.lightboxDel.addEventListener('click', function () {
      const id = lightboxMsgId;
      if (!id) return;
      if (!armButton(el.lightboxDel, '정말 삭제?')) return;
      FT.deleteMessage(id);
      closeLightbox();
      toast('사진을 삭제했어요');
      if (currentRoomId) renderMessages(false);
      if (currentTab === 'album') renderView();
    });

    /* 키보드 */
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (!el.lightbox.hidden) { closeLightbox(); return; }
      if (openSheetEl) { closeSheets(); return; }
      if (currentRoomId) closeRoom();
    });

    /* 상태 저장 실패 */
    window.addEventListener('ft:storage-full', function () {
      toast('저장 공간이 가득 찼어요. 사진을 줄여 다시 시도해 주세요.');
    });

    /* 앱으로 돌아오면 안 읽은 톡 숫자 배지를 실제 개수로 맞춘다 */
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') scheduleBadgeSync();
    });
    window.addEventListener('focus', function () {
      scheduleBadgeSync();
    });
  }

  function clearPress() {
    clearTimeout(pressTimer);
    pressStart = null;
    $$('.msg--pressing', el.messages).forEach(function (n) { n.classList.remove('msg--pressing'); });
  }

  /* ---------------- 상태 구독 ---------------- */
  function onStateChange() {
    if (!FT.myId()) { showLogin(); return; }
    if (el.login.hidden === false) enterApp();
    renderAppbar();
    renderView();
    updateTabbar();
    scheduleBadgeSync();
    maybePlayMessageSound();
    if (currentRoomId) {
      renderChatHeader();
      renderPinnedBanner();
      renderCartBanner();
      renderMessages(false);
      scheduleRead();
    }
    if (openSheetEl === el.settingsSheet) {
      // 설정 시트는 사용자가 입력 중일 수 있어 자동 갱신하지 않는다.
    }
    if (openSheetEl === el.baeminSheet && baeminOpenId) {
      // 다른 가족이 메뉴를 담았을 때 — 입력 중이 아니면 합계를 새로 계산한다
      const active = document.activeElement;
      const typing = active && el.baeminBody.contains(active) && /^bm-/.test(active.id || '');
      if (!typing) renderBaeminSheet();
    }
  }

  function scheduleRead() {
    clearTimeout(readTimer);
    readTimer = setTimeout(function () {
      if (currentRoomId) {
        FT.markRead(currentRoomId);
        scheduleBadgeSync(currentRoomId);
      }
    }, 450);
  }

  function onTyping(evt) {
    if (evt.on) typingState = { roomId: evt.roomId, memberId: evt.memberId };
    else if (typingState && typingState.roomId === evt.roomId && typingState.memberId === evt.memberId) typingState = null;
    if (evt.roomId === currentRoomId) renderMessages(false);
  }

  /* ---------------- 시작 ---------------- */
  function cacheElements() {
    el.login = $('#login');
    el.loginCard = $('.login__card');
    el.loginForm = $('#login-form');
    el.codeInput = $('#code-input');
    el.loginCode = $('#code-input');
    el.nameInput = $('#name-input');
    el.roleCustom = $('#role-custom');
    el.loginError = $('#login-error');
    el.main = $('#main');
    el.appHeader = $('#app-header');
    el.view = $('#view');
    el.tabbar = $('#tabbar');
    el.chat = $('#chat');
    el.chatBack = $('#chat-back');
    el.chatMenu = $('#chat-menu');
    el.messages = $('#messages');
    el.pinBanner = $('#pin-banner');
    el.pinText = $('#pin-text');
    el.pinClose = $('#pin-close');
    el.cartBanner = $('#cart-banner');
    el.cartBannerText = $('#cart-banner-text');
    el.cartBannerItems = $('#cart-banner-items');
    el.replyBar = $('#reply-bar');
    el.replyCancel = $('#reply-cancel');
    el.stickerPanel = $('#sticker-panel');
    el.btnSticker = $('#btn-sticker');
    el.btnPlus = $('#btn-plus');
    el.photoInput = $('#photo-input');
    el.fileInput = $('#file-input');
    el.attachSheet = $('#attach-sheet');
    el.attachList = $('#attach-list');
    el.allowanceSheet = $('#allowance-sheet');
    el.allowanceBody = $('#allowance-body');
    el.missionSheet = $('#mission-sheet');
    el.missionBody = $('#mission-body');
    el.splitSheet = $('#split-sheet');
    el.splitBody = $('#split-body');
    el.accountSheet = $('#account-sheet');
    el.accountBody = $('#account-body');
    el.linkSheet = $('#link-sheet');
    el.linkBody = $('#link-body');
    el.scheduleSheet = $('#schedule-sheet');
    el.scheduleBody = $('#schedule-body');
    el.shopItemSheet = $('#shop-item-sheet');
    el.shopItemBody = $('#shop-item-body');
    el.baeminNewSheet = $('#baemin-new-sheet');
    el.baeminNewBody = $('#baemin-new-body');
    el.baeminSheet = $('#baemin-sheet');
    el.baeminBody = $('#baemin-body');
    el.eatsPhotoInput = $('#eats-photo-input');
    el.travelSheet = $('#travel-sheet');
    el.travelBody = $('#travel-body');
    el.composer = $('#composer');
    el.msgInput = $('#msg-input');
    el.btnSend = $('#btn-send');
    el.scrim = $('#scrim');
    el.actionSheet = $('#action-sheet');
    el.actionList = $('#action-list');
    el.actionPreview = $('#action-preview');
    el.settingsSheet = $('#settings-sheet');
    el.settingsBody = $('#settings-body');
    el.guideSheet = $('#guide-sheet');
    el.guideBody = $('#guide-body');
    el.shareSheet = $('#share-sheet');
    el.shareBody = $('#share-body');
    el.infoSheet = $('#info-sheet');
    el.infoBody = $('#info-body');
    el.newRoomSheet = $('#new-room-sheet');
    el.newRoomBody = $('#new-room-body');
    el.lightbox = $('#lightbox');
    el.lightboxClose = $('#lightbox-close');
    el.lightboxCaption = $('#lightbox-caption');
    el.lightboxEdit = $('#lightbox-edit');
    el.lightboxDel = $('#lightbox-del');
    el.selectBar = $('#select-bar');
    el.editSheet = $('#edit-sheet');
    el.editBody = $('#edit-body');
    el.payedSheet = $('#pay-edit-sheet');
    el.payedBody = $('#pay-edit-body');
    el.toast = $('#toast');
  }

  async function boot() {
    cacheElements();
    renderRoleChips();
    bindEvents();
    setupViewport();
    renderStickerGrid();
    updateSendState();

    // 이 기기에서 마지막으로 입장한 가족이 있으면, 가족방을 읽어 오는 동안
    // 초대코드 입력창이 번쩍이지 않도록 안내 화면을 띄워 둔다 (index.html 인라인 스크립트가 ft-auto를 먼저 붙임).
    const autoLogin = typeof FT.hasSavedSession === 'function' && FT.hasSavedSession();
    if (autoLogin) document.documentElement.classList.add('ft-auto');
    const bootText = $('#boot-text');
    if (autoLogin && bootText) bootText.textContent = '가족방으로 들어가는 중이에요…';

    // 가족방(Firestore)을 읽기 전에 입장하면 로컬 데이터가 가족방을 덮어쓸 수 있으니,
    // 연결이 준비될 때까지 입장 버튼을 잠시 막아 둔다.
    const joinBtn = $('#join-btn');
    if (joinBtn) joinBtn.disabled = true;
    if (isFirebaseMode()) {
      const bootHint = $('#login-hint');
      if (bootHint) bootHint.textContent = '가족방에 연결하는 중이에요…';
    }

    try {
      await FT.init();
    } catch (err) {
      console.warn('[가족톡] 초기화 오류', err);
    } finally {
      if (joinBtn) joinBtn.disabled = false;
    }

    // 가족방을 읽어 온 뒤 저장된 입장 정보로 자동 입장한다.
    // (이미 세션이 있어도 한 번 거쳐서 옛 sessionStorage 세션을 localStorage로 옮기고
    //  멤버 id가 바뀌었으면 새 id로 맞춘다. '나가기'를 누른 적이 있으면 저장값이 없다)
    const alreadyIn = !!FT.myId();
    if (typeof FT.restoreSession === 'function') {
      try {
        FT.restoreSession();
      } catch (err) {
        console.warn('[가족톡] 자동 입장 실패', err);
      }
    }
    if (!alreadyIn && FT.myId()) {
      const who = FT.me();
      if (who) toast(who.role + ' ' + who.name + '님, 어서 오세요!');
    }

    const hint = $('#login-hint');
    if (hint) {
      if (isFirebaseMode()) {
        // 실제 가족방에서는 초대코드를 화면에 노출하지 않는다.
        hint.textContent = '가족에게 받은 초대코드를 입력하세요 · 등록된 이름이면 그 프로필로 입장해요';
      } else if (FT.state) {
        hint.innerHTML = '체험용 초대코드 <b>' + esc(FT.state.inviteCode) + '</b> · 등록된 이름이면 그 프로필로 입장해요';
      }
    }

    document.documentElement.classList.remove('ft-auto');
    if (FT.myId()) enterApp(); else showLogin();
    scheduleBadgeSync();

    unsubState = FT.subscribe(function (state, meta) {
      if (meta && meta.joined) return;
      onStateChange();
    });
    FT.onTyping(onTyping);

    // 알림을 눌러 앱이 열리면 해당 대화방을 바로 연다
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', function (e) {
        const d = (e && e.data) || {};
        if (d.type !== 'ft-open' && d.type !== 'ft-push') return;
        // 알림이 지정한 방이 우선 — 저장된 마지막 화면 복원은 취소
        clearTimeout(restoreRoomTimer);
        restoreRoomTimer = null;
        try {
          const u = new URL(d.url || './', window.location.href);
          const roomId = u.searchParams.get('room') || d.roomId;
          if (roomId && FT.getRoom(roomId)) openRoom(roomId);
        } catch (err) {}
      });
    }

    if ('serviceWorker' in navigator && /^https?:$/.test(window.location.protocol)) {
      const registerSW = function () {
        navigator.serviceWorker.register('sw.js').catch(function () { /* 오프라인 캐시는 있으면 좋은 정도 */ });
      };
      // firebase 모드에서는 초기 동기화가 길어 load 이벤트를 놓칠 수 있으니 상태를 보고 등록한다
      if (document.readyState === 'complete') registerSW();
      else window.addEventListener('load', registerSW);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
