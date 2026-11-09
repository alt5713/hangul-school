import { UNITS, sylItems, vowelSound } from '../data/curriculum';
import { JAMO_NAMES } from './jamo';

/** Every text the app can speak from a fixed list (letter names, syllables, words, sentences). */
export function allAudioTexts(): string[] {
  const set = new Set<string>();
  for (const v of Object.values(JAMO_NAMES)) set.add(v.ko);
  for (const u of UNITS) {
    for (const l of u.letters ?? []) {
      const s = vowelSound(l);
      if (s) set.add(s);
    }
    for (const s of sylItems(u)) set.add(s.text);
    for (const w of u.words) set.add(w.text);
  }
  return [...set].map((t) => t.trim()).filter(Boolean).sort();
}

export type AudioManifest = { version: 1; voice?: string; files: Record<string, string> };

export const fileFor = (m: AudioManifest | null, text: string) => m?.files[text.trim()] ?? null;
