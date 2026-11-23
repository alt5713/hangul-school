/**
 * Next-key guide for the practice screen (MindLens report IX-1 / VII-1, 2026-11-23).
 * Learners said the hint vanished while typing a space or a final consonant (받침), and after a typo the
 * keyboard kept pointing at a key they could not use yet. These pure helpers say, for any moment:
 *   - which key comes next, and whether it is an initial / vowel / final (받침) / part of a double final (겹받침),
 *   - or that a space comes next,
 *   - or, after a typo, which typed letter is wrong and which target letter to go back to.
 * Matching is per keystroke jamo (lib/jamo disassemble), so it also holds while the IME is still composing.
 */
import { disassemble } from './jamo';

export type JamoRole = 'cho' | 'jung' | 'jong' | 'space' | 'other';

export interface JamoSlot {
  /** One keystroke jamo (or ' ' / punctuation). */
  jamo: string;
  /** Index of the character (syllable) in the text it belongs to. */
  charIndex: number;
  role: JamoRole;
  /** For compound jamo (ㄺ, ㅘ ...): the whole jamo and this key's place in it (1-based). */
  whole?: string;
  part?: number;
  parts?: number;
}

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'.split('');
const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'.split('');
const JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'.split('')];

/** Every keystroke of `text`, with the syllable it belongs to and its role. Same order as disassemble(text). */
export function jamoSlots(text: string): JamoSlot[] {
  const out: JamoSlot[] = [];
  Array.from(text).forEach((ch, charIndex) => {
    const code = ch.charCodeAt(0);
    const push = (j: string, role: JamoRole) => {
      const keys = disassemble(j);
      keys.forEach((k, i) =>
        out.push(keys.length > 1 ? { jamo: k, charIndex, role, whole: j, part: i + 1, parts: keys.length } : { jamo: k, charIndex, role })
      );
    };
    if (code >= 0xac00 && code <= 0xd7a3) {
      const n = code - 0xac00;
      push(CHO[Math.floor(n / 588)], 'cho');
      push(JUNG[Math.floor((n % 588) / 28)], 'jung');
      const jong = JONG[n % 28];
      if (jong) push(jong, 'jong');
    } else if (ch === ' ') {
      out.push({ jamo: ' ', charIndex, role: 'space' });
    } else {
      push(ch, /[ㄱ-ㅎ]/.test(ch) ? 'cho' : /[ㅏ-ㅣ]/.test(ch) ? 'jung' : 'other');
    }
  });
  return out;
}

/** Character index in `typed` that holds keystroke number `jamoIndex` (clamped to the last character). */
export function charIndexOfJamo(typed: string, jamoIndex: number): number {
  const chars = Array.from(typed);
  let count = 0;
  for (let i = 0; i < chars.length; i++) {
    count += disassemble(chars[i]).length;
    if (jamoIndex < count) return i;
  }
  return Math.max(0, chars.length - 1);
}

export type Guide =
  | { kind: 'key'; slot: JamoSlot }
  | { kind: 'space'; slot: JamoSlot }
  | { kind: 'fix'; wrongAt: number; wrongChar: string; backTo: number; backChar: string }
  | { kind: 'done' };

/**
 * What to show now.
 * @param target   the item text
 * @param typed    what the learner typed for this item (the echo text)
 * @param matched  leading keystrokes that match (score.matchJamo)
 * @param isError  typed has a keystroke that does not match
 */
export function guideFor(target: string, typed: string, matched: number, isError: boolean): Guide {
  const slots = jamoSlots(target);
  // One-key items (key drills) never need Backspace: only the last key counts, so just press the right key.
  if (isError && slots.length > 1) {
    const wrongAt = charIndexOfJamo(typed, matched);
    const backTo = slots[Math.min(matched, slots.length - 1)]?.charIndex ?? 0;
    return { kind: 'fix', wrongAt, wrongChar: Array.from(typed)[wrongAt] ?? '', backTo, backChar: Array.from(target)[backTo] ?? '' };
  }
  const slot = slots[isError ? 0 : matched];
  if (!slot) return { kind: 'done' };
  return slot.role === 'space' ? { kind: 'space', slot } : { kind: 'key', slot };
}
