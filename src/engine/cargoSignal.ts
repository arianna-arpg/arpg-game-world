import { ITEM_BASES } from '../data/itembases';
import { bagBoard } from './inventory';
import { freeCellCount } from './gemitems';
import { itemGridSize } from './itemgen';
import { ITEM_RARITIES, type ItemInstance } from './items';
import { memoryKindOf } from './memories';

export type CargoAction = 'take' | 'merge' | 'choose' | 'blocked' | 'partial' | 'sweep'
  | 'discard' | 'dismiss' | 'protect' | 'lock' | 'return' | 'host';

/** Snapshot the item before a choice group disappears. No inventory references
 * or animation clocks travel with the save. */
export function cargoPiece(item: ItemInstance) {
  const memory = memoryKindOf(item);
  return {
    units: item.mem?.length, uid: item.uid, ...itemGridSize(item),
    kind: memory ?? (item.writ ? 'writ' : item.gem ? 'gem' : ITEM_BASES[item.baseId]?.category ?? 'parcel'),
    trim: ITEM_RARITIES[item.rarity]?.color ?? '#dfb171',
    unique: item.rarity === 'unique',
  };
}
export type CargoPiece = ReturnType<typeof cargoPiece>;
export interface CargoCue {
  action: CargoAction;
  piece: CargoPiece;
  received: number;
  blocked: number;
  remaining?: number;
  lane?: 'break' | 'sell';
  obstruction?: ReturnType<typeof cargoObstruction>;
  batch?: boolean;
  refused?: CargoPiece;
  destination?: number;
  destinations?: number[];
  /** Lead items in transfer order, capped to fit the pack animation. */
  delivered?: CargoPiece[];
}

export function cargoGuard(item: ItemInstance, action: 'lock' | 'return' | 'host' | 'protect',
  lane: 'sell' | 'break'): CargoCue {
  return { action, lane, piece: cargoPiece(item), received: 0, blocked: 0 };
}

// Record only a refused fit, once at press time. Pick the closest legal
// footprint to a fit, breaking ties in the same row order as auto-placement.
export function cargoObstruction(items: readonly ItemInstance[], item: ItemInstance, x?: number, y?: number) {
  const { w, h } = itemGridSize(item);
  const { w: cols, h: rows } = bagBoard();
  const aimed = x !== undefined && y !== undefined;
  if (!aimed && freeCellCount(items) < w * h) return;
  const used = new Uint8Array(cols * rows);
  for (const piece of items) {
    if (piece.x === undefined || piece.y === undefined) continue;
    const size = itemGridSize(piece);
    for (let j = 0; j < size.h; j++) for (let i = 0; i < size.w; i++) {
      used[(piece.y + j) * cols + piece.x + i] = 1;
    }
  }
  let left = x ?? 0, top = y ?? 0, fewest = Infinity;
  if (!aimed) {
    for (let v = 0; v <= rows - h; v++) for (let u = 0; u <= cols - w; u++) {
      let count = 0;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) count += used[(v+j)*cols+u+i];
      if (count < fewest) { left = u; top = v; fewest = count; }
    }
  }
  return { used, cols, rows, left, top };
}
