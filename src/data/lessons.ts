import { JAMO_NAMES } from '../lib/jamo';

export interface Item {
  text: string;
  /** Romanization shown under the text (beginners). */
  roman?: string;
  /** English meaning. */
  en?: string;
}

export interface Lesson {
  id: string;
  stage: 1 | 2 | 3 | 4 | 5;
  title: { en: string; ko: string };
  desc: { en: string; ko: string };
  items: Item[];
}

export const STAGES = [
  { n: 1, en: 'Letters', ko: '자음과 모음', descEn: 'Meet the consonants and vowels and find them on the keyboard.', descKo: '자음과 모음을 만나고 자판에서 찾아요.' },
  { n: 2, en: 'Build Syllables', ko: '글자 조립', descEn: 'Put consonants and vowels together to build Hangul blocks.', descKo: '자음과 모음을 합쳐 한글 글자를 조립해요.' },
  { n: 3, en: 'Short Words', ko: '짧은 단어', descEn: 'Everyday words from the world of K-pop.', descKo: 'K-POP 세계의 일상 단어들.' },
  { n: 4, en: 'Short Sentences', ko: '짧은 문장', descEn: 'Greetings and fan phrases.', descKo: '인사말과 팬 문장.' },
  { n: 5, en: 'Long Sentences', ko: '긴 문장', descEn: 'Longer sentences with spacing and endings.', descKo: '띄어쓰기와 어미가 있는 긴 문장.' },
] as const;

const VOWEL_NAMES: Record<string, string> = {
  ㅏ: '아', ㅓ: '어', ㅗ: '오', ㅜ: '우', ㅡ: '으', ㅣ: '이', ㅑ: '야', ㅕ: '여', ㅛ: '요', ㅠ: '유', ㅐ: '애', ㅔ: '에', ㅒ: '얘', ㅖ: '예',
};
const j = (chars: string, romans: string[]): Item[] =>
  chars.split('').map((text, i) => {
    const n = JAMO_NAMES[text];
    return { text, roman: romans[i], en: n ? `${n.ko} (${n.roman})` : VOWEL_NAMES[text] ? `“${VOWEL_NAMES[text]}”` : undefined };
  });

export const LESSONS: Lesson[] = [
  {
    id: 'home-row',
    stage: 1,
    title: { en: 'Home Row', ko: '가운데 줄' },
    desc: { en: 'ㅁ ㄴ ㅇ ㄹ ㅎ ㅗ ㅓ ㅏ ㅣ', ko: 'ㅁ ㄴ ㅇ ㄹ ㅎ ㅗ ㅓ ㅏ ㅣ' },
    items: j('ㅁㄴㅇㄹㅎㅗㅓㅏㅣㅁㄴㅇㄹㅎㅗㅓㅏㅣ', [
      'm', 'n', 'ng/-', 'r/l', 'h', 'o', 'eo', 'a', 'i', 'm', 'n', 'ng/-', 'r/l', 'h', 'o', 'eo', 'a', 'i',
    ]),
  },
  {
    id: 'top-row',
    stage: 1,
    title: { en: 'Top Row', ko: '윗줄' },
    desc: { en: 'ㅂ ㅈ ㄷ ㄱ ㅅ ㅛ ㅕ ㅑ ㅐ ㅔ', ko: 'ㅂ ㅈ ㄷ ㄱ ㅅ ㅛ ㅕ ㅑ ㅐ ㅔ' },
    items: j('ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ', [
      'b', 'j', 'd', 'g', 's', 'yo', 'yeo', 'ya', 'ae', 'e', 'b', 'j', 'd', 'g', 's', 'yo', 'yeo', 'ya', 'ae', 'e',
    ]),
  },
  {
    id: 'bottom-row',
    stage: 1,
    title: { en: 'Bottom Row', ko: '아랫줄' },
    desc: { en: 'ㅋ ㅌ ㅊ ㅍ ㅠ ㅜ ㅡ', ko: 'ㅋ ㅌ ㅊ ㅍ ㅠ ㅜ ㅡ' },
    items: j('ㅋㅌㅊㅍㅠㅜㅡㅋㅌㅊㅍㅠㅜㅡ', [
      'k', 't', 'ch', 'p', 'yu', 'u', 'eu', 'k', 't', 'ch', 'p', 'yu', 'u', 'eu',
    ]),
  },
  {
    id: 'shift',
    stage: 1,
    title: { en: 'Shift Keys', ko: '쌍자음 (Shift)' },
    desc: { en: 'Hold Shift: ㅃ ㅉ ㄸ ㄲ ㅆ ㅒ ㅖ', ko: 'Shift를 누르고: ㅃ ㅉ ㄸ ㄲ ㅆ ㅒ ㅖ' },
    items: j('ㅃㅉㄸㄲㅆㅒㅖㅃㅉㄸㄲㅆㅒㅖ', [
      'pp', 'jj', 'tt', 'kk', 'ss', 'yae', 'ye', 'pp', 'jj', 'tt', 'kk', 'ss', 'yae', 'ye',
    ]),
  },
  {
    id: 'basic-syllables',
    stage: 2,
    title: { en: 'Consonant + ㅏ', ko: '가나다라' },
    desc: { en: 'The Korean alphabet song order', ko: '가나다라 순서로' },
    items: j('가나다라마바사아자차카타파하', [
      'ga', 'na', 'da', 'ra', 'ma', 'ba', 'sa', 'a', 'ja', 'cha', 'ka', 'ta', 'pa', 'ha',
    ]),
  },
  {
    id: 'vowel-syllables',
    stage: 2,
    title: { en: 'Vowel Syllables', ko: '아야어여' },
    desc: { en: 'ㅇ + each vowel', ko: 'ㅇ + 모음' },
    items: j('아야어여오요우유으이애에', [
      'a', 'ya', 'eo', 'yeo', 'o', 'yo', 'u', 'yu', 'eu', 'i', 'ae', 'e',
    ]),
  },
  {
    id: 'final-consonants',
    stage: 2,
    title: { en: 'Final Consonants', ko: '받침' },
    desc: { en: 'Blocks that end in a consonant (batchim)', ko: '받침이 있는 글자' },
    items: j('안은일말밤집옷강곡감간달', [
      'an', 'eun', 'il', 'mal', 'bam', 'jip', 'ot', 'gang', 'gok', 'gam', 'gan', 'dal',
    ]),
  },
  {
    id: 'compound-vowels',
    stage: 2,
    title: { en: 'Compound Vowels', ko: '겹모음' },
    desc: { en: 'ㅘ ㅝ ㅟ ㅢ — two keys, one sound', ko: 'ㅘ ㅝ ㅟ ㅢ — 키 두 개, 소리 하나' },
    items: j('과워위의와웨왜외뭐귀회쥐', [
      'gwa', 'wo', 'wi', 'ui', 'wa', 'we', 'wae', 'oe', 'mwo', 'gwi', 'hoe', 'jwi',
    ]),
  },
  {
    id: 'kpop-words-1',
    stage: 3,
    title: { en: 'On Stage', ko: '무대 위에서' },
    desc: { en: 'Words you hear at every concert', ko: '콘서트에서 자주 듣는 말' },
    items: [
      { text: '노래', roman: 'norae', en: 'song' },
      { text: '가수', roman: 'gasu', en: 'singer' },
      { text: '무대', roman: 'mudae', en: 'stage' },
      { text: '춤', roman: 'chum', en: 'dance' },
      { text: '팬', roman: 'paen', en: 'fan' },
      { text: '앨범', roman: 'aelbeom', en: 'album' },
      { text: '콘서트', roman: 'konseoteu', en: 'concert' },
      { text: '아이돌', roman: 'aidol', en: 'idol' },
      { text: '응원', roman: 'eungwon', en: 'cheering' },
      { text: '노래방', roman: 'noraebang', en: 'karaoke room' },
    ],
  },
  {
    id: 'kpop-words-2',
    stage: 3,
    title: { en: 'Feelings & Dreams', ko: '마음과 꿈' },
    desc: { en: 'Words from songs about love and hope', ko: '사랑과 희망의 단어들' },
    items: [
      { text: '사랑', roman: 'sarang', en: 'love' },
      { text: '별', roman: 'byeol', en: 'star' },
      { text: '꿈', roman: 'kkum', en: 'dream' },
      { text: '하늘', roman: 'haneul', en: 'sky' },
      { text: '마음', roman: 'maeum', en: 'heart / mind' },
      { text: '친구', roman: 'chingu', en: 'friend' },
      { text: '행복', roman: 'haengbok', en: 'happiness' },
      { text: '미소', roman: 'miso', en: 'smile' },
      { text: '빛', roman: 'bit', en: 'light' },
      { text: '함께', roman: 'hamkke', en: 'together' },
    ],
  },
  {
    id: 'kpop-words-3',
    stage: 3,
    title: { en: 'Korea Trip', ko: '한국 여행' },
    desc: { en: 'Places and foods a fan wants to visit', ko: '팬이 가고 싶은 곳, 먹고 싶은 것' },
    items: [
      { text: '한국', roman: 'hanguk', en: 'Korea' },
      { text: '서울', roman: 'seoul', en: 'Seoul' },
      { text: '한글', roman: 'hangeul', en: 'Hangul' },
      { text: '김밥', roman: 'gimbap', en: 'gimbap' },
      { text: '떡볶이', roman: 'tteokbokki', en: 'spicy rice cakes' },
      { text: '라면', roman: 'ramyeon', en: 'ramen' },
      { text: '카페', roman: 'kape', en: 'cafe' },
      { text: '지하철', roman: 'jihacheol', en: 'subway' },
      { text: '공항', roman: 'gonghang', en: 'airport' },
      { text: '여행', roman: 'yeohaeng', en: 'trip' },
    ],
  },
  {
    id: 'greetings',
    stage: 4,
    title: { en: 'Greetings', ko: '인사말' },
    desc: { en: 'The first phrases every learner needs', ko: '처음 배우는 인사말' },
    items: [
      { text: '안녕하세요', roman: 'annyeonghaseyo', en: 'Hello' },
      { text: '감사합니다', roman: 'gamsahamnida', en: 'Thank you' },
      { text: '만나서 반갑습니다', roman: 'mannaseo bangapseumnida', en: 'Nice to meet you' },
      { text: '저는 학생입니다', roman: 'jeoneun haksaengimnida', en: 'I am a student' },
      { text: '한국어를 배워요', roman: 'hangugeoreul baewoyo', en: 'I am learning Korean' },
      { text: '잘 부탁드립니다', roman: 'jal butakdeurimnida', en: 'Please take care of me' },
      { text: '또 만나요', roman: 'tto mannayo', en: 'See you again' },
      { text: '안녕히 가세요', roman: 'annyeonghi gaseyo', en: 'Goodbye' },
    ],
  },
  {
    id: 'fan-phrases',
    stage: 4,
    title: { en: 'Fan Phrases', ko: '팬 문장' },
    desc: { en: 'Original sentences about music and dreams', ko: '음악과 꿈에 대한 문장' },
    items: [
      { text: '오늘도 노래를 불러요', roman: 'oneuldo noraereul bulleoyo', en: 'I sing a song today too' },
      { text: '별처럼 빛나는 무대', roman: 'byeolcheoreom binnaneun mudae', en: 'A stage that shines like a star' },
      { text: '함께 춤을 춰요', roman: 'hamkke chumeul chwoyo', en: "Let's dance together" },
      { text: '꿈을 향해 달려가요', roman: 'kkumeul hyanghae dallyeogayo', en: 'I run toward my dream' },
      { text: '내가 제일 좋아하는 노래', roman: 'naega jeil joahaneun norae', en: 'My favorite song' },
      { text: '콘서트에서 만나요', roman: 'konseoteueseo mannayo', en: "See you at the concert" },
      { text: '한글은 정말 재미있어요', roman: 'hangeureun jeongmal jaemiisseoyo', en: 'Hangul is really fun' },
      { text: '매일 조금씩 연습해요', roman: 'maeil jogeumssik yeonseuphaeyo', en: 'I practice a little every day' },
    ],
  },
  {
    id: 'long-1',
    stage: 5,
    title: { en: 'My Korean Study', ko: '나의 한국어 공부' },
    desc: { en: 'Long sentences about learning and music', ko: '공부와 음악에 대한 긴 문장' },
    items: [
      { text: '저는 한국어를 배우고 있는 학생이고 매일 한글을 연습해요', en: 'I am a student learning Korean and I practice Hangul every day' },
      { text: '한글은 자음과 모음을 조합해서 만드는 아주 과학적인 글자예요', en: 'Hangul is a very scientific alphabet made by combining consonants and vowels' },
      { text: '처음에는 어렵지만 조금씩 연습하면 누구나 빠르게 칠 수 있어요', en: 'It is hard at first, but anyone can type fast with a little practice' },
      { text: '좋아하는 노래의 제목을 한글로 직접 쓸 수 있다면 정말 멋질 거예요', en: "It would be great to write my favorite song's title in Hangul myself" },
      { text: '천천히 정확하게 치는 것이 빠르게 치는 것보다 더 중요해요', en: 'Typing slowly and accurately matters more than typing fast' },
    ],
  },
  {
    id: 'long-2',
    stage: 5,
    title: { en: 'Trip & Friends', ko: '여행과 친구' },
    desc: { en: 'Long sentences about plans and friends', ko: '계획과 친구에 대한 긴 문장' },
    items: [
      { text: '주말에는 친구들과 함께 콘서트에 가서 신나게 노래를 부르고 싶어요', en: 'On weekends I want to go to a concert with friends and sing happily' },
      { text: '서울에 가면 맛있는 떡볶이를 먹고 지하철을 타고 여기저기 구경할 거예요', en: "When I go to Seoul I'll eat tteokbokki and ride the subway to see the sights" },
      { text: '방학 동안 한국에 가서 한국어를 더 열심히 공부하고 싶어요', en: 'During vacation I want to go to Korea and study Korean harder' },
      { text: '우리 반 친구들은 모두 한국 음악을 좋아해서 매주 함께 모여요', en: 'All my classmates love Korean music, so we meet every week' },
      { text: '선생님께서 오늘 새로운 단어를 열 개나 가르쳐 주셨어요', en: 'The teacher taught us ten new words today' },
    ],
  },
];

export function getLesson(id: string) {
  return LESSONS.find((l) => l.id === id);
}
