import { useState } from 'react';
import { LESSONS, getLesson } from '../data/lessons';
import { Practice } from '../components/Practice';
import { useLang } from '../lib/i18n';
import { loadRoman, saveRoman, type Result } from '../lib/storage';

export function LessonPage({ id }: { id: string }) {
  const { t, lang } = useLang();
  const lesson = getLesson(id);
  const [result, setResult] = useState<Result | null>(null);
  const [round, setRound] = useState(0);
  const [roman, setRoman] = useState(loadRoman);

  if (!lesson) return <p>Lesson not found. <a href="#/lessons">{t('back')}</a></p>;
  const nextLesson = LESSONS[LESSONS.findIndex((l) => l.id === id) + 1];

  return (
    <>
      <p className="sr-crumb"><a href="#/lessons">{t('back')}</a></p>
      <p className="kicker">{t('stageWord')} {lesson.stage}</p>
      <h1 lang={lang}>{lesson.title[lang]}</h1>
      <p className="lead" lang="ko">{lesson.desc[lang]}</p>
      <label className="check">
        <input
          type="checkbox"
          checked={roman}
          onChange={(e) => {
            setRoman(e.target.checked);
            saveRoman(e.target.checked);
          }}
        />
        {t('showRoman')}
      </label>

      {result ? (
        <section className="card result" aria-live="polite">
          <h2>{t('done')}</h2>
          <p className="stars" aria-label={`${result.stars} / 3`}>{'★'.repeat(result.stars)}{'☆'.repeat(3 - result.stars)}</p>
          <p>{t('speed')}: <b>{result.speed}</b> · {t('accuracy')}: <b>{result.accuracy}%</b> · {t('time')}: <b>{result.seconds}s</b></p>
          <p className="row">
            <button className="btn ghost" onClick={() => { setResult(null); setRound(round + 1); }}>{t('retry')}</button>
            {nextLesson && <a className="btn primary" href={`#/lesson/${nextLesson.id}`}>{t('next')}</a>}
          </p>
        </section>
      ) : (
        <Practice key={`${lesson.id}-${round}`} lesson={lesson} showRoman={roman} onDone={setResult} />
      )}
    </>
  );
}
