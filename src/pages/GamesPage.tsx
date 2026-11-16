import { useState } from 'react';
import { UNITS, getUnit } from '../data/curriculum';
import { GameStatus } from '../components/GameStatus';
import { LevelCard } from '../components/LevelCard';
import { HangulRain } from '../components/HangulRain';
import { Keyboard } from '../components/Keyboard';
import { KeySprint } from '../components/KeySprint';
import { BADGES, heatMap, loadGame, weakJamo } from '../lib/game';
import { useLang, tr, loc } from '../lib/i18n';
import { isUnlocked, loadProgress, resumeTarget } from '../lib/progress';

export function GamesPage() {
  const { lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  const p = loadProgress();
  const open = UNITS.filter((u) => isUnlocked(p, u));
  const [unitId, setUnitId] = useState(() => resumeTarget(p).unit.id);
  const unit = getUnit(unitId) ?? open[0];
  const g = loadGame();
  const weak = weakJamo(g);
  const best = (k: string) => g.bests[`${k}:${unit.id}`];

  return (
    <>
      <p className="kicker">{L('GAMES', '게임')}</p>
      <h1>{L('Practice that feels like play', '놀면서 익히는 연습')}</h1>
      <p className="lead">
        {L(
          'Short rounds that use only the letters and words you have learned. Mistakes never cost you a life — your weak letters simply come back more often.',
          '배운 글자와 단어만 나오는 짧은 게임이에요. 틀려도 생명이 줄지 않아요. 어려운 글자가 더 자주 나올 뿐이에요.'
        )}
      </p>

      <LevelCard />
      <GameStatus editable />

      <section className="card">
        <label className="form" style={{ maxWidth: 'none' }}>
          <span className="muted small">{L('Play with the letters and words up to…', '여기까지 배운 글자와 단어로 하기…')}</span>
          <select value={unit.id} onChange={(e) => setUnitId(e.target.value)} style={{ padding: 12, font: 'inherit', background: 'var(--panel2)', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 10 }}>
            {open.map((u) => (
              <option key={u.id} value={u.id}>{L('Unit', '유닛')} {u.no} · {loc(u.title, lang)}</option>
            ))}
          </select>
        </label>
      </section>

      <ul className="hub-grid">
        <li>
          <a className="hub-card" href={`#/games/keys/${unit.id}`}>
            <p className="kicker">60 {L('SEC', '초')}</p>
            <h2>⌨️ {L('Key Sprint', '키 사냥')}</h2>
            <p>{L('A letter appears — press its key. Builds your key memory.', '글자가 나오면 그 키를 눌러요. 자판 위치를 외워요.')}</p>
            <span className="sr-badge">
              {best('sprint') ? `${L('Best', '최고')} ${best('sprint').score} · ${best('sprint').acc}%` : L('Not played yet', '아직 안 했어요')}
            </span>
          </a>
        </li>
        <li>
          <a className="hub-card" href={`#/games/rain/${unit.id}`}>
            <p className="kicker">15 {L('WORDS', '단어')}</p>
            <h2>🌧️ {L('Hangul Rain', '한글 비')}</h2>
            <p>{L('Type the falling words before they hit the ground.', '떨어지는 단어를 땅에 닿기 전에 쳐요.')}</p>
            <span className="sr-badge">
              {best('rain') ? `${L('Best', '최고')} ${best('rain').score}/15 · ${best('rain').acc}%` : L('Not played yet', '아직 안 했어요')}
            </span>
          </a>
        </li>
      </ul>

      <h2 style={{ marginTop: 24 }}>{L('Your weak spots', '약한 글자 지도')}</h2>
      <section className="card">
        {Object.keys(g.mastery).length === 0 ? (
          <p className="muted">{L('Play a round and the keys you miss will glow red here.', '게임을 한 판 하면 자주 틀린 키가 빨갛게 표시돼요.')}</p>
        ) : (
          <>
            <Keyboard heat={heatMap(g)} />
            {weak.length > 0 ? (
              <p lang="ko">
                {L('Practice these: ', '더 연습해요: ')}
                {weak.map((w) => (
                  <span key={w.jamo} className="sr-badge" style={{ marginRight: 6, fontSize: 16 }}>{w.jamo} · {w.miss}%</span>
                ))}
              </p>
            ) : (
              <p className="ok-text">{L('No weak letters right now. Nice!', '지금은 약한 글자가 없어요. 잘하고 있어요!')}</p>
            )}
          </>
        )}
      </section>

      <h2 style={{ marginTop: 24 }}>{L('Badges', '배지')}</h2>
      <ul className="badge-grid">
        {BADGES.map((b) => {
          const got = g.badges[b.id];
          return (
            <li key={b.id} className={`badge-card ${got ? 'is-got' : ''}`}>
              <span className="badge-ico" aria-hidden="true">{got ? b.icon : '🔒'}</span>
              <b>{loc(b.title, lang)}</b>
              <span className="muted small">{loc(b.desc, lang)}</span>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export function GamePlayPage({ mode, unitId }: { mode: string; unitId: string }) {
  const { lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  const unit = getUnit(unitId);
  const back = <p className="sr-crumb"><a href="#/games">← {L('Games', '게임')}</a></p>;
  if (!unit || (mode !== 'keys' && mode !== 'rain')) return <>{back}<p>{L('Game not found.', '게임을 찾을 수 없어요.')}</p></>;
  if (!isUnlocked(loadProgress(), unit)) return <>{back}<p>🔒 {L('This unit is locked.', '아직 열리지 않은 유닛이에요.')}</p></>;
  return (
    <>
      {back}
      <p className="kicker">{L('UNIT', '유닛')} {unit.no} · {loc(unit.title, lang)}</p>
      <h1>{mode === 'keys' ? `⌨️ ${L('Key Sprint', '키 사냥')}` : `🌧️ ${L('Hangul Rain', '한글 비')}`}</h1>
      {mode === 'keys' ? <KeySprint key={unit.id} unit={unit} /> : <HangulRain key={unit.id} unit={unit} />}
    </>
  );
}
