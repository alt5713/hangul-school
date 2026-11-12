// Trial (interview) unlock. A shared, non-secret trial code in the link opens every unit for this browser.
// Separate from the teacher's `unlockAll` setting (hs.settings.v1): ending a trial never touches it.
// Codes come from VITE_TRIAL_CODES (comma separated). Empty/missing => never unlocks.
import { reportStorage } from './health';

const KT = 'hs.trial.v1';
export const TRIAL_EVENT = 'hs-trial-change';
/** 2026-12-31 23:59:59 Asia/Seoul (UTC+9, no DST), compared as an absolute instant, not local time. */
export const TRIAL_EXPIRES_AT = Date.parse('2026-12-31T23:59:59+09:00');

export type TrialNotice = 'invalid' | 'expired' | null;
let notice: TrialNotice = null;
export const getTrialNotice = () => notice;
export function clearTrialNotice() {
  notice = null;
  emit();
}

function emit() {
  try {
    window.dispatchEvent(new Event(TRIAL_EVENT));
  } catch {
    /* no window (tests) */
  }
}

export function configuredCodes(raw: string | undefined = import.meta.env?.VITE_TRIAL_CODES): string[] {
  return (raw ?? '').split(',').map((c) => c.trim().toLowerCase()).filter(Boolean);
}

export const isTrialExpired = (now: number = Date.now()) => now > TRIAL_EXPIRES_AT;

export function isValidTrialCode(code: string | null | undefined, codes: string[] = configuredCodes()) {
  const c = (code ?? '').trim().toLowerCase();
  return !!c && codes.includes(c);
}

function setFlag(on: boolean) {
  try {
    if (on) localStorage.setItem(KT, JSON.stringify({ on: true }));
    else localStorage.removeItem(KT);
    reportStorage(true);
  } catch {
    reportStorage(false);
  }
}

/** True while a stored trial flag exists and has not expired. An expired flag is switched off here. */
export function isTrialActive(now: number = Date.now()): boolean {
  let on = false;
  try {
    on = JSON.parse(localStorage.getItem(KT) ?? 'null')?.on === true;
  } catch {
    on = false;
  }
  if (!on) return false;
  if (isTrialExpired(now)) {
    setFlag(false);
    return false;
  }
  return true;
}

/** Try to start a trial. Returns 'ok' | 'invalid' | 'expired'. Progress is never touched. */
export function startTrial(code: string | null | undefined, codes: string[] = configuredCodes(), now: number = Date.now()) {
  if (!isValidTrialCode(code, codes)) return 'invalid' as const;
  if (isTrialExpired(now)) return 'expired' as const;
  setFlag(true);
  return 'ok' as const;
}

export function endTrial() {
  setFlag(false);
  emit();
}

/** Pull `trial=` out of the search string and/or the hash query. Returns the code and the cleaned URL parts. */
export function extractTrialParam(search: string, hash: string) {
  let code: string | null = null;
  const take = (qs: string) => {
    const p = new URLSearchParams(qs);
    const v = p.get('trial');
    if (v !== null) {
      code ??= v;
      p.delete('trial');
    }
    return p.toString();
  };
  const s = take(search.replace(/^\?/, ''));
  const body = hash.replace(/^#/, '');
  const [routePart, ...anchor] = body.split('#');
  const qi = routePart.indexOf('?');
  const path = qi >= 0 ? routePart.slice(0, qi) : routePart;
  const hq = qi >= 0 ? take(routePart.slice(qi + 1)) : '';
  const cleanHash = (path || hq || anchor.length ? '#' + path + (hq ? '?' + hq : '') + anchor.map((a) => '#' + a).join('') : '');
  return { code, search: s ? '?' + s : '', hash: cleanHash };
}

/** Run once at startup: apply the link's trial code (if any) and tidy the address bar. */
export function applyTrialFromUrl() {
  try {
    const { code, search, hash } = extractTrialParam(window.location.search, window.location.hash);
    if (code === null) return;
    const r = startTrial(code);
    notice = r === 'ok' ? null : r;
    history.replaceState(null, '', window.location.pathname + search + hash);
  } catch {
    /* ignore */
  }
}
