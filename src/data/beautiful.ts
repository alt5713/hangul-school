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
  {
    id: 'b3', source: SOURCE, written: WRITTEN,
    title: { en: 'Seasons and time of day', ko: '계절과 하루' },
    words: [
      b('봄볕', '봄에 따스하게 내리쬐는 햇볕', 'warm spring sunshine', '봄볕이 따뜻해서 밖에 나가고 싶어요', 'The spring sun is so warm that I want to go outside.'),
      b('첫눈', '그해 겨울에 처음으로 내리는 눈', 'the first snow of the winter', '첫눈이 오면 같이 만나요', 'Let’s meet when the first snow falls.'),
      b('함박눈', '굵고 탐스럽게 펑펑 내리는 눈', 'big, fluffy snowflakes falling thickly', '아침부터 함박눈이 펑펑 내려요', 'Big, fluffy snow has been falling since morning.'),
      b('가랑비', '가늘게 조용히 내리는 비', 'a fine, quiet drizzle', '가랑비가 조용히 내리고 있어요', 'A fine drizzle is falling quietly.'),
      b('장마', '여름에 여러 날 이어서 내리는 비, 또는 그런 때', 'the long summer rainy season', '장마가 시작돼서 우산을 챙겼어요', 'The rainy season has started, so I took an umbrella.'),
      b('무더위', '습기가 많아 찌는 듯이 견디기 힘든 더위', 'hot, sticky, stifling summer heat', '무더위에는 물을 자주 마셔요', 'In the sticky heat, I drink water often.'),
      b('단풍', '가을에 나뭇잎이 붉고 노랗게 물드는 것', 'leaves turning red and yellow in autumn', '주말에 단풍 구경을 갔어요', 'I went to see the autumn leaves at the weekend.'),
      b('해돋이', '해가 막 솟아오르는 때, 또는 그 모습', 'the moment the sun comes up', '새해 첫날 바다에서 해돋이를 봤어요', 'I watched the sun rise over the sea on New Year’s Day.'),
      b('땅거미', '해가 진 뒤 주위가 어둑어둑해지는 때', 'the gathering darkness just after sunset', '땅거미가 지면 집에 돌아가요', 'When dusk falls, I go back home.'),
      b('어스름', '빛이 조금 남아 어둑한 상태', 'the dim half-light at dusk or dawn', '저녁 어스름에 가로등이 켜졌어요', 'The street lights came on in the evening half-light.'),
    ],
  },
  {
    id: 'b4', source: SOURCE, written: WRITTEN,
    title: { en: 'Everyday life together', ko: '함께 사는 생활' },
    words: [
      b('우리', '나를 포함한 여러 사람. 한국어에서는 내 집이나 내 가족을 말할 때도 쓴다', '“we / our”; Koreans also say it for “my” home or family', '우리 엄마는 요리를 잘해요', 'My mum is a good cook.'),
      b('손맛', '음식을 만드는 사람의 솜씨에서 나오는 맛', 'the special taste that comes from the cook’s own hands', '할머니 손맛이 그리워요', 'I miss the taste of my grandma’s cooking.'),
      b('덤', '물건을 살 때 값에 더해 조금 더 얹어 주는 것', 'a little extra the seller adds for free', '시장에서 사과 하나를 덤으로 받았어요', 'At the market I got one more apple for free.'),
      b('끼니', '아침, 점심, 저녁처럼 때를 맞춰 먹는 밥', 'a meal eaten at its usual time', '바빠도 끼니는 거르지 마세요', 'Even when you are busy, do not skip meals.'),
      b('나들이', '집을 떠나 가까운 곳에 잠시 다녀오는 일', 'a short outing not far from home', '날씨가 좋아서 가족과 나들이를 갔어요', 'The weather was nice, so we went on a family outing.'),
      b('살림', '한 집안을 꾸려 가는 일', 'running a household', '혼자 살림을 하니 할 일이 많아요', 'Running a home on my own, I have a lot to do.'),
      b('품앗이', '힘든 일을 서로 번갈아 거들어 주는 일', 'taking turns helping each other with hard work', '이웃끼리 품앗이로 김장을 했어요', 'The neighbours took turns helping each other make kimchi.'),
      b('소꿉친구', '아주 어릴 때부터 함께 놀며 자란 친구', 'a friend you have played with since early childhood', '소꿉친구와 지금도 자주 만나요', 'I still often meet my childhood friend.'),
      b('고즈넉하다', '조용하고 아늑하다', 'quiet, still and peaceful', '산속 절이 참 고즈넉해요', 'The temple in the mountains is very quiet and peaceful.'),
      b('한가위', '음력 팔월 보름날, 추석', 'Chuseok, the autumn harvest full-moon holiday', '한가위에는 온 가족이 모여요', 'At Chuseok the whole family gets together.'),
    ],
  },
];

export const getBeautiful = (id: string) => BEAUTIFUL_SETS.find((s) => s.id === id);
export const beautifulLessonId = (s: BeautifulSet) => `beautiful/${s.id}`;
/** Practice order: each word, then its example sentence. The Korean meaning is shown with the word. */
export const beautifulItems = (s: BeautifulSet): Item[] =>
  s.words.flatMap((w) => [{ text: w.word, en: w.en, note: w.ko }, { text: w.example, en: w.exampleEn }]);
