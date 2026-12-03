import { useSyncExternalStore } from 'react';

export type Consent = 'granted' | 'denied';

const K = 'hs.analytics.v1';
const configured = import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined;
export const analyticsId = configured && /^G-[A-Z0-9]+$/.test(configured) ? configured : null;

function stored(): Consent | null {
  try {
    const v = localStorage.getItem(K);
    return v === 'granted' || v === 'denied' ? v : null;
  } catch {
    return null;
  }
}

let consent = stored();
let loaded = false;
const listeners = new Set<() => void>();

function clearCookies() {
  const names = document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => n === '_ga' || n.startsWith('_ga_'));
  const parts = window.location.hostname.split('.');
  const domains = ['', ...parts.map((_, i) => parts.slice(i).join('.'))];
  for (const n of names) for (const d of domains) document.cookie = `${n}=; Max-Age=0; path=/${d ? `; domain=${d}` : ''}`;
}

export function applyConsent() {
  if (!analyticsId) return;
  const w = window as unknown as Record<string, unknown> & { dataLayer?: unknown[] };
  w[`ga-disable-${analyticsId}`] = consent !== 'granted';
  if (consent === 'denied') clearCookies();
  if (consent !== 'granted' || loaded) return;
  loaded = true;
  const layer = (w.dataLayer ??= []);
  function gtag(..._args: unknown[]) {
    layer.push(arguments);
  }
  gtag('js', new Date());
  gtag('config', analyticsId, { allow_google_signals: false, allow_ad_personalization_signals: false });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${analyticsId}`;
  document.head.appendChild(s);
}

export function setConsent(next: Consent) {
  consent = next;
  try {
    localStorage.setItem(K, next);
  } catch {}
  applyConsent();
  listeners.forEach((f) => f());
}

export function useConsent(): Consent | null {
  return useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    () => consent
  );
}
