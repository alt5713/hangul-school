import { initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore, Timestamp } from 'firebase-admin/firestore';
import { setGlobalOptions } from 'firebase-functions/v2';
import { HttpsError, onCall, type CallableRequest } from 'firebase-functions/v2/https';
import {
  MAX_CLASSES_PER_STUDENT, MAX_CLASSES_PER_TEACHER, MAX_CLASS_SIZE,
  applyRound, cleanName, emptyStats, generateCode, joinAttempt, normalizeCode, submitGapOk, validateRound,
  type MemberStats,
} from './logic';

/**
 * Data model (all writes go through these functions; see firestore.rules):
 *   classes/{classId}                 { name, ownerUid, code, createdAt, memberCount }
 *   classCodes/{code}                 { classId }                       server-only
 *   classes/{classId}/members/{uid}   { uid, nickname, hidden, ...MemberStats, lastActive, lastSubmitMs, joinedAt }
 *                                     MemberStats gained lastCpm, lastAccuracy, bestCpm, lastMode, stageId, stageNo,
 *                                     fingerKeys, fingerMiss on 2026-11-20 (added only; old documents lack them).
 *   userClasses/{uid}                 { classIds: string[] }            read by the user
 *   joinAttempts/{uid}                { windowStart, fails }            server-only (wrong-code rate limit)
 * No email or other personal data is stored on class documents.
 */
initializeApp();
// Seoul: closest to Korean learners. The client must call the same region (VITE_FUNCTIONS_REGION, default below).
// maxInstances caps runaway cost: an abusive burst cannot fan out to unlimited instances.
setGlobalOptions({ region: 'asia-northeast3', maxInstances: 10 });
const db = getFirestore();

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
