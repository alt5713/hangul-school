/**
 * Key-position drills (자리 연습) for the 2-set keyboard: home row -> top row -> bottom row -> Shift -> everything.
 * Inside each row the fingers open one at a time (index -> middle -> ring -> pinky). Pass marks are data here; the
 * class server re-checks them with the same table (functions/src/logic.ts STAGE_PASS, tests/stages.test.ts).
 */
import type { Bi, Item } from './types';

export type GroupId = 'home' | 'top' | 'bottom' | 'shift' | 'all';

export const GROUPS: { id: GroupId; title: Bi }[] = [
  { id: 'home', title: { en: 'Home row', ko: '기본자리' } },
  { id: 'top', title: { en: 'Top row', ko: '윗줄' } },
  { id: 'bottom', title: { en: 'Bottom row', ko: '아랫줄' } },
  { id: 'shift', title: { en: 'Shift keys', ko: 'Shift 자리' } },
  { id: 'all', title: { en: 'All keys', ko: '전체 자리' } },
];

export interface Stage {
  id: string;
  no: number;
  group: GroupId;
  title: Bi;
  /** One line before the drill: which fingers, what to watch. */
  tip: Bi;
  /** New keys of this stage (jamo). */
  keys: string[];
  /** Keys from earlier stages mixed in. */
  review: string[];
  /** Number of single keys in one round (ignored when `words` is set). */
  count: number;
  /** Whole words instead of single keys. */
  words?: Item[];
  minAcc: number;
  minCpm: number;
}

const HOME = ['ㅁ', 'ㄴ', 'ㅇ', 'ㄹ', 'ㅎ', 'ㅗ', 'ㅓ', 'ㅏ', 'ㅣ'];
const TOP = ['ㅂ', 'ㅈ', 'ㄷ', 'ㄱ', 'ㅅ', 'ㅛ', 'ㅕ', 'ㅑ', 'ㅐ', 'ㅔ'];
const BOTTOM = ['ㅋ', 'ㅌ', 'ㅊ', 'ㅍ', 'ㅠ', 'ㅜ', 'ㅡ'];
const SHIFT = ['ㅃ', 'ㅉ', 'ㄸ', 'ㄲ', 'ㅆ', 'ㅒ', 'ㅖ'];

type Def = Omit<Stage, 'no' | 'review' | 'count'> & { review?: string[]; count?: number };

const DEFS: Def[] = [
  { id: 'h1', group: 'home', keys: ['ㄹ', 'ㅓ'], minAcc: 90, minCpm: 40,
    title: { en: 'Index fingers: ㄹ ㅓ', ko: '검지: ㄹ ㅓ' },
    tip: { en: 'Rest your index fingers on F (ㄹ) and J (ㅓ). Feel the small bumps: that is home.', ko: '검지를 F(ㄹ)와 J(ㅓ)에 올려요. 작은 돌기가 느껴지는 곳이 기본자리예요.' } },
  { id: 'h2', group: 'home', keys: ['ㅇ', 'ㅏ'], minAcc: 90, minCpm: 40,
    title: { en: 'Middle fingers: ㅇ ㅏ', ko: '중지: ㅇ ㅏ' },
    tip: { en: 'Middle fingers on D (ㅇ) and K (ㅏ). Keep the index fingers on F and J.', ko: '중지는 D(ㅇ)와 K(ㅏ). 검지는 F와 J에 그대로 둬요.' } },
  { id: 'h3', group: 'home', keys: ['ㄴ', 'ㅣ'], minAcc: 90, minCpm: 40,
    title: { en: 'Ring fingers: ㄴ ㅣ', ko: '약지: ㄴ ㅣ' },
    tip: { en: 'Ring fingers on S (ㄴ) and L (ㅣ).', ko: '약지는 S(ㄴ)와 L(ㅣ)이에요.' } },
  { id: 'h4', group: 'home', keys: ['ㅁ'], minAcc: 90, minCpm: 40,
    title: { en: 'Left pinky: ㅁ', ko: '왼손 새끼: ㅁ' },
    tip: { en: 'Left pinky on A (ㅁ). The right pinky rests on ; and has no letter here.', ko: '왼손 새끼는 A(ㅁ). 오른손 새끼는 ; 에 두고, 여기서는 글자가 없어요.' } },
  { id: 'h5', group: 'home', keys: ['ㅎ', 'ㅗ'], minAcc: 90, minCpm: 40,
    title: { en: 'Index stretch: ㅎ ㅗ', ko: '검지 뻗기: ㅎ ㅗ' },
    tip: { en: 'Stretch the left index to G (ㅎ) and the right index to H (ㅗ), then come back to F and J.', ko: '왼손 검지는 G(ㅎ), 오른손 검지는 H(ㅗ)로 뻗었다가 F와 J로 돌아와요.' } },
  { id: 'h6', group: 'home', keys: [], review: HOME, count: 30, minAcc: 90, minCpm: 50,
    title: { en: 'Home row review', ko: '기본자리 모두' },
    tip: { en: 'All nine home-row letters. Look at the screen, not your hands.', ko: '기본자리 아홉 글자 모두. 손 대신 화면을 봐요.' } },
  { id: 't1', group: 'top', keys: ['ㄱ', 'ㅅ', 'ㅕ', 'ㅛ'], minAcc: 90, minCpm: 50,
    title: { en: 'Top row, index: ㄱ ㅅ ㅕ ㅛ', ko: '윗줄 검지: ㄱ ㅅ ㅕ ㅛ' },
    tip: { en: 'Left index reaches up to R (ㄱ) and T (ㅅ); right index to U (ㅕ) and Y (ㅛ).', ko: '왼손 검지는 R(ㄱ)·T(ㅅ), 오른손 검지는 U(ㅕ)·Y(ㅛ)로 올려요.' } },
  { id: 't2', group: 'top', keys: ['ㄷ', 'ㅑ'], minAcc: 90, minCpm: 50,
    title: { en: 'Top row, middle: ㄷ ㅑ', ko: '윗줄 중지: ㄷ ㅑ' },
    tip: { en: 'Middle fingers up to E (ㄷ) and I (ㅑ).', ko: '중지를 E(ㄷ)와 I(ㅑ)로 올려요.' } },
  { id: 't3', group: 'top', keys: ['ㅈ', 'ㅐ'], minAcc: 90, minCpm: 50,
    title: { en: 'Top row, ring: ㅈ ㅐ', ko: '윗줄 약지: ㅈ ㅐ' },
    tip: { en: 'Ring fingers up to W (ㅈ) and O (ㅐ).', ko: '약지를 W(ㅈ)와 O(ㅐ)로 올려요.' } },
  { id: 't4', group: 'top', keys: ['ㅂ', 'ㅔ'], minAcc: 90, minCpm: 50,
    title: { en: 'Top row, pinky: ㅂ ㅔ', ko: '윗줄 새끼: ㅂ ㅔ' },
    tip: { en: 'Pinkies up to Q (ㅂ) and P (ㅔ).', ko: '새끼손가락을 Q(ㅂ)와 P(ㅔ)로 올려요.' } },
  { id: 'b1', group: 'bottom', keys: ['ㅍ', 'ㅠ', 'ㅜ', 'ㅡ'], minAcc: 90, minCpm: 50,
    title: { en: 'Bottom row, index: ㅍ ㅠ ㅜ ㅡ', ko: '아랫줄 검지: ㅍ ㅠ ㅜ ㅡ' },
    tip: { en: 'Left index down to V (ㅍ) and B (ㅠ); right index to N (ㅜ) and M (ㅡ).', ko: '왼손 검지는 V(ㅍ)·B(ㅠ), 오른손 검지는 N(ㅜ)·M(ㅡ)으로 내려요.' } },
  { id: 'b2', group: 'bottom', keys: ['ㅊ', 'ㅌ', 'ㅋ'], minAcc: 90, minCpm: 50,
    title: { en: 'Bottom row, left hand: ㅊ ㅌ ㅋ', ko: '아랫줄 왼손: ㅊ ㅌ ㅋ' },
    tip: { en: 'Left middle to C (ㅊ), ring to X (ㅌ), pinky to Z (ㅋ).', ko: '왼손 중지는 C(ㅊ), 약지는 X(ㅌ), 새끼는 Z(ㅋ)로 내려요.' } },
  { id: 's1', group: 'shift', keys: ['ㅃ', 'ㅉ', 'ㄸ', 'ㄲ', 'ㅆ'], review: ['ㅂ', 'ㅈ', 'ㄷ', 'ㄱ', 'ㅅ'], minAcc: 85, minCpm: 40,
    title: { en: 'Double consonants: ㅃ ㅉ ㄸ ㄲ ㅆ', ko: '쌍자음: ㅃ ㅉ ㄸ ㄲ ㅆ' },
    tip: { en: 'Hold the RIGHT Shift with your right pinky, then press the left-hand key.', ko: '오른손 새끼로 오른쪽 Shift를 누른 채 왼손 키를 눌러요.' } },
  { id: 's2', group: 'shift', keys: ['ㅒ', 'ㅖ'], review: ['ㅐ', 'ㅔ', 'ㅃ', 'ㄲ'], minAcc: 85, minCpm: 40,
    title: { en: 'Shift vowels: ㅒ ㅖ', ko: 'Shift 모음: ㅒ ㅖ' },
    tip: { en: 'Hold the LEFT Shift with your left pinky, then press O or P.', ko: '왼손 새끼로 왼쪽 Shift를 누른 채 O나 P를 눌러요.' } },
  { id: 'a1', group: 'all', keys: [], review: [...HOME, ...TOP, ...BOTTOM, ...SHIFT], count: 40, minAcc: 90, minCpm: 60,
    title: { en: 'Every key', ko: '모든 자리' },
    tip: { en: 'All 33 letters mixed. Return to F and J after each reach.', ko: '33개 글자를 섞었어요. 뻗은 뒤에는 F와 J로 돌아와요.' } },
  { id: 'a2', group: 'all', keys: [], review: [], minAcc: 90, minCpm: 60,
    title: { en: 'Keys into words', ko: '자리에서 낱말로' },
    tip: { en: 'Short words that use every row. Next up: word practice.', ko: '모든 줄을 쓰는 짧은 낱말이에요. 다음은 낱말 연습이에요.' },
    words: ['나무', '하늘', '학교', '친구', '사과', '우유', '바다', '노래', '의자', '꽃', '빵', '예쁘다'].map((text) => ({ text })) },
];

/** Earlier stages' keys of the same row, plus the home row once it is done. */
function defaultReview(i: number): string[] {
  const d = DEFS[i];
  const before = DEFS.slice(0, i).filter((x) => x.group === d.group).flatMap((x) => x.keys);
  if (d.group === 'home') return before;
  const homeAll = d.group === 'top' ? HOME : [...HOME, ...TOP];
  return [...new Set([...before, ...homeAll])];
}

export const STAGES: Stage[] = DEFS.map((d, i) => ({
  ...d,
  no: i + 1,
  review: d.review ?? defaultReview(i),
  count: d.words ? d.words.length : d.count ?? 24,
}));

export const getStage = (id: string) => STAGES.find((s) => s.id === id);
export const stageLessonId = (s: Stage) => `drill/${s.id}`;
export const passes = (s: Pick<Stage, 'minAcc' | 'minCpm'>, cpm: number, acc: number) => acc >= s.minAcc && cpm >= s.minCpm;

/** Small seeded PRNG so a round is reproducible in tests and different on each retry. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);

/** Order a multiset of keys so that no key comes three times in a row (greedy, weighted by what is left). */
function arrange(bag: string[], rand: () => number): string[] | null {
  const left = new Map<string, number>();
  for (const k of bag) left.set(k, (left.get(k) ?? 0) + 1);
  const out: string[] = [];
  while (out.length < bag.length) {
    const banned = out.length >= 2 && out[out.length - 1] === out[out.length - 2] ? out[out.length - 1] : null;
    const cand = [...left].filter(([k, n]) => n > 0 && k !== banned);
    if (!cand.length) return null;
    let r = rand() * cand.reduce((a, [, n]) => a + n, 0);
    let pick = cand[cand.length - 1][0];
    for (const [k, n] of cand) if ((r -= n) <= 0) { pick = k; break; }
    out.push(pick);
    left.set(pick, left.get(pick)! - 1);
  }
  return out;
}

/**
 * The keys of one round: about 70% new keys (50% when there is only one) spread evenly, the rest review keys, ordered so that
 * no key comes three times in a row. Review-only stages spread all their keys evenly.
 */
export function stageItems(s: Stage, attempt = 0): Item[] {
  if (s.words) return s.words;
  const rand = rng(hash(s.id) + attempt * 7919);
  const fresh = s.keys.length ? s.keys : s.review;
  const share = s.keys.length === 1 ? 0.5 : 0.7;
  const nNew = s.keys.length && s.review.length ? Math.round(s.count * share) : s.count;
  const bag: string[] = [];
  for (let i = 0; i < nNew; i++) bag.push(fresh[i % fresh.length]);
  for (let i = nNew; i < s.count; i++) bag.push(s.review[Math.floor(rand() * s.review.length)]);
  for (let tries = 0; tries < 50; tries++) {
    const list = arrange(bag, rand);
    if (list) return list.map((text) => ({ text }));
  }
  return bag.map((text) => ({ text }));
}
