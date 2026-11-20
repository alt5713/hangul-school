import { describe, expect, it } from 'vitest';
import { TEXT_SETS, type TextSet } from '../src/data/texts';

const SYL = /[가-힣]/;
const DOUBLE_FINALS = new Set(['ㄳ', 'ㄵ', 'ㄶ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅄ']);
const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const final = (ch: string) => JONG[(ch.charCodeAt(0) - 0xac00) % 28];
const initial = (ch: string) => CHO[Math.floor((ch.charCodeAt(0) - 0xac00) / 588)];
const vowel = (ch: string) => JUNG[Math.floor(((ch.charCodeAt(0) - 0xac00) % 588) / 28)];
const syllables = (t: string) => Array.from(t).filter((c) => SYL.test(c));
const hard = (t: string) =>
  syllables(t).some((c) => DOUBLE_FINALS.has(final(c)) || 'ㄲㄸㅃㅆㅉ'.includes(initial(c)) || 'ㅒㅖㅘㅙㅚㅝㅞㅟㅢ'.includes(vowel(c)));
const all = (t: TextSet) => t.items.map((i) => i.text);

describe('practice texts', () => {
  it('every set names its source and date, and has items', () => {
    for (const t of TEXT_SETS) {
      expect(t.source.ko).toContain('StarRoad');
      expect(t.written).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(t.items.length).toBeGreaterThanOrEqual(5);
    }
  });

  it('"no final consonant" sets have no final consonant at all', () => {
    for (const t of TEXT_SETS.filter((x) => x.level === 'open'))
      for (const s of all(t)) expect(syllables(s).filter((c) => final(c)), `${t.id}: ${s}`).toEqual([]);
  });

  it('"final consonant" sets use finals but no double finals', () => {
    for (const t of TEXT_SETS.filter((x) => x.level === 'final')) {
      expect(all(t).some((s) => syllables(s).some((c) => final(c)))).toBe(true);
      for (const s of all(t)) expect(syllables(s).filter((c) => DOUBLE_FINALS.has(final(c))), `${t.id}: ${s}`).toEqual([]);
    }
  });

  it('hard word lists have a double final, double consonant or compound vowel in every word; hard sentences a double final', () => {
    for (const t of TEXT_SETS.filter((x) => x.level === 'double')) {
      if (t.kind === 'words') for (const s of all(t)) expect(hard(s), `${t.id}: ${s}`).toBe(true);
      if (t.kind === 'short') for (const s of all(t)) expect(syllables(s).some((c) => DOUBLE_FINALS.has(final(c))), `${t.id}: ${s}`).toBe(true);
      if (t.kind === 'long') expect(all(t).some((s) => syllables(s).some((c) => DOUBLE_FINALS.has(final(c)))), t.id).toBe(true);
    }
  });

  it('each kind goes from easy to hard, ids are unique, words have no spaces', () => {
    const rank = { open: 0, final: 1, double: 2 };
    for (const kind of ['words', 'short', 'long'] as const) {
      const lv = TEXT_SETS.filter((t) => t.kind === kind).map((t) => rank[t.level]);
      expect([...lv].sort()).toEqual(lv);
    }
    expect(new Set(TEXT_SETS.map((t) => t.id)).size).toBe(TEXT_SETS.length);
    for (const t of TEXT_SETS.filter((x) => x.kind === 'words')) for (const s of all(t)) expect(s).not.toMatch(/\s/);
  });
});
