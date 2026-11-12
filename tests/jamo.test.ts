import { describe, it, expect } from 'vitest';
import { disassemble, keyForJamo } from '../src/lib/jamo';
import { matchProgress, isComplete, accuracy, stars } from '../src/lib/score';

describe('disassemble', () => {
  it('splits syllables into single-key jamo', () => {
    expect(disassemble('한')).toEqual(['ㅎ', 'ㅏ', 'ㄴ']);
    expect(disassemble('과')).toEqual(['ㄱ', 'ㅗ', 'ㅏ']);
    expect(disassemble('값')).toEqual(['ㄱ', 'ㅏ', 'ㅂ', 'ㅅ']);
    expect(disassemble('의')).toEqual(['ㅇ', 'ㅡ', 'ㅣ']);
  });
  it('keeps non-hangul', () => {
    expect(disassemble('a b')).toEqual(['a', ' ', 'b']);
  });
});

describe('keys', () => {
  it('maps jamo to 2-set keys', () => {
    expect(keyForJamo('ㅎ')).toEqual({ key: 'g', shift: false });
    expect(keyForJamo('ㅃ')).toEqual({ key: 'q', shift: true });
    expect(keyForJamo('ㅏ')).toEqual({ key: 'k', shift: false });
  });
});

describe('score', () => {
  it('tracks prefix match and next jamo', () => {
    const p = matchProgress('하', '한글');
    expect(p.matched).toBe(2);
    expect(p.isError).toBe(false);
    expect(p.nextJamo).toBe('ㄴ');
    expect(matchProgress('해', '한글').isError).toBe(true);
  });
  it('completes ignoring trailing space', () => {
    expect(isComplete('안녕 ', '안녕')).toBe(true);
    expect(isComplete('안', '안녕')).toBe(false);
  });
  it('accuracy and stars', () => {
    expect(accuracy(9, 10)).toBe(90);
    expect(stars(96)).toBe(3);
    expect(stars(50)).toBe(0);
  });
});

import { assemblyOf, assemblyToShow, compose, decompose, formatSyllable, vowelShape } from '../src/lib/jamo';
import { splitSentences } from '../src/lib/translate';
import { romanize } from '../src/lib/romanize';

describe('assembly', () => {
  it('composes and decomposes syllables', () => {
    expect(compose('ㄱ', 'ㅏ')).toBe('가');
    expect(compose('ㅎ', 'ㅏ', 'ㄴ')).toBe('한');
    expect(compose('ㄱ', 'ㅘ', 'ㅂ')).toBe('괍');
    expect(decompose('한')).toEqual({ initial: 'ㅎ', vowel: 'ㅏ', final: 'ㄴ' });
    expect(decompose('과')).toEqual({ initial: 'ㄱ', vowel: 'ㅘ', final: '' });
    expect(decompose('a')).toBeNull();
  });
  it('knows vowel shapes', () => {
    expect(vowelShape('ㅏ')).toBe('side');
    expect(vowelShape('ㅗ')).toBe('below');
    expect(vowelShape('ㅘ')).toBe('mixed');
  });
});

describe('translate helpers', () => {
  it('splits sentences by line and punctuation', () => {
    expect(splitSentences('Hello. How are you?\nI like music')).toEqual(['Hello.', 'How are you?', 'I like music']);
    expect(splitSentences('   ')).toEqual([]);
  });
  it('romanizes approximately', () => {
    expect(romanize('한글')).toBe('hangeul');
    expect(romanize('노래')).toBe('norae');
  });
});

describe('assembly (Unicode decomposition)', () => {
  const line = (t: string) => assemblyOf(t).map(formatSyllable);
  it('책, 연필, 빵, 의자', () => {
    expect(line('책')).toEqual(['책 = ㅊ + ㅐ + ㄱ']);
    expect(line('연필')).toEqual(['연 = ㅇ + ㅕ + ㄴ', '필 = ㅍ + ㅣ + ㄹ']);
    expect(line('빵')).toEqual(['빵 = ㅃ + ㅏ + ㅇ']);
    expect(line('의자')).toEqual(['의 = ㅇ + ㅢ(ㅡ+ㅣ)', '자 = ㅈ + ㅏ']);
  });
  it('compound finals and vowels: 닭, 읽다, 왜', () => {
    expect(line('닭')).toEqual(['닭 = ㄷ + ㅏ + ㄺ(ㄹ+ㄱ)']);
    expect(line('읽다')).toEqual(['읽 = ㅇ + ㅣ + ㄺ(ㄹ+ㄱ)', '다 = ㄷ + ㅏ']);
    expect(line('왜')).toEqual(['왜 = ㅇ + ㅙ(ㅗ+ㅐ)']);
  });
  it('skips spaces, punctuation, digits and Latin', () => {
    expect(line('저는 A1, 학생!')).toEqual(['저 = ㅈ + ㅓ', '는 = ㄴ + ㅡ + ㄴ', '학 = ㅎ + ㅏ + ㄱ', '생 = ㅅ + ㅐ + ㅇ']);
    expect(assemblyOf('abc 123')).toEqual([]);
  });
  it('short words show all, long text follows the typed syllable', () => {
    expect(assemblyToShow('연필').length).toBe(2);
    const s = '저는 학생이에요';
    expect(assemblyToShow(s, 0)[0].ch).toBe('저');
    expect(assemblyToShow(s, 2)[0].ch).toBe('학'); // index 2 is the space: next syllable
    expect(assemblyToShow(s, 99)[0].ch).toBe('요');
  });
});
