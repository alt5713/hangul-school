import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { JA } from '../src/lib/i18n.ja';
import { ZH } from '../src/lib/i18n.zh';
import { LEVELS, STEP_TITLES, UNITS, stepTitle } from '../src/data/curriculum';

(globalThis as any).localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const { detectLang, tr, trf, loc, LANGS, HTML_LANG } = await import('../src/lib/i18n');

// Files whose inline L('English', '한국어') pairs are translated in phase 1.
const PHASE1 = [
  'pages/Home', 'pages/CoursePage', 'pages/UnitPage', 'pages/StepPage', 'components/PracticeRunner', 'components/Quiz',
  'components/LearnStep', 'components/Notices', 'components/GameResult', 'components/LevelCard', 'components/Layout',
];
const unq = (lit: string) => lit.slice(1, -1).replace(/\\'/g, "'").replace(/\\"/g, '"');
function inlineStrings() {
  const out: string[] = [];
  for (const f of PHASE1) {
    const src = readFileSync(`src/${f}.tsx`, 'utf8');
    for (const m of src.matchAll(/\bL\(\s*('(?:[^'\\]|\\.)*')\s*,/g)) out.push(unq(m[1]));
    for (const m of src.matchAll(/trf\(lang,\s*('(?:[^'\\]|\\.)*')\s*,/g)) out.push(unq(m[1]));
  }
  return out;
}
function dictStrings() {
  const src = readFileSync('src/lib/i18n.tsx', 'utf8');
  return [...src.matchAll(/\ben: ('(?:[^'\\]|\\.)*')/g)].map((m) => unq(m[1]));
}

describe('ja / zh tables', () => {
  const need = [
    ...inlineStrings(),
    ...dictStrings(),
    ...LEVELS.flatMap((l) => [l.title.en, l.desc.en]),
    ...UNITS.flatMap((u) => [u.title.en, u.goal.en]),
    ...Object.values(STEP_TITLES).map((b) => b.en),
    ...UNITS.flatMap((u) => Object.keys(STEP_TITLES).map((k) => stepTitle(u, k as keyof typeof STEP_TITLES).en)),
  ];
  it('cover every phase-1 string', () => {
    const missingJa = need.filter((k) => !JA[k]);
    const missingZh = need.filter((k) => !ZH[k]);
    expect(missingJa).toEqual([]);
    expect(missingZh).toEqual([]);
    expect(need.length).toBeGreaterThan(200);
  });
  it('keep {placeholders} identical to the English key', () => {
    const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',');
    for (const k of Object.keys(JA)) {
      expect(ph(JA[k]), `ja: ${k}`).toBe(ph(k));
      expect(ph(ZH[k]), `zh: ${k}`).toBe(ph(k));
    }
  });
  it('have no empty values, and the same keys in both languages', () => {
    expect(Object.keys(JA).sort()).toEqual(Object.keys(ZH).sort());
    for (const v of [...Object.values(JA), ...Object.values(ZH)]) expect(v.trim().length).toBeGreaterThan(0);
  });
  it('use Japanese kana in ja and no kana in zh (catches swapped columns)', () => {
    const kana = /[぀-ヿ]/;
    const sample = Object.keys(JA).filter((k) => /[A-Za-z]{6,}/.test(k) && k.length > 25);
    for (const k of sample) {
      expect(kana.test(JA[k]), `ja has kana: ${k}`).toBe(true);
      expect(kana.test(ZH[k]), `zh has no kana: ${k}`).toBe(false);
    }
  });
});

describe('language helpers', () => {
  it('detects the first supported browser language', () => {
    expect(detectLang(['ja-JP', 'en'])).toBe('ja');
    expect(detectLang(['zh-CN'])).toBe('zh');
    expect(detectLang(['zh-TW'])).toBe('zh');
    expect(detectLang(['ko-KR'])).toBe('ko');
    expect(detectLang(['fr-FR', 'en-US'])).toBe('en');
    expect(detectLang(['fr-FR'])).toBe('en');
    expect(detectLang(undefined)).toBe('en');
  });
  it('tr: ko/en direct, ja/zh from the table, English when missing', () => {
    expect(tr('ko', 'Home', '홈')).toBe('홈');
    expect(tr('en', 'Home', '홈')).toBe('Home');
    expect(tr('ja', 'Home', '홈')).toBe('ホーム');
    expect(tr('zh', 'Home', '홈')).toBe('首页');
    expect(tr('ja', 'Not in the table', '표에 없음')).toBe('Not in the table');
  });
  it('trf fills placeholders after translating', () => {
    expect(trf('ja', '{done} of {n} units complete', '{n}개 중 {done}개 완료', { done: 3, n: 23 })).toBe('23ユニット中3ユニット完了');
    expect(trf('en', '{done} of {n} units complete', '{n}개 중 {done}개 완료', { done: 3, n: 23 })).toBe('3 of 23 units complete');
  });
  it('loc picks data text by language with an English fallback', () => {
    const u = UNITS[0].title;
    expect(loc(u, 'en')).toBe(u.en);
    expect(loc(u, 'ko')).toBe(u.ko);
    expect(loc(u, 'ja')).toBe('基本母音');
    expect(loc({ en: 'Zzz', ko: 'ㅋ' }, 'zh')).toBe('Zzz');
  });
  it('lists four languages with html lang tags', () => {
    expect(LANGS).toEqual(['en', 'ko', 'ja', 'zh']);
    expect(HTML_LANG.zh).toBe('zh-Hans');
  });
});
