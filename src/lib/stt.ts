/**
 * Speech to text for "Listen & Learn". Whisper (OpenAI's open model, converted for the browser by transformers.js)
 * runs in a Web Worker on the learner's device: the audio is never uploaded. The model downloads once (tens of MB)
 * and is cached by the browser. Only the resulting Korean text is sent to the translation service.
 */
export interface Segment {
  start: number; // seconds
  end: number;
  text: string;
}

export const MAX_SECONDS = 60;
export const MAX_BYTES = 25 * 1024 * 1024;

export class SttError extends Error {
  constructor(public kind: 'unsupported' | 'denied' | 'tooLong' | 'tooBig' | 'model' | 'decode' | 'empty', message?: string) {
    super(message ?? kind);
  }
}

/** Turn Whisper chunks into short practice lines: drop blanks/noise, merge tiny pieces, cap length. */
export function toLines(segments: Segment[], maxChars = 40): Segment[] {
  const out: Segment[] = [];
  for (const s of segments) {
    const text = s.text.replace(/\s+/g, ' ').trim();
    if (!/[가-힣]/.test(text)) continue; // music tags, silence, other scripts
    const prev = out[out.length - 1];
    if (prev && Array.from(prev.text).length < 6) {
      prev.text = `${prev.text} ${text}`;
      prev.end = s.end;
    } else out.push({ start: s.start, end: s.end, text });
  }
  return out.map((s) => ({ ...s, text: Array.from(s.text).slice(0, maxChars * 2).join('') })).slice(0, 12);
}

/** Example data for trying the page without a microphone or a model download. */
export const EXAMPLE_SEGMENTS: Segment[] = [
  { start: 0, end: 2.5, text: '안녕하세요, 만나서 반갑습니다.' },
  { start: 2.5, end: 5.5, text: '저는 한국어를 배우고 있어요.' },
  { start: 5.5, end: 8.5, text: '오늘 날씨가 정말 좋네요.' },
  { start: 8.5, end: 11.5, text: '같이 점심 먹을래요?' },
];

/** Decode any browser-playable audio into 16 kHz mono floats (what Whisper expects). */
export async function decodeAudio(blob: Blob): Promise<Float32Array> {
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) throw new SttError('unsupported');
  const ctx = new Ctx({ sampleRate: 16000 });
  try {
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
    if (buf.duration > MAX_SECONDS + 1) throw new SttError('tooLong');
    return buf.getChannelData(0).slice();
  } catch (e) {
    if (e instanceof SttError) throw e;
    throw new SttError('decode');
  } finally {
    void ctx.close();
  }
}

export type Progress = { phase: 'download' | 'transcribe'; percent?: number };

let worker: Worker | null = null;

/** Transcribe Korean speech in a worker. Rejects with SttError('model') when the model cannot be loaded (e.g. offline on first use). */
export function transcribeKorean(audio: Float32Array, onProgress: (p: Progress) => void): Promise<Segment[]> {
  return new Promise((resolve, reject) => {
    try {
      worker ??= new Worker(new URL('./stt.worker.ts', import.meta.url), { type: 'module' });
    } catch {
      reject(new SttError('unsupported'));
      return;
    }
    const w = worker;
    const done = () => {
      w.removeEventListener('message', onMsg);
      w.removeEventListener('error', onErr);
    };
    const onMsg = (e: MessageEvent) => {
      const m = e.data as { type: string; percent?: number; segments?: Segment[]; message?: string };
      if (m.type === 'progress') onProgress({ phase: 'download', percent: m.percent });
      else if (m.type === 'transcribing') onProgress({ phase: 'transcribe' });
      else if (m.type === 'result') {
        done();
        resolve(m.segments ?? []);
      } else if (m.type === 'error') {
        done();
        worker = null; // allow a clean retry
        reject(new SttError('model', m.message));
      }
    };
    const onErr = () => {
      done();
      worker = null;
      reject(new SttError('model'));
    };
    w.addEventListener('message', onMsg);
    w.addEventListener('error', onErr);
    w.postMessage({ type: 'run', audio }, [audio.buffer]);
  });
}
