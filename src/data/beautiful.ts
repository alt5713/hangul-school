/**
 * 낯설고 예쁜 우리말 (unfamiliar, beautiful Korean words): words whose idea has no exact match in most languages.
 * Meanings are short explanations in StarRoad's own words, written from common dictionary sense, not copied from a dictionary.
 * Example sentences are ORIGINAL (StarRoad AI draft, 2026-11-30, before human review). tests/beautiful.test.ts checks them.
 */
import type { Bi, Item } from './types';

export interface BeautifulWord {
  word: string;
  /** Meaning explained in Korean. */
  ko: string;
  /** Meaning in English. */
  en: string;
  /** Short example sentence that uses the word. */
  example: string;
  exampleEn: string;
}

export interface BeautifulSet {
  id: string;
  title: Bi;
  words: BeautifulWord[];
  source: Bi;
  written: string;
}

const SOURCE: Bi = { en: 'Meanings and example sentences written by StarRoad for this app', ko: 'StarRoad 직접 작성(뜻풀이·예문)' };
const WRITTEN = '2026-11-30';
const b = (word: string, ko: string, en: string, example: string, exampleEn: string): BeautifulWord => ({ word, ko, en, example, exampleEn });

export const BEAUTIFUL_SETS: BeautifulSet[] = [
  {
    id: 'b1', source: SOURCE, written: WRITTEN,
    title: { en: 'Nature and weather', ko: '자연과 날씨' },
    words: [
      b('윤슬', '햇빛이나 달빛을 받아 반짝이는 잔물결', 'little ripples that sparkle in sunlight or moonlight', '해 질 녘 강물 위로 윤슬이 반짝였어요', 'At sunset, little ripples sparkled on the river.'),
      b('물비늘', '햇살을 받아 비늘처럼 반짝이는 잔잔한 물결', 'calm water glittering like fish scales', '호수에 물비늘이 일렁여요', 'Glittering ripples sway on the lake.'),
      b('여우비', '해가 난 채로 잠깐 내리다 그치는 비', 'a short rain that falls while the sun is shining', '맑은 날에 여우비가 잠깐 지나갔어요', 'A sun shower passed by on a clear day.'),
      b('달무리', '달 둘레에 둥글게 생기는 빛의 테', 'a ring of light around the moon', '오늘 밤에는 달무리가 졌어요', 'There was a ring around the moon tonight.'),
      b('해거름', '해가 서쪽으로 넘어갈 무렵', 'the time when the sun is going down', '해거름에 공원을 천천히 걸었어요', 'I walked slowly in the park as the sun went down.'),
      b('산들바람', '시원하고 가볍게 부는 바람', 'a cool, gentle breeze', '창문을 여니 산들바람이 들어와요', 'When I open the window, a gentle breeze comes in.'),
      b('꽃샘추위', '봄에 꽃이 필 무렵 다시 찾아오는 추위', 'the cold snap that returns just as spring flowers bloom', '꽃샘추위에 감기 조심하세요', 'Take care not to catch a cold in the early-spring chill.'),
      b('단비', '꼭 필요할 때 알맞게 내리는 비', 'a welcome rain that comes just when it is needed', '오랜 가뭄 끝에 단비가 내렸어요', 'A welcome rain fell after a long drought.'),
      b('너울', '바다에서 크게 일어나는 거센 물결', 'big, rolling sea waves', '너울이 높아서 배가 떠나지 않았어요', 'The waves were too high, so the boat did not leave.'),
      b('아름드리', '두 팔을 벌려 안아야 할 만큼 굵은 나무', 'a tree so thick that you need both arms to hug it', '마을 앞에 아름드리 느티나무가 있어요', 'There is a huge zelkova tree in front of the village.'),
    ],
  },
  {
    id: 'b2', source: SOURCE, written: WRITTEN,
    title: { en: 'Heart and people', ko: '마음과 사람' },
    words: [
      b('정', '오래 함께 지내며 생기는 따뜻한 마음', 'warm attachment that grows from spending time together', '같이 지내다 보니 친구들과 정이 들었어요', 'After spending time together, I grew close to my friends.'),
      b('눈치', '말하지 않아도 남의 마음과 분위기를 알아채는 힘', 'the knack of sensing how others feel without being told', '민수는 눈치가 빨라서 금방 알아챘어요', 'Minsu reads the room well, so he noticed right away.'),
      b('설렘', '기대 때문에 마음이 들떠 두근거림', 'a fluttering, excited feeling of looking forward to something', '첫 수업 날 아침에는 설렘이 가득했어요', 'The morning of my first class was full of excitement.'),
      b('그리움', '보고 싶어서 마음이 애타는 느낌', 'longing for someone or somewhere far away', '고향 음식을 보니 그리움이 밀려와요', 'Seeing food from home brings a wave of longing.'),
      b('시나브로', '모르는 사이에 조금씩 조금씩', 'little by little, without anyone noticing', '한국어 실력이 시나브로 늘었어요', 'My Korean got better little by little.'),
      b('오롯이', '모자라거나 나뉘지 않고 온전하게', 'wholly, with nothing missing or shared', '주말은 오롯이 나를 위해 쓸 거예요', 'I will spend the weekend entirely on myself.'),
      b('포근하다', '따뜻하고 부드러워 마음이 편안하다', 'cozy, soft and warm in a comforting way', '이불이 포근해서 금방 잠들었어요', 'The blanket was so cozy that I fell asleep quickly.'),
      b('아련하다', '흐릿하게 떠올라 마음이 아릿하다', 'faint and bittersweet, like a distant memory', '어릴 때 기억이 아련하게 떠올라요', 'A faint memory from my childhood comes back to me.'),
      b('도담도담', '어린아이가 탈 없이 잘 자라는 모양', 'the way a small child grows up healthy and well', '조카가 도담도담 잘 자라고 있어요', 'My little nephew is growing up healthy and well.'),
      b('마중', '오는 사람을 맞으러 나가는 일', 'going out to meet someone who is arriving', '공항으로 친구를 마중 나갔어요', 'I went to the airport to meet my friend.'),
    ],
  },
];

export const getBeautiful = (id: string) => BEAUTIFUL_SETS.find((s) => s.id === id);
export const beautifulLessonId = (s: BeautifulSet) => `beautiful/${s.id}`;
/** Practice order: each word, then its example sentence. The Korean meaning is shown with the word. */
export const beautifulItems = (s: BeautifulSet): Item[] =>
  s.words.flatMap((w) => [{ text: w.word, en: w.en, note: w.ko }, { text: w.example, en: w.exampleEn }]);
