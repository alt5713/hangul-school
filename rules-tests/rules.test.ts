// Run with: npm run test:rules (starts the Firestore emulator; needs Java). Not part of `npm test`.
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore';

let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-hangul-school',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  });
});
afterAll(() => env.cleanup());

const member = (uid: string, hidden = false) => ({ uid, nickname: uid, xp: 10, level: 1, hidden, weeklyXp: 10, weekKey: '2026-W45' });
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'classes/c1'), { name: 'A', ownerUid: 'teacher', code: 'ABC234', memberCount: 3 });
    await setDoc(doc(db, 'classes/c1/members/s1'), member('s1'));
    await setDoc(doc(db, 'classes/c1/members/s2'), member('s2', true));
    await setDoc(doc(db, 'classes/c1/members/s3'), member('s3'));
    await setDoc(doc(db, 'classes/c2'), { name: 'Other', ownerUid: 'teacher2', code: 'ZZZ999', memberCount: 0 });
    await setDoc(doc(db, 'classCodes/ABC234'), { classId: 'c1' });
    await setDoc(doc(db, 'userClasses/s1'), { classIds: ['c1'] });
  });
});

const as = (uid: string | null) => (uid ? env.authenticatedContext(uid).firestore() : env.unauthenticatedContext().firestore());

describe('class reads', () => {
  it('owner and members can read the class; strangers and anonymous cannot', async () => {
    await assertSucceeds(getDoc(doc(as('teacher'), 'classes/c1')));
    await assertSucceeds(getDoc(doc(as('s1'), 'classes/c1')));
    await assertFails(getDoc(doc(as('outsider'), 'classes/c1')));
    await assertFails(getDoc(doc(as(null), 'classes/c1')));
  });
  it('a student cannot read another class', async () => {
    await assertFails(getDoc(doc(as('s1'), 'classes/c2')));
  });
});

describe('leaderboard reads', () => {
  it('teacher reads everyone including hidden', async () => {
    await assertSucceeds(getDocs(collection(as('teacher'), 'classes/c1/members')));
    await assertSucceeds(getDoc(doc(as('teacher'), 'classes/c1/members/s2')));
  });
  it('student list query must exclude hidden rows', async () => {
    await assertFails(getDocs(collection(as('s1'), 'classes/c1/members')));
    await assertSucceeds(getDocs(query(collection(as('s1'), 'classes/c1/members'), where('hidden', '==', false))));
  });
  it('student reads own hidden row but not another hidden row', async () => {
    await assertSucceeds(getDoc(doc(as('s2'), 'classes/c1/members/s2')));
    await assertFails(getDoc(doc(as('s1'), 'classes/c1/members/s2')));
  });
  it('outsiders cannot read members', async () => {
    await assertFails(getDoc(doc(as('outsider'), 'classes/c1/members/s1')));
  });
});

describe('writes are server-only', () => {
  it('no client can write class, member, userClasses or classCodes', async () => {
    await assertFails(setDoc(doc(as('teacher'), 'classes/new'), { name: 'x', ownerUid: 'teacher' }));
    await assertFails(updateDoc(doc(as('teacher'), 'classes/c1'), { name: 'renamed' }));
    await assertFails(updateDoc(doc(as('s1'), 'classes/c1/members/s1'), { xp: 999999 }));
    await assertFails(setDoc(doc(as('outsider'), 'classes/c1/members/outsider'), member('outsider')));
    await assertFails(setDoc(doc(as('s1'), 'userClasses/s1'), { classIds: ['c1', 'c2'] }));
    await assertFails(getDoc(doc(as('s1'), 'classCodes/ABC234')));
    await assertFails(setDoc(doc(as('s1'), 'classCodes/NEW234'), { classId: 'c2' }));
    await assertFails(getDoc(doc(as('s1'), 'joinAttempts/s1'))); // rate-limit counter is server-only
    await assertFails(setDoc(doc(as('s1'), 'joinAttempts/s1'), { fails: 0 }));
  });
  it('users read only their own userClasses', async () => {
    await assertSucceeds(getDoc(doc(as('s1'), 'userClasses/s1')));
    await assertFails(getDoc(doc(as('s3'), 'userClasses/s1')));
  });
});
