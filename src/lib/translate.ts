/**
 * Translate learner text into Korean.
 *
 * Default: MyMemory public API (free, no key, called straight from the browser, small daily quota).
 * Production: set VITE_TRANSLATE_ENDPOINT to your own proxy (e.g. a Firebase Function in front of Claude or
 * Google Translate). Contract: POST {text, from} -> {text}.
 */
export const SOURCE_LANGS: { code: string; label: string }[] = [
  { code: 'auto', label: 'Auto-detect' },
  { code: 'en', label: 'English' },
  { code: 'ja', label: '日本語' },
  { code: 'zh-CN', label: '中文 (简体)' },
  { code: 'zh-TW', label: '中文 (繁體)' },
  { code: 'vi', label: 'Tiếng Việt' },
  { code: 'th', label: 'ไทย' },
  { code: 'id', label: 'Bahasa Indonesia' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },
  { code: 'pt', label: 'Português' },
  { code: 'ru', label: 'Русский' },
  { code: 'ar', label: 'العربية' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'mn', label: 'Монгол' },
];

export const MAX_SENTENCES = 6;
export const MAX_CHARS = 140;

export class TranslateError extends Error {
  constructor(public kind: 'network' | 'quota' | 'empty' | 'config', message: string) {
    super(message);
  }
}

/** Split learner input into sentences (by line or sentence-ending punctuation). */
export function splitSentences(text: string): string[] {
  return text
    .split(/\n+|(?<=[.!?。！？])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, MAX_SENTENCES)
    .map((s) => s.slice(0, MAX_CHARS));
}

function decodeEntities(s: string) {
  return s.replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}

export const hasHangul = (s: string) => /[가-힣]/.test(s);

async function fetchWithTimeout(url: string, init?: RequestInit, ms = 10000) {
  const ctl = new AbortController();
  const id = setTimeout(() => ctl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctl.signal });
  } finally {
    clearTimeout(id);
  }
}

async function translateOne(text: string, from: string): Promise<string> {
  const endpoint = import.meta.env.VITE_TRANSLATE_ENDPOINT as string | undefined;
  try {
    if (endpoint) {
      const r = await fetchWithTimeout(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, from }),
      });
      if (!r.ok) throw new TranslateError('network', `HTTP ${r.status}`);
      const j = (await r.json()) as { text?: string };
      return (j.text ?? '').trim();
    }
    const pair = `${from === 'auto' ? 'Autodetect' : from}|ko`;
    const r = await fetchWithTimeout(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(pair)}`
    );
    if (r.status === 429) throw new TranslateError('quota', 'quota');
    if (!r.ok) throw new TranslateError('network', `HTTP ${r.status}`);
    const j = (await r.json()) as { responseStatus?: number | string; responseData?: { translatedText?: string } };
    if (String(j.responseStatus) === '429') throw new TranslateError('quota', 'quota');
    return decodeEntities((j.responseData?.translatedText ?? '').trim());
  } catch (e) {
    if (e instanceof TranslateError) throw e;
    throw new TranslateError('network', String(e));
  }
}

/** Returns one Korean string per input sentence. Throws TranslateError. */
export async function translateToKorean(text: string, from: string): Promise<{ source: string; ko: string }[]> {
  const sentences = splitSentences(text);
  if (sentences.length === 0) throw new TranslateError('empty', 'empty');
  const out: { source: string; ko: string }[] = [];
  for (const s of sentences) {
    // Text that is already Korean needs no translation.
    const ko = hasHangul(s) ? s : await translateOne(s, from);
    if (!hasHangul(ko)) throw new TranslateError('empty', 'no hangul in result');
    out.push({ source: s, ko });
  }
  return out;
}

/** Language options for showing a Korean line in the learner's own language (everything except auto-detect). */
export const TARGET_LANGS = SOURCE_LANGS.filter((l) => l.code !== 'auto');

/** Translate one Korean line into the learner's language (same endpoint contract, `to` instead of `from`). */
export async function translateFromKorean(text: string, to: string): Promise<string> {
  const endpoint = import.meta.env.VITE_TRANSLATE_ENDPOINT as string | undefined;
  try {
    if (endpoint) {
      const r = await fetchWithTimeout(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, from: 'ko', to }),
      });
      if (!r.ok) throw new TranslateError('network', `HTTP ${r.status}`);
      return (((await r.json()) as { text?: string }).text ?? '').trim();
    }
    const r = await fetchWithTimeout(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(`ko|${to}`)}`
    );
    if (r.status === 429) throw new TranslateError('quota', 'quota');
    if (!r.ok) throw new TranslateError('network', `HTTP ${r.status}`);
    const j = (await r.json()) as { responseStatus?: number | string; responseData?: { translatedText?: string } };
    if (String(j.responseStatus) === '429') throw new TranslateError('quota', 'quota');
    return decodeEntities((j.responseData?.translatedText ?? '').trim());
  } catch (e) {
    if (e instanceof TranslateError) throw e;
    throw new TranslateError('network', String(e));
  }
}
