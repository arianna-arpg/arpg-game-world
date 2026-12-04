// ---------------------------------------------------------------------------
// REINS OF THE CAPARISON — Player Cavalry & Howdah-Golem Mastery (engine/caparisons.ts)
//
// Exposes and deepens Hollow Wake's sovereign two-body saddle fabric
// (engine/mounts.ts: Actor.mountId / Actor.riderIds, seatPos, mountSeatRider,
// mountUnlink, mountUnhorse) for player builds:
//   - Bridled War-Steeds & Howdah-Colossi ('steed'): summoned sovereign war
//     bodies whose saddles accept their summoner (and optional outrider crew
//     or co-op riders!). While seated, player WASD/stick reins steer the steed
//     directly, saddleCastMobility keeps the steed striding during casts,
//     bardingIntercept diverts a share of incoming rider life wounds onto the
//     steed's hull, galloping tramples foes in path ('hoof_trampled'), and
//     the steed autonomously lashes/vents on its own combat clock.
//   - Cavalry Tilt Charges ('charge'): mounted lance charges that drive the
//     steed down a trample corridor without dismounting (or vault straight
//     into a nearby steed's saddle mid-lunge when cast afoot!).
//   - Saddle Broadsides & Outrider Barrages ('sweep' / 'volley'): stirrup
//     cleaves that command synchronized steed hoof/tread slams and mobile
//     horse-archery / carbine volleys scaling with gallop momentum.
//   - Cantle Vault Acrobatics ('vault'): instant dismount backflips (sending
//     the steed crashing forward in a Stampede Slam) or whistle-remount vaults
//     that leap straight back into the saddle from across the arena.
// ---------------------------------------------------------------------------

export const CAPARISON_CFG = {
  /** Maximum total fraction of rider life wounds intercepted by steed barding. */
  maxBardingIntercept: 0.80,
  /** Minimum steed speed (units/s) to trample enemies on gallop contact. */
  trampleMinSpeed: 75,
  /** Per-enemy cooldown (seconds) between passive gallop trample hits. */
  trampleIcdSec: 0.55,
  /** Maximum range to whistle-vault onto a living Caparison steed on re-press or Vault. */
  remountRange: 440,
  /** Ward granted per 1.0 stirrupPoise when dismounting or being unhorsed. */
  bailoutWardBase: 48,
  /** Bonus hit damage scale per 100 moveSpeed on gallop-momentum skills. */
  momentumPer100Speed: 0.12,
} as const;

export type CaparisonKind = 'steed' | 'charge' | 'sweep' | 'volley';

export interface CaparisonSpec {
  kind: CaparisonKind;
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
  /** 'vault': dynamic dismount-stampede / whistle-remount / solo springboard vault!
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
