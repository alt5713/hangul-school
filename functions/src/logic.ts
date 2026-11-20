import { randomInt } from 'node:crypto';

/**
 * Pure rules for the class backend. No Firebase imports, so vitest can test it directly (tests/classLogic.test.ts).
 * The XP/level rules mirror src/lib/level.ts; a test keeps the two in sync.
 */
export const LEVEL_XP = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200];
export const MAX_SPEED = 150; // net WPM-style (jamo/5 per minute); above this a round is rejected as implausible
/** Same limit in keystrokes (jamo) per minute, the unit the app shows (타/분). */
export const MAX_CPM = MAX_SPEED * 5;
export const MODES = ['drill', 'words', 'short', 'long'] as const;
/** Finger ids of the app's finger map (src/lib/fingers.ts FINGER_IDS; tests keep them equal). */
export const FINGER_IDS = ['L5', 'L4', 'L3', 'L2', 'R2', 'R3', 'R4', 'R5', 'TH'] as const;
/**
 * Key-position stages in order with their pass marks [min accuracy %, min keystrokes/min]
 * (src/data/stages.ts; tests keep them equal). The server re-checks a pass with these.
 */
export const STAGE_PASS: [string, number, number][] = [
  ['h1', 90, 40], ['h2', 90, 40], ['h3', 90, 40], ['h4', 90, 40], ['h5', 90, 40], ['h6', 90, 50],
  ['t1', 90, 50], ['t2', 90, 50], ['t3', 90, 50], ['t4', 90, 50],
  ['b1', 90, 50], ['b2', 90, 50],
  ['s1', 85, 40], ['s2', 85, 40],
  ['a1', 90, 60], ['a2', 90, 60],
];
export const MIN_SECONDS = 3;
export const MAX_SECONDS = 3600;
export const MIN_SUBMIT_GAP_MS = 3000;
export const MAX_CLASS_SIZE = 200;
export const MAX_CLASSES_PER_TEACHER = 20;
export const MAX_CLASSES_PER_STUDENT = 5;
/** Anti-abuse cap on XP one member can earn in a UTC day (about 1-2 hours of steady typing). */
export const DAILY_XP_CAP = 6000;
/** Allowed clock slack when checking that a round's claimed length fits in the time since the last submit. */
export const ROUND_SLACK_MS = 2000;
/** Wrong join codes allowed per user per window before joining is paused. */
export const MAX_JOIN_FAILS = 10;
export const JOIN_FAIL_WINDOW_MS = 60 * 60 * 1000;
const MAX_ROUND_JAMO = 3000;
const LESSON_ID = /^[A-Za-z0-9/_-]{1,40}$/;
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

/** Join code from a cryptographically secure source by default (codes must not be predictable). */
export function generateCode(pick: (n: number) => number = (n) => randomInt(n), len = 6) {
  let s = '';
  for (let i = 0; i < len; i++) s += CODE_ALPHABET[pick(CODE_ALPHABET.length)];
  return s;
}

/** UTC day key, e.g. 2026-11-11. The daily XP cap resets when this changes. */
export const dayKey = (d: Date) => d.toISOString().slice(0, 10);

/**
 * Can this round be accepted now? A round cannot be longer than the time since the previous submit,
 * so a client cannot claim long rounds back to back to farm XP.
 */
export function submitGapOk(nowMs: number, lastSubmitMs: number, seconds: number) {
  const gap = nowMs - (lastSubmitMs || 0);
  return gap >= MIN_SUBMIT_GAP_MS && gap + ROUND_SLACK_MS >= seconds * 1000;
}

/** Rate limit for wrong join codes. Returns the next counter state and whether this attempt is allowed. */
export function joinAttempt(prev: { windowStart?: number; fails?: number } | undefined, nowMs: number) {
  const fresh = !prev?.windowStart || nowMs - prev.windowStart >= JOIN_FAIL_WINDOW_MS;
  const windowStart = fresh ? nowMs : prev!.windowStart!;
  const fails = fresh ? 0 : prev!.fails ?? 0;
  return { allowed: fails < MAX_JOIN_FAILS, windowStart, fails };
}
export function normalizeCode(raw: unknown) {
  return typeof raw === 'string' ? raw.toUpperCase().replace(/[^A-Z0-9]/g, '') : '';
}

export function cleanName(raw: unknown, max = 20) {
  if (typeof raw !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  return raw.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
}

export type FingerCounts = Partial<Record<(typeof FINGER_IDS)[number], number>>;
export interface RoundInput {
  lessonId: string;
  accuracy: number;
  jamo: number;
  maxCombo: number;
  seconds: number;
  /** Optional since 2026-11-20; older clients send none of these. */
  mode?: (typeof MODES)[number];
  stageId?: string;
  fingerKeys?: FingerCounts;
  fingerMiss?: FingerCounts;
}
export interface CheckedRound extends RoundInput {
  speed: number;
  cpm: number;
}
export type RoundCheck = { ok: true; round: CheckedRound } | { ok: false; reason: string };

/** Per-finger counts: known finger ids, whole numbers in 0..max. Missing -> undefined, malformed -> null. */
function fingerCounts(v: unknown, max: number): FingerCounts | undefined | null {
  if (v === undefined) return undefined;
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const out: FingerCounts = {};
  for (const [k, n] of Object.entries(v as Record<string, unknown>)) {
    if (!(FINGER_IDS as readonly string[]).includes(k)) return null;
    if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n > max) return null;
    out[k as keyof FingerCounts] = n;
  }
  return out;
}

/** Validate a client-reported round. Speed is recomputed here from jamo and seconds; the client's speed is ignored. */
export function validateRound(x: any): RoundCheck {
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : NaN);
  const lessonId = typeof x?.lessonId === 'string' && LESSON_ID.test(x.lessonId) ? x.lessonId : '';
  const accuracy = num(x?.accuracy);
  const jamo = num(x?.jamo);
  const maxCombo = num(x?.maxCombo);
  const seconds = num(x?.seconds);
  if (!lessonId) return { ok: false, reason: 'lessonId' };
  if (!(accuracy >= 0 && accuracy <= 100)) return { ok: false, reason: 'accuracy' };
  if (!Number.isInteger(jamo) || jamo < 1 || jamo > MAX_ROUND_JAMO) return { ok: false, reason: 'jamo' };
  if (!Number.isInteger(maxCombo) || maxCombo < 0 || maxCombo > jamo) return { ok: false, reason: 'maxCombo' };
  if (!(seconds >= MIN_SECONDS && seconds <= MAX_SECONDS)) return { ok: false, reason: 'seconds' };
  const speed = Math.round(((jamo * 12) / seconds) * 10) / 10;
  if (speed > MAX_SPEED) return { ok: false, reason: 'speed' };
  const cpm = Math.round(((jamo * 60) / seconds) * 10) / 10;
  const round: CheckedRound = { lessonId, accuracy, jamo, maxCombo, seconds, speed, cpm };
  if (x?.mode !== undefined) {
    if (!(MODES as readonly string[]).includes(x.mode)) return { ok: false, reason: 'mode' };
    round.mode = x.mode;
  }
  if (x?.stageId !== undefined) {
    if (!STAGE_PASS.some(([id]) => id === x.stageId)) return { ok: false, reason: 'stageId' };
    round.stageId = x.stageId;
  }
  const fk = fingerCounts(x?.fingerKeys, 2 * MAX_ROUND_JAMO);
  const fm = fingerCounts(x?.fingerMiss, 2 * MAX_ROUND_JAMO);
  if (fk === null || fm === null) return { ok: false, reason: 'fingers' };
  if (fk && fm && Object.entries(fm).some(([f, n]) => n! > (fk[f as keyof FingerCounts] ?? 0))) return { ok: false, reason: 'fingers' };
  if (fk) round.fingerKeys = fk;
  if (fm) round.fingerMiss = fm;
  return { ok: true, round };
}

/** Did this round pass its key-position stage? Index in STAGE_PASS (0-based) or -1. */
export function passedStage(r: Pick<CheckedRound, 'mode' | 'stageId' | 'accuracy' | 'cpm'>) {
  if (r.mode !== 'drill' || !r.stageId) return -1;
  const i = STAGE_PASS.findIndex(([id]) => id === r.stageId);
  if (i < 0) return -1;
  const [, minAcc, minCpm] = STAGE_PASS[i];
  return r.accuracy >= minAcc && r.cpm >= minCpm ? i : -1;
}

const addCounts = (a: FingerCounts | undefined, b: FingerCounts | undefined): FingerCounts => {
  const out: FingerCounts = { ...(a ?? {}) };
  for (const [k, n] of Object.entries(b ?? {})) out[k as keyof FingerCounts] = (out[k as keyof FingerCounts] ?? 0) + (n ?? 0);
  return out;
};

export interface MemberStats {
  xp: number;
  level: number;
  bestSpeed: number;
  avgAccuracy: number;
  rounds: number;
  weeklyXp: number;
  weekKey: string;
  /** XP earned on dayKey (for DAILY_XP_CAP). Missing on members created before the cap existed. */
  dailyXp?: number;
  dayKey?: string;
  /** Added 2026-11-20 (typing overhaul). Missing on older member documents. */
  lastCpm?: number;
  lastAccuracy?: number;
  bestCpm?: number;
  lastMode?: string;
  /** Furthest key-position stage passed: id and 1-based number (0 = none). */
  stageId?: string;
  stageNo?: number;
  fingerKeys?: FingerCounts;
  fingerMiss?: FingerCounts;
}
export const emptyStats = (now: Date): MemberStats => ({
  xp: 0, level: 1, bestSpeed: 0, avgAccuracy: 0, rounds: 0, weeklyXp: 0, weekKey: weekKey(now),
  dailyXp: 0, dayKey: dayKey(now),
});

/** Fold one validated round into a member's stats. */
export function applyRound(prev: MemberStats, r: CheckedRound, now: Date) {
  const wk = weekKey(now);
  const dk = dayKey(now);
  const dailyBase = prev.dayKey === dk ? prev.dailyXp ?? 0 : 0;
  const gained = Math.max(0, Math.min(xpFor(r.jamo, r.accuracy, r.maxCombo), DAILY_XP_CAP - dailyBase));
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
    dailyXp: dailyBase + gained,
    dayKey: dk,
    lastCpm: r.cpm,
    lastAccuracy: r.accuracy,
    bestCpm: r.accuracy >= 85 ? Math.max(prev.bestCpm ?? 0, r.cpm) : prev.bestCpm ?? 0,
    lastMode: r.mode ?? '',
    stageId: prev.stageId ?? '',
    stageNo: prev.stageNo ?? 0,
    fingerKeys: addCounts(prev.fingerKeys, r.fingerKeys),
    fingerMiss: addCounts(prev.fingerMiss, r.fingerMiss),
  };
  const passed = passedStage(r);
  if (passed + 1 > next.stageNo!) {
    next.stageNo = passed + 1;
    next.stageId = STAGE_PASS[passed][0];
  }
  return { next, gained, leveledUp: next.level > prev.level, passed: passed >= 0 };
}
