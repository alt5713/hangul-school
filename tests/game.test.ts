import { describe, it, expect } from 'vitest';
import { LEVELS, balloonPool, freshKeys, sprintPool } from '../src/data/gamePools';
import { keyForJamo } from '../src/lib/jamo';
import {
  BADGES, addXp, applyAward, currentStreak, emptyState, heatMap, mergeMastery,
  missedWeekdays, rainXp, sprintXp, weakJamo, weakness,
} from '../src/lib/game';
import { FIELD_H, LANES, pickLane, pickWeighted, pickWord, speedFor, stepDrops, type Drop } from '../src/lib/rain';

// 2026-11-02 is a Monday.
const MON = '2026-11-02', TUE = '2026-11-03', FRI = '2026-11-06', SAT = '2026-11-07', MON2 = '2026-11-09', WED2 = '2026-11-11';

describe('xp', () => {
  it('rewards accuracy more than volume (squared) and gives nothing below 60%', () => {
    expect(rainXp(10, 100)).toBe(30);
    expect(rainXp(10, 80)).toBe(19);
    expect(sprintXp(40, 60)).toBe(14);
    expect(sprintXp(40, 59)).toBe(0);
  });
  it('caps game XP', () => {
    expect(sprintXp(500, 100)).toBe(60);
    expect(rainXp(15, 100)).toBe(45);
  });
});

describe('streak', () => {
  it('counts weekdays only; weekends never break it', () => {
    expect(missedWeekdays(FRI, MON2)).toBe(0);
    expect(missedWeekdays(MON, WED2)).toBe(6); // Tue-Fri, Mon, Tue (weekend skipped)
    expect(missedWeekdays(MON, '2026-11-04')).toBe(1); // Tuesday missed
  });
  it('grows on consecutive goal days and resets after a missed weekday', () => {
    let s = { ...emptyState(), goal: 40 };
    s = addXp(s, 40, FRI);
    expect(s.streak).toBe(1);
    s = addXp(s, 10, FRI); // same day does not double count
    expect(s.streak).toBe(1);
    s = addXp(s, 40, MON2); // Fri -> Mon over a weekend
    expect(s.streak).toBe(2);
    expect(currentStreak(s, MON2)).toBe(2);
    expect(currentStreak(s, WED2)).toBe(0); // Tue missed
    s = addXp(s, 40, WED2);
    expect(s.streak).toBe(1);
    expect(s.bestStreak).toBe(2);
  });
  it('does not count a day until the daily goal is met', () => {
    let s = { ...emptyState(), goal: 80 };
    s = addXp(s, 30, TUE);
    expect(s.streak).toBe(0);
    s = addXp(s, 60, TUE);
    expect(s.streak).toBe(1);
    expect(addXp(s, 0, SAT)).toBe(s);
  });
});

describe('mastery', () => {
  it('flags letters with many misses and ignores thin data', () => {
    let s = emptyState();
    s = { ...s, mastery: mergeMastery(s.mastery, { ㅂ: { ok: 4, miss: 6, ms: 0 }, ㅏ: { ok: 20, miss: 0, ms: 0 }, ㅓ: { ok: 1, miss: 2, ms: 0 } }) };
    expect(weakJamo(s).map((w) => w.jamo)).toEqual(['ㅂ']);
    expect(weakness(s.mastery['ㅂ'])).toBeGreaterThan(weakness(s.mastery['ㅏ']));
    const heat = heatMap(s);
    expect(heat['ㅂ']).toBeGreaterThan(heat['ㅏ']);
    expect(heat['ㅓ']).toBeDefined();
  });
  it('halves very old history so recent play matters', () => {
    const m = mergeMastery({ ㄱ: { ok: 190, miss: 0, ms: 0 } }, { ㄱ: { ok: 20, miss: 0, ms: 0 } });
    expect(m['ㄱ'].ok).toBe(105);
  });
});

describe('awards and badges', () => {
  it('records bests and badges once', () => {
    const r1 = applyAward(emptyState(), { xp: 120, best: { key: 'sprint:u01', score: 20, acc: 90 }, run: { perfect: true } }, TUE, { stages: 0, homeDone: false, level: 1 });
    expect(r1.isBest).toBe(true);
    expect(r1.state.xp).toBe(120);
    expect(r1.newBadges.map((b) => b.id)).toEqual(expect.arrayContaining(['first', 'perfect']));
    const r2 = applyAward(r1.state, { xp: 5, best: { key: 'sprint:u01', score: 18, acc: 99 }, run: { perfect: false } }, TUE, { stages: 0, homeDone: false, level: 1 });
    expect(r2.isBest).toBe(false);
    expect(r2.newBadges).toEqual([]);
    expect(r2.state.runs).toBe(2);
  });
  it('level badge follows the shared typing level', () => {
    expect(applyAward(emptyState(), { xp: 0 }, TUE, { stages: 0, homeDone: false, level: 4 }).newBadges.map((b) => b.id)).not.toContain('lv5');
    expect(applyAward(emptyState(), { xp: 0 }, TUE, { stages: 0, homeDone: false, level: 5 }).newBadges.map((b) => b.id)).toContain('lv5');
  });
  it('has unique badge ids', () => {
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(BADGES.length);
  });
});

describe('game pools', () => {
  it('Word Balloons: single words, more words at each harder level, nothing outside the word lists', () => {
    let prev = 0;
    for (const lv of LEVELS) {
      const pool = balloonPool(lv);
      expect(pool.length).toBeGreaterThan(prev);
      prev = pool.length;
      for (const w of pool) expect(w.text).not.toMatch(/\s/);
    }
  });
  it('Key Sprint only offers single typeable keys of the chosen rows, and flags the new row', () => {
    const home = sprintPool('home');
    expect(home.sort()).toEqual(['ㄴ', 'ㄹ', 'ㅁ', 'ㅇ', 'ㅎ', 'ㅏ', 'ㅓ', 'ㅗ', 'ㅣ'].sort());
    for (const j of sprintPool('shift')) expect(keyForJamo(j), j).not.toBeNull();
    expect(sprintPool('shift')).toHaveLength(33);
    for (const j of freshKeys('top')) expect(sprintPool('top')).toContain(j);
    expect(sprintPool('home')).not.toContain('ㄱ');
  });
  it('badges for passing the home row and every stage', () => {
    const ids = (c: { stages: number; homeDone: boolean }) => applyAward(emptyState(), { xp: 0 }, TUE, { ...c, level: 1 }).newBadges.map((b) => b.id);
    expect(ids({ stages: 6, homeDone: false })).not.toContain('home');
    expect(ids({ stages: 6, homeDone: true })).toContain('home');
    expect(ids({ stages: 16, homeDone: true })).toContain('allkeys');
  });
});

describe('balloon engine', () => {
  const drop = (id: number, text: string, y: number, lane = 0): Drop => ({ id, text, y, lane });
  it('moves drops down and reports the ones that reach the ground', () => {
    const r = stepDrops([drop(1, '나무', 0), drop(2, '바다', FIELD_H - 40)], 1000, 30);
    expect(r.drops.map((d) => d.id)).toEqual([1]);
    expect(r.drops[0].y).toBe(30);
    expect(r.fallen.map((d) => d.id)).toEqual([2]);
  });
  it('speeds up gently and is capped', () => {
    expect(speedFor(0)).toBe(24);
    expect(speedFor(10)).toBeGreaterThan(speedFor(0));
    expect(speedFor(999)).toBe(speedFor(20));
  });
  it('never picks a word that is a prefix of an on-screen word (or vice versa)', () => {
    const pool = [{ text: '이' }, { text: '이마' }, { text: '나무' }];
    for (let i = 0; i < 50; i++) expect(pickWord(pool, ['이마'])?.text).toBe('나무');
    expect(pickWord(pool, ['이마', '나무'])).toBeNull();
  });
  it('picks lanes whose top is free', () => {
    const busy = LANES.map((_, i) => drop(i, '가', 10, i));
    expect(pickLane(busy)).toBeNull();
    expect(pickLane([...busy.slice(1)])).toBe(0);
  });
  it('weighted pick avoids repeating the previous item and favours heavier weights', () => {
    for (let i = 0; i < 30; i++) expect(pickWeighted(['a', 'b'], () => 1, 'a')).toBe('b');
    expect(pickWeighted(['a', 'b'], (j) => (j === 'a' ? 100 : 0.01), null, () => 0.5)).toBe('a');
  });
});
