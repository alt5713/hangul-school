/// <reference lib="webworker" />
// Whisper (multilingual "base") via transformers.js. Loaded lazily; first run downloads and caches the model.
const MODEL = 'Xenova/whisper-base';
let asr: ((a: Float32Array, o: Record<string, unknown>) => Promise<{ text: string; chunks?: { timestamp: [number, number | null]; text: string }[] }>) | null = null;
const ctx = self as unknown as DedicatedWorkerGlobalScope;

ctx.onmessage = async (e: MessageEvent) => {
  if (e.data?.type !== 'run') return;
  try {
    if (!asr) {
      const { pipeline } = await import('@huggingface/transformers');
      const files: Record<string, { loaded: number; total: number }> = {};
      asr = (await pipeline('automatic-speech-recognition', MODEL, {
        dtype: 'q8',
        progress_callback: (p: { status: string; file?: string; loaded?: number; total?: number }) => {
          if (p.status === 'progress' && p.file && p.total) {
            files[p.file] = { loaded: p.loaded ?? 0, total: p.total };
            const all = Object.values(files);
            const total = all.reduce((s, f) => s + f.total, 0);
            const loaded = all.reduce((s, f) => s + f.loaded, 0);
            ctx.postMessage({ type: 'progress', percent: total ? Math.round((loaded / total) * 100) : 0 });
          }
        },
      })) as unknown as typeof asr;
    }
    ctx.postMessage({ type: 'transcribing' });
    const out = await asr!(e.data.audio as Float32Array, {
      language: 'korean',
      task: 'transcribe',
      return_timestamps: true,
      chunk_length_s: 30,
      stride_length_s: 5,
    });
    const segments = (out.chunks ?? [{ timestamp: [0, null] as [number, number | null], text: out.text }]).map((c) => ({
      start: c.timestamp[0] ?? 0,
      end: c.timestamp[1] ?? c.timestamp[0] ?? 0,
      text: c.text,
    }));
    ctx.postMessage({ type: 'result', segments });
  } catch (err) {
    ctx.postMessage({ type: 'error', message: String(err) });
  }
};
