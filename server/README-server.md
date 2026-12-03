# 가족톡 웹 푸시 서버 (Cloudflare Worker)

- `worker.js` — 푸시 구독 저장/발송 API (`/api/subscribe`, `/api/send`, `/api/token`, 정적 파일 서빙)
- `build_static.py` — 프론트엔드 파일을 `worker_static.js` 번들로 묶는 스크립트
- `deploy_push.py` — Cloudflare에 배포하고 시크릿을 넣는 스크립트 (배포용 API 토큰 필요)

## 필요한 시크릿 (Worker environment secrets)
- `VAPID_PRIVATE` — Web Push VAPID 개인키(JWK)
- `VAPID_PUBLIC` — 같은 키의 공개키

원본 배포본의 키 값은 이 묶음에 포함되지 않았습니다. 자기 키를 만들어 쓰세요:
`npx web-push generate-vapid-keys`

## 필요한 바인딩
- KV namespace (구독 정보 저장) — `build_static.py`/`deploy_push.py`에서 이름 확인
