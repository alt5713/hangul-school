import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { JA } from '../src/lib/i18n.ja';
import { ZH } from '../src/lib/i18n.zh';
import { GROUPS, STAGES } from '../src/data/stages';
import { KIND_LABEL, LEVEL_LABEL, TEXT_SETS } from '../src/data/texts';
import { FINGERS } from '../src/lib/fingers';
import { BEAUTIFUL_SETS } from '../src/data/beautiful';
import { BADGES } from '../src/lib/game';
import { PLAN_LIST } from '../src/data/plans';

(globalThis as any).localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const { detectLang, tr, trf, loc, LANGS, HTML_LANG } = await import('../src/lib/i18n');

// Every screen's inline L('English', '한국어') / tr(lang, ...) / trf(lang, ...) pairs must be in the ja and zh tables.
const FILES = [
  'pages/Home', 'pages/BeautifulPage', 'pages/DrillPage', 'pages/TextPracticePage', 'pages/RecordsPage', 'pages/GamesPage', 'pages/ClassPage',
  'pages/StartPage', 'pages/ProPage', 'pages/KeyboardPage', 'pages/PrivacyPage', 'components/Practice', 'components/PracticeRunner',
  'components/Keyboard', 'components/Notices', 'components/GameResult', 'components/GameStatus', 'components/LevelCard',
  'components/Layout', 'components/ConsentBanner', 'components/ProBadge', 'components/KeySprint', 'components/WordBalloons', 'components/NextKey',
];
const unq = (lit: string) => lit.slice(1, -1).replace(/\\'/g, "'").replace(/\\"/g, '"');
function inlineStrings() {
  const out: string[] = [];
  for (const f of FILES) {
    const src = readFileSync(`src/${f}.tsx`, 'utf8');
    for (const m of src.matchAll(/\bL\(\s*('(?:[^'\\]|\\.)*')\s*,/g)) out.push(unq(m[1]));
    for (const m of src.matchAll(/\btrf?\(lang,\s*('(?:[^'\\]|\\.)*')\s*,/g)) out.push(unq(m[1]));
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
    ...GROUPS.map((g) => g.title.en),
    ...STAGES.flatMap((s) => [s.title.en, s.tip.en]),
    ...TEXT_SETS.flatMap((t) => [t.title.en, t.source.en]),
    ...Object.values(LEVEL_LABEL).map((b) => b.en),
    ...Object.values(KIND_LABEL).map((b) => b.en),
    ...Object.values(FINGERS).map((f) => f.name.en),
    ...BADGES.flatMap((b) => [b.title.en, b.desc.en]),
    ...BEAUTIFUL_SETS.flatMap((b) => [b.title.en, b.source.en]),
    ...PLAN_LIST.map((p) => p.name.en),
  ];
  it('cover every screen and data string', () => {
    const missingJa = need.filter((k) => !JA[k]);
    const missingZh = need.filter((k) => !ZH[k]);
    expect(missingJa).toEqual([]);
    expect(missingZh).toEqual([]);
    expect(need.length).toBeGreaterThan(200);
  });
  it('hold no leftover entries that no screen uses', () => {
    const used = new Set(need);
    expect(Object.keys(JA).filter((k) => !used.has(k))).toEqual([]);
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
    expect(trf('ja', '{done} of {n} stages passed', '{n}단계 중 {done}단계 통과', { done: 3, n: 16 })).toBe(JA['{done} of {n} stages passed'].replace('{done}', '3').replace('{n}', '16'));
    expect(trf('en', '{done} of {n} stages passed', '{n}단계 중 {done}단계 통과', { done: 3, n: 16 })).toBe('3 of 16 stages passed');
  });
  it('loc picks data text by language with an English fallback', () => {
    const u = GROUPS[0].title;
    expect(loc(u, 'en')).toBe(u.en);
    expect(loc(u, 'ko')).toBe(u.ko);
    expect(loc(u, 'ja')).toBe(JA[u.en]);
    expect(loc(u, 'ja')).not.toBe(u.en);
    expect(loc({ en: 'Zzz', ko: 'ㅋ' }, 'zh')).toBe('Zzz');
  });
  it('lists four languages with html lang tags', () => {
    expect(LANGS).toEqual(['en', 'ko', 'ja', 'zh']);
    expect(HTML_LANG.zh).toBe('zh-Hans');
  });
});
