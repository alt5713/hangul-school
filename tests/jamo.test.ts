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

import { assemblyLine, compose, decompose, vowelShape } from '../src/lib/jamo';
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

describe('assemblyLine', () => {
  it('single syllable keeps the old format', () => {
    expect(assemblyLine('책')).toBe('ㅊ + ㅐ + ㄱ = 책');
    expect(assemblyLine('가')).toBe('ㄱ + ㅏ = 가');
  });
  it('shows every syllable of a short word', () => {
    expect(assemblyLine('연필')).toBe('ㅇ + ㅕ + ㄴ = 연   ·   ㅍ + ㅣ + ㄹ = 필');
  });
  it('long text follows the syllable being typed, skipping spaces', () => {
    const s = '저는 학생이에요';
    expect(assemblyLine(s, 0)).toBe('ㅈ + ㅓ = 저');
    expect(assemblyLine(s, 2)).toBe('ㅎ + ㅏ + ㄱ = 학'); // index 2 is the space: next syllable
    expect(assemblyLine(s, 99)).toBe('ㅇ + ㅛ = 요');
  });
  it('no hangul, no line', () => {
    expect(assemblyLine('abc 123')).toBe('');
  });
});
