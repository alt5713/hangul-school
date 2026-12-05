/**
 * Pro passes as shown on the page (REQ-022). Display only: the server's functions/src/billing.ts PLANS decides the
 * price, and tests/billing.test.ts keeps these numbers equal to it. PROPOSED prices, not decided by the owner yet.
 */
export interface PlanView { id: 'pro-30d' | 'pro-365d'; days: number; krw: number; usd: string; name: { en: string; ko: string } }
export const PLAN_LIST: PlanView[] = [
  { id: 'pro-30d', days: 30, krw: 9900, usd: '7.00', name: { en: 'Pro, 30 days', ko: 'Pro 30일' } },
  { id: 'pro-365d', days: 365, krw: 99000, usd: '70.00', name: { en: 'Pro, 1 year', ko: 'Pro 1년' } },
];
