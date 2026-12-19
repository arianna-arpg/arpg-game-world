// The town's physical signal and the villager's accepted or refused offering share
// event timing with the driver. Inventory and stack state remain on the native ledger.
export const BOROUGH_PHASES = ['muster', 'assault', 'held', 'lost'] as const;
export type BoroughPhase = typeof BOROUGH_PHASES[number];
export const BOROUGH_INFUSIONS = ['coarse', 'glimmering', 'brilliant', 'pristine'] as const;
export type BoroughInfusion = typeof BOROUGH_INFUSIONS[number];
export type BoroughPersonal = BoroughInfusion | 'gift' | 'locked' | 'packFull' | 'sated' | 'short' | 'road';
const personal: BoroughPersonal[] = [...BOROUGH_INFUSIONS, 'gift', 'locked', 'packFull', 'sated', 'short', 'road'];
export type BoroughMotion = BoroughPhase | BoroughPersonal;
export type BoroughArt = { kind: 'borough'; motion: BoroughMotion };
export const boroughKey = (motion: BoroughMotion) => `borough_${motion}` as const;
export const BOROUGH_MOMENTS = Object.fromEntries([...BOROUGH_PHASES, ...personal].map(motion =>
  [boroughKey(motion), { kind: 'borough', motion }])) as Record<ReturnType<typeof boroughKey>, BoroughArt>;
export interface BoroughCue {
  actor?: number;
  recipient?: number;
  dx?: number;
  dy?: number;
  item?: string;
  count?: number;
  capacity?: number;
  fixture?: boolean;
  site?: string;
  fromMuster?: boolean;
}
export const boroughSeconds: Record<BoroughMotion, number> = {
  muster: 1.72, assault: 1.68, held: 1.85, lost: 1.92, road: 1.7,
  gift: 1.45, coarse: 1.48, glimmering: 1.48, brilliant: 1.48, pristine: 1.53,
  locked: 1.22, packFull: 1.32, sated: 1.3, short: 1.25,
};
