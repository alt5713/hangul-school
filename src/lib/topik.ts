import { disassemble } from './jamo';
import type { Profile } from './storage';

/** TOPIK-style writing practice: counting, timing, target check and CSV row. No scoring or prediction. */

export const DURATIONS_MIN = [50, 20, 10] as const;
export const KEYBOARD_CHECK_TEXT = '한국어능력시험';

/** Characters counted the way answer boxes count them: line breaks never count; spaces count in `withSpaces`. */
export function countChars(text: string) {
  const flat = text.replace(/[\r\n]/g, '');
  return { withSpaces: Array.from(flat).length, withoutSpaces: Array.from(flat.replace(/\s/g, '')).length };
}

export type RangeStatus = 'under' | 'within' | 'over';
export function rangeStatus(count: number, range: [number, number]): RangeStatus {
  return count < range[0] ? 'under' : count > range[1] ? 'over' : 'within';
}

export const remainingMs = (deadline: number, now: number) => Math.max(0, deadline - now);
export const isExpired = (deadline: number, now: number) => now >= deadline;

/** mm:ss for the countdown. */
export function formatClock(ms: number) {
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** Characters per minute counted in Hangul jamo (keystrokes), ignoring spaces and line breaks. */
export function jamoPerMinute(text: string, seconds: number) {
  const jamo = disassemble(text.replace(/\s/g, '')).length;
  return Math.round((jamo / (Math.max(seconds, 1) / 60)) * 10) / 10;
}

/** Keyboard check: neutral while empty or on track, red on a wrong key, blue when it matches. */
export function keyboardCheckState(input: string): 'idle' | 'ok' | 'bad' | 'done' {
  const v = input.trim();
  if (!v) return 'idle';
  const a = disassemble(v);
  const b = disassemble(KEYBOARD_CHECK_TEXT);
  if (a.length === b.length && a.every((x, i) => x === b[i])) return 'done';
  const wrong = a.some((x, i) => i >= b.length || x !== b[i]);
  return wrong ? 'bad' : 'ok';
}

export interface TopikResult {
  id: string;
  date: string;
  itemId: string;
  type: 'fill' | 'describe' | 'essay';
  chars: number; // with spaces
  charsNoSpaces: number;
  seconds: number;
  cpm: number;
  metTarget: boolean;
  timedOut: boolean;
  limitMin: number;
}

/** Fill-in items count as met when every blank has an answer of at least 5 characters (no spaces). */
export const FILL_MIN_CHARS = 5;

export function metTarget(type: 'fill' | 'describe' | 'essay', answers: string[], range?: [number, number]) {
  if (type === 'fill') return answers.length > 0 && answers.every((a) => countChars(a).withoutSpaces >= FILL_MIN_CHARS);
  const total = countChars(answers.join('\n')).withSpaces;
  return range ? rangeStatus(total, range) === 'within' : false;
}

export function buildResult(args: {
  itemId: string;
  type: TopikResult['type'];
  answers: string[];
  range?: [number, number];
  seconds: number;
  timedOut: boolean;
  limitMin: number;
  now?: Date;
}): TopikResult {
  const text = args.answers.join('\n');
  const c = countChars(text);
  const now = args.now ?? new Date();
  return {
    id: String(now.getTime()),
    date: now.toISOString(),
    itemId: args.itemId,
    type: args.type,
    chars: c.withSpaces,
    charsNoSpaces: c.withoutSpaces,
    seconds: args.seconds,
    cpm: jamoPerMinute(text, args.seconds),
    metTarget: metTarget(args.type, args.answers, args.range),
    timedOut: args.timedOut,
    limitMin: args.limitMin,
  };
}

function cell(v: string | number) {
  const s = String(v);
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** One CSV row, aligned with the columns of `resultsToCsv` in storage.ts. */
export function topikCsvRow(profile: Profile, r: TopikResult) {
  return [
    profile.name, profile.classCode, `topik/${r.itemId}`, r.date, '', '', '', r.seconds,
    'topik_writing', r.itemId, r.chars, r.cpm, r.metTarget ? 'yes' : 'no',
  ].map(cell).join(',');
}
