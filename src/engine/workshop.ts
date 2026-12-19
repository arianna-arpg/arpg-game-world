import type { ItemCategory, ItemRarity } from './items';

/** Durable identity survives replacing the slot button or affix row. */
export type WorkshopCue = {
  uid: number;
  rarity: ItemRarity;
  tilt: number;
} & (
  | { kind: 'fit'; category: ItemCategory; slot: string; swap: boolean }
  | { kind: 'smith' | 'oracle'; affix: string; index: number; tier: number }
);

/** A failed change belongs to its item and, when known, its exact target.
 * Runtime only. The original action checks still decide whether it succeeds. */
export type WorkshopBlock = { uid: number } & (
  | { kind: 'level'; required: number; slot?: string }
  | { kind: 'cell'; x: number; y: number; w: number; h: number }
  | { kind: 'pack' | 'lock' | 'quest' }
  | { kind: 'sockets'; cap: number }
  | { kind: 'budget'; cap: number; from?: 'smith' | 'chisel' }
  | { kind: 'spoken' | 'sealed' | 'exalted' | 'crafted' | 'runes'; index: number }
  | { kind: 'funds'; cost: import('../data/essences').EssenceCost; index?: number; affix?: string }
);
