/** Pure logic for Word Balloons and Key Sprint so it can be tested without a browser. `y` is the distance travelled
 *  from the start edge (balloons rise from the bottom). */
import type { Item } from '../data/types';

export const ROUND_WORDS = 15;
export const GAUGE = 5;
export const FIELD_H = 340;
export const LANES = [3, 21, 39, 57, 75]; // left offset in %

export interface Drop {
  id: number;
  text: string;
  en?: string;
  lane: number;
  y: number;
}

/** px per second: gentle start, speeds up as the learner clears words. */
export const speedFor = (cleared: number) => 24 + Math.min(cleared, 20) * 1.5;
/** ms between spawns. */
export const intervalFor = (spawned: number) => Math.max(1600, 2800 - spawned * 70);

export function stepDrops(drops: Drop[], dtMs: number, pxPerSec: number) {
  const dy = (pxPerSec * dtMs) / 1000;
  const moved: Drop[] = [];
  const fallen: Drop[] = [];
  for (const d of drops) {
    const nd = { ...d, y: d.y + dy };
    (nd.y >= FIELD_H - 34 ? fallen : moved).push(nd);
  }
  return { drops: moved, fallen };
}

/**
 * Pick a word that is not on screen and not a prefix of (or prefixed by) an on-screen word,
 * so typing one word never completes another by accident.
 */
export function pickWord(pool: Item[], onScreen: string[], rand: () => number = Math.random): Item | null {
  const ok = pool.filter((w) => !onScreen.some((s) => s === w.text || s.startsWith(w.text) || w.text.startsWith(s)));
  if (!ok.length) return null;
  return ok[Math.floor(rand() * ok.length)];
}

/** A lane whose top area is free, or null if every lane was used recently. */
export function pickLane(drops: Drop[], rand: () => number = Math.random): number | null {
  const free = LANES.map((_, i) => i).filter((i) => !drops.some((d) => d.lane === i && d.y < 78));
  return free.length ? free[Math.floor(rand() * free.length)] : null;
}

/** Weighted random choice that avoids repeating the previous item. */
export function pickWeighted(items: string[], weight: (j: string) => number, prev: string | null, rand: () => number = Math.random) {
  const cand = items.length > 1 ? items.filter((j) => j !== prev) : items;
  const w = cand.map((j) => Math.max(0.01, weight(j)));
  let r = rand() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < cand.length; i++) {
    r -= w[i];
    if (r <= 0) return cand[i];
  }
  return cand[cand.length - 1];
}
