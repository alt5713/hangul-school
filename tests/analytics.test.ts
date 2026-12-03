import { beforeEach, describe, expect, it, vi } from 'vitest';

const K = 'hs.analytics.v1';
let store: Record<string, string>;
let scripts: { src?: string }[];
let cookieWrites: string[];

function setup(id: string | undefined, saved?: string, cookie = '') {
  vi.resetModules();
  vi.unstubAllEnvs();
  if (id !== undefined) vi.stubEnv('VITE_GA_MEASUREMENT_ID', id);
  store = saved ? { [K]: saved } : {};
  scripts = [];
  cookieWrites = [];
  const g = globalThis as any;
  g.localStorage = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } };
  g.window = { location: { hostname: 'starroad-hangul-school.web.app' } };
  g.document = {
    createElement: () => ({}),
    head: { appendChild: (s: { src?: string }) => scripts.push(s) },
    get cookie() { return cookie; },
    set cookie(v: string) { cookieWrites.push(v); },
  };
  return import('../src/lib/analytics');
}

describe('analytics consent', () => {
  beforeEach(() => vi.unstubAllEnvs());

  it('does nothing without a measurement id', async () => {
    const a = await setup(undefined, 'granted');
    a.applyConsent();
    expect(a.analyticsId).toBeNull();
    expect(scripts).toEqual([]);
  });

  it('rejects a malformed measurement id', async () => {
    const a = await setup('G-ABC"><script>', 'granted');
    a.applyConsent();
    expect(a.analyticsId).toBeNull();
    expect(scripts).toEqual([]);
  });

  it('loads nothing before the visitor chooses', async () => {
    const a = await setup('G-TEST123');
    a.applyConsent();
    expect(scripts).toEqual([]);
    expect((globalThis as any).window['ga-disable-G-TEST123']).toBe(true);
  });

  it('loads gtag once after Allow and remembers the choice', async () => {
    const a = await setup('G-TEST123');
    a.applyConsent();
    a.setConsent('granted');
    a.setConsent('granted');
    expect(scripts.map((s) => s.src)).toEqual(['https://www.googletagmanager.com/gtag/js?id=G-TEST123']);
    expect(store[K]).toBe('granted');
    const w = (globalThis as any).window;
    expect(w['ga-disable-G-TEST123']).toBe(false);
    expect(Array.from(w.dataLayer[1])).toEqual(['config', 'G-TEST123', { allow_google_signals: false, allow_ad_personalization_signals: false }]);
  });

  it('loads on a return visit that already allowed', async () => {
    const a = await setup('G-TEST123', 'granted');
    a.applyConsent();
    expect(scripts).toHaveLength(1);
  });

  it('loads nothing after No thanks', async () => {
    const a = await setup('G-TEST123');
    a.setConsent('denied');
    expect(scripts).toEqual([]);
    expect(store[K]).toBe('denied');
  });

  it('turning off disables GA and deletes its cookies', async () => {
    const a = await setup('G-TEST123', 'granted', '_ga=GA1.1.1; hs=1; _ga_TEST123=GS1.1');
    a.applyConsent();
    a.setConsent('denied');
    expect((globalThis as any).window['ga-disable-G-TEST123']).toBe(true);
    expect(cookieWrites).toContain('_ga=; Max-Age=0; path=/; domain=starroad-hangul-school.web.app');
    expect(cookieWrites).toContain('_ga_TEST123=; Max-Age=0; path=/');
    expect(cookieWrites.some((c) => c.startsWith('hs='))).toBe(false);
  });
});
