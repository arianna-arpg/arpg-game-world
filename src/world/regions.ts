// ---------------------------------------------------------------------------
// REGION KINDS — the unified, data-driven "what is this ground/space, and what
// does being in it DO" registry. The Phase-3 spine.
//
// Before this, three things were hardcoded: the terrain-status switch
// (updateTerrainEffects), the GROUND_KINDS list, and the binary walk mask. They
// all collapse into ONE open registry of RegionKind rows. Each row is pure DATA:
//   • collision policy  — walkable? blocks at the boundary, or enter-then-resolve?
//   • boundary policy    — what happens when a MOVE enters it (void → fall)
//   • standing effect    — a per-tick status / survival drain / speed scale
//   • enter effect       — a once-on-entry status and local material cue
//   • visual             — a purely-graphical region needs NO behaviour
//   • escape-hatch hooks — onEnter/onStand/onExit for arbitrary future behaviour
//
// So void-damage, underwater-breath, an environmental slow, and a visual-only
// shimmer are all just ROWS here — and the example future mechanics (a knockback-
// collision support, a void-fall-respawn, a flicker teleport, env effects) plug
// into the same seams (procs, RecoveryPolicy, DisplacementPolicy) without engine
// surgery. Adding a kind = registerRegion(...), never an engine edit.
//
// Pure data + types: imports only TYPES (Actor/World) for the optional handler
// signatures, so it stays a leaf with no runtime cycle (mirrors traits/biomes).
// ---------------------------------------------------------------------------

import type { Actor } from '../engine/actor';
import { worldMoment } from '../data/worldMoments';
import type { World } from '../engine/world';
import type { DamageType } from '../engine/stats';
import { scorchErosionAt } from '../engine/status';

/** How much a recovery/collision outcome hurts. */
export interface DamageSpec {
  /** Flat amount, OR a fraction of the victim's max life. */
  amount: number;
  pctMaxLife?: number;
  type: DamageType;
  /** May this damage kill (a fatal fall flows into the normal death path)? */
  canKill?: boolean;
}

/** What happens when an actor LEAVES the survivable region (enters a non-blocking
 *  non-walkable region like void). A discriminated union, resolved by `kind`.
 *  `block` is the Phase-2 default (confine at the boundary). NO literal "void rule"
 *  exists anywhere — void is just a RegionKind whose boundaryPolicy is `fall`. */
export type RecoveryPolicy =
  | { kind: 'block' }
  | { kind: 'eject'; to: 'edge'; damage?: DamageSpec }
  | { kind: 'fall'; to: 'edge' | 'lastNode'; damage?: DamageSpec }
  | { kind: 'instakill' }
  | { kind: 'teleport'; to: 'lastNode' | 'waypoint' }
  // THE EDGE IS A DOOR: stepping off standing cloud IS the fall — the world
  // below catches you (the vertical fabrics' proportional skyfall; the sky
  // keeps whatever else steps off). Wings, levitation and airborne moves
  // (dash/leap) never trigger it. Ends every detached-island hard-lock: any
  // edge, anywhere, is always a way down.
  | { kind: 'skyfall' }
  // THE PIT IS A DOOR (the pitfall fabric, engine/pitfall.ts): losing the
  // floor over a chasm DROPS you one stratum — the pit's own underzone mints
  // deterministically (the strata fabric's ladder) and the world continues
  // below: the player rides the chasm_fall traversal down and climbs back
  // out at the very rim; ally seats scramble; a hostile SHOVED past the lip
  // is swallowed — killed with full credit to whoever shoved it (the
  // knockback payoff), loot left at the rim. Wings, levitation, airborne
  // moves, and bodies whose HABITAT is the pit never fall. `damage` is the
  // landing toll (never lethal for players — applyEnvDamage floors at 1
  // unless canKill).
  | { kind: 'descend'; damage?: DamageSpec };

/** Per-DISPLACEMENT override so no movement ability is ever boxed in by the
 *  walkability model. A flicker teleport / wall-phase / future "insane mechanic"
 *  declares which confinements it ignores. Default {} = full confinement (today). */
export interface DisplacementPolicy {
  /** Pass through walls / region boundaries (don't confine to walkable). */
  ignoreConfine?: boolean;
  /** Cross a fall region (void) without triggering its boundary policy. */
  ignoreFall?: boolean;
  /** Ignore standing hazards/effects during the move. */
  ignoreHazard?: boolean;
}

/** What clampPos can OPTIONALLY report about a move that was arrested — the seam
 *  the collision-proc (knockback-collision support) reads. Opt-in: omit `out` and
 *  clampPos costs exactly what it did before. */
export interface CollisionResult {
  hit: 'none' | 'bounds' | 'wall' | 'void' | 'entity';
  at: { x: number; y: number };
  /** Outward normal from the blocker (for impact direction), when known. */
  normal?: { x: number; y: number };
  /** The region kind / doodad kind that stopped the move. */
  blockedKind?: string;
}

/** A purely-graphical region's render hint (consumed by a generic renderer pass). */
export interface RegionVisualSpec {
  fill: string;
  /** 0..1 opacity of the wash. */
  alpha?: number;
  /** A gentle animated shimmer/pulse (renderer interprets). 'prism' walks
   *  the fill's hue around the whole spectrum, phase-offset per cell — the
   *  rainbow-span grammar (the declared fill becomes the fallback only).
   *  'souls' is the LIVING WATER (the River of Souls): the deep's fill
   *  breathes slow, and the renderer drifts pale under-surface FIGURES —
   *  faces, reaching hands, long streaks — through the covered cells
   *  (alive, on the very precipice of death). 'broil' is THE BROIL LAW's
   *  permanent face (the lake's refused deep, engine/lake.ts): the wash
   *  simmers and the renderer's lake pass (render/vis/lakeLayer.ts) draws
   *  the geyser fabric's OWN roil — the same drawn word a vent wears for
   *  two seconds before it bursts, worn here forever — on a seat lattice
   *  read off the SAME regionAt cells movement refuses (drawn == tested). */
  animate?: 'shimmer' | 'pulse' | 'drift' | 'prism' | 'souls' | 'broil' | 'whitecaps';
  /** BOUNDARY EDGE: painted on every side facing walkable ground so the
   *  region's rim READS at a glance — a flesh wall's pale membrane, the
   *  mycelium's luminous weave. Bakes with the ground chunks; `width` in
   *  world units (default 4). Without it a visual-region wall can sit in
   *  the same tones as its biome's floor and swallow the boundary. */
  edge?: { color: string; width?: number };
  /** DRESSED-STONE coursework (running-bond masonry) over the wall fill —
   *  the built-structure read. A flag, not an id compare: any future
   *  fortification region opts in with one word. */
  masonry?: boolean;
  /** ORGANIC FOLIAGE over the wall fill — seeded leaf clumps + sprig curls
   *  in the wall's own shade ramp, so a LIVING wall (the jungle's verdure)
   *  reads as packed vegetation instead of flat paint. Masonry's green
   *  sibling: a flag, not an id compare. */
  foliage?: boolean;
  /** EYES grown into the wall mass — the baker lays seeded SOCKETS (rims,
   *  sclera, lid creases) in the wall's own ramp, and the live wallEyes
   *  pass gives them drearily SEEKING pupils (render/vis/wallEyes.ts; one
   *  geometry, two halves). Foliage's watching sibling: a flag, not an id
   *  compare — any wall that should look back opts in with one word. */
  eyes?: boolean;
  /** A WINDOW to whatever renders BENEATH the ground layer: the baker CLEARS
   *  these cells instead of filling them, so the understory (the zone far
   *  below a cloud shelf, a starfield, the frame backdrop) shows through the
   *  hole. `fill` becomes the no-understory fallback tint only; the `edge`
   *  rim still bakes — a cloud lip around every gap. */
  window?: boolean;
  /** THE STEPPED WAY (tier-link rows): the cell bakes carved stair TREADS —
   *  world-aligned riser/tread lines laid perpendicular to the ascent (the
   *  baker derives the uphill direction from the neighboring floors' tier
   *  elevations; a flat span falls back to its own long axis, which turns
   *  the same flag into bridge PLANKS), plus shaded flank rails where the
   *  way is cut through higher rock. Colors ramp from `fill` — the stair is
   *  the ground's own stone, worked. `spacing` in world units (default 10). */
  steps?: boolean | { spacing?: number };
  /** THE CLIFF READ (elevated tier rows, opt-in): rims facing LOWER floors
   *  bake an elevation shadow onto the ground below plus a crevice line —
   *  the height read from the valley — and the boundary `edge` learns tier
   *  honesty: sides meeting a floor that includes this row's own tier
   *  (ramps, spans, a same-height bench) sit FLUSH instead of ringing every
   *  junction. Opt-in because covered layers (bored galleries, ducts) must
   *  keep their surface faces unbroken — a shadow would leak the secret. */
  cliff?: boolean;
  /** THE BLOT BAKE (walkable visual rows, opt-in): the row's component
   *  reads as ground SUNK INTO the land instead of a stamped plate — the
   *  under-tier well mouths. Interior cells fill solid; sides facing other
   *  ground trade the ruler-straight rim for seeded blobs straddling the
   *  boundary plus a few stain speckles thrown just past it, so the patch
   *  tessellates into the surrounding wash. Pure bake dressing: the cells
   *  the engine tests are untouched, and the covered area never recedes
   *  more than a rag's width from the tested truth. */
  blot?: boolean;
}

/** A once-on-enter status (bog poison, tentacle stun). amount scales with zone
 *  level via amountPerLevel so the migration reproduces today's numbers exactly. */
export interface RegionEnterStatus {
  id: string;
  amount?: number;
  amountPerLevel?: number;
  duration: number;
}

/** A region row's DOUSE lane (RegionKind.douses): the ground as CURE.
 *  Statuses shed while you stand in it — the wet inverse of the swelter
 *  bake, read by World's region sweep (shedding) and by the ambient
 *  accrual loops (suppression: doused ground never bakes what it strips). */
export interface DouseSpec {
  /** Optional material available for authored recovery events. Combat water stays quiet by default. */
  showRecoveryArt?: boolean;
  quenchArt?: import('../data/quenchArt').QuenchForm;
  /** Status ids this ground strips (one stack from each per beat). */
  statuses: string[];
  /** Seconds per shed beat (DOUSE_CFG.every when unset). */
  every?: number;
  /** Optional text for rows without a visual when a listed status fully lifts. */
  text?: string;
  /** Text tint (DOUSE_CFG.color when unset). */
  color?: string;
}

/** Douse-lane defaults (the per-row fields override). */
export const DOUSE_CFG = {
  /** Seconds per shed beat when a row names none — brisk on purpose: refuge
   *  should feel decisive (8 scorch stacks gone in ~2.5s of wading). */
  every: 0.3,
  /** Default float tint: cool water-blue. */
  color: '#7ad4f0',
} as const;

export interface RegionKind {
  id: string;
  /** Does NORMAL movement stay inside walkable cells (i.e. is THIS cell standable)? */
  walkable: boolean;
  /** When !walkable: confine at the boundary (wall) vs let a move ENTER then resolve
   *  via boundaryPolicy (void). Ignored when walkable. */
  blocks: boolean;
  /** Outcome when a move enters a non-blocking non-walkable region (void → fall). */
  boundaryPolicy?: RecoveryPolicy;
  /** applyStatus source label, to reproduce today's "the mud" / "the bog" text. */
  label?: string;
  /** Per-tick status while standing in (mud→mired, water→wading). */
  standStatus?: string;
  /** Depth-aware variant (water deep → swimming). */
  standStatusDeep?: string;
  /** Once-on-enter status (bog→poison, tentacle_field→stun). */
  enterStatus?: RegionEnterStatus;
  /** Contact material at the feet of the actor who entered. */
  enterCue?: { fx: string; color: string };
  /** Legacy rows retain their contact tint. */
  enterText?: { text: string; color: string };
  /** Drains a survival resource while standing in (deep_water → breath). */
  survival?: { resource: string; drain: number };
  /** DOUSE (refuge as data): standing in this ground SHEDS the listed
   *  statuses — one stack from each per `every` seconds (DOUSE_CFG.every
   *  when unset), sheet kept honest per shed, `text` floating once when a
   *  status fully lifts. The heat loop honors it in reverse: ground that
   *  douses a status also refuses to BAKE it while you stand there (water
   *  is true refuge from the sun, not a slower tug-of-war). Insurance
   *  gates it like every other ground effect — a flier skimming the pool
   *  is not wet. Any row may wear one: the water family strips sunscorch
   *  today; a snowmelt spring could strip burn tomorrow. */
  douses?: DouseSpec;
  /** TERRAIN DAMAGE: typed dps while standing in (lava). Applied through
   *  the victim's RESISTANCE only — never armor/evasion (terrain doesn't
   *  swing) — so capping the matching res IS the build answer. The
   *  insured walk free: fliers, bodies whose habitat IS this ground, and
   *  MonsterDef.immuneGround bearers (the magma bestiary swims its own
   *  melt). dps + dpsPerLevel × zone level. */
  standDamage?: { dps: number; dpsPerLevel?: number; type: DamageType };
  /** Direct move-speed multiplier while standing in (for kinds that don't use a
   *  status). Existing grounds keep using statuses; this is for new kinds. */
  moveScale?: number;
  /** TRAVEL PREFERENCE (the wayfaring fabric): how much a pathing mind pays to
   *  cross a cell of this ground, as a multiplier of plain floor (1 = neutral,
   *  >1 = detoured around in proportion, <1 = actively sought — roads pull).
   *  DETERRENCE, never a wall: a finite cost means a mind still wades a thin
   *  lava band when the detour is longer than the pain. Omit and the cost is
   *  DERIVED from the row's own declared effects (regionPathCost: standDamage /
   *  enterStatus / survival / moveScale — future hazard rows are priced safely
   *  by default). Per-ACTOR modulation lives on the profile, not here: the
   *  terrain-damage insurance (fliers, habitat, immuneGround) neutralizes a
   *  kind's cost, and MonsterDef.pathCosts overrides it outright (a magma worm
   *  relishes the melt at 0.5). Non-walkable kinds never need this — the mask
   *  already refuses them. */
  pathCost?: number;
  /** THE GROUND-CLASS AXIS (the causeway law — World.groundAt): what LAID this
   *  surface. 'built' = construction — pavement, plank decking, worked floor:
   *  at a doodad-ground overlap a built disc beats ANY natural disc covering
   *  the same spot (a road spanning a hazard is SAFE — pavement is never
   *  lethal), except deposits wearing `overruns`. Default 'ground' — the
   *  land's own surfaces. Deliberately LEFT 'ground': hardpan/softsand (the
   *  desert's own going — wind-made, never laid), ashfield/scree_wake (a
   *  front's wake), ice (frozen water), and the tier-fabric ways
   *  (tier_ramp/tor_mouth/culvert_well/sewer_duct/peak_ramp_*: carved
   *  crossings the tier fabric owns — never doodad-sensed, and a cut stair
   *  is worked land, not pavement over it). */
  laid?: 'ground' | 'built';
  /** THE SEVERITY LADDER (nature vs nature — World.groundAt): among covering
   *  natural discs the WORST authored number speaks — the dark bog outranks
   *  the mud at its fringe, the melt outranks them all. Documented bands
   *  (author new rows onto them unless the design says otherwise):
   *    0 (default) texture — brush/reeds/web and every unranked row: reports
   *      only when nothing worse covers;
   *    10 deposits — mud/sand (the overruns pair);
   *    20 the wet seat — the `water` row's own number, read by groundAt's
   *      water return: a resolved ground winner outranks standing water
   *      only STRICTLY above this (tide_pool sits here too — a pool ties
   *      the water, and the tie goes to the water);
   *    30 the mire class — bog/swamp/ice/tentacle_field/brine_sink;
   *    40 the lethal class — lava, chyme.
   *  Ties keep the FIRST-sensed disc (stability — document, don't reorder). */
  severity?: number;
  /** THE OVERRUNS EXCEPTION (deposits on construction — World.groundAt): this
   *  natural kind may sit ON a built surface — mud splashed on a road still
   *  reads as mud. The VALIDATE NET (registerRegion) refuses the flag on any
   *  row carrying terrain damage, an enter sting, or a survival drain: harm
   *  never rides pavement, by construction. */
  overruns?: true;
  /** Pure-graphical region — no gameplay effect at all. */
  visualOnly?: boolean;
  visual?: RegionVisualSpec;
  /** Material exposed as a collapse field tears through to this region. */
  collapseMaterial?: 'vapor';
  /** Data-driven crossing exception: which displacements may pass despite !walkable
   *  (a bridge, a teleport). Replaces the hardcoded chasm/bridge branch. */
  crossableBy?: (disp: DisplacementPolicy) => boolean;
  /** Escape-hatch handlers for ARBITRARY behaviour the declarative fields can't
   *  express — the open door for future "insane mechanics" (type-only World use). */
  onEnter?: (actor: Actor, world: World) => void;
  onStand?: (actor: Actor, world: World, dt: number) => void;
  onExit?: (actor: Actor, world: World) => void;
  /** Cells of this kind STOP projectiles (swept per sub-cell step). Default FALSE
   *  = a CHASM-LIKE: bodies can't cross but shots sail over (void/chasm/water/
   *  ledges). TRUE WALLS opt in — rampart masonry plus wall/flesh_wall/
   *  fungal_wall: an arrow has no business flying through a rock face. */
  blocksShot?: boolean;
  /** Cells of this kind block AI LINE OF SIGHT (ray-marched). Default FALSE (a
   *  chasm-like: you see across the pit). The true walls above opt in; parapet/
   *  window stay see-through — the arrow-slit: a wall you can shoot and see
   *  through but never walk through. */
  blocksSight?: boolean;
  /** THE TIER FABRIC (engine/tiers.ts): this region is FLOOR on the zone's
   *  k-th walkable layer (1 = the classic second layer; higher = the
   *  switchback terraces stacked toward a summit, up to MAX_TIER stories).
   *  Composes with `walkable` (the tier-0 truth): {walkable:false, tier:1}
   *  = a butte top / a duct under a building — wall to one layer, ground to
   *  the other; {walkable:true, tier:1} = a bridge deck / a duct under the
   *  street — one cell, two floors. A tier-k row is a TRUE WALL to every
   *  story below it and open air to every story above. */
  tier?: number;
  /** A CROSSING between two tiers (ramps, stairwell wells, culverts):
   *  floor on BOTH tiers of its span; a body stepping off it toward ground
   *  only the other end owns FLIPS its tier (resolveTierCrossing). Implies
   *  tier. The span defaults by derivation — a walkable link touches the
   *  ground floor ([0, tier]), an elevated one joins the story below
   *  ([tier-1, tier]) — so only exotic crossings need `linkTiers`. */
  tierLink?: boolean;
  /** Explicit link span override ([lo, hi]) for crossings whose derivation
   *  would lie (a future two-story ladder skipping a floor). */
  linkTiers?: [number, number];
  /** THE HANGING WALL (engine/storeys.ts — THE STOREY FABRIC): this cell is
   *  a WALL to every story at or above k and whatever its other fields say
   *  to the stories beneath — a guest room's partition standing on the
   *  common room's open floor. Movement needs no new read (a row without a
   *  `tier` is already no floor to story k); sight and shots read it at
   *  the ray's own height (THE ELEVATION LAW), so a story-1 eye stops at it
   *  while the street-level eye under it sees clean across the room. */
  hangingFrom?: number;
  /** What the SECOND layer looks like where a covered zone reveals it (the
   *  sewer view): drawn live by the tier veil for the local under-player.
   *  Open-exposure rows skip it — their ordinary visual serves both reads. */
  tierVisual?: { fill: string; edge?: string };
  /** SURFACE MOTION FX: bodies moving through this ground spawn the named
   *  transient (renderer motion-FX system) — water's wake rings today; a
   *  future tar could ripple with one word. Data, never an id compare in
   *  draw code. */
  surfaceWake?: 'ripple';
  /** SURFACE REFLECTION: bodies standing on this ground draw a faded flipped
   *  ghost beneath them (the frozen mirror). */
  surfaceMirror?: boolean;
  /** CONJURABLE: walkable cloud may be CALLED INTO BEING over this kind
   *  (World.conjureCloud — the flux fabric's second half). A data flag on
   *  void kinds, never an id list in engine code: the open sky takes a
   *  conjured bridge; a rock wall does not. */
  conjurable?: boolean;
}

/** A generic ENVIRONMENTAL-SURVIVAL meter (breath today; heat/cold/corruption
 *  later). A RegionKind.survival drains it while you stand in; out of it you take
 *  underflow damage. Lives on Actor.survival as a Map (NOT a hardcoded field). */
export interface SurvivalResourceDef {
  id: string;
  label: string;
  max: number;
  /** Regen per second while NOT being drained. */
  regen: number;
  /** While empty, lose this fraction of MAX life per second (drowning) — the STARTING
   *  rate. If underflowRampTo/Secs are set, the rate RAMPS from here up to underflowRampTo
   *  over underflowRampSecs of continuous underflow (the dread of staying down too long). */
  underflowPctLifePerSec: number;
  /** Peak per-sec %max-life damage the underflow ramps to (omit = no ramp, flat rate). */
  underflowRampTo?: number;
  /** Seconds of continuous underflow to reach underflowRampTo (omit = no ramp). */
  underflowRampSecs?: number;
  /** Body motion during actual underflow damage. Legacy rows get the pulse shape. */
  distress?: { shape: 'bubbles' | 'claws' | 'current' | 'pulse'; color?: string };
  /** Legacy presentation fields. Existing rows may still supply their tint. */
  underflowText?: string;
  underflowTextColor?: string;
  /** HUD meter fill colour (the readout loops this table, so a new resource draws
   *  for free — just add a row + a colour). */
  color: string;
  /** THE EASE LAW's per-row ceiling: stacked `survivalEase_<id>` stat grants
   *  (see survivalEaseStat) never slow this meter's drain past this fraction
   *  (default SURVIVAL_EASE_CAP) — a survival clock may be slowed, never
   *  stopped. */
  easeCap?: number;
  /** THE SURVIVAL VEIL (renderer.drawSurvivalVignette): the screen wash this
   *  meter wears as it drains — breath's asphyxiation blue is the debut.
   *  Omit = no veil; a spec-less row draws nothing (absent == identical). */
  vignette?: SurvivalVignetteSpec;
  /** THE POLARITY (the scorch bar's law — absent = 'drain', every older row
   *  byte-identical): a 'fill' row RISES toward its bad end. The grammar
   *  mirrors: sources FEED it (World.feedSurvival — the ease law slows the
   *  RISE), `regen` is the out-of-source DECAY back toward empty, and
   *  `vignette.startFrac` reads as the fraction the veil engages ABOVE.
   *  A FILL ROW NEVER COOKS (her fourth-walk ruling, the scorch law): its
   *  bad end is a worn STATE — the `bands` — and a progressive price the
   *  bands carry, never a life tick; the underflow* family is DRAIN-row
   *  grammar (a timer into drowning) and is inert on a fill row (validated
   *  at boot so the contradiction can never ship quietly). THE COMPOSITION
   *  LAW: the bars multiply (scorch by day, the light meter by night under a
   *  Gloaming) and each keeps its own texture — a future fill row brings a
   *  NEW consequence, never a clone. Empty is the healthy state; the HUD
   *  hides an empty fill bar the way it hides a full drain bar. */
  polarity?: 'drain' | 'fill';
  /** THE BAND LAW (fill rows): statuses WORN AS derived windows of the
   *  meter itself, so every standing consumer of the status — douse lists,
   *  per-stack mods, damageVs_* lanes — keeps its meaning while the bar
   *  becomes the one truth. World.syncSurvivalBands manages them directly
   *  (never via applyStatus, so a def's buildup ladder stays the law for
   *  stacks earned OUTSIDE the bar); the douse beat bleeds the METER one
   *  unit per beat on carriers instead of shedding the derived status. */
  bands?: SurvivalBandRow[];
  /** Exact severity on inspection of the environmental meter. The
   *  readout follows the live value. Scorch shows the fire-res erosion its
   *  worn band strips ('−20% fire res'), read off the SAME def the sheet
   *  wears (scorchErosionAt — drawn == tested). Empty string = label only. */
  readout?: (value: number) => string;
}

/** One worn band of a fill-polarity survival meter (SurvivalResourceDef.bands). */
export interface SurvivalBandRow {
  /** The status this band wears (a StatusDef id). */
  status: string;
  /** Meter value at which the band engages (worn while value ≥ from − ε). */
  from: number;
  /** Stacking band: worn stacks = floor(meter value), clamped by the status
   *  def's own maxStacks — the meter's quantized read, so per-stack mods
   *  (sunscorch's fire-res erosion) ride the bar exactly as they rode the
   *  old stack ladder. */
  stacksPerUnit?: boolean;
}

/** The fill-polarity meter a banded status belongs to, if any (memoized off
 *  the registry): the douse loop and the ambient heat lanes route a banded
 *  status's relief into its METER on carriers — one law, no id literals. */
let bandMeterMemo: Map<string, SurvivalResourceDef> | null = null;
export function survivalBandMeter(statusId: string): SurvivalResourceDef | undefined {
  if (!bandMeterMemo) {
    bandMeterMemo = new Map();
    for (const def of Object.values(SURVIVAL_RESOURCES)) {
      for (const b of def.bands ?? []) bandMeterMemo.set(b.status, def);
    }
  }
  return bandMeterMemo.get(statusId);
}

/** THE SURVIVAL VEIL's row half — IDENTITY only (colours, the engagement
 *  line, the peak depth). The shared grammar — closing-in geometry, the
 *  last-gasp squeeze, the underflow deepening — is global in
 *  VIS_CFG.survivalVignette, so a new meter buys the whole effect with one
 *  spec here (the scorch bar's warm-red spent the reserved seat; a future
 *  cold bar buys it the same way — for a fill-polarity row `startFrac` is
 *  the fraction the veil engages ABOVE, and the wash deepens toward FULL).
 *  THE SEVERITY WASH (fill rows): the squeeze and the ramp flush are the
 *  DYING grammar of a drain row — a fill row never cooks, so its veil is
 *  steady: alpha and reach by meter fraction alone, the colour deepening
 *  with the bar (the wash's depth IS the severity read;
 *  renderer.drawSurvivalVignette keys this on polarity).
 *  Screen-anchored BY LAW: like every status overlay it
 *  happens TO the player (the anchored sky's explicit exemption,
 *  `veil.anchor: 'view'`) — never a place in the world. */
export interface SurvivalVignetteSpec {
  /** The wash's leading band (the colour the screen "turns"). Hex. */
  mid: string;
  /** The pooled screen-corner rim — the deep end of the wash. Hex. */
  edge: string;
  /** The flush the last-gasp squeeze (and the underflow ramp) lends both —
   *  breath's pale oxygen-starved cyan. Hex. Drain-row grammar: a fill
   *  row's severity wash never flushes, so it may omit it (absent → the
   *  wash's own `mid`, should a drain row ever leave it out). */
  flush?: string;
  /** Meter fraction where the veil engages (0.5 = below half). Above it the
   *  veil draws nothing at all. */
  startFrac: number;
  /** Steady alpha at an EMPTY meter — a whisper at startFrac ramps to this;
   *  the squeeze may briefly press past it. */
  maxAlpha: number;
}

/** Default ceiling on stacked drain-ease for any survival meter (rows may
 *  override via easeCap). */
export const SURVIVAL_EASE_CAP = 0.7;

/** THE EASE LEVER — the `survivalEase_<resource>` stat family: any modifier
 *  source (affix, passive, unique line, monster mod) may grant a fraction of
 *  drain-ease for ONE named meter; World.drainSurvival folds it at the one
 *  chokepoint, capped by the row. A new survival resource wears the lever the
 *  moment its row exists — 'of the Lampkeeper' (light, THE ABYSSAL REGISTER)
 *  is the debut; a breath- or warmth-easing roll is one data line, no code. */
export function survivalEaseStat(id: string): string { return `survivalEase_${id}`; }

/** Current value of an active HUD meter. Full drain meters, empty fill meters and held meters stay tucked away. */
export function visibleSurvivalMeter(world: World, actor: Actor, def: SurvivalResourceDef): number | undefined {
  const value = actor.survival?.get(def.id);
  if (value === undefined || (def.polarity === 'fill' ? value <= 0 : value >= def.max)) return undefined;
  return world.survivalRowVisible(def.id) ? value : undefined;
}

export const SURVIVAL_RESOURCES: Record<string, SurvivalResourceDef> = {
  // Drowning RAMPS: ~5%/s at first, climbing to ~25%/s after 10s under without air —
  // a tightening panic, not a flat tax. Refilling breath (an air pocket) resets it.
  // THE BREATH VEIL: the screen turns BLUE as air runs out — engaging below half
  // breath, closing in as the meter empties, squeezing at the last gasp, and
  // deepening on the drowning ramp's own clock while you stay under.
  breath: {
    id: 'breath', label: 'Breath', max: 12, regen: 5, underflowPctLifePerSec: 0.05, underflowRampTo: 0.25, underflowRampSecs: 10, distress: { shape: 'bubbles' }, color: '#6ac0f8',
    vignette: { mid: '#3b96f0', edge: '#0b2d60', flush: '#9adcff', startFrac: 0.5, maxAlpha: 0.62 },
  },
  // LIGHT — the darkness-survival meter, worn by TWO fabrics. It only ever DRAINS
  // (no passive regen); light SOURCES give it back. In the Descent the dark
  // CONSUMES you at zero (updateDescent resurfaces BEFORE the meter can underflow —
  // predictive check, so the ramp below never fires down there). Under THE GLOAMING
  // (the surface dark, packages/defs/gloaming.ts) an empty meter gnaws exactly like
  // drowning: same ramp shape, the panic of the unlit. The HUD survival readout
  // draws this meter for free (it loops this table).
  light: { id: 'light', label: 'Light', max: 100, regen: 0, underflowPctLifePerSec: 0.05, underflowRampTo: 0.25, underflowRampSecs: 10, distress: { shape: 'claws', color: '#a89ad0' }, color: '#ffe08a' },
  // THE SOUL TETHER — the River of Souls' meter (world/soulriver.ts): the
  // pale water's dead GRASP at the living. Drains while soul-water is the
  // ground under your feet (the region row names it); refills fast ashore
  // and on the Soul-Ship's boards (THE BOARDS SHIELD suspends the ground
  // entirely). Underflow is the river DRAWING THE SOUL OUT — the drowning
  // ramp's shape, crueler: linger and it takes you whole. The HUD readout
  // draws this meter for free (it loops this table).
  soul: { id: 'soul', label: 'Soul', max: 10, regen: 2.5, underflowPctLifePerSec: 0.06, underflowRampTo: 0.3, underflowRampSecs: 8, distress: { shape: 'current' }, color: '#9fd8ec' },
  // THE SCORCH BAR (scald-basin charter §10 — her ruled shape, 2026-08-20,
  // re-shaped at the fourth walk + sealed at the fifth, 2026-08-21): the
  // desert's heat mechanic STANDARDIZED as the fabric's first FILL-polarity
  // meter — the higher the bar, the more scorched the body. ONE UNIT == ONE
  // legacy sunscorch stack (max 8 = the old stack cap), so every onset and
  // relief cadence survives the refit EXACTLY (THE REFIT LAW — the desert
  // feels identical, only visible now; probe_scorch pins it). The AMBIENT
  // lanes live in World.updateScorch (swelter sun + shimmer fields, players
  // only — monsters live there); hazard sources (the scald country's
  // eruptions, pool proximity — the sibling geyser chip) land through
  // World.scorchFeed, entities included. THE PROGRESSIVE SPINE — the bar's
  // WHOLE effect: the BANDS wear the standing statuses off the bar —
  // sunscorched = the meter's quantized read (THE EIGHTHS: a stack per
  // eighth of the bar, each stripping SCORCH_EROSION.fireResPerUnit fire
  // res — −5%/unit → −40% at the full eight; the combat lane's
  // apply_/damageVs_ economy untouched), heatstroke = the full-state SLOW
  // (the legacy cap feel; kept by her word, retired by deleting its row).
  // NEVER A COOK: the bar drains no life at any height — the underflow*
  // family stays silent here by ruling (a fill row is an accumulator into
  // erosion, deliberately NOT the breath/light shape of a timer into doom;
  // THE COMPOSITION LAW multiplies the two textures, scorch by day × light
  // by night). `regen` is the out-of-source decay — slower than shade's
  // bleed on purpose (shade, night and the water douse stay the true
  // reliefs). `readout` is the HUD caption — the erosion the bar wears,
  // read off the sunscorched def itself. Vignette = the SEVERITY WASH
  // (engages above startFrac, deepens to full, no dying squeeze). ALL
  // numbers DIAL (unblessed — she blesses via playthroughs).
  scorch: {
    id: 'scorch', label: 'Scorch', polarity: 'fill', max: 8, regen: 0.35,
    underflowPctLifePerSec: 0, color: '#ffb64a',
    bands: [
      { status: 'sunscorched', from: 1, stacksPerUnit: true },
      { status: 'heatstroke', from: 8 }, // == max: the full-state band (the slow — ONE line to retire)
    ],
    readout: v => { const e = scorchErosionAt(v); return e > 0 ? `−${Math.round(e * 100)}% fire res` : ''; },
    vignette: { mid: '#e06a2a', edge: '#5a1406', startFrac: 0.55, maxAlpha: 0.5 },
  },
};

export function survivalResource(id: string): SurvivalResourceDef | undefined { return SURVIVAL_RESOURCES[id]; }

/** Brief release after the last damage tick, shared by the painter and co-op. */
export const SURVIVAL_DISTRESS_TAIL = 0.16;

const REGION_KINDS: Record<string, RegionKind> = {};

/** Register a region kind under an open-string id. */
export function registerRegion(def: RegionKind): void {
  // THE VALIDATE NET (the causeway law's guarantee): `overruns` lets a deposit
  // sit ON pavement — so a row that HURTS (terrain damage, an enter sting, a
  // survival drain) may never wear it. Refused BEFORE the row lands: harm
  // never rides pavement — the dangerous combination is unrepresentable, not
  // merely unused.
  if (def.overruns && (def.standDamage || def.enterStatus || def.survival)) {
    throw new Error(`region '${def.id}': overruns on a harmful row — harm never rides pavement`);
  }
  REGION_KINDS[def.id] = def;
  pathCostMemo.delete(def.id); // a late/re-registered row re-prices (wayfaring memo)
}

/** Look up a region kind (undefined for an unknown id). */
export function regionKind(id: string | undefined): RegionKind | undefined {
  return id ? REGION_KINDS[id] : undefined;
}

/** Every registered region id (GROUND_KINDS etc. derive from this — no literals). */
export function regionIds(): string[] { return Object.keys(REGION_KINDS); }

/** Region ids that are sensed from DOODAD grounds (the old GROUND_KINDS), i.e. a
 *  walkable overlay terrain a `groundAt` disc reports. Derived, not a literal list
 *  (moveScale counts: the road's speed boost is an effect too — a new legend/fx
 *  ground kind registered with any effect auto-joins the ground sensing). */
export function doodadGroundIds(): string[] {
  return Object.keys(REGION_KINDS).filter(isDoodadGround);
}

/** Membership is a direct live registry read. Dense scenery loads must not
 * enumerate every region for each doodad; late registration and edits still
 * take effect immediately without a derived-list cache to invalidate. */
export function isDoodadGround(id: string): boolean {
  const r = REGION_KINDS[id];
  return !!(r?.walkable && !r.visualOnly
    && (r.standStatus || r.enterStatus || r.survival || r.moveScale !== undefined));
}

/** LIQUID DEPTH tuning for doodad-disc water (groundAt). `deepInset` is how far
 *  past a covering disc's rim (its penetration, in world units) a point must be
 *  before the water counts as DEEP: the shore ring shallower than this wades,
 *  everything further in swims. Body-aware by construction — the seam between
 *  two overlapping stamped discs measures penetration into EITHER, so a lake
 *  built from many discs never strobes wade↔swim mid-crossing. Tuned to match
 *  the old per-disc 0.55×radius feel on typical pool/river stamp sizes. */
export const LIQUID_CFG = {
  deepInset: 22,
};

/** THE WAYFARING TUNABLES — travel-preference framework knobs (never inline
 *  magic). Derivation defaults price a hazard row that declares effects but no
 *  explicit pathCost; the clamps bound every resolved cost (explicit, derived,
 *  per-actor override alike) so one bad data row can't wedge the flow field;
 *  vetoLookahead is the AI self-preservation probe distance. */
export const PATH_CFG = {
  /** Derived cost for a row with standDamage (typed dps while standing —
   *  the lava class). High: crossing should be a last resort, not a wall. */
  standDamageCost: 12,
  /** Derived cost for a row with a once-on-enter sting (the bog-rot class). */
  enterCost: 3,
  /** Derived cost for a row that drains a survival resource (breath class). */
  survivalCost: 3,
  /** Clamp floor for any resolved cost — relish included (0 would make a
   *  kind read FREE and vacuum every path through it). */
  minCost: 0.25,
  /** Clamp ceiling. Sized to the flow field's fixed-point byte headroom
   *  (see gridWalk PATH_SCALE): 30 × 8 = 240 < 255. */
  maxCost: 30,
  /** SELF-PRESERVATION VETO: how far past its own body radius a steering
   *  mind probes the ground ahead before refusing a step into a fall/self-
   *  destruct boundary (world units). */
  vetoLookahead: 20,
};

/** Resolved travel cost for a region kind: the row's explicit pathCost, else
 *  DERIVED from its own declared effects (the safety net that prices future
 *  hazard rows without anyone remembering to). Deliberately mechanical — only
 *  unambiguous pain derives (standDamage / enterStatus / survival / moveScale);
 *  a standStatus alone derives NOTHING (concealment is a benefit, not a toll —
 *  the slow grounds carry explicit rows instead). Memoized; registerRegion
 *  invalidates, so late package rows re-price. */
const pathCostMemo = new Map<string, number>();
export function regionPathCost(id: string): number {
  const hit = pathCostMemo.get(id);
  if (hit !== undefined) return hit;
  const rk = REGION_KINDS[id];
  let c = 1;
  if (rk && rk.walkable) {
    if (rk.pathCost !== undefined) {
      c = rk.pathCost;
    } else {
      if (rk.standDamage) c = Math.max(c, PATH_CFG.standDamageCost);
      if (rk.enterStatus) c = Math.max(c, PATH_CFG.enterCost);
      if (rk.survival) c = Math.max(c, PATH_CFG.survivalCost);
      if (rk.moveScale !== undefined && rk.moveScale > 0) c = Math.max(c, 1 / rk.moveScale);
    }
    c = Math.min(PATH_CFG.maxCost, Math.max(PATH_CFG.minCost, c));
  }
  pathCostMemo.set(id, c);
  return c;
}

// --- DEFAULT ROWS -----------------------------------------------------------
// Grid substrate kinds (no terrain effect; pure collision policy).
registerRegion({ id: 'ground', walkable: true, blocks: false });
// TRUE WALLS: a mountain pass's rock face stops arrows and sight — a shot has
// no business flying "over" a cliff wall (a valley or a void is different: see
// 'void'/'chasm', which bodies cannot cross but shots sail over). Flipped in
// the primitives pass now that AI reposition (implicit losSeek) exists.
registerRegion({ id: 'wall', walkable: false, blocks: true, blocksShot: true, blocksSight: true });
// VERGE: the untamed outdoor wilderness margin outside seamless surface seats
// and flanking natural frontier passes. Feet stop at it (walkable: false,
// blocks: true), while arrows and sight sail over it (no underground dungeon
// SightVeil wedges across open skies, and GroundRenderer keeps the multi-theme
// biome floor visible under a soft blotched verge edge instead of 30px blocks).
registerRegion({
  id: 'verge', walkable: false, blocks: true, label: 'the wilds',
  blocksShot: false, blocksSight: false,
  visual: { fill: '#0b0e09', alpha: 0.24, blot: true },
});
// (The HOLLOWS fabric — engine/levelgen stampHollows — deliberately adds NO
//  region kind: a sealed pocket's cells KEEP their native wall kind, whatever
//  the zone builds from (wall, fungal_wall, sunkstone_wall…). Identity is the
//  disguise — pixel-for-pixel, physics-for-physics — until the seam gives and
//  World.openHollow repaints the recorded rect to ground.)

// Existing DOODAD grounds, migrated VERBATIM from the updateTerrainEffects switch
// (same statuses, sources, durations, and zone-level-scaled bog poison).
// TRAVEL PREFERENCE (pathCost): the slow grounds price their slog explicitly —
// derivation deliberately refuses to guess from standStatus names (regionPathCost).
// THE DEPOSIT BAND (severity 10 + overruns): mud and sand splash where they
// like — a muddy road still reads as mud (the one sanctioned thing that may
// sit on pavement; the validate net keeps the pair harmless forever).
registerRegion({ id: 'mud', walkable: true, blocks: false, label: 'the mud', standStatus: 'mired', pathCost: 2, severity: 10, overruns: true });
registerRegion({ id: 'sand', walkable: true, blocks: false, label: 'the sand', standStatus: 'mired', pathCost: 2, severity: 10, overruns: true });
// ASHFIELD — the wildfire front's wake (the creep fabric's convert lane):
// dead burnt ground, fully walkable, no hazard and no molten glow — the
// danger PASSED here, that's the point. moveScale 1 is deliberate: a benign
// effect keeps it in doodadGroundIds so groundAt senses it, clients rebuild
// it, and affinity tables can name it.
registerRegion({ id: 'ashfield', walkable: true, blocks: false, label: 'the ashfield', moveScale: 1 });
registerRegion({ id: 'swamp', walkable: true, blocks: false, label: 'the swamp', standStatus: 'sodden', pathCost: 2.2, severity: 30 });
// Water is REFUGE (the douse lane): wading strips the desert's sunscorch —
// and the heatstroke it curdled into — a stack per beat, and suppresses the
// bake while you stand in. This is why the mirage oasis is cruel: the water
// that would save you is the one thing it only looks like.
// severity 20 is THE WET SEAT: groundAt's water return reads THIS number as
// its own precedence — the mire class (30) speaks over standing water, the
// deposits (10), texture and every built surface defer to the wet (a flooded
// road reads water; ties go to the water).
registerRegion({ id: 'water', walkable: true, blocks: false, label: 'the water', standStatus: 'wading', standStatusDeep: 'swimming', surfaceWake: 'ripple', pathCost: 1.8, severity: 20,
  douses: { quenchArt: 'pool', statuses: ['sunscorched', 'heatstroke'], every: 0.25, text: 'the water quenches…' } });
registerRegion({ id: 'ice', walkable: true, blocks: false, label: 'the ice', standStatus: 'slippery', surfaceMirror: true, pathCost: 1.25, severity: 30 });
// SOUL-WATER — the River of Souls' whole GROUND (the inversion:
// world/soulriver.ts pours it over the entire arena as a GRID region; land
// is the exception). True water in every mechanical respect — wade, swim,
// douse — but it MIRRORS (the dead look back), it is ALIVE (the renderer's
// 'souls' pass: the deep breathes, and pale figures drift beneath the
// surface), and it DRINKS: standing in it drains THE SOUL TETHER (the
// survival fabric — 'soul' row above), so the living ride the Soul-Ship or
// hop the strand-islets, and swimming is a spent resource, never a stroll.
// The AI prices it steeply; the current's push and the soulchill are the
// CREEP's grants on top.
registerRegion({ id: 'soul_water', walkable: true, blocks: false, label: 'the pale water',
  standStatus: 'wading', standStatusDeep: 'swimming', surfaceWake: 'ripple', surfaceMirror: true, pathCost: 2.6,
  survival: { resource: 'soul', drain: 1 },
  visual: { fill: '#0e2e40', alpha: 0.86, animate: 'souls' },
  douses: { quenchArt: 'soul', statuses: ['sunscorched', 'heatstroke'], every: 0.25, text: 'the pale water quenches…' } });
// BOARDWALK — a deck of planks laid OVER whatever the grid held (the River
// of Souls' dock aprons + pier runs; any future bridge deck or jetty). The
// pour REPLACES the cell, so the cell IS boards: no stand status, no
// survival drain, no douse ever reaches a body on the platform — the static
// sibling of THE BOARDS SHIELD, the same law with zero clocks. Cheap to
// walk (the AI takes the pier over the swim); the doodad dress on top
// (bone_pier planks and the like) carries the drawn read, this row carries
// the truth.
registerRegion({ id: 'boardwalk', walkable: true, blocks: false, label: 'the boards',
  pathCost: 1, laid: 'built',
  visual: { fill: '#261f19', alpha: 0.88, edge: { color: '#3d3126', width: 3 } } });
registerRegion({ id: 'brush', walkable: true, blocks: false, label: 'the brush', standStatus: 'concealed' });
registerRegion({ id: 'bog', walkable: true, blocks: false, label: 'the bog', standStatus: 'bogged', pathCost: 3.5, severity: 30,
  // bog_rot, NOT combat 'poison': its own row carries the same level-scaled
  // dot without the combat-poison screen vignette — crossing a bog line
  // must sting, never read as the renderer breaking (see status.ts).
  enterStatus: { id: 'bog_rot', amount: 1.5, amountPerLevel: 0.7, duration: 1 }, enterCue: { fx: worldMoment('mireContact'), color: '#6a8a3a' } });
// The littoral country's wet kit, RANKED 2026-07-31 (the causeway pass left
// both rows at texture grade for parity — mud outranked them, as it always
// had — and reserved the ranking as a considered change; this is that
// change). Both kinds resolve through the registry band — groundAt's water
// accumulator senses only kind 'water' — so the severity number is their
// WHOLE precedence, not a double count.
// The TIDE POOL is a wadeable jewel (mirror-bright, harmless) at THE WET
// SEAT (20, the water row's own number): a mud disc lapping a pool reads
// the pool — you are wading, and the douse works at the muddy fringe —
// while true standing water wins the tie (the wet seat's strict compare)
// and the mire class speaks over the pool as it does over the water.
registerRegion({ id: 'tide_pool', walkable: true, blocks: false, label: 'the tide pool',
  standStatus: 'wading', surfaceWake: 'ripple', surfaceMirror: true, pathCost: 1.4, severity: 20,
  douses: { quenchArt: 'tide', statuses: ['sunscorched', 'heatstroke'], text: 'the water quenches…' } });
// The BRINE SINK is the exposed seabed's caustic heart — a salt-burn on
// entry (the bog's level-scaled idiom, poison = the caustic lane) — at THE
// MIRE BAND (30, the bog's own seat, placed by measurement: its sting IS
// the bog's row, figure for figure). The wound's ground speaks: a mud/sand
// splash over the pan reads BRINE and the burn fires at the drawn brine
// rim, and the sink speaks over standing water at the tidal seam — caustic
// soup, not refuge, so the no-mercy commitment extends to the overlap.
// (And the sink's own deep finally SPEAKS: THE DEPTH LEDGER — groundAt's
// depth law generalized off the water literal, same day — resolves
// body-aware depth for any natural row declaring standStatusDeep, so
// fused sinks swim at their true deep hearts, burning all the way; the
// depthCore pour serves its purpose at last.) The Coilborn wade both
// without noticing (MonsterDef.immuneGround).
// (NO douse row here, deliberately: the brine is hot caustic soup, not
// refuge — and the saltflat's design commitment is a pan with no mercy.
// The probe pins this absence; add one only as a considered design change.)
registerRegion({ id: 'brine_sink', walkable: true, blocks: false, label: 'the brine',
  standStatus: 'wading', standStatusDeep: 'swimming', surfaceWake: 'ripple', pathCost: 2.6, severity: 30,
  // brine_burn, NOT combat 'poison' — same caustic dot, no combat-poison
  // screen vignette: the Coast playtest's "shaders break past a line" was
  // this exact borrow snapping the wash at every sink shoreline.
  enterStatus: { id: 'brine_burn', amount: 1.5, amountPerLevel: 0.7, duration: 1 },
  enterCue: { fx: worldMoment('scaldContact'), color: '#9fd8c8' } });
// LAVA — a real LIQUID: crossable, and it COOKS whoever isn't insured
// (fliers, habitat-matched bodies, immuneGround bearers wade free). Heavy
// typed fire per second through RESISTANCE only — capping fire res is the
// build answer, wading anyway is the desperate one. The mired slog keeps
// the crossing a decision, not a stroll; the impassable molten WALL (the
// caldera's spiral) is the separate magma_core doodad kind.
registerRegion({ id: 'lava', walkable: true, blocks: false, label: 'the lava',
  // pathCost 14: the uninsured detour HARD (a lane one cell wide is still worth
  // a fourteen-cell walk around) but finitely — a mind crosses a thin band when
  // the way around is longer than the pain. The insured (habitat / immuneGround
  // / fliers) price it neutral through the profile, never through this row.
  pathCost: 14,
  // severity 40 — THE LETHAL CLASS: the melt speaks over every softer ground
  // covering the same spot (the causeway ruling's original bug: mud at a lava
  // rim used to mute the burn warning), standing water included — a puddle on
  // the melt is steam, not refuge. Only pavement (laid: 'built') silences it.
  severity: 40,
  standStatus: 'mired',
  standDamage: { dps: 14, dpsPerLevel: 2.2, type: 'fire' },
  enterStatus: { id: 'burn', amount: 1.2, amountPerLevel: 0.5, duration: 2 },
  enterCue: { fx: worldMoment('scaldContact'), color: '#ff8a3a' } });
// THE FLESH COUNTRY's grounds. Pooled BLOOD: entry turns the head light (one
// faintness stack — the vasovagal ladder does the rest; blood-mist fog is the
// sustained lane). The drag is moveScale-mild ON PURPOSE: no icon for wading
// through shallows of what used to be somebody.
registerRegion({ id: 'blood_pool', walkable: true, blocks: false, label: 'the blood',
  moveScale: 0.94, pathCost: 1.3,
  enterStatus: { id: 'faintness', duration: 6 },
  enterCue: { fx: worldMoment('bloodContact'), color: '#d8ccd8' } });
// CHYME — the Gutworks' digesting bile: the lava doctrine in acid. Typed
// chaos per second through resistance only, a mired slog, queasy on entry —
// capping chaos res is the build answer, wading anyway the desperate one.
registerRegion({ id: 'chyme_pool', walkable: true, blocks: false, label: 'the bile',
  pathCost: 10,
  severity: 40, // the lethal class (lava's row) — the bile is never texture

  standStatus: 'mired',
  standDamage: { dps: 9, dpsPerLevel: 1.8, type: 'chaos' },
  enterStatus: { id: 'queasy', duration: 5 },
  enterCue: { fx: worldMoment('mireContact'), color: '#a8b86a' } });
registerRegion({ id: 'tentacle_field', walkable: true, blocks: false, label: 'the tentacles', standStatus: 'ensnared', pathCost: 4.5, severity: 30,
  enterStatus: { id: 'stun', duration: 0.6 }, enterCue: { fx: worldMoment('snareContact'), color: '#7fce6a' } });
// ROAD: a packed gravel path — a VERY mild move-speed boost (moveScale, NOT a status, so
// there's no status icon for so minor an effect). The first consumer of the moveScale seam.
// pathCost 0.9: the road PULLS — flow-field minds drift onto live ways when
// one runs their direction (composes with the coherence fabric's clearways).
// laid 'built' — THE CAUSEWAY LAW's founding member: a road disc tangent to a
// lava rim (or any natural hazard laid over it at runtime) keeps the pavement
// safe underfoot; only the overruns deposits (mud/sand) speak over it. An
// OVERGROWN (wild) disc has lost its worn surface: groundAt strips its built
// standing and it reports at texture grade like any reclaimed ground — a
// swallowed stretch makes no causeway promise.
registerRegion({ id: 'road', walkable: true, blocks: false, label: 'the road', moveScale: 1.04, pathCost: 0.9, laid: 'built' });
// (fog_bank region RETIRED: volumetric fog is the LIVING fog fabric now —
//  engine/fog.ts grants fogveiled from roaming banks; no ground region.)
// WEBBING: sticky sheets slow like mire (spider country).
registerRegion({ id: 'web', walkable: true, blocks: false, label: 'the webbing', standStatus: 'mired', pathCost: 2.2,
  enterCue: { fx: worldMoment('snareContact'), color: '#d8d4c8' } });
// REEDS: water-margin blades conceal like brush (the ambush margin).
registerRegion({ id: 'reeds', walkable: true, blocks: false, label: 'the reeds', standStatus: 'concealed' });
// BERRY BUSH: a fruiting shrub — conceals exactly like the brush it grows from.
registerRegion({ id: 'berry_bush', walkable: true, blocks: false, label: 'the bushes', standStatus: 'concealed' });

// --- PHASE-3 INSTANCE ROWS --------------------------------------------------
// VOID: not walkable, does NOT block (you can be shoved/walk in) → its boundary
// policy makes you FALL: respawn at the chasm edge taking a chunk of max life.
// A bridge or a fall-ignoring displacement crosses it (crossableBy).
registerRegion({
  id: 'void', walkable: false, blocks: false, label: 'the void',
  boundaryPolicy: { kind: 'fall', to: 'edge', damage: { amount: 0, pctMaxLife: 0.18, type: 'physical', canKill: true } },
  crossableBy: (d) => !!d.ignoreFall || !!d.ignoreConfine,
  // The lip: a whisper of violet-grey on every walkable-facing side — the
  // ground remembering the light before the drop (the cave-mouth rim's
  // lesson), so the abyss reads as an EDGE falling away, not flat paint.
  visual: { fill: '#050507', alpha: 1, edge: { color: '#221c36', width: 5 } },
});
// ABYSS: the Underworld's own drop — the void's physics (enter → fall recovery,
// shots and sight sail across) under hell's palette: a warm-black depth whose
// walkable-facing rim BURNS — the ember under-glow of the outer steppes' pits.
// A separate row (not a void retint) so surface voids keep their cold violet
// and future dimensions can tune their own falls without touching either. The
// fall burns (typed fire, resistable) instead of the void's blunt physical.
registerRegion({
  id: 'abyss', walkable: false, blocks: false, label: 'the abyss',
  boundaryPolicy: { kind: 'fall', to: 'edge', damage: { amount: 0, pctMaxLife: 0.18, type: 'fire', canKill: true } },
  crossableBy: (d) => !!d.ignoreFall || !!d.ignoreConfine,
  visual: { fill: '#0c0407', alpha: 1, edge: { color: '#a83a16', width: 5 } },
});
// CHASM: the karst country's gorge — the void's physics exactly (enter → fall
// recovery at the rim, shots and sight sail across, jump/blink displacement
// crosses) under LIMESTONE's palette: a warm rock-dark depth whose walkable-
// facing lip is sun-bleached pale stone, so every gap reads as wind-cut karst
// falling away, never cosmic void. A separate row (the abyss precedent) so
// surface voids keep their cold violet and the gorge stays free to tune its
// own fall without touching either.
registerRegion({
  id: 'chasm', walkable: false, blocks: false, label: 'the chasm',
  boundaryPolicy: { kind: 'fall', to: 'edge', damage: { amount: 0, pctMaxLife: 0.18, type: 'physical', canKill: true } },
  crossableBy: (d) => !!d.ignoreFall || !!d.ignoreConfine,
  visual: { fill: '#0b0906', alpha: 1, edge: { color: '#8d8672', width: 5 } },
});
// THE GORGE — the mountain country's fall (the overpass ledges hang over it):
// the chasm's exact contract under GRANITE — a cold blue-black drop whose
// standing lip is frost-pale grey stone, so every gap reads as sheer
// mountainside falling away. Its own row (the comment above, honored) so the
// karst limestone and the mountain granite each tune their depth freely.
registerRegion({
  id: 'gorge', walkable: false, blocks: false, label: 'the gorge',
  boundaryPolicy: { kind: 'fall', to: 'edge', damage: { amount: 0, pctMaxLife: 0.18, type: 'physical', canKill: true } },
  crossableBy: (d) => !!d.ignoreFall || !!d.ignoreConfine,
  visual: { fill: '#07090c', alpha: 1, edge: { color: '#9aa2ac', width: 5 } },
});
// SCREE WAKE — the landslide front's settling rubble (the creep fabric's
// convert lane, the ashfield's mountain twin): loose sliding stone that
// slows the crossing a touch while it lasts — the front's convert.fade
// evaporates each pool, so the slope heals itself. The mild moveScale keeps
// it in doodadGroundIds (groundAt senses it, clients rebuild it, affinity
// tables can name it).
registerRegion({ id: 'scree_wake', walkable: true, blocks: false, label: 'the slide-scree', moveScale: 0.85, pathCost: 1.5 });
// CLOUD VOID: the gap where a cloud shelf has fallen away (the collapse
// fabric's melt region) — and the Aetherial's authored sky-gaps. The void's
// physics (shots and sight sail over, levitators float free) under the
// SKY's own read: a WINDOW region — the ground baker clears these cells so
// the understory (the zone far below, the endless cloud sea) shows THROUGH
// the hole instead of painting an abyss-black pit. THE EDGE IS A DOOR
// (boundaryPolicy 'skyfall'): step off the cloud and the world below
// catches you — the same proportional drop the crumbling floor routes. No
// confinement lip, no rubberband, and NO HARD-LOCK: strand yourself on a
// detached island and the way out is always one deliberate step off the
// edge. (Two earlier drafts both lost: fall-to-edge read as rubberbanding;
// a blocking lip hard-locked runners on melted-out islands.)
registerRegion({
  id: 'cloud_void', collapseMaterial: 'vapor', walkable: false, blocks: false, label: 'the open sky',
  boundaryPolicy: { kind: 'skyfall' },
  crossableBy: (d) => !!d.ignoreFall || !!d.ignoreConfine,
  conjurable: true,
  // The cloud lip: sunlit white on every standing side, so each gap reads as
  // torn cloud-edge; the fill only ever shows with no understory beneath.
  visual: { fill: '#10131d', alpha: 1, window: true, edge: { color: '#f2f6fd', width: 6 } },
});
// --- THE FLUX KINDS (engine/flux.ts — living, shifting ground) --------------
// All four are WINDOW visuals with NO edge and NO animate: the baked floor
// holds a clean hole while the FLUX LAYER (render/vis/fluxLayer.ts) draws the
// living cloud — forming, breathing, tattering — exactly where the walkable
// truth is. That bake-identity is what lets the fabric repaint cells QUIETLY
// (no dirty rects, no chunk churn) a dozen times a minute. The lip-less read
// is deliberate too: a flux basin's rims belong to the living clouds, not to
// baked paint that would go stale the moment a pad phased.
// FLUX VOID: the sky inside a flux basin — where a pad or lane is NOT.
// Same door as cloud_void: step off a pad's edge and you fall to the world
// below — mistime a crossing and the honest out is always DOWN, never a
// hard-lock against an invisible lip.
registerRegion({
  id: 'flux_void', walkable: false, blocks: false, label: 'the open sky',
  boundaryPolicy: { kind: 'skyfall' },
  crossableBy: (d) => !!d.ignoreFall || !!d.ignoreConfine,
  conjurable: true,
  visual: { fill: '#10131d', alpha: 1, window: true },
});
// SHIFTING CLOUD: a phasing pad's ground while it stands. Honest at both
// ends of its cycle: not yet walkable while forming, still walkable while
// fraying — the tatter IS the countdown.
registerRegion({
  id: 'cloud_flux', walkable: true, blocks: false, label: 'the shifting cloud',
  visual: { fill: '#10131d', alpha: 1, window: true },
});
// THE ALTERNATORS: cloud_flux's identical twins. A stepping-stone chain
// interleaves A-B-A-B so TOUCHING pads remain SEPARATE platforms — flux
// components split per kind — while the chain stays contiguous for the
// generation reachability invariant. The THIRD kind is the satellite's: a
// side-stone hangs off any chain pad without ever fusing chains together
// (a B-kind satellite touching the next B pad cascade-merged whole chains
// into 200-cell mega-pads — the live-QA lesson). Same policy, same window;
// only the component math tells them apart.
registerRegion({
  id: 'cloud_flux_b', walkable: true, blocks: false, label: 'the shifting cloud',
  visual: { fill: '#10131d', alpha: 1, window: true },
});
registerRegion({
  id: 'cloud_flux_c', walkable: true, blocks: false, label: 'the shifting cloud',
  visual: { fill: '#10131d', alpha: 1, window: true },
});
// DRIFT LANE: a carrier's footprint (and, during the warmup, the whole lane
// band). Walkable exactly where a raft currently holds the sky open.
registerRegion({
  id: 'cloud_lane', walkable: true, blocks: false, label: 'the drift',
  visual: { fill: '#10131d', alpha: 1, window: true },
});
// CONJURED CLOUD: ground a skill called into being (World.conjureCloud). It
// frays and lets go like everything else — the sky keeps no promises long.
registerRegion({
  id: 'cloud_conjured', walkable: true, blocks: false, label: 'the conjured cloud',
  visual: { fill: '#10131d', alpha: 1, window: true },
});
// FRAIL CLOUD: cloud-stuff that was never meant to hold you — the High
// Heavens' ephemeral spans and fraying skirts. Walkable and honest about it:
// a duskier, faintly SHIMMERING wash marks every span that may let go (the
// stable deck wears no wash at all — the distinction IS the read). The
// collapse fabric names it via CollapseSpec.melts, so on spire ground ONLY
// frail cells ever crumble: the courts and the marble stand forever.
registerRegion({
  id: 'cloud_frail', walkable: true, blocks: false, label: 'the frail cloud',
  visual: { fill: '#8e97b8', alpha: 0.3, animate: 'shimmer' },
});
// AUREATE COURT: the High Heavens' built floor — pale gold-washed marble
// coursework atop the great cloud bases (a walkable region, so the same
// paint serves any future celestial architecture). Never in any melts list:
// what the Host BUILT does not fall.
registerRegion({
  id: 'aureate_court', walkable: true, blocks: false, laid: 'built', label: 'the court',
  visual: { fill: '#efe9d6', alpha: 0.5 },
});
// --- THE EPHEMERAL SPANS (engine/spans.ts — condition-held ground) -----------
// Bridges whose EXISTENCE answers the sky (world/radiance.ts conditions).
// Each family is a walkable base kind + a `_fading` twin (the leaving
// warning): the span fabric repaints base ↔ twin ↔ the zone's sky-void as
// its condition swings, and the visuals here are the whole render story —
// no fabric-specific drawing anywhere. All REAL fills (never window): a
// standing bridge is present, honest paint over the sky beneath it.
// The whole family is laid 'built' (the causeway law): a span IS a bridge —
// bound light, worked decking — and pavement is never lethal. Inert to
// groundAt today (spans paint GRID cells, never doodad discs) — the flag is
// the class's honest record, live the day a span kind ever lands as a disc.
// SUNBRIDGE: stands while the sky is bright (day, and not under a black
// storm) — warm gold light laid across the gap.
registerRegion({
  id: 'span_sun', walkable: true, blocks: false, laid: 'built', label: 'the sunbridge',
  visual: { fill: '#f4d98a', alpha: 0.5, animate: 'drift', edge: { color: '#ffedbb', width: 4 } },
});
registerRegion({
  id: 'span_sun_fading', walkable: true, blocks: false, laid: 'built', label: 'the failing sunbridge',
  visual: { fill: '#e8c56a', alpha: 0.34, animate: 'shimmer' },
});
// STAR-SPAN: the inverse — a walk of starlight that only the dark reveals.
// By day the gap is simply bare.
registerRegion({
  id: 'span_star', walkable: true, blocks: false, laid: 'built', label: 'the star-span',
  visual: { fill: '#bcd2ff', alpha: 0.44, animate: 'shimmer', edge: { color: '#e6eeff', width: 3 } },
});
registerRegion({
  id: 'span_star_fading', walkable: true, blocks: false, laid: 'built', label: 'the failing star-span',
  visual: { fill: '#93a8d8', alpha: 0.3, animate: 'shimmer' },
});
// PRISM-SPAN: stands only while rain or storm covers the zone — the rainbow
// bridge, hue walking the spectrum (the 'prism' grammar above).
registerRegion({
  id: 'span_prism', walkable: true, blocks: false, laid: 'built', label: 'the prism-span',
  visual: { fill: '#b8e0c8', alpha: 0.5, animate: 'prism', edge: { color: '#f2fbff', width: 3 } },
});
registerRegion({
  id: 'span_prism_fading', walkable: true, blocks: false, laid: 'built', label: 'the failing prism-span',
  visual: { fill: '#b8e0c8', alpha: 0.3, animate: 'prism' },
});
// VEILED WAY: the leap of faith. ALWAYS walkable — no span row, no fabric,
// nothing to fail — but painted at the very threshold of sight: a breath of
// paleness over the void that only a deliberate eye (or a monster casually
// crossing the gap) betrays. The star-cairn doodads at its mouths are the
// authored "tiniest inclination"; walking out anyway is the faith.
registerRegion({
  id: 'span_veiled', walkable: true, blocks: false, laid: 'built', label: 'the veiled way',
  visual: { fill: '#cfd8ea', alpha: 0.06 },
});
// GLEAMWAY: the High Bastion's bridge — light made PERMANENT ROAD. Same
// ephemeral-blue family as the star-span, but no span row ever drives it:
// the recipe paints it as standing ground (the citadels' engineers bound
// the light; the sky is not consulted). Brighter than any conditional span
// on purpose — a promise that holds reads richer than one that comes and
// goes, and the two must never be mistaken for each other mid-fight.
registerRegion({
  id: 'span_gleam', walkable: true, blocks: false, laid: 'built', label: 'the gleamway',
  // Alpha rides HIGH: the live drift overlay is all the paint this ground
  // gets (animated fills never bake), and beneath it glows the sunlit
  // cloudsea — at half-alpha the blue muddied to tan over the warm deck.
  visual: { fill: '#9fd4ff', alpha: 0.8, animate: 'drift', edge: { color: '#e8f6ff', width: 4 } },
});
// DEEP WATER: walkable but you SWIM (slowed) and your BREATH drains; out of air
// you start drowning (the survival system). The underwater zones' open sea.
registerRegion({
  id: 'deep_water', walkable: true, blocks: false, label: 'the depths',
  // The ocean FLOOR: a mild slow + a slippery, low-traction step ('seabed') — trudging
  // the seabed, not the heavier 'swimming' wade. Breath still drains down here.
  standStatus: 'seabed', survival: { resource: 'breath', drain: 1 },
  // Fully submerged = fully quenched (the douse lane, water's own row echoed).
  douses: { quenchArt: 'depth', statuses: ['sunscorched', 'heatstroke'], text: 'the water quenches…' },
  visual: { fill: '#105268', alpha: 0.76, animate: 'whitecaps' },
});
// THE LAKE TYPE's GENERIC WATERS (engine/lake.ts — the recipe's pinned
// defaults; the sulphur debut pours its own rows from data/scald.ts):
//   lake_shallows — the wadeable SHELF ringing a generic lake's deep: the
//     water row's own grammar (wading, the wet seat, the douse) as a GRID
//     region with a drawn face (the doodad 'water' row has none), blot-
//     baked so the shoreline sinks into the land instead of stamping.
//   lake_deep — THE DEEP-MIDDLE REFUSAL under deepPolicy 'block': not
//     walkable, not blocking (a shot and a sight line sail across — the
//     lake's occlusion-free firing lane), and an EJECT boundary (a step in
//     is shoved back out — "too deep": never a fall, because fall-family
//     policies become pit DESCENDS under ground (pitPolicyFor) and a lake
//     must keep its meaning everywhere). Jump/blink displacement crosses it
//     like a chasm. A cold deep that drifts; the sulphur twin BROILS.
registerRegion({ id: 'lake_shallows', walkable: true, blocks: false, label: 'the shallows',
  standStatus: 'wading', surfaceWake: 'ripple', pathCost: 1.8, severity: 20,
  douses: { quenchArt: 'shelf', statuses: ['sunscorched', 'heatstroke'], every: 0.25, text: 'the water quenches…' },
  visual: { fill: '#2f7e98', alpha: 0.42, blot: true } });
registerRegion({
  id: 'lake_deep', walkable: false, blocks: false, label: 'the deep',
  boundaryPolicy: { kind: 'eject', to: 'edge', damage: { amount: 0, pctMaxLife: 0.06, type: 'physical', canKill: false } },
  crossableBy: (d) => !!d.ignoreFall || !!d.ignoreConfine,
  visual: { fill: '#0f3550', alpha: 0.7, animate: 'drift', edge: { color: '#8fc8d8', width: 4 } },
});
// FLESH: a writhing organic chamber floor (the flesh biome's circular chambers).
// Walkable; a pulsing red visual makes the ground throb like living tissue.
registerRegion({ id: 'flesh', walkable: true, blocks: false, label: 'the flesh', visual: { fill: '#6a1f2a', alpha: 0.4, animate: 'pulse' } });
// FLESH WALL: the living TISSUE between chambers (the flesh biome's negative space).
// Non-walkable + blocks like a wall, but a deep organic-red visual so the warren
// reads as carved-from-meat ("Belly of the Beast") — NOT the black void/fall region.
// A solid wash (no pulse) keeps the walls reading as solid; the floor does the throb.
registerRegion({ id: 'flesh_wall', walkable: false, blocks: true, label: 'the flesh',
  blocksShot: true, blocksSight: true,
  // The pale strained-membrane rim: the floor throbs in the same reds, so the
  // WALL announces itself at its boundary or you run face-first into meat.
  visual: { fill: '#3a0e16', alpha: 1, edge: { color: '#8a3a46', width: 5 } } });
// THE WATCHING SHELL: flesh wall that has OPENED — the Ocular's ring
// generator lays patches of it into the wall mass around chamber rims
// (fleshRing.eyeWalls), the baker grows the sockets (visual.eyes), the
// wallEyes pass gives them seeking pupils, and GazeSpec.wallKinds makes
// standing in their regard COUNT. Same collision truth as flesh_wall —
// the difference is entirely that it looks back.
registerRegion({ id: 'ocular_wall', walkable: false, blocks: true, label: 'the watching wall',
  blocksShot: true, blocksSight: true,
  visual: { fill: '#3e1018', alpha: 1, eyes: true, edge: { color: '#96424e', width: 5 } } });
// DURANCE WALL: the hate-citadel's dressed black masonry (the durance biome's
// interior negative space + its boundary-gate façades). A TRUE WALL, coursed
// like rampart so the halls read BUILT, not cave-carved; the sickly-green rim
// announces it in its own near-black floor's tones (the flesh-wall lesson).
registerRegion({ id: 'durance_wall', walkable: false, blocks: true, label: 'the durance',
  blocksShot: true, blocksSight: true,
  visual: { fill: '#1d1a26', alpha: 1, masonry: true, edge: { color: '#4a7a42', width: 4 } } });
// FUNGAL WALL: the dense living MYCELIUM between a mycelia grotto's chambers (the negative
// space the myceliaLayout carves into). Non-walkable + blocks like a wall, but a deep
// purple-fungal visual so the warren reads as carved-from-mushroom, NOT the black void.
registerRegion({ id: 'fungal_wall', walkable: false, blocks: true, label: 'the mycelium',
  blocksShot: true, blocksSight: true,
  // Luminous hyphal weave along the rim — the grotto's own glow marks where
  // the soft dark becomes solid mycelium.
  visual: { fill: '#241634', alpha: 1, edge: { color: '#6a4a92', width: 5 } } });
// VERDURE: the JUNGLE's living wall — the thicket layout's negative space is
// one continuous mass of interlocked growth, not stone. Bodies, arrows and
// SIGHT all stop at it (narrow lanes + blind green walls = the biome's
// claustrophobia), and the brittle face-cut kinds carve pockets INTO it —
// the one wall in the game you open with a machete. Leaf-lit rim over deep
// green (fill lum ≈ .20 vs the jungle floor's ≈ .06 — CONTRAST GUARD clear).
registerRegion({ id: 'verdure', walkable: false, blocks: true, label: 'the verdure',
  blocksShot: true, blocksSight: true,
  visual: { fill: '#22421a', alpha: 1, foliage: true, edge: { color: '#4f7a2c', width: 5 } } });
// BRIARWALL: the GLOAMWOOD's thicket wall — the winding recipe's negative space
// in the haunted wood (layoutParams.negative; the thicket-lane treatment whose
// absence had the biome's winding face retired). Bodies stop and SIGHT dies in
// the briar, but SHOTS thread it — hedgewall's conversation in gloam tones,
// chosen DELIBERATELY over verdure's full seal: this wood's dread is what you
// cannot SEE, not what you cannot reach — the rustle past the thorns invites a
// blind volley, and can answer with one — and the country already runs on
// eaten sight (the living fog); walls that also ate arrows would strangle
// ranged play twice over. The jungle keeps the blind-green press as its own
// read. Desaturated cold grey-green fill (lum ≈ .21 vs the gloam floors'
// ≈ .05-.06 — verdure's own separation, and a hue away from the theme's warm
// umber rock) under a WAN moonlit rim — never hedgewall's sunlit fringe.
registerRegion({ id: 'briarwall', walkable: false, blocks: true, label: 'the briar',
  blocksShot: false, blocksSight: true,
  visual: { fill: '#2e3a30', alpha: 1, foliage: true, edge: { color: '#5c7a62', width: 5 } } });
// RUIN WALL: root-riven masonry — the sunken ruin interiors' negative space
// (the jungle swallowed a civilization; its halls are what's left). A TRUE
// WALL like rampart, coursed so the halls read BUILT — the pale moss-grey rim
// marks stone against the dark interior loam (the flesh-wall lesson).
registerRegion({ id: 'ruin_wall', walkable: false, blocks: true, label: 'the old stone',
  blocksShot: true, blocksSight: true,
  visual: { fill: '#2c342a', alpha: 1, masonry: true, edge: { color: '#5c6a4e', width: 4 } } });
// AIR POCKET: a safe walkable bubble in an underwater zone — breath refills here
// (no drain), the player's lifeline. Pure walkable + a visual tell.
registerRegion({ id: 'air_pocket', walkable: true, blocks: false, label: 'air', visual: { fill: '#2a6a8a', alpha: 0.35, animate: 'pulse' } });
// SHIMMER: the PROOF that a purely-graphical environmental region is just a row —
// walkable, no gameplay effect at all, only a render wash (mechanic (d)). Adding an
// ambient visual env effect needs zero engine code.
registerRegion({ id: 'shimmer', walkable: true, blocks: false, visualOnly: true, visual: { fill: '#3a7a9a', alpha: 0.16, animate: 'shimmer' } });
// TALLGRASS: the FIELD mega-zone's natural boundary — the off-blob area outside the
// contiguous Field heat-map shape. Non-walkable + blocks (an impenetrable hedgerow of
// tall grass marking the expanse's edge), but a deep grassy visual so the zone EDGE
// reads as overgrown meadow, NOT a cave wall or the black void. The walkable interior
// is plain 'ground' (the grassland floor); this paints only the silhouette's outside.
registerRegion({ id: 'tallgrass', walkable: false, blocks: true, label: 'the tall grass',
  // The hedge EDGE (the flesh biome's lesson): a sunlit fringe on every side
  // facing the meadow, so the boundary reads as overgrown hedgerow at a
  // glance instead of swallowing itself in the floor's own greens. Tuned
  // live against the Field's day wash — subtler values vanish into it.
  visual: { fill: '#182c0e', alpha: 1, edge: { color: '#79b84a', width: 6 } },
  // Explicit, deliberate: the Field's hedge is a SOFT boundary — never an arrow-stopper.
  blocksShot: false, blocksSight: false });

// --- THE DUNE SEA (the 'dunefield' recipe, layoutRecipes.ts) ------------------
// DUNE FACE: the steep slip-wall of a marching sand ridge — the parapet policy
// in sand: bodies never climb it, but shots and SIGHT sail over the crest, so
// the erg stays a landscape of long views and forced detours, never a corridor
// maze (claustrophobia belongs to the jungle). The recipe guarantees slipface
// BREACHES through every ridge — the passes caravans died looking for.
registerRegion({ id: 'duneface', walkable: false, blocks: true, label: 'the dune face',
  blocksShot: false, blocksSight: false,
  // Fill-only, NO cell edge: any rim here traces the walk lattice's stair-
  // steps (sticker-boxes in live QA). The dune_crest comb art — stamped to
  // OVERLAP along every rail — is the ridge's true silhouette and light.
  // LIGHTER than the sand-palette floor: raised sand catches sun (a darker
  // fill inverted into checker-holes the moment the floor palettes went in).
  visual: { fill: '#63512a', alpha: 0.9 } });
// SOFT SAND: the loose lee where a ridge sheds itself — deep going, slow.
// A moveScale (the road's seam, inverted) instead of a status on purpose:
// crossing a dune sea means wading a dozen lees an hour, and a status pip
// strobing on every one would be noise (the mired icon keeps meaning bogs).
registerRegion({ id: 'softsand', walkable: true, blocks: false, label: 'the soft sand',
  moveScale: 0.82,
  visual: { fill: '#241c10', alpha: 0.25 } });
// HARDPAN: wind-rammed clay and salt scoured flat between the ridges — the
// desert's own road (the caravans knew). The dunefield recipe threads pan
// lanes ALONG the prevailing wind: walking the grain of the land is faster
// than fighting it, and the lanes make that legible underfoot.
registerRegion({ id: 'hardpan', walkable: true, blocks: false, label: 'the hardpan',
  moveScale: 1.05,
  visual: { fill: '#8a7a4e', alpha: 0.3 } });

// --- THE MASSIF FABRIC's reference walls (engine/massif.ts) -------------------
// CRAG: bare standing rock — the interior mass of open-country massif zones
// (tors, bluffs, scarp slabs). A TRUE WALL like the mountain face it is:
// bodies, arrows and SIGHT all stop (a shot has no business flying through a
// crag — the 'wall' doctrine), and the pale weathered rim announces stone
// against any floor (the flesh-wall lesson). Uncoursed on purpose: this is
// the land's own bone, not masonry — ruin/rampart kinds carry the built read.
registerRegion({ id: 'crag', walkable: false, blocks: true, label: 'the crag',
  blocksShot: true, blocksSight: true,
  visual: { fill: '#3d3a31', alpha: 1, edge: { color: '#93886d', width: 5 } } });
// DRYSTONE: a waist-high field wall — stacked stone, no mortar (fold courts,
// old boundary lines). The PARAPET POLICY in the open country: bodies never
// cross, but shots and sight sail over, so a walled fold is a prize you duel
// ACROSS before you walk around to its mouth — never a corridor. Masonry
// coursing at a lower alpha so it reads BUILT but low.
registerRegion({ id: 'drystone', walkable: false, blocks: true, label: 'the field wall',
  blocksShot: false, blocksSight: false,
  visual: { fill: '#4a4438', alpha: 0.94, masonry: true, edge: { color: '#928a6e', width: 3 } } });
// HEDGEWALL: a grown boundary line — bocage, not brush (data/massifs.ts rides
// it for hedge masses). The THIRD block texture between crag and drystone:
// bodies stop, SIGHT stops (you cannot read what waits behind the green), but
// SHOTS pass — an arrow threads leaves a wall of stone would eat. Firing
// blind THROUGH your own cover is the kind's whole conversation. Foliage
// coursing over a deep hedge green, sunlit fringe rim (the verdure contrast
// discipline; distinct tones so jungle verdure stays its own read).
registerRegion({ id: 'hedgewall', walkable: false, blocks: true, label: 'the hedgerow',
  blocksShot: false, blocksSight: true,
  visual: { fill: '#1e3610', alpha: 1, foliage: true, edge: { color: '#68a03c', width: 5 } } });
// SANDSTONE: the mesa country's standing stone — crag's TRUE-WALL policy in
// desert tones (bodies, shots and sight all stop). The sheared-table read
// rides the cliff face; the pale sun-baked rim announces stone against sand
// (the flesh-wall lesson, kilned). data/massifs.ts rides it for the mesa and
// sand_court masses; distinct from butte_top on purpose — no tier row, a
// tableland mesa is a WALL you round, never a summit the needles recipe cuts
// ramps to.
registerRegion({ id: 'sandstone', walkable: false, blocks: true, label: 'the sandstone',
  blocksShot: true, blocksSight: true,
  visual: { fill: '#5e4526', alpha: 1, cliff: true, edge: { color: '#c9a05c', width: 5 } } });
// SLAGCRAG: the fire country's standing rock — crag's TRUE-WALL policy in
// cooled melt (bodies, shots and sight all stop). Basalt-dark mass under an
// ember-warm rim (the flesh-wall lesson, quenched): the seam-glow announces
// stone that was liquid once against the ashen floor. data/massifs.ts rides
// it for the wyrmfields' slag tors and the colossal caldera ring.
registerRegion({ id: 'slagcrag', walkable: false, blocks: true, label: 'the slagcrag',
  blocksShot: true, blocksSight: true,
  visual: { fill: '#2b1c14', alpha: 1, cliff: true, edge: { color: '#a05a30', width: 5 } } });
// BED WALL: the Tender's raised planter bed at bug height — timber boards
// shoring a rampart of worked soil (data/garden.ts rides it for the
// planter_bed masses). A TRUE WALL: at this scale the boards stand a
// building tall, so bodies, shots and sight all stop. Coursed like built
// timber (it IS built), the pale plank rim reading carpentry against the
// garden floor; the dark loam fill reads soil, not stone.
registerRegion({ id: 'bed_wall', walkable: false, blocks: true, label: 'the planter boards',
  blocksShot: true, blocksSight: true,
  visual: { fill: '#3a2c1c', alpha: 1, masonry: true, edge: { color: '#a08a5c', width: 5 } } });
// NEST WALL: the formicary's worked earth — tunnel walls the colony chewed
// and tamped (the garden country's interior, data/tilesets.ts 'formicary').
// A TRUE WALL in packed loam: bodies, shots and sight stop; no masonry
// coursing (nothing here was ever STACKED — it was excavated), the pale
// rim reading dry-crumb earth against the gallery dark.
registerRegion({ id: 'nest_wall', walkable: false, blocks: true, label: 'the worked earth',
  blocksShot: true, blocksSight: true,
  visual: { fill: '#33261a', alpha: 1, edge: { color: '#8a6c48', width: 4 } } });

// SUNKSTONE WALL: the buried vault's dressed sandstone — the negative space
// of halls the desert swallowed (the ruin_wall contract in sand tones). A
// TRUE WALL, coursed so the vault reads BUILT; the pale-gold rim announces
// stone against the dark interior dust (the flesh-wall lesson).
registerRegion({ id: 'sunkstone_wall', walkable: false, blocks: true, label: 'the old sandstone',
  blocksShot: true, blocksSight: true,
  visual: { fill: '#332a18', alpha: 1, masonry: true, edge: { color: '#8a7448', width: 4 } } });

// --- STRUCTURE REGIONS (the plan-structure framework) ------------------------
// RAMPART: dressed structural stone — a castle/fortress curtain wall. A TRUE
// WALL (stops shots and sight, like wall/flesh_wall/fungal_wall): storming a
// keep means finding the gate or a window line, not trading arrows through
// masonry.
registerRegion({ id: 'rampart', walkable: false, blocks: true, label: 'the rampart',
  blocksShot: true, blocksSight: true, visual: { fill: '#3b3f4c', alpha: 1, masonry: true } });
// PARAPET: a waist-high battlement rim (tower crowns, wall walks). Blocks MOVEMENT
// only — shots and sight sail over, which is what lets a garrisoned archer rain
// fire from a tower while staying unreachable (the Arreat-plateau imp fantasy).
registerRegion({ id: 'parapet', walkable: false, blocks: true, label: 'the parapet',
  blocksShot: false, blocksSight: false, visual: { fill: '#4a4f5e', alpha: 0.9 } });
// ARENA STANDS: a colosseum's crowd annulus — a TRUE barrier to feet AND
// arrows (the fight stays in the pit; no stray shot thins the audience) that
// the EYE sails over: the stands sit BELOW the rail and the crowd is the
// whole point of the set-piece — the sight veil must never darken what a
// colosseum exists to show. Distinct from parapet (see + SHOOT over) and
// rampart (nothing passes): this is the third combination, see-but-never-
// shoot. Warm stonework matching the grand arena's palette; any future
// arena picks its own row via layoutParams.standRegion.
registerRegion({ id: 'arena_stands', walkable: false, blocks: true, label: 'the stands',
  blocksShot: true, blocksSight: false,
  visual: { fill: '#7a6a4c', alpha: 1, masonry: true, edge: { color: '#9a8a64', width: 4 } } });
// WINDOW: an arrow-slit in a rampart line. Same policy as parapet (see + shoot
// through, never walk through) — a distinct id so blueprints, renders, and future
// rules can tell a slit from a battlement.
registerRegion({ id: 'window', walkable: false, blocks: true, label: 'the window',
  blocksShot: false, blocksSight: false, visual: { fill: '#2b3140', alpha: 0.85 } });
// PALISADE: a staked-timber curtain — the built wall of whoever stacks wood
// instead of coursing stone (war camps, toll-gates, frontier holdfasts). A
// TRUE WALL like rampart (stops movement, shots and sight — sharpened stakes
// stand taller than a head); flat timber fill, no masonry coursing, a pale
// cut-top rim so the stake line reads at a glance against dark ground.
registerRegion({ id: 'palisade', walkable: false, blocks: true, label: 'the palisade',
  blocksShot: true, blocksSight: true,
  visual: { fill: '#41301b', alpha: 1, edge: { color: '#7a6236', width: 4 } } });
// BARRED GATE: wrought-iron and cross-lashed timber portcullis bars across a
// locked Seamless gatehouse throat (Holdfast toll-gates, commissioned parish
// arches, sealed thresholds). Stops movement and projectiles cold while letting
// SightVeil vision peer straight through the bars into the real mounted zone beyond.
registerRegion({ id: 'barred_gate', walkable: false, blocks: true, label: 'the barred gate',
  blocksShot: true, blocksSight: false,
  visual: { fill: '#2a2117', alpha: 0.9, steps: { spacing: 9 }, edge: { color: '#8c7248', width: 4 } } });

// --- THE SETTLED BELT (engine/settled.ts recipes; kinds in data/massifs.ts) ---
// TENEMENT WALL: the stacked city block — brick over timber bones, coursed so
// the ward reads BUILT street after street. A TRUE WALL (bodies, shots and
// sight all stop): the warrens' whole conversation is which alley you can't
// see down, and a wall you could shoot through would give the ghetto away.
// Warm brick against the paved greys; pale mortar rim (the flesh-wall lesson).
registerRegion({ id: 'tenement_wall', walkable: false, blocks: true, label: 'the tenements',
  blocksShot: true, blocksSight: true,
  visual: { fill: '#4a3226', alpha: 1, masonry: true, edge: { color: '#8a6a4a', width: 4 } } });
// MANOR WALL: the high quarter's dressed pale stone — finer coursing, cooler
// tones (the same TRUE-WALL policy; nobility buys thicker walls, not kinder
// ones). Distinct from rampart on purpose: a patrician terrace must never
// read as a fortress curtain.
registerRegion({ id: 'manor_wall', walkable: false, blocks: true, label: 'the manor walls',
  blocksShot: true, blocksSight: true,
  visual: { fill: '#45483e', alpha: 1, masonry: true, edge: { color: '#9a9a84', width: 4 } } });
// SEWER WALL: the undercity's slick coursed stone — the city's masonry gone
// green at the waterline (a TRUE WALL; the drains were built as well as the
// streets above them, and they keep their secrets the same way).
registerRegion({ id: 'sewer_wall', walkable: false, blocks: true, label: 'the sewer wall',
  blocksShot: true, blocksSight: true,
  visual: { fill: '#26302a', alpha: 1, masonry: true, edge: { color: '#54745c', width: 3 } } });

// --- THE TIER FABRIC ROWS (engine/tiers.ts — one cell, two floors) -------------
// BUTTE TOP: the needle's summit — a cliff wall to the valley (TRUE WALL:
// bodies, shots and sight stop at the rock), FLOOR to whoever stands on it.
// The plateau fill + pale rim carry the height read from below.
registerRegion({ id: 'butte_top', walkable: false, blocks: true, label: 'the butte top',
  blocksShot: true, blocksSight: true, tier: 1,
  visual: { fill: '#57503c', alpha: 1, cliff: true, edge: { color: '#a89a72', width: 6 } } });
// BUTTE SPAN: a rope-and-plank deck strung between summits — the valley
// walks UNDER it, the tops walk OVER it (walkable on both tiers). Shots and
// sight pass (open air both above and below the planks). The steps bake
// reads its flat gradient as the long axis — the same flag that carves
// stairs lays the deck's PLANKS.
registerRegion({ id: 'butte_span', walkable: true, blocks: false, laid: 'built', label: 'the span',
  tier: 1,
  visual: { fill: '#6a5638', alpha: 0.85, steps: { spacing: 12 }, edge: { color: '#8a744e', width: 3 } } });
// TIER RAMP: the stepped way cut up a butte's rim — THE crossing (walkable
// on both tiers; stepping off it onto ground only one tier owns flips you).
// STEPS bake the read: carved treads climbing the cut, flank rails where
// the stair passes through the rock — and the butte's own rim edge sits
// FLUSH against it (the cliff read's tier honesty), so the way up looks
// hewn from the table, never pasted on it.
registerRegion({ id: 'tier_ramp', walkable: true, blocks: false, label: 'the ramp',
  tier: 1, tierLink: true,
  visual: { fill: '#6d6042', alpha: 1, steps: true } });
// SEWER DUCT: the drain under the street — the street above keeps its own
// face (no visual: the cell draws as ordinary ground), the duct below shows
// only through the tier veil when you're down there.
registerRegion({ id: 'sewer_duct', walkable: true, blocks: false, label: 'the duct',
  tier: 1,
  tierVisual: { fill: '#1c241e', edge: '#54745c' } });
// SEWER UNDER-WALL: the duct where it runs beneath a building — the block
// keeps its brick face and its TRUE-WALL policy on the street tier; the
// tunnel below is the tier's business alone.
registerRegion({ id: 'sewer_under_wall', walkable: false, blocks: true, label: 'the under-wall',
  blocksShot: true, blocksSight: true, tier: 1,
  visual: { fill: '#4a3226', alpha: 1, masonry: true, edge: { color: '#8a6a4a', width: 4 } },
  tierVisual: { fill: '#181f1a', edge: '#54745c' } });
// CULVERT WELL: the open drain-mouth — the crossing between street and duct
// (walkable both tiers, flips on exit). The blot bake sinks the patch into
// the paving (ragged rim, stain speckles) so the drain reads dug, not
// stamped; the culvert_stair prop draws the worked mouth at its heart.
registerRegion({ id: 'culvert_well', walkable: true, blocks: false, label: 'the culvert',
  tier: 1, tierLink: true,
  visual: { fill: '#222824', alpha: 0.95, blot: true, edge: { color: '#54745c', width: 4 } },
  tierVisual: { fill: '#26302a', edge: '#6a8a70' } });
// ROOT DUCT: THE ROOT TIER's bored gallery (the 'roots' under-tier lane —
// engine/tiers.ts, spec in data/massifs.ts): the sewer family in garden
// tongue. The plot's floor above keeps its own face (no visual); the
// root-walled tunnel below shows only through the tier veil.
registerRegion({ id: 'root_duct', walkable: true, blocks: false, label: 'the roots',
  tier: 1,
  tierVisual: { fill: '#171106', edge: '#5c4830' } });
// TAPROOT THROAT: the root tier's crossing — a bore straight down between
// the garden floor and the root gallery (walkable both tiers, flips on
// exit). The blot bake breaks the patch's rim into the lea (turned-earth
// blobs, mulch speckles) so the bore reads dug, not stamped; the
// taproot_throat prop draws the root-lipped mouth at its heart.
registerRegion({ id: 'root_well', walkable: true, blocks: false, label: 'the taproot throat',
  tier: 1, tierLink: true,
  visual: { fill: '#241c10', alpha: 0.95, blot: true, edge: { color: '#5c4830', width: 4 } },
  tierVisual: { fill: '#2a2212', edge: '#7a6444' } });

// TOR GALLERY: a hollow tor's bored tunnel (the massif-bore lane,
// engine/tiers.ts boreMassifTunnels): the mass keeps the CRAG's exact
// surface face — true wall, same granite, the bore invisible from above —
// while the gallery through the rock is the covered tier's alone.
registerRegion({ id: 'tor_gallery', walkable: false, blocks: true, label: 'the tor gallery',
  blocksShot: true, blocksSight: true, tier: 1,
  visual: { fill: '#3d3a31', alpha: 1, edge: { color: '#93886d', width: 5 } },
  tierVisual: { fill: '#16181c', edge: '#7a828c' } });
// TOR MOUTH: the cut stair into the hillside — the crossing between the
// open slope and the gallery (the culvert well's granite twin: walkable
// both tiers, flips on the ladder toggle). Steps bake the descent's read.
registerRegion({ id: 'tor_mouth', walkable: true, blocks: false, label: 'the tor mouth',
  tier: 1, tierLink: true,
  visual: { fill: '#2e2b24', alpha: 0.95, steps: true, edge: { color: '#93886d', width: 4 } },
  tierVisual: { fill: '#1c1f24', edge: '#8a8f98' } });

// --- THE SWITCHBACK SUMMITS (engine/tiers.ts 'switchback' recipe) -------------
// One family, MAX_TIER stories: terrace k is a TRUE WALL to every story
// below it and FLOOR to whoever stands its bench; ramp k is the stepped way
// joining story k-1 to story k (k=1 touches the valley and stays walkable;
// higher stairs are cliff-face to everyone not on their span). The palette
// climbs from valley granite toward the pale, wind-scoured crown — the
// ascent reads at a glance from the zone's front door. Registered as a data
// loop so the family retunes in one place; recipes clamp their level rolls
// to the rows that exist (MAX_TIER in engine/tiers.ts).
{
  const TERRACE_FILL = ['#4c4a3e', '#5a594b', '#6b6c5d', '#7f8274', '#98a094', '#b6c2ba'];
  const TERRACE_EDGE = ['#8e876a', '#9a9478', '#a8a68a', '#b8baa0', '#ccd2c2', '#e0e8e0'];
  const RAMP_FILL = ['#5f5c4c', '#6d6c5c', '#7e7f6e', '#939686', '#aab2a4', '#c6d0c8'];
  for (let k = 1; k <= 6; k++) {
    registerRegion({
      id: `peak_terrace_${k}`, walkable: false, blocks: true, label: 'the terrace',
      blocksShot: true, blocksSight: true, tier: k,
      visual: { fill: TERRACE_FILL[k - 1], alpha: 1, cliff: true, edge: { color: TERRACE_EDGE[k - 1], width: 5 } },
    });
    registerRegion({
      id: `peak_ramp_${k}`, walkable: k === 1, blocks: k > 1, label: 'the switchback',
      tier: k, tierLink: true,
      visual: { fill: RAMP_FILL[k - 1], alpha: 1, steps: true },
    });
  }
}

// --- THE STOREY FABRIC ROWS (engine/storeys.ts — stacked rooms on the tier
// fabric: a building's floor above is the SAME cell one story up) ---------
// STOREY FLOOR: one cell, two floors — the common room below, the guest room
// above (the bridge deck's law worn by a house). No visual: the ground bake
// draws the room beneath; the storey layer draws the floor above live.
registerRegion({ id: 'storey_floor', walkable: true, blocks: false, label: 'the floor above',
  tier: 1 });
// STOREY DECK: the story's floor over a ground-floor WALL (a balcony over a
// porch, a room over a stair closet) — a true wall to the street, floor to
// whoever stands the story.
registerRegion({ id: 'storey_deck', walkable: false, blocks: true, label: 'the floor above',
  blocksShot: true, blocksSight: true, tier: 1 });
// STOREY WALL: a partition hung one story up — open floor to the room
// beneath it, a wall to the story it stands on (THE HANGING WALL).
registerRegion({ id: 'storey_wall', walkable: true, blocks: false, label: 'the wall above',
  hangingFrom: 1 });
// STOREY STAIR: the flight — THE crossing between the ground floor and the
// story (walkable on both; the exit rule + the ladder toggle both serve it,
// exactly as a ramp). Worked timber, never pavement (laid: 'built' keeps
// the ground-sense from reading furniture into it).
registerRegion({ id: 'storey_stair', walkable: true, blocks: false, laid: 'built', label: 'the stair',
  tier: 1, tierLink: true });
// STOREY LANDING: the head of the stair — the story's own floor and NOTHING
// to the ground floor (a closet under the stairs: wall, shot-stop, sight-
// stop). Tier-1-only ground is what makes the flight's far end honest: the
// exit rule flips a climber the moment it steps off the top tread.
registerRegion({ id: 'storey_landing', walkable: false, blocks: true, label: 'the landing',
  blocksShot: true, blocksSight: true, tier: 1 });

// --- THE HIGH BASTION (aether_bastion; kinds in data/massifs.ts) -------------
// BASTION WALL: the Host's citadel curtain — glossy silver coursing under a
// polished rim (the brightest TRUE wall in the register: every other wall is
// the ground's dark bone; this one is ARCHITECTURE wearing light). Bodies,
// shots and sight all stop — a citadel you could shoot through would be a
// pavilion — so the country plays as the massif negotiation at fortress
// scale: you see the silver, you walk AROUND it.
registerRegion({ id: 'bastion_wall', walkable: false, blocks: true, label: 'the bastion wall',
  blocksShot: true, blocksSight: true,
  // Fill authored BRIGHT on purpose: the masonry bake courses most of the
  // surface in mix(fill, black, 0.42) — a mid fill reads slate; only a pale
  // silver base keeps the coursing metallic (measured, not guessed).
  visual: { fill: '#b8c2d8', alpha: 1, masonry: true, edge: { color: '#eef2fc', width: 5 } } });
// GILT PARAPET: the gold balustrade — waist-high glory (the drystone/parapet
// policy in precious metal): bodies never cross, but shots and sight sail
// over, so a gilded court is a prize you duel ACROSS before you find its
// gate. The gold-against-silver counterpoint is the country's palette law.
registerRegion({ id: 'gilt_parapet', walkable: false, blocks: true, label: 'the gilt parapet',
  blocksShot: false, blocksSight: false,
  visual: { fill: '#b08a3e', alpha: 0.92, masonry: true, edge: { color: '#ffd97a', width: 4 } } });
// PANTHEON WALL: the seraph city's white marble — dressed coursing under a
// gold rim (the same pale-fill law as bastion_wall: the masonry bake keeps
// most of the surface near mix(fill, black, 0.42), so only a bright base
// reads MARBLE). A TRUE WALL: the dome and the temple ring stop everything.
registerRegion({ id: 'pantheon_wall', walkable: false, blocks: true, label: 'the pantheon wall',
  blocksShot: true, blocksSight: true,
  visual: { fill: '#e2dcc8', alpha: 1, masonry: true, edge: { color: '#ffd97a', width: 5 } } });
// COLONNADE: marble columns in line — the SEE-THROUGH wall (bodies stop;
// shots and sight thread the columns), the amphitheater's seating and the
// forum's pillar runs. Distinct from gilt_parapet on purpose: gold rail vs
// white columns is the city's material counterpoint.
registerRegion({ id: 'colonnade', walkable: false, blocks: true, label: 'the colonnade',
  blocksShot: false, blocksSight: false,
  visual: { fill: '#d8d2be', alpha: 0.92, masonry: true, edge: { color: '#f8f2de', width: 4 } } });
// --- THE CATHEDRAL (aether_cathedral; the See's own masonry) -----------------
// CATHEDRAL WALL: consecrated alabaster — the See is built PALER than the
// city below it (the pale-fill masonry law, third verse: bastion silver →
// pantheon marble → cathedral alabaster), coursed under a deep auric rim so
// nave and city can never be mistaken mid-fight. A TRUE wall: the house of
// the Highest stops bodies, shots and sight alike.
registerRegion({ id: 'cathedral_wall', walkable: false, blocks: true, label: 'the cathedral wall',
  blocksShot: true, blocksSight: true,
  visual: { fill: '#efe8d8', alpha: 1, masonry: true, edge: { color: '#e8b64e', width: 6 } } });
// GLASS FLOOR: the crystal pavement — WALKABLE WINDOW. The ground baker
// clears these cells like any window kind, so the world far below (the
// cloudsea, the city under the See) shows through the pane you are STANDING
// ON — the floating cathedral's boldest sentence. Physics is plain ground
// (no fall, no policy: the pane HOLDS — transparency is not frailty; the
// frail fringe outside keeps that lesson); only the faint leading between
// panes is painted, since the view below is the floor's whole art.
registerRegion({
  id: 'glass_floor', walkable: true, blocks: false, laid: 'built', label: 'the crystal floor',
  visual: { fill: '#141827', alpha: 1, window: true, edge: { color: '#d8e6f8', width: 3 } },
});
