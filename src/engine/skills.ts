import { frameSkillIds, type FrameSpec, type FrameCast } from './frameSpec';
import { cohortSkillIds, type CohortSpec, type CohortCast } from './cohortSpec';
import { summonArtIds, type SummonArtsSpec, type SummonArtCast } from './summonArtsSpec';
import { projectileArtsDelivery, type ProjectileArtsSpec } from './projectileArtsSpec';
import type { ProjectileArtCast } from './projectileArts';
import { minionBodyTags, summonScopeTags } from './skillScopes';
import { empowermentPassive, treeInstanceNodeRanks, treePointBudget } from './skillEmpowerment';
import { guardArtsOf, type GuardArtsSpec } from './guardArtsSpec';
import { companionBondOf, type CompanionBondSpec } from './companionSpec';
import { challengeDelivery, type ChallengeSpec } from './challengeSpec';
import { attackSequenceDelivery, attackSequenceOf, attackSequenceStatuses, attackSequenceSweepInstances, type AttackSequenceSpec } from './attackSequenceSpec';
// ---------------------------------------------------------------------------
// Skill definition schema.
//
// A skill is PURE DATA: tags + cost + a *delivery* (how it reaches targets)
// + a list of *effects* (what happens when it lands). Players, monsters and
// minions all execute skills through the exact same pipeline (world.useSkill).
// Adding a new skill never requires engine changes — compose a delivery with
// effects in src/data/skills.ts.
//
// Lifecycle & randomness primitives available to deliveries:
//  - CountSpec ranges ([min,max]) anywhere a count appears
//  - weighted summon pools, minion lifespans, persistent contracts
//    (mana reservation + timed respawn), invulnerable/untargetable minions
//  - storm deliveries (scattered strikes, immediate or sequenced)
// ---------------------------------------------------------------------------

import type { AIAction } from './brain';
import type { RuneId } from '../data/invocations'; // InvocationTreeSpec uses the shared rune alphabet
import type { AttributeId, DamageType, Modifier, SkillTag } from './stats';
import {
  encodeTagArrayMask, indexExtraMods, lookupTaggedSetCache, markImmutableTagSet,
  STAT_DEFS, storeTaggedSetCache, type TaggedSetCache,
} from './stats'; // treeAuraOverrideErrors validates recipient modifiers
import { PERF_SLABS } from './perfSlabs';
import { STATUS_DEFS, tuneAilmentChance } from './status';
import type { CurveKind } from './curves';
import type { ConjureGrant } from './flux';
import type { ChronoSpec } from './timeflow';
import type { UltimateSpec } from './ultimates';
import type { ThrongSourceRow, ThrongSpec } from './throng';
import { writStageCap, type WritSpec } from './writs';
import type { OpticSpec } from './optics';
import type { ArmatureSpec } from './armatures';
import type { TelluricCommandEffect, TelluricSpec } from './telluric';
export type { TelluricCommandEffect } from './telluric';
import type { CaparisonCommandEffect, CaparisonSpec } from './caparisons';
export type { CaparisonCommandEffect } from './caparisons';
import type { SyzygyCommandEffect, SyzygySpec } from './syzygy';
export type { SyzygyCommandEffect } from './syzygy';
import type { CultivarCommandEffect, CultivarSpec } from './cultivars';
export type { CultivarCommandEffect } from './cultivars';
import type { LeydenCommandEffect, LeydenSpec } from './leyden';
export type { LeydenCommandEffect } from './leyden';
import type { GrabHandoffSpec, GrabSpec } from './grab';
import type { PossessSpec, ShiftSpec } from './possess';
import type { GaugeSpec } from './gauge'; // THE GAUGE FABRIC — SkillDef.gauge
import type {
  DomainLawSpec, GestaltConductorSpec, GlassCageSpec, TemporalAnchorSpec,
} from './bespokeUltimates';
export type {
  DomainLawSpec, GestaltConductorSpec, GlassCageSpec, TemporalAnchorSpec,
} from './bespokeUltimates';
import type { BirthEffect } from './clutch';
import { veinMechanisms, veinMods, type SupportRollBase, type SupportRolled } from './supportbase';
import { treeGraph, treeLimbOfNode, treePrereqMissing, treeSealName, treeSealedSet, treeSpentCount } from './skilltree'; // THE SKILL-TREE GRAPH — the one resolver behind the tree reads below
import type { PartSpec } from '../render/vis/parts';


/** Sheds collectible Elemental Remnant orbs around the cast/impact origin. */
export interface ShedRemnantsEffect {
  type: 'shedRemnants';
  elements: ('fire' | 'cold' | 'lightning')[];
  count: number;
}



/** Inscribes runes directly into the caster's Invocation rune bank, optionally
 *  triggering an immediate free Invocation release while retaining half the weave. */
export interface WeaveRunesEffect {
  type: 'weaveRunes';
  runes: ('ember' | 'arc' | 'rime' | 'glyph')[];
  autoInvoke?: boolean;
}


// --- Deliveries: how the skill reaches its targets -------------------------

/**
 * Counts can be fixed or a [min, max] range rolled per use. Count-modifying
 * stats (projectileCount, stormCount) shift BOTH bounds of a range.
 */
export type CountSpec = number | [number, number];

/** Form of a projectile — visual AND collision (engine/projForms.ts): the
 *  hit test samples the same PROJ_FORM_GEO curve the renderer strokes, so
 *  wide forms (bar / arc / wave) hit exactly where their art travels.
 *  ProjectileDelivery.hitForm: 'circle' opts a skill back to the classic
 *  radius disc. */
export type ProjectileShape =
  | 'vortex' // a spinning wind disc; its entire visible wash is the hit surface
  | 'circle' | 'square' | 'line' | 'triangle' | 'octagon'
  | 'bar'    // a wide front perpendicular to travel (beams, force walls)
  | 'arc'    // a crescent opening backward (Frost Pulse)
  | 'wave';  // a rolling sine front (Fire Siege)

/**
 * Composable TRAJECTORY ATTRIBUTES. Each axis is a strength (0 = inert), and
 * each rides a stat (homingPower, erraticPower, spiralPower, orbitPower,
 * spinPower, weavePower): the values here are the skill's INNATE baselines,
 * fed to the stat query as its base — so supports, passives, and future
 * affixes can create an axis from nothing (flat), sharpen an innate one
 * (increased/more), or dampen it (negative more — Trueflight straightens
 * erratic flight). Axes COMPOSE freely: spiral + erratic wobbles the spiral,
 * weave + orbit traces a figure-eight around the caster, orbit + spiral is a
 * slowly widening orbit, homing + spin drifts a spinning blade toward prey.
 * The integrator lives in World.advanceProjectile.
 */
export interface TrajectorySpec {
  /** Turn rate toward enemies, rad/s (homingPower). */
  homing?: number;
  /** Turn rate toward the CASTER'S LIVE AIM POINT, rad/s (guidePower) — the
   *  missile is a marionette on the cursor's string (Arcane Missiles;
   *  construct-fired projectiles follow their OWNER's cursor — Hell Rift). */
  guide?: number;
  /** Random steering jitter, rad/s (erraticPower). */
  erratic?: number;
  /** Revolve around a FIXED anchor — the cast point — while the radius grows;
   *  strength is angular speed in rad/s, and the radial growth scales with
   *  projectile speed (spiralPower). With orbit also active, spiral yields
   *  the revolution to the tether and contributes only the growth. */
  spiral?: number;
  /** Revolve TETHERED to the caster at a held radius; strength scales the
   *  revolution (1 ≈ tangential speed equal to projectile speed) (orbitPower). */
  orbit?: number;
  /** Spin around the flight axis — a tight epicycle; strength is the spin
   *  rate in rad/s (spinPower). */
  spin?: number;
  /** Weave a figure-eight along the travel line; strength is the weave
   *  frequency in rad/s (weavePower). */
  weave?: number;
  /** Lateral size of the spin / weave offsets, units (default 35 / 45). */
  amplitude?: number;
  /** Starting tether radius while orbiting, units (default 50). */
  orbitRadius?: number;
  /** ACCELERATION: fractional speed change per second of flight (+0.6 =
   *  gathers 60%/s, negative = bleeds speed; floors at a crawl). The
   *  projAccel stat rides it (Momentum). */
  accel?: number;
  /** ZIG-ZAG (Skittering Bolt): the flight KINKS every `interval` seconds
   *  (and on every survived hit when `onHit`), alternating ±angleDeg —
   *  and each turn SHEDS `shed` shard projectiles in the direction it
   *  abandoned. Pairs with guide for player-drawn angles. */
  zigzag?: { interval: number; angleDeg: number; onHit?: boolean; shed?: number };
  /** TERRAIN BOUNCE (Galewisp): ricochets off rocks, walls and masonry
   *  this many times before dying — the twister that works the room. */
  bounce?: number;
  /** FRAME REBOUND (the fourth wall — engine/fourthwall.ts): banks off the
   *  edge of the caster's governing VIEW FRAME this many times, each
   *  rebound re-arming the flight's range and hit ledger (the re-throw
   *  idiom). The projFrameBounce stat deepens it exactly the way
   *  projBounce deepens `bounce` — the kindred law; gems create the lane
   *  from nothing on frameless flights. */
  frameBounce?: number;
  /** RECURVE (Heartchaser): on a survived hit, this `chance` to whip
   *  around and strike the SAME victim again — × `decay` per recurve, so
   *  the miracle shots run out. The victim's hit-lock clears on the turn. */
  recurve?: { chance: number; decay?: number };
  /** SELECTIVE PIERCE (Heartchaser): the shot has ONE prey — the nearest
   *  enemy at launch (or the homing target) — and passes HARMLESSLY
   *  through everything else. When the prey dies, it retargets. */
  selectivePierce?: true;
  /** CAROM ON HIT (the no-pierce Galewisp): entity impacts DEFLECT the
   *  flight (a wide random bounce off the body) instead of ending it —
   *  the victim can be struck again after `rehit`-style lockout seconds. */
  caromOnHit?: number;
  /** ARC-TO (Rimeclaw): the volley fans out, then every shot CONVERGES on
   *  the cast point and DETONATES there — strength is the convergence
   *  turn-rate in rad/s (higher = tighter hook). Dies on arrival (the
   *  explode payload fires); pairs naturally with `explode`. */
  arcTo?: number;
}

/**
 * A TETHER: a live LINE between two anchors — a spawned object and its
 * caster, an object and its sibling objects, or the caster and a resolved
 * target. The band between the endpoints is a transient field: hostiles
 * crossing it take typed damage over time (a "bleed" that exists only while
 * they touch the line — no status is ever applied), and allied bands can
 * heal what stands in them. Carried INNATELY by a skill (SkillDef.tether)
 * or granted by a support (Tripwire, Transient Inferno, Lifeline). Beam
 * damage honours the conversion schema like any other typed source.
 */
export interface TetherSpec {
  /** Authored geometry, independent of damage conversion or wardrobe tint. */
  visual?: string;
  /** 'caster': spawned object ↔ its caster. 'network': spawned object ↔
   *  every sibling object of the same skill within `radius` (a trap web).
   *  'target': caster ↔ the skill's resolved target (bond skills/supports —
   *  needs targeting). */
  link: 'caster' | 'network' | 'target';
  /** Who the band affects (default 'enemies'). */
  affects?: 'enemies' | 'allies' | 'all';
  /** Damage per second to hostiles crossing the band — scaled by the
   *  caster's damage stat at attach time, then CONVERTED. */
  dps?: number;
  /** Optional character-level slope added to `dps` (`dps + dpsPerLevel * owner.level`). */
  dpsPerLevel?: number;
  damageType?: DamageType;
  /** Healing per second to allied actors inside the band (endpoints too). */
  healPerSec?: number;
  /** Optional character-level slope added to `healPerSec` (`healPerSec + healPerLevel * owner.level`). */
  healPerLevel?: number;
  /** Half-width of the band's touch test, units (default 10). */
  width?: number;
  /** network: max link distance between sibling objects (default 360). */
  radius?: number;
  /** target-link lifespan in seconds (× effectDuration; default 8). Object
   *  links instead live exactly as long as both endpoints do. */
  duration?: number;
  /** Band colour (default: the beam's dominant damage-type tint, or the
   *  heal green). */
  color?: string;
}

/**
 * AIM TRANSFORMS — how a use picks its strike bearing, relative to the
 * caster's aim. Carried by a SKILL (identity: Buckler Strike's alternating
 * figure) or a SUPPORT (grafted: Alternating Strikes on any melee skill).
 *
 * `random`: each use lashes out at a random bearing inside a SECTOR —
 * offsetDeg centers it (0 = ahead, 180 = behind), spreadDeg is its full
 * width, and the randomArc stat scales the spread (Wild Abandon widens a
 * flurry to a full circle; a negative-more focuses it). The sector is
 * LOCKED to the aim at cast time.
 *
 * `sequence`: the skill PLAYS ITSELF — per-step bearing offsets (degrees,
 * relative to the cast aim) delivered one per `pause` seconds (÷ attack/cast
 * speed). Bearings bake at cast time, so the figure holds even as the caster
 * whirls. Multistrike repeats re-enter the skill and replay the WHOLE figure.
 */
export interface AimSpec {
  random?: { offsetDeg?: number; spreadDeg: number };
  sequence?: { steps: number[]; pause: number };
}

/** One tag-gate check against an explicit tag pool — the primitive behind
 *  every fit test (def-level, instance-level, lane pools, crew pools). */
export function supportFitsTags(sup: SupportDef, tags: readonly SkillTag[]): boolean {
  if (sup.excludeTags && sup.excludeTags.some(t => tags.includes(t))) return false;
  if (!sup.requiresTags || !sup.requiresTags.length) return true;
  return sup.requiresTags.some(t => tags.includes(t));
}

/** THE RAW SLOT LANE — sockets plus derived grafts, in slot order (sockets
 *  first, grafts after), BEFORE any admission gate. The ONE spread every
 *  gem-PRESENCE reader walks: hostSockets' fixpoint, the crew riders pool
 *  (crewSkillsServed) and the crew cost tax (instanceMods) all start here,
 *  so a graft is a socket to every downstream law — the same pool
 *  World.forwardSummonSockets already carries aboard minted bodies. Safe
 *  by the no-second-copy law: recalcSeat never derives a graft whose gem
 *  id is already socketed (or grafted by an earlier source), so the spread
 *  cannot double-count. Socket SURGERY (socketSupport / unsocket, the bag
 *  UI) deliberately touches `inst.sockets` alone — grafts are derived
 *  state, never owned stones. Returns the LIVE array without grafts or support exclusions:
 *  read-only by contract. */
export function socketsWithGrafts(inst: SkillInstance): readonly (SupportInstance | null)[] {
  const policy = inst.def.castPolicy?.supports;
  if (policy === false) return [];
  const slots = inst.grafts?.length ? [...inst.sockets, ...inst.grafts] : inst.sockets;
  return policy ? slots.map(s => s && allowsSupport(inst.def, s.def) ? s : null) : slots;
}

/**
 * THE LANE ROUTER — the sockets that serve the HOST instance's own casts.
 * A gem serves exactly the lanes it FITS: one admitted through the CREW
 * gate (it boards the minions a summon mints) must not shape the summon
 * cast itself — Alternating Strikes on Summon Skeleton Warrior alternates
 * the warriors' cleaves, never the summoning, and Legion Call keeps sole
 * custody of summon-cast shaping. Fit is computed to FIXPOINT over granted
 * tags (arrangement-independent, matching the socket gate): a gem serves
 * the host when its tag gate passes against the def's tags plus the grants
 * of other host-serving gems. Hybrid defs opt into both lanes BY TAGGING —
 * a melee+summon skill hands melee gems the host swing AND the crew; the
 * router is pure data, no flags. On a minion's own instance the forwarded
 * copies re-pass this check by construction (they were fit-forwarded, kit
 * gems compose in the same pool), so every payload reader filters through
 * here uniformly. Slot order is preserved in the result — meta chains and
 * first-graft-wins rules stay player-curated.
 */
export function hostSockets(inst: SkillInstance): SupportInstance[] {
  return getInstStructure(inst).serving;
}

// --- THE WORN GRAFT (slot grafts) — supports granted by POSITION -----------

/** Skill-bar length: 8 slots — [LMB, RMB, key1, key2, key3, key4, key5, key6].
 *  THE ONE bar-shape truth: world's padBar/MAX_LEARNED_SKILLS, the worn
 *  slot-graft stat family and its affix catalog all derive from it — grow
 *  the bar and every fabric follows with zero further edits. */
export const BAR_SLOTS = 8;

/** THE WORN GRAFT — the `slotgraft_<slot>_<gemId>` stat family: the value IS
 *  the granted gem's LEVEL (summed across grantors through the ordinary stat
 *  engine, floored, clamped to MAX_SUPPORT_LEVEL at injection; below 1 grants
 *  nothing). The slot ordinal is 1-BASED in the id — the player's own
 *  vocabulary ("Skill Slot 3") — and leads the gem id because gem ids carry
 *  underscores of their own. ANY modifier source may grant one (rolled affix,
 *  unique line, vestige word, passive node, class innate); World.recalcSeat
 *  derives the granted SupportInstance onto WHATEVER SKILL the player has
 *  bound to that bar seat — through the full socket-time gate
 *  (supportFitsInstOrCrew, so a misfit stays honestly dormant and SELF-LIFTS
 *  when a socketed enabler arrives) and the forward lane's no-second-copy
 *  law (a gem already socketed or grafted wins; the worn copy yields). The
 *  graft binds to the SEAT, never the skill: re-binding the bar re-aims it —
 *  gear that grants supports, pointed by the player's own hand. */
export const SLOTGRAFT_PREFIX = 'slotgraft_';

/** Stat id granting gem `gemId` to bar seat `slot1` (1-BASED — "Skill Slot N");
 *  the stat's folded value is the granted gem's level. */
export function slotGraftStat(slot1: number, gemId: string): string {
  return `${SLOTGRAFT_PREFIX}${slot1}_${gemId}`;
}

/** Parse a slot-graft stat id → 0-based bar index + gem id. Null when the id
 *  is not of the family or names a seat the bar does not have. */
export function parseSlotGraftStat(stat: string): { slot: number; gemId: string } | null {
  if (!stat.startsWith(SLOTGRAFT_PREFIX)) return null;
  const m = /^(\d+)_(.+)$/.exec(stat.slice(SLOTGRAFT_PREFIX.length));
  if (!m) return null;
  const slot1 = Number(m[1]);
  if (!Number.isInteger(slot1) || slot1 < 1 || slot1 > BAR_SLOTS) return null;
  return { slot: slot1 - 1, gemId: m[2] };
}

/** THE GRANTED SKILL (THE LEGEND FABRIC — docs/engine/legends.md): the
 *  `skillgrant_<skillId>` stat family. The folded value IS the granted
 *  skill's LEVEL (grantors SUM through the ordinary stat engine, floored,
 *  clamped to the skill's own max at the fold; below 1 grants nothing).
 *  ANY modifier source may write one — a unique line ("Grants Level 2
 *  Firebolt"), a rolled affix, a vestige word, a passive node — and
 *  World.recalcSeat derives a REAL SkillInstance onto the seat (never into
 *  the learned book: the residence stays the player's own): bindable on
 *  the bar like any learned skill, socketable (THE RESIDENCE ON THE ITEM:
 *  its sockets + tree picks persist on the FIRST granting item's
 *  `grantState`, so unequip → re-equip keeps the stones), free of the
 *  learn gate's attribute asks (the item's own level is the gate), never
 *  unlearned into a gem and never leveled with essence (the item's roll is
 *  the level). The slot-graft family's exact shape, aimed at skills. */
export const SKILLGRANT_PREFIX = 'skillgrant_';

/** Stat id granting skill `skillId`; the folded value is its level. */
export function skillGrantStat(skillId: string): string {
  return `${SKILLGRANT_PREFIX}${skillId}`;
}

/** Parse a skill-grant stat id → the skill id it names (null off-family). */
export function parseSkillGrantStat(stat: string): string | null {
  return stat.startsWith(SKILLGRANT_PREFIX) ? stat.slice(SKILLGRANT_PREFIX.length) : null;
}

/** THE GRANT's dials (never literals at the fold sites). */
export const GRANT_CFG = {
  /** Sockets a granted instance carries (the Magic cut's count — a gift,
   *  not a find; the worn-graft lane adds seats on top by position). */
  sockets: 2,
  /** Optional manual skills wait in the Granted strip; triggers need no seat. */
  autoSeat: false,
};

/** THE BLOOM's nature (minionBloom / minionBloomPower — Gravebloom): the
 *  ripened minion's burst rides explodeActor's mitigated lane in THIS type
 *  and tint. One dial, never a literal at the sweep. */
export const BLOOM_CFG = {
  type: 'chaos' as DamageType,
  color: '#9ad66a',
};

// --- THE FIELD DISCIPLINE — loadout surgery is a camp habit ----------------

/** Skill UNLEARNING and support SOCKET/UNSOCKET stay free — but in the
 *  FIELD they demand a cool head: blades cold (no player-side blow dealt
 *  or taken inside calmSec — World.lastCombatAt, the merc-parley clock),
 *  no live hostiles pressing (foeRadius; passive scenery like the training
 *  dummies never counts — they are excluded structurally, not by name),
 *  and a skill leaves the book only while its own clock is quiet
 *  (unlearn alone: off cooldown, not mid-cast). SANCTUARY WAIVES ALL OF IT
 *  (zone objective 'safe' — Lastlight, the sim arena, any future haven):
 *  fall back to town and swap on a whim at the rack, the workshop law.
 *  ONE predicate serves engine gates and panel buttons — World.swapRefusal
 *  — so the refusal speaks the same words everywhere. Deliberately NOT
 *  gated: bar re-binding (choosing a seat is play, not surgery), gem
 *  leveling (only ever forward), passive-graft rebinding (tree powers),
 *  and gear swaps (the wardrobe's own liberty). */
export const SWAP_DISCIPLINE_CFG = {
  /** Safe-objective ground stands the whole law down (the workshop law). */
  sanctuaryWaives: true,
  /** Blades-cold window: seconds since any player-side blow landed. */
  calmSec: 5,
  /** Live, non-passive hostiles within this range = engaged (0 disables). */
  foeRadius: 480,
  /** Unlearn alone also demands the skill's own clock be quiet. */
  unlearnOffCooldown: true,
  unlearnNotCasting: true,
};

/** CREW BOARDING CONFIG — the balance lever over support forwarding.
 *  'gated': boarding demands a RESONANCE key (SupportDef.resonance) riding
 *  the summon skill — the whole system costs one socket. 'free': every
 *  riding gem socketed into a summon boards its crew (the overhaul's
 *  launch behavior). Socketing stays PERMISSIVE in both modes (build your
 *  links before you find the key); dormant gems are marked ⤳✕ in the book
 *  and contribute NOTHING — not even costs. Non-summon crews (Forgebound
 *  proc-conscripts, Hiveborn broods) are never gated. */
export const CREW_CFG = {
  boarding: 'gated' as 'gated' | 'free',
};

/** THE CONSTRUCT FORWARD PRICE (2026-07-22, the user's construct-deck
 *  ruling: allow-and-forward, with a lever) — constructs board host gems
 *  NATIVELY (no Resonance key: the summonHost branch never gates them; the
 *  differentiation from minions is structural), and the forwarded copy is
 *  PRICED: its numeric mod values scale by the construct kind's dial
 *  (deliveryKnock's config shape — grade per lane, identity passthrough
 *  for one-shot devices whose payload IS the skill). Stamped onto the
 *  forwarded socket at forward time, folded once in instanceMods —
 *  Resonance-boarded MINION gems carry no scale (their price is the key's
 *  socket). Tune freely: "go ham with it" ships at 0.7. */
export const CONSTRUCT_FORWARD_CFG = {
  scale: { trap: 1, mine: 1, barrier: 1 } as Record<string, number>,
  scaleDefault: 0.7,
};

/** Is this instance's crew door OPEN — do riding gems actually board?
 *  Free mode: always. Gated: a resonance key must be HOST-SERVING (a key
 *  that doesn't fit the skill opens nothing — the ordinary lane rules
 *  govern the key like any other gem). */
export function crewBoardingOpen(inst: SkillInstance, faction?: string): boolean {
  if (CREW_CFG.boarding === 'free') return true;
  if (inst.nativeCrewFactions?.length && (faction === undefined || inst.nativeCrewFactions.includes(faction))) return true;
  if (inst.def.caparison?.kind === 'steed'
    && ((instanceCaparison(inst)?.extraSeats ?? 0) > 0
      || hostSockets(inst).some(s => (s.def.caparisonOutrider?.extraSeats ?? 0) > 0))) return true;
  return hostSockets(inst).some(s => !!s.def.resonance);
}

/** Cost-family stats an ACTIVELY BOARDING crew gem still bills to the HOST
 *  cast — the summoner strains to field the stronger crew (and persistent
 *  contracts reserve accordingly: the manaCost stat feeds reservations).
 *  One registry, deliberately small: a gem serves host costs AND crew
 *  payloads with no bespoke per-gem fields. Extend with intent. */
export const HOST_COST_STATS: ReadonlySet<string> = new Set([
  'manaCost', 'addedManaCost', 'addedLifeCost',
]);

/** The aim transform a use obeys: a socketed support's graft wins over the
 *  skill's own (one transform per use — they don't stack). THE SKILL-MODE
 *  SEAM (M0): a spent tree node may re-sector the skill's OWN random aim —
 *  the graft above still wins, and an unpicked instance returns the def's
 *  object untouched (byte-identical by construction). */
export function instanceAim(inst: SkillInstance): AimSpec | undefined {
  for (const s of hostSockets(inst)) if (s.def.aim) return s.def.aim;
  const base = inst.def.aim;
  const spreadOver = instanceTreeOver(inst)?.spreadDeg;
  if (spreadOver !== undefined && base?.random) {
    return { ...base, random: { ...base.random, spreadDeg: spreadOver } };
  }
  return base;
}

/** THE RESOLVED DELIVERY (the skill-mode seam, M0 — M1's audit template):
 *  the def stays FROZEN; a spent tree node's typed `over` fields fold onto
 *  a copy here. Unpicked instances return the def's own delivery object
 *  untouched — byte-identical by construction, zero allocation. The cast
 *  path reads delivery through THIS view (executeSkill's one binding). */
export function instanceDelivery(inst: SkillInstance): SkillDef['delivery'] {
  return getInstStructure(inst).delivery;
}

function computeInstanceDelivery(inst: SkillInstance): SkillDef['delivery'] {
  const projectileArts = projectileArtsDelivery(inst);
  if (projectileArts) return projectileArts;
  const attackSequence = attackSequenceDelivery(inst);
  if (attackSequence) return attackSequence;
  const challenge = challengeDelivery(inst);
  if (challenge) return challenge;
  const d = inst.def.delivery;
  const over = instanceTreeOver(inst);
  const capSteed = d.type === 'summon' && inst.def.caparison?.kind === 'steed' ? inst.def.caparison : undefined;
  let outriderSeats = capSteed ? (over?.caparison?.extraSeats ?? capSteed.extraSeats ?? 0) : 0;
  let supOutriderId: string | undefined;
  if (capSteed) {
    for (const s of socketsWithGrafts(inst)) {
      if (s?.def.caparisonOutrider) {
        outriderSeats += s.def.caparisonOutrider.extraSeats;
        supOutriderId ??= s.def.caparisonOutrider.outriderId;
      }
    }
  }
  const activeOutriderId = outriderSeats > 0
    ? (over?.caparison?.outriderId ?? capSteed?.outriderId ?? supOutriderId)
    : undefined;
  if (d.type === 'summon' && (over?.summon || d.selectPool?.length || activeOutriderId)) {
    const summonOver = over?.summon ?? {};
    const resolved = { ...d, ...summonOver };
    resolved.frame = d.frame || summonOver.frame ? { ...d.frame, ...summonOver.frame } : undefined;
    resolved.cohort = d.cohort || summonOver.cohort ? { ...d.cohort, ...summonOver.cohort } : undefined;
    resolved.arts = d.arts || summonOver.arts ? { ...d.arts, ...summonOver.arts } : undefined;
    resolved.crewSkills = union(d.crewSkills, summonOver.crewSkills);
    resolved.crewAuras = union(d.crewAuras, summonOver.crewAuras);
    resolved.crewRules = [...(d.crewRules ?? []), ...[...(summonOver.crewRules ?? [])]
      .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)))];
    resolved.crewInherit = [...(d.crewInherit ?? []), ...(summonOver.crewInherit ?? [])];
    resolved.crewOnDeath = [...(d.crewOnDeath ?? []), ...(summonOver.crewOnDeath ?? [])];
    resolved.crewMods = [...(d.crewMods ?? []), ...(summonOver.crewMods ?? [])];
    if (activeOutriderId) resolved.outriders = union(d.outriders, [activeOutriderId]);
    if (summonOver.pool) delete resolved.monsterId;
    if (summonOver.monsterId) delete resolved.pool;
    if (resolved.selectPool?.length && resolved.pool) {
      resolved.pool = resolved.pool.filter(p => resolved.selectPool!.includes(p.id));
    }
    if (resolved.arts?.balanceSchools && inst.summonSchools?.length && resolved.pool) {
      const wanted = resolved.arts.schools?.filter(s => inst.summonSchools!.includes(s.id)).map(s => s.monster) ?? [];
      if (wanted.length) resolved.pool = resolved.pool.filter(p => wanted.includes(p.id));
    }
    return resolved;
  }
  if (d.type === 'cone' && over?.cone) {
    return { ...d, ...over.cone, ...(over.arcDeg !== undefined ? { arcDeg: over.arcDeg } : {}) };
  }
  if (over?.arcDeg !== undefined && (d.type === 'cone' || d.type === 'melee')) {
    return { ...d, arcDeg: over.arcDeg };
  }
  if (d.type === 'ground' && over?.ground) return { ...d, ...over.ground,
    ...(over.ground.domain ? { domain: mergeTreeDomain(d.domain, over.ground.domain) } : {}) };
  if (d.type === 'storm' && over?.storm) return { ...d, ...over.storm };
  if (d.type === 'carom' && over?.carom) return { ...d, ...over.carom };
  if (d.type === 'dash' && over?.dash) return { ...d, ...over.dash };
  if (d.type === 'blink' && over?.blink) return { ...d, ...over.blink };
  if (d.type === 'projectile' && over?.projectile) {
    const pOver = over.projectile;
    return {
      ...d,
      ...pOver,
      ring: pOver.ring === null ? undefined : (pOver.ring ?? d.ring),
      plantOnLand: pOver.plantOnLand === null ? undefined : (pOver.plantOnLand ?? d.plantOnLand),
      returns: pOver.returns === null ? undefined : (pOver.returns ?? d.returns),
    };
  }
  if (d.type === 'construct' && (over?.construct || (over?.aura && d.aura))) {
    const cOver = over?.construct;
    return {
      ...d,
      ...cOver,
      breakable: cOver?.breakable === null ? undefined : (cOver?.breakable ?? d.breakable),
      deathBurst: cOver?.deathBurst === null ? undefined : (cOver?.deathBurst ?? d.deathBurst),
      taunt: cOver?.taunt === null ? undefined : (cOver?.taunt ?? d.taunt),
      ...(over?.aura && d.aura ? { aura: { ...d.aura, ...mergeTreeAura(d.aura, over.aura) } } : {}),
    };
  }
  if (d.type === 'aura' && (over?.aura || over?.auraDelivery)) return { ...d, ...over?.auraDelivery,
    ...(over?.aura ? { aura: { ...d.aura, ...mergeTreeAura(d.aura, over.aura) } } : {}) };
  return d;
}

/** Seconds between the beats of a META CHAIN — the breath each order gets
 *  to play out before the next fires (a lunge lands before the bang). */
export const META_CHAIN_INTERVAL = 0.85;

/** EVERY meta-action riding an instance's slot, in EXECUTION ORDER: the
 *  skill's innate meta first, then each socketed grant in SLOT ORDER — the
 *  player curates the sequence by arranging gems. One shift-press fires
 *  the whole chain, one beat apart (duplicate payloads dedupe). */
export function instanceMetas(inst: SkillInstance): { skillId: string; label: string }[] {
  const out: { skillId: string; label: string }[] = [];
  const seen = new Set<string>();
  const add = (m?: { skillId: string; label: string }): void => {
    if (m && !seen.has(m.skillId)) { seen.add(m.skillId); out.push(m); }
  };
  const d = instanceDelivery(inst);
  const frameCommand=d.type==='summon' ? d.frame?.charge?.command ?? d.frame?.crush?.command ?? d.frame?.protect?.command : undefined;
  if(frameCommand) add({skillId:frameCommand,label:d.type==='summon'&&d.frame?.charge?'Advance!':d.type==='summon'&&d.frame?.crush?'Crush!':'Guard!'});
  add(d.type === 'summon' && d.cohort?.order ? { skillId: d.cohort.order.skill, label: d.cohort.order.label } : inst.def.meta);
  for (const s of hostSockets(inst)) add(s.def.meta);
  return out;
}

/** The META-ACTION shown on the slot (the chain's FIRST beat — see
 *  instanceMetas for the full order a shift-press fires). */
export function instanceMeta(inst: SkillInstance): { skillId: string; label: string } | undefined {
  return instanceMetas(inst)[0];
}

/** THE META FACE — what the slot's mini-button SAYS: a payload skill may
 *  register a live face (label + ink) read off the pressing seat's own state,
 *  so the button never lies about what a press will do (the stance shift
 *  wears the CURRENT stance, the convert face's law on the meta row). An
 *  unregistered payload shows its authored label. Faces are pure reads. */
export type MetaFace = { label: string; color?: string };
export const META_FACES: Record<string, (
  world: import('./world').World, caster: import('./actor').Actor, host: SkillInstance,
) => MetaFace | undefined> = {};
export function registerMetaFace(skillId: string, face: (typeof META_FACES)[string]): void {
  META_FACES[skillId] = face;
}
export function metaFaceOf(
  world: import('./world').World, caster: import('./actor').Actor, host: SkillInstance,
  meta: { skillId: string; label: string },
): MetaFace {
  return META_FACES[meta.skillId]?.(world, caster, host) ?? { label: meta.label };
}

// === SKILL CONVERSION ==========================================================
// The EXHAUSTED-SKILL two-for-one (SkillDef.convert): while a rule holds,
// PRESSING this skill casts another catalog skill instead — a Tame whose
// bond is full presses as the Whistle; a future kennel converts only at
// four held bonds. The rule is an OPEN REGISTRY entry ('companionsFull'
// ships; packages register their own), the payload is minted per host at
// the host's effective level with hostSkillId stamped (the meta/combo
// idiom — a converted Whistle scopes to THIS gem's companions), and the
// HUD presents the converted FACE (World.slotFaceOf) so the button never
// lies. The slot's META stays the HOST's own (Attack! rides Tame however
// the base press resolves).

export interface ConvertSpec {
  /** Conversion rule id from CONVERT_RULES (open registry). */
  when: string;
  /** The catalog skill a converted press casts. */
  skillId: string;
}

export type ConvertRule = (
  caster: import('./actor').Actor,
  inst: SkillInstance,
  world: import('./world').World,
) => boolean;

/** The open conversion-rule registry — a new condition is a new entry
 *  (registerConvertRule), never an engine edit. Rules are STATELESS reads;
 *  run-state belongs on the world they're handed. */
export const CONVERT_RULES: Record<string, ConvertRule> = {};
export function registerConvertRule(id: string, rule: ConvertRule): void {
  CONVERT_RULES[id] = rule;
}
export function hasConvertRule(id: string): boolean { return !!CONVERT_RULES[id]; }
export function convertRuleHolds(
  when: string, caster: import('./actor').Actor, inst: SkillInstance,
  world: import('./world').World,
): boolean {
  return CONVERT_RULES[when]?.(caster, inst, world) ?? false;
}

/** THE GRIMOIRE form this instance summons instead of reading corpses —
 *  set only when the delivery opts in (grimoire) AND a form is attuned.
 *  One predicate every consumer shares: targeting bypass, the summon
 *  branch, the greying gate, the Build-pane chip. */
export function grimoireForm(inst: SkillInstance): string | undefined {
  const d = inst.def.delivery;
  return d.type === 'summon' && d.grimoire && inst.attunedForm ? inst.attunedForm : undefined;
}

/** The curse→field conversion riding an instance, if any (Miasma). */
export function instanceCurseField(inst: SkillInstance): NonNullable<SupportDef['curseField']> | undefined {
  for (const s of hostSockets(inst)) if (s.def.curseField) return s.def.curseField;
  return undefined;
}

/** The overcharge spec a use obeys: a socketed support's graft wins over
 *  the skill's own (one per use — stages don't stack across gems). */
export function instanceOvercharge(inst: SkillInstance): OverchargeSpec | undefined {
  for (const s of hostSockets(inst)) if (s.def.overcharge) return s.def.overcharge;
  const base = inst.def.overcharge;
  if (!base) return undefined;
  const over = instanceTreeOver(inst)?.overcharge;
  return over ? { ...base, ...over } : base;
}

/** The FIRST socketed graft of a given SupportDef field — the generic
 *  reader behind the one-per-use grafts (sacrifice, dominate, corpseSpawn,
 *  auraDuration, healField, zoneEmit, madden, fissure volatility…). */
export function socketSpec<K extends keyof SupportDef>(
  inst: SkillInstance, key: K,
): NonNullable<SupportDef[K]> | undefined {
  for (const s of hostSockets(inst)) {
    const v = s.def[key];
    if (v !== undefined) return v as NonNullable<SupportDef[K]>;
  }
  return undefined;
}

/** THE EFFECTIVE BASH riding a guard instance: the spec's own, else the
 *  first socketed graft (SupportDef.guardBash — Answering Wall teaches a
 *  mute wall the release-blow). First-wins mirrors socketSpec; the
 *  bashPower/bashFloor/bashInvert stat levers scale EITHER source, which
 *  is what makes the graft gem dual-use by construction: on a bash-less
 *  guard its spec is the whole answer, on an innate one only its stat
 *  mods land — one gem, no duplicate. */
export function instanceGuard(inst: SkillInstance): GuardSpec | undefined {
  const base = inst.def.guard;
  if (!base) return undefined;
  const over = instanceTreeOver(inst)?.guard;
  if (!over) return base;
  return {
    ...base, ...over,
    ...(over.bash ? { bash: { ...base.bash, ...over.bash } as GuardBashSpec } : {}),
    ...(over.parry ? { parry: { ...base.parry, ...over.parry } as NonNullable<GuardSpec['parry']> } : {}),
  };
}

export function instanceComboChain(inst: SkillInstance): SkillDef['comboChain'] | undefined {
  const over = instanceTreeOver(inst)?.comboChain;
  return over === undefined ? inst.def.comboChain : (over ?? undefined);
}

export function instanceShatterStatus(inst: SkillInstance): SkillDef['shatterStatus'] | undefined {
  return instanceTreeOver(inst)?.shatterStatus ?? inst.def.shatterStatus
    ?? (inst.followUpHost ? instanceTreeOver(inst.followUpHost)?.shatterStatus : undefined);
}

export function guardBashSpec(inst: SkillInstance): GuardBashSpec | undefined {
  return instanceGuard(inst)?.bash ?? socketSpec(inst, 'guardBash');
}

/** THE READIED READ — one fold for the release check, the HUD's arm meter
 *  + tic, the AI's hold and the probes: a bash is READY when THE ARM CLOCK
 *  has run (held seconds ≥ CastingState.bashArmAt) AND the shield sits on
 *  the ARMED side of the arming line (bashAt / bashLow — the inverted
 *  contract included). Structural input so the co-op client's cast stub
 *  qualifies: drawn == tested on both sides of the wire. `clock` is the
 *  arm clock's fraction (1 when the clock is 0 or absent); `line` is the
 *  bar test alone (false while no bash rides the stance). */
export function guardBashReady(cs: {
  channelTime?: number; shield?: number; maxShield?: number;
  bashAt?: number; bashLow?: boolean; bashArmAt?: number;
}): { clock: number; armed: boolean; line: boolean; ready: boolean } {
  const armAt = cs.bashArmAt ?? 0;
  const held = cs.channelTime ?? 0;
  const clock = armAt > 0 ? Math.min(1, held / armAt) : 1;
  const armed = held + 1e-6 >= armAt;
  const frac = Math.max(0, cs.shield ?? 0) / (cs.maxShield || 1);
  const line = cs.bashAt !== undefined
    && (cs.bashLow ? frac <= cs.bashAt : frac >= cs.bashAt);
  return { clock, armed, line, ready: armed && line };
}

const EMPTY_CHARGE_GAIN: ChargeGainSpec[] = [];
const EMPTY_CONDUITS: ConduitSpec[] = [];

/** Every charge tap riding an instance: the skill's own + socket grafts. */
export function instanceChargeGain(inst: SkillInstance): ChargeGainSpec[] {
  const m = getInstStructure(inst);
  if (m.defChargeGain === inst.def.chargeGain && m.defChargeGainLen === (inst.def.chargeGain?.length ?? 0)) {
    return m.chargeGain;
  }
  const computed = computeInstanceChargeGain(inst, m.serving);
  m.chargeGain = computed;
  m.defChargeGain = inst.def.chargeGain;
  m.defChargeGainLen = inst.def.chargeGain?.length ?? 0;
  return computed;
}

function computeInstanceChargeGain(inst: SkillInstance, socks: readonly SupportInstance[]): ChargeGainSpec[] {
  const own = inst.def.chargeGain;
  const nodes = inst.treeNodes;
  if (!own?.length && !nodes?.length && socks.length === 0) return EMPTY_CHARGE_GAIN;
  let out: ChargeGainSpec[] | undefined;
  if (own?.length) out = [...own];
  if (nodes?.length) {
    for (let i = 0; i < nodes.length; i++) {
      const cg = treeNodeOf(inst.def, nodes[i])?.chargeGain;
      if (cg?.length) (out ??= []).push(...cg);
    }
  }
  for (let i = 0; i < socks.length; i++) {
    const cg = socks[i].def.chargeGain;
    if (cg?.length) (out ??= []).push(...cg);
  }
  return out ?? EMPTY_CHARGE_GAIN;
}

/** Every resource pump riding an instance: the skill's own conduits plus
 *  each socketed graft (see ConduitSpec). ALL of them run while the host is
 *  engaged — pumps compose rather than compete, so there is deliberately
 *  no first-wins here. */
export function instanceConduits(inst: SkillInstance): ConduitSpec[] {
  const own = inst.def.conduits;
  const socks = hostSockets(inst);
  const nodes = inst.treeNodes;
  if (!own?.length && socks.length === 0 && !nodes?.length) return EMPTY_CONDUITS;
  let out: ConduitSpec[] | undefined;
  if (own?.length) out = [...own];
  for (let i = 0; i < socks.length; i++) {
    const c = socks[i].def.conduit;
    if (c) (out ??= []).push(c);
  }
  if (nodes?.length) {
    for (let i = 0; i < nodes.length; i++) {
      const cs = treeNodeOf(inst.def, nodes[i])?.conduits;
      if (cs?.length) (out ??= []).push(...cs);
    }
  }
  return out ?? EMPTY_CONDUITS;
}

/** The summed TAME-CLAIM adjustments riding an instance (tameMod grafts):
 *  additive across sockets, so two gentling gems genuinely stack. */
export function instanceTameMod(inst: SkillInstance): Required<TameModSpec> {
  let sureBelowAdd = 0, wildChanceAdd = 0, slotsAdd = 0, allowRares = false;
  for (const s of hostSockets(inst)) {
    const tm = s.def.tameMod;
    if (!tm) continue;
    sureBelowAdd += tm.sureBelowAdd ?? 0;
    wildChanceAdd += tm.wildChanceAdd ?? 0;
    slotsAdd += tm.slotsAdd ?? 0;
    allowRares = allowRares || !!tm.allowRares;
  }
  slotsAdd += companionBondOf(inst).slotsAdd ?? 0;
  return { sureBelowAdd, wildChanceAdd, slotsAdd, allowRares };
}

/** The brood clause riding an instance (first socket graft wins). */
export function instanceBrood(inst: SkillInstance): BroodSpec | undefined {
  for (const s of hostSockets(inst)) if (s.def.brood) return s.def.brood;
  return undefined;
}

/** Every THRONG SOURCE row grafted onto an instance by its sockets, in
 *  slot order (engine/throng.ts — the graftable-sources law). ALL grafts
 *  collect (two gems, two rows); the consumers' own one-clock laws
 *  (first motes row wins, first trickle row wins) arbitrate duplicates. */
export function instanceThrongSources(inst: SkillInstance): ThrongSourceRow[] {
  const out: ThrongSourceRow[] = [];
  for (const s of hostSockets(inst)) {
    if (s.def.throngSource) out.push(s.def.throngSource);
  }
  return out;
}

/** A status-tick SPAWN clause (Broodclutch): while a status carrying it
 *  ticks, every point of damage dealt has `perDamage` chance to hatch
 *  `monsterId` serving the applier, living `duration` seconds, at most
 *  `max` alive per applier. Chance-per-damage means the clause scales
 *  with investment in the ailment itself — potency IS fecundity. */
export interface BroodSpec {
  monsterId: string;
  perDamage: number;
  duration: number;
  max: number;
  /** Optional bad-luck-protected procs-per-minute target on active DoT ticks. */
  ppm?: number;
  /** Optional bonus hatch chance when an afflicted DoT expires on a living foe. */
  expiryChance?: number;
}

/** The targeting a use resolves with: a socketed support's graft wins over
 *  the skill's innate spec (Closing Instinct on a plain dash). */
export function instanceTargeting(inst: SkillInstance): TargetingSpec | undefined {
  for (const s of hostSockets(inst)) if (s.def.targeting) return s.def.targeting;
  return inst.def.targeting;
}

export function corpseTargetCount(target: TargetingSpec | undefined, bonus: number): number {
  return target?.plural ? 1 + Math.max(0, Math.round(bonus)) : 1;
}

/** Fit-gated socket overrides, then innate appearance, then the caller's family default. */
export function instanceConstructLook(inst: SkillInstance, role: keyof ConstructLookOverrides, fallback: string): string {
  for (const s of hostSockets(inst)) if (s.def.constructLooks?.[role]) return s.def.constructLooks[role]!;
  return inst.def.constructLooks?.[role] ?? fallback;
}

/** The turret conversion riding an instance, if any (Risen Offering). */
export function instanceTurret(inst: SkillInstance): { castSkillId: string; life?: number; look?: string } | undefined {
  for (const s of hostSockets(inst)) if (s.def.turret) return s.def.turret;
  return undefined;
}

/** Distinct strike-timing mechanics compose. Within one kind the first
 *  socket still wins, then the skill supplies any missing innate kind.
 *  Keep the source with the resolved spec for casts, cues and inspection. */
export function instanceStrikeTimings(inst: SkillInstance): ResolvedStrikeTiming[] {
  const timings = new Map<StrikeTimingSpec['kind'], ResolvedStrikeTiming>();
  for (const s of hostSockets(inst)) {
    const spec = s.def.strikeTiming;
    if (spec && !timings.has(spec.kind)) timings.set(spec.kind,
      { ...spec, source: { kind: 'support', id: s.def.id } });
  }
  const mode = inst.def.castMode;
  const innate = mode === 'perfect' || mode === 'timed'
    ? inst.def.timing ?? { kind: mode } : undefined;
  if (innate && !timings.has(innate.kind)) timings.set(innate.kind,
    { ...innate, source: { kind: 'skill', id: inst.def.id } });
  return [...timings.values()];
}

/** The self-stack pile a use feeds: a socketed graft (Building Rhythm)
 *  WINS over the skill's own — one pile per use. */
export function instanceSelfStack(inst: SkillInstance): SelfStackSpec | undefined {
  for (const s of hostSockets(inst)) if (s.def.selfStack) return s.def.selfStack;
  return inst.def.selfStack;
}

/**
 * SIZE ENVELOPE: a lingering zone's radius WALKS from `from` × its birth
 * radius to `to` × it over the zone's WHOLE linger, shaped by a named unit
 * curve (src/engine/curves.ts) — duration-normalized breathing. `to: 0`
 * contracts into obscurity exactly as the linger dies (the closing pool);
 * `from` < `to` blooms from a seed. Because the walk rides the linger
 * clock, DURATION stays the leverable composable: effectDuration
 * investment, speed-fed lingers (durationBySpeed) and pulse-imposed
 * surfaces all reshape the pace without touching the spec.
 *
 * While present it is THE radius authority — innate grow/retract stand
 * down (one authority per disc) — and everything reading the LIVE radius
 * (ticks, pulses, endBursts, default pull reach, rendering) breathes with
 * it. An explicit pullRadius stays as authored. Rides the primary
 * placement, line/wall segments, cascade ripples, projectile-trail drops
 * and endZone blooms alike.
 */
export interface SizeEnvelopeSpec {
  /** Radius multiplier at birth (default 1). */
  from?: number;
  /** Radius multiplier as the linger expires (default 0 — contract away). */
  to?: number;
  /** Unit curve shaping the walk (CURVES registry; default 'linear').
   *  For a contraction: quadIn holds then collapses, quadOut slumps fast
   *  then lingers small, 'breath' swells out and returns home. */
  curve?: CurveKind;
}

/** Resolve a SizeEnvelopeSpec's defaults into the runtime form zones carry
 *  (undefined in, undefined out) — the ONE defaults path every zone-push
 *  site shares. */
export function resolveSizeOver(spec?: SizeEnvelopeSpec):
  { from: number; to: number; curve: CurveKind } | undefined {
  return spec
    ? { from: spec.from ?? 1, to: spec.to ?? 0, curve: spec.curve ?? 'linear' }
    : undefined;
}

/** SPEED-FED LINGER: a projectile-dropped zone's duration scales with the
 *  flight's LIVE speed at the drop — linger × clamp((speed/ref)^exp, min,
 *  max). exp defaults 1 (fast flight = long life); NEGATIVE exp inverts
 *  (the dawdle lingers — slow lobs sow long-lived pools). min defaults
 *  0.25, max 4. With a size envelope riding the drop, contraction PACE
 *  follows automatically — duration is the composable being fed. */
export interface DurationBySpeedSpec {
  /** Reference speed (units/s) at which the linger is exactly ×1. */
  ref: number;
  /** Exponent on speed/ref (default 1; negative inverts). */
  exp?: number;
  /** Clamp floor on the multiplier (default 0.25). */
  min?: number;
  /** Clamp ceiling on the multiplier (default 4). */
  max?: number;
}

/** The zone a projectile path/terminus drops (ProjTrailSpec.zone, endZone):
 *  radius/duration plus the optional breathing envelope and speed-fed
 *  linger — one shape shared by every drop site. */
export interface DropZoneSpec {
  radius: number;
  duration: number;
  tickInterval?: number;
  damageScale?: number;
  /** The drop BREATHES (see SizeEnvelopeSpec) — contracting venom pools,
   *  blooming embers. */
  sizeOver?: SizeEnvelopeSpec;
  /** The drop's linger rides the flight's live speed (see
   *  DurationBySpeedSpec). */
  durationBySpeed?: DurationBySpeedSpec;
}

/**
 * A PROJECTILE TRAIL: every `every` units of travel the projectile drops
 * destruction at its position — an immediate BLAST (a fraction of the
 * skill's damage in a radius) and/or a lingering ground ZONE ticking the
 * same. The Bone-Spear-unique fantasy: a guided missile with a trail leaves
 * an arc of ruin wherever the cursor drags it.
 */
export interface ProjTrailSpec {
  /** Units of travel between drops. */
  every: number;
  /** Immediate blast at each drop point. */
  blast?: { radius: number; damageScale?: number };
  /** Lingering ground zone at each drop point (envelope + speed-fed
   *  linger ride along — see DropZoneSpec). */
  zone?: DropZoneSpec;
}

/** The trail a projectile lays: a socketed support's graft wins over the
 *  skill's own (one trail per projectile — they don't stack). */
export function instanceTrail(inst: SkillInstance): ProjTrailSpec | undefined {
  for (const s of hostSockets(inst)) if (s.def.trail) return s.def.trail;
  const d = instanceDelivery(inst);
  return d.type === 'projectile' ? d.trail : undefined;
}

/** The size envelope a ground placement breathes: a socketed support's
 *  graft wins over the delivery's own (the trail rule — you socketed it
 *  to change the behavior). */
export function instanceSizeOver(inst: SkillInstance): SizeEnvelopeSpec | undefined {
  for (const s of hostSockets(inst)) if (s.def.zoneSizeOver) return s.def.zoneSizeOver;
  return inst.def.delivery.type === 'ground' ? inst.def.delivery.sizeOver : undefined;
}

/** PER-CAST VARIANCE — the organic-instability axis: parts of the skill's
 *  own footprint re-roll on every cast. Every field is a uniform
 *  MULTIPLIER range; the same skill blooms small and huge from press to
 *  press (channel pulses re-roll per beat — each detonation its own die). */
export interface VarianceSpec {
  /** Area multiplier range per cast, folded into the cast's aoeScale —
   *  impact, linger, envelope anchors and cascades all breathe together
   *  ([0.6, 1.5] wanders between a pop and a bloom, same average). */
  aoe?: [number, number];
}

/** The variance a cast re-rolls under: a socketed support's graft wins
 *  over the skill's own (the trail rule). */
export function instanceVariance(inst: SkillInstance): VarianceSpec | undefined {
  for (const s of hostSockets(inst)) if (s.def.variance) return s.def.variance;
  return inst.def.variance;
}

/** How deep completion-casts may nest: an authored A→B→A sequel cycle
 *  bottoms out here, whatever the defs say. */
export const SEQUEL_CFG = { maxDepth: 3 } as const;

/** A SEQUEL — the completion-cast: when the host flight COMPLETES, the
 *  named catalog skill casts AT THE COMPLETION POINT (not the caster),
 *  aimed onward along the flight, at the host's effective level — two
 *  skills in one, in sequence, each still fully itself (the payload's own
 *  def keeps its supports, procs, contagion, everything). */
export interface SequelSpec {
  /** The catalog skill cast at the death point. Centered deliveries (nova,
   *  instant) bloom exactly there; payloads with a castRange (grounds)
   *  still clamp against the CASTER — give payload defs generous reach. */
  skillId: string;
  /** Which ending counts: 'hit' = the flight died ON A BODY (a guarded
   *  stop counts — it struck someone); 'expire' = spent range, walls,
   *  arrivals — every bodiless end. Default 'any': both. The lever the
   *  variants hang from. */
  on?: 'hit' | 'expire' | 'any';
  /** Roll per completion (default 1). */
  chance?: number;
  /** Damage multiplier on the payload (default 1; the host flight's own
   *  mult stacks in). */
  damageScale?: number;
}

/** The sequel riding an instance: a socketed support's graft wins over
 *  the delivery's own (the trail rule). */
export function instanceSequel(inst: SkillInstance): SequelSpec | undefined {
  for (const s of hostSockets(inst)) if (s.def.sequel) return s.def.sequel;
  const d = instanceDelivery(inst);
  return d.type === 'projectile' ? d.sequel : undefined;
}

/** All sequels riding an instance (socketed sequel supports stack additively
 *  with each other and with an innate projectile sequel). */
export function instanceSequels(inst: SkillInstance): SequelSpec[] {
  const out: SequelSpec[] = [];
  const d = instanceDelivery(inst);
  if (d.type === 'projectile' && d.sequel) {
    out.push(d.sequel);
  }
  for (const s of hostSockets(inst)) if (s.def.sequel) out.push(s.def.sequel);
  return out;
}

/** CONTAGION pacing defaults — the modular thresholds every spec omits to. */
export const CONTAGION_CFG = {
  /** Hard generation lid, whatever a def asks for. */
  maxGenerations: 3,
  /** Chance multiplier per generation — the exponentially-reducing rate. */
  decay: 0.5,
  /** Seconds between infection and release — the honest, readable ripple. */
  delay: 0.3,
  /** Per-ACTOR release throttle (seconds), whatever the lineage count. */
  actorIcd: 0.6,
} as const;

/** CONTAGION — struck victims may become the next CAST SITE: after a
 *  telegraphed beat the skill (or a named payload) RELEASES from the
 *  victim, attributed to the original caster, and those hits may infect
 *  onward — chance × decay^generation, a hard generation lid, a per-actor
 *  throttle, and a lineage seen-set so the wave always travels OUTWARD.
 *  The exponential decay is the safety AND the fantasy. */
export interface ContagionSpec {
  /** What the victim releases (default: THE HOST SKILL ITSELF — the nova
   *  that begets novas). */
  skillId?: string;
  /** Infection chance per struck victim at generation 0. */
  chance: number;
  /** Chance multiplier per generation (default CONTAGION_CFG.decay). */
  decay?: number;
  /** Generation lid (default — and capped by — CONTAGION_CFG.maxGenerations). */
  maxGenerations?: number;
  /** Seconds from infection to release (default CONTAGION_CFG.delay). */
  delay?: number;
  /** Damage multiplier on releases (default 1). */
  damageScale?: number;
}

/** The contagion riding an instance: a socketed support's graft wins over
 *  the skill's own (the trail rule); tree `over.contagion` replaces or suppresses (`null`). */
export function instanceContagion(inst: SkillInstance): ContagionSpec | undefined {
  for (const s of hostSockets(inst)) if (s.def.contagion) return s.def.contagion;
  const over = instanceTreeOver(inst)?.contagion;
  if (over === null) return undefined;
  return over ?? inst.def.contagion;
}

/** The static discharge riding an instance: tree `over.discharge` folds onto or suppresses (`null`) the skill's own. */
export function instanceDischarge(inst: SkillInstance): DischargeSpec | undefined {
  const over = instanceTreeOver(inst)?.discharge;
  if (over === null) return undefined;
  return over ? (inst.def.discharge ? { ...inst.def.discharge, ...over } : (over as DischargeSpec)) : inst.def.discharge;
}

/**
 * A ground CASCADE: the placement repeats at DISPLACED points — rippling
 * out from the impact like a skipped stone. Directions: 'axis' alternates
 * beyond/short of the aim along the cast line (PoE Spell Cascade), 'forward'
 * marches away from the caster (Sunder's shockwave), 'backward' walks home,
 * 'random' scatters around the mark (the Wild-Strike chaos variant). Each
 * step scales radius by scaleStep and damage by dmgStep (the built-in
 * balance valve: the epicenter is the real hit, the ripples echo weaker),
 * and `interval` staggers the placements' DELAYS — ripples that land in
 * sequence, riding the zones' ordinary telegraph machinery.
 */
export interface GroundCascadeSpec {
  count: number;
  dir?: 'axis' | 'forward' | 'backward' | 'random';
  /** Units between placements (default radius × 1.4; × the cascadeStep stat). */
  step?: number;
  /** Radius multiplier per step (0.85 = shrinking ripples, 1.2 = growing). */
  scaleStep?: number;
  /** Damage multiplier per step (default 0.75). */
  dmgStep?: number;
  /** Seconds between placements' detonations (0 = simultaneous). */
  interval?: number;
  /** Each later gap × this — THE BOUNCING-BALL KNOB (geometric, like the
   *  ball's coefficient of restitution): <1 patters the skips together as
   *  the stone settles (gap k = interval × step^(k-1)), >1 stretches them
   *  apart. Default 1 (even beats). A socketed cadence graft overrides. */
  intervalStep?: number;
}

/** THE CASCADE PLAN (the kindred rule, 2026-07-21 — the native lane wins
 *  the slot; the gem deepens it): the innate spec IS the native march —
 *  a socketed cascade gem never replaces it. A gem whose direction
 *  matches the native walk is KINDRED and ELONGATES it (its count
 *  appends continuation beats on the native walk's own knobs — Seismic
 *  March makes Sunder march six shocks, not a different three); a gem
 *  whose direction differs opens the RE-CAST lane (its displaced points
 *  each play the host's full native cast — Sunder, still cast as
 *  Sunder, from a scattered cascade of locations). Re-casts carry
 *  native mechanics but never other grafts: graft → native → terminal,
 *  recursion impossible by construction. On an innate-less host the
 *  first gem stands the native lane up (the grant precedent), and the
 *  aoeCascade stat elongates whichever native stands. `defaultDir` is
 *  the consumer's context default ('axis' for placements, 'forward'
 *  for instantaneous strikes) — dir comparison resolves through it. */
export interface CascadePlan {
  native?: GroundCascadeSpec;
  recasts: GroundCascadeSpec[];
}
export function instanceCascadePlan(
  inst: SkillInstance, defaultDir: NonNullable<GroundCascadeSpec['dir']>,
): CascadePlan {
  const innate = inst.def.delivery.type === 'ground' ? inst.def.delivery.cascade : undefined;
  const plan: CascadePlan = { native: innate ? { ...innate } : undefined, recasts: [] };
  for (const s of hostSockets(inst)) {
    const g = s.def.cascade;
    if (!g) continue;
    if (!plan.native) { plan.native = { ...g }; continue; }
    if ((g.dir ?? defaultDir) === (plan.native.dir ?? defaultDir)) {
      plan.native.count += g.count;   // kindred: the walk elongates
    } else {
      plan.recasts.push(g);           // re-cast: new points, native cast
    }
  }
  return plan;
}

/**
 * A ground PULSE: the placement lies DORMANT after its impact and DETONATES
 * AGAIN — the earthquake's aftershock as a first-class axis. The first pulse
 * lands `delay` seconds after the impact, later ones every `interval`
 * (default: the same beat). Each pulse re-runs the placement's full hit
 * (damage, statuses, knockback) at `dmgMult` × the placement's roll across
 * the zone's live radius × `radiusMult`, and rides the ordinary explosion
 * arteries — the Aftershocks gem's aoeScatter scatters every pulse, procs
 * see the zone's normal depth. The pulseCount stat ADDS pulses to either
 * (innate spec or graft — the aoeCascade rule). A pulse whose skill brings
 * no linger IMPOSES one just long enough to quake (the fissure-texture
 * "a texture needs a surface" rule) — and an imposed surface carries NO
 * ordinary ticks: the pulse is the zone's whole life. The pulse clock is
 * FIXED (unscaled by effectDuration): an armed charge, not a duration.
 */
export interface GroundPulseSpec {
  /** Seconds after the impact until the first pulse. */
  delay: number;
  /** Total pulses (default 1; the pulseCount stat adds more). */
  count?: number;
  /** Seconds between later pulses (default `delay`). */
  interval?: number;
  /** Each later gap × this — the bouncing ball, for pulses (geometric):
   *  <1 = the beats quicken as the ground settles (Crumble's collapse),
   *  >1 = the tolls space OUT (Rising Knell's verdicts). Default 1.
   *  A socketed cadence graft (Accelerando/Ritardando) overrides. */
  intervalStep?: number;
  /** Damage multiplier per pulse, × the placement's roll (default 1). */
  dmgMult?: number;
  /** dmgMult × this per beat — the softening bounce (<1) or the swelling
   *  peal (>1). Default 1. */
  dmgStep?: number;
  /** Pulse blast reach, × the zone's live radius (default 1) — the armed
   *  warning ring renders at the TRUE reach, honest-telegraph rule. */
  radiusMult?: number;
  /** radiusMult × this per beat — the shrinking bounce. Default 1. */
  radiusStep?: number;
}

/** THE PULSE PLAN (the kindred rule, 2026-07-21): pulses have no
 *  direction, so every graft is kindred by construction — the innate
 *  spec (or the first gem on an innate-less host) is the NATIVE rhythm
 *  and later gems APPEND their beats in their own authored character
 *  (delay, dmgMult, radiusMult), after the native sequence finishes.
 *  Buried Charge on Earthquake no longer replaces the 2.4× quake with
 *  a plain one — the quake tolls, then the buried charge answers. The
 *  pulseCount stat deepens the native rhythm. */
export interface PulsePlan {
  native?: GroundPulseSpec;
  appended: GroundPulseSpec[];
}
export function instancePulsePlan(inst: SkillInstance): PulsePlan {
  const delivery = instanceDelivery(inst);
  const innate = delivery.type === 'ground' ? delivery.pulse : undefined;
  const plan: PulsePlan = { native: innate ? { ...innate } : undefined, appended: [] };
  for (const s of hostSockets(inst)) {
    const g = s.def.pulse;
    if (!g) continue;
    if (!plan.native) plan.native = { ...g };
    else plan.appended.push(g);
  }
  return plan;
}

/**
 * A FOLLOW-UP CAST: the swing's follow-through — `delay` seconds after a
 * completed REAL use of the host (base presses only: repeats, echoes and
 * emitter payloads never follow up), the payload skill fires FREE (unpaid,
 * no cooldown) at the same aim, minted at the host's effective level (the
 * meta-instance rule). `chance` rolls per use (default always). Follow-ups
 * never chain follow-ups of their own — one follow-through per swing.
 * Carried by a SKILL (Harvest Stroke's trailing sweep) or a SUPPORT
 * (Reaper's Encore on any melee skill); the two MERGE — every spec riding
 * the instance schedules its own payload (the tether rule, not graft-wins).
 */
export interface FollowUpSpec {
  /** Catalog id of the payload skill. */
  skillId: string;
  /** Roll per completed use (default 1 — every use follows through). */
  chance?: number;
  /** Seconds after the host resolves (default 0.35 — a follow-through beat). */
  delay?: number;
  /** Flask-tree payload damage scales with the charges actually paid. */
  perCharge?: boolean;
  /** Multiply payload damage by this use's resolved power (chargeUp, gauge overflow, brim release). */
  scaleWithUse?: boolean;
}

/** Every follow-up riding an instance: the skill's own plus socketed gems'. */
export function instanceFollowUps(inst: SkillInstance): FollowUpSpec[] {
  const out: FollowUpSpec[] = [];
  for (const id of inst.treeNodes ?? []) out.push(...(treeNodeOf(inst.def, id)?.followUps ?? []));
  if (inst.def.followUps) out.push(...inst.def.followUps);
  const overFu = instanceTreeOver(inst)?.followUp;
  const ownFu = overFu === undefined ? inst.def.followUp : overFu;
  if (ownFu) out.push(ownFu);
  for (const s of hostSockets(inst)) if (s.def.followUp) out.push(s.def.followUp);
  return out;
}

/** Every tether an instance carries: the skill's own plus socketed gems'. */
export function instanceTethers(inst: SkillInstance): TetherSpec[] {
  const out: TetherSpec[] = [];
  if (inst.def.tether) out.push(inst.def.tether);
  for (const s of hostSockets(inst)) if (s.def.tether) out.push(s.def.tether);
  return out;
}

/**
 * A DAMAGE POOL (PoE2 Plague-Bearer style): the caster BANKS a fraction of
 * the damage they deal — per hit type (fromDamage) and/or per DoT payload
 * applied (fromDot: banked at application as dps × duration, so a 1:1
 * ignite ratio and a stingier raw-fire ratio are both one data knob) — then
 * a pool skill RELEASES the bank: 'vent' toggles a leaking aura that drains
 * the pool as AoE damage per second around the caster (scaled by the
 * caster's damage stat), 'burst' spends everything at once in a blast.
 * Pools are keyed by `id`: skills naming the SAME id share one bank (one
 * eats the other's fuel); distinct ids keep private banks. The cap rides
 * the poolCap stat — investable like everything else.
 */
export interface DamagePoolSpec {
  /** Shared world/HUD vent material; unknown/omitted uses mist. false omits
   * supplementary cues while retaining the functional fuel strip. */
  ventCue?: string | false;
  /** The bank's key — SHARED ids share fuel, distinct ids don't. */
  id: string;
  /** Banked fraction per point of HIT damage dealt, by type. */
  fromDamage?: Partial<Record<DamageType, number>>;
  /** Banked fraction of each DoT PAYLOAD applied (dps × duration), by
   *  status id — ignite 1:1 while raw fire feeds at a trickle. */
  fromDot?: Record<string, number>;
  /** Max banked (× the caster's poolCap stat). */
  cap: number;
  /** The damage type the release deals (conversion applies downstream). */
  damageType: DamageType;
  release:
    | { mode: 'vent'; dps: number; radius: number }
    | { mode: 'burst'; radius: number; ratio?: number };
  /** Minimum banked before the skill is usable (default 1). */
  min?: number;
}

/**
 * A STATIC DISCHARGE: while the actor holds ≥1 of `charge` (banked by this
 * skill's gainCharge, or anything else naming the same charge), every
 * `interval` seconds one charge is spent and a bolt LEAPS to the nearest
 * enemy within `range`, dealing `damageScale` of this skill's roll. The
 * charge is HELD when nothing is in reach — the storm waits for prey.
 */
export interface DischargeSpec {
  charge: string;
  interval: number;
  range: number;
  damageScale?: number;
  /** The beat QUICKENS with the bank: seconds shaved off the interval per
   *  charge HELD (floored at 0.15s) — Tempest Gathering's mounting storm.
   *  A fuller battery doesn't just last longer; it fires faster. */
  intervalPerCharge?: number;
  /** Terrain occlusion: 'blocked' (default — the bolt leaps only to prey
   *  with a clear firing line) or 'free'. `phasing` stat frees from data. */
  occlusion?: 'blocked' | 'free';
}

/**
 * A PASSIVE CHARGE TAP baked into an equipped skill: while the skill sits
 * on the bar, world events bank charges for its owner — the soul-collector
 * shape ("a passive baked into the skill"). The skill then spends the bank
 * however it likes (chargeCost, discharge, drainCharge). Caps are
 * investable through the chargeCap stat (queried with THIS skill's tags).
 */
export interface ChargeGainSpec {
  charge: string;
  amount: number;
  max: number;
  /** The tap:
   *   'hit'        every landed hit the owner deals
   *   'kill'       every kill credited to the owner's landed hits
   *   'takeHit'    every landed hit the owner suffers
   *   'block'      every hit the owner BLOCKS (guard stance or passive)
   *   'enemyDeath' anything hostile dying within `radius` of the owner
   *                (souls rise to the reliquary — no kill credit needed)
   *   'allyDeath'  one of the owner's own minions dies
   *   'second'     once per second, unconditionally
   *   'move'       per `perDistance` units of deliberate walking (the
   *                movement-as-accumulation tap — Galvanic Reserve)
   *   'orbPickup'  a resource orb scooped by the owner (kind-filtered via
   *                `orbKind` — the flask FOUNT tap)
   *   'channelSecond' once per `everySeconds` WHILE the owner holds any
   *                channel or guard ("gain Frenzy every 3s of channeling")
   *   'channelFinish' a channel of the owner's reaches TRUE COMPLETION —
   *                the capped hold hits its ceiling or the brim fills
   *                (once per unbroken channel; interrupts deny it)
   *   'use'        every completed REAL use of THIS skill (echo/repeat
   *                executions never tap — the meta-banking discipline) */
  on: 'hit' | 'kill' | 'takeHit' | 'block' | 'enemyDeath' | 'allyDeath' | 'second'
    | 'move' | 'orbPickup' | 'channelSecond' | 'channelFinish' | 'use';
  /** enemyDeath: harvest radius around the owner (default 360). */
  radius?: number;
  /** move: units walked per bank (default 60). */
  perDistance?: number;
  /** second / channelSecond: seconds per bank (default 1). */
  everySeconds?: number;
  /** orbPickup: only orbs of this ORB_DEFS kind feed the tap (omit = any). */
  orbKind?: string;
  /** hit / takeHit / kill: only an ELITE counterpart feeds the tap —
   *  rare-or-better rarity or a def-level boss (Soul Harvest's boss lane:
   *  the reliquary drinks the worthy while they still stand). */
  eliteVictim?: boolean;
  /** Optional per-skill internal cooldown (seconds) before this tap can fire again. */
  icd?: number;
  /** Chance per trigger (default 1). */
  chance?: number;
  /** Only taps while THIS skill is toggled active (its aura is on / its
   *  summon contract stands) — Berserk's rage only flows while berserk. */
  whileToggled?: boolean;
}

/** Named values of the aoeShape stat (0 is the circle default).
 *  crescent: an annular SECTOR aimed along the zone's facing — outer radius
 *  = radius, inner = radius × 0.55, width = the zone's arcRad (default 110°).
 *  sector: the same wedge WITHOUT the hollow heart — a full pie slice from
 *  the caster's feet out (Scythe Arc's no-deadzone harvest; the crescent
 *  keeps its deadzone ON PURPOSE — both belong in the vocabulary).
 *  band: a STRIP ACROSS the facing (THE CROSSING STRIP, 2026-09-11 — the
 *  boxer's cross that sweeps across the face instead of into it): a
 *  rectangle centred on the zone's pos, turned to its facing — `radius`
 *  is its half-WIDTH across the facing, its thickness along the facing
 *  is radius × AOE_BAND_DEPTH each way. inAoe tests it, traceAoePath
 *  draws it, bandSwingGeo seats a melee swing's strip so `range` stays
 *  the far edge and `arcDeg` the width (the arc's chord, straightened).
 *  The registry keeps proving it's a REGISTRY, not an enum. */
export const AOE_SHAPE = { circle: 0, square: 1, triangle: 2, crescent: 3, sector: 4, band: 5 } as const;
/** THE BAND's proportions: half-thickness along the facing as a fraction
 *  of its half-width — fixed like the crescent's inner rim, so `radius`
 *  stays the one meaningful knob everywhere a band is tested or drawn
 *  (inAoe, traceAoePath, the crossjab voice all read THIS). */
export const AOE_BAND_DEPTH = 0.4;
/** A melee swing's BAND figure from the swing's own reach + arc (pure —
 *  the world's strike and the renderer's cast-telegraph both read it, so
 *  drawn == tested by construction): the strip is as wide as the arc's
 *  chord at reach (halfWidth = reach·sin(arc/2), arcs past 180° saturate
 *  at the full reach), its FAR edge sits exactly at reach (nothing beyond
 *  the swing's range is touched), its centre `standoff` ahead of the
 *  caster — a strip across the front, never a wedge into it. */
export interface BandSwingGeo { halfWidth: number; halfDepth: number; standoff: number }
export function bandSwingGeo(reach: number, arcRad: number): BandSwingGeo {
  const halfWidth = Math.max(1, reach * Math.sin(Math.min(Math.PI, Math.max(0, arcRad)) / 2));
  const halfDepth = halfWidth * AOE_BAND_DEPTH;
  return { halfWidth, halfDepth, standoff: reach - halfDepth };
}
/** Named values of the projReturn stat. */
export const PROJ_RETURN = { none: 0, origin: 1, caster: 2 } as const;

/** Reusable translucent orb appearance; collision remains the delivery radius. */
export interface OrbPaint { fill: number; rim: number; spark?: boolean; }

export interface ProjectileDelivery {
  /** Visual override for a spent flight or terminal wall contact. */
  ending?: import('../data/projectileEndings').ProjectileEnding;
  orbPaint?: OrbPaint;
  type: 'projectile';
  speed: number;          // units / second
  radius: number;         // collision radius
  range: number;          // max travel distance
  /** Terrain occlusion attitude: 'blocked' (the default via LOS_CFG.delivery
   *  — rocks, walls and masonry stop the flight) or 'free' (the shot PHASES
   *  through terrain like mist). The `phasing` stat frees any use from data
   *  — a support gem (Wraith Passage) conjures passage the way Ricochet
   *  conjures bounces. */
  occlusion?: 'blocked' | 'free';
  pierce?: number;        // number of extra targets it can pass through
  count?: CountSpec;      // base projectile count (player adds projectileCount stat)
  spreadDeg?: number;     // total fan angle when firing multiple
  shape?: ProjectileShape;
  /** How the flight COLLIDES with bodies (engine/projForms.ts):
   *  'visual' (the default) — the hit test IS the drawn form, from the same
   *  PROJ_FORM_GEO factors the renderer strokes: a wave hits along its
   *  rolling flame line, a bar along its wall, an arc along its crescent.
   *  'circle' — the classic disc of `radius`, for a skill whose art is
   *  deliberately looser than its body. */
  hitForm?: 'visual' | 'circle';
  trajectory?: TrajectorySpec;
  /**
   * FIRING STYLE — how the volley leaves the origin (stat-convertible:
   * fireSalvo / fireVolley convert any projectile skill):
   *  - 'fan' (default): all at once, spread across the cone (spreadDeg ×
   *    the spreadAngle stat — chokeable, splayable).
   *  - 'salvo' (Barrage): ONE shot per beat AFTER the cast resolves, each
   *    re-aimed at the caster's live aim — the repeating crossbow. The cast
   *    bar is the windup (no shot on press; a canceled bar fires nothing),
   *    and salvoInterval ÷ attack speed sets the beat.
   *  - 'volley' (the firing squad): all at once, spawned side-by-side on a
   *    line PERPENDICULAR to the aim (alternating left/right, volleySpacing
   *    units apart × the volleySpacing stat), all flying PARALLEL.
   */
  fire?: 'fan' | 'salvo' | 'volley';
  /** Seconds between salvo shots (default 0.09; ÷ attack/cast speed). */
  salvoInterval?: number;
  /** Volley rank spacing in units (default 34; × the volleySpacing stat). */
  volleySpacing?: number;
  /** RING NOVA: the volley leaves in a full 360° circle of EVENLY-spaced rays
   *  around the origin (spreadDeg and the aim direction are ignored). By
   *  default the whole ring ROTATES by a random phase within one slice per
   *  cast — the D2 Poison Nova feel: a distant, stationary target sits
   *  between rays on one cast and square on one the next, while point-blank
   *  nothing escapes. `phaseJitter: false` pins the rays for a fixed ring. */
  ring?: { phaseJitter?: boolean };
  /** DURATION-DRIVEN flight: the projectile lives this many seconds
   *  (× effectDuration) and RANGE FALLS OUT of speed × time — the honest
   *  frame for accel/decel flights (Momentum shots outrun their brothers;
   *  a stalling lob dies where it slows). Overrides `range`. */
  duration?: number;
  /** 'cursor': the volley MATERIALIZES at the aim point (clamped to
   *  originRange) and flies onward along the cast bearing — Cold Spot.
   *  The castAtCursor stat converts any projectile the same way. */
  origin?: 'caster' | 'cursor';
  /** Max distance a cursor origin may be placed from the caster (default 420). */
  originRange?: number;
  /** The projectile leaves DESTRUCTION along its path (see ProjTrailSpec —
   *  supports graft the same via SupportDef.trail). */
  trail?: ProjTrailSpec;
  /** Splits into two on impact this many times; children inherit the
   *  trajectory (spiraling forks spiral from the impact point). */
  forks?: number;
  /** Instead of expiring, flies back — to the cast point or to the caster's
   *  current position — re-hitting targets on the way home. */
  returns?: 'origin' | 'caster';
  /** If set, the projectile never dies on impact; the same target can be
   *  struck again after this many seconds (orbiting hammers etc.). */
  rehit?: number;
  /** The projectile periodically casts another projectile skill from its
   *  position (Frozen Orb shedding frostbolts). `inherit` = fraction of the
   *  parent's RESOLVED flight axes the emissions carry (adds to the
   *  projInherit stat, clamped to 1). */
  emit?: { skillId: string; interval: number; pattern?: 'rotating' | 'random' | 'forward'; inherit?: number };
  /** On its first impact, the projectile SHATTERS: `count` projectiles of
   *  `skillId` continue in a forward fan past the victim (Ice Spear).
   *  `inherit` = fraction of the parent's resolved flight axes the shards
   *  carry (adds to the projInherit stat, clamped to 1). */
  shatter?: { skillId: string; count: number; spreadDeg: number; inherit?: number };
  /** The projectile EXPLODES where it dies — on impact AND at the end of
   *  its range (Fireball, Volcano globs). Others in the radius take
   *  `damageScale` of the skill's roll (default 0.6). */
  explode?: { radius: number; damageScale?: number; impactFx?: string };
  /** The projectile PLANTS where its flight ends (#17): a small standing
   *  object on the spot — an anchor the rest of the kit interacts with
   *  (Tripwire Web strings fences between planted spears). With `embed`
   *  set, the plant is an EMBEDMENT: run-over triggers, emissions, sibling
   *  beams (Impale Lance's spears, Arclight Rain's lodged arrows). */
  plantOnLand?: { duration: number; life?: number; embed?: EmbedSpec; look?: string };
  /** Ball Lightning: while in flight, periodically ZAP everything within
   *  `radius` for `damageScale` of the skill's roll. */
  zap?: { interval: number; radius: number; damageScale?: number; visual?: import('../data/lightningVisuals').OrbDischarge };
  /** PROJECTILE-BORNE FIELD (Soulflay): the flight WEARS an area effect —
   *  enemies inside `radius` of the projectile take `dps` typed damage per
   *  second while it passes (a moving DoT field, not discrete zaps). The
   *  dps scales with the caster's damage stat and CONVERTS at launch, the
   *  tether discipline; radius scales with area. Distinct from `zap`
   *  (periodic hits) and `trail` (dropped zones): this field RIDES. */
  aura?: { radius: number; dps: number; damageType?: DamageType };
  /** END ZONE (Blightspear): a lingering cloud blooms where the flight
   *  DIES — impact or spent range alike (the always-bursting lob; explode
   *  is its hit-damage sibling). damageScale defaults 0.5. `seek` makes
   *  the bloom HUNT (Creeping Frost's slinking winter — see
   *  GroundDelivery.seek for the semantics). Carries the drop-zone
   *  composables: sizeOver breathes the bloom, durationBySpeed feeds its
   *  linger from the flight's dying speed (see DropZoneSpec). */
  endZone?: DropZoneSpec & { seek?: { speed: number; range?: number } };
  /** The flight's COMPLETION is itself a CAST (see SequelSpec): the named
   *  skill fires at the death point — impact, spent range, or both, per
   *  the spec's `on` lever. Supports graft the same via SupportDef.sequel
   *  (a socketed graft wins). */
  sequel?: SequelSpec;
  /** The RETURN is CATCHABLE (Gyreblade): a homeward projectile arriving
   *  at its caster banks charges instead of just dying — fuel for a
   *  follow-up that hurls the caught blades back out. */
  catch?: { charge: string; amount: number; max: number };
  /** CATCH SPOT (Whirlaxe — the Draven discipline): the first flesh the
   *  shot finds REDIRECTS it to a marked circle near the caster, where it
   *  PLANTS as a catchable axe (a run-over embed): stand in the circle,
   *  collect the charge. Position play as a resource loop. */
  catchSpot?: {
    charge: string; amount: number; max: number;
    /** Seconds the planted axe waits to be caught (default 5). */
    duration?: number;
    /** How far from the caster the circle lands (default 70–115). */
    nearRadius?: number;
    /** Portrait of the planted catch (default 'construct_axe_catch' —
     *  the marked circle with steel lying in it). */
    look?: string;
  };
  /** SPREAD BY AIM (Splayshot): the fan's cone interpolates with cursor
   *  DISTANCE — `near` degrees point-blank, `far` degrees at `range` —
   *  so the shape of the volley is aimed, not just its bearing. */
  spreadByAim?: { near: number; far: number; range: number };
  /** CAROMS (the anchor ping-pong): each press PLANTS an anchor at the
   *  cursor (up to `anchors`, within `window` seconds of the last); the
   *  final press RELEASES the volley, which cycles anchor-to-anchor for
   *  the projectile's duration, re-hitting on the beat.
   *  With `hang` set the anchors are PASSIVE ETHEREAL ARROWS instead:
   *  presses hang visible arrows that wait (no press window — `hang.duration`
   *  seconds, default 24); a FULL set ARMS, and the volley COLLAPSES out of
   *  the arrows when an enemy strays within `triggerRadius` of any of them —
   *  or when the key is pressed again (the manual loose). */
  caroms?: {
    anchors: number; window: number;
    hang?: { triggerRadius?: number; duration?: number; look?: string };
  };
  /** FISSURE TRAIL (Earthrender): the projectile IS the tear-head of a
   *  travelling CRACK — every `radius × 1.1` units of flight it rips a
   *  fissure-segment zone open at its position, so the crack follows the
   *  ACTUAL path (zigzag cracks, bouncing cracks, homing cracks — the
   *  trajectory levers bend the wound). `close` schedules the zip-shut
   *  pass back down the recorded chain when the flight dies. Supports
   *  graft the same via SupportDef.fissureTrail. */
  fissureTrail?: FissureTrailSpec;
}

/** The travelling crack a projectile tears (see ProjectileDelivery.fissureTrail). */
export interface FissureTrailSpec {
  /** Segment zone radius (× area modifiers; also sets the step spacing). */
  radius: number;
  /** Segment linger seconds (× effectDuration). */
  linger: number;
  /** Seconds between segment ticks (default 0.4). */
  tickInterval?: number;
  /** Segment damage as a fraction of the skill's roll (default 0.7). */
  damageScale?: number;
  /** The crack SNAPS SHUT: a second pass zipping from the death point back
   *  home, `delay` seconds after the flight ends, at `damageScale` of the roll. */
  close?: { delay: number; damageScale: number };
}

// ---------------------------------------------------------------------------
// THE TRIGGER DISCIPLINE — the "Cast on X" meta-gems (SupportDef.trigger).
//
// A trigger-socketed skill is NO LONGER CASTABLE: its key only ARMS and
// DISARMS it (disarmed = never fires, never drains), and the skill instead
// casts itself when the owner's play raises its event — a critical strike,
// damage taken, the beats of a held channel, an overcharge stage banked.
//
// GOLDEN RULES (engine-enforced in world.rollTriggers — the anti-exploit
// constitution, sibling to the proc rules in data/procs.ts):
//  1. ONE cast per event, chosen ROUND-ROBIN down the hotbar: the cursor
//     advances to the fired slot, so several trigger gems TAKE TURNS in
//     slot order — never a simultaneous volley.
//  2. CAST-TIME GATE: only skills at or under maxUseTime BASE use time may
//     be trigger-cast instantly. A triggerPermit gem beside the trigger
//     lifts the gate by casting the heavy skill as a REAL BAR in
//     succession — rooted like any bar (castMove/castMobility still walk).
//  3. UNTRIGGERABLE KINDS: channels, guards, auras, movement deliveries,
//     strobe stances, pool releases, invocations and combo chains can
//     never be triggered — enforced at socket time (excludeTags) AND
//     re-checked at fire time (granted tags can't smuggle one in).
//  4. CHAIN DEPTH: a fired cast stamps state.trigDepth = event depth + 1;
//     events it raises carry that stamp and die past maxChainDepth.
//     Channel → CwC skill → its crits → CoC meteor is the allowed comedy
//     (depth 2); the meteor's own crits trigger nothing further.
//  5. Honest economics: triggered casts pay costs (× costMult), respect
//     and set their cooldowns, and every gem wears an ICD no amount of
//     stacked chance can beat. Trigger chance caps at 95% per event.
// Native/tree TriggerSpec rows share this pipeline. Explicit `guaranteed`
// responses skip randomness, and `maxUseTime` can pin their instant limit;
// neither bypasses eligibility, payment, cooldowns or chain restrictions.
// ---------------------------------------------------------------------------

export type TriggerKind =
  /** A direct melee attack lands; proc/trigger descendants cannot raise it. */
  | 'meleeHit'
  | 'crit' | 'damageTaken' | 'channelBeat' | 'overchargeStage'
  /** A channel of the owner's reaches TRUE COMPLETION — the hold hits its
   *  maxHold cap or its brim fills (once per unbroken channel). The
   *  Culmination moment: interrupts deny it. */
  | 'channelFinish'
  /** A status the owner APPLIES banks power (see TriggerSpec.status/.power)
   *  — "every third burn you set casts this" (the ailment-power gems). */
  | 'statusApply'
  /** The owner BLOCKS a hit — guard stance, passive block, or parry. */
  | 'block'
  /** A kill credited to the owner's landed hits. */
  | 'kill'
  /** A hit of the owner's whose damage dice landed in the top of their
   *  range (see TriggerSpec.rollTop) — the cast-on-jackpot event. Hits
   *  that rolled no live range never raise it: no dice, no jackpot. */
  | 'highRoll'
  /** The owner's HELD GUARD STANCE keeps its own slow metronome — the
   *  shield-hand sibling of channelBeat, raised every TRIGGER_CFG
   *  .guardInterval held seconds. Each gem's LARGE default ICD paces the
   *  actual casts: spellwork from behind a raised shield is deliberately
   *  an unhurried art (this is the automated lane — Guarded Casting is
   *  the deliberate one). */
  | 'guardBeat'
  /** The owner LANDS a strike-timing window — a Perfect!/Flawless! press
   *  (castMode 'perfect'/'timed' or a strikeTiming graft). The reward for
   *  reading the bar, raised from castPress the instant the window is
   *  made: "cast on flawless" is skill expression as a trigger event. */
  | 'flawless';

export const TRIGGER_CFG = {
  /** Max BASE use time (def.useTime) a skill may have and still be
   *  trigger-cast instantly — heavier bars need a triggerPermit gem. */
  maxUseTime: 0.5,
  /** How deep trigger chains may nest (rule 4). */
  maxChainDepth: 2,
  /** Cost multiplier on triggered casts (1 = full honest price). */
  costMult: 1,
  /** Per-kind fallback internal cooldowns, seconds (a spec's icd wins). */
  icd: {
    meleeHit: 0.05,
    crit: 0.15, damageTaken: 0.25, channelBeat: 0.35, overchargeStage: 0,
    channelFinish: 0,
    statusApply: 0.2, block: 0.5, kill: 0.4, highRoll: 0.25,
    // The guard chant's LARGE gap — the whole trade of casting hands-free
    // from behind a raised shield (a spec's icd can retune per gem).
    guardBeat: 6,
    // Flawless presses are already paced by the cast bars that host them.
    flawless: 0.5,
  } as Record<TriggerKind, number>,
  /** highRoll: default top-of-the-dice fraction a hit must land in to
   *  raise the event (a spec's rollTop wins; the owner's highRollWindow
   *  stat widens either) — the jackpot line. */
  rollTop: 0.12,
  /** damageTaken: fraction of MAX LIFE that must accumulate per firing
   *  (a spec's lifeFrac wins; the triggerThreshold stat scales either). */
  lifeFrac: 0.3,
  /** channelBeat: the global metronome — seconds of held channel between
   *  event beats (each gem's own ICD paces it further). */
  channelInterval: 0.4,
  /** guardBeat: the stance's metronome — seconds of held guard between
   *  event beats. Coarser than a channel's: the beat only OFFERS a cast;
   *  each gem's own (large) ICD decides how often one is taken. */
  guardInterval: 1,
  /** Trigger chance is capped here per event, however stacked. */
  chanceCap: 0.95,
} as const;

export interface TriggerSpec {
  on: TriggerKind;
  /** Deterministic event response; bypasses chance rolls, never eligibility. */
  guaranteed?: true;
  /** Maximum base use time eligible for instant release. Defaults to the shared limit. */
  maxUseTime?: number;
  /** Requires an explicit first press to arm. Transient state resets on load. */
  startsOff?: true;
  /** Chance per event — the BASE of the triggerChance stat query
   *  (tag-filtered, so gems/passives can scale it). Default 1. */
  chance?: number;
  /** Internal cooldown, seconds (default TRIGGER_CFG.icd[on]). */
  icd?: number;
  /** damageTaken only: max-life fraction to accumulate before a firing —
   *  the BASE of the triggerThreshold stat query (default cfg.lifeFrac). */
  lifeFrac?: number;
  /** statusApply only: which status(es) bank POWER (omit = any the owner
   *  applies) — the "cast on ignite / on poison" filter. */
  status?: string | string[];
  /** statusApply only: applications banked per firing — the POWER
   *  mechanism (BASE of the triggerPower stat query; default 1). The bank
   *  fills as the owner lays the status and RESETS when the gem fires. */
  power?: number;
  /** highRoll only: the hit's damage dice must land within this top
   *  fraction of their range (default TRIGGER_CFG.rollTop; the owner's
   *  highRollWindow stat widens it additively). */
  rollTop?: number;
}

/** Trigger precedence: first socket/graft, exclusive tree trunk, native def. */
export function instanceTrigger(inst: SkillInstance): TriggerSpec | undefined {
  for (const s of hostSockets(inst)) if (s.def.trigger) return s.def.trigger;
  for (const id of inst.treeNodes ?? []) {
    const node = treeNodeOf(inst.def, id);
    if (node?.trigger) return node.trigger;
  }
  return inst.def.trigger;
}

/** Shared armed-state read for the event gate, press and bar face. */
export function instanceTriggerArmed(inst: SkillInstance): boolean {
  const trigger = instanceTrigger(inst);
  return !!trigger && !(inst.state?.triggerOff ?? trigger.startsOff ?? false);
}
export function instanceTriggerLimit(inst: SkillInstance): number {
  return instanceTrigger(inst)?.maxUseTime ?? TRIGGER_CFG.maxUseTime;
}

/**
 * A FUSE — the delayed-effect lever (Doom, the powder keg): the cast
 * happens NOW (projectiles fly, zones stand, costs are paid), but the
 * RESOLUTION arrives `delay` seconds late. Per landed hit, the wound
 * banks instead of biting — damage, statuses, on-hit procs, everything —
 * and detonates on schedule at the caster's LIVE stats (a fizzle if
 * either party is gone). The caster-side worn payload (buffs) defers on
 * the same clock — the blessing that arrives when the fuse burns down.
 * Deliveries with their own clocks (zones' telegraphs and lingers,
 * summon lifespans) keep them: the fuse defers RESOLUTIONS, not stagework.
 *
 * The delay is FIXED — unscaled by effectDuration (the pulse-clock rule:
 * a fuse is a promise the whole room can read) — but rides the fuseDelay
 * stat (Slow Match stretches it) and the banked resolution rides
 * fusePower. Carried by a SKILL (Doomsayer's Word) or grafted by a
 * SUPPORT (Time Fuse turns any skill into arrears); a socketed graft
 * WINS over the skill's own (the trail rule).
 */
export interface FuseSpec {
  /** Seconds between the landing and the resolution. */
  delay: number;
  /** Floating tell stamped on the bank (default '…'). */
  tell?: string;
}

/** The fuse riding an instance: a socketed graft wins over the skill's
 *  own (one clock per use — they don't stack). */
export function instanceFuse(inst: SkillInstance): FuseSpec | undefined {
  for (const s of hostSockets(inst)) if (s.def.fuse) return s.def.fuse;
  const over = instanceTreeOver(inst)?.fuse;
  if (over) return inst.def.fuse ? { ...inst.def.fuse, ...over } : over;
  return inst.def.fuse;
}

/** True when a permit gem rides the instance (lifts the cast-time gate —
 *  the heavy spell answers as a REAL rooted bar in succession). */
export function instanceTriggerPermit(inst: SkillInstance): boolean {
  return hostSockets(inst).some(s => !!s.def.triggerPermit);
}

/** A PATH WARP for ground-laid fissures (SupportDef.fissurePath): the
 *  crack keeps its length, speed and textures but abandons the straight
 *  line. 'orbit' tears a RING around the CASTER at the aim distance —
 *  the ground-crack answer to Tethered Orbit (fissureCount fans become
 *  CONCENTRIC rings). 'spiral' unwinds out of the impact point over
 *  `turns` revolutions (fans rotate extra arms — the crack galaxy).
 *  'serpent' weaves ±waveDeg around the bearing — the drunk tear. */
export interface FissurePathSpec {
  kind: 'orbit' | 'spiral' | 'serpent';
  /** spiral: total revolutions across the crack's length (default 1.6). */
  turns?: number;
  /** serpent: weave amplitude in degrees off the bearing (default 38). */
  waveDeg?: number;
}

/** The melee-lash fissure a support projects off a strike (see
 *  SupportDef.meleeFissure). Deliberately shaped like the GroundDelivery
 *  fissure fields — the graft is compiled into a synthetic ground
 *  delivery and laid through the ordinary layFissure machinery. */
export interface MeleeFissureSpec {
  /** Roll per PRIMARY use of the host skill (repeats/echoes never roll). */
  chance: number;
  /** Crack length, units. */
  length: number;
  /** Tear speed, units/s. */
  speed: number;
  /** Segment half-width (the capsule radius). */
  radius: number;
  /** Segment linger seconds (× effectDuration). */
  linger: number;
  tickInterval?: number;
  /** The lash's segments hit at this fraction of the host's roll. */
  damageScale: number;
  /** Optional snap-shut pass (same shape as GroundDelivery.fissure.close). */
  close?: { delay: number; damageScale: number };
}

/** The fissure trail a projectile tears: a socketed support's graft wins
 *  over the skill's own (one crack per flight — they don't stack). */
export function instanceFissureTrail(inst: SkillInstance): FissureTrailSpec | undefined {
  for (const s of hostSockets(inst)) if (s.def.fissureTrail) return s.def.fissureTrail;
  const d = instanceDelivery(inst);
  return d.type === 'projectile' ? d.fissureTrail : undefined;
}

export interface MeleeDelivery {
  type: 'melee';
  range: number;          // reach from the attacker's edge
  arcDeg: number;         // swing arc centered on facing
  /** THE SWING'S NATIVE FIGURE — the BASE of the aoeShape stat query
   *  (the ground delivery's innate-value-as-query-base pattern; a socketed
   *  sigil's override still wins, as it re-geometries any area). Unset =
   *  'circle' = the classic sector. 'band' = THE CROSSING STRIP: a strip
   *  across the front seated by bandSwingGeo — range is still the far
   *  edge, arcDeg still the width, every reach/arc lever still folds. */
  shape?: keyof typeof AOE_SHAPE;
  /** THE EFFECT VOICE (render/vis/effectVoice.ts) the swing's flash
   *  speaks in — 'crossjab' is the knuckle streak across a band. Render-
   *  only; unset keeps the classic arc/sigil flash (absent == identical). */
  fx?: string;
}

export interface NovaDelivery {
  type: 'nova';           // circular burst centered on the caster
  /** Optional burstVoice override; absent uses the authored skillVisuals profile. */
  fx?: string;
  radius: number;         // (or on the resolved target, if the skill targets)
  /** 'all' also strikes allies AND the caster (Bloodlet);
   *  'allies' affects ONLY your side (blessing skills like Furor). */
  affects?: 'enemies' | 'all' | 'allies';
  /** Spare the CASTER from its own burst (the Hordefather's horn: the
   *  argument's author is not its audience — without this an enraged
   *  Father at his floor dies to his own verb, and the reckoning fades
   *  through the dead-commander lane instead of felling the field).
   *  Default absent = the documented 'all'/'allies' self-inclusion. */
  spareCaster?: boolean;
  /** Only the OUTER BAND hits: targets between radius×edgeOnly and radius
   *  (Shock Nova's expanding ring). */
  edgeOnly?: number;
  /** Only the NEAREST N victims are struck (Galvanic Reserve's five bolts
   *  — a burst that picks its targets instead of washing the room). */
  maxTargets?: number;
  /** Only victims carrying ONE OF these statuses are touched (Soul Glut
   *  devours the CURSED and spares the merely unlucky). */
  requiresStatus?: string[];
  /** LANCE VISUALS (Lancing Flurry): each victim is struck down a drawn
   *  LINE from the origin — the burst reads as simultaneous razor lances,
   *  not a wash. Pure presentation; the hits are the nova's. */
  lanceFx?: true;
  /** Terrain occlusion: 'blocked' (default — the burst washes around
   *  corners but never THROUGH walls: victims without a firing line from
   *  the origin are spared) or 'free'. `phasing` stat frees from data. */
  occlusion?: 'blocked' | 'free';
}

/** A direct strike on the skill's resolved target (see SkillDef.targeting). */
export interface TargetDelivery {
  type: 'target';
  /** Optional splash radius around the target, hitting other enemies. */
  splash?: number;
  /** Terrain occlusion: 'blocked' (default — HOSTILE targeting refuses
   *  victims without a firing line; ally mends stay free) or 'free'.
   *  `phasing` stat frees from data. */
  occlusion?: 'blocked' | 'free';
}

export interface ConeDelivery {
  type: 'cone';           // breath / wave in facing direction
  range: number;
  arcDeg: number;
  /** Only the FAR EDGE of the cone hits (Surgical Strike). */
  edgeOnly?: number;
  /** LASER presentation: the strike draws as a crystal-beam LINE down the
   *  cone's axis instead of a wedge flash — razor cones ARE hitscan
   *  mechanically; this makes them read that way (Umbral Lance,
   *  Sunpiercer). Pure visuals; the hit test is unchanged. */
  beamFx?: true;
  /** Trace a finite ray. A thread arcs through the cursor and exits on its local tangent. */
  rayPath?: 'straight' | 'thread';
  /** Terrain occlusion: 'blocked' (default — a wall EATS the ray/breath:
   *  victims without a firing line are spared and the beamFx line clips at
   *  the stone) or 'free' (burns through). `phasing` stat frees from data. */
  occlusion?: 'blocked' | 'free';
}

/** IMPACT DRESS (the transient battlefield — engine/bombard.ts CFG): a
 *  detonation leaves a runtime doodad at its crater that DRIES away
 *  (Doodad.evap — the transience doctrine's generic dissolve; never
 *  persisted, never in layouts). Shellfire pocks the ground for the length
 *  of the fight, then the field breathes back. Any zone-pushing delivery
 *  may wear one; a per-zone cap keeps the ground from accreting. */
export interface ImpactDressSpec {
  /** Doodad kind planted at the blast point (needs a DOODAD_VISUALS row). */
  kind: string;
  /** Dwell [min,max] seconds before the pock starts contracting
   *  (default BOMBARD_CFG.dressDwell). */
  evapAfter?: [number, number];
  /** Chance per detonation to leave the pock (default 1). */
  chance?: number;
}

export interface GroundDelivery {
  type: 'ground';         // targeted at cursor (AI: at target)
  /** Optional impact voice, including repeats. Defaults to the source field's composition. */
  fx?: string;
  radius: number;
  castRange: number;      // max placement distance
  /** Terrain occlusion: 'blocked' (default — the placement point CLIPS to
   *  the near side of the first wall along the cast line, and the zone's
   *  ticks spare victims walled off from it) or 'free' (called from the
   *  sky: place and burn anywhere — celestial rains opt in here).
   *  `phasing` stat frees from data. */
  occlusion?: 'blocked' | 'free';
  delay?: number;         // telegraph time before impact
  /** The blast leaves a drying pock (see ImpactDressSpec). */
  impactDress?: ImpactDressSpec;
  lingerDuration?: number;// if set, leaves a zone dealing damage each tick
  tickInterval?: number;  // seconds between linger ticks (default 0.5)
  /** LINGERING FUME (Toxic Cloud): an occupant must stand inside this many
   *  CONTINUOUS seconds before the zone's ticks bite them — stepping out
   *  clears the lungs, re-entry restarts the clock. Gates the TICK hits
   *  only (damage and their on-hit statuses); impacts, pulses, emitters
   *  and domains keep their own clocks — a blast is a blast, only breath
   *  takes time. Pair with noImpact for a pure fume. THE framework line
   *  between a lingering effect and an instant-damage area: fumes need
   *  breathing, explosions don't. */
  exposure?: number;
  /** FUME DOMAIN: the zone's DOMAIN obeys the exposure clock too —
   *  occupants (allies and enemies alike) wear the domain's mods only
   *  once they have breathed `exposure` seconds inside; stepping out
   *  strips them instantly and clears the clock. The soak-in dominion:
   *  Soporific Veil's stupor, the Thurible's blessing — influence that
   *  takes hold rather than switches on. Requires `exposure`. */
  exposureDomain?: true;
  /** While lingering, drag victims toward the zone center at this speed
   *  (units/s) — Cold Vortex. */
  pull?: number;
  /** How far the SUCTION reaches, in units (default: the damage radius ×
   *  1.35). An Event Horizon's grip extends well past the disc that kills. */
  pullRadius?: number;
  /** A persistent hollow center, independent of the inward-fill mechanic. */
  innerFraction?: number;
  /** Pillar of Flame: the zone starts as an OUTER BAND (this fraction of
   *  the radius is hollow) and fills inward over `fillTime` seconds —
   *  a cage of flame that cooks its way to the center. */
  fillFrom?: number;
  fillTime?: number;
  /** Flame Wall: instead of one disc, lay `segments` small zones in a
   *  LINE across the facing — or, with an aoeShape sigil socketed, around
   *  a SQUARE or TRIANGLE outline. */
  line?: { segments: number; spacing: number };
  /** The lingering zone CREEPS forward along the cast facing (units/s). */
  drift?: number;
  /** SEEKING GROUND (Creeping Frost): the lingering zone SLINKS toward
   *  the nearest living enemy at `speed` units/s (hunting within `range`,
   *  default 420; with nothing to stalk it stands). Breakable furniture
   *  is never prey. Composes with grow/retract; where both exist, seek
   *  steers and drift's straight-line creep gives way. */
  seek?: { speed: number; range?: number };
  /** The lingering zone REVOLVES: its facing spins at this rate (rad/s) —
   *  meaningful for FACED shapes (crescents, triangles): Cinderwhirl's
   *  rotating flame. BASE of the aoeSpin stat query, so a support can
   *  spin any faced zone from nothing or crank an innate one. */
  rotate?: number;
  /** The lingering zone GROWS as it lives (radius units/s) — pair with
   *  drift for a traveling, swelling upchurn (Upheaval). */
  grow?: number;
  /** The lingering zone BREATHES on its linger clock: radius walks
   *  from×birth → to×birth over the WHOLE linger on a named curve —
   *  contraction into obscurity (`to: 0`), bloom from a seed, or the
   *  out-and-back 'breath'. Duration-normalized, so duration mods reshape
   *  the pace, never the journey. THE radius authority when present
   *  (grow/retract stand down). See SizeEnvelopeSpec; supports graft the
   *  same via SupportDef.zoneSizeOver (a socketed graft wins). */
  sizeOver?: SizeEnvelopeSpec;
  /** Skip the placement IMPACT entirely — the zone begins already LIVE,
   *  and only its linger (ticks, sweep crossings) ever deals damage:
   *  Scythe Arc hurts where the blade PASSES, never where it appears.
   *  The impact stays available to every skill that wants an opening hit. */
  noImpact?: true;
  /** SWEEP semantics: the zone is a moving HIT SURFACE — each victim is
   *  struck ONCE per zone life, never per tick (zones are FIELDS, damage
   *  per time inside; a sweep is damage per CROSSING). Pair with drift and
   *  tickInterval 0 for per-frame surface tests (Reap). */
  hitOnce?: boolean;
  /** With hitOnce: LEAVING the surface RE-ARMS the victim — damage per
   *  crossing, EVERY crossing (Glacial Rampart's wall: each walk-through
   *  hurts). Opt-in so shipped sweeps (Reap, Reaver's Sweep) keep their
   *  once-per-life arithmetic. */
  rearmOnExit?: boolean;
  /** BASE of the aoeShape stat query (sigil overrides still win) — the
   *  innate-value-as-query-base pattern. Default 'circle'. */
  shape?: keyof typeof AOE_SHAPE;
  /** Crescent width in degrees (default 110) — × arcMult and × √aoeScale,
   *  the same arc scaling melee cones use. */
  arcDeg?: number;
  /** The placement CASCADES: extra copies ripple out from the impact point
   *  (see GroundCascadeSpec — supports graft the same via SupportDef.cascade,
   *  and the aoeCascade stat adds placements to either). */
  cascade?: GroundCascadeSpec;
  /** The placement PULSES: dormant ground that DETONATES AGAIN on a beat
   *  (see GroundPulseSpec — supports graft the same via SupportDef.pulse,
   *  and the pulseCount stat adds beats to either). Cascade ripples carry
   *  the pulse too: each displaced placement quakes on its own clock. */
  pulse?: GroundPulseSpec;
  /** The lingering zone is an EMITTER: every `interval` seconds it casts
   *  `count` copies of a payload skill — each at a random point inside the
   *  zone ('point': Volcanic Fissure's magma bursts) or at a random enemy
   *  standing in it ('enemy': Thunderstorm's bolts, Entangle's lashes —
   *  the beat is skipped when nothing stands inside). Payloads execute
   *  with the placer's full build; give them castRange 9999 so a
   *  far-travelled zone doesn't clamp its bursts back toward the caster.
   *  PROJECTILE payloads want `origin: 'cursor'` + originRange 9999 on
   *  their delivery so they MATERIALIZE at the emit point instead of
   *  streaming from the far-away caster (Netherfissure's spirits rise
   *  from the crack itself). `bearing` sets the flight direction of such
   *  payloads: 'random' scatters each one, 'out' fires it outward through
   *  the emit point (default: the caster's current facing). `reach` widens
   *  the 'enemy' pick past the zone's own edge by that many units — the
   *  Grasping Chasm's tendrils LASH at what strays near the crack, not
   *  only what stands on it. `intervalStep` puts the cadence on the
   *  bouncing-ball curve: each later beat × step (Volcano erupts furious
   *  and SETTLES at 1.16; <1 quickens — the storm finding its rhythm). */
  emit?: { skillId: string; interval: number; count?: number; at?: 'point' | 'enemy'; bearing?: 'random' | 'out'; reach?: number; intervalStep?: number };
  /** The lingering zone is a DOMAIN: occupants wear these modifiers while
   *  they stand inside (ground-anchored auras — Rune of Power's circle,
   *  Toxic Domain's oppression). Applied per-actor as a sheet source,
   *  stripped on exit, death, or the zone's end. `minionMods` dress the
   *  caster's minions on top of any allyMods (Oblation of Flesh's ring).
   *  `law` optionally rewrites local Crucible physics inside the boundary. */
  domain?: { allyMods?: Modifier[]; enemyMods?: Modifier[]; minionMods?: Modifier[]; stackGroup?: string; law?: DomainLawSpec };
  /** On impact, leave real TERRAIN behind for a while (Icy Comet's ice
   *  patch — it is actual ice: slippery, with all terrain rules). */
  leaveTerrain?: { kind: 'ice' | 'mud' | 'bog' | 'swamp' | 'water'; radius: number; duration: number };
  /** FISSURE: the placement is a CRACK that tears open along the facing —
   *  a chain of zones laid head-to-tail on a travel clock (each inherits
   *  radius/linger/emit-free ticks). `branches` fork child cracks off the
   *  main line at ±branchDeg (half length, barren); `close` schedules a
   *  SECOND pass zipping back down the whole length (damageScale of the
   *  roll) — it hurts opening AND closing. The fissureCount stat fans
   *  extra whole cracks; fissureBranches adds forks. */
  fissure?: {
    /** Total crack length, units. */
    length: number;
    /** Tear speed, units/s (sets each segment's telegraph delay). */
    speed: number;
    /** Segment spacing (default radius × 1.1). */
    step?: number;
    /** Child cracks forked off the main line (base of fissureBranches). */
    branches?: number;
    /** Fork angle off the main bearing, degrees (default 42). */
    branchDeg?: number;
    /** The crack SNAPS SHUT: a second pass after `delay` seconds, zipping
     *  home, at `damageScale` of the roll. */
    close?: { delay: number; damageScale: number };
  };
  /** MARKER (Thundermark): placements are a LINKED SET — when any marker's
   *  telegraph fires, every OTHER live marker of this skill fires in a
   *  quick ripple. `cap` bounds the live set (+ the stormCount stat);
   *  oldest markers fade first. */
  marker?: { cap: number };
  /** Max ONE live placement: casting again extinguishes the previous
   *  (Netherfissure's single wound in the world). */
  exclusive?: true;
  /** The lingering zone FOLLOWS the caster — a worn field, not a placed
   *  one (Devouring Swarm's cloud, Blizzard Coil's mantle, Squall Rune). */
  follow?: true;
  /** EXPANDING-RETRACTING (Squall Rune): after `at` lingered seconds the
   *  zone RETRACTS at `speed` units/s (pairs with grow for the out-then-
   *  in breath; floors small, never vanishes early). `fizzle` instead ENDS
   *  the zone at the apex — the endBurst fires at full spread and the ring
   *  is gone (the expansion-only Squall; Halo's whole life). */
  retract?: { at: number; speed?: number; fizzle?: true };
  /** The zone DETONATES as its linger expires: one final burst at
   *  `damageScale` of the roll across radius × radiusScale (default 1). */
  endBurst?: { damageScale: number; radiusScale?: number };
  /** PENDULUM: the zone's facing SWINGS ±arc/2 degrees around its cast
   *  bearing, one full out-and-back per `period` seconds — the metronome
   *  blade (also graftable onto any lingering ground skill via
   *  SupportDef.pendulum). */
  pendulum?: { arcDeg: number; period: number };
  /** ONE SWEEP (Reaver's Sweep): the facing crosses ±arcDeg/2 around the
   *  cast bearing EXACTLY ONCE over the zone's whole linger — a single
   *  side-to-side harvest, no return stroke. Faced shapes feel it.
   *  `converge` (Closing Shears): TWO mirrored half-sweeps instead — each
   *  hand covers arcDeg/2 from its wing and they CLOSE onto the cast
   *  bearing together; each hand is its own once-per-life hit surface, so
   *  whatever stands on the meeting line takes both. The clap. */
  sweep?: { arcDeg: number; converge?: true };
  /** STROBE STANCE (Restless Earth): the press TOGGLES a worn rhythm
   *  instead of placing — every `interval` seconds the placement re-casts
   *  ITSELF (through the live instance: sockets, path warps, textures and
   *  fissureCount fans all ride each beat) at `bearing` around the caster
   *  ('random' scatters the beats, 'facing' follows the eyes), reserving
   *  `reservePct` of max mana while it burns (default 0.2). Released by a
   *  re-press (seat presses only — AI re-presses simply fail) or the
   *  caster's death; the stance survives zone travel. */
  strobe?: { interval: number; bearing?: 'random' | 'facing'; reservePct?: number };
}

export interface SelfDelivery {
  type: 'self';           // applies effects to the caster only
}

/** A summoned body worn as a directional, regenerating defensive layer.
 * Its own kit becomes the strike skill plus taught crew arts. It protects its
 * owner through the ordinary shell absorption path, without replacing other shells. */
export interface SummonShellSpec {
  side?: 'front' | 'rear' | 'all';
  shellVisual?: string;
  lifeFraction: number;
  /** Capacity scales by minionSize raised to this power; angular coverage stays fixed. */
  sizeScaling?: number;
  arcDeg: number;
  regenDelay: number;
  regenFraction: number;
  reformFraction: number;
  strikeSkill: string;
  strikeInterval: number;
}

export interface SummonDelivery {
  frame?: Partial<FrameSpec>;
  arts?: SummonArtsSpec;
  cohort?: Partial<CohortSpec>;
  type: 'summon';
  /** Passive replenishment while seated on a living actor's bar. Free births,
   *  no casts/cast events; interval scales with minionRespawnTime. The ordinary
   *  count and cap modifiers apply, but a full pool never evicts a body.
   *  replenish.toggle allows deliberate presses to pause future births; starts on.
   *  Incompatible with corpse targeting, contracts, decay and cast waves. */
  replenish?: { interval: number; toggle?: boolean };
  /** A held, growing flank formation. Pulses add bodies without evicting at cap.
   * Its own channel is the canonical cast-mode conversion for every consumer. */
  channelFormation?: { channel: ChannelSpec; spacing: number; reach: number; emerge?: import('./emerge').EmergeSpec; fireOnArrival?: true; attackSpeedMore?: number };
  /** At a full formation, release empowers each body's primary art. */
  channelFormationRelease?: { power: number; size: number };
  /** Fixed minion type — or use `pool` for weighted random selection. */
  monsterId?: string;
  /** Weighted pool, re-rolled per spawn (and per respawn). */
  pool?: { id: string; weight: number; tags?: SkillTag[] }[];
  /** Selections union across tree nodes; restrict the pool to these kinds. */
  selectPool?: string[];
  /** Secondary dorsal outrider crew monster ids (Caparison pulpits) included in socket crew fit. */
  outriders?: string[];
  /** Additional native kit. Unioned across nodes, installed before support fit. */
  crewSkills?: string[];
  /** Aura skill ids activated freely at birth, on the crew's own instance. */
  crewAuras?: string[];
  /** Body-local investment, additive across nodes (ordinary tagged stats). */
  crewMods?: Modifier[];
  /** Per-form lessons; replacements and additions share the runtime/census resolver. */
  crewRules?: { monsterIds: string[]; skills?: string[]; replace?: { from: string; to: string }[] }[];
  /** Single-hop owner stat grants, evaluated once at birth with the summon context. */
  crewInherit?: { stat: string; fromStat: string; ratio: number; offset?: number; kind: 'flat' | 'more'; tags?: SkillTag[] }[];
  /** Authored death choreography; silent retirement never fires these actions. */
  crewOnDeath?: AIAction[];
  /** Stay this far ahead of the owner, attacking from that post without pursuit. */
  escort?: { distance: number };
  shell?: SummonShellSpec;
  /** The minion type comes from the consumed corpse (Raise Spectre, Revive).
   *  Requires `targeting: { target: 'corpse' }` on the skill. */
  fromCorpse?: boolean;
  /** THE GRIMOIRE (data/bestiary.ts): this corpse skill accepts an ATTUNED
   *  bestiary form (SkillInstance.attunedForm — per instance, so two copies
   *  may hold two forms). With a form attuned the skill stops reading the
   *  ground entirely: no corpse targeting, the studied kind summoned
   *  outright — mastery replacing scavenging. Meaningless without
   *  fromCorpse. */
  grimoire?: boolean;
  count: number;
  maxActive: number;      // oldest minion is replaced beyond this
  /** Round the final stat-adjusted cap upward to this positive whole group size.
   * Omit to retain ordinary nearest-body rounding. Does not alter births per cast. */
  capacityMultiple?: number;
  /** Capacity only: skills sharing a poolGroup count against one body limit. */
  poolGroup?: string;
  /** Activating this summon dismisses other summon types in this group.
   * Independent of capacity; omit to allow mixed types in a shared pool. */
  exclusiveGroup?: string;
  /** An owned body struck by matching melee skills releases this native art,
   * then rebuilds in place. This is a transformation, never an allied hit or death. */
  strikeRelease?: { skill: string; tags: SkillTag[]; reformTime: number };
  /** Minion lifespan in seconds (scaled by effectDuration). Omit = permanent. */
  duration?: number;
  /**
   * Persistent minions reserve max mana while their contract lives, and
   * respawn this many seconds after dying (scaled by minionRespawnTime).
   * Reservation is scaled by the manaCost stat. Combine with `duration`
   * for cyclical minions that expire and re-emerge.
   *
   * `toggle: true` promotes the contract from per-minion-life to
   * SKILL-LEVEL (PoE2 Spirit style): reservation = reserve × effective
   * maxActive SLOTS × manaCost, priced when toggled ON and HELD across
   * every death — the dead golem's mana stays locked while its respawn
   * timer runs. Recasting toggles OFF: dismiss all, free the reservation.
   * `slots` optionally requests a smaller block (plus summonCount), allowing
   * mixed reserved types to share a pool. Omit to request its full capacity.
   */
  persistent?: { reserve: number; respawnTime: number; toggle?: boolean; slots?: number };
  /**
   * EXPONENTIAL UNLIFE (GW1 Death Magic / LE Wraiths): after `delay`
   * seconds the minion's life drains at (spawnMaxLife × frac) × growth^t
   * per second — unmitigable (a survival meter, not damage; the drowning
   * precedent). minionLife investment extends survival LOGARITHMICALLY;
   * nothing reaches permanence. Death is a real kill (Martyrdom fires).
   * Mutually exclusive with `persistent`.
   */
  decay?: { delay?: number; frac: number; growth: number };
  /** Where minions emerge (default: a ring around the caster). 'cursor'
   *  clamps the aim to `range` and scatters ±`scatter` units — demons
   *  boiling out where you point (Bombardment). */
  placeAt?: { at: 'caster' | 'cursor'; range?: number; scatter?: number };
  /** CHANNEL-BUT-CASTED: one cast schedules `count` WAVES of the delivery's
   *  own count every `interval` seconds; trackAim re-reads the caster's
   *  LIVE aim per wave (the Barrage salvo rule). `costFactor` makes each
   *  LATER wave re-pay that fraction of the skill's cost — running dry
   *  fizzles the remainder (#43: the bombardment bills per volley). */
  waves?: { count: number; interval: number; trackAim?: boolean; costFactor?: number };
  /** APEX PRESENCE (the Harvester): while any minion of THIS skill lives,
   *  the owner's OTHER minions wear these modifiers — the tyrant's shadow
   *  over the rest of the court. Stamped/stripped by the world's minion
   *  sweep as sheet source `presence:<skillId>`. */
  presence?: { minionMods: Modifier[] };
  /** The minion DEVOURS its lessers (see DevourSpec — the apex-and-fodder
   *  economy; a support grafts the same onto any summon via
   *  SupportDef.devour). */
  devour?: DevourSpec;
}

/**
 * A DEVOURER: on a beat, the minion EATS the nearest OTHER minion of its
 * owner (never a construct, never a sibling of its own skill) — a REAL
 * death (Martyrdom fires, contracts schedule respawns) that heals the
 * eater and feeds a stacking feast-buff. Carried innately by a summon
 * delivery (the Harvester) or grafted by a support (Ravenous Pact).
 */
export interface DevourSpec {
  /** Consumption material; inherited by grafted devouring as well. */
  feedingCue?: import('../data/feedingCues').FeedingCueSpec | false;
  /** Seconds between meals. */
  interval: number;
  /** Reach of the feeding lunge, units (default 220). */
  radius?: number;
  /** Healing = this fraction of the EATEN minion's max life. */
  heal?: number;
  /** The feast: per-meal buff stack worn by the eater (ordinary buff
   *  machinery — shared refresh clock, capped stacks). */
  mods?: Modifier[];
  maxStacks?: number;
  /** Feast-stack lifetime, seconds (default 15). */
  duration?: number;
}

export interface StormDelivery {
  type: 'storm';          // explosions scattered around the target point
  count: CountSpec;       // strikes per cast (stormCount stat shifts bounds)
  interval: number;       // seconds between strikes; 0 = all at once
  areaRadius: number;     // scatter radius around the cast point
  hitRadius: number;      // radius of each strike
  castRange: number;      // max placement distance
  /** Terrain occlusion: 'blocked' (default — the CAST POINT clips to the
   *  first wall along the cast line; the strikes themselves still fall
   *  from the SKY inside the disc) or 'free' (call the storm anywhere).
   *  `phasing` stat frees from data. */
  occlusion?: 'blocked' | 'free';
  /** SPARKFIELD: strikes plant UNDER enemies inside the scatter disc
   *  (nearest first; leftovers scatter at random ground as usual). */
  atEnemies?: true;
  /** PLACEMENT VARIANCE: under-target strikes land within this many units
   *  of the enemy instead of dead-on — the semi-random sparkfield feel. */
  scatter?: number;
  /** AWAIT RELEASE (the channeled sparkfield): strikes placed by a held
   *  CHANNEL arm silently and detonate only when the channel ENDS — in
   *  placement order (or shuffled: `order` 'random' / the Chaotic
   *  Discharge support flip), one every `interval` seconds. */
  awaitRelease?: { order?: 'placed' | 'random'; interval?: number };
  /** TELEGRAPHED AREA (Levinfall): the whole scatter disc is SHOWN for
   *  this many seconds before the first strike lands — the honest circle.
   *  Distinct from target-seeking storms: the RADIUS is the promise. */
  telegraph?: number;
  /** Optional registered painter for the scatter boundary during that window. */
  telegraphFx?: string;
  /** SKY-BORNE (the bombardment law): the strikes are WEATHER, not a duel —
   *  each lands indiscriminately (hitAll: friend, foe and the caster's own
   *  ranks alike), passes over dormant un-roused neutrals (spareDormant),
   *  and spares anyone under a ROOF (spareRoofed) — a shell on the thatch
   *  is the thatch's problem. The fireStrikeAt posture, opted in as skill
   *  data (a trebuchet's rain, a monster-cast levinfall). */
  sky?: boolean;
  /** LOBBED SHOT (render-only, drawn == tested unchanged): each strike
   *  draws an arcing comet from the CASTER to its landing ring across the
   *  telegraph countdown — you see the shot coming in from the engine that
   *  threw it. `arc` scales apex height vs flight distance (default 0.32). */
  lob?: { arc?: number };
  /** Each strike's blast leaves a drying pock (see ImpactDressSpec). */
  impactDress?: ImpactDressSpec;
  /** THE EFFECT VOICE (render/vis/effectVoice.ts): the registered painter
   *  each strike's LANDING flash speaks in — 'blast' is the mortar's
   *  burst (hellshot_volley). Render-only, drawn == tested unchanged.
   *  Unset keeps the classic costume: sky strikes derive the lightning
   *  bolt, ordinary storms the generic pop (absent == identical) — so
   *  true lightning (a levinfall, the weather's own storm_call) never
   *  needs a key and 'bolt' stays reserved to it. */
  fx?: string;
  /** THE GROUNDED STRIKE (the Cistern Crone's boil — THE BROIL LAW as a
   *  boss verb): each strike bites ONLY bodies standing on one of these
   *  region kinds (the walk grid's own cell under the victim — the same
   *  read the region-sense stamps) — the WATER boils, the shore beside it
   *  does not. Drawn == tested: the telegraph draws the geyser fabric's
   *  one roil over exactly the disc's cells of these kinds (the shore
   *  inside the ring stays unroiled), and the landing spares everyone
   *  else. Absent = the ordinary disc. Data for any ground that should
   *  turn lethal on a clock (a blood tide, a riptide). */
  onGround?: string[];

  /** Round-robin cycle across enemies in the disc when strikes exceed enemy count,
   *  so lone bosses or small packs absorb every strike instead of random ground scatter. */
  cycleEnemies?: boolean;

}

export interface DashDelivery {
  type: 'dash';           // rapid movement toward cursor; damages along path
  distance: number;
  speed: number;          // slow + long = a forced Charge; fast + short = Dash
  width: number;          // hit corridor width (0 = no damage on the way)
  /** Damage multiplier on CORRIDOR hits (default 1). Closing Fang's
   *  approach grazes at 0.35 — the arrival is the bite, not the trip. */
  corridorScale?: number;
  /** Leave a mirage of the caster at the start point that taunts enemies. */
  decoyDuration?: number;
  /** Trailblaze: drop a lingering damage zone every ~40 units of travel. */
  /** The dash sows lingering ground along the corridor (Fire Walker) —
   *  a full DropZoneSpec: envelopes breathe each drop, durationBySpeed
   *  reads the DASH's pace. */
  trailZone?: DropZoneSpec;
  /** THE STEAM TRAIL (THE SCALD KIT K2 — Vent Hop): the dash PLANTS a
   *  registered fog bank (FOG_BANKS id — the `vent` effect's kind) every
   *  `spacing` units of travel (default 90), reach × area modifiers, life ×
   *  effectDuration — the Fire Walker trail grammar with a STEAM BANK
   *  instead of burning ground: a hot line of white behind you that eyes
   *  stop at (FogBankDef.occludesSight) and shots fly through. Plants
   *  through World.plantVent, so a boundless arena plants nothing. */
  trailVent?: { bank: string; radius: number; duration: number; spacing?: number };
  /** PHASING dash (the Iai draw): the launch grants the 'phasing' STATUS
   *  for the dash's flight (+ a breath) — the body passes THROUGH the
   *  crowd regardless of mass or poise (separateActors already honors the
   *  stat; walls still stand). Corridor damage applies as ever: the blade
   *  goes through, and everything it went through knows. */
  phase?: true;
  /** CLOUD TRAIL (Zephyr Step): the dash CONJURES standing cloud every few
   *  strides of travel (World.conjureCloud) — a bridge laid at a run over
   *  any conjurable void; over solid land the strides keep their PRESENCE
   *  half (drawn vapor granting `grants` to occupants — the wind-lane the
   *  Gale family paves). The `cloudTrail` STAT reads at the same site, so
   *  a support can teach any dash to leave sky-road. */
  trailConjure?: { radius: number; duration: number; grants?: readonly ConjureGrant[]; look?: string };
  /** THE CHARGE CARRY (the grab fabric, engine/grab.ts — consumed at the
   *  world's dash block): the run's first valid corridor CONTACT is seized
   *  under `grab` and DRAGGED along the remainder of the run. The catch is
   *  a BODY event (the bull's mass — dodged with your feet by leaving the
   *  corridor, the wall doctrine), so it rides the contact rather than the
   *  gore's accuracy roll; every other gate is grabSeize's own (mass law,
   *  policy tiers, the re-seize grace, dormancy, hostility — and 'hands
   *  full' makes it first-catch-wins). The hold's patience is clamped to
   *  the run's own clock, so the drag can never outlive the charge that
   *  authored it; at the run's end the catch is SHED forward at `shove` ×
   *  the run's speed with authority already spent (the bowling lane's
   *  momentum hand-off) — a wall answers with the mass fabric's arrest
   *  wound, a rim with the pit-aware push law, charger-credited both. The
   *  struggle/sever/CC ladder releases early as ever; an escaped catch is
   *  dropped where it tore free, never shed. Debut: gore_charge (the
   *  beastkin gorer). */
  onContact?: {
    /** The seizing temper — 'drag' is the charge's natural verb. */
    grab: GrabSpec;
    /** Maximum remaining charge travel after a successful catch (world
     *  units). Shortens the run itself, so release cannot tow a victim
     *  through the original overshoot. Omit to carry the full remainder. */
    maxCarryDistance?: number;
    /** Fraction of the run's own speed handed forward at the run's-end
     *  release (default GRAB_CFG.runCarry.shoveFrac). */
    shove?: number;
  };
}

/**
 * THE CAROM MOTOR (the fourth wall — engine/fourthwall.ts): the caster
 * becomes the ball. For `duration` seconds the body flies at a fixed
 * `speed`, BANKING off standing walls and off the edge of its governing
 * view frame alike (frameReflect — the one reflection the frame-rebound
 * projectile lane shares), and pays the skill's whole payload through
 * resolveHit at every body contact — baseDamage, effects, statuses,
 * knockback, supports and credit all ride the one pipeline, throttled per
 * victim by the `rehit` clock. The worn `status` (default 'caroming') is
 * the ride's ONE clock and face: dispel it and the ride ends; its def's
 * frameLock is what seals the camera (name a lockless status row for a
 * free-frame carom — the lock is the status's law, never this delivery's).
 * The dash's trail/blast grammar rides: moveBlast pays at launch and at
 * the stop, so the movement-blast support family composes unchanged.
 */
export interface CaromDelivery {
  type: 'carom';
  /** Flight speed, units/second. */
  speed: number;
  /** Seconds in flight (× the caster's effectDuration). */
  duration: number;
  /** Per-victim re-hit clock, seconds (default FOURTH_WALL_CFG.carom.rehitSec). */
  rehit?: number;
  /** Damage multiplier on contact hits (default 1). */
  contactScale?: number;
  /** The status worn for the ride (default 'caroming'). Its StatusDef is
   *  the extension seat: frameLock, mods, voice — all the ride's dressing
   *  lives on the status row, as data. */
  status?: string;
  /** Speed ramp per bank (default FOURTH_WALL_CFG.carom.bounceSpeedPct). */
  bounceSpeedPct?: number;
  /** Damage ramp per bank (default FOURTH_WALL_CFG.carom.bounceDamagePct). */
  bounceDamagePct?: number;
  /** Cap on bounce escalation stacks (default FOURTH_WALL_CFG.carom.maxBounceStacks). */
  maxBounceStacks?: number;
  /** Contact comet-blast splash radius (default FOURTH_WALL_CFG.carom.blastRadius). */
  blastRadius?: number;
  /** Bank-shot magnetism half-angle in radians (default FOURTH_WALL_CFG.carom.magnetArcRad). */
  magnetArcRad?: number;
}

/** Teleportation: instant, delayed (Warp), or behind a targeted enemy. */
export interface BlinkDelivery {
  type: 'blink';
  range: number;
  /** Seconds before the displacement happens (telegraphed). */
  delay?: number;
  /** With `targeting: { target: 'enemy' }`: arrive BEHIND the target,
   *  facing it (Shadow Step). */
  behindTarget?: boolean;
}

/**
 * An airborne leap toward the aim point: the leaper is untargetable while
 * in flight and lands with a shockwave (damage + the skill's effects on
 * everyone in the radius). Clears chasms — you're in the air.
 */
export interface LeapDelivery {
  type: 'leap';
  range: number;
  /** Seconds spent airborne. */
  airTime: number;
  /** Landing shockwave radius (scaled by area modifiers). */
  radius: number;
  /** CAST HONESTY for enemy dives: paint the landing ring at the dest for
   *  the whole flight (the un-exploded-disc grammar, firming as it falls) —
   *  read by the player's eyes AND by dodge-minds (imminentThreatTo), so a
   *  stooping flock is dodgeable by everything that reads telegraphs.
   *  `true` uses the skill's own color. */
  telegraph?: boolean | { color?: string };
  /** THE VENT-RIDE (the scald kit's GEYSER-STEP family): the leap RIDES A
   *  COLUMN. The cast's wind-up (useTime) is a drawn BROIL under the
   *  caster's own feet — the geyser fabric's one roil word, read by the
   *  player's eyes and by dodge-minds (imminentThreatTo) alike; at take-off
   *  the departure point ERUPTS: the skill's own hit lands on every enemy
   *  inside `columnR` (× `scale`, default 0.6 — the column is the smaller
   *  half, the landing the slam), through the ordinary pipeline (owner-safe
   *  — a player's vent is not terrain), and the flight draws the steam jet
   *  under the rising body. THE NO-TAG LAW holds by construction: a vent-
   *  rider RELOCATES — it never hovers. Monsters wear it first (the vent-
   *  shaman's escape, the spout-hopper); the player's Geyser-Step rides the
   *  same field (THE MIRROR LAW). */
  vent?: { columnR: number; scale?: number };
}

/** Stateful Mark/Recall: first use marks the aim point and the skill
 *  becomes Recall; the next use teleports back and re-arms Mark. */
export interface MarkDelivery {
  type: 'mark';
  /** Max distance at which the mark can be placed. */
  castRange: number;
}

// --- Constructs: totems, sentries, traps, mines, pylons ---------------------
// Deployed immobile objects that ride the minion infrastructure (ownership,
// caps, duration, owner scaling) and CAST REAL SKILLS from the catalog with
// the deployer's build modifiers inherited.

export type ConstructKind =
  | 'totem' | 'sentry' | 'trap' | 'mine' | 'pylon'
  | 'decoy'   // a taunting mirage of its owner; does nothing else
  | 'pad'     // propels the owner forward when stepped on
  | 'gate'    // paired portals: step into one, emerge from the other
  | 'barrier' // an inert wall segment: enemies must shoot or hack through it
  | 'dome'    // a field that dissolves or deflects enemy projectiles inside
  | 'eruptor' // periodically casts its skill at RANDOM points in range (Volcano)
  | 'echo'    // a GHOST of its owner that casts a skill (see EchoRiderSpec)
  | 'tree'    // BANKS damage its side deals nearby, then bursts as HEALING
  | 'embed'   // a LODGED object: run-over triggers, emissions, beam networks
  | 'relic'   // casts its skill at ITSELF whenever its OWNER attacks (Warden Relic)
  | 'pod';    // INCUBATES: hatches a payload skill when its duration matures (Broodpod)

/** Which construct kinds ACT in a direction — their facing is live truth
 *  (they pivot to cast), so they wear the renderer's AIM TICK — versus
 *  FURNITURE whose facing froze at placement (a bone-prison bar is not
 *  plotting anything). Drives the Actor.aims default in spawnConstruct;
 *  ConstructDelivery.aims is the per-skill override in either direction.
 *  Decoys spawn outside spawnConstruct and keep Actor's default (they
 *  wander in disguise, and a fake hero must dress like one — tick and all). */
export const CONSTRUCT_KIND_AIMS: Record<ConstructKind, boolean> = {
  totem: true,    // pivots onto its target every cast
  sentry: true,
  pylon: true,
  echo: true,     // the ghost glides and swings at prey
  decoy: true,    // roams — a live pose, worn as camouflage
  eruptor: false, // random spray is activity, not an aim
  trap: false,    // aims only at the instant it springs
  mine: false,
  pad: true,      // its facing IS the hurl direction — the tick points the throw
  gate: false, barrier: false, dome: false,
  tree: false, embed: false, relic: false, pod: false,
};

/**
 * An EMBEDMENT — a lodged object the rest of the kit interacts with
 * (Impale Lance's spears, Arclight Rain's arrows). Carried by a construct
 * delivery (kind 'embed') or a projectile's plantOnLand. Each behavior is
 * independent and composable:
 *  - runOver: the OWNER stepping on it COLLECTS it (payload) or DETONATES
 *    it (casts detonateSkillId at its spot). Consumed by default; `icd`
 *    (or the embedIcd stat) re-arms it on a PER-OBJECT internal cooldown
 *    instead — the internal-cooldown primitive, surfaced.
 *  - emitInterval: casts detonateSkillId at its own spot on a beat.
 *  - beam: arcs to the NEAREST sibling embed on a beat, damaging the LINE
 *    between them (the lodged-arrow tripwire pulse).
 */
export interface EmbedSpec {
  runOver?: 'collect' | 'detonate';
  /** collect: what the scoop pays the owner. */
  collect?: { charge?: string; amount: number; max?: number; resource?: 'life' | 'mana' | 'es' };
  /** The catalog skill a detonation / emission casts (noDrop payloads). */
  detonateSkillId?: string;
  /** Per-object re-arm seconds (omit = consumed; the embedIcd stat converts). */
  icd?: number;
  /** Periodic self-cast beat, seconds. */
  emitInterval?: number;
  /** Sibling beam: interval seconds; range (default 320); damageScale of
   *  the host skill's roll (default 0.5); half-width (default 10). */
  beam?: { interval: number; range?: number; damageScale?: number; width?: number };
}

/**
 * CONSTRUCT FX — a damaging presence bolted onto a deployed object:
 * `pulse` ticks the host skill's roll in a radius while it stands (the
 * chilling wall), `burst` fires ONCE as it arrives (the violent genesis).
 * Innate on a delivery (ConstructDelivery.fx) or grafted by a support
 * (SupportDef.constructFx) — Bone Prison + a pulse gem = a cage that cooks.
 */
export interface ConstructFxSpec {
  pulse?: { interval: number; radius: number; damageScale?: number };
  burst?: { radius: number; damageScale?: number };
}

/**
 * An ECHO RIDER — a ghost wearing its owner's silhouette that CASTS a skill.
 * One spec, three act models (flags, not forks):
 *  - 'hover': the Mirage Archer. Trails at the owner's shoulder for its
 *    life, casting at the nearest enemy in range on its own fixed clock
 *    (÷ constructCastRate) — a turret that is also a person-shaped lie.
 *  - 'strike': the Ancestral ghost. Launched by a completed use, it GLIDES
 *    at nearby prey and swings `casts` times IF it arrives before its tiny
 *    lifespan runs out — reach is literally glideSpeed × duration, so
 *    effect-duration investment (capped) converts whiffs into midrange.
 *  - 'mimic': the Shadow Clone. Plants where the owner stood (who
 *    smoke-steps back `substitute` units) and REPLAYS the owner's own
 *    completed uses from its position at reduced power, throttled per
 *    clone — it does NOTHING unless you act.
 * Carried by a SKILL (ConstructDelivery kind 'echo' — riders cast the
 * catalog `castSkillId`) or grafted by a SUPPORT (SupportDef.echo — riders
 * echo the HOST instance, sockets and all, the plantSpiritTotem precedent).
 * Echoes scale with the PLAYER's build (inherited sources + mirageDamage),
 * never the minion family: echoes are you; minions are them.
 */
export interface EchoRiderSpec {
  mode: 'hover' | 'strike' | 'mimic';
  /** Rider count — the mirageCount stat query's BASE (echo skills: 1; the
   *  support gems carry 0 here plus their own flat +1 mirageCount mod, so
   *  a gem socketed INTO an echo skill adds a second archer, not a loop). */
  count?: number;
  /** Lifespan seconds (× effectDuration). hover/mimic: uptime (support
   *  riders REFRESH on each host use). strike: the glide budget — the
   *  whiff clock (hard-capped at ECHO_STRIKE_LIFE_MAX effective). */
  duration: number;
  /** hover: seconds between cast attempts (÷ constructCastRate, floored at
   *  0.6). mimic: seconds between replayed echoes per clone. */
  interval?: number;
  /** Target-acquisition radius (hover: around the rider; strike: around
   *  the CASTER at launch — ghosts chase what they saw up close). */
  range?: number;
  /** hover: trail speed toward the shoulder slot; strike: closing speed —
   *  the other half of the reach equation. */
  glideSpeed?: number;
  /** hover: shoulder-slot offset from the owner, units (default 46). */
  hoverRadius?: number;
  /** MORE multiplier on the echo's output (damage AND status potency),
   *  × the owner's mirageDamage stat, stamped at spawn/refresh. */
  damageFactor?: number;
  /** strike: swings before fading (default 1). */
  casts?: number;
  /** mimic: the owner SMOKE-STEPS this far backward on plant, leaving the
   *  clone standing where they stood — the substitution beat. */
  substitute?: number;
}

/** Strike ghosts' effective-lifespan ceiling: duration investment buys
 *  reliability against kiters, never cross-screen artillery. */
export const ECHO_STRIKE_LIFE_MAX = 2.0;

/** Every echo spec an instance carries (a support's graft plus an echo
 *  skill's own — they COEXIST as separate rider families keyed by `key`;
 *  duplicate gems dedupe, degrading the second copy into its +1 count). */
export function instanceEchoes(inst: SkillInstance): { spec: EchoRiderSpec; key: string }[] {
  const out: { spec: EchoRiderSpec; key: string }[] = [];
  const d = instanceDelivery(inst);
  if (d.type === 'construct' && d.kind === 'echo' && d.echo) {
    out.push({ spec: d.echo, key: inst.def.id + ':self' });
  }
  const seen = new Set<string>();
  for (const s of hostSockets(inst)) {
    if (!s.def.echo || seen.has(s.def.id)) continue;
    seen.add(s.def.id);
    out.push({ spec: s.def.echo, key: inst.def.id + ':' + s.def.id });
  }
  return out;
}

/** A support's SUMMON graft: replaces a construct-delivery skill's spawn
 *  with a real minion (Vessel of Shadow's flesh-and-blood clone). */
export function instanceSummon(inst: SkillInstance): SummonDelivery | undefined {
  for (const s of hostSockets(inst)) if (s.def.summon) return s.def.summon;
  return undefined;
}

/** THE ONE BIRTH READ (THE CLUTCH FABRIC — engine/clutch.ts): the instance's
 *  effective `birth` row — the skill's own effect first (the kindred rule:
 *  the native lane wins the slot), else the first socketed graft
 *  (SupportDef.birth — Broodbearer teaches a birthless landing to bear).
 *  Every delivery executes the resolved row ONCE at its own landing site
 *  (World.birthAt), so a native + a graft can never double-mint. */
export function instanceBirth(inst: SkillInstance): BirthEffect | undefined {
  const own = inst.def.effects.find((e): e is BirthEffect => e.type === 'birth');
  if (own) return own;
  return socketSpec(inst, 'birth');
}

export interface ConstructDelivery {
  /** Each living segment can anchor an Espalier vine. */
  cultivarAnchor?: boolean;
  /** Ground-device arming and contact policy, shared with authored monster traps. */
  deviceTrigger?: import('./groundDevices').DeviceTriggerSpec;
  type: 'construct';
  kind: ConstructKind;
  /** Part-grammar portrait override (data/looks.ts). Omitted = the kind's
   *  default from CONSTRUCT_LOOKS — a totem is carved, a barrier is stone —
   *  so only skills with their OWN material (bone prison, frost wall) need
   *  to name one. */
  look?: string;
  /** Skill the construct casts (totem/sentry: at targets; trap: on trigger;
   *  mine: on detonation; pylon: periodic trigger). */
  castSkillId?: string;
  /** Whether this construct wears the AIM TICK (the facing pointer).
   *  Omitted = the kind's default (CONSTRUCT_KIND_AIMS): live-aiming
   *  casters tick, frozen furniture doesn't. The per-skill exception
   *  lever, valid in either direction. */
  aims?: boolean;
  /** Targeting range (totem/sentry/pylon) or trigger radius (trap). */
  range: number;
  duration: number;       // lifespan, scaled by effectDuration
  maxActive: number;
  life?: number;          // base life (ignored if invulnerable)
  invulnerable?: boolean; // sentries usually; they become untargetable too
  /** Max placement distance from the caster (traps/mines/pylons at cursor). */
  placeRange?: number;
  /** Pylon: seconds between triggered casts of castSkillId. */
  interval?: number;
  /** Pylon: an aura centered on the construct (same spec as aura skills). */
  aura?: AuraSpec;
  /** Pad: the dash applied to the owner stepping onto it. */
  propel?: { distance: number; speed: number };
  /** Barrier: deploys this many segments in a line across the facing. */
  wallSegments?: number;
  /** Bone Prison / Cage: deploy segments in a RING around the aim point
   *  (or around the resolved target, if the skill targets). */
  ring?: { segments: number; radius: number };
  /** Dome: projectile-interception radius around the construct. */
  domeRadius?: number;
  /** Dome: what happens to enemy projectiles crossing it (default dissolve).
   *  'deflect' turns them around and sends them back at their own side;
   *  'slow' STALLS them — speed × domeSlow while inside (Torpor Field,
   *  the defensive face of the accel/decel lever). */
  domeMode?: 'dissolve' | 'deflect' | 'slow';
  /** Dome 'slow': speed factor worn by enemy projectiles inside (default 0.35). */
  domeSlow?: number;
  /** kind 'echo': the rider's behavior (canonical for duration/range/count —
   *  this delivery's own duration/range/maxActive are vestigial here). */
  echo?: EchoRiderSpec;
  /** kind 'tree' (Tree of Life): the construct DRINKS the damage its side
   *  deals within `range`, visibly swelling — and when it ends (expiry or
   *  destruction alike) it BURSTS: min(cap, stored) × ratio healing to
   *  every ally within `radius` (× the owner's healPower). */
  healBurst?: { ratio: number; cap: number; radius: number };
  /** kind 'embed': the lodged object's behaviors (see EmbedSpec). */
  embed?: EmbedSpec;
  /** INNATE construct FX: a pulse while it stands / a burst as it arrives
   *  (see ConstructFxSpec — supports graft the same via constructFx). */
  fx?: ConstructFxSpec;
  /** INCUBATION → PAYLOAD (kind 'pod'): the construct's `duration` IS the
   *  incubation — surviving it HATCHES the payload skill at its spot (a
   *  summon, a blast, any catalog entry: fully configurable). Defend it
   *  while it matures. onBreak decides a violent death: 'fizzle' (default
   *  — the egg dies quietly; Broodpod) or 'hatch' (destruction sets it
   *  off; the Nitrocask powder rule). `onScorch` is THE WARM HATCH: the
   *  pod hatches EARLY the moment its OWN scorch bar (World.scorchOf —
   *  the scald sources: the burn rain's landings, the runoff's wash, an
   *  erupting column, a pool's warmth) reaches this many units — eggs
   *  incubated by heat (the shallows brood matron's clutches, charter
   *  §8: every great eruption is followed by something small and hungry
   *  downstream). Absent = the clock alone decides. */
  hatch?: { skillId: string; onBreak?: 'fizzle' | 'hatch'; onScorch?: number };
  /** BREAKABLE BY DESIGN (the conjured-object game): the construct joins
   *  its OWNER's hostile pool — the owner's own hits (skills, zones,
   *  projectiles: everything) can strike it, demolishing at ownerMult ×
   *  damage; hits carrying one of affinityTags swing ×affinityMult harder
   *  on top (frost spells vs the frost wall). Enemies damage it at the
   *  ordinary rate. Pair with deathBurst to make breaking it the POINT. */
  breakable?: { ownerMult: number; affinityTags?: SkillTag[]; affinityMult?: number };
  /** The construct DETONATES as it dies — broken by its owner, shattered
   *  by the rite, evicted by a recast, or simply expired: unstable
   *  masonry has ONE rule, so conjure deliberately. `damageScale`
   *  re-rolls the HOST skill against enemies in `radius` (statuses and
   *  effects ride the ordinary hit pipeline); `fraction` instead bursts
   *  max life × fraction as typed damage (damageType, default physical).
   *  Sibling breakables are never victims — no free chain demolitions
   *  (a sympathetic-charges support may sell that later). */
  deathBurst?: { radius: number; damageScale?: number; fraction?: number; damageType?: DamageType; impactFx?: string };
  /** The placement SHOVES overlapping actors out of its footprint — a
   *  wall rising under a goblin puts the goblin somewhere else (and the
   *  frost wall's push-back genesis). */
  clearway?: true;
  /** The construct GLIDES at its owner's shoulder instead of standing
   *  where planted (Holy Relic — the relic that keeps up). */
  follows?: true;
  /** THE BELL (Tolling Bell): every landed hit the construct SUFFERS makes
   *  it cast castSkillId at itself (throttled by `interval`) — pair with
   *  `taunt` and the enemies ring it for you. Two mallets, one gate
   *  (World.ringBell): enemy blows ring through resolveHit's landed-hit
   *  hook, and the OWNER'S side rings through the strike-surface seam
   *  (World.strikeSurfaces) — every damaging delivery shape (arcs, sweeps,
   *  novas, cones, grounds, storms, leaps, dashes, flights, beams, blasts)
   *  offers its own victim geometry to the bell, no damage dealt. DoTs,
   *  fume exposure and vents stay silent (wounds that seep are not blows
   *  that land), and constructs never wield the mallet (a bell must not
   *  ring bells). */
  castOnStruck?: true;
  /** Enemies prefer striking this construct (the decoy's pull, on
   *  anything) — the bell wants to be hit. */
  taunt?: true;
}

// --- Auras / presences -------------------------------------------------------
// An area centered on a moving bearer, affecting allies and/or enemies inside.

export interface AuraSpec {
  radius: number;
  /** Modifiers applied to the BEARER ALONE while the aura runs (static —
   *  set at activation, stripped at deactivation). The Seals-and-Forms
   *  self-buff lane: Stormbind's surge without taxing bystanders. */
  selfMods?: Modifier[];
  /** Modifiers applied to allies (including the bearer) while inside. */
  allyMods?: Modifier[];
  /** Modifiers applied to enemies while inside (slows, debuffs). */
  enemyMods?: Modifier[];
  /** Damage per second to enemies inside (scaled by the bearer's damage stat). */
  enemyDps?: {
    amount?: number;
    /** Optional character-level slope (`amount + perLevel * level`). */
    perLevel?: number;
    type: DamageType;
    /** If set, the dps base is this fraction of the bearer's max life,
     *  DRAINED from the bearer each second (Righteous Fire). */
    drainLifeFraction?: number;
  };
  /** Fraction of aura damage dealt returned to the bearer as life. */
  siphonFraction?: number;
  /** Periodic pulse. The heal base is configurable: a fraction of the
   *  target's max life or max mana, or seconds-worth of their life regen. */
  pulse?: {
    interval: number;
    healAllies?: { base: 'maxLife' | 'maxMana' | 'lifeRegen' | 'casterMaxLife'; amount: number };
  };
  /** Enemies dying inside spawn allied minions for the bearer. */
  deathSpawn?: {
    monsterId: string;
    chance: number;
    maxActive: number;
    duration?: number;
  };
}

export interface AuraDelivery {
  type: 'aura';
  aura: AuraSpec;
  /** toggle: on/off, paying upkeep while on. duration: one-time cost. */
  mode: 'toggle' | 'duration';
  duration?: number;
  /** Toggle upkeep, drained continuously (or reserved while active). */
  upkeep?: {
    manaPerSec?: number;
    /** Fraction of MAX mana drained per second (the pool-scaled price —
     *  a big wellspring pays proportionally for its Form). */
    manaPctMaxPerSec?: number;
    /** Fraction of CURRENT mana drained per second (the asymptotic drain:
     *  dear at full, gentle near empty — it can never starve you alone). */
    manaPctCurPerSec?: number;
    /** Fraction of max life drained per second. */
    lifeFractionPerSec?: number;
    /** Locks out max mana while toggled (like persistent minions). */
    reserveMana?: number;
    /** The drain RAMPS: upkeep × (1 + rampPerSec × seconds held) — the
     *  Seal-and-Form price curve (Stormbind's mounting hunger). */
    rampPerSec?: number;
    /** CHARGE-FED upkeep (the Deathwatch vigil): the toggle burns banked
     *  charges — perSec fractional, paid in whole charges as they come
     *  due. When a due charge can't be paid, the toggle drops (a scoop
     *  between payments refuels it seamlessly — the grace window is the
     *  active-play reward). Gate ignition with chargeCost minimum. */
    charges?: { charge: string; perSec: number };
  };
  /** REAR-GUARD SHELL: while this aura burns, the bearer wears a
   *  DIRECTIONAL absorb (Actor.shellGuard) — hits through the covered arc
   *  soak into a breakable, self-knitting pool. `max` scales with the
   *  guardStrength stat. The bestiary's back-armor, as a toggle. */
  shellGuard?: {
    shellVisual?: string;
    side?: 'rear' | 'front' | 'all';
    max: number;
    arcDeg?: number;
    regenDelay?: number;
    regenRate?: number;
    color?: string;
  };
  /** SEALS & FORMS — movement factor while the toggle burns (0 = rooted:
   *  Stormbind plants you; omit = unimpeded). */
  moveFactor?: number;
  /** The toggle DROPS ITSELF after this many seconds (× effectDuration) —
   *  a Form with a fuse (Mortis Seal's few sealed heartbeats). The
   *  deactivation payload still fires. */
  maxDuration?: number;
  /** DEACTIVATION PAYLOAD: turning the toggle off (by press, fuse, or
   *  starvation — never death) casts this catalog skill at the bearer,
   *  scaled by how long the seal HELD (1 + scalePerSec × held, capped) and
   *  by the bearer's missing life (× 1 + missingLifeScale × missingFrac) —
   *  the Death Knell shape: the longer the pact and the deeper the wound,
   *  the louder the bell. */
  onDeactivate?: {
    skillId: string;
    scalePerSec?: number;
    maxScale?: number;
    missingLifeScale?: number;
  };
  /** LIFE SEAL (Mortis Seal): while toggled, life is LOCKED at its
   *  activation value (heals cannot raise it); damage reduction scales
   *  with the missing-health fraction (drPerMissing × missing, capped at
   *  drCap), and `stagger` of incoming hit damage spreads over time
   *  instead of landing at once (the staggerFrac stat rides it). */
  seal?: { drPerMissing?: number; drCap?: number; stagger?: number };
  /** OVERDRIVE toggle (the debt economy): while ON, unaffordable casts
   *  OVERDRAFT their cost into reservation instead of failing — an
   *  inverted energy shield. Repayment flows after `idleDelay` seconds
   *  without an overdraft (each overdraft refreshes the wait; the
   *  overdriveFlow stat trickles it early at a reduced rate). While ANY
   *  debt is outstanding the toggle CANNOT be turned off. Spec values are
   *  the BASES of their stat queries (overdriveCap etc.). */
  overdrive?: OverdriveSpec;
  /** The toggle is LOCKED ON while the bearer's life sits ABOVE this
   *  fraction of maximum — Berserk will not release a healthy host (the
   *  overdrive debt-lock's fleshy cousin). Off-presses fail with a note. */
  lockAboveLife?: number;
  /** THE LEDGER (banking / deferral): while this toggle burns, a balance
   *  ACCRUES from the spec's source and SETTLES on the lapse — bank now,
   *  pay later (see LedgerSpec: Arrears defers damage, Reclamation defers
   *  mana). Absolution-style meta payloads bleed it down early (the
   *  payLedger effect). */
  ledger?: LedgerSpec;
}

/**
 * A LEDGER — the banking/deferral account a toggle runs (the banked-
 * violence damage-pools, extended to INCOMING damage, resources, upkeep
 * and vent-on-lapse). Balance state rides the ActiveAura; every knob is
 * data:
 *  - source 'damageTaken': `rate` of every post-mitigation hit is NOT
 *    taken now — it banks (Arrears). DoT ticks are exempt (they're
 *    already time-spread).
 *  - source 'manaRegen': `rate` of mana regeneration is suppressed and
 *    banks instead (Reclamation).
 *  - upkeep: mana/s = base + perPoint × balance — the escalating siphon;
 *    starvation FORCES the toggle off (the lapse).
 *  - lapse 'landDamage': deactivation (press, starvation — never death)
 *    lands the WHOLE balance on the bearer at once, raw (the deferred
 *    chunk; mitigation already happened).
 *  - lapse 'ventMana': the balance refunds as mana and BURSTS as damage
 *    around the bearer (ventDamage); with ventBelowMana set, running low
 *    also cashes the account WITHOUT dropping the toggle.
 */
export interface LedgerSpec {
  source: 'damageTaken' | 'manaRegen';
  /** Fraction skimmed into the balance. */
  rate: number;
  /** Balance ceiling: flat + fractions of the bearer's pools (a pool-
   *  contingent cap is a first-class lever). Omit = uncapped. */
  cap?: { flat?: number; maxLifePct?: number; maxManaPct?: number };
  /** Escalating upkeep, mana/s = base + perPoint × balance. */
  upkeep?: { base?: number; perPoint: number };
  lapse: 'landDamage' | 'ventMana' | 'none';
  /** ventMana: burst damage per banked point, its radius, and its type. */
  ventDamage?: { perPoint: number; radius: number; damageType?: DamageType };
  /** ventMana: ALSO vent (keeping the toggle) when mana falls under this
   *  fraction of max — running dry cashes the account. */
  ventBelowMana?: number;
}

export interface OverdriveSpec {
  lane: 'mana' | 'life';
  /** Debt ceiling as a fraction of the RAW max pool (base of overdriveCap;
   *  the stat clamps at 0.9 — and life lanes should stay ≤ 0.5 so the
   *  ceiling never dips near the lowLife line). */
  cap: number;
  /** Seconds without an OVERDRAFT before repayment flows (base of
   *  overdriveIdleDelay). */
  idleDelay: number;
  /** Mana lane repayment /s = debt × recoveryPct + recoveryFlat. */
  recoveryPct?: number;
  recoveryFlat?: number;
  /** Life lane repayment /s = total life regen × regenFactor × attackSpeed
   *  (the zerker metabolizes the pact by swinging — base of
   *  overdriveLifeFactor). */
  regenFactor?: number;
}

/** Triggers all of the caster's placed mines, staggered slightly. */
export interface DetonateDelivery {
  type: 'detonate';
}

/**
 * Consume the caster's own in-flight projectile nearest the aim point and
 * detonate it where it flies (Cold Snap popping a Frozen Orb). With no
 * matching projectile, the explosion centers on the caster instead.
 */
export interface DetonateProjectileDelivery {
  type: 'detonateProjectile';
  radius: number;
  /** Only projectiles whose skill carries this tag qualify. */
  requireTag?: SkillTag;
  /** Damage multiplier when a projectile was actually consumed. */
  consumeBonus?: number;
}

export type Delivery =
  | ProjectileDelivery | MeleeDelivery | NovaDelivery | ConeDelivery
  | GroundDelivery | SelfDelivery | SummonDelivery | DashDelivery
  | StormDelivery | ConstructDelivery | AuraDelivery | DetonateDelivery
  | TargetDelivery | BlinkDelivery | MarkDelivery | LeapDelivery
  | DetonateProjectileDelivery | CaromDelivery;

/** Shared timing for direct casts and their Character sheet estimates, in seconds. */
export const CAST_TIMING = { instantThreshold:0.001, minBar:0.2, afterBar:0.1, afterInstant:0.12, minPulse:0.1 } as const;

// --- Cast modes: how a cast behaves between press and resolution -------------

export type CastMode =
  | 'cast'       // resolve when the cast bar completes (castTime 0 = instant)
  | 'channel'    // held: pulses the delivery at an interval, paying per pulse
  | 'charge'     // held: accumulates power; resolves on release, scaled
  | 'perfect'    // press again inside the golden end-window for bonus effect
  | 'timed'      // press when the bar reaches a randomly placed indicator
  | 'multitude'  // press repeatedly during the bar: one hit per press
  | 'guard'      // held: a directional shield with its own health (see GuardSpec)
  | 'overcharge' // held: the bar REFILLS, banking stages (see OverchargeSpec)
  | 'concentration'; // held: fills ONLY while the cursor rides the quarry (ConcentrationSpec)

/**
 * CONCENTRATION (castMode 'concentration' — SkillDef.concentration): the
 * PRECISION cast. The button is held like a channel, but the bar fills ONLY
 * while the caster's live cursor rides the acquired QUARRY (the actor the
 * targeting spec resolved at press). Look away and focus BREAKS; what
 * happens next is the spec's `onBreak` policy — the whole high-risk
 * playstyle in one knob:
 *
 *   'cancel'  — the cast dies on the spot (strictest; cost already paid);
 *   'release' — the skill FIRES INSTANTLY at partial strength (dmgMult ×
 *               the bar fraction; below minRelease it just fizzles) — let
 *               go early, hit softer;
 *   'drain'   — progress BLEEDS at drainRate× fill speed until the cursor
 *               finds the quarry again; a bar that drains to zero FIZZLES.
 *               Releasing the BUTTON abandons the cast outright. (default)
 *
 * Completion fires the skill at the QUARRY's live position (targetInfo
 * threads the actor — a fleeing quarry is still the one struck). Cast speed
 * shortens the bar like any cast; castMobility opens the feet; the cooldown
 * stamps however the cast ENDS (fizzles included — refocus lives INSIDE the
 * bar via 'drain', not in retry spam). AI casters have no cursor: their
 * focus IS their quarry (auto-track), so to a brain this reads as a slow,
 * body-blockable wind-up. Tame Beast is the first bearer; any skill may
 * carry the spec — the "focused casting" discipline is pure data. */
export interface ConcentrationSpec {
  /** Seconds of HELD focus to complete (before cast speed). */
  time: number;
  /** Focus-break policy (see above; default 'drain'). */
  onBreak?: 'cancel' | 'release' | 'drain';
  /** Drain speed as a multiple of fill speed while broken ('drain' only;
   *  default 1 — symmetric. 0.5 forgiving, 2 punishing). */
  drainRate?: number;
  /** Minimum bar fraction for a 'release' partial fire (default
   *  CONCENTRATION_CFG.minRelease; below it the break just cancels). */
  minRelease?: number;
  /** Cursor slack past the quarry's edge before focus counts as broken
   *  (px; default CONCENTRATION_CFG.slack — a forgiving halo). */
  slack?: number;
}

/** Concentration's modular thresholds (specs override per skill). */
export const CONCENTRATION_CFG = {
  /** Default cursor halo past the quarry's radius (px). */
  slack: 30,
  /** Default minimum fraction for a 'release' partial fire. */
  minRelease: 0.25,
};

/**
 * OVERCHARGE (castMode 'overcharge', or grafted by a support onto any
 * bar-cast skill): the held cast REFILLS its bar up to `stages` times —
 * the old-school JRPG hold — and every completed bar BANKS a stage (a
 * spark, a stacked bar in the UI) that multiplies the release. Releasing
 * mid-bar keeps completed stages; the partial refill is lost. Stage count
 * is the overchargeStages stat's BASE (investable past the spec).
 *
 * The RELEASE DISCIPLINES compose on top, each its own mechanic:
 *  - a StrikeTimingSpec (innate 'perfect'/'timed' mode, or the Perfect
 *    Draw / Wandering Mark grafts) is answered by RELEASING inside the
 *    zone on the refilling bar — one stage short of the greedy line;
 *  - the SPARK window (sparkWindow/sparkBonus stats; `window`/`windowBonus`
 *    seed the query bases) rewards a release within a breath of a stage
 *    BANKING — the discipline that still works at max stages.
 */
export interface OverchargeSpec {
  /** Base of the overchargeStages stat query. */
  stages: number;
  /** Seconds per stage bar (÷ cast/attack speed). */
  time: number;
  /** MORE damage per banked stage. */
  perStage: number;
  /** Area multiplier gained per banked stage. */
  aoePerStage?: number;
  /** INNATE spark window: base of the sparkWindow stat query (0 = none —
   *  Spark Discipline grants it from nothing). */
  window?: number;
  /** Base of the sparkBonus stat query (default 0.20). */
  windowBonus?: number;
  /** Each banked stage re-pays this fraction of the skill's cost
   *  (default 1 — overcharging doubles, triples the bill). An
   *  unaffordable stage leaves the bar stuck at the brim. */
  costPerStage?: number;
}

/**
 * A STRIKE-TIMING discipline — the golden-window press, extracted from
 * Snipe and Timed Strike into a graftable vocabulary:
 *  - 'perfect': a golden zone spans the TAIL of the bar (last 28%);
 *  - 'timed': a marker sits at a random point, re-rolled per bar.
 * On an ordinary bar cast the discipline is answered by a PRESS inside
 * the zone (the innate castMode 'perfect'/'timed' behavior). On an
 * OVERCHARGE hold there is no second press — the RELEASE itself must
 * land inside the zone on the currently-refilling bar: hold for stages,
 * let go on the gold. (At max stages no bar refills — the timing path
 * deliberately stops one stage short of maximum greed.)
 */
export interface StrikeTimingSpec {
  kind: 'perfect' | 'timed';
  /** MORE bonus on success (default 0.7 perfect / 1.2 timed — the
   *  baselines Snipe and Timed Strike always had). */
  bonus?: number;
}

/** A timing mechanic and the content source that supplied it. */
export interface ResolvedStrikeTiming extends StrikeTimingSpec {
  source: { kind: 'skill' | 'support'; id: string };
}

/**
 * SELF-STACKS: the per-skill frenzy. Every completed REAL use of the host
 * feeds a pile that lives on THIS INSTANCE — the mods fold into
 * instanceMods × stacks, so they exist only inside this one skill's
 * queries (damage, speed, cost, cooldown … of THIS blade and nothing
 * else). The pile bleeds while the skill rests: one stack peels per
 * lapsed `duration` (default), or the whole pile drops ('all'). The
 * deliberate contrast with charges (actor-wide) and buffs (sheet-wide):
 * a ramping skill that must be PLAYED to stay hot. Decay ticks in
 * Actor.updateTimers; the stamp rides executeSkill's real-use gate.
 */
export interface SelfStackSpec {
  /** Skill-LOCAL mods granted PER STACK (folded ×stacks in instanceMods). */
  mods: Modifier[];
  maxStacks: number;
  /** Seconds a fresh cast keeps the pile alive (each use resets the clock). */
  duration: number;
  /** Lapse behavior: 'peel' one stack per duration (default) or drop 'all'. */
  decay?: 'peel' | 'all';
}

/**
 * THE SHIELD BASH — a guard stance's release-blow, as data. The payload is
 * shield health become damage: released at or past the ARMING LINE, the
 * stance converts into a blow in the arc worth `payload × mult × bashPower`
 * of the skill's element (tag-derived: an ice guard bursts COLD), rolled
 * through the ORDINARY damage pipeline — elemental/spell/tag damage
 * modifiers, crits and conversions all apply; nothing about the blow is
 * bespoke. The arming line itself is layered data, never a literal:
 * `threshold` (per-skill) falls back to BASH_CFG.releaseFloor, scaled by
 * the caster's bashFloor stat — and the bashInvert stat (>0) MIRRORS the
 * whole contract: armed at-or-below the line, payload = what the wall has
 * LOST (see World.refreshGuardBash — the HUD tic and the release check
 * share that one resolver). THE ARM CLOCK (2026-09-16) is the same shape
 * on the time axis: `armTime` (per-skill) falls back to BASH_CFG.armTime,
 * scaled by the caster's bashArmTime stat, and a release before the held
 * seconds reach it is a plain drop — cooldown, no blow — so the bash is
 * earned by the hold rather than quick-fired (guardBashReady is the ONE
 * readied read: clock AND line). A guard without an innate bash can be
 * taught one by a socketed graft (SupportDef.guardBash, read via
 * guardBashSpec); the taught answer wears the same clock.
 */
export interface GuardBashSpec {
  /** Payload multiplier on the qualifying shield health. */
  mult: number;
  /** Blow reach beyond the guardian's radius. */
  range: number;
  /** Blow arc, degrees (≥ ~342° reads as a full circle — Ice Shield). */
  arcDeg: number;
  /** Chance to stun each victim. */
  stunChance?: number;
  /** Knockback impulse on each victim. */
  knockback?: number;
  /** ARMING LINE override: the bar fraction at which the release converts
   *  (default BASH_CFG.releaseFloor). Always × the caster's bashFloor stat,
   *  mirrored by bashInvert — a support that moves EITHER moves the tic. */
  threshold?: number;
  /** THE ARM CLOCK override: held seconds before a release may convert
   *  (default BASH_CFG.armTime). Always × the caster's bashArmTime stat.
   *  Released sooner, the stance simply drops and starts its cooldown —
   *  the bash is EARNED by the hold, never quick-fired. 0 = instant. */
  armTime?: number;
}

/**
 * A held frontal block (castMode 'guard'). While the button is down, hits
 * and projectiles arriving inside the facing arc drain the SHIELD's health
 * instead of yours; movement slows and turning is rate-limited. Releasing
 * (or the shield breaking) ends the stance and starts the cooldown. The
 * shield's health scales with the guardStrength stat; the arc scales with
 * area modifiers. Distinct from the passive blockChance stat.
 */
export interface GuardSpec {
  /** Blocking arc centered on facing, in degrees. */
  arcDeg: number;
  /** Base shield health (× the guardStrength stat). */
  shieldLife: number;
  /** Movement speed factor while guarding (default 0.4). */
  moveFactor?: number;
  /** Max facing turn rate while guarding, rad/s (default 2.5). */
  turnRate?: number;
  /**
   * PARRY: a hit blocked within `window` seconds of raising the guard
   * costs NO shield and ripostes the blocked damage back × counterMult.
   * Projectiles reflect visibly; received retaliation shares the victim's
   * parryDamageCooldown across all parriers (docs/engine/parry.md).
   * Omit to let the guardParry STAT grant it (Perfect Timing support).
   */
  parry?: { window: number; counterMult: number };
  /** The stance drops itself after this many seconds (Riposte's prepare). */
  maxDuration?: number;
  /** A successful parry ends the stance and starts the cooldown (Riposte). */
  endOnParry?: boolean;
  /** The bash ALSO fires when the shield breaks, with the full absorbed
   *  capacity as its payload (Ice Shield's dying burst). Fires with the
   *  stance's EFFECTIVE bash — innate or socket-grafted (guardBashSpec). */
  bashOnBreak?: boolean;
  /**
   * SHIELD BASH: releasing the guard at/past the arming line converts the
   * stance into a blow in the arc (see GuardBashSpec — the payload, the
   * line and the inversion are all data). Omit to leave the stance mute;
   * a socketed SupportDef.guardBash can still teach it the answer.
   */
  bash?: GuardBashSpec;
  /**
   * GUARD PULSE: the held stance tolls a component skill on its own clock
   * — every `interval` held seconds the component fires from the guardian,
   * free and cooldown-less, aimed along the shield (Defiant Bulwark's
   * rolling challenge). The guard-family sibling of a channel's pulses:
   * any guard may carry one, and the component is ordinary skill data —
   * a taunt nova today, a mend or a lava lick tomorrow.
   */
  pulse?: { skillId: string; interval: number };
}

/** The pools a CONDUIT may pump between. 'guard' is the HELD stance's shield
 *  health — it exists only while a guard is raised (endpoints read 0 and the
 *  pump idles otherwise). Every FEED routes the pool's canonical gain gate
 *  (healBy / gainEs / gainPoise / gainWard — heal scaling, fill seams and
 *  overcharge headroom all honored); a POISE drain routes damagePoise, so
 *  brackets ring on the way down and a floor-0 pump genuinely BREAKS its own
 *  bar (Sundered and all — the reckless build's bargain). */
export type ConduitPool = 'life' | 'mana' | 'es' | 'poise' | 'ward' | 'guard' | 'insight';

/** THE CONDUIT — a continuous resource PUMP: while the host skill is ENGAGED
 *  (any HELD cast — guard, channel, charge, overcharge — or a burning
 *  aura/contract toggle), `from` drains to feed `to`, dt-continuous. The
 *  pump is a smart one: it draws ONLY what the destination has room for
 *  (nothing wasted at the cap) and never pulls the source past its floor.
 *  Rates ride the conduitRate stat, the exchange rides conduitEfficiency —
 *  both queried with the host's tags + instance mods, so gems, gear and
 *  passives all reach in. Two seats: SkillDef.conduits (a stance BUILT of
 *  its pump) and SupportDef.conduit (grafted). Every pump on an instance
 *  runs side by side — chain gems and mana can back poise can back guard,
 *  two pumps deep. That composition is the point. */
export interface ConduitSpec {
  from: ConduitPool;
  to: ConduitPool;
  /** Fraction of FROM's working maximum drained per second (× conduitRate).
   *  An uncapped pool (ward) reads its CURRENT as the base, so a %-drain
   *  draws down exponentially. */
  drainPct?: number;
  /** Flat FROM drained per second (× conduitRate). */
  drainFlat?: number;
  /** Character-level slope added to flat FROM drained per second (Overflow Reservoir). */
  drainPerCharLvl?: number;
  /** TO gained per point of FROM drained (× conduitEfficiency). */
  ratio: number;
  /** Optional percentage-of-TO-max restored per 100% of drainPct spent (× conduitEfficiency),
   *  preventing fixed-size source pools (Poise/Insight) from collapsing against large Guard pools. */
  restorePct?: number;
  /** Optional character-level-scaled flat TO restored per second at full drain. */
  restoreFlatBase?: number;
  restorePerCharLvl?: number;
  /** Reckless Transfusion: continues draining even when TO is full, and also drains escalating % Max Life/s. */
  fullDrain?: boolean;
  lifeDrainPctBase?: number;
  lifeDrainPctRamp?: number;
  /** Crystal Cistern: drained ES crystallizes into volatile Guard-arc spikes. */
  crystalSpikes?: boolean;
  /** Thoughtburn: drained ES accumulates into periodic 2.5s ICD anti-caster mana-burn pulses. */
  thoughtburnPulse?: boolean;
  /** The pump stops when FROM sits at/below this fraction of its working
   *  max (default CONDUIT_CFG.floor). floor 0 on a poise pump drinks the
   *  bar through the BREAK; floor 0 on life still honors the hard
   *  CONDUIT_CFG.lifeFloor — a pump may bleed you white, never dead. */
  floor?: number;
}

/** The conduit fabric's module dials — data, not code. */
export const CONDUIT_CFG = {
  /** Default source floor (fraction of working max) when a spec names none. */
  floor: 0.15,
  /** LIFE is never pumped below this fraction of max, whatever the spec. */
  lifeFloor: 0.1,
  /** Destinations this close to full (absolute points) don't engage the
   *  pump — hysteresis against cap-edge micro-sips. */
  minRoom: 0.5,
} as const;

/** A channel's growth term. `curve` back-loads the payoff: 'quadratic' =
 *  per × t² (feeble start, compounding hold), 'exponential' = per × (2^t − 1)
 *  (doubles each held second). Default linear. `max` caps all of them. */
export interface RampSpec {
  per: number;
  max: number;
  curve?: 'linear' | 'quadratic' | 'exponential';
}

/** Evaluate a RampSpec at held-time t — the ONE curve evaluator shared by
 *  channel pulses, release payloads, and anything else that ramps. */
export function rampValue(r: RampSpec, t: number): number {
  return Math.min(r.max, r.per * (r.curve === 'quadratic' ? t * t
    : r.curve === 'exponential' ? Math.pow(2, t) - 1 : t));
}

export interface ChannelSpec {
  /** Authored AI commitment in seconds, still interruptible by normal cast gates. */
  aiHold?: number;
  /** Seconds between pulses (divided by cast/attack speed). */
  interval: number;
  /** Seconds of SPOOL-UP before the first pulse (divided by cast/attack
   *  speed). Default: one full interval — tapping a channel yields nothing. */
  windup?: number;
  /** ERRATIC CADENCE: each fired beat reschedules the next at interval ×
   *  a fresh uniform roll in [min,max] — stutters and lulls around the
   *  same average drumbeat ([0.5, 1.5] keeps the mean; skew it to slow or
   *  quicken the song). Held-target re-acquire waits stay unjittered. */
  intervalJitter?: [number, number];
  /** Movement while channeling. The channelMobility stat ADDS to the move
   *  factor (immobile starts at 0), so enough investment walks any channel. */
  move: 'normal' | 'slowed' | 'immobile';
  moveFactor?: number;       // speed multiplier when move === 'slowed'
  /** Max facing turn rate in rad/s while channeling (Infernal Ray) —
   *  multiplied by the channelTurnRate stat (Weathervane). */
  turnRate?: number;
  /** Damage multiplier growth per held second (see RampSpec curves). */
  ramp?: RampSpec;
  /** Area multiplier growth per held second (see RampSpec curves).
   *  NEGATIVE per CONVERGES instead (floors at ×0.15 — cone range shrinks,
   *  melee arcs tighten). */
  rampAoe?: RampSpec;
  /** Cone/melee ARC multiplier growth per held second — negative per
   *  COMPRESSES the wedge while rampAoe stretches its reach: the focusing
   *  ray that squeezes into a line (floors at ×0.1). */
  rampArc?: RampSpec;
  /** MOVE-FACTOR growth per held second (same curve family): positive per
   *  FREES the stride the longer the hold (capped ×1.6 — the gathering
   *  current); NEGATIVE per DRAGS it toward rooted (floored at 0 —
   *  Undertow's maelstrom slowly anchors its own bearer). Applied on top
   *  of move/moveFactor and the channelMobility stat; write `max: 0` with
   *  a negative per (the outer floor does the clamping, the rampAoe rule). */
  rampMove?: RampSpec;
  /** The skill's cooldown starts when the channel ENDS (early or not). */
  cooldownOnEnd?: boolean;
  /** Aim follows the controller while channeling (else locked at start). */
  trackAim?: boolean;
  /** The per-pulse COST grows the longer the channel is held (same curve
   *  vocabulary as damage ramps) — the escalating price of a Black Hole:
   *  costMult = 1 + rampT(costRamp). Exponential drains end the greedy. */
  costRamp?: RampSpec;
  /** RELEASE payload: ending the channel (let go, run dry) resolves the
   *  skill ONE final time, scaled by held time through the same ramp
   *  vocabulary as pulses. `pulses: false` makes the channel a pure
   *  GATHER — each beat only pays and ramps; NOTHING fires until the
   *  release delivers everything banked (Flame Blast). Releases before
   *  `minHold` held seconds fizzle (no payload — the tap tax).
   *  `requireFull` gates the payload on TRUE COMPLETION: it fires only
   *  when the hold reached maxHold (or the brim filled) — a stun that
   *  breaks the bar early DENIES everything (the interrupt idiom clears
   *  casting without ever reaching this branch); the counterplay is the
   *  point. With a `brim` riding the channel, the payload's POWER comes
   *  from the BAR (fill × the brim's scale walk), not from this press's
   *  held time — see BrimSpec. */
  release?: {
    dmgRamp?: RampSpec;
    aoeRamp?: RampSpec;
    pulses?: boolean;
    minHold?: number;
    requireFull?: boolean;
  };
  /** THE BRIM — a PERSISTENT gauge the channel fills (the powering-up
   *  scream): held seconds pour in (÷ fillTime, × cast/attack speed and
   *  the brimFill stat — haste reaches full sooner), the bar SURVIVES
   *  between presses, and the release payload fires at a power walked
   *  from the FILL: lerp(minScale → maxScale) on a named CURVES shape,
   *  × the brimPower stat. Knobs, each its own playstyle:
   *   - decay: fill/sec drained while NOT channeling (× brimDecay stat;
   *     omit = the bar HOLDS — bank it, walk around, spend it later).
   *   - bankAt: fill at/above this fraction stops decaying — the met
   *     threshold is KEPT (the plateau); below it, interruption bleeds.
   *   - minRelease: releases under this fill FIZZLE (nothing fires,
   *     nothing spent) — the tap tax, gauge-flavored.
   *   - spend: the payload drains the bar (default true); false reads
   *     it without spending (a standing dividend).
   *   - autoRelease: the bar filling FORCES the release that instant —
   *     the completion-cast; no second decision.
   *  Filling the bar (and hitting maxHold) raises the 'channelFinish'
   *  trigger event — Culmination-family gems answer it. The bar renders
   *  on the skill slot; the live hold shows above the cast bar. Fill is
   *  also published as an INTEGER sheet gauge ('brim:<skillId>', 0–5
   *  pips) for gauge-scaled modifiers. */
  brim?: BrimSpec;
  /** MINE-CHANNEL (Arcswarm): ending the channel DETONATES every still-
   *  flying projectile this skill launched, each at `damageScale` of its
   *  explode payload — the banked orbs go up together. */
  releaseDetonate?: { damageScale: number };
  /** CAPPED CHANNEL: the hold force-releases after this many seconds
   *  (× effectDuration) — the gather has a ceiling, and the cooldown
   *  (cooldownOnEnd) is the exhale. Release payloads still fire. */
  maxHold?: number;
  /** BUILD → PERSIST-AND-DECAY (Hailcrown): ending the channel leaves the
   *  work RUNNING — the pulses continue autonomously, riding the caster's
   *  live position, for heldSeconds × perHeldSec (capped at maxDuration,
   *  × effectDuration), each beat's power frozen at the released ramp and
   *  FADING toward `fade` (default 0.35) as the clock runs out. Holds
   *  under minHold leave nothing behind. Channel long, then move — it
   *  keeps raining. */
  persist?: { perHeldSec: number; maxDuration?: number; minHold?: number; fade?: number };
}

/**
 * GATHERED CASTING (SupportDef.gather): the socketed gem CONVERTS a
 * bar-cast into a brim GATHER — the long cast stops being a promise made
 * standing still and becomes a held channel banking its own cast time in
 * a PERSISTENT bar (the skill as its own powerbank), released on the
 * caster's schedule at fill-scaled power. Cast speed still matters — it
 * fills the bank — and the gem's `premium` stretches the full-bank time
 * past the honest bar (the price of firing on demand). Costs are paid in
 * micro-beats while holding (interval/fillTime of the full price per
 * pulse — a complete bank totals ≈ one honest cast). Channels, guards,
 * instants and sub-0.3s flicks refuse the conversion. Monsters convert
 * through kit grants like anything else: the AI holds a gather to its
 * brim before letting go.
 */
export interface GatherConvertSpec {
  /** Full-bank time = the skill's useTime × this (default 1.5). */
  premium?: number;
  /** Bar bleed per second while resting (omit = it HOLDS — the bank). */
  decay?: number;
  /** Releases under this fill fizzle without spending (default 0.15). */
  minRelease?: number;
  /** THE BANKED RELEASE (2026-08-10, the user's call): a press that
   *  RELEASES a standing bank — fill at/past the fizzle floor — is
   *  admitted THROUGH the host skill's running cooldown. The bank was
   *  paid before the clock, so the clock gates NEW banking, never the
   *  spend: a thin-bank press while cooling stays refused (that press
   *  could only bank fresh). Omit for the refusing shape — the whole
   *  gather waits the cooldown out (Actor.gatherReleasable is the one
   *  predicate). */
  releaseOnCooldown?: boolean;
  /** Payload power at empty / full (default 0.25 / 1). */
  minScale?: number;
  maxScale?: number;
  /** CURVES shape walking fill → power (default 'linear'). */
  curve?: CurveKind;
}

/** The persistent channel gauge (ChannelSpec.brim) — see the field doc. */
export interface BrimSpec {
  /** Held seconds to a full bar (÷ cast/attack speed, × brimFill stat). */
  fillTime: number;
  /** Fill fraction drained per second while not channeling (× brimDecay
   *  stat). Omit = the bar holds between presses. */
  decay?: number;
  /** Fill at/above this fraction stops decaying — the banked plateau. */
  bankAt?: number;
  /** Releases under this fill fizzle: nothing fires, nothing spent. */
  minRelease?: number;
  /** The release drains the bar (default true). */
  spend?: boolean;
  /** A full bar forces the release the instant it fills. */
  autoRelease?: boolean;
  /** Payload power at empty / full (default 0.25 / 1). */
  minScale?: number;
  maxScale?: number;
  /** CURVES shape walking fill → power (default 'linear'). */
  curve?: CurveKind;
}

export interface ChargeSpec {
  /** Seconds to full charge (scaled by effectDuration — the cap is
   *  modifiable by increased/reduced duration). */
  maxTime: number;
  /** Damage multiplier at zero / full charge. */
  minScale?: number;         // default 0.5
  maxScale?: number;         // default 2
  /** Area multiplier at full charge (linear from 1). */
  aoeScaleMax?: number;      // default 1.4
  /** Cone-arc multiplier at ZERO charge, tapering to 1 at full: a tap is
   *  a wide, weak wash; the full gather is the narrow lance (Sunpiercer's
   *  tap-vs-hold duality). */
  arcTaper?: number;
  /** MOVEMENT-speed multiplier at FULL charge, lerped from 1 at zero — the
   *  INVERSE axis (values < 1): the heavier the gather, the slower the
   *  launch (Immolation Rush's laden comet crawls its corridor, cooking
   *  longer). Dash distance holds; only the travel slows. */
  speedAtFull?: number;
}

// --- THE REFLEX FABRIC: presses that pierce commitment -----------------------
// A REFLEX is a muscle-memory action — the flask at the lips mid-incantation.
// Its instant press goes THROUGH the caster's own commitment (a running cast
// bar, a held channel, a dash, swing recovery) and resolves ALONGSIDE it:
// the cast keeps casting, the feet keep dashing, the drink still lands.
// Sources compose like everything else: SkillDef.reflex declares it innately
// (flasks), and the `reflex` STAT grants it from outside — a support gem's
// mods, a passive scoped to a tag, a status. One gate reads both
// (Actor.isReflex); canUse opens the pierced lane; useSkill keeps a pierced
// press from disturbing the body (no facing jerk, no aim restamp, no bar
// conversions, no recovery stamp).

export const REFLEX_CFG = {
  /** Which commitment states stay OPEN to a reflex press. Casting states
   *  are keyed by CastMode; the rest are actor conditions. CHOSEN
   *  commitments default OPEN (an unlisted future cast mode admits the
   *  wrist — set `false` to close one); SUFFERED states (stun) default
   *  CLOSED and must be opened deliberately. Dead is never open. */
  during: {
    cast: true,          // a running one-shot bar — the flagship case
    perfect: true, timed: true, multitude: true,
    channel: true, guard: true, charge: true, overcharge: true,
    concentration: true,
    dash: true,          // mid-dodge sips: the hand knows the way
    useLock: true,       // swing recovery never outranks the wrist
    stun: false,         // a rattled skull fumbles the cap (the one closed door)
  } as Record<string, boolean>,
  /** Seconds between PIERCED reflex presses — the pacing that stands in for
   *  the instant-use recovery a reflex refuses to stamp (a held key drinks
   *  at this cadence, never per-frame). Idle presses pace as before. */
  lock: 0.15,
};

// --- Gating: prerequisites a use must satisfy --------------------------------

/**
 * A GATE — a prerequisite threshold a skill demands before it can fire
 * ("not ready" until met). Carried INNATELY (SkillDef.gate: Phalanx Thrust
 * demands a raised guard) or LEVIED by a support (SupportDef.gate: Embargo
 * demands the charge bank it then spends). Every axis is optional and they
 * AND together; multiple gates (innate + each socketed levy) all apply.
 */
export interface GateSpec {
  /** A banked charge floor: at least `amount` of `id` (checked, not spent —
   *  spending is chargeCost's job). */
  charge?: { id: string; amount: number };
  /** An ACTIVE buff the caster must be wearing (buff id). */
  buff?: string;
  /** A resource floor: current value ≥ amount. */
  resource?: { kind: 'mana' | 'life' | 'es' | 'ward'; amount: number };
  /** A THIRST gate: the pool must be MISSING at least `amount` (default 1)
   *  — or `pct` of its maximum, whichever is LARGER — before the use will
   *  fire: the moot-drink refusal ("a use is a use": a brimming pool never
   *  eats a sip; a pct floor also refuses micro-sips). 'any' is met when
   *  life OR mana is short (the catalyst's either-pool drink). Waived
   *  per-skill by the `thirstless` stat (>0) — the override lane for
   *  builds that drink FOR the on-drink riders and waste the pour. */
  missing?: { kind: 'life' | 'mana' | 'es' | 'any'; amount?: number; pct?: number };
  /** A HELD guard stance — any guard (true), mirroring requiresGuard. */
  guard?: true;
  /** A running TOGGLE (aura or summon contract) by skill id. */
  active?: string;
  /** A RECENT WOUND: usable only within `within` seconds of the caster
   *  last TAKING damage (Reprisal — the counter-blow's license). */
  recentDamage?: { within: number };
  /** A LIVE HOLD (the grab fabric, engine/grab.ts): the caster must be
   *  GRIPPING a body — the throw-grapple's license (Heave without a catch
   *  is mime work). Actor-local like every gate: the HUD, the AI and the
   *  press all read Actor.gripping. */
  holding?: true;
  /** Refusal/HUD note when THIS gate is the unmet one (default 'not ready'
   *  — a flask's thirst gate says 'brimming'). */
  note?: string;
}

/** Every gate a use must clear: the skill's own plus each socketed levy's. */
export function instanceGates(inst: SkillInstance): GateSpec[] {
  const out: GateSpec[] = [];
  const overGate = instanceTreeOver(inst)?.gate;
  const ownGate = overGate === undefined ? inst.def.gate : overGate;
  if (ownGate) out.push(ownGate);
  for (const s of hostSockets(inst)) if (s.def.gate) out.push(s.def.gate);
  return out;
}

/** The charge cost a use answers to: a socketed SPENDER graft (Ravening's
 *  optional feast, Embargo's hard levy) WINS over the skill's innate one —
 *  one spender economy per use. The one exception: a soft spender cannot lift
 *  a hard gate. A host that demands its own bank keeps demanding it, and the
 *  feast rides beside it (instanceSideFeast). */
export function instanceChargeCost(inst: SkillInstance): SkillDef['chargeCost'] {
  const overCc = instanceTreeOver(inst)?.chargeCost;
  const own = overCc === null ? undefined : (overCc ?? inst.def.chargeCost);
  const socketedList = hostSockets(inst).map(s => s.def.chargeCost).filter((c): c is NonNullable<SkillDef['chargeCost']> => !!c);
  if (!socketedList.length) return own;
  const hardSocket = socketedList.find(c => !c.optional);
  if (hardSocket) return hardSocket;
  // A hard host gate or mechanical per-charge count (projectilesPerCharge / repeatsPerCharge,
  // e.g. Gyre Hurl's blades) stays primary while socketed soft feasts ride in instanceSideFeasts;
  // pure damage-economy soft hosts swap to the first socketed soft economy as before.
  if (own && (!own.optional || own.projectilesPerCharge || own.repeatsPerCharge)) return own;
  return socketedList[0];
}

/** All secondary soft spenders riding beside `instanceChargeCost(inst)` (e.g. Slow Brew
 *  or Ravening co-socketed on a hard host, alongside each other, or beside Gyre Hurl). */
export function instanceSideFeasts(inst: SkillInstance): NonNullable<SkillDef['chargeCost']>[] {
  const primary = instanceChargeCost(inst);
  const overCc = instanceTreeOver(inst)?.chargeCost;
  const own = overCc === null ? undefined : (overCc ?? inst.def.chargeCost);
  const out: NonNullable<SkillDef['chargeCost']>[] = [];
  if (own && own !== primary && own.optional && (own.projectilesPerCharge || own.repeatsPerCharge)) out.push(own);
  for (const s of hostSockets(inst)) {
    const cc = s.def.chargeCost;
    if (cc && cc !== primary && cc.optional) out.push(cc);
  }
  return out;
}

/** A soft spender socketed onto a host with a hard gate: it never decides whether
 *  the use may happen, but still devours its own bank when the use does. */
export function instanceSideFeast(inst: SkillInstance): SkillDef['chargeCost'] {
  return instanceSideFeasts(inst)[0];
}

/** THE POOL BANK READ (DamagePoolSpec): the one resolved view of a pool
 *  skill's bank — the same values the cast gate tests (pool id, banked
 *  fuel, `min`), plus the cap folded exactly as World.bankPools folds it
 *  (supports socketed into the pool skill widen ITS bank through the
 *  poolCap query), so a HUD face drawn from this read cannot drift from
 *  the engine's own arithmetic. Null for pool-less instances. */
export function instancePool(inst: SkillInstance): DamagePoolSpec | undefined {
  const base = inst.def.pool;
  if (!base) return undefined;
  const over = instanceTreeOver(inst)?.pool;
  return over ? { ...base, ...over } : base;
}

export function poolReadOf(
  caster: {
    sheet: { get(stat: string, tags?: ReadonlySet<SkillTag>, extra?: readonly Modifier[]): number };
    pools: Map<string, number>;
    venting: Set<string>;
    poolCues?: readonly import('./reserveCues').PoolCueRow[];
  },
  inst: SkillInstance,
): { spec: DamagePoolSpec; banked: number; min: number; cap: number; venting: boolean } | null {
  const pl = instancePool(inst);
  if (!pl) return null;
  // poolCues is a host-derived mirror, including cap/minimum/socket scaling.
  if (caster.poolCues) {
    const row = caster.poolCues.find(r => r.skillId === inst.def.id);
    return row ? { spec: pl, banked: row.banked, min: row.min, cap: row.cap, venting: row.venting } : null;
  }
  const cap = pl.cap * caster.sheet.get('poolCap',
    skillContextTags(inst), instanceMods(inst));
  return {
    spec: pl,
    banked: caster.pools.get(pl.id) ?? 0,
    min: pl.min ?? 1,
    cap,
    venting: caster.venting.has(pl.id),
  };
}

const SINGLE_POOL_DAMAGE_TAG: Record<DamageType, SkillTag[]> = {
  physical: ['physical'],
  fire: ['fire'],
  cold: ['cold'],
  lightning: ['lightning'],
  chaos: ['chaos'],
};

/** poolVentRead owns the existing damage-context fold for BOTH the tick and
 * its footprint. Do not use the bank-cap tag query for damage/radius. */
export function poolVentRead(caster: Pick<import('./actor').Actor, 'sheet'>, inst: SkillInstance): { rate: number; radius: number } | null {
  const pl = instancePool(inst);
  if (!pl || pl.release.mode !== 'vent') return null;
  const tags = skillContextTags(inst.def, SINGLE_POOL_DAMAGE_TAG[pl.damageType]), extra = instanceMods(inst);
  return { rate: pl.release.dps * caster.sheet.get('damage', tags, extra),
    radius: pl.release.radius * caster.sheet.get('aoeRadius', tags, extra) };
}

// --- THE MUNITION CONVERSION (SupportDef.munition) ---------------------------
// Chambered Casting's lane: a socketed gem CONVERTS any bar-cast into an
// AMMUNITION skill — `rounds` manual-reload uses (no trickle, no magazine),
// each cast entirely normal, and the EMPTY press becomes the graft's reload
// skill through the ordinary 'chargesEmpty' conversion. The gem's own mods
// carry the payoff (the whole point of chambering); grantsTags can hand the
// host 'munition' so family gems and passives compose onto it.

/** The reload every munition graft racks with when it names none — an
 *  ordinary noDrop catalog skill (data/skills.ts), swap-able per gem. */
export const DEFAULT_RELOAD_SKILL = 're_energize';

/** The use-charge economy riding an instance: the skill's OWN bank wins (a
 *  native ammunition skill ignores a graft's bank — one economy per slot);
 *  else the first socketed MUNITION CONVERSION banks its rounds. Every
 *  mechanical read (spend, cap, recovery, HUD pips, dry-press refusal)
 *  goes through here so a grafted bank behaves exactly like a native one. */
export function useChargeSupport(inst: SkillInstance, sockets = hostSockets(inst)): SupportInstance | undefined {
  if (inst.def.useCharges) return;
  return sockets.find(s => s.def.munition) ?? sockets.find(s => s.def.useChargeGraft);
}

export function instanceUseCharges(inst: SkillInstance): SkillDef['useCharges'] | undefined {
  if (inst.def.useCharges) return inst.def.useCharges;
  const support = useChargeSupport(inst);
  if (support?.def.munition) return { max: support.def.munition.rounds };
  // GRANTED banks (useChargeGraft — Deep Reserves): the host's own clock
  // picks the shape (see the SupportDef field's doc).
  const g = support?.def.useChargeGraft;
  if (!g) return;
  const still = g.still ? { still: g.still } : {};
  if (g.reserveHaste) {
    const hasCd = inst.def.cooldown > 0 || instanceMods(inst).some(m => m.stat === 'addedCooldown' && m.value > 0);
    return {
      max: g.rounds,
      recharge: g.recharge,
      empower: hasCd ? 0 : g.empower,
      reserveHaste: g.reserveHaste,
      ...still,
    };
  }
  return inst.def.cooldown > 0
    ? { max: g.rounds, magazine: { refill: 1, drip: true }, ...still }
    : { max: g.rounds, recharge: g.recharge, empower: g.empower, ...still };
}

/** The conversion riding an instance: innate SkillDef.convert wins; else a
 *  munition graft converts the EMPTY bank into its reload skill. One face
 *  per slot — first source wins (mirrors instanceChargeCost). */
export function instanceConvert(inst: SkillInstance): ConvertSpec | undefined {
  if (inst.def.convert) {
    const companionBond = companionBondOf(inst);
    return inst.def.convert.when === 'companionsFull' && companionBond.whistle
      ? { ...inst.def.convert, skillId: companionBond.whistle.skillId } : inst.def.convert;
  }
  for (const s of hostSockets(inst)) {
    if (s.def.munition) {
      return { when: 'chargesEmpty', skillId: s.def.munition.reloadSkillId ?? DEFAULT_RELOAD_SKILL };
    }
  }
  return undefined;
}

/** UNLEASH tuning (the seal-banking repeat support): one seal accrues per
 *  `interval` seconds the skill rests, capped by the unleashMax stat. The
 *  executeSkill read and the HUD tics share this one clock. */
export const UNLEASH_CFG = { interval: 1.4 };

/** SHIELD-BASH tuning (GuardBashSpec — the guard stance's release-blow).
 *  One tune point for the whole discipline: the default ARMING LINE every
 *  bash-bearing guard shares unless its spec overrides `threshold`. The
 *  live line is always this (or the override) × the caster's bashFloor
 *  stat, mirrored across the bar by bashInvert — so gems, passives and
 *  affixes move the line without touching any release code, and the HUD
 *  tic follows for free (World.refreshGuardBash is the one resolver). */
export const BASH_CFG = {
  /** Bar fraction at/above which a release converts into the bash
   *  (inverted stances arm at/below the mirrored line, 1 − floor). */
  releaseFloor: 0.25,
  /** THE ARM CLOCK (2026-09-16): held seconds a bash-bearing stance must
   *  stand before its release converts — the quick-fire refusal. Every
   *  bash shares it unless its spec overrides `armTime`; the live clock is
   *  always this (or the override) × the caster's bashArmTime stat,
   *  resolved by World.refreshGuardBash into CastingState.bashArmAt and
   *  read through guardBashReady — the release, the HUD's arm meter and
   *  the AI's hold all fold through that ONE read. The answering family
   *  beyond the stance (charge arrival, leap landing, construct death,
   *  shell drop) has no hold to clock and pays as before; a BREAK is not
   *  a release, so bashOnBreak bursts stay instant. */
  armTime: 1.0,
  /** THE POOLLESS STAND-IN (2026-07-22 — the answering charge/leap):
   *  guard-tagged workings with NO shield pool of their own (a charge's
   *  arrival, a leap's landing) pay the bash from this stand-in pool ×
   *  the caster's guardStrength fold, through the same mult × bashPower
   *  pipe a stance pays. A typical guard's shieldLife — tune freely. */
  poollessShield: 70,
};

/** GUARDED CASTING tuning (the DELIBERATE cast-while-guarding lane —
 *  SupportDef.guardCast). The gem data references these so the whole
 *  bruiser-spellsword trade retunes from one place: the imposed clock is
 *  the price of an explicit, aimed cast from behind a raised shield.
 *  (The automated lane is the guardBeat trigger — TRIGGER_CFG.) */
export const GUARD_CAST_CFG = {
  /** Cooldown the gem imposes on its host (mod 'addedCooldown', still
   *  reducible by cooldownRecovery — the austerity precedent). */
  gatedCooldown: 4,
  /** Per gem level beyond 1: the clock buys down. */
  gatedCooldownPerLevel: -0.25,
  /** The reward side — the shielded cast lands harder ('more' damage):
   *  deliberate, scheduled spellwork should feel like a finisher. */
  moreDamage: 0.2,
} as const;

// --- Targeting: restricting a skill to specific targets ----------------------

export interface TargetingSpec {
  target: 'enemy' | 'corpse' | 'minion' | 'ally';
  /** The target must carry one of these statuses (Expunge: poison;
   *  Flash Freeze: chill OR frozen). String or any-of list. */
  requiresStatus?: string | string[];
  /** The target's DEF must carry one of these taxonomy tags
   *  (MonsterDef.tags — Tame reads only 'beast'-kinded bodies). The
   *  greying gate follows for free: aiming at anything else, the skill
   *  simply finds no target. */
  requiresMonsterTags?: string[];
  /** Consume the required status on use, converting its remaining damage
   *  into an immediate flat hit (Eviscerate). */
  consumesStatus?: boolean;
  /** Corpse targets are consumed by default; set false to leave them. */
  consumesCorpse?: boolean;
  /** PLURAL APPETITE (the wagon fabric): a corpse find gathers up to
   *  1 + the caster's `corpseBatch` stat bodies per cast. Consumers eat the
   *  pile — corpseLifeDamage fuel SUMS, the footprint widens and effect
   *  durations stretch per extra body (CORPSE_CFG.batch) — corpse summons
   *  raise one minion per body (free roster slots only), and Sacrificial
   *  Rites tops up a short load from your minions. Leave unset on skills
   *  whose effect cannot scale with the haul (Corpse Shift: one destination
   *  regardless of load — extra bodies would be waste, so it never takes
   *  them). */
  plural?: boolean;
  /** Max distance from the caster to the target. */
  castRange: number;
  /** Search radius around the aim point (default 70). */
  searchRadius?: number;
  /** When nothing valid is found: fail the cast, fall back to the caster
   *  (Dark Pact centers on yourself if no minion is targeted), or proceed
   *  UNTARGETED at the pressed aim ('aim' — the movement-graft escape
   *  valve: Closing Instinct must never refuse to dash on an empty field). */
  fallback?: 'fail' | 'self' | 'aim';
  /** Fraction of a corpse's max life added as flat fire damage. */
  corpseLifeDamage?: number;
  /** DEVOUR (Corpse Feast): fractions of each CONSUMED corpse's max life
   *  returned to the caster as life and/or mana — summed over a plural
   *  feast, paid through the one restore path (healBy / capped mana). */
  corpseLifeRestore?: { life?: number; mana?: number };
  /** Drains this fraction of the target's current life on use (Dark Pact). */
  drainsTargetLife?: number;
}

/** Roll a CountSpec, applying a flat bonus to both bounds of a range. */
export function rollCount(spec: CountSpec | undefined, bonus: number): number {
  if (spec === undefined) return Math.max(0, 1 + bonus);
  if (typeof spec === 'number') return Math.max(0, spec + bonus);
  const lo = spec[0] + bonus, hi = spec[1] + bonus;
  return Math.max(0, lo + Math.floor(Math.random() * (hi - lo + 1)));
}

// --- Effects: what happens when the delivery connects ----------------------

/** Deals the skill's computed damage to each target hit. */
export interface DamageEffect { type: 'damage'; }

/** Chance to apply a status ailment to targets hit. */
export interface StatusEffect {
  type: 'status';
  /** Applied by a landed hit even when the casting origin is self. */
  hitOnly?: boolean;
  status: string;         // id in STATUS_DEFS
  chance: number;         // 0..1, before the caster's statusChance stat
  /** For DoTs: fraction of the hit's damage dealt per second. For others, potency. */
  magnitude?: number;
  /** FIXED duration in seconds, bypassing the status's default AND the
   *  caster's effectDuration — the unscalable freeze (Flash Freeze). */
  durationOverride?: number;
}

/** Grants the caster a temporary named bundle of modifiers. */
export interface BuffEffect {
  buffLook?: import('../data/buffLooks').BuffLook;
  /** Consumable skill buffs default to their granting slot's magazine. A
   * missing slot or stored material always falls back to the shared buff bar. */
  buffHud?: 'skill' | 'strip';
  /** Resolved trigger and contributing tree grants, copied with the worn buff. */
  buffGrant?: { proc: string; nodes?: string[] };
  /** Contributing socket identities captured at grant time, including grants on a companion. */
  supportSources?: string[];
  skillTreeGrants?: string[];
  /** Originating skill face, copied at application for HUD attribution only. */
  sourceSkill?: import('./buffSource').BuffSkillSource;
  /** Stored payload body/HUD material. Consumable buffs inherit a profile;
   * other buffs opt in. False hides only this supplementary presentation. */
  storedCue?: import('../data/procCues').ProcCueSpec | false;
  /** Player-facing name for dynamically scoped buffs such as companion bonds. */
  label?: string;
  type: 'buff';
  id: string;             // buffs with the same id refresh instead of stacking...
  duration: number;
  mods: Modifier[];
  maxStacks?: number;     // ...unless maxStacks > 1
  /** Stack CLOCKS: 'shared' (default) — any application refreshes the
   *  WHOLE pile's timer (Carve: keep swinging or lose it all at once);
   *  'independent' — every stack lives and dies on its OWN clock (Deep
   *  Carve: no refreshes, only additions; old cuts close as new ones open). */
  stackTimers?: 'shared' | 'independent';
  /** Grant this many stacks per application instead of one (clamped to
   *  maxStacks) — how an imbuement loads its whole magazine in one press. */
  stacksOnApply?: number;
  /** THE GAUGE's stack lane (engine/gauge.ts): stacks granted PER UNIT of
   *  the pressing use's gauge POWER (rounded, at least 1 while any power
   *  stands; clamped to maxStacks) — a half-full press wears half the
   *  stacks, an overflow press more than the full. A gauge-less skill
   *  reads power 1 (exactly `powerStacks`). Outranks stacksOnApply. */
  powerStacks?: number;
  /** Recipient: default 'caster'; 'minions' = every living minion of the
   *  caster (the generic minion-war-cry seam — Convocation's mend). */
  affects?: 'caster' | 'minions' | 'allies' | 'target';
  /** Nearby allies include the caster; same team and story, no constructs. */
  radius?: number;
  /** ALL stacks are stripped when the bearer takes a LANDED hit (DoT ticks
   *  never wipe) — Tempo-style fragility as a buff's cost. */
  clearOnHit?: true;
  /** AMMUNITION (imbuements): each completed REAL use of a skill matching
   *  ANY of these tags (omit = every skill) spends one stack; at zero the
   *  buff ends. Give the buff tag-filtered mods over the same tags and you
   *  have "the next X uses are imbued". NOTE: the granting skill's own tags
   *  must NOT match, or the grant press eats its first round. */
  consumeOnUse?: { tags?: SkillTag[] };
  /** THE CONSUMABLE BUFF (the talent fabric, docs/engine/talents.md —
   *  consumeOnUse generalized to every event the ledger stamps): each
   *  matching event spends one stack, and the last stack ends the buff.
   *  'use' = a completed real use (consumeOnUse's exact law); 'hit' /
   *  'crit' / 'kill' = the bearer LANDS one; 'hurt' = the bearer TAKES a
   *  landed hit; 'block' / 'evade' = the bearer makes one. `tags` gates on
   *  the skill involved (ANY-match, like consumeOnUse); `skills` on its id.
   *  Give the buff mods scoped to the same tags and you have "your next
   *  two melee hits deal 50% more", "the next spell you cast is free", or
   *  "after being struck, your next attack strikes twice" — each one buff.
   *  The event spends AFTER the hit it empowered has resolved, so the
   *  buff's own mods always reach the blow that consumes it. */
  consumeOn?: {
    on: 'use' | 'hit' | 'crit' | 'kill' | 'hurt' | 'block' | 'evade';
    tags?: SkillTag[];
    skills?: string[];
  };
  /** NEXT-HIT RIDER: the bearer's next landed hit(s) carry a payload —
   *  one stack spent per landed hit. Because buffs land on ALLIES and
   *  MINIONS too (affects: 'minions' / targeted deliveries), "bless the
   *  Amalgam so its next blow poisons hugely" is one buff. */
  nextHit?: NextHitRider;
  /** POWER-SCALED: every mod value multiplies by the use's power mult —
   *  a brim release at 40% fill grants 40%-strength blessing (Surgewind's
   *  gathered stride). Opt-in so ordinary buffs never wobble with damage
   *  multipliers. */
  powerScaled?: true;
  /** LIFE BOND (the Chloromancer shape): applying this buff to an ALLY
   *  bonds the CASTER to them — a share of the caster's damage dealt
   *  (their bondShare stat × the striking skill's bondFeed) flows to the
   *  bonded as healing while the buff holds. One bond per caster. */
  bond?: true;
}

/** The payload a NEXT-HIT buff loads onto the bearer's landed hits. All
 *  three lanes are optional and compose; each landed hit spends ONE stack.
 *  Golden rules: the status fires at its caster-less BASELINE (× the
 *  bearer's potency crank) and addedDamage is mitigated like any typed
 *  source — a rider can never double-dip the carrying hit's roll. */
export interface NextHitRider {
  /** Only hits carrying ALL these tags consume/fire the rider (omit = any). */
  tags?: SkillTag[];
  /** Apply this status to the victim (baseline dps × statusScale × potency). */
  status?: string;
  statusScale?: number;
  /** Extra typed damage landed alongside the hit (mitigated normally). */
  addedDamage?: Partial<Record<DamageType, number>>;
  /** Execute a registered proc's payload at the victim (depth rules apply). */
  procId?: string;
}

/** Move one living device of the exact meta host; never remint or refund it. */
export interface RelocateConstructEffect {
  type: 'relocateConstruct';
  radius: number;
}

/** Teleport every MOBILE minion to an even ring at the caster (Convocation).
 *  Anchored things stay put: constructs, totems, the anchored, the mid-leap. */
export interface RecallMinionsEffect {
  type: 'recallMinions';
  /** Ring radius (default caster.radius + 34). */
  radius?: number;
}

/** COMMAND recipients onto the AIM POINT (the order fabric): each is put
 *  UNDER a standing order (ai.ts COMMAND_KINDS drives it) — they drop their
 *  current agenda (a cast in flight resolves first), march on the mark, and
 *  do what the kind says until it's fulfilled or expires. Point AT a foe
 *  and the order PINS that foe (focus fire). WHO answers, HOW LONG, and how
 *  hard the bark lands are all data — and every recipient rolls its brain's
 *  `obedience` (default 1: a summoned court obeys utterly; an unruly pack
 *  only in part — the enemy-warcaller lever). */
export interface CommandMinionsEffect {
  type: 'commandMinions';
  /** Command KIND from the open registry (default 'assault': march and kill
   *  whatever holds the mark; 'hold': stand the mark until expiry). */
  command?: string;
  /** Seconds the order stands (default COMMAND_CFG.duration). */
  duration?: number;
  /** WHO takes the order: the caster's summoned court ('minions', default),
   *  its SQUAD — stamped squadmates plus same-faction kin in earshot, the
   *  enemy-commander lever ('squad') — or 'both'. */
  affects?: 'minions' | 'squad' | 'both';
  /** Only recipients within this range of the caster hear it (default:
   *  minions always hear; squads default to COMMAND_CFG.earshot). */
  radius?: number;
  /** DISCIPLINE pressure added to every recipient's obedience roll — a
   *  drill-sergeant's bark lands where a whimper wouldn't. Stacks with the
   *  caster's commandDiscipline stat. */
  discipline?: number;
  /** Engagement radius around the MARK (default COMMAND_CFG.markRadius). */
  markRadius?: number;
}

/** THE TAMING (the Hunter archetype's bond): a target-delivery cast that
 *  CLAIMS instead of harming. Success converts the struck creature into
 *  the caster's COMPANION (World.tameCompanion: player-side, downs instead
 *  of dying, revived by lingering allies or the whistle). Restricted by
 *  TAXONOMY (MonsterDef.tags — 'beast' for the classic bond), never by def
 *  id; rares/bosses refuse unless the effect opens them. ONE companion per
 *  skill INSTANCE — the bond, not the character, holds the leash. */
export interface TameEffect {
  type: 'tame';
  /** Taxonomy tags that may be claimed (any match qualifies). */
  tags: string[];
  /** Also allow RARE-rarity bodies (default false; bosses never). */
  allowRares?: boolean;
  /** At or below this life fraction the claim is CERTAIN (`maxLifeFrac` is
   *  the legacy alias). Above it the beast's own will contests: the chance
   *  climbs linearly from `wildChance` at full life to certainty at the
   *  threshold. Omit both = any state claims outright. */
  sureBelow?: number;
  maxLifeFrac?: number;
  /** Claim chance against a FULL-life target (the sneak-tame lever — the
   *  Tamer opens without drawing blood). 0/omitted = hard refusal above
   *  the threshold (the old weaken-it-first gate). */
  wildChance?: number;
  /** Bond UNITS this skill may hold (default 1). Both tryTame's refusal
   *  and the 'companionsFull' conversion rule read it — a 4-slot kennel
   *  converts to the Whistle only when all four bonds are held. */
  slots?: number;
}

/** Fabric-wide TAME dials. `claimParts`: runtime TACK stamped onto a freshly
 *  claimed companion (Actor.extraParts — the collar that says KEPT, visible
 *  on any body, replicated to co-op clients). Data: swap the parts, restyle
 *  every claim in the game. */
export const TAME_CFG = {
  claimParts: [{ kind: 'collar' }] as PartSpec[],
};

/** TAME-CLAIM adjustments a support grafts onto a taming skill (see
 *  SupportDef.tameMod — Gentling Hand widens the claim, Beast Master adds a
 *  bond slot). ADDITIVE across sockets; every term lands on the authored
 *  TameEffect at read time, so the skill's own data stays the identity. */
export interface TameModSpec {
  /** Raises the certain-claim life threshold (0.5 → 0.65 tames earlier). */
  sureBelowAdd?: number;
  /** Raises the full-life sneak-tame chance. */
  wildChanceAdd?: number;
  /** Extra bond UNITS the host may hold (the kennel grows). */
  slotsAdd?: number;
  /** Opens RARE-rarity bodies to the claim (bosses stay refused). */
  allowRares?: boolean;
}

/** THE WHISTLE (the tame skill's meta payload): the keeper's recall — the
 *  bonded companion is pulled to the caster's side, revived if downed, and
 *  healed to full. Scoped by hostSkillId to the whistling skill's own bond.
 *  A whistle with no companion refunds its cooldown (never a wasted bark). */
export interface WhistleCompanionEffect {
  type: 'whistleCompanion';
}

/** THE STANCE SHIFT (the tame skill's META payload — engine/companionStances.ts):
 *  the keeper's standing conduct for the pressing skill's bond walks one step
 *  along the stance cycle (or lands on `stance` when named). Scoped by
 *  hostSkillId to the shifting skill's own bond; a bar-cast shift (no host)
 *  shifts every bond the keeper holds. A seatless caster has no standing
 *  conduct to keep — the press refunds itself (the whistle rule). */
export interface CompanionStanceEffect {
  type: 'companionStance';
  /** Land on this stance id instead of cycling (a future fixed-stance art). */
  stance?: string;
}

/** THE RELOAD (the ammunition economy's refill): pours rounds back into
 *  use-charge banks (SkillDef.useCharges). scope 'host' (default) reaches
 *  the skill this press was MINTED FOR (hostSkillId — the empty gun whose
 *  'chargesEmpty' convert or meta produced it), falling back to the skill's
 *  own bank when it carries one; 'all' tops up EVERY equipped bank (the
 *  bandolier sweep). `amount` is rounds per RESOLUTION (omit = fill to the
 *  cap) — so a channel-mode reload with amount 1 loads shell by shell,
 *  releasable early with a part-filled drum (a topped drum releases the
 *  channel itself). A host refill also WIPES the host's running cooldown
 *  (the ACTIVE reload beats the magazine's lazy clock), and a rack with
 *  nothing to load refunds this skill's own cooldown (whistle rule). */
export interface RestoreSkillChargesEffect {
  type: 'restoreSkillCharges';
  amount?: number;
  /** 'host' (default) = the pressed skill's own bank; 'all' = every
   *  equipped bank (the bandolier); 'still' = THE PATIENT BANKS only — every
   *  equipped bank wearing useCharges.still (THE SCALD KIT K2: Head of
   *  Steam's channel feeds the PRESSURE family's banks and nothing else —
   *  flasks and guns keep their own clocks). */
  scope?: 'host' | 'all' | 'still';
}

/** MIMIC SELECTION (engine/mimic.ts): step the caster's selected captured
 *  art through the bank (the mimic slot's meta press — 'Next form'), or
 *  jump to an explicit skill id. Rides the meta machinery like every
 *  payload; a bank with nothing in it steps quietly to nowhere. */
export interface MimicSelectEffect {
  type: 'mimicSelect';
  /** Cycle distance through the live bank (default +1). */
  step?: number;
  /** Jump straight to this captured skill id instead of stepping. */
  sid?: string;
}

/** CHRONO (#19): shaves every OTHER learned skill's running cooldown —
 *  flat seconds and/or a fraction of what remains. Never its own (the
 *  clock that winds others can't wind itself). */
export interface ReduceCooldownsEffect {
  type: 'reduceCooldowns';
  seconds?: number;
  fraction?: number;
}

/** PAY DOWN THE LEDGER (Absolution): bleed the HOST toggle's banked
 *  balance by a flat amount and/or a fraction — the long-cooldown release
 *  that turns deferral into investment instead of a time bomb. Rides the
 *  meta machinery (inst.hostSkillId names the account). */
export interface PayLedgerEffect {
  type: 'payLedger';
  flat?: number;
  pct?: number;
}

/** ORDER THE PACK (Skeletal Strike / the Harvester's Reap): every living
 *  minion of the HOST skill EXECUTES a catalog skill — at the caster's aim
 *  point ('aim': the pack lunges where you point) or each at its own
 *  nearest enemy ('enemy': the pack picks its prey). The host is the meta
 *  chain's owner (SkillInstance.hostSkillId, stamped when the payload is
 *  minted); a payload cast outside any chain orders EVERY minion. */
export interface MinionCastEffect {
  type: 'minionCast';
  skillId: string;
  at?: 'aim' | 'enemy';
  /** 'enemy' target-acquisition radius around each minion (default 340). */
  range?: number;
}

/** Pushes targets away from the impact point. Pushes are IMPULSES on a
 *  decaying velocity, so overlapping blasts batter rather than teleport.
 *  mode 'buffet' shoves in a RANDOM direction instead of away — battered
 *  around inside the storm, not ejected from it (Gale; the knockBuffet
 *  stat converts any knockback the same way). */
export interface KnockbackEffect { type: 'knockback'; strength: number; mode?: 'shove' | 'buffet'; }

/** GET OVER HERE: yanks the struck target to the caster's feet — the pull
 *  is a real impulse through the push physics, so it respects collision
 *  (and rolls collision procs — a Crushing Impact chain hurts twice).
 *  `stun` extends a stun across the drag (× the base stun duration). */
export interface PullEffect { type: 'pull'; stun?: number; }

/** THE SEIZE (the grab fabric, engine/grab.ts): a landed hit tries to
 *  establish a HOLD on the struck body — carry/drag/pin/swallow per the
 *  spec's verb, gated by the mass law, policy tiers, and the break grace.
 *  A refused seize is quiet on monsters and a failNote on the local hero
 *  (the mass gate teaching its own lesson). Any skill in the one pipeline
 *  may carry it — player grapples and monster maws are the same row. */
export interface GrabSeizeEffect { type: 'grabSeize'; grab: GrabSpec; }

/** THE THROW (the grab fabric): releases the caster's CURRENT hold as a
 *  directed impulse through pushActor — shove authority, wall-impact
 *  wounds, the bowling lane and pit swallows all fold in from the mass
 *  fabric, kill credit intact. Aims at the cast's aim point (a monster's
 *  aim is its AI target). `damageMult` re-rolls the skill's damage against
 *  the thrown body itself on release (the send-off blow); the impulse
 *  scales with the caster's shoveAuthority inside pushActor as ever.
 *  Gate the carrying skill with `gate: { holding: true }` so the press
 *  refuses honestly when nothing is held. `handoff` is THE FRIENDLY CATCH
 *  (engine/grab.ts GrabHandoffSpec): offer the catch to an eligible kin
 *  holder first — the pair re-points and REELS, no flight, no send-off
 *  blow — falling back to the ordinary launch when none stands. */
export interface GrabThrowEffect {
  type: 'grabThrow'; impulse: number; damageMult?: number;
  handoff?: GrabHandoffSpec;
}

/** Leaves a lingering damage zone at the impact point (Expunge's cloud). */
export interface SpawnZoneEffect {
  type: 'spawnZone';
  radius: number;
  duration: number;
  tickInterval?: number;
  /** Damage scale of zone ticks relative to the skill (default 0.5). */
  damageScale?: number;
}

/** Grants the caster a named charge (combo resource) once per use. */
export interface GainChargeEffect {
  type: 'gainCharge';
  charge: string;
  amount: number;
  max: number;
}

/** UNLEASH a banked charge: the count burns down at `perSec`, and while
 *  the drain runs the charge CANNOT be gained — a one-way valve. Pair with
 *  a ChargeDef whose perCharge mods ARE the high (Bloodlust: the buff
 *  weakens smoothly as the bank empties, and nothing can stall it). */
export interface DrainChargeEffect {
  type: 'drainCharge';
  charge: string;
  perSec: number;
}

/**
 * Grants an ABSORPTION shield: temporary points eaten before everything
 * else (energy shield, mana shield, life). A proactive heal that buffers
 * for the big hit. Applies to whoever the delivery touches (self / allies).
 */
export interface AbsorbEffect {
  type: 'absorb';
  amount: number;
  /** Seconds before an unspent pool evaporates (scaled by effectDuration). */
  duration: number;
}

/** Leaves real TERRAIN at the impact/cast point for a while (Shatterstep's
 *  ice patch). Terrain rules apply in full — slippery is slippery. */
export interface TerrainEffect {
  type: 'terrain';
  kind: 'ice' | 'mud' | 'bog' | 'swamp' | 'water';
  radius: number;
  duration: number;
}

/** CONJURES A CLOUD at the resolution origin (World.conjureCloud — the
 *  flux fabric's second half), and a called cloud is TWO honest things at
 *  once. The WALKABLE half: standable ground called into being over any
 *  conjurable void (sky-gaps, flux basins, melted causeways) — it frays
 *  through its last seconds and lets go, and whichever vertical fabric
 *  governs the cells routes the fall; over solid land this half fizzles
 *  free (nothing to stand ON that wasn't already there). The PRESENCE
 *  half: the cloud itself stands wherever it was called — drawn vapor,
 *  granting `grants` to whoever keeps inside it (the fog idiom; the
 *  caster's supports may add rider grants via data/conjury.ts) — so the
 *  same cast is a bridge over the hungry sky and a DOMAIN over honest
 *  dirt. Radius scales with area mods, duration with effectDuration. */
export interface ConjureEffect {
  type: 'conjure';
  radius: number;
  duration: number;
  /** Gifts the standing cloud grants its occupants (side-filtered,
   *  refresh-while-inside). Rider stats (CONJURE_RIDERS) add to these. */
  grants?: readonly ConjureGrant[];
  /** The cloud HEELS the caster (Own Sky): it rides at their knees,
   *  paving a continuous stride beneath them over conjurable void, and
   *  disperses if they fall. One heel per caster — recasts renew it. */
  follow?: true;
  /** CAUSEWAY: pave a ROAD of discs from the caster's feet to the aim
   *  point (spacing/cap in CONJURE_CFG) instead of one disc — a bridge
   *  laid in a single cast, a wind-lane the length of the party. */
  line?: true;
  /** Render tint for this skill's clouds (VIS_CFG.flux.conjure default). */
  look?: string;
}

/** PLANTS A LIGHTWELL (engine/lightwells.ts) at the resolution point — a
 *  registered pooled light-source doodad the survival fabric runs: it feeds
 *  the LIGHT meter of every resident in its glow, drains per resident, dims
 *  as it spends, and gutters out at zero. The pool scales with the caster's
 *  effectDuration and the glow's reach with area mods (via the planted
 *  doodad's radius) — existing duration/area gems work unmodified. */
export interface KindleEffect {
  type: 'kindle';
  /** Lightwell doodad kind (must wear a LIGHTWELLS row + a light spec). */
  kind: string;
}

/** Utility travel uses the same cast pipeline as every other skill. */
export interface TownPortalEffect { type: 'townPortal' }

/** PLANTS A FOG BANK (engine/fog.ts — the scald kit's STEAM family; the
 *  lightwell-planting effect's sibling aimed at the fog fabric): a
 *  REGISTERED FogBankDef kind stood up at the resolution point — ground
 *  deliveries at the target, everything else where the skill resolved —
 *  with `radius` × area mods as its reach and `duration` × effectDuration
 *  as its life; a planted bank is MORTAL (it dissipates at life's end, never
 *  re-gathers). What the bank DOES is the kind's own row: its grants, its
 *  color, and — for steam — `occludesSight` (eyes stop at the white through
 *  the one castRay 'sight' ride: ranged kin lose the lock, the hunter
 *  inside strikes out of it). */
export interface VentEffect {
  type: 'vent';
  /** FOG_BANKS id (validated at boot — a vent must name a registered bank). */
  bank: string;
  /** Reach (world units) before area modifiers. */
  radius: number;
  /** Life (seconds) before effectDuration modifiers. */
  duration: number;
}

/** RUPTURES A BANKED STATUS (THE RUPTURE LAW — the scald kit; StatusDef.bank):
 *  on each target hit, consume `fraction` (0..1) of the target's banked
 *  instance of `status` and deal it NOW as a burst of that status's own
 *  element — the remaining banked DoT (dps × stacks × seconds left) × the
 *  fraction × `mul` — mitigated like any typed blow, credited to the
 *  rupturer (kills included). Never over-consumes: the burst is a share of
 *  what stands, the instance keeps the rest (a full fraction expunges it),
 *  and a target with no bank takes nothing extra. Generic: any banked
 *  status may be spent this way (the afflictionYield / detonate grammars'
 *  kin). Monsters wear it first (the scald lancer's charged throw); the
 *  player's payoff verb is the kit's second movement. */
export interface RuptureEffect {
  type: 'rupture';
  status: string;
  fraction: number;
  /** Burst multiplier on the consumed share (default 1). */
  mul?: number;
}

/** POURS A SWARM (engine/lite.ts — THE LITE TIER): pool bodies of a lite
 *  kind called into being at the resolution point. The wave verb of the
 *  colony fabric: a nest VENTS defenders when foes close, a shepherd calls
 *  the tide mid-fight, a lobbed pod bursts into mites where it lands
 *  (projectile delivery resolves at impact). A caster who anchors a colony
 *  of the same kind pours INTO its pocket — the vent counts toward the
 *  collective's cap. Bodies are rows, not Actors: near-zero cost at any
 *  count (docs/engine/lite.md). */
/** A PLANTED LURE (World.setLure — the beacon fabric's bait lane): a false
 *  attraction at the resolution point for `sec` seconds. Draws only the
 *  UNAWARE (idle, enemy-team, non-passive bodies — ambient critters
 *  included: moths to the light) toward the point at a mill-around
 *  standoff; it never overrides combat, orders, or fear. Ground/point
 *  deliveries plant where the skill resolves; projectile deliveries plant
 *  at the flight's end — bait you can throw. The false sovereign's
 *  mimic-flash and the player's lure lantern are the debut wearers. */
export interface LureEffect {
  type: 'lure';
  /** Pull radius (world units). */
  radius: number;
  /** How long the lure stands. */
  sec: number;
  /** Approach pace fraction while drawn (default 0.5 — the beacon's). */
  pace?: number;
  /** Milling standoff at the light (default 90). */
  standoff?: number;
}

export interface LitePourEffect {
  type: 'litePour';
  /** The poured kind — must itself opt into MonsterDef.lite (validator). */
  monsterId: string;
  count: [number, number];
  /** Scatter radius around the resolution point (default LITE_CFG.pour.scatter). */
  scatter?: number;
  /** The bodies are OWNED by the caster (they ring their keeper like a
   *  gathered cloud) instead of wild. Wild is the nest's idiom; owned is
   *  the bodyguard veil's. */
  owned?: boolean;
}

/** Restores a resource immediately (Power Surge, resource orbs). Poise
 *  restores flow through gainPoise — they feed a broken bar's recovery
 *  climb and may crest past max into poiseOvercharge headroom. */
export interface RestoreEffect {
  type: 'restore';
  resource: 'life' | 'mana' | 'es' | 'poise';
  amount: number;
  /** ES restores can also kick the recharge off immediately —
   *  the autonomous-recharge seam (a skill that STARTS the flow). */
  resetEsDelay?: boolean;
}

/**
 * A HEAL — the healer archetype's damage effect. Scaled by the caster's
 * healPower (tag-filtered — the healer's damage stat) and gated by the
 * target's healTaken. Who receives it follows the delivery: self → the
 * caster; an ally-targeted skill → the resolved ally; nova/cone/melee/
 * ground → every ALLY inside the same geometry (heal-and-harm skills
 * damage the enemies and mend the allies in ONE swing); lingering zones →
 * allies inside, per tick (consecrations). Bounces ride `chain` + the
 * chainCount stat: each hop finds the most WOUNDED untouched ally nearby
 * at 75% falloff — Chaining on a heal IS a chain-heal.
 */
export interface HealEffect {
  type: 'heal';
  /** Flat healing. */
  amount?: number;
  /** Plus this fraction of the TARGET's maximum life. */
  pctMax?: number;
  /** The caster mends everyone BUT themself (the paladin's burden). */
  excludeCaster?: boolean;
  /** Innate bounce count (adds to the chainCount stat). */
  chain?: number;
}

/** Strip harmful statuses from allied targets (never beneficial ones) —
 *  newest afflictions first. Rides the same recipient rules as heals. */
export interface CleanseEffect {
  type: 'cleanse';
  /** Afflictions stripped per application (default 2). */
  count?: number;
}

/** THE FORM-DROP: the caster strips ONE NAMED status from ITSELF at cast —
 *  beneficial or not (cleanse only strips afflictions from allies) — via the
 *  deliberate dispel lane (Actor.endStatus: no expiry side-effects). Wings
 *  fold at the stoop (the murmuration's dive sheds `aloft`), a stance ends
 *  on its follow-through. Delivery-agnostic: whatever the skill throws, the
 *  shed is the caster's own. */
export interface ShedEffect {
  type: 'shed';
  status: string;
}

/** IRON WARD (#34): while it holds, the bearer takes `reduce` LESS damage
 *  and BANKS what still lands (to `cap`); when the ward ends, the bank
 *  DETONATES around them as physical damage × ratio. Pain, with interest. */
export interface IronWardEffect {
  type: 'ironWard';
  duration: number;
  /** MORE damage-taken reduction while warded (0.25 = 25% less). */
  reduce: number;
  /** Fraction of the banked damage detonated at expiry. */
  ratio: number;
  cap: number;
  radius: number;
}

/** TRANSGRESSION (#26): pressed MID-GUARD, converts a fraction of current
 *  mana into bonus shield health on the held stance — past its maximum.
 *  The uber-shield, bought with the blue bar. */
export interface GuardSurgeEffect {
  type: 'guardSurge';
  manaFraction: number;
  /** Shield points per point of mana spent. */
  ratio: number;
  /** Optional standalone ward; the life cap is applied before absorb power. */
  unguarded?: { duration: number; capLife: number };
}

/** Restores a resource OVER TIME — the flask drink. Two spend PHILOSOPHIES
 *  share this one entry, chosen by the host's chargeCost:
 *   - amount: 1 (the fount sip): every drink pours the SAME fixed draught
 *     and the bank is ammunition — detached from count, PoE-style;
 *   - amount: 'all' + perCharge (the gulp): a fuller fount pours longer —
 *     the scale-with-bank lever for skills that WANT count to matter.
 *  Scaling levers, all composable: amountPerLevel grows the pour with the
 *  gem, amountPctMax cuts it from the pool's ceiling, and the drinker's
 *  restorePower / restorePctMax stats reach every stream (tag-filtered —
 *  'flask' investment is an ordinary modifier). Streams stack; life flows
 *  through healBy (seared wounds slow the flask too). */
export interface RestoreOverTimeEffect {
  /** Material for actual landed ticks (including overmend); false silences it. */
  feedingCue?: import('../data/feedingCues').FeedingCueSpec | false;
  type: 'restoreOverTime';
  resource: 'life' | 'mana' | 'es';
  /** Total restored across the stream (× perCharge count when set). */
  amount: number;
  /** Flat growth per EFFECTIVE skill level past 1 (over-cap levels count —
   *  investment gems deepen the draught like any other skill). */
  amountPerLevel?: number;
  /** Fraction of the drinker's MAXIMUM pool added to the total (0.05 =
   *  +5% of max per drink) — the percent lever, per skill. */
  amountPctMax?: number;
  /** POUR LANE (2026-08-08, the two-stream sip): 'surge' is the adrenaline
   *  slug — % of max over a blink, a FIXED FLOOR that never grows with gem
   *  level and reads ONLY its authored amountPctMax + the pourPct_surge
   *  stat (the drinker's restorePctMax deliberately skips it: THE
   *  ONCE-PER-DRINK LAW — the percent lever folds once per SIP, into the
   *  settle, never per stream). 'settle' is the slow mend behind it — the
   *  flat + amountPerLevel lane, wearing restorePctMax + pourPct_settle.
   *  Each labeled lane is additionally scaled by its own pourPower_<lane>
   *  beside the whole-pour restorePower. Unlabeled streams read exactly as
   *  before (restorePctMax folds in, no lane dials); labeling a lane is
   *  also what opens the pour:<lane> socket mechanisms. */
  lane?: 'surge' | 'settle';
  /** Seconds the stream runs (× effectDuration). */
  duration: number;
  /** Multiply the total by the charges this use consumed. */
  perCharge?: boolean;
}

/** Grants WARD — the decaying shield pool (soaked before everything, held
 *  down only by its own decay; see the wardDecay/wardGain stats). Applies
 *  to whoever the delivery touches (self / allies). `perCharge` scales
 *  with charges consumed; `onHit` pays the CASTER per landed hit instead
 *  (Soul Glut: every soul devoured is a fragment of shell). */
export interface WardEffect {
  type: 'ward';
  amount: number;
  perCharge?: boolean;
  onHit?: true;
}

/** SIPHON ORB (Siphon Strike / Siphon Blood): each landed top-level hit
 *  knocks loose a resource orb that HOMES back to the caster — sustain
 *  with travel time, dodgeable by walking away from your own blood. */
export interface SiphonOrbEffect {
  type: 'siphonOrb';
  resource: 'life' | 'mana' | 'es';
  amount: number;
}

/** SELF-DESTRUCT's order: every HARD-RESUMMONABLE minion (never contract
 *  bodies, never constructs) charges the nearest foe and DETONATES for
 *  `fraction` of its max life. The deaths are real — Martyrdom applies. */
export interface DetonateMinionsEffect {
  type: 'detonateMinions';
  fraction: number;
}

/** EXHUME: raise `count` fresh corpses of `monsterId` from the ground at
 *  the aim — on-demand fuel for detonation, offering and revival skills. */
export interface SpawnCorpseEffect {
  type: 'spawnCorpse';
  monsterId: string;
  count: number;
}

/** GATHER THE DEAD: every corpse within `radius` of the aim (× area
 *  modifiers; the corpseBatch stat widens the sweep — the wagon hauls from
 *  farther afield) steps to the mark and piles TIGHT, inside a single
 *  corpse-find's reach. Nothing is consumed; the dead only walk a little.
 *  The pile-maker for detonations, offerings, and the wagon itself. */
export interface DragCorpsesEffect {
  type: 'dragCorpses';
  radius: number;
}

/** SHATTERRITE: destroy the caster's own TOTEM-FAMILY constructs — each
 *  bursts for `fraction` of its max life as physical around itself. The
 *  totem-into-mine conversion, as a meta-payload. */
export interface ShatterConstructsEffect {
  type: 'shatterConstructs';
  fraction: number;
  radius: number;
}

// --- STATUS PUPPETEERING (the condition-necromancer arteries) ----------------
// Three verbs over ONE transplant seam (world.transplantStatus): SPREAD
// copies what rides a struck victim onto its neighbors; SIPHON pulls
// afflictions off nearby actors ONTO the caster (the martyr's draw);
// TRANSFUSE pours everything the caster carries onto a target (the vessel
// empties). Strength and duration are knobs on every hand-off — full or
// partial power, remaining or refreshed clocks — so the puppeteer chooses
// how much of each affliction survives the exchange.

export interface SpreadStatusEffect {
  type: 'spreadStatus';
  /** Contagion radius around each STRUCK victim (× area modifiers). */
  radius: number;
  /** Select portable statuses by ID. Omit to spread active afflictions. */
  statuses?: string[];
  /** Copied dps × this (default 1 — full strength). */
  strengthScale?: number;
  /** 'remaining' hands off the victim's leftover clock; 'refresh' winds
   *  the status's full base duration fresh (default 'remaining'). */
  duration?: 'remaining' | 'refresh';
  /** × on top of whichever clock (default 1). */
  durationScale?: number;
  /** Max neighbors afflicted per victim (default 8). */
  maxTargets?: number;
}

export interface SiphonStatusEffect {
  type: 'siphonStatus';
  /** Harvest radius around the caster (× area modifiers). */
  radius: number;
  /** Whose afflictions are DRAWN: 'allies' (the martyr's cleanse — their
   *  wounds become yours), 'enemies' (steal the ailments off their flesh),
   *  or 'all'. Drawn statuses keep their remaining clocks. */
  from: 'allies' | 'enemies' | 'all';
  statuses?: string[];
  /** Healing per status drawn (through healBy, × healPower). */
  healPer?: number;
}

export interface TransfuseStatusEffect {
  type: 'transfuseStatus';
  statuses?: string[];
  /** Pushed dps × this (default 1). */
  strengthScale?: number;
  /** Default 'refresh' — the vessel pours each affliction FRESH. */
  duration?: 'remaining' | 'refresh';
  /** Also afflict enemies within this radius of the target (the gush). */
  splash?: number;
}

/** EXTRACTION (the impale economy's recall): every lodged spear
 *  (dischargeOnHit status) within `radius` of the caster is WRENCHED
 *  FREE — its bank pops on its host at `damageScale`, and the spear
 *  flies home as a REAL projectile (impale_spear, flat-loaded with a
 *  share of the bank), piercing whatever stands along the way. */
export interface RecallImpalesEffect {
  type: 'recallImpales';
  radius: number;
  /** The pop on the host, × the lodged bank (default 1). */
  damageScale?: number;
  /** Fraction of the bank the homeward spear carries as flat physical
   *  (default 0.5). */
  spearShare?: number;
}

/** THE THRONG SWEEP (engine/throng.ts): re-aim the caster's whole throng
 *  roster at the aim point through the command fabric's assault orders —
 *  fired per channel pulse (trackAim), it IS the Overlord sweep. Scoped to
 *  the carrying skill's own roster; a foe within the pin radius of the aim
 *  becomes the focused quarry. Defaults ride THRONG_CFG.direct. */
export interface ThrongDirectEffect {
  type: 'throngDirect';
  /** Foe-snap radius at the aim (default THRONG_CFG.direct.pin). */
  pin?: number;
  /** Seconds orders persist after the last pulse (default
   *  THRONG_CFG.direct.linger). */
  linger?: number;
}

/** THE POSSESSION SEAM's entry blow (engine/possess.ts): a landed hit on a
 *  WEAKENED enemy re-points the caster's SEAT into the struck body —
 *  eligibility (life fraction × rarity policy, MonsterDef.possessable),
 *  duration, guise and the husk ladder all ride the spec/POSSESS_CFG.
 *  Refusals are quiet on monsters and a failNote on the local hero (the
 *  grab fabric's teaching-refusal idiom). Seat casters only — a brain has
 *  no seat to move. */
export interface PossessEffect { type: 'possess'; spec?: PossessSpec; }

/** Ends the caster's CURRENT embodiment (possession or form), seat home,
 *  policies per POSSESS_CFG.eject — the Relinquish / Return to Flesh press
 *  (reached via ConvertSpec 'seatAway' on the granting gem, so the button
 *  that began it ends it). Quiet no-op when the caster is home. */
export interface PossessEndEffect { type: 'possessEnd'; }

/** THE SHAPESHIFT (engine/possess.ts): mint the spec'd form-body at the
 *  caster's level through the ordinary createMonster path and re-point the
 *  seat into it. The husk is CARRIED (withdrawn — the flesh is elsewhere);
 *  the form's death ejects you staggered. Seat casters only. */
export interface ShapeshiftEffect { type: 'shapeshift'; shift: ShiftSpec; }

/** REVOKE WRIT (engine/writs.ts): pulls all active Writs owned by the caster
 *  into a ring at the caster's position, unbinds them, restores a fraction of
 *  their duration, cashes out accrued stages, and fires an immediate toll. */
export interface WritRevokeEffect {
  type: 'writRevoke';
  /** Fraction of max bound/unbound duration restored (default WRIT_CFG.revokeRefresh). */
  refreshFraction?: number;
  /** Immediate toll damage multiplier at arrival (default 1). */
  triggerPulse?: number;
}

/** FOCAL CONVERGENCE (engine/optics.ts): commands all friendly Optical
 *  Apparatuses within range to pivot and fire amplified convergent rays onto
 *  the targeted focal point, culminating in a magnified crossfire burst. */
export interface OpticConvergenceEffect {
  type: 'opticConvergence';
  /** Maximum distance from the focal point (or caster) within which apparatuses respond. */
  range: number;
  /** Per-apparatus convergent ray damage multiplier relative to this skill's roll. */
  damageScale: number;
  /** Radius of the magnified intersection burst at the focal point. */
  focusRadius: number;
}

/** STRINGS OF THE BONE ARMATURE (engine/armatures.ts): choreography commands
 *  that yank all active Armatures onto a cross-wire scissor focal point ('reel'),
 *  spin every active Armature in a whirling razor-tempest ('pirouette'), or swap
 *  positions with an active Armature in a dual-origin shatter ('transpose'). */
export interface ArmatureCommandEffect {
  type: 'armatureCommand';
  mode: 'reel' | 'pirouette' | 'transpose' | 'volt' | 'dismiss' | 'lead';
  /** Maximum reach for command destination or transpose target selection. */
  range: number;
  /** Burst damage multiplier unleashed around each Armature / focal intersection. */
  damageScale: number;
  /** Burst radius around each Armature / focal intersection. */
  burstRadius: number;
  /** Optional enemy pull distance toward the focal mark during 'reel'. */
  pullDistance?: number;
  /** Optional seconds of doubled Catenary Wire-Shear cadence granted during 'pirouette'. */
  overchargeSec?: number;
}

/** Inscribes runes directly into the caster's Invocation rune bank, optionally
 *  triggering an immediate free Invocation release while retaining half the weave. */
export interface WeaveRunesEffect {
  type: 'weaveRunes';
  runes: ('ember' | 'arc' | 'rime' | 'glyph')[];
  autoInvoke?: boolean;
}

/** Sheds collectible Elemental Remnant orbs around the cast/impact origin. */
export interface ShedRemnantsEffect {
  type: 'shedRemnants';
  elements: ('fire' | 'cold' | 'lightning')[];
  count: number;
}

/** Encases struck enemies in a Crystalline Shell (`glassbound`); shattering it
 *  before expiry detonates a high-multiplier AoE Shatter Rupture. */
export interface GlassCageEffect extends GlassCageSpec {
  type: 'glassCage';
}

/** Conducts a geometric firing network ('lattice' | 'converge' | 'detonate')
 *  across the caster's active constructs, minions, and/or impale anchors. */
export interface GestaltConductEffect extends GestaltConductorSpec {
  type: 'gestaltConduct';
}

export type SkillEffect =
  | DamageEffect | StatusEffect | BuffEffect | KnockbackEffect
  | PullEffect | SpawnZoneEffect | GainChargeEffect | AbsorbEffect
  | RestoreEffect | TerrainEffect | RecallMinionsEffect | DrainChargeEffect
  | HealEffect | CleanseEffect | ShedEffect | CommandMinionsEffect
  | IronWardEffect | GuardSurgeEffect | ReduceCooldownsEffect | RelocateConstructEffect
  | RestoreOverTimeEffect | WardEffect | SiphonOrbEffect
  | DetonateMinionsEffect | SpawnCorpseEffect | DragCorpsesEffect | ShatterConstructsEffect
  | MinionCastEffect | PayLedgerEffect
  | SpreadStatusEffect | SiphonStatusEffect | TransfuseStatusEffect
  | RecallImpalesEffect | TameEffect | WhistleCompanionEffect | CompanionStanceEffect
  | RestoreSkillChargesEffect | ConjureEffect | KindleEffect | TownPortalEffect | ThrongDirectEffect
  | GrabSeizeEffect | GrabThrowEffect | MimicSelectEffect
  | PossessEffect | PossessEndEffect | ShapeshiftEffect | LitePourEffect
  | LureEffect | VentEffect | RuptureEffect | BirthEffect | WritRevokeEffect
  | OpticConvergenceEffect | ArmatureCommandEffect | TelluricCommandEffect
  | CaparisonCommandEffect | SyzygyCommandEffect | CultivarCommandEffect | LeydenCommandEffect | WeaveRunesEffect | ShedRemnantsEffect
  | GlassCageEffect | GestaltConductEffect;

// --- The skill definition ---------------------------------------------------

/** Appearance of bodies created by support/stat conversions, independent of payload. */
export type ConstructLookOverrides = Partial<Record<'spiritTotem' | 'channelVessel', string>>;

export interface SkillDef {
  /** Omitted channels use ordinary combat rules. An exclusion list names support definition IDs. */
  castPolicy?: {
    supports?: false | { exclude: readonly string[] };
    repeats?: false;
    castReactions?: false;
  };
  /** Configurable owner-granted tactical action. */
  doctrine?: string;
  constructLooks?: ConstructLookOverrides;
  projectileArts?: ProjectileArtsSpec;
  icon?: string;
  bodyMotion?: string | false;
  reachCue?: boolean;
  companionCue?: import('../data/companionCues').CompanionCueSpec | false;
  recoveryCues?: Partial<Record<import('../data/companionCues').RecoveryCueKind, import('../data/companionCues').RecoveryCueSpec | false>>;
  /** Curse-field creation/retirement material; false silences only its transition. */
  fieldCue?: import('../data/companionCues').FieldCueSpec | false;
  /** Source-to-recipient consumption material for feasts, sacrifices and Amalgam. */
  feedingCue?: import('../data/feedingCues').FeedingCueSpec | false;
  /** Recipient meter art for landed heals. False hides only this accent. */
  mendArt?: import('./mendCue').MendArt | false;
  /** Configurable prepared-payload shapes; false opts out of supplementary
   * body/HUD cues while functional ammunition pips remain. */
  payloadCues?: Partial<Record<import('../data/payloadCues').PayloadCueKind, string | false>>;
  attackSequence?: AttackSequenceSpec;
  /** Native armed-cast behavior, also available to exclusive tree trunks. */
  trigger?: TriggerSpec;
  /** Reusable casting-read profile; false omits supplemental body/outcome cues. Bars remain. */
  castingCue?: string | false;
  /** Optional named cast-origin socket on CombatAnatomyRig (e.g. 'muzzle', 'weapon', 'ember_head', 'rime_head', 'tail_tip', or 'center'). */
  castSocket?: string;
  /** A serial resurrection contract with native Hivecall tree mechanics. */
  hivecall?: boolean;
  id: string;
  name: string;
  description: string;
  tags: SkillTag[];
  /** UI color used for icon + projectile/impact rendering. */
  color: string;

  manaCost: number;
  /** Skills may natively cost life too (costToMana can convert it back). */
  lifeCost?: number;
  /** Cost scales with the POOL: ceil(pct × max) is added to the base cost
   *  BEFORE the manaCost multiplier and lane conversion — the Archmage cost
   *  shape that makes pool-STACKING a damage axis (with costDamage stats).
   *  `lifePctCur` bills a fraction of CURRENT life instead (Bonespray's
   *  marrow price: cheap when bleeding out, dear at full blood).
   *  THE POOL-PRICING LEVER (2026-08-10, the user's call): `pricedFrom`
   *  picks the ceiling the two pct-MAX lanes read — 'max' (the default)
   *  bills the RAW maximum, so reserving half the pool never cheapens the
   *  price and a %-cost skill grows MORE limiting under reservation (the
   *  bite is deliberate); 'available' bills the spendable band instead
   *  (availableMaxMana / lifeCeiling — the price follows what reservation
   *  and overdrive debt leave open). lifePctCur reads CURRENT life either
   *  way. */
  costScaling?: {
    manaPctMax?: number; lifePctMax?: number; lifePctCur?: number;
    pricedFrom?: 'max' | 'available';
  };
  /** USE-CHARGES: the skill banks `max` uses (+ the skillCharges stat) and
   *  spends one per press — spammable down to empty, then a dry spell.
   *  THREE recovery lanes, chosen by the data (composable, but pick one):
   *   - recharge: the TRICKLE — one round back every `recharge` seconds
   *     (÷ skillChargeRate). Replaces the cooldown as the pacing device
   *     (keep cooldown 0). The reference economy the flask/cadence
   *     family runs on.
   *   - magazine: the MAGAZINE — rounds never trickle; the press that
   *     spends the LAST one stamps the skill's own `cooldown` (which must
   *     be > 0 — it IS the reload clock, so cooldownRecovery invests in
   *     it), and expiry pours `refill` rounds back at once (default: to
   *     the cap). Mid-mag presses never touch the clock.
   *   - NEITHER: manual ammunition — only a restoreSkillCharges payload
   *     refills the bank, usually via convert 'chargesEmpty' (the empty
   *     gun presses as its own reload) and/or a meta reload on shift
   *     (the tactical top-off). Composes WITH magazine: the active
   *     reload wipes the running clock — racking beats waiting.
   *  `stepsFromBank` (Riftstep): the press resolves ONCE PER BANKED charge
   *  (3 banked = a 3-step flicker; 1 = a single step) while spending only
   *  the one — the bank is the multiplier, not the ammunition. Deliberate
   *  opt-in: most charge skills should just eat a round, not multiply. */
  useCharges?: {
    max: number;
    recharge?: number;
    stepsFromBank?: boolean;
    /** magazine {drip}: THE DRIP RELOAD (2026-07-22 — Deep Reserves'
     *  one-per-clock law): below cap the reload keeps CYCLING on the
     *  host's own cooldown (scaled by cooldownRecovery — alacrity
     *  invests in it) via the bank's own timer, never the cooldown map —
     *  rounds in the pot spend freely throughout, idle time BANKS the
     *  burst, and the sustained rate can never outrun the clock. The
     *  emptying press still stamps the visible reload as ever. */
    magazine?: { refill?: number; drip?: true } | true;
    /** Deep Reserves tempo reservoir: spending a charge hastens cast/attack speed and that cast's cooldown recovery without bypassing cooldowns. */
    reserveHaste?: { cdr: number; speed: number };
    /** THE EMPOWER BANK (the hybrid family, 2026-07-21): rounds are
     *  OPTIONAL FUEL, never ammunition — a press with a round in the pot
     *  DRINKS it for ×(1+empower) MORE on that use; a dry press casts
     *  plain (canUse never refuses, the 'chargesEmpty' convert face never
     *  presents). The spammable keeps its whole cadence and gains a
     *  watchable beat — the pseudo-cooldown that rewards patience without
     *  demanding it. Pairs naturally with `recharge`; authorable natively
     *  here or granted by a gem (useChargeGraft on a cooldown-less host). */
    empower?: number;
    /** THE PATIENT BANK (THE SCALD KIT K2 — the PRESSURE family's temper):
     *  the bank's recovery clock (trickle or drip) advances ONLY while the
     *  bearer stands still (Actor.skillBankStill — no step, no dash, no
     *  flight for a short grace), and MOTION BLEEDS rounds off it at
     *  `bleed` rounds per second (fractional, carried on the bank's own
     *  timer — the half-round you lose by shifting your feet). The
     *  basker's patience as a player economy: hold ground to build a head
     *  of steam, move and it hisses away. Absent = the classic clock. */
    still?: { bleed: number };
    /** THE VENT PRESS (THE SCALD KIT K2 — Blowhole): the press SPENDS THE
     *  WHOLE BANK at once and the cast GROWS by the rounds spent — a storm
     *  fires that many MORE strikes, a projectile that many more shots,
     *  any other delivery resolves that many extra times (the stepsFromBank
     *  law, spending all). A DRY press casts PLAIN — never refused, never
     *  converted (the empower law's dry clause): the hot spit is always
     *  there, the columns are what you banked. */
    ventAll?: true;
  };
  /** Combo resource consumption: requires and spends charges on use.
   *  'all' consumes everything (min `minimum`); damagePerCharge is a
   *  MORE multiplier per charge consumed. */
  chargeCost?: {
    charge: string;
    amount: number | 'all';
    minimum?: number;
    damagePerCharge?: number;
    /** Extra PROJECTILES per charge consumed (Gyre Hurl flings every
     *  caught blade) — the count-side twin of damagePerCharge. */
    projectilesPerCharge?: number;
    /** Extra scheduled REPEATS per charge consumed (Frenzied Riftstep:
     *  every Frenzy burned is one more flicker on the train) — the
     *  Multistrike-side twin of projectilesPerCharge. */
    repeatsPerCharge?: number;
    /** Usable with NO charges banked — the skill simply scales with what it
     *  DID consume (a chargeless Reckoning is a plain blow; five Fury make
     *  it a catastrophe). */
    optional?: boolean;
  };
  /** Restricts the skill to a resolved target (corpse / enemy / minion...).
   *  No valid target = the cast fails and costs nothing. */
  targeting?: TargetingSpec;
  cooldown: number;       // seconds, 0 = limited only by cast time
  /** WHEN the cooldown clock starts (2026-07-21, the clock-at lever):
   *  'complete' (default) stamps as the delivery executes — the classic
   *  law; 'press' stamps the moment the press commits, so a long bar's
   *  runtime counts against its own clock (and an interrupted cast still
   *  pays it — the commitment IS the price). Data per skill, never a
   *  global rule. */
  cooldownAt?: 'press' | 'complete';
  /** Base CAST TIME in seconds; divided by attackSpeed or castSpeed (by
   *  tag). 0 = instant. Skills resolve when the cast bar completes. */
  useTime: number;
  /** How the cast behaves. Default 'cast' (resolve at bar end). */
  castMode?: CastMode;
  /** Channel behavior (castMode 'channel'). */
  channel?: ChannelSpec;
  /** Charge-and-release behavior (castMode 'charge'). */
  chargeUp?: ChargeSpec;
  /** A FUSE: this skill's resolutions arrive LATE (see FuseSpec — Doom,
   *  the powder keg; supports graft the same via SupportDef.fuse). */
  fuse?: FuseSpec;
  /** Frontal-block behavior (castMode 'guard'). */
  guard?: GuardSpec;
  guardArts?: GuardArtsSpec;
  /** Stage-banked hold behavior (castMode 'overcharge' — or grafted onto
   *  any bar-cast skill by a support's OverchargeSpec). */
  overcharge?: OverchargeSpec;
  /** RESOURCE PUMPS built into the skill (see ConduitSpec): they run while
   *  this skill is ENGAGED — its guard/channel/hold HELD, its toggle
   *  burning. A stance whose identity IS the conversion (Stone Communion's
   *  poise-fed wall) declares them here; supports graft more through
   *  SupportDef.conduit and every pump runs side by side. */
  conduits?: ConduitSpec[];

  /** Base damage rolled per use, by type. Omit for pure utility skills. */
  baseDamage?: Partial<Record<DamageType, [number, number]>>;
  /** Positional damage: MORE multiplier when striking a target from behind
   *  (relative to its facing). Assassin tech — composes with Shadow Step. */
  backstabMult?: number;
  /** Confirmed positional-hit effect; false suppresses its presentation. */
  backstabCue?: string | false;
  /** Multiplier on flat added-damage stats (default 1). */
  addedEffectiveness?: number;

  delivery: Delivery;
  effects: SkillEffect[];

  /** Attribute gates — held at LEARN and at CAST (World.castReqRefusal): a
   *  build below them cannot learn the gem, and a learned gem falls silent
   *  while a respec or shed gear leaves the build under them. */
  requirements?: Partial<Record<AttributeId, number>>;

  /** Never drops as a skill gem (monster-only kit pieces). */
  noDrop?: boolean;
  /** Relative drop weight in the gem pool (default 100) — the power
   *  hierarchy lever: rarer ≠ stronger by accident, but CAN by design.
   *  Composes with GEM_DROP_CFG.tagWeights and a killer's gemBias. */
  dropWeight?: number;
  /** Never drops below this ZONE level (the bracket lever — deep-world
   *  skills stay deep; 0/absent = drops anywhere). */
  minDropLevel?: number;

  /** Skill-local modifiers the skill carries innately at every level
   *  (Ice Blade's high base crit). Joined into instanceMods. */
  innateMods?: Modifier[];

  /** Hits SHATTER targets carrying any listed status: the statuses are
   *  consumed and the hit deals `mult` MORE damage (Absolute Zero vs
   *  chilled / frozen targets). `perStack` scales the payoff with the
   *  stacks consumed instead — (mult−1) × stacks MORE (Execution). */
  shatterStatus?: { statuses: string[]; mult: number; perStack?: boolean };

  /** THE EXECUTIONER'S LICENSE: against a target whose POISE BAR IS BROKEN
   *  (the live actor state, not the fading Sundered debuff), the hit
   *  carries `mult` × the victim's MAX POISE as flat physical — the
   *  cleaved bar paid back as burst, rolled into the ordinary hit so
   *  crits, conversions and riders all apply. Pair with targeting
   *  `requiresStatus: 'sundered'` for the deliberate execute (greyed
   *  until the break window); the rider alone makes any swing
   *  opportunistic. Enemies read the same field — bars break both ways. */
  poiseReap?: { mult: number };

  /** Static Shock: hits also strip this fraction of the target's CURRENT
   *  life (typed, resisted, scaled by damageTaken — and it cannot kill). */
  currentLifeDamage?: number;

  /** SIPHON: this fraction of every LANDED hit returns to the caster as
   *  HEALING (× healPower, gated by healTaken — Lifedrain's throat, Soul
   *  Volley's tithe). The explicit drain-to-heal artery, distinct from
   *  the capped lifeLeech stat. */
  siphon?: number;

  /** Hints for monster / minion AI when this skill is on their bar. */
  ai?: {
    range: number;        // try to use within this distance
    rangeStat?: string;   // optional multiplicative reach stat, e.g. aoeRadius
    weight: number;       // relative pick priority
    keepDistance?: number;// the distance this skill prefers while it can fire (an enemy ring listens to nothing else)
    /** Include this command when granted by a carried skill's meta slot. */
    autonomousMeta?: boolean;
    /** Use only when owned devices can reach applicable targets. Radius defaults
     * to the payload's effective area; explicit radius supports other deliveries. */
    deployed?: { kind: ConstructKind; radius?: number; minCount?: number; minTargets?: number };
    /** CHARGE DISCIPLINE — a SOFT minimum (px): inside this distance the
     *  pick weight collapses (× nearWeight, default
     *  BEHAVIOR_CFG.nearDiscount) so a shove-dash stops being the STANDARD
     *  point-blank tactic without ever being refused — a discounted skill
     *  that is the only usable one still fires, and over enough beats the
     *  residual still lands (the gorer keeps its moments). AI pick gate
     *  only: player presses never read hints. */
    minRange?: number;
    nearWeight?: number;
  };

  /**
   * What each skill level beyond 1 grants, as skill-local modifiers.
   * Fully data-driven: a skill can grow damage, projectiles, area, minion
   * scaling — anything the stat engine understands. Omit for DEFAULT_LEVELING.
   */
  leveling?: {
    maxLevel?: number;    // default MAX_SKILL_LEVEL
    perLevel: Modifier[];
  };

  /** THRESHOLD unlocks: while the skill's EFFECTIVE level (points + socketed
   *  levelBonus gems) reaches `level`, the bundle applies. Thresholds above
   *  the point cap are reachable ONLY through +level investment — the "level
   *  11 does something new" seam. Mechanic-warping stats welcome. */
  thresholds?: SkillThreshold[];

  /** THE SKILL-MODE TREE (docs/design/skill-modes.md — THE GRAPH GRAMMAR):
   *  a per-instance graph of choices spent with Ability points at level
   *  milestones (see SkillTreeSpec; engine/skilltree.ts folds it). Unpicked
   *  = the def verbatim, by construction. */
  tree?: SkillTreeSpec;

  /** A DAMAGE POOL this skill banks and releases (see DamagePoolSpec —
   *  Venomous Aura, Detonation). Pool skills GATE on their bank: greyed and
   *  unusable while below `min`. */
  pool?: DamagePoolSpec;

  /** A STATIC DISCHARGE this skill arms (see DischargeSpec — Static Strike:
   *  blows bank the storm, and it spends itself while you keep swinging). */
  discharge?: DischargeSpec;

  /** PASSIVE CHARGE TAPS this skill carries while equipped (see
   *  ChargeGainSpec — Soul Harvest gathers the nearby dead; Berserk's
   *  blows stoke Rage while the toggle burns). */
  chargeGain?: ChargeGainSpec[];

  /** THE GAUGE (engine/gauge.ts — the Vaal-soul shape): this skill's OWN
   *  bank, fed by the world's events through the charge-tap vocabulary
   *  (kills, deaths near you, blows, orbs) and/or a regen clock; the press
   *  SPENDS `need` and arms a lockout during which the bank takes nothing.
   *  Unfilled = "not ready" through the one gate predicate (bar greys, AI
   *  waits, press refuses). gaugeGain / gaugeNeed / gaugeLockout are the
   *  ordinary, tag-scopable investment stats. Pairs with `ultimate` (a
   *  super art priced in bodies instead of seconds) or stands alone (a
   *  kill-speed build-around). */
  gauge?: GaugeSpec;

  /** GLOBAL modifiers worn while the skill sits on the bar — the passive
   *  half of a flask (Life Flask: kills may shed life orbs) or of any
   *  learned-equals-attuned skill. Synced as one merged 'equipped' sheet
   *  source; ORDINARY modifiers, so tag filters and conditions apply. */
  equipMods?: Modifier[];

  /** An INNATE tether this skill lays when it spawns an object or bonds a
   *  target (see TetherSpec — supports grant the same via SupportDef.tether). */
  tether?: TetherSpec;

  /** An INNATE aim transform: random-sector strikes or a played sequence
   *  (see AimSpec — supports graft the same via SupportDef.aim). */
  aim?: AimSpec;

  /** An INNATE per-cast variance: the skill re-rolls parts of its own
   *  footprint every cast (see VarianceSpec — supports graft the same via
   *  SupportDef.variance; a socketed graft wins). */
  variance?: VarianceSpec;

  /** An INNATE contagion: this skill's struck victims may RE-RELEASE it
   *  (or a named payload) from themselves — see ContagionSpec. Supports
   *  graft the same via SupportDef.contagion; a socketed graft wins. */
  contagion?: ContagionSpec;

  /** Movement factor while this skill's CAST BAR runs (0 = rooted, the
   *  default). The castMobility stat ADDS to it — mobile attacks by data,
   *  walking casters by investment (Fleetfoot). Channels use ChannelSpec. */
  castMove?: number;

  /** Ordinary windup aim: omission / press keeps the point stamped at use.
   *  Live follows the actor's own cursor (AI requires its existing steerAim
   *  policy). Resolved targets, planting and mode conversions keep their rules.
   *  This never cancels the cast, changes its clock or acquires a target. */
  castAim?: 'press' | 'live';

  /** STEALTH interaction override: true = using this skill always spends a
   *  stealth charge / shatters invisibility; false = never does. Omitted:
   *  offensive skills (base damage, damage/knockback/pull effects) break
   *  stealth, movement and utility keep it. */
  breaksStealth?: boolean;

  /** CONCENTRATION: the precision cast — the held bar fills only while the
   *  cursor rides the acquired quarry (see ConcentrationSpec). Requires an
   *  actor-resolving `targeting` spec; replaces the plain cast bar. */
  concentration?: ConcentrationSpec;

  /** SKILL CONVERSION: while `when` holds, pressing this skill casts
   *  `skillId` instead (see ConvertSpec — the exhausted-skill two-for-one:
   *  a full Tame presses as the Whistle). The HUD presents the converted
   *  face; the slot's meta stays this skill's own. */
  convert?: ConvertSpec;

  /** META-ACTION: a SECOND ability riding this skill's hotbar slot — a
   *  mini-button above the slot, fired with SHIFT+key (never a bar slot of
   *  its own). The payload is an ordinary catalog skill cast at the host's
   *  effective level: Fire Mine carries Detonate, the hive carries Enrage,
   *  summons carry the Attack! command. The foundational transformation
   *  primitive — meta-combos are payload skills all the way down. */
  meta?: { skillId: string; label: string };

  /** FOLLOW-UP CAST: the swing's follow-through — a payload skill fires
   *  free a beat after every completed real use (see FollowUpSpec;
   *  supports graft the same via SupportDef.followUp, and the specs merge). */
  followUp?: FollowUpSpec;
  followUps?: FollowUpSpec[];

  /** COMBO CHAIN: consecutive presses of THIS key within `window` seconds
   *  WALK the chain — the second press casts skills[0], the third skills[1],
   *  … each an ordinary catalog entry at the host's effective level. After
   *  the last step (or a lapsed window) the chain resets to the base skill.
   *  Unisect → Bisect → Trisect on one key: the combo-oriented meta-skill,
   *  and every step is independently tunable data. */
  comboChain?: { skills: string[]; window: number };

  /** CAST CYCLE: every `count`-th completed REAL use grants `buff`, then
   *  the counter resets — "casting this three times imbues the next cast"
   *  baked innately (pairs with BuffEffect.nextHit for guaranteed riders). */
  castCycle?: { count: number; buff: BuffEffect };
  /** Every Nth completed use carries this payload on that use, including misses.
   * Repeats inherit the captured payload; interruptions never advance it. */
  castSequence?: { every: number; power: number; size: number; effects: SkillEffect[] };

  /** SELF-STACKS (the per-skill frenzy): every completed REAL use feeds a
   *  pile that buffs ONLY THIS SKILL — see SelfStackSpec. A socketed
   *  Building Rhythm graft WINS over the skill's own (one pile per use). */
  selfStack?: SelfStackSpec;

  /** INNATE strike-timing window tuning for castMode 'perfect'/'timed' —
   *  the data lever over the old hardcoded defaults (a socketed
   *  strikeTiming graft of the same kind still wins; see instanceStrikeTimings). */
  timing?: StrikeTimingSpec;

  /** CROWD EMPOWERMENT (the warcry-power shape): at execution, tally the
   *  WEIGHTED enemies within `radius` (DEFENSE_CFG.empower weights — a
   *  boss counts for several men) into a POWER score; the use deals
   *  `dmgPerPower` more damage per point, and/or grants `buffPerPower`
   *  with one stack per point (its maxStacks caps the crowd bonus). */
  empower?: { radius: number; dmgPerPower?: number; buffPerPower?: BuffEffect };

  /** THE TOLL (once per press, at execution): ring a PORTION of the
   *  caster's OWN harmful afflictions off — stacking statuses shed
   *  round(stacks × portion) (min 1), single-stack ones lose portion of
   *  their remaining time instead. The cleanse effect's graded, self-scoped
   *  cousin, and deliberately hit-independent: the bell rings whether or
   *  not anyone stands in the blast. Counterplay belongs to the data that
   *  grants it (the Iron Bell's bell-part breakDisables its toll). */
  selfCleanse?: { stacksPortion: number };

  /** CHRONOMANCY (engine/timeflow.ts): completing this cast HOLDS TIME — a
   *  timeflow hold for `duration` seconds at `scale` (0 = stopped, fractions
   *  = slow-motion), exempting the caster's chosen circle ('caster' walks
   *  alone; 'pack' — the default — brings everything it owns; 'team' frees
   *  its whole side; 'none' holds even the caster). Held bodies AND their
   *  projectiles hang mid-air; the exempt act freely — and anything they
   *  loose hangs too, landing when time resumes. Duration rides the
   *  caster's effectDuration. Works for monsters exactly as for players —
   *  the enemy chronomancer is one data entry. */
  chrono?: ChronoSpec;

  /** TEMPORAL ANCHOR (engine/bespokeUltimates.ts): stamps a Chronal Hourglass
   *  Anchor at cast that snapshots resources and records up to `recordCasts`
   *  real offensive actions, then rewinds/snaps and replays them as echoes. */
  temporalAnchor?: TemporalAnchorSpec;

  /** THE ULTIMATE MARK (engine/ultimates.ts): this skill is a SUPER ART.
   *  Executing it flashes THE EYECATCH — the anime cut-away pane whose
   *  avatar is the caster's OWN live body through the portrait fabric —
   *  and, solo policy allowing, holds the world for the beat
   *  (ULT_CFG.holdSec; a chrono skill's beat defaults to 0 — its stop IS
   *  the cinematic). Works for ANY caster through this one pipeline: an
   *  enemy's super wears the same banner, and there the pane is a
   *  TELEGRAPH. THE PRICE FLOOR (probe-pinned, never runtime-clamped):
   *  an ultimate carries at least ULT_CFG.minCooldown of cooldown. */
  ultimate?: UltimateSpec;

  /** LIFE-BOND FEED: this skill's damage feeds the caster's bond at this
   *  multiple of bondShare ("Ruin heals the bonded far more when it hits").
   *  Default 1; meaningless without an active bond (BuffEffect.bond). */
  bondFeed?: number;

  /** INVOCATION (the rune-weaver): while this skill sits on the bar, every
   *  real elemental cast banks a RUNE of its school; schoolless spells bank
   *  a Glyph of physical force (channels bank one per
   *  held second; capacity rides the runeCap stat). Using it CONSUMES the
   *  whole sequence: the combination-and-order picks the payload from the
   *  INVOCATIONS registry, the LAST rune sets the damage type, and every
   *  rune burned is more. */
  invokes?: true;

  /** LINKED HEXES (Malediction): every hit ALSO lays the primary curse of
   *  each OTHER curse-tagged skill on the caster's bar (the bar IS the
   *  link), and this skill's own ailments swell per hex so linked —
   *  dmgPerHex more dps and durPerHex longer, each. */
  linkedHexes?: { dmgPerHex: number; durPerHex: number };

  /** THE AMALGAM: while this skill CHANNELS, each pulse CONSUMES one of
   *  the caster's minions within `radius`; the release FUSES the fed mass
   *  into one `monsterId` minion whose size/damage/life scale with the
   *  bodies consumed (perMinion each, to `cap` minions) — killing your
   *  army to build a monster. */
  amalgam?: {
    radius: number;
    monsterId: string;
    cap: number;
    perMinion: { size: number; damage: number; life: number };
    duration?: number;
  };

  /** THE THRONG (engine/throng.ts): this skill ANCHORS a gathered swarm —
   *  slotted, it reveals its kind's unclaimed husks in the world and
   *  walking through one claims it; cast, it channels the direct sweep.
   *  Sources, cap, batch-normalization all ride the spec. The collection
   *  IS the mechanic — see docs/engine/throng.md. */
  throng?: ThrongSpec;
  /** Per-body handling and survival, shared by ordinary summons and throngs. */
  minionCombat?: import('./minionCombat').MinionCombatSpec;

  /** A PREREQUISITE gate this skill demands before it can fire — a charge
   *  floor, a worn buff, a resource threshold, a held guard, a running
   *  toggle (see GateSpec; supports levy their own via SupportDef.gate).
   *  Unmet = "not ready": greyed on the bar, refused at the press. */
  gate?: GateSpec;
  /** Usable ONLY while holding a guard stance (Transgression's combo). */
  requiresGuard?: boolean;
  /** May be pressed MID-HOLD without dropping the running cast: the skill
   *  executes instantly around a raised guard, a channel, a charge-up or
   *  an overcharge (must be instant; pair with requiresGuard when the
   *  skill demands the SHIELD specifically). The held skill's own meta
   *  payloads get this implicitly — pressing the meta modifier ALONE
   *  during a hold fires the held skill's meta (Phalanx while Shield Up:
   *  you can't re-press a button you're already holding). */
  usableWhileGuarding?: boolean;
  /** A REFLEX (the flask rule): this instant press pierces the caster's
   *  OWN commitment — cast bars, channels, dashes, swing recovery — and
   *  resolves alongside it without disturbing what the body is doing.
   *  REFLEX_CFG.during says which states stay open; the `reflex` STAT is
   *  the from-outside grant (supports/passives/statuses, tag-scopable).
   *  Instant plain casts only — a skill that needs a bar or a hold of its
   *  own can never be a reflex (two bodies of intent don't fit one spine). */
  reflex?: true;

  /** RETALIATION (Pain Hounds): while equipped, every landed hit the
   *  owner SUFFERS breaks one banked `charge` and spawns this minion for
   *  `duration` seconds beside the attacker. The skill's own use banks
   *  the shards (gainCharge) — the orbiting promise of teeth. */
  retaliate?: { charge: string; monsterId: string; duration: number; max: number };

  /** THE MIMIC SLOT (engine/mimic.ts — the blue-mage lane): pressing this
   *  skill casts the caster's SELECTED captured enemy art instead, minted
   *  at this slot's effective level with the power factor stamped as
   *  instance mods (the convert/meta idiom — slotFaceOf presents the
   *  captured face, the slot's sockets ride it under tag admission, and
   *  the cast ring records the art's REAL tags). Capture itself is the
   *  fabric's business: arts that HIT you — or, with the mimicWitness
   *  lever, arts merely SEEN — enter the bank once their kind is studied
   *  to MIMIC_CFG.studyGroup in the bestiary. `powerFactor` overrides the
   *  config's global factor for this slot alone. */
  mimic?: { powerFactor?: number; investmentTags?: readonly SkillTag[] };

  /** MIMICRY POLICY — the explicit allow/deny lane over the MIMIC_CFG
   *  tag/delivery/effect defaults: true opens an art the defaults refuse
   *  (a deliberately stealable summon), false seals one they would admit.
   *  Structural refusals (mimic slots, invocation banks, throng anchors)
   *  hold even against an explicit allow. Unset = the defaults decide. */
  mimicable?: boolean;
  /** THE LIVING WRIT SPEC (engine/writs.ts): inscribes an autonomous spell-writ
   *  at the ground target that binds onto enemies, tolls at castSpeed, passes
   *  sentence onto a fresh host on kill, and snaps home on Revoke Writ. */
  writ?: WritSpec;
  /** GLASSWORKS OF THE SPECULUM (engine/optics.ts): marks a construct as a
   *  catoptric/dioptric Optical Apparatus that reflects, disperses, or
   *  condenses beams and projectiles and answers Focal Convergence. */
  optic?: OpticSpec;
  /** STRINGS OF THE BONE ARMATURE (engine/armatures.ts): marks a construct as an
   *  articulated crux-wired Armature that glides on re-press, shears foes along
   *  its Catenary Wire, relays direct casts, and answers choreography commands. */
  armature?: ArmatureSpec;
  /** IRONS OF THE TELLURIC COMPASS (engine/telluric.ts): dipolar magnetic working
   *  (Lodestar Terrella construct, Ferric Annulus halo, Siderite Lance homing,
   *  or Compass Maul push/pull split). */
  telluric?: TelluricSpec;
  /** REINS OF THE CAPARISON (engine/caparisons.ts): player cavalry steed/howdah
   *  summon, couched lance tilt, stirrup cleave, or mobile saddle volley. */
  caparison?: CaparisonSpec;
  /** SCALES OF THE SYZYGY (engine/syzygy.ts): Solar/Lunar horological pendulum
   *  working (Heliacal Ray, Nocturnal Crescent, Equinox Vespers, Armillary
   *  Escapement orrery, or Perihelion Cleave). */
  syzygy?: SyzygySpec;
  /** GLASSHOUSES OF THE CULTIVAR (engine/cultivars.ts): multi-stage battlefield
   *  flora & cross-elemental Scion working (Rootstock Bulb, Espalier Briar,
   *  Dew-Bell Censer, Dehiscent Seed-Volley, or Cambium Lash). */
  cultivar?: CultivarSpec;
  /** VESSELS OF THE LEYDEN-AEGIS (engine/leyden.ts): projectile-catching &
   *  kinetic-absorbing working (Vortex Palm, Leyden Catch-Bell, Capacitor
   *  Rebound, Spell-Sponge Mantle, or Recoil Piledriver). */
  leyden?: LeydenSpec;
}

export interface SkillThreshold {
  level: number;
  /** Shown in the skill book / tooltip ("Lv 11 — Twinned bolts"). */
  label: string;
  mods: Modifier[];
}

/** THE ONE ARRAY (docs/design/skill-modes.md §2 — Shape B locked): band END
 *  levels, ascending. EVERYTHING derives — the soft cap (the last entry),
 *  the Ability Essence tier count (the length; data/essences.ts zips its
 *  registry off this), half-open band membership (essenceTierForLevel:
 *  tier I feeds steps into 2–5, II into 6–10, …) and the Ability-point-
 *  per-band-completion count (bandPointsAt). Flip the array and the whole
 *  economy re-derives (Shape A = [4,8,12,16,20] stays one edit away) —
 *  but P (points at cap = the length) couples to every authored tree
 *  budget once M2 lands, so move it EARLY or never. */
export const SKILL_LEVEL_BANDS: readonly number[] = [5, 10, 15, 20];

/** The SOFT cap — the point/essence SPEND ceiling, derived from the array.
 *  Effective level stays structurally uncapped (effectiveSkillLevel):
 *  +level investment compounds perLevel growth and unlocks thresholds past
 *  this line forever; over-cap authoring now means past-20. */
export const MAX_SKILL_LEVEL = SKILL_LEVEL_BANDS[SKILL_LEVEL_BANDS.length - 1];

/** The Ability Essence TIER (1-based) that feeds a step INTO `targetLevel` —
 *  the half-open band law: tier I pays levels 2–5, tier II 6–10, … Asked
 *  past the last band (no spend ever is — the cap gates first) it answers
 *  the top tier, so the fold is total. */
export function essenceTierForLevel(targetLevel: number): number {
  for (let i = 0; i < SKILL_LEVEL_BANDS.length; i++) {
    if (targetLevel <= SKILL_LEVEL_BANDS[i]) return i + 1;
  }
  return SKILL_LEVEL_BANDS.length;
}

/** Ability points EARNED at a skill level — one per COMPLETED band
 *  (5/10/15/20 → 1/2/3/4 under Shape B). DERIVED, never stored (the
 *  branch-state law); M1's trees spend them. Reads the RAW instance level:
 *  a point is a commitment the skill grew into, never a loan from +level
 *  gear (the charter's reach ruling). */
export function bandPointsAt(level: number): number {
  let n = 0;
  for (const b of SKILL_LEVEL_BANDS) if (level >= b) n++;
  return n;
}

/** Used by damage skills that don't declare their own leveling.
 *  RE-AUTHORED for the 20-cap journey (M-ECON — was 0.12, tuned when the
 *  cap was 10): the fully-walked cap lands +152% where the old cap landed
 *  +108%, and deep effective investment (+gear, +gem levels) compounds
 *  from there without the old curve's runaway. DIAL, unblessed. */
export const DEFAULT_LEVELING: Modifier[] = [
  { stat: 'damage', kind: 'increased', value: 0.08 },
];

// ---------------------------------------------------------------------------
// THE SKILL-MODE TREES (docs/design/skill-modes.md — M1, the tree fabric;
// THE GRAPH GRAMMAR 2026-09-04): a per-skill miniature tree of choices,
// spent per INSTANCE with Ability points (bandPointsAt — one per completed
// band). The tree is a GRAPH (engine/skilltree.ts, THE ONE RESOLVER):
// nodes wired by `links` (prerequisites, any-of) and `excludes` (THE HARD
// LOCK at node grain — spending one seals its rivals and every path only
// reachable through them), `ranks` for nodes that take several points,
// derived-or-pinned layout for the pull-out pane; the settled 2×3+1
// `branches` + `neutral` shape folds into it as authoring SUGAR (rung
// chains off the root, rung-1 forks, a lock-free neutral) with the M1
// semantics byte-identical. Lock state is DERIVED from spent nodes, never
// stored. Node payloads: TYPED WHITELISTED `over` spec overrides +
// skill-local `mods` (folded in instanceInnateMods — every stat read sees
// them free) + an optional `graft` (the passive-choice hybrid: a support
// injected without a socket, rebuilt at recalcSeat like every graft lane).
// Names are plain DATA (renames are one-line edits forever). THE
// TRANSPARENCY LAW: an unpicked instance is byte-identical to a def with no
// tree at all — the resolvers below return the def's own objects untouched
// until a pick exists. Un-choosing is the Sacrificial Font's reset ritual
// alone (World.fontResetTree — full-tree, band-priced).
//
// THE M1 RESOLVED-VIEW AUDIT (every def.delivery / channel / aim /
// castMode read in the cast path — adopted behind a view, or exempted
// with its reason; the whitelist below may only grow alongside this
// table):
//   ADOPTED (the view is the read):
//   · SUMMON TREE (Necromancer batch 1): count/maxActive/duration/replenish
//     flow through executeSkill + spawnMinion (including pending births),
//     Actor.canUse's contract reservation, updateSummonContracts and
//     previewSkill. replenishingDelivery reads the same view for manual,
//     trigger and execute gates and Actor.skillCost. Death-contract fields,
//     pool/crew identity and placement are NOT overridden in this batch.
//   · executeSkill body            — world.ts `const d = instanceDelivery(inst)`,
//     ONE binding (M0); zone-payload re-entries pass it via overrides.delivery.
//   · useSkill channel start       — world.ts `instanceChannel(inst)` feeds the
//     minted CastState (interval/windup honest).
//   · updateCasting channel case   — world.ts `cs.gather ?? instanceChannel(...)`
//     (pulse clock, ramps, brim; the gather conversion still wins whole —
//     the socket-graft-wins precedent from instanceAim).
//   · AI channel hold              — world.ts same view (requireFull/brim holds).
//   · movementLocked / moveActor   — world.ts channel move law + rampMove ride
//     `cs.gather ?? the view` (THE GATHER'S STRIDE ruling, 2026-08-20: the
//     conversion's synthesized spec binds movement exactly as it binds the
//     pulse clock — a gathering caster walks its authored 'slowed', and
//     channelMobility opens it; the audit surfaced the dead fields, the
//     ruling made them live).
//   · the enemy telegraph          — renderer.ts wedge reads instanceDelivery
//     (the M0 find; a MonsterDef tree pin now draws what it tests).
//   · the channel HUD bar          — renderer.ts same view.
//   · aim resolution               — instanceAim (M0), the only def.aim read.
//   · native pulse timing          — instancePulsePlan reads instanceDelivery;
//     minting, pulse queues and previews keep tree timing plus appended supports.
//   · extraction effects           — instanceEffects supplies both bank shares;
//     derived homeward flights retain their investing instance for respec.
//   · native aura recipient mods   — TreeAuraPatch composes in instanceDelivery;
//     executeSkill passes it to activateAura / spawnConstruct; updateAuras
//     reads the captured spec. Tree retirement strips captured sources first.
//   · tooltips/previews            — skillPreview.ts + panels read the views
//     (display honesty; picked numbers never lie).
//   EXEMPT (reason at the class grain; individual sites carry no boilerplate):
//   · delivery.type / castMode CLASSIFICATION reads (toggle checks, trigger
//     eligibility, mimicry, AI heuristics, sim census/compat, graft read
//     sites) — the whitelist can never move `type` or `castMode`: overrides
//     modify fields WITHIN a delivery, never the kind of thing a skill is.
//     castMode joins the whitelist only with its own audited adoption (the
//     heavy_strike Flurry wave).
//   · non-whitelisted FIELD reads (summon pool/crew identity, dash width/phase,
//     aura upkeep/pulses/lifecycle outside TreeAuraPatch, pierce/forks/fire, ground cascade, delivery.range) — each
//     is a named M2 road; its adopting wave moves its read sites behind the
//     sibling views (instanceSummon/instanceCascadePlan/… already seam most).
//   · def-only contexts (drop rolling, boot validation, bestiary/book) —
//     no instance exists; picks are per-instance by design.
// ---------------------------------------------------------------------------

/** A node's drawn weight in the pane (its radius) — no gameplay meaning. */
export type SkillTreeKind = 'minor' | 'major' | 'keystone';

/** Buff tree patches append modifiers to an existing buff, or create one when
 * duration is provided. Scalar identity fields belong on exclusive trunks. */
export type TreeBuffPatch = { id: string } & Partial<Pick<BuffEffect,
  'mods' | 'duration' | 'affects' | 'radius' | 'clearOnHit' | 'consumeOn' | 'nextHit' | 'buffLook' | 'buffHud' | 'label'>>;

/** Utility payloads resolve through the ordinary self/ally effect lanes. */
export type TreeUtilityEffect = RestoreOverTimeEffect | RestoreEffect | CleanseEffect | HealEffect | AbsorbEffect | WardEffect | RecallMinionsEffect;

/** One complete InvocationTreeSpec belongs on an exclusive identity root. */
export interface InvocationTreeSpec {
  untypedRunes: RuneId[];
  /** Per-rune multiplier replaces the selected recipe's native coefficient. */
  damagePerRune: number;
}

/** Additive recipient modifiers on a native aura or aura-bearing construct.
 * Radius, upkeep, pulses and delivery identity remain native. */
export type TreeAuraPatch = Pick<AuraSpec, 'selfMods' | 'allyMods' | 'enemyMods'>;
function mergeTreeAura(a: TreeAuraPatch | undefined, b: TreeAuraPatch | undefined): TreeAuraPatch {
  return { selfMods: [...(a?.selfMods ?? []), ...(b?.selfMods ?? [])],
    allyMods: [...(a?.allyMods ?? []), ...(b?.allyMods ?? [])],
    enemyMods: [...(a?.enemyMods ?? []), ...(b?.enemyMods ?? [])] };
}
/** Additive TreeAuraPatch investments apply once per purchased rank. */
function rankTreeAura(patch: TreeAuraPatch, ranks: number): TreeAuraPatch {
  return Object.fromEntries(Object.entries(patch).map(([key, mods]) =>
    [key, Array.from({ length: ranks }, () => mods).flat()]));
}
export function treeAuraOverrideErrors(def: SkillDef, node: SkillTreeNode): string[] {
  const patch = node.over?.aura;
  if (!patch) return [];
  const errors: string[] = [];
  if (def.delivery.type !== 'aura' && !(def.delivery.type === 'construct' && def.delivery.aura)) errors.push('aura patch requires a native aura');
  for (const [key, mods] of Object.entries(patch)) {
    if (!['selfMods', 'allyMods', 'enemyMods'].includes(key)) errors.push('unknown aura.' + key);
    if (!Array.isArray(mods) || mods.some(m => !STAT_DEFS[m.stat] || !Number.isFinite(m.value))) errors.push('invalid aura modifiers');
  }
  return errors;
}

export const TREE_OVER_KEYS: ReadonlySet<string> = new Set(['arcDeg', 'spreadDeg', 'channel', 'writ', 'writRevoke', 'optic', 'opticConvergence', 'armature', 'armatureCommand', 'telluric', 'telluricCommand', 'caparison', 'caparisonCommand', 'syzygy', 'syzygyCommand', 'cultivar', 'cultivarCommand', 'leyden', 'leydenCommand', 'glassCage', 'temporalAnchor', 'gestaltConduct', 'summon', 'tags', 'chargeCost', 'ground', 'storm', 'carom', 'dash', 'projectile', 'blink', 'cone', 'chargeUp', 'weaveRunes', 'shedRemnants', 'contagion', 'discharge', 'guard', 'comboChain', 'auraDelivery', 'shatterStatus', 'followUp', 'gate', 'costScaling', 'chrono', 'fuse', 'empower', 'pool', 'overcharge', 'amalgam', 'shapeshift', 'ironWard', 'litePour', 'rupture', 'spawnCorpse', 'detonateMinions', 'conjure', 'vent', 'grabThrow', 'poiseReap', 'castCycle', 'construct', 'reduceCooldowns', 'recallImpales', 'aura', 'invocation']);
export const TREE_OVER_CHANNEL_KEYS: ReadonlySet<string> = new Set(['ramp', 'rampAoe', 'rampMove', 'move', 'moveFactor', 'turnRate', 'interval', 'maxHold', 'persist', 'brim', 'release']);
export const TREE_SUMMON_KEYS: ReadonlySet<string> = new Set(['frame', 'arts', 'cohort', 'count', 'maxActive', 'capacityMultiple', 'duration', 'replenish', 'monsterId', 'pool', 'selectPool', 'crewSkills', 'crewAuras', 'crewMods', 'escort', 'shell', 'crewRules', 'crewInherit', 'crewOnDeath', 'devour', 'placeAt', 'strikeRelease', 'channelFormation', 'channelFormationRelease']);
export const CONSTRUCT_TREE_KEYS = ['castSkillId', 'range', 'duration', 'maxActive', 'life', 'placeRange', 'domeRadius', 'domeSlow', 'domeMode', 'interval', 'follows', 'ring', 'wallSegments', 'breakable', 'deathBurst', 'fx', 'echo', 'taunt'] as const;
export const GROUND_TREE_KEYS = ['follow', 'domain', 'pulse', 'radius', 'lingerDuration', 'tickInterval', 'pull', 'pullRadius'] as const;
export const PROJECTILE_TREE_KEYS = ['speed', 'radius', 'range', 'pierce', 'count', 'spreadDeg', 'fire', 'salvoInterval', 'volleySpacing', 'ring', 'duration', 'forks', 'returns', 'rehit', 'explode', 'plantOnLand', 'zap', 'endZone', 'sequel', 'trajectory'] as const;
/** Shared boot/probe validation for native pulse and extraction identities. */
export function impactTreeOverrideErrors(def: SkillDef, node: SkillTreeNode): string[] {
  const errors: string[] = [], pulse = node.over?.ground?.pulse, recallImpales = node.over?.recallImpales;
  if (pulse && (def.delivery.type !== 'ground'
    || !Number.isFinite(pulse.delay) || pulse.delay <= 0
    || Object.entries(pulse).some(([k, v]) => !['delay', 'count', 'interval', 'intervalStep', 'dmgMult', 'dmgStep', 'radiusMult', 'radiusStep'].includes(k) || !Number.isFinite(v) || v <= 0)
    || (pulse.count !== undefined && !Number.isInteger(pulse.count)))) errors.push('invalid native pulse override');
  if (recallImpales && (!def.effects.some(fx => fx.type === 'recallImpales')
    || !['radius', 'damageScale', 'spearShare'].every(k => Number.isFinite(recallImpales[k as keyof typeof recallImpales]) && recallImpales[k as keyof typeof recallImpales] > 0)
    || Object.keys(recallImpales).some(k => !['radius', 'damageScale', 'spearShare'].includes(k)))) errors.push('invalid recallImpales override');
  return errors;
}
/** Domain modifiers add across native fields and sibling investments. */
function mergeTreeDomain(a: GroundDelivery['domain'], b: GroundDelivery['domain']): GroundDelivery['domain'] {
  if (!a) return b;
  if (!b) return a;
  const mergedLaw = a.law || b.law ? ({ ...a.law, ...b.law } as DomainLawSpec) : undefined;
  return {
    stackGroup: b.stackGroup ?? a.stackGroup,
    ...(mergedLaw ? { law: mergedLaw } : {}),
    ...Object.fromEntries((['allyMods', 'enemyMods', 'minionMods'] as const).map(k => [k, [...(a[k] ?? []), ...(b[k] ?? [])]])),
  };
}

export interface SkillTreeNode {
  /** Immediate actions exposed by an allocated node's anchored selector. */
  choiceActions?: { action: 'dismissFrame'; label: string; description?: string }[];
  projectileArts?: ProjectileArtsSpec;
  guardArts?: GuardArtsSpec;
  attackSequence?: AttackSequenceSpec;
  /** Complete armed-cast identity; sockets override it. One per exclusive limb. */
  trigger?: TriggerSpec;
  /** Increased damage per rank, applied only to this Hivecall's Sovereign body. */
  hivecallFormDamage?: number;
  throngEvolution?: import('./throngEvolution').ThrongEvolutionSpec;
  /** Cast resets, inherited projectiles and ground-device challenge mechanics. */
  challenge?: ChallengeSpec;
  /** Persistent beast-bond abilities; resolved additively and rebuilt on allocation changes. */
  companionBond?: CompanionBondSpec;
  /** Node id — persisted on the instance (SkillInstance.treeNodes), so
   *  renaming an id orphans saved picks (they drop with a console note —
   *  the attunedForm idiom). */
  id: string;
  name: string;
  description?: string;
  /** THE GRAPH GRAMMAR (2026-09-04 — engine/skilltree.ts): prerequisite
   *  node ids, ANY one spent opens this node (the passive tree's adjacency
   *  law); absent/empty = the node hangs off the ROOT and is spendable from
   *  the milestone. Sugar-form rungs get their chain link folded in. */
  links?: string[];
  /** THE HARD LOCK at node grain: spending this node SEALS every listed
   *  node — and everything reachable only through them — symmetric by
   *  construction (naming the rival on one side is enough). Sugar-form
   *  rung-1 nodes exclude each other; a graph-form tree may fork anywhere. */
  excludes?: string[];
  /** Points this node can take (default 1). Each rank re-applies the
   *  payload (mods and TreeAuraPatch arrays stack per rank; scalar `over` fields are idempotent); a rank
   *  persists as a repeated id in treeNodes. */
  ranks?: number;
  /** Legendary empowerment points may fund this passive and extend its ranks. */
  empowermentPassive?: boolean;
  /** Layout pins in tree units (root at 0,0, y down) — absent = the derived
   *  radial layout (TREE_LAYOUT_CFG). Pin both or neither. */
  x?: number;
  y?: number;
  /** Drawn size in the pane (default: fork roots 'major', the last rung of
   *  a sugar chain 'keystone', else 'minor'). */
  kind?: SkillTreeKind;
  /** Temporary buff payloads; modifiers append per rank, scalars replace. */
  buffs?: TreeBuffPatch[];
  /** Additive flask-tree utility cargo and owner-local charge clocks. */
  utilityEffects?: TreeUtilityEffect[];
  chargeGain?: ChargeGainSpec[];
  followUps?: FollowUpSpec[];
  /** Additional resource pumps while this instance is held/toggled. They use
   * the ordinary conduit floors, destination limits and attribution context. */
  conduits?: ConduitSpec[];
  /** TYPED WHITELISTED spec overrides — grown ONLY alongside the audit
   *  table above; never add a field here without adopting its cast-path
   *  read sites. THE RE-PIN LAW (authoring): every rung re-pins EVERY
   *  field of its branch identity — including values equal to today's
   *  base — so the branch survives a rescale moving the base row. */
  over?: {
    invocation?: InvocationTreeSpec;
    /** TreeAuraPatch arrays append across sibling nodes and to the native aura. */
    aura?: TreeAuraPatch;
    /** Full extraction identity. instanceEffects supplies both the victim pop
     * and returning spear bank shares; the native impale consumption stays intact. */
    recallImpales?: Required<Omit<RecallImpalesEffect, 'type'>>;
    /** Complete rewind payload for a skill with native reduceCooldowns effects. */
    reduceCooldowns?: { seconds: number; fraction: number };
    /** Completed-use cycle identity. World's single cycle grant reads
     * instanceCastCycle; repeated echoes do not advance the counter. */
    castCycle?: NonNullable<SkillDef['castCycle']>;
    /** One complete tree spender contract (or null to suppress native spend), below socket spender precedence.
     * Gate, payment, damage, repeats, projectile counts and UI use instanceChargeCost. */
    chargeCost?: NonNullable<SkillDef['chargeCost']> | null;
    /** Ground minting reads instanceDelivery; follow tracks the caster's center
     * after activation, retaining the original ring geometry and lifetime. */
    ground?: { follow?: true; domain?: GroundDelivery['domain']; pulse?: GroundPulseSpec;
      radius?: number; lingerDuration?: number; tickInterval?: number; pull?: number; pullRadius?: number };
    /** Storm delivery overrides (single-target cycling, target tracking, sky safety, cadence, geometry). */
    storm?: Partial<Pick<StormDelivery, typeof STORM_TREE_KEYS[number]>>;
    /** Carom motor overrides (pinball escalation, duration, speed, magnetism, splash). */
    carom?: Partial<Pick<CaromDelivery, typeof CAROM_TREE_KEYS[number]>>;
    /** Replaces or suppresses (null) the host's native followUp payload. */
    followUp?: FollowUpSpec | null;
    /** Replaces or suppresses (null) the host's native prerequisite gate. */
    gate?: GateSpec | null;
    /** Replaces or adds dynamic resource cost scaling (e.g. life sacrifice). */
    costScaling?: NonNullable<SkillDef['costScaling']>;
    /** Chronomancy field replacements or grant. */
    chrono?: Partial<ChronoSpec>;
    /** Fuse field replacements or grant (delayed detonation). */
    fuse?: FuseSpec;
    /** Crowd-empowerment replacements or grant. */
    empower?: NonNullable<SkillDef['empower']>;
    /** Damage-pool replacements (e.g. burst vs vent mode conversion). */
    pool?: Partial<DamagePoolSpec>;
    /** Overcharge stage/timing replacements. */
    overcharge?: Partial<OverchargeSpec>;
    /** Amalgam fusion replacements (vessel monsterId, cap, per-minion scaling). */
    amalgam?: Partial<NonNullable<SkillDef['amalgam']>>;
    /** Shapeshift vessel replacements (form monsterId, powerFactor, duration). */
    shapeshift?: Partial<ShiftSpec>;
    /** Iron Ward pain-bank replacements. */
    ironWard?: Partial<Omit<IronWardEffect, 'type'>>;
    /** Lite-swarm pour replacements (monsterId, count, scatter, owned). */
    litePour?: Partial<Omit<LitePourEffect, 'type'>>;
    /** Ailment rupture replacements (status, fraction, mul). */
    rupture?: Partial<Omit<RuptureEffect, 'type'>>;
    /** Exhume corpse-mound overrides (monsterId, count). */
    spawnCorpse?: Partial<Omit<SpawnCorpseEffect, 'type'>>;
    /** Minion detonation override or suppression (null spares your minions). */
    detonateMinions?: Partial<Omit<DetonateMinionsEffect, 'type'>> | null;
    /** Conjured cloud overrides or grant (radius, duration, grants, follow, line, look). */
    conjure?: Partial<Omit<ConjureEffect, 'type'>>;
    /** Planted fog/steam bank overrides, grant, or suppression (null). */
    vent?: Partial<Omit<VentEffect, 'type'>> | null;
    /** Grab-throw overrides (impulse, damageMult, handoff). */
    grabThrow?: Partial<Omit<GrabThrowEffect, 'type'>>;
    /** Glass-cage crystalline encasement overrides or suppression (null). */
    glassCage?: Partial<Omit<GlassCageEffect, 'type'>> | null;
    /** Temporal Anchor overrides, grant, or suppression (null). */
    temporalAnchor?: Partial<TemporalAnchorSpec> | null;
    /** Gestalt Array Conductor overrides (sources, mode, damageScale, width, pullRadius, healAlliesPct). */
    gestaltConduct?: Partial<Omit<GestaltConductEffect, 'type'>>;
    /** Poise-reap multiplier replacement or grant. */
    poiseReap?: { mult: number };
    /** Dash delivery overrides (distance, speed, width, decoyDuration, trailZone, onContact). */
    dash?: Partial<Pick<DashDelivery, typeof DASH_TREE_KEYS[number]>>;
    /** Projectile delivery overrides (volley/salvo/ring patterns, trajectory, returns, plantOnLand, explode, etc.). */
    projectile?: Omit<Partial<Pick<ProjectileDelivery, typeof PROJECTILE_TREE_KEYS[number]>>, 'ring' | 'plantOnLand' | 'returns'> & {
      ring?: ProjectileDelivery['ring'] | null;
      plantOnLand?: ProjectileDelivery['plantOnLand'] | null;
      returns?: ProjectileDelivery['returns'] | null;
    };
    /** Blink delivery overrides (range, delay, behindTarget). */
    blink?: Partial<Pick<BlinkDelivery, typeof BLINK_TREE_KEYS[number]>>;
    /** Cone / beam delivery overrides (range, arcDeg, beamFx). */
    cone?: Partial<Pick<ConeDelivery, typeof CONE_TREE_KEYS[number]>>;
    /** Charge-up cast envelope overrides (maxTime, minScale, maxScale, aoeScaleMax, arcTaper, speedAtFull). */
    chargeUp?: Partial<ChargeSpec>;
    /** Rune-weaving effect overrides (runes, autoInvoke). */
    weaveRunes?: Partial<Omit<WeaveRunesEffect, 'type'>>;
    /** Elemental-remnant shedding overrides (elements, count). */
    shedRemnants?: Partial<Omit<ShedRemnantsEffect, 'type'>>;
    /** Contagion spread replacement, grant, or suppression (null). */
    contagion?: ContagionSpec | null;
    /** Static discharge replacement, grant, or suppression (null). */
    discharge?: Partial<DischargeSpec> | null;
    /** Guard stance overrides (arcDeg, shieldLife, moveFactor, parry, bash, pulse). */
    guard?: Partial<GuardSpec>;
    /** Combo-chain replacement or suppression (null condenses into a single-press strike). */
    comboChain?: NonNullable<SkillDef['comboChain']> | null;
    /** Aura delivery envelope overrides (duration, shellGuard, seal, onDeactivate). */
    auraDelivery?: Partial<Pick<AuraDelivery, 'duration' | 'shellGuard' | 'seal' | 'onDeactivate'>>;
    /** Status-shatter payoff replacement or grant. */
    shatterStatus?: NonNullable<SkillDef['shatterStatus']>;
    /** Construct minting and payload selection use the resolved delivery.
     * Kind, invulnerability and ownership remain the native contract. */
    construct?: Omit<Partial<Pick<ConstructDelivery, typeof CONSTRUCT_TREE_KEYS[number]>>, 'breakable' | 'deathBurst' | 'taunt'> & {
      breakable?: ConstructDelivery['breakable'] | null;
      deathBurst?: ConstructDelivery['deathBurst'] | null;
      taunt?: ConstructDelivery['taunt'] | null;
    };
    /** Summon-tree adoption: execute/spawn, pending summons, previews and
     *  replenishment and crew fit read instanceDelivery. Kits and selections union.
     *  duration: 0 explicitly removes the birth's expiry clock. */
    summon?: Partial<Pick<SummonDelivery, 'count' | 'maxActive' | 'capacityMultiple' | 'duration' | 'replenish'
      | 'frame' | 'arts' | 'cohort' | 'channelFormation' | 'channelFormationRelease' | 'monsterId' | 'pool' | 'selectPool' | 'crewSkills' | 'crewAuras' | 'crewMods' | 'escort' | 'shell' | 'crewRules' | 'crewInherit' | 'crewOnDeath' | 'devour' | 'placeAt' | 'strikeRelease'>>;
    /** Host tag changes. Crew skills retain their own attack/spell tags. */
    tags?: { add?: SkillTag[]; remove?: SkillTag[] };
    /** delivery.arcDeg replacement (cone/melee deliveries only). */
    arcDeg?: number;
    /** aim.random.spreadDeg replacement (random-sector aims only). */
    spreadDeg?: number;
    /** ChannelSpec field replacements, folded onto the def's own channel
     *  (M1 adoption: the damage ramp and the stride ramp — pairs 4/5's
     *  fields, audited through instanceChannel). A channel override on a
     *  channel-less skill is an authoring error (boot validation warns);
     *  it resolves inert, never conjures a channel. */
    channel?: {
      ramp?: RampSpec; rampAoe?: RampSpec; rampMove?: RampSpec; move?: ChannelSpec['move']; moveFactor?: number;
      turnRate?: number; interval?: number; maxHold?: number; persist?: ChannelSpec['persist']; release?: ChannelSpec['release'];
      brim?: Partial<BrimSpec>;
    };
    /** WritSpec field replacements (mode, interval, boundDuration, etc.),
     *  folded onto the def's own writ through instanceWrit. */
    writ?: Partial<WritSpec>;
    /** Full revocation payload replacement for skills carrying a writRevoke effect. */
    writRevoke?: Required<Omit<WritRevokeEffect, 'type'>>;
    /** OpticSpec field replacements folded onto the def's own optic through instanceOptic. */
    optic?: Partial<OpticSpec>;
    /** Full convergence payload replacement for skills carrying an opticConvergence effect. */
    opticConvergence?: Required<Omit<OpticConvergenceEffect, 'type'>>;
    /** ArmatureSpec field replacements folded onto the def's own armature through instanceArmature. */
    armature?: Partial<ArmatureSpec>;
    /** Choreography payload replacement for skills carrying an armatureCommand effect. */
    armatureCommand?: Omit<ArmatureCommandEffect, 'type'>;
    /** TelluricSpec field replacements folded onto the def's own telluric through instanceTelluric. */
    telluric?: Partial<TelluricSpec>;
    /** Field-command payload replacement for skills carrying a telluricCommand effect. */
    telluricCommand?: Omit<TelluricCommandEffect, 'type'>;
    /** CaparisonSpec field replacements folded onto the def's own caparison through instanceCaparison. */
    caparison?: Partial<CaparisonSpec>;
    /** Vault/spur payload replacement for skills carrying a caparisonCommand effect. */
    caparisonCommand?: Omit<CaparisonCommandEffect, 'type'>;
    /** SyzygySpec field replacements folded onto the def's own syzygy through instanceSyzygy. */
    syzygy?: Partial<SyzygySpec>;
    /** Culmination/eclipse payload replacement for skills carrying a syzygyCommand effect. */
    syzygyCommand?: Omit<SyzygyCommandEffect, 'type'>;
    /** CultivarSpec field replacements folded onto the def's own cultivar through instanceCultivar. */
    cultivar?: Partial<CultivarSpec>;
    /** Harvest/overbloom payload replacement for skills carrying a cultivarCommand effect. */
    cultivarCommand?: Omit<CultivarCommandEffect, 'type'>;
    /** LeydenSpec field replacements folded onto the def's own leyden through instanceLeyden. */
    leyden?: Partial<LeydenSpec>;
    /** Discharge/implode/overclock payload replacement for skills carrying a leydenCommand effect. */
    leydenCommand?: Omit<LeydenCommandEffect, 'type'>;
  };
  /** Skill-local modifiers granted while this node is spent — folded in
   *  instanceInnateMods, so every stat read (damage, costs, speeds,
   *  previews) sees them with zero adoption cost. */
  mods?: Modifier[];
  /** The passive-choice hybrid: a support gem injected socket-free while
   *  this node is spent (SkillInstance.grafts — derived at recalcSeat,
   *  never saved; the no-second-copy law yields to a socketed twin).
   *  Validated at boot (warn-degrade: an unknown support grants silence). */
  graft?: { support: string; level?: number };
}

/** A BRANCH — the sugar form's authored chain, and the shape every LIMB
 *  view answers in (treeLimbs/treeBranchOfNode/treeSpentBranch: a
 *  graph-form limb synthesizes one from its fork root — engine/skilltree.ts). */
export interface SkillTreeBranch {
  id: string;
  name: string;
  description?: string;
  /** Rung rows in PREREQUISITE ORDER — rung 1 is the identity commitment
   *  (placing it IS the lock), the rest deepen it. For a limb view: the
   *  limb's nodes in BFS order. */
  rungs: SkillTreeNode[];
}

export interface SkillTreeSpec {
  /** The pick opens at inst.level ≥ this (RAW level — points + essence;
   *  never effective level: a fork is a commitment, not a loan from
   *  +level gear). Authored per skill; SKILL_LEVEL_BANDS[0] is the
   *  settled convention. */
  level: number;
  /** THE GRAPH FORM: every node in one list, wired by `links`/`excludes`
   *  (engine/skilltree.ts folds it; the pane draws it). */
  nodes?: SkillTreeNode[];
  /** THE SUGAR FORM (the settled 2×3+1 shape): each branch folds to a rung
   *  chain off the root with the rung-1 nodes forking against each other;
   *  may stand beside `nodes` (the fold appends the explicit list). */
  branches?: SkillTreeBranch[];
  /** The ONE identity-free utility node of the sugar form — a lock-free
   *  root child, pickable any time a point is free. */
  neutral?: SkillTreeNode;
}

/** Find one tree node by id anywhere on the graph (undefined = orphan). */
export function treeNodeOf(def: SkillDef, nodeId: string): SkillTreeNode | undefined {
  return treeGraph(def)?.nodes.get(nodeId)?.node;
}

/** The LIMB a node hangs under — undefined for lock-free ground (that
 *  absence IS the lock exemption) and for orphans. */
export function treeBranchOfNode(def: SkillDef, nodeId: string): SkillTreeBranch | undefined {
  return treeLimbOfNode(def, nodeId);
}

/** The limb this instance is COMMITTED to — derived from spent nodes,
 *  never stored (the orphan-drop law handles authored renames free).
 *  Undefined until a limb node is spent (lock-free spends commit nothing). */
export function treeSpentBranch(inst: SkillInstance): SkillTreeBranch | undefined {
  for (const id of inst.treeNodes ?? []) {
    const b = treeLimbOfNode(inst.def, id);
    if (b) return b;
  }
  return undefined;
}

/** Ability points SPENT on this instance (one per spent id — a rank counts). */
export function treePointsSpent(inst: SkillInstance): number {
  return inst.treeNodes?.length ?? 0;
}

export interface TreeBlock {
  reason: 'path' | 'sealed' | 'fork' | 'level' | 'next' | 'full' | 'passive' | 'unknown'
    | 'hot' | 'foe' | 'dormant';
  line: string;
  remaining?: number;
}

/** THE ONE SPEND PREDICATE (the swapRefusal idiom — engine gate and panel
 *  nodes speak the same words): why this node cannot be spent right now,
 *  or null when it can. A node walked to its full rank is the caller's
 *  no-op check (treeSpentCount vs treeNodeRanks), not a refusal. Order:
 *  the level seal, the lock (treeSealedSet — direct exclusion or a sealed
 *  path, named by treeSealName), the prerequisite chain, the point
 *  budget — so a sealed path says "sealed" rather than "no point free".
 *  Field discipline (swapRefusal) stays the World's own gate on top. */
export function treeNodeBlock(inst: SkillInstance, nodeId: string): TreeBlock | null {
  const tree = inst.def.tree;
  const g = treeGraph(inst.def);
  if (!tree || !g?.nodes.has(nodeId)) return { reason: 'unknown', line: 'no such path' };
  if (inst.level < tree.level) return { reason: 'level', line: `the path opens at level ${tree.level}` };
  const spent = inst.treeNodes ?? [];
  if (treeSealedSet(inst.def, spent).has(nodeId)) {
    const direct = spent.some(id => g.nodes.get(id)?.excludes.has(nodeId));
    return { reason: direct ? 'fork' : 'sealed', line: `${treeSealName(inst.def, spent, nodeId)}'s path is sealed` };
  }
  const missing = treePrereqMissing(inst.def, spent, nodeId);
  if (missing) return { reason: 'path', line: `${missing} comes first` };
  const empowermentBudget = treePointBudget(inst);
  if (empowermentBudget.abilityFree === 0
    && !(empowermentPassive(inst.def, nodeId) && empowermentBudget.passiveFree > 0)) {
    if (empowermentBudget.passiveFree > 0) return { reason: 'passive', line: 'empowerment points can only deepen passive slots' };
    const next = SKILL_LEVEL_BANDS.find(b => b > inst.level);
    return next !== undefined
      ? { reason: 'next', line: `no Ability point free — the next comes at level ${next}` }
      : { reason: 'full', line: 'every Ability point is spent' };
  }
  return null;
}

export function treeNodeRefusal(inst: SkillInstance, nodeId: string): string | null {
  return treeNodeBlock(inst, nodeId)?.line ?? null;
}

/** THE ONE VALIDATION SEAM for every loader — the character save, the
 *  co-op wire and the sim's build minting alike (the attunedForm idiom:
 *  orphans and structure breaks drop with a console note, never a throw).
 *  Enforced in id order: orphan drop, the rank cap (a repeat past the
 *  node's ranks drops), the lock (an id sealed by the kept set drops —
 *  rival forks, and everything only reachable through them), the
 *  prerequisite chain (a node none of whose links is kept drops), and —
 *  when `level` is given — the ordinary and empowerment point budgets.
 *  The sim's hypothesis lever passes no level: structure is grammar,
 *  budget is economy. `quiet` mutes the notes (the census's
 *  terminal walks, which trim by design). */
export function validTreeNodes(
  def: SkillDef, ids: readonly string[], level?: number,
  opts?: { quiet?: boolean; empowermentRank?: number; rarity?: SkillRarity },
): string[] | undefined {
  const note = (id: string, why: string): void => {
    if (!opts?.quiet) console.warn(`[skill tree] '${def.id}': dropped pick '${id}' (${why})`);
  };
  const g = treeGraph(def);
  const kept: string[] = [];
  const empowermentInst = { def, level: level ?? MAX_SKILL_LEVEL, sockets: [], treeNodes: kept,
    rarity: opts?.rarity, empowermentRank: opts?.empowermentRank } as SkillInstance;
  for (const id of ids) {
    const gn = g?.nodes.get(id);
    if (!gn) { note(id, 'no such node'); continue; }
    const have = treeSpentCount(kept, id);
    const empowermentRanks = treeInstanceNodeRanks(empowermentInst, id);
    if (have >= empowermentRanks) {
      note(id, empowermentRanks === 1 ? 'duplicate' : `beyond its ${empowermentRanks} ranks`); continue;
    }
    if (have === 0) {
      if (treeSealedSet(def, kept).has(id)) {
        note(id, `rival path — sealed by the lock (${treeSealName(def, kept, id)})`); continue;
      }
      if (treePrereqMissing(def, kept, id) !== null) {
        note(id, 'rung chain broken — a predecessor is missing'); continue;
      }
    }
    if (level !== undefined) {
      const empowermentBudget = treePointBudget(empowermentInst);
      if (empowermentBudget.abilityFree === 0
        && !(empowermentPassive(def, id) && empowermentBudget.passiveFree > 0)) {
        note(id, `over budget at level ${level}`); continue;
      }
    }
    kept.push(id);
  }
  return kept.length ? kept : undefined;
}

/** The folded spec overrides of every spent node (later spends win field
 *  by field; the channel sub-object merges likewise — rungs re-pin their
 *  identity, so order is authored moot; a repeated rank re-applies the
 *  same scalar fields, idempotent; TreeAuraPatch arrays append per rank). An unpicked instance answers undefined at
 *  the cost of one null check. */
export function instanceTreeOver(inst: SkillInstance): SkillTreeNode['over'] | undefined {
  const ids = inst.treeNodes;
  if (!ids || ids.length === 0) return undefined;
  let out: SkillTreeNode['over'] | undefined;
  for (const id of [...new Set(ids)]) {
    const baseOver = treeNodeOf(inst.def, id)?.over;
    const over = baseOver?.aura ? { ...baseOver, aura: rankTreeAura(baseOver.aura, ids.filter(pick => pick === id).length) } : baseOver;
    if (!over) continue;
    if (!out) { out = over; continue; }
    const next: NonNullable<SkillTreeNode['over']> = { ...out, ...over };
    if (out.aura || over.aura) next.aura = mergeTreeAura(out.aura, over.aura);
    if (out.construct || over.construct) next.construct = { ...out.construct, ...over.construct };
    if (out.ground || over.ground) {
      next.ground = {
        ...out.ground, ...over.ground,
        ...(out.ground?.domain || over.ground?.domain
          ? { domain: mergeTreeDomain(out.ground?.domain, over.ground?.domain) } : {}),
      };
    }
    if (out.storm || over.storm) next.storm = { ...out.storm, ...over.storm };
    if (out.carom || over.carom) next.carom = { ...out.carom, ...over.carom };
    if (out.dash || over.dash) next.dash = { ...out.dash, ...over.dash };
    if (out.projectile || over.projectile) next.projectile = { ...out.projectile, ...over.projectile };
    if (out.blink || over.blink) next.blink = { ...out.blink, ...over.blink };
    if (out.cone || over.cone) next.cone = { ...out.cone, ...over.cone };
    if (out.chargeUp || over.chargeUp) next.chargeUp = { ...out.chargeUp, ...over.chargeUp };
    if (out.weaveRunes || over.weaveRunes) next.weaveRunes = { ...out.weaveRunes, ...over.weaveRunes };
    if (out.shedRemnants || over.shedRemnants) next.shedRemnants = { ...out.shedRemnants, ...over.shedRemnants };
    if (over.discharge === null) next.discharge = null;
    else if (out.discharge || over.discharge) next.discharge = { ...(out.discharge ?? {}), ...(over.discharge ?? {}) };
    if (out.guard || over.guard) {
      next.guard = {
        ...out.guard, ...over.guard,
        ...(out.guard?.bash || over.guard?.bash ? { bash: { ...out.guard?.bash, ...over.guard?.bash } as GuardBashSpec } : {}),
        ...(out.guard?.parry || over.guard?.parry ? { parry: { ...out.guard?.parry, ...over.guard?.parry } as NonNullable<GuardSpec['parry']> } : {}),
      };
    }
    if (out.auraDelivery || over.auraDelivery) next.auraDelivery = { ...out.auraDelivery, ...over.auraDelivery };
    if (out.chrono || over.chrono) next.chrono = { ...out.chrono, ...over.chrono };
    if (out.fuse || over.fuse) next.fuse = { ...(out.fuse ?? {}), ...(over.fuse ?? {}) } as FuseSpec;
    if (out.pool || over.pool) next.pool = { ...out.pool, ...over.pool };
    if (out.overcharge || over.overcharge) next.overcharge = { ...out.overcharge, ...over.overcharge };
    if (out.amalgam || over.amalgam) {
      next.amalgam = {
        ...out.amalgam, ...over.amalgam,
        ...(out.amalgam?.perMinion || over.amalgam?.perMinion
          ? { perMinion: { ...out.amalgam?.perMinion, ...over.amalgam?.perMinion } as NonNullable<SkillDef['amalgam']>['perMinion'] } : {}),
      };
    }
    if (out.shapeshift || over.shapeshift) next.shapeshift = { ...out.shapeshift, ...over.shapeshift };
    if (out.ironWard || over.ironWard) next.ironWard = { ...out.ironWard, ...over.ironWard };
    if (out.litePour || over.litePour) next.litePour = { ...out.litePour, ...over.litePour };
    if (out.rupture || over.rupture) next.rupture = { ...out.rupture, ...over.rupture };
    if (out.spawnCorpse || over.spawnCorpse) next.spawnCorpse = { ...out.spawnCorpse, ...over.spawnCorpse };
    if (over.detonateMinions === null) next.detonateMinions = null;
    else if (out.detonateMinions || over.detonateMinions) next.detonateMinions = { ...(out.detonateMinions ?? {}), ...(over.detonateMinions ?? {}) };
    if (out.conjure || over.conjure) next.conjure = { ...out.conjure, ...over.conjure };
    if (over.vent === null) next.vent = null;
    else if (out.vent || over.vent) next.vent = { ...(out.vent ?? {}), ...(over.vent ?? {}) };
    if (out.grabThrow || over.grabThrow) next.grabThrow = { ...out.grabThrow, ...over.grabThrow };
    if (over.glassCage === null) next.glassCage = null;
    else if (out.glassCage || over.glassCage) next.glassCage = { ...(out.glassCage ?? {}), ...(over.glassCage ?? {}) };
    if (over.temporalAnchor === null) next.temporalAnchor = null;
    else if (out.temporalAnchor || over.temporalAnchor) next.temporalAnchor = { ...(out.temporalAnchor ?? {}), ...(over.temporalAnchor ?? {}) };
    if (out.gestaltConduct || over.gestaltConduct) next.gestaltConduct = { ...out.gestaltConduct, ...over.gestaltConduct };
    if (out.channel || over.channel) {
      next.channel = {
        ...out.channel, ...over.channel,
        ...(out.channel?.brim || over.channel?.brim ? { brim: { ...out.channel?.brim, ...over.channel?.brim } } : {}),
      };
    }
    if (out.writ || over.writ) next.writ = { ...out.writ, ...over.writ };
    if (out.optic || over.optic) next.optic = { ...out.optic, ...over.optic };
    if (out.armature || over.armature) next.armature = { ...out.armature, ...over.armature };
    if (out.telluric || over.telluric) next.telluric = { ...out.telluric, ...over.telluric };
    if (out.caparison || over.caparison) next.caparison = { ...out.caparison, ...over.caparison };
    if (out.syzygy || over.syzygy) next.syzygy = { ...out.syzygy, ...over.syzygy };
    if (out.cultivar || over.cultivar) next.cultivar = { ...out.cultivar, ...over.cultivar };
    if (out.leyden || over.leyden) next.leyden = { ...out.leyden, ...over.leyden };
    if (out.summon || over.summon) {
      next.summon = {
        ...out.summon, ...over.summon,
        ...(over.summon?.pool ? { monsterId: undefined } : over.summon?.monsterId ? { pool: undefined } : {}),
        frame: out.summon?.frame || over.summon?.frame ? { ...out.summon?.frame, ...over.summon?.frame } : undefined,
        cohort: out.summon?.cohort || over.summon?.cohort ? { ...out.summon?.cohort, ...over.summon?.cohort } : undefined,
        arts: out.summon?.arts || over.summon?.arts ? { ...out.summon?.arts, ...over.summon?.arts } : undefined,
        selectPool: union(out.summon?.selectPool, over.summon?.selectPool),
        crewSkills: union(out.summon?.crewSkills, over.summon?.crewSkills),
        crewAuras: union(out.summon?.crewAuras, over.summon?.crewAuras),
        crewRules: [...(out.summon?.crewRules ?? []), ...(over.summon?.crewRules ?? [])],
        crewInherit: [...(out.summon?.crewInherit ?? []), ...(over.summon?.crewInherit ?? [])],
        crewOnDeath: [...(out.summon?.crewOnDeath ?? []), ...(over.summon?.crewOnDeath ?? [])],
        crewMods: [...(out.summon?.crewMods ?? []), ...(over.summon?.crewMods ?? [])],
      };
    }
    if (out.tags || over.tags) {
      next.tags = {
        add: union(out.tags?.add, over.tags?.add),
        remove: union(out.tags?.remove, over.tags?.remove),
      };
    }
    out = next;
  }
  return out;
}

/** The resolved effect view preserves native order and references when plain.
 * Buff modifiers accumulate per invested rank; identity fields replace only
 * their matching buff. No authored definition or modifier array is mutated. */
export function instanceEffects(inst: SkillInstance): SkillEffect[] {
  if (challengeDelivery(inst)) return [];
  if (!inst.treeNodes?.length) {
    const hostOver = inst.followUpHost ? instanceTreeOver(inst.followUpHost) : undefined;
    if (hostOver) {
      let fOut: SkillEffect[] = inst.def.effects;
      if (hostOver.grabThrow && fOut.some(fx => fx.type === 'grabThrow')) {
        fOut = fOut.map((fx): SkillEffect => fx.type === 'grabThrow' ? { ...fx, ...hostOver.grabThrow } : fx);
      }
      if (hostOver.gestaltConduct && fOut.some(fx => fx.type === 'gestaltConduct')) {
        fOut = fOut.map((fx): SkillEffect => fx.type === 'gestaltConduct' ? { ...fx, ...hostOver.gestaltConduct } : fx);
      }
      if (hostOver.glassCage && fOut.some(fx => fx.type === 'glassCage')) {
        fOut = fOut.map((fx): SkillEffect => fx.type === 'glassCage' ? { ...fx, ...hostOver.glassCage } : fx);
      }
      return fOut;
    }
    return inst.def.effects;
  }
  const treeOver = instanceTreeOver(inst);
  let out: SkillEffect[] | undefined;
  const mapOut = (fn: (fx: SkillEffect) => SkillEffect): void => {
    out = (out ?? inst.def.effects).map(fn);
  };
  if (treeOver) {
    if (treeOver.reduceCooldowns) mapOut(fx => fx.type === 'reduceCooldowns' ? { ...fx, ...treeOver.reduceCooldowns } : fx);
    if (treeOver.recallImpales) mapOut(fx => fx.type === 'recallImpales' ? { ...fx, ...treeOver.recallImpales } : fx);
    if (treeOver.writRevoke) mapOut(fx => fx.type === 'writRevoke' ? { ...fx, ...treeOver.writRevoke } : fx);
    if (treeOver.opticConvergence) mapOut(fx => fx.type === 'opticConvergence' ? { ...fx, ...treeOver.opticConvergence } : fx);
    if (treeOver.armatureCommand) mapOut(fx => fx.type === 'armatureCommand' ? { ...fx, ...treeOver.armatureCommand } : fx);
    if (treeOver.telluricCommand) mapOut(fx => fx.type === 'telluricCommand' ? { ...fx, ...treeOver.telluricCommand } : fx);
    if (treeOver.caparisonCommand) mapOut(fx => fx.type === 'caparisonCommand' ? { ...fx, ...treeOver.caparisonCommand } : fx);
    if (treeOver.syzygyCommand) mapOut(fx => fx.type === 'syzygyCommand' ? { ...fx, ...treeOver.syzygyCommand } : fx);
    if (treeOver.cultivarCommand) mapOut(fx => fx.type === 'cultivarCommand' ? { ...fx, ...treeOver.cultivarCommand } : fx);
    if (treeOver.leydenCommand) {
      const lc = treeOver.leydenCommand;
      mapOut(fx => {
        if (fx.type === 'leydenCommand') return { ...fx, ...lc };
        if (fx.type === 'buff' && fx.id === 'leyden_overdrive' && lc.mode === 'overclock_coil') {
          return { ...fx, duration: (fx.duration ?? 5) * 1.3 };
        }
        return fx;
      });
    }
    const leydenOver = treeOver.leyden;
    if (leydenOver && (leydenOver.wardDuration !== undefined || leydenOver.wardSpongeMitigation !== undefined)) {
      mapOut(fx => {
        if (fx.type === 'buff' && fx.id === 'spell_sponge_ward') {
          return {
            ...fx,
            duration: leydenOver.wardDuration ?? fx.duration,
            mods: leydenOver.wardSpongeMitigation !== undefined
              ? fx.mods.map(m => m.stat === 'spongeMitigation' && m.kind === 'flat' ? { ...m, value: leydenOver.wardSpongeMitigation! } : m)
              : fx.mods,
          };
        }
        return fx;
      });
    }
    if (treeOver.shapeshift) mapOut(fx => fx.type === 'shapeshift' ? { ...fx, shift: { ...fx.shift, ...treeOver.shapeshift } } : fx);
    if (treeOver.ironWard) mapOut(fx => fx.type === 'ironWard' ? { ...fx, ...treeOver.ironWard } : fx);
    if (treeOver.litePour) mapOut(fx => fx.type === 'litePour' ? { ...fx, ...treeOver.litePour } : fx);
    if (treeOver.rupture) mapOut(fx => fx.type === 'rupture' ? { ...fx, ...treeOver.rupture } : fx);
    if (treeOver.weaveRunes) mapOut(fx => fx.type === 'weaveRunes' ? { ...fx, ...treeOver.weaveRunes } : fx);
    if (treeOver.shedRemnants) mapOut(fx => fx.type === 'shedRemnants' ? { ...fx, ...treeOver.shedRemnants } : fx);
    if (treeOver.spawnCorpse) mapOut(fx => fx.type === 'spawnCorpse' ? { ...fx, ...treeOver.spawnCorpse } : fx);
    if (treeOver.detonateMinions === null) out = (out ?? inst.def.effects).filter(fx => fx.type !== 'detonateMinions');
    else if (treeOver.detonateMinions) mapOut(fx => fx.type === 'detonateMinions' ? { ...fx, ...treeOver.detonateMinions } : fx);
    if (treeOver.conjure) {
      const conjure = treeOver.conjure;
      const src = out ?? inst.def.effects;
      if (src.some(fx => fx.type === 'conjure')) {
        mapOut(fx => fx.type === 'conjure' ? { ...fx, ...conjure } : fx);
      } else if (conjure.radius !== undefined && conjure.duration !== undefined) {
        out = [...src, { type: 'conjure', radius: conjure.radius, duration: conjure.duration, ...conjure }];
      }
    }
    if (treeOver.vent === null) out = (out ?? inst.def.effects).filter(fx => fx.type !== 'vent');
    else if (treeOver.vent) {
      const vent = treeOver.vent;
      const src = out ?? inst.def.effects;
      if (src.some(fx => fx.type === 'vent')) {
        mapOut(fx => fx.type === 'vent' ? { ...fx, ...vent } : fx);
      } else if (vent.bank && vent.radius !== undefined && vent.duration !== undefined) {
        out = [...src, { type: 'vent', bank: vent.bank, radius: vent.radius, duration: vent.duration }];
      }
    }
    if (treeOver.grabThrow) mapOut(fx => fx.type === 'grabThrow' ? { ...fx, ...treeOver.grabThrow } : fx);
    if (treeOver.glassCage === null) out = (out ?? inst.def.effects).filter(fx => fx.type !== 'glassCage');
    else if (treeOver.glassCage) mapOut(fx => fx.type === 'glassCage' ? { ...fx, ...treeOver.glassCage } : fx);
    if (treeOver.gestaltConduct) mapOut(fx => fx.type === 'gestaltConduct' ? { ...fx, ...treeOver.gestaltConduct } : fx);
  }
  for (const id of inst.treeNodes) {
    const node = treeNodeOf(inst.def, id);
    if (!node) continue;
    const utility = node.utilityEffects;
    if (utility?.length) (out ??= [...inst.def.effects]).push(...utility);
    for (const patch of node.buffs ?? []) {
      out ??= [...inst.def.effects];
      const index = out.findIndex(fx => fx.type === 'buff' && fx.id === patch.id);
      const prior = index >= 0 ? out[index] as BuffEffect : undefined;
      if (!prior && patch.duration === undefined) continue;
      const buff: BuffEffect = { type: 'buff', duration: 0, ...prior, ...patch,
        label: patch.label ?? prior?.label ?? (prior ? undefined : node.name),
        skillTreeGrants: [...new Set([...(prior?.skillTreeGrants ?? []), node.name])],
        mods: [...(prior?.mods ?? []), ...(patch.mods ?? [])] };
      if (index >= 0) out[index] = buff; else out.push(buff);
    }
  }
  return out ?? inst.def.effects;
}

function union<T extends string>(a?: T[], b?: T[]): T[] | undefined {
  return a || b ? [...new Set([...(a ?? []), ...(b ?? [])])].sort() : undefined;
}

/** Resolved host identity, before support grants; never mutates catalog tags. */
export function instanceBaseTags(inst: SkillInstance): SkillTag[] {
  return getInstStructure(inst).baseTags.slice();
}

/** Skill-local mods from every spent node — joined in instanceInnateMods
 *  (the one fold), so damage/cost/speed/preview reads all see them. A
 *  rank is a repeated id, so a ranked node's mods stack per rank here
 *  with no further machinery. Undefined until a mod-bearing node is spent
 *  (transparency: zero cost). */
export function instanceTreeMods(inst: SkillInstance): Modifier[] | undefined {
  const ids = inst.treeNodes;
  if (!ids || ids.length === 0) return undefined;
  let out: Modifier[] | undefined;
  for (const id of ids) {
    const mods = treeNodeOf(inst.def, id)?.mods;
    if (mods?.length) (out ??= []).push(...mods);
  }
  return out;
}

/** A tree may change a native completed-use cycle without editing its def. */
export function instanceCastCycle(inst: SkillInstance): SkillDef['castCycle'] {
  return instanceTreeOver(inst)?.castCycle ?? inst.def.castCycle;
}

/** THE RESOLVED CHANNEL (the M1 audit's channel lane): a spent node's
 *  channel overrides fold onto a COPY of the def's own spec; unpicked —
 *  or channel-less — instances return the def's object untouched
 *  (byte-identical by construction). A Gathered Casting conversion still
 *  wins whole at its call sites (cs.gather ?? this view). */
export function instanceChannel(inst: SkillInstance): ChannelSpec | undefined {
  const delivery = instanceDelivery(inst);
  const base = delivery.type === 'summon' ? delivery.channelFormation?.channel ?? inst.def.channel : inst.def.channel;
  if (!base) return base;
  const over = instanceTreeOver(inst)?.channel;
  if (!over) return base;
  return {
    ...base,
    ...over,
    brim: over.brim && base.brim ? { ...base.brim, ...over.brim } : base.brim,
  };
}

export function instanceChargeUp(inst: SkillInstance): ChargeSpec | undefined {
  const base = inst.def.chargeUp;
  if (!base) return undefined;
  const over = instanceTreeOver(inst)?.chargeUp;
  return over ? { ...base, ...over } : base;
}

/** THE RESOLVED WRIT (engine/writs.ts): folds any spent Art Tree node's
 *  `over.writ` onto a copy of the def's own WritSpec; unpicked or writ-less
 *  instances return the def's object untouched. */
export function instanceWrit(inst: SkillInstance): WritSpec | undefined {
  const base = inst.def.writ;
  if (!base) return undefined;
  const over = instanceTreeOver(inst)?.writ;
  return over ? { ...base, ...over, mode: over.mode ? { ...over.mode } : base.mode } : base;
}

export function instanceOptic(inst: SkillInstance): OpticSpec | undefined {
  const base = inst.def.optic;
  if (!base) return undefined;
  const over = instanceTreeOver(inst)?.optic;
  return over ? { ...base, ...over } : base;
}

export function instanceArmature(inst: SkillInstance): ArmatureSpec | undefined {
  const base = inst.def.armature;
  if (!base) return undefined;
  const over = instanceTreeOver(inst)?.armature;
  return over ? { ...base, ...over } : base;
}

export function instanceTelluric(inst: SkillInstance): TelluricSpec | undefined {
  const base = inst.def.telluric;
  if (!base) return undefined;
  const over = instanceTreeOver(inst)?.telluric;
  return over ? { ...base, ...over } : base;
}

export function instanceCaparison(inst: SkillInstance): CaparisonSpec | undefined {
  const base = inst.def.caparison;
  if (!base) return undefined;
  const over = instanceTreeOver(inst)?.caparison;
  return over ? { ...base, ...over } : base;
}

export function instanceSyzygy(inst: SkillInstance): SyzygySpec | undefined {
  const base = inst.def.syzygy;
  if (!base) return undefined;
  const over = instanceTreeOver(inst)?.syzygy;
  return over ? { ...base, ...over } : base;
}

export function instanceCultivar(inst: SkillInstance): CultivarSpec | undefined {
  const base = inst.def.cultivar;
  if (!base) return undefined;
  const over = instanceTreeOver(inst)?.cultivar;
  return over ? { ...base, ...over } : base;
}

export function instanceLeyden(inst: SkillInstance): LeydenSpec | undefined {
  const base = inst.def.leyden;
  if (!base) return undefined;
  const over = instanceTreeOver(inst)?.leyden;
  return over ? { ...base, ...over } : base;
}

export function instanceChrono(inst: SkillInstance): ChronoSpec | undefined {
  const base = inst.def.chrono;
  const over = instanceTreeOver(inst)?.chrono;
  if (!base && !over) return undefined;
  if (base && over) return { ...base, ...over };
  if (over && over.scale !== undefined && over.duration !== undefined) return over as ChronoSpec;
  return base;
}

export function instanceTemporalAnchor(inst: SkillInstance): TemporalAnchorSpec | undefined {
  const base = inst.def.temporalAnchor;
  const over = instanceTreeOver(inst)?.temporalAnchor;
  if (over === null) return undefined;
  if (!base && !over) return undefined;
  if (base && over) return { ...base, ...over };
  if (over && over.duration !== undefined && over.recordCasts !== undefined && over.replayScale !== undefined) {
    return over as TemporalAnchorSpec;
  }
  return base;
}

export function instanceGauge(inst: SkillInstance, overflowExtra = 0): GaugeSpec | undefined {
  const base = inst.def.gauge ?? socketSpec(inst, 'ultimateGauge');
  if (!base) return undefined;
  if (overflowExtra > 0) {
    return {
      ...base,
      overflow: true,
      bankMult: (base.bankMult ?? 1) + overflowExtra,
    };
  }
  return base;
}

export function instanceEmpower(inst: SkillInstance): SkillDef['empower'] {
  return instanceTreeOver(inst)?.empower ?? inst.def.empower
    ?? (inst.followUpHost ? instanceEmpower(inst.followUpHost) : undefined);
}

export function instanceAmalgam(inst: SkillInstance): SkillDef['amalgam'] {
  const base = inst.def.amalgam;
  if (!base) return undefined;
  const over = instanceTreeOver(inst)?.amalgam;
  return over ? { ...base, ...over, perMinion: { ...base.perMinion, ...over.perMinion } } : base;
}

export function instanceCostScaling(inst: SkillInstance): SkillDef['costScaling'] {
  return instanceTreeOver(inst)?.costScaling ?? inst.def.costScaling;
}

export function instancePoiseReap(inst: SkillInstance): SkillDef['poiseReap'] {
  const hostReap = inst.followUpHost ? instanceTreeOver(inst.followUpHost)?.poiseReap : undefined;
  const ownReap = instanceTreeOver(inst)?.poiseReap ?? inst.def.poiseReap;
  if (hostReap && ownReap) return { mult: Math.max(hostReap.mult, ownReap.mult) };
  return ownReap ?? hostReap;
}

/** Is the pick row OPEN for this instance (the level milestone)? */
export function treePickOpen(inst: SkillInstance): boolean {
  return !!inst.def.tree && inst.level >= inst.def.tree.level;
}

// ---------------------------------------------------------------------------
// Support gems — skill modifiers. Dropped by slain monsters, socketed into
// an unlocked skill, and levelable with skill points. A support is nothing
// but a bundle of skill-local modifiers (plus a tag gate), so any stat the
// engine knows is fair game for a new support.
// ---------------------------------------------------------------------------

export interface SupportDef {
  feveredClause?: true;
  counterseal?: true;
  codicil?: true;
  splitSeal?: true;
  bailiff?: true;
  verdict?: true;
  sameWrit?: true;
  successor?: true;
  passWire?: true;
  inverseStages?: true;
  polishedFace?: true;
  parallelCut?: true;
  sightlineArray?: true;
  collimation?: true;
  bankGuide?: true;
  focalEmber?: true;
  glintBore?: true;
  hookedStar?: true;
  vergePause?: true;
  coronaBeads?: true;
  fieldSustain?: true;
  colliderPair?: true;
  coilCadence?: true;
  carryImpulse?: true;
  sparkGap?: true;
  /** Local field geometry. Stretches multiply along/across the cast axis.
   * Unwind contributions add turns and released length (in field radii). */
  fieldMorph?: {
    stretch?: { along: number; across: number };
    unwind?: { turns: number; length: number };
  };
  fluxImprint?: true;
  railGate?: true;
  cordEyelet?: true;
  cordBarbs?: true;
  trailingSkein?: true;
  snakeRig?: true;
  chosenProxy?: true;
  chargeFloor?: true;
  martialChain?: true;
  vacuumAperture?: true;
  guardRim?: true;
  chiPoint?: true;
  lightningWard?: number;
  /** Additional visual destinations for a mechanic whose scope is unique to this support. */
  presentation?: {
    roles?: readonly import('../data/supportVisuals').SupportRole[];
    counter?: import('../data/supportVisuals').SupportCounter;
    populationCounter?: import('../data/supportVisuals').SupportCounter;
  };
  constructLooks?: ConstructLookOverrides;
  id: string;
  name: string;
  description: string;
  color: string;
  /** Socketable only into skills having at least ONE of these tags. */
  requiresTags?: SkillTag[];
  /** Never socketable into skills having ANY of these tags. */
  excludeTags?: SkillTag[];
  /** THE MECHANISM GATE (the golden rule, 2026-07-21): structural fit
   *  requirements resolved against the LIVE INSTANCE — every named
   *  mechanism (SUPPORT_MECHANISMS registry) must be PRESENT for the
   *  socket to open. Extensibility is the ultimate truth and an honesty
   *  refusal only penultimate: the predicate reads what the instance
   *  mechanically HAS from ANY source (its def, its other sockets, their
   *  grants), so the refusal self-lifts the moment the mechanism arrives
   *  — Alacrity refuses a cooldown-less skill, and fits the same skill
   *  the instant Austerity's levy or a granted magazine stands a clock
   *  up beside it. Never express a refusal as a bespoke skill list. */
  requiresMechanisms?: string[];
  /** Skill-local modifiers granted at level 1. */
  mods: Modifier[];
  /** "Added levels to <tag> skills" (the tag gate is requiresTags). Raises
   *  the EFFECTIVE level past the point cap — perLevel growth keeps
   *  compounding and over-cap thresholds unlock. */
  levelBonus?: number;
  /** Extra levelBonus per GEM level beyond 1 (the total is floored) — a
   *  +1 gem with 0.25/level grants +2 at gem level 5. */
  levelBonusPer?: number;
  /** A TETHER this support grants the skill (Tripwire's bleeding line from a
   *  trap back to you; Lifeline's healing bond to a target). See TetherSpec. */
  tether?: TetherSpec;
  /** An AIM TRANSFORM this support grafts onto the skill (Alternating
   *  Strikes' left-right figure on any melee skill). See AimSpec. */
  aim?: AimSpec;
  /** An OVERCHARGE this support grafts: the host's bar cast becomes a
   *  hold-to-bank-stages cast (see OverchargeSpec — the Overcharge gem).
   *  Converts 'cast', 'perfect' and 'timed' modes; channels/guards refuse
   *  via tag gates. */
  overcharge?: OverchargeSpec;
  /** CONSTRUCT FX this support bolts onto the host's deployed objects —
   *  a standing pulse or an arrival burst (see ConstructFxSpec: Bone
   *  Prison + Pulsing Ramparts = the cage that cooks). */
  constructFx?: ConstructFxSpec;
  /** A META-ACTION this support GRANTS the host skill (shift+key — see
   *  SkillDef.meta). Multiple metas CHAIN: one shift-press fires the
   *  innate meta first, then every socketed grant in SLOT ORDER, one per
   *  META_CHAIN_INTERVAL beat — the player curates the order of operations
   *  by arranging gems (Skeletal Strike before Self-Destruct: lunge, then
   *  the bang). */
  meta?: { skillId: string; label: string };
  /** THE MUNITION CONVERSION (Chambered Casting): the host becomes an
   *  AMMUNITION skill — `rounds` manual-reload uses read at the button as
   *  pips, each cast entirely normal, the empty press converting into
   *  `reloadSkillId` (default DEFAULT_RELOAD_SKILL) through the ordinary
   *  'chargesEmpty' seam. Inert on hosts with a NATIVE bank (one economy
   *  per slot — instanceUseCharges). The gem's `mods` carry the payoff and
   *  `grantsTags: ['munition']` lets the family's gems and tag-filtered
   *  investment compose onto the chambered host. */
  munition?: { rounds: number; reloadSkillId?: string };
  /** A GRANTED orb-shed economy (Abundant Harvest, 2026-07-21 — "unlock
   *  the mechanism if it is missing"): kills by the host SHED the listed
   *  orbs at a low flat floor WHERE NO INNATE SHED EXISTS — the floor
   *  rides GLOBAL orbShedRate sources (passives, gear) but deliberately
   *  NOT the granting gem's own skill-local rate bonus (no
   *  self-compounding); a host that already sheds keeps its innate lane
   *  (floor added flat, the gem's rate bonus multiplying as ever). Read
   *  at World.rollKillOrbs. */
  orbShedGraft?: { chance: number; orbs: string[] };
  /** A GRANTED use-charge economy (Deep Reserves, 2026-07-21 — "the
   *  capacity gem builds the bank it deepens"): on a host with NO native
   *  bank, the graft STANDS ONE UP, shaped by the host's own clock —
   *   · cooldown > 0  → a MAGAZINE on that cooldown (rounds spend freely,
   *     the last press stamps the skill's cooldown as the reload; the
   *     cooldownRecovery/alacrity axis invests in it),
   *   · cooldown 0    → an EMPOWER bank on the `recharge` trickle
   *     (÷ skillChargeRate): rounds are OPTIONAL fuel — a charged press
   *     drinks one for ×(1+empower) MORE, a dry press casts plain. The
   *     spam skill keeps its whole cadence and gains a watchable beat —
   *     never a conversion, never a gate.
   *  Native banks and munition conversions win (one economy per slot,
   *  instanceUseCharges' first-wins order); the gem's ordinary mods
   *  (skillCharges / skillChargeRate) then deepen WHATEVER bank stands. */
  useChargeGraft?: {
    rounds: number; recharge: number; empower: number;
    /** THE PATIENT BANK temper on the granted bank (THE SCALD KIT K2 —
     *  Pressure Seal): the stood-up bank builds ONLY while the bearer stands
     *  still and bleeds while they move (SkillDef.useCharges.still). */
    still?: { bleed: number };
    /** Deep Reserves tempo reservoir: spending a charge hastens cast/attack speed and that cast's cooldown recovery without bypassing cooldowns. */
    reserveHaste?: { cdr: number; speed: number };
  };
  /** A DEVOUR graft (Ravenous Pact): minions of the host skill EAT the
   *  owner's other minions on a beat for healing and a feast-buff (see
   *  DevourSpec — the apex economy, grafted onto any summon). */
  devour?: DevourSpec;
  /** A THRONG SOURCE graft (engine/throng.ts): the host anchor GAINS this
   *  source row — the world-found flavor learns a battle gauge, any brood
   *  learns to trickle. Resolved authored-first + grafts-after
   *  (World.throngSources) so authored pocket claim keys never shift;
   *  gate on requiresTags ['throng'] (the registry-folded capability
   *  word) so the gem never sockets into a skill with no roster to feed. */
  throngSource?: ThrongSourceRow;
  /** FISSURE VOLATILITY: lingering fissure segments randomly RE-LIGHT —
   *  every `interval` seconds each live segment has `chance` to erupt
   *  again at `damageScale` of the roll (the volcanic crag hazard). */
  fissureVolatile?: { interval: number; chance: number; damageScale: number };
  /** FISSURE AFTERSHOCKS (the whack-a-mole movement game): lingering
   *  segments GLOW armed; the CASTER running over one detonates an
   *  aftershock around it (damageScale × the roll, radius × radiusScale),
   *  re-arming after `rearm` seconds. */
  fissureAftershock?: { damageScale: number; radiusScale?: number; rearm: number };
  /** FISSURE ROULETTE (Seismic Waltz — Volcanic Heart's dancing cousin):
   *  every `interval` seconds each live segment may ARM (`chance`) for a
   *  `window`-second beat; the CASTER crossing an armed stretch detonates
   *  it (damageScale × the roll, radius × radiusScale) and the step goes
   *  quiet until the floor deals again. The dance picks the dancer's feet. */
  fissureRoulette?: { interval: number; chance: number; window: number; damageScale: number; radiusScale?: number };
  /** FISSURE RECLOSE (Restless Wound): the wounds REMAIN and close AGAIN —
   *  after the closing pass (granted at `interval`/`damageScale` when the
   *  skill brings none), up to `times` FURTHER passes zip home, each rolled
   *  at `chance` (first miss ends the chain), `interval` seconds apart. */
  fissureReclose?: { chance: number; times: number; interval: number; damageScale: number };
  /** FISSURE PATH WARP: the crack abandons the straight tear (see
   *  FissurePathSpec — 'orbit' rings the caster, 'spiral' unwinds from the
   *  impact, 'serpent' weaves the bearing). First socketed warp wins;
   *  fissureCount fans lay concentric rings / extra spiral arms. */
  fissurePath?: FissurePathSpec;
  /** MELEE FISSURE LASH (Faultfinder): each primary use of the host melee
   *  skill has `chance` to PROJECT a crack out along the strike bearing.
   *  The lash is laid through the HOST instance, so the host's other
   *  fissure gems (volatility, arming, warps, recloses) all ride it — and
   *  the graft grants the 'fissure' tag so they may socket in beside it. */
  meleeFissure?: MeleeFissureSpec;
  /** A TRIGGER conversion (the "Cast on X" meta-gems): the host is no
   *  longer castable — its key ARMS/DISARMS it, and the skill fires when
   *  the owner's play raises the event. See THE TRIGGER DISCIPLINE block
   *  for the engine-enforced golden rules. */
  trigger?: TriggerSpec;
  /** TRIGGER PERMIT (Sequenced Invocation): rides BESIDE a trigger gem and
   *  lifts its cast-time gate — the heavy skill answers the event as a
   *  REAL cast bar in succession, rooted like any bar (castMove /
   *  castMobility investments still walk it). */
  triggerPermit?: true;
  /** GUARD CAST (Guarded Casting — the DELIBERATE cast-while-guarding
   *  lane): the host may be PRESSED while a held stance runs, and the
   *  press is INSTANT — the stance itself is the wind-up, so even a
   *  heavy bar fires as the Lance-Thrust-style combo blow. This field
   *  only lifts the hold-combo refusal and forces the instant; pair it
   *  with `gate: { guard: true }` to LOCK the host to the stance (grey
   *  off-guard, refused at press) and an `addedCooldown` mod to price it
   *  (GUARD_CAST_CFG carries the canonical numbers). Kept separate on
   *  purpose: each piece composes alone. */
  guardCast?: true;
  /** TEACH THE WALL TO ANSWER (Answering Wall): a full GuardBashSpec the
   *  host guard adopts when it has NO innate bash — read at release/break
   *  through guardBashSpec (innate wins, so on a bash-bearing host only
   *  this gem's stat mods land: the dual-use contract). Rides minions
   *  (a summoned shieldbearer's stance answers the same way); gems gate
   *  themselves with requiresTags ['guard'] — the tag fit is the no-op
   *  audit, same as shellGraft. */
  guardBash?: GuardBashSpec;
  /** CARRIER STRAIN: top-level hits with this skill have `chance` to hand
   *  ONE random status from the struck victim to its nearest neighbor —
   *  the hit-borne contagion, with the transplant knobs inline. */
  spreadOnHit?: { chance: number; radius: number; strengthScale?: number; duration?: 'remaining' | 'refresh'; durationScale?: number };
  /** CURSE ON HIT (Hexbrand): the socketed CURSE stops being a cast — its
   *  key DRAWS/SHEATHES it (reserving reservePct of max mana, default
   *  0.25); while drawn, every top-level hit the owner lands ALSO strikes
   *  the victim with the curse at `damageScale` of its roll (default 0.3)
   *  — statuses, procs and ruptures ride the ordinary pipeline, one layer
   *  deep so a hex-strike can never re-apply the hexes. */
  curseOnHit?: { damageScale?: number; reservePct?: number };
  /** LOAD-BEARING FLAW: the host skill's constructs become BREAKABLE by
   *  their owner and DETONATE as they die (see ConstructDelivery.breakable
   *  / .deathBurst — the delivery's own specs win where present). Any
   *  totem skill becomes the conjured-ordnance game, one socket deep. */
  breakableGraft?: {
    ownerMult: number;
    deathBurst: { radius: number; damageScale?: number; fraction?: number; damageType?: DamageType; impactFx?: string };
  };
  /** THE MASS GRAFT (Unmoored): the host skill's constructs stand FREE of
   *  the earth — the body gains real WEIGHT (the mass fabric's citizen:
   *  shoves move it, the bowling lane carries it, walls wound it) instead
   *  of the anchored default. Omit `weight` to derive it from the body's
   *  radius like any monster. Double-edged by design: your wall can be
   *  pushed out of the lane too. */
  massGraft?: { weight?: number };
  /** CORPSE SPAWN (Hiveborn): corpses this skill CONSUMES crawl back out —
   *  `perCorpse` births one per body eaten; `count` instead births a fixed
   *  brood per use (the ghost variant pairs it with an imposed cooldown
   *  via addedCooldown mods). Capped alive per caster. */
  corpseSpawn?: { monsterId: string; perCorpse?: true; count?: number; duration: number; max: number };
  /** BIRTH GRAFT (THE CLUTCH FABRIC — engine/clutch.ts): the host's
   *  LANDINGS bear — a body stands where the delivery resolved (each storm
   *  strike's ring, a flight's honest end, the ground target). Read through
   *  instanceBirth (native birth effects win the slot); gate the gem with
   *  requiresMechanisms ['landing']. */
  birth?: BirthEffect;
  /** THE SUPPORT BASE (engine/supportbase.ts — the gem as an ITEM BASE):
   *  this def is a CHASSIS whose payload is CUT PER COPY at the mint site
   *  (one weighted row per axis, fixed at the vein forever). Ordinary in
   *  every other mannerism; blob-less instances (worn grafts, the matrix's
   *  census, legacy copies) wear THE CANONICAL CUT — each axis's first
   *  row. The socket gate unions the resolved cut's own
   *  requiresMechanisms (Card D: refuse only a cut that cannot work). */
  rollBase?: SupportRollBase;
  /** RANDOM WEAK AURA: each minion of the host is born wearing ONE aura
   *  rolled from this pool, shared with allies in its radius. */
  minionAuraPool?: AuraSpec[];
  /** DOMINATING BLOW: kills with this skill may RAISE the slain to fight
   *  for you (`chance`, living `duration` seconds, at most `max` thralls). */
  dominate?: { chance: number; duration: number; max: number };
  /** SACRIFICE: each cast CONSUMES your nearest minion within `radius`,
   *  dealing `dmgPerLife` MORE damage per point of its remaining life. */
  sacrifice?: { radius: number; dmgPerLife: number };
  /** DURATION AURAS: the host aura no longer reserves — it COSTS its mana
   *  and burns for `seconds` instead. The durationAuraCap stat bounds how
   *  many duration-auras may burn at once (oldest gives way). */
  auraDuration?: { seconds: number };
  /** LIFE RESERVATION: the host aura reserves LIFE instead of mana (the
   *  blood pact — rides the same reservedLife ceiling as overdrive). */
  reserveLife?: true;
  /** HEALING GROUND: the host's No Man's Land field MENDS allies standing
   *  in it (per tick) instead of burning enemies — warcries drop
   *  consecrations (the cleric's slam). */
  healField?: { amount: number; perLevel?: number; fieldVisualId?: string };
  /** FRESH RANKS: minions of the host are born wearing this buff — "the
   *  recently summoned fight harder" as one graft. */
  spawnBuff?: BuffEffect;
  /** ZONE EMITTER graft: the host's lingering ground CASTS `skillId` every
   *  `interval` seconds (the pulse-cadence cursed ground — 2/1/0.5s are
   *  three gems of one shape). `bearing` aims projectile payloads (see
   *  GroundDelivery.emit). */
  zoneEmit?: { skillId: string; interval: number; at?: 'point' | 'enemy'; bearing?: 'random' | 'out' };
  /** MADDENING GROUND: anything standing in the host's lingering ground for
   *  `after` accumulated seconds is driven MAD (the `maddened` status —
   *  it lashes at whatever is nearest, friend or foe). The seconds bank in
   *  the skill's ONE madness bank (World MaddenBank): per frame, across
   *  every placement and every cast, spent by each madness. */
  madden?: { after: number };
  /** SPARK RELEASE ORDER flip (Chaotic Discharge): armed await-release
   *  sparks detonate SHUFFLED instead of in placement order. */
  releaseOrder?: 'placed' | 'random';
  /** HEAL-OVER-TIME conversion (Mending Echoes): the host's direct heals
   *  pour as a restore stream instead — total × `factor` over `seconds`
   *  (slightly stronger, meaningfully slower; the Renew-maker). */
  healOverTime?: { seconds: number; factor: number };
  /** CHARGE-TAP grafts: the host gains these ChargeGainSpec taps while
   *  socketed ("gain Frenzy every 3s while channeling this skill" is a
   *  support). Merged with the skill's own by instanceChargeGain. */
  chargeGain?: ChargeGainSpec[];
  /** BROOD graft: statuses this skill applies carry a spawn clause — the
   *  ticking damage has a chance, per point dealt, to hatch a short-lived
   *  creature serving the applier ("your poisons brood"). See BroodSpec. */
  brood?: BroodSpec;
  /** SUPPORT LEVIES — the infrastructure letting ANY support attach costs
   *  and requirements to its host (PoE's "makes it cost more," generalized):
   *  `gate` demands a threshold before the skill may fire (see GateSpec);
   *  `chargeCost` converts the host into a SPENDER — soft with optional
   *  (Ravening: eat the bank if present, for more) or hard without
   *  (Embargo: can't fire until the bank is there, then spends it). Cost
   *  multipliers and added resource costs are ordinary `mods` (manaCost /
   *  addedManaCost / addedLifeCost) — the third levy needs no new field. */
  gate?: GateSpec;
  /** A SPENDER conversion grafted onto the host (wins over the innate
   *  chargeCost — one spender economy per use — unless it is optional and
   *  the host's own cost is hard: see instanceChargeCost). */
  chargeCost?: SkillDef['chargeCost'];
  /** CURSE → FIELD conversion (Miasma family): the curse skill stops
   *  being a cast and becomes a FIELD that re-afflicts enemies inside on
   *  a beat — 'follow' wears it as a TOGGLED aura around the caster
   *  (reserving reservePct of max mana while it burns); 'ground' plants
   *  it at the cursor as a long-lived, exclusive patch (`duration`
   *  seconds × effectDuration; recasting relocates it). Ticks run the
   *  full hit pipeline at `damageScale` of the roll, so the curse's
   *  statuses, procs and ruptures all ride. */
  curseField?: {
    mode: 'follow' | 'ground';
    radius: number;
    tickInterval?: number;
    damageScale?: number;
    /** follow: fraction of max mana reserved while toggled (default 0.25). */
    reservePct?: number;
    /** ground: patch lifetime, seconds (default 10; × effectDuration). */
    duration?: number;
  };
  /** An AURA baked onto the host's MINIONS at summon (Pyre Legion's
   *  burning ranks — the pylon spec, worn by flesh). */
  minionAura?: AuraSpec;
  /** THE CREW GATE KEY (Resonance): while a gem carrying this rides a
   *  summon skill, the skill's other riding supports BOARD THE CREW —
   *  forwarded into the minions' own skill instances wherever they fit.
   *  Only consulted when CREW_CFG.boarding is 'gated' (the balance lever:
   *  the whole boarding system costs one socket); 'free' boards without
   *  it. The key itself is host-lane cargo — it never forwards, and its
   *  own mods/requiresTags work the summon skill by the ordinary rules.
   *  Non-summon crews (Forgebound proc-conscripts, Hiveborn broods) are
   *  never gated: the proc/graft that minted them was the price. */
  resonance?: true;
  /** A STRIKE-TIMING discipline this support grafts (see StrikeTimingSpec
   *  — Perfect Draw's golden tail, Wandering Mark's roving marker): a
   *  press inside the zone on bar casts, the RELEASE inside the zone on
   *  overcharge holds. */
  strikeTiming?: StrikeTimingSpec;
  /** A SELF-STACK pile this support grafts (Building Rhythm): every real
   *  use of the host feeds mods that exist ONLY inside this instance's
   *  fold — the per-skill frenzy, rented by the socket. WINS over the
   *  skill's own pile (one per use). See SelfStackSpec. */
  selfStack?: SelfStackSpec;
  /** A RESOURCE PUMP this support grafts onto the host (see ConduitSpec):
   *  it runs while the HOST is engaged — its held stance up, its toggle
   *  burning. Stoneblood Conduit drains the bearer's poise to recharge
   *  their raised guard; gate the gem with requiresTags so it only sockets
   *  where an engagement exists to run it. COMPOSES: every socketed pump
   *  ticks beside the skill's own — deliberately no first-wins. */
  conduit?: ConduitSpec;
  /** A TAME-CLAIM graft (Gentling Hand, Beast Master): reshapes the hosting
   *  skill's TameEffect terms — the certain-claim threshold, the sneak-tame
   *  chance, rare bodies, extra bond slots. ADDITIVE across sockets; read
   *  at the claim (tryTame) and at the bond cap (companionCapOf). */
  tameMod?: TameModSpec;
  /** A PROJECTILE TRAIL this support grafts onto the skill (Detonating
   *  Passage's path blasts, Scorched Wake's burning ground). See ProjTrailSpec. */
  trail?: ProjTrailSpec;
  /** A FUSE this support grafts onto the skill (Time Fuse): every
   *  resolution arrives late — the arrears conversion. A socketed graft
   *  WINS over the skill's own. See FuseSpec. */
  fuse?: FuseSpec;
  /** GATHERED CASTING (Gathered Casting): converts the hosting bar-cast
   *  into a brim gather — the skill banks its own cast time and fires on
   *  demand at fill-scaled power. See GatherConvertSpec. */
  gather?: GatherConvertSpec;
  /** A SHELL grafted onto a GUARD skill (Grafted Carapace): while the
   *  stance holds, the guardian ALSO wears a directional shell — the
   *  raised shield's blind side, armored. Pool scales with guardStrength
   *  (the guard-hall economy); installed at the raise, stripped when the
   *  stance drops (release, parry-end, or a stun). */
  shellGraft?: {
    shellVisual?: string;
    side?: 'rear' | 'front' | 'all';
    arcDeg?: number;
    max: number;
    perLevel?: number;
    regenDelay?: number;
    regenRate?: number;
    color?: string;
  };
  /** A FISSURE TRAIL this support grafts onto the skill's projectiles —
   *  every shot becomes the tear-head of a travelling crack (Sundering
   *  Flight). See FissureTrailSpec. */
  fissureTrail?: FissureTrailSpec;
  /** A TARGETING spec this support grafts onto the skill (a socketed graft
   *  WINS over the innate one): Closing Instinct hands any movement skill
   *  Closing Fang's auto-lunge — the dash picks its own prey. Use
   *  fallback 'aim' so an empty field never refuses the button. */
  targeting?: TargetingSpec;
  /** A TURRET conversion (Risen Offering): a lingering GROUND skill is
   *  planted as a construct at the CASTER's feet instead of at the mark —
   *  the zone (domain and all) rides the turret and dies with it, and the
   *  turret CASTS `castSkillId` at enemies inside the zone's radius.
   *  `look` names the effigy's part-grammar portrait (data/looks.ts) so a
   *  turret support carries its own body, never the generic totem post. */
  turret?: { castSkillId: string; life?: number; look?: string };
  /** A ground CASCADE this support grafts onto the skill (Spell Cascade's
   *  displaced repeats, Seismic March's rippling wave). See GroundCascadeSpec. */
  cascade?: GroundCascadeSpec;
  /** A ground PULSE this support grafts onto the skill (Buried Charge's
   *  second detonation): any placement becomes dormant ground that blows
   *  AGAIN. A socketed graft wins over the skill's own. See GroundPulseSpec. */
  pulse?: GroundPulseSpec;
  /** A FOLLOW-UP CAST this support grafts (Reaper's Encore): the payload
   *  fires free a beat after every completed real use of the host. Specs
   *  MERGE with the skill's own — the tether rule. See FollowUpSpec. */
  followUp?: FollowUpSpec;
  /** WORN GROUND (Carried Edge): the host's lingering placements RIDE the
   *  caster (Zone.follow) instead of standing where cast — the sweep's arc
   *  keeps its own trajectory, only the anchor walks with you. */
  zoneFollow?: true;
  /** A LINGERING-FUME graft (Creeping Fumes): the host's placements gate
   *  their ticks on `after` seconds of continuous occupant breath — and,
   *  with `domain`, the zone's domain soaks in on the same clock. A
   *  socketed graft wins over the delivery's own exposure. */
  exposure?: { after: number; domain?: true };
  /** GROWTH this support grafts onto lingering ground (Overgrowth): the
   *  zone SWELLS while it lives, radius units/s — the delivery's own grow
   *  is the innate base and wins when present. */
  zoneGrow?: number;
  /** A SIZE ENVELOPE this support grafts onto lingering ground (Ebbing
   *  Ground's closing throat, Blooming Ground's seed-to-field): the zone
   *  BREATHES over its whole linger on a named curve. A socketed graft
   *  WINS over the delivery's own sizeOver — see SizeEnvelopeSpec. */
  zoneSizeOver?: SizeEnvelopeSpec;
  /** A CADENCE warp this support grafts (Accelerando / Ritardando): every
   *  BEAT the host's placements keep — pulse gaps, cascade skips, emitter
   *  salvos — multiplies its interval by this per beat. OVERRIDES the
   *  specs' own intervalStep. <1 quickens like the settling ball; >1
   *  spreads the tolls out. One knob, every clock. */
  cadence?: { intervalStep: number };
  /** A PER-CAST VARIANCE this support grafts (Unstable Compression's
   *  wandering footprint on any area skill) — the host re-rolls its own
   *  size every cast. WINS over the skill's innate variance. */
  variance?: VarianceSpec;
  /** A SEQUEL this support grafts (Parting Gift): the host's flights cast
   *  the named skill where they END. WINS over the delivery's own. */
  sequel?: SequelSpec;
  /** A CONTAGION this support grafts (Epidemic): the host's victims may
   *  re-release it from themselves. WINS over the skill's own. */
  contagion?: ContagionSpec;
  /** A PENDULUM this support grafts onto lingering ground zones (the
   *  Metronome gem): the facing swings out-and-back — the exact back-and-
   *  forth stroke Reaver's Sweep retired when it learned the single pass. */
  pendulum?: { arcDeg: number; period: number };
  /** An ECHO RIDER this support grafts: each completed use of the host
   *  skill raises/refreshes a ghost that re-casts the HOST instance —
   *  sockets and all (Phantasmal Echo's sentry, Ancestral Call's one-swing
   *  glide ghost). See EchoRiderSpec. */
  echo?: EchoRiderSpec;
  /** A SUMMON graft: on a construct-delivery skill, the spawn becomes this
   *  real MINION instead (Vessel of Shadow) — exclusive by construction,
   *  so no echo behavior survives the conversion. */
  summon?: SummonDelivery;
  /** Twin-Seat Howdah graft: equips summoned Caparison steeds/howdahs with an
   *  extra dorsal turret seat staffed by an autonomous Clockwork Outrider. */
  caparisonOutrider?: { extraSeats: number; outriderId: string };
  peytral?: true;
  rowel?: true;
  castBallast?: true;
  shoeCaltrops?: true;
  revivalBridle?: true;
  /** ULTIMATE GAUGE GRAFT (Soul-Priced Pact / Hour of the Martyr): grafts a
   *  GaugeSpec onto a gauge-less host Ultimate — either converting its base
   *  cooldown into a pure event-fed Soul Gauge (`!cooldownPer`) or attaching a
   *  two-phase hastening/overflow bank alongside its cooldown (`cooldownPer`). */
  ultimateGauge?: GaugeSpec;
  /** Tags this support GRANTS the skill while socketed — Dive Bomb makes a
   *  dash 'aoe', which is what lets No Man's Land socket in beside it.
   *  Granted tags count for OTHER supports' gates and for stat contexts. */
  grantsTags?: SkillTag[];
  /** Additional modifiers per level beyond 1 (scaled by level - 1). */
  perLevel?: Modifier[];
  maxLevel?: number;      // default MAX_SUPPORT_LEVEL
  /** Relative drop weight. */
  weight: number;
  /** Never drops below this ZONE level (bracket lever; absent = anywhere). */
  minDropLevel?: number;
  /** Tags used for DROP weighting (GEM_DROP_CFG.tagWeights / gemBias).
   *  Defaults to requiresTags — override when a support's drop identity
   *  differs from what it sockets into. */
  dropTags?: SkillTag[];
}

export const MAX_SUPPORT_LEVEL = 5;

export interface SupportInstance {
  def: SupportDef;
  level: number;
  /** THE CUT (rollBase chassis only — engine/supportbase.ts): rolled once
   *  at the mint site and fixed forever; rides bag/socket/save/corpse
   *  verbatim. Absent = the canonical cut (worn grafts, the census face,
   *  legacy copies). */
  rolled?: SupportRolled;
  /** The 'gauge' trigger's live count (combat-transient — resets with the
   *  session, like a cooldown mid-cast; deliberate, a dial if she asks). */
  gauge?: number;
  /** FORWARDED from a summon skill's socket onto this minion-owned skill
   *  instance (world.forwardSummonSockets) — stripped and re-minted whenever
   *  the summon's sockets change. Never appears on a player-owned instance,
   *  never saved (minions are transient). */
  forwarded?: true;
  /** THE FORWARD PRICE (construct lanes only): numeric mod values of this
   *  forwarded copy fold at ×scale (CONSTRUCT_FORWARD_CFG per kind).
   *  Absent on minion-crew forwards — Resonance's socket is their price. */
  forwardScale?: number;
  /** THE KEEPER'S MARK (salvageLock intent): a locked loose gem refuses
   *  salvage on BOTH lanes and every salvageBulk sweep passes it by. */
  locked?: boolean;
}

/** Default socket count for instances not minted as drops (monster kits). */
export const SOCKETS_PER_SKILL = 3;

// --- Skill rarity: dropped skill gems carry it; it decides their sockets ----

export type SkillRarity = 'common' | 'magic' | 'rare' | 'legendary';

/** Weights total 100, so each reads directly as a drop percent. The mass
 *  sits on the floor tier — the class kit mints there (CLASS_KIT_RARITY),
 *  so nearly any wild find outdrops the cradle — and the crown tier is a
 *  FIND (~1-in-50), never a schedule. */
export const SKILL_RARITIES: Record<SkillRarity, {
  label: string; color: string; sockets: number; weight: number;
}> = {
  common:    { label: 'Common',    color: '#b8b8b8', sockets: 1, weight: 54 },
  magic:     { label: 'Magic',     color: '#7a9ae8', sockets: 2, weight: 30 },
  rare:      { label: 'Rare',      color: '#e8d44a', sockets: 3, weight: 14 },
  legendary: { label: 'Legendary', color: '#e87a3a', sockets: 4, weight: 2 },
};

/** The tier the CLASS KIT mints at — creation starters, the reacquire
 *  hatch, and the merc baseline template alike. The ladder's FLOOR: the
 *  pre-bound bar is a starting point, not a find, so nearly any drop
 *  (more sockets on the same skill, or a new skill outright) reads as an
 *  upgrade. Authored gifts (Mireille's flasks) choose their own tier. */
export const CLASS_KIT_RARITY: SkillRarity = 'common';

/** Roll a rarity from a uniform [0,1) sample. */
export function rollSkillRarity(roll: number, ceiling?: SkillRarity): SkillRarity {
  const all = Object.entries(SKILL_RARITIES) as [SkillRarity, { weight: number }][];
  const entries = ceiling ? all.slice(0, all.findIndex(([id]) => id === ceiling) + 1) : all;
  let total = 0;
  for (const [, def] of entries) total += def.weight;
  let r = roll * total;
  for (const [rarity, def] of entries) {
    r -= def.weight;
    if (r <= 0) return rarity;
  }
  return 'common';
}

/** Roll a rarity from a uniform [0,1) sample over an AUTHORED weight table
 *  (an OFFERED gem's own ladder — the bounty board's card, a future named
 *  reward): a missing or zero weight EXCLUDES the tier (weight 0 on common
 *  is "never below Magic"); an all-zero table falls back to the standing
 *  drop ladder so no row can hand out nothing. Ladder order is
 *  SKILL_RARITIES' own. */
export function rollSkillRarityWeighted(roll: number, weights: Partial<Record<SkillRarity, number>>): SkillRarity {
  const ids = Object.keys(SKILL_RARITIES) as SkillRarity[];
  let total = 0;
  for (const id of ids) total += Math.max(0, weights[id] ?? 0);
  if (total <= 0) return rollSkillRarity(roll);
  let r = roll * total;
  for (const id of ids) {
    r -= Math.max(0, weights[id] ?? 0);
    if (r <= 0) return id;
  }
  return ids[ids.length - 1];
}

/** The LOWEST rarity an authored weight table can hand out (its floor) —
 *  the card's honest words ("Magic or finer"); null for an all-zero table. */
export function skillRarityFloor(weights: Partial<Record<SkillRarity, number>>): SkillRarity | null {
  for (const id of Object.keys(SKILL_RARITIES) as SkillRarity[]) if ((weights[id] ?? 0) > 0) return id;
  return null;
}

/** A skill as OWNED by an actor: definition + level + socketed supports. */
export interface SkillInstance {
  /** Host of a cast-specific counterseal, for socket changes and field cleanup. */
  writSource?: SkillInstance;
  /** Charges committed to this cast copy by a successful manual tap sequence. */
  leydenPaid?: number;
  guardRimReduction?: number;
  /** Element imprinted on this cast of a field's emitted payload. */
  fieldElement?: DamageType;
  barrageIndex?: { next: number };
  railCast?: boolean;
  opticalUse?: number;
  prismComponent?: DamageType;
  summonSchools?: string[];
  summonArtCast?: SummonArtCast;
  frameCast?: FrameCast;
  frameExclusions?: ReadonlySet<number>;
  frameReceipts?: Set<number>;
  frameHost?: SkillInstance;
  frameHeal?: { remaining: number };
  /** Shared by recipients of this single cast, including delayed healing. */
  carriedFieldMend?: () => void;
  /** Structural prototype for transient per-cast shallow clones (`CarriedFields.prepare`). */
  memoProto?: SkillInstance;
  cohortCast?: CohortCast;
  cohortHeal?: { remaining: number; base: number; cap: number };
  summonCommandHost?: SkillInstance;
  /** Captured projectile disciplines and provenance; never saved. */
  projectileHost?: SkillInstance;
  projectileRole?: 'primary' | 'payload';
  projectileSpec?: ProjectileArtsSpec;
  projectileCast?: ProjectileArtCast;
  projectileContact?: { direction: number; depth: number; hits: number[]; power: number };
  guardArtsHost?: SkillInstance;
  guardArtsPayload?: true;
  /** Captured attack-sequence provenance; never persisted. */
  sequenceHost?: SkillInstance;
  sequenceRole?: 'primary' | 'payload';
  /** Transient challenge payload ownership; never part of saved investment. */
  challengeHost?: SkillInstance;
  /** Flask follow-up provenance; transient and never serialized. */
  followUpHost?: SkillInstance;
  /** Transient invocationHost provenance; released fields retire with this exact host. */
  invocationHost?: SkillInstance;
  /** Transient payload provenance: deferred/non-projectile proc hits keep their depth. */
  procChainDepth?: number;
  def: SkillDef;
  level: number;
  sockets: (SupportInstance | null)[];
  /** Dropped gems carry a rarity (it set their socket count). */
  rarity?: SkillRarity;
  /** Saved legendary merge investment; omitted means rank zero. */
  empowermentRank?: number;
  /** INSTANCE-LOCAL modifiers stamped by the minting context (an
   *  Invocation's last-rune conversion, future item affixes) — merged into
   *  instanceMods for this instance's whole life, zones and all. */
  extraMods?: Modifier[];
  /** Derived host-tree investment for a combo finisher; rebuilt on every
   * comboStepOf read, separate from its own level and socket modifiers. */
  comboTreeMods?: Modifier[];
  /** GRAFTS — the skill-mutator lane: support-gem payloads attached WITHOUT
   *  occupying a socket. hostSockets appends them after the real sockets
   *  (same fixpoint tag admission), so mods/riders/cast-on-X/forwarding all
   *  see them uniformly. DERIVED state, never saved: recalcSeat rebuilds it
   *  from meta.grafts (bound passive powers — see data/passiveChoices.ts
   *  GraftSpec); future mutator sources (uniques, boons) push here too. */
  grafts?: SupportInstance[];
  /** Derived summon-pact admission; real socketed Resonance remains independent. */
  nativeCrewFactions?: string[];
  /** The HOST skill this instance was minted to serve (meta payloads,
   *  combo steps) — minionCast orders scope to the host's minions. */
  hostSkillId?: string;
  /** Additional investment context supplied by the source of a borrowed cast.
   * The spell's own definition still controls its identity and socket admission. */
  sourceContextTags?: readonly SkillTag[];
  /** THE BEAT MARK (2026-09-11): the comboChain host this instance is a
   *  STEP of. The cast ring records a completed step as the HOST's own
   *  beat (its sid) wearing the step's own tags — one key walked it, so
   *  a repeat grammar (Ostinato) reads jab, jab, CROSS as three of one
   *  skill, while element/lane keys still read what actually fired.
   *  Stamped only by World.comboStepOf; converts and metas never wear it
   *  (a Whistle is honestly another art). */
  chainOf?: string;
  /** THE GRIMOIRE: the bestiary form this instance is attuned to (a monster
   *  def id; only read on `delivery.grimoire` summons). Set through
   *  World.attuneSpectre — mastery-gated — and serialized with the
   *  character; per INSTANCE, never per character. */
  attunedForm?: string;
  /** THE SKILL-MODE TREES: spent tree-node ids (M0: at most ONE — the
   *  rung-1 pick; exclusivity is the mutator's law, World.pickTreeNode).
   *  Sparse-serialized with the character (the attunedForm idiom):
   *  validated on load, orphaned ids drop with a console note. */
  treeNodes?: string[];
  /** Saved player preference; absent means replenishment starts enabled. */
  replenishmentPaused?: true;
  /** GRANTED: a reacquired class-starter spark. Worth NOTHING everywhere
   *  value is minted — zero salvage essence, zero font offerings — so the
   *  softlock rescue hatch can never become a currency loop. Worthless is
   *  not LICENSED: the spark is learn-gated and cast-bound like the wake's
   *  own copy (World.castReqRefusal). */
  granted?: boolean;
  /** THE DEV GIFT (World.devThrongGrant / devGrabGrant): seated straight
   *  into the book past the learn gate — castReqRefusal passes it by.
   *  TRANSIENT: never saved or wired (a reload rebuilds an ordinary granted
   *  gem; the lever re-stamps it on the next grant). The hatch's re-kindled
   *  spark never wears it. */
  devGift?: true;
  /** THE GRANTED SKILL (skillgrant_<id> — THE LEGEND FABRIC): DERIVED,
   *  never saved. Set on an instance World.recalcSeat minted from a worn
   *  grant; the value names its source for the panels ("granted by The
   *  Cindervigil"). Such an instance lives on the SEAT (Seat.grantedInsts),
   *  never in the learned book: no unlearn, no essence leveling, no learn
   *  gate — its level is the grant's fold, its sockets ride the item. */
  grantedBy?: string;
  /** Transient identity of the item hosting this grant's sockets and tree. */
  grantedHostUid?: number;
  /** Derived companion grant: separate from the player's manual summon pool. */
  companionGrant?: boolean;
  /** Canonical account item that supplies this summon, never inferred from a name. */
  relicSource?: string;
  /** THE KEEPER'S MARK (salvageLock intent): a locked carried gem refuses
   *  salvage on BOTH lanes and every salvageBulk sweep passes it by. */
  locked?: boolean;
  /** DERIVED, never saved: +levels granted by the OWNER's gear/passives
   *  (the classSkill_<classId> stat family — "+1 to Summoner Skills").
   *  recalcSeat recomputes it from the live sheet whenever the build moves;
   *  effectiveSkillLevel simply reads it, so all sixteen call sites see the
   *  bonus without threading an actor through them. */
  bonusLevels?: number;
  /** Per-instance state for stateful skills (Mark/Recall's stored point,
   *  Unleash's last-use timestamp, the combo chain's cursor). */
  state?: {
    hivecall?: import('./hivecall').HivecallState;
    markPos?: { x: number; y: number } | null;
    markTier?: number;
    lastUseAt?: number;
    supportFiredAt?: Record<string,number>;
    /** Presentation only. Neither combat nor saves consume these samples. */
    supportPulses?: Record<string, import('./supportPresentation').SupportPulse>;
    supportUseAt?: number;
    /** The PRESS moment of the current/last use (stamped in useSkill's
     *  main path) — the Unleash bank's rest window ENDS here, so a cast
     *  bar's own runtime never banks its own seals. */
    pressAt?: number;
    /** Brewed Readiness: stack progress (0..5), accruing +1 stack per full effective cooldown while ready and unpressed (>8s base cooldown). */
    fermentT?: number;
    /** THE AWAKENING (skill-mode trees): world seconds when this skill last
     *  completed a level band and minted an Ability point — the bar slot's
     *  pip BLOOMS for VIS_CFG.treeTell.bloomSec after it (the shown tell;
     *  the popup is opt-in). Transient. */
    treeAwokeAt?: number;
    /** THE GAUGE (engine/gauge.ts): the bank's points, the lockout's
     *  remaining seconds, and the last press's POWER (the partial/overflow
     *  law — read by the execution's damage, counts and powerStacks
     *  buffs). Transient — a fresh session starts empty. */
    gauge?: number;
    gaugeLock?: number;
    gaugePower?: number;
    /** COMBO CHAIN cursor: the step the NEXT press casts (0 = base) and
     *  when the last press landed (the window clock). `comboSelf` is THE
     *  REPEATED STEP's hand-off: a chain naming its own host as a step
     *  (jab, jab, CROSS) plays the host's own press for that beat, and
     *  the commit site walks the cursor on from here instead of re-arming
     *  step one. Transient. */
    comboIdx?: number;
    comboAt?: number;
    comboSelf?: number;
    /** CAROMS: anchors collected so far + the last press's time (window). */
    anchors?: { x: number; y: number }[];
    anchorsAt?: number;
    /** TRIGGER GEMS (SupportDef.trigger — all transient, reset on load):
     *  the key's arm/disarm latch, the ICD clock, the damage-taken bank,
     *  and the chain-depth stamp of the last trigger-firing (rule 4). */
    triggerOff?: boolean;
    trigReadyAt?: number;
    trigAccum?: number;
    trigDepth?: number;
    /** SEQUEL chain depth (SequelSpec): how many completion-casts deep
     *  this instance was minted — the authored-cycle lid. */
    seqDepth?: number;
    /** SELF-STACKS (SelfStackSpec): the pile this instance built by being
     *  cast, and the bleed clock until the next peel/drop. Transient —
     *  a fresh session starts cold, like every ramp. */
    stackN?: number;
    stackT?: number;
    /** CONTAGION lineage (ContagionSpec): this release-cast's generation
     *  and the actors the chain has already infected (the shared set rides
     *  the whole lineage — the wave only travels outward). */
    contagion?: { gen: number; seen: Set<number>; from?: {x:number;y:number} };
    /** THE THRONG (transient source clocks, reset on load): the hit-fed
     *  gauge (0..100), the next mote condensation time, the onCrit icd
     *  stamp, and the trickle brood's next-body time (undefined = the
     *  clock stands DISARMED at cap). Gauge fill survives zone hops (it
     *  rides the instance), never the session — a fresh boot starts
     *  cold, like every ramp. */
    throngGauge?: number;
    throngEvolutionGauge?: number;
    throngEvolutionClock?: number;
    throngMoteAt?: number;
    throngCritAt?: number;
    throngTrickleAt?: number;
    /** Fractional carry-over on throngYieldCount so +25% yield accrues bonus bodies on 1-body trickles/motes. */
    throngYieldCarry?: number;
    /** Wave C per-instance runtime state: */
    borrowedHasteDebt?: number;
    envenomedLastAt?: number;
    envenomedArmed?: boolean;
    envenomedStampedAtPress?: number;
    hexBlastReadyAt?: number;
    heldNotes?: number;
    heldNoteAcc?: number;
    keenStudyCaptured?: string;
    keenStudyReadyAt?: number;
    lingeringMomentReadyAt?: number;
    resoundingCodaReadyAt?: number;
    pulsingRampartHitUntil?: Map<number, number>;
    reserveChargeSpent?: boolean;
    quickDrawFocused?: boolean;
  };
}

export function makeSkillInstance(def: SkillDef, level = 1, sockets = SOCKETS_PER_SKILL): SkillInstance {
  return { def, level, sockets: new Array(sockets).fill(null) };
}

/** Mint a skill gem AT a rarity — socket count derived from the ladder, the
 *  rarity stamped on the instance. THE one mint every granted, dropped, and
 *  commissioned gem shares, so "rarity decides sockets" can never drift
 *  from the SKILL_RARITIES table at any individual site. */
export function makeSkillGem(def: SkillDef, level: number, rarity: SkillRarity): SkillInstance {
  const inst = makeSkillInstance(def, level, SKILL_RARITIES[rarity].sockets);
  inst.rarity = rarity;
  return inst;
}

export function skillMaxLevel(def: SkillDef): number {
  return def.leveling?.maxLevel ?? MAX_SKILL_LEVEL;
}

export function supportMaxLevel(def: SupportDef): number {
  return def.maxLevel ?? MAX_SUPPORT_LEVEL;
}

function allowsSupport(skill: SkillDef, sup: SupportDef): boolean {
  if (sup.requiresTags?.length === 1 && sup.requiresTags[0] === 'ultimate' && !skill.ultimate) return false;
  const policy = skill.castPolicy?.supports;
  return policy !== false && !policy?.exclude.includes(sup.id);
}

export function supportFits(sup: SupportDef, skill: SkillDef): boolean {
  return allowsSupport(skill, sup) && supportFitsTags(sup, skill.tags);
}

/** SupportDef keys that carry NO payload — identity, socket gating, and
 *  drop plumbing. Everything else on a def is a payload of some kind. */
const SUPPORT_IDENTITY_FIELD_LIST = [
  'presentation',
  'id', 'name', 'description', 'color', 'requiresTags', 'excludeTags',
  'requiresMechanisms', 'constructLooks', // presentation only; no mechanical ablation unit
  'maxLevel', 'weight', 'minDropLevel', 'dropTags',
] as const satisfies readonly (keyof SupportDef)[];

/** Payload fields that DEMAND the player's seat — key latches (triggers,
 *  curse draws), held bars (overcharge), press disciplines (strike timing),
 *  the shift layer (metas), reservation economies the minion AI doesn't
 *  manage (aura conversions), and threshold/spender economies that would
 *  BRICK an autonomous caster (gates, charge costs). A support carrying ANY
 *  of these never forwards to minions — whole-gem, no field surgery. It
 *  still sockets and works the summon skill itself by the ordinary rules. */
const MINION_SEAT_BOUND_FIELD_LIST = [
  'feveredClause', 'successor', 'bailiff',
  'trigger', 'triggerPermit', 'overcharge', 'meta', 'strikeTiming', 'martialChain', 'chiPoint',
  'curseOnHit', 'curseField', 'auraDuration', 'reserveLife',
  'gate', 'chargeCost',
  // The granted shed is the KEEPER's orb economy (rollKillOrbs reads the
  // slaying hero's sockets) — a forwarded copy would open an un-normalized
  // minion orb fountain; the court-carry question is a deliberate later
  // pass, not a default.
  'orbShedGraft',
  // Not seat-bound in spirit — it's the crew gate's KEY itself (Resonance).
  // Listed here so the key never forwards a copy of itself aboard: it
  // serves the host lane, opening the door for the cargo beside it.
  'resonance',
  // A press discipline: the deliberate mid-stance combo press is the
  // player's verb (minion casters neither hold the seat's stances nor
  // read its hold-combo gate — the automated guardBeat lane is already
  // seat-bound through 'trigger').
  'guardCast',
  // The CLAIM is the keeper's verb: tryTame and the bond cap read it on
  // the casting seat — a forwarded copy aboard a beast would be dead weight.
  'tameMod',
  // The GATHER is the keeper's verb too (tameMod's throng sibling): the
  // source executors (pocket boot, the sweep clocks, the hit/kill hooks)
  // read grafted rows off the KEEPER's bar instance — a copy aboard a
  // throng body would be dead weight, and throng bodies take no forwarded
  // gems anyway (the no-crew-forwarding law).
  'throngSource',
  // Saddle and bond inscriptions serve the host. A bridled beast reads its keeper's gunner directly.
  'caparisonOutrider', 'peytral', 'rowel', 'castBallast', 'shoeCaltrops', 'revivalBridle',
  // Ultimate-scoped gauge conversion belongs to the seat's Ultimate bar.
  'ultimateGauge',
] as const satisfies readonly (keyof SupportDef)[];
export const MINION_SEAT_BOUND_SUPPORT_FIELDS: ReadonlySet<string> =
  new Set(MINION_SEAT_BOUND_FIELD_LIST);

/** Everything else RIDES MINIONS by default — supports forwarded from a
 *  summon skill's sockets into the minted minions' own skill instances are
 *  read by the same cast pipeline the player uses (minions cast through
 *  useSkill; grafts read through socketSpec/instanceX; z.caster is the
 *  minion, so aftershock dances, worn ground, tethers, even nested summon
 *  grafts all genuinely work). Listed EXPLICITLY only so the partition
 *  below is compile-checked: adding a SupportDef field without deciding
 *  its seat-bound-or-rides fate is a tsc error naming the field. */
const MINION_RIDABLE_FIELD_LIST = [
  'counterseal', 'sameWrit', 'codicil', 'verdict', 'passWire', 'splitSeal',
  'polishedFace', 'parallelCut', 'sightlineArray', 'collimation', 'bankGuide', 'focalEmber', 'glintBore',
  'hookedStar', 'vergePause', 'coronaBeads', 'fieldSustain', 'colliderPair',
  'coilCadence', 'carryImpulse', 'sparkGap', 'fieldMorph', 'fluxImprint', 'railGate',
  'cordEyelet', 'cordBarbs', 'trailingSkein', 'snakeRig', 'chosenProxy',
  'mods', 'perLevel', 'levelBonus', 'levelBonusPer', 'grantsTags',
  'tether', 'aim', 'constructFx', 'devour',
  'fissureVolatile', 'fissureAftershock', 'fissureRoulette',
  'fissureReclose', 'fissurePath', 'meleeFissure',
  'spreadOnHit', 'breakableGraft', 'massGraft', 'corpseSpawn', 'birth', 'rollBase', 'minionAuraPool',
  'dominate', 'sacrifice', 'healField', 'spawnBuff', 'zoneEmit', 'madden',
  'releaseOrder', 'healOverTime', 'chargeGain', 'brood', 'minionAura',
  'trail', 'fissureTrail', 'targeting', 'turret', 'cascade', 'pulse',
  'followUp', 'zoneFollow', 'exposure', 'zoneGrow', 'zoneSizeOver',
  'cadence', 'pendulum', 'echo', 'summon', 'fuse', 'gather', 'shellGraft',
  'variance', 'sequel', 'contagion', 'inverseStages', 'chargeFloor', 'guardRim', 'vacuumAperture', 'lightningWard',
  // A minion spamming its one bolt ramps it honestly — the pile lives on
  // the minion's own instance and ticks in its own updateTimers.
  'selfStack',
  // Munition grafts RIDE: a minion with a chambered skill fires it dry and
  // then presses the empty face — pressUsable routes the press into the
  // rack cast, the same autonomous reload cycle the gunner bandits run.
  'munition',
  // A pump RIDES: the forwarded minion runs it in its OWN updateConduits
  // against its OWN pools — a guarding thrall genuinely feeds its wall.
  'conduit',
  // The taught bash RIDES: guardBashSpec reads it off whatever instance the
  // stance-holder is casting — a forwarded shieldbearer's wall answers on
  // release exactly like the keeper's (same resolver, same stat levers).
  'guardBash',
  // A GRANTED bank RIDES (2026-07-21 R4): the empower shape never refuses
  // a press (dry casts plain — no brick), and the magazine shape reloads
  // through the skill's own cooldown, which minion AI paces natively. A
  // forwarded court drinks its own trickle — empowered beats aboard.
  'useChargeGraft',
] as const satisfies readonly (keyof SupportDef)[];

/** COMPILE-TIME PARTITION: identity ∪ seat-bound ∪ ridable must cover every
 *  SupportDef key. A new field fails this assertion (tsc names it) until a
 *  deliberate decision lands it in one of the lists above. */
type ClassifiedSupportField =
  | typeof SUPPORT_IDENTITY_FIELD_LIST[number]
  | typeof MINION_SEAT_BOUND_FIELD_LIST[number]
  | typeof MINION_RIDABLE_FIELD_LIST[number];
type AssertAllSupportFieldsClassified<T extends never> = T;
/** Exported ONLY so the assertion isn't flagged unused — never import it. */
export type _SupportFieldPartitionCheck =
  AssertAllSupportFieldsClassified<Exclude<keyof SupportDef, ClassifiedSupportField>>;

/** Every payload-bearing SupportDef key — the identity complement, derived
 *  from the same compile-checked partition above, so a new field joins the
 *  set the moment it is classified. Observe-only: the support-matrix
 *  ablation lane (src/sim/compat.ts) derives its mask units from this. */
export const SUPPORT_PAYLOAD_FIELDS: ReadonlySet<string> =
  new Set<string>([...MINION_SEAT_BOUND_FIELD_LIST, ...MINION_RIDABLE_FIELD_LIST]);

/** Payload fields on `sup` that demand the player's seat — empty = rides. */
export function minionSeatBoundFields(sup: SupportDef): string[] {
  const out = Object.entries(sup)
    .filter(([k, v]) => v !== undefined && MINION_SEAT_BOUND_SUPPORT_FIELDS.has(k))
    .map(([k]) => k);
  if (sup.excludeTags?.includes('minion')) out.push('excludeTags:minion');
  return out;
}

/** May this support board a summon skill's minions (forwarded into their
 *  own skill instances by world.forwardSummonSockets)? Supports ride by
 *  DEFAULT — the seat-bound exclusion set is the whole gate. */
export function supportRidesMinions(sup: SupportDef): boolean {
  return minionSeatBoundFields(sup).length === 0;
}

const EMPTY_SUPPORTS: SupportInstance[] = [];
const EMPTY_TAGS: SkillTag[] = [];
const EMPTY_MODIFIERS: Modifier[] = [];

/** Tags granted to a skill instance by its socketed supports. */
export function grantedTags(inst: SkillInstance): SkillTag[] {
  return getInstStructure(inst).granted;
}

/** THE GLOBAL-LANE STATS (the defensive gearing axis, 2026-07-21): a
 *  socketed support's mods on these stats fold EQUIP-GLOBALLY — onto the
 *  ACTOR wearing the bar — because their read-sites (mitigation, pools,
 *  regen ticks) query the sheet with no skill context and would otherwise
 *  never see a skill-local gem (the defensive-socket gap, probe E8).
 *  Worn while the host sits on the bar, through the same fingerprinted
 *  'equipped' source as SkillDef.equipMods; forwarded aboard minions the
 *  fold armors THE MINION (its own equip fold reads its own instances —
 *  socket Warding Flesh into the summon and the court wears it). Open
 *  set — extending the defensive axis is one entry, never a new lane. */
export const GLOBAL_SUPPORT_STATS: ReadonlySet<string> = new Set([
  'armor', 'evasion', 'life', 'lifeRegen', 'lifeRegenPct', 'energyShield',
  'bardingIntercept', 'saddleStride', 'stirrupPoise', 'poise', 'wardGain',
]);

/** Untag-scoped actor stats that fold from worn hotbar Awakening tree nodes
 *  (and unlocked skill thresholds) onto the bearer's `'equipped'` sheet source
 *  because Actor movement, poise, and ward gates query the sheet without skill
 *  context. */
export const WORN_SKILL_GLOBAL_STATS: ReadonlySet<string> = new Set([
  'poise', 'wardGain', 'moveSpeed',
]);

export function wornSkillGlobalMods(inst: SkillInstance): Modifier[] {
  let out: Modifier[] | undefined;
  const pushIf = (m: Modifier) => {
    if (!m.tags?.length && WORN_SKILL_GLOBAL_STATS.has(m.stat)) (out ??= []).push(m);
  };
  const treeMods = instanceTreeMods(inst);
  if (treeMods) for (let i = 0; i < treeMods.length; i++) pushIf(treeMods[i]);
  if (inst.def.thresholds) {
    const eff = effectiveSkillLevel(inst);
    for (const t of inst.def.thresholds) {
      if (eff >= t.level) for (let i = 0; i < t.mods.length; i++) pushIf(t.mods[i]);
    }
  }
  return out ?? EMPTY_MODIFIERS;
}

/** A socketed gem's GLOBAL-lane modifiers (level-scaled), for the equip
 *  fold. Empty for every gem without global-stat mods — the common case
 *  costs one filter. */
export function supportGlobalMods(socket: SupportInstance): Modifier[] {
  let out: Modifier[] | undefined;
  for (let i = 0; i < socket.def.mods.length; i++) {
    const m = socket.def.mods[i];
    if (GLOBAL_SUPPORT_STATS.has(m.stat)) (out ??= []).push(m);
  }
  const sl = socket.level - 1;
  if (sl > 0 && socket.def.perLevel) {
    for (let i = 0; i < socket.def.perLevel.length; i++) {
      const m = socket.def.perLevel[i];
      if (GLOBAL_SUPPORT_STATS.has(m.stat)) (out ??= []).push({ ...m, value: m.value * sl });
    }
  }
  return out ?? EMPTY_MODIFIERS;
}

/** Fast structural superset check: can this skill slot contribute any modifier
 *  to the bearer's `'equipped'` sheet source (`equipMods`, `wornSkillGlobalMods`,
 *  or `supportGlobalMods`)? Memoized on `InstMemo` so 98% of skill slots skip
 *  per-tick global-mod assembly and string building in `Actor.updateTimers`. */
export function instMayHaveEquipGlobals(inst: SkillInstance): boolean {
  const m = getInstStructure(inst);
  if (inst.def.equipMods && inst.def.equipMods.length > 0) return true;
  return m.mayHaveEquipGlobals;
}

/** O(1) structural check for projectile carom placement rendering. */
export function instHasCaroms(inst: SkillInstance): boolean {
  const d = getInstStructure(inst).delivery;
  return d.type === 'projectile' && !!d.caroms;
}

/** THE MECHANISM REGISTRY (SupportDef.requiresMechanisms — the golden
 *  rule's predicates): each entry answers "does this LIVE instance carry
 *  the mechanism, from ANY source?" Open registry — a new gate is one
 *  named predicate here, never a skill list in data. */
/** Graft keys whose payload gives a non-striking host a STRIKE of its
 *  own — the self-lifting half of the 'strikes' mechanism: Pulsing
 *  Ramparts' standing pulse turns a passive cage into a striker, and
 *  every hit-rider gem opens beside it. Extend when a new graft kind
 *  mints damage events (the featureset seam, documented not hardcoded). */
export const STRIKE_GRANTING_GRAFTS: (keyof SupportDef)[] = ['constructFx', 'zoneEmit', 'tether'];

/** Stats whose grant STANDS A SURFACE UP on an instantaneous host — the
 *  'surface' mechanism's self-lifting half (No Man's Land's lingerField;
 *  healField rides as a graft field beside). dropLingerField mints the
 *  real ticking zone AND stamps the evolution payloads onto it, so the
 *  lift is honest end to end. */
export const SURFACE_GRANTING_STATS: string[] = ['lingerField', 'moveTrail'];

/** THE STANDING SURFACE — 'surface:standing' (SupportDef.madden's gate,
 *  2026-09-30, docs/engine/madden.md): a surface whose placements STAND
 *  long enough to bank seconds. Read off the RESOLVED instance (tree
 *  overrides, grafts and sockets; never a skill list), naming the very
 *  mints that stand ground: the ground delivery's own linger; pulse beats
 *  (innate, a pulse gem, a pulseCount mod) imposing theirs on a disc or
 *  wall; a fissure texture gem imposing its crack; a curse-field gem
 *  (Miasma's haze, Miasmic Ground's patch); a surface-granting lift
 *  (lingerField, healField, moveTrail, or projectile wake trail.zone).
 *  Flash grounds (curse rings, conjures, strikes with no linger) refuse. */
export function standingSurface(inst: SkillInstance): boolean {
  const d = instanceDelivery(inst);
  const socks = hostSockets(inst);
  const mods = instanceMods(inst);
  const modded = (stat: string): boolean => mods.some(m => m.stat === stat && m.value > 0);
  if (d.type === 'ground' && !inst.def.writ && !inst.def.effects.some(fx => fx.type === 'telluricCommand')) {
    if ((d.lingerDuration ?? 0) > 0) return true;
    if (d.fissure) {
      if (socks.some(s => s.def.fissureVolatile || s.def.fissureAftershock || s.def.fissureRoulette)) return true;
    } else if (d.pulse || socks.some(s => s.def.pulse) || modded('pulseCount')) {
      return true;
    }
  }
  if (instanceCurseField(inst)) return true;
  return socks.some(s => s.def.healField !== undefined || s.def.trail?.zone !== undefined)
    || SURFACE_GRANTING_STATS.some(modded);
}

/** Stats whose grant means the flight MINTS CHILDREN mid-air (fork counts,
 *  chain-leg shatters, shrapnel blooms) — the 'flight:children' mechanism's
 *  socketed half; the native half is the delivery's own shatter/emit/fork
 *  specs. Deliberately excludes projectileCount (parallel SIBLINGS at cast,
 *  not children born of the flight). */
export const CHILD_GRANTING_FLIGHT_STATS: readonly string[] = [
  'forkCount', 'projReShatter', 'returnShrapnel', 'projShrapnel',
];

function placedVessel(inst: SkillInstance): boolean {
  return hostSockets(inst).some(s =>
    s.def.turret !== undefined
    || s.def.mods.some(m => (m.stat === 'castAsTotem' || m.stat === 'channelPersist') && m.value > 0));
}

/** Effective base cast time including flat `addedCastTime` from co-socketed inscriptions (Clustered Salvo, Heavy Caliber). */
export function instanceBaseUseTime(inst: SkillInstance): number {
  let added = 0;
  for (const m of instanceMods(inst)) {
    if (m.stat === 'addedCastTime' && m.kind === 'flat') added += m.value;
  }
  return Math.max(0, inst.def.useTime + added);
}

/** All hostile status IDs (and bespoke DoT types) granted by a support's stat rows. */
function supportGrantedStatuses(sup: SupportDef): { id: string; dotOverride?: DamageType }[] {
  const out: { id: string; dotOverride?: DamageType }[] = [];
  for (const m of [...sup.mods, ...(sup.perLevel ?? [])]) {
    if (m.value <= 0) continue;
    if (m.stat.startsWith('apply_')) out.push({ id: m.stat.slice(6) });
    else if (m.stat.startsWith('applyWet_')) out.push({ id: m.stat.slice(9) });
    else if (m.stat === 'dipolarOnHit') { out.push({ id: 'boreal_pole' }, { id: 'austral_pole' }); }
    else if (m.stat === 'envenomedBankDps') out.push({ id: 'venom_coat', dotOverride: 'chaos' });
    else if (m.stat === 'hallowedFlameDps') out.push({ id: 'hallowed_flame', dotOverride: 'fire' });
    else if (m.stat === 'uprooterDot') out.push({ id: 'uprooted_rot', dotOverride: 'chaos' });
    else if (m.stat === 'hemorrhageOnBleed') out.push({ id: 'hemorrhage', dotOverride: 'physical' });
    else if (m.stat === 'crushingHoldBleed' || m.stat === 'bloodletterBleedPerFury') out.push({ id: 'bleed', dotOverride: 'physical' });
    else if (m.stat === 'pallidSwoonDps') out.push({ id: 'swoon', dotOverride: 'physical' });
    else if (m.stat === 'offBalanceWeightSap') out.push({ id: 'off_balance' });
    else if (m.stat === 'fowlersPin') out.push({ id: 'pin_wing' });
    else if (m.stat === 'aureateWritDamage') out.push({ id: 'aureate_judgment' });
    else if (m.stat === 'vaporizePuddleChance') out.push({ id: 'soaked' });
    else if (m.stat === 'zoneScour') out.push({ id: 'scouring_grit_debuff' });
  }
  return out;
}

/** A finite native surface whose repeated damage belongs to the field itself. */
export function isTickingGround(inst: SkillInstance): boolean {
  const d = instanceDelivery(inst);
  return d.type === 'ground' && (d.lingerDuration ?? 0) > 0 && Number.isFinite(d.tickInterval ?? .5)
    && !d.hitOnce && !d.strobe && !d.emit && !d.domain && instanceEffects(inst).some(fx => fx.type === 'damage');
}

export function isCrossbowHost(tags: readonly SkillTag[]): boolean {
  return tags.includes('projectile') && tags.includes('attack') && !tags.includes('spell');
}

/** Pure so socket admission and restored, previously legal sockets agree before the instance memo exists. */
function saddleHostFits(inst: SkillInstance, tags: readonly SkillTag[], lane?: string): boolean {
  const steed = inst.def.caparison?.kind === 'steed';
  const bonded = inst.def.effects.some(f => f.type === 'tame');
  const rideable = steed || (bonded && socketsWithGrafts(inst).some(g => g?.def.revivalBridle));
  switch (lane) {
    case 'bond': return bonded;
    case 'armour': return bonded || steed;
    case 'movement': return steed || tags.includes('movement');
    case 'horseshoes': return tags.includes('movement') || rideable;
    case 'strike': return tags.includes('melee') && (inst.def.useTime > 0 || !!inst.def.channel);
    case 'gunner': return rideable || isCrossbowHost(tags);
    default: return false;
  }
}

export const SUPPORT_MECHANISMS: Record<string, (inst: SkillInstance, param?: string, asking?: SupportDef) => boolean> = {
  /** Autonomous aimed casters whose action clocks inherit constructCastRate.
   * Single-use traps, event-driven relics and passive domes cannot benefit. */
  movableWorkshop: inst => {
    const d = instanceDelivery(inst);
    return (d.type === 'construct' && ['totem', 'sentry'].includes(d.kind) && !!d.castSkillId)
      || hostSockets(inst).some(s => s.def.turret !== undefined || s.def.mods.some(m => m.stat === 'castAsTotem' && m.value > 0));
  },
  martialStrike: (inst, param) => {
    const d = instanceDelivery(inst);
    const form = inst.def.leyden?.kind;
    const arc = d.type === 'melee' || d.type === 'cone' || (d.type === 'ground' && !!d.sweep);
    if (param === 'chi') return arc || d.type === 'projectile';
    if (param === 'chain') return arc && (form === 'knuckle' || form === 'heel' || form === 'needle'
      || ((d.type === 'melee' || d.type === 'cone') && ['cast','perfect','timed','overcharge'].includes(instanceCastMode(inst))
        && !inst.def.concentration && !inst.def.invokes && !instancePool(inst) && !inst.def.attackSequence));
    return arc;
  },
  chargeConsumer: inst => [instanceChargeCost(inst), ...instanceSideFeasts(inst)].some(cost => cost && cost.amount !== 0)
    || ['needle','bolt'].includes(inst.def.leyden?.kind ?? ''),
  areaMorph: inst => {
    const d = instanceDelivery(inst);
    const fitsShape = (shape: number) => shape === AOE_SHAPE.circle || shape === AOE_SHAPE.square || shape === AOE_SHAPE.triangle;
    if (instanceMods(inst).some(m => m.stat === 'aoeShape' && !fitsShape(m.value)) || instanceWrit(inst)) return false;
    if (standingSurface(inst) && d.type !== 'ground') return true;
    if ((d.type === 'dash' || d.type === 'blink' || d.type === 'leap')
      && instanceMods(inst).some(m => (m.stat === 'moveExplode' || m.stat === 'departSplash' || m.stat === 'moveTrail') && m.value > 0)) return true;
    if (d.type === 'projectile') return !!d.explode;
    if (d.type === 'nova') return !d.edgeOnly;
    return d.type === 'ground' && fitsShape(AOE_SHAPE[d.shape ?? 'circle']) && !d.fissure && !d.line && !d.sweep
      && !d.innerFraction && !d.fillFrom && !d.hitOnce && !instanceEffects(inst).some(e => e.type === 'conjure' || e.type === 'vent' || e.type === 'kindle');
  },
  hostileImprint: (inst, _param, asking) => instanceEffects(inst).some(e => (e.type === 'status' && !STATUS_DEFS[e.status]?.beneficial)
      || (e.type === 'telluricCommand' && e.mode === 'invert'))
    || instanceTelluric(inst)?.kind === 'filings'
    || attackSequenceStatuses(inst).some(id => !STATUS_DEFS[id]?.beneficial)
    || hostSockets(inst).some(s => s.def !== asking && supportGrantedStatuses(s.def).some(g => !STATUS_DEFS[g.id]?.beneficial)),
  beadedRim: inst => {
    const d = instanceDelivery(inst);
    if (inst.def.id === 'ferrofluid_meniscus') return true;
    if (hostSockets(inst).some(s => s.def.fieldMorph?.unwind) && mechanismHolds('areaMorph',inst)) return true;
    const curved = instanceMods(inst).some(m => m.stat === 'aoeShape' && m.value === AOE_SHAPE.crescent);
    if (d.type === 'melee') return instanceMods(inst).some(m => m.stat === 'meleeSweep' && m.value > 0);
    if (d.type === 'cone') return !!d.edgeOnly;
    if (d.type === 'nova') return !!d.edgeOnly || curved;
    return d.type === 'ground' && (!!d.innerFraction || !!d.fillFrom || d.shape === 'crescent' || inst.def.syzygy?.kind === 'vespers' || curved);
  },
  tickingGround: inst => {
    if (socketSpec(inst,'healField') || socketSpec(inst,'zoneEmit')) return false;
    return isTickingGround(inst) || instanceMods(inst).some(m => m.stat === 'lingerField' && m.value > 0);
  },
  projectileFlight: (inst, _param, asking) => instanceDelivery(inst).type === 'projectile'
    || hostSockets(inst).some(s => s.def !== asking && s.def.mods.some(m => m.stat === 'livingMissileRing' && m.value > 0)),
  glasswork: (inst, mode) => {
    const d = instanceDelivery(inst);
    const flight = d.type === 'projectile';
    if (mode === 'cut') return flight && !d.rehit && ((d.pierce ?? 0) > 0
      || instanceMods(inst).some(mod => mod.stat === 'pierceCount' && mod.value > 0));
    if (mode === 'solar') return flight || SUPPORT_MECHANISMS.beam(inst);
    const fixture = (d.type === 'construct' && !d.follows && d.kind !== 'echo' && d.kind !== 'decoy' && !instanceArmature(inst))
      || instanceEffects(inst).some(fx => fx.type === 'opticConvergence') || placedVessel(inst);
    if (mode === 'array') return fixture && (d.type !== 'construct' || (d.aims ?? CONSTRUCT_KIND_AIMS[d.kind]));
    if (mode === 'bore') return flight || fixture;
    return fixture;
  },
  constructOrWrit: inst => !!instanceWrit(inst) || SUPPORT_MECHANISMS.placedConstruct(inst),
  queuePlacement: inst => !!instanceWrit(inst) || SUPPORT_MECHANISMS.riggedPlacement(inst),
  departureSeal: inst => !!instanceWrit(inst) || SUPPORT_MECHANISMS.placedConstruct(inst)
    || instanceTelluric(inst)?.kind === 'terrella' || inst.def.tags.includes('curse') && instanceEffects(inst).some(e => e.type === 'status' && !STATUS_DEFS[e.status]?.beneficial),
  countersealable: inst => !!instanceWrit(inst) || instanceTelluric(inst)?.kind === 'terrella' || SUPPORT_MECHANISMS.affliction(inst)
    || SUPPORT_MECHANISMS.strikes(inst) && instanceEffects(inst).some(e => e.type === 'status' && !STATUS_DEFS[e.status]?.beneficial),
  periodicWarrant: inst => {
    const writ = instanceWrit(inst), d = instanceDelivery(inst);
    if (writ) return writ.mode.kind !== 'wax';
    return instanceTelluric(inst)?.kind === 'terrella' || SUPPORT_MECHANISMS.affliction(inst)
      || instanceEffects(inst).some(e=>e.type==='status' && !!STATUS_DEFS[e.status]?.zapNearby)
      || d.type === 'ground' && !d.sweep && isTickingGround(inst) && !socketSpec(inst,'healField');
  },
  verdictStrike: inst => {
    const d = instanceDelivery(inst);
    return !instanceWrit(inst) && !(d.type === 'ground' && d.lingerDuration && !d.hitOnce) && SUPPORT_MECHANISMS.strikes(inst);
  },
  jumpEffect: inst => !!instanceWrit(inst) || !!instanceContagion(inst) || !!socketSpec(inst,'spreadOnHit')
    || instanceEffects(inst).some(e=>e.type==='spreadStatus' || e.type==='status' && !!STATUS_DEFS[e.status]?.zapNearby
      || e.type==='heal' && ((e.chain??0)>0 || [...(inst.def.innateMods??[]), ...instanceMods(inst)].some(m=>m.stat==='chainCount' && m.value>0)))
    || SUPPORT_MECHANISMS.affliction(inst) && (instanceEffects(inst).some(e => e.type === 'status' && STATUS_DEFS[e.status]?.propagateOnDeath)
      || instanceMods(inst).some(m => m.stat === 'dotPropagates' && m.value > 0))
    || instanceDelivery(inst).type === 'projectile' && [...(inst.def.innateMods ?? []), ...instanceMods(inst)].some(m => m.stat === 'chainCount' && m.value > 0),
  placedConstruct: inst => {
    const d = instanceDelivery(inst);
    return (d.type === 'construct' && d.kind !== 'echo' && !instanceSummon(inst)) || placedVessel(inst);
  },
  riggedPlacement: inst => {
    const d = instanceDelivery(inst);
    return (d.type === 'construct' && !d.ring && (d.wallSegments ?? 1) === 1 && d.kind !== 'echo' && !instanceSummon(inst)) || placedVessel(inst);
  },
  puppetSubject: inst => {
    const d = instanceDelivery(inst);
    return !!instanceSummon(inst) || d.type === 'summon' || (d.type === 'construct' && d.kind !== 'echo') || placedVessel(inst);
  },
  riggableCord: (inst, _param, asking) => {
    const d = instanceDelivery(inst);
    return !!instanceArmature(inst) || instanceCultivar(inst)?.kind === 'espalier'
      || !!inst.def.tether || (d.type === 'projectile' && !!d.plantOnLand?.embed?.beam)
      || inst.def.effects.some(e => e.type === 'armatureCommand' && (e.mode === 'volt' || e.mode === 'reel'))
      || hostSockets(inst).some(s => s.def !== asking && (!!s.def.tether || s.def.mods.some(m => m.stat === 'stolonDamage')));
  },
  stationaryObject: inst => {
    const d = instanceDelivery(inst);
    return (d.type === 'construct' && !d.follows && d.kind !== 'echo' && !instanceArmature(inst)) || placedVessel(inst);
  },
  timedObject: inst => {
    const d = instanceDelivery(inst);
    return ((d.type === 'construct' || d.type === 'summon') && (d.duration ?? 0) > 0)
      || (d.type === 'ground' && !d.sweep && (d.lingerDuration ?? 0) > 0) || !!instanceWrit(inst) || placedVessel(inst);
  },
  stagedObject: inst => {
    const d = instanceDelivery(inst);
    return !!instanceOvercharge(inst) || !!writStageCap(instanceWrit(inst)) || (d.type === 'construct' &&
      (!!d.healBurst || ['bulb', 'espalier', 'censer'].includes(instanceCultivar(inst)?.kind ?? '')));
  },
  periodicConstruct: inst => {
    const d = instanceDelivery(inst);
    return placedVessel(inst) || (d.type === 'construct' && (
      (['totem', 'sentry', 'pylon'].includes(d.kind) && !!d.castSkillId)
      || (!!instanceArmature(inst) && !instanceArmature(inst)?.puppet)
      || !!instanceOptic(inst)
      || instanceTelluric(inst)?.kind === 'terrella'
      || instanceSyzygy(inst)?.kind === 'orrery'
      || (!!instanceCultivar(inst) && ['bulb', 'espalier', 'censer'].includes(instanceCultivar(inst)!.kind))
      || instanceLeyden(inst)?.kind === 'bell'
    ));
  },
  /** A COOLDOWN from any source: the def's own clock, a socketed levy
   *  (addedCooldown mods — Austerity / Apotheosis / Measured Blows), or a
   *  granted magazine (useChargeGraft on a cooldown host reloads on that
   *  same clock). Recharge-lane banks pace by skillChargeRate instead and
   *  deliberately do NOT count — cooldown investment has nothing to serve
   *  there. */
  cooldown: (inst, _param, asking) => {
    const otherPureGauge = hostSockets(inst).some(s => s.def !== asking && s.def.ultimateGauge !== undefined && !s.def.ultimateGauge.cooldownPer);
    if (otherPureGauge) return false;
    return inst.def.cooldown > 0
      || instanceInnateMods(inst).some(m => m.stat === 'addedCooldown' && m.value > 0)
      || hostSockets(inst).some(s =>
        [...s.def.mods, ...(s.def.perLevel ?? [])].some(m => m.stat === 'addedCooldown' && m.value > 0));
  },
  /** Requires the host to be a true Attack or Spell art (excludes passive item-granted satellites/auroras). */
  activeStrike: inst => inst.def.tags.includes('attack') || inst.def.tags.includes('spell'),
  /** A GAUGE-PRICED OR GAUGE-GRAFTED SKILL (native SkillDef.gauge or socketed
   *  SupportDef.ultimateGauge — self-lifts when Soul-Priced Pact is socketed). */
  ultimateGauge: inst => !!instanceGauge(inst),
  /** A SUSTAINED PRESENCE ULTIMATE (duration, summons, shapeshift, temporal
   *  anchors, conjured clouds/vents, lingering ground, or deployed constructs). */
  ultimateDuration: inst => {
    const d = instanceDelivery(inst);
    return inst.def.tags.includes('duration')
      || d.type === 'summon'
      || d.type === 'construct'
      || (d.type === 'ground' && !!d.lingerDuration)
      || !!instanceTemporalAnchor(inst)
      || instanceEffects(inst).some(f => f.type === 'shapeshift' || f.type === 'conjure' || f.type === 'vent');
  },
  /** A STANDING ENGAGEMENT: the host holds a presence — an aura's toggle
   *  burns, a summon's contract stands, a guard stance is held. The gate
   *  for gems whose worth is WORN rather than cast (the equip-global
   *  defensive lane's premier hosts): supports stay modifiers, never pure
   *  stat sticks on any throwaway bar slot. */
  engagement: inst =>
    inst.def.delivery.type === 'aura'
    || inst.def.delivery.type === 'summon'
    || instanceCastMode(inst) === 'guard'
    || inst.def.tags.includes('minion'),
  /** A DAMAGING AFFLICTION source: the host itself festers (a dot-typed
   *  status with hit-derived magnitude) or a socketed gem grants an
   *  apply_<dot> chance beside it — the gate for gems whose worth flows
   *  through the wound, not the blow (the septic bargain). Composes: a
   *  poison-chance gem beside it opens the door, and the refusal returns
   *  when it leaves. PARAMETERIZED ('affliction:bleed'): the wound must
   *  be of the named dotType — resolved against the LIVE instance's
   *  effective applications (its own status effects + every socketed
   *  apply_ grant), so a host that GAINS a bleed chance from any gem
   *  opens Sanguine Feast, and a future ailment-conversion fabric plugs
   *  into this same read the day it exists. */
  affliction: (inst, param, asking) => {
    const dotOf = (id: string, over?: DamageType): string | undefined => over ?? STATUS_DEFS[id]?.dotType;
    const fits = (id: string, over?: DamageType): boolean => {
      const dt = dotOf(id, over);
      return param ? !!dt && (id === param || dt === param) : !!dt;
    };
    return attackSequenceStatuses(inst).some(id => fits(id)) || [...inst.def.effects, ...(inst.def.castSequence?.effects ?? [])].some(e => e.type === 'status'
      && (e.magnitude ?? 0) > 0 && tuneAilmentChance(e.status, e.chance) > 0
      && fits(e.status))
      || hostSockets(inst).some(s => s.def !== asking && supportGrantedStatuses(s.def).some(g => fits(g.id, g.dotOverride)));
  },
  /** THE STRIKES FLOOR (2026-07-21, the hit-rider class's structural
   *  refusal): the instance can LAND HITS — its def carries damage (a
   *  'damage' effect or baseDamage) or a socketed graft gives it a
   *  strike of its own (STRIKE_GRANTING_GRAFTS — Pulsing Ramparts on a
   *  passive cage). The floor under every gem whose payload rides
   *  resolveHit (apply_ chances, hit/kill procs, orb-on-hit, added
   *  damage, crit, leech, knockback): auras, curses, marks, movement
   *  and trigger utilities refuse HONESTLY — and the refusal self-lifts
   *  the moment anything makes the host strike. Summon hosts fit via
   *  their striking CREW (the crew-fit mechanism hop). Read-site
   *  extensions (aura-carried afflictions, mark-counted hits) are the
   *  promotion path — each lifts its family off this floor by making
   *  the host GENUINELY strike, never by faking the predicate. */
  strikes: (inst, _param, asking) =>
    instanceEffects(inst).some(e => e.type === 'damage' || e.type === 'spawnZone' || e.type === 'grabThrow' || e.type === 'syzygyCommand' || e.type === 'cultivarCommand' || e.type === 'leydenCommand')
    || (!!inst.def.baseDamage && !inst.def.tags.includes('curse'))
    || (!!inst.def.baseDamage && instanceMods(inst).some(m => (m.stat === 'hexBlast' || m.stat === 'curseRupture' || m.stat === 'grimSentenceDmg') && m.value > 0))
    || hostSockets(inst).some(s => s.def !== asking
      && (STRIKE_GRANTING_GRAFTS.some(k => s.def[k] !== undefined)
        || s.def.mods.some(m => (m.stat === 'hexBlast' || m.stat === 'grimSentenceDmg'
          || m.stat === 'resonantBellowDmg' || m.stat === 'terminalPhaseShock'
          || m.stat === 'waxyShellShrapnel' || m.stat === 'violentGenesisFlat'
          || m.stat === 'viseHoldCrush' || m.stat === 'livingMissileRing'
          || m.stat === 'heldNoteDmg' || m.stat === 'emberFanDamage'
          || m.stat === 'slowWeatherBurst' || m.stat === 'crystalCisternDmg'
          || m.stat === 'thoughtburnDmg'
          || m.stat === 'moveExplode' || m.stat === 'departSplash'
          || m.stat === 'moveTrail' || m.stat === 'lingerField') && m.value > 0))),
  /** FLIGHT LINEAGE ('flight:children', 2026-07-22): the instance MINTS
   *  CHILD FLIGHTS mid-air — its own delivery carries a shatter/emit/fork
   *  spec, or a socketed graft grows them (fork counts, chain-leg
   *  shatters, shrapnel blooms). The gate for gems whose payload rides
   *  the CHILDREN themselves (Lineage's inheritance): a childless flight
   *  refuses honestly, and the refusal self-lifts the moment Forking or a
   *  shrapnel graft stands beside it. */
  flight: (inst, param, asking) => {
    if (param === 'children') {
      const attackSequence = attackSequenceOf(inst);
      if (attackSequence?.flightRain || attackSequence?.bounce) return true;
      const d = instanceDelivery(inst) as { forks?: number; shatter?: unknown; emit?: unknown };
      if ((d.forks ?? 0) > 0 || d.shatter !== undefined || d.emit !== undefined) return true;
      return hostSockets(inst).some(s => [...s.def.mods, ...(s.def.perLevel ?? [])]
        .some(m => CHILD_GRANTING_FLIGHT_STATS.includes(m.stat)));
    }
    if (param === 'spends') {
      // THE SPENDING FLIGHT ('flight:spends', 2026-07-22 — the pierce
      // gate): pierce means surviving an impact that would otherwise END
      // the flight — a re-hitting drifter already passes through
      // everything, so there is nothing to grant and the gem REFUSES
      // rather than ride inert (the user's call: eliminate the no-op from
      // the vocabulary, never flag it). Non-projectile deliveries pass
      // open — their sub-flights' natures are theirs to judge.
      const d = instanceDelivery(inst) as { type?: string; rehit?: number; noImpact?: boolean };
      if (d.type !== 'projectile') return true;
      return !d.rehit && !d.noImpact;
    }
    if (param === 'mints') {
      const d = instanceDelivery(inst) as { type?: string; castSkillId?: string };
      return d.type === 'projectile'
        || (d.type === 'construct' && d.castSkillId !== undefined)
        || hostSockets(inst).some(s => s.def !== asking && s.def.mods.some(m => m.stat === 'livingMissileRing' && m.value > 0));
    }
    return true; // unknown params pass open (the registry is the authority)
  },
  /** A DISPLACING host — the cast bodily moves the caster (dash/blink/
   *  leap deliveries). The auto-target family (Closing Instinct) demands
   *  it: a lunge needs a road; a stealth veil or a planted mark has no
   *  displacement to re-aim, and forcing one would pervert the skill
   *  (the user's stealth ruling — refuse, never contort). */
  displaces: inst => inst.def.delivery.type === 'dash'
    || inst.def.delivery.type === 'blink' || inst.def.delivery.type === 'leap',
  /** Displacing movement arts OR melee strike arts eligible for Closing Instinct's autonomous lunge. */
  lungeable: inst => inst.def.delivery.type === 'dash'
    || inst.def.delivery.type === 'blink' || inst.def.delivery.type === 'leap'
    || instanceDelivery(inst).type === 'melee'
    || (inst.def.tags.includes('melee') && SUPPORT_MECHANISMS.strikes(inst)),
  /** Strictly requires BOTH 'melee' and 'physical' tags on the instance (e.g. Vampiric Touch). */
  meleePhysical: inst => {
    const tags = instanceBaseTags(inst);
    const g = grantedTags(inst);
    const hasMelee = tags.includes('melee') || g.includes('melee');
    const hasPhys = tags.includes('physical') || g.includes('physical');
    return hasMelee && hasPhys;
  },
  /** A BANKLESS host (THE SCALD KIT K2 — the bank-granting gems' honest
   *  floor): the instance carries NO native use-charge economy — no
   *  SkillDef.useCharges, no socketed munition conversion — so a granted
   *  bank (useChargeGraft) would actually STAND (instanceUseCharges'
   *  first-wins order: a native bank or a munition wins the slot, and the
   *  graft rides inert). Structural and permanent for a banked host by
   *  construction (no gem removes a native bank): the refusal is the
   *  "one economy per slot" law spoken at socket time instead of a silent
   *  no-op; it self-lifts the moment the munition gem beside it leaves. */
  bankless: (inst, param, asking) => !inst.def.useCharges
    && (param !== 'munition' || (!inst.def.convert && !inst.def.tags.includes('possession')))
    && !hostSockets(inst).some(s => s.def !== asking && s.def.munition !== undefined),
  /** A TRUE GUARD (2026-08-03, her word on the bank): the instance owns a
   *  MOMENT the answering blow can pay on — the guardBash grammar's five
   *  payout lanes (world.ts): a held stance's release/break (castMode
   *  'guard', the same read the boot sweep's guardBash row declares), a
   *  charge's arrival (dash), a leap's landing, a construct's death/
   *  expiry (the answering wall breaks), or a toggled shell's drop (an
   *  aura delivery wearing shellGuard — a shell-less aura has no pool to
   *  pay). The gate for the answering family: a guard-TAGGED charge bank
   *  (magma_ward — blocks feed beads; nothing is held, dropped or landed)
   *  refuses honestly, and the refusal self-lifts the moment the def
   *  grows a real stance or shell — no gem mints one today, so the lift
   *  is def-side by construction. */
  guard: inst =>
    instanceCastMode(inst) === 'guard'
    || inst.def.delivery.type === 'dash'
    || inst.def.delivery.type === 'leap'
    || inst.def.delivery.type === 'construct'
    || (inst.def.delivery.type === 'aura' && inst.def.delivery.shellGuard !== undefined),
  /** THE STANDING SURFACE (2026-07-22, the zone-grammar law): the
   *  time-evolution gems — breath (zoneSizeOver), growth (zoneGrow), spin
   *  (aoeSpin), the metronome swing (pendulum), the emitter (zoneEmit) —
   *  demand a surface that PERSISTS: a flash has no time to breathe.
   *  Native: the ground delivery (the one mint that walks the standing-
   *  zone update). SELF-LIFTING: a surface-granting graft beside (No
   *  Man's Land's lingerField, a healField consecration) stands a real
   *  ticking field up on any AoE host — and dropLingerField stamps the
   *  evolution payloads onto that field, so the lift is HONEST (the gate
   *  never admits what cannot ride). Storms stay out by the imposed-
   *  surface law: strike craters are transient, never breathing ground.
   *  'surface:standing' (the dwell payloads — Maddening Miasma's bank,
   *  2026-09-30) further demands the surface STAND for some time:
   *  standingSurface below; a flash ground has no seconds to bank. */
  surface: (inst, param) => {
    if (param === 'standing') return standingSurface(inst);
    if (param === 'directional') {
      if (!standingSurface(inst)) return false;
      const d = instanceDelivery(inst);
      const hasLiftedField = !!instanceCurseField(inst)
        || hostSockets(inst).some(s => s.def.healField !== undefined
          || s.def.trail?.zone !== undefined
          || [...s.def.mods, ...(s.def.perLevel ?? [])]
            .some(m => SURFACE_GRANTING_STATS.includes(m.stat) && m.value > 0));
      if (d.type === 'ground' && (d.fissure || d.line) && !hasLiftedField) return false;
      if (d.type === 'ground' && !d.fissure && !d.line
        && ((d.shape !== undefined && AOE_SHAPE[d.shape] > 0) || d.arcDeg !== undefined)) {
        return true;
      }
      return instanceMods(inst).some(m => m.stat === 'aoeShape' && m.value > 0);
    }
    return (inst.def.delivery.type === 'ground' && !inst.def.writ && !inst.def.effects.some(fx => fx.type === 'telluricCommand'))
      || !!instanceCurseField(inst)
      || hostSockets(inst).some(s => s.def.healField !== undefined
        || s.def.trail?.zone !== undefined
        || [...s.def.mods, ...(s.def.perLevel ?? [])]
          .some(m => SURFACE_GRANTING_STATS.includes(m.stat) && m.value > 0));
  },
  /** Autonomous binding/passing Living Writ spells (SkillDef.writ). Refuses
   *  Revoke Writ and non-writ spells so writ-scroll inscriptions never no-op. */
  writ: inst => !!inst.def.writ,
  /** Catoptric/dioptric Optical Apparatus constructs (SkillDef.optic). */
  optic: inst => !!inst.def.optic,
  /** Articulated crux-wired Armature constructs (SkillDef.armature). */
  armature: inst => !!inst.def.armature,
  /** Magnetized Lodestar Terrella sphere constructs (SkillDef.telluric.kind === 'terrella'). */
  telluricConstruct: inst => inst.def.telluric?.kind === 'terrella',
  /** Player-bridled Caparison war-steed or howdah-colossus summons (SkillDef.caparison.kind === 'steed'). */
  caparisonSteed: inst => inst.def.caparison?.kind === 'steed',
  saddleHost: (inst, lane) => saddleHostFits(inst, instanceBaseTags(inst), lane),
  /** Horological Armillary Escapement constructs (SkillDef.syzygy.kind === 'orrery'). */
  syzygyOrrery: inst => inst.def.syzygy?.kind === 'orrery',
  /** Native or Escapement-bridged Syzygy pendulum arts. */
  syzygy: (inst, _param, asking) =>
    !!instanceSyzygy(inst)
    || inst.def.tags.includes('syzygy')
    || instanceEffects(inst).some(e => e.type === 'syzygyCommand')
    || hostSockets(inst).some(s => s.def !== asking && !!s.def.grantsTags?.includes('syzygy')),
  /** Multi-stage Cultivar flora constructs (`bulb` / `espalier` / `censer`). */
  cultivarFlora: inst =>
    !!inst.def.cultivar && ['bulb', 'espalier', 'censer'].includes(inst.def.cultivar.kind),
  /** Native or Rhizome-bridged Cultivar botanical arts. */
  cultivar: (inst, _param, asking) =>
    !!instanceCultivar(inst)
    || inst.def.tags.includes('cultivar')
    || instanceEffects(inst).some(e => e.type === 'cultivarCommand')
    || hostSockets(inst).some(s => s.def !== asking && !!s.def.grantsTags?.includes('cultivar')),
  /** Deployable Leyden Catch-Bell constructs (`bell`). */
  leydenBell: inst => !!inst.def.leyden && inst.def.leyden.kind === 'bell',
  /** Native or Conduit-bridged Leyden-Aegis arts. */
  leyden: (inst, _param, asking) =>
    !!instanceLeyden(inst)
    || inst.def.tags.includes('leyden')
    || instanceEffects(inst).some(e => e.type === 'leydenCommand')
    || hostSockets(inst).some(s => s.def !== asking && !!s.def.grantsTags?.includes('leyden')),
  /** Close-quarters sweeps, novas, cones, lunges, or guard stances able to host Vortex Guard-Rim projectile catching. */
  leydenCatchHost: inst => {
    const d = instanceDelivery(inst);
    return ['melee', 'nova', 'dash', 'leap', 'cone'].includes(d.type)
      || instanceCastMode(inst) === 'guard';
  },
  /** Direct spatial offensive arts that can originate from an active Armature via Ventriloquist's Rig. */
  armatureProjectable: inst => {
    const d = instanceDelivery(inst);
    return ['projectile', 'melee', 'nova', 'cone', 'ground', 'storm'].includes(d.type)
      && !inst.def.tags.includes('armature')
      && !instancePool(inst)
      && !inst.def.invokes
      && !instanceTargeting(inst);
  },
  /** Narrow spell cones, converging rays (`rampArc`), and razor beams (`beamFx`). */
  beam: inst => {
    const d = instanceDelivery(inst);
    return d.type === 'cone'
      && (!!d.beamFx || !!instanceChannel(inst)?.rampArc || (inst.def.tags.includes('spell') && d.arcDeg <= 38));
  },
  /** Arts that string damaging catenary, tripwire, or lodged-arrow tethers (native or grafted). */
  tether: (inst, _param, asking) => {
    const d = instanceDelivery(inst);
    return (!!instanceArmature(inst) && !instanceArmature(inst)?.puppet)
      || inst.def.effects.some(e => e.type === 'armatureCommand' && (e.mode === 'volt' || e.mode === 'reel'))
      || !!inst.def.tether
      || (d.type === 'projectile' && !!d.plantOnLand?.embed?.beam)
      || hostSockets(inst).some(s => s.def !== asking && (s.def.tether !== undefined || s.def.mods.some(m => m.stat === 'projLinkTether' && m.value > 0)));
  },
  /** Arts that displace enemies through an impulse or a moving field. */
  shove: (inst, _param, asking) =>
    (instanceTelluric(inst)?.kind === 'lance' || instanceTelluric(inst)?.kind === 'maul')
    || (instanceDelivery(inst).type === 'ground' && !!(instanceDelivery(inst) as GroundDelivery).pull)
    || inst.def.tags.includes('throw')
    || instanceEffects(inst).some(e => e.type === 'knockback' || e.type === 'pull' || e.type === 'grabThrow' || e.type === 'telluricCommand')
    || hostSockets(inst).some(s => s.def !== asking
      && [...s.def.mods, ...(s.def.perLevel ?? [])].some(m =>
        (m.stat === 'knockback' && m.value > 0) || (m.stat === 'displaceForce' && m.value !== 0) || (m.stat === 'terminalPhaseShock' && m.value > 0))),
  /** Melee strike arts OR any art that natively/co-socketed shoves enemies (unlocks Crushing Impact & Battering Ram on Dash + Terminal Velocity or Firebolt + Heavy Caliber). */
  meleeOrShove: (inst, _param, asking) =>
    instanceBaseTags(inst).includes('melee')
    || grantedTags(inst).includes('melee')
    || SUPPORT_MECHANISMS.shove(inst, undefined, asking),
  /** Directional aim-bearing strikes where AimSpec grafts (Wild Abandon,
   *  Alternating Strikes) rotate a real swing, cone, flight, lunge, or ground
   *  bearing; refuses radial/self/aura/construct/summon/target-locked skills. */
  aimable: inst => {
    if (instanceCastMode(inst) === 'guard' || inst.def.gate?.holding) return false;
    const d = instanceDelivery(inst);
    if (d.type === 'melee') {
      return (d.arcDeg ?? 90) < 360
        || instanceMods(inst).some(m => m.stat === 'aoeShape' && m.value === 2);
    }
    if (d.type === 'cone' || d.type === 'projectile' || d.type === 'dash' || d.type === 'leap') return true;
    if (d.type === 'blink') return !d.behindTarget;
    if (d.type === 'ground') {
      return d.castRange > 0 || !!d.fissure || !!d.line
        || (d.shape !== undefined && AOE_SHAPE[d.shape] > 0)
        || d.arcDeg !== undefined
        || instanceMods(inst).some(m => m.stat === 'aoeShape' && m.value === 2);
    }
    if (d.type === 'storm') return d.castRange > 0;
    return false;
  },
  /** A CONSTRUCT host — bare 'construct' is the delivery itself;
   *  'construct:massed' additionally demands the body be a mass-fabric
   *  citizen (the Unmoored graft beside it — the self-lifting gate for
   *  collision-payload gems: a wall that cannot move cannot collide). */
  construct: (inst, param) => {
    if (inst.def.delivery.type !== 'construct' && !placedVessel(inst)) return false;
    if (param === 'massed') {
      return hostSockets(inst).some(s => s.def.massGraft !== undefined);
    }
    return true;
  },
  /** A STATUS source of any kind — the affliction gate's broader sibling
   *  (potency's power lane serves non-damaging ailments too). Reads the
   *  instance's hostile status applications (its own status effects +
   *  socketed apply_ grants; buffs are a different effect type and never
   *  count). PARAMETERIZED: 'status:power' demands at least one POWER-
   *  SCALABLE application (a dot, folded mods, a buildup ladder, or a
   *  wired chance knob — never a powerInert binary state: you cannot
   *  taunt HARDER); 'status:stacking' demands at least one STACKING
   *  application (suppuration's cap has nothing to raise on refresh-only
   *  ailments); any other param names a STATUS ID ('status:doom' —
   *  Lingering Doom demands the doom itself, from any source). */
  status: (inst, param, asking) => {
    const qualifies = (id: string, dotOver?: DamageType): boolean => {
      const sd = STATUS_DEFS[id];
      if (!sd) return false;
      if (param === 'power') {
        return (!sd.powerInert || !!dotOver) && (!!sd.dotType || !!dotOver || !!sd.mods?.length
          || !!sd.hitVulnerability || !!sd.buildup || !!sd.interruptChance || !!sd.scrambleChance);
      }
      if (param === 'stacking') return !!sd.stacking;
      if (param) return id === param;
      return true;
    };
    return attackSequenceStatuses(inst).some(id => qualifies(id)) || [...inst.def.effects, ...(inst.def.castSequence?.effects ?? [])].some(e => e.type === 'status' && qualifies(e.status))
      || ((!!instanceLeyden(inst) || instanceEffects(inst).some(e => e.type === 'leydenCommand' && e.mode !== 'implode_battery')) && qualifies('aegis_sheared'))
      || hostSockets(inst).some(s => s.def !== asking && supportGrantedStatuses(s.def).some(g => qualifies(g.id, g.dotOverride)));
  },
  /** A POUR host (2026-08-08, the flask redesign's lane grammar): the
   *  instance restores over time. PARAMETERIZED ('pour:surge' /
   *  'pour:settle'): the def carries a stream wearing that LANE label —
   *  the trade gems' honest gate (a surge-less mana flask refuses a
   *  surge trade, and the refusal self-lifts the day the def grows the
   *  lane). STRICT on labels by design: an unlabeled stream opens only
   *  the bare 'pour' — naming a lane is what opens that lane's market,
   *  so a legacy pour can never be silently half-served by a lane gem. */
  pour: (inst, param) =>
    inst.def.effects.some(e => e.type === 'restoreOverTime'
      && (!param || e.lane === param)),
  /** A LANDING host (THE CLUTCH FABRIC): the delivery resolves at a POINT
   *  in the world a birth can stand on — a flight's end, a strike's ring,
   *  a ground target. The gate for gems whose payload stands AT the
   *  landing (SupportDef.birth): auras, self-buffs, guards and summons
   *  refuse honestly — they land nowhere. A flight that lives AT THE HAND
   *  has no landing either: an orbiting blade wears out mid-circle and a
   *  caught axe comes home — both retire through their own bespoke ends,
   *  never the honest-end payout (the matrix's own finding, 2026-08-28).
   *  Structural and self-lifting by delivery shape, never a skill list. */
  landing: inst => {
    const d = inst.def.delivery;
    if (d.type === 'storm' || d.type === 'ground') return true;
    if (d.type !== 'projectile') return false;
    return !d.trajectory?.orbit && !d.catchSpot;
  },
  /** A STEERABLE channel: rotating or locking the channel's aim/facing
   *  genuinely directs the working — beams/projectiles, cones, melee arcs,
   *  ground placements, storms, targeted streams, constructs, or throngDirect
   *  sweeps. Purely radial caster-centered circles (Whirlwind, Hurricane,
   *  Choir of Light) refuse honestly — and SELF-LIFT the moment a directional
   *  shape sigil (Square/Triangle Sigil) turns the circle into a faced polygon. */
  steerable: inst => {
    const d = instanceDelivery(inst);
    if (d.type === 'projectile' || d.type === 'cone' || d.type === 'melee'
      || d.type === 'ground' || d.type === 'storm' || d.type === 'target'
      || d.type === 'construct') return true;
    if (inst.def.effects.some(e => e.type === 'throngDirect')) return true;
    if (d.type === 'nova' || d.type === 'aura') {
      return instanceMods(inst).some(m => m.stat === 'aoeShape' && m.kind === 'override' && m.value > 0);
    }
    return false;
  },
  /** A BRIM gauge: innate brim channels OR any skill converted by Gathered
   *  Casting (self-lifts when Gathered Casting is socketed beside it). */
  brim: inst => !!instanceChannel(inst)?.brim || !!socketSpec(inst, 'gather'),
  /** A FINISHING channel: capped (maxHold) or brim-fed (innate or Gathered
   *  Casting) so the 'channelFinish' completion event can actually fire. */
  channelFinish: inst => {
    const ch = instanceChannel(inst);
    return !!ch?.maxHold || !!ch?.brim || !!socketSpec(inst, 'gather');
  },
  /** Armed-charge release channels (Sparklattice's awaitRelease) where
   *  releaseOrder ('random') can shuffle detonation order. */
  awaitRelease: inst => {
    const d = instanceDelivery(inst);
    return d.type === 'storm' && !!d.awaitRelease;
  },
  /** Rate-limited channel turners where channelTurnRate (Weathervane) speeds
   *  tracking; refuses instant-turning channels, guards, and Orbital Sweep. */
  turnLimited: (inst, _param, asking) =>
    instanceCastMode(inst) !== 'guard'
    && !!instanceChannel(inst)?.turnRate
    && !instanceInnateMods(inst).some(m => m.stat === 'channelAutoSpin' && m.value > 0)
    && !hostSockets(inst).some(s => s.def !== asking
      && s.def.mods.some(m => m.stat === 'channelAutoSpin' && m.value > 0)),
  /** Curse skills that apply at least one status effect (excludes pure ground
   *  domains like Soporific Veil that apply no status to rupture or carry on hit). */
  statusCurse: inst => instanceEffects(inst).some(e => e.type === 'status'),
  /** Eligible for Gathered Casting conversion (matches supportBanks.gatheredCast,
   *  refusing sub-0.3s flicks, concentration/charge/multitude, strobes, passive
   *  replenish summons, Overcharge, and trigger meta-gems). */
  gatherable: (inst, _param, asking) => {
    const mode = instanceCastMode(inst);
    const d = instanceDelivery(inst);
    return (mode === 'cast' || mode === 'perfect' || mode === 'timed')
      && !inst.def.concentration && !instancePool(inst) && !inst.def.invokes
      && !(d.type === 'ground' && d.strobe) && !(d.type === 'summon' && d.replenish)
      && instanceBaseUseTime(inst) >= 0.3
      && !hostSockets(inst).some(s => s.def !== asking
        && (s.def.trigger !== undefined || s.def.overcharge !== undefined || !!s.def.guardCast));
  },
  /** Bar-cast disciplines ('barCast:overcharge' and 'barCast:timing'): refuses
   *  charge/concentration/multitude/strobe/replenish/triggered/guardCast hosts; timing
   *  refuses instant flicks unless Overcharge, Gathered Casting, or addedCastTime supplies a bar. */
  barCast: (inst, param, asking) => {
    const mode = instanceCastMode(inst);
    const d = instanceDelivery(inst);
    if (mode !== 'cast' && mode !== 'perfect' && mode !== 'timed' && mode !== 'overcharge') return false;
    if (inst.def.concentration || instancePool(inst) || inst.def.invokes) return false;
    if ((d.type === 'ground' && d.strobe) || (d.type === 'summon' && d.replenish)) return false;
    const others = hostSockets(inst).filter(s => s.def !== asking);
    if (others.some(s => s.def.trigger !== undefined || !!s.def.guardCast)) return false;
    if (param === 'overcharge') {
      return !others.some(s => s.def.gather !== undefined || s.def.overcharge !== undefined);
    }
    if (param === 'timing') {
      return instanceBaseUseTime(inst) > 0.05
        || mode === 'overcharge'
        || others.some(s => s.def.overcharge !== undefined || s.def.gather !== undefined);
    }
    return true;
  },
  /** Guarded Casting ('guardCastable'): fires instantly mid-block without
   *  clobbering the guard stance; refuses held/timed/multitude cast modes,
   *  concentration, strobes, and bar/totem/trigger conversions. */
  guardCastable: (inst, _param, asking) => {
    const mode = instanceCastMode(inst);
    const d = instanceDelivery(inst);
    if (mode !== 'cast' || inst.def.concentration || instancePool(inst) || inst.def.invokes) return false;
    if ((d.type === 'ground' && d.strobe) || (d.type === 'summon' && d.replenish)) return false;
    return !hostSockets(inst).some(s => s.def !== asking
      && (s.def.gather !== undefined || s.def.overcharge !== undefined
        || s.def.strikeTiming !== undefined || s.def.trigger !== undefined
        || s.def.mods.some(m => m.stat === 'castAsTotem' && m.value > 0)));
  },
  /** Spirit Totem ('totemable'): matches canPlantSkillTotem and refuses
   *  strobes, passive replenish summons, triggers, and Guarded Casting. */
  totemable: (inst, _param, asking) => {
    const mode = instanceCastMode(inst);
    const d = instanceDelivery(inst);
    if (['construct', 'aura', 'detonate', 'summon', 'mark', 'dash', 'blink', 'leap', 'carom'].includes(d.type)) return false;
    if (d.type === 'self' && mode !== 'guard') return false;
    if ((d.type === 'ground' && d.strobe) || (d.type === 'summon' && d.replenish)) return false;
    return !hostSockets(inst).some(s => s.def !== asking
      && (s.def.trigger !== undefined || !!s.def.guardCast));
  },
  /** Trigger meta-gems ('triggerable'): refuses flasks, charge/concentration,
   *  strobes, passive replenish summons, and bar/totem/unleash/guardCast gems. */
  triggerable: (inst, _param, asking) => {
    const mode = instanceCastMode(inst);
    const d = instanceDelivery(inst);
    if (inst.def.tags.includes('flask') || inst.def.channel || mode === 'guard'
      || mode === 'charge' || !!inst.def.concentration
      || d.type === 'aura' || d.type === 'dash' || d.type === 'blink'
      || d.type === 'leap' || d.type === 'carom'
      || instancePool(inst) || inst.def.invokes || instanceComboChain(inst)
      || (d.type === 'ground' && d.strobe) || (d.type === 'summon' && d.replenish)) return false;
    return !hostSockets(inst).some(s => s.def !== asking
      && (s.def.gather !== undefined || s.def.overcharge !== undefined
        || s.def.strikeTiming !== undefined || !!s.def.guardCast
        || s.def.mods.some(m => (m.stat === 'castAsTotem' || m.stat === 'unleashMax') && m.value > 0)));
  },
  /** Minion-affecting offering buffs ('offeringBuff') that read offeringShare. */
  offeringBuff: inst =>
    instanceEffects(inst).some(e => e.type === 'buff' && e.affects === 'minions'),
  /** Melee swing deliveries ('meleeSwing' for true melee swings; 'meleeSwing:arc'
   *  also admits cone wedges and crescent ground that read swingArc/meleeReach). */
  meleeSwing: (inst, param) => {
    const d = instanceDelivery(inst);
    if (d.type === 'melee' || attackSequenceSweepInstances(inst).some(c => instanceDelivery(c).type === 'melee')) return true;
    return param === 'arc' && (d.type === 'cone' || (d.type === 'ground' && d.shape === 'crescent'));
  },
  /** Long-cast skills (useTime > TRIGGER_CFG.maxUseTime) that require a
   *  triggerPermit (Sequenced Invocation) to be triggered. */
  longCast: inst => instanceBaseUseTime(inst) > TRIGGER_CFG.maxUseTime,
  /** Re-armable ground embeds (constructs or projectile-planted lances/snares
   *  with a runOver trigger) that read embedIcd. */
  embed: inst => {
    const d = instanceDelivery(inst);
    return (d.type === 'construct' && !!d.embed?.runOver)
      || (d.type === 'projectile' && !!d.plantOnLand?.embed?.runOver);
  },
  /** Spawns a world body that a caster-link tether (Transient Inferno) can
   *  attach to — constructs, summons, or object-birthing support grafts. */
  spawnedObject: (inst, _param, asking) => {
    const d = instanceDelivery(inst);
    if (d.type === 'construct' || d.type === 'summon') return true;
    return hostSockets(inst).some(s => s.def !== asking
      && (s.def.summon !== undefined || s.def.corpseSpawn !== undefined
        || s.def.birth !== undefined || s.def.dominate !== undefined
        || s.def.brood !== undefined || s.def.rollBase?.kind === 'spawn'
        || s.def.mods.some(m => (m.stat === 'castAsTotem' || m.stat === 'proc_summon_phantasm') && m.value > 0)));
  },
  /** Spawns allied minion bodies (native 'summon'-tagged skills or minion-birthing support grafts). */
  spawnedMinion: (inst, _param, asking) => {
    if (inst.def.tags.includes('summon') || instanceDelivery(inst).type === 'summon') return true;
    return hostSockets(inst).some(s => s.def !== asking
      && (s.def.summon !== undefined || s.def.corpseSpawn !== undefined
        || s.def.birth !== undefined || s.def.dominate !== undefined
        || s.def.brood !== undefined || s.def.rollBase?.kind === 'spawn'
        || s.def.mods.some(m => m.stat === 'proc_summon_phantasm' && m.value > 0)));
  },
  /** Native 'minion'-tagged skills (summons & companions) or minion-birthing support grafts. */
  minionOrSpawned: (inst, param, asking) =>
    inst.def.tags.includes('minion') || SUPPORT_MECHANISMS.spawnedMinion(inst, param, asking),
  /** Rejects continuous non-guard channeled skills while permitting held Guard stances. */
  nonChanneledOrGuard: inst =>
    !inst.def.tags.includes('channel') || inst.def.tags.includes('guard'),
  /** Delayed fuse payload (innate SkillDef.fuse, tree fuse, or socketed Time Fuse). */
  fuse: inst => !!instanceFuse(inst),
  /** Protection dome constructs (Sanctuary, Torpor Field) that read domeDeflects. */
  dome: inst => {
    const d = instanceDelivery(inst);
    return d.type === 'construct' && d.kind === 'dome';
  },
  /** Minion lifecycle sub-economies ('decay' for decaying summons, 'respawn'
   *  for auto-reviving/replenishing/reforming summons). */
  minionLifecycle: (inst, param) => {
    const d = instanceDelivery(inst);
    if (d.type !== 'summon') return false;
    if (param === 'decay') return !!d.decay;
    if (param === 'respawn') {
      return !!d.replenish || !!d.strikeRelease || !!d.persistent || !!d.frame;
    }
    return true;
  },
  /** Eligible for Unleash seal repeats (refuses toggled strobes, passive
   *  replenish summons, and skills with castPolicy.repeats === false). */
  unleashable: (inst, _param, asking) => {
    const d = instanceDelivery(inst);
    if (inst.def.castPolicy?.repeats === false) return false;
    if ((d.type === 'ground' && d.strobe) || (d.type === 'summon' && d.replenish)) return false;
    return !hostSockets(inst).some(s => s.def !== asking && s.def.trigger !== undefined);
  },
  /** Spends or reserves mana/life scaled by the `manaCost` multiplier
   *  (refuses 0-cost charge-only flasks and passive replenish summons, while
   *  self-lifting when a co-socketed gem adds flat mana/life cost). */
  resourceCost: (inst, _param, asking) => {
    const d = instanceDelivery(inst);
    if (d.type === 'summon' && d.replenish) return false;
    if (inst.def.manaCost > 0 || (inst.def.lifeCost ?? 0) > 0) return true;
    const cs = inst.def.costScaling;
    if (cs && ((cs.manaPctMax ?? 0) > 0 || (cs.lifePctMax ?? 0) > 0 || (cs.lifePctCur ?? 0) > 0)) return true;
    if (d.type === 'aura' && ((d.upkeep?.reserveMana ?? 0) > 0 || (d.upkeep?.manaPerSec ?? 0) > 0 || (d.upkeep?.manaPctMaxPerSec ?? 0) > 0 || (d.upkeep?.manaPctCurPerSec ?? 0) > 0 || (d.upkeep?.lifeFractionPerSec ?? 0) > 0)) return true;
    if (d.type === 'summon' && (d.persistent?.reserve ?? 0) > 0) return true;
    if (instanceCurseField(inst)) return true;
    return hostSockets(inst).some(s => s.def !== asking
      && [...s.def.mods, ...(s.def.perLevel ?? [])].some(m => (m.stat === 'addedManaCost' || m.stat === 'addedLifeCost') && m.value > 0));
  },
  /** Has a non-instant, non-channel, non-guard cast bar whose movement speed
   *  is below 100%, so `castMobility` (Fleetfoot Casting) actually unroots or
   *  accelerates the caster; self-lifts under Overcharge or Gathered Casting. */
  castTime: (inst, _param, asking) => {
    const mode = instanceCastMode(inst);
    if (mode === 'channel' || mode === 'guard') return false;
    const d = instanceDelivery(inst);
    if ((d.type === 'ground' && d.strobe) || (d.type === 'summon' && d.replenish)) return false;
    if ((inst.def.castMove ?? 0) >= 1) return false;
    const others = hostSockets(inst).filter(s => s.def !== asking);
    const hasBar = (instanceBaseUseTime(inst) > 0 && !(inst.def.tags.includes('instant') && instanceBaseUseTime(inst) <= inst.def.useTime))
      || mode === 'overcharge' || mode === 'charge'
      || others.some(s => s.def.overcharge !== undefined || s.def.gather !== undefined);
    return hasBar;
  },
  /** Single-authority override lanes ('exclusive:<lane>'): prevents co-socketing
   *  two mutually contradictory overrides where one would silently die while
   *  still charging its cost/damage penalty. */
  exclusive: (inst, param, asking) => {
    const others = hostSockets(inst).filter(s => s.def !== asking);
    switch (param) {
      case 'aoeShape':
        return !others.some(s => s.def.mods.some(m => m.stat === 'aoeShape' && m.kind === 'override'));
      case 'projReturn':
        return !others.some(s => s.def.mods.some(m => m.stat === 'projReturn' && m.kind === 'override'));
      case 'cadence':
        return !others.some(s => s.def.cadence !== undefined);
      case 'curseField':
        return !others.some(s => s.def.curseField !== undefined || s.def.curseOnHit !== undefined);
      case 'auraReserve':
        return !others.some(s => s.def.auraDuration !== undefined || s.def.reserveLife !== undefined);
      case 'trigger':
        return !others.some(s => s.def.trigger !== undefined);
      case 'fissurePath':
        return !others.some(s => s.def.fissurePath !== undefined);
      case 'trail':
        return !others.some(s => s.def.trail !== undefined);
      case 'aim':
        return !others.some(s => s.def.aim !== undefined);
      case 'ultimateGauge':
        return !inst.def.gauge
          && !others.some(s => s.def.ultimateGauge !== undefined)
          && (!!asking?.ultimateGauge?.cooldownPer || !others.some(s => s.def.requiresMechanisms?.includes('cooldown')));
      default:
        return true;
    }
  },
};

/** Resolve one requiresMechanisms entry — 'name' or 'name:param' (the
 *  parameterized form: 'affliction:bleed', 'status:power'). Unknown
 *  names pass open (the registry is the authority; a stale save's
 *  unknown mechanism must not brick a socket). */
export function mechanismHolds(m: string, inst: SkillInstance, asking?: SupportDef): boolean {
  const sep = m.indexOf(':');
  const base = sep === -1 ? m : m.slice(0, sep);
  const param = sep === -1 ? undefined : m.slice(sep + 1);
  const pred = SUPPORT_MECHANISMS[base];
  return pred ? pred(inst, param, asking) : true;
}

/** The mechanism half of the socket gate, shared by the host lane and
 *  the crew hop. */
export function supportMechanismsFit(sup: SupportDef, inst: SkillInstance): boolean {
  for (const m of sup.requiresMechanisms ?? []) {
    if (!mechanismHolds(m, inst, sup)) return false;
  }
  return true;
}

/**
 * Instance-aware support gating: supports compose with supports. A Dive
 * Bomb socketed into Dash grants 'aoe', and No Man's Land — which demands
 * 'aoe' — now fits in the next socket; Austerity's levy stands a cooldown
 * up and Alacrity — which demands 'cooldown' — fits beside it.
 */
export function supportFitsInst(sup: SupportDef, inst: SkillInstance, rolled?: SupportRolled): boolean {
  return supportFitsOwnInst(sup, inst, rolled)
    || (!sup.martialChain && attackSequenceSweepInstances(inst).some(component => supportFitsOwnInst(sup, component, rolled)));
}

/** One delivery's gate. Component admission never widens the host's tags. */
export function supportFitsOwnInst(sup: SupportDef, inst: SkillInstance, rolled?: SupportRolled): boolean {
  if (!allowsSupport(inst.def, sup)) return false;
  const serving = hostSockets(inst);
  const tagPool = [...instanceBaseTags(inst)];
  for (const s of serving) {
    if (s.def.id !== sup.id && s.def.grantsTags?.length) tagPool.push(...s.def.grantsTags);
  }
  if (!supportFitsTags(sup, tagPool)) return false;
  if (sup.grantsTags?.length) {
    for (const s of serving) {
      if (s.def.id !== sup.id && s.def.excludeTags?.some(ex => sup.grantsTags!.includes(ex))) return false;
    }
  }
  if (!supportMechanismsFit(sup, inst)) return false;
  // THE GATE READS THE CUT (the support base — her Card-D ruling): a
  // chassis gem's resolved rows add their own demands — refuse ONLY a cut
  // that structurally cannot work on this host; the same chassis with a
  // workable cut sockets fine. Blob-less reads the canonical cut.
  if (sup.rollBase) {
    for (const m of veinMechanisms(sup.rollBase, rolled)) {
      if (!mechanismHolds(m, inst, sup)) return false;
    }
  }
  return true;
}

/** What a summon skill's CREW is known to cast at socket time: the minted
 *  monsters' skill defs. 'unknowable' = corpse-raised crews (Raise Spectre,
 *  Revive) — we cannot say what the player will raise, so every gem that
 *  rides minions may board and fit resolves per-body at spawn. null = the
 *  instance mints no minions. Resolution lives with the registries
 *  (World.summonCrewSkills); this type keeps the engine helpers pure. */
export type SummonCrew = SkillDef[] | 'unknowable' | null;

/** School conversion is skill-local, so support census and actual casts see the same element. */
export function summonSchoolSkill(d: SummonDelivery, monsterId: string, def: SkillDef): SkillDef {
  const school = d.arts?.schools?.find(s => s.monster === monsterId);
  if (!school?.conversion || !def.effects.some(f => f.type === 'damage')) return def;
  return { ...def, color: school.color ?? def.color, tags: [...new Set([...def.tags, school.id])],
    innateMods: [...(def.innateMods ?? []), { stat: 'convert_physical_' + school.id, kind: 'flat', value: school.conversion }] };
}
/** Resolve per-form lessons without chaining replacements. */
export function summonKitIds(d: SummonDelivery, monsterId: string, native: string[]): string[] {
  let ids = d.shell ? [d.shell.strikeSkill] : [...native];
  const rules = (d.crewRules ?? []).filter(r => r.monsterIds.includes(monsterId));
  // Replacements only read the original kit: ordering cannot build replacement chains.
  ids = ids.map(id => rules.flatMap(r => r.replace ?? []).reverse().find(r => r.from === id)?.to ?? id);
  if (d.frame?.primary) ids = [d.shell?.strikeSkill ?? d.frame.primary, ...[d.frame.slam,d.frame.protect?.sweep].filter((id):id is string=>!!id)];
  if (d.cohort?.primary) ids = [d.cohort.primary, ...(d.cohort.challenge ? [d.cohort.challenge] : [])];
  if (d.arts?.rite && d.arts.riteAutonomous) ids.push(d.arts.rite);
  const school = d.arts?.schools?.find(s => s.monster === monsterId);
  if (school) { if (ids.length) ids[0] = school.primary; else ids.push(school.primary); }
  if (d.arts?.lessons && school) ids.push(school.signature);
  return [...new Set([...ids, ...(d.strikeRelease ? [d.strikeRelease.skill] : []), ...(d.crewSkills ?? []), ...(d.crewAuras ?? []), ...rules.flatMap(r => r.skills ?? [])])].filter(id => id !== d.arts?.rite || d.arts?.riteAutonomous === true);
}

/**
 * Resolve a summon delivery's knowable crew — the pure core behind
 * World.summonCrewSkills (instance-aware) and the validator's crew-hop
 * audit (def-level). Registries arrive as lookups so the engine stays
 * data-free. The whole POSSIBLE kit counts: base skills plus level-gated
 * grants, across the whole pool — generous by design, since a gem that
 * fits ANY possible crew member may board and simply never forwards onto
 * bodies that don't cast it. A corpse-sourced delivery with no fixed
 * monsterId is 'unknowable' (Raise Spectre); with one (Shaman's Call,
 * which eats a corpse but births a fixed body) the crew stays knowable.
 */
export function summonCrewOf(
  d: SummonDelivery | undefined,
  monster: (id: string) => { skills: string[]; grants?: { skill?: string }[] } | undefined,
  skill: (id: string) => SkillDef | undefined,
): SummonCrew {
  if (!d) return null;
  if (d.fromCorpse && !d.monsterId) return 'unknowable';
  const ids = [...(d.monsterId ? [d.monsterId] : (d.pool ?? []).map(p => p.id)), ...(d.outriders ?? [])];
  const out: SkillDef[] = [];
  const seen = new Set<string>();
  const add = (skillId: string | undefined, mid?: string): void => {
    const school = d.arts?.schools?.find(s => s.monster === mid && s.conversion);
    const key = skillId + ':' + (school?.id ?? '');
    if (!skillId || seen.has(key)) return;
    const source = skill(skillId); if (!source) return;
    const def = mid ? summonSchoolSkill(d, mid, source) : source;
    seen.add(key);
    if (skillId === d.arts?.discordance) {
      const elements = d.arts.schools?.filter(s => ids.includes(s.monster)).map(s => s.id) ?? [];
      out.push({ ...def, tags: [...def.tags.filter(t => !['fire', 'cold', 'lightning', 'chaos'].includes(t)), ...elements] });
    } else out.push(def);
  };
  for (const mid of ids) {
    const mdef = monster(mid);
    if (!mdef) continue;
    for (const sid of summonKitIds(d, mid, [...mdef.skills, ...(mdef.grants ?? []).flatMap(g => g.skill ? [g.skill] : [])])) add(sid, mid);
    for (const id of cohortSkillIds(d)) add(id, mid);
    for (const id of frameSkillIds(d)) add(id, mid);
  }
  for (const id of summonArtIds(d)) add(id);
  return out.length ? out : null;
}

/**
 * Which of a summon's CREW skills this support would board, composing the
 * host's OTHER riding sockets to fixpoint per crew skill — the crew-side
 * mirror of hostSockets, and the one truth behind the socket gate, the ⤳
 * markers, and the sim injector's legality check. Faultfinder grants
 * 'fissure' aboard the warrior's Cleave, so Tectonic Echoes serves that
 * same Cleave even though the bare def never fit it. 'unknowable' for
 * corpse crews (anything riding may board — fit resolves per-body at
 * raise); null when it boards nothing.
 */
export function crewSkillsServed(sup: SupportDef, inst: SkillInstance, crew: SummonCrew): SkillDef[] | 'unknowable' | null {
  if (!crew || !allowsSupport(inst.def, sup) || !supportRidesMinions(sup)) return null;
  if (crew === 'unknowable') return 'unknowable';
  // Riders come off the FULL slot lane (sockets + grafts): the forward
  // lane (World.forwardSummonSockets) already carries grafts aboard the
  // minted bodies, so the gate/⤳/legality truth here must see the same
  // pool — a grafted Faultfinder admits Tectonic Echoes aboard the crew
  // exactly as a socketed one would, mechanism hop included. A raw
  // inst.sockets read would refuse links the crew genuinely runs.
  const riders = socketsWithGrafts(inst).filter((x): x is SupportInstance =>
    !!x && x.def.id !== sup.id && supportRidesMinions(x.def));
  const served = crew.filter(cd => {
    if (!allowsSupport(cd, sup)) return false;
    const pool = [...cd.tags];
    const admitted = new Set<SupportInstance>();
    let grew = true;
    while (grew) {
      grew = false;
      for (const g of riders) {
        if (admitted.has(g) || !allowsSupport(cd, g.def) || !supportFitsTags(g.def, pool)) continue;
        admitted.add(g);
        if (g.def.grantsTags) { pool.push(...g.def.grantsTags); grew = true; }
      }
    }
    const admittedList = [...admitted];
    let pruned = true;
    while (pruned) {
      pruned = false;
      for (let i = admittedList.length - 1; i >= 0; i--) {
        const g = admittedList[i];
        if (!admitted.has(g)) continue;
        const otherPool = [...cd.tags];
        for (const o of admitted) {
          if (o.def.id !== g.def.id && o.def.grantsTags?.length) otherPool.push(...o.def.grantsTags);
        }
        if (!supportFitsTags(g.def, otherPool)) {
          admitted.delete(g);
          pruned = true;
        }
      }
    }
    const finalPool = [...cd.tags];
    for (const g of admitted) {
      if (g.def.grantsTags?.length) finalPool.push(...g.def.grantsTags);
    }
    if (!supportFitsTags(sup, finalPool)) return false;
    if (sup.grantsTags?.length) {
      for (const g of admitted) {
        if (g.def.excludeTags?.some(ex => sup.grantsTags!.includes(ex))) return false;
      }
    }
    // THE MECHANISM HOP (2026-07-21 — the crew-fit half of the golden
    // rule): requiresMechanisms resolves against the crew skill AS THE
    // MINION WILL CAST IT — a pseudo-instance of the crew def wearing
    // the admitted riders — so Septic Bargain refuses a court whose
    // crew cannot fester and fits the moment a poison gem rides beside
    // it (the H1 pin, aboard the court), and the strikes floor opens
    // through a crew that genuinely hits.
    if (sup.requiresMechanisms?.length) {
      const ci = makeSkillInstance(cd, 1, Math.max(1, admitted.size));
      let slot = 0;
      for (const g of admitted) ci.sockets[slot++] = g;
      if (!supportMechanismsFit(sup, ci)) return false;
    }
    return true;
  });
  return served.length ? served : null;
}

/**
 * Crew-aware socket gate — THE fit check for socketing a gem into a skill.
 * A support fits when the instance itself takes it (the ordinary tag gate,
 * supports-compose-with-supports included) OR when the skill mints minions
 * the support would board: same gems, one gate, full parity between what
 * the player casts and what the crew casts. Splitting refuses a bare
 * Summon Skeleton Warrior (no projectile anywhere in the crew) but boards
 * the Archer through the bow his bones carry.
 */
export function supportFitsInstOrCrew(
  sup: SupportDef, inst: SkillInstance, crew: SummonCrew, rolled?: SupportRolled,
): boolean {
  return supportFitsInst(sup, inst, rolled) || crewSkillsServed(sup, inst, crew) !== null;
}

/**
 * The level the skill actually OPERATES at: invested points plus every
 * socketed +level gem. Deliberately UNCAPPED — the point cap (skillMaxLevel)
 * only gates spending, so +level investment pushes perLevel growth past the
 * cap and unlocks over-cap thresholds.
 */
export function effectiveSkillLevel(inst: SkillInstance): number {
  let lv = inst.level + Math.floor(inst.bonusLevels ?? 0);
  for (const s of hostSockets(inst)) {
    if (!s.def.levelBonus) continue;
    lv += Math.floor(s.def.levelBonus + (s.def.levelBonusPer ?? 0) * (s.level - 1));
  }
  return lv;
}

/**
 * The instance's OWN modifiers — innate, minting-context extras, level
 * growth (at the EFFECTIVE level) and reached thresholds — WITHOUT socket
 * contributions. The construct `parentSkill` sheet source feeds a
 * castSkillId payload through this (2026-07-22): socketed gems reach the
 * payload ONLY as forwarded sockets (fit-gated, forward-priced), never as
 * a second leaked copy — the double-count is dead by construction.
 */
export function instanceInnateMods(inst: SkillInstance): Modifier[] {
  const out: Modifier[] = [];
  if (inst.def.innateMods) out.push(...inst.def.innateMods);
  if (inst.extraMods) out.push(...inst.extraMods);
  if (inst.comboTreeMods) out.push(...inst.comboTreeMods);
  // THE SKILL-MODE TREES (M1): spent nodes' skill-local mods join the
  // instance's own lane — one fold, every stat read covered. Unpicked
  // instances pay one null check (the transparency law).
  const treeMods = instanceTreeMods(inst);
  if (treeMods) out.push(...treeMods);
  const eff = effectiveSkillLevel(inst);
  const perLevel = inst.def.leveling?.perLevel ?? DEFAULT_LEVELING;
  const lv = eff - 1;
  if (lv > 0) for (const m of perLevel) out.push({ ...m, value: m.value * lv });
  if (inst.def.thresholds) {
    for (const t of inst.def.thresholds) if (eff >= t.level) out.push(...t.mods);
  }
  return out;
}

interface SocketSlotStamp {
  ref: SupportInstance | null;
  def: SupportDef | null;
  level: number;
  scale: number | undefined;
  rolled: SupportRolled | undefined;
  rolledSig: string | undefined;
}

interface InstMemo {
  def: SkillDef;
  defTagsSnap: readonly SkillTag[];
  defDelivery: SkillDef['delivery'];
  defTree: SkillDef['tree'];
  defProjectileArts: SkillDef['projectileArts'];
  defAttackSequence: SkillDef['attackSequence'];
  defCastMode: CastMode | undefined;
  defUseTime: number;
  defConc: SkillDef['concentration'];
  projectileRole: SkillInstance['projectileRole'];
  projectileSpec: SkillInstance['projectileSpec'];
  sequenceRole: SkillInstance['sequenceRole'];
  guardArtsPayload: SkillInstance['guardArtsPayload'];
  sourceContextTags: SkillInstance['sourceContextTags'];
  attunedForm: string | undefined;
  empowermentRank: number | undefined;
  treeNodesSnap: readonly string[] | undefined;
  summonSchoolsSnap: readonly string[] | undefined;
  socketsLen: number;
  socketsSnap: readonly SocketSlotStamp[] | null;
  graftsLen: number;
  graftsSnap: readonly SocketSlotStamp[] | null;
  probeBody: string | undefined;
  probeBodyTagCount: number;
  delivery: SkillDef['delivery'];
  baseTags: SkillTag[];
  serving: SupportInstance[];
  granted: SkillTag[];
  contextTags: SkillTag[];
  mayHaveEquipGlobals: boolean;
  chargeGain: ChargeGainSpec[];
  defChargeGain: SkillDef['chargeGain'];
  defChargeGainLen: number;
  // Memoized instanceMods layer (invalidated by structural changes OR level/stack/extra changes)
  mods: Modifier[] | null;
  modsLevel: number;
  modsBonusLevels: number;
  modsStackN: number;
  modsCrewBoarding: 'gated' | 'free';
  defInnate: readonly Modifier[] | undefined;
  defInnateLen: number;
  extraModsSnap: readonly Modifier[] | undefined;
  comboTreeModsSnap: readonly Modifier[] | undefined;
  nativeCrewFactionsSnap: readonly string[] | undefined;
}

interface DefTagMemo {
  tagsSnap: readonly SkillTag[];
  deliveryRef: SkillDef['delivery'];
  castMode: CastMode | undefined;
  useTime: number;
  conc: SkillDef['concentration'];
  probeBody: string | undefined;
  probeBodyTagCount: number;
  contextTags: SkillTag[];
}

interface ContextTagCacheEntry {
  base?: Set<SkillTag>;
  single?: Map<SkillTag, Set<SkillTag>>;
  pair?: Map<SkillTag, Map<SkillTag, Set<SkillTag>>>;
  byArray?: WeakMap<readonly SkillTag[], Set<SkillTag>>;
  multi?: TaggedSetCache;
}

const INST_MEMO = new WeakMap<SkillInstance, InstMemo>();
const DEF_TAG_MEMO = new WeakMap<SkillDef, DefTagMemo>();
const CONTEXT_TAG_CACHE = new WeakMap<readonly SkillTag[], ContextTagCacheEntry>();
const MEMOIZED_TAG_ARRAYS = new WeakSet<readonly SkillTag[]>();

function rolledSigOf(s: SupportInstance): string | undefined {
  if (!s.rolled) return undefined;
  const axes = s.def.rollBase?.axes;
  if (!axes) return '';
  let sig = '';
  for (let i = 0; i < axes.length; i++) {
    const id = axes[i].id;
    sig += id + ':' + (s.rolled[id] ?? '') + ';';
  }
  return sig;
}

function captureSockets(arr: readonly (SupportInstance | null)[]): readonly SocketSlotStamp[] | null {
  let anyNonNull = false;
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] !== null) { anyNonNull = true; break; }
  }
  if (!anyNonNull) return null;
  const snap: SocketSlotStamp[] = new Array(arr.length);
  for (let i = 0; i < arr.length; i++) {
    const s = arr[i];
    snap[i] = s
      ? {
          ref: s,
          def: s.def,
          level: s.level,
          scale: s.forwardScale,
          rolled: s.rolled,
          rolledSig: s.rolled !== undefined ? rolledSigOf(s) : undefined,
        }
      : { ref: null, def: null, level: 0, scale: undefined, rolled: undefined, rolledSig: undefined };
  }
  return snap;
}

function socketsMatch(
  len: number,
  snap: readonly SocketSlotStamp[] | null,
  live: readonly (SupportInstance | null)[] | undefined,
): boolean {
  const liveLen = live?.length ?? 0;
  if (liveLen !== len) return false;
  if (liveLen === 0) return true;
  if (snap === null) {
    for (let i = 0; i < liveLen; i++) {
      if (live![i] !== null) return false;
    }
    return true;
  }
  for (let i = 0; i < liveLen; i++) {
    const s = live![i];
    const st = snap[i];
    if (s !== st.ref) return false;
    if (s !== null) {
      if (
        s.def !== st.def ||
        s.level !== st.level ||
        s.forwardScale !== st.scale ||
        s.rolled !== st.rolled ||
        (s.rolled !== undefined && rolledSigOf(s) !== st.rolledSig)
      ) {
        return false;
      }
    }
  }
  return true;
}

function strArrayMatches(
  snap: readonly string[] | undefined,
  live: readonly string[] | undefined,
): boolean {
  if (!snap) return !live || live.length === 0;
  if (!live || live.length !== snap.length) return false;
  for (let i = 0; i < snap.length; i++) {
    if (snap[i] !== live[i]) return false;
  }
  return true;
}

function modArrayMatches(
  snap: readonly Modifier[] | undefined,
  live: readonly Modifier[] | undefined,
): boolean {
  if (!snap) return !live || live.length === 0;
  if (!live || live.length !== snap.length) return false;
  for (let i = 0; i < snap.length; i++) {
    const a = snap[i];
    const b = live[i];
    if (a !== b && (a.stat !== b.stat || a.kind !== b.kind || a.value !== b.value)) return false;
  }
  return true;
}

function instMemoMatches(existing: InstMemo, inst: SkillInstance): boolean {
  const def = inst.def;
  return (
    existing.def === def &&
    existing.defDelivery === def.delivery &&
    existing.defTree === def.tree &&
    existing.defProjectileArts === def.projectileArts &&
    existing.defAttackSequence === def.attackSequence &&
    existing.defCastMode === def.castMode &&
    existing.defUseTime === def.useTime &&
    existing.defConc === def.concentration &&
    existing.projectileRole === inst.projectileRole &&
    existing.projectileSpec === inst.projectileSpec &&
    existing.sequenceRole === inst.sequenceRole &&
    existing.guardArtsPayload === inst.guardArtsPayload &&
    existing.sourceContextTags === inst.sourceContextTags &&
    existing.attunedForm === inst.attunedForm &&
    existing.empowermentRank === inst.empowermentRank &&
    strArrayMatches(existing.defTagsSnap, def.tags) &&
    strArrayMatches(existing.treeNodesSnap, inst.treeNodes) &&
    strArrayMatches(existing.summonSchoolsSnap, inst.summonSchools) &&
    socketsMatch(existing.socketsLen, existing.socketsSnap, inst.sockets) &&
    socketsMatch(existing.graftsLen, existing.graftsSnap, inst.grafts) &&
    (existing.probeBody === undefined ||
      minionBodyTags(existing.probeBody).length === existing.probeBodyTagCount)
  );
}

function computeMayHaveEquipGlobals(inst: SkillInstance, serving: readonly SupportInstance[]): boolean {
  const treeMods = instanceTreeMods(inst);
  if (treeMods) {
    for (let i = 0; i < treeMods.length; i++) {
      const m = treeMods[i];
      if (!m.tags?.length && WORN_SKILL_GLOBAL_STATS.has(m.stat)) return true;
    }
  }
  const thresholds = inst.def.thresholds;
  if (thresholds) {
    for (let ti = 0; ti < thresholds.length; ti++) {
      const mods = thresholds[ti].mods;
      for (let mi = 0; mi < mods.length; mi++) {
        const m = mods[mi];
        if (!m.tags?.length && WORN_SKILL_GLOBAL_STATS.has(m.stat)) return true;
      }
    }
  }
  for (let si = 0; si < serving.length; si++) {
    const s = serving[si];
    const mods = s.def.mods;
    for (let mi = 0; mi < mods.length; mi++) {
      if (GLOBAL_SUPPORT_STATS.has(mods[mi].stat)) return true;
    }
    const perLvl = s.def.perLevel;
    if (perLvl) {
      for (let mi = 0; mi < perLvl.length; mi++) {
        if (GLOBAL_SUPPORT_STATS.has(perLvl[mi].stat)) return true;
      }
    }
  }
  return false;
}

function getInstStructure(inst: SkillInstance): InstMemo {
  const ownExisting = INST_MEMO.get(inst);
  if (ownExisting !== undefined && instMemoMatches(ownExisting, inst)) {
    return ownExisting;
  }
  const proto = inst.memoProto;
  if (proto !== undefined && proto !== inst) {
    const protoExisting = INST_MEMO.get(proto);
    if (protoExisting !== undefined && instMemoMatches(protoExisting, inst)) {
      return protoExisting;
    }
  }
  const def = inst.def;

  // 1. Compute resolved delivery + baseTags
  const delivery = computeInstanceDelivery(inst);
  const delta = instanceTreeOver(inst)?.tags;
  const remove = delta?.remove;
  const bSet = new Set<SkillTag>();
  for (let i = 0; i < def.tags.length; i++) {
    const t = def.tags[i];
    if (!remove || !remove.includes(t)) bSet.add(t);
  }
  if (delta?.add) {
    for (let i = 0; i < delta.add.length; i++) bSet.add(delta.add[i]);
  }
  if (delivery.type === 'summon' && delivery.pool) {
    for (let i = 0; i < delivery.pool.length; i++) {
      const pt = delivery.pool[i].tags;
      if (pt) for (let j = 0; j < pt.length; j++) bSet.add(pt[j]);
    }
  }
  const baseTags = [...bSet];

  // 2. Compute hostSockets + grantedTags fixpoint
  const rawSockets = socketsWithGrafts(inst);
  let serving: SupportInstance[] = EMPTY_SUPPORTS;
  let granted: SkillTag[] = EMPTY_TAGS;
  if (rawSockets.length > 0) {
    let anySocket = false;
    for (let i = 0; i < rawSockets.length; i++) {
      if (rawSockets[i] !== null) { anySocket = true; break; }
    }
    if (anySocket) {
      const admitted: boolean[] = new Array(rawSockets.length).fill(false);
      const pool = baseTags.slice();
      let grew = true;
      while (grew) {
        grew = false;
        for (let i = 0; i < rawSockets.length; i++) {
          const s = rawSockets[i];
          if (!s || admitted[i] || !supportFitsTags(s.def, pool)) continue;
          const saddle = s.def.requiresMechanisms?.find(m => m.startsWith('saddleHost:'));
          if (saddle && !saddleHostFits(inst, baseTags, saddle.slice(11))) continue;
          admitted[i] = true;
          if (s.def.grantsTags) { pool.push(...s.def.grantsTags); grew = true; }
        }
      }
      // Symmetric exclusion: verify each admitted gem against baseTags plus
      // OTHER admitted gems' grantsTags (iterating from back to front so a
      // later incompatible gem yields to an earlier one without self-evicting
      // conversion gems whose grantsTags appear in their own excludeTags).
      let pruned = true;
      while (pruned) {
        pruned = false;
        for (let i = rawSockets.length - 1; i >= 0; i--) {
          const s = rawSockets[i];
          if (!s || !admitted[i]) continue;
          const otherPool = baseTags.slice();
          for (let j = 0; j < rawSockets.length; j++) {
            const o = rawSockets[j];
            if (i !== j && o && admitted[j] && o.def.id !== s.def.id && o.def.grantsTags?.length) {
              otherPool.push(...o.def.grantsTags);
            }
          }
          if (!supportFitsTags(s.def, otherPool)) {
            admitted[i] = false;
            pruned = true;
          }
        }
      }
      const out: SupportInstance[] = [];
      let gOut: SkillTag[] | undefined;
      for (let i = 0; i < rawSockets.length; i++) {
        const s = rawSockets[i];
        if (s && admitted[i]) {
          out.push(s);
          if (s.def.grantsTags?.length) (gOut ??= []).push(...s.def.grantsTags);
        }
      }
      if (out.length > 0) serving = out;
      if (gOut) {
        granted = gOut;
        if (gOut.length > 2) MEMOIZED_TAG_ARRAYS.add(gOut);
      }
    }
  }

  const bodies = delivery.type === 'summon'
    ? delivery.pool?.map(p => p.id) ?? (delivery.monsterId ? [delivery.monsterId] : [])
    : def.throng ? [def.throng.monsterId] : [];
  const probeBody = bodies.length > 0 ? bodies[0] : undefined;

  const memo: InstMemo = {
    def,
    defTagsSnap: def.tags.slice(),
    defDelivery: def.delivery,
    defTree: def.tree,
    defProjectileArts: def.projectileArts,
    defAttackSequence: def.attackSequence,
    defCastMode: def.castMode,
    defUseTime: def.useTime,
    defConc: def.concentration,
    projectileRole: inst.projectileRole,
    projectileSpec: inst.projectileSpec,
    sequenceRole: inst.sequenceRole,
    guardArtsPayload: inst.guardArtsPayload,
    sourceContextTags: inst.sourceContextTags,
    attunedForm: inst.attunedForm,
    empowermentRank: inst.empowermentRank,
    treeNodesSnap: inst.treeNodes?.length ? inst.treeNodes.slice() : undefined,
    summonSchoolsSnap: inst.summonSchools?.length ? inst.summonSchools.slice() : undefined,
    socketsLen: inst.sockets.length,
    socketsSnap: captureSockets(inst.sockets),
    graftsLen: inst.grafts?.length ?? 0,
    graftsSnap: inst.grafts?.length ? captureSockets(inst.grafts) : null,
    probeBody,
    probeBodyTagCount: probeBody !== undefined ? minionBodyTags(probeBody).length : 0,
    delivery,
    baseTags,
    serving,
    granted,
    contextTags: EMPTY_TAGS,
    mayHaveEquipGlobals: computeMayHaveEquipGlobals(inst, serving),
    chargeGain: computeInstanceChargeGain(inst, serving),
    defChargeGain: def.chargeGain,
    defChargeGainLen: def.chargeGain?.length ?? 0,
    mods: null,
    modsLevel: -1,
    modsBonusLevels: 0,
    modsStackN: 0,
    modsCrewBoarding: CREW_CFG.boarding,
    defInnate: undefined,
    defInnateLen: -1,
    extraModsSnap: undefined,
    comboTreeModsSnap: undefined,
    nativeCrewFactionsSnap: undefined,
  };
  // Register before castScopeTag(inst) so socketSpec/hostSockets hit memo.serving.
  INST_MEMO.set(inst, memo);
  if (proto !== undefined && proto !== inst && INST_MEMO.get(proto) === undefined && instMemoMatches(memo, proto)) {
    INST_MEMO.set(proto, memo);
  }

  const cSet = new Set<SkillTag>(baseTags);
  if (inst.sourceContextTags) for (const tag of inst.sourceContextTags) cSet.add(tag);
  for (let i = 0; i < granted.length; i++) cSet.add(granted[i]);
  cSet.add(castScopeTag(inst));
  if (bodies.length > 0) {
    for (const tag of summonScopeTags(bodies)) cSet.add(tag);
  }
  memo.contextTags = [...cSet];
  return memo;
}

function getDefContextTags(def: SkillDef): SkillTag[] {
  const existing = DEF_TAG_MEMO.get(def);
  if (
    existing !== undefined &&
    existing.deliveryRef === def.delivery &&
    existing.castMode === def.castMode &&
    existing.useTime === def.useTime &&
    existing.conc === def.concentration &&
    strArrayMatches(existing.tagsSnap, def.tags) &&
    (existing.probeBody === undefined ||
      minionBodyTags(existing.probeBody).length === existing.probeBodyTagCount)
  ) {
    return existing.contextTags;
  }
  const cSet = new Set<SkillTag>(def.tags);
  cSet.add(castScopeTag(def));
  const delivery = def.delivery;
  const bodies = delivery.type === 'summon'
    ? delivery.pool?.map(p => p.id) ?? (delivery.monsterId ? [delivery.monsterId] : [])
    : def.throng ? [def.throng.monsterId] : [];
  if (bodies.length > 0) {
    for (const tag of summonScopeTags(bodies)) cSet.add(tag);
  }
  const probeBody = bodies.length > 0 ? bodies[0] : undefined;
  const contextTags = [...cSet];
  DEF_TAG_MEMO.set(def, {
    tagsSnap: def.tags.slice(),
    deliveryRef: def.delivery,
    castMode: def.castMode,
    useTime: def.useTime,
    conc: def.concentration,
    probeBody,
    probeBodyTagCount: probeBody !== undefined ? minionBodyTags(probeBody).length : 0,
    contextTags,
  });
  return contextTags;
}

function computeInstanceMods(inst: SkillInstance): Modifier[] {
  const out: Modifier[] = instanceInnateMods(inst);
  // Lane-routed: only host-serving gems shape this cast's numbers...
  // THE FORWARD PRICE (2026-07-22): a construct-forwarded copy folds its
  // numeric values ×forwardScale (overrides and discrete mode-flag stats pass
  // whole — scaling an enum/bitmask flag like verdantGraft or escapementBridge
  // by 0.7 would corrupt its mode branch).
  const IDENTITY_FORWARD_STATS: ReadonlySet<string> = new Set([
    'verdantGraft', 'escapementBridge', 'dipolarOnHit', 'armatureOrigin', 'leydenBridge',
  ]);
  const serving = hostSockets(inst);
  for (const socket of serving) {
    const fs = socket.forwardScale ?? 1;
    for (const m of socket.def.mods) {
      out.push(fs === 1 || m.kind === 'override' || IDENTITY_FORWARD_STATS.has(m.stat) ? m : { ...m, value: m.value * fs });
    }
    // THE SUPPORT BASE's rolled mods (engine/supportbase.ts — the
    // Multistrike shape): the CUT's own numbers join the fold under the
    // same forward-price law as the def's. Blob-less copies fold the
    // canonical cut — a converted legacy gem stays byte-identical.
    if (socket.def.rollBase) {
      for (const m of veinMods(socket.def.rollBase, socket.rolled)) {
        out.push(fs === 1 || m.kind === 'override' ? m : { ...m, value: m.value * fs });
      }
    }
    const sl = socket.level - 1;
    if (sl > 0 && socket.def.perLevel) {
      for (const m of socket.def.perLevel) {
        out.push({ ...m, value: m.value * sl * (m.kind === 'override' ? 1 : fs) });
      }
    }
  }
  // Component-only supports bill their price once to the paid host. Their
  // damage, tempo and repeat modifiers remain on their own delivery lane.
  const castSweeps = attackSequenceSweepInstances(inst);
  if (castSweeps.length) for (const socket of socketsWithGrafts(inst)) {
    if (!socket || serving.includes(socket)
      || !castSweeps.some(component => supportFitsOwnInst(socket.def, component, socket.rolled))) continue;
    const fs = socket.forwardScale ?? 1, sl = socket.level - 1;
    const costMods = [...socket.def.mods,
      ...(socket.def.rollBase ? veinMods(socket.def.rollBase, socket.rolled) : []),
      ...(sl > 0 ? (socket.def.perLevel ?? []).map(m => ({ ...m, value: m.value * sl })) : [])];
    for (const m of costMods) if (HOST_COST_STATS.has(m.stat))
      out.push(fs === 1 || m.kind === 'override' ? m : { ...m, value: m.value * fs });
  }
  // SELF-STACKS (SkillDef.selfStack / a Building Rhythm graft): the pile
  // this instance built by being CAST — ×stacks, and skill-local by
  // construction: THIS blade quickens, nothing else does. Decay ticks in
  // Actor.updateTimers; the stamp rides executeSkill's real-use gate.
  const ss = instanceSelfStack(inst);
  const stacks = inst.state?.stackN ?? 0;
  if (ss && stacks > 0) {
    for (const m of ss.mods) out.push({ ...m, value: m.value * stacks });
  }
  // ...EXCEPT THE CREW TAX: a gem actively boarding the crew (riding, the
  // door open, not already serving the host) bills its COST-family mods
  // to the host cast — the summoner strains to field the stronger crew.
  // Dormant gems (gated mode, no resonance key) bill nothing: no effect,
  // no cost. Non-summon instances carry no crew gems, so no tax.
  if (inst.def.delivery.type === 'summon' || instanceSummon(inst)) {
    if (crewBoardingOpen(inst)) {
      const servingSet = new Set(serving);
      // The bill walks the FULL slot lane: a GRAFTED rider boards the crew
      // through the same forward lane a socketed one does, so it pays the
      // same freight. THE RULING — that includes PASSIVE-granted grafts
      // (devotions, The Rote Hand): the tax prices the rider's PRESENCE
      // aboard the crew (the summoner straining to field the stronger
      // working), not the socket spent acquiring it. Grafts carry no
      // provenance to split on (one derived lane, by construction), and an
      // exempt copy would strictly outclass the same gem socketed — the
      // worn-graft identity law forbids exactly that. The passive's value
      // is the FREE GEM, never a free crew.
      for (const socket of socketsWithGrafts(inst)) {
        if (!socket || servingSet.has(socket) || !supportRidesMinions(socket.def)) continue;
        for (const m of socket.def.mods) if (HOST_COST_STATS.has(m.stat)) out.push(m);
        const sl = socket.level - 1;
        if (sl > 0 && socket.def.perLevel) {
          for (const m of socket.def.perLevel) {
            if (HOST_COST_STATS.has(m.stat)) out.push({ ...m, value: m.value * sl });
          }
        }
      }
    }
  }
  return out;
}

/**
 * All skill-local modifiers a skill instance carries: its own level growth
 * (at the EFFECTIVE level), threshold unlocks it has reached, plus everything
 * from socketed supports. Fed into StatSheet.get as `extra`.
 */
export function instanceMods(inst: SkillInstance): Modifier[] {
  let m = getInstStructure(inst);
  const bonus = inst.bonusLevels ?? 0;
  const stackN = inst.state?.stackN ?? 0;
  const innate = inst.def.innateMods;
  const innateLen = innate?.length ?? 0;
  if (
    m.mods !== null &&
    m.modsLevel === inst.level &&
    m.modsBonusLevels === bonus &&
    m.modsStackN === stackN &&
    m.modsCrewBoarding === CREW_CFG.boarding &&
    m.defInnate === innate &&
    m.defInnateLen === innateLen &&
    modArrayMatches(m.extraModsSnap, inst.extraMods) &&
    modArrayMatches(m.comboTreeModsSnap, inst.comboTreeMods) &&
    strArrayMatches(m.nativeCrewFactionsSnap, inst.nativeCrewFactions)
  ) {
    return m.mods;
  }
  // Never clobber a shared prototype's cached `m.mods` when a clone overrode mod fields.
  if (inst.memoProto !== undefined && inst.memoProto !== inst && INST_MEMO.get(inst) !== m && m.mods !== null) {
    m = { ...m };
    INST_MEMO.set(inst, m);
  }
  const computed = indexExtraMods(computeInstanceMods(inst));
  m.mods = computed;
  m.modsLevel = inst.level;
  m.modsBonusLevels = bonus;
  m.modsStackN = stackN;
  m.modsCrewBoarding = CREW_CFG.boarding;
  m.defInnate = innate;
  m.defInnateLen = innateLen;
  m.extraModsSnap = inst.extraMods?.length ? inst.extraMods.slice() : undefined;
  m.comboTreeModsSnap = inst.comboTreeMods?.length ? inst.comboTreeMods.slice() : undefined;
  m.nativeCrewFactionsSnap = inst.nativeCrewFactions?.length ? inst.nativeCrewFactions.slice() : undefined;
  return computed;
}

/** Damage + status tags a skill's context query should include.
 *  Memoized against the immutable `baseTags` array reference from `InstMemo` /
 *  `DefTagMemo` and pre-encoded via `markImmutableTagSet` (all callers treat
 *  the returned Set as read-only). */
export function skillContextTags(def: SkillDef | SkillInstance, extra?: SkillTag[]): Set<SkillTag> {
  const baseTags = 'def' in def ? getInstStructure(def).contextTags : getDefContextTags(def);
  let entry = CONTEXT_TAG_CACHE.get(baseTags);
  if (entry === undefined) {
    entry = {};
    CONTEXT_TAG_CACHE.set(baseTags, entry);
  }
  if (extra === undefined || extra.length === 0) {
    let s = entry.base;
    if (s === undefined) {
      if (PERF_SLABS.active) PERF_SLABS.contextTagAllocs++;
      s = new Set<SkillTag>();
      for (let i = 0; i < baseTags.length; i++) s.add(baseTags[i]);
      entry.base = markImmutableTagSet(s);
    }
    return s;
  }
  if (extra.length === 1) {
    const t0 = extra[0];
    let single = entry.single;
    if (single === undefined) entry.single = single = new Map();
    let s = single.get(t0);
    if (s === undefined) {
      if (PERF_SLABS.active) PERF_SLABS.contextTagAllocs++;
      s = new Set<SkillTag>();
      for (let i = 0; i < baseTags.length; i++) s.add(baseTags[i]);
      s.add(t0);
      single.set(t0, markImmutableTagSet(s));
    }
    return s;
  }
  if (extra.length === 2) {
    const t0 = extra[0];
    const t1 = extra[1];
    let pair = entry.pair;
    if (pair === undefined) entry.pair = pair = new Map();
    let inner = pair.get(t0);
    if (inner === undefined) pair.set(t0, inner = new Map());
    let s = inner.get(t1);
    if (s === undefined) {
      if (PERF_SLABS.active) PERF_SLABS.contextTagAllocs++;
      s = new Set<SkillTag>();
      for (let i = 0; i < baseTags.length; i++) s.add(baseTags[i]);
      s.add(t0);
      s.add(t1);
      inner.set(t1, markImmutableTagSet(s));
    }
    return s;
  }
  if (MEMOIZED_TAG_ARRAYS.has(extra)) {
    let byArray = entry.byArray;
    if (byArray === undefined) entry.byArray = byArray = new WeakMap();
    let s = byArray.get(extra);
    if (s === undefined) {
      if (PERF_SLABS.active) PERF_SLABS.contextTagAllocs++;
      s = new Set<SkillTag>();
      for (let i = 0; i < baseTags.length; i++) s.add(baseTags[i]);
      for (let i = 0; i < extra.length; i++) s.add(extra[i]);
      byArray.set(extra, markImmutableTagSet(s));
    }
    return s;
  }
  const mask = encodeTagArrayMask(extra);
  let cached = lookupTaggedSetCache(entry.multi, mask.m1, mask.m2, mask.big);
  if (cached !== undefined) return cached;
  if (PERF_SLABS.active) PERF_SLABS.contextTagAllocs++;
  const s = new Set<SkillTag>();
  for (let i = 0; i < baseTags.length; i++) s.add(baseTags[i]);
  for (let i = 0; i < extra.length; i++) s.add(extra[i]);
  cached = markImmutableTagSet(s);
  entry.multi = storeTaggedSetCache(entry.multi, mask.m1, mask.m2, mask.big, cached);
  return cached;
}

/** Resolved commitment axis. Support conversions use the same admission as
 *  useSkill; identity does not change merely because cast speed is high. */
export function castScopeTag(skill: SkillDef | SkillInstance): SkillTag {
  const inst = 'def' in skill ? skill : undefined, def = inst ? inst.def : skill as SkillDef;
  if (inst && socketSpec(inst, 'guardCast')) return 'cast:instant';
  const mode = inst ? instanceCastMode(inst) : def.castMode ?? 'cast';
  const deliv = inst ? instanceDelivery(inst) : def.delivery;
  if (mode === 'channel' || (inst && (mode === 'cast' || mode === 'perfect' || mode === 'timed')
    && !def.concentration && !instancePool(inst) && !def.invokes
    && !(deliv.type === 'ground' && deliv.strobe) && !(deliv.type === 'summon' && deliv.replenish)
    && def.useTime >= .3 && socketSpec(inst, 'gather'))) return 'cast:channel';
  if (def.concentration || mode === 'guard' || mode === 'charge' || mode === 'overcharge'
    || (inst && ['cast', 'perfect', 'timed'].includes(mode) && instanceOvercharge(inst))) return 'cast:held';
  return def.useTime > 0 ? 'cast:timed' : 'cast:instant';
}

/**
 * THE COOLDOWN THIS CAST WILL ACTUALLY WAIT: the addedCooldown levy joins
 * the base, then tag-scoped cooldownRecovery is divided against the global
 * rate (updateTimers already ticks at the global rate — this keeps scoped
 * investment honest rather than counted twice).
 *
 * Lives here so the STAMPER and the TOOLTIP read one formula. A panel that
 * printed `def.cooldown` instead would be quietly wrong for every build
 * carrying recovery, which is exactly the drift the preview fabric exists
 * to close (engine/skillPreview.ts; probe balance/probe_skillpreview.ts).
 */
export const FERMENT_CFG = {
  /** Minimum pre-CDR cooldown (strictly > 8s) required for a slotted art to steep. */
  minBaseCooldown: 8,
  /** Maximum Brewed Readiness stacks an art can accrue while ready. */
  maxStacks: 5,
} as const;

export function skillCanFerment(
  caster: { sheet: { get(stat: string, tags?: Set<SkillTag>, extra?: Modifier[]): number } },
  inst: SkillInstance | null | undefined,
): boolean {
  if (!inst) return false;
  const ug = !inst.def.gauge ? socketSpec(inst, 'ultimateGauge') : undefined;
  if (ug && !ug.cooldownPer) return false;
  const tags = skillContextTags(inst);
  const extra = instanceMods(inst);
  const cdBase = (guardArtsOf(inst)?.absorb?.cooldown ?? inst.def.cooldown ?? 0)
    + caster.sheet.get('addedCooldown', tags, extra);
  return cdBase > FERMENT_CFG.minBaseCooldown;
}

export function skillCooldownSeconds(
  caster: { sheet: { get(stat: string, tags?: Set<SkillTag>, extra?: Modifier[]): number } },
  inst: SkillInstance, base = inst.def.cooldown,
): number {
  const ug = !inst.def.gauge ? socketSpec(inst, 'ultimateGauge') : undefined;
  if (ug && !ug.cooldownPer) return 0;
  const tags = skillContextTags(inst);
  const extra = instanceMods(inst);
  const cdBase = (guardArtsOf(inst)?.absorb?.cooldown ?? base) + caster.sheet.get('addedCooldown', tags, extra);
  if (cdBase <= 0) return 0;
  return cdBase / Math.max(0.1,
    caster.sheet.get('cooldownRecovery', tags, extra) / caster.sheet.get('cooldownRecovery'));
}

/** Native absorb discipline changes commitment without rewriting catalog data. */
export function instanceCastMode(inst: SkillInstance): CastMode {
  const d = instanceDelivery(inst);
  if (d.type === 'summon' && d.channelFormation) return 'channel';
  return guardArtsOf(inst)?.absorb ? 'cast' : inst.def.castMode ?? 'cast';
}


export const STORM_TREE_KEYS = ['count', 'interval', 'areaRadius', 'hitRadius', 'atEnemies', 'cycleEnemies', 'scatter', 'sky', 'telegraph'] as const;


export const CAROM_TREE_KEYS = ['speed', 'duration', 'rehit', 'contactScale', 'status', 'bounceSpeedPct', 'bounceDamagePct', 'maxBounceStacks', 'blastRadius', 'magnetArcRad'] as const;


export const DASH_TREE_KEYS = ['distance', 'speed', 'width', 'corridorScale', 'decoyDuration', 'phase', 'trailZone', 'onContact'] as const;


export const BLINK_TREE_KEYS = ['range', 'delay', 'behindTarget'] as const;


export const CONE_TREE_KEYS = ['range', 'arcDeg', 'beamFx'] as const;
