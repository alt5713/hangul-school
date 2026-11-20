import { beforeEach, describe, expect, it } from 'vitest';
import { STAGES, stageItems } from '../src/data/stages';
import { TEXT_SETS } from '../src/data/texts';
import { disassemble, keyForJamo } from '../src/lib/jamo';
import { currentJamo, isComplete, jamoComplete, tailText } from '../src/lib/score';
import { reportStorage, storageHasFailed } from '../src/lib/health';

const mem: Record<string, string> = {};
let broken = false;
(globalThis as any).localStorage = {
  getItem: (k: string) => (k in mem ? mem[k] : null),
  setItem: (k: string, v: string) => {
    if (broken) throw new Error('quota');
    mem[k] = v;
  },
};
const { markStage, isStageOpen, currentStage, loadDrill } = await import('../src/lib/drill');

beforeEach(() => {
  for (const k of Object.keys(mem)) delete mem[k];
  broken = false;
  reportStorage(true);
});

describe('practice flow', () => {
  it('every drill and text item can be typed on a 2-set keyboard and completes when typed exactly', () => {
    const items = [...STAGES.flatMap((s) => stageItems(s)), ...TEXT_SETS.flatMap((t) => t.items)];
    for (const it of items) {
      for (const j of disassemble(it.text)) expect(j === ' ' || keyForJamo(j) !== null, `${it.text} ${j}`).toBe(true);
      expect(isComplete(it.text, it.text)).toBe(true);
      expect(jamoComplete(currentJamo(it.text, 0, it.text), it.text)).toBe(true);
    }
  });

  it('passing all 16 stages in order opens each next one; then nothing is left', () => {
    for (const s of STAGES) {
      expect(isStageOpen(loadDrill(), s)).toBe(true);
      expect(currentStage(loadDrill())?.id).toBe(s.id);
      markStage(s, s.minCpm, s.minAcc);
    }
    expect(currentStage(loadDrill())).toBeNull();
  });

  it('a round below either mark does not open the next stage', () => {
    const [a, b] = STAGES;
    markStage(a, a.minCpm - 1, 100);
    expect(isStageOpen(loadDrill(), b)).toBe(false);
    markStage(a, 300, a.minAcc - 0.1);
    expect(isStageOpen(loadDrill(), b)).toBe(false);
  });
});

describe('error paths', () => {
  it('flags storage failure without throwing, and recovers', () => {
    broken = true;
    expect(() => markStage(STAGES[0], 50, 95)).not.toThrow();
    expect(storageHasFailed()).toBe(true);
    broken = false;
    markStage(STAGES[0], 50, 95);
    expect(storageHasFailed()).toBe(false);
  });

  it('corrupt saved progress falls back to empty', () => {
    mem['hs.drill.v1'] = '{not json';
    expect(loadDrill()).toEqual({});
    mem['hs.drill.v1'] = '[1,2]';
    expect(loadDrill()).toEqual({});
  });

  it('old course progress left in the browser is ignored', () => {
    mem['hs.progress.v1'] = JSON.stringify({ u01: { test: { score: 90, pass: true, date: '' } } });
    expect(currentStage(loadDrill())?.id).toBe(STAGES[0].id);
    expect(mem['hs.progress.v1']).toBeDefined();
  });
});

describe('IME leftovers (running log)', () => {
  it('single-jamo: a stale previous jamo does not block the step', () => {
    expect(jamoComplete(currentJamo('ㅓㅗ', 1, 'ㅗ'), 'ㅗ')).toBe(true);
    expect(jamoComplete(currentJamo('ㅡㅜ', 0, 'ㅜ'), 'ㅜ')).toBe(true);
    expect(jamoComplete(currentJamo('ㅡ', 0, 'ㅜ'), 'ㅜ')).toBe(false);
  });
  it('syllables typed one after another accumulate in the field but each item is judged alone', () => {
    // field shows 가나다라 and the first item (가, 2 jamo) is already consumed
    expect(jamoComplete(currentJamo('가나', 2, '나'), '나')).toBe(true);
    // mid-composition: 가 + ㄴ is shown as 간 -> remaining jamo is ㄴ, a correct prefix of 나
    const eff = currentJamo('간', 2, '나');
    expect(eff).toEqual(['ㄴ']);
    expect(jamoComplete(eff, '나')).toBe(false);
    expect(tailText('간', 2)).toBe('ㄴ');
    expect(tailText('가나다', 2)).toBe('나다');
  });
  it('words with spaces and trailing space', () => {
    expect(jamoComplete(currentJamo('안녕 ', 0, '안녕'), '안녕')).toBe(true);
    expect(jamoComplete(currentJamo('안녕하세요', 0, '안녕 하세요'), '안녕 하세요')).toBe(false);
  });
});
