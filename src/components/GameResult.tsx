import type { ReactNode } from 'react';
import { type AwardResult } from '../lib/game';
import { LEVEL_TITLES } from '../lib/level';
import { useLang, tr, loc } from '../lib/i18n';

interface Props {
  title: string;
  stats: [string, string | number][];
  res: AwardResult;
  onRetry: () => void;
  backHref: string;
  extra?: ReactNode;
}

export function GameResult({ title, stats, res, onRetry, backHref, extra }: Props) {
  const { lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  return (
    <section className="card result" aria-live="polite">
      <h2>{title}</h2>
      <p className="xp-gain">+{res.xp} XP</p>
      {res.isBest && <p className="ok-text">★ {L('New personal best!', '개인 최고 기록!')}</p>}
      {res.levelUp && <p className="ok-text">▲ {L('Level up!', '레벨 업!')} Lv {res.levelUp} · {(LEVEL_TITLES[res.levelUp - 1] ? loc(LEVEL_TITLES[res.levelUp - 1], lang) : '')}</p>}
      <dl className="stat-grid">
        {stats.map(([k, v]) => (
          <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>
      {res.newBadges.length > 0 && (
        <ul className="badge-row">
          {res.newBadges.map((b) => (
            <li key={b.id} className="badge is-new"><span aria-hidden="true">{b.icon}</span> {loc(b.title, lang)}</li>
          ))}
        </ul>
      )}
      {extra}
      <p className="row">
        <button className="btn ghost" onClick={onRetry}>{L('Play again', '다시 하기')}</button>
        <a className="btn primary" href={backHref}>{L('Back to games', '게임 목록')}</a>
      </p>
    </section>
  );
}
