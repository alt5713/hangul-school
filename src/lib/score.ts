import { disassemble } from './jamo';

/*
 * Definitions used on every screen and mirrored by the class server (functions/src/logic.ts):
 *   타수 (keystrokes/min, cpm) = correct jamo / minutes, at least 3 seconds. One jamo = one key: ㄲ (Shift+R) is 1,
 *                               ㅘ (ㅗ+ㅏ) is 2. See cpm().
 *   정확도 (accuracy, %)       = correct jamo / all jamo typed (correct + wrong). Backspace is not counted. See accuracy().
 */

/** How many leading jamo of `input` match `target`. */
export function matchProgress(input: string, target: string) {
  const a = disassemble(input);
  const b = disassemble(target);
  let matched = 0;
  while (matched < a.length && matched < b.length && a[matched] === b[matched]) matched++;
  return { matched, typed: a.length, total: b.length, isError: matched < a.length, nextJamo: b[matched] ?? null };
}

export function isComplete(input: string, target: string) {
  return input.trimEnd() === target.trimEnd();
}

/** Per finished item: correct jamo (prefix match) vs max(typed, target). */
export function scoreItem(input: string, target: string) {
  const p = matchProgress(input, target);
  return { correct: p.matched, total: Math.max(p.typed, p.total) };
}

/** Net WPM-style speed: (correct jamo / 5) per minute. */
export function speed(correct: number, elapsedMs: number) {
  const min = elapsedMs / 60000;
  return min > 0 ? Math.round((correct / 5 / min) * 10) / 10 : 0;
}

export function accuracy(correct: number, total: number) {
  return total <= 0 ? 100 : Math.round((correct / total) * 1000) / 10;
}

/** 1-3 stars from accuracy. */
export function stars(acc: number) {
  return acc >= 95 ? 3 : acc >= 85 ? 2 : acc >= 60 ? 1 : 0;
}

/** Same as matchProgress but on jamo arrays (used with the running IME log). */
export function matchJamo(typed: string[], target: string[]) {
  let matched = 0;
  while (matched < typed.length && matched < target.length && typed[matched] === target[matched]) matched++;
  return { matched, typed: typed.length, total: target.length, isError: matched < typed.length, nextJamo: target[matched] ?? null };
}

const trimEndJamo = (a: string[]) => {
  const b = [...a];
  while (b.length && b[b.length - 1] === ' ') b.pop();
  return b;
};

/**
 * The input field is never cleared between items (clearing/remounting while a Korean IME is composing makes the
 * old syllable come back and pile up). Instead we remember how many jamo were already credited (`consumed`) and judge
 * only what was typed after that. Returns the jamo for the current item.
 * For a single-jamo target only the last typed jamo counts, so one wrong key cannot block the step.
 */
export function currentJamo(raw: string, consumed: number, target: string): string[] {
  const all = disassemble(raw);
  let eff = all.slice(Math.min(consumed, all.length));
  const t = disassemble(target.trim());
  if (t.length === 1 && eff.length > 1) eff = eff.slice(-1);
  return eff;
}

export const jamoComplete = (eff: string[], target: string) => {
  const a = trimEndJamo(eff);
  const b = trimEndJamo(disassemble(target));
  return a.length === b.length && a.every((x, i) => x === b[i]);
};

/** Text typed after the first `consumed` jamo (a half-consumed syllable is shown as its remaining jamo). */
export function tailText(raw: string, consumed: number): string {
  let count = 0;
  let out = '';
  for (const ch of raw) {
    const n = disassemble(ch).length;
    if (count >= consumed) out += ch;
    else if (count + n > consumed) out += disassemble(ch).slice(consumed - count).join('');
    count += n;
  }
  return out;
}

/** 타수: keystrokes (jamo) per minute, the unit Korean teachers know as 타/분. Same 3-second minimum as `speed`. */
export function cpm(jamo: number, seconds: number) {
  return Math.round((jamo / (Math.max(seconds, 3) / 60)) * 10) / 10;
}
