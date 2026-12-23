// ---------------------------------------------------------------------------
// TIER 2: TACTICAL ORCHESTRATION & FALLBACK SEAM — `src/engine/ai/tactics.ts`
//
// Integrates `SquadBlackboard` Commander set-plays with Hollow Wake's 14
// `ARCHETYPES`, `COMMAND_KINDS`, `encounterOrder`s, and anti-frustration laws.
// Ensures higher cognitive tiers (Tier 2 Tactical & Tier 3 Radiant) always
// fall back cleanly to their individual tactical archetype (`BrainType`)
// whenever uncommanded or when their Commander falls.
// ---------------------------------------------------------------------------

import { dist } from '../../core/math';
import type { Actor } from '../actor';
import type { BrainTuning } from '../brain';
import { actorAnatomyRig } from '../combatAnatomy';
import { perceiveTarget } from '../perception';
import { nearestBody, reachTo, segsHittable } from '../segments';
import type { World } from '../world';
import { resolveCognitiveProfile, type CognitiveProfile } from './profiles';
import {
  resolveSquadPlayOverlay,
  tickCommanderBlackboard,
} from './squadBlackboard';

export interface TacticalCombatResolution {
  tuning: BrainTuning;
  target: Actor | undefined;
  bestDist: number;
  squadWard?: Actor;
}

/** Step Tier-2 squad coordination for an actor after target acquisition:
 *  - Updates Commander blackboard evaluations (set-plays in combat, camp
 *    directives out of combat).
 *  - Applies obedient subordinate set-play overlays (`shield_screen`,
 *    `pincer_envelop`, `focus_mark`, `rally_stand`) ONLY while a living,
 *    un-stunned Commander leads the squad and no `encounterOrder` / `aiCommand`
 *    is active.
 *  - Guarantees crisp fallback to the actor's native `ARCHETYPES` tuning the
 *    instant its Commander falls. */
export function resolveTacticalCoordination(
  actor: Actor,
  world: World,
  profile: CognitiveProfile,
  baseTuning: BrainTuning,
  target: Actor | undefined,
  bestDist: number,
  hasExplicitCommand: boolean,
): TacticalCombatResolution {
  if (profile.tierRank < 2 || actor.isMinion() || actor.team !== 'enemy') {
    if (actor.aiSquadWardId !== undefined) actor.aiSquadWardId = undefined;
    return { tuning: baseTuning, target, bestDist };
  }

  // 1. Let Commanders (and promoted Gnoll Alpha Successors) maintain their blackboard.
  tickCommanderBlackboard(actor, world, target);

  // 2. Yield completely to authored `encounterCombat` orders and explicit `COMMAND_KINDS`.
  if (hasExplicitCommand || actor.encounterOrder) {
    if (actor.aiSquadWardId !== undefined) actor.aiSquadWardId = undefined;
    return { tuning: baseTuning, target, bestDist };
  }

  // 3. Apply Commander set-play overlay if active and obeyed; otherwise fall back
  //    cleanly to `baseTuning` (which already carries `ARCHETYPES[profile.fallbackArchetype]`).
  const playOverlay = resolveSquadPlayOverlay(actor, world, baseTuning);
  if (!playOverlay) {
    if (actor.aiSquadWardId !== undefined) actor.aiSquadWardId = undefined;
    return { tuning: baseTuning, target, bestDist };
  }

  let nextTarget = target;
  let nextDist = bestDist;
  if (playOverlay.focusTarget && playOverlay.focusTarget !== target) {
    if (perceiveTarget(actor, playOverlay.focusTarget, world, playOverlay.tuning)) {
      nextTarget = playOverlay.focusTarget;
      nextDist = segsHittable(nextTarget)
        ? dist(actor.pos, nearestBody(nextTarget, actor.pos).pos)
        : actorAnatomyRig(nextTarget)
          ? Math.max(0, reachTo(nextTarget, actor.pos) + nextTarget.radius)
          : dist(actor.pos, nextTarget.pos);
      actor.aiTargetId = nextTarget.id;
    }
  }

  actor.aiSquadWardId = playOverlay.wardActor?.id;
  return {
    tuning: playOverlay.tuning,
    target: nextTarget,
    bestDist: nextDist,
    squadWard: playOverlay.wardActor,
  };
}

/** Resolve the explicit squad ward assigned by a Commander's `shield_screen` play,
 *  used by `interposeKernel` alongside `encounterOrderWard`. */
export function squadBlackboardWard(actor: Actor, world: World): Actor | undefined {
  if (actor.aiSquadWardId === undefined) return undefined;
  const w = world.actorById(actor.aiSquadWardId);
  if (!w || w.dead || w.downed || w.tier !== actor.tier) {
    actor.aiSquadWardId = undefined;
    return undefined;
  }
  return w;
}

export { resolveCognitiveProfile };
