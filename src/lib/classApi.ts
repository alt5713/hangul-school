import type { Member } from './ranking';
import { backendConfigured, firebase } from './backend';
import type { Result } from './storage';
import { byFinger, FINGER_IDS } from './fingers';
import type { KeyStats } from './game';

export interface ClassInfo { id: string; name: string; ownerUid: string; code: string; memberCount: number }
export interface User { uid: string; anonymous: boolean; email: string | null }

const K_ACTIVE = 'hs.activeClass.v1';
export const getActiveClass = () => { try { return localStorage.getItem(K_ACTIVE) || ''; } catch { return ''; } };
export const setActiveClass = (id: string) => { try { id ? localStorage.setItem(K_ACTIVE, id) : localStorage.removeItem(K_ACTIVE); } catch { /* ignore */ } };

const toUser = (u: import('firebase/auth').User | null): User | null =>
  u ? { uid: u.uid, anonymous: u.isAnonymous, email: u.email } : null;

export async function onUser(cb: (u: User | null) => void) {
  const { auth } = await firebase();
  const { onAuthStateChanged } = await import('firebase/auth');
  return onAuthStateChanged(auth, (u) => cb(toUser(u)));
}
export async function signUp(email: string, password: string) {
  const { auth } = await firebase();
  const { createUserWithEmailAndPassword } = await import('firebase/auth');
  await createUserWithEmailAndPassword(auth, email, password);
}
export async function signIn(email: string, password: string) {
  const { auth } = await firebase();
  const { signInWithEmailAndPassword } = await import('firebase/auth');
  await signInWithEmailAndPassword(auth, email, password);
}
/** Teacher (or student) sign-in with a Google account. Closing the popup is not an error. */
export async function signInWithGoogle() {
  const { auth } = await firebase();
  const { GoogleAuthProvider, signInWithPopup } = await import('firebase/auth');
  try {
    await signInWithPopup(auth, new GoogleAuthProvider());
  } catch (e: any) {
    if (e?.code === 'auth/popup-closed-by-user' || e?.code === 'auth/cancelled-popup-request') return;
    throw e;
  }
}
export async function signInGuest() {
  const { auth } = await firebase();
  const { signInAnonymously } = await import('firebase/auth');
  await signInAnonymously(auth);
}
export async function signOutUser() {
  const { auth } = await firebase();
  const { signOut } = await import('firebase/auth');
  await signOut(auth);
}

async function call<T>(name: string, data: unknown): Promise<T> {
  const { fns } = await firebase();
  const { httpsCallable } = await import('firebase/functions');
  return (await httpsCallable(fns, name)(data)).data as T;
}
export const createClass = (name: string) => call<{ classId: string; code: string }>('createClass', { name });
export const joinClass = (code: string, nickname: string) => call<{ classId: string }>('joinClass', { code, nickname });
export const setRankVisible = (classId: string, visible: boolean) => call('setRankVisible', { classId, visible });
export const leaveClass = (classId: string) => call('leaveClass', { classId });

/** Classes the user owns or joined. */
export async function loadClasses(uid: string): Promise<ClassInfo[]> {
  const { db } = await firebase();
  const { collection, doc, getDoc, getDocs, query, where } = await import('firebase/firestore');
  const out = new Map<string, ClassInfo>();
  const owned = await getDocs(query(collection(db, 'classes'), where('ownerUid', '==', uid)));
  owned.forEach((d) => out.set(d.id, { id: d.id, ...(d.data() as Omit<ClassInfo, 'id'>) }));
  const uc = await getDoc(doc(db, 'userClasses', uid));
  const ids: string[] = uc.exists() ? uc.data().classIds ?? [] : [];
  for (const id of ids) {
    if (out.has(id)) continue;
    const c = await getDoc(doc(db, 'classes', id));
    if (c.exists()) out.set(id, { id, ...(c.data() as Omit<ClassInfo, 'id'>) });
  }
  return [...out.values()];
}

/** Live leaderboard. The teacher reads all rows; students read visible rows plus their own row (see firestore.rules). */
export async function watchMembers(classId: string, uid: string, isTeacher: boolean, cb: (m: (Member & { lastActiveMs?: number })[]) => void) {
  const { db } = await firebase();
  const { collection, doc, onSnapshot, query, where } = await import('firebase/firestore');
  const rows = new Map<string, Member & { lastActiveMs?: number }>();
  const emit = () => cb([...rows.values()]);
  const conv = (d: any) => ({ ...d, lastActiveMs: d.lastActive?.toMillis?.() }) as Member & { lastActiveMs?: number };
  const col = collection(db, 'classes', classId, 'members');
  const stops: (() => void)[] = [];
  if (isTeacher) {
    stops.push(onSnapshot(col, (s) => { rows.clear(); s.forEach((d) => rows.set(d.id, conv(d.data()))); emit(); }));
  } else {
    let others: typeof rows = new Map();
    let self: (Member & { lastActiveMs?: number }) | null = null;
    const merge = () => { rows.clear(); others.forEach((v, k) => rows.set(k, v)); if (self) rows.set(self.uid, self); emit(); };
    stops.push(onSnapshot(query(col, where('hidden', '==', false)), (s) => { others = new Map(); s.forEach((d) => others.set(d.id, conv(d.data()))); merge(); }));
    stops.push(onSnapshot(doc(col, uid), (d) => { self = d.exists() ? conv(d.data()) : null; merge(); }));
  }
  return () => stops.forEach((s) => s());
}

/** Per-finger key and miss counts of a round, for the teacher's finger view. Fingers with no keys are left out. */
export function fingerPayload(keys: KeyStats) {
  const f = byFinger(keys);
  const fingerKeys: Record<string, number> = {};
  const fingerMiss: Record<string, number> = {};
  for (const id of FINGER_IDS) {
    const n = f[id].ok + f[id].miss;
    if (n > 0) {
      fingerKeys[id] = n;
      fingerMiss[id] = f[id].miss;
    }
  }
  return { fingerKeys, fingerMiss };
}

/** Round length to 0.01 s (from the client's own speed), so the server's recomputed speed matches the screen. */
export const roundSeconds = (r: Result) => Math.max(3, r.cpm && r.jamo ? Math.round((r.jamo * 6000) / r.cpm) / 100 : r.seconds);

/** Best-effort: send a finished round to the active class. Never throws; returns what happened. */
export async function reportRound(r: Result, extra: { stageId?: string; keys?: KeyStats } = {}): Promise<'sent' | 'skipped' | 'failed'> {
  const classId = getActiveClass();
  if (!classId || !backendConfigured() || !r.jamo) return 'skipped';
  try {
    const { auth } = await firebase();
    if (!auth.currentUser) return 'skipped';
    await call('submitRound', {
      classId, lessonId: r.lessonId, accuracy: r.accuracy, jamo: r.jamo,
      maxCombo: r.maxCombo ?? 0, seconds: roundSeconds(r),
      mode: r.mode, ...(extra.stageId ? { stageId: extra.stageId } : {}), ...(extra.keys ? fingerPayload(extra.keys) : {}),
    });
    return 'sent';
  } catch {
    return 'failed';
  }
}
