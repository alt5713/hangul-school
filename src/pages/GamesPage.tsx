import { GameStatus } from '../components/GameStatus';
import { KeySprint } from '../components/KeySprint';
import { WordBalloons } from '../components/WordBalloons';
import { GROUPS, type GroupId } from '../data/stages';
import { LEVEL_LABEL, type Level } from '../data/texts';
import { LEVELS, balloonPool, freshKeys, sprintPool } from '../data/gamePools';
import { BADGES, loadGame } from '../lib/game';
import { currentStage, loadDrill } from '../lib/drill';
import { useLang, tr, loc } from '../lib/i18n';

const SPRINT_GROUPS: GroupId[] = ['home', 'top', 'bottom', 'shift'];
const groupTitle = (g: GroupId, lang: Parameters<typeof loc>[1]) => loc(GROUPS.find((x) => x.id === g)!.title, lang);

/** Row the learner is on now (for the default Key Sprint keys). */
function defaultGroup(): GroupId {
  const g = currentStage(loadDrill())?.group ?? 'shift';
  return g === 'all' ? 'shift' : g;
}

export function GamesPage() {
  const { lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  const g = loadGame();
  const dg = defaultGroup();
  const best = (k: string) => g.bests[k];

  return (
    <>
      <p className="kicker">{L('GAMES', '게임')}</p>
      <h1>{L('Short typing games', '짧은 타자 게임')}</h1>
      <p className="lead">{L('One round takes about a minute. Mistakes never cost points: your weak keys simply come back more often.', '한 판에 1분 정도예요. 틀려도 감점이 없고, 약한 키가 더 자주 나와요.')}</p>
      <GameStatus editable />

      <h2>⌨️ {L('Key Sprint', '키 사냥')}</h2>
      <p className="muted small">{L('A letter appears: press its key. 60 seconds. Pick the rows you know.', '글자가 나오면 그 키를 눌러요. 60초. 아는 줄까지 골라요.')}</p>
      <ul className="hub-grid">
        {SPRINT_GROUPS.map((k, i) => {
          const b = best(`sprint:${k}`);
          return (
            <li key={k}>
              <a className={`hub-card ${k === dg ? 'is-next' : ''}`} href={`#/games/keys/${k}`}>
                <h2>{SPRINT_GROUPS.slice(0, i + 1).map((x) => groupTitle(x, lang)).join(' + ')}</h2>
                <span className="sr-badge">{b ? `${L('Best', '최고')} ${b.score} · ${b.acc}%` : L('Not played yet', '아직 안 했어요')}</span>
              </a>
            </li>
          );
        })}
      </ul>

      <h2 style={{ marginTop: 24 }}>🎈 {L('Word Balloons', '낱말 풍선')}</h2>
      <p className="muted small">{L('Words float up: type them before they reach the top. Switch to Korean input.', '낱말이 떠올라요. 위에 닿기 전에 쳐요. 한국어 입력으로 바꿔 주세요.')}</p>
      <ul className="hub-grid">
        {LEVELS.map((lv) => {
          const b = best(`balloons:${lv}`);
          return (
            <li key={lv}>
              <a className="hub-card" href={`#/games/balloons/${lv}`}>
                <h2>{loc(LEVEL_LABEL[lv], lang)}</h2>
                <span className="sr-badge">{b ? `${L('Best', '최고')} ${b.score}/15 · ${b.acc}%` : L('Not played yet', '아직 안 했어요')}</span>
              </a>
            </li>
          );
        })}
      </ul>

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

export function GamePlayPage({ mode, arg }: { mode: string; arg?: string }) {
  const { lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  const back = <p className="sr-crumb"><a href="#/games">← {L('Games', '게임')}</a></p>;
  if (mode === 'keys') {
    const grp = SPRINT_GROUPS.includes(arg as GroupId) ? (arg as GroupId) : defaultGroup();
    return (
      <>
        {back}
        <p className="kicker">{SPRINT_GROUPS.slice(0, SPRINT_GROUPS.indexOf(grp) + 1).map((x) => groupTitle(x, lang)).join(' + ')}</p>
        <h1>⌨️ {L('Key Sprint', '키 사냥')}</h1>
        <KeySprint key={grp} pool={sprintPool(grp)} fresh={freshKeys(grp)} bestKey={`sprint:${grp}`} />
      </>
    );
  }
  if (mode === 'balloons' || mode === 'rain') {
    const lv = LEVELS.includes(arg as Level) ? (arg as Level) : 'open';
    return (
      <>
        {back}
        <p className="kicker">{loc(LEVEL_LABEL[lv], lang)}</p>
        <h1>🎈 {L('Word Balloons', '낱말 풍선')}</h1>
        <WordBalloons key={lv} pool={balloonPool(lv)} bestKey={`balloons:${lv}`} />
      </>
    );
  }
  return <>{back}<p>{L('Game not found.', '게임을 찾을 수 없어요.')}</p></>;
}
