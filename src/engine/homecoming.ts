/** Short-lived presentation receipts. The bag, bar and counter remain
 * authoritative. Nothing here grants, equips or reserves a copy. */
export interface Rekindled {
  skill: string;
  tilt: number;
}

export interface ArtGraft extends Rekindled {
  at: number;
  dest: 'bar' | 'spare' | 'requirements' | 'full' | 'spill';
}

export interface StockTurn {
  key: 'brandt' | 'chandler';
  keeper: number;
  at: number;
  held: number;
  free: number;
  tilt: number;
}
