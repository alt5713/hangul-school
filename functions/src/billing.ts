import { randomBytes } from 'node:crypto';

/**
 * Pro passes for teachers and institutes: pure rules, no Firebase imports, so vitest tests them directly
 * (tests/billing.test.ts). TEST MODE ONLY: Toss test secret keys and the PayPal sandbox. Going live is the
 * owner's own step and is refused here on purpose.
 *
 * The server decides the price. The page sends a plan id; the amount comes from PLANS. A payment counts only
 * when the provider's confirm / capture API answers and its amount, currency and order id equal the order.
 */

export type Provider = 'toss' | 'paypal';
export interface Plan {
  /** Days of Pro this pass adds. */
  days: number;
  /** Toss (Korean cards), whole won. */
  krw: number;
  /** PayPal, US dollars as PayPal writes them ("7.00"). */
  usd: string;
  name: { en: string; ko: string };
}

/**
 * PROPOSED prices (REQ-022): the owner has not decided them yet. Change them here; src/data/plans.ts shows the
 * same numbers on the page and a test keeps the two equal. One-time passes, no auto-renewal.
 */
export const PLANS: Record<string, Plan> = {
  'pro-30d': { days: 30, krw: 9900, usd: '7.00', name: { en: 'Hangul School Pro, 30 days', ko: '한글스쿨 Pro 30일' } },
  'pro-365d': { days: 365, krw: 99000, usd: '70.00', name: { en: 'Hangul School Pro, 1 year', ko: '한글스쿨 Pro 1년' } },
};

/** Without Pro a teacher keeps one class when the PRO_ENFORCE switch is on (it is off by default). */
export const FREE_CLASS_LIMIT = 1;
const DAY_MS = 86400000;

export const TOSS_API = 'https://api.tosspayments.com';
/** Sandbox only. There is deliberately no switch to the live PayPal API in this code. */
export const PAYPAL_API = 'https://api-m.sandbox.paypal.com';

export interface Price { amount: number | string; currency: 'KRW' | 'USD' }
export function priceFor(planId: unknown, provider: unknown): Price | null {
  if (typeof planId !== 'string' || !Object.prototype.hasOwnProperty.call(PLANS, planId)) return null;
  const p = PLANS[planId];
  if (provider === 'toss') return { amount: p.krw, currency: 'KRW' };
  if (provider === 'paypal') return { amount: p.usd, currency: 'USD' };
  return null;
}

/** Toss test secret keys start with test_sk_ (payment window) or test_gsk_ (widget). Anything else is refused. */
export const isTossTestSecret = (k: unknown): k is string => typeof k === 'string' && /^test_g?sk_[A-Za-z0-9]+$/.test(k);

/** Order ids: Toss allows 6-64 chars of [A-Za-z0-9_-=]. Random, so they cannot be guessed. */
export const newOrderId = () => `hs_${randomBytes(15).toString('hex')}`;
export const isOrderId = (s: unknown): s is string => typeof s === 'string' && /^hs_[0-9a-f]{30}$/.test(s);

/**
 * Pages may only send buyers back to our own sites (no open redirect). The list comes from the APP_ORIGINS
 * setting; the URL keeps only origin + path.
 */
export function safeReturnUrl(url: unknown, allowedOrigins: string[]): string | null {
  if (typeof url !== 'string') return null;
  let u: URL;
  try { u = new URL(url); } catch { return null; }
  if (!allowedOrigins.includes(u.origin)) return null;
  return u.origin + u.pathname;
}
export const parseOrigins = (s: string | undefined) =>
  (s ?? '').split(',').map((x) => x.trim().replace(/\/+$/, '')).filter(Boolean);

/** New Pro end: added to whatever is left, never shortened. */
export function extendUntil(currentUntilMs: number | null | undefined, nowMs: number, days: number) {
  const base = Math.max(nowMs, currentUntilMs ?? 0);
  return base + days * DAY_MS;
}
export const isPro = (untilMs: number | null | undefined, nowMs: number) => !!untilMs && untilMs > nowMs;

export interface Order {
  id: string;
  uid: string;
  planId: string;
  provider: Provider;
  amount: number | string;
  currency: 'KRW' | 'USD';
  days: number;
  status: 'created' | 'paid' | 'failed';
  paypalOrderId?: string;
}

export type Check = { ok: true } | { ok: false; reason: string };

/** Is the Toss confirm answer a finished payment of exactly this order? */
export function checkTossConfirm(order: Order, resp: any): Check {
  if (!resp || typeof resp !== 'object') return { ok: false, reason: 'no response' };
  if (resp.status !== 'DONE') return { ok: false, reason: `status ${resp.status}` };
  if (resp.orderId !== order.id) return { ok: false, reason: 'order id differs' };
  if (resp.totalAmount !== order.amount) return { ok: false, reason: 'amount differs' };
  if ((resp.currency ?? 'KRW') !== order.currency) return { ok: false, reason: 'currency differs' };
  return { ok: true };
}

/** Is the PayPal capture answer a completed capture of exactly this order? */
export function checkPaypalCapture(order: Order, resp: any): Check {
  if (!resp || typeof resp !== 'object') return { ok: false, reason: 'no response' };
  if (resp.status !== 'COMPLETED') return { ok: false, reason: `status ${resp.status}` };
  if (order.paypalOrderId && resp.id !== order.paypalOrderId) return { ok: false, reason: 'paypal order differs' };
  const unit = resp.purchase_units?.[0];
  const cap = unit?.payments?.captures?.[0];
  if (!cap || cap.status !== 'COMPLETED') return { ok: false, reason: 'capture not completed' };
  if ((cap.custom_id ?? unit?.custom_id ?? unit?.reference_id) !== order.id) return { ok: false, reason: 'order id differs' };
  if (cap.amount?.value !== order.amount) return { ok: false, reason: 'amount differs' };
  if (cap.amount?.currency_code !== order.currency) return { ok: false, reason: 'currency differs' };
  return { ok: true };
}

/** What the browser sent back from the Toss success page must match the stored order before we call Toss. */
export function checkTossReturn(order: Order, amount: unknown): Check {
  if (order.provider !== 'toss') return { ok: false, reason: 'not a Toss order' };
  if (Number(amount) !== order.amount) return { ok: false, reason: 'amount differs' };
  return { ok: true };
}

type Fetch = (url: string, init: { method: string; headers: Record<string, string>; body?: string }) =>
  Promise<{ ok: boolean; status: number; json(): Promise<any> }>;

const basic = (user: string, pass: string) => 'Basic ' + Buffer.from(`${user}:${pass}`).toString('base64');

/** Toss: confirm a payment the buyer approved in the payment window. Idempotent per order id. */
export async function tossConfirm(fetchFn: Fetch, secret: string, input: { paymentKey: string; orderId: string; amount: number }) {
  if (!isTossTestSecret(secret)) throw new Error('Toss secret is missing or is not a TEST key (test_sk_ / test_gsk_).');
  const r = await fetchFn(`${TOSS_API}/v1/payments/confirm`, {
    method: 'POST',
    headers: { Authorization: basic(secret, ''), 'Content-Type': 'application/json', 'Idempotency-Key': input.orderId },
    body: JSON.stringify(input),
  });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Toss confirm failed (${r.status}${body?.code ? ` ${body.code}` : ''})`);
  return body;
}

async function paypalToken(fetchFn: Fetch, clientId: string, secret: string) {
  if (!clientId || !secret) throw new Error('PayPal sandbox client id / secret are not set.');
  const r = await fetchFn(`${PAYPAL_API}/v1/oauth2/token`, {
    method: 'POST',
    headers: { Authorization: basic(clientId, secret), 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  });
  const body = await r.json().catch(() => ({}));
  if (!r.ok || !body.access_token) throw new Error(`PayPal sign-in failed (${r.status})`);
  return body.access_token as string;
}

/** PayPal sandbox: create an order for our order and return the page where the buyer approves it. */
export async function paypalCreate(fetchFn: Fetch, creds: { clientId: string; secret: string },
  order: Order, name: string, returnUrl: string, cancelUrl: string) {
  const token = await paypalToken(fetchFn, creds.clientId, creds.secret);
  const r = await fetchFn(`${PAYPAL_API}/v2/checkout/orders`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'PayPal-Request-Id': `create-${order.id}` },
    body: JSON.stringify({
      intent: 'CAPTURE',
      purchase_units: [{ reference_id: order.id, custom_id: order.id, description: name, amount: { currency_code: order.currency, value: order.amount } }],
      payment_source: { paypal: { experience_context: { return_url: returnUrl, cancel_url: cancelUrl, user_action: 'PAY_NOW', shipping_preference: 'NO_SHIPPING' } } },
    }),
  });
  const body = await r.json().catch(() => ({}));
  if (!r.ok || !body.id) throw new Error(`PayPal order failed (${r.status})`);
  const approve = (body.links ?? []).find((l: any) => l.rel === 'payer-action' || l.rel === 'approve')?.href;
  if (!approve) throw new Error('PayPal gave no approval link.');
  return { paypalOrderId: body.id as string, approveUrl: approve as string };
}

/** PayPal sandbox: capture the approved order. Idempotent per order id. */
export async function paypalCapture(fetchFn: Fetch, creds: { clientId: string; secret: string }, order: Order) {
  if (!order.paypalOrderId) throw new Error('Order has no PayPal order.');
  const token = await paypalToken(fetchFn, creds.clientId, creds.secret);
  const r = await fetchFn(`${PAYPAL_API}/v2/checkout/orders/${encodeURIComponent(order.paypalOrderId)}/capture`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'PayPal-Request-Id': `capture-${order.id}` },
    body: '{}',
  });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`PayPal capture failed (${r.status})`);
  return body;
}
