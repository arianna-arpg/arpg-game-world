// ---------------------------------------------------------------------------
// TIER 1: INSTINCT & HOMEOSTATIC ECOLOGY — `src/engine/ai/instinct.ts`
//
// Homeostatic biological drives (`hunger`, `fatigue`, `fear`, `warmth`, `brood`)
// combined with Spatial Affordance consumption (grazing at forage patches,
// drinking at water edges, basking on sun-warmed stones/vents, scavenging
// carcasses `[meat -> bone]`, retreating to shelter dens) and cohesive herd
// boid flight away from apex threats.
// ---------------------------------------------------------------------------

import { angleTo, clamp, dist, vec, type Vec2 } from '../../core/math';
import { FACTION_ONTOLOGY } from '../../data/diplomacy';
import { dayCycle } from '../../world/daynight';
import type { Actor } from '../actor';
import type { BrainTuning } from '../brain';
import { areActorsAllied } from '../diplomacy';
import { paidRecovery } from '../mendCue';
import type { World } from '../world';
import type { CognitiveProfile } from './profiles';

/** Stateless deterministic `[0, 1)` jitter from `(actorId, tickBucket, salt)` so
 *  passive homeostatic / cadence evaluations NEVER consume draws from either
 *  `Math.random()` or `actor.aiMotorRng` (`squadIdle` stream-neutral!). */
function instinctJitter01(actorId: number, worldTime: number, salt: number): number {
  let h = (Math.imul(actorId + 1, 0x9e3779b1) ^ Math.imul(Math.trunc(worldTime * 8) + salt, 0x85ebca6b)) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d) >>> 0;
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

export const INSTINCT_CFG = {
  evalCadenceSec: 0.45,
  affordanceSearchPx: 620,
  interactArrivePx: 44,
  grazeDurationSec: 2.6,
  baskDurationSec: 3.2,
  herdRadiusPx: 260,
  predatorSensePx: 380,
  hungerRisePredator: 0.011,
  hungerRiseHerbivore: 0.008,
  fatigueRiseActive: 0.006,
  fatigueRecoverRest: 0.055,
  warmthDropCold: 0.018,
  warmthRecoverBask: 0.09,
  fearDecayBase: 0.07,
} as const;

const instinctNearScratch: Actor[] = [];

export type InstinctGoalKind =
  | 'graze_forage'
  | 'scavenge_carcass'
  | 'bask_warmth'
  | 'shelter_rest'
  | 'herd_evade';

export interface InstinctGoalState {
  kind: InstinctGoalKind;
  affordanceId?: number;
  targetPos: Vec2;
  tier?: number;
  workLeft: number;
  ttlSec: number;
}

/** Advance Tier-1 homeostatic biological drives (`hunger`, `fatigue`, `warmth`, `fear`)
 *  on wild fauna without allocating when drives are stable. */
export function tickInstinctDrives(
  actor: Actor,
  world: World,
  profile: CognitiveProfile,
  dt: number,
): void {
  if (profile.tierRank < 1 || actor.isMinion() || actor.team === 'player') return;
  const ont = actor.faction ? FACTION_ONTOLOGY[actor.faction] : undefined;
  const isHerb = !!ont?.herbivore;
  const isPred = !!ont?.predator;
  if (!isHerb && !isPred && profile.tier !== 'instinct') return;

  // 1. Hunger: seeds gently if absent on wild Tier-1 fauna so ecological loops breathe naturally.
  let hunger = actor.drives.get('hunger');
  if (hunger === undefined) {
    if (profile.tier === 'instinct') {
      hunger = 0.22 + instinctJitter01(actor.id, world.time, 11) * 0.26;
    }
  }
  if (hunger !== undefined) {
    const rise = isPred ? INSTINCT_CFG.hungerRisePredator : INSTINCT_CFG.hungerRiseHerbivore;
    const sleepScale = actor.aiAsleep ? 0.25 : 1;
    actor.drives.set('hunger', clamp(hunger + rise * sleepScale * dt, 0, 1));
  }

  // 2. Fatigue: accumulates while awake, mends rapidly during slumber.
  const fatigue = actor.drives.get('fatigue') ?? 0.15;
  const nextFatigue = actor.aiAsleep
    ? fatigue - INSTINCT_CFG.fatigueRecoverRest * dt
    : fatigue + INSTINCT_CFG.fatigueRiseActive * dt;
  actor.drives.set('fatigue', clamp(nextFatigue, 0, 1));

  // 3. Warmth: drops in cold biomes or night/storm air; recovers in daylight or near heat.
  const heat = (actor.homeRegionId ? world.zoneMap[actor.homeRegionId]?.theme?.heat : undefined)
    ?? world.zone?.theme?.heat
    ?? 0.5;
  const phase = dayCycle(world.time).phase;
  const chilly = heat <= 0.25 || phase === 'night';
  const warmth = actor.drives.get('warmth') ?? (chilly ? 0.55 : 0.85);
  const nextWarmth = chilly
    ? warmth - INSTINCT_CFG.warmthDropCold * dt
    : warmth + 0.025 * dt;
  actor.drives.set('warmth', clamp(nextWarmth, 0, 1));

  // 4. Fear: spikes when bloodied on skittish herbivores; decays faster in a herd.
  const fear = actor.drives.get('fear') ?? 0;
  const lifeFrac = actor.life / Math.max(1, actor.maxLife());
  if (isHerb && lifeFrac < 0.65 && actor.aiHitAt >= 0 && world.time - actor.aiHitAt < 3.5) {
    actor.drives.set('fear', clamp(Math.max(fear, (1 - lifeFrac) * 0.9), 0, 1));
  } else if (fear > 0) {
    actor.drives.set('fear', Math.max(0, fear - INSTINCT_CFG.fearDecayBase * dt));
  }
}

/** Feed a wild creature, lowering its `hunger` drive and gently mending wounds. */
export function sateActorHunger(actor: Actor, amount = 0.52, healFrac = 0.08): void {
  const cur = actor.drives.get('hunger') ?? 0.5;
  actor.drives.set('hunger', clamp(cur - amount, 0, 1));
  if (healFrac > 0 && actor.life < actor.maxLife()) {
    paidRecovery(actor, actor.healBy(actor.maxLife() * healFrac), 'devour');
  }
}

/** Execute Tier-1 out-of-combat instinctual life (herd predator evasion, grazing
 *  at forage/water affordances, scavenging fresh carcasses, or basking on warm
 *  stones). Returns `true` when it consumes the actor's idle tick. */
export function evaluateInstinctIdle(
  actor: Actor,
  world: World,
  _tuning: BrainTuning,
  moveFn: (a: Actor, w: World, goal: Vec2 & { tier?: number }, dt: number) => void,
  dt: number,
  paceMul = 1,
): boolean {
  if (actor.isMinion() || actor.anchoredImmobile || actor.aiAsleep) return false;
  const ont = actor.faction ? FACTION_ONTOLOGY[actor.faction] : undefined;
  const isHerb = !!ont?.herbivore;
  const isPred = !!ont?.predator;
  const board = world.affordanceBoard?.();

  // Active committed goal execution (grazing, scavenging, basking, herd step).
  const cur = actor.aiInstinctGoal;
  if (cur) cur.ttlSec -= dt;
  if (cur && cur.ttlSec > 0) {
    const d = dist(actor.pos, cur.targetPos);
    if (d > INSTINCT_CFG.interactArrivePx) {
      actor.facing = angleTo(actor.pos, cur.targetPos);
      const pace = cur.kind === 'herd_evade' ? 0.88 : 0.48;
      moveFn(actor, world, { x: cur.targetPos.x, y: cur.targetPos.y, tier: cur.tier }, dt * pace * paceMul);
      return true;
    }
    // Arrived at affordance: perform the ecological interaction!
    cur.workLeft -= dt;
    actor.wanderDir = undefined;
    if (cur.workLeft <= 0) {
      if (cur.affordanceId !== undefined && board) {
        const consumed = board.consumeAffordance(cur.affordanceId, actor, world);
        if (consumed) {
          if (cur.kind === 'graze_forage' || cur.kind === 'scavenge_carcass') {
            sateActorHunger(actor, 0.5, 0.1);
          } else if (cur.kind === 'bask_warmth') {
            actor.drives.set('warmth', 1);
          }
        }
      } else if (cur.kind === 'bask_warmth') {
        actor.drives.set('warmth', clamp((actor.drives.get('warmth') ?? 0.5) + 0.35, 0, 1));
      }
      actor.aiInstinctGoal = undefined;
    } else if (cur.kind === 'bask_warmth') {
      actor.drives.set('warmth', clamp((actor.drives.get('warmth') ?? 0.5) + INSTINCT_CFG.warmthRecoverBask * dt, 0, 1));
    }
    return true;
  }
  if (cur) {
    if (cur.affordanceId !== undefined && board) board.releaseSlot(cur.affordanceId, actor.id);
    actor.aiInstinctGoal = undefined;
  }

  // Throttle new goal selection to ~2 Hz per creature via relative countdown timer (MassDormancy-safe!).
  actor.aiInstinctEvalTimer -= dt;
  if (actor.aiInstinctEvalTimer > 0) return false;
  actor.aiInstinctEvalTimer = INSTINCT_CFG.evalCadenceSec + instinctJitter01(actor.id, world.time, 29) * 0.18;

  // 1. Herbivore herd awareness: drift cohesively away from nearby prowling carnivores!
  if (isHerb) {
    const near = world.actorsNear(actor.pos.x, actor.pos.y, INSTINCT_CFG.predatorSensePx, instinctNearScratch);
    let threatX = 0, threatY = 0, threats = 0;
    let herdX = actor.pos.x, herdY = actor.pos.y, herdN = 1;
    let guardian: Actor | null = null;
    for (let i = 0; i < near.length; i++) {
      const o = near[i];
      if (o === actor || o.dead || o.tier !== actor.tier) continue;
      const oOnt = o.faction ? FACTION_ONTOLOGY[o.faction] : undefined;
      if (oOnt?.predator && !areActorsAllied(actor, o)) {
        threatX += o.pos.x;
        threatY += o.pos.y;
        threats++;
      } else if (areActorsAllied(actor, o) && dist(actor.pos, o.pos) <= INSTINCT_CFG.herdRadiusPx) {
        herdX += o.pos.x;
        herdY += o.pos.y;
        herdN++;
        if (actor.juvenile && !o.juvenile && (!guardian || o.maxLife() > guardian.maxLife())) {
          guardian = o;
        }
      }
    }
    if (threats > 0) {
      actor.drives.set('fear', clamp((actor.drives.get('fear') ?? 0) + 0.35, 0, 1));
      if (actor.juvenile && guardian) {
        actor.aiInstinctGoal = {
          kind: 'herd_evade',
          targetPos: vec(guardian.pos.x, guardian.pos.y),
          tier: guardian.tier,
          workLeft: 0.25,
          ttlSec: 1.8,
        };
        return true;
      }
      const tx = threatX / threats;
      const ty = threatY / threats;
      const hx = herdX / herdN;
      const hy = herdY / herdN;
      const awayAng = Math.atan2(actor.pos.y - ty, actor.pos.x - tx);
      const goal = vec(
        actor.pos.x * 0.5 + hx * 0.5 + Math.cos(awayAng) * 145,
        actor.pos.y * 0.5 + hy * 0.5 + Math.sin(awayAng) * 145,
      );
      actor.aiInstinctGoal = {
        kind: 'herd_evade',
        targetPos: goal,
        tier: actor.tier,
        workLeft: 0.15,
        ttlSec: 1.6,
      };
      return true;
    }
  }

  if (!board) return false;
  const hunger = actor.drives.get('hunger') ?? 0;
  const warmth = actor.drives.get('warmth') ?? 1;

  // 2. Hungry wildlife claims a slot at a real Spatial Affordance (`forage_patch` / `water_edge` / `carcass`).
  if (hunger >= 0.42) {
    if (isHerb) {
      const claim = board.claimNearestAffordance(
        actor,
        ['forage_patch', 'water_edge'],
        INSTINCT_CFG.affordanceSearchPx,
      );
      if (claim) {
        actor.aiInstinctGoal = {
          kind: 'graze_forage',
          affordanceId: claim.affordance.id,
          targetPos: claim.slotPos,
          tier: claim.affordance.tier,
          workLeft: INSTINCT_CFG.grazeDurationSec,
          ttlSec: 9.0,
        };
        return true;
      }
    } else if (isPred) {
      const claim = board.claimNearestAffordance(
        actor,
        ['carcass'],
        INSTINCT_CFG.affordanceSearchPx,
      );
      if (claim) {
        actor.aiInstinctGoal = {
          kind: 'scavenge_carcass',
          affordanceId: claim.affordance.id,
          targetPos: claim.slotPos,
          tier: claim.affordance.tier,
          workLeft: 2.0,
          ttlSec: 9.0,
        };
        return true;
      }
    }
  }

  // 3. Cold creatures seek a `basking_stone` or `campfire` edge to restore warmth.
  if (warmth <= 0.45) {
    const claim = board.claimNearestAffordance(
      actor,
      ['basking_stone', 'campfire'],
      INSTINCT_CFG.affordanceSearchPx * 0.85,
    );
    if (claim) {
      actor.aiInstinctGoal = {
        kind: 'bask_warmth',
        affordanceId: claim.affordance.id,
        targetPos: claim.slotPos,
        tier: claim.affordance.tier,
        workLeft: INSTINCT_CFG.baskDurationSec,
        ttlSec: 10.0,
      };
      return true;
    }
  }

  return false;
}
