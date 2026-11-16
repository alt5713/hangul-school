import { beforeEach, describe, expect, it } from 'vitest';

const mem: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => (k in mem ? mem[k] : null),
  setItem: (k: string, v: string) => void (mem[k] = v),
  removeItem: (k: string) => void delete mem[k],
};
const S = await import('../src/lib/sound');

beforeEach(() => { for (const k of Object.keys(mem)) delete mem[k]; });

describe('typing sound', () => {
  it('defaults to on, medium volume, and survives bad stored data', () => {
    expect(S.loadSoundSettings()).toEqual({ on: true, volume: 0.5, errors: true });
    mem['hs.sound.v1'] = '{not json';
    expect(S.loadSoundSettings().on).toBe(true);
    mem['hs.sound.v1'] = JSON.stringify({ on: false, volume: 9 });
    expect(S.loadSoundSettings()).toEqual({ on: false, volume: 0.5, errors: true });
  });
  it('saves the toggle under hs.sound.v1', () => {
    S.updateSound({ on: false });
    expect(JSON.parse(mem['hs.sound.v1']).on).toBe(false);
    S.updateSound({ on: true });
  });
  it('one sound per key: no repeat, shortcuts, modifiers or navigation', () => {
    expect(S.kindForKey({ key: 'a' })).toBe('key');
    expect(S.kindForKey({ key: 'Process' })).toBe('key'); // IME composition
    expect(S.kindForKey({ key: ' ' })).toBe('space');
    expect(S.kindForKey({ key: 'Enter' })).toBe('space');
    expect(S.kindForKey({ key: 'a', repeat: true })).toBeNull();
    expect(S.kindForKey({ key: 'c', ctrlKey: true })).toBeNull();
    expect(S.kindForKey({ key: 'Shift' })).toBeNull();
    expect(S.kindForKey({ key: 'ArrowLeft' })).toBeNull();
    expect(S.kindForKey({ key: 'F5' })).toBeNull();
  });
  it('stays silent without Web Audio (no throw)', () => {
    expect(() => { S.ensureAudio(); S.playTypingSound('key'); S.playTypingSound('error'); }).not.toThrow();
  });
});
