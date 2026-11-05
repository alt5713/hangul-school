import { LESSONS, STAGES } from '../data/lessons';
import { useLang } from '../lib/i18n';
import { bestByLesson, loadResults } from '../lib/storage';

export function Lessons() {
  const { t, lang } = useLang();
  const best = bestByLesson(loadResults());
  return (
    <>
      <h1>{t('lessonsTitle')}</h1>
      <p className="lead">{t('lessonsLead')}</p>
      {STAGES.map((s) => (
        <section key={s.n} id={`step-${s.n}`} aria-labelledby={`h-${s.n}`}>
          <p className="kicker">{t('stageWord')} {s.n}</p>
          <h2 id={`h-${s.n}`}>{lang === 'ko' ? s.ko : s.en}</h2>
          <ul className="hub-grid">
            {LESSONS.filter((l) => l.stage === s.n).map((l) => {
              const b = best[l.id];
              return (
                <li key={l.id}>
                  <a className="hub-card" href={`#/lesson/${l.id}`}>
                    <h2 lang={lang}>{l.title[lang]}</h2>
                    <p lang="ko">{l.desc[lang]}</p>
                    <span className="sr-badge">
                      {b ? `${t('best')}: ${'★'.repeat(b.stars)}${'☆'.repeat(3 - b.stars)} · ${b.accuracy}%` : `${l.items.length} ${t('items')} · ${t('notDone')}`}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}
