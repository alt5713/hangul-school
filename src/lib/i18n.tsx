import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { loadLang, saveLang } from './storage';
import { JA } from './i18n.ja';
import { ZH } from './i18n.zh';

export { LANGS, HTML_LANG, detectLang, type Lang } from './lang';
import { HTML_LANG, type Lang } from './lang';

/** Japanese / Simplified Chinese text, looked up by the English source string. Missing entries fall back to English. */
const TABLES: Record<'ja' | 'zh', Record<string, string>> = { ja: JA, zh: ZH };

/** Inline pair helper: ko -> ko, en -> en, ja/zh -> table by English text (English if missing). */
export function tr(lang: Lang, en: string, ko: string): string {
  if (lang === 'ko') return ko;
  if (lang === 'en') return en;
  return TABLES[lang][en] ?? en;
}
/** Like tr() for strings with {name} placeholders; the placeholder text is the table key. */
export function trf(lang: Lang, en: string, ko: string, vars: Record<string, string | number>): string {
  return tr(lang, en, ko).replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
}
/** Data pair ({en, ko}, optionally ja/zh) in the UI language. */
export function loc(b: { en: string; ko: string; ja?: string; zh?: string }, lang: Lang): string {
  if (lang === 'ja' || lang === 'zh') return b[lang] ?? TABLES[lang][b.en] ?? b.en;
  return b[lang];
}

const DICT = {
  brand: { en: 'STARROAD', ko: '스타로드' },
  sub: { en: 'Hangul School', ko: '한글 학교' },
  setupTitle: { en: 'Before you type', ko: '시작하기 전에' },
  setupBody: {
    en: 'Switch your computer\'s input language to Korean (Windows: Alt+Shift or Win+Space · Mac: Caps Lock or Ctrl+Space). The practice box accepts Korean input only through your system keyboard.',
    ko: '컴퓨터 입력 언어를 한국어로 바꿔 주세요. (Windows: Alt+Shift 또는 Win+Space · Mac: Caps Lock 또는 Ctrl+Space)',
  },
  typeHere: { en: 'Type here…', ko: '여기에 입력…' },
  accuracy: { en: 'Accuracy', ko: '정확도' },
  time: { en: 'Time', ko: '시간' },
  itemOf: { en: 'Item', ko: '문항' },
  typoHint: { en: 'Not matching. Press Backspace and try again.', ko: '맞지 않아요. 지우고 다시 쳐 보세요.' },
  combo: { en: 'Combo', ko: '콤보' },
  imeTip: { en: 'Keep your input language on Korean. It moves on automatically when you finish.', ko: '입력 언어를 한국어로 두세요. 다 치면 자동으로 다음으로 넘어가요.' },
  done: { en: 'Done!', ko: '완료!' },
  retry: { en: 'Try again', ko: '다시 하기' },
  keyboardTitle: { en: 'Korean keyboard (2-set)', ko: '한글 자판표 (두벌식)' },
  keyboardLead: { en: 'Consonants are on the left hand, vowels on the right. Each colour is one finger.', ko: '자음은 왼손, 모음은 오른손이에요. 색 하나가 손가락 하나예요.' },
  footer: { en: 'A Korean typing practice tool by StarRoad. All practice texts are original.', ko: 'StarRoad가 만든 한글 타자 연습 도구예요. 연습 글은 모두 직접 썼어요.' },
  skip: { en: 'Skip to content', ko: '본문으로 건너뛰기' },
} as const;

export type Key = keyof typeof DICT;

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (k: Key) => string }>({
  lang: 'en',
  setLang: () => {},
  t: (k) => DICT[k].en,
});

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setL] = useState<Lang>(loadLang);
  useEffect(() => {
    document.documentElement.lang = loc(HTML_LANG, lang);
  }, [lang]);
  const setLang = (l: Lang) => {
    setL(l);
    saveLang(l);
    document.documentElement.lang = HTML_LANG[l];
  };
  return <Ctx.Provider value={{ lang, setLang, t: (k) => (lang === 'ja' || lang === 'zh' ? TABLES[lang][DICT[k].en] ?? DICT[k].en : loc(DICT[k], lang)) }}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);
