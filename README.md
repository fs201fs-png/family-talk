# 가족톡 💬 — 우리 가족만의 메신저 (PWA)

카카오톡을 닮은, **가족 초대코드로만 들어오는** 한국어 가족 메신저입니다.
설치형 웹앱(PWA)이라 홈 화면에 추가하면 앱처럼 열립니다.

- 체험용 초대코드: **`1234`** (설정에서 변경 가능)
- 데모 모드: 인터넷·서버 없이 바로 동작. 같은 브라우저의 **다른 탭**과 실시간으로 주고받습니다.
- Firebase 모드: `firebase-config.js` 에 무료 Firebase 키만 넣으면 **여러 스마트폰**에서 실시간 대화.
  → [FIREBASE_SETUP.md](FIREBASE_SETUP.md) (5분 가이드)

## 라이브 데모

- **https://fs201fs-png.github.io/family-talk/** (GitHub Pages)
- 스마트폰 브라우저로 열고 "홈 화면에 추가"하면 앱처럼 설치됩니다. (초대코드 `1234`)

## 바로 열어 보기

폴더를 웹 서버로 열면 됩니다. (서비스 워커·설치 기능은 `http://localhost` 또는 `https://` 에서 동작)

```bash
cd family-talk
python3 -m http.server 8080
# 브라우저에서 http://localhost:8080
```

## 무엇이 들어 있나

### 1. 가족 전용 보안 게이트
- 첫 화면에서 **가족 초대코드 + 내 이름 + 역할(아빠·엄마·아들·딸·할머니·할아버지/직접 입력)** 로 입장
- 코드가 틀리면 입장이 막히고 안내 문구가 뜹니다.
- 이미 등록된 이름으로 들어오면 그 프로필을 그대로 이어서 사용합니다.
- 설정에서 **초대코드 변경**, **가족 멤버 확인**, **내 이름·상태메시지 수정** 가능

### 2. 세 개의 탭
| 탭 | 내용 |
| --- | --- |
| **가족** | 내 프로필 카드, 가족 멤버 목록·상태메시지, 멤버별 **1:1 대화** 시작, 초대코드 복사 |
| **채팅** | 가족 단톡방 + 1:1 톡방 목록, 마지막 메시지·시간, **안 읽은 배지** |
| **앨범** | 채팅방에 올라온 가족 사진을 날짜별로 모아보기, 눌러서 크게 보기 |

### 3. 채팅방
- 텍스트 전송, **사진 첨부** (`<input type="file" accept="image/*">` → 캔버스로 1000px·JPEG 82% 리사이즈)
- **가족 이모티콘 8종** (직접 그린 SVG 캐릭터: 곰·토끼·고양이·병아리·강아지·판다·여우·파티곰)
- 말풍선을 **길게 누르면**(또는 마우스 오른쪽 클릭) **답장(인용)·공지 고정·복사·삭제**
- 상단 **공지 배너** (눌러서 원문으로 이동), 날짜 구분선, 읽음 숫자, `오전/오후 H:MM` 시간
- **실시간 동기화**: `BroadcastChannel` + `localStorage` → 같은 브라우저의 다른 탭에서 다른 가족으로 입장해
  진짜 두 사람처럼 대화할 수 있습니다.
- 데모 모드에서는 가족이 잠시 뒤 답장하는 **자동 응답 시뮬레이션** (설정에서 끄기 가능)

## 파일 구조

```
family-talk/
├── index.html                 # 화면 뼈대 (로그인·3탭·채팅방·시트)
├── css/styles.css             # 카카오톡 느낌의 모바일 UI
├── js/
│   ├── store.js               # 데이터·시드·초대코드·동기화·자동응답
│   ├── app.js                 # 화면 렌더링·이벤트·사진 리사이즈
│   ├── stickers.js            # 이모티콘 8종 SVG
│   └── firebase-sync.js       # Firestore + 익명 Auth 실시간 어댑터
├── firebase-config.js         # MODE('demo'|'firebase') 와 Firebase 키
├── manifest.webmanifest       # PWA 설치 정보
├── sw.js                      # 오프라인 캐시 서비스 워커
├── icons/                     # 앱 아이콘 (SVG·192·512·maskable)
├── assets/photos/             # 예시 가족 사진 4장
├── tests/run_tests.py         # 헤드리스 Chromium 자동 검증
└── screenshots/               # 01-login / 02-chatroom / 03-family-list
```

## 검증

```bash
LD_LIBRARY_PATH=/workspace/.sysroot/usr/lib/x86_64-linux-gnu \
PLAYWRIGHT_BROWSERS_PATH=/workspace/.pw-browsers \
python3 family-talk/tests/run_tests.py
```

- 모바일 390×844 / 데스크톱 1280×800 헤드리스 Chromium
- 잘못된 코드 차단 → 입장 → 메시지·답장·공지 고정·이모티콘·사진 → 1:1 → 앨범 → 설정(코드 변경) → 재입장
- 다른 탭 실시간 동기화, PWA manifest·서비스 워커, 콘솔·페이지 에러 0, 가로 오버플로 0px
- 통과하면 `screenshots/` 에 결과 이미지를 다시 만듭니다.

라이브 배포(GitHub Pages) 검증 — 390×844로 실제 URL을 열어 로그인·단톡방·manifest·SW·오프라인 캐시까지 확인:

```bash
LD_LIBRARY_PATH=/workspace/.sysroot/usr/lib/x86_64-linux-gnu \
PLAYWRIGHT_BROWSERS_PATH=/workspace/.pw-browsers \
python3 family-talk/tests/live_check.py
```

## 저장과 개인정보

- 데모 모드 데이터는 **이 브라우저의 localStorage** 에만 저장됩니다. 서버로 나가지 않습니다.
- Firebase 모드에서는 가족방 데이터(메시지·사진·멤버 이름)가 **내 Firebase 프로젝트** Firestore에만 저장됩니다.
- 사진은 전송 전에 기기에서 줄여서 저장합니다(장당 보통 100~300KB).
- 초대코드는 가족 규모의 가벼운 보호 장치입니다. 민감한 정보(주민번호·계좌 비밀번호 등)는 보내지 마세요.

## 알려진 한계

- 데모 모드의 실시간 동기화는 **같은 브라우저의 탭 사이**에서만 됩니다. 다른 폰과는 Firebase 모드가 필요합니다.
- Firebase 모드의 보안 규칙은 "익명 로그인한 기기 허용" 수준입니다. 더 강한 보호가 필요하면 App Check를 켜세요.
- Firebase 실시간 모드는 실제 키가 없으면 이 저장소에서 자동 검증할 수 없습니다(데모 모드로 폴백).
