import { LEVELS, PASS_QUIZ, PASS_TEST, UNITS, estMinutes, stepTitle, stepsOf } from '../data/curriculum';
import { useLang, tr, loc } from '../lib/i18n';

export function SyllabusPage() {
  const { lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  const total = UNITS.reduce((s, u) => s + estMinutes(u), 0);
  return (
    <>
      <p className="kicker">{L('FOR INSTRUCTORS', '교수자용')}</p>
      <h1>{L('Syllabus', '강의 계획')}</h1>
      <p className="lead">
        {L(
          `${UNITS.length} units, about ${Math.round(total / 60)} hours of practice in total. One unit fits one class session (or homework between sessions). A 15-week semester can cover Levels 1–2 in weeks 1–8 and Levels 3–4 in weeks 9–15.`,
          `${UNITS.length}개 유닛, 총 연습 시간 약 ${Math.round(total / 60)}시간. 유닛 하나가 수업 1회(또는 과제) 분량이에요. 15주 학기라면 1~8주에 1~2단계, 9~15주에 3~4단계를 권장해요.`
        )}
      </p>
      <p className="row no-print"><button className="btn ghost" onClick={() => window.print()}>🖨 {L('Print / save as PDF', '인쇄 / PDF 저장')}</button></p>

      <section className="card">
        <h2>{L('How each unit works', '유닛 진행 방식')}</h2>
        <p className="muted small">
          {stepsOf(UNITS[1]).map((s) => loc(stepTitle(UNITS[1], s), lang)).join(' → ')}
        </p>
        <p className="muted small">
          {L(`Quiz pass mark ${PASS_QUIZ}%. Unit test (no keyboard hints, no romanization) pass mark ${PASS_TEST}% — passing unlocks the next unit. Instructors can unlock all units under My Class.`, `퀴즈 통과 기준 ${PASS_QUIZ}%. 확인 테스트(화면 키보드·로마자 없음) 통과 기준 ${PASS_TEST}%, 통과하면 다음 유닛이 열려요. "내 수업"에서 전체 유닛을 열 수 있어요.`)}
        </p>
      </section>

      {LEVELS.map((lv) => (
        <section key={lv.n} style={{ marginTop: 20 }}>
          <h2>Level {lv.n} · {loc(lv.title, lang)}</h2>
          <div className="table-wrap">
            <table className="syllabus">
              <thead>
                <tr><th>#</th><th>{L('Unit', '유닛')}</th><th>{L('Learning goal', '학습 목표')}</th><th>{L('Items', '문항')}</th><th>{L('Time', '시간')}</th></tr>
              </thead>
              <tbody>
                {UNITS.filter((u) => u.level === lv.n).map((u) => (
                  <tr key={u.id}>
                    <td>{u.no}</td>
                    <td lang="ko"><b>{u.title.ko}</b><br /><span className="muted small">{u.title.en}</span></td>
                    <td className="wrap">{loc(u.goal, lang)}{u.letters?.length ? <><br /><span lang="ko" className="muted small">{u.letters.join(' ')}</span></> : null}</td>
                    <td>{u.words.length + (u.syl ? u.syl.replace(/\s/g, '').length : 0)}</td>
                    <td>≈{estMinutes(u)}′</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </>
  );
}
