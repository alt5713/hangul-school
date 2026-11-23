/**
 * Small learner preferences (hs.prefs.v1, this browser only), added for the MindLens report (2026-11-23):
 *   meaning  - show the English meaning under each practice item (IX-2 / VII-2). Default on.
 *   kbTouch  - on phones/tablets, also show the picture keyboard under the practice box (IX-6). Default off:
 *              the phone's own keyboard is already on screen, two keyboards were confusing.
 *   start    - where the learner chose to start (IX-7): key positions, words, short sentences or long texts.
 */
import { useEffect, useState } from 'react';

export type StartLevel = 'keys' | 'words' | 'short' | 'long';
export interface Prefs {
  meaning: boolean;
  kbTouch: boolean;
  start: StartLevel | null;
}

const K = 'hs.prefs.v1';
const DEFAULTS: Prefs = { meaning: true, kbTouch: false, start: null };
const STARTS: StartLevel[] = ['keys', 'words', 'short', 'long'];

export function loadPrefs(): Prefs {
  try {
    const r = JSON.parse(localStorage.getItem(K) ?? '{}') as Partial<Prefs>;
    return {
      meaning: typeof r.meaning === 'boolean' ? r.meaning : DEFAULTS.meaning,
      kbTouch: typeof r.kbTouch === 'boolean' ? r.kbTouch : DEFAULTS.kbTouch,
      start: r.start && STARTS.includes(r.start) ? r.start : null,
    };
  } catch {
    return { ...DEFAULTS };
  }
}

export function savePrefs(patch: Partial<Prefs>): Prefs {
  const next = { ...loadPrefs(), ...patch };
  try {
    localStorage.setItem(K, JSON.stringify(next));
  } catch {
    /* private mode: keep for this page only */
  }
  return next;
}

/** First practice page for each start choice. */
export const START_HREF: Record<StartLevel, string> = {
  keys: '#/drill',
  words: '#/words/w1',
  short: '#/short/s1',
  long: '#/long/l1',
};

const TOUCH_QUERY = '(hover: none) and (pointer: coarse)';

/** True on phones/tablets without a mouse (the device shows its own keyboard when the input is focused). */
export function isTouchOnly(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(TOUCH_QUERY).matches;
}

export function useTouchOnly(): boolean {
  const [touch, setTouch] = useState(isTouchOnly);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia(TOUCH_QUERY);
    const f = () => setTouch(mq.matches);
    mq.addEventListener?.('change', f);
    return () => mq.removeEventListener?.('change', f);
  }, []);
  return touch;
}
