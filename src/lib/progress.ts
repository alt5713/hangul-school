import { reportStorage } from './health';
import { isTrialActive } from './trial';
import { UNITS, stepsOf, type StepId, type Unit } from '../data/curriculum';

export interface StepRec {
  score: number;
  pass: boolean;
  date: string;
}
export type Progress = Record<string, Partial<Record<StepId, StepRec>>>;
export interface Settings {
  unlockAll: boolean;
}

const K = 'hs.progress.v1';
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
    /* storage unavailable */
  }
}

export const loadProgress = () => {
  const p = read<Progress>(K, {});
  return p && typeof p === 'object' && !Array.isArray(p) ? p : {};
};
export const loadSettings = () => read<Settings>(KS, { unlockAll: false });
export const saveSettings = (s: Settings) => write(KS, s);
export const clearProgress = () => write(K, {});

/** Keep the best score per step; a step once passed stays passed. */
export function markStep(unitId: string, step: StepId, score: number, pass: boolean) {
  const p = loadProgress();
  const u = (p[unitId] ??= {});
  const prev = u[step];
  u[step] = {
    score: Math.max(prev?.score ?? 0, score),
    pass: pass || !!prev?.pass,
    date: new Date().toISOString(),
  };
  write(K, p);
  return p;
}

export const isUnitComplete = (p: Progress, u: Unit) => !!p[u.id]?.test?.pass;

export function isUnlocked(p: Progress, u: Unit, s: Settings = loadSettings()) {
  if (s.unlockAll || isTrialActive()) return true;
  const i = UNITS.findIndex((x) => x.id === u.id);
  return i <= 0 || isUnitComplete(p, UNITS[i - 1]);
}

export function stepsDone(p: Progress, u: Unit) {
  return stepsOf(u).filter((s) => p[u.id]?.[s]?.pass).length;
}

export function nextStep(p: Progress, u: Unit): StepId {
  return stepsOf(u).find((s) => !p[u.id]?.[s]?.pass) ?? 'test';
}

/** Where "Continue" should take the learner. */
export function resumeTarget(p: Progress, s: Settings = loadSettings()) {
  const unit = UNITS.find((u) => !isUnitComplete(p, u) && isUnlocked(p, u, s)) ?? UNITS[UNITS.length - 1];
  return { unit, step: nextStep(p, unit) };
}
