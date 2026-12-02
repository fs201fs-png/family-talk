/* =========================================================
   가족톡 실행 설정
   ---------------------------------------------------------
   기본값은 'demo' — 같은 브라우저(여러 탭)에서 바로 체험.
   실제 여러 스마트폰에서 실시간으로 쓰려면 아래 순서대로:

   1) FIREBASE_SETUP.md 를 보고 무료 Firebase 프로젝트를 만든다.
   2) MODE 를 'firebase' 로 바꾼다.
   3) firebaseConfig 안에 내 프로젝트 설정값을 붙여넣는다.
   4) FAMILY_CODE 에 가족이 함께 쓸 초대코드를 적는다.
      (처음 켠 기기가 이 코드로 가족방을 만들고,
       다른 가족은 같은 코드로 입장합니다.)
   ========================================================= */
window.FT_CONFIG = Object.assign({
  MODE: 'demo',              // 'demo' | 'firebase'

  // Firebase 모드에서 가족방을 식별하는 초대코드
  FAMILY_CODE: '1234',

  // 처음 연결한 기기가 가족방을 새로 만들 수 있게 할지
  allowCreate: true,

  // Firebase 콘솔 > 프로젝트 설정 > 내 앱(웹) 에서 복사한 값
  firebaseConfig: {
    apiKey: '',
    authDomain: '',
    projectId: '',
    storageBucket: '',
    messagingSenderId: '',
    appId: ''
  }
}, window.FT_CONFIG || {});
