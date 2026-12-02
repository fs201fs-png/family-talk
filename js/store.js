/* =========================================================
   가족톡 데이터 저장소
   - localStorage 영속화 + BroadcastChannel 실시간 동기화
   - 가족 초대코드 게이트 / 멤버·방·메시지 모델
   - MODE='firebase' 이면 js/firebase-sync.js 어댑터로 전환
   ========================================================= */
window.FT = (function () {
  'use strict';

  const STATE_KEY = 'familytalk.state.v1';
  const SESSION_KEY = 'familytalk.session.v1';
  const CHANNEL_NAME = 'familytalk.channel.v1';
  const APP_VERSION = '1.0.0';
  const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

  const COLORS = ['#E9A23B', '#E77C7C', '#7EA6E0', '#67B98A', '#A98BE0', '#E08BB0', '#5FB6C4'];

  let state = null;
  let tabId = Math.random().toString(36).slice(2, 10);
  let channel = null;
  let listeners = new Set();
  let typingListeners = new Set();
  let remote = null;           // firebase 어댑터 (MODE='firebase'일 때)
  let remoteNotice = '';
  let lastSaveError = 0;

  /* ---------------- 유틸 ---------------- */
  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }
  function at(dayOffset, h, m) {
    const d = new Date();
    d.setDate(d.getDate() + dayOffset);
    d.setHours(h, m, 0, 0);
    return d.getTime();
  }
  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }
  function safeGet(store, key) {
    try { return store.getItem(key); } catch (e) { return null; }
  }
  function safeSet(store, key, value) {
    try { store.setItem(key, value); return true; } catch (e) { return false; }
  }

  /* ---------------- 시드 데이터 ---------------- */
  function seedState() {
    const members = [
      { id: 'm_dad', name: '동경', role: '아빠', status: '퇴근길에 눈사람 하나 만들까 🚗', color: COLORS[0] },
      { id: 'm_mom', name: '미숙', role: '엄마', status: '저녁 메뉴 고민 중 🍲', color: COLORS[1] },
      { id: 'm_daughter', name: '하은', role: '딸', status: '눈사람 만들고 싶다 ☃️', color: COLORS[2] },
      { id: 'm_son', name: '준호', role: '아들', status: '숙제 끝! 게임 한 판 🎮', color: COLORS[3] }
    ];
    const all = members.map(function (m) { return m.id; });

    const rooms = [
      { id: 'r_family', type: 'group', name: '우리 가족', memberIds: all.slice(), createdAt: at(-30, 10, 0) },
      { id: 'r_m_dad_m_mom', type: 'direct', name: '', memberIds: ['m_dad', 'm_mom'], createdAt: at(-24, 9, 0) },
      { id: 'r_m_dad_m_daughter', type: 'direct', name: '', memberIds: ['m_dad', 'm_daughter'], createdAt: at(-20, 9, 0) }
    ];

    function msg(o) {
      return Object.assign({
        id: uid('m'), type: 'text', text: '', image: null, stickerId: null,
        replyTo: null, readBy: all.slice(), deleted: false
      }, o);
    }

    const messages = [
      /* --- 어제 저녁 단톡방 --- */
      msg({ id: 'seed_m1', roomId: 'r_family', senderId: 'm_mom', createdAt: at(-1, 21, 12),
        text: '다들 내일 아침 김치찌개 끓여놨어~ 챙겨 먹고 나가자 😊' }),
      msg({ id: 'seed_m2', roomId: 'r_family', senderId: 'm_daughter', createdAt: at(-1, 21, 20),
        text: '엄마 최고!! 👍' }),
      msg({ id: 'seed_m3', roomId: 'r_family', senderId: 'm_son', createdAt: at(-1, 21, 31),
        text: '저 내일 9시까지라 먼저 자요~ 굿나잇' }),
      msg({ id: 'seed_m4', roomId: 'r_family', senderId: 'm_mom', createdAt: at(-1, 22, 2),
        text: '잘 자라 우리 아들 💛' }),
      msg({ id: 'seed_m5', roomId: 'r_family', senderId: 'm_mom', createdAt: at(-1, 21, 40), type: 'photo',
        image: 'assets/photos/dinner.jpg', text: '지난주 저녁 사진 보니까 또 배고파지네 ㅋㅋ' }),

      /* --- 오늘 아침 공지 --- */
      msg({ id: 'seed_notice', roomId: 'r_family', senderId: 'm_mom', createdAt: at(0, 7, 50),
        text: '이번 주 토요일 저녁 6시, 할머니 생신 식사 — 송도 \'한상\'에서 모여요 🎂' }),
      msg({ id: 'seed_m6', roomId: 'r_family', senderId: 'm_mom', createdAt: at(0, 8, 12), type: 'photo',
        image: 'assets/photos/snow.jpg', text: '아침에 창밖 보니 눈이 왔어! 길 조심해 ❄️' }),
      msg({ id: 'seed_m7', roomId: 'r_family', senderId: 'm_dad', createdAt: at(0, 8, 20),
        text: '오 진짜? 퇴근길에 눈사람 하나 만들자 ㅋㅋ', readBy: ['m_dad', 'm_mom', 'm_daughter'] }),
      msg({ id: 'seed_m8', roomId: 'r_family', senderId: 'm_daughter', createdAt: at(0, 8, 22), type: 'sticker',
        stickerId: 'thanks_rabbit', readBy: ['m_daughter', 'm_mom', 'm_dad'] }),
      msg({ id: 'seed_m9', roomId: 'r_family', senderId: 'm_daughter', createdAt: at(0, 8, 23),
        text: '아빠 최고!! 눈사람 꼭 만들자 ☃️', readBy: ['m_daughter', 'm_dad'] }),
      msg({ id: 'seed_m10', roomId: 'r_family', senderId: 'm_mom', createdAt: at(0, 8, 25),
        text: '저녁엔 집에서 떡볶이 해줄게 🍲', readBy: ['m_mom'] }),
      msg({ id: 'seed_m11', roomId: 'r_family', senderId: 'm_son', createdAt: at(0, 8, 26),
        text: '저는 친구랑 약속 있어요 ㅠㅠ', readBy: ['m_son'] }),
      msg({ id: 'seed_m12', roomId: 'r_family', senderId: 'm_mom', createdAt: at(0, 8, 27),
        text: '그럼 9시 전에 들어와라~', readBy: ['m_mom'] }),
      msg({ id: 'seed_m13', roomId: 'r_family', senderId: 'm_mom', createdAt: at(0, 8, 40), type: 'photo',
        image: 'assets/photos/cake.jpg', text: '하은이 생일 케이크 사진도 여기 모아두자 🎂', readBy: ['m_mom'] }),

      /* --- 엄마와 1:1 --- */
      msg({ id: 'seed_d1', roomId: 'r_m_dad_m_mom', senderId: 'm_mom', createdAt: at(-1, 19, 40),
        text: '오늘 몇 시쯤 들어와?' }),
      msg({ id: 'seed_d2', roomId: 'r_m_dad_m_mom', senderId: 'm_dad', createdAt: at(-1, 19, 52),
        text: '8시쯤? 회사에서 조금 늦어질 것 같아' }),
      msg({ id: 'seed_d3', roomId: 'r_m_dad_m_mom', senderId: 'm_mom', createdAt: at(-1, 19, 53),
        text: '알겠어, 따뜻하게 데워둘게 🍲' }),
      msg({ id: 'seed_d4', roomId: 'r_m_dad_m_mom', senderId: 'm_mom', createdAt: at(0, 8, 35), type: 'photo',
        image: 'assets/photos/puppy.jpg', text: '아침 산책하다가 만난 강아지, 너무 귀엽지 않아? 🐶', readBy: ['m_mom'] }),

      /* --- 딸과 1:1 --- */
      msg({ id: 'seed_g1', roomId: 'r_m_dad_m_daughter', senderId: 'm_daughter', createdAt: at(-1, 20, 10),
        text: '아빠 나 내일 수학학원 7시에 끝나!' }),
      msg({ id: 'seed_g2', roomId: 'r_m_dad_m_daughter', senderId: 'm_dad', createdAt: at(-1, 20, 15),
        text: '응, 데리러 갈까?' }),
      msg({ id: 'seed_g3', roomId: 'r_m_dad_m_daughter', senderId: 'm_daughter', createdAt: at(-1, 20, 16), type: 'sticker',
        stickerId: 'good_puppy' })
    ].sort(function (a, b) { return a.createdAt - b.createdAt; });

    return {
      version: 2,
      rev: 1,
      familyName: '우리 가족',
      inviteCode: '1234',
      members: members,
      rooms: rooms,
      messages: messages,
      pins: { r_family: 'seed_notice' },
      settings: { autoReply: true },
      createdAt: at(-30, 10, 0),
      updatedAt: Date.now()
    };
  }

  /* ---------------- 불러오기 / 저장 ---------------- */
  function readLocal() {
    const raw = safeGet(localStorage, STATE_KEY);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version >= 2 && Array.isArray(parsed.members)) return parsed;
    } catch (e) { /* 손상된 저장값은 새로 만든다 */ }
    return null;
  }

  function persist() {
    state.updatedAt = Date.now();
    state.rev = (state.rev || 1) + 1;
    const ok = safeSet(localStorage, STATE_KEY, JSON.stringify(state));
    if (!ok) {
      const now = Date.now();
      if (now - lastSaveError > 4000) {
        lastSaveError = now;
        window.dispatchEvent(new CustomEvent('ft:storage-full'));
      }
    }
    if (channel) {
      try { channel.postMessage({ type: 'state', rev: state.rev, tab: tabId }); } catch (e) {}
    }
    return ok;
  }

  function emit(opts) {
    const payload = opts || {};
    listeners.forEach(function (fn) {
      try { fn(state, payload); } catch (e) { console.error(e); }
    });
  }

  function pullFromStorage(eventRev) {
    const fresh = readLocal();
    if (!fresh) return false;
    if (eventRev && fresh.rev <= (state ? state.rev : 0)) return false;
    state = fresh;
    emit({ remote: true });
    return true;
  }

  /* ---------------- 세션 ---------------- */
  function getSession() {
    const raw = safeGet(sessionStorage, SESSION_KEY);
    if (!raw) return null;
    try {
      const s = JSON.parse(raw);
      if (s && s.memberId && state && state.members.some(function (m) { return m.id === s.memberId; })) return s;
    } catch (e) {}
    return null;
  }
  function myId() {
    const s = getSession();
    return s ? s.memberId : null;
  }
  function me() {
    const id = myId();
    return id ? state.members.find(function (m) { return m.id === id; }) || null : null;
  }

  /* ---------------- 방 / 메시지 조회 ---------------- */
  function getRoom(roomId) {
    return state.rooms.find(function (r) { return r.id === roomId; }) || null;
  }
  function roomMembers(room) {
    if (!room) return [];
    return room.memberIds.map(function (id) {
      return state.members.find(function (m) { return m.id === id; }) || null;
    }).filter(Boolean);
  }
  function otherMember(room) {
    const id = myId();
    const others = roomMembers(room).filter(function (m) { return m.id !== id; });
    return others[0] || null;
  }
  function roomTitle(room) {
    if (!room) return '';
    if (room.type === 'group') return room.name || '우리 가족';
    const other = otherMember(room);
    return other ? other.name : '1:1 대화';
  }
  function roomSub(room) {
    if (!room) return '';
    if (room.type === 'group') return '가족 ' + room.memberIds.length + '명';
    const other = otherMember(room);
    if (!other) return '1:1 대화';
    return other.role + ' · ' + other.status;
  }
  function messagesOf(roomId) {
    return state.messages
      .filter(function (m) { return m.roomId === roomId; })
      .sort(function (a, b) { return a.createdAt - b.createdAt; });
  }
  function lastMessage(roomId) {
    const list = messagesOf(roomId);
    return list.length ? list[list.length - 1] : null;
  }
  function previewOf(message) {
    if (!message) return '';
    if (message.deleted) return '삭제된 메시지';
    if (message.type === 'photo') return message.text ? message.text : '사진';
    if (message.type === 'sticker') {
      const st = window.getSticker && window.getSticker(message.stickerId);
      return st ? '이모티콘 · ' + st.label.split(' · ')[1] : '이모티콘';
    }
    return message.text || '';
  }
  function unreadCount(roomId) {
    const id = myId();
    if (!id) return 0;
    return state.messages.filter(function (m) {
      return m.roomId === roomId && m.senderId !== id && !m.deleted &&
        !(m.readBy || []).includes(id);
    }).length;
  }
  function totalUnread() {
    return state.rooms.reduce(function (sum, r) { return sum + unreadCount(r.id); }, 0);
  }
  function unreadForMessage(message) {
    const id = myId();
    if (!message || message.senderId !== id) return 0;
    const room = getRoom(message.roomId);
    if (!room) return 0;
    return room.memberIds.filter(function (mid) {
      return mid !== id && !(message.readBy || []).includes(mid);
    }).length;
  }

  /* ---------------- 액션 ---------------- */
  function joinFamily(code, name, role) {
    code = String(code || '').trim().replace(/\s+/g, '');
    name = String(name || '').trim();
    role = String(role || '').trim();

    if (!code) return { ok: false, error: '가족 초대코드를 입력해 주세요.' };
    if (!name) return { ok: false, error: '내 이름을 입력해 주세요.' };
    if (!role) return { ok: false, error: '내 역할을 선택해 주세요.' };
    if (code !== String(state.inviteCode)) {
      return { ok: false, error: '가족 초대코드가 맞지 않아요. 가족에게 다시 확인해 주세요.' };
    }

    let member = state.members.find(function (m) { return m.name === name && m.role === role; });
    if (!member) member = state.members.find(function (m) { return m.name === name; });

    let created = false;
    if (!member) {
      member = {
        id: uid('m'),
        name: name,
        role: role,
        status: '안녕하세요! 가족톡에 왔어요 👋',
        color: COLORS[state.members.length % COLORS.length]
      };
      state.members.push(member);
      created = true;
    }

    const group = state.rooms.find(function (r) { return r.type === 'group'; });
    if (group && !group.memberIds.includes(member.id)) group.memberIds.push(member.id);

    // 새로 만든 멤버는 지나간 대화를 이미 읽은 상태로 시작
    if (created) {
      state.messages.forEach(function (m) {
        if (m.senderId !== member.id && !(m.readBy || []).includes(member.id)) {
          (m.readBy = m.readBy || []).push(member.id);
        }
      });
    }

    safeSet(sessionStorage, SESSION_KEY, JSON.stringify({ memberId: member.id, joinedAt: Date.now() }));
    persist();
    emit({ joined: true });

    if (remote) {
      remote.saveMeta(metaOf()).catch(function () {});
      if (created) remote.saveMember(member).catch(function () {});
    }
    return { ok: true, member: member };
  }

  function logout() {
    try { sessionStorage.removeItem(SESSION_KEY); } catch (e) {}
  }

  function updateProfile(patch) {
    const m = me();
    if (!m) return false;
    if (typeof patch.name === 'string' && patch.name.trim()) m.name = patch.name.trim().slice(0, 10);
    if (typeof patch.status === 'string') m.status = patch.status.trim().slice(0, 40);
    persist();
    emit({});
    if (remote) remote.saveMember(m).catch(function () {});
    return true;
  }

  function changeInviteCode(next) {
    next = String(next || '').trim().replace(/\s+/g, '');
    if (!/^[0-9A-Za-z가-힣]{4,8}$/.test(next)) {
      return { ok: false, error: '초대코드는 공백 없이 4~8자리로 정해 주세요.' };
    }
    state.inviteCode = next;
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true };
  }

  function setAutoReply(on) {
    state.settings.autoReply = !!on;
    persist();
    emit({});
  }
  function autoReplyOn() {
    const flag = safeGet(localStorage, 'ft_autoreply');
    if (flag === '0') return false;
    return !!(state.settings && state.settings.autoReply);
  }

  function getDirectRoom(otherId) {
    const id = myId();
    if (!id || !otherId || id === otherId) return null;
    const found = state.rooms.find(function (r) {
      return r.type === 'direct' && r.memberIds.length === 2 &&
        r.memberIds.includes(id) && r.memberIds.includes(otherId);
    });
    if (found) return found;
    const room = {
      id: 'r_' + [id, otherId].sort().join('_'),
      type: 'direct',
      name: '',
      memberIds: [id, otherId],
      createdAt: Date.now()
    };
    state.rooms.push(room);
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return room;
  }

  function markRead(roomId) {
    const id = myId();
    if (!id) return false;
    let changed = false;
    state.messages.forEach(function (m) {
      if (m.roomId === roomId && m.senderId !== id && !(m.readBy || []).includes(id)) {
        (m.readBy = m.readBy || []).push(id);
        changed = true;
        if (remote) remote.markRead(m.id, id).catch(function () {});
      }
    });
    if (changed) { persist(); emit({}); }
    return changed;
  }

  function prevMessageId(roomId) {
    const list = messagesOf(roomId);
    return list.length ? list[list.length - 1].id : null;
  }

  function sendMessage(roomId, data) {
    const id = myId();
    const room = getRoom(roomId);
    if (!id || !room) return null;
    const payload = data || {};
    const msg = {
      id: uid('m'),
      roomId: roomId,
      senderId: id,
      type: payload.type || 'text',
      text: (payload.text || '').slice(0, 1000),
      image: payload.image || null,
      stickerId: payload.stickerId || null,
      replyTo: payload.replyTo || null,
      createdAt: Date.now(),
      readBy: [id],
      deleted: false
    };
    state.messages.push(msg);
    persist();
    emit({ sent: msg.id });
    if (remote) remote.addMessage(msg).catch(function () {});
    if (autoReplyOn() && remote == null) scheduleReply(roomId, msg);
    return msg;
  }

  function deleteMessage(messageId) {
    const msg = state.messages.find(function (m) { return m.id === messageId; });
    if (!msg) return false;
    msg.deleted = true;
    msg.text = '';
    msg.image = null;
    msg.stickerId = null;
    Object.keys(state.pins).forEach(function (roomId) {
      if (state.pins[roomId] === messageId) delete state.pins[roomId];
    });
    persist();
    emit({});
    if (remote) remote.deleteMessage(messageId).catch(function () {});
    return true;
  }

  function pinMessage(roomId, messageId) {
    state.pins[roomId] = messageId;
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return true;
  }
  function unpin(roomId) {
    delete state.pins[roomId];
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
  }
  function pinnedMessage(roomId) {
    const id = state.pins[roomId];
    if (!id) return null;
    const m = state.messages.find(function (x) { return x.id === id; });
    if (!m || m.deleted) return null;
    return m;
  }

  function photos() {
    return state.messages
      .filter(function (m) { return m.type === 'photo' && m.image && !m.deleted; })
      .sort(function (a, b) { return b.createdAt - a.createdAt; });
  }
  function photosOfRoom(roomId) {
    return photos().filter(function (m) { return m.roomId === roomId; });
  }

  /* ---------------- 가족 자동 응답 (데모) ---------------- */
  const REPLIES = {
    question: ['응! 좋아 😊', '지금 확인해 볼게~', '그래, 그렇게 하자!', '응응, 알겠어 👍'],
    photo: ['우와 뭐야 이거 😍', '사진 너무 좋다! 어디서 찍었어?', '이거 우리 지난번에 간 곳 아니야?', '이 사진 액자에 걸어두고 싶다 ㅋㅋ'],
    sticker: ['ㅋㅋㅋㅋ 귀여워', '나도 그거 좋아해 😆', '완전 웃겨 ㅋㅋㅋ', '이모티콘 센스 좋은데?'],
    snow: ['눈 온다더니 진짜 오네 ❄️', '퇴근길 조심해~', '나도 눈사람 만들래!', '길 미끄러우니까 천천히 와'],
    dinner: ['난 찌개 먹고 싶어!', '저녁은 집에서 먹자 🍚', '떡볶이 좋아!!', '배고파.. 지금 바로 먹고 싶다'],
    default: ['ㅋㅋㅋ 그래그래', '응응 알겠어~', '좋아! 👍', '나도 그렇게 생각했어', '고마워 💛', '오늘 하루도 화이팅! 💪']
  };

  function pickReply(msg) {
    if (msg.type === 'photo') return pick(REPLIES.photo);
    if (msg.type === 'sticker') return pick(REPLIES.sticker);
    const t = msg.text || '';
    if (t.indexOf('?') >= 0) return pick(REPLIES.question);
    if (t.indexOf('눈') >= 0) return pick(REPLIES.snow);
    if (t.indexOf('저녁') >= 0 || t.indexOf('밥') >= 0 || t.indexOf('먹') >= 0) return pick(REPLIES.dinner);
    return pick(REPLIES.default);
  }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function scheduleReply(roomId, msg) {
    const room = getRoom(roomId);
    const id = myId();
    if (!room || !id) return;
    const others = room.memberIds.filter(function (mid) { return mid !== id; });
    if (!others.length) return;
    const responderId = others[Math.floor(Math.random() * others.length)];
    const delay = 1500 + Math.random() * 1600;

    emitTyping(roomId, responderId, true);
    setTimeout(function () {
      emitTyping(roomId, responderId, false);
      if (!state) return;
      const r = getRoom(roomId);
      if (!r) return;
      let changed = false;
      state.messages.forEach(function (m) {
        if (m.roomId === roomId && m.senderId !== responderId && !(m.readBy || []).includes(responderId)) {
          (m.readBy = m.readBy || []).push(responderId);
          changed = true;
        }
      });
      state.messages.push({
        id: uid('m'), roomId: roomId, senderId: responderId, type: 'text',
        text: pickReply(msg), image: null, stickerId: null, replyTo: null,
        createdAt: Date.now(), readBy: [responderId], deleted: false
      });
      persist();
      emit({ remote: false, simulated: true });
      if (changed) emit({});
    }, delay);
  }

  function emitTyping(roomId, memberId, on) {
    typingListeners.forEach(function (fn) {
      try { fn({ roomId: roomId, memberId: memberId, on: on }); } catch (e) {}
    });
  }

  /* ---------------- 포맷 ---------------- */
  function fmtTime(ts) {
    const d = new Date(ts);
    let h = d.getHours();
    const ap = h < 12 ? '오전' : '오후';
    h = h % 12; if (h === 0) h = 12;
    return ap + ' ' + h + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  function sameDay(a, b) {
    const x = new Date(a), y = new Date(b);
    return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate();
  }
  function fmtDateDivider(ts) {
    const d = new Date(ts);
    return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + WEEKDAYS[d.getDay()] + '요일';
  }
  function fmtListTime(ts) {
    const now = Date.now();
    const d = new Date(ts);
    if (sameDay(ts, now)) return fmtTime(ts);
    const y = new Date(now); y.setDate(y.getDate() - 1);
    if (sameDay(ts, y.getTime())) return '어제';
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
  }
  function fmtShortDate(ts) {
    const d = new Date(ts);
    return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0');
  }

  /* ---------------- Firebase ---------------- */
  function metaOf() {
    return {
      familyName: state.familyName,
      inviteCode: state.inviteCode,
      members: state.members,
      rooms: state.rooms,
      pins: state.pins,
      createdAt: state.createdAt,
      rev: state.rev
    };
  }

  function applyRemote(payload) {
    if (!payload) return;
    const meta = payload.meta || {};
    if (meta.members) state.members = meta.members;
    if (meta.rooms) state.rooms = meta.rooms;
    if (meta.pins) state.pins = meta.pins;
    if (meta.inviteCode) state.inviteCode = meta.inviteCode;
    if (meta.familyName) state.familyName = meta.familyName;
    if (Array.isArray(payload.messages)) {
      const byId = new Map();
      payload.messages.forEach(function (m) { byId.set(m.id, m); });
      const now = Date.now();
      state.messages.forEach(function (m) {
        if (m && !byId.has(m.id) && now - (m.createdAt || 0) < 15000) byId.set(m.id, m);
      });
      state.messages = Array.from(byId.values()).sort(function (a, b) {
        return a.createdAt - b.createdAt;
      });
    }
    state.rev = (meta.rev || state.rev) + 1;
    safeSet(localStorage, STATE_KEY, JSON.stringify(state));
    emit({ remote: true });
  }

  async function initRemote() {
    const cfg = window.FT_CONFIG || {};
    if (cfg.MODE !== 'firebase') return;
    try {
      const mod = await import('./firebase-sync.js');
      remote = await mod.createFirebaseSync(cfg, {
        meta: metaOf(),
        messages: state.messages,
        code: state.inviteCode
      });
      const loaded = await remote.load();
      if (loaded && loaded.meta && loaded.meta.members) {
        state.members = loaded.meta.members;
        state.rooms = loaded.meta.rooms || state.rooms;
        state.pins = loaded.meta.pins || {};
        state.inviteCode = loaded.meta.inviteCode || state.inviteCode;
        state.familyName = loaded.meta.familyName || state.familyName;
        if (loaded.messages && loaded.messages.length) state.messages = loaded.messages;
        safeSet(localStorage, STATE_KEY, JSON.stringify(state));
      }
      remote.onChange(function (payload) { applyRemote(payload); });
      remoteNotice = '';
    } catch (err) {
      console.warn('[가족톡] Firebase 연결 실패 — 데모 모드로 계속합니다.', err && err.message);
      remote = null;
      remoteNotice = 'Firebase 연결에 실패해 데모 모드로 실행 중이에요. firebase-config.js 설정을 확인해 주세요.';
    }
  }

  /* ---------------- 초기화 ---------------- */
  async function init() {
    state = readLocal();
    if (!state) {
      state = seedState();
      safeSet(localStorage, STATE_KEY, JSON.stringify(state));
    }

    if ('BroadcastChannel' in window) {
      try {
        channel = new BroadcastChannel(CHANNEL_NAME);
        channel.onmessage = function (e) {
          const data = e.data || {};
          if (data.type === 'state' && data.tab !== tabId) pullFromStorage(data.rev);
        };
      } catch (e) { channel = null; }
    }
    window.addEventListener('storage', function (e) {
      if (e.key === STATE_KEY && e.newValue) {
        try {
          const next = JSON.parse(e.newValue);
          if (next && next.rev > state.rev) { state = next; emit({ remote: true }); }
        } catch (err) {}
      }
    });

    await initRemote();
    return state;
  }

  function subscribe(fn) { listeners.add(fn); return function () { listeners.delete(fn); }; }
  function onTyping(fn) { typingListeners.add(fn); return function () { typingListeners.delete(fn); }; }

  return {
    APP_VERSION: APP_VERSION,
    init: init,
    subscribe: subscribe,
    onTyping: onTyping,
    get state() { return state; },
    mode: function () { return remote ? 'firebase' : 'demo'; },
    remoteNotice: function () { return remoteNotice; },
    tabId: function () { return tabId; },
    // 세션
    myId: myId,
    me: me,
    logout: logout,
    // 조회
    getRoom: getRoom,
    roomMembers: roomMembers,
    otherMember: otherMember,
    roomTitle: roomTitle,
    roomSub: roomSub,
    messagesOf: messagesOf,
    lastMessage: lastMessage,
    previewOf: previewOf,
    unreadCount: unreadCount,
    totalUnread: totalUnread,
    unreadForMessage: unreadForMessage,
    pinnedMessage: pinnedMessage,
    photos: photos,
    photosOfRoom: photosOfRoom,
    // 액션
    joinFamily: joinFamily,
    updateProfile: updateProfile,
    changeInviteCode: changeInviteCode,
    setAutoReply: setAutoReply,
    autoReplyOn: autoReplyOn,
    getDirectRoom: getDirectRoom,
    markRead: markRead,
    sendMessage: sendMessage,
    deleteMessage: deleteMessage,
    pinMessage: pinMessage,
    unpin: unpin,
    // 포맷
    fmtTime: fmtTime,
    fmtDateDivider: fmtDateDivider,
    fmtListTime: fmtListTime,
    fmtShortDate: fmtShortDate,
    sameDay: sameDay
  };
})();
