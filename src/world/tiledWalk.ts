// ---------------------------------------------------------------------------
// TILED WALK FIELD — continuous 30px-cell walkability, occlusion, and region
// ownership across an unbounded surface plane.
//
// Each generated ZoneDef still builds its own local GridWalkField(w, h, 30) via
// main's unchanged generateLayout pipeline. When mounted onto the seamless
// surface at a 30px-snapped origin (ox, oy), its cells copy 1:1 into 64×64-cell
// spatial chunks (1920×1920 world px) alongside a per-cell region owner index.
//
// Consumers (World.clampPos, castGridRay in engine/los.ts, SightVeil,
// GroundRenderer, Renderer animated regions, and AI steering) read one unified
// surface with zero coordinate rebasing and zero away-zone special cases.
// ---------------------------------------------------------------------------

import { vec, type Vec2 } from '../core/math';
import { DEFAULT_CELL, GridWalkField, PATH_SCALE, WALK_CFG } from './gridWalk';
import { PATH_CFG, regionKind, type RegionKind } from './regions';
import type { PathProfile, WalkField } from './walk';
import { clampToBounds, type Bounds } from './shape';
import { tierElevOf, tierFloorAt } from '../engine/tiers';

/** Narrow structural contract shared by finite GridWalkField and unbounded
 *  TiledWalkField for cell-accurate raycasts, wall-edge shadows, ground bakes,
 *  and runtime door/breakable carves. */
export interface CellWalkField extends WalkField {
  readonly cellOcclusion: true;
  readonly cell: number;
  readonly cellSize: number;
  readonly cols?: number;
  readonly rows?: number;
  version: number;
  readonly dirty: { x0: number; y0: number; x1: number; y1: number; v: number }[];
  dirtyFloodV: number;
  regionAt(x: number, y: number): string;
  kindAt(x: number, y: number): string | undefined;
  cellKindIdAt?(gx: number, gy: number): string;
  cellKindDefAt?(gx: number, gy: number): RegionKind | undefined;
  fillRegion(x0: number, y0: number, x1: number, y1: number, id: string, quiet?: boolean): void;
  fillRect(x0: number, y0: number, x1: number, y1: number, walkable?: boolean): void;
  fillDisc(cx: number, cy: number, r: number, id: string): void;
  carveCorridor(ax: number, ay: number, bx: number, by: number, halfW: number): void;
}

export function isCellWalkField(w: unknown): w is CellWalkField {
  return !!(w && typeof w === 'object' && (w as { cellOcclusion?: boolean }).cellOcclusion === true);
}

/** True if any cell edit since `sinceVer` intersected `[x0, y0, x1, y1]` (padded
 *  by 1 cell so wall-rim / corner / sight consumers catch adjacent cell changes). */
export function cellWalkRectDirtySince(
  wf: Pick<CellWalkField, 'version' | 'dirty' | 'dirtyFloodV' | 'cellSize'>,
  sinceVer: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): boolean {
  if (sinceVer === wf.version) return false;
  if (sinceVer <= wf.dirtyFloodV) return true;
  const pad = wf.cellSize;
  const dirty = wf.dirty;
  for (let i = 0; i < dirty.length; i++) {
    const r = dirty[i];
    if (r.v <= sinceVer) continue;
    if (r.x1 < x0 - pad || r.x0 > x1 + pad || r.y1 < y0 - pad || r.y0 > y1 + pad) continue;
    return true;
  }
  return false;
}

const CHUNK_SHIFT = 6; // 2^6 = 64 cells per chunk axis (1920px @ 30px/cell)
const CHUNK_SIZE = 1 << CHUNK_SHIFT;
const CHUNK_MASK = CHUNK_SIZE - 1;
function chunkKey(cx: number, cy: number): number {
  return (((cx + 16384) & 0x7fff) << 15) | ((cy + 16384) & 0x7fff);
}

const DIRECT_CHUNK_MASK = 7;
const DIRECT_CHUNK_SLOTS = 64;

interface TileChunk {
  cx: number;
  cy: number;
  /** 1 = walkable, 0 = blocked ('wall' default). */
  mask: Uint8Array;
  /** Uint16 index into TiledWalkField.kindList (0 = 'wall'). */
  kind: Uint16Array;
  /** Interned region owner index (0 = unclaimed / corridor / outer apron). */
  owner: Uint16Array;
  /** Per-tier advisory AI pathing block bitmask (`1 << tier` = unbridged chasm / solid doodad on `tier`; never affects collision/render). */
  navBlocked: Uint8Array;
  /** Advisory AI pathing terrain kind override (0 = use `kind`; >0 = ground doodad kind index like bog/deep_water). */
  navKind: Uint16Array;
  /** Lazy version-cached 4-connected walkable component label (>0 = component id, 0 = blocked). */
  comp: Int32Array;
}

/** Sliding-window half-span in cells for Dial/BFS flow fields:
 *  radius 68 => 137×137 cells = 4110×4110 world px around the target (3× larger
 *  than liveAiRadiusPx, 2.33× faster per rebuild than 209×209). */
const NAV_HALF_CELLS = 68;
const NAV_SIDE = NAV_HALF_CELLS * 2 + 1;
const NAV_AREA = NAV_SIDE * NAV_SIDE;
/** Multi-region LRU slot count so 4–5 mounted regions' ambient wanderers +
 *  chasers never thrash cached distance fields. */
const SEAMLESS_DIST_CACHE_MAX = 160;
const DIRS_4 = [1, 0, -1, 0, 0, 1, 0, -1] as const;

interface WindowDistEntry {
  /** Origin global cell (top-left of the NAV_SIDE×NAV_SIDE window). */
  ox: number;
  oy: number;
  d: Int32Array;
  wv: number;
  nv: number;
  t: number;
  p: PathProfile | null;
  tier: number;
}

export interface PackedTiledWalkChunk {
  cx: number;
  cy: number;
  /** Base64 Uint16LE kind indices (`64*64 = 4096` cells -> `8192` bytes). */
  kbits: string;
  /** Base64 Uint16LE owner indices (`4096` cells -> `8192` bytes). */
  obits: string;
}

export interface PackedTiledWalkField {
  cell: number;
  defaultKind: string;
  kinds: string[];
  regions: string[];
  chunks: PackedTiledWalkChunk[];
}

function encodeU16Base64(arr: Uint16Array): string {
  let s = '';
  for (let i = 0; i < arr.length; i++) {
    const v = arr[i];
    s += String.fromCharCode(v & 0xff, (v >>> 8) & 0xff);
  }
  return btoa(s);
}

function decodeU16Base64(b64: string, out: Uint16Array): void {
  const s = atob(b64);
  const n = Math.min(out.length, s.length >> 1);
  for (let i = 0; i < n; i++) {
    out[i] = s.charCodeAt(i * 2) | (s.charCodeAt(i * 2 + 1) << 8);
  }
}

export class TiledWalkField implements CellWalkField {
  readonly cellOcclusion = true as const;
  readonly cell: number;
  readonly cols: number | undefined;
  readonly rows: number | undefined;

  version = 0;
  readonly dirty: { x0: number; y0: number; x1: number; y1: number; v: number }[] = [];
  dirtyFloodV = 0;
  private dirtyBatchDepth = 0;
  private dirtyBatchBins = new Map<number, { x0: number; y0: number; x1: number; y1: number }>();

  private navVersion = 0;
  private navSyncedVer = -1;
  private navSyncedRev = -1;
  private navSyncedGrounds = -1;
  private readonly navDirty: { x0: number; y0: number; x1: number; y1: number; nv: number }[] = [];
  private navFloodV = 0;

  private chunks = new Map<number, TileChunk>();
  private readonly chunkDirect: (TileChunk | undefined)[] = new Array(DIRECT_CHUNK_SLOTS).fill(undefined);
  private lastCk = -1;
  private lastCh: TileChunk | undefined = undefined;
  readonly defaultKind: string;
  private kindList: string[];
  private kindDefs: (RegionKind | undefined)[];
  private kindIdx: Map<string, number>;
  private kindWalkable: Uint8Array;
  private kindSupport: Uint8Array;
  occFlags: Uint8Array;
  occHanging: Float64Array;
  occTierElev: Float64Array;
  private kindTierTables = new Map<number, { tab: Uint8Array; n: number }>();
  private compBuiltVer = -1;
  private compQueueX: number[] = [];
  private compQueueY: number[] = [];
  private localBfsSeen = new Uint32Array(0);
  private localBfsStamp = 0;
  private tierFieldViews = new Map<number, WalkField>();
  private tierCompBuiltVer = new Map<number, number>();
  private tierCompChunks = new Map<number, Map<number, Int32Array>>();

  /** 0 = unclaimed; >=1 = mounted regionId. */
  private regionList: string[] = [''];
  private regionIdx = new Map<string, number>([['', 0]]);
  private ownerChunks = new Map<number, Set<number>>();
  private dirtyBatchTouched = false;

  private profTables = new Map<string, { t: Uint8Array; n: number; uniform: boolean }>();
  private profIdx = new Map<string, number>();
  private distCache = new Map<number, WindowDistEntry>();
  private spareDistPool: Int32Array[] = [];
  private dialRing: number[][] = [];
  private scratchQ: number[] = [];
  private scratchChunks: (TileChunk | undefined)[] = [];
  private tick = 0;
  private refreshesLeft = Infinity;
  private newBakesLeft = Infinity;

  constructor(cellOrWidth = DEFAULT_CELL, defaultKindOrHeight: string | number = 'wall', legacyCell?: number) {
    if (typeof defaultKindOrHeight === 'number') {
      const resolvedCell = legacyCell ?? DEFAULT_CELL;
      this.cell = resolvedCell;
      this.cols = Math.max(1, Math.ceil(cellOrWidth / resolvedCell));
      this.rows = Math.max(1, Math.ceil(defaultKindOrHeight / resolvedCell));
      this.defaultKind = 'ground';
    } else {
      this.cell = cellOrWidth;
      this.cols = undefined;
      this.rows = undefined;
      this.defaultKind = defaultKindOrHeight;
    }
    const defRk = regionKind(this.defaultKind);
    this.kindList = [this.defaultKind];
    this.kindDefs = [defRk];
    this.kindIdx = new Map([[this.defaultKind, 0]]);
    this.kindWalkable = new Uint8Array([defRk?.walkable ? 1 : 0]);
    this.kindSupport = new Uint8Array(8);
    this.occFlags = new Uint8Array(8);
    this.occHanging = new Float64Array(8);
    this.occTierElev = new Float64Array(8);
    this.writeOccTables(0, this.defaultKind);
  }

  private writeOccTables(b: number, id: string): void {
    if (b >= this.occFlags.length) {
      let cap = Math.max(8, this.occFlags.length);
      while (cap <= b) cap *= 2;
      const nf = new Uint8Array(cap);
      nf.set(this.occFlags);
      this.occFlags = nf;
      const ns = new Uint8Array(cap);
      ns.set(this.kindSupport);
      this.kindSupport = ns;
      const nh = new Float64Array(cap);
      nh.set(this.occHanging);
      this.occHanging = nh;
      const nt = new Float64Array(cap);
      nt.set(this.occTierElev);
      this.occTierElev = nt;
    }
    const rk = regionKind(id);
    this.kindDefs[b] = rk;
    this.kindSupport[b] = !rk || rk.walkable || rk.blocks ? 1 : 0;
    const deck = tierElevOf(id);
    let flags = 0;
    if (rk?.blocksShot) flags |= 1;
    if (rk?.blocksSight) flags |= 2;
    if (rk?.hangingFrom !== undefined) flags |= 4;
    if (deck !== null) flags |= 8;
    this.occFlags[b] = flags;
    this.occHanging[b] = rk?.hangingFrom ?? 0;
    this.occTierElev[b] = deck ?? 0;
  }

  get cellSize(): number { return this.cell; }
  get chunkCount(): number { return this.chunks.size; }

  beginFrame(): void {
    this.tick++;
    this.refreshesLeft = WALK_CFG.distRefreshPerTick;
    this.newBakesLeft = 2;
  }

  clear(): void {
    this.chunks.clear();
    this.chunkDirect.fill(undefined);
    this.ownerChunks.clear();
    this.lastCk = -1;
    this.lastCh = undefined;
    for (const e of this.distCache.values()) {
      if (this.spareDistPool.length < SEAMLESS_DIST_CACHE_MAX) this.spareDistPool.push(e.d);
    }
    this.distCache.clear();
    this.dirty.length = 0;
    this.dirtyBatchDepth = 0;
    this.dirtyBatchTouched = false;
    this.dirtyBatchBins.clear();
    this.regionList = [''];
    this.regionIdx = new Map<string, number>([['', 0]]);
    this.version++;
    this.dirtyFloodV = this.version;
    this.navDirty.length = 0;
    this.navVersion++;
    this.navFloodV = this.navVersion;
    this.compBuiltVer = -1;
    this.tierCompBuiltVer.clear();
    this.tierCompChunks.clear();
    this.navSyncedVer = -1;
    this.navSyncedRev = -1;
    this.navSyncedGrounds = -1;
  }

  /** Coalesce bulk mount/unmount/border-stitch repaints into 512px spatial
   *  buckets so background region streaming never overflows `WALK_CFG.dirtyMax`
   *  and flood-invalidates visible ground chunks. */
  beginDirtyBatch(): void {
    this.dirtyBatchDepth++;
  }

  endDirtyBatch(): void {
    if (this.dirtyBatchDepth <= 0) return;
    this.dirtyBatchDepth--;
    if (this.dirtyBatchDepth > 0 || (this.dirtyBatchBins.size === 0 && !this.dirtyBatchTouched)) return;
    this.dirtyBatchTouched = false;
    this.version++;
    const v = this.version;
    for (const r of this.dirtyBatchBins.values()) {
      this.dirty.push({ x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, v });
      if (this.dirty.length > WALK_CFG.dirtyMax) {
        const dropped = this.dirty.shift()!;
        this.dirtyFloodV = Math.max(this.dirtyFloodV, dropped.v);
      }
    }
    this.dirtyBatchBins.clear();
  }

  markDirtyRect(x0: number, y0: number, x1: number, y1: number): void {
    this.pushDirty(x0, y0, x1, y1);
  }

  private pushDirty(x0: number, y0: number, x1: number, y1: number): void {
    const ax0 = Math.min(x0, x1), ay0 = Math.min(y0, y1);
    const ax1 = Math.max(x0, x1), ay1 = Math.max(y0, y1);
    if (this.dirtyBatchDepth > 0) {
      const bx = Math.floor((ax0 + ax1) * 0.5 / 512);
      const by = Math.floor((ay0 + ay1) * 0.5 / 512);
      const bk = (((bx + 16384) & 0x7fff) << 15) | ((by + 16384) & 0x7fff);
      const cur = this.dirtyBatchBins.get(bk);
      if (cur) {
        if (ax0 < cur.x0) cur.x0 = ax0;
        if (ay0 < cur.y0) cur.y0 = ay0;
        if (ax1 > cur.x1) cur.x1 = ax1;
        if (ay1 > cur.y1) cur.y1 = ay1;
      } else {
        this.dirtyBatchBins.set(bk, { x0: ax0, y0: ay0, x1: ax1, y1: ay1 });
      }
      return;
    }
    this.version++;
    this.dirty.push({
      x0: ax0, y0: ay0,
      x1: ax1, y1: ay1,
      v: this.version,
    });
    if (this.dirty.length > WALK_CFG.dirtyMax) {
      const dropped = this.dirty.shift()!;
      this.dirtyFloodV = Math.max(this.dirtyFloodV, dropped.v);
    }
  }

  private kindByte(id: string): number {
    let b = this.kindIdx.get(id);
    if (b !== undefined) return b;
    b = this.kindList.length;
    this.kindList.push(id);
    this.kindIdx.set(id, b);
    const nextW = new Uint8Array(this.kindList.length);
    nextW.set(this.kindWalkable);
    nextW[b] = regionKind(id)?.walkable ? 1 : 0;
    this.kindWalkable = nextW;
    this.writeOccTables(b, id);
    return b;
  }

  private internRegion(regionId: string): number {
    if (!regionId) return 0;
    let idx = this.regionIdx.get(regionId);
    if (idx !== undefined) return idx;
    idx = this.regionList.length;
    this.regionList.push(regionId);
    this.regionIdx.set(regionId, idx);
    return idx;
  }

  private chunkAt(cx: number, cy: number): TileChunk | undefined {
    const slot = ((cx & DIRECT_CHUNK_MASK) << 3) | (cy & DIRECT_CHUNK_MASK);
    const hit = this.chunkDirect[slot];
    if (hit !== undefined && hit.cx === cx && hit.cy === cy) return hit;
    const k = chunkKey(cx, cy);
    if (k === this.lastCk) return this.lastCh;
    const ch = this.chunks.get(k);
    if (ch !== undefined) this.chunkDirect[slot] = ch;
    this.lastCk = k;
    this.lastCh = ch;
    return ch;
  }

  private ensureChunk(cx: number, cy: number): TileChunk {
    const slot = ((cx & DIRECT_CHUNK_MASK) << 3) | (cy & DIRECT_CHUNK_MASK);
    const hit = this.chunkDirect[slot];
    if (hit !== undefined && hit.cx === cx && hit.cy === cy) return hit;
    const k = chunkKey(cx, cy);
    if (k === this.lastCk && this.lastCh) {
      this.chunkDirect[slot] = this.lastCh;
      return this.lastCh;
    }
    let ch = this.chunks.get(k);
    if (!ch) {
      const len = CHUNK_SIZE * CHUNK_SIZE;
      ch = {
        cx,
        cy,
        mask: new Uint8Array(len),
        kind: new Uint16Array(len),
        owner: new Uint16Array(len),
        navBlocked: new Uint8Array(len),
        navKind: new Uint16Array(len),
        comp: new Int32Array(len),
      };
      this.chunks.set(k, ch);
    }
    this.chunkDirect[slot] = ch;
    this.lastCk = k;
    this.lastCh = ch;
    return ch;
  }

  /** Fast byte-indexed lookup table for `tierFloorAt(kindList[kb], tier)`. */
  tierTable(tier: number): Uint8Array {
    let entry = this.kindTierTables.get(tier);
    const n = this.kindList.length;
    if (!entry) {
      entry = { tab: new Uint8Array(Math.max(32, n * 2)), n: 0 };
      this.kindTierTables.set(tier, entry);
    } else if (entry.tab.length < n) {
      const grown = new Uint8Array(Math.max(entry.tab.length * 2, n));
      grown.set(entry.tab);
      entry.tab = grown;
    }
    while (entry.n < n) {
      const kb = entry.n;
      entry.tab[kb] = tierFloorAt(this.kindList[kb], tier) ? 1 : 0;
      entry.n++;
    }
    return entry.tab;
  }

  private noteOwnerChunk(owner: number, ck: number): void {
    if (owner <= 0) return;
    let set = this.ownerChunks.get(owner);
    if (!set) {
      set = new Set();
      this.ownerChunks.set(owner, set);
    }
    set.add(ck);
  }

  private dropEmptyChunk(k: number): void {
    const dead = this.chunks.get(k);
    if (dead) {
      const slot = ((dead.cx & DIRECT_CHUNK_MASK) << 3) | (dead.cy & DIRECT_CHUNK_MASK);
      if (this.chunkDirect[slot] === dead) this.chunkDirect[slot] = undefined;
      if (this.lastCh === dead) { this.lastCk = -1; this.lastCh = undefined; }
    }
    this.chunks.delete(k);
    for (const compMap of this.tierCompChunks.values()) {
      compMap.delete(k);
    }
  }

  private setCellRaw(gx: number, gy: number, byte: number, walkable: number, ownerIdx?: number): void {
    const cx = gx >> CHUNK_SHIFT, cy = gy >> CHUNK_SHIFT;
    const ch = this.ensureChunk(cx, cy);
    const li = ((gy & CHUNK_MASK) << CHUNK_SHIFT) | (gx & CHUNK_MASK);
    ch.kind[li] = byte;
    ch.mask[li] = walkable;
    if (ownerIdx !== undefined) {
      ch.owner[li] = ownerIdx;
      if (ownerIdx > 0) this.noteOwnerChunk(ownerIdx, chunkKey(cx, cy));
    }
  }

  /** Write a cell while optionally preserving multi-story floor, link, and under-tunnel connectivity
   *  when carving walkable border mouths/corridors (`walkable === 1`). */
  private setCellCarve(gx: number, gy: number, byte: number, walkable: number, ownerIdx?: number, preserveTiers = false): void {
    if (preserveTiers && walkable === 1) {
      const curByte = this.kindByteAtCell(gx, gy);
      const curId = this.kindList[curByte];
      const rk = curId ? regionKind(curId) : undefined;
      if (rk) {
        if (rk.walkable && (rk.tier !== undefined || rk.tierLink !== undefined || rk.hangingFrom !== undefined)) {
          this.setCellRaw(gx, gy, curByte, 1, ownerIdx);
          return;
        }
        if (!rk.walkable && rk.tier === 1 && (curId === 'sewer_under_wall' || curId === 'tor_gallery')) {
          const ductByte = this.kindByte('sewer_duct');
          this.setCellRaw(gx, gy, ductByte, 1, ownerIdx);
          return;
        }
      }
    }
    this.setCellRaw(gx, gy, byte, walkable, ownerIdx);
  }

  /** Set region owner explicitly on a world-space rectangle without altering terrain. */
  stampOwnerRect(x0: number, y0: number, x1: number, y1: number, regionId: string): void {
    const owner = this.internRegion(regionId);
    const a = Math.floor(Math.min(x0, x1) / this.cell);
    const b = Math.floor(Math.max(x0, x1) / this.cell);
    const c = Math.floor(Math.min(y0, y1) / this.cell);
    const d = Math.floor(Math.max(y0, y1) / this.cell);
    for (let gy = c; gy <= d; gy++) {
      const cy = gy >> CHUNK_SHIFT;
      for (let gx = a; gx <= b; gx++) {
        const cx = gx >> CHUNK_SHIFT;
        const ch = this.ensureChunk(cx, cy);
        ch.owner[((gy & CHUNK_MASK) << CHUNK_SHIFT) | (gx & CHUNK_MASK)] = owner;
        if (owner > 0) this.noteOwnerChunk(owner, chunkKey(cx, cy));
      }
    }
  }

  /** True when the cell at world `(x, y)` sits in unmounted void (`owner === 0 && kind === 0`). */
  isUnmountedCell(x: number, y: number): boolean {
    const gx = Math.floor(x / this.cell), gy = Math.floor(y / this.cell);
    const ch = this.chunkAt(gx >> CHUNK_SHIFT, gy >> CHUNK_SHIFT);
    if (!ch) return true;
    const li = ((gy & CHUNK_MASK) << CHUNK_SHIFT) | (gx & CHUNK_MASK);
    return ch.owner[li] === 0 && ch.kind[li] === 0;
  }

  /** Region ID owning the cell at world (x, y), or null for unclaimed apron/corridor. */
  ownerAt(x: number, y: number): string | null {
    const gx = Math.floor(x / this.cell), gy = Math.floor(y / this.cell);
    const ch = this.chunkAt(gx >> CHUNK_SHIFT, gy >> CHUNK_SHIFT);
    if (!ch) return null;
    const idx = ch.owner[((gy & CHUNK_MASK) << CHUNK_SHIFT) | (gx & CHUNK_MASK)];
    return idx > 0 ? (this.regionList[idx] ?? null) : null;
  }

  /** Mount a zone's local GridWalkField (or rasterize its convex Bounds when
   *  localWalk is null) at 30px-aligned world origin (ox, oy). */
  mountRegion(
    regionId: string,
    ox: number,
    oy: number,
    arena: Bounds,
    localWalk: GridWalkField | null,
  ): void {
    const owner = this.internRegion(regionId);
    const baseGx = Math.round(ox / this.cell);
    const baseGy = Math.round(oy / this.cell);
    const cols = Math.max(1, Math.round(arena.w / this.cell));
    const rows = Math.max(1, Math.round(arena.h / this.cell));
    const srcCols = localWalk ? Math.max(1, localWalk.cols) : cols;
    const srcRows = localWalk ? Math.max(1, localWalk.rows) : rows;
    const groundByte = this.kindByte('ground');

    // Fast chunk-row bulk transfer for standard rectangular grids (zero per-cell
    // object allocations, string lookups, or Map.get calls!), clamped strictly to
    // `arena.w × arena.h` (`seat.w × seat.h`) so unaligned 1400/1700px source grids
    // never overwrite 30px of an adjacent flush neighbor!
    const isPlainRect = (arena.shape ?? 'rect') === 'rect' && !arena.pieces?.length;
    if (isPlainRect && localWalk) {
      const kList = localWalk.kindList;
      const srcKind = localWalk.kind;
      const lut = new Uint16Array(kList.length);
      for (let i = 0; i < kList.length; i++) {
        lut[i] = kList[i] === 'ground' ? groundByte : this.kindByte(kList[i]);
      }
      const walkLut = this.kindWalkable;
      const cx0 = baseGx >> CHUNK_SHIFT, cx1 = (baseGx + cols - 1) >> CHUNK_SHIFT;
      const cy0 = baseGy >> CHUNK_SHIFT, cy1 = (baseGy + rows - 1) >> CHUNK_SHIFT;
      for (let cy = cy0; cy <= cy1; cy++) {
        const gyStart = Math.max(baseGy, cy << CHUNK_SHIFT);
        const gyEnd = Math.min(baseGy + rows, (cy + 1) << CHUNK_SHIFT);
        for (let cx = cx0; cx <= cx1; cx++) {
          const ch = this.ensureChunk(cx, cy);
          if (owner > 0) this.noteOwnerChunk(owner, chunkKey(cx, cy));
          const gxStart = Math.max(baseGx, cx << CHUNK_SHIFT);
          const gxEnd = Math.min(baseGx + cols, (cx + 1) << CHUNK_SHIFT);
          for (let gy = gyStart; gy < gyEnd; gy++) {
            const sy = Math.min(gy - baseGy, srcRows - 1);
            const srcRow = sy * srcCols;
            const dstRow = (gy & CHUNK_MASK) << CHUNK_SHIFT;
            for (let gx = gxStart; gx < gxEnd; gx++) {
              const sx = Math.min(gx - baseGx, srcCols - 1);
              const b = lut[srcKind[srcRow + sx]];
              const li = dstRow | (gx & CHUNK_MASK);
              ch.kind[li] = b;
              ch.mask[li] = walkLut[b];
              ch.owner[li] = owner;
            }
          }
        }
      }
      this.pushDirty(ox, oy, ox + cols * this.cell, oy + rows * this.cell);
      return;
    }

    const pt = { x: 0, y: 0 };
    const maxLocalX = srcCols * this.cell - 0.5;
    const maxLocalY = srcRows * this.cell - 0.5;
    for (let ly = 0; ly < rows; ly++) {
      const py = (ly + 0.5) * this.cell;
      for (let lx = 0; lx < cols; lx++) {
        const px = (lx + 0.5) * this.cell;
        pt.x = px; pt.y = py;
        const cl = clampToBounds(pt, 2, arena);
        const inShape = Math.abs(cl.x - px) < 0.5 && Math.abs(cl.y - py) < 0.5;
        let kindId = this.defaultKind;
        if (inShape) {
          kindId = localWalk ? localWalk.regionAt(Math.min(px, maxLocalX), Math.min(py, maxLocalY)) : 'ground';
        }
        const byte = kindId === 'ground' ? groundByte : this.kindByte(kindId);
        const walk = this.kindWalkable[byte];
        this.setCellRaw(baseGx + lx, baseGy + ly, byte, walk, owner);
      }
    }
    this.pushDirty(ox, oy, ox + cols * this.cell, oy + rows * this.cell);
  }

  /** Extract a mounted region's current cells back into a local GridWalkField
   *  (preserving broken walls / opened doors for ZoneMemory) and clear cells
   *  owned by `regionId` back to unmounted wall. */
  unmountRegion(regionId: string, ox: number, oy: number, w: number, h: number): void {
    const owner = this.regionIdx.get(regionId);
    if (!owner) return;
    const baseGx = Math.round(ox / this.cell);
    const baseGy = Math.round(oy / this.cell);
    const cols = Math.max(1, Math.ceil(w / this.cell));
    const rows = Math.max(1, Math.ceil(h / this.cell));
    const cx0 = baseGx >> CHUNK_SHIFT, cx1 = (baseGx + cols - 1) >> CHUNK_SHIFT;
    const cy0 = baseGy >> CHUNK_SHIFT, cy1 = (baseGy + rows - 1) >> CHUNK_SHIFT;
    const sweepKeys = new Set<number>();
    const tracked = this.ownerChunks.get(owner);
    if (tracked) {
      for (const k of tracked) sweepKeys.add(k);
      this.ownerChunks.delete(owner);
    }
    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        sweepKeys.add(chunkKey(cx, cy));
      }
    }
    let minDirtyX = ox, minDirtyY = oy;
    let maxDirtyX = ox + cols * this.cell, maxDirtyY = oy + rows * this.cell;
    for (const k of sweepKeys) {
      const ch = this.chunks.get(k);
      if (!ch) continue;
      let clearedInChunk = false;
      for (let i = 0; i < ch.owner.length; i++) {
        if (ch.owner[i] !== owner) continue;
        ch.kind[i] = 0;
        ch.mask[i] = 0;
        ch.owner[i] = 0;
        ch.navBlocked[i] = 0;
        ch.navKind[i] = 0;
        clearedInChunk = true;
      }
      if (clearedInChunk) {
        const chX0 = (ch.cx << CHUNK_SHIFT) * this.cell;
        const chY0 = (ch.cy << CHUNK_SHIFT) * this.cell;
        const chX1 = ((ch.cx + 1) << CHUNK_SHIFT) * this.cell;
        const chY1 = ((ch.cy + 1) << CHUNK_SHIFT) * this.cell;
        if (chX0 < minDirtyX) minDirtyX = chX0;
        if (chY0 < minDirtyY) minDirtyY = chY0;
        if (chX1 > maxDirtyX) maxDirtyX = chX1;
        if (chY1 > maxDirtyY) maxDirtyY = chY1;
      }
      let any = false;
      for (let i = 0; i < ch.kind.length; i++) {
        if (ch.kind[i] !== 0 || ch.owner[i] !== 0) { any = true; break; }
      }
      if (!any) this.dropEmptyChunk(k);
    }
    this.lastCk = -1;
    this.lastCh = undefined;
    this.pushDirty(minDirtyX, minDirtyY, maxDirtyX, maxDirtyY);
  }

  // --- Authoring / runtime terrain edits -------------------------------------

  fillRegion(x0: number, y0: number, x1: number, y1: number, id: string, quiet = false, ownerId?: string, preserveTiers = false): void {
    const byte = this.kindByte(id);
    const walk = this.kindWalkable[byte];
    const owner = ownerId !== undefined ? this.internRegion(ownerId) : undefined;
    const a = Math.floor(Math.min(x0, x1) / this.cell);
    const b = Math.floor(Math.max(x0, x1) / this.cell);
    const c = Math.floor(Math.min(y0, y1) / this.cell);
    const d = Math.floor(Math.max(y0, y1) / this.cell);
    for (let gy = c; gy <= d; gy++) {
      for (let gx = a; gx <= b; gx++) {
        this.setCellCarve(gx, gy, byte, walk, owner, preserveTiers);
      }
    }
    if (quiet) {
      if (this.dirtyBatchDepth > 0) {
        this.dirtyBatchTouched = true;
      } else {
        this.pushDirty(x0, y0, x1, y1);
      }
      return;
    }
    this.pushDirty(x0, y0, x1, y1);
  }

  /** Batch-heal unclaimed `'verge'` cells inside `[x0, y0, x1, y1]` back to
   *  `'ground'` owned by `ownerId`, emitting a single dirty rectangle. */
  healUnclaimedVergeRect(x0: number, y0: number, x1: number, y1: number, ownerId: string): void {
    const vergeByte = this.kindByte('verge');
    const groundByte = this.kindByte('ground');
    const walk = this.kindWalkable[groundByte];
    const owner = this.internRegion(ownerId);
    const gx0 = Math.floor(Math.min(x0, x1) / this.cell);
    const gx1 = Math.floor(Math.max(x0, x1) / this.cell);
    const gy0 = Math.floor(Math.min(y0, y1) / this.cell);
    const gy1 = Math.floor(Math.max(y0, y1) / this.cell);
    let touched = false;
    let minGx = Infinity, maxGx = -Infinity, minGy = Infinity, maxGy = -Infinity;
    for (let gy = gy0; gy <= gy1; gy++) {
      const cy = gy >> CHUNK_SHIFT;
      for (let gx = gx0; gx <= gx1; gx++) {
        const cx = gx >> CHUNK_SHIFT;
        const ch = this.chunkAt(cx, cy);
        if (!ch) continue;
        const li = ((gy & CHUNK_MASK) << CHUNK_SHIFT) | (gx & CHUNK_MASK);
        if (ch.owner[li] === 0 && ch.kind[li] === vergeByte) {
          ch.kind[li] = groundByte;
          ch.mask[li] = walk;
          ch.owner[li] = owner;
          if (owner > 0) this.noteOwnerChunk(owner, chunkKey(cx, cy));
          touched = true;
          if (gx < minGx) minGx = gx;
          if (gx > maxGx) maxGx = gx;
          if (gy < minGy) minGy = gy;
          if (gy > maxGy) maxGy = gy;
        }
      }
    }
    if (touched) {
      this.pushDirty(minGx * this.cell, minGy * this.cell, (maxGx + 1) * this.cell, (maxGy + 1) * this.cell);
    }
  }

  fillRect(x0: number, y0: number, x1: number, y1: number, walkable = true): void {
    this.fillRegion(x0, y0, x1, y1, walkable ? 'ground' : 'wall');
  }

  fillDisc(cx: number, cy: number, r: number, id: string, ownerId?: string): void {
    const byte = this.kindByte(id);
    const walk = this.kindWalkable[byte];
    const owner = ownerId !== undefined ? this.internRegion(ownerId) : undefined;
    const a = Math.floor((cx - r) / this.cell), b = Math.floor((cx + r) / this.cell);
    const c = Math.floor((cy - r) / this.cell), d = Math.floor((cy + r) / this.cell);
    const r2 = r * r;
    for (let gy = c; gy <= d; gy++) {
      for (let gx = a; gx <= b; gx++) {
        const px = (gx + 0.5) * this.cell - cx, py = (gy + 0.5) * this.cell - cy;
        if (px * px + py * py > r2) continue;
        this.setCellRaw(gx, gy, byte, walk, owner);
      }
    }
    this.pushDirty(cx - r, cy - r, cx + r, cy + r);
  }

  carveCorridor(ax: number, ay: number, bx: number, by: number, halfW: number, id = 'ground', ownerId?: string, preserveTiers = false): void {
    this.carveCapsule(ax, ay, bx, by, halfW, id, ownerId, preserveTiers);
  }

  /** Smooth single-pass capsule carve (zero 30px stair-step square teeth on
   *  angled or gently curved transitional passes, and O(area) instead of
   *  O(steps * area) overlapping rect fills!). */
  carveCapsule(ax: number, ay: number, bx: number, by: number, radius: number, id = 'ground', ownerId?: string, preserveTiers = false): void {
    const byte = this.kindByte(id);
    const walk = this.kindWalkable[byte];
    const owner = ownerId !== undefined ? this.internRegion(ownerId) : undefined;
    const minX = Math.min(ax, bx) - radius, maxX = Math.max(ax, bx) + radius;
    const minY = Math.min(ay, by) - radius, maxY = Math.max(ay, by) + radius;
    const gx0 = Math.floor(minX / this.cell), gx1 = Math.floor(maxX / this.cell);
    const gy0 = Math.floor(minY / this.cell), gy1 = Math.floor(maxY / this.cell);
    const vx = bx - ax, vy = by - ay;
    const l2 = vx * vx + vy * vy;
    const r2 = radius * radius;
    for (let gy = gy0; gy <= gy1; gy++) {
      const py = (gy + 0.5) * this.cell;
      for (let gx = gx0; gx <= gx1; gx++) {
        const px = (gx + 0.5) * this.cell;
        let t = l2 > 1e-6 ? ((px - ax) * vx + (py - ay) * vy) / l2 : 0;
        if (t < 0) t = 0;
        else if (t > 1) t = 1;
        const dx = px - (ax + vx * t);
        const dy = py - (ay + vy * t);
        if (dx * dx + dy * dy > r2) continue;
        this.setCellCarve(gx, gy, byte, walk, owner, preserveTiers);
      }
    }
    this.pushDirty(minX, minY, maxX, maxY);
  }

  /** Carve a multi-waypoint transitional polyline smoothly in one pass,
   *  assigning cell ownership to `ownerA` for arc-length progress `u <= 0.5`
   *  and `ownerB` for `u > 0.5`. */
  carvePolyline(pts: readonly Vec2[], radius: number, id: string, ownerA: string, ownerB: string, preserveTiers = false): void {
    if (pts.length < 2) return;
    const byte = this.kindByte(id);
    const walk = this.kindWalkable[byte];
    const idxA = this.internRegion(ownerA);
    const idxB = this.internRegion(ownerB);
    const segLen: number[] = [];
    const cumLen: number[] = [0];
    let totLen = 0;
    let minX = pts[0].x, maxX = pts[0].x, minY = pts[0].y, maxY = pts[0].y;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      segLen.push(len);
      totLen += len;
      cumLen.push(totLen);
      if (b.x < minX) minX = b.x;
      if (b.x > maxX) maxX = b.x;
      if (b.y < minY) minY = b.y;
      if (b.y > maxY) maxY = b.y;
    }
    minX -= radius; maxX += radius;
    minY -= radius; maxY += radius;
    const gx0 = Math.floor(minX / this.cell), gx1 = Math.floor(maxX / this.cell);
    const gy0 = Math.floor(minY / this.cell), gy1 = Math.floor(maxY / this.cell);
    const r2 = radius * radius;
    const halfTot = totLen * 0.5;

    for (let gy = gy0; gy <= gy1; gy++) {
      const py = (gy + 0.5) * this.cell;
      for (let gx = gx0; gx <= gx1; gx++) {
        const px = (gx + 0.5) * this.cell;
        let bestD2 = Infinity;
        let bestAlong = 0;
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i], b = pts[i + 1];
          const vx = b.x - a.x, vy = b.y - a.y;
          const l2 = vx * vx + vy * vy;
          let t = l2 > 1e-6 ? ((px - a.x) * vx + (py - a.y) * vy) / l2 : 0;
          if (t < 0) t = 0;
          else if (t > 1) t = 1;
          const dx = px - (a.x + vx * t), dy = py - (a.y + vy * t);
          const d2 = dx * dx + dy * dy;
          if (d2 < bestD2) {
            bestD2 = d2;
            bestAlong = cumLen[i] + segLen[i] * t;
          }
        }
        if (bestD2 > r2) continue;
        this.setCellCarve(gx, gy, byte, walk, bestAlong <= halfTot ? idxA : idxB, preserveTiers);
      }
    }
    this.pushDirty(minX, minY, maxX, maxY);
  }

  // --- WalkField queries -----------------------------------------------------

  private maskCell(gx: number, gy: number): number {
    const ch = this.chunkAt(gx >> CHUNK_SHIFT, gy >> CHUNK_SHIFT);
    return ch ? ch.mask[((gy & CHUNK_MASK) << CHUNK_SHIFT) | (gx & CHUNK_MASK)] : 0;
  }

  private navWalkableCell(gx: number, gy: number, tier = 0): boolean {
    const ch = this.chunkAt(gx >> CHUNK_SHIFT, gy >> CHUNK_SHIFT);
    if (!ch) return false;
    const li = ((gy & CHUNK_MASK) << CHUNK_SHIFT) | (gx & CHUNK_MASK);
    if (tier <= 0) return ch.mask[li] === 1 && (ch.navBlocked[li] & 1) === 0;
    const bit = 1 << Math.min(7, tier);
    return this.tierTable(tier)[ch.kind[li]] === 1 && (ch.navBlocked[li] & bit) === 0;
  }

  /** Sync advisory doodad/chasm/bridge/ground navigation masks across mounted chunks
   *  when walk version or nav-blocking doodad family revision changes. Never alters
   *  collision `mask`, rendered `kind`, or `version` (zero GroundRenderer/SightVeil churn!). */
  syncDoodadNav(
    revision: number,
    groundsLen: number,
    rebuild: (wf: TiledWalkField, scope: { x0: number; y0: number; x1: number; y1: number } | null) => void,
    computeScope?: (prevVer: number, prevRev: number, prevGrounds: number) => { x0: number; y0: number; x1: number; y1: number } | 'full' | 'none',
  ): void {
    if (this.navSyncedVer === this.version && this.navSyncedRev === revision && this.navSyncedGrounds === groundsLen) {
      return;
    }
    const prevVer = this.navSyncedVer;
    const prevRev = this.navSyncedRev;
    const prevGrounds = this.navSyncedGrounds;
    const scopeRes = (prevVer >= 0 && computeScope) ? computeScope(prevVer, prevRev, prevGrounds) : 'full';
    if (scopeRes === 'none') {
      this.navSyncedVer = this.version;
      this.navSyncedRev = revision;
      this.navSyncedGrounds = groundsLen;
      return;
    }
    if (scopeRes === 'full') {
      for (const ch of this.chunks.values()) {
        ch.navBlocked.fill(0);
        ch.navKind.fill(0);
      }
      rebuild(this, null);
      this.navVersion++;
      this.navFloodV = this.navVersion;
      this.navDirty.length = 0;
    } else {
      this.clearNavRect(scopeRes.x0, scopeRes.y0, scopeRes.x1, scopeRes.y1);
      rebuild(this, scopeRes);
      this.navVersion++;
      this.navDirty.push({
        x0: scopeRes.x0,
        y0: scopeRes.y0,
        x1: scopeRes.x1,
        y1: scopeRes.y1,
        nv: this.navVersion,
      });
      if (this.navDirty.length > WALK_CFG.dirtyMax) {
        const dropped = this.navDirty.shift()!;
        this.navFloodV = Math.max(this.navFloodV, dropped.nv);
      }
    }
    this.navSyncedVer = this.version;
    this.navSyncedRev = revision;
    this.navSyncedGrounds = groundsLen;
  }

  clearNavRect(x0: number, y0: number, x1: number, y1: number): void {
    const gx0 = Math.floor(Math.min(x0, x1) / this.cell);
    const gx1 = Math.floor(Math.max(x0, x1) / this.cell);
    const gy0 = Math.floor(Math.min(y0, y1) / this.cell);
    const gy1 = Math.floor(Math.max(y0, y1) / this.cell);
    const cx0 = gx0 >> CHUNK_SHIFT, cx1 = gx1 >> CHUNK_SHIFT;
    const cy0 = gy0 >> CHUNK_SHIFT, cy1 = gy1 >> CHUNK_SHIFT;
    for (let cy = cy0; cy <= cy1; cy++) {
      const ly0 = cy === cy0 ? (gy0 & CHUNK_MASK) : 0;
      const ly1 = cy === cy1 ? (gy1 & CHUNK_MASK) : CHUNK_MASK;
      for (let cx = cx0; cx <= cx1; cx++) {
        const ch = this.chunkAt(cx, cy);
        if (!ch) continue;
        const lx0 = cx === cx0 ? (gx0 & CHUNK_MASK) : 0;
        const lx1 = cx === cx1 ? (gx1 & CHUNK_MASK) : CHUNK_MASK;
        if (lx0 === 0 && lx1 === CHUNK_MASK && ly0 === 0 && ly1 === CHUNK_MASK) {
          ch.navBlocked.fill(0);
          ch.navKind.fill(0);
        } else {
          for (let ly = ly0; ly <= ly1; ly++) {
            const row = ly << CHUNK_SHIFT;
            ch.navBlocked.fill(0, row + lx0, row + lx1 + 1);
            ch.navKind.fill(0, row + lx0, row + lx1 + 1);
          }
        }
      }
    }
  }

  private navRectDirtySince(sinceNv: number, x0: number, y0: number, x1: number, y1: number): boolean {
    if (sinceNv === this.navVersion) return false;
    if (sinceNv < this.navFloodV) return true;
    const pad = this.cell;
    for (let i = 0; i < this.navDirty.length; i++) {
      const r = this.navDirty[i];
      if (r.nv <= sinceNv) continue;
      if (r.x1 < x0 - pad || r.x0 > x1 + pad || r.y1 < y0 - pad || r.y0 > y1 + pad) continue;
      return true;
    }
    return false;
  }

  setNavCellBlocked(x: number, y: number, blocked: 0 | 1, tier = 0): void {
    const gx = Math.floor(x / this.cell), gy = Math.floor(y / this.cell);
    const ch = this.chunkAt(gx >> CHUNK_SHIFT, gy >> CHUNK_SHIFT);
    if (!ch) return;
    const li = ((gy & CHUNK_MASK) << CHUNK_SHIFT) | (gx & CHUNK_MASK);
    const floorOk = tier <= 0 ? ch.mask[li] === 1 : this.tierTable(tier)[ch.kind[li]] === 1;
    if (!floorOk) return;
    const bit = 1 << Math.max(0, Math.min(7, tier));
    if (blocked) ch.navBlocked[li] |= bit;
    else ch.navBlocked[li] &= ~bit;
  }

  stampNavDiscBlocked(cx: number, cy: number, r: number, blocked: 0 | 1, tier = 0): void {
    const bit = 1 << Math.max(0, Math.min(7, tier));
    const tTab = tier > 0 ? this.tierTable(tier) : null;
    const a = Math.floor((cx - r) / this.cell), b = Math.floor((cx + r) / this.cell);
    const c = Math.floor((cy - r) / this.cell), d = Math.floor((cy + r) / this.cell);
    const r2 = r * r;
    for (let gy = c; gy <= d; gy++) {
      const py = (gy + 0.5) * this.cell - cy;
      const py2 = py * py;
      if (py2 > r2) continue;
      for (let gx = a; gx <= b; gx++) {
        const px = (gx + 0.5) * this.cell - cx;
        if (px * px + py2 > r2) continue;
        const ch = this.chunkAt(gx >> CHUNK_SHIFT, gy >> CHUNK_SHIFT);
        if (!ch) continue;
        const li = ((gy & CHUNK_MASK) << CHUNK_SHIFT) | (gx & CHUNK_MASK);
        const floorOk = !tTab ? ch.mask[li] === 1 : tTab[ch.kind[li]] === 1;
        if (!floorOk) continue;
        if (blocked) ch.navBlocked[li] |= bit;
        else ch.navBlocked[li] &= ~bit;
      }
    }
  }

  setNavCellKind(x: number, y: number, kindId: string): void {
    const gx = Math.floor(x / this.cell), gy = Math.floor(y / this.cell);
    const ch = this.chunkAt(gx >> CHUNK_SHIFT, gy >> CHUNK_SHIFT);
    if (!ch) return;
    const li = ((gy & CHUNK_MASK) << CHUNK_SHIFT) | (gx & CHUNK_MASK);
    if (ch.mask[li] === 1) ch.navKind[li] = this.kindByte(kindId);
  }

  clearNavDiscBridge(cx: number, cy: number, r: number, tier = 0): void {
    const groundByte = this.kindByte('ground');
    const bit = 1 << Math.max(0, Math.min(7, tier));
    const tTab = tier > 0 ? this.tierTable(tier) : null;
    const a = Math.floor((cx - r) / this.cell), b = Math.floor((cx + r) / this.cell);
    const c = Math.floor((cy - r) / this.cell), d = Math.floor((cy + r) / this.cell);
    const r2 = r * r;
    for (let gy = c; gy <= d; gy++) {
      const py = (gy + 0.5) * this.cell - cy;
      const py2 = py * py;
      if (py2 > r2) continue;
      for (let gx = a; gx <= b; gx++) {
        const px = (gx + 0.5) * this.cell - cx;
        if (px * px + py2 > r2) continue;
        const ch = this.chunkAt(gx >> CHUNK_SHIFT, gy >> CHUNK_SHIFT);
        if (!ch) continue;
        const li = ((gy & CHUNK_MASK) << CHUNK_SHIFT) | (gx & CHUNK_MASK);
        const floorOk = !tTab ? ch.mask[li] === 1 : tTab[ch.kind[li]] === 1;
        if (floorOk) {
          ch.navBlocked[li] &= ~bit;
          if (tier <= 0) ch.navKind[li] = groundByte;
        }
      }
    }
  }

  private snapToTierFloor(p: Vec2, tier: number): Vec2 {
    const tTab = this.tierTable(tier);
    const sx = Math.floor(p.x / this.cell), sy = Math.floor(p.y / this.cell);
    if (tTab[this.kindByteAtCell(sx, sy)] === 1) return vec((sx + 0.5) * this.cell, (sy + 0.5) * this.cell);
    const maxR = 40;
    let bestX = 0, bestY = 0, found = false, bestD = Infinity;
    const test = (cx: number, cy: number): void => {
      if (tTab[this.kindByteAtCell(cx, cy)] !== 1) return;
      const wx = (cx + 0.5) * this.cell, wy = (cy + 0.5) * this.cell;
      const dx = wx - p.x, dy = wy - p.y;
      const d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; bestX = wx; bestY = wy; found = true; }
    };
    for (let r = 1; r <= maxR; r++) {
      for (let dx = -r; dx <= r; dx++) test(sx + dx, sy - r);
      for (let dy = -r + 1; dy <= r - 1; dy++) {
        test(sx - r, sy + dy);
        test(sx + r, sy + dy);
      }
      for (let dx = -r; dx <= r; dx++) test(sx + dx, sy + r);
      if (found) return vec(bestX, bestY);
    }
    return vec(p.x, p.y);
  }

  private snapToNavWalkable(p: Vec2, tier = 0): Vec2 {
    const sx = Math.floor(p.x / this.cell), sy = Math.floor(p.y / this.cell);
    if (this.navWalkableCell(sx, sy, tier)) return vec((sx + 0.5) * this.cell, (sy + 0.5) * this.cell);
    const maxR = 40;
    let bestX = 0, bestY = 0, found = false, bestD = Infinity;
    const test = (cx: number, cy: number): void => {
      if (!this.navWalkableCell(cx, cy, tier)) return;
      const wx = (cx + 0.5) * this.cell, wy = (cy + 0.5) * this.cell;
      const dx = wx - p.x, dy = wy - p.y;
      const d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; bestX = wx; bestY = wy; found = true; }
    };
    for (let r = 1; r <= maxR; r++) {
      for (let dx = -r; dx <= r; dx++) test(sx + dx, sy - r);
      for (let dy = -r + 1; dy <= r - 1; dy++) {
        test(sx - r, sy + dy);
        test(sx + r, sy + dy);
      }
      for (let dx = -r; dx <= r; dx++) test(sx + dx, sy + r);
      if (found) return vec(bestX, bestY);
    }
    return tier <= 0 ? this.snapToWalkable(p) : this.snapToTierFloor(p, tier);
  }

  kindByteAtCell(gx: number, gy: number): number {
    const ch = this.chunkAt(gx >> CHUNK_SHIFT, gy >> CHUNK_SHIFT);
    return ch ? ch.kind[((gy & CHUNK_MASK) << CHUNK_SHIFT) | (gx & CHUNK_MASK)] : 0;
  }

  cellKindIdAt(gx: number, gy: number): string {
    return this.kindList[this.kindByteAtCell(gx, gy)] ?? this.defaultKind;
  }

  cellKindDefAt(gx: number, gy: number): RegionKind | undefined {
    return this.kindDefs[this.kindByteAtCell(gx, gy)];
  }

  isWalkable(x: number, y: number): boolean {
    return this.maskCell(Math.floor(x / this.cell), Math.floor(y / this.cell)) === 1;
  }

  kindAt(x: number, y: number): string | undefined {
    const gx = Math.floor(x / this.cell), gy = Math.floor(y / this.cell);
    const ch = this.chunkAt(gx >> CHUNK_SHIFT, gy >> CHUNK_SHIFT);
    if (!ch) return undefined;
    return this.kindList[ch.kind[((gy & CHUNK_MASK) << CHUNK_SHIFT) | (gx & CHUNK_MASK)]] ?? this.defaultKind;
  }

  regionAt(x: number, y: number): string {
    const gx = Math.floor(x / this.cell), gy = Math.floor(y / this.cell);
    return this.kindList[this.kindByteAtCell(gx, gy)] ?? this.defaultKind;
  }

  supportedAt(x: number, y: number, r: number): boolean {
    if (r <= 0) return this.isWalkable(x, y);
    const gx0 = Math.floor((x - r) / this.cell), gx1 = Math.floor((x + r) / this.cell);
    const gy0 = Math.floor((y - r) / this.cell), gy1 = Math.floor((y + r) / this.cell);
    const r2 = r * r;
    for (let gy = gy0; gy <= gy1; gy++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        if (this.kindSupport[this.kindByteAtCell(gx, gy)] === 0) continue;
        const nx = Math.max(gx * this.cell, Math.min(x, (gx + 1) * this.cell));
        const ny = Math.max(gy * this.cell, Math.min(y, (gy + 1) * this.cell));
        const dx = nx - x, dy = ny - y;
        if (dx * dx + dy * dy <= r2) return true;
      }
    }
    return false;
  }

  snapToWalkable(p: Vec2): Vec2 {
    const sx = Math.floor(p.x / this.cell), sy = Math.floor(p.y / this.cell);
    if (this.maskCell(sx, sy) === 1) return vec((sx + 0.5) * this.cell, (sy + 0.5) * this.cell);
    const maxR = 80; // up to 2400px search ring
    let bestX = 0, bestY = 0, found = false, bestD = Infinity;
    const test = (cx: number, cy: number): void => {
      if (this.maskCell(cx, cy) !== 1) return;
      const wx = (cx + 0.5) * this.cell, wy = (cy + 0.5) * this.cell;
      const dx = wx - p.x, dy = wy - p.y;
      const d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; bestX = wx; bestY = wy; found = true; }
    };
    for (let r = 1; r <= maxR; r++) {
      // Exact perimeter walk in identical (dy, dx) tie-break order — O(R^2) instead of O(R^3)!
      for (let dx = -r; dx <= r; dx++) test(sx + dx, sy - r);
      for (let dy = -r + 1; dy <= r - 1; dy++) {
        test(sx - r, sy + dy);
        test(sx + r, sy + dy);
      }
      for (let dx = -r; dx <= r; dx++) test(sx + dx, sy + r);
      if (found) return vec(bestX, bestY);
    }
    return vec(p.x, p.y);
  }

  private isNavClearAt(x: number, y: number, tier = 0): boolean {
    return this.navWalkableCell(Math.floor(x / this.cell), Math.floor(y / this.cell), tier);
  }

  lineWalkable(from: Vec2, to: Vec2): boolean {
    const dx = to.x - from.x, dy = to.y - from.y;
    const len = Math.hypot(dx, dy);
    const step = this.cell / 2;
    for (let s = step; s <= len; s += step) {
      if (!this.isNavClearAt(from.x + dx * (s / len), from.y + dy * (s / len))) return false;
    }
    return len <= 0 || this.isNavClearAt(to.x, to.y);
  }

  private profileEntry(p: PathProfile): { idx: number; t: Uint8Array; uniform: boolean } {
    let e = this.profTables.get(p.key);
    if (!e || e.n !== this.kindList.length) {
      const n = this.kindList.length;
      const t = new Uint8Array(n);
      let uniform = true;
      for (let b = 0; b < n; b++) {
        const id = this.kindList[b];
        let w = PATH_SCALE;
        if (regionKind(id)?.walkable) {
          const c = Math.min(PATH_CFG.maxCost, Math.max(PATH_CFG.minCost, p.costOf(id)));
          w = Math.max(1, Math.round(c * PATH_SCALE));
          if (w !== PATH_SCALE) uniform = false;
        }
        t[b] = w;
      }
      e = { t, n, uniform };
      this.profTables.set(p.key, e);
    }
    let idx = this.profIdx.get(p.key);
    if (idx === undefined) { idx = this.profIdx.size + 1; this.profIdx.set(p.key, idx); }
    return { idx, t: e.t, uniform: e.uniform };
  }

  linePreferred(from: Vec2, to: Vec2, profile: PathProfile): boolean {
    const e = this.profileEntry(profile);
    const tab = e.t;
    const ok = (x: number, y: number): boolean => {
      const gx = Math.floor(x / this.cell), gy = Math.floor(y / this.cell);
      const ch = this.chunkAt(gx >> CHUNK_SHIFT, gy >> CHUNK_SHIFT);
      if (!ch) return false;
      const li = ((gy & CHUNK_MASK) << CHUNK_SHIFT) | (gx & CHUNK_MASK);
      if (ch.mask[li] !== 1 || (ch.navBlocked[li] & 1) !== 0) return false;
      if (e.uniform) return true;
      const kb = ch.navKind[li] || ch.kind[li];
      return (tab[kb] || PATH_SCALE) <= PATH_SCALE;
    };
    const dx = to.x - from.x, dy = to.y - from.y;
    const len = Math.hypot(dx, dy);
    const step = this.cell / 2;
    for (let s = step; s <= len; s += step) {
      if (!ok(from.x + dx * (s / len), from.y + dy * (s / len))) return false;
    }
    return len <= 0 || ok(to.x, to.y);
  }

  /** O(1) version-cached connected-component check across mounted chunks (parity
   *  with GridWalkField.reachable — builds component labels lazily once per
   *  `this.version`, eliminating per-frame 90k-cell BFS floods). */
  private ensureComponents(): void {
    if (this.compBuiltVer === this.version) return;
    this.compBuiltVer = this.version;
    for (const ch of this.chunks.values()) ch.comp.fill(0);
    const qx = this.compQueueX;
    const qy = this.compQueueY;
    let nextComp = 0;
    for (const ch of this.chunks.values()) {
      const baseX = ch.cx << CHUNK_SHIFT;
      const baseY = ch.cy << CHUNK_SHIFT;
      const mask = ch.mask;
      const comp = ch.comp;
      for (let li = 0; li < CHUNK_SIZE * CHUNK_SIZE; li++) {
        if (mask[li] !== 1 || comp[li] !== 0) continue;
        const id = ++nextComp;
        comp[li] = id;
        qx.length = 0;
        qy.length = 0;
        qx.push(baseX + (li & CHUNK_MASK));
        qy.push(baseY + (li >> CHUNK_SHIFT));
        for (let head = 0; head < qx.length; head++) {
          const gx = qx[head], gy = qy[head];
          for (let di = 0; di < 8; di += 2) {
            const nx = gx + DIRS_4[di], ny = gy + DIRS_4[di + 1];
            const nch = this.chunkAt(nx >> CHUNK_SHIFT, ny >> CHUNK_SHIFT);
            if (!nch) continue;
            const nli = ((ny & CHUNK_MASK) << CHUNK_SHIFT) | (nx & CHUNK_MASK);
            if (nch.mask[nli] !== 1 || nch.comp[nli] !== 0) continue;
            nch.comp[nli] = id;
            qx.push(nx);
            qy.push(ny);
          }
        }
      }
    }
    qx.length = 0;
    qy.length = 0;
  }

  reachable(from: Vec2, to: Vec2): boolean {
    const fx = Math.floor(from.x / this.cell), fy = Math.floor(from.y / this.cell);
    const tx = Math.floor(to.x / this.cell), ty = Math.floor(to.y / this.cell);
    const chA = this.chunkAt(fx >> CHUNK_SHIFT, fy >> CHUNK_SHIFT);
    if (!chA) return false;
    const liA = ((fy & CHUNK_MASK) << CHUNK_SHIFT) | (fx & CHUNK_MASK);
    if (chA.mask[liA] !== 1) return false;
    const chB = this.chunkAt(tx >> CHUNK_SHIFT, ty >> CHUNK_SHIFT);
    if (!chB) return false;
    const liB = ((ty & CHUNK_MASK) << CHUNK_SHIFT) | (tx & CHUNK_MASK);
    if (chB.mask[liB] !== 1) return false;
    if (fx === tx && fy === ty) return true;
    this.ensureComponents();
    const cA = chA.comp[liA];
    return cA > 0 && cA === chB.comp[liB];
  }

  /** Local region-bounded BFS from `hub` inside `[minX..maxX, minY..maxY]` that neither
   *  triggers nor invalidates the global 150k-cell `ensureComponents()` flood-fill.
   *  Returns `{ connected: true, nearest: null }` if `start` is reachable from `hub`,
   *  or `{ connected: false, nearest }` with the closest cell on `hub`'s component
   *  inside `[innerX0..innerX1, innerY0..innerY1]` owned by `ownerId`. */
  nearestReachableFromHubInRect(
    start: Vec2,
    hub: Vec2,
    minX: number,
    minY: number,
    maxX: number,
    maxY: number,
    innerX0: number,
    innerY0: number,
    innerX1: number,
    innerY1: number,
    ownerId: string,
  ): { connected: boolean; nearest: Vec2 | null } {
    const cs = this.cell;
    const sx = Math.floor(start.x / cs), sy = Math.floor(start.y / cs);
    const hx = Math.floor(hub.x / cs), hy = Math.floor(hub.y / cs);
    if (this.maskCell(sx, sy) !== 1 || this.maskCell(hx, hy) !== 1) {
      return { connected: false, nearest: null };
    }
    if (sx === hx && sy === hy) return { connected: true, nearest: null };
    if (this.compBuiltVer === this.version && this.reachable(start, hub)) {
      return { connected: true, nearest: null };
    }
    const gx0 = Math.min(sx, hx, Math.floor(minX / cs));
    const gx1 = Math.max(sx, hx, Math.floor(maxX / cs));
    const gy0 = Math.min(sy, hy, Math.floor(minY / cs));
    const gy1 = Math.max(sy, hy, Math.floor(maxY / cs));
    const w = gx1 - gx0 + 1;
    const h = gy1 - gy0 + 1;
    const area = w * h;
    if (area <= 0 || area > 262144) {
      return { connected: this.reachable(start, hub), nearest: null };
    }
    if (this.localBfsSeen.length < area) {
      this.localBfsSeen = new Uint32Array(Math.max(area, 16384));
      this.localBfsStamp = 0;
    }
    let stamp = ++this.localBfsStamp;
    if (stamp >= 0x7ffffffe) {
      this.localBfsSeen.fill(0);
      this.localBfsStamp = 1;
      stamp = 1;
    }
    const seen = this.localBfsSeen;
    const ownerIdx = this.regionIdx.get(ownerId) ?? -1;
    const igx0 = Math.ceil((innerX0 - cs * 0.5) / cs);
    const igx1 = Math.floor((innerX1 - cs * 0.5) / cs);
    const igy0 = Math.ceil((innerY0 - cs * 0.5) / cs);
    const igy1 = Math.floor((innerY1 - cs * 0.5) / cs);

    const qx = this.compQueueX;
    const qy = this.compQueueY;
    qx.length = 0;
    qy.length = 0;
    seen[(hy - gy0) * w + (hx - gx0)] = stamp;
    qx.push(hx);
    qy.push(hy);

    let bestD2 = Infinity;
    let bestPx = 0, bestPy = 0;
    let hasBest = false;

    for (let head = 0; head < qx.length; head++) {
      const gx = qx[head], gy = qy[head];
      if (gx === sx && gy === sy) {
        qx.length = 0;
        qy.length = 0;
        return { connected: true, nearest: null };
      }
      if (ownerIdx > 0 && gx >= igx0 && gx <= igx1 && gy >= igy0 && gy <= igy1) {
        const ch = this.chunkAt(gx >> CHUNK_SHIFT, gy >> CHUNK_SHIFT);
        const li = ((gy & CHUNK_MASK) << CHUNK_SHIFT) | (gx & CHUNK_MASK);
        if (ch && ch.owner[li] === ownerIdx) {
          const px = (gx + 0.5) * cs, py = (gy + 0.5) * cs;
          const dx = px - start.x, dy = py - start.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < bestD2) {
            bestD2 = d2;
            bestPx = px;
            bestPy = py;
            hasBest = true;
          }
        }
      }
      for (let di = 0; di < 8; di += 2) {
        const nx = gx + DIRS_4[di], ny = gy + DIRS_4[di + 1];
        if (nx < gx0 || nx > gx1 || ny < gy0 || ny > gy1) continue;
        const si = (ny - gy0) * w + (nx - gx0);
        if (seen[si] === stamp) continue;
        const nch = this.chunkAt(nx >> CHUNK_SHIFT, ny >> CHUNK_SHIFT);
        if (!nch) continue;
        const nli = ((ny & CHUNK_MASK) << CHUNK_SHIFT) | (nx & CHUNK_MASK);
        if (nch.mask[nli] !== 1) continue;
        seen[si] = stamp;
        qx.push(nx);
        qy.push(ny);
      }
    }
    qx.length = 0;
    qy.length = 0;
    return { connected: false, nearest: hasBest ? vec(bestPx, bestPy) : null };
  }

  /** Build a zero-allocation local reachability predicate from `origin` bounded to
   *  `[minX..maxX, minY..maxY]` without triggering global `ensureComponents()`. */
  reachableTesterInRect(
    origin: Vec2,
    minX: number,
    minY: number,
    maxX: number,
    maxY: number,
  ): (wx: number, wy: number) => boolean {
    const cs = this.cell;
    const ox = Math.floor(origin.x / cs), oy = Math.floor(origin.y / cs);
    if (this.maskCell(ox, oy) !== 1) return () => false;
    if (this.compBuiltVer === this.version) {
      return (wx: number, wy: number) => this.reachable(origin, { x: wx, y: wy });
    }
    const gx0 = Math.min(ox, Math.floor(minX / cs));
    const gx1 = Math.max(ox, Math.floor(maxX / cs));
    const gy0 = Math.min(oy, Math.floor(minY / cs));
    const gy1 = Math.max(oy, Math.floor(maxY / cs));
    const w = gx1 - gx0 + 1;
    const h = gy1 - gy0 + 1;
    const area = w * h;
    if (area <= 0 || area > 262144) {
      return (wx: number, wy: number) => this.reachable(origin, { x: wx, y: wy });
    }
    if (this.localBfsSeen.length < area) {
      this.localBfsSeen = new Uint32Array(Math.max(area, 16384));
      this.localBfsStamp = 0;
    }
    let stamp = ++this.localBfsStamp;
    if (stamp >= 0x7ffffffe) {
      this.localBfsSeen.fill(0);
      this.localBfsStamp = 1;
      stamp = 1;
    }
    const seen = this.localBfsSeen;
    const qx = this.compQueueX;
    const qy = this.compQueueY;
    qx.length = 0;
    qy.length = 0;
    seen[(oy - gy0) * w + (ox - gx0)] = stamp;
    qx.push(ox);
    qy.push(oy);
    for (let head = 0; head < qx.length; head++) {
      const gx = qx[head], gy = qy[head];
      for (let di = 0; di < 8; di += 2) {
        const nx = gx + DIRS_4[di], ny = gy + DIRS_4[di + 1];
        if (nx < gx0 || nx > gx1 || ny < gy0 || ny > gy1) continue;
        const si = (ny - gy0) * w + (nx - gx0);
        if (seen[si] === stamp) continue;
        const nch = this.chunkAt(nx >> CHUNK_SHIFT, ny >> CHUNK_SHIFT);
        if (!nch) continue;
        const nli = ((ny & CHUNK_MASK) << CHUNK_SHIFT) | (nx & CHUNK_MASK);
        if (nch.mask[nli] !== 1) continue;
        seen[si] = stamp;
        qx.push(nx);
        qy.push(ny);
      }
    }
    qx.length = 0;
    qy.length = 0;
    return (wx: number, wy: number): boolean => {
      const tx = Math.floor(wx / cs), ty = Math.floor(wy / cs);
      if (tx < gx0 || tx > gx1 || ty < gy0 || ty > gy1) return false;
      return seen[(ty - gy0) * w + (tx - gx0)] === stamp;
    };
  }

  private ensureTierComponents(tier: number): Map<number, Int32Array> {
    let compMap = this.tierCompChunks.get(tier);
    if (!compMap) {
      compMap = new Map();
      this.tierCompChunks.set(tier, compMap);
    }
    if (this.tierCompBuiltVer.get(tier) === this.version) return compMap;
    this.tierCompBuiltVer.set(tier, this.version);
    const tTab = this.tierTable(tier);
    for (const [ck] of compMap) {
      if (!this.chunks.has(ck)) compMap.delete(ck);
    }
    for (const [ck] of this.chunks) {
      let arr = compMap.get(ck);
      if (!arr) {
        arr = new Int32Array(CHUNK_SIZE * CHUNK_SIZE);
        compMap.set(ck, arr);
      } else {
        arr.fill(0);
      }
    }
    const qx = this.compQueueX;
    const qy = this.compQueueY;
    let nextComp = 0;
    for (const [ck, ch] of this.chunks) {
      const comp = compMap.get(ck)!;
      const baseX = ch.cx << CHUNK_SHIFT;
      const baseY = ch.cy << CHUNK_SHIFT;
      const kind = ch.kind;
      for (let li = 0; li < CHUNK_SIZE * CHUNK_SIZE; li++) {
        if (tTab[kind[li]] !== 1 || comp[li] !== 0) continue;
        const id = ++nextComp;
        comp[li] = id;
        qx.length = 0;
        qy.length = 0;
        qx.push(baseX + (li & CHUNK_MASK));
        qy.push(baseY + (li >> CHUNK_SHIFT));
        for (let head = 0; head < qx.length; head++) {
          const gx = qx[head], gy = qy[head];
          for (let di = 0; di < 8; di += 2) {
            const nx = gx + DIRS_4[di], ny = gy + DIRS_4[di + 1];
            const nck = chunkKey(nx >> CHUNK_SHIFT, ny >> CHUNK_SHIFT);
            const nch = this.chunks.get(nck);
            if (!nch) continue;
            const ncomp = compMap.get(nck)!;
            const nli = ((ny & CHUNK_MASK) << CHUNK_SHIFT) | (nx & CHUNK_MASK);
            if (tTab[nch.kind[nli]] !== 1 || ncomp[nli] !== 0) continue;
            ncomp[nli] = id;
            qx.push(nx);
            qy.push(ny);
          }
        }
      }
    }
    qx.length = 0;
    qy.length = 0;
    return compMap;
  }

  private tierReachable(tier: number, from: Vec2, to: Vec2): boolean {
    const fx = Math.floor(from.x / this.cell), fy = Math.floor(from.y / this.cell);
    const tx = Math.floor(to.x / this.cell), ty = Math.floor(to.y / this.cell);
    const tTab = this.tierTable(tier);
    if (tTab[this.kindByteAtCell(fx, fy)] !== 1 || tTab[this.kindByteAtCell(tx, ty)] !== 1) return false;
    if (fx === tx && fy === ty) return true;
    const compMap = this.ensureTierComponents(tier);
    const cA = compMap.get(chunkKey(fx >> CHUNK_SHIFT, fy >> CHUNK_SHIFT))?.[((fy & CHUNK_MASK) << CHUNK_SHIFT) | (fx & CHUNK_MASK)] ?? 0;
    const cB = compMap.get(chunkKey(tx >> CHUNK_SHIFT, ty >> CHUNK_SHIFT))?.[((ty & CHUNK_MASK) << CHUNK_SHIFT) | (tx & CHUNK_MASK)] ?? 0;
    return cA > 0 && cA === cB;
  }

  /** Windowed flow-field step across continuous chunks (supports cross-region
   *  pursuit, patrols, and elevated stories when `tier > 0`). */
  pathStep(from: Vec2, to: Vec2, profile?: PathProfile, tier = 0): Vec2 | null {
    let prof: PathProfile | null = profile ?? null;
    if (prof && this.profileEntry(prof).uniform) prof = null;

    // For long-range cross-region marches exceeding the half-window,
    // pull the intermediate aim inside the sliding window toward `to`.
    let aim = to;
    const maxSpanPx = (NAV_HALF_CELLS - 4) * this.cell;
    const rawDx = to.x - from.x, rawDy = to.y - from.y;
    const rawDist = Math.hypot(rawDx, rawDy);
    if (rawDist > maxSpanPx) {
      const k = maxSpanPx / rawDist;
      aim = vec(from.x + rawDx * k, from.y + rawDy * k);
    }

    const tTab = tier > 0 ? this.tierTable(tier) : null;
    const walkAtCell = (gx: number, gy: number): boolean => this.navWalkableCell(gx, gy, tier);

    let tx = Math.floor(aim.x / this.cell), ty = Math.floor(aim.y / this.cell);
    if (!walkAtCell(tx, ty)) {
      const snapped = this.snapToNavWalkable(aim, tier);
      tx = Math.floor(snapped.x / this.cell);
      ty = Math.floor(snapped.y / this.cell);
      if (!walkAtCell(tx, ty)) return null;
      aim = snapped;
    }

    const fx = Math.floor(from.x / this.cell), fy = Math.floor(from.y / this.cell);
    if (fx === tx && fy === ty) return vec(aim.x, aim.y);
    if (Math.abs(fx - tx) + Math.abs(fy - ty) <= 1 && walkAtCell(fx, fy)) return vec(aim.x, aim.y);

    const entry = this.windowDistanceTo(tx, ty, prof, tier);
    const lx = fx - entry.ox, ly = fy - entry.oy;
    if (lx < 0 || ly < 0 || lx >= NAV_SIDE || ly >= NAV_SIDE) return null;
    const fi = ly * NAV_SIDE + lx;
    const startWalk = walkAtCell(fx, fy);
    if (startWalk && entry.d[fi] < 0) return null;
    const startFloor = !tTab ? this.maskCell(fx, fy) === 1 : tTab[this.kindByteAtCell(fx, fy)] === 1;
    if (!startWalk && !startFloor) return null;

    let bestX = fx, bestY = fy;
    let bestD = startWalk && entry.d[fi] >= 0 ? entry.d[fi] : 0x3fffffff;
    let moved = false;
    for (let di = 0; di < 8; di += 2) {
      const dx = DIRS_4[di], dy = DIRS_4[di + 1];
      const nlx = lx + dx, nly = ly + dy;
      if (nlx < 0 || nly < 0 || nlx >= NAV_SIDE || nly >= NAV_SIDE) continue;
      if (!walkAtCell(fx + dx, fy + dy)) continue;
      const nd = entry.d[nly * NAV_SIDE + nlx];
      if (nd >= 0 && nd < bestD) {
        bestD = nd; bestX = fx + dx; bestY = fy + dy; moved = true;
      }
    }
    if (!moved) return vec(aim.x, aim.y);
    return vec((bestX + 0.5) * this.cell, (bestY + 0.5) * this.cell);
  }

  /** Stateless WalkField view for an elevated story `tier >= 1`, backed by the
   *  same windowed flow field (replaces whole-zone makeTierNav in seamless). */
  tierPathField(tier: number): WalkField {
    let view = this.tierFieldViews.get(tier);
    if (view) return view;
    const isTierWalk = (x: number, y: number): boolean =>
      this.tierTable(tier)[this.kindByteAtCell(Math.floor(x / this.cell), Math.floor(y / this.cell))] === 1;
    view = {
      cellSize: this.cell,
      isWalkable: isTierWalk,
      regionAt: (x, y) => this.regionAt(x, y),
      snapToWalkable: (p) => {
        if (isTierWalk(p.x, p.y)) return vec(p.x, p.y);
        for (let r = this.cell; r <= this.cell * 14; r += this.cell) {
          for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
            const x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r;
            if (isTierWalk(x, y)) return vec(x, y);
          }
        }
        return vec(p.x, p.y);
      },
      reachable: (from, to) => this.tierReachable(tier, from, to),
      pathStep: (from, to, prof) => this.pathStep(from, to, prof, tier),
      lineWalkable: (from, to) => {
        const dx = to.x - from.x, dy = to.y - from.y, len = Math.hypot(dx, dy);
        const step = this.cell / 2;
        for (let s = step; s <= len; s += step) {
          if (!this.isNavClearAt(from.x + dx * (s / len), from.y + dy * (s / len), tier)) return false;
        }
        return len <= 0 || this.isNavClearAt(to.x, to.y, tier);
      },
      linePreferred: (from, to, profile) => {
        const e = this.profileEntry(profile);
        const tab = e.t;
        const ok = (x: number, y: number): boolean => {
          if (!this.isNavClearAt(x, y, tier)) return false;
          if (e.uniform) return true;
          const kb = this.kindByteAtCell(Math.floor(x / this.cell), Math.floor(y / this.cell));
          return (tab[kb] || PATH_SCALE) <= PATH_SCALE;
        };
        const dx = to.x - from.x, dy = to.y - from.y, len = Math.hypot(dx, dy);
        const step = this.cell / 2;
        for (let s = step; s <= len; s += step) {
          if (!ok(from.x + dx * (s / len), from.y + dy * (s / len))) return false;
        }
        return len <= 0 || ok(to.x, to.y);
      },
    };
    this.tierFieldViews.set(tier, view);
    return view;
  }

  private distKeyOf(x: number, y: number, tail: number): number {
    return ((x + 262144) * 524288 + (y + 262144)) * 2048 + tail;
  }

  private windowEntryDirty(entry: WindowDistEntry): boolean {
    if (entry.wv === this.version && entry.nv === this.navVersion) return false;
    const wx0 = entry.ox * this.cell;
    const wy0 = entry.oy * this.cell;
    const span = NAV_SIDE * this.cell;
    const wx1 = wx0 + span;
    const wy1 = wy0 + span;
    if (entry.wv !== this.version && cellWalkRectDirtySince(this, entry.wv, wx0, wy0, wx1, wy1)) {
      return true;
    }
    if (entry.nv !== this.navVersion && this.navRectDirtySince(entry.nv, wx0, wy0, wx1, wy1)) {
      return true;
    }
    entry.wv = this.version;
    entry.nv = this.navVersion;
    return false;
  }

  private windowDistanceTo(tx: number, ty: number, prof: PathProfile | null, tier: number): WindowDistEntry {
    const pidx = prof ? this.profileEntry(prof).idx : 0;
    const tail = (pidx & 255) * 8 + (tier & 7);
    const key = this.distKeyOf(tx, ty, tail);
    const hit = this.distCache.get(key);
    if (hit) {
      // O(1) exact LRU promotion via Map insertion order
      this.distCache.delete(key);
      this.distCache.set(key, hit);
      if (this.windowEntryDirty(hit)
        && (this.refreshesLeft > 0 || this.tick - hit.t >= WALK_CFG.distMaxStaleTicks)) {
        this.refreshesLeft--;
        this.computeWindow(hit, tx, ty, prof, tier);
        hit.wv = this.version;
        hit.nv = this.navVersion;
        hit.t = this.tick;
      }
      return hit;
    }
    // When multiple distinct monster PathProfiles cross into a newly entered
    // target cell on the same tick, reuse an adjacent 1-cell-away warm field
    // beyond the first 2 bakes so work spreads smoothly across consecutive frames!
    if (this.newBakesLeft <= 0) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nKey = this.distKeyOf(tx + dx, ty + dy, tail);
          const near = this.distCache.get(nKey);
          if (near && !this.windowEntryDirty(near)) {
            this.distCache.delete(nKey);
            this.distCache.set(nKey, near);
            return near;
          }
        }
      }
    }
    this.newBakesLeft--;
    if (this.distCache.size >= SEAMLESS_DIST_CACHE_MAX) {
      const oldestKey = this.distCache.keys().next().value;
      if (oldestKey !== undefined) {
        const old = this.distCache.get(oldestKey);
        this.distCache.delete(oldestKey);
        if (old && this.spareDistPool.length < SEAMLESS_DIST_CACHE_MAX) this.spareDistPool.push(old.d);
      }
    }
    const d = this.spareDistPool.pop() ?? new Int32Array(NAV_AREA);
    const entry: WindowDistEntry = {
      ox: tx - NAV_HALF_CELLS,
      oy: ty - NAV_HALF_CELLS,
      d,
      wv: this.version,
      nv: this.navVersion,
      t: this.tick,
      p: prof,
      tier,
    };
    this.computeWindow(entry, tx, ty, prof, tier);
    this.distCache.set(key, entry);
    return entry;
  }

  private computeWindow(entry: WindowDistEntry, tx: number, ty: number, prof: PathProfile | null, tier: number): void {
    const ox = tx - NAV_HALF_CELLS;
    const oy = ty - NAV_HALF_CELLS;
    entry.ox = ox;
    entry.oy = oy;
    const d = entry.d;
    d.fill(-1);
    const center = NAV_HALF_CELLS * NAV_SIDE + NAV_HALF_CELLS;

    // Pre-fetch the 4×4..5×5 chunk pointers spanning this window once so the
    // inner BFS / Dial loop runs with zero Map.get lookups and zero allocations.
    const minCx = ox >> CHUNK_SHIFT;
    const maxCx = (ox + NAV_SIDE - 1) >> CHUNK_SHIFT;
    const minCy = oy >> CHUNK_SHIFT;
    const maxCy = (oy + NAV_SIDE - 1) >> CHUNK_SHIFT;
    const cw = maxCx - minCx + 1;
    const winChunks = this.scratchChunks;
    let ci = 0;
    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        winChunks[ci++] = this.chunks.get(chunkKey(cx, cy));
      }
    }

    if (!prof && tier <= 0) {
      d[center] = 0;
      const q = this.scratchQ;
      q.length = 0;
      q.push(center);
      for (let head = 0; head < q.length; head++) {
        const c = q[head];
        const lx = c % NAV_SIDE, ly = (c / NAV_SIDE) | 0;
        const nd = d[c] + 1;
        for (let di = 0; di < 8; di += 2) {
          const nx = lx + DIRS_4[di], ny = ly + DIRS_4[di + 1];
          if (nx < 0 || ny < 0 || nx >= NAV_SIDE || ny >= NAV_SIDE) continue;
          const ni = ny * NAV_SIDE + nx;
          if (d[ni] >= 0) continue;
          const gx = ox + nx, gy = oy + ny;
          const ch = winChunks[((gy >> CHUNK_SHIFT) - minCy) * cw + ((gx >> CHUNK_SHIFT) - minCx)];
          if (!ch) continue;
          const li = ((gy & CHUNK_MASK) << CHUNK_SHIFT) | (gx & CHUNK_MASK);
          if (ch.mask[li] !== 1 || (ch.navBlocked[li] & 1) !== 0) continue;
          d[ni] = nd;
          q.push(ni);
        }
      }
      q.length = 0;
      return;
    }

    const tTab = tier > 0 ? this.tierTable(tier) : null;
    const tierBit = 1 << Math.max(0, Math.min(7, tier));
    const walkCell = (gx: number, gy: number): boolean => {
      const ch = winChunks[((gy >> CHUNK_SHIFT) - minCy) * cw + ((gx >> CHUNK_SHIFT) - minCx)];
      if (!ch) return false;
      const li = ((gy & CHUNK_MASK) << CHUNK_SHIFT) | (gx & CHUNK_MASK);
      if (!tTab) return ch.mask[li] === 1 && (ch.navBlocked[li] & 1) === 0;
      return tTab[ch.kind[li]] === 1 && (ch.navBlocked[li] & tierBit) === 0;
    };

    if (!prof) {
      d[center] = 0;
      const q = this.scratchQ;
      q.length = 0;
      q.push(center);
      for (let head = 0; head < q.length; head++) {
        const c = q[head];
        const lx = c % NAV_SIDE, ly = (c / NAV_SIDE) | 0;
        const nd = d[c] + 1;
        for (let di = 0; di < 8; di += 2) {
          const nx = lx + DIRS_4[di], ny = ly + DIRS_4[di + 1];
          if (nx < 0 || ny < 0 || nx >= NAV_SIDE || ny >= NAV_SIDE) continue;
          const ni = ny * NAV_SIDE + nx;
          if (d[ni] >= 0 || !walkCell(ox + nx, oy + ny)) continue;
          d[ni] = nd;
          q.push(ni);
        }
      }
      q.length = 0;
      return;
    }

    const tab = this.profileEntry(prof).t;
    const W = 256;
    const ring = this.dialRing;
    for (let i = ring.length; i < W; i++) ring.push([]);
    for (let i = 0; i < W; i++) ring[i].length = 0;
    d[center] = 0;
    ring[0].push(center);
    let pending = 1, cur = 0;
    while (pending > 0) {
      const b = ring[cur % W];
      if (b.length === 0) { cur++; continue; }
      for (let head = 0; head < b.length; head++) {
        const c = b[head];
        pending--;
        if (d[c] !== cur) continue;
        const lx = c % NAV_SIDE, ly = (c / NAV_SIDE) | 0;
        for (let di = 0; di < 8; di += 2) {
          const nx = lx + DIRS_4[di], ny = ly + DIRS_4[di + 1];
          if (nx < 0 || ny < 0 || nx >= NAV_SIDE || ny >= NAV_SIDE) continue;
          const gx = ox + nx, gy = oy + ny;
          const ch = winChunks[((gy >> CHUNK_SHIFT) - minCy) * cw + ((gx >> CHUNK_SHIFT) - minCx)];
          if (!ch) continue;
          const li = ((gy & CHUNK_MASK) << CHUNK_SHIFT) | (gx & CHUNK_MASK);
          if (!tTab ? (ch.mask[li] !== 1 || (ch.navBlocked[li] & 1) !== 0) : (tTab[ch.kind[li]] !== 1 || (ch.navBlocked[li] & tierBit) !== 0)) continue;
          const ni = ny * NAV_SIDE + nx;
          const kb = tier <= 0 ? (ch.navKind[li] || ch.kind[li]) : ch.kind[li];
          const nd = cur + (tab[kb] || PATH_SCALE);
          if (d[ni] >= 0 && d[ni] <= nd) continue;
          d[ni] = nd;
          ring[nd % W].push(ni);
          pending++;
        }
      }
      b.length = 0;
      cur++;
    }
  }

  // --- serialization (online co-op snapshot sync) ----------------------------

  pack(): PackedTiledWalkField {
    const chunks: PackedTiledWalkChunk[] = [];
    for (const ch of this.chunks.values()) {
      let any = false;
      for (let i = 0; i < ch.kind.length; i++) {
        if (ch.kind[i] !== 0 || ch.owner[i] !== 0) { any = true; break; }
      }
      if (!any) continue;
      chunks.push({
        cx: ch.cx,
        cy: ch.cy,
        kbits: encodeU16Base64(ch.kind),
        obits: encodeU16Base64(ch.owner),
      });
    }
    return {
      cell: this.cell,
      defaultKind: this.defaultKind,
      kinds: this.kindList.slice(),
      regions: this.regionList.slice(),
      chunks,
    };
  }

  static unpack(p: PackedTiledWalkField): TiledWalkField {
    const f = new TiledWalkField(p.cell, p.defaultKind);
    f.kindList = p.kinds.length > 0 ? p.kinds.slice() : [p.defaultKind];
    f.kindDefs = new Array(f.kindList.length);
    f.kindIdx = new Map(f.kindList.map((k, i) => [k, i]));
    f.kindWalkable = new Uint8Array(f.kindList.length);
    for (let i = 0; i < f.kindList.length; i++) {
      f.kindWalkable[i] = regionKind(f.kindList[i])?.walkable ? 1 : 0;
      f.writeOccTables(i, f.kindList[i]);
    }
    f.regionList = p.regions.length > 0 ? p.regions.slice() : [''];
    f.regionIdx = new Map(f.regionList.map((r, i) => [r, i]));
    for (let ci = 0; ci < p.chunks.length; ci++) {
      const pc = p.chunks[ci];
      const ch = f.ensureChunk(pc.cx, pc.cy);
      decodeU16Base64(pc.kbits, ch.kind);
      decodeU16Base64(pc.obits, ch.owner);
      const ck = chunkKey(pc.cx, pc.cy);
      for (let i = 0; i < ch.kind.length; i++) {
        ch.mask[i] = f.kindWalkable[ch.kind[i]] || 0;
        const own = ch.owner[i];
        if (own > 0) f.noteOwnerChunk(own, ck);
      }
    }
    f.version = 1;
    f.dirtyFloodV = 1;
    return f;
  }
}
