import { describe, expect, it } from 'vitest';
import { BEAUTIFUL_SETS, beautifulItems } from '../src/data/beautiful';
import { disassemble, keyForJamo } from '../src/lib/jamo';
import { currentJamo, jamoComplete } from '../src/lib/score';

const all = BEAUTIFUL_SETS.flatMap((s) => s.words);

describe('낯설고 예쁜 우리말', () => {
  it('every word has a Korean and an English meaning and a short example, and words are not repeated', () => {
    expect(all.length).toBeGreaterThanOrEqual(20);
    expect(new Set(all.map((w) => w.word)).size).toBe(all.length);
    for (const w of all) {
      for (const f of [w.ko, w.en, w.example, w.exampleEn]) expect(f.trim().length, w.word).toBeGreaterThan(0);
      expect(Array.from(w.example).length, w.word).toBeLessThanOrEqual(25);
    }
  });

  it('each example sentence really uses its word (verbs/adjectives by their stem)', () => {
    for (const w of all) expect(w.example, w.word).toContain(w.word.replace(/(하)?다$/, ''));
  });

  it('a meaning never gives the word away, so the learner reads the explanation', () => {
    for (const w of all) expect(w.ko, w.word).not.toContain(w.word.replace(/(하)?다$/, ''));
  });

  it('every word and sentence can be typed on a 2-set keyboard and completes when typed exactly', () => {
    for (const s of BEAUTIFUL_SETS)
      for (const it of beautifulItems(s)) {
        for (const j of disassemble(it.text)) expect(j === ' ' || keyForJamo(j) !== null, `${it.text} ${j}`).toBe(true);
        expect(jamoComplete(currentJamo(it.text, 0, it.text), it.text)).toBe(true);
      }
  });

  it('practice goes word, then its sentence; the word carries the Korean meaning', () => {
    const items = beautifulItems(BEAUTIFUL_SETS[0]);
    expect(items).toHaveLength(BEAUTIFUL_SETS[0].words.length * 2);
    expect(items[0]).toEqual({ text: '윤슬', en: BEAUTIFUL_SETS[0].words[0].en, note: BEAUTIFUL_SETS[0].words[0].ko });
    expect(items[1].text).toBe(BEAUTIFUL_SETS[0].words[0].example);
  });

  it('every set names its source and date', () => {
    for (const s of BEAUTIFUL_SETS) {
      expect(s.source.ko).toContain('StarRoad');
      expect(s.written).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});
