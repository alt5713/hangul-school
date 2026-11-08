import { beforeEach, describe, expect, it } from 'vitest';
import { accuracy, isComplete, matchProgress, speed, stars } from '../src/lib/score';
import { romanize } from '../src/lib/romanize';
import { UNITS } from '../src/data/curriculum';

const mem: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => (k in mem ? mem[k] : null),
  setItem: (k: string, v: string) => void (mem[k] = v),
};
const { markStep, isUnlocked, isUnitComplete, resumeTarget } = await import('../src/lib/progress');

beforeEach(() => { for (const k of Object.keys(mem)) delete mem[k]; });

describe('score', () => {
  it('matches jamo prefix and flags errors', () => {
    expect(matchProgress('가', '가나').isError).toBe(false);
    expect(matchProgress('나', '가').isError).toBe(true);
    expect(isComplete('가나 ', '가나')).toBe(true);
  });
  it('speed, accuracy, stars', () => {
    expect(accuracy(0, 0)).toBe(100);
    expect(accuracy(9, 10)).toBe(90);
    expect(speed(50, 60000)).toBe(10);
    expect(stars(95)).toBe(3);
    expect(stars(86)).toBe(2);
    expect(stars(60)).toBe(1);
    expect(stars(10)).toBe(0);
  });
});

describe('romanize', () => {
  it('returns a non-empty reading aid for Hangul', () => {
    expect(romanize('가')).toBe('ga');
    expect(romanize('한글').length).toBeGreaterThan(0);
  });
});

describe('progress', () => {
  it('locks unit 2 until unit 1 test passes, keeps best score', () => {
    let p = markStep(UNITS[0].id, 'test', 70, false);
    expect(isUnlocked(p, UNITS[1])).toBe(false);
    p = markStep(UNITS[0].id, 'test', 90, true);
    p = markStep(UNITS[0].id, 'test', 50, false);
    expect(p[UNITS[0].id].test).toMatchObject({ score: 90, pass: true });
    expect(isUnitComplete(p, UNITS[0])).toBe(true);
    expect(isUnlocked(p, UNITS[1])).toBe(true);
    expect(resumeTarget(p).unit.id).toBe(UNITS[1].id);
  });
});

import { levelInfo, nextStreak, xpFor, MAX_LEVEL } from '../src/lib/level';
import { awardResult } from '../src/lib/award';

describe('level / xp', () => {
  it('xp: no reward under 60% accuracy, bonus for accuracy and capped combo', () => {
    expect(xpFor(100, 50, 100)).toBe(0);
    expect(xpFor(100, 70, 0)).toBe(100);
    expect(xpFor(100, 90, 0)).toBe(120);
    expect(xpFor(100, 96, 80)).toBe(200);
  });
  it('level thresholds and cap', () => {
    expect(levelInfo(0).level).toBe(1);
    expect(levelInfo(99).level).toBe(1);
    expect(levelInfo(100)).toMatchObject({ level: 2, toNext: 150 });
    expect(levelInfo(99999)).toMatchObject({ level: MAX_LEVEL, pct: 100, next: null });
  });
  it('streak: consecutive days grow, gaps reset, same day unchanged', () => {
    expect(nextStreak({ last: '', count: 0 }, '2026-11-08').count).toBe(1);
    expect(nextStreak({ last: '2026-11-08', count: 3 }, '2026-11-08').count).toBe(3);
    expect(nextStreak({ last: '2026-11-08', count: 3 }, '2026-11-09').count).toBe(4);
    expect(nextStreak({ last: '2026-11-08', count: 3 }, '2026-11-11').count).toBe(1);
  });
  it('awardResult accumulates xp, detects level up and new best', () => {
    const r = { lessonId: 'x', date: '', speed: 20, accuracy: 96, stars: 3, seconds: 30, jamo: 80, maxCombo: 30 };
    const a = awardResult(r, '2026-11-08');
    expect(a).toMatchObject({ gained: 150, leveledUp: true, newBest: true, streak: 1 });
    const b = awardResult({ ...r, speed: 10 }, '2026-11-09');
    expect(b).toMatchObject({ newBest: false, streak: 2 });
  });
});
