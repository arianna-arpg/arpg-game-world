import type { VendorEntry } from './world';

/** The buyer owns the visual. Retain only the identity of the accepted ware,
 * never the mutable stock index, the shop inventory or a save reference. */
export interface CounterSale {
  vendor: string;
  action: 'sale' | 'order' | 'fulfill';
  kind: VendorEntry['kind'];
  id: string;
  tilt: number;
}

export function counterSale(vendor: string, entry: VendorEntry, fulfilled: boolean, jitter: () => number): CounterSale {
  const id = entry.kind === 'item' ? entry.item.baseId :
    entry.kind === 'skill' ? entry.inst.def.id : entry.gem.def.id;
  // One draw per former floater, including the extra one on fulfilment.
  // A visual change must never reroll the next drop.
  const tilt = jitter() + (fulfilled ? jitter() : 0);
  return { vendor, action: fulfilled ? 'fulfill' : 'sale', kind: entry.kind, id, tilt };
}
