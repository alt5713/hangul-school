import { LESSONS, STAGES } from '../data/lessons';
import { useLang } from '../lib/i18n';
import { bestByLesson, loadResults } from '../lib/storage';

export function Home() {
  const { t, lang } = useLang();
  const best = bestByLesson(loadResults());
  const nextLesson = LESSONS.find((l) => !best[l.id]) ?? LESSONS[0];
  const started = Object.keys(best).length > 0;
  return (
    <>
      <p className="kicker">{t('heroKicker')}</p>
      <h1>{t('heroTitle')}</h1>
      <p className="lead">{t('heroLead')}</p>
      <p>
        <a className="btn primary" href={`#/lesson/${nextLesson.id}`}>
          {started ? t('continue') : t('start')}
        </a>
      </p>

      <section className="card cta" aria-labelledby="setup-h">
        <h2 id="setup-h">{t('setupTitle')}</h2>
        <p className="muted">{t('setupBody')}</p>
      </section>

      <h2>{t('howTitle')}</h2>
      <ul className="hub-grid">
        {([['how1', 'how1d'], ['how2', 'how2d'], ['how3', 'how3d']] as const).map(([a, b]) => (
          <li key={a}>
            <div className="hub-card">
              <h2>{t(a)}</h2>
              <p>{t(b)}</p>
            </div>
          </li>
        ))}
      </ul>

      <h2 style={{ marginTop: 24 }}>{t('lessonsTitle')}</h2>
      <ul className="hub-grid">
        {STAGES.map((s) => {
          const lessons = LESSONS.filter((l) => l.stage === s.n);
          const done = lessons.filter((l) => best[l.id]).length;
          return (
            <li key={s.n}>
              <a className="hub-card" href={`#/lessons#step-${s.n}`}>
                <p className="kicker">{t('stageWord')} {s.n}</p>
                <h2>{lang === 'ko' ? s.ko : s.en}</h2>
                <p>{lang === 'ko' ? s.descKo : s.descEn}</p>
                <span className="sr-badge">{done}/{lessons.length}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </>
  );
}
