# 가족톡을 여러 스마트폰에서 함께 쓰기 (Firebase 무료 설정, 약 5분)

가족톡은 **아무 설정 없이도** 이 브라우저 안에서 바로 쓸 수 있습니다(데모 모드).
가족 각자의 스마트폰에서 **진짜로 실시간 대화**를 하려면 Firebase 무료 프로젝트를 하나 만들고,
아래 값을 `firebase-config.js` 에 붙여넣기만 하면 됩니다.

- 필요한 것: 구글 계정
- 비용: **0원** (Firebase 무료 요금제 'Spark' 한도 안에서 가족 대화는 충분합니다)
- 걸리는 시간: 처음 한 번 약 5분

---

## 1. Firebase 프로젝트 만들기

1. <https://console.firebase.google.com> 에 구글 계정으로 로그인합니다.
2. **「프로젝트 만들기」** 를 누릅니다.
3. 프로젝트 이름에 `family-talk` 처럼 원하는 이름을 적습니다. (나중에 바꿔도 됩니다)
4. Google Analytics는 **사용 안 함** 으로 두고 **「프로젝트 만들기」** 를 누릅니다.
5. 1분 정도 기다리면 프로젝트가 만들어집니다.

## 2. 웹 앱 등록하고 설정값 복사하기

1. 프로젝트 첫 화면(프로젝트 개요)에서 **웹 아이콘 `</>`** 을 누릅니다.
2. 앱 닉네임에 `가족톡` 을 적고 **「앱 등록」** 을 누릅니다. (호스팅 체크는 하지 않아도 됩니다)
3. 화면에 나오는 `firebaseConfig` 블록을 복사합니다. 아래처럼 생겼습니다.

```js
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "family-talk-1234.firebaseapp.com",
  projectId: "family-talk-1234",
  storageBucket: "family-talk-1234.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef123456"
};
```

> 이 값들은 비밀번호가 아니라 앱을 식별하는 공개 값입니다. 웹사이트 코드에 들어가도 됩니다.
> 실제 접근은 Firestore 보안 규칙(4단계)으로 막습니다.

## 3. 익명 로그인 켜기

1. 왼쪽 메뉴에서 **빌드(Build) → Authentication** 을 누릅니다.
2. **「시작하기」** 를 누릅니다.
3. **Sign-in method** 탭에서 **익명(Anonymous)** 을 선택하고 **사용 설정** 을 켠 뒤 **저장** 합니다.

가족톡은 이름·전화번호 없이 익명으로 로그인하고, 가족 초대코드로만 방을 찾습니다.

## 4. Firestore 데이터베이스 만들기

1. 왼쪽 메뉴에서 **빌드(Build) → Firestore Database** 를 누릅니다.
2. **「데이터베이스 만들기」** 를 누릅니다.
3. 위치는 **`asia-northeast3` (서울)** 을 고릅니다. (가까울수록 빠릅니다)
4. 모드는 **프로덕션 모드** 로 시작합니다.
5. 만들어진 뒤 **규칙(Rules)** 탭을 눌러 아래 내용을 그대로 붙여넣고 **「게시」** 를 누릅니다.

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // 가족톡을 쓰는(익명 로그인한) 기기만 접근할 수 있습니다.
    match /families/{familyId} {
      allow read, write: if request.auth != null;
      match /messages/{messageId} {
        allow read, write: if request.auth != null;
      }
    }
    match /inviteCodes/{code} {
      allow read, write: if request.auth != null;
    }
  }
}
```

> 이 규칙은 **가족 규모의 가벼운 보호** 입니다. 로그인한 사람이면 코드를 알아내 읽을 수 있으므로,
> 회사 기밀처럼 중요한 대화에는 쓰지 마세요. 더 강하게 잠그려면 Firebase **App Check** 를 추가로 켜면 됩니다.

## 5. 가족톡에 값 붙여넣기

`family-talk/firebase-config.js` 파일을 열어 세 곳을 고칩니다.

```js
window.FT_CONFIG = Object.assign({
  MODE: 'firebase',                  // ← 'demo' 를 'firebase' 로

  FAMILY_CODE: '1123',               // ← 우리 가족이 함께 쓸 초대코드 (4~8자리, 공백 없이)

  allowCreate: true,

  firebaseConfig: {                  // ← 2단계에서 복사한 값 붙여넣기
    apiKey: "AIzaSy...",
    authDomain: "family-talk-1234.firebaseapp.com",
    projectId: "family-talk-1234",
    storageBucket: "family-talk-1234.appspot.com",
    messagingSenderId: "1234567890",
    appId: "1:1234567890:web:abcdef123456"
  }
}, window.FT_CONFIG || {});
```

저장한 뒤 앱을 새로고침합니다.

## 6. 가족 폰에 설치하기

가족톡은 웹앱(PWA)이라 **홈 화면에 추가** 하면 앱처럼 열립니다.
Firebase 모드는 `https://` 주소이거나 `localhost` 에서만 로그인됩니다. (`file://` 로 열면 동작하지 않습니다)

**가장 쉬운 방법 — GitHub Pages (무료)**

1. GitHub에 저장소를 만들고 `family-talk` 폴더를 올립니다.
2. 저장소 **Settings → Pages** 에서 Branch를 `main`, 폴더를 `/ (root)` 로 지정하고 저장합니다.
3. 1~2분 뒤 `https://아이디.github.io/저장소이름/family-talk/` 주소가 생깁니다.
4. 가족 폰 브라우저로 그 주소를 엽니다.
   - **아이폰(사파리)**: 공유 버튼 → **홈 화면에 추가**
   - **안드로이드(크롬)**: 오른쪽 위 ⋮ → **앱 설치** / **홈 화면에 추가**

**첫 번째 폰**: 초대코드와 내 이름·역할을 넣고 입장하면 그 순간 가족방이 만들어집니다.
**나머지 폰**: 같은 주소로 열고 **같은 초대코드** 를 넣으면 같은 가족방에 들어옵니다.

> 설정 화면에 **LIVE** 라고 표시되면 여러 폰이 실시간으로 연결된 상태입니다.
> **DEMO** 로 표시되면 아직 Firebase 값이 적용되지 않은 것입니다.

## 7. 잘 안 될 때

| 증상 | 확인할 것 |
| --- | --- |
| 설정에 DEMO 로 표시됨 | `MODE: 'firebase'` 인지, `apiKey`·`projectId` 가 비어 있지 않은지 |
| `auth/operation-not-allowed` | Authentication → Sign-in method → **익명** 이 사용 설정인지 |
| `Missing or insufficient permissions` | Firestore **규칙** 을 4단계 내용으로 게시했는지 |
| `지금은 로그인할 수 없습니다` | `file://` 로 열었는지 확인. `https://` 또는 `localhost` 로 열기 |
| 다른 폰과 방이 따로 만들어짐 | 두 폰의 `FAMILY_CODE` 가 같은지 확인 (다르면 다른 가족방이 됩니다) |
| 사진 전송이 실패함 | 사진은 앱이 1000px로 줄여 저장합니다. 아주 큰 원본은 한 번 더 시도해 보세요 |
| 코드를 바꿨는데 다른 폰이 못 들어옴 | 다른 폰도 **새 코드** 로 입장해야 합니다. 이미 들어온 폰은 그대로 사용 |

## 8. 무료 한도와 비용

Firebase **Spark(무료)** 요금제 기준:

- Firestore 저장 용량: 1GiB
- 하루 읽기: 50,000회 / 쓰기: 20,000회
- 익명 로그인: 무료

가족 4~6명이 하루에 몇백 개 메시지를 주고받는 정도는 무료 한도 안에서 충분합니다.
한도를 넘으면 자동으로 과금되지 않고, 그날 읽기/쓰기가 잠시 제한됩니다.

## 9. 다시 데모 모드로 돌리기

`firebase-config.js` 에서 `MODE: 'demo'` 로 바꾸면 됩니다.
데모 모드는 인터넷 없이 이 브라우저(같은 브라우저의 여러 탭)에서만 동작하고, 데이터는 그 기기에만 저장됩니다.
