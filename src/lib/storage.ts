import { detectLang, type Lang } from './lang';
import { reportStorage } from './health';

/** All data is kept on the learner's device (localStorage). No account or server is needed. */
export interface Result {
  lessonId: string;
  date: string; // ISO
  speed: number;
  accuracy: number;
  stars: number;
  seconds: number;
  /** Correct jamo typed and longest error-free run (typing practice only). */
  jamo?: number;
  maxCombo?: number;
}

export interface Profile {
  name: string;
  classCode: string;
}

const K_RESULTS = 'hs.results.v1';
const K_PROFILE = 'hs.profile.v1';
const K_LANG = 'hs.lang.v1';
const K_ROMAN = 'hs.roman.v1';
const K_ASSEMBLY = 'hs.assembly.v1';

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

export const loadResults = () => read<Result[]>(K_RESULTS, []);
export function saveResult(r: Result) {
  write(K_RESULTS, [...loadResults(), r].slice(-500));
}
export function clearResults() {
  write(K_RESULTS, []);
}
export const loadProfile = () => read<Profile>(K_PROFILE, { name: '', classCode: '' });
export const saveProfile = (p: Profile) => write(K_PROFILE, p);
export const loadLang = (): Lang => {
  const v = read<string>(K_LANG, '');
  return v === 'en' || v === 'ko' || v === 'ja' || v === 'zh' ? v : detectLang(navigator.languages?.length ? navigator.languages : [navigator.language]);
};
export const saveLang = (l: Lang) => write(K_LANG, l);
export const loadRoman = () => read<boolean>(K_ROMAN, true);
export const saveRoman = (v: boolean) => write(K_ROMAN, v);
/** Show the jamo assembly (ㅊ + ㅐ + ㄱ = 책) under practice targets. Default on. */
export const loadAssembly = () => read<boolean>(K_ASSEMBLY, true);
export const saveAssembly = (v: boolean) => write(K_ASSEMBLY, v);

/** Best result per lesson. */
export function bestByLesson(results: Result[]) {
  const best: Record<string, Result> = {};
  for (const r of results) {
    const b = best[r.lessonId];
    if (!b || r.stars > b.stars || (r.stars === b.stars && r.accuracy > b.accuracy)) best[r.lessonId] = r;
  }
  return best;
}

function csvCell(v: string | number) {
  const s = String(v);
  // Neutralise spreadsheet formula injection from the free-text name field.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export const CSV_HEAD = ['name', 'class_code', 'lesson', 'date', 'speed', 'accuracy', 'stars', 'seconds', 'mode', 'item_id', 'chars', 'cpm', 'met_target'];

export function resultsToCsv(profile: Profile, results: Result[], extraRows: string[] = []) {
  const rows = results.map((r) =>
    [profile.name, profile.classCode, r.lessonId, r.date, r.speed, r.accuracy, r.stars, r.seconds, 'lesson', '', '', '', '']
      .map(csvCell)
      .join(',')
  );
  return [CSV_HEAD.join(','), ...rows, ...extraRows].join('\n');
}

export interface SavedSet {
  id: string;
  date: string;
  items: { source: string; ko: string }[];
}
const K_SETS = 'hs.sets.v1';
export const loadSets = () => read<SavedSet[]>(K_SETS, []);
export function saveSets(sets: SavedSet[]) {
  write(K_SETS, sets.slice(-20));
}

/** Level / XP / streak state, device-local until the class backend exists. */
export interface Game {
  xp: number;
  bestSpeed: number;
  streak: { last: string; count: number };
}
const K_GAME = 'hs.game.v1';
export const loadGame = () => read<Game>(K_GAME, { xp: 0, bestSpeed: 0, streak: { last: '', count: 0 } });
export const saveGame = (g: Game) => write(K_GAME, g);

/** TOPIK Writing practice results (device-local, newest last, max 200). */
const K_TOPIK = 'hs.topik.v1';
export const loadTopik = () => read<import('./topik').TopikResult[]>(K_TOPIK, []);
export const saveTopik = (r: import('./topik').TopikResult) => write(K_TOPIK, [...loadTopik(), r].slice(-200));
export const clearTopik = () => write(K_TOPIK, []);
