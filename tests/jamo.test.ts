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
