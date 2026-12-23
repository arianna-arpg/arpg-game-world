import { paidRecovery } from './mendCue';
import type { ActorAnatomyState } from './combatAnatomy';
import { leydenSpender } from './leyden';
import type { FrameState, FrameView, FrameBodyView } from './frameSpec';
import { debitLife, type WoundHistory } from './deathRecap';
import type { CohortState, CohortMark } from './cohortSpec';
import type { SummonArtContract, SummonArtState, SummonArtView } from './summonArtsSpec';
import { summonReservationUnit } from './companionGrants';
import { tickAbsorbLayers, type AbsorbLayer } from './absorb';
import { buffProcCue, noteProcCue, noteProcPop, tickProcCues } from './procCues';
import { noteRestoreGain, tickRestoreGains } from './feedingCues';
import { golemExclusivityActive, summonContractSlots } from './summonContracts';
import type { AssaultPreparation } from './assault';
import type { MovementTetherSpec, MovementTetherState } from './movementTether';
import type { EncounterGroupState } from './encounterGroups';
import type { EncounterOrder } from './encounterCombat';
// ---------------------------------------------------------------------------
// Actor — the ONE entity model shared by the player, monsters, and minions.
// All of them carry a StatSheet, a skill bar, cooldowns, buffs and statuses,
// and act through the same skill pipeline. The only differences are who
// controls them (input vs AI) and which team they fight for.
// ---------------------------------------------------------------------------

import { chance, vec, type Vec2 } from '../core/math';
import {
  FULL_ES_FRAC, FULL_LIFE_FRAC, FULL_MANA_FRAC,
  LOW_ES_FRAC, LOW_MANA_FRAC, StatSheet, attributeModifiers, CONDITION_IDS, COND_BIT,
  type Attributes, type ConditionId, type DamageType, type Modifier, type SkillTag,
} from './stats';
import { RECENT_CFG, RECENT_CONDITIONS, RECENT_KINDS, RECENT_NEVER, recentIndex, recentWindow, type RecentKind } from './recency'; // THE RECENCY LEDGER
import { DEFENSE_CFG } from './defense';
import { SIM_TAP } from './tap';
import {
  grantedTags, hostSockets, instanceMods, skillContextTags, instanceGates, instanceChargeCost, instanceSideFeast, instanceChargeGain, instanceCastMode,
  instanceUseCharges, socketSpec, instanceSelfStack, instanceConduits, supportGlobalMods, wornSkillGlobalMods, instMayHaveEquipGlobals, instanceCostScaling, instancePool, instanceGauge,
  CONDUIT_CFG, REFLEX_CFG, FERMENT_CFG, skillCanFerment, skillCooldownSeconds,
  type SkillInstance, type BuffEffect, type CastMode, type ConstructKind, type AuraSpec,
  type EchoRiderSpec, type LedgerSpec, type ChannelSpec, type BrimSpec, type ConduitSpec,
  type ConduitPool, type GateSpec,
} from './skills';
import { evalCurve, type CurveKind } from './curves';
import { CHARGE_DEFS } from './charges';
import { gaugeEffOf, gaugeNote, gaugeReady, gaugeTick, type GaugeEff, type GaugeSpec } from './gauge'; // THE GAUGE FABRIC
import type { ActiveGlassCage } from './bespokeUltimates';
import type { TuneSpec } from './tuning';
import { replenishingDelivery } from './replenishment';
import { instanceDelivery, type SummonShellSpec } from './skills'; // summon-tree reservation preview
import type { SquishSpec } from './squish';
import type { ClingSpec, ClingRide } from './cling';
import type { CreepSource } from './creep';
import type { GripHold, GrabReadout } from './grab';
import type { PossessRide, VacantMark } from './possess';
import type { PlySpec } from './plies';
import { reserveCostOf, type ReserveSpec, type ReserveState } from './reserves';
import type { RootedSpec } from './rooted';
import type { MonsterRarity } from './rarity';
import type { ItemInstance } from './items';
import type { DeathBurstDef, WormLookSpec, WormWoundSpec } from '../data/monsters';
import type { PartSpec } from '../render/vis/parts';
import type { LightSpec } from '../render/vis/painters'; // the carried lamp's spec (Actor.carriedLamp)
import type { PoseEdge } from './tellMotion';
import type { TellDress, TellSpec } from './tells';
import type { PackAggregate } from './pack';
import { STATUS_RELAY_IDS } from './reception';
import type { TrailPoint, WatchFanMode, WatchSpec } from './watch';
import type { CosmeticLoadout } from './cosmetics';

const INSTANT_GAUGE_IDS = [
  'level', 'wounds', 'inertia', 'harmony',
  'molt', 'prism', 'aegisCharges', 'overload', 'trance',
  'offering', 'staticCharge', 'recentMinionDeaths',
  'cadence', 'silverAmmo', 'harvest',
  'trophy', 'neuralSurge',
  'fueled', 'blockCharges', 'critCharge',
  'chord', 'tidalSwings',
] as const;
const INSTANT_GAUGE_VALS = new Int32Array(INSTANT_GAUGE_IDS.length);

const GAUGE_SLOTS: Record<string, number | undefined> = Object.create(null);
let nextGaugeSlot = 1;
function gaugeSlotOf(key: string): number {
  let slot = GAUGE_SLOTS[key];
  if (slot === undefined) {
    slot = nextGaugeSlot++;
    GAUGE_SLOTS[key] = slot;
  }
  return slot;
}

function sameTags(a?: readonly SkillTag[], b?: readonly SkillTag[]): boolean {
  if (a === b) return true;
  const al = a?.length ?? 0, bl = b?.length ?? 0;
  if (al !== bl) return false;
  for (let i = 0; i < al; i++) {
    if (a![i] !== b![i]) return false;
  }
  return true;
}

function sameScaledMods(prev: readonly Modifier[], raw: readonly Modifier[], stacks: number): boolean {
  if (prev.length !== raw.length) return false;
  for (let i = 0; i < raw.length; i++) {
    const a = prev[i], b = raw[i];
    if (
      a.stat !== b.stat ||
      a.kind !== b.kind ||
      a.value !== b.value * stacks ||
      a.when !== b.when ||
      a.unless !== b.unless ||
      a.gauge !== b.gauge ||
      a.gaugeAt !== b.gaugeAt ||
      a.fromStat !== b.fromStat ||
      a.linkTarget !== b.linkTarget ||
      a.minFrom !== b.minFrom ||
      a.fromOffset !== b.fromOffset ||
      !sameTags(a.tags, b.tags)
    ) {
      return false;
    }
  }
  return true;
}

function hasActiveInstantGauge(id: string): boolean {
  for (let i = 0; i < INSTANT_GAUGE_IDS.length; i++) {
    if (INSTANT_GAUGE_VALS[i] > 0 && INSTANT_GAUGE_IDS[i] === id) return true;
  }
  return false;
}

/** One entry of Actor.gainEvents — a gain that landed this frame. The proc
 *  triggers read kind/id/depth; the SYMPATHY FABRIC reads the payload tail
 *  to replay the gain on kin (docs/engine/sympathy.md). */
export interface GainEvent {
  kind: 'charge' | 'buff' | 'orb' | 'restore' | 'heal';
  /** charge id / buff id / orb kind / restored resource / 'life' for heals. */
  id: string;
  depth: number;
  /** Amount payload: charges actually banked, restore-stream total, heal
   *  landed, orb amount poured. */
  n?: number;
  /** 'buff': the applied effect, so an echo can wear the same one. */
  buff?: BuffEffect;
  /** 'restore': the pour window in seconds (echoes pour over the same). */
  dur?: number;
  /** Tags of the source skill, when one drove the gain (flask filters). */
  tags?: SkillTag[];
}

/** A cast in progress (also drives the cast bar above the actor's head). */
export interface CastingState {
  lanceHits?: Set<number>;
  counterTarget?: Actor;
  /** Slot whose physical press opened this cast. */
  inputSlot?: number;
  leydenSequence?: import('./leyden').LeydenSequence;
  /** Host-resolved damage tags on render-only co-op shells. */
  damageTags?: import('./stats').DamageType[];
  /** Replica casts have resolved presentation data and no executable skill instance. */
  renderOnly?: true;
  resolvedPoiseCap?: number;
  castingCompletion?: number;
  castingCue?: import('./castingCues').CastingCue;
  /** Resolved host-only presentation read on a co-op render shell. */
  parryCue?: number;
  /** Host-resolved radians on render-only shells; live guards derive their arc. */
  resolvedGuardArc?: number;
  /** Host-resolved local weapon footprint; null means deliberately absent. */
  resolvedMeleeReach?: import('./meleeReach').MeleeReachCue | null;
  /** THE FORESIGHT ON THE WIRE: a render shell's stub carries the host's own wind-up
   *  geometry (engine/foresight.ts; null = the host draws none) and never resolves one.
   *  Absent on every cast the World runs. */
  foresight?: import('./foresight').ForesightGeo | null;
  inst: SkillInstance;
  mode: CastMode;
  aim: Vec2;               // updated each frame when the mode tracks aim
  elapsed: number;
  total: number;           // bar length (cast modes) / pulse interval (channel)
  held: boolean;           // channel / charge: button still down
  /** Damage multiplier banked at press (consumed charges etc.). */
  baseMult: number;
  targetInfo?: unknown;    // ResolvedTarget, revalidated at execution
  // channel state
  channelTime?: number;
  pulseTimer?: number;
  /** trackAim:false / anchored channels: the aim STAMPED at press — pulses
   *  fire at this point, not the live cursor (a black hole doesn't move). */
  lockedAim?: Vec2;
  /** Initial cast distance for locked-aim Orbital Sweep channels so moving
   *  while channeling sweeps a constant-radius orbit around the caster. */
  orbitReach?: number;
  /** Landed hits banked during THIS unbroken channel (channelHitSpool). */
  hitSpool?: number;
  // overcharge state: banked stages + seconds since the last bar completed
  // (the spark-release window clock)
  stage?: number;
  sinceStage?: number;
  /** Effective spark window (sparkWindow stat, stamped at press) — the
   *  release check and the renderer's golden border both read it. */
  sparkWindow?: number;
  // channel-support timers (eruption / tempest while channeling or guarding)
  burstTimer?: number;
  stormTimer?: number;
  // guard state: the shield's remaining and starting health
  shield?: number;
  maxShield?: number;
  /** GuardSpec.pulse clock — seconds until the held stance next tolls its
   *  component skill (Defiant Bulwark's rolling challenge). */
  guardPulseT?: number;
  /** THE BASH TIC: live arming line as a bar fraction — where the guard
   *  bar's release-blow indicator sits. Written ONLY by refreshGuardBash
   *  (every held tick, so stat changes move it live), read by the release
   *  check, the renderer's tic and the co-op wire. Undefined = no bash
   *  rides this stance (innate or grafted) and the tic hides. */
  bashAt?: number;
  /** Inverted contract (bashInvert stat): armed at-or-BELOW bashAt, and
   *  the payload is the shield health LOST. Same single writer. */
  bashLow?: boolean;
  /** THE ARM CLOCK: held seconds at which the bash may convert (0 =
   *  instant). Same single writer as bashAt (refreshGuardBash); read
   *  through guardBashReady by the release, the HUD's arm meter, the AI's
   *  hold and the co-op wire. Undefined = no bash rides this stance. */
  bashArmAt?: number;
  // charge state — uses elapsed/total as the charge fraction
  // perfect / timed / multitude state
  empowered?: number;
  indicatorAt?: number;
  /** Independently active timing mechanics, resolved and attributed at cast start. */
  strikeTimings?: import('./skills').ResolvedStrikeTiming[];
  pressUsed?: boolean;
  presses?: number;
  /** AI: how long a monster holds a channel/charge before letting go. */
  aiHold?: number;
  /** Rolled autonomous recovery, paid only when this cast completes. */
  aiRecovery?: number;
  /** Authored AI bash warning; copied from the resolved behavior at press. */
  aiGuardWindup?: number;
  /** Absolute release deadline and committed facing; absent before warning. */
  aiGuardReleaseAt?: number;
  /** Host-resolved warning geometry on a co-op render shell. */
  guardReleaseCue?: import('./warningCues').GuardReleaseCue;
  aiGuardFacing?: number;
  /** AI policy (BehaviorSpec.guardRelease.waitToArm === false): release on
   *  the rolled hold even while the arm clock is still running — a
   *  bashless early drop. Absent = the shield hand waits for its answer
   *  (World.aiHoldOf extends the hold to CastingState.bashArmAt). */
  aiGuardEarly?: true;
  /** AI: seconds this channel's firing line has been WALLED (occlusion) —
   *  past LOS_CFG.channelGrace the grip releases and the caster repositions
   *  instead of gnawing stone. */
  losLost?: number;
  /** AI FINESSE (perfect/timed bars): the bar fraction where the monster
   *  "clicks" (castPress), pre-rolled once per cast from its brain's
   *  skillUse.finesse — inside the window on a made roll, a fumble outside
   *  on a miss. -1 = this monster never presses. */
  aiClickAt?: number;
  /** Spirit-Totem placement bar: resolution PLANTS the totem instead of
   *  casting the skill (the doubled inherited cast — totemPlaceTime). */
  plantTotem?: boolean;
  /** What the press ACTUALLY PAID — the resource-as-damage honesty datum.
   *  Absent = unpaid execution (echo riders, totems, constructs): no bonus. */
  paidCost?: { mana: number; life: number };
  /** Combo charges the press CONSUMED (chargeCost) — perCharge effects
   *  (flask pours, Soul Glut's fragments) scale with it at resolution. */
  chargesSpent?: number;
  /** THE VENT PRESS (useCharges.ventAll — THE SCALD KIT K2): the rounds the
   *  press SPENT from its bank, carried to the bar's completion so the cast
   *  grows by them (executeSkill opts.ventRounds). */
  ventRounds?: number;
  /** stepsFromBank count captured at press for non-instant casts/holds. */
  bankSteps?: number;
  /** True when this cast bar was started by a trigger permit (Sequenced Invocation). */
  triggered?: boolean;
  /** INVOCATION weave clock: held channels bank one rune per second. */
  runeTick?: number;
  /** CAST-WHILE-HOLDING metronome: counts down to the next channelBeat /
   *  guardBeat trigger event while the stance is held (TRIGGER_CFG
   *  .channelInterval / .guardInterval — one field serves both: a single
   *  casting state never runs two stances). */
  trigBeat?: number;
  /** RITUAL GROUND: this cast bar PLANTS a channeler construct at the aim
   *  instead of resolving the skill (the channel-to-cast conversion). */
  plantChannel?: boolean;
  // concentration state (the precision cast — ConcentrationSpec)
  /** The QUARRY the bar is focused on: the actor resolved at press. */
  quarryId?: number;
  /** True on frames where focus is broken (cursor off the quarry) — the
   *  renderer's "refocus!" cue; 'drain' policy bleeds while it holds. */
  focusBroken?: boolean;
  /** THE AMALGAM: minions consumed so far by this held channel. */
  amalgamFed?: number;
  /** CAPPED CHANNEL / BRIM: the hold reached TRUE COMPLETION this cast —
   *  maxHold's ceiling or a filled brim (release.requireFull reads it). */
  hitCap?: boolean;
  /** The 'channelFinish' trigger already rolled this cast (once per
   *  unbroken channel, however the completion arrived). */
  finishRolled?: boolean;
  /** GATHERED CASTING (SupportDef.gather): the SYNTHESIZED channel spec a
   *  converted bar-cast runs on — brim, release and beats alike. When set
   *  it is THE spec (updateCasting and the renderer read it over
   *  def.channel, which a converted cast doesn't have). */
  gather?: ChannelSpec;
}

/** One OVERDRIVE lane's ledger: the toggle instance that opened it, the
 *  outstanding debt (mirrored into reservedMana/reservedLife), and the
 *  idle countdown to the repayment window (refreshed by every overdraft). */
export interface OverdriveState {
  inst: SkillInstance;
  debt: number;
  idle: number;
}

/** The BREATHING shell's live arc factor (shellGuard.breathe): coverage
 *  swells and wanes on its period — minFrac at the trough (the opening
 *  you TIME your blows into), full at the crest. Directional shells only
 *  ('all' shells ignore it — no arc to breathe). ONE helper shared by the
 *  block test and the renderer's glyph, so what you read is what blocks. */
export function shellArcFactor(
  sg: { breathe?: { period: number; minFrac?: number; curve?: CurveKind } },
  time: number,
): number {
  const b = sg.breathe;
  if (!b) return 1;
  const period = Math.max(0.5, b.period);
  const t = (time % period) / period;
  const min = b.minFrac ?? 0.35;
  return min + (1 - min) * evalCurve(b.curve ?? 'breath', t);
}

/** Stance windows for the `stationary`/`moving` conditions: planted after
 *  standing this long, "on the move" within a step's breath. The renderer
 *  reads PLANT_TIME to fade the stance ring in as the feet set.
 *  THE COMMITMENT (2026-07-21): the plant is a FULL SECOND, and the plant
 *  clock (Actor.plantFor) PAUSES while a cast bar runs uncommitted — the
 *  stance must be SET before the press, so a half-second cast can never
 *  ride its own bar into the bonus. Once planted, casting sustains the
 *  stance (rooted casting is the fantasy); moving still breaks it. */
export const STANCE_PLANT_TIME = 1.0;
/** THE PATIENT BANK's grace (useCharges.still — THE SCALD KIT K2): seconds a
 *  body must have stood (no step, no dash, no flight) before a still-tempered
 *  bank's clock resumes; below it the bank reads MOVING and bleeds. DIAL. */
export const BANK_STILL_GRACE = 0.15;
export const STANCE_MOVE_WINDOW = 0.15;

/** THE RECENCY ROWS, pre-resolved for the per-frame fold: each recency
 *  condition's bit, its counter index and its window (engine/recency.ts). */
const RECENT_ROWS = RECENT_CONDITIONS.map(rc => ({
  bit: COND_BIT[rc.id], idx: recentIndex(rc.kind), window: recentWindow(rc.kind), within: rc.within,
}));
/** Seconds a staggered wound takes to finish landing (staggerFrac /
 *  Mortis Seal) — the drain re-levels to clear on this schedule. */
export const STAGGER_WINDOW = 3;
import { STATUS_DEFS, WET_STAND_STATUSES, bankFracOf, type ActiveStatus } from './status';

/** Behavior of a deployed construct (totem / sentry / trap / mine / pylon). */
export interface ConstructState {
  kind: ConstructKind;
  /** The skill this construct casts (carries the deployer's gems & level). */
  castInst?: SkillInstance;
  range: number;
  /** Configurable contact policy and real clocks, also sent to visual peers. */
  deviceTrigger?: import('./groundDevices').DeviceTriggerSpec;
  armingDuration?: number;
  detonationLeft?: number;
  /** Trap/mine arming countdown; pylon cast-interval timer. */
  timer: number;
  /** Eruptors: seconds between spews (charge-scaled at spawn). */
  castInterval?: number;
  /** Per-construct Unleash rest-clock anchor so constructs never mutate host.state. */
  lastUseAt?: number;
  /** HOLD-ONCE channeler (Ritual Ground): the vessel holds ONE complete
   *  channel and is spent when it ends — never a re-cast, never a
   *  cooldown-laundering loop (the Amalgam re-consume exploit). */
  holdOnce?: boolean;
  /** holdOnce bookkeeping: the single cast has been started. */
  started?: boolean;
  /** Single-use trap/mine detonated cleanly: scheduled repeats/salvos finish at its last spot. */
  spentDevice?: boolean;
  /** FOLLOWER construct (Holy Relic): glides at the owner's shoulder. */
  follows?: boolean;
  /** THE BELL: casts its skill at itself when struck; next ring's clock. */
  castOnStruck?: boolean;
  bellReadyAt?: number;
  /** Dome: projectile-interception radius and what happens on contact. */
  domeRadius?: number;
  domeMode?: 'dissolve' | 'deflect' | 'slow';
  /** Mirror Coating per-dome reflection cooldown timestamp. */
  deflectReadyAt?: number;
  /** Dome 'slow': the stall factor worn by enemy projectiles inside. */
  domeSlow?: number;
  /** kind 'pod' (Broodpod / Nitrocask): the payload hatched when the
   *  incubation (= the construct's lifespan) matures — and, with onBreak
   *  'hatch', when the pod is broken early. */
  hatch?: { skillId: string; onBreak?: 'fizzle' | 'hatch'; onScorch?: number };
  // kind 'echo' — the ghost's act model and bookkeeping:
  /** Behavior flags (hover turret / strike ghost / mimic clone). */
  echo?: EchoRiderSpec;
  /** Rider-family key (caps, refresh, and eviction are per-spec). */
  echoKey?: string;
  /** The echo's damage factor × the owner's mirageDamage, stamped at
   *  spawn/refresh (mimic clones apply it per replayed use). */
  echoPower?: number;
  /** strike: swings left before fading. */
  echoCasts?: number;
  /** strike: the locked prey's actor id. */
  echoPrey?: number;
  /** hover: shoulder-slot index so twin archers fan instead of stack. */
  echoSlot?: number;
  /** mimic: world-time when this clone may replay the next use. */
  echoReadyAt?: number;
  // kind 'tree' (Tree of Life) — the banked-violence heal reservoir:
  /** The burst spec (stamped from the delivery at deploy). */
  healBurst?: { ratio: number; cap: number; radius: number };
  /** Damage banked so far (drives the visible swelling). */
  stored?: number;
  /** The sapling's radius at deploy (growth scales from it). */
  baseRadius?: number;
  // kind 'embed' — the lodged object (see EmbedSpec):
  /** Behaviors stamped at deploy (effective icd resolved from the stat). */
  embed?: import('./skills').EmbedSpec;
  /** World time the run-over trigger re-arms (icd embeds). */
  embedReadyAt?: number;
  /** Next sibling-beam / self-emission times (world clocks). */
  beamAt?: number;
  emitAt?: number;
  // CONSTRUCT FX (innate or support-grafted): the standing pulse's clock.
  fx?: import('./skills').ConstructFxSpec;
  fxAt?: number;
  /** BREAKABLE BY DESIGN (ConstructDelivery.breakable / the Load-Bearing
   *  Flaw graft, stamped at spawn): the OWNER's hits demolish this object
   *  at ownerMult × damage (affinity tags harder still). */
  breakable?: { ownerMult: number; affinityTags?: SkillTag[]; affinityMult?: number };
  /** MASSED (the Unmoored graft, stamped at spawn): this body is a mass-
   *  fabric citizen — pushActor's construct anchor stands down for it. */
  massed?: boolean;
  /** DEATH BURST (ConstructDelivery.deathBurst): the object detonates
   *  however it ends — fired once through the kill artery. */
  deathBurst?: { radius: number; damageScale?: number; fraction?: number; damageType?: DamageType; impactFx?: string };
  burstFired?: boolean;
  // STRINGS OF THE BONE ARMATURE (engine/armatures.ts):
  armatureGlide?: {
    fromX: number; fromY: number;
    toX: number; toY: number;
    elapsed: number; duration: number;
    sweptIds: Set<number>;
    arrivalBurst: boolean;
    dmgMult: number;
    flatBonus?: Partial<Record<DamageType, number>>;
  };
  armatureRelayReadyAt?: number;
  armatureCatenaryAt?: number;
  armaturePulseAt?: number;
  armatureOverchargeUntil?: number;
  constructUseMult?: number;

  constructFlatBonus?: Partial<Record<DamageType, number>>;

  // SCALES OF THE SYZYGY (engine/syzygy.ts):
  armillaryPole?: import('./syzygy').SyzygyPole;
  armillaryPulseAt?: number;
  // GLASSHOUSES OF THE CULTIVAR (engine/cultivars.ts):
  cultivarGrowth?: number;
  cultivarStage?: import('./cultivars').CultivarStage;
  cultivarStrain?: import('./cultivars').CultivarStrain;
  cultivarElementOverride?: DamageType;
  cultivarNative?: { strain: import('./cultivars').CultivarStrain; color: string; element?: DamageType };
  cultivarPulseAt?: number;
  cultivarNourishReadyAt?: number;
  cultivarStageSeconds?: number;
  cultivarWalkers?: Set<number>;
  cultivarStepReadyAt?: number;
  cultivarHarvestAt?: number;
  cultivarRipenRate?: number;
  cultivarContactAt?: Map<number, number>;
  // VESSELS OF THE LEYDEN-AEGIS (engine/leyden.ts):
  leydenCatchRadius?: number;
  leydenPulseAt?: number;
  leydenCaughtCount?: number;
}

/** A running aura on its bearer. */
export interface ActiveAura {
  inst: SkillInstance;
  /** A replica uses the host bearer's identity for its field artwork. */
  layoutSeed?: number;
  spec: AuraSpec;
  radius: number;          // resolved with area modifiers at activation
  /** Area shape (the aoeShape stat at activation) — sigils shape auras too. */
  shape: number;
  /** Ally modifiers resolved at activation (spec mods + support-injected
   *  extras like Capacitor's recharge bonus). Falls back to spec.allyMods. */
  allyMods?: Modifier[];
  /** Seconds left (duration mode); Infinity while toggled on. */
  remaining: number;
  reserved: number;        // mana locked while active
  /** The reservation sits on the LIFE pool (the blood-pact graft). */
  lifeLane?: boolean;
  pulseTimer: number;
  /** Actors currently carrying this aura's modifier source. */
  affected: Set<number>;
  /** World time the toggle came ON — Seals & Forms read the held span
   *  (upkeep ramps, deactivation payloads, the maxDuration fuse). */
  since?: number;
  /** Last seal-DR value synced into the sheet (skip no-op setSource). */
  sealVal?: number;
  /** Fractional charge-upkeep owed (AuraDelivery.upkeep.charges) — paid
   *  in whole charges when it crosses 1. */
  chargeAcc?: number;
  /** THE LEDGER's running balance (AuraDelivery.ledger — Arrears' deferred
   *  wound, Reclamation's suppressed regen). Settles on the lapse. */
  ledger?: { balance: number };
}

export type Team = 'player' | 'enemy';

/** Role axis, ORTHOGONAL to `team` (friend/foe). Distinguishes the controllable
 *  hero seats from owned allies and ordinary monsters, so the party UI, death
 *  rules, and future mercenaries can reason about WHAT an actor is without
 *  conflating it with WHICH SIDE it fights for. `undefined` ⇒ treat as 'monster'.
 *  The authoritative MINION test stays `isMinion()`/`owner`; `kind` is for
 *  UI / attribution / roster lifecycle only. */
export type UnitKind = 'player' | 'minion' | 'mercenary' | 'monster' | 'companion';

/** Body silhouettes — the shape IS the enemy-type language. */
export type ActorShape =
  | 'circle' | 'diamond' | 'triangle' | 'square'
  | 'pentagon' | 'hexagon' | 'octagon' | 'star' | 'cross'
  | 'trapezoid' | 'rhombus' | 'oval' | 'kite' | 'rectangle'
  | 'ribcage';

/** Silhouette accents layered ON TOP of the body shape — goblin ears,
 *  orc horns, briar spikes, demon wings. Readable at a glance, like the shapes. */
export type ActorAdorn = 'ears' | 'horns' | 'spikes' | 'wings' | 'tentacles';

/** One hitbox of a COMPOSITE MONSTER (MonsterDef.parts): its own monster def
 *  (body, life, skills, look) anchored in the root's facing frame. Breaking
 *  it wounds/weakens the root — plural hitboxes, one creature. Offsets are
 *  in ROOT RADII (+x = ahead of the root), so one part list scales with any
 *  body size. */
export interface MonsterPartDef {
  /** Shared fracture/stump material; false opts out of anatomy cues. */
  breakCue?: import('../data/anatomyCues').AnatomyCueSpec | false;
  /** The part's own monster def id — parts are full actors (skills, brains,
   *  statuses all work), so a claw can swing and a head can spit. */
  monster: string;
  /** Anchor offset in root radii, in the root's facing frame. */
  dx: number;
  dy: number;
  /** Facing offset for INERT parts (a tail points backward); parts with
   *  skills aim freely once aggroed. */
  rot?: number;
  /** Part life pool = frac × the ROOT's max life (omit: the part def's own). */
  lifeFrac?: number;
  /** Fraction of the root's max life dealt to it when this part breaks. */
  breakDamage?: number;
  /** Mods layered onto the root while this part is broken (armor torn…). */
  breakMods?: Modifier[];
  /** Root skill ids removed once this part is broken (disarm the sweep). */
  breakDisables?: string[];
}

/** THE AMBUSH FABRIC (MonsterDef.ambush / spawner-row instance arming): a
 *  body born as waiting scenery, sprung when an enemy strays inside its
 *  wake radius — or the moment it is wounded. Default face: hidden +
 *  untargetable (the reed lurker). `visible: true` waits in the OPEN — a
 *  readable, targetable threat that simply hasn't moved yet (the penned
 *  herd seething behind its fence). `pack` chains the spring: one waking
 *  body wakes every armed kin within that radius, so a pen empties as ONE
 *  event, not a trickle. */
export interface AmbushSpec {
  radius: number;
  /** THE EMERGENCE GRAMMAR (engine/emerge.ts): HOW this ambusher arrives when
   *  sprung — a motion / ground override over the def's own row and the
   *  seat's derived ground (the sand rises, the light condenses, the patch
   *  stirs). The spring's old caption (announce) retired with it: the
   *  arrival is the sentence. */
  emerge?: EmergeSpec;
  /** Wait in the open (no invisibility, still targetable; wounds spring). */
  visible?: boolean;
  /** Chain-spring every armed body within this radius (the herd law). */
  pack?: number;
}

// The AI vocabulary (BrainDef, archetypes, phases, rules, scripts, actions)
// lives in brain.ts — re-exported here so the bestiary and the world keep
// their historical import path.
export type { BrainDef, BrainType, BrainPhase, BrainImpulse, PostSpec, FlockSpec } from './brain';
import type { BrainDef, BrainType, BrainImpulse, BrainTuning, CommandState, FlockSpec, PostSpec } from './brain';
import type { EmergeSpec } from './emerge'; // THE EMERGENCE GRAMMAR — AmbushSpec.emerge

/** A worm/snake body: trailing segments that follow the head. The base
 *  fields are the legacy render-only trail; the SEGMENT-FABRIC fields
 *  (engine/segments.ts — docs/engine/segments.md) make the chain REAL:
 *  hittable bodies, wound states, per-segment feedback and kit-part looks,
 *  all opt-in per monster def. Absent, everything below stays undefined
 *  and the worm is byte-identical to what it always was. */
export interface WormBody {
  /** Number of trailing segments. */
  length: number;
  /** Distance kept between segments (default radius × 1.1). */
  spacing: number;
  /** Radius multiplier from one segment to the next (default 0.88). */
  taper: number;
  segments: Vec2[];
  /** Segments are REAL hittable bodies — every hit funnel tests the drawn
   *  circles (segments.ts segR — the one radius law both sides consume). */
  hittable?: boolean;
  /** Per-segment kit-part looks (WormLookSpec: body plates, every-nth
   *  accents, the tail cap) — the chain reads as ONE animal. */
  looks?: WormLookSpec;
  /** Per-segment wound states (WormWoundSpec): pool frac × root max life,
   *  mods laid on the root per torn segment, optional tear burst. */
  wounds?: WormWoundSpec;
  /** Runtime: per-segment hit-feedback flash countdowns — stamped by the
   *  damage funnel (applyHit) exactly like Actor.hitFlash, never on a miss. */
  flash?: number[];
  /** Runtime: per-segment wound pools (lazily seeded on first blood). */
  woundHp?: number[];
  /** Runtime: torn segments — permanent for this life; a torn segment
   *  draws smaller and TESTS smaller (drawn = tested, wounded or whole). */
  wounded?: boolean[];
}

/** Airborne leap in flight (leap delivery); resolved by the world. */
export interface LeapState {
  from: Vec2;
  dest: Vec2;
  total: number;
  timer: number;
  radius: number;
  inst: SkillInstance;
  dmgMult: number;
  flatBonus?: Partial<Record<DamageType, number>>;
  vault?: boolean;
  wasUntargetable: boolean;
  /** CAST HONESTY (LeapDelivery.telegraph): the landing ring is painted at
   *  `dest` for the whole flight — drawn where it WILL land, read by the
   *  player's eyes and by dodge-minds through imminentThreatTo alike. */
  telegraph?: { color: string };
  /** THE VENT-RIDE (LeapDelivery.vent): the column this flight rode — the
   *  renderer draws the steam jet under the rising body for the flight's
   *  first stretch (render/vis/ventRideLayer.ts); ships on the leap wire. */
  vent?: { columnR: number };
}

export interface ActiveBuff {
  /** Applied lifetime of the longest remaining stack, for its HUD clock. */
  duration?: number;
  def: BuffEffect;
  remaining: number;
  stacks: number;
  /** INDEPENDENT stack clocks (BuffEffect.stackTimers 'independent'):
   *  one expiry per stack; stacks = expiries.length. `remaining` mirrors
   *  the LONGEST-lived stack for display. */
  expiries?: number[];
  /** Last modifier list synced into the sheet for skip-unchanged checks. */
  syncedMods?: readonly Modifier[];
}

let nextActorId = 1;

/** SIM-ONLY (the harness determinism law, 2026-07-21): reset the actor id
 *  counter so an episode's bodies get the SAME ids at the same seed
 *  regardless of what ran earlier in the process. Actor ids feed per-body
 *  variety salts (attack-cadence jitter, weave phases — ai.ts), so without
 *  this a session's Nth episode diverges from its 1st at the same seed and
 *  marginal A/B verdicts flip with probe ORDER. The live game NEVER calls
 *  this — a running world's ids stay unique for its whole life (saves,
 *  co-op refs, bonds); only the episode runner and the sim world factory
 *  (makeSimWorld — so a probe file's Nth rig world is hermetic to its
 *  first), each building one fresh throwaway World, may re-zero. */
export function resetActorIdCounter(to = 1): void {
  nextActorId = to;
}

export class Actor {
  id = nextActorId++;
  name: string;
  team: Team;
  pos: Vec2;
  /** Seamless surface provenance: home region ID for kill/cull/faction credit and memory demotion. */
  homeRegionId?: string;
  /** True for patrols, faction warbands, and world-event actors that roam across borders even while idle. */
  roamsCrossRegion?: boolean;
  /** True for monsters spawned by Field Curios so they do not inflate region clear/cull objectives. */
  fromFieldCurio?: boolean;
  /** Owner actor ID for passive Elite Affix props (Seal Crystals, Chrono Hourglass, etc.). */
  elitePropOwnerId?: number;
  /** Owning Magic Pack ID for passive Magic Pack props (Triad Prism, Cinder-Sphere, etc.). */
  magicPropPackId?: number;
  /** Ephemeral runtime hibernation flag for off-screen idle enemies in distant seamless regions. */
  seamlessSleep = false;
  facing = 0;
  radius = 14;
  color = '#cccccc';
  shape: ActorShape = 'circle';
  /** Silhouette accent (goblin ears, orc horns, briar spikes). */
  adorn?: ActorAdorn;
  /** Surface material (render/vis/materials.ts registry key) — shapes the
   *  shading ramp/texture the renderer bakes. Omitted = the flesh default. */
  material?: string;
  /** Part-grammar portrait (data/looks.ts registry key) — the composed
   *  top-down body (skull + ribs + scythe…). Omitted = legacy shape body. */
  look?: string;
  /** RUNTIME TACK: extra look parts worn OVER the body/look — the tamed
   *  collar (TAME_CFG.claimParts), future brands and harnesses. Pure data:
   *  ANY system may stamp it; the renderer bakes it into the body sprite
   *  (part of the bake key) and co-op replicates it (snapshot `ep`). Draws
   *  on part-grammar and legacy bodies alike. */
  extraParts?: PartSpec[];
  /** THE TELL FABRIC (engine/tells.ts): the binding list this body wears —
   *  def rows + the rolled brain-variant's rows, stamped at spawn (host)
   *  or adopt (client). Undefined = no tells, and every sweep/draw hook
   *  short-circuits (null-cost on the untelled roster). */
  tellSpecs?: TellSpec[];
  /** Quantized tell values, one per spec row — host-swept (updateTells),
   *  shipped on the wire (ActorW.tl). The DERIVED scalars, never sources. */
  tells?: number[];
  /** Bumped when any tell value moves — the render dress cache key. */
  tellRev = 0;
  /** Next tell sweep (world clock; 0 = resolve on the first sweep seen). */
  tellNextAt = 0;
  /** Rolled brainVariants index (undefined = base brain). Wired (ActorW.bv)
   *  so clients rebuild the same variant tell rows; also the honest record
   *  of WHICH temperament walked in. */
  brainVariant?: number;
  /** Render-side materialized tell dress (identity-stable cache — rebuilt
   *  in place only when tellRev moves; see materializeTellDress). */
  tellVis?: TellDress;
  tellMotion?: PoseEdge[];
  /** THE WATCH FABRIC (engine/watch.ts): this body's watch posture (the
   *  def's spec, stamped at spawn on host and client alike). Undefined =
   *  no ladder — the gate, the sweep and the drawn cone all short-circuit
   *  (null-cost on the watchless roster). */
  watch?: WatchSpec;
  /** THE FAN-VISIBILITY STAMP (watchFanVisible): per-entity override for
   *  whether this body's sense fan DRAWS — 'show' forces the classic
   *  stealth-cone read, 'hide' strips the fan UI (the body's tells still
   *  speak). Content stamps it after minting (the aiPost spawner-stamp
   *  idiom); absent = the kind's WatchSpec.fan, else THE FAN DEFAULT
   *  (hidden — engine/watch.ts). Never changes what a drawn fan SAYS. */
  watchFan?: WatchFanMode;
  /** Banked suspicion + its feed clock (the lazy-decay pair — always read
   *  through watchValueOf, never raw; decay is earned in the read). */
  watchS = 0;
  watchFedAt = -1e9;
  /** The last stimulus that fed the ladder — looked toward while STIRRING,
   *  planted as the investigation point at the SEARCH crossing. */
  watchAt?: Vec2;
  /** The rung the sweep last saw (the transition edge-detector: the search
   *  crossing plants its investigation exactly once per climb). */
  watchRung = 0;
  /** SCENT (WatchSpec.scent): the quarry whose trail this nose holds + the
   *  lay-time of the last print consumed (the cursor — prints are followed
   *  in the order they were laid: where you WERE, not where you are). */
  watchQuarryId?: number;
  watchTrailT = -1e9;
  /** The scanning gaze's home bearing (aiPostFacing wins where posted). */
  watchBase?: number;
  /** THE STAMPED SENSE (drawn == tested by construction): the exact
   *  scalars the last perception scan TESTED — reach base, arc half-angle,
   *  rear-hearing fraction, alert state. The drawn cone, the co-op wire
   *  (ActorW.wp) and the probes read these stamps, never a re-derivation. */
  senseDetect = 0;
  senseArcHalf = 0;
  senseRearMul = 0;
  senseAlerted = false;
  /** THE TRAIL (engine/watch.ts): scent prints this body lays while a
   *  hostile scent-watcher stands in the zone (players wear it; a ring
   *  buffer — layTrailPoint). Cleared when the last tracker falls. */
  trail?: TrailPoint[];
  trailIdx = 0;

  sheet = new StatSheet();
  level = 1;

  /** The AI archetype driving this actor (from its monster definition). */
  brain?: BrainDef;
  /** Worm/snake bodies: trailing segments updated by the world. */
  worm?: WormBody;
  /** SEGMENT-FABRIC contact latch: which body the collection geometry
   *  touched (segment index; -1 = head), stamped by noteBodyHit right
   *  before resolveHit and CONSUMED (read + cleared) by the one damage
   *  funnel (applyHit) — so wound accounting and per-segment flash ride
   *  landed damage, never a whiffed or evaded swing. */
  segHitPending?: number;
  /** SEGMENT-FABRIC tears this frame (segment indices), queued by the
   *  damage funnel and drained by World.updateWorms — mods on the root,
   *  the tear text/burst, all applied in one deterministic sweep. */
  segTears?: number[];
  /** COMBAT-ANATOMY runtime state: per-lobe hit flashes and Dark Souls-style
   *  severable limb damage pools / severed bitmask. */
  anatomyState?: ActorAnatomyState;
  /** Live simulation clock stamped by World (`world.time`), read by `combatAnatomy`
   *  to couple hurtbox lobes 1:1 to `bodyActionPoseOf(a, time)` without RNG or mutation. */
  simTime?: number;
  /** MULTI-PART MONSTERS — this actor IS a part, rigidly anchored to its
   *  root's facing frame. Its own life/skills/statuses work normally; its
   *  death fires the part-break effects on the root instead of the loot
   *  ladder (see World.updateParts / onPartBroken). */
  partLink?: { root: Actor; def: MonsterPartDef };
  /** THE GRAFT MARK (World.graftPart `key`): set on a part minted onto a
   *  standing body AT RUNTIME (the graft verb — curses, parasites, the
   *  contagion's mutant tentacle), naming the consumer that grew it so
   *  witherGrafts can take back exactly its own. Def-declared parts (the
   *  spawn-time lazy attach) never carry one. */
  graftKey?: string;
  /** The live part actors attached to this root (composite monsters). */
  partActors?: Actor[];
  /** Lazy-spawn latch: parts attach on the root's first update tick, so
   *  every spawn path (packs, events, zone-memory restore) grows them. */
  partsSpawned?: boolean;
  /** Creep-heart latch (MonsterDef.creepSource): the membrane plants on the
   *  first update tick — after every spawn path has settled the body's true
   *  position — and the planted source is bound to this life. */
  creepPlanted?: boolean;
  /** THE HEART PUMP's next-beat stamp (creepSource.cadence): seconds on the
   *  world clock; armed at plant, re-stamped each pump. Cadence-less hearts
   *  never set it — their latch stays the one-shot it always was. Never
   *  serializes (the sources it feeds are zone-local, same as the latch). */
  creepPumpAt?: number;
  /** CREST RIDER (FrontSpec.riders — World.updateCreepRiders): mounted on a
   *  marching creep section, position slaved to crestPoint every tick
   *  (drawn == seated). Dismounts when the section disperses or dies, on
   *  hard-CC or a grab, or a shove past CREEP_CFG.front.rider.dismountPush.
   *  Never serializes — creep is transient and riders are zone-local. */
  surf?: { src: CreepSource; ang: number };
  /** DECKBORNE (TrackRiderDef.carry — World.updateCarriers): stamped while
   *  this body stands on a carrier deck; until it lapses the terrain sweep
   *  treats the body as INSURED against the ground beneath (THE BOARDS
   *  SHIELD — no wading on the ferry, no soul-tether drain over the pale
   *  water). A rolling horizon, never persisted — the stamp re-arrives
   *  every frame the feet stay on the boards. */
  deckUntil?: number;
  /** Bomber fuse: armed countdown to self-detonation (renderer flashes it). */
  fuse?: number;
  /** Airborne leap in flight. */
  leap?: LeapState;
  /** Swarm/bomber brains: once they've seen you, they never stop coming. */
  aggroed = false;
  /** Generic brain state-machine scratch (skirmish/assassin phases). */
  aiPhase = '';
  aiTimer = 0;
  /** Strafe direction casters use to reopen a firing lane. */
  aiSign = 0;
  /** AI-PACKAGE state. Deepest HP-phase entered (-1 = base, one-way). */
  aiPhaseIdx = -1;
  /** World clock when the current health-ladder phase took effect. */
  aiPhaseSince?: number;
  /** Active impulse override + its window (world.time). */
  aiImpulseType?: BrainType;
  aiImpulseUntil = 0;
  aiImpulseNext = 0;
  aiImpulsePending?: { impulse: BrainImpulse; targetId: number; commitAt: number };
  /** TRANSIENT retreat: true from when a flee phase opens until the actor reaches
   *  its exit (overrides the archetype with 'flee'). Cleared on escape/respawn so
   *  a migrated beast FIGHTS in the next zone rather than fleeing forever. */
  aiFleeing = false;
  /** Where a fleeing actor is running (an exit) — set when a flee phase opens. */
  aiFleeGoal?: Vec2;
  aiFleeTrail?: { track: import('../data/worldMoments').QuarryTrack; at: Vec2; tier: number; side: number };
  /** THREAT CHART: aggro booked per enemy actor id — damage this actor TAKES
   *  and heals landed on its prey (world.resolveHit / applyHeal feed it; the
   *  AI tick decays it). Only `prefer: 'highestThreat'` brains READ it. */
  threat = new Map<number, number>();
  /** THE TUNING GRAFT: a per-BODY brain layer stamped by the world's hand —
   *  an extraction swarm fixating on the seep, a leashed expedition, a skill
   *  that rewrites one monster's priorities. Merged LAST in resolveMachines
   *  (over base/cycle/phases/rules/impulses), so the graft outranks the
   *  body's own machines while it stands. Clear it and the native brain
   *  resumes untouched. Null-cost when absent. */
  aiTuning?: BrainTuning;
  /** The locked target's actor id (stickiness + engagement freshness). */
  aiTargetId?: number;
  /** Where the locked target was last seen (perception-memory investigation). */
  aiLastSeen?: Vec2;
  /** The story the quarry stood on when last seen (rides the stale-spot stalk). */
  aiLastSeenTier?: number;
  /** Offensive use briefly suppresses concealment; world-clock time. */
  concealmentExposedUntil = 0;
  /** World time the target was last actually seen. On loss, the combat lock
   * is dropped and investigation uses aiLastSeen, never a live body reference. */
  aiLosSeenAt = 0;
  /** MoveSpec.pathing, stamped per AI tick — moveToward reads it. 'none' =
   *  straight-line steer (mindless things pile at walls, an authored trait);
   *  absent/'route' = follow the zone's walkable flow-field. */
  aiPathing?: 'none' | 'route';
  /** MoveSpec.hazards, stamped per AI tick (machine-shiftable like every
   *  move knob) — the wayfaring fabric's mind lever. absent/'avoid' = price
   *  hazards + refuse self-directed steps into fall boundaries; 'heedless' =
   *  price everything neutral (the bog-shambler wades uncaring) but keep the
   *  fall veto (mindless ≠ suicidal); 'lemming' = both off — the authored
   *  self-destruction (a sapper's charge, a panicked rout off the rim). */
  aiHazardMode?: 'avoid' | 'heedless' | 'lemming';
  /** World time the current engagement began (-1 = never engaged). */
  aiEngagedAt = -1;
  /** ATTENTION SPAN (dim brains): the lock lapses at this world time — the
   *  actor forgets its target and shuffles off in a DAZE (detection collapses
   *  until aiDazeUntil) unless a landed hit re-stimulates it (aiDazeFrom
   *  marks the daze onset so a fresh wound can clear it). */
  aiAttendUntil = 0;
  aiDazeUntil = 0;
  aiDazeFrom = 0;
  /** RESCAN CADENCE (ai.ts acquireTarget): next world-time this brain walks
   *  the full roster; between clocks a valid held lock re-validates alone
   *  and an empty watch simply waits. The victim-side strike stamps
   *  (world.ts applyHit) pull the walk forward when a NEW assailant lands
   *  a blow. */
  aiRescanAt = 0;
  aiLastScanAt = -1;
  aiHitAt = -1;
  aiHitById = -1;
  /** Caster-side twin of the strike ledger above (world.ts resolveHit): the
   *  last HOSTILE body this actor landed a blow on, and when. A defensive
   *  companion reads its keeper's pair to answer "whatever you wound". */
  lastFoeAt = -1;
  lastFoeId = -1;
  /** Held-lock reference (transient — never wired, never saved): spares the
   *  cadence fast path an O(actors) id lookup; validated against
   *  aiTargetId and death on every use, so a stale ref self-heals into a
   *  scan. */
  aiTargetRef?: Actor;
  /** SCRIPT FSM: current phase index (-1 = not entered), entry time, and the
   *  per-cadence next-fire clocks (shared by script and ladder phases). */
  aiScriptIdx = -1;
  aiPhaseAt = 0;
  aiCadenceAt?: number[];
  /** Rule-engine state, one slot per BrainRule (lazily sized in ai.ts). */
  aiRuleState?: { until: number; readyAt: number; fired: boolean; active?:boolean }[];
  /** Skill-policy state: the rotation cursor + last cast (combo windows). */
  aiRotIdx = 0;
  aiLastSkill?: { id: string; at: number };
  /** Defensive repositioning budget survives casts and target switches.
   *  Transient AI state; unrelated to biological kite stamina. */
  aiReposition?: { left: number; until: number };
  /** A crossfire destination is a fixed place, with bounded travel and a
   *  firing hold even if a wall prevents reaching it. */
  aiCrossfire?: { point: Vec2; targetId: number; travelUntil: number; holdUntil: number };
  /** MORALE: routing (broken) until this world time — retreats, never casts. */
  aiMoraleUntil = 0;
  /** One rout per wound-crossing: latched when breakAtLife trips, re-armed
   *  only once life recovers above the threshold — a coward that already
   *  ran and got cornered turns desperate instead of fleeing forever. */
  aiMoraleBroke = false;
  /** THE TIER FABRIC (engine/tiers.ts): which walkable LAYER of the zone
   *  this body stands on (0 = ground truth, 1 = the second layer — butte
   *  tops, sewer ducts). Movement confines against the tier's own floor,
   *  crossings flip it, and every hit gate is same-tier only. */
  tier = 0;
  /** Tier-link latch: TRUE while standing on a crossing cell (one toggle per
   *  entry — stepping onto a culvert descends you once, not every frame). */
  onTierLink = false;
  /** THE TIER CHASE (engine/tiers.ts): the crossing a fleeing quarry used —
   *  stamped on every engaged pursuer the moment the ladder toggle fires, so
   *  the hunt walks to the stair and follows it through. */
  aiTierGoal?: { x: number; y: number; until: number };
  /** Squad identity, stamped at spawn by GROUP spawners (packs, camps,
   *  garrisons, bands). Leaders anchor focus-fire and on-death reactions. */
  squadId?: number;
  /** Shared by the members of a materialized road raid. Clients receive its timed cues. */
  brigandGear?: { kit: import('../data/roadRaidArt').BrigandKit; color: string };
  squadLeader?: boolean;
  /** Transient O(1) squad-leader reference cache (validated against live squadId/squadLeader/dead). */
  aiSquadLeaderRef?: Actor;
  /** Seamless-compatible ambient territory leash fallback (`worldmass/territory.ts` parity). */
  aiTerritory?: { radius: number; returnRadius: number; heal?: boolean };
  /** Temporary cross-faction friendly-fire / ambush retaliation grudge (relative timer, zero dormancy block). */
  aiGrudgeFaction?: string;
  aiGrudgeTimer = 0;
  /** Anti-backoff wall-pin accumulator & Cornered Counter-Stance relative timers (zero dormancy block). */
  aiPinAcc = 0;
  aiCorneredTimer = 0;
  aiCorneredBurnout = false;
  /** Relative commitment cooldowns for skirmish/backstab withdraw & skittish glance-back windows. */
  aiWithdrawCooldown = 0;
  aiSkittishCooldown = 0;
  aiEscapeRayIdx = 0;
  aiFleeTimer = 0;
  /** Smooth orbital angular banking (-1..+1) & elemental cast-coupled harmonic cadence state. */
  aiOrbitVel = 0;
  aiHarmonicState: 'glide' | 'coalesce' | 'ebb' = 'glide';
  aiHarmonicTimer = 0;
  /** Circadian slumber & territorial warning flags (pure/timer-free for MassDormancy retirement). */
  aiAsleep = false;
  aiTerritorialWarn = false;
  /** Modular 4-tier cognitive runtime state (relative timers only — zero MassDormancy retirement block!). */
  cognitiveTierOverride?: import('./ai/profiles').CognitiveTier;
  aiTropismState?: { dx: number; dy: number; pace: number; timer: number };
  aiInstinctGoal?: import('./ai/instinct').InstinctGoalState;
  aiInstinctEvalTimer = 0;
  aiDynamicCommanderId?: number;
  aiSquadPlayKind?: import('./ai/squadBlackboard').SquadPlayKind;
  aiSquadPlayPhase?: 'telegraph' | 'active';
  aiSquadWardId?: number;
  aiRadiantGoal?: import('./ai/radiant').RadiantGoalState;
  aiRadiantEvalTimer = 0;
  aiRadiantPayload?: { kind: string; amount: number; sourcePos: Vec2 };
  aiRadiantAlarmRun?: boolean;
  /** True once `updateAI`'s fallback idle wander has completed its initial spawn roll. */
  aiIdleRolled = false;
  encounterGroup?: EncounterGroupState;
  /** Transient, attributable tactical assignment; normal AI executes it. */
  encounterOrder?: EncounterOrder;
  /** Host-resolved maneuver presentation on a co-op render shell. */
  encounterCue?: import('./warningCues').EncounterCue;
  /** Host-derived screen pressure for render-only co-op actors; undefined on simulation actors. */
  afflictionPressure?: import('./afflictionPressure').AfflictionPressure;
  /** Host-derived armed-status presentation; absent on simulation actors. */
  armedCues?: import('./armedCues').ArmedCue[];
  /** Derived combat readiness on render-only co-op actors. */
  reactiveCue?: import('./combatReadability').ReactiveCue;
  /** Ward sources are resolved through the snapshot actor pool. */
  wardCueSources?: Actor[];
  wardCueProfile?: string;
  /** Original instance brain, restored if a creature leaves its encounter allegiance. */
  encounterGroupBaseBrain?: BrainDef;
  /** Engage-token stamp: the token key held + when it was last re-asserted
   *  (world prunes stale holders, so tokens free themselves). */
  aiTokenKey?: string;
  aiTokenAt = 0;
  /** ENGAGEMENT RING (BehaviorSpec.encircle): the victim whose ring slot
   *  this actor holds + the last re-assert (same prune contract as tokens). */
  aiRingTarget?: number;
  aiRingAt = 0;
  /** REACTION (BehaviorSpec.reaction): casts hold until this world time —
   *  rolled once per FRESH engagement; the feet never wait, only the blade. */
  aiReactAt = 0;
  /** THE PACK TEMPO (SkillPolicy.strike — ai.ts): burst verbs hold until this
   *  world time — the desync rolled when this body was the 2nd+ to freshly
   *  acquire one prey inside the cluster window. Only the alpha strike waits;
   *  ordinary casts and the feet never do. */
  aiBurstHoldUntil = 0;
  /** PACK TEMPO, prey-side ledger (written ON the body being acquired):
   *  last fresh hostile acquisition stamp + how many landed inside the
   *  rolling cluster window. Pure bookkeeping — only strike-dialed brains
   *  ever read it. */
  aiSwarmedAt = -1;
  aiSwarmN = 0;
  /** PACK TEMPO, prey-side: expiry times of burst verbs currently in flight
   *  AGAINST this body (kernel charges + dash/leap casts claim dial-blind;
   *  swept lazily on write/read — the concurrency budget counts the live
   *  ones). */
  aiBurstClaims?: number[];
  /** THE BODY'S DIE (engine/intent.ts bodyRoll): its own mulberry32 state. */
  aiDie?: number;
  /** Off-stream motor/locomotion/cadence mulberry32 state (engine/aiRng.ts). */
  aiMotorRng?: number;
  /** THE THINK CLOCK: when the intent layer may decide again; -1 = not yet staggered. */
  aiThinkAt = -1;
  /** THE STANDING INTENT: the skill this body has decided to use next, until when, and
   *  the scores it chose from (the dev lens reads them). Transient: never saved or wired. */
  aiIntent?: import('./intent').StandingIntent;
  /** THE STANCE (engine/intent.ts stepStance): how this body prefers to fight right now,
   *  when it rolled and until when the roll holds, its best life since (hit hard is read
   *  from it) and what it last saw (1 winded, 2 its distance skill dry) so an event fires
   *  on its edge. Transient: never saved or wired; the stance tells carry what it shows. */
  aiStance?: import('../data/aiIntent').StanceId;
  aiStanceAt = -1;
  aiStanceUntil = 0;
  aiStanceLife = 0;
  aiStanceSaw = 0;
  /** THE SHIFT BEAT: until when it stands planted, squared up, after its stance changed. */
  aiShiftUntil = 0;
  /** ITS TEMPERAMENT: drawn once from its own die inside its TEMPERAMENTS row. Transient. */
  aiTemper?: { bold: number; nerve: number; volatile: number };
  /** THE CHAOS BUDGET (engine/intent.ts): tokens in hand and when they were last counted;
   *  -1 = never counted (it starts full). Transient. */
  aiChaosTokens = 0;
  aiChaosAt = -1;
  /** Off-book acts live against this body, prey-side: their expiry times (the burst
   *  ledger's shape, swept in place). Lazily allocated. */
  aiOffBookClaims?: number[];
  /** The distance it is keeping as of its last decision; 0 = not kiting. Transient. */
  aiKiteKeep = 0;
  /** Bodies holding a token to walk in on this prey, by id, until when (ai.ts claimCloser). */
  aiCloserClaims?: Map<number, number>;
  /** The ready ring's last read: the largest keepDistance that could fire, and when to look again. */
  aiRingKeep = -1;
  aiRingReadAt = 0;
  /** PACK TEMPO, prey-side: when a stun-tempering reader last SAW this body
   *  hard-CC'd — the "freshly un-stunned" grace reads off it (an observer
   *  stamp, not a status hook; -1 = never seen). */
  aiStunSeenAt = -1;
  /** CAST SLACK (SkillPolicy.slack): per-skill eligible-at world times,
   *  rolled at the first pick that sees the skill off cooldown, cleared on
   *  cast. Lazily allocated — absent for every undialed brain. */
  aiSlackUntil?: Map<string, number>;
  /** ELBOW ROOM (BehaviorSpec.spacing): this tick's kin-repulsion radius,
   *  stamped by updateAI while closing on a target (undefined = none). */
  aiSpacing?: number;
  /** THE MURMURATION (BehaviorSpec.flock): this tick's resolved flock spec,
   *  stamped per AI tick (idle and combat alike — a flock murmurates even
   *  with nobody watching); steerMove folds it into every self-directed
   *  step. Undefined = not a flock body, zero cost. */
  aiFlock?: FlockSpec;
  /** Erratic-axis accumulated bearing offset (mean-reverting — see
   *  engine/flight.ts erraticTurn): the body's random walk, bounded. */
  aiFlockErr = 0;
  /** READING THE CAST (BehaviorSpec.dodge): the telegraph currently being
   *  tracked (zone / casting-state identity — the read rolls ONCE per
   *  telegraph), whether the read succeeded, when the feet may move, and
   *  the dive in progress (exit point + expiry). */
  aiDodgeRef?: object;
  aiDodgeRead = false;
  aiDodgeAt = 0;
  aiDodgeExit?: Vec2;
  aiDodgeUntil = 0;
  /** THE FEINT (BehaviorSpec.feint): world time the bluffed bar drops
   *  (0 = no feint in flight). */
  aiFeintAt = 0;
  /** THE FORECAST (the tell fabric's 'foecast' source): seconds left on the
   *  current TARGET's bar, stamped by updateAI where the tick's lock is
   *  final — through the SAME castRemaining every targetCasting rule
   *  evaluates, so the worn read and the conduct agree by construction.
   *  0 with no lock / no bar. Transient combat state, never snapshotted. */
  aiFoeCastSec = 0;
  /** THE WANTS (BrainDef.drives): named slow meters, 0..1 — seeded on the
   *  first AI tick, drifted per tick, jumped by World.bumpDrives events. */
  drives = new Map<string, number>();
  /** THE SACK (MonsterDef.looter): actual snatched drop payloads. A solid
   *  blow shakes one loose; death spills all — never lost, only chased. */
  lootSack?: import('./world').DropItem[];
  /** Last shakedown spill (its 0.4s icd). */
  lastSpillAt = -999;
  /** THE PURSE (MonsterDef.essenceSpill): landed damage banked toward the
   *  next shed packet, packets shed so far (against the body's fixed
   *  budget), and the last shed's throttle stamp. */
  spillBank = 0;
  essenceSpilled = 0;
  lastEssenceSpillAt = -999;
  /** This tick's RESOLVED prey list (rules can gate predation — the hungry
   *  wolf hunts, the sated one ambles past). World.isPrey reads the stamp,
   *  falling back to the brain's base when no AI tick has stamped one. */
  aiPrey?: string[];
  /** POST-CAST PLANT (BehaviorSpec.plantChance): feet frozen until this
   *  world time — the hands stay free (runKernel zeroes movement dt). */
  aiPlantUntil = 0;
  /** WARD (the add-gate): untargetable until no live actor carries this tag;
   *  wardCue links expose those exact sources. Legacy note is no longer emitted. */
  aiWardTag?: string;
  aiWardNote?: string;
  /** Spawn anchor for arena-relative choreography (stamped on the first AI
   *  tick, so it reflects the PLACED position, not the factory's 0,0). */
  aiAnchor?: Vec2;
  /** Minted skill instances for scripted casts (aiActions), by skill id. */
  aiActionInsts?: Map<string, SkillInstance>;
  /** Skill ids SILENCED on this body. onPartBroken's breakDisables writes
   *  here as well as filtering the kit list, because choreography (the
   *  aiActions verbs) mints its own instances and never consults the kit —
   *  this set is the shared truth both lanes read. A cracked bell stays
   *  silent on every lane. */
  aiSkillBans?: Set<string>;
  /** Whether the AI shroud source is currently applied (so a tuning swap
   *  away from a shrouded style reliably de-cloaks). */
  aiShrouded = false;
  /** TEMPO duty cycle: the current window's end + whether it's a pause. */
  aiTempoUntil = 0;
  aiTempoPaused = false;
  /** KITE BUDGET: seconds of retreat accrued, the winded window, and the
   *  tick's effective spec (stamped by updateAI so moveAway can read it). */
  aiKiteAcc = 0;
  aiWindedUntil = 0;
  aiLastRetreatAt = -1;
  aiKiteSpec?: { kite: number; windedFor?: [number, number] };
  /** Does this body BREATHE (derived from its def's material nature at
   *  creation — data/monsters.ts MATERIAL_NATURE, def.breathes override)?
   *  Breathing bodies tire: with no authored TempoSpec they wear the
   *  default kite budget (BEHAVIOR_CFG.defaultKite), so every living
   *  kiter eventually winds and the chase gets its rhythm. Bone, stone,
   *  ember and ghost-stuff never do — unless their def says otherwise. */
  breathes = true;
  /** THE UNWATCHED ADVANCE (BehaviorSpec.stalk, stamped per combat tick):
   *  closing-step multiplier while the quarry's gaze holds this body
   *  (0 = a statue); undefined = unwatched or no stalk in the mind. */
  aiStalkCreep?: number;
  /** CARRION FEEDING (MonsterDef.carrion): seconds spent eating the current
   *  corpse — the meal completes (and the corpse vanishes) at the spec's
   *  time. Reset whenever the feeder moves off or is interrupted. */
  carrionEatT = 0;
  /** Carrion STALL GUARD: last measured distance-to-meal + seconds spent
   *  making no progress toward it (a corpse across water would otherwise
   *  wedge the feeder into walking-in-place forever), and the snub clock —
   *  while world.time < snubUntil the larder is ignored and ordinary idle
   *  life resumes. */
  carrionStallD = Infinity;
  carrionStallT = 0;
  carrionSnubUntil = 0;
  /** CYCLE machine: current step + when it rolls over. */
  aiCycleIdx = 0;
  aiCycleAt = 0;
  /** JUKE flight: next hook time, the current bearing offset, and any
   *  dead-stop freeze in progress. */
  aiJukeAt = 0;
  aiJukeAng = 0;
  aiJukeFreezeUntil = 0;
  /** MOUNTS (engine/mounts.ts): the beast I ride (my position pins to its
   *  saddle) / the riders on my back (one per seat — seat count is the
   *  slot's data). World.updateMounts sweeps both links every frame:
   *  pairing, pin, severance beats. */
  mountId?: number;
  riderIds?: number[];
  /** Which saddle I hold on my mount (index into mountSlot.seats). */
  mountSeat?: number;
  /** One-shot latch for the spawn-time pairing sweep (MonsterDef.mount /
   *  mountSlot.crew): set once the sweep has considered this body, so a
   *  slain steed is never quietly re-minted under its surviving rider.
   *  Transient by design — zone-memory restores re-pair fresh (the
   *  composite-parts law: the remembered rider implies its steed). */
  mountPaired?: boolean;
  /** CONCLAVE: a ritual cultist is combat-DORMANT (chanting, no targeting/movement)
   *  until a wounding hit rouses it past its threshold (set in World.resolveHit).
   *  Per-actor, so only the wounded retaliate while the rest keep the rite going. */
  aiAwakened = false;
  /** ELDRITCH INCURSION: this foe has been corrupted by the blight (tentacle adorn +
   *  a buff source). One-way latch so the corruption event never re-stacks. */
  corrupted = false;
  /** MEAT SHIELD: a minion in guard stance keeps a short leash on its owner —
   *  set at summon from the owner's minionGuard stat, read by the AI heel. */
  guardMode = false;
  /** DEFENSIVE PHALANX: minions form coordinated tactical squads, earning
   *  cohesion Armor (+6%) and Hit DR (+3%) per nearby squadmate (up to 4) and
   *  holding paired formation/focus. Composes cleanly with guardMode. */
  squadMode = false;
  /** Living squadMode allies of the same owner within 120px (0..4), refreshed in World.step. */
  squadAllies = 0;
  /** VOLATILE OFFERING: temporary minion is anchored stationary & immobile for
   *  its full duration while remaining invulnerable for the owner's recentlyWindow. */
  anchoredImmobile = false;
  /** Physical settlement `WorldWork` guard-body link (`src/world/settlements.ts`). */
  worldWorkId?: string;
  recentInvulnLeft = 0;
  /** The actor's LIVE aim point in world space — refreshed per frame for
   *  player seats (input aim), per cast for monsters. Guided projectiles
   *  (guidePower) steer toward it; constructs fall through to their owner's. */
  aimPos: Vec2 | null = null;
  /** ALERT state (stealth tactics): struck from the shadows, this actor
   *  watches ALL AROUND at heightened range until `alertUntil` (world time),
   *  stalking toward `alertFrom` — where the blow came from. */
  alertUntil = 0;
  alertFrom: Vec2 | null = null;
  /** THE INVESTIGATION CROSSES (the tier fabric): the STORY the alert mark
   *  lies on — the blow's author's, the noise's, the print's, the target's.
   *  A body on another story walks to the crossing first (moveToward's
   *  stair election reads the goal's story), and the arrival test asks the
   *  story, never the flat distance — a deck body over a valley noise is
   *  not "there". undefined = its own story (the legacy read). */
  alertTier?: number;
  /** The story of `watchAt` (the watch fabric's stimulus mark). */
  watchTier?: number;
  /** Per-proc internal-cooldown clocks (world time each proc is next
   *  ready) — the hard frequency limit under stacked chance (ProcDef.icd). */
  procReadyAt = new Map<string, number>();
  /** oncePerCast bookkeeping: the world time each proc last ROLLED — one
   *  roll per tick, so a multi-target swing can't inflate the chance. */
  procFiredAt = new Map<string, number>();
  /** PPM clocks: world time of each ppm-proc's last roll ATTEMPT — the
   *  per-attempt chance scales with the gap, so fast and slow skills
   *  converge on the same procs-per-minute (ProcDef.ppm). */
  procAttemptAt = new Map<string, number>();
  /** GAIN EVENTS (the chargeGain/buffGain/orbPickup proc triggers AND the
   *  sympathy fabric's spine): every charge, buff, orb, restore stream, or
   *  direct heal actually gained this frame, with its CHAIN DEPTH — 0 for
   *  gains from real play, +1 per proc-payload/sympathy-echo link, so
   *  Frenzy→Rage→Bloodlust chains are governed by the same procDepth/
   *  falloff rules as hit chains and a loop back into Frenzy dies at the
   *  lid. Swept by the world each frame (the expiredStatuses pattern);
   *  capped so nothing can flood it. Payload fields carry what an echo
   *  needs to REPLAY the gain (docs/engine/sympathy.md). */
  gainEvents: GainEvent[] = [];
  /** LIFE BOND (BuffEffect.bond): the ally this actor's damage feeds as
   *  healing (bondShare × the skill's bondFeed) — held while the named
   *  buff still rides the target; one bond per caster, newest wins. */
  bond?: { targetId: number; buffId: string };
  /** CAST CYCLES (SkillDef.castCycle): completed real uses counted per
   *  skill id toward the every-Nth-cast grant. */
  castCycles = new Map<string, number>();
  /** Serializable with native actor checkpoints; keys retain skill-instance identity. */
  castSequences = new Map<SkillInstance, number>();
  /** Minion life-cycle rites, baked at summon from the OWNER's stats:
   *  on death, the flock heals (deathHealPct × max life + flat); expiry
   *  may count as death (the raging-spirits lever). */
  deathHealPct = 0;
  deathHealFlat = 0;
  expiryTriggersDeath = false;
  /** DAMAGE POOLS (DamagePoolSpec): banked fuel keyed by pool id — fed by
   *  the damage this actor deals, spent by its pool skills. */
  pools = new Map<string, number>();
  /** Pool ids currently VENTING (the leaking aura); ticked by the world. */
  venting = new Set<string>();
  /** Host-derived poolCues on co-op mirrors only; [] clears pooled actors. */
  poolCues?: import('./reserveCues').PoolCueRow[];
  /** Host-derived prepared payloads on co-op mirrors; [] clears stale rows. */
  payloadCues?: import('./payloadCues').PayloadCueRow[];
  /** Host-derived stored payloads and actual releases (all actor kinds). */
  procCues?: import('./procCues').ProcCueRow[];
  /** Active buff/conditional rows resolved by the host for a render mirror. */
  buffPresentation?: import('./buffPresentation').BuffRow[];
  supportPresentation?: import('./supportPresentation').SupportPresentation;
  mirroredMechanicMarks?: import('./mechanicMarks').MechanicMark[];
  /** Compiled only when the actual tree allocation or selected options change. */
  passiveBuffGrants?: import('./buffPresentation').PassiveBuffGrants;
  feedingCues?: import('./feedingCues').FeedingCueState;
  companionCues?: import('./companionCues').CompanionCueState;
  feedingMeal?: import('./feedingCues').FeedingMealCue;
  mendCue?: import('./mendCue').MendCue;
  orbPours?: import('./feedingCues').OrbPour[];
  restoreGains: import('./feedingCues').RestoreGainCue[] = [];
  resourceFlows: import('./feedingCues').ResourceFlowCue[] = [];
  anatomyCues?: import('./anatomyCues').AnatomyCueState;
  partScars: import('./anatomyCues').AnatomyPartCue[] = [];
  procCuePulses: import('./procCues').ProcCuePulse[] = [];
  procPopEvents: (import('../data/procCues').ProcCueSpec & { status: string })[] = [];
  /** Vent damage-tick accumulator (chunked like tethers). */
  ventTick = 0;
  /** STATIC DISCHARGE clocks per skill id (DischargeSpec — next zap time). */
  dischargeAt = new Map<string, number>();
  /** TOGGLED SUMMON CONTRACTS by skill id (PoE2 Spirit style): the skill —
   *  not the minion — owns the reservation, held across every death. */
  frameState?: FrameState;
  remoteFrameBody?: FrameBodyView;
  remoteFrames?: Record<string,FrameView>;
  frameCharging = false;
  /** Until this time a minion that charged through its keeper gives way alone, so the
   *  end of its charge cannot shove the keeper. Transient: never saved or wired. */
  keeperYieldUntil = 0;
  hitObservers?: Map<string,(attacker:Actor,packet:import('./damage').DamagePacket,result:import('./damage').HitResult)=>void>;
  summonToggles = new Map<string, { inst: SkillInstance; reserved: number; slots?: number }>();
  /** A released summon remains an owned slot while its body gathers again. */
  summonReform?: { remaining: number; duration: number; invulnerable: boolean; untargetable: boolean };
  /** TOGGLED STROBE STANCES by skill id (GroundDelivery.strobe): the
   *  stance re-casts its placement on a world-driven beat while it burns;
   *  `reserved` max mana is locked out, refunded on release or death. */
  strobes = new Map<string, { inst: SkillInstance; timer: number; reserved: number }>();
  /** DRAWN HEXES by skill id (SupportDef.curseOnHit — Hexbrand): while a
   *  curse is drawn, the owner's top-level hits deliver it; `reserved`
   *  max mana is locked out, refunded on sheathing or death. */
  hexToggles = new Map<string, { inst: SkillInstance; reserved: number }>();
  /** TRIGGER GEM round-robin cursors by TriggerKind: the hotbar slot the
   *  LAST event fired, so the next event takes the next armed gem in slot
   *  order — one cast per event, taken in turn (trigger golden rule 1). */
  triggerRR = new Map<string, number>();
  /** EXPONENTIAL UNLIFE (decay minions): stamped at spawn; life drains at
   *  dps0 × growth^t once t > 0 — a survival meter, not damage. */
  decay?: { t: number; dps0: number; growth: number };
  /** Leash-recall scratch: progress sampling + re-port cooldown. */
  /** Paint-only return intent, refreshed by the real AI each tick; never saved. */
  companionReturnTo?: number;
  recallTimer = 0;
  lastProgress?: { x: number; y: number; at: number };
  /** OVERDRIVE lanes (debt-as-reservation, the inverted energy shield):
   *  idle counts DOWN to the repayment window; debt melts in updateTimers. */
  overdrive: { mana?: OverdriveState; life?: OverdriveState } = {};
  /** Life borrowed from the top of the pool (the blood mortgage). */
  reservedLife = 0;
  /** Seconds since the last step (the stationary/moving conditions). */
  idleFor = 0;
  /** THE PLANT CLOCK (the stationary condition's own meter, split from
   *  idleFor so insight grace and dwells keep their step semantics):
   *  zeroed wherever idleFor zeroes, accrues while standing — but PAUSED
   *  while a cast bar runs before the plant commits (STANCE_PLANT_TIME).
   *  The commitment must precede the press. */
  plantFor = 0;
  /** Seconds since last TAKING damage (GateSpec.recentDamage — the
   *  counter-blow's license; zeroed at both damage seams). */
  recentHurt = 999;
  /** THE RECENCY LEDGER (engine/recency.ts): seconds since each event
   *  kind last happened to this actor, indexed by RECENT_KINDS — ticked
   *  in updateTimers, zeroed by noteRecent at the engine's own seams, read
   *  by the recency conditions in refreshConditions. */
  since: Float64Array = new Float64Array(RECENT_KINDS.length).fill(RECENT_NEVER);
  /** TRANSIENT: conditions that flipped ON since the world last looked —
   *  the 'condition' proc trigger's events (the expiredStatuses pattern;
   *  drained by the world's per-actor sweep). */
  condRose: ConditionId[] = [];
  /** DERIVED GAUGES (engine/gauges.ts): the world's cadenced samples of
   *  quantities this actor does not bank — published into the sheet's
   *  gauge set by refreshConditions beside statuses and charges. */
  derivedGauges: Map<string, number> | null = null;
  /** Seconds until the next derived-gauge sample is due. */
  gaugeSampleIn = 0;
  /** THE LAST GASP's clock: seconds until the gasp may answer again
   *  (engine/damage.ts landLifeDamage; ticked in updateTimers). */
  lastGaspCd = 0;
  /** Original rescue cooldown, retained for honest visual recovery progress. */
  lastGaspSpan = 0;
  /** TRANSIENT: the last gasp answered since the world last looked (the
   *  esBroke pattern — consumed by the world's 'lastGasp' proc roll). */
  gasped = false;
  /** TRANSIENT: healing landed since the world last looked (the 'heal'
   *  proc trigger's event; summed, consumed per frame). */
  healedSince = 0;
  /** Idle wander heading — the world doesn't stand at attention. */
  wanderDir?: number;
  /** THE HAUNT (BehaviorSpec.haunt): the seat this body is walking to or
   *  lingering at — the stand beside the piece, the piece's own centre to
   *  face, when the walk began, and (once arrived) when the linger ends. */
  hauntSeat?: { x: number; y: number; fx: number; fy: number; since: number; until?: number };
  /** THE HAUNT'S OWN DIE (THE OFF-STREAM LAW): a per-body mulberry state
   *  seeded off the actor id, so a stroller's picks never touch the global
   *  stream — a seeded rig's staging elsewhere in the zone stands whatever
   *  the inn's company is doing. */
  hauntRng?: number;
  /** Patrol route (world points) marched between when no foe is in sight. */
  patrolRoute?: Vec2[];
  patrolIdx?: number;
  /** Actor id of the patrol leader a follower heels to. */
  patrolFollow?: number;
  /** Runtime patrol-column geometry for followers heeling to `patrolFollow`
   *  (columns, two-abreast marches, funeral corteges, fleeing herds). */
  patrolFormation?: {
    shape: 'ring' | 'line' | 'wedge' | 'column' | 'double_column' | 'loose';
    spacing?: number;
    lateral?: number;
  };
  /** Solemn/peaceful procession truce: walks its route and ignores unprovoked
   *  players until any member of its march is struck (`aiAwakened` / `aiHitAt`). */
  solemnMarch?: boolean;
  /** THE CARRIED LAMP at ACTOR grain (the grove's MonsterDef.light grammar,
   *  handed to ONE body at runtime — the terrace pilgrim's prism-crust
   *  lantern): the dynamic light layer reads it BEFORE the def's own lamp
   *  (render/vis/lights.ts). Same LightSpec as doodads — negative radius =
   *  × body radius, flicker breathes, `radiance` lerps it on the sky. Any
   *  fabric may stamp it (the extraParts tack's sibling); dead bodies shed
   *  nothing, concealment swallows it. Host-local (not wired). */
  carriedLamp?: LightSpec;
  /** THE BOMBARDMENT FABRIC (engine/bombard.ts): this standing gun's next
   *  shot time on the world clock. Unset = the gun hasn't ranged in yet
   *  (World.updateBombardment rolls the opening delay on first sight). */
  bombardAt?: number;
  /** A ROOTED BODY: minted from a def whose base moveSpeed is 0 (engines,
   *  spawners, idols, planted totems) — the siegebreaker lane's predicate
   *  (damage.ts SLAYER fold). A structural stamp, never a CC read: chill
   *  and root stay the ailment suite's business. */
  stationary?: true;
  /** DUTY POST conduct (brain.ts PostSpec): stamped from MonsterDef.post at
   *  creation or by a spawner (a holdfast's gate crew). The post itself is
   *  aiPost when a spawner wrote one, else the first-tick aiAnchor. */
  postSpec?: PostSpec;
  /** A spawner's site-exact post (wins over the aiAnchor default). */
  aiPost?: Vec2;
  /** The watch bearing re-worn on re-planting (stamped on the first AI tick
   *  from the placed facing, or site-exact by a spawner). */
  aiPostFacing?: number;
  /** Walking home right now — the hysteresis latch between a post's slack
   *  (walk starts) and POST_CFG.arrive (walk ends). */
  postHoming = false;
  /** Event/role marker: 'patrol' | 'caravan' | 'ambush' | 'siege_atk' | 'siege_def' | 'warlord'. */
  questBinding?: import('../data/questFieldArt').FieldDevice;
  tag?: string;
  /** The event INSTANCE this actor belongs to (a writ id, a rift id, …) — the
   *  generic key a tag-matched kill row resolves back to its event with, so
   *  per-instance events never lean on zone identity to find their kill. */
  eventKey?: string;
  quarryCut?:import('../data/sutureHuntArt').QuarryCut;
  boneGrafts?: import('../data/boneworkArt').BonePart[];
  writToken?: import('../data/writArt').WritToken;
  /** Spawned as part of a zone's BASE population (packs/boss/spawners/camps/
   *  garrisons/faction-war) — NOT an overlay/event spawn. Zone Memory snapshots
   *  exactly these so a re-entered zone restores what you left. */
  fromZoneGen?: boolean;
  /** A BREAKABLE structure door's guard-body: killing it splinters the door
   *  (World.kill → setDoorState 'broken'). Excluded from zone-memory capture —
   *  door persistence is owned solely by ZoneMemory.doorState. */
  doorId?: string;
  /** GARRISON: the structure slot this actor holds (a tower core). While set,
   *  the actor is anchored + wears the slot's mods ('garrison' sheet source);
   *  cleared by World.releaseGarrison (death / verb release). `pending` =
   *  claimed an entry:'walk' slot and is still marching to the perch (the
   *  kernel finalizes anchor + mods on arrival). */
  garrison?: { slotId: string; pending?: boolean };
  /** losStrafe's blocked-lane patience clock — its OWN field, because aiTimer
   *  is owned by the kernels' phase machines (stomping it froze strafers). */
  aiLosTimer = 0;
  /** Elite tier (magic/rare/champion/crowned) — buffed stats + affixes + drops.
   *  Undefined = a normal monster. A 'crowned' kill drives the Warbands unlock. */
  rarity?: MonsterRarity;
  /** Original magic cohort identity; never copied to summons or new allies. */
  magicPack?: import('./magicPacks').MagicPackState;
  /** Categorized visual-first EliteAffix ids rolled at promotion (persisted across ZoneMemory, Nemesis, Companion, Snapshot). */
  eliteAffixes?: string[];
  eliteState?: import('./eliteAffixes').EliteRuntimeState;
  eliteGroup?: { id: number; leader?: 1; slot: number };
  magicPackFrom?: Actor;
  magicPackPower = 0;
  magicPackSources?: string[];
  magicPackSignature?: string;
  magicPackRole?: 'bearer' | 'member' | 'donor';
  magicPackDonors = 0;
  magicPackPending = 0;
  /** NEMESIS (meta/nemesis.ts): set on a MANIFESTED remembered foe — the saga
   *  it haunts + its record id (fate resolution on kill) + rank tint (the
   *  renderer's ring and title label). */
  nemesis?: { sagaKey: string; id: string; tint: string; mask?: import('../data/sagaArt').MaskCut };
  /** The world noticed this foe trade blows with a named hero — the survivor
   *  trigger's eligibility stamp (transient; set by resolveHit both ways). */
  grudgeMark?: boolean;
  /** THE BOSS BAR LATCH: this authored boss fight went LIVE (first blood or
   *  a hero inside BOSS_BAR_CFG.senseRange) — the top-center bar shows and
   *  never flickers back off while the body stands. Set lazily by
   *  World.bossBarInfo, the one read the renderer and the wire share. */
  bossBarLive?: boolean;
  /** CO-OP CLIENT stand-in: the host-computed boss-bar row (pips/lit/
   *  highlight) shipped per snapshot — clients have no brain to derive
   *  from. Set only by net/snapshot.ts applies; wins over local derivation. */
  netBossBar?: { pips: number; lit: number; hl: boolean };

  /** Momentum (units/s) — meaningful when traction < 1 (ice). */
  vel: Vec2 = vec(0, 0);
  /** World time of the last deliberate move (for coasting detection). */
  lastMoveAt = -1;
  /** World time this actor last dealt OR took a hit (combat-recency). Drives the
   *  neutral-rouse COOLDOWN: a roused dormant-tag neutral (toll warden / migrant /
   *  brigand) re-dormants after it's been out of combat long enough AND no player is
   *  near (NEUTRAL_RESET). -1 = never in combat. */
  lastCombatAt = -1;
  /** The terrain kind underfoot last frame (entry effects like bog poison). */
  groundKind?: string;
  /** The GRID region kind underfoot last frame (Phase 3 void/deep_water/air). */
  gridRegion?: string;
  /** THE RAIN-WET STAMP (World.updateWetSky — the scald kit's wet read, sky
   *  half): true while this body stands UNDER OPEN SKY beneath a front
   *  whose WeatherDef wears `wets` (rain, storm, the basin's mineral rain)
   *  — roofs and sheltered zones read dry. Read by isWet() beside the
   *  stand states; cadenced, never persisted. */
  rainWet = false;
  /** World time of the last boundary recovery (fall/eject) — debounces repeated
   *  fall damage while held against a void edge. */
  lastFall?: number;
  /** World time of the last underflow warning PER RESOURCE ('drowning!', 'the
   *  dark gnaws!') — throttles each meter's cry on its own clock. */
  lastGaspAt?: Record<string, number>;
  /** Transient HUD refusal stamp for mid-combat skill/resource/roster blocks. */
  portalRefusal?: import('../data/passageArt').PortalRefusalStamp;
  vesselAnswer?: { at: number; pending: boolean };
  guestVessel?: { id:number; at:number };
  skillRefusal?: import('../render/vis/skillRefusal').SkillRefusalStamp;
  /** Transient HUD scramble stamp when befuddled/addled redirects a slot press. */
  slotScramble?: import('../render/vis/skillRefusal').SlotScrambleStamp;
  /** World time each survival resource STARTED running empty (resource id → time);
   *  drives THAT meter's underflow-damage ramp. Keyed per resource so a head held
   *  under water and a light eaten by the gloom each panic on their own schedule.
   *  A key clears the moment its meter regains any value. */
  underflowSince?: Record<string, number>;
  /** Environmental-survival meters (breath, …) — generic, data-driven (NOT a
   *  hardcoded breath field). Lazily created; regenerates toward each resource's max. */
  survival?: Map<string, number>;
  /** World time an EXTERNAL fabric last held a survival resource under
   *  (resource id → time) — the advancing flood's drown lane stamps it so
   *  the terrain sweep's regen doesn't refill against the hold. The region
   *  sweep's own drains use its frame-local set; this is the seam for
   *  everything that drains from OUTSIDE that sweep. */
  survivalHeldAt?: Record<string, number>;

  /** Scenery with a health bar: never acts, never walks, never counted. */
  passive = false;
  /** ENGINE-WHEELED (MonsterDef.driven): this body's motion is authored by
   *  engine code, never by a brain — the world-boss passing body wheeled
   *  door to door, any future scripted mover. movementLocked exempts a
   *  driven body from the PASSIVE volition lock alone (the engine IS its
   *  volition); death, stun, dash and anchors still hold. Without this the
   *  passive+driven pair deadlocks: the glimpse body parks at the door it
   *  entered by while the engine wheels a refusal every frame. */
  driven = false;
  /** Rooted in place: never walks, never pushed (spawners, townsfolk).
   *  Passive things WITHOUT this (barrels) can still be shoved around. */
  anchored = false;
  /** Physical cord, initialized only after spawn placement. */
  movementTetherSpec?: MovementTetherSpec;
  movementTether?: MovementTetherState;
  /** ACTS in a direction — the renderer's aim tick rides this. Furniture
   *  constructs (bone walls, embeds, armed mines: CONSTRUCT_KIND_AIMS) and
   *  aims:false monsters clear it — a frozen facing means nothing. */
  aims = true;
  /** Monster faction — cross-faction hostility ignites in war zones. */
  faction?: string;

  life: number;
  woundHistory?: WoundHistory;
  mana: number;

  /** Energy shield: soaked before mana shield and life. Recharges fast,
   *  but only after going untouched for esRechargeDelay seconds — and the
   *  recharge is a running STATE that damage interrupts (soakDamage
   *  restamps the delay unless esRechargeSteadfast holds). */
  es = 0;
  /** Seconds until the energy shield may begin recharging. */
  esDelay = 0;
  /** The recharge is actively FLOWING this frame (delay elapsed, pool
   *  below max) — read by soakDamage's steadfast gate, the 'esRecharging'
   *  condition, and the HUD. Maintained by updateTimers. */
  esRecharging = false;
  /** POISE — the break-bar (Fortitude's pool): ARMED, hits are reduced by
   *  poiseDR and hard CC is shrugged at poiseCcAvoid, and every hit drains
   *  the bar. At zero it BREAKS (benefits lost, `sundered` worn) and lies
   *  INERT — hits can neither drain it nor delay it — while it recovers,
   *  re-arming at the poiseRearmAt line. See DEFENSE_CFG.poise. */
  poise = 0;
  /** Seconds until a BROKEN bar begins its recovery climb — stamped once,
   *  at the break (never reset by further hits: recovery is a promise). */
  poiseDelay = 0;
  /** Broken (inert, recovering) until the pool climbs to the re-arm line. */
  poiseBroken = false;
  /** Seconds since the last poise drain — the calm gate: an ARMED, dented
   *  bar refills only once this passes the poiseCalmDelay stat. */
  poiseCalm = 0;
  /** INSIGHT — the momentum-fed avoidance pool (Charisma's lane): spent by
   *  incoming hits to slip the brunt, refilled only while MOVING. The live
   *  reduction is insightDR × insightMomentum() (the velocity taper). */
  insight = 0;
  /** WORN CONDUITS — actor-level resource pumps granted by ALLOCATIONS
   *  (PassiveChoiceOption.conduit; monster boons ride the same seam), not
   *  sockets: no gem slot spent, no skill binding. DERIVED state — the
   *  meta recalc rebuilds it, never saved. Ticked every frame at the tail
   *  of updateConduits; the pool adapters are the whole engagement gate
   *  (a guard endpoint reads 0/0 off-stance and idles; an always-valid
   *  pair genuinely runs always — that is what WORN means). */
  wornConduits?: ConduitSpec[];
  /** ENDURANCE — the break-less pool (D4-Fortify shape): flat enduranceDR
   *  while ANY of it holds, spending what it prevents; empty = nothing.
   *  No break state, no status — the deliberate contrast with poise. */
  endurance = 0;
  /** Seconds until endurance may begin recovering (reset by every spend). */
  enduranceDelay = 0;
  /** EVASION ENTROPY: the deterministic dodge accumulator (each incoming
   *  attack adds its chance-to-hit; a crossing of 1 lands and pays 1 back)
   *  plus the freshness window that re-seeds it between fights. */
  evadeEntropy = 0;
  evadeWindow = 0;
  /** TRANSIENT: the energy shield was emptied since the world last looked —
   *  set by the soak chain, consumed by the world's esBreak proc roll
   *  (the expiredStatuses pattern). */
  esBroke = false;
  /** Emptied-ward transient (mirrors esBroke, harvested by sweepDefenseEvents). */
  wardJustBroke = false;
  // DEFENSE-EVENT TRANSIENTS (the same expiredStatuses pattern, consumed
  // together by World.sweepDefenseEvents): set wherever the state machine
  // flips, harvested after damage resolutions AND once per frame — so
  // timer-driven flips (a re-arm, a recharge starting) fire their hooks
  // even when no wound is in flight.
  /** The poise bar BROKE (victim-side 'poiseBroken' procs + the fanfare). */
  poiseJustBroke = false;
  /** A broken bar climbed past the re-arm line ('poiseRearmed' procs). */
  poiseJustRearmed = false;
  /** Bracket rungs (fractions of max) the bar was drained THROUGH since
   *  the last sweep — each raises a 'poiseBracket' proc event. */
  poiseBracketHits: number[] = [];
  /** The ES recharge began flowing ('esRechargeStart' procs). */
  esRechargeJustStarted = false;
  /** The ES recharge (or a gain through gainEs) topped the pool off
   *  ('esFilled' procs — the crest-of-the-wave hook). */
  esJustFilled = false;
  /** Absorption shield: temporary pool eaten before EVERYTHING else. */
  absorb = 0;
  absorbLayers = new Map<string, AbsorbLayer>();
  get absorbTotal(): number {
    let total = this.absorb;
    for (const layer of this.absorbLayers.values()) total += layer.amount;
    return total;
  }
  /** Paid emergency recovery survives respec, unequipping and zone changes. */
  guardIntervention: Record<string, number> = {};
  absorbTimer = 0;
  /** GLASS CAGE (engine/bespokeUltimates.ts): crystalline encasement chipped
   *  before all shields/life. Breaking it early sets `glassCageJustShattered`;
   *  unbroken expiry melts harmlessly. */
  glassCage?: ActiveGlassCage;
  glassCageJustShattered?: ActiveGlassCage;
  /** WARD: the DECAYING shield — soaked before even absorb, uncapped, and
   *  held down only by its own decay (wardDecay/wardGain stats). Balance
   *  accumulation against depletion; gain through gainWard ONLY. */
  ward = 0;
  /** STAGGERED damage (staggerFrac / seal.stagger): post-mitigation life
   *  damage spread over a short window instead of landing at once. Drains
   *  in updateTimers; drainPerSec re-levels on each addition. */
  stagger?: { amount: number; perSec: number };
  /** RESTORE STREAMS (restoreOverTime — the flask pours): each entry
   *  trickles a resource until spent. Life flows through healBy. */
  restoreStreams: { resource: 'life' | 'mana' | 'es'; perSec: number; remaining: number;
    overheal?: number;
    overhealCapPct?: number;
    onHeal?: (amount:number)=>void;
    sourceInst?: import('./skills').SkillInstance;
    feedingCue?: import('../data/feedingCues').FeedingCueSpec | false }[] = [];
  /** THE PRIMED POUR (pourPrime): full-pool sips BANKED at press — every
   *  cost paid, the self-payload deferred — released whole by the first
   *  life-damage event (World.releasePrimedPours). One entry per banked
   *  press; an entry whose skill leaves the bar dissolves at release. */
  primedPours: { skillId: string; chargesSpent: number; aim?: Vec2 }[] = [];
  /** USE-CHARGE banks per skill id (SkillDef.useCharges): the count and
   *  the running recovery timer. Lazily seeded FULL on first query.
   *  `reloading` marks a magazine mid-cycle (the emptying press stamped
   *  the skill's cooldown) — expiry pours the refill and clears it. */
  skillChargeState = new Map<string, { count: number; timer: number; reloading?: boolean }>();
  /** LIFE SEAL (Mortis Seal): while set, healBy cannot raise life above
   *  this value — the toggle stamps it on, clears it off. */
  lifeSealAt?: number;
  // Wave-D transient runtime timers & states
  bloodletterFuryReadyAt = 0;
  clamorSwapLeft = 0;
  clamorSwapToId?: number;
  clamorSwapIcdLeft = 0;
  clamorActiveDr = 0;
  clamorActiveLeft = 0;
  ringingGauge = 0;
  vaporizePuddleReadyAt = 0;
  gutterglowHitReadyAt = 0;
  remnantHitDropReadyAt = 0;
  remnantConduitReadyAt = 0;
  waxyShell?: {
    hitsLeft: number;
    until: number;
    shrapnelDmg: number;
    baseShrapnel?: number;
    inst?: SkillInstance;
    ownerId: number;
    radius: number;
  };
  /** INVOCATION RUNES: the ordered sequence banked by elemental casts
   *  while an invoking skill sits on the bar (see SkillDef.invokes) —
   *  order matters; the invoke consumes the lot. */
  runes: string[] = [];
  /** THE COMBO GRAMMAR (engine/sequence.ts): the recent-cast ring. Real
   *  uses are recorded ONLY while comboWatch holds, and the array is null
   *  until the first record — non-combo actors never allocate or churn. */
  castRing: import('./sequence').CastRecord[] | null = null;
  /** Monotonic completed-real-cast counter — per-rule consume bookkeeping
   *  compares seqs so the shared ring itself never needs mutating. */
  castSeq = 0;
  /** Cached "anything on this build reads casts?" — an equipped combo_<id>
   *  grammar or a live comboVaried/comboRepeated conditional (sheet or
   *  bar-instance mods). Recomputed at most once per COMBO_CFG.watchRefresh
   *  at the record site (World.recordCast). */
  comboWatch = false;
  comboWatchAt = 0;
  /** Equipped grammar defs (combo_<id> compiled > 0), cached with watch. */
  comboRules: import('./sequence').ComboRuleDef[] | null = null;
  /** Per-rule firing bookkeeping: last fire time (icd pacing) + the ring
   *  seq consumed through (non-overlap rules refuse spans that would
   *  re-spend already-paid casts). */
  comboFire: Map<string, { at: number; seq: number }> | null = null;
  /** comboVaried (1) / comboRepeated (2) condition bits, held while the
   *  countdown runs — stamped at record time from the ring, decayed in
   *  updateTimers, read by refreshConditions only while comboWatch. */
  comboCondBits = 0;
  comboCondLeft = 0;
  /** CO-OP MIRROR ONLY (net/snapshot.ts): host-computed comboHud rows for
   *  body completion and bar chips; [] explicitly clears pooled mirrors. */
  comboHud?: { id: string; lit: number; len: number; glow: number }[];
  /** THE MIMIC BANK (engine/mimic.ts): captured enemy arts — the skill,
   *  the kind that taught it, the capture clock. Ramp state exactly like
   *  the castRing: null until the first capture, cold on a fresh session,
   *  released when the slot leaves the bar. */
  mimicBank: import('./mimic').MimicEntry[] | null = null;
  /** The selected captured art (a skill id into mimicBank), self-healing
   *  to the newest capture when stale (engine/mimic.ts mimicSelected). */
  mimicSel: string | null = null;
  /** Cached "a mimic slot rides the bar" + the witness-lane reach — the
   *  comboWatch idiom: re-evaluated at most once per MIMIC_CFG.watchRefresh
   *  at the capture sites, so non-mimic builds pay one boolean per hit. */
  mimicWatch = false;
  mimicWatchAt = 0;
  mimicWitnessR = 0;
  /** Distance walked since the last 'move' charge-tap sweep (fed by
   *  World.moveActor; consumed in updateCharges). */
  moveAcc = 0;
  /** Ambient orb-trickle meter (orbTrickle_<id> equip stats — Requiem's
   *  standalone lane; ticked in the World actor sweep). Transient. */
  orbTrickleT = 0;
  /** Triadic Chord Harmonics: consecutive distinct dominant-damage-type notes (0..3). */
  chordCount = 0;
  chordLastType: DamageType | '' = '';
  chordDecay = 0;
  triadBurstPos?: Vec2;
  caparisonLinkAt = -99;
  /** Tidal Mana Pendulum: High-Tide (+1, >=75%) <-> Low-Tide (-1, <=35%) oscillation state. */
  manaTidePole: -1 | 0 | 1 = 0;
  tidalSwings = 0;
  tidalDecay = 0;
  tidalSwingPending: -1 | 0 | 1 = 0;
  /** Bastion Mitigation visual brace cue + throttle. */
  bastionBracePending = false;
  bastionBraceReadyAt = 0;
  /** Fingerprint of the last-synced equipMods loadout (skip no-op syncs —
   *  setSource clears the stat cache). */
  private equipKey = '';

  /** Skill bar. For the player, index = slot; for AI, the whole repertoire. */
  skills: (SkillInstance | null)[] = [];
  cooldowns = new Map<string, number>();
  /** Transient equipment-in-flight gate, independent of ordinary cooldown resets. */
  skillRecoveryLocks = new Set<string>();
  /** Time until the actor can act again (set by a skill's use time). */
  useLock = 0;
  /** Pacing between PIERCED reflex presses (REFLEX_CFG.lock) — the wrist's
   *  own beat, independent of useLock so a reflex never extends what the
   *  body is doing (and a held flask key drinks at a cadence, not 60/s). */
  reflexLock = 0;

  statuses: ActiveStatus[] = [];
  buffs = new Map<string, ActiveBuff>();

  /** Set while dashing: overrides normal movement. */
  dash: { dir: number; speed: number; remaining: number } | null = null;
  /** THE CAROM MOTOR (the fourth wall — CaromDelivery): set while the body
   *  is the ball. The third carried-body motor beside dash and leap —
   *  overrides normal movement, banks off walls and the governing view
   *  frame, ends when its worn `status` leaves the body (the ride's one
   *  clock). Transient combat state, never snapshotted. */
  caromRun: { dir: number; speed: number; baseSpeed: number; status: string; bounces: number; lastBankAt: number } | null = null;
  /** THE FRAME LOCK's stamped walls (StatusDef.frameLock — the fourth
   *  wall): the governing view frame frozen where the lock's rising edge
   *  found it; null while no frameLock status is worn. Re-derived each
   *  tick; transient, never snapshotted. */
  frameLockRect: import('./fourthwall').ViewRect | null = null;
  /** Knockback in flight: a decaying VELOCITY that impulses ADD to — so
   *  overlapping blasts batter a target around instead of teleport-sliding
   *  it (see World.pushActor). Collision-respecting. */
  push: { vx: number; vy: number;
    /** The attacker + skill behind this knockback, so a collision can roll the
     *  caster's 'collision' procs (the knockback-collision-damage support). */
    caster?: Actor; inst?: import('./skills').SkillInstance; collided?: boolean } | null = null;
  /** IMPACT gate (the mass fabric, engine/mass.ts): world time before which
   *  this body takes no further impact wounds — one launch is one wound,
   *  even against a corner's double clamp or a lingering body overlap.
   *  Transient combat state, never snapshotted. */
  slamIcdUntil = 0;
  /** Set while a cast bar is running / a channel is held. */
  casting: CastingState | null = null;
  /** Completed-use presentation stamp; transient, never a gameplay clock. */
  bodyAction?: import('./bodyAction').BodyActionStamp;
  /** Resolved co-op pose; null explicitly clears a pooled render shell. */
  bodyActionPose?: import('./bodyAction').BodyActionPose | null;
  /** Post-collision voluntary walking; cosmetic and deliberately unsaved. */
  bodyWalk?: import('./bodyWalk').BodyWalkStamp;
  bodyWalkPose?: import('./bodyWalk').BodyWalkPose | null;
  /** Presentation only. The pooled client's own id and live partLink stay untouched. */
  mirrorBodyId?: number;
  mirrorSocket?: { root: Actor; def: Pick<MonsterPartDef, 'dx' | 'dy'> };

  /** Role axis (player / minion / mercenary / monster). undefined ⇒ 'monster'.
   *  Orthogonal to `team`; see UnitKind. Set only at spawn, never per-frame. */
  kind?: UnitKind;
  /** Downed-but-not-dead — a co-op player seat awaiting revival. Single-player
   *  never sets this (a lone death ends the run). Drives the downed/revive flow
   *  and keeps the body out of enemy target lists. */
  downed = false;

  // Monster / minion bookkeeping
  defId?: string;
  xpValue = 0;
  owner?: Actor;          // set for minions
  /** Render-only co-op appearance; never equipment, ownership or stat authority. */
  cosmeticLoadout?: CosmeticLoadout;
  /** Resolved summon-skin attribution on peers; never a gameplay cap marker. */
  cosmeticSourceSkill?: string;
  /** Presentation identity independent of the provisional class under a Mu spirit. */
  cosmeticKind?: 'wisp';
  /** Runtime-only form rule: Mu spirits cannot receive account Relic effects. */
  relicEffectsSuppressed?: boolean;
  aiCooldown = 0;         // small delay between AI decisions
  hitFlash = 0;           // render feedback timer
  /** THE HIT TINT (engine/bodyVoices.ts): the dominant damage type of the last
   *  landed blow — the renderer tints the hit flash by it. Runtime-only. */
  hitFlashType?: DamageType;
  /** WANING PRESENCE (0..1): a generic render-only fade channel — the body
   *  pulses toward transparent as it rises (VIS_CFG.body.waneDepth/waneRate).
   *  The OWNING system re-stamps it every frame (the Haunting's dawn-wane);
   *  it never gates gameplay. */
  wane = 0;

  // Minion explosion payloads, baked from the owner's stats at summon time.
  // Values are the fraction of the minion's max life dealt as fire damage.
  explodeOnDeath = 0;
  explodeOnLowLife = 0;
  /** THE BLOOM (minionBloom — THE LEGEND FABRIC): seconds until this
   *  minion detonates and dies; 0 = never. Stamped at the summon, ticked
   *  in the world's lifespan sweep. */
  bloomIn = 0;
  /** THE STRIDE (strideReach — THE LEGEND FABRIC): willed distance walked
   *  since the last striding blow (world units; moveActor feeds it only
   *  while the sheet arms a reach). `strideSpent` marks a landed blow that
   *  read the condition — the reset lands at the next timer tick, so every
   *  contact of one frame's swing sees the same stride. */
  strideDist = 0;
  strideSpent = false;
  /** Telegraphed coalesce-burst config (from MonsterDef.deathBurst) — an enemy's death
   *  gathers into a spore/orb before detonating, so the player can escape. */
  deathBurst?: DeathBurstDef;
  /** BOLT-HOLE (MonsterDef.refuge): when routed, run FOR the nearest doodad of
   *  this kind and slip away on arrival (the frog's dive). `fx` names the
   *  exit's EFFECT VOICE (render/vis/effectVoice.ts — the squirrel's
   *  'scramble' leaf-flick); unset follows the refuge kind's motion. */
  refuge?: { kind: string; seek?: number; fx?: string };
  /** THE SQUISH FABRIC (engine/squish.ts): this body dies UNDERFOOT —
   *  normalized spec stamped at spawn from MonsterDef.squish; the tread
   *  sweep and the crowd-separation exemption both read this field. */
  squish?: SquishSpec;
  /** The rout's cached bolt-hole (found once — ponds don't move). */
  refugeGoal?: { x: number; y: number; r: number } | null;
  /** TERRAIN-BOUND spec (MonsterDef.habitat) — carried so any spawn path
   *  (packs, zone-memory restores, summons) can lazily derive `confine`
   *  from the nearest matching doodad. */
  habitat?: { kind: string; minRadius?: number; grace?: number };
  /** BODY WAKE spec (MonsterDef.wake): the body itself sheds its ground
   *  payload as it travels. */
  wake?: { skillId: string; everyDist: number; dmgMult?: number };
  /** GROUND IMMUNITY (MonsterDef.immuneGround): region kinds whose
   *  standDamage and heat wash this body ignores — the magma bestiary
   *  swims its own melt (habitat-matched bodies are exempt implicitly). */
  immuneGround?: string[];
  /** TRAVEL-COST OVERRIDES (MonsterDef.pathCosts): this body's own price
   *  for a region kind, replacing the registry's (World.pathProfileFor).
   *  <1 RELISHES — the magma worm sinks into lava lanes by choice; >1
   *  dreads beyond the row's price. Wins over insurance either way. */
  pathCosts?: Record<string, number>;
  /** The interned PathProfile this body resolved last (World.pathProfileFor
   *  memo, keyed by the live hazard mode). Anything that grafts pathCosts /
   *  immuneGround / habitat onto a LIVING actor must clear this. */
  pathProfileMemo?: { mode: 'avoid' | 'heedless' | 'lemming' | undefined; p: import('../world/walk').PathProfile };
  /** THE BRIM LEDGER (ChannelSpec.brim): per-skill persistent gauge fill.
   *  The live instance rides along so decay/payoff stat queries see
   *  socketed support mods, and the SPEC rides so converted gathers
   *  (SupportDef.gather — no def.channel to look up) decay correctly.
   *  Fed by held channels, drained by the decay sweep, spent by
   *  releases. Lazy — most bodies never brim. */
  brims?: Map<string, { fill: number; inst: SkillInstance; spec: BrimSpec; paidMana?: number; paidLife?: number; indicatorAt?: number }>;
  /** The wake's runtime ledger: travel accrued toward the next shed, last
   *  frame's position (the displacement source), and the payload instance
   *  minted lazily at first shed. */
  wakeOdo?: number;
  wakePrev?: Vec2;
  wakeInst?: SkillInstance;
  /** VOLATILE spec (MonsterDef.volatile): the struck body ANSWERS with a
   *  free-cast payload, ICD-throttled — the poked wasp nest. */
  volatile?: import('./combatReadability').VolatileSpec;
  /** The volatile answer's next-ready clock (world seconds). */
  volatileReadyAt = 0;
  /** CONTAGION release throttle (ContagionSpec): this body may host at
   *  most one release per CONTAGION_CFG.actorIcd, whatever the lineages. */
  contagionReadyAt = 0;
  /** The volatile payload instance, minted lazily at the first answer. */
  volatileInst?: SkillInstance;
  /** BODY ELEMENT RESPONSES (MonsterDef.onHitByType): what this body DOES
   *  when a landed hit carries a damage type — the reaction matrix worn as
   *  anatomy (wax runs from fire, sets brittle under cold; shadow lights up). */
  onHitByType?: Partial<Record<string, { status?: string; chance?: number; skillId?: string; dmgMult?: number }>>;
  /** Shared next-ready clock for the element responses (world seconds). */
  onHitTypeReadyAt = 0;
  /** Seconds between response firings (from the def; default 0.8). */
  onHitTypeIcd?: number;
  /** Response payload instances, minted lazily per skill id. */
  onHitTypeInsts?: Map<string, SkillInstance>;
  /** TUNABLE spec (MonsterDef.tune — the attunement fabric): landed hits
   *  re-TUNE this body to the blow's dominant rolled type. */
  tune?: TuneSpec;
  /** The tunable body's CURRENT tone (engine/tuning.ts). Read by puzzles
   *  (the chord), worn as `attuned_<tone>` for display/co-op/fx. */
  tone?: DamageType;
  /** Last time this body's tone-change PULSED (TUNE_CFG.pulseIcd pacing —
   *  state still moves every landed hit; only the wash is throttled). */
  attunePulsedAt = -Infinity;
  /** PUZZLE NODE (engine/puzzles.ts): which live puzzle run this fixture
   *  belongs to and its node index — stamped by World's puzzle placer at
   *  zone load; landed hits route to the run's kind hooks. */
  puzzleNode?: { id: string; idx: number };
  /** CARRIED GEAR (MonsterDef.carry — the Hollowborn): a REAL rolled item the
   *  body walked in wearing. The kill path drops exactly this piece INSTEAD
   *  of a table roll — the walking loot beacon's whole contract. */
  carriedGear?: ItemInstance;
  /** TERRAIN CONFINEMENT (derived from habitat): a disc this body can never
   *  leave — clamped every frame, whatever moved it (walk, dash, knockback).
   *  The lake horror's pond; the root wraith's trunk. */
  confine?: { x: number; y: number; r: number };
  /** ARMED AMBUSH (MonsterDef.ambush): scenery until an enemy strays inside
   *  the wake radius — then the reveal. Hidden + untargetable by default;
   *  a `visible` spec waits in the open instead (the penned herd). */
  ambushArmed = false;
  /** INSTANCE-armed ambush (spawner rows — the landmark spawn lane): wins
   *  over the def's spec, so the SAME kind can wait coiled in a pen here
   *  and roam free everywhere else. */
  ambushSpec?: AmbushSpec;
  /** THE EMERGENCE GRAMMAR's hold (World.emergeBody): world-clock until which
   *  this body is still ARRIVING — untargetable, unthinking, drawn through
   *  the motion's pose (drawn == tested). Undefined once released. */
  emergeUntil?: number;
  /** What `untargetable` was before the hold took it (restored at release). */
  emergeHeldTargetable?: boolean;
  /** SHELL GUARD (MonsterDef.shellGuard, a toggled rear-guard aura, or a
   *  guard-skill graft): the directional absorb pool + its break/regrow
   *  state. `fromAura` names the installing skill so the toggle-off (or
   *  the stance dropping) removes ONLY its own shell. `breathe` makes the
   *  covered ARC swell and wane on a period — the opening you time. */
  shellGuard?: {
    shellVisual?: string;
    side: 'rear' | 'front' | 'all';
    arcDeg: number;
    max: number;
    pool: number;
    regenDelay: number;
    regenRate: number;
    lastHitAt: number;
    broken: boolean;
    color: string;
    fromAura?: string;
    reformFraction?: number;
    breathe?: { period: number; minFrac?: number; curve?: CurveKind };
  };
  /** TURN SPEED (rad/s): the per-frame facing clamp. 0 = instant (players). */
  turnSpeed = 0;
  /** Last frame's clamped facing (the turn clamp's reference). */
  facingPrev?: number;
  /** VELOCITY ESTIMATE (px/s): an EMA of actual per-frame displacement,
   *  world-maintained beside the turn clamp — what shot-leading minds
   *  (BehaviorSpec.aimLead) read to solve their intercepts. */
  velEst = { x: 0, y: 0 };
  /** Last frame's position (the velocity estimate's reference). */
  posPrev?: { x: number; y: number };
  /** FLIER (MonsterDef.flier): moves on the noclip displacement policy —
   *  over rocks, walls, chasms and water — and the renderer lifts + bobs the
   *  body off its shadow so flight READS at a glance. Re-derived each status
   *  tick as `flyingBase || any worn StatusDef.flight` — flight can be a
   *  STATE a body cycles through (the murmuration's aloft), not only a
   *  birthright. */
  flying = false;
  /** The def-innate half of `flying` (MonsterDef.flier) — what the status
   *  re-derivation restores to when the last flight status ends. */
  flyingBase = false;
  /** THE TOUCH-DOWN LATCH (engine/tiers.ts landingTier): stamped the tick
   *  the flying flag FOLDS (aloft → grounded); World re-seats `tier` from
   *  the floor under the body beside its walk grid, then clears it — a
   *  butte-bench condor that settles over the valley is the valley's. The
   *  latch HOLDS while leap/dash flight carries the body on (a stoop's
   *  wings fold mid-dive): touch-down is wings folded AND feet on ground. */
  touchdown = false;
  /** PACK BOND transition tracker (MonsterDef.bond) — the sheet source only
   *  moves on held/dropped edges, never per frame. */
  bondHeld = false;
  /** THE PACK LAYER's DRAWN BOND (engine/pack.ts): the living holder whose
   *  mods this body currently wears — recorded by the SAME scan that sets
   *  bondHeld, so the drawn link and the worn buff are one answer and can
   *  never disagree (drawn == tested). Cleared the instant the bond drops.
   *  Co-op: the host ships the holder's id (ActorW.bl) and the client
   *  re-points this at its own pooled shell, so both halves derive the
   *  identical link list over live, interpolated positions. */
  bondFrom?: Actor;
  /** THE NERVE (engine/pack.ts) — MoraleSpec's binary break as a continuous
   *  0..1 reading: 1 steady, 0 breaking. Stamped by updateMorale from the
   *  SAME terms the break decision evaluates (the aiFoeCastSec precedent),
   *  so a craven's collapsing posture can never drift from its courage.
   *  1 for every body that authors no morale — the brave default. */
  aiNerve = 1;
  /** THE PACK AGGREGATE (engine/pack.ts): this body's squad read — living
   *  kin in earshot and the squad's MEAN drives (what DriveSpec.share was
   *  already producing invisibly). Refreshed on World.updatePack's cadence,
   *  shared by reference across a squad's members (one fold, not N). */
  packAgg?: PackAggregate;
  /** THE WARDEN'S COURT (engine/pack.ts): how many living bodies this one
   *  currently empowers — folded by the pack sweep from the SAME bondFrom
   *  records the links draw, so the warden's own tell and its drawn court
   *  can never report different numbers. */
  wardCount = 0;
  /** THE WARD'S read (MoraleSpec.wardTo): guardian proximity, 1 at her
   *  flank → 0 with none in reach. Stamped by the pack sweep. */
  wardNear = 0;
  /** THE BROOD (engine/pack.ts): how many warded bodies are huddled at THIS
   *  one right now — the guardian's half of wardNear, folded in the same
   *  pass. What lets a matriarch KNOW she is standing over her young, so
   *  "the adult defends them" is a rule she can act on rather than a claim
   *  the design doc makes about her. */
  broodNear = 0;
  /** ROLLED YOUNG (MonsterDef.juvenileBelow): this body came up under the
   *  juvenile cut at spawn and took juvenileBrain. The flag the matriarch's
   *  rules and the den's tells both read — before it, "juvenile" was a
   *  brain swap nothing could ever ask about again. */
  juvenile = false;
  /** Captured body scale: the original variance roll, before rarity/owner size.
   * Companions persist it so restoration rebuilds the same size-derived stats. */
  spawnScale?: number;
  /** PHASE-WORN MODS transition tracker (MonsterDef.nocturne) — the sheet
   *  source only moves when the day wheel crosses the def's hours. */
  nocturneHeld = false;
  /** GROUND-WORN MODS transition tracker (MonsterDef.rooted) — the third
   *  member of the conditional-mod family: bond asks WHO is near, nocturne
   *  asks WHAT HOUR it is, rooted asks WHERE THIS BODY STANDS. Edge-
   *  triggered at the same chokepoint; `rootedOffAt` stamps when the body
   *  first stepped off its claim, so the spec's grace can ride the creep
   *  rim's own breathing without flickering the sheet. */
  rootedHeld = false;
  rootedOffAt = 0;
  /** The def's ground-claim spec, stamped at spawn so the mitigation
   *  chokepoint can arm `uprooter` without a registry lookup in the hot
   *  damage path (the wake/volatile stamping idiom). Presence IS the
   *  gate: a body with no claim can never read as uprooted. */
  rootedSpec?: RootedSpec;
  /** THE RESERVE FABRIC (engine/reserves.ts): live pools by id, minted at
   *  spawn from MonsterDef.reserves. Undefined = no reserves, and every
   *  sweep / cast gate / slayer read short-circuits (null-cost on the
   *  reserveless roster). */
  reserves?: Map<string, ReserveState>;
  /** The def's reserve rows, stamped beside the live pools (the rootedSpec
   *  idiom) so canUse, the useSkill spend and the sweep all read the specs
   *  without a registry lookup in hot paths — and so a minted/possessed
   *  body carries its economy wherever it came from. */
  reserveSpecs?: ReserveSpec[];
  /** Next reserve sweep (world clock) + the shared travel odometer anchor
   *  (`drainPerUnit` — the body-wake law: displacement is displacement,
   *  however it happened). */
  reserveNextAt = 0;
  reserveLastAt = 0;
  reservePrev?: Vec2;
  /** Accumulated displacement since the last charged sweep (the odometer
   *  BANKS every frame's delta so the cadence drops none of the journey —
   *  charging only the sweep-frame's delta would let a leaker sprint for
   *  free between beats). */
  reserveOdo = 0;
  /** IS THIS BODY SPENT? — true while ANY of its reserves sits at/below
   *  its spentAt threshold or holds an open vent window. Stamped by the
   *  reserve sweep and read by THREE consumers off this one boolean (the
   *  slayer lane's `spentbane`, the `spent` tell source, AICondition) so
   *  the punished body, the drawn body and the decided body are one. */
  spent = false;
  /** NO BOUNTY: this body was CONJURED mid-fight (an enemy's summon verb,
   *  summon delivery, brood hatch, split, spew) — killing it pays no xp, no
   *  drops, no orbs. The summoner is the prize; its spawn is just weather.
   *  Closes the leave-the-summoner-alive farming exploit. */
  noBounty = false;
  /** THE CLUTCH FABRIC (engine/clutch.ts): the id of the caster whose
   *  `birth` effect minted this body — the live-children census behind THE
   *  CLUTCH CAP (enemy lane only; player births ride the minion roster's
   *  own owner/sourceSkillId law instead). A numeric id on purpose: never
   *  an Actor ref (a dead mother must not be kept alive by her brood, and
   *  ownerless children keep co-op party scaling). Transient — mid-fight
   *  births are never zone-memory citizens. */
  bornOf?: number;
  /** What this body's mother's death does to it (BirthEffect.orphan,
   *  stamped at birth — "it depends on the mother": per-spec data). Absent
   *  = persist. Applied by World.clutchOnDeath. */
  orphanFate?: import('./clutch').OrphanFate;
  /** The mother's LIVE LITTER count (the 'clutch' tell source's stamp —
   *  restamped by birthAt and the death seam off the same bornOf census
   *  the cap reads, so the drawn crate and the tested cap are one). */
  clutchLive?: number;
  /** THE EGG (BirthEffect.incubate): this body is a laid vessel — at `at`
   *  it bursts and `fx` births as the egg's own brood (World.updateClutch;
   *  a broken egg simply never fires). */
  eggHatch?: { at: number; fx: import('./clutch').BirthEffect };
  /** LIVE BURROW (the {do:'burrow'} verb): submerge → travel underground as
   *  a dust line → telegraphed EMERGENCE hit. Untargetable throughout. */
  burrow?: {
    phase: 'submerge' | 'travel' | 'emerge';
    t: number;
    to: { x: number; y: number };
    speed: number;
    damageFrac: number;
    emergeRadius: number;
    dustAcc: number;
    color: string;
    start?: import('../data/monsterEntrances').BurrowSurface;
    end?: import('../data/monsterEntrances').BurrowSurface;
  };
  /** World-clock stamp of this body's creation — the renderer's spawn-in
   *  scale-up reads it (mid-play arrivals only; zone-load population is
   *  exempted against the zone's own entry stamp). */
  spawnedAt = -1;

  // Minion lifecycle
  /** Seconds until natural expiry (0 = permanent until killed). */
  lifespan = 0;
  /** Cannot be damaged (hits report immune). */
  private baseInvulnerable = false;
  get invulnerable(): boolean { return this.baseInvulnerable || this.sheet.get('damageImmunity') > 0; }
  set invulnerable(value: boolean) { this.baseInvulnerable = value; }
  /** Cannot be hit or targeted — projectiles pass through, AI ignores it. */
  untargetable = false;
  /** Floats over fall hazards: void/chasm 'fall' recovery is SKIPPED (no fall damage,
   *  no eject) — so a knockback can't shove this actor into the void for a free kill.
   *  Pathing still treats void as non-walkable, so it naturally keeps off the pits. */
  levitates = false;
  /** Which skill summoned this minion (caps are per-skill, not per-monster). */
  sourceSkillId?: string;
  /** The summoning instance, kept for persistent respawns. */
  garden?: import('./gardenInscriptions').ObjectGarden;
  gardenPaint?: import('./gardenInscriptions').GardenPaint;
  stageRate = 1;
  reverseStages = false;
  stageEffect = 1;
  summonInst?: SkillInstance;
  summonArtState?: SummonArtState;
  remoteSummonArts?: Record<string, SummonArtView>;
  summonArtAnchor?: true;
  summonArtContracts = new Map<SkillInstance, SummonArtContract>();
  /** Summon-pact provenance, never inferred from a monster or skill name. */
  summonPactReward?: string;
  summonPactTemporary?: boolean;
  summonPactDeathCause?: 'slain' | 'expire';
  summonPactParts?: string[];
  transmutation?: import('./minionTransmutation').TransmutationState;
  summonEscort?: { distance: number };
  /** The channel formation controller owns movement and firing for this body. */
  channelFormation?: true;
  summonOffspring?: boolean; // temporary heirs do not occupy or respawn contract slots
  cohortState?: CohortState;
  cohortMarks = new Map<SkillInstance, CohortMark>();
  spectralVeil?: { color: string; alpha: number };
  summonDeathActions?: import('./brain').AIAction[];
  summonShell?: SummonShellSpec;
  summonShells?: Set<Actor>; // attached defenders; absent on ordinary actors
  /** Max mana this minion's contract reserves on its owner. */
  manaReserved = 0;
  /** Total max mana locked out by persistent minions and toggled auras. */
  reservedMana = 0;

  /** Optical face and current captive, shared with the renderer. */
  glass?: import('./optics').GlassFixture;
  bankSight?: { hit: Vec2; exit: Vec2; origin?: Vec2; approach: Vec2 }[];
  mirror?: import('./optics').MirrorPane;
  mirrorHeldBy?: number;
  mirrorDepth?: number;
  /** Set on deployed constructs; they act via the world. */
  construct?: ConstructState;
  /** Auras currently emanating from this actor. */
  activeAuras = new Map<string, ActiveAura>();
  /** Combo resources (charges) by name. Mutate through gainCharge /
   *  spendCharge so registry personalities (per-charge mods, decay,
   *  drains) stay in sync — raw map writes leave stale sheet sources. */
  charges = new Map<string, number>();
  /** Meta-action payload instances, cached per HOST skill id (a Detonate
   *  minted for Fire Mine's slot; re-minted when the host levels). */
  metaInsts = new Map<string, SkillInstance>();
  /** The DURATION each running cooldown was set with — the HUD's sweep
   *  denominator (an Apotheosis-imposed clock has def.cooldown 0). */
  cooldownTotals = new Map<string, number>();
  rowelWindows = new Map<string, number>();
  rowelReuses = new Set<string>();
  rowelReady(inst: SkillInstance): boolean {
    return this.cooldowns.has(inst.def.id) && this.rowelWindows.has(inst.def.id) && !!socketSpec(inst, 'rowel');
  }
  /** High-water mark of `lifespan` — the denominator for hire-clock bars
   *  (the Amalgam's deterioration sliver). Self-maintained in updateTimers
   *  so no lifespan assignment site needs to remember it. */
  lifespanTotal = 0;

  remainingLifespan(now: number): number {
    const harvestAt = this.construct?.cultivarHarvestAt;
    return harvestAt === undefined ? this.lifespan : Math.max(0, Math.min(this.lifespan, harvestAt - now));
  }
  /** COMMANDED (the order fabric): the standing order this actor is under.
   *  COMMAND_KINDS[kind] (ai.ts, open registry) drives it each AI tick until
   *  fulfilled or expired. Set via ai.ts issueCommand — never by hand, so
   *  receipt reliably drops the current agenda and the order OVERRIDES. */
  aiCommand?: CommandState;
  /** THE STANDING ORDER (engine/companionStances.ts): the command-shaped
   *  conduct this body wears BENEATH every issued order — a bonded beast's
   *  stance. updateAI reads it through the same kind registry as aiCommand,
   *  only while no issued order stands; never expires, never saved (the
   *  keeper's choice is the saved truth — PlayerMeta.stances). */
  standingOrder?: CommandState;
  // --- THE PLY FABRIC (engine/plies.ts) ------------------------------------
  /** Hit-counted durability: plies remaining / the resolved ceiling.
   *  While plies remain, landed hits TEAR ONE PLY and move no life —
   *  magnitude-blind (the Pikmin model); the untouched life pool
   *  underneath stays fully live for DoTs, self-destruction and the
   *  exposed phase. 0/0 = the fabric is off (almost everything). */
  plies = 0;
  pliesMax = 0;
  /** The worn spec (stamped from MonsterDef.plies at mint — floor,
   *  spentStatus; re-derived idempotently by the minion rebake). */
  plySpec?: PlySpec;

  // --- THE THRONG (engine/throng.ts) + THE LATCH (engine/cling.ts) ---------
  /** Native throng cargo and motion. Undefined units means one ordinary body. */
  throngUnits?: number;
  throngCarried?: boolean;
  throngDriven?: boolean;
  throngEnraged?: boolean;
  throngDive?: { x: number; y: number };
  throngEgg?: number;
  throngContact?: Map<number, number>;
  throngContactPos?: { x: number; y: number };
  /** Host-authored roster counts for a co-op client's skill badges. */
  throngRosterHud?: Record<string, number>;
  assaultPreparation?: AssaultPreparation;
  assaultLockedTarget?: { inst: SkillInstance; targetId: number; until: number };
  assaultHud?: { hits: number; progress: number };
  assaultWardCount = 0;
  assaultOrbit = false;
  assaultAura = false;
  assaultFormationStats?: string;
  assaultPlyBreak?: (attacker?: Actor) => void;
  hivecallHud?: { meter: number; remaining?: number; rebirth?: number; rebirthDuration?: number; active?: boolean; ready?: number };
  hiveForm?: { hero: Actor; host: SkillInstance; remaining: number; automatic: boolean; factor: number };
  hiveDeathPlies = 0;
  hiveBroodAt?: number;
  /** World-owned, composable life-wound interceptors; never serialized. */
  lifeDamageInterceptors?: Map<string, (amount: number, event?: import('./damage').LifeWoundEvent) => number>;
  /** An UNCLAIMED THRONG HUSK: the monster kind it belongs to. Husks are
   *  passive/untargetable/invulnerable scenery-actors only an attuned bar
   *  can SEE (throngSightSet) — walking through one claims it into the
   *  matching skill's roster. Cleared on claim (the husk is re-minted as
   *  a real minion). */
  throngWild?: string;
  /** Pocket husks carry their run-long claim key (World.throngClaimed —
   *  the finiteness fact: a claimed pocket seat never re-materializes). */
  throngPocketKey?: string;
  /** Mote husks evaporate at this world-time if never claimed. */
  throngExpiresAt?: number;
  /** THE LATCH: this body's cling temper (stamped from MonsterDef.cling
   *  at mint — any monster can be a clinger). */
  cling?: ClingSpec;
  /** The live ride, when latched (position slaved to the victim's rim;
   *  movement suppressed at the mover; combat runs the normal pipeline). */
  clingTo?: ClingRide;
  /** No re-latch before this world-time (the shake's grace). */
  clingCooldownUntil = 0;
  /** Latch decision throttle (positions slave every tick regardless). */
  clingThinkAt = 0;
  // --- THE GRAB FABRIC (engine/grab.ts) ------------------------------------
  /** The live hold this actor OWNS (holder side — the victim's position is
   *  slaved to grabSeatPos; the pair is 1:1 by law, World.updateGrabs). */
  gripping?: GripHold;
  /** Held BY this actor id (victim side). Movement is replaced (moveActor
   *  refuses and converts intent into struggle); casts refuse except the
   *  reflex lane — flasks are never locked out. */
  heldBy?: number;
  /** No re-seize before this world-time (the break's grace — anti-chain). */
  grabProofUntil = 0;
  /** Victim-side policy override (MonsterDef.grabbable, stamped at mint):
   *  true/false = grabbable/never; a number = struggle-speed tier
   *  (engine/grab.ts grabPolicyOf — undefined falls to the rarity tiers). */
  grabbable?: boolean | number;
  /** CO-OP CLIENT stand-in for the held-meter HUD: [verb label, struggle
   *  0..1] host-computed (snapshot `gb`, the boss-bar idiom). The local
   *  hero reads its own live pair; a client mirror reads this. */
  grabHud?: GrabReadout;
  // --- THE POSSESSION SEAM (engine/possess.ts) -----------------------------
  /** THE RIDE — set on a body a SEAT currently wears (possession or a
   *  shapeshift form). Carries the restoration ledger (prev team/kind),
   *  the guise, the clock, and the husk interrupt terms; World.seatEject
   *  unwinds it whole. seatOf(body) is the control truth — this record is
   *  the policy truth. */
  possession?: PossessRide;
  /** THE VACANCY — set on a seat's HOME body while the seat is away.
   *  updateAI skips vacated bodies outright (a seat's home is seat-driven
   *  or nobody-driven, never brain-driven); the kill path reads it to
   *  snap the seat home before a lethal blow lands (permadeath honesty). */
  vacated?: VacantMark;

  /** A TAMED COMPANION (the Hunter's bond — World.tameCompanion): fights at
   *  its keeper's side like a minion, but DOWNS instead of dying — revived
   *  by a lingering ally seat or its keeper's whistle. Sweep-exempt via its
   *  '__companion:' sourceSkillId marker; released only at the Tracker. */
  companion = false;
  /** BOND UNIT: companions sharing a bondGroup count as ONE held bond (a
   *  future pack of hounds fills one kennel slot together). Solo tames
   *  group under their own actor id; pack-style claims stamp a shared key. */
  bondGroup?: string;
  /** Revive dwell accrued beside this downed companion (any standing, idle
   *  ally seat feeds it — the seat-revive idiom, one accumulator). */
  companionReviveDwell = 0;
  /** Tree-owned kennel slots survive respec without fielding excess pets. */
  companionDormant = false;
  companionReviveRemaining?: number;
  /** THE LIFELINE (borrowed unlife): while set, this actor stands only as
   *  long as the named actor does — World's lifeline sweep UNMAKES it
   *  (quietly: no bounty, drops, bursts, or rattles) the moment its keeper
   *  is dead or gone. Stamped by World.conjurationLifeline at every mint a
   *  player-side NON-SEAT conjurer performs (a spectre'd grave shaman's
   *  risen, a raised broodmother's nests): what it held together lets go
   *  when it falls. Enemy/wild conjurers never stamp it — their risen
   *  outlive the caller. */
  lifelineId?: number;
  /** Last AI tick's RESOLVED obedience tuning (machines can shift it live) —
   *  the command roll reads this so an enraged phase can go deaf to orders. */
  aiObedience?: number;
  /** DEVOURER (the apex economy): the spec stamped at spawn (innate or a
   *  Ravenous Pact graft) and the world clock of the next meal. */
  devour?: { spec: import('./skills').DevourSpec; next: number };
  /** APEX PRESENCE keys this minion currently wears (`presence:<skillId>`
   *  sheet sources) — the world's minion sweep diffs against it. */
  wornPresence?: string[];
  /** IRON WARD: banked incoming damage awaiting its detonation. */
  ironWard?: { stored: number; cap: number; until: number; ratio: number; radius: number; visualColor?: string };
  /** TEMPORAL DEBT (hitEchoFrac): banked landed damage awaiting delayed detonation. */
  echoDebt?: { stored: number; until: number; casterId: number; type: DamageType; aoe: number };
  /** RECENT WOUNDS / TRAUMA ('wounds' gauge): stacks from life hits, costToLife, and traumaCost (capped at 25, decays on recentlyWindow). */
  woundStacks = 0;
  woundDecay = 0;
  addWoundStack(n = 1): void {
    if (n <= 0 || this.dead) return;
    this.woundStacks = Math.min(25, this.woundStacks + n);
    this.woundDecay = this.recentWindowFor();
  }
  /** RECENT MINION DEATHS ('recentMinionDeaths' gauge): rolling ages of own minions
   *  that died within this actor's recentlyWindow (cap 25). */
  recentMinionDeathAges: number[] = [];
  recentMinionDeaths = 0;
  noteMinionDeath(): void {
    if (this.dead) return;
    this.recentMinionDeathAges.push(0);
    if (this.recentMinionDeathAges.length > 25) this.recentMinionDeathAges.shift();
    this.recentMinionDeaths = this.recentMinionDeathAges.length;
    this.refreshConditions();
  }
  /** WRIST-BOUND FOUNT (flaskBlockCharge): 1s ICD timestamp for flask charge on block. */
  flaskBlockReadyAt = 0;
  /** LOADED TEMPEST (highRollShockChain): 0.4s ICD timestamp for high-roll lightning shock chain. */
  highRollChainReadyAt = 0;
  /** KINDLED BONES (minionKindleBurn): remaining seconds of freshly-summoned self-burn. */
  kindledLeft = 0;
  kindledBurnDps = 0;
  /** FUNERAL PYRE BRIDGE: remaining seconds this minion counts as "recently summoned" (owner's recentlyWindow). */
  recentSummonLeft = 0;
  /** EMBER-FED RUPTURE: shared owner-level ICD timestamp across all of this owner's minions. */
  minionPulseReadyAt = 0;
  /** FUNERAL PYRE BRIDGE: 0.25s tether-burn tick accumulator on the owner. */
  pyreTetherTick = 0;
  /** KINETIC INERTIA ('inertia' gauge): stacks (0..20) built by distance moved. */
  inertiaStacks = 0;
  inertiaDist = 0;
  inertiaDecay = 0;
  /** HARMONIC PITCH ('harmony' gauge): stacks (0..10) built by alternating skill families. */
  harmonyStacks = 0;
  harmonyDecay = 0;
  lastHarmonyKey = '';
  /** Tracks last owner harmonyStacks synced into this minion's inherited owner mods. */
  lastOwnerHarmony = -1;
  /** RIVEN FRACTURES (rivenChance / rivenPower): stacking armor & resistance shred on victims (0..12, 5s decay). */
  rivenStacks = 0;
  rivenDecay = 0;
  /** WRIT-BOUND STATE (engine/writs.ts): live count and longest remaining duration of Writs bound to this actor. */
  writCount = 0;
  writRemain = 0;
  writStages = 0;
  writColor = '';
  /** TELLURIC POLARITY STATE (engine/telluric.ts): applier skill provenance, root owner, clash ICD, alternation flip, and Ferric Halo. */
  telluricInst?: SkillInstance;
  telluricOwner?: Actor;
  telluricClashUntil = 0;
  ferricHalo?: {
    until: number;
    tickAt: number;
    radius: number;
    scale: number;
    flatBonus?: Partial<Record<DamageType, number>>;
    alternatePoles?: boolean;
    splinterReadyAt?: number;
    inst: SkillInstance;
  };
  /** CAPARISON STEED STATE (engine/caparisons.ts): stamped on player-bridled war-steeds & howdah-colossi. */
  caparisonSteed?: {
    phase: 'approaching' | 'ridden' | 'companion' | 'leaving';
    heading: number;
    /** Restore this bonded body when its temporary saddle is released. */
    borrowed?: { lifespan: number; total: number; mountPaired: boolean; reins: import('./caparisons').ReinsProfile };
    plated?: boolean;
    caltropDistance?: number;
    spurRemaining?: number;
    speed: number;
    intent?: Vec2;
    lastPos: Vec2;
    hoofDistance: number;
    hoofSide: boolean;
    departureTime?: number;
    inst: SkillInstance;
    bardingShare: number;
    jawAt: number;
    trampleHits: Map<number, number>;
    extraSeats: number;
    outriderId?: string;
    summonUseMult?: number;
    summonFlatBonus?: Partial<Record<DamageType, number>>;
  };
  /** SCALES OF THE SYZYGY (engine/syzygy.ts): live Solar/Lunar pendulum needle in [-100, +100] (0 = Meridian). */
  syzygyNeedle = 0;
  syzygyOverload = 0;
  syzygyStars = 0;
  syzygyStarMana = 0;
  /** Seconds elapsed since this actor last drove the Syzygy pendulum. */
  syzygyIdleFor = 0;
  /** World-time deadline until which Corona/Umbra Syzygy Totality remains active. */
  syzygyTotalityUntil = 0;
  /** Which pole ('solar' | 'lunar') ignited the current or most recent Syzygy Totality. */
  syzygyTotalityPole?: 'solar' | 'lunar';
  /** Alternation toggle for 'alternate' Syzygy arts and Master Escapement (`escapementBridge >= 2`). */
  syzygyEscapementFlip = false;
  /** Armillary Escapement construct alternation state (`construct` actor field). */
  armillaryFlip = false;
  /** Last Syzygy SkillInstance driven by this actor (used for passive decay/Armillary attribution). */
  syzygyLastInst?: SkillInstance;
  /** Pole ('solar' | 'lunar') driven by this actor's most recent Syzygy cast. */
  syzygyLastPole?: 'solar' | 'lunar';
  /** GLASSHOUSES OF THE CULTIVAR (engine/cultivars.ts): world-time ICD for Epiphyte Seed-Coat spore-pod germination. */
  cultivarPodReadyAt = 0;
  /** VESSELS OF THE LEYDEN-AEGIS (engine/leyden.ts): orbiting Leyden Battery charges (`0 .. maxLeydenCharges`). */
  leydenCharges = 0;
  /** Last local resolution, read by this actor's combo seat. */
  leydenAnswer?: { at:number; slot:number; art:string; paid:number; committed:number; complete:boolean; needle:boolean; ink:string };
  leydenRiposte?: { remaining: number; duration: number; inst: SkillInstance };
  remoteRiposte?: { until: number; duration: number };
  /** Dominant element harvested into the orbiting Leyden Battery (`'physical' | 'fire' | 'cold' | 'lightning' | 'chaos'`). */
  leydenElement: import('./leyden').LeydenElement = 'lightning';
  /** Extra potency bonus accrued from catching hostile projectiles or sponging enemy hits (`0 .. LEYDEN_CFG.caughtPotencyCap`). */
  leydenStoredPotency = 0;
  /** Seconds remaining before idle out-of-combat Leyden Charge bleed begins. */
  leydenHoldLeft = 0;
  /** Countdown timer between `-1` idle Leyden Charge bleed steps. */
  leydenDecayTimer = 0;
  /** World-time ICD for incoming hit-sponge Leyden Charge conversion. */
  leydenSpongeReadyAt = 0;
  /** World-time ICD for Galvanic Re-Firer (`leydenBridge & 2`) bonus bolt spend. */
  leydenRefireReadyAt = 0;
  /** Active Spell-Sponge Mantle projectile-catch halo radius while `spell_sponge_ward` holds (`0` when inactive). */
  leydenWardCatchRadius = 0;
  /** SkillInstance attribution for active `spell_sponge_ward` / Leyden battery. */
  leydenLastInst?: SkillInstance;
  addRivenStack(n = 1): void {
    if (n <= 0 || this.dead) return;
    this.rivenStacks = Math.min(12, this.rivenStacks + n);
    this.rivenDecay = 5.0;
  }
  // PASS 10-12 RUNTIME STATE (Spliced Grafts, Elemental Arsenal, Class Masteries)
  /** CHITIN CARAPACE ('molt' gauge, 0..10): hardened on taking/blocking hits; molts at 10. */
  moltStacks = 0;
  moltDecay = 0;
  /** POLYCHROME STRAIN ('prism' gauge, 0..5): distinct damage types dealt within last 6s. */
  prismTimers?: Partial<Record<DamageType, number>>;
  prismCount = 0;
  notePrismType(type: DamageType): void {
    this.prismTimers ??= {};
    this.prismTimers[type] = 6.0;
    let c = 0;
    for (const k in this.prismTimers) if ((this.prismTimers[k as DamageType] ?? 0) > 0) c++;
    this.prismCount = c;
  }
  /** BONE-SHIELD CHARGES ('aegisCharges' gauge, 0..5): banked on block/parry, spent on attack hit. */
  aegisCharges = 0;
  aegisDecay = 0;
  /** OVERLOAD RUNES ('overload' gauge, 0..4): banked on spell cast, discharged by non-spells. */
  overloadStacks = 0;
  overloadDecay = 0;
  /** ABYSSAL TRANCE ('trance' gauge, 0..15): climbs +1/s in trance while draining mana/ES. */
  tranceStacks = 0;
  tranceActive = false;
  tranceTick = 0;
  tranceIdle = 0;
  // PASS 13-14 RUNTIME STATE (Astrolabe Engines & Outer Constellations)
  /** UNDYING OFFERING ('offering' gauge, 0..12): banked on afflicted kills or every 3rd hit vs afflicted elites. */
  offeringStacks = 0;
  offeringDecay = 0;
  offeringBossHits = 0;
  /** STATIC TRANSFERRAL ('staticCharge' gauge, 0..5): banked on non-cooldown attacks, spent on spenders/cooldowns. */
  staticCharges = 0;
  staticDecay = 0;
  staticGainReadyAt = 0;
  /** WRAITH'S REFLEX (evadeSurgeOnHurt): ICD + remaining guaranteed-dodge window (seconds). */
  evadeSurgeReadyAt = 0;
  slipstreamDodgeLeft = 0;
  /** BASTION'S REPRISAL (armorThornsScale): ICD timestamp. */
  armorThornsReadyAt = 0;
  /** TRIUNE TEMPEST (omniElemCascade): ICD timestamp. */
  omniCascadeReadyAt = 0;
  /** TWIN-BLIGHT DOCTRINE (dualAilmentApply): per-target ICD timestamp. */
  dualAilmentReadyAt = 0;
  /** TERMINAL VIRULENCE (ailmentMultiDot): highest applier multi-ailment DoT bonus stamped on this victim. */
  multiDotBonus = 0;
  /** PACT OF THE SCOURGED (fatalPactPower): chaos purge ICD timestamp. */
  fatalPactPurgeReadyAt = 0;
  /** UNDYING MIASMA (plagueWakeDps): movement pulse accumulator. */
  plagueWakeTick = 0;
  /** ASTRAL CANTICLE (astralEchoBuff): buff-extension pulse ICD timestamp. */
  astralEchoReadyAt = 0;
  // PASS 16-17 RUNTIME STATE (Wolcen Gate of Fates Deep-Dive)
  /** Monotonic cast counter so cast-triggered buffs (e.g. Waltzing Smoke) never self-consume on the triggering cast. */
  smokeCastSeq = 0;
  /** VIRTUOSE STANCE (virtuoseStance): active stance ('probing' | 'stalwart') + toggle ICD. */
  virtuoseMode: 'probing' | 'stalwart' = 'probing';
  virtuoseFlipReadyAt = 0;
  /** PUGILIST'S CADENCE ('cadence' gauge, 0..3): landed hits counted toward 4th-hit finisher. */
  cadenceHits = 0;
  cadenceDecay = 0;
  cadenceReadyAt = 0;
  /** SALVATORY COUNTER (salvatoryCounter): block/parry weapon counter ICD. */
  salvatoryReadyAt = 0;
  /** BLESSED SILVER ('silverAmmo' gauge, 0..5): loaded rounds, passive regen timer, per-cast snapshot. */
  silverAmmo = 5;
  silverRegenTick = 0;
  silverShotAmmo: number | null = null;
  silverSpendReadyAt = 0;
  /** WALTZING SMOKE (smokeVeilPower): veil duration, ICD, granting castSeq, and pending ambush-ailment flag. */
  smokeVeilLeft = 0;
  smokeVeilReadyAt = 0;
  smokeVeilCastSeq = -1;
  smokeAmbushPending = false;
  /** ELEMENTARY DESTABILIZATION (elemDestabPower): low-mana cataclysm ICD. */
  elemDestabReadyAt = 0;
  /** OCCULT ESCALATION (occultStackMore): highest applier per-stack DoT bonus stamped on this victim. */
  occultDotBonus = 0;
  /** UNDERTAKER'S HARVEST ('harvest' gauge, 0..8): collected Bile Globe stacks + decay + boss hit counter + globe ICD. */
  harvestStacks = 0;
  harvestDecay = 0;
  harvestBossHits = 0;
  harvestGlobeReadyAt = 0;
  /** BLISTERING EMBRACE (burnDetonatePower): per-target burn detonation ICD timestamp. */
  burnDetonateReadyAt = 0;
  /** LIFE'S FIRST MOVEMENT (equilibriumPower): alternating Attack↔Spell Lure charges (0..3) + decay. */
  lureSpell = 0;
  lureAttack = 0;
  lureDecay = 0;
  /** ACADEMIC FIELDWORK ('trophy' gauge, 0..5): elite/boss Trophy stacks + decay + boss hit counter. */
  trophyStacks = 0;
  trophyDecay = 0;
  trophyBossHits = 0;
  /** WINTRY HAIL (frostRicochet): chilled projectile ricochet ICD. */
  frostRicochetReadyAt = 0;
  /** INTRAVENOUS SPARK ('neuralSurge' gauge, 0..5): crit-stacked surge + decay + ICD. */
  neuralSurgeStacks = 0;
  neuralSurgeDecay = 0;
  neuralSurgeReadyAt = 0;
  /** RESIDUAL ENERGY (residualImprint): spell-to-attack elemental imprint & attack-to-spell kinetic imprint. */
  spellImprint?: { type: DamageType; charges: number; remain: number };
  attackImprint?: { charges: number; remain: number };
  /** ESSENTIAL MEASURE (plagueDiffPower): per-target corrosive diffusion ICD. */
  plagueDiffReadyAt = 0;
  /** DAWN CONSECRATION (dawnConsecrate): flag raised on real heal / Ward gain + 3.5s ICD. */
  dawnConsecratePending = false;
  dawnConsecrateReadyAt = 0;
  /** CHRONO-SIPHON (chronoSiphon): hit cooldown-shave ICD. */
  chronoSiphonReadyAt = 0;
  // PASS 18-19 RUNTIME STATE (Voidling Bound Perks Deep-Dive)
  /** RIME COCOON (cryoCocoonPower): remaining invulnerable ice stasis seconds + shatter flag + 25s ICD. */
  cryoCocoonLeft = 0;
  cryoCocoonReadyAt = 0;
  cryoCocoonBurstPending = false;
  /** LITHIC SHELLBURST (lithicFissurePower): low-life fissure 12s ICD. */
  lithicFissureReadyAt = 0;
  /** FUELED MOMENTUM ('fueled' gauge, 0..10): kill/elite-hit momentum stacks + decay + boss hit counter. */
  fueledStacks = 0;
  fueledDecay = 0;
  fueledBossHits = 0;
  /** WINDBURN SLIPSTREAM (windburnPower): moving bolt clock + overflow whirlpool 2.5s ICD. */
  windburnTick = 0;
  windburnOverflowReadyAt = 0;
  /** PHASE STASIS (phaseStasisPower): dilation 3.5s ICD + Night Bite 0.5s ICD + victim dilation vulnerability. */
  phaseStasisReadyAt = 0;
  nightBiteReadyAt = 0;
  phaseDilatedLeft = 0;
  phaseDilatedBonus = 0;
  /** TRACTOR TETHERS (tractorTetherPower): 0.6s multi-tether pulse accumulator. */
  tractorTick = 0;
  /** PLASMA DISINTEGRATION (plasmaDisintPower): target-side stacks (0..5), decay, per-target ICD, and 4s defense shred. */
  disintStacks = 0;
  disintDecay = 0;
  disintReadyAt = 0;
  plasmaShredLeft = 0;
  /** SPRING BLOOM (springBloomPower): 5.0s flower scatter ICD. */
  springBloomReadyAt = 0;
  /** LIVING TIDES (livingTidesPower): rooted sanctuary clock + continuous moving voyage timer. */
  livingRootTick = 0;
  voyageTime = 0;
  /** PYROCLASTIC FEAST (burnFeastPower): 3s lava puddle ICD + per-second burn heal budget tracker. */
  lavaPuddleReadyAt = 0;
  burnHealBudget = 0;
  burnHealResetAt = 0;
  /** CARAPACE INTEGRATION ('blockCharges' gauge, 0..4): banked guard charges + decay + 2s cast ICD + pending reflect. */
  blockCharges = 0;
  blockChargeDecay = 0;
  blockIntegrateReadyAt = 0;
  blockReflectPending?: { attacker: Actor; damage: number };
  leydenSpongePending?: { sponged: number; element: import('./leyden').LeydenElement; attacker?: Actor };
  /** CRITICAL DETONATOR ('critCharge' gauge, 0..3): crit charge counter + decay + 0.25s ICD. */
  critChargeCount = 0;
  critChargeDecay = 0;
  // PASS 20-23 & GOLEM DIFFERENTIATION RUNTIME STATE
  /** CRIMSON TITHE (lifeCostToPhys): rolling 4s life-cost bank for added physical damage. */
  bloodCostBank = 0;
  bloodCostDecay = 0;
  /** GOLIATH'S WARD (savageAbsorbPct): 5s ICD after Savage Blow absorption trigger. */
  savageAbsorbReadyAt = 0;
  /** BRACED CADENCE (utilityNextStagger): armed window + 4s ICD for next-hit stagger. */
  bracedStaggerLeft = 0;
  bracedStaggerReadyAt = 0;
  /** KEEN REFLEX (evadeInsightGain): 0.5s ICD on evade insight restore. */
  evadeInsightReadyAt = 0;
  /** RAZOR CLARITY (gaugeThornsReflect): 0.25s ICD on insight/poise thorns reflect. */
  gaugeThornsReadyAt = 0;
  /** ABYSSAL SYPHON (chaosDrainProc): 0.4s ICD on chaos hit drain proc. */
  chaosDrainReadyAt = 0;
  /** MIASMIC BLOOM (dotBloomPower): 0.6s per-target ICD on DoT splash proc. */
  dotBloomReadyAt = 0;
  /** TAGGED LEVEL-SCALING RIDERS (Pass 21): bounded ICDs. */
  tagRiderPhysReadyAt = 0;
  tagRiderLightReadyAt = 0;
  tagRiderColdReadyAt = 0;
  /** CROSS-TAG CADENCE ENGINES (Pass 21): multi-use (up to 2) empowered next-art stacks + expiry. */
  cadGuardMeleeStacks = 0; cadGuardMeleeLeft = 0;
  cadMeleeSpellStacks = 0; cadMeleeSpellLeft = 0;
  cadSpellMeleeStacks = 0; cadSpellMeleeLeft = 0;
  cadProjMoveStacks = 0; cadProjMoveLeft = 0;
  cadCurseChaosStacks = 0; cadCurseChaosLeft = 0;
  cadSongCastStacks = 0; cadSongCastLeft = 0;
  /** PASS 22 SUSTAINED THRESHOLD PULSES: periodic tick accumulators. */
  p22BerserkTick = 0;
  p22OppressTick = 0;
  p22LowEsTick = 0;
  p22BannerTick = 0;
  /** PASS 23 THRESHOLD-CROSSING BURSTS: previous-frame fractions + anti-ping-pong ICDs. */
  prevLifeFrac = 1;
  prevEsFrac = 1;
  prevManaFrac = 1;
  prevPoiseFrac = 1;
  prevInsightFrac = 1;
  dropLifePoiseReadyAt = 0;
  dropLifeBlockReadyAt = 0;
  dropLifeFrenzyReadyAt = 0;
  dropLifeEvadeReadyAt = 0;
  dropInsightReadyAt = 0;
  dropEsReadyAt = 0;
  dropManaReadyAt = 0;
  dropPoiseReadyAt = 0;
  dropLifeRegenReadyAt = 0;
  /** LUCID SNAP (dropInsightBurst): guaranteed-crit stacks for next 2 hits. */
  lucidSnapCrits = 0;
  /** GOLEM & BESPOKE SPECIALIZATIONS: periodic aura clocks, ICDs, barbs, crossfire, and blast-chain state. */
  golemAuraTick = 0;
  golemBloodHealBudget = 0;
  golemBloodHealResetAt = 0;
  golemBoneEdgeScale = 0;
  minionSpecTick = 0;
  skelRiposteReadyAt = 0;
  skelSurroundLastMinionId = -1;
  skelSurroundLastAt = -99;
  skelSurroundReadyAt = 0;
  skelArcherBarbs = 0;
  skelArcherBarbRaw = 0;
  skelArcherBarbUntil = 0;
  skelSpotterReadyAt = 0;
  skelStillTime = 0;
  skelMageWakeReadyAt = 0;
  skelMageWardReadyAt = 0;
  swarmHitCount = 0;
  swarmPopReadyAt = 0;
  swarmHarassStacks = 0;
  beastScentTick = 0;
  beastInterveneReadyAt = 0;
  totemCrossfireSourceId = -1;
  totemCrossfireWasConstruct = false;
  totemCrossfireAt = -99;
  totemCrossfireReadyAt = 0;
  totemRetaliateReadyAt = 0;
  mineChainStacks = 0;
  mineChainLeft = 0;
  deviceSympathyReadyAt = 0;
  /** PASS 24 SHENANIGAN RUNTIME STATE: Avalanche rider flag, Golem bowling/meteor/superheat/reservoir, catapult, hopping totems, wire prism, beast drag/swap. */
  inAvalancheSlide = false;
  frostwallPulseTick = 0;
  stoneBowlReadyAt = 0;
  stoneMeteorReadyAt = 0;
  superheatStacks = 0;
  superheatLeft = 0;
  fireMeltdownReadyAt = 0;
  golemNextHalfReform = false;
  bloodGorgedStacks = 0;
  bloodReservoir = 0;
  bloodRuptureReadyAt = 0;
  skelCatapultReadyAt = 0;
  skelRicochetReadyAt = 0;
  mineKickReadyAt = 0;
  totemHopTick = 0;
  totemVoiceReadyAt = 0;
  wireWinchReadyAt = 0;
  wirePrismTick = 0;
  beastFetchTick = 0;
  beastSwapReadyAt = 0;
  /** PASS 25 WHOLE-STAR OVERHAUL STATE: Juggernaut stride, Shatterglass, Phantom Afterimage, Skyfall, Soul Pact, Slipstream, Chrono-Snap, Adaptive, Aegis, Stance-Dance, Mana Geyser, Crosshair Lock, Vital Overboil, Retinue Rally. */
  juggernautMoveSecs = 0;
  juggernautHitBy = new Map<number, number>();
  shatterglassReadyAt = 0;
  phantomBlinkReadyAt = 0;
  skyfallCastCount = 0;
  soulPactReadyAt = 0;
  slipstreamStacks = 0;
  slipstreamUntil = 0;
  sonicBoomReadyAt = 0;
  unwoundSnapReadyAt = 0;
  buffExpiredSince = false;
  prismExposeReadyAt = 0;
  adaptiveShieldReadyAt = 0;
  aegisBashReadyAt = 0;
  meleeStanceToggle = false;
  manaSurgePool = 0;
  manaSurgeReadyAt = 0;
  crosshairStacks = 0;
  crosshairUntil = 0;
  vitalOverboilTick = 0;
  retinueSurgeReadyAt = 0;
  critChargeReadyAt = 0;
  /** BIO-RECYCLING (recyclePower): 1.5s kill/boss refund ICD + boss hit counter + 2s heat absorption ICD. */
  recycleReadyAt = 0;
  recycleBossHits = 0;
  heatAbsorbReadyAt = 0;
  /** CORROSIVE DISSOLUTION (poisonMeltPower): victim-side highest applier per-poison-stack melt rate. */
  poisonMeltPerStack = 0;
  /** PYLON RESONANCE (pylonResonancePower): 0.5s proximity regen clock + 3s movement overcharge ICD. */
  pylonSyncTick = 0;
  pylonOverchargeReadyAt = 0;
  /** POWER EXTRACTOR (energyExtractPower): 2s Power Blob drop ICD + boss hit counter. */
  powerBlobReadyAt = 0;
  powerBlobBossHits = 0;
  /** SYNAPTIC LATTICE: tagged target IDs (max 4) -> expiry timestamp. */
  synapticTags?: Map<number, number>;
  /** ABYSSAL ADAPTATION: per-caster consecutive hit stacks on this target. */
  attritionByCaster?: Map<number, { stacks: number; decay: number }>;
  /** CROSS-SPLICE ICD: timestamp until next cross-splice on this target. */
  spliceReadyAt = 0;
  /** LOW-LIFE FISSION: one-time flag on non-persistent minions so each minion splits at most once. */
  splitDone = false;
  /** GILDED PROC AMPLIFY ICD timestamp. */
  goldenProcReadyAt = 0;
  /** ROLLING CONTACT TRAMPLE: per-target next-hit timestamp map. */
  trampleCd?: Map<number, number>;
  /** FERAL DRAUGHT: kills remaining to avoid hangover when Feral Draught expires. */
  beastKillsLeft = 0;
  beastActive = false;
  /** WICKER DECOY ICD timestamp. */
  decoyReadyAt = 0;
  /** CHANNEL-BORN VOLATILE EFFIGY spawn accumulator. */
  effigyTimer = 0;
  /** SQUALL CLOUD ICD timestamp. */
  squallReadyAt = 0;
  /** REACTIVE 5s DAMAGE-TAKEN RING (recentDmgHeal) + ICD timestamp. */
  recentDmgRing?: { time: number; amount: number }[];
  recentDmgHealReadyAt = 0;
  /** PENANCE VOW (karmaReflect): marked nemesis target ID + expiry + re-mark ICD. */
  karmaMark?: { targetId: number; until: number };
  karmaMarkReadyAt = 0;
  /** GALE-FLURRY (windfuryChance) ICD timestamp. */
  windfuryReadyAt = 0;
  /** FATE'S LOTS (fateDiceBonus) ICD timestamp. */
  fateDiceReadyAt = 0;
  /** RUPTURE SEED: active timed seed on this victim + re-seed ICD. */
  ruptureSeed?: { casterId: number; damage: number; until: number; dmgTaken: number; threshold: number };
  ruptureSeedReadyAt = 0;
  /** SOLSTICE PENDULUM: Solar (fire/physical) and Lunar (cold/lightning) cast counters. */
  solarCount = 0;
  lunarCount = 0;
  /** PHOENIX BLINK: departure position & hit flag during current movement cast. */
  phoenixDepartPos?: Vec2;
  phoenixDepartHit = false;
  /** Host-resolved bank presentation on render-only peers; no damage authority. */
  selfBankCues?: import('./skillSelfVisual').SelfBankCue[];
  presenceBadge?: import('../data/skillPresenceVisuals').PresenceBadge;
  /** Charge bookkeeping: seconds since last gain (decay clock), the
   *  fractional decay/drain accumulator, the per-second tap accumulator,
   *  and an active drain rate (Bloodlust's one-way burn). */
  private chargeState = new Map<string, { idle: number; acc: number; tick: number; drain?: number; gainBase?:number; gainSkillId?:string }>();
  private chargeRegenTick = 0;
  /** Internal fast-skip flag for `stepMagicPackMechanics` cleanup on non-magic-pack actors. */
  magicPackTouched = false;
  clearTreeChargeClocks(inst: SkillInstance): void {
    for (const key of this.chargeState.keys()) if (key.startsWith('treeTap:' + inst.def.id + ':')) this.chargeState.delete(key);
  }
  /** Last charge count synced into the sheet, per charge (skip no-op syncs
   *  — setSource clears the stat cache, so sync only on real change). */
  private chargeModCount = new Map<string, number>();
  /** Shared summon-cap group this minion counts against (golems). */
  sourcePoolGroup?: string;
  /** Enemies prefer taunting actors over other targets (decoys). */
  taunt = false;
  /** Gate constructs: actor id of the paired gate. */
  gateLink?: number;
  /** Statuses that expired naturally this frame (world handles ruptures). */
  expiredStatuses: ActiveStatus[] = [];
  /** Undying Loyalty: seconds of unlife granted after a lethal blow. */
  undyingTime = 0;
  undyingSpent = false;
  /** ATTUNEMENT progress per DoodadAttunementDef id (seconds stood near a
   *  resonant doodad; resets out of range). Transient — never serialized. */
  attuneProgress?: Record<string, number>;
  /** TERRAFORM growth countdowns per TerraformDef id. Transient. */
  terraformCd?: Record<string, number>;

  dead = false;
  /** Inside `World.kill`, before `dead` lands: see THE ONE DEATH there. */
  dying = false;

  /** This actor's index in world.actors at the last actor-grid build — the
   *  order-stability handle for spatial queries (see engine/actorGrid.ts).
   *  Transient bookkeeping, never serialized. */
  gridSeq = 0;

  constructor(name: string, team: Team, pos: Vec2) {
    this.name = name;
    this.team = team;
    this.pos = vec(pos.x, pos.y);
    this.life = 1;
    this.mana = 1;
    this.sheet.setGauges([['level', 1]]);
  }

  maxLife(): number { return this.sheet.get('life'); }
  maxMana(): number { return this.sheet.get('mana'); }
  maxEs(): number { return this.sheet.get('energyShield'); }
  maxPoise(): number {
    if (this.casting?.resolvedPoiseCap !== undefined) return this.casting.resolvedPoiseCap;
    // The held stance's kit counts (Unyielding Stance's 'guarding' grant).
    const sc = this.stanceRead();
    return this.sheet.get('poise', sc?.tags, sc?.extra);
  }
  maxInsight(): number { return this.sheet.get('insight'); }
  maxEndurance(): number { return this.sheet.get('endurance'); }

  /** Regeneration before diversion, banking and healing modifiers. */
  basePoolRegen(pool: 'life' | 'mana', capacity = pool === 'life' ? this.maxLife() : this.availableMaxMana()): number {
    return pool === 'life'
      ? this.sheet.get('lifeRegen') + this.sheet.get('lifeRegenPct') * capacity
      : this.sheet.get('manaRegen') + this.sheet.get('manaRegenPct') * capacity;
  }

  /** FORTIFY: bank endurance (the pool's real refill — proc payloads and
   *  skill effects call this). Capped at max; a 0-max sheet banks nothing. */
  gainEndurance(amount: number): number {
    if (amount <= 0 || this.dead) return 0;
    const max = this.maxEndurance();
    const before = this.endurance;
    this.endurance = Math.min(max, this.endurance + amount);
    return this.endurance - before;
  }

  /** The insight VELOCITY TAPER: 1 while moving (within the grace window),
   *  easing to 0 over the insightTaper stat's seconds once planted. Dashes,
   *  leaps, and live knockback all count as motion (they zero idleFor), so
   *  the momentum window survives a dodge-roll through the pack.
   *  THE INVERSION (insightInversion, 0..1): a CONTINUOUS blend toward the
   *  opposite reading — stillness ramps momentum IN over the (deliberately
   *  longer) insightStillTaper stat's seconds, and motion reads as 0. At 1
   *  the curves swap outright (the rooted duelist: plant, settle, trade);
   *  between, both flows contribute their share — a dial, not a flag, so
   *  half-inverted hybrids and "inverted while guarding" conditionals are
   *  all ordinary modifiers. Refill rides this same value (updateTimers),
   *  so an inverted pool genuinely FILLS while planted. */
  insightMomentum(): number {
    // SAP (the insightSap stat, worn as ordinary status mods — chill 0.4,
    // frozen/stunned 1): a bound body reads NOTHING. Multiplies the final
    // blend so motion and rooted stillness are hobbled alike, and since
    // the refill rides this same value, a frozen pool also stops filling.
    const sap = Math.min(1, this.sheet.get('insightSap'));
    if (sap >= 1) return 0;
    const idle = this.idleFor - DEFENSE_CFG.insight.graceWindow;
    const moving = idle <= 0 ? 1
      : Math.max(0, 1 - idle / Math.max(0.1, this.sheet.get('insightTaper')));
    const inv = Math.min(1, this.sheet.get('insightInversion'));
    if (inv <= 0) return moving * (1 - sap);
    const still = idle <= 0 ? 0
      : Math.min(1, idle / Math.max(0.1, this.sheet.get('insightStillTaper')));
    return (moving * (1 - inv) + still * inv) * (1 - sap);
  }

  /** Drain the poise bar (damage.ts mitigation + any future data source).
   *  A BROKEN bar is INERT: the drain is a no-op (recovery can be neither
   *  damaged nor delayed) — it only re-marks combat for the calm gate.
   *  Rungs of DEFENSE_CFG.poise.brackets the drain carries the bar through
   *  raise 'poiseBracket' events; at the bottom the bar BREAKS — the break
   *  status (DEFENSE_CFG.poise.breakStatus) lands, the benefits lapse, and
   *  poiseRegenDelay is stamped ONCE (the recovery countdown; updateTimers
   *  owns the climb and the re-arm).
   *  The BREAKER's sunderDuration stat stretches the Sundered they inflict
   *  (the poise-breaker specialization dial); their effectDuration does
   *  not — sunder is its own investment, not a free rider.
   *  Returns true only on the breaking drain (for the world's fanfare). */
  damagePoise(amount: number, breaker?: Actor, tags?: Set<SkillTag>, extra?: readonly Modifier[]): boolean {
    const max = this.maxPoise();
    if (amount <= 0 || max <= 0) return false;
    this.poiseCalm = 0;
    if (this.poiseBroken) return false;
    const before = this.poise;
    this.poise = Math.max(0, this.poise - amount);
    for (const frac of DEFENSE_CFG.poise.brackets) {
      const rung = max * frac;
      if (before > rung && this.poise <= rung) this.poiseBracketHits.push(frac);
    }
    if (this.poise <= 0 && before > 0) {
      this.poiseBroken = true;
      this.poiseJustBroke = true;
      this.poiseDelay = this.sheet.get('poiseRegenDelay');
      const bs = DEFENSE_CFG.poise.breakStatus;
      if (bs && STATUS_DEFS[bs]) {
        const durScale = breaker ? breaker.sheet.get('sunderDuration', tags, extra) : 1;
        this.applyStatus(bs, 0, durScale, breaker?.name ?? 'Poise Break');
      }
      return true;
    }
    return false;
  }

  /** THE one gate for explicit poise gains (poiseOnHit, restores, proc
   *  payloads): capped at max × (1 + poiseOvercharge) — an un-invested
   *  bearer simply caps at max. Gains flow even while BROKEN (they speed
   *  the recovery climb; updateTimers still owns the re-arm check, so a
   *  fed bar re-arms sooner rather than instantly). Natural recovery never
   *  routes through here — only deliberate, sourced gains may overcharge. */
  gainPoise(amount: number): number {
    if (amount <= 0 || this.dead) return 0;
    const max = this.maxPoise();
    if (max <= 0) return 0;
    const cap = max * (1 + this.sheet.get('poiseOvercharge'));
    const before = this.poise;
    this.poise = Math.min(cap, this.poise + amount);
    return this.poise - before;
  }

  /** THE one gate for energy shield GAINS (on-hit/leech, restores, proc
   *  payloads, the lifeRegenToEs trickle — everything except the recharge
   *  itself, which updateTimers owns): caps at max and flags the esFilled
   *  seam when a gain tops the pool off. Spends (esToMana) don't come
   *  through here — they are withdrawals, not gains. */
  gainEs(amount: number): number {
    if (amount <= 0 || this.dead) return 0;
    const max = this.maxEs();
    if (max <= 0) return 0;
    const before = this.es;
    this.es = Math.min(max, this.es + amount);
    if (before < max - 0.001 && this.es >= max - 0.001) this.esJustFilled = true;
    return this.es - before;
  }

  /** The one WEIGHT read (pushes, crowd separation): the weight stat,
   *  anchored by CURRENT unbroken poise (DEFENSE_CFG.weight.perPoise) — a
   *  poised colossus holds its ground; break the bar and it moves. */
  effectiveWeight(): number {
    let w = this.sheet.get('weight');
    if (this.bracedForStrike()) w *= 2;
    if (this.poise > 0 && !this.poiseBroken) {
      w *= 1 + this.poise * DEFENSE_CFG.weight.perPoise;
    }
    const ob = this.statuses.find(s => s.id === 'off_balance' && s.stacks > 0);
    if (ob) {
      const sap = Math.min(0.48, 0.30 * (ob.power ?? 1));
      w *= Math.pow(1 - sap, ob.stacks);
    }
    return Math.max(DEFENSE_CFG.weight.min, w);
  }

  bracedForStrike(): boolean {
    return !!this.casting && !!socketSpec(this.casting.inst, 'castBallast');
  }

  /** Optional runtime observer of actual landed healing, including silent
   * regeneration and full refills. Used for ordered wound attribution; never serialized. */
  onLifeHealed?: (amount: number, silent: boolean) => void;
  /** Actual life spent by costs/conduits; reservations and borrowed debt are not wounds. */
  onLifeSpent?: (amount: number) => void;

  /** THE one gate every life heal flows through: scaled by the healTaken
   *  stat (seared wounds halve it — a status is all it takes) and capped
   *  at the life CEILING (overdrive debt borrows the top of the pool).
   *  Returns what actually landed. */
  healBy(amount: number, silent = false): number {
    if (amount <= 0 || this.dead) return 0;
    const before = this.life;
    // A LIFE SEAL (Mortis Seal) locks the top of the pool below even the
    // ceiling: heals pour against the seal and spill away.
    const cap = this.lifeSealAt !== undefined
      ? Math.min(this.lifeCeiling(), this.lifeSealAt)
      : this.lifeCeiling();
    const scaled = amount * this.sheet.get('healTaken');
    this.life = Math.min(cap, this.life + scaled);
    const landed = this.life - before;
    // COVENANT OF DAWN (overhealToWard): excess healing past full life overflows into Ward.
    const overheal = Math.max(0, scaled - landed);
    if (overheal > 0) {
      const otw = this.sheet.get('overhealToWard');
      if (otw > 0) this.gainWard(overheal * otw);
    }
    if (landed > 0) {
      SIM_TAP.current?.onHeal?.(this, landed);
      this.onLifeHealed?.(landed, silent);
      // THE RECENCY LEDGER + the 'heal' trigger's event — for REAL heals
      // only: passive regeneration pours silently (a body that never
      // stops regenerating is not 'recently healed', and the heal trigger
      // must never be a free metronome).
      if (!silent) {
        this.noteRecent('heal');
        this.healedSince += landed;
        if (this.sheet.get('dawnConsecrate') > 0) this.dawnConsecratePending = true;
      }
    }
    return landed;
  }

  /** THE one gate ward flows through: × the wardGain stat (and Tidal Pendulum
   *  when active). The pool is uncapped — its decay above wardThreshold is the cap. */
  gainWard(amount: number, silent = false): number {
    if (amount <= 0 || this.dead) return 0;
    let mult = this.sheet.get('wardGain');
    if (this.tidalSwings > 0) {
      const tpp = this.sheet.get('tidalPendulumPower');
      if (tpp > 0) mult *= 1 + 0.5 * tpp * this.tidalSwings;
    }
    const gained = amount * mult;
    this.ward += gained;
    if (!silent && gained > 0.5 && this.sheet.get('dawnConsecrate') > 0) this.dawnConsecratePending = true;
    return gained;
  }

  /** Sample current Mana ratio for High-Tide (>=75%) <-> Low-Tide (<=35%) pendulum crossings. */
  sampleTidalMana(): void {
    if (this.dead) return;
    const maxM = this.availableMaxMana();
    if (maxM <= 0) return;
    if (this.sheet.get('tidalPendulumPower') <= 0 && !this.gaugeReferenced('tidalSwings')) return;
    const mFrac = this.mana / maxM;
    const nextPole: -1 | 0 | 1 = mFrac >= 0.75 ? 1 : mFrac <= 0.35 ? -1 : 0;
    if (nextPole === 0) return;
    if (this.manaTidePole !== 0 && this.manaTidePole !== nextPole) {
      this.tidalSwings = Math.min(6, this.tidalSwings + 1);
      this.tidalDecay = 8.0;
      this.tidalSwingPending = nextPole;
    }
    this.manaTidePole = nextPole;
  }

  /** STAGGER (staggerFrac / Mortis Seal / the monk-stagger toggle): bank
   *  post-mitigation life damage to drain over the staggerWindow stat's
   *  span instead of landing at once. The
   *  drain rate re-levels so stacked wounds still clear on schedule. */
  staggerDamage(amount: number): void {
    if (amount <= 0) return;
    const s = (this.stagger ??= { amount: 0, perSec: 0 });
    s.amount += amount;
    s.perSec = s.amount / this.sheet.get('staggerWindow');
  }

  /** Full restoration bypasses healing modifiers, as it always has; observers
   * still consume old wound credit so a refill cannot be healed a second time. */
  refillLife(): void {
    const before = this.life;
    this.life = this.maxLife();
    if (this.life > before) this.onLifeHealed?.(this.life - before, true);
  }

  fillResources(): void {
    this.refillLife();
    this.mana = this.maxMana();
    this.es = this.maxEs();
    this.poise = this.maxPoise();
    this.insight = this.maxInsight();
    this.endurance = this.maxEndurance();
    this.poiseBroken = false;
    this.poiseDelay = 0;
    this.poiseCalm = 0;
    this.esDelay = 0;
    this.esRecharging = false;
  }

  isMinion(): boolean { return !!this.owner; }

  /** True when this actor sits anywhere under `lord`'s ownership chain — a
   *  raised zombie answers the summoner who raised its raiser (commands,
   *  court-wide sweeps). Loop-guarded; direct minions are hop one. */
  ownedBy(lord: Actor): boolean {
    let r: Actor | undefined = this.owner;
    for (let hops = 0; r && hops < 8; hops++) {
      if (r === lord) return true;
      r = r.owner;
    }
    return false;
  }

  /** Book threat against an enemy (the chart decays in the AI tick). */
  addThreat(id: number, amount: number): void {
    if (amount <= 0) return;
    this.threat.set(id, (this.threat.get(id) ?? 0) + amount);
  }

  /** A controllable hero seat (local player, co-op ally). Distinct from minions
   *  (owned) and mercenaries — used by the party UI and the dead-sweep. */
  isPlayerKind(): boolean { return this.kind === 'player'; }

  isStunned(): boolean {
    return this.mirrorHeldBy !== undefined || this.statuses.some(s => STATUS_DEFS[s.id]?.hardCC);
  }

  /** Wearing any PANIC status (StatusDef.panic — the fear CC class)?
   *  AI bodies rout while this holds; players wear only the mods. */
  isPanicked(): boolean {
    return this.statuses.some(s => STATUS_DEFS[s.id]?.panic);
  }

  /** Wearing any PRESS status (StatusDef.neverRetreats — the zombie lean)?
   *  The retreat gate refuses while this holds; players are never gated. */
  neverRetreats(): boolean {
    return this.statuses.some(s => STATUS_DEFS[s.id]?.neverRetreats);
  }

  /** The shortest worn FICKLE window (StatusDef.fickleSpan — the adrenal
   *  temper), or undefined. The attention-span fold reads it beside the
   *  brain's authored span; shortest window wins there. */
  fickleSpan(): [number, number] | undefined {
    let best: [number, number] | undefined;
    for (const s of this.statuses) {
      const f = STATUS_DEFS[s.id]?.fickleSpan;
      if (f && (!best || f[0] + f[1] < best[0] + best[1])) best = f;
    }
    return best;
  }

  /** Holding a guard stance right now? */
  isGuarding(): boolean { return this.casting?.mode === 'guard'; }

  /** Channeling in any form (channels and guard stances both count). */
  isChanneling(): boolean {
    return this.casting?.mode === 'channel' || this.casting?.mode === 'guard';
  }

  /** The held stance's read context — while a channel/guard holds, its
   *  instance mods (innate rows, leveling, sockets) join the holder's OWN
   *  reads at the consuming sites (movement, poise, block, retaliation,
   *  the damage fold). Def-row grants live on the skill instance, never
   *  on the sheet, so a bare read cannot see a 'guarding'-scoped mod.
   *  Null when no stance holds. */
  stanceRead(): { tags: ReadonlySet<SkillTag>; extra: Modifier[] } | null {
    if (!this.isChanneling() || this.casting?.renderOnly) return null;
    const inst = this.casting!.inst;
    return { tags: skillContextTags(inst), extra: instanceMods(inst) };
  }

  canAct(): boolean {
    return !this.dead && this.useLock <= 0 && !this.isStunned()
      && !this.dash && !this.casting;
  }

  /** At REST in the action sense — NOTHING is occurring to or through this
   *  body: no cast bar / channel / guard resolving, no dash or knockback
   *  still in flight, no post-use lockout ticking, not hard-CC'd, not in
   *  anything's grip. THE DWELL LAW reads this (World.seatIdle): a dwell may
   *  only BUILD while the body is truly idle, so a cast that outlives its
   *  button press — a long wind-up, a held channel, a leap mid-air — can
   *  never overlap a dwell trigger. Distinct from canAct(): that asks "may
   *  an action START"; this asks "is any action (or interruption) STILL
   *  RUNNING". */
  isQuiescent(): boolean {
    return !this.casting && !this.dash && !this.caromRun && !this.push && this.useLock <= 0
      && !this.isStunned() && this.heldBy === undefined;
  }

  /** Apply an attribute spread as the 'attributes' modifier source. */
  attributeValues?: Attributes;
  bequestSignature?: string;
  pocketGrantSignature?: string;
  setAttributes(attrs: Attributes): void {
    this.attributeValues = { ...attrs };
    this.sheet.setSource('attributes', attributeModifiers(attrs));
  }

  /** `chainDepth`: proc links behind this application (0 = real play) —
   *  the buffGain event carries it so buff→buff chains obey depth rules.
   *  `tags`: the granting skill's tags, when one drove the grant — the
   *  sympathy fabric's flask/tag filters read them off the event. */
  addBuff(def: BuffEffect, durationScale = 1, chainDepth = 0, tags?: SkillTag[]): void {
    // Every application — fresh, stacking, or refresh — counts as GAINING
    // the buff (the buffGain trigger's event).
    if (this.gainEvents.length < 64) {
      this.gainEvents.push({ kind: 'buff', id: def.id, depth: chainDepth, buff: def, tags });
    }
    const existing = this.buffs.get(def.id);
    const duration = def.duration * durationScale;
    const grant = def.stacksOnApply ?? 1;
    // INDEPENDENT stack clocks (Deep Carve): each application ADDS a stack
    // on its own timer — nothing refreshes; old cuts close as new ones open.
    if (def.stackTimers === 'independent' && (def.maxStacks ?? 1) > 1) {
      const buff: ActiveBuff = existing ?? { def, remaining: 0, stacks: 0, expiries: [] as number[] };
      buff.expiries ??= [];
      for (let i = 0; i < grant && buff.expiries.length < (def.maxStacks ?? 1); i++) {
        if (duration >= buff.remaining) buff.duration = duration;
        buff.expiries.push(duration);
      }
      buff.stacks = buff.expiries.length;
      buff.remaining = Math.max(...buff.expiries);
      this.buffs.set(def.id, buff);
      this.syncBuffSource(def.id);
      return;
    }
    if (existing) existing.duration = duration;
    if (existing && (def.maxStacks ?? 1) > 1) {
      existing.stacks = Math.min(def.maxStacks ?? 1, existing.stacks + grant);
      existing.remaining = duration;
      existing.def = def; // dynamic-value buffs re-price on refresh
      this.buffs.set(def.id, existing);
    } else if (existing) {
      existing.remaining = duration;
      // DYNAMIC-VALUE refresh (Echoing Might): the newest application's
      // def replaces the old, so computed mod values re-price each grant.
      existing.def = def;
      this.buffs.set(def.id, existing);
    } else {
      this.buffs.set(def.id, {
        def, duration, remaining: duration,
        stacks: Math.min(def.maxStacks ?? grant, grant),
      });
    }
    this.syncBuffSource(def.id);
  }

  /** Spend `n` stacks of a buff (ammunition rounds); at zero it ends. */
  consumeBuffStacks(id: string, n = 1): void {
    const buff = this.buffs.get(id);
    if (!buff) return;
    noteProcCue(this, buffProcCue(buff.def), 'release', id, Math.min(n, buff.stacks));
    buff.stacks -= n;
    if (buff.stacks <= 0) this.buffs.delete(id);
    this.syncBuffSource(id);
  }

  /** THE CONSUMABLE BUFF's spend (BuffEffect.consumeOn — and consumeOnUse,
   *  which reads as {on:'use'}): every buff waiting on this event whose tag
   *  gate (ANY-match) and skill gate pass spends ONE stack; the last stack
   *  ends the buff. Called by the world at the event seams AFTER the event
   *  has resolved, so a buff's mods always reach the blow that spends it. */
  spendBuffs(on: NonNullable<BuffEffect['consumeOn']>['on'], tags?: readonly SkillTag[], skillId?: string): void {
    if (!this.buffs.size) return;
    for (const [id, buff] of [...this.buffs]) {
      const def = buff.def;
      const c = def.consumeOn ?? (def.consumeOnUse ? { on: 'use' as const, tags: def.consumeOnUse.tags } : undefined);
      if (!c || c.on !== on) continue;
      if (c.tags && !c.tags.some(t => tags?.includes(t))) continue;
      if (c.skills && (!skillId || !c.skills.includes(skillId))) continue;
      this.consumeBuffStacks(id, 1);
    }
  }

  /** THE RECENCY LEDGER's stamp: this event just happened to the actor. */
  noteRecent(kind: RecentKind): void {
    this.since[recentIndex(kind)] = 0;
  }

  /** Effective "recently" window for this actor (base 4s, shifted by recentlyWindow, clamped 1..12s). */
  recentWindowFor(kind?: RecentKind): number {
    const base = kind ? recentWindow(kind) : RECENT_CFG.windowSec;
    const delta = this.sheet.get('recentlyWindow') - RECENT_CFG.windowSec;
    return Math.max(1, Math.min(12, base + delta));
  }

  /** Is this event kind inside its recency window right now? */
  recently(kind: RecentKind): boolean {
    return this.since[recentIndex(kind)] < this.recentWindowFor(kind);
  }

  private skillGaugeSnap: { inst: SkillInstance | null; def: unknown; serving: readonly unknown[] | null }[] | null = null;
  private cachedSkillGauges = new Set<string>();

  private skillGaugeRefs(): ReadonlySet<string> {
    const skills = this.skills;
    const snap = this.skillGaugeSnap;
    let valid = snap !== null && snap.length === skills.length;
    if (valid) {
      for (let i = 0; i < skills.length; i++) {
        const inst = skills[i];
        const st = snap![i];
        if (inst !== st.inst) { valid = false; break; }
        if (inst !== null) {
          if (inst.def !== st.def) { valid = false; break; }
          if (st.serving === null) {
            if (inst.sockets.length > 0 || !!inst.grafts?.length) { valid = false; break; }
          } else if (hostSockets(inst) !== st.serving) {
            valid = false;
            break;
          }
        }
      }
    }
    if (!valid) {
      const nextSnap: { inst: SkillInstance | null; def: unknown; serving: readonly unknown[] | null }[] = new Array(skills.length);
      const refs = this.cachedSkillGauges;
      refs.clear();
      for (let i = 0; i < skills.length; i++) {
        const inst = skills[i];
        if (!inst) {
          nextSnap[i] = { inst: null, def: null, serving: null };
          continue;
        }
        const innate = inst.def.innateMods;
        if (innate) {
          for (let mi = 0; mi < innate.length; mi++) {
            const g = innate[mi].gauge;
            if (g) refs.add(g);
          }
        }
        if (inst.sockets.length === 0 && !inst.grafts?.length) {
          nextSnap[i] = { inst, def: inst.def, serving: null };
        } else {
          const serving = hostSockets(inst);
          nextSnap[i] = { inst, def: inst.def, serving };
          for (let si = 0; si < serving.length; si++) {
            const sock = serving[si];
            const smods = sock.def.mods;
            for (let mi = 0; mi < smods.length; mi++) {
              const g = smods[mi].gauge;
              if (g) refs.add(g);
            }
            const per = sock.def.perLevel;
            if (per) {
              for (let mi = 0; mi < per.length; mi++) {
                const g = per[mi].gauge;
                if (g) refs.add(g);
              }
            }
          }
        }
      }
      this.skillGaugeSnap = nextSnap;
    }
    return this.cachedSkillGauges;
  }

  /** Does anything on this actor READ this gauge id — the sheet (derived
   *  once per source generation) or a slotted skill's innate/socketed mods
   *  (cached across unchanged skill bars)? The derived-gauge sampler's gate. */
  gaugeReferenced(id: string): boolean {
    return this.sheet.usesGauge(id) || this.skillGaugeRefs().has(id);
  }

  // ------------------------------------------------------------- charges ---

  /** Bank charges, honoring the registry: refused outright while the
   *  charge is DRAINING (the one-way valve), capped at max + the owner's
   *  chargeCap stat (queried with the granting skill's tags — "+2 max Rage
   *  on melee skills" is a tag filter), and per-charge mods re-synced.
   *  `chainDepth`: how many proc links produced this gain (0 = real play) —
   *  stamped onto the gain EVENT so chargeGain procs obey the depth rules. */
  gainCharge(charge: string, amount: number, max: number, inst?: SkillInstance, chainDepth = 0): void {
    const st = this.chargeState.get(charge);
    if (st?.drain !== undefined) return;
    // Cap = the gain path's own max + the skill-scoped chargeCap stat
    // + the charge-scoped chargeCap_<id> family (which reaches every
    // path, including skill-less orb pours and passive accrual).
    const cap = this.foldChargeCap(charge,max,inst);
    const cur = this.charges.get(charge) ?? 0;
    const next = Math.min(cap, cur + amount);
    this.charges.set(charge, next);
    // An ACTUAL increase is a gain event (a full bank refreshing isn't) —
    // and it is the SAME truth that resets the DECAY CLOCK. One predicate
    // owns both: a gain that banks nothing neither events nor refreshes,
    // so a full bank under a still-firing tap (a per-second chargeGain, a
    // chargeRegen trickle, an echo) begins fading on schedule instead of
    // being held alive forever by gains that added no charge.
    const state = st ?? { idle: 0, acc: 0, tick: 0 };
    state.gainBase=max;
    state.gainSkillId=inst?.def.id;
    if (next > cur) {
      state.idle = 0;
      if (this.gainEvents.length < 64) {
        this.gainEvents.push({
          kind: 'charge', id: charge, depth: chainDepth,
          n: next - cur, tags: inst?.def.tags,
        });
      }
    }
    // The state ROW is created on first touch either way, and the gauge
    // re-syncs on every call — a capped gain still owns its per-charge mods.
    this.chargeState.set(charge, state);
    this.syncChargeMods(charge);
  }

  /** The folded CAP for a charge as seen from a skill: the largest of the
   *  skill's own gain-tap maxes for it (or the registry baseCap when the
   *  skill carries no tap), raised by the skill-scoped chargeCap stat and
   *  the chargeCap_<id> family — the same math gainCharge caps by, so the
   *  HUD's pips and Mireille's refills never lie about the ceiling. */
  chargeCapFor(charge: string, inst?: SkillInstance): number {
    let base = 0;
    if (inst) {
      for (const cg of instanceChargeGain(inst)) {
        if (cg.charge === charge) base = Math.max(base, cg.max);
      }
    }
    if (base <= 0) base = CHARGE_DEFS[charge]?.baseCap ?? 0;
    return this.foldChargeCap(charge,base,inst);
  }

  private foldChargeCap(charge:string,base:number,inst?:SkillInstance):number {
    return Math.max(0, Math.round(base + this.sheet.get('chargeCap',
      inst ? skillContextTags(inst) : undefined,
      inst ? instanceMods(inst) : undefined)
      + this.sheet.get('chargeCap_' + charge)));
  }

  /** A spender can consume a pool filled by another skill. Show the live
   * gain route's limit, including its scoped bonuses. Before the first gain,
   * use the best equipped tap. This read never changes how a gain is capped. */
  chargeCounterCap(charge:string,spender:SkillInstance):number {
    const state=this.chargeState.get(charge);
    if(state?.gainBase!==undefined) {
      if(!state.gainSkillId) return this.foldChargeCap(charge,state.gainBase);
      const source=state.gainSkillId===spender.def.id ? spender : this.skills.find(s=>s?.def.id===state.gainSkillId);
      if(source) return this.foldChargeCap(charge,state.gainBase,source);
    }
    let limit=this.chargeCapFor(charge,spender);
    for(const source of this.skills) {
      if(!source || source===spender) continue;
      for(const tap of instanceChargeGain(source))
        if(tap.charge===charge) limit=Math.max(limit,this.foldChargeCap(charge,tap.max,source));
    }
    return Math.max(limit,this.charges.get(charge) ?? 0);
  }

  /** Spend charges (floored at zero) and re-sync per-charge mods. */
  spendCharge(charge: string, amount: number): void {
    const cur = this.charges.get(charge) ?? 0;
    this.charges.set(charge, Math.max(0, cur - amount));
    this.syncChargeMods(charge);
  }

  /** Begin a charge DRAIN: the bank burns at perSec and cannot be fed
   *  until it empties (drainCharge effect — Bloodlust's descent). */
  startChargeDrain(charge: string, perSec: number): void {
    const state = this.chargeState.get(charge) ?? { idle: 0, acc: 0, tick: 0 };
    state.drain = perSec;
    this.chargeState.set(charge, state);
  }

  /** Is this charge currently draining (gains refused)? */
  isChargeDraining(charge: string): boolean {
    return this.chargeState.get(charge)?.drain !== undefined;
  }

  /** Sync the `charge:<id>` sheet source to the live count × the
   *  registry's per-charge mods. No-op when the count hasn't moved. */
  private syncChargeMods(charge: string): void {
    const def = CHARGE_DEFS[charge];
    const per = def?.perCharge;
    if (!per) return;
    // Drain-gated personalities (Bloodlust): the bank is mute POTENTIAL —
    // an effective count of 0 until the drain opens the tap.
    const count = def.modsWhileDraining && !this.isChargeDraining(charge)
      ? 0 : this.charges.get(charge) ?? 0;
    if (this.chargeModCount.get(charge) === count) return;
    this.chargeModCount.set(charge, count);
    if (count <= 0) { this.sheet.removeSource('charge:' + charge); return; }
    this.sheet.setSource('charge:' + charge,
      per.map(m => ({ ...m, value: m.value * count })));
  }

  /** Tick charge personalities: drains burn the bank (and release when it
   *  empties), unattended decay bleeds it, per-second taps feed it. */
  private updateCharges(dt: number, onFlow?: SupportTransfer): void {
    // Registry decay clocks (also covers charges with no live state yet).
    if (this.charges.size > 0) {
      for (const [id, count] of this.charges) {
        if (count <= 0) continue;
        const def = CHARGE_DEFS[id];
        if (!def?.decay) continue;
        let st = this.chargeState.get(id);
        if (!st) {
          st = { idle: 0, acc: 0, tick: 0 };
          this.chargeState.set(id, st);
        }
        if (st.drain === undefined) {
          st.idle += dt;
          if (st.idle >= (def.decay.delay ?? 0)) st.acc += def.decay.perSec * dt;
        }
      }
    }
    // Drains burn regardless of decay clocks.
    if (this.chargeState.size > 0) {
      for (const [id, st] of this.chargeState) {
        if (st.drain !== undefined) st.acc += st.drain * dt;
        while (st.acc >= 1) {
          st.acc -= 1;
          const cur = this.charges.get(id) ?? 0;
          if (cur > 0) this.charges.set(id, cur - 1);
        }
        if (st.drain !== undefined && (this.charges.get(id) ?? 0) <= 0) {
          st.drain = undefined; // spent: the valve reopens
          st.acc = 0;
        }
        this.syncChargeMods(id);
      }
    }
    // PASSIVE ACCRUAL (chargeRegen_<id>, charges per 10s — passive nodes,
    // affixes, buffs). Sampled on a 1s cadence so idle actors don't pay a
    // registry of stat queries every frame. Accrual without a bank banks
    // nothing: the cap is the def's baseCap plus invested chargeCap stats.
    this.chargeRegenTick += dt;
    if (this.chargeRegenTick >= 1) {
      this.chargeRegenTick -= 1;
      for (const id in CHARGE_DEFS) {
        const def = CHARGE_DEFS[id];
        // THE POOL CLOCK (engine/gauge.ts, the per-actor shape): the def's
        // own baseline ticks beneath the invested rate — but only while a
        // slotted skill SPENDS the charge when the def asks for a spender
        // (no ambient pips on every bar).
        const base = def.regen && (!def.regenNeedsSpender || this.spendsCharge(id)) ? def.regen : 0;
        const q = this.sheet.get('chargeRegen_' + id) + base;
        if (q <= 0) continue;
        let st = this.chargeState.get(id + ':regen');
        if (!st) {
          st = { idle: 0, acc: 0, tick: 0 };
          this.chargeState.set(id + ':regen', st);
        }
        st.acc += q / 10;
        while (st.acc >= 1) {
          st.acc -= 1;
          this.gainCharge(id, 1, def.baseCap ?? 0);
        }
      }
    }
    // THE GAUGE FABRIC (engine/gauge.ts): every slotted gauge ages its
    // lockout and banks its regen on the OWNER's own seconds — a frozen
    // caster's silence stands frozen. Skills with neither a regen clock
    // nor a standing lockout cost nothing here.
    for (let i = 0; i < this.skills.length; i++) {
      const inst = this.skills[i];
      const gs = inst ? this.gaugeSpecOf(inst) : undefined;
      if (!gs || (!gs.regen && !(inst!.state?.gaugeLock))) continue;
      if (gs.cooldownPer && (this.cooldowns.get(inst!.def.id) ?? 0) > 0 && !(inst!.state?.gaugeLock)) continue;
      gaugeTick(inst!, gs, this.gaugeEff(inst!)!, dt);
    }
    // Per-second / per-distance / per-channel-second taps on equipped
    // skills (chargeGain, skill-innate AND support-grafted — the merged
    // instanceChargeGain list). Move taps share the frame's walked
    // distance (moveAcc, fed by World.moveActor), each on its own meter;
    // channelSecond clocks only advance while a channel/guard is HELD.
    const walked = this.moveAcc;
    let treeTapKeys: Set<string> | undefined;
    for (let i = 0; i < this.skills.length; i++) {
      const inst = this.skills[i];
      if (!inst) continue;
      const specs = instanceChargeGain(inst);
      for (let si = 0; si < specs.length; si++) {
        const spec = specs[si];
        if (spec.on !== 'second' && spec.on !== 'move' && spec.on !== 'channelSecond') continue;
        if (spec.whileToggled && !this.activeAuras.has(inst.def.id)
          && !this.summonToggles.has(inst.def.id)) continue;
        // Distinct meters per (skill, charge, tap): a 'second' clock and a
        // 'move' odometer on the same charge must never share an accumulator.
        const isTreeTap = !(inst.def.chargeGain ?? []).includes(spec)
          && !hostSockets(inst).some(s => s.def.chargeGain?.includes(spec));
        const key = isTreeTap ? 'treeTap:' + inst.def.id + ':' + JSON.stringify(spec)
          : spec.charge + ':' + spec.on + ':' + inst.def.id;
        if (isTreeTap) (treeTapKeys ??= new Set()).add(key);
        let st = this.chargeState.get(key);
        if (!st) {
          st = { idle: 0, acc: 0, tick: 0 };
          this.chargeState.set(key, st);
        }
        if (spec.on === 'channelSecond') {
          // The meditative tap: the clock runs only while the hold is real
          // — and only while THIS skill is the one being held.
          if (this.isChanneling() && this.casting?.inst.def.id === inst.def.id) {
            st.tick += dt;
          }
        } else {
          st.tick += spec.on === 'second' ? dt : walked;
        }
        const unit = spec.on === 'move' ? (spec.perDistance ?? 60)
          : (spec.everySeconds ?? 1);
        while (st.tick >= unit) {
          st.tick -= unit;
          const count=this.charges.get(spec.charge)??0;
          this.gainCharge(spec.charge, spec.amount, spec.max, inst);
          if (onFlow && (this.charges.get(spec.charge)??0)>count) {
            const grant=hostSockets(inst).find(g=>g.forwardScale!==0 && g.def.chargeGain?.includes(spec));
            if (grant) onFlow(inst,grant.def.id,'chargeGain');
          }
        }
      }
    }
    if (this.chargeState.size > 0) {
      for (const key of this.chargeState.keys()) {
        if (key.startsWith('treeTap:') && (!treeTapKeys || !treeTapKeys.has(key))) {
          this.chargeState.delete(key);
        }
      }
    }
    this.moveAcc = 0;
  }

  /** THE CONDUIT TICK (see ConduitSpec): every equipped skill's pumps — innate
   *  plus socket-grafted — run while that skill is ENGAGED: a held STANCE
   *  mode (HELD_PUMP_MODES — plain/perfect/timed bars also carry `held`
   *  while the button is down, and a bar-cast must never pump) or its
   *  toggle burning (aura — toggle and duration both — or a summon
   *  contract). The hold matches by DEF ID, the updateCharges
   *  channelSecond precedent: meta-minted holds of the same skill count;
   *  a convert's foreign face deliberately does not.
   *  Feeds route the canonical gain gates; drains honor floors; the pump
   *  draws only what the destination has room for. Stats are read per host
   *  (tags + instance mods), so investment reaches every seat — and a gem's
   *  own perLevel mods scale the very pump it grafts. */
  private updateConduits(dt: number, onFlow?: SupportTransfer): void {
    if (this.casting?.mode !== 'guard') this.conduitHoldSec = 0;
    for (const inst of this.skills) {
      if (!inst) continue;
      const cs = this.casting;
      const engaged = (!!cs?.held && HELD_PUMP_MODES.has(cs.mode)
          && cs.inst.def.id === inst.def.id)
        || this.activeAuras.has(inst.def.id)
        || this.summonToggles.has(inst.def.id);
      if (!engaged) continue;
      const specs = instanceConduits(inst);
      if (specs.length === 0) continue;
      const tags = skillContextTags(inst);
      const extra = instanceMods(inst);
      const rate = this.sheet.get('conduitRate', tags, extra);
      const eff = this.sheet.get('conduitEfficiency', tags, extra);
      if (rate <= 0 || eff <= 0) continue;
      for (const spec of specs) {
        const dst = CONDUIT_POOLS[spec.to], before = dst.cur(this);
        this.tickConduit(spec, dt, rate, eff);
        if (onFlow && dst.cur(this)>before) {
          const grant=hostSockets(inst).find(g=>g.forwardScale!==0 && g.def.conduit===spec);
          if (grant) onFlow(inst,grant.def.id,'conduit_'+spec.to);
        }
      }
    }
    // WORN pumps (allocation-granted, no socket): stats read UNTAGGED —
    // they belong to no skill, so skill-tag-filtered investment stays with
    // the skill lane while gear-wide dials reach both.
    if (this.wornConduits?.length) {
      const rate = this.sheet.get('conduitRate');
      const eff = this.sheet.get('conduitEfficiency');
      if (rate > 0 && eff > 0) {
        for (const spec of this.wornConduits) this.tickConduit(spec, dt, rate, eff);
      }
    }
  }

  /** Accumulated conduit fuel for bespoke conduit releases (Crystal Cistern spikes, Thoughtburn pulses, Reckless Transfusion ramp). */
  conduitHoldSec = 0;
  crystalSpikeDrained = 0;
  crystalSpikes: { angle: number; energy: number }[] = [];
  crystalSpikeNextAt = 0;
  thoughtburnDrained = 0;
  thoughtburnNextAt = 0;
  // Wave A inscription runtime state:
  pursuitUntil = 0;
  pursuitBonus = 0;
  cutthroatReadyAt = 0;
  stealthGrantedAt = -1;
  quailScatterReadyAt = 0;
  bondbreakerReadyAt = 0;
  opportunistReadyAt = 0;
  ostinatoSid = '';
  ostinatoRun = 0;
  autoLungeReadyAt = 0;
  viseCrushReadyAt = 0;
  livingMissileReadyAt = 0;
  exterminatorSplashReadyAt = 0;
  terminalPhaseUntil = 0;
  ostinatoLeft = 0;
  // Wave C inscription runtime state:
  stunIcdUntil = 0;
  windedPopReadyAt = 0;
  sunbakedReadyAt = 0;
  sunbakedPane?: { angle: number; remaining: number; damage: number; casterId: number; inst?: SkillInstance };
  aureateReadyAt = 0;
  lightningRod?: { remaining: number; hits: number; damage: number; casterId: number; inst?: SkillInstance };
  grimSentenceReadyAt = 0;
  hastenedUnwindReadyAt = 0;
  feralMomentumReadyAt = 0;
  tranceBarrier?: { hp: number; maxHp: number; pulseTimer: number };
  keenStudyCaptured?: { skillId: string; until: number };
  keenStudyReadyAt = 0;
  heldNoteIdleSec = 0;
  exertedPoiseActive = false;
  exertedBonus = 0;

  /** One pump, one frame: draw from the source (never past its floor, never
   *  more than the destination can hold at the exchange rate unless fullDrain),
   *  deliver through the destination's gain gate. */
  private tickConduit(spec: ConduitSpec, dt: number, rate: number, eff: number): void {
    const src = CONDUIT_POOLS[spec.from];
    const dst = CONDUIT_POOLS[spec.to];
    const srcMax = src.max(this);
    if (srcMax <= 0) return;                     // endpoint absent (no guard raised)
    const dstMax = dst.max(this);
    const room = dst.room(this);
    const bypassRoom = !!(spec.fullDrain || spec.crystalSpikes || spec.thoughtburnPulse);
    if (!bypassRoom && room < CONDUIT_CFG.minRoom) return; // destination full: the pump idles
    const charLvl = Math.max(1, this.level ?? 1);
    const flatDrainPerSec = (spec.drainFlat ?? 0) + (spec.drainPerCharLvl ?? 0) * charLvl;
    const baseWantPerSec = ((spec.drainPct ?? 0) * srcMax + flatDrainPerSec) * rate;
    const want = baseWantPerSec * dt;
    if (want <= 0) return;
    // Compute effective perPoint exchange rate (%-of-dstMax normalized, charLvl flat, or classic ratio):
    let perPoint = spec.ratio * eff;
    if (spec.restorePct !== undefined && dstMax > 0 && baseWantPerSec > 0) {
      perPoint = ((spec.restorePct * dstMax * rate * eff) / baseWantPerSec);
    } else if ((spec.restoreFlatBase !== undefined || spec.restorePerCharLvl !== undefined) && baseWantPerSec > 0) {
      const flatRestorePerSec = ((spec.restoreFlatBase ?? 0) + (spec.restorePerCharLvl ?? 0) * charLvl) * eff;
      perPoint = (flatRestorePerSec * rate) / baseWantPerSec;
    }
    if (perPoint <= 0) return;
    const avail = src.cur(this) - srcMax * (spec.floor ?? CONDUIT_CFG.floor);
    const capByRoom = bypassRoom ? Infinity : (room / perPoint);
    const drained = avail > 0 ? src.drain(this, Math.min(want, avail, capByRoom)) : 0;
    // Reckless Transfusion: ravenous escalating Life drain alongside Poise, even at full Guard!
    let lifeDrained = 0;
    if (spec.lifeDrainPctBase) {
      this.conduitHoldSec += dt;
      const lifePctPerSec = (spec.lifeDrainPctBase + (spec.lifeDrainPctRamp ?? 0) * this.conduitHoldSec) * rate;
      const maxLife = this.maxLife();
      const lifeAvail = Math.max(0, this.life - 1);
      lifeDrained = Math.min(lifeAvail, maxLife * lifePctPerSec * dt);
      if (lifeDrained > 0) this.life -= lifeDrained;
    }
    if (drained <= 0 && lifeDrained <= 0) return;
    const feedAmt = drained * perPoint + (lifeDrained > 0 && dstMax > 0 ? (spec.restorePct ?? 0.16) * dstMax * eff * dt * 0.5 : 0);
    if (room > 0 && feedAmt > 0 && !spec.crystalSpikes) {
      dst.feed(this, Math.min(room, feedAmt));
    }
    if (spec.crystalSpikes && drained > 0) {
      this.crystalSpikeDrained += drained * eff;
    }
    if (spec.thoughtburnPulse && drained > 0) {
      this.thoughtburnDrained += drained * eff;
    }
  }

  private syncBuffSource(id: string): void {
    const key = 'buff:' + id;
    const buff = this.buffs.get(id);
    if (!buff) { this.sheet.removeSource(key); return; }
    if (
      buff.syncedMods !== undefined &&
      this.sheet.hasSource(key) &&
      sameScaledMods(buff.syncedMods, buff.def.mods, buff.stacks)
    ) {
      return;
    }
    const mods: Modifier[] = buff.def.mods.map(m => ({ ...m, value: m.value * buff.stacks }));
    buff.syncedMods = mods;
    this.sheet.setSource(key, mods);
  }

  /** Scoped to the resolving hit so nested casts retain their own source. */
  statusArt?: { owner: Actor; inst: SkillInstance };
  writDeparture?: (target: Actor, status: ActiveStatus) => void;
  statusReceipt?: (target: Actor, id: string, casterId?: number) => void;

  /** World-owned interception before any status effects land. */
  statusRelay?: (target: Actor, args: Parameters<Actor['applyStatus']>) => boolean;

  applyStatus(
    id: string, dps: number, durationScale: number, sourceName: string,
    opts?: {
      /** Transferred wounds carry their already-resolved clocks and magnitude. */
      transfer?: { donor?: Actor; remaining?: number; peak?: number; accepted: (recipient: Actor) => void };
      ruptureFuse?: true;
      propagationArt?: string;
      propagates?: boolean; rupture?: number; ruptureType?: ActiveStatus['ruptureType']; ruptureRadius?: number;
      /** A relayed application cannot bounce between reflectors. */
      relayed?: boolean;
      /** Applier-side bonus to the stacking cap (the ailmentStacks stat). */
      stacksBonus?: number;
      /** The applier's actor id (brood attribution and kin). */
      casterId?: number;
      skillId?: string;
      /** A field-bound ailment is a separate application from lasting wounds. */
      challengeField?: number;
      sourceKey?: string;
      holdDischarge?: boolean;
      /** BROOD clause from the applying skill's graft (BroodSpec). */
      brood?: ActiveStatus['brood'];
      /** DOT-LEECH fraction (the applier's dotLeech_<id> stat). */
      leech?: number;
      /** POP scaling from the applier (the popPower_<id> stat) — additive to
       *  the StatusDef.pop fraction's implicit 1× (0.5 = 50% bigger pops). */
      popBonus?: number;
      /** Applier-side ailment POTENCY for non-damaging statuses (see
       *  ActiveStatus.power): multiplies the def's mods as they fold onto
       *  this sheet. Callers pass their statusMagnitude read; omitted = 1. */
      power?: number;
      /** True when this application critically afflicted (`dotCrit`). */
      crit?: boolean;
      buildupDps?: number;
      tormentBackload?: number;
      finalBloomChance?: number;
      finalBloomFlat?: number;
      hallowedBurst?: number;
      fromCurse?: boolean;
    },
  ): boolean {
    const def = STATUS_DEFS[id];
    if (!def || opts?.transfer?.donor === this) return false;
    if (!def.beneficial && this.sheet.get('debuffImmunity') > 0) return false;
    if (!opts?.relayed && this.statusRelay && this.sheet.armedFamily('relayStatus_', STATUS_RELAY_IDS).length
      && this.statusRelay(this, [id, dps, durationScale, sourceName, opts])) return false;
    // POISE holds the line: while the break-bar stands, incoming HARD CC
    // may be shrugged outright (the poiseCcAvoid stat). One gate for every
    // stun path — hit effects, pulls, chill's freeze buildup alike.
    if (def.hardCC && !def.beneficial && this.poise > 0.5 && !this.poiseBroken
      && chance(this.sheet.get('poiseCcAvoid'))) {
      return false;
    }
    // SELECTIVE CC INTERRUPT: a forbidsTags status landing MID-CAST cuts
    // the forbidden cast short — silence doesn't wait for the next press.
    if (def.forbidsTags && this.casting
      && def.forbidsTags.some(t => this.casting!.inst.def.tags.includes(t))) {
      this.casting = null;
    }
    // AFFLICTION RECOVERY (victim-side): hostile statuses run out faster —
    // the defender's twin of the attacker's effectDuration.
    const expiry = def.beneficial ? 1 : this.sheet.get('afflictionExpiry');
    if (def.immobilize) { this.vel.x = 0; this.vel.y = 0; }
    // THE BANK LAW (StatusDef.bank — the scald kit): only an AUTHORED
    // application (a casterId — a body's blow, never the ground's sting)
    // banks. Such an application stands the bank's own duration and folds
    // ×wetMul onto a WET body (the stand states / the rain-wet stamp) — the
    // dry baseline is exact, and caster-less rows read exactly as before.
    const banking = !!def.bank && opts?.casterId !== undefined;
    if (banking && !opts?.transfer && def.bank!.wetMul !== undefined && this.isWet()) dps *= def.bank!.wetMul;
    // A direct application takes over from the terrain instance. Never
    // inherit the field's remaining time or its partially lifted modifiers.
    if (def.footing) {
      const ground = this.statuses.find(s => s.id === id && s.footing !== undefined);
      if (ground) this.removeStatusInstance(ground);
    }
    const baseDur = banking && def.bank!.duration !== undefined ? def.bank!.duration : def.duration;
    const duration = opts?.transfer?.remaining ?? baseDur * durationScale / expiry;
    const existing = this.statuses.find(s => s.id === id && s.challengeField === opts?.challengeField && s.sourceKey === opts?.sourceKey && s.ruptureFuse === opts?.ruptureFuse);
    const previousRemaining = existing?.remaining;
    const previousDps = existing?.dps;
    const previousStacks = existing?.stacks;
    const prevMult = existing !== undefined
      ? (def.modsPerStack ? existing.stacks : 1) * (existing.power ?? 1)
      : -1;
    // ARMED (rupture-bearing) statuses run a FIXED FUSE: re-application never
    // postpones the blast — the timer set when the keg was armed runs down no
    // matter how often the victim is re-struck. Fresh rupture payloads PUMP
    // the keg instead (they ADD — see the opts merge below).
    const fixedFuse = existing !== undefined && existing.rupture !== undefined;
    const priorArmedDps = fixedFuse && def.armedTickType ? existing.dps : 0;
    // The stacking cap is INVESTABLE: the applier's ailmentStacks stat rides
    // in via opts (chill's freeze-buildup threshold moves with it too).
    const cap = (def.maxStacks ?? 99) + (opts?.stacksBonus ?? 0);
    // THE POWER LANE: the applier's ailment potency for this application
    // (see ActiveStatus.power). Folded into the mods refold at the tail —
    // per-stack and flat mods alike scale by the strongest crank landed.
    const power = Math.max(0, opts?.power ?? 1);
    if (existing && banking && !fixedFuse) {
      // THE BANK ACCUMULATES (THE RUPTURE LAW): an authored blow ADDS its
      // magnitude to the standing wound — capped at capMul × the strongest
      // single application that ever fed it — and the clock stands to the
      // longer of what remains and the bank's own duration. A terrain-born
      // instance (no peak yet) starts banking from this blow's own peak.
      const peak = Math.max(existing.bankPeak ?? 0, opts?.transfer?.peak ?? dps);
      existing.bankPeak = peak;
      existing.dps = Math.min(existing.dps + dps, peak * def.bank!.capMul);
      existing.remaining = Math.max(existing.remaining, duration);
      existing.total = Math.max(existing.total ?? 0, existing.remaining);
      existing.bankFrac = bankFracOf(existing, def);
      if (opts?.crit) existing.crit = true;
    } else if (existing && def.stacking) {
      existing.visualStackCap = opts?.stacksBonus ? cap : undefined;
      if (def.independentStacks) {
        existing.stackTimes ??= Array(existing.stacks).fill(existing.remaining);
        if (existing.stackTimes.length < cap) existing.stackTimes.push(duration);
        existing.stacks = existing.stackTimes.length;
        existing.remaining = Math.max(0, ...existing.stackTimes);
      } else {
        if (existing.stacks < cap) existing.stacks++;
        if (!fixedFuse) existing.remaining = duration;
      }
      if (opts?.crit || dps > existing.dps) existing.crit = opts?.crit || existing.crit;
      existing.dps = Math.max(existing.dps, dps);
      if (opts?.buildupDps) existing.buildupDps = Math.max(existing.buildupDps ?? 0, opts.buildupDps);
      // (Per-stack mods — Vulnerable — refold at the tail, power-aware.)
      // BUILDUP (chill → frozen): at peak intensity the stacks are consumed
      // into the declared successor status. Any stacking status can declare
      // a buildup — the ladder is data, not code. The crank rides the rung.
      if (def.buildup && existing.stacks >= cap) {
        const carryDps = existing.buildupDps ?? 0;
        const carryCaster = existing.casterId ?? opts?.casterId;
        const carrySkill = existing.skillId ?? opts?.skillId;
        const carryProp = existing.propagates || opts?.propagates;
        const carryBrood = existing.brood ?? opts?.brood;
        const carryLeech = existing.leech ?? opts?.leech;
        const carryBloomChance = existing.finalBloomChance ?? opts?.finalBloomChance;
        const carryBloomFlat = existing.finalBloomFlat ?? opts?.finalBloomFlat;
        const i = this.statuses.indexOf(existing);
        if (i !== -1) this.statuses.splice(i, 1);
        this.sheet.removeSource('status:' + id);
        this.applyStatus(def.buildup.into, carryDps, durationScale, sourceName, {
          power, casterId: carryCaster, skillId: carrySkill,
          propagates: carryProp || undefined,
          brood: carryBrood,
          leech: carryLeech,
          finalBloomChance: carryBloomChance,
          finalBloomFlat: carryBloomFlat,
        });
      }
    } else if (existing && def.stackPolicy === 'strongest' && !fixedFuse) {
      // STRONGEST-WINS (ignite): a mightier application seizes the ailment
      // wholesale — dps AND timer; a weaker one fizzles against what already
      // burns. (Armed kegs fall through to the fixed-fuse path instead.)
      if (dps > existing.dps) {
        existing.dps = dps;
        existing.crit = opts?.crit || undefined;
        existing.remaining = duration;
        existing.visual = undefined; // a stronger ordinary application replaces its former appearance
      }
    } else if (existing && def.pop && !fixedFuse) {
      // POP-ON-REAPPLY (Hemorrhage): detonate a fraction of the REMAINING
      // banked DoT — paid out by the next tick through the ordinary typed
      // pipeline — then the NEW application takes the wound over wholesale
      // (dps AND timer replaced: reload, not top-up).
      const owed = existing.dps * existing.stacks * existing.remaining;
      const frac = def.pop.fraction * (1 + Math.max(0, opts?.popBonus ?? 0));
      if (owed > 0 && frac > 0) existing.popAcc = (existing.popAcc ?? 0) + owed * frac;
      existing.dps = dps;
      existing.crit = opts?.crit || undefined;
      existing.remaining = duration;
      existing.total = duration;
    } else if (existing) {
      if (!fixedFuse) existing.remaining = Math.max(existing.remaining, duration);
      if (opts?.crit) existing.crit = true;
      else if (dps > existing.dps) existing.crit = undefined;
      if (opts?.fromCurse) existing.fromCurse = true;
      if (opts?.propagates) existing.propagates = true;
      if (opts?.propagates || opts?.finalBloomChance) existing.propagationArt = opts.propagationArt ?? existing.propagationArt;
      if (opts?.brood) existing.brood = opts.brood;
      if (opts?.leech) existing.leech = Math.max(existing.leech ?? 0, opts.leech);
      if (opts?.finalBloomChance) existing.finalBloomChance = Math.max(existing.finalBloomChance ?? 0, opts.finalBloomChance);
      if (opts?.finalBloomFlat) existing.finalBloomFlat = Math.max(existing.finalBloomFlat ?? 0, opts.finalBloomFlat);
      if (opts?.tormentBackload) existing.tormentBackload = Math.max(existing.tormentBackload ?? 0, opts.tormentBackload);
      if (opts?.hallowedBurst) existing.hallowedBurst = Math.max(existing.hallowedBurst ?? 0, opts.hallowedBurst);
      existing.dps = Math.max(existing.dps, dps);
    } else {
      this.statuses.push({
        id, remaining: duration, stacks: 1, dps, crit: opts?.crit || undefined, sourceName, challengeField: opts?.challengeField,
        visualBasis: def.visualResponse?.source === 'applicationDamageShare' ? { life: this.life, duration } : undefined,
        visualStackCap: def.stacking && opts?.stacksBonus ? cap : undefined,
        stackTimes: def.independentStacks ? [duration] : undefined,
        sourceKey: opts?.sourceKey, holdDischarge: opts?.holdDischarge,
        power: power !== 1 ? power : undefined,
        propagationArt: (opts?.propagates || opts?.finalBloomChance) ? opts.propagationArt : undefined,
        propagates: opts?.propagates || def.propagateOnDeath,
        rupture: opts?.rupture, ruptureFuse: opts?.ruptureFuse,
        ruptureType: opts?.ruptureType,
        ruptureRadius: opts?.ruptureRadius,
        casterId: opts?.casterId, skillId: opts?.skillId,
        brood: opts?.brood,
        leech: opts?.leech,
        buildupDps: opts?.buildupDps,
        tormentBackload: opts?.tormentBackload,
        finalBloomChance: opts?.finalBloomChance,
        finalBloomFlat: opts?.finalBloomFlat,
        hallowedBurst: opts?.hallowedBurst,
        fromCurse: opts?.fromCurse,
        total: duration, statusDuration: duration,
        // THE BANK's first deposit: this blow is the peak, the read 1/capMul.
        bankPeak: banking ? opts?.transfer?.peak ?? dps : undefined,
        bankFrac: banking && def.bank ? bankFracOf({ dps, bankPeak: opts?.transfer?.peak ?? dps }, def) : undefined,
        // WEAK SPOT: the window paints just below the CURRENT wound.
        window: def.weakSpot ? (() => {
          const frac = this.life / Math.max(1, this.maxLife());
          const hi = Math.max(0.02, frac - def.weakSpot.gap);
          return { hi, lo: Math.max(0, hi - def.weakSpot.size) };
        })() : undefined,
      });
      if (def.mods) {
        this.sheet.setSource('status:' + id, power !== 1
          ? def.mods.map(m => ({ ...m, value: m.value * power }))
          : def.mods);
      }
      if (!def.beneficial) this.statusReceipt?.(this,id,opts?.casterId);
      opts?.transfer?.accepted(this);
      return true;
    }
    if (existing && existing.remaining !== previousRemaining) existing.statusDuration = existing.remaining;
    if (existing && def.visualResponse?.source === 'applicationDamageShare'
      && (existing.dps !== previousDps || existing.stacks !== previousStacks || existing.remaining !== previousRemaining))
      existing.visualBasis = { life: this.life, duration: existing.remaining };
    if (existing && opts) {
      if (opts.propagates || opts.finalBloomChance) existing.propagationArt = opts.propagationArt ?? existing.propagationArt;
      existing.propagates = existing.propagates || opts.propagates || def.propagateOnDeath;
      // Rupture payloads ADD (pumping the keg on its fixed fuse) rather than
      // max — hitting harder and hitting often both matter.
      if (opts.rupture !== undefined) existing.ruptureRadius = existing.rupture !== undefined
        ? Math.max(existing.ruptureRadius ?? 90, opts.ruptureRadius ?? 90) : opts.ruptureRadius;
      existing.rupture = ((existing.rupture ?? 0) + (opts.rupture ?? 0)) || undefined;
      if (fixedFuse && def.armedTickType && (opts.rupture ?? 0) > 0) existing.dps = priorArmedDps + dps;
      existing.ruptureType = existing.ruptureType ?? opts.ruptureType;
      // FIRST APPLIER holds the credit by default (DoT attribution never
      // migrates mid-burn) — but refreshCaster statuses hand it to the
      // NEWEST applier: a taunt answered by a louder taunt must turn.
      existing.casterId = def.refreshCaster && opts.casterId !== undefined
        ? opts.casterId
        : existing.casterId ?? opts.casterId;
      existing.skillId = existing.skillId ?? opts.skillId;
      existing.brood = existing.brood ?? opts.brood;
      if (opts.leech) existing.leech = Math.max(existing.leech ?? 0, opts.leech);
      if (opts.buildupDps) existing.buildupDps = Math.max(existing.buildupDps ?? 0, opts.buildupDps);
      if (opts.tormentBackload) existing.tormentBackload = Math.max(existing.tormentBackload ?? 0, opts.tormentBackload);
      if (opts.finalBloomChance) existing.finalBloomChance = Math.max(existing.finalBloomChance ?? 0, opts.finalBloomChance);
      if (opts.finalBloomFlat) existing.finalBloomFlat = Math.max(existing.finalBloomFlat ?? 0, opts.finalBloomFlat);
    }
    // THE POWER REFOLD (one site for every existing-status path): the
    // strongest crank landed so far scales the folded mods — per-stack
    // (Vulnerable's widening) and flat (shock's taken, chill's slow) alike.
    // Guarded on the status still standing: a buildup consume above already
    // removed the source, and re-laying it would haunt the sheet.
    if (existing && this.statuses.includes(existing)) {
      existing.power = Math.max(existing.power ?? 1, power);
      if (def.mods) {
        const mult = (def.modsPerStack ? existing.stacks : 1) * (existing.power ?? 1);
        const srcKey = 'status:' + id;
        if (mult !== prevMult || !this.sheet.hasSource(srcKey)) {
          this.sheet.setSource(srcKey, mult !== 1
            ? def.mods.map(m => ({ ...m, value: m.value * mult }))
            : def.mods);
        }
      }
    }
    const rejected = (def.stackPolicy === 'strongest' && !fixedFuse && !banking && dps <= (previousDps ?? 0))
      || (def.independentStacks && existing.stacks === previousStacks);
    if (!def.beneficial && !rejected) this.statusReceipt?.(this,id,opts?.casterId);
    opts?.transfer?.accepted(this);
    return true;
  }

  /** Remove a named buff (consumed remnants, broken wards). */
  removeBuff(id: string): void {
    if (this.buffs.delete(id)) this.syncBuffSource(id);
  }

  /** True if any equipped skill carries a modifier keyed to this condition
   *  (innate or socketed) — the renderer's cue to SURFACE the state: an
   *  invisible ±28% stance swing needs a visible plant (Colossus Stance). */
  hasConditionalMods(when: ConditionId): boolean {
    for (const inst of this.skills) {
      if (!inst) continue;
      if (inst.def.innateMods?.some(m => m.when === when || m.unless === when)) return true;
      for (const s of hostSockets(inst)) {
        if (s.def.mods.some(m => m.when === when || m.unless === when)) return true;
      }
    }
    return false;
  }

  /** Change detectors for refreshConditions' no-change fast path: the last
   *  condition BITMASK and gauge CHECKSUM pushed into the sheet (plus which
   *  sheet they were pushed into — a rebuilt sheet must be re-primed).
   *  This runs per actor per frame; the old form allocated two arrays and a
   *  string per gauge every frame just to let the sheet discover that
   *  nothing changed. */
  private condMask: number | undefined;
  private gaugeHashA = -1;
  private gaugeHashB = -1;
  private condSheet: StatSheet | null = null;

  /** THE ACTOR'S OWN lowLife line — where "on low life" begins for THIS
   *  body (the lowLifeLine stat: base stats.LOW_LIFE_FRAC, so a pact belt
   *  moves the wearer's line and minion-lane mods move a minion's). Every
   *  lowLife test asks the actor it concerns — the condition mask below,
   *  Unstable Flesh detonation, the hit-while-low surge, the blood
   *  vignette — so lines may diverge per ACTOR, never per SYSTEM. */
  lowLifeLine(): number { return this.sheet.get('lowLifeLine'); }

  /** Does this condition hold on the LAST folded mask? The one read for
   *  engine seams that consume a condition (the stride's spend) — the same
   *  bits the sheet's `when` modifiers test, so a seam and a roll agree. */
  conditionHolds(id: ConditionId): boolean {
    return this.condMask !== undefined && (this.condMask & COND_BIT[id]) !== 0;
  }

  /** Recompute the actor-state conditions conditional modifiers test. */
  refreshConditions(): void {
    const maxLife = this.maxLife();
    const maxMana = this.maxMana();
    const maxEs = this.maxEs();
    const maxPoise = this.maxPoise();
    const maxInsight = this.maxInsight();
    // THE BIT ORDER is CONDITION_IDS (stats.ts): bit i ⇔ CONDITION_IDS[i],
    // so the union, the mask and the validator share one list.
    let mask = 0;
    if (this.life < maxLife * this.lowLifeLine()) mask |= COND_BIT.lowLife;
    if (maxLife > 0 && this.life >= maxLife * 0.75) mask |= COND_BIT.highLife;
    if (this.life >= maxLife * FULL_LIFE_FRAC) mask |= COND_BIT.fullLife;
    if (maxMana > 0 && this.mana < maxMana * LOW_MANA_FRAC) mask |= COND_BIT.lowMana;
    if (maxMana > 0 && this.mana >= maxMana * FULL_MANA_FRAC) mask |= COND_BIT.fullMana;
    if (this.es > 0.5) mask |= COND_BIT.hasEs;
    if (maxEs > 0 && this.es >= maxEs * FULL_ES_FRAC) mask |= COND_BIT.fullEs;
    if (maxEs > 0 && this.es < maxEs * LOW_ES_FRAC) mask |= COND_BIT.lowEs;
    if (maxInsight > 0 && this.insight <= maxInsight * 0.35) mask |= COND_BIT.lowInsight;
    if (maxPoise > 0 && (this.poiseBroken || this.poise <= maxPoise * 0.35)) mask |= COND_BIT.lowPoise;
    if (this.casting?.mode === 'guard') mask |= COND_BIT.guarding;
    if (this.casting?.mode === 'channel') mask |= COND_BIT.channeling;
    if (this.mountId !== undefined) mask |= COND_BIT.mounted;
    if (this.ward > 0.5) mask |= COND_BIT.hasWard;
    if (this.endurance > 0.5) mask |= COND_BIT.hasEndurance;
    // The break-bar stands: "while poised" mods hold (lapse on the break).
    if (this.poise > 0.5 && !this.poiseBroken) mask |= COND_BIT.poised;
    // ...and its inverse: the broken-and-recovering window is a stance of
    // its own (the berserker's "while your poise is broken" hook).
    if (this.poiseBroken) mask |= COND_BIT.poiseBroken;
    // The ES recharge is FLOWING — "while recharging" mods ride the stream.
    if (this.esRecharging) mask |= COND_BIT.esRecharging;
    // Planted vs on the move (Colossus Stance): the PLANT CLOCK accrues in
    // updateTimers (paused while an uncommitted cast bar runs — the
    // commitment precedes the press) and is zeroed by every deliberate
    // step. Between the two windows sits a NEUTRAL transition band —
    // neither bonus nor malus. 'moving' keeps reading raw idleFor: a
    // cast does not make you fleet-footed.
    if (this.plantFor > STANCE_PLANT_TIME) mask |= COND_BIT.stationary;
    else if (this.idleFor < STANCE_MOVE_WINDOW) mask |= COND_BIT.moving;
    // THE STRIDE (THE LEGEND FABRIC): the walked distance against the
    // sheet's reach — the accumulator only moves while a reach is armed
    // (moveActor's gate), so an unarmed body never reads the stat here.
    if (this.strideDist > 0) {
      const reach = this.sheet.get('strideReach');
      if (reach > 0 && this.strideDist >= reach) mask |= COND_BIT.strided;
    }
    // THE COMBO GRAMMAR's starter conditions — bits stamped at the record
    // site, held on the countdown, and read ONLY while comboWatch: an
    // unwatched actor's mask can never churn on cast history.
    if (this.comboWatch && this.comboCondLeft > 0) {
      if (this.comboCondBits & 1) mask |= COND_BIT.comboVaried;
      if (this.comboCondBits & 2) mask |= COND_BIT.comboRepeated;
    }
    // THE RECENCY LEDGER (engine/recency.ts): each counter against its
    // window (shifted by this actor's recentlyWindow stat) — the seconds-since
    // ticks in updateTimers, the seams stamp it.
    const rwDelta = this.sheet.get('recentlyWindow') - RECENT_CFG.windowSec;
    for (const row of RECENT_ROWS) {
      const win = Math.max(1, Math.min(12, row.window + rwDelta));
      if ((this.since[row.idx] < win) === row.within) mask |= row.bit;
    }
    const sheetChanged = this.condSheet !== this.sheet;
    if (sheetChanged) {
      this.condSheet = this.sheet;
    }
    if (mask !== this.condMask || sheetChanged) {
      // THE EDGE IS AN EVENT: every bit that just flipped ON is queued for
      // the world's 'condition' proc sweep (a real state change, depth 0).
      // The first fold (no previous mask) raises nothing — a body is born into
      // its state, it does not "enter" it.
      const rose = this.condMask === undefined ? 0 : (mask & ~this.condMask);
      this.condMask = mask;
      if (rose !== 0) {
        for (let i = 0; i < CONDITION_IDS.length && this.condRose.length < 16; i++) {
          if (rose & (1 << i)) this.condRose.push(CONDITION_IDS[i]);
        }
      }
      this.sheet.setConditionMask(mask);
    }

    this.syncSheetGauges(sheetChanged);
  }

  private syncSheetGauges(force: boolean): void {
    // LIVE GAUGES for gauge-scaled modifiers ("2% increased damage per
    // poison stack on you"): own status stacks + banked charges. Integer,
    // event-driven quantities ONLY — per-frame floats would churn the stat
    // cache every tick (the gauge golden rule). Two mixed 32-bit checksum
    // lanes over interned integer gauge slots detect change without building
    // entries or hashing strings character-by-character.
    let ha = 0x9e3779b9 | 0, hb = 0x85ebca6b | 0;
    for (let si = 0; si < this.statuses.length; si++) {
      const s = this.statuses[si];
      if (s.stacks <= 0) continue;
      const k = 0x100000 | gaugeSlotOf(s.id);
      ha = Math.imul(ha ^ k, 0x01000193); hb = (Math.imul(hb, 31) + k) | 0;
      ha = Math.imul(ha ^ s.stacks, 0x01000193); hb = (Math.imul(hb, 31) + s.stacks) | 0;
    }
    if (this.charges.size > 0) {
      for (const [id, n] of this.charges) {
        if (n <= 0) continue;
        const k = 0x200000 | gaugeSlotOf(id);
        ha = Math.imul(ha ^ k, 0x01000193); hb = (Math.imul(hb, 31) + k) | 0;
        ha = Math.imul(ha ^ n, 0x01000193); hb = (Math.imul(hb, 31) + n) | 0;
      }
    }
    if (this.brims && this.brims.size > 0) {
      for (const [id, b] of this.brims) {
        const pips = Math.round(b.fill * 5);
        if (pips <= 0) continue;
        const k = 0x300000 | gaugeSlotOf(id);
        ha = Math.imul(ha ^ k, 0x01000193); hb = (Math.imul(hb, 31) + k) | 0;
        ha = Math.imul(ha ^ pips, 0x01000193); hb = (Math.imul(hb, 31) + pips) | 0;
      }
    }
    if (this.reserves && this.reserves.size > 0) {
      for (const [id, r] of this.reserves) {
        if (r.pips <= 0) continue;
        const k = 0x400000 | gaugeSlotOf(id);
        ha = Math.imul(ha ^ k, 0x01000193); hb = (Math.imul(hb, 31) + k) | 0;
        ha = Math.imul(ha ^ r.pips, 0x01000193); hb = (Math.imul(hb, 31) + r.pips) | 0;
      }
    }
    const lvGauge = Math.max(1, Math.min(200, Math.floor(this.level ?? 1)));
    let anyInstant = true;
    INSTANT_GAUGE_VALS.fill(0);
    INSTANT_GAUGE_VALS[0] = lvGauge;
    if (this.sheet.hasGaugeMods() || this.skillGaugeRefs().size > 0) {
      INSTANT_GAUGE_VALS[1] = this.woundStacks > 0 && this.gaugeReferenced('wounds') ? Math.min(25, this.woundStacks) : 0;
      INSTANT_GAUGE_VALS[2] = this.inertiaStacks > 0 && this.gaugeReferenced('inertia') ? Math.min(20, this.inertiaStacks) : 0;
      INSTANT_GAUGE_VALS[3] = this.harmonyStacks > 0 && this.gaugeReferenced('harmony') ? Math.min(10, this.harmonyStacks) : 0;
      INSTANT_GAUGE_VALS[4] = this.moltStacks > 0 && this.gaugeReferenced('molt') ? Math.min(10, this.moltStacks) : 0;
      INSTANT_GAUGE_VALS[5] = this.prismCount > 0 && this.gaugeReferenced('prism') ? Math.min(5, this.prismCount) : 0;
      INSTANT_GAUGE_VALS[6] = this.aegisCharges > 0 && this.gaugeReferenced('aegisCharges') ? Math.min(5, this.aegisCharges) : 0;
      INSTANT_GAUGE_VALS[7] = this.overloadStacks > 0 && this.gaugeReferenced('overload') ? Math.min(4, this.overloadStacks) : 0;
      INSTANT_GAUGE_VALS[8] = this.tranceStacks > 0 && this.gaugeReferenced('trance') ? Math.min(15, this.tranceStacks) : 0;
      INSTANT_GAUGE_VALS[9] = this.offeringStacks > 0 && this.gaugeReferenced('offering') ? Math.min(12, this.offeringStacks) : 0;
      INSTANT_GAUGE_VALS[10] = this.staticCharges > 0 && this.gaugeReferenced('staticCharge') ? Math.min(5, this.staticCharges) : 0;
      INSTANT_GAUGE_VALS[11] = this.recentMinionDeaths > 0 && this.gaugeReferenced('recentMinionDeaths') ? Math.min(25, this.recentMinionDeaths) : 0;
      INSTANT_GAUGE_VALS[12] = this.cadenceHits > 0 && this.gaugeReferenced('cadence') ? Math.min(3, this.cadenceHits) : 0;
      INSTANT_GAUGE_VALS[13] = this.silverAmmo > 0 && this.gaugeReferenced('silverAmmo') ? Math.min(5, this.silverAmmo) : 0;
      INSTANT_GAUGE_VALS[14] = this.harvestStacks > 0 && this.gaugeReferenced('harvest') ? Math.min(8, this.harvestStacks) : 0;
      INSTANT_GAUGE_VALS[15] = this.trophyStacks > 0 && this.gaugeReferenced('trophy') ? Math.min(5, this.trophyStacks) : 0;
      INSTANT_GAUGE_VALS[16] = this.neuralSurgeStacks > 0 && this.gaugeReferenced('neuralSurge') ? Math.min(5, this.neuralSurgeStacks) : 0;
      INSTANT_GAUGE_VALS[17] = this.fueledStacks > 0 && this.gaugeReferenced('fueled') ? Math.min(10, this.fueledStacks) : 0;
      INSTANT_GAUGE_VALS[18] = this.blockCharges > 0 && this.gaugeReferenced('blockCharges') ? Math.min(4, this.blockCharges) : 0;
      INSTANT_GAUGE_VALS[19] = this.critChargeCount > 0 && this.gaugeReferenced('critCharge') ? Math.min(3, this.critChargeCount) : 0;
      INSTANT_GAUGE_VALS[20] = this.chordCount > 0 && this.gaugeReferenced('chord') ? Math.min(3, this.chordCount) : 0;
      INSTANT_GAUGE_VALS[21] = this.tidalSwings > 0 && this.gaugeReferenced('tidalSwings') ? Math.min(6, this.tidalSwings) : 0;
    }
    for (let gi = 0; gi < INSTANT_GAUGE_IDS.length; gi++) {
      const gv = INSTANT_GAUGE_VALS[gi];
      if (gv > 0) {
        const k = 0x500000 | gi;
        ha = Math.imul(ha ^ k, 0x01000193); hb = (Math.imul(hb, 31) + k) | 0;
        ha = Math.imul(ha ^ gv, 0x01000193); hb = (Math.imul(hb, 31) + gv) | 0;
      }
    }
    if (this.derivedGauges && this.derivedGauges.size > 0) {
      for (const [id, n] of this.derivedGauges) {
        if (n <= 0 || (anyInstant && hasActiveInstantGauge(id))) continue;
        const k = 0x600000 | gaugeSlotOf(id);
        ha = Math.imul(ha ^ k, 0x01000193); hb = (Math.imul(hb, 31) + k) | 0;
        ha = Math.imul(ha ^ n, 0x01000193); hb = (Math.imul(hb, 31) + n) | 0;
      }
    }
    if (ha !== this.gaugeHashA || hb !== this.gaugeHashB || force) {
      this.gaugeHashA = ha; this.gaugeHashB = hb;
      const gauges: [string, number][] = [];
      for (const s of this.statuses) {
        if (s.stacks > 0) gauges.push(['status:' + s.id, s.stacks]);
      }
      for (const [id, n] of this.charges) {
        if (n > 0) gauges.push(['charge:' + id, n]);
      }
      if (this.brims) {
        for (const [id, b] of this.brims) {
          const pips = Math.round(b.fill * 5);
          if (pips > 0) gauges.push(['brim:' + id, pips]);
        }
      }
      if (this.reserves) {
        for (const [id, r] of this.reserves) {
          if (r.pips > 0) gauges.push(['reserve:' + id, r.pips]);
        }
      }
      if (anyInstant) {
        for (let gi = 0; gi < INSTANT_GAUGE_IDS.length; gi++) {
          const gv = INSTANT_GAUGE_VALS[gi];
          if (gv > 0) gauges.push([INSTANT_GAUGE_IDS[gi], gv]);
        }
      }
      if (this.derivedGauges) {
        for (const [id, n] of this.derivedGauges) {
          if (n > 0 && !(anyInstant && hasActiveInstantGauge(id))) gauges.push([id, n]);
        }
      }
      this.sheet.setGauges(gauges);
    }
  }

  /** RAW-CLOCK status tick for a body whose OWN time is fully held
   *  (engine/timeflow.ts, actorScale 0 — the world skips its update
   *  wholesale): only CHRONO statuses — the ones bending this body's time
   *  (StatusDef.timeScale) — burn down, on unbent seconds, so a stasis
   *  always expires out of the very freeze it causes. Everything else on
   *  the body waits, exactly as frozen time should have it. */
  tickChronoStatuses(rawDt: number): void {
    for (let i = this.statuses.length - 1; i >= 0; i--) {
      const s = this.statuses[i];
      if (s.id === 'uprooted_rot' && this.rootedSpec && !this.rootedHeld) {
        s.remaining = Math.max(s.remaining, 2.0);
      }
      if (STATUS_DEFS[s.id]?.timeScale === undefined) continue;
      s.remaining -= rawDt;
      if (s.remaining <= 0) {
        this.statuses.splice(i, 1);
        this.expiredStatuses.push(s); // world processes ruptures
        if (!this.statuses.some(o => o.id === s.id)) this.sheet.removeSource('status:' + s.id);
      }
    }
  }

  /** Count deliberate changes of side, ignoring holds, neutral and stick drift.
   *  Finish via ordinary expiry so an authored rupture still resolves. */
  struggleAgainstPin(axis: number): void {
    if (!Number.isFinite(axis) || Math.abs(axis) < 0.5) return;
    const side = Math.sign(axis);
    for (const s of this.statuses) {
      const goal = STATUS_DEFS[s.id]?.immobilize?.alternatingPresses;
      const progress = s.breakaway ?? 0;
      if (!(goal && goal > 0) || s.remaining <= 0 || Math.sign(progress) === side) continue;
      s.breakaway = side * (Math.abs(progress) + 1);
      if (Math.abs(s.breakaway) >= goal) {
        s.remaining = 0;
        if (s.stackTimes) s.stackTimes.length = 0;
      }
    }
  }

  removeStatusInstance(status: ActiveStatus): void {
    const index = this.statuses.indexOf(status);
    if (index < 0) return;
    this.statuses.splice(index, 1);
    this.writDeparture?.(this,status);
    if (!this.statuses.some(s => s.id === status.id)) this.sheet.removeSource('status:' + status.id);
  }

  /** End every instance of a status NOW, silently — the deliberate dispel
   *  lane (a retuned crystal sheds its old tone; no expiry side-effects,
   *  no rupture pops — those belong to real expiries). Same two steps the
   *  expiry path runs: splice + modifier-source cleanup. */
  endStatus(id: string): void {
    let any = false;
    for (let i = this.statuses.length - 1; i >= 0; i--) {
      if (this.statuses[i].id !== id) continue;
      const [ended]=this.statuses.splice(i, 1);
      this.writDeparture?.(this,ended);
      any = true;
    }
    if (any && !this.statuses.some(o => o.id === id)) {
      this.sheet.removeSource('status:' + id);
    }
  }

  /** Consume harmful statuses without expiry payloads, preserving blessings.
   * The same cleanup serves skill cleanses and companion recovery. */
  cleanseDebuffs(count = Infinity): number {
    let stripped = 0;
    for (let i = this.statuses.length - 1; i >= 0 && stripped < count; i--) {
      const s = this.statuses[i];
      if (STATUS_DEFS[s.id]?.beneficial) continue;
      this.statuses.splice(i, 1);
      this.writDeparture?.(this,s);
      if (!this.statuses.some(o => o.id === s.id)) this.sheet.removeSource('status:' + s.id);
      stripped++;
    }
    return stripped;
  }

  /** Tick durations; returns the frame's DoT damage to inflict, BY DAMAGE
   *  TYPE (statuses without a dotType pool under 'untyped') — so the DoT
   *  pipeline can honour element-tagged interactions (esDotBypass per
   *  element, tagged damageTaken). Null when nothing ticked.
   *  `chronoDt` is the UNBENT frame time (engine/timeflow.ts): statuses
   *  that bend this body's clock (StatusDef.timeScale) burn their own
   *  duration on it, so a temporal drag lasts its authored seconds — never
   *  stretched by the very slow-motion it causes. Callers outside the
   *  timeflow bend omit it (defaults to dt). */
  updateTimers(dt: number, chronoDt = dt,
    onDotTick?: (status: ActiveStatus, amount: number, type: DamageType | 'untyped') => void,
    shareDot?: (status: ActiveStatus, amount: number, type: DamageType | 'untyped') => number,
    onSupportTransfer?: SupportTransfer,
  ): Partial<Record<DamageType | 'untyped', number>> | null {
    tickProcCues(this, chronoDt);
    tickRestoreGains(this, chronoDt);
    // THE STRIDE's spend (a landed blow read 'strided' last frame): the
    // reset lands here, BEFORE the mask refolds, so one swing's contacts
    // all saw the stride and the next frame starts the walk afresh.
    if (this.strideSpent) { this.strideDist = 0; this.strideSpent = false; }
    this.refreshConditions();
    // The RECENT-WOUND clock (GateSpec.recentDamage — Reprisal's license):
    // seconds since this actor last took damage; the world zeroes it at
    // both damage seams (hits and DoT alike).
    this.recentHurt = Math.min(999, this.recentHurt + dt);
    // THE RECENCY LEDGER's counters and the last gasp's clock.
    for (let i = 0; i < this.since.length; i++) {
      if (this.since[i] < RECENT_NEVER) this.since[i] = Math.min(RECENT_NEVER, this.since[i] + dt);
    }
    if (this.lastGaspCd > 0) this.lastGaspCd = Math.max(0, this.lastGaspCd - dt);
    if (this.woundDecay > 0) {
      this.woundDecay = Math.max(0, this.woundDecay - dt);
      if (this.woundDecay <= 0) this.woundStacks = 0;
    }
    if (this.inertiaDecay > 0) {
      this.inertiaDecay = Math.max(0, this.inertiaDecay - dt);
      if (this.inertiaDecay <= 0) { this.inertiaStacks = 0; this.inertiaDist = 0; }
    }
    if (this.harmonyDecay > 0) {
      this.harmonyDecay = Math.max(0, this.harmonyDecay - dt);
      if (this.harmonyDecay <= 0) { this.harmonyStacks = 0; this.lastHarmonyKey = ''; }
    }
    if (this.rivenDecay > 0) {
      this.rivenDecay = Math.max(0, this.rivenDecay - dt);
      if (this.rivenDecay <= 0) this.rivenStacks = 0;
    }
    if (this.recentSummonLeft > 0) {
      this.recentSummonLeft = Math.max(0, this.recentSummonLeft - dt);
    }
    if (this.recentInvulnLeft > 0) {
      this.recentInvulnLeft = Math.max(0, this.recentInvulnLeft - dt);
    }
    if (this.recentMinionDeathAges.length > 0) {
      const rw = this.recentWindowFor();
      let write = 0;
      for (let i = 0; i < this.recentMinionDeathAges.length; i++) {
        const age = this.recentMinionDeathAges[i] + dt;
        if (age < rw) this.recentMinionDeathAges[write++] = age;
      }
      this.recentMinionDeathAges.length = write;
      this.recentMinionDeaths = write;
    }
    if (this.moltDecay > 0) {
      this.moltDecay = Math.max(0, this.moltDecay - dt);
      if (this.moltDecay <= 0) this.moltStacks = 0;
    }
    if (this.prismTimers) {
      let c = 0;
      for (const k in this.prismTimers) {
        const dk = k as DamageType;
        const rem = (this.prismTimers[dk] ?? 0) - dt;
        if (rem > 0) { this.prismTimers[dk] = rem; c++; }
        else delete this.prismTimers[dk];
      }
      this.prismCount = c;
    }
    if (this.aegisDecay > 0) {
      this.aegisDecay = Math.max(0, this.aegisDecay - dt);
      if (this.aegisDecay <= 0) this.aegisCharges = 0;
    }
    if (this.overloadDecay > 0) {
      this.overloadDecay = Math.max(0, this.overloadDecay - dt);
      if (this.overloadDecay <= 0) this.overloadStacks = 0;
    }
    if (this.offeringDecay > 0) {
      this.offeringDecay = Math.max(0, this.offeringDecay - dt);
      if (this.offeringDecay <= 0 && this.offeringStacks > 0) {
        this.offeringStacks = Math.max(0, this.offeringStacks - 1);
        if (this.offeringStacks > 0) this.offeringDecay = 2.5;
      }
    }
    if (this.staticDecay > 0) {
      this.staticDecay = Math.max(0, this.staticDecay - dt);
      if (this.staticDecay <= 0) this.staticCharges = 0;
    }
    if (this.slipstreamDodgeLeft > 0) {
      this.slipstreamDodgeLeft = Math.max(0, this.slipstreamDodgeLeft - dt);
    }
    // PASS 16-17 TIMERS & PASSIVE REGEN (Wolcen Gate of Fates Deep-Dive)
    if (this.cadenceDecay > 0) {
      this.cadenceDecay = Math.max(0, this.cadenceDecay - dt);
      if (this.cadenceDecay <= 0) this.cadenceHits = 0;
    }
    if (this.silverAmmo < 5 && (this.sheet.get('silverQuiverPower') > 0 || this.gaugeReferenced('silverAmmo'))) {
      this.silverRegenTick += dt;
      if (this.silverRegenTick >= 2.0) {
        this.silverRegenTick -= 2.0;
        this.silverAmmo = Math.min(5, this.silverAmmo + 1);
      }
    } else {
      this.silverRegenTick = 0;
    }
    if (this.smokeVeilLeft > 0) {
      this.smokeVeilLeft = Math.max(0, this.smokeVeilLeft - dt);
      if (this.smokeVeilLeft <= 0) this.removeBuff('waltzing_smoke');
    }
    if (this.harvestDecay > 0) {
      this.harvestDecay = Math.max(0, this.harvestDecay - dt);
      if (this.harvestDecay <= 0 && this.harvestStacks > 0) {
        this.harvestStacks = Math.max(0, this.harvestStacks - 1);
        if (this.harvestStacks > 0) this.harvestDecay = 2.5;
      }
    }
    if (this.lureDecay > 0) {
      this.lureDecay = Math.max(0, this.lureDecay - dt);
      if (this.lureDecay <= 0) { this.lureSpell = 0; this.lureAttack = 0; }
    }
    if (this.trophyDecay > 0) {
      this.trophyDecay = Math.max(0, this.trophyDecay - dt);
      if (this.trophyDecay <= 0 && this.trophyStacks > 0) {
        this.trophyStacks = Math.max(0, this.trophyStacks - 1);
        if (this.trophyStacks > 0) this.trophyDecay = 4.0;
      }
    }
    if (this.neuralSurgeDecay > 0) {
      this.neuralSurgeDecay = Math.max(0, this.neuralSurgeDecay - dt);
      if (this.neuralSurgeDecay <= 0) this.neuralSurgeStacks = 0;
    }
    if (this.spellImprint) {
      this.spellImprint.remain -= dt;
      if (this.spellImprint.remain <= 0 || this.spellImprint.charges <= 0) this.spellImprint = undefined;
    }
    if (this.attackImprint) {
      this.attackImprint.remain -= dt;
      if (this.attackImprint.remain <= 0 || this.attackImprint.charges <= 0) this.attackImprint = undefined;
    }
    // PASS 18-19 TIMERS (Voidling Bound Perks Deep-Dive)
    if (this.cryoCocoonLeft > 0) {
      this.cryoCocoonLeft = Math.max(0, this.cryoCocoonLeft - dt);
      if (this.cryoCocoonLeft <= 0) {
        this.removeBuff('cryo_cocoon');
        this.cryoCocoonBurstPending = true;
      }
    }
    if (this.fueledDecay > 0) {
      this.fueledDecay = Math.max(0, this.fueledDecay - dt);
      if (this.fueledDecay <= 0 && this.fueledStacks > 0) {
        this.fueledStacks = Math.max(0, this.fueledStacks - 1);
        if (this.fueledStacks > 0) this.fueledDecay = 2.0;
        else this.removeBuff('fueled_momentum');
      }
    }
    if (this.phaseDilatedLeft > 0) {
      this.phaseDilatedLeft = Math.max(0, this.phaseDilatedLeft - dt);
      if (this.phaseDilatedLeft <= 0) this.phaseDilatedBonus = 0;
    }
    if (this.disintDecay > 0) {
      this.disintDecay = Math.max(0, this.disintDecay - dt);
      if (this.disintDecay <= 0) this.disintStacks = 0;
    }
    if (this.plasmaShredLeft > 0) {
      this.plasmaShredLeft = Math.max(0, this.plasmaShredLeft - dt);
    }
    if (this.blockChargeDecay > 0) {
      this.blockChargeDecay = Math.max(0, this.blockChargeDecay - dt);
      if (this.blockChargeDecay <= 0) this.blockCharges = 0;
    }
    if (this.critChargeDecay > 0) {
      this.critChargeDecay = Math.max(0, this.critChargeDecay - dt);
      if (this.critChargeDecay <= 0) this.critChargeCount = 0;
    }
    if (this.chordDecay > 0) {
      this.chordDecay = Math.max(0, this.chordDecay - dt);
      if (this.chordDecay <= 0) { this.chordCount = 0; this.chordLastType = ''; }
    }
    if (this.tidalDecay > 0) {
      this.tidalDecay = Math.max(0, this.tidalDecay - dt);
      if (this.tidalDecay <= 0 && this.tidalSwings > 0) {
        this.tidalSwings = Math.max(0, this.tidalSwings - 1);
        if (this.tidalSwings > 0) this.tidalDecay = 2.5;
      }
    }
    this.sampleTidalMana();
    if (this.attritionByCaster) {
      for (const [cid, entry] of this.attritionByCaster) {
        entry.decay -= dt;
        if (entry.decay <= 0) this.attritionByCaster.delete(cid);
      }
    }
    if (this.gaugeSampleIn > 0) this.gaugeSampleIn -= dt;
    // Combo-condition freshness (comboVaried/comboRepeated): the window
    // decays here so the conditions expire even when no new cast lands.
    if (this.comboCondLeft > 0) this.comboCondLeft = Math.max(0, this.comboCondLeft - dt);
    // Hire-clock high-water mark (the lifespan sliver's denominator).
    if (this.lifespan > this.lifespanTotal) this.lifespanTotal = this.lifespan;
    // Cooldowns tick faster with cooldownRecovery. THE TAGGED CLOCK
    // (2026-08-08): a tag-FILTERED recovery mod (flask-scoped CDR) is
    // invisible to the one untagged read, so while the sheet carries any,
    // each clock ticks in its OWNING instance's context instead (the
    // drip-reload lane's read below); an id no bar instance answers falls
    // back untagged. The common untagged sheet keeps today's single read
    // (hasTaggedMods is cached per source generation — null-cost until a
    // tag-scoped recovery grant actually exists).
    const cdr = this.sheet.get('cooldownRecovery');
    for (const [id, time] of this.rowelWindows) {
      if (time <= dt || !this.cooldowns.has(id)) this.rowelWindows.delete(id);
      else this.rowelWindows.set(id, time - dt);
    }
    const taggedCdr = this.sheet.hasTaggedMods('cooldownRecovery');
    for (const [id, t] of this.cooldowns) {
      const rate = id.startsWith('fevered_clause:') ? 1 : this.cooldownTickRate(id, cdr, taggedCdr);
      const left = t - dt * rate;
      if (left <= 0) this.cooldowns.delete(id); else this.cooldowns.set(id, left);
    }
    // SELF-STACKS bleed (SelfStackSpec): each skill's own pile fades while
    // the skill rests — peel one stack per lapsed duration (default) or
    // drop the lot ('all'). The stamp side lives in executeSkill.
    for (const inst of this.skills) {
      const st = inst?.state;
      if (!st?.stackN) continue;
      const spec = instanceSelfStack(inst!);
      if (!spec) { st.stackN = 0; continue; }
      st.stackT = (st.stackT ?? spec.duration) - dt;
      if (st.stackT <= 0) {
        if ((spec.decay ?? 'peel') === 'all') st.stackN = 0;
        else { st.stackN -= 1; st.stackT = spec.duration; }
      }
    }
    // BREWED READINESS (fermentPower / fermentAoe / 'ferment' gauge): slotted
    // arts with base cooldown > 8s accrue 1 stack per full effective cooldown
    // interval (up to 5 stacks) while ready and unpressed.
    if (this.skills.length && (this.sheet.get('fermentPower') > 0
      || this.sheet.get('fermentAoe') > 0 || this.gaugeReferenced('ferment'))) {
      for (const inst of this.skills) {
        if (!inst) continue;
        const interval = this.fermentInterval(inst);
        if (interval <= 0 || this.cooldowns.has(inst.def.id)) {
          if (inst.state?.fermentT && this.casting?.inst !== inst) inst.state.fermentT = 0;
          continue;
        }
        if (this.casting?.inst === inst) continue;
        const st = (inst.state ??= {});
        st.fermentT = Math.min(FERMENT_CFG.maxStacks, (st.fermentT ?? 0) + dt / interval);
      }
    }
    if (this.useLock > 0) this.useLock -= dt;
    if (this.ostinatoLeft > 0) {
      this.ostinatoLeft = Math.max(0, this.ostinatoLeft - dt);
      if (this.ostinatoLeft <= 0) { this.ostinatoSid = ''; this.ostinatoRun = 0; }
    }
    if (this.reflexLock > 0) this.reflexLock -= dt;
    if (this.hitFlash > 0) this.hitFlash -= dt;
    if (this.aiCooldown > 0) this.aiCooldown -= dt;
    // Evasion-entropy freshness: unattacked long enough, the accumulator
    // re-seeds on the next check (a fresh fight reads fresh).
    if (this.evadeWindow > 0) this.evadeWindow -= dt;

    // Charge personalities: decay clocks, drains, per-second taps.
    this.updateCharges(dt,onSupportTransfer);

    // Resource pumps: every engaged skill's conduits, innate + grafted.
    this.updateConduits(dt,onSupportTransfer);

    // Buffs
    for (const [id, buff] of this.buffs) {
      // Independent stack clocks: cull each expiry on its own, re-sync
      // when the count moves; the buff ends when the last stack closes.
      if (buff.expiries) {
        let moved = false;
        for (let i = buff.expiries.length - 1; i >= 0; i--) {
          buff.expiries[i] -= dt;
          if (buff.expiries[i] <= 0) { buff.expiries.splice(i, 1); moved = true; }
        }
        if (buff.expiries.length === 0) {
          this.buffs.delete(id);
          this.syncBuffSource(id);
          if (!/^(golem_|skel_|swarm_symbiosis_veil|totem_grounded_ward|beast_stance_boon|radiant_standard|desperate_clarity|juggernaut_momentum|oppressive_presence|cornered_frenzy)/.test(id)) {
            this.buffExpiredSince = true;
          }
        } else if (moved) {
          buff.stacks = buff.expiries.length;
          buff.remaining = Math.max(...buff.expiries);
          this.syncBuffSource(id);
        } else {
          buff.remaining -= dt;
        }
        continue;
      }
      buff.remaining -= dt;
      if (buff.remaining <= 0) {
        this.buffs.delete(id);
        this.syncBuffSource(id);
        if (!/^(golem_|skel_|swarm_symbiosis_veil|totem_grounded_ward|beast_stance_boon|radiant_standard|desperate_clarity|juggernaut_momentum|oppressive_presence|cornered_frenzy)/.test(id)) {
          this.buffExpiredSince = true;
        }
      }
    }

    // Statuses + DoT accumulation, pooled BY TYPE (the status's dotType).
    let dot: Partial<Record<DamageType | 'untyped', number>> | null = null;
    const unwinder = this.statuses.find(o => o.id === 'hastened_unwinding' && o.remaining > 0);
    const bleedAggravated = this.idleFor < STANCE_MOVE_WINDOW
      || this.statuses.some(o => o.id === 'aggravated' && o.remaining > 0);
    for (let i = this.statuses.length - 1; i >= 0; i--) {
      const s = this.statuses[i];
      if (s.id === 'uprooted_rot' && this.rootedSpec && !this.rootedHeld) {
        s.remaining = Math.max(s.remaining, 2.0);
      }
      // Chrono statuses expire on the unbent clock (see chronoDt above).
      const unwindExtra = (unwinder && s.id !== 'hastened_unwinding' && !STATUS_DEFS[s.id]?.beneficial)
        ? dt * (unwinder.power ?? 0.75)
        : 0;
      const advance = Math.min(s.remaining, (s.advance ?? 0) + unwindExtra);
      const advancedStacks = advance && (s.stackTimes?.reduce((sum,t)=>sum+Math.min(t,advance),0) ?? advance*s.stacks);
      const priorProgress = s.total ? Math.max(0,1-s.remaining/s.total) : 0;
      s.advance = undefined;
      const statusDt = (STATUS_DEFS[s.id]?.timeScale !== undefined ? chronoDt : dt) + advance;
      if (s.stackTimes) {
        const previousStacks = s.stacks;
        let kept = 0, remaining = 0;
        for (const timer of s.stackTimes) {
          const left = timer - statusDt;
          if (left > 0) { s.stackTimes[kept++] = left; remaining = Math.max(remaining, left); }
        }
        s.stackTimes.length = kept; s.stacks = kept; s.remaining = remaining;
        const def = STATUS_DEFS[s.id];
        if (def?.mods && previousStacks !== kept) this.sheet.setSource('status:' + s.id, def.mods.map(m => ({ ...m,
          value: m.value * (def.modsPerStack ? s.stacks : 1) * (s.power ?? 1) })));
      } else s.remaining -= statusDt;
      if (s.dps > 0) {
        const sdef = STATUS_DEFS[s.id];
        const key = sdef?.dotType ?? (s.rupture ? sdef?.armedTickType : undefined) ?? 'untyped';
        // DPS CURVES (Curse-of-Agony ramps, dying tapers): the tick scales
        // 0→2 or 2→0 across the status's span — same flat total either way.
        let curve = 1;
        if (sdef?.dpsCurve && s.total) {
          const prog = Math.min(1, Math.max(0, 1 - s.remaining / s.total));
          curve = sdef.dpsCurve === 'ramp' ? 2 * prog : 2 * (1 - prog);
        }
        const midpoint = s.total ? Math.min(1,priorProgress+advance/(2*s.total)) : 0;
        const advancedCurve = sdef?.dpsCurve==='ramp'?2*midpoint:sdef?.dpsCurve==='taper'?2*(1-midpoint):1;
        const bleedRate = (s.id === 'bleed' && bleedAggravated) ? 1.5 : 1;
        const rawTick = s.dps * (s.stacks * curve * dt + advancedStacks*advancedCurve) * bleedRate;
        const tick = shareDot?.(s,rawTick,key) ?? rawTick;
        if (s.id === 'hallowed_flame') {
          const half = tick * 0.5;
          dot ??= {};
          dot.physical = (dot.physical ?? 0) + half;
          dot.fire = (dot.fire ?? 0) + half;
          onDotTick?.(s, half, 'physical');
          onDotTick?.(s, half, 'fire');
        } else if (s.id === 'torment' && (s.tormentBackload ?? 0) > 0) {
          s.tormentAcc = (s.tormentAcc ?? 0) + tick;
          const beat = Math.max(0.2, s.dps * 0.5);
          let payNow = 0;
          while (s.tormentAcc >= beat) {
            s.tormentAcc -= beat;
            if (chance(0.5)) {
              payNow += beat;
            } else {
              s.rupture = (s.rupture ?? 0) + beat * s.tormentBackload!;
              s.ruptureType = 'chaos';
            }
          }
          if (payNow > 0) {
            dot ??= {};
            dot[key] = (dot[key] ?? 0) + payNow;
            onDotTick?.(s, payNow, key);
          }
        } else {
          dot ??= {};
          dot[key] = (dot[key] ?? 0) + tick;
          onDotTick?.(s, tick, key);
        }
        // BROOD clauses bank the tick toward the world's hatch roll.
        if (s.brood) s.broodAcc = (s.broodAcc ?? 0) + tick;
        // DOT LEECH banks toward the applier's healing (world pays it).
        if (s.leech) s.leechAcc = (s.leechAcc ?? 0) + tick * s.leech;
      }
      // POP payout (StatusDef.pop): a reapplication's banked burst lands NOW,
      // one-shot, through the same typed pool as the ticks themselves.
      if (s.popAcc) {
        const procCue = STATUS_DEFS[s.id];
        noteProcPop(this, procCue?.pop?.procCue === false ? false : {
          profile: procCue?.dotType === 'physical' ? 'blood' : procCue?.dotType,
          color: procCue?.color, ...procCue?.pop?.procCue,
        }, s.id);
        const key = STATUS_DEFS[s.id]?.dotType ?? 'untyped';
        dot ??= {};
        dot[key] = (dot[key] ?? 0) + s.popAcc;
        onDotTick?.(s, s.popAcc, key);
        if (s.leech) s.leechAcc = (s.leechAcc ?? 0) + s.popAcc * s.leech;
        s.popAcc = 0;
      }
      if (s.remaining <= 0) {
        this.statuses.splice(i, 1);
        this.expiredStatuses.push(s); // world processes ruptures
        if (!this.statuses.some(o => o.id === s.id)) this.sheet.removeSource('status:' + s.id);
      }
    }

    // FLIGHT AS A STATE (StatusDef.flight): the flying flag — noclip
    // displacement, ground insurance, the renderer's lift-and-bob — follows
    // any worn flight status live (wing_up puts a locust in the sky, the
    // stooping dive sheds it). Re-DERIVED here rather than hooked, so every
    // removal path — expiry above, cleanses, dispel splices — self-heals on
    // the next tick without a web of callbacks.
    const pinnedWing = this.statuses.some(s => s.id === 'pin_wing' && s.stacks > 0);
    let fly = pinnedWing ? false : this.flyingBase;
    if (!fly && !pinnedWing && this.statuses.length) {
      for (const s of this.statuses) {
        if (STATUS_DEFS[s.id]?.flight) { fly = true; break; }
      }
    }
    // THE TOUCH-DOWN LATCH (the tier fabric's landing law): wings folding
    // this tick mark the body for a story re-seat — World reads the latch
    // beside its walk grid (landingTier). Derived at the flag's own fold
    // rather than hooked per removal path, exactly like the flag itself.
    if (this.flying && !fly) this.touchdown = true;
    this.flying = fly;

    tickAbsorbLayers(this, dt);
    for (const key in this.guardIntervention) {
      const rem = Math.max(0, this.guardIntervention[key] - dt);
      if (rem === 0) delete this.guardIntervention[key];
      else this.guardIntervention[key] = rem;
    }
    // Absorption shield expiry
    if (this.absorb > 0) {
      this.absorbTimer -= dt;
      if (this.absorbTimer <= 0) this.absorb = 0;
    }
    // Glass Cage expiry (unbroken cages melt harmlessly with zero shatter burst)
    if (this.glassCage) {
      this.glassCage.remaining -= dt;
      if (this.glassCage.remaining <= 0) {
        this.glassCage = undefined;
        this.endStatus('glassbound');
      }
    }

    // PASSIVE WARD GENERATION & THRESHOLD DECAY (wardPerSec / missingLifeToWardRate / wardThreshold):
    // passive Ward trickles in silently each frame; Ward only decays on the excess
    // standing ABOVE wardThreshold (when threshold === 0, identical to classic decay).
    if (!this.dead) {
      const wps = this.sheet.get('wardPerSec');
      const mlw = this.sheet.get('missingLifeToWardRate');
      const missingLife = mlw > 0 ? Math.max(0, this.maxLife() - this.life) : 0;
      const passiveWard = wps + missingLife * mlw;
      if (passiveWard > 0) this.gainWard(passiveWard * dt, true);
    }
    if (this.ward > 0) {
      const threshold = Math.max(0, this.sheet.get('wardThreshold'));
      if (this.ward > threshold) {
        const rate = this.sheet.get('wardDecay');
        const excess = this.ward - threshold;
        this.ward = Math.max(threshold, this.ward - Math.max(excess * rate, 2) * dt);
      }
      // Ward is continuous like its conduit feeds. A gameplay-sized cutoff
      // erases sub-point gains every frame, making their value frame-rate
      // dependent; only discard a numerically negligible remainder.
      if (this.ward < Number.EPSILON) this.ward = 0;
    }

    // STAGGERED damage drains on its own schedule — already-mitigated LIFE
    // damage, applied raw (never re-soaked, never re-staggered). It CAN
    // finish a kill; the world's post-tick sweep collects the body.
    if (this.stagger && this.stagger.amount > 0 && !this.dead) {
      const drain = Math.min(this.stagger.amount, this.stagger.perSec * dt);
      this.stagger.amount -= drain;
      debitLife(this, drain, 'Staggered damage', undefined, undefined, true);
      if (this.stagger.amount <= 0.1) this.stagger = undefined;
    }

    // RESTORE STREAMS (the flask pours): each trickles until spent. Life
    // rides healBy (healTaken gates the flask like every other heal).
    for (let i = this.restoreStreams.length - 1; i >= 0; i--) {
      const st = this.restoreStreams[i];
      const step = Math.min(st.remaining, st.perSec * dt);
      st.remaining -= step;
      if (st.resource === 'life') {
        const landed = this.healBy(step);
        st.onHeal?.(landed);
        noteRestoreGain(this, 'life', landed, st.feedingCue);
        // STREAM OVERMEND (2026-08-08, the pre-emptive drinker's lane):
        // pour past a full pool HARDENS instead of evaporating — ceiling
        // spill × the drinker's overheal stat accrues into the absorb
        // shield under Overmend's own cap and clock (applyHeal's formula:
        // spill measures AFTER healTaken, so a seared-wounds debuff is
        // never laundered into ward; a stream's summed ticks are one
        // pour, so accrual meets the same maxLife/2 ceiling one big spill
        // would). Without the stat, spill evaporates exactly as before.
        const spill = step * this.sheet.get('healTaken') - landed;
        if (spill > 0.0001) {
          const oh = Math.max(this.sheet.get('overheal'), st.overheal ?? 0);
          if (oh > 0) {
            const capPct = st.overhealCapPct ?? this.sheet.get('overhealCapPct');
            const restoreGainBefore = this.absorb;
            this.absorb = Math.min(this.maxLife() * capPct, this.absorb + spill * oh);
            this.absorbTimer = Math.max(this.absorbTimer, 6);
            noteRestoreGain(this, 'absorb', this.absorb - restoreGainBefore, st.feedingCue);
          }
        }
      } else if (st.resource === 'mana') {
        const restoreGainBefore = this.mana;
        this.mana = Math.min(this.availableMaxMana(), this.mana + step);
        noteRestoreGain(this, 'mana', this.mana - restoreGainBefore, st.feedingCue);
      } else {
        noteRestoreGain(this, 'es', this.gainEs(step), st.feedingCue);
      }
      if (st.remaining <= 0) this.restoreStreams.splice(i, 1);
    }

    // USE-CHARGE recovery (SkillDef.useCharges), per equipped bank:
    if (this.clamorSwapLeft > 0) this.clamorSwapLeft = Math.max(0, this.clamorSwapLeft - dt);
    if (this.clamorSwapIcdLeft > 0) this.clamorSwapIcdLeft = Math.max(0, this.clamorSwapIcdLeft - dt);
    if (this.clamorActiveLeft > 0) {
      this.clamorActiveLeft = Math.max(0, this.clamorActiveLeft - dt);
      if (this.clamorActiveLeft <= 0) this.clamorActiveDr = 0;
    }
    if (this.ringingGauge > 0) this.ringingGauge = Math.max(0, this.ringingGauge - dt * 0.05);
    //  - MAGAZINE lane: the emptying press stamped the skill's cooldown and
    //    flagged the bank; expiry pours the refill back in ONE go (an active
    //    reload — restoreSkillCharges — beats it by wiping clock and flag).
    //  - TRICKLE lane (recharge): one round back per `recharge` seconds
    //    (÷ skillChargeRate), until full.
    //  - Neither: manual ammunition — nothing here moves the bank.
    for (const inst of this.skills) {
      const uc = inst ? instanceUseCharges(inst) : undefined;
      if (!uc) continue;
      const st = this.skillChargeBank(inst!);
      const cap = this.skillChargeCap(inst!);
      if (st.reloading && !this.cooldowns.has(inst!.def.id)) {
        st.reloading = false;
        const refill = uc.magazine && uc.magazine !== true
          ? (uc.magazine.refill ?? cap) : cap;
        st.count = Math.min(cap, st.count + refill);
      }
      // THE PATIENT BANK (useCharges.still — THE SCALD KIT K2, the
      // PRESSURE family): while the bearer MOVES the bank BLEEDS —
      // `bleed` rounds per second, fractional, carried on the bank's own
      // timer (the timer counts seconds toward the next round, so a bleed
      // subtracts bleed × period seconds per second and a timer driven
      // below zero costs a whole round and carries the remainder) — and
      // the recovery clock below does not run; it resumes the moment the
      // body has stood past BANK_STILL_GRACE. A manual magazine (no
      // trickle, no drip) has no clock to read the bleed against and
      // neither builds nor bleeds here.
      if (uc.still && !this.skillBankStill()) {
        const mag0 = uc.magazine;
        const period = uc.recharge
          ?? (mag0 && mag0 !== true && mag0.drip ? inst!.def.cooldown : 0);
        if (period > 0 && (st.count > 0 || st.timer > 0)) {
          st.timer -= dt * uc.still.bleed * period;
          while (st.timer < 0 && st.count > 0) { st.count -= 1; st.timer += period; }
          if (st.timer < 0) st.timer = 0;
        }
        continue;
      }
      if (st.count >= cap) { st.timer = 0; continue; }
      // THE DRIP RELOAD (magazine {drip} — Deep Reserves' one-per-clock
      // law): below cap the reload cycles on the host's own cooldown,
      // scaled by cooldownRecovery (alacrity invests in the reload) AND
      // skillChargeRate (2026-07-22: the rate stat reads on EVERY bank
      // clock, not just the trickle lane — "of Wind" gear speeds magazines,
      // and Deep Reserves' own inverted rate prices the drip too), on the
      // BANK's timer — the cooldown map stays untouched, so rounds in the
      // pot spend freely the whole while.
      const mag = uc.magazine;
      if (mag && mag !== true && mag.drip && !st.reloading && inst!.def.cooldown > 0) {
        st.timer += dt * this.sheet.get('cooldownRecovery',
          skillContextTags(inst!.def), instanceMods(inst!))
          * this.sheet.get('skillChargeRate',
            skillContextTags(inst!.def), instanceMods(inst!));
        if (st.timer >= inst!.def.cooldown) {
          st.timer -= inst!.def.cooldown;
          st.count = Math.min(cap, st.count + (mag.refill ?? 1));
          if (st.count >= cap) st.timer = 0;
        }
        continue;
      }
      if (!uc.recharge) continue;
      st.timer += dt * this.sheet.get('skillChargeRate',
        skillContextTags(inst!.def), instanceMods(inst!));
      if (st.timer >= uc.recharge) {
        st.timer -= uc.recharge;
        st.count = Math.min(cap, st.count + 1);
        if (st.count >= cap) st.timer = 0;
      }
    }

    // EQUIP MODS (SkillDef.equipMods) + THE GLOBAL SOCKET LANE
    // (supportGlobalMods — the defensive gearing axis): worn while the
    // skill sits on the bar. Fingerprint the loadout so the sheet source
    // (and its cache flush) only moves when the bar actually changed —
    // sockets carrying global-lane mods join the key.
    {
      let key = '';
      for (let i = 0; i < this.skills.length; i++) {
        const inst = this.skills[i];
        if (!inst || !instMayHaveEquipGlobals(inst)) continue;
        if (inst.def.equipMods) key += inst.def.id + ':' + inst.level + ';';
        if (wornSkillGlobalMods(inst).length) key += '~' + inst.def.id + ':' + inst.level + ':' + (inst.bonusLevels ?? 0) + ':' + (inst.treeNodes?.join(',') ?? '') + ';';
        for (const s of hostSockets(inst)) {
          if (supportGlobalMods(s).length) key += '+' + s.def.id + ':' + s.level + ';';
        }
      }
      if (key !== this.equipKey) {
        this.equipKey = key;
        if (!key) {
          this.sheet.removeSource('equipped');
        } else {
          const merged: Modifier[] = [];
          for (let i = 0; i < this.skills.length; i++) {
            const inst = this.skills[i];
            if (!inst || !instMayHaveEquipGlobals(inst)) continue;
            if (inst.def.equipMods) merged.push(...inst.def.equipMods);
            merged.push(...wornSkillGlobalMods(inst));
            for (const s of hostSockets(inst)) merged.push(...supportGlobalMods(s));
          }
          this.sheet.setSource('equipped', merged);
        }
      }
    }

    // Stationary/moving conditions ride this accumulator (moveActor zeroes
    // it; dashes, leaps, and live knockback are motion too — a Colossus
    // can't stay 'planted' mid-flight).
    if (this.dash || this.leap
      || (this.push && Math.hypot(this.push.vx, this.push.vy) > 40)) {
      this.idleFor = 0;
      this.plantFor = 0;
    } else {
      this.idleFor += dt;
      // The plant clock: an UNCOMMITTED cast freezes it (the stance must
      // be set before the press); once past the plant line, casting
      // sustains it. Movement zeroes both (moveActor + the branch above).
      if (!(this.casting && this.plantFor < STANCE_PLANT_TIME)) {
        this.plantFor += dt;
      }
    }

    // Regeneration (mana caps at what reservations leave available).
    // lifeRegenToEs diverts a fraction of life regen into the energy
    // shield — flat regen that ignores the recharge delay entirely.
    // A DOWNED co-op seat never self-heals (it stays at 0 until revived).
    if (!this.dead && !this.downed) {
      const maxLife = this.maxLife();
      const maxMana = this.availableMaxMana();
      // Flat regen plus a fraction of the MAX pool (percent-regen passives).
      const regen = this.basePoolRegen('life', maxLife);
      let manaRegen = this.basePoolRegen('mana', maxMana);
      // THE LEDGER, mana lane (Reclamation): a slice of regeneration is
      // SUPPRESSED and banks on the toggle's account instead of flowing —
      // the vent pays it back (see World.updateLedgers for the settle).
      if (manaRegen > 0) {
        for (const aura of this.activeAuras.values()) {
          const dv = aura.inst.def.delivery;
          const led = dv.type === 'aura' ? dv.ledger : undefined;
          if (!led || led.source !== 'manaRegen' || !aura.ledger) continue;
          const skim = manaRegen * Math.min(1, led.rate);
          const room = this.ledgerCap(led) - aura.ledger.balance;
          const banked = Math.max(0, Math.min(skim * dt, room));
          aura.ledger.balance += banked;
          manaRegen -= skim;
        }
      }
      const rawToEs = Math.max(0, this.sheet.get('lifeRegenToEs'));
      const rawToWard = Math.max(0, this.sheet.get('lifeRegenToWard'));
      const divToEs = Math.min(1, rawToEs);
      const divToWard = Math.min(Math.max(0, 1 - divToEs), rawToWard);
      // Life fills only to the CEILING (overdrive debt borrows from the
      // top) — and regeneration is HEALING: seared wounds slow it too.
      // Beyond 100% lifeRegenToEs (e.g., Soul Battery + Covenant of Recovery),
      // life stops receiving regen while ES scales above 100% cleanly!
      this.healBy(regen * (1 - divToEs - divToWard) * dt, true);
      if (rawToWard > 0 && regen > 0) {
        const wGain = regen * rawToWard * dt;
        if (wGain > 0 && this.ward < maxLife) this.gainWard(Math.min(wGain, maxLife - this.ward));
      }
      this.mana = Math.min(maxMana, this.mana + manaRegen * dt);

      // OVERDRIVE repayment: each lane melts its debt once the breather
      // (idleDelay since the last OVERDRAFT) has passed — or early, at the
      // overdriveFlow fraction (Controlled Burn's always-trickle).
      for (const lane of ['mana', 'life'] as const) {
        const od = this.overdrive[lane];
        if (!od) continue;
        od.idle -= dt;
        if (od.debt <= 0) continue;
        const tags = skillContextTags(od.inst.def);
        const extra = instanceMods(od.inst);
        const spec = od.inst.def.delivery.type === 'aura'
          ? od.inst.def.delivery.overdrive : undefined;
        const flowing = od.idle <= 0 ? 1 : this.sheet.get('overdriveFlow', tags, extra);
        if (flowing <= 0) continue;
        const rate = lane === 'mana'
          ? od.debt * this.sheet.get('overdriveRecovery', tags, extra, spec?.recoveryPct ?? 0.15)
            + this.sheet.get('overdriveRecoveryFlat', tags, extra, spec?.recoveryFlat ?? 2)
          : regen * this.sheet.get('overdriveLifeFactor', tags, extra, spec?.regenFactor ?? 0.75)
            * this.sheet.get('attackSpeed')
            // Repayment-% modifiers (Controlled Burn's −25% MORE) tax the
            // life lane too — queried at base 1 so only the mods bite.
            * this.sheet.get('overdriveRecovery', tags, extra, 1);
        const repaid = Math.min(od.debt, rate * flowing * dt);
        od.debt -= repaid;
        if (lane === 'mana') this.reservedMana = Math.max(0, this.reservedMana - repaid);
        else this.reservedLife = Math.max(0, this.reservedLife - repaid);
      }

      const maxEs = this.maxEs();
      if (maxEs > 0) {
        if (rawToEs > 0) this.gainEs(regen * rawToEs * dt);
        // The delay-gated RECHARGE — a running STATE, not a one-shot
        // promise: a wound restamps the delay (soakDamage, unless
        // esRechargeSteadfast holds), stalling the flow until the wait
        // passes again. The rising edge and the top-off feed the
        // esRechargeStart / esFilled proc seams.
        if (this.esDelay > 0) this.esDelay -= dt;
        if (this.esDelay <= 0 && this.es < maxEs - 0.001) {
          if (!this.esRecharging) {
            this.esRecharging = true;
            this.esRechargeJustStarted = true;
          }
          this.es = Math.min(maxEs, this.es + maxEs * this.sheet.get('esRechargeRate') * dt);
          if (this.es >= maxEs - 0.001) {
            this.es = maxEs;
            this.esRecharging = false;
            this.esJustFilled = true;
          }
        } else {
          this.esRecharging = false;
        }
      } else if (this.es > 0 || this.esRecharging) {
        this.es = 0; // the granting buff expired
        this.esRecharging = false;
      }
      if (this.es > maxEs) this.es = maxEs;

      // POISE, the break-bar state machine. BROKEN: the stamped countdown,
      // then the UNINTERRUPTIBLE climb (drains are no-ops while broken —
      // damagePoise gates them out), re-arming at the poiseRearmAt line.
      // ARMED but dented: mid-fight the bar is a wearing resource — it
      // refills only once the drains have stopped past the calm gate.
      const maxPoise = this.maxPoise();
      if (maxPoise > 0) {
        this.poiseCalm += dt;
        const psc = this.stanceRead();
        const rate = maxPoise * this.sheet.get('poiseRegenPct', psc?.tags, psc?.extra) * dt;
        if (this.poiseBroken) {
          if (this.poiseDelay > 0) this.poiseDelay -= dt;
          else if (this.poise < maxPoise) {
            this.poise = Math.min(maxPoise, this.poise + rate);
          }
          // Gains (gainPoise) may beat the climb to the line — the re-arm
          // check reads the POOL, not the clock, so feeding the bar counts.
          if (this.poise >= maxPoise * this.sheet.get('poiseRearmAt') - 0.001) {
            this.poiseBroken = false;
            this.poiseJustRearmed = true;
            this.poiseDelay = 0;
          }
        } else if (this.poise < maxPoise
          && this.poiseCalm >= this.sheet.get('poiseCalmDelay')) {
          this.poise = Math.min(maxPoise, this.poise + rate);
        }
        // OVERCHARGE is a crest, not a plateau: the overage sheds toward
        // max (and the ceiling re-clamps if the granting investment lapsed).
        if (this.poise > maxPoise) {
          const ceil = maxPoise * (1 + this.sheet.get('poiseOvercharge'));
          this.poise = Math.min(ceil, Math.max(maxPoise,
            this.poise - (this.poise - maxPoise) * DEFENSE_CFG.poise.overDecay * dt));
        }
      } else if (this.poise > 0 || this.poiseBroken) {
        this.poise = 0;
        this.poiseBroken = false;
      }

      // INSIGHT refills along its MOMENTUM: the regen rides the same taper
      // as the reduction, so a sprint refills briskly, the lingering window
      // trickles, and a statue reads nothing — unless the INVERSION dial is
      // set, in which case the statue is the one being paid (the rooted
      // stance fills while planted; insightMomentum owns the blend).
      const maxInsight = this.maxInsight();
      if (maxInsight > 0) {
        const momentum = this.insightMomentum();
        if (momentum > 0 && this.insight < maxInsight) {
          this.insight = Math.min(maxInsight,
            this.insight + maxInsight * this.sheet.get('insightRegenPct') * momentum * dt);
        }
        if (this.insight > maxInsight) this.insight = maxInsight;
      } else if (this.insight > 0) {
        this.insight = 0;
      }

      // ENDURANCE trickles back after its delay — deliberately lean; the
      // fortify effects are the real refill (gainEndurance).
      const maxEnd = this.maxEndurance();
      if (maxEnd > 0) {
        if (this.enduranceDelay > 0) this.enduranceDelay -= dt;
        else if (this.endurance < maxEnd) {
          this.endurance = Math.min(maxEnd,
            this.endurance + maxEnd * this.sheet.get('enduranceRegenPct') * dt);
        }
        if (this.endurance > maxEnd) this.endurance = maxEnd;
      } else if (this.endurance > 0) {
        this.endurance = 0;
      }
    }
    return dot;
  }

  // -------------------------------------------------------- use-charges ---

  /** The live use-charge bank for a skill (seeded FULL on first touch —
   *  a fresh bar starts loaded). */
  /** THE WET READ (StatusDef.bank.wetMul — the scald fold): wet by stand
   *  state (WET_STAND_STATUSES — wading, swimming, the splash's soaked) or
   *  by the sky (rainWet). One predicate: the bank fold, the probes, and
   *  any future shock-on-wet read it. */
  isWet(): boolean {
    if (this.rainWet) return true;
    for (const s of this.statuses) if (WET_STAND_STATUSES.includes(s.id)) return true;
    return false;
  }

  skillChargeBank(inst: SkillInstance): { count: number; timer: number; reloading?: boolean } {
    let st = this.skillChargeState.get(inst.def.id);
    if (!st) {
      st = { count: this.skillChargeCap(inst), timer: 0 };
      this.skillChargeState.set(inst.def.id, st);
    }
    return st;
  }

  /** THE PATIENT BANK's stillness read (useCharges.still — THE SCALD KIT
   *  K2): the body has stood past BANK_STILL_GRACE — no step (moveActor
   *  zeroes idleFor), no dash, no flight, no live shove (the same
   *  accumulator the stationary/moving conditions ride). One read for the
   *  recovery gate, the bleed, and any HUD that wants to say why the bank
   *  is hissing. */
  skillBankStill(): boolean {
    return this.idleFor >= BANK_STILL_GRACE && !this.dash && !this.leap && !this.caromRun;
  }

  /** Effective use-charge maximum: spec max + the skillCharges stat
   *  (queried with the skill's tags — "+1 melee skill charge" is a filter). */
  skillChargeCap(inst: SkillInstance): number {
    const uc = instanceUseCharges(inst); // graft-aware: a chambered cast banks too
    if (!uc) return 0;
    return Math.max(1, Math.round(uc.max + this.sheet.get('skillCharges',
      skillContextTags(inst), instanceMods(inst))));
  }

  /** Spend one use-charge (the press's pacing cost — see useSkill). */
  spendSkillCharge(inst: SkillInstance): void {
    const st = this.skillChargeBank(inst);
    st.count = Math.max(0, st.count - 1);
  }

  /** Attack or cast speed factor for a skill (by tag), with skill-local mods.
   *  'reload'-tagged skills ALSO ride the reloadSpeed stat — the racking
   *  hand speeds up on top of whichever base speed applies. */
  speedFactor(inst: SkillInstance): number {
    const tags = skillContextTags(inst);
    const extra = instanceMods(inst);
    let base = tags.has('attack') ? this.sheet.get('attackSpeed', tags, extra)
      : this.sheet.get('castSpeed', tags, extra);
    if (this.sheet.get('ostinatoTempo', tags, extra) > 0) {
      const run = (this.ostinatoLeft > 0 && this.ostinatoSid === inst.def.id) ? this.ostinatoRun : 0;
      if (run === 0) base *= 0.88;
      else if (run === 1) base *= 0.94;
    }
    const uc = instanceUseCharges(inst);
    if (uc?.reserveHaste && (inst.state?.reserveChargeSpent || this.skillChargeBank(inst).count > 0)) {
      base *= 1 + uc.reserveHaste.speed;
    }
    return tags.has('reload')
      ? base * this.sheet.get('reloadSpeed', tags, extra) : base;
  }

  /** Clock units recovered in one second for this bar skill. */
  cooldownTickRate(id: string, global = this.sheet.get('cooldownRecovery'), tagged = this.sheet.hasTaggedMods('cooldownRecovery')): number {
    const inst = tagged && this.skills.find(s => s?.def.id === id);
    return inst ? this.sheet.get('cooldownRecovery', skillContextTags(inst), instanceMods(inst)) : global;
  }

  /** Real-time seconds per Brewed Readiness stack for an eligible (>8s base cooldown) art, or 0 if ineligible. */
  fermentInterval(inst: SkillInstance | null | undefined): number {
    if (!inst || !skillCanFerment(this, inst)) return 0;
    const stamped = skillCooldownSeconds(this, inst);
    return stamped > 0 ? Math.max(0.1, stamped / this.cooldownTickRate(inst.def.id)) : 0;
  }

  /** Whole Brewed Readiness stacks (0..5) banked on an eligible slotted art. */
  fermentStacks(inst: SkillInstance | null | undefined): number {
    if (!inst || !skillCanFerment(this, inst)) return 0;
    const raw = inst.state?.fermentT ?? 0;
    return raw >= 1 ? Math.min(FERMENT_CFG.maxStacks, Math.floor(raw)) : 0;
  }

  /** Cast time of a skill after attack/cast speed. 0 = instant. */
  skillUseTime(inst: SkillInstance): number {
    // GUARDED CASTING (SupportDef.guardCast): the socketed press is INSTANT
    // — the held stance is the wind-up, so the bar collapses to the
    // Lance-Thrust-style combo blow (and the hold-combo gate's instant
    // requirement passes by construction).
    if (socketSpec(inst, 'guardCast')) return 0;
    const delivery = instanceDelivery(inst);
    const tags = skillContextTags(inst, grantedTags(inst));
    const extra = instanceMods(inst);
    const added = this.sheet.get('addedCastTime', tags, extra);
    const rawBase = delivery.type === 'summon' ? delivery.arts?.summonTime ?? inst.def.useTime : inst.def.useTime;
    const debt = inst.state?.borrowedHasteDebt ?? 0;
    const indebtedBase = debt > 0 ? Math.max(0.18, rawBase) * (1 + debt) : rawBase;
    const baseTime = Math.max(0, indebtedBase + added);
    let resolved = baseTime / this.speedFactor(inst);
    if (resolved > 0) {
      const qdShave = this.sheet.get('quickDrawShave', tags, extra);
      if (qdShave > 0 && (this.idleFor >= 1.0 || inst.state?.quickDrawFocused)) {
        resolved = Math.max(0.08, resolved - qdShave);
      }
    }
    return resolved;
  }

  /** Bonus capacity from equipment and each distinct worn Art. */
  leydenCapacityBonus(extraInst?: SkillInstance): number {
    const globalCap = Math.max(0, Math.round(this.sheet.get('leydenCap')));
    let localSum = 0;
    const seen = new Set<SkillInstance>();
    const consider = (sk: SkillInstance | null | undefined) => {
      if (!sk || seen.has(sk)) return;
      seen.add(sk);
      const sTags = skillContextTags(sk, grantedTags(sk));
      const withSk = Math.max(0, Math.round(this.sheet.get('leydenCap', sTags, instanceMods(sk))));
      localSum += Math.max(0, withSk - globalCap);
    };
    for (const sk of this.skills) consider(sk);
    if (extraInst) consider(extraInst);
    return Math.min(5, globalCap + localSum);
  }

  /**
   * Actual cost after supports, cost modifiers, and resource conversion.
   * costToLife moves the mana portion onto life; costToMana the reverse.
   */
  skillCost(inst: SkillInstance): { mana: number; life: number; esShare?: number } {
    if (replenishingDelivery(inst)) return { mana: 0, life: 0 };
    const tags = skillContextTags(inst);
    const extra = instanceMods(inst);
    // Flat adders (Mana Feeder's teeth on cheap skills) and pool-scaled
    // costs (Archmage: ceil(pct × max)) join the BASE, so the multiplier
    // and lane conversion below apply to everything uniformly.
    const cs = instanceCostScaling(inst);
    // THE POOL-PRICING LEVER (costScaling.pricedFrom — 2026-08-10, the
    // user's call): the pct-MAX lanes bill the RAW maxima BY DEFAULT, and
    // the asymmetry with lifePctCur's current-life read below is chosen,
    // not an oversight. Reserve half your mana and an Archmage price
    // still charges the whole wellspring — reservation makes %-cost
    // skills MORE limiting, and that bite is the point. 'available'
    // opts a cost into the reservation-aware twins (availableMaxMana /
    // lifeCeiling) so its price follows the spendable band instead.
    const availPriced = cs?.pricedFrom === 'available';
    const discount = leydenSpender(inst.def.leyden?.kind) ? Math.min(inst.def.manaCost, this.leydenCharges * 2) : 0;
    const baseMana = inst.def.manaCost - discount
      + this.sheet.get('addedManaCost', tags, extra)
      + (cs?.manaPctMax
        ? (availPriced ? this.availableMaxMana() : this.maxMana()) * cs.manaPctMax : 0);
    const baseLife = (inst.def.lifeCost ?? 0)
      + this.sheet.get('addedLifeCost', tags, extra)
      + (cs?.lifePctMax
        ? (availPriced ? this.lifeCeiling() : this.maxLife()) * cs.lifePctMax : 0)
      // The marrow price (Bonespray): a cut of CURRENT life — cheap when
      // bleeding out, dear at full blood (floored so it always costs).
      + (cs?.lifePctCur ? Math.max(1, this.life * cs.lifePctCur) : 0);
    if (baseMana <= 0 && baseLife <= 0) return { mana: 0, life: 0 };
    const mult = this.sheet.get('manaCost', tags, extra);
    const toLife = this.sheet.get('costToLife', tags, extra);
    const toMana = this.sheet.get('costToMana', tags, extra);
    const mana = (baseMana * mult * (1 - toLife) + baseLife * mult * toMana)
      * this.sheet.get('manaUseCost', tags, extra);
    const life = baseLife * mult * (1 - toMana) + baseMana * mult * toLife;
    const esShare = this.sheet.get('costToEsShare', tags, extra);
    return {
      mana: mana > 0 ? Math.ceil(mana) : 0,
      life: life > 0 ? Math.ceil(life) : 0,
      ...(esShare > 0 ? { esShare } : {}),
    };
  }

  /** Max mana actually available after persistent-minion reservations. */
  availableMaxMana(): number {
    return Math.max(0, this.maxMana() - this.reservedMana);
  }

  /** Max life after overdrive debt borrows the top of the pool. */
  lifeCeiling(): number {
    return Math.max(1, this.maxLife() - this.reservedLife);
  }

  /** How much MORE a lane may overdraft right now (0 = no overdrive/full). */
  private overdraftHeadroom(lane: 'mana' | 'life'): number {
    const od = this.overdrive[lane];
    if (!od) return 0;
    const d = od.inst.def.delivery;
    const spec = d.type === 'aura' ? d.overdrive : undefined;
    if (!spec) return 0;
    const tags = skillContextTags(od.inst.def);
    const extra = instanceMods(od.inst);
    const cap = this.sheet.get('overdriveCap', tags, extra, spec.cap)
      * (lane === 'mana' ? this.maxMana() : this.maxLife());
    const room = cap - od.debt;
    // Never over-reserve the pool (contracts/auras share reservedMana).
    return lane === 'mana'
      ? Math.max(0, Math.min(room, this.maxMana() - this.reservedMana))
      : Math.max(0, room);
  }

  /** Can the cost be paid — counting the esToMana FRACTION of the energy
   *  shield as a battery, and OVERDRIVE debt headroom when a lane's toggle
   *  is running? */
  canAfford(cost: { mana: number; life: number; esShare?: number }): boolean {
    const shieldDivert = cost.esShare && cost.mana > 0
      ? Math.min(cost.mana * cost.esShare, this.ward + this.es) : 0;
    const remEs = Math.max(0, this.es - Math.max(0, shieldDivert - this.ward));
    const esMana = remEs * this.sheet.get('esToMana');
    const effManaCost = Math.max(0, cost.mana - shieldDivert);
    const manaOk = this.mana + esMana >= effManaCost
      || effManaCost - (this.mana + esMana) <= this.overdraftHeadroom('mana');
    const lifeOk = this.life > cost.life
      || cost.life <= this.overdraftHeadroom('life');
    return manaOk && lifeOk;
  }

  /** Pay a cost: optional Ward/ES first share (Untouched Might), then mana,
   *  then energy shield (Thought Siphon — only the esToMana FRACTION of the
   *  pool is usable), then life — and, under OVERDRIVE, any shortfall books
   *  as DEBT (reservation). */
  payCost(cost: { mana: number; life: number; esShare?: number }): void {
    let due = cost.mana;
    if (cost.esShare && due > 0) {
      let shieldWant = due * cost.esShare;
      if (this.ward > 0 && shieldWant > 0) {
        const fromWard = Math.min(this.ward, shieldWant);
        this.ward -= fromWard;
        shieldWant -= fromWard;
        due -= fromWard;
      }
      if (this.es > 0 && shieldWant > 0) {
        const fromShieldEs = Math.min(this.es, shieldWant);
        this.es -= fromShieldEs;
        due -= fromShieldEs;
      }
    }
    const fromMana = Math.min(this.mana, due);
    this.mana -= fromMana;
    due -= fromMana;
    if (due > 0) {
      const usable = this.es * this.sheet.get('esToMana');
      const fromEs = Math.min(usable, due);
      if (fromEs > 0) {
        this.es -= fromEs;
        due -= fromEs;
      }
    }
    if (due > 0) {
      const od = this.overdrive.mana;
      if (od) {
        const booked = Math.min(due, this.overdraftHeadroom('mana'));
        od.debt += booked;
        this.reservedMana += booked;
        this.mana = Math.min(this.mana, this.availableMaxMana());
        od.idle = this.overdriveIdleDelay(od);
      }
    }
    // Life: pay in blood when you can; when you can't, the WHOLE cost
    // borrows the ceiling (readable, and it can never kill you).
    if (cost.life > 0) {
      const odL = this.overdrive.life;
      if (odL && this.life <= cost.life) {
        const booked = Math.min(cost.life, this.overdraftHeadroom('life'));
        odL.debt += booked;
        this.reservedLife += booked;
        this.life = Math.min(this.life, this.lifeCeiling());
        odL.idle = this.overdriveIdleDelay(odL);
      } else {
        const spentLife = Math.max(0, Math.min(this.life, cost.life));
        this.life -= cost.life;
        if (spentLife > 0) { this.onLifeSpent?.(spentLife); SIM_TAP.current?.onLifeSpent?.(this, spentLife); }
      }
    }
    this.sampleTidalMana();
    this.refreshConditions();
  }

  /** The lane's repayment delay (spec base, investable). */
  private overdriveIdleDelay(od: OverdriveState): number {
    const d = od.inst.def.delivery;
    const spec = d.type === 'aura' ? d.overdrive : undefined;
    return this.sheet.get('overdriveIdleDelay',
      skillContextTags(od.inst.def), instanceMods(od.inst), spec?.idleDelay ?? 2.5);
  }

  /** A ledger's balance ceiling — flat plus pool-contingent fractions. */
  ledgerCap(spec: LedgerSpec): number {
    if (!spec.cap) return Infinity;
    return (spec.cap.flat ?? 0)
      + (spec.cap.maxLifePct ?? 0) * this.maxLife()
      + (spec.cap.maxManaPct ?? 0) * this.maxMana();
  }

  /** The first UNMET gate (SkillDef.gate + socketed levies), or null when
   *  every threshold holds. All actor-local, so the HUD, the AI, and the
   *  press agree — and the refusal can speak the gate's own `note`. */
  unmetGate(inst: SkillInstance): GateSpec | null {
    // THE GAUGE (engine/gauge.ts): an unfilled bank is "not ready" exactly
    // like a charge floor — the same predicate, so HUD, AI and press agree;
    // the note reads the fill ("12/30 souls") or the silence ("spent").
    const gs = this.gaugeSpecOf(inst);
    if (gs) {
      const eff = this.gaugeEff(inst)!;
      if (!gaugeReady(inst, eff, gs)) return { note: gaugeNote(inst, gs, eff) };
    }
    for (const g of instanceGates(inst)) {
      if (g.charge && (this.charges.get(g.charge.id) ?? 0) < g.charge.amount) return g;
      if (g.buff && !this.buffs.has(g.buff)) return g;
      // THE HOLDING GATE (the grab fabric): the throw-grapple's license —
      // gripping is actor-local state, so HUD, AI and press agree.
      if (g.holding && !this.gripping) return g;
      if (g.resource) {
        const cur = g.resource.kind === 'mana' ? this.mana
          : g.resource.kind === 'life' ? this.life
          : g.resource.kind === 'es' ? this.es : this.ward;
        if (cur < g.resource.amount) return g;
      }
      // THIRST (GateSpec.missing): a brimming pool refuses the drink —
      // unless the `thirstless` stat waives it (the drink-for-the-rider
      // lane: supports, passives and statuses all reach it per-skill).
      if (g.missing && this.sheet.get('thirstless',
        skillContextTags(inst), instanceMods(inst)) <= 0) {
        const maxOf = (kind: 'life' | 'mana' | 'es'): number =>
          kind === 'life' ? this.maxLife()
          : kind === 'mana' ? this.availableMaxMana() : this.maxEs();
        const short = (kind: 'life' | 'mana' | 'es'): number =>
          maxOf(kind) - (kind === 'life' ? this.life
            : kind === 'mana' ? this.mana : this.es);
        // The floor: a flat dent, or pct of the pool — whichever is larger
        // (pct is what lets one gate spec fit every body size).
        const need = (kind: 'life' | 'mana' | 'es'): number =>
          Math.max(g.missing!.amount ?? 1, (g.missing!.pct ?? 0) * maxOf(kind));
        const met = g.missing.kind === 'any'
          ? short('life') >= need('life') || short('mana') >= need('mana')
          : short(g.missing.kind) >= need(g.missing.kind);
        // THE PRIMED POUR admits what thirst would refuse: with prime
        // capacity open a true-full press isn't moot — it BANKS (the
        // payload's own defer decides; actor-local like the gate itself,
        // so HUD, AI and press all agree the slot is live).
        if (!met && !this.primedPourOpen(inst)) return g;
      }
      if (g.guard && this.casting?.mode !== 'guard') return g;
      if (g.active && !this.activeAuras.has(g.active) && !this.summonToggles.has(g.active)) return g;
      // RECENT-DAMAGE window (Reprisal): the counter-blow answers only
      // wounds — usable within `within` seconds of last taking damage.
      if (g.recentDamage && this.recentHurt > g.recentDamage.within) return g;
    }
    return null;
  }

  /** Are every gate's thresholds met? (unmetGate, as the yes/no.) */
  gatesMet(inst: SkillInstance): boolean {
    return this.unmetGate(inst) === null;
  }

  /** Resolved GaugeSpec for `inst` (native `SkillDef.gauge` or socketed
   *  `SupportDef.ultimateGauge`, expanded by `ultGaugeOverflow` when present). */
  gaugeSpecOf(inst: SkillInstance): GaugeSpec | undefined {
    if (!inst.def.gauge && !socketSpec(inst, 'ultimateGauge')) return undefined;
    const tags = skillContextTags(inst);
    const extra = instanceMods(inst);
    return instanceGauge(inst, this.sheet.get('ultGaugeOverflow', tags, extra));
  }

  /** THE GAUGE FABRIC's effective terms for one instance — the three
   *  investment stats (gaugeNeed / gaugeGain / gaugeLockout) folded with the
   *  skill's own tag context, so "less Ultimate gauge required" is one
   *  ordinary tag-scoped modifier. Null for skills wearing no gauge. */
  gaugeEff(inst: SkillInstance): GaugeEff | null {
    const tags = skillContextTags(inst);
    const extra = instanceMods(inst);
    const spec = instanceGauge(inst, this.sheet.get('ultGaugeOverflow', tags, extra));
    if (!spec) return null;
    return gaugeEffOf(spec,
      this.sheet.get('gaugeNeed', tags, extra),
      this.sheet.get('gaugeGain', tags, extra),
      this.sheet.get('gaugeLockout', tags, extra));
  }

  /** Does any slotted skill SPEND this charge (innate chargeCost or a
   *  socketed spender graft)? THE POOL CLOCK's spender gate. */
  spendsCharge(id: string): boolean {
    for (const inst of this.skills) {
      if (inst && (instanceChargeCost(inst)?.charge === id || instanceSideFeast(inst)?.charge === id)) return true;
    }
    return false;
  }

  /** THE PRIMED POUR's press test (pourPrime): may this instant pour,
   *  pressed at TRUE FULL, BANK instead of refusing? Demands prime
   *  capacity open (the floored stat minus sips already held), a def
   *  that actually pours, and the thirst gate's own pool(s) short less
   *  than one point — "nothing left to sip FOR". Any real dent and the
   *  ordinary pour happens instead; a pct-floor micro-sip refusal stays
   *  a refusal (the pool is NOT at true maximum). Prime outranks
   *  thirstless at true full by her ruling — the payload defer in
   *  useSkill asks this directly, whichever lever admitted the press. */
  primedPourOpen(inst: SkillInstance): boolean {
    if (!inst.def.effects.some(e => e.type === 'restoreOverTime')) return false;
    if (this.skillUseTime(inst) > 0.001) return false; // the bank rides the instant press only
    const cap = Math.floor(this.sheet.get('pourPrime',
      skillContextTags(inst), instanceMods(inst)));
    if (cap <= 0 || this.primedPours.length >= cap) return false;
    const full = (kind: 'life' | 'mana' | 'es'): boolean =>
      (kind === 'life' ? this.maxLife() - this.life
        : kind === 'mana' ? this.availableMaxMana() - this.mana
        : this.maxEs() - this.es) < 1;
    for (const g of instanceGates(inst)) {
      if (!g.missing) continue;
      if (g.missing.kind === 'any' ? full('life') && full('mana') : full(g.missing.kind)) {
        return true;
      }
    }
    return false;
  }

  /** SELECTIVE CC (StatusDef.forbidsTags): any carried status that forbids
   *  one of the skill's tags locks it — Silenced spells, Disarmed attacks,
   *  Rooted movement. One gate for player, monster, and minion alike
   *  (public: the trigger artery consults it without the canUse casting
   *  gate — a Silenced hero's Cast-on-Crit stays silenced too). */
  tagsForbidden(inst: SkillInstance): boolean {
    const isLeap = inst.def.delivery.type === 'leap';
    for (const s of this.statuses) {
      if (isLeap && s.id === 'pin_wing' && s.stacks > 0) return true;
      const forbids = STATUS_DEFS[s.id]?.forbidsTags;
      if (!forbids) continue;
      for (const t of forbids) if (skillContextTags(inst).has(t)) return true;
    }
    return false;
  }

  /** Is this skill a REFLEX in this actor's hands — an instant press that
   *  may pierce their own commitment? Innate (SkillDef.reflex) or granted
   *  from outside (the `reflex` stat: supports, passives, statuses —
   *  tag-scopable). Plain instant casts only: a skill that needs a bar or
   *  a hold of its own can never ride the wrist. */
  isReflex(inst: SkillInstance): boolean {
    const def = inst.def;
    if (instanceCastMode(inst) !== 'cast' || def.channel || def.concentration) return false;
    if (this.skillUseTime(inst) > 0.001) return false;
    return def.reflex === true
      || this.sheet.get('reflex', skillContextTags(def), instanceMods(inst)) > 0;
  }

  /** Does REFLEX_CFG leave every commitment this actor is CURRENTLY under
   *  open to a reflex press? Chosen states (casts by mode, dash, recovery)
   *  default open; suffered ones (stun) default closed. Dead never opens. */
  private reflexOpen(): boolean {
    const d = REFLEX_CFG.during;
    if (this.dead) return false;
    if (this.casting && d[this.casting.mode] === false) return false;
    if (this.dash && d.dash === false) return false;
    if (this.useLock > 0 && d.useLock === false) return false;
    if (this.isStunned() && d.stun !== true) return false;
    return true;
  }

  /** THE BANKED RELEASE (GatherConvertSpec.releaseOnCooldown — 2026-08-10,
   *  the user's call): does this press RELEASE a standing gather bank? True
   *  only when a socketed gather conversion authors the admission, the host
   *  truly converts (the useSkill gather block's own terms — castMode is
   *  pure def-side, so an admitted press can only re-enter the conversion,
   *  never fall through to a plain cast around the clock), and the
   *  persistent brim already holds at least the fizzle floor. Such a press
   *  pierces the host's running cooldown: the bank was paid before the
   *  clock, so the clock gates NEW banking, never the spend — a thin or
   *  empty bank never opens the lane. */
  private gatherReleasable(inst: SkillInstance): boolean {
    const g = socketSpec(inst, 'gather');
    if (!g?.releaseOnCooldown) return false;
    const def = inst.def;
    if (instanceCastMode(inst) !== 'cast' || def.concentration || def.useTime < 0.3) return false;
    const fill = this.brims?.get(def.id)?.fill ?? 0;
    return fill >= (g.minRelease ?? 0.15);
  }

  canUse(inst: SkillInstance): boolean {
    if (replenishingDelivery(inst)) return false;
    if (this.tagsForbidden(inst)) return false;
    // HOLD COMBOS: a held cast (guard / channel / charge / overcharge) is
    // not "busy" for everything —
    //  - a usableWhileGuarding skill fires around the hold (Transgression,
    //    Bastion Thrust; requiresGuard still demands the guard where declared);
    //  - the HELD skill's OWN meta payload fires through it (Phalanx while
    //    Shield Up: hostSkillId names the hold that spawned the button).
    // Instant payloads only — a cast bar would clobber the running hold.
    const heldMode = !!this.casting
      && ['guard', 'channel', 'charge', 'overcharge'].includes(this.casting.mode);
    const holdCombo = heldMode
      && this.skillUseTime(inst) <= 0.001
      && (!!inst.def.usableWhileGuarding
        || !!socketSpec(inst, 'guardCast')
        || (inst.hostSkillId !== undefined
          && this.casting!.inst.def.id === inst.hostSkillId));
    // THE REFLEX LANE (the flask rule): a reflex press pierces ANY open
    // commitment — a running cast bar included, which no hold combo ever
    // covered — paced by its own reflexLock instead of the body's clocks.
    // Broader than holdCombo where both apply, so it's weighed first
    // (reflexOpen already carries the dead/stun/dash/recovery policy).
    const reflex = !this.canAct() && this.reflexLock <= 0
      && this.isReflex(inst) && this.reflexOpen();
    if (!reflex) {
      if (holdCombo) {
        if (this.dead || this.useLock > 0 || this.isStunned()) return false;
      } else if (!this.canAct()) return false;
    }
    // A running cooldown refuses the press — EXCEPT the banked-release
    // lane: a gather conversion authored releaseOnCooldown fires its
    // already-paid bank through the clock (gatherReleasable holds the
    // whole law; a fresh or thin-bank press while cooling stays refused).
    if (this.skillRecoveryLocks.has(inst.def.id)) return false;
    if (this.cooldowns.has(inst.def.id) && !this.gatherReleasable(inst) && !this.rowelReady(inst)) return false;
    // Guard-locked skills (Transgression) demand a raised stance.
    if (inst.def.requiresGuard && this.casting?.mode !== 'guard') return false;
    // Toggling an active aura OFF must always be possible, even at 0 mana —
    // EXCEPT an overdrive toggle with debt outstanding: the mortgage LOCKS
    // until the pool is repaid ("I need this NOW" has a bill).
    const d0 = inst.def.delivery;
    if (inst.def.caparison?.counterUpkeep && this.activeAuras.has(inst.def.id)) return true;
    if (d0.type === 'aura' && d0.mode === 'toggle' && this.activeAuras.has(inst.def.id)) {
      if (d0.overdrive && (this.overdrive[d0.overdrive.lane]?.debt ?? 0) > 0) return false;
      // Life-locked toggles (Berserk) hold fast while the host is healthy.
      if (d0.lockAboveLife !== undefined
        && this.life > d0.lockAboveLife * this.maxLife()) return false;
      return true;
    }
    // Same rule for toggled summon contracts — dismissal FREES mana, so a
    // reservation squeeze must never softlock the off-switch.
    if (d0.type === 'summon' && d0.persistent?.toggle && this.summonToggles.has(inst.def.id)) {
      return true;
    }
    // And for strobe stances (Restless Earth): the off-press frees its
    // reserve — never let an empty pool softlock the release.
    if (d0.type === 'ground' && d0.strobe && this.strobes.has(inst.def.id)) {
      return true;
    }
    // USE-CHARGES: an empty bank is the dry spell (recovery ticks it back) —
    // graft-aware, so a chambered cast runs dry exactly like a native gun
    // (the PRESS still converts to the reload upstream of this refusal).
    // EMPOWER banks are exempt BY LAW: rounds are optional fuel, and a dry
    // press casts plain (the hybrid family never gates).
    {
      const uc = instanceUseCharges(inst);
      // (A VENT PRESS — useCharges.ventAll — casts plain when dry: the
      // empower law's dry clause; THE SCALD KIT K2's Blowhole.)
      if (uc && uc.empower === undefined && !uc.ventAll && this.skillChargeBank(inst).count <= 0) return false;
    }
    // THE RESERVE PRICE (engine/reserves.ts): a pool too dry to pay this
    // cast refuses HERE — the same affordability read the mana line below
    // makes, so an AI rotation (priority and weighted alike) falls through
    // to its next art instead of pressing a refusal, and a venting body
    // (ventUntil > 0 exactly while the window stands — the sweep zeroes it
    // at close) cannot cast through its own recovery. The actual SPEND
    // stays in World.useSkill, after every redirect.
    if (this.reserves && this.reserveSpecs) {
      for (const spec of this.reserveSpecs) {
        const rc = reserveCostOf(spec, inst.def.id);
        if (!rc) continue;
        const st = this.reserves.get(spec.id);
        if (!st || st.cur < rc || st.ventUntil > 0) return false;
      }
    }
    // INVOCATION: nothing woven, nothing to release.
    if (inst.def.invokes && this.runes.length === 0) return false;
    const cost = this.skillCost(inst);
    if (!this.canAfford(cost)) return false;
    // PREREQUISITE GATES (SkillDef.gate + every socketed levy): unmet =
    // "not ready" — the bar greys, the press refuses.
    if (!this.gatesMet(inst)) return false;
    // Combo resources: consuming skills need their charges banked — unless
    // the cost is OPTIONAL (Reckoning swings bare-handed, scaled by zero).
    // `minimum` also gates numeric costs, so a skill can DEMAND a bank it
    // doesn't consume (Bloodlust unleashes at 5+, spends none — the drain
    // effect burns them instead). A socketed SPENDER graft (Ravening /
    // Embargo) supplies the economy when the skill has none of its own.
    const cc = instanceChargeCost(inst);
    if (cc && !cc.optional) {
      const have = this.charges.get(cc.charge) ?? 0;
      const need = cc.amount === 'all'
        ? (cc.minimum ?? 1)
        : Math.max(cc.amount, cc.minimum ?? 0);
      if (Math.max(have, socketSpec(inst, 'chargeFloor') ? 1 : 0) < need) return false;
    }
    // Pool skills gate on their bank (toggling a live vent OFF is always
    // allowed — you can stop leaking whenever).
    const pl = instancePool(inst);
    if (pl && !this.venting.has(pl.id) && (this.pools.get(pl.id) ?? 0) < (pl.min ?? 1)) {
      return false;
    }
    // Persistent summons must also be able to afford their reservation,
    // unless casting will evict an existing contract anyway. Toggled
    // contracts price the WHOLE slot block (reserve × effective maxActive).
    const d = instanceDelivery(inst); // summon-tree cap must price the real reservation
    if (d.type === 'summon' && d.persistent) {
      const slots = d.persistent.toggle
        ? summonContractSlots(this, inst, d)
        : 1;
      if (slots <= 0) return false;
      const reserve = summonReservationUnit(this, inst, d) * slots;
      // A one-press type swap DISMISSES rival exclusiveGroup contracts —
      // count their reservation as freed, or the swap greys out forever.
      let freed = 0;
      if (d.persistent.toggle && d.exclusiveGroup) {
        const excl = golemExclusivityActive(this, d);
        for (const t of this.summonToggles.values()) {
          const td = instanceDelivery(t.inst);
          if (td.type !== 'summon') continue;
          if (excl && td.exclusiveGroup === d.exclusiveGroup) freed += t.reserved;
          else if (!excl && d.poolGroup === 'golem' && td.poolGroup === 'golem' && (t.slots ?? 1) > 1) {
            freed += summonReservationUnit(this, t.inst, td) * ((t.slots ?? 1) - 1);
          }
        }
      }
      if (this.reservedMana - freed + reserve > this.maxMana() && this.manaReserved === 0) {
        // (Eviction-funded recasts are resolved in spawnMinion.)
        return false;
      }
    }
    return true;
  }

  dipolarFlip = false;

  chordResolved = false;


}

/** The cast modes whose `held` means a STANCE is genuinely up. Plain,
 *  perfect, timed and totem-plant bars all carry `held: true` while the
 *  button is down — a bar-cast must never pump, so the conduit tick gates
 *  on THIS set (the validator's engages() mirrors it). */
const HELD_PUMP_MODES: ReadonlySet<CastMode> =
  new Set<CastMode>(['guard', 'channel', 'charge', 'overcharge']);

/** One endpoint per pumpable pool — the registry the conduit tick walks
 *  (see ConduitSpec). cur/max define the working pool (ward, uncapped,
 *  reads its CURRENT as the %-base); room is the space a feed may still
 *  fill; drain returns what actually LEFT (a broken poise bar yields 0);
 *  feed routes THE canonical gain gate so every conduit obeys the same law
 *  as every other source in the game. A new pumpable pool is one entry
 *  here plus its name in the ConduitPool union — no other code. */
const CONDUIT_POOLS: Record<ConduitPool, {
  cur(a: Actor): number;
  max(a: Actor): number;
  room(a: Actor): number;
  drain(a: Actor, amount: number): number;
  feed(a: Actor, amount: number): number;
}> = {
  life: {
    cur: a => a.life,
    max: a => a.maxLife(),
    // healBy owns the true cap (ceiling, seals, healTaken) — room here only
    // pre-gates the draw; a seared bearer genuinely wastes transfused blood.
    room: a => Math.max(0, a.lifeCeiling() - a.life),
    drain: (a, amt) => {
      // The hard safety under any spec: a pump bleeds you white, never dead.
      const take = Math.min(amt,
        Math.max(0, a.life - a.maxLife() * CONDUIT_CFG.lifeFloor));
      a.life -= take;
      if (take > 0) { a.onLifeSpent?.(take); SIM_TAP.current?.onLifeSpent?.(a, take); }
      return take;
    },
    feed: (a, amt) => paidRecovery(a, a.healBy(amt), 'conduit'),
  },
  mana: {
    // The WORKING pool is the UNRESERVED band (availableMaxMana), the same
    // ceiling every other mana-gain path honors (leech, restores, the
    // regen clamp): feeds cap there — reserved space is not room, and
    // anything poured into it would be confiscated by the regen clamp a
    // few lines later; %-drains and floors read it as their base, so a
    // heavy reservation shrinks the pump instead of starving it against a
    // phantom maximum; a fully-reserved bar reads max 0 and pumps idle.
    cur: a => a.mana,
    max: a => a.availableMaxMana(),
    room: a => Math.max(0, a.availableMaxMana() - a.mana),
    drain: (a, amt) => {
      const take = Math.min(amt, Math.max(0, a.mana));
      a.mana -= take;
      return take;
    },
    feed: (a, amt) => {
      const before = a.mana;
      a.mana = Math.min(a.availableMaxMana(), a.mana + amt);
      return a.mana - before;
    },
  },
  es: {
    // Drains are WITHDRAWALS (the esToMana rule): no recharge interruption,
    // no break events — the shield is spent, not wounded.
    cur: a => a.es,
    max: a => a.maxEs(),
    room: a => Math.max(0, a.maxEs() - a.es),
    drain: (a, amt) => {
      const take = Math.min(amt, Math.max(0, a.es));
      a.es -= take;
      return take;
    },
    feed: (a, amt) => a.gainEs(amt),
  },
  poise: {
    // Drains route damagePoise: brackets RING on the way down and a floor-0
    // pump BREAKS its own bar (drain-inert while broken — the recovery
    // climb can't be farmed). Feeds route gainPoise: they speed a broken
    // bar's climb and may crest into overcharge headroom.
    cur: a => a.poise,
    max: a => a.maxPoise(),
    room: a => Math.max(0,
      a.maxPoise() * (1 + a.sheet.get('poiseOvercharge')) - a.poise),
    drain: (a, amt) => {
      const before = a.poise;
      a.damagePoise(amt, a);
      return before - a.poise;
    },
    feed: (a, amt) => a.gainPoise(amt),
  },
  insight: {
    // The momentum pool: absent (max 0) on the uninvested — like every
    // signature pool it ships empty, so the endpoint idles until a base is
    // bought (gear, passives) or authored (the bestiary's duelists). Drains
    // touch only the METER, never the momentum taper (stillness/motion
    // stays the bearer's business); feeds clamp at max — there is no gain
    // gate to route (the refill in updateTimers writes directly, so do we).
    cur: a => a.insight,
    max: a => a.maxInsight(),
    room: a => Math.max(0, a.maxInsight() - a.insight),
    drain: (a, amt) => {
      const take = Math.min(amt, Math.max(0, a.insight));
      a.insight -= take;
      return take;
    },
    feed: (a, amt) => {
      const before = a.insight;
      a.insight = Math.min(a.maxInsight(), a.insight + amt);
      return a.insight - before;
    },
  },
  ward: {
    // Uncapped pool: its decay is its cap. %-drains read the CURRENT as
    // their base (exponential draw-down); feeds always have room.
    cur: a => a.ward,
    max: a => a.ward,
    room: () => Number.POSITIVE_INFINITY,
    drain: (a, amt) => {
      const take = Math.min(amt, Math.max(0, a.ward));
      a.ward -= take;
      return take;
    },
    feed: (a, amt) => a.gainWard(amt),
  },
  guard: {
    // The HELD stance's shield: absent (0/0) unless a guard is raised, so
    // guard-endpoint pumps idle off-stance by construction. Feeds cap at
    // the stance's live maximum (a Transgression crest may have raised
    // it); drains floor by spec — a default-floor pump never eats the
    // wall out from under its bearer.
    cur: a => a.casting?.mode === 'guard' ? (a.casting.shield ?? 0) : 0,
    max: a => a.casting?.mode === 'guard' ? (a.casting.maxShield ?? 0) : 0,
    room: a => a.casting?.mode === 'guard'
      ? Math.max(0, (a.casting.maxShield ?? 0) - (a.casting.shield ?? 0))
      : 0,
    drain: (a, amt) => {
      const cs = a.casting;
      if (cs?.mode !== 'guard') return 0;
      const take = Math.min(amt, Math.max(0, cs.shield ?? 0));
      cs.shield = (cs.shield ?? 0) - take;
      return take;
    },
    feed: (a, amt) => {
      const cs = a.casting;
      if (cs?.mode !== 'guard') return 0;
      const fed = Math.min(amt,
        Math.max(0, (cs.maxShield ?? 0) - (cs.shield ?? 0)));
      cs.shield = (cs.shield ?? 0) + fed;
      return fed;
    },
  },
};

/** The world owns the simulation clock used by presentation and co-op. */
type SupportTransfer = (inst: SkillInstance, id: string, stat: string) => void;
