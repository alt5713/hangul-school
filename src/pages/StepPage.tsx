import { useState } from 'react';
import { PASS_QUIZ, PASS_TEST, UNITS, builderParts, getUnit, itemsFor, quizPool, stepTitle, stepsOf, type StepId } from '../data/curriculum';
import { Builder } from '../components/Builder';
import { LearnStep } from '../components/LearnStep';
import { PracticeRunner } from '../components/PracticeRunner';
import { Quiz } from '../components/Quiz';
import { isUnlocked, loadProgress, markStep } from '../lib/progress';
import { loadAssembly, loadRoman, saveAssembly, saveResult, saveRoman } from '../lib/storage';
import { stars } from '../lib/score';
import { useLang, tr, loc, trf } from '../lib/i18n';

export function StepPage({ unitId, step }: { unitId: string; step: StepId }) {
  const { lang, t } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  const [roman, setRoman] = useState(loadRoman);
  const [assembly, setAssembly] = useState(loadAssembly);
  const [, setTick] = useState(0);
  const unit = getUnit(unitId);
  if (!unit || !stepsOf(unit).includes(step)) return <p><a href="#/course">← {L('Course', '코스')}</a></p>;
  if (!isUnlocked(loadProgress(), unit))
    return <p>🔒 {L('This unit is locked.', '아직 열리지 않은 유닛이에요.')} <a href={`#/unit/${unit.id}`}>{loc(unit.title, lang)}</a></p>;

  const steps = stepsOf(unit);
  const idx = steps.indexOf(step);
  const nextId = steps[idx + 1];
  const nextUnit = UNITS[unit.no];
  const nextHref = nextId ? `#/unit/${unit.id}/${nextId}` : nextUnit ? `#/unit/${nextUnit.id}` : '#/course';
  const nextLabel = nextId ? `${loc(stepTitle(unit, nextId), lang)} →` : nextUnit ? `${L('Next unit', '다음 유닛')}: ${loc(nextUnit.title, lang)} →` : `${L('Course', '코스')} →`;
  const nextLink = <a className="btn primary" href={nextHref}>{nextLabel}</a>;
  const mark = (score: number, pass: boolean) => {
    markStep(unit.id, step, score, pass);
    setTick((x) => x + 1);
  };
  const title = stepTitle(unit, step);
  const set = { id: `${unit.id}/${step}`, title: { en: `${unit.title.en} · ${title.en}`, ko: `${unit.title.ko} · ${title.ko}` }, items: itemsFor(unit, step) };

  let body;
  if (step === 'learn' || step === 'build') {
    body = (
      <>
        {step === 'learn' ? <LearnStep unit={unit} /> : <Builder {...builderParts(unit)} />}
        <p className="row" style={{ marginTop: 20 }}>
          <a className="btn primary" href={nextHref} onClick={() => markStep(unit.id, step, 100, true)}>{L('Done', '완료')} · {nextLabel}</a>
        </p>
      </>
    );
  } else if (step === 'quiz') {
    body = (
      <QuizStep
        unitLevel={unit.level}
        pool={quizPool(unit)}
        onDone={(pct, seconds) => {
          saveResult({ lessonId: set.id, date: new Date().toISOString(), speed: 0, accuracy: pct, stars: stars(pct), seconds });
          mark(pct, pct >= PASS_QUIZ);
        }}
        next={nextLink}
      />
    );
  } else {
    const isTest = step === 'test';
    body = (
      <>
        {!isTest && (
          <label className="check">
            <input type="checkbox" checked={roman} onChange={(e) => { setRoman(e.target.checked); saveRoman(e.target.checked); }} />
            {t('showRoman')}
          </label>
        )}
        {!isTest && (
          <label className="check">
            <input type="checkbox" checked={assembly} onChange={(e) => { setAssembly(e.target.checked); saveAssembly(e.target.checked); }} />
            {t('showAssembly')}
          </label>
        )}
        {isTest && <p className="card small">{trf(lang, 'No keyboard or romanization in the test. You need {pct}% accuracy.', '테스트에는 화면 키보드와 로마자가 없어요. 정확도 {pct}% 이상이면 통과예요.', { pct: PASS_TEST })}</p>}
        <PracticeRunner
          key={step}
          set={set}
          showRoman={isTest ? false : roman}
          showAssembly={isTest ? false : assembly}
          showKeyboard={!isTest}
          passAcc={isTest ? PASS_TEST : undefined}
          onResult={(r, passed) => mark(r.accuracy, passed)}
          next={nextLink}
        />
      </>
    );
  }

  return (
    <>
      <p className="sr-crumb"><a href={`#/unit/${unit.id}`}>← {L('Unit', '유닛')} {unit.no}: {loc(unit.title, lang)}</a></p>
      <p className="kicker">{L('STEP', '단계')} {idx + 1}/{steps.length}</p>
      <h1>{loc(title, lang)}</h1>
      {body}
    </>
  );
}

function QuizStep({ unitLevel, pool, onDone, next }: { unitLevel: number; pool: ReturnType<typeof quizPool>; onDone: (pct: number, s: number) => void; next: React.ReactNode }) {
  const { lang } = useLang();
  const [last, setLast] = useState<number | null>(null);
  return (
    <>
      <Quiz pool={pool} level={unitLevel} onDone={(pct, s) => { setLast(pct); onDone(pct, s); }} />
      {last !== null && (
        <p className="row" style={{ justifyContent: 'center' }}>
          {last >= PASS_QUIZ ? next : <span className="err">{trf(lang, '{pct}% needed to pass.', '{pct}% 이상이면 통과예요.', { pct: PASS_QUIZ })}</span>}
        </p>
      )}
    </>
  );
}
