# STARROAD Hangul School (한글 학교)

A step-by-step Hangul reading and typing course for **foreign learners** — schools, universities and language academies.
It reuses the K-pop typing idea from `STARROAD-K-POP-Typing` (jamo-level scoring, speed and accuracy) but is a **separate,
learning-first app**: lessons instead of a song library, no login, no payments, no backend.

Visual design follows the **kstarroad.com** hub (navy `#0f1226`, yellow accent `#ffd166`, pill navigation, rounded cards).

## Curriculum

| Step | Content |
| --- | --- |
| 1 Letters | Home row, top row, bottom row, Shift (double consonants) |
| 2 Syllables | 가나다라, vowel syllables, batchim, compound vowels |
| 3 K-pop words | On stage, feelings & dreams, Korea trip (romanization + English meaning) |
| 4 Sentences | Greetings and original fan phrases |

An on-screen 2-set keyboard highlights the next key (incl. Shift), so learners without a Korean keyboard can still practice.
Lessons live in `src/data/lessons.ts`; add a lesson by adding an object there.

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
- Audio pronunciation for each item
