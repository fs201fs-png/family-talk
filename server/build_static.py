#!/usr/bin/env python3
"""family-talk 정적 프런트엔드를 Cloudflare Worker 한 개로 묶는다.

각 파일을 gzip → base64 로 품고, 요청 때 DecompressionStream 으로 풀어서 돌려준다.
(Cloudflare 는 Worker 응답의 Content-Encoding 을 그대로 전달하지 않고 스스로 압축하므로,
 미리 압축한 바이트를 그대로 보내면 브라우저가 깨진 글자를 받는다.)
"""
import base64, gzip, json, os, sys

SRC = '/workspace/family-talk'
OUT = '/workspace/work/family-push/worker_static.js'

FILES = [
    ('/', 'index.html', 'text/html; charset=utf-8'),
    ('/index.html', 'index.html', 'text/html; charset=utf-8'),
    ('/css/styles.css', 'css/styles.css', 'text/css; charset=utf-8'),
    ('/js/app.js', 'js/app.js', 'application/javascript; charset=utf-8'),
    ('/js/store.js', 'js/store.js', 'application/javascript; charset=utf-8'),
    ('/js/push.js', 'js/push.js', 'application/javascript; charset=utf-8'),
    ('/js/stickers.js', 'js/stickers.js', 'application/javascript; charset=utf-8'),
    ('/js/firebase-sync.js', 'js/firebase-sync.js', 'application/javascript; charset=utf-8'),
    ('/firebase-config.js', 'firebase-config.js', 'application/javascript; charset=utf-8'),
    ('/sw.js', 'sw.js', 'application/javascript; charset=utf-8'),
    ('/manifest.webmanifest', 'manifest.webmanifest', 'application/manifest+json; charset=utf-8'),
    ('/data/courses.json', 'data/courses.json', 'application/json; charset=utf-8'),
    ('/icons/icon.svg', 'icons/icon.svg', 'image/svg+xml'),
    ('/icons/icon-192.png', 'icons/icon-192.png', 'image/png'),
    ('/icons/icon-512.png', 'icons/icon-512.png', 'image/png'),
    ('/icons/icon-maskable-512.png', 'icons/icon-maskable-512.png', 'image/png'),
    ('/assets/photos/cake.jpg', 'assets/photos/cake.jpg', 'image/jpeg'),
    ('/assets/photos/dinner.jpg', 'assets/photos/dinner.jpg', 'image/jpeg'),
    ('/assets/photos/puppy.jpg', 'assets/photos/puppy.jpg', 'image/jpeg'),
    ('/assets/photos/snow.jpg', 'assets/photos/snow.jpg', 'image/jpeg'),
]

HEAD = r'''/* =========================================================
   가족톡 (family-talk) — Cloudflare Worker 배포본
   정적 프런트엔드를 gzip/base64 로 품고 요청 때 풀어서 내려준다.
   원본: https://github.com/fs201fs-png/family-talk (main · gh-pages)
   ========================================================= */
const ASSETS = {
'''

TAIL = r'''
};

const decoded = new Map();

function toBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function inflate(b64) {
  const gz = toBytes(b64);
  const stream = new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function assetFor(path) {
  if (ASSETS[path]) return ASSETS[path];
  if (path.length > 1 && path.endsWith('/') && ASSETS[path + 'index.html']) return ASSETS[path + 'index.html'];
  return null;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method Not Allowed', { status: 405, headers: { 'Allow': 'GET, HEAD' } });
    }

    const path = url.pathname;
    let asset = assetFor(path);
    let status = 200;

    // 알 수 없는 주소는 앱 첫 화면으로 (확장자가 있는 요청은 404)
    if (!asset) {
      if (/\.[a-z0-9]+$/i.test(path)) {
        return new Response('Not Found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      }
      asset = ASSETS['/index.html'];
    }

    let body = decoded.get(asset.z);
    if (!body) {
      body = await inflate(asset.z);
      if (decoded.size < 40) decoded.set(asset.z, body);
    }

    const headers = {
      'Content-Type': asset.t,
      'Content-Length': String(body.length),
      'Cache-Control': asset.c,
      'X-Content-Type-Options': 'nosniff'
    };
    if (path === '/sw.js') {
      headers['Service-Worker-Allowed'] = '/';
      headers['Cache-Control'] = 'no-cache';
    }

    return new Response(request.method === 'HEAD' ? null : body, { status: status, headers: headers });
  }
};
'''


def main():
    entries = []
    for url, rel, ctype in FILES:
        raw = open(os.path.join(SRC, rel), 'rb').read()
        b64 = base64.b64encode(gzip.compress(raw, 9)).decode()
        nocache = rel in ('index.html', 'sw.js', 'firebase-config.js', 'js/app.js', 'js/store.js', 'js/push.js')
        cache = 'no-cache' if nocache else 'public, max-age=3600'
        entries.append('\t%s: {t: "%s", c: "%s", z: "%s"}' % (json.dumps(url), ctype, cache, b64))
    src = HEAD + ',\n'.join(entries) + TAIL
    open(OUT, 'w').write(src)
    print('wrote', OUT, 'size', round(len(src) / 1024, 1), 'KB')


if __name__ == '__main__':
    main()
