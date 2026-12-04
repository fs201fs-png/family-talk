/* 가족톡 서비스 워커 — 홈 화면 설치 · 오프라인 열람 · 웹 푸시 알림 */
const CACHE = 'family-talk-v24';
/* 안 읽은 톡 개수(방별)를 담아 두는 아주 작은 저장소 — 알림/아이콘 숫자 배지용 */
const BADGE_CACHE = 'family-talk-badge-v1';
const BADGE_URL = '/__ft_badge__';
const CORE = [
  './',
  './index.html',
  './css/styles.css',
  './js/stickers.js',
  './js/store.js',
  './js/push.js',
  './js/firebase-sync.js',
  './js/app.js',
  './firebase-config.js',
  './data/courses.json',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './assets/photos/dinner.jpg',
  './assets/photos/snow.jpg',
  './assets/photos/cake.jpg',
  './assets/photos/puppy.jpg'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(CORE).catch(function () { /* 일부 파일이 없어도 설치는 진행 */ });
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        // 안 읽은 톡 배지 저장소는 새 버전이 깔려도 지우지 않는다
        if (key !== CACHE && key !== BADGE_CACHE) return caches.delete(key);
        return null;
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

/* ---------------- 안 읽은 톡 배지 ---------------- */
function emptyBadge() { return { rooms: {}, total: 0, badge: false }; }

function badgeTotal(rooms) {
  let total = 0;
  const map = rooms || {};
  Object.keys(map).forEach(function (key) {
    const n = Number(map[key]) || 0;
    if (n > 0) total += n;
  });
  return total;
}

async function readBadge() {
  try {
    const cache = await caches.open(BADGE_CACHE);
    const res = await cache.match(BADGE_URL);
    if (!res) return emptyBadge();
    const data = await res.json();
    const rooms = (data && data.rooms) || {};
    return { rooms: rooms, total: badgeTotal(rooms), badge: !!(data && data.badge) };
  } catch (e) {
    return emptyBadge();
  }
}

async function writeBadge(state) {
  const rooms = (state && state.rooms) || {};
  const total = badgeTotal(rooms);
  // 페이지가 알려 준 '이 기기에서 숫자 배지를 쓸 수 있는지'를 함께 저장한다
  const badge = !!(state && state.badge);
  try {
    const cache = await caches.open(BADGE_CACHE);
    await cache.put(BADGE_URL, new Response(JSON.stringify({ rooms: rooms, total: total, badge: badge }), {
      headers: { 'Content-Type': 'application/json' }
    }));
  } catch (e) { /* 저장이 안 되면 배지만 잠깐 빗나갈 뿐 알림은 그대로 */ }
  return { rooms: rooms, total: total, badge: badge };
}

/* 홈 화면 앱 아이콘의 숫자 배지.
   페이지가 '이 기기에서 쓸 수 있다'고 알려 온 경우에만 부른다 —
   배지 API 가 없는 환경(헤드리스 브라우저 등)에서 호출하면 브라우저가 멈추는 경우가 있어서다. */
async function applyAppBadge(count, state) {
  if (!state || state.badge !== true) return;
  const n = Math.max(0, Math.floor(Number(count) || 0));
  const nav = self.navigator;
  if (!nav) return;
  try {
    if (n > 0) {
      if (typeof nav.setAppBadge === 'function') await nav.setAppBadge(n);
    } else if (typeof nav.clearAppBadge === 'function') {
      await nav.clearAppBadge();
    } else if (typeof nav.setAppBadge === 'function') {
      await nav.setAppBadge(0);
    }
  } catch (e) { /* 배지 미지원 */ }
}

/* 푸시가 올 때마다 그 방의 안 읽은 개수를 +1 */
async function bumpBadge(roomId) {
  const state = await readBadge();
  const key = roomId || 'family';
  state.rooms[key] = (Number(state.rooms[key]) || 0) + 1;
  const saved = await writeBadge(state);
  await applyAppBadge(saved.total, saved);
  return saved;
}

/* 앱이 알려 준 값(전체·방별 개수)으로 배지를 맞춘다 */
async function syncBadge(data) {
  const d = data || {};
  const state = await readBadge();
  if (typeof d.badge === 'boolean') state.badge = d.badge;
  if (d.rooms && typeof d.rooms === 'object') {
    const next = {};
    Object.keys(d.rooms).forEach(function (key) {
      const n = Math.floor(Number(d.rooms[key]) || 0);
      if (n > 0) next[key] = n;
    });
    state.rooms = next;
  } else if (d.roomId) {
    const n = Math.max(0, Math.floor(Number(d.count) || 0));
    if (n > 0) state.rooms[d.roomId] = n;
    else delete state.rooms[d.roomId];
  } else {
    const n = Math.max(0, Math.floor(Number(d.count) || 0));
    state.rooms = n > 0 ? { all: n } : {};
  }
  const saved = await writeBadge(state);
  await applyAppBadge(saved.total, saved);
  return saved;
}

/* 그 방(또는 전체)의 배지를 지운다 */
async function clearBadge(roomId) {
  const state = await readBadge();
  if (roomId) delete state.rooms[roomId];
  else state.rooms = {};
  const saved = await writeBadge(state);
  await applyAppBadge(saved.total, saved);
  return saved;
}

/* ---------------- 웹 푸시 수신 ---------------- */
/* 푸시 한 건 처리 — 배지 누적 → 알림 표시. notify 를 넘기면 그 함수로 띄운다(검사용). */
async function handlePush(data, notify) {
  const d = data || {};
  const roomId = d.roomId || '';
  const badge = await bumpBadge(roomId);
  const total = badge.total;
  const baseTitle = d.title || '가족톡';
  const title = total >= 2 ? baseTitle + ' (' + total + '개)' : baseTitle;
  const target = d.url || './';
  const options = {
    body: d.body || '새 메시지가 도착했어요',
    icon: './icons/icon-192.png',
    badge: './icons/icon-192.png',
    tag: d.tag || 'family-talk',
    renotify: true,
    silent: false,
    vibrate: [250, 100, 250],
    timestamp: d.ts || Date.now(),
    lang: 'ko',
    data: {
      url: target,
      roomId: roomId,
      unread: total,
      roomUnread: badge.rooms[roomId || 'family'] || 0
    }
  };

  const show = typeof notify === 'function'
    ? notify
    : function (t, o) { return self.registration.showNotification(t, o); };
  await show(title, options);
  return { title: title, options: options, badge: badge };
}

self.addEventListener('push', function (event) {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    try { data = { body: event.data ? event.data.text() : '' }; } catch (e2) { data = {}; }
  }

  event.waitUntil((async function () {
    try {
      await handlePush(data);
    } catch (err) {
      // 알림 표시가 실패해도 앱이 열려 있는 기기에는 새 소식을 알린다
      try {
        await self.registration.showNotification(data.title || '가족톡', {
          body: data.body || '새 메시지가 도착했어요',
          icon: './icons/icon-192.png',
          badge: './icons/icon-192.png',
          tag: data.tag || 'family-talk',
          renotify: true,
          silent: false,
          vibrate: [250, 100, 250],
          data: { url: data.url || './', roomId: data.roomId || '' }
        });
      } catch (e2) {}
    }

    const target = data.url || './';
    try {
      const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      all.forEach(function (client) {
        try { client.postMessage({ type: 'ft-push', roomId: data.roomId || '', url: target }); } catch (e) {}
      });
    } catch (e) {}
  })());
});

/* ---------------- 알림을 눌렀을 때 ---------------- */
self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  const data = event.notification.data || {};
  const target = data.url || './';
  const roomId = data.roomId || '';

  event.waitUntil((async function () {
    // 그 방을 열었으니 그 방의 안 읽은 개수는 지운다
    try { await clearBadge(roomId); } catch (e) {}

    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of all) {
      if (client.url.indexOf(self.registration.scope) === 0) {
        try {
          await client.focus();
          client.postMessage({ type: 'ft-open', roomId: roomId, url: target });
          client.postMessage({ type: 'ft-clear-badge', roomId: roomId });
          return;
        } catch (e) { /* 다음 창으로 */ }
      }
    }
    if (self.clients.openWindow) {
      try { await self.clients.openWindow(target); return; } catch (e) {}
    }
    await self.clients.openWindow('./');
  })());
});

/* ---------------- 앱(클라이언트)이 보내는 배지 동기화 ---------------- */
self.addEventListener('message', function (event) {
  const d = (event && event.data) || {};
  if (d.type !== 'ft-sync-badge' && d.type !== 'ft-clear-badge') return;
  const job = (async function () {
    try {
      if (d.type === 'ft-sync-badge') await syncBadge(d);
      else await clearBadge(d.roomId || '');
    } catch (e) {}
  })();
  if (event.waitUntil) event.waitUntil(job);
});

/* ---------------- 캐시 ---------------- */
self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    // 공유 시트로 열린 './index.html?share_text=...' 처럼 쿼리가 붙은 이동 요청도
    // 그대로 네트워크로 보낸다 (쿼리는 앱이 읽어서 처리하고, 오프라인이면 앱 껍데기를 돌려준다)
    event.respondWith(
      fetch(req).then(function (res) {
        const copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put('./index.html', copy); });
        return res;
      }).catch(function () {
        return caches.match('./index.html');
      })
    );
    return;
  }

  // 실행 설정은 네트워크 우선 — 새 Firebase 설정이 예전 캐시에 가려지지 않게 한다
  if (url.pathname.slice(-18) === 'firebase-config.js') {
    event.respondWith(
      fetch(req).then(function (res) {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(req);
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(function (cached) {
      if (cached) {
        fetch(req).then(function (res) {
          if (res && res.status === 200) caches.open(CACHE).then(function (c) { c.put(req, res.clone()); });
        }).catch(function () {});
        return cached;
      }
      return fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match('./index.html');
      });
    })
  );
});
