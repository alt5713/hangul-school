/**
 * Game layer (Key Sprint, Word Balloons): daily goal, goal streak, badges and per-jamo mastery.
 * Level and XP are NOT kept here: game XP is added to the one typing level in `level.ts` / `storage.ts`
 * (key hs.game.v1), so the learner sees a single level. This module keeps its own state under hs.arcade.v1.
 * Everything here is pure except load/save/award (localStorage). Rewards favour accuracy over volume.
 */
import type { Bi } from '../data/types';
import { STAGES } from '../data/stages';
import { loadDrill, passedCount } from './drill';
import { dayKey, levelInfo as typingLevel, nextStreak } from './level';
import { loadGame as loadTyping, saveGame as saveTyping } from './storage';

/** Per-jamo right/wrong counts of one round. */
export type KeyStats = Record<string, { ok: number; miss: number }>;

export interface Mastery {
  ok: number;
  miss: number;
  /** Total reaction time of hits (ms), only recorded by Key Sprint. */
  ms: number;
}

export interface GameState {
  /** Total XP earned in games (also added to the typing level). */
  xp: number;
  streak: number;
  bestStreak: number;
  lastGoalDay: string | null;
  /** Daily XP goal. */
  goal: number;
  day: string;
  dayXp: number;
  mastery: Record<string, Mastery>;
  bests: Record<string, { score: number; acc: number }>;
  badges: Record<string, string>;
  runs: number;
  perfectRuns: number;
  flawlessRuns: number;
}

export const GOALS = [40, 80, 120] as const;
/** Separate from the typing level's hs.game.v1 (different schema). */
const KEY = 'hs.arcade.v1';

export const emptyState = (): GameState => ({
  xp: 0, streak: 0, bestStreak: 0, lastGoalDay: null, goal: GOALS[1], day: '', dayXp: 0,
  mastery: {}, bests: {}, badges: {}, runs: 0, perfectRuns: 0, flawlessRuns: 0,
});

/* ---------------- Dates and streak ---------------- */
export function localDay(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
const parseDay = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};
/** Weekdays (Mon-Fri) strictly between two days. Weekends never break a streak. */
export function missedWeekdays(from: string, to: string) {
  let n = 0;
  for (let t = parseDay(from) + 864e5; t < parseDay(to); t += 864e5) {
    const wd = new Date(t).getUTCDay();
    if (wd !== 0 && wd !== 6) n++;
  }
  return n;
}
export function currentStreak(s: GameState, today: string) {
  if (!s.lastGoalDay) return 0;
  return missedWeekdays(s.lastGoalDay, today) === 0 ? s.streak : 0;
}

/* ---------------- XP ---------------- */
/** Accuracy counts squared; below 60% earns nothing (same floor as the typing level). */
const sq = (acc: number) => (acc < 60 ? 0 : Math.pow(Math.min(100, acc) / 100, 2));
export const sprintXp = (hits: number, acc: number) => Math.min(60, Math.round(hits * sq(acc)));
export const rainXp = (cleared: number, acc: number) => Math.min(90, Math.round(cleared * 3 * sq(acc)));

export function addXp(s: GameState, amount: number, today: string): GameState {
  if (amount <= 0) return s;
  const dayXp = (s.day === today ? s.dayXp : 0) + amount;
  let { streak, bestStreak, lastGoalDay } = s;
  if (dayXp >= s.goal && lastGoalDay !== today) {
    streak = lastGoalDay && missedWeekdays(lastGoalDay, today) === 0 ? streak + 1 : 1;
    bestStreak = Math.max(bestStreak, streak);
    lastGoalDay = today;
  }
  return { ...s, xp: s.xp + amount, day: today, dayXp, streak, bestStreak, lastGoalDay };
}

/* ---------------- Mastery (weak-jamo map) ---------------- */
export const attempts = (m: Mastery) => m.ok + m.miss;
/** Laplace-smoothed miss rate (0..1). */
export const weakness = (m: Mastery) => (m.miss + 1) / (attempts(m) + 2);

export function mergeMastery(old: Record<string, Mastery>, delta: Record<string, Mastery>) {
  const out: Record<string, Mastery> = { ...old };
  for (const [j, d] of Object.entries(delta)) {
    const o = out[j] ?? { ok: 0, miss: 0, ms: 0 };
    let m = { ok: o.ok + d.ok, miss: o.miss + d.miss, ms: o.ms + d.ms };
    // Keep the map responsive: halve very old history.
    if (attempts(m) > 200) m = { ok: m.ok / 2, miss: m.miss / 2, ms: m.ms / 2 };
    out[j] = m;
  }
  return out;
}
export function weakJamo(s: GameState, n = 5) {
  return Object.entries(s.mastery)
    .filter(([, m]) => attempts(m) >= 5 && weakness(m) >= 0.2)
    .sort((a, b) => weakness(b[1]) - weakness(a[1]))
    .slice(0, n)
    .map(([j, m]) => ({ jamo: j, miss: Math.round((m.miss / attempts(m)) * 100) }));
}
/** jamo -> 0..1 for the keyboard heat map. */
export function heatMap(s: GameState) {
  const out: Record<string, number> = {};
  for (const [j, m] of Object.entries(s.mastery))
    if (attempts(m) >= 3) out[j] = Math.max(0, Math.min(1, (weakness(m) - 0.1) / 0.5));
  return out;
}

/* ---------------- Badges ---------------- */
export interface BadgeCtx {
  /** Key-position stages passed. */
  stages: number;
  /** Every home-row stage passed. */
  homeDone: boolean;
  /** Current typing level (level.ts). */
  level: number;
}
export interface Badge {
  id: string;
  icon: string;
  title: Bi;
  desc: Bi;
  test: (s: GameState, ctx: BadgeCtx) => boolean;
}
const sharpCount = (s: GameState) =>
  Object.values(s.mastery).filter((m) => attempts(m) >= 10 && m.ok / attempts(m) >= 0.95).length;

export const BADGES: Badge[] = [
  { id: 'first', icon: '🎮', title: { en: 'First game', ko: '첫 게임' }, desc: { en: 'Finish any game round.', ko: '게임을 한 판 끝내요.' }, test: (s) => s.runs >= 1 },
  { id: 'perfect', icon: '🎯', title: { en: 'Perfect run', ko: '퍼펙트' }, desc: { en: 'A round with no mistakes (10+ keys or words).', ko: '실수 없이 한 판 (10개 이상).' }, test: (s) => s.perfectRuns >= 1 },
  { id: 'clean', icon: '🎈', title: { en: 'Every balloon', ko: '풍선 모두 잡기' }, desc: { en: 'Catch every word in a Word Balloons round.', ko: '낱말 풍선에서 모든 낱말을 잡아요.' }, test: (s) => s.flawlessRuns >= 1 },
  { id: 'sharp', icon: '⌨️', title: { en: 'Sharp fingers', ko: '정확한 손가락' }, desc: { en: '10 letters with 95%+ accuracy (10+ tries each).', ko: '글자 10개를 각각 10번 이상 95% 이상 정확하게.' }, test: (s) => sharpCount(s) >= 10 },
  { id: 'streak3', icon: '🔥', title: { en: '3-day streak', ko: '3일 연속' }, desc: { en: 'Reach your daily goal 3 days in a row (weekends are free).', ko: '일일 목표를 3일 연속 달성 (주말은 쉬어도 돼요).' }, test: (s) => s.bestStreak >= 3 },
  { id: 'streak7', icon: '🌟', title: { en: '7-day streak', ko: '7일 연속' }, desc: { en: 'Reach your daily goal 7 days in a row.', ko: '일일 목표를 7일 연속 달성.' }, test: (s) => s.bestStreak >= 7 },
  { id: 'lv5', icon: '🏅', title: { en: 'Level 5', ko: '레벨 5' }, desc: { en: 'Reach typing level 5.', ko: '타자 레벨 5에 도달해요.' }, test: (_s, c) => c.level >= 5 },
  { id: 'home', icon: '🏠', title: { en: 'Home row', ko: '기본자리 완성' }, desc: { en: 'Pass every home-row stage.', ko: '기본자리 단계를 모두 통과해요.' }, test: (_s, c) => c.homeDone },
  { id: 'allkeys', icon: '🎓', title: { en: 'Every key', ko: '모든 자리 완성' }, desc: { en: 'Pass all key-position stages.', ko: '자리 연습 단계를 모두 통과해요.' }, test: (_s, c) => c.stages >= STAGES.length },
];

/* ---------------- Persistence and award ---------------- */
export function loadGame(): GameState {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...emptyState(), ...(JSON.parse(raw) as Partial<GameState>) } : emptyState();
  } catch {
    return emptyState();
  }
}
export function saveGame(s: GameState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage unavailable: the game still works, progress just isn't saved */
  }
}
export function setGoal(goal: number) {
  saveGame({ ...loadGame(), goal });
}

export interface AwardInput {
  xp: number;
  mastery?: Record<string, Mastery>;
  best?: { key: string; score: number; acc: number };
  run?: { perfect: boolean; flawless?: boolean };
}
export interface AwardResult {
  state: GameState;
  xp: number;
  isBest: boolean;
  /** New typing level if this round raised it. */
  levelUp: number | null;
  newBadges: Badge[];
}

export function applyAward(s0: GameState, input: AwardInput, today: string, ctx: BadgeCtx): AwardResult {
  let s = addXp(s0, input.xp, today);
  if (input.mastery) s = { ...s, mastery: mergeMastery(s.mastery, input.mastery) };
  let isBest = false;
  if (input.best) {
    const prev = s.bests[input.best.key];
    isBest = !prev || input.best.score > prev.score || (input.best.score === prev.score && input.best.acc > prev.acc);
    if (isBest) s = { ...s, bests: { ...s.bests, [input.best.key]: { score: input.best.score, acc: input.best.acc } } };
  }
  if (input.run)
    s = {
      ...s,
      runs: s.runs + 1,
      perfectRuns: s.perfectRuns + (input.run.perfect ? 1 : 0),
      flawlessRuns: s.flawlessRuns + (input.run.flawless ? 1 : 0),
    };
  const newBadges = BADGES.filter((b) => !s.badges[b.id] && b.test(s, ctx));
  if (newBadges.length) s = { ...s, badges: { ...s.badges, ...Object.fromEntries(newBadges.map((b) => [b.id, today])) } };
  return { state: s, xp: input.xp, isBest, levelUp: null, newBadges };
}

/** Add game XP to the shared typing level (level + practice streak). Returns before/after levels. */
export function addTypingXp(xp: number, today = dayKey(new Date())) {
  const t = loadTyping();
  const before = typingLevel(t.xp).level;
  if (xp > 0) {
    t.xp += xp;
    t.streak = nextStreak(t.streak, today);
    saveTyping(t);
  }
  return { before, after: typingLevel(t.xp).level };
}

export function award(input: AwardInput): AwardResult {
  const lv = addTypingXp(input.xp);
  const drill = loadDrill();
  const r = applyAward(loadGame(), input, localDay(), { stages: passedCount(drill), homeDone: STAGES.filter((st) => st.group === 'home').every((st) => drill[st.id]?.passed), level: lv.after });
  saveGame(r.state);
  return { ...r, levelUp: lv.after > lv.before ? lv.after : null };
}

/** Fold a typing round's per-key counts into the weak-key map (no XP: the typing level already got it). */
export function recordKeys(keys: KeyStats) {
  const delta = Object.fromEntries(Object.entries(keys).map(([j, k]) => [j, { ok: k.ok, miss: k.miss, ms: 0 }]));
  const s = loadGame();
  saveGame({ ...s, mastery: mergeMastery(s.mastery, delta) });
}
