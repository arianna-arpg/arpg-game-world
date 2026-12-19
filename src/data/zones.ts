// ---------------------------------------------------------------------------
// THE WORLD.
//
// Zones are data: a connected graph of themed areas, each with its own size,
// terrain palette, a LAYOUT of set-piece stamps (rock clusters, cliff runs,
// mud patches, ravines with bridges, ruin rings), monster packs, and an
// OBJECTIVE that decides how the zone plays — clear the packs, survive
// waves, escape a zone that never stops spawning, destroy spawner objects,
// or slay a boss. Monster levels come from the zone, so the graph IS the
// difficulty curve.
//
// Exits with `to: '?'` are FRONTIER portals: stepping through one generates
// a brand-new zone from the named tileset (see data/tilesets.ts) and grafts
// it onto the world graph, one level deeper. The map grows as you explore.
// ---------------------------------------------------------------------------

import type { MonsterRarity } from '../engine/rarity';
import type { AmbientFxSpec } from '../world/ambientFx';
import type { CourseJourney } from '../world/courseStages';
import type { AtlasContext } from '../world/atlas';
import type { ItemRarity } from '../engine/items';
import type { PresenceSpec } from '../engine/presence';
import type { EncounterGroupSpec } from '../engine/encounterGroups';
import type { ZoneFogSpec } from '../engine/fog';
import type { ZoneCreepSpec } from '../engine/creep';
import type { CollapseSpec } from '../engine/collapse';
import type { FluxSpec } from '../engine/flux';
import type { RecoveryPolicy } from '../world/regions';
import type { SpanRowSpec } from '../engine/spans';
import type { TrackSpec } from '../engine/tracks';
import type { CastSealSpec } from '../engine/castseal'; // THE CAST SEAL — the ground's cast law
import type { ZoneGeyserSpec } from '../engine/geysers';
import type { TrapworkSpec } from '../engine/trapworks';
import type { ZoneLiteSpec } from '../engine/lite';
import { dimensionDef } from '../world/dimensions';
import type { WildlifeRow } from './monsters';
import type { HarborholdState } from './harborholds';

/** One roster row. `presence` is the LEVELED-LIST lever (engine/presence.ts):
 *  a weight-vs-level envelope — or a named band — deciding how present this
 *  entry is at the spawn's level. Absent = present at every level. The same
 *  monster can carry different envelopes in different tables; MonsterDef
 *  .presence multiplies on top as its global floor/ceiling. */
export interface PackTableEntry {
  id: string; weight: number; presence?: PresenceSpec;
  /** THE STORY AXIS (engine/tiers.ts storyTable — "harder kin near the
   *  crown" as data): the presence vocabulary verbatim over the tier
   *  fabric's STORY axis — `{ from: 2, fadeIn: 1 }` reads "absent on the
   *  valley floor, full from the second bench", `{ to: 0 }` keeps a grazer
   *  off every deck. Absent = present on every story, and the fold's
   *  identity fast path returns the input table object itself. COLD AT
   *  HEAD (2026-08-06): the live fold site is spawnPacks' pick (world.ts —
   *  deferred; see docs/engine/tiers.md), so rows carrying this change
   *  nothing until that consumer lands. */
  storyPresence?: PresenceSpec;
}

/** A pack SIZE archetype rolled per pack (a weighted spread): lets a zone mix dense
 *  swarms, standard packs, and tiny grazing groups instead of one uniform size band.
 *  The user's "Field = a mixture of tight clusters, grazing pairs, and a smattering." */
export interface PackArchetype { weight: number; size: [number, number]; }

export interface PackSpec {
  /** Mixed tactical replacements; false disables them, an explicit pool curates them. */
  encounterGroups?: EncounterGroupSpec;
  /** How many packs the zone seeds, rolled per visit. */
  count: [number, number];
  /** Monsters per pack (the default band when no `archetypes` spread is set). */
  size: [number, number];
  /** Optional weighted SIZE spread — each pack rolls an archetype, so the zone varies
   *  swarm / standard / grazing groups. Absent = every pack uses the flat `size` band. */
  archetypes?: PackArchetype[];
  /** One type is rolled per pack, so packs read as coherent groups. */
  table: PackTableEntry[];
}

/** Tuning every objective row may carry regardless of kind. */
export interface ObjectiveTuning {
  /** Exit policy override: do the zone's OTHER exits (all but the one you
   *  entered through) stay sealed until the objective is met? Absent = the
   *  kind's OBJECTIVE_SEALS default. Policy is data at both levels — one zone
   *  can seal where its kind doesn't (a special gauntlet), or open where its
   *  kind seals (a boss you may flee). */
  seal?: boolean;
  /** THE CONTEST LAW override (data/objectives.ts CONTEST_CFG → the kind's
   *  own config → this): any dial of the contested-presence discipline the
   *  hold-family kinds run (beacon / rifts / pyres / unearth — enemies in
   *  the ring stall the work, a crowd drains it). `false` waives the law for
   *  this one zone (an authored uncontested stand); absent = the kind's
   *  config. Kinds that hold no ground ignore it. */
  contest?: false | {
    radius?: number; stallAt?: number; drainAt?: number; drainPerSec?: number;
    /** THE RECOUP re-dialed — any subset deep-merges over the kind's own
     *  block; `false` waives it for this one zone (contested time simply
     *  lost — the pre-recoup stand). */
    recoup?: false | { boost?: number; capFrac?: number; drainRefund?: number };
  };
  /** THE ADOPTIVE LANE's waiver (data/objectives.ts ADOPT_CFG): `false` keeps
   *  a bare rolled 'clear' exactly as authored even when the mint stands an
   *  adoptable feature (a lair's den mouth, an apex native's ring). Absent =
   *  the lane's law: only a BARE rolled cull may be adopted over, and only
   *  when the feature actually stands — adoption, never dependency. */
  adopt?: boolean;
}

/** What the zone asks of you. Whether an UNMET objective seals the exits is
 *  POLICY, not physics: OBJECTIVE_SEALS below (per kind) + the per-zone `seal`
 *  override. Progress on unsealed objectives rides Zone Memory instead of a
 *  locked door — leaving mid-fight costs nothing but the walk back. */
export type ObjectiveSpec = (
  /** A sanctuary: nothing spawns, nothing seals, nothing is asked. */
  | { kind: 'safe' }
  /** NO ask at all: a HOSTILE ground with no errand — the population spawns
   *  like anywhere else, but nothing ever completes, nothing pays (no clear
   *  bounty, no chest), and exits never seal. The vocabulary for "just
   *  terrain": pit-dropped hollows (PIT_CFG.dropCave.objective) and any
   *  future pocket that is a place, not a task. `label` overrides the HUD's
   *  default line. */
  | { kind: 'none'; label?: string }
  /** THE CULL: fell a SHARE of the ground's counted population — the ask is
   *  "kill N here", never "find the last body" (that hunt belongs to the
   *  bounty writ's named marks). N derives ONCE, on fresh ground: an authored
   *  `need` (flat, or a [min,max] band rolled off the layout rng — the
   *  offering's idiom) wins; otherwise a `frac` share of the standing counted
   *  population, clamped to CLEAR_CFG's band (data/objectives.ts). The tally
   *  and the stamped ask both ride Zone Memory, so a thinned field never
   *  shrinks its own ask on re-entry. ANY counted death feeds the tally,
   *  credited or not — a faction brawl does your work (the writ's honesty).
   *  An EMPTIED floor always completes regardless of the tally (the mercy
   *  floor: sparse ground can never ask more than it holds). `all: true` is
   *  the classic ask — the empty floor IS the objective, no scoreboard (an
   *  authored gauntlet's lever). */
  | { kind: 'clear'; need?: number | [number, number]; frac?: number; all?: boolean }
  /** Survive N waves (0 = endless — the original arena mode). A boss cadence
   *  is DATA: every `bossEveryWaves` waves, `bossId` emerges (The Pit's lord
   *  every 5th — any future survival arena declares its own, no engine edit).
   *  `frenzy: false` opts this arena out of the wave-frenzy overlay
   *  (data/waves.ts) — default is the full already-hunting crash. */
  | { kind: 'waves'; waves: number; bossEveryWaves?: number; bossId?: string; bossArrival?: import('./arrivalArt').ArrivalForm; frenzy?: boolean;
      /** Optional final-wave cue, otherwise selected from the zone tileset. */
      assaultFinish?: import('./assaultFinish').AssaultFinish }
  /** Enemies trickle in forever; leave by a route other than the entry.
   *  `exit: 'any'` explicitly allows retreat to complete an authored escape.
   *  With no entry route (e.g. waypoint arrival), any normal exit qualifies. */
  | { kind: 'escape'; interval: [number, number]; exit?: 'onward' | 'any';
      /** Arrival trail on the far side of a successful crossing. */
      escapeWake?: import('./escapeWake').EscapeWake }
  /** Destructible spawner objects seed the zone; destroy them all. */
  | { kind: 'spawners'; spawnerId: string; count: [number, number] }
  | { kind: 'boss'; id: string; levelBonus?: number; uber?: UberPolicy; promote?: BossPromote;
      /** Restart an unfinished body/phase/part encounter on re-entry. */
      arenaBossRetry?: 'restart' }
  /** Dormant SURVEY SPIRES stand at POIs: hold your ground beside one and it
   *  charges (seconds PER STONE: chargeSec → the 'beacon' transit row →
   *  BEACON_CFG); banked charge LURES idle wanderers toward the glow (the
   *  world's own population is the pressure — no waves, no bonus spawns).
   *  When EVERY stone is full the objective flares and SURVEYS the overworld
   *  within `revealRadius` map units (charts '?' frontiers, lifts
   *  concealment, marks map intel). `count` 1 (default) is the lone spire;
   *  2+ is the ATTUNEMENT CIRCUIT — smaller waystones, the fight migrating
   *  stone to stone as the lure follows your work. All numbers default from
   *  data/beacons.ts BEACON_CFG. */
  | {
    kind: 'beacon'; count?: number; chargeSec?: number; lureRadius?: number; revealRadius?: number;
    /** THE RECON CAP: how many new nodes the finished survey reveals — a
     *  seeded random assortment inside the pulse (BEACON_CFG.revealCount). */
    revealCount?: number;
    /** THE OPERATION'S PRESSURE (BEACON_CFG.reinforce): the reinforcement
     *  trickle's dials, any subset — or `false` for an unbled operation. */
    reinforce?: false | {
      every?: [number, number]; batch?: [number, number]; cap?: number;
      mixFactions?: readonly string[]; mixChance?: number;
      radius?: [number, number]; levelBonus?: number;
      /** THE PRESSURE RAMP opt-out: `false` keeps the flat trickle at any
       *  level (data/objectives.ts PRESSURE_RAMP scales it by default). */
      levelScale?: boolean;
    };
  }
  /** ESCORT THE CARAVAN: a cart waits DORMANT (immobile, immune) by the gate
   *  you entered through; linger beside it and the procession sets out down a
   *  carved gravel way toward the far exit. Robbers converge — the zone's own
   *  population is drawn to the goods, and bandit ambushes puff from the
   *  smoke as it rolls. The cart arriving intact completes the objective;
   *  the cart destroyed LOSES it (objectiveLost — the bounty is forfeit, the
   *  roads never lock, the zone's TTL refresh deals a fresh caravan). All
   *  numbers default from data/processions.ts PROCESSION_CFG. */
  | { kind: 'procession'; cargo?: import('./convoyArt').ConvoyLoad; robbers?: PackTableEntry[]; puffEvery?: [number, number]; speedMul?: number }
  /** THE BOUNTY WRIT: `count` of the zone's own bodies walk it as MARKED
   *  QUARRY — named (the nemesis vocabulary), promoted to `rarity`, roaming
   *  with the population. Claim every writ (any death counts — the world is
   *  allowed to do your work) and the objective completes. The hunt is pure
   *  population state: Zone Memory resumes a half-claimed writ with the SAME
   *  named marks at the same wounds, for free. Numbers default from
   *  data/bounties.ts BOUNTY_CFG. */
  | { kind: 'bounty'; count?: [number, number]; rarity?: MonsterRarity; stacks?: number }
  /** OFFERINGS TO THE ALTAR: an altar from the registry (data/shrines.ts —
   *  `altarId` pins one; absent = a weighted roll, so a storm or gilded altar
   *  reshapes the whole ask) stands at a POI. Kills WITHIN ITS FIELD power
   *  it, `need` deep — any death counts, credited or not, ambient or not
   *  (a migration herd stampeding through, or the storm's own bolts, feed it
   *  too). Nothing left alive before it's sated? The objective STALLS — not
   *  lost, just hungry — until a world event brings new blood. Numbers
   *  default from data/objectives.ts OFFERING_CFG. */
  | { kind: 'offering'; need?: [number, number]; altarId?: string }
  /** AN ACTIVITY PUZZLE (engine/puzzles.ts — the puzzle fabric): the zone
   *  stands up one of its riddles as THE ask — a lights-out lattice to
   *  kindle, a refrain to answer, a chord to attune. `puzzle` pins a
   *  PUZZLES preset (data/puzzles.ts); absent, the zone rolls from its own
   *  `ZoneDef.puzzles` rows (folded from TilesetDef.puzzles at mint), so
   *  the biome's repertoire IS the objective pool. Roads stay open (the
   *  riddle waits); the chest banks on the solve. */
  | { kind: 'puzzle'; puzzle?: string }
  /** THE BESIEGED WAYPOINT (data/leyline.ts LEYLINE_CFG): the zone's
   *  waypoint stands SEVERED — a SIPHON (a promoted champion of the zone's
   *  own table by default; `id` pins a def) has latched onto the leyline
   *  and drinks the node dry, tethered to its theft (the drawn beam) and
   *  posted beside it. The waypoint refuses attunement while the siphon
   *  lives; fell it and the leyline reattaches on the spot. State is PURE
   *  POPULATION (the bounty's honesty — any death counts, the wounded thief
   *  rides Zone Memory free). Worldgen mints leyline ground WITH a waypoint
   *  by construction; vetoed ground (waypointless dimensions, exclusion
   *  discs) degrades the roll to 'clear'. */
  | { kind: 'leyline'; id?: string; rarity?: MonsterRarity; stacks?: number; levelBonus?: number }
  /** SEAL THE RIFTS (data/rifts.ts RIFT_CFG): `count` seeping tears stand
   *  at POIs, each POURING the zone's own underside (small bounded groups
   *  on a clock) until SEALED — presence beside a tear builds its seal
   *  under the contest law (the pour itself fights the work). Sealed tears
   *  stay sealed (the charge array rides Zone Memory). */
  | { kind: 'rifts'; count?: [number, number]; sealSec?: number }
  /** KINDLE THE PYRES (data/pyres.ts PYRE_CFG): `count` cold fire-bowls
   *  stand dark at POIs; presence beside one kindles it (the contest law
   *  applies — a crowded pyre won't take the flame). A LIT pyre is a REAL
   *  registered lightwell: on gloaming ground it feeds the LIGHT meter,
   *  everywhere it is a lamp the dark must respect. */
  | { kind: 'pyres'; count?: [number, number]; kindleSec?: number }
  /** UNEARTH THE CACHES (data/digsites.ts DIG_CFG): `count` burial mounds
   *  hide their spoil at POIs; presence digs each open (contested — the
   *  dead dislike shovels), the opened mound SPILLS (through the spoils
   *  law) and may SPRING an ambush of the zone's own kin. */
  | { kind: 'unearth'; count?: [number, number]; digSec?: number }
  /** THE ADOPTED ASK (THE ADOPTIVE LANE, data/objectives.ts): the zone's ask
   *  IS a feature its own mint stood up — never rolled from tileset weights
   *  (weight rows naming it are a data error; validate refuses them) and
   *  never placing anything of its own. `maybeAdoptObjective` stamps this at
   *  zone load over a BARE rolled 'clear' when an adoptable feature actually
   *  stands: a lair's DEN MOUTH (`mouthKind` — complete the den country
   *  behind the door; completion = the den's own objective done, read off
   *  the derived pocket id) or an apex native's IN-ZONE claim (`kin` — the
   *  claim's resident def ids; pure population, any death counts, wounded
   *  keepers ride Zone Memory free). `lairId` names the claim's registry row
   *  (engine/lairs.ts), `title` its prose name — stamped on the spec so
   *  every reader (HUD, map pane, chevron) speaks it without a registry in
   *  hand. Zero new persistence: dens complete via completedObjectives,
   *  hunts via the living population. */
  | { kind: 'lair'; lairId: string; title: string; mouthKind?: string; kin?: string[] }
  /** THE ADOPTED GUEST (THE ADOPTIVE LANE's PACKAGE CLASS, data/objectives.ts
   *  registerPackageAsk): the zone's ask IS a roving content-package presence
   *  its ground actually hosts — the fracture standing on this ground is the
   *  debut. Never rolled from tileset weights (validate refuses a row — the
   *  ADOPTIVE_ONLY law) and never placing anything of its own: the package's
   *  spawn/seat logic is byte-untouched, adoption is a load-time chance over
   *  a BARE rolled 'clear' (her law: adoption, never dependency). `pkg` names
   *  the registered row, `key` the exact standing guest (a replaced guest
   *  reads stale and the ask hands back rather than silently rebinding),
   *  `title` its prose name — stamped on the spec so every reader speaks it
   *  without a registry in hand. Completion is the SURVIVE CONTRACT (engage
   *  the guest, live to the end of its run — its own success/fail verdict is
   *  its own business); a guest gone unanswered REVERTS the ask to the bare
   *  cull (the transience doctrine — the zone is always completable). */
  | { kind: 'package'; pkg: string; key: string; title: string }
  /** THE ADOPTED VENTURE (THE ADOPTIVE LANE's VENTURE CLASS, data/objectives.ts
   *  registerVentureAsk — Arianna's ruling, 2026-08-04): the zone's ask IS a
   *  standing winnable-or-LOSABLE feature its ground actually hosts — the
   *  sealed holdfast gate is the debut ("open the holdfast"). Never rolled
   *  from tileset weights (validate refuses a row — the ADOPTIVE_ONLY law)
   *  and never placing anything of its own: the fabric's spawn/lifecycle
   *  logic is byte-untouched, adoption is a load-time chance over a BARE
   *  rolled 'clear'. `venture` names the registered row, `key` the exact
   *  standing venture (a replaced venture reads stale and the ask hands
   *  back rather than silently rebinding), `title` its prose name — stamped
   *  on the spec so every reader speaks it without a registry in hand.
   *  Completion is the venture's OWN resolution ('won' — the toll paid, the
   *  gate opened, read off the fabric's own state); THE FAIL ARM is the
   *  class's defining grammar: the player's own actions may explicitly FAIL
   *  it ('lost' — the wardens murdered, the gate held), and a lost venture
   *  hands the ask back to the bare cull IN-VISIT — no completion, no
   *  punishment, the zone completable the ordinary way. Player agency is
   *  the point: the bloody road is legitimate, it just isn't THIS road. */
  | { kind: 'venture'; venture: string; key: string; title: string }
) & ObjectiveTuning;

/** Per-kind DEFAULT exit policy: does an UNMET objective seal the zone's other
 *  exits? Bosses keep the classic arena commitment; everything else leaves the
 *  roads open — "crossing a zone boundary never punishes you" extends to
 *  objectives now that wave/spawner progress rides Zone Memory. A zone's
 *  ObjectiveTuning.seal overrides its kind's row. */
export const OBJECTIVE_SEALS: Record<ObjectiveSpec['kind'], boolean> = {
  safe: false, none: false, clear: false, waves: false, escape: false, spawners: false,
  boss: true, beacon: false, procession: false, bounty: false, offering: false,
  puzzle: false,
  // The hold-family + siege kinds keep the roads open: the ground itself is
  // the commitment (a severed waypoint punishes nothing but fast travel).
  leyline: false, rifts: false, pyres: false, unearth: false,
  // THE ADOPTED ASK never seals: the claim stands where it stands — walking
  // away costs the bounty's wait, never the road (the leyline's doctrine).
  lair: false,
  // THE ADOPTED GUEST never seals BY LAW: a transient presence (the
  // registerPackageAsk class) that idles out or moves on hands the ask back —
  // a sealed door over a guest that may leave would be a softlock, so the
  // roads stay open structurally, never by tuning.
  package: false,
  // THE ADOPTED VENTURE never seals BY LAW: an ask the player may explicitly
  // FAIL (THE FAIL ARM hands it back to the cull) must never hold a door,
  // and walking on past a toll-gate is itself a road (the holdfast's own
  // pitch: pay, fight, or walk on).
  venture: false,
};

/** Kinds whose ask can END WITHOUT COMPLETION — an explicit fail (the
 *  venture's slaughtered wardens) or an unanswered guest (the package's
 *  hand-back): the ask reverts to the bare cull and the zone completes the
 *  ordinary way. THE FORFEIT LAW (her ruling 2026-08-05) refuses these a
 *  seal STRUCTURALLY, per-zone `seal: true` included: an ask with a
 *  fallback must never hold a door, or failing it on purpose and then
 *  completing the fallback would buy the passage the original ask priced —
 *  the toll's opportunity cost traded for nothing. A future kind that
 *  grows a hand-back joins this set the day it does. */
const FALLBACK_KINDS = new Set<ObjectiveSpec['kind']>(['venture', 'package']);

/** Does this zone's UNMET objective seal its exits? (An endless arena never
 *  seals — there is nothing to finish; a fallback-bearing ask never seals —
 *  THE FORFEIT LAW above, override-proof.) */
export function objectiveSeals(o: ObjectiveSpec): boolean {
  if (FALLBACK_KINDS.has(o.kind)) return false;
  if (o.kind === 'waves' && o.waves === 0) return false;
  return o.seal ?? OBJECTIVE_SEALS[o.kind];
}

/** Escape credit uses resolved destination identity, like the exit-seal
 *  policy. All portals back to the arrival zone count as retreat. */
export function escapeExitAllowed(o: ObjectiveSpec, entryFrom: string | null, destination: string): boolean {
  return o.kind === 'escape' && (o.exit === 'any' || destination !== entryFrom);
}

/** THE MAP READ — how each objective kind announces itself on the world map's
 *  zone pane BEFORE you walk in: a glyph + a static "what this ground asks"
 *  phrase. No live progress here (that's World.objectiveText(), the in-zone
 *  HUD line) — this is the chart's promise, not the fight's scoreboard. A
 *  Record over the kind union so a new kind can't ship unreadable — the
 *  compiler demands its row, exactly like OBJECTIVE_SEALS above. */
export const OBJECTIVE_READS: Record<ObjectiveSpec['kind'], { glyph: string; read: string }> = {
  safe: { glyph: '⌂', read: 'sanctuary' },
  none: { glyph: '·', read: 'open ground, nothing asked' },
  clear: { glyph: '⚔', read: 'cull the population' },
  waves: { glyph: '≋', read: 'survive the assault' },
  escape: { glyph: '⇥', read: 'leave through a different exit' },
  spawners: { glyph: '✸', read: 'destroy the spawners' },
  boss: { glyph: '☠', read: 'a lair' },
  beacon: { glyph: '◬', read: 'charge the survey spire' },
  procession: { glyph: '⛟', read: 'escort the caravan' },
  bounty: { glyph: '✜', read: 'hunt the marked quarry' },
  offering: { glyph: '♨', read: 'feed the hungering altar' },
  puzzle: { glyph: '❖', read: 'answer the riddle' },
  leyline: { glyph: '◈', read: 'the waypoint is besieged: fell the siphon' },
  rifts: { glyph: '⟁', read: 'seal the seeping rifts' },
  pyres: { glyph: '✶', read: 'kindle the cold pyres' },
  unearth: { glyph: '⛏', read: 'unearth the buried caches' },
  // THE UNTITLED CLAIM (2026-08-07): the lair read stays BARE — no title
  // composed on (objectiveRead below); the mouth's visual is the identity.
  lair: { glyph: '☖', read: 'natives claim this ground' },
  // The ADOPTED GUEST (registerPackageAsk) — title composed on in objectiveRead.
  package: { glyph: '☄', read: 'a roving power claims this ground' },
  // The ADOPTED VENTURE (registerVentureAsk) — title composed on in objectiveRead.
  venture: { glyph: '⚑', read: 'a warded prize stands here' },
};

/** Resolve a spec to its pane read, honoring the spec-level refinements the
 *  static table can't know (endless arenas, authored 'none' labels, the
 *  waystone circuit). Boss NAMES stay a call-site concern — the panel owns
 *  the MONSTERS import and its own spoiler policy. */
export function objectiveRead(o: ObjectiveSpec): { glyph: string; read: string } {
  const base = OBJECTIVE_READS[o.kind];
  if (o.kind === 'none' && o.label) return { glyph: base.glyph, read: o.label };
  if (o.kind === 'escape' && o.exit === 'any') return { glyph: base.glyph, read: 'find the way out' };
  // The authored full-clear (`all: true`) promises the classic ask; the pane
  // never knows the cull's N (need derives from ground not yet walked).
  if (o.kind === 'clear' && o.all) return { glyph: base.glyph, read: 'clear the area' };
  if (o.kind === 'waves') {
    return { glyph: base.glyph, read: o.waves === 0 ? 'endless waves' : `survive ${o.waves} waves` };
  }
  if (o.kind === 'beacon' && (o.count ?? 1) > 1) {
    return { glyph: base.glyph, read: `attune the waystone circuit (${o.count})` };
  }
  // The ADOPTED GUEST (registerPackageAsk) and the ADOPTED VENTURE
  // (registerVentureAsk) carry their prose name ON the spec (`title` —
  // stamped at adoption), so the pane names the ground without a registry.
  // THE UNTITLED CLAIM (her ruling, 2026-08-07): the adopted LAIR does
  // NOT — its identity lives in the mouth's own distinct visual, so the
  // pane keeps the bare read (the spec's `title` stays data, never prose).
  if (o.kind === 'package' || o.kind === 'venture') return { glyph: base.glyph, read: `${base.read}: ${o.title}` };
  return base;
}

/** Which kinds bank a sealed objective CHEST (the treasure that unlocks on
 *  completion). DECOUPLED from exit-sealing on purpose: a waves zone no longer
 *  locks its roads, yet still stakes its reward. Endless arenas never do —
 *  nothing completes. The ADOPTED ask ('lair') deliberately stakes NO parent
 *  chest: the claim's own hoard IS the reward (the barrow's cache floor, the
 *  lair_hoard the alphas pay, the den country's own chests) — a second
 *  payout stapled onto the parent would double-pay the same feature. The
 *  ADOPTED GUEST ('package' — registerPackageAsk) likewise: the package pays
 *  its own way (the fracture's chasm seals + run-through bounty), and the
 *  chest gate's extra load draw would shift layout streams besides. The
 *  ADOPTED VENTURE ('venture' — registerVentureAsk) the same: the venture's
 *  own resolution is the pay (the holdfast's purchased pocket), and a chest
 *  on a fail-armed ask would either be forfeited by the fail (a punishment
 *  her ruling forbids) or paid by the cull the fail hands back to
 *  (double-pay) — no coherent seat exists. */
export const OBJECTIVE_CHEST_KINDS: ReadonlySet<ObjectiveSpec['kind']> =
  new Set<ObjectiveSpec['kind']>(['boss', 'spawners', 'waves', 'beacon', 'procession', 'bounty', 'offering', 'puzzle',
    'leyline', 'rifts', 'pyres', 'unearth']);

export function objectiveEarnsChest(o: ObjectiveSpec): boolean {
  if (o.kind === 'waves' && o.waves === 0) return false;
  return OBJECTIVE_CHEST_KINDS.has(o.kind);
}

/** OPT-IN difficulty spike: promote the boss to an elite RARITY at spawn, optionally
 *  STACKING it (each stack re-applies the rarity's stat mods, compounding life/damage)
 *  — the lever for cranking a boss harder later WITHOUT touching its base def. Absent
 *  = a plain (un-promoted) boss. */
export interface BossPromote {
  rarity: MonsterRarity;
  /** How many times to apply the rarity's stat mods (default 1). 2+ = a true spike. */
  stacks?: number;
}

/** ONE-SHOT BOSS lifecycle (reusable seam): when set on a boss objective, the kill
 *  is RECORDED and the boss never returns — `scope:'account'` makes it forever-dead
 *  across every character on the account (an account-ledger key); `scope:'world'`
 *  makes it once-per-run/save (rides the persistent completedObjectives set). Absent
 *  = a normal REPEATABLE boss (re-fightable every entry — the Unmade's mode). */
export interface UberPolicy {
  scope: 'account' | 'world';
  /** Ledger key for account scope (defaults to `uber:<bossId>`). */
  key?: string;
}

/** Set-piece stamps the built-in level generator registers out of the box. */
export type KnownStampKind =
  | 'rocks' | 'cliff' | 'mud' | 'chasm' | 'ravine' | 'ruin'
  | 'swamp' | 'bog' | 'water' | 'ice' | 'river' | 'camp'
  | 'trees' | 'grove' | 'grass' | 'brush' | 'structure'
  // Biome-expansion stamps (batch 6)
  | 'sand' | 'vines' | 'thicket' | 'tombstone' | 'palm' | 'lava'
  | 'shallows' | 'cave'
  // Hazard set-pieces (crystal laser shards, volcanic lava vents)
  | 'crystal' | 'lava_vent'
  // Flesh-biome themed clutter (organic pods, bone struts, viscera pools)
  | 'flesh_pod' | 'bone' | 'gore'
  // Volcanic-biome themed clutter (obsidian shards, ash patches, ember vents)
  | 'obsidian' | 'cinder' | 'ember_vent'
  // Marine/deep-sea clutter (kelp beds, coral heads, rocky outcroppings)
  | 'kelp' | 'coral' | 'sea_rock'
  // The ship-deck kit (the Wraithsail's boarding decks)
  | 'ship_mast' | 'cargo_stack'
  // Mycelia fungal clutter (towering caps, puffing spore-pods, glow-caps, hyphal mats, spires)
  | 'giant_mushroom' | 'spore_pod' | 'glow_cap' | 'mycelial_mat' | 'fruiting_tower'
  // Data-driven composite clusters (engine/levelgen registerCluster).
  | 'cluster'
  // Geographic landmark recipes (engine/levelgen registerLandmark).
  | 'landmark'
  // Patterned arrangements along anchor chains (engine/levelgen registerFormation).
  | 'formation'
  // NEGATIVE SPACE: a reserved glade every later placement flows around.
  | 'clearing';

/** Open stamp vocabulary: the known kinds keep autocomplete/typo resistance, and a
 *  registered package stamp (registerStamp) rides the same field. Every layout entry
 *  is boot-validated against the live registry (validateStamps), so the safety net
 *  the closed union provided moves to the validator rather than silently vanishing. */
export type StampKind = KnownStampKind | (string & {});

/** Placement checks a stamp may relax (the "rule-breaker" stamp-object). Each entry
 *  names ONE gate findSpot/clearOf/inReserved normally enforces:
 *    'border'      — may hug/overhang the arena border (sample rect widens)
 *    'portalClear' — may sit near the entry/exit portals (portal-clear splice spares it)
 *    'reserved'    — may overlap reserved structure footprints
 *    'solids'      — skips the solid-overlap spacing test entirely
 *    'spacing'     — keeps the test but with zero gap
 *    'walk'        — may land on non-walkable grid cells
 *    'forbid'      — ignores the kind's forbidOn ground list
 *    'clearway'    — may stand ON a traveled way (the clearway carve spares the
 *                    pieces, tagged `waive`: an authored blockade across a road)
 *    'habitat'     — ignores the kind's ground affinity (a DELIBERATELY inundated
 *                    biome beds kelp on dry land; pieces tagged, genqa honors) */
export type StampIgnoreRule =
  | 'border' | 'portalClear' | 'reserved' | 'solids' | 'spacing' | 'walk' | 'forbid'
  | 'clearway' | 'habitat';

export interface StampRuleOverride {
  ignore?: StampIgnoreRule[];
  /** Override the kind's registry spacing for this stamp only. */
  spacing?: number;
  /** Replace (not merge) the kind's forbidOn ground list for this stamp only. */
  forbidOn?: string[];
  /** Site this stamp on WALKABLE grid cells even though its kind's rule
   *  doesn't demand it (the inverse of ignore:'walk') — a carved winding
   *  zone pours its pools into the channels instead of the solid rock, so
   *  the habitat-bound flora that follows has beds it can reach. Grid zones
   *  only; convex zones have no walk field and are untouched. */
  walkOnly?: boolean;
}

/** STRATA gate on a layout entry: the stamp only SITES inside a band of a
 *  registered generation field (levelgen registerGenField) — terrain layering
 *  as data. `radial` bands ring the arena (rim beaches, ash cores), `axisX`/
 *  `axisY` grade across it, `noise` patches it, `shore` hugs liquid bodies
 *  laid by EARLIER entries (order matters — the ground-before convention).
 *  The gate applies to the entry's own siting draws; a poured body may still
 *  organically spill past the band edge. Open registry: a package field
 *  (elevation, climate…) joins with one registerGenField call. */
export interface WhereSpec {
  field: string;
  /** Inclusive normalized band (defaults 0..1). */
  min?: number;
  max?: number;
  /** Factory knobs forwarded to the field (noise scale/seed, shore kinds/reach…). */
  params?: Record<string, unknown>;
}

/** A blend WEIGHT-FIELD shape (the blend fabric, engine/blend.ts): HOW the
 *  partner tileset's share runs across the arena. `kind` names a registered
 *  shape (axisX/axisY transition ramps, radial core/rim, pockets Voronoi
 *  tessellation, noise patchwork — open registry); the post-ops compose on
 *  any shape. Pure data — compiled per zone off (arena, seed). */
export interface BlendFieldSpec {
  kind: string;
  /** Shape knobs forwarded to the field factory (from/to fractions, span,
   *  coverage, scale…) — each shape documents its own. */
  params?: Record<string, unknown>;
  /** Domain WARP: organic boundary wobble (amp in world units, scale = noise
   *  feature size). Absent = the modular default; amp 0 = ruler-straight. */
  warp?: { amp?: number; scale?: number };
  /** Remap the shape's 0..1 through [lo, hi] — harden a ramp into a front
   *  line (band [0.45, 0.55]) or soften a tessellation. */
  band?: [number, number];
  /** Flip the field (the partner claims the other end). */
  invert?: boolean;
}

/** A ZONE BLEND (the blend fabric): this zone interleaves a PARTNER tileset's
 *  theme + kit + packs across its arena by the weight field — 0 reads fully
 *  as the zone's own tileset, 1 fully as the partner. Durable on the def
 *  (persists + replays like theme/layout); resolved at mint from
 *  TilesetDef.blend or authored directly by a mint. No pair is hardcoded:
 *  `with` is a structural tileset-id ref, validated at boot. */
export interface BlendSpec {
  /** The partner TILESET id whose theme/kit/packs interleave. */
  with: string;
  field: BlendFieldSpec;
  /** Partner share of the merged pack table (0..1). Absent = the field
   *  shape's nominal mean coverage. */
  packs?: number;
}

export interface StampSpec {
  kind: StampKind;
  count: [number, number];
  /** rocks / water / trees: radius range override. */
  radius?: [number, number];
  /** structure stamps: which blueprint to raise (data/structures.ts). */
  structure?: string;
  /** cluster stamps: which registered ClusterDef to scatter (engine/levelgen). */
  cluster?: string;
  /** landmark stamps: which registered LandmarkDef to raise (engine/levelgen). */
  landmark?: string;
  /** Per-stamp placement-rule relaxations (see StampRuleOverride). */
  rules?: StampRuleOverride;
  /** formation stamps: which registered FormationDef to lay (engine/levelgen). */
  formation?: string;
  /** STRATA: site this entry only inside a gen-field band (see WhereSpec). */
  where?: WhereSpec;
  /** COMPOSITION entries only: anchor this entry on the named shared SITE
   *  declared by the owning CompositionDef (site-aware stamps: clearing/
   *  formation/cluster). Meaningless on tileset/zone layout rows — boot
   *  validation flags it there. */
  at?: string;
  /** BLEND SIDE (the blend fabric, engine/blend.ts): which end of a blended
   *  zone's weight field this entry belongs to — 'base' sitings thin as the
   *  partner takes over, 'with' sitings thin toward the base end, 'any' opts
   *  out of the gate entirely. The mint's compose step tags untagged rows;
   *  authored rows may pre-declare. Meaningless (ignored) in unblended zones. */
  blend?: 'base' | 'with' | 'any';
  /** AUTHORED COURSE stamps (`kind: 'course'` — engine/levelgen stampCourse):
   *  the polyline the ground follows, in zone units. A hand-authored zone's
   *  brook or paved lane is DATA on the row, never a roll against the arena
   *  (the town's brook must not move when the town grows). */
  path?: { x: number; y: number }[];
  /** course stamps: the ground laid along the path (water, paved_way, road…). */
  lay?: string;
  /** course stamps over a liquid: plank spans laid ACROSS the course at these
   *  path fractions (0..1) — the bridge the way over the brook rides. */
  spans?: number[];
  /** course stamps: a way that wears NO wayside dress (layoutParams.wayside —
   *  engine/levelgen layWaysideDress — skips its discs as it skips an
   *  overgrown stretch): the town's door lane, which THE DOOR LANE LAW keeps
   *  bare of posts (data/townBuild.ts TownWay.bare). */
  bare?: true;
}

/** A structure CHANCE a zone rolls at generation (merged from tileset + biome
 *  data at mint, or authored directly on a ZoneDef). chance 0 = never scatter-
 *  rolled but still in the zone's bastion pool (a bastion-only def). */
export interface StructureRoll {
  structure: string;
  chance: number;
  count?: [number, number];
}

/** A geographic-landmark CHANCE (same merge + roll discipline as structures). */
export interface LandmarkRoll {
  landmark: string;
  chance: number;
  count?: [number, number];
}

/** A whole-zone COMPOSITION pick (same merge + roll discipline as structures/
 *  landmarks): the zone rolls each entry's chance at generation; hits stamp
 *  their coordinated bundle (engine/levelgen registerComposition) around
 *  shared sites. A bundle's own `when` geo-gate may still stand it down. */
export interface CompositionRoll {
  composition: string;
  chance: number;
}

/** A zone's SECRET-HOLLOWS budget (the hollows fabric — engine/levelgen
 *  stampHollows): how many secrets a GRID layout tries to wall up, and the
 *  weighted table of registered reveal kinds (data/hollows.ts) each rolls.
 *  Best-effort: a cramped grid places fewer than rolled, never breaks. */
export interface HollowRollSpec {
  count: [number, number];
  table: Record<string, number>;
}

/** A TRAVELED-WAY annotation (ZoneDef.exitRoads): carve a worn road from a
 *  source portal to the annotated exit at generation time — the forest
 *  game-trail fabric lifted into a per-exit, any-system seam (layoutRecipes.
 *  carveApproachRoad). Every knob is data; a spec with no fields is the
 *  stock gravel trail. */
export interface ExitRoadSpec {
  /** Which portal the road sets out from: the layout's entry anchor, or the
   *  nearest/farthest OTHER portal to the destination (default 'entry').
   *  Whichever is picked, a source sitting ON the destination re-picks the
   *  farthest distinct anchor, so the way always spans real ground. */
  from?: 'entry' | 'nearest' | 'farthest';
  /** Doodad kind chained along the way (default 'road' — the gravel path:
   *  path-mode blend, moveScale, the one worn-ground implementation). */
  kind?: string;
  /** Per-disc radius band (default [16, 22] — the game-trail gauge). */
  radius?: [number, number];
  /** wanderPath knobs (defaults mirror the forest trails). */
  step?: number; wobble?: number; bowFrac?: number;
  /** OVERGROWTH override for this way alone (0..1 wild share, rolled in
   *  runs — see levelgen wayRoller). Absent = the zone's own dial
   *  (layoutParams.overgrowth). A Holdfast's KEPT road pins 0: kept means
   *  kept. */
  overgrowth?: number;
}

export interface ZoneExitDef {
  /** Destination zone id — or '?' for an ungenerated frontier. */
  to: string;
  side: 'n' | 's' | 'e' | 'w';
  /** 0..1 position along that side (default 0.5 = centered). */
  at?: number;
  /** Frontier portals: which tileset the new zone generates from. */
  tileset?: string;
  /** A LOCK id (a Holdfast). While the lock holds, this exit is sealed (isExitLocked)
   *  AND the eager web never charts it (a fortified, opt-in bonus exit you must earn).
   *  Resolved against the lock owner's overlay (HoldfastField). Absent = a normal exit. */
  lock?: string;
  /** Off-axis portal placement OVERRIDE (normalized 0..1 arena fractions), decoupled
   *  from `side` so a non-cardinal locale still draws a sane map road from `side`.
   *  Absent (the norm) = the cardinal side+at placement. Shared by entry, layout,
   *  and live portals through World.placeExit. */
  posFrac?: { fx: number; fy: number };
  /** A DECLARED cross-dimension road (a dimension gate's way home). Dimensions are
   *  sealed world-states: every mint/link guard refuses an exit whose destination
   *  lives in another dimension UNLESS it carries this marker — set only by the
   *  gate mint (ZoneSpec.gateCross). An unmarked cross-edge is a bug: placeExit
   *  refuses to open it and warns, so a bad save self-heals visibly. */
  crossDim?: true;
  /** THE NOTARY'S DEED (the sealed-shores law): this road into a
   *  static-exits zone was cut DELIBERATELY (World.notarizeRoad — a quest,
   *  an event) and survives the zone's exit reconciles; an unmarked road
   *  into sealed shores is web accretion and heals away. Set only by the
   *  notary, persisted with the exit. */
  notarized?: true;
  /** A DECLARED one-way road: the author MEANS for this door to have no
   *  return — `to` deliberately never exits back here (a drop, a chute, a
   *  ceremonial way out). Read ONLY by the boot reciprocity census
   *  (validate.ts), which otherwise flags an exit whose known destination
   *  never points back; runtime behavior is untouched (the web's link paths
   *  keep forging missing back edges in saves via World.linkBackTo either
   *  way). Lives on the exit row so the validator never grows a zone-id
   *  allowlist. */
  oneWay?: true;
}

/** One UNDER-ROAD row (ZoneDef.underways — the rooted web): the far surface
 *  node this zone's span mouth reaches below ground, and the span (shared
 *  pocket) that carries the crossing. Deliberately NOT a ZoneExitDef: rows
 *  live beside `exits` so no portal, budget, weave, heal or unveil law ever
 *  consults one by accident — every consumer opts in by name. */
export interface UnderWayDef {
  /** Far member zone id. */
  to: string;
  /** Span id (`ugspan_<seat zone id>`); the pocket is `cave_<span>`. */
  span: string;
}

export interface ZoneTheme {
  floor: string;
  grid: string;
  border: string;
  /** Rock / cliff fill and outline. */
  obstacle: string;
  obstacleEdge: string;
  /** Portals, zone-name accents. */
  accent: string;
  /** Slowing terrain (mud, snow drifts, ash). Default engine brown. */
  mud?: string;
  /** Gravel road path (a maintained track). Default packed-grey. */
  road?: string;
  /** Uncrossable void (chasms, lava cracks). Default near-black. */
  chasm?: string;
  /** Rivers, lakes, ponds. Default deep blue. */
  water?: string;
  /** Camp palisades. Default weathered timber. */
  wall?: string;
  /** Tree canopies and brush. Default forest green. */
  tree?: string;
  /** Grass tufts and splotches. */
  grass?: string;
  /** Wind-blown sand (deserts, beaches). Default pale tan. */
  sand?: string;
  /** Molten rock core (wastelands). Default dark ember. */
  lava?: string;
  /** Baseline darkness for the LIGHT LAYER even at noon (0..1) — interiors
   *  (caves, crypts) set this so they read lightless under an open-sky sun;
   *  omitted = open sky, only night darkens. */
  ambientDark?: number;
  /** AMBIENT FX — the zone's standing sensory weather (render/vis/ambientFx):
   *  underwater caustics + bubble splays, desert heat haze, drifting motes,
   *  the winter AURORA, drifting fungal SPORES, OVERCLOUDS — higher cloud
   *  streaming OVER the scene at camera parallax (the sky countries'
   *  verticality read) — and FIREFLIES, the grove's night writing (self-
   *  gated on the dark like the aurora: by day the row is silent).
   *  World or view anchored by kind; stateless, data-extensible. */
  ambientFx?: AmbientFxSpec[];
  /** SIGHT-VEIL tuning (render/vis/sightVeil.ts): per-zone multipliers over
   *  the pass's global strengths (VIS_CFG.sightVeil) — `mul` scales both
   *  shadow families, `regionMul` the true-wall shadows (rampart, verdure,
   *  cave wall), `doodadMul` the solid-body shadows (trunks, boulders,
   *  standing stones). 0 disables a family for the zone; omitted = 1. Art
   *  direction only — the engine's LoS ray never reads this. */
  sightVeil?: { mul?: number; regionMul?: number; doodadMul?: number };
  /** DOODAD-SHADOW tuning (renderer drawDoodads over VIS_CFG.shadows):
   *  per-zone art direction on the shadow governor — `budgetMul` scales the
   *  per-frame draw allowance, `alphaMul` washes both families' darkness
   *  (long casts + contact blobs). The whiteout lever: a blizzard summit's
   *  diffuse light genuinely casts no hard shadow, and the same stack that
   *  reads as depth in a gloam forest reads as noise over snow wash — and
   *  rode the vsync knee (snowcrown 2026-07-20, 29.2ms vs cap 29.0).
   *  Omitted = 1; render-only, nothing tested reads it. */
  shadows?: { budgetMul?: number; alphaMul?: number };
  /** LIVING FOG (the fog fabric, engine/fog.ts): which fog KINDS this zone
   *  breathes and how many banks roll per visit. Banks drift, coil, breathe
   *  and dissipate; standing in live fog grants the kind's statuses — the
   *  drawn shape IS the hit surface. Rolled on a SALTED stream (never moves
   *  layout rng). No spec = only sky-born mist under a 'fog' weather front. */
  fog?: ZoneFogSpec;
  /** LIVING CREEP (the creep fabric, engine/creep.ts): pockets of organism
   *  SKIN grown over the floor — anchored membrane patches that breathe,
   *  feed their own faction and mire everyone else (the kind's grants; the
   *  drawn skin IS the hit surface). Ambient pockets roll on a SALTED
   *  stream (never moves layout rng); packages and creep-heart monsters
   *  plant more at runtime through World.creepEnsure(). No spec = no
   *  ambient creep. */
  creep?: ZoneCreepSpec;
  /** THE LITE TIER's ambient pours (engine/lite.ts): pockets of PACKED-POOL
   *  bodies — the wade-through crowd — seated on the leftover-POI stream
   *  at zone boot (salted; never moves layout/spawn rng). Each row's
   *  monsterId must opt in via MonsterDef.lite. No spec = no pours. */
  lite?: ZoneLiteSpec;
  /** LIVING COLLAPSE (the collapse fabric, engine/collapse.ts): this zone's
   *  ground DISSOLVES — cells crumble where feet touch, the rim flakes away
   *  on a seeded schedule marching inward, and the last standing ground is
   *  one eroding causeway to the goal (the Aetherial's cloud shelves; any
   *  future rotting-bridge or cracking-ice theme is another spec). Needs a
   *  grid layout (convex zones can't melt). Variants override wholesale. */
  collapse?: CollapseSpec;
  /** LIVING FLUX (the flux fabric, engine/flux.ts): this zone's ground
   *  SHIFTS — phasing pads gather, stand, fray and disperse on seeded
   *  rhythms; carrier rafts shuttle their lanes bearing whoever stands on
   *  them; gusts shove the unwary toward the edge. Everything derives from
   *  the painted grid kinds (cloud_flux / cloud_lane / flux_void); the spec
   *  sets only the TEMPO. Needs a grid layout. Variants override wholesale.
   *  Composes with `collapse` when their governed kinds are disjoint. */
  flux?: FluxSpec;
  /** THE PITFALL POLICY (the pitfall fabric, engine/pitfall.ts): what a
   *  PIT-FAMILY fall MEANS in this zone — every arrest past a chasm/void/
   *  abyss lip (grid cells and stamped pit doodads alike) resolves through
   *  THIS policy instead of the region row's default. The flagship is
   *  `{ kind: 'descend' }`: the faller drops ONE STRATUM into the pit's own
   *  deterministically-minted underzone (landing toll in `damage`; omitted =
   *  PIT_CFG.fallDamage), hostiles shoved past the lip are swallowed with
   *  full credit to the shover, and the hollow's mouth climbs back out at
   *  the rim. Absent = the region rows' classic behavior, byte-identical.
   *  Sky doors (skyfall rows) and authored ejects are never overridden.
   *  Variants override wholesale (the collapse precedent). */
  pitfall?: RecoveryPolicy;
  /** EPHEMERAL SPANS (engine/spans.ts): condition-held ground — walkable
   *  region runs whose EXISTENCE tracks a RadianceCond (world/radiance.ts):
   *  sunbridges that stand while the sky is bright, star-spans that stand
   *  at night, prism-spans that stand under rain or storm. The layout
   *  paints the kinds; these rows set only the CONDITIONS. Spans are
   *  shortcuts and prizes, never the only road (the recipes keep every
   *  exit on permanent ground — probe_radiance pins it). Needs a grid
   *  layout. Variants override wholesale, like collapse/flux. */
  spans?: SpanRowSpec[];
  /** MOVING-HAZARD LANES (the track fabric, engine/tracks.ts): authored
   *  hazard tracks this zone always runs — buzzsaw rings, shuttling blades,
   *  anything a TrackSpec can say. Zone-space coordinates, so theme rows fit
   *  FIXED layouts (authored interiors, arenas); generated zones author
   *  lanes from their landmark builders/recipes instead (the groove bakes
   *  under the blade there). Rider poses derive from the shared clock —
   *  deterministic across seats and resumes by construction. */
  tracks?: TrackSpec[];
  /** TIMED GEYSER VENTS (the geyser fabric, engine/geysers.ts): how many
   *  beat_vent fixtures of each class this zone stands up at LOAD, and how
   *  many CURRENT BANDS the mint deals (vents in a band erupt together on
   *  the band's mint-rolled clock — the underground-current fiction).
   *  Placed on a SALTED stream (never moves layout/spawn rng — the
   *  fog-bank discipline); eruption state is a pure function of the synced
   *  clock, so seats and resumes agree by construction. No spec = no
   *  vents, byte-identical. */
  geysers?: ZoneGeyserSpec;
  /** THE REGROWTH CYCLE (data/scald.ts REGROWTH_CFG — World.updateCharRegrowth):
   *  this zone's ASHFIELD relaxes toward the green flush and then the meadow
   *  over minutes, fire-followers standing up through the ash — the Char's
   *  honest second half (charter §5), zone-memory-persisted. Opt-in per
   *  theme: everywhere else a wildfire's ash stays ash (byte-identical). */
  regrowth?: true;
  /** TRAPWORK MECHANISMS (engine/trapworks.ts) for FIXED layouts — plates,
   *  triplines and their wired effects at authored coordinates; generated
   *  zones author trapworks from their own gen pass instead (plates seated
   *  in real corridors, runways pre-grooved). */
  trapworks?: TrapworkSpec[];
  /** THE UNDERSTORY (render/vis/understory.ts): what shows through this
   *  zone's `window` region cells. 'cloudsea' = the endless procedural cloud
   *  deck. A zone with `ZoneDef.below` shows the CAPTURED zone beneath it
   *  instead (this field is its fallback when no capture exists). */
  understory?: 'cloudsea';
  /** BIOME HEAT (0 = frozen … 1 = scorching; default 0.5 temperate) — the
   *  melt-rate lever for SNOW ACCUMULATION (World.updateSnow): a frozen
   *  theme keeps a permanent snow floor and lets snowfall deepen it; a hot
   *  one sheds cover in moments. Future thermal systems read the same dial. */
  heat?: number;
  /** OPEN-SUN SWELTER (World.updateScorch — THE SCORCH BAR's ambient
   *  source): zones that declare this feed the scorch survival meter under
   *  bare daylight — no shimmer pocket required — scaled by the zone's own
   *  baked climate temperature; the worn sunscorch stacks are the bar's
   *  derived bands, at the exact old cadences (THE REFIT LAW). The desert
   *  country's tax: unshaded daylight is the hazard, shade/night/water the
   *  relief, shimmer fields the fast lane. 0/absent = only shimmer feeds
   *  (every non-desert biome, byte-identical). ~0.85 waste, 1 erg,
   *  1.2 glasspan. All cadence math in HEAT_CFG. */
  swelter?: number;
  /** OPEN-AIR WINDCHILL (World.updateWindchill): swelter's high-country
   *  inverse. Zones that declare this bank CHILL stacks on the ordinary cold
   *  ladder (chill → frozen at the cap) while a player stands in the open —
   *  cadence scaled by the zone's baked climate temperature (colder bakes
   *  faster), the LIVE gale (windAt strength — a blizzard on the crown bites
   *  hardest), and the dark. WARMTH sheds: a warms-ruled fire
   *  (DoodadRule.warms — the waystation hearth), a roof, or the lee of any
   *  windbreak while wind blows (windAt's own shelter probe — duck behind a
   *  boulder to warm up). 0/absent = no cold tax (every other biome,
   *  byte-identical). The mountain country's commitment: in the open you are
   *  freezing or you are warming. Cadence math in WINDCHILL_CFG. */
  windchill?: number;
  /** THE GAZE (World.updateGaze): the zone's own eyes regard whoever walks
   *  it. Doodads of `kinds` are EYES: any OPEN eye with a player seat in its
   *  `reach` (beyond `closeReach` — walk right up and it flinches shut, the
   *  fabric's built-in counterplay) builds `status` stacks; out of regard
   *  they dwindle. The status's own buildup ladder decides what being seen
   *  costs, and the lane answers a fresh conversion with a lure ping
   *  (`lureRadius` — the zone turning toward you). Cadence in GAZE_CFG;
   *  swelter's sibling lane, in eyes. */
  gaze?: {
    kinds: string[];
    /** REGION kinds that watch too (the watching shell — ocular_wall):
     *  standing near an eyes-grown wall builds the same ladder. Wall eyes
     *  never flinch shut and cannot be burst — the counterplay is the
     *  oldest one: don't linger where the wall can see you. */
    wallKinds?: string[];
    reach?: number;
    closeReach?: number;
    /** Default 'beheld' (GAZE_CFG.status). */
    status?: string;
    lureRadius?: number;
  };
  /** DAYTIME BRIGHTNESS multiplier on the noon sun-lift (default 1): a
   *  desert swelters at 1.6, a canopied wood barely brightens at 0.7. */
  dayLight?: number;
  /** NIGHT DARKNESS override (default VIS_CFG.lights.nightDark): deep
   *  forests sink toward black; open plains keep starlit reads. */
  nightDark?: number;
  /** GROUND STYLE — how this theme's floor textures (all optional; defaults
   *  in VIS_CFG.ground). A desert reads as ROLLING DUNES with scale 2.5 +
   *  stretchX 2; a grove keeps the fine default mottle. */
  ground?: {
    /** Noise feature size multiplier (1 = default grain, 2.5 = dunes). */
    scale?: number;
    /** Directional stretch of features along x (dune ridges > 1). */
    stretchX?: number;
    /** Mottle strength multiplier (contrast of the tone swing). */
    strength?: number;
    /** Speckle count multiplier (0 = bare). */
    speckles?: number;
    /** MOTTLE PALETTE: a multi-stop gradient the noise field samples —
     *  full art direction of the floor in one array. A grove runs deep
     *  greens; a road-land runs dirt-browns into dull grass. Omitted =
     *  the classic light/dark derivation from the floor color. */
    palette?: string[];
    /** Skew the noise toward the palette's light end (>0.5) or dark end
     *  (<0.5) — "less black, more flourish" is bias 0.6. Default 0.5. */
    bias?: number;
    /** Mottle alpha override (how much the pattern covers the base floor). */
    alpha?: number;
    /** Palette coverage EVENNESS (0..1). At 0 (default) mid-gradient cells
     *  go translucent so the floor patches through — the mottled look. At 1
     *  the whole gradient lays down at uniform strength — a PURE two-color
     *  (or N-color) blend with no floor bleed-through in the middle. */
    evenness?: number;
    /** POSITIONAL SAMPLING — COASTLINE FADE: within `reach` world units of a
     *  water-family doodad's edge the palette sample slides by `shift`
     *  (negative = toward the palette's FIRST stop, positive = the last) —
     *  wet, dark margins around every pool and river bank. `kinds` overrides
     *  which doodad kinds count as water. */
    coast?: { reach?: number; shift: number; kinds?: string[] };
    /** POSITIONAL SAMPLING — CLEARING GLOW: where NO canopy crown covers
     *  within `reach`, the sample lifts by `lift` toward the palette's light
     *  end — sun wells in the gaps of a forest. Tag on canopied biomes only
     *  (an open plain would glow wall-to-wall). */
    clearing?: { reach?: number; lift: number };
  };
}

/** THE TIER FABRIC's zone declaration (engine/tiers.ts — a second walkable
 *  layer derived from the region map). Lives here so the data leaf owns the
 *  schema and the engine imports the type, never the reverse. */
export interface ZoneTiers {
  /** Which way the second layer sits — labels + render semantics only. */
  kind: 'over' | 'under';
  /** 'open' = both layers visible at once (buttes); 'covered' = only the
   *  ACTIVE layer draws (sewers, future stacked floors). */
  exposure: 'open' | 'covered';
  /** How many elevated stories the zone carries (default 1 — the classic
   *  second layer). The switchback summits stack several: terrace k rows
   *  are floor for tier-k bodies, and the world builds one walk view per
   *  story. Never above the registered terrace family (engine MAX_TIER). */
  levels?: number;
  /** HUD label for tier 1 ("the butte tops", "the drains"). */
  label?: string;
  /** Fraction of ambient packs seeded on the elevated stories (default
   *  TIER_CFG.packSplit; multi-story zones deal the elevated share across
   *  their levels). */
  packSplit?: number;
  /** The registered under-tier LANE that carved this layer (engine/tiers.ts
   *  UNDER_TIER_LANES — 'sewer', 'roots'): relocateDeepDoors reads its spec,
   *  and the tail pass uses it to tell its own stale stamp from a layer
   *  another fabric owns. Recipe-carved layers (needles, bores) never set it. */
  lane?: string;
  /** RIM DUELS (open exposure): cross-tier hostility is ALLOWED — sight and
   *  the region map mediate instead (butte walls block eyes and arrows, so
   *  the fights that happen are the honest ones: across rims and spans).
   *  Covered zones must never set it (a ceiling is not a vantage). */
  rimDuels?: boolean;
  /** THE ENCLOSURE LAW (engine/tiers.ts tierEnclosure): may a body ever
   *  LEAVE a story except through a crossing? 'open' = the rim is a drop —
   *  a shove past it is THE RIM FALL (buttes, summits: knock-off is their
   *  identity); 'enclosed' = the story's edge is a WALL to every carried
   *  body exactly as it is to feet — the rim fall never fires, and a shove,
   *  a leap or a blink clamps where willed movement would. Omit and the
   *  word DERIVES: an 'under' layer has a ceiling (nothing falls UP out of
   *  a tunnel — the sewer ducts, the rootways, the crypts), a building's
   *  `interior` storey has walls; open country stays open. Orthogonal to
   *  `exposure` (what the eye sees) by design — the inn draws every layer
   *  and still confines. */
  enclosure?: 'open' | 'enclosed';
  /** THE STOREY STACK (engine/storeys.ts): the layer is a BUILDING's floor
   *  above, not country — stamped by generateLayout when a plan structure
   *  raises a storey. The world map's stack tell and tint stay silent (a
   *  town with an inn is not a tiered zone to the map), and the pack
   *  split never seats an ambient pack upstairs. */
  interior?: true;
}

export interface ZoneDef {
  /** Explicitly seal player-created town travel for authored encounters. */
  townPortals?: boolean;
  /** True when minted by Dev panel tools so visited count never inflates Wayfarer's Repertoire wild zones. */
  devMinted?: boolean;
  /** True once SeamlessAtlasLayout has seated this region in world space (locks map.x/y against late settleWeb drift). */
  seamlessSeated?: boolean;
  /** Authoritative world-space seat box stamped by SeamlessAtlasLayout so save/reload after live town expansion has zero coordinate drift. */
  seamlessSeat?: { x: number; y: number; w: number; h: number };
  id: string;
  name: string;
  /** Monster level for everything spawned here (waves may ramp beyond it). */
  level: number;
  size: { w: number; h: number };
  theme: ZoneTheme;
  /** Set pieces stamped into the terrain at generation time. */
  layout: StampSpec[];
  /** Which LAYOUT GENERATOR shapes this zone (levelgen LAYOUT_GENERATORS). Open
   *  string id (default 'plains' = the classic additive stamp-scatter over the
   *  convex floor). A biome picks this at mint; stored on the def so Zone Memory
   *  replays the same topology on return. New layout families register their own. */
  layoutType?: string;
  /** MINT PROVENANCE: the tileset id this zone generated from, stamped at both
   *  mint chokepoints (worldgen's surface literal + mintCave; absent on
   *  hand-authored defs and pre-provenance saves — every reader must degrade
   *  to the biome's word). Mint-once, pure JSON like every def field, so it
   *  rides the verbatim zones save: THE FACE VOICE (TilesetDef.meld ▷
   *  BiomeInfo.meld, World.meldFor) reads it on resolved neighbors, and a
   *  restored world keeps announcing in the same voice it minted with. */
  tileset?: string;
  objective: ObjectiveSpec;
  /** ACTIVITY PUZZLES this zone may stand up at LOAD (engine/puzzles.ts):
   *  chance-rolled rows into the PUZZLES presets (data/puzzles.ts), capped
   *  by PUZZLE_CFG.maxPerZone, placed on a SALTED stream (never moves
   *  layout/spawn rng — the fog-bank discipline). Folded from
   *  TilesetDef.puzzles at mint; authored zones list rows directly. A
   *  `puzzle` OBJECTIVE draws its preset from these rows when unpinned. */
  puzzles?: { id: string; chance: number }[];
  /** AMBIENT SCENERY-ACTORS planted at LOAD (World.bootScenery): passive
   *  object-actor rows — the crystal country's freestanding resonant
   *  crystals — on their own salted stream, the puzzles discipline
   *  exactly. Folded from TilesetDef.scenery at mint. (Distinct from
   *  `fixtures` below — those are STRUCTURE stamps at authored spots.) */
  scenery?: { monster: string; count: [number, number] }[];
  packs?: PackSpec;
  /** Ambient magic encounter policy: content filter / difficulty size dial. */
  magicPacks?: import('../engine/magicPacks').MagicPackPolicy | false;
  /** AUTHORED AMBIENT FAUNA — this zone's own WildlifeRow list, REPLACING the
   *  biome's WILDLIFE table outright. The one lane past the sanctuary gate:
   *  authored fauna spawns even on SAFE ground (the town's gutter rats, the
   *  cellar's roaches — texture the zone asked for by name), so the validator
   *  requires safe-zone rows to be 'critter'-tagged. Absent = the biome list. */
  fauna?: WildlifeRow[];
  /** THE COHORT LAW — 'authored': this zone's entity MEMBERSHIP is closed.
   *  Its authored packs (+ authored fauna, if any) are the whole cohort:
   *  the ambient injection lanes skip it — no faction-contest rosters, no
   *  invasion-host contingents, no conquest/crusade table swaps, no biome
   *  wildlife fallback. Native reweighs still breathe (day/night and
   *  weather scale WHAT IS AUTHORED — counts and weights, never members),
   *  and world EVENTS remain sovereign (announced, optional, and governed
   *  by their own seat/policy lanes — the transience doctrine). The lever
   *  for curated ground: the gentle first hub, quest-staged cohorts, any
   *  zone whose population is a design statement rather than an ecology. */
  cohort?: 'authored';
  exits: ZoneExitDef[];
  /** Layout position on the world map panel (M). */
  map: { x: number; y: number };
  /** This zone holds a waypoint — attune it once, fast-travel forever. */
  waypoint?: boolean;
  /** ZONE KIND — an open identity id into ZONE_KINDS (data/zoneKinds.ts): what
   *  this zone IS (a town today; sanctums/outposts tomorrow), driving the world
   *  map's indicator ring/glyph, the never-hidden name card, and the info-pane
   *  chip. Absent = plain ground. Identity, not state: worldstate's sanitizer
   *  re-asserts the live registry's kind for authored zones on save-restore. */
  kind?: string;
  /** Minted UNCHARTED + DISCONNECTED (no road) — a fog-of-war quest target you
   *  must EXPLORE toward; a road forms on approach (cleared then). The inverse of
   *  the demon-invasion force-connect. Absent = normally connected. */
  floating?: boolean;
  /** Minted CONCEALED — hidden from the world map (the fog seam world.visible()
   *  reads) and excluded from its auto-fit, so a far Incursion landing stays
   *  obscured + never zooms the map out. Cleared when the player approaches
   *  (connectFloatingZone) or enters it. Absent = a normal, visible zone. */
  concealed?: boolean;
  /** THE FORECHART (engine forechart fabric): this zone was minted AHEAD of the
   *  player's own exploration — a full citizen of the graph (events seat on it,
   *  factions contest it, roads weave through it) that no player-facing surface
   *  shows until it is FOUND. Distinct from `concealed` (a hidden event mint
   *  that stays out of the road weave): veiled ground weaves and links like any
   *  ground — only the map is blind. Unveiled by entry, by adjacency to a
   *  visited zone (the classic one-ring map preview), by a survey pulse, or by
   *  an omen/chart reveal. Absent = a normal, visible zone. */
  veiled?: boolean;
  /** This zone is the EPICENTER/territory of another world event (a demon rift, a
   *  crusade stronghold/frontier, an incursion epicenter). Set at mint so other
   *  overlays (e.g. Conclave) don't squat their own content on it. Persists (unlike
   *  floating/concealed, which clear on approach). Absent = a plain zone. */
  eventOwned?: boolean;
  /**
   * Fixed layout seed. Static zones leave this unset (terrain reshuffles
   * per visit); generated zones carry one so the place you discovered
   * keeps its shape when you return.
   */
  seed?: number;
  /** Hand-placed structures at exact coordinates (the town's buildings). */
  fixtures?: { structure: string; x: number; y: number }[];
  /** Opt-in edge siting: reserve a portal forecourt and an open lane into
   * the settlement. Resolved before arrivals and terrain generation. */
  exitSiting?: {
    target: { x: number; y: number };
    laneLength: number;
    fixtureClearance: number;
    laneHalfWidth: number;
    portalSeparation: number;
    sampleStep: number;
    ignoreStructures?: readonly string[];
  };
  /** Structure CHANCES rolled at generation (merged from tileset + biome at
   *  mint); also the zone's bastion-layout candidate pool. */
  structures?: StructureRoll[];
  /** Geographic-landmark CHANCES rolled at generation (merged from tileset +
   *  biome at mint) — the fjord/caldera/oasis vocabulary. */
  landmarks?: LandmarkRoll[];
  /** Whole-zone COMPOSITION picks rolled at generation (merged from tileset +
   *  biome at mint) — coordinated clearing/formation/strata bundles around
   *  shared sites (engine/levelgen registerComposition). */
  compositions?: CompositionRoll[];
  /** SECRET HOLLOWS budget (the hollows fabric, engine/levelgen
   *  stampHollows): how many secrets a GRID layout tries to wall up, and the
   *  weighted table of registered reveal kinds (data/hollows.ts) they roll.
   *  Grid zones only — convex layouts keep the classic secret_wall beat. */
  hollows?: HollowRollSpec;
  /** THE TIER FABRIC (engine/tiers.ts): this zone carries a SECOND walkable
   *  layer derived from its region map (RegionKind.tier/tierLink rows).
   *  Stamped by the recipes that carve one (needles buttes, district sewer
   *  lattices) — regenerated with the layout, never authored by hand. */
  tiers?: ZoneTiers;
  /* (ZoneTiers lives just below ZoneDef — the tier fabric's declaration.) */
  /** GEOGRAPHIC context baked at mint — how the zone sits in the WORLD's
   *  fields. biomeDepth: 0 = at its biome blob's edge, 1 = deep interior
   *  (a deep-sea zone far inside the deepsea region rolls more void trenches
   *  than a coastal one — generation that reads the world map). climate: the
   *  climate axes sampled at the minted coordinate (world/climate.ts —
   *  temperature/moisture/wildness/…), so generators, UI, and future systems
   *  can read the zone's weather without re-deriving the field. */
  geo?: {
    escarpment?: import('../world/escarpments').EscarpmentContext;
    biomeDepth?: number;
    climate?: Record<string, number>;
    /** THE ATLAS FEATURES this ground inherited at the mint (world/atlas.ts
     *  ids — 'peak:3_-2'): the pane names them, the harvest boot reads
     *  their bounty; a random-frontier surface mint alone bakes them. */
    features?: string[];
    /** Resolved atlas identity and bounty. Older saves have only feature ids. */
    atlas?: AtlasContext;
    /** THE RELIEF LIFT folded from those features — levelgen's 'elevation'
     *  gen field raises + domes the zone's own height field by it. */
    relief?: { lift?: number; dome?: number };
  };
  /** World-route identity and exploration stage, baked at mint. */
  journey?: CourseJourney;
  /** Saved exploration plan and stable atlas ownership. */
  locale?: import('../world/locales').LocalePlan;
  /** Biome dressing for composed terrain. Absent on older discoveries. */
  localeDecoration?: import('./biomeDecoration').BiomeDecoration;
  /** Membership in a persistent, connected landmark region. */
  complex?: import('../world/landmarkComplexes').ComplexMembership;
  destination?: import('../world/locales').AtlasDestination;
  /** THE BLEND (engine/blend.ts): this zone interleaves a partner tileset's
   *  theme + kit + packs by a weight field — resolved at mint (from
   *  TilesetDef.blend or authored by the mint), DURABLE like theme/layout
   *  (revisits, saves, and co-op replay the identical composition). The
   *  layout rows and pack table on this def are ALREADY composed; the field
   *  itself compiles on demand wherever it's sampled (ground bake, findSpot
   *  gate, the 'blend' WHERE field). */
  blend?: BlendSpec;
  /** A PORT: the land ends here — a harbor zone on a continent's shore. Its
   *  dock opens the Sail menu (naval travel to other discovered ports /
   *  chart-a-course landfalls). Frontiers never mint past a port into open
   *  ocean; the sea itself is the road. */
  port?: boolean;
  /** Override the shared settlement-only Sacrificial Font placement rule. */
  font?: boolean;
  /** THE SEA this port serves (world/seas.ts Sea.id) — baked at mint so the
   *  sail menu, zone-info, and lane law read the sea without re-filling.
   *  Islands carry their hosting sea too. Absent on legacy free-docked
   *  ports (they grandfather into landings but join no ring). */
  seaId?: string;
  /** PORT TIER (the sea's deliberate system): 'haven' = the sea's hub
   *  harbor (lane spokes converge, quay dressing at load); 'cove' = a
   *  landing. Absent = a plain legacy port. */
  portTier?: 'haven' | 'cove';
  /** THE HARBORHOLD (data/harborholds.ts): this mainland port is a walled
   *  quay-town with a siege lifecycle — found besieged, opened by breaking
   *  the siege, burned by losing one. The MUTABLE state rides here (pure
   *  JSON — persists with the zones array verbatim); identity (class row,
   *  services, timers) re-derives from data every read. Stamped only by
   *  ensureSeaPorts on sea spots — islands and legacy ports never carry it
   *  (bare quays by design). */
  harborhold?: HarborholdState;
  /** Which DIMENSION this zone belongs to (default 'surface'). The map shows
   *  one dimension per tab; frontiers inherit their source's dimension. */
  dimension?: string;
  /** THE ZONE DIRECTLY BELOW this one (a cloud shelf hangs over the land its
   *  geyser erupted from): `zoneId` is the ground a collapse-fall drops you
   *  to, `ax`/`ay` the point in THAT zone this zone's center hangs above —
   *  the anchor both the fall mapping and the understory capture share.
   *  Pure data (serializes verbatim); set by whatever mints the shelf. */
  below?: { zoneId: string; ax: number; ay: number };
  /** CAVE LADDER depth (caves only): 1 = a surface cave, each cave-within-a-
   *  cave one deeper. WHAT a depth means (its display band, level climb,
   *  deeper-mouth chance, dark floor, breach point) is the STRATA registry's
   *  business (world/strata.ts) — never hardcode the ladder's shape here.
   *  Presence IS the cave/off-graph discriminator (mintCave is the sole writer):
   *  categorize on `caveDepth != null`, never by sniffing the 'cave_' id prefix —
   *  the prefix survives only as a churn-id namespace for string-only classifiers
   *  over zones that may no longer exist (corpse records, save strips). */
  caveDepth?: number;
  /** PIT-CHAIN depth (pit-minted hollows only — the pitfall fabric): how many
   *  CONSECUTIVE pit-falls hang above this pocket. beginPitDescent stamps
   *  parent chain + 1 at mint; at PIT_CFG.dropCave.maxChain the player's
   *  falls stop descending (the classic edge-bite instead — the world runs
   *  out of down). Walking in through a real mouth mints no chain, so only
   *  chained DROPS are metered. Absent = 0. */
  pitChain?: number;
  /** NO WAY ON: this pocket minted with no way further down or sideways —
   *  no deeper-mouth roll, no Underworld breach, no descending hollow
   *  reveals, and generateLayout strips any sidezone ENTRANCE a face,
   *  variant or composition tries to place (the one chokepoint; the Descent
   *  Delver honors it too). Its own chasms may still drop, metered by
   *  pitChain above. Stamped by mintCave (CaveMintOpts.noDeeper). */
  noDeeper?: boolean;
  /** The SURFACE biome this underground ladder hangs beneath (caves only) —
   *  provenance for the strata fabric's cave-face pick, inherited rung to
   *  rung so a depth-3 gallery still knows it lives under volcanic country.
   *  mintCave stamps it from the parent's anchor ?? biome. */
  anchor?: string;
  /** This cave holds a BREACH into the Underworld (dwell it to cross). */
  breach?: boolean;
  /** Sea routes sailed FROM this port (port zone ids) — map styling + the
   *  Sail menu's memory of established crossings. */
  searoutes?: string[];
  /** THE UNDER-ROADS (the rooted web, data/underspans.ts): this zone holds a
   *  mouth of a SPANNING under-zone whose far mouths surface in each `to` —
   *  a second, subterranean edge list beside `exits` (the searoutes idiom):
   *  no surface portal derives from a row, no road budget is spent, the
   *  weave never suppresses a surface twin, and the ring-1 unveil does NOT
   *  cross it (a far mouth stays veiled until walked). The map draws rows in
   *  the root stroke; webHops walks them (reachability THROUGH the web —
   *  the exit-less rootheld node's citizenship). Symmetric: the far zone
   *  carries the mirror row. `span` names the shared pocket (cave_<span>).
   *  Stamped by World.underSpanPass at organic mint; persisted with the
   *  zone; rows to culled zones prune at restore (the searoutes heal). */
  underways?: UnderWayDef[];
  /** Set on a minted under-POCKET def itself (off-graph, never saved): the
   *  span this pocket serves. travelThrough routes an exit toward a member
   *  that is NOT the entry rung as a FAR-MOUTH crossing — surface there. */
  underSpan?: string;
  /** THE HARBOR PAIR (the sea fabric's two-zone port law): a HOLD ANCHOR
   *  zone — the mainland holdfast standing over a quay — names the PORT zone
   *  its gate opens onto. The anchor keeps the walls, the siege, and the
   *  state (`harborhold`); its exit to the port wears `lock: 'harborhold'`
   *  (sealed until the hold stands open). Stamped by ensureSeaPorts;
   *  legacy single-zone ports carry neither field and keep the old shape. */
  holdPort?: string;
  /** The PORT half of the pair: which zone's `harborhold` state governs this
   *  quay (services activate off the ANCHOR's state + prosperity — the port
   *  itself holds no state of its own). Inverse of `holdPort`. */
  holdAnchor?: string;
  /** SECONDARY MAP NODES (one zone, several mouths): extra chart positions
   *  drawn as small discs of this same zone, with roads snapping to the
   *  NEAREST anchor (primary node or berth) — a long zone's entries read at
   *  their true geography instead of converging on one dot. The River of
   *  Souls stamps one berth per landing along its ribbon; any future
   *  many-mouthed zone (a canyon, a great wall) rides the same field.
   *  Stamped at mint + re-derived by the owning fabric's reconcile. */
  berths?: { x: number; y: number }[];
  /** BOUNDARY-GATE annotations, index-aligned with `exits` — the treatment id
   *  each exit wears where it crosses an ENCLAVE biome's boundary (data/
   *  boundaryGates.ts). TRANSIENT: the World re-derives it at every zone load
   *  from the live graph + heat map (placeExit's prediction seam) just before
   *  generateLayout, so the layout pipeline can erect the gate terrain. Never
   *  authored, never saved — deterministic given the run. */
  exitBoundaries?: (string | undefined)[];
  /** EXIT-ROAD annotations, index-aligned with `exits` — a TRAVELED WAY the
   *  layout pipeline carves from a source portal to that exit (layoutRecipes.
   *  carveApproachRoad; a Holdfast's kept gravel road is the first rider).
   *  TRANSIENT like exitBoundaries: stamped per-load by the World, never
   *  authored, never saved. */
  exitRoads?: (ExitRoadSpec | undefined)[];
  /** BIOME-MELD annotations, index-aligned with `exits` — the meld id (data/
   *  melds.ts) of the DIFFERENT biome each exit faces, when that biome
   *  declares an edge dressing: the layout pipeline grows a band of the
   *  foreign kit along that edge ("you can see the jungle from here").
   *  TRANSIENT like exitBoundaries: stamped per-load by the World off the
   *  same heat-map prediction seam, never authored, never saved. */
  exitMelds?: (string | undefined)[];
  /** Layout GENERATOR knobs, merged tileset ← biome ← spec at mint — the
   *  "same tileset, tweak its generation" seam: volcanic as a spiral cauldron,
   *  a winding road, or an open expanse is one param, not three tilesets.
   *  Read via levelgen layoutParam(def, key, dflt). */
  layoutParams?: Record<string, unknown>;
  /** Two monster factions at WAR here: they spawn brawling, hate each
   *  other as much as you, and pay you nothing for each other's deaths. */
  factionWar?: [string, string];
  /** Boundary silhouette; omitted = 'rect'. 'ellipse' = inscribed ellipse. */
  shape?: import('../world/shape').ZoneShape;
  /** ANNEX pieces (THE COMPOSITE BOUND, the Secrets Charter's Movement I):
   *  further shape pieces of this zone's playable area, DORMANT until a
   *  reveal (World.annexReveal) joins them to the union — sealed ground is
   *  outside the bound until then, at every authority (clamp, rim, nav,
   *  veil, camera). Rows are pure geometry + a seed slot; Movement II mints
   *  their interiors from the seed and authors the reveal faces. A zone
   *  without rows walks the classic single-shape paths byte-identically. */
  annexes?: readonly import('../world/shape').BoundsPiece[];
  /** BOUNDLESS: no outer wall — the player streams forever (the Descent abyss).
   *  clampToBounds skips the perimeter; only doodad collision stops movement, and
   *  the engine streams terrain/enemies around the player. Absent = a normal arena. */
  boundless?: boolean;
  /** CAMERA PIN — force one camera mode here regardless of the player's Options
   *  pick (render/camera.ts registry: 'hero' locked-follow / 'zone' classic
   *  frame): a fixed-frame boss arena or a cinematic shelf declares itself.
   *  Omitted = the player's choice rules. A stale id degrades to the fabric
   *  default. (Type-only import — the registry stays a render concern.) */
  camera?: import('../render/camera').CameraModeId;
  /** Biome tag for faction-traits home matching ('grave' | 'grove' | 'rift'). */
  biome?: string;
  /** AQUATIC arena (stamped at mint from BiomeInfo.marine === 'deep', or
   *  authored on underwater defs): the whole floor is seabed. Habitat-bearing
   *  kinds (live kelp, coral) place freely — the water is ambient — and the
   *  DEFAULT gravel exit-road stands down (an ExitRoadSpec that authors its
   *  kind still lays). Durable on the def like `geo`, so revisits and co-op
   *  regenerate identically. */
  aquatic?: boolean;
  /** Sub-biome variant rolled at generation — a flavour within the biome
   *  (a jungle "clearing" vs "dense floor"). Cosmetic + layout, not faction.
   *  THE BARE-NAME LAW: this face is DATA, never baked into `name` — the
   *  playing field (portals, banners, event lines) wears the bare name only;
   *  the MAP pane's biome chip supplies this typing deliberately. The
   *  worldstate sanitizer strips legacy "(face)" names on restore. */
  variantName?: string;
  /** Suppress waypoints on any OTHER zone minted within this node-unit radius — the
   *  anti-teleport gate around a boss arena (forces a multi-zone trek; survives a
   *  Campfire refresh). Also enforced at fast-travel (travelToWaypoint). */
  wpExclusionRadius?: number;
  /** A hand-authored SPECIAL zone (a boss arena): completely ignores the biome — a
   *  fixed theme, NO ambient packs / faction war / contest, NO overlay events squat
   *  here (demon/crusade/conclave/fracture/hunt/incursion), and the layout stamps no
   *  biome doodads. Only its authored objective (the boss) populates it. */
  special?: boolean;
  /** FIELD mega-zone descriptor (set by World.fieldifyZone at mint when biome==='field').
   *  The zone is shaped to the contiguous Field heat-map blob: the 'field' layout
   *  generator re-samples biomeAt(origin + px/scale, seed) per grid cell to rasterize
   *  the EXACT region silhouette. Stored on the def so revisits / co-op / Zone Memory
   *  replay an identical shape. Absent = a normal zone. */
  field?: FieldRegion;
  /** Multiplier on ambient pack count (default 1) — a per-zone density lever on top of
   *  the automatic sqrt(area) scaling. A Field expanse can be set lush or sparse. */
  packDensity?: number;
  /** Multiplier on the encounter-diamond open chance (default 1) — lets a big zone seed
   *  proportionally more breaches without touching the global cadence. */
  encounterDensity?: number;
  /** LOOT RICHNESS multiplier (default 1) on the kill-path drop-chance gates
   *  (DROP_CFG.killItemChance / killGemChance / vestigeChance in World.rollDrops)
   *  — THE zone-level "rich ground" lever. Never touches guaranteed paths (boss
   *  tables, per-monster hoards). Set at mint (a Holdfast pocket's earned haul,
   *  a future gilded event's field); serializes with the graph. */
  bounty?: number;
  /** CONTENT ROLL POTENCY bonus innate to this zone (default 0): elevates affix
   *  tier weights, within-tier rolls, Common Superior/sockets, Magic Exquisites,
   *  and Rare Exalted T0 odds on drops minted here without altering rarity mix. */
  potency?: number;
  /** Container-specific table overrides and modifier tags; persist with the zone. */
  containerLoot?: Partial<Record<import('./containerloot').ContainerKind, string>>;
  containerLootTags?: string[];
  /** THE SPOILS LAW — what this ground may MINT. 'none' seals every ground
   *  mint at the drop primitives (kill gems/gear/vestiges, boss tables, wave
   *  + objective + event payouts, breakables, essence sheds) while XP and
   *  sustain orbs flow untouched — ground that pays in experience alone,
   *  never a gear farm. OWED pay and OWNED property always pass: quest
   *  payouts, corpse reclaims, player discards, and a looter's snatched sack
   *  are movement, not mints (World.spoilsSealed is the one read). Absent =
   *  'full'. Debut: The Pit (packages/defs/pit.ts) — a level-scaled XP arena
   *  must not also out-farm the charted world's gear from one cellar. */
  spoils?: 'full' | 'none';
  /** THE CAST SEAL (engine/castseal.ts) — what this ground lets anyone
   *  CAST. A whole seal (`{}` / `mode: 'shut'`) refuses every press at
   *  useSkill's first word — the bar greys, the AI never presses, the
   *  trigger artery and the replenishment sweep stand down — with `open`
   *  rows (ids / tags / registered laws) as the carve-outs; `mode: 'open'`
   *  inverts it (only `shut` rows seal). Silent unless `line` is authored.
   *  Stamped by whoever mints the ground (a scene's SceneZoneSpec through
   *  sealStageZone, a def literal, a future tileset roll); absent = every
   *  cast open. Debut: Mu (data/mu.ts MU_ZONE) — a hub whose only act is
   *  choosing a vessel answers no button. */
  castSeal?: CastSealSpec;
  /** THE QUICKENING's stamp (packages/overlays/quickening.ts): while a surge
   *  holds this ground, `level` above is the SURGED level and this block
   *  remembers how to put it back. Written and reverted ONLY by the engine's
   *  reconcile sweep (world.ts updateQuickening) off the overlay's live arcs
   *  — never authored, never hand-edited — and it serializes with the graph
   *  so a mid-window save resumes stamped (the overlay's own snapshot carries
   *  the clock; the sweep re-marries the two and reverts orphans either way).
   *  `key` = the owning arc's instance id; `baseLevel` = the true level the
   *  fade restores; `until` = the world-clock second the window closes (a
   *  display mirror — the overlay's clock is the authority). */
  quickened?: { key: string; baseLevel: number; until: number };
  /** A PURCHASED-POCKET dead-end (a Holdfast's earned ground): its only road
   *  leads back through the gate that sold it. The world web treats it as a
   *  cul-de-sac — never weave-linked, never an eager-web link target, never an
   *  anchor for other mints (worldgen honors this flag everywhere roads form),
   *  and world events never target it (zonePolicy.eventTargetable): the
   *  ground was bought for what the FORM promises, not for event roulette. */
  pocket?: boolean;
  /** WHICH SHAPE the purchased ground took (data/pocketForms.ts id), rolled
   *  once at mint and baked here: 'hoard' = the small loot-littered hollow,
   *  'delve' = the full hidden zone. Read at load for the treasure litter +
   *  ambient-event gate, and by the parley/zone-info pitch. Absent (an older
   *  save, an unregistered id) degrades to the default delve. */
  pocketForm?: string;
  /** THE THEMED CACHE (packages/holdfast.ts PocketSpec.cacheRarity, baked at
   *  the pocket mint): the ground's staked chest also yields one rolled GEAR
   *  piece at exactly this rarity — a tinted toll's promised answer (the
   *  essence↔rarity canon: a pristine gate guards a unique). Serializes with
   *  the graph; absent = the chest's ordinary gem pay alone. */
  cacheRarity?: ItemRarity;
  /** SKY EXPOSURE — does the world's weather reach the ground here? Baked at
   *  mint from TilesetDef.sky / ZoneSpec.sky, or authored on a def directly.
   *  Omitted, skyOf() DERIVES it (off-surface dimensions and cave-ladder
   *  pockets are sheltered); an explicit value OVERRIDES the derivations in
   *  either direction (a roofless crater-cave may declare 'open'). */
  sky?: SkyExposure;
}

/** Sky-exposure vocabulary: 'open' feels the weather fabric end to end —
 *  fronts, directional wind, sky strikes, spawn bias, particles and wash —
 *  while 'sheltered' feels NONE of it. A zone's own authored fabrics
 *  (ZoneTheme.fog banks, creep, ambient FX) are untouched either way: the
 *  cellar keeps its stillness, a haunted cave keeps its mist. */
export type SkyExposure = 'open' | 'sheltered';

/** THE sky predicate — every weather consumer asks this ONE question (the
 *  world's strike/wind/fog/snow ticks via World.skyFront, the spawn bias,
 *  the zone-info chip, the renderer's particles). Priority: the def's own
 *  word > off-surface dimension (the underworld has its own sky) > the
 *  cave-ladder discriminator (caveDepth — every sidezone pocket: cellars,
 *  caves, sunken ruins, buried vaults) > open ground. Pure ZoneDef data —
 *  the tileset's say is BAKED at mint — so engine, sim, overlays and both
 *  co-op sides agree from a fresh mint, a save, or a snapshot alike. */
export function skyOf(zone: ZoneDef): SkyExposure {
  if (zone.sky) return zone.sky;
  // Off-surface ground derives its DIMENSION's declared exposure (the
  // underworld's roof of world vs the Aetherial's open heavens) — default
  // sheltered, the pre-registry behavior. Cave pockets shelter regardless
  // of whose dimension they hang in (an explicit def sky still overrides).
  if (zone.caveDepth != null) return 'sheltered';
  if ((zone.dimension ?? 'surface') !== 'surface') {
    return dimensionDef(zone.dimension).sky ?? 'sheltered';
  }
  return 'open';
}

/** Describes a FIELD mega-zone's mapping from in-zone PIXELS back to world NODE space,
 *  so the layout generator can re-sample the biome heat-map and rasterize the exact
 *  contiguous-Field silhouette. Pure data (serialized with the def). */
export interface FieldRegion {
  /** Node-space coordinate the arena's (0,0) maps to (the padded region bbox top-left). */
  originX: number;
  originY: number;
  /** Pixels per node unit. node = origin + pixel / scale (and arena = nodeExtent * scale). */
  scale: number;
  /** The biome-field seed to re-sample with raw biomeAt (warp-blind, stable per run). */
  seed: number;
  /** Canonical id of the contiguous Field region — the MINT-ONCE-per-region key, so
   *  re-approaching the same expanse from another direction links to the same zone. */
  regionId: string;
  /** Node-space footprint of the region (= arena size / scale) — so the world map draws the
   *  node SPANNING the whole heat-map blob, and the zone's exits project from its BOUNDARY. */
  nodeW: number;
  nodeH: number;
}

export const START_ZONE = 'lastlight';
/** The one hand-placed zone besides the town: the hub the world fans out from.
 *  WHERE it sits is rolled per run — worldgen.randomizeStarterWeb re-deals the
 *  road's direction and the hub's frontiers from the run seed, so these two
 *  defs carry a canonical layout that every run immediately re-shuffles. */
export const HUB_ZONE = 'crossroads';

export const ZONES: Record<string, ZoneDef> = {

  // The town: a SANCTUARY. The run begins here; the waypoint and the
  // sacrificial font are always lit; the single road leads to the Crossroads
  // — and past it, a world minted fresh every run.
  lastlight: {
    id: 'lastlight', name: 'Lastlight',
    kind: 'town', // the identity lever (data/zoneKinds.ts): ring + glyph on the map, a card no label mode hides
    level: 0,
    size: { w: 1400, h: 1000 },
    // HOME reads warm: lamplit earth tones, flowering verges, a fountain
    // square, benches by the lanterns — comfort, not another dungeon floor.
    theme: {
      floor: '#1c1611', grid: '#2a221a', border: '#5c503a',
      obstacle: '#4a4030', obstacleEdge: '#6c5e44', accent: '#f0cf82',
      wall: '#7a6440', water: '#1d4254', mud: '#332a1c',
      grass: '#546038', tree: '#3a5230',
      dayLight: 1.15, nightDark: 0.5, // cozy dusk — the lanterns hold it
      ground: {
        palette: ['#191207', '#251c10', '#322717', '#3e3320', '#4a3f28'],
        bias: 0.56, alpha: 0.5, speckles: 1.3,
      },
    },
    seed: 1187, // the town keeps its shape — it's home
    // THE TOWN THAT GROWS (data/townBuild.ts): this row is the HAMLET — the
    // base rung of the size ladder. The per-run town def derives from it at
    // World construction (expandedTown): the scatter below scales per tier,
    // the brook + the paved ways are authored `course` rows the tier adds
    // (the old random `river` and `fountain` stamps retired: the fountain
    // is the plaza's, the water is the brook's — neither may re-roll against
    // the arena when the town grows), and every fixture seat is the tier's
    // TOWN_SITES row. The fixtures here are the base tier's authored copy,
    // probe-pinned equal to townBaseFixtures(0).
    layout: [
      { kind: 'trees', count: [10, 10], radius: [13, 20] },
      { kind: 'grass', count: [5, 5] },
      { kind: 'flowers', count: [3, 3] },
      { kind: 'brush', count: [2, 2] },
      { kind: 'lantern_post', count: [5, 5] },
      { kind: 'bench', count: [3, 3] },
    ],
    fixtures: [
      // THE WAKING HOUSE (data/structures.ts): where every run opens its
      // eyes — bedside spawn cell, confined vision, one teaching door. The
      // quiet north-west, clear of the square (the perf walk arcs the
      // center; the house must never lean on the town control's meter).
      { structure: 'waking_house', x: 210, y: 180 },
      { structure: 'blacksmith', x: 450, y: 320 },
      { structure: 'inn', x: 960, y: 300 },
      { structure: 'house_small', x: 420, y: 700 },
      // The spare house keeps a cellar under its boards (data/sidezones.ts):
      // dwell the hatch INSIDE to descend. Packages may dig deeper from there.
      { structure: 'cellar_house', x: 200, y: 400 },
      { structure: 'wayside_camp', x: 1010, y: 670 },
      // THE PLAZA: the fountain square at the town's centre, the waypoint
      // beside it (townBuild TOWN_SITES 'plaza' / 'waypoint').
      { structure: 'plaza_square', x: 730, y: 630 },
    ],
    objective: { kind: 'safe' },
    // THE TOWN'S SMALL LIVES (the Verminfall) — authored fauna spawns even on
    // safe ground: rats in the gutters, roaches at the cellar door, a squirrel
    // working the benches. Pure texture ('critter'-tagged, validator-enforced)
    // — and a LIVING GAUGE: while warrens fester in the near ring, the
    // VerminfallField's townPressure swells these rows. Home tells you.
    fauna: [
      { id: 'gutter_rat', chance: 0.85, count: [2, 4] },
      { id: 'gutter_roach', chance: 0.6, count: [2, 4] },
      { id: 'squirrel', chance: 0.5, count: [1, 2] },
    ],
    waypoint: true,
    exits: [
      // The town's ONLY road — to the hub. Its true side is rolled per run
      // (randomizeStarterWeb): east this run, north the next. The Crossroads
      // is the gateway; the world opens from there.
      { to: 'crossroads', side: 'e' },
    ],
    map: { x: -35, y: 160 },
  },

  crossroads: {
    id: 'crossroads', name: "Wayfarer's Crossroads",
    level: 1,
    size: { w: 1700, h: 1200 },
    // A WORN meeting of ways: trodden dirt cut with desire paths, dull
    // grass hanging on between the wheel ruts, a toppled cart, old signs.
    theme: {
      floor: '#181309', grid: '#251e10', border: '#4a4430',
      obstacle: '#3e3a2a', obstacleEdge: '#5e5840', accent: '#d8b86b',
      road: '#4c4130', grass: '#57633c', mud: '#2e2414', tree: '#2e4422',
      dayLight: 1.05,
      ground: {
        palette: ['#1d150a', '#2a210f', '#352b15', '#3a3a1d', '#434d24'],
        bias: 0.52, alpha: 0.55, stretchX: 1.35, speckles: 1.4,
      },
    },
    layout: [
      { kind: 'road', count: [3, 4] },
      { kind: 'rocks', count: [5, 8], radius: [22, 46] },
      { kind: 'trees', count: [5, 8] },
      { kind: 'grass', count: [5, 7] },
      { kind: 'flowers', count: [1, 2] },
      { kind: 'mud', count: [1, 2] },
      { kind: 'water', count: [0, 1], radius: [26, 40] },
      { kind: 'broken_cart', count: [1, 2] },
      { kind: 'signpost', count: [1, 2] },
      { kind: 'lantern_post', count: [1, 2] },
    ],
    objective: { kind: 'clear' },
    packs: {
      count: [3, 4], size: [2, 4],
      // The hub is the GENTLE first fight: shamblers and rusted bones only —
      // no swarms, no casters, no summoners. The Risen Host's worthier dead
      // (and its lich warlord) wait on real grave ground past the frontiers.
      table: [
        { id: 'zombie', weight: 3 },
        { id: 'skeleton_warrior', weight: 2 },
      ],
    },
    // THE COHORT LAW: the first real zone is a CURATED fight — whatever
    // factions come to hold the surrounding country (their influence
    // diffuses down the roads and once staged full contest rosters here),
    // the hub fields exactly its authored dead and nothing else. The world
    // politics stay visible on the map; the tutorial ground stays a tutorial.
    cohort: 'authored',
    exits: [
      // FOUR ways and no more: home behind you, three uncharted roads ahead.
      // randomizeStarterWeb re-deals these sides each run (the back-edge takes
      // the rolled road home; the frontiers fan across the remaining cardinal
      // directions), and the normal mint pipeline — heat-map biome, radial
      // level field, the eager web — grows everything beyond them.
      { to: 'lastlight', side: 'w' },
      { to: '?', side: 'n', tileset: 'meadow' },
      { to: '?', side: 'e', tileset: 'deepwood' },
      { to: '?', side: 's', tileset: 'meadow' },
    ],
    waypoint: true,
    map: { x: 50, y: 160 },
  },
};

export const ZONE_LIST: ZoneDef[] = Object.values(ZONES);
