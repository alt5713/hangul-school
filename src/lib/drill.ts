/** Key-position drill progress (hs.drill.v1) and the instructor's "open every stage" switch (hs.settings.v1). */
import { STAGES, passes, type Stage } from '../data/stages';
import { reportStorage } from './health';
import { isTrialActive } from './trial';

export interface StageRec {
  bestCpm: number;
  bestAcc: number;
  passed: boolean;
  date: string;
}
export type DrillProgress = Record<string, StageRec>;
export interface Settings {
  unlockAll: boolean;
}

const K = 'hs.drill.v1';
const KS = 'hs.settings.v1';

function read<T>(key: string, fb: T): T {
  try {
    const r = localStorage.getItem(key);
    return r ? (JSON.parse(r) as T) : fb;
  } catch {
    return fb;
  }
}
function write(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
    reportStorage(true);
  } catch {
    reportStorage(false);
  }
}

export const loadDrill = (): DrillProgress => {
  const p = read<DrillProgress>(K, {});
  return p && typeof p === 'object' && !Array.isArray(p) ? p : {};
};
export const clearDrill = () => write(K, {});
export const loadSettings = (): Settings => ({ unlockAll: read<Partial<Settings>>(KS, {})?.unlockAll === true });
export const saveSettings = (s: Settings) => write(KS, s);

/** Keep the best speed and accuracy per stage; a stage once passed stays passed. Returns whether this round passed. */
export function markStage(stage: Stage, cpm: number, acc: number) {
  const p = loadDrill();
  const prev = p[stage.id];
  const passed = passes(stage, cpm, acc);
  p[stage.id] = {
    bestCpm: Math.max(prev?.bestCpm ?? 0, cpm),
    bestAcc: Math.max(prev?.bestAcc ?? 0, acc),
    passed: passed || !!prev?.passed,
    date: new Date().toISOString(),
  };
  write(K, p);
  return { progress: p, passed };
}

export function isStageOpen(p: DrillProgress, s: Stage, settings: Settings = loadSettings()) {
  if (settings.unlockAll || isTrialActive()) return true;
  const i = STAGES.findIndex((x) => x.id === s.id);
  return i <= 0 || !!p[STAGES[i - 1].id]?.passed;
}

/** First stage not passed yet (null when all are done). */
export const currentStage = (p: DrillProgress) => STAGES.find((s) => !p[s.id]?.passed) ?? null;
export const passedCount = (p: DrillProgress) => STAGES.filter((s) => p[s.id]?.passed).length;
export const nextStage = (s: Stage) => STAGES[STAGES.findIndex((x) => x.id === s.id) + 1] ?? null;
