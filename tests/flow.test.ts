import { beforeEach, describe, expect, it } from 'vitest';
import { UNITS, itemsFor, stepsOf } from '../src/data/curriculum';
import { effectiveInput, isComplete } from '../src/lib/score';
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
const { markStep, isUnlocked, isUnitComplete, nextStep, loadProgress, resumeTarget } = await import('../src/lib/progress');

beforeEach(() => {
  for (const k of Object.keys(mem)) delete mem[k];
  broken = false;
  reportStorage(true);
});

describe('course flow', () => {
  it('every unit has Learn first and Unit test last, with typing steps non-empty', () => {
    for (const u of UNITS) {
      const s = stepsOf(u);
      expect(s[0]).toBe('learn');
      expect(s[s.length - 1]).toBe('test');
      expect(s.indexOf('quiz')).toBeLessThan(s.indexOf('test'));
      for (const st of s) if (['keys', 'syl', 'words', 'test'].includes(st)) expect(itemsFor(u, st).length).toBeGreaterThan(0);
      if (u.level === 1) expect(s[1]).toBe('build');
    }
  });

  it('typing the target text exactly completes every item (headless input)', () => {
    for (const u of UNITS)
      for (const st of stepsOf(u))
        for (const it of itemsFor(u, st)) expect(isComplete(it.text, it.text)).toBe(true);
  });

  it('walking all steps of all 23 units in order unlocks each next unit', () => {
    let p = loadProgress();
    for (const u of UNITS) {
      expect(isUnlocked(p, u)).toBe(true);
      expect(resumeTarget(p).unit.id).toBe(u.id);
      for (const st of stepsOf(u)) {
        expect(nextStep(p, u)).toBe(st);
        p = markStep(u.id, st, 100, true);
      }
      expect(isUnitComplete(p, u)).toBe(true);
    }
    expect(UNITS).toHaveLength(23);
  });

  it('a failed unit test or quiz does not unlock the next unit', () => {
    const [a, b] = UNITS;
    for (const st of stepsOf(a).slice(0, -1)) markStep(a.id, st, 100, true);
    const p = markStep(a.id, 'test', 60, false);
    expect(isUnlocked(p, b)).toBe(false);
    expect(nextStep(p, a)).toBe('test');
  });
});

describe('error paths', () => {
  it('flags storage failure without throwing, and recovers', () => {
    broken = true;
    expect(() => markStep(UNITS[0].id, 'learn', 100, true)).not.toThrow();
    expect(storageHasFailed()).toBe(true);
    broken = false;
    markStep(UNITS[0].id, 'learn', 100, true);
    expect(storageHasFailed()).toBe(false);
  });

  it('corrupt saved progress falls back to empty', () => {
    mem['hs.progress.v1'] = '{not json';
    expect(loadProgress()).toEqual({});
    mem['hs.progress.v1'] = '[1,2]';
    expect(loadProgress()).toEqual({});
  });
});

describe('IME leftovers', () => {
  it('single-jamo targets use only the last typed jamo', () => {
    expect(effectiveInput('ㅡㅜ', 'ㅜ')).toBe('ㅜ');
    expect(effectiveInput('ㅜㅜ', 'ㅜ')).toBe('ㅜ');
    expect(effectiveInput('', 'ㅜ')).toBe('');
    expect(isComplete(effectiveInput('ㅡㅜ', 'ㅜ'), 'ㅜ')).toBe(true);
  });
  it('longer targets are compared whole', () => {
    expect(effectiveInput('아이', '아이')).toBe('아이');
    expect(effectiveInput('ㅇㅏ', '아')).toBe('ㅇㅏ');
  });
});
