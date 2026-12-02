// ---------------------------------------------------------------------------
// BESPOKE ULTIMATE FABRICS — Pass 6 Capstone Engine Seams
//
// Four clean, data-driven engine fabrics shared identically by players and
// apex monsters (THE SAME DOOR), paired with Ultimate Inscription stat rows:
//
//   1. GLASS CAGE (GlassCageSpec / ActiveGlassCage)
//      Encases struck enemies in a crystalline shell (`glassbound`). Incoming
//      damage chips the cage first; breaking it BEFORE its clock expires
//      detonates a high-multiplier AoE Shatter Rupture (`maxHp × burstMult`).
//      If unbroken when its clock runs out, the glass melts harmlessly.
//
//   2. TEMPORAL ANCHOR (TemporalAnchorSpec / ActiveTemporalAnchor)
//      Stamps a Chronal Hourglass Anchor at cast that snapshots resources and
//      records up to `recordCasts` real offensive actions completed during
//      its window. On expiry, optionally snaps the caster back / rewinds lost
//      resources and spawns an afterimage sequence replaying every recorded
//      action at `replayScale`.
//
//   3. DOMAIN LAWS (DomainLawSpec on GroundDelivery.domain.law)
//      Rewrites local combat physics inside a lingering Crucible boundary:
//        - 'ricochet_cage'   : friendly projectiles rebound inward off the
//                              perimeter; fleeing enemies are shoved back in.
//        - 'shared_ledger'   : hit damage dealt to one enemy inside splashes
//                              `shareFrac` across other enemies in the ring.
//        - 'overdrive_floor' : casts inside accelerate non-Ultimate cooldowns
//                              and refund mana (or spend a blood-clock tithe).
//        - 'gravity_well'    : shoves/throws crossing the boundary slam into
//                              an invisible iron rim as real wall-impacts, and
//                              fleeing enemies are shoved back inward.
//
//   4. GESTALT ARRAY CONDUCTOR (GestaltConductorSpec / ActiveGestaltBeam)
//      Links active constructs, minions, and/or impale anchors into a
//      geometric firing network:
//        - 'lattice'  : closed polygon + star diagonals slicing every foe on
//                       any wire (intersecting wires stack up to 3× bonus).
//        - 'converge' : every node fires a synchronized focal lance into aim
//                       while pulling nearby foes toward the singularity.
//        - 'detonate' : every node emits an overlapping harmonic pulse,
//                       optionally mending allies inside.
// ---------------------------------------------------------------------------

import type { Vec2 } from '../core/math';
import { STAT_DEFS, type DamageType } from './stats';
import type { LitePourEffect, SkillInstance } from './skills';

// ---------------------------------------------------------------------------
// 1. GLASS CAGE (Crystalline Encasement & Shatter Rupture)
// ---------------------------------------------------------------------------

export interface GlassCageSpec {
  /** Base crystalline shell capacity (scales with caster's absorbPower & gPow). */
  amount: number;
  /** Seconds before an unbroken cage melts harmlessly (scales with effectDuration). */
  duration: number;
  /** AoE rupture damage as a multiple of `maxHp` when shattered early. */
  burstMult: number;
  /** Shatter blast radius (scales with caster's aoeRadius). */
  radius: number;
  /** Damage school of the shatter rupture. */
  damageType: DamageType;
  /** Optional owned lite-swarm pour released from the shattered amber/crystal. */
  shatterLitePour?: Omit<LitePourEffect, 'type'>;
  /** Optional allied mend (% of max life) pulsed within `radius` on shatter. */
  shatterHealPct?: number;
}

export interface ActiveGlassCage {
  hp: number;
  maxHp: number;
  remaining: number;
  duration: number;
  burstMult: number;
  radius: number;
  damageType: DamageType;
  applierId: number;
  inst?: SkillInstance;
  color: string;
  shatterLitePour?: Omit<LitePourEffect, 'type'>;
  shatterHealPct?: number;
}

// ---------------------------------------------------------------------------
// 2. TEMPORAL ANCHOR (Chronal Snapshot & Action-Echo Replay)
// ---------------------------------------------------------------------------

export interface TemporalAnchorSpec {
  /** Window duration in seconds (scales with effectDuration). */
  duration: number;
  /** Maximum real casts recorded onto the anchor during the window. */
  recordCasts: number;
  /** Damage multiplier applied to each replayed echo action (e.g. 0.7). */
  replayScale: number;
  /** Teleport the caster back to the anchor when the window closes. */
  snapBack?: boolean;
  /** Restore life, mana, and energy shield back up to their snapshotted floors. */
  rewindResources?: boolean;
  /** Optional payload skill fired at the anchor when the window closes. */
  departSkillId?: string;
}

export interface RecordedAnchorAction {
  inst: SkillInstance;
  aim: Vec2;
  facing: number;
}

export interface ActiveTemporalAnchor {
  casterId: number;
  hostInst: SkillInstance;
  pos: Vec2;
  tier: number;
  color: string;
  remaining: number;
  totalDuration: number;
  maxCasts: number;
  replayScale: number;
  snapBack: boolean;
  rewindResources: boolean;
  departSkillId?: string;
  snapLife: number;
  snapMana: number;
  snapEs: number;
  recorded: RecordedAnchorAction[];
  /** Optional wire-replicated cast count for remote co-op rendering. */
  recordedCount?: number;
}

export interface ActiveTemporalReplay {
  casterId: number;
  hostInst: SkillInstance;
  pos: Vec2;
  tier: number;
  color: string;
  replayScale: number;
  timer: number;
  queue: RecordedAnchorAction[];
}

// ---------------------------------------------------------------------------
// 3. DOMAIN LAWS (Crucible Boundary & Rule Rewrites)
// ---------------------------------------------------------------------------

export type DomainLawKind =
  | 'ricochet_cage'
  | 'shared_ledger'
  | 'overdrive_floor'
  | 'gravity_well';

export interface DomainLawSpec {
  kind: DomainLawKind;
  /** 'ricochet_cage': max perimeter rebounds per friendly projectile (default 2). */
  bounces?: number;
  /** 'ricochet_cage': damage multiplier per perimeter rebound (default 1.15). */
  bounceMult?: number;
  /** 'ricochet_cage' | 'gravity_well': keeps enemies fenced inside the ring. */
  containEnemies?: boolean;
  /** 'gravity_well': extra multiplier on rim wall-impact damage (default 1.35). */
  wallImpactMult?: number;
  /** 'shared_ledger': fraction of post-mitigation hit damage splashed to peers. */
  shareFrac?: number;
  /** 'shared_ledger': max peer enemies struck per shared splash (default 6). */
  maxTargets?: number;
  /** 'overdrive_floor': multiplier on stamped non-Ultimate cooldowns (<1 = faster). */
  cooldownMult?: number;
  /** 'overdrive_floor': fraction of mana cost refunded on casts inside (0..1). */
  manaRefundFrac?: number;
  /** 'overdrive_floor': optional % of max life paid per accelerated cast inside. */
  lifeCostPct?: number;
  /** 'overdrive_floor': extend overdrive benefits to allied casters inside too. */
  allies?: boolean;
}

// ---------------------------------------------------------------------------
// 4. GESTALT ARRAY CONDUCTOR (Construct / Minion / Impale Geometries)
// ---------------------------------------------------------------------------

export type GestaltNodeSource = 'constructs' | 'minions' | 'impales';
export type GestaltConductMode = 'lattice' | 'converge' | 'detonate';

export interface GestaltConductorSpec {
  sources: GestaltNodeSource[];
  mode: GestaltConductMode;
  /** Base damage multiplier of the skill's damage roll per wire/pulse. */
  damageScale: number;
  /** Beam half-width ('lattice'/'converge', default 22) or pulse radius ('detonate', default 135). */
  width?: number;
  /** Optional pull radius drawing enemies into `aim` ('converge'). */
  pullRadius?: number;
  /** Optional allied mend (% max life) along wires / inside pulses. */
  healAlliesPct?: number;
}

export interface ActiveGestaltBeam {
  a: Vec2;
  b: Vec2;
  width: number;
  color: string;
  tier: number;
  life: number;
  maxLife: number;
  mode: GestaltConductMode;
  skillId?: string;
}

// ---------------------------------------------------------------------------
// CENTRAL DIALS & ULTIMATE INSCRIPTION STATS
// ---------------------------------------------------------------------------

export const BESPOKE_ULT_CFG = {
  /** Replay cadence (seconds) between recorded Chronal Anchor actions. */
  replayInterval: 0.18,
  /** Search radius around caster/aim when gathering Gestalt Array nodes. */
  gestaltGatherRadius: 620,
  /** Maximum Gestalt nodes linked in one array (keeps star-diagonals crisp). */
  gestaltMaxNodes: 8,
  /** Bonus damage per extra intersecting lattice wire on the same victim (cap 2 extra). */
  latticeCrossBonus: 0.18,
  /** Diminishing return exponent across converging Gestalt lances on one victim. */
  convergeExtraMult: 0.35,
  /** Visual lifetime of Gestalt beam lines (seconds). */
  gestaltBeamLife: 0.52,
  /** Overture of Ruin Inscription shockwave radius. */
  overtureRadius: 255,
  /** Curtain Call Inscription finale delay & radius. */
  curtainCallDelay: 2.4,
  curtainCallRadius: 215,
  curtainCallRewindSec: 2,
  /** Sovereign Presence Inscription sanctuary radius & duration. */
  sanctuaryRadius: 240,
  sanctuaryDuration: 6,
  /** Chorus of Two Horizons Inscription Mirage Twin replay delay. */
  echoReplayDelay: 1.8,
} as const;

/** Point-to-segment squared distance in 2D world space. */
export function pointSegDistSq(p: Vec2, a: Vec2, b: Vec2): number {
  const vx = b.x - a.x, vy = b.y - a.y;
  const wx = p.x - a.x, wy = p.y - a.y;
  const lenSq = vx * vx + vy * vy;
  if (lenSq <= 1e-6) return wx * wx + wy * wy;
  const t = Math.max(0, Math.min(1, (wx * vx + wy * vy) / lenSq));
  const dx = p.x - (a.x + t * vx);
  const dy = p.y - (a.y + t * vy);
  return dx * dx + dy * dy;
}

// Register Ultimate-Scoped Inscription stats into STAT_DEFS:
STAT_DEFS.ultOverture = {
  label: 'Ultimate Overture Pulse', base: 0, min: 0,
  desc: 'Unleashes an opening shockwave when your Ultimate commits, inflicting Exposed and Sundered on nearby enemies before the primary blow lands.',
};
STAT_DEFS.ultCurtainCall = {
  label: 'Ultimate Curtain-Call Scale', base: 0, min: 0,
  desc: 'Detonates a delayed resonant Curtain-Call nova after casting an Ultimate for this fraction of its damage while shaving non-Ultimate cooldowns.',
};
STAT_DEFS.ultSanctuary = {
  label: 'Ultimate Sanctuary Ward', base: 0, min: 0,
  desc: 'Wraps you and nearby allies in an absorb barrier and Sovereign Mantle damage reduction when casting an Ultimate.',
};
STAT_DEFS.ultGaugeOverflow = {
  label: 'Ultimate Gauge Overflow Ceiling', base: 0, min: 0,
  desc: 'Allows Gauge-priced Ultimates to over-bank past 100% readiness by this additional multiple, scaling release power.',
};
STAT_DEFS.ultEchoReplay = {
  label: 'Ultimate Mirage-Twin Replay Scale', base: 0, min: 0,
  desc: 'Conjures a Chronal Mirage Twin that replays your Ultimate from its origin after a brief beat at this damage multiplier.',
};
