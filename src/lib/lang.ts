export type Lang = 'en' | 'ko' | 'ja' | 'zh';
export const LANGS: Lang[] = ['en', 'ko', 'ja', 'zh'];

/** The first-visit language from the browser's language list. */
export function detectLang(languages: readonly string[] | undefined): Lang {
  for (const l of languages ?? []) {
    const c = l.toLowerCase();
    if (c.startsWith('ko')) return 'ko';
    if (c.startsWith('ja')) return 'ja';
    if (c.startsWith('zh')) return 'zh';
    if (c.startsWith('en')) return 'en';
  }
  return 'en';
}


/** Document language tag per UI language (zh is Simplified). */
export const HTML_LANG: Record<Lang, string> = { en: 'en', ko: 'ko', ja: 'ja', zh: 'zh-Hans' };
