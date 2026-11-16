import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { loadLang, saveLang } from './storage';
import { JA } from './i18n.ja';
import { ZH } from './i18n.zh';

export { LANGS, HTML_LANG, detectLang, type Lang } from './lang';
import { HTML_LANG, type Lang } from './lang';

/** Japanese / Simplified Chinese text, looked up by the English source string. Missing entries fall back to English. */
const TABLES: Record<'ja' | 'zh', Record<string, string>> = { ja: JA, zh: ZH };

/** Inline pair helper: ko -> ko, en -> en, ja/zh -> table by English text (English if missing). */
export function tr(lang: Lang, en: string, ko: string): string {
  if (lang === 'ko') return ko;
  if (lang === 'en') return en;
  return TABLES[lang][en] ?? en;
}
/** Like tr() for strings with {name} placeholders; the placeholder text is the table key. */
export function trf(lang: Lang, en: string, ko: string, vars: Record<string, string | number>): string {
  return tr(lang, en, ko).replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
}
/** Data pair ({en, ko}, optionally ja/zh) in the UI language. */
export function loc(b: { en: string; ko: string; ja?: string; zh?: string }, lang: Lang): string {
  if (lang === 'ja' || lang === 'zh') return b[lang] ?? TABLES[lang][b.en] ?? b.en;
  return b[lang];
}

const DICT = {
  brand: { en: 'STARROAD', ko: '스타로드' },
  sub: { en: 'Hangul School', ko: '한글 학교' },
  navHome: { en: 'Home', ko: '홈' },
  navLessons: { en: 'Lessons', ko: '레슨' },
  navKeyboard: { en: 'Keyboard', ko: '자판표' },
  navClassroom: { en: 'Classroom', ko: '우리 반' },
  navClass: { en: 'My Class', ko: '내 수업' },
  heroKicker: { en: 'LEARN HANGUL THE K-POP WAY', ko: 'K-POP으로 배우는 한글' },
  heroTitle: { en: 'Read and type Hangul in a few lessons.', ko: '몇 번의 레슨으로 한글을 읽고 쳐요.' },
  heroLead: {
    en: 'A free, step-by-step Hangul course for students and language-school classes. No sign-up. Works on any computer with a keyboard.',
    ko: '학생과 어학원 수업을 위한 무료 한글 단계별 코스. 가입 없이, 키보드가 있는 어떤 컴퓨터에서든 바로 시작해요.',
  },
  start: { en: 'Start Lesson 1', ko: '1번 레슨 시작' },
  continue: { en: 'Continue', ko: '이어서 하기' },
  howTitle: { en: 'How it works', ko: '이렇게 배워요' },
  how1: { en: 'See the next key', ko: '다음 키를 보여줘요' },
  how1d: { en: 'The on-screen keyboard lights up the key to press. No Korean keyboard needed.', ko: '화면 키보드가 눌러야 할 키를 알려줘요. 한글 키보드가 없어도 괜찮아요.' },
  how2: { en: 'Four steps', ko: '네 단계' },
  how2d: { en: 'Letters, syllables, K-pop words, then whole sentences.', ko: '글자 → 음절 → K-POP 단어 → 문장 순서예요.' },
  how3: { en: 'Track progress', ko: '진행 기록' },
  how3d: { en: 'Speed, accuracy and stars are saved on your device. Teachers can collect a CSV.', ko: '속도·정확도·별이 기기에 저장돼요. 선생님은 CSV로 받을 수 있어요.' },
  setupTitle: { en: 'Before you type', ko: '시작하기 전에' },
  setupBody: {
    en: 'Switch your computer\'s input language to Korean (Windows: Alt+Shift or Win+Space · Mac: Caps Lock or Ctrl+Space). The practice box accepts Korean input only through your system keyboard.',
    ko: '컴퓨터 입력 언어를 한국어로 바꿔 주세요. (Windows: Alt+Shift 또는 Win+Space · Mac: Caps Lock 또는 Ctrl+Space)',
  },
  lessonsTitle: { en: 'Lessons', ko: '레슨' },
  lessonsLead: { en: 'Go in order, or jump to any lesson.', ko: '순서대로 하거나 원하는 레슨으로 바로 가요.' },
  items: { en: 'items', ko: '개' },
  best: { en: 'Best', ko: '최고 기록' },
  notDone: { en: 'Not tried yet', ko: '아직 안 했어요' },
  back: { en: '← Lessons', ko: '← 레슨 목록' },
  showRoman: { en: 'Show romanization', ko: '로마자 보기' },
  showAssembly: { en: 'Show jamo assembly', ko: '자모 조립 보기' },
  typeHere: { en: 'Type here…', ko: '여기에 입력…' },
  speed: { en: 'Speed', ko: '속도' },
  accuracy: { en: 'Accuracy', ko: '정확도' },
  time: { en: 'Time', ko: '시간' },
  itemOf: { en: 'Item', ko: '문항' },
  typoHint: { en: 'Not matching. Press Backspace and try again.', ko: '맞지 않아요. 지우고 다시 쳐 보세요.' },
  combo: { en: 'Combo', ko: '콤보' },
  imeTip: { en: 'Keep your input language on Korean. It moves on automatically when you finish.', ko: '입력 언어를 한국어로 두세요. 다 치면 자동으로 다음으로 넘어가요.' },
  done: { en: 'Lesson complete!', ko: '레슨 완료!' },
  retry: { en: 'Try again', ko: '다시 하기' },
  next: { en: 'Next lesson →', ko: '다음 레슨 →' },
  keyboardTitle: { en: 'Korean keyboard (2-set)', ko: '한글 자판표 (두벌식)' },
  keyboardLead: { en: 'Consonants are on the left, vowels on the right. Hold Shift for double consonants.', ko: '자음은 왼쪽, 모음은 오른쪽에 있어요. 쌍자음은 Shift와 함께 눌러요.' },
  classTitle: { en: 'My Class', ko: '내 수업' },
  classLead: { en: 'Enter your name and class code so your teacher can recognize your results.', ko: '이름과 반 코드를 적으면 선생님이 결과를 알아볼 수 있어요.' },
  name: { en: 'Name', ko: '이름' },
  classCode: { en: 'Class code', ko: '반 코드' },
  save: { en: 'Save', ko: '저장' },
  saved: { en: 'Saved', ko: '저장됨' },
  myResults: { en: 'My results', ko: '내 기록' },
  noResults: { en: 'No results yet. Finish a lesson to see it here.', ko: '아직 기록이 없어요. 레슨을 끝내면 여기에 나와요.' },
  exportCsv: { en: 'Download CSV for my teacher', ko: '선생님께 낼 CSV 받기' },
  clear: { en: 'Delete my results', ko: '내 기록 지우기' },
  confirmClear: { en: 'Delete all saved results on this device?', ko: '이 기기에 저장된 기록을 모두 지울까요?' },
  teacherTitle: { en: 'For teachers', ko: '선생님께' },
  teacherBody: {
    en: 'Give students one class code (e.g. KOR101-A). Ask each student to download their CSV at the end of class and send it to you; merge the files in any spreadsheet. Nothing is uploaded and no personal data leaves the device.',
    ko: '학생들에게 같은 반 코드(예: KOR101-A)를 알려 주세요. 수업이 끝나면 학생이 CSV를 받아 보내고, 선생님이 스프레드시트에서 합치면 돼요. 서버로 올라가는 데이터는 없어요.',
  },
  footer: { en: 'A fan-made learning tool. Not affiliated with any artist, agency or label. Practice sentences are original.', ko: '팬메이드 학습 도구로, 아티스트·소속사·레이블과 무관해요. 연습 문장은 모두 자체 제작이에요.' },
  stageWord: { en: 'Step', ko: '단계' },
  skip: { en: 'Skip to content', ko: '본문으로 건너뛰기' },
  navCourse: { en: 'Course', ko: '코스' },
  navGames: { en: 'Games', ko: '게임' },
  navSyllabus: { en: 'Syllabus', ko: '강의 계획' },
  navLetters: { en: 'Letters', ko: '자모' },
  navBuild: { en: 'Build', ko: '조립' },
  navMine: { en: 'My Sentence', ko: '내 문장' },
  navTopik: { en: 'TOPIK Writing', ko: 'TOPIK 쓰기' },
  navMyText: { en: 'My Text', ko: '내 글' },
  navListen: { en: 'Listen & Learn', ko: '듣고 배우기' },
  lettersTitle: { en: 'Consonants & Vowels', ko: '자음과 모음' },
  lettersLead: { en: 'Hangul has 14 basic consonants and 10 basic vowels. Tap a letter to hear it.', ko: '한글에는 기본 자음 14개와 기본 모음 10개가 있어요. 글자를 누르면 소리를 들을 수 있어요.' },
  consonants: { en: 'Consonants (자음)', ko: '자음' },
  vowels: { en: 'Vowels (모음)', ko: '모음' },
  example: { en: 'Example', ko: '예시' },
  listen: { en: 'Listen', ko: '듣기' },
  buildTitle: { en: 'Build a Syllable', ko: '글자 조립하기' },
  buildLead: { en: 'Every Hangul block = consonant + vowel (+ optional final consonant). Pick the parts and watch them snap together.', ko: '한글 글자 한 개 = 자음 + 모음 (+ 받침). 재료를 골라 글자가 만들어지는 걸 보세요.' },
  initial: { en: 'First consonant', ko: '첫 자음' },
  vowel: { en: 'Vowel', ko: '모음' },
  final: { en: 'Final consonant (받침)', ko: '받침' },
  noFinal: { en: 'none', ko: '없음' },
  ruleSide: { en: 'Vertical vowel: goes to the right of the consonant.', ko: '세로 모음: 자음 오른쪽에 써요.' },
  ruleBelow: { en: 'Horizontal vowel: goes under the consonant.', ko: '가로 모음: 자음 아래에 써요.' },
  ruleMixed: { en: 'Combined vowel: wraps the consonant (below and right).', ko: '겹모음: 자음 아래와 오른쪽에 함께 써요.' },
  ruleFinal: { en: 'A final consonant sits at the bottom of the block.', ko: '받침은 글자 맨 아래에 써요.' },
  ruleSilent: { en: 'ㅇ at the start is silent — it only holds the place.', ko: '첫소리 ㅇ은 소리가 없어요. 자리만 채워요.' },
  keysToPress: { en: 'Keys to press', ko: '누를 키' },
  tryTyping: { en: 'Practice this block', ko: '이 글자 쳐 보기' },
  mineTitle: { en: 'My Sentence', ko: '내 문장' },
  mineLead: { en: 'Write a sentence you want to learn in your own language. We translate it into Korean, then you type it.', ko: '배우고 싶은 문장을 내 나라 말로 쓰면 한국어로 번역해 주고, 그 문장을 쳐 볼 수 있어요.' },
  yourLang: { en: 'Your language', ko: '내 언어' },
  yourText: { en: 'Your sentence(s)', ko: '내 문장' },
  yourTextHint: { en: 'Up to 6 sentences, one per line.', ko: '한 줄에 한 문장, 최대 6문장.' },
  translate: { en: 'Translate to Korean', ko: '한국어로 번역' },
  translating: { en: 'Translating…', ko: '번역 중…' },
  koResult: { en: 'Korean (you can edit it)', ko: '한국어 (고칠 수 있어요)' },
  startTyping: { en: 'Start typing', ko: '타자 시작' },
  mineNote: { en: 'Your text is sent to an online translation service. Machine translation can be wrong — ask your teacher if unsure.', ko: '입력한 글은 온라인 번역 서비스로 전송돼요. 기계 번역은 틀릴 수 있으니 선생님께 확인하세요.' },
  errNetwork: { en: 'Could not reach the translation service. Check your connection, or type Korean directly.', ko: '번역 서비스에 연결할 수 없어요. 인터넷을 확인하거나 한국어를 직접 입력하세요.' },
  errQuota: { en: 'Translation limit reached for now. Try again later.', ko: '지금은 번역 한도에 도달했어요. 잠시 뒤에 다시 해 보세요.' },
  errEmpty: { en: 'No Korean came back. Try a shorter or simpler sentence.', ko: '번역 결과가 없어요. 더 짧고 쉬운 문장으로 해 보세요.' },
  saved2: { en: 'My saved sentences', ko: '저장한 문장' },
  saveSet: { en: 'Save this set', ko: '이 문장 저장' },
  practiceAgain: { en: 'Practice', ko: '연습' },
  remove: { en: 'Remove', ko: '삭제' },
  customTitle: { en: 'My Sentences', ko: '내 문장' },
} as const;

export type Key = keyof typeof DICT;

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (k: Key) => string }>({
  lang: 'en',
  setLang: () => {},
  t: (k) => DICT[k].en,
});

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setL] = useState<Lang>(loadLang);
  useEffect(() => {
    document.documentElement.lang = loc(HTML_LANG, lang);
  }, [lang]);
  const setLang = (l: Lang) => {
    setL(l);
    saveLang(l);
    document.documentElement.lang = HTML_LANG[l];
  };
  return <Ctx.Provider value={{ lang, setLang, t: (k) => (lang === 'ja' || lang === 'zh' ? TABLES[lang][DICT[k].en] ?? DICT[k].en : loc(DICT[k], lang)) }}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);
