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
  /** Added 2026-11-20 by the class server; missing on members who have not practised since. */
  lastCpm?: number;
  lastAccuracy?: number;
  bestCpm?: number;
  lastMode?: string;
  stageId?: string;
  stageNo?: number;
  fingerKeys?: Record<string, number>;
  fingerMiss?: Record<string, number>;
}

/** Best keystrokes/min; members from before 2026-11-20 only have the WPM-style bestSpeed (x5). */
export const memberBestCpm = (m: Member) => m.bestCpm ?? Math.round(m.bestSpeed * 50) / 10;

/** The finger a member misses most (at least 20 keys on it), as [finger id, miss %], or null. */
export function weakestFinger(m: Member): [string, number] | null {
  let best: [string, number] | null = null;
  for (const [f, n] of Object.entries(m.fingerKeys ?? {})) {
    if (f === 'TH' || n < 20) continue;
    const pct = Math.round(((m.fingerMiss?.[f] ?? 0) / n) * 1000) / 10;
    if (!best || pct > best[1]) best = [f, pct];
  }
  return best;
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
  mode === 'weekly' ? (m.weekKey === wk ? m.weeklyXp : 0) : mode === 'xp' ? m.xp : mode === 'speed' ? memberBestCpm(m) : m.avgAccuracy;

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

const csvCell = (v: string | number) => {
  const s = String(v);
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s; // free-text nickname: neutralise spreadsheet formulas
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export const ROSTER_HEAD = ['nickname', 'level', 'xp', 'weekly_xp', 'best_speed_wpm', 'best_cpm', 'avg_accuracy', 'rounds', 'last_active', 'hidden', 'stage_no', 'stage_id', 'last_cpm', 'last_accuracy'];

/** Teacher roster as CSV. Nickname and learning stats only: no email, no uid. best_cpm falls back to WPM x 5 on old rows. */
export function rosterToCsv(members: (Member & { lastActiveMs?: number })[], wk: string) {
  const rows = members
    .slice()
    .sort((a, b) => a.nickname.localeCompare(b.nickname))
    .map((m) =>
      [m.nickname, m.level, m.xp, m.weekKey === wk ? m.weeklyXp : 0, m.bestSpeed, memberBestCpm(m), m.avgAccuracy, m.rounds, m.lastActiveMs ? new Date(m.lastActiveMs).toISOString() : '', m.hidden ? 'yes' : 'no', m.stageNo ?? '', m.stageId ?? '', m.lastCpm ?? '', m.lastAccuracy ?? '']
        .map(csvCell)
        .join(',')
    );
  return [ROSTER_HEAD.join(','), ...rows].join('\n');
}

/** Class average over the members a viewer may see (hidden students are left out unless the teacher asks for everyone). */
export function classAverage(members: Member[], opts: { includeHidden: boolean }) {
  const list = members.filter((m) => opts.includeHidden || !m.hidden);
  const avg = (f: (m: Member) => number) => (list.length ? Math.round((list.reduce((s, m) => s + f(m), 0) / list.length) * 10) / 10 : 0);
  return { n: list.length, bestSpeed: avg((m) => m.bestSpeed), bestCpm: avg(memberBestCpm), avgAccuracy: avg((m) => m.avgAccuracy), xp: avg((m) => m.xp) };
}
