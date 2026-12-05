import { describe, expect, it } from 'vitest';
import * as b from '../functions/src/billing';
import { PLAN_LIST } from '../src/data/plans';

const tossOrder = (o: Partial<b.Order> = {}): b.Order => ({
  id: 'hs_' + 'a'.repeat(30), uid: 'u1', planId: 'pro-30d', provider: 'toss', amount: 9900, currency: 'KRW', days: 30, status: 'created', ...o,
});
const paypalOrder = (o: Partial<b.Order> = {}): b.Order => ({
  ...tossOrder(), provider: 'paypal', amount: '7.00', currency: 'USD', paypalOrderId: 'PP123', ...o,
});
const tossDone = (o: any = {}) => ({ status: 'DONE', orderId: tossOrder().id, totalAmount: 9900, currency: 'KRW', ...o });
const ppDone = (cap: any = {}, top: any = {}) => ({
  id: 'PP123', status: 'COMPLETED', ...top,
  purchase_units: [{ reference_id: tossOrder().id, payments: { captures: [{ id: 'C1', status: 'COMPLETED', custom_id: tossOrder().id, amount: { currency_code: 'USD', value: '7.00' }, ...cap }] } }],
});

describe('plans and prices: the server decides', () => {
  it('page prices equal server prices', () => {
    expect(PLAN_LIST.map((p) => p.id).sort()).toEqual(Object.keys(b.PLANS).sort());
    for (const p of PLAN_LIST) {
      expect(p.krw).toBe(b.PLANS[p.id].krw);
      expect(p.usd).toBe(b.PLANS[p.id].usd);
      expect(p.days).toBe(b.PLANS[p.id].days);
    }
  });
  it('price comes from the plan id and provider only', () => {
    expect(b.priceFor('pro-30d', 'toss')).toEqual({ amount: 9900, currency: 'KRW' });
    expect(b.priceFor('pro-365d', 'paypal')).toEqual({ amount: '70.00', currency: 'USD' });
    for (const bad of [['nope', 'toss'], ['pro-30d', 'stripe'], ['__proto__', 'toss'], ['toString', 'toss'], [7, 'toss'], [undefined, undefined]]) {
      expect(b.priceFor(bad[0], bad[1])).toBeNull();
    }
  });
});

describe('test mode only', () => {
  it('accepts Toss test secrets and refuses live or empty ones', () => {
    expect(b.isTossTestSecret('test_sk_abc123')).toBe(true);
    expect(b.isTossTestSecret('test_gsk_abc123')).toBe(true);
    for (const k of ['live_sk_abc', 'live_gsk_abc', 'sk_abc', '', undefined, 'test_sk_']) expect(b.isTossTestSecret(k)).toBe(false);
  });
  it('tossConfirm refuses a live key before any network call', async () => {
    let called = false;
    const f = async () => { called = true; return { ok: true, status: 200, json: async () => ({}) }; };
    await expect(b.tossConfirm(f, 'live_sk_x', { paymentKey: 'k', orderId: 'o', amount: 1 })).rejects.toThrow(/TEST key/);
    expect(called).toBe(false);
  });
  it('PayPal calls go to the sandbox host only', async () => {
    const urls: string[] = [];
    const f = async (url: string) => { urls.push(url); return { ok: true, status: 200, json: async () => (url.endsWith('/token') ? { access_token: 't' } : ppDone()) }; };
    await b.paypalCapture(f, { clientId: 'c', secret: 's' }, paypalOrder());
    expect(urls.length).toBe(2);
    for (const u of urls) expect(u.startsWith('https://api-m.sandbox.paypal.com/')).toBe(true);
  });
});

describe('a payment counts only when the provider agrees with the order', () => {
  it('Toss: DONE with the same order, amount and currency', () => {
    expect(b.checkTossConfirm(tossOrder(), tossDone()).ok).toBe(true);
    for (const r of [tossDone({ status: 'WAITING_FOR_DEPOSIT' }), tossDone({ totalAmount: 100 }), tossDone({ orderId: 'other' }), tossDone({ currency: 'USD' }), null]) {
      expect(b.checkTossConfirm(tossOrder(), r).ok).toBe(false);
    }
  });
  it('Toss: a changed amount on the return page is refused before calling Toss', () => {
    expect(b.checkTossReturn(tossOrder(), '9900').ok).toBe(true);
    expect(b.checkTossReturn(tossOrder(), 100).ok).toBe(false);
    expect(b.checkTossReturn(paypalOrder(), '7.00').ok).toBe(false);
  });
  it('PayPal: COMPLETED capture of this order with the same amount', () => {
    expect(b.checkPaypalCapture(paypalOrder(), ppDone()).ok).toBe(true);
    for (const r of [ppDone({}, { status: 'APPROVED' }), ppDone({ status: 'PENDING' }), ppDone({ amount: { currency_code: 'USD', value: '0.01' } }),
      ppDone({ amount: { currency_code: 'EUR', value: '7.00' } }), ppDone({ custom_id: 'other' }), ppDone({}, { id: 'PP999' }), {}]) {
      expect(b.checkPaypalCapture(paypalOrder(), r).ok).toBe(false);
    }
  });
  it('Toss confirm sends Basic auth and the order id as idempotency key', async () => {
    let seen: any;
    const f = async (url: string, init: any) => { seen = { url, init }; return { ok: true, status: 200, json: async () => tossDone() }; };
    await b.tossConfirm(f, 'test_sk_abc', { paymentKey: 'pk', orderId: tossOrder().id, amount: 9900 });
    expect(seen.url).toBe('https://api.tosspayments.com/v1/payments/confirm');
    expect(seen.init.headers.Authorization).toBe('Basic ' + Buffer.from('test_sk_abc:').toString('base64'));
    expect(seen.init.headers['Idempotency-Key']).toBe(tossOrder().id);
    expect(JSON.parse(seen.init.body)).toEqual({ paymentKey: 'pk', orderId: tossOrder().id, amount: 9900 });
  });
  it('a provider error surfaces as an error (no grant)', async () => {
    const f = async () => ({ ok: false, status: 400, json: async () => ({ code: 'REJECT_CARD_PAYMENT' }) });
    await expect(b.tossConfirm(f, 'test_sk_abc', { paymentKey: 'pk', orderId: 'o', amount: 1 })).rejects.toThrow(/REJECT_CARD_PAYMENT/);
  });
});

describe('orders, return addresses and Pro time', () => {
  it('order ids are random and in the Toss format', () => {
    const a = b.newOrderId(), c = b.newOrderId();
    expect(a).not.toBe(c);
    expect(b.isOrderId(a)).toBe(true);
    expect(/^[A-Za-z0-9_\-=]{6,64}$/.test(a)).toBe(true);
    for (const bad of ['', 'hs_123', '../x', 7, null]) expect(b.isOrderId(bad)).toBe(false);
  });
  it('buyers are sent back only to our own sites', () => {
    const allow = b.parseOrigins('https://starroad-hangul-school.web.app, http://localhost:5173/');
    expect(b.safeReturnUrl('https://starroad-hangul-school.web.app/?x=1#/pro', allow)).toBe('https://starroad-hangul-school.web.app/');
    expect(b.safeReturnUrl('http://localhost:5173/', allow)).toBe('http://localhost:5173/');
    for (const bad of ['https://evil.example/', 'https://starroad-hangul-school.web.app.evil.example/', 'javascript:alert(1)', '', 5]) {
      expect(b.safeReturnUrl(bad, allow)).toBeNull();
    }
  });
  it('a pass adds to the time left and never shortens it', () => {
    const now = Date.UTC(2026, 11, 5);
    const day = 86400000;
    expect(b.extendUntil(null, now, 30)).toBe(now + 30 * day);
    expect(b.extendUntil(now - 5 * day, now, 30)).toBe(now + 30 * day); // expired: from now
    expect(b.extendUntil(now + 10 * day, now, 30)).toBe(now + 40 * day); // still active: added on top
    expect(b.isPro(now + 1, now)).toBe(true);
    expect(b.isPro(now, now)).toBe(false);
    expect(b.isPro(null, now)).toBe(false);
  });
});
