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

/* ---------- Syllable assembly (combination principle) ---------- */
export const INITIALS = CHO;
export const VOWELS = JUNG;
export const FINALS = JONG;

const VERTICAL = new Set('ㅏㅐㅑㅒㅓㅔㅕㅖㅣ'.split(''));
const HORIZONTAL = new Set('ㅗㅛㅜㅠㅡ'.split(''));

/** Where the vowel sits relative to the initial consonant. */
export function vowelShape(v: string): 'side' | 'below' | 'mixed' {
  return VERTICAL.has(v) ? 'side' : HORIZONTAL.has(v) ? 'below' : 'mixed';
}

export function compose(initial: string, vowel: string, final = ''): string {
  const ci = CHO.indexOf(initial);
  const vi = JUNG.indexOf(vowel);
  const fi = final ? JONG.indexOf(final) : 0;
  if (ci < 0 || vi < 0 || fi < 0) return '';
  return String.fromCharCode(0xac00 + ci * 588 + vi * 28 + fi);
}

/** Split one syllable into [initial, vowel, final] without breaking compound jamo. */
export function decompose(ch: string): { initial: string; vowel: string; final: string } | null {
  const code = ch.charCodeAt(0);
  if (ch.length !== 1 || code < 0xac00 || code > 0xd7a3) return null;
  const n = code - 0xac00;
  return { initial: CHO[Math.floor(n / 588)], vowel: JUNG[Math.floor((n % 588) / 28)], final: JONG[n % 28] };
}

export interface AssemblySyllable {
  /** Index of the syllable in the Array.from(text) of the target. */
  index: number;
  ch: string;
  /** initial, vowel, optional final. Compound vowels/finals are written like "ㅙ(ㅗ+ㅐ)" so the keys to press are visible. */
  parts: string[];
}
const partLabel = (j: string) => (SPLIT[j] ? `${j}(${SPLIT[j].join('+')})` : j);

/** Every Hangul syllable of the text with its jamo, from Unicode decomposition (no hand-written data).
 *  Spaces, punctuation, digits and Latin letters are skipped. */
export function assemblyOf(text: string): AssemblySyllable[] {
  const out: AssemblySyllable[] = [];
  Array.from(text).forEach((ch, index) => {
    const d = decompose(ch);
    if (d) out.push({ index, ch, parts: [d.initial, d.vowel, d.final].filter(Boolean).map(partLabel) });
  });
  return out;
}
export const formatSyllable = (s: AssemblySyllable) => `${s.ch} = ${s.parts.join(' + ')}`;

/** Which syllables to show: all of a short word, else only the one being typed (at = index in the text). */
export function assemblyToShow(text: string, at = 0, max = 4): AssemblySyllable[] {
  const all = assemblyOf(text);
  if (all.length <= max) return all;
  return [all.find((x) => x.index >= at) ?? all[all.length - 1]];
}

/** Jamo that sound-name learners need: 기역, 니은, 디귿 ... */
export const JAMO_NAMES: Record<string, { ko: string; roman: string }> = {
  ㄱ: { ko: '기역', roman: 'giyeok' }, ㄴ: { ko: '니은', roman: 'nieun' }, ㄷ: { ko: '디귿', roman: 'digeut' },
  ㄹ: { ko: '리을', roman: 'rieul' }, ㅁ: { ko: '미음', roman: 'mieum' }, ㅂ: { ko: '비읍', roman: 'bieup' },
  ㅅ: { ko: '시옷', roman: 'siot' }, ㅇ: { ko: '이응', roman: 'ieung' }, ㅈ: { ko: '지읒', roman: 'jieut' },
  ㅊ: { ko: '치읓', roman: 'chieut' }, ㅋ: { ko: '키읔', roman: 'kieuk' }, ㅌ: { ko: '티읕', roman: 'tieut' },
  ㅍ: { ko: '피읖', roman: 'pieup' }, ㅎ: { ko: '히읗', roman: 'hieut' },
  ㄲ: { ko: '쌍기역', roman: 'ssang-giyeok' }, ㄸ: { ko: '쌍디귿', roman: 'ssang-digeut' },
  ㅃ: { ko: '쌍비읍', roman: 'ssang-bieup' }, ㅆ: { ko: '쌍시옷', roman: 'ssang-siot' }, ㅉ: { ko: '쌍지읒', roman: 'ssang-jieut' },
};
