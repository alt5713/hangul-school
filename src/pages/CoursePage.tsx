import { LEVELS, UNITS, stepsOf } from '../data/curriculum';
import { isUnitComplete, isUnlocked, loadProgress, loadSettings, stepsDone } from '../lib/progress';
import { useLang, tr, loc, trf } from '../lib/i18n';

export function CoursePage() {
  const { lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  const p = loadProgress();
  const s = loadSettings();
  const done = UNITS.filter((u) => isUnitComplete(p, u)).length;

  return (
    <>
      <p className="kicker">STARROAD · HANGUL COURSE</p>
      <h1>{L('Course', '코스')}</h1>
      <p className="lead">
        {trf(lang, '4 levels · {n} units. Pass each unit test to open the next one.', '4단계 · {n}개 유닛. 확인 테스트를 통과하면 다음 유닛이 열려요.', { n: UNITS.length })}
      </p>
      <div className="p-bar" aria-label={`${done}/${UNITS.length}`}><div style={{ width: `${(done / UNITS.length) * 100}%` }} /></div>
      <p className="muted small">{trf(lang, '{done} of {n} units complete', '{n}개 중 {done}개 완료', { done, n: UNITS.length })}</p>

      {LEVELS.map((lv) => (
        <section key={lv.n} id={`level-${lv.n}`} style={{ marginTop: 24 }}>
          <p className="kicker">LEVEL {lv.n}</p>
          <h2>{loc(lv.title, lang)}</h2>
          <p className="muted small" style={{ marginTop: -4 }}>{loc(lv.desc, lang)}</p>
          <ul className="hub-grid">
            {UNITS.filter((u) => u.level === lv.n).map((u) => {
              const open = isUnlocked(p, u, s);
              const complete = isUnitComplete(p, u);
              const n = stepsDone(p, u);
              const total = stepsOf(u).length;
              const body = (
                <>
                  <p className="kicker">{L('Unit', '유닛')} {u.no}{complete ? ' · ✓' : ''}</p>
                  <h2 lang={lang}>{loc(u.title, lang)}</h2>
                  <p>{loc(u.goal, lang)}</p>
                  <span className="sr-badge">{open ? `${n}/${total} ${L('steps', '단계')}` : `🔒 ${L('Pass the previous unit', '이전 유닛 통과 필요')}`}</span>
                </>
              );
              return (
                <li key={u.id}>
                  {open ? (
                    <a className={`hub-card ${complete ? 'is-done' : ''}`} href={`#/unit/${u.id}`}>{body}</a>
                  ) : (
                    <div className="hub-card is-soon" aria-disabled="true">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}
