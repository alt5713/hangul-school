import { dayKey, levelInfo, nextStreak, xpFor } from './level';
import { loadGame, resultCpm, saveGame, type Result } from './storage';

export interface Award {
  gained: number;
  before: ReturnType<typeof levelInfo>;
  after: ReturnType<typeof levelInfo>;
  leveledUp: boolean;
  newBest: boolean;
  streak: number;
}

/** Apply one finished typing round to the device-local game state. */
export function awardResult(r: Result, today = dayKey(new Date())): Award {
  const g = loadGame();
  const gained = xpFor(r.jamo ?? 0, r.accuracy, r.maxCombo ?? 0);
  const before = levelInfo(g.xp);
  const c = resultCpm(r);
  const newBest = r.accuracy >= 85 && c > (g.bestCpm ?? g.bestSpeed * 5);
  g.xp += gained;
  if (newBest) {
    g.bestCpm = c;
    g.bestSpeed = Math.max(g.bestSpeed, r.speed);
  }
  g.streak = nextStreak(g.streak, today);
  saveGame(g);
  const after = levelInfo(g.xp);
  return { gained, before, after, leveledUp: after.level > before.level, newBest, streak: g.streak.count };
}
