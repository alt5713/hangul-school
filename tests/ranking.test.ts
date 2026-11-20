import { describe, expect, it } from 'vitest';
import { ROSTER_HEAD, classAverage, rosterToCsv } from '../src/lib/ranking';
import { cpm } from '../src/lib/score';

describe('typing speed unit and class CSV', () => {
  it('cpm is jamo per minute with the same minimum duration as WPM', () => {
    expect(cpm(60, 60)).toBe(60);
    expect(cpm(10, 1)).toBe(200); // 3 s minimum
  });
  it('roster CSV has no email or uid, neutralises formulas and carries cpm = WPM x 5', () => {
    const rows = [{ uid: 'u-secret-1', nickname: '=Hacker, Kim', xp: 120, level: 2, bestSpeed: 10.5, avgAccuracy: 92, rounds: 4, weeklyXp: 30, weekKey: '2026-W46', hidden: false, lastActiveMs: Date.UTC(2026, 10, 10) }];
    const csv = rosterToCsv(rows, '2026-W46').split('\n');
    expect(csv[0]).toBe(ROSTER_HEAD.join(','));
    expect(csv[1]).toContain(`"'=Hacker, Kim"`);
    expect(csv[1]).toContain(',52.5,');
    expect(csv.join('\n')).not.toContain('u-secret-1');
    expect(csv.join('\n').toLowerCase()).not.toContain('email');
  });
});

describe('class average', () => {
  const m = (uid: string, speed: number, acc: number, hidden = false) => ({ uid, nickname: uid, xp: 10, level: 1, bestSpeed: speed, avgAccuracy: acc, rounds: 1, weeklyXp: 0, weekKey: '', hidden });
  it('leaves hidden students out for students and counts everyone for the teacher', () => {
    const rows = [m('a', 10, 90), m('b', 20, 80), m('c', 60, 100, true)];
    expect(classAverage(rows, { includeHidden: false })).toMatchObject({ n: 2, bestSpeed: 15, avgAccuracy: 85 });
    expect(classAverage(rows, { includeHidden: true }).n).toBe(3);
    expect(classAverage([], { includeHidden: true }).n).toBe(0);
  });
});
