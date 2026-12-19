import type { TracePath } from './trace';

/** An ended stroke owns its outline until it cools. Do not retain the
 * entire sample stream, player, inventory or gear roll. */
export interface ForgeResult {
  kind: 'mint' | 'cancel' | 'break';
  at: number;
  path: TracePath;
  frontier: number;
  accuracy: number;
  baseId: string;
}

export type ForgeBlock =
  | { kind: 'rest' | 'hot'; remaining: number; total: number }
  | { kind: 'danger'; bearing: number };

export const handRanks = [
  { threshold:.92, name:'a masterwork hand' },
  { threshold:.75, name:'a fine hand' },
  { threshold:.5, name:'a steady-enough hand' },
  { threshold:0, name:'a shaking hand' },
] as const;
export const handRank = (score:number) => handRanks.findIndex(rank=>score>=rank.threshold);
