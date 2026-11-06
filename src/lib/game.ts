/**
 * Game layer: XP, levels, streak, daily goal, badges and per-jamo mastery.
 * Everything here is pure except load/save/award (localStorage). Rewards favour accuracy over volume.
 */
import { UNITS, type Bi, type StepId } from '../data/curriculum';
import { isUnitComplete, loadProgress } from './progress';

export interface Mastery {
  ok: number;
  miss: number;
  /** Total reaction time of hits (ms), only recorded by Key Sprint. */
  ms: number;
}

export interface GameState {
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
const KEY = 'hs.game.v1';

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

/* ---------------- XP and levels ---------------- */
const cum = (n: number) => 50 * n * (n - 1); // XP needed to reach level n

export function levelFor(xp: number) {
  let n = Math.max(1, Math.floor((1 + Math.sqrt(1 + xp / 12.5)) / 2));
  while (cum(n + 1) <= xp) n++;
  while (n > 1 && cum(n) > xp) n--;
  return n;
}
export function levelInfo(xp: number) {
  const level = levelFor(xp);
  const start = cum(level);
  const need = cum(level + 1) - start;
  return { level, into: xp - start, need, pct: Math.round(((xp - start) / need) * 100) };
}
export const LEVEL_NAMES: Bi[] = [
  { en: 'Sprout', ko: '새싹' }, { en: 'Seedling', ko: '떡잎' }, { en: 'Consonant Scout', ko: '자음 탐험가' },
  { en: 'Vowel Scout', ko: '모음 탐험가' }, { en: 'Block Builder', ko: '글자 건축가' }, { en: 'Word Runner', ko: '단어 러너' },
  { en: 'Sentence Star', ko: '문장 스타' }, { en: 'Hangul Idol', ko: '한글 아이돌' },
];
export function levelName(level: number): Bi {
  return LEVEL_NAMES[level - 1] ?? { en: `Hangul Master ${level - LEVEL_NAMES.length}`, ko: `한글 마스터 ${level - LEVEL_NAMES.length}` };
}

const sq = (acc: number) => Math.pow(Math.max(0, Math.min(100, acc)) / 100, 2);
/** XP for finishing a course step. First clear pays in full, replays pay 30%. Accuracy counts squared. */
export function stepXp(step: StepId, accuracy: number, first: boolean) {
  const base: Record<StepId, number> = { learn: 5, build: 5, keys: 20, syl: 20, words: 20, quiz: 15, test: 30 };
  if (step === 'learn' || step === 'build') return first ? base[step] : 0;
  return Math.round(base[step] * sq(accuracy) * (first ? 1 : 0.3));
}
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
export interface Badge {
  id: string;
  icon: string;
  title: Bi;
  desc: Bi;
  test: (s: GameState, ctx: { units: number }) => boolean;
}
const sharpCount = (s: GameState) =>
  Object.values(s.mastery).filter((m) => attempts(m) >= 10 && m.ok / attempts(m) >= 0.95).length;

export const BADGES: Badge[] = [
  { id: 'first', icon: '🎮', title: { en: 'First game', ko: '첫 게임' }, desc: { en: 'Finish any game round.', ko: '게임을 한 판 끝내요.' }, test: (s) => s.runs >= 1 },
  { id: 'perfect', icon: '🎯', title: { en: 'Perfect run', ko: '퍼펙트' }, desc: { en: 'A round with no mistakes (10+ keys or words).', ko: '실수 없이 한 판 (10개 이상).' }, test: (s) => s.perfectRuns >= 1 },
  { id: 'clean', icon: '☔', title: { en: 'Clean sky', ko: '맑은 하늘' }, desc: { en: 'Catch every word in a Hangul Rain round.', ko: '한글 비에서 모든 단어를 잡아요.' }, test: (s) => s.flawlessRuns >= 1 },
  { id: 'sharp', icon: '⌨️', title: { en: 'Sharp fingers', ko: '정확한 손가락' }, desc: { en: '10 letters with 95%+ accuracy (10+ tries each).', ko: '글자 10개를 각각 10번 이상 95% 이상 정확하게.' }, test: (s) => sharpCount(s) >= 10 },
  { id: 'streak3', icon: '🔥', title: { en: '3-day streak', ko: '3일 연속' }, desc: { en: 'Reach your daily goal 3 days in a row (weekends are free).', ko: '일일 목표를 3일 연속 달성 (주말은 쉬어도 돼요).' }, test: (s) => s.bestStreak >= 3 },
  { id: 'streak7', icon: '🌟', title: { en: '7-day streak', ko: '7일 연속' }, desc: { en: 'Reach your daily goal 7 days in a row.', ko: '일일 목표를 7일 연속 달성.' }, test: (s) => s.bestStreak >= 7 },
  { id: 'lv5', icon: '🏅', title: { en: 'Level 5', ko: '레벨 5' }, desc: { en: 'Reach level 5.', ko: '레벨 5에 도달해요.' }, test: (s) => levelFor(s.xp) >= 5 },
  { id: 'units5', icon: '📘', title: { en: '5 units done', ko: '유닛 5개 완료' }, desc: { en: 'Pass 5 unit tests.', ko: '유닛 테스트 5개 통과.' }, test: (_s, c) => c.units >= 5 },
  { id: 'units10', icon: '🎓', title: { en: 'Hangul graduate', ko: '한글 졸업' }, desc: { en: 'Pass all 10 Level 1 unit tests.', ko: '1단계 유닛 테스트 10개 통과.' }, test: (_s, c) => c.units >= 10 },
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
  levelUp: number | null;
  newBadges: Badge[];
}

export function applyAward(s0: GameState, input: AwardInput, today: string, ctx: { units: number }): AwardResult {
  const before = levelFor(s0.xp);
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
  const after = levelFor(s.xp);
  return { state: s, xp: input.xp, isBest, levelUp: after > before ? after : null, newBadges };
}

export function award(input: AwardInput): AwardResult {
  const p = loadProgress();
  const units = UNITS.filter((u) => isUnitComplete(p, u)).length;
  const r = applyAward(loadGame(), input, localDay(), { units });
  saveGame(r.state);
  return r;
}
