import { ITEM_BASES } from '../data/itembases';
import { epitaphFor } from '../data/vestiges';
import type { ItemInstance } from './items';

export type InlayReceipt = ReturnType<typeof inlayReceipt>;

/** Transient UI evidence of a successful mutation. The same matcher that grants
 * stats decides which crest opens or breaks, including when a chisel adds an
 * empty socket to a complete word. No new save or network state. */
export function inlayReceipt(item: ItemInstance, index: number, before: readonly (string | null)[], jitter: () => number) {
  const base = ITEM_BASES[item.baseId];
  const shape = item.sockets!.slice();
  const match = (s: readonly (string | null)[]) => base ? epitaphFor(item.rarity, base.category, s)?.id ?? null : null;
  const old = match(before), word = match(shape);
  const previous = before[index] ?? null, next = shape[index];
  // Keep exactly the old floating text jitter draws in the simulation stream,
  // even for a same-stone overwrite that doesn't re-awaken the word.
  let tilt = jitter();
  if (previous) tilt += jitter();
  if (next && word) tilt += jitter();
  return {
    uid: item.uid, index, previous, next, shape, tilt,
    ended: old === word ? null : old, began: old === word ? null : word,
  };
}
