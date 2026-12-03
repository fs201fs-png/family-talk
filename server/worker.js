/* =========================================================
   가족톡 웹 푸시 발신 Worker  (family-talk-push)
   ---------------------------------------------------------
   표준 Web Push (RFC 8030) · VAPID (RFC 8292, ES256) · aes128gcm (RFC 8291/8188)
   추가 과금 없음: Cloudflare Workers 무료 플랜 + KV 무료 한도 안에서만 동작한다.

   엔드포인트
     GET  /                     상태 확인
     POST /api/subscribe        기기 구독 저장  {familyId, memberId, memberName, deviceId, subscription}
     POST /api/unsubscribe      기기 구독 삭제  {familyId, deviceId}
     POST /api/notify           가족 알림 발송  {familyId, fromDeviceId, title, body, url, tag, roomId}
     POST /api/token            (진단) 이 기기 구독 확인 {familyId, deviceId}

   저장 구조 (KV)
     d:{familyId}:{deviceId} -> {memberId, memberName, subscription:{endpoint, keys:{p256dh, auth}}, updatedAt}
   ========================================================= */

const enc = new TextEncoder();

const ALLOWED_ORIGINS = [
  'https://fs201fs-png.github.io',
  'https://family-talk.201fs.workers.dev',
  'http://localhost:8080',
  'http://127.0.0.1:8080'
];

const MAX_DEVICES_PER_FAMILY = 40;

/* ---------------- 인코딩 유틸 ---------------- */
function b64uToBytes(s) {
  s = String(s || '').replace(/-/g, '+').replace(/_/g, '/').trim();
  const pad = s.length % 4 ? 4 - (s.length % 4) : 0;
  const bin = atob(s + '='.repeat(pad));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function bytesToB64u(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = '';
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function concat() {
  const parts = Array.prototype.slice.call(arguments);
  let len = 0;
  parts.forEach(function (p) { len += p.length; });
  const out = new Uint8Array(len);
  let at = 0;
  parts.forEach(function (p) { out.set(p, at); at += p.length; });
  return out;
}
function textBytes(s) { return enc.encode(String(s)); }

/* ---------------- VAPID (RFC 8292) ---------------- */
/* 개인키(base64url, 32바이트) → ES256 서명용 CryptoKey (캐시) */
let vapidKeyCache = null;
let vapidJwk = null;

function jwkFromPrivate(privB64u, pubB64u) {
  const pub = b64uToBytes(pubB64u);
  if (pub.length !== 65 || pub[0] !== 4) throw new Error('invalid vapid public key');
  return {
    kty: 'EC',
    crv: 'P-256',
    d: privB64u,
    x: bytesToB64u(pub.slice(1, 33)),
    y: bytesToB64u(pub.slice(33, 65)),
    ext: true
  };
}

async function getVapidKey(env) {
  if (vapidKeyCache) return vapidKeyCache;
  vapidJwk = jwkFromPrivate(env.VAPID_PRIVATE, env.VAPID_PUBLIC);
  vapidKeyCache = await crypto.subtle.importKey(
    'jwk', vapidJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']
  );
  return vapidKeyCache;
}

const jwtCache = new Map();   // aud -> { jwt, exp }

async function vapidJwt(env, aud) {
  const now = Math.floor(Date.now() / 1000);
  const hit = jwtCache.get(aud);
  if (hit && hit.exp - now > 3600) return hit.jwt;

  const header = bytesToB64u(textBytes(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const exp = now + 12 * 3600;
  const body = bytesToB64u(textBytes(JSON.stringify({
    aud: aud,
    exp: exp,
    sub: env.VAPID_SUBJECT || 'mailto:201fs@naver.com'
  })));
  const signingInput = header + '.' + body;
  const key = await getVapidKey(env);
  const sig = new Uint8Array(await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' }, key, textBytes(signingInput)
  ));
  const jwt = signingInput + '.' + bytesToB64u(sig);
  jwtCache.set(aud, { jwt: jwt, exp: exp });
  return jwt;
}

/* ---------------- aes128gcm 페이로드 암호화 (RFC 8291) ---------------- */
async function encryptPayload(uaPublicBytes, authSecret, plaintext) {
  const asKeys = await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']
  );
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', asKeys.publicKey));
  const uaKey = await crypto.subtle.importKey(
    'raw', uaPublicBytes, { name: 'ECDH', namedCurve: 'P-256' }, false, []
  );
  const ecdhSecret = new Uint8Array(await crypto.subtle.deriveBits(
    { name: 'ECDH', public: uaKey }, asKeys.privateKey, 256
  ));

  // IKM = HKDF(salt=auth_secret, ikm=ecdh_secret, info="WebPush: info\0" || ua_public || as_public, 32)
  const ecdhKey = await crypto.subtle.importKey('raw', ecdhSecret, { name: 'HKDF' }, false, ['deriveBits']);
  const ikm = new Uint8Array(await crypto.subtle.deriveBits({
    name: 'HKDF',
    hash: 'SHA-256',
    salt: authSecret,
    info: concat(textBytes('WebPush: info\0'), uaPublicBytes, asPublic)
  }, ecdhKey, 256));

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const ikmKey = await crypto.subtle.importKey('raw', ikm, { name: 'HKDF' }, false, ['deriveBits']);
  const cek = new Uint8Array(await crypto.subtle.deriveBits({
    name: 'HKDF', hash: 'SHA-256', salt: salt, info: textBytes('Content-Encoding: aes128gcm\0')
  }, ikmKey, 128));
  const nonce = new Uint8Array(await crypto.subtle.deriveBits({
    name: 'HKDF', hash: 'SHA-256', salt: salt, info: textBytes('Content-Encoding: nonce\0')
  }, ikmKey, 96));

  const aesKey = await crypto.subtle.importKey('raw', cek, { name: 'AES-GCM' }, false, ['encrypt']);
  const record = concat(plaintext, new Uint8Array([2]));   // 0x02 = 마지막 레코드 구분자
  const ct = new Uint8Array(await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: nonce, tagLength: 128 }, aesKey, record
  ));

  // 레코드 헤더: salt(16) | rs(4, big-endian) | idlen(1) | keyid(65 = as_public)
  const rs = 4096;
  const header = new Uint8Array(16 + 4 + 1 + 65);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, rs, false);
  header[20] = 65;
  header.set(asPublic, 21);
  return concat(header, ct);
}

/* ---------------- 푸시 발송 ---------------- */
async function sendOne(env, sub, payloadStr, opts) {
  if (!sub || !sub.endpoint || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) {
    return { status: 0, error: 'invalid subscription' };
  }
  const url = new URL(sub.endpoint);
  const aud = url.origin;
  const jwt = await vapidJwt(env, aud);
  const body = await encryptPayload(
    b64uToBytes(sub.keys.p256dh),
    b64uToBytes(sub.keys.auth),
    textBytes(payloadStr)
  );
  const headers = {
    'Authorization': 'vapid t=' + jwt + ', k=' + env.VAPID_PUBLIC,
    'Content-Encoding': 'aes128gcm',
    'Content-Type': 'application/octet-stream',
    'TTL': String((opts && opts.ttl) || 86400),
    'Urgency': (opts && opts.urgency) || 'high'
  };
  const res = await fetch(sub.endpoint, { method: 'POST', headers: headers, body: body });
  let text = '';
  try { text = (await res.text()).slice(0, 300); } catch (e) {}
  return { status: res.status, body: text };
}

/* ---------------- KV 도우미 ---------------- */
function deviceKey(familyId, deviceId) { return 'd:' + familyId + ':' + deviceId; }

async function readIndex(env, familyId) {
  const raw = await env.PUSH_KV.get('i:' + familyId);
  if (!raw) return null;
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter(function (v) { return typeof v === 'string'; }) : [];
  } catch (e) { return null; }
}

async function writeIndex(env, familyId, ids) {
  await env.PUSH_KV.put('i:' + familyId, JSON.stringify(ids.slice(0, MAX_DEVICES_PER_FAMILY)));
}

/* 장치 id 목록 — 색인을 먼저 보고, 없으면 KV 목록으로 복구한다 */
async function listDevices(env, familyId) {
  const idx = await readIndex(env, familyId);
  if (idx) return idx;
  const out = [];
  let cursor = undefined;
  for (let i = 0; i < 5; i++) {
    const page = await env.PUSH_KV.list({ prefix: 'd:' + familyId + ':', limit: 1000, cursor: cursor });
    for (const k of page.keys) out.push(k.name.split(':').slice(2).join(':'));
    if (page.list_complete) break;
    cursor = page.cursor;
  }
  return out;
}

/* ---------------- 요청 처리 ---------------- */
function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  const allow = ALLOWED_ORIGINS.indexOf(origin) >= 0 ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}

function json(data, status, request) {
  const h = Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, corsHeaders(request));
  return new Response(JSON.stringify(data), { status: status || 200, headers: h });
}

function cleanId(s, max) {
  const v = String(s || '').replace(/[^A-Za-z0-9._-]/g, '');
  return v.slice(0, max || 80);
}
function cleanText(s, max) {
  return String(s || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max || 120);
}

async function handleSubscribe(request, env, body) {
  const familyId = cleanId(body.familyId);
  const deviceId = cleanId(body.deviceId);
  const memberId = cleanId(body.memberId);
  const memberName = cleanText(body.memberName, 20);
  const sub = body.subscription || {};
  if (!familyId || !deviceId) return json({ ok: false, error: 'familyId/deviceId required' }, 400, request);
  if (!sub.endpoint || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) {
    return json({ ok: false, error: 'subscription required' }, 400, request);
  }
  if (!/^https:\/\//.test(sub.endpoint)) return json({ ok: false, error: 'bad endpoint' }, 400, request);

  const existing = await listDevices(env, familyId);
  const key = deviceKey(familyId, deviceId);
  if (existing.indexOf(deviceId) < 0 && existing.length >= MAX_DEVICES_PER_FAMILY) {
    return json({ ok: false, error: 'too many devices' }, 429, request);
  }

  const value = {
    memberId: memberId,
    memberName: memberName,
    endpoint: sub.endpoint,
    keys: { p256dh: String(sub.keys.p256dh), auth: String(sub.keys.auth) },
    ua: cleanText(request.headers.get('User-Agent'), 120),
    updatedAt: Date.now()
  };
  await env.PUSH_KV.put(key, JSON.stringify(value));
  const ids = (await listDevices(env, familyId)).filter(function (v) { return v !== deviceId; });
  ids.push(deviceId);
  await writeIndex(env, familyId, ids);
  return json({ ok: true, familyId: familyId, deviceId: deviceId }, 200, request);
}

async function handleUnsubscribe(request, env, body) {
  const familyId = cleanId(body.familyId);
  const deviceId = cleanId(body.deviceId);
  if (!familyId || !deviceId) return json({ ok: false, error: 'familyId/deviceId required' }, 400, request);
  await env.PUSH_KV.delete(deviceKey(familyId, deviceId));
  const ids = (await listDevices(env, familyId)).filter(function (v) { return v !== deviceId; });
  await writeIndex(env, familyId, ids);
  return json({ ok: true }, 200, request);
}

async function handleNotify(request, env, body) {
  const familyId = cleanId(body.familyId);
  const fromDeviceId = cleanId(body.fromDeviceId);
  if (!familyId) return json({ ok: false, error: 'familyId required' }, 400, request);

  const title = cleanText(body.title, 60) || '가족톡';
  const text = cleanText(body.body, 160);
  const url = String(body.url || './').slice(0, 300);
  const tag = cleanText(body.tag, 40);
  const roomId = cleanText(body.roomId, 60);

  const ids = await listDevices(env, familyId);
  const targets = [];
  for (const deviceId of ids) {
    if (fromDeviceId && deviceId === fromDeviceId) continue;   // 보낸 기기에는 알리지 않는다
    const k = deviceKey(familyId, deviceId);
    const raw = await env.PUSH_KV.get(k);
    if (!raw) continue;
    let rec = null;
    try { rec = JSON.parse(raw); } catch (e) { continue; }
    if (!rec || !rec.endpoint) continue;
    targets.push({ key: k, deviceId: deviceId, rec: rec });
  }

  const payload = JSON.stringify({
    title: title,
    body: text,
    url: url,
    tag: tag || ('ft-' + Date.now()),
    roomId: roomId,
    ts: Date.now()
  });

  let sent = 0;
  const failed = [];
  const stale = [];

  const chunk = 10;
  for (let i = 0; i < targets.length; i += chunk) {
    const part = targets.slice(i, i + chunk);
    const results = await Promise.all(part.map(async function (t) {
      try {
        const r = await sendOne(env, { endpoint: t.rec.endpoint, keys: t.rec.keys }, payload, {});
        return { key: t.key, status: r.status, body: r.body };
      } catch (e) {
        return { key: t.key, status: 0, body: String(e && e.message || e) };
      }
    }));
    for (const r of results) {
      if (r.status >= 200 && r.status < 300) sent++;
      else if (r.status === 404 || r.status === 410) stale.push(r.key);
      else failed.push({ status: r.status, body: r.body });
    }
  }

  // 만료된 구독(404/410)은 지운다
  if (stale.length) {
    const staleIds = stale.map(function (k) { return k.split(':').slice(2).join(':'); });
    for (const k of stale) {
      try { await env.PUSH_KV.delete(k); } catch (e) {}
    }
    const left = ids.filter(function (id) { return staleIds.indexOf(id) < 0; });
    try { await writeIndex(env, familyId, left); } catch (e) {}
  }

  return json({
    ok: true,
    devices: targets.length,
    sent: sent,
    stale: stale.length,
    failed: failed.slice(0, 3)
  }, 200, request);
}

async function handleToken(request, env, body) {
  const familyId = cleanId(body.familyId);
  const deviceId = cleanId(body.deviceId);
  if (!familyId || !deviceId) return json({ ok: false, error: 'familyId/deviceId required' }, 400, request);
  const raw = await env.PUSH_KV.get(deviceKey(familyId, deviceId));
  if (!raw) return json({ ok: true, registered: false }, 200, request);
  let rec = {};
  try { rec = JSON.parse(raw); } catch (e) {}
  return json({
    ok: true,
    registered: true,
    memberId: rec.memberId || '',
    memberName: rec.memberName || '',
    endpointHost: (() => { try { return new URL(rec.endpoint).host; } catch (e) { return ''; } })(),
    updatedAt: rec.updatedAt || 0
  }, 200, request);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }

    if (request.method === 'GET' && (url.pathname === '/' || url.pathname === '/health')) {
      return json({
        ok: true,
        service: 'family-talk-push',
        vapidPublicKey: env.VAPID_PUBLIC,
        time: new Date().toISOString()
      }, 200, request);
    }

    if (request.method !== 'POST') {
      return json({ ok: false, error: 'method not allowed' }, 405, request);
    }

    let body = {};
    try {
      body = await request.json();
    } catch (e) {
      return json({ ok: false, error: 'invalid json' }, 400, request);
    }

    try {
      if (url.pathname === '/api/subscribe') return await handleSubscribe(request, env, body);
      if (url.pathname === '/api/unsubscribe') return await handleUnsubscribe(request, env, body);
      if (url.pathname === '/api/notify') return await handleNotify(request, env, body);
      if (url.pathname === '/api/token') return await handleToken(request, env, body);
    } catch (e) {
      return json({ ok: false, error: String(e && e.message || e) }, 500, request);
    }

    return json({ ok: false, error: 'not found' }, 404, request);
  }
};
