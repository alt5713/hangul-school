import { beforeEach, describe, expect, it } from 'vitest';
import { STAGES } from '../src/data/stages';

const mem: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => (k in mem ? mem[k] : null),
  setItem: (k: string, v: string) => void (mem[k] = v),
  removeItem: (k: string) => void delete mem[k],
};
const { isStageOpen, saveSettings, markStage, loadDrill } = await import('../src/lib/drill');
const T = await import('../src/lib/trial');

// FAKE codes for tests only. Not production values (those live in the host's env settings).
const CODES = ['test-code-a', 'test-code-b'];
const BEFORE = Date.parse('2026-12-31T12:00:00+09:00');
const AFTER = Date.parse('2027-01-01T00:00:01+09:00');
const u2 = STAGES[1];
const u5 = STAGES[5];

beforeEach(() => { for (const k of Object.keys(mem)) delete mem[k]; });

describe('trial unlock', () => {
  it('normal flow: only stage 1 open', () => {
    expect(isStageOpen({}, STAGES[0])).toBe(true);
    expect(isStageOpen({}, u2)).toBe(false);
  });
  it('valid code before expiry unlocks everything, case/space-insensitive', () => {
    expect(T.startTrial('  TEST-Code-A ', CODES, BEFORE)).toBe('ok');
    expect(T.isTrialActive(BEFORE)).toBe(true);
    expect(isStageOpen({}, u5)).toBe(true);
  });
  it('wrong code, empty env, or expired does not unlock', () => {
    expect(T.startTrial('nope', CODES, BEFORE)).toBe('invalid');
    expect(T.startTrial('test-code-a', [], BEFORE)).toBe('invalid');
    expect(T.startTrial('', CODES, BEFORE)).toBe('invalid');
    expect(T.startTrial('test-code-a', CODES, AFTER)).toBe('expired');
    expect(isStageOpen({}, u2)).toBe(false);
  });
  it('expiry is KST, and a stored flag is switched off after expiry', () => {
    expect(T.isTrialExpired(Date.parse('2026-12-31T23:59:30+09:00'))).toBe(false);
    expect(T.isTrialExpired(Date.parse('2026-12-31T15:00:01Z'))).toBe(true);
    T.startTrial('test-code-a', CODES, BEFORE);
    expect(T.isTrialActive(AFTER)).toBe(false);
    expect(mem['hs.trial.v1']).toBeUndefined();
  });
  it('turning off restores sequential lock and keeps progress', () => {
    markStage(STAGES[0], 99, 99);
    T.startTrial('test-code-b', CODES, BEFORE);
    T.endTrial();
    expect(isStageOpen({}, u5)).toBe(false);
    expect(loadDrill()[STAGES[0].id]?.passed).toBe(true);
  });
  it('is independent of teacher unlockAll', () => {
    saveSettings({ unlockAll: true });
    T.startTrial('test-code-a', CODES, BEFORE);
    T.endTrial();
    expect(isStageOpen({}, u5)).toBe(true);
    saveSettings({ unlockAll: false });
    expect(isStageOpen({}, u5)).toBe(false);
    T.startTrial('test-code-a', CODES, BEFORE);
    saveSettings({ unlockAll: false });
    expect(isStageOpen({}, u5)).toBe(true);
  });
  it('parses trial from search and hash, and cleans the URL', () => {
    expect(T.extractTrialParam('?trial=ABC', '')).toEqual({ code: 'ABC', search: '', hash: '' });
    expect(T.extractTrialParam('', '#/drill?trial=ABC')).toEqual({ code: 'ABC', search: '', hash: '#/drill' });
    expect(T.extractTrialParam('?x=1&trial=a', '#/start?trial=b&y=2#sec')).toEqual({ code: 'a', search: '?x=1', hash: '#/start?y=2#sec' });
    expect(T.extractTrialParam('', '#/drill').code).toBeNull();
  });
});
