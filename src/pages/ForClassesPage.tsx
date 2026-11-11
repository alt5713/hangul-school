import { useLang } from '../lib/i18n';

/** Routing placeholder for "start practising now" and "use it in class". Plain layout on purpose: visuals wait for the design team. */
export function ForClassesPage() {
  const { lang } = useLang();
  const L = (en: string, ko: string) => (lang === 'ko' ? ko : en);
  return (
    <>
      <p className="kicker">STARROAD · START</p>
      <h1>{L('Start here', '여기서 시작')}</h1>
      <p className="muted small">{L('Draft page: layout will change when the design arrives.', '초안 화면: 디자인이 오면 레이아웃이 바뀌어요.')}</p>

      <h2>{L('I want to practise now', '지금 바로 연습할래요')}</h2>
      <ul className="hub-grid">
        <li><a className="hub-card" href="#/unit/u01/learn"><h2>{L('Unit 1', '유닛 1')}</h2><p>{L('Start Hangul from the first vowels.', '기본 모음부터 한글을 시작해요.')}</p></a></li>
        <li><a className="hub-card" href="#/mytext"><h2>{L('My Text', '내 글')}</h2><p>{L('Paste Korean text: type, listen, dictation, say it.', '한국어 글을 붙여넣고 치기·듣기·받아쓰기·말하기.')}</p></a></li>
        <li><a className="hub-card" href="#/games"><h2>{L('Games', '게임')}</h2><p>{L('Key Sprint and Hangul Rain.', '키 사냥과 한글 비.')}</p></a></li>
        <li><a className="hub-card" href="#/topik"><h2>TOPIK Writing</h2><p>{L('Timed writing practice. No score prediction.', '시간을 재는 쓰기 연습. 점수 예측은 없어요.')}</p></a></li>
      </ul>

      <h2>{L('I teach a class', '수업에서 쓰고 싶어요')}</h2>
      <ul className="hub-grid">
        <li><a className="hub-card" href="#/syllabus"><h2>{L('Syllabus', '강의 계획')}</h2><p>{L('23 units with goals and time estimates. Printable.', '23개 유닛의 목표와 예상 시간. 인쇄할 수 있어요.')}</p></a></li>
        <li><a className="hub-card" href="#/class"><h2>{L('Class code and CSV', '반 코드와 CSV')}</h2><p>{L('Each student downloads a CSV and sends it to the teacher. Nothing is uploaded.', '학생이 CSV를 받아 선생님께 보내요. 서버로 올라가는 건 없어요.')}</p></a></li>
        <li><a className="hub-card" href="#/classroom"><h2>{L('Classroom', '우리 반')}</h2><p>{L('Shared leaderboard and roster. Needs the class server, which is not connected yet.', '반 순위와 명단. 반 서버가 필요하고 아직 연결되어 있지 않아요.')}</p></a></li>
        <li><a className="hub-card" href="#/privacy"><h2>{L('Privacy (draft)', '개인정보 안내(초안)')}</h2><p>{L('What stays on the device and what can leave it.', '기기 안에 남는 것과 나갈 수 있는 것.')}</p></a></li>
      </ul>
    </>
  );
}
