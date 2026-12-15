import type { Actor } from './actor';
import { dist } from '../core/math';
import { MONSTERS } from '../data/monsters';

export const MINION_PREY_CFG = { contactGap: 48, keeperReach: 160 };

/** Only unarmed ambient prey is incidental. A crab, elk, armed variant or
 * enemy summon remains an ordinary opponent; wild predators keep hunting. */
export function incidentalMinionPrey(actor: Actor, target: Actor): boolean {
  if (!actor.owner || actor.team !== 'player' || target.tag !== 'critter'
    || target.owner || target.construct || target.taunt) return false;
  const def = target.defId ? MONSTERS[target.defId] : undefined;
  return !!def && def.skills.length === 0 && !target.skills.some(Boolean);
}

/** Uncommanded player minions hold fire against unprovoked territorial
 * wildlife that is merely warning in place; striking it or provoking a lock
 * immediately opens engagement, and explicit Assault pin-orders still obey. */
export function unprovokedTerritorialWatcher(actor: Actor, target: Actor): boolean {
  return !!actor.owner && actor.team === 'player'
    && !target.owner && !target.construct && !target.taunt
    && target.watch?.posture === 'territorial'
    && !target.aggroed && target.aiTargetId === undefined && target.aiHitAt < 0;
}

/** Idle opportunism at the keeper's side, never a licence to follow a fleeing
 * animal across the map. Explicitly pinned assault orders bypass this gate. */
export function minionPreyInReach(actor: Actor, target: Actor): boolean {
  if (unprovokedTerritorialWatcher(actor, target)) return false;
  return !incidentalMinionPrey(actor, target)
    || (dist(actor.pos, target.pos) <= actor.radius + target.radius + MINION_PREY_CFG.contactGap
      && dist(actor.owner!.pos, target.pos) <= MINION_PREY_CFG.keeperReach);
}
