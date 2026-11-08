/**
 * Pure rules for the class backend. No Firebase imports, so vitest can test it directly (tests/classLogic.test.ts).
 * The XP/level rules mirror src/lib/level.ts; a test keeps the two in sync.
 */
export const LEVEL_XP = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200];
export const MAX_SPEED = 150; // net WPM-style (jamo/5 per minute); above this a round is rejected as implausible
export const MIN_SECONDS = 3;
export const MAX_SECONDS = 3600;
export const MIN_SUBMIT_GAP_MS = 3000;
export const MAX_CLASS_SIZE = 200;
export const MAX_CLASSES_PER_TEACHER = 20;
export const MAX_CLASSES_PER_STUDENT = 5;
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I

export function accuracyMultiplier(acc: number) {
  return acc >= 95 ? 1.5 : acc >= 85 ? 1.2 : acc >= 60 ? 1 : 0;
}
export function xpFor(jamo: number, accuracy: number, maxCombo: number) {
  const m = accuracyMultiplier(accuracy);
  if (m === 0 || jamo <= 0) return 0;
  return Math.round(jamo * m) + Math.min(Math.max(maxCombo, 0), 50);
}
export function levelOf(xp: number) {
  let level = 1;
  for (let i = 0; i < LEVEL_XP.length; i++) if (xp >= LEVEL_XP[i]) level = i + 1;
  return level;
}

/** ISO-8601 week key in UTC, e.g. 2026-W45. Weekly ranking resets when this changes. */
export function weekKey(d: Date) {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear();
  const week = Math.ceil(((t.getTime() - Date.UTC(y, 0, 1)) / 86400000 + 1) / 7);
  return `${y}-W${String(week).padStart(2, '0')}`;
}

export function generateCode(rand: () => number = Math.random, len = 6) {
  let s = '';
  for (let i = 0; i < len; i++) s += CODE_ALPHABET[Math.floor(rand() * CODE_ALPHABET.length)];
  return s;
}
export function normalizeCode(raw: unknown) {
  return typeof raw === 'string' ? raw.toUpperCase().replace(/[^A-Z0-9]/g, '') : '';
}

export function cleanName(raw: unknown, max = 20) {
  if (typeof raw !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  return raw.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
}

export interface RoundInput {
  lessonId: string;
  accuracy: number;
  jamo: number;
  maxCombo: number;
  seconds: number;
}
export type RoundCheck = { ok: true; round: RoundInput & { speed: number } } | { ok: false; reason: string };

/** Validate a client-reported round. Speed is recomputed here from jamo and seconds; the client's speed is ignored. */
export function validateRound(x: any): RoundCheck {
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : NaN);
  const lessonId = typeof x?.lessonId === 'string' ? x.lessonId.slice(0, 40) : '';
  const accuracy = num(x?.accuracy);
  const jamo = num(x?.jamo);
  const maxCombo = num(x?.maxCombo);
  const seconds = num(x?.seconds);
  if (!lessonId) return { ok: false, reason: 'lessonId' };
  if (!(accuracy >= 0 && accuracy <= 100)) return { ok: false, reason: 'accuracy' };
  if (!Number.isInteger(jamo) || jamo < 1 || jamo > 3000) return { ok: false, reason: 'jamo' };
  if (!Number.isInteger(maxCombo) || maxCombo < 0 || maxCombo > jamo) return { ok: false, reason: 'maxCombo' };
  if (!(seconds >= MIN_SECONDS && seconds <= MAX_SECONDS)) return { ok: false, reason: 'seconds' };
  const speed = Math.round(((jamo * 12) / seconds) * 10) / 10;
  if (speed > MAX_SPEED) return { ok: false, reason: 'speed' };
  return { ok: true, round: { lessonId, accuracy, jamo, maxCombo, seconds, speed } };
}

export interface MemberStats {
  xp: number;
  level: number;
  bestSpeed: number;
  avgAccuracy: number;
  rounds: number;
  weeklyXp: number;
  weekKey: string;
}
export const emptyStats = (now: Date): MemberStats => ({
  xp: 0, level: 1, bestSpeed: 0, avgAccuracy: 0, rounds: 0, weeklyXp: 0, weekKey: weekKey(now),
});

/** Fold one validated round into a member's stats. */
export function applyRound(prev: MemberStats, r: RoundInput & { speed: number }, now: Date) {
  const wk = weekKey(now);
  const gained = xpFor(r.jamo, r.accuracy, r.maxCombo);
  const weeklyBase = prev.weekKey === wk ? prev.weeklyXp : 0;
  const xp = prev.xp + gained;
  const rounds = prev.rounds + 1;
  const next: MemberStats = {
    xp,
    level: levelOf(xp),
    bestSpeed: r.accuracy >= 85 ? Math.max(prev.bestSpeed, r.speed) : prev.bestSpeed,
    avgAccuracy: Math.round(((prev.avgAccuracy * prev.rounds + r.accuracy) / rounds) * 10) / 10,
    rounds,
    weeklyXp: weeklyBase + gained,
    weekKey: wk,
  };
  return { next, gained, leveledUp: next.level > prev.level };
}
