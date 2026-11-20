import { describe, expect, it } from 'vitest';
import * as srv from '../functions/src/logic';
import { levelInfo, xpFor } from '../src/lib/level';
import { inactive, rank, weekKey, type Member } from '../src/lib/ranking';

describe('server logic mirrors client rules', () => {
  it('xp and level agree for a grid of inputs', () => {
    for (const jamo of [1, 30, 80, 500]) for (const acc of [0, 59.9, 60, 84.9, 85, 94.9, 95, 100]) for (const c of [0, 5, 50, 90]) {
      expect(srv.xpFor(jamo, acc, c)).toBe(xpFor(jamo, acc, c));
    }
    for (const xp of [0, 99, 100, 249, 250, 3199, 3200, 99999]) expect(srv.levelOf(xp)).toBe(levelInfo(xp).level);
  });
  it('week key matches on client and server, ISO weeks', () => {
    for (const d of ['2026-01-01', '2026-11-08', '2026-12-31', '2027-01-03']) {
      expect(srv.weekKey(new Date(d + 'T12:00:00Z'))).toBe(weekKey(new Date(d + 'T12:00:00Z')));
    }
    expect(srv.weekKey(new Date('2026-11-08T12:00:00Z'))).toBe('2026-W45'); // Sunday
    expect(srv.weekKey(new Date('2026-11-09T00:00:00Z'))).toBe('2026-W46'); // Monday
  });
});

describe('validateRound', () => {
  const ok = { lessonId: 'u01/syl', accuracy: 96, jamo: 80, maxCombo: 30, seconds: 30 };
  it('accepts a normal round and recomputes speed', () => {
    const r = srv.validateRound({ ...ok, speed: 9999 });
    expect(r.ok && r.round.speed).toBe(32);
  });
  it('rejects bad or implausible input', () => {
    for (const bad of [
      { ...ok, accuracy: 101 }, { ...ok, accuracy: NaN }, { ...ok, jamo: 0 }, { ...ok, jamo: 1.5 },
      { ...ok, maxCombo: 81 }, { ...ok, seconds: 1 }, { ...ok, jamo: 3000, seconds: 3 }, { ...ok, lessonId: '' },
      { ...ok, lessonId: '<script>' }, { ...ok, lessonId: 'x'.repeat(41) }, null, 'x',
    ]) expect(srv.validateRound(bad).ok).toBe(false);
  });
});

describe('applyRound', () => {
  const now = new Date('2026-11-08T12:00:00Z');
  const round = { lessonId: 'x', accuracy: 96, jamo: 80, maxCombo: 30, seconds: 30, speed: 32, cpm: 160 };
  it('adds xp, levels up, averages accuracy', () => {
    const a = srv.applyRound(srv.emptyStats(now), round, now);
    expect(a.gained).toBe(150);
    expect(a.next).toMatchObject({ xp: 150, level: 2, rounds: 1, weeklyXp: 150, bestSpeed: 32, avgAccuracy: 96 });
    expect(a.leveledUp).toBe(true);
    const b = srv.applyRound(a.next, { ...round, accuracy: 70, speed: 50 }, now);
    expect(b.next.avgAccuracy).toBe(83);
    expect(b.next.bestSpeed).toBe(32); // under 85% accuracy does not set a speed record
  });
  it('resets weekly xp when the week changes but keeps total xp', () => {
    const a = srv.applyRound(srv.emptyStats(now), round, now);
    const later = new Date('2026-11-10T12:00:00Z');
    const b = srv.applyRound(a.next, round, later);
    expect(b.next.weeklyXp).toBe(150);
    expect(b.next.xp).toBe(300);
  });
});

describe('anti-abuse', () => {
  const now = new Date('2026-11-08T12:00:00Z');
  const round = { lessonId: 'u01/syl', accuracy: 96, jamo: 3000, maxCombo: 50, seconds: 1200, speed: 30, cpm: 150 };
  it('caps xp per UTC day and resets the next day', () => {
    let s = srv.emptyStats(now);
    let total = 0;
    for (let i = 0; i < 5; i++) { const r = srv.applyRound(s, round, now); total += r.gained; s = r.next; }
    expect(total).toBe(srv.DAILY_XP_CAP);
    expect(s.dailyXp).toBe(srv.DAILY_XP_CAP);
    expect(srv.applyRound(s, round, now).gained).toBe(0);
    expect(srv.applyRound(s, round, new Date('2026-11-09T00:00:01Z')).gained).toBe(4550);
  });
  it('treats members without daily fields as a fresh day', () => {
    const { dailyXp, dayKey, ...old } = srv.emptyStats(now);
    expect(srv.applyRound(old, round, now).gained).toBe(4550);
  });
  it('a round cannot be longer than the time since the last submit', () => {
    const t = 1_000_000_000;
    expect(srv.submitGapOk(t, 0, 600)).toBe(true); // first round
    expect(srv.submitGapOk(t, t - 2000, 3)).toBe(false); // under the minimum gap
    expect(srv.submitGapOk(t, t - 5000, 30)).toBe(false); // claims 30 s after only 5 s
    expect(srv.submitGapOk(t, t - 29000, 30)).toBe(true); // within clock slack
  });
  it('pauses joining after too many wrong codes, then resets', () => {
    const t = 1_000_000_000;
    expect(srv.joinAttempt(undefined, t)).toEqual({ allowed: true, windowStart: t, fails: 0 });
    expect(srv.joinAttempt({ windowStart: t, fails: srv.MAX_JOIN_FAILS - 1 }, t + 1).allowed).toBe(true);
    expect(srv.joinAttempt({ windowStart: t, fails: srv.MAX_JOIN_FAILS }, t + 1).allowed).toBe(false);
    expect(srv.joinAttempt({ windowStart: t, fails: srv.MAX_JOIN_FAILS }, t + srv.JOIN_FAIL_WINDOW_MS)).toMatchObject({ allowed: true, fails: 0 });
  });
});

describe('codes and names', () => {
  it('codes use the safe alphabet', () => {
    const c = srv.generateCode((n) => Math.floor(n / 2));
    expect(c).toHaveLength(6);
    const secure = new Set(Array.from({ length: 200 }, () => srv.generateCode()));
    expect(secure.size).toBeGreaterThan(195);
    for (const x of secure) expect([...x].every((ch) => srv.CODE_ALPHABET.includes(ch))).toBe(true);
    expect([...c].every((ch) => srv.CODE_ALPHABET.includes(ch))).toBe(true);
    expect(srv.normalizeCode(' ab-c 12 ')).toBe('ABC12');
    expect(srv.normalizeCode(5)).toBe('');
  });
  it('cleans nicknames', () => {
    expect(srv.cleanName('  <b>Mina</b>\n ')).toBe('bMina/b');
    expect(srv.cleanName('x'.repeat(50))).toHaveLength(20);
    expect(srv.cleanName(3)).toBe('');
  });
});

describe('ranking', () => {
  const m = (uid: string, over: Partial<Member>): Member => ({
    uid, nickname: uid, xp: 0, level: 1, bestSpeed: 0, avgAccuracy: 0, rounds: 0, weeklyXp: 0, weekKey: '2026-W45', hidden: false, ...over,
  });
  const list = [m('a', { weeklyXp: 50 }), m('b', { weeklyXp: 120 }), m('c', { weeklyXp: 50, hidden: true }), m('d', { weeklyXp: 999, weekKey: '2026-W44' })];
  it('sorts, ties share rank, stale week counts as zero', () => {
    const r = rank(list, 'weekly', { wk: '2026-W45', viewerIsTeacher: true });
    expect(r.map((x) => [x.m.uid, x.rank])).toEqual([['b', 1], ['a', 2], ['c', 2], ['d', 4]]);
  });
  it('students do not see hidden members except themselves', () => {
    expect(rank(list, 'weekly', { wk: '2026-W45', viewerIsTeacher: false }).map((x) => x.m.uid)).not.toContain('c');
    expect(rank(list, 'weekly', { wk: '2026-W45', viewerIsTeacher: false, selfUid: 'c' }).map((x) => x.m.uid)).toContain('c');
  });
  it('finds inactive members', () => {
    const now = Date.parse('2026-11-08T00:00:00Z');
    const r = inactive([{ ...m('a', {}), lastActiveMs: now - 8 * 86400000 }, { ...m('b', {}), lastActiveMs: now - 86400000 }, m('c', {})], now);
    expect(r.map((x) => x.uid)).toEqual(['a', 'c']);
  });
});

describe('typing overhaul fields (2026-11-20)', () => {
  const now = new Date('2026-11-20T03:00:00Z');
  const base = { lessonId: 'drill/h1', accuracy: 95, jamo: 24, maxCombo: 10, seconds: 30 };

  it('server stage table, finger ids and speed limit match the app', async () => {
    const { STAGES } = await import('../src/data/stages');
    const { FINGER_IDS } = await import('../src/lib/fingers');
    const { cpm } = await import('../src/lib/score');
    expect(srv.STAGE_PASS).toEqual(STAGES.map((s) => [s.id, s.minAcc, s.minCpm]));
    expect([...srv.FINGER_IDS]).toEqual([...FINGER_IDS]);
    expect(srv.MAX_CPM).toBe(srv.MAX_SPEED * 5);
    for (const [j, s] of [[24, 30], [80, 30], [300, 61], [5, 3]]) {
      const r = srv.validateRound({ ...base, jamo: j, maxCombo: 0, seconds: s });
      expect(r.ok && r.round.cpm).toBe(cpm(j, s));
    }
  });

  it('accepts the optional fields and rejects malformed ones; old clients still pass', () => {
    expect(srv.validateRound(base).ok).toBe(true);
    const full = { ...base, mode: 'drill', stageId: 'h1', fingerKeys: { L2: 12, R2: 12 }, fingerMiss: { L2: 1 } };
    const r = srv.validateRound(full);
    expect(r.ok && r.round).toMatchObject({ mode: 'drill', stageId: 'h1', cpm: 48, fingerKeys: { L2: 12, R2: 12 } });
    for (const bad of [
      { ...full, mode: 'topik' }, { ...full, stageId: 'z9' }, { ...full, fingerKeys: { XX: 1 } },
      { ...full, fingerKeys: { L2: -1 } }, { ...full, fingerKeys: { L2: 1.5 } }, { ...full, fingerKeys: [1] },
      { ...full, fingerMiss: { L2: 13 } },
    ]) expect(srv.validateRound(bad).ok, JSON.stringify(bad)).toBe(false);
  });

  it('records last/best speed, the furthest passed stage (re-checked on the server) and finger counts', () => {
    const check = (x: object) => {
      const r = srv.validateRound(x);
      if (!r.ok) throw new Error(r.reason);
      return r.round;
    };
    const h1 = check({ ...base, mode: 'drill', stageId: 'h1', fingerKeys: { L2: 12, R2: 12 }, fingerMiss: { L2: 1 } });
    const a = srv.applyRound(srv.emptyStats(now), h1, now);
    expect(a.passed).toBe(true);
    expect(a.next).toMatchObject({ lastCpm: 48, lastAccuracy: 95, bestCpm: 48, lastMode: 'drill', stageId: 'h1', stageNo: 1, fingerKeys: { L2: 12, R2: 12 }, fingerMiss: { L2: 1 } });
    const slow = check({ ...base, mode: 'drill', stageId: 'h2', seconds: 60 });
    const b = srv.applyRound(a.next, slow, now);
    expect(b.passed).toBe(false);
    expect(b.next).toMatchObject({ stageId: 'h1', stageNo: 1, lastCpm: 24, bestCpm: 48 });
    const replayEarlier = srv.applyRound({ ...b.next, stageId: 't1', stageNo: 7 }, h1, now);
    expect(replayEarlier.next).toMatchObject({ stageId: 't1', stageNo: 7, fingerKeys: { L2: 24, R2: 24 } });
    const words = srv.applyRound(b.next, check({ ...base, lessonId: 'words/w1', mode: 'words', stageId: 'a2' }), now);
    expect(words.passed).toBe(false);
  });

  it('an old member document without the new fields gets concrete values (Firestore rejects undefined)', () => {
    const old = { xp: 10, level: 1, bestSpeed: 5, avgAccuracy: 90, rounds: 1, weeklyXp: 10, weekKey: srv.weekKey(now) };
    const { next } = srv.applyRound(old, srv.validateRound(base).ok ? (srv.validateRound(base) as any).round : null, now);
    for (const [k, v] of Object.entries(next)) expect(v, k).not.toBeUndefined();
    expect(next).toMatchObject({ stageNo: 0, stageId: '', lastMode: '', fingerKeys: {}, fingerMiss: {} });
  });
});
