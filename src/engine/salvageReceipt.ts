import type { EssenceId } from '../data/essences';
import type { CraftLore } from './crafting';
import type { ItemRarity } from './items';
import type { MemoryKind } from './memories';

type SalvageAction =
  | { type: 'study' }
  | { type: 'spark'; art: string }
  | { type: 'pouch'; memory: MemoryKind }
  | { type: 'sweep'; cat: 'item' | 'skill' | 'support'; rarity?: ItemRarity | 'legendary' };

export type SalvageReceipt = SalvageAction & {
  lane: 'break' | 'sell';
  count: number;
  paid: Partial<Record<EssenceId, number>>;
  ranks: { family: string; rank: number }[];
  tilt: number;
};

/** The accepted action supplies real yield and the post-study ledger. A
 * sweep can raise several ranks of the same family, so display its last rank
 * once. No new persistent state or extra random draws for the animation. */
export function salvageReceipt(
  action: SalvageAction, lane: SalvageReceipt['lane'], count: number, paid: SalvageReceipt['paid'],
  lore: CraftLore, advanced: readonly string[], jitter: () => number,
): SalvageReceipt {
  const families = [...new Set(advanced)];
  const ranks = families.map(family => ({family, rank: lore[family].rank}));
  // Replace exactly the old jitter draws, including the sweep summary.
  const draws = action.type === 'study' ? advanced.length : 1 + ranks.length;
  let tilt = 0;
  for (let i = 0; i < draws; i++) tilt += jitter();
  return { ...action, lane, count, paid, ranks, tilt: tilt / Math.max(1, draws) };
}
