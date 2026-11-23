import { STAGES } from '../data/stages';
import { currentStage, loadDrill, passedCount } from '../lib/drill';
import { bestCpm, loadResults } from '../lib/storage';
import { useLang, tr, loc, trf } from '../lib/i18n';
import { START_HREF, loadPrefs, savePrefs, type StartLevel } from '../lib/prefs';

/** One thing at a time: a single big button, then three small ones. */
export function Home() {
  const { t, lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  const p = loadDrill();
  const cur = currentStage(p);
  const done = passedCount(p);
  const best = bestCpm(loadResults());
  const start = loadPrefs().start;
  // A learner who chose to start further on (MindLens IX-7) is not sent back to key stage 1.
  const skipKeys = done === 0 && start !== null && start !== 'keys';
  const STARTS: [StartLevel, string, string][] = [
    ['keys', L('New to the Korean keyboard', '한글 자판이 처음이에요'), L('Key positions, stage 1', '자리 연습 1단계')],
    ['words', L('I know where the keys are', '자판 위치는 알아요'), L('Words', '낱말')],
    ['short', L('I can type words', '낱말은 칠 수 있어요'), L('Short sentences', '짧은 글')],
    ['long', L('I can type sentences', '문장도 칠 수 있어요'), L('Long texts', '긴 글')],
  ];
  const startLabel = STARTS.find(([k]) => k === start)?.[2] ?? '';

  return (
    <div className="home">
      <p className="kicker">{L('HANGUL TYPING PRACTICE', '한글 타자 연습')}</p>
      <h1>{L('Type Korean with all ten fingers.', '열 손가락으로 한글 타자를.')}</h1>
      <p className="lead">{L('Key positions first, then words, short sentences and long texts. Free for learners.', '자리 연습부터 낱말, 짧은 글, 긴 글까지. 학습자는 무료예요.')}</p>

      <a className="btn primary btn-hero" href={skipKeys ? START_HREF[start] : cur ? `#/drill/${cur.id}` : '#/practice'} data-testid="home-start">
        {skipKeys ? trf(lang, 'Start: {x}', '시작: {x}', { x: startLabel }) : done === 0 ? L('Start key practice', '자리 연습 시작') : cur ? trf(lang, 'Continue: stage {no}', '이어 하기: {no}단계', { no: cur.no }) : L('Practise words and sentences', '낱말·문장 연습하기')}
        {cur && done > 0 && <span className="btn-sub" lang="ko">{loc(cur.title, lang)}</span>}
      </a>
      <p className="small muted" style={{ textAlign: 'center' }}>
        {trf(lang, '{done} of {n} key stages passed', '자리 연습 {n}단계 중 {done}단계 통과', { done, n: STAGES.length })}
        {best > 0 && ` · ${L('best', '최고')} ${best} ${L('keys/min', '타/분')}`}
      </p>

      <section className="card small" aria-labelledby="start-h" data-testid="start-level">
        <h2 id="start-h">{L('Where do you want to start?', '어디서 시작할까요?')}</h2>
        <ul className="chips" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {STARTS.map(([k, who, what]) => (
            <li key={k}>
              <a className="chip" aria-pressed={start === k} href={k === 'keys' ? (cur ? `#/drill/${cur.id}` : START_HREF.keys) : START_HREF[k]} onClick={() => savePrefs({ start: k })} data-testid={`start-${k}`} style={{ display: 'inline-flex', flexDirection: 'column', textDecoration: 'none' }}>
                <span className="small muted" style={{ fontWeight: 400 }}>{who}</span>
                <span>{what} →</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <ul className="home-more">
        <li><a className="btn ghost" href="#/records">{L('My records', '내 기록')}</a></li>
        <li><a className="btn ghost" href="#/class">{L('Join a class', '반 들어가기')}</a></li>
        <li><a className="btn ghost" href="#/practice">{L('Choose practice', '연습 고르기')}</a></li>
      </ul>

      <section className="card small" aria-labelledby="setup-h">
        <h2 id="setup-h">{t('setupTitle')}</h2>
        <p className="muted" style={{ margin: 0 }}>{t('setupBody')}</p>
      </section>
      <p className="small muted" style={{ textAlign: 'center' }}>
        {L('Teaching at a language institute?', '어학당·어학원 강사세요?')} <a href="#/start">{L('Classes and teacher tools', '반 관리와 강사 기능')}</a>
      </p>
    </div>
  );
}
