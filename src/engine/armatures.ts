// ---------------------------------------------------------------------------
// STRINGS OF THE BONE ARMATURE — Articulated Proxy-Casting Figures (Pure Leaf)
//
// Armatures (Iron Guignols, Porcelain Manikins, and Voltaic Caryatids) are
// wire-strung stage figures suspended from a crux-bar on taut Catenary Wires.
// Unlike autonomous totems or AI minions, an Armature is a steered second
// origin: pressing its art again glides the existing figure across the floor
// through enemies, its taut Catenary Wire shears foes crossing between caster
// and figure, and the owner's direct offensive casts either relay from the
// Armature (`relayGain * armatureGain`) or originate directly out of it
// (`armatureOrigin` — Ventriloquist's Rig).
// ---------------------------------------------------------------------------

export type ArmatureKind = 'guignol' | 'manikin' | 'caryatid';

export interface ArmatureSpec {
  kind: ArmatureKind;
  /** Redirect one owned cast. Other apparatuses retain their authored relay behavior. */
  puppet?: true;
  /** Base damage multiplier applied when the owner's direct offensive skills relay from this Armature. */
  relayGain: number;
  /** Base minimum seconds between relayed projections per Armature (default ARMATURE_CFG.relayInterval). */
  relayInterval?: number;
  /** Radius of the arrival / drop-slam burst when deployed or repositioned (default ARMATURE_CFG.arrivalRadius). */
  arrivalRadius?: number;
  /** Damage scale of the arrival / drop-slam burst (default 1.0). */
  arrivalScale?: number;
  /** Half-width of the transit corridor carved when gliding to a new position (default ARMATURE_CFG.sweepRadius). */
  sweepRadius?: number;
  /** Damage scale dealt to enemies carved during a glide-reposition (default ARMATURE_CFG.sweepScale). */
  sweepScale?: number;
  /** Damage scale dealt along the taut Catenary Wire between owner and Armature (default ARMATURE_CFG.catenaryScale). */
  catenaryScale?: number;
  /** Seconds between Catenary Wire-Shear beats (default ARMATURE_CFG.catenaryInterval). */
  catenaryInterval?: number;
  /** Half-width of the Catenary Wire hit band (default ARMATURE_CFG.catenaryWidth). */
  catenaryWidth?: number;
  /** Tether visual profile id in SKILL_TETHERS (default derived from kind). */
  tetherVisual?: string;
  /** Optional ambient stage-presence pulse radius around the standing Armature. */
  pulseRadius?: number;
  /** Optional ambient stage-presence pulse damage scale. */
  pulseScale?: number;
  /** Optional seconds between ambient stage-presence pulses. */
  pulseInterval?: number;
  /** Base maximum tether leash span before the Armature snaps back to orbit its owner (default ARMATURE_CFG.leashRange). */
  leashRange?: number;
}

export const ARMATURE_CFG = {
  /** Default minimum throttle (seconds) between relayed skill projections on a single Armature. */
  relayInterval: 0.36,
  /** Floor on relay throttle after speed scaling. */
  minRelayInterval: 0.14,
  /** Default arrival / drop-slam radius around the Armature. */
  arrivalRadius: 58,
  /** Default transit corridor half-width when gliding across the floor. */
  sweepRadius: 24,
  /** Default transit sweep damage scale. */
  sweepScale: 0.85,
  /** Default Catenary Wire-Shear damage scale per beat. */
  catenaryScale: 0.34,
  /** Default Catenary Wire-Shear beat interval (seconds). */
  catenaryInterval: 0.65,
  /** Default Catenary Wire hit-corridor half-width. */
  catenaryWidth: 11,
  /** Default maximum tether span before automatic shoulder snap-back. */
  leashRange: 520,
  /** Shoulder orbit radius when an Armature snaps back inside leash span. */
  snapShoulderRadius: 48,
  /** Base glide duration (seconds) for an Armature sweep across the stage. */
  glideDuration: 0.16,
  /** Bonus cross-wire scissor multiplier per additional converging Armature beyond the first. */
  scissorBonusPerExtra: 0.35,
} as const;

/** Default tether visual voice for each Armature family. */
export function armatureTetherVoice(spec: ArmatureSpec): string {
  if (spec.tetherVisual) return spec.tetherVisual;
  switch (spec.kind) {
    case 'guignol': return 'catenary_iron';
    case 'manikin': return 'catenary_silk';
    case 'caryatid': return 'catenary_galvanic';
  }
}

/** Effective Armature cap for a given skill's base `maxActive` plus character/skill modifiers. */
export function armatureCapacity(baseMax: number, bonusArmatures: number, bonusConstructs = 0): number {
  return Math.max(1, Math.round(baseMax) + Math.max(0, Math.round(bonusArmatures)) + Math.max(0, Math.round(bonusConstructs)));
}

/** Effective leash span before an Armature snaps back to its owner's shoulder. */
export function armatureLeashSpan(spec: ArmatureSpec, rangeMult: number): number {
  return Math.max(140, (spec.leashRange ?? ARMATURE_CFG.leashRange) * Math.max(0.25, rangeMult));
}
