// ---------------------------------------------------------------------------
// LINE OF SIGHT / LINE OF FIRE — the one occlusion raycast.
//
// Two CHANNELS ride one ray, resolved entirely from data the terrain already
// declares (nothing here hardcodes a kind):
//
//   'sight' — what EYES cross. Doodads gate via blocksSightOf (trunks under
//             overhead veils), sightCover supplies finite optical depth,
//             and grid cells use RegionKind.blocksSight. This is the AI-perception channel.
//   'shot'  — what EFFECTS cross: projectiles, rays, placements, chain hops.
//             Doodads gate via blocksProjectiles at bodyRadiusOf (the TRUNK —
//             arrows fly under leaves and stop on the bole) and grid cells via
//             RegionKind.blocksShot.
//
// The semantics the terrain data promises hold everywhere this ray is asked:
// true walls (wall/rampart/flesh_wall/…, rock/cliff doodads) stop both
// channels; chasm-likes (void, chasm/void_chasm discs, water, ledges) stop
// NEITHER — bodies can't cross but shots and eyes sail over; the partial rows
// keep their character (window/parapet: see + shoot through, never walk;
// giant_kelp: walk-through fronds that break sight only).
//
// Geometry notes:
//   - Doodad candidates come from the spatial index (env.doodadsAt), sampled
//     along the segment at queryPad cadence — coverage insertion guarantees
//     every disc that could touch the segment shows up in a sampled bucket.
//     The hit is the exact ray/circle ENTRY point (ordered, so clipping works).
//     A ray STARTING inside a blocking disc counts as blocked at t=0 — the
//     veil rule (under an unbroken crown you are blind both ways) preserved
//     from the original lineOfSight sweep.
//   - Grid rays visit each crossed cell at its exact entry/exit. Thin corner
//     crossings cannot fall between samples; a diagonal pair of walls seals
//     its zero-width seam. A ray on an exposed face can look along/out of it.
//
// World wraps this as lineOfSight / lineOfFire / clipShot; every consumer
// (deliveries, AI perception, aim assist, channel grips) goes through those.
// ---------------------------------------------------------------------------

import type { Doodad } from './levelgen';
import { sightCoverClip, type SightCoverSpan } from './sightCover';
import { blocksProjectiles, blocksSightOf, doodadRuleOf, hitSurfaceOf } from './levelgen';
import { rayShapeT } from './shapes';
import { regionKind } from '../world/regions';
import { isCellWalkField, type CellWalkField } from '../world/tiledWalk';
import type { WalkField } from '../world/walk';
import { SPATIAL_CFG } from './spatial';
import { tierElevOf } from './tiers';
import { PERF_SLABS } from './perfSlabs';

export type OccChannel = 'shot' | 'sight';

/** THE ELEVATION LAW (the tier fabric, engine/tiers.ts): the heights a ray
 *  travels between, in STORY units — lerped along the segment. A blocking
 *  region cell that is tier FLOOR (tierElevOf k) stops the ray only while
 *  the lerped height is BELOW its deck; a true wall (elev null) stops every
 *  height. A blocking doodad fills `LOS_CFG.elev.doodadBand` stories of air
 *  above its own story (Doodad.tier). Omitted = the legacy flat read (every
 *  blocker blocks) — untiered zones pay nothing and change nothing. */
export interface RayElev { from: number; to: number }

/** What castRay needs from the world — the doodad spatial index and the
 *  (optional) walk grid. World satisfies it structurally. */
export interface OccEnv {
  doodadsAt(x: number, y: number): readonly Doodad[];
  occDoodadsAt?(x: number, y: number): readonly Doodad[];
  walk: WalkField | null;
  /** THE VAPOR RIDE (optional): an OPAQUE MEDIUM sample for the 'sight'
   *  channel — true where eyes cannot pass (a planted steam bank's live
   *  lobes: engine/fog.ts FogBankDef.occludesSight → FogField.occludesAt).
   *  Sampled along the segment at the doodad cadence, START INCLUDED (the
   *  veil rule: inside the white you are blind both ways); the first opaque
   *  sample stops the ray as kind 'medium'. Shots never consult it (steam
   *  is not a wall). Absent or always-false == the legacy ray, byte for
   *  byte. */
  opaqueAt?(x: number, y: number): boolean;
}

export interface RayHit {
  x: number;
  y: number;
  /** Distance from the ray origin to the hit, px. */
  d: number;
  /** What stopped it ('medium' = an opaque vapor sample — eyes only). */
  kind: 'doodad' | 'region' | 'medium';
  surface?: Doodad;
}

/** The occlusion fabric's modular thresholds + delivery defaults (the
 *  avoid-hardcoding registry: tune HERE, never inline). */
export const LOS_CFG = {
  /** Pull a clipped placement back from the wall face by this much (px), so
   *  a clamped cast point lands on the castable side of the blocking cell. */
  clipBackoff: 12,
  /** Per-delivery-type DEFAULT occlusion attitude. 'blocked' = walls eat it
   *  AND the refusal lanes engage (hostile targeting skips occluded victims,
   *  the AI holds fire per aiHoldFire); 'travel' = THE AFFORDANCE DOCTRINE
   *  (2026-08-10): the use is gated as a TRAVEL LINE — the cast is NEVER
   *  REFUSED and never stuck, it resolves to the last afforded point along
   *  its line (a leap straight into a wall is a leap that lands where it
   *  began), with CORNER FORGIVENESS via affordTravel below — while every
   *  refusal lane stays disengaged (they key on 'blocked': a Shadow Step
   *  still FINDS its walled foe, then lands honestly short of the wall).
   *  Types absent here are 'free' (melee reach, self buffs — no remote
   *  firing line to cut). DASH is absent BY CONSTRUCTION, not oversight:
   *  its travel is stepped through the mover's own ground clamp every
   *  frame (steppedClamp — a body sweep, not a remote line), so walls
   *  already arrest it and a second gate here would double-judge it.
   *  A skill's own `occlusion` field overrides; a positive `phasing` stat
   *  (support-graftable — Wraith Passage) frees the whole use, so the
   *  through-wall blink stays a BUILD CHOICE, never an accident. */
  delivery: {
    projectile: 'blocked', cone: 'blocked', nova: 'blocked',
    target: 'blocked', ground: 'blocked', storm: 'blocked',
    blink: 'travel', leap: 'travel',
  } as Record<string, 'blocked' | 'free' | 'travel' | undefined>,
  /** THE AFFORDANCE DOCTRINE's forgiveness margin (px): how far sideways a
   *  travel line may be nudged to find a clear lane. Grazing a corner or a
   *  slim trunk by up to this much never truncates the travel; geometry
   *  thick enough to bar the center AND both nudged lanes is a genuine
   *  wall. [FLAGGED dial — awaiting blessing.] */
  afford: { nudge: 10 },
  /** Which delivery types' ZONES occlude per-victim while they tick/pulse.
   *  Ground placements do (a wall shields you from the burning field's far
   *  side); storm strikes fall from the SKY and melee sweeps are traveling
   *  body-momentum — neither consults walls. */
  zoneTickTypes: { ground: true } as Record<string, boolean | undefined>,
  /** THE BAND LAW: which TETHER band lanes occlude per-victim while they
   *  burn. A band is not a placement but a line STRUNG between two anchors,
   *  so the arc has to run from BOTH of them to the ground it burns —
   *  masonry laid anywhere across that run eats the bite (and the ally
   *  mend), exactly as a wall shields you from a burning field's far side
   *  (zoneTickTypes). Keyed by the band's LINK lane rather than by the
   *  laying skill's delivery type, because a band is a lane of its own
   *  however it was strung (a summon's caster-link is not its summon
   *  skill's delivery): TetherSpec.link's three kinds, plus 'pack'
   *  (MonsterDef.tether kin arcs) and 'zap' (the momentary, payload-less
   *  visual arcs — a drawn beam is not a hit surface). Lanes absent here
   *  are 'free', exactly as unlisted delivery types are. The laying skill's
   *  own `occlusion` word overrides, and a positive `phasing` frees the
   *  whole band. */
  tetherLinks: {
    caster: 'blocked', network: 'blocked', target: 'blocked', pack: 'blocked',
  } as Record<string, 'blocked' | 'free' | undefined>,
  /** Delivery types an AI HOLDS FIRE on without a clear firing line (it
   *  repositions instead — pathing does the rest). Free/phasing skills are
   *  never held: the meteor caster keeps bombarding from behind its wall. */
  aiHoldFire: {
    projectile: true, cone: true, target: true, ground: true, storm: true,
  } as Record<string, boolean | undefined>,
  /** Master switch: AI perception is LoS-gated (PerceptionSpec.xray opts a
   *  monster out — tremor-sense reads through stone). */
  perception: true,
  /** Default seconds investigating a LOST lock's copied last seen position.
   * PerceptionSpec.memory overrides it. No blind live-target combat. */
  chaseMemory: 5,
  /** Perception-ray memo TTL (seconds): acquireTarget probes candidates
   *  every tick; the memo keeps the rays at event rate. */
  memoTtl: 0.25,
  /** TTL spread (fraction of memoTtl): each PAIR wears its own deterministic
   *  offset inside ±memoJitter/2. Without it every ray cached in the same
   *  moment (a zone load seeds hundreds at once) expires in the same tick,
   *  re-marches together, and re-stamps the same deadline — a self-
   *  resynchronizing raycast stampede every TTL, measured as the crowded-
   *  zone frame spike. Keyed off the pair (never the rng stream), so seeded
   *  sim runs stay byte-deterministic. 0 restores the shared clock. */
  memoJitter: 0.7,
  /** Seconds an AI channel keeps gnawing a wall before it lets the grip go
   *  (the ray caster gives up and repositions). */
  channelGrace: 0.9,
  /** Controller aim assist skips wall-occluded targets (the veil rule,
   *  extended to stone). */
  aimAssist: true,
  /** THE ELEVATION LAW's dials (the tier fabric — see RayElev). `eye` lifts
   *  a SIGHT ray's endpoints above their floors (a butte pair duels over
   *  open air; a valley eye clears a rim-stander over the lip once the
   *  lerped line tops the cliff — and only then). Shot rays ride FLAT at
   *  the caster's story + eye, which reduces to the projectile sweep's own
   *  law (block iff elev > story) — decision and flight can never disagree.
   *  `doodadBand` is the stories of air a solid body fills above its own
   *  floor: a valley trunk stops valley rays; a deck-height flight sails
   *  over it (and a deck rock never shades the street below). */
  elev: { eye: 0.62, doodadBand: 1 },
};

type RayGrid = Pick<CellWalkField, 'cellSize' | 'regionAt'> & {
  cellKindIdAt?(gx: number, gy: number): string;
  kindByteAtCell?(gx: number, gy: number): number;
  occFlags?: Uint8Array;
  occHanging?: Float64Array;
  occTierElev?: Float64Array;
};

interface CachedKindOcc {
  flags: number; // 1 = blocksShot, 2 = blocksSight, 4 = hasHanging, 8 = hasTierElev
  hanging: number;
  deck: number;
}
const kindOccMemo = new Map<string, CachedKindOcc>();

function getKindOcc(id: string): CachedKindOcc {
  let hit = kindOccMemo.get(id);
  if (hit !== undefined) return hit;
  const k = regionKind(id);
  const deck = tierElevOf(id);
  let flags = 0;
  if (k?.blocksShot) flags |= 1;
  if (k?.blocksSight) flags |= 2;
  if (k?.hangingFrom !== undefined) flags |= 4;
  if (deck !== null) flags |= 8;
  hit = { flags, hanging: k?.hangingFrom ?? 0, deck: deck ?? 0 };
  kindOccMemo.set(id, hit);
  return hit;
}

const gridBandsA = new Float64Array(4);
const gridBandsB = new Float64Array(4);

function gridCellHit(
  grid: RayGrid, cs: number, x: number, y: number,
  enter: number, exit: number, channel: OccChannel,
  elev: RayElev | undefined, dh: number,
  opaqueCell?: (x: number, y: number) => boolean,
): number | null {
  if (opaqueCell !== undefined) {
    const wx = (x + 0.5) * cs, wy = (y + 0.5) * cs;
    if (opaqueCell(wx, wy)) return enter;
  }
  const chBit = channel === 'shot' ? 1 : 2;
  let flags = 0, hanging = 0, deck = 0;
  if (grid.kindByteAtCell !== undefined && grid.occFlags !== undefined) {
    const kb = grid.kindByteAtCell(x, y);
    flags = grid.occFlags[kb];
    if (flags === 0) return null;
    if ((flags & (chBit | 4)) === 0) return null;
    if ((flags & 4) !== 0) hanging = grid.occHanging![kb];
    if ((flags & 8) !== 0) deck = grid.occTierElev![kb];
  } else {
    const id = grid.cellKindIdAt ? grid.cellKindIdAt(x, y) : grid.regionAt((x + 0.5) * cs, (y + 0.5) * cs);
    if (id === 'ground') return null;
    const occ = getKindOcc(id);
    flags = occ.flags;
    if ((flags & (chBit | 4)) === 0) return null;
    hanging = occ.hanging;
    deck = occ.deck;
  }
  let hit: number | null = null;
  const h0 = elev ? elev.from + dh * enter : 0;
  const h1 = elev ? elev.from + dh * exit : 0;
  if ((flags & 4) !== 0 && elev) {
    if (h0 >= hanging) hit = enter;
    else if (h1 > hanging) hit = (hanging - elev.from) / dh;
  }
  if ((flags & chBit) !== 0) {
    if (!elev || (flags & 8) === 0 || h0 < deck) return enter;
    if (h1 < deck) {
      const crossing = (deck - elev.from) / dh;
      hit = hit === null ? crossing : Math.min(hit, crossing);
    }
  }
  return hit;
}

function gridBandsAt(
  grid: RayGrid, cs: number, x: number, y: number,
  channel: OccChannel, elev: RayElev | undefined,
  opaqueCell: ((x: number, y: number) => boolean) | undefined,
  out: Float64Array,
): number {
  if (opaqueCell !== undefined) {
    const wx = (x + 0.5) * cs, wy = (y + 0.5) * cs;
    if (opaqueCell(wx, wy)) {
      out[0] = -Infinity; out[1] = Infinity;
      return 1;
    }
  }
  const chBit = channel === 'shot' ? 1 : 2;
  let flags = 0, hanging = 0, deck = 0;
  if (grid.kindByteAtCell !== undefined && grid.occFlags !== undefined) {
    const kb = grid.kindByteAtCell(x, y);
    flags = grid.occFlags[kb];
    if ((flags & (chBit | 4)) === 0) return 0;
    if ((flags & 4) !== 0) hanging = grid.occHanging![kb];
    if ((flags & 8) !== 0) deck = grid.occTierElev![kb];
  } else {
    const id = grid.cellKindIdAt ? grid.cellKindIdAt(x, y) : grid.regionAt((x + 0.5) * cs, (y + 0.5) * cs);
    if (id === 'ground') return 0;
    const occ = getKindOcc(id);
    flags = occ.flags;
    if ((flags & (chBit | 4)) === 0) return 0;
    hanging = occ.hanging;
    deck = occ.deck;
  }
  let n = 0;
  if ((flags & 4) !== 0 && elev) {
    out[0] = hanging; out[1] = Infinity;
    n = 1;
  }
  if ((flags & chBit) !== 0) {
    const base = n * 2;
    out[base] = -Infinity;
    out[base + 1] = (elev && (flags & 8) !== 0) ? deck : Infinity;
    n++;
  }
  return n;
}

function gridHitAt(
  grid: RayGrid, cs: number, x: number, y: number,
  enter: number, exit: number, alongX: boolean, alongY: boolean,
  channel: OccChannel, elev: RayElev | undefined, dh: number,
  opaqueCell?: (x: number, y: number) => boolean,
): number | null {
  // A ray exactly ALONG a lattice line is blocked only when both sides
  // are solid. This avoids choosing sight by grid-floor rounding at a face.
  if (!alongX && !alongY) return gridCellHit(grid, cs, x, y, enter, exit, channel, elev, dh, opaqueCell);
  // Intersect HEIGHT bands, not just first-hit times: a deck on one side
  // and a partition above it on the other never close the same air.
  const nb = gridBandsAt(grid, cs, x - (alongX ? 1 : 0), y - (alongY ? 1 : 0), channel, elev, opaqueCell, gridBandsB);
  const na = gridBandsAt(grid, cs, x, y, channel, elev, opaqueCell, gridBandsA);
  if (na === 0 || nb === 0) return null;
  let best: number | null = null;
  const h0 = elev ? elev.from + dh * enter : 0;
  const h1 = elev ? elev.from + dh * exit : 0;
  for (let i = 0; i < na; i++) {
    const a0 = gridBandsA[i * 2], a1 = gridBandsA[i * 2 + 1];
    for (let j = 0; j < nb; j++) {
      const lo = Math.max(a0, gridBandsB[j * 2]), hi = Math.min(a1, gridBandsB[j * 2 + 1]);
      if (lo >= hi) continue;
      let hit: number | null = null;
      if (h0 >= lo && h0 < hi) hit = enter;
      else if (dh > 0 && h0 < lo && h1 > lo) hit = (lo - elev!.from) / dh;
      else if (dh < 0 && h0 >= hi && h1 < hi) hit = (hi - elev!.from) / dh;
      if (hit !== null) best = best === null ? hit : Math.min(best, hit);
    }
  }
  return best;
}

/** First grid blocker as a segment fraction, or null. Shared by gameplay
 *  rays and the visual veil's point queries. `opaqueCell` adds render-only
 *  roof coverage at CELL CENTRES, matching the veil's edge extraction.
 *  DDA visits only crossed cells: O(crossings), independent of corner depth.
 *  The forward cell owns the origin; entering a wall blocks at zero while
 *  leaving its face is clear. An isolated tangent does not cross a solid,
 *  but two blocking side cells seal a diagonal pinch. */
export function castGridRay(
  grid: Pick<CellWalkField, 'cellSize' | 'regionAt'>, from: { x: number; y: number }, to: { x: number; y: number },
  channel: OccChannel, elev?: RayElev, maxT = 1,
  opaqueCell?: (x: number, y: number) => boolean,
): number | null {
  const dx = to.x - from.x, dy = to.y - from.y;
  const limit = Math.min(1, maxT);
  if (limit <= 0 || (dx === 0 && dy === 0)) return null;
  if (PERF_SLABS.active) PERF_SLABS.gridRaysCast++;
  const cs = grid.cellSize;
  const sx = Math.sign(dx), sy = Math.sign(dy);
  let cx = Math.floor(from.x / cs), cy = Math.floor(from.y / cs);
  const onX = from.x === cx * cs, onY = from.y === cy * cs;
  if (sx < 0 && onX) cx--;
  if (sy < 0 && onY) cy--;
  let tx = sx ? ((cx + (sx > 0 ? 1 : 0)) * cs - from.x) / dx : Infinity;
  let ty = sy ? ((cy + (sy > 0 ? 1 : 0)) * cs - from.y) / dy : Infinity;
  const dtx = sx ? cs / Math.abs(dx) : Infinity;
  const dty = sy ? cs / Math.abs(dy) : Infinity;
  const dh = elev ? elev.to - elev.from : 0;
  const alongX = !sx && onX, alongY = !sy && onY;
  let enter = 0;
  while (enter < limit) {
    const exit = Math.min(tx, ty, limit);
    const hit = gridHitAt(grid, cs, cx, cy, enter, exit, alongX, alongY, channel, elev, dh, opaqueCell);
    if (hit !== null) return hit;
    if (exit >= limit) break;
    // Arithmetic tolerance only: never inflate a wall or erase a positive
    // sliver. Exact ties examine BOTH side cells before entering the diagonal.
    if (sx && sy && Math.abs(tx - ty) <= Number.EPSILON * 8 * Math.max(1, Math.abs(tx), Math.abs(ty))) {
      const a = gridCellHit(grid, cs, cx + sx, cy, exit, exit, channel, elev, dh, opaqueCell);
      const b = gridCellHit(grid, cs, cx, cy + sy, exit, exit, channel, elev, dh, opaqueCell);
      if (a !== null && b !== null) return exit;
      cx += sx; cy += sy; tx += dtx; ty += dty;
    } else if (tx < ty) { cx += sx; tx += dtx; }
    else { cy += sy; ty += dty; }
    enter = exit;
  }
  return null;
}

type StampedDoodad = Doodad & { _rayStamp?: number; _rayEpoch?: number };
let nextRayStamp = 0;
let rayEpoch = 1;
const rayCoverScratch: SightCoverSpan[] = [];
const rayCoverPool: SightCoverSpan[] = [];
const affordFromScratch = { x: 0, y: 0 };
const affordToScratch = { x: 0, y: 0 };

/** First blocker along from→to on the given channel, or null when clear.
 *  Doodad surfaces and grid-cell entries are tested geometrically. */
export function castRay(
  env: OccEnv,
  from: { x: number; y: number }, to: { x: number; y: number },
  channel: OccChannel,
  elev?: RayElev,
): RayHit | null {
  const dx = to.x - from.x, dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  if (len <= 1e-6) return null;
  if (PERF_SLABS.active) PERF_SLABS.raysCast++;
  let bestT = Infinity;
  let kind: RayHit['kind'] = 'doodad';
  let surface: Doodad | undefined;
  const band = LOS_CFG.elev.doodadBand;
  let coverCount = 0;

  let stamp = ++nextRayStamp;
  if (stamp >= 0x7fffffff) {
    nextRayStamp = 1;
    stamp = 1;
    rayEpoch++;
  }
  const epoch = rayEpoch;

  // --- doodad surfaces (spatial-index buckets sampled along the segment) ----
  // Geometry rides the hit-surface fabric (engine/shapes.ts): discs keep the
  // exact classic ray/circle entry math; oblong surfaces (door slabs) resolve
  // by the slab test — so an arrow-slit beside a closed door's slab line
  // reads exactly as the pixels promise. Start-inside blocks at t=0 (the
  // veil rule) on every shape.
  const steps = Math.ceil(len / SPATIAL_CFG.queryPad);
  // THE VAPOR RIDE: the 'sight' channel samples the env's opaque medium at
  // the same cadence — the first swallowed sample stops the eye (start
  // included: the veil rule). Shots never ask; an env without the hook or
  // with no medium standing pays one optional-call check per sample.
  const opaque = channel === 'sight' && env.opaqueAt !== undefined;
  const useOccIdx = env.occDoodadsAt !== undefined;
  const padT = SPATIAL_CFG.queryPad / len;
  for (let i = 0; i <= steps; i++) {
    const ts = steps > 0 ? i / steps : 0;
    if (ts > bestT + padT) break;
    const sx = from.x + dx * ts, sy = from.y + dy * ts;
    if (opaque && ts < bestT && env.opaqueAt!(sx, sy)) {
      bestT = ts; kind = 'medium';
    }
    const bucket = useOccIdx ? env.occDoodadsAt!(sx, sy) : env.doodadsAt(sx, sy);
    for (let j = 0; j < bucket.length; j++) {
      const o = bucket[j];
      const so = o as StampedDoodad;
      if (so._rayStamp === stamp && so._rayEpoch === epoch) continue;
      if (so._rayStamp === undefined) {
        Object.defineProperties(so, {
          _rayStamp: { value: stamp, writable: true, enumerable: false, configurable: true },
          _rayEpoch: { value: epoch, writable: true, enumerable: false, configurable: true },
        });
      } else {
        so._rayStamp = stamp;
        so._rayEpoch = epoch;
      }
      const density = channel === 'sight' ? doodadRuleOf(o.kind).sightCover : undefined;
      if (density && density > 0 && !o.gone && !o.felled) {
        // Exact disc chord, clipped to the ray and to the foliage's story.
        const ux = dx / len, uy = dy / len;
        const ox = o.pos.x - from.x, oy = o.pos.y - from.y;
        const along = ox * ux + oy * uy;
        const across2 = Math.max(0, ox * ox + oy * oy - along * along);
        if (across2 < o.radius * o.radius) {
          const half = Math.sqrt(o.radius * o.radius - across2);
          let start = Math.max(0, along - half), end = Math.min(len, along + half);
          if (elev) {
            const floor = o.tier ?? 0, slope = (elev.to - elev.from) / len;
            if (Math.abs(slope) < 1e-9) {
              if (elev.from < floor || elev.from >= floor + band) end = start;
            } else {
              const a = (floor - elev.from) / slope, b = (floor + band - elev.from) / slope;
              start = Math.max(start, Math.min(a, b)); end = Math.min(end, Math.max(a, b));
            }
          }
          if (end > start) {
            let span = rayCoverPool[coverCount];
            if (!span) rayCoverPool[coverCount] = span = { from: start, to: end, density };
            else { span.from = start; span.to = end; span.density = density; }
            if (coverCount === 0) rayCoverScratch.length = 0;
            rayCoverScratch.push(span);
            coverCount++;
          }
        }
      }
      if (o.gone || (channel === 'shot' ? !blocksProjectiles(o) : !blocksSightOf(o))) continue;
      const t = rayShapeT(hitSurfaceOf(o, channel), o.pos.x, o.pos.y, from.x, from.y, dx, dy);
      if (t === null || t >= bestT) continue;
      if (elev) {
        // THE ELEVATION LAW: a body fills [tier, tier+band) stories of air —
        // it stops the ray only where the lerped height crosses that band.
        const dT = o.tier ?? 0;
        const h = elev.from + (elev.to - elev.from) * t;
        if (h < dT || h >= dT + band) continue;
      }
      bestT = t; kind = 'doodad'; surface = o;
    }
  }

  if (coverCount > 0) {
    const t = sightCoverClip(rayCoverScratch) / len;
    if (t <= 1 && t < bestT) { bestT = t; kind = 'doodad'; }
  }

  // --- grid cells (the same traversal the visual visibility query uses) ---
  if (isCellWalkField(env.walk)) {
    const t = castGridRay(env.walk, from, to, channel, elev, Math.min(1, bestT));
    if (t !== null && t < bestT) { bestT = t; kind = 'region'; }
  }

  if (bestT === Infinity) return null;
  return { x: from.x + dx * bestT, y: from.y + dy * bestT, d: bestT * len, kind, surface: channel === 'shot' && kind === 'doodad' ? surface : undefined };
}

/** Zero-allocation boolean occlusion query (`castRay(...) !== null`), short-
 *  circuiting immediately on grid wall hits or the first blocking doodad/medium. */
export function castRayBlocked(
  env: OccEnv,
  from: { x: number; y: number }, to: { x: number; y: number },
  channel: OccChannel,
  elev?: RayElev,
): boolean {
  const dx = to.x - from.x, dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  if (len <= 1e-6) return false;
  if (PERF_SLABS.active) PERF_SLABS.raysCast++;
  if (isCellWalkField(env.walk)) {
    if (castGridRay(env.walk, from, to, channel, elev, 1) !== null) return true;
  }
  const band = LOS_CFG.elev.doodadBand;
  let coverCount = 0;
  let stamp = ++nextRayStamp;
  if (stamp >= 0x7fffffff) {
    nextRayStamp = 1;
    stamp = 1;
    rayEpoch++;
  }
  const epoch = rayEpoch;
  const steps = Math.ceil(len / SPATIAL_CFG.queryPad);
  const opaque = channel === 'sight' && env.opaqueAt !== undefined;
  const useOccIdx = env.occDoodadsAt !== undefined;
  const ux = dx / len, uy = dy / len;
  for (let i = 0; i <= steps; i++) {
    const ts = steps > 0 ? i / steps : 0;
    const sx = from.x + dx * ts, sy = from.y + dy * ts;
    if (opaque && env.opaqueAt!(sx, sy)) return true;
    const bucket = useOccIdx ? env.occDoodadsAt!(sx, sy) : env.doodadsAt(sx, sy);
    for (let j = 0; j < bucket.length; j++) {
      const o = bucket[j];
      const so = o as StampedDoodad;
      if (so._rayStamp === stamp && so._rayEpoch === epoch) continue;
      if (so._rayStamp === undefined) {
        Object.defineProperties(so, {
          _rayStamp: { value: stamp, writable: true, enumerable: false, configurable: true },
          _rayEpoch: { value: epoch, writable: true, enumerable: false, configurable: true },
        });
      } else {
        so._rayStamp = stamp;
        so._rayEpoch = epoch;
      }
      if (!o.gone && (channel === 'shot' ? blocksProjectiles(o) : blocksSightOf(o))) {
        const t = rayShapeT(hitSurfaceOf(o, channel), o.pos.x, o.pos.y, from.x, from.y, dx, dy);
        if (t !== null) {
          if (!elev) return true;
          const dT = o.tier ?? 0;
          const h = elev.from + (elev.to - elev.from) * t;
          if (h >= dT && h < dT + band) return true;
        }
      }
      const density = channel === 'sight' ? doodadRuleOf(o.kind).sightCover : undefined;
      if (density && density > 0 && !o.gone && !o.felled) {
        const ox = o.pos.x - from.x, oy = o.pos.y - from.y;
        const along = ox * ux + oy * uy;
        const across2 = Math.max(0, ox * ox + oy * oy - along * along);
        if (across2 < o.radius * o.radius) {
          const half = Math.sqrt(o.radius * o.radius - across2);
          let start = Math.max(0, along - half), end = Math.min(len, along + half);
          if (elev) {
            const floor = o.tier ?? 0, slope = (elev.to - elev.from) / len;
            if (Math.abs(slope) < 1e-9) {
              if (elev.from < floor || elev.from >= floor + band) end = start;
            } else {
              const a = (floor - elev.from) / slope, b = (floor + band - elev.from) / slope;
              start = Math.max(start, Math.min(a, b)); end = Math.min(end, Math.max(a, b));
            }
          }
          if (end > start) {
            let span = rayCoverPool[coverCount];
            if (!span) rayCoverPool[coverCount] = span = { from: start, to: end, density };
            else { span.from = start; span.to = end; span.density = density; }
            if (coverCount === 0) rayCoverScratch.length = 0;
            rayCoverScratch.push(span);
            coverCount++;
          }
        }
      }
    }
  }
  if (coverCount > 0) {
    const t = sightCoverClip(rayCoverScratch) / len;
    if (t <= 1) return true;
  }
  return false;
}

/** THE AFFORDANCE READ (the 'travel' attitude's corner forgiveness): judge
 *  from→to as a TRAVEL LINE rather than a firing line. The center ray is
 *  asked first; when it is barred, two parallel lanes nudged ±afford.nudge
 *  sideways are tried, and ANY clear lane AFFORDS the whole travel — a
 *  clipped corner or a grazed slim trunk never truncates the verb (the
 *  traveler is allowed a sidestep's imprecision; lightly tapping a rock
 *  must not stop the player). Geometry that bars every lane is a genuine
 *  wall: the travel clips at the CENTER ray's hit. Lanes are judged whole
 *  (start included — hugging a blocker grants no passage through it, the
 *  veil rule per lane). Returns null when the travel is afforded, else the
 *  center hit to clip at. Pure and rng-free: a clear line costs one ray
 *  and answers byte-identically to castRay alone. */
export function affordTravel(
  env: OccEnv,
  from: { x: number; y: number }, to: { x: number; y: number },
  elev?: RayElev,
): RayHit | null {
  const hit = castRay(env, from, to, 'shot', elev);
  if (!hit) return null;
  const dx = to.x - from.x, dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  if (len <= 1e-6) return hit;
  const px = -dy / len, py = dx / len;
  for (let side = 1; side >= -1; side -= 2) {
    const off = LOS_CFG.afford.nudge * side;
    affordFromScratch.x = from.x + px * off;
    affordFromScratch.y = from.y + py * off;
    affordToScratch.x = to.x + px * off;
    affordToScratch.y = to.y + py * off;
    if (!castRay(env, affordFromScratch, affordToScratch, 'shot', elev)) return null;
  }
  return hit;
}
