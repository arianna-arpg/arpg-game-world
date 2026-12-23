import { paidRecovery } from './mendCue';
import type { RouseVisual } from '../data/worldMoments';
import { feedingCueFlash, feedingMaterial, noteRestoreGain } from './feedingCues';
// ---------------------------------------------------------------------------
// AI RUNTIME — drives monsters AND player minions through the same skill
// pipeline the player uses. Conduct is DATA (see brain.ts): a BrainDef bundles
// orthogonal axes (move / target / perception / skillUse / morale / squad /
// tempo / behavior) and the machines (HP-ladder phases, the script FSM,
// condition rules, the cycle). The 13 classic archetypes are presets
// expressed in that vocabulary.
//
// Each tick, an actor resolves its EFFECTIVE tuning (base ← ladder phase ←
// script phase ← active rules ← impulse), then runs the pipeline:
//
//   gates → machines → morale → reserves → orders → perception/threat →
//   idle life (heel, patrol, formation, wander) → squad gates → the
//   movement KERNEL (which owns the cast/move interleave, like the old
//   brains did — kernels are a REGISTRY, extensible by packages).
//
// All of it reads skills' `ai` hints from data, so any catalog skill works
// on any brain with zero AI changes.
// ---------------------------------------------------------------------------

import { angleDiff, angleTo, chance, dist, rand, vec, type Vec2 } from '../core/math';
import { wardGuardians, wardCueStyle } from './combatReadability';
import { combatCueFlash } from './combatCues';
import { MONSTERS } from '../data/monsters';
import { mod } from './stats';
import { finishAIRecovery, faceAlongTravel } from './handling';
import type { Actor } from './actor';
import {
  alertScale, ARCHETYPES, BEHAVIOR_CFG, BEHAVIOR_STATS, castRemaining, evalCondition, FLOCK_CFG, mergeTuning,
  normalizeBrain, POST_CFG, registerAICondition, tuningOf,
  type AICtx, type BehaviorSpec, type BrainDef, type BrainTuning, type CommandState,
  type BrainImpulse, type MoveSpec, type NormalizedBrain, type PackStrikeSpec, type PhaseCadence, type SkillPolicy,
  HAUNT_CFG, type HauntSpec,
} from './brain';
import { erraticTurn, weaveVel } from './flight';
import { ensureMovementTether, refreshMovementTether } from './movementTether';
import { encounterOrderStands, encounterOrderTuning, encounterOrderTarget, encounterOrderWard } from './encounterCombat';
import { PACK_CFG, nerveFromLife, nerveFromOdds, nerveFromProximity, packDriveOf } from './pack';
import {
  feedWatch, SENSE_CFG, senseReach, WATCH_CFG, WATCH_RUNG, watchArcDeg,
  watchRiseAmount, watchRungOf, watchValueOf,
} from './watch';
import { watchGazeActive } from './watchGaze';
import { isThrongBody, throngHeelOffset } from './throng';
import { minionCommandSpeed } from './minionCombat';
import { incidentalMinionPrey, minionPreyInReach } from './minionTargets';
import { runAIActions } from './aiActions';
import { nearestBody, reachTo, segsHittable } from './segments';
import {
  actorAnatomyRig, actorHurtBoundR, anatomyForwardCastGain, anatomyFrontStandoffRadius, anatomyMeleeReachGain,
} from './combatAnatomy';
import { LOS_CFG } from './los';
import { concealmentActive, investigateLoss, perceiveTarget, PERCEPTION_CFG } from './perception';
import { skillContextTags, instanceMods, socketSpec, type SkillDef, type SkillInstance } from './skills';
import { STATUS_DEFS } from './status';
import { SIM_TAP } from './tap';
import { INTENT_CFG, STANCES, type IntentSpec, type StanceDef } from '../data/aiIntent';
import {
  bodyRange, chaosBudgetOf, decideIntent, intentOf, intentRank, kitKeepChoice, stepStance, thinkDue, windupOf,
  type IntentHost, type StandingIntent,
} from './intent';
import { TIER_CFG, tierFloorAt } from './tiers';
import { doodadRuleOf, type Doodad } from './levelgen';
import type { World } from './world';
import { PATH_CFG } from '../world/regions';
import { aiMotorRange } from './aiRng';
import { areActorsAllied } from './diplomacy';
import { ROUTINE_CFG, evalActorRoutine, skyEnvironmentOf, type RoutineState } from './aiRoutines';
import {
  CADENCE_CFG, chooseOpenEscapeAngle, isArmedCombatant, isHarmonicBody,
  noteHarmonicCast, noteRetreatDisplacement, slewOrbitSign, stepHarmonicCadence,
  tickCadenceTimers,
} from './aiCadence';
import { resolveCognitiveProfile } from './ai/profiles';
import { evaluateTropismIdle } from './ai/tropism';
import { evaluateInstinctIdle, tickInstinctDrives } from './ai/instinct';
import { resolveTacticalCoordination, squadBlackboardWard } from './ai/tactics';
import { evaluateRadiantIdle, interruptRadiantForCombat, tryCombatAlarmSprint } from './ai/radiant';

/** Scratch for the throng heel-ring offset (single-threaded AI loop). */
const THRONG_HEEL_OFF = { x: 0, y: 0 };

/** Scratch for moveToward's spacing neighbor query (single-threaded AI
 *  loop; never held across calls). */
const spacingScratch: Actor[] = [];

/** Scratch for the flock steer's neighbor query + weave velocity (same
 *  single-threaded contract as spacingScratch). */
const flockScratch: Actor[] = [];
const flockVecScratch = vec(0, 0);
const flockOutScratch = { x: 0, y: 0 };
const squadMatesScratch: Actor[] = [];
const aiMergedScratch: Actor[] = [];
const aiMoraleScratch: Actor[] = [];
const aiShoutScratch: Actor[] = [];
const aiAllyScratch: Actor[] = [];
const aiWardScratch: Actor[] = [];
const hauntCandsScratch: Doodad[] = [];
const musterNearScratch: Actor[] = [];
const surroundNearScratch: Actor[] = [];
const pickUsableScratch: SkillInstance[] = [];
const pickWeightsScratch: number[] = [];
const pickReservedScratch = new Set<string>();
const readyKeepReservedScratch = new Set<string>();
const intentReservedScratch = new Set<string>();
const intentOptionsScratch: SkillInstance[] = [];
const resolveLayersScratch: BrainTuning[] = [];

function findSkillById(list: readonly (SkillInstance | null | undefined)[], id: string): SkillInstance | undefined {
  for (let i = 0; i < list.length; i++) {
    const s = list[i];
    if (s && s.def.id === id) return s;
  }
  return undefined;
}

function hasPositiveKeep(actor: Actor): boolean {
  for (let i = 0; i < actor.skills.length; i++) {
    const s = actor.skills[i];
    if (s && (s.def.ai?.keepDistance ?? 0) > 0) return true;
  }
  return false;
}

function fillReservedSet(
  rows: readonly { skill: string }[] | undefined,
  out: Set<string>,
): Set<string> | undefined {
  if (!rows || rows.length === 0) return undefined;
  out.clear();
  for (let i = 0; i < rows.length; i++) out.add(rows[i].skill);
  return out;
}

function isReservedSkill(rows: readonly { skill: string }[] | undefined, id: string): boolean {
  if (!rows) return false;
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].skill === id) return true;
  }
  return false;
}

function isWorldEnemyOf(world: World, actor: Actor, e: Actor, sourceTier: number): boolean {
  if (e.dead || e.untargetable || e.downed) return false;
  return world.hostileTo(actor, e, sourceTier)
    || (e.construct?.breakable !== undefined && e.owner === actor
      && world.canInteractAcrossStories(actor.pos, sourceTier, e.pos, e.tier ?? 0));
}

function resolveSquadLeader(actor: Actor, world: World): Actor | undefined {
  const sid = actor.squadId;
  if (sid === undefined) return undefined;
  const cached = actor.aiSquadLeaderRef;
  if (cached && !cached.dead && cached.squadId === sid && cached.squadLeader) return cached;
  const awake = (world.seamlessSurfaceActive && world.seamlessAwakeActors.length > 0)
    ? world.seamlessAwakeActors
    : world.actors;
  for (let i = 0; i < awake.length; i++) {
    const x = awake[i];
    if (!x.dead && x.squadId === sid && x.squadLeader) {
      actor.aiSquadLeaderRef = x;
      return x;
    }
  }
  if (awake !== world.actors) {
    for (let i = 0; i < world.actors.length; i++) {
      const x = world.actors[i];
      if (!x.dead && x.squadId === sid && x.squadLeader) {
        actor.aiSquadLeaderRef = x;
        return x;
      }
    }
  }
  actor.aiSquadLeaderRef = undefined;
  return undefined;
}

/** Tags whose actor stays NEUTRAL — no targeting, movement, or casting — until a
 *  wounding strike ROUSES it (World.resolveHit sets the per-actor aiAwakened latch).
 *  An OPEN registry: the engine seeds the built-in five (Conclave cultists,
 *  Migration herds, the Holdfast toll-wardens, Brigand bands, Wayfarers); a
 *  package adds its own species with registerDormantTag(tag, reset?) — never
 *  by editing this list. (A new species usually also wants a rouse rule —
 *  World.rouseRules in world.ts — which decides HOW a wounding hit wakes it.) */
export const DORMANT_TAGS = new Set<string>([
  'ritual_cultist', 'migrant', 'toll_bandit', 'brigand', 'wayfarer',
  // Extraction dispersal walkers: 'extraction_leaver' wakes on a wound (its
  // rouse rule in world.ts — the WARY temper); the '_resolute' variant has no
  // rouse rule and never wakes — skittish bodies and spent expeditions keep
  // walking even under fire.
  'extraction_leaver', 'extraction_leaver_resolute',
]);

/** A roused neutral COOLS BACK to dormant after disengagement. */
export interface NeutralResetRule {
  /** Seconds out of combat (no hit dealt OR taken) before it may re-dormant. */
  coolDownSecs: number;
  /** ...AND the nearest live player must be beyond this distance (you must RETREAT). */
  disengageDist: number;
}
/** LEASH-RECALL tunables: when a heeling minion is stuck or hopelessly far,
 *  it teleports home instead of perpetually locking its reservation away. */
const RECALL = {
  /** "No progress" = moved less than this since the window started. */
  stuckEps: 30,
  /** Seconds of no progress before the port. */
  stuckAfter: 3.0,
  /** Beyond this distance from the owner, port immediately. */
  hardDist: 2200,
  /** Per-minion re-port cooldown. */
  cooldown: 5,
};

/** Returns true when the minion was just recalled (skip normal heeling). */
function updateRecall(actor: Actor, world: World, dt: number): boolean {
  if (actor.anchoredImmobile || refreshMovementTether(actor, world)) return false;
  const owner = actor.owner;
  if (!owner || MONSTERS[actor.defId ?? '']?.noRecall) return false;
  actor.recallTimer -= dt;
  const port = (): boolean => {
    if (actor.recallTimer > 0) return false;
    actor.recallTimer = RECALL.cooldown;
    actor.lastProgress = undefined;
    const ang = rand(0, Math.PI * 2);
    world.teleportActor(actor, vec(
      owner.pos.x + Math.cos(ang) * 50, owner.pos.y + Math.sin(ang) * 50), '#b8a0e0', undefined, owner.tier);
    return true;
  };
  if (dist(actor.pos, owner.pos) > RECALL.hardDist) return port();
  const lp = actor.lastProgress;
  if (!lp) {
    actor.lastProgress = { x: actor.pos.x, y: actor.pos.y, at: world.time };
    return false;
  }
  if (Math.hypot(actor.pos.x - lp.x, actor.pos.y - lp.y) >= RECALL.stuckEps) {
    actor.lastProgress = { x: actor.pos.x, y: actor.pos.y, at: world.time };
    return false;
  }
  if (world.time - lp.at >= RECALL.stuckAfter) return port();
  return false;
}

/** Per-tag rouse-RESET rules (World.updateNeutralCooldown reads these generically). A
 *  DORMANT_TAGS tag ABSENT here NEVER cools down — latched-once (a betrayed ritual
 *  cultist never forgives). The toll wardens / migration herd / brigands lose interest
 *  if you back off without a fight — their aim is profit / passage, not slaughter. */
export const NEUTRAL_RESET: Record<string, NeutralResetRule> = {
  toll_bandit: { coolDownSecs: 8, disengageDist: 360 }, // wardens settle back to the gate (parley re-opens)
  migrant: { coolDownSecs: 6, disengageDist: 320 },     // the herd calms and resumes the march
  brigand: { coolDownSecs: 7, disengageDist: 420 },     // the band loses interest if you outrun them (must exceed aggroRadius)
  wayfarer: { coolDownSecs: 6, disengageDist: 300 },    // travelers FORGIVE — back off and they return to the road
  // ritual_cultist intentionally omitted — a roused cultist stays hostile.
};

/** Register a NEW dormant species: `tag` joins the dormancy gate (updateAI
 *  holds the body until aiAwakened), and `reset` — when given — lets a roused
 *  one cool back to neutral (omit it for latched-once hostility, the ritual-
 *  cultist temperament). Idempotent per tag: a Set membership carries no
 *  payload to fight over, and re-registering a reset simply retunes it (a
 *  package hot-reloading its own row must not warn). Call at module init from
 *  the package's own def file — the seed lists above never grow again. */
export function registerDormantTag(tag: string, reset?: NeutralResetRule): void {
  DORMANT_TAGS.add(tag);
  if (reset) NEUTRAL_RESET[tag] = reset;
}

/** What a wounding hit does to a dormant cohort of this tag (the world's
 *  rouseOnWound consults this beside its own live-overlay rows): woundFrac
 *  1 = any landed hit bites, lower = only past that life fraction; radius
 *  0 = only the struck one wakes, else every armed same-tag kin inside it. */
export interface RouseCfg {
  woundFrac: number; radius: number; visual?: RouseVisual; toast?: string; color: string; size?: number;
}

/** OPEN rouse registry — registerDormantTag's sibling: static rules a def
 *  file registers at module init (the lair fabric's vault warden). The
 *  world-state readers that must close over live overlay tuning stay in
 *  World.rouseRules; everything else belongs here, one call per tag. */
export const ROUSE_RULES: Record<string, () => RouseCfg | null> = {};
export function registerRouseRule(tag: string, cfg: () => RouseCfg | null): void {
  ROUSE_RULES[tag] = cfg;
}

/** THE TRUE-COLORS LAW — registerDormantTag's second sibling: a dormant
 *  species whose tag carries a colors row wears its CALM faction while
 *  un-roused and SWAPS to its true faction the moment the rouse latch sets
 *  (and back again when NEUTRAL_RESET cools it). The calm id is meant to be
 *  RELATION-LESS (no RELATIONS rows at all — the durance_toll pattern), so
 *  every hostileTo read between the sleeping crew and a zone's natives is
 *  false in BOTH directions by construction: an awake armed neutral (the
 *  croft warden) can never climb its ladder at a body the war ledger holds
 *  no verdict on. Roused, the crew stands in its true colors and every
 *  standing grudge (freehold|bandit) is LIVE again — a warden in sight
 *  honestly joins that fight, which is the feature, not a bug. The swap is
 *  the ENTIRE mechanism: no special case anywhere reads "warden" or "camp".
 *  Reconciled at updateAI's dormancy fork — the one place the latch already
 *  forks conduct — so colors can never drift from the state they claim. */
export interface DormantColorsRule { calm: string; roused: string }
export const DORMANT_COLORS: Record<string, DormantColorsRule> = {};
export function registerDormantColors(tag: string, rule: DormantColorsRule): void {
  DORMANT_COLORS[tag] = rule;
}

/** Wear the colors the latch says (no-op for tags without a row). */
function wearColors(actor: Actor, roused: boolean): void {
  const c = actor.tag !== undefined ? DORMANT_COLORS[actor.tag] : undefined;
  if (c) actor.faction = roused ? c.roused : c.calm;
}

// --- THE PACK LAYER's condition vocabulary (engine/pack.ts) -----------------
//
// registerAICondition has existed as an open seam with NOTHING registered
// through it — the DSL's last closed door, standing open onto an empty room.
// The social layer is its natural first tenant: every predicate below reads
// a stamp the pack sweep or updateMorale already wrote, so a rule that fires
// on it and the tell that DRAWS it are reading one number. Conduct and
// appearance cannot drift, which is the whole contract of the layer.
//
// Registered here rather than in pack.ts so that leaf stays pure (types,
// config and math only — the registerTellSource / mounts.ts idiom).

/** NERVE BELOW: this body's courage has frayed past `arg` (0..1) — the
 *  continuous shadow of MoraleSpec's binary break. Lets a craven CHANGE ITS
 *  CONDUCT as it loses heart (back away, call for help, spend its panic
 *  button) instead of fighting perfectly right up to the instant it bolts. */
registerAICondition('nerveBelow', (actor, _t, _ctx, arg) =>
  actor.aiNerve < (typeof arg === 'number' ? arg : 0.5));

/** WARDS NEAR: at least `arg` warded bodies (MoraleSpec.wardTo) are huddled
 *  at this one. THE MATRIARCH's trigger — "I am standing over my young" as
 *  something she can act on. Reads the pack sweep's own count, the same one
 *  the young's huddle is measured by. */
registerAICondition('wardsNear', (actor, _t, _ctx, arg) =>
  actor.broodNear >= (typeof arg === 'number' ? arg : 1));

/** PACK DRIVE ABOVE: the SQUAD's mean of a named drive has passed a
 *  threshold — a GROUP decision rather than an individual one. "The pack is
 *  hungry enough to promote you to prey" is one row of data; the crest every
 *  member wears is the same number, so you are warned before it is made.
 *  Squadless bodies read their OWN meter (packDriveOf — the pack of one),
 *  never a phantom 0. */
registerAICondition('packDrive', (actor, _t, _ctx, arg) => {
  const a = arg as { id?: string; above?: number; below?: number } | undefined;
  if (!a?.id) return false;
  const v = packDriveOf(actor, a.id);
  if (a.above !== undefined && v <= a.above) return false;
  if (a.below !== undefined && v >= a.below) return false;
  return a.above !== undefined || a.below !== undefined;
});

/** DORMANT = tag-gated neutral that hasn't been roused. THE predicate every
 *  fabric reads (one definition, never re-derived): the AI gate holds the
 *  brain, and the world's displacement physics — wind drift, knockback/pull
 *  shoves, the sky's own strikes (Zone.spareDormant) — treat the body as
 *  PLANTED: nothing environmental may scatter or provoke a sentry the player
 *  hasn't brought into play. Rousing (aiAwakened) lifts all of it at once. */
export function isDormant(a: Actor): boolean {
  return a.tag !== undefined && DORMANT_TAGS.has(a.tag) && !a.aiAwakened;
}

// === THE DUTY POST =============================================================
// PostSpec (brain.ts): a posted body belongs at a spot — a spawner's exact
// stamp (Actor.aiPost) or its first-tick anchor — and walks back whenever it
// strays, whether it was shoved, gale-blown, or roused and then reset. Pure
// conduct: no engine system needs to know WHY it moved.

/** The post itself: a spawner's exact stamp wins; else the first-tick anchor. */
function postOf(actor: Actor): Vec2 | undefined {
  return actor.postSpec ? (actor.aiPost ?? actor.aiAnchor) : undefined;
}

/** Walk a strayed posted body home. Hysteresis: the walk STARTS past the
 *  spec's slack and ENDS at POST_CFG.arrive (never jitters at the line);
 *  arriving re-plants the posted facing. Returns true while the walk owns
 *  the tick. Runs for dormant AND awake bodies — anchored ones never walk. */
function updatePostReturn(actor: Actor, world: World, dt: number): boolean {
  const home = postOf(actor);
  if (!home || actor.anchored) return false;
  const spec = actor.postSpec!;
  const d = dist(actor.pos, home);
  if (actor.postHoming ? d <= POST_CFG.arrive : d <= (spec.slack ?? POST_CFG.slack)) {
    if (actor.postHoming) {
      actor.postHoming = false;
      // Re-plant: the watch bearing is part of the post.
      if (actor.aiPostFacing !== undefined && !watchGazeActive(actor, world.time)) actor.facing = actor.aiPostFacing;
    }
    return false;
  }
  actor.postHoming = true;
  actor.facing = angleTo(actor.pos, home);
  moveToward(actor, world, home, dt * (spec.pace ?? POST_CFG.pace));
  return true;
}

/** The idle-life step: the walk home when strayed; at the post, a `hold`
 *  spec (the default) consumes the tick standing the watch — posted facing
 *  held, no wander, no squad drill — while hold:false falls through (the
 *  body merely ORBITS home, milling like anyone else until it strays). */
function updatePost(actor: Actor, world: World, dt: number): boolean {
  if (!actor.postSpec) return false;
  if (updatePostReturn(actor, world, dt)) return true;
  if (actor.postSpec.hold === false) return false;
  if (postOf(actor) === undefined) return false;
  if (actor.aiPostFacing !== undefined && !watchGazeActive(actor, world.time)) actor.facing = actor.aiPostFacing;
  return true; // stands the watch — the idle tick is consumed
}

// === THE HAUNT (BehaviorSpec.haunt — furniture to drift between) ===============
// The living town's first idle lever: a body with no foe in sight walks to a
// seat — a piece of furniture of a kind its spec names, within reach of its
// post — lingers there facing it, then picks another. Same story only (the
// tier fabric), the flow field walked (moveToward: tables and walls are
// rounded), a solid seat stood beside from the side the body arrives on, a
// walk-over seat stood on. Passive bodies run ONLY this (the passive gate);
// combat-capable ones reach it through the idle ladder like the wander.

/** The haunt spec a PASSIVE body wears — read off its def (the merged
 *  tuning never resolves for scenery; the brain's own row is the truth). */
function hauntSpecOf(actor: Actor): HauntSpec | undefined {
  const def = actor.defId ? MONSTERS[actor.defId] : undefined;
  return def?.brain?.behavior?.haunt ?? undefined;
}

/** THE HAUNT'S DIE (THE OFF-STREAM LAW — core/rng.ts withSeededRandom's
 *  doctrine, worn per body): a mulberry32 step on the actor's own state,
 *  seeded off its id. The global die never moves for a stroll, so every
 *  seeded rig's staging (a den's pairing sweep, a pack's social state)
 *  stands byte-identical whether or not the inn is full. */
function hauntRoll(actor: Actor): number {
  let t = (actor.hauntRng ?? ((actor.id * 0x9e3779b1) ^ 0x5eed1e55)) >>> 0;
  t = (t + 0x6d2b79f5) >>> 0;
  actor.hauntRng = t;
  let x = Math.imul(t ^ (t >>> 15), t | 1);
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
}
const hauntRange = (actor: Actor, lo: number, hi: number): number => lo + hauntRoll(actor) * (hi - lo);

/** True while the haunt owns the tick (walking to a seat, or lingering). */
function updateHaunt(actor: Actor, world: World, spec: HauntSpec, dt: number): boolean {
  if (actor.anchored) return false;
  const home = actor.aiPost ?? actor.aiAnchor;
  if (!home) return false;
  const now = world.time;
  const seat = actor.hauntSeat;
  if (seat) {
    const d = dist(actor.pos, seat);
    if (seat.until === undefined) {
      // Still walking there.
      if (d <= HAUNT_CFG.arrive) {
        const [lo, hi] = spec.linger ?? HAUNT_CFG.linger;
        seat.until = now + hauntRange(actor, lo, hi);
        actor.facing = angleTo(actor.pos, vec(seat.fx, seat.fy));
        return true;
      }
      if (now - seat.since > HAUNT_CFG.walkTimeout) { actor.hauntSeat = undefined; return true; } // a blocked way — try another
      // THE STORY LAW: a haunt never takes a stair — a stand this story's
      // field cannot reach is dropped, never elected across a crossing
      // (moveToward's stair election is the hunter's, not the guest's).
      const pf = world.pathField(actor.tier);
      if (pf?.pathStep && !pf.isWalkable(seat.x, seat.y)) { actor.hauntSeat = undefined; return true; }
      actor.facing = angleTo(actor.pos, seat);
      moveToward(actor, world, seat, dt * (spec.pace ?? HAUNT_CFG.pace));
      return true;
    }
    if (now < seat.until) {
      // Lingering: face the piece (a drinker faces the bar, a reader the shelf).
      if (Math.hypot(seat.fx - actor.pos.x, seat.fy - actor.pos.y) > 1) actor.facing = angleTo(actor.pos, vec(seat.fx, seat.fy));
      return true;
    }
    actor.hauntSeat = undefined;
  }
  // Pick the next seat: a piece of a named kind within reach of home, on
  // this body's story, never the one just left; sometimes a rest at home.
  if (hauntRoll(actor) < (spec.restChance ?? HAUNT_CFG.restChance)) {
    const [lo, hi] = HAUNT_CFG.rest;
    actor.hauntSeat = { x: home.x, y: home.y, fx: home.x, fy: home.y, since: now, until: dist(actor.pos, home) <= HAUNT_CFG.arrive ? now + hauntRange(actor, lo, hi) : undefined };
    return true;
  }
  const reach = spec.reach ?? HAUNT_CFG.reach;
  const last = seat;
  const rawDoodads = world.doodadsNear(home.x, home.y, reach);
  const cands = hauntCandsScratch;
  cands.length = 0;
  const actorTier = actor.tier ?? 0;
  for (let i = 0; i < rawDoodads.length; i++) {
    const o = rawDoodads[i];
    if (!spec.kinds.includes(o.kind) || (o.tier ?? 0) !== actorTier) continue;
    if (dist(o.pos, home) > reach) continue;
    if (last && Math.hypot(o.pos.x - last.fx, o.pos.y - last.fy) < 2) continue;
    cands.push(o);
  }
  if (!cands.length) return false;
  const piece = cands[Math.min(cands.length - 1, Math.floor(hauntRoll(actor) * cands.length))];
  // The stand: beside a solid piece (on the side the body arrives from, a
  // body's width out — or the far side, or a step nearer, whichever the
  // story's floor actually holds), on a walk-over one.
  let sx = piece.pos.x, sy = piece.pos.y;
  if (doodadRuleOf(piece.kind).blocksMove) {
    const ang = angleTo(piece.pos, actor.pos);
    const off = piece.radius + actor.radius + 4;
    let found = false;
    for (let ti = 0; ti < 5; ti++) {
      const a2 = ti === 0 ? ang : ti === 1 ? ang + Math.PI : ti === 2 ? ang + Math.PI / 2 : ti === 3 ? ang - Math.PI / 2 : ang;
      const o2 = ti === 4 ? off * 0.6 : off;
      const tx = piece.pos.x + Math.cos(a2) * o2, ty = piece.pos.y + Math.sin(a2) * o2;
      if (!world.walk?.regionAt || tierFloorAt(world.walk.regionAt(tx, ty), actorTier)) {
        sx = tx; sy = ty; found = true; break;
      }
    }
    if (!found) return false; // no honest stand on this story — the seat is not for us
  }
  // THE NAV SNAP: the stand must be ground the story's FIELD walks (a point
  // a body's width off a table can sit in a nav cell the table half-covers)
  // — snap it onto the field, and refuse a snap that lands somewhere else
  // (past a wall, in another room). This is what keeps moveToward honest:
  // a fieldable stand is never mistaken for another story's ground, so the
  // hunter's stair election never fires for a guest.
  const pf = world.pathField(actor.tier);
  if (pf?.snapToWalkable && !pf.isWalkable(sx, sy)) {
    const q = pf.snapToWalkable(vec(sx, sy));
    if (Math.hypot(q.x - piece.pos.x, q.y - piece.pos.y) > piece.radius + actor.radius * 2 + 30) return false;
    sx = q.x; sy = q.y;
  }
  actor.hauntSeat = { x: sx, y: sy, fx: piece.pos.x, fy: piece.pos.y, since: now };
  return true;
}

// === THE COMMAND FABRIC ========================================================
// Orders are open, data-driven VERBS an actor can be put UNDER: `kind` names a
// handler in this registry, and while the order stands the handler owns the
// actor's agenda each tick — marching it, posting it, or AIMING the normal
// pipeline at the order's quarry. New order verbs are new entries here (or
// registerCommandKind calls from packages), never engine edits. Who issues,
// to whom, and whether each recipient LISTENS is the caller's business
// (CommandMinionsEffect rolls obedienceOf + discipline before issuing).

/** Command-fabric tunables — the modular thresholds. Effect fields override
 *  per skill (CommandMinionsEffect.duration/markRadius/radius). */
export const COMMAND_CFG = {
  /** Seconds a default order stands. */
  duration: 6,
  /** Engagement radius around the MARK — how wide "whatever holds it" reads. */
  markRadius: 180,
  /** Close enough to the mark to count as arrived. */
  arriveDist: 55,
  /** Squad orders carry this far without an explicit radius (a howl is
   *  literal earshot). */
  earshot: 640,
  /** An aim point within this of a live foe PINS that foe (focus fire). */
  pinRadius: 52,
};

export interface CommandKindDef {
  id: string;
  /** Drive one tick under the order. Returns:
   *  - 'consumed': the handler moved/acted — skip the pipeline this tick;
   *  - 'done':     fulfilled — clear the order, the actor's own mind resumes;
   *  - an Actor:   fight THIS through the normal pipeline (the kernels own
   *                the cast/move interleave — the order only aims them);
   *  - undefined:  nothing to impose this tick — fall through unaimed. */
  step(actor: Actor, world: World, cmd: CommandState, dt: number):
    'consumed' | 'done' | Actor | undefined;
}

/** The open order registry — a new command verb is a new entry, not engine. */
export const COMMAND_KINDS: Record<string, CommandKindDef> = {};
export function registerCommandKind(def: CommandKindDef): void {
  COMMAND_KINDS[def.id] = def;
}
export function hasCommandKind(id: string): boolean { return !!COMMAND_KINDS[id]; }

/** Put an actor UNDER an order, now: the current agenda drops (target lock +
 *  grudge ledger cleared) so the order actually overrides — a cast already in
 *  flight resolves on its own and the actor obeys from its next free tick.
 *  Obedience is the CALLER's to roll (obedienceOf + issuer discipline). */
export function issueCommand(actor: Actor, cmd: CommandState): void {
  actor.throngCarried = false;
  actor.aiCommand = cmd;
  actor.aiTargetId = undefined;
  actor.threat.clear();
  actor.wanderDir = undefined;
}

/** The chance this actor ACCEPTS an order: last tick's RESOLVED tuning when
 *  it has one (machines shift it live — an enraged phase can go deaf), else
 *  the brain's own base. Unset = 1: a player's court obeys utterly; unruly
 *  packs dial it down in their MonsterDef brains. */
export function obedienceOf(actor: Actor): number {
  return actor.aiObedience
    ?? normalizeBrain(actor.brain ?? DEFAULT_BRAIN).base.obedience
    ?? 1;
}

/** Nearest live foe within `r` of `at` — what "whatever holds the mark" means. */
function foeNear(actor: Actor, world: World, at: Vec2, r: number): Actor | undefined {
  let best: Actor | undefined, bd = r, prey: Actor | undefined, preyD = r;
  const baseTuning = normalizeBrain(actor.brain ?? DEFAULT_BRAIN).base;
  const sourceTier = actor.tier ?? 0;
  const roster = world.actors;
  for (let i = 0; i < roster.length; i++) {
    const e = roster[i];
    if (e.passive || !isWorldEnemyOf(world, actor, e, sourceTier)) continue;
    if (!minionPreyInReach(actor, e) || !perceiveTarget(actor, e, world, baseTuning)) continue;
    const isIncidental = incidentalMinionPrey(actor, e);
    const lim = isIncidental ? preyD : bd;
    if (Math.abs(e.pos.x - at.x) >= lim || Math.abs(e.pos.y - at.y) >= lim) continue;
    const d = dist(e.pos, at);
    if (isIncidental) {
      if (d < preyD) { preyD = d; prey = e; }
    } else if (d < bd) { bd = d; best = e; }
  }
  return best ?? prey;
}

// ASSAULT — the flagship order (Command: Assault / a warcaller's bark): march
// on the mark and kill whatever holds it. The pinned quarry outranks
// geography; an empty mark, reached, means the order is fulfilled.
registerCommandKind({
  id: 'assault',
  step(actor, world, cmd, dt) {
    const pinned = cmd.targetId !== undefined ? world.actorById(cmd.targetId) : undefined;
    if (pinned && !pinned.dead && !pinned.downed && !pinned.untargetable
      && world.hostileTo(actor, pinned) && perceiveTarget(actor, pinned, world, normalizeBrain(actor.brain ?? DEFAULT_BRAIN).base)) {
      return pinned;
    }
    const detRange = Math.max(120, actor.sheet.get('detectionRange'));
    const foe = foeNear(actor, world, cmd.pos, Math.max(cmd.radius ?? COMMAND_CFG.markRadius, detRange))
      ?? foeNear(actor, world, actor.pos, detRange);
    if (foe) return foe;
    if (dist(actor.pos, cmd.pos) > COMMAND_CFG.arriveDist) {
      moveToward(actor, world, cmd.pos, dt, true);
      return 'consumed';
    }
    if (world.time < cmd.until) return 'consumed';
    return 'done';
  },
});

// minionCombat recall: keep following the issuer, even with prey beside us.
// Cancel the committed swing, but do not refund its cooldown or resources.
registerCommandKind({
  id: 'recall',
  step(actor, world, cmd, dt) {
    const keeper = cmd.issuerId !== undefined ? world.actorById(cmd.issuerId) : actor.owner;
    if (!keeper || keeper.dead || keeper.downed) return 'done';
    actor.casting = null;
    actor.aiTargetId = undefined;
    throngHeelOffset(actor, world.time, THRONG_HEEL_OFF);
    const goal = { x: keeper.pos.x + THRONG_HEEL_OFF.x,
      y: keeper.pos.y + THRONG_HEEL_OFF.y, tier: keeper.tier };
    if (dist(actor.pos, goal) > 24) {
      actor.companionReturnTo = keeper.id;
      moveToward(actor, world, goal, dt, true);
    }
    return 'consumed';
  },
});

// HOLD — stand the mark and repel what comes: assault's geometry, but an
// empty mark is a POST, not a finish line — held until the order expires.
registerCommandKind({
  id: 'hold',
  step(actor, world, cmd, dt) {
    const foe = foeNear(actor, world, cmd.pos, cmd.radius ?? COMMAND_CFG.markRadius);
    if (foe) return foe;
    if (dist(actor.pos, cmd.pos) > COMMAND_CFG.arriveDist) {
      moveToward(actor, world, cmd.pos, dt, true);
    }
    return 'consumed';
  },
});

// (The perception constants — cone width, rear hearing, the stealth shroud,
//  the alerted reach — live in SENSE_CFG (engine/watch.ts) so the scan, the
//  drawn cone and the probes read ONE source. Values unchanged.)
/** Brainless actors run the plain approach-and-attack bundle. */
const DEFAULT_BRAIN: BrainDef = {};
let activeRetreatTuning: BrainTuning | undefined;
let activeHarmonicCast = false;
let activeRoutine: RoutineState | null = null;

// === THE PIPELINE ==============================================================

export function updateAI(actor: Actor, world: World, dt: number): void {
  if (actor.seamlessSleep) return;
  if (actor.companionReturnTo !== undefined) actor.companionReturnTo = undefined; // no stale return line through any early exit
  if (actor.feedingMeal !== undefined) actor.feedingMeal = undefined; // feedingCue posture ends even on an early AI refusal.
  if (actor.summonReform || actor.channelFormation || actor.frameCharging || actor.frameState?.order || actor.frameState?.terminal) return;
  ensureMovementTether(actor);
  if (refreshMovementTether(actor, world)?.returning) return;
  // Skip ANY player seat (the local hero AND co-op allies) — they're driven by
  // World.applyInputs (OS / scripted / remote intent), never the monster brain.
  // A DOWNED body (a felled companion awaiting revival) doesn't scheme either.
  // A VACATED husk (the possession seam, engine/possess.ts) stands entranced:
  // a seat's home body is seat-driven or nobody-driven, never brain-driven —
  // without this line the brainless hero body would fall through to the
  // DEFAULT_BRAIN approach-and-attack bundle the moment its seat left it.
  if (actor.dead || actor.downed || world.seatOf(actor) || actor.vacated || actor.throngDriven || actor.throngCarried || actor.throngDive) return;
  // THE TIMEFLOW GATE (engine/timeflow.ts): a held body doesn't scheme —
  // stasis and a paused world skip the brain outright; fractional time
  // thinks (and so paces its cadences and kernels) in slow motion. Gated
  // HERE so every caller — the live loop, the balance sim — inherits it.
  const tf = world.timeflow.scaleFor(actor);
  if (tf <= 0) return;
  if (tf !== 1) dt *= tf;
  // Constructs (decoys included) act through the world, not the brain.
  if (actor.construct) return;
  // SEAMLESS RING-1 DROWSY GATE: un-aggro'd bodies far beyond the player's
  // active vicinity step their brain every 4th frame at 4x dt — patrols and
  // timers keep exact real-time pace at 1/4 CPU cost, snapping to full rate
  // the instant they aggro or enter liveAiRadiusPx.
  if (world.seamlessActorDrowsy(actor)) {
    if (((world.seamlessAiTickOrdinal + actor.id) & 3) !== 0) return;
    dt *= 4;
  }
  // A stalk-creep stamp lives one combat tick only — cleared here so idle
  // wander, orders and heel moves never pay a stale watched-freeze.
  if (actor.aiStalkCreep !== undefined) actor.aiStalkCreep = undefined;
  // The spawn ANCHOR: stamped on the FIRST tick (the PLACED position), so
  // arena-relative choreography (teleport-to-anchor, anchored rings) has a
  // home. Stamped ABOVE every hold-still early-out below (ambush, burrow,
  // passive, dormant) — a dormant sentry shoved off its mark must remember
  // where the mark WAS, not where it happened to stand when it woke.
  actor.aiAnchor ??= vec(actor.pos.x, actor.pos.y);
  // A posted body's watch bearing is part of the post (updatePostReturn
  // re-wears it on every re-plant).
  if (actor.postSpec) actor.aiPostFacing ??= actor.facing;
  // An ARMED ambusher IS scenery — no scheming until the world springs it.
  if (actor.ambushArmed) return;
  // AN ARRIVING body (THE EMERGENCE GRAMMAR — World.emergeBody's hold) is
  // still climbing out / condensing / falling in: no thinking until released.
  if (actor.emergeUntil !== undefined && actor.emergeUntil > world.time) return;
  // A BURROWED body is underground — stepBurrow owns it until the eruption.
  if (actor.burrow) return;
  // Scenery doesn't scheme: barrels, caches and townsfolk hold still —
  // unless the scenery wears a HAUNT (THE STROLLING SCENERY): then it keeps
  // every exemption a passive body has (untargeted, uncounted, unshoved)
  // and merely drifts between its seats. No other conduct runs.
  if (actor.passive) {
    const h = hauntSpecOf(actor);
    if (h && !isDormant(actor)) {
      actor.aiAnchor ??= vec(actor.pos.x, actor.pos.y); // home: where it was seated (the anchor stamp below never runs for scenery)
      updateHaunt(actor, world, h, dt);
    }
    return;
  }
  // DRIVEN actors (the caravan cart) are wheeled by an event tick, not a brain.
  if (actor.defId && MONSTERS[actor.defId]?.driven) return;
  // BRIDLED CAPARISON STEEDS (engine/caparisons.ts): while their owner sits in the
  // saddle, WASD/stick reins steer the steed directly; autonomous AI resumes afoot.
  if (actor.caparisonSteed && (actor.caparisonSteed.phase !== 'companion' || actor.dash)) return;
  // NEUTRAL-until-roused (Conclave cultists chanting in place, Migration herds ambling
  // through — wheeled by World.updateMigrants — and the Holdfast toll-wardens holding
  // the gate): dormant until a wounding hit sets aiAwakened (World.resolveHit). Per-
  // actor + tag-keyed (DORMANT_TAGS), so only the provoked one wakes and its kin hold,
  // and it's inert to every other actor. Once roused it falls through to its own brain.
  // A POSTED dormant body (a toll warden) that finds itself off its mark —
  // gale-drift from before it was planted, a shove, a rouse-and-retreat —
  // walks back and re-plants WITHOUT waking: the parley the player finds is
  // the one that was authored, wherever the sky has been in the meantime.
  // THE TRUE-COLORS LAW rides this same fork (wearColors): a colors-carrying
  // body wears its relation-less calm faction while it holds here, and its
  // true faction once roused past — reconciled where the latch already forks
  // conduct, so the worn faction can never drift from the dormancy it claims.
  if (isDormant(actor)) {
    wearColors(actor, false);
    updatePostReturn(actor, world, dt);
    return;
  }
  wearColors(actor, true);

  // An armed fuse burns down no matter what else is happening.
  if (actor.fuse !== undefined) {
    actor.fuse -= dt;
    if (actor.fuse <= 0) {
      actor.fuse = undefined;
      world.kill(actor); // a real death: xp, and the explodeOnDeath payload
    }
    return;
  }
  if (actor.leap) return; // airborne

  // WARD WATCHER (the add-gate): the moment no live actor carries the ward
  // tag, the ward SHATTERS — the visible links use this exact membership.
  if (actor.aiWardTag && !wardGuardians(actor, world.actors).length) {
    actor.untargetable = false;
    const cue = wardCueStyle(actor.wardCueProfile);
    world.flashes.push(combatCueFlash(actor.pos, 'ward_break', actor.radius + cue.pad, 0, cue.color));
    actor.aiWardTag = undefined;
    actor.aiWardNote = undefined;
    actor.wardCueProfile = undefined;
  }

  // A FEINT mid-flight drops its bar at the appointed beat — no payload,
  // just the bait (the stun-interrupt idiom: clearing casting is enough).
  // Every mind that read the bar spent its read on a lie.
  if (actor.aiFeintAt > 0 && world.time >= actor.aiFeintAt) {
    actor.aiFeintAt = 0;
    if (actor.casting && actor.casting.mode !== 'channel') actor.casting = null;
  }

  // Resolve the EFFECTIVE tuning this tick and run the machines (ladder,
  // script, rules, impulses) — phase transitions, cadences and rule actions
  // all fire in here.
  const norm = normalizeBrain(actor.brain ?? DEFAULT_BRAIN);
  const cogProfile = resolveCognitiveProfile(actor);
  let tuning = resolveEffectiveTuning(actor, world, norm, encounterOrderTuning(actor, world));
  activeRetreatTuning = tuning;
  const defRoutine = actor.defId ? MONSTERS[actor.defId]?.routine : undefined;
  if (defRoutine) {
    activeRoutine = evalActorRoutine(actor, world, defRoutine);
  } else {
    activeRoutine = null;
    if (actor.aiAsleep) { actor.aiAsleep = false; actor.tellNextAt = 0; }
  }
  const prevWarn = actor.aiTerritorialWarn;
  const nextWarn = !!(actor.watch?.posture === 'territorial' && !actor.juvenile
    && !actor.aggroed && actor.aiTargetId === undefined
    && watchValueOf(actor, actor.watch, world.time) >= WATCH_CFG.rungs.stir);
  if (nextWarn !== prevWarn) {
    actor.aiTerritorialWarn = nextWarn;
    actor.tellNextAt = 0;
  }
  if (actor.aiGrudgeTimer > 0) actor.aiGrudgeTimer = Math.max(0, actor.aiGrudgeTimer - dt);
  tickCadenceTimers(actor, world, dt);
  if (!actor.aiFleeing && tuning.type !== 'flee' && actor.aiFleeTimer > 0) actor.aiFleeTimer = 0;

  // Threat is a LEDGER, not a grudge: entries melt while unfed.
  if (actor.threat.size) {
    const decay = tuning.target?.threat?.decay ?? 0.08;
    for (const [id, v] of actor.threat) {
      const left = v * (1 - decay * dt);
      if (left < 0.5) actor.threat.delete(id); else actor.threat.set(id, left);
    }
  }

  // TEMPO bookkeeping: stamp this tick's kite spec (the retreat gate reads
  // it), and let the wind RECOVER while the actor isn't backpedaling.
  // Authored kite wins; otherwise every body that BREATHES wears the
  // default budget (living kiters always tire — the bestiary-wide chase
  // rhythm), and an explicitly CLEARED axis (tempo: null, preserved by
  // mergeTuning for exactly this read) winds nobody.
  const harmonicBody = isHarmonicBody(actor, tuning, tuning.move?.style ?? 'approach');
  const nextKiteSpec = harmonicBody
    ? undefined
    : tuning.tempo?.kite !== undefined
      ? (actor.aiKiteSpec && actor.aiKiteSpec !== BEHAVIOR_CFG.defaultKite
        ? (actor.aiKiteSpec.kite = tuning.tempo.kite, actor.aiKiteSpec.windedFor = tuning.tempo.windedFor, actor.aiKiteSpec)
        : { kite: tuning.tempo.kite, windedFor: tuning.tempo.windedFor })
      : tuning.tempo !== null && actor.breathes
        ? BEHAVIOR_CFG.defaultKite
        : undefined;
  if (actor.aiKiteSpec !== nextKiteSpec) actor.aiKiteSpec = nextKiteSpec;
  if (actor.aiObedience !== tuning.obedience) actor.aiObedience = tuning.obedience;
  if (actor.aiPrey !== tuning.target?.prey) actor.aiPrey = tuning.target?.prey;
  if (actor.aiSpacing !== undefined) actor.aiSpacing = undefined;
  if (actor.aiPathing !== tuning.move?.pathing) actor.aiPathing = tuning.move?.pathing;
  if (actor.aiHazardMode !== tuning.move?.hazards) actor.aiHazardMode = tuning.move?.hazards;
  if (actor.aiFlock !== tuning.behavior?.flock) actor.aiFlock = tuning.behavior?.flock;

  // THE WANTS (BrainDef.drives): meters drift on their clocks — events jump
  // them elsewhere (World.bumpDrives: kills feed, wounds sting). Seeded on
  // first sight of each spec, so every spawn path rolls its own appetites.
  if (norm.drives) {
    for (const id in norm.drives) {
      const spec = norm.drives[id];
      // A KEPT body sets its wild appetites down (DriveSpec.whileOwned
      // false): orders outrank appetite — the carrion lane's law, one lane
      // below. The meter EMPTIES rather than freezing, so every read of the
      // map — rules, tells, the pack fold — goes quiet with it by
      // construction; a released body re-seeds fresh.
      if (spec.whileOwned === false && actor.isMinion()) {
        actor.drives.delete(id);
        continue;
      }
      let v = actor.drives.get(id);
      if (v === undefined) {
        const s = spec.start ?? [0, 0];
        v = rand(s[0], s[1]);
      }
      if (spec.rise) v += spec.rise * dt;
      actor.drives.set(id, Math.max(0, Math.min(1, v)));
    }
  }
  tickInstinctDrives(actor, world, cogProfile, dt);
  if (actor.aiKiteAcc > 0 && world.time - actor.aiLastRetreatAt > 0.15) {
    actor.aiKiteAcc = Math.max(0, actor.aiKiteAcc - dt * 0.6);
  }
  // The movement DUTY CYCLE: locomotion breathes in bursts with dead stops
  // between (animal hesitation, human repositioning). A paused entity still
  // CASTS — the pause is your window, not its disarmament.
  let tempoPaused = false;
  const tp = tuning.tempo;
  if (tp?.moveFor && tp.pauseFor) {
    if (world.time >= actor.aiTempoUntil) {
      actor.aiTempoPaused = !actor.aiTempoPaused;
      const win = actor.aiTempoPaused ? tp.pauseFor : tp.moveFor;
      actor.aiTempoUntil = world.time + rand(win[0], win[1]);
    }
    tempoPaused = actor.aiTempoPaused;
  }

  // A flee is a TRANSIENT retreat (the flag) OR a whole disposition (the
  // 'flee' archetype: roused calves bolting down the herd's march line) —
  // either way it overrides everything until the actor escapes, then it
  // FIGHTS in the next zone.
  if (actor.aiFleeing || tuning.type === 'flee') return fleeStep(actor, world, dt);
  // Odyssey scouts hold the watch/warning until real sight arms the flee path.
  if (actor.tag === 'odyssey_scout') return;

  // MORALE: a broken actor routs — no casts, no schemes, just distance.
  if (updateMorale(actor, world, tuning, dt)) return;

  // READING THE CAST (BehaviorSpec.dodge): a player-brained sidestep out of
  // incoming telegraphs — a reflex that outranks every scheme below, but
  // never interrupts this body's OWN committed cast (that commitment is the
  // player's punish window, and fair is fair).
  if (updateDodge(actor, world, tuning, dt)) return;

  // MENDER PRE-PASS + RESERVES: an ally-targeted kit piece (clerics, spirit
  // menders) outranks the fight, and policy-reserved skills fire the moment
  // their condition holds. Actors without either fall through instantly.
  if (tryReserves(actor, world, tuning)) return;

  // COMMANDED (the order fabric): a standing order OWNS the agenda. The
  // kind's handler (COMMAND_KINDS — open registry) marches the actor, posts
  // it, or AIMS the pipeline at the order's quarry; its own hunt resumes
  // only when the order is fulfilled or expires. A cast already in flight
  // resolves untouched (moveActor gates rooted feet, canUse gates fresh
  // casts): the troops finish the swing, THEN obey. Any commanded actor
  // qualifies — your court, or a warcaller's pack (obedience was rolled at
  // issue; a deaf packmate never got the order at all).
  let ordered: Actor | undefined;
  if (actor.aiCommand) {
    const cmd = actor.aiCommand;
    const kindDef = COMMAND_KINDS[cmd.kind];
    if (!kindDef || cmd.until <= world.time) {
      actor.aiCommand = undefined;
    } else {
      // ELBOW ROOM on the march (BehaviorSpec.spacing): stamped BEFORE the
      // kind's handler walks, so moveToward's repulsion fans a commanded
      // band into the crescent the lever promises — an ordered squad no
      // longer files to the mark as a conga line.
      actor.aiSpacing = tuning.behavior?.spacing;
      const r = kindDef.step(actor, world, cmd, dt);
      if (r === 'done') actor.aiCommand = undefined;
      else if (r === 'consumed') return;
      else if (r) ordered = r;
    }
  }
  // THE STANDING ORDER (engine/companionStances.ts): the order BENEATH every
  // issued one — a command-shaped row the body wears permanently (a bonded
  // beast's stance), read through the SAME kind registry, only while no
  // issued order stands. An order outranks it for its moment; the instant
  // that order lapses (above), the standing conduct resumes — nothing to
  // re-issue, nothing to remember.
  if (!ordered && !actor.aiCommand && actor.standingOrder) {
    const kindDef = COMMAND_KINDS[actor.standingOrder.kind];
    if (kindDef) {
      actor.aiSpacing = tuning.behavior?.spacing;
      const r = kindDef.step(actor, world, actor.standingOrder, dt);
      if (r === 'consumed') return;
      else if (r && r !== 'done') ordered = r;
    }
  }

  // ---- PERCEPTION → the threat chart → a target --------------------------
  let { target, d: best } = acquireTarget(actor, world, tuning);
  const encounterOrder = !ordered && !actor.aiCommand && !actor.standingOrder ? encounterOrderTarget(actor, world) : undefined;
  if (encounterOrder && perceiveTarget(actor, encounterOrder, world, tuning)) { target = encounterOrder; best = dist(actor.pos, target.pos); actor.aiTargetId = target.id; }

  // The order's quarry OVERRIDES the actor's own pick — the commander aims
  // the pack; perception still ran its bookkeeping, but the blade goes
  // where it is pointed once its own senses confirm the quarry.
  if (ordered && perceiveTarget(actor, ordered, world, tuning)) {
    target = ordered;
    best = dist(actor.pos, ordered.pos);
    actor.aiTargetId = ordered.id;
  }

  // BODYGUARD DOCTRINE (minionFocusTaunted): inscribed minions actively seek
  // out and prioritize enemies afflicted with Taunted (from warcries, Provocation, etc.).
  if (actor.isMinion() && actor.owner && !ordered && actor.summonInst && !actor.anchoredImmobile) {
    const sTags = skillContextTags(actor.summonInst);
    const sExtra = instanceMods(actor.summonInst);
    if (actor.owner.sheet.get('minionFocusTaunted', sTags, sExtra) > 0) {
      const maxLeash = actor.guardMode ? 280 : 650;
      let bestTaunted: Actor | undefined;
      let bestTauntD = Infinity;
      for (let i = 0; i < world.actors.length; i++) {
        const e = world.actors[i];
        if (e.dead || e.untargetable || e.passive || !world.hostileTo(actor, e)) continue;
        if (!e.statuses.some(s => s.id === 'taunted' && s.remaining > 0)) continue;
        if (dist(e.pos, actor.owner.pos) > maxLeash) continue;
        const d = dist(actor.pos, e.pos);
        if (d < bestTauntD && perceiveTarget(actor, e, world, tuning)) {
          bestTauntD = d;
          bestTaunted = e;
        }
      }
      if (bestTaunted) {
        target = bestTaunted;
        best = bestTauntD;
        actor.aiTargetId = bestTaunted.id;
      }
    }
  }

  // DEFENSIVE PHALANX (squadMode): coordinated squads of 3 minions focus-fire
  // their squad leader's perceived target when within engagement leash.
  // Composes cleanly with guardMode (respects the 260px defensive perimeter).
  let squadMatesBuilt = false;
  if (actor.isMinion() && actor.squadMode && actor.owner && !ordered && !actor.anchoredImmobile) {
    const squadMates = squadMatesScratch;
    squadMates.length = 0;
    for (let i = 0; i < world.actors.length; i++) {
      const m = world.actors[i];
      if (!m.dead && m.owner === actor.owner && m.squadMode && !m.anchoredImmobile) squadMates.push(m);
    }
    squadMatesBuilt = true;
    const myIdx = squadMates.indexOf(actor);
    if (myIdx >= 0) {
      const leader = squadMates[Math.floor(myIdx / 3) * 3];
      if (leader && leader !== actor && leader.aiTargetId !== undefined) {
        const lTarget = world.actorById(leader.aiTargetId);
        const maxLeash = actor.guardMode ? 260 : 650;
        if (lTarget && !lTarget.dead && !lTarget.untargetable && world.hostileTo(actor, lTarget)
          && dist(lTarget.pos, actor.owner.pos) <= maxLeash
          && dist(lTarget.pos, actor.pos) <= 460
          && perceiveTarget(actor, lTarget, world, tuning)) {
          target = lTarget;
          best = dist(actor.pos, lTarget.pos);
          actor.aiTargetId = lTarget.id;
        }
      }
    }
  }

  // TAUNTED (the challenge fabric) — a LIVE taunt outranks the actor's own
  // pick AND any standing order once the taunter is perceived. A challenge
  // does not make a hidden body's current position known.
  // The taunter must still be a legal mark (alive, hostile, targetable);
  // ignoreTaunt brains — the un-cheesable bosses — shrug the retarget
  // exactly as they shrug decoys (the off-target damage penalty still
  // bites them at the damage chokepoint).
  if (!tuning.target?.ignoreTaunt && actor.statuses.length > 0) {
    let ts: (typeof actor.statuses)[number] | undefined;
    for (let si = 0; si < actor.statuses.length; si++) {
      const s = actor.statuses[si];
      if (s.id === 'taunted' && s.casterId !== undefined) { ts = s; break; }
    }
    const taunter = ts ? world.actorById(ts.casterId!) : undefined;
    if (taunter && !taunter.dead && !taunter.untargetable
      && world.hostileTo(actor, taunter) && perceiveTarget(actor, taunter, world, tuning)) {
      target = taunter;
      best = dist(actor.pos, taunter.pos);
      actor.aiTargetId = taunter.id;
      actor.aggroed = true;
    }
  }

  // TIER-2 SQUAD BLACKBOARD & COMMANDER ORCHESTRATION: live role coordination
  // (`shield_screen`, `pincer_envelop`, `focus_mark`, `rally_stand`) while a
  // Commander leads; instant fallback to native `ARCHETYPES` when uncommanded
  // or when the Commander falls.
  if (cogProfile.tierRank >= 2 && !actor.isMinion() && actor.team === 'enemy') {
    const tac = resolveTacticalCoordination(
      actor,
      world,
      cogProfile,
      tuning,
      target ?? undefined,
      best,
      !!(ordered || actor.aiCommand || actor.standingOrder),
    );
    tuning = tac.tuning;
    activeRetreatTuning = tuning;
    target = tac.target ?? null;
    best = tac.bestDist;
  }

  // CANDIED SCENT (scent_drawn): every 1.0s, afflicted enemies have a 50%
  // chance to voluntarily walk closer toward the scent's applier for 1.5s.
  if (!actor.isMinion() && !actor.anchoredImmobile && actor.statuses.length > 0) {
    const scent = actor.statuses.find(s => s.id === 'scent_drawn' && s.remaining > 0 && s.casterId !== undefined);
    if (scent) {
      if (world.time >= (scent.scentCheckAt ?? 0)) {
        scent.scentCheckAt = world.time + 1.0;
        if (chance(0.5)) scent.scentLureUntil = world.time + 1.5;
      }
      if (world.time < (scent.scentLureUntil ?? 0)) {
        const applier = world.actorById(scent.casterId!);
        if (applier && !applier.dead && !applier.untargetable) {
          const dApp = dist(actor.pos, applier.pos);
          if (dApp > actor.radius + applier.radius + 26) {
            actor.facing = angleTo(actor.pos, applier.pos);
            moveToward(actor, world, applier.pos, dt, true);
            return;
          }
        }
      }
    }
  }

  // THE FORECAST STAMP (the tell fabric's 'foecast' source): what this mind
  // just read off its quarry's hands — seconds left on the target's bar,
  // through the SAME castRemaining every targetCasting rule evaluates.
  // Stamped HERE, where the tick's lock is final, so the worn lean and the
  // conduct that answers the bar read one moment of one truth (drawn ==
  // decided); no lock reads 0. Costs one branch on the untargeted roster.
  actor.aiFoeCastSec = target ? castRemaining(target) : 0;

  // Owner-bound bodyguard: ordinary collision-aware movement and skill casts,
  // but the keeper's flank owns the movement goal even when foes retreat.
  if (actor.summonShell && actor.owner) {
    actor.pos = { ...actor.owner.pos }; actor.tier = actor.owner.tier;
    if (actor.owner.dead || actor.owner.downed || actor.shellGuard?.broken) return;
    if (target) {
      const inst = pickSkill(actor, world, dist(actor.pos, target.pos), tuning, target);
      if (inst) {
        useOn(actor, world, inst, target, tuning);
        actor.aiCooldown = Math.max(actor.aiCooldown, actor.summonShell.strikeInterval);
      }
    }
    return;
  }
  if (actor.summonEscort && actor.owner) {
    const bearing = target ? angleTo(actor.owner.pos, target.pos) : actor.owner.facing;
    const reach = actor.summonEscort.distance;
    const post = vec(actor.owner.pos.x + Math.cos(bearing) * reach,
      actor.owner.pos.y + Math.sin(bearing) * reach);
    if (dist(actor.pos, post) > 12) {
      if (updateRecall(actor, world, dt)) return;
      actor.facing = angleTo(actor.pos, post);
      moveToward(actor, world, post, dt);
    } else actor.lastProgress = undefined; // holding the post is not being stuck
    if (target) {
      const inst = pickSkill(actor, world, best, tuning, target);
      if (inst) useOn(actor, world, inst, target, tuning);
    }
    return;
  }

  // LEASH (TargetSpec.leash): guardians give up the marathon. Beyond the
  // tether they drop the lock and walk home (with hysteresis, so the edge
  // reads as straining at the chain, not flip-flop) — mending en route when
  // the data says so.
  const leash = tuning.target?.leash ?? actor.aiTerritory;
  if (leash && actor.aiAnchor && !actor.isMinion()) {
    const dHome = dist(actor.pos, actor.aiAnchor);
    const returnR = (leash as { returnRadius?: number }).returnRadius ?? leash.radius * 0.55;
    if (actor.aiPhase === 'leash_home') {
      if (dHome < returnR) {
        actor.aiPhase = '';
      } else {
        if (leash.heal) paidRecovery(actor, actor.healBy(actor.maxLife() * dt * 0.25), 'retreat');
        actor.facing = angleTo(actor.pos, actor.aiAnchor);
        moveToward(actor, world, actor.aiAnchor, dt);
        return;
      }
    } else if (dHome > leash.radius) {
      actor.aiPhase = 'leash_home';
      actor.aiTargetId = undefined;
      actor.aggroed = false;
      actor.threat.clear();
      actor.facing = angleTo(actor.pos, actor.aiAnchor);
      moveToward(actor, world, actor.aiAnchor, dt);
      return;
    }
  }

  if(actor.frameState&&world.frameArts.act(actor,target,point=>moveToward(actor,world,point,dt,true)))return;
  if (actor.cohortState && world.cohortArts.act(actor, target, dt, point => moveToward(actor, world, point, dt, true))) return;

  // Minions with nothing to fight heel back to their owner. Guard-stance
  // minions (Meat Shield) keep a SHORT leash — they disengage anything that
  // would drag them off their master's flank. An ORDERED quarry is exempt
  // from both leashes: the commander explicitly sent them.
  if (!target || (actor.isMinion() && !ordered && best > (actor.guardMode ? 260 : 700))) {
    // Losing sight does not order a dismount. The combat kernel holds a
    // rider in its saddle; idle wandering/owner heeling must do the same.
    // Explicit movement and dismount actions still go through the mover.
    if (actor.mountId !== undefined) return;
    // THE THRONG'S LOOSE RING (engine/throng.ts): a gathered body heels to
    // its own stable seat on a slow orbit around the keeper, with a tight
    // arrive tolerance — the cloud trails as a CLOUD, never a conga dot.
    // Classic minions heel dead-on with the classic 90px tolerance.
    let heelGoal: Vec2 | null = null;
    if (actor.owner && !actor.anchoredImmobile) {
      if (isThrongBody(actor)) {
        throngHeelOffset(actor, world.time, THRONG_HEEL_OFF);
        const gx = actor.owner.pos.x + THRONG_HEEL_OFF.x;
        const gy = actor.owner.pos.y + THRONG_HEEL_OFF.y;
        if (dist(actor.pos, vec(gx, gy)) > 24) heelGoal = vec(gx, gy);
      } else if (actor.squadMode) {
        // DEFENSIVE PHALANX (squadMode): group into tactical squads of 3.
        // Alone: wingmen flank their squad leader in a tight wedge (~48px).
        // Combined with Close Formation (guardMode): squads anchor angular
        // defensive sectors around the owner (~96px perimeter phalanx).
        const squadMates = squadMatesScratch;
        if (!squadMatesBuilt) {
          squadMates.length = 0;
          for (let i = 0; i < world.actors.length; i++) {
            const m = world.actors[i];
            if (!m.dead && m.owner === actor.owner && m.squadMode && !m.anchoredImmobile) squadMates.push(m);
          }
        }
        const myIdx = squadMates.indexOf(actor);
        if (myIdx >= 0) {
          const squadIdx = Math.floor(myIdx / 3);
          const slotInSquad = myIdx % 3;
          if (actor.guardMode) {
            const numSquads = Math.max(1, Math.ceil(squadMates.length / 3));
            const baseAng = actor.owner.facing + (squadIdx * Math.PI * 2) / numSquads + (slotInSquad - 1) * 0.38;
            const ringR = 92 + (slotInSquad === 0 ? 12 : 0);
            const post = vec(actor.owner.pos.x + Math.cos(baseAng) * ringR, actor.owner.pos.y + Math.sin(baseAng) * ringR);
            if (dist(actor.pos, post) > 28) heelGoal = post;
          } else {
            const leader = squadMates[squadIdx * 3];
            if (leader && leader !== actor) {
              const side = slotInSquad === 1 ? -1 : 1;
              const flankAng = leader.facing + side * 2.15;
              const post = vec(leader.pos.x + Math.cos(flankAng) * 48, leader.pos.y + Math.sin(flankAng) * 48);
              if (dist(actor.pos, post) > 36) heelGoal = post;
            } else if (dist(actor.pos, actor.owner.pos) > 105) {
              heelGoal = actor.owner.pos;
            }
          }
        } else if (dist(actor.pos, actor.owner.pos) > 90) {
          heelGoal = actor.owner.pos;
        }
      } else if (dist(actor.pos, actor.owner.pos) > 90) {
        heelGoal = actor.owner.pos;
      }
    }
    if (heelGoal) {
      // LEASH RECALL: a minion that can't make progress home (snagged on
      // terrain) or fell impossibly far behind TELEPORTS to its owner —
      // a reserved golem must never rot in a wall. Safe by construction:
      // this branch only runs with NO target, and an armed bomber fuse
      // early-returns long before the heel.
      if (actor.isMinion() && updateRecall(actor, world, dt)) return;
      // Small throng orbit corrections are idle formation, not a leash return.
      if (!isThrongBody(actor) || dist(actor.pos, heelGoal) > 90) actor.companionReturnTo = actor.owner!.id;
      actor.facing = angleTo(actor.pos, heelGoal);
      moveToward(actor, world, heelGoal, dt);
    }
    if (!target) {
      if (actor.aiPhase && actor.aiPhase !== 'leash_home' && actor.aiPhase !== 'idle' && actor.aiPhase !== 'wander') {
        actor.aiPhase = '';
      }
      // Idle stalkers fade back into their shroud.
      if (tuning.move?.shroud) setShroud(actor, true);
      // ALERTED but blind: stalk toward where the blow came from, searching.
      const unprovokedSolemn = !!(actor.solemnMarch && !actor.aiAwakened && actor.aiHitAt < 0);
      if (!unprovokedSolemn && world.time < actor.alertUntil && actor.alertFrom && !actor.isMinion()) {
        // THE INVESTIGATION CROSSES: a mark on another story is not "here"
        // at any flat distance — walk the crossing first (the goal carries
        // its story; the stair election reads it).
        const there = dist(actor.pos, actor.alertFrom) <= PERCEPTION_CFG.searchArrive
          && (actor.alertTier === undefined || actor.alertTier === actor.tier);
        if (!there) {
          actor.facing = angleTo(actor.pos, actor.alertFrom);
          moveToward(actor, world, { x: actor.alertFrom.x, y: actor.alertFrom.y, tier: actor.alertTier }, dt);
        } else {
          // Search the remembered place until the evidence expires. The turn
          // is visible in the body; no caption or omniscient pursuit needed.
          actor.facing += (tuning.perception?.searchTurn ?? PERCEPTION_CFG.searchTurnRadSec) * dt;
        }
        return;
      }
      if (world.time >= actor.alertUntil) actor.alertFrom = null;
      // TERRITORIAL WARNING STANCE: an unprovoked territorial watcher holds
      // its ground facing the intruder (watchGaze turns it; TERRITORIAL_TELLS
      // flares lowered horns + amber warning glow) instead of chasing across the pasture.
      if (actor.aiTerritorialWarn && !actor.isMinion()) {
        actor.wanderDir = undefined;
        return;
      }
      // PATROL: route-followers march their loop, camp to camp, until they
      // sight a foe (then they fall through to their brain and fight).
      if (actor.patrolRoute && actor.patrolRoute.length >= 2) {
        const node = actor.patrolRoute[actor.patrolIdx ?? 0];
        if (dist(actor.pos, node) < 40) {
          actor.patrolIdx = ((actor.patrolIdx ?? 0) + 1) % actor.patrolRoute.length;
        }
        actor.facing = angleTo(actor.pos, node);
        moveToward(actor, world, node, dt); // a full march, not the idle stroll
        return;
      }
      // Patrol rank-and-file heel to their leader — in FORMATION when the
      // squad or march drills one (ring / line / wedge / column / double_column / loose).
      if (actor.patrolFollow !== undefined) {
        const lead = world.actorById(actor.patrolFollow);
        if (lead && !lead.dead) {
          const post = formationPost(actor, world, lead, tuning) ?? lead.pos;
          const leash = actor.patrolFormation ? 12 : tuning.squad?.formation ? 24 : 60;
          if (dist(actor.pos, post) > leash) {
            actor.facing = angleTo(actor.pos, post);
            moveToward(actor, world, post, dt);
          } else {
            actor.facing = lead.facing;
          }
        }
        return;
      }
      // THE DUTY POST (PostSpec): a posted body strayed past its slack walks
      // home; standing ON it, a `hold` post consumes the idle tick (the
      // sentry at attention, watch bearing held) while hold:false merely
      // orbits (folk mill about the hearth, walked back when they stray).
      // Deliberately BELOW patrol routes and ABOVE lure/drives/wander: a
      // route or an order outranks the post; duty outranks curiosity.
      if (!actor.isMinion() && updatePost(actor, world, dt)) return;
      // THE TIER CHASE (engine/tiers.ts): a quarry that crossed a layer left
      // its pursuers a GOAL — the crossing it used (stamped by the ladder
      // toggle). Walk to the stair; stepping onto the link flips this body
      // through, and the ordinary re-acquire resumes the hunt on the other
      // side. Above the lure (a vanished quarry outranks a glow), below the
      // post (duty still outranks the grudge).
      if (!actor.aiTierGoal && !actor.isMinion() && actor.aiLastSeen
        && world.time - actor.aiLosSeenAt < 6) {
        // CHASE MEMORY (the ledger): the trail went cold mid-hunt — if a
        // fresh hostile crossing sits near where the quarry was last seen,
        // that stair IS the trail. Late pursuers follow it like the rest.
        const c = world.recentTierCrossing(actor);
        if (c) actor.aiTierGoal = { x: c.x, y: c.y, until: world.time + 8 };
      }
      if (actor.aiTierGoal && !actor.isMinion()) {
        const g = actor.aiTierGoal;
        if (world.time > g.until) actor.aiTierGoal = undefined;
        else {
          actor.facing = angleTo(actor.pos, g);
          moveToward(actor, world, g, dt);
          return;
        }
      }
      // LURE FABRIC (World.setLure/lureFor): a live lure — a charging survey
      // spire, a future bait or noise — DRAWS the unaware toward its point.
      // Idle-only by construction (this branch is targetless), so combat,
      // orders, morale and fear all outrank the pull; drives and squad
      // demeanor DEFER to it (a supernatural glow beats hunger's amble).
      // The standoff ring keeps the drawn milling around the light instead
      // of stacking onto it.
      if (!actor.isMinion()) {
        const lure = world.lureFor(actor);
        // (A lure on another story is never within standoff — the drawn
        // body walks the crossing first: the investigation-crosses law.)
        if (lure && (dist(actor.pos, lure.pos) > lure.standoff || (lure.tier !== undefined && lure.tier !== actor.tier))) {
          actor.facing = angleTo(actor.pos, lure.pos);
          moveToward(actor, world, { x: lure.pos.x, y: lure.pos.y, tier: lure.tier }, dt * lure.pace);
          return;
        }
      }
      // DRIVE-DRIVEN IDLE LIFE (BehaviorSpec.seek): wants pull the idle
      // body — hunger walks toward prey it can't yet see (scent outranges
      // the sight cone), greed toward unclaimed shinies. A drive rule
      // layers this on, so the pack MIGRATES when the meter runs high and
      // merely mills about when it doesn't.
      const seek = tuning.behavior?.seek;
      if (seek && !actor.isMinion()) {
        const range = seek.range ?? BEHAVIOR_CFG.seekRange;
        const prey = seek.what === 'prey' ? world.seekPrey(actor, range) : null;
        const goal: { x: number; y: number; tier?: number } | null = seek.what === 'prey'
          ? (prey ? { x: prey.pos.x, y: prey.pos.y, tier: prey.tier } : null)
          : world.seekLoot(actor, range);
        // (The goal carries its story: prey or a shiny on another story is
        // never "reached" flat — the seeker walks the crossing.)
        if (goal && (dist(actor.pos, goal) > 40 || (goal.tier !== undefined && goal.tier !== actor.tier))) {
          actor.facing = angleTo(actor.pos, goal);
          const rPace = activeRoutine && !activeRoutine.asleep ? activeRoutine.paceMul : 1;
          moveToward(actor, world, goal, dt * (seek.pace ?? 0.55) * rPace);
          return;
        }
      }
      // CIRCADIAN SLUMBER: unalerted wildlife & off-shift camp hands settle near
      // their home anchor and sleep (SLEEP_TELLS + collapsed sight cone).
      if (actor.aiAsleep && !actor.isMinion()) {
        if (actor.aiAnchor && dist(actor.pos, actor.aiAnchor) > ROUTINE_CFG.sleepHomeRadius) {
          actor.facing = angleTo(actor.pos, actor.aiAnchor);
          moveToward(actor, world, actor.aiAnchor, dt * 0.28);
        } else {
          actor.wanderDir = undefined;
        }
        return;
      }
      // Squad IDLE DEMEANOR: how the group carries itself with no foe in
      // sight — the militant drill, the lackadaisical amble with stragglers,
      // the idol-circling vigil, the stable stand/wander mix. Consumes the
      // tick when the demeanor moved (or deliberately stilled) this member.
      // CARRION FEEDING (MonsterDef.carrion): hurt and unbothered, the
      // scavenger noses to the nearest raisable corpse and eats it back to
      // health — and the corpse is GONE, denied to every spectre-reader and
      // corpse-raiser sharing the larder. OUTRANKS the squad's idle
      // demeanor: a wounded scavenger eats before it drills, or a pack
      // brain's amble would own every idle tick and the part would never
      // fire on exactly the kinds that pack.
      if (updateCarrion(actor, world, dt)) return;
      // MODULAR COGNITIVE TIERS (Out-of-Combat World Autonomy):
      //   Tier 0 (`tropism`): physical stimulus-gradient drift (blood, corpse, heat, clamor, mana)
      //   Tier 1 (`instinct`): homeostatic grazing, drinking, basking, scavenging & herd evasion
      //   Tier 3 (`radiant`): utility + HTN-lite faction agendas (hauling, building, digging, rites)
      if (!actor.isMinion()) {
        const idlePaceMul = activeRoutine && !activeRoutine.asleep ? activeRoutine.paceMul : 1;
        if (cogProfile.tier === 'tropism' && evaluateTropismIdle(actor, world, cogProfile, steerMove, dt, idlePaceMul)) return;
        if (cogProfile.tier === 'instinct' && evaluateInstinctIdle(actor, world, tuning, moveToward, dt, idlePaceMul)) return;
        if (cogProfile.tier === 'radiant' && evaluateRadiantIdle(actor, world, cogProfile, moveToward, dt, idlePaceMul)) return;
      }
      if (squadIdle(actor, world, tuning, dt)) return;
      // THE HAUNT (BehaviorSpec.haunt): furniture to drift between outranks
      // the aimless wander — the body has somewhere to be.
      if (tuning.behavior?.haunt && updateHaunt(actor, world, tuning.behavior.haunt, dt)) return;
      // SEAMLESS HOME TETHER: un-aggro'd ambient packs that strayed across a
      // region border while idle drift loosely back toward their home ground
      // (roaming patrols, warbands, and aggro'd pursuers cross freely).
      const homeGoal = !actor.isMinion() ? world.seamlessHomeTetherGoal(actor) : null;
      if (homeGoal) {
        actor.facing = angleTo(actor.pos, homeGoal);
        moveToward(actor, world, homeGoal, dt * 0.45);
        return;
      }
      // Idle WANDER: the zone lives whether or not you're watching.
      if (!actor.isMinion()) {
        actor.aiTimer -= dt;
        if (actor.aiTimer <= 0) {
          // An AIRBORNE FLOCK BODY never parks (a locust can't hover-stand), and
          // a grounded body that JUST finished a rest beat strolls next rather than
          // chaining dead-stops into a 20-second statue.
          const wasResting = actor.wanderDir === undefined && actor.aiIdleRolled;
          actor.aiIdleRolled = true;
          actor.aiTimer = rand(1.5, wasResting ? 3.2 : 4.5);
          const restless = (actor.aiFlock && actor.flying) || wasResting;
          if (!restless && Math.random() < 0.35) {
            actor.wanderDir = undefined;
          } else if (!actor.aiFlock && actor.aiAnchor && dist(actor.pos, actor.aiAnchor) > 95) {
            actor.wanderDir = angleTo(actor.pos, actor.aiAnchor) + rand(-1.05, 1.05);
          } else {
            actor.wanderDir = rand(0, Math.PI * 2);
          }
        }
        if (actor.wanderDir !== undefined) {
          actor.facing = actor.wanderDir;
          // a stroll, not a march (modulated by circadian/basking pace)
          const rPace = activeRoutine && !activeRoutine.asleep ? activeRoutine.paceMul : 1;
          steerMove(actor, world, Math.cos(actor.wanderDir), Math.sin(actor.wanderDir), dt * 0.35 * rPace);
        }
      }
      return;
    }
    // A minion whose only prey sits BEYOND its leash heels and lets it go —
    // it does not tug two ways at once (the v1 double-move quirk, retired).
    return;
  }
  actor.wanderDir = undefined; // combat focuses the mind
  if (actor.aiInstinctGoal) {
    if (actor.aiInstinctGoal.affordanceId !== undefined) {
      world.affordanceBoard?.().releaseSlot(actor.aiInstinctGoal.affordanceId, actor.id);
    }
    actor.aiInstinctGoal = undefined;
  }
  if (tryCombatAlarmSprint(actor, world, cogProfile, target, best, moveToward, dt)) return;
  if (actor.aiRadiantGoal) interruptRadiantForCombat(actor, world);

  // THE GLUTTON'S COMPULSION (carrion.combat): a feeder that keeps feeding
  // UNDER FIRE — mid-fight it noses to the nearest corpse in scent range and
  // eats, and the meal OWNS the tick: it does not fight while it feeds, and
  // that open window is the meal's whole price. Wild bodies only — a
  // summoned copy fights its keeper's fight and eats on idle like any
  // scavenger (orders outrank appetite; parity with the idle lane's law).
  if (!actor.isMinion() && updateCarrion(actor, world, dt, true)) return;

  // ELBOW ROOM (BehaviorSpec.spacing): closing movement repels off the
  // nearest packmate this tick — moveToward reads the stamp.
  actor.aiSpacing = tuning.behavior?.spacing;

  // THE UNWATCHED ADVANCE (BehaviorSpec.stalk): "watched" = the quarry's
  // facing bears on this body within the arc AND the sight line is open.
  // Stamped per combat tick; moveToward folds the creep into every closing
  // step. Movement only — a watched stalker in reach still bites.
  const stalk = tuning.behavior?.stalk;
  if (stalk) {
    const off = Math.abs(angleDiff(target.facing, angleTo(target.pos, actor.pos)));
    const halfArc = ((stalk.arcDeg ?? BEHAVIOR_CFG.stalkArc) * Math.PI / 180) / 2;
    if (off <= halfArc && world.lineOfSight(target.pos, actor.pos, target.tier, actor.tier)) {
      actor.aiStalkCreep = stalk.creep ?? BEHAVIOR_CFG.stalkCreep;
    }
  }

  // LIVE AIM (BehaviorSpec.steerAim): the monster's "cursor" rides the prey
  // every tick — guided flights (guidePower, innate or a granted support
  // like puppet_strings) curve after it mid-flight, the player's own
  // marionette hand extended into the bestiary.
  const steer = tuning.behavior?.steerAim;
  if (steer && target) {
    const h = BEHAVIOR_CFG.steerHorizon * (steer.lead ?? 0);
    actor.aimPos = vec(target.pos.x + target.velEst.x * h, target.pos.y + target.velEst.y * h);
  }

  // A stalker that swapped to an unshrouded style de-cloaks.
  if (!tuning.move?.shroud && actor.aiShrouded) setShroud(actor, false);

  actor.facing = angleTo(actor.pos, target.pos);

  // FUSE ARMING: ordnance arms at range regardless of archetype — the bomber
  // preset carries the defaults; ANY brain can declare fuseRange and become
  // a walking bomb.
  const fuseActive = tuning.type === 'bomber' || norm.fuseRange !== undefined;
  if (fuseActive) {
    const trigger = (norm.fuseRange ?? 50) + actor.radius + target.radius;
    if (best <= trigger) {
      actor.fuse = norm.fuseTime ?? 0.7;
      return;
    }
  }

  // ---- SQUAD GATES ---------------------------------------------------------
  const squad = tuning.squad;
  if (squad && target) {
    // Focus fire: the rank-and-file adopt the leader's prey.
    if (squad.focusLeader && !actor.squadLeader && actor.squadId !== undefined) {
      const lead = resolveSquadLeader(actor, world);
      const lt = lead?.aiTargetId !== undefined ? world.actorById(lead.aiTargetId) : undefined;
      if (lt && !lt.dead && !lt.passive && world.hostileTo(actor, lt)
        && minionPreyInReach(actor, lt)
        && (!incidentalMinionPrey(actor, lt) || incidentalMinionPrey(actor, target))
        && perceiveTarget(actor, lt, world, tuning)) {
        target = lt;
        best = segsHittable(target)
          ? dist(actor.pos, nearestBody(target, actor.pos).pos)
          : actorAnatomyRig(target)
            ? Math.max(0, reachTo(target, actor.pos) + target.radius)
            : dist(actor.pos, target.pos);
        actor.aiTargetId = lt.id;
        actor.facing = angleTo(actor.pos, target.pos);
      }
    }
    // MUSTER: hold the prowl ring until the band has numbers (blood up
    // commits early). Squadless muster counts nearby KIN, like the old
    // pack brain, so summoned hunters still coordinate. A muster is a
    // TACTIC, not a lock: the requirement caps at the kin actually ALIVE
    // to answer (the last wolf hunts alone), and past `patience` seconds
    // of unfulfilled waiting the hunger wins — no more prowling a slow
    // player to the horizon forever.
    if (squad.muster) {
      const m = squad.muster;
      let engaged = 0;
      let kin = 0;
      const scanR = Math.max(m.radius * 2.5, 900);
      const pool = world.actorsNear(target.pos.x, target.pos.y, scanR, musterNearScratch);
      for (let mi = 0; mi < pool.length; mi++) {
        const a = pool[mi];
        if (a.dead || !areActorsAllied(actor, a)) continue;
        if (actor.squadId !== undefined
          ? a.squadId !== actor.squadId
          : (a.faction !== actor.faction || a === actor)) continue;
        kin++;
        if (dist(a.pos, target.pos) < m.radius) engaged++;
      }
      if (actor.squadId === undefined) { kin++; engaged++; } // self, kin-counted implicitly above otherwise
      const bloodied = actor.life < actor.maxLife() * (m.bloodiedAt ?? 0.9);
      const closePressed = best <= 135 || (actor.aiHitAt >= 0 && world.time - actor.aiHitAt < 4);
      const need = Math.min(m.count, Math.max(1, kin));
      const patienceSpent = m.patience !== undefined && actor.aiEngagedAt >= 0
        && world.time - actor.aiEngagedAt >= m.patience;
      if (engaged < need && !bloodied && !closePressed && !patienceSpent) {
        // not yet: prowl a wide circle around the prey — and no casting;
        // a waiting wolf doesn't spend its teeth.
        runKernel('prowl', makeCtx(actor, world, target, best, dt, tuning, norm, true, tempoPaused));
        return;
      }
    }
    // ENGAGE TOKENS: only so many blades in the target's face at once; an
    // approached or struck packmate engages immediately, and distant waiting
    // packmates circle at their current distance without ever backing away.
    const directEngage = best <= 140 || (actor.aiHitAt >= 0 && world.time - actor.aiHitAt < 4);
    if (squad.tokens && actor.squadId !== undefined
      && !directEngage
      && !world.requestEngage(actor, target.id, squad.tokens)) {
      const ctx = makeCtx(actor, world, target, best, dt, tuning, norm, false, tempoPaused);
      const waitRing = Math.min(Math.max(best, 140), Math.max(190, ringOf(ctx).desired + 90));
      ctx.spec = { ...ctx.spec, style: 'orbit', ring: waitRing };
      runKernel('orbit', ctx);
      return;
    }
  }

  // ---- THE KERNEL: cast/move interleave, per style ---------------------------
  // A MOUNTED rider doesn't steer — the beast carries it (updateMounts pins
  // the saddle); it holds and casts, a walking tower's teeth. This is the
  // ENGAGED path — the only one that claims encircle ring slots.
  const ctx = makeCtx(actor, world, target, best, dt, tuning, norm, false, tempoPaused, true);
  // THE INTENT LAYER (engine/intent.ts): decide what comes next before the feet move.
  // Only a body that carries an intent reaches it, so every other body is untouched.
  const intent = cogProfile.tier === 'tropism' ? undefined : intentSpecOf(actor, tuning);
  if (intent) stepIntent(ctx, intent);
  else if (actor.aiStance) actor.aiStance = undefined;
  // THE SHIFT BEAT: a body whose stance just changed plants and squares up to its prey,
  // wearing its new posture, before its feet turn or its hands start anything new.
  if (intent && world.time < actor.aiShiftUntil) {
    actor.facing = angleTo(actor.pos, target.pos);
    return;
  }
  runKernel(actor.mountId !== undefined ? 'hold' : ctx.spec.style ?? 'approach', ctx);
}

/** The intent an enemy acts on while the A/B lever is on: its brain's own axis, else its
 *  kernel bucket's default. A player's minion, form or claimed beast never reads one, so
 *  a tamed body's last wild decision cannot narrow its kit. */
function intentSpecOf(a: Actor, tuning: BrainTuning): IntentSpec | undefined {
  return a.team === 'enemy' && INTENT_CFG.enabled ? intentOf(tuning) : undefined;
}

/** A body a commander hangs back for: a living, acting ally inside its ward. */
const isWardAlly = (a: Actor, x: Actor, ward: number): boolean =>
  x !== a && !x.dead && areActorsAllied(a, x) && !x.construct && !x.passive && dist(a.pos, x.pos) < ward;

/** May this body's feet go where its intent works? Only if the kernel that will run
 *  follows: a mounted body holds, and a commander with nobody in its ward runs its
 *  `alone` kernel. Fixed-band kernels choose only among skills that reach from where
 *  they stand. */
function followsIntent(ctx: KernelCtx): boolean {
  const { a, world, spec } = ctx;
  if (a.mountId !== undefined) return false;
  let style = spec.style ?? 'approach';
  if (style === 'hoverAllies' && a.team === 'enemy') {
    const ward = spec.hoverWard ?? 700;
    const cands = world.actorsNear(a.pos.x, a.pos.y, ward, aiWardScratch);
    let any = false;
    for (let i = 0; i < cands.length; i++) {
      if (isWardAlly(a, cands[i], ward)) { any = true; break; }
    }
    if (!any) style = spec.alone ?? 'approach';
  }
  return INTENT_CFG.followers.includes(style);
}

/** How far a skill reaches as the picker reads it (support skills from way back). */
function pickRange(actor: Actor, s: SkillInstance, policy: SkillPolicy): number {
  if (policy.supportRange && (s.def.tags.includes('buff') || s.def.delivery.type === 'summon')) {
    return Math.max(skillAIRange(actor, s), policy.supportRange);
  }
  return skillAIRange(actor, s);
}

const EMPTY_SKILL_POLICY: SkillPolicy = {};
let intentHostActor!: Actor;
let intentHostWorld!: World;
let intentHostTarget!: Actor;
let intentHostPolicy: SkillPolicy = EMPTY_SKILL_POLICY;
let intentHostReserved: ReadonlySet<string> | undefined;

const sharedIntentHost: IntentHost = {
  options: intentOptionsScratch,
  canFire: s => skillCanFire(intentHostActor, intentHostWorld, s, intentHostTarget, intentHostReserved),
  hasTarget: s => intentHostWorld.targetingFinds(intentHostActor, s, intentHostTarget.pos, true),
  range: s => pickRange(intentHostActor, s, intentHostPolicy),
  hurts: s => skillCanHurt(s.def),
  comfort: (s, at) => bandMul(intentHostPolicy, s, at),
  bar: s => windupOf(intentHostActor, s),
  speed: 0,
  follows: false,
};

function intentHost(ctx: KernelCtx): IntentHost {
  const { a, world, target } = ctx;
  const policy = ctx.tuning.skillUse ?? EMPTY_SKILL_POLICY;
  const reserved = fillReservedSet(policy.reserve, intentReservedScratch);
  intentOptionsScratch.length = 0;
  for (let i = 0; i < a.skills.length; i++) {
    const s = a.skills[i];
    if (s && s.def.ai && !reserved?.has(s.def.id) && !a.aiSkillBans?.has(s.def.id)) {
      intentOptionsScratch.push(s);
    }
  }
  intentHostActor = a;
  intentHostWorld = world;
  intentHostTarget = target;
  intentHostPolicy = policy;
  intentHostReserved = reserved;
  sharedIntentHost.speed = a.sheet.get('moveSpeed');
  sharedIntentHost.follows = followsIntent(ctx);
  return sharedIntentHost;
}

/** One beat of the intent layer. A decision is only revisited on the think clock, or
 *  at once when its skill was spent (useOn), so a body never flip-flops tick to tick. */
function stepIntent(ctx: KernelCtx, spec: IntentSpec): void {
  const { a, world, target, d } = ctx;
  // Busy hands read every skill as unready, so a body mid-cast or mid-recovery keeps its
  // decision and thinks again at the first tick it can act (the ready ring's rule).
  if (!a.canAct() || !thinkDue(a, world, spec)) return;
  const host = intentHost(ctx);
  // THE STANCE first (engine/intent.ts stepStance): a body whose stance just changed
  // decides afresh under the new one.
  const choice = host.follows && kitKeepChoice(a.defId ? MONSTERS[a.defId] : undefined) > 0;
  const shifted = stepStance(a, world, spec, ctx.tuning.type, host, choice);
  const standing = a.aiIntent;
  if (standing && !standing.spent && !shifted) {
    const inst = findSkillById(host.options, standing.id);
    const ready = !!inst && host.canFire(inst);
    const holds = !!inst && world.time < standing.until && (standing.waiting ? !ready && host.hasTarget(inst) : ready);
    if (holds) return;
    a.aiIntent = undefined;
  }
  // THE CHAOS BUDGET (phase 8): the row it spends from, none for a dim mind.
  const chaos = chaosBudgetOf(spec, ctx.tuning.move?.pathing === 'none');
  a.aiIntent = decideIntent(a, world, target, d, spec, ctx.tuning.skillUse ?? EMPTY_SKILL_POLICY, host, standing?.id, chaos) ?? undefined;
  if (a.aiIntent && !a.aiIntent.waiting) SIM_TAP.current?.onDecide?.(a, !!a.aiIntent.offBook);
}

/** Is a body still on its way to its intent, so other skills may fire en route? Yes
 *  while it waits on a cooldown, or while the walk into the intent's reach would take
 *  longer than INTENT_CFG.enRouteSec, or once it stands in reach and still cannot press
 *  it (no line of fire, nothing to target): only a short walk holds the hands. Never
 *  once the intent itself can fire. */
function intentEnRoute(a: Actor, intent: StandingIntent, best: number, usable: SkillInstance[], policy: SkillPolicy): boolean {
  if (findSkillById(usable, intent.id)) return false;
  if (intent.waiting) return true;
  const inst = findSkillById(a.skills, intent.id);
  if (!inst?.def.ai) return true;
  const gap = best - pickRange(a, inst, policy);
  return gap <= 0 || gap / Math.max(40, a.sheet.get('moveSpeed')) > INTENT_CFG.enRouteSec;
}

/** The stance a body's feet read: its own, while the intent layer speaks for it. */
function stanceOf(ctx: KernelCtx): StanceDef | undefined {
  const s = ctx.a.aiStance;
  return s && intentSpecOf(ctx.a, ctx.tuning) ? STANCES[s] : undefined;
}

const ringOutScratch = { keep: 0, desired: 0, reach: 0 };

/** The ring an intent asks for: inside its skill's range, at its own keepDistance if it
 *  has one, and walking in to melee still takes a closer token. Null: no intent speaks, or
 *  the decision works wherever the body stands (INTENT_CFG.placeless). */
function intentRing(ctx: KernelCtx, full: { keep: number; desired: number; reach: number }): { keep: number; desired: number; reach: number } | null {
  const { a, world, target } = ctx;
  const intent = a.aiIntent;
  // While cornered in Counter-Stance, drop standoff rings and fight at melee reach.
  if (!intent || a.aiCorneredTimer > 0 || !intentSpecOf(a, ctx.tuning) || !followsIntent(ctx)) return null;
  const inst = findSkillById(a.skills, intent.id);
  if (!inst?.def.ai || INTENT_CFG.placeless.includes(inst.def.delivery.type)) return null;
  const r = pickRange(a, inst, ctx.tuning.skillUse ?? EMPTY_SKILL_POLICY);
  const ask = inst.def.ai.keepDistance ?? 0;
  // With nothing in the kit asking for distance, the plain ring already closes to the
  // kit's shortest reach, where this skill works too. The feet keep it, and only the
  // hands follow the decision: a ring at 0.8 of a ground skill's range held a swarm
  // out of its own claws.
  if (ask <= 0 && full.keep <= 0) return null;
  // A kiter keeping its distance (engine/intent.ts, its stance or the plain ring's way)
  // moves no feet for a decision that works only inside that distance; its hands use it if
  // it reaches.
  if (a.aiKiteKeep > 0 && (ask > 0 ? ask : r) < a.aiKiteKeep) return null;
  // Its stance says how much of that distance the feet keep: a pressing body shoots from
  // close in (data/aiIntent.ts STANCES keepMul). A stance that closes — or a waiting
  // cooldown intent — NEVER backs away (`keep = 0`), while still stopping its approach at `desired`.
  const stance = a.aiStance ? STANCES[a.aiStance] : undefined;
  const desired = ask > 0 ? Math.min(ask * (stance?.keepMul ?? 1), r * INTENT_CFG.ring.rangedMax) : Math.max(20, r * INTENT_CFG.ring.meleeFrac);
  if (desired <= BEHAVIOR_CFG.closers.within && !claimCloser(target, a, world, ctx.spec.closers)) return null;
  const longDisarmed = !!intent.waiting && a.aiStance !== 'keep'
    && ((a.cooldowns.get(inst.def.id) ?? 0) > 6 || (!a.canAfford(a.skillCost(inst)) && a.sheet.get('manaRegen') <= 0));
  ringOutScratch.keep = !longDisarmed && ask > 0 && !stance?.closes ? desired : 0;
  ringOutScratch.desired = desired;
  ringOutScratch.reach = full.reach;
  return ringOutScratch;
}

// === MACHINES ==================================================================
// Ladder phases (v1, kept one-way), the script FSM (re-entrant, goto-driven),
// rules (condition→behavior), impulses (periodic sugar) — resolved into ONE
// effective tuning per tick; scripted beats fire from in here.

const sharedAICtxNearScratch: Actor[] = [];
let cachedAICtxWorld: World | null = null;
const sharedAICtx: AICtx = {
  time: 0,
  actors: [],
  actorsNear: (x, y, r, out) => cachedAICtxWorld!.actorsNear(x, y, r, out ?? sharedAICtxNearScratch),
  alliedTo: (a, b) => areActorsAllied(a, b),
  hostileTo: (a, b) => cachedAICtxWorld!.hostileTo(a, b),
  lineOfSight: (a, b, aTier, bTier) =>
    cachedAICtxWorld!.lineOfSight(vec(a.x, a.y), vec(b.x, b.y), aTier, bTier),
  factionDrive: (id, faction) => cachedAICtxWorld!.sim.drives.get(id, faction),
  dayPhase: () => skyEnvironmentOf(cachedAICtxWorld!).phase,
  radiance: () => skyEnvironmentOf(cachedAICtxWorld!).radiance,
  weather: () => skyEnvironmentOf(cachedAICtxWorld!).weatherKind,
  sheltered: () => skyEnvironmentOf(cachedAICtxWorld!).sheltered,
};

function aiCtxOf(world: World): AICtx {
  cachedAICtxWorld = world;
  sharedAICtx.time = world.time;
  sharedAICtx.actors = world.actors;
  return sharedAICtx;
}

const BASE_RESOLVED = new WeakMap<NormalizedBrain, BrainTuning>();
const LAYER_TUNING_CACHE = new WeakMap<BrainTuning, BrainTuning>();
const TYPE_TUNING_CACHE = new Map<string, BrainTuning>();
const ACTOR_MERGED_TUNING = new WeakMap<Actor, { layers: BrainTuning[]; result: BrainTuning }>();

function resolvedBaseOf(norm: NormalizedBrain): BrainTuning {
  let r = BASE_RESOLVED.get(norm);
  if (!r) {
    r = mergeTuning(tuningOf(norm.base));
    BASE_RESOLVED.set(norm, r);
  }
  return r;
}

function cachedTuningOf(layer: BrainTuning): BrainTuning {
  if (!layer.type) return layer; // preserve explicit `null` axis tombstones for mergeTuning(...layers)
  let r = LAYER_TUNING_CACHE.get(layer);
  if (!r) {
    const merged = tuningOf(layer);
    if (layer.move === null) merged.move = null;
    if (layer.target === null) merged.target = null;
    if (layer.perception === null) merged.perception = null;
    if (layer.skillUse === null) merged.skillUse = null;
    if (layer.morale === null) merged.morale = null;
    if (layer.squad === null) merged.squad = null;
    if (layer.behavior === null) merged.behavior = null;
    r = merged;
    LAYER_TUNING_CACHE.set(layer, r);
  }
  return r;
}

function cachedTypeTuningOf(type: NonNullable<BrainTuning['type']>): BrainTuning {
  let r = TYPE_TUNING_CACHE.get(type);
  if (!r) {
    r = tuningOf({ type });
    TYPE_TUNING_CACHE.set(type, r);
  }
  return r;
}

function resolveEffectiveTuning(
  actor: Actor, world: World, norm: NormalizedBrain, encounterCombat: BrainTuning | undefined,
): BrainTuning {
  const layers = resolveLayersScratch;
  layers.length = 0;
  const base = resolvedBaseOf(norm);
  layers.push(base);
  resolveMachineLayers(actor, world, norm, layers);
  if (encounterCombat) layers.push(encounterCombat);
  if (layers.length === 1) return base;
  const memo = ACTOR_MERGED_TUNING.get(actor);
  if (memo && memo.layers.length === layers.length) {
    let match = true;
    for (let i = 0; i < layers.length; i++) {
      if (memo.layers[i] !== layers[i]) { match = false; break; }
    }
    if (match) return memo.result;
  }
  const result = mergeTuning(...layers);
  ACTOR_MERGED_TUNING.set(actor, { layers: layers.slice(), result });
  return result;
}

function resolveMachineLayers(actor: Actor, world: World, norm: NormalizedBrain, outLayers: BrainTuning[]): void {
  const t = world.time;
  const hasPhases = !!norm.phases?.length;
  const hasScript = !!norm.script?.length;
  const hasRules = norm.rules.length > 0;
  const lastTarget = (hasPhases || hasScript || hasRules) && actor.aiTargetId !== undefined
    ? (world.actorById(actor.aiTargetId) ?? null) : null;
  const ctx = (hasScript || hasRules) ? aiCtxOf(world) : undefined;

  // --- the CYCLE: a strict looping duty cycle of tunings --------------------
  // "Hold off, rush, hold off" — exact alternation on rolled windows, never
  // drifting. Beneath phases/rules, so sharper machines override it.
  if (norm.cycle && norm.cycle.length) {
    if (actor.aiCycleAt === 0) {
      actor.aiCycleIdx = 0;
      actor.aiCycleAt = t + rand(norm.cycle[0].for[0], norm.cycle[0].for[1]);
    } else if (t >= actor.aiCycleAt) {
      actor.aiCycleIdx = (actor.aiCycleIdx + 1) % norm.cycle.length;
      const step = norm.cycle[actor.aiCycleIdx];
      actor.aiCycleAt = t + rand(step.for[0], step.for[1]);
    }
    outLayers.push(cachedTuningOf(norm.cycle[actor.aiCycleIdx % norm.cycle.length].use));
  }

  // --- the HP LADDER (v1): one-way, deepest-entered wins -------------------
  if (hasPhases) {
    const frac = actor.life / Math.max(1, actor.maxLife());
    let deepest = -1;
    for (let i = 0; i < norm.phases!.length; i++) {
      const phase = norm.phases![i];
      if ((!hasScript || phase.flee) && frac <= phase.atLifeFrac) deepest = i;
    }
    if (deepest > actor.aiPhaseIdx) {
      actor.aiPhaseIdx = deepest;
      actor.aiPhaseSince = t;
      actor.tellNextAt = t; // A discrete stance change is ready for the next world render.
      const ph = norm.phases![deepest];
      actor.sheet.setSource(hasScript ? 'aiRetreat' : 'aiPhase', ph.mods ?? []);
      world.onBrainPhaseEnter(actor, ph); // sets aiFleeing for flee phases
      if (ph.onEnter) runAIActions(world, actor, ph.onEnter, lastTarget);
      if (!hasScript) resetCadences(actor, ph.cadences, t);
    }
    const phase = actor.aiPhaseIdx >= 0 ? norm.phases![actor.aiPhaseIdx] : undefined;
    if (phase && !hasScript) {
      tickCadences(actor, world, phase.cadences, lastTarget);
      if (phase.use) outLayers.push(cachedTuningOf(phase.use));
      else if (phase.type) outLayers.push(cachedTypeTuningOf(phase.type));
    }
  }

  // --- the SCRIPT FSM: explicit goto transitions, re-entrant phases ---------
  if (hasScript && !(actor.aiFleeing && norm.phases?.[actor.aiPhaseIdx]?.flee)) {
    if (actor.aiScriptIdx < 0) {
      enterScriptPhase(actor, world, norm, 0, lastTarget);
    } else {
      const cur = norm.script![actor.aiScriptIdx];
      for (const g of cur.goto ?? []) {
        if (g.atLifeFrac !== undefined
          && actor.life / Math.max(1, actor.maxLife()) > g.atLifeFrac) continue;
        if (g.after !== undefined && t - actor.aiPhaseAt < g.after) continue;
        if (g.tagCleared !== undefined
          && world.actors.some(x => !x.dead && x.tag === g.tagCleared)) continue;
        if (g.when !== undefined && !evalCondition(g.when, actor, lastTarget, ctx!)) continue;
        if (g.when?.chance !== undefined && Math.random() >= g.when.chance) continue;
        const to = typeof g.to === 'number'
          ? g.to : norm.script!.findIndex(p => p.id === g.to);
        if (to >= 0 && to < norm.script!.length) {
          if (cur.onExit) runAIActions(world, actor, cur.onExit, lastTarget);
          enterScriptPhase(actor, world, norm, to, lastTarget);
        }
        break;
      }
    }
    const cur = norm.script![actor.aiScriptIdx];
    if (cur) {
      tickCadences(actor, world, cur.cadences, lastTarget);
      if (cur.use) outLayers.push(cachedTuningOf(cur.use));
    }
  }

  // --- RULES: the condition→behavior DSL ------------------------------------
  if (hasRules) {
    const states = actor.aiRuleState ??= [];
    for (let i = 0; i < norm.rules.length; i++) {
      const rule = norm.rules[i];
      const st = states[i] ??= { until: 0, readyAt: 0, fired: false };
      let active: boolean;
      if (rule.once && st.fired) {
        // A fired once-rule LATCHES its overrides forever (the enrage that
        // never cools) — its actions never repeat.
        active = !!rule.use;
      } else {
        const holdActive = st.until > t;
        const level = evalCondition(rule.when, actor, lastTarget, ctx!);
        // Plain rules are LEVEL-triggered (active while true); hold/every
        // rules are WINDOW-triggered (active only inside their hold).
        active = holdActive || (!rule.every && !rule.hold && level);
        if (level && !holdActive && t >= st.readyAt) {
          if (rule.when.chance === undefined || Math.random() < rule.when.chance) {
            st.fired = true;
            const hold = rule.hold ? rand(rule.hold[0], rule.hold[1]) : 0;
            st.until = t + hold;
            st.readyAt = rule.every
              ? st.until + rand(rule.every[0], rule.every[1])
              : t + (rule.cooldown ?? 1);
            if (rule.enemySignal) {
              world.showEnemySignal(actor,rule.enemySignal,lastTarget,rand(-10,10));
            } else if (rule.announce) {
              world.text(vec(actor.pos.x, actor.pos.y - 20), rule.announce, '#e8d44a', 13);
            }
            if (rule.actions) runAIActions(world, actor, rule.actions, lastTarget);
            if (hold > 0) active = true;
          } else {
            st.readyAt = t + (rule.cooldown ?? 1); // failed the roll: try again later
          }
        }
      }
      if (rule.wornPart && !!st.active !== active) {
        st.active=active;
        actor.tellNextAt=t;
      }
      if (active && rule.use) outLayers.push(cachedTuningOf(rule.use));
    }
  }

  // --- IMPULSES (v1 sugar): periodic archetype bursts ------------------------
  const previousImpulse = actor.aiImpulseType;
  const previousPreparation = actor.aiImpulsePending;
  if (norm.impulses && norm.impulses.length && !actor.aiFleeing) {
    if (actor.aiImpulseType && t >= actor.aiImpulseUntil) actor.aiImpulseType = undefined;
    if (!actor.aiImpulseType && t >= actor.aiImpulseNext) {
      const lead = Math.max(0, norm.impulseWindup ?? 0);
      const imp = nextImpulse(actor, world, norm.impulses, lead);
      if (imp) {
        actor.aiImpulseType = imp.type;
        actor.aiImpulseUntil = t + rand(imp.duration[0], imp.duration[1]);
        // Start the next preparation inside the usual gap whenever it is long enough.
        actor.aiImpulseNext = actor.aiImpulseUntil + Math.max(0, rand(imp.every[0], imp.every[1]) - lead);
        if (imp.announce) world.text(vec(actor.pos.x, actor.pos.y - 20), imp.announce, '#e8d44a', 13);
      }
    }
  } else {
    actor.aiImpulseType = undefined;
    actor.aiImpulsePending = undefined;
  }
  if (previousImpulse !== actor.aiImpulseType || previousPreparation !== actor.aiImpulsePending) actor.tellNextAt = t;
  if (actor.aiImpulseType) outLayers.push(cachedTypeTuningOf(actor.aiImpulseType));

  // --- the TUNING GRAFT: the per-BODY layer stamped by events/skills --------
  // (Actor.aiTuning). Merged LAST — the world's hand outranks the body's own
  // machines while the graft stands; clearing it restores the native brain.
  if (actor.aiTuning) outLayers.push(cachedTuningOf(actor.aiTuning));
}

/** Select once. A warned impulse commits only against the lock that saw the full wind-up. */
function nextImpulse(actor: Actor, world: World, choices: BrainImpulse[], lead: number): BrainImpulse | undefined {
  if (!lead) {
    actor.aiImpulsePending = undefined;
    return choices[Math.floor(Math.random() * choices.length)];
  }
  const target = actor.aiTargetId === undefined ? undefined : world.actorById(actor.aiTargetId);
  if (!target || !isWorldEnemyOf(world, actor, target, actor.tier)) {
    actor.aiImpulsePending = undefined;
    return;
  }
  const pending = actor.aiImpulsePending;
  if (pending && (pending.targetId !== target.id || !choices.includes(pending.impulse))) {
    actor.aiImpulsePending = undefined;
    return;
  }
  if (!pending) {
    actor.aiImpulsePending = { impulse:choices[Math.floor(Math.random() * choices.length)], targetId:target.id, commitAt:world.time + lead };
    return;
  }
  if (world.time < pending.commitAt) return;
  actor.aiImpulsePending = undefined;
  return pending.impulse;
}

function enterScriptPhase(
  actor: Actor, world: World, norm: NormalizedBrain, idx: number, lastTarget: Actor | null,
): void {
  const ph = norm.script![idx];
  if (ph.wornPart || norm.script![actor.aiScriptIdx]?.wornPart) actor.tellNextAt = world.time;
  actor.aiScriptIdx = idx;
  actor.aiPhaseAt = world.time;
  actor.sheet.setSource('aiPhase', ph.mods ?? []);
  if (ph.announce) world.text(vec(actor.pos.x, actor.pos.y - 26), ph.announce, '#ffd700', 16);
  if (ph.rewardGems) for (let i = 0; i < ph.rewardGems; i++) world.dropGemAt(actor.pos);
  if (ph.onEnter) runAIActions(world, actor, ph.onEnter, lastTarget);
  resetCadences(actor, ph.cadences, world.time);
}

function resetCadences(actor: Actor, cadences: PhaseCadence[] | undefined, t: number): void {
  actor.aiCadenceAt = cadences?.map(c => t + (c.first ?? c.every) + rand(0, c.jitter ?? 0));
}

function tickCadences(
  actor: Actor, world: World, cadences: PhaseCadence[] | undefined, lastTarget: Actor | null,
): void {
  if (!cadences || !actor.aiCadenceAt) return;
  for (let i = 0; i < cadences.length && i < actor.aiCadenceAt.length; i++) {
    if (world.time < actor.aiCadenceAt[i]) continue;
    actor.aiCadenceAt[i] = world.time + cadences[i].every
      + rand(-(cadences[i].jitter ?? 0), cadences[i].jitter ?? 0);
    runAIActions(world, actor, cadences[i].actions, lastTarget);
  }
}

// === MORALE ====================================================================

/** The nearest thing worth fleeing: enemies normally; for the SKITTISH,
 *  ANY non-kin body counts — a hare doesn't check allegiances. */
function moraleNearestThreat(actor: Actor, world: World, skittish: boolean): Vec2 | null {
  let from: Vec2 | null = null;
  let bd = Infinity;
  const nearPool = world.actorsNear(actor.pos.x, actor.pos.y, 950, aiMoraleScratch);
  const scan = (roster: readonly Actor[]): void => {
    if (skittish) {
      for (let i = 0; i < roster.length; i++) {
        const a = roster[i];
        if (a === actor || a.dead || a.passive || a.construct || a.untargetable) continue;
        if (a.defId === actor.defId) continue; // kin don't spook kin
        if (actor.squadId !== undefined && a.squadId === actor.squadId) continue;
        if (Math.abs(actor.pos.x - a.pos.x) >= bd || Math.abs(actor.pos.y - a.pos.y) >= bd) continue;
        if (a.sheet.get('invisible') > 0) continue;
        const d = dist(actor.pos, a.pos);
        if (d < bd) { bd = d; from = a.pos; }
      }
      return;
    }
    const sourceTier = actor.tier ?? 0;
    for (let i = 0; i < roster.length; i++) {
      const e = roster[i];
      if (e.passive || !isWorldEnemyOf(world, actor, e, sourceTier)) continue;
      if (Math.abs(actor.pos.x - e.pos.x) >= bd || Math.abs(actor.pos.y - e.pos.y) >= bd) continue;
      if (e.sheet.get('invisible') > 0) continue;
      const d = dist(actor.pos, e.pos);
      if (d < bd) { bd = d; from = e.pos; }
    }
  };
  scan(nearPool);
  if (!from && world.actors.length > nearPool.length) scan(world.actors);
  return from ?? actor.aiLastSeen ?? null;
}

function moraleRout(actor: Actor, world: World, tuning: BrainTuning, dt: number): boolean {
  if (actor.aiCorneredTimer > 0 && !actor.isPanicked()) {
    actor.aiMoraleUntil = 0;
    return false;
  }
  actor.aiNerve = PACK_CFG.nerve.routed;
  const m = tuning.morale;
  // THE WARD (MoraleSpec.wardTo — engine/pack.ts): safety is a BODY, not
  // a bolt-hole. A frightened ward runs to the nearest living guardian
  // and huddles at her flank rather than scattering; only when none
  // stands does it fall through to the ordinary flight. Checked BEFORE
  // the doodad refuge — kin outrank cover.
  if (m?.wardTo && wardStep(actor, world, m.wardTo, dt)) return true;
  // REFUGE (MonsterDef.refuge): a routed creature with a bolt-hole makes
  // FOR it instead of merely running — and slips away on arrival (the
  // frog's dive). Falls through to the ordinary rout when none is near.
  if (actor.refuge && refugeStep(actor, world, dt)) return true;
  // Run from the nearest visible threat (memory of the last target serves
  // when nothing is in sight — panic doesn't reason). JUKE-movers flee in
  // hooks and freezes (the hare's flight); skittish/unarmed prey use 8-ray
  // open-ground escape so they curve out of corners instead of wedging.
  const from = moraleNearestThreat(actor, world, !!m?.skittish);
  if (from) {
    if (tuning.move?.style === 'juke') {
      jukeAway(actor, world, from, dt, tuning.move);
    } else if (m?.skittish || !isArmedCombatant(actor, tuning)) {
      const ang = chooseOpenEscapeAngle(actor, world, from);
      actor.facing = ang;
      retreatMove(actor, world, Math.cos(ang), Math.sin(ang), dt);
    } else {
      actor.facing = angleTo(actor.pos, from);
      if (!moveAway(actor, world, from, dt) && actor.aiCorneredTimer > 0 && !actor.isPanicked()) {
        actor.aiMoraleUntil = 0;
        return false; // wall-pinned armed combatant turns and fights immediately!
      }
    }
  }
  return true;
}

/** Whether it dares. Returns true while ROUTING (the tick is consumed: run). */
function updateMorale(actor: Actor, world: World, tuning: BrainTuning, dt: number): boolean {
  // THE NERVE (engine/pack.ts): every return below stamps Actor.aiNerve —
  // MoraleSpec's binary break as its own continuous shadow, derived from
  // the SAME terms this function already evaluates (never a second opinion
  // computed elsewhere). A craven's collapsing posture therefore tracks its
  // real courage by construction; the tell layer cannot flatter or lie.
  if (actor.aiMoraleUntil > world.time) return moraleRout(actor, world, tuning, dt);
  // PANIC (StatusDef.panic — the fear CC class): a status-driven rout that
  // overrides the body's own courage spec entirely — the bravest wall flees
  // while horrified. Rides the SAME rout (refuges, jukes, squad dynamics),
  // so fear composes with every flight behavior already authored.
  if (actor.isPanicked()) return moraleRout(actor, world, tuning, dt);
  const m = tuning.morale;
  if (!m || (m.breakAtLife === undefined && !m.breakOutnumbered && !m.skittish)) {
    actor.aiNerve = 1;
    return false;
  }
  // SKITTISH: anything non-kin inside the bubble is reason enough to bolt.
  // The scan tracks the NEAREST intruder rather than stopping at the first,
  // so the nerve can fray on approach (a hare is uneasy before it runs);
  // the bolt decision is identical — beyond skittishReach * radius,
  // nerveFromProximity clamps to 1 and cannot trigger the bolt.
  let skittishNerve = 1;
  if (m.skittish) {
    let near = Infinity;
    const skittishR = m.skittish.radius * (activeRoutine ? activeRoutine.skittishMul : 1);
    const senseR = skittishR * Math.max(1, PACK_CFG.nerve.skittishReach);
    const cands = world.actorsNear(actor.pos.x, actor.pos.y, senseR, aiMoraleScratch);
    for (let i = 0; i < cands.length; i++) {
      const a = cands[i];
      if (a === actor || a.dead || a.passive || a.construct || a.untargetable) continue;
      if (a.defId === actor.defId) continue;
      if (actor.squadId !== undefined && a.squadId === actor.squadId) continue;
      if (a.sheet.get('invisible') > 0) continue;
      const d = dist(actor.pos, a.pos);
      if (d < near) near = d;
    }
    skittishNerve = nerveFromProximity(near, skittishR);
    if (near <= skittishR && actor.aiSkittishCooldown <= 0) {
      if (actor.aiAsleep) { actor.aiAsleep = false; actor.tellNextAt = 0; }
      const dur = m.skittish.duration ?? [1.2, 2.2];
      const boltSec = rand(dur[0], dur[1]);
      actor.aiMoraleUntil = world.time + boltSec;
      const [glo, ghi] = CADENCE_CFG.skittishGlanceSec;
      actor.aiSkittishCooldown = boltSec + aiMotorRange(actor, world, glo, ghi);
      return moraleRout(actor, world, tuning, dt);
    }
  }
  // Courage holds while the squad leader stands close — and so does the
  // NERVE: a body emboldened by its captain reads bold, which is precisely
  // the information "kill the captain" is built on.
  if (m.boldNearLeader && actor.squadId !== undefined && !actor.squadLeader) {
    const lead = resolveSquadLeader(actor, world);
    if (lead && dist(actor.pos, lead.pos) <= m.boldNearLeader) {
      actor.aiNerve = 1;
      return false;
    }
  }
  let breaks = false;
  let nerve = skittishNerve;
  const frac = actor.life / Math.max(1, actor.maxLife());
  if (m.breakAtLife !== undefined) {
    nerve = Math.min(nerve, nerveFromLife(frac, m.breakAtLife));
    if (frac >= m.breakAtLife && !m.breakOutnumbered) {
      actor.aiMoraleBroke = false; // recovered above the line: courage re-arms
    } else if (frac < m.breakAtLife && !actor.aiMoraleBroke) {
      // ONE rout per crossing — a coward that already ran and is still
      // cornered turns desperate rather than fleeing forever.
      actor.aiMoraleBroke = true;
      breaks = true;
    }
  }
  if (m.breakOutnumbered) {
    const { deficit, radius } = m.breakOutnumbered;
    let foes = 0, friends = 0;
    const sourceTier = actor.tier ?? 0;
    const cands = world.actorsNear(actor.pos.x, actor.pos.y, radius, aiMoraleScratch);
    for (let i = 0; i < cands.length; i++) {
      const a = cands[i];
      if (a.dead || a.passive || a.construct) continue;
      if (dist(a.pos, actor.pos) > radius) continue;
      if (areActorsAllied(actor, a)) friends++;
      else if (isWorldEnemyOf(world, actor, a, sourceTier)) foes++;
    }
    nerve = Math.min(nerve, nerveFromOdds(foes, friends, deficit));
    if (foes - friends <= 0 && (m.breakAtLife === undefined || frac >= m.breakAtLife)) {
      actor.aiMoraleBroke = false;
    } else if (!breaks && !actor.aiMoraleBroke && foes - friends >= deficit) {
      actor.aiMoraleBroke = true;
      breaks = true;
    }
  }
  if (!breaks) {
    actor.aiNerve = nerve;
    return false;
  }
  world.breakMorale(actor, m.rallyAfter ?? 3);
  return moraleRout(actor, world, tuning, dt);
}

/** THE WARD's step (MoraleSpec.wardTo): make for the nearest living
 *  guardian and HUDDLE at her flank. The refuge machinery with a body for
 *  a bolt-hole — same shape, same fall-through (no guardian in reach = the
 *  ordinary rout), so the young's flight composes with jukes, panic and
 *  every other flight lever already authored. Returns true when it owned
 *  the tick. Deliberately un-cached: guardians MOVE, and a stale goal is
 *  exactly the bug that would make a den read as a spawn point. */
function wardStep(
  actor: Actor, world: World, ward: { kin: string; seek?: number }, dt: number,
): boolean {
  const reach = ward.seek ?? PACK_CFG.ward.seek;
  let best: Actor | null = null;
  let bd = reach;
  const cands = world.actorsNear(actor.pos.x, actor.pos.y, reach, aiMoraleScratch);
  for (let i = 0; i < cands.length; i++) {
    const o = cands[i];
    if (o === actor || o.dead || !areActorsAllied(actor, o)) continue;
    if (o.defId !== ward.kin && o.tag !== ward.kin && o.faction !== ward.kin) continue;
    const d = dist(actor.pos, o.pos);
    if (d < bd) { bd = d; best = o; }
  }
  if (!best) return false;
  // Arrived: hold at her flank facing OUT (the huddle reads as a huddle,
  // not as a body stuck in a wall). Still consumes the tick — a warded
  // juvenile does not resume fighting just because it stopped running.
  if (bd <= best.radius * PACK_CFG.ward.huddleMul) {
    actor.facing = angleTo(best.pos, actor.pos);
    return true;
  }
  actor.facing = angleTo(actor.pos, best.pos);
  moveToward(actor, world, best.pos, dt);
  return true;
}

// === READING THE CAST ===========================================================

/** The telegraph-evade reflex (BehaviorSpec.dodge). Watches the world's
 *  imminent threats to this body (un-exploded blast discs; enemy cast bars
 *  stamped onto the ground it stands on), rolls the READ once per telegraph,
 *  waits out the reaction, then DIVES radially clear. The dive owns the tick
 *  (no casting, no scheming — dodging is a commitment); a body mid-cast of
 *  its own never dives. Returns true while it consumed the tick. */
function updateDodge(actor: Actor, world: World, tuning: BrainTuning, dt: number): boolean {
  // A dive in progress runs to its exit (or its window's end).
  if (actor.aiDodgeExit) {
    if (world.time >= actor.aiDodgeUntil || dist(actor.pos, actor.aiDodgeExit) < 14) {
      actor.aiDodgeExit = undefined;
    } else {
      actor.facing = angleTo(actor.pos, actor.aiDodgeExit);
      moveToward(actor, world, actor.aiDodgeExit, dt);
      return true;
    }
  }
  const spec = tuning.behavior?.dodge;
  if (!spec) return false;
  const threat = world.imminentThreatTo(actor, spec.pad ?? BEHAVIOR_CFG.dodgePad);
  if (!threat) {
    actor.aiDodgeRef = undefined;
    return false;
  }
  if (threat.ref !== actor.aiDodgeRef) {
    // A FRESH telegraph: one roll decides whether this mind reads it at
    // all, and the reaction window decides how late the feet answer. The
    // READ happens even mid-swing — busy hands don't blind the eyes.
    actor.aiDodgeRef = threat.ref;
    actor.aiDodgeRead = Math.random() < (spec.chance ?? 1);
    const rw = spec.reaction ?? BEHAVIOR_CFG.dodgeReaction;
    actor.aiDodgeAt = world.time + rand(rw[0], rw[1]);
  }
  if (!actor.aiDodgeRead || world.time < actor.aiDodgeAt) return false;
  // The BODY may still be locked: mid-cast of its own (a commitment the
  // player can punish — it finishes the swing or eats the blast), mid-dash
  // (the world carries it), or anchored on a garrison perch. The mind has
  // read the threat; the feet answer the moment they're free.
  if (actor.casting || actor.dash || actor.garrison) return false;
  // EXIT GEOMETRY (dodge.exit): 'nearest' takes the shortest line out;
  // 'away' clears through the far side from the CASTER (ranged minds open
  // distance as they dive); 'lateral' crosses perpendicular to the
  // caster's line — the player-strafe dodge that keeps its own range.
  let out: number;
  if (dist(threat.pos, actor.pos) < 1) {
    out = rand(0, Math.PI * 2);
  } else if (spec.exit === 'away' && threat.casterPos) {
    out = angleTo(threat.casterPos, actor.pos);
  } else if (spec.exit === 'lateral' && threat.casterPos) {
    const line = angleTo(threat.casterPos, actor.pos);
    const side = angleDiff(line, angleTo(threat.pos, actor.pos)) >= 0 ? 1 : -1;
    out = line + side * (Math.PI / 2);
  } else {
    out = angleTo(threat.pos, actor.pos);
  }
  const clear = threat.radius + actor.radius + 8;
  actor.aiDodgeExit = vec(
    threat.pos.x + Math.cos(out) * clear,
    threat.pos.y + Math.sin(out) * clear);
  actor.aiDodgeUntil = world.time + Math.min(BEHAVIOR_CFG.dodgeWindowMax, threat.eta + 0.25);
  actor.facing = angleTo(actor.pos, actor.aiDodgeExit);
  moveToward(actor, world, actor.aiDodgeExit, dt);
  return true;
}

// === PERCEPTION & THE THREAT CHART =============================================

/** Score a candidate — bigger is better; all scores are positive so kind
 *  bias and stickiness compose multiplicatively. */
function scoreTarget(
  prefer: NonNullable<import('./brain').TargetSpec['prefer']>,
  actor: Actor, e: Actor, d: number,
): number {
  const targetPriority = e.sheet.get('targetPriority');
  switch (prefer) {
    case 'nearest': return targetPriority / (d + 24);
    case 'farthest': return targetPriority * (d + 1);
    case 'highestThreat': return (actor.threat.get(e.id) ?? 0) + targetPriority / (d + 24);
    case 'lowestLife': return targetPriority * ((1 - e.life / Math.max(1, e.maxLife())) + 0.05 / (d + 24));
    case 'highestLife': return targetPriority * (e.life / Math.max(1, e.maxLife()) + 0.05 / (d + 24));
    case 'random': {
      // Stable per-pair pseudo-random: preference without per-tick thrash.
      const h = Math.sin(actor.id * 374761.393 + e.id * 668265.263) * 43758.5453;
      return targetPriority * (0.1 + (h - Math.floor(h)));
    }
  }
}

/** The effective attention window: the brain's authored span vs any worn
 *  FICKLE window (StatusDef.fickleSpan) — SHORTEST WINDOW WINS, compared by
 *  the window's endpoint sum (a fickle mind can only get worse, never
 *  steadier). Undefined when neither speaks (no gate at all). */
function attendSpanOf(
  per: [number, number] | undefined, fickle: [number, number] | undefined,
): [number, number] | undefined {
  if (!per) return fickle;
  if (!fickle) return per;
  return fickle[0] + fickle[1] < per[0] + per[1] ? fickle : per;
}

function acquireTarget(
  actor: Actor, world: World, tuning: BrainTuning,
): { target: Actor | null; d: number } {
  // Sight is a CONE: full detection range inside the frontal arc, a short
  // all-around HEARING radius behind it — so flanking and backstabs are real
  // tactics, not wishes. Stealth charges SHROUD their bearer hard on top;
  // `invisible` removes them entirely. An ALERTED actor (struck from the
  // shadows, or its kin was) watches all around at heightened range instead.
  const per = tuning.perception;
  // ATTENTION SPAN (dim brains): the lock LAPSES — forget the target and
  // stumble into a short daze. A landed hit since the daze began snaps the
  // actor out of it (pain is a great teacher, briefly). A worn FICKLE
  // window (StatusDef.fickleSpan — the adrenal strain) folds in at
  // SHORTEST WINDOW WINS; landing MID-LOCK it ARMS the un-stamped clock
  // instead of lapsing on the spot (the infection staggers the mind, it
  // doesn't blink it).
  {
    const span = attendSpanOf(per?.attentionSpan, actor.fickleSpan());
    if (span && actor.aiTargetId !== undefined) {
      if (actor.aiAttendUntil <= 0 && !per?.attentionSpan) {
        actor.aiAttendUntil = world.time + rand(span[0], span[1]);
      } else if (world.time >= actor.aiAttendUntil) {
        actor.aiTargetId = undefined;
        actor.aggroed = false;
        actor.aiAttendUntil = 0; // consumed — a later lock re-arms, never inherits
        actor.aiDazeFrom = world.time;
        actor.aiDazeUntil = world.time + rand(1.5, 3);
      }
    }
  }
  if (actor.aiDazeUntil > world.time && actor.lastCombatAt >= actor.aiDazeFrom) {
    actor.aiDazeUntil = 0; // re-stimulated: the haze lifts
  }
  const dazed = actor.aiDazeUntil > world.time;
  let detect = actor.sheet.get('detectionRange') * (tuning.target?.detectMul ?? 1)
    * (activeRoutine ? activeRoutine.detectMul : 1);
  if (tuning.target?.relentless && actor.aggroed) detect = Infinity;
  // The daze is a HARD lapse — the thread is gone even with the quarry at
  // arm's length; only pain (the re-stimulation above) or its passing
  // restores the eyes. Walk on; it has forgotten you.
  if (dazed) detect = 0;
  const vis = actor.defId ? MONSTERS[actor.defId]?.vision : undefined;
  // THE WATCH FABRIC (engine/watch.ts) + CIRCADIAN SLUMBER: a sleeper below
  // the stir rung (or circadian aiAsleep) has its eyes SHUT — the authored
  // cone collapses to 0 and every approach is rear hearing.
  const watchV = actor.watch ? watchValueOf(actor, actor.watch, world.time) : 0;
  const rawArcDeg = actor.aiAsleep
    ? 0
    : watchArcDeg(actor.watch, watchV, per?.arcDeg ?? vis?.arcDeg ?? SENSE_CFG.arcDeg);
  const arcHalf = (rawArcDeg * Math.PI / 180) / 2;
  const rearMul = per?.rearMul ?? vis?.rearMul ?? SENSE_CFG.rearMul;
  const alerted = world.time < actor.alertUntil;
  // THE STAMPED SENSE (drawn == tested by construction): record the exact
  // scalars this scan tests — the drawn cone, the co-op wire and the
  // probes read the stamps, never a re-derivation that could drift.
  if (actor.watch) {
    actor.senseDetect = detect;
    actor.senseArcHalf = arcHalf;
    actor.senseRearMul = rearMul;
    actor.senseAlerted = alerted;
  }
  const prefer = tuning.target?.prefer ?? 'nearest';
  const bias = tuning.target?.kindBias;
  // Every live combat lock needs sight. A lost line becomes a copied-place
  // investigation; relentless extends reach, never grants tracking through
  // cover. Only an authored xray sense bypasses the ray. The world's memo
  // keeps ray work at event rate.
  const losGated = LOS_CFG.perception && per?.xray !== true;

  // THE RESCAN CADENCE (BEHAVIOR_CFG.retarget + TargetSpec.rescanSec): the
  // roster walk below is O(actors) per caller, per tick — across a crowded
  // erg it WAS the sim's quadratic half (~170 bodies ≈ 21ms median frames,
  // most of them unaggroed wildlife confirming "still nothing" sixty times
  // a second). The walk now runs on a staggered clock: a VALID held lock
  // re-validates alone between clocks (O(1), seen-ledger still refreshed),
  // an empty watch simply waits, and three things pull the walk forward —
  // the clock, an ALERT landing mid-window (the hunt cadence caps that
  // wait), and a blow from a NEW assailant (aiHitById ≠ the lock: the
  // flank snaps heads next tick; a 1v1 brawl never re-walks for its own
  // exchange). Preference, stickiness and taunts referee at scan time
  // only; between scans the lock simply holds — stickiness made locks
  // sticky long before this clock existed, and a mid-window taunt waits
  // at most the hunt cadence.
  const rc = BEHAVIOR_CFG.retarget;
  const scanDue = world.time >= actor.aiRescanAt
    || (alerted && world.time >= actor.aiLastScanAt + rc.alertSec)
    || (actor.aiHitAt >= actor.aiLastScanAt && actor.aiHitById !== (actor.aiTargetId ?? -1));
  if (!scanDue && !dazed) {
    if (actor.aiTargetId === undefined) return { target: null, d: Infinity };
    const e = actor.aiTargetRef;
    if (e && e.id === actor.aiTargetId
      && !e.dead && !e.untargetable && !e.downed && !e.passive
      && minionPreyInReach(actor, e)
      && (world.hostileTo(actor, e)
        || (e.construct?.breakable !== undefined && e.owner === actor))
      && !(e.sheet.get('invisible') > 0)) {
      const d = segsHittable(e)
        ? dist(actor.pos, nearestBody(e, actor.pos).pos)
        : actorAnatomyRig(e)
          ? Math.max(0, reachTo(e, actor.pos) + e.radius)
          : dist(actor.pos, e.pos);
      const reach = senseReach(detect, e.sheet.get('detectability'),
        concealmentActive(e, world.time), alerted,
        Math.abs(angleDiff(actor.facing, angleTo(actor.pos, e.pos))) < arcHalf,
        rearMul);
      if (d <= reach) {
        const seen = !losGated || world.losCached(actor, e);
        if (seen) {
          actor.aiLosSeenAt = world.time;
          if (actor.aiLastSeen) { actor.aiLastSeen.x = e.pos.x; actor.aiLastSeen.y = e.pos.y; }
          else actor.aiLastSeen = vec(e.pos.x, e.pos.y);
          actor.aiLastSeenTier = e.tier;
          if (tuning.target?.relentless) actor.aggroed = true;
          actor.lastProgress = undefined;
          return { target: e, d };
        }
      }
    }
    // The held thread failed a gate mid-window — walk the roster NOW; the
    // scan owns the loss bookkeeping (memory stalk, the shrug back).
  }

  let target: Actor | null = null;
  let bestScore = -Infinity;
  let bestD = Infinity;
  let incidentalPrey: Actor | null = null, preyScore = -Infinity, preyD = Infinity;
  let current: Actor | null = null;
  let currentScore = 0;
  let currentD = 0;
  let tauntTarget: Actor | null = null;
  let tauntBest = Infinity;
  // ZERO-ALLOC candidate walk: this scan runs per actor per tick, and
  // world.enemiesOf() mints a fresh filtered array per call — at a hundred
  // bodies that alone was a meaningful slice of the sim's measured
  // garbage-per-second (GC pressure IS the crowd-fight stutter on the
  // engines that collect it slowest). Same predicate as enemiesOf, inline,
  // cheapest checks first; behavior byte-identical.
  const aiScanScratch = world.seamlessAiScanScratch;
  const maxDetectBound = Number.isFinite(detect) ? Math.max(detect * 2.2, 650) : Infinity;
  const roster = (world.seamlessSurfaceActive && Number.isFinite(maxDetectBound) && maxDetectBound <= 1800)
    ? world.actorsNearWithSegs(actor.pos.x, actor.pos.y, maxDetectBound, aiScanScratch, aiMergedScratch)
    : world.actors;
  const sourceTier = actor.tier ?? 0;
  const checkLockedSeam = world.seamlessSurfaceActive && !!world.seamless?.hasMountedLockedGateOrPocket;
  const actorSeamlessReg = checkLockedSeam ? world.seamless!.regionIdAt(actor.pos.x, actor.pos.y) : undefined;
  for (let ri = 0; ri < roster.length; ri++) {
    const e = roster[ri];
    if (e.dead || e.untargetable || e.downed) continue;
    // Scenery is not prey: nobody dedicates their life to a barrel,
    // and the townsfolk are not on the menu.
    if (e.passive || !minionPreyInReach(actor, e)) continue;
    if ((actor.solemnMarch && !actor.aiAwakened && actor.aiHitAt < 0 && e.team === 'player')
      || (e.solemnMarch && !e.aiAwakened && e.aiHitAt < 0 && actor.isMinion() && actor.team === 'player')) continue;
    if (!(world.hostileTo(actor, e, sourceTier)
      || (e.construct?.breakable !== undefined && e.owner === actor))) continue;
    // Reject only beyond the widest CURRENT sense reach before paying for
    // invisible/distance/LoS. Use both cone outcomes so mutable stealth/rear/alert
    // values keep their exact fold. Long detection, NaNs and distant heads whose
    // hittable coils are nearby fall through to the standing checks below.
    const farDx = Math.abs(actor.pos.x - e.pos.x), farDy = Math.abs(actor.pos.y - e.pos.y);
    if (e.seamlessSleep && (farDx > 1600 || farDy > 1600)) continue;
    if ((farDx > detect || farDy > detect) && !segsHittable(e)) {
      const farDetectability = e.sheet.get('detectability');
      const farConcealed = concealmentActive(e, world.time);
      const farReach = Math.max(
        senseReach(detect, farDetectability, farConcealed, alerted, true, rearMul),
        senseReach(detect, farDetectability, farConcealed, alerted, false, rearMul));
      const lobeOverhang = actorAnatomyRig(e) ? Math.max(0, actorHurtBoundR(e) - e.radius) : 0;
      if (Math.max(farDx, farDy) > farReach + lobeOverhang) continue;
    }
    if (e.sheet.get('invisible') > 0) continue;
    // SEGMENT FABRIC: a segmented creature is engaged by its NEAREST
    // hittable body — the coil beside you counts, not only the far head.
    // Detection, range gates and kiting all inherit this d. Perception
    // LoS below stays head-based (you SEE the creature by its head);
    // plain monsters take the classic center distance, byte-identical.
    const d = segsHittable(e)
      ? dist(actor.pos, nearestBody(e, actor.pos).pos)
      : actorAnatomyRig(e)
        ? Math.max(0, reachTo(e, actor.pos) + e.radius)
        : dist(actor.pos, e.pos);
    let reach = senseReach(detect, e.sheet.get('detectability'),
      concealmentActive(e, world.time), alerted,
      Math.abs(angleDiff(actor.facing, angleTo(actor.pos, e.pos))) < arcHalf,
      rearMul);
    if (actor.aiAsleep && Math.hypot(e.vel.x, e.vel.y) < WATCH_CFG.sleep.stillSpeed) {
      reach *= ROUTINE_CFG.sleepCreepReachMul;
    }
    if (d > reach) continue;
    if (checkLockedSeam && world.isLockedSeamBetweenActors(actor, e, actorSeamlessReg)) continue;
    if (losGated && !world.losCached(actor, e)) continue;
    if (e.taunt && d < tauntBest) { tauntBest = d; tauntTarget = e; }
    let score = scoreTarget(prefer, actor, e, d);
    if (bias) score *= bias[e.kind ?? 'monster'] ?? 1;
    // Prey is a separate fallback: no preference score or held-lock bonus can
    // put a harmless hare ahead of an actual visible opponent.
    if (incidentalMinionPrey(actor, e)) {
      if (score > preyScore) { incidentalPrey = e; preyScore = score; preyD = d; }
      continue;
    }
    if (e.id === actor.aiTargetId) { current = e; currentScore = score; currentD = d; }
    if (score > bestScore) { bestScore = score; target = e; bestD = d; }
  }
  // STICKINESS: a challenger must beat the held lock by the margin, or the
  // lock holds (taunts still override below).
  const stick = tuning.target?.stickiness ?? 1;
  if (current && target && target !== current && bestScore <= currentScore * stick) {
    target = current;
    bestD = currentD;
  }
  if (tauntTarget && !tuning.target?.ignoreTaunt) { target = tauntTarget; bestD = tauntBest; }
  if (!target && incidentalPrey) { target = incidentalPrey; bestD = preyD; }
  // THE WATCH GATE (engine/watch.ts): a watcher's UNPROVOKED fresh lock does
  // not lock — it CLIMBS. The would-be acquisition feeds the suspicion
  // ladder (proximity-tapered, alert-hastened, footfall-scaled for
  // sleepers) and the gate holds below the top rung: STIRRING turns the
  // head (updateWatch), SEARCHING plants the standing investigate walk
  // (the same alertFrom walk kin callouts use), and only a full meter
  // falls through to the ordinary lock — shout, opener, aggro, everything
  // downstream unchanged. Pain skips the climb (a wounded watcher needs no
  // ladder), a taunt is its own provocation (resolved above), and a held
  // or aggroed lock never re-gates. Back off mid-climb and the meter
  // decays — watchable, learnable, reversible below the lock.
  if (target && actor.watch && actor.aiTargetId === undefined && !actor.aggroed
    && !(actor.watch.posture === 'territorial' && actor.juvenile)
    && !(tauntTarget && !tuning.target?.ignoreTaunt)
    && !(actor.aiHitAt >= 0 && world.time - actor.aiHitAt < WATCH_CFG.provokedSec)) {
    const w = actor.watch;
    const isTerritorial = w.posture === 'territorial';
    // One rescan beat of exposure, bounded (the scan clock is staggered).
    const dtSee = Math.max(0, Math.min(world.time - actor.aiLastScanAt, rc.sec * 2));
    // This target's tested reach, re-folded through the SAME senseReach the
    // walk just used — the proximity taper reads the honest fraction.
    // (strict <: a collapsed sleeper arc of 0 admits nothing — the exact
    //  boundary ray is measure-zero for every honest cone.)
    const inCone = Math.abs(angleDiff(actor.facing, angleTo(actor.pos, target.pos))) < arcHalf;
    const reach = senseReach(detect, target.sheet.get('detectability'),
      concealmentActive(target, world.time), alerted, inCone, rearMul);
    // Sleepers hear FOOTFALLS: a slow creep feeds at stillMul.
    const sl = w.sleep;
    const asleep = (!!sl && watchV < WATCH_CFG.rungs.stir) || actor.aiAsleep;
    const stillMul = asleep
      && Math.hypot(target.vel.x, target.vel.y) < WATCH_CFG.sleep.stillSpeed
      ? ((typeof sl === 'object' ? sl.stillMul : undefined) ?? WATCH_CFG.sleep.stillMul)
      : 1;
    const broodMul = isTerritorial && (actor.broodNear ?? 0) > 0 ? 2.4 : 1;
    const v = feedWatch(actor, w, world.time, watchRiseAmount(
      w, dtSee, reach > 0 ? Math.min(1, bestD / reach) : 1, alerted, stillMul) * broodMul);
    if (actor.watchAt) { actor.watchAt.x = target.pos.x; actor.watchAt.y = target.pos.y; }
    else actor.watchAt = vec(target.pos.x, target.pos.y);
    const rung = watchRungOf(v);
    if (!isTerritorial && rung >= WATCH_RUNG.search && watchRungOf(watchV) < WATCH_RUNG.search) {
      // THE SEARCH CROSSING: plant the standing investigation, once per
      // climb (alertMul scales it like every other alert duration).
      actor.alertUntil = Math.max(actor.alertUntil,
        world.time + (w.searchSec ?? WATCH_CFG.searchSec) * alertScale(actor));
      actor.alertFrom = vec(target.pos.x, target.pos.y);
      actor.alertTier = target.tier;
    }
    actor.watchRung = rung;
    if (v >= 1) {
      actor.aggroed = true; // the ladder's top — the alert tell pins
      if (actor.aiTerritorialWarn) { actor.aiTerritorialWarn = false; actor.tellNextAt = 0; }
    } else {
      if (isTerritorial && rung >= WATCH_RUNG.stir && !actor.aiTerritorialWarn) {
        actor.aiTerritorialWarn = true;
        actor.tellNextAt = 0;
      }
      target = null; // the gate holds: no lock this beat
      bestD = Infinity;
    }
  }
  if (target && actor.aiAsleep) {
    actor.aiAsleep = false;
    actor.tellNextAt = 0;
  }
  if (target && actor.aiTerritorialWarn) {
    actor.aiTerritorialWarn = false;
    actor.tellNextAt = 0;
  }
  if (target && tuning.target?.relentless) actor.aggroed = true;
  // Fighting resets the leash-recall stuck window — a stationary brawl must
  // never read as "snagged on terrain" the moment it ends.
  if (target) actor.lastProgress = undefined;

  if (target) {
    if (actor.aiTargetId === undefined) {
      // THE WATCH FABRIC: for a watcher, ANY fresh lock is the ladder's top
      // rung — climbed, wound-bypassed or taunted alike — so the meter pins,
      // the worn tell reads LOCKED and the drawn cone stands down (the tell
      // must never say "searching" about a body already fighting you). The
      // stand-down sweep walks it back down when the fight is over.
      if (actor.watch) actor.aggroed = true;
      // A FRESH engagement (openers key off it) — and the sentry's CALLOUT:
      // kin within the shout radius go on alert toward the prey.
      if (actor.aiEngagedAt < 0
        || world.time - Math.max(actor.lastCombatAt, actor.aiEngagedAt) > 8) {
        actor.aiEngagedAt = world.time;
        // REACTION (BehaviorSpec.reaction): dim wits take a beat between
        // sighting and the first cast — the feet close, the blade waits.
        const react = tuning.behavior?.reaction;
        if (react) actor.aiReactAt = world.time + rand(react[0], react[1]);
        // THE PACK TEMPO (SkillPolicy.strike): stamp the prey's cluster
        // ledger — fresh engagements landing within packTempo.clusterWin of
        // the last read as ONE acquisition wave (the zone-entry moment).
        // The stamp is dial-blind bookkeeping; only a strike-dialed 2nd+
        // acquirer rolls its burst-verb stagger off it, so the first body
        // keeps its clean opening and the pack spreads out behind it
        // instead of arriving as one simultaneous volley.
        if (target.aiSwarmedAt >= 0
          && world.time - target.aiSwarmedAt <= BEHAVIOR_CFG.packTempo.clusterWin) {
          target.aiSwarmN++;
        } else target.aiSwarmN = 1;
        target.aiSwarmedAt = world.time;
        const stag = tuning.skillUse?.strike?.stagger;
        if (stag && target.aiSwarmN >= 2) {
          actor.aiBurstHoldUntil = world.time + rand(stag[0], stag[1]);
        }
      }
      // Dim brains roll how long this lock can HOLD their attention — a
      // worn FICKLE window (StatusDef.fickleSpan) folds in, shortest wins.
      const attendSpan = attendSpanOf(per?.attentionSpan, actor.fickleSpan());
      if (attendSpan) {
        actor.aiAttendUntil = world.time + rand(attendSpan[0], attendSpan[1]);
      }
      const shout = tuning.perception?.alertShout;
      if (shout) {
        const shoutCands = world.actorsNear(actor.pos.x, actor.pos.y, shout, aiShoutScratch);
        for (let si = 0; si < shoutCands.length; si++) {
          const a = shoutCands[si];
          if (a.dead || a === actor || !areActorsAllied(actor, a) || a.passive || a.construct) continue;
          if (dist(a.pos, actor.pos) > shout) continue;
          a.alertUntil = Math.max(a.alertUntil, world.time + 5 * alertScale(a));
          if (a.aiTargetId === undefined) { a.alertFrom = vec(target.pos.x, target.pos.y); a.alertTier = target.tier; }
          // THE WATCH FABRIC: a warned watcher's ladder JUMPS to the search
          // rung (capped — a shout names a place, never a prey; its own
          // senses must close the lock) and its climb runs alert-fast.
          if (a.watch) {
            const v = feedWatch(a, a.watch, world.time, 1, WATCH_CFG.rungs.search);
            a.watchRung = Math.max(a.watchRung, watchRungOf(v));
            if (a.watchAt) { a.watchAt.x = target.pos.x; a.watchAt.y = target.pos.y; }
            else a.watchAt = vec(target.pos.x, target.pos.y);
          }
        }
      }
    }
    if (actor.aiTargetId !== undefined && actor.aiTargetId !== target.id && actor.clamorSwapIcdLeft <= 0) {
      actor.clamorSwapLeft = 4.0;
      actor.clamorSwapToId = target.id;
      actor.clamorSwapIcdLeft = 6.0;
    }
    actor.aiTargetId = target.id;
    actor.alertFrom = null;
    // The last-SEEN ledger stays honest: position and clock refresh only
    // while the eye actually reaches (a blind chase stalks a stale spot).
    if (!losGated || world.losCached(actor, target)) {
      actor.aiLosSeenAt = world.time;
      actor.aiLastSeen = vec(target.pos.x, target.pos.y);
      actor.aiLastSeenTier = target.tier;
    }
  } else if (actor.aiTargetId !== undefined) {
    // LOST the lock: with perception memory, stalk the last-seen position
    // (rides the alert-investigate walk); without, shrug back to the watch.
    investigateLoss(actor, world, tuning);
  }
  // Cadence bookkeeping for the fast path above: mirror the FINAL lock as a
  // direct reference (spares the O(actors) id lookup) and arm the next-walk
  // clock — tuning rescanSec, else the alerted hunt cadence, else the
  // ambient default, staggered by an id hash so packs never scan in phase.
  actor.aiTargetRef = target ?? undefined;
  actor.aiLastScanAt = world.time;
  const cadence = tuning.target?.rescanSec ?? (alerted ? rc.alertSec : rc.sec);
  actor.aiRescanAt = world.time
    + cadence * (1 - rc.jitter * ((((actor.id * 2654435761) >>> 13) & 1023) / 1023));
  return { target, d: bestD };
}

// === SKILL POLICY ===============================================================

// --- THE PACK TEMPO (SkillPolicy.strike — the alpha-strike discipline) ---------
// The Rhoa-pack law as pick-time SELECTION, never combat math: a zone-entry
// cluster desyncs its burst verbs (the stagger roll at the fresh-engagement
// stamp), the prey's in-flight ledger caps simultaneous charges (the budget),
// and a hard-CC'd prey tempers further stun-capable casts (a weight, never a
// refusal). Everything below is inert without a def's dial: no rand consumed,
// no eligibility moved — absent == identical by construction.

/** Structural burst/stun classification per skill def, cached (the registry
 *  is static within a run; probes hot-swap DEFS, never mutate one in place,
 *  so a WeakMap keyed on the object stays honest). BURST = a
 *  movement-committed strike (delivery named in packTempo.deliveries);
 *  STUN-CAPABLE = any effect row applying a configured stun status. */
const TEMPO_KINDS = new WeakMap<SkillDef, { burst: boolean; stun: boolean }>();

function tempoKindOf(def: SkillDef): { burst: boolean; stun: boolean } {
  let k = TEMPO_KINDS.get(def);
  if (!k) {
    const cfg = BEHAVIOR_CFG.packTempo;
    k = {
      burst: cfg.deliveries.includes(def.delivery.type),
      stun: def.effects.some(e =>
        e.type === 'status' && cfg.stunStatuses.includes(e.status)),
    };
    TEMPO_KINDS.set(def, k);
  }
  return k;
}

/** Is this skill a BURST verb for this wearer — structural (dash/leap), or
 *  named by the wearer's own strike.burstSkills (the gale's clap is its
 *  charge)? */
function burstKindOf(def: SkillDef, strike?: PackStrikeSpec): boolean {
  return tempoKindOf(def).burst || !!strike?.burstSkills?.includes(def.id);
}

/** Live burst claims against a prey (expired entries swept in place, order
 *  free — the ledger is a count, never a queue). Exported for the probe. */
export function burstClaimsLive(prey: Actor, now: number): number {
  const claims = prey.aiBurstClaims;
  if (!claims?.length) return 0;
  let n = 0;
  for (let i = claims.length - 1; i >= 0; i--) {
    if (claims[i] <= now) { claims[i] = claims[claims.length - 1]; claims.pop(); }
    else n++;
  }
  return n;
}

/** Stamp one burst verb in flight against a prey. DIAL-BLIND at every launch
 *  site (kernel charges, dash/leap casts) so a budget wearer respects the
 *  whole pack's pressure — and swept before each push, so an unread ledger
 *  can never grow past the moment's truth. */
export function claimBurst(prey: Actor, now: number, sec?: number): void {
  burstClaimsLive(prey, now);
  (prey.aiBurstClaims ??= []).push(now + (sec ?? BEHAVIOR_CFG.packTempo.claimSec));
}

/** Can this skill hurt anything, directly or through what it brings? A curse cannot, so
 *  no body should be parked or held for one as if it were a blow. */
const HURTS = new WeakMap<SkillDef, boolean>();
export function skillCanHurt(def: SkillDef | undefined): boolean {
  if (!def) return false;
  let hurts = HURTS.get(def);
  if (hurts === undefined) {
    const brings = def.delivery.type === 'summon' || def.delivery.type === 'construct' || def.delivery.type === 'storm';
    hurts = brings || def.effects.some(e => e.type === 'damage' || (e.type === 'status' && !!STATUS_DEFS[e.status]?.dotType));
    HURTS.set(def, hurts);
  }
  return hurts;
}

/** The longest reach among what can hurt, or 0 with nothing of the kind. */
function hitReach(actor: Actor): number {
  let reach = 0;
  for (const s of actor.skills) {
    if (s?.def.ai && !s.def.ai.deployed && skillCanHurt(s.def)) reach = Math.max(reach, skillAIRange(actor, s));
  }
  return reach;
}

/** Opt-in reach scaling keeps the AI hint aligned with an invested delivery
 *  and prevents long-snouted creatures whose physical front exceeds `ai.range`
 *  from stalling outside their own jaws while preserving authored ringAudit bands. */
function skillAIRange(actor: Actor, inst: SkillInstance): number {
  const ai = inst.def.ai;
  if (!ai) return 0;
  const isMelee = inst.def.delivery.type === 'melee';
  const baseAuthored = ai.range + (isMelee ? Math.max(0, actor.radius - 20) : 0);
  const snoutFloor = isMelee
    ? actor.radius + Math.max(anatomyForwardCastGain(actor, inst), anatomyMeleeReachGain(actor, inst)) + 10
    : 0;
  const baseRange = Math.max(baseAuthored, snoutFloor);
  if (!ai.rangeStat) return baseRange;
  const extra = instanceMods(inst);
  if (extra.length === 0 && !actor.sheet.hasTaggedMods(ai.rangeStat)) {
    return baseRange * actor.sheet.get(ai.rangeStat);
  }
  return baseRange * actor.sheet.get(ai.rangeStat, skillContextTags(inst), extra);
}

/** The authored distance comfort for one skill at a distance: SkillPolicy.bands as a
 *  curve, else ai.minRange's near discount. Never zero, so a lone skill still fires. */
function bandMul(policy: SkillPolicy, s: SkillInstance, best: number): number {
  const ai = s.def.ai!;
  const rows = policy.bands?.[s.def.id];
  let mul = 1;
  if (rows) {
    mul = rows[rows.length - 1]?.mul ?? 1;
    for (const r of rows) {
      if (r.to === undefined || best <= r.to) { mul = r.mul; break; }
    }
  } else if (ai.minRange !== undefined && best < ai.minRange) {
    mul = ai.nearWeight ?? BEHAVIOR_CFG.nearDiscount;
  }
  return mul;
}

function pickTempoGate(
  actor: Actor, world: World, s: SkillInstance,
  policy: SkillPolicy, strike: PackStrikeSpec | undefined,
  burstHeld: boolean, budgetFull: boolean,
): boolean {
  if ((burstHeld || budgetFull) && burstKindOf(s.def, strike)) return false;
  const win = policy.slack?.[s.def.id];
  if (win) {
    let until = actor.aiSlackUntil?.get(s.def.id);
    if (until === undefined) {
      until = world.time + rand(win[0], win[1]);
      (actor.aiSlackUntil ??= new Map()).set(s.def.id, until);
    }
    if (world.time < until) return false;
  }
  return true;
}

function pickSkill(
  actor: Actor, world: World, best: number, tuning: BrainTuning,
  target?: Actor, precomputedFire?: boolean,
): SkillInstance | null {
  if (actor.aiCooldown > 0) return null;
  // The shield hand has committed: no autonomous poke inside its bash tell.
  if (actor.casting?.aiGuardReleaseAt !== undefined && !world.seatOf(actor)) return null;
  // GUARD COMBOS: a raised shield is not "busy" for the skills drilled to
  // work around it (usableWhileGuarding / requiresGuard — Bastion and
  // Phalanx Thrust). The pick narrows to exactly those while guarding;
  // canUse's guardCombo path clears the cast itself.
  const guarding = actor.isGuarding();
  if (!actor.canAct() && !guarding) return null;
  const policy: SkillPolicy = tuning.skillUse ?? EMPTY_SKILL_POLICY;
  const reserved = fillReservedSet(policy.reserve, pickReservedScratch);
  // HOLD FIRE without a firing line (occlusion): skills whose delivery a
  // wall would eat are unusable while the line is blocked — the caster
  // keeps closing/pathing instead of pumping rays into stone. PER SKILL,
  // so a meteor caster ('free' occlusion) still bombards from behind its
  // wall while its rays wait. One lazy ray per pick.
  let fire: boolean | undefined = precomputedFire;
  // THE PACK TEMPO + CAST SLACK eligibility (mode-blind, like range and
  // cooldown — an ordered kit still respects the prey's budget; every lane
  // is time-bounded so no kit can deadlock): a desync-held body's BURST
  // verbs wait out aiBurstHoldUntil; a prey at its in-flight cap parks
  // further burst verbs while the claims live; a slack-dialed skill rolls
  // its hold at the first pick that sees it ready (cleared on cast — the
  // next readiness rolls fresh). Undialed brains touch none of it: the
  // hold reads time < 0, the cap is absent, the slack map never allocates.
  const strike = policy.strike;
  const burstHeld = world.time < actor.aiBurstHoldUntil;
  const budgetFull = strike?.inFlight !== undefined && target !== undefined
    && burstClaimsLive(target, world.time) >= strike.inFlight;
  // pressUsable, not raw canUse: a convert-held press is judged as the
  // face it would cast — an empty magazine still gets pressed (the press
  // IS the reload, and the standing-there-racking window is the player's
  // opening; the gunner walks into weapon range to do it).
  const metas = world.autonomousMetas(actor, reserved);
  const usable = pickUsableScratch;
  usable.length = 0;
  const totalSlots = actor.skills.length + metas.length;
  for (let ci = 0; ci < totalSlots; ci++) {
    const s = ci < actor.skills.length ? actor.skills[ci] : metas[ci - actor.skills.length];
    if (!s || !s.def.ai || reserved?.has(s.def.id) || actor.aiSkillBans?.has(s.def.id)) continue;
    if (guarding && !s.def.usableWhileGuarding && !s.def.requiresGuard && !socketSpec(s, 'guardCast')) continue;
    if (!world.pressUsable(actor, s) || (!s.def.ai.deployed && best > pickRange(actor, s, policy))) continue;
    if (!world.deviceCommandUseful(actor, s)) continue;
    if (s.def.delivery.type === 'aura' && actor.activeAuras.has(s.def.id)) continue;
    if (world.aiNeedsFireLine(actor, s)) {
      if (fire === undefined) {
        fire = !target || world.lineOfFire(actor.pos, target.pos, actor.tier);
        if (target && actor === sharedKernelCtx.a && target === sharedKernelCtx.target) {
          sharedLofChecked = true;
          sharedLofClear = fire;
        }
      }
      if (!fire) continue;
    }
    if (actor.team === 'enemy' && target && (world.pressBarred(actor, s) || !world.targetingFinds(actor, s, target.pos))) continue;
    if (!pickTempoGate(actor, world, s, policy, strike, burstHeld, budgetFull)) continue;
    usable.push(s);
  }
  const intent = intentSpecOf(actor, tuning) && !actor.aiIntent?.spent ? actor.aiIntent : undefined;
  if (intent && !intentEnRoute(actor, intent, best, usable, policy)) {
    const held = intentRank(actor, intent.id, policy, world.time);
    let w = 0;
    for (let i = 0; i < usable.length; i++) {
      const s = usable[i];
      if (s.def.id === intent.id || actor.skillUseTime(s) <= 0.001
        || (!intent.offBook && intentRank(actor, s.def.id, policy, world.time) > held)) {
        usable[w++] = s;
      }
    }
    usable.length = w;
  }
  if (!usable.length) return null;
  // OPENER: the first cast of a fresh engagement, when it reaches.
  if (policy.opener && (!actor.aiLastSkill || actor.aiLastSkill.at < actor.aiEngagedAt)) {
    const open = findSkillById(usable, policy.opener);
    if (open) return open;
  }
  // COMBOS: a landed `after` begs its `then` within the window.
  const last = actor.aiLastSkill;
  if (policy.combos && last) {
    for (let ci = 0; ci < policy.combos.length; ci++) {
      const c = policy.combos[ci];
      if (c.after !== last.id || world.time - last.at > (c.window ?? 4)) continue;
      const then = findSkillById(usable, c.then);
      if (then) return then;
    }
  }
  if (policy.mode === 'priority' && policy.order) {
    for (let oi = 0; oi < policy.order.length; oi++) {
      const s = findSkillById(usable, policy.order[oi]);
      if (s) return s;
    }
    return null;
  }
  if (policy.mode === 'rotation' && policy.order?.length) {
    const order = policy.order;
    for (let k = 0; k < order.length; k++) {
      const idx = (actor.aiRotIdx + k) % order.length;
      const s = findSkillById(usable, order[idx]);
      if (s) { actor.aiRotIdx = idx + 1; return s; }
    }
    return null;
  }
  // STUN TEMPERING (strike.stunWeight): while the prey is hard-CC'd — or
  // freshly out of it, read off the observer stamp aiStunSeenAt + the grace
  // window — stun-CAPABLE casts weigh × stunWeight. A temper, never a ban:
  // the chain gets RARE, the simultaneous moment stays possible. The stamp
  // is a lazy observer write (refreshed each weighted pick that sees the
  // CC), so the grace clock starts within a pick beat of the release.
  let stunMul = 1;
  if (strike?.stunWeight !== undefined && target) {
    if (target.isStunned()) target.aiStunSeenAt = world.time;
    const grace = strike.stunGraceSec ?? BEHAVIOR_CFG.packTempo.stunGraceSec;
    if (target.aiStunSeenAt >= 0 && world.time - target.aiStunSeenAt <= grace) {
      stunMul = strike.stunWeight;
    }
  }
  // WEIGHTED (the default): each skill's declared ai.weight — read through
  // CHARGE DISCIPLINE's near discount: inside an authored ai.minRange the
  // weight collapses (× nearWeight ?? BEHAVIOR_CFG.nearDiscount) so a
  // shove-dash stops being the standard point-blank tactic while never
  // being refused — the floor above zero keeps the walk sound and lets a
  // discounted skill that is the ONLY usable one still fire. RANGE BANDS
  // (SkillPolicy.bands) are that discount grown into a CURVE: a named
  // skill's ascending rows pick one multiplier by distance (low near,
  // peaking mid-band, tapering far — the overshoot as an authored choice)
  // and REPLACE the minRange step; past the last bounded row with no open
  // row, the last row carries. The authored modes (priority / rotation /
  // openers / reserves) stay sovereign: an ordered kit is a deliberate
  // script, not a habit to temper.
  const weights = pickWeightsScratch;
  weights.length = 0;
  let totalWeight = 0;
  for (let i = 0; i < usable.length; i++) {
    const s = usable[i];
    const ai = s.def.ai!;
    let mul = bandMul(policy, s, best);
    if (stunMul !== 1 && tempoKindOf(s.def).stun) mul *= stunMul;
    const w = mul === 1 ? ai.weight : ai.weight * Math.max(0.01, mul);
    weights.push(w);
    totalWeight += w;
  }
  let roll = rand(0, totalWeight);
  for (let i = 0; i < usable.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return usable[i];
  }
  return usable[usable.length - 1];
}

function useOn(
  actor: Actor, world: World, inst: SkillInstance, target: Actor, tuning?: BrainTuning,
): void {
  // Resolved tuning never carries a null axis (mergeTuning clears it), but a
  // RAW layer can — coalesce for the aim path's plain-optional signature.
  const cast = world.useSkill(actor, inst, aimPointFor(actor, inst, target, tuning?.behavior ?? undefined));
  // SURPRISE PAYS: an off-book cast of the intent (the chaos budget) adds its own recovery.
  const offBook = !!cast && actor.aiIntent?.id === inst.def.id && !!actor.aiIntent.offBook && !actor.aiIntent.spent;
  if (!cast) SIM_TAP.current?.onRefused?.(actor, inst);
  else if (actor.aiIntent?.id === inst.def.id) { actor.aiIntent.spent = true; actor.aiThinkAt = world.time; }
  if (offBook) SIM_TAP.current?.onOffBook?.(actor, inst);
  // THE PACK TEMPO: a LANDED burst verb claims the prey's in-flight ledger
  // (dial-blind — refusals never claim), and any cast clears its own slack
  // hold so the next readiness rolls a fresh window.
  if (cast && burstKindOf(inst.def, tuning?.skillUse?.strike)) {
    claimBurst(target, world.time, tuning?.skillUse?.strike?.claimSec);
  }
  actor.aiSlackUntil?.delete(inst.def.id);
  const cad = tuning?.skillUse?.cadence ?? [0.15, 0.4];
  actor.aiCooldown = rand(cad[0], cad[1]);
  actor.aiLastSkill = { id: inst.def.id, at: world.time };
  const recovery = tuning?.behavior?.recovery;
  if (cast && actor.casting?.mode === 'guard' && actor.casting.inst === inst && !world.seatOf(actor)) {
    const gr = tuning?.behavior?.guardRelease;
    actor.casting.aiGuardWindup = gr?.windup;
    // THE ARM CLOCK's AI dials (BehaviorSpec.guardRelease): an authored
    // hold roll replaces the generic channel/guard roll, and waitToArm
    // false opts the hand OUT of extending that hold to the bash's arm
    // clock (World.aiHoldOf) — the skittish wall that rarely answers.
    if (gr?.hold) actor.casting.aiHold = rand(gr.hold[0], gr.hold[1]);
    if (gr?.waitToArm === false) actor.casting.aiGuardEarly = true;
  }
  // The extra comes off the body's own die, so an on-book cast draws exactly as before.
  const extra = offBook ? bodyRange(actor, world, INTENT_CFG.chaos.extraRecovery[0], INTENT_CFG.chaos.extraRecovery[1]) : 0;
  if (cast && (recovery || extra > 0) && !world.seatOf(actor)) {
    const seconds = (recovery ? rand(recovery[0], recovery[1]) : 0) + extra;
    if (actor.casting) actor.casting.aiRecovery = seconds;
    else finishAIRecovery(actor, world.time, seconds);
  }
}

/** Where the cast actually POINTS (BehaviorSpec, the aim knobs): the classic
 *  conduct aims at the victim's live position; a LEADING mind solves the
 *  intercept over cast time + projectile flight against the victim's read
 *  velocity (per-cast chance); SLOPPY hands scatter the bearing; a BODY-AIMED
 *  caster (castArc) fires along its turn-clamped facing, so an incomplete
 *  pivot is a real whiff. The lead/jitter knobs read through the stat sheet
 *  (spec = innate base) so curses and auras can bend an enemy's mind. */
function aimPointFor(
  actor: Actor, inst: SkillInstance, target: Actor, beh?: BehaviorSpec,
): Vec2 {
  // No early-out on a missing spec: the sheet is ALWAYS consulted (innate
  // base 0), so a Bewilder curse scatters even a mind that was never
  // authored to have one. Two stat reads per cast — event-rate, not tick-rate.
  let ax = target.pos.x, ay = target.pos.y;
  // PET MELEE catches movers by default: with no authored aimLead, a
  // PLAYER-SIDE melee bar (minions, companions, mercenaries) solves the
  // intercept at BEHAVIOR_CFG.meleeLead — the swing stamped where the prey
  // WILL be at bar's end. Without it, any idly-strafing enemy is immune to
  // a slow pet as a free baseline (the tamed wolf that never lands). The
  // default is deliberately ONE-SIDED: enemy melee prediction stays an
  // AUTHORED lever (dim things keep whiffing at strafing players), so the
  // fix never smuggles in a global difficulty bump.
  const petSide = !!actor.owner || actor.kind === 'minion'
    || actor.kind === 'companion' || actor.kind === 'mercenary';
  const innate = beh?.aimLead
    ?? (petSide && inst.def.delivery.type === 'melee' ? BEHAVIOR_CFG.meleeLead : 0);
  const lead = actor.sheet.get(BEHAVIOR_STATS.aimLead, undefined, undefined, innate);
  if (lead !== 0 && target !== actor && Math.random() < (beh?.aimLeadChance ?? 1)) {
    const del = inst.def.delivery;
    const flight = del.type === 'projectile'
      ? dist(actor.pos, target.pos) / Math.max(60, del.speed) : 0;
    const horizon = Math.min(BEHAVIOR_CFG.leadHorizonMax, actor.skillUseTime(inst) + flight);
    let lx = target.velEst.x * horizon * lead;
    let ly = target.velEst.y * horizon * lead;
    const mag = Math.hypot(lx, ly);
    if (mag > BEHAVIOR_CFG.leadCap) {
      lx *= BEHAVIOR_CFG.leadCap / mag;
      ly *= BEHAVIOR_CFG.leadCap / mag;
    }
    ax += lx; ay += ly;
  }
  const jitter = actor.sheet.get(BEHAVIOR_STATS.aimJitter, undefined, undefined, beh?.aimJitter ?? 0);
  const bodyAimed = beh?.castArc !== undefined;
  if (jitter > 0 || bodyAimed) {
    // Bearing errors rotate about the CASTER: the reach is kept, the line moves.
    const dx = ax - actor.pos.x, dy = ay - actor.pos.y;
    const reach = Math.hypot(dx, dy);
    if (reach > 1) {
      // Body-aimed casts fire along the CLAMPED facing (facingPrev — see the
      // castArc gate): mid-pivot, the blow lands where the mass points.
      let bearing = bodyAimed ? (actor.facingPrev ?? actor.facing) : Math.atan2(dy, dx);
      if (jitter > 0) bearing += rand(-jitter, jitter);
      ax = actor.pos.x + Math.cos(bearing) * reach;
      ay = actor.pos.y + Math.sin(bearing) * reach;
    }
  }
  return vec(ax, ay);
}

/** The healer's instinct + policy RESERVES. Ally-targeted kit pieces mend the
 *  most wounded friend in reach (below 85%) before any fighting; reserved
 *  skills fire the moment their declared condition holds. Returns true when
 *  a cast was made this tick. */
function tryReserves(actor: Actor, world: World, tuning: BrainTuning): boolean {
  if (actor.aiCooldown > 0 || !actor.canAct()) return false;
  const reserves = tuning.skillUse?.reserve;
  // Policy reserves first — the sharper intent wins.
  if (reserves && reserves.length > 0) {
    const ctx = aiCtxOf(world);
    const lastTarget = actor.aiTargetId !== undefined
      ? (world.actorById(actor.aiTargetId) ?? null) : null;
    for (let ri = 0; ri < reserves.length; ri++) {
      const r = reserves[ri];
      const inst = findSkillById(actor.skills, r.skill);
      if (!inst?.def.ai || !actor.canUse(inst)) continue;
      if (!evalCondition(r.when, actor, lastTarget, ctx)) continue;
      if (r.when.chance !== undefined && Math.random() >= r.when.chance) continue;
      if (inst.def.targeting?.target === 'ally') {
        const sick = mostWoundedAlly(actor, world, inst, 1.01); // any ally in reach
        if (!sick) continue;
        useOn(actor, world, inst, sick, tuning);
        return true;
      }
      if (lastTarget && !lastTarget.dead
        && dist(actor.pos, lastTarget.pos) <= skillAIRange(actor, inst)) {
        useOn(actor, world, inst, lastTarget, tuning);
        return true;
      }
      // Self-shaped skills (novas, buffs, guards) fire in place.
      if (inst.def.tags.includes('buff') || inst.def.delivery.type === 'nova'
        || inst.def.delivery.type === 'aura') {
        useOn(actor, world, inst, actor, tuning);
        return true;
      }
    }
  }
  // The generic mender pre-pass: any ally-targeted skill NOT explicitly
  // reserved mends the most wounded friend below 85% — owner included.
  for (let si = 0; si < actor.skills.length; si++) {
    const s = actor.skills[si];
    if (!s?.def.ai || s.def.targeting?.target !== 'ally') continue;
    if (isReservedSkill(reserves, s.def.id)) continue;
    if (!actor.canUse(s)) continue;
    const sick = mostWoundedAlly(actor, world, s, 0.85);
    if (!sick) continue;
    useOn(actor, world, s, sick, tuning);
    return true;
  }
  return false;
}

function mostWoundedAlly(
  actor: Actor, world: World, inst: SkillInstance, below: number,
): Actor | null {
  const reach = inst.def.targeting?.castRange ?? inst.def.ai!.range;
  let sick: Actor | null = null;
  let worst = below;
  const cands = world.actorsNear(actor.pos.x, actor.pos.y, reach, aiAllyScratch);
  for (let i = 0; i < cands.length; i++) {
    const a = cands[i];
    if (a.dead || a.downed || a.tier !== actor.tier || a === actor || !areActorsAllied(actor, a)
      || a.construct || a.untargetable) continue;
    if (dist(actor.pos, a.pos) > reach) continue;
    const frac = a.life / Math.max(1, a.maxLife());
    if (frac < worst) { worst = frac; sick = a; }
  }
  return sick;
}

// === CARRION FEEDING (MonsterDef.carrion) ========================================

/** The feeding loop's modular thresholds (avoid-hardcoding: tune here). */
export const CARRION_CFG = {
  /** Default corpse-scent reach (px) when the spec names none. */
  radius: 340,
  /** Approach pace as a fraction of full stride (a saunter, not a charge). */
  pace: 0.55,
  /** Muzzle reach beyond the body's own radius (px) to start eating. */
  biteReach: 16,
  /** Default heal per second, as a fraction of max life. */
  rate: 0.06,
  /** Default seconds of eating that CONSUME the corpse outright. */
  time: 2.2,
  /** Seconds of zero approach progress before the meal is SNUBBED (the
   *  unreachable-corpse wedge guard) and how long the snub holds. */
  stallAfter: 1.5,
  snubFor: 6,
  /** A fill drive (carrion.drive) at/over this reads FULL — the feeder stops
   *  banking (the accumulator family's brim; engine/tells.ts wears it). */
  fillFullAt: 0.999,
};

/** Hurt + idle + a corpse in scent range → walk to it and eat: life back per
 *  second while feeding, and after the spec's `time` the corpse is REMOVED —
 *  the same `World.corpses` larder spectre corpse-reads and raise skills
 *  draw from, so the scavenger literally eats the necromancer's material.
 *  THE ACCUMULATOR LANE (carrion.drive): each consumed corpse also BANKS
 *  into a named drive, and a feeder whose bank isn't full stays hungry at
 *  full life — the meter, not the wound, is what it's filling (the tell
 *  fabric wears it; a brain rule spends it). `inCombat` is the engaged-path
 *  call and requires carrion.combat — the glutton that keeps feeding under
 *  fire, paying for the meal with the fight it isn't fighting.
 *  Returns true while the meal (or the walk to it) owns this tick. */
function updateCarrion(actor: Actor, world: World, dt: number, inCombat = false): boolean {
  const spec = actor.defId ? MONSTERS[actor.defId]?.carrion : undefined;
  if (!spec || (inCombat && !spec.combat)) { if (!spec) actor.carrionEatT = 0; return false; }
  const lifeHungry = actor.life < actor.maxLife() - 0.5;
  const fillHungry = spec.drive !== undefined
    && (actor.drives.get(spec.drive.id) ?? 0) < CARRION_CFG.fillFullAt;
  if (!lifeHungry && !fillHungry) { actor.carrionEatT = 0; return false; }
  // A snubbed larder (an unreachable meal, below) stays off the menu long
  // enough for ordinary idle life to move the body somewhere new.
  if (world.time < actor.carrionSnubUntil) return false;
  const reach = spec.radius ?? CARRION_CFG.radius;
  let best: { pos: Vec2; tier?: number } | null = null; // feedingCue source story.
  let bd = reach;
  for (const c of world.corpses) {
    const d = dist(actor.pos, c.pos);
    if (d < bd) { bd = d; best = c; }
  }
  if (!best) { actor.carrionEatT = 0; return false; }
  actor.facing = angleTo(actor.pos, best.pos);
  if (bd > actor.radius + CARRION_CFG.biteReach) {
    actor.carrionEatT = 0;
    // STALL GUARD: a meal it cannot actually close on (across water, behind
    // a cliff lip) must not wedge the feeder into walking-in-place — no
    // progress for stallAfter seconds snubs the larder and frees the tick.
    if (bd >= actor.carrionStallD - 1) {
      actor.carrionStallT += dt;
      if (actor.carrionStallT >= CARRION_CFG.stallAfter) {
        actor.carrionSnubUntil = world.time + CARRION_CFG.snubFor;
        actor.carrionStallT = 0;
        actor.carrionStallD = Infinity;
        return false;
      }
    } else {
      actor.carrionStallT = 0;
      actor.carrionStallD = bd;
    }
    moveToward(actor, world, best.pos, dt * CARRION_CFG.pace);
    return true;
  }
  actor.carrionStallT = 0;
  actor.carrionStallD = Infinity;
  actor.carrionEatT += dt;
  const restoreGainBefore = actor.life;
  actor.life = Math.min(actor.maxLife(),
    actor.life + (spec.rate ?? CARRION_CFG.rate) * actor.maxLife() * dt);
  noteRestoreGain(actor, 'life', actor.life - restoreGainBefore, spec.feedingCue);
  if (spec.feedingCue !== false) actor.feedingMeal = { from: { ...best.pos },
    progress: Math.min(1, actor.carrionEatT / (spec.time ?? CARRION_CFG.time)),
    ...feedingMaterial(spec.feedingCue, 'carrion') };
  if (actor.carrionEatT >= (spec.time ?? CARRION_CFG.time)) {
    const i = world.corpses.indexOf(best as (typeof world.corpses)[number]);
    if (i !== -1) world.corpses.splice(i, 1);
    actor.carrionEatT = 0;
    // THE BANK: the meal fills the named meter (clamped like every drive
    // write) — the same map the def's own rules and worn tells read.
    if (spec.drive) {
      const v = (actor.drives.get(spec.drive.id) ?? 0) + spec.drive.add;
      actor.drives.set(spec.drive.id, Math.max(0, Math.min(1, v)));
    }
    actor.feedingMeal = undefined;
    if (i !== -1) {
      const feedingCue = feedingCueFlash(best.pos, actor, spec.feedingCue, 'carrion', best.tier);
      if (feedingCue) world.flashes.push(feedingCue);
    }
  }
  return true;
}

// === SHARED MOVEMENT HELPERS =====================================================

/** THE SELF-PRESERVATION GATE: every SELF-DIRECTED step in this file lands
 *  through here — knockback, pulls and scripted displacement never do, so
 *  shoving a body over a pit's lip stays the payoff it always was. A step
 *  about to carry the body into a fall/self-destruct boundary
 *  (World.fallHazardAt — void, abyss, chasm, open sky; insurance-aware, the
 *  airborne exempt) is REFUSED: slide along the rim on whichever axis still
 *  stands, else hold ground — a mind at the abyss paces the lip instead of
 *  grinding itself dead against the fall recovery (the old lemming loop:
 *  fall, re-orient, fall, ~18% max life a pop). 'lemming' minds
 *  (MoveSpec.hazards) opt out — authored self-destruction, one word away
 *  and machine-shiftable (bait a charge phase off a cliff by DESIGN). */
function steerMove(actor: Actor, world: World, dx: number, dy: number, dt: number, faceTravel = false): void {
  // THE MURMURATION (BehaviorSpec.flock, stamped as aiFlock): boid steering
  // folded into the desire BEFORE the self-preservation veto — the flock
  // bends the mind's bearing, the veto still refuses the rim. Composable
  // with every kernel and every idle conduct: an orbiting flock wheels as
  // one vortex, a fleeing one drives as a herd.
  if (actor.aiFlock && dt > 0) {
    const v = flockSteer(actor, world, dx, dy, dt);
    dx = v.x; dy = v.y;
  }
  if (actor.aiHazardMode !== 'lemming' && (dx !== 0 || dy !== 0)) {
    const m = Math.hypot(dx, dy) || 1;
    const look = actor.radius + PATH_CFG.vetoLookahead;
    const px = actor.pos.x, py = actor.pos.y;
    if (world.fallHazardAt(actor, px + (dx / m) * look, py + (dy / m) * look)) {
      if (dx !== 0 && !world.fallHazardAt(actor, px + Math.sign(dx) * look, py)) dy = 0;
      else if (dy !== 0 && !world.fallHazardAt(actor, px, py + Math.sign(dy) * look)) dx = 0;
      else return; // rim-pinned: stand, don't step off
    }
  }
  if (faceTravel) faceAlongTravel(actor, dx, dy);
  world.moveActor(actor, dx, dy, dt * minionCommandSpeed(actor, world.time));
}

/** THE FLOCK STEER — the classic boid triad (separation / cohesion /
 *  alignment) plus the trajectory axes (weave / erratic — engine/flight.ts,
 *  the projectile integrator's own math), blended into a unit-space desire.
 *  Flockmates are actors that THEMSELVES wear a flock spec and match the
 *  kin rule — a drone is never dragged into its cousins' wheeling, and two
 *  packs that drift together merge into one murmuration. Neighbors come
 *  from the actor grid (one O(local) query per carrier tick), contributions
 *  capped at FLOCK_CFG.maxNeighbors — a starling tracks its seven nearest,
 *  and so do we. moveActor normalizes the result: direction is all that
 *  leaves here. */
function flockSteer(
  actor: Actor, world: World, dx: number, dy: number, dt: number,
): { x: number; y: number } {
  const fl = actor.aiFlock!;
  const R = fl.radius ?? FLOCK_CFG.radius;
  const m = Math.hypot(dx, dy);
  let ux = m > 0.001 ? dx / m : 0;
  let uy = m > 0.001 ? dy / m : 0;
  const sepR = R * FLOCK_CFG.sepFrac;
  const kin = fl.kin ?? 'def';
  let n = 0, cx = 0, cy = 0, ax = 0, ay = 0, sx = 0, sy = 0;
  for (const b of world.actorsNear(actor.pos.x, actor.pos.y, R, flockScratch)) {
    if (b === actor || b.dead || !areActorsAllied(actor, b) || b.tier !== actor.tier || !b.aiFlock) continue; // (its own story's flock — the sovereignty gate)
    if (kin === 'def' ? b.defId !== actor.defId
      : kin === 'squad' ? (actor.squadId === undefined || b.squadId !== actor.squadId)
      : b.faction !== actor.faction) continue;
    const d = dist(actor.pos, b.pos);
    if (d > R) continue;
    n++;
    cx += b.pos.x; cy += b.pos.y;
    // Alignment reads the world-maintained velocity estimate — headings,
    // not speeds, so a paused straggler doesn't drag the mean to zero.
    const bm = Math.hypot(b.velEst.x, b.velEst.y);
    if (bm > 20) { ax += b.velEst.x / bm; ay += b.velEst.y / bm; }
    if (d < sepR && d > 0.01) {
      const w = 1 - d / sepR;
      sx += ((actor.pos.x - b.pos.x) / d) * w;
      sy += ((actor.pos.y - b.pos.y) / d) * w;
    }
    if (n >= FLOCK_CFG.maxNeighbors) break;
  }
  if (n > 0) {
    // WILL-THINNING: in company, the individual whim dilutes — the fold's
    // terms below outrank a lone body's own bearing, which is what turns
    // eight wanderers into one shape instead of a loose acquaintance.
    const will = Math.max(FLOCK_CFG.willFloor, 1 - n * FLOCK_CFG.willThin);
    ux *= will; uy *= will;
    const coh = (fl.cohesion ?? 1) * FLOCK_CFG.cohesionGain;
    const ali = (fl.alignment ?? 1) * FLOCK_CFG.alignmentGain;
    const sep = (fl.separation ?? 1) * FLOCK_CFG.separationGain;
    const gx = cx / n - actor.pos.x, gy = cy / n - actor.pos.y;
    const gm = Math.hypot(gx, gy);
    // Centroid pull at FULL strength until the body is inside the fold —
    // the ease knees at the separation reach (sepR), not the sense radius,
    // or mid-range cohesion is strangled and wander noise wins: the flock
    // breathes without ever condensing.
    if (gm > 1 && coh > 0) {
      const w = coh * Math.min(1, gm / sepR);
      ux += (gx / gm) * w; uy += (gy / gm) * w;
    }
    const am = Math.hypot(ax, ay);
    if (am > 0.01 && ali > 0) { ux += (ax / am) * ali; uy += (ay / am) * ali; }
    ux += sx * sep; uy += sy * sep;
  }
  // TRAJECTORY-WORN FLIGHT: erratic random-walks a mean-reverting bearing
  // offset (the integrator's own increment, bounded for a long-lived body);
  // weave folds the figure-eight's velocity form across the blended bearing
  // — the same lissajous the projectile's offset draws, phase-seeded by
  // actor id like every body rhythm in the engine.
  if (fl.erratic) {
    actor.aiFlockErr = actor.aiFlockErr * Math.max(0, 1 - FLOCK_CFG.erraticDecay * dt)
      + erraticTurn(fl.erratic, dt);
  } else if (actor.aiFlockErr !== 0) {
    actor.aiFlockErr = 0;
  }
  const um = Math.hypot(ux, uy);
  if (fl.weave || actor.aiFlockErr !== 0) {
    let head = um > 0.001 ? Math.atan2(uy, ux) : (actor.facingPrev ?? actor.facing);
    if (actor.aiFlockErr !== 0) {
      head += actor.aiFlockErr;
      const hm = um > 0.001 ? um : 1;
      ux = Math.cos(head) * hm; uy = Math.sin(head) * hm;
    }
    if (fl.weave) {
      const amp = fl.amplitude ?? FLOCK_CFG.amplitude;
      weaveVel(fl.weave, amp, world.time + actor.id * 1.7, head, flockVecScratch);
      ux += flockVecScratch.x / FLOCK_CFG.weaveRefSpeed;
      uy += flockVecScratch.y / FLOCK_CFG.weaveRefSpeed;
    }
  }
  flockOutScratch.x = ux;
  flockOutScratch.y = uy;
  return flockOutScratch;
}

function moveToward(actor: Actor, world: World, to: { x: number; y: number; tier?: number }, dt: number, faceTravel = false): void {
  // VOLATILE OFFERING: anchored temporary minions stay strictly stationary & immobile.
  if (actor.anchoredImmobile) return;
  // Steer toward the next cell along the zone's walkable flow-field instead
  // of straight at the target — around warren walls AND plains cliff pockets
  // alike (World.pathField lazily rakes a nav grid over a convex zone's
  // blocking doodads). FLIERS cross everything and steer straight; 'none'
  // minds (MoveSpec.pathing) beeline and pile at walls — authored
  // mindlessness. An unreachable goal falls back to the straight steer.
  let goal = to;
  if (!actor.flying && actor.aiPathing !== 'none') {
    // Each hunter fields over ITS OWN story (the tier fabric's proactive
    // half) — flat zones get the same one field they always did.
    const pf = world.pathField(actor.tier);
    if (pf?.pathStep) {
      // THE STAIR ELECTION (engine/tiers.ts): a goal on ground this story's
      // floor doesn't own can't be fielded directly — walk the best crossing
      // instead; stepping off it flips the story (the mover's crossing law)
      // and the next frame's field resumes the hunt on the new floor.
      // Standing ON a link already, steer STRAIGHT at the true goal: the
      // strip is its own way through, and a flow-field step would only aim
      // back at the seat it stands on.
      // A GOAL CARRIES ITS STORY (THE INVESTIGATION CROSSES): a goal stamped
      // with another story elects the crossing even on ground this story's
      // floor also owns — the deck over the valley, the hall over the common
      // room — where the flat read would walk the body to the spot beneath
      // (or above) the goal and call it arrived. A lure, a noise, a print,
      // a prey, a quarry: each stamps the story it knows; a bare point
      // keeps the old read.
      const away = to.tier !== undefined && to.tier !== actor.tier;
      let aim: { x: number; y: number } | null = to;
      if ((world.tiersAt(actor.pos) || world.tiersAt(to)) && (away || !pf.isWalkable(to.x, to.y))) {
        aim = actor.onTierLink ? null : (world.tierLinkToward(actor, to, away ? to.tier : undefined) ?? to);
      }
      if (aim) {
        // ANY-ANGLE shortcut, PRICED (the wayfaring fabric): beeline while the
        // straight line is walkable AND no crossed ground costs this body more
        // than plain floor (linePreferred; profiles fold insurance and
        // MonsterDef.pathCosts) — open ground keeps its beelines, and a lava
        // lake in the line now consults the weighted flow field exactly like a
        // wall would. Models without costs keep the classic walkable-only gate.
        const profile = world.pathProfileFor(actor);
        const clean = pf.linePreferred
          ? pf.linePreferred(actor.pos, aim, profile)
          : (pf.lineWalkable?.(actor.pos, aim) ?? false);
        if (!clean) {
          const step = pf.pathStep(actor.pos, aim, profile);
          if (step) goal = step;
        } else if (aim !== to) {
          goal = aim; // a clean line to an elected SEAT beelines at the seat
        }
      }
    }
  }
  let dx = goal.x - actor.pos.x, dy = goal.y - actor.pos.y;
  // ELBOW ROOM (BehaviorSpec.spacing, stamped per ordered/combat tick): a
  // soft repulsion off the nearest packmate folds into the goal bearing, so
  // a closing band arrives as a crescent instead of a conga line shoving its
  // own front rank out of cast range. Idle movement never pays.
  const room = actor.aiSpacing;
  if (room && room > 0) {
    let nx = 0, ny = 0, nd = room;
    // Only packmates within `room` can matter — a spatial-grid query, not a
    // world sweep (every moving band member paid O(actors) here per frame).
    for (const b of world.actorsNear(actor.pos.x, actor.pos.y, room, spacingScratch)) {
      if (b === actor || b.dead || !areActorsAllied(actor, b) || b.tier !== actor.tier || b.passive || b.construct) continue; // (its own story's spacing — the sovereignty gate)
      const bd = dist(actor.pos, b.pos);
      if (bd < nd) { nd = bd; nx = actor.pos.x - b.pos.x; ny = actor.pos.y - b.pos.y; }
    }
    if (nd < room) {
      const gm = Math.hypot(dx, dy) || 1;
      const nm = Math.hypot(nx, ny) || 1;
      const w = (1 - nd / room) * BEHAVIOR_CFG.spacingGain;
      dx = dx / gm + (nx / nm) * w;
      dy = dy / gm + (ny / nm) * w;
    }
  }
  // Worms slither: the approach weaves side to side.
  if (actor.worm) {
    const wob = Math.sin(world.time * 4 + actor.id * 1.3) * 0.55;
    const cos = Math.cos(wob), sin = Math.sin(wob);
    [dx, dy] = [dx * cos - dy * sin, dx * sin + dy * cos];
  }
  // THE UNWATCHED ADVANCE: a stamped stalk-creep scales the step (0 = a
  // statue while watched). Everything above still ran, so the body resumes
  // mid-stride the instant the gaze breaks.
  steerMove(actor, world, dx, dy, dt * (actor.aiStalkCreep ?? 1), faceTravel);
}

/** THE RETREAT GATE: every backpedal flows through here. A WINDED actor
 *  (kite budget spent — TempoSpec.kite) cannot retreat at all until the
 *  breath returns; otherwise the retreat runs AND drains the budget. This
 *  is what turns kiters from an exercise in futility into a rhythm: chase,
 *  wind them, capitalize. Returns true when movement actually happened. */
function retreatMove(actor: Actor, world: World, dx: number, dy: number, dt: number): boolean {
  // A planted artillery body must fall through to its firing lane.
  if (dt <= 0) return false;
  // THE ROOTED TRUTH: a body with no legs cannot retreat AT ALL — rooted
  // guns (moveSpeed 0), anchored bodies, and mounted composite parts live
  // permanently at whatever range their carrier or planter picked. Refuse
  // INSTANTLY, with no winded bookkeeping (legs never had can't tire, and
  // a statue must not float 'winded!'), so every retreat consumer reads
  // the truth and falls through to its standing conduct — for artillery,
  // the plant-and-fire promise below.
  // THE PRESS rides the same instant refusal (StatusDef.neverRetreats — the
  // contagion's zombie lean): a pressed body never backs up and never tires
  // of it, so no winded theater either — it just keeps coming.
  if (actor.anchored || actor.partLink || actor.sheet.get('moveSpeed') <= 0
    || actor.neverRetreats() || actor.aiCorneredTimer > 0) return false;
  if (actor.dash || actor.leap || actor.caromRun || actor.isStunned()
    || actor.heldBy !== undefined || actor.clingTo !== undefined
    || (actor.casting !== null && actor.casting.mode !== 'guard' && (actor.casting.inst.def.castMove ?? 0) <= 0)) {
    return false;
  }
  if (actor.aiWindedUntil > world.time) return false; // the legs gave out
  const ks = actor.aiKiteSpec;
  if (ks && dt > 0) {
    actor.aiKiteAcc += dt;
    actor.aiLastRetreatAt = world.time;
    if (actor.aiKiteAcc >= ks.kite) {
      actor.aiKiteAcc = 0;
      const w = ks.windedFor ?? [1.0, 1.6];
      actor.aiWindedUntil = world.time + rand(w[0], w[1]);
      // WIND_PUFF reads this window; no caption or independent FX timer.
      actor.tellNextAt = 0;
      return false;
    }
  }
  const bx = actor.pos.x, by = actor.pos.y;
  const expected = actor.sheet.get('moveSpeed') * dt * minionCommandSpeed(actor, world.time);
  steerMove(actor, world, dx, dy, dt);
  const moved = Math.hypot(actor.pos.x - bx, actor.pos.y - by);
  if (noteRetreatDisplacement(actor, world, moved, expected, dt, activeRetreatTuning) === 'cornered') {
    return false;
  }
  return true;
}

/** Retreat straight away from a point. Returns retreatMove's verdict — true
 *  only when legs actually answered — so kernels can honor refusals. */
function moveAway(actor: Actor, world: World, from: { x: number; y: number }, dt: number): boolean {
  return retreatMove(actor, world, actor.pos.x - from.x, actor.pos.y - from.y, dt);
}

/** The thrown-off-the-scent flight: run FROM a point while HOOKING the
 *  bearing at random beats — sometimes freezing dead for a blink — so
 *  pursuit is theater instead of a solved straight line. Shares the retreat
 *  gate: juking prey TIRES, pants, and can be caught (which is what makes a
 *  faster-than-you creature fair). Used by the 'juke' kernel in combat and
 *  by the morale rout when the mover's style is 'juke'. */
function jukeAway(
  actor: Actor, world: World, from: { x: number; y: number }, dt: number, spec: MoveSpec,
): void {
  const t = world.time;
  if (actor.aiWindedUntil > t) return;       // panting — the catch window
  if (t < actor.aiJukeFreezeUntil) return;   // frozen mid-flight
  if (t >= actor.aiJukeAt) {
    const he = spec.hookEvery ?? [0.35, 0.8];
    actor.aiJukeAt = t + rand(he[0], he[1]);
    if (Math.random() < (spec.freezeChance ?? 0.18)) {
      const fz = spec.freeze ?? [0.2, 0.5];
      actor.aiJukeFreezeUntil = t + rand(fz[0], fz[1]);
      return;
    }
    const arc = spec.hookArc ?? 1.2;
    actor.aiJukeAng = rand(-arc, arc);
  }
  const ang = chooseOpenEscapeAngle(actor, world, from, actor.aiJukeAng);
  if (retreatMove(actor, world, Math.cos(ang), Math.sin(ang), dt)) {
    actor.facing = ang; // it looks where it runs, not over its shoulder
  }
}

const ringFullScratch = { keep: 0, desired: 0, reach: 0 };

/**
 * The standoff distance the actor's KIT asks for: kiters honor their
 * largest keepDistance; everyone else closes to their SHORTEST-range
 * skill — a warden whose Shield Up rests still walks in to Cleave.
 */
function standoffInto(
  actor: Actor, out: { keep: number; desired: number; reach: number },
  world?: World, targetPos?: Vec2,
): { keep: number; desired: number; reach: number } {
  let keep = 0;
  let minRange = Infinity;
  for (let i = 0; i < actor.skills.length; i++) {
    const s = actor.skills[i];
    if (!s?.def.ai) continue;
    if (world && targetPos && !world.targetingFinds(actor, s, targetPos, true)) continue;
    const kd = s.def.ai.keepDistance ?? 0;
    if (kd > keep) keep = kd;
    const r = skillAIRange(actor, s);
    if (r < minRange) minRange = r;
  }
  if (minRange === Infinity) minRange = 40;
  out.keep = keep;
  out.desired = keep > 0 ? keep : Math.max(20, minRange * 0.8);
  out.reach = minRange;
  return out;
}

/** The ring a kernel holds: the kit's standoff, minus what cannot speak for it right now.
 *  A body must not stand off for a blow it has no way to throw. The readers that judge a
 *  body's kind (crossfire partners, siege, the reposition default) keep plain standoff(),
 *  and so does the player's court, whose obedience is the point. */
function ringOf(ctx: KernelCtx): { keep: number; desired: number; reach: number } {
  const { a, world, target } = ctx;
  if (a.team !== 'enemy') return standoffInto(a, ringFullScratch);
  const full = standoffInto(a, ringFullScratch, world, target.pos);
  if (a.aiCorneredTimer > 0) {
    ringOutScratch.keep = 0;
    ringOutScratch.desired = Math.max(20, full.reach * 0.8);
    ringOutScratch.reach = full.reach;
    return ringOutScratch;
  }
  if (encounterOrderStands(a, world)) return full;
  const wanted = intentRing(ctx, full);
  if (wanted) return wanted;
  if (full.keep <= 0) return full;
  // THE READY RING: keepDistance is what a skill prefers, and it only speaks while that
  // skill can fire. With nothing asking for distance, the kit's shortest reach decides.
  // A stance scales it as it scales a decision's ring, and one that closes never backs away.
  const stance = stanceOf(ctx);
  const keep = readyKeep(ctx, full.keep) * (stance?.keepMul ?? 1);
  if (keep >= full.keep) return full;
  const desired = keep > 0 ? keep : Math.max(20, full.reach * 0.8);
  if (desired <= BEHAVIOR_CFG.closers.within && !claimCloser(target, a, world, ctx.spec.closers)) return full;
  ringOutScratch.keep = stance?.closes ? 0 : keep;
  ringOutScratch.desired = desired;
  ringOutScratch.reach = full.reach;
  return ringOutScratch;
}

/** THE TRUTH GATE: could this skill fire at this target from somewhere? Range is
 *  deliberately not part of it, since a body can walk. */
export function skillCanFire(actor: Actor, world: World, inst: SkillInstance, target: Actor, reserved?: ReadonlySet<string>): boolean {
  if (!inst.def.ai || reserved?.has(inst.def.id) || actor.aiSkillBans?.has(inst.def.id)) return false;
  if (inst.def.delivery.type === 'aura' && actor.activeAuras.has(inst.def.id)) return false;
  return !world.pressBarred(actor, inst) && world.pressUsable(actor, inst) && world.deviceCommandUseful(actor, inst)
    && world.targetingFinds(actor, inst, target.pos, true);
}

/** The largest keepDistance among skills that can fire now. Its own busy hands are not a
 *  reason to change its mind, so a body mid-cast or mid-recovery keeps its last read. */
function readyKeep(ctx: KernelCtx, fallback: number): number {
  const { a, world, target } = ctx;
  if (world.time < a.aiRingReadAt || !a.canAct()) return a.aiRingKeep >= 0 ? a.aiRingKeep : fallback;
  const reserved = fillReservedSet(ctx.tuning.skillUse?.reserve, readyKeepReservedScratch);
  let keep = 0;
  for (let i = 0; i < a.skills.length; i++) {
    const s = a.skills[i];
    const asks = s?.def.ai?.keepDistance ?? 0;
    if (s && asks > keep && skillCanFire(a, world, s, target, reserved)) keep = asks;
  }
  a.aiRingKeep = keep;
  a.aiRingReadAt = world.time + BEHAVIOR_CFG.readyRingEvery;
  return keep;
}

/** A token to walk in on this prey, refused only to a kind that takes turns
 *  (MoveSpec.closers) when enough bodies already hold one. A body that holds one keeps
 *  it for as long as it keeps asking. */
export function claimCloser(prey: Actor, body: Actor, world: World, cap = BEHAVIOR_CFG.closers.perPrey): boolean {
  const cfg = BEHAVIOR_CFG.closers;
  const claims = (prey.aiCloserClaims ??= new Map<number, number>());
  let live = 0;
  for (const [id, until] of claims) {
    if (until <= world.time) claims.delete(id);
    else live++;
  }
  if (!claims.has(body.id) && live >= cap + cfg.perExtraSeat * Math.max(0, world.seats.length - 1)) return false;
  claims.set(body.id, world.time + cfg.claimSec);
  return true;
}


/** The kit's longest usable reach (max ai.range) — THE SEVERED BAND's
 *  "can this fight cross a story at all" measure. Distinct from standoff():
 *  a bow that LIKES 280 still KILLS at 470, and it is the kill reach, not
 *  the standing habit, that keeps a rim duel honest. */
function kitReach(actor: Actor): number {
  let reach = 0;
  for (const s of actor.skills) {
    if (s?.def.ai) reach = Math.max(reach, skillAIRange(actor, s));
  }
  return reach;
}

function setShroud(actor: Actor, on: boolean): void {
  actor.aiShrouded = on;
  actor.sheet.setSource('shroud', on ? [mod('invisible', 'flat', 1)] : []);
}

/** FLEE: bolt for the exit chosen when the flee phase opened (the world set the
 *  goal + the speed/damage-reduction mods). On arrival the world removes the
 *  actor from the zone (and, for the Hunt beast, migrates it to the next zone
 *  with its health preserved). */
function fleeStep(actor: Actor, world: World, dt: number): void {
  const goal = actor.aiFleeGoal;
  if (!goal) {
    // Exitless zones (seamless MASS_ZONE, sealed arenas, open-sky grazers):
    // steer onto open ground away from the nearest threat instead of freezing solid.
    actor.aiFleeTimer += dt;
    const from = moraleNearestThreat(actor, world, true);
    if (from) {
      const ang = chooseOpenEscapeAngle(actor, world, from);
      actor.facing = ang;
      retreatMove(actor, world, Math.cos(ang), Math.sin(ang), dt);
    }
    if (actor.aiFleeTimer >= CADENCE_CFG.exitlessFleeMaxSec) {
      actor.aiFleeTimer = 0;
      if (actor.tag === 'critter' || actor.noBounty || !actor.skills.length) {
        world.onFleeArrive(actor);
      } else {
        actor.aiFleeing = false;
      }
    }
    return;
  }
  actor.aiFleeTimer = 0;
  actor.facing = angleTo(actor.pos, goal);
  moveToward(actor, world, goal, dt);
  if (actor.aiFleeing && actor.aiFleeTrail) world.markFleeStride(actor);
  if (dist(actor.pos, goal) < 70) world.onFleeArrive(actor);
}

/** REFUGE (MonsterDef.refuge): the routed creature runs FOR its bolt-hole —
 *  the nearest matching doodad, found ONCE and cached (ponds don't move) —
 *  and SLIPS AWAY on reaching its rim. Returns false when none is in seek
 *  range, letting the ordinary rout run. */
function refugeStep(actor: Actor, world: World, dt: number): boolean {
  const r = actor.refuge;
  if (!r) return false;
  if (actor.refugeGoal === undefined) {
    let best: { x: number; y: number; r: number } | null = null;
    let bd = r.seek ?? 900;
    for (const d of world.doodads) {
      if (d.kind !== r.kind || d.gone || d.felled) continue; // no refuge in wreckage (the rampage fabric)
      const dd = dist(actor.pos, d.pos);
      if (dd < bd) { bd = dd; best = { x: d.pos.x, y: d.pos.y, r: d.radius }; }
    }
    actor.refugeGoal = best; // null = searched, nothing near — rout normally
  }
  const goal = actor.refugeGoal;
  if (!goal) return false;
  if (dist(actor.pos, vec(goal.x, goal.y)) <= Math.max(16, goal.r * 0.6)) {
    // The refuge's motion carries the visible body into cover; no narration.
    world.fleeIntoRefuge(actor, vec(goal.x, goal.y));
    return true;
  }
  actor.facing = angleTo(actor.pos, vec(goal.x, goal.y));
  moveToward(actor, world, vec(goal.x, goal.y), dt);
  return true;
}

/** The blocked-lane strafe: circle the blocker, biased toward the target so
 *  the arc eventually rounds the corner; flip direction if it isn't working.
 *  Returns true while the lane is blocked (the tick is consumed). */
function losStrafe(ctx: KernelCtx): boolean {
  const { a, world, target, dt } = ctx;
  // Seeing a target is not a firing lane: low cover and elevation may pass
  // eyes while stopping a shot. Use the native delivery policy, including
  // rays and phasing, rather than guessing from one projectile type.
  if(ctx.spec.losSeek===false)return false;
  let needsFire = false;
  for (let i = 0; i < a.skills.length; i++) {
    const s = a.skills[i];
    if (s && s.def.ai && world.aiNeedsFireLine(a, s)) { needsFire = true; break; }
  }
  const implicit=!ctx.spec.losSeek && !!world.walk && needsFire;
  if(!ctx.spec.losSeek && !implicit)return false;
  let clear: boolean;
  if (needsFire) {
    if (ctx === sharedKernelCtx) {
      if (!sharedLofChecked) {
        sharedLofClear = world.lineOfFire(a.pos, target.pos, a.tier);
        sharedLofChecked = true;
      }
      clear = sharedLofClear;
    } else {
      clear = world.lineOfFire(a.pos, target.pos, a.tier);
    }
  } else {
    clear = world.lineOfSight(a.pos, target.pos, a.tier, target.tier);
  }
  if(clear){
    a.aiLosTimer = rand(1.4, 2.2); // Lane regained: reset the patience clock
    return false;
  }
  // A legal free/nearby/support answer still belongs to the kernel's normal
  // cadence. One memoized native pick keeps its policy, bans and random roll.
  if(needsFire && ctx.pick())return false;
  // The strafe patience clock lives on ITS OWN field — a.aiTimer is owned by
  // the kernels' phase machines (slideCast's slide/withdraw), and stomping it
  // on every LOS-clear tick froze strafers solid after their first cast.
  if (a.aiSign === 0) a.aiSign = Math.random() < 0.5 ? 1 : -1;
  a.aiLosTimer -= dt;
  if (a.aiLosTimer <= 0) {
    a.aiSign = -a.aiSign;
    a.aiLosTimer = rand(1.4, 2.2);
  }
  const ang = angleTo(a.pos, target.pos) + a.aiSign * 1.15;
  moveToward(a, world, vec(
    a.pos.x + Math.cos(ang) * 80 + (target.pos.x - a.pos.x) * 0.15,
    a.pos.y + Math.sin(ang) * 80 + (target.pos.y - a.pos.y) * 0.15), dt);
  return true;
}

/** The SURROUND slot: squadmates fan their approach bearings around the prey
 *  instead of forming a conga line. Stable world-absolute slots by member
 *  order, so the ring doesn't churn. */
function surroundGoal(actor: Actor, world: World, target: Actor, ring: number): Vec2 {
  let count = 0, less = 0, foundSelf = false;
  const roster = world.actorsNear(target.pos.x, target.pos.y, 1400, surroundNearScratch);
  for (let k = 0; k < roster.length; k++) {
    const a = roster[k];
    if (!a.dead && a.squadId === actor.squadId) {
      count++;
      if (a.id === actor.id) foundSelf = true;
      else if (a.id < actor.id) less++;
    }
  }
  const i = foundSelf ? less : 0;
  const n = Math.max(1, count);
  const ang = (i / n) * Math.PI * 2;
  return vec(target.pos.x + Math.cos(ang) * ring, target.pos.y + Math.sin(ang) * ring);
}

/** Stable per-actor pseudo-random in [0,1) — demeanor rolls that never
 *  reshuffle frame to frame. */
function stableRoll(id: number, salt: number): number {
  const h = Math.sin(id * 127.1 + salt * 311.7) * 43758.5453;
  return h - Math.floor(h);
}

/** SQUAD IDLE DEMEANOR (SquadSpec.idle): the group's out-of-combat carriage.
 *  Returns true when it consumed this member's idle tick (moved it into
 *  place, or deliberately stilled it); false lets the generic wander run. */
function squadIdle(actor: Actor, world: World, tuning: BrainTuning, dt: number): boolean {
  const sq = tuning.squad;
  if (!sq || actor.squadId === undefined) return false;
  // Legacy sugar: a formation with no idle spec drills (the old behavior).
  const style = sq.idle?.style ?? (sq.formation ? 'drill' : undefined);
  if (!style || style === 'wander') return false;
  const spacing = sq.spacing ?? 46;
  if (actor.squadLeader) {
    // The IDOL stands its ground (circle) and the siege ANCHOR holds the
    // yard; drill/loose leaders wander normally and the band dresses on them.
    return style === 'circle' || style === 'siege';
  }
  const lead = resolveSquadLeader(actor, world);
  if (!lead) return false;
  switch (style) {
    case 'drill': {
      // The militant column: tight posts, full march to keep them.
      const post = formationPost(actor, world, lead, tuning, 'column') ?? lead.pos;
      if (dist(actor.pos, post) > 24) {
        actor.facing = angleTo(actor.pos, post);
        moveToward(actor, world, post, dt);
      } else {
        actor.facing = lead.facing; // dressed: face the line of march
      }
      return true;
    }
    case 'loose': {
      // The lackadaisical amble: a wide slack bubble, STRAGGLERS wider
      // still — members only bestir themselves when truly left behind,
      // and inside the bubble they mill about (the generic wander).
      const straggler = stableRoll(actor.id, 3.7) < (sq.idle?.stragglerChance ?? 0.35);
      const slack = spacing * (straggler ? 5 : 2.6);
      const d = dist(actor.pos, lead.pos);
      if (d > slack * 1.7) {
        actor.facing = angleTo(actor.pos, lead.pos);
        moveToward(actor, world, lead.pos, dt); // the catch-up jog
        return true;
      }
      if (d > slack) {
        actor.facing = angleTo(actor.pos, lead.pos);
        steerMove(actor, world,
          lead.pos.x - actor.pos.x, lead.pos.y - actor.pos.y, dt * 0.4); // the amble
        return true;
      }
      return false; // close enough: mill about
    }
    case 'circle': {
      // The vigil: a slow orbit around the standing idol.
      if (actor.aiSign === 0) actor.aiSign = Math.random() < 0.5 ? 1 : -1;
      const ring = sq.idle?.ring ?? spacing * 2.4;
      const d = dist(actor.pos, lead.pos);
      const toMe = angleTo(lead.pos, actor.pos);
      const tangent = toMe + actor.aiSign * (Math.PI / 2);
      const radial = d > ring * 1.2 ? -0.9 : d < ring * 0.8 ? 0.9 : 0;
      steerMove(actor, world,
        Math.cos(tangent) + Math.cos(toMe) * radial,
        Math.sin(tangent) + Math.sin(toMe) * radial, dt * 0.35);
      actor.facing = angleTo(actor.pos, lead.pos); // eyes on the idol
      return true;
    }
    case 'mixed':
      // A stable split: some stand vigil where they are, some drift.
      return stableRoll(actor.id, 9.13) < 0.5;
    case 'siege': {
      // THE GARRISON POSTURE: towers crewed before a shot is fired. The
      // ranged rank claims free structure slots (the claim + its anchor/mods
      // persist into combat — the fight starts with the walls already
      // manned); everyone else takes a picket ring around the anchor, eyes
      // OUT. Garrison state is sticky by design: a siege doesn't march.
      if (actor.garrison) {
        if (actor.garrison.pending) {
          // March the pending claim to its perch (the combat kernel's walk,
          // mirrored here so the crewing happens while the yard is quiet).
          const slot = world.garrisonSlotById(actor.garrison.slotId);
          if (!slot) { actor.garrison = undefined; return true; }
          if (dist(actor.pos, slot.pos) > 22) {
            actor.facing = angleTo(actor.pos, slot.pos);
            moveToward(actor, world, slot.pos, dt);
            return true;
          }
          world.finalizeGarrison(actor);
        }
        actor.facing = angleTo(lead.pos, actor.pos); // watch the approaches
        return true;
      }
      const ranged = actor.skills.some(s => s && ((s.def.ai?.keepDistance ?? 0) >= 120
        || s.def.delivery.type === 'projectile' || s.def.delivery.type === 'storm'));
      if (ranged && world.claimGarrisonSlot(actor, sq.idle?.garrisonWithin ?? 620)) return true;
      // The picket: a stable ring post around the anchor, facing outward.
      if (actor.aiSign === 0) actor.aiSign = Math.random() < 0.5 ? 1 : -1;
      const ring = sq.idle?.ring ?? spacing * 2.4;
      const slot = stableRoll(actor.id, 6.29) * Math.PI * 2;
      const post = vec(lead.pos.x + Math.cos(slot) * ring, lead.pos.y + Math.sin(slot) * ring);
      if (dist(actor.pos, post) > 26) {
        actor.facing = angleTo(actor.pos, post);
        moveToward(actor, world, post, dt);
      } else {
        actor.facing = angleTo(lead.pos, actor.pos); // eyes out of the ring
      }
      return true;
    }
  }
  return false;
}

/** A follower's drilled post relative to its leader (null = no formation).
 *  `fallback` names the shape when the squad drills but declares none. */
function formationPost(
  actor: Actor, world: World, lead: Actor, tuning: BrainTuning,
  fallback?: 'ring' | 'line' | 'wedge' | 'column' | 'double_column' | 'loose',
): Vec2 | null {
  const pf = actor.patrolFormation;
  const f = pf?.shape ?? tuning.squad?.formation ?? fallback;
  if (!f) return null;
  const spacing = pf?.spacing ?? tuning.squad?.spacing ?? 46;
  const lateral = pf?.lateral ?? Math.round(spacing * 0.5);
  let count = 0, less = 0, foundSelf = false;
  const roster = world.actors;
  const bySquad = actor.squadId !== undefined;
  for (let k = 0; k < roster.length; k++) {
    const a = roster[k];
    if (a.dead) continue;
    const mate = bySquad
      ? (a.squadId === actor.squadId && !a.squadLeader)
      : (a.patrolFollow !== undefined && a.patrolFollow === lead.id);
    if (mate) {
      count++;
      if (a.id === actor.id) foundSelf = true;
      else if (a.id < actor.id) less++;
    }
  }
  const i = foundSelf ? less : 0;
  const n = Math.max(1, count);
  const fx = Math.cos(lead.facing), fy = Math.sin(lead.facing);
  const px = -fy, py = fx; // perpendicular
  switch (f) {
    case 'ring': {
      const ang = (i / n) * Math.PI * 2;
      const r = Math.max(spacing * 1.4, spacing * n * 0.35);
      return vec(lead.pos.x + Math.cos(ang) * r, lead.pos.y + Math.sin(ang) * r);
    }
    case 'line': {
      const off = (i - (n - 1) / 2) * spacing;
      return vec(lead.pos.x + px * off - fx * spacing, lead.pos.y + py * off - fy * spacing);
    }
    case 'wedge': {
      const row = Math.floor(i / 2) + 1;
      const side = i % 2 === 0 ? 1 : -1;
      return vec(
        lead.pos.x - fx * row * spacing + px * side * row * spacing * 0.8,
        lead.pos.y - fy * row * spacing + py * side * row * spacing * 0.8);
    }
    case 'column':
      return vec(lead.pos.x - fx * (i + 1) * spacing, lead.pos.y - fy * (i + 1) * spacing);
    case 'double_column': {
      const row = Math.floor(i / 2) + 1;
      const side = (i === n - 1 && n % 2 === 1) ? 0 : (i % 2 === 0 ? -1 : 1);
      return vec(
        lead.pos.x - fx * row * spacing + px * side * lateral,
        lead.pos.y - fy * row * spacing + py * side * lateral);
    }
    case 'loose': {
      // Stable per-member jitter around the leader — a rabble, not a drill.
      const h = Math.sin(actor.id * 127.1) * 43758.5453;
      const j = h - Math.floor(h);
      const ang = j * Math.PI * 2;
      const r = spacing * (1 + j * 1.6);
      return vec(lead.pos.x + Math.cos(ang) * r, lead.pos.y + Math.sin(ang) * r);
    }
  }
}

// === MOVEMENT KERNELS ===========================================================
// Each kernel owns its cast/move interleave, exactly like the v1 brains did —
// a REGISTRY, so packages can add locomotion styles without touching this file.

export interface KernelCtx {
  a: Actor;
  world: World;
  target: Actor;
  /** Distance to the target this tick. */
  d: number;
  dt: number;
  spec: MoveSpec;
  tuning: BrainTuning;
  norm: NormalizedBrain;
  /** True when a squad gate forbids casting this tick (mustering prowl). */
  noCast: boolean;
  /** True while the TEMPO duty cycle holds the feet still (casting stays
   *  free) — runKernel zeroes the movement dt. */
  paused: boolean;
  /** The point to close on — the target, or the surround slot when drilled. */
  /** The steering goal — it CARRIES the target's story (the investigation-
   *  crosses law): a quarry on a both-floor cell over or under the hunter
   *  elects the crossing instead of the spot beneath it. */
  goal: Vec2 & { tier?: number };
  pick(): SkillInstance | null;
  cast(inst: SkillInstance): void;
}

export type MoveKernel = (ctx: KernelCtx) => void;

const DEFAULT_MOVE_SPEC: MoveSpec = { style: 'approach' };
const sharedKernelGoal: Vec2 & { tier?: number } = { x: 0, y: 0, tier: undefined };
let sharedPicked: SkillInstance | null | undefined;
let sharedBeh: BehaviorSpec | undefined;
let sharedLofChecked = false;
let sharedLofClear = false;
const crossfireNearScratch: Actor[] = [];
const interposeNearScratch: Actor[] = [];

const sharedKernelCtx: KernelCtx = {
  a: undefined as unknown as Actor,
  world: undefined as unknown as World,
  target: undefined as unknown as Actor,
  d: 0,
  dt: 0,
  spec: DEFAULT_MOVE_SPEC,
  tuning: DEFAULT_BRAIN,
  norm: undefined as unknown as NormalizedBrain,
  noCast: false,
  paused: false,
  goal: sharedKernelGoal,
  pick(): SkillInstance | null {
    if (sharedPicked !== undefined) return sharedPicked;
    sharedPicked = null;
    if (sharedKernelCtx.noCast) return null;
    const actor = sharedKernelCtx.a;
    const world = sharedKernelCtx.world;
    const target = sharedKernelCtx.target;
    // REACTION: the first cast of a fresh engagement waits out the wits.
    if (world.time < actor.aiReactAt) return null;
    // BODY-AIMED (castArc): hold fire until the BODY bears. The pipeline
    // writes `facing` as this tick's DESIRE (the world clamp runs after
    // the AI tick) — `facingPrev` is the last clamped truth, the body.
    if (sharedBeh?.castArc !== undefined && Math.abs(angleDiff(
      actor.facingPrev ?? actor.facing,
      angleTo(actor.pos, target.pos))) > sharedBeh.castArc) return null;
    sharedPicked = pickSkill(
      actor, world, sharedKernelCtx.d, sharedKernelCtx.tuning, target,
      sharedLofChecked ? sharedLofClear : undefined,
    );
    return sharedPicked;
  },
  cast(inst: SkillInstance): void {
    const actor = sharedKernelCtx.a;
    const world = sharedKernelCtx.world;
    const target = sharedKernelCtx.target;
    const tuning = sharedKernelCtx.tuning;
    const beh = sharedBeh;
    // THE FEINT (kernel casts only — reserves/menders never bluff): the
    // bar begins for real, drops at the beat, and the next real decision
    // follows fast. Instants can't bluff — there's no bar to fake.
    const f = beh?.feint;
    if (f && !inst.def.ultimate && actor.skillUseTime(inst) > BEHAVIOR_CFG.feintMinBar
      && Math.random() < f.chance) {
      if (world.useSkill(actor, inst, aimPointFor(actor, inst, target, beh))) {
        const hw = f.hold ?? BEHAVIOR_CFG.feintHold;
        actor.aiFeintAt = world.time + rand(hw[0], hw[1]);
        actor.aiCooldown = rand(0.08, 0.2); // the real blow follows fast
        // A feinted press still spends the slack hold (the bar began for
        // real); the bluff never claims the burst ledger — nothing flew.
        actor.aiSlackUntil?.delete(inst.def.id);
      } else SIM_TAP.current?.onRefused?.(actor, inst);
      return;
    }
    useOn(actor, world, inst, target, tuning);
    if (activeHarmonicCast) noteHarmonicCast(actor, world);
    // POST-CAST RHYTHM (plantChance): sometimes the feet stay planted
    // into the next skill — the monotony spectrum, rolled per cast.
    if (beh?.plantChance && Math.random() < beh.plantChance) {
      actor.aiPlantUntil = world.time + (beh.plantFor
        ? rand(beh.plantFor[0], beh.plantFor[1])
        : actor.aiCooldown + BEHAVIOR_CFG.plantPad);
    }
  },
};

function makeCtx(
  actor: Actor, world: World, target: Actor, d: number, dt: number,
  tuning: BrainTuning, norm: NormalizedBrain, noCast: boolean, paused = false,
  engaged = false,
): KernelCtx {
  const spec = tuning.move ?? DEFAULT_MOVE_SPEC;
  const beh = tuning.behavior ?? undefined;
  let gx: number, gy: number;
  if (engaged && beh?.encircle && !target.passive) {
    // THE ENGAGEMENT RING (BehaviorSpec.encircle): claim a bite bearing —
    // the first `front` take their approach, later arrivals wrap the widest
    // arc. A claimant whose bearing is still far from its slot routes
    // AROUND the ring (a closing spiral), never through the victim.
    const ring = beh.encircle.ring
      ?? (anatomyFrontStandoffRadius(target) + anatomyFrontStandoffRadius(actor) + BEHAVIOR_CFG.ringPad);
    const slotAng = world.claimRingSlot(actor, target, beh.encircle.front ?? 2);
    const myAng = angleTo(target.pos, actor.pos);
    const err = angleDiff(myAng, slotAng);
    // Detour ONLY inside the close ring, where cutting the chord would shove
    // the victim's body: from farther out, head STRAIGHT for the slot point
    // — a spiral waypoint around a MOVING target re-rotates as fast as the
    // chaser walks it, and the pursuit stalls into a tail-chase orbit.
    if (Math.abs(err) > BEHAVIOR_CFG.detourArc && d < ring * BEHAVIOR_CFG.detourWithinMul) {
      const step = myAng + Math.sign(err) * BEHAVIOR_CFG.detourStep;
      const rr = Math.max(ring * BEHAVIOR_CFG.detourRadiusMul, d * 0.8);
      gx = target.pos.x + Math.cos(step) * rr;
      gy = target.pos.y + Math.sin(step) * rr;
    } else {
      gx = target.pos.x + Math.cos(slotAng) * ring;
      gy = target.pos.y + Math.sin(slotAng) * ring;
    }
  } else if (tuning.squad?.surround && actor.squadId !== undefined) {
    const sg = surroundGoal(actor, world, target,
      Math.max(40, anatomyFrontStandoffRadius(target) + anatomyFrontStandoffRadius(actor) + 4));
    gx = sg.x; gy = sg.y;
  } else {
    // SEGMENT FABRIC: close on the creature's NEAREST hittable body — a
    // melee hound bites the coil beside it instead of marching the whole
    // length of a colossus to its head. Plain targets: the head, as ever.
    const bp = segsHittable(target) ? nearestBody(target, actor.pos).pos : target.pos;
    gx = bp.x; gy = bp.y;
  }
  sharedKernelGoal.x = gx;
  sharedKernelGoal.y = gy;
  sharedKernelGoal.tier = target.tier; // the goal carries its story
  sharedPicked = undefined;
  sharedBeh = beh;
  sharedLofChecked = false;
  sharedKernelCtx.a = actor;
  sharedKernelCtx.world = world;
  sharedKernelCtx.target = target;
  sharedKernelCtx.d = d;
  sharedKernelCtx.dt = dt;
  sharedKernelCtx.spec = spec;
  sharedKernelCtx.tuning = tuning;
  sharedKernelCtx.norm = norm;
  sharedKernelCtx.noCast = noCast;
  sharedKernelCtx.paused = paused;
  return sharedKernelCtx;
}

/** Styles THE SEVERED BAND never defers: stand-ground and ward-bound
 *  postures whose conduct is authored place-keeping, not a chase band —
 *  deferring them would betray the author (a ritualist that holds, holds;
 *  a protector stays between the threat and its ward; a retreat runs AWAY).
 *  Packages that register such styles enroll them here (registerMoveStyle's
 *  companion). */
export const SEVERED_BAND_EXEMPT = new Set<string>([
  'hold', 'turtle', 'garrison', 'interpose', 'hoverAllies', 'retreat', 'lurk',
]);
const REPOSITION_STYLES = new Set(['orbit', 'slideCast', 'hitAndRun', 'crossfire']);

/** THE SEVERED BAND (the tier fabric's kernel law, TIER_CFG.severedBandReach):
 *  flat distance LIES across stories — a band kernel holding ring distance on
 *  a target whose ground its own story's floor doesn't own is pinned at a rim
 *  over a fight it cannot join (measured live: a flanker oscillating at a
 *  butte lip for a full minute, the stair election one cell away and never
 *  consulted). When the kit cannot make that fight real — melee-reach kits
 *  always; every kit where the zone's rim duels are off — the styled kernel
 *  defers to the approach lane. Returns the tested body point to march on
 *  when severed, else null. Flat zones read one property and pay nothing;
 *  fliers, mounted riders, authored mindlessness (pathing 'none') and the
 *  stand-ground styles never defer. Exported as the law's probe seam —
 *  live kernel conduct is deliberately free (a blocked volley lane lets
 *  approach march and honestly elect the stair), so the probe pins the
 *  verdict, not the walk. */
export function severedBandGoal(ctx: KernelCtx, style: string): Vec2 | null {
  const { a, world } = ctx;
  if (a.flying || a.mountId !== undefined || ctx.spec.pathing === 'none') return null;
  if (SEVERED_BAND_EXEMPT.has(style)) return null;
  const tp = segsHittable(ctx.target) ? nearestBody(ctx.target, a.pos).pos : ctx.target.pos;
  const zt = world.tiersAt(a.pos) ?? world.tiersAt(tp);
  if (!zt) return null;
  const pf = world.pathField(a.tier);
  if (!pf?.pathStep) return null;
  // Judge the target's own SEAT (nearest hittable body for segment kin) —
  // never ctx.goal, whose encircle ring points can land on this story's
  // ground while the victim itself stands a floor away.
  if (pf.isWalkable(tp.x, tp.y)) return null; // shared floor — the band is real
  if (zt.rimDuels && kitReach(a) > TIER_CFG.severedBandReach) return null;
  return tp;
}

function runKernel(style: string, ctx: KernelCtx): void {
  const clockDt = ctx.dt;
  const rPace = activeRoutine && !activeRoutine.asleep ? activeRoutine.paceMul : 1;
  const pace = (ctx.spec.pace ?? 1) * rPace;
  if (pace !== 1) {
    // Paced locomotion rides a scaled dt for MOVEMENT only (casting reads
    // the real clock elsewhere) — a stalking prowl at 0.6, a frenzy at 1.
    ctx.dt = ctx.dt * Math.max(0, pace);
  }
  // A tempo PAUSE stills the feet, not the hands: movement dt collapses to
  // zero, the pick/cast path keeps its real clock. A post-cast PLANT
  // (BehaviorSpec.plantChance) is the same stillness on a per-cast roll.
  if (ctx.paused || ctx.a.aiPlantUntil > ctx.world.time) ctx.dt = 0;
  // THE SEVERED BAND: a chase band spanning a story gap yields to the
  // approach lane's march — moveToward owns the per-story field and the
  // stair election — while any cast that still reaches (a lip claw, a
  // legal rim volley) stays free. The style resumes untouched the tick
  // the floor is shared again.
  const sg = severedBandGoal(ctx, style);
  if (sg) {
    const chosen = ctx.pick();
    if (chosen) ctx.cast(chosen);
    moveToward(ctx.a, ctx.world, sg, ctx.dt);
    return;
  }
  // Circling is defensive movement too. Count actual steps around/away
  // from the prey, independent of movement pace, material and target swaps.
  // Closing and tier traversal remain available; casting cannot refund the
  // budget. A spent bout gives a real planted window with hands still free.
  const { a, world } = ctx;
  const tp = ctx.tuning.tempo;
  // ELEMENTAL HARMONIC CADENCE: non-breathing elemental circlers/kiters replace
  // random mid-orbit `aiReposition` freezes with a cast-coupled Coalesce & Dimmed Ebb.
  if (!ctx.noCast && !SEVERED_BAND_EXEMPT.has(style) && isHarmonicBody(a, ctx.tuning, style)) {
    const canStartCast = !a.casting && a.useLock <= 0 && a.aiCooldown <= 0 && !!ctx.pick();
    const h = stepHarmonicCadence(a, world, clockDt, canStartCast);
    ctx.dt *= h.moveScale;
    const prevNoCast = ctx.noCast;
    if (h.holdCast) {
      ctx.noCast = true;
      if (ctx === sharedKernelCtx) sharedPicked = null;
    } else if (a.aiHarmonicState === 'coalesce' && a.aiPhase === 'slide') {
      a.aiPhase = '';
    }
    activeHarmonicCast = true;
    try {
      (MOVE_KERNELS[style] ?? MOVE_KERNELS.approach)(ctx);
    } finally {
      activeHarmonicCast = false;
      ctx.noCast = prevNoCast;
    }
    return;
  }
  const eligible = a.team === 'enemy' && !ctx.noCast && !SEVERED_BAND_EXEMPT.has(style)
    && (REPOSITION_STYLES.has(style) || hasPositiveKeep(a));
  const reposition = tp === null || tp?.reposition === false ? undefined
    : tp?.reposition ?? (eligible ? BEHAVIOR_CFG.reposition : undefined);
  if (!reposition) {
    (MOVE_KERNELS[style] ?? MOVE_KERNELS.approach)(ctx);
    return;
  }
  let state = a.aiReposition;
  if (state && world.time < state.until) ctx.dt = 0;
  const x = a.pos.x, y = a.pos.y;
  const before = dist(a.pos, ctx.target.pos);
  (MOVE_KERNELS[style] ?? MOVE_KERNELS.approach)(ctx);
  if (ctx.dt > 0 && !a.leap && !a.dash) {
    const moved = Math.hypot(a.pos.x - x, a.pos.y - y);
    if (moved > 0.001 && dist(a.pos, ctx.target.pos) >= before - moved * 0.5) {
      // Lazy even about the roll: stationary casters and blocked feet must
      // not change their decision stream merely by carrying a ranged kit.
      if (!state || (state.left <= 0 && world.time >= state.until)) {
        state = a.aiReposition = { left: rand(...reposition.moveFor), until: 0 };
      }
      state.left = Math.max(0, state.left - clockDt);
      if (state.left <= 0) state.until = world.time + clockDt + rand(...reposition.holdFor);
    }
  }
}

/** Crossfire uses a committed world-space point. It widens the angle from
 *  a nearby allied shooter, then fires from that position instead of
 *  continually orbiting a moving target. Failed travel also ends in a hold. */
function crossfireKernel(ctx: KernelCtx): void {
  const { a, world, target, d, dt, spec } = ctx;
  const { keep, desired } = ringOf(ctx);
  if (losStrafe(ctx)) return;
  if (a.casting || a.useLock > 0) return;
  if (dt <= 0) {
    const chosen = ctx.pick();
    if (chosen) ctx.cast(chosen);
    return;
  }
  if (d > Math.max(keep, desired) * 1.35) {
    const chosen = ctx.pick();
    if (chosen) ctx.cast(chosen);
    moveToward(a, world, ctx.goal, dt);
    return;
  }
  let state = a.aiCrossfire;
  if (state && state.targetId !== target.id) {
    // A changed quarry cancels the old flank, not the firing commitment.
    state.point = vec(a.pos.x, a.pos.y);
    state.targetId = target.id;
    state.travelUntil = world.time;
  }
  if (state && world.time < state.holdUntil) {
    if (world.time < state.travelUntil && dist(a.pos, state.point) > 12) {
      moveToward(a, world, state.point, dt);
    } else {
      state.travelUntil = world.time; // reached/blocked/timed out: hold here
      const chosen = ctx.pick();
      if (chosen) ctx.cast(chosen);
    }
    return;
  }
  const bearing = angleTo(target.pos, a.pos);
  const step = spec.flankStep ?? 110;
  const side = vec(-Math.sin(bearing) * step, Math.cos(bearing) * step);
  const candidates = [
    world.clampPos(vec(a.pos.x + side.x, a.pos.y + side.y), a.radius),
    world.clampPos(vec(a.pos.x - side.x, a.pos.y - side.y), a.radius),
  ];
  let ally: Actor | undefined, nearest = 520;
  world.actorsNear(a.pos.x, a.pos.y, 520, crossfireNearScratch);
  for (let mi = 0; mi < crossfireNearScratch.length; mi++) {
    const mate = crossfireNearScratch[mi];
    if (mate === a || mate === target || mate.dead || mate.downed || mate.passive || !areActorsAllied(a, mate)
      || mate.aiTargetId !== target.id
      || mate.tier !== a.tier || !hasPositiveKeep(mate)) continue;
    const distance = dist(mate.pos, a.pos);
    if (distance < nearest) { nearest = distance; ally = mate; }
  }
  const allyBearing = ally ? angleTo(target.pos, ally.pos) : undefined;
  const score = (p: Vec2) => allyBearing === undefined ? 0
    : Math.abs(angleDiff(angleTo(target.pos, p), allyBearing));
  const first = ally ? score(candidates[0]) >= score(candidates[1]) : Math.random() < 0.5;
  const travelUntil = world.time + rand(...(spec.relocateFor ?? [0.65, 1.0]));
  a.aiCrossfire = { point: candidates[first ? 0 : 1], targetId: target.id,
    travelUntil, holdUntil: travelUntil + rand(...(spec.fireFor ?? [1.8, 2.8])) };
}

/** approach — the original generic conduct: close to the kit's standoff,
 *  attack what reaches, kite when the kit keeps distance. */
function approachKernel(ctx: KernelCtx): void {
  const { a, world, target, d, dt } = ctx;
  if (losStrafe(ctx)) return;
  const chosen = ctx.pick();
  if (chosen) return ctx.cast(chosen);
  const { keep, desired } = ringOf(ctx);
  if (d > desired) {
    moveToward(a, world, ctx.goal, dt);
  } else if (keep > 0 && d < keep * 0.65) {
    moveAway(a, world, target.pos, dt);
  }
}

/** direct — relentless closing: casts on the move, never disengages. */
function directKernel(ctx: KernelCtx): void {
  const { a, world, d, dt } = ctx;
  const chosen = ctx.pick();
  if (chosen) {
    ctx.cast(chosen);
    // The juggernaut's discipline: strike, THEN step (v1 returned here);
    // pressers (swarm, closeFrac < 1) keep crowding through the swing.
    if ((ctx.spec.closeFrac ?? 1) >= 1) return;
  }
  const { desired } = ringOf(ctx);
  if (d > desired * (ctx.spec.closeFrac ?? 1)) moveToward(a, world, ctx.goal, dt);
}

/** orbit — strafing melee: circle the prey at blade's length, cutting as
 *  you go. */
function orbitKernel(ctx: KernelCtx): void {
  const { a, world, target, d, dt, spec } = ctx;
  const chosen = ctx.pick();
  if (chosen) ctx.cast(chosen);
  if (a.aiSign === 0) a.aiSign = Math.random() < 0.5 ? 1 : -1;
  a.aiTimer -= dt;
  if (a.aiTimer <= 0) {
    const fe = spec.flipEvery ?? [1.2, 2.8];
    a.aiTimer = rand(fe[0], fe[1]);
    if (Math.random() < (spec.flipChance ?? 0.4)) a.aiSign = -a.aiSign;
  }
  const { keep, desired, reach } = ringOf(ctx);
  const ring = spec.ring ?? Math.max(desired, 46);
  // spiral: orbit tangent + a radial correction toward the ring. Moving sideways
  // drifts a body outward until the outer edge turns it back, so that is where it
  // really orbits. A body with nothing holding it off must orbit inside its own reach.
  const outer = spec.ring === undefined && keep <= 0 ? Math.min(ring * 1.15, reach * 0.95) : ring * 1.15;
  const toMe = angleTo(target.pos, a.pos);
  const bankSign = slewOrbitSign(a, dt);
  const perp = toMe + Math.PI / 2;
  let radial = d > outer ? -1 : d < ring * 0.8 ? 1 : 0;
  if (radial > 0 && (a.aiWindedUntil > world.time || a.aiCorneredTimer > 0 || a.neverRetreats())) {
    radial = 0;
  }
  const bx = a.pos.x, by = a.pos.y;
  const expected = radial > 0 ? a.sheet.get('moveSpeed') * dt * minionCommandSpeed(a, world.time) : 0;
  steerMove(a, world,
    Math.cos(perp) * bankSign + Math.cos(toMe) * radial * 0.9,
    Math.sin(perp) * bankSign + Math.sin(toMe) * radial * 0.9, dt);
  if (radial > 0 && expected > 0) {
    noteRetreatDisplacement(a, world, Math.hypot(a.pos.x - bx, a.pos.y - by), expected, dt, ctx.tuning);
  }
  a.facing = angleTo(a.pos, target.pos);
}

/** weave — the lunatic zigzag: wobbles in hard (bombers arm their fuse
 *  before this ever reaches blade range). */
function weaveKernel(ctx: KernelCtx): void {
  const { a, world, dt, spec } = ctx;
  const chosen = ctx.pick();
  if (chosen) ctx.cast(chosen);
  const wob = Math.sin(world.time * (spec.weaveFreq ?? 9) + a.id * 1.7) * (spec.weaveAmp ?? 0.9);
  const ang = angleTo(a.pos, ctx.goal) + wob;
  steerMove(a, world, Math.cos(ang), Math.sin(ang), dt);
}

/** hitAndRun — tactical skirmisher: strike, take a bounded angled flank step,
 *  then commit to fighting for `skirmishCommitSec` before darting out again. */
function hitAndRunKernel(ctx: KernelCtx): void {
  const { a, world, target, d, dt, spec } = ctx;
  if (a.aiPhase === 'withdraw') {
    if (a.aiCorneredTimer > 0 || a.aiWindedUntil > world.time) {
      a.aiPhase = '';
    } else {
      a.aiTimer -= dt;
      if (a.aiSign === 0) a.aiSign = Math.random() < 0.5 ? 1 : -1;
      const flankAng = angleTo(target.pos, a.pos) + a.aiSign * CADENCE_CFG.skirmishAngleRad;
      const stepped = retreatMove(a, world, Math.cos(flankAng), Math.sin(flankAng), dt);
      if (!stepped || a.aiTimer <= 0) {
        a.aiPhase = '';
        const [clo, chi] = CADENCE_CFG.skirmishCommitSec;
        a.aiWithdrawCooldown = Math.max(a.aiWithdrawCooldown, aiMotorRange(a, world, clo, chi));
      }
      return;
    }
  }
  const chosen = ctx.pick();
  if (chosen) {
    ctx.cast(chosen);
    if (a.aiWithdrawCooldown <= 0 && a.aiCorneredTimer <= 0 && a.aiWindedUntil <= world.time) {
      a.aiPhase = 'withdraw';
      a.aiSign = Math.random() < 0.5 ? 1 : -1;
      const w = spec.withdraw ?? CADENCE_CFG.skirmishWithdrawSec;
      a.aiTimer = rand(w[0], w[1]);
    }
    return;
  }
  const { desired } = ringOf(ctx);
  if (d > desired) moveToward(a, world, ctx.goal, dt);
}

/** slideCast — the strafer's fire-and-SLIDE cycle: casting roots the body,
 *  so a true strafer holds its spells back to keep its feet moving. */
function slideCastKernel(ctx: KernelCtx): void {
  const { a, world, target, d, dt, spec } = ctx;
  if (losStrafe(ctx)) return;
  if (a.aiSign === 0) a.aiSign = Math.random() < 0.5 ? 1 : -1;
  // Sliding: spells stay holstered until the step finishes. The clock only
  // runs once the cast that triggered it lets go of the feet.
  if (a.aiPhase === 'slide') {
    if (a.useLock > 0 || a.casting) return;
    a.aiTimer -= dt;
    if (a.aiTimer <= 0) {
      a.aiPhase = '';
      if (Math.random() < 0.5) a.aiSign = -a.aiSign;
    }
    const { keep } = ringOf(ctx);
    // With nothing asking for distance it strafes at 240, unless that is past its own reach.
    const reach = a.team === 'enemy' ? hitReach(a) : 0;
    const ring = spec.ring ?? (keep > 0 ? keep : reach > 0 ? Math.min(240, reach * 0.9) : 240);
    // Strafing drifts a body out to the band's outer edge, so that edge must be in reach too.
    const outer = spec.ring === undefined && keep <= 0 && reach > 0 ? Math.min(ring * 1.2, reach * 0.95) : ring * 1.2;
    const toMe = angleTo(target.pos, a.pos);
    const bankSign = slewOrbitSign(a, dt);
    const perp = toMe + Math.PI / 2;
    let radial = d > outer ? -1 : d < ring * 0.7 ? 1 : 0;
    if (radial > 0 && (a.aiWindedUntil > world.time || a.aiCorneredTimer > 0 || a.neverRetreats())) {
      radial = 0;
    }
    const bx = a.pos.x, by = a.pos.y;
    const expected = radial > 0 ? a.sheet.get('moveSpeed') * dt * minionCommandSpeed(a, world.time) : 0;
    steerMove(a, world,
      Math.cos(perp) * bankSign + Math.cos(toMe) * radial,
      Math.sin(perp) * bankSign + Math.sin(toMe) * radial, dt);
    if (radial > 0 && expected > 0) {
      noteRetreatDisplacement(a, world, Math.hypot(a.pos.x - bx, a.pos.y - by), expected, dt, ctx.tuning);
    }
    a.facing = angleTo(a.pos, target.pos);
    return;
  }
  const chosen = ctx.pick();
  const slide = spec.slide ?? [0.5, 1.0];
  if (chosen) {
    ctx.cast(chosen);
    a.aiPhase = 'slide';
    a.aiTimer = rand(slide[0], slide[1]);
    return;
  }
  // Nothing castable yet: slide anyway, toward the ring.
  a.aiPhase = 'slide';
  a.aiTimer = rand(slide[0] * 0.8, slide[1] * 0.8);
}

/** holdRange — artillery: extreme range, and it does NOT let you close the
 *  gap. Too close means HOLD FIRE and run — a rooted cast is a death
 *  sentence with the enemy at the muzzle. */
function holdRangeKernel(ctx: KernelCtx): void {
  const { a, world, target, d, dt, spec } = ctx;
  const { keep } = ringOf(ctx);
  // The 380 floor is a habit. It must never park the body past what it can hit, and
  // the approach band must never leave it standing still out of reach.
  // An authored hold is a decision, so it stands (the Mantid Penitent's stare wins by waiting).
  const reach = a.team === 'enemy' && spec.hold === undefined ? hitReach(a) : 0;
  const hold = spec.hold ?? (reach > 0 ? Math.min(Math.max(keep, 380), reach * 0.9) : Math.max(keep, 380));
  const [panicF, approachF] = spec.band ?? [0.75, 1.4];
  const far = reach > 0 ? Math.min(hold * approachF, reach * 0.95) : hold * approachF;
  // The panic band OUTRANKS the sight-line: cornered artillery flees first —
  // circling a blocker at the player's feet is the opposite of its contract.
  // But when the legs REFUSE — winded, rooted, or a carried composite part
  // whose mount chose this range — the archetype's own promise takes over:
  // it PLANTS AND FIRES ("still deadly"). The mute alternative was the
  // anatomy gamut's dead voice: every carried caster part (the idol, the
  // censer, the howdah pair, the ogre maws, the whelk gun) lived below the
  // panic band its whole life and never spoke its verb.
  if (d < hold * panicF) {
    a.facing = angleTo(a.pos, target.pos);
    if (moveAway(a, world, target.pos, dt)) return;
    // fall through: plant and fire from where it stands.
  }
  // Artillery behind castle masonry repositions too (implicit in grid zones).
  if (losStrafe(ctx)) return;
  const chosen = ctx.pick();
  if (chosen) return ctx.cast(chosen);
  if (d < hold) {
    moveAway(a, world, target.pos, dt);
    a.facing = angleTo(a.pos, target.pos);
  } else if (d > far) {
    moveToward(a, world, ctx.goal, dt);
  }
}

/** backstab — the stealth assassin: shrouded stalk to the target's back,
 *  strike, melt away. */
function backstabKernel(ctx: KernelCtx): void {
  const { a, world, target, dt, spec } = ctx;
  if (a.aiPhase === 'withdraw') {
    if (a.aiCorneredTimer > 0 || a.aiWindedUntil > world.time) {
      a.aiPhase = '';
    } else {
      a.aiTimer -= dt;
      const stepped = moveAway(a, world, target.pos, dt);
      if (!stepped || a.aiTimer <= 0) {
        a.aiPhase = '';
        const [clo, chi] = CADENCE_CFG.backstabCommitSec;
        a.aiWithdrawCooldown = Math.max(a.aiWithdrawCooldown, aiMotorRange(a, world, clo, chi));
        if (stepped && spec.shroud) setShroud(a, true); // gone again when escape succeeded
      }
      return;
    }
  }
  // Stalking: shrouded while approaching, unshrouded in close-quarters counter-fight.
  if (spec.shroud && a.aiCorneredTimer <= 0 && a.aiWithdrawCooldown <= 0) setShroud(a, true);
  const chosen = ctx.pick();
  if (chosen) {
    if (spec.shroud) setShroud(a, false); // the strike reveals them
    ctx.cast(chosen);
    if (a.aiWithdrawCooldown <= 0 && a.aiCorneredTimer <= 0 && a.aiWindedUntil <= world.time) {
      a.aiPhase = 'withdraw';
      const w = spec.withdraw ?? [0.85, 1.15];
      a.aiTimer = rand(w[0], w[1]);
    }
    return;
  }
  const behind = vec(
    target.pos.x + Math.cos(target.facing + Math.PI) * (target.radius + a.radius + 6),
    target.pos.y + Math.sin(target.facing + Math.PI) * (target.radius + a.radius + 6));
  moveToward(a, world, behind, dt);
}

/** interpose — the bodyguard: put yourself between the threat and your ward. */
function interposeKernel(ctx: KernelCtx): void {
  const { a, world, target, dt } = ctx;
  const chosen = ctx.pick();
  if (chosen) return ctx.cast(chosen);
  // The ward: nearest allied combatant, weighted by how worth guarding it is —
  // MonsterDef.wardPriority when declared, else commanders rank above casters
  // above the line troops (with a modest preference for same-faction charges).
  const encounterWard = encounterOrderWard(a, world) ?? squadBlackboardWard(a, world);
  let ward: Actor | null = encounterWard ?? null;
  if (!encounterWard) {
    let bd = 600;
    world.actorsNear(a.pos.x, a.pos.y, 1200, interposeNearScratch);
    for (let xi = 0; xi < interposeNearScratch.length; xi++) {
      const x = interposeNearScratch[xi];
      if (x === a || x.dead || !areActorsAllied(a, x) || x.construct || x.passive) continue;
      const d = dist(a.pos, x.pos);
      const baseWorth = (x.defId ? MONSTERS[x.defId]?.wardPriority : undefined)
        ?? (x.brain?.type === 'commander' ? 2 : x.brain?.type === 'caster' ? 1 : 0);
      const worth = baseWorth + (a.faction && x.faction === a.faction ? 0.25 : 0);
      const priority = worth > 0 ? d * (1 - Math.min(0.55, worth * 0.25)) : d;
      if (priority < bd) { bd = priority; ward = x; }
    }
  }
  if (ward) {
    // stand on the line between the threat and the ward
    const ang = angleTo(ward.pos, target.pos);
    const post = vec(
      ward.pos.x + Math.cos(ang) * Math.min(120, dist(ward.pos, target.pos) * 0.4),
      ward.pos.y + Math.sin(ang) * Math.min(120, dist(ward.pos, target.pos) * 0.4));
    if (dist(a.pos, post) > 26) moveToward(a, world, post, dt);
    a.facing = angleTo(a.pos, target.pos);
  } else {
    approachKernel(ctx);
  }
}

/** hoverAllies — the commander: hangs behind the warband, blessing and
 *  reinforcing it (support skills fire from way back — see SkillPolicy
 *  .supportRange, which the commander preset carries). */
function hoverAlliesKernel(ctx: KernelCtx): void {
  const { a, world, target, d, dt, spec } = ctx;
  const ward = spec.hoverWard ?? 700;
  let cx = 0, cy = 0, allies = 0;
  const cands = world.actorsNear(a.pos.x, a.pos.y, ward, aiWardScratch);
  for (let i = 0; i < cands.length; i++) {
    const x = cands[i];
    if (!isWardAlly(a, x, ward)) continue;
    cx += x.pos.x; cy += x.pos.y; allies++;
  }
  // Nobody left to hang back for: it fights. Blessing an empty field is not command.
  if (!allies && a.team === 'enemy') return (MOVE_KERNELS[spec.alone ?? 'approach'] ?? approachKernel)(ctx);
  const chosen = ctx.pick();
  if (chosen) return ctx.cast(chosen);
  // Positioning: stay out of the brawl, but keep the warband in reach.
  const [near, far] = spec.hover ?? [340, 520];
  if (d < near) {
    moveAway(a, world, target.pos, dt);
  } else if (d > far) {
    moveToward(a, world, ctx.goal, dt);
  } else if (allies) {
    const centroid = vec(cx / allies, cy / allies);
    if (dist(a.pos, centroid) > 240) moveToward(a, world, centroid, dt);
  }
}

/** prowl — the waiting circle: wide, patient, no teeth spent (pack hunters
 *  mustering; token-less wolves ride orbit instead so they can still cast). */
function prowlKernel(ctx: KernelCtx): void {
  const { a, world, target, d, dt, spec } = ctx;
  if (a.aiSign === 0) a.aiSign = Math.random() < 0.5 ? 1 : -1;
  const ring = spec.ring ?? 270;
  const width = 50;
  const toMe = angleTo(target.pos, a.pos);
  const tangent = toMe + a.aiSign * (Math.PI / 2);
  const radial = d > ring + width ? -0.8 : d < ring - width ? 0.8 : 0;
  steerMove(a, world,
    Math.cos(tangent) + Math.cos(toMe) * radial,
    Math.sin(tangent) + Math.sin(toMe) * radial, dt);
  a.facing = angleTo(a.pos, target.pos);
}

/** hold — stand ground: face and fight, feet planted. */
function holdKernel(ctx: KernelCtx): void {
  const chosen = ctx.pick();
  if (chosen) ctx.cast(chosen);
  ctx.a.facing = angleTo(ctx.a.pos, ctx.target.pos);
}

/** retreat — run away; when cornered or winded, armed fighters plant and swing back. */
function retreatKernel(ctx: KernelCtx): void {
  const { a, world, target, dt } = ctx;
  a.facing = angleTo(a.pos, target.pos);
  if (moveAway(a, world, target.pos, dt)) return;
  const chosen = ctx.pick();
  if (chosen) ctx.cast(chosen);
}

/** skitter — darting bursts with dead-stop pauses: the sand-leaper scuttle.
 *  Each dart re-rolls a jitter bearing, so the approach crackles sideways. */
function skitterKernel(ctx: KernelCtx): void {
  const { a, world, dt, spec } = ctx;
  const chosen = ctx.pick();
  if (chosen) ctx.cast(chosen);
  const dart = spec.dart ?? [0.28, 0.5];
  const pause = spec.pause ?? [0.15, 0.45];
  if (a.aiPhase !== 'dart' && a.aiPhase !== 'skitter_rest') {
    a.aiPhase = 'dart';
    a.aiTimer = rand(dart[0], dart[1]);
    a.aiSign = rand(-0.8, 0.8); // this dart's sideways lean
  }
  a.aiTimer -= dt;
  if (a.aiPhase === 'skitter_rest') {
    if (a.aiTimer <= 0) {
      a.aiPhase = 'dart';
      a.aiTimer = rand(dart[0], dart[1]);
      a.aiSign = rand(-0.8, 0.8);
    }
    a.facing = angleTo(a.pos, ctx.goal);
    return; // dead stop between darts
  }
  if (a.aiTimer <= 0) {
    a.aiPhase = 'skitter_rest';
    a.aiTimer = rand(pause[0], pause[1]);
    return;
  }
  const ang = angleTo(a.pos, ctx.goal) + a.aiSign;
  steerMove(a, world, Math.cos(ang), Math.sin(ang), dt * 1.55);
  a.facing = angleTo(a.pos, ctx.goal);
}

/** charge — stalk into range, then a LOCKED headlong sprint (a dash the
 *  world resolves with collision), a breather, and again. Goring beasts. */
function chargeKernel(ctx: KernelCtx): void {
  const { a, world, target, d, dt, spec } = ctx;
  if (a.dash) return; // mid-charge: the world carries us
  if (a.caromRun) return; // mid-carom: the fourth wall carries us
  if (a.aiPhase === 'charge_recover') {
    a.aiTimer -= dt;
    if (a.aiTimer <= 0) a.aiPhase = '';
    // winded: shoulder slowly toward the prey, swinging what reaches
    const chosen = ctx.pick();
    if (chosen) return ctx.cast(chosen);
    if (d > ringOf(ctx).desired) moveToward(a, world, ctx.goal, dt * 0.45);
    return;
  }
  const chosen = ctx.pick();
  if (chosen) return ctx.cast(chosen);
  const commit = spec.commitRange ?? 320;
  const { desired } = ringOf(ctx);
  // THE GORE FLOOR (charge discipline): stepped back out of the near band,
  // the balk clock clears — a fresh approach earns a fresh roll window.
  const near = BEHAVIOR_CFG.chargeNear;
  const floor = spec.chargeFloor ?? near.floor;
  if (a.aiPhase === 'charge_balk' && d > floor) a.aiPhase = '';
  // A tempo-paused beast doesn't LAUNCH (dt 0 = its feet are planted).
  if (dt > 0 && d <= commit && d > desired * 1.2) {
    // THE PACK TEMPO: a desync-held body (clustered fresh acquisition) or a
    // prey already at its in-flight budget PARKS the rush — the beast closes
    // on foot, squared up, the kit above still swinging. Both gates are
    // time-bounded (the hold expires, claims expire), so the charge always
    // returns; an undialed body reads time < 0 and no cap — the old
    // conduct, byte-identical.
    const strike = ctx.tuning.skillUse?.strike;
    if (world.time < a.aiBurstHoldUntil
      || (strike?.inFlight !== undefined
        && burstClaimsLive(target, world.time) >= strike.inFlight)) {
      a.facing = angleTo(a.pos, target.pos);
      if (d > desired) moveToward(a, world, ctx.goal, dt);
      return;
    }
    if (d <= floor) {
      // Point-blank the rush is the EXCEPTION, never the standard tactic —
      // a committed shove from melee range mostly just propels the prey
      // away. The commit waits on a slow residual roll (the gorer keeps
      // its moments) while the kit above keeps swinging on foot.
      if (a.aiPhase !== 'charge_balk') { a.aiPhase = 'charge_balk'; a.aiTimer = near.rollSec; }
      a.aiTimer -= dt;
      const moment = a.aiTimer <= 0
        && Math.random() < (spec.chargeNearChance ?? near.chance);
      if (!moment) {
        if (a.aiTimer <= 0) a.aiTimer = near.rollSec; // re-arm the next roll
        a.facing = angleTo(a.pos, target.pos); // squared up, fighting on foot
        if (d > desired) moveToward(a, world, ctx.goal, dt);
        return;
      }
    }
    // LOCK AND GO: overshoot a touch past the prey's position.
    // A body-aimed beast pays its pivot even for an AI-only rush. The
    // skill picker already honors castArc; the fallback motor must too.
    const castArc = ctx.tuning.behavior?.castArc;
    if (castArc !== undefined && Math.abs(angleDiff(
      a.facingPrev ?? a.facing, angleTo(a.pos, target.pos))) > castArc) return;
    const speed = a.sheet.get('moveSpeed') * (spec.chargeSpeed ?? 2.4);
    a.dash = {
      dir: angleTo(a.pos, target.pos),
      speed,
      remaining: Math.min(1.2, (d + 70) / Math.max(1, speed)),
    };
    // The launch claims the prey's in-flight ledger (dial-blind — budget
    // wearers respect kernel rushes from the whole pack, dialed or not).
    claimBurst(target, world.time, ctx.tuning.skillUse?.strike?.claimSec);
    const cd = spec.chargeCooldown ?? [2.5, 4.5];
    a.aiPhase = 'charge_recover';
    a.aiTimer = rand(cd[0], cd[1]);
    return;
  }
  if (d > desired) moveToward(a, world, ctx.goal, dt);
}

/** juke — combat-flight: hooks and freezes away from the target (prey whose
 *  whole fight IS the flight; the retreat gate makes it tire and be caught). */
function jukeKernel(ctx: KernelCtx): void {
  const chosen = ctx.pick();
  if (chosen) ctx.cast(chosen); // a cornered thing still bites
  jukeAway(ctx.a, ctx.world, ctx.target.pos, ctx.dt, ctx.spec);
}

/** lurk — patience with teeth: hold the ring and WATCH; commit the moment
 *  the target's eyes leave you (or it strays into your lap). The pounce
 *  holds until you face it down at distance. */
function lurkKernel(ctx: KernelCtx): void {
  const { a, world, target, d, dt, spec } = ctx;
  const chosen = ctx.pick();
  if (chosen) ctx.cast(chosen);
  const unseenArc = spec.unseenArc ?? 1.75;
  const unseen = Math.abs(angleDiff(target.facing, angleTo(target.pos, a.pos))) > unseenArc;
  const commit = spec.commitRange ?? 260;
  const closeLatch = Math.max(115, commit * 0.55);
  if (a.aiPhase === 'lurk_rush') {
    if (!unseen && d > commit) {
      a.aiPhase = ''; // stared down at range: break off, resume the watch
    } else {
      moveToward(a, world, ctx.goal, dt);
      a.facing = angleTo(a.pos, target.pos);
      return;
    }
  }
  if (unseen || d <= closeLatch || a.aiCorneredTimer > 0) {
    a.aiPhase = 'lurk_rush';
    moveToward(a, world, ctx.goal, dt);
    a.facing = angleTo(a.pos, target.pos);
    return;
  }
  // Watched: sidle the ring at a creep, all eyes and patience.
  if (a.aiSign === 0) a.aiSign = Math.random() < 0.5 ? 1 : -1;
  const ring = spec.ring ?? Math.max(commit, 240);
  const toMe = angleTo(target.pos, a.pos);
  const bankSign = slewOrbitSign(a, dt);
  const perp = toMe + Math.PI / 2;
  let radial = d > ring * 1.2 ? -0.8 : d < ring * 0.85 ? 0.8 : 0;
  if (radial > 0 && (a.aiWindedUntil > world.time || a.aiCorneredTimer > 0 || a.neverRetreats())) {
    radial = 0;
  }
  steerMove(a, world,
    Math.cos(perp) * bankSign + Math.cos(toMe) * radial,
    Math.sin(perp) * bankSign + Math.sin(toMe) * radial, dt * 0.4);
  a.facing = angleTo(a.pos, target.pos);
}

/** garrison — hold a claimed structure slot (a tower core): face the prey and
 *  cast what reaches from the perch (parapets pass shots + sight, so the fire
 *  rains out while feet stay unreachable). A PENDING walk-entry claim marches
 *  to the perch first and finalizes (anchor + mods) on arrival. Without a
 *  claimed slot (none free / released), behaves as approach — never idle. */
function garrisonKernel(ctx: KernelCtx): void {
  const { a, world, target, dt } = ctx;
  if (!a.garrison) return approachKernel(ctx);
  if (a.garrison.pending) {
    const slot = world.garrisonSlotById(a.garrison.slotId);
    if (!slot) { a.garrison = undefined; return approachKernel(ctx); }
    if (dist(a.pos, slot.pos) > 22) { moveToward(a, world, slot.pos, dt); return; }
    world.finalizeGarrison(a);
  }
  a.facing = angleTo(a.pos, target.pos);
  const chosen = ctx.pick();
  if (chosen) ctx.cast(chosen);
}

/** turtle — PRESENT THE SHELL: hold ground and face AWAY from the threat so
 *  a rear shellGuard eats the exchange. Slow-turning bodies telegraph the
 *  pivot (the turn clamp), so circling a turtled shell is real play. Casts
 *  still fire — a mortar needs no eyes — but most turtled kits just endure
 *  their rules window. */
function turtleKernel(ctx: KernelCtx): void {
  const { a, target } = ctx;
  a.facing = angleTo(target.pos, a.pos); // away from the threat
  const chosen = ctx.pick();
  if (chosen) ctx.cast(chosen);
}

export const MOVE_KERNELS: Record<string, MoveKernel> = {
  approach: approachKernel,
  direct: directKernel,
  orbit: orbitKernel,
  weave: weaveKernel,
  hitAndRun: hitAndRunKernel,
  slideCast: slideCastKernel,
  crossfire: crossfireKernel,
  holdRange: holdRangeKernel,
  backstab: backstabKernel,
  interpose: interposeKernel,
  hoverAllies: hoverAlliesKernel,
  prowl: prowlKernel,
  hold: holdKernel,
  retreat: retreatKernel,
  skitter: skitterKernel,
  charge: chargeKernel,
  turtle: turtleKernel,
  garrison: garrisonKernel,
  juke: jukeKernel,
  lurk: lurkKernel,
};

/** Packages register new locomotion styles here — a MoveSpec.style naming it
 *  brings it to any monster, no engine changes. */
export function registerMoveStyle(id: string, kernel: MoveKernel): void {
  MOVE_KERNELS[id] = kernel;
}

// Re-export the vocabulary's preset table for tooling/dev inspection.
export { ARCHETYPES };

/** The mover and the stuck-recall, exported for command kinds registered
 *  OUTSIDE this module (engine/companionStances.ts — the stance conducts
 *  heel through the same steer and the same teleport-home every minion
 *  heels through; no second mover). */
export const aiMoveToward = moveToward;
export const aiHeelRecall = updateRecall;
