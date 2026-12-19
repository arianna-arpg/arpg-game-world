// ---------------------------------------------------------------------------
// Status ailments — data-driven like everything else.
//
// A status either ticks damage over time (dot), applies temporary modifiers
// to its victim (mods), or both. New ailments are added to STATUS_DEFS and
// referenced from any skill's `status` effect by id.
// ---------------------------------------------------------------------------

import { conversionStat, mod, STAT_DEFS, type DamageType, type Modifier, type SkillTag } from './stats';
import type { PartSpec } from '../render/vis/parts';
import { IMPALE_BODY_CUE, IMPALE_SCREEN_CUE } from '../data/impaleCues';
import { mechanicBurst } from '../data/mechanicVisuals';
import { AILMENT_BODY } from '../data/ailmentBodyCues';

export interface StatusBodyCue {
  lean?: number;
  parts?: PartSpec[];
  group?: string;
  layer?: number;
  /** Upright parts follow the posed body without rotating with its facing. */
  upright?: boolean;
  /** Reserve a separate shoulder position when several seals are worn. */
  crownSlot?: boolean;
  /** Substitute this material once the bearer actually reaches the stack count. */
  stackStage?: { at: number; cue: StatusBodyCue };
  /** Optional attachment whose fill follows the known remaining duration. */
  durationPart?: PartSpec;
  coating?: { color: string; alpha: number };
}

export interface StatusDef {
  /** Ground contact timing is independent of the duration of a direct hit. */
  footing?: import('./footing').FootingPolicy;
  visualResponse?: import('./statusVisualStrength').StatusVisualResponse;
  /** Player-facing context for marks whose behavior is owned by a skill, encounter or other system. */
  description?: string;
  buffLook?: import('../data/buffLooks').BuffLook;
  /** 24-unit vector linework for the player's active debuff icon. */
  hudGlyph?: string;
  /** Optional independent screen layer profile. False opts out; damaging/doom statuses
   * inherit a generic layer when absent. UI-only: never changes damage. */
  screenCue?: { motif?: string; color?: string; intensity?: number; trackDuration?: boolean } | false;
  /** Cull-bank body/rupture profile. Inherits 'doom' for cullsAtLethal;
   * false opts out. Resolved from mechanics, never a status-name branch. */
  armedCue?: string | false;
  /** Persistent presentation on any bearer. Parts follow facing by default;
   * upright marks follow the body's position and lean changes only its pose. */
  bodyCue?: StatusBodyCue;
  label: string;
  color: string;
  /** Default duration in seconds (scaled by the caster's effectDuration). */
  duration: number;
  /** If true, new applications add stacks (up to maxStacks + the applier's
   *  ailmentStacks stat — the cap is INVESTABLE). */
  stacking?: boolean;
  maxStacks?: number;
  /** Each accepted stack expires separately; a full bank rejects refreshes. */
  independentStacks?: true;
  /** Only matching skills gain this typed hit bonus. DoTs never use it. */
  hitVulnerability?: { skills: string[]; type: DamageType; perStack: number };
  /** Non-stacking RE-APPLICATION policy — what makes each ailment feel
   *  distinct. 'refresh' (default): refresh the timer, keep the stronger
   *  dps. 'strongest': a new application only takes hold if it is STRONGER —
   *  it then seizes the ailment wholesale (dps AND timer); weaker ones
   *  fizzle against what already burns (ignite). Stacking statuses and
   *  armed (rupture-bearing) instances ignore this. */
  stackPolicy?: 'refresh' | 'strongest';
  /** DoT: damage type ticked each second (amount set on application). */
  dotType?: DamageType;
  /** Modifiers applied to the VICTIM while active. */
  mods?: Modifier[];
  /** Scale `mods` by the CURRENT stack count (Vulnerable: 8% per stack).
   *  Opt-in — chill keeps its flat slow while its stacks build the freeze. */
  modsPerStack?: true;
  /** THE BINARY EXEMPTION (the ailment audit, 2026-07-21): this status is
   *  a pure state the POWER lane cannot deepen — you cannot taunt HARDER,
   *  silence LOUDER, or invert a walk twice. statusMagnitude leaves it
   *  untouched and the 'status:power' mechanism skips it, so potency-
   *  family gems refuse hosts whose only applications are exempt. Marked
   *  per-status, never per-family: an ailment that GROWS a scalable knob
   *  (a chance, a buildup, folded mods) drops the mark and rejoins the
   *  lane. */
  powerInert?: true;
  /** If the victim dies while afflicted, the status spreads to its nearby
   *  allies (Contagion) — chains across multiple deaths. */
  propagateOnDeath?: boolean;
  /** Chance that any attack/spell the victim begins fizzles, stunning it
   *  briefly — a curse that acts as an interrupt (Befuddlement). */
  interruptChance?: number;
  /** THE TURNED HAND (the confusion family — engine seam at World.moveActor):
   *  while worn, the bearer's VOLITIONAL movement intent flips — up walks
   *  down, left walks right. One artery, every mover, symmetric by
   *  construction: the player's keys and stick, a monster's steering (its
   *  brain commands 'approach', the feet answer 'away'), a minion's orders.
   *  Forced motion is untouched by the same construction — knockback
   *  (pushActor), grab reeling and track shoves ride other arteries, so the
   *  world still moves you TRUE; only your own steps turn contrary. Composes
   *  with Settings.invertMove as an honest XOR: a by-choice inverted player
   *  who is hexed plays standard for the duration (two turns make a true). */
  invertMove?: true;
  /** Blocks voluntary walking. A positive press count lets a seat alternate
   *  its horizontal movement controls to expire this application early. */
  immobilize?: { alternatingPresses?: number };
  /** THE ADDLED HAND (the confusion family — engine seam at World.useSkill,
   *  beside interruptChance, its misfiring sibling): chance that a
   *  volitional cast fires a DIFFERENT ready skill from the caster's own kit
   *  instead of the pressed one — cooldowns burn at the worst moments.
   *  Player bar presses and AI-chosen casts read the same law (bar slots /
   *  aiActionInsts are one pool); internal mints (metas, converts), triggered
   *  fires, and the reflex lane (flasks are never touched, as pressed OR as
   *  substitute) are exempt. Befuddlement FIZZLES the hand; this REDIRECTS
   *  it. */
  scrambleChance?: number;
  /** Hard crowd control: the victim cannot move or act while afflicted
   *  (checked by Actor.isStunned — stun, frozen). */
  hardCC?: true;
  /** PANIC: while afflicted, AI-driven bodies ROUT (the morale machinery's
   *  flight, forced through updateMorale regardless of the body's own
   *  courage spec) — fear as a real CC class that REPOSITIONS the fight
   *  instead of freezing it. Players are input-driven and never routed;
   *  they wear only the status's ordinary mods. Checked by
   *  Actor.isPanicked — any status may declare it. */
  panic?: true;
  /** THE SCENT LAW: while worn, the bearer reads as PREY to anything that
   *  hunts at all — World.isPrey answers true for any brain with a live
   *  prey list (kin guards still hold: same kind and same squad never eat
   *  their own), so packs converge, lurkers commit, and seekPrey noses the
   *  bearer from beyond sight. The Scentcraft mark's teeth; any future
   *  status (a botched disguise, a blood-soaked curse) may declare it. */
  smellsOfPrey?: true;
  /** SELECTIVE CC: while afflicted, the victim cannot USE skills carrying
   *  ANY of these tags (Actor.canUse is the one gate — player, monster,
   *  and minion alike). Silence forbids 'spell', Disarm forbids 'attack',
   *  Rooted forbids 'movement' — and any future lock is one entry. */
  forbidsTags?: SkillTag[];
  /** BUILDUP: reaching maxStacks consumes every stack into this status
   *  instead (chill → frozen). Requires stacking + maxStacks. */
  buildup?: { into: string };
  /** Shatters early if the absorption shield that granted it breaks
   *  (Aegis Ward's Warded armor). */
  boundToAbsorb?: true;
  /** FLIGHT AS A STATE: while worn, the body FLIES — Actor.flying (noclip
   *  displacement, ground/fall insurance, the renderer's lift-and-bob)
   *  re-derives from worn flight statuses each tick, so takeoffs and
   *  landings are ordinary status traffic through the one skill pipeline
   *  (the murmuration's wing_up / stooping dive). Distinct from the softer
   *  `levitation` STAT (cloudform): a levitator floats over voids but walls
   *  still confine; a flier crosses everything. */
  flight?: true;
  /** THE FRAME LOCK (the fourth wall — engine/fourthwall.ts): while worn,
   *  the bearer's governing VIEW FRAME freezes where this status found it —
   *  stamped once onto Actor.frameLockRect at the rising edge (re-derived
   *  each tick beside the other status states, cleared when the last
   *  frameLock status leaves), so the camera pins to the stamped rect's
   *  center (below the cinematic eye — a running scene still owns the
   *  camera outright) and every fourth-wall consumer tests the frozen
   *  walls. Any status may declare it — the caroming ride does; a future
   *  boss arena seal or duel pact is one data row away. */
  frameLock?: true;
  /** CONCEALMENT AS A STATE: while worn, the body is not DRAWN at all —
   *  the renderer's one skip (a swallowed catch, a future burrower or
   *  submerged lurker). Pure presentation: targeting, collision and
   *  statuses keep their own truths (a swallowed body is ALSO
   *  untargetable, but that is the grab sweep's doing, not this flag's).
   *  Ships to co-op clients on the ordinary status wire. */
  conceals?: true;
  /** GHOSTING AS A STATE: while worn, the bearer DRAWS at this alpha (the
   *  minimum across worn statuses wins) — the soft sibling of `conceals`
   *  for bodies that should read present-but-inside (a burrowed parasite
   *  cresting its victim's rim, a half-submerged lurker). Pure
   *  presentation like conceals: targeting, collision and statuses keep
   *  their own truths, and it ships to co-op clients on the ordinary
   *  status wire. */
  ghostAlpha?: number;
  /** THE STATUS VOICE (engine/statusVoice.ts — the show-don't-tell ladder):
   *  the effect voice this status speaks the instant it LANDS on a body
   *  (drawn ON the body by render/vis/statusVoiceLayer.ts); absent = derived
   *  from the def's nature (by element, hard CC, the mind, time, blessing);
   *  false = none (a state that draws itself). */
  voice?: string | false;
  /** IMPALE personality: the status's banked `rupture` DISCHARGES into
   *  the bearer's NEXT qualifying top-level hit as its own separate
   *  mitigated blow (then the status is spent) — instead of waiting for
   *  expiry or death. The pop is not a hit and can never bank, so the
   *  economy is structurally loop-free (the inverse Echoing Might). */
  dischargeOnHit?: true;
  /** Optional local painters for driving or extracting a lodged bank. */
  dischargeFx?: { hit?: string; recall?: string };
  /** Typed impales release only when struck by their own damage type. */
  dischargeMatchingType?: true;
  /** Optional terminal triggers for a stored payload. A lodged bank defaults to neither. */
  ruptureOnEnd?: readonly ('death' | 'expiry')[];
  /** Registered release painter. Unspecified effects inherit the payload's damage material. */
  ruptureFx?: string;
  /** The NEWEST applier takes over the status's casterId on re-apply
   *  (taunt: the louder challenge wins the bearer's attention). Default:
   *  the FIRST applier keeps it — DoT credit never migrates mid-burn. */
  refreshCaster?: true;
  /** Canonical fraction-of-the-hit dealt per second when this status is
   *  applied by a STAT-GRANTED chance (the apply_<id> stat family) rather
   *  than a skill's own status effect. Element-agnostic by design: a
   *  physical Cleave ignites off its physical hit. */
  hitMagnitude?: number;
  /** Caster-independent BASELINE dps at level 1 (+perLevel each level): the
   *  FLOOR under hit-derived dps, and the strength caster-less sources
   *  (ground effects, zone modifiers) apply via baselineStatusDps. */
  baseline?: { dps: number; perLevel: number };
  /** The ailment's ELEMENT — the ailmentResist query context (Purity of
   *  Fire shrugs ignites) and the theming hook. Omit for untyped statuses. */
  element?: DamageType;
  /** A POSITIVE status (blessings, wards): cleanses skip it, and it never
   *  counts as an affliction. */
  beneficial?: true;
  /** DOOM: if this status's ARMED payload (its accumulated rupture) ever
   *  meets or exceeds the victim's remaining life, it detonates EARLY —
   *  the counter that culls instead of waiting out its fuse. */
  cullsAtLethal?: true;
  /** Damage type for a granted tick on an armed payload. A bare mark may
   * carry no ticking damage at all. */
  armedTickType?: DamageType;
  /** WEAK SPOT (Expose Weakness): applying this status paints a WINDOW on
   *  the victim's health bar just below their current life — `gap` below,
   *  `size` wide (fractions of max). While their life sits INSIDE the
   *  window they take `bonus` MORE damage; driving them BELOW it DESTROYS
   *  the spot (the status ends in a flash). Timing damage into the band
   *  is the whole game. */
  weakSpot?: { size: number; gap: number; bonus: number; cue?: import('../data/anatomyCues').AnatomyCueSpec | false };
  /** BRAND ZAPS (Fulgurweb): while the status rides its victim, every
   *  `interval` seconds a bolt lashes the victim's ALLIES within `radius`
   *  for the status's caster-less baseline × `factor` — the mark that
   *  makes standing NEXT to the marked the mistake. */
  zapNearby?: { interval: number; radius: number; factor: number };
  /** DPS CURVE over the status's life: 'ramp' opens weak and finishes hard
   *  (Curse-of-Agony), 'taper' opens hard and bleeds out. Both average the
   *  flat total (factor 0→2 / 2→0), so investment reads the same. */
  dpsCurve?: 'ramp' | 'taper';
  /** MADNESS (lashOut): the afflicted STRIKES whatever is nearest — friend
   *  or foe — every `interval` seconds within `radius`, for the status's
   *  baseline × `factor`. The cursed-ground betrayal. */
  lashOut?: { interval: number; radius: number; factor: number };
  /** POP-ON-REAPPLY (Hemorrhage): re-applying this status DETONATES
   *  `fraction` of the REMAINING banked DoT (dps × stacks × time left) as an
   *  immediate burst through the ordinary DoT pipeline, then the NEW
   *  application takes over wholesale (dps and timer both replaced — refresh,
   *  not max). The applier's generated popPower_<id> stat scales the
   *  fraction, so the pop is as investable as everything else. Best on long,
   *  non-stacking DoTs — the whole loop is "load the wound, then strike it". */
  pop?: { fraction: number; /** Actual payout material; false disables the flourish. */ procCue?: import('../data/procCues').ProcCueSpec | false };
  /** CHRONOMANCY (engine/timeflow.ts): the victim's OWN clock runs at this
   *  rate while afflicted — 0 is stasis (timers, DoTs, casting, cooldowns,
   *  regen, movement and thought all suspend; the body stays a targetable
   *  statue), fractions are personal slow-motion. A chrono status's OWN
   *  `remaining` burns on UNBENT seconds (it must be able to expire out of
   *  the freeze it causes) — every other status on the body waits. Reachable
   *  from anything that applies statuses: skill effects, procs, fog banks,
   *  ground, monster kits. */
  timeScale?: number;
  /** THE PRESS (the zombie lean, half one): while worn, an AI bearer NEVER
   *  retreats — the retreat gate (ai.ts retreatMove) refuses outright, with
   *  no winded theater (a body that never backs up never tires of backing
   *  up; the kite budget is moot by construction). Approach, standoff and
   *  forced motion are untouched: it simply keeps coming. Self-reverting
   *  like every status read — the flag ends with the wear. Players are
   *  input-driven and never gated. */
  neverRetreats?: true;
  /** THE FICKLE MIND (the adrenal temper): while worn, the bearer's LOCK
   *  LAPSES on this rolled window — the attention-span daze machinery
   *  (PerceptionSpec.attentionSpan → aiAttendUntil) carries the forget-
   *  and-wander whole: target dropped, aggro cleared, a short daze that a
   *  landed hit snaps it out of. Folded with an authored span by SHORTEST
   *  WINDOW WINS; a span arriving mid-lock arms the clock instead of
   *  lapsing it on the spot. */
  fickleSpan?: [number, number];
  /** WORN BODY FX (the visible-infection law: a changed body must LOOK
   *  changed): a status declaring this draws ON its bearer — a soft
   *  under-glow beneath the body (`glow`, radius × glowScale of the body,
   *  at glowAlpha) and/or a mote skin at the rim (`motes`: 'fume' = rising
   *  wisps, 'bubbles' = orbiting pops, in moteColor ?? glow). Pure
   *  presentation, deterministic from the sim clock (no render-side rng);
   *  ships to co-op clients on the ordinary status wire (the client
   *  resolves the def from its own registry — the tells-wire idiom). */
  bodyFx?: {
    glow?: string;
    /** Body-radius multiple of the glow (default 1.9). */
    glowScale?: number;
    /** Peak glow alpha (default 0.22). */
    glowAlpha?: number;
    motes?: 'fume' | 'bubbles';
    moteColor?: string;
    /** THE RIM (the offered contract's tell, 2026-09-13): a thin ring
     *  stroked at the body's edge in this color — the elite ring's grammar
     *  as a WORN STATE, an outline that reads at a glance where the soft
     *  under-glow alone would not. `rimWidth` px (default 1.5), `rimAlpha`
     *  peak (default 0.6); breathes with the glow, scaled by the bank. */
    rim?: string;
    rimWidth?: number;
    rimAlpha?: number;
    /** THE BANK READ (StatusDef.bank — the scald kit): scale the glow's
     *  alpha and the mote skin by the worn instance's bank fraction
     *  (ActiveStatus.bankFrac), so a banked wound READS on the body — a
     *  faint blister at one application, a steaming one near the cap. The
     *  afflicted can manage what they can see (show-don't-tell). */
    byBank?: true;
  };
  /** THE BANK (THE RUPTURE LAW — the scald kit, 2026-08-21): this status is
   *  a RESOURCE. An AUTHORED application (one carrying a casterId — a skill
   *  hit, a proc rider, a kit verb) ADDS its magnitude (dps) to the standing
   *  instance instead of refreshing or seizing it, so the wound BANKS with
   *  every blow; `capMul` caps the bank at capMul × the strongest single
   *  application that fed it (ActiveStatus.bankPeak), `duration` is the
   *  banked wound's standing clock (× the applier's effectDuration) so a
   *  kit's scald stands long enough to be MANAGED — decayed, cleansed,
   *  RUPTURED (the 'rupture' SkillEffect spends a fraction of the bank as a
   *  burst of the status's element). CASTER-LESS applications — ground
   *  rows, creep grants, fog, weather, the scald runoff — keep the row's
   *  own policy and duration untouched (absent == identical for every
   *  standing terrain sting; probe-pinned). THE WET FOLD: `wetMul` scales
   *  an authored application onto a WET body (Actor.isWet — the
   *  WET_STAND_STATUSES stand states or the rain-wet sky stamp); dry
   *  baseline exact. Generic by construction: any status may declare a
   *  bank and any rupturer may spend it. */
  bank?: {
    /** Cap on the bank, as a multiple of the strongest single application. */
    capMul: number;
    /** Standing duration (seconds) of an AUTHORED application (scaled by
     *  the applier's effectDuration like any other). Default: def.duration. */
    duration?: number;
    /** THE WET FOLD multiplier on applications onto wet bodies (default 1). */
    wetMul?: number;
  };
}

/** THE WET READ's stand half (StatusDef.bank.wetMul — the scald fold): a
 *  body wearing any of these reads as WET. `soaked` is the splash's own
 *  marker (Kettle Burst wets what it hits); the rest are the water rows'
 *  stand states. The sky half is Actor.rainWet (World.updateWetSky). */
export const WET_STAND_STATUSES: readonly string[] = ['wading', 'swimming', 'soaked'];

/** The worn bank as a 0..1 read — dps over the cap the instance's own peak
 *  sets. Pure; the renderer, the wire and the probes read this one number
 *  (the tells-wire idiom: derived scalar, never source state). */
export function bankFracOf(s: { dps: number; bankPeak?: number }, def: StatusDef | undefined): number {
  const cap = def?.bank?.capMul ?? 0;
  if (!cap || !s.bankPeak || s.bankPeak <= 0) return 0;
  return Math.max(0, Math.min(1, s.dps / (s.bankPeak * cap)));
}

/** GLOBAL AILMENT BASELINE TUNING — the "physical damage is physical damage"
 *  rebalance, as one config table instead of a 60-entry data sweep.
 *
 *  Skills author their own status chances (identity data). At the ROLL site
 *  (world.resolveHit → tuneAilmentChance) an authored chance BELOW the
 *  status's identityThreshold is treated as INCIDENTAL — a generic attack
 *  that happened to carry a splash of bleed/burn — and is scaled by
 *  incidentalScale. At/above the threshold the skill's ailment IS its
 *  identity (Rend, Ignite) and the authored value stands untouched.
 *
 *  bleed 0×: plain hits never bleed — bleeding now comes from investment
 *  (the generated apply_bleed family: passives, gems, vocation nodes — the
 *  Exsanguinator restores-and-raises the old innate feel) or identity skills.
 *  burn 0.35×: embers still catch, but real ignition is an investment.
 *  Absent status id = untouched. Retune freely; monsters obey the same rule. */
export const AILMENT_TUNING: Record<string, { identityThreshold: number; incidentalScale: number }> = {
  bleed: { identityThreshold: 0.7, incidentalScale: 0 },
  burn: { identityThreshold: 0.6, incidentalScale: 0.35 },
};

/** The effective chance for a skill-authored status effect (see AILMENT_TUNING). */
export function tuneAilmentChance(id: string, authored: number): number {
  const t = AILMENT_TUNING[id];
  if (!t || authored >= t.identityThreshold) return authored;
  return authored * t.incidentalScale;
}

/** THE TAUNT FABRIC's teeth. The 'taunted' status itself (duration, the
 *  refreshCaster hand-off) lives in STATUS_DEFS like any ailment, and
 *  afflictionExpiry resists it like any affliction — this carries only
 *  the levers no def field expresses. */
export const TAUNT_CFG = {
  /** 'more'-style damage penalty a taunted attacker suffers against anyone
   *  who is NOT its taunter — how the status bites bearers whose targeting
   *  cannot be forced (the player's own hand) and brains that refuse to
   *  turn (ignoreTaunt bosses). Folded beside the damageVs family. */
  offTargetLess: 0.3,
} as const;

/** THE SCORCH EROSION — THE SCORCH BAR's whole effect (scald-basin charter
 *  §10, her fourth/fifth-walk rulings): the bar is a PROGRESSIVE debuff,
 *  never a cook. Each `sunscorched` stack — and on a bar CARRIER one stack
 *  == one bar unit (THE EIGHTHS: a stack per eighth of the bar, eight at
 *  full) — strips this much fire resistance; the higher the bar, the more
 *  severe the scorch, the more fire resistance is gone (−5%/unit → −40%
 *  at the full eight). FACTION-BLIND: the band wears on WHOEVER carries the
 *  bar, so a basking kin's warm window is also its fire-vulnerable window by
 *  construction (the charter's basker; the M1 consumer reads World.scorchOf).
 *  DIAL — her word at the fifth walk: "−5% each, up to −40% at eight being
 *  fine" (a first-pass number she has nodded at; she blesses via
 *  playthroughs). The sunscorched def authors its mod FROM this, and
 *  scorchErosionAt reads it back off the def itself (drawn == tested: the
 *  HUD readout and the sheet agree by construction). */
export const SCORCH_EROSION = {
  /** Fire resistance stripped per sunscorched stack (== per scorch-bar unit). */
  fireResPerUnit: 0.05,
} as const;

/** The fire-res erosion a scorch bar of `units` wears — the quantized band's
 *  per-stack fireRes mod × the worn stacks (floor(units), clamped by the
 *  def's maxStacks), read off the sunscorched def itself so a re-dial of
 *  the mod, the cap, or the band can never desync a readout from the sheet.
 *  Returns a POSITIVE fraction (0.2 = 20% stripped); 0 below the first unit. */
export function scorchErosionAt(units: number): number {
  const def = STATUS_DEFS.sunscorched;
  const stacks = Math.min(def.maxStacks ?? 99, Math.floor(units + 1e-6));
  if (stacks <= 0) return 0;
  const per = def.mods?.filter(m => m.stat === 'fireRes' && m.kind === 'flat').reduce((s, m) => s - m.value, 0) ?? 0;
  return per * (def.modsPerStack ? stacks : 1);
}

const contactFade = { source:'footing', input:[0,1], opacity:[0,1], screen:[0,1] } as const;

export const STATUS_DEFS: Record<string, StatusDef> = {
  death_warrant: {
    screenCue: { motif: 'death_warrant', intensity: 0.9 },
    label: 'Death Warrant', description: 'The next Rending Cut from a skeletal duelist consumes this mark to deal more damage.', color: '#d06880', duration: 8, bodyFx: { glow: '#9d3f5a', glowAlpha: .1 } },
  rattled_bones: {
    screenCue: { motif: 'rattled_bones', intensity: 0.94 },
    label: 'Lodged Splinters', color: '#d8d0b0', duration: 5,
    stacking: true, maxStacks: 30, independentStacks: true, element: 'physical',
    hitVulnerability: { skills: ['skeletal_rattling_arrow', 'skeletal_bombardment', 'skeletal_arrowfall'], type: 'physical', perStack: 0.04 },
    bodyFx: { glow: '#d8d0b0', glowAlpha: 0.12, glowScale: 1.2 },
  },
  soul_burn: { bodyCue: AILMENT_BODY.burn, label: 'Soulfire', color: '#ed985a', duration: 4, dotType: 'fire', element: 'fire' },
  soul_frost: { screenCue: { motif: 'soul_frost', intensity: .85 }, label: 'Soulfrost', color: '#8bd6ed', duration: 4, dotType: 'cold', element: 'cold' },
  soul_shock: { screenCue: { motif: 'soul_shock', intensity: .85 }, bodyCue: AILMENT_BODY.shock, label: 'Soulstorm', color: '#c5b6fa', duration: 4, dotType: 'lightning', element: 'lightning' },
  soul_venom: { screenCue: { motif: 'soul_venom', intensity: .85 }, ruptureFx: mechanicBurst('releaseVenom'), bodyCue: AILMENT_BODY.poison, label: 'Soulvenom', color: '#a8ce72', duration: 4, dotType: 'chaos', element: 'chaos' },
  burn: {
    bodyCue: AILMENT_BODY.burn,
    visualResponse: { source: 'applicationDamageShare', input: [0, 1], count: [.67, 2], size: [.8, 1.2], opacity: [.78, 1] },
    label: 'Burning', color: '#ff7a2a', duration: 4,
    element: 'fire',
    dotType: 'fire',
    // STRONGEST-WINS: a weaker ignite fizzles against a hotter one — you
    // want your biggest hit to be the one that burns.
    stackPolicy: 'strongest',
    hitMagnitude: 0.35, baseline: { dps: 3, perLevel: 1.2 },
  },
  ignite_attractor: {
    screenCue: { motif: 'ignite_attractor', intensity: 0.86 },
    description: 'Draws nearby burns onto the marked target.',
    label: 'Pyreheart', color: '#ffc16e', duration: 4, element: 'fire', powerInert: true,
    bodyCue: { group: 'ignite-focus', parts: [{ kind: 'runes', color: '#ffd28b', scale: 1.15, params: { n: 5 } }] },
  },
  flamewreathed: {
    bodyCue: AILMENT_BODY.burn,
    // STANDING IN A LIVE FIRE FRONT (the wildfire creep's grant): a short,
    // refreshed terrain burn on the caster-less baseline lane — pressure
    // that asks you to LEAVE, not a one-shot. Its own row so the front's
    // heat tunes independently of the ignite ailment.
    label: 'Flame-Wreathed', color: '#ffb547', duration: 1.2,
    element: 'fire',
    dotType: 'fire',
    stackPolicy: 'strongest',
    baseline: { dps: 4, perLevel: 1.4 },
  },
  starfire: {
    ruptureFx: mechanicBurst('releaseStarfire'),
    // STANDING IN A PASSING COMET (the cometfall front's grant): a hot,
    // brief star-sear on the caster-less baseline lane — the streak itself
    // is the danger and dodging it is the game (the night sky's Frogger).
    // Fire resistance applies. The family renderer pairs the passing
    // comet with the existing ember layer without a separate screen row.
    label: 'Star-Seared', color: '#ffd9a0', duration: 1.1,
    element: 'fire',
    dotType: 'fire',
    stackPolicy: 'strongest',
    baseline: { dps: 6, perLevel: 1.8 },
  },
  stonelashed: { screenCue: { motif: 'stonelashed', intensity: .85 },
    ruptureFx: mechanicBurst('releaseStone'),
    // CAUGHT IN A LANDSLIDE (the landslide front's grant): battered by
    // tumbling stone on the caster-less baseline lane, footing wrecked —
    // pressure that asks you to reach the corridor, not a one-shot. Physical
    // so armor answers it. Keep chips low and local to the edges.
    label: 'Stonelashed', color: '#b8ab90', duration: 1.2,
    dotType: 'physical',
    stackPolicy: 'strongest',
    baseline: { dps: 5, perLevel: 1.6 },
    mods: [mod('moveSpeed', 'more', -0.15)],
  },
  moonlit: {
    // A MOONWELL's blessing (doodad status_wash): the starlight carries
    // your steps — a small, honest speed grace for keeping to the night
    // country's lit basins. The updraft_vent/windswept grammar, vesper-toned.
    label: 'Moonlit', color: '#cfe0ff', duration: 2.5,
    beneficial: true,
    mods: [mod('moveSpeed', 'more', 0.08)],
  },
  // COMPANION_RECOVERY uses the ordinary status clock, modifiers and co-op
  // presentation. The caller supplies the shared pack-duration budget.
  companion_recovery: {
    label: 'Bond Shelter', color: '#b8f4d8', duration: 1,
    beneficial: true, powerInert: true,
    mods: [mod('damageImmunity', 'flat', 1), mod('debuffImmunity', 'flat', 1)],
    bodyFx: { glow: '#b8f4d8', glowScale: 1.8, glowAlpha: 0.3,
      rim: '#e0fff0', rimWidth: 2, rimAlpha: 0.8 },
  },
  poison: {
    ruptureFx: mechanicBurst('releaseVenom'),
    bodyCue: AILMENT_BODY.poison,
    label: 'Poisoned', color: '#7ec850', duration: 6,
    element: 'chaos',
    dotType: 'chaos', stacking: true, maxStacks: 8,
    hitMagnitude: 0.3, baseline: { dps: 2, perLevel: 0.8 },
  },
  bleed: {
    ruptureFx: mechanicBurst('releaseBlood'),
    bodyCue: AILMENT_BODY.bleed,
    label: 'Bleeding', color: '#b03030', duration: 5,
    element: 'physical',
    dotType: 'physical', stacking: true, maxStacks: 5,
    hitMagnitude: 0.3, baseline: { dps: 2.5, perLevel: 1 },
  },
  // IMPALED — the lodged spear (the PoE homage, single-pop form): a hit
  // with impalePower DRIVES IN a fraction of its physical damage as the
  // bank (ActiveStatus.rupture); the NEXT top-level hit discharges the
  // whole bank as a separate mitigated blow (dischargeOnHit). Unspent
  // lodged banks disappear when the bearer dies or the status expires.
  impaled_physical: { label: 'Physical Impale', color: '#c8ccd8', duration: 8, element: 'physical', dischargeOnHit: true, dischargeMatchingType: true, bodyCue: IMPALE_BODY_CUE, screenCue: IMPALE_SCREEN_CUE },
  impaled_fire: { label: 'Fire Impale', color: '#ef8858', duration: 8, element: 'fire', dischargeOnHit: true, dischargeMatchingType: true, bodyCue: IMPALE_BODY_CUE, screenCue: IMPALE_SCREEN_CUE },
  impaled_cold: { label: 'Cold Impale', color: '#83cde8', duration: 8, element: 'cold', dischargeOnHit: true, dischargeMatchingType: true, bodyCue: IMPALE_BODY_CUE, screenCue: IMPALE_SCREEN_CUE },
  impaled_lightning: { label: 'Lightning Impale', color: '#e1cd69', duration: 8, element: 'lightning', dischargeOnHit: true, dischargeMatchingType: true, bodyCue: IMPALE_BODY_CUE, screenCue: IMPALE_SCREEN_CUE },
  impaled_chaos: { label: 'Chaos Impale', color: '#b285d7', duration: 8, element: 'chaos', dischargeOnHit: true, dischargeMatchingType: true, bodyCue: IMPALE_BODY_CUE, screenCue: IMPALE_SCREEN_CUE },
  impaled: {
    label: 'Impaled', color: '#c8ccd8', duration: 8,
    bodyCue: IMPALE_BODY_CUE, screenCue: IMPALE_SCREEN_CUE,
    element: 'physical',
    dischargeOnHit: true,
  },
  // HEMORRHAGE — bleed's antithesis: ONE deep wound instead of many shallow
  // cuts. A long, slow, non-stacking physical drip whose REAPPLICATION pops
  // a fraction of whatever damage was still owed (see StatusDef.pop), then
  // reloads the wound with the new application. Reached like any ailment:
  // apply_hemorrhage / minionApply_hemorrhage stats, skill effects, or the
  // ruptured_veins proc — the Exsanguinator vocation is built on it.
  hemorrhage: { screenCue: { motif: 'hemorrhage', intensity: .85 },
    ruptureFx: mechanicBurst('releaseBlood'),
    bodyCue: AILMENT_BODY.bleed,
    label: 'Hemorrhage', color: '#e04858', duration: 14,
    element: 'physical',
    dotType: 'physical',
    hitMagnitude: 0.45, baseline: { dps: 2, perLevel: 0.9 },
    pop: { fraction: 0.4 },
  },
  /** FOG-VEILED (the FOG FABRIC, engine/fog.ts): the murk swallows your
   *  outline — detectability drops while you stand in LIVE fog (a bank's
   *  drawn lobes are its hit surface; dissipated edges grant nothing).
   *  Refreshed while inside; the short duration is the linger stepping out. */
  fogveiled: {
    screenCue: { motif: 'fogveiled', intensity: .88 },
    label: 'Fog-Veiled', color: '#b8c4cc', duration: 1.2,
    mods: [mod('detectability', 'more', -0.35)],
  },
  /** MIST-FED (the fog fabric): dead things DRINK the fog — grave-mist and
   *  gloam-shroud banks grant this to their own kind (FogGrant faction
   *  filters), so the murk is territory, not decoration. The counterplay
   *  writes itself: bait them out of the bank, or ride the same fog veiled
   *  and cut the fight loose from the weather. Refresh/linger idiom. */
  mistfed: {
    screenCue: { motif: 'mistfed', intensity: 0.76 },
    label: 'Mist-Fed', color: '#9fc9a9', duration: 1.6,
    mods: [mod('damage', 'increased', 0.12), mod('lifeRegen', 'flat', 3)],
  },
  /** CANOPIED (the veil system, engine/veil.ts): the leaves swallow your
   *  outline — detectability drops while you stand under an unbroken crown.
   *  Refreshed per tick under cover; the short duration is the linger when
   *  stepping into the open. The default standStatus for veil kinds. */
  canopied: {
    screenCue: { motif: 'canopied', intensity: .88 },
    label: 'Canopied', color: '#4e7a3c', duration: 1.2,
    mods: [mod('detectability', 'more', -0.35)],
  },
  /** DESERT HEAT — TWO LANES, one status. AMBIENT (World.updateScorch, THE
   *  SCORCH BAR): shimmer fields — and, in swelter country, bare daylight —
   *  feed the scorch survival meter, and this status is worn as the bar's
   *  quantized BAND (stacks = the bar's whole units; the band sync manages
   *  stacks directly — duration is only a safety TTL); shade/night/water
   *  bleed the bar at the old cadences. COMBAT (skills, the Sun & Sand
   *  gems): applied stacks on bar-less bodies ride this def exactly as
   *  ever — stacking to the cap, where the buildup ladder consumes them
   *  into HEATSTROKE (on a bar CARRIER a combat stack absorbs into the
   *  meter instead — heat is heat). Each stack erodes fire resistance —
   *  the desert softens you up for its burns — and on a carrier that
   *  erosion IS the bar's whole effect (SCORCH_EROSION: the progressive
   *  spine — the higher the bar, the more fire res is gone; never a cook). */
  sunscorched: {
    screenCue: { motif: 'sunscorched', intensity: .86 },
    label: 'Sunscorched', color: '#ffb64a', duration: 8,
    element: 'fire',
    stacking: true, maxStacks: 8, buildup: { into: 'heatstroke' },
    mods: [mod('fireRes', 'flat', -SCORCH_EROSION.fireResPerUnit)],
    modsPerStack: true,
  },
  /** What sunscorched builds into at cap (the chill→frozen ladder in fire):
   *  a hard SLOW, never a stun — you keep fighting, you stop striding, and
   *  the desert makes you pay for every league you refused to respect. On
   *  the COMBAT lane the buildup consume still resets the fire-res erosion
   *  (the ladder breathes instead of compounding); on a scorch-bar CARRIER
   *  this is the FULL-STATE band instead — worn while the meter sits at
   *  max (the legacy desert-cap feel: a SLOW, never a cook — the bar drains
   *  no life at any height, her fourth-walk ruling; kept at full by her
   *  fifth-walk word, retired with ONE line: drop the heatstroke row from
   *  SURVIVAL_RESOURCES.scorch.bands), lifting the moment relief pulls the
   *  bar off the ceiling. */
  heatstroke: {
    screenCue: { motif: 'heatstroke', intensity: 0.88 },
    label: 'Heatstroke', color: '#ff7a3a', duration: 5,
    element: 'fire',
    mods: [
      mod('moveSpeed', 'more', -0.18),
      mod('attackSpeed', 'more', -0.12),
      mod('castSpeed', 'more', -0.12),
    ],
  },
  /** THE FLESH COUNTRY's vasovagal ladder (blood grounds, blood-mist fog,
   *  apply_faintness investment): open blood turns the head LIGHT, stack by
   *  stack, and at the cap the buildup consumes into a SWOON. Deliberately
   *  never a stun — the world greys out (VIS_CFG.swoon pall) and the aim
   *  drifts, but you keep your feet. Shed by getting clear of the red. */
  faintness: {
    label: 'Faintness', color: '#d8ccd8', duration: 6,
    stacking: true, maxStacks: 6, buildup: { into: 'swoon' },
    mods: [mod('accuracy', 'more', -0.02)],
    modsPerStack: true,
  },
  /** What faintness collapses into at cap (heatstroke's pale cousin): the
   *  legs go, the hands slur, the vision pales to a white-out — a hard drag,
   *  never a lockout. The swoon pall (renderer) keys on this. */
  swoon: {
    label: 'Swooning', color: '#e8e0ec', duration: 2.2,
    dotType: 'physical',
    mods: [
      mod('moveSpeed', 'more', -0.26),
      mod('attackSpeed', 'more', -0.18),
      mod('castSpeed', 'more', -0.18),
    ],
  },
  /** The GUTWORKS' sour ladder (bile grounds, gut-miasma fog, apply_queasy):
   *  the stomach argues, then it WINS — at cap the stacks convert into
   *  RETCHING. Casts slur while it climbs. */
  queasy: {
    label: 'Queasy', color: '#a8b86a', duration: 5,
    stacking: true, maxStacks: 5, buildup: { into: 'retching' },
    mods: [mod('castSpeed', 'more', -0.03)],
    modsPerStack: true,
  },
  /** Queasy's cap: doubled over and heaving — begun attacks and spells keep
   *  fizzling (the befuddlement interrupt machinery), everything slows. A
   *  channel-breaker, never a stun. */
  retching: {
    label: 'Retching', color: '#c2cc74', duration: 1.6,
    interruptChance: 0.6,
    mods: [mod('castSpeed', 'more', -0.22), mod('attackSpeed', 'more', -0.14)],
  },
  /** THE OCULAR's regard (World.updateGaze, ZoneTheme.gaze): standing in
   *  reach of OPEN eyes builds BEHELD. Walk right up and an eye flinches
   *  shut (builds nothing); put it out and it never watches again. At cap
   *  the stacks consume into SEEN. Pure pressure — the ladder is the cost. */
  beheld: {
    screenCue: { motif: 'beheld', intensity: .86 },
    label: 'Beheld', color: '#d8b04a', duration: 8,
    stacking: true, maxStacks: 8, buildup: { into: 'seen' },
  },
  /** Marked by the flesh: it knows exactly where you are, and it TELLS its
   *  own — the gaze lane answers a fresh conversion with a lure ping (the
   *  zone turns toward you). The mark itself is the classic hunted debuff. */
  seen: {
    label: 'Seen', color: '#f0c860', duration: 6,
    mods: [mod('damageTaken', 'more', 0.12)],
  },
  /** BLIND — the eye country's own verb, usable by and against anything
   *  with aim: accuracy crushed, perception halved. A blinded monster loses
   *  its reach of sight; a blinded hero shoots wide. */
  blind: {
    label: 'Blinded', color: '#3a3444', duration: 4,
    mods: [mod('accuracy', 'more', -0.45), mod('detectionRange', 'more', -0.5)],
  },
  // Chill BUILDS UP: each application stacks intensity, and at max stacks
  // the chill is consumed into a FREEZE — a long, hard stun.
  chill: {
    bodyCue: AILMENT_BODY.chill,
    label: 'Chilled', color: '#7ad4ff', duration: 3,
    element: 'cold',
    stacking: true, maxStacks: 5, buildup: { into: 'frozen' },
    mods: [
      mod('moveSpeed', 'more', -0.3),
      mod('attackSpeed', 'more', -0.2),
      mod('castSpeed', 'more', -0.2),
      // Cold binds the footwork insight reads with: the chilled duelist
      // slips less and refills slower (insightSap × the momentum blend) —
      // THE counter to mobile insight-textured bodies, worn as data.
      mod('insightSap', 'flat', 0.4),
    ],
  },
  frozen: {
    bodyCue: AILMENT_BODY.frozen,
    label: 'Frozen', color: '#d8f4ff', duration: 1.5, hardCC: true,
    element: 'cold',
    // A shatter target for Absolute Zero. A frozen nerve reads NOTHING —
    // insight's slip and refill both die with the momentum (sap 1).
    mods: [mod('damageTaken', 'more', 0.1), mod('insightSap', 'flat', 1)],
  },
  shock: {
    bodyCue: AILMENT_BODY.shock,
    visualResponse: { source: 'potency', input: [0, 2], opacity: [.25, 1], size: [.92, 1.25], screen: [.45, 1.35] },
    label: 'Shocked', color: '#ffe14a', duration: 4,
    element: 'lightning',
    mods: [mod('damageTaken', 'more', 0.2)],
  },
  stun: {
    label: 'Stunned', color: '#cccccc', duration: 0.8, hardCC: true,
    // A rung bell reads nothing: insight momentum dies for the duration.
    mods: [mod('insightSap', 'flat', 1)],
  },
  // THE UNHORSED BEAT (the mount fabric, engine/mounts.ts): the tumble a
  // rider takes when its steed dies under it — a short daze plus an open
  // wound of a window. Killing the MOUNT first is a tactic; this row is
  // its payoff. Engine-stamped (binary), but an ordinary status otherwise:
  // resists, HUD, and the co-op wire all standard.
  unhorsed: {
    screenCue: { motif: 'unhorsed', intensity: .86 },
    label: 'Unhorsed', color: '#e8c884', duration: 0.9, hardCC: true,
    mods: [mod('damageTaken', 'more', 0.15)],
    powerInert: true,
  },

  // --- THE RESERVE FABRIC's windows (engine/reserves.ts) --------------------
  // The vent and the burn-down stages, as ordinary status data: the fabric
  // owns the CLOCK, these rows own the CONSEQUENCE, and any future reserve
  // body picks whichever of them fits without new machinery. Deliberately
  // NOT hardCC — a spent body is OPEN, not helpless; it can still swing,
  // which is what makes closing on one a decision rather than a formality.

  /** THE VENT: an emptied bellows must haul air back in. The window the
   *  whole bait-the-big-move play is aiming at — and the `spentbane`
   *  slayer axis arms straight through it. */
  winded_gasp: {
    screenCue: { motif: 'winded_gasp', intensity: 0.87 },
    label: 'Winded', color: '#cfe8e4', duration: 2.6,
    mods: [
      mod('moveSpeed', 'increased', -0.5),
      mod('damageTaken', 'more', 0.3),
      mod('armor', 'more', -0.35),
    ],
    powerInert: true,
  },
  /** THE GUTTER: a wick burned past its last quarter. The reward for
   *  disengaging instead of trading — worn while the band holds, so it
   *  lifts if anything ever refuels the body. */
  guttered: {
    screenCue: { motif: 'guttered', intensity: 0.85 },
    label: 'Guttered', color: '#8a8070', duration: 1,
    mods: [
      mod('moveSpeed', 'increased', -0.28),
      mod('damageTaken', 'more', 0.2),
      mod('accuracy', 'increased', -0.25),
    ],
    powerInert: true,
  },
  /** RUNNING DRY: a leaker below its last third — the flight is costing
   *  more than it has left. */
  sap_starved: {
    screenCue: { motif: 'sap_starved', intensity: 0.8 },
    label: 'Running Dry', color: '#b8a068', duration: 1,
    mods: [mod('moveSpeed', 'increased', -0.2), mod('damageTaken', 'more', 0.12)],
    powerInert: true,
  },
  /** BLED OUT: the leaker's vent — it has spent what it needed to run, and
   *  now it cannot. THE CATCH: chasing one until the trail runs dry is the
   *  whole fight, and this is where the chase pays. */
  wilted: {
    screenCue: { motif: 'wilted', intensity: .86 },
    label: 'Bled Out', color: '#c8a878', duration: 3.2, hardCC: true,
    mods: [mod('damageTaken', 'more', 0.4)],
    powerInert: true,
  },
  /** THE SPOREBED's intruder toll (data/creeps.ts): the claimed floor
   *  fights anyone who is not of the Bloom. The natives' own strength
   *  comes from MonsterDef.rooted instead — one lever each, never both on
   *  the same body (the skin taxes YOU, the claim lifts THEM). */
  sporemired: {
    screenCue: { motif: 'sporemired', intensity: 0.78 },
    label: 'Spore-Mired', color: '#b6a8c8', duration: 1.2,
    mods: [mod('moveSpeed', 'increased', -0.16), mod('chaosRes', 'flat', -0.1)],
    powerInert: true,
  },
  // THE POSSESSION SEAM's husk mark (engine/possess.ts): worn by a vacated
  // hero body while its seat rides elsewhere — re-stamped by the sweep, so
  // it lapses on its own moments after the seat returns. Presentation plus
  // the lockdown reading (hardCC: break-bars and CC counters see a body
  // that truly cannot answer). The DEFENSE dial is the huskGuard stat and
  // the POSSESS_CFG husk ladder, never this row — the engine takes no side
  // on how naked a trance should be.
  entranced: {
    screenCue: { motif: 'entranced', intensity: .86 },
    label: 'Entranced', color: '#b8a8e8', duration: 2, hardCC: true,
    // Vacant eyes read nothing: insight momentum dies while the seat is away.
    mods: [mod('insightSap', 'flat', 1)],
  },
  // CHRONOMANCY (StatusDef.timeScale → engine/timeflow.ts): the victim's own
  // clock, bent. Ordinary statuses in every other way — hard-cast them, proc
  // them (apply_stasis / apply_temporal_drag exist like every apply_), grant
  // them from fog or ground, shrug them with ailmentResist.
  stasis: {
    screenCue: { motif: 'stasis', intensity: .86 },
    // The body hangs OUTSIDE time: timers, DoTs, casting, cooldowns, regen,
    // thought and motion all suspend — but the statue is still targetable
    // (add damageTaken mods here to make a protective or a vulnerable
    // stasis; the engine takes no side). hardCC so break-bars, CC counters
    // and stun-family interactions all treat it as the lockdown it is.
    label: 'Stasis', color: '#a8ecf0', duration: 1.2,
    powerInert: true,
    timeScale: 0, hardCC: true,
  },
  temporal_drag: {
    screenCue: { motif: 'temporal_drag', intensity: .88 },
    // Personal slow-motion — the whole BODY at half rate (cooldowns, casts,
    // DoTs and feet alike), distinct from chill's move-speed bite. Its own
    // duration burns on unbent seconds (see StatusDef.timeScale).
    label: 'Temporal Drag', color: '#7ea8c8', duration: 3,
    // timeScale COULD deepen with power one day — the timeflow wiring is
    // its own pass; binary until then.
    powerInert: true,
    timeScale: 0.5,
  },
  // THE PETRIFY LADDER (the Karst Country's gaze): stone creeps up the body —
  // every stack is WEIGHT (a per-stack whole-kit slow, chill's grammar at a
  // heavier grain), and at max stacks the flesh is consumed into PETRIFIED: a
  // brief stone stasis riding the chrono fabric (timeScale 0 — a targetable
  // statue, outside time; frozen's damageTaken so the shattering blow lands
  // wider). Ordinary statuses end to end: hard-cast them, proc them
  // (apply_petrifying / damageVs_petrified exist like every lane), point the
  // gaze fabric at them (ZoneTheme.gaze.status — the watcher stones build
  // the climb), shrug them with ailmentResist. The counterplay ladder: break
  // line of sight, press inside closeReach (the eye flinches shut), or burst
  // the watcher itself.
  petrifying: {
    label: 'Petrifying', color: '#9a948a', duration: 4,
    stacking: true, maxStacks: 6, buildup: { into: 'petrified' },
    modsPerStack: true,
    mods: [
      mod('moveSpeed', 'more', -0.055),
      mod('attackSpeed', 'more', -0.045),
      mod('castSpeed', 'more', -0.045),
    ],
  },
  petrified: {
    label: 'Petrified', color: '#b8b2a4', duration: 1.4,
    timeScale: 0, hardCC: true,
    mods: [mod('damageTaken', 'more', 0.1), mod('insightSap', 'flat', 1)],
  },
  // THE FEAR LADDER (the Gloamwood country's dread): every stack is NERVE
  // LOST — trembling hands (attack/cast speed) and backward-stepping feet —
  // and at max stacks the nerve BREAKS into HORRIFIED: a rout, not a
  // freeze. Fear is the CC class that REPOSITIONS fights: monsters scatter
  // (StatusDef.panic rides the morale machinery — refuges, jukes and squad
  // courage all still apply), which is mercy OR disaster depending on what
  // they scatter toward. Players never rout (input is courage); they wear
  // the mods alone. Ordinary statuses end to end: hard-cast, proc'd
  // (apply_harrowing / damageVs_horrified mint like every lane), shrugged
  // with ailmentResist, worn by anything from a support gem to a manor.
  harrowing: {
    label: 'Harrowing', color: '#b8a4d8', duration: 4,
    stacking: true, maxStacks: 5, buildup: { into: 'horrified' },
    modsPerStack: true,
    mods: [
      mod('attackSpeed', 'more', -0.04),
      mod('castSpeed', 'more', -0.04),
      mod('accuracy', 'more', -0.03),
    ],
  },
  horrified: {
    label: 'Horrified', color: '#d8c8f0', duration: 1.6,
    panic: true,
    mods: [mod('damageTaken', 'more', 0.08)],
  },
  // SELECTIVE CC — the forbidsTags family: each locks ONE verb and leaves
  // the rest of the kit alive (the counterplay IS switching verbs).
  // All three are ordinary statuses: hard-cast them, proc them
  // (apply_silence / apply_disarm / apply_rooted exist like every apply_),
  // shrug them with ailmentResist — nothing bespoke anywhere.
  silence: {
    screenCue: { motif: 'silence', intensity: .86 },
    label: 'Silenced', color: '#b8b8e8', duration: 3,
    forbidsTags: ['spell'],
    powerInert: true,
  },
  disarm: {
    screenCue: { motif: 'disarm', intensity: .86 },
    label: 'Disarmed', color: '#e8c8a0', duration: 3,
    forbidsTags: ['attack'],
    powerInert: true,
  },
  rooted: {
    screenCue: { motif: 'rooted', intensity: .86 },
    label: 'Rooted', color: '#8a9a4a', duration: 2,
    forbidsTags: ['movement'],
    immobilize: { alternatingPresses: 4 },
    powerInert: true,
  },
  // SUNDERED — the poise break (DEFENSE_CFG.poise.breakStatus): the bar
  // shatters and the body is briefly OPEN — reeling, slower, hit harder.
  // Deliberately not a hard stun: the break strips poise's own benefits
  // (DR + CC shrug) at the same moment, so a follow-up stun lands honestly
  // through this window instead of being bundled into it. Pure data — any
  // skill/curse can apply it directly (apply_sundered exists like the rest).
  sundered: {
    screenCue: { motif: 'sundered', intensity: 0.89 },
    label: 'Sundered', color: '#d8b06a', duration: 2.5,
    mods: [
      mod('damageTaken', 'more', 0.15),
      mod('moveSpeed', 'more', -0.15),
    ],
  },
  weaken: {
    screenCue: { motif: 'weaken', intensity: 0.88 },
    label: 'Weakened', color: '#b06bd4', duration: 5,
    mods: [mod('damage', 'more', -0.25)],
  },
  // VULNERABLE (#20): the apply-and-consume debuff — each stack opens the
  // victim a little wider; Execution consumes the lot for a scaling blow.
  vulnerable: {
    screenCue: { motif: 'vulnerable', intensity: 0.9 },
    label: 'Vulnerable', color: '#d878b0', duration: 6,
    stacking: true, maxStacks: 5, modsPerStack: true,
    mods: [mod('damageTaken', 'more', 0.08)],
  },
  // --- THE WAX COURT's body-grammar (worn via MonsterDef.onHitByType) --------
  /** Cold-set: the wax hardens BRITTLE — slower, and easier to CRACK. The
   *  freeze-then-break half of the candleflesh puzzle. */
  brittle: {
    screenCue: { motif: 'brittle', intensity: 0.86 },
    label: 'Brittle', color: '#bfe4f0', duration: 4,
    element: 'cold',
    stacking: true, maxStacks: 3, modsPerStack: true,
    mods: [mod('damageTaken', 'more', 0.07), mod('moveSpeed', 'more', -0.08)],
  },
  /** Fire-run: the wax MELTS — faster and looser, dripping as it comes. The
   *  burn-and-outrun half of the puzzle. */
  melting: {
    screenCue: { motif: 'melting', intensity: 0.86 },
    label: 'Melting', color: '#f0c26a', duration: 5,
    element: 'fire',
    mods: [
      mod('moveSpeed', 'increased', 0.22),
      mod('attackSpeed', 'increased', 0.15),
      mod('damageTaken', 'more', 0.08),
    ],
  },
  /** CANDLELIT: picked out by vigil-light — seen from much further. The
   *  shrine's anti-stealth lantern, and what fire does to a living shadow. */
  waxlight: {
    screenCue: { motif: 'waxlight', intensity: .88 },
    label: 'Candlelit', color: '#ffe9a8', duration: 4,
    mods: [mod('detectability', 'more', 0.6)],
  },
  // DOOM (#25): a swelling counter with a fixed fuse. Every application
  // PUMPS the keg (armed payloads add); if the bank ever covers what life
  // remains, it goes off EARLY — the cull. Otherwise the fuse decides.
  // 6s: long enough to pump three Words into one keg (cast + cooldown
  // spacing ≈ 2s) — the cull arithmetic must be REACHABLE.
  doom: {
    bodyCue: AILMENT_BODY.doom,
    label: 'Doomed', color: '#7a48c8', duration: 6,
    cullsAtLethal: true,
    armedTickType: 'chaos',
    // hitMagnitude routes STAT-GRANTED dooms (apply_doom — Creeping Doom)
    // into the ARMED PAYLOAD rather than a tick: a weak keg per hit,
    // pumped by repetition, culling at lethal like every doom.
    hitMagnitude: 0.4,
  },
  // SCORCH (Hallowed Flames): a short, non-stacking searing — refreshed by
  // every fresh application, INDEPENDENT of ignite (its own id, its own
  // clock; the two burns coexist by construction).
  scorch: {
    bodyCue: AILMENT_BODY.burn,
    label: 'Scorched', color: '#ffb056', duration: 2.5,
    element: 'fire', dotType: 'fire',
    hitMagnitude: 0.25, baseline: { dps: 3, perLevel: 1.1 },
  },
  // WITHER-AGONY (Curse of Agony): a chaos rot that opens as a whisper and
  // ENDS as a scream — the ramp curve (weak→strong, same flat total).
  wither_agony: { screenCue: { motif: 'wither_agony', intensity: .85 },
    bodyCue: AILMENT_BODY.rot,
    label: 'Withering Agony', color: '#8a5ad8', duration: 8,
    element: 'chaos', dotType: 'chaos',
    dpsCurve: 'ramp',
    hitMagnitude: 0.45, baseline: { dps: 3.5, perLevel: 1.3 },
  },
  // UNRAVELLING (the Unmaking's signature): a compounding chaos rot — each
  // stack loosens the victim's grip on itself (chaos-res erosion per stack),
  // the ticks open weak and finish hard (ramp), and THE DEAD PASS IT ON
  // (propagateOnDeath): the volcanic country pops when it dies; the
  // unmaking TRAVELS. Caps into UNMADE.
  unravelling: { screenCue: { motif: 'unravelling', intensity: .85 },
    ruptureFx: mechanicBurst('releaseUnravel'),
    label: 'Unravelling', color: '#7de84a', duration: 5,
    element: 'chaos', dotType: 'chaos',
    stacking: true, maxStacks: 5, buildup: { into: 'unmade' },
    dpsCurve: 'taper',
    hitMagnitude: 0.4, baseline: { dps: 3, perLevel: 1.1 },
    mods: [mod('chaosRes', 'flat', -0.03)],
    modsPerStack: true,
    propagateOnDeath: true,
  },
  // What unravelling collapses into at cap: for a breath the victim is
  // partly ELSEWHERE — the legs drag, the hands slur, the outline argues
  // with the world. A hard drag, never a lockout (the heatstroke/swoon
  // doctrine).
  unmade: {
    screenCue: { motif: 'unmade', intensity: 0.86 },
    label: 'Unmade', color: '#b8ffd0', duration: 2.2,
    mods: [
      mod('moveSpeed', 'more', -0.24),
      mod('attackSpeed', 'more', -0.15),
      mod('castSpeed', 'more', -0.15),
    ],
  },
  // JINXED (the unlucky mark): the afflicted's own damage rolls twice and
  // keeps the LOWER — misfortune as a debuff (the dark twin of Lucky).
  jinxed: {
    screenCue: { motif: 'jinxed', intensity: 0.9 },
    label: 'Jinxed', color: '#8a78a8', duration: 5,
    mods: [mod('unluckyChance', 'flat', 1)],
  },
  // MADDENED (the cursed-ground betrayal): the afflicted lashes at
  // whatever is NEAREST — friend or foe alike — until the fog lifts.
  maddened: {
    screenCue: { motif: 'maddened', intensity: .86 },
    label: 'Maddened', color: '#d84a9a', duration: 4,
    baseline: { dps: 4, perLevel: 1.2 },
    lashOut: { interval: 0.8, radius: 120, factor: 1.2 },
    mods: [mod('detectionRange', 'more', -0.4)],
  },
  // REELING (the flow broken): INSIGHT stops replenishing while it lasts —
  // the read is gone; what's already banked still spends. The anti-dodge
  // status (Flowbreaker's teeth, the veilstalker's lash): pure data, since
  // insight refills only through insightRegenPct and statuses mod the
  // bearer. Counterplay runs both ways — enemies can be made to reel too.
  reeling: {
    screenCue: { motif: 'reeling', intensity: .88 },
    label: 'Reeling', color: '#c8a8e8', duration: 4,
    mods: [mod('insightRegenPct', 'more', -1)],
  },
  // VOIDED (the shield unsung): ENERGY-SHIELD recharge stops while it
  // lasts — the rate floors (stat min leaves a negligible drip) and the
  // wait stretches; what's still banked soaks as ever. The anti-ward
  // status (Voidrend's teeth, the null adept's lance).
  voided: {
    screenCue: { motif: 'voided', intensity: .88 },
    label: 'Voided', color: '#9a8ae8', duration: 3,
    mods: [mod('esRechargeRate', 'more', -1), mod('esRechargeDelay', 'increased', 1)],
  },
  // TAUNTED (the challenge fabric): attention itself, as a status. The
  // APPLIER (casterId — refreshCaster: the newest shout wins) becomes the
  // bearer's whole fight: AI bearers — monsters, minions, mercenaries —
  // are FORCED onto the taunter (ai.ts / mercbrain.ts, honoring
  // TargetSpec.ignoreTaunt for the un-cheesable bosses), and ANY bearer,
  // the player included, deals TAUNT_CFG.offTargetLess LESS to everyone
  // who is not their taunter — the teeth that bite even a human hand.
  // Reached like any ailment: apply_taunted / minionApply_taunted stats,
  // skill status effects, guard pulses — the whole apply fabric works.
  taunted: {
    screenCue: { motif: 'taunted', intensity: 0.88 },
    description: 'Directs susceptible creatures toward the taunter. A taunted attacker deals less damage to other targets.',
    label: 'Taunted', color: '#e0763a', duration: 3,
    refreshCaster: true,
    powerInert: true,
  },
  // PREY-MARKED (Scentcraft): the smell of the eaten, dashed on. The scent
  // law (smellsOfPrey → World.isPrey) turns every hunter on the bearer;
  // the damage lean makes the cast matter even on an empty field.
  prey_marked: {
    screenCue: { motif: 'prey_marked', intensity: 0.87 },
    label: 'Prey-Marked', color: '#c8a86a', duration: 8,
    smellsOfPrey: true,
    mods: [mod('damageTaken', 'increased', 0.12)],
  },
  // BOLTED (Scentcraft): the colony's own alarm-scent, weaponized — a
  // short, absolute rout (the panic flag; players wear only the mods).
  bolted: {
    screenCue: { motif: 'bolted', intensity: .86 },
    label: 'Bolted', color: '#d8b84a', duration: 2.4,
    panic: true,
    mods: [mod('evasion', 'more', -0.2)],
  },
  scouring_grit_debuff: { screenCue: { motif: 'scouring_grit_debuff', intensity: 0.82 },
    label: 'Scoured', color: '#d49a68', duration: 0.85,
    description: 'Scoured by abrasive ground: reduced Armor and Elemental/Chaos Resistances while standing inside.',
    mods: [
      mod('armor', 'more', -0.12),
      mod('fireRes', 'flat', -0.08),
      mod('coldRes', 'flat', -0.08),
      mod('lightningRes', 'flat', -0.08),
      mod('chaosRes', 'flat', -0.08),
    ],
  },
  uprooted_rot: { screenCue: { motif: 'uprooted_rot', intensity: 0.82 },
    label: 'Uprooted', color: '#8fbf6a', duration: 2.2,
    description: 'Torn from native terrain: suffers continuous Chaos damage over time while displaced off its claimed ground.',
    element: 'chaos',
    dotType: 'chaos',
  },
  pin_wing: { screenCue: { motif: 'pin_wing', intensity: 0.74 },
    label: 'Pin-Wing', color: '#a8d080', duration: 4.0,
    description: 'Grounded and flight-locked: cannot go airborne or perform aerial leaps.',
    powerInert: true,
  },
  aggravated: { screenCue: { motif: 'aggravated', intensity: 0.88 },
    label: 'Aggravated', color: '#d83838', duration: 4.0,
    element: 'physical',
    description: 'Wounds torn open: active Bleeds tick 50% faster even while stationary.',
    powerInert: true,
  },
  venom_coat: { screenCue: { motif: 'venom_coat', intensity: 0.8 },
    ruptureFx: mechanicBurst('releaseVenom'),
    bodyCue: AILMENT_BODY.poison,
    label: 'Venom Coat', color: '#64d860', duration: 6.0,
    element: 'chaos',
    dotType: 'chaos',
    description: 'Coated in banked venom dealing Chaos damage over time.',
  },
  off_balance: { screenCue: { motif: 'off_balance', intensity: 0.72 },
    label: 'Off-Balance', color: '#d8b468', duration: 4.0,
    stacking: true, maxStacks: 2,
    description: 'Footing broken: effective Weight reduced by 30% per stack (up to ~50% at 2 stacks).',
  },
  hallowed_flame: { screenCue: { motif: 'hallowed_flame', intensity: 0.81 },
    bodyCue: AILMENT_BODY.burn,
    label: 'Hallowed Flame', color: '#ffbe68', duration: 4.0,
    element: 'fire',
    dotType: 'fire',
    description: 'Branded with sanctified flame dealing Physical and Fire damage over time; consumed by Fire Spells for a Chaos burst.',
  },
  aureate_judgment: { screenCue: { motif: 'aureate_judgment', intensity: 0.97 },
    label: 'Aureate Judgment', color: '#f0d068', duration: 3.0,
    description: 'Judged: suffers heavy damage when this mark expires cleanly, but dissipates harmlessly if the bearer touches another creature first.',
    powerInert: true,
  },
  scent_drawn: { screenCue: { motif: 'scent_drawn', intensity: 0.79 },
    label: 'Scent-Drawn', color: '#e8a4c8', duration: 5.0,
    refreshCaster: true,
    description: 'Drawn by an alluring scent: periodically walks voluntarily toward the source of the scent.',
    powerInert: true,
  },
  hastened_unwinding: { screenCue: { motif: 'hastened_unwinding', intensity: 0.89 },
    label: 'Hastened Unwinding', color: '#8ee8e0', duration: 2.0,
    description: 'Affliction clocks, damage over time, and fuse expirations accelerate while this mark holds.',
    powerInert: true,
  },
  winded_airborne: { screenCue: { motif: 'winded_airborne', intensity: 0.9 },
    label: 'Airborne', color: '#dceeff', duration: 0.55,
    hardCC: true,
    description: 'Knocked briefly into the air and unable to act.',
    powerInert: true,
  },
  // EXPOSED (#12): a weak spot painted on the health bar just below the
  // wound — hit them INTO the window for 40% more; punch through it and
  // the spot shatters.
  exposed: {
    screenCue: { motif: 'exposed', intensity: 0.94 },
    label: 'Exposed', color: '#f0c8d8', duration: 8,
    weakSpot: { size: 0.18, gap: 0.04, bonus: 0.4 },
    // The weak spot could plausibly WIDEN with power one day — until that
    // read exists, the state is binary.
    powerInert: true,
  },
  // Cauterized wounds (Eruption): incoming healing is HALVED while it
  // burns — regen, leech, restores, mending bonds alike (healTaken gates
  // every heal through Actor.healBy, so this is pure data).
  sear: {
    screenCue: { motif: 'sear', intensity: .88 },
    label: 'Seared', color: '#ff9a5a', duration: 3,
    element: 'fire',
    mods: [mod('healTaken', 'more', -0.5)],
  },

  // --- Chaos DoT debuffs ----------------------------------------------------
  decay: {
    ruptureFx: mechanicBurst('releaseRot'),
    bodyCue: AILMENT_BODY.rot,
    label: 'Decaying', color: '#9a78c8', duration: 6,
    element: 'chaos',
    dotType: 'chaos',
    hitMagnitude: 0.35, baseline: { dps: 3, perLevel: 1.2 },
  },
  // TORMENT (Netherfissure's spirits; the §8 curse family's workhorse):
  // the grave's grip — a necrotic gnaw that DRAGS at the feet. Doom's
  // slower cousin: no cull, just the long cold pull.
  torment: { screenCue: { motif: 'torment', intensity: .85 },
    ruptureFx: mechanicBurst('releaseTorment'),
    label: 'Tormented', color: '#8a5ac8', duration: 5,
    element: 'chaos',
    dotType: 'chaos',
    mods: [mod('moveSpeed', 'more', -0.25)],
    hitMagnitude: 0.3, baseline: { dps: 2.5, perLevel: 1 },
  },
  contagion: { screenCue: { motif: 'contagion', intensity: .85 },
    ruptureFx: mechanicBurst('releaseVenom'),
    label: 'Virulent Blight', color: '#78c878', duration: 7,
    element: 'chaos',
    dotType: 'chaos',
    propagateOnDeath: true,
    hitMagnitude: 0.3, baseline: { dps: 2.5, perLevel: 1 },
  },

  // --- Curses (debuff fields applied in an area) -----------------------------
  despair: {
    screenCue: { motif: 'despair', intensity: 0.9 },
    label: 'Desolation', color: '#8a68b8', duration: 7,
    mods: [
      mod('fireRes', 'flat', -0.25), mod('coldRes', 'flat', -0.25),
      mod('lightningRes', 'flat', -0.25), mod('chaosRes', 'flat', -0.25),
    ],
  },
  agony: {
    screenCue: { motif: 'agony', intensity: 0.9 },
    label: 'Agony', color: '#b85858', duration: 7,
    mods: [mod('armor', 'more', -0.6), mod('evasion', 'more', -0.3)],
  },
  indecision: {
    screenCue: { motif: 'indecision', intensity: .88 },
    label: 'Indecision', color: '#6888b8', duration: 7,
    mods: [mod('castSpeed', 'more', -0.3), mod('attackSpeed', 'more', -0.25)],
  },
  befuddlement: {
    label: 'Befuddled', color: '#c878b8', duration: 7,
    screenCue: { motif: 'befuddlement', intensity: 0.85 },
    interruptChance: 0.35,
  },
  // The behavior fabric turned into a HEX: aiAimLead/aiAimJitter are stats
  // (the AI's cast aim reads the sheet), so a curse can unmake a mind — the
  // sylvan sniper's intercept solving zeroes out and every cast's bearing
  // wobbles wide. Purely anti-monster: player aim is a hand, not a stat.
  bewilder: {
    screenCue: { motif: 'bewilder', intensity: .88 },
    label: 'Bewildered', color: '#c8a8e8', duration: 7,
    mods: [
      mod('aiAimJitter', 'flat', 0.38),
      mod('aiAimLead', 'more', -1),
    ],
  },
  /** THE CONFUSION FAMILY — CONTROL ITSELF as the hit surface, symmetric by
   *  construction (both engine seams read the STATUS, not the seat: a hexed
   *  monster's feet and hands betray it exactly like yours — the player
   *  leverages these EQUALLY). The mind lanes divide clean: befuddlement
   *  FIZZLES the hand, bewilder unmakes the AIM (anti-monster by nature);
   *  these two turn what the hand DOES. Disoriented is the pressure carrier
   *  — the maze building in the inner ear, stack by stack, until the world
   *  turns at the cap. */
  disoriented: {
    label: 'Disoriented', color: '#9ad8d0', duration: 6,
    stacking: true, maxStacks: 5, buildup: { into: 'widdershins' },
  },
  /** The carrier's cap: every volitional step flips (StatusDef.invertMove —
   *  World.moveActor is the one seam). Never a stun: you keep everything
   *  except your bearings — walk it off backwards, or stand and fight. */
  widdershins: {
    label: 'Widdershins', color: '#5ecec0', duration: 3.5,
    invertMove: true,
    powerInert: true,
  },
  /** The direct hex on the casting hand (StatusDef.scrambleChance —
   *  World.useSkill is the one seam): pressed buttons may fire the kit's
   *  NEIGHBOR instead, burning cooldowns at inopportune moments. Applied
   *  straight (no ladder) — the counterplay is the timer and the discipline
   *  to hold your combos until it passes. */
  addled: {
    label: 'Addled', color: '#e0b464', duration: 6,
    scrambleChance: 0.4,
  },

  // --- Blessings (positive statuses, applied to allies) ----------------------
  hedonism: {
    label: 'Hedonism', color: '#e878a8', duration: 6,
    beneficial: true,
    mods: [mod('attackSpeed', 'more', 0.25), mod('castSpeed', 'more', 0.25)],
  },
  belligerence: {
    label: 'Belligerence', color: '#d8a848', duration: 8,
    beneficial: true,
    mods: [mod('detectionRange', 'increased', 0.45)],
  },
  furor: {
    label: 'Furor', color: '#e8c848', duration: 8,
    beneficial: true,
    mods: [
      mod('moveSpeed', 'increased', 0.2),
      mod('attackSpeed', 'increased', 0.2),
      mod('castSpeed', 'increased', 0.2),
    ],
  },
  rally: {
    label: 'Rallied', color: '#e8a040', duration: 6,
    beneficial: true,
    mods: [
      mod('damage', 'increased', 0.25),
      mod('moveSpeed', 'increased', 0.15),
    ],
  },
  // VERDANT COMMUNION — the tree-attunement boon (data/attunements.ts): while
  // rooted near living wood the flesh knits fast. Applied and refreshed by the
  // attunement tick while in range; the short duration IS the linger — step
  // away from the green and it wilts off in moments.
  verdant_communion: {
    label: 'Verdant Communion', color: '#6ac860', duration: 1.6,
    beneficial: true,
    mods: [
      mod('lifeRegenPct', 'flat', 0.05),
      mod('manaRegen', 'increased', 0.25),
    ],
  },
  // STONE COMMUNION — the mountain's patience while you stand among rock
  // (the stone_communion attunement, data/attunements.ts): armored, harder
  // to stagger, harder to shove. Wilts moments after you leave the stone.
  stone_communion: {
    label: 'Stone Communion', color: '#a8a090', duration: 1.6,
    beneficial: true,
    mods: [
      mod('armor', 'increased', 0.45),
      mod('staggerWindow', 'increased', 0.3),
      mod('damageTaken', 'more', -0.06),
    ],
  },
  // THE ATTUNED FAMILY (engine/tuning.ts — the attunement fabric): one row
  // per damage type. A tuned crystal WEARS its tone as this status (held
  // until retuned) and PULSES it briefly onto everyone near on a tone
  // change — allies and enemies alike; the crystal doesn't take sides.
  // Each grants that element's edge: increased damage of the type, a
  // little of its resistance, and (elements) a sliver of physical CARRIED
  // AS the type — blows near a fire-tuned crystal take the crystal's
  // color. Physical is the ground state: no conversion (there is nothing
  // to convert INTO it that wouldn't unmake the elemental rows' point),
  // armor instead — the shattered, load-bearing note. These colors ARE
  // the tone tints everywhere (toneTint reads them back): change a hue
  // here and the crystal glow, pulse ring, and text all follow.
  attuned_physical: {
    label: 'Attuned: Physical', color: '#cdc6b6', duration: 6,
    beneficial: true,
    mods: [
      mod('damage', 'increased', 0.15, ['physical']),
      mod('armor', 'increased', 0.15),
    ],
  },
  attuned_fire: {
    label: 'Attuned: Fire', color: '#ff8a3a', duration: 6,
    beneficial: true,
    mods: [
      mod('damage', 'increased', 0.15, ['fire']),
      mod(conversionStat('physical', 'fire'), 'flat', 0.12),
      mod('fireRes', 'flat', 0.1),
    ],
  },
  attuned_cold: {
    label: 'Attuned: Cold', color: '#b8e8ff', duration: 6,
    beneficial: true,
    mods: [
      mod('damage', 'increased', 0.15, ['cold']),
      mod(conversionStat('physical', 'cold'), 'flat', 0.12),
      mod('coldRes', 'flat', 0.1),
    ],
  },
  attuned_lightning: {
    label: 'Attuned: Lightning', color: '#ffe27a', duration: 6,
    beneficial: true,
    mods: [
      mod('damage', 'increased', 0.15, ['lightning']),
      mod(conversionStat('physical', 'lightning'), 'flat', 0.12),
      mod('lightningRes', 'flat', 0.1),
    ],
  },
  attuned_chaos: {
    label: 'Attuned: Chaos', color: '#c88aff', duration: 6,
    beneficial: true,
    mods: [
      mod('damage', 'increased', 0.15, ['chaos']),
      mod(conversionStat('physical', 'chaos'), 'flat', 0.12),
      mod('chaosRes', 'flat', 0.1),
    ],
  },
  // KINDLED — the puzzle fabric's blink (engine/puzzles.ts): a chime crystal
  // lit by the refrain's playback or a correct answer. Pure display — the
  // status lane is the one dressing wire (nameplate, co-op, fx), so a lit
  // crystal is lit for every seat with zero bespoke sync. Duration 1 on
  // purpose: appliers pass exact seconds as the durationScale.
  kindled: {
    description: 'A lit chime crystal shows a note in the refrain or confirms a correct answer.',
    label: 'Kindled', color: '#ffe9a8', duration: 1,
    beneficial: true,
  },
  // CONSECRATED — the standing blessing made a CENTRAL status (the See's
  // liturgy pass): until now every "blessed" was an ad-hoc inline buff;
  // this row gives sanctity one name the whole fabric can reach — the
  // generated apply_/damageVs_ lanes open with it, kin and gems and procs
  // grant it identically, and the liturgy's responsory pours it. A mend
  // that keeps mending and a little more bite while the blessing holds.
  consecrated: {
    label: 'Consecrated', color: '#ffe9b8', duration: 6,
    beneficial: true,
    mods: [mod('lifeRegen', 'flat', 3), mod('damage', 'increased', 0.06)],
  },
  // PHASING: the bearer has no BODY for a while — walks through the pack
  // and the pack through it (crowd separation skips phasing actors; hits
  // and targeting are untouched). One stat, so movement skills, potions,
  // or a whole ghost-monster (base.phasing 1) grant it identically.
  phasing: {
    label: 'Phasing', color: '#9ad8e8', duration: 4,
    beneficial: true,
    mods: [mod('phasing', 'flat', 1)],
  },
  // CAROMING — the fourth wall's ride (CaromDelivery, engine/fourthwall.ts):
  // the ONE clock and face of the carom motor. The motor runs while this is
  // worn and ends when it leaves — expiry, dispel, and the cleanse family
  // all stop the ball through the same door. frameLock is the status's law,
  // not the skill's: this row seals the camera where the cast found it;
  // register a lockless sibling row and name it on the delivery for a
  // free-frame carom.
  caroming: {
    label: 'Caroming', color: '#8ad0e8', duration: 3,
    beneficial: true,
    frameLock: true,
  },
  caroming_free: {
    label: 'Unbound Comet', color: '#ffae5a', duration: 3,
    description: 'Propels you as an unanchored comet flight across your changing field of view, banking off stone walls and your moving vision boundary.',
    beneficial: true,
  },
  sealed_horizon: {
    label: 'Sealed Horizon', color: '#a8e8ff', duration: 5,
    beneficial: true,
    frameLock: true,
  },
  // WINDSWEPT — the geyser's uplift clinging to your heels (the sky-launch
  // traversal's landing gift): a few strides of lightness on the clouds.
  windswept: {
    label: 'Windswept', color: '#bfe0ff', duration: 3.5,
    beneficial: true,
    mods: [mod('moveSpeed', 'increased', 0.12)],
  },
  // WINDED — the landing after the cloud gave way: knees bent, breath gone
  // for a heartbeat. A brief heaviness, never a spiral (the fall itself cost
  // whatever the shelf's CollapseSpec priced it at).
  winded: {
    screenCue: { motif: 'winded', intensity: 0.76 },
    label: 'Winded', color: '#c8d4ea', duration: 1.4,
    voice: false,
    bodyCue: { lean: 0.55, parts: [{ kind: 'breathPuff', x: 0.45, y: 0.05,
      scale: 1.15, alpha: 0.9, params: { period: 1.4, duty: 0.85, opacity: 0.8 } }] },
    mods: [mod('moveSpeed', 'more', -0.12)],
  },
  // CLOUDFORM — the body condenses into stabilized cloud-stuff and FLOATS:
  // while it rides, every vertical fabric reads the bearer as levitating
  // (collapse teeter, flux fray, the boundary voids — the 'levitation' stat,
  // one lever like phasing) and void bands cross underfoot; walls still
  // confine. Lapse mid-sky and the coyote clock finds you where you stand.
  // The Mistral kata's signature state; granters set their own durations.
  cloudform: {
    label: 'Cloudform', color: '#dceafc', duration: 3,
    beneficial: true,
    mods: [mod('levitation', 'flat', 1), mod('moveSpeed', 'increased', 0.1)],
  },
  // ALOFT — TRUE FLIGHT as a worn state (StatusDef.flight): the bearer
  // rides the flying flag itself — noclip over rocks, walls and chasms,
  // ground/fall insurance, the renderer's lift-and-bob — for as long as the
  // wings hold. The murmuration's air phase (wing_up grants it, the
  // stooping dive sheds it via cleanse), and an open lever: any skill,
  // ground or trap that grants/strips `aloft` moves a body between the
  // sky and the reachable world. `damageVs_aloft` auto-mints with it —
  // fowling as buildcraft. Speed while airborne is the status's own gift.
  aloft: {
    label: 'Aloft', color: '#e8d8a0', duration: 999,
    beneficial: true, flight: true,
    mods: [mod('moveSpeed', 'increased', 0.25)],
  },
  // --- THE CALLED CLOUD'S GIFTS (conjured-cloud presences, engine/flux.ts) --
  // Standing in a cloud a SKILL called grants these on the fog idiom:
  // refreshed while inside, the short duration is the linger stepping out.
  // WHICH cloud grants WHAT is pure data — ConjureEffect.grants rows on the
  // skill, trailConjure rows on the delivery, CONJURE_RIDERS stats from
  // supports (data/conjury.ts). Anything else may apply them too.
  //
  // CLOUD HAVEN — the standing cloud swallows outlines and softens aim:
  // harder to notice, harder to hit, for whoever keeps to the vapor.
  cloudhaven: {
    label: 'Cloud Haven', color: '#cfeaff', duration: 1.0,
    beneficial: true,
    mods: [mod('detectability', 'more', -0.35), mod('evasion', 'increased', 0.2)],
  },
  // WIND LANE — the laid trail is a ROAD: allies who run where the cloud
  // was called borrow the wind's pace (the Gale family's motto, kept).
  windlane: {
    label: 'Wind Lane', color: '#bfe8f4', duration: 0.9,
    beneficial: true,
    mods: [mod('moveSpeed', 'increased', 0.15)],
  },
  // STORM-LACED — the thunderhead takes your side: blows struck from
  // inside the charged cloud carry its sting (apply_shock rides the
  // ordinary ailment pipeline; no bespoke hooks).
  stormlaced: {
    label: 'Storm-Laced', color: '#e8e8a8', duration: 1.0,
    beneficial: true,
    mods: [mod('apply_shock', 'flat', 0.2), mod('damage', 'increased', 0.08)],
  },
  // SILVER-LINED — the cloud's underside is a slow mending: flesh and
  // focus knit while the weather holds over you.
  silverlined: {
    label: 'Silver-Lined', color: '#dcecf8', duration: 1.0,
    beneficial: true,
    mods: [mod('lifeRegenPct', 'flat', 0.02), mod('manaRegen', 'increased', 0.25)],
  },
  // SMOTHERED — the hostile reading of the same weather (Low Ceiling):
  // the cloud pressed down onto a body swallows ITS sight and spoils its
  // aim. Refresh/linger idiom like every other terrain status.
  smothered: {
    screenCue: { motif: 'smothered', intensity: .88 },
    label: 'Smothered', color: '#9aa8c2', duration: 1.0,
    mods: [mod('detectionRange', 'more', -0.45), mod('accuracy', 'increased', -0.15)],
  },

  // THE GLOAMING's veil (packages/defs/gloaming.ts grants row): worn by every
  // body standing in the gloom OUTSIDE a light's reach. Both edges cut the
  // same cloth — your sight shrinks AND you are harder to see — so brush
  // stealth composes multiplicatively toward near-invisibility, and enemy
  // cones close in exactly as the player's world does. The dark's own kin
  // never wear it (the grant row's notFactions filter).
  gloomveiled: {
    screenCue: { motif: 'gloomveiled', intensity: .88 },
    label: 'Gloom-veiled', color: '#a89ad0', duration: 1.2,
    mods: [mod('detectionRange', 'more', -0.45), mod('detectability', 'more', -0.45)],
  },

  // THE MOUNTAIN HEARTH's grant (data/massifs.ts hearth_crystal — the ember
  // crystal's contact row stamps this on any body that touches it): warmth
  // you WALK WITH. While it holds, the windchillWard stat reads you as
  // WARMED wherever you stand (World.updateWindchill) — the mountain cold
  // banks nothing and any chill you already carry sheds on the ordinary
  // dwindle clock, exactly as beside a fire. A ward against the WEATHER,
  // never immunity: the whiteout fog's own grant melts too (warmth is
  // warmth), but cold HITS and their chills still land full. Generous
  // duration on purpose — the crown's identity line is "hearth to hearth",
  // and the walk back to a cooled crystal is the price already paid.
  // powerInert: a binary ward — you cannot be warmer than warm.
  hearthglow: {
    label: 'Hearthglow', color: '#ffb45e', duration: 90, beneficial: true,
    powerInert: true,
    mods: [mod('windchillWard', 'flat', 1)],
  },

  // THE GLIMMERKIN's hold (the grove country): a light too interesting to
  // look away from. The held walk as through honey and sometimes press the
  // wrong hand entirely (THE ADDLED HAND — scrambleChance), which is fair
  // play in both directions: the duskveil dancer transfixes you, and any
  // future player light can transfix the wood right back.
  transfixed: {
    screenCue: { motif: 'transfixed', intensity: .86 },
    label: 'Transfixed', color: '#d8f078', duration: 1.6,
    mods: [mod('moveSpeed', 'more', -0.35)],
    scrambleChance: 0.25,
  },

  // THE WISPLIGHT's flourish (packages/defs/wisplight.ts): pulsed onto every
  // body near a kindled, wandering light. Beneficial ON PURPOSE — the light
  // blesses the mire's own kin (the danger the event sells), and the same
  // status marks a body as WISP-TOUCHED for the ride's strongest-host scoring
  // (the seek weighs wearers heavier). Short-lived: it fades a few breaths
  // after the light moves on.
  emboldened: {
    label: 'Emboldened', color: '#b8f0a0', duration: 4.5, beneficial: true,
    mods: [mod('damage', 'increased', 0.18), mod('moveSpeed', 'increased', 0.1)],
  },

  // THE QUICKENING's mark (packages/defs/quickening.ts): worn by every enemy
  // on quickened ground — the surge runs in the local kin, the danger half of
  // the event's bargain (the reward half is the zone's raised level + bounty).
  // Beneficial ON PURPOSE and enemy-worn: the gilt tint is the at-a-glance
  // read "this body is surge-fed". Pulse-refreshed by the engine's scene
  // sweep (duration a breath past the pulse), so late spawns join and the
  // mark dies with the surge instead of lingering.
  quickborn: {
    label: 'Quickborn', color: '#e8c86a', duration: 7, beneficial: true,
    mods: [mod('damage', 'increased', 0.14), mod('moveSpeed', 'increased', 0.08), mod('castSpeed', 'increased', 0.08)],
  },

  // THE BLOOM (minionBloom — THE LEGEND FABRIC, Gravebloom): a pure MARKER
  // worn by a minion whose timer is ripening (World.spawnMinion stamps it
  // for exactly the bloom's seconds), so the countdown reads on the body
  // and the nameplate before the burst. No mods by design — the mechanism
  // is Actor.bloomIn; this is the honest tell. Cleansing it changes nothing.
  blooming: {
    screenCue: { motif: 'blooming', intensity: 0.94, trackDuration: true },
    bodyCue: {
      upright: true,
      parts: [{kind:'capDome',color:'#668440',scale:.43,x:.63,y:-.6}],
      durationPart:{kind:'graveBud',scale:1.06,x:.67,y:-.89},
    },
    description: 'Marks a minion counting down to its bloom burst.',
    label: 'Blooming', color: '#9ad66a', duration: 1,
  },

  // THE CONTAGION's strain marks (packages/contagionStrains.ts — Movement II
  // of the differentiation pass): worn by every body the plague takes in an
  // infected zone (the Plaguebound court always; a fated share of the zone's
  // own BREATHING kin). Each row IS its strain whole — the buff, the zombie
  // lean (neverRetreats; the watch half is the engine's ledgered mutation),
  // and the worn look (bodyFx — the aura that reads deadly IS the buff:
  // drawn == tested). Pulse-refreshed by the infection sweep while the
  // outbreak stands (the quickborn idiom); when the source is cured the
  // refresh stops and the DURATION IS THE BODY-WANE CLOCK — standing
  // infected shamble it out, then recover whole. powerInert: engine-applied
  // binary marks the potency lane cannot deepen. Deliberately NOT
  // beneficial: a future cleanse verb should read a disease as a disease.
  // MIASMAL — the noxious pall: hits far harder, moves and casts far slower;
  // fumes rise off the body. Numbers are the coordinator's, flagged.
  infected_miasma: {
    screenCue: { motif: 'infected_miasma', intensity: 0.83 },
    label: 'Miasmal', color: '#8fd24a', duration: 12, powerInert: true,
    neverRetreats: true,
    bodyFx: { glow: '#8fd24a', motes: 'fume' },
    mods: [
      mod('damage', 'more', 0.3),
      mod('moveSpeed', 'more', -0.35),
      mod('castSpeed', 'more', -0.3),
      mod('attackSpeed', 'more', -0.3),
    ],
  },
  // ADRENAL — the racing sickness: quicker on its feet but FICKLE — the lock
  // lapses on a short rolled window (drop the target, wander the daze) until
  // pain re-teaches it; noxious bubbles crawl the rim.
  infected_adrenal: {
    screenCue: { motif: 'infected_adrenal', intensity: 0.83 },
    label: 'Adrenal', color: '#c8e04a', duration: 12, powerInert: true,
    neverRetreats: true,
    fickleSpan: [4, 9],
    bodyFx: { glow: '#c8e04a', motes: 'bubbles' },
    mods: [
      mod('moveSpeed', 'more', 0.28),
      mod('attackSpeed', 'more', 0.1),
    ],
  },
  // MUTANT — the warping sickness (Movement III): the mark itself is mild —
  // a lurching gait, flesh gone hungry — because the strain's WHOLE identity
  // is the GRAFT: every taken body sprouts a targetable plague_tendril
  // (StrainDef.graft → World.graftPart), and this status is only the skin it
  // grows from. Wither rides the mark: when this wanes, the sweep takes the
  // growth with it. Numbers are the coordinator's, flagged.
  infected_mutant: {
    screenCue: { motif: 'infected_mutant', intensity: 0.86 },
    label: 'Mutant', color: '#c07ad0', duration: 12, powerInert: true,
    neverRetreats: true,
    bodyFx: { glow: '#c07ad0', motes: 'fume', moteColor: '#a86ad0' },
    mods: [
      mod('damage', 'more', 0.1),
      mod('moveSpeed', 'more', -0.1),
    ],
  },

  // THE WISPLIGHT's ride marks — one per wisp KIND (the kind row names its
  // status; a new kind is a new row here + one entry in the surge's kind
  // table). Each is the host's TEXTURE half: percentages that scale whatever
  // the ride's level-computed sheet source granted (the flat ES/armor lane),
  // plus the visible mark the scene re-adopts hosts by. Long-lived on
  // purpose — the ride ends by the blade, not the clock.
  wisp_ridden_pale: {
    label: 'Palelit', color: '#b8f0a0', duration: 900, beneficial: true,
    mods: [mod('energyShield', 'increased', 0.5), mod('armor', 'increased', 0.35)],
  },
  wisp_ridden_flame: {
    label: 'Flamewreathed', color: '#ffb547', duration: 900, beneficial: true,
    mods: [mod('damage', 'more', 0.25), mod('moveSpeed', 'increased', 0.25)],
  },
  wisp_ridden_grave: {
    label: 'Gravelit', color: '#9ae8ff', duration: 900, beneficial: true,
    mods: [mod('damage', 'increased', 0.2), mod('evasion', 'increased', 0.3)],
  },
  // The gloam wisp's mark carries THE LIGHT GIFT itself: `survivalEase_light`
  // (the Lampkeeper suffix's stat — folds once at World.survivalDrainRate,
  // row-capped) is dead weight on an unseated monster but comes alive the
  // moment a player POSSESSES the host — the borrowed body's lamp outlasts
  // the Gloaming's dark. The accuracy half is the fight texture: a gloam-lit
  // body strikes true in its own half-light.
  wisp_ridden_gloam: {
    label: 'Gloamlit', color: '#c8b0f0', duration: 900, beneficial: true,
    mods: [mod('survivalEase_light', 'flat', 0.3), mod('accuracy', 'increased', 0.3)],
  },

  // HARRIED — the gnat-cloud's misdirection seed (THE THRONG's smallest
  // flavor, and any future biting-cloud kin): each stack is one more
  // maddening speck in the eyes. Never a blind (that ladder is claimed) —
  // a shallow, stacking aim-and-attention spoiler whose ceiling is the
  // crowd itself. Refreshed by the riders' latch clock (ClingSpec.
  // rideStatus), so shaking the swarm off IS the cleanse.
  harried: {
    screenCue: { motif: 'harried', intensity: 0.95 },
    label: 'Harried', color: '#b8c86a', duration: 1.6,
    stacking: true, maxStacks: 6, modsPerStack: true,
    mods: [mod('accuracy', 'increased', -0.04), mod('detectionRange', 'more', -0.03)],
  },

  // THE GRAB FABRIC's marker pair (engine/grab.ts) — the READ, not the
  // mechanism: the hold itself lives on the actor pair (gripping/heldBy)
  // and the sweep re-stamps these each beat while it lives, so a cleanse
  // is harmless (the grip is bodily, not a curse) and the wire ships the
  // predicament to every client for free. Short durations = they fall off
  // on their own the moment the sweep stops refreshing.
  seized: {
    screenCue: { motif: 'seized', intensity: .86 },
    label: 'Seized', color: '#d8a06a', duration: 0.5,
    // A body in someone's fists reads NOTHING but the fists — the
    // duelist's momentum dies like any bound nerve (insightSap).
    mods: [mod('insightSap', 'flat', 1)],
  },
  swallowed: {
    screenCue: { motif: 'swallowed', intensity: .86 },
    label: 'Swallowed', color: '#b46a8a', duration: 0.5,
    conceals: true,
    mods: [mod('insightSap', 'flat', 1)],
  },
  glassbound: {
    screenCue: { motif: 'glassbound', intensity: .86 },
    label: 'Glassbound', color: '#9ee8ff', duration: 5,
    description: 'Encased in a brittle crystalline cage. Shattering the cage before it melts triggers a violent AoE rupture.',
    mods: [
      mod('moveSpeed', 'more', -0.35),
      mod('attackSpeed', 'more', -0.2),
      mod('castSpeed', 'more', -0.2),
    ],
  },
  // THE BURROW MARKER (engine/cling.ts): worn by a rider sunk INSIDE the
  // body it rides — pure legibility (the ghost read + a pip + the co-op
  // status wire); the gameplay truth is the ride state and the one-
  // directional hostility gate, never this status. Refreshed on the ride
  // clock, stripped by the release; beneficial (it is the parasite's own
  // advantage — never an affliction, never eaten by a friendly cleanse).
  burrowed: {
    description: 'The rider has burrowed inside its host.',
    label: 'Burrowed', color: '#c8a878', duration: 1.0,
    beneficial: true,
    ghostAlpha: 0.45,
  },
  // THE MU RANKS (data/mu.ts — the hub between lives): per-instance shading
  // on the class apparitions. The untargetable ladder already draws every
  // apparition at 0.55; these FLOOR it lower — mu_veiled for the unlocked
  // pool outside the dealt hand ("not this waking"), mu_faint for the
  // unknown cowls of the locked remainder. Pure presentation markers on
  // scene-only bodies; the world discards them with the provisional world.
  mu_veiled: {
    label: 'Veiled', color: '#8a86a0', duration: 3600,
    beneficial: true, powerInert: true,
    ghostAlpha: 0.3,
  },
  mu_faint: {
    label: 'Faint', color: '#5a5a72', duration: 3600,
    beneficial: true, powerInert: true,
    ghostAlpha: 0.16,
  },
  // THE OFFERED CONTRACT's marker (meta/modes.ts ModeOfferSpec.status —
  // the Immortal covenant's muOffer roll, engine/muDeal.ts): worn by the
  // one awake vessel a waking offers under the covenant. THE DRAWN TELL,
  // never a word: a low red ember beneath the body and a thin red rim at
  // its edge (bodyFx — the visible-state law; the nameplate keeps the
  // hand's gold, the card names the contract). Beneficial + inert like its
  // rank kin; scene-only, discarded with the provisional world. Every
  // color and alpha here is a dial.
  mu_sworn: {
    description: 'Marks a vessel offering a covenant between lives.',
    label: 'Sworn', color: '#c83a3a', duration: 3600,
    beneficial: true, powerInert: true,
    bodyFx: { glow: '#c83a3a', glowScale: 2.3, glowAlpha: 0.34, rim: '#e04848', rimWidth: 1.5, rimAlpha: 0.6 },
  },
  // THE VENT DWELLER's two worn states (engine/ventDweller.ts — the Scald
  // Basin's Geysermaw): SUBMERGED = the body hangs INSIDE its vent, outside
  // time — timeScale 0 (no thinking, no casting, no cooldowns burning, no
  // DoTs), concealed (not drawn: the vent stands quiet or broiling), the
  // world stamping untargetable + invulnerable beside it; SINKING = the
  // window's ghosted tail (legibility only — hittable to the end; the tells
  // fabric reads it). Both BENEFICIAL (the dweller's own law — never an
  // affliction, never eaten by a cleanse), powerInert, worn and stripped by
  // World.updateVentDwellers off the vent's pure clock — the duration is a
  // safety net, never the truth.
  vent_submerged: {
    label: 'Submerged', color: '#2f8f9c', duration: 3600,
    beneficial: true, powerInert: true,
    timeScale: 0, conceals: true,
    mods: [mod('insightSap', 'flat', 1)],
  },
  vent_sinking: {
    description: 'The vent dweller is slipping beneath the surface. It can still be struck as it sinks.',
    label: 'Sinking', color: '#2f8f9c', duration: 3600,
    beneficial: true, powerInert: true,
    ghostAlpha: 0.5,
  },

  living_bomb: {
    screenCue: { motif: 'living_bomb', intensity: .86 },
    description: 'Carries an armed burst that explodes when its fuse expires.',
    ruptureFx: mechanicBurst('releaseLivingBomb'),
    label: 'Tinderbrand', color: '#ff6a2a', duration: 2.5,
    // The payload is baked at application (a rupture) — power reaches it
    // THERE, through the applier's magnitude; the marker itself is binary.
    powerInert: true,
    // No DoT — the payload arrives all at once when the timer runs out
    // (the skill bakes a rupture at application).
  },

  // FULGURWEB: the brand that makes PROXIMITY the sin — while it rides,
  // bolts lash the victim's nearby allies on a beat (caster-less baseline
  // × factor; no self-tick).
  fulgur_brand: {
    screenCue: { motif: 'fulgur_brand', intensity: .86 },
    label: 'Fulgurweb', color: '#e8e05a', duration: 4,
    element: 'lightning',
    baseline: { dps: 4, perLevel: 1.4 },
    zapNearby: { interval: 0.7, radius: 150, factor: 1.1 },
  },

  // DOOMBRAND: a plain vessel — the skill arms it with a rupture payload
  // (curseRupture innate), and it detonates at expiry OR death, whichever
  // answers first (kill() fires armed ruptures).
  doombrand: {
    screenCue: { motif: 'doombrand', intensity: .86 },
    description: 'Stores an armed burst that detonates on expiry or when the bearer dies.',
    ruptureFx: mechanicBurst('releaseDoombrand'),
    label: 'Doombrand', color: '#a848a8', duration: 4,
    powerInert: true,
  },

  // POWDER CHARGE (#1): an armed keg RIDING THE TARGET — it moves with
  // them (the lever Storm Call never had), each arrow PUMPS it (armed
  // payloads add on the fixed fuse), and it blows where they stand.
  powder_charge: {
    screenCue: { motif: 'powder_charge', intensity: .86 },
    description: 'Carries a charge that follows the target. Further applications add damage to the same fuse.',
    ruptureFx: mechanicBurst('releasePowderCharge'),
    label: 'Powder Charge', color: '#e8a24a', duration: 2.2,
    powerInert: true,
    element: 'fire',
  },

  warded: {
    label: 'Warded', color: '#d8e8f8', duration: 8, boundToAbsorb: true,
    beneficial: true,
    mods: [mod('armor', 'flat', 60)],
  },

  // --- Terrain statuses -------------------------------------------------------
  // A footing policy gives a continuous surface its own release curve.
  // Timed hits and surfaces without that policy use the ordinary duration.
  // A direct cast can therefore use a terrain status without inheriting
  // the release rules of the ground under the recipient.
  mired: {
    label: 'Mired', color: '#8a7440', duration: 0.6,
    screenCue: { motif: 'mire', intensity: 0.85 },
    mods: [mod('moveSpeed', 'more', -0.4)],
  },
  sodden: {
    visualResponse: contactFade,
    footing: { release: 0.44 },
    screenCue: { motif: 'sodden', intensity: 0.79 },
    label: 'Sodden', color: '#5a7a4a', duration: 0.8,
    mods: [
      mod('moveSpeed', 'more', -0.55),
      mod('attackSpeed', 'more', -0.15),
      mod('castSpeed', 'more', -0.15),
    ],
  },
  wading: {
    visualResponse: contactFade,
    footing: { release: 0.2, group: 'waterDepth', priority: 1 },
    screenCue: { motif: 'wading', intensity: 0.77 },
    label: 'Wading', color: '#4a90c8', duration: 0.5,
    mods: [mod('moveSpeed', 'more', -0.3)],
  },
  crestborne: {
    screenCue: { motif: 'crestborne', intensity: 0.77 },
    description: 'The bearer rides the crest of a moving surge.',
    // RIDING THE SURGE (FrontSpec.riders — World.updateCreepRiders): a pure
    // MARKER re-stamped every tick while a body sits a marching crest's
    // seat. Cleansing it is harmless (the seat re-stamps next beat); it
    // carries no mods by design — the readable hook other systems may key
    // off, never the mechanism.
    label: 'Crestborne', color: '#f08a96', duration: 0.5,
  },
  // THE SOUL CURRENT'S GRIP (data/creeps.ts soul_current — the River of
  // Souls): the pale water leaning on living limbs. A drag rides the creep
  // fabric separately; this row is the felt COLD of it — slower steps,
  // duller reads (insightSap: the river blunts the duelist's eye like the
  // chill family does). Stacks WITH wading/swimming by design: the current
  // is worse than still water.
  soulchill: {
    screenCue: { motif: 'soulchill', intensity: 0.83 },
    label: 'Soul-Chilled', color: '#9fd8ec', duration: 0.6,
    mods: [mod('moveSpeed', 'more', -0.15), mod('insightSap', 'flat', 0.2)],
  },
  swimming: {
    visualResponse: contactFade,
    footing: { release: 0.24, group: 'waterDepth', priority: 2 },
    screenCue: { motif: 'swimming', intensity: 0.92 },
    label: 'Swimming', color: '#2a6ab8', duration: 0.5,
    mods: [mod('moveSpeed', 'more', -0.6), mod('evasion', 'more', -0.3)],
  },
  bogged: {
    visualResponse: contactFade,
    footing: { release: 0.4 },
    screenCue: { motif: 'bogged', intensity: 0.89 },
    label: 'Bogged', color: '#6a8a3a', duration: 0.8,
    mods: [mod('moveSpeed', 'more', -0.45)],
  },
  // TERRAIN-ENTRY STINGS — the bog's rot and the brine's salt burn wear
  // their OWN rows instead of borrowing combat 'poison', deliberately: the
  // borrowed id dragged the full combat-poison SCREEN VIGNETTE with it, so
  // grazing any bog/brine shoreline SNAPPED a heavy green wash over the
  // whole frame at a razor world-line — read in playtests (marsh AND the
  // original Coast report) as "the shaders break past a line", not as
  // feedback. Keep these small materials at the lower edges. Never wash
  // the whole view on entry. Combat poison keeps its own vignette.
  bog_rot: { screenCue: { motif: 'bog_rot', intensity: .85 },
    ruptureFx: mechanicBurst('releaseRot'),
    label: 'Bog-Rotted', color: '#6a8a3a', duration: 1,
    element: 'chaos', dotType: 'chaos', stackPolicy: 'strongest',
  },
  brine_burn: { screenCue: { motif: 'brine_burn', intensity: .85 },
    ruptureFx: mechanicBurst('releaseBrine'),
    label: 'Brine-Burned', color: '#9fd8c8', duration: 1,
    element: 'chaos', dotType: 'chaos', stackPolicy: 'strongest',
  },
  // THE SCALD BASIN's pool sting (data/scald.ts sulphur_pool — the brine's
  // hot cousin): the caustic spring's own row, fire-typed so fire res
  // answers it, on the terrain-sting lesson above — its OWN id, and the
  // screen-fx registry deliberately holds NO row for it (a pool rim must
  // sting, never read as the renderer breaking).
  sulphur_sting: {
    ruptureFx: mechanicBurst('releaseSulphur'),
    label: 'Sulphur-Stung', color: '#d8e04a', duration: 1,
    element: 'fire', dotType: 'fire', stackPolicy: 'strongest',
  },
  // SCALDED (M2b — the downstream's sting): the runoff's wash and the burn
  // rain's landing, on the caster-less baseline lane — fire-typed so fire
  // res answers it (and the scorch bar's own erosion bites harder on a
  // warmed body: the compounding law), short and refreshed while you stand
  // the wash. It shares the fire family. Only a banked application adds
  // a hot core to the steam on the rim.
  scalded: {
    ruptureFx: mechanicBurst('releaseSteam'),
    label: 'Scalded', color: '#9fe4ea', duration: 1.2,
    element: 'fire', dotType: 'fire', stackPolicy: 'strongest',
    baseline: { dps: 4, perLevel: 1.3 },
    // THE SCALD BANK (the scald kit K1 — THE RUPTURE LAW, charter
    // docs/design/scald-kit.md §3.1): an AUTHORED scald (the lancer's bolt,
    // the kettleback's burst, the geyser-step's splash) BANKS — magnitude
    // accumulates per blow up to capMul × the strongest application, stands
    // `duration` seconds, banks ×wetMul onto wet bodies (the inverted douse
    // law: under scald, wet is the vulnerability), and a 'rupture' verb
    // spends a fraction of it as a fire burst. Terrain stings (this row's
    // own 1.2s refresh) are untouched by the bank law. The bank READS on
    // the body (bodyFx.byBank — a blister glow + rising steam scaled by the
    // fraction). All DIAL.
    bank: { capMul: 4, duration: 5, wetMul: 1.5 },
    bodyFx: { glow: '#ff9a5a', glowScale: 1.6, glowAlpha: 0.3, motes: 'fume', moteColor: '#eafcff', byBank: true },
  },
  // SOAKED (the scald kit — the splash's wetness): wet from a dousing
  // splash (Kettle Burst, the bladder's vent): a short plain marker that
  // reads as WET for the scald bank's fold (WET_STAND_STATUSES) — the
  // self-enabling combo: the burst wets you, the follow-up scald banks
  // harder. No mods; cleanse-harmless; refresh idiom.
  soaked: {
    screenCue: { motif: 'soaked', intensity: 0.77 },
    label: 'Soaked', color: '#bfe8f0', duration: 3,
  },
  // THE FLOP (ClingSpec.flop — the vent lamprey, M2b): a shaken rider flails
  // on the ground for its re-latch wait — slow and SOFT: the vulnerable beat
  // the host's shake earned. Duration == CLING_CFG.flop.grace by data (the
  // status IS the window). Not beneficial — cleanse-harmless either way.
  lamprey_flop: {
    screenCue: { motif: 'lamprey_flop', intensity: 0.89 },
    label: 'Flopping', color: '#c8e8f0', duration: 2.4,
    mods: [mod('moveSpeed', 'more', -0.6), mod('damageTaken', 'more', 0.35)],
  },

  // THE BASKER's two worn states (data/scald.ts scald_basker — the
  // cold-blooded plated lounger whose temper is THE SCORCH BAR read
  // entity-side): World.updateScaldHeat wears exactly one off the body's
  // own meter (the band-sync idiom — set directly, the duration is only a
  // safety TTL). COOL = placid and ARMORED (plates sealed: slow, dull,
  // hard to hurt); WARM = fierce and SOFT (plates open: fast, hard-hitting,
  // takes more) — counterplay both directions, and because the bar strips
  // fire res on whoever wears it, the warm window is ALSO the
  // fire-vulnerable window by construction (charter §8/§10). All DIAL.
  basking_torpor: {
    label: 'Torpid', color: '#6a8a90', duration: 1, beneficial: true,
    mods: [mod('moveSpeed', 'more', -0.35), mod('attackSpeed', 'more', -0.3), mod('castSpeed', 'more', -0.3),
      mod('damageTaken', 'more', -0.4)],
  },
  basking_fury: {
    label: 'Basking Fury', color: '#ff8a3a', duration: 1, beneficial: true,
    mods: [mod('moveSpeed', 'more', 0.35), mod('attackSpeed', 'more', 0.35), mod('damage', 'more', 0.4),
      mod('damageTaken', 'more', 0.25)],
    bodyFx: { glow: '#ff8a3a', glowScale: 1.7, glowAlpha: 0.2 },
  },
  slippery: {
    screenCue: { motif: 'slippery', intensity: .88 },
    label: 'Slippery', color: '#bfe8ff', duration: 0.7,
    mods: [mod('traction', 'more', -0.85)],
  },
  // The OCEAN FLOOR underfoot: a GENTLE slow (milder than wading/swimming) plus a
  // moderate slip (less than ice) — the heavy, low-agency drift of walking the seabed.
  seabed: {
    visualResponse: contactFade,
    footing: { release: 0.16, group: 'waterDepth', priority: 3 },
    screenCue: { motif: 'seabed', intensity: 0.83 },
    label: 'Seabed', color: '#3a8aa8', duration: 0.5,
    mods: [mod('moveSpeed', 'more', -0.2), mod('traction', 'more', -0.5)],
  },
  concealed: {
    label: 'Concealed', color: '#4a6a3a', duration: 0.7,
    beneficial: true,
    // Underbrush hides you: enemies notice you at half the range.
    mods: [mod('detectability', 'more', -0.5)],
  },
  // Eldritch tentacle-field grip: a heavy clutch while you stand in it (the brief
  // HARD immobilize on entry is a short `stun` the terrain applies — moveSpeed
  // floors, so a true root needs the stun path). The field releases on exit. Timed hits use duration.
  barb_caught: { screenCue: { motif: 'barb_caught', intensity: 0.75 }, label: 'Caught on a Barb', color: '#ca8176', duration: .2, mods: [mod('moveSpeed', 'more', -.25)] },
  ensnared: {
    visualResponse: contactFade,
    footing: { release: 0 },
    screenCue: { motif: 'ensnared', intensity: 0.91 },
    label: 'Ensnared', color: '#7fce6a', duration: 0.7,
    mods: [mod('moveSpeed', 'more', -0.7), mod('attackSpeed', 'more', -0.2)],
  },
  /** THE CREEP FABRIC (engine/creep.ts): the membrane feeds its own — kinds
   *  grant these via CreepGrant faction filters, so the skin is territory
   *  the way grave-mist is (mistfed's pattern, grounded). Refresh/linger. */
  caulfed: {
    label: 'Caul-Fed', color: '#8a6ab0', duration: 1.6,
    beneficial: true,
    mods: [mod('damage', 'increased', 0.12), mod('lifeRegen', 'flat', 4)],
  },
  /** The caulflesh resents every other boot: a wet, sucking drag — terrain
   *  texture, deliberately shy of the ensnared clutch (the Caul should feel
   *  WRONG underfoot long before it feels unfair). */
  caulmired: {
    screenCue: { motif: 'caulmired', intensity: 0.79 },
    label: 'Caul-Mired', color: '#5a4468', duration: 1.2,
    mods: [mod('moveSpeed', 'more', -0.12)],
  },
  /** The blightgrowth (the Eldritch incursion's creep) keeps the same pair
   *  in its own sickly key. */
  blightfed: {
    label: 'Blight-Fed', color: '#7fce6a', duration: 1.6,
    beneficial: true,
    mods: [mod('damage', 'increased', 0.12), mod('lifeRegen', 'flat', 3)],
  },
  blightmired: {
    screenCue: { motif: 'blightmired', intensity: 0.8 },
    label: 'Blight-Mired', color: '#587a52', duration: 1.2,
    mods: [mod('moveSpeed', 'more', -0.1)],
  },

  // --- Pass II: Epoch & Crucible Stacking Shreds & Afflictions --------------
  armor_shred: {
    screenCue: { motif: 'armor_shred', intensity: .86 },
    ruptureFx: mechanicBurst('releaseStone'),
    label: 'Armor Shred', color: '#e6b47c', duration: 4,
    stacking: true, maxStacks: 20, independentStacks: true, modsPerStack: true,
    element: 'physical',
    description: 'Shreds 25 Armor per stack (up to 20 independently expiring stacks).',
    mods: [mod('armor', 'flat', -25)],
  },
  frailty: {
    screenCue: { motif: 'frailty', intensity: .86 },
    ruptureFx: mechanicBurst('releaseTorment'),
    label: 'Frailty', color: '#d9a4b8', duration: 4,
    stacking: true, maxStacks: 3, independentStacks: true, modsPerStack: true,
    powerInert: true,
    description: 'Reduces all damage dealt by 6% per stack (up to 3 independently expiring stacks).',
    mods: [mod('damage', 'more', -0.06)],
  },
  crit_vulnerability: {
    screenCue: { motif: 'crit_vulnerability', intensity: .86 },
    ruptureFx: mechanicBurst('releaseBlood'),
    label: 'Critical Vulnerability', color: '#ff9db0', duration: 4,
    stacking: true, maxStacks: 10, independentStacks: true, modsPerStack: true,
    powerInert: true,
    description: 'Adds +2% Critical Strike Chance to incoming hits per stack (up to 10 independently expiring stacks).',
    mods: [mod('critTakenBonus', 'flat', 0.02)],
  },
  time_rot: { screenCue: { motif: 'time_rot', intensity: .85 },
    ruptureFx: mechanicBurst('releaseRot'),
    label: 'Time Rot', color: '#cfa8ff', duration: 4,
    stacking: true, maxStacks: 12, independentStacks: true, modsPerStack: true,
    dotType: 'chaos', element: 'chaos',
    hitMagnitude: 0.12, baseline: { dps: 3, perLevel: 0.8 },
    description: 'Inflicts stacking Chaos damage over time while slowing attack and cast speed by 2% and increasing Chaos damage taken by 2% per stack (up to 12 stacks).',
    mods: [
      mod('attackSpeed', 'increased', -0.02),
      mod('castSpeed', 'increased', -0.02),
      mod('damageTaken', 'increased', 0.02, ['chaos']),
    ],
  },

  // --- Track A Pillar #4: Irons of the Telluric Compass (Dipolar Magnetism) ---
  boreal_pole: {
    screenCue: { motif: 'boreal_pole', intensity: 0.87 },
    label: 'Boreal Pole', color: '#7ab8ff', duration: 6,
    stacking: true, maxStacks: 3, modsPerStack: true,
    element: 'cold',
    description: 'Attracts Austral bodies and repels Boreal bodies. Stronger charges move bodies harder. Opposite bodies collapse on contact.',
    mods: [],
  },
  austral_pole: {
    screenCue: { motif: 'austral_pole', intensity: 0.89 },
    label: 'Austral Pole', color: '#ffaa58', duration: 6,
    stacking: true, maxStacks: 3, modsPerStack: true,
    element: 'lightning',
    description: 'Attracts Boreal bodies and repels Austral bodies. Reversing a pole deals Flux Dissonance to its bearer.',
    mods: [],
  },
  hoof_trampled: {
    screenCue: { motif: 'hoof_trampled', intensity: 0.87 },
    label: 'Hoof-Trampled', color: '#d8a45c', duration: 4.5,
    stacking: true, maxStacks: 2, modsPerStack: true,
    element: 'physical',
    description: 'Battered underfoot by ironshod hooves or howdah treads. Slowed, armor-dented, and exposed to heavier blows.',
    mods: [
      mod('moveSpeed', 'increased', -0.12),
      mod('armor', 'increased', -0.08),
      mod('damageTaken', 'increased', 0.06),
    ],
  },

  // --- Track A Pillar #6: Scales of the Syzygy (Eclipse Equilibrium) ---
  penumbra_marked: {
    screenCue: { motif: 'penumbra_marked', intensity: 0.92 },
    label: 'Penumbra Marked', color: '#e6b86a', duration: 5.5,
    stacking: true, maxStacks: 3, modsPerStack: true,
    element: 'chaos',
    description: 'Etched by a Lunar Crescent or Equinox Transit shadow. Elemental and Chaos resistances are pared away, leaving the victim exposed to Syzygy rebounds.',
    mods: [
      mod('fireRes', 'flat', -0.05),
      mod('coldRes', 'flat', -0.05),
      mod('lightningRes', 'flat', -0.05),
      mod('chaosRes', 'flat', -0.05),
      mod('damageTaken', 'increased', 0.05),
    ],
  },

  // --- Track A Pillar #7: Glasshouses of the Cultivar (Alchemical Arboriculture) ---
  cultivar_seeded: {
    screenCue: { motif: 'cultivar_seeded', intensity: 0.81 },
    label: 'Seeded', color: '#b6cf69', duration: 6,
    description: 'Carries a seed. Crossing a Cultivar tends its growth.',
  },
  spore_pollinated: {
    screenCue: { motif: 'spore_pollinated', intensity: 0.9 },
    label: 'Spore-Pollinated', color: '#9be06a', duration: 5,
    stacking: true, maxStacks: 3, modsPerStack: true, element: 'chaos',
    description: 'Each stack increases damage taken from Cultivar Arts by 2%.',
    mods: [mod('damageTaken', 'increased', 0.02, ['cultivar'])],
  },

  // --- Track A Pillar #8: Vessels of the Leyden-Aegis (Kinetic Catch & Re-Fire) ---
  aegis_sheared: {
    screenCue: { motif: 'aegis_sheared', intensity: 0.91 },
    label: 'Aegis-Sheared', color: '#6ce6ff', duration: 5.0,
    stacking: true, maxStacks: 3, modsPerStack: true,
    element: 'lightning',
    description: 'Kinetic momentum has been siphoned from this target by a Leyden-Aegis working. Attack and cast speed falter while all incoming damage bites deeper per stack.',
    mods: [
      mod('damageTaken', 'increased', 0.05),
      mod('attackSpeed', 'increased', -0.04),
      mod('castSpeed', 'increased', -0.04),
    ],
  },
};

export type { DamageType };

/** The caster-INDEPENDENT strength of a status at a level: the floor under
 *  hit-derived dps, and what a caster-less source (a ground effect, a zone
 *  modifier) applies. 0 for statuses that declare no baseline. */
export function baselineStatusDps(id: string, level: number): number {
  const b = STATUS_DEFS[id]?.baseline;
  return b ? b.dps + b.perLevel * Math.max(0, level - 1) : 0;
}

// Register a generated `apply_<id>` CHANCE stat for every status, mirroring
// the generated convert_<from>_<to> family: any modifier source — support
// gem, passive node, future affix — can grant "chance to apply <status> on
// hit" through the ordinary stat engine. Registered here (not stats.ts) so
// the stat family always matches the status registry, with no import cycle.
//
// `damageVs_<id>` is its attacker-side sibling: increased damage PER STACK
// of <status> already riding the victim ("8% increased damage per poison
// stack on the target" is one flat modifier). Bounded by each status's own
// stack cap — the anti-runaway golden rule comes free with the registry.
for (const [id, def] of Object.entries(STATUS_DEFS)) {
  STAT_DEFS['apply_' + id] = {
    label: `Chance to apply ${def.label}`, base: 0, min: 0, max: 1, percent: true,
  };
  // THE WET RIDER (THE SCALD KIT K2 — Boiling Point): apply_<id>'s
  // water-conditional twin — "chance to apply <status> on hit to WET
  // targets" (Actor.isWet: wading / swimming / soaked / rain-wet). Rolled
  // at the same resolveHit sweep as apply_ (world.ts — the two families
  // merge in STATUS_IDS order, so an un-wet target and an un-armed sheet
  // walk the RNG stream exactly as before); generic over every status,
  // since "chill wet targets" is as honest a gem as "scald them".
  STAT_DEFS['applyWet_' + id] = {
    label: `Chance to apply ${def.label} to wet targets`, base: 0, min: 0, max: 1, percent: true,
  };
  STAT_DEFS['damageVs_' + id] = {
    label: `Damage vs ${def.label} (per stack)`, base: 0, percent: true,
  };
  // MINION CARRY — the owner-side sibling of apply_<id>: "your MINIONS have
  // X% chance to apply <status> on hit". Queried on the OWNER with the summon
  // skill's tags at summon time and transferred onto the minion's own
  // apply_<id> (world.summonMinion), so gems, passives and vocation nodes can
  // arm whole armies with any status through the ordinary stat engine.
  STAT_DEFS['minionApply_' + id] = {
    label: `Minions: Chance to apply ${def.label}`, base: 0, min: 0, max: 1, percent: true,
  };
  // POP POWER — pop-bearing statuses only: scales the fraction of remaining
  // DoT a reapplication detonates ("50% increased Hemorrhage pop" is one mod).
  if (def.pop) {
    STAT_DEFS['popPower_' + id] = {
      label: `${def.label} Pop Damage`, base: 0, percent: true,
    };
  }
  // DOT LEECH — per ticking family: "5% of bleed damage leeched as life"
  // is one modifier on this generated stat, stamped at application and
  // paid to the APPLIER as the affliction ticks.
  if (def.dotType) {
    STAT_DEFS['dotLeech_' + id] = {
      label: `${def.label} Damage Leeched as Life`, base: 0, min: 0, max: 0.5, percent: true,
    };
  }
}

export interface ActiveStatus {
  /** Time already paid for by a Fevered Clause press, consumed by the native tick. */
  advance?: number;
  /** The recipient's current life and accepted span at application or replacement. */
  visualBasis?: { life: number; duration: number };
  /** Resolved cosmetic level from a host. Remote statuses carry no simulated DPS. */
  visualStep?: number;
  /** Signed number of accepted inputs. The sign is the last physical side. */
  breakaway?: number;
  /** Originating ability for independently attributed periodic recovery. */
  skillId?: string;
  /** Application-owned presentation; the ailment ID and behavior stay intact. */
  visual?: string;
  /** Transferred wounds cannot circulate repeatedly between attractors. */
  gathered?: true;
  /** Duration of the current application for its countdown icon. */
  statusDuration?: number;
  /** False only on a remote status without a supplied clock. */
  remainingKnown?: boolean;
  /** Independent application lane, scoped to the originating actor/skill. */
  sourceKey?: string;
  /** A bank explicitly reserved for its source's finisher. Expiry still applies. */
  holdDischarge?: boolean;
  /** Render-only wire hint for generic untyped DoTs (client DPS stays zero). */
  screenDot?: true;
  /** Read-only on peers. Never supplies a damage payload or enables a release. */
  screenArmed?: true;
  /** Defined only on a continuous contact, full at 1, fading towards 0. */
  footing?: number;
  /** Most recent application ceiling, when a modifier changes the base cap. */
  visualStackCap?: number;
  /** CATALYTIC VENOM (statusAmplifyOnCrit): initial DPS floor used to cap crit mutation at 2x baseline. */
  origDps?: number;
  /** Aura-bound wound: separate from lasting ailments and removed with its field. */
  challengeField?: number;
  id: string;
  remaining: number;
  stacks: number;
  /** Remaining time of each independently expiring application. */
  stackTimes?: number[];
  /** DoT damage per second per stack (locked in at application time). */
  dps: number;
  /** True when this damaging ailment critically afflicted at application (`dotCrit`). */
  crit?: boolean;
  /** THE POWER LANE (2026-07-21, "scale ALL ailments"): the applier's ailment
   *  potency (statusMagnitude) for NON-damaging statuses — multiplies the
   *  StatusDef.mods values as they fold onto the victim's sheet (a 30%-
   *  stronger shock takes 30% more; a deeper chill slows harder). DoT
   *  statuses carry their potency in `dps` instead and keep power 1 — one
   *  crank, never double-dipped. Strongest application wins on refresh. */
  power?: number;
  sourceName: string;
  /** Spreads to the victim's nearby allies if it dies while afflicted. */
  propagates?: boolean;
  /** Art that supplied a successful propagation roll. Distinct from damage credit. */
  propagationArt?: string;
  /** A separately granted terminal payload on a hit-discharge status. */
  ruptureFuse?: true;
  /** Unspent damage, released according to the status's trigger. */
  rupture?: number;
  ruptureType?: DamageType;
  /** Application-time area radius; legacy/manual statuses retain 90. */
  ruptureRadius?: number;
  /** WEAK SPOT band on the victim's health bar, as fractions of max life
   *  (stamped at application from StatusDef.weakSpot). */
  window?: { lo: number; hi: number };
  /** THE BAND WATERMARK (fill-polarity survival meters — the scorch bar):
   *  the stack count World.syncSurvivalBands last WROTE for this status.
   *  The absorb law reads it to tell foreign stacks (a combat scorch
   *  landed by another hand — those climb the bar) from the sync's own
   *  quantized read (which must simply follow the bar down as it bleeds).
   *  Never set on ordinary combat statuses; transient like every status. */
  bandStacks?: number;
  /** BRAND ZAP clock (StatusDef.zapNearby): world time of the next lash. */
  zapAt?: number;
  /** MADNESS clock (StatusDef.lashOut): world time of the next strike. */
  lashAt?: number;
  /** The status's FULL span, stamped at application — dpsCurve's clock. */
  total?: number;
  /** The APPLIER's actor id (stamped where the world applies statuses) —
   *  brood hatchlings and future caster-attributed clauses read it. */
  casterId?: number;
  /** BROOD clause riding this affliction (BroodSpec, stamped from the
   *  applying skill's graft) + the tick-damage accumulated toward the
   *  next hatch roll (fed by Actor.updateTimers, spent by the world). */
  brood?: {
    sourceArt?: string; monsterId: string; perDamage: number; duration: number; max: number;
    ppm?: number; expiryChance?: number; lastAt?: number; dryTicks?: number;
  };
  broodAcc?: number;
  /** Carry-forward DoT DPS for buildup transitions (Pallid Touch faintness -> swoon). */
  buildupDps?: number;
  /** Tormentor's Glee stochastic back-load multiplier & 0.5s beat accumulator. */
  tormentBackload?: number;
  tormentAcc?: number;
  /** Final Bloom DoT-kill corpse detonation chance & base flat Fire damage. */
  finalBloomChance?: number;
  finalBloomFlat?: number;
  /** Hallowed Flames stored Chaos burst on Fire-Spell consumption. */
  hallowedBurst?: number;
  /** Candied Scent voluntary walk-toward check & lure timers. */
  scentCheckAt?: number;
  scentLureUntil?: number;
  /** True when applied by a curse-tagged Art (so Grim Sentence & Witchfire Leash recognize all Curse statuses). */
  fromCurse?: boolean;
  /** DOT LEECH fraction stamped at application (the applier's
   *  dotLeech_<id> stat) + ticks banked toward the applier's healing. */
  leech?: number;
  leechAcc?: number;
  /** POP-ON-REAPPLY (StatusDef.pop): burst damage banked by a reapplication —
   *  paid out INSTANTLY by the next DoT tick through the ordinary typed
   *  pipeline (mitigation discipline, DoT text, kill handling all standard). */
  popAcc?: number;
  /** THE BANK (StatusDef.bank): the strongest single AUTHORED application
   *  that fed this instance — the cap's ruler (capMul × this). */
  bankPeak?: number;
  /** THE BANK READ: the worn fraction 0..1 (bankFracOf), restamped wherever
   *  the bank moves (application, rupture) — the renderer's and the wire's
   *  one derived scalar; clients carry it verbatim. */
  bankFrac?: number;
}

/** A living harmful status qualifies its bearer for afflicted-target effects. */
export function activeAffliction(s: ActiveStatus): boolean {
  const def = STATUS_DEFS[s.id];
  return !!def && !def.beneficial && s.stacks > 0 && s.remaining > 0;
}

/** Wildcard ailment transfers carry harmful portable statuses. An explicit list can include a blessing. */
export function transferableStatus(s: ActiveStatus, ids?: readonly string[]): boolean {
  if (s.challengeField !== undefined || s.stacks <= 0 || s.remaining <= 0 || !STATUS_DEFS[s.id]) return false;
  return ids ? ids.includes(s.id) : activeAffliction(s);
}

/** A granted fuse and a lodged bank can coexist on the same bearer. */
export function isLodgedBank(s: ActiveStatus): boolean {
  return !s.ruptureFuse && !!STATUS_DEFS[s.id]?.dischargeOnHit;
}

export function releasesOnEnd(s: ActiveStatus, event: 'death' | 'expiry'): boolean {
  return (s.rupture ?? 0) > 0 && (STATUS_DEFS[s.id]?.ruptureOnEnd?.includes(event) ?? !isLodgedBank(s));
}

/** One radius read for the rupture hit test and its armed/detonating cues. */
export function statusRuptureRadius(s: Pick<ActiveStatus, 'ruptureRadius'>): number {
  return s.ruptureRadius ?? 90;
}
