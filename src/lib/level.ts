/** Typing level / XP rules. Pure functions so they can be tested. */
export const MAX_LEVEL = 10;
/** Cumulative XP needed to reach level n (index n-1). */
export const LEVEL_XP = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200];
export const LEVEL_TITLES: { en: string; ko: string }[] = [
  { en: 'Seed', ko: '씨앗' },
  { en: 'Sprout', ko: '새싹' },
  { en: 'Typist', ko: '타자 입문' },
  { en: 'Steady', ko: '꾸준이' },
  { en: 'Quick Fingers', ko: '빠른 손' },
  { en: 'Rhythm', ko: '리듬' },
  { en: 'Fluent', ko: '유창' },
  { en: 'Sharp', ko: '정확' },
  { en: 'Star', ko: '스타' },
  { en: 'STARROAD', ko: '스타로드' },
];

/** Accuracy multiplier; below 60% earns nothing so spamming cannot farm XP. */
export function accuracyMultiplier(acc: number) {
  return acc >= 95 ? 1.5 : acc >= 85 ? 1.2 : acc >= 60 ? 1 : 0;
}

/** XP = correct jamo x accuracy multiplier + combo bonus (capped at 50). */
export function xpFor(jamo: number, accuracy: number, maxCombo: number) {
  const m = accuracyMultiplier(accuracy);
  if (m === 0 || jamo <= 0) return 0;
  return Math.round(jamo * m) + Math.min(Math.max(maxCombo, 0), 50);
}

export function levelInfo(xp: number) {
  let level = 1;
  for (let i = 0; i < LEVEL_XP.length; i++) if (xp >= LEVEL_XP[i]) level = i + 1;
  const base = LEVEL_XP[level - 1];
  const next = level >= MAX_LEVEL ? null : LEVEL_XP[level];
  const pct = next === null ? 100 : Math.floor(((xp - base) / (next - base)) * 100);
  return { level, xp, base, next, pct, toNext: next === null ? 0 : next - xp };
}

const DAY = 86400000;
/** Local calendar day key, YYYY-MM-DD. */
export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Consecutive-day streak after practising on `today`. */
export function nextStreak(prev: { last: string; count: number }, today: string) {
  if (prev.last === today) return prev;
  const y = new Date(today + 'T12:00:00');
  const gap = prev.last ? Math.round((y.getTime() - new Date(prev.last + 'T12:00:00').getTime()) / DAY) : Infinity;
  return { last: today, count: gap === 1 ? prev.count + 1 : 1 };
}
