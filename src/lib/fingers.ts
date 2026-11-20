/**
 * Which hand and finger presses each 2-set (두벌식) key. The one source for keyboard colours, the "next key" finger
 * hint, the hand diagram, per-finger error stats and the finger ids the class server accepts
 * (functions/src/logic.ts FINGER_IDS, kept equal by tests/fingers.test.ts).
 */
import type { Bi } from '../data/types';
import { disassemble, keyForJamo } from './jamo';

export const FINGER_IDS = ['L5', 'L4', 'L3', 'L2', 'R2', 'R3', 'R4', 'R5', 'TH'] as const;
export type FingerId = (typeof FINGER_IDS)[number];

export const FINGERS: Record<FingerId, { hand: 'left' | 'right' | 'both'; name: Bi; short: Bi }> = {
  L5: { hand: 'left', name: { en: 'Left pinky', ko: '왼손 새끼손가락' }, short: { en: 'pinky', ko: '새끼' } },
  L4: { hand: 'left', name: { en: 'Left ring finger', ko: '왼손 약지' }, short: { en: 'ring', ko: '약지' } },
  L3: { hand: 'left', name: { en: 'Left middle finger', ko: '왼손 중지' }, short: { en: 'middle', ko: '중지' } },
  L2: { hand: 'left', name: { en: 'Left index finger', ko: '왼손 검지' }, short: { en: 'index', ko: '검지' } },
  R2: { hand: 'right', name: { en: 'Right index finger', ko: '오른손 검지' }, short: { en: 'index', ko: '검지' } },
  R3: { hand: 'right', name: { en: 'Right middle finger', ko: '오른손 중지' }, short: { en: 'middle', ko: '중지' } },
  R4: { hand: 'right', name: { en: 'Right ring finger', ko: '오른손 약지' }, short: { en: 'ring', ko: '약지' } },
  R5: { hand: 'right', name: { en: 'Right pinky', ko: '오른손 새끼손가락' }, short: { en: 'pinky', ko: '새끼' } },
  TH: { hand: 'both', name: { en: 'Thumb', ko: '엄지' }, short: { en: 'thumb', ko: '엄지' } },
};

/** Latin key -> finger. Each finger keeps its own column; the index fingers also take the middle columns (T G B / Y H N). */
export const KEY_FINGER: Record<string, FingerId> = {
  q: 'L5', a: 'L5', z: 'L5',
  w: 'L4', s: 'L4', x: 'L4',
  e: 'L3', d: 'L3', c: 'L3',
  r: 'L2', f: 'L2', v: 'L2', t: 'L2', g: 'L2', b: 'L2',
  y: 'R2', h: 'R2', n: 'R2', u: 'R2', j: 'R2', m: 'R2',
  i: 'R3', k: 'R3',
  o: 'R4', l: 'R4',
  p: 'R5',
};

/** Home-row resting keys (F and J have the bumps). */
export const HOME_KEYS = ['a', 's', 'd', 'f', 'j', 'k', 'l'];

export interface KeyHint {
  key: string;
  finger: FingerId;
  /** Shift is pressed with the other hand's pinky. */
  shift: 'left' | 'right' | null;
}

/** How to type one jamo (or ' '). null for anything that is not a single 2-set key. */
export function hintFor(jamo: string | null | undefined): KeyHint | null {
  if (jamo === ' ') return { key: ' ', finger: 'TH', shift: null };
  const k = jamo ? keyForJamo(jamo) : null;
  if (!k) return null;
  const finger = KEY_FINGER[k.key];
  return { key: k.key, finger, shift: k.shift ? (FINGERS[finger].hand === 'left' ? 'right' : 'left') : null };
}

export const fingerOf = (jamo: string): FingerId | null => hintFor(jamo)?.finger ?? null;

/** Per-finger counts of target jamo in a text (spaces count for the thumb). */
export function fingerCounts(text: string): Partial<Record<FingerId, number>> {
  const out: Partial<Record<FingerId, number>> = {};
  for (const j of disassemble(text)) {
    const f = fingerOf(j);
    if (f) out[f] = (out[f] ?? 0) + 1;
  }
  return out;
}

/** Sum per-jamo ok/miss counts into per-finger totals. */
export function byFinger(perJamo: Record<string, { ok: number; miss: number }>) {
  const out = Object.fromEntries(FINGER_IDS.map((f) => [f, { ok: 0, miss: 0 }])) as Record<FingerId, { ok: number; miss: number }>;
  for (const [j, m] of Object.entries(perJamo)) {
    const f = fingerOf(j);
    if (!f) continue;
    out[f].ok += m.ok;
    out[f].miss += m.miss;
  }
  return out;
}
