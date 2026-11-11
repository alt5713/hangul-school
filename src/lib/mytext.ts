/** "My Text" helpers (pure): normalise pasted Korean, split into sentences, dictation diff, recognition match. */

export const MAX_SENTENCES = 12;
export const MAX_SENTENCE_CHARS = 120;

export const normalizeKo = (s: string) =>
  s.normalize('NFC').replace(/\r\n?/g, '\n').replace(/[​-‍﻿]/g, '').trim();

/** Keep only what a learner can type on a Korean keyboard: Hangul, Latin, digits, spaces and common punctuation. */
export const cleanForTyping = (s: string) => s.replace(/[^ㄱ-ㆎ가-힣A-Za-z0-9 .,!?'"~:;()\-·…]/g, '').replace(/[ \t]+/g, ' ').trim();

export function hangulRatio(s: string) {
  const letters = Array.from(s.normalize('NFC')).filter((c) => /[\p{L}]/u.test(c));
  if (!letters.length) return 0;
  return letters.filter((c) => /[ㄱ-ㆎ가-힣]/.test(c)).length / letters.length;
}
export const isMostlyKorean = (s: string) => hangulRatio(s) >= 0.5;

function wrapLong(s: string, max: number): string[] {
  const out: string[] = [];
  let rest = s;
  while (Array.from(rest).length > max) {
    const chars = Array.from(rest);
    const head = chars.slice(0, max).join('');
    const cut = head.lastIndexOf(' ');
    const at = cut > max * 0.4 ? cut : head.length;
    out.push(rest.slice(0, at).trim());
    rest = rest.slice(at).trim();
  }
  if (rest) out.push(rest);
  return out;
}

/** NFC, line breaks and sentence-ending punctuation (also before closing quotes) split sentences; very long ones wrap at a space. */
export function splitKoSentences(text: string, maxSentences = MAX_SENTENCES, maxChars = MAX_SENTENCE_CHARS): string[] {
  const raw = normalizeKo(text)
    .split(/\n+|(?<=[.!?。！？…]+["'”’」』)]*)\s+/)
    .map(cleanForTyping)
    .filter((s) => /[ㄱ-ㆎ가-힣]/.test(s));
  return raw.flatMap((s) => wrapLong(s, maxChars)).slice(0, maxSentences);
}

export interface DiffChar { ch: string; status: 'ok' | 'wrong' | 'missing' }
export interface Diff { chars: DiffChar[]; extra: string[]; correct: number; total: number; ratio: number }

/** Character-level comparison of what was typed against the original (LCS alignment; spaces ignored at the ends). */
export function diffChars(target: string, typed: string): Diff {
  const a = Array.from(normalizeKo(target));
  const b = Array.from(normalizeKo(typed));
  const n = a.length, m = b.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const chars: DiffChar[] = [];
  const extra: string[] = [];
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) { chars.push({ ch: a[i], status: 'ok' }); i++; j++; }
    else if (j < m && (i >= n || dp[i][j + 1] >= dp[i + 1][j])) { extra.push(b[j]); j++; }
    else { chars.push({ ch: a[i], status: 'missing' }); i++; }
  }
  // a missing target char that sits next to an extra typed char is a substitution, not an omission
  if (extra.length) {
    let k = extra.length;
    for (const c of chars) if (k > 0 && c.status === 'missing') { c.status = 'wrong'; k--; }
  }
  const correct = chars.filter((c) => c.status === 'ok').length;
  const total = Math.max(n, 1);
  return { chars, extra, correct, total: n, ratio: Math.round((correct / Math.max(total, m, 1)) * 1000) / 10 };
}

/** Target words that contain at least one wrong or missing character (to practise again). */
export function weakWords(target: string, typed: string): string[] {
  const d = diffChars(target, typed);
  const out: string[] = [];
  let pos = 0;
  for (const w of normalizeKo(target).split(' ')) {
    const slice = d.chars.slice(pos, pos + Array.from(w).length);
    if (slice.some((c) => c.status !== 'ok')) out.push(w);
    pos += Array.from(w).length + 1; // the space
  }
  return out.filter(Boolean);
}

const strip = (s: string) => Array.from(normalizeKo(s).replace(/[\s.,!?'"~:;()\-·…]/g, ''));

/** How much of the target the speech recogniser heard, 0-100. This is NOT a pronunciation score. */
export function recognitionMatch(target: string, recognized: string): number {
  const a = strip(target), b = strip(recognized);
  if (!a.length) return 0;
  const dp: number[][] = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  return Math.round((dp[0][0] / Math.max(a.length, b.length)) * 100);
}

/** Example sentences (made up for this app, shown as example data). */
export const EXAMPLE_TEXT = '오늘은 학교에 일찍 갔어요. 친구와 같이 도서관에서 공부했어요. 점심에는 김밥을 먹었어요. 저녁에는 집에서 한국어 숙제를 했어요.';
