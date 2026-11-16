// Typing sounds, synthesized with Web Audio (noise burst + click + a low "thock"). No audio files, no licences.
// Everything fails silently: no AudioContext, blocked autoplay, or any thrown error just means no sound.
const KS = 'hs.sound.v1';

export interface SoundSettings {
  on: boolean;
  /** 0..1, default medium. */
  volume: number;
  /** Short dull sound on a wrong key. */
  errors: boolean;
}
export type SoundKind = 'key' | 'space' | 'error';

export const DEFAULT_SOUND: SoundSettings = { on: true, volume: 0.5, errors: true };

export function loadSoundSettings(): SoundSettings {
  try {
    const r = JSON.parse(localStorage.getItem(KS) ?? 'null');
    if (!r || typeof r !== 'object') return { ...DEFAULT_SOUND };
    return {
      on: typeof r.on === 'boolean' ? r.on : DEFAULT_SOUND.on,
      volume: typeof r.volume === 'number' && r.volume >= 0 && r.volume <= 1 ? r.volume : DEFAULT_SOUND.volume,
      errors: typeof r.errors === 'boolean' ? r.errors : DEFAULT_SOUND.errors,
    };
  } catch {
    return { ...DEFAULT_SOUND };
  }
}
export function saveSoundSettings(s: SoundSettings) {
  try {
    localStorage.setItem(KS, JSON.stringify(s));
  } catch {
    /* storage unavailable */
  }
}

const IGNORED_KEYS = new Set([
  'Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'CapsLock', 'NumLock', 'Tab', 'Escape', 'Dead',
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown', 'Insert', 'Delete',
  'ContextMenu', 'HangulMode', 'HanjaMode', 'KanaMode', 'Convert', 'NonConvert', 'Compose',
]);
export interface KeyLike {
  key: string;
  repeat?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
}
/** Which sound a keydown should make, or null for none (held-down repeat, shortcuts, modifiers, navigation).
 *  During IME composition browsers report key "Process" (or "Unidentified"): that is still one physical key. */
export function kindForKey(e: KeyLike): SoundKind | null {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return null;
  if (IGNORED_KEYS.has(e.key) || /^F\d{1,2}$/.test(e.key)) return null;
  return e.key === ' ' || e.key === 'Enter' ? 'space' : 'key';
}

let settings: SoundSettings | null = null;
export const getSound = () => (settings ??= loadSoundSettings());
export function updateSound(patch: Partial<SoundSettings>) {
  settings = { ...getSound(), ...patch };
  saveSoundSettings(settings);
  return settings;
}

let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

/** Create/resume the AudioContext. Call from a user gesture (key press, tap); safe to call repeatedly. */
export function ensureAudio() {
  try {
    if (!ctx) {
      const AC = (globalThis as any).AudioContext ?? (globalThis as any).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC() as AudioContext;
    }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
    if (!noise) {
      const len = Math.floor(ctx.sampleRate * 0.06);
      noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    return ctx;
  } catch {
    return null;
  }
}

const jitter = (base: number, pct: number) => base * (1 + (Math.random() * 2 - 1) * pct);

/** Play one sound. Each call builds its own short-lived nodes, so fast typing never cuts earlier sounds off. */
export function playTypingSound(kind: SoundKind) {
  try {
    const s = getSound();
    if (!s.on || s.volume <= 0 || (kind === 'error' && !s.errors)) return;
    const c = ensureAudio();
    if (!c || !noise || c.state === 'closed') return;
    const t = c.currentTime;
    const vol = Math.min(1, s.volume) * jitter(1, 0.15) * (kind === 'error' ? 0.7 : 1);

    const out = c.createGain();
    out.gain.value = vol * 0.8;
    out.connect(c.destination);

    // Noise burst: the "tak" of the switch.
    const n = c.createBufferSource();
    n.buffer = noise;
    const bp = c.createBiquadFilter();
    bp.type = kind === 'error' ? 'lowpass' : 'bandpass';
    bp.frequency.value = kind === 'error' ? jitter(700, 0.1) : kind === 'space' ? jitter(1800, 0.1) : jitter(3200, 0.1);
    bp.Q.value = 0.9;
    const ng = c.createGain();
    const nd = kind === 'error' ? 0.05 : 0.03;
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.linearRampToValueAtTime(1, t + 0.002);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + nd);
    n.connect(bp).connect(ng).connect(out);
    n.start(t);
    n.stop(t + nd + 0.01);

    // Body: a very short low tone, lower for space/enter, dull for errors.
    const o = c.createOscillator();
    o.type = kind === 'error' ? 'square' : 'triangle';
    const f = kind === 'error' ? jitter(110, 0.08) : kind === 'space' ? jitter(105, 0.08) : jitter(190, 0.08);
    o.frequency.setValueAtTime(f * 1.4, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.03);
    const og = c.createGain();
    const od = kind === 'error' ? 0.07 : 0.05;
    og.gain.setValueAtTime(0.0001, t);
    og.gain.linearRampToValueAtTime(kind === 'error' ? 0.5 : 0.7, t + 0.003);
    og.gain.exponentialRampToValueAtTime(0.0001, t + od);
    o.connect(og).connect(out);
    o.start(t);
    o.stop(t + od + 0.01);
    o.onended = () => out.disconnect();
  } catch {
    /* stay silent */
  }
}

let lastKeyAt = 0;
let installed = false;
const isTypingField = (t: EventTarget | null) => t instanceof Element && !!t.closest('[data-typing-sound]');

/** One document-level listener for every typing field marked data-typing-sound (steps, rain, TOPIK, My Text, ...).
 *  keydown plays the sound (once per physical key, none for held repeats); a text insertion with no keydown just before it
 *  (some mobile keyboards) plays here instead. Call once at startup. */
export function installTypingSound() {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  document.addEventListener('pointerdown', () => ensureAudio(), { capture: true, passive: true });
  document.addEventListener(
    'keydown',
    (e) => {
      if (!isTypingField(e.target)) return;
      ensureAudio();
      lastKeyAt = Date.now();
      const kind = kindForKey(e);
      if (kind) playTypingSound(kind);
    },
    true
  );
  document.addEventListener(
    'input',
    (e) => {
      if (!isTypingField(e.target)) return;
      const t = (e as InputEvent).inputType ?? '';
      if (!t.startsWith('insert') || t === 'insertFromPaste' || t === 'insertFromDrop') return;
      if (Date.now() - lastKeyAt < 100) return; // its keydown already made the sound
      ensureAudio();
      playTypingSound('key');
    },
    true
  );
}
