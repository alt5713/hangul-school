/**
 * Word, short-sentence and long-text practice. Every set is ORIGINAL: written for this app by StarRoad
 * (AI draft, 2026-11-20, before human review). Words are everyday dictionary words. Nothing is taken from song
 * lyrics, textbooks, TOPIK papers, proverb collections or websites. Difficulty goes: no final consonant ->
 * final consonants -> double finals (겹받침), double consonants and compound vowels. tests/texts.test.ts checks it.
 */
import type { Bi, Item } from './types';

export type TextKind = 'words' | 'short' | 'long';
export type Level = 'open' | 'final' | 'double';

export interface TextSet {
  id: string;
  kind: TextKind;
  level: Level;
  title: Bi;
  items: Item[];
  source: Bi;
  written: string;
}

export const LEVEL_LABEL: Record<Level, Bi> = {
  open: { en: 'No final consonants', ko: '받침 없음' },
  final: { en: 'Final consonants (받침)', ko: '받침' },
  double: { en: 'Double finals and Shift letters', ko: '겹받침·쌍자음·겹모음' },
};

const SOURCE: Bi = { en: 'Written by StarRoad for this app', ko: 'StarRoad 직접 작성' };
const WRITTEN = '2026-11-20';
const w = (pairs: [string, string][]): Item[] => pairs.map(([text, en]) => ({ text, en }));

export const TEXT_SETS: TextSet[] = [
  {
    id: 'w1', kind: 'words', level: 'open', source: SOURCE, written: WRITTEN,
    title: { en: 'Words 1: no final consonants', ko: '낱말 1: 받침 없는 낱말' },
    items: w([['나무', 'tree'], ['바다', 'sea'], ['우유', 'milk'], ['모자', 'hat'], ['하루', 'one day'], ['소리', 'sound'], ['아기', 'baby'], ['나비', 'butterfly'], ['거미', 'spider'], ['지도', 'map'], ['머리', 'head'], ['오이', 'cucumber'], ['구두', 'dress shoes'], ['사자', 'lion'], ['포도', 'grapes'], ['바지', 'trousers'], ['치마', 'skirt'], ['기차', 'train'], ['허리', 'waist'], ['가수', 'singer']]),
  },
  {
    id: 'w2', kind: 'words', level: 'final', source: SOURCE, written: WRITTEN,
    title: { en: 'Words 2: final consonants', ko: '낱말 2: 받침 있는 낱말' },
    items: w([['학교', 'school'], ['친구', 'friend'], ['사람', 'person'], ['한국', 'Korea'], ['책상', 'desk'], ['음식', 'food'], ['공원', 'park'], ['선생님', 'teacher'], ['시간', 'time'], ['운동', 'exercise'], ['가방', 'bag'], ['물병', 'water bottle'], ['연필', 'pencil'], ['창문', 'window'], ['달력', 'calendar'], ['김밥', 'gimbap'], ['봄날', 'spring day'], ['시장', 'market'], ['장갑', 'gloves'], ['교실', 'classroom']]),
  },
  {
    id: 'w3', kind: 'words', level: 'double', source: SOURCE, written: WRITTEN,
    title: { en: 'Words 3: double finals and Shift letters', ko: '낱말 3: 겹받침·쌍자음·겹모음' },
    items: w([['닭', 'chicken'], ['값', 'price'], ['흙', 'soil'], ['삶', 'life'], ['여덟', 'eight'], ['읽다', 'to read'], ['앉다', 'to sit'], ['많다', 'to be many'], ['없다', 'to not have'], ['넓다', 'to be wide'], ['짧다', 'to be short'], ['괜찮다', 'to be okay'], ['꽃', 'flower'], ['빵', 'bread'], ['떡', 'rice cake'], ['씨앗', 'seed'], ['예쁘다', 'to be pretty'], ['의자', 'chair'], ['과자', 'snack'], ['돼지', 'pig']]),
  },
  {
    id: 's1', kind: 'short', level: 'open', source: SOURCE, written: WRITTEN,
    title: { en: 'Short 1: no final consonants', ko: '짧은 글 1: 받침 없는 문장' },
    items: w([['아기가 자요', 'The baby is sleeping.'], ['나비가 저기 가요', 'A butterfly is going over there.'], ['오리가 바다로 가요', 'The duck goes to the sea.'], ['어머니가 요리해요', 'Mother is cooking.'], ['고추가 매워요', 'The pepper is hot.'], ['누나도 기뻐요', 'My sister is happy too.'], ['토끼가 저기 뛰어가요', 'A rabbit runs over there.'], ['하루가 빠르게 지나요', 'The day goes by fast.']]),
  },
  {
    id: 's2', kind: 'short', level: 'final', source: SOURCE, written: WRITTEN,
    title: { en: 'Short 2: final consonants', ko: '짧은 글 2: 받침 있는 문장' },
    items: w([['친구랑 밥을 먹어요', 'I eat with a friend.'], ['오늘은 날씨가 좋아요', 'The weather is nice today.'], ['도서관에서 책을 봐요', 'I read a book at the library.'], ['주말에 공원에서 산책해요', 'I take a walk in the park on weekends.'], ['창문을 열어 주세요', 'Please open the window.'], ['저녁에 운동을 해요', 'I exercise in the evening.'], ['시장에서 사과를 샀어요', 'I bought apples at the market.'], ['우리 반 친구들은 모두 친절해요', 'Everyone in my class is kind.']]),
  },
  {
    id: 's3', kind: 'short', level: 'double', source: SOURCE, written: WRITTEN,
    title: { en: 'Short 3: double finals', ko: '짧은 글 3: 겹받침 있는 문장' },
    items: w([['닭이 마당에서 울어요', 'A chicken crows in the yard.'], ['의자에 앉아서 책을 읽어요', 'I sit on a chair and read.'], ['값이 많이 비싸지 않아요', 'It is not very expensive.'], ['길이 넓고 밝아요', 'The road is wide and bright.'], ['강물이 맑아서 물고기가 보여요', 'The river is clear, so you can see fish.'], ['괜찮아요 천천히 해도 돼요', 'It is fine, you can take your time.'], ['오늘은 숙제가 없어요', 'There is no homework today.'], ['여덟 시에 수업이 끝나요', 'Class ends at eight.']]),
  },
  {
    id: 'l1', kind: 'long', level: 'final', source: SOURCE, written: WRITTEN,
    title: { en: 'My day', ko: '나의 하루' },
    items: ['나는 아침 일곱 시에 일어나요', '세수를 하고 빵과 우유를 먹어요', '버스를 타고 학교에 가요', '오전에는 한국어 수업을 들어요', '점심에는 친구와 김밥을 먹어요', '저녁에는 집에서 숙제를 해요', '밤에는 일찍 자요'].map((text) => ({ text })),
  },
  {
    id: 'l2', kind: 'long', level: 'final', source: SOURCE, written: WRITTEN,
    title: { en: 'The market near my home', ko: '우리 동네 시장' },
    items: ['우리 집 근처에 작은 시장이 있어요', '주말 아침마다 사람들이 아주 붐벼요', '과일 가게 아주머니는 늘 웃으면서 인사해요', '나는 거기에서 사과와 귤을 사요', '떡집 앞에서는 따뜻한 떡 냄새가 나요', '시장에 가면 기분이 좋아져요'].map((text) => ({ text })),
  },
  {
    id: 'l3', kind: 'long', level: 'double', source: SOURCE, written: WRITTEN,
    title: { en: 'Our Korean class', ko: '한국어 교실' },
    items: ['우리 반에는 여러 나라에서 온 학생들이 있어요', '선생님은 천천히 그리고 친절하게 설명해 주세요', '우리는 짝과 함께 대화를 연습해요', '처음에는 발음이 어려웠지만 지금은 괜찮아요', '수업이 끝나면 다 같이 단어를 복습해요', '내년에는 한국 친구를 더 많이 사귀고 싶어요'].map((text) => ({ text })),
  },
  {
    id: 'l4', kind: 'long', level: 'double', source: SOURCE, written: WRITTEN,
    title: { en: 'A spring picnic', ko: '봄 소풍' },
    items: ['지난 토요일에 친구들과 공원으로 소풍을 갔어요', '하늘이 맑고 바람이 시원했어요', '우리는 나무 아래에 돗자리를 펴고 앉았어요', '각자 준비한 음식을 나눠 먹었어요', '꽃이 많이 피어서 사진도 찍었어요', '해가 질 때까지 이야기를 하며 웃었어요'].map((text) => ({ text })),
  },
];

export const KIND_LABEL: Record<TextKind, Bi> = {
  words: { en: 'Words', ko: '낱말' },
  short: { en: 'Short sentences', ko: '짧은 글' },
  long: { en: 'Long text', ko: '긴 글' },
};

export const getText = (kind: string, id: string) => TEXT_SETS.find((t) => t.kind === kind && t.id === id);
export const textLessonId = (t: TextSet) => `${t.kind}/${t.id}`;
