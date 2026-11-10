import { useState } from 'react';
import { GOALS, currentStreak, loadGame, localDay, setGoal } from '../lib/game';
import { useLang } from '../lib/i18n';

/** Game daily goal and goal streak (the level itself is LevelCard). `editable` lets the learner change the daily goal. */
export function GameStatus({ editable = false }: { editable?: boolean }) {
  const { lang } = useLang();
  const L = (en: string, ko: string) => (lang === 'ko' ? ko : en);
  const [, setTick] = useState(0);
  const s = loadGame();
  const today = localDay();
  const todayXp = s.day === today ? s.dayXp : 0;
  const goalPct = Math.min(100, Math.round((todayXp / s.goal) * 100));
  const streak = currentStreak(s, today);

  return (
    <section className="card status" aria-label={L('Game goal', '게임 목표')}>
      <div className="status-top">
        <div>
          <p className="kicker">{L('GAMES', '게임')}</p>
          <h2 className="status-name">{L("Today's goal", '오늘 목표')}</h2>
        </div>
        <p className="streak" title={L('Weekends never break your streak.', '주말은 쉬어도 연속 기록이 끊기지 않아요.')}>
          🔥 <b>{streak}</b> {L('day streak', '일 연속')}
        </p>
      </div>
      <p className="small" style={{ margin: '6px 0 4px' }}>
        <b>{todayXp}</b>/{s.goal} {L('game XP today', '게임 XP (오늘)')} {goalPct >= 100 && <span className="ok-text">✓</span>}
        <span className="muted"> · {L('total', '누적')} {s.xp} XP</span>
      </p>
      <div className="meter goal" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={goalPct} aria-label={L("Today's goal", '오늘 목표')}><div style={{ width: `${goalPct}%` }} /></div>
      {editable && (
        <div className="row" style={{ marginTop: 10 }} role="group" aria-label={L('Daily goal', '일일 목표')}>
          {GOALS.map((g, i) => (
            <button
              key={g}
              type="button"
              className="chip"
              aria-pressed={s.goal === g}
              onClick={() => { setGoal(g); setTick((x) => x + 1); }}
            >
              {[L('Light', '가볍게'), L('Regular', '보통'), L('Serious', '진지하게')][i]} · {g} XP
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
