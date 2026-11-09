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

export async function speak(text: string) {
  try {
    await loadManifest();
    const file = fileFor(manifest, text);
    if (file) {
      current?.pause();
      const a = new Audio(`audio/${file}`);
      current = a;
      try {
        await a.play();
        return;
      } catch {
        /* fall back to the browser voice */
      }
    }
  } catch {
    /* ignore */
  }
  speakBrowser(text);
}

function speakBrowser(text: string) {
  try {
    if (!('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    const go = () => {
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR';
      const v = pickKoVoice();
      if (v) u.voice = v;
      u.rate = 0.85;
      synth.speak(u);
    };
    // Voices load asynchronously in some browsers; wait once if the list is still empty.
    if (!synth.getVoices().length) {
      synth.addEventListener('voiceschanged', go, { once: true });
      return;
    }
    go();
  } catch {
    /* ignore */
  }
}
