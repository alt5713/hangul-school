import { beforeEach, describe, expect, it } from 'vitest';
import { UNITS } from '../src/data/curriculum';

const mem: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => (k in mem ? mem[k] : null),
  setItem: (k: string, v: string) => void (mem[k] = v),
  removeItem: (k: string) => void delete mem[k],
};
const { isUnlocked, saveSettings, markStep, loadProgress } = await import('../src/lib/progress');
const T = await import('../src/lib/trial');

// FAKE codes for tests only. Not production values (those live in the host's env settings).
const CODES = ['test-code-a', 'test-code-b'];
const BEFORE = Date.parse('2026-12-31T12:00:00+09:00');
const AFTER = Date.parse('2027-01-01T00:00:01+09:00');
const u2 = UNITS[1];
const u5 = UNITS[5];

beforeEach(() => { for (const k of Object.keys(mem)) delete mem[k]; });

describe('trial unlock', () => {
  it('normal flow: only unit 1 open', () => {
    expect(isUnlocked({}, UNITS[0])).toBe(true);
    expect(isUnlocked({}, u2)).toBe(false);
  });
  it('valid code before expiry unlocks everything, case/space-insensitive', () => {
    expect(T.startTrial('  TEST-Code-A ', CODES, BEFORE)).toBe('ok');
    expect(T.isTrialActive(BEFORE)).toBe(true);
    expect(isUnlocked({}, u5)).toBe(true);
  });
  it('wrong code, empty env, or expired does not unlock', () => {
    expect(T.startTrial('nope', CODES, BEFORE)).toBe('invalid');
    expect(T.startTrial('test-code-a', [], BEFORE)).toBe('invalid');
    expect(T.startTrial('', CODES, BEFORE)).toBe('invalid');
    expect(T.startTrial('test-code-a', CODES, AFTER)).toBe('expired');
    expect(isUnlocked({}, u2)).toBe(false);
  });
  it('expiry is KST, and a stored flag is switched off after expiry', () => {
    expect(T.isTrialExpired(Date.parse('2026-12-31T23:59:30+09:00'))).toBe(false);
    expect(T.isTrialExpired(Date.parse('2026-12-31T15:00:01Z'))).toBe(true);
    T.startTrial('test-code-a', CODES, BEFORE);
    expect(T.isTrialActive(AFTER)).toBe(false);
    expect(mem['hs.trial.v1']).toBeUndefined();
  });
  it('turning off restores sequential lock and keeps progress', () => {
    markStep(UNITS[0].id, 'test', 90, true);
    T.startTrial('test-code-b', CODES, BEFORE);
    T.endTrial();
    expect(isUnlocked({}, u5)).toBe(false);
    expect(loadProgress()[UNITS[0].id]?.test?.pass).toBe(true);
  });
  it('is independent of teacher unlockAll', () => {
    saveSettings({ unlockAll: true });
    T.startTrial('test-code-a', CODES, BEFORE);
    T.endTrial();
    expect(isUnlocked({}, u5)).toBe(true);
    saveSettings({ unlockAll: false });
    expect(isUnlocked({}, u5)).toBe(false);
    T.startTrial('test-code-a', CODES, BEFORE);
    saveSettings({ unlockAll: false });
    expect(isUnlocked({}, u5)).toBe(true);
  });
  it('parses trial from search and hash, and cleans the URL', () => {
    expect(T.extractTrialParam('?trial=ABC', '')).toEqual({ code: 'ABC', search: '', hash: '' });
    expect(T.extractTrialParam('', '#/course?trial=ABC')).toEqual({ code: 'ABC', search: '', hash: '#/course' });
    expect(T.extractTrialParam('?x=1&trial=a', '#/start?trial=b&y=2#sec')).toEqual({ code: 'a', search: '?x=1', hash: '#/start?y=2#sec' });
    expect(T.extractTrialParam('', '#/course').code).toBeNull();
  });
});
