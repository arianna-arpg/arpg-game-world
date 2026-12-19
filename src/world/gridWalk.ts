// ---------------------------------------------------------------------------
// GRID WALK FIELD — the first concrete WalkField (see world/walk.ts): a coarse
// boolean walkable grid over a zone's w×h box. This is the Phase-2 foundation a
// non-convex layout (rooms+tunnels, maze, true islands) paints, and that the
// engine programs against through the WalkField interface — so a future navmesh
// can replace it with zero consumer churn (the "grid → navmesh later" path).
//
// ONE structure answers everything: collision (isWalkable / snapToWalkable),
// reachability for spawn placement (region labels), and AI pathing (a cached
// BFS distance-field → pathStep). Fully deterministic from the cells painted, so
// it reproduces across revisit/reload and replicates to co-op clients (pack/unpack).
// ---------------------------------------------------------------------------

import { vec, type Vec2 } from '../core/math';
import type { PathProfile, WalkField } from './walk';
import { regionKind, PATH_CFG } from './regions';

export const DEFAULT_CELL = 30;

/** Fixed-point scale for travel costs in the weighted flow field: a plain
 *  floor cell weighs PATH_SCALE; a priced kind weighs round(cost × scale),
 *  clamped into a byte (PATH_CFG.maxCost × 8 = 240). Kept small so Dial's
 *  bucket ring stays 256 wide. */
export const PATH_SCALE = 8;

/** Framework knobs for the grid's repaint + cache machinery — every collapse,
 *  terraform and door break rides these, so they live here as config, never
 *  as inline magic numbers. */
export const WALK_CFG = {
  /** Dirty-rect ring capacity. A living collapse can void a couple dozen
   *  cells in ONE tick (each its own rect) and a GC hitch makes the sim run
   *  catch-up ticks before the renderer next consumes the ring — at 64 the
   *  ring flooded routinely and every baked chunk went stale at once. */
  dirtyMax: 192,
  /** LRU slots for BFS distance fields (see distCache field doc). */
  distCacheMax: 96,
  /** STALE distance-field refreshes allowed per tick (beginFrame resets).
   *  A repaint no longer clears the path cache — fields go stale and
   *  re-shoot a few per tick, budgeted, while chasers keep steering on the
   *  slightly-stale field (stepToward reads the walkable mask LIVE, so
   *  nobody ever steps onto a freshly-voided cell). The old eager clear made
   *  every pathing monster re-run a full-grid BFS — with a fresh Int32Array
   *  each — EVERY tick for as long as ground kept melting: the aetherial
   *  ambient-melt GC-hitch lag. */
  distRefreshPerTick: 3,
  /** Hard staleness bound (ticks): a field the budget never reached refreshes
   *  anyway once this old, so a big herd's tail can't steer on ancient
   *  distances forever. Deterministic — tick-counted, never wall-clock. */
  distMaxStaleTicks: 30,
  /** LEDGE GRASP: the fraction of an actor's radius that must be WHOLLY past
   *  standing ground before the body reads unsupported (falls). At the edge
   *  of a cliff you grasp the lip — you haven't fallen until your entire
   *  bodily structure is in excess of the boundary. 1 = the full body must
   *  clear the lip; 0 = the old center-point precision. Every vertical
   *  fabric (collapse teeter, flux teeter, the boundary skyfall door) reads
   *  this one knob; specs may override per zone via `fall.grasp`. */
  ledgeGrasp: 0.9,
} as const;

/** The transferable form of a GridWalkField (co-op: ship region kinds, derive the
 *  walkable mask client-side). `kinds` is the byte→region-id table so a client maps
 *  the packed bytes identically regardless of its own registration order. */
export interface PackedWalk { cols: number; rows: number; cell: number; kinds: string[]; kbits: string; }

/** An opaque generation-only claim on the negative ground a recipe just painted.
 * Public array borrowing revokes it permanently; native paints consume touched
 * cells even when a paint writes the same kind. No public version is authority. */
export interface NativeGridGroundView {
  readonly token: object;
  readonly packed: PackedWalk;
  readonly mask: readonly number[];
  readonly owned: readonly number[];
}
export interface NativeGridGroundClaim {
  snapshot(): NativeGridGroundView | undefined;
  current(view: NativeGridGroundView): boolean;
  paintGround(view: NativeGridGroundView, cells: readonly number[], stillAdmitted: () => boolean): boolean;
  close(): void;
}
export interface NativeGridRecipePainter {
  paintRect(x0: number, y0: number, x1: number, y1: number): void;
  finish(): NativeGridGroundClaim;
}
interface NativeGridGroundState {
  active: boolean;
  epoch: number;
  readonly cols: number;
  readonly rows: number;
  readonly cell: number;
  byte: number;
  readonly region: string;
  painting: boolean;
  readonly owned: Uint8Array;
  readonly views: WeakMap<object, number>;
}

let nativePaints:Map<GridWalkField,Set<number>>|undefined;
export function beginNativeGridPaintReceipt(){const prior=nativePaints,rows=new Map<GridWalkField,Set<number>>();nativePaints=rows;let done=false;return Object.freeze({finish(){if(!done){if(nativePaints!==rows)throw Error('Native grid receipt nesting changed');nativePaints=prior;done=true;}return rows;}});}
export function inheritNativeGridPaintReceipt(from:GridWalkField,to:GridWalkField):void {if(!nativePaints)return;const next=new Set<number>();for(const i of nativePaints.get(from)??[]){const y=Math.floor(i/from.cols),x=i%from.cols;if(x<to.cols&&y<to.rows)next.add(y*to.cols+x);}nativePaints.set(to,next);}
function recordNativePaint(g:GridWalkField,a:number,b:number,c:number,d:number,circle?:{x:number;y:number;r2:number}){if(!nativePaints)return;let rows=nativePaints.get(g);if(!rows){rows=new Set();nativePaints.set(g,rows);}for(let y=c;y<=d;y++)for(let x=a;x<=b;x++){if(circle&&Math.pow((x+.5)*g.cell-circle.x,2)+Math.pow((y+.5)*g.cell-circle.y,2)>circle.r2)continue;rows.add(y*g.cols+x);}}
/** Temporary open-door topology restores the same cells; it creates no terrain owner. */
export function withoutNativeGridPaintReceipt<T>(run:()=>T):T {const prior=nativePaints;nativePaints=undefined;try{return run();}finally{nativePaints=prior;}}
const CARDINAL_DX = [1, -1, 0, 0] as const;
const CARDINAL_DY = [0, 0, 1, -1] as const;

const nativeInteriorGroundToken = Symbol('native interior initial ground');
const nativeGridImportToken = Symbol('native grid import');
const nativeInteriorGroundClaims = new WeakMap<GridWalkField, NativeGridGroundClaim>();

/** The only initial-ground allocator. The private constructor token attests
 * actual zero initialization before the grid can escape. It cannot claim an
 * existing grid or infer ownership from equal wall bytes/public version. */
export function createNativeInteriorGrid(w: number, h: number, cell = DEFAULT_CELL): {
  grid: GridWalkField; claim?: NativeGridGroundClaim;
} {
  const grid = new GridWalkField(w, h, cell, nativeInteriorGroundToken);
  const claim = nativeInteriorGroundClaims.get(grid);
  nativeInteriorGroundClaims.delete(grid);
  return { grid, claim };
}

export class GridWalkField implements WalkField {
  readonly cellOcclusion = true; // shared finite-grid / worldmass ray contract
  #mask: Uint8Array;
  #kind: Uint8Array;
  #arraysBorrowed = false;
  #groundImport = false;
  #recipeProducer: NativeGridGroundState | undefined;
  readonly #groundClaims = new Set<NativeGridGroundState>();
  readonly #maskBorrow = (): Uint8Array => this.#borrowArray(this.#mask);
  readonly #kindBorrow = (): Uint8Array => this.#borrowArray(this.#kind);
  readonly #kindListBorrow = (): string[] => this.#borrowArray(this.#kindList);

  #borrowArray<T extends Uint8Array | string[]>(value: T): T {
    this.#arraysBorrowed = true;
    for (const claim of this.#groundClaims) claim.active = false;
    this.#groundClaims.clear();
    return value;
  }

  #invalidateGround(a: number, b: number, c: number, d: number,
    circle?: { x: number; y: number; r2: number }): void {
    for (const claim of this.#groundClaims) {
      claim.epoch++;
      for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) {
        if (circle && ((x + .5) * this.cell - circle.x) ** 2
          + ((y + .5) * this.cell - circle.y) ** 2 > circle.r2) continue;
        claim.owned[y * this.cols + x] = 0;
      }
    }
  }

  #groundCurrent(claim: NativeGridGroundState): boolean {
    return claim.active && !this.#arraysBorrowed && !this.#groundImport
      && Object.getOwnPropertyDescriptor(this, 'cols')?.value === claim.cols
      && Object.getOwnPropertyDescriptor(this, 'rows')?.value === claim.rows
      && Object.getOwnPropertyDescriptor(this, 'cell')?.value === claim.cell
      && Object.getOwnPropertyDescriptor(this, 'mask')?.get === this.#maskBorrow
      && Object.getOwnPropertyDescriptor(this, 'kind')?.get === this.#kindBorrow
      && Object.getOwnPropertyDescriptor(this, 'kindList')?.get === this.#kindListBorrow;
  }

  /** The producer owns only cells its own completed paints actually wrote.
   * Merely finding an equal region never creates ownership. */
  beginNativeRecipeGround(region: string): NativeGridRecipePainter | undefined {
    return this.#beginNativeRecipeGround(region, false);
  }

  #beginNativeRecipeGround(region: string, initialized: boolean): NativeGridRecipePainter | undefined {
    if (this.#arraysBorrowed || this.#groundImport || this.#kind.length > 65536 || (region !== 'wall' && region !== 'briarwall')) return undefined;
    const claim: NativeGridGroundState = {
      active: true, painting: true, epoch: 0,
      cols: this.cols, rows: this.rows, cell: this.cell,
      region, byte: initialized ? 0 : -1, owned: new Uint8Array(this.#kind.length), views: new WeakMap(),
    };
    // Only the private constructor branch requests this, immediately after its
    // actual fresh wall-buffer allocations. Every later paint consumes cells.
    if (initialized) claim.owned.fill(1);
    this.#groundClaims.add(claim);
    const current = (view: NativeGridGroundView): boolean => this.#groundCurrent(claim)
      && claim.views.get(view) === claim.epoch;
    const close = (): void => { claim.active = false; this.#groundClaims.delete(claim); };
    const handle: NativeGridGroundClaim = Object.freeze({
      snapshot: (): NativeGridGroundView | undefined => {
        if (claim.painting || !this.#groundCurrent(claim)) { close(); return undefined; }
        let s = '';
        for (const b of this.#kind) s += String.fromCharCode(b);
        const token = Object.freeze({});
        const view: NativeGridGroundView = Object.freeze({ token, packed: {
          cols: this.cols, rows: this.rows, cell: this.cell,
          kinds: this.#kindList.slice(), kbits: btoa(s),
        }, mask: Array.from(this.#mask), owned: Array.from(claim.owned.keys()).filter(i => claim.owned[i] === 1) });
        claim.views.set(view, claim.epoch);
        return view;
      },
      current,
      paintGround: (view: NativeGridGroundView, cells: readonly number[], stillAdmitted: () => boolean): boolean => {
        const selected = [...new Set(cells)].sort((a, b) => a - b);
        const ground = this.#kindList.indexOf('ground');
        const walkable = regionKind('ground')?.walkable;
        if (ground < 0 || walkable !== true || !current(view) || !stillAdmitted()
          || selected.some(i => !Number.isSafeInteger(i) || i < 0 || i >= claim.owned.length
            || claim.owned[i] !== 1 || this.#kind[i] !== claim.byte || this.#mask[i] !== 0)) return false;
        claim.views.delete(view);
        // Selected native policy reads have ended. Each run consumes private
        // authority before painting; no external callback can renew that right.
        for (let k = 0; k < selected.length;) {
          if (!this.#groundCurrent(claim)) throw Error('Native recipe ground ownership changed during paint');
          const start = selected[k], y = Math.floor(start / this.cols);
          let end = start;
          while (++k < selected.length && selected[k] === end + 1
            && Math.floor(selected[k] / this.cols) === y) end++;
          const a = start % this.cols, b = end % this.cols;
          this.#invalidateGround(a, b, y, y);
          if (nativePaints) recordNativePaint(this, a, b, y, y);
          for (let i = start; i <= end; i++) { this.#kind[i] = ground; this.#mask[i] = 1; }
          const epoch = claim.epoch;
          this.pushDirty(a * this.cell, y * this.cell,
            (b + 1) * this.cell - .01, (y + 1) * this.cell - .01);
          if (!this.#groundCurrent(claim) || claim.epoch !== epoch || !stillAdmitted())
            throw Error('Native recipe ground ownership changed during paint');
        }
        return true;
      },
      close,
    });
    return Object.freeze({
      paintRect: (x0: number, y0: number, x1: number, y1: number): void => {
        if (!claim.painting) throw Error('Native recipe negative paint is sealed');
        // Ordinary paint semantics continue even if a selected callback has
        // revoked the claim. Revocation removes recovery rights, not effects.
        // A replaced selected method still runs, with no recipe authority.
        // The one-shot tag is consumed at the native method's entry, before
        // its first policy read: a callback's nested paint is never ours.
        const ownMethod = Object.getOwnPropertyDescriptor(this, 'fillRegion');
        const nativeMethod = Object.getOwnPropertyDescriptor(GridWalkField.prototype, 'fillRegion');
        if (ownMethod || Object.getPrototypeOf(this) !== GridWalkField.prototype
          || nativeMethod?.value !== nativeRecipeFillRegion) close();
        else this.#recipeProducer = claim;
        try { this.fillRegion(x0, y0, x1, y1, region); }
        finally { this.#recipeProducer = undefined; }
      },
      finish: (): NativeGridGroundClaim => { claim.painting = false; return handle; },
    });
  }

  readonly cols: number;
  readonly rows: number;
  readonly cell: number;
  /** 1 = walkable, 0 = blocked. A DERIVED CACHE of regionKind(kindOf(i)).walkable,
   *  so isWalkable/reachable/pathStep/BFS stay fast + unchanged. */
  readonly mask!: Uint8Array;
  /** Per-cell region-kind BYTE (Phase 3). 0 = the default 'wall'. Indexes kindList. */
  readonly kind!: Uint8Array;
  /** byte → region-kind id. Byte 0 is always 'wall' (the unpainted default), so an
   *  all-zero kind array = an all-blocked grid (byte-identical to Phase 2). */
  readonly kindList!: string[]; // Emitted undefined slot; the constructor redefines it in place.
  #kindList: string[] = ['wall'];
  /** Bumped on every region repaint (door breaks, terraforms) — cache-keying
   *  seam for anything that bakes the grid (the renderer's ground chunks). */
  version = 0;
  /** The WORLD-SPACE rects of recent repaints, each stamped with the version
   *  it produced — so a baker invalidates ONLY the chunks a repaint actually
   *  touched instead of rebaking every visible chunk the same frame (a
   *  growing fissure used to trigger exactly that stutter). A bounded ring:
   *  when it overflows, `dirtyFloodV` rises and anything baked at or before
   *  that version counts as stale (correct, just less precise). */
  readonly dirty: { x0: number; y0: number; x1: number; y1: number; v: number }[] = [];
  dirtyFloodV = 0;

  private pushDirty(x0: number, y0: number, x1: number, y1: number): void {
    this.version++;
    this.dirty.push({ x0: Math.min(x0, x1), y0: Math.min(y0, y1), x1: Math.max(x0, x1), y1: Math.max(y0, y1), v: this.version });
    if (this.dirty.length > WALK_CFG.dirtyMax) {
      const dropped = this.dirty.shift()!;
      this.dirtyFloodV = Math.max(this.dirtyFloodV, dropped.v);
    }
  }
  /** Connected-component label per cell (-1 = blocked / unlabeled). Lazy,
   *  version-stamped, recomputed IN PLACE — a repaint costs nothing until the
   *  next reachable() actually asks. */
  private region: Int32Array | null = null;
  private regionV = -1;
  /** LRU of BFS distance-fields keyed by target cell — so the common mix of the
   *  player cell + a few brain targets (caster strafe / assassin / commander) all
   *  stay warm in a frame instead of evicting each other (single-slot thrash).
   *  Sized for a FIELD's worth of wanderers: a big herd pathing to distinct
   *  targets under an 8-slot cache recomputed a full-grid BFS nearly every
   *  pathStep (~1.4ms × dozens of actors × every frame — the "Fields
   *  sometimes stutter" report). ~130KB per field on the largest grids.
   *  Entries are VERSION-STAMPED, refreshed in place under the per-tick
   *  budget (WALK_CFG.distRefreshPerTick — see beginFrame). */
  private distCache = new Map<number, { d: Int32Array; v: number; t: number; p: PathProfile | null }>();
  private mruDistKey = -1;
  /** One retired distance field kept for reuse — an eviction hands its array
   *  to the next miss instead of the GC. */
  private spareDist: Int32Array | null = null;
  /** TRAVEL PREFERENCE (the wayfaring fabric): per-profile cost tables, one
   *  byte per kindList entry (round(costOf × PATH_SCALE)), rebuilt when the
   *  kind table grows. `uniform` profiles (every walkable kind neutral) are
   *  collapsed onto the classic unweighted field — an interiors grid or a
   *  heedless mind pays nothing for any of this machinery. */
  private profTables = new Map<string, { t: Uint8Array; n: number; uniform: boolean }>();
  /** profile.key → stable per-grid id (≥1; 0 is the classic field), so a
   *  profiled distance field keys the SAME LRU as the classic ones. */
  private profIdx = new Map<string, number>();
  /** Dial's bucket ring, reused across weighted shots on this grid. */
  private dialRing: number[][] = [];
  /** Scratch typed BFS/flood queue shared by every recompute on this grid. */
  private bfsQueue: Int32Array | null = null;
  private supportLut: Uint8Array | null = null;
  private supportBuiltLen = 0;
  private kindDefLut: (ReturnType<typeof regionKind>)[] = [];
  private kindDefBuiltLen = 0;
  /** Tick counter + per-tick refresh budget (see beginFrame). Un-ticked
   *  grids (generation, headless QA) keep an infinite budget — every stale
   *  query refreshes immediately, the pre-budget behavior. */
  private tick = 0;
  private refreshesLeft = Infinity;

  /** ONE call per sim tick (the World's update makes it — the WalkField
   *  seam): resets the stale-field refresh budget and advances the staleness
   *  clock. Purely tick-counted, so the sim harness stays deterministic. */
  beginFrame(): void {
    this.tick++;
    this.refreshesLeft = WALK_CFG.distRefreshPerTick;
  }

  constructor(w: number, h: number, cell = DEFAULT_CELL, initialGround?: symbol) {
    this.#groundImport = initialGround === nativeGridImportToken;
    this.cell = cell;
    this.cols = Math.max(1, Math.ceil(w / cell));
    this.rows = Math.max(1, Math.ceil(h / cell));
    this.#mask = new Uint8Array(this.cols * this.rows);
    this.#kind = new Uint8Array(this.cols * this.rows); // all 0 = 'wall'
    try {
      // Mint before even the descriptor installer can observe this instance.
      // Ordinary construction performs no extra fill, dirty/version operation,
      // policy read or selected method dispatch.
      if (initialGround === nativeInteriorGroundToken) {
        const claim = this.#beginNativeRecipeGround('wall', true)?.finish();
        if (claim) nativeInteriorGroundClaims.set(this, claim);
      }
      Object.defineProperties(this, {
        mask: { enumerable: true, configurable: true, get: this.#maskBorrow },
        kind: { enumerable: true, configurable: true, get: this.#kindBorrow },
        kindList: { enumerable: true, configurable: true, get: this.#kindListBorrow },
      });
    } catch (error) {
      // A descriptor callback may observe this grid then fail. Retire all
      // private rights, retain its partial effects, and rethrow that same error.
      for (const claim of this.#groundClaims) claim.active = false;
      this.#groundClaims.clear();
      nativeInteriorGroundClaims.delete(this);
      this.#groundImport = false;
      throw error;
    }
  }

  /** Sweep granularity for swept collision (the WalkField contract). */
  get cellSize(): number { return this.cell; }

  /** byte for a region id (find-or-add to the per-grid table). */
  private kindByte(id: string): number {
    let b = this.#kindList.indexOf(id);
    if (b < 0) { b = this.#kindList.length; this.#kindList.push(id); }
    return b;
  }

  /** Resolve a profile's per-byte cost table on THIS grid (built lazily, rebuilt
   *  when the kind table has grown since). `uniform` = every walkable kind came
   *  back neutral — the caller collapses those onto the classic unweighted
   *  field, so hazard-free grids and heedless minds never pay for weighting. */
  private profileEntry(p: PathProfile): { idx: number; t: Uint8Array; uniform: boolean } {
    let e = this.profTables.get(p.key);
    if (!e || e.n !== this.#kindList.length) {
      const n = this.#kindList.length;
      const t = new Uint8Array(n);
      let uniform = true;
      for (let b = 0; b < n; b++) {
        const id = this.#kindList[b];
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

  private cx(x: number): number { return Math.min(this.cols - 1, Math.max(0, Math.floor(x / this.cell))); }
  private cy(y: number): number { return Math.min(this.rows - 1, Math.max(0, Math.floor(y / this.cell))); }
  private centerX(cx: number): number { return (cx + 0.5) * this.cell; }
  private centerY(cy: number): number { return (cy + 0.5) * this.cell; }
  private inGrid(cx: number, cy: number): boolean { return cx >= 0 && cy >= 0 && cx < this.cols && cy < this.rows; }

  // --- authoring (used by a layout generator) --------------------------------

  /** Paint a WORLD-space rectangle [x0,y0]-[x1,y1] with a REGION KIND. Sets the
   *  per-cell kind byte AND derives the walkable mask from that kind's policy — the
   *  Phase-3 primitive (void/deep_water/air_pocket/ground/wall are all kinds).
   *
   *  `quiet` is the BAKE-INERT contract (the flux fabric's steady churn): the
   *  caller promises the repaint cannot change a baked pixel — every kind it
   *  writes is a `window` visual with no edge — so the version still bumps
   *  (pathing + region labels stay honest) but NO dirty rect is pushed: floor
   *  chunks never stale and the dirty ring never floods under a drift of a
   *  dozen moving carriers. Never pass it for a repaint a bake can see. */
  fillRegion(x0: number, y0: number, x1: number, y1: number, id: string, quiet = false): void {
    const producer = this.#recipeProducer;
    this.#recipeProducer = undefined;
    this.#fillRegion(x0, y0, x1, y1, id, quiet, producer);
  }

  #fillRegion(x0: number, y0: number, x1: number, y1: number, id: string, quiet: boolean,
    producer?: NativeGridGroundState): void {
    const byte = this.kindByte(id);
    const walkable = regionKind(id)?.walkable ? 1 : 0;
    const a = this.cx(Math.min(x0, x1)), b = this.cx(Math.max(x0, x1));
    const c = this.cy(Math.min(y0, y1)), d = this.cy(Math.max(y0, y1));
    this.#invalidateGround(a,b,c,d);
    if(nativePaints)recordNativePaint(this,a,b,c,d);
    const own = producer && this.#groundCurrent(producer) && producer.painting
      && producer.region === id && this.#kindList[byte] === id && walkable === 0 ? producer : undefined;
    for (let cy = c; cy <= d; cy++) for (let cx = a; cx <= b; cx++) {
      const i = cy * this.cols + cx;
      this.#kind[i] = byte; this.#mask[i] = walkable;
      if (own) {
        own.byte = byte;
        own.owned[i] = 1;
      }
    }
    if (quiet) { this.version++; return; }
    // No eager cache clears: pushDirty's version bump lazily stales the
    // region labels and distance fields (they refresh in place, budgeted).
    this.pushDirty(x0, y0, x1, y1);
  }

  /** Paint walkable ('ground') or blocked ('wall') — the Phase-2 wrapper over
   *  fillRegion, so existing generators (rooms/islands) are byte-identical. */
  fillRect(x0: number, y0: number, x1: number, y1: number, walkable = true): void {
    this.fillRegion(x0, y0, x1, y1, walkable ? 'ground' : 'wall');
  }

  /** Paint a WORLD-space DISC of cells with a region kind — organic chambers (the
   *  flesh layout) instead of rectangles. Cell centers within `r` of (cx,cy) flip. */
  fillDisc(cx: number, cy: number, r: number, id: string): void {
    const byte = this.kindByte(id);
    const walkable = regionKind(id)?.walkable ? 1 : 0;
    const a = this.cx(cx - r), b = this.cx(cx + r), c = this.cy(cy - r), d = this.cy(cy + r);
    const r2 = r * r;
    this.#invalidateGround(a,b,c,d,{x:cx,y:cy,r2});
    if(nativePaints)recordNativePaint(this,a,b,c,d,{x:cx,y:cy,r2});
    for (let gy = c; gy <= d; gy++) for (let gx = a; gx <= b; gx++) {
      const px = (gx + 0.5) * this.cell - cx, py = (gy + 0.5) * this.cell - cy;
      if (px * px + py * py > r2) continue;
      const i = gy * this.cols + gx;
      this.#kind[i] = byte; this.#mask[i] = walkable;
    }
    this.pushDirty(cx - r, cy - r, cx + r, cy + r);
  }

  /** Paint a WORLD-space thick line (corridor) walkable, `halfW` to each side. */
  carveCorridor(ax: number, ay: number, bx: number, by: number, halfW: number): void {
    const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (this.cell * 0.5)));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
      this.fillRect(x - halfW, y - halfW, x + halfW, y + halfW, true);
    }
  }

  /** Count of walkable cells (sanity / density). */
  walkableCount(): number { let n = 0; for (const v of this.#mask) if (v) n++; return n; }

  // --- WalkField interface ---------------------------------------------------

  isWalkable(x: number, y: number): boolean {
    const cx = Math.floor(x / this.cell), cy = Math.floor(y / this.cell);
    if (!this.inGrid(cx, cy)) return false;
    return this.#mask[cy * this.cols + cx] === 1;
  }

  /** The region-kind id painted at a world point ('wall' for the unpainted
   *  default; undefined off-grid). The public READ the private kindByte
   *  writers imply — gen passes that must tell SOLID stone from a fall
   *  region finally have the word (a boulder caroms off a wall; it rolls
   *  OFF a gorge lip). */
  kindAt(x: number, y: number): string | undefined {
    const cx = Math.floor(x / this.cell), cy = Math.floor(y / this.cell);
    if (!this.inGrid(cx, cy)) return undefined;
    return this.#kindList[this.#kind[cy * this.cols + cx]] ?? 'wall';
  }

  /** LEDGE GRASP (WALK_CFG.ledgeGrasp): is any part of a body disc still on
   *  something that HOLDS it? Support means "not over open void" — walkable
   *  ground or a blocking mass both count (a wall you're pressed into is not
   *  sky); only void-like region cells (!walkable && !blocks — cloud_void,
   *  flux_void) give nothing to grasp. r<=0 degrades to the center-point
   *  test; an off-grid center defers to the arena bounds clamp (true). */
  supportedAt(x: number, y: number, r: number): boolean {
    if (r <= 0) return this.isWalkable(x, y);
    const ccx = Math.floor(x / this.cell), ccy = Math.floor(y / this.cell);
    if (!this.inGrid(ccx, ccy)) return true;
    let lut: Uint8Array | null = null;
    if (!this.#arraysBorrowed && this.#kindList.length <= 256) {
      lut = this.supportLut;
      if (!lut || this.supportBuiltLen !== this.#kindList.length) {
        lut ??= (this.supportLut = new Uint8Array(256));
        for (let b = this.supportBuiltLen; b < this.#kindList.length; b++) {
          const rk = regionKind(this.#kindList[b]);
          lut[b] = rk && !rk.walkable && !rk.blocks ? 0 : 1;
        }
        this.supportBuiltLen = this.#kindList.length;
      }
    }
    const gx0 = Math.max(0, Math.floor((x - r) / this.cell));
    const gx1 = Math.min(this.cols - 1, Math.floor((x + r) / this.cell));
    const gy0 = Math.max(0, Math.floor((y - r) / this.cell));
    const gy1 = Math.min(this.rows - 1, Math.floor((y + r) / this.cell));
    const r2 = r * r;
    for (let gy = gy0; gy <= gy1; gy++) {
      const rowOff = gy * this.cols;
      const cellY0 = gy * this.cell, cellY1 = cellY0 + this.cell;
      const ny = Math.max(cellY0, Math.min(y, cellY1));
      const dy = ny - y;
      const dy2 = dy * dy;
      if (dy2 > r2) continue;
      for (let gx = gx0; gx <= gx1; gx++) {
        const kb = this.#kind[rowOff + gx];
        if (lut) {
          if (lut[kb] === 0) continue; // void: nothing to hold
        } else {
          const rk = regionKind(this.#kindList[kb]);
          if (rk && !rk.walkable && !rk.blocks) continue;
        }
        // Disc-vs-cell overlap: nearest point of the cell rect to the center.
        const cellX0 = gx * this.cell;
        const nx = Math.max(cellX0, Math.min(x, cellX0 + this.cell));
        const dx = nx - x;
        if (dx * dx + dy2 <= r2) return true;
      }
    }
    return false;
  }

  /** The REGION KIND id at a point (Phase 3) — 'wall' out of bounds. The engine's
   *  collision policy + per-frame region effects ask THIS, not a bare bool. */
  regionAt(x: number, y: number): string {
    const cx = Math.floor(x / this.cell), cy = Math.floor(y / this.cell);
    if (!this.inGrid(cx, cy)) return 'wall';
    return this.#kindList[this.#kind[cy * this.cols + cx]] ?? 'wall';
  }

  /** Fast integer-cell region id lookup (avoids world-coord multiply/divide/floor in grid DDA). */
  cellKindIdAt(cx: number, cy: number): string {
    if (cx < 0 || cy < 0 || cx >= this.cols || cy >= this.rows) return 'wall';
    return this.#kindList[this.#kind[cy * this.cols + cx]] ?? 'wall';
  }

  /** Fast integer-cell RegionKind lookup backed by per-grid byte LUT when unborrowed. */
  cellKindDefAt(cx: number, cy: number): ReturnType<typeof regionKind> {
    if (cx < 0 || cy < 0 || cx >= this.cols || cy >= this.rows) return regionKind('wall');
    const kb = this.#kind[cy * this.cols + cx];
    if (!this.#arraysBorrowed) {
      const len = this.#kindList.length;
      if (this.kindDefBuiltLen !== len) {
        for (let b = this.kindDefBuiltLen; b < len; b++) {
          this.kindDefLut[b] = regionKind(this.#kindList[b] ?? 'wall');
        }
        this.kindDefBuiltLen = len;
      }
      return this.kindDefLut[kb];
    }
    return regionKind(this.#kindList[kb] ?? 'wall');
  }

  /** Nearest walkable point — a ring search outward from the point's cell,
   *  returning that cell's CENTER (a safe interior point). Falls back to the
   *  point itself if the grid is somehow empty. */
  snapToWalkable(p: Vec2): Vec2 {
    const sx = this.cx(p.x), sy = this.cy(p.y);
    if (this.#mask[sy * this.cols + sx] === 1) return vec(this.centerX(sx), this.centerY(sy));
    const maxR = Math.max(this.cols, this.rows);
    let best = -1, bestD = Infinity;
    for (let r = 1; r <= maxR; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; // ring only
          const cx = sx + dx, cy = sy + dy;
          if (!this.inGrid(cx, cy) || this.#mask[cy * this.cols + cx] !== 1) continue;
          const d = (this.centerX(cx) - p.x) ** 2 + (this.centerY(cy) - p.y) ** 2;
          if (d < bestD) { bestD = d; best = cy * this.cols + cx; }
        }
      }
      if (best >= 0) break; // first ring with a hit is nearest
    }
    if (best < 0) return vec(p.x, p.y);
    return vec(this.centerX(best % this.cols), this.centerY(Math.floor(best / this.cols)));
  }

  reachable(from: Vec2, to: Vec2): boolean {
    const reg = this.regions();
    const a = reg[this.cy(from.y) * this.cols + this.cx(from.x)];
    const b = reg[this.cy(to.y) * this.cols + this.cx(to.x)];
    return a >= 0 && a === b;
  }

  /** Straight-line walkability (the any-angle shortcut): half-cell march over
   *  the mask, start cell excused (you stand where you stand). Steering
   *  beelines while this holds and pays for a flow-field step only when the
   *  line actually crosses blocked cells. */
  lineWalkable(from: Vec2, to: Vec2): boolean {
    const dx = to.x - from.x, dy = to.y - from.y;
    const len = Math.hypot(dx, dy);
    const step = this.cell / 2;
    for (let s = step; s <= len; s += step) {
      if (!this.isWalkable(from.x + dx * (s / len), from.y + dy * (s / len))) return false;
    }
    return len <= 0 || this.isWalkable(to.x, to.y);
  }

  /** The any-angle shortcut, PRICED (the wayfaring fabric): the same half-cell
   *  march as lineWalkable, additionally refusing any cell the profile prices
   *  ABOVE plain floor — a beeline may cross roads (cheaper is fine) but never
   *  a hazard the flow field would have detoured. Start cell excused exactly
   *  like lineWalkable: you stand where you stand (an actor already IN the bog
   *  isn't thereby forbidden from walking out of it). */
  linePreferred(from: Vec2, to: Vec2, profile: PathProfile): boolean {
    const e = this.profileEntry(profile);
    if (e.uniform) return this.lineWalkable(from, to);
    const tab = e.t;
    const dx = to.x - from.x, dy = to.y - from.y;
    const len = Math.hypot(dx, dy);
    const step = this.cell / 2;
    for (let s = step; s <= len; s += step) {
      const u = s / len;
      const cx = Math.floor((from.x + dx * u) / this.cell), cy = Math.floor((from.y + dy * u) / this.cell);
      if (!this.inGrid(cx, cy)) return false;
      const i = cy * this.cols + cx;
      if (this.#mask[i] !== 1 || (tab[this.#kind[i]] || PATH_SCALE) > PATH_SCALE) return false;
    }
    if (len <= 0) return true;
    const tx = Math.floor(to.x / this.cell), ty = Math.floor(to.y / this.cell);
    if (!this.inGrid(tx, ty)) return false;
    const ti = ty * this.cols + tx;
    return this.#mask[ti] === 1 && (tab[this.#kind[ti]] || PATH_SCALE) <= PATH_SCALE;
  }

  /** One step from `from` toward `to` that respects walls — flow-field following.
   *  Returns the centre of the next cell along the shortest walkable path, `to`
   *  itself on the final approach, or null if unreachable (caller falls back to
   *  straight-line steering). 4-connected (no diagonal wall-leaks).
   *  With a non-uniform `profile` (the wayfaring fabric) the field is WEIGHTED
   *  by the asker's priced view of the ground — shortest becomes CHEAPEST, so a
   *  lava lake is detoured and a road is drifted onto; a uniform/omitted
   *  profile shares the classic unweighted field byte-for-byte. */
  pathStep(from: Vec2, to: Vec2, profile?: PathProfile): Vec2 | null {
    let prof: PathProfile | null = profile ?? null;
    if (prof && this.profileEntry(prof).uniform) prof = null; // neutral view → the classic field
    const tCell = this.cy(to.y) * this.cols + this.cx(to.x);
    const fCell = this.cy(from.y) * this.cols + this.cx(from.x);
    if (this.#mask[tCell] !== 1) {
      const s = this.snapToWalkable(to); // target off-mesh → aim at nearest walkable
      const sc = this.cy(s.y) * this.cols + this.cx(s.x);
      if (this.#mask[sc] !== 1) return null;
      return this.stepToward(fCell, sc, from, s, prof);
    }
    return this.stepToward(fCell, tCell, from, to, prof);
  }

  private stepToward(fCell: number, tCell: number, from: Vec2, to: Vec2, prof: PathProfile | null): Vec2 | null {
    if (fCell === tCell) return vec(to.x, to.y);
    const dist = this.distanceTo(tCell, prof);
    if (this.#mask[fCell] !== 1 || dist[fCell] < 0) return null; // actor off-mesh / unreachable
    // Adjacent (cell coords, not field units — weighted fields don't count in
    // steps) → walk straight in.
    const cx = fCell % this.cols, cy = Math.floor(fCell / this.cols);
    const tx = tCell % this.cols, ty = Math.floor(tCell / this.cols);
    if (Math.abs(cx - tx) + Math.abs(cy - ty) <= 1) return vec(to.x, to.y);
    let bestC = -1, bestD = dist[fCell];
    for (let dir = 0; dir < 4; dir++) {
      const nx = cx + CARDINAL_DX[dir], ny = cy + CARDINAL_DY[dir];
      if (!this.inGrid(nx, ny)) continue;
      const nc = ny * this.cols + nx;
      if (this.#mask[nc] !== 1 || dist[nc] < 0) continue;
      if (dist[nc] < bestD) { bestD = dist[nc]; bestC = nc; }
    }
    if (bestC < 0) return vec(to.x, to.y);
    return vec(this.centerX(bestC % this.cols), this.centerY(Math.floor(bestC / this.cols)));
  }

  /** Distance-field to a target cell, LRU-cached (all chasers of one target
   *  share its field; a few distinct targets coexist without evicting each other).
   *  A stale hit (the grid repainted since it shot) refreshes IN PLACE under the
   *  per-tick budget — else it serves as-is: stepToward reads the walkable mask
   *  live, so a stale field can misroute a step or two, never step onto void.
   *  A non-null `prof` shoots Dial's WEIGHTED field under its cost table and
   *  keys the same LRU at its own slot (profIdx), refreshing with the same
   *  budget — chasers of one target with the same priced view all share one
   *  field, exactly like the classic case. */
  private distanceTo(tCell: number, prof: PathProfile | null): Int32Array {
    const key = prof ? this.profileEntry(prof).idx * this.cols * this.rows + tCell : tCell;
    const hit = this.distCache.get(key);
    if (hit) {
      if (key !== this.mruDistKey) {
        this.distCache.delete(key); this.distCache.set(key, hit); // refresh LRU
        this.mruDistKey = key;
      }
      if (hit.v !== this.version
        && (this.refreshesLeft > 0 || this.tick - hit.t >= WALK_CFG.distMaxStaleTicks)) {
        this.refreshesLeft--;
        if (hit.p) this.dialInto(hit.d, tCell, this.profileEntry(hit.p).t);
        else this.bfsInto(hit.d, tCell);
        hit.v = this.version; hit.t = this.tick;
      }
      return hit.d;
    }
    // A genuinely new target always shoots (serving nothing isn't an option);
    // the array comes from the last eviction when one is waiting.
    const d = this.spareDist ?? new Int32Array(this.cols * this.rows);
    this.spareDist = null;
    if (prof) this.dialInto(d, tCell, this.profileEntry(prof).t);
    else this.bfsInto(d, tCell);
    this.distCache.set(key, { d, v: this.version, t: this.tick, p: prof });
    this.mruDistKey = key;
    if (this.distCache.size > WALK_CFG.distCacheMax) {
      const oldest = this.distCache.keys().next().value as number; // evict oldest
      const old = this.distCache.get(oldest);
      this.distCache.delete(oldest);
      if (old) this.spareDist = old.d;
    }
    return d;
  }

  /** Shoot a WEIGHTED distance field from `tCell` into `d` under a per-byte
   *  cost table — Dial's algorithm (a 256-bucket ring over the byte weights):
   *  strictly nondecreasing pops, FIFO within a bucket, so the field is as
   *  deterministic as the BFS it generalizes. A cell's weight prices ENTERING
   *  it; unreachable stays -1. Superseded ring entries are skipped by the
   *  d[c] === dist check (the lazy-decrease idiom). */
  private dialInto(d: Int32Array, tCell: number, tab: Uint8Array): void {
    d.fill(-1);
    const W = 256; // ring size = max byte weight + 1 (Dial's invariant)
    const ring = this.dialRing;
    for (let i = ring.length; i < W; i++) ring.push([]);
    for (let i = 0; i < W; i++) ring[i].length = 0;
    d[tCell] = 0;
    ring[0].push(tCell);
    let pending = 1;
    let cur = 0;
    while (pending > 0) {
      const b = ring[cur % W];
      if (b.length === 0) { cur++; continue; }
      for (let head = 0; head < b.length; head++) {
        const c = b[head];
        pending--;
        if (d[c] !== cur) continue; // superseded by a cheaper relax since push
        const cx = c % this.cols, cy = (c / this.cols) | 0;
        for (let dir = 0; dir < 4; dir++) {
          const nx = cx + CARDINAL_DX[dir], ny = cy + CARDINAL_DY[dir];
          if (nx < 0 || ny < 0 || nx >= this.cols || ny >= this.rows) continue;
          const nc = ny * this.cols + nx;
          if (this.#mask[nc] !== 1) continue;
          const nd = cur + (tab[this.#kind[nc]] || PATH_SCALE);
          if (d[nc] >= 0 && d[nc] <= nd) continue;
          d[nc] = nd;
          ring[nd % W].push(nc);
          pending++;
        }
      }
      b.length = 0;
      cur++;
    }
  }

  /** Shoot a BFS distance field from `tCell` into `d` (reused storage). */
  private bfsInto(d: Int32Array, tCell: number): void {
    d.fill(-1);
    d[tCell] = 0;
    const n = this.cols * this.rows;
    const q = this.bfsQueue && this.bfsQueue.length >= n ? this.bfsQueue : (this.bfsQueue = new Int32Array(n));
    const cols = this.cols, rows = this.rows;
    const mask = this.#mask;
    let tail = 0;
    q[tail++] = tCell;
    for (let head = 0; head < tail; head++) {
      const c = q[head], cx = c % cols, cy = (c / cols) | 0, nd = d[c] + 1;
      for (let dir = 0; dir < 4; dir++) {
        const nx = cx + CARDINAL_DX[dir], ny = cy + CARDINAL_DY[dir];
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        const nc = ny * cols + nx;
        if (mask[nc] !== 1 || d[nc] >= 0) continue;
        d[nc] = nd; q[tail++] = nc;
      }
    }
  }

  /** Connected-component labels (flood-fill), version-stamped and recomputed
   *  in place — reachable() stays exact through every repaint, without the
   *  old alloc-per-repaint churn. */
  private regions(): Int32Array {
    if (this.region && this.regionV === this.version) return this.region;
    const n = this.cols * this.rows;
    const reg = this.region ?? (this.region = new Int32Array(n));
    reg.fill(-1);
    let label = 0;
    const q = this.bfsQueue && this.bfsQueue.length >= n ? this.bfsQueue : (this.bfsQueue = new Int32Array(n));
    const cols = this.cols, rows = this.rows;
    const mask = this.#mask;
    for (let start = 0; start < n; start++) {
      if (mask[start] !== 1 || reg[start] >= 0) continue;
      let tail = 0;
      q[tail++] = start; reg[start] = label;
      for (let head = 0; head < tail; head++) {
        const c = q[head], cx = c % cols, cy = (c / cols) | 0;
        for (let dir = 0; dir < 4; dir++) {
          const nx = cx + CARDINAL_DX[dir], ny = cy + CARDINAL_DY[dir];
          if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
          const nc = ny * cols + nx;
          if (mask[nc] !== 1 || reg[nc] >= 0) continue;
          reg[nc] = label; q[tail++] = nc;
        }
      }
      label++;
    }
    this.regionV = this.version;
    return reg;
  }

  // --- serialization (co-op: ship region kinds; derive the mask client-side) ---

  /** Pack to a transferable form: the byte→id table + the per-cell kind bytes. The
   *  walkable mask is DERIVED on unpack, so kinds are the single source of truth. */
  pack(): PackedWalk {
    let s = '';
    for (const b of this.#kind) s += String.fromCharCode(b);
    return { cols: this.cols, rows: this.rows, cell: this.cell, kinds: this.#kindList.slice(), kbits: btoa(s) };
  }

  static unpack(p: PackedWalk): GridWalkField {
    // The private token closes acquisition before the constructor's selected
    // installer can expose this instance, through every selected input/policy read.
    const g = new GridWalkField(p.cols * p.cell, p.rows * p.cell, p.cell, nativeGridImportToken);
    try {
      g.#kindList = p.kinds.slice();
      const s = atob(p.kbits);
      for (let i = 0; i < g.#kind.length; i++) {
        const b = s.charCodeAt(i) || 0;
        g.#kind[i] = b;
        g.#mask[i] = regionKind(g.#kindList[b])?.walkable ? 1 : 0;
      }
      return g;
    } finally {
      // Import is not a producer paint. Preserve completed writes and the first
      // native error, but leave no rights across this scope. Later real paints
      // may acquire their own cells unless a backing array actually escaped.
      for (const claim of g.#groundClaims) claim.active = false;
      g.#groundClaims.clear();
      g.#groundImport = false;
    }
  }
}

const nativeRecipeFillRegion = GridWalkField.prototype.fillRegion;
