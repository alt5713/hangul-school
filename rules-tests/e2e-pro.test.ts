// Pro passes (REQ-022) against the Auth + Functions + Firestore emulators. Run: npm run test:e2e (needs Java).
// No payment provider is called: no keys are set here, so the server must refuse before any network call.
// `npm run test:e2e` writes functions/.env.demo-hangul-school (git-ignored) to turn PRO_ENFORCE on for this demo project only.
import { describe, expect, it } from 'vitest';
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth, signInAnonymously } from 'firebase/auth';
import { connectFirestoreEmulator, doc, getDoc, getFirestore, setDoc } from 'firebase/firestore';
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions';

const PROJECT = 'demo-hangul-school';
function client(name: string) {
  const app = initializeApp({ apiKey: 'fake', projectId: PROJECT, appId: 'x' }, `pro-${name}`);
  const auth = getAuth(app); const db = getFirestore(app); const fns = getFunctions(app, 'asia-northeast3');
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  connectFunctionsEmulator(fns, '127.0.0.1', 5001);
  const call = async (n: string, data: unknown) => (await httpsCallable(fns, n)(data)).data as any;
  return { auth, db, call };
}
/** Write as the emulator's admin (stands in for a confirmed payment, which needs real test keys). */
async function adminSet(path: string, fields: Record<string, unknown>) {
  const r = await fetch(`http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents/${path}`, {
    method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: JSON.stringify({ fields }),
  });
  if (!r.ok) throw new Error(`admin write failed ${r.status}`);
}
const RETURN = 'http://localhost:5173/';

describe('Pro passes on emulators', () => {
  it('server sets the price, refuses tampering and missing test keys, and gates extra classes', async () => {
    const t = client('teacher');
    await createUserWithEmailAndPassword(t.auth, 'pro-teacher@example.test', 'secret123');
    const uid = t.auth.currentUser!.uid;

    // Guests cannot buy; unknown plans, providers and foreign return addresses are refused.
    const g = client('guest'); await signInAnonymously(g.auth);
    await expect(g.call('createOrder', { planId: 'pro-30d', provider: 'toss', returnUrl: RETURN })).rejects.toThrow(/email or Google/i);
    await expect(t.call('createOrder', { planId: 'free-forever', provider: 'toss', returnUrl: RETURN })).rejects.toThrow(/Unknown plan/i);
    await expect(t.call('createOrder', { planId: 'pro-30d', provider: 'stripe', returnUrl: RETURN })).rejects.toThrow(/Unknown plan/i);
    await expect(t.call('createOrder', { planId: 'pro-30d', provider: 'toss', returnUrl: 'https://evil.example/' })).rejects.toThrow(/not one of our sites/i);

    // The amount comes from the server, whatever the page sends.
    const o = await t.call('createOrder', { planId: 'pro-30d', provider: 'toss', returnUrl: RETURN, amount: 1 });
    expect(o).toMatchObject({ provider: 'toss', amount: 9900, currency: 'KRW' });
    expect(o.orderId).toMatch(/^hs_[0-9a-f]{30}$/);
    expect((await getDoc(doc(t.db, 'orders', o.orderId))).data()).toMatchObject({ uid, amount: 9900, status: 'created', test: true });

    // Someone else cannot read or confirm this order.
    const other = client('other');
    await createUserWithEmailAndPassword(other.auth, 'pro-other@example.test', 'secret123');
    await expect(getDoc(doc(other.db, 'orders', o.orderId))).rejects.toThrow();
    await expect(other.call('confirmToss', { orderId: o.orderId, paymentKey: 'pk', amount: '9900' })).rejects.toThrow(/Unknown order/i);

    // No Toss test secret is set here: refused before calling Toss, and the order stays open (retryable).
    await expect(t.call('confirmToss', { orderId: o.orderId, paymentKey: 'pk', amount: '9900' })).rejects.toThrow(/TEST key/i);
    expect((await getDoc(doc(t.db, 'orders', o.orderId))).data()?.status).toBe('created');
    expect((await getDoc(doc(t.db, 'entitlements', uid))).exists()).toBe(false);

    // A changed amount on the return page refuses the order for good.
    await expect(t.call('confirmToss', { orderId: o.orderId, paymentKey: 'pk', amount: '100' })).rejects.toThrow(/amount differs/i);
    expect((await getDoc(doc(t.db, 'orders', o.orderId))).data()?.status).toBe('failed');
    await expect(t.call('confirmToss', { orderId: o.orderId, paymentKey: 'pk', amount: '9900' })).rejects.toThrow(/refused/i);

    // PayPal without sandbox credentials: refused before any network call, no order left behind.
    await expect(t.call('createOrder', { planId: 'pro-365d', provider: 'paypal', returnUrl: RETURN })).rejects.toThrow(/PayPal/i);

    // The browser cannot give itself Pro.
    await expect(setDoc(doc(t.db, 'entitlements', uid), { proUntil: 9e15 })).rejects.toThrow();

    // PRO_ENFORCE on: one free class, a second needs Pro.
    await t.call('createClass', { name: 'Korean 101' });
    await expect(t.call('createClass', { name: 'Korean 102' })).rejects.toThrow(/needs Pro/i);
    await adminSet(`entitlements/${uid}`, { proUntil: { timestampValue: new Date(Date.now() + 86400000).toISOString() } });
    await expect(t.call('createClass', { name: 'Korean 102' })).resolves.toMatchObject({ code: expect.stringMatching(/^[A-Z2-9]{6}$/) });
    // Expired Pro gates again.
    await adminSet(`entitlements/${uid}`, { proUntil: { timestampValue: new Date(Date.now() - 1000).toISOString() } });
    await expect(t.call('createClass', { name: 'Korean 103' })).rejects.toThrow(/needs Pro/i);
  }, 60000);
});
