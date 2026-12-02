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
  const SHARE_URL = 'https://fs201fs-png.github.io/family-talk/';
  const SHARE_TITLE = '우리 가족톡 초대';

  const el = {};
  let currentTab = 'family';
  let currentRoomId = null;
  let replyTargetId = null;
  let actionTargetId = null;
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
  let baeminNewForm = { title: '', store: '', note: '', roomId: null };
  let baeminItemForm = { orderId: null, itemId: null, memberId: null, menu: '', option: '', qty: 1, price: 0 };
  let baeminOpenId = null;
  let travelCat = 'all';
  let travelQuery = '';
  let travelPrevTab = 'family';
  let travelOpenId = null;
  let travelForm = { roomId: null, date: '' };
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
    enterApp();
    toast(result.member.role + ' ' + result.member.name + '님, 어서 오세요!');
  }

  function enterApp() {
    el.login.hidden = true;
    el.main.hidden = false;
    currentTab = 'family';
    renderAll();
    // PWA 바로가기(?room=...)로 들어온 경우 해당 대화방을 바로 연다
    try {
      const roomId = new URLSearchParams(window.location.search).get('room');
      if (roomId && FT.getRoom(roomId)) setTimeout(function () { openRoom(roomId); }, 120);
    } catch (e) {}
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
    let title = '가족', sub = FT.state.familyName + ' · ' + count + '명';
    if (currentTab === 'chats') { title = '채팅'; sub = '가족과 나누는 대화'; }
    if (currentTab === 'pay') { title = '페이'; sub = '가족 용돈 · 정산 기록'; }
    if (currentTab === 'calendar') {
      const up = FT.upcomingEvents(FT.ymd(new Date()), 99).length;
      title = '캘린더'; sub = '다가오는 가족 일정 ' + up + '개';
    }
    if (currentTab === 'album') { title = '앨범'; sub = '사진 ' + photoCount + '장 · 링크·파일 ' + shareCount + '개'; }
    if (currentTab === 'shop') {
      title = '쿠팡·배민';
      sub = '담김 ' + shopCount.cart + ' · 주문 중 ' + shopCount.ordered + ' · 배민 주문판 ' + openOrders + '개';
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
      '<button class="shopbtn" type="button" data-act="open-shop" aria-label="쿠팡·배민 바로가기" ' +
        'title="담긴 품목 ' + shopCount.cart + ' · 진행 중 주문 ' + shopCount.ordered + '">' +
        '<span class="shopbtn__emoji" aria-hidden="true">🛒</span>' +
        '<span class="shopbtn__label">쿠팡·배민</span>' +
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
  }

  function familyHTML() {
    const me = FT.me();
    if (!me) return '';
    const others = FT.state.members.filter(function (m) { return m.id !== me.id; });
    const rows = others.map(function (m) {
      return '<li class="member">' + avatarHTML(m) +
        '<div class="member__body"><div class="member__top"><span class="member__name">' + esc(m.name) + '</span>' +
        '<span class="role-badge">' + esc(m.role) + '</span></div>' +
        '<button class="member__status" data-act="view-status" data-id="' + m.id + '" style="text-align:left;border:0;background:none;padding:0;cursor:pointer">' + esc(m.status || '상태메시지 없음') + '</button></div>' +
        '<button class="chat-open" type="button" data-act="open-direct" data-id="' + m.id + '">' +
        ICON.chat + '1:1 대화</button></li>';
    }).join('');

    return '<div class="family-view">' +
      '<section class="me-card">' + avatarHTML(me, 'avatar--lg') +
        '<div class="me-card__info"><div class="me-card__name">' + esc(me.name) +
          '<span class="role-badge">' + esc(me.role) + '</span><span class="role-badge role-badge--me">나</span></div>' +
          '<p class="me-card__status">' + esc(me.status || '상태메시지를 남겨보세요') + '</p></div>' +
      '</section>' +
      '<h3 class="section-title">우리 가족 <span>' + FT.state.members.length + '명</span></h3>' +
      '<ul class="member-list">' + rows + '</ul>' +
      '<section class="invite-card">' +
        '<div class="invite-card__head">' + ICON.key + ' 가족 초대코드</div>' +
        '<div class="invite-card__code"><b>' + esc(FT.state.inviteCode) + '</b>' +
          '<div class="invite-card__actions">' +
            '<button class="btn btn--ghost btn--sm" type="button" data-act="copy-code">복사</button>' +
            '<button class="btn btn--share btn--sm" type="button" data-act="share-invite">' + ICON.share + '공유</button>' +
          '</div></div>' +
        '<p class="invite-card__help">이 코드를 아는 우리 가족만 들어올 수 있어요. 설정에서 언제든 바꿀 수 있습니다.</p>' +
      '</section>' +
      '</div>';
  }

  function chatsHTML() {
    const id = FT.myId();
    const rooms = FT.state.rooms.filter(function (r) { return r.memberIds.includes(id); });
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

    return '<div class="chats-view"><ul class="chat-list">' + rows + '</ul></div>';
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
    if (kind === 'link') {
      const l = m.link || {};
      return '<li><a class="share-row" href="' + esc(l.url || '#') + '" target="_blank" rel="noopener noreferrer">' +
        '<span class="share-row__badge is-' + esc(l.platform || 'web') + '">' + esc(l.label || '웹 링크') + '</span>' +
        '<span class="share-row__body"><b>' + esc(m.text || l.domain || '공유한 링크') + '</b>' +
        '<em>' + esc(l.domain || '') + ' · ' + esc(who) + ' · ' + esc(when) + '</em></span>' +
        '<span class="share-row__ico">' + ICON.link + '</span></a></li>';
    }
    const f = m.file || {};
    const ext = ((f.name || '').split('.').pop() || 'FILE').toUpperCase().slice(0, 5);
    const inner = '<span class="share-row__badge is-file">' + esc(ext) + '</span>' +
      '<span class="share-row__body"><b>' + esc(f.name || '파일') + '</b>' +
      '<em>' + esc(FT.fmtBytes(f.size)) + ' · ' + esc(who) + ' · ' + esc(when) + '</em></span>' +
      '<span class="share-row__ico">' + ICON.download + '</span>';
    if (!m.fileData) {
      if (f.chunked) {
        return '<li><button type="button" class="share-row" data-file-id="' + esc(m.id) + '" data-file-name="' +
          esc(f.name || 'family-file') + '" data-file-size="' + (Number(f.size) || 0) + '">' + inner + '</button></li>';
      }
      return '<li><div class="share-row is-void">' + inner + '</div></li>';
    }
    return '<li><a class="share-row" href="' + esc(m.fileData) + '" download="' + esc(f.name || 'family-file') + '">' + inner + '</a></li>';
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
    return '<li class="pay-item"><span class="pay-item__ico">' + emoji + '</span>' +
      '<div class="pay-item__body"><b>' + esc(title) + '</b><p>' +
        esc(e.memo || '') + (detail ? ' · ' + esc(detail) : '') + ' · ' + esc(when) + '</p></div>' +
      amountHTML + '</li>';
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
      return '<li class="mission-row' + (m.status === 'done' ? ' is-done' : '') + '">' +
        '<div class="mission-row__body"><b>' + esc(m.title) + '</b>' +
        '<p>' + esc(who ? who.name : '가족') + ' · ' + FT.fmtWon(m.reward) + '원' +
          (by ? ' · ' + esc(by.name) + ' 등록' : '') + '</p></div>' +
        (m.status === 'done'
          ? '<span class="mission-row__done">지급 완료 ✓</span>'
          : '<button class="btn btn--primary btn--sm" type="button" data-act="done-mission" data-id="' + m.id + '">완료 → 지급</button>') +
        '</li>';
    };
    const picks = FT.state.members.filter(function (m) { return m.id !== me; }).map(function (m) {
      return '<button class="pay-chip pay-chip--person' + (missionForm.assigneeId === m.id ? ' is-active' : '') + '" type="button" ' +
        'data-pick="assignee" data-id="' + m.id + '">' + avatarHTML(m, 'avatar--xs') + '<span>' + esc(m.name) + '</span></button>';
    }).join('');

    return '<div class="pay-form__group">' +
        '<p class="pay-form__label">진행 중인 미션 <span>' + open.length + '개</span></p>' +
        (open.length ? '<ul class="mission-list">' + open.map(row).join('') + '</ul>'
          : '<p class="pay-form__note">진행 중인 미션이 없어요. 아래에서 등록해 보세요.</p>') +
      '</div>' +
      '<div class="pay-form__group">' +
        '<p class="pay-form__label">새 미션 등록</p>' +
        '<input id="mission-title" class="pay-input" type="text" maxlength="30" value="' + esc(missionForm.title) + '" ' +
          'placeholder="예: 설거지 / 분리수거 / 숙제 완료" aria-label="미션 이름">' +
        '<div class="pay-chips" style="margin-top:8px">' + [1000, 2000, 3000, 5000].map(function (v) {
          return '<button class="pay-chip' + (missionForm.reward === v ? ' is-active' : '') + '" type="button" data-reward="' + v + '">' + FT.fmtWon(v) + '원</button>';
        }).join('') + '</div>' +
        '<input id="mission-reward" class="pay-input" type="number" min="100" step="100" inputmode="numeric" ' +
          'value="' + (missionForm.reward || '') + '" placeholder="보상 금액 (원)" aria-label="미션 보상">' +
        '<p class="pay-form__label" style="margin-top:12px">담당 가족</p><div class="pay-chips">' + picks + '</div>' +
        '<button class="btn btn--primary pay-submit" type="button" data-act="add-mission">미션 등록</button>' +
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
    const res = FT.addMission({
      title: missionForm.title,
      reward: missionForm.reward,
      assigneeId: missionForm.assigneeId || (FT.state.members.find(function (m) { return m.id !== FT.myId(); }) || {}).id
    });
    if (!res.ok) { toast(res.error); return; }
    missionForm = { assigneeId: null, reward: 0, title: '' };
    el.missionBody.innerHTML = missionSheetHTML();
    toast('미션을 등록했어요. 완료하면 바로 지급돼요');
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
    if (openSheetEl === el.settingsSheet) el.settingsBody.innerHTML = settingsHTML();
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
        '<span class="action-emoji">🛵</span>배민 공동 주문 열기</button>' +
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
    scheduleForm = {
      title: o.title || '',
      date: o.date || calSelected || FT_ymd(new Date()),
      time: o.time || '',
      place: o.place || '',
      memo: o.memo || '',
      sourceMessageId: o.sourceMessageId || null,
      roomId: o.roomId || currentRoomId || null
    };
    el.scheduleBody.innerHTML = scheduleSheetHTML();
    openSheet(el.scheduleSheet);
  }

  function scheduleSheetHTML() {
    const f = scheduleForm;
    return '<p class="pay-form__note" style="margin-top:0">제목·날짜·시간을 다듬어 가족 캘린더에 등록해요. 등록하면 다 같이 볼 수 있어요.</p>' +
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
      '<button class="btn btn--primary pay-submit" type="button" data-act="save-schedule">📅 캘린더에 등록</button>';
  }

  function submitSchedule() {
    const titleEl = $('#sched-title');
    const dateEl = $('#sched-date');
    const timeEl = $('#sched-time');
    const placeEl = $('#sched-place');
    const res = FT.addCalendarEvent({
      title: titleEl ? titleEl.value : scheduleForm.title,
      date: dateEl ? dateEl.value : scheduleForm.date,
      time: timeEl ? timeEl.value : scheduleForm.time,
      place: placeEl ? placeEl.value : scheduleForm.place,
      sourceMessageId: scheduleForm.sourceMessageId,
      roomId: scheduleForm.roomId
    });
    if (!res.ok) { toast(res.error); return; }
    const saved = res.event;
    closeSheets();
    toast('가족 캘린더에 등록했어요 · ' + saved.date.slice(5).replace('-', '/') + (saved.time ? ' ' + saved.time : ''));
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
    if (currentTab !== 'shop') shopPrevTab = currentTab;
    currentTab = 'shop';
    renderAppbar();
    renderView();
    updateTabbar();
  }

  function shopHTML() {
    const c = FT.shoppingCounts();
    const openOrders = FT.baeminList().filter(function (o) { return o.status === 'open'; }).length;
    const seg = '<div class="shop-seg" role="tablist" aria-label="쿠팡·배민">' +
      '<button class="shop-seg__btn' + (shopSection === 'coupang' ? ' is-active' : '') + '" type="button" ' +
        'data-act="shop-section" data-id="coupang" role="tab" aria-selected="' + (shopSection === 'coupang') + '">' +
        '🛒 쿠팡 장바구니 <b>' + (c.cart + c.ordered) + '</b></button>' +
      '<button class="shop-seg__btn' + (shopSection === 'baemin' ? ' is-active' : '') + '" type="button" ' +
        'data-act="shop-section" data-id="baemin" role="tab" aria-selected="' + (shopSection === 'baemin') + '">' +
        '🛵 배민 주문판 <b>' + openOrders + '</b></button>' +
      '</div>';
    return '<div class="shop-view">' + seg +
      (shopSection === 'baemin' ? baeminSectionHTML() : coupangSectionHTML()) + '</div>';
  }

  /* ---------------- 쿠팡 공용 장바구니 ---------------- */
  function coupangSectionHTML() {
    const c = FT.shoppingCounts();
    const cart = FT.shoppingByStatus('in_cart');
    const ordered = FT.shoppingByStatus('ordered');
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

  function shopItemHTML(item) {
    const who = memberById(item.requesterId);
    const orderer = memberById(item.ordererId);
    const lineTotal = FT.shoppingLineTotal(item);
    const statusLabel = item.status === 'arrived' ? '도착완료' : item.status === 'ordered' ? '주문완료' : '담김';
    const ship = item.shipping === 'normal'
      ? '<span class="shop-ship is-normal">📦 일반배송</span>'
      : '<span class="shop-ship is-rocket">🚀 로켓배송</span>';
    const priceText = item.price > 0
      ? FT.fmtWon(item.price) + '원' + (item.qty > 1 ? ' × ' + item.qty + ' = ' + FT.fmtWon(lineTotal) + '원' : '')
      : '금액 미정';
    const noteBits = [];
    if (orderer) noteBits.push('주문자 ' + orderer.name);
    if (item.note) noteBits.push(item.note);
    return '<li class="shop-item is-' + esc(item.status) + '">' +
      '<div class="shop-item__top">' + ship +
        '<span class="shop-state is-' + esc(item.status) + '">' + statusLabel + '</span></div>' +
      '<b class="shop-item__name">' + esc(item.name) + '</b>' +
      '<p class="shop-item__meta">' + FT.fmtWon(item.price) + '원 × ' + item.qty + ' = <b>' + FT.fmtWon(lineTotal) + '원</b>' +
        (who ? ' · 요청 ' + esc(who.name) : '') + '</p>' +
      (noteBits.length ? '<p class="shop-item__note">🚚 ' + esc(noteBits.join(' · ')) + '</p>' : '') +
      '<div class="shop-item__acts">' +
        (item.url ? '<a class="shop-act" href="' + esc(item.url) + '" target="_blank" rel="noopener noreferrer">쿠팡 링크 ↗</a>' : '') +
        '<button class="shop-act" type="button" data-act="shop-edit" data-id="' + item.id + '">수정</button>' +
        (item.status === 'in_cart'
          ? '<button class="shop-act is-primary" type="button" data-act="shop-order" data-id="' + item.id + '">주문완료</button>'
          : item.status === 'ordered'
            ? '<button class="shop-act is-primary" type="button" data-act="shop-arrive" data-id="' + item.id + '">도착완료</button>'
            : '<span class="shop-act is-done">도착 완료 ✓</span>') +
        '<button class="shop-act" type="button" data-act="shop-split" data-id="' + item.id + '">💸 N빵</button>' +
        '<button class="shop-act is-del" type="button" data-act="shop-del" data-id="' + item.id + '" aria-label="품목 삭제">✕</button>' +
      '</div></li>';
  }

  function openShopItemSheet(opts) {
    const o = opts || {};
    const item = o.id ? FT.shoppingItem(o.id) : null;
    shopForm = item
      ? { id: item.id, name: item.name, qty: item.qty, price: item.price, shipping: item.shipping,
          url: item.url || '', note: item.note || '', messageId: item.messageId || null }
      : { id: null, name: o.name || '', qty: o.qty || 1, price: o.price || 0, shipping: o.shipping || 'rocket',
          url: o.url || '', note: '', messageId: o.messageId || null };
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
      '<div class="pay-form__group">' +
        '<p class="pay-form__label">품목명</p>' +
        '<input id="shop-name" class="pay-input" type="text" maxlength="40" value="' + esc(f.name) + '" ' +
          'placeholder="예: 곰표 밀가루 2kg" aria-label="품목명">' +
        '<div class="shop-row2">' +
          '<label class="shop-field"><span>수량</span>' +
            '<input id="shop-qty" class="pay-input" type="number" min="1" max="99" inputmode="numeric" value="' + (f.qty || 1) + '" aria-label="수량"></label>' +
          '<label class="shop-field"><span>예상 금액(개당)</span>' +
            '<input id="shop-price" class="pay-input" type="number" min="0" step="100" inputmode="numeric" value="' + (f.price || '') + '" placeholder="0" aria-label="예상 금액"></label>' +
        '</div>' +
        '<p class="pay-form__label">배송</p><div class="pay-chips">' + ships + '</div>' +
        '<p class="pay-form__label">쿠팡 링크 <span>선택</span></p>' +
        '<input id="shop-url" class="pay-input" type="url" inputmode="url" maxlength="300" value="' + esc(f.url) + '" ' +
          'placeholder="https://www.coupang.com/..." aria-label="쿠팡 링크">' +
        '<p class="pay-form__label">메모 <span>선택</span></p>' +
        '<input id="shop-note" class="pay-input" type="text" maxlength="60" value="' + esc(f.note) + '" ' +
          'placeholder="예: 목요일 도착 예정" aria-label="메모">' +
      '</div>' +
      '<p class="pay-form__sum">예상 합계 <b id="shop-total">' + FT.fmtWon(total) + '원</b></p>' +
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
  }

  function refreshShopTotal() {
    readShopInputs();
    const box = $('#shop-total');
    if (box) box.textContent = FT.fmtWon(shopForm.price * shopForm.qty) + '원';
  }

  function submitShopItem() {
    readShopInputs();
    const f = shopForm;
    const payload = { name: f.name, qty: f.qty, price: f.price, shipping: f.shipping, url: f.url, note: f.note };
    const res = f.id
      ? FT.updateShoppingItem(f.id, payload)
      : FT.addShoppingItem(Object.assign({ messageId: f.messageId }, payload));
    if (!res.ok) { toast(res.error); return; }
    closeSheets();
    toast(f.id ? '품목을 수정했어요' : '🛒 공용 장바구니에 담았어요');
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
  function baeminSectionHTML() {
    const list = FT.baeminList();
    const openOrders = list.filter(function (o) { return o.status === 'open'; });
    const closed = list.length - openOrders.length;
    return '<div class="shop-hero">' +
        '<div class="shop-hero__text"><b>🛵 배민 가족 공동 주문판</b>' +
          '<span>각자 메뉴를 담으면 합계가 바로 계산돼요</span></div>' +
        '<a class="shop-open is-baemin" href="https://www.baemin.com/" target="_blank" rel="noopener noreferrer">배민 열기 ↗</a>' +
      '</div>' +
      '<div class="shop-stats">' +
        '<span class="shop-stat is-cart">주문 중 <b>' + openOrders.length + '</b></span>' +
        '<span class="shop-stat is-arrived">마감 <b>' + closed + '</b></span>' +
        '<button class="btn btn--primary btn--sm shop-add" type="button" data-act="new-baemin">+ 새 주문판</button>' +
      '</div>' +
      (list.length
        ? '<ul class="bm-list">' + list.map(baeminRowHTML).join('') + '</ul>'
        : '<p class="shop-empty">아직 주문판이 없어요.<br>+ 새 주문판으로 오늘 저녁 메뉴를 모아 보세요.</p>');
  }

  function baeminRowHTML(order) {
    const totals = FT.baeminMemberTotals(order);
    const qty = FT.baeminItems(order).reduce(function (s, i) { return s + (Number(i.qty) || 0); }, 0);
    const creator = memberById(order.createdBy);
    return '<li class="bm-row is-' + esc(order.status) + '">' +
      '<div class="bm-row__head"><b>' + esc(order.title) + '</b>' +
        '<span class="bm-state is-' + esc(order.status) + '">' + (order.status === 'closed' ? '마감' : '주문 중') + '</span></div>' +
      (order.store ? '<p class="bm-row__store">🏪 ' + esc(order.store) + '</p>' : '') +
      (order.note ? '<p class="bm-row__note">⏰ ' + esc(order.note) + '</p>' : '') +
      '<div class="bm-row__sum"><b>' + FT.fmtWon(FT.baeminTotal(order)) + '원</b>' +
        '<span>' + totals.length + '명 · ' + qty + '개' + (creator ? ' · ' + esc(creator.name) + ' 열음' : '') + '</span></div>' +
      '<button class="btn btn--ghost btn--sm bm-row__open" type="button" data-act="open-baemin" data-id="' + order.id + '">' +
        (order.status === 'closed' ? '주문 내역 보기' : '주문판 열기') + '</button></li>';
  }

  function openBaeminNewSheet(opts) {
    const o = opts || {};
    const group = FT.state.rooms.find(function (r) { return r.type === 'group'; });
    baeminNewForm = {
      title: o.title || '', store: o.store || '', note: o.note || '',
      roomId: o.roomId || currentRoomId || (group ? group.id : null)
    };
    el.baeminNewBody.innerHTML = baeminNewSheetHTML();
    openSheet(el.baeminNewSheet);
  }

  function baeminNewSheetHTML() {
    const f = baeminNewForm;
    const me = FT.myId();
    const rooms = FT.state.rooms.filter(function (r) { return r.memberIds.includes(me); });
    const chips = rooms.map(function (r) {
      const mine = f.roomId === r.id;
      return '<button class="pay-chip' + (mine ? ' is-active' : '') + '" type="button" data-bmroom="' + r.id + '" ' +
        'aria-pressed="' + mine + '">' + (r.type === 'group' ? '👨‍👩‍👧‍👦 ' : '💬 ') + esc(FT.roomTitle(r)) + '</button>';
    }).join('');
    return '<p class="pay-form__note" style="margin-top:0">주문판을 열면 고른 채팅방에 카드가 올라가고, 가족이 각자 메뉴를 담을 수 있어요.</p>' +
      '<div class="pay-form__group">' +
        '<p class="pay-form__label">제목</p>' +
        '<input id="bm-new-title" class="pay-input" type="text" maxlength="30" value="' + esc(f.title) + '" ' +
          'placeholder="예: 오늘 저녁 치킨" aria-label="주문판 제목">' +
        '<p class="pay-form__label">가게명 <span>선택</span></p>' +
        '<input id="bm-new-store" class="pay-input" type="text" maxlength="30" value="' + esc(f.store) + '" ' +
          'placeholder="예: 땡초치킨 송도점" aria-label="가게명">' +
        '<p class="pay-form__label">마감 메모 <span>선택</span></p>' +
        '<input id="bm-new-note" class="pay-input" type="text" maxlength="40" value="' + esc(f.note) + '" ' +
          'placeholder="예: 오후 8시까지 담아 주세요" aria-label="마감 메모">' +
        '<p class="pay-form__label">올릴 채팅방</p><div class="pay-chips">' + chips + '</div>' +
      '</div>' +
      '<button class="btn btn--primary pay-submit" type="button" data-act="create-baemin">🛵 주문판 열기</button>';
  }

  function readBaeminNewInputs() {
    const t = $('#bm-new-title');
    if (t) baeminNewForm.title = t.value;
    const s = $('#bm-new-store');
    if (s) baeminNewForm.store = s.value;
    const n = $('#bm-new-note');
    if (n) baeminNewForm.note = n.value;
  }

  function submitBaeminOrder() {
    readBaeminNewInputs();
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
    openSheet(el.baeminSheet);
  }

  function renderBaeminSheet() {
    el.baeminBody.innerHTML = baeminSheetHTML();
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
      return '<div class="bm-group">' +
        '<div class="bm-group__head">' + avatarHTML(m, 'avatar--xs') +
          '<b>' + esc(m ? m.name : '가족') + '</b><span>' + FT.fmtWon(mt.amount) + '원</span></div>' +
        '<ul class="bm-items">' + mine.map(function (i) {
          return '<li><div class="bm-item__body"><b>' + esc(i.menu) + '</b>' +
            (i.option ? '<em>' + esc(i.option) + '</em>' : '') +
            '<span>' + i.qty + '개 · ' + FT.fmtWon(i.price * i.qty) + '원</span></div>' +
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
        return '<tr><td>' + esc(i.menu) + '</td><td>' + i.qty + '</td><td>' + FT.fmtWon(i.price * i.qty) + '</td></tr>';
      }).join('') : '<tr><td colspan="3" class="bm-table__empty">아직 담긴 메뉴가 없어요</td></tr>') +
      '</tbody><tfoot><tr><td>총합계</td><td>' + qty + '개</td><td><b>' + FT.fmtWon(total) + '원</b></td></tr></tfoot></table>';

    const shareN = totals.length >= 2 ? totals.length : FT.state.members.length;
    const per = shareN ? Math.round(total / shareN) : 0;

    return '<div class="bm-sheet">' +
      '<div class="bm-head">' +
        '<div><p>' + (order.store ? '🏪 ' + esc(order.store) + ' · ' : '') +
          (creator ? esc(creator.name) + ' 열음' : '가족 주문') + '</p></div>' +
        '<span class="bm-state is-' + esc(order.status) + '">' + (closed ? '마감' : '주문 중') + '</span>' +
      '</div>' +
      (order.note ? '<p class="bm-note">⏰ ' + esc(order.note) + '</p>' : '') +

      '<div class="bm-total"><span>총합계</span><b>' + FT.fmtWon(total) + '<em>원</em></b>' +
        '<span class="bm-total__sub">' + totals.length + '명 · ' + qty + '개 · 1인당 약 ' + FT.fmtWon(per) + '원</span></div>' +

      (groups ? '<div class="bm-groups">' + groups + '</div>' : '<p class="shop-empty">첫 메뉴를 담아 보세요 👇</p>') +

      '<h3 class="section-title" style="margin:16px 4px 8px">메뉴 요약표</h3>' + table +

      (closed
        ? '<div class="bm-closed">✅ 주문 마감 · ' + FT.fmtWon(total) + '원 N빵 정산을 보냈어요</div>'
        : '<div class="bm-form">' +
            '<h3 class="section-title" style="margin:16px 4px 8px">' + (editing ? '메뉴 수정' : '내 메뉴 담기') + '</h3>' +
            '<p class="pay-form__label">누구 메뉴인가요?</p><div class="pay-chips">' + memberChips + '</div>' +
            '<input id="bm-menu" class="pay-input" type="text" maxlength="30" value="' + esc(f.menu) + '" ' +
              'placeholder="메뉴명 (예: 후라이드 치킨)" aria-label="메뉴명">' +
            '<input id="bm-option" class="pay-input" type="text" maxlength="30" value="' + esc(f.option) + '" ' +
              'placeholder="옵션/맵기 (예: 순한맛 · 1마리)" aria-label="옵션">' +
            '<div class="shop-row2">' +
              '<label class="shop-field"><span>수량</span>' +
                '<input id="bm-qty" class="pay-input" type="number" min="1" max="20" inputmode="numeric" value="' + (f.qty || 1) + '" aria-label="수량"></label>' +
              '<label class="shop-field"><span>가격(원)</span>' +
                '<input id="bm-price" class="pay-input" type="number" min="0" step="100" inputmode="numeric" value="' + (f.price || '') + '" placeholder="0" aria-label="가격"></label>' +
            '</div>' +
            '<p class="bm-live" id="bm-live">이 메뉴 합계 <b>' + FT.fmtWon((f.price || 0) * (f.qty || 0)) + '원</b></p>' +
            '<button class="btn btn--primary pay-submit" type="button" data-act="bm-add">' +
              (editing ? '수정 저장' : '메뉴 담기') + '</button>' +
            (editing ? '<button class="btn btn--ghost pay-submit" type="button" data-act="bm-cancel-edit">수정 취소</button>' : '') +
          '</div>') +

      '<div class="bm-actions">' +
        '<a class="btn btn--ghost bm-appbtn" href="baemin://" data-act="open-baemin-app" data-fallback="https://www.baemin.com/">🛵 배민 앱 열기</a>' +
        (closed
          ? '<button class="btn btn--ghost" type="button" data-act="go-pay">페이에서 정산 보기</button>'
          : '<button class="btn btn--primary" type="button" data-act="close-baemin">주문 완료 · N빵 정산</button>') +
      '</div>' +
      '<p class="pay-form__note">배민 앱에서 주문한 뒤, 총액으로 가족 페이 N빵 정산 봉투를 보내요.</p>' +
      '</div>';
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
    if (box) box.innerHTML = '이 메뉴 합계 <b>' + FT.fmtWon(baeminItemForm.price * baeminItemForm.qty) + '원</b>';
  }

  function submitBaeminItem() {
    readBaeminInputs();
    const f = baeminItemForm;
    const opts = { memberId: f.memberId, menu: f.menu, option: f.option, qty: f.qty, price: f.price };
    const res = f.itemId
      ? FT.updateBaeminItem(baeminOpenId, f.itemId, opts)
      : FT.addBaeminItem(baeminOpenId, opts);
    if (!res.ok) { toast(res.error); return; }
    toast(f.itemId ? '메뉴를 수정했어요' : '🛵 ' + FT.fmtWon(f.price * f.qty) + '원 메뉴를 담았어요');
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
     🧭 여행 가이드북 (55개 코스 · 가족톡 공유 · 가족 캘린더)
     ========================================================= */
  const TRAVEL_CATS = [
    { id: 'all', label: '전체' },
    { id: 'domestic', label: '국내 여행' },
    { id: 'overseas', label: '국외 여행' },
    { id: 'private-camping', label: '프라이빗 캠핑' },
    { id: 'kids', label: '아이와 함께' },
    { id: 'cablecar', label: '케이블카' }
  ];
  const TRAVEL_EMOJI = { domestic: '🏞️', overseas: '✈️', 'private-camping': '🏕️', kids: '🧸', cablecar: '🚠' };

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
      counts.all += 1;
      if (counts[c.category] != null) counts[c.category] += 1;
    });
    return counts;
  }

  function travelMatches(c) {
    if (travelCat !== 'all' && c.category !== travelCat) return false;
    const q = travelQuery.trim().toLowerCase();
    if (!q) return true;
    const hay = [c.title, c.region, c.season, c.summary, c.category_label, (c.tags || []).join(' '),
      (c.itinerary || []).map(function (i) { return i.place + ' ' + i.title; }).join(' ')].join(' ').toLowerCase();
    return hay.indexOf(q) >= 0;
  }

  function travelFiltered() {
    return FT.travelCourses().filter(travelMatches);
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
  function travelCalc(course, people, modeId) {
    const modes = travelModes(course);
    const mode = modes.filter(function (m) { return m.id === modeId; })[0];
    if (!mode) return null;
    const cb = course.cost_breakdown || {};
    const lines = [];
    function push(group, item) {
      const unit = item.unit || 'per_group';
      const qty = unit === 'per_person' ? people : 1;
      lines.push({ group: group, label: item.label, unit: unit, qty: qty, price: item.price, amount: item.price * qty });
    }
    (mode.items || []).forEach(function (i) { push('이동', i); });
    const lod = travelLodging(course, people);
    if (lod) lines.push({ group: '숙박', label: lod.label, unit: 'per_group', qty: 1, price: lod.price, amount: lod.price });
    (cb.food_items || []).forEach(function (i) { push('식비', i); });
    (cb.admission_items || []).forEach(function (i) { push('입장·주차', i); });
    const total = lines.reduce(function (s, l) { return s + l.amount; }, 0);
    return { mode: mode, lodging: lod, lines: lines, total: total, perPerson: total / people };
  }
  function travelMainEstimate(course) {
    const people = course.category === 'private-camping' ? 2 : 2;
    const modeId = travelHasMode(course, 'transit') ? 'transit' : 'car';
    const r = travelCalc(course, people, modeId);
    if (!r) return null;
    return { people: people, modeId: modeId, modeLabel: modeId === 'transit' ? '대중교통' : '자차', total: r.total };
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
          ? '55개 코스를 불러오는 중이에요…'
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
      '<div class="travel-search">' +
        '<svg viewBox="0 0 24 24" class="ico travel-search__ico"><circle cx="11" cy="11" r="6.4"/><path d="M15.8 15.8 20.5 20.5"/></svg>' +
        '<input id="travel-q" class="travel-search__input" type="search" placeholder="지역·테마 검색 (예: 강원, 바다, 케이블카)" ' +
          'aria-label="여행 코스 검색" value="' + esc(travelQuery) + '">' +
      '</div>' +
      '<p class="travel-count" id="travel-count">' + travelCountLabel() + '</p>' +
      '<div class="travel-list" id="travel-list">' + travelListHTML() + '</div>' +
      '<p class="travel-note">요금·영업시간은 코스별 확인일 기준이고, 숙소·식당 값은 날짜와 현장 사정에 따라 달라져요.</p>' +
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
      return '<div class="travel-empty">🔍 조건에 맞는 코스가 없어요.<br><span>다른 지역이나 테마로 찾아보세요.</span></div>';
    }
    return list.map(travelCardItemHTML).join('');
  }

  function travelCardItemHTML(c) {
    const est = travelMainEstimate(c);
    return '<button class="travel-card" type="button" data-act="travel-course" data-id="' + esc(c.id) + '" ' +
      'data-cat="' + esc(c.category) + '" aria-label="' + esc(c.title) + ' 상세 보기">' +
      '<span class="travel-card__top">' +
        '<em class="travel-cat is-' + esc(c.category) + '">' + (TRAVEL_EMOJI[c.category] || '🧭') + ' ' + esc(c.category_label || '') + '</em>' +
        '<span class="travel-card__dur">' + esc(c.duration || '') + '</span>' +
      '</span>' +
      '<b class="travel-card__title">' + esc(c.title) + '</b>' +
      '<span class="travel-card__region">📍 ' + esc(c.region || '') + (c.season ? ' · ' + esc(c.season) : '') + '</span>' +
      '<span class="travel-card__summary">' + esc(c.summary || '') + '</span>' +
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

  /* ---- 코스 상세 시트 ---- */
  function openTravelCourse(courseId) {
    const course = FT.travelCourse(courseId);
    if (!course) { toast('여행 코스를 찾을 수 없어요'); return; }
    travelOpenId = course.id;
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 3);
    travelForm = { roomId: FT.familyRoomId(), date: FT_ymd(tomorrow) };
    renderTravelSheet();
    openSheet(el.travelSheet);
  }

  function renderTravelSheet() {
    const course = FT.travelCourse(travelOpenId);
    if (!course) return;
    $('#travel-title').textContent = '🧭 ' + (course.category_label || '여행 코스');
    el.travelBody.innerHTML = travelSheetHTML(course);
  }

  function travelSheetHTML(c) {
    const existing = FT.calendarForCourse(c.id);
    const rooms = FT.state.rooms.filter(function (r) { return r.memberIds.indexOf(FT.myId()) >= 0; });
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

    return '<div class="tv-head">' +
        '<h3 class="tv-title">' + esc(c.title) + '</h3>' +
        '<p class="tv-meta">📍 ' + esc(c.region || '') + (c.season ? ' · ' + esc(c.season) : '') +
          ' · ' + esc(c.duration || '') + '</p>' +
        '<div class="tv-tags">' + (c.tags || []).map(function (t) { return '<span>#' + esc(t) + '</span>'; }).join('') + '</div>' +
        (c.private_badge ? '<p class="tv-badge">🔒 ' + esc(c.private_badge) + '</p>' : '') +
      '</div>' +
      '<p class="tv-summary">' + esc(c.summary || '') + '</p>' +

      '<section class="tv-section"><h4>왜 이 코스인가요</h4>' +
        '<ul class="tv-why">' + (c.why_recommend || []).map(function (w) {
          return '<li><b>' + esc(w.reason) + '</b><span>' + esc(w.detail) + '</span></li>';
        }).join('') + '</ul></section>' +

      '<section class="tv-section"><h4>일정 ' + esc(c.duration || '') + '</h4>' + itinerary + '</section>' +

      '<section class="tv-section"><h4>예상 견적 <span class="tv-sub">숙박 포함 · 확인일 ' + esc(c.verified_at || '') + '</span></h4>' +
        travelCostGridHTML(c) +
        '<p class="tv-note">숙박은 인원에 맞는 가장 저렴한 상품으로 계산했어요. 식비·입장료 추정치가 포함되어 실제 결제액과 다를 수 있어요.</p>' +
      '</section>' +

      ((c.warnings && c.warnings.length)
        ? '<section class="tv-section"><h4>가기 전 확인</h4><ul class="tv-warn">' +
          c.warnings.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul></section>'
        : '') +

      '<section class="tv-section tv-actions">' +
        '<h4>가족과 함께 쓰기</h4>' +
        '<p class="tv-actions__label">💬 어느 방에 보낼까요</p>' +
        '<div class="travel-rooms">' + roomChips + '</div>' +
        '<button class="btn btn--primary tv-btn" type="button" data-tact="travel-share">💬 가족톡에 공유</button>' +
        '<p class="tv-actions__label">📅 출발 날짜를 고르면 가족 캘린더에 일정이 들어가요</p>' +
        '<input id="travel-date" class="pay-input" type="date" value="' + esc(travelForm.date) + '" aria-label="출발 날짜">' +
        (existing
          ? '<div class="tv-done">✅ 가족 캘린더에 등록됨 · ' + esc(existing.date.slice(5).replace('-', '/')) +
            (existing.time ? ' ' + esc(existing.time) : '') + '</div>'
          : '<button class="btn btn--primary tv-btn" type="button" data-tact="travel-calendar">📅 가족 캘린더에 넣기</button>') +
      '</section>';
  }

  function travelCostGridHTML(c) {
    const hasTransit = travelHasMode(c, 'transit');
    const hasCar = travelHasMode(c, 'car');
    function cell(people, modeId, has) {
      if (!has) return '<span class="tv-cost__na">—</span>';
      const r = travelCalc(c, people, modeId);
      if (!r) return '<span class="tv-cost__na">—</span>';
      return '<b>' + FT.fmtWon(Math.round(r.total)) + '원</b><em>1인 ' + FT.fmtWon(Math.round(r.perPerson)) + '원</em>';
    }
    return '<table class="tv-cost"><thead><tr><th></th><th>대중교통</th><th>자차</th></tr></thead><tbody>' +
      '<tr><th>2인</th><td data-mode="transit" data-people="2">' + cell(2, 'transit', hasTransit) + '</td>' +
        '<td data-mode="car" data-people="2">' + cell(2, 'car', hasCar) + '</td></tr>' +
      '<tr><th>4인</th><td data-mode="transit" data-people="4">' + cell(4, 'transit', hasTransit) + '</td>' +
        '<td data-mode="car" data-people="4">' + cell(4, 'car', hasCar) + '</td></tr>' +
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
    const res = FT.sendTravel(roomId, course.id);
    if (!res.ok) { toast(res.error); return; }
    closeSheets();
    toast('💬 ' + FT.roomTitle(room) + '에 여행 코스를 보냈어요');
  }

  function readTravelInputs() {
    const dateEl = $('#travel-date');
    if (dateEl && dateEl.value) travelForm.date = dateEl.value;
  }

  function addTravelToCalendar() {
    const course = FT.travelCourse(travelOpenId);
    if (!course) { toast('여행 코스를 찾을 수 없어요'); return; }
    readTravelInputs();
    const res = FT.addCalendarEvent({
      title: course.title,
      date: travelForm.date,
      time: '09:00',
      place: course.region || '',
      memo: (course.category_label || '여행') + ' · ' + (course.duration || '') + ' · 가족 여행 가이드북 코스',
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
    const est = course ? travelMainEstimate(course) : null;
    const title = course ? course.title : (m.text || '여행 코스');
    if (!course) {
      return '<div class="tv-card is-void"><div class="tv-card__head">🧭 여행 가이드북</div>' +
        '<b class="tv-card__title">' + esc(title) + '</b>' +
        '<p class="tv-card__meta">코스 정보를 불러오지 못했어요</p></div>';
    }
    return '<div class="tv-card" data-act="open-travel-course" data-id="' + esc(course.id) + '" role="button" tabindex="0">' +
      '<div class="tv-card__head">🧭 가족 여행 가이드북<em>' + esc(course.category_label || '') + '</em></div>' +
      '<b class="tv-card__title">' + esc(title) + '</b>' +
      '<p class="tv-card__meta">📍 ' + esc(course.region || '') + ' · ' + esc(course.duration || '') + '</p>' +
      (est ? '<div class="tv-card__cost"><span>' + est.people + '인 · ' + est.modeLabel + ' 예상</span>' +
        '<b>' + FT.fmtWon(est.total) + '원</b></div>' : '') +
      '<button class="tv-card__open" type="button" data-act="open-travel-course" data-id="' + esc(course.id) + '">코스 자세히 보기 ›</button></div>';
  }

  /* ---------------- 채팅방 ---------------- */
  function openRoom(roomId) {
    const room = FT.getRoom(roomId);
    if (!room) return;
    currentRoomId = roomId;
    replyTargetId = null;
    cancelReply();
    hideStickerPanel();
    el.chat.hidden = false;
    requestAnimationFrame(function () { el.chat.classList.add('is-open'); });
    el.chat.setAttribute('aria-hidden', 'false');
    renderChatHeader();
    renderPinnedBanner();
    renderMessages(true);
    FT.markRead(roomId);
    updateTabbar();
    setTimeout(function () { scrollToBottom(); el.msgInput.focus({ preventScroll: true }); }, 60);
  }

  function closeRoom() {
    el.chat.classList.remove('is-open');
    el.chat.setAttribute('aria-hidden', 'true');
    currentRoomId = null;
    replyTargetId = null;
    typingState = null;
    hideStickerPanel();
    setTimeout(function () { if (!currentRoomId) el.chat.hidden = true; }, 260);
    renderView();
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
    const sender = memberById(m.senderId);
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
      (unread > 0 ? '<span class="msg__unread">' + unread + '</span>' : '') + '</div>';

    const pinned = FT.state.pins[m.roomId] === m.id;
    const classes = ['msg', mine ? 'msg--mine' : 'msg--other'];
    if (m.type !== 'text') classes.push('msg--' + m.type);
    if (seq) classes.push('msg--seq');
    if (pinned) classes.push('msg--pinned');
    if (m.deleted) classes.push('msg--deleted');

    let schedBtn = '';
    if (!m.deleted && m.type === 'text' && m.text) {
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
    if (!m.deleted && (m.type === 'text' || m.type === 'link')) {
      const cUrl = FT.coupangLink(m.text) || FT.coupangLink((m.link || {}).url || '');
      if (cUrl) {
        const inCart = FT.shoppingItemForMessage(m.id);
        shopBtn = '<button class="msg-shop' + (inCart ? ' is-done' : '') + '" type="button" ' +
          'data-act="add-coupang" data-id="' + m.id + '">' +
          (inCart ? '✅ 장바구니 담김' : '🛒 공용 장바구니 담기') + '</button>';
      }
    }

    return '<div class="' + classes.join(' ') + '" data-id="' + m.id + '">' +
      (!mine ? '<div class="msg__avatar' + (showAvatar ? '' : ' is-hidden') + '">' +
        (showAvatar ? avatarHTML(sender, 'avatar--sm') : avatarHTML(sender, 'avatar--sm')) + '</div>' : '') +
      '<div class="msg__body">' +
        (showName ? '<span class="msg__sender">' + esc(sender ? sender.name : '') + '</span>' : '') +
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
        '<p class="bm-card__store">주문판을 찾을 수 없어요</p></div>';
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
      (order.note ? '<p class="bm-card__memo">⏰ ' + esc(order.note) + '</p>' : '') +
      '<div class="bm-card__total">' + FT.fmtWon(total) + '<span>원</span><em>' + totals.length + '명 · ' + qty + '개</em></div>' +
      '<ul class="bm-card__people">' + totals.map(function (t) {
        const who = memberById(t.memberId);
        return '<li><span>' + esc(who ? who.name : '가족') + '</span><b>' + FT.fmtWon(t.amount) + '원</b></li>';
      }).join('') + '</ul>' +
      '<button class="bm-card__open" type="button" data-act="open-baemin" data-id="' + order.id + '">' +
        (closed ? '주문 내역 보기' : '메뉴 담으러 가기') + '</button></div>';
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

  /* ---------------- 설정 ---------------- */
  function openSettings() {
    el.settingsBody.innerHTML = settingsHTML();
    openSheet(el.settingsSheet);
  }

  function settingsHTML() {
    const me = FT.me();
    if (!me) return '';
    const members = FT.state.members.map(function (m) {
      return '<span class="set-member">' + avatarHTML(m, 'avatar--xs') + esc(m.name) +
        ' <span style="color:#9AA1AA;font-weight:600">' + esc(m.role) + '</span></span>';
    }).join('');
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

      '<div class="set-block">' +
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
        '<p class="set-note">코드를 바꾸면 새 코드를 아는 가족만 들어올 수 있어요. 이미 들어와 있는 가족은 그대로 이용합니다.</p>' +
      '</div>' +

      '<div class="set-block">' +
        '<div class="set-block__title"><span>가족 멤버</span><span>' + FT.state.members.length + '명</span></div>' +
        '<div class="set-members">' + members + '</div>' +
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
    const members = FT.roomMembers(room).map(function (m) {
      return '<div class="info-member">' + avatarHTML(m, 'avatar--sm') +
        '<div><b>' + esc(m.name) + '</b> <span>' + esc(m.role) + '</span></div></div>';
    }).join('');
    const photos = FT.photosOfRoom(room.id);
    const cells = photos.map(function (m) {
      return '<button class="album-cell" type="button" data-act="open-photo" data-id="' + m.id + '">' +
        '<img src="' + esc(m.image) + '" alt="사진" loading="lazy"></button>';
    }).join('');

    $('#info-title').textContent = FT.roomTitle(room);
    $('#info-body').innerHTML =
      '<div class="set-block"><div class="set-block__title"><span>대화 상대</span><span>' + members.length + '명</span></div>' +
        '<div class="info-members">' + members + '</div></div>' +
      '<div class="set-block"><div class="set-block__title"><span>이 대화방 사진</span><span>' + photos.length + '장</span></div>' +
        (photos.length ? '<div class="album-mini">' + cells + '</div>' : '<p class="set-note">아직 사진이 없어요.</p>') +
      '</div>';
    openSheet(el.infoSheet);
  }

  /* ---------------- 사진 크게 보기 ---------------- */
  function openLightbox(messageId) {
    const msg = FT.state.messages.find(function (m) { return m.id === messageId; });
    if (!msg || !msg.image) return;
    const sender = memberById(msg.senderId);
    $('#lightbox-img').src = msg.image;
    $('#lightbox-sender').textContent = sender ? sender.name + ' · ' + sender.role : '';
    $('#lightbox-date').textContent = FT.fmtDateDivider(msg.createdAt) + ' · ' + FT.fmtTime(msg.createdAt);
    el.lightbox.hidden = false;
  }
  function closeLightbox() {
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
      else if (act === 'copy-code') copyText(FT.state.inviteCode);
      else if (act === 'share-invite') shareInvite();
      else if (act === 'open-direct') {
        const room = FT.getDirectRoom(id);
        if (room) openRoom(room.id);
      } else if (act === 'open-room') openRoom(id);
      else if (act === 'open-photo') openLightbox(id);
      else if (act === 'open-allowance') openAllowanceSheet({});
      else if (act === 'open-mission') openMissionSheet();
      else if (act === 'open-split') openSplitSheet();
      else if (act === 'open-account') openAccountSheet();
      else if (act === 'copy-my-account') {
        const acc = FT.payAccountOf(FT.myId());
        if (acc) copyText(acc.type === 'toss' ? acc.url : (acc.number || ''));
      } else if (act === 'pay-filter') { payFilter = id; renderView(); }
      else if (act === 'album-filter') { albumFilter = id; renderView(); }
      else if (act === 'open-shop') openShop();
      else if (act === 'travel-cat') {
        travelCat = id;
        renderTravelList();
      } else if (act === 'travel-course') openTravelCourse(id);
      else if (act === 'shop-section') { shopSection = id; renderAppbar(); renderView(); }
      else if (act === 'shop-add') openShopItemSheet({});
      else if (act === 'shop-edit') openShopItemSheet({ id: id });
      else if (act === 'shop-order') {
        const r = FT.markShoppingOrdered(id);
        toast(r.ok ? '주문 완료로 기록했어요 · 단톡방에 알렸어요' : r.error);
        renderAppbar();
        if (currentTab === 'shop') renderView();
      } else if (act === 'shop-arrive') {
        const r = FT.markShoppingArrived(id);
        toast(r.ok ? '도착 완료로 체크했어요' : r.error);
        renderAppbar();
        if (currentTab === 'shop') renderView();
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
        const delRes = FT.removeCalendarEvent(id);
        toast(delRes.ok ? '일정을 삭제했어요' : delRes.error);
        renderView();
      } else if (act === 'view-status') {
        const m = memberById(id);
        if (m) toast(m.name + ' · ' + (m.status || '상태메시지 없음'));
      }
    });

    /* 여행 가이드북 검색 */
    el.view.addEventListener('input', function (e) {
      if (e.target && e.target.id === 'travel-q') {
        travelQuery = e.target.value;
        renderTravelList();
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
    el.msgInput.addEventListener('focus', hideStickerPanel);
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

    /* 길게 누르기 */
    el.messages.addEventListener('pointerdown', function (e) {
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
      const bubble = e.target.closest('.bubble');
      if (!bubble) return;
      e.preventDefault();
      const row = bubble.closest('.msg');
      if (row) openMessageActions(row.getAttribute('data-id'));
    });
    el.messages.addEventListener('click', function (e) {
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

    /* 액션 시트 */
    el.actionList.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-action]');
      if (btn) handleMessageAction(btn.getAttribute('data-action'));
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
    el.shopItemBody.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-act],[data-ship]');
      if (!btn) return;
      if (btn.hasAttribute('data-ship')) {
        readShopInputs();
        shopForm.shipping = btn.getAttribute('data-ship');
        el.shopItemBody.innerHTML = shopItemSheetHTML();
        return;
      }
      if (btn.getAttribute('data-act') === 'save-shop-item') submitShopItem();
    });

    /* 여행 코스 상세 시트 */
    el.travelBody.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-troom],[data-tact]');
      if (!btn) return;
      if (btn.hasAttribute('data-troom')) {
        readTravelInputs();
        travelForm.roomId = btn.getAttribute('data-troom');
        renderTravelSheet();
        return;
      }
      const act = btn.getAttribute('data-tact');
      if (act === 'travel-share') shareTravelCourse();
      else if (act === 'travel-calendar') addTravelToCalendar();
    });

    /* 배민 새 주문판 시트 */
    el.baeminNewBody.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-act],[data-bmroom]');
      if (!btn) return;
      if (btn.hasAttribute('data-bmroom')) {
        readBaeminNewInputs();
        baeminNewForm.roomId = btn.getAttribute('data-bmroom');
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
      const btn = e.target.closest('[data-act],[data-bm-member]');
      if (!btn) return;
      if (btn.hasAttribute('data-bm-member')) {
        readBaeminInputs();
        baeminItemForm.memberId = btn.getAttribute('data-bm-member');
        el.baeminBody.innerHTML = baeminSheetHTML();
        return;
      }
      const act = btn.getAttribute('data-act');
      if (act === 'bm-add') submitBaeminItem();
      else if (act === 'bm-edit') loadBaeminItemForEdit(btn.getAttribute('data-id'));
      else if (act === 'bm-cancel-edit') {
        baeminItemForm = { orderId: baeminOpenId, itemId: null, memberId: baeminItemForm.memberId, menu: '', option: '', qty: 1, price: 0 };
        renderBaeminSheet();
      } else if (act === 'bm-del') {
        const r = FT.removeBaeminItem(baeminOpenId, btn.getAttribute('data-id'));
        toast(r.ok ? '메뉴를 뺐어요' : r.error);
        renderAppbar();
        if (r.ok) renderBaeminSheet();
      } else if (act === 'close-baemin') closeBaemin();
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
      else if (act === 'toggle-auto') {
        FT.setAutoReply(!FT.state.settings.autoReply);
        el.settingsBody.innerHTML = settingsHTML();
        toast(FT.state.settings.autoReply ? '가족 자동 응답을 켰어요' : '가족 자동 응답을 껐어요');
      } else if (act === 'logout') {
        if (window.confirm('이 기기에서 가족톡을 나갈까요? 다시 들어오려면 초대코드가 필요해요.')) {
          FT.logout();
          window.location.reload();
        }
      }
    });
    el.infoBody.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-act="open-photo"]');
      if (btn) { closeSheets(); setTimeout(function () { openLightbox(btn.getAttribute('data-id')); }, 240); }
    });

    /* 라이트박스 */
    el.lightboxClose.addEventListener('click', closeLightbox);
    el.lightbox.addEventListener('click', function (e) {
      if (e.target === el.lightbox) closeLightbox();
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
    if (currentRoomId) {
      renderChatHeader();
      renderPinnedBanner();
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
      if (currentRoomId) FT.markRead(currentRoomId);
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
    el.infoSheet = $('#info-sheet');
    el.infoBody = $('#info-body');
    el.lightbox = $('#lightbox');
    el.lightboxClose = $('#lightbox-close');
    el.toast = $('#toast');
  }

  async function boot() {
    cacheElements();
    renderRoleChips();
    bindEvents();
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

    unsubState = FT.subscribe(function (state, meta) {
      if (meta && meta.joined) return;
      onStateChange();
    });
    FT.onTyping(onTyping);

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
