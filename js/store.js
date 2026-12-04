/* =========================================================
   가족톡 데이터 저장소
   - localStorage 영속화 + BroadcastChannel 실시간 동기화
   - 가족 초대코드 게이트 / 멤버·방·메시지 모델
   - MODE='firebase' 이면 js/firebase-sync.js 어댑터로 전환
   ========================================================= */
window.FT = (function () {
  'use strict';

  const STATE_KEY = 'familytalk.state.v1';
  // 로그인(입장) 기억 — 앱을 닫았다 다시 열어도 자동 입장되도록 localStorage에 남긴다.
  // (예전에는 sessionStorage라서 탭/앱을 닫으면 사라져 매번 초대코드를 다시 입력해야 했다)
  const SESSION_KEY = 'familytalk.session.v2';
  const LEGACY_SESSION_KEY = 'familytalk.session.v1';
  const CHANNEL_NAME = 'familytalk.channel.v1';
  const APP_VERSION = '1.6.3';
  const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

  const COLORS = ['#E9A23B', '#E77C7C', '#7EA6E0', '#67B98A', '#A98BE0', '#E08BB0', '#5FB6C4'];

  // v1.6.1 — 쿠팡 장바구니 진행 상태(담김 → 주문완료 → 배송중 → 도착완료)
  const SHOP_STATUSES = ['in_cart', 'ordered', 'shipping', 'arrived'];
  const SHOP_RANK = { in_cart: 0, ordered: 1, shipping: 2, arrived: 3 };
  // v1.6.1 — 배민 주문판의 1탭 배달 상태(주문완료 → 조리·배달중 → 도착완료)
  const BM_DELIVERY = ['none', 'ordered', 'delivering', 'arrived'];
  const BM_DELIVERY_RANK = { none: 0, ordered: 1, delivering: 2, arrived: 3 };

  let state = null;
  let tabId = Math.random().toString(36).slice(2, 10);
  let channel = null;
  let listeners = new Set();
  let typingListeners = new Set();
  let remote = null;           // firebase 어댑터 (MODE='firebase'일 때)
  let remoteReady = false;     // 가족 문서를 한 번 읽어 반영을 마쳤는지
  let remoteNotice = '';
  let remoteFamilyId = null;   // Firestore 가족방 id (푸시 알림 대상 기기 묶음)
  let lastSaveError = 0;
  const fileCache = Object.create(null);   // 내려받기용으로 조립한 파일(메모리에만, 저장 안 함)

  /* firebase(라이브) 모드에서는 예시(시드) 데이터를 넣지 않는다 — 실제 가족이 빈 방에서 시작 */
  function isFirebaseMode() {
    const cfg = window.FT_CONFIG || {};
    return cfg.MODE === 'firebase';
  }

  /* ---------------- 유틸 ---------------- */
  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }
  function at(dayOffset, h, m) {
    const d = new Date();
    d.setDate(d.getDate() + dayOffset);
    d.setHours(h, m, 0, 0);
    // 아직 오지 않은 시각이면 하루 앞당긴다 — 새벽에 앱을 열어도 시드 대화가
    // '미래 메시지'가 되어 새로 보낸 톡보다 뒤에 붙는 일이 없게 한다
    if (d.getTime() > Date.now()) d.setDate(d.getDate() - 1);
    return d.getTime();
  }
  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }
  function safeGet(store, key) {
    try { return store.getItem(key); } catch (e) { return null; }
  }
  function safeSet(store, key, value) {
    try { store.setItem(key, value); return true; } catch (e) { return false; }
  }
  function fmtWon(n) {
    const v = Math.round(Number(n) || 0);
    return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function fmtBytes(bytes) {
    const b = Math.max(0, Number(bytes) || 0);
    if (b >= 1024 * 1024) return (Math.round((b / 1024 / 1024) * 10) / 10) + 'MB';
    if (b >= 1024) return Math.round(b / 1024) + 'KB';
    return Math.round(b) + 'B';
  }
  function splitShares(total, count) {
    total = Math.max(0, Math.round(Number(total) || 0));
    count = Math.max(1, Math.round(Number(count) || 1));
    const base = Math.floor(total / count);
    const rest = total - base * count;
    const out = [];
    for (let i = 0; i < count; i++) out.push(base + (i < rest ? 1 : 0));
    return out;
  }

  /* ---------------- 링크 카드 판별 ---------------- */
  const LINK_PLATFORMS = [
    { key: 'instagram', label: 'Instagram', match: function (h) {
      return h === 'instagram.com' || h.slice(-14) === '.instagram.com';
    } },
    { key: 'blog', label: '블로그', match: function (h) {
      return h === 'blog.naver.com' || h.slice(-15) === '.blog.naver.com' || h === 'naver.me' ||
        h === 'tistory.com' || h.slice(-13) === '.tistory.com' ||
        h === 'brunch.co.kr' || h.slice(-14) === '.brunch.co.kr';
    } },
    { key: 'youtube', label: 'YouTube', match: function (h) {
      return h === 'youtube.com' || h.slice(-13) === '.youtube.com' || h === 'youtu.be';
    } },
    { key: 'coupang', label: '쿠팡', match: function (h) {
      return h === 'coupang.com' || h.slice(-12) === '.coupang.com';
    } }
  ];
  function parseUrl(text) {
    const hit = String(text || '').match(/https?:\/\/[^\s<>"']+/i);
    if (!hit) return null;
    try {
      const u = new URL(hit[0]);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
      return u;
    } catch (e) { return null; }
  }
  function detectLink(text) {
    const u = parseUrl(text);
    if (!u) return null;
    const host = u.hostname.toLowerCase().replace(/^www\./, '');
    const platform = LINK_PLATFORMS.find(function (p) { return p.match(host); });
    return {
      url: u.href,
      domain: host,
      platform: platform ? platform.key : 'web',
      label: platform ? platform.label : '웹 링크'
    };
  }

  /* ---------------- 쿠팡 링크 감지 ---------------- */
  // coupang.com / link.coupang.com 주소가 들어 있는 메시지에서 첫 쿠팡 링크를 찾는다
  function coupangLink(text) {
    const urls = String(text || '').match(/https?:\/\/[^\s<>"']+/gi) || [];
    for (let i = 0; i < urls.length; i++) {
      try {
        const u = new URL(urls[i]);
        if (u.protocol !== 'http:' && u.protocol !== 'https:') continue;
        const h = u.hostname.toLowerCase().replace(/^www\./, '');
        if (h === 'coupang.com' || h.slice(-12) === '.coupang.com') return u.href;
      } catch (e) { /* 주소가 아니면 건너뛴다 */ }
    }
    return null;
  }

  /* ---------------- 가족 캘린더 시드 ---------------- */
  function seedCalendarEvents() {
    const now = new Date();
    const day = function (offset) {
      const d = new Date(now);
      d.setDate(d.getDate() + offset);
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    };
    return [
      { id: 'seed_cal1', title: '하은 학원 데리러 가기', date: day(1), time: '19:00', place: '수학학원 앞',
        memo: '', createdBy: 'm_dad', createdAt: Date.now(), sourceMessageId: null, roomId: 'r_m_dad_m_daughter' },
      { id: 'seed_cal2', title: '준호 축구 경기', date: day(4), time: '10:00', place: '송도 운동장',
        memo: '', createdBy: 'm_mom', createdAt: Date.now(), sourceMessageId: null, roomId: 'r_family' }
    ];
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
      msg({ id: 'seed_m14', roomId: 'r_family', senderId: 'm_mom', createdAt: at(0, 9, 5), type: 'link',
        link: detectLink('https://www.coupang.com/vp/products/1001'),
        text: '밀가루 다 떨어졌어. 이거 사다 줄 수 있어?', readBy: ['m_mom'] }),
      msg({ id: 'seed_bmmsg1', roomId: 'r_family', senderId: 'm_mom', createdAt: at(0, 11, 10), type: 'baemin',
        text: '오늘 저녁 치킨', baemin: { orderId: 'seed_bm1' }, readBy: ['m_mom'] }),

      /* --- 가족 페이 봉투 --- */
      msg({ id: 'seed_paym1', roomId: 'r_family', senderId: 'm_mom', createdAt: at(-1, 20, 10), type: 'pay',
        pay: { kind: 'allowance', entryId: 'seed_pay1', amount: 10000, memo: '생일 축하해 🎂' } }),
      msg({ id: 'seed_paym3', roomId: 'r_family', senderId: 'm_dad', createdAt: at(-1, 21, 5), type: 'pay',
        pay: { kind: 'split', entryId: 'seed_pay4', total: 30000, memo: '어제 피자값 N빵' } }),
      msg({ id: 'seed_paym2', roomId: 'r_family', senderId: 'm_dad', createdAt: at(0, 8, 30), type: 'pay',
        pay: { kind: 'allowance', entryId: 'seed_pay2', amount: 5000, memo: '심부름 고마워' },
        readBy: ['m_dad', 'm_mom'] }),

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

    const payAccounts = {
      m_mom: { type: 'bank', bank: '국민은행', number: '000-0000-000000', holder: '김미숙', updatedAt: at(-9, 9, 0) }
    };
    const payLedger = [
      { id: 'seed_pay1', kind: 'allowance', fromId: 'm_mom', toId: 'm_daughter', amount: 10000,
        memo: '생일 축하해 🎂', roomId: 'r_family', messageId: 'seed_paym1',
        createdAt: at(-1, 20, 10), transferredAt: at(-1, 20, 14) },
      { id: 'seed_pay4', kind: 'split', fromId: 'm_dad', total: 30000, memo: '어제 피자값 N빵',
        roomId: 'r_family', messageId: 'seed_paym3', createdAt: at(-1, 21, 5),
        participants: [
          { memberId: 'm_dad', amount: 10000, paidAt: at(-1, 21, 5) },
          { memberId: 'm_mom', amount: 10000, paidAt: at(-1, 21, 22) },
          { memberId: 'm_daughter', amount: 10000, paidAt: at(0, 8, 5) },
          { memberId: 'm_son', amount: 10000, paidAt: null }
        ] },
      { id: 'seed_pay2', kind: 'allowance', fromId: 'm_dad', toId: 'm_son', amount: 5000,
        memo: '심부름 고마워', roomId: 'r_family', messageId: 'seed_paym2',
        createdAt: at(0, 8, 30), transferredAt: null },
      { id: 'seed_pay3', kind: 'mission', fromId: 'm_mom', toId: 'm_son', amount: 3000,
        memo: '분리수거 완료', roomId: 'r_family', messageId: null,
        createdAt: at(0, 9, 0), transferredAt: at(0, 9, 1) }
    ];
    const missions = [
      { id: 'seed_ms1', title: '분리수거', reward: 3000, assigneeId: 'm_son', createdBy: 'm_mom',
        status: 'done', createdAt: at(-1, 19, 0), doneAt: at(0, 9, 0) },
      { id: 'seed_ms2', title: '설거지', reward: 2000, assigneeId: 'm_daughter', createdBy: 'm_dad',
        status: 'open', createdAt: at(0, 7, 30), doneAt: null },
      { id: 'seed_ms3', title: '숙제 완료', reward: 5000, assigneeId: 'm_son', createdBy: 'm_mom',
        status: 'open', createdAt: at(0, 8, 0), doneAt: null }
    ];

    /* --- 쿠팡 공용 장바구니 · 택배 보드 --- */
    const shoppingItems = [
      { id: 'seed_shop1', name: '곰표 밀가루 2kg', qty: 1, price: 8900, shipping: 'rocket',
        url: 'https://www.coupang.com/vp/products/1001', requesterId: 'm_mom', status: 'in_cart',
        ordererId: null, note: '', messageId: null, createdAt: at(0, 9, 10), orderedAt: null, arrivedAt: null },
      { id: 'seed_shop2', name: '하은 수학 문제집 세트', qty: 1, price: 16800, shipping: 'normal',
        url: '', requesterId: 'm_daughter', status: 'ordered', ordererId: 'm_dad',
        note: '목요일 도착 예정', messageId: null, createdAt: at(-1, 19, 20), orderedAt: at(0, 7, 40), arrivedAt: null },
      { id: 'seed_shop3', name: '주방 세제 리필', qty: 3, price: 3200, shipping: 'rocket',
        url: '', requesterId: 'm_mom', status: 'arrived', ordererId: 'm_mom',
        note: '현관 앞에 놓여 있어요', messageId: null, createdAt: at(-3, 11, 0), orderedAt: at(-3, 11, 20), arrivedAt: at(-1, 15, 20) }
    ];

    /* --- 쿠팡이츠 가족 공동 주문 --- */
    const coupangEats = [
      { id: 'seed_eats1', store: '한입버거 송도점', url: 'https://www.coupangeats.com/', note: '',
        roomId: 'r_family', createdBy: 'm_dad', createdAt: at(0, 12, 5), status: 'in_cart',
        orderedAt: null, arrivedAt: null,
        items: [
          { id: 'seed_eatsi1', memberId: 'm_dad', menu: '치즈버거 세트', option: '감자튀김 · 콜라', qty: 1, price: 9500, addedAt: at(0, 12, 6) },
          { id: 'seed_eatsi2', memberId: 'm_son', menu: '새우버거', option: '라지 세트', qty: 1, price: 8200, addedAt: at(0, 12, 8) }
        ] }
    ];

    /* --- 배민 가족 공동 주문판 --- */
    const baeminOrders = [
      { id: 'seed_bm1', title: '오늘 저녁 치킨', store: '땡초치킨 송도점', note: '오후 8시까지 담아 주세요',
        roomId: 'r_family', createdBy: 'm_mom', createdAt: at(0, 11, 10), status: 'open',
        closedAt: null, payEntryId: null, messageId: 'seed_bmmsg1',
        items: [
          { id: 'seed_bmi1', memberId: 'm_mom', menu: '후라이드 치킨', option: '순한맛 · 1마리', qty: 1, price: 20000, addedAt: at(0, 11, 12) },
          { id: 'seed_bmi2', memberId: 'm_daughter', menu: '치즈볼', option: '2개', qty: 1, price: 3000, addedAt: at(0, 11, 15) },
          { id: 'seed_bmi3', memberId: 'm_son', menu: '콜라 1.25L', option: '', qty: 1, price: 2500, addedAt: at(0, 11, 17) }
        ] }
    ];

    return {
      version: 3,
      rev: 1,
      familyName: '우리 가족',
      inviteCode: '1234',
      adminId: 'm_dad',
      members: members,
      rooms: rooms,
      messages: messages,
      pins: { r_family: 'seed_notice' },
      payLedger: payLedger,
      missions: missions,
      payAccounts: payAccounts,
      calendarEvents: seedCalendarEvents(),
      shoppingItems: shoppingItems,
      baeminOrders: baeminOrders,
      coupangEats: coupangEats,
      settings: { autoReply: true },
      createdAt: at(-30, 10, 0),
      updatedAt: Date.now()
    };
  }

  /* firebase 모드 첫 실행 — '우리 가족' 방과 가족 프로필만 두고
     대화·페이·미션·일정·장바구니·배민·공지는 모두 비운 상태로 시작한다.
     (새 가족방을 만들거나 비어 있는 방을 열 때 예시 데이터가 다시 채워지지 않게) */
  function blankState() {
    return Object.assign(seedState(), {
      messages: [],
      pins: {},
      payLedger: [],
      missions: [],
      payAccounts: {},
      calendarEvents: [],
      shoppingItems: [],
      baeminOrders: [],
      coupangEats: []
    });
  }

  /* ---------------- 불러오기 / 저장 ---------------- */
  function readLocal() {
    const raw = safeGet(localStorage, STATE_KEY);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version >= 2 && Array.isArray(parsed.members)) return normalize(parsed);
    } catch (e) { /* 손상된 저장값은 새로 만든다 */ }
    return null;
  }

  /* 예전 버전으로 저장된 상태에도 페이·공유·방장 필드를 채워 넣는다 */
  function normalize(s) {
    if (!Array.isArray(s.payLedger)) s.payLedger = [];
    if (!Array.isArray(s.missions)) s.missions = [];
    if (!s.payAccounts || typeof s.payAccounts !== 'object') s.payAccounts = {};
    if (!Array.isArray(s.calendarEvents)) s.calendarEvents = isFirebaseMode() ? [] : seedCalendarEvents();
    if (!Array.isArray(s.shoppingItems)) s.shoppingItems = [];
    if (!Array.isArray(s.baeminOrders)) s.baeminOrders = [];
    if (!Array.isArray(s.coupangEats)) s.coupangEats = [];
    (s.baeminOrders || []).forEach(function (o) {
      if (!o) return;
      if (typeof o.link !== 'string') o.link = '';
      if (!Array.isArray(o.items)) o.items = [];
      // v1.6.1: 1탭 배달 상태 — 예전 주문판에는 'none'을 채운다
      if (BM_DELIVERY.indexOf(o.deliveryStatus) < 0) o.deliveryStatus = 'none';
    });
    (s.shoppingItems || []).forEach(function (i) {
      if (!i) return;
      // v1.6.1: 배송중 상태 · 택배 송장번호
      if (SHOP_STATUSES.indexOf(i.status) < 0) i.status = 'in_cart';
      if (typeof i.tracking !== 'string') i.tracking = cleanTracking(i.tracking);
      if (typeof i.courier !== 'string') i.courier = '';
    });
    (s.coupangEats || []).forEach(function (o) {
      if (!o) return;
      if (!Array.isArray(o.items)) o.items = [];
      // v1.5.9: 메뉴 캡처 사진 목록 — 예전 카드(사진 없음)에는 빈 배열을 채운다
      if (!Array.isArray(o.photos)) o.photos = [];
      if (o.status !== 'ordered' && o.status !== 'delivering' && o.status !== 'arrived') o.status = 'in_cart';
      if (typeof o.url !== 'string') o.url = '';
      if (typeof o.store !== 'string') o.store = '';
    });
    if (!s.travelPrefs || typeof s.travelPrefs !== 'object') s.travelPrefs = { hidden: [], notes: {} };
    if (!Array.isArray(s.travelPrefs.hidden)) s.travelPrefs.hidden = [];
    if (!s.travelPrefs.notes || typeof s.travelPrefs.notes !== 'object') s.travelPrefs.notes = {};
    s.adminId = resolveAdmin(s);
    return s;
  }

  /* ---------------- 방장(관리자) ---------------- */
  /* 방장은 가족 관리(구성원 추가·수정·삭제, 초대코드 변경·공유)를 할 수 있는 한 사람이다.
     기존 가족방에 adminId 가 없으면 아빠 역할 → 이름(동경·건승) → 첫 구성원 순으로 정한다. */
  function resolveAdmin(s) {
    const src = s || state;
    if (!src || !Array.isArray(src.members) || !src.members.length) return '';
    const has = function (id) {
      return !!id && src.members.some(function (m) { return m.id === id; });
    };
    if (has(src.adminId)) return src.adminId;
    const byRole = src.members.find(function (m) { return m.role === '아빠'; });
    if (byRole) return byRole.id;
    const byName = src.members.find(function (m) { return m.name === '동경' || m.name === '건승'; });
    if (byName) return byName.id;
    return src.members[0].id;
  }

  function adminId() {
    if (!state) return '';
    const id = resolveAdmin(state);
    if (id && state.adminId !== id) state.adminId = id;
    return id;
  }

  /* id 를 주지 않으면 '나'가 방장인지 */
  function isAdmin(id) {
    const target = id || myId();
    if (!target) return false;
    return adminId() === target;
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
  /* 저장된 입장 정보(회원 id·이름·역할·초대코드)를 읽는다. 값 검증은 하지 않는다. */
  function readSession() {
    const raw = safeGet(localStorage, SESSION_KEY);
    if (raw) {
      try {
        const s = JSON.parse(raw);
        if (s && typeof s === 'object') return s;
      } catch (e) { /* 손상된 값은 무시 */ }
    }
    // 이전 버전(sessionStorage)으로 로그인한 탭이라면 한 번 옮겨 담는다
    const legacy = safeGet(sessionStorage, LEGACY_SESSION_KEY);
    if (legacy) {
      try {
        const s = JSON.parse(legacy);
        if (s && typeof s === 'object') return s;
      } catch (e) {}
    }
    return null;
  }

  function saveSession(session) {
    safeSet(localStorage, SESSION_KEY, JSON.stringify(session));
    // 옛 키가 남아 있으면 지워 둔다 (다음에 다른 값으로 덮어쓰지 않도록)
    try { sessionStorage.removeItem(LEGACY_SESSION_KEY); } catch (e) {}
  }

  /* 저장된 이름·역할로 지금 가족방의 멤버를 다시 찾는다.
     (가족방을 새로 만들었거나 기기마다 멤버 id가 달라도 같은 사람으로 입장) */
  function matchMember(session) {
    if (!state || !Array.isArray(state.members) || !session) return null;
    if (session.memberId) {
      const byId = state.members.find(function (m) { return m.id === session.memberId; });
      if (byId) return byId;
    }
    if (!session.name) return null;
    const sameRole = state.members.find(function (m) {
      return m.name === session.name && (!session.role || m.role === session.role);
    });
    return sameRole || state.members.find(function (m) { return m.name === session.name; }) || null;
  }

  function getSession() {
    const s = readSession();
    if (!s) return null;
    const member = matchMember(s);
    if (!member) return null;
    if (member.id !== s.memberId) {
      // 멤버 id가 바뀐 경우(방 재생성 등) 저장값을 새 id로 맞춰 둔다
      s.memberId = member.id;
      s.name = member.name;
      s.role = member.role;
      saveSession(s);
    }
    return s;
  }

  /* 앱을 다시 열었을 때 자동 입장. 저장된 입장 정보가 없거나 가족방에서
     같은 사람을 찾지 못하면 null (그때는 초대코드 화면으로 돌아간다).
     여기서 새 멤버를 만들어 내지는 않는다 — 이름을 바꾼 경우 엉뚱한 프로필이 생기지 않도록. */
  function restoreSession() {
    const s = readSession();
    if (!s) return null;
    const member = matchMember(s);
    if (!member) return null;
    saveSession({
      memberId: member.id,
      name: member.name,
      role: member.role,
      code: String(state.inviteCode),
      joinedAt: s.joinedAt || Date.now(),
      restoredAt: Date.now()
    });
    return member;
  }

  /* 초기화 전에도 "자동 입장할 사람이 있는지"를 알 수 있게 (로그인 화면 깜빡임 방지) */
  function hasSavedSession() {
    const s = readSession();
    return !!(s && s.memberId && s.name);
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
    // 이름을 직접 바꾼 1:1 방은 상대 이름 대신 내가 정한 이름으로 보여 준다
    if (room.customName && room.name) return room.name;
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
    if (message.type === 'pay') {
      const p = message.pay || {};
      const entry = payEntry(p.entryId);
      const amount = entry ? (entry.kind === 'split' ? entry.total : entry.amount) : (p.amount || p.total || 0);
      const memo = message.text || p.memo || '';
      return '[페이] ' + fmtWon(amount) + '원' + (memo ? ' · ' + memo : '');
    }
    if (message.type === 'link') {
      const l = message.link || {};
      return '[링크] ' + (message.text || l.domain || l.url || '공유한 링크');
    }
    if (message.type === 'file') {
      const f = message.file || {};
      return '[파일] ' + (f.name || '첨부 파일');
    }
    if (message.type === 'baemin') {
      const o = baeminOrder((message.baemin || {}).orderId);
      return '[배민] ' + (o ? o.title + ' · ' + fmtWon(baeminTotal(o)) + '원' : '삭제된 주문판');
    }
    if (message.type === 'travel') {
      const c = travelCourse((message.travel || {}).courseId);
      return '[여행] ' + (message.text || (c ? c.title : '여행 코스'));
    }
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
    // 가족 문서를 읽기 전에 입장하면 로컬(예시) 데이터가 가족방에 덮어써질 수 있다
    if (isFirebaseMode() && remote && !remoteReady) {
      return { ok: false, error: '가족방에 연결하는 중이에요. 잠시 후 다시 시도해 주세요.' };
    }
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

    // 새로 들어온 가족은 기본 단톡방('우리 가족')부터 바로 참여한다
    const groups = state.rooms.filter(function (r) { return r.type === 'group'; });
    const main = groups.find(function (r) { return r.name === '우리 가족'; }) || groups[0];
    if (main && !main.memberIds.includes(member.id)) main.memberIds.push(member.id);

    // 새로 만든 멤버는 지나간 대화를 이미 읽은 상태로 시작
    if (created) {
      state.messages.forEach(function (m) {
        if (m.senderId !== member.id && !(m.readBy || []).includes(member.id)) {
          (m.readBy = m.readBy || []).push(member.id);
        }
      });
    }

    // 가족방에 방장이 아직 없으면 맨 처음 들어온 사람이 방장이 된다
    if (!resolveAdmin(state)) state.adminId = member.id;

    saveSession({
      memberId: member.id,
      name: member.name,
      role: member.role,
      code: String(state.inviteCode),
      joinedAt: Date.now()
    });
    persist();
    emit({ joined: true });

    if (remote) {
      remote.saveMeta(metaOf()).catch(function () {});
      if (created) remote.saveMember(member).catch(function () {});
    }
    return { ok: true, member: member };
  }

  function logout() {
    try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
    try { sessionStorage.removeItem(LEGACY_SESSION_KEY); } catch (e) {}
  }

  /* ---------------- 가족 구성원 관리 (설정 시트) ---------------- */
  function cleanField(value, max) {
    return String(value == null ? '' : value).trim().replace(/\s+/g, ' ').slice(0, max);
  }
  function sameMember(name, role, exceptId) {
    return state.members.some(function (m) {
      return m.id !== exceptId && m.name === name && m.role === role;
    });
  }

  /* 가족 추가 — 그룹방 구성원으로도 자동으로 들어간다 (방장만) */
  function addMember(input) {
    if (!isAdmin()) return { ok: false, error: '방장만 관리할 수 있어요.' };
    const p = input || {};
    const name = cleanField(p.name, 10);
    const role = cleanField(p.role, 10);
    if (!name) return { ok: false, error: '이름을 입력해 주세요.' };
    if (!role) return { ok: false, error: '역할을 선택해 주세요.' };
    if (sameMember(name, role)) return { ok: false, error: '같은 이름·역할의 가족이 이미 있어요.' };

    const member = {
      id: uid('m'),
      name: name,
      role: role,
      status: cleanField(p.status, 40),
      color: COLORS[state.members.length % COLORS.length]
    };
    state.members.push(member);

    state.rooms.forEach(function (r) {
      if (r.type === 'group' && r.memberIds.indexOf(member.id) < 0) r.memberIds.push(member.id);
    });
    // 새 구성원은 지나간 대화를 이미 읽은 상태로 시작 (들어오자마자 미읽음이 쌓이지 않게)
    state.messages.forEach(function (m) {
      if (m.senderId !== member.id && !(m.readBy || []).includes(member.id)) {
        (m.readBy = m.readBy || []).push(member.id);
      }
    });

    persist();
    emit({});
    if (remote) {
      remote.saveMeta(metaOf()).catch(function () {});
      remote.saveMember(member).catch(function () {});
    }
    return { ok: true, member: member };
  }

  /* 이름·역할(·본인이면 상태메시지) 수정 — 방장은 다른 가족도, 그 외에는 본인만 */
  function updateMember(id, patch) {
    if (id !== myId() && !isAdmin()) return { ok: false, error: '방장만 관리할 수 있어요.' };
    const m = state.members.find(function (x) { return x.id === id; });
    if (!m) return { ok: false, error: '구성원을 찾을 수 없어요.' };
    const p = patch || {};
    const name = p.name === undefined ? m.name : cleanField(p.name, 10);
    const role = p.role === undefined ? m.role : cleanField(p.role, 10);
    if (!name) return { ok: false, error: '이름을 입력해 주세요.' };
    if (!role) return { ok: false, error: '역할을 선택해 주세요.' };
    if (sameMember(name, role, m.id)) return { ok: false, error: '같은 이름·역할의 가족이 이미 있어요.' };

    m.name = name;
    m.role = role;
    if (p.status !== undefined) m.status = cleanField(p.status, 40);

    // 본인 정보를 바꾸면 저장된 입장 정보도 함께 맞춘다 (다음에 열 때 같은 사람으로 입장)
    const s = readSession();
    if (s && s.memberId === m.id) {
      s.name = m.name;
      s.role = m.role;
      saveSession(s);
    }

    persist();
    emit({});
    if (remote) {
      remote.saveMeta(metaOf()).catch(function () {});
      remote.saveMember(m).catch(function () {});
    }
    return { ok: true, member: m };
  }

  /* 가족 삭제 — 본인은 지울 수 없고, 지난 기록은 그대로 남긴다 (방장만) */
  function removeMember(id) {
    if (!isAdmin()) return { ok: false, error: '방장만 관리할 수 있어요.' };
    const target = state.members.find(function (m) { return m.id === id; });
    if (!target) return { ok: false, error: '구성원을 찾을 수 없어요.' };
    if (id === myId()) return { ok: false, error: '나 자신은 삭제할 수 없어요.' };
    if (state.members.length <= 1) return { ok: false, error: '마지막 가족은 삭제할 수 없어요.' };

    state.members = state.members.filter(function (m) { return m.id !== id; });
    state.rooms = state.rooms.filter(function (r) {
      // 그 사람과의 1:1 방은 목록에서 정리한다 (메시지는 남아 있어도 대화방 목록에 뜨지 않는다)
      if (r.type === 'direct') return r.memberIds.indexOf(id) < 0;
      r.memberIds = r.memberIds.filter(function (mid) { return mid !== id; });
      return true;
    });

    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, member: target };
  }

  function updateProfile(patch) {
    const m = me();
    if (!m) return false;
    if (typeof patch.name === 'string' && patch.name.trim()) m.name = patch.name.trim().slice(0, 10);
    if (typeof patch.status === 'string') m.status = patch.status.trim().slice(0, 40);
    const s = readSession();
    if (s && s.memberId === m.id) {
      s.name = m.name;
      s.role = m.role;
      saveSession(s);
    }
    persist();
    emit({});
    if (remote) remote.saveMember(m).catch(function () {});
    return true;
  }

  function changeInviteCode(next) {
    if (!isAdmin()) return { ok: false, error: '방장만 관리할 수 있어요.' };
    next = String(next || '').trim().replace(/\s+/g, '');
    if (!/^[0-9A-Za-z가-힣]{4,8}$/.test(next)) {
      return { ok: false, error: '초대코드는 공백 없이 4~8자리로 정해 주세요.' };
    }
    state.inviteCode = next;
    const s = readSession();
    if (s) { s.code = next; saveSession(s); }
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

  /* 1:1 방 id — 같은 두 사람의 방이 이미 다른 종류(단톡방으로 바뀐 방 등)로 있으면 겹치지 않게 덧붙인다 */
  function nextDirectRoomId(a, b) {
    const base = 'r_' + [a, b].sort().join('_');
    if (!state.rooms.some(function (r) { return r.id === base; })) return base;
    return base + '_' + uid('d');
  }

  function getDirectRoom(otherId) {
    const id = myId();
    if (!id || !otherId || id === otherId) return null;
    const found = state.rooms.find(function (r) {
      return r.type === 'direct' && r.memberIds.length === 2 &&
        r.memberIds.includes(id) && r.memberIds.includes(otherId);
    });
    if (found) {
      // 나갔던 1:1 방을 다시 열면 내 목록에 되살린다
      if (Array.isArray(found.hiddenFor) && found.hiddenFor.indexOf(id) >= 0) {
        found.hiddenFor = found.hiddenFor.filter(function (mid) { return mid !== id; });
        persist();
        emit({});
        if (remote) remote.saveMeta(metaOf()).catch(function () {});
      }
      return found;
    }
    const room = {
      id: nextDirectRoomId(id, otherId),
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

  /* ---------------- 카톡처럼 방 만들기 · 초대 · 나가기 ---------------- */
  function roomHiddenForMe(room) {
    const id = myId();
    if (!room || !id) return false;
    return Array.isArray(room.hiddenFor) && room.hiddenFor.indexOf(id) >= 0;
  }
  function visibleRooms() {
    return (state.rooms || []).filter(function (r) { return r && !roomHiddenForMe(r); });
  }
  /* 고른 가족 이름으로 방 제목을 자동으로 — '서영, 서윤 외 1명' */
  function autoGroupName(memberIds) {
    const id = myId();
    const names = (memberIds || []).filter(function (mid) { return mid !== id; })
      .map(function (mid) {
        const m = state.members.find(function (x) { return x.id === mid; });
        return m ? m.name : '';
      }).filter(Boolean);
    if (!names.length) return '우리 가족';
    if (names.length <= 3) return names.join(', ');
    return names.slice(0, 3).join(', ') + ' 외 ' + (names.length - 3) + '명';
  }
  function saveRoomChange() {
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
  }

  /* 새 톡방 만들기 — 한 명만 고르면 1:1, 두 명 이상이면 단톡방.
     같은 사람들끼리 이미 있는 방은 새로 만들지 않고 그 방을 연다(중복 방지). */
  function createRoom(opts) {
    const p = opts || {};
    const id = myId();
    if (!id) return { ok: false, error: '먼저 가족톡에 입장해 주세요.' };
    const picked = [];
    (p.memberIds || []).forEach(function (mid) {
      if (!mid || mid === id) return;
      if (!state.members.some(function (m) { return m.id === mid; })) return;
      if (picked.indexOf(mid) < 0) picked.push(mid);
    });
    if (!picked.length) return { ok: false, error: '함께할 가족을 한 명 이상 골라 주세요.' };

    if (picked.length === 1 && p.type !== 'group') {
      const had = state.rooms.some(function (r) {
        return r.type === 'direct' && r.memberIds.length === 2 &&
          r.memberIds.indexOf(id) >= 0 && r.memberIds.indexOf(picked[0]) >= 0;
      });
      const direct = getDirectRoom(picked[0]);
      return { ok: true, room: direct, existing: had, type: 'direct' };
    }

    const ids = [id].concat(picked);
    const same = state.rooms.find(function (r) {
      if (r.type !== 'group' || r.memberIds.length !== ids.length) return false;
      return ids.every(function (mid) { return r.memberIds.indexOf(mid) >= 0; });
    });
    if (same) {
      if (roomHiddenForMe(same)) {
        same.hiddenFor = (same.hiddenFor || []).filter(function (mid) { return mid !== id; });
        saveRoomChange();
      }
      return { ok: true, room: same, existing: true, type: 'group' };
    }

    const name = cleanField(p.name, 20) || autoGroupName(ids);
    const room = {
      id: uid('r'),
      type: 'group',
      name: name,
      memberIds: ids,
      createdAt: Date.now(),
      createdBy: id
    };
    state.rooms.push(room);
    saveRoomChange();
    return { ok: true, room: room, existing: false, type: 'group' };
  }

  /* 기존 방에 가족 더하기 — 1:1 방에 사람을 더하면 단톡방이 된다 */
  function addRoomMembers(roomId, memberIds) {
    const id = myId();
    const room = getRoom(roomId);
    if (!id) return { ok: false, error: '먼저 가족톡에 입장해 주세요.' };
    if (!room) return { ok: false, error: '대화방을 찾을 수 없어요.' };
    if (room.memberIds.indexOf(id) < 0) return { ok: false, error: '이 방에 있는 가족만 초대할 수 있어요.' };

    const added = [];
    (memberIds || []).forEach(function (mid) {
      if (!mid || room.memberIds.indexOf(mid) >= 0) return;
      if (!state.members.some(function (m) { return m.id === mid; })) return;
      room.memberIds.push(mid);
      if (Array.isArray(room.hiddenFor)) {
        room.hiddenFor = room.hiddenFor.filter(function (x) { return x !== mid; });
      }
      added.push(mid);
    });
    if (!added.length) return { ok: false, error: '초대할 가족을 골라 주세요.' };

    let becameGroup = false;
    if (room.type === 'direct' && room.memberIds.length > 2) {
      room.type = 'group';
      room.customName = false;
      room.name = autoGroupName(room.memberIds.slice());
      becameGroup = true;
    }

    // 새로 들어온 가족은 지난 대화를 읽은 상태로 시작 (미읽음이 몰리지 않게)
    added.forEach(function (mid) {
      state.messages.forEach(function (m) {
        if (m.roomId === roomId && m.senderId !== mid && !(m.readBy || []).includes(mid)) {
          (m.readBy = m.readBy || []).push(mid);
        }
      });
    });
    saveRoomChange();
    return { ok: true, room: room, added: added, becameGroup: becameGroup };
  }

  /* 방 나가기 — 단톡방은 멤버에서 빠지고, 1:1 방은 내 목록에서만 사라진다(상대 기록 유지) */
  function leaveRoom(roomId) {
    const id = myId();
    const room = getRoom(roomId);
    if (!id) return { ok: false, error: '먼저 가족톡에 입장해 주세요.' };
    if (!room) return { ok: false, error: '대화방을 찾을 수 없어요.' };
    if (room.memberIds.indexOf(id) < 0) return { ok: false, error: '이미 나간 방이에요.' };

    if (room.type === 'direct') {
      room.hiddenFor = room.hiddenFor || [];
      if (room.hiddenFor.indexOf(id) < 0) room.hiddenFor.push(id);
      // 양쪽 모두 나가면 방 자체를 정리한다
      const left = room.memberIds.filter(function (mid) { return room.hiddenFor.indexOf(mid) < 0; });
      if (!left.length) return dropRoom(roomId);
      saveRoomChange();
      return { ok: true, room: room, left: true };
    }

    room.memberIds = room.memberIds.filter(function (mid) { return mid !== id; });
    if (!room.memberIds.length) {
      // 나 혼자 남은 방이었다면 정리한다
      return dropRoom(roomId);
    }
    saveRoomChange();
    return { ok: true, room: room, left: true };
  }

  /* 방을 목록에서 빼고 그 방의 메시지는 '삭제된 메시지'로 바꾼다 (삭제·마지막 나가기 공용) */
  function dropRoom(roomId) {
    const room = getRoom(roomId);
    if (!room) return { ok: false, error: '대화방을 찾을 수 없어요.' };
    messagesOf(roomId).forEach(function (m) { if (!m.deleted) deleteMessage(m.id); });
    const i = state.rooms.findIndex(function (r) { return r.id === roomId; });
    if (i >= 0) state.rooms.splice(i, 1);
    Object.keys(state.pins).forEach(function (rid) { if (rid === roomId) delete state.pins[rid]; });
    if (state.pinnedRoomId === roomId) delete state.pinnedRoomId;
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, room: room, removed: true };
  }

  /* 우리 가족 기본 단톡방 복구 — 없으면 지금 가족 전원이 들어간 방을 새로 만든다.
     지난 대화(삭제된 메시지)는 그대로 두고 건드리지 않는다. */
  function restoreFamilyRoom() {
    const id = myId();
    if (!id) return { ok: false, error: '먼저 가족톡에 입장해 주세요.' };
    const groups = state.rooms.filter(function (r) { return r && r.type === 'group'; });
    const existing = groups.find(function (r) { return r.name === '우리 가족'; }) || groups[0];
    if (existing) {
      if (existing.memberIds.indexOf(id) < 0) {
        existing.memberIds.push(id);
        saveRoomChange();
      }
      if (roomHiddenForMe(existing)) {
        existing.hiddenFor = (existing.hiddenFor || []).filter(function (mid) { return mid !== id; });
        saveRoomChange();
      }
      return { ok: true, room: existing, existing: true };
    }
    const ids = state.members.map(function (m) { return m.id; });
    if (ids.indexOf(id) < 0) ids.push(id);
    const room = {
      id: uid('r'),
      type: 'group',
      name: '우리 가족',
      memberIds: ids,
      createdAt: Date.now(),
      createdBy: id
    };
    state.rooms.push(room);
    saveRoomChange();
    return { ok: true, room: room, existing: false };
  }

  function hasGroupRoom() {
    const id = myId();
    return (state.rooms || []).some(function (r) {
      return r && r.type === 'group' && (!id || r.memberIds.indexOf(id) >= 0) && !roomHiddenForMe(r);
    });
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
    if (payload.pay) msg.pay = payload.pay;
    if (payload.link) msg.link = payload.link;
    if (payload.baemin) msg.baemin = payload.baemin;
    if (payload.travel) msg.travel = payload.travel;
    if (payload.file) {
      msg.file = payload.file;
      msg.fileData = payload.fileData || null;
    }
    state.messages.push(msg);
    persist();
    emit({ sent: msg.id });
    if (remote) remote.addMessage(msg).catch(function () {});
    if (window.FTPush && typeof window.FTPush.notify === 'function') {
      try { window.FTPush.notify(msg, room); } catch (e) {}
    }
    if (autoReplyOn() && remote == null) scheduleReply(roomId, msg);
    return msg;
  }

  function deleteMessage(messageId) {
    const msg = state.messages.find(function (m) { return m.id === messageId; });
    if (!msg) return false;
    delete fileCache[messageId];
    msg.deleted = true;
    msg.text = '';
    msg.image = null;
    msg.stickerId = null;
    msg.link = null;
    msg.file = null;
    msg.fileData = null;
    msg.baemin = null;
    msg.travel = null;
    Object.keys(state.pins).forEach(function (roomId) {
      if (state.pins[roomId] === messageId) delete state.pins[roomId];
    });
    persist();
    emit({});
    if (remote) remote.deleteMessage(messageId).catch(function () {});
    return true;
  }

  /* 내가 보낸 글(텍스트·사진 메모) 고치기 — 고치면 메시지에 (수정됨) 표시가 붙는다 */
  function updateMessage(messageId, patch) {
    const msg = state.messages.find(function (m) { return m.id === messageId; });
    if (!msg) return { ok: false, error: '메시지를 찾을 수 없어요.' };
    if (msg.deleted) return { ok: false, error: '삭제된 메시지는 고칠 수 없어요.' };
    if (msg.senderId !== myId()) return { ok: false, error: '내가 보낸 메시지만 고칠 수 있어요.' };
    if (msg.type !== 'text' && msg.type !== 'photo') return { ok: false, error: '이 메시지는 글을 고칠 수 없어요.' };
    const p = patch || {};
    const text = String(p.text == null ? msg.text : p.text).trim().slice(0, msg.type === 'photo' ? 300 : 1000);
    if (!text && msg.type === 'text') return { ok: false, error: '내용을 적어 주세요.' };
    if (text === String(msg.text || '')) return { ok: true, message: msg, changed: false };
    msg.text = text;
    msg.editedAt = Date.now();
    persist();
    emit({});
    if (remote) {
      if (remote.updateMessage) remote.updateMessage(messageId, { text: text, editedAt: msg.editedAt }).catch(function () {});
      else remote.addMessage(msg).catch(function () {});
    }
    return { ok: true, message: msg, changed: true };
  }

  /* 여러 메시지 한 번에 삭제 — 삭제된 개수를 돌려준다 */
  function deleteMessages(messageIds) {
    const ids = (messageIds || []).filter(function (v) { return !!v; });
    let count = 0;
    ids.forEach(function (id) {
      const msg = state.messages.find(function (m) { return m.id === id; });
      if (!msg || msg.deleted) return;
      if (deleteMessage(id)) count++;
    });
    return { ok: true, count: count };
  }

  /* ---------------- 대화방 이름 바꾸기 · 지우기 ---------------- */
  function renameRoom(roomId, name) {
    const room = getRoom(roomId);
    if (!room) return { ok: false, error: '대화방을 찾을 수 없어요.' };
    const next = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 20);
    if (!next) return { ok: false, error: '방 이름을 적어 주세요.' };
    room.name = next;
    room.customName = true;
    if (room.type === 'group') room.customName = false;   // 단톡방은 name 자체가 제목
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, room: room };
  }

  /* 채팅방 삭제 — 모든 가족의 목록에서 빼고 그 방의 메시지는 '삭제된 메시지'로 바꾼다.
     v1.6.0: 방이 하나도 남지 않아도 '+ 새 톡방'으로 언제든 새로 만들 수 있어 마지막 방도 지울 수 있다.
     (실수 방지는 화면에서 두 번 확인으로 막는다 — '방 나가기'와 따로 둔다) */
  function deleteRoom(roomId) {
    return dropRoom(roomId);
  }

  /* =========================================================
     📎 파일 전송 — firebase 모드에서는 최대 10MB
     500KB 이하는 메시지 문서에 바로(fileData), 그보다 크면
     450KB 단위 청크(messages/{id}_cNNN, kind:'chunk')로 나눠 저장하고
     내려받을 때 parentId로 모아 원본 DataURL로 조립한다.
     (Firestore 보안 규칙 변경 없이 동작하도록 messages 컬렉션 안에 보관)
     ========================================================= */
  const FILE_LIMIT_DEMO = 2 * 1024 * 1024;
  const FILE_LIMIT_FIREBASE = 10 * 1024 * 1024;
  const FILE_INLINE_MAX = 500 * 1024;      // 이하는 메시지 문서에 바로
  const FILE_CHUNK_CHARS = 450 * 1024;     // base64 문자열 450KB 단위

  function fileLimitBytes() { return isFirebaseMode() ? FILE_LIMIT_FIREBASE : FILE_LIMIT_DEMO; }
  function fileLimitError() {
    return isFirebaseMode() ? '파일은 10MB 이하만 보낼 수 있어요.' : '파일은 2MB 이하만 보낼 수 있어요.';
  }
  function splitFileData(dataUrl, size) {
    const s = String(dataUrl || '');
    const step = Math.max(1024, Math.round(Number(size) || FILE_CHUNK_CHARS));
    const out = [];
    for (let i = 0; i < s.length; i += step) out.push(s.slice(i, i + step));
    return out.length ? out : [''];
  }
  function joinFileData(chunks) { return (chunks || []).join(''); }

  async function sendFile(roomId, opts) {
    const o = opts || {};
    const name = String(o.name || '').slice(0, 80) || '파일';
    const size = Math.max(0, Number(o.size) || 0);
    const mime = String(o.mime || 'application/octet-stream');
    const dataUrl = String(o.dataUrl || '');
    if (!dataUrl) return { ok: false, error: '파일을 읽지 못했어요.' };
    if (size > fileLimitBytes()) return { ok: false, error: fileLimitError() };

    // 로컬 저장(localStorage)·데모 탭 동기화까지 고려해 청크는 firebase 실연결에서만 쓴다
    const chunked = isFirebaseMode() && !!remote && size > FILE_INLINE_MAX;
    const chunks = chunked ? splitFileData(dataUrl, FILE_CHUNK_CHARS) : null;
    const file = { name: name, size: size, mime: mime, chunked: chunked };
    if (chunked) file.chunks = chunks.length;

    const msg = sendMessage(roomId, {
      type: 'file', text: name, file: file, fileData: chunked ? null : dataUrl
    });
    if (!msg) return { ok: false, error: '대화방을 찾을 수 없어요.' };

    if (chunked) {
      try {
        await remote.addFileChunks(msg.id, chunks, msg.createdAt);
      } catch (err) {
        console.warn('[가족톡] 파일 청크 업로드 실패', err && err.message);
        return { ok: false, error: '파일을 올리지 못했어요. 잠시 후 다시 시도해 주세요.', message: msg };
      }
    }
    return { ok: true, message: msg, chunked: chunked, chunks: chunked ? chunks.length : 1 };
  }

  /* 내려받기·미리보기용 DataURL — 청크 파일은 처음 요청할 때 모아서 조립한다 */
  async function fileDataOf(messageId) {
    if (fileCache[messageId]) return fileCache[messageId];
    const msg = state.messages.find(function (m) { return m.id === messageId; });
    if (!msg) return null;
    if (msg.fileData) { fileCache[messageId] = msg.fileData; return msg.fileData; }
    if (!remote || !msg.file || !msg.file.chunked) return null;
    const chunks = await remote.getFileChunks(messageId);
    if (!chunks.length) return null;
    const dataUrl = joinFileData(chunks);
    fileCache[messageId] = dataUrl;
    return dataUrl;
  }
  function fileReady(messageId) { return !!fileCache[messageId]; }

  function pinMessage(roomId, messageId) {
    state.pins[roomId] = messageId;
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    const room = getRoom(roomId);
    const msg = state.messages.find(function (m) { return m.id === messageId; });
    if (room && msg && window.FTPush && typeof window.FTPush.notice === 'function') {
      try { window.FTPush.notice(room, previewOf(msg)); } catch (e) {}
    }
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

  /* =========================================================
     가족 페이 — 용돈·미션·N빵 정산 기록부
     실제 돈은 오가지 않습니다. 계좌/토스 링크로 직접 송금하고
     여기에는 누가 얼마를 주고받았는지만 기록합니다.
     ========================================================= */
  function payList() {
    return (state.payLedger || []).slice().sort(function (a, b) { return b.createdAt - a.createdAt; });
  }
  function payEntry(entryId) {
    if (!entryId) return null;
    return (state.payLedger || []).find(function (e) { return e.id === entryId; }) || null;
  }
  function payAccountsOf(memberId) {
    return (state.payAccounts && state.payAccounts[memberId]) || null;
  }

  /* 엔트리 하나가 나에게 만드는 돈의 흐름(+받음 / -보냄) */
  function payAmountFor(entry, memberId) {
    if (!entry || !memberId) return 0;
    if (entry.kind === 'split') {
      const parts = entry.participants || [];
      if (entry.fromId === memberId) {
        return parts.reduce(function (sum, p) {
          if (p.memberId === memberId) return sum;
          return sum + (p.paidAt ? p.amount : 0);
        }, 0);
      }
      const mine = parts.find(function (p) { return p.memberId === memberId; });
      return mine && mine.paidAt ? -mine.amount : 0;
    }
    if (entry.toId === memberId) return entry.amount;
    if (entry.fromId === memberId) return -entry.amount;
    return 0;
  }

  function payFlows(memberId) {
    const flows = [];
    (state.payLedger || []).forEach(function (entry) {
      if (entry.kind === 'split') {
        const parts = entry.participants || [];
        if (entry.fromId === memberId) {
          parts.forEach(function (p) {
            if (p.memberId === memberId || !p.paidAt) return;
            flows.push({ ts: p.paidAt, amount: p.amount, entry: entry });
          });
        } else {
          const mine = parts.find(function (p) { return p.memberId === memberId; });
          if (mine && mine.paidAt) flows.push({ ts: mine.paidAt, amount: -mine.amount, entry: entry });
        }
        return;
      }
      if (entry.toId === memberId) flows.push({ ts: entry.createdAt, amount: entry.amount, entry: entry });
      if (entry.fromId === memberId) flows.push({ ts: entry.createdAt, amount: -entry.amount, entry: entry });
    });
    return flows;
  }

  function payBalance(memberId) {
    return payFlows(memberId).reduce(function (sum, f) { return sum + f.amount; }, 0);
  }

  function payMonthSummary(memberId) {
    const now = new Date();
    let received = 0, sent = 0;
    payFlows(memberId).forEach(function (f) {
      const d = new Date(f.ts);
      if (d.getFullYear() !== now.getFullYear() || d.getMonth() !== now.getMonth()) return;
      if (f.amount > 0) received += f.amount;
      else sent += -f.amount;
    });
    return { received: received, sent: sent };
  }

  function payInvolved(entry, memberId) {
    if (!entry) return false;
    if (entry.fromId === memberId || entry.toId === memberId) return true;
    return (entry.participants || []).some(function (p) { return p.memberId === memberId; });
  }

  function payTransactions(memberId, filter) {
    return payList().filter(function (entry) { return payInvolved(entry, memberId); })
      .map(function (entry) { return { entry: entry, amount: payAmountFor(entry, memberId) }; })
      .filter(function (row) {
        if (filter === 'in') return row.amount > 0;
        if (filter === 'out') return row.amount < 0;
        if (filter === 'split') return row.entry.kind === 'split';
        return true;
      });
  }

  function missionsOf(filter) {
    const list = (state.missions || []).slice().sort(function (a, b) {
      if (a.status !== b.status) return a.status === 'open' ? -1 : 1;
      return b.createdAt - a.createdAt;
    });
    if (filter === 'open') return list.filter(function (m) { return m.status !== 'done'; });
    if (filter === 'done') return list.filter(function (m) { return m.status === 'done'; });
    return list;
  }

  /* =========================================================
     🧭 여행 가이드북 (data/courses.json — 정적 데이터)
     ========================================================= */
  let travelData = null;
  let travelPromise = null;

  function loadTravel() {
    if (travelPromise) return travelPromise;
    travelPromise = fetch('data/courses.json', { cache: 'no-cache' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (json) {
        const list = (json && Array.isArray(json.courses)) ? json.courses : [];
        travelData = { meta: (json && json.meta) || {}, courses: list, error: null };
        emit({ travel: true });
        return travelData;
      })
      .catch(function (err) {
        console.warn('[가족톡] 여행 가이드북 데이터를 불러오지 못했어요.', err && err.message);
        travelData = { meta: { error: (err && err.message) || 'load-failed' }, courses: [] };
        emit({ travel: true });
        return travelData;
      });
    return travelPromise;
  }
  function travelCourses() { return travelData ? travelData.courses.slice() : []; }
  function travelMeta() { return (travelData && travelData.meta) || {}; }
  function travelLoaded() { return !!(travelData && travelData.courses.length); }
  function travelCourse(courseId) {
    if (!courseId || !travelData) return null;
    return travelData.courses.find(function (c) { return c.id === courseId; }) || null;
  }
  function travelCourseOfMessage(message) {
    return message && message.travel ? travelCourse(message.travel.courseId) : null;
  }
  function sendTravel(roomId, courseId, opts) {
    const course = travelCourse(courseId);
    if (!course) return { ok: false, error: '여행 코스를 찾을 수 없어요.' };
    const o = opts || {};
    const travel = { courseId: course.id, title: course.title, category: course.category };
    if (o.durationLabel) travel.durationLabel = String(o.durationLabel).slice(0, 12);
    if (o.nights != null) travel.nights = Number(o.nights) || 0;
    if (o.days != null) travel.days = Number(o.days) || 0;
    if (o.estimateTotal != null) travel.estimateTotal = Math.max(0, Math.round(Number(o.estimateTotal) || 0));
    if (o.people != null) travel.people = Number(o.people) || 0;
    if (o.modeLabel) travel.modeLabel = String(o.modeLabel).slice(0, 12);
    const msg = sendMessage(roomId, {
      type: 'travel',
      text: course.title + (o.durationLabel ? ' · ' + o.durationLabel : ''),
      travel: travel
    });
    if (!msg) return { ok: false, error: '채팅방을 찾을 수 없어요.' };
    return { ok: true, message: msg, course: course };
  }

  /* ---------------- 내 여행 취향 (숨긴 코스 · 내 메모/제목) ---------------- */
  function travelPrefsOf() {
    if (!state.travelPrefs || typeof state.travelPrefs !== 'object') state.travelPrefs = { hidden: [], notes: {} };
    if (!Array.isArray(state.travelPrefs.hidden)) state.travelPrefs.hidden = [];
    if (!state.travelPrefs.notes || typeof state.travelPrefs.notes !== 'object') state.travelPrefs.notes = {};
    return state.travelPrefs;
  }
  function travelPref(courseId) {
    const notes = travelPrefsOf().notes;
    return notes[courseId] || null;
  }
  function travelHidden(courseId) {
    return travelPrefsOf().hidden.indexOf(courseId) >= 0;
  }
  function travelTitle(course) {
    if (!course) return '';
    const pref = travelPref(course.id);
    return (pref && pref.title) ? pref.title : course.title;
  }
  function travelMemo(courseId) {
    const pref = travelPref(courseId);
    return (pref && pref.memo) ? pref.memo : '';
  }
  function hideTravelCourse(courseId) {
    const course = travelCourse(courseId);
    if (!course) return { ok: false, error: '여행 코스를 찾을 수 없어요.' };
    const hidden = travelPrefsOf().hidden;
    if (hidden.indexOf(courseId) < 0) hidden.push(courseId);
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true };
  }
  function showTravelCourse(courseId) {
    const hidden = travelPrefsOf().hidden;
    const i = hidden.indexOf(courseId);
    if (i >= 0) hidden.splice(i, 1);
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true };
  }
  function restoreTravelCourses() {
    travelPrefsOf().hidden = [];
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true };
  }
  function updateTravelNote(courseId, patch) {
    const course = travelCourse(courseId);
    if (!course) return { ok: false, error: '여행 코스를 찾을 수 없어요.' };
    const prefs = travelPrefsOf();
    const p = patch || {};
    const next = Object.assign({}, prefs.notes[courseId] || {});
    if (typeof p.title === 'string') next.title = p.title.trim().slice(0, 40);
    if (typeof p.memo === 'string') next.memo = p.memo.trim().slice(0, 400);
    next.updatedAt = Date.now();
    if (!next.title && !next.memo) delete prefs.notes[courseId];
    else prefs.notes[courseId] = next;
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, pref: prefs.notes[courseId] || null };
  }

  function familyRoomId() {
    const id = myId();
    const group = state.rooms.find(function (r) {
      return r.type === 'group' && (!id || r.memberIds.includes(id));
    });
    if (group) return group.id;
    return state.rooms[0] ? state.rooms[0].id : null;
  }

  function cleanAmount(value) {
    return Math.round(Number(String(value == null ? '' : value).replace(/[^0-9]/g, '')) || 0);
  }

  function sendAllowance(opts) {
    const fromId = myId();
    if (!fromId) return { ok: false, error: '먼저 가족톡에 입장해 주세요.' };
    const o = opts || {};
    const to = state.members.find(function (m) { return m.id === o.toId; });
    if (!to || to.id === fromId) return { ok: false, error: '받는 가족을 골라 주세요.' };
    const amount = cleanAmount(o.amount);
    if (amount < 100) return { ok: false, error: '금액은 100원 이상으로 정해 주세요.' };
    if (amount > 1000000) return { ok: false, error: '한 번에 100만원까지 보낼 수 있어요.' };
    const memo = String(o.memo || '').trim().slice(0, 60);
    let roomId = o.roomId;
    const room = roomId ? getRoom(roomId) : null;
    if (!room || !room.memberIds.includes(fromId)) roomId = familyRoomId();
    if (!roomId) return { ok: false, error: '보낼 대화방이 없어요.' };

    const entry = {
      id: uid('pay'), kind: 'allowance', fromId: fromId, toId: to.id, amount: amount,
      memo: memo, roomId: roomId, messageId: null, createdAt: Date.now(), transferredAt: null
    };
    state.payLedger.push(entry);
    const msg = sendMessage(roomId, { type: 'pay', text: memo, pay: { kind: 'allowance', entryId: entry.id } });
    entry.messageId = msg ? msg.id : null;
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, entry: entry, message: msg };
  }

  function createSplit(opts) {
    const fromId = myId();
    if (!fromId) return { ok: false, error: '먼저 가족톡에 입장해 주세요.' };
    const o = opts || {};
    const total = cleanAmount(o.total);
    if (total < 100) return { ok: false, error: '총액은 100원 이상으로 입력해 주세요.' };
    if (total > 5000000) return { ok: false, error: '한 번에 500만원까지 정산할 수 있어요.' };
    const ids = [];
    (o.participantIds || []).forEach(function (id) {
      if (ids.indexOf(id) < 0 && state.members.some(function (m) { return m.id === id; })) ids.push(id);
    });
    if (ids.length < 2) return { ok: false, error: '정산할 가족을 두 명 이상 골라 주세요.' };
    const now = Date.now();
    const shares = splitShares(total, ids.length);
    const participants = ids.map(function (id, i) {
      return { memberId: id, amount: shares[i], paidAt: id === fromId ? now : null };
    });
    const memo = String(o.memo || '').trim().slice(0, 60) || 'N빵 정산';
    let roomId = o.roomId;
    if (!roomId || !getRoom(roomId)) roomId = familyRoomId();
    if (!roomId) return { ok: false, error: '보낼 대화방이 없어요.' };

    const entry = {
      id: uid('pay'), kind: 'split', fromId: fromId, total: total, participants: participants,
      memo: memo, roomId: roomId, messageId: null, createdAt: now
    };
    state.payLedger.push(entry);
    const msg = sendMessage(roomId, { type: 'pay', text: memo, pay: { kind: 'split', entryId: entry.id, total: total } });
    entry.messageId = msg ? msg.id : null;
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, entry: entry, message: msg, shares: shares };
  }

  function addMission(opts) {
    const fromId = myId();
    if (!fromId) return { ok: false, error: '먼저 가족톡에 입장해 주세요.' };
    const o = opts || {};
    const title = String(o.title || '').trim().slice(0, 30);
    if (!title) return { ok: false, error: '미션 이름을 적어 주세요.' };
    const reward = cleanAmount(o.reward);
    if (reward < 100) return { ok: false, error: '보상은 100원 이상으로 정해 주세요.' };
    if (reward > 100000) return { ok: false, error: '한 미션 보상은 10만원까지예요.' };
    const assignee = state.members.find(function (m) { return m.id === o.assigneeId; });
    if (!assignee) return { ok: false, error: '미션을 맡을 가족을 골라 주세요.' };
    const mission = {
      id: uid('ms'), title: title, reward: reward, assigneeId: assignee.id,
      createdBy: fromId, status: 'open', createdAt: Date.now(), doneAt: null
    };
    state.missions.push(mission);
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, mission: mission };
  }

  function completeMission(missionId) {
    const mission = (state.missions || []).find(function (m) { return m.id === missionId; });
    if (!mission) return { ok: false, error: '미션을 찾을 수 없어요.' };
    if (mission.status === 'done') return { ok: false, error: '이미 완료한 미션이에요.' };
    mission.status = 'done';
    mission.doneAt = Date.now();
    const entry = {
      id: uid('pay'), kind: 'mission', fromId: mission.createdBy, toId: mission.assigneeId,
      amount: mission.reward, memo: mission.title, roomId: familyRoomId(), messageId: null,
      createdAt: Date.now(), transferredAt: null, missionId: mission.id
    };
    state.payLedger.push(entry);
    const msg = entry.roomId
      ? sendMessage(entry.roomId, { type: 'pay', text: mission.title, pay: { kind: 'mission', entryId: entry.id } })
      : null;
    entry.messageId = msg ? msg.id : null;
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, entry: entry, message: msg };
  }

  function markSplitPaid(entryId, memberId) {
    const entry = payEntry(entryId);
    if (!entry || entry.kind !== 'split') return { ok: false, error: '정산 항목을 찾을 수 없어요.' };
    const person = (entry.participants || []).find(function (p) { return p.memberId === memberId; });
    if (!person) return { ok: false, error: '이 정산에 참여한 가족이 아니에요.' };
    if (person.paidAt) return { ok: false, error: '이미 정산 완료했어요.' };
    person.paidAt = Date.now();
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, entry: entry };
  }

  function markTransferred(entryId) {
    const entry = payEntry(entryId);
    if (!entry || entry.kind === 'split') return { ok: false, error: '송금 항목을 찾을 수 없어요.' };
    entry.transferredAt = Date.now();
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, entry: entry };
  }

  /* 용돈·미션 보상 기록 고치기 (금액·메모) — N빵 정산은 updateSplit */
  function updatePayEntry(entryId, patch) {
    const entry = payEntry(entryId);
    if (!entry) return { ok: false, error: '내역을 찾을 수 없어요.' };
    if (entry.kind === 'split') return updateSplit(entryId, patch);
    if (entry.kind === 'mission') return { ok: false, error: '미션 보상은 미션에서 고쳐 주세요.' };
    const p = patch || {};
    if (p.amount != null) {
      const amount = cleanAmount(p.amount);
      if (amount < 100) return { ok: false, error: '금액은 100원 이상으로 정해 주세요.' };
      if (amount > 1000000) return { ok: false, error: '한 번에 100만원까지예요.' };
      entry.amount = amount;
    }
    if (typeof p.memo === 'string') entry.memo = p.memo.trim().slice(0, 60);
    if (entry.messageId) {
      const msg = state.messages.find(function (m) { return m.id === entry.messageId; });
      if (msg && !msg.deleted) {
        msg.text = entry.memo || '';
        if (msg.pay) msg.pay = Object.assign({}, msg.pay, { amount: entry.amount });
        if (remote && remote.updateMessage) remote.updateMessage(msg.id, { text: msg.text, pay: msg.pay }).catch(function () {});
      }
    }
    entry.editedAt = Date.now();
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, entry: entry };
  }

  /* N빵 정산 고치기 (총액·메모) — 참여자와 이미 정산한 사람은 그대로 두고 금액만 다시 나눈다 */
  function updateSplit(entryId, patch) {
    const entry = payEntry(entryId);
    if (!entry || entry.kind !== 'split') return { ok: false, error: '정산 항목을 찾을 수 없어요.' };
    const p = patch || {};
    const parts = entry.participants || [];
    if (p.total != null) {
      const total = cleanAmount(p.total);
      if (total < 100) return { ok: false, error: '총액은 100원 이상으로 입력해 주세요.' };
      if (total > 5000000) return { ok: false, error: '한 번에 500만원까지 정산할 수 있어요.' };
      const shares = splitShares(total, Math.max(1, parts.length));
      parts.forEach(function (person, i) { person.amount = shares[i]; });
      entry.total = total;
    }
    if (typeof p.memo === 'string') entry.memo = p.memo.trim().slice(0, 60) || 'N빵 정산';
    if (entry.messageId) {
      const msg = state.messages.find(function (m) { return m.id === entry.messageId; });
      if (msg && !msg.deleted) {
        msg.text = entry.memo || '';
        if (msg.pay) msg.pay = Object.assign({}, msg.pay, { total: entry.total });
        if (remote && remote.updateMessage) remote.updateMessage(msg.id, { text: msg.text, pay: msg.pay }).catch(function () {});
      }
    }
    entry.editedAt = Date.now();
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, entry: entry };
  }

  /* 페이 기록 삭제 — 기록과 그 기록의 채팅 카드를 함께 지운다 */
  function deletePayEntry(entryId) {
    const i = (state.payLedger || []).findIndex(function (e) { return e.id === entryId; });
    if (i < 0) return { ok: false, error: '내역을 찾을 수 없어요.' };
    const entry = state.payLedger[i];
    state.payLedger.splice(i, 1);
    (state.baeminOrders || []).forEach(function (o) {
      if (o.payEntryId === entryId) o.payEntryId = null;
    });
    if (entry.messageId) deleteMessage(entry.messageId);
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, entry: entry };
  }
  function deleteSplit(entryId) {
    const entry = payEntry(entryId);
    if (!entry || entry.kind !== 'split') return { ok: false, error: '정산 항목을 찾을 수 없어요.' };
    return deletePayEntry(entryId);
  }

  /* 미션 고치기·삭제 — 아직 지급 전(open)인 미션만 */
  function updateMission(missionId, patch) {
    const mission = (state.missions || []).find(function (m) { return m.id === missionId; });
    if (!mission) return { ok: false, error: '미션을 찾을 수 없어요.' };
    if (mission.status === 'done') return { ok: false, error: '이미 지급한 미션은 고칠 수 없어요.' };
    const p = patch || {};
    if (typeof p.title === 'string') {
      const title = p.title.trim().slice(0, 30);
      if (!title) return { ok: false, error: '미션 이름을 적어 주세요.' };
      mission.title = title;
    }
    if (p.reward != null) {
      const reward = cleanAmount(p.reward);
      if (reward < 100) return { ok: false, error: '보상은 100원 이상으로 정해 주세요.' };
      if (reward > 100000) return { ok: false, error: '한 미션 보상은 10만원까지예요.' };
      mission.reward = reward;
    }
    if (p.assigneeId && state.members.some(function (m) { return m.id === p.assigneeId; })) {
      mission.assigneeId = p.assigneeId;
    }
    mission.editedAt = Date.now();
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, mission: mission };
  }
  function deleteMission(missionId) {
    const i = (state.missions || []).findIndex(function (m) { return m.id === missionId; });
    if (i < 0) return { ok: false, error: '미션을 찾을 수 없어요.' };
    const mission = state.missions[i];
    if (mission.status === 'done') return { ok: false, error: '이미 지급한 미션은 지울 수 없어요.' };
    state.missions.splice(i, 1);
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, mission: mission };
  }

  function savePayAccount(patch) {
    const id = myId();
    if (!id) return { ok: false, error: '먼저 가족톡에 입장해 주세요.' };
    const p = patch || {};
    const type = p.type === 'toss' ? 'toss' : (p.type === 'bank' ? 'bank' : 'none');
    if (type === 'none') {
      delete state.payAccounts[id];
      persist(); emit({});
      if (remote) remote.saveMeta(metaOf()).catch(function () {});
      return { ok: true, account: null };
    }
    const holder = String(p.holder || '').trim().slice(0, 20) || ((me() || {}).name || '');
    if (type === 'toss') {
      const url = String(p.url || '').trim();
      if (!/^https?:\/\/([a-z0-9-]+\.)?toss\.me\/\S+$/i.test(url)) {
        return { ok: false, error: '토스 송금 링크는 https://toss.me/... 형식으로 넣어 주세요.' };
      }
      state.payAccounts[id] = { type: 'toss', url: url, holder: holder, updatedAt: Date.now() };
    } else {
      const bank = String(p.bank || '').trim().slice(0, 20);
      const number = String(p.number || '').replace(/[^0-9-]/g, '').slice(0, 30);
      if (!bank) return { ok: false, error: '은행을 골라 주세요.' };
      if (number.replace(/[^0-9]/g, '').length < 6) return { ok: false, error: '계좌번호를 정확히 넣어 주세요.' };
      state.payAccounts[id] = { type: 'bank', bank: bank, number: number, holder: holder, updatedAt: Date.now() };
    }
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, account: state.payAccounts[id] };
  }

  function accountLabel(account) {
    if (!account) return '';
    if (account.type === 'toss') return '토스 송금 링크';
    return (account.bank || '계좌') + ' ' + (account.number || '');
  }

  /* =========================================================
     🛒 쿠팡 공용 장바구니 · 택배 보드
     가족이 같이 담고, 주문하고, 도착까지 확인하는 목록
     ========================================================= */
  function shoppingList() {
    return (state.shoppingItems || []).slice().sort(function (a, b) { return b.createdAt - a.createdAt; });
  }
  function shoppingItem(itemId) {
    if (!itemId) return null;
    return (state.shoppingItems || []).find(function (i) { return i.id === itemId; }) || null;
  }
  function shoppingByStatus(status) {
    return shoppingList().filter(function (i) { return i.status === status; });
  }
  function shoppingCounts() {
    const out = { cart: 0, ordered: 0, arrived: 0, total: 0 };
    (state.shoppingItems || []).forEach(function (i) {
      if (i.status === 'arrived') out.arrived++;
      else if (i.status === 'ordered' || i.status === 'shipping') out.ordered++;
      else out.cart++;
    });
    out.total = out.cart + out.ordered + out.arrived;
    return out;
  }
  function shoppingItemForMessage(messageId) {
    if (!messageId) return null;
    return (state.shoppingItems || []).find(function (i) { return i.messageId === messageId; }) || null;
  }
  function shoppingLineTotal(item) {
    if (!item) return 0;
    return Math.round((Number(item.price) || 0) * (Number(item.qty) || 0));
  }
  function cleanShipping(v) { return v === 'normal' ? 'normal' : 'rocket'; }

  /* 택배 송장번호 — 숫자만 남기고 4자리 미만은 비워 둔다 (선택 입력) */
  function cleanTracking(v) {
    const t = String(v == null ? '' : v).replace(/[^0-9-]/g, '').replace(/-{2,}/g, '-').replace(/^-+|-+$/g, '').slice(0, 24);
    return t.replace(/[^0-9]/g, '').length >= 4 ? t : '';
  }

  /* 송장번호 → 택배 조회 링크 (네이버 검색이 운송장 조회 결과를 바로 보여 준다) */
  function trackingUrl(code) {
    const t = cleanTracking(code);
    if (!t) return '';
    return 'https://search.naver.com/search.naver?query=' + encodeURIComponent(t);
  }

  function addShoppingItem(opts) {
    const id = myId();
    if (!id) return { ok: false, error: '먼저 가족톡에 입장해 주세요.' };
    const o = opts || {};
    const name = String(o.name || '').trim().slice(0, 40);
    if (!name) return { ok: false, error: '품목 이름을 적어 주세요.' };
    const qty = Math.max(1, Math.min(99, Math.round(Number(o.qty) || 1)));
    const price = Math.max(0, Math.min(1000000, cleanAmount(o.price)));
    let url = String(o.url || '').trim();
    if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;
    if (url && !/^https?:\/\/[^\s]+$/i.test(url)) return { ok: false, error: '쿠팡 링크 형식을 확인해 주세요.' };
    if (o.messageId && shoppingItemForMessage(o.messageId)) {
      return { ok: false, error: '이미 공용 장바구니에 담긴 상품이에요.' };
    }
    const item = {
      id: uid('shop'), name: name, qty: qty, price: price, shipping: cleanShipping(o.shipping),
      url: url, requesterId: id, status: 'in_cart', ordererId: null,
      note: String(o.note || '').trim().slice(0, 60), messageId: o.messageId || null,
      tracking: cleanTracking(o.tracking), courier: String(o.courier || '').trim().slice(0, 20),
      createdAt: Date.now(), orderedAt: null, shippingAt: null, arrivedAt: null
    };
    state.shoppingItems.push(item);
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, item: item };
  }

  function updateShoppingItem(itemId, patch) {
    const item = shoppingItem(itemId);
    if (!item) return { ok: false, error: '품목을 찾을 수 없어요.' };
    const p = patch || {};
    if (typeof p.name === 'string') {
      const name = p.name.trim().slice(0, 40);
      if (!name) return { ok: false, error: '품목 이름을 적어 주세요.' };
      item.name = name;
    }
    if (p.qty != null) item.qty = Math.max(1, Math.min(99, Math.round(Number(p.qty) || 1)));
    if (p.price != null) item.price = Math.max(0, Math.min(1000000, cleanAmount(p.price)));
    if (p.shipping) item.shipping = cleanShipping(p.shipping);
    if (typeof p.url === 'string') {
      let url = p.url.trim();
      if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;
      item.url = /^https?:\/\/[^\s]+$/i.test(url) ? url : '';
    }
    if (typeof p.note === 'string') item.note = p.note.trim().slice(0, 60);
    if (typeof p.tracking === 'string') item.tracking = cleanTracking(p.tracking);
    if (typeof p.courier === 'string') item.courier = p.courier.trim().slice(0, 20);
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, item: item };
  }

  /* 진행 상태를 한 번에 바꾸고, 가족방에 바로 상태 알림을 올린다 (v1.6.1 — 1탭 배송알림) */
  function shopStatusText(item, status) {
    const who = me();
    const qty = ' ×' + item.qty;
    if (status === 'ordered') {
      return '🛒 쿠팡 주문 완료 · ' + item.name + qty +
        (who ? ' · 주문자 ' + who.name : '') + (item.note ? ' (' + item.note + ')' : '');
    }
    if (status === 'shipping') {
      return '🚚 쿠팡 배송 시작했어요! · ' + item.name + qty +
        (item.tracking ? ' · 송장 ' + item.tracking : '');
    }
    if (status === 'arrived') {
      return '🎉 쿠팡 도착했어요! · ' + item.name + qty;
    }
    return '';
  }

  function setShoppingStatus(itemId, status, opts) {
    const item = shoppingItem(itemId);
    if (!item) return { ok: false, error: '품목을 찾을 수 없어요.' };
    const id = myId();
    if (!id) return { ok: false, error: '먼저 가족톡에 입장해 주세요.' };
    if (SHOP_STATUSES.indexOf(status) < 0) return { ok: false, error: '알 수 없는 상태예요.' };
    const o = opts || {};
    if (typeof o.note === 'string' && o.note.trim()) item.note = o.note.trim().slice(0, 60);
    if (typeof o.tracking === 'string') item.tracking = cleanTracking(o.tracking);
    if (item.status === status) return { ok: true, item: item, changed: false, message: null, text: '' };
    item.status = status;
    if (status === 'ordered') { item.ordererId = id; item.orderedAt = Date.now(); item.shippingAt = null; item.arrivedAt = null; }
    if (status === 'shipping') {
      if (!item.ordererId) item.ordererId = id;
      if (!item.orderedAt) item.orderedAt = Date.now();
      item.shippingAt = Date.now();
      item.arrivedAt = null;
    }
    if (status === 'arrived') {
      if (!item.ordererId) item.ordererId = id;
      if (!item.orderedAt) item.orderedAt = Date.now();
      item.arrivedAt = Date.now();
    }
    if (status === 'in_cart') { item.orderedAt = null; item.shippingAt = null; item.arrivedAt = null; }
    const text = shopStatusText(item, status);
    const roomId = familyRoomId();
    let msg = null;
    if (roomId && text) msg = sendMessage(roomId, { type: 'text', text: text });
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, item: item, changed: true, message: msg, text: text };
  }

  function markShoppingOrdered(itemId, note) {
    const item = shoppingItem(itemId);
    if (!item) return { ok: false, error: '품목을 찾을 수 없어요.' };
    if (!myId()) return { ok: false, error: '먼저 가족톡에 입장해 주세요.' };
    if (item.status !== 'in_cart') return { ok: false, error: '이미 주문한 품목이에요.' };
    return setShoppingStatus(itemId, 'ordered', { note: note });
  }

  function markShoppingShipping(itemId, opts) {
    const item = shoppingItem(itemId);
    if (!item) return { ok: false, error: '품목을 찾을 수 없어요.' };
    if (!myId()) return { ok: false, error: '먼저 가족톡에 입장해 주세요.' };
    if (item.status !== 'ordered') return { ok: false, error: '주문 완료된 품목만 배송중으로 바꿀 수 있어요.' };
    return setShoppingStatus(itemId, 'shipping', opts);
  }

  function markShoppingArrived(itemId, note) {
    const item = shoppingItem(itemId);
    if (!item) return { ok: false, error: '품목을 찾을 수 없어요.' };
    if (item.status !== 'ordered' && item.status !== 'shipping') {
      return { ok: false, error: '주문 완료된 품목만 도착 체크할 수 있어요.' };
    }
    return setShoppingStatus(itemId, 'arrived', { note: note });
  }

  function removeShoppingItem(itemId) {
    const i = (state.shoppingItems || []).findIndex(function (x) { return x.id === itemId; });
    if (i < 0) return { ok: false, error: '품목을 찾을 수 없어요.' };
    state.shoppingItems.splice(i, 1);
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true };
  }

  /* =========================================================
     📌 채팅방 상단 '장바구니·배달' 요약 (v1.6.1)
     지금 담겨 있거나 진행 중인 것만 한 줄로 — 없는 항목은 빼고 보여 준다.
     ========================================================= */
  function shopNotice() {
    const c = shoppingCounts();
    const cActive = c.cart + c.ordered;              // 담김 + 주문·배송중
    const bmOpen = (state.baeminOrders || []).filter(function (o) { return o.status === 'open'; });
    const e = coupangEatsCounts();
    const eActive = e.cart + e.ordered;
    if (!cActive && !bmOpen.length && !eActive) return null;
    const parts = [];
    if (cActive) parts.push('쿠팡 ' + cActive + '건');
    if (bmOpen.length) parts.push('배민 ' + bmOpen.length + '건(주문중)');
    if (eActive) parts.push('쿠팡이츠 ' + eActive + '건');
    const names = [];
    shoppingList().forEach(function (i) { if (i.status !== 'arrived') names.push(i.name); });
    bmOpen.slice().sort(function (a, b) { return b.createdAt - a.createdAt; }).forEach(function (o) {
      names.push(o.store || o.title);
    });
    coupangEatsList().forEach(function (o) { if (o.status !== 'arrived') names.push(coupangEatsLabel(o)); });
    const shown = names.slice(0, 2);
    const more = names.length - shown.length;
    const countsText = parts.join(' · ');
    return {
      total: cActive + bmOpen.length + eActive,
      countsText: countsText,
      itemsText: shown.join(' · ') + (more > 0 ? ' 외 ' + more : ''),
      section: cActive ? 'coupang' : (bmOpen.length ? 'baemin' : 'eats'),
      text: '장바구니 · ' + countsText
    };
  }

  /* =========================================================
     🛵 배민 가족 공동 주문판
     가족이 각자 메뉴를 담고, 합계를 보고, N빵으로 마무리
     ========================================================= */
  function baeminList() {
    return (state.baeminOrders || []).slice().sort(function (a, b) {
      if (a.status !== b.status) return a.status === 'open' ? -1 : 1;
      return b.createdAt - a.createdAt;
    });
  }
  function baeminOrder(orderId) {
    if (!orderId) return null;
    return (state.baeminOrders || []).find(function (o) { return o.id === orderId; }) || null;
  }
  function baeminItems(order) {
    if (!order) return [];
    return (order.items || []).slice().sort(function (a, b) { return a.addedAt - b.addedAt; });
  }
  function baeminTotal(order) {
    return baeminItems(order).reduce(function (sum, i) {
      return sum + Math.round((Number(i.price) || 0) * (Number(i.qty) || 0));
    }, 0);
  }
  function baeminMemberTotals(order) {
    const map = {};
    baeminItems(order).forEach(function (i) {
      if (!map[i.memberId]) map[i.memberId] = { memberId: i.memberId, amount: 0, count: 0 };
      map[i.memberId].amount += Math.round((Number(i.price) || 0) * (Number(i.qty) || 0));
      map[i.memberId].count += (Number(i.qty) || 0);
    });
    return Object.keys(map).map(function (k) { return map[k]; });
  }
  function baeminFor(message) {
    if (!message || message.type !== 'baemin') return null;
    return baeminOrder((message.baemin || {}).orderId);
  }

  /* 배민 '함께주문' 링크 정리 — 주소만 넣어도 https:// 를 붙여 준다 */
  function cleanBaeminLink(link) {
    let url = String(link || '').trim();
    if (!url) return '';
    if (!/^https?:\/\//i.test(url)) url = 'https://' + url.replace(/^\/+/, '');
    return /^https?:\/\/[^\s]+$/i.test(url) ? url.slice(0, 300) : '';
  }

  function createBaeminOrder(opts) {
    const id = myId();
    if (!id) return { ok: false, error: '먼저 가족톡에 입장해 주세요.' };
    const o = opts || {};
    const store = String(o.store || '').trim().slice(0, 30);
    const link = cleanBaeminLink(o.link);
    if (o.link && !link) return { ok: false, error: '배민 함께주문 링크 형식을 확인해 주세요.' };
    let title = String(o.title || '').trim().slice(0, 30);
    if (!title) title = store ? (store + ' 함께주문').slice(0, 30) : (link ? '배민 함께주문' : '');
    if (!title) return { ok: false, error: '가게명을 적거나 함께주문 링크를 넣어 주세요.' };
    let roomId = o.roomId;
    if (!roomId || !getRoom(roomId)) roomId = familyRoomId();
    if (!roomId) return { ok: false, error: '주문판을 올릴 대화방이 없어요.' };
    const order = {
      id: uid('bm'), title: title, store: store,
      note: String(o.note || '').trim().slice(0, 40),
      when: String(o.when || '').trim().slice(0, 30),
      link: link,
      roomId: roomId, createdBy: id, createdAt: Date.now(), status: 'open',
      closedAt: null, payEntryId: null, messageId: null, items: [],
      deliveryStatus: 'none', deliveryBy: null, deliveryAt: null
    };
    state.baeminOrders.push(order);
    const msg = sendMessage(roomId, { type: 'baemin', text: title, baemin: { orderId: order.id } });
    order.messageId = msg ? msg.id : null;
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, order: order, message: msg };
  }

  /* 주문판 머리말(제목·가게명·희망 시간·마감 메모) 다듬기 — 마감 전에 누구나 */
  function updateBaeminOrder(orderId, patch) {
    const order = baeminOrder(orderId);
    if (!order) return { ok: false, error: '주문판을 찾을 수 없어요.' };
    if (order.status === 'closed') return { ok: false, error: '마감된 주문판이에요.' };
    const p = patch || {};
    if (typeof p.title === 'string' && p.title.trim()) order.title = p.title.trim().slice(0, 30);
    if (typeof p.store === 'string') order.store = p.store.trim().slice(0, 30);
    if (typeof p.note === 'string') order.note = p.note.trim().slice(0, 40);
    if (typeof p.when === 'string') order.when = p.when.trim().slice(0, 30);
    if (typeof p.link === 'string') {
      const link = cleanBaeminLink(p.link);
      if (p.link.trim() && !link) return { ok: false, error: '배민 함께주문 링크 형식을 확인해 주세요.' };
      order.link = link;
    }
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, order: order };
  }

  function addBaeminItem(orderId, opts) {
    const order = baeminOrder(orderId);
    if (!order) return { ok: false, error: '주문판을 찾을 수 없어요.' };
    if (order.status === 'closed') return { ok: false, error: '마감된 주문판이에요.' };
    const o = opts || {};
    const member = state.members.find(function (m) { return m.id === o.memberId; }) || me();
    if (!member) return { ok: false, error: '메뉴를 담을 가족을 골라 주세요.' };
    const menu = String(o.menu || '').trim().slice(0, 30);
    if (!menu) return { ok: false, error: '메뉴 이름을 적어 주세요.' };
    const qty = Math.max(1, Math.min(20, Math.round(Number(o.qty) || 1)));
    const price = Math.min(200000, cleanAmount(o.price));
    const item = {
      id: uid('bmi'), memberId: member.id, menu: menu,
      option: String(o.option || '').trim().slice(0, 30), qty: qty, price: price, addedAt: Date.now()
    };
    order.items = order.items || [];
    order.items.push(item);
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, item: item, order: order };
  }

  function updateBaeminItem(orderId, itemId, patch) {
    const order = baeminOrder(orderId);
    if (!order) return { ok: false, error: '주문판을 찾을 수 없어요.' };
    if (order.status === 'closed') return { ok: false, error: '마감된 주문판이에요.' };
    const item = (order.items || []).find(function (i) { return i.id === itemId; });
    if (!item) return { ok: false, error: '메뉴를 찾을 수 없어요.' };
    const p = patch || {};
    if (typeof p.menu === 'string' && p.menu.trim()) item.menu = p.menu.trim().slice(0, 30);
    if (typeof p.option === 'string') item.option = p.option.trim().slice(0, 30);
    if (p.qty != null) item.qty = Math.max(1, Math.min(20, Math.round(Number(p.qty) || 1)));
    if (p.price != null) item.price = Math.min(200000, cleanAmount(p.price));
    if (p.memberId && state.members.some(function (m) { return m.id === p.memberId; })) item.memberId = p.memberId;
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, item: item, order: order };
  }

  function removeBaeminItem(orderId, itemId) {
    const order = baeminOrder(orderId);
    if (!order) return { ok: false, error: '주문판을 찾을 수 없어요.' };
    if (order.status === 'closed') return { ok: false, error: '마감된 주문판이에요.' };
    const i = (order.items || []).findIndex(function (x) { return x.id === itemId; });
    if (i < 0) return { ok: false, error: '메뉴를 찾을 수 없어요.' };
    order.items.splice(i, 1);
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, order: order };
  }

  function closeBaeminOrder(orderId) {
    const order = baeminOrder(orderId);
    if (!order) return { ok: false, error: '주문판을 찾을 수 없어요.' };
    if (order.status === 'closed') return { ok: false, error: '이미 주문을 마감했어요.' };
    if (!myId()) return { ok: false, error: '먼저 가족톡에 입장해 주세요.' };
    const total = baeminTotal(order);
    if (!baeminItems(order).length) return { ok: false, error: '메뉴를 하나 이상 담아 주세요.' };
    if (total < 100) return { ok: false, error: '금액을 아는 메뉴가 없어요. 가격을 채운 뒤 마감해 주세요.' };
    const ids = [];
    baeminItems(order).forEach(function (i) {
      if (i.memberId && ids.indexOf(i.memberId) < 0) ids.push(i.memberId);
    });
    const participantIds = ids.length >= 2 ? ids : state.members.map(function (m) { return m.id; });
    const res = createSplit({
      total: total, participantIds: participantIds,
      memo: order.title + ' N빵', roomId: order.roomId
    });
    if (!res.ok) return res;
    order.status = 'closed';
    order.closedAt = Date.now();
    order.payEntryId = res.entry.id;
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, order: order, entry: res.entry, total: total, participants: participantIds.length };
  }

  /* 주문판 자체를 지운다 — 목록에서 빼고, 채팅방의 주문판 카드는 '삭제된 주문판'으로 남긴다 */
  function deleteBaeminOrder(orderId) {
    const order = baeminOrder(orderId);
    if (!order) return { ok: false, error: '주문판을 찾을 수 없어요.' };
    const i = (state.baeminOrders || []).findIndex(function (o) { return o.id === orderId; });
    if (i >= 0) state.baeminOrders.splice(i, 1);
    persist();
    emit({});
    if (remote) {
      if (remote.deleteBaeminOrder) remote.deleteBaeminOrder(orderId).catch(function () {});
      else remote.saveMeta(metaOf()).catch(function () {});
    }
    return { ok: true, order: order };
  }

  /* 배민 주문판도 1탭으로 주문완료 → 조리·배달중 → 도착완료를 가족방에 알린다 (v1.6.1) */
  function baeminDeliveryLabel(status) {
    if (status === 'arrived') return '도착완료';
    if (status === 'delivering') return '조리·배달중';
    if (status === 'ordered') return '주문완료';
    return '';
  }

  function setBaeminDeliveryStatus(orderId, status) {
    const order = baeminOrder(orderId);
    if (!order) return { ok: false, error: '주문판을 찾을 수 없어요.' };
    const id = myId();
    if (!id) return { ok: false, error: '먼저 가족톡에 입장해 주세요.' };
    if (BM_DELIVERY.indexOf(status) < 0) return { ok: false, error: '알 수 없는 상태예요.' };
    if ((order.deliveryStatus || 'none') === status) {
      return { ok: true, order: order, changed: false, message: null, text: '' };
    }
    order.deliveryStatus = status;
    order.deliveryBy = id;
    order.deliveryAt = Date.now();
    const label = order.store || order.title;
    const text = status === 'ordered' ? '🛵 배민 주문 완료 · ' + label
      : status === 'delivering' ? '🛵 배민 배달 중이에요! · ' + label
      : status === 'arrived' ? '🎉 배민 도착했어요! · ' + label
      : '';
    const roomId = getRoom(order.roomId) ? order.roomId : familyRoomId();
    let msg = null;
    if (roomId && text) msg = sendMessage(roomId, { type: 'text', text: text });
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, order: order, changed: true, message: msg, text: text };
  }

  /* 배민 함께주문 링크를 가족방에 그대로 올린다 — 가족이 링크만 누르면 같이 담을 수 있다 */
  function shareBaeminOrder(orderId) {
    const order = baeminOrder(orderId);
    if (!order) return { ok: false, error: '주문판을 찾을 수 없어요.' };
    const roomId = getRoom(order.roomId) ? order.roomId : familyRoomId();
    if (!roomId) return { ok: false, error: '공유할 가족방이 없어요.' };
    const items = baeminItems(order);
    const lines = ['🛵 배민 함께주문 · ' + (order.store || order.title)];
    if (order.link) lines.push(order.link);
    if (order.when) lines.push('🕒 ' + order.when);
    if (order.note) lines.push('⏰ ' + order.note);
    if (items.length) {
      lines.push('');
      items.forEach(function (i) {
        const who = state.members.find(function (m) { return m.id === i.memberId; });
        lines.push('· ' + (who ? who.name : '가족') + ': ' + i.menu +
          (i.option ? ' (' + i.option + ')' : '') + ' ×' + i.qty);
      });
      lines.push('총 ' + fmtWon(baeminTotal(order)) + '원');
    }
    lines.push('');
    lines.push('링크 눌러 같이 담고, 결제하면 N빵으로 나눠요');
    const msg = sendMessage(roomId, { type: 'text', text: lines.join('\n').slice(0, 1000) });
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, message: msg, roomId: roomId };
  }

  /* =========================================================
     🍽️ 쿠팡이츠 가족 공동 주문 (가게·메뉴 상세 · 상태 · 합계)
     ========================================================= */
  function eatsStatusRank(status) {
    if (status === 'arrived') return 3;
    if (status === 'delivering') return 2;
    if (status === 'ordered') return 1;
    return 0;
  }

  function coupangEatsList() {
    return (state.coupangEats || []).slice().sort(function (a, b) {
      const ra = eatsStatusRank(a.status), rb = eatsStatusRank(b.status);
      if (ra !== rb) return ra - rb;
      return b.createdAt - a.createdAt;
    });
  }
  function coupangEatsStore(storeId) {
    if (!storeId) return null;
    return (state.coupangEats || []).find(function (o) { return o.id === storeId; }) || null;
  }
  function coupangEatsItems(order) {
    if (!order) return [];
    return (order.items || []).slice().sort(function (a, b) { return a.addedAt - b.addedAt; });
  }
  function coupangEatsStoreTotal(order) {
    return coupangEatsItems(order).reduce(function (sum, i) {
      return sum + Math.round((Number(i.price) || 0) * (Number(i.qty) || 0));
    }, 0);
  }
  function coupangEatsTotal() {
    return (state.coupangEats || []).reduce(function (sum, o) {
      return sum + coupangEatsStoreTotal(o);
    }, 0);
  }
  function coupangEatsCounts() {
    const out = { cart: 0, ordered: 0, arrived: 0, total: 0 };
    (state.coupangEats || []).forEach(function (o) {
      if (o.status === 'arrived') out.arrived++;
      else if (o.status === 'ordered' || o.status === 'delivering') out.ordered++;
      else out.cart++;
    });
    out.total = out.cart + out.ordered + out.arrived;
    return out;
  }
  function coupangEatsMemberTotals(order) {
    const map = {};
    coupangEatsItems(order).forEach(function (i) {
      if (!map[i.memberId]) map[i.memberId] = { memberId: i.memberId, amount: 0, count: 0 };
      map[i.memberId].amount += Math.round((Number(i.price) || 0) * (Number(i.qty) || 0));
      map[i.memberId].count += (Number(i.qty) || 0);
    });
    return Object.keys(map).map(function (k) { return map[k]; });
  }

  function cleanEatsUrl(url) {
    let u = String(url || '').trim();
    if (!u) return '';
    if (!/^https?:\/\//i.test(u)) u = 'https://' + u.replace(/^\/+/, '');
    return /^https?:\/\/[^\s]+$/i.test(u) ? u.slice(0, 300) : '';
  }

  /* v1.5.9 — 링크 1칸 + 메뉴 캡처 사진 (글자 입력 제로)
     가게 이름을 적지 않아도 링크나 사진만 있으면 카드를 만들고,
     사진은 메시지(사진 말풍선)로 저장한 뒤 카드가 그 id를 가리킨다.
     (가족 문서 하나에 사진을 몰아넣지 않아 Firestore 1MB 한도에 안전하고,
      앨범·채팅에도 그대로 모인다) */
  function coupangEatsLabel(order) {
    if (!order) return '쿠팡이츠 가게';
    const s = String(order.store || '').trim();
    return s || '쿠팡이츠 가게';
  }

  function coupangEatsPhotoRefs(order) {
    if (!order || !Array.isArray(order.photos)) return [];
    return order.photos.map(function (p) {
      if (typeof p === 'string') return { id: '', image: p, memberId: '', addedAt: 0 };
      return {
        id: (p && p.id) || '',
        image: (p && p.image) || '',
        memberId: (p && p.memberId) || '',
        addedAt: (p && p.addedAt) || 0
      };
    });
  }

  /* 카드에 붙은 캡처 사진을 실제 그림으로 풀어서 돌려준다 (지운 사진은 빠진다) */
  function coupangEatsPhotos(order) {
    const out = [];
    coupangEatsPhotoRefs(order).forEach(function (r) {
      if (r.image) {
        out.push({ id: r.id, image: r.image, memberId: r.memberId, addedAt: r.addedAt });
        return;
      }
      if (!r.id) return;
      const msg = (state.messages || []).find(function (m) { return m.id === r.id; });
      if (msg && msg.type === 'photo' && msg.image && !msg.deleted) {
        out.push({
          id: msg.id, image: msg.image,
          memberId: r.memberId || msg.senderId, addedAt: r.addedAt || msg.createdAt
        });
      }
    });
    return out.sort(function (a, b) { return (a.addedAt || 0) - (b.addedAt || 0); });
  }

  function isCaptureImage(src) {
    return typeof src === 'string' && /^data:image\//i.test(src);
  }

  /* 카드에 메뉴 캡처 사진을 더한다 — 가족 누구나 같은 카드에 사진을 보탤 수 있다 */
  function addCoupangEatsPhotos(storeId, photos) {
    const id = myId();
    if (!id) return { ok: false, error: '먼저 가족톡에 입장해 주세요.' };
    const order = coupangEatsStore(storeId);
    if (!order) return { ok: false, error: '가게 카드를 찾을 수 없어요.' };
    const list = (Array.isArray(photos) ? photos : []).filter(isCaptureImage);
    if (!list.length) return { ok: false, error: '메뉴 캡처 사진을 골라 주세요.' };
    const roomId = getRoom(order.roomId) ? order.roomId : familyRoomId();
    if (!roomId) return { ok: false, error: '사진을 올릴 가족방이 없어요.' };
    if (!Array.isArray(order.photos)) order.photos = [];
    const ids = [];
    list.forEach(function (dataUrl) {
      const msg = sendMessage(roomId, { type: 'photo', image: dataUrl, text: '' });
      if (!msg) return;
      order.photos.push({ id: msg.id, memberId: id, addedAt: msg.createdAt });
      ids.push(msg.id);
    });
    if (!ids.length) return { ok: false, error: '사진을 올리지 못했어요.' };
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, order: order, roomId: roomId, ids: ids, count: ids.length };
  }

  /* 링크 1칸(+사진)으로 가게 카드를 만들고, 사진·링크를 가족방에 올린다.
     같은 링크(또는 같은 가게 이름)의 진행 중 카드가 있으면 거기에 붙는다. */
  function createCoupangEatsCapture(opts) {
    const id = myId();
    if (!id) return { ok: false, error: '먼저 가족톡에 입장해 주세요.' };
    const o = opts || {};
    const rawUrl = String(o.url || '').trim();
    const url = cleanEatsUrl(rawUrl);
    if (rawUrl && !url) return { ok: false, error: '쿠팡이츠 링크 형식을 확인해 주세요.' };
    const photos = (Array.isArray(o.photos) ? o.photos : []).filter(isCaptureImage);
    if (!url && !photos.length) return { ok: false, error: '가게 링크나 메뉴 캡처 중 하나는 넣어 주세요.' };
    const store = String(o.store || '').trim().slice(0, 30);
    let roomId = o.roomId;
    if (!roomId || !getRoom(roomId)) roomId = familyRoomId();
    if (photos.length && !roomId) return { ok: false, error: '사진을 올릴 가족방이 없어요.' };

    let order = null;
    (state.coupangEats || []).forEach(function (s) {
      if (order || !s || s.status !== 'in_cart') return;
      if (url && s.url && s.url === url) { order = s; return; }
      if (store && s.store && s.store === store) { order = s; }
    });
    let created = false;
    if (!order) {
      order = {
        id: uid('ce'), store: store, url: url, note: '',
        roomId: roomId || null, createdBy: id, createdAt: Date.now(), status: 'in_cart',
        orderedAt: null, arrivedAt: null, items: [], photos: []
      };
      state.coupangEats.push(order);
      created = true;
    } else {
      if (url) order.url = url;
      if (store && !order.store) order.store = store;
      if (!Array.isArray(order.photos)) order.photos = [];
    }

    let photoCount = 0;
    photos.forEach(function (dataUrl) {
      const msg = sendMessage(roomId, { type: 'photo', image: dataUrl, text: '' });
      if (!msg) return;
      order.photos.push({ id: msg.id, memberId: id, addedAt: msg.createdAt });
      photoCount++;
    });
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, order: order, created: created, roomId: roomId || null, photoCount: photoCount };
  }

  function createCoupangEatsStore(opts) {
    const id = myId();
    if (!id) return { ok: false, error: '먼저 가족톡에 입장해 주세요.' };
    const o = opts || {};
    const store = String(o.store || '').trim().slice(0, 30);
    if (!store) return { ok: false, error: '가게명을 적어 주세요.' };
    const url = cleanEatsUrl(o.url);
    if (o.url && !url) return { ok: false, error: '쿠팡이츠 링크 형식을 확인해 주세요.' };
    let roomId = o.roomId;
    if (!roomId || !getRoom(roomId)) roomId = familyRoomId();
    const order = {
      id: uid('ce'), store: store, url: url, note: String(o.note || '').trim().slice(0, 40),
      roomId: roomId || null, createdBy: id, createdAt: Date.now(), status: 'in_cart',
      orderedAt: null, arrivedAt: null, items: [], photos: []
    };
    state.coupangEats.push(order);
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, order: order };
  }

  /* 메뉴 한 줄 담기 — 같은 가게의 진행 중(담김) 주문이 있으면 거기에 붙는다 */
  function addCoupangEatsItem(opts) {
    const id = myId();
    if (!id) return { ok: false, error: '먼저 가족톡에 입장해 주세요.' };
    const o = opts || {};
    const menu = String(o.menu || '').trim().slice(0, 40);
    if (!menu) return { ok: false, error: '메뉴 이름을 적어 주세요.' };
    let order = o.storeId ? coupangEatsStore(o.storeId) : null;
    if (order && eatsStatusRank(order.status) > 0) return { ok: false, error: '이미 주문한 가게예요. 메뉴는 새 주문으로 담아 주세요.' };
    if (!order) {
      const store = String(o.store || '').trim().slice(0, 30);
      if (!store) return { ok: false, error: '가게명을 적어 주세요.' };
      const url = cleanEatsUrl(o.url);
      if (o.url && !url) return { ok: false, error: '쿠팡이츠 링크 형식을 확인해 주세요.' };
      const same = (state.coupangEats || []).find(function (s) {
        return s.status === 'in_cart' && s.store === store;
      });
      if (same) {
        order = same;
        if (url && !order.url) order.url = url;
      } else {
        const made = createCoupangEatsStore({ store: store, url: url, roomId: o.roomId });
        if (!made.ok) return made;
        order = made.order;
      }
    } else if (o.url && !order.url) {
      order.url = cleanEatsUrl(o.url);
    }
    const member = state.members.find(function (m) { return m.id === o.memberId; }) || me();
    if (!member) return { ok: false, error: '메뉴를 담을 가족을 골라 주세요.' };
    const item = {
      id: uid('cei'), memberId: member.id, menu: menu,
      option: String(o.option || '').trim().slice(0, 40),
      qty: Math.max(1, Math.min(20, Math.round(Number(o.qty) || 1))),
      price: Math.min(200000, cleanAmount(o.price)), addedAt: Date.now()
    };
    order.items = order.items || [];
    order.items.push(item);
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, order: order, item: item };
  }

  function updateCoupangEatsItem(storeId, itemId, patch) {
    const order = coupangEatsStore(storeId);
    if (!order) return { ok: false, error: '가게 주문을 찾을 수 없어요.' };
    if (eatsStatusRank(order.status) > 0) return { ok: false, error: '이미 주문한 가게의 메뉴는 고칠 수 없어요.' };
    const item = (order.items || []).find(function (i) { return i.id === itemId; });
    if (!item) return { ok: false, error: '메뉴를 찾을 수 없어요.' };
    const p = patch || {};
    if (typeof p.menu === 'string' && p.menu.trim()) item.menu = p.menu.trim().slice(0, 40);
    if (typeof p.option === 'string') item.option = p.option.trim().slice(0, 40);
    if (p.qty != null) item.qty = Math.max(1, Math.min(20, Math.round(Number(p.qty) || 1)));
    if (p.price != null) item.price = Math.min(200000, cleanAmount(p.price));
    if (p.memberId && state.members.some(function (m) { return m.id === p.memberId; })) item.memberId = p.memberId;
    if (typeof p.store === 'string' && p.store.trim()) order.store = p.store.trim().slice(0, 30);
    if (typeof p.url === 'string') order.url = cleanEatsUrl(p.url);
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, item: item, order: order };
  }

  function removeCoupangEatsItem(storeId, itemId) {
    const order = coupangEatsStore(storeId);
    if (!order) return { ok: false, error: '가게 주문을 찾을 수 없어요.' };
    const i = (order.items || []).findIndex(function (x) { return x.id === itemId; });
    if (i < 0) return { ok: false, error: '메뉴를 찾을 수 없어요.' };
    order.items.splice(i, 1);
    // 메뉴가 다 빠지면 빈 가게 카드는 남기지 않는다
    if (!order.items.length) {
      const k = (state.coupangEats || []).findIndex(function (o) { return o.id === order.id; });
      if (k >= 0) state.coupangEats.splice(k, 1);
    }
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, order: order };
  }

  /* 진행 상태 — 담김 → 주문완료 → 배달중 → 도착완료 (되돌리기도 허용)
     탭 한 번에 가족방으로 상태 알림이 올라가고 웹 푸시도 함께 나간다 */
  function setCoupangEatsStatus(storeId, status) {
    const order = coupangEatsStore(storeId);
    if (!order) return { ok: false, error: '가게 주문을 찾을 수 없어요.' };
    if (status !== 'in_cart' && status !== 'ordered' && status !== 'delivering' && status !== 'arrived') {
      return { ok: false, error: '알 수 없는 상태예요.' };
    }
    if (status !== 'in_cart' && !coupangEatsItems(order).length && !coupangEatsPhotos(order).length) {
      return { ok: false, error: '메뉴 캡처나 메뉴를 하나 이상 올려 주세요.' };
    }
    if (order.status === status) return { ok: true, order: order, changed: false, message: null, text: '' };
    order.status = status;
    if (status === 'ordered') { order.orderedAt = Date.now(); order.deliveringAt = null; order.arrivedAt = null; }
    if (status === 'delivering') {
      if (!order.orderedAt) order.orderedAt = Date.now();
      order.deliveringAt = Date.now();
      order.arrivedAt = null;
    }
    if (status === 'arrived') {
      order.arrivedAt = Date.now();
      if (!order.orderedAt) order.orderedAt = Date.now();
    }
    if (status === 'in_cart') { order.orderedAt = null; order.deliveringAt = null; order.arrivedAt = null; }
    const roomId = getRoom(order.roomId) ? order.roomId : familyRoomId();
    let msg = null;
    const total = coupangEatsStoreTotal(order);
    const label = coupangEatsLabel(order);
    const text = status === 'ordered'
      ? '🍽️ 쿠팡이츠 주문 완료 · ' + label + (total > 0 ? ' · ' + fmtWon(total) + '원' : '')
      : status === 'delivering'
        ? '🛵 쿠팡이츠 배달 중이에요! · ' + label + (total > 0 ? ' · ' + fmtWon(total) + '원' : '')
        : status === 'arrived'
          ? '🎉 쿠팡이츠 도착했어요! · ' + label
          : '';
    if (roomId && text) msg = sendMessage(roomId, { type: 'text', text: text });
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, order: order, changed: true, message: msg, text: text };
  }

  /* 쿠팡이츠 가게 링크 + 담은 메뉴를 가족방에 공유 */
  function shareCoupangEatsStore(storeId) {
    const order = coupangEatsStore(storeId);
    if (!order) return { ok: false, error: '가게 주문을 찾을 수 없어요.' };
    const roomId = getRoom(order.roomId) ? order.roomId : familyRoomId();
    if (!roomId) return { ok: false, error: '공유할 가족방이 없어요.' };
    const items = coupangEatsItems(order);
    const photos = coupangEatsPhotos(order);
    const label = coupangEatsLabel(order);
    const lines = ['🍽️ 쿠팡이츠 · ' + label];
    if (order.url) lines.push(order.url);
    if (photos.length) lines.push('📸 메뉴 캡처 ' + photos.length + '장');
    if (order.note) lines.push('📝 ' + order.note);
    if (items.length) {
      lines.push('');
      items.forEach(function (i) {
        const who = state.members.find(function (m) { return m.id === i.memberId; });
        lines.push('· ' + (who ? who.name : '가족') + ': ' + i.menu +
          (i.option ? ' (' + i.option + ')' : '') + ' ×' + i.qty +
          (Number(i.price) > 0 ? ' · ' + fmtWon(i.price * i.qty) + '원' : ''));
      });
      lines.push('합계 ' + fmtWon(coupangEatsStoreTotal(order)) + '원');
    }
    const msg = sendMessage(roomId, { type: 'text', text: lines.join('\n').slice(0, 1000) });
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, message: msg, roomId: roomId };
  }

  function deleteCoupangEatsStore(storeId) {
    const i = (state.coupangEats || []).findIndex(function (o) { return o.id === storeId; });
    if (i < 0) return { ok: false, error: '가게 주문을 찾을 수 없어요.' };
    const order = state.coupangEats[i];
    state.coupangEats.splice(i, 1);
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, order: order };
  }

  /* ---------------- 공유(링크·파일) 모아보기 ---------------- */
  function linksOf() {
    return state.messages
      .filter(function (m) { return m.type === 'link' && m.link && !m.deleted; })
      .sort(function (a, b) { return b.createdAt - a.createdAt; });
  }
  function filesOf() {
    return state.messages
      .filter(function (m) { return m.type === 'file' && m.file && !m.deleted; })
      .sort(function (a, b) { return b.createdAt - a.createdAt; });
  }

  /* =========================================================
     톡 일정 감지 — 경량 한국어 날짜·시간 파서
     ========================================================= */
  const WEEK_CHARS = '일월화수목금토';
  function pad2(n) { return String(n).padStart(2, '0'); }
  function ymd(date) {
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
  }

  function parseSchedule(text) {
    const raw = String(text || '').trim();
    if (!raw || raw.length > 300) return null;
    const now = new Date();
    let date = null;
    let dateKind = '';
    const used = [];

    const rel = raw.match(/(오늘|내일|모레|글피)/);
    if (rel) {
      const offset = { '오늘': 0, '내일': 1, '모레': 2, '글피': 3 }[rel[1]];
      const d = new Date(now);
      d.setDate(d.getDate() + offset);
      date = d;
      dateKind = 'rel';
      used.push(rel[0]);
    }

    if (!date) {
      const wd = raw.match(/(이번\s*주|다음\s*주|담주|차주)?\s*(일|월|화|수|목|금|토)요일/);
      if (wd) {
        const target = WEEK_CHARS.indexOf(wd[2]);
        let delta = (target - now.getDay() + 7) % 7;
        if (wd[1]) {
          if (/다음\s*주|담주|차주/.test(wd[1])) delta += 7;
          else if (target < now.getDay()) delta += 7;
        }
        const d = new Date(now);
        d.setDate(d.getDate() + delta);
        date = d;
        dateKind = 'weekday';
        used.push(wd[0]);
      }
    }

    if (!date) {
      const md = raw.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/);
      if (md) {
        const d = new Date(now.getFullYear(), Number(md[1]) - 1, Number(md[2]));
        if (d.getTime() < now.getTime() - 1000 * 60 * 60 * 24 * 30) d.setFullYear(d.getFullYear() + 1);
        date = d;
        dateKind = 'md';
        used.push(md[0]);
      }
    }

    if (!date) return null;

    let hour = null;
    let minute = 0;
    let hasTime = false;
    const t = raw.match(/(오전|오후|아침|점심|저녁|밤|새벽|정오|자정)?\s*(\d{1,2})\s*시(?:\s*(\d{1,2})\s*분)?/);
    if (t) {
      let h = Number(t[2]);
      const period = t[1] || '';
      minute = t[3] ? Number(t[3]) : 0;
      if (period === '정오') { h = 12; minute = 0; }
      else if (period === '자정') { h = 0; minute = 0; }
      else if (/오후|저녁|밤|점심/.test(period)) { if (h < 12) h += 12; }
      else if (/오전|아침|새벽/.test(period)) { if (h === 12) h = 0; }
      else if (h >= 1 && h <= 6) { h += 12; }
      if (h >= 0 && h <= 23 && minute >= 0 && minute <= 59) {
        hour = h;
        hasTime = true;
        used.push(t[0]);
      }
    } else {
      const hm = raw.match(/(\d{1,2}):(\d{2})/);
      if (hm) {
        hour = Number(hm[1]);
        minute = Number(hm[2]);
        hasTime = true;
        used.push(hm[0]);
      }
    }

    // 날짜만 있고 시간·약속 표현이 없으면(“내일 아침 김치찌개 끓여놨어”) 일정으로 보지 않는다
    const planRx = /(약속|모임|식사|회의|생일|장보기|데리러|경기|학원|병원|여행|방문|만나|만나요|모여|참석|예약|파티|행사|저녁|점심|시간)/;
    if (dateKind === 'rel' && !planRx.test(raw)) return null;
    if (!hasTime && !planRx.test(raw)) return null;

    let rest = raw;
    used.forEach(function (u) { rest = rest.split(u).join(' '); });
    rest = rest.replace(/\s+/g, ' ').trim();
    const segments = rest.split(/[,，·\/\n]|—|–|\s-\s/).map(function (s) { return s.trim(); }).filter(Boolean);
    let place = '';
    const placeSeg = segments.find(function (s) { return s.indexOf('에서') >= 0; });
    if (placeSeg) {
      place = placeSeg.split('에서')[0].replace(/^[\s'"“”\[]+/, '').replace(/[\s\]]+$/, '').trim().slice(0, 40);
    }
    let title = '';
    for (let i = 0; i < segments.length; i++) {
      if (placeSeg && segments[i] === placeSeg) continue;
      const clean = segments[i]
        .replace(/(에서|에게|에|으로|로)?\s*(모여요|모입니다|모여|만나요|만나자|보자|하자|합시다|해요|할게요)[\s.!~🥳🎂]*$/g, '')
        .replace(/^[\s,·]+/, '')
        .replace(/^(에|에서|부터|까지|에는|엔)\s*/, '')
        .replace(/[\s.!~]+$/, '')
        .trim();
      if (clean.length >= 2) { title = clean; break; }
    }
    if (!title) title = (segments[0] || '가족 일정').slice(0, 40);

    return {
      title: title.slice(0, 40),
      date: ymd(date),
      time: hasTime ? pad2(hour) + ':' + pad2(minute) : '',
      place: place,
      hasTime: hasTime
    };
  }

  /* ---------------- 가족 캘린더 ---------------- */
  function calendarList() {
    return (state.calendarEvents || []).slice().sort(function (a, b) {
      const ka = a.date + ' ' + (a.time || '99:99');
      const kb = b.date + ' ' + (b.time || '99:99');
      return ka < kb ? -1 : ka > kb ? 1 : 0;
    });
  }
  function calendarEventsOf(dateStr) {
    return calendarList().filter(function (e) { return e.date === dateStr; });
  }
  function upcomingEvents(fromDate, limit) {
    return calendarList()
      .filter(function (e) { return e.date >= fromDate; })
      .slice(0, limit || 5);
  }
  function calendarFor(messageId) {
    if (!messageId) return null;
    return (state.calendarEvents || []).find(function (e) { return e.sourceMessageId === messageId; }) || null;
  }
  function calendarForCourse(courseId) {
    if (!courseId) return null;
    return (state.calendarEvents || []).find(function (e) { return e.sourceCourseId === courseId; }) || null;
  }
  function addCalendarEvent(data) {
    const id = myId();
    if (!id) return { ok: false, error: '먼저 가족톡에 입장해 주세요.' };
    const d = data || {};
    const title = String(d.title || '').trim().slice(0, 40);
    if (!title) return { ok: false, error: '일정 제목을 적어 주세요.' };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d.date || ''))) return { ok: false, error: '날짜를 골라 주세요.' };
    if (d.sourceMessageId && calendarFor(d.sourceMessageId)) {
      return { ok: false, error: '이미 캘린더에 등록한 일정이에요.' };
    }
    if (d.sourceCourseId && calendarForCourse(d.sourceCourseId)) {
      return { ok: false, error: '이미 가족 캘린더에 등록한 여행 코스예요.' };
    }
    const time = /^\d{2}:\d{2}$/.test(String(d.time || '')) ? String(d.time) : '';
    const event = {
      id: uid('cal'), title: title, date: String(d.date), time: time,
      place: String(d.place || '').trim().slice(0, 40),
      memo: String(d.memo || '').trim().slice(0, 200),
      createdBy: id, createdAt: Date.now(),
      sourceMessageId: d.sourceMessageId || null, roomId: d.roomId || null,
      sourceCourseId: d.sourceCourseId || null
    };
    state.calendarEvents.push(event);
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, event: event };
  }
  function removeCalendarEvent(eventId) {
    const i = (state.calendarEvents || []).findIndex(function (e) { return e.id === eventId; });
    if (i < 0) return { ok: false, error: '일정을 찾을 수 없어요.' };
    state.calendarEvents.splice(i, 1);
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true };
  }
  function updateCalendarEvent(eventId, patch) {
    const event = (state.calendarEvents || []).find(function (e) { return e.id === eventId; });
    if (!event) return { ok: false, error: '일정을 찾을 수 없어요.' };
    const p = patch || {};
    if (typeof p.title === 'string') {
      const title = p.title.trim().slice(0, 40);
      if (!title) return { ok: false, error: '일정 제목을 적어 주세요.' };
      event.title = title;
    }
    if (p.date != null) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(p.date))) return { ok: false, error: '날짜를 골라 주세요.' };
      event.date = String(p.date);
    }
    if (p.time != null) event.time = /^\d{2}:\d{2}$/.test(String(p.time)) ? String(p.time) : '';
    if (typeof p.place === 'string') event.place = p.place.trim().slice(0, 40);
    if (typeof p.memo === 'string') event.memo = p.memo.trim().slice(0, 200);
    event.editedAt = Date.now();
    persist();
    emit({});
    if (remote) remote.saveMeta(metaOf()).catch(function () {});
    return { ok: true, event: event };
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
      adminId: adminId(),
      members: state.members,
      rooms: state.rooms,
      pins: state.pins,
      payLedger: state.payLedger,
      missions: state.missions,
      payAccounts: state.payAccounts,
      calendarEvents: state.calendarEvents,
      shoppingItems: state.shoppingItems,
      baeminOrders: state.baeminOrders,
      coupangEats: state.coupangEats,
      travelPrefs: travelPrefsOf(),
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
    if (meta.adminId) state.adminId = meta.adminId;
    if (meta.inviteCode) state.inviteCode = meta.inviteCode;
    if (meta.familyName) state.familyName = meta.familyName;
    if (Array.isArray(meta.payLedger)) state.payLedger = meta.payLedger;
    if (Array.isArray(meta.missions)) state.missions = meta.missions;
    if (meta.payAccounts) state.payAccounts = meta.payAccounts;
    if (Array.isArray(meta.calendarEvents)) state.calendarEvents = meta.calendarEvents;
    if (Array.isArray(meta.shoppingItems)) state.shoppingItems = meta.shoppingItems;
    if (Array.isArray(meta.baeminOrders)) state.baeminOrders = meta.baeminOrders;
    if (Array.isArray(meta.coupangEats)) state.coupangEats = meta.coupangEats;
    if (meta.travelPrefs && typeof meta.travelPrefs === 'object') state.travelPrefs = meta.travelPrefs;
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
    state.adminId = resolveAdmin(state);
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
        const meta = loaded.meta;
        // 가족 문서가 기준 — 없는 항목은 비운 상태로 맞춘다 (로컬 시드가 되살아나지 않게)
        state.members = meta.members;
        state.rooms = meta.rooms || state.rooms;
        state.pins = meta.pins || {};
        state.adminId = meta.adminId || resolveAdmin(state);
        state.inviteCode = meta.inviteCode || state.inviteCode;
        state.familyName = meta.familyName || state.familyName;
        state.payLedger = Array.isArray(meta.payLedger) ? meta.payLedger : [];
        state.missions = Array.isArray(meta.missions) ? meta.missions : [];
        state.payAccounts = (meta.payAccounts && typeof meta.payAccounts === 'object') ? meta.payAccounts : {};
        state.calendarEvents = Array.isArray(meta.calendarEvents) ? meta.calendarEvents : [];
        state.shoppingItems = Array.isArray(meta.shoppingItems) ? meta.shoppingItems : [];
        state.baeminOrders = Array.isArray(meta.baeminOrders) ? meta.baeminOrders : [];
        // 쿠팡이츠는 v1.5.8에서 생긴 항목 — 예전 가족 문서에는 없을 수 있다(그때는 빈 목록)
        state.coupangEats = Array.isArray(meta.coupangEats) ? meta.coupangEats : [];
        state.travelPrefs = (meta.travelPrefs && typeof meta.travelPrefs === 'object')
          ? meta.travelPrefs : { hidden: [], notes: {} };
        // 메시지는 빈 배열도 그대로 반영한다 (예시 대화가 남아 보이지 않게)
        if (Array.isArray(loaded.messages)) state.messages = loaded.messages;
        safeSet(localStorage, STATE_KEY, JSON.stringify(state));
      }
      remoteFamilyId = remote.familyId || null;
      remote.onChange(function (payload) { applyRemote(payload); });
      remoteReady = true;
      remoteNotice = '';
    } catch (err) {
      console.warn('[가족톡] Firebase 연결 실패 — 데모 모드로 계속합니다.', err && err.message);
      remote = null;
      // 연결이 안 되어도 설정된 우리 가족 초대코드로는 들어올 수 있게 맞춰 둔다
      if (cfg.FAMILY_CODE) state.inviteCode = String(cfg.FAMILY_CODE);
      remoteNotice = 'Firebase 연결에 실패해 데모 모드로 실행 중이에요. firebase-config.js 설정을 확인해 주세요.';
    }
  }

  /* ---------------- 초기화 ---------------- */
  async function init() {
    state = readLocal();
    if (!state) {
      state = isFirebaseMode() ? blankState() : seedState();
      safeSet(localStorage, STATE_KEY, JSON.stringify(state));
    }
    normalize(state);

    // firebase 모드에서는 설정된 가족 초대코드가 입장 기준 — 연결 전 화면도 일치시킨다
    const cfgCode = window.FT_CONFIG || {};
    if (cfgCode.MODE === 'firebase' && cfgCode.FAMILY_CODE) state.inviteCode = String(cfgCode.FAMILY_CODE);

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

    // 여행 가이드북 데이터는 정적 파일이라 대화 초기화를 막지 않고 병렬로 불러온다
    loadTravel();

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
    // 준비 완료(데모는 항상 true, firebase는 가족 문서를 읽어 반영한 뒤 true)
    ready: function () { return remote ? remoteReady : true; },
    remoteNotice: function () { return remoteNotice; },
    familyId: function () { return remoteFamilyId; },
    tabId: function () { return tabId; },
    // 세션 (로그인 기억 — 앱을 다시 열어도 자동 입장)
    myId: myId,
    me: me,
    logout: logout,
    restoreSession: restoreSession,
    hasSavedSession: hasSavedSession,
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
    linksOf: linksOf,
    filesOf: filesOf,
    // 가족 캘린더
    detectSchedule: parseSchedule,
    calendarList: calendarList,
    calendarEventsOf: calendarEventsOf,
    upcomingEvents: upcomingEvents,
    calendarFor: calendarFor,
    calendarForCourse: calendarForCourse,
    addCalendarEvent: addCalendarEvent,
    updateCalendarEvent: updateCalendarEvent,
    removeCalendarEvent: removeCalendarEvent,
    ymd: function (d) { return ymd(d || new Date()); },
    pad2: pad2,
    // 가족 페이
    payList: payList,
    payEntry: payEntry,
    payAccountOf: payAccountsOf,
    accountLabel: accountLabel,
    payBalance: payBalance,
    payMonthSummary: payMonthSummary,
    payTransactions: payTransactions,
    shareOf: function (entry, memberId) { return payAmountFor(entry, memberId); },
    sendAllowance: sendAllowance,
    createSplit: createSplit,
    updatePayEntry: updatePayEntry,
    deletePayEntry: deletePayEntry,
    updateSplit: updateSplit,
    deleteSplit: deleteSplit,
    markSplitPaid: markSplitPaid,
    markTransferred: markTransferred,
    savePayAccount: savePayAccount,
    addMission: addMission,
    updateMission: updateMission,
    deleteMission: deleteMission,
    completeMission: completeMission,
    missionsOf: missionsOf,
    splitShares: splitShares,
    fmtWon: fmtWon,
    fmtBytes: fmtBytes,
    detectLink: detectLink,
    coupangLink: coupangLink,
    // 쿠팡 공용 장바구니 · 택배 보드
    shoppingList: shoppingList,
    shoppingItem: shoppingItem,
    shoppingByStatus: shoppingByStatus,
    shoppingCounts: shoppingCounts,
    shoppingItemForMessage: shoppingItemForMessage,
    shoppingLineTotal: shoppingLineTotal,
    addShoppingItem: addShoppingItem,
    updateShoppingItem: updateShoppingItem,
    markShoppingOrdered: markShoppingOrdered,
    markShoppingShipping: markShoppingShipping,
    markShoppingArrived: markShoppingArrived,
    setShoppingStatus: setShoppingStatus,
    shopStatusText: shopStatusText,
    removeShoppingItem: removeShoppingItem,
    shopNotice: shopNotice,
    cleanTracking: cleanTracking,
    trackingUrl: trackingUrl,
    // 배민 가족 공동 주문판
    baeminList: baeminList,
    baeminOrder: baeminOrder,
    baeminItems: baeminItems,
    baeminTotal: baeminTotal,
    baeminMemberTotals: baeminMemberTotals,
    baeminFor: baeminFor,
    createBaeminOrder: createBaeminOrder,
    updateBaeminOrder: updateBaeminOrder,
    addBaeminItem: addBaeminItem,
    updateBaeminItem: updateBaeminItem,
    removeBaeminItem: removeBaeminItem,
    closeBaeminOrder: closeBaeminOrder,
    deleteBaeminOrder: deleteBaeminOrder,
    shareBaeminOrder: shareBaeminOrder,
    baeminDeliveryLabel: baeminDeliveryLabel,
    setBaeminDeliveryStatus: setBaeminDeliveryStatus,
    // 🍽️ 쿠팡이츠 가족 공동 주문
    coupangEatsList: coupangEatsList,
    coupangEatsStore: coupangEatsStore,
    coupangEatsItems: coupangEatsItems,
    coupangEatsStoreTotal: coupangEatsStoreTotal,
    coupangEatsTotal: coupangEatsTotal,
    coupangEatsCounts: coupangEatsCounts,
    coupangEatsMemberTotals: coupangEatsMemberTotals,
    coupangEatsLabel: coupangEatsLabel,
    coupangEatsPhotoRefs: coupangEatsPhotoRefs,
    coupangEatsPhotos: coupangEatsPhotos,
    addCoupangEatsPhotos: addCoupangEatsPhotos,
    createCoupangEatsCapture: createCoupangEatsCapture,
    createCoupangEatsStore: createCoupangEatsStore,
    addCoupangEatsItem: addCoupangEatsItem,
    updateCoupangEatsItem: updateCoupangEatsItem,
    removeCoupangEatsItem: removeCoupangEatsItem,
    setCoupangEatsStatus: setCoupangEatsStatus,
    shareCoupangEatsStore: shareCoupangEatsStore,
    deleteCoupangEatsStore: deleteCoupangEatsStore,
    // 🧭 여행 가이드북
    loadTravel: loadTravel,
    travelLoaded: travelLoaded,
    travelCourses: travelCourses,
    travelMeta: travelMeta,
    travelCourse: travelCourse,
    travelCourseOfMessage: travelCourseOfMessage,
    sendTravel: sendTravel,
    travelPref: travelPref,
    travelHidden: travelHidden,
    travelTitle: travelTitle,
    travelMemo: travelMemo,
    hideTravelCourse: hideTravelCourse,
    showTravelCourse: showTravelCourse,
    restoreTravelCourses: restoreTravelCourses,
    updateTravelNote: updateTravelNote,
    travelHiddenCount: function () { return travelPrefsOf().hidden.length; },
    familyRoomId: familyRoomId,
    // 파일(10MB · 청크 분할)
    fileLimitBytes: fileLimitBytes,
    fileLimitError: fileLimitError,
    splitFileData: splitFileData,
    joinFileData: joinFileData,
    sendFile: sendFile,
    fileDataOf: fileDataOf,
    fileReady: fileReady,
    // 액션
    joinFamily: joinFamily,
    addMember: addMember,
    updateMember: updateMember,
    removeMember: removeMember,
    updateProfile: updateProfile,
    changeInviteCode: changeInviteCode,
    isAdmin: isAdmin,
    adminId: adminId,
    setAutoReply: setAutoReply,
    autoReplyOn: autoReplyOn,
    getDirectRoom: getDirectRoom,
    // 카톡처럼 방 만들기 · 초대 · 나가기
    createRoom: createRoom,
    addRoomMembers: addRoomMembers,
    leaveRoom: leaveRoom,
    restoreFamilyRoom: restoreFamilyRoom,
    hasGroupRoom: hasGroupRoom,
    visibleRooms: visibleRooms,
    roomHiddenForMe: roomHiddenForMe,
    autoGroupName: autoGroupName,
    markRead: markRead,
    sendMessage: sendMessage,
    deleteMessage: deleteMessage,
    deleteMessages: deleteMessages,
    updateMessage: updateMessage,
    renameRoom: renameRoom,
    deleteRoom: deleteRoom,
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
