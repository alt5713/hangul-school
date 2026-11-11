import { fileFor, type AudioManifest } from './audioTexts';

/**
 * Browser text-to-speech (optional; silently does nothing if unavailable).
 * Quality depends on the voices installed on the learner's device, so we pick a Korean voice explicitly
 * instead of letting the browser fall back to a default (often English) voice that mangles Korean.
 */
const NATURAL = /natural|neural|online|premium|enhanced|google|yuna|sun-?hi|in-?joon|hyunsu|heami/i;

export function koVoices(): SpeechSynthesisVoice[] {
  try {
    return window.speechSynthesis.getVoices().filter((v) => /^ko([-_]|$)/i.test(v.lang));
  } catch {
    return [];
  }
}

/** Best available Korean voice: natural/neural first, then any Korean voice, else null. */
export function pickKoVoice(voices: SpeechSynthesisVoice[] = koVoices()): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  return voices.find((v) => NATURAL.test(v.name)) ?? voices.find((v) => v.localService === false) ?? voices[0];
}

export const hasKoVoice = () => koVoices().length > 0;

let manifest: AudioManifest | null = null;
let manifestLoad: Promise<void> | null = null;
let current: HTMLAudioElement | null = null;

/** Optional pre-recorded/generated audio (public/audio/manifest.json). Missing manifest = browser voice only. */
function loadManifest() {
  manifestLoad ??= fetch('audio/manifest.json')
    .then((r) => (r.ok ? r.json() : null))
    .then((m) => {
      if (m && m.version === 1 && m.files) manifest = m as AudioManifest;
    })
    .catch(() => undefined);
  return manifestLoad;
}

export interface SpeakOptions {
  /** Speech rate, 0.5-1.5 (default 0.85). */
  rate?: number;
  /** Only use voices that run on this device (no text leaves the device). */
  localOnly?: boolean;
}

/** Local (on-device) Korean voices only. */
export const localKoVoices = () => koVoices().filter((v) => v.localService);
export const hasLocalKoVoice = () => localKoVoices().length > 0;

/** Returns what happened so the UI can explain a silent result. */
export async function speak(text: string, opts: SpeakOptions = {}): Promise<'file' | 'voice' | 'none'> {
  try {
    await loadManifest();
    const file = fileFor(manifest, text);
    if (file) {
      current?.pause();
      const a = new Audio(`audio/${file}`);
      a.playbackRate = Math.min(1.5, Math.max(0.5, (opts.rate ?? 0.85) / 0.85));
      current = a;
      try {
        await a.play();
        return 'file';
      } catch {
        /* fall back to the browser voice */
      }
    }
  } catch {
    /* ignore */
  }
  return (await speakBrowser(text, opts)) ? 'voice' : 'none';
}

function speakBrowser(text: string, opts: SpeakOptions): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      if (!('speechSynthesis' in window)) return resolve(false);
      const synth = window.speechSynthesis;
      const go = () => {
        const pool = opts.localOnly ? localKoVoices() : koVoices();
        const v = pickKoVoice(pool);
        if (opts.localOnly && !v) return resolve(false);
        synth.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'ko-KR';
        if (v) u.voice = v;
        u.rate = Math.min(1.5, Math.max(0.5, opts.rate ?? 0.85));
        synth.speak(u);
        resolve(true);
      };
      // Voices load asynchronously in some browsers; wait once if the list is still empty.
      if (!synth.getVoices().length) {
        let done = false;
        const once = () => { if (!done) { done = true; go(); } };
        synth.addEventListener('voiceschanged', once, { once: true });
        setTimeout(() => { if (!done) { done = true; resolve(false); } }, 1500);
        return;
      }
      go();
    } catch {
      resolve(false);
    }
  });
}
