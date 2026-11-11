import { describe, expect, it } from 'vitest';
import { EXAMPLE_TEXT, cleanForTyping, diffChars, isMostlyKorean, normalizeKo, recognitionMatch, splitKoSentences, weakWords } from '../src/lib/mytext';
import { ROSTER_HEAD, classAverage, rosterToCsv } from '../src/lib/ranking';
import { cpm } from '../src/lib/score';
import { pickKoVoice } from '../src/lib/speak';

describe('splitting pasted Korean', () => {
  it('splits on . ? ! and line breaks, also before closing quotes', () => {
    const s = splitKoSentences('안녕하세요. 저는 학생이에요! 학교에 가요?\n"좋아요." 네, 좋아요.');
    expect(s).toEqual(['안녕하세요.', '저는 학생이에요!', '학교에 가요?', '"좋아요."', '네, 좋아요.']);
  });
  it('NFC-normalises decomposed (NFD) pasted text so jamo comparison matches', () => {
    const nfd = '한글'.normalize('NFD');
    expect(nfd).not.toBe('한글');
    expect(splitKoSentences(nfd)).toEqual(['한글']);
    expect(normalizeKo(nfd)).toBe('한글');
  });
  it('removes emoji and symbols the learner cannot type, and drops lines without Hangul', () => {
    expect(splitKoSentences('오늘 날씨가 좋아요 😀🎵\nhello only')).toEqual(['오늘 날씨가 좋아요']);
    expect(cleanForTyping('가나★다')).toBe('가나다');
  });
  it('wraps a sentence longer than 120 characters at a space and caps the count at 12', () => {
    const long = Array.from({ length: 40 }, () => '한국어').join(' '); // 159 chars
    const out = splitKoSentences(long);
    expect(out.length).toBe(2);
    expect(out.every((x) => Array.from(x).length <= 120)).toBe(true);
    expect(splitKoSentences(Array.from({ length: 30 }, (_, i) => `문장 ${i}번.`).join(' '))).toHaveLength(12);
  });
  it('detects non-Korean text and keeps the example text splittable', () => {
    expect(isMostlyKorean('Hello world')).toBe(false);
    expect(isMostlyKorean('한국어를 공부해요'.normalize('NFD'))).toBe(true); // decomposed paste
    expect(isMostlyKorean('안녕하세요 hello')).toBe(true);
    expect(splitKoSentences(EXAMPLE_TEXT)).toHaveLength(4);
  });
});

describe('dictation diff', () => {
  it('marks correct, wrong and missing characters and counts the ratio', () => {
    const d = diffChars('저는 학생이에요', '저는 학생이예요');
    expect(d.chars.filter((c) => c.status === 'wrong').map((c) => c.ch)).toEqual(['에']);
    expect(d.ratio).toBeGreaterThan(85);
    const m = diffChars('오늘 학교에 가요', '오늘 학교 가요');
    expect(m.chars.filter((c) => c.status === 'missing').map((c) => c.ch)).toEqual(['에']);
    expect(diffChars('같아요', '같아요').ratio).toBe(100);
  });
  it('lists the words to practise again', () => {
    expect(weakWords('저는 학생이에요', '저는 학샹이에요')).toEqual(['학생이에요']);
    expect(weakWords('저는 학생이에요', '저는 학생이에요')).toEqual([]);
  });
});

describe('recognition match (not a pronunciation score)', () => {
  it('ignores spaces and punctuation and is 100 for the same text', () => {
    expect(recognitionMatch('안녕하세요, 반갑습니다.', '안녕하세요 반갑습니다')).toBe(100);
    expect(recognitionMatch('안녕하세요', '')).toBe(0);
    const p = recognitionMatch('안녕하세요', '안녕하세');
    expect(p).toBeGreaterThan(70);
    expect(p).toBeLessThan(100);
  });
});

describe('typing speed unit and class CSV', () => {
  it('cpm is jamo per minute with the same minimum duration as WPM', () => {
    expect(cpm(60, 60)).toBe(60);
    expect(cpm(10, 1)).toBe(200); // 3 s minimum
  });
  it('roster CSV has no email or uid, neutralises formulas and carries cpm = WPM x 5', () => {
    const rows = [{ uid: 'u-secret-1', nickname: '=Hacker, Kim', xp: 120, level: 2, bestSpeed: 10.5, avgAccuracy: 92, rounds: 4, weeklyXp: 30, weekKey: '2026-W46', hidden: false, lastActiveMs: Date.UTC(2026, 10, 10) }];
    const csv = rosterToCsv(rows, '2026-W46').split('\n');
    expect(csv[0]).toBe(ROSTER_HEAD.join(','));
    expect(csv[1]).toContain(`"'=Hacker, Kim"`);
    expect(csv[1]).toContain(',52.5,');
    expect(csv.join('\n')).not.toContain('u-secret-1');
    expect(csv.join('\n').toLowerCase()).not.toContain('email');
  });
});

describe('voice choice', () => {
  const v = (name: string, local: boolean) => ({ name, lang: 'ko-KR', localService: local }) as SpeechSynthesisVoice;
  it('prefers natural voices, and the local-only pool never contains a network voice', () => {
    const all = [v('Basic', true), v('Google 한국어', false)];
    expect(pickKoVoice(all)?.name).toBe('Google 한국어');
    expect(pickKoVoice(all.filter((x) => x.localService))?.name).toBe('Basic');
    expect(pickKoVoice([])).toBeNull();
  });
});

describe('class average', () => {
  const m = (uid: string, speed: number, acc: number, hidden = false) => ({ uid, nickname: uid, xp: 10, level: 1, bestSpeed: speed, avgAccuracy: acc, rounds: 1, weeklyXp: 0, weekKey: '', hidden });
  it('leaves hidden students out for students and counts everyone for the teacher', () => {
    const rows = [m('a', 10, 90), m('b', 20, 80), m('c', 60, 100, true)];
    expect(classAverage(rows, { includeHidden: false })).toMatchObject({ n: 2, bestSpeed: 15, avgAccuracy: 85 });
    expect(classAverage(rows, { includeHidden: true }).n).toBe(3);
    expect(classAverage([], { includeHidden: true }).n).toBe(0);
  });
});
