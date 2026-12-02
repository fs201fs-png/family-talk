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
    logout: '<svg viewBox="0 0 24 24" class="ico"><path d="M14.5 8V5.8A2.3 2.3 0 0 0 12.2 3.5H5.8A2.3 2.3 0 0 0 3.5 5.8v12.4a2.3 2.3 0 0 0 2.3 2.3h6.4a2.3 2.3 0 0 0 2.3-2.3V16"/><path d="M10 12h10.5M17.5 8.5 21 12l-3.5 3.5"/></svg>'
  };

  const ROLE_OPTIONS = ['아빠', '엄마', '아들', '딸', '할머니', '할아버지'];
  const CUSTOM_ROLE = '직접 입력';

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
    let title = '가족', sub = FT.state.familyName + ' · ' + count + '명';
    if (currentTab === 'chats') { title = '채팅'; sub = '가족과 나누는 대화'; }
    if (currentTab === 'album') { title = '앨범'; sub = '가족 사진 ' + photoCount + '장'; }
    let action = '';
    if (currentTab === 'family') {
      action = '<button class="iconbtn" type="button" data-act="open-settings" aria-label="설정">' + ICON.gear + '</button>';
    } else if (currentTab === 'chats') {
      action = '<button class="iconbtn" type="button" data-act="go-family" aria-label="가족 목록">' + ICON.users + '</button>';
    }
    el.appHeader.innerHTML =
      '<div class="appbar__titles"><h1 class="appbar__title">' + title + '</h1>' +
      '<p class="appbar__sub">' + esc(sub) + '</p></div>' +
      '<div class="appbar__spacer"></div>' + action;
  }

  function renderView() {
    if (currentTab === 'family') el.view.innerHTML = familyHTML();
    else if (currentTab === 'chats') el.view.innerHTML = chatsHTML();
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
          '<button class="btn btn--ghost btn--sm" type="button" data-act="copy-code">복사</button></div>' +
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

  function albumHTML() {
    const photos = FT.photos();
    if (!photos.length) {
      return '<div class="album-view"><div class="list-empty" style="padding-top:90px">아직 앨범에 사진이 없어요.<br>채팅방에서 사진을 보내면 여기에 모입니다.</div></div>';
    }
    let html = '<div class="album-view"><div class="album-grid">';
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
    return html + '</div></div>';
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
    } else {
      content = '<div class="bubble">' + quote + esc(m.text) + '</div>';
    }

    const unread = mine ? FT.unreadForMessage(m) : 0;
    const meta = '<div class="msg__meta"><span>' + FT.fmtTime(m.createdAt) + '</span>' +
      (unread > 0 ? '<span class="msg__unread">' + unread + '</span>' : '') + '</div>';

    const pinned = FT.state.pins[m.roomId] === m.id;
    const classes = ['msg', mine ? 'msg--mine' : 'msg--other'];
    if (seq) classes.push('msg--seq');
    if (pinned) classes.push('msg--pinned');
    if (m.deleted) classes.push('msg--deleted');

    return '<div class="' + classes.join(' ') + '" data-id="' + m.id + '">' +
      (!mine ? '<div class="msg__avatar' + (showAvatar ? '' : ' is-hidden') + '">' +
        (showAvatar ? avatarHTML(sender, 'avatar--sm') : avatarHTML(sender, 'avatar--sm')) + '</div>' : '') +
      '<div class="msg__body">' +
        (showName ? '<span class="msg__sender">' + esc(sender ? sender.name : '') + '</span>' : '') +
        '<div class="msg__line">' + content + meta + '</div>' +
      '</div></div>';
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
    } else if (action === 'delete') {
      FT.deleteMessage(msg.id);
      toast('메시지를 삭제했어요');
    }
  }

  function cancelReply() {
    replyTargetId = null;
    el.replyBar.hidden = true;
  }

  function copyText(text) {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('복사했어요'); })
        .catch(function () { fallbackCopy(text); });
    } else fallbackCopy(text);
  }
  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); toast('복사했어요'); }
    catch (e) { toast('복사하지 못했어요'); }
    document.body.removeChild(ta);
  }

  /* ---------------- 입력 ---------------- */
  function sendText() {
    const text = el.msgInput.value.trim();
    if (!text || !currentRoomId) return;
    FT.sendMessage(currentRoomId, { type: 'text', text: text, replyTo: replyTargetId });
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

  function compressImage(file) {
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
          resolve(canvas.toDataURL('image/jpeg', 0.82));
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
      const dataUrl = await compressImage(file);
      if (!currentRoomId) return;
      FT.sendMessage(currentRoomId, { type: 'photo', image: dataUrl });
      setTimeout(scrollToBottom, 40);
    } catch (err) {
      toast('사진을 불러오지 못했어요. 다른 사진으로 시도해 주세요.');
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
          '<button class="btn btn--ghost btn--sm" type="button" data-act="copy-code">복사</button></div>' +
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
      else if (act === 'open-direct') {
        const room = FT.getDirectRoom(id);
        if (room) openRoom(room.id);
      } else if (act === 'open-room') openRoom(id);
      else if (act === 'open-photo') openLightbox(id);
      else if (act === 'view-status') {
        const m = memberById(id);
        if (m) toast(m.name + ' · ' + (m.status || '상태메시지 없음'));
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
    el.btnPhoto.addEventListener('click', function () { el.photoInput.click(); });
    el.photoInput.addEventListener('change', function (e) {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      handlePhotoFile(file);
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
    el.btnPhoto = $('#btn-photo');
    el.photoInput = $('#photo-input');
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

    try {
      await FT.init();
    } catch (err) {
      console.warn('[가족톡] 초기화 오류', err);
    }

    const hintCode = $('.login__hint b');
    if (hintCode && FT.state) hintCode.textContent = FT.state.inviteCode;

    if (FT.myId()) enterApp(); else showLogin();

    unsubState = FT.subscribe(function (state, meta) {
      if (meta && meta.joined) return;
      onStateChange();
    });
    FT.onTyping(onTyping);

    if ('serviceWorker' in navigator && /^https?:$/.test(window.location.protocol)) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').catch(function () { /* 오프라인 캐시는 있으면 좋은 정도 */ });
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
