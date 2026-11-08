/** Class leaderboard helpers (pure). */
export interface Member {
  uid: string;
  nickname: string;
  xp: number;
  level: number;
  bestSpeed: number;
  avgAccuracy: number;
  rounds: number;
  weeklyXp: number;
  weekKey: string;
  hidden: boolean;
}
export type RankMode = 'weekly' | 'xp' | 'speed' | 'accuracy';

/** Same ISO week key as functions/src/logic.ts (UTC). */
export function weekKey(d: Date) {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear();
  return `${y}-W${String(Math.ceil(((t.getTime() - Date.UTC(y, 0, 1)) / 86400000 + 1) / 7)).padStart(2, '0')}`;
}

const score = (m: Member, mode: RankMode, wk: string) =>
  mode === 'weekly' ? (m.weekKey === wk ? m.weeklyXp : 0) : mode === 'xp' ? m.xp : mode === 'speed' ? m.bestSpeed : m.avgAccuracy;

/**
 * Sorted rows with rank (ties share a rank). Hidden members are left out for students; the teacher sees everyone,
 * and `selfUid` always sees their own row even when hidden.
 */
export function rank(members: Member[], mode: RankMode, opts: { wk: string; viewerIsTeacher: boolean; selfUid?: string }) {
  const rows = members
    .filter((m) => opts.viewerIsTeacher || !m.hidden || m.uid === opts.selfUid)
    .map((m) => ({ m, value: score(m, mode, opts.wk) }))
    .sort((a, b) => b.value - a.value || a.m.nickname.localeCompare(b.m.nickname));
  let last = NaN;
  let pos = 0;
  return rows.map((r, i) => {
    if (r.value !== last) { pos = i + 1; last = r.value; }
    return { ...r, rank: pos };
  });
}

/** Members with no round in 7+ days, for the teacher view. `lastActiveMs` is optional on old docs. */
export function inactive(members: (Member & { lastActiveMs?: number })[], nowMs: number, days = 7) {
  return members.filter((m) => !m.lastActiveMs || nowMs - m.lastActiveMs > days * 86400000);
}
