import { describe, expect, it } from 'vitest';
import { FINGERS, KEY_FINGER, byFinger, fingerCounts, hintFor } from '../src/lib/fingers';
import { KEY_JAMO, KEY_LAYOUT } from '../src/lib/jamo';
import { fingerPayload } from '../src/lib/classApi';

describe('finger map', () => {
  it('every key on the 2-set layout has exactly one finger, and the hand matches the side of the keyboard', () => {
    const keys = KEY_LAYOUT.flat();
    expect(Object.keys(KEY_FINGER).sort()).toEqual([...keys].sort());
    for (const row of KEY_LAYOUT) {
      const split = row.indexOf(row.find((k) => FINGERS[KEY_FINGER[k]].hand === 'right')!);
      row.forEach((k, i) => expect(FINGERS[KEY_FINGER[k]].hand, k).toBe(i < split ? 'left' : 'right'));
    }
  });

  it('home row: index fingers on F (ㄹ) and J (ㅓ), consonants left and vowels right', () => {
    expect(hintFor('ㄹ')).toEqual({ key: 'f', finger: 'L2', shift: null });
    expect(hintFor('ㅓ')).toEqual({ key: 'j', finger: 'R2', shift: null });
    expect(hintFor('ㅁ')?.finger).toBe('L5');
    expect(hintFor('ㅣ')?.finger).toBe('R4');
    expect(hintFor(' ')?.finger).toBe('TH');
    expect(hintFor('a')).toBeNull();
  });

  it('Shift is pressed by the other hand: ㅃㅉㄸㄲㅆ right Shift, ㅒㅖ left Shift', () => {
    for (const j of ['ㅃ', 'ㅉ', 'ㄸ', 'ㄲ', 'ㅆ']) expect(hintFor(j)?.shift, j).toBe('right');
    for (const j of ['ㅒ', 'ㅖ']) expect(hintFor(j)?.shift, j).toBe('left');
    for (const k of Object.keys(KEY_JAMO)) expect(hintFor(KEY_JAMO[k].base)?.shift).toBeNull();
  });

  it('per-finger counts and the class payload', () => {
    expect(fingerCounts('나무 꽃')).toEqual({ L4: 1, R3: 1, L5: 1, R2: 2, TH: 1, L2: 1, L3: 1 });
    const keys = { ㄹ: { ok: 5, miss: 1 }, ㄱ: { ok: 2, miss: 0 }, ㅓ: { ok: 4, miss: 2 }, '.': { ok: 1, miss: 0 } };
    expect(byFinger(keys).L2).toEqual({ ok: 7, miss: 1 });
    expect(fingerPayload(keys)).toEqual({ fingerKeys: { L2: 8, R2: 6 }, fingerMiss: { L2: 1, R2: 2 } });
  });
});

describe('round length sent to the class', async () => {
  const { roundSeconds } = await import('../src/lib/classApi');
  const srv = await import('../functions/src/logic');
  it('lets the server recompute the same speed the learner saw', () => {
    for (const [jamo, cpm] of [[24, 295.1], [80, 160], [300, 412.7], [5, 100]]) {
      const r = srv.validateRound({ lessonId: 'drill/h1', accuracy: 95, jamo, maxCombo: 0, seconds: roundSeconds({ lessonId: '', date: '', speed: 0, accuracy: 95, stars: 3, seconds: 9, jamo, cpm }) });
      expect(r.ok && Math.abs(r.round.cpm - cpm)).toBeLessThanOrEqual(0.15);
    }
  });
});
