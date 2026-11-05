/**
 * University / language-school Hangul course.
 * 4 levels, 23 units. Level 1 units only use letters introduced so far (enforced by tests/curriculum.test.ts).
 */
import { FINALS, INITIALS, VOWELS, disassemble } from '../lib/jamo';
import { romanize } from '../lib/romanize';

export interface Item {
  text: string;
  roman?: string;
  en?: string;
}
export interface PracticeSet {
  id: string;
  title: Bi;
  items: Item[];
}
export type Bi = { en: string; ko: string };
export interface Chart {
  rows: string[];
  /** Vowels, or finals when `vowel` is set. */
  cols: string[];
  vowel?: string;
}
export interface Unit {
  id: string;
  no: number;
  level: 1 | 2 | 3 | 4;
  kind: 'hangul' | 'words' | 'sentences' | 'paragraph';
  title: Bi;
  goal: Bi;
  notes?: Bi[];
  /** New jamo introduced in this unit (Level 1). */
  letters?: string[];
  chart?: Chart;
  /** Syllable drill, space separated groups. */
  syl?: string;
  words: Item[];
}

export const LEVELS: { n: 1 | 2 | 3 | 4; title: Bi; desc: Bi }[] = [
  { n: 1, title: { en: 'Hangul Foundations', ko: '한글 기초' }, desc: { en: 'Every letter, how blocks are built, final consonants.', ko: '모든 자모, 글자 조립 원리, 받침.' } },
  { n: 2, title: { en: 'First Words', ko: '기초 단어' }, desc: { en: 'Classroom, numbers, family, food and K-culture words.', ko: '교실·숫자·가족·음식·한류 단어.' } },
  { n: 3, title: { en: 'Short Sentences', ko: '짧은 문장' }, desc: { en: 'Core polite patterns: 이에요, 은/는, 을/를, 에/에서.', ko: '핵심 문형: 이에요, 은/는, 을/를, 에/에서.' } },
  { n: 4, title: { en: 'Long Sentences', ko: '긴 문장' }, desc: { en: 'Self-introduction, daily routine, travel plans.', ko: '자기소개, 하루 일과, 여행 계획.' } },
];

const W = (...rows: string[]): Item[] =>
  rows.map((r) => {
    const [text, en, roman] = r.split('|');
    return { text, en, roman };
  });

export const UNITS: Unit[] = [
  {
    id: 'u01', no: 1, level: 1, kind: 'hangul',
    title: { en: 'Basic Vowels', ko: '기본 모음' },
    goal: { en: 'Read and type the six basic vowels ㅏ ㅓ ㅗ ㅜ ㅡ ㅣ.', ko: '기본 모음 ㅏ ㅓ ㅗ ㅜ ㅡ ㅣ를 읽고 쳐요.' },
    notes: [
      { en: 'Vowels are built from three shapes: a dot for heaven (·), a flat line for earth (ㅡ) and a standing line for people (ㅣ).', ko: '모음은 하늘(·), 땅(ㅡ), 사람(ㅣ) 세 모양으로 만들어요.' },
      { en: 'A vowel never stands alone in a word. A silent ㅇ fills the consonant spot: 아, 어, 오.', ko: '모음은 혼자 쓰지 않아요. 소리 없는 ㅇ이 자리를 채워요: 아, 어, 오.' },
    ],
    letters: ['ㅇ', 'ㅏ', 'ㅓ', 'ㅗ', 'ㅜ', 'ㅡ', 'ㅣ'],
    chart: { rows: ['ㅇ'], cols: ['ㅏ', 'ㅓ', 'ㅗ', 'ㅜ', 'ㅡ', 'ㅣ'] },
    syl: '아어오우으이',
    words: W('아이|child', '오이|cucumber', '아우|younger sibling', '이|two / tooth', '오|five'),
  },
  {
    id: 'u02', no: 2, level: 1, kind: 'hangul',
    title: { en: 'Consonants ㄱ ㄴ ㄷ ㄹ ㅁ', ko: '자음 ㄱ ㄴ ㄷ ㄹ ㅁ' },
    goal: { en: 'Learn 기역 니은 디귿 리을 미음 and build consonant + vowel blocks.', ko: '기역·니은·디귿·리을·미음을 익히고 자음+모음 글자를 만들어요.' },
    notes: [
      { en: 'Vertical vowels (ㅏ ㅓ ㅣ) go to the RIGHT of the consonant: 가, 너, 디.', ko: '세로 모음(ㅏ ㅓ ㅣ)은 자음 오른쪽에: 가, 너, 디.' },
      { en: 'Horizontal vowels (ㅗ ㅜ ㅡ) go UNDER the consonant: 고, 누, 드.', ko: '가로 모음(ㅗ ㅜ ㅡ)은 자음 아래에: 고, 누, 드.' },
      { en: 'The consonant shapes copy the mouth: ㄱ the tongue root, ㄴ the tongue tip touching the gums, ㅁ the closed lips.', ko: '자음 모양은 발음 기관을 본떴어요: ㄱ 혀뿌리, ㄴ 혀끝, ㅁ 입술.' },
    ],
    letters: ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ'],
    chart: { rows: ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ'], cols: ['ㅏ', 'ㅓ', 'ㅗ', 'ㅜ', 'ㅡ', 'ㅣ'] },
    syl: '가나다라마 거너더러머 고노도로모 구누두루무 기니디리미',
    words: W('나라|country', '나무|tree', '구두|shoes', '가구|furniture', '고기|meat', '아기|baby', '다리|leg / bridge', '머리|head', '너무|too (much)', '어디|where', '드라마|drama', '거기|there'),
  },
  {
    id: 'u03', no: 3, level: 1, kind: 'hangul',
    title: { en: 'Consonants ㅂ ㅅ ㅈ ㅊ', ko: '자음 ㅂ ㅅ ㅈ ㅊ' },
    goal: { en: 'Learn 비읍 시옷 지읒 치읓 and read two- and three-block words.', ko: '비읍·시옷·지읒·치읓을 익히고 두세 글자 단어를 읽어요.' },
    notes: [
      { en: 'ㅊ is ㅈ with an extra stroke: the stroke means a puff of air (aspiration).', ko: 'ㅊ은 ㅈ에 획을 더한 글자예요. 획이 더해지면 숨이 세게 나가요.' },
    ],
    letters: ['ㅂ', 'ㅅ', 'ㅈ', 'ㅊ'],
    chart: { rows: ['ㅂ', 'ㅅ', 'ㅈ', 'ㅊ'], cols: ['ㅏ', 'ㅓ', 'ㅗ', 'ㅜ', 'ㅡ', 'ㅣ'] },
    syl: '바버보부비 사서소수시 자저조주지 차처초추치',
    words: W('바다|sea', '바지|pants', '모자|hat', '사자|lion', '버스|bus', '아버지|father', '어머니|mother', '두부|tofu', '지도|map', '기차|train', '치마|skirt', '주스|juice'),
  },
  {
    id: 'u04', no: 4, level: 1, kind: 'hangul',
    title: { en: 'Consonants ㅋ ㅌ ㅍ ㅎ', ko: '자음 ㅋ ㅌ ㅍ ㅎ' },
    goal: { en: 'Learn the aspirated consonants and finish all 14 basic consonants.', ko: '거센소리를 익혀 기본 자음 14개를 모두 배워요.' },
    notes: [
      { en: 'Add a stroke, add breath: ㄱ→ㅋ, ㄷ→ㅌ, ㅂ→ㅍ, ㅈ→ㅊ. Hold paper in front of your mouth — it should move.', ko: '획을 더하면 숨이 세져요: ㄱ→ㅋ, ㄷ→ㅌ, ㅂ→ㅍ, ㅈ→ㅊ. 입 앞의 종이가 흔들려야 해요.' },
    ],
    letters: ['ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'],
    chart: { rows: ['ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'], cols: ['ㅏ', 'ㅓ', 'ㅗ', 'ㅜ', 'ㅡ', 'ㅣ'] },
    syl: '카커코쿠키 타터토투티 파퍼포푸피 하허호후히',
    words: W('커피|coffee', '코|nose', '토마토|tomato', '포도|grapes', '피아노|piano', '하마|hippo', '호수|lake', '키|height', '하나|one', '파도|wave', '허리|waist', '바나나|banana'),
  },
  {
    id: 'u05', no: 5, level: 1, kind: 'hangul',
    title: { en: 'Y-Vowels and ㅐ ㅔ', ko: '이중모음 ㅑ ㅕ ㅛ ㅠ, ㅐ ㅔ' },
    goal: { en: 'Add a second stroke for a "y" sound, and learn ㅐ / ㅔ.', ko: '획을 하나 더해 "y" 소리를 만들고 ㅐ·ㅔ를 익혀요.' },
    notes: [
      { en: 'One more short stroke adds "y": ㅏ→ㅑ (ya), ㅓ→ㅕ (yeo), ㅗ→ㅛ (yo), ㅜ→ㅠ (yu).', ko: '짧은 획을 하나 더하면 "y" 소리: ㅏ→ㅑ, ㅓ→ㅕ, ㅗ→ㅛ, ㅜ→ㅠ.' },
      { en: 'ㅐ and ㅔ sound almost the same in modern Seoul Korean. Learn the spelling with each word.', ko: 'ㅐ와 ㅔ는 요즘 발음이 거의 같아요. 단어마다 철자를 익혀요.' },
    ],
    letters: ['ㅑ', 'ㅕ', 'ㅛ', 'ㅠ', 'ㅐ', 'ㅔ'],
    chart: { rows: ['ㅇ', 'ㄱ', 'ㄴ', 'ㅁ', 'ㅎ'], cols: ['ㅑ', 'ㅕ', 'ㅛ', 'ㅠ', 'ㅐ', 'ㅔ'] },
    syl: '야여요유애에 갸겨교규개게 햐혀효휴해헤',
    words: W('야구|baseball', '여우|fox', '요리|cooking', '휴지|tissue', '우유|milk', '여자|woman', '개|dog', '새|bird', '배|pear / ship', '네|yes', '노래|song', '메뉴|menu', '어제|yesterday'),
  },
  {
    id: 'u06', no: 6, level: 1, kind: 'hangul',
    title: { en: 'Tense Consonants', ko: '된소리 ㄲ ㄸ ㅃ ㅆ ㅉ' },
    goal: { en: 'Type double consonants with Shift and hear the tense sound.', ko: 'Shift로 쌍자음을 치고 된소리를 들어 봐요.' },
    notes: [
      { en: 'Doubling a consonant makes it tense: no breath, tight throat. ㄱ→ㄲ, ㄷ→ㄸ, ㅂ→ㅃ, ㅅ→ㅆ, ㅈ→ㅉ.', ko: '자음을 겹치면 된소리: 숨 없이 목에 힘을 줘요. ㄱ→ㄲ, ㄷ→ㄸ, ㅂ→ㅃ, ㅅ→ㅆ, ㅈ→ㅉ.' },
      { en: 'On the keyboard: hold Shift and press the single consonant key.', ko: '자판에서는 Shift를 누른 채 홑자음 키를 눌러요.' },
    ],
    letters: ['ㄲ', 'ㄸ', 'ㅃ', 'ㅆ', 'ㅉ'],
    chart: { rows: ['ㄲ', 'ㄸ', 'ㅃ', 'ㅆ', 'ㅉ'], cols: ['ㅏ', 'ㅓ', 'ㅗ', 'ㅜ', 'ㅣ'] },
    syl: '까따빠싸짜 꺼떠뻐써쩌 꼬또뽀쏘쪼 꾸뚜뿌쑤쭈',
    words: W('아빠|dad', '오빠|older brother (said by a female)', '토끼|rabbit', '까치|magpie', '꼬리|tail', '어깨|shoulder', '뽀뽀|kiss', '쓰레기|trash', '아저씨|mister', '뿌리|root', '따로|separately'),
  },
  {
    id: 'u07', no: 7, level: 1, kind: 'hangul',
    title: { en: 'Compound Vowels', ko: '겹모음 ㅘ ㅝ ㅟ ㅢ …' },
    goal: { en: 'Combine two vowels into one: ㅗ+ㅏ=ㅘ, ㅜ+ㅓ=ㅝ, ㅡ+ㅣ=ㅢ.', ko: '모음 두 개를 합쳐요: ㅗ+ㅏ=ㅘ, ㅜ+ㅓ=ㅝ, ㅡ+ㅣ=ㅢ.' },
    notes: [
      { en: 'ㅘ ㅙ ㅚ start with ㅗ, ㅝ ㅞ ㅟ start with ㅜ. Type the two vowel keys one after the other.', ko: 'ㅘ ㅙ ㅚ는 ㅗ로, ㅝ ㅞ ㅟ는 ㅜ로 시작해요. 모음 키 두 개를 차례로 쳐요.' },
      { en: 'These vowels wrap the consonant from below and the right: 과, 뭐, 의.', ko: '겹모음은 자음 아래와 오른쪽을 감싸요: 과, 뭐, 의.' },
    ],
    letters: ['ㅒ', 'ㅖ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅢ'],
    chart: { rows: ['ㅇ', 'ㄱ', 'ㅎ'], cols: ['ㅘ', 'ㅙ', 'ㅚ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅢ'] },
    syl: '얘예와왜외 워웨위의 과괴궈귀 뭐쥐휘회',
    words: W('사과|apple', '과자|snack', '의자|chair', '의사|doctor', '회사|company', '뭐|what', '귀|ear', '쥐|mouse', '가위|scissors', '돼지|pig', '최고|the best', '시계|clock'),
  },
  {
    id: 'u08', no: 8, level: 1, kind: 'hangul',
    title: { en: 'Final Consonants I', ko: '받침 ① ㄱ ㄴ ㄹ ㅁ ㅂ ㅇ' },
    goal: { en: 'Put a consonant at the bottom of a block (batchim).', ko: '글자 아래에 자음(받침)을 붙여요.' },
    notes: [
      { en: 'A block can end with a consonant under it: 가 + ㄴ = 간, 하 + ㄱ = 학.', ko: '글자 아래에 받침이 붙어요: 가 + ㄴ = 간, 하 + ㄱ = 학.' },
      { en: 'However many letters are used, final consonants make only 7 sounds: ㄱ ㄴ ㄷ ㄹ ㅁ ㅂ ㅇ.', ko: '받침 소리는 일곱 가지뿐이에요: ㄱ ㄴ ㄷ ㄹ ㅁ ㅂ ㅇ.' },
      { en: 'ㅇ at the bottom is NOT silent: it is "ng" as in "sing" — 방 (bang).', ko: '받침 ㅇ은 소리가 있어요. "ng" 소리예요: 방.' },
    ],
    chart: { rows: ['ㄱ', 'ㅎ', 'ㅂ'], cols: ['ㄱ', 'ㄴ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅇ'], vowel: 'ㅏ' },
    syl: '각간갈감갑강 학한할함합항 곡곤골곰곱공',
    words: W('안녕|hi', '한국|Korea', '학교|school|hakgyo', '학생|student|haksaeng', '친구|friend', '선생님|teacher', '사랑|love', '음악|music', '김밥|gimbap', '물|water', '집|house', '방|room'),
  },
  {
    id: 'u09', no: 9, level: 1, kind: 'hangul',
    title: { en: 'Final Consonants II', ko: '받침 ② 대표음과 겹받침' },
    goal: { en: 'Read finals that change sound (옷, 꽃, 앞) and double finals (닭, 값).', ko: '소리가 바뀌는 받침(옷, 꽃, 앞)과 겹받침(닭, 값)을 읽어요.' },
    notes: [
      { en: 'ㄷ ㅅ ㅆ ㅈ ㅊ ㅌ ㅎ at the bottom all sound like "t"; ㄲ ㅋ sound like "k"; ㅍ sounds like "p".', ko: '받침 ㄷ ㅅ ㅆ ㅈ ㅊ ㅌ ㅎ은 [ㄷ], ㄲ ㅋ은 [ㄱ], ㅍ은 [ㅂ]으로 소리 나요.' },
      { en: 'When the next block starts with ㅇ, the final consonant moves over: 있어요 → [이써요].', ko: '뒤 글자가 ㅇ으로 시작하면 받침이 넘어가요: 있어요 → [이써요].' },
      { en: 'Double finals (ㄺ ㅄ ㄵ …) are typed as two keys but usually only one is pronounced: 닭 [닥], 값 [갑].', ko: '겹받침은 키 두 개로 치지만 보통 하나만 소리 나요: 닭[닥], 값[갑].' },
    ],
    chart: { rows: ['ㄴ', 'ㅂ'], cols: ['ㅅ', 'ㅈ', 'ㅊ', 'ㅌ', 'ㅎ', 'ㄲ'], vowel: 'ㅏ' },
    syl: '낫낮낯낱낳 밖엌앞 있었',
    words: W('옷|clothes|ot', '꽃|flower|kkot', '밖|outside|bak', '부엌|kitchen|bueok', '앞|front|ap', '낮|daytime|nat', '있어요|there is / have|isseoyo', '없어요|there is not|eopseoyo', '닭|chicken|dak', '값|price|gap', '앉다|to sit|antta', '읽다|to read|ikta'),
  },
  {
    id: 'u10', no: 10, level: 1, kind: 'hangul',
    title: { en: 'Hangul Review', ko: '한글 총정리' },
    goal: { en: 'Read and type any Korean word. Pass this test to finish Hangul foundations.', ko: '어떤 단어든 읽고 쳐요. 이 테스트를 통과하면 한글 기초 완료!' },
    notes: [
      { en: 'Check the three rules: vowel position (right / under), batchim at the bottom, silent ㅇ at the start.', ko: '세 가지 규칙 점검: 모음 위치(오른쪽/아래), 받침은 맨 아래, 첫소리 ㅇ은 소리 없음.' },
    ],
    words: W('한글|Hangul|hangeul', '한국어|Korean language|hangugeo', '대한민국|Republic of Korea|daehanminguk', '서울|Seoul', '부산|Busan', '제주도|Jeju Island', '김치|kimchi', '비빔밥|bibimbap', '불고기|bulgogi', '삼겹살|grilled pork belly|samgyeopsal', '한복|hanbok', '태권도|taekwondo|taekwondo', '케이팝|K-pop|keipap'),
  },

  /* ---------------- Level 2: words ---------------- */
  {
    id: 'u11', no: 11, level: 2, kind: 'words',
    title: { en: 'Greetings & Classroom', ko: '인사와 교실' },
    goal: { en: 'Greet people and name things in the classroom.', ko: '인사하고 교실 물건 이름을 말해요.' },
    notes: [
      { en: 'Korean separates words with spaces, like English: 안녕히 가세요.', ko: '한국어도 띄어쓰기를 해요: 안녕히 가세요.' },
      { en: '가세요 is said to someone leaving, 계세요 to someone staying.', ko: '떠나는 사람에게 "가세요", 남는 사람에게 "계세요".' },
    ],
    words: W('안녕하세요|hello|annyeonghaseyo', '감사합니다|thank you|gamsahamnida', '죄송합니다|I am sorry|joesonghamnida', '안녕히 가세요|goodbye (to one leaving)|annyeonghi gaseyo', '안녕히 계세요|goodbye (to one staying)|annyeonghi gyeseyo', '아니요|no', '교실|classroom', '책|book', '연필|pencil', '가방|bag', '책상|desk|chaeksang', '공책|notebook|gongchaek'),
  },
  {
    id: 'u12', no: 12, level: 2, kind: 'words',
    title: { en: 'Numbers & Days', ko: '숫자와 요일' },
    goal: { en: 'Count with native and Sino-Korean numbers, name the days of the week.', ko: '고유어·한자어 숫자로 세고 요일을 말해요.' },
    notes: [
      { en: 'Korean has two number systems: 하나 둘 셋 (counting things, age) and 일 이 삼 (dates, money, phone numbers).', ko: '숫자는 두 가지: 하나 둘 셋(물건·나이), 일 이 삼(날짜·돈·전화번호).' },
    ],
    words: W('하나|one (native)', '둘|two (native)', '셋|three (native)|set', '넷|four (native)|net', '다섯|five (native)|daseot', '일|one (Sino)', '이|two (Sino)', '삼|three (Sino)', '월요일|Monday|woryoil', '화요일|Tuesday', '수요일|Wednesday', '목요일|Thursday|mogyoil', '금요일|Friday|geumyoil', '토요일|Saturday', '일요일|Sunday|iryoil'),
  },
  {
    id: 'u13', no: 13, level: 2, kind: 'words',
    title: { en: 'Family & People', ko: '가족과 사람' },
    goal: { en: 'Name family members — and learn why "older brother" has two words.', ko: '가족 호칭을 익혀요. "형"과 "오빠"는 왜 다를까요?' },
    notes: [
      { en: 'Siblings are named by the speaker\'s gender: a man says 형 / 누나, a woman says 오빠 / 언니.', ko: '말하는 사람 성별에 따라 달라요: 남자는 형·누나, 여자는 오빠·언니.' },
    ],
    words: W('가족|family', '아버지|father', '어머니|mother', '할아버지|grandfather|harabeoji', '할머니|grandmother', '형|older brother (said by a male)|hyeong', '누나|older sister (said by a male)', '오빠|older brother (said by a female)', '언니|older sister (said by a female)', '동생|younger sibling', '친구|friend', '사람|person'),
  },
  {
    id: 'u14', no: 14, level: 2, kind: 'words',
    title: { en: 'Food & Places', ko: '음식과 장소' },
    goal: { en: 'Order food and find places around town.', ko: '음식을 주문하고 동네 장소를 찾아요.' },
    words: W('김치|kimchi', '비빔밥|bibimbap', '떡볶이|spicy rice cakes|tteokbokki', '라면|ramyeon', '식당|restaurant|sikdang', '카페|cafe', '도서관|library', '은행|bank|eunhaeng', '병원|hospital|byeongwon', '공항|airport', '지하철|subway', '편의점|convenience store|pyeonuijeom'),
  },
  {
    id: 'u15', no: 15, level: 2, kind: 'words',
    title: { en: 'K-pop & Korean Wave', ko: 'K-POP과 한류' },
    goal: { en: 'Words fans use every day.', ko: '팬들이 매일 쓰는 단어.' },
    words: W('노래|song', '가수|singer', '아이돌|idol', '팬|fan', '콘서트|concert|konseoteu', '앨범|album|aelbeom', '무대|stage', '응원|cheering|eungwon', '한류|Korean Wave|hallyu', '영화|movie', '춤|dance', '가사|lyrics', '연습생|trainee|yeonseupsaeng'),
  },

  /* ---------------- Level 3: short sentences ---------------- */
  {
    id: 'u16', no: 16, level: 3, kind: 'sentences',
    title: { en: 'I am …: 이에요 / 예요', ko: 'N이에요 / 예요' },
    goal: { en: 'Say what something or someone is.', ko: '무엇인지, 누구인지 말해요.' },
    notes: [
      { en: 'After a noun ending in a consonant use 이에요 (학생이에요); after a vowel use 예요 (의사예요).', ko: '받침 있는 말 + 이에요(학생이에요), 받침 없는 말 + 예요(의사예요).' },
    ],
    words: W('저는 학생이에요|I am a student', '이것은 책이에요|This is a book', '제 이름은 민수예요|My name is Minsu', '저는 의사예요|I am a doctor', '여기는 학교예요|This is a school', '오늘은 월요일이에요|Today is Monday', '그것은 커피예요|That is coffee', '이분은 제 친구예요|This is my friend'),
  },
  {
    id: 'u17', no: 17, level: 3, kind: 'sentences',
    title: { en: 'Topic & Subject: 은/는, 이/가', ko: '은/는, 이/가' },
    goal: { en: 'Mark the topic and the subject of a sentence.', ko: '문장의 주제와 주어를 나타내요.' },
    notes: [
      { en: '은/는 marks the topic ("as for …"); 이/가 marks the subject, often new information.', ko: '은/는은 화제("…은요"), 이/가는 주어(새 정보)를 나타내요.' },
      { en: 'Consonant ending: 은, 이. Vowel ending: 는, 가.', ko: '받침 있으면 은·이, 없으면 는·가.' },
    ],
    words: W('저는 미국 사람이에요|I am American', '친구는 한국 사람이에요|My friend is Korean', '날씨가 좋아요|The weather is nice', '한국어는 재미있어요|Korean is fun', '커피가 맛있어요|The coffee is delicious', '고양이가 귀여워요|The cat is cute', '선생님이 와요|The teacher is coming', '교실이 조용해요|The classroom is quiet'),
  },
  {
    id: 'u18', no: 18, level: 3, kind: 'sentences',
    title: { en: 'Doing things: 을/를 + 해요', ko: '을/를 + 동사' },
    goal: { en: 'Say what you do in the polite present tense.', ko: '무엇을 하는지 해요체로 말해요.' },
    notes: [
      { en: '을/를 marks the object: 밥을 먹어요 (I eat rice). Consonant ending: 을, vowel: 를.', ko: '을/를은 목적어: 밥을 먹어요. 받침 있으면 을, 없으면 를.' },
      { en: 'Polite verbs end in -아요 / -어요 / -해요: 가요, 먹어요, 공부해요.', ko: '해요체 어미: -아요/-어요/-해요 (가요, 먹어요, 공부해요).' },
    ],
    words: W('저는 한국어를 공부해요|I study Korean', '친구를 만나요|I meet a friend', '커피를 마셔요|I drink coffee', '밥을 먹어요|I eat a meal', '노래를 들어요|I listen to a song', '영화를 봐요|I watch a movie', '책을 읽어요|I read a book', '한글을 배워요|I learn Hangul'),
  },
  {
    id: 'u19', no: 19, level: 3, kind: 'sentences',
    title: { en: 'Places: 에 / 에서', ko: '에 / 에서' },
    goal: { en: 'Say where you go and where you do something.', ko: '어디에 가는지, 어디에서 하는지 말해요.' },
    notes: [
      { en: '에 = destination or location of being (학교에 가요, 집에 있어요). 에서 = place of an action (도서관에서 공부해요).', ko: '에 = 가는 곳·있는 곳, 에서 = 행동하는 곳.' },
    ],
    words: W('학교에 가요|I go to school', '집에 있어요|I am at home', '도서관에서 공부해요|I study at the library', '카페에서 커피를 마셔요|I drink coffee at a cafe', '서울에 살아요|I live in Seoul', '식당에서 밥을 먹어요|I eat at a restaurant', '내일 한국에 가요|I go to Korea tomorrow', '주말에 콘서트에 가요|I go to a concert on the weekend'),
  },
  {
    id: 'u20', no: 20, level: 3, kind: 'sentences',
    title: { en: 'Not & Questions', ko: '부정과 질문' },
    goal: { en: 'Say "not" with 안 and ask simple questions.', ko: '"안"으로 부정하고 간단히 질문해요.' },
    notes: [
      { en: 'Put 안 before the verb: 안 가요 (I don\'t go). A rising tone turns any sentence into a question.', ko: '동사 앞에 "안": 안 가요. 끝을 올리면 질문이 돼요.' },
      { en: 'Question words: 뭐 (what), 어디 (where), 누구 (who), 언제 (when).', ko: '의문사: 뭐, 어디, 누구, 언제.' },
    ],
    words: W('저는 커피를 안 마셔요|I don\'t drink coffee', '오늘은 학교에 안 가요|I\'m not going to school today', '이름이 뭐예요|What is your name', '어디에 가요|Where are you going', '지금 뭐 해요|What are you doing now', '한국어가 어려워요|Is Korean difficult', '누구를 좋아해요|Who do you like', '언제 만나요|When shall we meet'),
  },

  /* ---------------- Level 4: long sentences ---------------- */
  {
    id: 'u21', no: 21, level: 4, kind: 'paragraph',
    title: { en: 'Introducing Myself', ko: '자기소개' },
    goal: { en: 'Type a full self-introduction you can use on the first day of class.', ko: '첫 수업에 쓸 수 있는 자기소개를 완성해요.' },
    notes: [
      { en: 'Replace the name and country with your own in My Sentence.', ko: '"내 문장"에서 이름과 나라를 내 것으로 바꿔 보세요.' },
    ],
    words: W('안녕하세요 만나서 반갑습니다|Hello, nice to meet you', '제 이름은 마이클이에요|My name is Michael', '저는 미국에서 왔어요|I came from the USA', '저는 대학교에서 한국어를 공부해요|I study Korean at university', '한국 음악과 드라마를 아주 좋아해요|I really like Korean music and dramas', '한국어를 열심히 배우고 싶어요|I want to learn Korean hard', '앞으로 잘 부탁드립니다|I look forward to working with you'),
  },
  {
    id: 'u22', no: 22, level: 4, kind: 'paragraph',
    title: { en: 'My Day', ko: '나의 하루' },
    goal: { en: 'Describe a daily routine with time words and -고 (and).', ko: '시간 표현과 "-고"로 하루 일과를 말해요.' },
    notes: [
      { en: '-고 joins two actions: 커피를 마시고 학교에 가요 (I drink coffee and go to school).', ko: '"-고"는 두 동작을 이어요: 커피를 마시고 학교에 가요.' },
    ],
    words: W('저는 아침 일곱 시에 일어나요|I get up at seven in the morning', '아침에 커피를 마시고 학교에 가요|In the morning I drink coffee and go to school', '오전에는 한국어 수업을 들어요|In the morning I take Korean class', '점심에는 친구와 같이 밥을 먹어요|At lunch I eat with a friend', '오후에는 도서관에서 숙제를 해요|In the afternoon I do homework at the library', '저녁에는 집에서 한국 드라마를 봐요|In the evening I watch Korean dramas at home', '밤 열한 시에 잠을 자요|I go to sleep at eleven at night'),
  },
  {
    id: 'u23', no: 23, level: 4, kind: 'paragraph',
    title: { en: 'Trip to Korea', ko: '한국 여행' },
    goal: { en: 'Talk about future plans and wishes with -을 거예요 and -고 싶어요.', ko: '"-을 거예요", "-고 싶어요"로 계획과 바람을 말해요.' },
    notes: [
      { en: '-(으)ㄹ 거예요 = will (plan). -고 싶어요 = want to.', ko: '-(으)ㄹ 거예요 = 계획, -고 싶어요 = 바람.' },
    ],
    words: W('이번 방학에 친구와 한국에 갈 거예요|This vacation I will go to Korea with a friend', '서울에서 지하철을 타고 여기저기 구경할 거예요|In Seoul I will ride the subway and look around', '시장에서 떡볶이와 김밥을 먹고 싶어요|I want to eat tteokbokki and gimbap at the market', '콘서트에도 꼭 가고 싶어요|I really want to go to a concert too', '한국 친구들과 한국어로 이야기할 거예요|I will talk with Korean friends in Korean', '한글을 배워서 정말 기뻐요|I am really glad I learned Hangul'),
  },
];

/* ---------------- Steps ---------------- */
export type StepId = 'learn' | 'build' | 'keys' | 'syl' | 'words' | 'quiz' | 'test';

export const STEP_TITLES: Record<StepId, Bi> = {
  learn: { en: 'Learn', ko: '배우기' },
  build: { en: 'Build blocks', ko: '글자 조립' },
  keys: { en: 'Find the keys', ko: '자판 익히기' },
  syl: { en: 'Type syllables', ko: '음절 치기' },
  words: { en: 'Type words', ko: '단어 치기' },
  quiz: { en: 'Reading quiz', ko: '읽기 퀴즈' },
  test: { en: 'Unit test', ko: '확인 테스트' },
};

export function stepTitle(unit: Unit, step: StepId): Bi {
  if (step === 'words' && unit.kind === 'sentences') return { en: 'Type sentences', ko: '문장 치기' };
  if (step === 'words' && unit.kind === 'paragraph') return { en: 'Type the text', ko: '긴 문장 치기' };
  if (step === 'quiz' && unit.level > 1) return { en: 'Meaning quiz', ko: '뜻 퀴즈' };
  return STEP_TITLES[step];
}

export function stepsOf(unit: Unit): StepId[] {
  const s: StepId[] = ['learn'];
  if (unit.level === 1) s.push('build');
  if (unit.letters?.length) s.push('keys');
  if (unit.syl) s.push('syl');
  s.push('words', 'quiz', 'test');
  return s;
}

/** Score needed in the unit test to unlock the next unit. */
export const PASS_TEST = 85;
/** Score needed in a quiz to count it as done. */
export const PASS_QUIZ = 70;

export const sylItems = (unit: Unit): Item[] =>
  Array.from((unit.syl ?? '').replace(/\s+/g, '')).map((text) => ({ text, roman: romanize(text) }));

const VOWEL_SOUND: Record<string, string> = { ㅏ: '아', ㅓ: '어', ㅗ: '오', ㅜ: '우', ㅡ: '으', ㅣ: '이', ㅑ: '야', ㅕ: '여', ㅛ: '요', ㅠ: '유', ㅐ: '애', ㅔ: '에', ㅒ: '얘', ㅖ: '예', ㅘ: '와', ㅙ: '왜', ㅚ: '외', ㅝ: '워', ㅞ: '웨', ㅟ: '위', ㅢ: '의' };
export const vowelSound = (v: string) => VOWEL_SOUND[v];

export function itemsFor(unit: Unit, step: StepId): Item[] {
  if (step === 'keys') {
    const l = unit.letters ?? [];
    return [...l, ...l.slice().reverse()].map((text) => ({ text, en: VOWEL_SOUND[text] ? `“${VOWEL_SOUND[text]}”` : undefined }));
  }
  if (step === 'syl') return sylItems(unit);
  if (step === 'words') return unit.words;
  if (step === 'test') {
    // Evenly spaced sample of up to 8 items, plus 2 syllables in Level 1.
    const n = Math.min(8, unit.words.length);
    const pick = Array.from({ length: n }, (_, i) => unit.words[Math.floor((i * unit.words.length) / n)]);
    const syl = sylItems(unit);
    return syl.length ? [syl[1] ?? syl[0], syl[syl.length - 2] ?? syl[0], ...pick] : pick;
  }
  return [];
}

export function quizPool(unit: Unit): Item[] {
  return unit.level === 1 ? [...sylItems(unit), ...unit.words] : unit.words;
}

export function getUnit(id: string) {
  return UNITS.find((u) => u.id === id);
}

/** Letters (single keys) learned up to and including `unit`. */
export function learnedLetters(unit: Unit): Set<string> {
  const set = new Set<string>();
  for (const u of UNITS) {
    for (const l of u.letters ?? []) disassemble(l).forEach((j) => set.add(j));
    if (u.id === unit.id) break;
  }
  return set;
}

/** Jamo options the block builder offers for this unit. */
export function builderParts(unit: Unit) {
  const learned = learnedLetters(unit);
  const ok = (j: string) => disassemble(j).every((x) => learned.has(x));
  const initials = INITIALS.filter(ok);
  const vowels = VOWELS.filter(ok);
  let finals: string[] = [''];
  if (unit.no === 8) finals = ['', 'ㄱ', 'ㄴ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅇ'];
  else if (unit.no >= 9) finals = ['', ...FINALS.slice(1).filter(ok)];
  return { initials, vowels, finals };
}

export function estMinutes(unit: Unit) {
  const n = sylItems(unit).length + unit.words.length * (unit.level >= 3 ? 3 : 1);
  return Math.round((15 + n * 0.6) / 5) * 5;
}
