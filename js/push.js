/* =========================================================
   가족톡 웹 푸시 (알림)
   ---------------------------------------------------------
   앱이 꺼져 있어도 가족 메시지를 휴대폰 알림으로 받는다.
   · 표준 Web Push (VAPID + aes128gcm) — 추가 설치·과금 없음
   · 구독 정보는 family-talk-push Worker의 KV에 기기별로 저장되고,
     메시지를 보낸 기기는 자기 자신을 빼고 가족 기기들에 알림을 요청한다.
   ========================================================= */
window.FTPush = (function () {
  'use strict';

  const WORKER = 'https://family-talk-push.201fs.workers.dev';
  const VAPID_PUBLIC = 'BLqWZQyu_PitwJfJHt7-q5Rr_Si-oQTOQuus8uqCC6etn6q8kPmP2AVcOodSftahOkA9GOiIr1H4cIvG40NxEsE';
  const DEVICE_KEY = 'familytalk.device.v1';

  let ctx = { familyId: null, memberId: null, name: '' };
  let registering = null;
  let lastSent = { id: null, at: 0 };

  /* ---------------- 유틸 ---------------- */
  function b64uToBytes(s) {
    const pad = '='.repeat((4 - (String(s).length % 4)) % 4);
    const b = String(s).replace(/-/g, '+').replace(/_/g, '/') + pad;
    const raw = atob(b);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  function supported() {
    return typeof navigator !== 'undefined' &&
      'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  }

  function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function isStandalone() {
    try {
      return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
        window.navigator.standalone === true;
    } catch (e) { return false; }
  }

  function deviceId() {
    let id = null;
    try { id = localStorage.getItem(DEVICE_KEY); } catch (e) {}
    if (!id) {
      id = 'dev_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      try { localStorage.setItem(DEVICE_KEY, id); } catch (e) {}
    }
    return id;
  }

  function setContext(next) {
    const prev = ctx.familyId;
    ctx = {
      familyId: (next && next.familyId) || null,
      memberId: (next && next.memberId) || null,
      name: (next && next.name) || ''
    };
    // 가족방이 바뀌면 구독 정보를 새 가족방 기준으로 다시 올린다
    if (ctx.familyId && (!prev || prev !== ctx.familyId)) syncRegistration();
  }

  function permission() {
    if (!supported()) return 'unsupported';
    return Notification.permission;   // 'default' | 'granted' | 'denied'
  }

  function isSubscribed() {
    return !!(registering && registering.subscribed);
  }

  /* ---------------- 서비스 워커 / 구독 ---------------- */
  async function registerSW() {
    if (!('serviceWorker' in navigator)) throw new Error('no service worker');
    const reg = await navigator.serviceWorker.register('sw.js');
    try { await navigator.serviceWorker.ready; } catch (e) {}
    return reg;
  }

  async function subscribe(reg) {
    const existing = await reg.pushManager.getSubscription();
    if (existing) return existing;
    return reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: b64uToBytes(VAPID_PUBLIC)
    });
  }

  async function postJSON(path, data) {
    const res = await fetch(WORKER + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('worker ' + res.status);
    return res.json();
  }

  /* 현재 구독을 Worker에 기기로 등록한다 */
  async function saveSubscription(sub) {
    if (!ctx.familyId || !sub) return null;
    const raw = sub.toJSON ? sub.toJSON() : sub;
    return postJSON('/api/subscribe', {
      familyId: ctx.familyId,
      memberId: ctx.memberId,
      memberName: ctx.name,
      deviceId: deviceId(),
      subscription: { endpoint: raw.endpoint, keys: raw.keys }
    });
  }

  /* 알림 권한이 이미 있으면 조용히 구독을 맞춰 둔다 (앱을 열 때마다 호출) */
  async function syncRegistration() {
    if (!supported() || !ctx.familyId) return false;
    if (permission() !== 'granted') return false;
    try {
      const reg = await registerSW();
      const sub = await subscribe(reg);
      await saveSubscription(sub);
      registering = { subscribed: true, at: Date.now() };
      return true;
    } catch (err) {
      console.warn('[가족톡] 푸시 구독 확인 실패', err && err.message);
      registering = { subscribed: false, error: String(err && err.message || err) };
      return false;
    }
  }

  /* 사용자가 '알림 켜기'를 눌렀을 때 */
  async function enable() {
    if (!supported()) {
      return { ok: false, error: isIOS() && !isStandalone()
        ? '아이폰은 홈 화면에 추가한 뒤에 알림을 켤 수 있어요.'
        : '이 브라우저는 알림을 지원하지 않아요.' };
    }
    if (!ctx.familyId) return { ok: false, error: '가족방 연결을 기다리는 중이에요. 잠시 뒤 다시 눌러 주세요.' };

    let perm = Notification.permission;
    if (perm === 'default') {
      try { perm = await Notification.requestPermission(); } catch (e) { perm = 'denied'; }
    }
    if (perm === 'denied') {
      return { ok: false, error: isIOS()
        ? '알림이 꺼져 있어요. 설정 > 가족톡 > 알림에서 허용해 주세요.'
        : '브라우저 설정에서 이 사이트의 알림을 허용해 주세요.' };
    }
    if (perm !== 'granted') return { ok: false, error: '알림 권한이 필요해요.' };

    try {
      const reg = await registerSW();
      const sub = await subscribe(reg);
      const saved = await saveSubscription(sub);
      registering = { subscribed: true, at: Date.now() };
      return { ok: true, saved: saved };
    } catch (err) {
      const msg = String(err && err.message || err);
      registering = { subscribed: false, error: msg };
      if (/permission denied/i.test(msg)) return { ok: false, error: '알림 권한이 필요해요.' };
      if (/push service/i.test(msg)) return { ok: false, error: '이 브라우저에서는 알림을 켤 수 없어요.' };
      return { ok: false, error: '알림을 켜지 못했어요. 잠시 뒤 다시 시도해 주세요.' };
    }
  }

  /* 알림 끄기 */
  async function disable() {
    try {
      const reg = await registerSW();
      const sub = await reg.pushManager.getSubscription();
      if (sub) await sub.unsubscribe();
    } catch (e) {}
    if (ctx.familyId) {
      try { await postJSON('/api/unsubscribe', { familyId: ctx.familyId, deviceId: deviceId() }); } catch (e) {}
    }
    registering = { subscribed: false, at: Date.now() };
    return { ok: true };
  }

  /* ---------------- 알림 발송 요청 ---------------- */
  function messagePreview(msg) {
    if (!msg) return '';
    if (msg.deleted) return '';
    if (msg.type === 'photo') return '📷 사진';
    if (msg.type === 'sticker') return '이모티콘';
    if (msg.type === 'file') return '📎 파일' + (msg.file && msg.file.name ? ' · ' + msg.file.name : '');
    if (msg.type === 'link') return msg.text ? '🔗 ' + msg.text : '🔗 링크';
    if (msg.type === 'pay') return '💰 ' + (msg.text || '페이 기록');
    if (msg.type === 'baemin') return '🛵 ' + (msg.text || '배민 주문');
    if (msg.type === 'travel') return '🧭 여행 코스';
    return String(msg.text || '').slice(0, 120);
  }

  function sendPush(payload) {
    // 보내는 사람은 알림을 켜 두지 않아도 된다 (받는 가족 기기들에만 필요)
    if (!ctx.familyId || typeof fetch !== 'function') return Promise.resolve(null);
    return fetch(WORKER + '/api/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({
        familyId: ctx.familyId,
        fromDeviceId: deviceId()
      }, payload)),
      keepalive: true
    }).then(function (res) {
      if (!res.ok) throw new Error('worker ' + res.status);
      return res.json();
    }).catch(function (err) {
      console.warn('[가족톡] 알림 발송 실패', err && err.message);
      return null;
    });
  }

  /* 메시지를 보냈을 때: 내 기기를 뺀 가족 기기들에 알림 */
  function notify(msg, room) {
    try {
      if (!msg || !room) return;
      if (!ctx.familyId || typeof fetch !== 'function') return;
      const others = (room.memberIds || []).filter(function (id) { return id !== ctx.memberId; });
      if (!others.length) return;
      if (lastSent.id === msg.id && Date.now() - lastSent.at < 3000) return;
      lastSent = { id: msg.id, at: Date.now() };
      sendPush({
        title: ctx.name || '가족톡',
        body: messagePreview(msg),
        roomId: room.id,
        tag: 'ft:' + room.id,
        url: './?room=' + encodeURIComponent(room.id)
      });
    } catch (e) {}
  }

  /* 공지를 고정했을 때 */
  function notice(room, text) {
    try {
      if (!room || !ctx.familyId || typeof fetch !== 'function') return;
      sendPush({
        title: '📌 ' + (ctx.name || '가족') + '님의 공지',
        body: String(text || '').slice(0, 120),
        roomId: room.id,
        tag: 'ft-notice:' + room.id,
        url: './?room=' + encodeURIComponent(room.id)
      });
    } catch (e) {}
  }

  function status() {
    if (!supported()) return 'unsupported';
    return Notification.permission;
  }

  return {
    setContext: setContext,
    enable: enable,
    disable: disable,
    syncRegistration: syncRegistration,
    notify: notify,
    notice: notice,
    status: status,
    permission: permission,
    isSupported: supported,
    isIOS: isIOS,
    isStandalone: isStandalone,
    deviceId: deviceId,
    workerUrl: WORKER,
    vapidPublicKey: VAPID_PUBLIC
  };
})();
