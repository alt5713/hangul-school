import { initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore, Timestamp } from 'firebase-admin/firestore';
import { setGlobalOptions } from 'firebase-functions/v2';
import { HttpsError, onCall, type CallableRequest } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import {
  MAX_CLASSES_PER_STUDENT, MAX_CLASSES_PER_TEACHER, MAX_CLASS_SIZE,
  applyRound, cleanName, emptyStats, generateCode, joinAttempt, normalizeCode, submitGapOk, validateRound,
  type MemberStats,
} from './logic';
import {
  FREE_CLASS_LIMIT, PLANS, checkPaypalCapture, checkTossConfirm, checkTossReturn, extendUntil, isOrderId, isPro,
  newOrderId, parseOrigins, paypalCapture, paypalCreate, priceFor, safeReturnUrl, tossConfirm, type Order,
} from './billing';

/**
 * Data model (all writes go through these functions; see firestore.rules):
 *   classes/{classId}                 { name, ownerUid, code, createdAt, memberCount }
 *   classCodes/{code}                 { classId }                       server-only
 *   classes/{classId}/members/{uid}   { uid, nickname, hidden, ...MemberStats, lastActive, lastSubmitMs, joinedAt }
 *                                     MemberStats gained lastCpm, lastAccuracy, bestCpm, lastMode, stageId, stageNo,
 *                                     fingerKeys, fingerMiss on 2026-11-20 (added only; old documents lack them).
 *   userClasses/{uid}                 { classIds: string[] }            read by the user
 *   joinAttempts/{uid}                { windowStart, fails }            server-only (wrong-code rate limit)
 *   orders/{orderId}                  { uid, planId, provider, amount, currency, days, status, ... }  read by its buyer
 *   entitlements/{uid}                { proUntil, lastOrderId, updatedAt }                          read by the user
 * No email or other personal data is stored on class documents.
 */
initializeApp();
// Seoul: closest to Korean learners. The client must call the same region (VITE_FUNCTIONS_REGION, default below).
// maxInstances caps runaway cost: an abusive burst cannot fan out to unlimited instances.
setGlobalOptions({ region: 'asia-northeast3', maxInstances: 10 });
const db = getFirestore();

// Payments, TEST MODE ONLY (REQ-022). Set with `firebase functions:secrets:set NAME` before deploying functions.
const TOSS_SECRET_KEY = defineSecret('TOSS_SECRET_KEY'); // test_sk_... or test_gsk_...
const PAYPAL_CLIENT_ID = defineSecret('PAYPAL_CLIENT_ID'); // sandbox app
const PAYPAL_SECRET = defineSecret('PAYPAL_SECRET'); // sandbox app
// Non-secret settings with defaults in code, so deploys never stop to ask (override with functions/.env.<project>).
// Sites a buyer may be sent back to after paying (no open redirect).
const APP_ORIGINS = () => process.env.APP_ORIGINS
  || 'https://starroad-hangul-school.web.app,https://hangul-school.vercel.app,http://localhost:5173,http://127.0.0.1:5173';
// "on": without Pro a teacher keeps FREE_CLASS_LIMIT classes. Off by default: the preview stays free.
const proEnforced = () => process.env.PRO_ENFORCE === 'on';

async function proUntilOf(uid: string): Promise<number | null> {
  const snap = await db.collection('entitlements').doc(uid).get();
  return snap.exists ? (snap.data()!.proUntil as Timestamp | undefined)?.toMillis() ?? null : null;
}

function requireUser(req: CallableRequest) {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Sign in first.');
  return req.auth;
}
const isAnonymous = (req: CallableRequest) => req.auth?.token.firebase?.sign_in_provider === 'anonymous';

/** Teacher: create a class and get its join code. Needs a real (non-anonymous) account. */
export const createClass = onCall(async (req) => {
  const auth = requireUser(req);
  if (isAnonymous(req)) throw new HttpsError('permission-denied', 'Teachers need an email account.');
  const name = cleanName(req.data?.name, 60);
  if (!name) throw new HttpsError('invalid-argument', 'Class name is required.');

  const owned = await db.collection('classes').where('ownerUid', '==', auth.uid).count().get();
  if (owned.data().count >= MAX_CLASSES_PER_TEACHER) throw new HttpsError('resource-exhausted', 'Too many classes.');
  if (proEnforced() && owned.data().count >= FREE_CLASS_LIMIT && !isPro(await proUntilOf(auth.uid), Date.now())) {
    throw new HttpsError('failed-precondition', 'More than one class needs Pro.');
  }

  const classRef = db.collection('classes').doc();
  for (let i = 0; i < 8; i++) {
    const code = generateCode();
    try {
      // One atomic batch: create() fails if the code exists, and no orphan code is left if the class write fails.
      const batch = db.batch();
      batch.create(db.collection('classCodes').doc(code), { classId: classRef.id });
      batch.set(classRef, { name, ownerUid: auth.uid, code, createdAt: FieldValue.serverTimestamp(), memberCount: 0 });
      await batch.commit();
      return { classId: classRef.id, code };
    } catch (e: any) {
      if (e?.code !== 6 /* ALREADY_EXISTS */) throw e;
    }
  }
  throw new HttpsError('unavailable', 'Could not allocate a code. Try again.');
});

/** Student: join a class by code with a nickname. */
export const joinClass = onCall(async (req) => {
  const auth = requireUser(req);
  const code = normalizeCode(req.data?.code);
  const nickname = cleanName(req.data?.nickname);
  if (code.length !== 6) throw new HttpsError('invalid-argument', 'Enter the 6-character class code.');
  if (!nickname) throw new HttpsError('invalid-argument', 'Nickname is required.');

  // Limit wrong guesses per user so codes cannot be brute-forced.
  const attemptsRef = db.collection('joinAttempts').doc(auth.uid);
  const attempt = joinAttempt((await attemptsRef.get()).data(), Date.now());
  if (!attempt.allowed) throw new HttpsError('resource-exhausted', 'Too many wrong codes. Try again later.');
  const codeSnap = await db.collection('classCodes').doc(code).get();
  if (!codeSnap.exists) {
    await attemptsRef.set({ windowStart: attempt.windowStart, fails: attempt.fails + 1 });
    throw new HttpsError('not-found', 'No class with that code.');
  }
  const classId = codeSnap.data()!.classId as string;
  const classRef = db.collection('classes').doc(classId);
  const memberRef = classRef.collection('members').doc(auth.uid);
  const ucRef = db.collection('userClasses').doc(auth.uid);

  await db.runTransaction(async (tx) => {
    const [cls, member, uc] = await Promise.all([tx.get(classRef), tx.get(memberRef), tx.get(ucRef)]);
    if (!cls.exists) throw new HttpsError('not-found', 'Class no longer exists.');
    const ids: string[] = uc.exists ? uc.data()!.classIds ?? [] : [];
    if (member.exists) {
      tx.update(memberRef, { nickname }); // re-joining just renames
      return;
    }
    if (cls.data()!.ownerUid === auth.uid) throw new HttpsError('failed-precondition', 'You own this class.');
    if ((cls.data()!.memberCount ?? 0) >= MAX_CLASS_SIZE) throw new HttpsError('resource-exhausted', 'Class is full.');
    if (ids.length >= MAX_CLASSES_PER_STUDENT) throw new HttpsError('resource-exhausted', 'Too many classes joined.');
    tx.set(memberRef, {
      uid: auth.uid, nickname, hidden: false, ...emptyStats(new Date()),
      lastActive: null, lastSubmitMs: 0, joinedAt: FieldValue.serverTimestamp(),
    });
    tx.update(classRef, { memberCount: FieldValue.increment(1) });
    tx.set(ucRef, { classIds: [...ids, classId] });
  });
  return { classId };
});

/** Student: report a finished typing round. Speed and XP are computed here, not trusted from the client. */
export const submitRound = onCall(async (req) => {
  const auth = requireUser(req);
  const classId = typeof req.data?.classId === 'string' ? req.data.classId : '';
  if (!classId) throw new HttpsError('invalid-argument', 'classId is required.');
  const check = validateRound(req.data);
  if (!check.ok) throw new HttpsError('invalid-argument', `Invalid round: ${check.reason}`);

  const memberRef = db.collection('classes').doc(classId).collection('members').doc(auth.uid);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(memberRef);
    if (!snap.exists) throw new HttpsError('permission-denied', 'Not a member of this class.');
    const d = snap.data()!;
    const nowMs = Date.now();
    if (!submitGapOk(nowMs, d.lastSubmitMs ?? 0, check.round.seconds)) throw new HttpsError('resource-exhausted', 'Too fast.');
    const prev: MemberStats = {
      xp: d.xp, level: d.level, bestSpeed: d.bestSpeed, avgAccuracy: d.avgAccuracy,
      rounds: d.rounds, weeklyXp: d.weeklyXp, weekKey: d.weekKey, dailyXp: d.dailyXp, dayKey: d.dayKey,
      lastCpm: d.lastCpm, lastAccuracy: d.lastAccuracy, bestCpm: d.bestCpm, lastMode: d.lastMode,
      stageId: d.stageId, stageNo: d.stageNo, fingerKeys: d.fingerKeys, fingerMiss: d.fingerMiss,
    };
    const { next, gained, leveledUp, passed } = applyRound(prev, check.round, new Date(nowMs));
    tx.update(memberRef, { ...next, lastActive: Timestamp.fromMillis(nowMs), lastSubmitMs: nowMs });
    return { gained, leveledUp, level: next.level, xp: next.xp, weeklyXp: next.weeklyXp, cpm: check.round.cpm, stageNo: next.stageNo, passed };
  });
});

/** Student: show or hide yourself on the class leaderboard (the teacher always sees everyone). */
export const setRankVisible = onCall(async (req) => {
  const auth = requireUser(req);
  const classId = typeof req.data?.classId === 'string' ? req.data.classId : '';
  if (!classId || typeof req.data?.visible !== 'boolean') throw new HttpsError('invalid-argument', 'classId and visible are required.');
  const ref = db.collection('classes').doc(classId).collection('members').doc(auth.uid);
  const snap = await ref.get();
  if (!snap.exists) throw new HttpsError('permission-denied', 'Not a member of this class.');
  await ref.update({ hidden: !req.data.visible });
  return { hidden: !req.data.visible };
});

/** Student leaves a class (their record in it is deleted). */
export const leaveClass = onCall(async (req) => {
  const auth = requireUser(req);
  const classId = typeof req.data?.classId === 'string' ? req.data.classId : '';
  if (!classId) throw new HttpsError('invalid-argument', 'classId is required.');
  const classRef = db.collection('classes').doc(classId);
  const memberRef = classRef.collection('members').doc(auth.uid);
  const ucRef = db.collection('userClasses').doc(auth.uid);
  await db.runTransaction(async (tx) => {
    const [member, uc] = await Promise.all([tx.get(memberRef), tx.get(ucRef)]);
    if (!member.exists) return;
    tx.delete(memberRef);
    tx.update(classRef, { memberCount: FieldValue.increment(-1) });
    const ids: string[] = uc.exists ? uc.data()!.classIds ?? [] : [];
    tx.set(ucRef, { classIds: ids.filter((i) => i !== classId) });
  });
  return { ok: true };
});

// ---------------------------------------------------------------------------------------------------------------
// Pro passes (REQ-022). The page sends a plan id; the price comes from PLANS. Orders and entitlements are written
// here only (firestore.rules). A payment counts only after the provider's confirm / capture API agrees with the order.

const requireTeacher = (req: CallableRequest) => {
  const auth = requireUser(req);
  if (isAnonymous(req)) throw new HttpsError('permission-denied', 'Sign in with an email or Google account to buy Pro.');
  return auth;
};

async function loadOrder(uid: string, orderId: unknown): Promise<Order> {
  if (!isOrderId(orderId)) throw new HttpsError('invalid-argument', 'Unknown order.');
  const snap = await db.collection('orders').doc(orderId).get();
  if (!snap.exists || snap.data()!.uid !== uid) throw new HttpsError('not-found', 'Unknown order.');
  if (snap.data()!.status === 'failed') throw new HttpsError('failed-precondition', 'This order was refused. Start a new one.');
  return { id: snap.id, ...(snap.data() as Omit<Order, 'id'>) };
}

/** Mark the order paid and add its days to the buyer's Pro, once. A second call returns the same result. */
async function grant(order: Order, extra: Record<string, unknown>) {
  const orderRef = db.collection('orders').doc(order.id);
  const entRef = db.collection('entitlements').doc(order.uid);
  return db.runTransaction(async (tx) => {
    const [o, e] = await Promise.all([tx.get(orderRef), tx.get(entRef)]);
    const current = e.exists ? (e.data()!.proUntil as Timestamp | undefined)?.toMillis() ?? null : null;
    if (o.data()?.status === 'paid') return { proUntil: current, already: true };
    const until = extendUntil(current, Date.now(), order.days);
    tx.update(orderRef, { status: 'paid', paidAt: FieldValue.serverTimestamp(), ...extra });
    tx.set(entRef, { proUntil: Timestamp.fromMillis(until), lastOrderId: order.id, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    return { proUntil: until, already: false };
  });
}

const fail = async (order: Order, reason: string) => {
  await db.collection('orders').doc(order.id).update({ status: 'failed', failReason: reason.slice(0, 200) });
  throw new HttpsError('failed-precondition', `Payment not accepted: ${reason}`);
};

/** Start a purchase. Toss: returns the order for the payment window. PayPal: returns the sandbox approval page. */
export const createOrder = onCall({ secrets: [PAYPAL_CLIENT_ID, PAYPAL_SECRET] }, async (req) => {
  const auth = requireTeacher(req);
  const planId = req.data?.planId;
  const provider = req.data?.provider;
  const price = priceFor(planId, provider);
  if (!price) throw new HttpsError('invalid-argument', 'Unknown plan or payment method.');
  const returnUrl = safeReturnUrl(req.data?.returnUrl, parseOrigins(APP_ORIGINS()));
  if (!returnUrl) throw new HttpsError('invalid-argument', 'Return address is not one of our sites.');

  const plan = PLANS[planId as string];
  const order: Order = {
    id: newOrderId(), uid: auth.uid, planId: planId as string, provider, days: plan.days,
    amount: price.amount, currency: price.currency, status: 'created',
  };
  const doc = { uid: order.uid, planId: order.planId, provider, amount: order.amount, currency: order.currency, days: order.days,
    status: 'created', test: true, createdAt: FieldValue.serverTimestamp() };

  if (provider === 'toss') {
    await db.collection('orders').doc(order.id).set(doc);
    return { orderId: order.id, provider, amount: order.amount, currency: order.currency, orderName: plan.name.ko };
  }
  let made;
  try {
    made = await paypalCreate(fetch as any, { clientId: PAYPAL_CLIENT_ID.value(), secret: PAYPAL_SECRET.value() }, order,
      plan.name.en, `${returnUrl}?pay=paypal&order=${order.id}`, `${returnUrl}?pay=cancel#/pro`);
  } catch (e: any) {
    throw new HttpsError('unavailable', e?.message ?? 'PayPal is not available.');
  }
  await db.collection('orders').doc(order.id).set({ ...doc, paypalOrderId: made.paypalOrderId });
  return { orderId: order.id, provider, amount: order.amount, currency: order.currency, approveUrl: made.approveUrl };
});

/** Toss success page -> here. Checks the amount against the order, then asks Toss to confirm it. */
export const confirmToss = onCall({ secrets: [TOSS_SECRET_KEY] }, async (req) => {
  const auth = requireTeacher(req);
  const order = await loadOrder(auth.uid, req.data?.orderId);
  if (order.status === 'paid') return { proUntil: await proUntilOf(auth.uid), already: true };
  const back = checkTossReturn(order, req.data?.amount);
  if (!back.ok) return fail(order, back.reason);
  const paymentKey = typeof req.data?.paymentKey === 'string' ? req.data.paymentKey.slice(0, 200) : '';
  if (!paymentKey) throw new HttpsError('invalid-argument', 'paymentKey is required.');
  let resp;
  try {
    resp = await tossConfirm(fetch as any, TOSS_SECRET_KEY.value(), { paymentKey, orderId: order.id, amount: order.amount as number });
  } catch (e: any) {
    // Not marked failed: the call may be retried (Toss confirm is idempotent per order id).
    throw new HttpsError('unavailable', e?.message ?? 'Toss confirm failed');
  }
  const ok = checkTossConfirm(order, resp);
  if (!ok.ok) return fail(order, ok.reason);
  return grant(order, { paymentKey });
});

/** PayPal return page -> here. Captures the approved sandbox order and checks it against ours. */
export const capturePaypal = onCall({ secrets: [PAYPAL_CLIENT_ID, PAYPAL_SECRET] }, async (req) => {
  const auth = requireTeacher(req);
  const order = await loadOrder(auth.uid, req.data?.orderId);
  if (order.status === 'paid') return { proUntil: await proUntilOf(auth.uid), already: true };
  if (order.provider !== 'paypal') throw new HttpsError('invalid-argument', 'Not a PayPal order.');
  let resp;
  try {
    resp = await paypalCapture(fetch as any, { clientId: PAYPAL_CLIENT_ID.value(), secret: PAYPAL_SECRET.value() }, order);
  } catch (e: any) {
    // Not marked failed: the call may be retried (PayPal-Request-Id makes the capture idempotent).
    throw new HttpsError('unavailable', e?.message ?? 'PayPal capture failed');
  }
  const ok = checkPaypalCapture(order, resp);
  if (!ok.ok) return fail(order, ok.reason);
  return grant(order, { paypalCaptureId: resp.purchase_units?.[0]?.payments?.captures?.[0]?.id ?? null });
});
