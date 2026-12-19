// ---------------------------------------------------------------------------
// Reins of the Caparison. Distances are world units, and turning rates are radians per second.
export const COURSER_REINS = { pace: 1, turn: 3.6, accelerate: 2.25, brake: 2.9, idlePace: 0 };
export const HOWDAH_REINS = { pace: 0.72, turn: 1.45, accelerate: 1.2, brake: 1.5, idlePace: 0.65 };

/** A bonded species can override individual reins on revival. Unspecified handling follows the Courser. */
export type ReinsProfile = typeof COURSER_REINS;
export const SADDLE_INK = {
  woundShare: .1, platedCapacity: .8, revivalRide: 4.5, rowelWindow: 3,
  boltChance: .25,
  boltDamage: (level: number, charLvl = 1) => 6 + 0.9 * Math.max(1, charLvl) + 2 * Math.max(0, level - 1),
  caltropDamage: (level: number, charLvl = 1) => 3.5 + 0.55 * Math.max(1, charLvl) + 1.5 * Math.max(0, level - 1),
} as const;

export const CAPARISON_CFG = {
  /** Maximum total fraction of rider life wounds intercepted by steed barding. */
  maxBardingIntercept: 0.80,
  /** Minimum steed speed (units/s) to trample enemies on gallop contact. */
  trampleMinSpeed: 75,
  /** Per-enemy cooldown (seconds) between passive gallop trample hits. */
  trampleIcdSec: 0.55,
  /** Ward granted per 1.0 stirrupPoise when dismounting or being unhorsed. */
  bailoutWardBase: 48,
  /** Bonus hit damage scale per 100 moveSpeed on gallop-momentum skills. */
  momentumPer100Speed: 0.12,
} as const;

export type CaparisonKind = 'steed' | 'lance' | 'charge' | 'sweep' | 'volley' | 'hook' | 'spur' | 'sabre';

export interface CaparisonSpec {
  kind: CaparisonKind;
  /** Mana per second while waiting to counter a missed melee attack. */
  counterUpkeep?: number;
  /** 'steed': base fraction of rider life hits redirected onto the steed's life pool (0..0.80). */
  bardingShare?: number;
  /** 'steed': passive gallop trample footprint radius around the steed's chest. */
  trampleRadius?: number;
  /** 'steed': skill damage multiplier for passive gallop trample impacts. */
  trampleScale?: number;
  /** 'steed': autonomous steed jaw/hoof/furnace-vent pulse interval while alive. */
  jawInterval?: number;
  /** 'steed': autonomous steed jaw/hoof/furnace-vent damage multiplier. */
  jawScale?: number;
  /** 'steed': autonomous steed jaw/hoof/furnace-vent reach/radius. */
  jawRadius?: number;
  /** 'steed': 'bite' strikes single nearest foe + bleed/trample; 'furnace' vents AoE fire/slag nova! */
  jawMode?: 'bite' | 'furnace';
  /** 'steed': bonus moveSpeed multiplier granted to the steed while its owner sits the saddle. */
  saddleStrideBonus?: number;
  /** 'steed': extra dorsal turret seats (+ optional autonomous outrider monsterId). */
  extraSeats?: number;
  /** 'steed': autonomous outrider crew monsterId minted into free extra seat(s). */
  outriderId?: string;
  /** 'charge' | 'sweep' | 'volley': knockback/trample impulse multiplier. */
  impulseScale?: number;
  /** 'sweep': triggers synchronized hoof/tread quake around active Caparison steed! */
  steedSyncRadius?: number;
  steedSyncScale?: number;
}

export interface CaparisonCommandEffect {
  type: 'caparisonCommand';
  /** 'vault': backward leap and optional forward stampede.
   *  'spur': spurs steed into frenzied gallop + synchronized trample nova! */
  mode: 'vault' | 'spur';
  range: number;
  damageScale: number;
  burstRadius: number;
  impulse?: number;
}

/** Clamp total barding damage interception between 0 and CAPARISON_CFG.maxBardingIntercept. */
export function resolveBardingShare(baseShare: number, bonusShare: number): number {
  return Math.max(0, Math.min(CAPARISON_CFG.maxBardingIntercept, baseShare + bonusShare));
}

/** Compute gallop momentum multiplier from live carrier speed (1.0 at rest, scales smoothly). */
export function gallopMomentumMult(carrierSpeed: number): number {
  if (carrierSpeed <= 0) return 1;
  return 1 + Math.min(0.60, (carrierSpeed / 100) * CAPARISON_CFG.momentumPer100Speed);
}
