// Solar and Lunar corona share a signed dial. CelestialArts owns its live clock and spend rules.
// The command and synchronized beam parameters below also serve the two celestial ultimates.
export const SYZYGY_CFG = {
  /** Seconds a Heliacal Sun hangs after its outbound flight, before duration investment. */
  sunHang: 4,
  /** Maximum Solar (+100) or Lunar (-100) needle excursion before Totality triggers. */
  maxNeedle: 100,
  /** Base Counterweight Rebound damage bonus at full opposing excursion (|prev| = 100). */
  reboundMaxBonus: 0.45,
  /** Base skill-damage scale of an Equinox Transit shockwave on crossing 0. */
  transitBaseScale: 0.68,
  /** Base radius of an Equinox Transit shockwave. */
  transitBaseRadius: 84,
  /** Mana restored to the caster on each Equinox Transit. */
  transitManaRestore: 6,
  /** Ward granted to the caster on each Equinox Transit (scaled by equinoxBurst). */
  transitWardBase: 18,
  /** Base duration (seconds) of the `syzygy_totality` overdrive buff at ±100. */
  totalityDuration: 4.5,
  /** Base radius of a Corona (+100) or Umbra (-100) Totality eruption. */
  totalityBurstRadius: 104,
  /** Base skill-damage scale of a Corona/Umbra Totality eruption. */
  totalityBurstScale: 0.95,
  /** Base attack & cast speed bonus granted during `syzygy_totality`. */
  totalitySpeedBonus: 0.18,
  /** Needle value after triggering ±100 Totality so the pendulum immediately swings anew. */
  totalityResetNeedle: 0,
  /** Base swing magnitude granted to non-Syzygy skills bridged via `escapementBridge`. */
  bridgeSwing: 34,
  /** Default active Armillary Escapement construct cap before `constructMaxCount`. */
  armillaryCapBase: 2,
  /** Minimum |prevNeedle| required for `culminate` snap to ignite instant Totality. */
  culminateTotalityThreshold: 72,
} as const;

export type SyzygyPole = 'solar' | 'lunar';
export type SyzygyAspect = 'solar' | 'lunar' | 'equinox' | 'alternate';
export type SyzygyKind = 'ray' | 'crescent' | 'vespers' | 'orrery' | 'blade' | 'stars';

export interface SyzygySpec {
  wellRadius?: number;
  feed?: number;
  extraBodies?: number;
  starCapacity?: number;
  starBucketScale?: number;
  kind: SyzygyKind;
  /** How this art drives the Syzygy needle:
   *  - 'solar': pushes +swing toward +100 (Solar Perihelion)
   *  - 'lunar': pushes -swing toward -100 (Lunar Aphelion)
   *  - 'equinox': opposes current needle to rebound toward/across 0 (and fires twin-aspect during Totality!)
   *  - 'alternate': alternates +Solar and -Lunar on consecutive casts of this art */
  aspect: SyzygyAspect;
  /** Base needle excursion per cast (scaled by `syzygySwing`). */
  swing: number;
  /** Optional multiplier on Counterweight Rebound bonus (default 1). */
  reboundScale?: number;
  /** Optional multiplier on Equinox Transit burst when this cast crosses 0 (default 1). */
  transitScale?: number;
  /** Optional needle resting target after triggering ±100 Totality (default 0). */
  totalityReset?: number;
  /** 'vespers' / 'equinox': secondary echo damage multiplier when twin-aspect fires during Totality (default 0.65). */
  dualEchoScale?: number;
  /** 'orrery': autonomous pendulum pulse interval in seconds. */
  orreryInterval?: number;
  /** 'orrery': autonomous pendulum pulse damage multiplier. */
  orreryScale?: number;
  /** 'orrery': autonomous pendulum pulse & Meridian beam radius/reach. */
  orreryRadius?: number;
  /** 'orrery': gentle needle feed imparted to owner per autonomous tick (default 8). */
  orreryFeed?: number;
  /** 'orrery': synchronized Meridian beam damage multiplier when owner crosses 0 or enters Totality. */
  syncBeamScale?: number;
  /** 'orrery': override base active Armillary cap. */
  maxOrreries?: number;
}

export interface SyzygyCommandEffect {
  type: 'syzygyCommand';
  /** 'culminate': snaps `needle -> -needle` across 0, scaling blast with |needle| + firing Equinox Transit!
   *  'eclipse': collapses `penumbra_marked` stacks in range + surges into Totality!
   *  'oscillate': drives active Armillary Orreries into rapid twin Solar/Lunar resonance! */
  mode: 'culminate' | 'eclipse' | 'oscillate';
  range: number;
  damageScale: number;
  burstRadius: number;
  /** Minimum effective |needle| floor so casting at rest (0) still deals crisp baseline damage. */
  minEquivalentNeedle?: number;
}

/** Resolve which pole (+1 = 'solar', -1 = 'lunar') a cast pushes toward. */
export function resolveSyzygyPole(
  aspect: SyzygyAspect,
  currentNeedle: number,
  flipState: boolean,
): SyzygyPole {
  if (aspect === 'solar') return 'solar';
  if (aspect === 'lunar') return 'lunar';
  if (aspect === 'equinox') {
    if (currentNeedle > 0) return 'lunar';
    if (currentNeedle < 0) return 'solar';
    return flipState ? 'lunar' : 'solar';
  }
  return flipState ? 'lunar' : 'solar';
}

/** Resolve maximum active Armillary Escapement constructs. */
export function armillaryCapacity(baseMax: number, bonusConstructs: number): number {
  return Math.max(1, Math.round(baseMax + Math.max(0, bonusConstructs)));
}
