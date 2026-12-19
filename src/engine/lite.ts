// ---------------------------------------------------------------------------
// THE LITE TIER — hundreds of bodies for the price of none.
//
// A DOTS-style packed pool (struct-of-arrays) for bodies whose whole
// existence is "be a crowd": the wading fodder the hero obliterates, the
// gathered gnat veil trailing its keeper. A lite body is a typed-array ROW —
// position, velocity, kind, plies, phase, owner, team — with no Actor, no
// StatSheet, no statuses, no brain, no skills. It steers by pure math (the
// flight fabric's weave + integer-hash noise — the pool never draws global
// rand, so seeded runs are byte-identical), hurts by POOLED CONTACT (one
// aggregated, mitigated, ply-gated hit per victim per beat), and dies by
// integer (the ply fabric IS its whole defense: one carve, one tear).
//
// THE TIER LAW: a body lives in exactly one tier. PROMOTION crosses into a
// full Actor at the interaction boundaries — the latch (cling kinds reaching
// a victim), the grab (grabSeize over the pool), the conducted order
// (minionCast delegation) — and lite-TIER throng rosters DEMOTE back when a
// promoted body goes quiet. Kind, owner and PLIES SPENT survive the round
// trip; everything richer is deliberately surrendered (a body only demotes
// bare). Everything is data:
//   - MonsterDef.lite?: LiteSpec       — the per-kind opt-in (contact band,
//                                        steering texture; the rest reads
//                                        off the def itself).
//   - ThrongSpec.tier?: 'lite'         — the roster lives in the pool.
//   - ZoneTheme.lite?: ZoneLiteSpec    — ambient pours on a salted stream.
//   - LITE_CFG                         — modular thresholds, never inline.
//
// PURE-LEAF DISCIPLINE (the throng/fog pattern): this module owns the pool
// structure, the config and the pure math; the runtime (boot, steering
// sweep, the pooled bite, carve credit, promotion/demotion) lives in
// world.ts's marked LITE block, and the batch blit in the renderer. Docs:
// docs/engine/lite.md. Probe: balance/probe_lite.ts.
// ---------------------------------------------------------------------------

import type { ActorShape } from './actor';
import type { DamageType } from './stats';
import type { PlySpec } from './plies';

// --- The per-kind opt-in (MonsterDef.lite) ----------------------------------

/** What a full def doesn't already say about its pooled form. Radius, speed,
 *  plies, cling, flier, xp, and the whole render look read off the def. */
export interface LiteSpec {
  /** The pooled bite: per-beat contact vs an opposing actor's rim, scaled by
   *  pressing-body count (capped). Omit for harmless ambience — a cloud that
   *  only exists to be waded through. */
  contact?: {
    damage: number;
    type?: DamageType;
    /** Seconds between bites per victim (default LITE_CFG.contact.beat). */
    beat?: number;
    /** Bodies past this count add nothing to one bite (default
     *  LITE_CFG.contact.countCap) — a cloud, not a stack of knives. */
    countCap?: number;
  };
  /** Steering texture multipliers over LITE_CFG.steer (1 = default). */
  weave?: number;
  erratic?: number;
  separation?: number;
  /** Enemy bodies notice a hostile seat inside this range (default
   *  LITE_CFG.aggro); owned bodies ignore it (the keeper is the goal). */
  aggro?: number;
  /** Pool move speed override (default: the def's base.moveSpeed). */
  speed?: number;
  /** THE TRAMPLE LANE (the Dynasty-Warriors verb): an OPPOSING actor moving
   *  at ≥ minSpeed whose trample mass (effectiveWeight + the `trample` stat)
   *  meets minWeight DISPERSES a body it overlaps — no swing, no cast, the
   *  crossing itself is the kill (credited like any carve). Fliers are
   *  structurally exempt (you cannot step on what isn't underfoot).
   *  Defaults LITE_CFG.trample; opt in with `{}`. */
  trample?: { minSpeed?: number; minWeight?: number };
  /** THE COLLECTIVE'S REGROWTH (kind-level default): ambient pour pockets
   *  of this kind slowly replenish to their poured cap while unmolested —
   *  see LiteRegenSpec. A pour row's own `regen` overrides this. */
  regen?: LiteRegenSpec;
}

/** THE REGROWTH LAW (pockets replenish while unmolested): a pour pocket or
 *  colony remembers its cap and trickles new bodies toward it, but only while
 *  the collective rests — every tear, kill, promotion or trample of its
 *  bodies stamps a quiet clock (`quietSec`) that must fully elapse first,
 *  and a hostile seat standing within `calmRadius` of the heart pauses the
 *  regrowth outright (nothing breeds under a predator's shadow). An ambient
 *  pocket wiped to ZERO is EXTERMINATED — nothing remains to breed back
 *  (until the zone re-boots its salted stream); a BROOD pocket refills from
 *  zero as long as its anchor lives — the nest is the survivor, kill the
 *  nest to end it. All defaults LITE_CFG.regen. */
export interface LiteRegenSpec {
  /** Bodies regrown per second while calm. */
  rate?: number;
  /** Seconds of unbroken quiet after any disturbance before regrowth. */
  quietSec?: number;
  /** Hostile presence within this range of the heart pauses regrowth. */
  calmRadius?: number;
}

/** THE COLONY (MonsterDef.colony) — the collective anchored on a LIVING
 *  body: a nest, a hive, a lumbering carrier. The anchor maintains a pocket
 *  of `monsterId` pool bodies around itself (heart FOLLOWS the anchor — a
 *  walking colony carries its cloud's home with it), seeded at `seedFrac`
 *  of cap when first seen and regrown under the regen law above. The
 *  anchor's death ends the regrowth forever — the exterminator's true
 *  target. The colony kind must itself opt into MonsterDef.lite
 *  (validator-pinned). Named COLONY: `BroodSpec` is the skill fabric's
 *  status-spawn clause ("your poisons brood") — ids are contracts. */
export interface ColonySpec extends LiteRegenSpec {
  monsterId: string;
  /** The collective's size — regrowth ceases at this many live bodies. */
  cap: number;
  /** Scatter radius around the anchor (default LITE_CFG.pour.scatter). */
  radius?: number;
  /** Fraction of cap poured the moment the anchor enters play (default
   *  LITE_CFG.regen.seedFrac) — the collective stands WITH its heart. */
  seedFrac?: number;
}

// --- Ambient pours (ZoneTheme.lite) -----------------------------------------

/** THE POUR'S HOUR (LiteSwarmRow.when) — a structural twin of the radiance
 *  fabric's RadianceCond (world/radiance.ts; the creep FrontCond precedent —
 *  the engine leaf keeps its zero-import doctrine, the World evaluates it
 *  through its own radianceCondHeld). All present clauses AND together. */
export interface LiteCond {
  /** Hold while the sky's radiance sits inside [from, to]. */
  radiance?: { from?: number; to?: number };
  /** Hold while the live sky front's kind is one of these. */
  weather?: string[];
  /** Hold during these day phases. */
  phases?: ('dawn' | 'day' | 'dusk' | 'night')[];
  /** THE BEAT CLAUSE — the radiance clauses' structural sibling: `true`
   *  holds only while THE SURGE HOUR holds over the zone's geyser field
   *  (engine/geysers.ts surgeWindowNear via World.geyserSurge — pure
   *  f(world clock, zone key), so seats and resumes agree), `false` only
   *  in the calm between surges. A zone with no geyser field never holds
   *  `true`. Debut: the Scald Basin's steam-wisp tide (surge → eruptions →
   *  steam → wisps, her cascade), seated at the vents (LiteSwarmRow.seat). */
  surge?: boolean;
}

/** One pour row: `pockets` clusters of `size` bodies each, seated on the
 *  leftover-POI stream (the scenery/puzzle/throng boot discipline). */
export interface LiteSwarmRow {
  monsterId: string;
  pockets: [number, number];
  size: [number, number];
  /** Whether this zone pours at all (default 1). */
  chance?: number;
  /** WHERE the pockets seat (default 'pois' — the leftover-POI stream).
   *  'vents' seats each pocket AT one of the zone's geyser vents (engine/
   *  geysers.ts — count-rolled and authored alike; the heart is the mouth,
   *  the scatter a vent-sized ring, no burrow tell — the vent IS the mark),
   *  on its own salted lane after the field stands (World.bootLiteVentSeats)
   *  so the POI stream keeps its exact shape; a vent-less zone seats
   *  nothing. Debut: the steam-wisp tide pouring off the vents. */
  seat?: 'pois' | 'vents';
  /** THE CONDITIONED POUR — this row's bodies stand only while the
   *  condition holds. Pockets still SEAT at boot (same salted draws, held
   *  or not — the stream's shape is sacred); out of its hour a pocket
   *  pours nothing, breeds nothing, and gently RECEDES toward empty, then
   *  the regrowth law raises the tide again when the hour comes back
   *  (a conditioned row without `regen` adopts the defaults — a tide that
   *  could never rise would be a dead dial). The hour is weather, not
   *  violence: a pocket drained by its own clock is never marked
   *  exterminated. Debut: the grove's firefly tides, `phases:
   *  ['dusk','night']`. */
  when?: LiteCond;
  /** THE REGROWTH LAW for this row's pockets: `true` adopts the kind's own
   *  LiteSpec.regen (or bare config defaults), a spec overrides it, absent
   *  falls back to the kind's default. Pockets remember their poured size
   *  as the cap and replenish toward it while unmolested. */
  regen?: LiteRegenSpec | true;
  /** THE BURROW'S WARDROBE (dress, never mechanics): the doodad kind this
   *  row's ambient regen hearts wear in place of the flesh-mouthed default
   *  (LITE_CFG.regen.burrowKind) — a biome-native mouth over the same law:
   *  the green countries' root gall, the bog's weed blister, the sands'
   *  shard throat (data/doodadVisuals.ts, the colony-burrow wardrobe).
   *  Render-only dress: the seal, the regrowth and the pocket's whole law
   *  never read it, and an undressed row keeps the flesh maw. */
  burrowKind?: string;
  /** One visible appearance per row and zone visit, anchored to a living wild swarm. */
  appearance?: { motif: import('../data/worldMoments').SwarmRise; radius?: number; seconds?: number; sight?: number };
  /** Arrival line on the first pour (the wildlife announce idiom). */
  announce?: string;
  announceColor?: string;
}

/** One live pocket of the regrowth law — an ambient pour heart, or a colony
 *  anchor's WALKING home. World-side registry (zone-local, rebuilt at boot
 *  and by anchor discovery); the executors live in world.ts's LITE block.
 *  Pure data — the pool's `pocket` column indexes into it. */
export interface LitePocket {
  x: number;
  y: number;
  kindIdx: number;
  /** Regrowth ceases at this many live bodies. */
  cap: number;
  rate: number;
  quietSec: number;
  calmRadius: number;
  scatter: number;
  /** Anchoring actor id (0 = ambient). The heart follows a living anchor;
   *  its death extinguishes the pocket — the nest is the true target. */
  anchorId: number;
  /** THE POUR'S HOUR carried onto the pocket (LiteSwarmRow.when): the
   *  regrowth sweep breeds only while held and recedes while not. */
  when?: LiteCond;
  /** Links deferred births to the same one-shot appearance as the initial pour. */
  appearanceRow?: LiteSwarmRow;
  disturbedUntil: number;
  acc: number;
  live: number;
  /** Birth counter — the pocket's own integer-hash stream (regrowth draws
   *  no global rand, so seeded runs stay byte-identical). */
  births: number;
  /** Ever held ≥1 body (guards the extermination read against pours that
   *  refused at capacity). */
  poured: boolean;
  /** Wiped (ambient, live 0) or orphaned (anchor dead): regrows never. */
  extinct: boolean;
}

export interface ZoneLiteSpec { swarms: LiteSwarmRow[] }

// --- Config -----------------------------------------------------------------

/** THE LITE TIER's modular thresholds — tune HERE, never inline. */
export const LITE_CFG = {
  appearance: { radius: 32, seconds: 1.35, sight: 245, scanSeconds: .14 },
  /** Pool capacity (rows). Spawns past it refuse gracefully — never
   *  overwrite. Hundreds with headroom; the arrays are ~50 KB total. */
  capacity: 1536,
  /** Spatial bucket cell size (world units). */
  grid: 48,
  /** Pour-stream salt (distinct from puzzles 0x9c7a11, scenery 0x0f17c5,
   *  throng 0x7a51c3 — the boot lanes never move each other's rolls). */
  salt: 0x11f37e,
  /** Pocket seating: reach off the leftover-POI stream, portal clearance,
   *  scatter radius around a pocket heart (the throng pocket idiom). */
  pour: { reach: 680, portalClear: 220, scatter: 46 },
  /** THE VENT SEAT (LiteSwarmRow.seat 'vents'): the lane's own salt (xor'd
   *  over the pour salt — the POI stream never moves) and the scatter ring
   *  around a vent's mouth. */
  ventSeat: { salt: 0x3a91c7, scatter: 58 },
  /** Steering: velocity chase rate, separation push (px/s at full overlap),
   *  weave figure-eight (rad/s + px amplitude), hash-noise heading wobble
   *  (radians) and its re-roll rate (Hz), per-body speed jitter (±frac). */
  steer: {
    accel: 6,
    sep: 90,
    sepIters: 5,
    weave: 1.7,
    weaveAmp: 22,
    erratic: 0.55,
    wobbleHz: 3,
    speedJitter: 0.18,
  },
  /** The keeper ring an owned, orderless body drifts on (the throng
   *  heel-ring look: id-hashed seat, slow orbit, breathing spread). */
  ring: { dist: 54, spread: 42, spin: 0.24 },
  /** Default notice range for enemy bodies (a seat inside it becomes the
   *  goal; outside it they drift home). */
  aggro: 260,
  /** Home-drift leash: ambient bodies wander this far off their pocket
   *  heart before the drift goal pulls them back. */
  homeLeash: 130,
  /** The pooled bite: default beat per victim, default count cap, reach pad
   *  beyond touching rims, and the per-victim stagger fraction (victims
   *  bite on offset clocks so a crowd never spikes one frame). */
  contact: { beat: 0.55, countCap: 12, pad: 3, stagger: 0.37 },
  /** Promotion budgets: latch promotions per sweep (per whole pool) and the
   *  demote sweep cadence for lite-tier throng bodies gone quiet. */
  promote: { latchPerSweep: 3 },
  demote: { every: 0.5 },
  /** THE TRAMPLE LANE defaults (LiteSpec.trample): the mover's floor speed
   *  (px/s — a walking hero qualifies, a shuffling one doesn't) and the
   *  trample mass floor (effectiveWeight + the `trample` stat; 1 = a fresh
   *  unburdened hero — armored kinds raise it so only the HEAVY crush them). */
  trample: { minSpeed: 110, minWeight: 1 },
  /** THE REGROWTH LAW defaults (LiteRegenSpec): sweep cadence, bodies per
   *  second while calm, the quiet clock a disturbance stamps, the hostile-
   *  presence pause radius, the colony's immediate seed fraction, and the
   *  burrow doodad kind planted at an ambient regen pocket's heart (the
   *  findability tell — it seals when the pocket is exterminated). */
  regen: {
    every: 0.75,
    rate: 1.1,
    quietSec: 6,
    calmRadius: 170,
    seedFrac: 0.65,
    burrowKind: 'colony_burrow',
  },
  /** Obliteration feedback: flashes per carve event before the one big ring
   *  takes over, and the '×N' text threshold. */
  fx: { flashes: 5, countTextAt: 3 },
  /** Wire quantization (px) for the co-op `lt` draw list. */
  wire: { round: 1 },
} as const;

// --- Resolved kinds ---------------------------------------------------------

/** The structural slice of MonsterDef the resolver reads (engine leaf — the
 *  data module imports LiteSpec from here, never the reverse). */
export interface LiteHostDef {
  id: string;
  radius: number;
  color: string;
  shape: ActorShape;
  material?: string;
  look?: string;
  base: Record<string, number>;
  xp: number;
  flier?: boolean;
  plies?: PlySpec;
  cling?: unknown;
  lite?: LiteSpec;
}

/** Per-kind scalars resolved ONCE per zone (kindIdx indexes these rows).
 *  Everything a pool body's update/draw/bite needs, flat. */
export interface LiteKind {
  defId: string;
  radius: number;
  speed: number;
  /** Plies a fresh body of this kind carries at the zone's level (min 1 —
   *  a lite body IS its ply count). */
  plies0: number;
  /** Per-body xp at the zone's level (the createMonster formula, stamped by
   *  the world — aggregated and flushed per sweep on credited deaths). */
  xpValue: number;
  aggro: number;
  /** The kind latches (MonsterDef.cling) — reaching a victim's rim is a
   *  PROMOTION boundary (the real cling sweep seats the promoted body). */
  clings: boolean;
  flier: boolean;
  contactDamage: number;
  contactType: DamageType;
  contactBeat: number;
  countCap: number;
  weave: number;
  erratic: number;
  separation: number;
  /** Trample gates (Infinity speed = the kind is never trampled: no opt-in,
   *  or a flier — you cannot step on what isn't underfoot). */
  trampleMinSpeed: number;
  trampleMinWeight: number;
  /** The kind's default regrowth for ambient pour pockets (null = pours of
   *  this kind never regrow unless their row says so). */
  regen: LiteRegenSpec | null;
  color: string;
  shape: ActorShape;
  material?: string;
  look?: string;
}

/** Resolve a def's pooled form at `level`. Returns null when the kind never
 *  opted in (MonsterDef.lite is the one gate). `xpScale` is the world's
 *  XP_SCALE — the pool pays the same bounty formula createMonster stamps. */
export function resolveLiteKind(
  def: LiteHostDef, level: number, xpScale: number,
): LiteKind | null {
  const spec = def.lite;
  if (!spec) return null;
  const plies = def.plies
    ? Math.max(1, def.plies.count + Math.floor((def.plies.perLevel ?? 0) * Math.max(0, level - 1)))
    : 1;
  return {
    defId: def.id,
    radius: def.radius,
    speed: spec.speed ?? def.base.moveSpeed ?? 100,
    plies0: Math.min(255, plies),
    xpValue: Math.round(def.xp * xpScale * (1 + 0.15 * level)),
    aggro: spec.aggro ?? LITE_CFG.aggro,
    clings: !!def.cling,
    flier: !!def.flier,
    contactDamage: spec.contact?.damage ?? 0,
    contactType: spec.contact?.type ?? 'physical',
    contactBeat: spec.contact?.beat ?? LITE_CFG.contact.beat,
    countCap: spec.contact?.countCap ?? LITE_CFG.contact.countCap,
    weave: spec.weave ?? 1,
    erratic: spec.erratic ?? 1,
    separation: spec.separation ?? 1,
    trampleMinSpeed: spec.trample && !def.flier
      ? (spec.trample.minSpeed ?? LITE_CFG.trample.minSpeed) : Infinity,
    trampleMinWeight: spec.trample?.minWeight ?? LITE_CFG.trample.minWeight,
    regen: spec.regen ?? null,
    color: def.color,
    shape: def.shape,
    material: def.material,
    look: def.look,
  };
}

// --- Pure math --------------------------------------------------------------

/** Deterministic noise in [-1, 1] from a row index and an integer tick —
 *  the pool's whole randomness (no global-rand draws, ever: two seeded runs
 *  produce byte-identical arrays by construction). */
export function liteNoise(i: number, tick: number): number {
  let h = Math.imul(i + 0x9e3779b9, 0x85ebca6b) ^ Math.imul(tick + 0x165667b1, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x27d4eb2f);
  h ^= h >>> 13;
  return ((h >>> 0) / 0xffffffff) * 2 - 1;
}

/** Stable per-row hash for seats/phases (spawn-time salt mixes reuse: the
 *  same row index reborn gets a fresh seat). */
export function liteSeatHash(i: number, salt: number): number {
  let h = Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(salt, 0x85ebca77);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return (h ^ (h >>> 16)) >>> 0;
}

/** The keeper ring: an id-hashed seat angle on a slow orbit at a hashed
 *  spread — the throng heel-ring look for bodies that wear no brain. */
export function liteRingOffset(
  seatHash: number, time: number, out: { x: number; y: number },
): void {
  const ang = ((seatHash & 0xffff) / 0xffff) * Math.PI * 2 + time * LITE_CFG.ring.spin;
  const ring = LITE_CFG.ring.dist + ((seatHash >>> 16) / 0xffff) * LITE_CFG.ring.spread;
  out.x = Math.cos(ang) * ring;
  out.y = Math.sin(ang) * ring;
}

// --- The pool ---------------------------------------------------------------

/** Distance² from point to segment (carve sweeps). */
function segDistSq(px: number, py: number, x0: number, y0: number, x1: number, y1: number): number {
  const dx = x1 - x0, dy = y1 - y0;
  const len = dx * dx + dy * dy;
  let t = len > 0 ? ((px - x0) * dx + (py - y0) * dy) / len : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const ex = px - (x0 + dx * t), ey = py - (y0 + dy * t);
  return ex * ex + ey * ey;
}

/** THE PACKED POOL — struct-of-arrays, zone-local, fixed capacity. The world
 *  executor loops the raw arrays directly (the DOTS discipline: no per-body
 *  objects, no per-body closures on the hot path). Rows recycle through a
 *  free list; `used` is the high-water mark iteration sweeps to. */
export class LitePool {
  readonly cap: number;
  /** Parallel columns (public on purpose — the executor and renderer read
   *  them raw; everything else goes through the methods). */
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly vx: Float32Array;
  readonly vy: Float32Array;
  /** Spawn-seeded phase (weave age offset + the draw bob). */
  readonly phase: Float32Array;
  /** Home anchor (pour-pocket heart; owner ring center for owned rows). */
  readonly hx: Float32Array;
  readonly hy: Float32Array;
  readonly kind: Uint16Array;
  readonly plies: Uint8Array;
  /** 0 = enemy, 1 = player (the Team axis, packed). */
  readonly team: Uint8Array;
  /** Owning actor id (0 = unowned ambience). */
  readonly owner: Int32Array;
  /** Per-row seat hash (ring seat + noise lane; re-salted per rebirth). */
  readonly seat: Uint32Array;
  /** The row's pour-pocket index (the regrowth law's attribution; -1 =
   *  belongs to no pocket — owned rows, dev pours, skill pours). */
  readonly pocket: Int16Array;
  /** THE SOVEREIGNTY GATE's column (engine/tiers.ts sameStory): the STORY a
   *  row lives on — pours seat the ground (0), a demoted throng body keeps
   *  its keeper's story, a promotion hands it back. Bites, carves and
   *  flight sweeps compare it with the other body's tier: a vermin tide in
   *  the street never nips the duct runner beneath it. */
  readonly story: Uint8Array;
  readonly alive: Uint8Array;
  /** Seamless region ownership tag (`0` = untagged/owned; `>= 1` = interned region id).
   *  Zeroed on `reset`, `spawn`, and `free` so recycled row slots never inherit stale region tags. */
  readonly regionTag: Int32Array;

  used = 0;
  liveCount = 0;
  liveTeam0 = 0;
  liveTeam1 = 0;
  private readonly freeList: Int32Array;
  private freeTop = 0;
  private spawnSalt = 0;

  // Uniform-grid buckets (rebuilt per sweep; fresh spawns tracked in unbucketed).
  private cols = 0;
  private rows = 0;
  private boxX = 0;
  private boxY = 0;
  private heads: Int32Array = new Int32Array(0);
  private readonly dirtyBuckets: Int32Array;
  private dirtyCount = 0;
  private headsAllClean = false;
  private readonly nexts: Int32Array;
  private readonly inBucket: Uint8Array;
  private readonly unbucketed: number[] = [];

  constructor(cap: number = LITE_CFG.capacity) {
    this.cap = cap;
    this.x = new Float32Array(cap);
    this.y = new Float32Array(cap);
    this.vx = new Float32Array(cap);
    this.vy = new Float32Array(cap);
    this.phase = new Float32Array(cap);
    this.hx = new Float32Array(cap);
    this.hy = new Float32Array(cap);
    this.kind = new Uint16Array(cap);
    this.plies = new Uint8Array(cap);
    this.team = new Uint8Array(cap);
    this.owner = new Int32Array(cap);
    this.seat = new Uint32Array(cap);
    this.pocket = new Int16Array(cap);
    this.story = new Uint8Array(cap);
    this.alive = new Uint8Array(cap);
    this.regionTag = new Int32Array(cap);
    this.freeList = new Int32Array(cap);
    this.nexts = new Int32Array(cap);
    this.inBucket = new Uint8Array(cap);
    this.dirtyBuckets = new Int32Array(cap);
  }

  get hasBuckets(): boolean {
    return this.cols > 0 && this.rows > 0;
  }

  /** Zone boot: size the buckets to the arena and drop every row. Bucket
   *  dims clamp at 512² so a boundless zone (the Descent) never allocates a
   *  monster grid — far-edge cells just share the rim chains. */
  reset(w: number, h: number): void {
    this.cols = Math.min(512, Math.max(1, Math.ceil(w / LITE_CFG.grid)));
    this.rows = Math.min(512, Math.max(1, Math.ceil(h / LITE_CFG.grid)));
    this.boxX = 0;
    this.boxY = 0;
    if (this.heads.length < this.cols * this.rows) {
      this.heads = new Int32Array(this.cols * this.rows);
    }
    // Empty chains until the first rebuild. A pour can mint a pool's first rows
    // after this frame's sweep, and a flight walks the buckets before the next;
    // a zeroed chain reads "row 0, whose next is row 0", a walk that never returns.
    this.heads.fill(-1);
    this.dirtyCount = 0;
    this.headsAllClean = true;
    this.inBucket.fill(0);
    this.unbucketed.length = 0;
    this.alive.fill(0);
    this.regionTag.fill(0);
    this.used = 0;
    this.liveCount = 0;
    this.liveTeam0 = 0;
    this.liveTeam1 = 0;
    this.freeTop = 0;
  }

  /** Mint one row. Returns the row index, or -1 at capacity (spawns refuse
   *  gracefully — never overwrite a live body). */
  spawn(
    kindIdx: number, x: number, y: number, team: 0 | 1, owner: number,
    plies: number, pocket = -1, story = 0,
  ): number {
    let i: number;
    if (this.freeTop > 0) i = this.freeList[--this.freeTop];
    else if (this.used < this.cap) i = this.used++;
    else return -1;
    this.spawnSalt = (this.spawnSalt + 0x632be5ab) >>> 0;
    this.x[i] = x; this.y[i] = y;
    this.vx[i] = 0; this.vy[i] = 0;
    this.hx[i] = x; this.hy[i] = y;
    this.kind[i] = kindIdx;
    this.plies[i] = Math.max(1, Math.min(255, plies));
    this.team[i] = team;
    this.owner[i] = owner;
    this.seat[i] = liteSeatHash(i, this.spawnSalt);
    this.pocket[i] = pocket;
    this.story[i] = story;
    this.phase[i] = ((this.seat[i] & 0xfff) / 0xfff) * Math.PI * 2;
    this.alive[i] = 1;
    this.regionTag[i] = 0;
    this.inBucket[i] = 0;
    this.unbucketed.push(i);
    this.liveCount++;
    if (team === 1) this.liveTeam1++;
    else this.liveTeam0++;
    return i;
  }

  /** Drop a row (death, promotion, disband). FX and credit are the world's
   *  business — the pool only recycles. */
  free(i: number): void {
    if (!this.alive[i]) return;
    if (this.team[i] === 1) this.liveTeam1 = Math.max(0, this.liveTeam1 - 1);
    else this.liveTeam0 = Math.max(0, this.liveTeam0 - 1);
    this.alive[i] = 0;
    this.regionTag[i] = 0;
    this.inBucket[i] = 0;
    this.liveCount--;
    this.freeList[this.freeTop++] = i;
  }

  /** Rebuild the bucket chains (O(n), once per sweep before queries). */
  rebuildBuckets(): void {
    this.unbucketed.length = 0;
    if (!this.headsAllClean) {
      for (let d = 0; d < this.dirtyCount; d++) {
        this.heads[this.dirtyBuckets[d]] = -1;
      }
      this.dirtyCount = 0;
      this.headsAllClean = true;
    }
    if (this.liveCount <= 0) {
      for (let i = 0; i < this.used; i++) this.inBucket[i] = 0;
      return;
    }
    const g = LITE_CFG.grid;
    // Dynamically anchor (boxX, boxY) when rows live at negative or far-positive
    // seamless world coordinates; discrete 0..w×0..h zones keep (0, 0) untouched.
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (let i = 0; i < this.used; i++) {
      if (!this.alive[i]) { this.inBucket[i] = 0; continue; }
      const rx = this.x[i], ry = this.y[i];
      if (rx < minX) minX = rx;
      if (ry < minY) minY = ry;
      if (rx > maxX) maxX = rx;
      if (ry > maxY) maxY = ry;
    }
    if (minX <= maxX && (this.boxX !== 0 || this.boxY !== 0 || minX < 0 || minY < 0 || maxX >= this.cols * g || maxY >= this.rows * g)) {
      this.boxX = Math.floor(minX / g) * g;
      this.boxY = Math.floor(minY / g) * g;
      this.cols = Math.min(512, Math.max(1, Math.ceil((maxX - this.boxX) / g) + 1));
      this.rows = Math.min(512, Math.max(1, Math.ceil((maxY - this.boxY) / g) + 1));
      const needLen = this.cols * this.rows;
      if (this.heads.length < needLen) {
        const nextHeads = new Int32Array(needLen);
        nextHeads.fill(-1);
        this.heads = nextHeads;
        this.headsAllClean = true;
      }
    } else {
      this.boxX = 0;
      this.boxY = 0;
    }
    const ox = this.boxX, oy = this.boxY;
    for (let i = 0; i < this.used; i++) {
      if (!this.alive[i]) continue;
      let cx = Math.floor((this.x[i] - ox) / g), cy = Math.floor((this.y[i] - oy) / g);
      if (cx < 0) cx = 0; else if (cx >= this.cols) cx = this.cols - 1;
      if (cy < 0) cy = 0; else if (cy >= this.rows) cy = this.rows - 1;
      const c = cy * this.cols + cx;
      const prev = this.heads[c];
      if (prev === -1) this.dirtyBuckets[this.dirtyCount++] = c;
      this.nexts[i] = prev;
      this.heads[c] = i;
      this.inBucket[i] = 1;
    }
    this.headsAllClean = this.dirtyCount === 0;
  }

  /** Visit live rows whose CENTER lies within `r + pad` of (cx, cy) — the
   *  coarse pass; callers refine with per-kind radii. Buckets must be fresh.
   *  The callback may free rows (chains tolerate it within the sweep). */
  forEachIn(cx: number, cy: number, r: number, pad: number, cb: (i: number) => void): void {
    const g = LITE_CFG.grid;
    const reach = r + pad;
    let x0 = Math.floor((cx - reach - this.boxX) / g), x1 = Math.floor((cx + reach - this.boxX) / g);
    let y0 = Math.floor((cy - reach - this.boxY) / g), y1 = Math.floor((cy + reach - this.boxY) / g);
    if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0;
    if (x1 >= this.cols) x1 = this.cols - 1;
    if (y1 >= this.rows) y1 = this.rows - 1;
    const rr = reach * reach;
    for (let by = y0; by <= y1; by++) {
      for (let bx = x0; bx <= x1; bx++) {
        for (let i = this.heads[by * this.cols + bx]; i >= 0; i = this.nexts[i]) {
          if (!this.alive[i] || !this.inBucket[i]) continue;
          const dx = this.x[i] - cx, dy = this.y[i] - cy;
          if (dx * dx + dy * dy <= rr) cb(i);
        }
      }
    }
  }

  /** Gather live row indices whose current post-step position lies within
   *  `reach` of (cx, cy), sorted ascending so RNG/carve order matches a
   *  full `0..used` scan bit-for-bit (including rows minted since the last
   *  `rebuildBuckets()`). `cellSlop` pads bucket bounds for rows that
   *  integrated across a cell border after `rebuildBuckets()`. */
  gatherWithin(cx: number, cy: number, reach: number, cellSlop: number, out: number[]): number[] {
    out.length = 0;
    if (this.liveCount <= 0) return out;
    const rr = reach * reach;
    if (this.cols > 0 && this.rows > 0) {
      const g = LITE_CFG.grid;
      const scan = reach + cellSlop;
      let x0 = Math.floor((cx - scan - this.boxX) / g), x1 = Math.floor((cx + scan - this.boxX) / g);
      let y0 = Math.floor((cy - scan - this.boxY) / g), y1 = Math.floor((cy + scan - this.boxY) / g);
      if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0;
      if (x1 >= this.cols) x1 = this.cols - 1;
      if (y1 >= this.rows) y1 = this.rows - 1;
      for (let by = y0; by <= y1; by++) {
        for (let bx = x0; bx <= x1; bx++) {
          for (let i = this.heads[by * this.cols + bx]; i >= 0; i = this.nexts[i]) {
            if (!this.alive[i] || !this.inBucket[i]) continue;
            const dx = this.x[i] - cx, dy = this.y[i] - cy;
            if (dx * dx + dy * dy <= rr) out.push(i);
          }
        }
      }
    }
    for (let u = 0; u < this.unbucketed.length; u++) {
      const i = this.unbucketed[u];
      if (!this.alive[i] || this.inBucket[i]) continue;
      const dx = this.x[i] - cx, dy = this.y[i] - cy;
      if (dx * dx + dy * dy <= rr) out.push(i);
    }
    const len = out.length;
    if (len > 1) {
      if (len <= 24) {
        for (let k = 1; k < len; k++) {
          const v = out[k];
          let j = k - 1;
          while (j >= 0 && out[j] > v) {
            out[j + 1] = out[j];
            j--;
          }
          out[j + 1] = v;
        }
      } else {
        out.sort((a, b) => a - b);
      }
      // Deduplicate in case a row died and recycled within the same frame's unbucketed list.
      let w = 1;
      for (let k = 1; k < len; k++) {
        if (out[k] !== out[w - 1]) out[w++] = out[k];
      }
      out.length = w;
    }
    return out;
  }

  /** Visit live rows within `pad` of the segment (projectile sweeps),
   *  ordered by distance along it (the pierce budget spends front-first). */
  forEachAlong(
    x0: number, y0: number, x1: number, y1: number, pad: number,
    cb: (i: number) => boolean | void,
  ): void {
    if (this.liveCount <= 0) return;
    const dx = x1 - x0, dy = y1 - y0;
    const len = dx * dx + dy * dy;
    const hits: number[] = this.scratchHits;
    hits.length = 0;
    const pp = pad * pad;
    if (this.cols > 0 && this.rows > 0) {
      const g = LITE_CFG.grid;
      let bx0 = Math.floor((Math.min(x0, x1) - pad - this.boxX) / g), bx1 = Math.floor((Math.max(x0, x1) + pad - this.boxX) / g);
      let by0 = Math.floor((Math.min(y0, y1) - pad - this.boxY) / g), by1 = Math.floor((Math.max(y0, y1) + pad - this.boxY) / g);
      if (bx0 < 0) bx0 = 0; if (by0 < 0) by0 = 0;
      if (bx1 >= this.cols) bx1 = this.cols - 1;
      if (by1 >= this.rows) by1 = this.rows - 1;
      for (let by = by0; by <= by1; by++) {
        for (let bx = bx0; bx <= bx1; bx++) {
          for (let i = this.heads[by * this.cols + bx]; i >= 0; i = this.nexts[i]) {
            if (!this.alive[i] || !this.inBucket[i]) continue;
            if (segDistSq(this.x[i], this.y[i], x0, y0, x1, y1) <= pp) hits.push(i);
          }
        }
      }
    } else {
      for (let u = 0; u < this.unbucketed.length; u++) {
        const i = this.unbucketed[u];
        if (!this.alive[i] || this.inBucket[i]) continue;
        if (segDistSq(this.x[i], this.y[i], x0, y0, x1, y1) <= pp && !hits.includes(i)) hits.push(i);
      }
    }
    if (hits.length > 1 && len > 0) {
      hits.sort((a, b) =>
        ((this.x[a] - x0) * dx + (this.y[a] - y0) * dy)
        - ((this.x[b] - x0) * dx + (this.y[b] - y0) * dy));
    }
    for (const i of hits) { if (cb(i) === true) break; }
  }
  private readonly scratchHits: number[] = [];

  /** Fold a capped separation push for row `i` from its own bucket cell
   *  into `out` (unit-ish vector; caller scales). Own-cell only, at most
   *  `cap` neighbors — dense pockets degrade gracefully instead of going
   *  quadratic. Buckets must be fresh. */
  sepFold(i: number, reach: number, cap: number, out: { x: number; y: number }): void {
    out.x = 0; out.y = 0;
    const g = LITE_CFG.grid;
    let cx = Math.floor((this.x[i] - this.boxX) / g), cy = Math.floor((this.y[i] - this.boxY) / g);
    if (cx < 0) cx = 0; else if (cx >= this.cols) cx = this.cols - 1;
    if (cy < 0) cy = 0; else if (cy >= this.rows) cy = this.rows - 1;
    let seen = 0;
    const rr = reach * reach;
    for (let j = this.heads[cy * this.cols + cx]; j >= 0 && seen < cap; j = this.nexts[j]) {
      if (j === i || !this.alive[j]) continue;
      const dx = this.x[i] - this.x[j], dy = this.y[i] - this.y[j];
      const dd = dx * dx + dy * dy;
      if (dd >= rr || dd === 0) continue;
      seen++;
      const d = Math.sqrt(dd);
      const push = (1 - d / reach) / d;
      out.x += dx * push;
      out.y += dy * push;
    }
  }

  /** Live rows for an owner (optionally one kind) — the throng cap census. */
  countOwned(owner: number, kindIdx?: number): number {
    let n = 0;
    for (let i = 0; i < this.used; i++) {
      if (!this.alive[i] || this.owner[i] !== owner) continue;
      if (kindIdx !== undefined && this.kind[i] !== kindIdx) continue;
      n++;
    }
    return n;
  }
}
