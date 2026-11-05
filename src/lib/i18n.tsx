import { createContext, useContext, useState, type ReactNode } from 'react';
import { loadLang, saveLang } from './storage';

export type Lang = 'en' | 'ko';

const DICT = {
  brand: { en: 'STARROAD', ko: '스타로드' },
  sub: { en: 'Hangul School', ko: '한글 학교' },
  navHome: { en: 'Home', ko: '홈' },
  navLessons: { en: 'Lessons', ko: '레슨' },
  navKeyboard: { en: 'Keyboard', ko: '자판표' },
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
  typeHere: { en: 'Type here…', ko: '여기에 입력…' },
  speed: { en: 'Speed', ko: '속도' },
  accuracy: { en: 'Accuracy', ko: '정확도' },
  time: { en: 'Time', ko: '시간' },
  itemOf: { en: 'Item', ko: '문항' },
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
} as const;

export type Key = keyof typeof DICT;

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (k: Key) => string }>({
  lang: 'en',
  setLang: () => {},
  t: (k) => DICT[k].en,
});

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setL] = useState<Lang>(loadLang);
  const setLang = (l: Lang) => {
    setL(l);
    saveLang(l);
    document.documentElement.lang = l;
  };
  return <Ctx.Provider value={{ lang, setLang, t: (k) => DICT[k][lang] }}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);
