// ---------------------------------------------------------------------------
// SCALES OF THE SYZYGY — Horological Duality & Eclipse Equilibrium (engine/syzygy.ts)
//
// Governs the opposing two-pole celestial pendulum meter (`Actor.syzygyNeedle`
// in [-100, +100], resting at the Meridian `0`) where Solar Perihelion (`+`)
// and Lunar Aphelion (`−`) workings drive the escapement toward opposite poles:
//   1. Counterweight Rebound: Casting a Solar (`+`) art while the needle sits
//      in Lunar (`< 0`) territory — or a Lunar (`−`) art from Solar (`> 0`)
//      territory — multiplies the cast proportionally to opposing counterweight
//      depth (`|prevNeedle| / 100`), amplified by `counterweightBonus`.
//   2. Equinox Transit (`0`-Crossing): Driving the needle across the Meridian
//      (`prevNeedle * nextNeedle < 0`, or snapping onto `0` from `|prev| >= 15`)
//      unleashes an Equinox Transit shockwave (`equinoxBurst` × `syzygyGain`),
//      stamps enemies with `penumbra_marked`, and restores Mana + Ward.
//   3. Syzygy Totality (`±100`): Driving the needle all the way to `+100`
//      (Solar Corona) or `−100` (Umbral Totality) detonates a Corona/Umbra
//      Eruption, grants the `syzygy_totality` overdrive buff (attack/cast speed
//      + dual-aspect manifestation on Equinox arts), and resets the needle to
//      `totalityResetNeedle` (`0` by default) so oscillation never stalls.
//   4. Modular Escapement Bridges (`escapementBridge`):
//      - `1` (Horologe Escapement): non-Syzygy elemental/physical strikes drive
//        and rebound the Syzygy Pendulum (`fire`/`lightning`/`physical` -> +Solar,
//        `cold`/`chaos` -> −Lunar, mixed opposing elements -> adaptive Equinox).
//      - `2` (Bimetallic Escapement): any striking attack or spell alternates
//        +Solar and −Lunar on consecutive casts, crossing `0` every second cast.
// ---------------------------------------------------------------------------

export const SYZYGY_CFG = {
  /** Maximum Solar (+100) or Lunar (-100) needle excursion before Totality triggers. */
  maxNeedle: 100,
  /** Seconds without driving the pendulum before gentle Meridian settling begins. */
  decayDelaySec: 6.0,
  /** Needle decay rate (units/sec) back toward 0 while out of cadence. */
  decayPerSec: 14,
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
export type SyzygyKind = 'ray' | 'crescent' | 'vespers' | 'orrery' | 'blade';

export interface SyzygySpec {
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

export interface SyzygyStepResult {
  prevNeedle: number;
  rawNext: number;
  nextNeedle: number;
  delta: number;
  pole: SyzygyPole;
  /** Multiplier >= 1 from opposing Counterweight depth (`1` when pushing same-side or from 0). */
  reboundMult: number;
  /** True when the cast crossed the Meridian (`0`) or snapped onto `0` from opposing excursion >= 15. */
  crossedZero: boolean;
  /** Non-null when `rawNext` reached or exceeded ±100, triggering Corona/Umbra Totality! */
  reachedTotality: SyzygyPole | null;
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

/** Compute the Counterweight Rebound multiplier (>= 1.0) when pushing opposite the live needle. */
export function counterweightMultiplier(
  prevNeedle: number,
  pole: SyzygyPole,
  counterweightBonusStat = 0,
  reboundScale = 1,
): number {
  const dir = pole === 'solar' ? 1 : -1;
  if (prevNeedle * dir >= 0) return 1;
  const depth = Math.min(1, Math.abs(prevNeedle) / SYZYGY_CFG.maxNeedle);
  const maxBonus = Math.max(0, SYZYGY_CFG.reboundMaxBonus * reboundScale + counterweightBonusStat);
  return 1 + depth * maxBonus;
}

/** Pure pendulum step: advances `prevNeedle` by `pole * swing * swingStat`, detecting
 *  Meridian `0`-crossings and `±100` Totality thresholds cleanly. */
export function stepSyzygyNeedle(
  prevNeedle: number,
  pole: SyzygyPole,
  baseSwing: number,
  swingStat = 1,
  counterweightBonusStat = 0,
  reboundScale = 1,
  totalityReset: number = SYZYGY_CFG.totalityResetNeedle,
): SyzygyStepResult {
  const dir = pole === 'solar' ? 1 : -1;
  const clampedSwingStat = Math.max(0.25, swingStat);
  const delta = dir * Math.max(0, baseSwing) * clampedSwingStat;
  const reboundMult = counterweightMultiplier(prevNeedle, pole, counterweightBonusStat, reboundScale);
  const rawNext = prevNeedle + delta;
  const crossedZero =
    (prevNeedle > 0 && rawNext < 0)
    || (prevNeedle < 0 && rawNext > 0)
    || (Math.abs(prevNeedle) >= 15 && prevNeedle * dir < 0 && Math.abs(rawNext) < 0.001);

  let reachedTotality: SyzygyPole | null = null;
  let nextNeedle = Math.max(-SYZYGY_CFG.maxNeedle, Math.min(SYZYGY_CFG.maxNeedle, rawNext));
  if (rawNext >= SYZYGY_CFG.maxNeedle) {
    reachedTotality = 'solar';
    nextNeedle = Math.max(-SYZYGY_CFG.maxNeedle, Math.min(SYZYGY_CFG.maxNeedle, totalityReset));
  } else if (rawNext <= -SYZYGY_CFG.maxNeedle) {
    reachedTotality = 'lunar';
    nextNeedle = Math.max(-SYZYGY_CFG.maxNeedle, Math.min(SYZYGY_CFG.maxNeedle, -totalityReset));
  }

  return {
    prevNeedle,
    rawNext,
    nextNeedle,
    delta,
    pole,
    reboundMult,
    crossedZero,
    reachedTotality,
  };
}

/** Resolve maximum active Armillary Escapement constructs. */
export function armillaryCapacity(baseMax: number, bonusConstructs: number): number {
  return Math.max(1, Math.round(baseMax + Math.max(0, bonusConstructs)));
}
