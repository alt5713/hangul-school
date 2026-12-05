# STARROAD Hangul School (한글 학교) — Korean typing practice

A **Korean (2-set / 두벌식) typing practice tool** for foreign learners and teachers at university Korean language institutes (어학당) and language schools.
Since the 2026-11-20 overhaul (REQ-016) it teaches typing only: letters, the Hangul course, quizzes, listening, translation and TOPIK writing were removed
(institutes already teach Hangul). Typing practice is free; teacher class tools are the paid part: Pro passes with **test-mode** payments (Toss, PayPal sandbox) on branch work since REQ-022, prices proposed, not live.

Flow: **key positions → words → short sentences → long texts → games**, with speed and accuracy recorded. Visual tone follows STARROAD K-Pop Typing
(butter gradient, charcoal keycap buttons, amber accent, Space Mono + Pretendard, `src/styles.css`).
Not affiliated with or endorsed by Hancom Inc. or Hancom Typing (한컴타자연습).

## Screens (hash routes)

| Route | Screen |
| --- | --- |
| `#/` | Home: one big button (start / continue key practice), then My records, Join a class, Choose practice |
| `#/drill`, `#/drill/<id>` | Key-position practice: 16 stages, `n/16` bar, one-line intro, finger-guide keyboard, result line + Next stage |
| `#/practice`, `#/words/<id>`, `#/short/<id>`, `#/long/<id>` | Words, short sentences, long texts (easy → hard), source and date shown |
| `#/beautiful`, `#/beautiful/<id>` | Unfamiliar, beautiful Korean words (낯설고 예쁜 우리말): word cards with meaning (Korean + English) and a short example, then type each word and its sentence |
| `#/games`, `#/games/keys/<row>`, `#/games/balloons/<level>` | Key Sprint (60 s, keys of the chosen rows), Word Balloons (words float up) |
| `#/records` | Best/last speed, accuracy, per-stage best, mistakes by finger, recent rounds, CSV, delete, instructor "open every stage" switch |
| `#/class` (`#/classroom`) | Sign in, create a class / join with a 6-character code, teacher dashboard, student view |
| `#/keyboard`, `#/start`, `#/privacy` | Keyboard and finger table, page for institutes (free vs Pro), privacy draft |
| `#/pro` | Pro passes (30 days / 1 year, one-time, test mode). Payment returns (`?pay=toss`, `paypal`, `cancel`, `fail`) land here |
| old `#/course`, `#/unit/…`, `#/letters`, `#/listen`, `#/topik`, `#/mytext`, … | "This page has moved on" card (old bookmarks do not break) |

## Key-position stages (`src/data/stages.ts`)

Home row (index ㄹ ㅓ → middle ㅇ ㅏ → ring ㄴ ㅣ → pinky ㅁ → index stretch ㅎ ㅗ → review) → top row (index, middle, ring, pinky) → bottom row (index, left middle/ring/pinky)
→ Shift (ㅃㅉㄸㄲㅆ with the right Shift, ㅒㅖ with the left Shift) → every key → keys into words. Each stage has pass marks (accuracy 85–90 %, 40–60 keys/min);
the next stage opens when the previous one is passed. Rounds are 24–40 single keys, reshuffled on every retry, never the same key three times in a row.
One finger map (`src/lib/fingers.ts`) drives the keyboard colours, the "next key: right index · J" hint, the hand diagram, finger stats and the server's finger ids.

## Definitions (`src/lib/score.ts`)

- **Speed (타수, keys/min)** = correct jamo per minute (minimum 3 s). One jamo = one key: ㄲ = 1, ㅘ = ㅗ+ㅏ = 2.
- **Accuracy** = correct jamo ÷ all jamo typed (correct + wrong). Backspace is not counted.
- The class server recomputes speed from jamo and seconds (`MAX_CPM 750` = `MAX_SPEED 150` × 5) and re-checks stage passes with the same table.

## Practice texts (`src/data/texts.ts`)

Original texts written for this app by StarRoad (AI draft, 2026-11-20, before human review): 3 word lists, 3 short-sentence sets, 4 long texts.
No lyrics, textbooks, TOPIK papers or web text. `tests/texts.test.ts` enforces the difficulty levels (no final consonant / final consonant / double finals).

## Unfamiliar, beautiful Korean words (`src/data/beautiful.ts`)

40 words in four sets (nature and weather · heart and people · seasons and time of day · everyday life together), e.g. 윤슬, 여우비, 시나브로, 설렘, 눈치. Meanings are StarRoad's own short explanations
(not copied from a dictionary); example sentences are original (AI draft, 2026-11-30, before human review). `tests/beautiful.test.ts` checks that each example uses its word.

## Develop

```bash
npm ci
npm run dev        # http://localhost:5173
npm test           # vitest: stages, texts, fingers, scoring, flow, games, class logic, ranking, i18n, sound, analytics consent
npx tsc --noEmit
npm run build      # type-check + production build into dist/
npm run test:rules # Firestore rules on the emulator (needs Java)
npm run test:e2e   # Auth + Functions + Firestore emulators (needs Java)
```

Static site (hash routing, relative base) on Firebase Hosting (`firebase.json`, manual GitHub Actions "Deploy to Firebase"). `vercel.json` is left over from the earlier Vercel deploy.

## Usage statistics (GA4, opt-in)

Set `VITE_GA_MEASUREMENT_ID` (`G-...`; GitHub Actions variable for the deploy workflow, `.env.local` for local runs) to turn it on.
First-time visitors see a consent banner; Google Analytics loads only after **Allow** (`src/lib/analytics.ts`, `src/components/ConsentBanner.tsx`).
The choice is kept in `hs.analytics.v1` and can be changed on the Privacy page; turning it off disables GA and deletes its `_ga*` cookies.
Google signals and ad personalisation are off. Without the variable no analytics code runs and no banner shows.

## Class (backend)

Teachers create a class (6-character code); students join with a nickname. Every finished practice round is sent to the selected class.
The teacher dashboard shows each student's current stage, last speed and accuracy, best speed, rounds, last practice (7+ days idle flagged),
the class average and the weakest finger. Students see their own stage and an optional leaderboard (they can hide themselves).

- Stack: Firebase project `starroad-hangul-school` (Auth + Firestore + Cloud Functions in `asia-northeast3`). Code: `functions/src/` (rules in `logic.ts`),
  `firestore.rules`, client `src/lib/classApi.ts`, page `src/pages/ClassPage.tsx`.
- Clients only read Firestore; every write is a Cloud Function (`createClass`, `joinClass`, `submitRound`, `setRankVisible`, `leaveClass`).
  Anti-abuse: implausible speed, rapid resubmits and long-round claims are rejected, 6,000 XP per member per UTC day, secure join codes, 10 wrong codes per hour.
- `submitRound` accepts optional `mode`, `stageId`, `fingerKeys`, `fingerMiss` (2026-11-20) and **adds** member fields `lastCpm`, `lastAccuracy`, `bestCpm`,
  `lastMode`, `stageId`, `stageNo`, `fingerKeys`, `fingerMiss`. Rules and indexes are unchanged. Deployment order and rollback: `docs/overhaul/rules_change_1120.md`
  (**not deployed**; needs the owner's approval).
- Without `VITE_FIREBASE_*` the Class page shows a notice and a sample-data preview; nothing is sent anywhere.

## Pro passes (REQ-022, TEST MODE ONLY)

- Plans: `functions/src/billing.ts` `PLANS` decides the price (proposed: 30 days 9,900원 / US$7.00, 1 year 99,000원 / US$70.00, no auto-renewal). `src/data/plans.ts` shows the same numbers; `tests/billing.test.ts` keeps them equal.
- Flow: `#/pro` → `createOrder` (server writes `orders/{id}` with its own price) → Toss payment window or PayPal sandbox approval → back to `/?pay=...` → `confirmToss` / `capturePaypal` call the provider, check status, order id, amount and currency, then add days to `entitlements/{uid}` once (transaction; a repeat call returns the same result).
- Only test keys: Toss secrets must start `test_sk_` / `test_gsk_` (others are refused before any call), PayPal goes to `api-m.sandbox.paypal.com` only, the page ignores a non-test Toss client key.
- Rules: `orders` and `entitlements` are read by their owner only and written by functions only (`npm run test:rules`).
- Gate: `PRO_ENFORCE=on` (functions env) limits teachers without Pro to one class. Default off, so the free preview stays as promised. Labels "Pro (coming soon)" elsewhere are unchanged.
- Settings: Functions secrets `TOSS_SECRET_KEY`, `PAYPAL_CLIENT_ID`, `PAYPAL_SECRET` (`firebase functions:secrets:set NAME`; **set them before deploying functions**, or the deploy stops), build vars `VITE_TOSS_CLIENT_KEY` (test_ck_...), `VITE_PAYPAL_ENABLED=1`. Optional functions env `APP_ORIGINS`, `PRO_ENFORCE`.
- Legal frames (not legal advice, business facts blank): `docs/legal/`.

## Typing levels and games

XP per round = correct jamo × accuracy multiplier (×1.5 at 95 %+, ×1.2 at 85 %+, ×1 at 60 %+, nothing below 60 %) + combo bonus (max 50); 10 levels, daily streak.
Key Sprint and Word Balloons add XP to the same level; mistakes never cost points, weak keys come back more often. Badges include "Home row" and "Every key".

## Security headers

`firebase.json` sends `nosniff`, `X-Frame-Options: DENY`, a strict referrer policy, a `Permissions-Policy` (microphone, camera, location, payment, USB off)
and a **report-only** CSP (fonts from jsDelivr/Google Fonts, Google APIs for Firebase). Hugging Face and MyMemory were removed with the listening and translation features.

## CI and error handling

`.github/workflows/ci.yml` runs `npm test`, `npx tsc --noEmit` and `npm run build` on pushes to `main`/`claude/**` and on pull requests. Emulator tests run locally.
Offline banner, "could not be saved" banner, corrupt saved data falls back to empty, unknown routes show a 404 page, an error boundary keeps a crash from blanking the app.
Old localStorage keys from earlier versions (`hs.progress.v1`, `hs.assembly.v1`, `hs.roman.v1`, `hs.sets.v1`, `hs.topik.v1`, `hs.profile.v1`) are left alone and not read.
Checked with key events plus composed text in Playwright; a real OS Korean IME and physical phones are **not verified**.

## Accessibility

Skip link, landmarks, `aria-current`/`aria-pressed`, focus rings, reduced motion, `<html lang>` follows the UI language, the typing input announces its target and flags mismatches.
Checked at 390 px width with no horizontal scroll. Not checked with a real screen reader.

## Typing sound

Typing screens play a short synthesized key sound (Web Audio); the header speaker button toggles it (`hs.sound.v1`). Code: `src/lib/sound.ts`.

## Languages

English, Korean, Japanese, Simplified Chinese. Japanese and Chinese live in `src/lib/i18n.ja.ts` / `i18n.zh.ts`, keyed by the English string;
`tests/i18n.test.ts` requires every screen and data string to be in both tables. They are an AI draft and need native-speaker review.

## Project context (for AI-assisted work)

`AGENTS.md` (loaded via `CLAUDE.md`) defines the folders: `rules/`, `workflow/` (REQ/RES log), `input/`, `_workspace/memory/status.md`.
Overhaul documents: `docs/benchmark/hancom_typing_1120.md`, `docs/overhaul/` (plan, rules change, principle proposal, report, screenshots).
