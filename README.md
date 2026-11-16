# STARROAD Hangul School (한글 학교)

A structured Hangul reading and typing course for **foreign learners** — university Korean programs, schools and language academies.
It reuses the K-pop typing idea from `STARROAD-K-POP-Typing` (jamo-level scoring, speed and accuracy) but is a **separate,
learning-first app**: a unit-based course instead of a song library, no login, no payments, no backend.

Visual tone follows **STARROAD K-Pop Typing**: warm butter gradient, charcoal keycap buttons, amber accent, Space Mono + Pretendard.

## Course structure

Built for university Korean programs and language schools. **4 levels, 23 units**, data in `src/data/curriculum.ts`.

| Level | Units | Content |
| --- | --- | --- |
| 1 Hangul Foundations | 1–10 | basic vowels → ㄱㄴㄷㄹㅁ → ㅂㅅㅈㅊ → ㅋㅌㅍㅎ → y-vowels, ㅐㅔ → tense consonants → compound vowels → batchim I → batchim II (sound rules, double finals) → review |
| 2 First Words | 11–15 | greetings & classroom, numbers & days, family, food & places, K-pop & Korean Wave |
| 3 Short Sentences | 16–20 | 이에요/예요, 은/는·이/가, 을/를 + 해요, 에/에서, 안 + questions |
| 4 Long Sentences | 21–23 | self-introduction, daily routine, trip plans |

Every unit follows the same steps:

`Learn` (key points, new letters with names and sounds, syllable/batchim chart, word list with audio) →
`Build blocks` (Level 1, limited to letters learned so far) → `Find the keys` → `Type syllables` → `Type words / sentences` →
`Quiz` (reading / meaning / listening, pass 70%) → `Unit test` (no keyboard, no romanization, pass 85%).
Passing the unit test unlocks the next unit; instructors can unlock everything under **My Class**.

**Level 1 only uses letters already introduced** — `tests/curriculum.test.ts` fails if a word contains a letter from a later unit.

### TOPIK Writing (practice mode)

`#/topik`: timed, exam-like **Korean writing practice** for learners preparing for TOPIK II IBT writing, where answers are typed on a keyboard.
Three question types, 3 original items each (`src/data/topikWriting.ts`; no past exam text, chart numbers are labelled example data):
fill the two blanks (Q51-52 style), describe a chart or table in 200-300 characters (Q53), and a 600-700 character essay (Q54).
It starts with a keyboard check (type 한국어능력시험: blue = match, red = wrong key), then a countdown (50 min default, 10/20 for practice),
live character counts with and without spaces coloured against the target range, spell-check/autocomplete/autocorrect off, and auto-submit at time-up.
The result shows characters, time, keystrokes per minute (jamo) and whether the length target was met, plus a model answer. **There is no scoring and no score prediction.**
Results are stored in the browser and added to the My Class CSV as `mode=topik_writing` rows (`item_id, chars, seconds, cpm, met_target`).
Recommended after Level 4, never locked. Practice mode inspired by the TOPIK IBT format; not affiliated with NIIED.

### Games (Key Sprint, Hangul Rain)

`#/games`: short rounds that use only letters and words learned up to the chosen (unlocked) unit (`src/data/gamePools.ts`).
**Key Sprint** (60 s): a letter appears, press its key (physical keys, no IME needed); weak letters come back more often.
**Hangul Rain** (15 words): words fall, type them before they land. Typing uses the same running jamo log as the course
(the field is never cleared while the IME composes), Enter discards a wrong attempt. Missed words lose a water drop, typos do not.
Game XP (accuracy squared, nothing below 60%) is added to the one **typing level** below. Games also keep a daily game goal
(40/80/120 XP, weekends never break the goal streak), badges and a weak-letter heat map on the keyboard, stored under `hs.arcade.v1`.

Extra tools: `Letters` (full jamo reference), `Build` (free block builder), `Keyboard` (2-set layout), `My Sentence`
(learner's own sentence → Korean → typing), `Syllabus` (printable unit table with goals and estimated time).

### Translation

`src/lib/translate.ts` calls the free MyMemory API from the browser by default (small anonymous daily quota, quality varies).
For production set `VITE_TRANSLATE_ENDPOINT` to your own proxy (`POST {text, from}` -> `{text}`), e.g. a Firebase Function
in front of Claude or Google Translate, so quality and quota are under your control. Learner text leaves the device only here.

## For teachers

Learners enter a name and class code on **My Class**. Results (speed, accuracy, stars) are stored in the browser only.
At the end of class each student downloads a CSV and sends it to the teacher. Nothing is uploaded.
(A shared teacher dashboard would need a backend — see the roadmap.)

## Copyright

All practice sentences are original. **Do not paste real song lyrics** into the lesson data; the K-pop theme comes from vocabulary and original lines.
Fan-made: not affiliated with any artist, agency or label.

## Project context (for AI-assisted work)

`AGENTS.md` (loaded via `CLAUDE.md`) defines the working folders: `rules/` (standing principles), `workflow/` (REQ/RES log),
`input/` (briefs and evidence), `_workspace/memory/status.md` (latest state). Start from `status.md` and the current REQ.

## Develop

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # jamo, scoring, progress and curriculum tests
npm run build    # type-check + production build into dist/
```

Output is a static site (hash routing, relative base), deployable to Vercel (`vercel.json`, see `docs/VERCEL_DEPLOY.md`), Firebase Hosting, GitHub Pages or any static host.

## Classroom (class backend)

Teachers create a class (6-character code); students join with a nickname, type, and see a class leaderboard
(this week / total XP / speed / accuracy). Teachers also see every student, a join code and who has been inactive for 7+ days.
Students can hide themselves from the leaderboard or leave (their record in that class is deleted).

- Stack: a **new Firebase project** (Auth + Firestore + Cloud Functions), separate from K-Pop Typing. Code: `functions/src/` (rules in `logic.ts`),
  `firestore.rules`, `firebase.json`, client `src/lib/classApi.ts`, page `src/pages/ClassroomPage.tsx`.
- Clients only read Firestore; every write is a Cloud Function (`createClass`, `joinClass`, `submitRound`, `setRankVisible`, `leaveClass`).
  The server recomputes speed from jamo and seconds, validates ranges, rejects implausible speed (>150) and rapid resubmits, and computes XP itself.
- Anti-abuse (server): a round cannot claim to be longer than the time since the member's previous submit (2 s slack),
  XP per member is capped at 6,000 per UTC day, lesson ids must match `[A-Za-z0-9/_-]{1,40}`, join codes come from
  `crypto.randomInt`, and 10 wrong join codes per user per hour pause joining (`joinAttempts/{uid}`, server-only).
- Stored per member: nickname, XP, level, best speed, average accuracy, rounds, weekly XP, last active. No email on class documents.
- Region: Cloud Functions run in Seoul (`asia-northeast3`, set in `functions/src/index.ts`); the client reads `VITE_FUNCTIONS_REGION` (same default). Create Firestore in `asia-northeast3` too (it cannot be changed later).
- Without `VITE_FIREBASE_*` the Classroom page shows a notice and a sample-data preview; the rest of the app is unchanged.
- Setup by the owner (not done by this repo's automation): create the Firebase project, enable Email/Password, Google and Anonymous sign-in (add your site's domain under Authentication > Settings > Authorized domains),
  add a `.firebaserc`, copy `.env.example` to `.env.local`, then `firebase deploy` (rules, functions, hosting).
- Tests: `npm test` (logic, ranking), `npm run test:rules` (Firestore rules on the emulator), `npm run test:e2e` (Auth + Functions + Firestore emulators; needs Java).

## My Text, Start page, Privacy draft

- `#/mytext` (**My Text**): paste Korean text -> NFC normalisation and sentence split (12 sentences, 120 characters each, emoji removed) -> **type** it -> **listen** (on-device voices only unless the learner ticks "allow online voices"; speed slow/normal/fast) -> **dictation** (text hidden, submit, original revealed with a character-level diff and a "words to practise" list) -> **say it** (record, on-device Whisper, shows a *recognition match*, which is **not a pronunciation score**). Nothing is translated or uploaded. Non-Korean text is refused and pointed to My Sentence.
- Results show WPM and **keystrokes/min (타/분)** side by side.
- Classroom (needs the class server): class average and "me vs class" line (hidden students excluded for students), teacher roster CSV (nickname and stats only, no email, formula-safe, UTF-8 BOM).
- `#/start`: plain routing page ("practise now" / "teach a class"); layout waits for the design team.
- `#/privacy`: **draft, before legal review**, describing what stays on the device and what can leave it.
- `vercel.json` also sends `Permissions-Policy` (microphone only for this site). No CSP yet (needs testing with the speech model CDN).

## Listen & Learn (voice to text)

`#/listen`: record Korean (or upload audio, max 60 s / 25 MB) -> Whisper turns it into Korean lines -> each line shows its meaning in the
learner's language -> replay, type along, or dictation (letters hidden until typed correctly). Finishing a round earns device-local XP.

- Speech model: OpenAI Whisper (`Xenova/whisper-base`, multilingual) via `@huggingface/transformers`, run in a Web Worker **on the device**.
  Audio is never uploaded. The first use downloads the model once (tens of MB, cached by the browser) and the ONNX runtime from a CDN, so it needs a connection that first time.
- Only the resulting Korean text is sent to the translation service (MyMemory by default, or `VITE_TRANSLATE_ENDPOINT`).
- "Try an example" uses labelled example data, no microphone or model needed.
- Notices in the UI: record your own voice or audio you may use; no copyrighted song lyrics.
- **Not verified:** real transcription quality (the sandbox could not reach the model host), real microphones on phones, other languages' translation quality.
  If `base` is not accurate enough, change `MODEL` in `src/lib/stt.worker.ts` (e.g. `Xenova/whisper-small`, larger download) or add a server endpoint later.

Typing screens also pop a confetti burst on every correct key (`KeystrokeFX`, ported from K-Pop Typing; off for reduced-motion users).
The home page links to the separate K-Pop Typing site (`https://kpop.kstarroad.com/`) for lyric typing; lyrics and billing stay there.

## Audio (pronunciation)

Browser text-to-speech depends on the voices installed on each device, so it can sound foreign. For native-quality audio, generate
files once and ship them with the site: `GOOGLE_TTS_API_KEY=... npx vite-node scripts/gen-audio.ts` writes `public/audio/*.mp3` and
`manifest.json` for all 391 fixed texts (letter names, syllables, words, sentences). The app plays those files and falls back to the
browser voice for anything not in the manifest (e.g. free-form Build syllables). The key stays in your shell; never commit it.
Human recordings can replace any file (keep the name from `manifest.json`). Check the TTS provider's pricing and terms first.

## Security headers

`vercel.json` and `firebase.json` send `nosniff`, `X-Frame-Options: DENY`, a strict referrer policy, a `Permissions-Policy`
(microphone for this site only; camera, location, payment, USB off) and a **report-only** Content-Security-Policy.
The CSP lists the origins the app uses (jsDelivr and Google Fonts for fonts, Hugging Face for the Whisper model,
MyMemory for translation, Google APIs for Firebase). It only reports for now; after checking the browser console on the
live site (Listen & Learn, translation, Classroom), rename the header to `Content-Security-Policy` to enforce it.

## CI and error handling

`.github/workflows/ci.yml` runs `npm test`, `npx tsc --noEmit` and `npm run build` on every push and pull request (Node 20).
Emulator tests (`test:rules`, `test:e2e`) need Java/Firebase tooling and are run locally, not in CI.

Failure paths the learner sees (EN/KO): offline banner (lessons and typing keep working), "progress could not be saved"
banner when localStorage is blocked or full, corrupt saved data falls back to empty, unknown routes show a 404 page, and an
error boundary keeps a crashed page from blanking the app. `tests/flow.test.ts` walks all 23 units step by step (Learn → Build → Find keys → Type → Quiz → Unit test)
and checks unlocking and these fallbacks. Checked headless only: real OS Korean IME and physical phones are **not verified**.

## Typing levels

Separate from the unit course. After each typing round the learner earns XP: correct jamo x accuracy multiplier
(x1.5 at 95%+, x1.2 at 85%+, x1 at 60%+, nothing below 60%) plus a combo bonus (longest error-free run, capped at 50).
10 levels (`src/lib/level.ts`), daily streak, personal best speed (only counted at 85%+ accuracy). Shown on Home, the Games page and on the result screen.
Key Sprint and Hangul Rain add their XP to the same level; passing course steps does not give XP by itself.
Stored on the device only; class ranking needs the Firebase backend (planned, new Firebase project).

## Accessibility

Skip link, labelled landmarks, `aria-current`/`aria-pressed` states, visible focus rings, reduced-motion support.
The `<html lang>` follows the UI language; the typing input announces its target text and flags mismatches
(`aria-invalid` plus a polite status message). Checked at 390px width with no horizontal scroll.
Not checked with a real screen reader (NVDA, VoiceOver, TalkBack).

## Roadmap

- Teacher tools: delete/rename class, remove a student, export, code reset; App Check; password reset
- More UI languages (JA, ZH, VI, ES) — add keys in `src/lib/i18n.tsx`
- Optional "lyrics mode" using licensed or user-supplied lyrics
- Server-side translation proxy (see Translation)
- Recorded audio (current pronunciation uses the browser's text-to-speech, which varies by device)

## Trial link (interviews)
`https://starroad-hangul-school.web.app/?trial=<code>` (or `#/course?trial=<code>`) opens every unit, step and game in that browser until the banner's "Turn off" button is pressed or 2026-12-31 23:59 KST passes. Codes are shared, non-secret, and come from `VITE_TRIAL_CODES` (comma separated; empty = disabled). It is baked in at build time: the owner sets GitHub Actions Variable `VITE_TRIAL_CODES` (never in git), and `deploy.yml` passes it to the build; it takes effect after the next manual `Deploy to Firebase` run. It is stored separately (`hs.trial.v1`) from the teacher's "Open all units" switch and never touches progress.

## Typing sound
Typing screens (practice steps, Hangul Rain, Key Sprint, TOPIK Writing, My Text, My Sentence) play a short synthesized key sound (Web Audio, no audio files). Speaker button in the header toggles it. Fields opt in with the `data-typing-sound` attribute; the setting is stored in `hs.sound.v1` (default on, medium volume). One sound per key press (no sound for held-key repeats or shortcuts); wrong keys add a short dull sound. Failures are silent. Code: `src/lib/sound.ts`.

## Languages
The UI has four languages: English, Korean, Japanese and Simplified Chinese (header buttons; first visit follows the browser language). Japanese and Chinese text lives in `src/lib/i18n.ja.ts` and `src/lib/i18n.zh.ts`, keyed by the English source string; anything missing shows in English. Phase 1 covers navigation, home, course/unit/step screens, practice, quiz and notices. Word meanings, games, TOPIK, My Text and class pages are still English/Korean only. The translations are an AI draft and need native-speaker review.
