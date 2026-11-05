import { describe, it, expect } from 'vitest';
import { UNITS, itemsFor, learnedLetters, quizPool, stepsOf, sylItems } from '../src/data/curriculum';
import { disassemble } from '../src/lib/jamo';

describe('curriculum', () => {
  it('has unique, ordered unit ids', () => {
    const ids = UNITS.map((u) => u.id);
    expect(new Set(ids).size).toBe(ids.length);
    UNITS.forEach((u, i) => expect(u.no).toBe(i + 1));
  });

  it('Level 1 only uses letters already introduced', () => {
    for (const u of UNITS.filter((x) => x.level === 1)) {
      const learned = learnedLetters(u);
      const texts = [...sylItems(u), ...u.words].map((i) => i.text);
      for (const t of texts) {
        const missing = disassemble(t.replace(/\s/g, '')).filter((j) => !learned.has(j));
        expect(missing, `${u.id} "${t}"`).toEqual([]);
      }
    }
  });

  it('every unit has enough material for a 4-option quiz', () => {
    for (const u of UNITS) {
      const distinct = new Set(quizPool(u).map((i) => i.text));
      expect(distinct.size, u.id).toBeGreaterThanOrEqual(5);
    }
  });

  it('every item is Hangul with no typing-hostile punctuation', () => {
    for (const u of UNITS)
      for (const i of [...sylItems(u), ...u.words]) {
        expect(i.text, u.id).toMatch(/^[가-힣 ]+$/);
        if (u.level > 1) expect(i.en, `${u.id} ${i.text}`).toBeTruthy();
      }
  });

  it('every step has items or a page', () => {
    for (const u of UNITS)
      for (const s of stepsOf(u))
        if (['keys', 'syl', 'words', 'test'].includes(s)) expect(itemsFor(u, s).length, `${u.id}/${s}`).toBeGreaterThan(0);
  });
});
