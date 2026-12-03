/* =========================================================
   가족톡 실행 설정
   ---------------------------------------------------------
   지금은 실제 Firebase 프로젝트(family-talk-41a81)에 연결된
   'firebase' 모드입니다. 가족 폰끼리 Firestore로 실시간 대화합니다.

   ※ 로그인 화면에는 초대코드를 표시하지 않습니다.
     (firebase 모드에서는 "가족에게 받은 초대코드를 입력하세요")
   ※ 데모로 되돌리려면 MODE 를 'demo' 로 바꾸면 됩니다.
     (그때는 같은 브라우저의 여러 탭끼리만 동기화)
   ========================================================= */
window.FT_CONFIG = Object.assign({
  MODE: 'firebase',          // 'demo' | 'firebase'

  // Firebase 모드에서 가족방을 식별하는 초대코드
  // (2026-12-03 라이브 가족방 초대코드가 901234 로 바뀌어 맞춰 둡니다.
  //  실제 가족 문서의 inviteCode 가 기준이고, 이 값은 연결 전 안내용입니다.)
  FAMILY_CODE: '901234',

  // 처음 연결한 기기가 가족방을 새로 만들 수 있게 할지
  allowCreate: true,

  // Firebase 콘솔 > 프로젝트 설정 > 내 앱(웹) 값 (공개 식별자, 비밀번호 아님)
  firebaseConfig: {
    apiKey: "AIzaSyArRoa9NIGZdvpXKYwWCcrL1fzhE8RTErE",
    authDomain: "family-talk-41a81.firebaseapp.com",
    projectId: "family-talk-41a81",
    storageBucket: "family-talk-41a81.firebasestorage.app",
    messagingSenderId: "298162754194",
    appId: "1:298162754194:web:0c188fe4e0708de61e0c4b"
  }
}, window.FT_CONFIG || {});
