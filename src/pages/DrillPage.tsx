import { useState } from 'react';
import { GROUPS, STAGES, getStage, stageItems, stageLessonId, type Stage } from '../data/stages';
import { PracticeRunner } from '../components/PracticeRunner';
import { Keyboard } from '../components/Keyboard';
import { currentStage, isStageOpen, loadDrill, markStage, nextStage, passedCount } from '../lib/drill';
import { useLang, tr, loc, trf } from '../lib/i18n';

/** n/16 with one segment per stage, like the survey's step bar. */
function StageBar({ stage }: { stage: Stage }) {
  const { lang } = useLang();
  const p = loadDrill();
  return (
    <div className="stagebar" data-testid="stagebar">
      <div className="stagebar-top">
        <span className="lvl-num">{stage.no}/{STAGES.length}</span>
        <span className="muted small">{loc(GROUPS.find((g) => g.id === stage.group)!.title, lang)}</span>
      </div>
      <div className="stagebar-segs" aria-hidden="true">
        {STAGES.map((s) => (
          <span key={s.id} className={`${p[s.id]?.passed ? 'is-done' : ''} ${s.id === stage.id ? 'is-now' : ''}`} />
        ))}
      </div>
    </div>
  );
}

export function DrillListPage() {
  const { lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  const p = loadDrill();
  const cur = currentStage(p);
  return (
    <>
      <p className="kicker">{L('KEY POSITIONS', '자리 연습')}</p>
      <h1>{L('Learn where every key is', '손가락 자리 익히기')}</h1>
      <p className="lead">
        {L('Home row first, then the top row, the bottom row and Shift. One finger at a time. Pass a stage to open the next one.', '기본자리부터 윗줄, 아랫줄, Shift 순서로 손가락 하나씩 익혀요. 단계를 통과하면 다음 단계가 열려요.')}
      </p>
      <p className="small muted">{L('Already know where the keys are?', '자판 위치를 이미 알아요?')} <a href="#/practice" data-testid="skip-to-practice">{L('Go straight to words and sentences →', '바로 낱말·문장 연습으로 →')}</a></p>
      <p className="small muted">{trf(lang, '{done} of {n} stages passed', '{n}단계 중 {done}단계 통과', { done: passedCount(p), n: STAGES.length })}</p>
      {cur && (
        <p><a className="btn primary" href={`#/drill/${cur.id}`} data-testid="drill-continue">{cur.no === 1 ? L('Start stage 1', '1단계 시작') : trf(lang, 'Continue: stage {no}', '이어 하기: {no}단계', { no: cur.no })} · {loc(cur.title, lang)}</a></p>
      )}
      {GROUPS.map((g) => (
        <section key={g.id} aria-labelledby={`g-${g.id}`}>
          <h2 id={`g-${g.id}`} style={{ marginTop: 18 }}>{loc(g.title, lang)}</h2>
          <ol className="steps">
            {STAGES.filter((s) => s.group === g.id).map((s) => {
              const rec = p[s.id];
              const open = isStageOpen(p, s);
              const cls = `step ${rec?.passed ? 'is-done' : ''} ${cur?.id === s.id ? 'is-next' : ''}`;
              const body = (
                <>
                  <span className="step-n">{rec?.passed ? '✓' : s.no}</span>
                  <span className="step-t" lang="ko">{loc(s.title, lang)}</span>
                  <span className="sr-badge">
                    {rec ? `${L('Best', '최고')} ${rec.bestCpm} · ${rec.bestAcc}%` : open ? `${s.minAcc}% · ${s.minCpm} ${L('keys/min', '타/분')}` : '🔒'}
                  </span>
                </>
              );
              return <li key={s.id}>{open ? <a className={cls} href={`#/drill/${s.id}`}>{body}</a> : <div className={`${cls} is-locked`} aria-disabled="true">{body}</div>}</li>;
            })}
          </ol>
        </section>
      ))}
    </>
  );
}

export function DrillPage({ id }: { id: string }) {
  const { lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  const stage = getStage(id);
  const [started, setStarted] = useState(false);
  const [, setDone] = useState(0);
  const back = <p className="sr-crumb"><a href="#/drill">← {L('All stages', '자리 연습 목록')}</a></p>;
  if (!stage) return <>{back}<p>{L('Stage not found.', '단계를 찾을 수 없어요.')}</p></>;
  if (!isStageOpen(loadDrill(), stage))
    return <>{back}<StageBar stage={stage} /><p className="card">🔒 {L('Pass the stage before this one first.', '앞 단계를 먼저 통과해 주세요.')}</p></>;
  const nxt = nextStage(stage);
  const sample = stage.words ? stage.words.slice(0, 3).map((w) => w.text).join(' · ') : [...stage.keys, ...stage.review].slice(0, 6).join(' ');

  return (
    <>
      {back}
      <StageBar stage={stage} />
      <h1 lang="ko">{loc(stage.title, lang)}</h1>
      {stage.review.length > 0 && <p className="sr-badge review-label" data-testid="review-label">↺ {L('Includes review of earlier stages', '앞 단계 복습 포함')}</p>}
      {!started ? (
        <section className="card intro" data-testid="stage-intro">
          <p className="lead" style={{ marginBottom: 8 }}>{loc(stage.tip, lang)}</p>
          <p className="small muted">
            {stage.words
              ? trf(lang, '{n} words · about 1–2 minutes', '낱말 {n}개 · 약 1~2분', { n: stage.count })
              : trf(lang, '{n} keys, one at a time · about 1–2 minutes', '키 {n}개를 하나씩 · 약 1~2분', { n: stage.count })}
            {' · '}{L('Example', '예시')}: <span lang="ko"><b>{sample}</b></span>
          </p>
          <p className="small muted">{trf(lang, 'To pass: {acc}% accuracy and {cpm} keys/min.', '통과 기준: 정확도 {acc}%, {cpm}타/분.', { acc: stage.minAcc, cpm: stage.minCpm })}</p>
          <Keyboard next={stage.keys[0] ?? stage.review[0] ?? null} guide />
          <p><button className="btn primary" onClick={() => setStarted(true)} data-testid="stage-start">{L('Start', '시작')}</button></p>
        </section>
      ) : (
        <PracticeRunner
          key={stage.id}
          set={(round) => ({ id: stageLessonId(stage), title: stage.title, items: stageItems(stage, round) })}
          mode="drill"
          guide
          preview={stage.words ? 2 : 6}
          pass={stage}
          stageId={stage.id}
          onResult={(r) => { markStage(stage, r.cpm ?? 0, r.accuracy); setDone((n) => n + 1); }}
          next={nxt ? <a className="btn primary" href={`#/drill/${nxt.id}`} data-testid="next-stage">{L('Next stage', '다음 단계')} → {nxt.no}. {loc(nxt.title, lang)}</a> : <a className="btn primary" href="#/practice">{L('Go to word practice', '낱말 연습으로')} →</a>}
        />
      )}
    </>
  );
}
