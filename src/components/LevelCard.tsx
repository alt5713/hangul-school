import { useLang } from '../lib/i18n';
import { LEVEL_TITLES, levelInfo } from '../lib/level';
import { loadGame } from '../lib/storage';

/** Typing level, XP bar, streak and best speed. Device-local for now. */
export function LevelCard() {
  const { lang } = useLang();
  const L = (en: string, ko: string) => (lang === 'ko' ? ko : en);
  const g = loadGame();
  const info = levelInfo(g.xp);
  return (
    <section className="card lvl-card" aria-label={L('Typing level', '타자 레벨')}>
      <p className="kicker">{L('TYPING LEVEL', '타자 레벨')}</p>
      <p><span className="lvl-num">Lv {info.level}</span> · {LEVEL_TITLES[info.level - 1][lang]}</p>
      <div className="lvl-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={info.pct}>
        <div style={{ width: `${info.pct}%` }} />
      </div>
      <p className="muted small">
        {info.next === null ? L('Max level', '최고 레벨') : L(`${info.toNext} XP to next level`, `다음 레벨까지 ${info.toNext} XP`)}
        {' · '}{L('Best speed', '최고 속도')} {g.bestSpeed}
        {g.streak.count > 0 && ` · 🔥 ${g.streak.count}${L(' day streak', '일 연속')}`}
      </p>
    </section>
  );
}
