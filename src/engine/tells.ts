// --- THE TELL FABRIC — visible internal state as data (engine/tells.ts) ----
//
// The roster has silhouette variety (you can tell WHAT a thing is at a
// glance) but almost no STATE variety — you cannot see that a body is nearly
// ready to burst, starving, routing, or has noticed you. A TELL is that
// missing layer: one binding from a STATE SOURCE (a drive meter, a charge
// bank, status stacks, morale, the fuse) to a VISUAL CHANNEL (a worn gauge
// part, a body tint, an under-glow, a posture lean, an adorn swap), with
// curve/band/quantize dials between them. `MonsterDef.tells` rows are the
// authoring surface; a rolled brain variant may add its own rows, so a
// TEMPERAMENT reads at a glance too (the cheapest variety multiplier in the
// engine — it multiplies minds that already exist).
//
// THE LAWS:
//  - DRAWN == TESTED. A tell resolves off the LIVE mechanic (the same map
//    the AI rule reads); it may never be decorative and never lie. The
//    read is one-way by construction: sources are pure reads, tells never
//    mutate the state they report.
//  - CHEAP. The sweep is cadenced (TELL_CFG.sweepSec), the resolved value
//    QUANTIZED (`steps`) so downstream caches (sprite bakes keyed on a
//    tinted color) meet a bounded set, and the render dress rebuilds only
//    when a quantized value actually moved (Actor.tellRev).
//  - CO-OP SAFE. The host sweeps and ships the DERIVED scalars (ActorW.tl)
//    plus the rolled variant index (ActorW.bv) — never the source state.
//    Clients materialize the same dress from the same numbers.
//  - PORTRAIT-AWARE. The bestiary renders every tell at a sane default
//    value (TellSpec.portrait ?? TELL_CFG.portraitValue) — the gauge shows
//    ITSELF in the book without pretending a live reading.
//
// This module is a PURE LEAF (the mounts.ts idiom): types, config, the
// source registry, the shaping math, and the dress materializer — all
// structural (TellBody/TellWorld views), no World import. The sweep lives
// in World.updateTells; the channels apply in render (drawActor) and
// portrait. Docs: docs/engine/tells.md; probe balance/probe_tells.ts.
// ---------------------------------------------------------------------------

import { mixHex } from '../core/math';
import type { PartSpec } from '../render/vis/parts';
import type { ActorAdorn } from './actor';
import { packDriveOf } from './pack';
import type { CastRecord } from './sequence';
import { STATUS_DEFS } from './status';
import { WIND_PUFF } from '../data/exhaustionCues';
import { STANCES, type StanceId } from '../data/aiIntent';
import { reserveVentTells } from '../data/reserveCues';
import type { ReserveSpec } from './reserves';

// --- config ----------------------------------------------------------------

export const TELL_CFG = {
  /** Seconds between value sweeps per telled body (drives etc. move slowly;
   *  the quantize step hides the cadence entirely). */
  sweepSec: 0.15,
  /** Default quantize ticks over the 0..1 value — the churn guard, and the
   *  bound on bake-cache variants for tint channels (colorDrift.steps kin). */
  steps: 8,
  /** Body-scale swell ceiling (a posture, never a hitbox lie — the breathe
   *  transform's kin; the hit surface stays the radius). */
  maxBodyScale: 0.22,
  /** Posture lean: forward shift (× radius) and screen squash at full lean. */
  lean: { shift: 0.16, squash: 0.1 },
  /** Under-glow ceiling alpha at value 1 (the attunement tone-glow's kin). */
  glowAlpha: 0.4,
  /** Default tint mix ceiling at value 1 (channel `max` overrides). */
  tintMax: 0.45,
  /** Bestiary/portrait default value when a spec carries no `portrait`. */
  portraitValue: 0.5,
} as const;

// --- data shapes -------------------------------------------------------------

/** Visual channels — what a resolved 0..1 value WEARS. All render-side
 *  consumers ride mechanisms that already exist (live parts, the drift's
 *  quantized color swap, the tone under-glow, the breathe transform, the
 *  adorn bake): a tell adds no draw path, only a binding. */
export type TellChannel =
  /** A worn GAUGE part: any registered painter, drawn in facing space with
   *  the look's live parts. The value always rides `params.fill` (gauge
   *  painters read it); the optional dials lerp the part's own scale/alpha/
   *  count/color so ANY existing painter becomes a meter without edits. */
  | {
      kind: 'part'; part: PartSpec;
      scale?: [number, number]; alpha?: [number, number];
      count?: [number, number]; color?: [string, string];
    }
  /** Body tint: the base color lerps toward `color` by value × max. Rides
   *  the same pre-bake color swap as the color drift — quantized, so the
   *  bake cache meets at most steps+1 variants per look. */
  | { kind: 'tint'; color: string; max?: number }
  /** Under-glow halo: alpha = value × TELL_CFG.glowAlpha (attunement kin). */
  | { kind: 'glow'; color?: string; max?: number }
  /** Body swell, SIGNED: draw scale 1 → 1+amp (MAGNITUDE clamped by
   *  TELL_CFG.maxBodyScale). Positive engorges (the accumulator filling);
   *  negative SHRINKS — the craven sinking into itself as its nerve goes,
   *  which is the same channel read the other way rather than a second
   *  mechanism. Presentation only — the hitbox stays the radius (the
   *  breathe law), so a cowering body is never a smaller target. */
  | { kind: 'scale'; amp: number }
  /** Posture lean, SIGNED: positive amp hunkers forward along the facing
   *  with a screen squash (the stalk); negative amp cants BACKWARD off the
   *  facing with a rise (the reader's weight-on-the-back-foot, the coiled
   *  load). Deepest magnitude wins when rows stack. */
  | { kind: 'lean'; amp?: number }
  /** Transparency: draw alpha lerps 1 → `min` as the value rises. */
  | { kind: 'alpha'; min: number }
  /** Silhouette swap: wear `adorn` while value ≥ `at` (default 0.5). */
  | { kind: 'adorn'; adorn: ActorAdorn; at?: number };

/** One tell row: STATE SOURCE → dials → VISUAL CHANNEL. */
export interface TellSpec {
  /** Source id, optionally parameterized after ':' — 'drive:hunger',
   *  'charge:fury', 'status:corrosion', 'ground:web'. Open registry
   *  (registerTellSource); unknown ids resolve 0 and validateTells names
   *  them, so a package tell can ship ahead of its source. */
  source: string;
  /** Restrict a cue to this latched health-ladder phase (zero-based). */
  duringPhase?: number;
  /** Input band mapped onto 0..1 — [at0, at1]; at1 < at0 INVERTS (a fuse
   *  counting down reads [3, 0]). Absent = the source already speaks 0..1.
   *  REQUIRED for unbounded sources (charge/fuse/stored — validateTells). */
  band?: [number, number];
  /** Response curve over the mapped value (default 'linear'): 'smooth' =
   *  smoothstep, 'early' = sqrt (reads sooner), 'late' = squared (reads
   *  only near full). */
  curve?: 'linear' | 'smooth' | 'early' | 'late';
  /** Quantize ticks (default TELL_CFG.steps; 1 = a binary threshold). */
  steps?: number;
  /** Bestiary value override (default TELL_CFG.portraitValue). */
  portrait?: number;
  channel: TellChannel;
}

// --- the source registry -----------------------------------------------------

/** The narrow body view a source reads — Actor satisfies it structurally,
 *  and the probe can hand-build one. READS ONLY: a source must never write. */
export interface TellBody {
  id: number;
  aiPhaseIdx?: number;
  aiScriptIdx?: number;
  aiRuleState?: {active?:boolean}[];
  aiPhaseSince?: number;
  aiImpulseType?: string;
  aiImpulseUntil?: number;
  aiImpulsePending?: { impulse: { type: string }; commitAt: number };
  life: number;
  maxLife(): number;
  plies: number;
  pliesMax: number;
  drives: Map<string, number>;
  charges: Map<string, number>;
  statuses: { id: string; stacks: number }[];
  /** Live buffs by id (Actor.buffs satisfies this) — the `buff:` source's
   *  read: the {do:'buff'} lane's windows (a spent-slump, a crescendo)
   *  become wearable exactly like status stacks. */
  buffs: { get(id: string): { stacks: number; def: { maxStacks?: number } } | undefined };
  aggroed: boolean;
  aiMoraleUntil: number;
  fuse?: number;
  stored?: number;
  groundKind?: string;
  // --- THE COMMITMENT LANES (the Readers' school) — all OPTIONAL, so a
  // hand-built probe body stays three lines; absent fields read 0.
  /** The live cast (Actor.casting, structurally narrowed) — the 'casting'
   *  source's bar-progress read. */
  casting?: {
    inst: { def: { id: string } };
    mode: string; elapsed: number; total: number; held: boolean;
    aiGuardWindup?: number; aiGuardReleaseAt?: number;
  } | null;
  /** THE FEINT clock (Actor.aiFeintAt): nonzero while a bluffed bar is in
   *  flight — the 'feinting' source, and the 'casting' source's exclusion
   *  (THE TELL LAYER CANNOT BLUFF: a bar may lie, the body never does). */
  aiFeintAt?: number;
  /** THE FORECAST stamp (Actor.aiFoeCastSec, written by the AI tick where
   *  the tick's lock is final): seconds left on the current TARGET's bar —
   *  the same castRemaining read every targetCasting rule makes, so the
   *  worn tell and the conduct can never disagree about what was seen. */
  aiFoeCastSec?: number;
  /** The live lock (Actor.aiTargetId) — the 'engaged' source's read: the
   *  same quarry its reserves and rules test against (a fully-reserved
   *  coil never aggroes; the LOCK is its honest marked-you truth). */
  aiTargetId?: number;
  // --- THE DEPLETION LANES (the Spent's school) — all OPTIONAL, so a
  // hand-built probe body stays three lines; absent fields read 0.
  /** Live reserve pools by id (Actor.reserves — engine/reserves.ts). */
  reserves?: Map<string, { cur: number; max: number; ventUntil?: number }>;
  /** The one SPENT boolean (Actor.spent) the slayer axis arms off. */
  spent?: boolean;
  /** THE WIND: the kite budget's live spend + its effective cap, exactly
   *  as updateAI stamped them for moveAway to read. */
  aiKiteAcc?: number;
  aiKiteSpec?: { kite: number };
  aiWindedUntil?: number;
  // --- THE CONDITIONAL-MOD LANES (the Rooted's school): the held flags
  // the stat sheet itself keys on — read, never written.
  rootedHeld?: boolean;
  nocturneHeld?: boolean;
  /** Wearing MonsterDef.bond mods right now (the bond scan's flag —
   *  engine/pack.ts reads it; the Rooted school shares it). */
  bondHeld?: boolean;
  // --- THE PACK LANES (the social school — engine/pack.ts). All OPTIONAL,
  // so a hand-built probe body stays three lines; absent fields read their
  // brave/lone defaults. Every one is a STAMP written where the mechanic
  // is DECIDED (updateMorale, the bond scan, the pack sweep, the AI tick) —
  // never a second opinion computed for the eye alone. `bondHeld` above is
  // shared with the Rooted school: one flag, both readings.
  /** THE NERVE (Actor.aiNerve): 1 steady → 0 breaking, stamped by
   *  updateMorale from the same terms as the break decision itself. */
  aiNerve?: number;
  /** How many living bodies THIS one currently empowers (Actor.wardCount,
   *  folded by the pack sweep from the very records the links draw) — the
   *  warden's own read: a court of six burns brighter than a court of one.
   *  Unbounded (a count) — a band is required. */
  wardCount?: number;
  /** Guardian proximity for a warded body (Actor.wardNear): 1 at her
   *  flank → 0 with none in reach. */
  wardNear?: number;
  /** Warded young huddled at THIS body (Actor.broodNear) — the guardian's
   *  half of wardNear, folded in the same pass. Unbounded (a count). */
  broodNear?: number;
  /** Rolled a JUVENILE at spawn (Actor.juvenile — scale ≤ juvenileBelow):
   *  the young of the world, who flee rather than fight. */
  juvenile?: boolean;
  /** THE SQUAD's aggregate (Actor.packAgg): living kin in earshot and the
   *  MEAN of every drive across them — what DriveSpec.share was already
   *  producing invisibly, finally readable. Shared by reference across a
   *  squad, so one fold serves every member. */
  packAgg?: { kin: number; drives: Map<string, number> };
  /** THE HUNT's resolved prey list (Actor.aiPrey): non-empty exactly while
   *  predation is OPEN — the same stamp World.isPrey gates hostility on,
   *  so the nose-down posture and who-counts-as-food are one fact. */
  aiPrey?: readonly string[];
  /** THE CLUTCH (Actor.clutchLive — engine/clutch.ts): the mother's live
   *  litter, stamped by birthAt + the death seam off the SAME bornOf
   *  census the clutch cap reads. */
  clutchLive?: number;
  /** Where the body stands (the `creep` source's sample point). */
  pos?: { x: number; y: number };
  // --- THE CADENCE LANE (the metronome kin — data/combos.ts registers the
  // `combo:<rule>` source): the recent-cast ring, the per-rule firing
  // ledger and the sheet's comboWindow read, exactly as the combo matcher
  // sees them (drawn == tested: the pips ARE the count). All OPTIONAL.
  castRing?: readonly CastRecord[] | null;
  comboFire?: { get(id: string): { at: number; seq: number } | undefined } | null;
  sheet?: { get(stat: string): number };
  // --- THE STANCE LANES (engine/intent.ts stepStance — docs/design/npc-ai-direction.md,
  // phase 7). OPTIONAL; absent reads 0.
  /** How it prefers to fight right now (Actor.aiStance): the stamp its rings and its
   *  decisions read, so the posture and the walk are one fact. */
  aiStance?: string;
  /** The distance it is keeping as of its last decision, 0 when it is not kiting
   *  (Actor.aiKiteKeep): a stance that keeps away shows only while it really does. */
  aiKiteKeep?: number;
  /** Its temperament (Actor.aiTemper), drawn once from its own die. */
  aiTemper?: { bold: number };
  /** Anti-backoff Cornered Counter-Stance & elemental harmonic cadence reads (drawn == tested). */
  aiCorneredTimer?: number;
  aiHarmonicState?: 'glide' | 'coalesce' | 'ebb';
  aiHarmonicTimer?: number;
  /** Snatched world spoils (MonsterDef.looter — bandit/goblin loot-pouch tell). */
  lootSack?: readonly unknown[];
  /** Circadian slumber & territorial warning flags (drawn == tested). */
  aiAsleep?: boolean;
  aiTerritorialWarn?: boolean;
  /** Squad set-play & Radiant task physical tells (drawn == tested, zero captions). */
  aiSquadPlayPhase?: 'telegraph' | 'active';
  aiRadiantPayload?: unknown;
  aiRadiantAlarmRun?: boolean;
}

/** The narrow world view (the clock, the sky's light, the living ground). */
export interface TellWorld {
  time: number;
  radiance?(): number;
  /** Live creep cover at a point — one named KIND, or the peak of any
   *  kind when `kind` is undefined (World supplies the fabric's own
   *  gameplay predicate, so drawn == tested rides through unchanged). */
  creepCoverAt?(kind: string | undefined, x: number, y: number): number;
  /** THE PRESSURE LANE (the scald kit — card 6: the magazine IS the bank):
   *  a body's kit skill's live use-charge bank as {count, max} — World
   *  reads the SAME instance the scripted cast spends (aiKitInstance) and
   *  the same bank useSkill spends. Absent = 0. */
  kitRounds?(body: TellBody, skillId: string): { count: number; max: number } | undefined;
}

/** One state source: (body, world, arg-after-colon) → raw reading. Raw may
 *  be unbounded (seconds, stacks, counts) — the spec's `band` maps it. */
export type TellSource = (a: TellBody, w: TellWorld, arg?: string) => number;

/** Sources whose raw reading is NOT already 0..1 — their specs must band. */
const UNBOUNDED = new Set<string>(['charge', 'fuse', 'stored', 'foecast', 'warding', 'kin', 'brood', 'clutch', 'phaseAge']);

export const TELL_SOURCES: Record<string, TellSource> = {
  /** Constant — the identity-marker lane (temperament dress: the mark IS
   *  the rolled mind, honest by construction). */
  always: () => 1,
  ruleActive: (a,_w,arg) => a.aiRuleState?.[Number(arg)]?.active ? 1 : 0,
  scriptAct: (a, _w, arg) => a.aiScriptIdx === Number(arg) ? 1 : 0,
  /** Seconds in the actual AI phase. A restored phase without a clock has already settled. */
  phaseAge: (a, w) => (a.aiPhaseIdx ?? -1) < 0 ? 0 : a.aiPhaseSince === undefined ? Infinity : Math.max(0, w.time - a.aiPhaseSince),
  /** A movement impulse is visible only while the brain actually wears the override. */
  impulse: (a, w, arg) => a.aiImpulseType && (!arg || a.aiImpulseType === arg) && (a.aiImpulseUntil ?? 0) > w.time ? 1 : 0,
  /** Folded preparation and committed pursuit share a single body part. */
  impulsePose: (a, w, arg) => a.aiImpulsePending && (!arg || a.aiImpulsePending.impulse.type === arg) ? .5 : TELL_SOURCES.impulse(a,w,arg),
  /** Own life fraction (band [1, 0.3] = "reads as the wounds deepen"). */
  life: a => {
    const max = a.maxLife();
    return max > 0 ? Math.max(0, Math.min(1, a.life / max)) : 0;
  },
  /** Live vulnerability window (sheet.get('damageTaken') > 1): 0 at normal/guarded,
   *  1 at +30% damageTaken — DRAWN == TESTED directly off the sheet. */
  vulnerable: a => {
    const dt = a.sheet?.get('damageTaken') ?? 1;
    return dt > 1.001 ? Math.min(1, (dt - 1) / 0.3) : 0;
  },
  /** Plies SPENT fraction (the ply fabric): 0 fresh → 1 one blow from done. */
  plies: a => (a.pliesMax > 0 ? (a.pliesMax - a.plies) / a.pliesMax : 0),
  /** THE WANTS (BrainDef.drives): the named meter, already 0..1 — the same
   *  map the AI rules read (drawn == decided). */
  drive: (a, _w, arg) => (arg ? a.drives.get(arg) ?? 0 : 0),
  /** Banked charges, RAW count (band maps the cap). */
  charge: (a, _w, arg) => (arg ? a.charges.get(arg) ?? 0 : 0),
  /** Status stacks / the def's own cap (presence = 1 for non-stackers) —
   *  the SAME registry row every stack mechanic reads. */
  status: (a, _w, arg) => {
    if (!arg) return 0;
    for (const s of a.statuses) {
      if (s.id === arg) {
        const cap = Math.max(1, STATUS_DEFS[arg]?.maxStacks ?? 1);
        return Math.max(0, Math.min(1, (s.stacks || 1) / cap));
      }
    }
    return 0;
  },
  /** A live BUFF by id: stacks / its own def's cap (presence = 1 for
   *  non-stackers) — the status source's twin over the buff map, so a
   *  {do:'buff'} window (the accumulators' spent slump, a crescendo) is
   *  wearable state like any other. */
  buff: (a, _w, arg) => {
    if (!arg) return 0;
    const b = a.buffs.get(arg);
    if (!b) return 0;
    const cap = Math.max(1, b.def.maxStacks ?? 1);
    return Math.max(0, Math.min(1, (b.stacks || 1) / cap));
  },
  // --- THE COMMITMENT SOURCES (the Readers' school — docs/engine/tells.md).
  /** Own REAL bar progress 0..1 (elapsed/total; a held channel reads 1) —
   *  the wind-up DRAWN ON THE BODY. Optionally parameterized by skill id
   *  ('casting:bulwark_set' reads only that skill's bar). A BLUFFED bar
   *  (aiFeintAt in flight) reads 0 BY LAW: the tell layer cannot bluff —
   *  a feint can fool readers of the BAR, never readers of the BODY, and
   *  that structural honesty is what licenses common feints at all. */
  casting: (a, _w, arg) => {
    const cs = a.casting;
    if (!cs) return 0;
    if (a.aiFeintAt !== undefined && a.aiFeintAt > 0) return 0;
    if (arg !== undefined && cs.inst.def.id !== arg) return 0;
    if (cs.mode === 'channel') return cs.held ? 1 : 0;
    return cs.total > 0 ? Math.max(0, Math.min(1, cs.elapsed / cs.total)) : 0;
  },
  /** A BLUFFED bar in flight (BehaviorSpec.feint — the bar began for real
   *  and will drop payload-less at the beat): the liar's own honest tell.
   *  Wear it on the GUARD side and 'casting' on the STRIKE side and which
   *  limb loads IS the information — the readable-bluff license. */
  feinting: a =>
    (a.aiFeintAt !== undefined && a.aiFeintAt > 0 && !!a.casting ? 1 : 0),
  /** THE FORECAST: seconds left on the current TARGET's bar, exactly as
   *  the mind read it this tick (Actor.aiFoeCastSec — stamped beside the
   *  lock by updateAI through the same castRemaining every targetCasting
   *  rule evaluates: the reader's lean and the reader's retreat can never
   *  disagree). Unbounded (seconds) — a band is required; [0, 0.35] reads
   *  full while a bar has ≥0.35s left and eases off as it closes. */
  foecast: a => a.aiFoeCastSec ?? 0,
  /** Actual committed guard-release progress; vanishes on break/interrupt. */
  guardRelease: (a, w) => {
    const cs = a.casting;
    if (cs?.aiGuardReleaseAt === undefined || !cs.aiGuardWindup) return 0;
    return Math.max(0, Math.min(1, 1 - (cs.aiGuardReleaseAt - w.time) / cs.aiGuardWindup));
  },
  /** A live QUARRY stands (the same lock its reserves and rules test —
   *  Actor.aiTargetId): the engaged-read for bodies whose whole kit WAITS.
   *  A fully-reserved coil never aggroes (aggro rides taunts, wounds,
   *  relentless minds and the watch ladder — never a quiet lock), but it
   *  has absolutely marked you, and the marking is the tell. */
  engaged: a => (a.aiTargetId !== undefined ? 1 : 0),
  /** Has this body noticed ANYONE — the watcher's step tell. */
  alert: a => (a.aggroed ? 1 : 0),
  /** Routing RIGHT NOW (the morale machinery's break window). */
  morale: (a, w) => (w.time < a.aiMoraleUntil ? 1 : 0),
  /** Armed self-detonation fuse, seconds REMAINING (band [total, 0]). */
  fuse: a => a.fuse ?? 0,
  /** Banked reservoir (Actor.stored — the Tree-of-Life lane), raw. */
  stored: a => a.stored ?? 0,
  /** The sky's light (world/radiance.ts) — day/night-phase tells. */
  radiance: (_a, w) => w.radiance?.() ?? 1,
  /** Standing on the named ground kind — claimed-terrain tells. */
  ground: (a, _w, arg) => (arg !== undefined && a.groundKind === arg ? 1 : 0),
  // --- THE PACK SOURCES (the social school — docs/engine/pack.md). A group
  // of enemies read as N independent bodies because every relationship
  // between them was invisible. Each source below is a pure read of social
  // machinery the engine ALREADY ran (morale, the bond scan, DriveSpec's
  // shared appetite, juvenile rolls) — the structure was always there; this
  // is the first time it can be SEEN. Kill order becomes legible.
  /** THE NERVE: 1 steady → 0 breaking. The continuous shadow of MoraleSpec's
   *  binary break, stamped by updateMorale from the SAME terms that decide
   *  it. Wear it banded [1, 0] and a body about to rout LOOKS like a body
   *  about to rout — pressure becomes a visible resource. Bodies that
   *  author no morale read 1 (the brave default). */
  nerve: a => a.aiNerve ?? 1,
  /** WARDED: this body currently wears a pack bond's mods — the
   *  beneficiary's own read of the line drawn to it, for kin who should
   *  visibly stand taller in their warden's reach. */
  warded: a => (a.bondHeld ? 1 : 0),
  /** WARDING: how many living bodies this one empowers RIGHT NOW — folded
   *  by the pack sweep from the same records the links draw, so the
   *  warden's glow and its court are one count. Unbounded: band it
   *  ([0, 5] reads a full court at five). */
  warding: a => a.wardCount ?? 0,
  /** GUARDED: the ward's guardian proximity, 1 at her flank → 0 with none
   *  in reach (MoraleSpec.wardTo). The huddle, drawn. */
  guarded: a => a.wardNear ?? 0,
  /** THE BROOD: how many warded young are huddled at THIS body — the
   *  guardian's half of `guarded`, from the same fold. A matriarch standing
   *  over her calves should read differently from one standing alone, and
   *  this is the number that says so. Unbounded: band it. */
  brood: a => a.broodNear ?? 0,
  /** THE CLUTCH (engine/clutch.ts): living bodies BORN OF this one — the
   *  mother's live litter, from the SAME bornOf census the clutch cap
   *  reads (drawn == capped; birthAt and the death seam keep the stamp).
   *  RAW count — band it ([0, 6] reads a filling clutch; invert with the
   *  channel's scale to draw a crate that EMPTIES as the litter runs). */
  clutch: a => a.clutchLive ?? 0,
  /** JUVENILE: rolled young at spawn (scale ≤ juvenileBelow). The identity
   *  marker for a den's small — an `always` for the young only. */
  juvenile: a => (a.juvenile ? 1 : 0),
  /** KIN: living squadmates in earshot, RAW (band it — [1, 8] reads a
   *  swelling horde, [8, 1] a thinning one: the same source tells "we are
   *  many" or "I am the last" depending only on which way you band it). */
  kin: a => a.packAgg?.kin ?? 0,
  /** THE PACK'S APPETITE: the squad's MEAN of a named drive — the group
   *  meter DriveSpec.share was already keeping and never showing. An
   *  individual wolf's hunger is 'drive:hunger'; what the PACK wants is
   *  this. Already 0..1 (a mean of bounded meters). Squadless bodies read
   *  their OWN meter (packDriveOf — the ONE read the AI condition shares,
   *  so the crest can never draw "fed" over a lone starving belly). */
  packDrive: (a, _w, arg) => (arg ? packDriveOf(a, arg) : 0),
  /** COURSING: predation is OPEN — the resolved prey stamp the hostility
   *  gate itself reads (World.isPrey). A pack that has decided the meadow
   *  is food wears it, and you can tell at a glance whether you are being
   *  hunted or merely walked past. */
  coursing: a => (a.aiPrey?.length ? 1 : 0),
  // --- THE DEPLETION SOURCES (the Spent's school — docs/engine/reserves.md).
  // Everything below reads a reservoir the engine ALREADY kept and never
  // showed. None of them add state; each is a pure read of a live map, so
  // the gauge on the body and the number the mechanic spends are the same
  // number by construction.
  /** THE RESERVE (engine/reserves.ts): named pool fill, 0..1 — bounded by
   *  construction (the fabric knows its own capacity), so unlike `charge`
   *  it needs no band. 'reserve:breath' is the bellows' bladder; band it
   *  [1, 0] to read as a DRAIN instead of a fill. */
  reserve: (a, _w, arg) => {
    if (!arg) return 0;
    const r = a.reserves?.get(arg);
    if (!r) return 0;
    return r.max > 0 ? Math.max(0, Math.min(1, r.cur / r.max)) : 0;
  },
  /** reserveVent follows the actual recovery window, separately from its
   * optional vulnerability status (cleansing that status does not refill fuel). */
  reserveVent: (a, w, arg) => arg && (a.reserves?.get(arg)?.ventUntil ?? 0) > w.time ? 1 : 0,
  /** IS THIS BODY SPENT — any reserve at/below its threshold, or a vent
   *  window standing open. The one boolean the slayer lane's `spentbane`
   *  arms off, so the punish window and the tell that advertises it can
   *  never disagree about when it is open. */
  spent: a => (a.spent ? 1 : 0),
  /** THE WIND (BEHAVIOR_CFG.defaultKite / TempoSpec.kite): retreat budget
   *  SPENT, 0 fresh → 1 blown. Every breathing body in the bestiary
   *  already carries this and none of them ever showed it — which is why
   *  chasing a kiter read as futility instead of a rhythm. */
  wind: a => {
    const cap = a.aiKiteSpec?.kite;
    if (!cap || cap <= 0 || !Number.isFinite(cap)) return 0;
    return Math.max(0, Math.min(1, (a.aiKiteAcc ?? 0) / cap));
  },
  /** WINDED RIGHT NOW — the legs are out and it cannot backpedal. The
   *  punish beat's own tell (morale's shape, in the lungs). */
  winded: (a, w) => (w.time < (a.aiWindedUntil ?? 0) ? 1 : 0),
  // --- THE CONDITIONAL-MOD SOURCES (the Rooted's school). Three fields
  // have quietly worn and shed whole Modifier[] sets for months with no
  // outward sign; these read the exact HELD FLAGS the stat sheet keys on.
  /** Standing on its own claimed ground (MonsterDef.rooted, engine/
   *  rooted.ts) — the thrive/wilt read. */
  rooted: a => (a.rootedHeld ? 1 : 0),
  /** Its hour is standing (MonsterDef.nocturne) — the body that opens in
   *  the dark and closes by day, so a player learns to read the CLOCK off
   *  the enemy. */
  nocturne: a => (a.nocturneHeld ? 1 : 0),
  /** Its pack bond is holding (MonsterDef.bond) — the priority read: the
   *  softened body is visibly softened. */
  bonded: a => (a.bondHeld ? 1 : 0),
  /** Live creep cover underfoot, 0..1 — ANY kind bare, or one named kind
   *  ('creep:rootmire'). Reads the fabric's own gameplay predicate, so the
   *  membrane drawn under the feet is the membrane the tell reports. */
  creep: (a, w, arg) =>
    (a.pos && w.creepCoverAt ? w.creepCoverAt(arg, a.pos.x, a.pos.y) : 0),
  /** THE PRESSURE GAUGE (the scald kit — card 6): a kit skill's banked
   *  use-charges as a 0..1 fill ('rounds:<skillId>') — the magazine /
   *  empower grammar IS the bank, no new resource; the spout-hopper's jet
   *  legs and the lancer's pressure-pack read it (a full pack = the
   *  finisher is loaded). Reads the SAME bank useSkill spends from. */
  rounds: (a, w, arg) => {
    const r = arg && w.kitRounds ? w.kitRounds(a, arg) : undefined;
    return r && r.max > 0 ? r.count / r.max : 0;
  },
  // --- THE STANCE SOURCES (data/aiIntent.ts STANCE_TELLS).
  /** Holding the named stance ('stance:press') against a live prey. No prey, no posture,
   *  so a body walking home never leans at nothing; and a stance that keeps away shows
   *  only while the body is kiting, so one whose shot is dry or resting walks in upright. */
  stance: (a, _w, arg) => (arg !== undefined && a.aiStance === arg && a.aiTargetId !== undefined
    && (STANCES[arg as StanceId]?.closes || (a.aiKiteKeep ?? 0) > 0) ? 1 : 0),
  /** Its temperament's lean: 'temper:bold' reads how bold it is, 'temper:timid' how
   *  timid, each 0 on the other side. Drawn once, so it never flickers. */
  temper: (a, _w, arg) => {
    const b = a.aiTemper?.bold ?? 0;
    return arg === 'bold' ? Math.max(0, b) : arg === 'timid' ? Math.max(0, -b) : 0;
  },
  /** CORNERED COUNTER-STANCE: 1 while a pinned combatant has cancelled retreat to stand and fight. */
  cornered: a => ((a.aiCorneredTimer ?? 0) > 0 ? 1 : 0),
  /** HARMONIC COALESCE: 0..1 core energy swell as an elemental decelerates to discharge a cast. */
  harmonic: a => {
    if (a.aiHarmonicState !== 'coalesce') return 0;
    const rem = Math.max(0, Math.min(0.38, a.aiHarmonicTimer ?? 0));
    return 1 - rem / 0.38;
  },
  /** HARMONIC EBB: 1 during the post-cast dimmed anchor window (the guaranteed elemental catch beat). */
  harmonic_ebb: a => (a.aiHarmonicState === 'ebb' && (a.aiHarmonicTimer ?? 0) > 0 ? 1 : 0),
  /** LOOT POUCH: 0..1 fill as a looter bandit/goblin pockets ground spoils (full at 3 items). */
  loot: a => Math.min(1, (a.lootSack?.length ?? 0) / 3),
  /** CIRCADIAN SLUMBER: 1 while an unalerted creature is resting in its circadian sleep window. */
  asleep: a => (a.aiAsleep ? 1 : 0),
  /** TERRITORIAL WARNING: 1 while an unprovoked territorial watcher stands planted and warning an intruder. */
  territorial: a => (a.aiTerritorialWarn ? 1 : 0),
};

/** Extend the vocabulary (packages register their own state reads). */
export function registerTellSource(id: string, fn: TellSource): void {
  TELL_SOURCES[id] = fn;
}

// --- resolve + shape ---------------------------------------------------------

/** Split 'drive:hunger' → the registered source + its arg. Exact-id rows
 *  win (a package may register a literal 'drive:dread' override). */
function sourceOf(id: string): { fn: TellSource | undefined; arg?: string } {
  const exact = TELL_SOURCES[id];
  if (exact) return { fn: exact };
  const i = id.indexOf(':');
  if (i < 0) return { fn: undefined };
  return { fn: TELL_SOURCES[id.slice(0, i)], arg: id.slice(i + 1) };
}

/** Resolve ONE spec against a live body: raw read → band map → curve →
 *  quantize. Pure; deterministic; the ONE resolver the sweep, the wire,
 *  and every probe read (drawn == tested). */
export function resolveTell(spec: TellSpec, a: TellBody, w: TellWorld): number {
  if (spec.duringPhase !== undefined && a.aiPhaseIdx !== spec.duringPhase) return 0;
  const { fn, arg } = sourceOf(spec.source);
  if (!fn) return 0;
  let v = fn(a, w, arg);
  if (spec.band) {
    const [lo, hi] = spec.band;
    v = hi === lo ? 0 : (v - lo) / (hi - lo);
  }
  v = Math.max(0, Math.min(1, v));
  switch (spec.curve) {
    case 'smooth': v = v * v * (3 - 2 * v); break;
    case 'early': v = Math.sqrt(v); break;
    case 'late': v = v * v; break;
  }
  const steps = Math.max(1, spec.steps ?? TELL_CFG.steps);
  // Quantize (the churn guard), then land on a 3-decimal grid — the WIRE
  // format. Host and client materialize from the identical number, so a
  // threshold channel (adorn `at`) can never disagree across the seam.
  return Math.round(Math.round(v * steps) / steps * 1000) / 1000;
}

type PhaseArtBrain = { rules?:{ wornPart?:PartSpec }[]; phases?: { wornPart?: PartSpec }[]; script?: { wornPart?: PartSpec }[] };
const NON_BREATHING_MATERIALS = new Set<string>([
  'slime', 'verdant', 'bone', 'stone', 'metal', 'wood', 'crystal', 'ice', 'ember',
  'ethereal', 'void', 'cosmic', 'cloth', 'plant', 'wax', 'fungus', 'mirror', 'glass', 'tar', 'ash',
]);

type ExtraDefTellsProvider = (def: Record<string, unknown>) => TellSpec[] | undefined;
const extraDefTellsProviders: ExtraDefTellsProvider[] = [];
let harmonicRetreatProvider: ExtraDefTellsProvider | null = null;

/** Allow the intent/cadence/doctrine layers to contribute derived def tells (e.g. STANCE_TELLS,
 *  CORNERED_TELLS) directly inside `tellSpecsOf` so `a.tellSpecs` matches `tellSpecsOf(def, variant)`
 *  everywhere (host, co-op snapshot, and seamless `MassDormancy.nativeTellClockOwned` alike). */
export function registerExtraDefTells(fn: ExtraDefTellsProvider): void {
  if (!extraDefTellsProviders.includes(fn)) extraDefTellsProviders.push(fn);
}

/** Register the non-breathing elemental harmonic retreat-tell family (replaces biological WIND_PUFF). */
export function registerHarmonicRetreatTells(fn: ExtraDefTellsProvider): void {
  harmonicRetreatProvider = fn;
}

function defaultRetreatTells(def: {
  breathes?: boolean;
  material?: string;
  brain?: { tempo?: { kite?: number } | null };
}): TellSpec[] {
  if (def.brain?.tempo === null) return [];
  if (def.brain?.tempo?.kite !== undefined) return WIND_PUFF;
  const breathes = def.breathes ?? !(def.material && NON_BREATHING_MATERIALS.has(def.material));
  if (breathes) return WIND_PUFF;
  const harmonic = harmonicRetreatProvider ? harmonicRetreatProvider(def as Record<string, unknown>) : undefined;
  return harmonic ?? [];
}

interface TellSpecsMemoEntry {
  tells: unknown;
  retreatTells: unknown;
  reserves: unknown;
  brain: unknown;
  brainVariants: unknown;
  providerCount: number;
  hasHarmonic: boolean;
  byVariant: Map<number, TellSpec[] | undefined>;
}
const TELL_SPECS_MEMO = new WeakMap<object, TellSpecsMemoEntry>();

/** Authored rows, rolled personality, then the shared retreat & stance vocabulary.
 * Defaults apply at mint/adopt, including runtime-added definitions and
 * nonbreathing bodies with an explicit kite budget. Non-breathing elementals,
 * constructs, and undead without an explicit biological kite budget omit `WIND_PUFF`
 * (elementals wear `HARMONIC_TELLS`). Inactive sources read zero, so tireless bodies
 * stay visually quiet. Memoized per `(def, variantIdx)` for zero allocation and
 * reference equality (`===`) across `a.tellSpecs`, `bodyTellSpecs`, and seamless `MassDormancy`. */
export function tellSpecsOf(
  def: { tells?: TellSpec[]; brainVariants?: { tells?: TellSpec[]; brain?: PhaseArtBrain }[];
    retreatTells?: TellSpec[]; reserves?: ReserveSpec[];
    breathes?: boolean; material?: string;
    brain?: { tempo?: { kite?: number } | null } & PhaseArtBrain } | undefined,
  variantIdx?: number,
): TellSpec[] | undefined {
  if (!def) return undefined;
  const key = variantIdx ?? -1;
  const pCount = extraDefTellsProviders.length;
  const hasHarm = harmonicRetreatProvider !== null;
  let memo = TELL_SPECS_MEMO.get(def);
  if (memo
    && memo.tells === def.tells
    && memo.retreatTells === def.retreatTells
    && memo.reserves === def.reserves
    && memo.brain === def.brain
    && memo.brainVariants === def.brainVariants
    && memo.providerCount === pCount
    && memo.hasHarmonic === hasHarm
    && memo.byVariant.has(key)) {
    return memo.byVariant.get(key);
  }
  const vt = variantIdx !== undefined ? def.brainVariants?.[variantIdx]?.tells : undefined;
  const retreat = def.retreatTells ?? defaultRetreatTells(def);
  const reserveCues = reserveVentTells(def.reserves);
  let extra: TellSpec[] | undefined;
  for (let i = 0; i < pCount; i++) {
    const rows = extraDefTellsProviders[i](def as Record<string, unknown>);
    if (rows?.length) extra = extra ? [...extra, ...rows] : rows;
  }
  let result: TellSpec[] | undefined;
  if (reserveCues.length || extra?.length) {
    const out = [...(def.tells ?? []), ...(vt ?? []), ...retreat, ...reserveCues, ...(extra ?? [])];
    result = out.length ? out : undefined;
  } else if (!vt?.length && !def.tells?.length) {
    result = retreat.length ? retreat : undefined;
  } else if (!vt?.length && !retreat.length) {
    result = def.tells?.length ? def.tells : undefined;
  } else {
    result = [...(def.tells ?? []), ...(vt ?? []), ...retreat];
  }

  const brain = (variantIdx === undefined ? undefined : def?.brainVariants?.[variantIdx]?.brain) ?? def?.brain;
  const script = brain?.script?.length ? brain.script : undefined;
  const phases = script ?? brain?.phases;
  // Append to keep existing tell slots stable on the wire. Only allocate for an authored part.
  let parts: TellSpec[] | undefined;
  phases?.forEach((phase, index) => {
    if (!phase.wornPart) return;
    (parts ??= []).push({ source: script ? `scriptAct:${index}` : 'always', duringPhase: script ? undefined : index, steps: 1, portrait: 0,
      channel: { kind: 'part', part: phase.wornPart, alpha: [0, phase.wornPart.alpha ?? 1] } });
  });
  brain?.rules?.forEach((rule,index)=>{
    if(rule.wornPart)(parts??=[]).push({source:`ruleActive:${index}`,steps:1,portrait:0,
      channel:{kind:'part',part:rule.wornPart,alpha:[0,rule.wornPart.alpha??1]}});
  });
  if (parts) result = [...(result ?? []), ...parts];
  if (!memo
    || memo.tells !== def.tells
    || memo.retreatTells !== def.retreatTells
    || memo.reserves !== def.reserves
    || memo.brain !== def.brain
    || memo.brainVariants !== def.brainVariants
    || memo.providerCount !== pCount
    || memo.hasHarmonic !== hasHarm) {
    memo = {
      tells: def.tells,
      retreatTells: def.retreatTells,
      reserves: def.reserves,
      brain: def.brain,
      brainVariants: def.brainVariants,
      providerCount: pCount,
      hasHarmonic: hasHarm,
      byVariant: new Map(),
    };
    TELL_SPECS_MEMO.set(def, memo);
  }
  memo.byVariant.set(key, result);
  return result;
}

// --- the render dress ----------------------------------------------------------
// Materialized channel state — everything drawActor / the portrait needs,
// derived ONLY from (specs, values). Instances persist on the actor and
// mutate in place on rebuild: zero steady-state allocation, and a painter
// param object the sweep can write through (`fill`).

export interface WornPart extends PartSpec {
  motionRow?: number;
  motionAlpha?: [number,number];
  motionFace?: PartSpec;
}

export interface TellDress {
  /** The rev the dress was built at (rebuild only when the actor's moved). */
  rev: number;
  /** Worn gauge parts, materialized (own params objects; `fill` = value). */
  parts?: WornPart[];
  /** Pre-bake color swap: mix(base, color, f) — f quantized. */
  tint?: { color: string; f: number };
  /** Under-glow: alpha at draw = a (color absent = the body's own). */
  glow?: { color?: string; a: number };
  /** Body draw-scale multiplier (1 = none). */
  scale: number;
  /** Posture lean, SIGNED −1..1 (positive = the forward stalk, negative =
   *  the back-foot cant; renderer shifts along ±facing and squashes or
   *  rises to match). */
  lean: number;
  /** Draw-alpha multiplier (1 = none). */
  alpha: number;
  /** Adorn override while a threshold channel holds. */
  adorn?: ActorAdorn;
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Build/refresh a dress from (specs, values) IN PLACE. Returns the same
 *  object every call (identity-stable — the no-churn law); values array
 *  may be shorter than specs (client warm-up): missing rows read 0. */
export function materializeTellDress(
  specs: TellSpec[], values: ArrayLike<number> | undefined, rev: number,
  into?: TellDress,
): TellDress {
  const d: TellDress = into ?? { rev: -1, scale: 1, lean: 0, alpha: 1 };
  d.rev = rev;
  d.tint = undefined; d.glow = undefined; d.adorn = undefined;
  d.scale = 1; d.lean = 0; d.alpha = 1;
  let partIdx = 0;
  for (let i = 0; i < specs.length; i++) {
    const spec = specs[i];
    const v = values ? values[i] ?? 0 : 0;
    const ch = spec.channel;
    switch (ch.kind) {
      case 'part': {
        if (!d.parts) d.parts = [];
        let inst = d.parts[partIdx];
        if (!inst || inst.kind !== ch.part.kind) {
          // First build (or spec shape changed): clone the authored part so
          // the dress owns its params — the def row is never written.
          inst = { ...ch.part, params: { ...ch.part.params } };
          d.parts[partIdx] = inst;
        }
        if (ch.part.unfold) { inst.motionRow = i; inst.motionAlpha = ch.alpha; }
        if (!inst.params) inst.params = {};
        inst.params.fill = v;
        if (ch.scale) inst.scale = lerp(ch.scale[0], ch.scale[1], v);
        if (ch.alpha) inst.alpha = lerp(ch.alpha[0], ch.alpha[1], v);
        if (ch.count) inst.params.n = Math.round(lerp(ch.count[0], ch.count[1], v));
        if (ch.color) inst.color = mixHex(ch.color[0], ch.color[1], v);
        partIdx++;
        break;
      }
      case 'tint': {
        const f = v * (ch.max ?? TELL_CFG.tintMax);
        // Deepest tint wins (never stacks — the ghostAlpha law's shape).
        if (f > 0 && (!d.tint || f > d.tint.f)) d.tint = { color: ch.color, f };
        break;
      }
      case 'glow': {
        const alpha = v * (ch.max ?? TELL_CFG.glowAlpha);
        if (alpha > 0.01 && (!d.glow || alpha > d.glow.a)) d.glow = { color: ch.color, a: alpha };
        break;
      }
      case 'scale': {
        // SIGNED (the collapse law, the lean's kin): the MAGNITUDE is
        // clamped, the sign carried — a sac engorging and a coward sinking
        // are one channel read two ways, never two mechanisms.
        const cap = TELL_CFG.maxBodyScale;
        d.scale *= 1 + Math.max(-cap, Math.min(cap, ch.amp)) * v;
        break;
      }
      case 'lean': {
        // SIGNED (the back-foot law): the deepest MAGNITUDE wins, sign
        // carried — a forward stalk and a backward cant never average
        // into a lie of neutrality.
        const lv = Math.max(-1, Math.min(1, (ch.amp ?? 1) * v));
        if (Math.abs(lv) > Math.abs(d.lean)) d.lean = lv;
        break;
      }
      case 'alpha':
        d.alpha *= lerp(1, Math.max(0, Math.min(1, ch.min)), v);
        break;
      case 'adorn':
        if (v >= (ch.at ?? 0.5)) d.adorn = ch.adorn;
        break;
    }
  }
  if (d.parts && d.parts.length > partIdx) d.parts.length = partIdx;
  return d;
}

/** The one dress accessor (renderer, portraits-of-the-living, probes):
 *  identity-stable — returns the SAME object until tellRev moves, then
 *  rebuilds IN PLACE (part instances persist; params mutate). Works on
 *  host and client alike: both hold specs + swept/wired values. */
export function tellDressOf(a: {
  tellSpecs?: TellSpec[]; tells?: number[]; tellRev: number; tellVis?: TellDress;
}): TellDress | undefined {
  const specs = a.tellSpecs;
  if (!specs?.length) return undefined;
  const vis = a.tellVis;
  if (vis && vis.rev === a.tellRev) return vis;
  return (a.tellVis = materializeTellDress(specs, a.tells, a.tellRev, vis));
}

/** The portrait's dress: every row at its sane default (no live body). */
export function tellPortraitDress(specs: TellSpec[]): TellDress {
  const values = specs.map(s => {
    const v = s.portrait ?? TELL_CFG.portraitValue;
    const steps = Math.max(1, s.steps ?? TELL_CFG.steps);
    return Math.round(Math.max(0, Math.min(1, v)) * steps) / steps;
  });
  return materializeTellDress(specs, values, 0);
}

// --- integrity ---------------------------------------------------------------

/** Walk a def registry: every tells row (def-level and per-variant) must
 *  name a resolvable source, band its unbounded sources, and wear a channel
 *  whose part painter exists. Returns human-readable faults (probe food). */
export function validateTells(
  defs: Record<string, { tells?: TellSpec[]; brain?: PhaseArtBrain; brainVariants?: { tells?: TellSpec[]; brain?: PhaseArtBrain }[];
    retreatTells?: TellSpec[] } | undefined>,
  painters: Record<string, unknown>,
): string[] {
  const bad: string[] = [];
  const checkRow = (owner: string, spec: TellSpec, i: number): void => {
    const tag = `${owner} tells[${i}]`;
    const { fn } = sourceOf(spec.source);
    if (!fn) bad.push(`${tag}: unknown source '${spec.source}'`);
    const prefix = spec.source.includes(':') ? spec.source.slice(0, spec.source.indexOf(':')) : spec.source;
    if (UNBOUNDED.has(prefix) && !spec.band) {
      bad.push(`${tag}: source '${spec.source}' is unbounded — a band is required`);
    }
    if (spec.band && spec.band[0] === spec.band[1]) {
      bad.push(`${tag}: degenerate band [${spec.band[0]}, ${spec.band[1]}]`);
    }
    if (spec.duringPhase !== undefined && (!Number.isInteger(spec.duringPhase) || spec.duringPhase < 0)) bad.push(`${tag}: invalid phase index`);
    if (spec.steps !== undefined && spec.steps < 1) bad.push(`${tag}: steps < 1`);
    const ch = spec.channel;
    if (ch.kind === 'part' && !painters[ch.part.kind]) {
      bad.push(`${tag}: part kind '${ch.part.kind}' resolves to no painter`);
    }
  };
  const checkPhaseParts = (owner: string, brain?: PhaseArtBrain): void => {
    brain?.rules?.forEach((rule,index)=>{
      if(rule.wornPart && !painters[rule.wornPart.kind])bad.push(`${owner} rule[${index}]: no painter for '${rule.wornPart.kind}'`);
    });
    (brain?.script?.length ? brain.script : brain?.phases)?.forEach((phase, index) => {
      if (phase.wornPart && !painters[phase.wornPart.kind]) {
        bad.push(`${owner} phase[${index}]: no painter for '${phase.wornPart.kind}'`);
      }
    });
  };
  for (const id in defs) {
    const def = defs[id];
    if (!def) continue;
    def.tells?.forEach((t, i) => checkRow(id, t, i));
    (def.retreatTells ?? WIND_PUFF).forEach((t, i) => checkRow(`${id} retreat`, t, i));
    checkPhaseParts(id, def.brain);
    def.brainVariants?.forEach((v, vi) => {
      const owner = `${id} variant[${vi}]`;
      v.tells?.forEach((t, i) => checkRow(owner, t, i));
      checkPhaseParts(owner, v.brain);
    });
  }
  return bad;
}
