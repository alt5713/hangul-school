import { describe, expect, it } from 'vitest';
import { UNITS } from '../src/data/curriculum';
import { allAudioTexts, fileFor } from '../src/lib/audioTexts';

describe('audio texts', () => {
  it('covers every unit word and has no blanks or duplicates', () => {
    const all = allAudioTexts();
    expect(all.length).toBeGreaterThan(200);
    expect(new Set(all).size).toBe(all.length);
    for (const u of UNITS) for (const w of u.words) expect(all).toContain(w.text.trim());
  });
  it('looks files up by text and falls back to null', () => {
    const m = { version: 1 as const, files: { 가: 'a.mp3' } };
    expect(fileFor(m, '가')).toBe('a.mp3');
    expect(fileFor(m, '나')).toBeNull();
    expect(fileFor(null, '가')).toBeNull();
  });
});
