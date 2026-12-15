// ---------------------------------------------------------------------------
// ANTI-FRUSTRATION MOVEMENT, WALL-PIN COUNTER-STANCE, OPEN-GROUND PREY ESCAPE
// & ELEMENTAL HARMONIC CADENCE — `src/engine/aiCadence.ts`.
//
// Replaces frustrating infinite backpedal/corner-wedging and random mid-orbit
// freezes with honest, readable, zero-caption (`DRAWN == TESTED`) combat physics:
//   1. Universal Wall-Pin Detection -> Cornered Counter-Stance (`source: 'cornered'`):
//      Armed combatants whose retreat/withdraw/rout achieves <35% of expected
//      step over 0.22s cancel the retreat and fight back fiercely for 1.7–2.2s,
//      followed by a 0.8–1.05s Burnout catch window.
//   2. 8-Ray Open-Ground Prey Steering (`chooseOpenEscapeAngle`):
//      Skittish & juking wildlife curve around walls and out of 90° corners
//      instead of grinding into masonry, with a brief glance-back pause between
//      skittish bolts so melee players/companions can catch prey on open ground.
//   3. Smooth Angular Orbit Banking (`slewOrbitSign`) & Cast-Coupled Elemental
//      Harmonic Cycle (`stepHarmonicCadence`, `HARMONIC_TELLS`):
//      Non-breathing elemental circlers/kiters never emit biological `WIND_PUFF`
//      or stop on random mid-orbit timers; instead they glide with smooth banked
//      turns, swell and smoothly decelerate over 0.38s to discharge a spell, and
//      anchor in a 1.15–1.45s dimmed post-cast ebb.
// ---------------------------------------------------------------------------

import type { Vec2 } from '../core/math';
import { defBreathes, MONSTERS, type MonsterDef } from '../data/monsters';
import { SKILLS } from '../data/skills';
import type { Actor } from './actor';
import { aiMotorRange, type AIRngWorld } from './aiRng';
import type { BrainTuning } from './brain';
import {
  registerExtraDefTells, registerHarmonicRetreatTells, type TellSpec,
} from './tells';

export const CADENCE_CFG = {
  /** Fraction of expected step below which a retreating body counts as wall/corner-pinned. */
  pinStepFrac: 0.35,
  /** Seconds of blocked retreat that trigger Cornered Counter-Stance (or prey corner-hook). */
  pinTriggerSec: 0.22,
  /** Decay rate (per sec) of pin accumulator once feet move freely again. */
  pinDecayRate: 2.2,
  /** Armed Cornered Counter-Stance duration (secs, rolled). */
  corneredSec: [1.7, 2.2] as [number, number],
  /** Guaranteed Burnout breather after a Cornered Counter-Stance flurry finishes. */
  corneredBurnoutSec: [0.8, 1.05] as [number, number],
  /** Angled tactical flank-step duration for `hitAndRun` skirmishers (replaces 1.6s straight backpedal). */
  skirmishWithdrawSec: [0.5, 0.78] as [number, number],
  /** Lateral flank offset (radians) applied during a `hitAndRun` tactical step. */
  skirmishAngleRad: 0.62,
  /** Mandatory committed fight hold before `hitAndRun` / `backstab` can withdraw again. */
  skirmishCommitSec: [1.5, 2.1] as [number, number],
  backstabCommitSec: [1.2, 1.6] as [number, number],
  /** Glance-back hesitation pause after a `skittish` bolt finishes (open-ground catch window). */
  skittishGlanceSec: [0.55, 0.85] as [number, number],
  /** Smooth angular banking slew rate (per second) for `orbit` and `slideCast` turns. */
  orbitSlewRate: 2.8,
  /** Elemental cast-coupled Harmonic Coalesce & Dimmed Ebb timings. */
  harmonic: {
    glideSec: [1.55, 2.05] as [number, number],
    coalesceSec: 0.38,
    ebbSec: [1.15, 1.45] as [number, number],
  },
  /** Max duration of an exitless `flee` disposition (seamless MASS_ZONE / sealed arenas). */
  exitlessFleeMaxSec: 5.5,
} as const;

/** Factions whose non-breathing ranged/orbital manifestations move on a cast-coupled Harmonic Cycle. */
export const HARMONIC_FACTIONS = new Set<string>([
  'elemental', 'emberkin', 'smoulder', 'rimebound', 'sirocco',
  'galekin', 'geyserkin', 'starfall', 'vesperkin', 'zephyrid',
]);

const HARMONIC_STYLES = new Set<string>([
  'orbit', 'slideCast', 'holdRange', 'crossfire',
]);

const RETREAT_CAPABLE_STYLES = new Set<string>([
  'hitAndRun', 'backstab', 'holdRange', 'retreat', 'hoverAllies',
]);

const RETREAT_CAPABLE_TYPES = new Set<string>([
  'skirmish', 'assassin', 'artillery', 'caster', 'strafer', 'commander',
]);

/** Visual tells for elemental Cast-Coupled Harmonic Coalesce & Dimmed Ebb (`DRAWN == TESTED`). */
export const HARMONIC_TELLS: TellSpec[] = [
  { source: 'harmonic', curve: 'smooth', portrait: 0, channel: { kind: 'glow', max: 0.42 } },
  { source: 'harmonic', curve: 'smooth', portrait: 0, channel: { kind: 'scale', amp: 0.08 } },
  { source: 'harmonic_ebb', steps: 4, portrait: 0, channel: { kind: 'scale', amp: -0.06 } },
  { source: 'harmonic_ebb', steps: 4, portrait: 0, channel: { kind: 'alpha', min: 0.82 } },
];

/** Visual tells for armed Cornered Counter-Stance (`DRAWN == TESTED`: aggressive forward crouch + resolve glint). */
export const CORNERED_TELLS: TellSpec[] = [
  { source: 'cornered', steps: 1, portrait: 0, channel: { kind: 'lean', amp: 0.72 } },
  { source: 'cornered', steps: 1, portrait: 0, channel: { kind: 'tint', color: '#e8b86a', max: 0.24 } },
];

const NON_HARMONIC_TYPES = new Set<string>([
  'juggernaut', 'swarm', 'guardian', 'bomber', 'protector', 'flee',
]);

const NON_HARMONIC_STYLES = new Set<string>([
  'direct', 'charge', 'skitter', 'hold', 'turtle', 'weave', 'interpose', 'retreat', 'juke',
]);

/** Structural check on a `MonsterDef`: is this a non-breathing elemental/astral kiter or circler? */
export function isHarmonicDef(def: Partial<MonsterDef> | undefined): boolean {
  if (!def || defBreathes(def as MonsterDef)) return false;
  if (def.boss || def.tags?.includes('boss') || def.tags?.includes('construct')) return false;
  if (def.brain?.script || def.brain?.tempo === null || def.brain?.tempo?.kite !== undefined) return false;
  if ((def.skills ?? []).some(id => !!SKILLS[id]?.ultimate)) return false;
  const bType = def.brain?.type;
  const style = def.brain?.move?.style;
  if ((bType && NON_HARMONIC_TYPES.has(bType)) || (style && NON_HARMONIC_STYLES.has(style))) return false;
  const inFaction = !!def.faction && HARMONIC_FACTIONS.has(def.faction);
  const isTrueElemental = def.faction === 'elemental' || !!def.tags?.includes('elemental');
  if (!inFaction && !isTrueElemental) return false;
  if (!isTrueElemental) {
    const hasRangedKit = (def.skills ?? []).some(
      id => ((SKILLS[id]?.ai?.keepDistance ?? 0) > 0) || ((SKILLS[id]?.ai?.range ?? 0) > 115),
    );
    if (!hasRangedKit) return false;
  }
  if (style && HARMONIC_STYLES.has(style)) return true;
  if (bType === 'flanker' || bType === 'strafer' || bType === 'artillery' || bType === 'caster') return true;
  return (def.skills ?? []).some(id => (SKILLS[id]?.ai?.keepDistance ?? 0) > 0);
}

/** Can this def ever retreat/kite/withdraw/rout in combat and thus enter Cornered Counter-Stance? */
export function canDefEnterCorneredStance(def: Partial<MonsterDef> | undefined): boolean {
  if (!def || !def.skills?.length || def.retreatTells !== undefined) return false;
  if (def.tag === 'critter') return false;
  if (def.brain?.morale?.skittish || def.brain?.type === 'flee') return false;
  const bType = def.brain?.type;
  if (bType === 'juggernaut' || bType === 'bomber' || bType === 'swarm') return false;
  if (def.brain?.move?.style === 'skitter') return false;
  if (def.brainVariants?.some(v => v.brain.move?.style === 'skitter')) return false;
  if (bType && RETREAT_CAPABLE_TYPES.has(bType)) return true;
  const style = def.brain?.move?.style;
  if (style && RETREAT_CAPABLE_STYLES.has(style)) return true;
  if (def.brain?.morale?.breakAtLife !== undefined || def.brain?.morale?.breakOutnumbered !== undefined) return true;
  if (def.skills.some(id => (SKILLS[id]?.ai?.keepDistance ?? 0) > 0)) return true;
  // Standard armed fighters (`basic`, `flanker`, `pack`, `guardian`) can still be routed by
  // squad `onLeaderDeath: 'scatter'` or fear effects against a wall and enter Cornered Counter-Stance.
  return true;
}

// Register into `tells.ts` at module load so `tellSpecsOf(def, variant)` stays reference-equal everywhere.
registerHarmonicRetreatTells(def => isHarmonicDef(def as Partial<MonsterDef>) ? HARMONIC_TELLS : undefined);
registerExtraDefTells(def => canDefEnterCorneredStance(def as Partial<MonsterDef>) ? CORNERED_TELLS : undefined);

/** Runtime check: should this live enemy actor run Cast-Coupled Harmonic Cadence instead of random `aiReposition`? */
export function isHarmonicBody(actor: Actor, tuning: BrainTuning, style: string): boolean {
  if (actor.team !== 'enemy' || actor.breathes) return false;
  if (tuning.tempo === null || tuning.tempo?.reposition === false) return false;
  const def = actor.defId ? MONSTERS[actor.defId] : undefined;
  if (def?.boss || def?.tags?.includes('boss') || def?.tags?.includes('construct')) return false;
  if (def?.brain?.script || def?.brain?.tempo?.kite !== undefined) return false;
  if (actor.brain?.tempo?.kite !== undefined) return false;
  if (actor.skills.some(s => !!s?.def.ultimate)) return false;
  const bType = tuning.type ?? def?.brain?.type;
  if ((bType && NON_HARMONIC_TYPES.has(bType)) || NON_HARMONIC_STYLES.has(style)) return false;
  const inFaction = !!actor.faction && HARMONIC_FACTIONS.has(actor.faction);
  const isTrueElemental = actor.faction === 'elemental' || !!def?.tags?.includes('elemental');
  if (!inFaction && !isTrueElemental) return false;
  if (!isTrueElemental) {
    const hasRangedKit = actor.skills.some(
      s => ((s?.def.ai?.keepDistance ?? 0) > 0) || ((s?.def.ai?.range ?? 0) > 115),
    );
    if (!hasRangedKit) return false;
  }
  if (HARMONIC_STYLES.has(style)) return true;
  if (bType === 'flanker' || bType === 'strafer' || bType === 'artillery' || bType === 'caster') return true;
  return actor.skills.some(s => (s?.def.ai?.keepDistance ?? 0) > 0);
}

/** True when `actor` is an armed fighter (not a skittish critter or dedicated zone-flee runner). */
export function isArmedCombatant(actor: Actor, tuning?: BrainTuning): boolean {
  if (tuning?.morale?.skittish || tuning?.type === 'flee' || tuning?.move?.style === 'juke' || actor.aiFleeing) return false;
  if (actor.tag === 'critter') return false;
  for (let i = 0; i < actor.skills.length; i++) {
    if (actor.skills[i]?.def.ai) return true;
  }
  return false;
}

export interface CadenceWorld extends AIRngWorld {
  readonly time: number;
  clampPos(p: Vec2, radius: number): Vec2;
  fallHazardAt(actor: Actor, x: number, y: number): boolean;
  pathField(tier?: number): { isWalkable(x: number, y: number): boolean } | null | undefined;
}

/** Tick relative anti-backoff & cadence timers once per `updateAI` frame (zero idle `*Until` stamps). */
export function tickCadenceTimers(actor: Actor, world: CadenceWorld, dt: number): void {
  if (actor.aiWithdrawCooldown > 0) actor.aiWithdrawCooldown = Math.max(0, actor.aiWithdrawCooldown - dt);
  if (actor.aiSkittishCooldown > 0) actor.aiSkittishCooldown = Math.max(0, actor.aiSkittishCooldown - dt);
  if (actor.aiCorneredTimer > 0) {
    actor.aiCorneredTimer = Math.max(0, actor.aiCorneredTimer - dt);
    if (actor.aiCorneredTimer === 0) {
      actor.tellNextAt = 0;
      if (actor.aiCorneredBurnout) {
        actor.aiCorneredBurnout = false;
        const [lo, hi] = CADENCE_CFG.corneredBurnoutSec;
        actor.aiWindedUntil = Math.max(actor.aiWindedUntil, world.time + aiMotorRange(actor, world, lo, hi));
      }
    }
  }
}

/** Evaluate post-move retreat displacement; triggers Cornered Counter-Stance (on armed combatants)
 *  or rotates 8-ray escape steering (on unarmed/skittish prey) when wedged against walls/corners. */
export function noteRetreatDisplacement(
  actor: Actor,
  world: CadenceWorld,
  moved: number,
  expected: number,
  dt: number,
  tuning?: BrainTuning,
): 'ok' | 'cornered' | 'prey_pinned' {
  if (expected <= 1e-4 || dt <= 0) return 'ok';
  if (moved < expected * CADENCE_CFG.pinStepFrac) {
    actor.aiPinAcc += dt;
  } else {
    actor.aiPinAcc = Math.max(0, actor.aiPinAcc - dt * CADENCE_CFG.pinDecayRate);
    return 'ok';
  }
  if (actor.aiPinAcc < CADENCE_CFG.pinTriggerSec) return 'ok';
  actor.aiPinAcc = 0;

  if (isArmedCombatant(actor, tuning)) {
    const [lo, hi] = CADENCE_CFG.corneredSec;
    actor.aiCorneredTimer = aiMotorRange(actor, world, lo, hi);
    actor.aiCorneredBurnout = true;
    actor.aiKiteKeep = 0;
    if (actor.aiPhase === 'withdraw') actor.aiPhase = '';
    if (actor.aiMoraleUntil > world.time && !actor.isPanicked()) actor.aiMoraleUntil = 0;
    actor.tellNextAt = 0;
    return 'cornered';
  }

  // Unarmed / skittish prey wedged in a corner: rotate escape ray & force an immediate hook.
  actor.aiEscapeRayIdx = (actor.aiEscapeRayIdx + 2) & 7;
  actor.aiJukeAt = 0;
  actor.aiJukeFreezeUntil = 0;
  return 'prey_pinned';
}

/** Smoothly slew `actor.aiOrbitVel` toward `actor.aiSign` so orbital flips bank smoothly
 *  over ~0.7s instead of snapping velocity 180° in a single frame. */
export function slewOrbitSign(actor: Actor, dt: number): number {
  const target = actor.aiSign || 1;
  if (actor.aiOrbitVel === 0) {
    actor.aiOrbitVel = target;
    return target;
  }
  const step = CADENCE_CFG.orbitSlewRate * dt;
  if (Math.abs(target - actor.aiOrbitVel) <= step) {
    actor.aiOrbitVel = target;
  } else {
    actor.aiOrbitVel += Math.sign(target - actor.aiOrbitVel) * step;
  }
  return actor.aiOrbitVel;
}

/** Step an elemental's Cast-Coupled Harmonic Cycle.
 *  Returns `{ moveScale, holdCast }`:
 *   - `glide`: smooth banked movement (`moveScale = 1`, `holdCast = false`)
 *   - `coalesce`: smooth cosine deceleration (`1 -> 0`) + core glow rise before spell discharge
 *   - `ebb`: `1.15–1.45s` post-cast dimmed anchor (`moveScale = 0`, guaranteed player punish window) */
export function stepHarmonicCadence(
  actor: Actor,
  world: CadenceWorld,
  dt: number,
  hasReadyCast: boolean,
): { moveScale: number; holdCast: boolean } {
  const cfg = CADENCE_CFG.harmonic;
  if (actor.aiHarmonicTimer <= 0 && actor.aiHarmonicState === 'glide') {
    // Seed initial glide window on first engagement tick; if not yet initialized, roll now.
    if (actor.aiHarmonicTimer === 0) {
      actor.aiHarmonicTimer = aiMotorRange(actor, world, cfg.glideSec[0], cfg.glideSec[1]);
    }
  }

  if (actor.aiHarmonicState === 'ebb') {
    actor.aiHarmonicTimer -= dt;
    if (actor.aiHarmonicTimer <= 0) {
      actor.aiHarmonicState = 'glide';
      actor.aiHarmonicTimer = aiMotorRange(actor, world, cfg.glideSec[0], cfg.glideSec[1]);
      actor.tellNextAt = 0;
      return { moveScale: 0.35, holdCast: false };
    }
    return { moveScale: 0, holdCast: false };
  }

  if (actor.aiHarmonicState === 'coalesce') {
    actor.aiHarmonicTimer = Math.max(0, actor.aiHarmonicTimer - dt);
    const frac = actor.aiHarmonicTimer / cfg.coalesceSec; // 1 -> 0
    // Smooth cosine ease-out from full speed down to planted standstill
    const moveScale = 0.5 * (1 - Math.cos(Math.PI * frac));
    const holdCast = actor.aiHarmonicTimer > 0.08;
    if (actor.aiHarmonicTimer <= 0 && !actor.casting) {
      // Coalesce completed: if no cast started (e.g. out of range/mana), still grant the ebb beat
      actor.aiHarmonicState = 'ebb';
      actor.aiHarmonicTimer = aiMotorRange(actor, world, cfg.ebbSec[0], cfg.ebbSec[1]);
      actor.tellNextAt = 0;
      return { moveScale: 0, holdCast: false };
    }
    return { moveScale, holdCast };
  }

  // 'glide' phase: hold casts during the banked orbital glide so the elemental moves in
  // an uninterrupted, predictable arc before visibly coalescing and decelerating to fire.
  actor.aiHarmonicTimer = Math.max(0, actor.aiHarmonicTimer - dt);
  if (actor.aiHarmonicTimer <= 0 && (hasReadyCast || !!actor.casting)) {
    actor.aiHarmonicState = 'coalesce';
    actor.aiHarmonicTimer = cfg.coalesceSec;
    actor.tellNextAt = 0;
    return { moveScale: 0.85, holdCast: true };
  }
  return { moveScale: 1, holdCast: true };
}

/** Notify the harmonic cycle that a spell cast just fired: immediately queue the post-cast Dimmed Ebb
 *  once the cast finishes (or immediately for instant casts), coupling every stop to real spell output. */
export function noteHarmonicCast(actor: Actor, world: CadenceWorld): void {
  const cfg = CADENCE_CFG.harmonic;
  const castRem = actor.casting ? Math.max(0, actor.casting.total - actor.casting.elapsed) : 0;
  actor.aiHarmonicState = 'ebb';
  actor.aiHarmonicTimer = castRem + aiMotorRange(actor, world, cfg.ebbSec[0], cfg.ebbSec[1]);
  actor.tellNextAt = 0;
}

const probeScratch = { x: 0, y: 0 };

function rayClearance(actor: Actor, world: CadenceWorld, ang: number, distPx: number): number {
  const tx = actor.pos.x + Math.cos(ang) * distPx;
  const ty = actor.pos.y + Math.sin(ang) * distPx;
  if (actor.aiHazardMode !== 'lemming' && world.fallHazardAt(actor, tx, ty)) return 0;
  const pf = !actor.flying ? world.pathField(actor.tier) : null;
  if (pf && !pf.isWalkable(tx, ty)) return 0;
  probeScratch.x = tx;
  probeScratch.y = ty;
  const clamped = world.clampPos(probeScratch, actor.radius);
  const drift = Math.hypot(clamped.x - tx, clamped.y - ty);
  if (drift > 2.5) return 0;
  return 1;
}

/** 8-Ray Open-Ground Escape Steering: finds a walkable bearing away from `from` that curves
 *  cleanly around walls, arena bounds, and 90° corners instead of wedging into bricks, while
 *  gently biasing morale scatters not to bolt endlessly outside `aiTerritory` / `aiAnchor`. */
export function chooseOpenEscapeAngle(
  actor: Actor,
  world: CadenceWorld,
  from: Vec2,
  extraOffset = 0,
): number {
  const baseAng = Math.atan2(actor.pos.y - from.y, actor.pos.x - from.x) + extraOffset;
  const territoryR = actor.aiTerritory?.radius ?? 0;
  const anchor = actor.aiAnchor;
  const nearRim = territoryR > 0 && anchor
    && Math.hypot(actor.pos.x - anchor.x, actor.pos.y - anchor.y) > territoryR * 0.82;

  // Fast path on open ground: straight-away ray has full clearance at both 52px and 112px.
  if (!nearRim && rayClearance(actor, world, baseAng, 52) >= 0.98 && rayClearance(actor, world, baseAng, 112) >= 0.98) {
    actor.aiEscapeRayIdx = 0;
    return baseAng;
  }

  let bestIdx = 0;
  let bestScore = -Infinity;
  let bestAng = baseAng;

  for (let k = 0; k < 8; k++) {
    // Order: 0, +45°, -45°, +90°, -90°, +135°, -135°, 180°
    const offsetSteps = k === 0 ? 0 : (k % 2 === 1 ? Math.ceil(k / 2) : -Math.ceil(k / 2));
    const ang = baseAng + offsetSteps * (Math.PI / 4);
    const cNear = rayClearance(actor, world, ang, 52);
    if (cNear <= 0.05) continue;
    const cFar = rayClearance(actor, world, ang, 112);
    let score = cNear * 1.1 + cFar * 1.75 + Math.cos(offsetSteps * (Math.PI / 4)) * 0.75;
    if (k === actor.aiEscapeRayIdx && cFar > 0) score += 0.22; // hysteresis on open rays prevents jitter
    if (nearRim && anchor) {
      const toHome = Math.atan2(anchor.y - actor.pos.y, anchor.x - actor.pos.x);
      score += Math.cos(ang - toHome) * 0.55;
    }
    if (score > bestScore) {
      bestScore = score;
      bestIdx = k;
      bestAng = ang;
    }
  }

  actor.aiEscapeRayIdx = bestIdx;
  return bestAng;
}
