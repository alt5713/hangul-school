import { describe, expect, it } from 'vitest';
import { EXAMPLE_SEGMENTS, toLines } from '../src/lib/stt';

describe('toLines', () => {
  it('drops blanks, music tags and non-Korean chunks', () => {
    const out = toLines([
      { start: 0, end: 1, text: ' ' },
      { start: 1, end: 2, text: '[Music]' },
      { start: 2, end: 3, text: 'Thank you.' },
      { start: 3, end: 5, text: '안녕하세요 반갑습니다' },
    ]);
    expect(out).toEqual([{ start: 3, end: 5, text: '안녕하세요 반갑습니다' }]);
  });
  it('merges very short pieces into the next line and keeps timing', () => {
    const out = toLines([
      { start: 0, end: 1, text: '네' },
      { start: 1, end: 3, text: '저는 학생이에요' },
    ]);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ start: 0, end: 3, text: '네 저는 학생이에요' });
  });
  it('caps the number of lines and keeps example data intact', () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ start: i, end: i + 1, text: `안녕하세요 번호 ${i}번이에요` }));
    expect(toLines(many).length).toBeLessThanOrEqual(12);
    expect(toLines(EXAMPLE_SEGMENTS)).toHaveLength(EXAMPLE_SEGMENTS.length);
  });
});
