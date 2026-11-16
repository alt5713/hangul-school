import { UNITS, estMinutes, getUnit, stepTitle, stepsOf } from '../data/curriculum';
import { isUnitComplete, isUnlocked, loadProgress, nextStep } from '../lib/progress';
import { useLang, tr, loc } from '../lib/i18n';

export function UnitPage({ id }: { id: string }) {
  const { lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  const unit = getUnit(id);
  if (!unit) return <p>{L('Unit not found.', '유닛을 찾을 수 없어요.')} <a href="#/course">← {L('Course', '코스')}</a></p>;
  const p = loadProgress();
  const open = isUnlocked(p, unit);
  const nxt = nextStep(p, unit);
  const prev = UNITS[unit.no - 2];
  const nextUnit = UNITS[unit.no];
  const complete = isUnitComplete(p, unit);

  return (
    <>
      <p className="sr-crumb"><a href="#/course">← {L('Course', '코스')}</a></p>
      <p className="kicker">LEVEL {unit.level} · {L('UNIT', '유닛')} {unit.no} · ≈ {estMinutes(unit)} {L('min', '분')}</p>
      <h1 lang={lang}>{loc(unit.title, lang)}</h1>
      <p className="lead">{loc(unit.goal, lang)}</p>

      {!open ? (
        <section className="card">
          <p>🔒 {L('Finish the previous unit test first.', '이전 유닛의 확인 테스트를 먼저 통과하세요.')}</p>
          {prev && <a className="btn primary" href={`#/unit/${prev.id}`}>{loc(prev.title, lang)}</a>}
        </section>
      ) : (
        <>
          <ol className="steps">
            {stepsOf(unit).map((s, i) => {
              const rec = p[unit.id]?.[s];
              return (
                <li key={s}>
                  <a className={`step ${rec?.pass ? 'is-done' : ''} ${!complete && s === nxt ? 'is-next' : ''}`} href={`#/unit/${unit.id}/${s}`}>
                    <span className="step-n">{rec?.pass ? '✓' : i + 1}</span>
                    <span className="step-t">{loc(stepTitle(unit, s), lang)}</span>
                    {rec && s !== 'learn' && s !== 'build' && <span className="sr-badge">{rec.score}%</span>}
                  </a>
                </li>
              );
            })}
          </ol>
          {complete ? (
            <p className="row">
              <span className="ok-text">✓ {L('Unit complete', '유닛 완료')}</span>
              {nextUnit && <a className="btn primary" href={`#/unit/${nextUnit.id}`}>{L('Next unit', '다음 유닛')}: {loc(nextUnit.title, lang)} →</a>}
            </p>
          ) : (
            <p><a className="btn primary" href={`#/unit/${unit.id}/${nxt}`}>{L('Continue', '이어서 하기')}: {loc(stepTitle(unit, nxt), lang)} →</a></p>
          )}
        </>
      )}
    </>
  );
}
