/* =========================================================
   Firebase 실시간 동기화 어댑터 (Firestore + 익명 Auth)
   ---------------------------------------------------------
   firebase-config.js 에서 MODE='firebase' 로 바꾸면
   js/store.js 가 이 모듈을 불러와 사용합니다.

   구조
     families/{familyId}                    가족 정보(멤버·방·공지·페이 장부·미션·계좌·쿠팡 장바구니·배민 주문판·쿠팡이츠 주문)
     families/{familyId}/messages/{msgId}   메시지(사진·파일은 리사이즈/제한된 dataURL)
                                           type: text·photo·sticker·link·file·pay·baemin·travel
                                           (travel 카드는 courseId만 담고, 55개 코스 본문은 data/courses.json을 함께 쓴다)
     inviteCodes/{code}                     초대코드 → 가족방 찾기

   사진은 브라우저에서 1000px 이하로 줄여 저장하므로
   Firestore 문서 1MB 제한 안에서 가족 규모 대화에 충분합니다.
   (페이 장부·미션·장바구니·배민 주문판·쿠팡이츠 주문은 가족 문서 한 개에 함께 저장됩니다.)
   ========================================================= */

const SDK = 'https://www.gstatic.com/firebasejs/10.12.2';

function hashId(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  return Math.abs(h).toString(36);
}

export async function createFirebaseSync(config, initial) {
  const c = config.firebaseConfig || {};
  if (!c.apiKey || !c.projectId) {
    throw new Error('firebaseConfig(apiKey/projectId)가 비어 있습니다.');
  }

  const appMod = await import(`${SDK}/firebase-app.js`);
  const authMod = await import(`${SDK}/firebase-auth.js`);
  const dbMod = await import(`${SDK}/firebase-firestore.js`);

  const app = appMod.initializeApp(c);
  const auth = authMod.getAuth(app);
  if (!auth.currentUser) await authMod.signInAnonymously(auth);

  const db = dbMod.getFirestore(app);
  const code = String(config.FAMILY_CODE || (initial && initial.code) || '1234');
  const codeRef = dbMod.doc(db, 'inviteCodes', code);

  // 초대코드 → 가족방 매핑을 먼저 찾는다 (설정에서 코드를 바꾼 뒤에도 같은 방으로 연결)
  let familyId = config.familyId || null;
  if (!familyId) {
    const codeSnap = await dbMod.getDoc(codeRef);
    if (codeSnap.exists() && codeSnap.data().familyId) familyId = codeSnap.data().familyId;
  }
  if (!familyId) familyId = 'family-' + hashId(code);

  const familyRef = dbMod.doc(db, 'families', familyId);
  const messagesRef = dbMod.collection(db, 'families', familyId, 'messages');

  const meta = Object.assign({}, (initial && initial.meta) || {}, {
    familyId: familyId,
    inviteCode: code
  });

  /* ---- 최초 1회: 가족방 생성 ----
     예시(시드) 대화는 자동으로 넣지 않는다. 새 가족방은 빈 방으로 시작하고,
     데모 데이터가 필요한 경우에만 config.seedOnCreate = true 로 명시한다. */
  const existing = await dbMod.getDoc(familyRef);
  if (!existing.exists()) {
    if (config.allowCreate === false) {
      throw new Error('이 초대코드로 만들어진 가족방이 없습니다.');
    }
    await dbMod.setDoc(familyRef, Object.assign({}, meta, {
      createdAt: meta.createdAt || Date.now(),
      updatedAt: Date.now()
    }));
    await dbMod.setDoc(codeRef, { familyId: familyId, createdAt: Date.now() }, { merge: true });
    if (config.seedOnCreate === true) {
      const seed = (initial && initial.messages) || [];
      for (const m of seed) {
        await dbMod.setDoc(dbMod.doc(messagesRef, m.id), m);
      }
    }
  } else {
    const data = existing.data() || {};
    await dbMod.setDoc(
      dbMod.doc(db, 'inviteCodes', data.inviteCode || code),
      { familyId: familyId },
      { merge: true }
    );
  }

  /* ---- 읽기 ---- */
  function realMessages(docs) {
    // 파일 청크(kind:'chunk')는 메시지 목록·대화에 넣지 않는다
    return docs.map(function (d) { return d.data(); }).filter(function (m) { return m && m.kind !== 'chunk'; });
  }

  async function load() {
    const snap = await dbMod.getDoc(familyRef);
    const list = await dbMod.getDocs(
      dbMod.query(messagesRef, dbMod.orderBy('createdAt', 'asc'), dbMod.limit(500))
    );
    return {
      meta: snap.exists() ? snap.data() : meta,
      messages: realMessages(list.docs)
    };
  }

  /* ---- 실시간 구독 ---- */
  function onChange(handler) {
    let latestMeta = null;
    let latestMessages = [];
    let ready = { meta: false, messages: false };
    let timer = null;

    function fire() {
      if (!ready.meta || !ready.messages) return;
      clearTimeout(timer);
      timer = setTimeout(function () {
        handler({ meta: latestMeta || meta, messages: latestMessages });
      }, 60);
    }

    dbMod.onSnapshot(familyRef, function (snap) {
      if (snap.exists()) {
        latestMeta = snap.data();
        ready.meta = true;
        fire();
      }
    }, function (err) { console.warn('[가족톡] 가족 정보 구독 오류', err); });

    dbMod.onSnapshot(
      dbMod.query(messagesRef, dbMod.orderBy('createdAt', 'asc'), dbMod.limit(500)),
      function (snap) {
        latestMessages = realMessages(snap.docs);
        ready.messages = true;
        fire();
      },
      function (err) { console.warn('[가족톡] 메시지 구독 오류', err); }
    );
  }

  /* ---- 쓰기 ---- */
  async function saveMeta(nextMeta) {
    const payload = {
      familyName: nextMeta.familyName,
      inviteCode: nextMeta.inviteCode,
      adminId: nextMeta.adminId,
      members: nextMeta.members,
      rooms: nextMeta.rooms,
      pins: nextMeta.pins,
      payLedger: nextMeta.payLedger,
      missions: nextMeta.missions,
      payAccounts: nextMeta.payAccounts,
      calendarEvents: nextMeta.calendarEvents,
      shoppingItems: nextMeta.shoppingItems,
      baeminOrders: nextMeta.baeminOrders,
      coupangEats: nextMeta.coupangEats,
      travelPrefs: nextMeta.travelPrefs,
      rev: nextMeta.rev,
      updatedAt: Date.now()
    };
    await dbMod.setDoc(familyRef, payload, { merge: true });
    if (nextMeta.inviteCode) {
      await dbMod.setDoc(
        dbMod.doc(db, 'inviteCodes', nextMeta.inviteCode),
        { familyId: familyId },
        { merge: true }
      );
    }
  }

  async function saveMember(member) {
    const snap = await dbMod.getDoc(familyRef);
    if (!snap.exists()) return;
    const data = snap.data() || {};
    const members = (data.members || []).map(function (m) {
      return m.id === member.id ? member : m;
    });
    await dbMod.updateDoc(familyRef, { members: members, updatedAt: Date.now() });
  }

  async function addMessage(msg) {
    await dbMod.setDoc(dbMod.doc(messagesRef, msg.id), msg);
  }

  async function markRead(messageId, memberId) {
    await dbMod.updateDoc(
      dbMod.doc(messagesRef, messageId),
      { readBy: dbMod.arrayUnion(memberId) }
    );
  }

  async function deleteMessage(messageId) {
    await deleteFileChunks(messageId);
    await dbMod.updateDoc(
      dbMod.doc(messagesRef, messageId),
      { deleted: true, text: '', image: null, stickerId: null, baemin: null, travel: null, link: null, file: null }
    );
  }

  /* 내 메시지 고치기 (텍스트·사진 메모) */
  async function updateMessage(messageId, patch) {
    const p = patch || {};
    const payload = {};
    if (typeof p.text === 'string') payload.text = p.text;
    if (p.editedAt) payload.editedAt = p.editedAt;
    if (p.pay) payload.pay = p.pay;
    if (!Object.keys(payload).length) return;
    await dbMod.updateDoc(dbMod.doc(messagesRef, messageId), payload);
  }

  /* 배민 주문판 삭제 — 가족 문서의 baeminOrders 배열에서만 걱정 없게 지운다 */
  async function deleteBaeminOrder(orderId) {
    if (!orderId) return;
    const snap = await dbMod.getDoc(familyRef);
    if (!snap.exists()) return;
    const data = snap.data() || {};
    const list = Array.isArray(data.baeminOrders) ? data.baeminOrders : [];
    const next = list.filter(function (o) { return o && o.id !== orderId; });
    if (next.length === list.length) return;
    await dbMod.updateDoc(familyRef, { baeminOrders: next, updatedAt: Date.now() });
  }

  /* ---- 10MB 파일: 450KB 단위 청크로 나눠 messages/{id}_cNNN 문서로 저장 ----
     Firestore 보안 규칙(families/{familyId}/messages/{messageId}) 안에서 그대로 동작한다. */
  const CHUNK_BATCH = 8;   // 한 번에 보내는 문서 수 (8 × 450KB ≈ 3.6MB)

  async function chunkDocs(parentId) {
    const snap = await dbMod.getDocs(dbMod.query(messagesRef, dbMod.where('parentId', '==', parentId)));
    return snap.docs.filter(function (d) { return (d.data() || {}).kind === 'chunk'; });
  }

  async function addFileChunks(parentId, chunks, createdAt) {
    const base = Number(createdAt) || Date.now();
    for (let start = 0; start < chunks.length; start += CHUNK_BATCH) {
      const batch = dbMod.writeBatch(db);
      chunks.slice(start, start + CHUNK_BATCH).forEach(function (data, k) {
        const idx = start + k;
        batch.set(dbMod.doc(messagesRef, parentId + '_c' + String(idx).padStart(3, '0')), {
          kind: 'chunk', parentId: parentId, idx: idx, data: data, createdAt: base + idx
        });
      });
      await batch.commit();
    }
    return chunks.length;
  }

  async function getFileChunks(parentId) {
    const docs = await chunkDocs(parentId);
    return docs.map(function (d) { return d.data(); })
      .sort(function (a, b) { return a.idx - b.idx; })
      .map(function (d) { return d.data; });
  }

  async function deleteFileChunks(parentId) {
    const docs = await chunkDocs(parentId);
    for (let start = 0; start < docs.length; start += CHUNK_BATCH) {
      const batch = dbMod.writeBatch(db);
      docs.slice(start, start + CHUNK_BATCH).forEach(function (d) { batch.delete(d.ref); });
      await batch.commit();
    }
    return docs.length;
  }

  return {
    familyId: familyId,
    load: load,
    onChange: onChange,
    saveMeta: saveMeta,
    saveMember: saveMember,
    addMessage: addMessage,
    markRead: markRead,
    deleteMessage: deleteMessage,
    updateMessage: updateMessage,
    deleteBaeminOrder: deleteBaeminOrder,
    addFileChunks: addFileChunks,
    getFileChunks: getFileChunks,
    deleteFileChunks: deleteFileChunks
  };
}
