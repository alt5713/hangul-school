import { describe, expect, it } from 'vitest';
import { GROUPS, STAGES, passes, stageItems } from '../src/data/stages';
import { keyForJamo } from '../src/lib/jamo';
import { fingerOf } from '../src/lib/fingers';

describe('key-position stages', () => {
  it('16 stages in row order: home -> top -> bottom -> shift -> all', () => {
    expect(STAGES).toHaveLength(16);
    const order = GROUPS.map((g) => g.id);
    const seen = STAGES.map((s) => order.indexOf(s.group));
    expect([...seen].sort((a, b) => a - b)).toEqual(seen);
    expect(STAGES.map((s) => s.no)).toEqual(STAGES.map((_, i) => i + 1));
  });

  it('starts on the index-finger home keys ㄹ and ㅓ, and every new key is taught once', () => {
    expect(STAGES[0].keys).toEqual(['ㄹ', 'ㅓ']);
    const taught = STAGES.flatMap((s) => s.keys);
    expect(new Set(taught).size).toBe(taught.length);
    expect(taught).toHaveLength(33);
    for (const j of taught) expect(keyForJamo(j), j).not.toBeNull();
  });

  it('a stage only reviews keys that were taught before it', () => {
    STAGES.forEach((s, i) => {
      const before = new Set(STAGES.slice(0, i).flatMap((x) => x.keys));
      for (const j of s.review) expect(before.has(j), `${s.id} reviews ${j}`).toBe(true);
    });
  });

  it('home-row stages open the fingers in order index -> middle -> ring -> pinky', () => {
    const fingers = STAGES.filter((s) => s.group === 'home' && s.keys.length).map((s) => fingerOf(s.keys[0]));
    expect(fingers).toEqual(['L2', 'L3', 'L4', 'L5', 'L2']);
  });

  it('a round has the right length, only stage keys, every new key at least 3 times, no key 3 times in a row', () => {
    for (const s of STAGES) {
      if (s.words) continue;
      for (let attempt = 0; attempt < 20; attempt++) {
        const items = stageItems(s, attempt).map((x) => x.text);
        expect(items).toHaveLength(s.count);
        const allowed = new Set([...s.keys, ...s.review]);
        for (const j of items) expect(allowed.has(j), `${s.id} ${j}`).toBe(true);
        for (const k of s.keys) expect(items.filter((j) => j === k).length, `${s.id} ${k}`).toBeGreaterThanOrEqual(3);
        for (let i = 2; i < items.length; i++) expect(items[i] === items[i - 1] && items[i] === items[i - 2], `${s.id}#${attempt} at ${i}`).toBe(false);
      }
    }
  });

  it('the same attempt gives the same round; a retry gives a different order', () => {
    const s = STAGES[1];
    expect(stageItems(s, 3)).toEqual(stageItems(s, 3));
    expect(stageItems(s, 0).map((x) => x.text).join('')).not.toBe(stageItems(s, 1).map((x) => x.text).join(''));
  });

  it('pass needs both the accuracy and the speed mark', () => {
    const s = { minAcc: 90, minCpm: 40 };
    expect(passes(s, 40, 90)).toBe(true);
    expect(passes(s, 39.9, 100)).toBe(false);
    expect(passes(s, 200, 89.9)).toBe(false);
  });
});

describe('review label', () => {
  it('stages that mix in earlier keys say so; the first stage and the word stage do not', () => {
    const withReview = STAGES.filter((s) => s.review.length > 0).map((s) => s.id);
    expect(withReview).not.toContain('h1');
    expect(withReview).not.toContain('a2');
    expect(withReview).toHaveLength(14);
    for (const s of STAGES.filter((x) => x.review.length > 0 && !x.words)) {
      const items = new Set([0, 1, 2, 3].flatMap((a) => stageItems(s, a).map((i) => i.text)));
      expect([...items].some((j) => s.review.includes(j) && !s.keys.includes(j)) || s.keys.length === 0, s.id).toBe(true);
    }
  });
});
