import { detectLang, type Lang } from './lang';
import { reportStorage } from './health';
import { cpm } from './score';

/** Everything here is kept on the learner's device (localStorage). Class results are also sent to the class server. */
export type Mode = 'drill' | 'words' | 'short' | 'long';
export interface Result {
  lessonId: string;
  date: string; // ISO
  /** Net WPM-style speed (correct jamo / 5 per minute). Kept for old rows and the XP rules; screens show `cpm`. */
  speed: number;
  accuracy: number;
  stars: number;
  seconds: number;
  /** Correct jamo typed and longest error-free run. */
  jamo?: number;
  maxCombo?: number;
  /** Keystrokes (jamo) per minute. Missing on rows saved before 2026-11-20. */
  cpm?: number;
  mode?: Mode;
}

const K_RESULTS = 'hs.results.v1';
const K_LANG = 'hs.lang.v1';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    reportStorage(true);
  } catch {
    reportStorage(false);
    /* storage unavailable (private mode) - the app still works, progress just isn't saved */
  }
}

export const loadResults = () => {
  const r = read<Result[]>(K_RESULTS, []);
  return Array.isArray(r) ? r.filter((x) => x && typeof x.lessonId === 'string') : [];
};
export function saveResult(r: Result) {
  write(K_RESULTS, [...loadResults(), r].slice(-500));
}
export function clearResults() {
  write(K_RESULTS, []);
}
export const loadLang = (): Lang => {
  const v = read<string>(K_LANG, '');
  return v === 'en' || v === 'ko' || v === 'ja' || v === 'zh' ? v : detectLang(navigator.languages?.length ? navigator.languages : [navigator.language]);
};
export const saveLang = (l: Lang) => write(K_LANG, l);

/** Keystrokes per minute of a saved row, also for rows from before `cpm` existed. */
export const resultCpm = (r: Result) => r.cpm ?? (r.jamo && r.seconds ? cpm(r.jamo, r.seconds) : Math.round(r.speed * 50) / 10);

/** Best keystrokes/min over rounds with at least 85% accuracy (same floor as the class server's best). */
export const bestCpm = (results: Result[]) => results.reduce((b, r) => (r.accuracy >= 85 ? Math.max(b, resultCpm(r)) : b), 0);

function csvCell(v: string | number) {
  const s = String(v);
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export const CSV_HEAD = ['lesson', 'mode', 'date', 'cpm', 'accuracy', 'seconds', 'jamo'];

export function resultsToCsv(results: Result[]) {
  const rows = results.map((r) =>
    [r.lessonId, r.mode ?? 'course', r.date, resultCpm(r), r.accuracy, r.seconds, r.jamo ?? ''].map(csvCell).join(',')
  );
  return [CSV_HEAD.join(','), ...rows].join('\n');
}

/** Level / XP / streak state, device-local until the class backend exists. */
export interface Game {
  xp: number;
  bestSpeed: number;
  /** Best keystrokes/min (85%+ accuracy). Missing on old saves: use bestSpeed x 5. */
  bestCpm?: number;
  streak: { last: string; count: number };
}
const K_GAME = 'hs.game.v1';
export const loadGame = () => read<Game>(K_GAME, { xp: 0, bestSpeed: 0, streak: { last: '', count: 0 } });
export const saveGame = (g: Game) => write(K_GAME, g);
