import { ProBadge } from '../components/ProBadge';
import { useLang, tr } from '../lib/i18n';

/** For language institutes: what is free, what may become a paid plan later. No prices: they are not decided. */
export function StartPage() {
  const { lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  const free: [string, string][] = [
    [L('Key-position practice', '자리 연습'), L('16 stages, one finger at a time, with a hand and finger guide.', '손가락 하나씩 16단계, 손·손가락 안내.')],
    [L('Words, short sentences, long texts', '낱말·짧은 글·긴 글'), L('Original texts, from easy to hard.', '직접 쓴 글, 쉬운 것부터.')],
    [L('Games and personal records', '게임과 개인 기록'), L('Speed, accuracy, best scores and mistakes by finger.', '타수, 정확도, 최고 기록, 손가락별 오타.')],
    [L('Students join a class', '학생 반 가입'), L('With a 6-character code and a nickname.', '6자리 코드와 닉네임으로.')],
    [L('Basic teacher dashboard', '강사 기본 대시보드'), L('Each student’s stage, latest and best speed, accuracy and last practice.', '학생별 현재 단계, 최근·최고 타수, 정확도, 마지막 연습.')],
  ];
  const pro: [string, string, boolean][] = [
    [L('Mistakes by finger for each student', '학생별 손가락 약점'), L('See which finger each student misses most.', '학생마다 어느 손가락에서 자주 틀리는지.'), true],
    [L('Several classes per teacher', '강사 한 명이 여러 반'), L('For institutes with many levels and sections.', '급·반이 여러 개인 기관용.'), true],
    [L('Class records as CSV', '반 기록 CSV 내보내기'), L('For grading and reports.', '성적 처리와 보고용.'), true],
    [L('Texts chosen by the teacher', '강사 지정 연습 글'), L('Practise the words of this week’s lesson.', '이번 주 수업 낱말로 연습.'), false],
    [L('Weekly report', '주간 리포트'), L('A one-page summary per class.', '반마다 한 장 요약.'), false],
  ];
  return (
    <>
      <p className="kicker">{L('FOR LANGUAGE INSTITUTES', '어학당·어학원 안내')}</p>
      <h1>{L('Typing practice for your Korean classes', '한국어 수업을 위한 타자 연습')}</h1>
      <p className="lead">{L('Students practise for free. Teachers create a class, share a code and follow each student’s progress.', '학생 연습은 무료예요. 강사는 반을 만들고 코드를 알려 준 뒤 학생별 진도를 봐요.')}</p>
      <p className="row">
        <a className="btn primary" href="#/class">{L('Create a class', '반 만들기')}</a>
        <a className="btn ghost" href="#/drill">{L('Try key practice', '자리 연습 해 보기')}</a>
      </p>

      <h2 style={{ marginTop: 20 }}>{L('Free', '무료')}</h2>
      <ul className="hub-grid">
        {free.map(([a, b]) => <li key={a}><div className="hub-card"><h2>{a}</h2><p>{b}</p></div></li>)}
      </ul>

      <h2 style={{ marginTop: 20 }}>{L('Pro for institutes', '기관용 Pro')} <ProBadge /></h2>
      <p className="muted small">{L('Planned paid features for institutes. There is no payment yet: features marked “available now” can be used for free during the preview.', '기관용 유료 기능 후보예요. 아직 결제는 없고, "지금 사용 가능" 표시 기능은 미리보기 기간에 무료로 쓸 수 있어요.')}</p>
      <p className="row"><a className="btn primary" href="#/pro" data-testid="pro-link">{L('See Pro passes (test payments)', 'Pro 이용권 보기 (테스트 결제)')}</a></p>
      <ul className="hub-grid" data-testid="pro-list">
        {pro.map(([a, b, now]) => (
          <li key={a}>
            <div className="hub-card">
              <h2>{a}</h2>
              <p>{b}</p>
              <span className="sr-badge">{now ? L('available now (preview)', '지금 사용 가능 (미리보기)') : L('not built yet', '아직 준비 중')}</span>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
