// ---------------------------------------------------------------------------
// TIER 2: SQUAD BLACKBOARD & COMMANDER ORCHESTRATION — `src/engine/ai/squadBlackboard.ts`
//
// Bridges Hollow Wake's 14 tactical `ARCHETYPES`, `COMMAND_KINDS`, `obedience`,
// and Tier-3 Radiant Agendas through a lightweight per-squad blackboard:
//
//   1. Live Role Assignment (`commander`, `anchor`, `flanker`, `artillery`,
//      `mender`, `sapper`, `handler`, `skirmisher`) derived from each member's
//      native `BrainDef` and skill kit.
//   2. Commander Out-of-Combat Directives (`fortify_works`, `haul_spoils`,
//      `excavate_lair`, `patrol_perimeter`, `muster_raid`) biasing nearby
//      Tier-3 Radiant squadmates' utility scores.
//   3. Commander In-Combat Set-Plays (`shield_screen`, `pincer_envelop`,
//      `focus_mark`, `rally_stand`) with a telegraph beat (`DRAWN == TESTED`
//      via `TELL_SOURCES`, zero floating text captions!) and per-subordinate
//      `obedience` checks.
//   4. Crisp Commander-Loss Fallback: the instant a squad's Commander dies,
//      gets stunned, or is captured (after any 1-capped Alpha Succession),
//      `activePlay` and `directive` collapse and every subordinate reverts
//      immediately to its individual native `ARCHETYPES` fallback behavior!
// ---------------------------------------------------------------------------

import { dist, vec, type Vec2 } from '../../core/math';
import { MONSTERS } from '../../data/monsters';
import { ALPHA_SUCCESSION_BUFF } from '../../data/factionDoctrines';
import type { Actor } from '../actor';
import { aiMotorRoll } from '../aiRng';
import { castRemaining, mergeTuning, normalizeBrain, type BrainTuning } from '../brain';
import { areActorsAllied } from '../diplomacy';
import { registerExtraDefTells, TELL_SOURCES, type TellBody, type TellSpec } from '../tells';
import type { World } from '../world';
import { resolveCognitiveProfile, SAPIENT_SETTLEMENT_FACTIONS } from './profiles';

export type SquadRole =
  | 'commander'
  | 'anchor'
  | 'flanker'
  | 'artillery'
  | 'mender'
  | 'sapper'
  | 'handler'
  | 'skirmisher';

export type SquadPlayKind =
  | 'shield_screen'
  | 'pincer_envelop'
  | 'focus_mark'
  | 'rally_stand';

export type CampDirectiveKind =
  | 'patrol_perimeter'
  | 'fortify_works'
  | 'haul_spoils'
  | 'excavate_lair'
  | 'muster_raid';

export interface SquadSetPlay {
  kind: SquadPlayKind;
  commanderId: number;
  phase: 'telegraph' | 'active';
  telegraphUntil: number;
  until: number;
  focusTargetId?: number;
  wardActorId?: number;
  /** Subordinate actor IDs that passed their `obedience` roll at call time. */
  obedientIds: Set<number>;
  /** Opposite flank signs (-1 / +1) assigned to flankers during `pincer_envelop`. */
  flankSigns: Map<number, -1 | 1>;
}

export interface SquadBlackboard {
  readonly key: number;
  faction: string;
  commanderId?: number;
  commanderLostAt: number;
  lastEvalAt: number;
  lastDirectiveAt: number;
  anchorPos: Vec2;
  roles: Map<number, SquadRole>;
  playCooldowns: Map<SquadPlayKind, number>;
  activePlay?: SquadSetPlay;
  directive?: { kind: CampDirectiveKind; issuerId: number; until: number };
}

export const SQUAD_BLACKBOARD_CFG = {
  evalEverySec: 0.4,
  commandRadiusPx: 580,
  telegraphSec: 0.65,
  playDurationSec: 2.8,
  playCooldownSec: 7.0,
  directiveEverySec: 4.5,
  directiveDurationSec: 9.0,
  dynamicKeyBase: 1_000_000,
} as const;

const WORLD_BOARDS = new WeakMap<World, Map<number, SquadBlackboard>>();
const squadNearScratch: Actor[] = [];
const squadMembersScratch: Actor[] = [];

function boardsOf(world: World): Map<number, SquadBlackboard> {
  let map = WORLD_BOARDS.get(world);
  if (!map) {
    map = new Map();
    WORLD_BOARDS.set(world, map);
  }
  return map;
}

/** Classify an actor's tactical `SquadRole` from its cognitive profile, archetype, and kit. */
export function classifySquadRole(actor: Actor): SquadRole {
  const profile = resolveCognitiveProfile(actor);
  if (profile.isCommander || actor.squadLeader && actor.brain?.type === 'commander') {
    return 'commander';
  }
  for (let i = 0; i < actor.skills.length; i++) {
    const sk = actor.skills[i];
    if (!sk) continue;
    if (sk.def.tags?.includes('heal') || sk.def.id.includes('mend') || sk.def.id.includes('heal')) return 'mender';
  }
  const def = actor.defId ? MONSTERS[actor.defId] : undefined;
  if (def?.id.includes('prodder') || def?.id.includes('handler') || def?.id.includes('drover')) {
    return 'handler';
  }
  const norm = actor.brain ? normalizeBrain(actor.brain) : undefined;
  const arch = norm?.base.type ?? profile.fallbackArchetype;
  if (arch === 'bomber' || norm?.fuseRange !== undefined || def?.id.includes('sapper') || def?.id.includes('trapsmith')) {
    return 'sapper';
  }
  if (arch === 'protector' || arch === 'juggernaut') return 'anchor';
  if (arch === 'flanker' || arch === 'assassin') return 'flanker';
  if (arch === 'caster' || arch === 'artillery' || arch === 'strafer') return 'artillery';
  return 'skirmisher';
}

function isCommanderReady(c: Actor | undefined, world: World): c is Actor {
  return !!c
    && !c.dead
    && !c.downed
    && !c.passive
    && c.team === 'enemy'
    && !c.isStunned()
    && c.aiMoraleUntil <= world.time
    && (c.emergeUntil ?? 0) <= world.time;
}

/** Resolve the squad blackboard key for an actor (`squadId` when grouped, or a
 *  dynamic commander-keyed band around the nearest allied Commander in earshot). */
export function resolveActorSquadKey(actor: Actor, world: World): number | undefined {
  if (actor.isMinion() || actor.team !== 'enemy') return undefined;
  if (actor.squadId !== undefined) return actor.squadId;
  const profile = resolveCognitiveProfile(actor);
  if (profile.isCommander) return SQUAD_BLACKBOARD_CFG.dynamicKeyBase + actor.id;
  if (actor.aiDynamicCommanderId !== undefined) {
    const prev = world.actorById(actor.aiDynamicCommanderId);
    if (isCommanderReady(prev, world)
      && areActorsAllied(actor, prev)
      && prev.tier === actor.tier
      && dist(actor.pos, prev.pos) <= SQUAD_BLACKBOARD_CFG.commandRadiusPx) {
      return prev.squadId ?? (SQUAD_BLACKBOARD_CFG.dynamicKeyBase + prev.id);
    }
    actor.aiDynamicCommanderId = undefined;
  }
  return undefined;
}

export function getSquadBlackboard(world: World, key: number): SquadBlackboard | undefined {
  return boardsOf(world).get(key);
}

function ensureBoard(world: World, key: number, faction: string, anchorPos: Vec2): SquadBlackboard {
  const map = boardsOf(world);
  let b = map.get(key);
  if (!b) {
    b = {
      key,
      faction,
      commanderLostAt: -1,
      lastEvalAt: -999,
      lastDirectiveAt: -999,
      anchorPos: vec(anchorPos.x, anchorPos.y),
      roles: new Map(),
      playCooldowns: new Map(),
    };
    map.set(key, b);
  }
  return b;
}

function collapseCommanderOrders(board: SquadBlackboard, world: World): void {
  if (board.activePlay) {
    for (const id of board.activePlay.obedientIds) {
      const sub = world.actorById(id);
      if (sub) {
        sub.aiSquadPlayPhase = undefined;
        sub.aiSquadPlayKind = undefined;
        sub.tellNextAt = 0;
      }
    }
    board.activePlay = undefined;
  }
  board.directive = undefined;
}

function gatherCommanderSubordinates(commander: Actor, world: World): Actor[] {
  const out = squadMembersScratch;
  out.length = 0;
  const near = world.actorsNear(
    commander.pos.x,
    commander.pos.y,
    SQUAD_BLACKBOARD_CFG.commandRadiusPx,
    squadNearScratch,
  );
  for (let i = 0; i < near.length; i++) {
    const a = near[i];
    if (a.dead || a.downed || a.passive || a.team !== 'enemy' || a.isMinion()) continue;
    if (a.tier !== commander.tier || !areActorsAllied(commander, a)) continue;
    if (commander.squadId !== undefined && a.squadId !== undefined && a.squadId !== commander.squadId) continue;
    if (a.squadId === undefined && a !== commander) {
      a.aiDynamicCommanderId = commander.id;
    }
    out.push(a);
  }
  return out;
}

function chooseCampDirective(commander: Actor, world: World): CampDirectiveKind {
  const settlement = world.settlementForActor?.(commander);
  if (settlement) {
    if (settlement.canExcavateLair && settlement.stage >= 3 && !settlement.lairEntranceId) {
      return 'excavate_lair';
    }
    if (settlement.stockpile >= settlement.nextUpgradeCost * 0.5) {
      return 'fortify_works';
    }
    return 'haul_spoils';
  }
  return 'patrol_perimeter';
}

/** Tick Commander orchestration for a squad leader / Commander archetype:
 *  maintains live `SquadBlackboard` roles, issues out-of-combat `CampDirective`s
 *  to Tier-3 Radiant hands, and calls coordinated in-combat `SquadSetPlay`s
 *  gated by subordinate `obedience`. */
export function tickCommanderBlackboard(
  actor: Actor,
  world: World,
  target: Actor | undefined,
): void {
  if (actor.isMinion() || actor.team !== 'enemy') return;
  // Never compete with an authored `encounterCombat` recipe group that owns its own conductor.
  if (actor.encounterGroup && actor.encounterOrder) return;

  const profile = resolveCognitiveProfile(actor);
  const isPromotedAlpha = actor.buffs.has(ALPHA_SUCCESSION_BUFF.id);
  const actsAsCommander = profile.isCommander || (!!actor.squadLeader && isPromotedAlpha);

  const key = resolveActorSquadKey(actor, world);
  if (key === undefined) return;
  const board = ensureBoard(world, key, actor.faction ?? 'wild', actor.aiAnchor ?? actor.pos);

  // Verify existing commander is still fit; if they fell, collapse coordinated plays immediately!
  if (board.commanderId !== undefined) {
    const curCmd = world.actorById(board.commanderId);
    if (!isCommanderReady(curCmd, world)) {
      board.commanderId = undefined;
      board.commanderLostAt = world.time;
      collapseCommanderOrders(board, world);
    }
  }

  if (!actsAsCommander || !isCommanderReady(actor, world)) return;

  if (board.commanderId === undefined || board.commanderId === actor.id) {
    board.commanderId = actor.id;
  } else {
    return;
  }

  // Advance telegraph -> active -> expire transitions on any running set-play.
  if (board.activePlay) {
    const play = board.activePlay;
    if (world.time >= play.until) {
      collapseCommanderOrders(board, world);
    } else if (play.phase === 'telegraph' && world.time >= play.telegraphUntil) {
      play.phase = 'active';
      for (const id of play.obedientIds) {
        const sub = world.actorById(id);
        if (sub && !sub.dead) {
          sub.aiSquadPlayPhase = 'active';
          sub.tellNextAt = 0;
        }
      }
    }
  }

  if (world.time - board.lastEvalAt < SQUAD_BLACKBOARD_CFG.evalEverySec) return;
  board.lastEvalAt = world.time;
  board.anchorPos = actor.aiAnchor ? vec(actor.aiAnchor.x, actor.aiAnchor.y) : vec(actor.pos.x, actor.pos.y);

  const members = gatherCommanderSubordinates(actor, world);
  board.roles.clear();
  let anchorCount = 0;
  let flankerCount = 0;
  let artilleryCount = 0;
  let routingCount = 0;
  let woundedVip: Actor | undefined;
  let lowestVipFrac = 0.78;

  for (let i = 0; i < members.length; i++) {
    const m = members[i];
    const role = m === actor ? 'commander' : classifySquadRole(m);
    board.roles.set(m.id, role);
    if (role === 'anchor') anchorCount++;
    else if (role === 'flanker') flankerCount++;
    else if (role === 'artillery') artilleryCount++;
    if (m.aiMoraleUntil > world.time) routingCount++;
    if (role === 'commander' || role === 'mender' || role === 'artillery') {
      const frac = m.life / Math.max(1, m.maxLife());
      if (frac < lowestVipFrac) {
        lowestVipFrac = frac;
        woundedVip = m;
      }
    }
  }

  // Out-of-combat: Commander directs camp / patrol labor on the blackboard.
  if (!target) {
    if (board.activePlay) collapseCommanderOrders(board, world);
    if (world.time - board.lastDirectiveAt >= SQUAD_BLACKBOARD_CFG.directiveEverySec) {
      board.lastDirectiveAt = world.time;
      board.directive = {
        kind: chooseCampDirective(actor, world),
        issuerId: actor.id,
        until: world.time + SQUAD_BLACKBOARD_CFG.directiveDurationSec,
      };
    }
    return;
  }

  // In-combat: clear peacetime camp directives and evaluate tactical set-plays!
  board.directive = undefined;
  if (board.activePlay || members.length < 2) return;

  const dTarget = dist(actor.pos, target.pos);
  const foeCast = castRemaining(target);
  const cdReady = (k: SquadPlayKind): boolean => (board.playCooldowns.get(k) ?? 0) <= world.time;

  let chosen: SquadPlayKind | undefined;
  let bestScore = 0;

  if (routingCount >= 1 && cdReady('rally_stand')) {
    chosen = 'rally_stand';
    bestScore = 12 + routingCount * 3;
  }
  if (anchorCount >= 1 && (woundedVip || dTarget < 240) && cdReady('shield_screen')) {
    const sc = 8 + (woundedVip ? (1 - lowestVipFrac) * 8 : 2) + artilleryCount * 1.5;
    if (sc > bestScore) { chosen = 'shield_screen'; bestScore = sc; }
  }
  if (flankerCount >= 2 && dTarget >= 95 && dTarget <= 430 && cdReady('pincer_envelop')) {
    const sc = 7.5 + flankerCount * 1.8;
    if (sc > bestScore) { chosen = 'pincer_envelop'; bestScore = sc; }
  }
  if ((members.length >= 3 || foeCast >= 0.45) && dTarget <= 520 && cdReady('focus_mark')) {
    const sc = 6 + (foeCast > 0 ? 4 : 0) + Math.min(4, members.length * 0.7);
    if (sc > bestScore) { chosen = 'focus_mark'; bestScore = sc; }
  }

  if (!chosen) return;

  const obedientIds = new Set<number>();
  const flankSigns = new Map<number, -1 | 1>();
  const disciplineBonus = actor.sheet.get('commandDiscipline');
  let nextFlankSign: -1 | 1 = -1;

  for (let i = 0; i < members.length; i++) {
    const m = members[i];
    if (m.encounterOrder || m.aiCommand || m.standingOrder) continue;
    const baseOb = m.aiObedience ?? 0.85;
    const obedience = m === actor
      ? 1
      : (baseOb <= 0 ? 0 : Math.min(1, baseOb + disciplineBonus * 0.15));
    if (m === actor || aiMotorRoll(m, world) < obedience) {
      obedientIds.add(m.id);
      m.aiSquadPlayKind = chosen;
      m.aiSquadPlayPhase = 'telegraph';
      m.tellNextAt = 0;
      if (chosen === 'pincer_envelop' && board.roles.get(m.id) === 'flanker') {
        flankSigns.set(m.id, nextFlankSign);
        nextFlankSign = nextFlankSign === -1 ? 1 : -1;
      }
      if (chosen === 'rally_stand' && m.aiMoraleUntil > world.time) {
        m.aiMoraleUntil = 0;
      }
    }
  }

  if (obedientIds.size < 2) {
    for (const id of obedientIds) {
      const sub = world.actorById(id);
      if (sub) { sub.aiSquadPlayKind = undefined; sub.aiSquadPlayPhase = undefined; }
    }
    return;
  }

  const telegraphUntil = world.time + SQUAD_BLACKBOARD_CFG.telegraphSec;
  const until = telegraphUntil + SQUAD_BLACKBOARD_CFG.playDurationSec;
  board.activePlay = {
    kind: chosen,
    commanderId: actor.id,
    phase: 'telegraph',
    telegraphUntil,
    until,
    focusTargetId: target.id,
    wardActorId: (woundedVip ?? actor).id,
    obedientIds,
    flankSigns,
  };
  board.playCooldowns.set(chosen, until + SQUAD_BLACKBOARD_CFG.playCooldownSec);
}

/** Notify the squad blackboard immediately when an actor dies so any Commander-led
 *  set-plays collapse cleanly the instant their Commander falls. */
export function notifySquadActorDeath(dead: Actor, world: World): void {
  const map = WORLD_BOARDS.get(world);
  if (!map) return;
  for (const [key, board] of map.entries()) {
    board.roles.delete(dead.id);
    if (board.commanderId === dead.id) {
      board.commanderId = undefined;
      board.commanderLostAt = world.time;
      collapseCommanderOrders(board, world);
    }
    if (board.roles.size === 0 && board.commanderId === undefined && !board.activePlay) {
      map.delete(key);
    }
  }
}

export function clearSquadBlackboards(world: World): void {
  WORLD_BOARDS.get(world)?.clear();
}

/** Resolve any active Commander `SquadSetPlay` tuning overlay, target focus,
 *  ward assignment, or opposite pincer sign for an obedient subordinate.
 *  Returns `undefined` when no Commander leads or after the Commander falls,
 *  letting the subordinate fall back directly to its native `ARCHETYPES` tuning! */
export function resolveSquadPlayOverlay(
  actor: Actor,
  world: World,
  baseTuning: BrainTuning,
): {
  tuning: BrainTuning;
  focusTarget?: Actor;
  wardActor?: Actor;
} | undefined {
  if (actor.isMinion() || actor.team !== 'enemy') return undefined;
  if (actor.encounterOrder || actor.aiCommand || actor.standingOrder) return undefined;
  const key = resolveActorSquadKey(actor, world);
  if (key === undefined) {
    if (actor.aiSquadPlayPhase) { actor.aiSquadPlayPhase = undefined; actor.aiSquadPlayKind = undefined; }
    return undefined;
  }
  const board = boardsOf(world).get(key);
  if (!board || board.commanderId === undefined) {
    if (actor.aiSquadPlayPhase) { actor.aiSquadPlayPhase = undefined; actor.aiSquadPlayKind = undefined; }
    return undefined;
  }
  const cmd = world.actorById(board.commanderId);
  if (!isCommanderReady(cmd, world)) {
    board.commanderId = undefined;
    board.commanderLostAt = world.time;
    collapseCommanderOrders(board, world);
    return undefined;
  }
  const play = board.activePlay;
  if (!play || world.time >= play.until || !play.obedientIds.has(actor.id)) {
    if (actor.aiSquadPlayPhase) { actor.aiSquadPlayPhase = undefined; actor.aiSquadPlayKind = undefined; }
    return undefined;
  }
  if (play.phase === 'telegraph') {
    // During the 0.65s telegraph beat, bodies wear the telegraph tell before committing the maneuver!
    return undefined;
  }

  const role = board.roles.get(actor.id) ?? classifySquadRole(actor);
  const focusTarget = play.focusTargetId !== undefined ? world.actorById(play.focusTargetId) : undefined;
  const validFocus = focusTarget && !focusTarget.dead && !focusTarget.downed && !focusTarget.untargetable
    && world.hostileTo(actor, focusTarget)
    ? focusTarget
    : undefined;
  const wardActor = play.wardActorId !== undefined ? world.actorById(play.wardActorId) : undefined;
  const validWard = wardActor && !wardActor.dead && areActorsAllied(actor, wardActor) ? wardActor : undefined;

  let overlay: BrainTuning | undefined;
  switch (play.kind) {
    case 'shield_screen':
      if (role === 'anchor' && validWard && validWard !== actor) {
        overlay = { move: { style: 'interpose' } };
      } else if (role === 'artillery') {
        overlay = { move: { style: 'crossfire', flankStep: 115, relocateFor: [0.6, 0.85], fireFor: [1.5, 2.1] } };
      }
      break;
    case 'pincer_envelop':
      if (role === 'flanker' || role === 'skirmisher') {
        const sign = play.flankSigns.get(actor.id);
        if (sign !== undefined) actor.aiSign = sign;
        overlay = { move: { style: 'orbit', pace: 1.12 }, behavior: { encircle: { front: 1 } } };
      } else if (role === 'anchor') {
        overlay = { move: { style: 'direct', closeFrac: 0.88 } };
      }
      break;
    case 'focus_mark':
      if (role !== 'commander' && role !== 'mender') {
        overlay = { skillUse: { cadence: [0.1, 0.25] } };
      }
      break;
    case 'rally_stand':
      overlay = { morale: null, move: { pace: 1.08 } };
      break;
  }

  return {
    tuning: overlay ? mergeTuning(baseTuning, overlay) : baseTuning,
    focusTarget: validFocus,
    wardActor: play.kind === 'shield_screen' && role === 'anchor' ? validWard : undefined,
  };
}

// --- DRAWN == TESTED TELL SOURCES (zero floating captions!) ------------------
TELL_SOURCES.squadPlay = (a: TellBody) =>
  a.aiSquadPlayPhase === 'active' ? 1 : a.aiSquadPlayPhase === 'telegraph' ? 0.5 : 0;
TELL_SOURCES.radiantCarry = (a: TellBody) => (a.aiRadiantPayload ? 1 : 0);
TELL_SOURCES.radiantAlarm = (a: TellBody) => (a.aiRadiantAlarmRun ? 1 : 0);

export const SQUAD_PLAY_TELLS: TellSpec[] = [
  { source: 'squadPlay', steps: 2, portrait: 0, channel: { kind: 'glow', color: '#e6b85c', max: 0.34 } },
  { source: 'squadPlay', steps: 2, portrait: 0, channel: { kind: 'lean', amp: 0.38 } },
];

export const RADIANT_TASK_TELLS: TellSpec[] = [
  { source: 'radiantCarry', steps: 1, portrait: 0, channel: { kind: 'scale', amp: 0.08 } },
  { source: 'radiantCarry', steps: 1, portrait: 0, channel: { kind: 'lean', amp: 0.45 } },
  { source: 'radiantAlarm', steps: 1, portrait: 0, channel: { kind: 'glow', color: '#f06a38', max: 0.42 } },
  { source: 'radiantAlarm', steps: 1, portrait: 0, channel: { kind: 'lean', amp: 0.72 } },
];

// Attach DRAWN == TESTED tells to enemy combatant definitions without mutating portrait defaults.
registerExtraDefTells(def => {
  const d = def as {
    faction?: string;
    passive?: boolean;
    groundDevice?: unknown;
    brain?: { type?: string; squad?: unknown };
  };
  if (d.passive || d.groundDevice || d.faction === 'vacant') return undefined;
  if ((d.faction && SAPIENT_SETTLEMENT_FACTIONS.has(d.faction))
    || d.brain?.type === 'commander'
    || d.brain?.squad !== undefined) {
    return [...SQUAD_PLAY_TELLS, ...RADIANT_TASK_TELLS];
  }
  return undefined;
});
