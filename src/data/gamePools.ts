/** Which letters and words the games may use for a chosen unit. Level 1 never goes beyond the letters learned so far. */
import { UNITS, learnedLetters, type Item, type Unit } from './curriculum';
import { disassemble, keyForJamo } from '../lib/jamo';

/** Single-key jamo the learner has met up to and including `unit`. */
export function sprintJamo(unit: Unit): string[] {
  return [...learnedLetters(unit)].filter((j) => keyForJamo(j));
}

/** Jamo introduced by this unit itself (get extra practice weight). */
export function newJamo(unit: Unit): Set<string> {
  return new Set((unit.letters ?? []).flatMap((l) => disassemble(l)));
}

/** Single words (no spaces, up to 5 syllables) from every unit up to `unit`. Sentence units add nothing. */
export function rainPool(unit: Unit): Item[] {
  const seen = new Set<string>();
  const out: Item[] = [];
  for (const u of UNITS) {
    if (u.no > unit.no) break;
    for (const w of u.words) {
      if (/\s/.test(w.text) || Array.from(w.text).length > 5 || seen.has(w.text)) continue;
      seen.add(w.text);
      out.push(w);
    }
  }
  return out;
}
