// Full-stack check against the Auth + Functions + Firestore emulators. Run: npm run test:e2e (needs Java).
import { describe, expect, it } from 'vitest';
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth, signInAnonymously } from 'firebase/auth';
import { collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, query, where } from 'firebase/firestore';
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions';

function client(name: string) {
  const app = initializeApp({ apiKey: 'fake', projectId: 'demo-hangul-school', appId: 'x' }, name);
  const auth = getAuth(app); const db = getFirestore(app); const fns = getFunctions(app, 'asia-northeast3');
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  connectFunctionsEmulator(fns, '127.0.0.1', 5001);
  const call = async (n: string, data: unknown) => (await httpsCallable(fns, n)(data)).data as any;
  return { auth, db, call };
}
const round = { lessonId: 'u01/syl', accuracy: 96, jamo: 80, maxCombo: 30, seconds: 30 };

describe('class flow on emulators', () => {
  it('teacher creates, students join, rounds are validated, ranking reads respect hidden', async () => {
    const t = client('teacher');
    await createUserWithEmailAndPassword(t.auth, 'teacher@example.test', 'secret123');
    const { classId, code } = await t.call('createClass', { name: 'Korean 101' });
    expect(code).toMatch(/^[A-Z2-9]{6}$/);

    const g = client('guest');
    await signInAnonymously(g.auth);
    await expect(g.call('createClass', { name: 'nope' })).rejects.toThrow(/email account/i);

    const s1 = client('s1'); await signInAnonymously(s1.auth);
    const s2 = client('s2'); await signInAnonymously(s2.auth);
    await s1.call('joinClass', { code: code.toLowerCase(), nickname: 'Mina' });
    await s2.call('joinClass', { code, nickname: 'Joon' });
    await expect(s1.call('joinClass', { code: 'ZZZZZZ', nickname: 'x' })).rejects.toThrow(/No class/i);

    const r = await s1.call('submitRound', { classId, ...round, speed: 9999 });
    expect(r).toMatchObject({ gained: 150, leveledUp: true, level: 2 });
    await expect(s1.call('submitRound', { classId, ...round })).rejects.toThrow(/too fast/i);
    await expect(s2.call('submitRound', { classId, ...round, jamo: 3000, seconds: 3 })).rejects.toThrow(/speed/i);
    await expect(g.call('submitRound', { classId, ...round })).rejects.toThrow(/Not a member/i);

    await s2.call('setRankVisible', { classId, visible: false });
    const visible = await getDocs(query(collection(s1.db, 'classes', classId, 'members'), where('hidden', '==', false)));
    expect(visible.docs.map((d) => d.data().nickname)).toEqual(['Mina']);
    expect(visible.docs[0].data()).not.toHaveProperty('email');
    const all = await getDocs(collection(t.db, 'classes', classId, 'members'));
    expect(all.size).toBe(2);
    expect((await getDoc(doc(s1.db, 'classes', classId))).data()?.memberCount).toBe(2);

    // A round cannot claim to be longer than the time since the previous submit.
    await new Promise((r) => setTimeout(r, 3200));
    await expect(s1.call('submitRound', { classId, ...round, seconds: 600 })).rejects.toThrow(/too fast/i);

    // Wrong codes are rate-limited per user, so codes cannot be brute-forced.
    const bf = client('bf'); await signInAnonymously(bf.auth);
    for (let i = 0; i < 10; i++) await expect(bf.call('joinClass', { code: 'ZZZZZ' + 'ABCDEFGHJK'[i], nickname: 'x' })).rejects.toThrow(/No class/i);
    await expect(bf.call('joinClass', { code, nickname: 'x' })).rejects.toThrow(/Too many wrong codes/i);

    await s1.call('leaveClass', { classId });
    expect((await getDoc(doc(s1.db, 'userClasses', s1.auth.currentUser!.uid))).data()?.classIds).toEqual([]);
  }, 60000);
});
