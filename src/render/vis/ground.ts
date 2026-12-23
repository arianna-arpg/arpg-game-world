// ---------------------------------------------------------------------------
// GROUND CHUNKS — the floor, baked. Each visible chunk of the zone renders
// once into an offscreen canvas: theme-derived noise mottle, sparse speckle
// details (tufts where the theme grows grass, pebbles everywhere, embers
// where it declares lava), a whisper of the old reference grid, the walk
// grid's STATIC region visuals, themed wall cells with bevels, and contact
// occlusion where floor meets wall. Runtime is a handful of drawImage calls.
//
// Everything derives from the zone's OWN theme colors + the region-kind
// registry — no biome enumerations here. Chunks key on the walk grid's
// version, so a broken door or a terraform repaints itself. Animated region
// visuals (flesh throb, water drift) intentionally do NOT bake — the renderer
// overlays them live.
// ---------------------------------------------------------------------------

import { clamp } from '../../core/math';
import { DOODAD_VISUALS } from '../../data/doodadVisuals';
import { TILESETS } from '../../data/tilesets';
import type { ZoneTheme } from '../../data/zones';
import { compileBlendField, type BlendSampler } from '../../engine/blend';
import type { Doodad } from '../../engine/levelgen';
import type { World } from '../../engine/world';
import { isCellWalkField, type CellWalkField } from '../../world/tiledWalk';
import { SEAMLESS_CFG, type RegionSeatRect } from '../../world/seamlessRegions';
import { regionKind, type RegionVisualSpec } from '../../world/regions';
import { linkSpanOf, tierElevOf, tierFloorAt } from '../../engine/tiers';
import { adjust, hash01, mix, shade, valueNoise, withAlpha } from './color';
import { wallEyeSockets } from './wallEyes';
import { liquidBodyIsLive, paintBlendUnderlay, paintLiquidStatics, type DoodadVisualDef } from './painters';
import { paintStructureFloors } from './floors';
import { paintRegionMasonry, paintRegionFoliage } from './regionMaterials';
import { releaseCanvas } from './sprites';
import { frameBakeBudgetLeft, noteFrameBakeMs } from './bakeGovernor';
import { acquireTileCanvas, releaseTileCanvas } from './tileCanvasPool';
import { VIS_ABLATE, VIS_CFG, VIS_TELEMETRY } from './visConfig';
import { registerDoodadFamily } from '../../engine/doodadFamilies';

// The static bake gather re-derives only when a BAKED-kind doodad changes
// (blend beds + non-live liquid bodies — the exact syncStaticGroups filter;
// scoped invalidation: engine/doodadFamilies.ts). Non-bake churn (corpse
// mints, pock dress) stops re-gathering the whole bed diff every frame.
registerDoodadFamily('ground-bake', (k) => {
  const def = DOODAD_VISUALS[k];
  if (!def) return false;
  const blend = VIS_CFG.ground.bakeBlend && def.blend && !def.blend.live;
  const body = def.painter === 'liquid' && !liquidBodyIsLive(def);
  return !!(blend || body);
});

function strSeed(s: string): number {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0) % 100000;
}

const HEX_BYTE: string[] = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, '0'));
const RGB_CACHE = new Map<string, number>();

function parseHexRgb(hex: string): number {
  let v = RGB_CACHE.get(hex);
  if (v !== undefined) return v;
  const s = hex.startsWith('#') ? hex.slice(1) : hex;
  v = s.length === 3
    ? ((parseInt(s[0] + s[0], 16) << 16) | (parseInt(s[1] + s[1], 16) << 8) | parseInt(s[2] + s[2], 16))
    : (parseInt(s.slice(0, 6), 16) || 0);
  if (RGB_CACHE.size > 4096) RGB_CACHE.clear();
  RGB_CACHE.set(hex, v);
  return v;
}

function formatRgb(r: number, g: number, b: number): string {
  const ri = r <= 0 ? 0 : r >= 255 ? 255 : (r + 0.5) | 0;
  const gi = g <= 0 ? 0 : g >= 255 ? 255 : (g + 0.5) | 0;
  const bi = b <= 0 ? 0 : b >= 255 ? 255 : (b + 0.5) | 0;
  return '#' + HEX_BYTE[ri] + HEX_BYTE[gi] + HEX_BYTE[bi];
}

const IS_LITTLE_ENDIAN = (() => {
  const b = new ArrayBuffer(4);
  new Uint8Array(b)[0] = 1;
  return new Uint32Array(b)[0] === 1;
})();

function packOpaqueRgb(r: number, g: number, b: number): number {
  const ri = r <= 0 ? 0 : r >= 255 ? 255 : (r + 0.5) | 0;
  const gi = g <= 0 ? 0 : g >= 255 ? 255 : (g + 0.5) | 0;
  const bi = b <= 0 ? 0 : b >= 255 ? 255 : (b + 0.5) | 0;
  return IS_LITTLE_ENDIAN
    ? (0xff000000 | (bi << 16) | (gi << 8) | ri) >>> 0
    : ((ri << 24) | (gi << 16) | (bi << 8) | 0xff) >>> 0;
}

let mottleImgData: ImageData | null = null;
let mottleImgU32: Uint32Array | null = null;
function getMottleBuffer(ctx: CanvasRenderingContext2D, C: number): { img: ImageData; u32: Uint32Array } {
  if (!mottleImgData || mottleImgData.width !== C || mottleImgData.height !== C || !mottleImgU32) {
    mottleImgData = ctx.createImageData(C, C);
    mottleImgU32 = new Uint32Array(mottleImgData.data.buffer);
  }
  return { img: mottleImgData, u32: mottleImgU32 };
}

function stampMottleCell(u32: Uint32Array, C: number, gx: number, gy: number, cell: number, px32: number): void {
  const xEnd = Math.min(C, gx + cell);
  const yEnd = Math.min(C, gy + cell);
  for (let y = gy; y < yEnd; y++) {
    let idx = y * C + gx;
    const rowEnd = y * C + xEnd;
    while (idx < rowEnd) u32[idx++] = px32;
  }
}

interface ThemeGroundMeta {
  key: string;
  salt: number;
}

const THEME_META = new WeakMap<ZoneTheme, ThemeGroundMeta>();

function themeMetaOf(th: ZoneTheme): ThemeGroundMeta {
  let m = THEME_META.get(th);
  if (m) return m;
  const g = th.ground;
  const gKey = g
    ? `${g.scale ?? 1},${g.stretchX ?? 1},${g.strength ?? 1},${g.alpha ?? ''},${g.bias ?? 0.5},${g.speckles ?? 1},${g.evenness ?? 0},${g.palette ? g.palette.join(':') : ''},${g.coast ? `${g.coast.shift}:${g.coast.reach ?? 90}` : ''},${g.clearing ? `${g.clearing.lift}:${g.clearing.reach ?? 130}` : ''}`
    : '';
  const key = `${th.floor}|${th.grid}|${th.wall ?? ''}|${th.obstacle}|${th.grass ?? ''}|${th.lava ?? ''}|${gKey}`;
  const salt = (strSeed(key) % 9973) + 17;
  m = { key, salt };
  THEME_META.set(th, m);
  return m;
}

/** Per-mottle-cell distance to the nearest disc EDGE, as a chamfer distance
 *  transform over a padded cell grid: stamp every cell whose center lies
 *  inside a disc to 0, then two 3-4 chamfer sweeps. The positional-palette
 *  rules (coast wet-fade, clearing sun-wells) are functions of MIN edge
 *  distance, so one field answers every cell in O(cells) — the old per-cell ×
 *  per-disc loop hit ~500k hypots per chunk under a sealed forest canopy
 *  (hundreds of crowns in presence reach) and baked at ~40ms: a visible
 *  hitch at every chunk boundary while walking. Half-cell quantization on a
 *  ≥85px soft gradient is invisible. */
interface EdgeField { d: Float32Array; cols: number; pad: number; cell: number }

function edgeDistanceField(discs: readonly { x: number; y: number; r: number }[],
  ox: number, oy: number, C: number, cell: number, maxReach: number): EdgeField {
  const pad = Math.ceil(maxReach / cell) + 1;
  const cols = Math.ceil(C / cell) + pad * 2;
  const n = cols * cols;
  const d = new Float32Array(n).fill(1e9);
  const gx0 = ox - pad * cell, gy0 = oy - pad * cell; // world origin of the padded grid
  for (const disc of discs) {
    const r2 = disc.r * disc.r;
    const cx0 = Math.max(0, Math.floor((disc.x - disc.r - gx0) / cell));
    const cx1 = Math.min(cols - 1, Math.floor((disc.x + disc.r - gx0) / cell));
    const cy0 = Math.max(0, Math.floor((disc.y - disc.r - gy0) / cell));
    const cy1 = Math.min(cols - 1, Math.floor((disc.y + disc.r - gy0) / cell));
    for (let cy = cy0; cy <= cy1; cy++) {
      const wy = gy0 + (cy + 0.5) * cell - disc.y;
      for (let cx = cx0; cx <= cx1; cx++) {
        const wx = gx0 + (cx + 0.5) * cell - disc.x;
        if (wx * wx + wy * wy <= r2) d[cy * cols + cx] = 0;
      }
    }
  }
  const orth = cell, diag = cell * 1.4;
  // Forward sweep (top-left → bottom-right), then backward.
  for (let cy = 0; cy < cols; cy++) {
    for (let cx = 0; cx < cols; cx++) {
      const i = cy * cols + cx;
      let v = d[i];
      if (cx > 0) v = Math.min(v, d[i - 1] + orth);
      if (cy > 0) {
        v = Math.min(v, d[i - cols] + orth);
        if (cx > 0) v = Math.min(v, d[i - cols - 1] + diag);
        if (cx < cols - 1) v = Math.min(v, d[i - cols + 1] + diag);
      }
      d[i] = v;
    }
  }
  for (let cy = cols - 1; cy >= 0; cy--) {
    for (let cx = cols - 1; cx >= 0; cx--) {
      const i = cy * cols + cx;
      let v = d[i];
      if (cx < cols - 1) v = Math.min(v, d[i + 1] + orth);
      if (cy < cols - 1) {
        v = Math.min(v, d[i + cols] + orth);
        if (cx < cols - 1) v = Math.min(v, d[i + cols + 1] + diag);
        if (cx > 0) v = Math.min(v, d[i + cols - 1] + diag);
      }
      d[i] = v;
    }
  }
  return { d, cols, pad, cell };
}

/** Sample an edge field at a chunk-local mottle cell origin (gx, gy). */
function edgeDistAt(f: EdgeField, gx: number, gy: number): number {
  const cx = Math.floor(gx / f.cell) + f.pad;
  const cy = Math.floor(gy / f.cell) + f.pad;
  return f.d[cy * f.cols + cx];
}

/** One kind's full group + reach, gathered once per zone, for everything
 *  that is STATIC per zone and so bakes with the floor: terrain-meld blend
 *  beds and liquid bodies (rim/core/inner union fills). */
const GROUND_CHUNK_OFF = 16384;
const groundChunkKey = (cx: number, cy: number): number =>
  (cx + GROUND_CHUNK_OFF) * 32768 + (cy + GROUND_CHUNK_OFF);

interface StaticGroup {
  def: DoodadVisualDef; list: Doodad[]; pad: number;
  blend: boolean; body: boolean;
  byChunk: Map<number, Doodad[]>;
}

/** One live chunk: its bake, the walk version + beds rev it reflects, and a
 *  monotonic bake stamp (`at`) — the stale queue re-bakes OLDEST first. */
/** One cached floor chunk. `img` is an ImageBitmap on the async-upload path
 *  (null until its first snapshot lands — the flat stand-in draws meanwhile),
 *  or a plain canvas on the legacy sync path. `pending` marks a snapshot in
 *  flight so the stale scan doesn't re-enqueue it every frame. */
interface ChunkEntry { img: HTMLCanvasElement | ImageBitmap | null; pending: boolean; v: number; b: number; at: number }

/** Free a chunk image either way (bitmaps close, canvases return to tile pool). */
function dropChunkImg(img: HTMLCanvasElement | ImageBitmap | null, forceRelease = false): void {
  if (!img) return;
  if (typeof ImageBitmap !== 'undefined' && img instanceof ImageBitmap) img.close();
  else if (forceRelease) releaseCanvas(img as HTMLCanvasElement);
  else releaseTileCanvas(img as HTMLCanvasElement);
}

interface PlaneGroundState {
  chunks: Map<string, ChunkEntry>;
  staticGroups: StaticGroup[];
  staticArr: unknown;
  staticLen: number;
  staticRev: number;
  prevBaked: Map<Doodad, { kind: string; x0: number; y0: number; x1: number; y1: number }>;
  bedsPrimed: boolean;
  bedsRev: number;
  bedsDirty: { x0: number; y0: number; x1: number; y1: number; rev: number }[];
  bedsFloodRev: number;
}

const aoStripMemo = new Map<string, HTMLCanvasElement>();

function getAoStrip(dir: 'n' | 's' | 'e' | 'w'): HTMLCanvasElement {
  let hit = aoStripMemo.get(dir);
  if (hit) return hit;
  const c = document.createElement('canvas');
  const horiz = dir === 'e' || dir === 'w';
  c.width = horiz ? 32 : 1;
  c.height = horiz ? 1 : 32;
  const gCtx = c.getContext('2d')!;
  const g = dir === 's'
    ? gCtx.createLinearGradient(0, 0, 0, 32)
    : dir === 'n'
      ? gCtx.createLinearGradient(0, 32, 0, 0)
      : dir === 'e'
        ? gCtx.createLinearGradient(0, 0, 32, 0)
        : gCtx.createLinearGradient(32, 0, 0, 0);
  g.addColorStop(0, '#000000');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  gCtx.fillStyle = g;
  gCtx.fillRect(0, 0, c.width, c.height);
  aoStripMemo.set(dir, c);
  return c;
}

export class GroundRenderer {
  private chunks = new Map<string, ChunkEntry>();
  private seamlessPlaneChunks = new Map<unknown, PlaneGroundState>();
  private seamlessEpoch = -1;
  private zoneRef: unknown = null;
  private seed = 0;
  private staticGroups: StaticGroup[] = [];
  /** Gather keys — identity, length, rev: the doodadsAt/veilIndex idiom, so
   *  in-place mutations (markDoodadsChanged) re-sync too, and a same-frame
   *  pop+push that nets the same length can't slip through. */
  private staticArr: unknown = null;
  private staticLen = -1;
  private staticRev = -1;
  /** Every baked-kind doodad as of the last gather with the reach rect its
   *  bed/body paints — the identity-keyed diff source for localized
   *  staleness. */
  private prevBaked = new Map<Doodad, { kind: string; x0: number; y0: number; x1: number; y1: number }>();
  private bedsPrimed = false;
  /** Monotonic revision of the baked bed/body set. Changes push their reach
   *  rects onto `bedsDirty` (a bounded ring — overflow raises the flood rev),
   *  so a brittle pop or a melting ice patch stales ONLY the chunks it
   *  touches. The old count-keyed rev staled every chunk in the cache on any
   *  doodad-list change: under churn (temp-ground builds, event spawns) the
   *  whole viewport re-staled every few frames, the per-frame rebake budget
   *  was eaten forever by the first chunks in scan order, and everything
   *  after them starved — on a melting shelf that read as voided clouds
   *  whose visuals never punched through. */
  private bedsRev = 0;
  private bedsDirty: { x0: number; y0: number; x1: number; y1: number; rev: number }[] = [];
  private bedsFloodRev = 0;
  /** Monotonic bake sequence, stamped per bake (see ChunkEntry.at). */
  private bakeSeq = 0;
  /** THE ASYNC UPLOAD SWAP (VIS_CFG.ground.asyncUpload): rebakes raster into
   *  ONE reused scratch canvas, snapshot through createImageBitmap off the
   *  hot path, and the chunk keeps blitting its OLD image until the bitmap
   *  lands — because the hitch was never the raster: blitting a canvas that
   *  was JUST mutated re-uploads its whole texture synchronously INSIDE
   *  drawImage (the self-profiler pinned ~all spike time on the native
   *  drawImage leaf during flood-front wake stamping), and a bitmap swap
   *  moves that upload off the frame entirely. One snapshot in flight at a
   *  time — the queue is just "still stale next frame". */
  private scratch: HTMLCanvasElement | null = null;
  private snapAt = 0;
  /** THE RATE-CONDITIONAL LANE (VIS_CFG.ground.snapLane — the gloamwood
   *  off40 fix): wall-clock stamps of recent bake STARTS, one ledger per
   *  CAUSE — missing (never-baked: walking faults + prefetch + entry) and
   *  stale (repaint rebakes: the storm signal). Stamped only when a bake
   *  actually starts (an async route that breaks on snapBusy stamps
   *  nothing); pruned to the window on every routing decision, so each
   *  ledger stays a handful of numbers under any regime. Deliberately NOT
   *  reset on zone swap: the gate measures recent machine load, not zone
   *  identity, and an entry burst should spill async (the shipped entry
   *  behavior) whether or not the walker just crossed a portal. */
  private missStamps: number[] = [];
  private staleStamps: number[] = [];
  private zoneEpoch = 0;
  private frameTick = 0;
  /** THE BLEND (engine/blend.ts), memoized per zone: the compiled weight
   *  field + the partner tileset's theme a blended zone's bakes mix toward.
   *  null entry = the zone is unblended (the common case, zero cost). */
  private blendMemo: { zoneId: string; info: { at: BlendSampler; theme: ZoneTheme } | null } | null = null;

  count(): number {
    let total = this.chunks.size;
    for (const st of this.seamlessPlaneChunks.values()) {
      if (st.chunks !== this.chunks) total += st.chunks.size;
    }
    return total;
  }

  bytes(): number {
    const C = VIS_CFG.ground.chunk;
    return (this.count() + (this.scratch && this.scratch.width > 0 ? 1 : 0)) * C * C * 4;
  }

  private saveCurrentPlaneState(token: unknown, maxKeepChunks?: number): void {
    if (maxKeepChunks !== undefined && this.chunks.size > maxKeepChunks) {
      while (this.chunks.size > maxKeepChunks) {
        const k = this.chunks.keys().next().value as string;
        const e = this.chunks.get(k);
        this.chunks.delete(k);
        if (e) dropChunkImg(e.img);
      }
    }
    this.seamlessPlaneChunks.set(token, {
      chunks: this.chunks,
      staticGroups: this.staticGroups,
      staticArr: this.staticArr,
      staticLen: this.staticLen,
      staticRev: this.staticRev,
      prevBaked: this.prevBaked,
      bedsPrimed: this.bedsPrimed,
      bedsRev: this.bedsRev,
      bedsDirty: this.bedsDirty,
      bedsFloodRev: this.bedsFloodRev,
    });
  }

  private loadPlaneState(st: PlaneGroundState): void {
    this.chunks = st.chunks;
    this.staticGroups = st.staticGroups;
    this.staticArr = st.staticArr;
    this.staticLen = st.staticLen;
    this.staticRev = st.staticRev;
    this.prevBaked = st.prevBaked;
    this.bedsPrimed = st.bedsPrimed;
    this.bedsRev = st.bedsRev;
    this.bedsDirty = st.bedsDirty;
    this.bedsFloodRev = st.bedsFloodRev;
  }

  private makeFreshPlaneState(): PlaneGroundState {
    return {
      chunks: new Map(),
      staticGroups: [],
      staticArr: null,
      staticLen: -1,
      staticRev: -1,
      prevBaked: new Map(),
      bedsPrimed: false,
      bedsRev: 0,
      bedsDirty: [],
      bedsFloodRev: 0,
    };
  }

  private dropAllPlaneCaches(): void {
    for (const st of this.seamlessPlaneChunks.values()) {
      if (st.chunks === this.chunks) continue;
      for (const e of st.chunks.values()) dropChunkImg(e.img);
      st.chunks.clear();
      st.prevBaked.clear();
      st.staticGroups.length = 0;
      st.bedsDirty.length = 0;
    }
    this.seamlessPlaneChunks.clear();
  }

  clearAll(releaseScratch = false): void {
    this.dropAllPlaneCaches();
    for (const e of this.chunks.values()) dropChunkImg(e.img);
    this.chunks.clear();
    this.seamlessEpoch = -1;
    this.zoneEpoch++;
    this.snapAt = 0;
    this.zoneRef = null;
    this.staticArr = null; this.staticLen = -1; this.staticRev = -1;
    this.prevBaked.clear();
    this.bedsDirty.length = 0;
    this.bedsPrimed = false;
    this.blendMemo = null;
    if (releaseScratch && this.scratch) {
      releaseCanvas(this.scratch);
      this.scratch = null;
    }
  }

  /** Resolve (and memoize) the current zone's blend for the bake passes. */
  private blendFor(world: World): { at: BlendSampler; theme: ZoneTheme } | null {
    const z = world.zone;
    if (this.blendMemo?.zoneId === z.id) return this.blendMemo.info;
    const partner = z.blend ? TILESETS[z.blend.with]?.theme : undefined;
    const info = z.blend && partner
      ? { at: compileBlendField(z.blend.field, { w: z.size.w, h: z.size.h }, z.seed ?? 0), theme: partner }
      : null;
    this.blendMemo = { zoneId: z.id, info };
    return info;
  }

  /** Blit the visible floor. The caller owns any arena clip (rect/ellipse).
   *  Chunks carry the walk-grid version + beds rev they baked at; a repaint
   *  re-bakes ONLY the chunks its dirty rects touched, spread over frames by
   *  a budget (a stale chunk keeps drawing its old self until its turn) — so
   *  a door break or a crawling fissure never rebakes a whole screen in one
   *  frame. Three phases: inventory the window, bake fairly (never-baked
   *  first, then stale OLDEST-BAKE-first — the old single scan spent the
   *  whole budget on the first stale chunks in reading order every frame, so
   *  under sustained churn the bottom of the screen never repainted), then
   *  blit in spatial order. */
  draw(ctx: CanvasRenderingContext2D, world: World,
    camX: number, camY: number, vw: number, vh: number): void {
    if (VIS_ABLATE.has('ground')) return; // perf forensics (visConfig)
    const zKey = world.groundCacheToken ?? world.zone;
    if (this.zoneRef !== zKey) {
      const curEpoch = world.seamlessSurfaceActive && world.seamless
        ? world.seamless.surfaceEpoch
        : (world.hasClientSeamlessSurface ? (world.clientSurfaceEpoch ?? -1) : -1);
      if (curEpoch >= 0 && curEpoch === this.seamlessEpoch && typeof zKey === 'object' && zKey !== null) {
        const surfToken = world.seamless?.surfacePlane().groundCacheToken;
        if (typeof this.zoneRef === 'object' && this.zoneRef !== null) {
          this.saveCurrentPlaneState(this.zoneRef, this.zoneRef === surfToken ? 32 : 16);
        }
        let nextState = this.seamlessPlaneChunks.get(zKey);
        if (!nextState) {
          nextState = this.makeFreshPlaneState();
          this.seamlessPlaneChunks.set(zKey, nextState);
        } else {
          // LRU refresh so active Z-plane stays newest.
          this.seamlessPlaneChunks.delete(zKey);
          this.seamlessPlaneChunks.set(zKey, nextState);
        }
        this.loadPlaneState(nextState);
        while (this.seamlessPlaneChunks.size > 3) {
          let victim: unknown = undefined;
          for (const k of this.seamlessPlaneChunks.keys()) {
            if (k !== zKey && k !== surfToken) { victim = k; break; }
          }
          if (victim === undefined) break;
          const oldSt = this.seamlessPlaneChunks.get(victim);
          if (oldSt) {
            for (const e of oldSt.chunks.values()) dropChunkImg(e.img);
            oldSt.chunks.clear();
            oldSt.prevBaked.clear();
            oldSt.staticGroups.length = 0;
            oldSt.bedsDirty.length = 0;
          }
          this.seamlessPlaneChunks.delete(victim);
        }
      } else {
        // Release the old zone's whole cache NOW (≈ maxChunks × chunk² of
        // pixels): left to the GC, a few zone hops of discarded floors pile
        // up GPU-side and the collection lands as a hitch storm mid-play.
        this.dropAllPlaneCaches();
        for (const e of this.chunks.values()) dropChunkImg(e.img);
        this.chunks.clear();
        this.loadPlaneState(this.makeFreshPlaneState());
        this.seamlessEpoch = curEpoch;
        if (curEpoch >= 0 && typeof zKey === 'object' && zKey !== null) {
          this.saveCurrentPlaneState(zKey);
        }
      }
      this.zoneEpoch++; // in-flight snapshots for the old zone land dead
      this.snapAt = 0;
      this.zoneRef = zKey;
      this.seed = world.seamlessSurfaceActive
        ? (((world.manifest.seed >>> 0) % 99991) + 1)
        : strSeed(`${world.zone.id}|${world.zone.name}`);
      this.blendMemo = null;
    } else if (this.seamlessPlaneChunks.size > 1 && world.seamlessSurfaceActive && world.seamless && (this.frameTick++ & 63) === 0) {
      for (const [tok, st] of [...this.seamlessPlaneChunks.entries()]) {
        if (tok === zKey) continue;
        if (!world.seamless.hasPlaneCacheToken(tok)) {
          for (const e of st.chunks.values()) dropChunkImg(e.img);
          st.chunks.clear();
          st.prevBaked.clear();
          st.staticGroups.length = 0;
          st.bedsDirty.length = 0;
          this.seamlessPlaneChunks.delete(tok);
        }
      }
    }
    if (VIS_CFG.ground.bakeBlend || VIS_CFG.ground.bakeLiquidBody) this.syncStaticGroups(world);
    const C = VIS_CFG.ground.chunk;
    const wf = isCellWalkField(world.walk) ? world.walk : null;
    const ver = wf ? wf.version : 0;
    let x0 = Math.floor(camX / C), x1 = Math.floor((camX + vw) / C);
    let y0 = Math.floor(camY / C), y1 = Math.floor((camY + vh) / C);
    if (!world.arena.boundless) {
      // THE COMPOSITE BOUND: the window spans the ACTIVE union's hull — the
      // base box exactly until an annex opens (a protruding annex must bake
      // its floor; drawn == tested at the bound).
      x0 = Math.max(0, x0); y0 = Math.max(0, y0);
      x1 = Math.min(Math.floor(Math.max(0, world.arenaHull.w - 1) / C), x1);
      y1 = Math.min(Math.floor(Math.max(0, world.arenaHull.h - 1) / C), y1);
    }
    const bakeT0 = performance.now();
    const effectiveMaxChunks = Math.max(
      VIS_CFG.ground.maxChunks,
      Math.max(1, x1 - x0 + 3) * Math.max(1, y1 - y0 + 3),
    );
    const unlimitedGround = !Number.isFinite(VIS_CFG.ground.bakeBudgetMs);
    const budgetLeft = (): boolean =>
      unlimitedGround || (performance.now() - bakeT0 < VIS_CFG.ground.bakeBudgetMs && frameBakeBudgetLeft());

    // The async swap needs createImageBitmap and the config's word; with
    // both, snapLaneAsync routes each bake by recent demand (steady = sync,
    // storm = async). Without either, the legacy sync path stays whole
    // behind the same branch (ablate/rollback).
    const asyncCapable = VIS_CFG.ground.asyncUpload && typeof createImageBitmap === 'function';
    // A wedged snapshot (hidden tab, driver loss) must not dam the pipe
    // forever — past this age the next one may start over it. Checked LIVE
    // at each start site, so a snap begun this very frame never reads as
    // wedged to a later pass.
    const snapBusy = (): boolean => {
      if (this.snapAt === 0) return false;
      if (performance.now() - this.snapAt <= 500) return true;
      this.snapAt = 0; // wedged — stop waiting on it
      return false;
    };

    // --- PASS 1: inventory the visible window. LRU-touch live entries; sort
    // what needs work into never-baked vs stale (walk repaint or bed change).
    const missing: { key: string; cx: number; cy: number }[] = [];
    const stale: { entry: ChunkEntry; key: string; cx: number; cy: number }[] = [];
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const key = `${cx},${cy}`;
        const entry = this.chunks.get(key);
        if (!entry) { missing.push({ key, cx, cy }); continue; }
        this.chunks.delete(key); this.chunks.set(key, entry); // LRU touch
        if (entry.pending) continue; // its snapshot is already in flight
        const bedsStale = entry.b < this.bedsFloodRev
          || this.bedsTouched(entry.b, cx * C, cy * C, C);
        if (bedsStale || (wf && entry.v < ver)) {
          const touched = bedsStale
            || (wf ? this.chunkStale(wf, entry.v, cx * C, cy * C, C) : false);
          // Untouched by any repaint — just adopt the current stamps.
          if (!touched) { entry.v = ver; entry.b = this.bedsRev; }
          else stale.push({ entry, key, cx, cy });
        }
      }
    }

    // --- PASS 2: bake. Never-baked chunks first (ONE is always allowed —
    // streaming must progress; the rest hold to the time budget), then stale
    // chunks oldest-bake-first under the count + time budgets. Sync path: a
    // stale chunk re-bakes INTO its own canvas — zero alloc (the old
    // release+create pair churned ~0.8MB of backing store per rebake). Async
    // path: the raster lands in the shared scratch and the SWAP waits for
    // the bitmap — the chunk's live image is never mutated, so blitting it
    // stays a texture reference, never a re-upload.
    let rebakes = 0;
    let bakedNew = false;
    for (const m of missing) {
      if (bakedNew && !budgetLeft()) break; // stand in flat this frame
      if (this.snapLaneAsync('missing', asyncCapable)) {
        if (snapBusy()) break; // one snapshot at a time
        this.stampLane('missing');
        this.startSnap(world, wf, m.cx, m.cy, m.key, null, ver);
      } else {
        this.stampLane('missing');
        this.chunks.set(m.key,
          { img: this.bake(world, wf, m.cx, m.cy), pending: false, v: ver, b: this.bedsRev, at: ++this.bakeSeq });
      }
      bakedNew = true;
      this.evictOverCap(effectiveMaxChunks);
    }
    stale.sort((a, b) => a.entry.at - b.entry.at);
    for (const s of stale) {
      if (rebakes >= VIS_CFG.ground.rebakesPerFrame || !budgetLeft()) break;
      if (this.snapLaneAsync('stale', asyncCapable)) {
        if (snapBusy()) break;
        this.stampLane('stale');
        this.startSnap(world, wf, s.cx, s.cy, s.key, s.entry, ver);
      } else {
        // LANE CROSSOVER: a chunk that last landed async holds an ImageBitmap
        // — the sync lane can only re-raster INTO a canvas, so reuse applies
        // to canvas images alone; a bitmap is replaced by a fresh canvas and
        // closed (dropChunkImg), never cast at.
        this.stampLane('stale');
        const reuse = s.entry.img instanceof HTMLCanvasElement ? s.entry.img : undefined;
        const img = this.bake(world, wf, s.cx, s.cy, reuse);
        if (s.entry.img !== img) dropChunkImg(s.entry.img);
        s.entry.img = img;
        s.entry.v = ver; s.entry.b = this.bedsRev; s.entry.at = ++this.bakeSeq;
      }
      rebakes++;
    }

    // --- PASS 3: blit the window in spatial order. Chunks whose bake (or
    // whose first snapshot) didn't land yet draw the flat floor stand-in, or
    // their old self until the swap comes.
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const entry = this.chunks.get(`${cx},${cy}`);
        if (entry?.img) {
          ctx.drawImage(entry.img, cx * C, cy * C);
        } else {
          ctx.fillStyle = world.zone.theme.floor;
          ctx.fillRect(cx * C, cy * C, C, C);
        }
      }
    }
    // PREFETCH: bake at most one not-yet-baked chunk in the ring just
    // outside the viewport, so walking streams floor in ahead of arrival
    // instead of hitching the frame a new column first appears on.
    if (rebakes === 0 && budgetLeft() && (!asyncCapable || !snapBusy())) {
      let bx0 = x0 - 1, bx1 = x1 + 1, by0 = y0 - 1, by1 = y1 + 1;
      if (!world.arena.boundless) {
        bx0 = Math.max(0, bx0); by0 = Math.max(0, by0);
        bx1 = Math.min(Math.floor(Math.max(0, world.arenaHull.w - 1) / C), bx1);
        by1 = Math.min(Math.floor(Math.max(0, world.arenaHull.h - 1) / C), by1);
      }
      outer: for (let cy = by0; cy <= by1; cy++) {
        for (let cx = bx0; cx <= bx1; cx++) {
          if (cy >= y0 && cy <= y1 && cx >= x0 && cx <= x1) continue; // visible: handled above
          const key = `${cx},${cy}`;
          if (this.chunks.get(key)) continue;
          if (this.snapLaneAsync('missing', asyncCapable)) {
            this.stampLane('missing');
            this.startSnap(world, wf, cx, cy, key, null, ver);
          } else {
            this.stampLane('missing');
            this.chunks.set(key,
              { img: this.bake(world, wf, cx, cy), pending: false, v: ver, b: this.bedsRev, at: ++this.bakeSeq });
          }
          this.evictOverCap(effectiveMaxChunks);
          break outer;
        }
      }
    }
  }

  /** Route ONE bake by its cause: false = the SYNC lane (raster into the
   *  chunk's own canvas; its single texture upload lands inside the next
   *  drawImage, IN-frame), true = the ASYNC lane (scratch raster +
   *  createImageBitmap swap). WHY A GATE (2026-08-02, the gloamwood
   *  forensics): the async snapshot's createImageBitmap emits a ~25-36ms
   *  main-thread task BETWEEN frames per bake — at walking's chunk-fault
   *  rate those tasks are the >40ms rAF-gap stall class itself (stalls
   *  tracked bake count run for run, vanished under ablate=ground, and the
   *  sync path at the same bake count crossed 40 once in eight bakes vs
   *  three-to-five async). WHY PER CAUSE: missing demand (walking's column
   *  faults, prefetch, entry) is BOUNDED — only camera travel mints it — so
   *  a generous allowance lets walking never snapshot while an entry-scale
   *  screenful still spills its tail async; stale demand (repaint rebakes)
   *  is the STORM signal — flood wakes, melting shelves and creep drying
   *  sustain it every frame, and sustained mutate+blit re-uploads are the
   *  hitch class the async swap exists for — so its sync allowance stays
   *  small: an isolated door-break repaints in-frame, a storm spills async
   *  after a bounded opening leak (staleSyncMax per window, the proven-
   *  clean steady regime). The caller stamps via stampLane only when the
   *  bake actually starts, so a snapBusy break never pollutes the ledger. */
  private snapLaneAsync(kind: 'missing' | 'stale', asyncCapable: boolean): boolean {
    const lane = VIS_CFG.ground.snapLane;
    const stamps = kind === 'missing' ? this.missStamps : this.staleStamps;
    const now = performance.now();
    while (stamps.length && now - stamps[0] > lane.windowMs) stamps.shift();
    if (!asyncCapable) return false;
    return stamps.length >= (kind === 'missing' ? lane.missingSyncMax : lane.staleSyncMax);
  }

  /** Record a bake start on its cause's ledger (see snapLaneAsync). */
  private stampLane(kind: 'missing' | 'stale'): void {
    (kind === 'missing' ? this.missStamps : this.staleStamps).push(performance.now());
  }

  /** Raster a chunk into the shared scratch, then snapshot it into an
   *  ImageBitmap OFF the frame and swap it in when it lands. The entry keeps
   *  its old image (or the flat stand-in) meanwhile — exactly the contract
   *  stale chunks always had, now covering the upload too. Serialized: one
   *  snapshot in flight, the rest stay stale and re-enter next frame. */
  private startSnap(world: World, wf: CellWalkField | null, cx: number, cy: number,
    key: string, entry: ChunkEntry | null, ver: number): void {
    const C = VIS_CFG.ground.chunk;
    if (!this.scratch) this.scratch = document.createElement('canvas');
    this.bake(world, wf, cx, cy, this.scratch);
    const e: ChunkEntry = entry
      ?? { img: null, pending: false, v: ver, b: this.bedsRev, at: ++this.bakeSeq };
    if (!entry) this.chunks.set(key, e);
    e.pending = true;
    const epoch = this.zoneEpoch;
    const bRev = this.bedsRev;
    const seq = ++this.bakeSeq;
    this.snapAt = performance.now();
    createImageBitmap(this.scratch, 0, 0, C, C).then(bmp => {
      if (this.snapAt !== 0) this.snapAt = 0;
      // The world moved on while we uploaded? A dead snapshot closes quietly:
      // zone swapped (epoch), or the entry was evicted from the cache.
      if (epoch !== this.zoneEpoch || this.chunks.get(key) !== e) { bmp.close(); return; }
      dropChunkImg(e.img);
      e.img = bmp;
      e.pending = false;
      e.v = ver; e.b = bRev; e.at = seq;
    }).catch(() => {
      if (this.snapAt !== 0) this.snapAt = 0;
      if (epoch === this.zoneEpoch && this.chunks.get(key) === e) e.pending = false;
    });
  }

  /** Drop least-recently-used chunks past the cache cap, freeing their
   *  backing stores eagerly (see releaseCanvas). */
  private evictOverCap(maxChunks: number = VIS_CFG.ground.maxChunks): void {
    while (this.chunks.size > maxChunks) {
      const oldest = this.chunks.keys().next().value;
      if (oldest === undefined) break;
      const old = this.chunks.get(oldest);
      if (old) dropChunkImg(old.img);
      this.chunks.delete(oldest);
    }
  }

  /** Did any repaint since `bakedV` touch this chunk's rect? Padded by one
   *  walk cell: the bake reads a one-cell ring PAST its border (rim edges,
   *  bevels, contact AO), so a repaint just outside — a melt on the far side
   *  of a chunk seam — must stale this side's cloud-lip too. Falls back to
   *  stale when the dirty ring has already dropped rects that new. */
  private chunkStale(wf: CellWalkField, bakedV: number, ox: number, oy: number, C: number): boolean {
    if (bakedV <= wf.dirtyFloodV) return true;
    const pad = wf.cell;
    for (const r of wf.dirty) {
      if (r.v <= bakedV) continue;
      if (r.x1 < ox - pad || r.x0 > ox + C + pad || r.y1 < oy - pad || r.y0 > oy + C + pad) continue;
      return true;
    }
    return false;
  }

  /** Did any baked bed/body CHANGE since `bakedB` touch this chunk's rect?
   *  (The rects already carry their full blend reach — no extra pad.) */
  private bedsTouched(bakedB: number, ox: number, oy: number, C: number): boolean {
    for (const r of this.bedsDirty) {
      if (r.rev <= bakedB) continue;
      if (r.x1 < ox || r.x0 > ox + C || r.y1 < oy || r.y0 > oy + C) continue;
      return true;
    }
    return false;
  }

  /** Gather (or re-gather when the doodad list changed) every kind whose
   *  blend bed and/or liquid body bakes with the floor, then DIFF the baked
   *  set against the last gather (object identity) and stale only what a
   *  change actually reaches. MARK, never clear: live chunks keep drawing
   *  their old bake and re-bake through the per-frame budget, so a mid-fight
   *  barrel pop costs a few staggered LOCAL rebakes — not one whole-screen
   *  hitch, and not (the count-keyed rev's failure) a whole-viewport
   *  staleness storm on every temp-ground tick. Bake-time consumers only —
   *  the gather itself re-runs only when (identity, length, rev) move. */
  private syncStaticGroups(world: World): void {
    const rev = world.doodadFamilyRev('ground-bake');
    if (this.staticArr === world.doodads && this.staticLen === world.doodads.length
      && this.staticRev === rev) return;
    this.staticArr = world.doodads;
    this.staticLen = world.doodads.length;
    this.staticRev = rev;
    const byKind = new Map<string, Doodad[]>();
    for (const d of world.doodads) {
      const def = DOODAD_VISUALS[d.kind];
      if (!def) continue;
      const blend = VIS_CFG.ground.bakeBlend && def.blend && !def.blend.live;
      const body = def.painter === 'liquid' && !liquidBodyIsLive(def);
      if (!blend && !body) continue;
      const arr = byKind.get(d.kind);
      if (arr) arr.push(d); else byKind.set(d.kind, [d]);
    }
    this.staticGroups = [];
    const next = new Map<Doodad, { kind: string; x0: number; y0: number; x1: number; y1: number }>();
    let flood = false;
    for (const [kind, list] of byKind) {
      const def = DOODAD_VISUALS[kind]!;
      let maxR = 0;
      for (const d of list) maxR = Math.max(maxR, d.radius);
      const blend = !!(VIS_CFG.ground.bakeBlend && def.blend && !def.blend.live);
      // pathBand strokes whole segments: a neighbour up to (rA+rB)·1.35 away
      // can reach into this chunk, so pad by the worst span, not just feather.
      // Blob pad 1.4·maxR covers melt crust plates spilling into the union.
      const pad = (blend ? def.blend!.feather : 0)
        + maxR * (def.blend?.mode === 'path' ? 3.7 : 1.4) + 8; // +8: rim/core grow
      const byChunk = new Map<number, Doodad[]>();
      const C = VIS_CFG.ground.chunk;
      for (let i = 0; i < list.length; i++) {
        const d = list[i];
        const reach = d.radius + pad;
        const x0 = d.pos.x - reach, y0 = d.pos.y - reach;
        const x1 = d.pos.x + reach, y1 = d.pos.y + reach;
        next.set(d, { kind, x0, y0, x1, y1 });
        const cx0 = Math.floor(x0 / C), cx1 = Math.floor(x1 / C);
        const cy0 = Math.floor(y0 / C), cy1 = Math.floor(y1 / C);
        for (let cy = cy0; cy <= cy1; cy++) {
          for (let cx = cx0; cx <= cx1; cx++) {
            const ck = groundChunkKey(cx, cy);
            let bucket = byChunk.get(ck);
            if (bucket) bucket.push(d);
            else byChunk.set(ck, [d]);
          }
        }
      }
      this.staticGroups.push({
        def, list, pad, blend,
        body: def.painter === 'liquid' && !liquidBodyIsLive(def),
        byChunk,
      });
    }
    this.staticGroups.sort((a, b) => (a.def.order ?? 50) - (b.def.order ?? 50));

    // First gather of a zone: nothing is baked yet — adopt without staling.
    if (!this.bedsPrimed) {
      this.bedsPrimed = true;
      this.prevBaked = next;
      return;
    }
    // THE DIFF: appeared, vanished, or reshaped since the last gather. A
    // 'path' blend kind floods instead — pathBand strokes whole CHAINS, so a
    // changed node redraws segments far beyond its own reach (runtime path
    // changes are rare; roads are generation-time).
    const changed: { x0: number; y0: number; x1: number; y1: number }[] = [];
    const mark = (kind: string, r: { x0: number; y0: number; x1: number; y1: number }): void => {
      if (DOODAD_VISUALS[kind]?.blend?.mode === 'path') {
        if (world.seamlessSurfaceActive) {
          // In seamless mode, mounting/unmounting a distant neighbor region adds/removes
          // road stamps 1,500+ px away. `r` is already padded by `feather + 3.7·maxR + 8`
          // (covering both adjacent segments in pathBand); expand slightly for middle-node
          // deletions instead of flooding and wiping every ground chunk on screen!
          changed.push({ x0: r.x0 - 96, y0: r.y0 - 96, x1: r.x1 + 96, y1: r.y1 + 96 });
        } else {
          flood = true;
        }
      } else {
        changed.push(r);
      }
    };
    for (const [d, r] of next) {
      const old = this.prevBaked.get(d);
      if (!old) { mark(r.kind, r); continue; }
      this.prevBaked.delete(d); // consumed — whatever remains has vanished
      if (old.kind !== r.kind || old.x0 !== r.x0 || old.y0 !== r.y0
        || old.x1 !== r.x1 || old.y1 !== r.y1) {
        mark(old.kind, old);
        mark(r.kind, r);
      }
    }
    for (const [, old] of this.prevBaked) mark(old.kind, old);
    this.prevBaked = next;
    if (!flood && !changed.length) return; // churn was all non-baked kinds — nothing stales
    this.bedsRev++;
    if (flood) {
      this.bedsFloodRev = this.bedsRev;
      this.bedsDirty.length = 0;
    } else {
      // Coalesce bulk dirty rects (e.g. background neighbor region mount/unmount
      // with 300+ blended doodads) into 512px spatial buckets so we never overflow
      // `bedsDirtyMax` into `bedsFloodRev` and stale visible chunks 1,500px away!
      let toPush = changed;
      if (changed.length > 16) {
        const bins = new Map<number, { x0: number; y0: number; x1: number; y1: number }>();
        for (let i = 0; i < changed.length; i++) {
          const r = changed[i];
          const bx = Math.floor((r.x0 + r.x1) * 0.5 / 512);
          const by = Math.floor((r.y0 + r.y1) * 0.5 / 512);
          const bk = (((bx + 16384) & 0x7fff) << 15) | ((by + 16384) & 0x7fff);
          const cur = bins.get(bk);
          if (cur) {
            if (r.x0 < cur.x0) cur.x0 = r.x0;
            if (r.y0 < cur.y0) cur.y0 = r.y0;
            if (r.x1 > cur.x1) cur.x1 = r.x1;
            if (r.y1 > cur.y1) cur.y1 = r.y1;
          } else {
            bins.set(bk, { x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1 });
          }
        }
        toPush = [...bins.values()];
      }
      for (const r of toPush) this.bedsDirty.push({ ...r, rev: this.bedsRev });
      while (this.bedsDirty.length > VIS_CFG.ground.bedsDirtyMax) {
        const dropped = this.bedsDirty.shift()!;
        this.bedsFloodRev = Math.max(this.bedsFloodRev, dropped.rev);
      }
    }
  }

  /** Bake one chunk. Pass `reuse` (the chunk's outgoing canvas) on a REBAKE:
   *  re-setting width resets the surface in place, so a continuously-melting
   *  floor re-bakes into the same backing store instead of churning a fresh
   *  ~0.8MB canvas per rebake through the allocator (the GC-hitch tax). */
  private readonly chunkSeatsScratch: RegionSeatRect[] = [];
  private readonly corridorSeatsScratch: RegionSeatRect[] = [];
  private coarseWeightsBuf = new Float64Array(0);

  /** Resolve per-chunk primary theme + canonical multi-theme list in seamless
   *  surface mode (16-sample grid catches domain-warped ecotones; canonical theme
   *  ordering guarantees adjacent chunks straddling a border never invert base/partner
   *  or swap noise seeds along 384px chunk seams!). */
  private resolveChunkThemes(world: World, ox: number, oy: number, C: number): {
    theme: ZoneTheme;
    seed: number;
    blend: { at: BlendSampler; theme: ZoneTheme } | null;
    multi: ZoneTheme[] | null;
    nearSeats: readonly RegionSeatRect[] | undefined;
  } {
    if ((!world.seamlessSurfaceActive && !world.hasClientSeamlessSurface) || !world.seamlessThemeWeightsAt) {
      return { theme: world.zone.theme, seed: this.seed, blend: this.blendFor(world), multi: null, nearSeats: undefined };
    }
    const halo = SEAMLESS_CFG.blendBandPx + 640;
    const near = world.seamlessSeatsNearRect
      ? world.seamlessSeatsNearRect(ox, oy, ox + C, oy + C, halo, this.chunkSeatsScratch)
      : null;
    const nearSeats = near && near.length > 0 ? near : undefined;
    const cxMid = ox + C * 0.5, cyMid = oy + C * 0.5;
    let chunkInsideSeat = false;
    if (nearSeats) {
      for (let i = 0; i < nearSeats.length; i++) {
        const s = nearSeats[i];
        if (cxMid >= s.originPx.x && cxMid <= s.originPx.x + s.w
          && cyMid >= s.originPx.y && cyMid <= s.originPx.y + s.h) {
          chunkInsideSeat = true;
          break;
        }
      }
    }
    // Chunks outside all region seats (inside a transitional borderland corridor)
    // gather local seats within an expanded 2400px corridor halo instead of passing
    // `undefined` (avoiding scanning all 200+ global world seats on every pixel!).
    const corridorNear = !chunkInsideSeat && world.seamlessSeatsNearRect
      ? world.seamlessSeatsNearRect(ox, oy, ox + C, oy + C, SEAMLESS_CFG.blendBandPx + 2400, this.corridorSeatsScratch)
      : null;
    const sampleSeats = chunkInsideSeat
      ? nearSeats
      : (corridorNear && corridorNear.length > 0 ? corridorNear : undefined);
    // Fast single-seat interior path: if only 1 seated region is within blend reach
    // (or the chunk sits strictly inside that seat's safe interior), skip all 16 samples!
    if (nearSeats && nearSeats.length === 1) {
      const s = nearSeats[0];
      const zDef = world.zoneMap[s.zoneId];
      const safeIn = SEAMLESS_CFG.blendBandPx * 0.5 + 195;
      if (!zDef?.blend && ox >= s.originPx.x + safeIn && ox + C <= s.originPx.x + s.w - safeIn
        && oy >= s.originPx.y + safeIn && oy + C <= s.originPx.y + s.h - safeIn) {
        const th = zDef?.theme ?? world.zone.theme;
        const ws = world.seamlessThemeWeightsAt(cxMid, cyMid, undefined, nearSeats);
        return { theme: th, seed: ws?.seed ?? this.seed, blend: null, multi: null, nearSeats };
      }
    }
    const byKey = new Map<string, ZoneTheme>();
    let seed = this.seed;
    const pad = 16;
    for (let iy = 0; iy <= 3; iy++) {
      const wy = oy - pad + (iy / 3) * (C + pad * 2);
      for (let ix = 0; ix <= 3; ix++) {
        const wx = ox - pad + (ix / 3) * (C + pad * 2);
        const ws = world.seamlessThemeWeightsAt(wx, wy, undefined, sampleSeats);
        if (!ws) continue;
        seed = ws.seed;
        for (let k = 0; k < ws.count; k++) {
          if (ws.weights[k] <= 0.002) continue;
          const th = ws.themes[k];
          const tk = themeMetaOf(th).key;
          if (!byKey.has(tk)) byKey.set(tk, th);
        }
      }
    }
    if (byKey.size <= 1) {
      const single = byKey.values().next().value ?? world.zone.theme;
      return { theme: single, seed, blend: null, multi: null, nearSeats: sampleSeats };
    }
    const sorted = [...byKey.entries()]
      .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
      .map(e => e[1]);
    return { theme: sorted[0], seed, blend: null, multi: sorted, nearSeats: sampleSeats };
  }

  private bake(world: World, wf: CellWalkField | null, cx: number, cy: number,
    reuse?: HTMLCanvasElement): HTMLCanvasElement {
    const bt0 = performance.now();
    VIS_TELEMETRY.groundBakes++;

    const CFG = VIS_CFG.ground;
    const C = CFG.chunk;
    const ox = cx * C, oy = cy * C; // world coords of the chunk origin
    const resolved = this.resolveChunkThemes(world, ox, oy, C);
    const theme = resolved.theme;
    const chunkSeed = resolved.seed;
    const c = reuse ?? acquireTileCanvas(C);
    if (c.width !== C || c.height !== C) { c.width = C; c.height = C; }
    const ctx = c.getContext('2d')!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    // --- Base + noise mottle: the floor stops being one flat rectangle. ---
    // The tone swing is HUE-PRESERVING: lightness moves, saturation gets a
    // small boost, hue drifts warm on the lit side / cool on the shaded side
    // — so the ground reads as MORE of the biome's color, never a greyscale
    // grain over it (mixing toward pure white/black desaturates; the first
    // draft did exactly that and every floor washed out to salt-and-pepper).
    // Value noise clusters near 0.5, so a contrast curve widens the hump.
    // Per-theme GROUND STYLE (ZoneTheme.ground) scales the features: a
    // desert rolls 2.5×-stretched dunes, a grove keeps the fine mottle.
    const gs = theme.ground ?? {};
    const strength = gs.strength ?? 1;
    const alphaCap = gs.alpha ?? CFG.mottleAlpha;
    const dark = mix(adjust(theme.floor, 8, 1.3, -0.075 * strength), theme.grid, 0.18);
    const light = adjust(theme.floor, -7, 1.22, 0.08 * strength);
    // BIAS: skew the noise toward the light end (>0.5) or the dark end
    // (<0.5) via a power curve — "less black, more flourish" is one number.
    const bias = clamp(gs.bias ?? 0.5, 0.08, 0.92);
    const biasExp = Math.log(1 - bias) / Math.log(0.5);
    // PALETTE: a multi-stop gradient the noise samples — full floor art
    // direction as data. Alpha rises toward the swatch ends so mid-noise
    // stays translucent and the base floor breathes through.
    const pal = gs.palette && gs.palette.length >= 2 ? gs.palette : null;
    // THE BLEND (engine/blend.ts): a blended zone samples BOTH themes' mottle
    // per cell and mixes by the weight field — the partner country's own
    // ground style (palette, grain scale, bias) reads at its end, the run
    // between them a true rasterized transition. Unblended zones (blend ==
    // null, the common case) skip every branch below.
    const blend = resolved.blend;
    const bTheme = blend?.theme;
    const bgs = bTheme?.ground ?? {};
    const bStrength = bgs.strength ?? 1;
    const bAlphaCap = bgs.alpha ?? CFG.mottleAlpha;
    const bDark = bTheme ? mix(adjust(bTheme.floor, 8, 1.3, -0.075 * bStrength), bTheme.grid, 0.18) : '';
    const bLight = bTheme ? adjust(bTheme.floor, -7, 1.22, 0.08 * bStrength) : '';
    const bBias = clamp(bgs.bias ?? 0.5, 0.08, 0.92);
    const bBiasExp = Math.log(1 - bBias) / Math.log(0.5);
    const bPal = bgs.palette && bgs.palette.length >= 2 ? bgs.palette : null;
    const samplePalRgb = (p: readonly number[], t0: number): void => {
      const t = t0 * (p.length - 1);
      const idx = Math.min(p.length - 2, Math.floor(t));
      const f = t - idx;
      const c0 = p[idx], c1 = p[idx + 1];
      palOutR = ((c0 >> 16) & 255) + (((c1 >> 16) & 255) - ((c0 >> 16) & 255)) * f;
      palOutG = ((c0 >> 8) & 255) + (((c1 >> 8) & 255) - ((c0 >> 8) & 255)) * f;
      palOutB = (c0 & 255) + ((c1 & 255) - (c0 & 255)) * f;
    };
    let palOutR = 0, palOutG = 0, palOutB = 0;
    const multi = resolved.multi;
    const cell = CFG.cell;
    type Disc = { x: number; y: number; r: number };
    const near = (pad: number, want: (k: string) => boolean): Disc[] => {
      const out: Disc[] = [];
      const halfC = C * 0.5;
      const cands = world.doodadsNear(ox + halfC, oy + halfC, halfC * Math.SQRT2 + pad + 48);
      for (let i = 0; i < cands.length; i++) {
        const d = cands[i];
        if (!want(d.kind)) continue;
        if (d.pos.x + d.radius + pad < ox || d.pos.x - d.radius - pad > ox + C
          || d.pos.y + d.radius + pad < oy || d.pos.y - d.radius - pad > oy + C) continue;
        out.push({ x: d.pos.x, y: d.pos.y, r: d.radius });
      }
      return out;
    };

    const { img: mottleImg, u32: mottleU32 } = getMottleBuffer(ctx, C);

    if (multi && multi.length >= 2 && world.seamlessThemeWeightsAt) {
      // --- SEAMLESS MULTI-THEME SYMMETRIC BAKE ---
      // Canonically ordered themes + per-theme deterministic noise salts ensure
      // bit-for-bit continuity across every 384px chunk seam AND smooth 2/3-biome
      // ecotonal blending!
      interface MultiSpec {
        th: ZoneTheme;
        key: string;
        floorR: number; floorG: number; floorB: number;
        darkR: number; darkG: number; darkB: number;
        lightR: number; lightG: number; lightB: number;
        gridR: number; gridG: number; gridB: number;
        palRgb: number[] | null;
        strength: number;
        alphaCap: number;
        biasExp: number;
        even: number;
        ns: number;
        nsx: number;
        mottleSeed: number;
        speckles: number;
        coastShift: number;
        coastReach: number;
        coastField: EdgeField | null;
        clearLift: number;
        clearReach: number;
        presenceReach: number;
        crownField: EdgeField | null;
      }
      const specs: MultiSpec[] = [];
      let maxSpeckles = 0;
      for (let k = 0; k < multi.length; k++) {
        const th = multi[k];
        const meta = themeMetaOf(th);
        const tgs = th.ground ?? {};
        const tStr = tgs.strength ?? 1;
        const tAlpha = tgs.alpha ?? CFG.mottleAlpha;
        const tDark = mix(adjust(th.floor, 8, 1.3, -0.075 * tStr), th.grid, 0.18);
        const tLight = adjust(th.floor, -7, 1.22, 0.08 * tStr);
        const tBias = clamp(tgs.bias ?? 0.5, 0.08, 0.92);
        const tBiasExp = Math.log(1 - tBias) / Math.log(0.5);
        const tPal = tgs.palette && tgs.palette.length >= 2 ? tgs.palette.map(parseHexRgb) : null;
        const fRgb = parseHexRgb(th.floor);
        const dRgb = parseHexRgb(tDark);
        const lRgb = parseHexRgb(tLight);
        const gRgb = parseHexRgb(th.grid);
        const tNs = CFG.noiseScale / (tgs.scale ?? 1);
        const tNsx = tNs / (tgs.stretchX ?? 1);
        const spk = Math.round(CFG.speckles * (tgs.speckles ?? 1));
        if (spk > maxSpeckles) maxSpeckles = spk;
        const tCoast = tPal ? tgs.coast : undefined;
        const tClear = tPal ? tgs.clearing : undefined;
        const cReach = tCoast?.reach ?? 90;
        const clReach = tClear?.reach ?? 130;
        const prReach = clReach * 2.2;
        const wKinds = tCoast?.kinds ?? ['water', 'deep_water'];
        const wDiscs = tCoast ? near(cReach, kd => wKinds.includes(kd)) : [];
        const crDiscs = tClear ? near(prReach, kd => !!DOODAD_VISUALS[kd]?.canopy) : [];
        specs.push({
          th,
          key: meta.key,
          floorR: (fRgb >> 16) & 255, floorG: (fRgb >> 8) & 255, floorB: fRgb & 255,
          darkR: (dRgb >> 16) & 255, darkG: (dRgb >> 8) & 255, darkB: dRgb & 255,
          lightR: (lRgb >> 16) & 255, lightG: (lRgb >> 8) & 255, lightB: lRgb & 255,
          gridR: (gRgb >> 16) & 255, gridG: (gRgb >> 8) & 255, gridB: gRgb & 255,
          palRgb: tPal,
          strength: tStr,
          alphaCap: tAlpha,
          biasExp: tBiasExp,
          even: clamp(tgs.evenness ?? 0, 0, 1),
          ns: tNs,
          nsx: tNsx,
          mottleSeed: chunkSeed + meta.salt,
          speckles: spk,
          coastShift: tCoast?.shift ?? 0,
          coastReach: cReach,
          coastField: wDiscs.length ? edgeDistanceField(wDiscs, ox, oy, C, cell, cReach) : null,
          clearLift: tClear?.lift ?? 0,
          clearReach: clReach,
          presenceReach: prReach,
          crownField: crDiscs.length ? edgeDistanceField(crDiscs, ox, oy, C, cell, prReach) : null,
        });
      }

      const wArr = new Float64Array(specs.length);
      let evalR = 0, evalG = 0, evalB = 0;
      const evalThemePixel = (sp: MultiSpec, gx: number, gy: number): void => {
        const nn = valueNoise((ox + gx) * sp.nsx, (oy + gy) * sp.ns, sp.mottleSeed);
        let n = clamp(0.5 + (nn - 0.5) * 2.6, 0, 1);
        if (sp.biasExp !== 1) n = 1 - Math.pow(1 - n, sp.biasExp);
        if (sp.coastField) {
          const de = edgeDistAt(sp.coastField, gx, gy);
          if (de < sp.coastReach) {
            n = clamp(n + sp.coastShift * (1 - Math.max(0, de) / sp.coastReach), 0, 1);
          }
        }
        if (sp.crownField) {
          const de = edgeDistAt(sp.crownField, gx, gy);
          const cover = de <= 0 ? 1 : de < sp.clearReach ? 1 - de / sp.clearReach : 0;
          const presence = de < sp.presenceReach ? 1 - de / sp.presenceReach : 0;
          const glow = presence * (1 - cover);
          if (glow > 0) n = clamp(n + sp.clearLift * glow, 0, 1);
        }
        let cr: number, cg: number, cb: number, a: number;
        if (sp.palRgb) {
          samplePalRgb(sp.palRgb, n);
          cr = palOutR; cg = palOutG; cb = palOutB;
          const shaped = 0.4 + 0.6 * Math.abs(n - 0.5) * 2;
          a = clamp(sp.alphaCap * sp.strength * (shaped + (1 - shaped) * sp.even), 0, 1);
        } else if (n < 0.5) {
          a = clamp(Math.min(1, (0.5 - n) * 2) * sp.alphaCap, 0, 1);
          cr = sp.darkR; cg = sp.darkG; cb = sp.darkB;
        } else {
          a = clamp(Math.min(1, (n - 0.5) * 2) * sp.alphaCap, 0, 1);
          cr = sp.lightR; cg = sp.lightG; cb = sp.lightB;
        }
        evalR = sp.floorR + (cr - sp.floorR) * a;
        evalG = sp.floorG + (cg - sp.floorG) * a;
        evalB = sp.floorB + (cb - sp.floorB) * a;
      };

      const nearSeats = resolved.nearSeats;
      const specCount = specs.length;
      const fillExactWeights = (wx: number, wy: number, dst: Float64Array, dstOff: number): void => {
        for (let k = 0; k < specCount; k++) dst[dstOff + k] = 0;
        const ws = world.seamlessThemeWeightsAt!(wx, wy, undefined, nearSeats);
        if (!ws || ws.count === 0) { dst[dstOff] = 1; return; }
        let matchedSum = 0;
        for (let j = 0; j < ws.count; j++) {
          const w = ws.weights[j];
          if (w <= 0) continue;
          const tk = themeMetaOf(ws.themes[j]).key;
          for (let k = 0; k < specCount; k++) {
            if (specs[k].key === tk) {
              dst[dstOff + k] += w;
              matchedSum += w;
              break;
            }
          }
        }
        if (matchedSum <= 0) dst[dstOff] = 1;
        else if (Math.abs(matchedSum - 1) > 1e-4) {
          const inv = 1 / matchedSum;
          for (let k = 0; k < specCount; k++) dst[dstOff + k] *= inv;
        }
      };

      // Pre-sample domain-warped theme weights on a chunk-boundary-aligned 17×17
      // coarse grid (24px steps for 384px chunks, 28px for 448px chunks) and
      // bilinearly interpolate per mottle cell & speckle — 14–16× fewer 6-octave
      // warp queries with bit-identical chunk-seam continuity and crisp full-res mottle!
      const GRID_N = 16;
      const GRID_V = GRID_N + 1;
      const stepPx = C / GRID_N;
      const invStep = GRID_N / C;
      const needLen = GRID_V * GRID_V * specCount;
      if (this.coarseWeightsBuf.length < needLen) {
        this.coarseWeightsBuf = new Float64Array(Math.max(needLen, 17 * 17 * 6));
      }
      const cGrid = this.coarseWeightsBuf;
      for (let vy = 0; vy < GRID_V; vy++) {
        const wy = oy + vy * stepPx;
        for (let vx = 0; vx < GRID_V; vx++) {
          fillExactWeights(ox + vx * stepPx, wy, cGrid, (vy * GRID_V + vx) * specCount);
        }
      }
      const fillWeights = (wx: number, wy: number): void => {
        const fx = clamp((wx - ox) * invStep, 0, GRID_N);
        const fy = clamp((wy - oy) * invStep, 0, GRID_N);
        const ix0 = Math.min(GRID_N - 1, fx | 0);
        const iy0 = Math.min(GRID_N - 1, fy | 0);
        const tx = fx - ix0;
        const ty = fy - iy0;
        const w00 = (1 - tx) * (1 - ty);
        const w10 = tx * (1 - ty);
        const w01 = (1 - tx) * ty;
        const w11 = tx * ty;
        const o00 = (iy0 * GRID_V + ix0) * specCount;
        const o10 = o00 + specCount;
        const o01 = o00 + GRID_V * specCount;
        const o11 = o01 + specCount;
        for (let k = 0; k < specCount; k++) {
          wArr[k] = cGrid[o00 + k] * w00 + cGrid[o10 + k] * w10 + cGrid[o01 + k] * w01 + cGrid[o11 + k] * w11;
        }
      };

      for (let gy = 0; gy < C; gy += cell) {
        for (let gx = 0; gx < C; gx += cell) {
          fillWeights(ox + gx + cell * 0.5, oy + gy + cell * 0.5);
          let rr = 0, gg = 0, bb = 0;
          for (let k = 0; k < specs.length; k++) {
            const w = wArr[k];
            if (w <= 0.002) continue;
            evalThemePixel(specs[k], gx, gy);
            rr += evalR * w;
            gg += evalG * w;
            bb += evalB * w;
          }
          stampMottleCell(mottleU32, C, gx, gy, cell, packOpaqueRgb(rr, gg, bb));
        }
      }
      ctx.putImageData(mottleImg, 0, 0);

      // World-consistent speckles: `(sx, sy, roll, pick)` depend ONLY on `(cx, cy, i, chunkSeed)`,
      // and `pick` selects from the canonical weight distribution so adjacent chunks never pop!
      for (let i = 0; i < maxSpeckles; i++) {
        const sx = hash01(cx * 31 + i, cy * 17, chunkSeed) * C;
        const sy = hash01(cx * 13, cy * 41 + i, chunkSeed + 7) * C;
        const roll = hash01(i, cx * 7 + cy * 3, chunkSeed + 13);
        const pick = hash01(i * 53, cx * 19 + cy * 7, chunkSeed + 91);
        fillWeights(ox + sx, oy + sy);
        let chosen = specs[0];
        let cum = 0;
        for (let k = 0; k < specs.length; k++) {
          cum += wArr[k];
          if (pick <= cum || k === specs.length - 1) { chosen = specs[k]; break; }
        }
        if (i >= chosen.speckles) continue;
        const th = chosen.th;
        ctx.globalAlpha = CFG.speckleAlpha;
        if (th.grass && roll < 0.4) {
          ctx.strokeStyle = th.grass;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(sx, sy + 2); ctx.lineTo(sx - 2, sy - 3);
          ctx.moveTo(sx, sy + 2); ctx.lineTo(sx + 2, sy - 4);
          ctx.stroke();
        } else if (th.lava && roll > 0.9) {
          ctx.fillStyle = shade(th.lava, 0.35);
          ctx.beginPath();
          ctx.arc(sx, sy, 1.6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const tone = roll > 0.65 ? shade(th.obstacle, 0.15) : mix(th.floor, th.obstacle, 0.5);
          ctx.fillStyle = tone;
          ctx.beginPath();
          ctx.ellipse(sx, sy, 1.5 + roll * 2.2, 1.1 + roll * 1.6, roll * 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    } else {
      const fRgb = parseHexRgb(theme.floor);
      const fR = (fRgb >> 16) & 255, fG = (fRgb >> 8) & 255, fB = fRgb & 255;
      const dRgb = parseHexRgb(dark);
      const darkR = (dRgb >> 16) & 255, darkG = (dRgb >> 8) & 255, darkB = dRgb & 255;
      const lRgb = parseHexRgb(light);
      const lightR = (lRgb >> 16) & 255, lightG = (lRgb >> 8) & 255, lightB = lRgb & 255;
      const palRgb = pal ? pal.map(parseHexRgb) : null;
      const even = clamp(gs.evenness ?? 0, 0, 1);

      const bfRgb = bTheme ? parseHexRgb(bTheme.floor) : 0;
      const bfR = (bfRgb >> 16) & 255, bfG = (bfRgb >> 8) & 255, bfB = bfRgb & 255;
      const bdRgb = bTheme ? parseHexRgb(bDark) : 0;
      const bDarkR = (bdRgb >> 16) & 255, bDarkG = (bdRgb >> 8) & 255, bDarkB = bdRgb & 255;
      const blRgb = bTheme ? parseHexRgb(bLight) : 0;
      const bLightR = (blRgb >> 16) & 255, bLightG = (blRgb >> 8) & 255, bLightB = blRgb & 255;
      const bPalRgb = bPal ? bPal.map(parseHexRgb) : null;
      const bEven = clamp(bgs.evenness ?? 0, 0, 1);

      const ns = CFG.noiseScale / (gs.scale ?? 1);
      const nsx = ns / (gs.stretchX ?? 1);
      const bNs = CFG.noiseScale / (bgs.scale ?? 1);
      const bNsx = bNs / (bgs.stretchX ?? 1);
      const mottleSeed = world.seamlessSurfaceActive ? chunkSeed + themeMetaOf(theme).salt : chunkSeed;
      const coast = pal ? gs.coast : undefined;
      const clearing = pal ? gs.clearing : undefined;
      const coastReach = coast?.reach ?? 90;
      const clearReach = clearing?.reach ?? 130;
      const waterKinds = coast?.kinds ?? ['water', 'deep_water'];
      const waterDiscs = coast ? near(coastReach, k => waterKinds.includes(k)) : [];
      const presenceReach = clearReach * 2.2;
      const crownDiscs = clearing
        ? near(presenceReach, k => !!DOODAD_VISUALS[k]?.canopy) : [];
      const coastField = waterDiscs.length
        ? edgeDistanceField(waterDiscs, ox, oy, C, cell, coastReach) : null;
      const crownField = crownDiscs.length
        ? edgeDistanceField(crownDiscs, ox, oy, C, cell, presenceReach) : null;
      for (let gy = 0; gy < C; gy += cell) {
        for (let gx = 0; gx < C; gx += cell) {
          const nn = valueNoise((ox + gx) * nsx, (oy + gy) * ns, mottleSeed);
          let n = clamp(0.5 + (nn - 0.5) * 2.6, 0, 1);
          if (biasExp !== 1) n = 1 - Math.pow(1 - n, biasExp);
          if (coast && coastField) {
            const de = edgeDistAt(coastField, gx, gy);
            if (de < coastReach) {
              const prox = 1 - Math.max(0, de) / coastReach;
              n = clamp(n + coast.shift * prox, 0, 1);
            }
          }
          if (clearing && crownField) {
            const de = edgeDistAt(crownField, gx, gy);
            const cover = de <= 0 ? 1 : de < clearReach ? 1 - de / clearReach : 0;
            const presence = de < presenceReach ? 1 - de / presenceReach : 0;
            const glow = presence * (1 - cover);
            if (glow > 0) n = clamp(n + clearing.lift * glow, 0, 1);
          }
          let cR: number, cG: number, cB: number, a: number;
          if (palRgb) {
            samplePalRgb(palRgb, n);
            cR = palOutR; cG = palOutG; cB = palOutB;
            const shaped = 0.4 + 0.6 * Math.abs(n - 0.5) * 2;
            a = clamp(alphaCap * strength * (shaped + (1 - shaped) * even), 0, 1);
          } else if (n < 0.5) {
            a = clamp(Math.min(1, (0.5 - n) * 2) * alphaCap, 0, 1);
            cR = darkR; cG = darkG; cB = darkB;
          } else {
            a = clamp(Math.min(1, (n - 0.5) * 2) * alphaCap, 0, 1);
            cR = lightR; cG = lightG; cB = lightB;
          }
          let bgR = fR, bgG = fG, bgB = fB;
          if (blend && bTheme) {
            const wb = clamp(blend.at(ox + gx, oy + gy), 0, 1);
            if (wb > 0.004) {
              bgR = fR + (bfR - fR) * wb;
              bgG = fG + (bfG - fG) * wb;
              bgB = fB + (bfB - fB) * wb;
              const nn2 = valueNoise((ox + gx) * bNsx, (oy + gy) * bNs, chunkSeed + 47);
              let n2 = clamp(0.5 + (nn2 - 0.5) * 2.6, 0, 1);
              if (bBiasExp !== 1) n2 = 1 - Math.pow(1 - n2, bBiasExp);
              let c2R: number, c2G: number, c2B: number, a2: number;
              if (bPalRgb) {
                samplePalRgb(bPalRgb, n2);
                c2R = palOutR; c2G = palOutG; c2B = palOutB;
                const shaped2 = 0.4 + 0.6 * Math.abs(n2 - 0.5) * 2;
                a2 = clamp(bAlphaCap * bStrength * (shaped2 + (1 - shaped2) * bEven), 0, 1);
              } else if (n2 < 0.5) {
                a2 = clamp(Math.min(1, (0.5 - n2) * 2) * bAlphaCap, 0, 1);
                c2R = bDarkR; c2G = bDarkG; c2B = bDarkB;
              } else {
                a2 = clamp(Math.min(1, (n2 - 0.5) * 2) * bAlphaCap, 0, 1);
                c2R = bLightR; c2G = bLightG; c2B = bLightB;
              }
              if (wb >= 1) {
                cR = c2R; cG = c2G; cB = c2B;
              } else {
                cR += (c2R - cR) * wb;
                cG += (c2G - cG) * wb;
                cB += (c2B - cB) * wb;
              }
              a = a + (a2 - a) * wb;
            }
          }
          const outR = bgR + (cR - bgR) * a;
          const outG = bgG + (cG - bgG) * a;
          const outB = bgB + (cB - bgB) * a;
          stampMottleCell(mottleU32, C, gx, gy, cell, packOpaqueRgb(outR, outG, outB));
        }
      }
      ctx.putImageData(mottleImg, 0, 0);
      ctx.globalAlpha = 1;

      const n = Math.round(CFG.speckles * (gs.speckles ?? 1));
      for (let i = 0; i < n; i++) {
        const sx = hash01(cx * 31 + i, cy * 17, chunkSeed) * C;
        const sy = hash01(cx * 13, cy * 41 + i, chunkSeed + 7) * C;
        const roll = hash01(i, cx * 7 + cy * 3, chunkSeed + 13);
        const th = blend && bTheme
          && hash01(i * 53, cx * 19 + cy * 7, chunkSeed + 91) < blend.at(ox + sx, oy + sy)
          ? bTheme : theme;
        ctx.globalAlpha = CFG.speckleAlpha;
        if (th.grass && roll < 0.4) {
          ctx.strokeStyle = th.grass;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(sx, sy + 2); ctx.lineTo(sx - 2, sy - 3);
          ctx.moveTo(sx, sy + 2); ctx.lineTo(sx + 2, sy - 4);
          ctx.stroke();
        } else if (th.lava && roll > 0.9) {
          ctx.fillStyle = shade(th.lava, 0.35);
          ctx.beginPath();
          ctx.arc(sx, sy, 1.6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const tone = roll > 0.65 ? shade(th.obstacle, 0.15) : mix(th.floor, th.obstacle, 0.5);
          ctx.fillStyle = tone;
          ctx.beginPath();
          ctx.ellipse(sx, sy, 1.5 + roll * 2.2, 1.1 + roll * 1.6, roll * 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }

    // --- STATIC DOODAD LAYERS: blend beds + liquid bodies ------------------
    // The soft rings that mesh ground kinds into the land (DoodadVisualDef
    // .blend) and the rim/core/inner union fills of liquid pools are both
    // static per zone — they bake with the floor instead of re-rasterizing
    // merged group silhouettes several times per frame (kinds opt back into
    // the live passes via blend.live / params.liveBody). Painted in
    // ascending kind order, exactly as the live pass layered them.
    if (this.staticGroups.length) {
      ctx.save();
      ctx.translate(-ox, -oy);
      const env = { ctx, theme, time: 0, world };
      const ck = groundChunkKey(cx, cy);
      for (let gi = 0; gi < this.staticGroups.length; gi++) {
        const g = this.staticGroups[gi];
        const sub = g.byChunk.get(ck);
        if (!sub || !sub.length) continue;
        const wholeChain = g.blend && g.def.blend!.mode === 'path' && !world.seamlessSurfaceActive;
        const firstTh = sub[0].regionTheme ?? theme;
        let uniformTh = true;
        for (let si = 1; si < sub.length; si++) {
          if ((sub[si].regionTheme ?? theme) !== firstTh) { uniformTh = false; break; }
        }
        if (uniformTh || wholeChain) {
          env.theme = firstTh;
          if (g.blend) paintBlendUnderlay(env, wholeChain ? g.list : sub, g.def);
          if (g.body) paintLiquidStatics(env, sub, g.def);
        } else {
          const isPathChain = !!(g.blend && g.def.blend!.mode === 'path');
          const byTh = new Map<ZoneTheme, Doodad[]>();
          for (let si = 0; si < sub.length; si++) {
            const d = sub[si];
            const th = d.regionTheme ?? theme;
            let bucket = byTh.get(th);
            if (!bucket) { bucket = []; byTh.set(th, bucket); }
            bucket.push(d);
            if (isPathChain && si + 1 < sub.length) {
              const next = sub[si + 1];
              const nextTh = next.regionTheme ?? theme;
              if (nextTh !== th
                && Math.hypot(next.pos.x - d.pos.x, next.pos.y - d.pos.y) <= (d.radius + next.radius) * 1.35) {
                bucket.push(next);
              }
            }
          }
          for (const [th, bucket] of byTh) {
            env.theme = th;
            if (g.blend) paintBlendUnderlay(env, bucket, g.def);
            if (g.body) paintLiquidStatics(env, bucket, g.def);
          }
        }
      }
      ctx.restore();
    }

    // --- STRUCTURE FLOORS: boards/cobble/flagstone under buildings --------
    // (vis/floors.ts) — townsfolk don't live in the mud. Painted over the
    // mottle, under the walk-grid walls, baked once like everything here.
    paintStructureFloors(ctx, world, ox, oy, C);

    // --- The reference grid, now a whisper. -------------------------------
    if (CFG.gridAlpha > 0) {
      ctx.globalAlpha = CFG.gridAlpha;
      ctx.lineWidth = 1;
      const step = CFG.gridStep;
      if (multi && multi.length >= 2 && world.seamlessThemeWeightsAt) {
        const nearSeats = resolved.nearSeats;
        const gridColorAt = (wx: number, wy: number): string => {
          const ws = world.seamlessThemeWeightsAt!(wx, wy, undefined, nearSeats);
          if (!ws || ws.count <= 1) return (ws?.themes[0] ?? theme).grid;
          let r = 0, g = 0, b = 0;
          for (let j = 0; j < ws.count; j++) {
            const w = ws.weights[j];
            if (w <= 0) continue;
            const c = parseHexRgb(ws.themes[j].grid);
            r += ((c >> 16) & 255) * w;
            g += ((c >> 8) & 255) * w;
            b += (c & 255) * w;
          }
          return formatRgb(r, g, b);
        };
        for (let x = Math.ceil(ox / step) * step; x <= ox + C; x += step) {
          ctx.strokeStyle = gridColorAt(x, oy + C * 0.5);
          ctx.beginPath();
          ctx.moveTo(x - ox, 0); ctx.lineTo(x - ox, C);
          ctx.stroke();
        }
        for (let y = Math.ceil(oy / step) * step; y <= oy + C; y += step) {
          ctx.strokeStyle = gridColorAt(ox + C * 0.5, y);
          ctx.beginPath();
          ctx.moveTo(0, y - oy); ctx.lineTo(C, y - oy);
          ctx.stroke();
        }
      } else {
        ctx.strokeStyle = theme.grid;
        ctx.beginPath();
        for (let x = Math.ceil(ox / step) * step; x <= ox + C; x += step) {
          ctx.moveTo(x - ox, 0); ctx.lineTo(x - ox, C);
        }
        for (let y = Math.ceil(oy / step) * step; y <= oy + C; y += step) {
          ctx.moveTo(0, y - oy); ctx.lineTo(C, y - oy);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // --- Walk-grid pass: static region visuals, walls, bevel + AO. --------
    if (wf) this.bakeRegions(ctx, world, wf, ox, oy, C, resolved);
    noteFrameBakeMs(performance.now() - bt0);
    return c;
  }

  /** Region cells inside (and one ring around) the chunk: static visuals fill
   *  over the mottle, walls take the themed fill with a lit/shaded bevel, and
   *  the floor picks up contact occlusion along wall edges — carved space. */
  private bakeRegions(ctx: CanvasRenderingContext2D, world: World,
    wf: CellWalkField, ox: number, oy: number, C: number,
    resolved: { theme: ZoneTheme; seed: number; blend: { at: BlendSampler; theme: ZoneTheme } | null; multi?: ZoneTheme[] | null; nearSeats?: readonly RegionSeatRect[] }): void {
    const CFG = VIS_CFG.ground;
    const theme = resolved.theme;
    const regSeed = resolved.seed;
    const multi = resolved.multi;
    const nearSeats = resolved.nearSeats;
    const lum = (hex: string): number => {
      const n = parseInt(hex.slice(1), 16);
      return (((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) / 255;
    };
    const guard = (wall: string, floor: string): string => {
      const gap = lum(wall) - lum(floor);
      if (Math.abs(gap) >= 0.09) return wall;
      return lum(floor) > 0.24 ? shade(wall, -0.35) : shade(wall, 0.3);
    };
    const wallFill = guard(theme.wall ?? theme.obstacle ?? '#07070b', theme.floor);
    const wallLit = shade(wallFill, 0.18);
    const wallDark = shade(wallFill, -0.3);
    const blend = resolved.blend;
    const bWallFill = blend ? guard(blend.theme.wall ?? blend.theme.obstacle ?? '#07070b', blend.theme.floor) : '';
    const bWallLit = blend ? shade(bWallFill, 0.18) : '';
    const bWallDark = blend ? shade(bWallFill, -0.3) : '';
    const multiWalls = multi && multi.length >= 2
      ? multi.map(th => {
        const f = guard(th.wall ?? th.obstacle ?? '#07070b', th.floor);
        return {
          key: themeMetaOf(th).key,
          fill: parseHexRgb(f),
          lit: parseHexRgb(shade(f, 0.18)),
          dark: parseHexRgb(shade(f, -0.3)),
        };
      })
      : null;
    /** The wall triple at a world position (mixed smoothly across multi-biome borders). */
    const wallAt = (wx: number, wy: number): { fill: string; lit: string; dark: string } => {
      if (multiWalls && world.seamlessThemeWeightsAt) {
        const ws = world.seamlessThemeWeightsAt(wx, wy, undefined, nearSeats);
        if (ws && ws.count >= 1) {
          let fr = 0, fg = 0, fb = 0, lr = 0, lg = 0, lb = 0, dr = 0, dg = 0, db = 0, sum = 0;
          for (let j = 0; j < ws.count; j++) {
            const w = ws.weights[j];
            if (w <= 0) continue;
            const tk = themeMetaOf(ws.themes[j]).key;
            for (let k = 0; k < multiWalls.length; k++) {
              if (multiWalls[k].key === tk) {
                const mw = multiWalls[k];
                fr += ((mw.fill >> 16) & 255) * w; fg += ((mw.fill >> 8) & 255) * w; fb += (mw.fill & 255) * w;
                lr += ((mw.lit >> 16) & 255) * w;  lg += ((mw.lit >> 8) & 255) * w;  lb += (mw.lit & 255) * w;
                dr += ((mw.dark >> 16) & 255) * w; dg += ((mw.dark >> 8) & 255) * w; db += (mw.dark & 255) * w;
                sum += w;
                break;
              }
            }
          }
          if (sum > 0) {
            const inv = 1 / sum;
            return {
              fill: formatRgb(fr * inv, fg * inv, fb * inv),
              lit: formatRgb(lr * inv, lg * inv, lb * inv),
              dark: formatRgb(dr * inv, dg * inv, db * inv),
            };
          }
        }
      }
      if (!blend) return { fill: wallFill, lit: wallLit, dark: wallDark };
      const wb = blend.at(wx, wy);
      if (wb <= 0.004) return { fill: wallFill, lit: wallLit, dark: wallDark };
      if (wb >= 0.996) return { fill: bWallFill, lit: bWallLit, dark: bWallDark };
      return {
        fill: mix(wallFill, bWallFill, wb),
        lit: mix(wallLit, bWallLit, wb),
        dark: mix(wallDark, bWallDark, wb),
      };
    };
    const cell = wf.cell;
    const bounded = wf.cols !== undefined && wf.rows !== undefined;
    const c0 = bounded ? Math.max(0, Math.floor(ox / cell) - 1) : Math.floor(ox / cell) - 1;
    const c1 = bounded ? Math.min(wf.cols! - 1, Math.floor((ox + C) / cell) + 1) : Math.floor((ox + C) / cell) + 1;
    const r0 = bounded ? Math.max(0, Math.floor(oy / cell) - 1) : Math.floor(oy / cell) - 1;
    const r1 = bounded ? Math.min(wf.rows! - 1, Math.floor((oy + C) / cell) + 1) : Math.floor((oy + C) / cell) + 1;
    const idAt = (gx: number, gy: number): string =>
      bounded && (gx < 0 || gy < 0 || gx >= wf.cols! || gy >= wf.rows!)
        ? 'wall' : wf.regionAt((gx + 0.5) * cell, (gy + 0.5) * cell);
    const isWall = (gx: number, gy: number): boolean => {
      const def = regionKind(idAt(gx, gy));
      return !def?.walkable && !def?.visual;
    };
    for (let gy = r0; gy <= r1; gy++) {
      for (let gx = c0; gx <= c1; gx++) {
        const id = idAt(gx, gy);
        if (id === 'ground') continue;
        const def = regionKind(id);
        const x = gx * cell - ox, y = gy * cell - oy;
        const vis = def?.visual;
        if (vis) {
          // WINDOW regions (RegionVisualSpec.window): PUNCH the cell clear —
          // erase base fill, mottle, speckle, beds, everything — so whatever
          // draws BENEATH the ground layer (the understory: the zone far
          // below a cloud shelf) shows through the hole. The rim edge below
          // still bakes: a torn cloud-lip around every gap.
          if (vis.window) {
            ctx.clearRect(x, y, cell + 0.6, cell + 0.6);
          } else if (!vis.animate) {
            // Static visuals bake; ANIMATED ones stay live (renderer overlay).
            ctx.globalAlpha = vis.alpha ?? 1;
            ctx.fillStyle = vis.fill;
            // THE BLOT BAKE (RegionVisualSpec.blot): boundary cells trade the
            // ruler-straight rim for seeded blobs + stain speckles, so the
            // patch sinks into the land instead of reading as a stamped plate.
            if (vis.blot) this.bakeBlot(ctx, x, y, cell, ox, oy, gx, gy, idAt, vis, id);
            else ctx.fillRect(x, y, cell + 0.6, cell + 0.6);
            ctx.globalAlpha = 1;
            // TEXTURE FLAGS ON VISUAL ROWS: masonry / foliage / eyes are
            // declared on RegionVisualSpec, but the bakes below only ran on
            // the theme-tinted (visual-less) wall branch — every coursed row
            // (drystone, ruin_wall, rampart, the durance…) silently baked
            // flat. Honor them here in the row's OWN tones (ramp derived
            // from vis.fill), under the boundary edge so the rim still wins.
            if (!def?.walkable) {
              const vDark = mix(vis.fill, '#000000', 0.42);
              const vLit = mix(vis.fill, '#ffffff', 0.34);
              if (vis.masonry) this.bakeMasonry(ctx, x, y, cell, ox, oy, vis.fill, vDark, vLit);
              if (vis.foliage) this.bakeFoliage(ctx, x, y, cell, ox, oy, vis.fill, vDark, vLit);
              if (vis.eyes) this.bakeWallEyes(ctx, x, y, cell, ox, oy, vis.fill, vDark, vLit);
            }
            // THE STEPPED WAY (RegionVisualSpec.steps): a FLOOR texture —
            // it bakes on walkable link rows too (ramps and spans are
            // floors), unlike the wall dressings above.
            if (vis.steps) this.bakeSteps(ctx, x, y, cell, ox, oy, gx, gy, idAt, vis, id);
          }
          // BOUNDARY EDGE (RegionVisualSpec.edge): a bright rim on every side
          // facing walkable ground, so a wall in its floor's own tones still
          // reads as a wall (the flesh biome taught us). Bakes even for
          // animated fills — the rim itself is static. CLIFF rows swap in
          // tier honesty: the rim paints only toward LOWER floors, and any
          // side meeting a floor of this row's own story (a ramp, a span,
          // the same bench) sits FLUSH — the way up reads hewn from the
          // rock, never pasted over it.
          if (vis.edge && !def?.walkable) {
            const ew = vis.edge.width ?? 4;
            const myTier = def?.tier ?? 0;
            const open = vis.cliff && myTier >= 1
              ? (nx: number, ny: number): boolean => {
                const nid = idAt(nx, ny);
                if (tierFloorAt(nid, myTier)) return false;   // flush: same story
                const el = tierElevOf(nid);
                return el !== null && el < myTier;            // rim toward lower floors only
              }
              : (nx: number, ny: number): boolean =>
                !!regionKind(idAt(nx, ny))?.walkable;
            ctx.fillStyle = vis.edge.color;
            ctx.globalAlpha = 0.9;
            if (open(gx, gy - 1)) ctx.fillRect(x, y, cell + 0.6, ew);
            if (open(gx, gy + 1)) ctx.fillRect(x, y + cell - ew, cell + 0.6, ew);
            if (open(gx - 1, gy)) ctx.fillRect(x, y, ew, cell + 0.6);
            if (open(gx + 1, gy)) ctx.fillRect(x + cell - ew, y, ew, cell + 0.6);
            ctx.globalAlpha = 1;
          }
          continue;
        }
        if (def?.walkable) continue;
        // Wall cell: themed fill + noise so long runs don't read as vinyl.
        const wt = wallAt(ox + x, oy + y);
        const wn = valueNoise((ox + x) * CFG.noiseScale * 1.6, (oy + y) * CFG.noiseScale * 1.6, regSeed + 31);
        ctx.fillStyle = wn > 0.5 ? wt.fill : mix(wt.fill, wt.dark, 0.5);
        ctx.fillRect(x, y, cell + 0.6, cell + 0.6);
        // STRUCTURE MASONRY (RegionVisualSpec.masonry): dressed-stone courses
        // in running bond — mortar seams, per-block tone, a chisel highlight
        // along each course — so a RAISED wall reads BUILT, never the same
        // rock as a cave face. World-coord aligned: the bond runs unbroken
        // across cells and chunk borders. A data flag, not an id compare.
        if (regionKind(id)?.visual?.masonry) {
          this.bakeMasonry(ctx, x, y, cell, ox, oy, wt.fill, wt.dark, wt.lit);
        }
        // ORGANIC FOLIAGE (RegionVisualSpec.foliage): a LIVING wall reads as
        // packed vegetation, never flat paint — seeded leaf clumps in the
        // wall's own shade ramp, sprig curls, a canopy-lit skew toward each
        // cell's top. World-coord keyed so the growth runs unbroken across
        // cells and chunk borders. A data flag, not an id compare — any
        // future organic wall (fungal, coral, flesh?) opts in with one word.
        if (regionKind(id)?.visual?.foliage) {
          this.bakeFoliage(ctx, x, y, cell, ox, oy, wt.fill, wt.dark, wt.lit);
        }
        // EYES IN THE WALL (RegionVisualSpec.eyes): the sockets bake here —
        // rim, sclera, lid crease in the wall's own ramp — and the live
        // wallEyes pass paints the seeking pupils over them (one geometry:
        // both halves derive from wallEyeSockets on grid indices alone).
        if (regionKind(id)?.visual?.eyes) {
          this.bakeWallEyes(ctx, x, y, cell, ox, oy, wt.fill, wt.dark, wt.lit);
        }
      }
    }
    // Bevel + AO in a second pass so fills never overpaint them.
    const bevel = Math.max(2, cell * 0.16);
    const aoDepth = cell * 0.7;
    for (let gy = r0; gy <= r1; gy++) {
      for (let gx = c0; gx <= c1; gx++) {
        if (!isWall(gx, gy)) continue;
        const x = gx * cell - ox, y = gy * cell - oy;
        const openN = !isWall(gx, gy - 1), openS = !isWall(gx, gy + 1);
        const openW = !isWall(gx - 1, gy), openE = !isWall(gx + 1, gy);
        // Lit top / shaded bottom edges of the wall block itself.
        const bt = wallAt(ox + x, oy + y);
        ctx.globalAlpha = CFG.bevelAlpha;
        if (openN) { ctx.fillStyle = bt.lit; ctx.fillRect(x, y, cell, bevel); }
        if (openW) { ctx.fillStyle = bt.lit; ctx.fillRect(x, y, bevel, cell); }
        if (openS) { ctx.fillStyle = bt.dark; ctx.fillRect(x, y + cell - bevel, cell, bevel); }
        if (openE) { ctx.fillStyle = bt.dark; ctx.fillRect(x + cell - bevel, y, bevel, cell); }
        ctx.globalAlpha = 1;
        // Contact occlusion bleeding onto the neighboring FLOOR (pre-baked alpha strips, zero CanvasGradient allocs).
        ctx.globalAlpha = CFG.aoAlpha;
        if (openS) ctx.drawImage(getAoStrip('s'), x, y + cell, cell, aoDepth);
        if (openN) ctx.drawImage(getAoStrip('n'), x, y - aoDepth, cell, aoDepth);
        if (openE) ctx.drawImage(getAoStrip('e'), x + cell, y, aoDepth, cell);
        if (openW) ctx.drawImage(getAoStrip('w'), x - aoDepth, y, aoDepth, cell);
        ctx.globalAlpha = 1;
      }
    }
    // THE CLIFF READ (RegionVisualSpec.cliff, third pass): elevated tier
    // rows cast an ELEVATION shadow onto every lower floor they rim — the
    // height read from below, scaled by the drop (a summit bench looms
    // deeper than a butte lip), the south throw longest (the bevel pass's
    // own light), plus a crevice seam hugging the boundary's foot. A pass
    // of its own so no later fill overpaints the throw. Opt-in per row —
    // covered layers (bored galleries, ducts) keep their faces unbroken.
    for (let gy = r0; gy <= r1; gy++) {
      for (let gx = c0; gx <= c1; gx++) {
        const id = idAt(gx, gy);
        const def = regionKind(id);
        const vis = def?.visual;
        if (!vis?.cliff || !def || def.walkable || def.tierLink || (def.tier ?? 0) < 1) continue;
        const myTier = def.tier!;
        const x = gx * cell - ox, y = gy * cell - oy;
        const dropAt = (nx: number, ny: number): number => {
          const nid = idAt(nx, ny);
          if (tierFloorAt(nid, myTier)) return 0;          // flush: same story
          const el = tierElevOf(nid);
          if (el === null || el >= myTier) return 0;       // wall or higher: no throw
          return myTier - el;
        };
        const cast = (drop: number, south: boolean, dir: 'n' | 's' | 'e' | 'w',
          fx: number, fy: number, fw: number, fh: number): void => {
          ctx.globalAlpha = Math.min(0.34, (0.14 + 0.06 * drop) * (south ? 1.3 : 1));
          ctx.drawImage(getAoStrip(dir), fx, fy, fw, fh);
        };
        const reachOf = (drop: number, south: boolean): number =>
          cell * (0.45 + 0.22 * Math.min(3, drop)) * (south ? 1.5 : 1);
        let d = dropAt(gx, gy + 1);
        if (d) { const rr = reachOf(d, true); cast(d, true, 's', x, y + cell, cell, rr); }
        d = dropAt(gx, gy - 1);
        if (d) { const rr = reachOf(d, false); cast(d, false, 'n', x, y - rr, cell, rr); }
        d = dropAt(gx + 1, gy);
        if (d) { const rr = reachOf(d, false); cast(d, false, 'e', x + cell, y, rr, cell); }
        d = dropAt(gx - 1, gy);
        if (d) { const rr = reachOf(d, false); cast(d, false, 'w', x - rr, y, rr, cell); }
        ctx.globalAlpha = 1;
        ctx.fillStyle = withAlpha('#000000', 0.3);
        if (dropAt(gx, gy + 1)) ctx.fillRect(x, y + cell, cell + 0.6, 1.4);
        if (dropAt(gx, gy - 1)) ctx.fillRect(x, y - 1.4, cell + 0.6, 1.4);
        if (dropAt(gx + 1, gy)) ctx.fillRect(x + cell, y, 1.4, cell + 0.6);
        if (dropAt(gx - 1, gy)) ctx.fillRect(x - 1.4, y, 1.4, cell + 0.6);
      }
    }
  }

  /** THE BLOT BAKE (RegionVisualSpec.blot): one cell of a walkable visual
   *  row whose patch should read SUNK INTO the land — the under-tier well
   *  mouths. Sides facing the row's own kind fill flush (the interior stays
   *  solid); sides facing other ground pull the fill back a rag's width and
   *  re-cover the line with seeded blobs that straddle it — sometimes poking
   *  past the true cell edge, sometimes letting the land peek through — plus
   *  a few low-alpha stain speckles thrown just beyond the rim (dressing,
   *  never floor). World-coord hashed: chunk-seam stable, deterministic,
   *  rng-free. The caller has already set fillStyle + globalAlpha. */
  private bakeBlot(ctx: CanvasRenderingContext2D, x: number, y: number,
    cell: number, ox: number, oy: number, gxi: number, gyi: number,
    idAt: (gx: number, gy: number) => string, vis: RegionVisualSpec, id: string): void {
    const same = (nx: number, ny: number): boolean => idAt(nx, ny) === id;
    const bN = !same(gxi, gyi - 1), bS = !same(gxi, gyi + 1);
    const bW = !same(gxi - 1, gyi), bE = !same(gxi + 1, gyi);
    const rag = cell * 0.18;
    // The solid core, pulled back only on boundary sides.
    const ix = x + (bW ? rag : 0), iy = y + (bN ? rag : 0);
    ctx.fillRect(ix, iy,
      cell + 0.6 - (bW ? rag : 0) - (bE ? rag : 0),
      cell + 0.6 - (bN ? rag : 0) - (bS ? rag : 0));
    if (!bN && !bS && !bW && !bE) return;
    const a = vis.alpha ?? 1;
    const wx = ox + x, wy = oy + y; // world-coord hash keys — seam-stable
    // Each boundary side: blobs straddle the pulled-back line, speckles
    // scatter just past the true edge. Axis form: for N/S the blobs walk X
    // at a hashed Y around the line (and mirrored for W/E).
    const sides: [number, number][] = [];
    if (bN) sides.push([0, -1]);
    if (bS) sides.push([0, 1]);
    if (bW) sides.push([-1, 0]);
    if (bE) sides.push([1, 0]);
    for (const [sdx, sdy] of sides) {
      const horiz = sdy !== 0; // N/S sides run horizontally
      // The line the core pulled back to, in local px along the cross axis.
      const line = sdy < 0 ? y + rag : sdy > 0 ? y + cell + 0.6 - rag
        : sdx < 0 ? x + rag : x + cell + 0.6 - rag;
      const edge = sdy < 0 ? y : sdy > 0 ? y + cell + 0.6
        : sdx < 0 ? x : x + cell + 0.6;
      const sk = sdx * 3 + sdy * 7; // side key folds into every hash
      for (let i = 0; i < 5; i++) {
        const t = ((i + 0.5) / 5 + (hash01(wx + i * 13, wy + sk, this.seed) - 0.5) * 0.15) * cell;
        const across = line + (edge - line) * (hash01(wx + i * 29, wy + sk + 1, this.seed) * 1.3 - 0.15);
        const r = cell * (0.11 + hash01(wx + i * 43, wy + sk + 2, this.seed) * 0.1);
        ctx.fillStyle = shade(vis.fill, (hash01(wx + i * 61, wy + sk + 3, this.seed) - 0.5) * 0.16);
        ctx.beginPath();
        ctx.arc(horiz ? x + t : across, horiz ? across : y + t, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = a * 0.42;
      for (let i = 0; i < 3; i++) {
        const t = ((i + 0.5) / 3 + (hash01(wx + i * 17, wy + sk + 4, this.seed) - 0.5) * 0.3) * cell;
        const out = edge + (sdx + sdy) * cell * (0.05 + hash01(wx + i * 23, wy + sk + 5, this.seed) * 0.18);
        const r = cell * (0.045 + hash01(wx + i * 31, wy + sk + 6, this.seed) * 0.06);
        ctx.fillStyle = shade(vis.fill, (hash01(wx + i * 37, wy + sk + 7, this.seed) - 0.5) * 0.1);
        ctx.beginPath();
        ctx.arc(horiz ? x + t : out, horiz ? out : y + t, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = a;
      ctx.fillStyle = vis.fill;
    }
  }

  /** THE STEPPED WAY (RegionVisualSpec.steps): one link/deck cell's carved
   *  treads, clipped to the cell. The ascent direction derives from the
   *  NEIGHBORING floors' tier elevations (uphill = toward higher stories);
   *  a flat run (a span deck) falls back to its own long axis, which turns
   *  the same flag into bridge PLANKS. Tread lines key on WORLD-projected
   *  distance so the stair climbs unbroken across cells and chunk seams;
   *  flank rails shade the sides the way is cut through (higher rock) and
   *  lip the sides it hangs over (open drops). Colors ramp from the row's
   *  own fill — the stair is the ground's stone, worked. */
  private bakeSteps(ctx: CanvasRenderingContext2D, x: number, y: number,
    cell: number, ox: number, oy: number, gxi: number, gyi: number,
    idAt: (gx: number, gy: number) => string, vis: RegionVisualSpec, id: string): void {
    const spacing = typeof vis.steps === 'object' && vis.steps.spacing ? vis.steps.spacing : 10;
    const riser = mix(vis.fill, '#000000', 0.42);
    const treadLit = mix(vis.fill, '#ffffff', 0.3);
    const rail = mix(vis.fill, '#000000', 0.52);
    const rk = regionKind(id);
    const myEl = rk?.tierLink
      ? (linkSpanOf(rk)[0] + linkSpanOf(rk)[1]) / 2
      : (tierElevOf(id) ?? 0);
    // ASCENT GRADIENT over two neighbor rings: floors above pull, floors
    // below push; walls and the way's own run say nothing.
    let vx = 0, vy = 0;
    for (let r = 1; r <= 2; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const nid = idAt(gxi + dx, gyi + dy);
          if (nid === id) continue;
          const el = tierElevOf(nid);
          if (el === null) continue;
          const dl = Math.hypot(dx, dy) || 1;
          const w = (el - myEl) / r;
          vx += (dx / dl) * w; vy += (dy / dl) * w;
        }
      }
    }
    let ux: number, uy: number; // the tread NORMAL (points uphill)
    const vlen = Math.hypot(vx, vy);
    if (vlen > 0.12) { ux = vx / vlen; uy = vy / vlen; }
    else {
      // FLAT WAY: principal axis of the same-kind run, folded to a
      // half-plane so opposite arms reinforce — treads lie ACROSS it.
      let ax = 0, ay = 0;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          if (!dx && !dy) continue;
          if (idAt(gxi + dx, gyi + dy) !== id) continue;
          const dl = Math.hypot(dx, dy);
          let sx = dx / dl, sy = dy / dl;
          if (sx < 0 || (sx === 0 && sy < 0)) { sx = -sx; sy = -sy; }
          ax += sx; ay += sy;
        }
      }
      const al = Math.hypot(ax, ay);
      if (al > 0.01) { ux = ax / al; uy = ay / al; } else { ux = 1; uy = 0; }
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, cell + 0.6, cell + 0.6);
    ctx.clip();
    // Tread pairs at world-aligned intervals along the ascent: a shadowed
    // riser lip with a lit tread edge just uphill of it.
    const wcx = ox + x + cell / 2, wcy = oy + y + cell / 2;
    const c0 = wcx * ux + wcy * uy;
    const half = cell * 1.5;
    const pxp = -uy, pyp = ux;
    const i0 = Math.floor((c0 - half) / spacing), i1 = Math.ceil((c0 + half) / spacing);
    for (let i = i0; i <= i1; i++) {
      const t = i * spacing + (hash01(i, 7, this.seed + 173) - 0.5) * spacing * 0.22;
      const px = (x + cell / 2) + (t - c0) * ux, py = (y + cell / 2) + (t - c0) * uy;
      ctx.strokeStyle = withAlpha(riser, 0.5);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(px - pxp * half, py - pyp * half);
      ctx.lineTo(px + pxp * half, py + pyp * half);
      ctx.stroke();
      ctx.strokeStyle = withAlpha(treadLit, 0.42);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px + ux * 1.7 - pxp * half, py + uy * 1.7 - pyp * half);
      ctx.lineTo(px + ux * 1.7 + pxp * half, py + uy * 1.7 + pyp * half);
      ctx.stroke();
    }
    // FLANK RAILS: the cut's walls and the causeway's lips.
    const sides: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [sdx, sdy] of sides) {
      const nid = idAt(gxi + sdx, gyi + sdy);
      if (nid === id) continue;
      const el = tierElevOf(nid);
      const throughRock = el === null || el > myEl + 0.4; // the rock the stair cuts through
      const overDrop = el !== null && el < myEl - 0.6;    // open air beside the way
      if (!throughRock && !overDrop) continue;
      ctx.fillStyle = throughRock ? withAlpha(rail, 0.5) : withAlpha(riser, 0.6);
      const rw = throughRock ? 3.2 : 2.2;
      if (sdx === 1) ctx.fillRect(x + cell - rw, y, rw, cell + 0.6);
      else if (sdx === -1) ctx.fillRect(x, y, rw, cell + 0.6);
      else if (sdy === 1) ctx.fillRect(x, y + cell - rw, cell + 0.6, rw);
      else ctx.fillRect(x, y, cell + 0.6, rw);
    }
    ctx.restore();
  }

  /** One rampart cell's dressed-stone coursework, clipped to the cell. Blocks
   *  key on WORLD course/column indices so the running bond survives every
   *  cell and chunk seam; tone jitters per block off the bake seed. */
  private bakeMasonry(ctx: CanvasRenderingContext2D, x: number, y: number,
    cell: number, ox: number, oy: number,
    fill: string, seam: string, lit: string): void {
    paintRegionMasonry(ctx, x, y, cell, ox, oy, fill, seam, lit, this.seed);
  }

  /** One organic wall cell's FOLIAGE dressing, clipped to the cell: layered
   *  leaf clumps (dark under, mid mass, lit crowns) + the odd sprig curl,
   *  every position/size/tone hashed off WORLD lattice indices so the
   *  growth reads as one continuous mass across cells and chunk seams.
   *  Baked per chunk like everything here — zero per-frame cost. */
  private bakeFoliage(ctx: CanvasRenderingContext2D, x: number, y: number,
    cell: number, ox: number, oy: number,
    fill: string, dark: string, lit: string): void {
    paintRegionFoliage(ctx, x, y, cell, ox, oy, fill, dark, lit, this.seed);
  }

  /** EYES IN THE WALL (RegionVisualSpec.eyes — the flesh country's watching
   *  shell): bake each cell's SOCKETS — a sunken rim, a rheumy sclera, a
   *  heavy lid crease — in the wall's own ramp. The pupils are NOT baked:
   *  the live wallEyes pass draws those seeking the hero, on the same
   *  wallEyeSockets geometry (grid-index seeded — never this.seed, or the
   *  live half could not agree). */
  private bakeWallEyes(ctx: CanvasRenderingContext2D, x: number, y: number,
    cell: number, ox: number, oy: number,
    fill: string, dark: string, lit: string): void {
    const wx = ox + x, wy = oy + y;
    const gx = Math.round(wx / cell), gy = Math.round(wy / cell);
    const sockets = wallEyeSockets(gx, gy, cell);
    if (!sockets.length) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, cell + 0.6, cell + 0.6);
    ctx.clip();
    for (const s of sockets) {
      const lx = s.x - ox, ly = s.y - oy;
      // The sunken rim: flesh folded back around the opening.
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = shade(dark, -0.22);
      ctx.beginPath();
      ctx.ellipse(lx, ly, s.r * 1.3, s.r * 1.12, 0, 0, Math.PI * 2);
      ctx.fill();
      // The rheumy white, dimmer than a body's eye — it lives in a wall.
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = '#c9bcae';
      ctx.beginPath();
      ctx.ellipse(lx, ly, s.r, s.r * 0.86, 0, 0, Math.PI * 2);
      ctx.fill();
      // The heavy lid crease over the top, in the wall's lit tone.
      ctx.globalAlpha = 0.7;
      ctx.strokeStyle = shade(lit, -0.05);
      ctx.lineWidth = Math.max(1, s.r * 0.22);
      ctx.beginPath();
      ctx.arc(lx, ly - s.r * 0.1, s.r * 1.05, Math.PI + 0.4, -0.4);
      ctx.stroke();
      // A vein or two feeding the socket from the mass.
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = shade(fill, 0.18);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(lx - s.r * 1.6, ly + s.r * 0.5);
      ctx.quadraticCurveTo(lx - s.r * 1.1, ly + s.r * 0.2, lx - s.r * 0.9, ly);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
}
