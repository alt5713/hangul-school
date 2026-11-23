import { describe, expect, it } from 'vitest';
import { disassemble } from '../src/lib/jamo';
import { matchJamo } from '../src/lib/score';
import { charIndexOfJamo, guideFor, jamoSlots } from '../src/lib/guide';

const at = (target: string, typed: string) => {
  const p = matchJamo(disassemble(typed), disassemble(target));
  return guideFor(target, typed, p.matched, p.isError);
};

describe('jamoSlots', () => {
  it('follows disassemble key for key and marks roles', () => {
    for (const t of ['닭이 많다', '괜찮아요', '값 없는 날', 'ㄱ', '안녕.']) expect(jamoSlots(t).map((s) => s.jamo)).toEqual(disassemble(t));
    const s = jamoSlots('닭');
    expect(s.map((x) => x.role)).toEqual(['cho', 'jung', 'jong', 'jong']);
    expect(s[3]).toMatchObject({ jamo: 'ㄱ', whole: 'ㄺ', part: 2, parts: 2 });
    expect(jamoSlots('과')[1]).toMatchObject({ jamo: 'ㅗ', role: 'jung', whole: 'ㅘ', part: 1 });
    expect(jamoSlots('나 무')[2]).toMatchObject({ jamo: ' ', role: 'space', charIndex: 1 });
  });
});

describe('guideFor (MindLens IX-1 / VII-1)', () => {
  it('keeps pointing at the final consonant while the syllable is composing', () => {
    expect(at('한글', '하')).toMatchObject({ kind: 'key', slot: { jamo: 'ㄴ', role: 'jong' } });
    expect(at('한글', '한')).toMatchObject({ kind: 'key', slot: { jamo: 'ㄱ', role: 'cho', charIndex: 1 } });
  });
  it('walks through a double final one key at a time', () => {
    expect(at('닭', '달')).toMatchObject({ kind: 'key', slot: { jamo: 'ㄱ', whole: 'ㄺ', part: 2 } });
    expect(at('앉다', '안')).toMatchObject({ kind: 'key', slot: { jamo: 'ㅈ', whole: 'ㄵ' } });
  });
  it('shows the space as the next key between words', () => {
    expect(at('나무 위', '나무')).toMatchObject({ kind: 'space', slot: { charIndex: 2 } });
  });
  it('treats a final consonant that moved to the next syllable as still correct', () => {
    // typing 가나: after ㄱㅏㄴ the IME shows 간 — that is on the right path
    expect(at('가나', '간')).toMatchObject({ kind: 'key', slot: { jamo: 'ㅏ', charIndex: 1 } });
  });
  it('after a typo names the wrong letter and the letter to go back to', () => {
    expect(at('값이 싸요', '갑시')).toMatchObject({ kind: 'fix', wrongAt: 1, wrongChar: '시', backTo: 1, backChar: '이' });
    expect(at('한국', '핫')).toMatchObject({ kind: 'fix', wrongAt: 0, backTo: 0, backChar: '한' });
    expect(at('나무 위', '나무위')).toMatchObject({ kind: 'fix', wrongAt: 2, backTo: 2, backChar: ' ' });
  });
  it('never asks for Backspace on a one-key drill item', () => {
    expect(at('ㄱ', 'ㄴ')).toMatchObject({ kind: 'key', slot: { jamo: 'ㄱ' } });
  });
  it('is done when everything is typed', () => {
    expect(at('나', '나')).toEqual({ kind: 'done' });
  });
  it('maps a keystroke index to the typed letter', () => {
    expect(charIndexOfJamo('한국', 0)).toBe(0);
    expect(charIndexOfJamo('한국', 3)).toBe(1);
    expect(charIndexOfJamo('한', 9)).toBe(0);
  });
});
