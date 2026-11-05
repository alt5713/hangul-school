# STARROAD Hangul School (한글 학교)

A step-by-step Hangul reading and typing course for **foreign learners** — schools, universities and language academies.
It reuses the K-pop typing idea from `STARROAD-K-POP-Typing` (jamo-level scoring, speed and accuracy) but is a **separate,
learning-first app**: lessons instead of a song library, no login, no payments, no backend.

Visual design follows the **kstarroad.com** hub (navy `#0f1226`, yellow accent `#ffd166`, pill navigation, rounded cards).

## Curriculum (absolute beginners first)

| Step | Page | Content |
| --- | --- | --- |
| 1 Letters | `Letters`, lessons | 14 consonants + 10 vowels with names (기역, 니은, 디귿 …), sound, example word, text-to-speech; then keyboard rows and Shift keys |
| 2 Build syllables | `Build`, lessons | Interactive consonant + vowel (+ final) assembler showing where each part goes, the keys to press, and the sound |
| 3 Short words | lessons | K-pop vocabulary with romanization and English meaning |
| 4 Short sentences | lessons | Greetings and original fan phrases |
| 5 Long sentences | lessons | Longer sentences with spacing and endings |
| + My Sentence | `My Sentence` | Learner writes a sentence in their own language -> translated to Korean (editable) -> typed on the keyboard. Sets can be saved |

An on-screen 2-set keyboard highlights the next key (incl. Shift), so learners without a Korean keyboard can still practice.
Lessons live in `src/data/lessons.ts`; add a lesson by adding an object there.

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

## Develop

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # jamo + scoring tests
npm run build    # type-check + production build into dist/
```

Output is a static site (hash routing, relative base), deployable to Firebase Hosting, GitHub Pages or any static host.

## Roadmap

- Teacher dashboard with class codes (Firebase Auth + Firestore, as in the K-pop app)
- More UI languages (JA, ZH, VI, ES) — add keys in `src/lib/i18n.tsx`
- Optional "lyrics mode" using licensed or user-supplied lyrics
- Server-side translation proxy (see Translation)
- Audio pronunciation for each item
