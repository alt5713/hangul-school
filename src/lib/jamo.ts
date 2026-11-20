/** Hangul jamo helpers: decomposition into single-keystroke jamo and the 2-set keyboard map. */

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'.split('');
const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'.split('');
const JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'.split('')];

/** Compound jamo -> the single keys that produce them. */
const SPLIT: Record<string, string[]> = {
  ㅘ: ['ㅗ', 'ㅏ'], ㅙ: ['ㅗ', 'ㅐ'], ㅚ: ['ㅗ', 'ㅣ'],
  ㅝ: ['ㅜ', 'ㅓ'], ㅞ: ['ㅜ', 'ㅔ'], ㅟ: ['ㅜ', 'ㅣ'], ㅢ: ['ㅡ', 'ㅣ'],
  ㄳ: ['ㄱ', 'ㅅ'], ㄵ: ['ㄴ', 'ㅈ'], ㄶ: ['ㄴ', 'ㅎ'], ㄺ: ['ㄹ', 'ㄱ'],
  ㄻ: ['ㄹ', 'ㅁ'], ㄼ: ['ㄹ', 'ㅂ'], ㄽ: ['ㄹ', 'ㅅ'], ㄾ: ['ㄹ', 'ㅌ'],
  ㄿ: ['ㄹ', 'ㅍ'], ㅀ: ['ㄹ', 'ㅎ'], ㅄ: ['ㅂ', 'ㅅ'],
};

function expand(j: string): string[] {
  return SPLIT[j] ?? [j];
}

/** Split text into single-keystroke jamo. Non-Hangul characters are kept as-is. */
export function disassemble(text: string): string[] {
  const out: string[] = [];
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) {
      const n = code - 0xac00;
      out.push(...expand(CHO[Math.floor(n / 588)]));
      out.push(...expand(JUNG[Math.floor((n % 588) / 28)]));
      const jong = JONG[n % 28];
      if (jong) out.push(...expand(jong));
    } else {
      out.push(...expand(ch));
    }
  }
  return out;
}

/** 2-set (두벌식) layout: jamo -> physical key. `shift` is true for ㅃㅉㄸㄲㅆㅒㅖ. */
const ROWS: [string, string, string?][] = [
  ['q', 'ㅂ', 'ㅃ'], ['w', 'ㅈ', 'ㅉ'], ['e', 'ㄷ', 'ㄸ'], ['r', 'ㄱ', 'ㄲ'], ['t', 'ㅅ', 'ㅆ'],
  ['y', 'ㅛ'], ['u', 'ㅕ'], ['i', 'ㅑ'], ['o', 'ㅐ', 'ㅒ'], ['p', 'ㅔ', 'ㅖ'],
  ['a', 'ㅁ'], ['s', 'ㄴ'], ['d', 'ㅇ'], ['f', 'ㄹ'], ['g', 'ㅎ'],
  ['h', 'ㅗ'], ['j', 'ㅓ'], ['k', 'ㅏ'], ['l', 'ㅣ'],
  ['z', 'ㅋ'], ['x', 'ㅌ'], ['c', 'ㅊ'], ['v', 'ㅍ'], ['b', 'ㅠ'], ['n', 'ㅜ'], ['m', 'ㅡ'],
];

export const KEY_LAYOUT = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
];

export const KEY_JAMO: Record<string, { base: string; shift?: string }> = Object.fromEntries(
  ROWS.map(([k, base, shift]) => [k, { base, shift }])
);

const JAMO_KEY: Record<string, { key: string; shift: boolean }> = {};
for (const [k, base, shift] of ROWS) {
  JAMO_KEY[base] = { key: k, shift: false };
  if (shift) JAMO_KEY[shift] = { key: k, shift: true };
}

export function keyForJamo(j: string): { key: string; shift: boolean } | null {
  return JAMO_KEY[j] ?? null;
}

export function isHangulJamoOrSyllable(ch: string): boolean {
  return /[ㄱ-ㆎ가-힣]/.test(ch);
}
