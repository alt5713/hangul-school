/** Which keys and words the games use. Key Sprint follows the key-position rows; Word Balloons follows the word lists. */
import { GROUPS, STAGES, type GroupId } from './stages';
import { TEXT_SETS, type Level } from './texts';
import type { Item } from './types';
import { keyForJamo } from '../lib/jamo';

const groupIndex = (g: GroupId) => GROUPS.findIndex((x) => x.id === g);

/** Single-key jamo of every stage up to and including the row `g`. */
export function sprintPool(g: GroupId): string[] {
  const upto = groupIndex(g);
  const keys = STAGES.filter((s) => groupIndex(s.group) <= upto).flatMap((s) => [...s.keys, ...s.review]);
  return [...new Set(keys)].filter((j) => keyForJamo(j));
}

/** Keys new in row `g` (they come up more often). */
export const freshKeys = (g: GroupId) => new Set(STAGES.filter((s) => s.group === g).flatMap((s) => s.keys));

export const LEVELS: Level[] = ['open', 'final', 'double'];

/** Words of the word lists up to and including `level`. */
export function balloonPool(level: Level): Item[] {
  const upto = LEVELS.indexOf(level);
  return TEXT_SETS.filter((t) => t.kind === 'words' && LEVELS.indexOf(t.level) <= upto).flatMap((t) => t.items);
}
