// ---------------------------------------------------------------------------
// IRONS OF THE TELLURIC COMPASS — Dipolar Magnetism & Mass-Collision Leaf
// ---------------------------------------------------------------------------
// Pure-leaf geometry, constants, and types for Track A Pillar #4 ('telluric'):
//   - Two opposing Telluric Poles (`boreal_pole` [+] & `austral_pole` [−]):
//     · Like poles REPEL via `World.pushActor`, hurling enemies into walls and
//       heavy blockers through `engine/mass.ts` (`resolveImpactHit` + collision procs).
//     · Opposite poles ATTRACT via `World.pushActor`, slamming enemies into
//       each other (or into an active Terrella) to detonate a Bipolar Clash.
//     · Stamping the opposite pole onto an already-polarized target triggers an
//       immediate Flux Collapse burst (full solo-boss & alternating-cast payoff).
//   - Lodestar Terrellas (`kind: 'terrella'`): magnetized iron sphere constructs
//     that anchor a standing Boreal or Austral field well, pulse inductive arcs,
//     curve/accelerate friendly projectiles, and bowl through packs when Unmoored.
//   - Ferric Annulus (`kind: 'halo'`): swirling orbital iron-filings ring that
//     fires rail-accelerated shrapnel splinters whenever nearby poles clash/collapse.
// ---------------------------------------------------------------------------

export type TelluricPole = 'boreal_pole' | 'austral_pole';

export function isTelluricPole(statusId: string): statusId is TelluricPole {
  return statusId === 'boreal_pole' || statusId === 'austral_pole';
}

export function oppositeTelluricPole(pole: TelluricPole): TelluricPole {
  return pole === 'boreal_pole' ? 'austral_pole' : 'boreal_pole';
}

export interface TelluricSpec {
  /** 'terrella' = deployable magnetized iron sphere construct;
   *  'halo' = carried orbital ferric-shrapnel ring around the caster;
   *  'lance' = magnetically curving & rail-boosted flight;
   *  'maul' = dipolar slam that repels like-pole foes and drags opposite-pole foes. */
  kind: 'terrella' | 'halo' | 'lance' | 'maul';
  /** Default pole stamped or radiated by this working ('alternate' flips per cast/hit). */
  pole: TelluricPole | 'alternate';
  /** Terrella field interaction & projectile-acceleration radius. */
  fieldRadius?: number;
  /** Terrella periodic inductive pulse interval (seconds). */
  pulseInterval?: number;
  /** Terrella periodic inductive pulse damage scale (of skill hit damage). */
  pulseScale?: number;
  /** Ferric Halo duration (seconds, scaled by effectDuration). */
  haloDuration?: number;
  /** Ferric Halo close-range shred tick interval (seconds). */
  haloInterval?: number;
  /** Ferric Halo close-range shred radius. */
  haloRadius?: number;
  /** Ferric Halo close-range shred & clash-splinter damage scale. */
  haloScale?: number;
  /** Optional override for Telluric projectile magnetic turn rate (rad/s). */
  lorentzTurnRate?: number;
  /** Extra impulse multiplier on magnetic shoves authored by this skill. */
  impulseScale?: number;
}

export interface TelluricCommandEffect {
  type: 'telluricCommand';
  /** 'invert' = flips Boreal <-> Austral poles in target area, detonating Declination
   *             Shockwaves and hurling targets along reversed field lines;
   *  'converge' = violently collapses all pole-stamped foes in reach onto focal point;
   *  'expel' = rail-launches all pole-stamped foes outward from caster into walls. */
  mode: 'invert' | 'converge' | 'expel';
  /** Reach / gather span around the focal point or caster (scaled by telluricRange). */
  range: number;
  /** Shockwave damage scale per affected target / focal detonation. */
  damageScale: number;
  /** Detonation burst radius around focal point or inverted targets. */
  burstRadius: number;
  /** Base magnetic push impulse imparted to affected targets (scaled by telluricForce). */
  impulse?: number;
}

export const TELLURIC_CFG = {
  /** Cadence of pairwise magnetic attraction/repulsion ticks in World.update (seconds). */
  fieldTick: 0.22,
  /** Base center-to-center span within which polarized actors attract/repel each other. */
  pairSpan: 250,
  /** Base pushActor strength per tick for pairwise enemy-enemy attraction/repulsion. */
  pairImpulse: 62,
  /** Base pushActor strength per tick exerted by an active Terrella sphere. */
  terrellaImpulse: 78,
  /** Extra contact slack beyond (rA + rB) within which opposite poles detonate a Bipolar Clash. */
  clashSlack: 22,
  /** Per-actor cooldown between Bipolar Clash detonations so overlapping pairs don't machine-gun. */
  clashIcdSec: 0.55,
  /** AoE radius of a Bipolar Clash shockwave when Boreal & Austral bodies slam together. */
  clashRadius: 60,
  /** Base skill-damage multiplier of a Bipolar Clash shockwave. */
  clashScale: 0.88,
  /** Bonus Clash multiplier per extra pole stack across the colliding pair. */
  clashPerExtraStack: 0.18,
  /** AoE radius of an Opposite-Pole Flux Collapse when flipping an existing pole on hit. */
  collapseRadius: 56,
  /** Base skill-damage multiplier of an Opposite-Pole Flux Collapse. */
  collapseScale: 0.72,
  /** Bonus Flux Collapse multiplier per stack of the collapsed pole beyond the first. */
  collapsePerExtraStack: 0.24,
  /** Projectile turn rate (rad/s) toward opposite-pole targets within curveSpan. */
  lorentzTurnRate: 4.8,
  /** Detection radius for Telluric projectile magnetic homing. */
  lorentzSpan: 240,
  /** Speed & damage multiplier granted once when a projectile whips through a Terrella field. */
  terrellaRailSpeedMult: 1.32,
  terrellaRailDmgMult: 1.18,
  /** Bonus Declination command damage per extra polarized target caught in the reversal. */
  declinationBonusPerExtra: 0.22,
} as const;

export function terrellaCapacity(baseMax: number, bonusPoles: number, bonusConstructs: number): number {
  return Math.max(1, Math.round(baseMax + Math.max(0, bonusPoles) + Math.max(0, bonusConstructs)));
}

export function telluricFieldSpan(baseSpan: number, rangeStat: number): number {
  return Math.max(60, baseSpan * Math.max(0.25, rangeStat));
}
