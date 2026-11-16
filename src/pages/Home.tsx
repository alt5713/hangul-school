import { LEVELS, UNITS, stepTitle } from '../data/curriculum';
import { GameStatus } from '../components/GameStatus';
import { isUnitComplete, loadProgress, resumeTarget } from '../lib/progress';
import { LevelCard } from '../components/LevelCard';
import { useLang, tr, loc } from '../lib/i18n';

export function Home() {
  const { t, lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  const p = loadProgress();
  const started = Object.keys(p).length > 0;
  const { unit, step } = resumeTarget(p);

  return (
    <>
      <p className="kicker">{t('heroKicker')}</p>
      <h1>{L('Hangul from zero, step by step.', '한글, 처음부터 차근차근.')}</h1>
      <p className="lead">
        {L(
          'A structured Hangul course for university Korean programs and language schools: letters, block building, words, then sentences — with typing practice at every step.',
          '대학 한국어과·어학원을 위한 단계별 한글 코스. 자모 → 글자 조립 → 단어 → 문장 순서로, 단계마다 타자 연습을 해요.'
        )}
      </p>
      <p className="row">
        <a className="btn primary" href={`#/unit/${unit.id}/${started ? step : 'learn'}`}>
          {started ? `${t('continue')}: ${L('Unit', '유닛')} ${unit.no} · ${loc(stepTitle(unit, step), lang)}` : L('Start Unit 1', '유닛 1 시작')}
        </a>
        <a className="btn ghost" href="#/start">{L('Practise now or teach a class', '바로 연습 · 수업에서 쓰기')}</a>
        <a className="btn ghost" href="#/syllabus">{L('Syllabus for instructors', '교수자용 강의 계획')}</a>
      </p>

      <LevelCard />
      <GameStatus />
      <p><a className="btn ghost" href="#/games">🎮 {L('Play Key Sprint & Hangul Rain', '키 사냥 · 한글 비 하러 가기')}</a></p>

      <section className="card cta" aria-labelledby="setup-h">
        <h2 id="setup-h">{t('setupTitle')}</h2>
        <p className="muted">{t('setupBody')}</p>
      </section>

      <h2>{L('Four levels', '네 단계')}</h2>
      <ul className="hub-grid">
        {LEVELS.map((lv) => {
          const us = UNITS.filter((u) => u.level === lv.n);
          const d = us.filter((u) => isUnitComplete(p, u)).length;
          return (
            <li key={lv.n}>
              <a className="hub-card" href={`#/course#level-${lv.n}`}>
                <p className="kicker">LEVEL {lv.n}</p>
                <h2>{loc(lv.title, lang)}</h2>
                <p>{loc(lv.desc, lang)}</p>
                <span className="sr-badge">{L('Units', '유닛')} {us[0].no}–{us[us.length - 1].no} · {d}/{us.length} ✓</span>
              </a>
            </li>
          );
        })}
      </ul>

      <section className="card cta" aria-labelledby="kpop-h">
        <h2 id="kpop-h">🎤 {L('Ready for K-pop? Type along with lyrics', 'K-pop 가사로 타자 연습 해 볼까요?')}</h2>
        <p className="muted">
          {L(
            'After the basics, practice on real K-pop songs at STARROAD K-Pop Typing. It is a separate fan-made site, so you will leave this course.',
            '기본을 익힌 뒤에는 STARROAD K-Pop Typing에서 K-pop 노래로 타자 연습을 해 보세요. 따로 운영하는 팬메이드 사이트라서 이 코스를 벗어나요.'
          )}
        </p>
        <p className="row">
          <a className="btn primary" href="https://kpop.kstarroad.com/" target="_blank" rel="noopener noreferrer">
            {L('Open K-Pop Typing', 'K-Pop Typing 열기')} ↗
          </a>
        </p>
      </section>

      <h2 style={{ marginTop: 24 }}>{L('Built for the classroom', '수업을 위해 만들었어요')}</h2>
      <ul className="hub-grid">
        {[
          [L('Same rhythm every unit', '모든 유닛이 같은 흐름'), L('Learn → build → keys → type → quiz → test. Students always know what comes next.', '배우기 → 조립 → 자판 → 치기 → 퀴즈 → 테스트. 학생이 다음 할 일을 항상 알아요.')],
          [L('Only what you have learned', '배운 글자만 나와요'), L('Hangul units use only letters introduced so far, so nobody is surprised by an unknown letter.', '한글 단계에서는 이미 배운 글자로만 단어를 만들어서 모르는 글자가 나오지 않아요.')],
          [L('No Korean keyboard needed', '한글 키보드가 없어도 OK'), L('The on-screen keyboard lights up the next key, including Shift.', '화면 키보드가 다음에 누를 키(Shift 포함)를 알려줘요.')],
          [L('Results for instructors', '교수자용 결과'), L('Class code, CSV export and a printable syllabus. No accounts, nothing uploaded.', '반 코드, CSV 내보내기, 인쇄용 강의 계획. 가입 없이, 서버 업로드 없이.')],
        ].map(([a, b]) => (
          <li key={a}><div className="hub-card"><h2>{a}</h2><p>{b}</p></div></li>
        ))}
      </ul>
    </>
  );
}
