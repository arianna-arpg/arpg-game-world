// ---------------------------------------------------------------------------
// TIER 3: RADIANT UTILITY & HTN-LITE TASK CHAINS — `src/engine/ai/radiant.ts`
//
// Autonomous goal-driven world agendas for sapient factions, colonies, and
// orders (`bandit`, `goblin`, `gnoll`, `chitin`/`formic`, `undead` binders,
// `freehold`/`crusade`, etc.):
//
//   - Utility Goal Scorer selects the highest-value ecological or civic agenda
//     biased by faction settlement doctrine, personal drives, and Commander
//     `SquadBlackboard` directives.
//   - Expands into 1–3 atomic, interruptible HTN-lite `RadiantTaskStep`s:
//       1. `ring_alarm` (scout sprints forward to an `alarm_gong` to rally kin;
//          100% interceptable mid-sprint; strict 2.6s anti-kite cap!)
//       2. `deposit_spoils` (looters physically bank `actor.lootSack` items into
//          a camp `stash_chest` so raiding the chest pays out conserved spoils!)
//       3. `harvest_and_haul` (`seek_harvest` at `supply_pile`/`carcass`/`forage_patch`
//          -> carry physical `aiRadiantPayload` -> `deliver_haul` to settlement
//          `build_site`/`dig_site`/`stash_chest`, advancing Stage 1->4 works!)
//       4. `construct_work` (build/upgrade/repair faction structures & totems)
//       5. `excavate_lair` (Goblin/Trog/Chitin/Undead sappers dig walk-in `z = -1`
//          warren/sinkhole/crypt thresholds — Bandits & Gnolls NEVER burrow!)
//       6. `corpse_rite` (Undead binders raise `corpse_field` dead vs. Crusade/
//          Freehold wardens consecrating remains vs. Gnolls stripping bone trophies)
//       7. `tend_camp` (relight `watch_brazier`s at dusk, warm by `campfire`)
//       8. `besiege_ward` (Stage-4 Siege Host drains `BastionSite.wardIntegrity`)
// ---------------------------------------------------------------------------

import { angleTo, dist, vec, type Vec2 } from '../../core/math';
import { FACTION_ONTOLOGY } from '../../data/diplomacy';
import { QUARRY_TRACKS, type QuarryTrack } from '../../data/worldMoments';
import { dayCycle } from '../../world/daynight';
import type { Actor } from '../actor';
import { aiMotorRange } from '../aiRng';
import { combatCueFlash } from '../combatCues';
import { areActorsAllied } from '../diplomacy';
import type { World } from '../world';
import { AFFORDANCE_CFG, type AffordanceKind, type WorldAffordance } from './affordances';
import { sateActorHunger } from './instinct';
import type { CognitiveProfile } from './profiles';
import { classifySquadRole, getSquadBlackboard, resolveActorSquadKey } from './squadBlackboard';

export type RadiantGoalKind =
  | 'ring_alarm'
  | 'deposit_spoils'
  | 'harvest_and_haul'
  | 'construct_work'
  | 'excavate_lair'
  | 'corpse_rite'
  | 'tend_camp'
  | 'besiege_ward';

export type RadiantStepVerb =
  | 'move_to_affordance'
  | 'work_at_affordance'
  | 'haul_to_site'
  | 'deliver_at_site';

export interface RadiantTaskStep {
  verb: RadiantStepVerb;
  affordanceId?: number;
  targetPos: Vec2;
  tier: number;
  durationSec: number;
  elapsedSec: number;
}

export interface RadiantGoalState {
  kind: RadiantGoalKind;
  steps: RadiantTaskStep[];
  stepIdx: number;
  settlementId?: string;
  ttlSec: number;
  trackTimer: number;
}

export const RADIANT_CFG = {
  evalCadenceSec: 0.6,
  searchRadiusPx: 680,
  arriveRadiusPx: 44,
  alarmSprintMaxSec: 2.6,
  alarmAbortMeleePx: 115,
  maxUndeadRaisesPerRegion: 6,
  haulTrackIntervalSec: 0.55,
} as const;

const radiantNearScratch: Actor[] = [];

/** Stateless deterministic `[0, 1)` cadence jitter so passive Radiant polls
 *  never consume draws from `actor.aiMotorRng` or `Math.random()`. */
function radiantJitter01(actorId: number, worldTime: number, salt: number): number {
  let h = (Math.imul(actorId + 1, 0x85ebca6b) ^ Math.imul(Math.trunc(worldTime * 8) + salt, 0xc2b2ae35)) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x27d4eb2f) >>> 0;
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

function haulTrackForFaction(faction: string | undefined): QuarryTrack {
  switch (faction) {
    case 'gnoll': return 'barghestDrag';
    case 'undead':
    case 'marrowdrawn': return 'draugrHeel';
    case 'chitin':
    case 'formic': return 'wendigoGouges';
    default: return 'gorehornFurrows';
  }
}

/** Cleanly abort any active non-alarm Radiant task when combat begins,
 *  releasing held affordance slots and dropping non-loot work bundles so
 *  combat responsiveness is 100% instantaneous. */
export function interruptRadiantForCombat(actor: Actor, world: World): void {
  const g = actor.aiRadiantGoal;
  if (!g) return;
  const board = world.affordanceBoard?.();
  for (let i = 0; i < g.steps.length; i++) {
    const aid = g.steps[i].affordanceId;
    if (aid !== undefined && board) board.releaseSlot(aid, actor.id);
  }
  actor.aiRadiantGoal = undefined;
  if (actor.aiRadiantPayload) {
    actor.aiRadiantPayload = undefined;
    actor.tellNextAt = 0;
  }
  if (actor.aiRadiantAlarmRun) {
    actor.aiRadiantAlarmRun = false;
    actor.tellNextAt = 0;
  }
}

function triggerAlarmGong(actor: Actor, gong: WorldAffordance, world: World): void {
  const now = world.time;
  gong.rungUntil = now + AFFORDANCE_CFG.alarmCooldownSec;
  const board = world.affordanceBoard?.();
  board?.emitStimulus(
    'clamor',
    gong.pos.x,
    gong.pos.y,
    2.4,
    AFFORDANCE_CFG.alarmClamorRadiusPx,
    12.0,
    gong.tier,
    actor.faction,
    now,
  );
  // Diegetic physical shockwave cue (`DRAWN == TESTED`, zero floating text captions!).
  world.flashes.push(combatCueFlash(gong.pos, 'ward_break', 88, 0, '#f08a38'));

  // Rally & alert allied kin within earshot toward the intruder or gong!
  const alertFocus = actor.aiTargetId !== undefined
    ? (world.actorById(actor.aiTargetId)?.pos ?? gong.pos)
    : gong.pos;
  const checkLockedSeam = world.seamlessSurfaceActive && !!world.seamless?.hasMountedLockedGateOrPocket;
  const actorReg = checkLockedSeam ? world.seamless!.regionIdAt(actor.pos.x, actor.pos.y) : undefined;
  const near = world.actorsNear(gong.pos.x, gong.pos.y, AFFORDANCE_CFG.alarmClamorRadiusPx, radiantNearScratch);
  for (let i = 0; i < near.length; i++) {
    const ally = near[i];
    if (ally.dead || ally.passive || ally.isMinion() || !areActorsAllied(actor, ally)) continue;
    if (checkLockedSeam && world.isLockedSeamBetweenActors(actor, ally, actorReg)) continue;
    ally.alertFrom = vec(alertFocus.x, alertFocus.y);
    ally.alertTier = actor.tier;
    ally.alertUntil = Math.max(ally.alertUntil, now + 8.5);
    ally.aggroed = true;
    if (actor.aiTargetId !== undefined && ally.aiTargetId === undefined) {
      ally.aiTargetId = actor.aiTargetId;
    }
    if (ally.aiAsleep) {
      ally.aiAsleep = false;
      ally.tellNextAt = 0;
    }
    if (ally.aiMoraleUntil > now) {
      ally.aiMoraleUntil = 0;
    }
  }
}

/** In-combat check ONLY for a freshly alerted scout/skirmisher within short
 *  forward reach of an un-rung camp `alarm_gong`.
 *  Anti-Frustration Guarantee:
 *    - Strictly capped to `2.6s` once per alarm cooldown (`18s`).
 *    - Immediately aborts and fights if the player closes within `115px`
 *      melee range or stuns/corners the runner — NEVER creates a kiting loop! */
export function tryCombatAlarmSprint(
  actor: Actor,
  world: World,
  profile: CognitiveProfile,
  target: Actor,
  targetDist: number,
  moveFn: (a: Actor, w: World, goal: Vec2 & { tier?: number }, dt: number) => void,
  dt: number,
): boolean {
  if (profile.tier !== 'radiant' || actor.isMinion() || actor.team !== 'enemy') return false;
  if (actor.isStunned() || actor.aiCorneredTimer > 0 || targetDist <= RADIANT_CFG.alarmAbortMeleePx) {
    if (actor.aiRadiantGoal?.kind === 'ring_alarm') interruptRadiantForCombat(actor, world);
    return false;
  }

  const board = world.affordanceBoard?.();
  if (!board) return false;

  // Continue an already-committed short alarm sprint.
  const cur = actor.aiRadiantGoal;
  if (cur && cur.kind === 'ring_alarm') {
    cur.ttlSec -= dt;
    if (cur.ttlSec <= 0) {
      interruptRadiantForCombat(actor, world);
      return false;
    }
    const step = cur.steps[0];
    const gong = step?.affordanceId !== undefined ? board.getById(step.affordanceId) : undefined;
    if (!gong || (gong.rungUntil ?? 0) > world.time) {
      interruptRadiantForCombat(actor, world);
      return false;
    }
    if (dist(actor.pos, gong.pos) <= RADIANT_CFG.arriveRadiusPx + 10) {
      triggerAlarmGong(actor, gong, world);
      interruptRadiantForCombat(actor, world);
      return false;
    }
    actor.facing = angleTo(actor.pos, gong.pos);
    moveFn(actor, world, { x: gong.pos.x, y: gong.pos.y, tier: gong.tier }, dt * 1.12);
    return true;
  }

  // Only light scouts/skirmishers/flankers initiate an alarm dash on fresh contact.
  if (actor.aiEngagedAt >= 0 && world.time - actor.aiEngagedAt > 1.8) return false;
  const role = classifySquadRole(actor);
  if (role !== 'skirmisher' && role !== 'flanker') return false;

  const gongs = board.queryNear(actor.pos.x, actor.pos.y, 330, ['alarm_gong'], actor.tier);
  for (let i = 0; i < gongs.length; i++) {
    const g = gongs[i];
    if ((g.rungUntil ?? 0) > world.time) continue;
    if (g.faction && g.faction !== actor.faction && !FACTION_ONTOLOGY[actor.faction ?? '']?.raider) continue;
    const dGong = dist(actor.pos, g.pos);
    if (dGong <= 320 && dist(target.pos, g.pos) > dGong * 0.75) {
      actor.aiRadiantAlarmRun = true;
      actor.tellNextAt = 0;
      actor.aiRadiantGoal = {
        kind: 'ring_alarm',
        steps: [{
          verb: 'move_to_affordance',
          affordanceId: g.id,
          targetPos: vec(g.pos.x, g.pos.y),
          tier: g.tier,
          durationSec: 0.1,
          elapsedSec: 0,
        }],
        stepIdx: 0,
        ttlSec: RADIANT_CFG.alarmSprintMaxSec,
        trackTimer: 0,
      };
      actor.facing = angleTo(actor.pos, g.pos);
      moveFn(actor, world, { x: g.pos.x, y: g.pos.y, tier: g.tier }, dt * 1.12);
      return true;
    }
  }
  return false;
}

function finishRadiantStepEffects(
  actor: Actor,
  goal: RadiantGoalState,
  step: RadiantTaskStep,
  world: World,
): void {
  const board = world.affordanceBoard?.();
  const aff = step.affordanceId !== undefined ? board?.getById(step.affordanceId) : undefined;
  const ont = actor.faction ? FACTION_ONTOLOGY[actor.faction] : undefined;

  switch (goal.kind) {
    case 'deposit_spoils': {
      if (aff && actor.lootSack && actor.lootSack.length > 0) {
        if (!aff.storedItems) aff.storedItems = [];
        for (let i = 0; i < actor.lootSack.length; i++) {
          aff.storedItems.push(actor.lootSack[i]);
        }
        const count = actor.lootSack.length;
        actor.lootSack.length = 0;
        actor.tellNextAt = 0;
        world.depositSettlementResources?.(actor, aff.settlementId ?? goal.settlementId, count * 2, aff);
      }
      break;
    }
    case 'harvest_and_haul': {
      if (step.verb === 'work_at_affordance') {
        if (aff && board) {
          const mode = ont?.predator && aff.carcassStage === 'meat' ? 'eat_meat' : 'harvest_bone';
          board.consumeAffordance(aff.id, actor, world, aff.kind === 'carcass' ? mode : 'generic');
        }
        actor.aiRadiantPayload = {
          kind: actor.faction === 'gnoll' ? 'bones' : ont?.colony ? 'resin' : 'salvage',
          amount: 1,
          sourcePos: vec(actor.pos.x, actor.pos.y),
        };
        actor.tellNextAt = 0;
      } else if (step.verb === 'deliver_at_site') {
        const amt = actor.aiRadiantPayload?.amount ?? 1;
        actor.aiRadiantPayload = undefined;
        actor.tellNextAt = 0;
        world.depositSettlementResources?.(actor, aff?.settlementId ?? goal.settlementId, amt, aff);
      }
      break;
    }
    case 'construct_work': {
      world.advanceSettlementConstruction?.(actor, aff?.settlementId ?? goal.settlementId, 1.0, aff);
      break;
    }
    case 'excavate_lair': {
      world.advanceSettlementExcavation?.(actor, aff?.settlementId ?? goal.settlementId, 1.0, aff);
      break;
    }
    case 'corpse_rite': {
      if (!aff || !board) break;
      if (ont?.sacredOrder || ont?.civilized) {
        // Crusade / Freehold wardens purify & cremate corpses so undead cannot raise them!
        board.consumeAffordance(aff.id, actor, world, 'consecrate');
        world.flashes.push(combatCueFlash(aff.pos, 'ward_break', 54, 0, '#ffe49c'));
      } else if (ont?.undeadUniversal || ont?.deathCourt) {
        // Undead binders / shamans consume a corpse charge and raise a skeletal thrall!
        const consumed = board.consumeAffordance(aff.id, actor, world, 'harvest_bone');
        if (consumed) {
          world.raiseRadiantUndeadFromCorpse?.(actor, aff.pos);
        }
      } else if (actor.faction === 'gnoll') {
        const wasMeat = aff.carcassStage === 'meat';
        const consumed = board.consumeAffordance(aff.id, actor, world, wasMeat ? 'eat_meat' : 'harvest_bone');
        if (consumed) {
          if (wasMeat) sateActorHunger(actor, 0.45, 0.1);
          else {
            actor.aiRadiantPayload = { kind: 'bones', amount: 1, sourcePos: vec(aff.pos.x, aff.pos.y) };
            actor.tellNextAt = 0;
            world.depositSettlementResources?.(actor, goal.settlementId, 1, aff);
            actor.aiRadiantPayload = undefined;
          }
        }
      }
      break;
    }
    case 'tend_camp': {
      if (aff) {
        aff.lit = true;
        board?.emitStimulus('heat', aff.pos.x, aff.pos.y, 1.0, 260, 45, aff.tier, actor.faction, world.time);
        board?.emitStimulus('light', aff.pos.x, aff.pos.y, 1.0, 280, 45, aff.tier, actor.faction, world.time);
      }
      break;
    }
    case 'besiege_ward': {
      world.applyBastionSiegeWork?.(actor, aff?.pos ?? actor.pos, 1.0);
      break;
    }
  }
}

/** Execute or select Tier-3 Radiant out-of-combat Utility + HTN-lite tasks.
 *  Returns `true` when an active Radiant agenda owns the actor's idle tick. */
export function evaluateRadiantIdle(
  actor: Actor,
  world: World,
  profile: CognitiveProfile,
  moveFn: (a: Actor, w: World, goal: Vec2 & { tier?: number }, dt: number) => void,
  dt: number,
  paceMul = 1,
): boolean {
  if (profile.tier !== 'radiant' || actor.isMinion() || actor.anchoredImmobile || actor.aiAsleep) {
    return false;
  }
  const board = world.affordanceBoard?.();
  if (!board) return false;

  // 1. Advance active multi-step HTN task chain!
  const cur = actor.aiRadiantGoal;
  if (cur) {
    cur.ttlSec -= dt;
    if (cur.kind === 'ring_alarm' || cur.ttlSec <= 0 || cur.stepIdx >= cur.steps.length) {
      interruptRadiantForCombat(actor, world);
    } else {
      const step = cur.steps[cur.stepIdx];
      const d = dist(actor.pos, step.targetPos);
      const isTravel = step.verb === 'move_to_affordance' || step.verb === 'haul_to_site';
      if (isTravel && d > RADIANT_CFG.arriveRadiusPx) {
        actor.facing = angleTo(actor.pos, step.targetPos);
        const carryPace = actor.aiRadiantPayload ? 0.56 : 0.65;
        moveFn(actor, world, { x: step.targetPos.x, y: step.targetPos.y, tier: step.tier }, dt * carryPace * paceMul);
        // Lay subtle diegetic drag/haul footprints along supply corridors!
        if (actor.aiRadiantPayload) {
          cur.trackTimer -= dt;
          if (cur.trackTimer <= 0) {
            cur.trackTimer = RADIANT_CFG.haulTrackIntervalSec;
            const trk = haulTrackForFaction(actor.faction);
            if (QUARRY_TRACKS[trk]) {
              world.layRadiantTrack?.(actor, trk);
            }
          }
        }
        return true;
      }

      // Arrived: execute timed work beat or advance directly to the next step.
      actor.wanderDir = undefined;
      step.elapsedSec += dt;
      if (step.elapsedSec >= step.durationSec) {
        finishRadiantStepEffects(actor, cur, step, world);
        if (step.affordanceId !== undefined) board.releaseSlot(step.affordanceId, actor.id);
        cur.stepIdx++;
        if (cur.stepIdx >= cur.steps.length) {
          actor.aiRadiantGoal = undefined;
        }
      }
      return true;
    }
  }

  // 2. Throttle Utility Goal evaluation to ~1.6 Hz per actor via relative countdown timer (MassDormancy-safe!).
  actor.aiRadiantEvalTimer -= dt;
  if (actor.aiRadiantEvalTimer > 0) return false;
  actor.aiRadiantEvalTimer = RADIANT_CFG.evalCadenceSec + radiantJitter01(actor.id, world.time, 43) * 0.25;

  const faction = actor.faction ?? 'wild';
  const ont = FACTION_ONTOLOGY[faction];
  const squadKey = resolveActorSquadKey(actor, world);
  const squadBoard = squadKey !== undefined ? getSquadBlackboard(world, squadKey) : undefined;
  const directive = squadBoard?.directive && squadBoard.directive.until > world.time
    ? squadBoard.directive.kind
    : undefined;
  const settlement = world.settlementForActor?.(actor);

  // Score candidate Radiant goals!
  let bestKind: RadiantGoalKind | undefined;
  let bestScore = 0.25; // idle threshold
  let chosenSteps: RadiantTaskStep[] | undefined;

  // Goal A: Deposit snatched `lootSack` spoils into camp `stash_chest`!
  if (actor.lootSack && actor.lootSack.length > 0) {
    const stashClaim = board.claimNearestAffordance(
      actor,
      ['stash_chest'],
      RADIANT_CFG.searchRadiusPx,
      world,
      a => !a.faction || a.faction === faction,
    );
    if (stashClaim) {
      bestKind = 'deposit_spoils';
      bestScore = 9.5;
      chosenSteps = [
        { verb: 'haul_to_site', affordanceId: stashClaim.affordance.id, targetPos: stashClaim.slotPos, tier: stashClaim.affordance.tier, durationSec: 0, elapsedSec: 0 },
        { verb: 'deliver_at_site', affordanceId: stashClaim.affordance.id, targetPos: stashClaim.slotPos, tier: stashClaim.affordance.tier, durationSec: 1.1, elapsedSec: 0 },
      ];
    }
  }

  // Goal B: Corpse-field rivalry (Undead raise vs. Crusade consecrate vs. Gnoll bone-trophy strip)!
  if (!bestKind && (ont?.undeadUniversal || ont?.deathCourt || ont?.sacredOrder || faction === 'gnoll')) {
    const corpseClaim = board.claimNearestAffordance(
      actor,
      ['corpse_field', 'carcass'],
      RADIANT_CFG.searchRadiusPx * 0.9,
      world,
    );
    if (corpseClaim) {
      const sc = (corpseClaim.affordance.kind === 'corpse_field' ? 7.8 : 6.2);
      if (sc > bestScore) {
        bestKind = 'corpse_rite';
        bestScore = sc;
        chosenSteps = [
          { verb: 'move_to_affordance', affordanceId: corpseClaim.affordance.id, targetPos: corpseClaim.slotPos, tier: corpseClaim.affordance.tier, durationSec: 0, elapsedSec: 0 },
          { verb: 'work_at_affordance', affordanceId: corpseClaim.affordance.id, targetPos: corpseClaim.slotPos, tier: corpseClaim.affordance.tier, durationSec: 1.8, elapsedSec: 0 },
        ];
      }
    }
  }

  // Goal C: Besiege Bastion Ward when part of a Siege Host near a `ward_pylon`!
  if (!bestKind && !(ont?.sacredOrder || ont?.civilized)) {
    const pylonClaim = board.claimNearestAffordance(
      actor,
      ['ward_pylon'],
      460,
      world,
      a => a.faction !== faction,
    );
    if (pylonClaim && (settlement?.stage ?? 0) >= 4) {
      bestKind = 'besiege_ward';
      bestScore = 8.6;
      chosenSteps = [
        { verb: 'move_to_affordance', affordanceId: pylonClaim.affordance.id, targetPos: pylonClaim.slotPos, tier: pylonClaim.affordance.tier, durationSec: 0, elapsedSec: 0 },
        { verb: 'work_at_affordance', affordanceId: pylonClaim.affordance.id, targetPos: pylonClaim.slotPos, tier: pylonClaim.affordance.tier, durationSec: 2.2, elapsedSec: 0 },
      ];
    }
  }

  // Goal D: Excavate subterranean `z = -1` lair (ONLY factions whose doctrine burrows/delves!).
  if (!bestKind && settlement && settlement.canExcavateLair && settlement.stage >= 3 && !settlement.lairEntranceId) {
    const digClaim = board.claimNearestAffordance(
      actor,
      ['dig_site'],
      RADIANT_CFG.searchRadiusPx,
      world,
      a => !a.settlementId || a.settlementId === settlement.id,
    );
    if (digClaim) {
      const sc = 7.2 + (directive === 'excavate_lair' ? 2.5 : 0);
      if (sc > bestScore) {
        bestKind = 'excavate_lair';
        bestScore = sc;
        chosenSteps = [
          { verb: 'move_to_affordance', affordanceId: digClaim.affordance.id, targetPos: digClaim.slotPos, tier: digClaim.affordance.tier, durationSec: 0, elapsedSec: 0 },
          { verb: 'work_at_affordance', affordanceId: digClaim.affordance.id, targetPos: digClaim.slotPos, tier: digClaim.affordance.tier, durationSec: 2.4, elapsedSec: 0 },
        ];
      }
    }
  }

  // Goal E: Construct / upgrade settlement physical works when stockpile has materials!
  if (!bestKind && settlement && settlement.stockpile >= 1) {
    const buildClaim = board.claimNearestAffordance(
      actor,
      ['build_site', 'totem_seat'],
      RADIANT_CFG.searchRadiusPx,
      world,
      a => !a.faction || a.faction === faction,
    );
    if (buildClaim) {
      const sc = 5.8 + (directive === 'fortify_works' ? 2.4 : 0);
      if (sc > bestScore) {
        bestKind = 'construct_work';
        bestScore = sc;
        chosenSteps = [
          { verb: 'move_to_affordance', affordanceId: buildClaim.affordance.id, targetPos: buildClaim.slotPos, tier: buildClaim.affordance.tier, durationSec: 0, elapsedSec: 0 },
          { verb: 'work_at_affordance', affordanceId: buildClaim.affordance.id, targetPos: buildClaim.slotPos, tier: buildClaim.affordance.tier, durationSec: 2.2, elapsedSec: 0 },
        ];
      }
    }
  }

  // Goal F: Harvest & Haul resources (2-stage HTN chain: harvest at source -> carry payload -> deliver to camp!).
  if (!bestKind && settlement && settlement.stage < 4) {
    const harvestKinds: AffordanceKind[] = faction === 'gnoll'
      ? ['carcass', 'supply_pile']
      : ont?.colony
        ? ['forage_patch', 'carcass', 'supply_pile']
        : ['supply_pile', 'forage_patch'];
    const srcClaim = board.claimNearestAffordance(actor, harvestKinds, RADIANT_CFG.searchRadiusPx, world);
    if (srcClaim) {
      const dropPos = vec(settlement.center.x + aiMotorRange(actor, world, -36, 36), settlement.center.y + aiMotorRange(actor, world, -36, 36));
      const sc = 4.8 + (directive === 'haul_spoils' ? 2.2 : 0);
      if (sc > bestScore) {
        bestKind = 'harvest_and_haul';
        bestScore = sc;
        chosenSteps = [
          { verb: 'move_to_affordance', affordanceId: srcClaim.affordance.id, targetPos: srcClaim.slotPos, tier: srcClaim.affordance.tier, durationSec: 0, elapsedSec: 0 },
          { verb: 'work_at_affordance', affordanceId: srcClaim.affordance.id, targetPos: srcClaim.slotPos, tier: srcClaim.affordance.tier, durationSec: 1.5, elapsedSec: 0 },
          { verb: 'haul_to_site', targetPos: dropPos, tier: actor.tier, durationSec: 0, elapsedSec: 0 },
          { verb: 'deliver_at_site', targetPos: dropPos, tier: actor.tier, durationSec: 0.9, elapsedSec: 0 },
        ];
      }
    }
  }

  // Goal G: Tend camp (light unlit watch braziers at dusk/night, or gather at campfire).
  if (!bestKind) {
    const phase = dayCycle(world.time).phase;
    const dark = phase === 'dusk' || phase === 'night';
    const campKinds: AffordanceKind[] = dark ? ['watch_brazier', 'campfire'] : ['campfire'];
    const campClaim = board.claimNearestAffordance(
      actor,
      campKinds,
      420,
      world,
      a => a.kind === 'campfire' || !a.lit,
    );
    if (campClaim) {
      bestKind = 'tend_camp';
      bestScore = dark && campClaim.affordance.kind === 'watch_brazier' ? 4.2 : 1.8;
      chosenSteps = [
        { verb: 'move_to_affordance', affordanceId: campClaim.affordance.id, targetPos: campClaim.slotPos, tier: campClaim.affordance.tier, durationSec: 0, elapsedSec: 0 },
        { verb: 'work_at_affordance', affordanceId: campClaim.affordance.id, targetPos: campClaim.slotPos, tier: campClaim.affordance.tier, durationSec: 2.5, elapsedSec: 0 },
      ];
    }
  }

  if (!bestKind || !chosenSteps) return false;

  actor.aiRadiantGoal = {
    kind: bestKind,
    steps: chosenSteps,
    stepIdx: 0,
    settlementId: settlement?.id,
    ttlSec: 24.0,
    trackTimer: 0,
  };
  return true;
}
