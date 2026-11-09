/**
 * Pre-generate natural Korean audio files for every fixed lesson text (run by the owner, not in CI).
 *
 *   GOOGLE_TTS_API_KEY=... npx vite-node scripts/gen-audio.ts
 *   (optional) TTS_VOICE=ko-KR-Neural2-A  TTS_RATE=0.9  DRY_RUN=1
 *
 * Writes public/audio/<hash>.mp3 and public/audio/manifest.json. Existing files are kept, so re-runs only
 * synthesize new texts. The key is read from the environment only: never commit or log it.
 * Check the provider's current pricing/terms yourself before running; keep the generated files under version control.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { allAudioTexts, type AudioManifest } from '../src/lib/audioTexts';

const key = process.env.GOOGLE_TTS_API_KEY;
const voice = process.env.TTS_VOICE ?? 'ko-KR-Neural2-A';
const rate = Number(process.env.TTS_RATE ?? '0.9');
const dry = process.env.DRY_RUN === '1';
const dir = 'public/audio';

const texts = allAudioTexts();
console.log(`${texts.length} texts, voice ${voice}${dry ? ' (dry run)' : ''}`);
if (dry) process.exit(0);
if (!key) {
  console.error('Set GOOGLE_TTS_API_KEY in your shell (not in a file that is committed).');
  process.exit(1);
}
mkdirSync(dir, { recursive: true });

const manifest: AudioManifest = { version: 1, voice, files: {} };
let made = 0;
for (const text of texts) {
  const name = createHash('sha1').update(`${voice}|${text}`).digest('hex').slice(0, 12) + '.mp3';
  manifest.files[text] = name;
  if (existsSync(`${dir}/${name}`)) continue;
  const res = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(key)}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      input: { text },
      voice: { languageCode: 'ko-KR', name: voice },
      audioConfig: { audioEncoding: 'MP3', speakingRate: rate },
    }),
  });
  if (!res.ok) {
    console.error(`FAILED "${text}": HTTP ${res.status}`); // never print the URL (it contains the key)
    process.exit(1);
  }
  const { audioContent } = (await res.json()) as { audioContent: string };
  writeFileSync(`${dir}/${name}`, Buffer.from(audioContent, 'base64'));
  made++;
}
writeFileSync(`${dir}/manifest.json`, JSON.stringify(manifest, null, 1));
console.log(`done: ${made} new files, ${texts.length} in manifest`);
