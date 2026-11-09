import { disassemble } from './jamo';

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

/**
 * What the learner has typed for the current item. For a single-jamo target, only the last typed jamo counts:
 * Korean IMEs can leave a previous (or mistyped) jamo in the field, and letting it pile up kept the step
 * from ever advancing. Longer targets are compared whole.
 */
export function effectiveInput(input: string, target: string) {
  const t = target.trim();
  if (Array.from(t).length === 1 && /^[\u3131-\u318E]$/.test(t)) {
    const chars = Array.from(input.trim());
    return chars.length ? chars[chars.length - 1] : '';
  }
  return input;
}
