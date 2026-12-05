import { firebase } from './backend';

/**
 * Pro passes, TEST MODE ONLY (REQ-022). The page sends a plan id; the server sets the price, talks to Toss / PayPal
 * and writes entitlements/{uid}. The browser only reads its own entitlement.
 */
const env = import.meta.env;
export type Provider = 'toss' | 'paypal';
export const tossClientKey = () => (env.VITE_TOSS_CLIENT_KEY as string | undefined) || '';
/** Only test client keys are used on the page; a live key is ignored. */
export const tossReady = () => /^test_(g)?ck_/.test(tossClientKey());
export const paypalReady = () => env.VITE_PAYPAL_ENABLED === '1';

async function call<T>(name: string, data: unknown): Promise<T> {
  const { fns } = await firebase();
  const { httpsCallable } = await import('firebase/functions');
  return (await httpsCallable(fns, name)(data)).data as T;
}

/** Where the provider sends the buyer back: this site, without query or hash. */
export const returnUrl = () => window.location.origin + window.location.pathname;

interface Created { orderId: string; provider: Provider; amount: number | string; currency: string; orderName?: string; approveUrl?: string }
export const createOrder = (planId: string, provider: Provider) => call<Created>('createOrder', { planId, provider, returnUrl: returnUrl() });
export const confirmToss = (paymentKey: string, orderId: string, amount: string) =>
  call<{ proUntil: number | null; already: boolean }>('confirmToss', { paymentKey, orderId, amount });
export const capturePaypal = (orderId: string) => call<{ proUntil: number | null; already: boolean }>('capturePaypal', { orderId });

export async function loadProUntil(uid: string): Promise<number | null> {
  const { db } = await firebase();
  const { doc, getDoc } = await import('firebase/firestore');
  const snap = await getDoc(doc(db, 'entitlements', uid));
  const t = snap.exists() ? snap.data().proUntil : null;
  return t?.toMillis?.() ?? null;
}

let tossScript: Promise<any> | null = null;
function loadToss(): Promise<any> {
  tossScript ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://js.tosspayments.com/v2/standard';
    s.onload = () => ((window as any).TossPayments ? resolve((window as any).TossPayments) : reject(new Error('Toss SDK missing')));
    s.onerror = () => { tossScript = null; reject(new Error('Could not load the Toss payment window.')); };
    document.head.appendChild(s);
  });
  return tossScript;
}

/** Opens the Toss payment window (test mode). Toss sends the buyer back with ?paymentKey&orderId&amount. */
export async function payWithToss(o: Created, uid: string) {
  if (!tossReady()) throw new Error('Toss test client key is not set.');
  const TossPayments = await loadToss();
  const payment = TossPayments(tossClientKey()).payment({ customerKey: uid });
  await payment.requestPayment({
    method: 'CARD',
    amount: { currency: 'KRW', value: Number(o.amount) },
    orderId: o.orderId,
    orderName: o.orderName ?? 'Hangul School Pro',
    successUrl: `${returnUrl()}?pay=toss`,
    failUrl: `${returnUrl()}?pay=fail`,
  });
}

/** What came back in the address bar after a payment page, if anything. */
export type Return =
  | { kind: 'toss'; paymentKey: string; orderId: string; amount: string }
  | { kind: 'paypal'; orderId: string }
  | { kind: 'cancel' }
  | { kind: 'fail'; message?: string }
  | null;
export function readReturn(search: string): Return {
  const q = new URLSearchParams(search);
  const pay = q.get('pay');
  if (pay === 'toss' && q.get('paymentKey') && q.get('orderId') && q.get('amount')) {
    return { kind: 'toss', paymentKey: q.get('paymentKey')!, orderId: q.get('orderId')!, amount: q.get('amount')! };
  }
  if (pay === 'paypal' && q.get('order')) return { kind: 'paypal', orderId: q.get('order')! };
  if (pay === 'cancel') return { kind: 'cancel' };
  if (pay === 'fail') return { kind: 'fail', message: q.get('message') ?? undefined };
  return null;
}
/** Remove the payment query from the address bar and stay on the Pro page. */
export const clearReturn = () => window.history.replaceState(null, '', `${window.location.pathname}#/pro`);
