// ---------------------------------------------------------------------------
// INTERIOR ZONES — zones that are ALL inside: the dungeon (rooms + corridors
// + doors), the labyrinth (a braided maze), the edifice (a building's floor
// plan filling the whole arena). One graph pipeline drives the room family:
//
//   place rooms (scatter or BSP)  →  connect (kNN candidates, an MST spine,
//   loop extras by `loopiness`)   →  carve  →  hang DOORS on the room mouths
//   →  assign room ROLES by graph depth (open registry: the deepest room is
//   a sanctum, dead ends are reliquaries)  →  furnish them with ordinary
//   layout stamps confined to the room (ctx.sampleRect).
//
// Everything is layoutParams DATA (wall/floor region kinds, room counts, door
// chances, loopiness, corridor width), so a crypt catacomb, a cavern warren,
// and a manor interior are parameter sets on two generators — never three
// engines. Doors are REAL DoodadDoor doodads (dwell/breakable, Zone Memory,
// co-op) riding a synthesized PlacedStructure record; their grid cells stay
// GROUND while the doodad does the blocking, so ambient spawns still populate
// the rooms behind them (the D2 promise: open the door, the pack is waiting)
// and every reachability contract holds without special cases.
// ---------------------------------------------------------------------------

import { vec, type Vec2 } from '../core/math';
import type { StampSpec, ZoneDef } from '../data/zones';
import { GridWalkField, createNativeInteriorGrid } from '../world/gridWalk';
import {
  doorSurfaceOf, layoutParam, layTraveledWay, registerLayout, registerTrapPass, scatterDecoration,
  stampEntries, type DoodadDoor, type GenCtx, type PlacedDoor, type PlacedStructure,
} from './levelgen';
import { ringPath, trackRider } from './tracks';
import { TRAPWORK_CFG } from './trapworks';
import { installInteriorRecipeGround } from './nativeRecipeGround';

const CELL = 30;
/** Interior margin (cells) between the arena border and any carved space. */
const EDGE_CELLS = 2;

// --- ROOM ROLES ---------------------------------------------------------------
// What a room IS once the graph knows where it sits: the registry maps graph
// positions (deepest / dead-end / anywhere) to furnishing + POIs, so "treasure
// waits at the bottom" is data a package can extend or replace.

export interface InteriorRoleDef {
  id: string;
  /** Which ROLE POOL this row belongs to (default 'common'). A zone draws
   *  the pools its `layoutParams.rolePools` names — default ['common'] — so
   *  a themed interior (the formicary's 'nest') can carry its own room
   *  vocabulary without crypt braziers leaking into the colony or colony
   *  eggs into the crypts. Absent everywhere = exactly the classic sweep. */
  pool?: string;
  /** How rooms are picked: 'deepest' = max BFS depth from the entry room,
   *  'deadend' = degree-1 rooms (deep first), 'any' = uniform rng picks. */
  pick: 'deepest' | 'deadend' | 'any';
  /** Rooms per zone wearing this role (default 1). */
  max?: number;
  /** Pin a POI at the room center — spawner objects and gem caches nest at
   *  POIs, so the deepest room pays out with zero bespoke loot code. */
  poi?: boolean;
  /** Ordinary layout stamps scattered INSIDE the room (scoped sampling). */
  furnish?: StampSpec[];
}

const INTERIOR_ROLES: Record<string, InteriorRoleDef> = {};

export function registerInteriorRole(def: InteriorRoleDef): void {
  if (INTERIOR_ROLES[def.id]) console.warn(`[interiors] re-registering role '${def.id}' — overriding`);
  INTERIOR_ROLES[def.id] = def;
}

export function hasInteriorRole(id: string): boolean { return id in INTERIOR_ROLES; }

/** All registered roles (boot validation walks their furnish entries). */
export function interiorRoleDefs(): InteriorRoleDef[] { return Object.values(INTERIOR_ROLES); }

registerInteriorRole({
  id: 'sanctum',
  pick: 'deepest',
  poi: true,
  furnish: [
    { kind: 'brazier', count: [2, 3] },
    { kind: 'burial_urn', count: [2, 4] },
    { kind: 'bone_pile', count: [1, 2] },
  ],
});

registerInteriorRole({
  id: 'reliquary',
  pick: 'deadend',
  max: 2,
  furnish: [
    { kind: 'burial_urn', count: [2, 3] },
    { kind: 'web', count: [1, 2] },
    { kind: 'clay_pots', count: [1, 2] },
  ],
});

// --- THE ROOM-GRAPH GENERATOR ---------------------------------------------------

interface IntRoom {
  x: number; y: number; w: number; h: number; // world px, cell-aligned
  cx: number; cy: number;                     // center (world px)
  portal?: boolean;
}

interface IntDoorRoll { open: boolean; breakable: boolean }

function rectsOverlap(a: IntRoom, b: IntRoom, gap: number): boolean {
  return a.x < b.x + b.w + gap && b.x < a.x + a.w + gap
    && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;
}

function cellRoom(c0: number, r0: number, wC: number, hC: number, portal?: boolean): IntRoom {
  const x = c0 * CELL, y = r0 * CELL, w = wC * CELL, h = hC * CELL;
  return { x, y, w, h, cx: x + w / 2, cy: y + h / 2, ...(portal ? { portal: true } : {}) };
}

/** The dungeon/edifice body. `preset` sits between the def's layoutParams and
 *  the defaults, so 'edifice' is 'dungeon' with different data — one engine. */
function interiorLayout(ctx: GenCtx, def: ZoneDef, preset?: Record<string, unknown>): void {
  const P = <T,>(key: string, dflt: T): T => {
    const v = def.layoutParams?.[key];
    if (v !== undefined) return v as T;
    const p = preset?.[key];
    return p === undefined ? dflt : (p as T);
  };
  const { rng, arena } = ctx;
  const initial = createNativeInteriorGrid(arena.w, arena.h, CELL);
  const { grid } = initial;
  let handedOff = false;
  try {
  const wallKind = P('interiorWall', 'wall');
  const floorKind = P('interiorFloor', 'ground');
  // A fresh grid is all byte-0 'wall'; only a THEMED wall needs painting.
  if (wallKind !== 'wall') grid.fillRegion(0, 0, arena.w - 0.01, arena.h - 0.01, wallKind);
  const colsTotal = Math.floor(arena.w / CELL), rowsTotal = Math.floor(arena.h / CELL);
  const halfW = Math.max(12, (P('corridorCells', 1.8) as number) * CELL * 0.5 - 0.1);

  // 1) PORTAL CHAMBERS — the entry and every exit gets a small room clamped
  // inside the margin, so portals always open onto connected floor (the rooms
  // join the graph like any other; the spur carve guarantees the exact portal
  // point itself).
  const rooms: IntRoom[] = [];
  for (const pt of [ctx.entry, ...ctx.exits]) {
    const wC = 5, hC = 4;
    const c0 = Math.max(EDGE_CELLS, Math.min(colsTotal - EDGE_CELLS - wC, Math.round(pt.x / CELL) - Math.floor(wC / 2)));
    const r0 = Math.max(EDGE_CELLS, Math.min(rowsTotal - EDGE_CELLS - hC, Math.round(pt.y / CELL) - Math.floor(hC / 2)));
    rooms.push(cellRoom(c0, r0, wC, hC, true));
  }

  // 2) BODY ROOMS — scatter (rejection-placed rect rooms; the organic dungeon)
  // or BSP (recursive splits; the architected floor plan). Draws are seeded and
  // ordered; early-outs never reorder later draws within a seed.
  const minC = P('roomCellsMin', 4), maxC = P('roomCellsMax', 8);
  if (P<string>('arrangement', 'scatter') === 'bsp') {
    const maxLeaf = P('bspLeaf', 10);
    const leaves: { c0: number; r0: number; c1: number; r1: number }[] = [];
    const split = (c0: number, r0: number, c1: number, r1: number, depth: number): void => {
      const wC = c1 - c0 + 1, hC = r1 - r0 + 1;
      if ((wC <= maxLeaf && hC <= maxLeaf) || depth > 7) { leaves.push({ c0, r0, c1, r1 }); return; }
      const splitW = wC === hC ? rng.chance(0.5) : wC > hC;
      const lo = (splitW ? c0 : r0) + minC + 1;
      const hi = (splitW ? c1 : r1) - minC - 1;
      if (lo > hi) { leaves.push({ c0, r0, c1, r1 }); return; }
      const cut = rng.int(lo, hi);
      if (splitW) { split(c0, r0, cut - 1, r1, depth + 1); split(cut + 1, r0, c1, r1, depth + 1); }
      else { split(c0, r0, c1, cut - 1, depth + 1); split(c0, cut + 1, c1, r1, depth + 1); }
    };
    split(EDGE_CELLS, EDGE_CELLS, colsTotal - 1 - EDGE_CELLS, rowsTotal - 1 - EDGE_CELLS, 0);
    for (const lf of leaves) {
      // Shrink each leaf 0-1 cells per side (rolled) so the plan reads built,
      // not milled; skip leaves that would collapse or swallow a portal room.
      const s0 = rng.int(0, 1), s1 = rng.int(0, 1), s2 = rng.int(0, 1), s3 = rng.int(0, 1);
      const c0 = lf.c0 + s0, r0 = lf.r0 + s1, c1 = lf.c1 - s2, r1 = lf.r1 - s3;
      if (c1 - c0 + 1 < minC || r1 - r0 + 1 < minC) continue;
      const room = cellRoom(c0, r0, c1 - c0 + 1, r1 - r0 + 1);
      if (rooms.some(o => o.portal && rectsOverlap(o, room, 0))) continue;
      rooms.push(room);
    }
  } else {
    const roomBand = P('rooms', [8, 13] as [number, number]);
    const target = rng.int(roomBand[0], roomBand[1]);
    const attempts = target * 9;
    let placed = 0;
    for (let i = 0; i < attempts && placed < target; i++) {
      const wC = rng.int(minC, maxC), hC = rng.int(minC, maxC);
      const c0 = rng.int(EDGE_CELLS, Math.max(EDGE_CELLS, colsTotal - EDGE_CELLS - wC));
      const r0 = rng.int(EDGE_CELLS, Math.max(EDGE_CELLS, rowsTotal - EDGE_CELLS - hC));
      const room = cellRoom(c0, r0, wC, hC);
      if (rooms.some(o => rectsOverlap(o, room, CELL))) continue; // 1-cell wall minimum
      rooms.push(room);
      placed++;
    }
  }

  // 3) CONNECT — kNN candidates give local edges, an MST over the complete
  // distance graph guarantees ONE component, and `loopiness` keeps a fraction
  // of the non-tree candidates as loops (shortcuts, flanking routes).
  const n = rooms.length;
  const d2 = (a: number, b: number): number => {
    const dx = rooms[a].cx - rooms[b].cx, dy = rooms[a].cy - rooms[b].cy;
    return dx * dx + dy * dy;
  };
  const candKeys = new Set<string>();
  const cands: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const near = rooms.map((_, j) => j).filter(j => j !== i).sort((a, b) => d2(i, a) - d2(i, b)).slice(0, 3);
    for (const j of near) {
      const key = `${Math.min(i, j)}:${Math.max(i, j)}`;
      if (!candKeys.has(key)) { candKeys.add(key); cands.push([Math.min(i, j), Math.max(i, j)]); }
    }
  }
  const inTree = new Array<boolean>(n).fill(false);
  inTree[0] = true;
  const edges: [number, number][] = [];
  const edgeKeys = new Set<string>();
  for (let added = 1; added < n; added++) {
    let bi = -1, bj = -1, bd = Infinity;
    for (let i = 0; i < n; i++) {
      if (!inTree[i]) continue;
      for (let j = 0; j < n; j++) {
        if (inTree[j]) continue;
        const dd = d2(i, j);
        if (dd < bd) { bd = dd; bi = i; bj = j; }
      }
    }
    if (bj < 0) break;
    inTree[bj] = true;
    edges.push([Math.min(bi, bj), Math.max(bi, bj)]);
    edgeKeys.add(`${Math.min(bi, bj)}:${Math.max(bi, bj)}`);
  }
  const loopiness = P('loopiness', 0.16);
  for (const [i, j] of cands) {
    const keep = rng.chance(loopiness); // roll BEFORE the membership filter
    if (!keep || edgeKeys.has(`${i}:${j}`)) continue;
    edgeKeys.add(`${i}:${j}`);
    edges.push([i, j]);
  }

  // 4) CARVE — rooms as region fills, corridors as L-runs between centers,
  // then the portal spurs (AFTER the corridors, so nothing re-walls a mouth).
  for (const r of rooms) grid.fillRegion(r.x, r.y, r.x + r.w - 0.01, r.y + r.h - 0.01, floorKind);
  for (const [i, j] of edges) {
    const a = rooms[i], b = rooms[j];
    grid.carveCorridor(a.cx, a.cy, b.cx, a.cy, halfW);
    grid.carveCorridor(b.cx, a.cy, b.cx, b.cy, halfW);
  }
  for (let p = 0; p < 1 + ctx.exits.length; p++) {
    const pt = [ctx.entry, ...ctx.exits][p];
    grid.carveCorridor(pt.x, pt.y, rooms[p].cx, rooms[p].cy, Math.max(halfW, 20));
  }

  // 5) DOORS — each corridor end may hang a door at its room's mouth. The
  // door is a REAL DoodadDoor doodad (dwell/breakable; blocks move + shots +
  // sight while closed) whose grid cells stay GROUND: ambient spawns and the
  // reachability invariant see the open topology (rooms behind doors still
  // populate — the pack waits for you), while the doodad does the blocking.
  const doorChance = P('doorChance', 0.55);
  const breakChance = P('doorBreakChance', 0.45);
  const placedDoors: PlacedDoor[] = [];
  const doorCellKeys = new Set<string>();
  let doorOrdinal = 0;
  const sid = 'interior#0';
  const doorAt = (cells: { x: number; y: number; w: number; h: number }, normal: Vec2, roll: IntDoorRoll): void => {
    if (!roll.open) return;
    if (cells.x < 0 || cells.y < 0 || cells.x + cells.w > arena.w || cells.y + cells.h > arena.h) return;
    const key = `${cells.x}:${cells.y}:${cells.w}:${cells.h}`;
    if (doorCellKeys.has(key)) return;
    doorCellKeys.add(key);
    const pos = vec(cells.x + cells.w / 2, cells.y + cells.h / 2);
    // Keep the original saved id even when a neighbouring roll is discarded.
    const id = sid + '/d' + doorOrdinal++;
    // Validate the finished carve, including other corridors and portal spurs.
    // A leaf needs two stone jambs, clear space through the whole opening,
    // and a clear lane on both sides. Never put a gate across a junction.
    const along = normal.x ? cells.h : cells.w;
    const seat = (u: number, v: number) => vec(pos.x - normal.y * u + normal.x * v, pos.y + normal.x * u + normal.y * v);
    for (const side of [-1, 1]) {
      const jamb = seat(side * (along + CELL) / 2, 0);
      if (grid.kindAt(jamb.x, jamb.y) !== wallKind) return;
    }
    for (let u = (CELL - along) / 2; u < along / 2; u += CELL) {
      for (const v of [-CELL, 0, CELL]) {
        const p = seat(u, v);
        if (!grid.isWalkable(p.x, p.y)) return;
      }
    }
    // At most one threshold per short neck. This also rejects crossed leaves.
    for (const other of placedDoors) {
      const r = other.door.cells!;
      if (Math.abs(pos.x - other.pos.x) < (cells.w + r.w) / 2 + 2 * CELL &&
          Math.abs(pos.y - other.pos.y) < (cells.h + r.h) / 2 + 2 * CELL) return;
    }
    const door: DoodadDoor = {
      id,
      mode: roll.breakable ? 'both' : 'dwell',
      cells,
    };
    ctx.doodads.push({
      pos, radius: Math.max(cells.w, cells.h) / 2,
      kind: 'door', dir: Math.atan2(normal.y, normal.x), door,
      // The slab IS the hitbox (hit-surface fabric): flush with the wall
      // line, thin as the drawn bar — the old breach-spanning circle is what
      // made Durance corridors feel like running into invisible walls.
      hitbox: doorSurfaceOf(cells, normal),
    });
    placedDoors.push({ door, pos, normal });
  };
  const breadth = (center: number): [number, number] => {
    const lo = Math.floor((center - halfW) / CELL), hi = Math.floor((center + halfW) / CELL);
    return [lo * CELL, (hi - lo + 1) * CELL];
  };
  for (const [i, j] of edges) {
    const a = rooms[i], b = rooms[j];
    // Rolls first (both ends), geometry filters after — the draw discipline.
    const rollA: IntDoorRoll = { open: rng.chance(doorChance), breakable: rng.chance(breakChance) };
    const rollB: IntDoorRoll = { open: rng.chance(doorChance), breakable: rng.chance(breakChance) };
    const dx = Math.sign(b.cx - a.cx), dy = Math.sign(b.cy - a.cy);
    // The L runs horizontal at y=a.cy to x=b.cx, then vertical at x=b.cx.
    // A's MOUTH sits on whichever of its edges the L actually crosses: the
    // horizontal leg only leaves A when b.cx clears A's x-span (rooms that
    // overlap in x exit through A's top/bottom on the vertical leg instead —
    // a door on the never-crossed edge would open into blank wall).
    const seg1LeavesA = b.cx < a.x || b.cx > a.x + a.w;
    if (seg1LeavesA && dx !== 0) {
      const col = dx > 0 ? Math.floor((a.x + a.w) / CELL) : Math.floor(a.x / CELL) - 1;
      const [y, h] = breadth(a.cy);
      doorAt({ x: col * CELL, y, w: CELL, h }, vec(dx, 0), rollA);
    } else if (dy !== 0) {
      const row = dy > 0 ? Math.floor((a.y + a.h) / CELL) : Math.floor(a.y / CELL) - 1;
      const [x, w] = breadth(b.cx);
      doorAt({ x, y: row * CELL, w, h: CELL }, vec(0, dy), rollA);
    }
    // B's MOUTH mirrors it: the vertical leg only enters B when a.cy clears
    // B's y-span; otherwise the arrival is horizontal at y=a.cy.
    const seg2EntersB = a.cy < b.y || a.cy > b.y + b.h;
    if (seg2EntersB && dy !== 0) {
      const row = dy > 0 ? Math.floor(b.y / CELL) - 1 : Math.floor((b.y + b.h) / CELL);
      const [x, w] = breadth(b.cx);
      doorAt({ x, y: row * CELL, w, h: CELL }, vec(0, -dy), rollB);
    } else if (dx !== 0) {
      const col = dx > 0 ? Math.floor(b.x / CELL) - 1 : Math.floor((b.x + b.w) / CELL);
      const [y, h] = breadth(a.cy);
      doorAt({ x: col * CELL, y, w: CELL, h }, vec(-dx, 0), rollB);
    }
  }

  // 6) THE STRUCTURE RECORD — doors + optional styled floors ride the one
  // PlacedStructure shape the engine already ships (Zone Memory doorState,
  // co-op ZoneMsg, breakable door-actors, the ambient-spawn reachability
  // gate). rect is deliberately EMPTY (0×0 at the origin): the zone IS the
  // structure, and an honest whole-zone rect would veto every reachability
  // rescue carve (insideStructure) — in an interior, carving through a wall
  // is the correct rescue, not a breach.
  const floorStyle = P('floorStyle', '');
  const placed: PlacedStructure = {
    id: sid, defId: 'interior',
    // Off-map sentinel: even a 0×0 rect AT THE ORIGIN would claim a
    // CARVE_MARGIN halo of the arena's corner in reachability's
    // insideStructure test — park it far outside instead.
    rect: { x: -1e5, y: -1e5, w: 0, h: 0 },
    cellSize: CELL,
    roofs: [], roofStyle: 'stone',
    floors: floorStyle ? rooms.map(r => ({ x: r.x, y: r.y, w: r.w, h: r.h })) : [],
    ...(floorStyle ? { floorStyle } : {}),
    courtyards: [],
    doors: placedDoors,
    slots: [],
  };
  (ctx.structures ??= []).push(placed);

  // 7) ROLES — BFS depth over the FINAL edge set from the entry room, then the
  // registry decides what the deep rooms are and how they dress.
  ctx.walk = grid;
  if (initial.claim) {
    installInteriorRecipeGround(ctx, grid, initial.claim);
    handedOff = true;
  }
  const adj: number[][] = rooms.map(() => []);
  for (const [i, j] of edges) { adj[i].push(j); adj[j].push(i); }
  const depth = new Array<number>(n).fill(-1);
  depth[0] = 0;
  const queue = [0];
  while (queue.length) {
    const cur = queue.shift()!;
    for (const nx of adj[cur]) if (depth[nx] < 0) { depth[nx] = depth[cur] + 1; queue.push(nx); }
  }
  const assigned = new Set<number>();
  if (P('roles', true)) {
    // The pool gate: a zone draws only the role pools it names (default the
    // common pool), so themed interiors keep their own furniture vocabulary.
    const pools = new Set<string>((P('rolePools', undefined) as string[] | undefined) ?? ['common']);
    for (const role of interiorRoleDefs()) {
      if (!pools.has(role.pool ?? 'common')) continue;
      const eligible = rooms.map((_, i) => i)
        .filter(i => !rooms[i].portal && !assigned.has(i) && depth[i] >= 0);
      const max = role.max ?? 1;
      let picks: number[] = [];
      if (role.pick === 'deepest') {
        picks = [...eligible].sort((x, y) => depth[y] - depth[x]).slice(0, max);
      } else if (role.pick === 'deadend') {
        picks = eligible.filter(i => adj[i].length === 1).sort((x, y) => depth[y] - depth[x]).slice(0, max);
      } else {
        const pool = [...eligible];
        for (let k = 0; k < max && pool.length; k++) picks.push(pool.splice(rng.int(0, pool.length - 1), 1)[0]);
      }
      for (const i of picks) {
        assigned.add(i);
        const r = rooms[i];
        if (role.poi) ctx.pois.push(vec(r.cx, r.cy));
        if (role.furnish?.length) {
          const prev = ctx.sampleRect;
          try {
            ctx.sampleRect = {
              x: r.x + CELL, y: r.y + CELL,
              w: Math.max(CELL, r.w - CELL * 2), h: Math.max(CELL, r.h - CELL * 2),
            };
            stampEntries(ctx, role.furnish);
          } finally {
            ctx.sampleRect = prev;
          }
        }
      }
    }
  }

  // 7.5) THE TRAP PASS (the trapworks fabric): the crypt's mechanisms laid
  // WITH the geometry in hand — saw lanes down real corridor stretches,
  // rotor mincers in real chambers, plates wired to volleys/boulders/false
  // floors at real coordinates. Runs BEFORE scatter so every carved groove
  // is clearway-protected against squatting clutter.
  layInteriorTrapworks(ctx, P('trapworks', undefined) as TrapGenSpec | undefined,
    { rooms, adj, assigned, grid, halfW, doors: placedDoors });

  // 8) The tileset's own clutter dresses the carved floor (walk-gated), same
  // as rooms/flesh/mycelia.
  scatterDecoration(ctx, def);
  } finally {
    if (!handedOff) initial.claim?.close();
  }
}

// --- THE TRAP PASS -------------------------------------------------------------
// layoutParams.trapworks (TrapGenSpec) dials which mechanism archetypes a
// tileset's interiors field and how hard. All geometry-honest: candidates are
// measured off the ACTUAL carved corridors (grid center-line runs outside
// every room rect) and the ACTUAL rooms, portals and doors keep clearance,
// and every rng draw rides the layout stream — genqa's determinism invariant
// pins the whole pass for free.

/** The tileset dial set (layoutParams.trapworks). Chances roll per attempt
 *  slot (max slots each), so draw shape is fixed per archetype. */
export interface TrapGenSpec {
  /** Always-on buzzsaw lanes shuttling long corridor stretches. */
  sawHalls?: { chance: number; max?: number };
  /** Room-spanning rotor arms wheeling big chambers (the meat mincer).
   *  Every laid wheel rolls its own character off the dials — all optional,
   *  defaults = the classic pair at 105px/s:
   *  `blades` [lo,hi] arms per wheel; `speed` [lo,hi] rim px/s (a wide band
   *  is the "some wheels turn slowly" lever — hub size varies the angular
   *  feel further); `seating` 'even' fans the arms uniformly, 'random'
   *  seats them free (clusters happen — three arms nearly stacked, one
   *  lonely gap); `reverse` chance a wheel runs widdershins; `greatBlade`
   *  chance a wheel mounts the ONE enormous arm instead (ruin_greatblade,
   *  forced single — falls back to the fan in halls too small for its tip);
   *  `sweepArm` chance a wheel swings the blunt CARRY-bar instead
   *  (ruin_sweeparm, push 'along' — bodies are batted around the ring: the
   *  trap's physics instead of its edge; greatBlade outranks);
   *  `rider` overrides the default arm kind. */
  mincerRooms?: {
    chance: number; max?: number;
    blades?: [number, number]; speed?: [number, number];
    seating?: 'even' | 'random'; reverse?: number; greatBlade?: number;
    sweepArm?: number;
    rider?: string;
  };
  /** THE BLADE LATTICE — one hall TILED with small async wheels: a grid of
   *  hubs, every node rolling its own speed, spin direction, blade count,
   *  seat and fill, so the floor reads as a field of desynced machinery
   *  with WALKABLE SEAMS (pitch is clamped so adjacent sweeps can never
   *  overlap; `fill` misses leave lanes through). ADAPTIVE: it takes the
   *  grandest unused hall and clamps hub size so a 2×2 grid fits what it
   *  accepts — a mean hall shrinks the wheels, a hopeless one stays quiet
   *  (author roomCellsMax up if a face wants full-size lattice halls).
   *  Dials: `pitch` hub grid spacing px; `hubR` [lo,hi] ring radius;
   *  `blades` [lo,hi] per hub; `speed` [lo,hi] rim px/s; `reverse` per-hub
   *  widdershins chance; `fill` per-node occupancy; `maxHubs` budget (the
   *  rider cap stays honest); `rider` arm kind (default ruin_scythe). */
  bladeLattice?: {
    chance: number; max?: number;
    pitch?: number; hubR?: [number, number]; blades?: [number, number];
    speed?: [number, number]; reverse?: number; fill?: number;
    maxHubs?: number; rider?: string;
  };
  /** A visible plate mid-corridor wired to a dart volley raking across it. */
  dartWards?: { chance: number; max?: number };
  /** A HIDDEN plate deep in a long hall that looses the cradled boulder
   *  down it (single-use; the runway groove is the tell). */
  boulderRuns?: { chance: number; max?: number };
  /** Hidden plates in dead-end chambers whose wrong step drops the floor
   *  into the stratum below (the pitfall fabric's descend). */
  falseFloors?: { chance: number; max?: number };
  /** THE WIRE WARD — the fabric's TRIPLINE half: a taut wire strung
   *  wall-to-wall across a hall, and the hall itself the firing line. Where
   *  a dartWard's plate is a PLACE you can walk around, a wire is the whole
   *  width — you leap it (sparesAirborne) or you learn where the old city
   *  strung them. The bolts fly ALONG the corridor in evenly-spread lanes,
   *  so the seams between them are real ground, and the volley's rake
   *  strokes the whole hall before a single one flies.
   *  Dials: `rays` [lo,hi] firing lanes down the hall; `crossfire` chance
   *  the FAR mouth answers too (alternating lanes fire back the other way);
   *  `rearm` seconds until the wire re-tightens (absent = ONE snare for the
   *  visit — a cut wire stays cut, and the zone's own re-mint is the reset). */
  wireWards?: {
    chance: number; max?: number;
    rays?: [number, number]; crossfire?: number; rearm?: number;
  };
  /** THE DART GALLERY — the fabric's WIRED-STANDING archetype (the 'lanes'
   *  effect's field debut): a long hall of cross-firing wall maws on
   *  STANDING once+rearm lanes born DISARMED — only the carved cross-grooves
   *  and the maws betray the dormant corridor — with a HIDDEN flagstone deep
   *  in the gallery wired `{lanes, on}` and one visible plate past the far
   *  mouth wired `{lanes, off}`. Stepping the wrong flag WAKES the corridor
   *  around you (stations both ahead and behind — committed either way);
   *  beating it to the far plate stills it. Both plates re-arm, so a stilled
   *  gallery re-wakes on the next wrong step — baiting a pack across the
   *  flag is the intended play, forever.
   *  Dials: `stations` [lo,hi] firing maws across the hall (alternating
   *  walls, phase-marched down the corridor; geometry may trim the count);
   *  `speed` dart px/s; `cadence` seconds each maw rests between shots (the
   *  lane's rearm, [1,90]); `rider` overrides the standing-dart kind
   *  (default ruin_stinger). Absent OR chance 0 = the block never draws —
   *  the authored matrix cannot move (probe §13 pins byte-parity). */
  dartLanes?: {
    chance: number; max?: number;
    stations?: [number, number]; speed?: number; cadence?: number; rider?: string;
  };
  /** THE LEVER DOOR — the switch lane's generation debut (the 'door' effect
   *  wired to the VISIBLE lever tier): an unclaimed dead-end chamber's mouth
   *  door is re-hung 'switched' (the push refuses READABLY — the mechanism
   *  is the way in) and a RUIN LEVER stands a stride outside it against the
   *  corridor wall, wearing its own 'pull' door record wired back to the
   *  barred mouth. The pull is the door fabric's own dwell; a thrown lever
   *  stays thrown; the room behind is OPTIONAL ground (leaf rooms only —
   *  the way onward is never barred). Dials: chance/max. Absent OR chance 0
   *  = the block never draws — the dial-gate law (probe §14 pins absent ==
   *  chance-0 byte-parity). */
  leverDoors?: { chance: number; max?: number };
}

/** THE ARCHETYPE CENSUS — the runtime mirror of TrapGenSpec's field set, for
 *  the boot net (data/validate.ts) to key authored dial rows against.
 *  `Record<keyof TrapGenSpec, true>` makes tsc hold it complete both ways —
 *  a new archetype field cannot compile without its census row, and a census
 *  row cannot outlive its field — so the net's known-key list can never
 *  drift behind the spec it polices. */
const TRAP_ARCH_CENSUS: Record<keyof TrapGenSpec, true> = {
  sawHalls: true, mincerRooms: true, bladeLattice: true, dartWards: true,
  boulderRuns: true, falseFloors: true, wireWards: true, dartLanes: true,
  leverDoors: true,
};
export const TRAP_ARCHETYPES: readonly string[] = Object.keys(TRAP_ARCH_CENSUS);

/** The geometry the trap pass measures against. The interior generators build
 *  it in-recipe; a SURFACE recipe with real room/corridor truth records it as
 *  `ctx.trapGeo` instead (roomsLayout) and generateLayout's finished-grid tail
 *  feeds it back through the registerTrapPass seam — one pass, every caller. */
export interface TrapGeo {
  rooms: IntRoom[];
  adj: number[][];
  assigned: Set<number>;
  grid: GridWalkField;
  halfW: number;
  doors: PlacedDoor[];
  /** Pre-computed straight candidate legs (the labyrinth hands its lattice
   *  runs over directly — chained collinear links; chambers ride `rooms`).
   *  When present these REPLACE the room-graph edge walk; each leg is still
   *  grid-validated + trimmed through corridorStretch, so a chamber crossing
   *  or a braid knock never fools a lane onto unwalkable ground. */
  runs?: { a: Vec2; b: Vec2 }[];
}

/** A straight corridor stretch: the longest center-line run along one leg of
 *  an L-corridor that is walkable and OUTSIDE every room rect. */
interface TrapStretch { a: Vec2; b: Vec2; len: number; horiz: boolean; used?: boolean }

function corridorStretch(geo: TrapGeo, from: Vec2, to: Vec2): TrapStretch | null {
  const horiz = Math.abs(to.y - from.y) < 0.01;
  const len = Math.hypot(to.x - from.x, to.y - from.y);
  if (len < 60) return null;
  const step = CELL / 2;
  const n = Math.ceil(len / step);
  let best: [number, number] | null = null;
  let runStart = -1;
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    const x = from.x + (to.x - from.x) * f, y = from.y + (to.y - from.y) * f;
    const clear = geo.grid.isWalkable(x, y)
      && !geo.rooms.some(r => x > r.x - 2 && x < r.x + r.w + 2 && y > r.y - 2 && y < r.y + r.h + 2);
    if (clear && runStart < 0) runStart = i;
    if ((!clear || i === n) && runStart >= 0) {
      const runEnd = clear ? i : i - 1;
      if (!best || runEnd - runStart > best[1] - best[0]) best = [runStart, runEnd];
      runStart = -1;
    }
  }
  if (!best) return null;
  // Shrink both ends most of a cell so lanes never kiss a room mouth (or its
  // door) — dungeon corridors are SHORT; over-trimming starves every archetype.
  const f0 = Math.min(1, (best[0] * step + CELL * 0.8) / len);
  const f1 = Math.max(0, (best[1] * step - CELL * 0.8) / len);
  if (f1 <= f0) return null;
  const a = vec(from.x + (to.x - from.x) * f0, from.y + (to.y - from.y) * f0);
  const b = vec(from.x + (to.x - from.x) * f1, from.y + (to.y - from.y) * f1);
  const sl = Math.hypot(b.x - a.x, b.y - a.y);
  return sl >= 80 ? { a, b, len: sl, horiz } : null;
}

function layInteriorTrapworks(ctx: GenCtx, spec: TrapGenSpec | undefined, geo: TrapGeo): void {
  if (!spec) return;
  const { rng } = ctx;
  const portalPts = [ctx.entry, ...ctx.exits];
  const clearOfPortals = (p: Vec2, min = 150): boolean =>
    portalPts.every(q => Math.hypot(p.x - q.x, p.y - q.y) >= min);
  const clearOfDoors = (p: Vec2, min = 70): boolean =>
    geo.doors.every(d => Math.hypot(p.x - d.pos.x, p.y - d.pos.y) >= min);
  const lerpAt = (s: TrapStretch, f: number): Vec2 =>
    vec(s.a.x + (s.b.x - s.a.x) * f, s.a.y + (s.b.y - s.a.y) * f);

  // Candidate stretches off the REAL carved corridors, longest first. The
  // room-graph walks its L-legs; a runs-bearing caller (the labyrinth)
  // hands its lattice chains over instead — one validator either way.
  const stretches: TrapStretch[] = [];
  const seen = new Set<string>();
  const legs: [Vec2, Vec2][] = [];
  if (geo.runs) {
    for (const r of geo.runs) legs.push([r.a, r.b]);
  } else {
    for (let i = 0; i < geo.rooms.length; i++) {
      for (const j of geo.adj[i]) {
        if (j <= i) continue;
        const a = geo.rooms[i], b = geo.rooms[j];
        legs.push([vec(a.cx, a.cy), vec(b.cx, a.cy)]);
        legs.push([vec(b.cx, a.cy), vec(b.cx, b.cy)]);
      }
    }
  }
  for (const leg of legs) {
    const s = corridorStretch(geo, leg[0], leg[1]);
    if (!s) continue;
    const key = `${Math.round((s.a.x + s.b.x) / 2)}:${Math.round((s.a.y + s.b.y) / 2)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (!clearOfPortals(lerpAt(s, 0.5), 130)) continue;
    stretches.push(s);
  }
  stretches.sort((x, y) => y.len - x.len);
  const takeStretch = (minLen: number): TrapStretch | null => {
    for (const s of stretches) {
      if (!s.used && s.len >= minLen) { s.used = true; return s; }
    }
    return null;
  };

  // --- BOULDER RUNS: the longest halls first (hidden plate deep in, cradle
  // at the head, runway groove the whole way — single-use).
  for (let k = 0; k < (spec.boulderRuns?.max ?? 1); k++) {
    const want = rng.chance(spec.boulderRuns?.chance ?? 0);
    if (!want) continue;
    const s = takeStretch(240);
    if (!s) continue;
    const plate = lerpAt(s, 0.62);
    if (!clearOfDoors(plate)) continue;
    (ctx.trapworks ??= []).push({
      id: `gen_boulder${k}`,
      trigger: { kind: 'plate', at: plate, r: 15 },
      hidden: true,
      effects: [{ kind: 'boulder', from: { x: s.a.x, y: s.a.y }, to: { x: s.b.x, y: s.b.y } }],
    });
    ctx.doodads.push({ pos: vec(s.a.x, s.a.y), radius: 24, kind: 'boulder_cradle' });
    layTraveledWay(ctx, [s.a, s.b], { kind: 'track_groove', band: [12, 15], step: 26, overgrowth: 0 });
  }

  // --- THE DART GALLERY: the 'lanes' effect's field debut — a hall of
  // standing cross-fire the corridor CARRIES disarmed until the wrong
  // flagstone wakes it. Each station is a tagged once+rearm lane firing from
  // a wall maw (alternating walls, phases marched down the hall so the wave
  // reads); the hidden flag deep in the gallery is wired {lanes, on}, the
  // visible plate past the far mouth {lanes, off}, and both re-arm — the
  // stilled gallery re-wakes on the next wrong step, and baiting a pack
  // across the flag is the intended play. Seated after the boulder run and
  // before the always-drawing plates: like the wire it is GATED ON THE DIAL
  // — an absent or chance-0 face burns no draws, so no standing seed moves
  // for an archetype it never fields (probe §13 pins absent == chance-0
  // byte-parity) — and its hunger is the saw's own 140 (measured: these
  // interiors grow FEW long halls — a 190 ask starved 3 of 4 probe ruins;
  // at 140 a short hall carries the compact 2-station lesson and a grand
  // one scales to the full march).
  const dl = spec.dartLanes;
  if (dl && dl.chance > 0) {
    for (let k = 0; k < (dl.max ?? 1); k++) {
      const want = rng.chance(dl.chance);
      if (!want) continue;
      // Fixed draw shape (the wheel discipline): roll the dials, then site.
      const stBand = dl.stations ?? [3, 5];
      let n = rng.int(stBand[0], stBand[1]);
      const s = takeStretch(140);
      if (!s) continue;
      const perpX = s.horiz ? 0 : 1, perpY = s.horiz ? 1 : 0;
      // The station field [fA,fB]; the silencing plate stands past its far
      // edge (fOff), so the gap between the last crossing and the plate is
      // real ground — you still the gallery from OUTSIDE its teeth.
      const fA = 0.14, fB = 0.80, fOff = 0.95;
      const span = (fB - fA) * s.len;
      n = Math.max(2, Math.min(n, Math.floor(span / 56) + 1));
      const stepF = (fB - fA) / (n - 1);
      // The wrong flag sits BETWEEN the first and second crossings: you meet
      // one dormant groove before it (forewarned), and once it clicks the
      // gallery is live on BOTH sides of you.
      const flagAt = lerpAt(s, fA + stepF / 2);
      const offAt = lerpAt(s, fOff);
      // The silencing plate lives NEAR the mouth by design (it is the exit
      // lever) — measured mouths seat it 30-35px inside the door, a clear
      // stride past the thin slab, so ask only that it stays off the leaf
      // itself (26 ≈ slab half-thickness + a rim). A door-funneled walker
      // may press it on the way in: set 'off' is a mercy lever — it can
      // only forgive, never spring. The deep flag keeps the full clearance.
      if (!clearOfDoors(flagAt) || !clearOfDoors(offAt, 26)) continue;
      const reach = geo.halfW + CELL * 0.9;
      const tag = `gen_dartlane${k}`;
      const speed = Math.min(600, Math.max(60, dl.speed ?? 340));
      const cadence = Math.min(90, Math.max(1, dl.cadence ?? 1.6));
      const rider = dl.rider ?? 'ruin_stinger';
      for (let i = 0; i < n; i++) {
        const c = lerpAt(s, fA + i * stepF);
        const side = i % 2 === 0 ? 1 : -1;
        const a = vec(c.x + perpX * reach * side, c.y + perpY * reach * side);
        const b = vec(c.x - perpX * reach * side, c.y - perpY * reach * side);
        (ctx.tracks ??= []).push({
          path: [{ x: a.x, y: a.y }, { x: b.x, y: b.y }],
          mode: 'once', rearm: cadence, speed,
          riders: [{ kind: rider, phase: i / n }],
          tag, armed: false, groove: true,
        });
        // The maw at the firing wall (dart_maw, the dartWard's own tell) —
        // the parked pending stinger rests in it between shots.
        ctx.doodads.push({
          pos: vec(a.x - perpX * side * 4, a.y - perpY * side * 4),
          radius: 12, kind: 'dart_maw',
        });
        // Carve only the WALKABLE crossing — the lane's ends are buried in
        // masonry (the dartWard ray law); the groove is floor truth.
        layTraveledWay(ctx, [
          vec(c.x + perpX * (geo.halfW - 2) * side, c.y + perpY * (geo.halfW - 2) * side),
          vec(c.x - perpX * (geo.halfW - 2) * side, c.y - perpY * (geo.halfW - 2) * side),
        ], { kind: 'track_groove', band: [9, 12], step: 20, overgrowth: 0 });
      }
      (ctx.trapworks ??= []).push({
        id: `${tag}_flag`,
        trigger: { kind: 'plate', at: flagAt, r: 15 },
        hidden: true,
        rearm: 2.5,
        effects: [{ kind: 'lanes', tags: [tag], set: 'on' }],
      }, {
        id: `${tag}_still`,
        trigger: { kind: 'plate', at: offAt, r: 16 },
        rearm: 1.5,
        effects: [{ kind: 'lanes', tags: [tag], set: 'off' }],
        color: '#9db4a6',
      });
    }
  }

  // --- WIRE WARDS: the fabric's TRIPLINE half. A wire strung wall-to-wall
  // across a hall, wired to a volley that rakes the hall's own LENGTH — the
  // plate archetypes give you a place to step around, a wire gives you none.
  //
  // TWO placement laws meet here. (1) SITE HUNGER decides the order, the blade
  // lattice's own rule: the longest halls are the scarcest thing this generator
  // makes, and after the boulder run (240) the wire (130) asks for more travel
  // than a saw (140) or a ward (130) can pay back — laid LAST it measured
  // exactly ZERO wires over 24 minted ruins, starved by the plates in front of
  // it. (2) The block is GATED ON THE DIAL rather than burning the customary
  // chance draw, which is what makes law 1 free: a face that strings no wire
  // draws nothing here whatever position the block sits in, so no standing seed
  // moves for an archetype it never fields. (A face that DOES author one accepts
  // the shift, exactly as it would for any dial change.)
  const wd2 = spec.wireWards;
  for (let k = 0; wd2 && k < (wd2.max ?? 1); k++) {
    const want = rng.chance(wd2.chance ?? 0);
    if (!want) continue;
    // The per-laid draw shape is fixed (the wheel discipline): roll the seat
    // and every dial, then site — a future dial never reshuffles a seed.
    const f = rng.range(0.34, 0.66);
    const rayBand = wd2.rays ?? [2, 3];
    const lanes = rng.int(rayBand[0], rayBand[1]);
    const cross = rng.chance(wd2.crossfire ?? 0);
    const s = takeStretch(130);
    if (!s) continue;
    const at = lerpAt(s, f);
    if (!clearOfDoors(at)) continue;
    const perpX = s.horiz ? 0 : 1, perpY = s.horiz ? 1 : 0;
    // The wire spans past the walkable width and bites into the masonry —
    // the anchors are wall furniture, the taut span between them is the trap.
    const span = geo.halfW + CELL * 0.35;
    const wa = vec(at.x - perpX * span, at.y - perpY * span);
    const wb = vec(at.x + perpX * span, at.y + perpY * span);
    // The firing lanes: bolts down the corridor's LENGTH, spread evenly ACROSS
    // its width so the gaps between them stay honest ground. `crossfire` turns
    // every other lane around — the far mouth answers, and neither way is safe.
    const pitch = (geo.halfW * 2) / (lanes + 1);
    const rays: { a: Vec2; b: Vec2 }[] = [];
    for (let i = 0; i < lanes; i++) {
      const off = (i - (lanes - 1) / 2) * pitch;
      const back = cross && i % 2 === 1;
      const from = back ? s.b : s.a, to = back ? s.a : s.b;
      rays.push({
        a: { x: from.x + perpX * off, y: from.y + perpY * off },
        b: { x: to.x + perpX * off, y: to.y + perpY * off },
      });
    }
    (ctx.trapworks ??= []).push({
      id: `gen_wire${k}`,
      // w 14: the plate's own exposure (a press disc is r 16), so a wire is no
      // easier to blunder through between sweep beats than a flagstone — and
      // no harder. sparesAirborne stays default-true: LEAP the wire.
      trigger: { kind: 'tripline', a: wa, b: wb, w: 14 },
      ...(wd2.rearm && wd2.rearm > 0 ? { rearm: wd2.rearm } : {}),
      effects: [{ kind: 'volley', rays }],
      color: '#c8b06a',
    });
    // THE TELL (triplines plant none by default — the emitters are gen's job):
    // a bolted anchor at each wall whose chain run marches in along the wire's
    // own bearing. Two facing anchors and the hall reads STRUNG.
    const bear = Math.atan2(wb.y - wa.y, wb.x - wa.x);
    ctx.doodads.push({ pos: vec(wa.x, wa.y), radius: 13, kind: 'ruin_tripwire', rot: bear });
    ctx.doodads.push({ pos: vec(wb.x, wb.y), radius: 13, kind: 'ruin_tripwire', rot: bear + Math.PI });
  }

  // --- SAW HALLS: always-on shuttling blades, groove carved, learnable.
  for (let k = 0; k < (spec.sawHalls?.max ?? 1); k++) {
    const want = rng.chance(spec.sawHalls?.chance ?? 0);
    if (!want) continue;
    const s = takeStretch(140);
    if (!s) continue;
    const two = s.len >= 280;
    (ctx.tracks ??= []).push({
      path: [{ x: s.a.x, y: s.a.y }, { x: s.b.x, y: s.b.y }],
      mode: 'pingpong',
      speed: 140,
      riders: two
        ? [{ kind: 'ruin_sawblade', phase: 0 }, { kind: 'ruin_sawblade', phase: 0.5 }]
        : [{ kind: 'ruin_sawblade' }],
      groove: true,
    });
    layTraveledWay(ctx, [s.a, s.b], { kind: 'track_groove', band: [13, 16], step: 26, overgrowth: 0 });
  }

  // --- DART WARDS: a visible plate mid-hall; carved maws on one wall; a
  // volley rakes ACROSS the corridor when pressed (re-arms — a standing ward).
  for (let k = 0; k < (spec.dartWards?.max ?? 1); k++) {
    const want = rng.chance(spec.dartWards?.chance ?? 0);
    if (!want) continue;
    const s = takeStretch(130);
    if (!s) continue;
    const mid = lerpAt(s, 0.5);
    if (!clearOfDoors(mid)) continue;
    const alongX = s.horiz ? 1 : 0, alongY = s.horiz ? 0 : 1;
    const perpX = s.horiz ? 0 : 1, perpY = s.horiz ? 1 : 0;
    const reach = geo.halfW + CELL * 0.9;
    const rays: { a: Vec2; b: Vec2 }[] = [];
    const count = 4;
    for (let i = 0; i < count; i++) {
      const off = (i - (count - 1) / 2) * CELL * 0.9;
      const cx = mid.x + alongX * off, cy = mid.y + alongY * off;
      rays.push({
        a: { x: cx - perpX * reach, y: cy - perpY * reach },
        b: { x: cx + perpX * reach, y: cy + perpY * reach },
      });
      ctx.doodads.push({
        pos: vec(cx - perpX * (reach - 4), cy - perpY * (reach - 4)),
        radius: 12, kind: 'dart_maw',
      });
    }
    (ctx.trapworks ??= []).push({
      id: `gen_dartward${k}`,
      trigger: { kind: 'plate', at: mid, r: 16 },
      rearm: 7,
      effects: [{ kind: 'volley', rays }],
    });
  }

  // --- THE WHEEL COUNTRY: shared candidacy for the rotor archetypes — big
  // portal-clear unassigned chambers; each consumer marks the hall it took.
  const armReach = (id: string): number => {
    const s = trackRider(id)?.surface;
    return !s ? 62 : s.kind === 'rect' ? s.hw : s.r;
  };
  const usedRooms = new Set<number>();
  const bigRooms = geo.rooms
    .map((r, i) => ({ r, i }))
    .filter(({ r, i }) => !r.portal && !geo.assigned.has(i)
      && Math.min(r.w, r.h) >= CELL * 5.2 && clearOfPortals(vec(r.cx, r.cy), 150));

  // --- THE BLADE LATTICE (FIRST — the rarest, site-hungriest archetype gets
  // first pick of the grandest hall): one floor TILED with small async
  // wheels — every hub rolls its own speed, direction, blade count and seat,
  // so the room reads as a field of desynced machinery. The seams are
  // STRUCTURAL: pitch is clamped so two neighboring sweeps can never meet,
  // and fill misses leave whole lanes through. Grooved rings carve the tell.
  const ld = spec.bladeLattice;
  for (let k = 0; k < (ld?.max ?? 1); k++) {
    const want = rng.chance(ld?.chance ?? 0);
    if (!want) continue;
    // The GRANDEST hall — a lattice earns the biggest floor there is
    // (candidacy order is authoring order, not size).
    const cand = bigRooms.filter(c => !usedRooms.has(c.i))
      .sort((a, b) => Math.min(b.r.w, b.r.h) - Math.min(a.r.w, a.r.h))[0];
    if (!cand) continue;
    const rider = ld?.rider ?? 'ruin_scythe';
    const reach = armReach(rider);
    const hubBand = ld?.hubR ?? [30, 46];
    const seam = 34; // the walkable promise between adjacent sweeps
    const rm = cand.r;
    // ADAPTIVE FIT: the hall it got decides the wheel size — hubs clamp so a
    // 2×2 grid ALWAYS fits what we accept (pitch spaces worst-case sweeps;
    // a node rolling small only widens its seams). Tips clear walls by 8px,
    // the mincer's own convention. Halls too mean for any wheel skip.
    const avail = Math.min(rm.w, rm.h) - 16;
    const hubMax = (avail - seam) / 4 - reach;
    if (hubMax < 16) continue; // no honest wheel fits — the dial stays quiet
    const effLo = Math.min(hubBand[0], hubMax);
    const effHi = Math.min(hubBand[1], hubMax);
    const pitch = Math.max(ld?.pitch ?? 0, (effHi + reach) * 2 + seam);
    const cols = Math.floor((rm.w - 16 - 2 * (effHi + reach)) / pitch) + 1;
    const rows = Math.floor((rm.h - 16 - 2 * (effHi + reach)) / pitch) + 1;
    if (cols < 2 || rows < 2) continue; // a lattice needs a FIELD, not a line
    usedRooms.add(cand.i);
    const x0 = rm.cx - ((cols - 1) * pitch) / 2;
    const y0 = rm.cy - ((rows - 1) * pitch) / 2;
    let hubs = 0;
    const maxHubs = ld?.maxHubs ?? 8;
    for (let j = 0; j < rows && hubs < maxHubs; j++) {
      for (let i = 0; i < cols && hubs < maxHubs; i++) {
        if (!rng.chance(ld?.fill ?? 0.75)) continue; // the gap IS the lane
        hubs++;
        const hubR = rng.range(effLo, effHi);
        const speedBand = ld?.speed ?? [70, 150];
        const speed = rng.range(speedBand[0], speedBand[1]);
        const reversed = rng.chance(ld?.reverse ?? 0.5);
        const bladeBand = ld?.blades ?? [1, 2];
        const blades = rng.int(bladeBand[0], bladeBand[1]);
        const riders: { kind: string; phase: number }[] = [];
        for (let b = 0; b < blades; b++) riders.push({ kind: rider, phase: rng.range(0, 1) });
        const path = ringPath(x0 + i * pitch, y0 + j * pitch, hubR, 12, rng.range(0, Math.PI * 2));
        if (reversed) path.reverse();
        (ctx.tracks ??= []).push({
          path, closed: true, mode: 'loop', speed, riders, groove: true,
        });
      }
    }
  }

  // --- MINCER ROOMS: rotor arms wheeling the chamber — the room IS the
  // hazard, and anything that walks it (either side) feeds the blades. Each
  // wheel rolls its own CHARACTER off the dials (count, rim speed, seating,
  // direction, the rare ONE GREAT BLADE); the per-laid draw shape is fixed —
  // roll everything, use what applies — so a future dial addition never
  // reshuffles a seed.
  let mincerCursor = 0;
  const md = spec.mincerRooms;
  for (let k = 0; k < (md?.max ?? 1); k++) {
    const want = rng.chance(md?.chance ?? 0);
    if (!want) continue;
    const bladeBand = md?.blades ?? [2, 2];
    let blades = rng.int(bladeBand[0], bladeBand[1]);
    const speedBand = md?.speed ?? [105, 105];
    const speed = rng.range(speedBand[0], speedBand[1]);
    const reversed = rng.chance(md?.reverse ?? 0);
    const great = rng.chance(md?.greatBlade ?? 0);
    const sweep = rng.chance(md?.sweepArm ?? 0); // always rolls (fixed shape)
    // The hall: cursor order normally; a GREAT roll claims the grandest
    // unclaimed floor instead — the enormous arm needs the room, and the
    // one-blade wheel is the archetype's marquee (selection draws nothing).
    let cand: { r: IntRoom; i: number } | undefined;
    if (great) {
      cand = bigRooms.filter(c => !usedRooms.has(c.i))
        .sort((a, b) => Math.min(b.r.w, b.r.h) - Math.min(a.r.w, a.r.h))[0];
    } else {
      while (bigRooms[mincerCursor] && usedRooms.has(bigRooms[mincerCursor].i)) mincerCursor++;
      cand = bigRooms[mincerCursor];
      if (cand) mincerCursor++;
    }
    if (!cand) continue;
    usedRooms.add(cand.i);
    const rm = cand.r;
    let rider = great ? 'ruin_greatblade'
      : sweep ? 'ruin_sweeparm'
        : md?.rider ?? 'ruin_fanblade';
    // Hub sized so the arm's TIP clears the walls by ≥ 6px — a small room
    // gets a center-pivot ceiling fan, a great hall a wide wheel. The great
    // arm needs a great hall: fall back to the fan where its tip can't fit.
    let hubR = Math.min(rm.w, rm.h) * 0.5 - (armReach(rider) + 6);
    if (great && hubR < 8) {
      rider = sweep ? 'ruin_sweeparm' : md?.rider ?? 'ruin_fanblade';
      hubR = Math.min(rm.w, rm.h) * 0.5 - (armReach(rider) + 6);
    } else if (great) {
      blades = 1; // the ONE blade — that is the whole identity
    }
    hubR = Math.max(8, hubR);
    const riders: { kind: string; phase: number }[] = [];
    for (let b = 0; b < blades; b++) {
      // 'even' fans the arms uniformly; 'random' seats them free — clusters
      // happen by design. The seat roll always burns (fixed draw shape).
      const seat = rng.range(0, 1);
      riders.push({ kind: rider, phase: (md?.seating ?? 'even') === 'random' ? seat : b / blades });
    }
    const path = ringPath(rm.cx, rm.cy, hubR, 16, rng.range(0, Math.PI * 2));
    if (reversed) path.reverse(); // widdershins — same ring, opposite grain
    (ctx.tracks ??= []).push({
      path, closed: true, mode: 'loop', speed, riders, groove: false,
    });
  }

  // --- FALSE FLOORS: dead-end chambers where the wrong flagstone is a door
  // to the stratum below (hidden plates; the pitfall fabric owns the drop —
  // in a cave-rung interior the descend default already mints the hollow).
  const deadEnds = geo.rooms
    .map((r, i) => ({ r, i }))
    .filter(({ r, i }) => !r.portal && geo.adj[i].length === 1
      && Math.min(r.w, r.h) >= CELL * 4.6 && clearOfPortals(vec(r.cx, r.cy), 170));
  let floorsLaid = 0;
  for (let k = 0; k < (spec.falseFloors?.max ?? 1); k++) {
    const want = rng.chance(spec.falseFloors?.chance ?? 0);
    if (!want) continue;
    const cand = deadEnds[floorsLaid];
    if (!cand) continue;
    floorsLaid++;
    const rm = cand.r;
    const inX = rm.x + CELL * 1.2, inW = rm.w - CELL * 2.4;
    const inY = rm.y + CELL * 1.2, inH = rm.h - CELL * 2.4;
    for (let p = 0; p < 2; p++) {
      const at = vec(inX + rng.range(0.15, 0.85) * inW, inY + rng.range(0.15, 0.85) * inH);
      if (!clearOfDoors(at)) continue;
      const a2 = rng.range(0, Math.PI * 2);
      (ctx.trapworks ??= []).push({
        id: `gen_floor${k}_${p}`,
        trigger: { kind: 'plate', at, r: 14 },
        hidden: true,
        effects: [{
          kind: 'collapse',
          cells: [
            { x: at.x, y: at.y, r: 26 },
            { x: at.x + Math.cos(a2) * 30, y: at.y + Math.sin(a2) * 30, r: 24 },
            { x: at.x - Math.cos(a2 + 0.9) * 26, y: at.y - Math.sin(a2 + 0.9) * 26, r: 22 },
          ],
        }],
      });
    }
    // The honest whisper: a little rubble where the masons cut corners.
    ctx.doodads.push({ pos: vec(rm.cx + rng.range(-14, 14), rm.cy + rng.range(-14, 14)), radius: 12, kind: 'rubble' });
  }

  // --- LEVER DOORS: the switch lane's debut — a dead-end chamber barred
  // behind the VISIBLE mechanism tier. The leaf's mouth door is re-hung
  // 'switched' (the push refuses readably) and a ruin lever stands a stride
  // outside it against the corridor wall, its own 'pull' record wired
  // {door} back to the barred mouth. Takes NO corridor stretch (zero site
  // hunger) and sits last on purpose; like the gallery and the wire the
  // whole block is GATED ON THE DIAL — an absent or chance-0 face burns no
  // draws, so no standing seed moves (probe §14 pins the byte-parity).
  // Only plain 'dwell' mouths qualify (a 'both' door keeps its breakable
  // half; flipped rooms self-exclude on the mode), never a false-floored
  // chamber (the vault should ask a pull, not a plunge), never a wheel hall.
  const lvd = spec.leverDoors;
  if (lvd && lvd.chance > 0) {
    // MY OWN pool, MY OWN ask (the hunger doctrine — measured: borrowing the
    // false floors' big-chamber pool starved 3 of 4 probe ruins): ANY doored
    // leaf is a vault — the room needs no interior clearance (nothing hides
    // inside it) and no minimum floor; the SEAT's own portal/door clearances
    // below are the real constraint. False-floored chambers stay excluded.
    const falseFloored = new Set(deadEnds.slice(0, floorsLaid).map(c => c.i));
    const leafRooms = geo.rooms
      .map((r, i) => ({ r, i }))
      .filter(({ r, i }) => !r.portal && geo.adj[i].length === 1
        && !usedRooms.has(i) && !falseFloored.has(i));
    for (let k = 0; k < (lvd.max ?? 1); k++) {
      const want = rng.chance(lvd.chance);
      if (!want) continue;
      // Fixed draw shape (the wheel discipline): the seat draw always burns.
      const pickF = rng.range(0, 1);
      const cands = leafRooms
        .filter(({ r, i }) => !usedRooms.has(i)
          && geo.doors.some(pd => pd.door.mode === 'dwell'
            && pd.pos.x > r.x - CELL * 1.5 && pd.pos.x < r.x + r.w + CELL * 1.5
            && pd.pos.y > r.y - CELL * 1.5 && pd.pos.y < r.y + r.h + CELL * 1.5));
      if (!cands.length) continue;
      // The pick seeds a DRAW-FREE scan (the takeStretch shape): starting at
      // the rolled leaf, walk the pool until a seat legalizes — a cramped
      // mouth burns no slot when a sane one stands two rooms over. Measured:
      // dungeon corridors are SHORT, so most mouths keep another door inside
      // any generous clearance — the foreign-door floor is 48px, just past
      // the pull's own reach (11 + hero + DOOR_REACH), which is the honest
      // ask: a lever may stand NEAR a foreign door, it just must not be
      // pullable from that door's own push seat.
      const pickIdx = Math.min(cands.length - 1, Math.floor(pickF * cands.length));
      let seated = false;
      for (let ci = 0; ci < cands.length && !seated; ci++) {
        const cand = cands[(pickIdx + ci) % cands.length];
        const rm = cand.r;
        const pd = geo.doors.find(x => x.door.mode === 'dwell'
          && x.pos.x > rm.x - CELL * 1.5 && x.pos.x < rm.x + rm.w + CELL * 1.5
          && x.pos.y > rm.y - CELL * 1.5 && x.pos.y < rm.y + rm.h + CELL * 1.5);
        if (!pd) continue;
        // The lever seat: a stride OUT from the mouth along the corridor (the
        // door's normal, signed away from the chamber), hugged toward the
        // corridor wall. Deterministic fallback ladder — no draws.
        const away = ((pd.pos.x - rm.cx) * pd.normal.x + (pd.pos.y - rm.cy) * pd.normal.y) >= 0
          ? vec(pd.normal.x, pd.normal.y) : vec(-pd.normal.x, -pd.normal.y);
        const side = k % 2 === 0 ? 1 : -1;
        const hug = Math.max(0, geo.halfW - 12);
        let seat: Vec2 | null = null;
        // Two distance rings (a stride, then a long stride — both inside the
        // stride law's window) × the wall-hug ladder. A junction-adjacent
        // foreign door defeats the near ring whole; the far ring clears it.
        // A mouth-to-mouth vestibule shorter than the floor defeats BOTH —
        // the honest refusal (a lever there WOULD be pullable from the
        // foreign door's own push seat).
        for (const strideCells of [2.2, 3.2]) {
          const out = vec(pd.pos.x + away.x * CELL * strideCells, pd.pos.y + away.y * CELL * strideCells);
          for (const off of [hug * side, hug * -side, hug * 0.5 * side, 0]) {
            const p = vec(out.x - away.y * off, out.y + away.x * off);
            if (!geo.grid.isWalkable(p.x, p.y)) continue;
            if (!clearOfPortals(p, 150)) continue;
            if (!geo.doors.every(x => x === pd || Math.hypot(p.x - x.pos.x, p.y - x.pos.y) >= 48)) continue;
            seat = p;
            break;
          }
          if (seat) break;
        }
        if (!seat) continue;
        // The re-hang + the mechanism. The mouth keeps its own id (memory and
        // the co-op doors channel key on it); the lever record is the trap's.
        pd.door.mode = 'switched';
        usedRooms.add(cand.i);
        const lvId = `gen_leverdoor${k}_lv`;
        ctx.doodads.push({
          pos: vec(seat.x, seat.y), radius: 11, kind: 'ruin_lever',
          door: { id: lvId, mode: 'pull', dwell: TRAPWORK_CFG.leverPullSec },
        });
        (ctx.trapworks ??= []).push({
          id: `gen_leverdoor${k}`,
          trigger: { kind: 'lever', door: lvId, at: { x: seat.x, y: seat.y } },
          effects: [{ kind: 'door', ids: [pd.door.id] }],
        });
        seated = true;
      }
    }
  }

}

registerLayout('dungeon', (ctx, def) => interiorLayout(ctx, def));

/** The EDIFICE — a building's floor plan filling the zone: the dungeon engine
 *  under architected data (BSP suites, doors on nearly every mouth, styled
 *  floors). A tileset/biome overrides any of it via layoutParams. */
const EDIFICE_PRESET: Record<string, unknown> = {
  arrangement: 'bsp',
  doorChance: 0.85,
  doorBreakChance: 0.2,
  corridorCells: 1.6,
  loopiness: 0.3,
  floorStyle: 'flagstone',
};
registerLayout('edifice', (ctx, def) => interiorLayout(ctx, def, EDIFICE_PRESET));

// --- THE LABYRINTH ---------------------------------------------------------------

/** A whole-zone MAZE: recursive-backtracker passages over a node lattice,
 *  braided (a fraction of dead ends knocked through — loops, not frustration),
 *  with rolled CHAMBERS swelling random junctions and a POI at the deepest
 *  node (the maze pays out at its heart). layoutParams: corridorCells (passage
 *  width, default 2), braid (0..1 dead-end knock-through, default 0.22),
 *  chambers ([lo,hi] count, default [2,4]), chamberR ([lo,hi] px), interiorWall/
 *  interiorFloor region kinds. */
function labyrinthLayout(ctx: GenCtx, def: ZoneDef): void {
  const { rng, arena } = ctx;
  const grid = new GridWalkField(arena.w, arena.h, CELL);
  const wallKind = layoutParam(def, 'interiorWall', 'wall');
  const floorKind = layoutParam(def, 'interiorFloor', 'ground');
  if (wallKind !== 'wall') grid.fillRegion(0, 0, arena.w - 0.01, arena.h - 0.01, wallKind);
  const cc = Math.max(1, layoutParam(def, 'corridorCells', 2));
  const pitch = (cc + 1) * CELL;
  const m = EDGE_CELLS * CELL + (cc * CELL) / 2;
  const nx = Math.max(2, Math.floor((arena.w - m * 2) / pitch) + 1);
  const ny = Math.max(2, Math.floor((arena.h - m * 2) / pitch) + 1);
  const nodeX = (i: number): number => m + i * pitch;
  const nodeY = (j: number): number => m + j * pitch;
  const idx = (i: number, j: number): number => j * nx + i;
  const halfW = (cc * CELL) / 2 - 0.1;
  const links = new Set<string>();
  const linkKey = (a: number, b: number): string => `${Math.min(a, b)}:${Math.max(a, b)}`;
  const carveLink = (i0: number, j0: number, i1: number, j1: number): void => {
    grid.carveCorridor(nodeX(i0), nodeY(j0), nodeX(i1), nodeY(j1), halfW);
    links.add(linkKey(idx(i0, j0), idx(i1, j1)));
  };

  // Recursive backtracker over the lattice — the classic perfect maze.
  const visited = new Array<boolean>(nx * ny).fill(false);
  const stack: [number, number][] = [[0, 0]];
  visited[idx(0, 0)] = true;
  const DIRS: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (stack.length) {
    const [ci, cj] = stack[stack.length - 1];
    const open = DIRS
      .map(([di, dj]) => [ci + di, cj + dj] as [number, number])
      .filter(([i, j]) => i >= 0 && j >= 0 && i < nx && j < ny && !visited[idx(i, j)]);
    if (!open.length) { stack.pop(); continue; }
    const [tI, tJ] = open[rng.int(0, open.length - 1)];
    visited[idx(tI, tJ)] = true;
    carveLink(ci, cj, tI, tJ);
    stack.push([tI, tJ]);
  }

  // BRAID: knock a fraction of dead ends through a still-closed wall — loops
  // relieve the backtrack slog without dissolving the maze.
  const braid = layoutParam(def, 'braid', 0.22);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const linked = DIRS.filter(([di, dj]) => {
        const ti = i + di, tj = j + dj;
        return ti >= 0 && tj >= 0 && ti < nx && tj < ny && links.has(linkKey(idx(i, j), idx(ti, tj)));
      });
      if (linked.length !== 1) continue;
      const knock = rng.chance(braid); // roll before the closed-wall filter
      if (!knock) continue;
      const closed = DIRS
        .map(([di, dj]) => [i + di, j + dj] as [number, number])
        .filter(([ti, tj]) => ti >= 0 && tj >= 0 && ti < nx && tj < ny && !links.has(linkKey(idx(i, j), idx(ti, tj))));
      if (!closed.length) continue;
      const [tI, tJ] = closed[rng.int(0, closed.length - 1)];
      carveLink(i, j, tI, tJ);
    }
  }

  // The wall RIND: no carve may open the maze flush onto the raw arena
  // border (rolled radii clamp to the disc center's distance from it —
  // clamped AFTER the roll, so the draw sequence never depends on geometry).
  const rind = EDGE_CELLS * CELL;
  const clampR = (x: number, y: number, r: number): number =>
    Math.max(CELL, Math.min(r, x - rind, arena.w - rind - x, y - rind, arena.h - rind - y));

  // CHAMBERS: swell a few junctions into fight-sized rounds (captured — the
  // trap pass below reads them as its mincer candidates).
  const chamberBand = layoutParam(def, 'chambers', [2, 4] as [number, number]);
  const chamberR = layoutParam(def, 'chamberR', [80, 140] as [number, number]);
  const chambers = rng.int(chamberBand[0], chamberBand[1]);
  const placedChambers: { x: number; y: number; r: number }[] = [];
  for (let k = 0; k < chambers; k++) {
    const i = rng.int(0, nx - 1), j = rng.int(0, ny - 1);
    const r = clampR(nodeX(i), nodeY(j), rng.range(chamberR[0], chamberR[1]));
    grid.fillDisc(nodeX(i), nodeY(j), r, floorKind);
    placedChambers.push({ x: nodeX(i), y: nodeY(j), r });
  }

  // PORTALS: every entry/exit carves a mouth to its nearest lattice node.
  const nearestNode = (p: Vec2): [number, number] => [
    Math.max(0, Math.min(nx - 1, Math.round((p.x - m) / pitch))),
    Math.max(0, Math.min(ny - 1, Math.round((p.y - m) / pitch))),
  ];
  for (const pt of [ctx.entry, ...ctx.exits]) {
    const [i, j] = nearestNode(pt);
    grid.fillDisc(pt.x, pt.y, clampR(pt.x, pt.y, cc * CELL), floorKind);
    grid.carveCorridor(pt.x, pt.y, nodeX(i), nodeY(j), Math.max(halfW, 20));
  }

  // THE HEART: BFS over the carved links from the entry's node — the farthest
  // node gets the POI (gem caches and spawner objectives nest at POIs).
  const [ei, ej] = nearestNode(ctx.entry);
  const dist = new Array<number>(nx * ny).fill(-1);
  dist[idx(ei, ej)] = 0;
  const queue = [[ei, ej] as [number, number]];
  let far: [number, number] = [ei, ej];
  while (queue.length) {
    const [ci, cj] = queue.shift()!;
    if (dist[idx(ci, cj)] > dist[idx(far[0], far[1])]) far = [ci, cj];
    for (const [di, dj] of DIRS) {
      const ti = ci + di, tj = cj + dj;
      if (ti < 0 || tj < 0 || ti >= nx || tj >= ny) continue;
      if (dist[idx(ti, tj)] >= 0 || !links.has(linkKey(idx(ci, cj), idx(ti, tj)))) continue;
      dist[idx(ti, tj)] = dist[idx(ci, cj)] + 1;
      queue.push([ti, tj]);
    }
  }
  ctx.pois.push(vec(nodeX(far[0]), nodeY(far[1])));

  // THE TRAP PASS (trapworks fabric) — the maze is trap country: its lattice
  // chains ARE ready-made lanes (collinear links fused into straight runs —
  // ≥2 links = a run; every run still grid-validated + trimmed through the
  // one corridorStretch validator), its chambers ready-made mincer rounds
  // (inscribed-square rects). Room-graph-only archetypes (false floors want
  // dead-end ROOMS) find no candidates here by construction and skip; their
  // chance draws still burn, so the stream stays seed-stable per layout.
  const runs: { a: Vec2; b: Vec2 }[] = [];
  for (let j = 0; j < ny; j++) {
    let i0 = -1;
    for (let i = 0; i < nx; i++) {
      const linked = i + 1 < nx && links.has(linkKey(idx(i, j), idx(i + 1, j)));
      if (linked && i0 < 0) i0 = i;
      if (!linked && i0 >= 0) {
        if (i - i0 >= 2) runs.push({ a: vec(nodeX(i0), nodeY(j)), b: vec(nodeX(i), nodeY(j)) });
        i0 = -1;
      }
    }
  }
  for (let i = 0; i < nx; i++) {
    let j0 = -1;
    for (let j = 0; j < ny; j++) {
      const linked = j + 1 < ny && links.has(linkKey(idx(i, j), idx(i, j + 1)));
      if (linked && j0 < 0) j0 = j;
      if (!linked && j0 >= 0) {
        if (j - j0 >= 2) runs.push({ a: vec(nodeX(i), nodeY(j0)), b: vec(nodeX(i), nodeY(j)) });
        j0 = -1;
      }
    }
  }
  const chamberRooms: IntRoom[] = placedChambers.map(c => {
    const s = c.r * 1.41;   // the inscribed square — mincer sizing reads w/h
    return { x: c.x - s / 2, y: c.y - s / 2, w: s, h: s, cx: c.x, cy: c.y };
  });
  layInteriorTrapworks(ctx,
    layoutParam(def, 'trapworks', undefined) as TrapGenSpec | undefined, {
      rooms: chamberRooms,
      adj: chamberRooms.map(() => []),
      assigned: new Set(),
      grid, halfW, doors: [], runs,
    });

  ctx.walk = grid;
  scatterDecoration(ctx, def);
}

registerLayout('labyrinth', labyrinthLayout);

// THE TRAP-PASS SEAM: hand the one pass to levelgen so SURFACE recipes that
// record their geometry (ctx.trapGeo — roomsLayout) meet layoutParams.trapworks
// at the finished-grid tail. A registration, not an import: levelgen cannot
// runtime-import this module (we call its registerLayout at module eval — a
// cycle would hit levelgen's registries before they exist; the types flow back
// `import type`, erased).
registerTrapPass(layInteriorTrapworks);
