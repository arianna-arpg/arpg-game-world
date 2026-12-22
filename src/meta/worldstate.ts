import { empowermentRank } from '../engine/skillEmpowerment';
// ---------------------------------------------------------------------------
// WORLDSTATE PERSISTENCE — the world half of a saved run.
//
// A CharacterSave carries the BUILD; this schema carries the WORLD the build
// was standing in: the minted zone graph (every ZoneDef is pure JSON by
// design), discovery (visited ground + attuned waypoints), the world clock
// (day/night phase and optional zone expiry stay honest), quests, persistent zone
// memory (cleared stays cleared; a half-fought zone keeps its bloodied
// survivors), the player's exact spot, and an open per-overlay snapshot bag
// (world/overlay.ts snapshot()/restore() — each field opts in on its own).
// It rides INSIDE CharacterSave, so it routes through the same run/roster
// slots, wipes with permadeath, and stays atomic with the build it belongs to.
//
// TOLERANCE DOCTRINE (matching items/skills): rebuild against the LIVE
// registries and drop what no longer resolves — a removed monster leaves its
// pack rows, a removed quest releases its entry, a broken zone def is culled
// and its roads healed. A save the sanitizer can't stand up AT ALL simply
// resumes as a fresh world (the pre-worldstate behavior) — never a crash.
//
// TRANSIENCE RULE: zones minted by world EVENTS (def.eventOwned — demon
// epicenters, incursion landings; crusades are field campaigns and mint no
// overworld ground) persist only if their owning overlay restored a snapshot
// claiming that run's state; otherwise they are scrubbed on resume and the
// event re-rolls fresh, exactly as the old completedObjectives prefix filter
// always encoded. Quest zones are claimed by the persisted quest log instead.
// ---------------------------------------------------------------------------

import { FACTIONS, MONSTERS } from '../data/monsters';
import { START_ZONE, ZONES, type ZoneDef } from '../data/zones';
import { ZONE_KINDS } from '../data/zoneKinds';
import { hasLayout } from '../engine/levelgen';
import { CLASSES } from '../data/classes';
import { MERC_TEMPLATE_BY_ID } from '../data/mercenaries';
import type { MercOffer } from './mercs';
import { VENDORS } from '../data/vendors';
import { SKILLS } from '../data/skills';
import { SUPPORTS } from '../data/supports';
import { SKILL_RARITIES } from '../engine/skills';
import type { SavedLoot } from './death';
import { BOUNTY_BOARD_CFG, BOUNTY_KINDS, BOUNTY_SOURCES, restoreBountyUniquePay, type BountyBoardReward, type BountyChoiceSpec, type BountyPosting } from '../data/bountyboard';
import { ITEM_BASES } from '../data/itembases';
import { ESSENCES } from '../data/essences';

export const WORLD_SCHEMA_VERSION = 1;

/** Where a resumed character wakes. 'exact' = the spot (and situation) the
 *  save captured — Alt-F4 hands back exactly the mess you left; 'town' = the
 *  Lastlight sanctuary (the world still resumes explored — only YOU move). */
export type ResumeSpawn = 'exact' | 'town';

/** The worldstate levers — engine defaults, all tunable, none hardcoded at
 *  the call sites. */
export const WORLDSTATE_CFG = {
  /** Default wake policy when neither the character's MODE pins one
   *  (CharacterModeDef.resume) nor the player's Settings choose one. */
  resume: 'exact' as ResumeSpawn,
  /** Exact-resume vitals floor: the player wakes with at least this fraction
   *  of each pool, so a save written mid-killing-blow can't relaunch into an
   *  unreactable death loop. 0 = fully honest, 1 = always wake refreshed. */
  exactVitalsFloor: 0.1,
  /** Sanity cap on restorable zones — a save claiming more is treated as
   *  corrupt beyond the cap (kept zones still load; the rest are culled). */
  zoneCap: 2000,
  /** Sanity cap on the saved UNDERGROUND LADDER's rungs (SavedPlayerSpot
   *  .cave) — a save claiming a deeper descent is treated as corrupt and the
   *  whole ladder is ignored (the wake degrades to the surface anchor at the
   *  mouth). Real chains sit far below this: noDeeper seals every authored
   *  ladder within a few rungs. */
  caveRungCap: 8,
  /** THE ZONES SAVE MEMO (World.serializeWorldState): the zones section —
   *  ~95% of a lived-in save's bytes, rebuilt with a per-def JSON round-trip
   *  every 20s autosave (measured 80ms+ hitches by 663 zones) — is memoized
   *  TWO LAYERS deep on one per-zone signal fold (zoneRowFoldKey: exact map
   *  coords, level, veiled/quickened flags INCLUDING the in-place key/until
   *  refresh, the waypoint heal bit, exits incl. rewires with per-named-id
   *  kept-bits, harborhold state, searoutes, the claimed-event set): a quiet
   *  beat reuses the whole section string, and a beat any mint moves rebuilds
   *  it by joining cached PER-ZONE rows — only rows whose own signals moved
   *  pay the round-trip. Deep def fields are mint-once by design; this age
   *  bound (world-clock seconds) expires both layers regardless, so even a
   *  signal the fold misses can lag a HARD CRASH's save by at most this
   *  long — normal quits ride the durable path, which bypasses the memo
   *  entirely.
   *
   *  600 (was 120): the rebuild is a real frame hitch that GROWS with the
   *  chart (~35ms at 415 zones headless; the 80ms report above), and the
   *  2026-08-01 writer audit found no unfolded post-mint def writer whose
   *  staleness a resume doesn't already heal — its two findings (the
   *  waypointless-dimension strip, the quickened key/until refresh) have
   *  since JOINED the fold outright (batch 19), and the exploration-case
   *  rebuild the raise couldn't touch now pays row grain instead of the
   *  whole section. The bound therefore insures only FUTURE unfolded
   *  writers, and a hard crash already loses up to a full 20s beat of
   *  everything else.
   *
   *  THE MEMORY SECTION rides the SAME bucket (World.memorySaveMemo, batch
   *  20): its stored rows are cached by OBJECT IDENTITY under the
   *  replace-only law (the 2026-08-02 writer audit: rows are built fresh by
   *  exactly two builders, replaced or deleted whole, never mutated in
   *  place), the zone underfoot re-derives every beat (its savedAt is the
   *  serialize clock), and this age bound is the identical insurance: only
   *  a FUTURE in-place row writer could lie to identity, for at most this
   *  long, on the crash lane only — the durable quit path bypasses every
   *  memo. One clock, one window, both sections. */
  zonesMemoMaxAgeSec: 600,
} as const;

/** Resolve the wake policy: the mode's pin wins (a sworn covenant is not
 *  softened from the options menu), else the player's setting, else the
 *  engine default. */
export function resolveResumeSpawn(
  modePin: ResumeSpawn | undefined, playerChoice: ResumeSpawn | undefined,
): ResumeSpawn {
  return modePin ?? playerChoice ?? WORLDSTATE_CFG.resume;
}

// --- the schema --------------------------------------------------------------

/** One remembered enemy (mirrors the engine's ZoneEnemyMemo — plain JSON). */
export interface SavedEnemyMemo {
  magicPack?: import('../engine/magicPacks').MagicPackState;
  eliteAffixes?: string[];
  eliteGroup?: { id: number; leader?: 1; slot: number };
  eliteStreamDraws?: number;
  movementTether?: import('../engine/movementTether').MovementTetherState;
  encounterGroup?: import('../engine/encounterGroups').EncounterGroupState;
  defId: string;
  level: number;
  x: number;
  y: number;
  life: number;
  faction?: string;
  rarity?: string;
  tag?: string;
  name?: string;
  /** THE TIER FABRIC: the walkable layer it stood on (absent at 0). */
  tier?: number;
  /** THE ROUSE LATCH (Actor.aiAwakened, tagged bodies only): a damage-woken
   *  sleeper restored awake — the tag restores dormancy, this the waking. */
  aiAwakened?: 1;
}

/** One zone's TTL'd memory (the engine's ZoneMemory, keyed for an array). */
export interface SavedZoneMemory {
  contents?: import('../engine/zonecontents').ZoneContents;
  zoneId: string;
  seed: number;
  savedAt: number;
  enemies: SavedEnemyMemo[];
  doorState?: Record<string, 'open' | 'open_out' | 'broken'>;
  /** Opened SECRET HOLLOWS (the hollows fabric) — revealed stays revealed. */
  hollows?: string[];
  /** Revealed ANNEX pieces (the composite bound) — a piece the player joined
   *  to the zone's union stays joined for the memory's life. */
  annexOpen?: string[];
  /** WAVES zones: the assault's progress at capture (see the engine's
   *  ZoneMemory) — a resume mid-gauntlet faces wave N, not wave 1. */
  wave?: number;
  waveActive?: boolean;
  /** BEACON zones: banked charge (seconds) at capture. `spireCharge` is the
   *  legacy single-stone field (still read); `spireCharges` is per stone in
   *  placement order (the ATTUNEMENT CIRCUIT's set). */
  spireCharge?: number;
  spireCharges?: number[];
  /** The other CONTEST-LAW hold fixtures (rifts / pyres / dig sites), each
   *  the spire's charge-array shape in placement order — full = the
   *  fixture's finished face (sealed / lit / opened). */
  riftCharges?: number[];
  pyreCharges?: number[];
  digCharges?: number[];
  occSprung?: number[];
  /** THE RESOURCE HARVEST (engine/harvest.ts): spent flags per node in
   *  placement order (harvestSpent — 1 = the rite was armed; a shattered
   *  node stays shattered for the memory's life). */
  harvestSpent?: number[];
  /** Biome-Morphing Wells remaining charges (0..2) in placement order. */
  springWellCharges?: number[];
  /** Field Curio lifecycle codes (0 = untouched, 1 = uncovered, 2 = spent). */
  fieldCurioStates?: number[];
  /** PROCESSION zones: the escort's stand at capture (see the engine's
   *  ZoneMemory.procession — lost flag, cart spot + life, march origin,
   *  pinned crossing). */
  procession?: SavedProcessionMemo;
  /** OFFERING zones: how fed the hungering altar was at capture. */
  altarOffered?: number;
  /** CLEAR zones (THE CULL): the kill tally + the stamped ask at capture
   *  (see the engine's ZoneMemory) — the ask derives once on fresh ground
   *  and rides here so a thinned field never shrinks its own ask. */
  cullKills?: number;
  cullNeed?: number;
  /** SOLVED riddle run-ids (the puzzle fabric) — solved stays solved for
   *  the memory's life; never gates progression. */
  puzzlesDone?: string[];
  /** THE REGROWTH CYCLE's authored clock (the Scald Basin's Char,
   *  World.updateCharRegrowth): the world time the zone's authored burn
   *  ground was 'born' — a walked Char zone is visibly further along its
   *  ash → flush → meadow cycle when you return (world time keeps counting
   *  while you are away). One number; lives and dies with the memory. */
  charBorn?: number;
}

/** The procession rider, plain JSON (mirrors the engine's shape). */
export interface SavedProcessionMemo {
  lost?: boolean;
  started?: boolean;
  x?: number; y?: number; life?: number;
  sx?: number; sy?: number; destIdx?: number;
}

/** Structural scrub for a persisted procession rider — finite numbers only,
 *  booleans by identity; a rider with nothing valid left returns undefined. */
export function sanitizeProcessionMemo(raw: unknown): SavedProcessionMemo | undefined {
  const p = raw as Record<string, unknown> | null;
  if (!p || typeof p !== 'object') return undefined;
  const num = (v: unknown): number | undefined =>
    typeof v === 'number' && Number.isFinite(v) ? v : undefined;
  const out: SavedProcessionMemo = {};
  if (p.lost === true) out.lost = true;
  if (p.started === true) out.started = true;
  const x = num(p.x), y = num(p.y);
  if (x !== undefined && y !== undefined) { out.x = x; out.y = y; }
  const life = num(p.life);
  if (life !== undefined) out.life = Math.max(1, life);
  const sx = num(p.sx), sy = num(p.sy);
  if (sx !== undefined && sy !== undefined) { out.sx = sx; out.sy = sy; }
  const di = num(p.destIdx);
  if (di !== undefined && di >= 0) out.destIdx = Math.floor(di);
  return Object.keys(out).length ? out : undefined;
}

export interface SavedQuestEntry { questId: string; zoneId: string; fieldDone: boolean; directionsKnown?: boolean; }

/** One rung of the saved UNDERGROUND LADDER (mirrors the engine's caveReturn
 *  shape): the zone this rung climbs OUT to, the mouth's spot in it, and the
 *  registered sidezone kind + mint seed that re-mint the pocket below it —
 *  the same (parent, kind, seed) triple the engine's own id derivation uses,
 *  so a restored descent lands in the SAME pocket id and zone memory finds
 *  its survivors. */
export interface SavedCaveRung {
  /** The zone this rung climbs out to (rung 0 = the spot's surface anchor). */
  zoneId: string;
  /** The mouth's position in that zone (the climb-out landing). */
  x: number;
  y: number;
  /** That zone's own entryFrom at descent (restores exit orientation on the
   *  way back up — absent when the zone was entered with none). */
  entryFrom?: string;
  /** The mouth's registered sidezone kind (data/sidezones.ts). */
  kind: string;
  /** The mouth's stable mint seed. */
  seed: number;
  /** THE SPAN RUNG (the rooted web, data/underspans.ts): the span this mouth
   *  opened — the pocket id re-derives from it alone (`cave_<span>`),
   *  parent-independent; the restore's chain law verifies through the same
   *  one derivation. Absent on every classic rung. */
  underSpan?: string;
  /** THE MOUTH'S STORY (the arrivalStory law — engine/tiers.ts, the under-
   *  tier lanes): the layer index this mouth was dwelled from (a taproot
   *  gate seated down in the root galleries carries 1, the mouthTier gate's
   *  own truth), so a post-resume climb-out lands back IN the gallery at
   *  the door. Absent (every surface mouth + every pre-story save) = the
   *  ground story — today's exact bytes. */
  tier?: number;
}

/** Where the player stood at save, plus how hurt they were (fractions of each
 *  pool's max, so a post-save recalc — new gear rules, rebalanced passives —
 *  restores the same PROPORTIONAL state, never an over-cap absolute). */
export interface SavedPlayerSpot {
  zoneId: string;
  /** Arrival route of the surface zone/anchor; exact resume preserves escape
   *  eligibility and the entry exit's seal exemption. Absent = no entry. */
  entryFrom?: string;
  x: number;
  y: number;
  /** Optional story/elevation tier on a multi-tier surface zone (absent = 0). */
  tier?: number;
  vitals?: { life?: number; mana?: number; es?: number };
  /** THE UNDERGROUND LADDER (optional — absent on every pre-ladder save and
   *  whenever any live rung is not a re-mintable sidezone mouth: pitfalls,
   *  the Descent, realm arenas, the Wraithsail's decks). When the save
   *  caught us below ground, `zoneId`/`x`/`y` above STAY the surface anchor
   *  at the outermost mouth — an old reader, the 'town' policy, or any wake
   *  that can't stand this ladder up behaves exactly as before — and this
   *  block adds the way back down: the pocket underfoot plus every rung of
   *  the descent, outermost first. resumeSpawn('exact') loads the anchor
   *  (the surface load clears the live ladder by law), then re-mints each
   *  rung through the sidezone mint path and lands the party at (x, y). */
  cave?: {
    /** The off-graph pocket the save was standing in (a cave_ id). */
    zoneId: string;
    x: number;
    y: number;
    /** The descent, outermost first: rungs[0].zoneId is the surface anchor
     *  (=== the spot's zoneId); each rung's mouth mints the next zone down,
     *  the last minting `cave.zoneId` itself. */
    rungs: SavedCaveRung[];
  };
}

export interface WorldStateSave {
  odyssey?: import('../world/odyssey').OdysseyState;
  townPortals?: import('../engine/townportal').TownPortal[];
  townPortalDestination?: string;
  schemaVersion: number;
  /** Every on-graph zone, verbatim (ZoneDefs are pure JSON by design; the
   *  transient exitBoundaries annotation is stripped at write). */
  zones: ZoneDef[];
  /** The gen_<n> mint counter — restored so resumed mints never collide. */
  nextGenId: number;
  /** World clock (game seconds): day/night phase + zone-memory TTL basis. */
  time: number;
  visited: string[];
  /** Zone ids known by RECON (a survey spire's pulse) rather than boots —
   *  map intel only. Absent on older saves (they simply have no intel). */
  surveyed?: string[];
  discoveredWaypoints: string[];
  memory?: SavedZoneMemory[];
  quests?: { active: SavedQuestEntry[]; completed: string[] };
  questImbues?: import('../engine/questImbue').QuestImbue[];
  player?: SavedPlayerSpot;
  /** Per-overlay snapshot bag (WorldSim.snapshotOverlays — open, keyed by
   *  overlay id[@dimension], ':'-prefixed keys reserved for sim ledgers). */
  overlays?: Record<string, unknown>;
  /** THE MUSTER-ROLL LAW (World.mercSheetFor): every merc officer's LOCKED
   *  offer sheet, keyed by zone id — dealt once per world at first arm,
   *  consumed by hires, never rerolled. An EMPTY sheet is load-bearing
   *  state (sold out stays sold out), so entries persist at length 0. */
  mercSheets?: Record<string, MercOffer[]>;
  /** THE PATRON'S HOLD (World.vendorHolds): per-counter reserved shelf rows
   *  + the standing gem commission, keyed by the counter's hold key
   *  (VendorDef.holdKey — the vendor id, or `id@zoneId` for a per-site
   *  counter). Only holds CARRYING state are written (a lockless, orderless
   *  hold is nothing — unlike a sold-out merc sheet, empty here is not
   *  load-bearing). */
  vendorHolds?: Record<string, VendorHoldSave>;
  /** Harbor charts PAID for (World.buyHarborChart): the OMEN ids whose chart
   *  the player bought — the board's persisted once-guard, so a resumed run
   *  neither re-lists nor re-charges a bought row while the FREE whisper/
   *  reveal memory stays transient by design. Omen ids, not zone ids: stale
   *  ones gate nothing. Absent = nothing bought (not load-bearing). */
  chartsBought?: string[];
  /** THE BOUNTY BOARD's standing slate (docs/design/bounty-board.md §4):
   *  the armed beat + the beat's offers + the taken hand. PERSISTED, never
   *  re-derived — the board's candidate pool is the LIVE world (a boss
   *  died, an event resolved), so a load-time re-roll would silently deal
   *  a different hand: the one deliberate divergence from the vendor
   *  shelf's transient stock. Absent = nothing armed (not load-bearing). */
  bountyBoard?: BountyBoardSave;
  /** Persistent 4-stage faction settlements, physical works, and burrowed warren states. */
  settlements?: import('../world/settlements').SavedSettlementSnapshot;
  /** Persistent systemic `BastionSite` ward integrity, siege, and Refugee Caravan states. */
  bastions?: import('../world/bastions').SavedBastionSnapshot;
}

/** The bounty board's persisted state. Postings are pure JSON
 *  (data/bountyboard.ts BountyPosting); each taken hand's quest half rides
 *  ws.quests.active like any quest row and re-resolves through
 *  World.questDefOf at load. `hands` is an ARRAY by the per-board law
 *  (walk 1: the one-hand cap folds per board — never a hardcoded
 *  singular in any save shape). */
export interface BountyBoardSave {
  armedBeat: number;
  offers: BountyPosting[];
  hands?: BountyPosting[];
  /** Deferred unclaimed item rewards posted onto each board's Claim Shelf. */
  rewards?: BountyBoardReward[];
  /** THE TURN-IN REFRESH's persisted seed limb (absent = 0 — no
   *  resolution has ever refreshed this board). The top-level pair is
   *  the LASTLIGHT board's (the legacy shape, kept verbatim). */
  refreshSeq?: number;
  /** THE KINSHIP: every REGIONAL board's own bookkeeping, keyed by board
   *  id (= its home zone id). Absent = no regional board has ever armed. */
  boards?: Record<string, { armedBeat: number; refreshSeq?: number }>;
}

/** One reserved shelf row: WHERE it sits (the slot index the overlay
 *  re-seats it at) and WHAT it is (the corpse-loot union verbatim —
 *  ItemInstance is pure JSON; gems rebuild via the same tolerant path the
 *  reclaim walks). `commission: true` marks the standing order's find:
 *  buying it fulfills the order instead of merely releasing a lock. */
export interface VendorHoldRowSave {
  idx: number;
  loot: SavedLoot;
  commission?: boolean;
}

export interface VendorHoldSave {
  locks: VendorHoldRowSave[];
  /** THE STANDING ORDER: the pre-selected gem the counter watches for. */
  commission?: { kind: 'skill' | 'support'; id: string };
  /** THE WALL-TIME ANCHOR: world-clock seconds the watch has resolved
   *  through — the away-catchup resumes exactly here, re-bucketed under
   *  whatever restock quantum the account owns at load (a rush rung bought
   *  between sessions can neither mint phantom beats nor re-open time). */
  watchedSec?: number;
  /** LEGACY (pre-beat-law saves): a beat index under the then-current
   *  quantum. The rebuild converts it approximately (× the live quantum);
   *  new saves never write it. */
  ordinal?: number;
}

// --- sanitizers (registry-tolerant, never throw) ------------------------------

const isFiniteNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const SIDES = new Set(['n', 's', 'e', 'w']);

/** Structural + registry scrub of one saved ZoneDef. Returns the def (mutated
 *  in place — it's already a private JSON clone) or null to cull it. The bar
 *  is deliberately LOW: only what would crash or corrupt the engine fails a
 *  zone; everything else is levelgen's own tolerance to degrade. */
function sanitizeZoneDef(raw: unknown): ZoneDef | null {
  const z = raw as ZoneDef | null;
  if (!z || typeof z !== 'object') return null;
  if (typeof z.id !== 'string' || !z.id || typeof z.name !== 'string') return null;
  if (!isFiniteNum(z.level) || !z.size || !isFiniteNum(z.size.w) || !isFiniteNum(z.size.h)
    || z.size.w < 200 || z.size.h < 200) return null;
  if (!z.map || !isFiniteNum(z.map.x) || !isFiniteNum(z.map.y)) return null;
  if (!z.objective || typeof z.objective !== 'object' || typeof z.objective.kind !== 'string') return null;
  if (!z.theme || typeof z.theme !== 'object' || !Array.isArray(z.layout)) return null;
  if (!Array.isArray(z.exits)) return null;
  // Caves never enter the graph save (they live off-graph and re-mint from
  // their parent's seed); a def claiming caveDepth here is malformed.
  if (z.caveDepth != null) return null;
  z.exits = z.exits.filter(e =>
    e && typeof e.to === 'string' && SIDES.has(e.side as string)
    && (e.at === undefined || isFiniteNum(e.at)));
  // BERTHS (secondary map nodes) ride the save like map coords do — scrub
  // to finite pairs; the owning fabric re-stamps them at reconcile anyway.
  if (z.berths !== undefined) {
    if (!Array.isArray(z.berths)) delete z.berths;
    else z.berths = z.berths.filter(p => p && isFiniteNum(p.x) && isFiniteNum(p.y));
  }
  // Transient annotations — re-derived every zone load; never persisted.
  delete z.exitBoundaries;
  delete z.exitRoads;
  delete z.exitMelds;
  if (z.devMinted !== undefined && typeof z.devMinted !== 'boolean') delete z.devMinted;
  if (z.seamlessSeated !== undefined && typeof z.seamlessSeated !== 'boolean') delete z.seamlessSeated;
  if (z.seamlessSeat !== undefined) {
    const ss = z.seamlessSeat as unknown as { x?: unknown; y?: unknown; w?: unknown; h?: unknown } | null;
    if (!ss || typeof ss !== 'object' || !isFiniteNum(ss.x) || !isFiniteNum(ss.y)
      || !isFiniteNum(ss.w) || !isFiniteNum(ss.h) || ss.w < 200 || ss.h < 200) {
      delete z.seamlessSeat;
    }
  }
  // KIND is IDENTITY, and live registries own identity: an authored zone
  // re-adopts its authored kind (a save minted before the town was kinded
  // still wakes wearing the ring), and a generated zone's saved kind must
  // still resolve in ZONE_KINDS or it drops to plain ground.
  const authored = ZONES[z.id];
  if (authored) {
    if (authored.kind === undefined) delete z.kind;
    else z.kind = authored.kind;
  } else if (z.kind !== undefined && !ZONE_KINDS[z.kind]) {
    console.warn(`[worldstate] zone '${z.id}': kind '${z.kind}' unregistered — dropped`);
    delete z.kind;
  }
  // THE BARE-NAME LAW migration: mints used to bake the rolled face into the
  // name ("Gorewood Downs (thicket)"); the face now rides variantName as data
  // and the walking name stays bare. Strip EXACTLY the recorded face — never
  // a guess, so authored parentheticals in hand-named zones survive intact.
  if (z.variantName && z.name.endsWith(` (${z.variantName})`)) {
    z.name = z.name.slice(0, z.name.length - (z.variantName.length + 3));
  }
  // THE QUICKENING's stamp (ZoneDef.quickened): a mid-window save resumes
  // stamped — the engine's reconcile sweep re-marries stamp and overlay arc
  // (and reverts orphans) on the first beat. Here we only guarantee SHAPE:
  // a malformed block restores the true level if it still knows it, then
  // drops; a well-formed one rides through untouched.
  if (z.quickened !== undefined) {
    const q = z.quickened as unknown as { key?: unknown; baseLevel?: unknown; until?: unknown } | null;
    if (!q || typeof q !== 'object' || typeof q.key !== 'string'
      || !isFiniteNum(q.baseLevel) || !isFiniteNum(q.until)) {
      if (q && isFiniteNum(q.baseLevel) && q.baseLevel >= 1) z.level = Math.round(q.baseLevel);
      console.warn(`[worldstate] zone '${z.id}': malformed quickened stamp — dropped`);
      delete z.quickened;
    }
  }
  // Registry scrubs: packs reference live monsters, a war needs both armies,
  // a spawner objective needs its spawner def, a layout family must exist.
  if (z.packs?.table) {
    const dropped = z.packs.table.filter(e => !e || !MONSTERS[e.id]).map(e => e?.id);
    if (dropped.length) {
      console.warn(`[worldstate] zone '${z.id}': dropped pack rows for unknown monster(s):`, dropped);
      z.packs = { ...z.packs, table: z.packs.table.filter(e => e && MONSTERS[e.id]) };
    }
  }
  if (z.factionWar && (!FACTIONS[z.factionWar[0]] || !FACTIONS[z.factionWar[1]])) {
    console.warn(`[worldstate] zone '${z.id}': faction war references unknown faction — dropped`);
    delete z.factionWar;
  }
  if (z.objective.kind === 'spawners' && 'spawnerId' in z.objective
    && !MONSTERS[(z.objective as { spawnerId: string }).spawnerId]) {
    console.warn(`[worldstate] zone '${z.id}': spawner objective names unknown monster — degraded to clear`);
    z.objective = { kind: 'clear' };
  }
  if (z.layoutType && z.layoutType !== 'plains' && !hasLayout(z.layoutType)) {
    console.warn(`[worldstate] zone '${z.id}': layout '${z.layoutType}' unregistered — generateLayout will fall back`);
  }
  return z;
}

/** Stand a saved zone list back up: structural scrub per def, the zone cap,
 *  duplicate-id cull, event-zone transience (eventOwned defs survive only if
 *  CLAIMED — by the restored quest log or a restored owning overlay), then
 *  road healing (exits to culled zones prune; '?' frontiers stay). Returns
 *  null when the result couldn't hold a world (no town ⇒ nothing to wake in). */
export function sanitizeWorldZones(
  rawZones: unknown, claimedEventZones: ReadonlySet<string>,
): Record<string, ZoneDef> | null {
  if (!Array.isArray(rawZones)) return null;
  if (rawZones.length > WORLDSTATE_CFG.zoneCap) {
    console.warn(`[worldstate] save claims ${rawZones.length} zones — culling past the ${WORLDSTATE_CFG.zoneCap} cap`);
  }
  const out: Record<string, ZoneDef> = {};
  for (const raw of rawZones.slice(0, WORLDSTATE_CFG.zoneCap)) {
    const z = sanitizeZoneDef(raw);
    if (!z || out[z.id]) continue;
    if (z.eventOwned && !claimedEventZones.has(z.id)) continue; // the transience rule
    out[z.id] = z;
  }
  if (!out[START_ZONE]) return null; // no town — not a world we can wake in
  // Heal the roads: an exit into a culled zone is pruned on BOTH sides (the
  // weave re-densifies naturally as play continues); frontiers ride through.
  for (const z of Object.values(out)) {
    z.exits = z.exits.filter(e => e.to === '?' || out[e.to]);
    if (z.searoutes) z.searoutes = z.searoutes.filter(id => out[id]);
    // Under-roads heal like sea lanes: a row into a culled zone prunes, and
    // a row whose MIRROR is missing prunes too (a one-way under-road is a
    // malformed save, never a world state) — the span's pocket re-derives
    // from whatever members still stand. Mirrored pairs are never dropped,
    // so the one-pass filter is order-safe.
    if (z.underways) {
      z.underways = z.underways.filter(u =>
        out[u.to]?.underways?.some(v => v.span === u.span && v.to === z.id));
    }
  }
  return out;
}

/** Validate one saved enemy memo (registry-checked at RESTORE-into-zone time
 *  too — this is the cheap structural pass at adopt). */
export function sanitizeEnemyMemo(raw: unknown): SavedEnemyMemo | null {
  const e = raw as SavedEnemyMemo | null;
  if (!e || typeof e !== 'object' || typeof e.defId !== 'string') return null;
  if (![e.level, e.x, e.y, e.life].every(isFiniteNum)) return null;
  return e;
}

/** Stand the locked merc sheets back up (THE MUSTER-ROLL LAW). Structural +
 *  registry scrub per row: a sheet for a culled zone drops with its zone, a
 *  template row whose archetype left the registry drops, a row whose class
 *  no longer exists drops (its blade could never be fielded). RETIRED rows
 *  ride through on shape alone — the roster is LIVE account state, so the
 *  arm-time supply reconcile owns that half. Empty sheets are kept: a sold-
 *  out officer must never re-mint. */
export function sanitizeMercSheets(
  raw: unknown, zones: Record<string, ZoneDef>,
): Record<string, MercOffer[]> {
  const out: Record<string, MercOffer[]> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [zid, rows] of Object.entries(raw as Record<string, unknown>)) {
    if (!zones[zid] || !Array.isArray(rows)) continue;
    const sheet: MercOffer[] = [];
    for (const r of rows as (MercOffer | null)[]) {
      if (!r || typeof r !== 'object') continue;
      if (r.kind !== 'template' && r.kind !== 'retired') continue;
      if ([r.refId, r.name, r.classId, r.blurb].some(s => typeof s !== 'string')) continue;
      if (r.kind === 'template' && !MERC_TEMPLATE_BY_ID[r.refId]) continue;
      if (!CLASSES.some(c => c.id === r.classId)) continue;
      sheet.push({
        kind: r.kind, refId: r.refId, name: r.name, classId: r.classId, blurb: r.blurb,
        ...(isFiniteNum(r.retiredLevel) ? { retiredLevel: r.retiredLevel } : {}),
      });
    }
    out[zid] = sheet;
  }
  return out;
}

/** Structural + registry scrub of one saved hold row's loot arm. Gear rides
 *  on shape alone — rebuildItem owns its registry tolerance at stand-up,
 *  exactly like a corpse's ring. */
function sanitizeHoldLoot(raw: unknown): SavedLoot | null {
  const l = raw as SavedLoot | null;
  if (!l || typeof l !== 'object') return null;
  if (l.kind === 'skill') {
    if (typeof l.skillId !== 'string' || !SKILLS[l.skillId]) return null;
    if (!isFiniteNum(l.level) || !Array.isArray(l.sockets)) return null;
    return {
      kind: 'skill', skillId: l.skillId, level: Math.max(1, Math.floor(l.level)),
      ...(empowermentRank(l) ? { empowermentRank: empowermentRank(l) } : {}),
      ...(Array.isArray(l.treeNodes) ? { treeNodes: l.treeNodes.filter(id => typeof id === 'string') } : {}),
      ...(typeof l.attunedForm === 'string' ? { attunedForm: l.attunedForm } : {}),
      ...(l.granted === true ? { granted: true } : {}),
      ...(l.locked === true ? { locked: true } : {}),
      ...(l.replenishmentPaused === true ? { replenishmentPaused: true as const } : {}),
      rarity: SKILL_RARITIES[l.rarity] ? l.rarity : 'common', sockets: l.sockets.map(s =>
        s && typeof s === 'object' && typeof s.supportId === 'string' && isFiniteNum(s.level)
          ? { supportId: s.supportId, level: Math.max(1, Math.floor(s.level)) } : null),
    };
  }
  if (l.kind === 'support') {
    if (typeof l.supportId !== 'string' || !SUPPORTS[l.supportId]) return null;
    if (!isFiniteNum(l.level)) return null;
    // THE CUT (the support base) passes through shape-checked — the
    // sanitizer must never strip a vein roll (fixed forever, her ruling).
    const rolled = l.rolled && typeof l.rolled === 'object' && !Array.isArray(l.rolled)
      ? Object.fromEntries(Object.entries(l.rolled as Record<string, unknown>)
        .filter((e): e is [string, string] => typeof e[1] === 'string'))
      : undefined;
    return {
      kind: 'support', supportId: l.supportId, level: Math.max(1, Math.floor(l.level)),
      ...(rolled && Object.keys(rolled).length ? { rolled } : {}),
    };
  }
  if (l.kind === 'gear') {
    return l.item && typeof l.item === 'object' ? { kind: 'gear', item: l.item } : null;
  }
  return null;
}

/** Stand THE PATRON'S HOLD back up (registry-tolerant, never throws). A key
 *  must name a registered counter — bare (`brandt`) or site-scoped
 *  (`brandt@gen_12`, whose zone must have survived the cull); a row whose
 *  gem left the registry drops (its ware could never stand on a shelf); a
 *  standing order for a de-registered gem is released. A hold left carrying
 *  nothing drops whole — empty is NOT load-bearing here (the shelf simply
 *  re-rolls), unlike a sold-out muster sheet. */
export function sanitizeVendorHolds(
  raw: unknown, zones: Record<string, ZoneDef>,
): Record<string, VendorHoldSave> {
  const out: Record<string, VendorHoldSave> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [key, h] of Object.entries(raw as Record<string, unknown>)) {
    const at = key.indexOf('@');
    const vendorId = at < 0 ? key : key.slice(0, at);
    if (!VENDORS.some(v => v.id === vendorId)) continue;
    if (at >= 0 && !zones[key.slice(at + 1)]) continue; // a site-scoped hold drops with its ground
    const hold = h as VendorHoldSave | null;
    if (!hold || typeof hold !== 'object' || !Array.isArray(hold.locks)) continue;
    const locks: VendorHoldRowSave[] = [];
    for (const r of hold.locks) {
      if (!r || typeof r !== 'object' || !isFiniteNum(r.idx) || r.idx < 0) continue;
      const loot = sanitizeHoldLoot(r.loot);
      if (!loot) continue;
      locks.push({ idx: Math.floor(r.idx), loot, ...(r.commission === true ? { commission: true } : {}) });
    }
    const c = hold.commission;
    const commission = c && typeof c === 'object'
      && (c.kind === 'skill' || c.kind === 'support') && typeof c.id === 'string'
      && (c.kind === 'skill' ? !!SKILLS[c.id] : !!SUPPORTS[c.id])
      ? { kind: c.kind, id: c.id } : undefined;
    if (!locks.length && !commission) continue;
    out[key] = {
      locks,
      ...(commission ? { commission } : {}),
      ...(isFiniteNum(hold.watchedSec) ? { watchedSec: Math.max(0, hold.watchedSec) } : {}),
      ...(isFiniteNum(hold.ordinal) ? { ordinal: Math.max(0, Math.floor(hold.ordinal)) } : {}),
    };
  }
  return out;
}

/** Stand THE BOUNTY BOARD's slate back up (keep-what-stands, never throws).
 *  A posting must name a registered KIND (a row that left the registry
 *  drops), a zone that survived the cull, and a well-formed pay; the
 *  active posting drops by the same law (its ws.quests row then drops too
 *  — World.questDefOf can no longer resolve it). Nothing re-rolls here:
 *  the slate is persisted state, not a derivation (the live-world pool
 *  divergence — see WorldStateSave.bountyBoard). */
export function sanitizeBountyBoard(
  raw: unknown, zones: Record<string, ZoneDef>,
): BountyBoardSave | null {
  if (!raw || typeof raw !== 'object') return null;
  const bb = raw as BountyBoardSave;
  const posting = (p: unknown): BountyPosting | null => {
    const x = p as BountyPosting | null;
    if (!x || typeof x !== 'object') return null;
    if (typeof x.id !== 'string' || typeof x.kind !== 'string' || !BOUNTY_KINDS[x.kind]) return null;
    const expedition = x.expedition && typeof x.expedition.map === 'string'
      && typeof x.expedition.anchor === 'string' && !!zones[x.expedition.anchor]
      && isFiniteNum(x.expedition.seed) && isFiniteNum(x.expedition.level) && x.expedition.level >= 1
      ? { ...x.expedition, level: Math.floor(x.expedition.level) } : undefined;
    if (x.kind === 'expedition' && !expedition) return null;
    if (typeof x.boardId !== 'string' || typeof x.zoneId !== 'string'
      || (!zones[x.zoneId] && !(expedition && x.acceptAt === undefined))) return null;
    if (!isFiniteNum(x.beat)) return null;
    // Preserve every valid component of the frozen reward bundle.
    const raw = x.pay ?? {};
    const pay: BountyPosting['pay'] = {};
    if (Array.isArray(raw.essence)) {
      const essence = raw.essence.filter(c => c && typeof c === 'object'
        && typeof c.essence === 'string' && !!ESSENCES[c.essence] && isFiniteNum(c.count) && c.count >= 1)
        .map(c => ({ essence: c.essence, count: Math.floor(c.count) }));
      if (essence.length) pay.essence = essence;
    }
    if (raw.unique && typeof raw.unique === 'object'
      && (typeof raw.unique.id === 'string' || typeof raw.unique.category === 'string')) {
      pay.unique = {
          ...(typeof raw.unique.id === 'string' ? { id: raw.unique.id } : {}),
          ...(typeof raw.unique.category === 'string' ? { category: raw.unique.category } : {}),
          ...(raw.unique.random === true ? { random: true } : {}),
          ...(raw.unique.focused === true ? { focused: true } : {}),
          ...(isFiniteNum(raw.unique.essenceValue) && raw.unique.essenceValue >= 1
            ? { essenceValue: Math.floor(raw.unique.essenceValue) } : {}),
      };
    }
    if (raw.lot && typeof raw.lot === 'object'
      && isFiniteNum(raw.lot.count) && raw.lot.count > 0 && typeof raw.lot.category === 'string') {
      pay.lot = { count: Math.floor(raw.lot.count), category: raw.lot.category };
    }
    if (raw.gem && typeof raw.gem === 'object' && typeof raw.gem.id === 'string' && SKILLS[raw.gem.id]) {
      pay.gem = { id: raw.gem.id };
    }
    if (raw.pouch && typeof raw.pouch === 'object'
      && isFiniteNum(raw.pouch.count) && raw.pouch.count > 0
      && (raw.pouch.kind === 'rough' || raw.pouch.kind === 'preformed')) {
      pay.pouch = { kind: raw.pouch.kind, count: Math.floor(raw.pouch.count) };
    }
    if (raw.craft && typeof raw.craft === 'object'
      && typeof raw.craft.category === 'string') {
      // R5 THE SMITH'S WRIT (the steady hand, walk 2 — COMPLEXITY is the
      // axis; a pre-walk-2 posting's `tier` folds in as the class).
      const cx = raw.craft.complexity ?? (raw.craft as { tier?: number }).tier;
      if (isFiniteNum(cx) && (cx as number) > 0) {
        pay.craft = { category: raw.craft.category, complexity: Math.floor(cx as number) };
      }
    }
    if (Array.isArray(raw.choices)) {
      const validPools = new Set(['gear', 'unique', 'gem', 'craft']);
      const choices: BountyChoiceSpec[] = raw.choices.filter((c): c is BountyChoiceSpec => !!c && typeof c === 'object'
        && isFiniteNum(c.pick) && c.pick >= 1 && isFiniteNum(c.of) && c.of > c.pick
        && validPools.has(c.pool) && (c.category === undefined || typeof c.category === 'string'))
        .map(c => ({
          pick: Math.floor(c.pick),
          of: Math.floor(c.of),
          pool: c.pool,
          ...(c.category ? { category: c.category } : {}),
        }));
      if (choices.length) pay.choices = choices;
    }
    if (isFiniteNum(raw.passivePoints) && raw.passivePoints >= 1) {
      pay.passivePoints = Math.min(BOUNTY_BOARD_CFG.passives.maxPoints, Math.floor(raw.passivePoints));
    }
    if (isFiniteNum(raw.xp) && raw.xp >= 1) pay.xp = Math.floor(raw.xp);
    if (!Object.keys(pay).length) return null;
    if (raw.budget && isFiniteNum(raw.budget.value) && raw.budget.value >= 1 && typeof raw.budget.recipe === 'string') {
      pay.budget = { value: Math.floor(raw.budget.value), recipe: raw.budget.recipe };
    }
    // Compatible saves acquire a fixed budget from their existing target once.
    pay.level = isFiniteNum(raw.level) && raw.level >= 1 ? Math.floor(raw.level)
      : expedition?.level ?? zones[x.zoneId]?.level ?? 1;
    restoreBountyUniquePay(pay, pay.level);
    const cull = x.cull && typeof x.cull === 'object'
      && isFiniteNum(x.cull.count) && x.cull.count > 0 && isFiniteNum(x.cull.claimed)
      ? { count: Math.floor(x.cull.count), claimed: Math.max(0, Math.floor(x.cull.claimed)) }
      : undefined;
    const gather = x.gather && typeof x.gather === 'object'
      && isFiniteNum(x.gather.count) && x.gather.count > 0 && isFiniteNum(x.gather.claimed)
      ? { count: Math.floor(x.gather.count), claimed: Math.max(0, Math.floor(x.gather.claimed)) }
      : undefined;
    // THE ANSWER's claim (M2 K4): the named SOURCE must still stand in the
    // registry (the same law as kinds — a row that left drops its
    // postings), the copy strings must read, the baseline must count.
    const answer = x.answer && typeof x.answer === 'object'
      && typeof x.answer.source === 'string' && !!BOUNTY_SOURCES[x.answer.source]
      && typeof x.answer.key === 'string' && typeof x.answer.name === 'string'
      && typeof x.answer.ask === 'string' && isFiniteNum(x.answer.base)
      ? {
        source: x.answer.source, key: x.answer.key, name: x.answer.name, ask: x.answer.ask,
        ...(typeof x.answer.title === 'string' ? { title: x.answer.title } : {}),
        ...(typeof x.answer.ledger === 'string' ? { ledger: x.answer.ledger } : {}),
        base: Math.max(0, Math.floor(x.answer.base)),
      } : undefined;
    // A K4 or K5 posting IS its claim — kind without answer drops whole.
    if ((x.kind === 'answer' || x.kind === 'summons') && !answer) return null;
    const survey = x.survey && Number.isInteger(x.survey.count) && x.survey.count > 0
      && Number.isInteger(x.survey.minLevel) && x.survey.minLevel >= 1 && Array.isArray(x.survey.zones)
      ? { count: x.survey.count, minLevel: x.survey.minLevel,
        zones: [...new Set(x.survey.zones.filter(id => typeof id === 'string'))].slice(0, x.survey.count) } : undefined;
    const trail = x.trail && Array.isArray(x.trail.path) && x.trail.path.length >= 2
      && x.trail.path.every(id => typeof id === 'string' && !!zones[id])
      && new Set(x.trail.path).size === x.trail.path.length
      && Number.isInteger(x.trail.crossed) && x.trail.crossed >= 0 && x.trail.crossed < x.trail.path.length
      && isFiniteNum(x.trail.peak) && x.trail.peak >= 1
      ? { path: [...x.trail.path], crossed: x.trail.crossed, peak: Math.floor(x.trail.peak) } : undefined;
    if ((x.kind === 'survey' && !survey) || (x.kind === 'trail' && !trail)) return null;
    return {
      id: x.id, kind: x.kind, boardId: x.boardId, zoneId: x.zoneId,
      beat: Math.floor(x.beat), pay,
      ...(x.failed === true ? { failed: true } : {}),
      ...(x.face === 'omen' || x.face === 'lift' ? { face: x.face } : {}),
      ...(x.locked === true ? { locked: true } : {}),
      ...(isFiniteNum(x.acceptAt) ? { acceptAt: Math.max(0, x.acceptAt) } : {}),
      ...(cull ? { cull } : {}),
      ...(gather ? { gather } : {}),
      ...(survey ? { survey } : {}),
      ...(trail ? { trail } : {}),
      ...(answer ? { answer } : {}),
      ...(expedition ? { expedition } : {}),
      ...(isFiniteNum(x.challengeLevel) && x.challengeLevel >= 1
        ? { challengeLevel: Math.floor(x.challengeLevel) } : {}),
    };
  };
  const offers = Array.isArray(bb.offers)
    ? bb.offers.map(posting).filter((p): p is BountyPosting => p !== null) : [];
  const hands = Array.isArray(bb.hands)
    ? bb.hands.map(posting).filter((p): p is BountyPosting => p !== null) : [];
  const validKinds = new Set(['gear', 'unique', 'gem', 'writ', 'pouch']);
  const rewards: BountyBoardReward[] = Array.isArray(bb.rewards)
    ? bb.rewards.filter((r): r is BountyBoardReward => !!r && typeof r === 'object'
      && typeof r.id === 'string' && typeof r.boardId === 'string'
      && typeof r.sourceTitle === 'string' && validKinds.has(r.kind)
      && !!r.item && typeof r.item === 'object' && typeof r.item.baseId === 'string'
      && !!ITEM_BASES[r.item.baseId]
      && (r.group === undefined || (!!r.group && typeof r.group === 'object'
        && typeof r.group.id === 'string' && typeof r.group.title === 'string'
        && isFiniteNum(r.group.remaining) && r.group.remaining >= 1
        && isFiniteNum(r.group.totalPick) && r.group.totalPick >= 1
        && isFiniteNum(r.group.totalOf) && r.group.totalOf >= 1)))
      .map(r => ({
        id: r.id, boardId: r.boardId, sourceTitle: r.sourceTitle, kind: r.kind, item: r.item,
        ...(r.group ? {
          group: {
            id: r.group.id, title: r.group.title,
            remaining: Math.floor(r.group.remaining),
            totalPick: Math.floor(r.group.totalPick),
            totalOf: Math.floor(r.group.totalOf),
          },
        } : {}),
      }))
    : [];
  if (!offers.length && !hands.length && !rewards.length) return null;
  const boards: Record<string, { armedBeat: number; refreshSeq?: number }> = {};
  for (const [k, v] of Object.entries(bb.boards ?? {})) {
    if (typeof k !== 'string' || !v || typeof v !== 'object' || !isFiniteNum(v.armedBeat)) continue;
    boards[k] = {
      armedBeat: Math.floor(v.armedBeat),
      ...(isFiniteNum(v.refreshSeq) && v.refreshSeq > 0 ? { refreshSeq: Math.floor(v.refreshSeq) } : {}),
    };
  }
  return {
    armedBeat: isFiniteNum(bb.armedBeat) ? Math.floor(bb.armedBeat) : -1,
    offers, ...(hands.length ? { hands } : {}),
    ...(rewards.length ? { rewards } : {}),
    ...(isFiniteNum(bb.refreshSeq) && bb.refreshSeq > 0
      ? { refreshSeq: Math.floor(bb.refreshSeq) } : {}),
    ...(Object.keys(boards).length ? { boards } : {}),
  };
}
