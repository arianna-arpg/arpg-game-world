import { visibilityDiagnosticsEnabled, visibilityRecord, visibilityMask } from './visibilityDiagnostics';
import { withVisibilityComposite } from './visibilityComposite';
// ---------------------------------------------------------------------------
// THE SIGHT VEIL — positional occlusion shadows (VIS_CFG.sightVeil).
//
// The drawn expression of the LoS fabric's honest ray (engine/los.ts): from
// the LOCAL HERO's eye, every sight-blocking body throws "unseen" dark behind
// itself. Two occluder families, both resolved from data the terrain already
// declares (nothing here names a kind):
//
//   REGIONS — walk-grid cells whose RegionKind.blocksSight is true (rampart
//             lines, cave walls, verdure, palisades…). Closed doors seal
//             their cells into the grid as rampart and reopen with it, so a
//             door's shadow follows its state with zero code here. Shadows
//             cast from the solid mass's FACING EDGES (merged runs), so a
//             whole wall line is one quad, not thirty.
//   DOODADS — solid bodies via the hit-surface fabric at their SHOT surface
//             (hitSurfaceOf 'shot': the TRUNK — you fight under the leaves
//             and hide behind the bole; the crown's own pixels + the canopy
//             veil already own what's beneath the leaves). Gated + GRADED by
//             sightShadowFrac (DoodadRule.sightShadow — boolean or the
//             low-profile ladder {minR, softR, mul}): windows, kelp and the
//             hearth never shadow; boulders, trunks and masonry piers throw
//             full dark; a fire-ring stone or headstone the eye honestly
//             sees OVER breathes a SHORT, FAINT gloom (strength and length
//             both scale with the body — the southern-Lastlight lesson:
//             knee-high props must never read as rampart cover).
//
// RENDER-ONLY BY DOCTRINE. Engine LoS keeps its own ray — AI perception is
// blinded WIDER than this veil draws (crowns block sight at full radius);
// the asymmetry always favors the player. The veil is the drawn horizon of
// attention: what stands in a shadow is unseen with the ground it stands on
// (actor sprites fade via actorShade, nameplates gate via occludedAt), and
// the whole pass composites AFTER the actor pass but BEFORE canopies and
// roofs — a building's far side goes dark while the building itself, its
// roof-line and its crowns stay lit (the skyline is tall; the street is not).
//
// PERF SHAPE (smoothness is the crux): occluder GATHERING is cached against
// (hero bucket × doodad-list rev × grid version) — a walk rebuilds a few
// times a second, microseconds each; per FRAME the work is one facing test
// per cached edge, one tangent wedge per cached disc, a handful of layered
// fills into a downscaled sheet, and ONE composite. Bodies whose whole
// shadow lies beyond the veil radius are culled per frame (mirrored in
// occludedAt, so drawn and tested agree about the rim), which keeps the
// gather spatially bounded. Every relevant caster stays in the cache: a
// count cutoff can remove visible shadows during dense combat or movement.
// Zones with nothing to occlude skip the sheet entirely. The room veil owns
// a fully wrapped frame: this pass fades itself out as confinement wraps.
// Ablate pass name: 'sightveil'.
//
// UNION IS ABSOLUTE (the max-blend contract): overlapping shadows never
// stack — not within a family, not ACROSS families or strength tiers. Every
// layer is one Path2D filled twice: first punched out of the sheet
// (destination-out), then painted at its own alpha, ascending weak→strong —
// so any pixel wears exactly the STRONGEST shadow that covers it. (Two
// same-shape fills share one blur, so feathered fringes compose cleanly.)
// Before this, the region fill over the doodad fill summed to 0.94 where
// 0.8 was authored — moving bands of double-dark in any trunk-plus-wall
// country (the jungle's shifting two-tone patches).
//
// GEOMETRIC SMOOTHNESS (the no-pop contract): every cutoff a moving eye can
// cross MELTS instead of snapping (SIGHT_VEIL_GEO), and every shadow's far
// boundary is an ARC FAN swept from the eye — never a straight chord
// between pushed endpoints. The chord was the "sight hack": pressing the
// eye against a long wall or slab drives the silhouette span toward π, the
// pushed endpoints run nearly PARALLEL to the face, and the chord between
// them sags to a sliver hugging the wall — everything deep behind lights
// up in an inverted "overview" while occludedAt still reports hidden
// (grid collision lets the eye reach the face line itself, so no feather
// can absorb it; live-measured buffer alpha 0 with occ 1.0). The fan
// subdivides the far boundary every SIGHT_VEIL_GEO.arcStep radians, so a
// pressed eye's near-π wedge honestly covers the half-plane. Melts remain
// for displacement THROUGH a body: a disc's reach fades across the last
// few px of SURFACE distance, and a slab's the same way (surfaceFeather —
// span-based melting is gone: it engaged at ordinary press distance on any
// long slab, hw·tan(feather) px off the face). Wall-edge facing flips need
// no feather: their quads are area-continuous through the plane.
// And a DOODAD's shadow is BOUNDED BY ITS CASTER (castLen): the wedge ends
// a body-scaled length past the body, never at the screen rim — unbounded,
// a knee-high rock banded the whole zone in dark from off-screen (the
// "two differently shaded sections split by a straight line" sighting).
// Wall runs keep the veil's full reach: the rampart is a visible cause.
//
// The vis-layer doctrine holds: no World import — the pass reads a structural
// view (World satisfies it) plus the same pure terrain-data helpers the LoS
// ray itself resolves through. The path builders speak to a structural
// PathSink (Path2D and 2D contexts both satisfy it), so the headless probe
// (balance/probe_sightveil.ts) walks the EXACT polygons the sheet fills.
// ---------------------------------------------------------------------------

import { VIS_ABLATE, VIS_CFG } from './visConfig';
import type { Doodad } from '../../engine/levelgen';
import { doodadRuleOf, sightShadowFrac, hitSurfaceOf } from '../../engine/levelgen';
import { castGridRay, LOS_CFG } from '../../engine/los';
import { tierElevOf } from '../../engine/tiers';
import { registerDoodadFamily } from '../../engine/doodadFamilies';
import { cellWalkRectDirtySince, isCellWalkField, type CellWalkField } from '../../world/tiledWalk';
import { regionKind } from '../../world/regions';
import { visibilityRaster, type VisibilityRasterView } from './visibilityRaster';
import { VisibilityCandidates } from './visibilityCandidates';

interface Pt { x: number; y: number }

/** The sliver of World this pass needs (structural — never the class). */
export interface SightView {
  /** The eye — pos plus its STORY (Actor.tier; THE ELEVATION LAW). */
  player: { pos: Pt; tier?: number };
  walk: unknown;
  zone: { theme?: { sightVeil?: { mul?: number; regionMul?: number; doodadMul?: number } } };
  seamlessSurfaceActive?: boolean;
  doodads: readonly Doodad[];
  doodadsNear(x: number, y: number, reach: number): readonly Doodad[];
  doodadRev: number;
  doodadFamilyRev?(id: string): number;
}

registerDoodadFamily('sight-blocker', kind => {
  const r = doodadRuleOf(kind);
  return !!(r.veilPierce || (r.sightShadow !== false && r.blocksShot));
});

/** The path surface the shadow builders draw into. Path2D and canvas
 *  contexts both satisfy it structurally — the probe passes a collector and
 *  walks the EXACT geometry the sheet fills (drawn==tested at the polygon). */
export interface PathSink {
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  closePath(): void;
}

/** One cached solid-body silhouette (flattened from its HitShape). `s` is the
 *  kind's graded shadow strength (sightShadowFrac — scales alpha AND length). */
interface OccDisc { x: number; y: number; r: number; s: number; owner?: Doodad }
interface OccRect { x: number; y: number; hw: number; hh: number; rot: number; boundR: number; s: number; owner?: Doodad }
/** One cached wall FACE (a merged run of solid-cell edges), with the outward
 *  normal (away from the solid mass, toward the ground it faces). */
export interface OccEdge { ax: number; ay: number; bx: number; by: number; nx: number; ny: number }
/** One cached INTERACTABLE reveal (DoodadRule.veilPierce): a feathered disc
 *  punched out of the finished sheet so the object stays discernible through
 *  any shadow — a door on the wall plane must never read as wall. */
interface Pierce { x: number; y: number; r: number; s: number }

/** Hero-bucket size for cache keys (px): crossing one triggers a re-gather. */
const GATHER_BUCKET = 96;
/** Extra gather reach past the veil radius, so a bucket-crossing never has
 *  to re-gather for occluders that were just out of the last sweep. */
const GATHER_PAD = 160;

/** Geometric smoothness dials (module defaults — the BLEND_CFG idiom:
 *  the fabric's own dials live with the fabric). The feather is ZERO-COST
 *  and invisible in normal movement — doodad collision keeps the eye a body
 *  radius off every solid surface — and exists so displacement (phasing,
 *  pulls, knockback-through) melts a shadow instead of snapping it (see
 *  GEOMETRIC SMOOTHNESS above). */
export const SIGHT_VEIL_GEO = {
  /** World px of SURFACE distance across which a body's shadow melts to
   *  nothing as a displaced eye presses through it — discs measure from the
   *  rim (d − r), slabs from the oriented face. Grid EDGES never melt (their
   *  quads are area-continuous through the facing plane, and grid collision
   *  can carry the eye to the face line itself — a melt there would BE the
   *  sight hack). */
  surfaceFeather: 10,
  /** Maximum far-boundary fan pitch (radians). A fixed ceil(π / pitch)
   *  subdivision count keeps the vertices continuous as the silhouette
   *  widens. The fan also prevents a wide shadow's closing chord from
   *  sagging toward the eye and exposing the ground behind a pressed wall. */
  arcStep: Math.PI / 6,
  /** World px of ON-PLANE tolerance for a wall face's facing test. Grid
   *  collision holds the eye's CENTER on the face line itself (measured
   *  0.00–0.7px pressed), so a strict `dot <= 0` skip sat on a knife's
   *  edge: sliding along a wall blinked the whole face's shadow off for a
   *  frame at every jitter, and standing in a corner pocket held the
   *  quadrant behind the perpendicular face (dot exactly 0) permanently
   *  lit — the durance/flesh "changes abruptly, reverts, changes again"
   *  and the corner that granted sight it must obscure. Within this band
   *  the eye is clamped half a px onto the OPEN side for that face's
   *  geometry instead of dropped (the sweep side of the far fan follows
   *  the eye's side of the plane, so the clamp also keeps a sub-pixel
   *  inside-the-line eye from fanning the wrong half-plane). Must stay
   *  well under a wall cell's thickness so a thin wall's FAR face (a full
   *  cell away) never draws. */
  faceSlack: 1.5,
  /** Open-side distance in world px for the shared wall-contact eye. */
  faceOffset: 0.5,
  /** A DOODAD shadow's LENGTH scales with its CASTER, never the screen:
   *  the wedge ends castLen(bodyR, s) = clamp(r × castFarR, ≥ castFarFloor)
   *  × s world px past the body (still capped by the veil's own far).
   *  Without the cap a knee-high rock threw its wedge the full view
   *  diagonal — a razor-edged dark band crossing the whole zone from a
   *  caster standing OFF-SCREEN, read in playtests as "two differently
   *  shaded sections split by a straight line" (the Sundered Point
   *  sighting). Bodies shade like bodies: a trunk throws a tree-length
   *  shadow, a boulder a boulder's — and a GRADED low-profile kind a
   *  fraction of that (s: the same number that fades its alpha). WALL runs
   *  (OccEdge) keep the full far on purpose — a rampart's far side is
   *  honestly unseen, and the wall itself is a visible cause standing at
   *  the shadow's root. */
  castFarR: 13,
  /** Shadow-length floor (world px) so saplings still read as cover. */
  castFarFloor: 160,
} as const;

/** THE ONE doodad-shadow length resolver (world px past the body) — draw()
 *  and occludedAt() both ride it, so drawn and tested can never disagree
 *  about where a shadow ends. `s` is the body's graded strength: a soft
 *  shadow is a SHORT shadow too. */
export function castLen(bodyR: number, s = 1): number {
  return Math.max(SIGHT_VEIL_GEO.castFarFloor, bodyR * SIGHT_VEIL_GEO.castFarR) * s;
}

/** blocksSight + tier ELEVATION per region id, memoized (regionAt returns
 *  strings at cell cadence — a Map get beats a registry walk in the
 *  extraction loop). Elevation rides along for THE ELEVATION LAW
 *  (engine/los.ts RayElev): a blocking row that is tier FLOOR occludes only
 *  eyes below its deck — a butte top goes clear the moment you stand on it. */
const sightBlockCache = new Map<string, { b: boolean; e: number | null; hf?: number }>();
function sightBlockOf(id: string): { b: boolean; e: number | null; hf?: number } {
  let v = sightBlockCache.get(id);
  if (v === undefined) {
    const rk = regionKind(id);
    // `hf` = THE HANGING WALL's story (engine/storeys.ts): solid to any eye
    // standing at or above it, open air to the floor beneath.
    v = { b: !!rk?.blocksSight, e: tierElevOf(id), ...(rk?.hangingFrom !== undefined ? { hf: rk.hangingFrom } : {}) };
    sightBlockCache.set(id, v);
  }
  return v;
}

interface SubBox { x0: number; y0: number; x1: number; y1: number }

function pushMergedSubBox(boxes: SubBox[], x0: number, y0: number, x1: number, y1: number, margin: number): void {
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (x0 <= b.x1 + margin && x1 >= b.x0 - margin && y0 <= b.y1 + margin && y1 >= b.y0 - margin) {
      if (x0 < b.x0) b.x0 = x0;
      if (y0 < b.y0) b.y0 = y0;
      if (x1 > b.x1) b.x1 = x1;
      if (y1 > b.y1) b.y1 = y1;
      return;
    }
  }
  boxes.push({ x0, y0, x1, y1 });
}

function coalesceSubBoxes(boxes: SubBox[], margin: number): void {
  let merged = true;
  while (merged && boxes.length > 1) {
    merged = false;
    for (let i = 0; i < boxes.length; i++) {
      const a = boxes[i];
      for (let j = boxes.length - 1; j > i; j--) {
        const b = boxes[j];
        if (a.x0 <= b.x1 + margin && a.x1 >= b.x0 - margin && a.y0 <= b.y1 + margin && a.y1 >= b.y0 - margin) {
          if (b.x0 < a.x0) a.x0 = b.x0;
          if (b.y0 < a.y0) a.y0 = b.y0;
          if (b.x1 > a.x1) a.x1 = b.x1;
          if (b.y1 > a.y1) a.y1 = b.y1;
          boxes[j] = boxes[boxes.length - 1];
          boxes.pop();
          merged = true;
        }
      }
    }
  }
}

let piercePunchCanvas: HTMLCanvasElement | null = null;
function getPiercePunchSprite(): HTMLCanvasElement {
  if (piercePunchCanvas) return piercePunchCanvas;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const gctx = c.getContext('2d');
  if (gctx) {
    const grad = gctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, 128, 128);
  }
  piercePunchCanvas = c;
  return c;
}

class ViewportPathSink implements PathSink {
  private xs = new Float64Array(32);
  private ys = new Float64Array(32);
  private len = 0;
  private polyMinX = Infinity;
  private polyMinY = Infinity;
  private polyMaxX = -Infinity;
  private polyMaxY = -Infinity;
  minVX = 0;
  minVY = 0;
  maxVX = 0;
  maxVY = 0;
  target: Path2D | null = null;
  emitted = 0;
  lx0 = Infinity;
  ly0 = Infinity;
  lx1 = -Infinity;
  ly1 = -Infinity;
  boxes: SubBox[] | null = null;
  mergeMargin = 0;

  reset(target: Path2D, minVX: number, minVY: number, maxVX: number, maxVY: number,
    boxes: SubBox[] | null = null, mergeMargin = 0): void {
    this.target = target;
    this.minVX = minVX; this.minVY = minVY;
    this.maxVX = maxVX; this.maxVY = maxVY;
    this.boxes = boxes;
    this.mergeMargin = mergeMargin;
    this.len = 0;
    this.emitted = 0;
    this.lx0 = Infinity; this.ly0 = Infinity;
    this.lx1 = -Infinity; this.ly1 = -Infinity;
  }

  private pushPt(x: number, y: number): void {
    const i = this.len;
    if (i >= this.xs.length) {
      const nx = new Float64Array(this.xs.length * 2);
      const ny = new Float64Array(this.ys.length * 2);
      nx.set(this.xs); ny.set(this.ys);
      this.xs = nx; this.ys = ny;
    }
    this.xs[i] = x; this.ys[i] = y;
    this.len = i + 1;
    if (x < this.polyMinX) this.polyMinX = x;
    if (x > this.polyMaxX) this.polyMaxX = x;
    if (y < this.polyMinY) this.polyMinY = y;
    if (y > this.polyMaxY) this.polyMaxY = y;
  }

  moveTo(x: number, y: number): void {
    this.len = 0;
    this.polyMinX = x; this.polyMaxX = x;
    this.polyMinY = y; this.polyMaxY = y;
    this.xs[0] = x; this.ys[0] = y;
    this.len = 1;
  }

  lineTo(x: number, y: number): void {
    this.pushPt(x, y);
  }

  closePath(): void {
    const n = this.len;
    this.len = 0;
    if (n < 3) return;
    if (this.polyMaxX <= this.minVX || this.polyMinX >= this.maxVX
      || this.polyMaxY <= this.minVY || this.polyMinY >= this.maxVY) {
      return;
    }
    const p = this.target!;
    p.moveTo(this.xs[0], this.ys[0]);
    for (let i = 1; i < n; i++) p.lineTo(this.xs[i], this.ys[i]);
    p.closePath();
    this.emitted++;
    const cx0 = this.polyMinX > this.minVX ? this.polyMinX : this.minVX;
    const cy0 = this.polyMinY > this.minVY ? this.polyMinY : this.minVY;
    const cx1 = this.polyMaxX < this.maxVX ? this.polyMaxX : this.maxVX;
    const cy1 = this.polyMaxY < this.maxVY ? this.polyMaxY : this.maxVY;
    if (cx0 < this.lx0) this.lx0 = cx0;
    if (cy0 < this.ly0) this.ly0 = cy0;
    if (cx1 > this.lx1) this.lx1 = cx1;
    if (cy1 > this.ly1) this.ly1 = cy1;
    if (this.boxes !== null) pushMergedSubBox(this.boxes, cx0, cy0, cx1, cy1, this.mergeMargin);
  }
}

interface ShadowLayer {
  path: Path2D;
  alpha: number;
  lx0: number;
  ly0: number;
  lx1: number;
  ly1: number;
  boxes: SubBox[];
}

export class SightVeil {
  /** The shadow sheet (lazy: headless probes construct + query with no DOM). */
  private buf: HTMLCanvasElement | null = null;
  private bctx: CanvasRenderingContext2D | null = null;
  private mask: HTMLCanvasElement | null = null;
  private mctx: CanvasRenderingContext2D | null = null;
  private softMask: HTMLCanvasElement | null = null;
  private sctx: CanvasRenderingContext2D | null = null;
  private lastCasterSig = -1;
  private lastCasterCounts = '';
  private viewSink = new ViewportPathSink();
  private maskDirty = { x: 0, y: 0, w: 0, h: 0 };
  private softDirty = { x: 0, y: 0, w: 0, h: 0 };
  private layersScratch: ShadowLayer[] = [];
  private regionBoxesScratch: SubBox[] = [];
  private bucketBoxes: SubBox[][] = [[], [], [], [], [], [], [], [], []];
  private solidScratch = new Uint8Array(0);
  private bucketPaths: (Path2D | null)[] = [null, null, null, null, null, null, null, null, null];
  private bucketN = new Int32Array(9);
  private bucketX0 = new Float64Array(9);
  private bucketY0 = new Float64Array(9);
  private bucketX1 = new Float64Array(9);
  private bucketY1 = new Float64Array(9);

  /** THE PLAYER'S SHADE DIAL (Settings.veilDarkness — the renderer stamps it
   *  each frame before update): one multiplier over BOTH shadow families, so
   *  the sheet, the roof composites, label gating and hidden-actor fades all
   *  dim together and pixels can never disagree with text. 1 = the authored
   *  night; 0 lifts the veil (active goes false — the pass costs nothing).
   *  Purely aesthetic: the engine's own LoS ray never reads it. */
  userMul = 1;
  /** THE COUCH SUSPEND (data/couch.ts COUCH_CFG.render): this veil is a
   *  single-eye fabric — under a shared couch frame the renderer parks it
   *  here. Folds into `active`, so every consumer (occludedAt, actorShade,
   *  draw) degrades to CLEAR through its own existing inactive path. */
  suspend = false;

  /** Live per-frame state (update() resolves; draw()/queries consume). */
  private active = false;
  private regionF = 0;   // hide-fraction of a true-wall shadow (0..1)
  private doodadF = 0;   // hide-fraction of a full-strength body shadow (0..1)
  private strengthInit = false;
  private px = 0; private py = 0;
  /** Match the raster path at subpixel wall contact. Doodads keep the physical eye. */
  private wallEye: Pt = { x: 0, y: 0 };
  /** The eye's STORY (THE ELEVATION LAW) — part of every occluder cache key. */
  private heroT = 0;
  /** THE SETTLE DEBOUNCE (VIS_CFG.sightVeil.tierSettleFrames): a candidate
   *  story waiting to hold enough consecutive frames before heroT adopts it
   *  (the ramp-lip flicker guard). null = nothing pending. */
  private pendTier: number | null = null;
  private pendTierN = 0;
  private heroTInit = false;
  private radius = 0;
  private frame = 0;

  // --- occluder caches (rebuilt on hero-bucket / revision change) -----------
  private discs: OccDisc[] = [];
  private rects: OccRect[] = [];
  private pierces: Pierce[] = [];
  private dooBx = 1e9; private dooBy = 1e9; private dooRev = -1;
  private dooArr: readonly Doodad[] | null = null; private dooLen = -1; private dooR = 0;

  private edges: OccEdge[] = [];
  private gridRef: CellWalkField | null = null; // worldmass has no finite grid extent
  private gridBx = 1e9; private gridBy = 1e9; private gridV = -1; private gridR = 0;

  /** THE HULL LAW: roof rects currently CONCEALING (standing roofs, fed by
   *  the renderer each frame) — their cells read solid to the extraction
   *  and to occludedAt alike, so an open doorway never lances a wedge
   *  across a hidden interior. Key detects set changes (re-extract). */
  private concealed: readonly { x: number; y: number; w: number; h: number }[] = [];
  private concealSnap = new Float64Array(0);
  private concealSnapLen = 0;

  /** The composite mapping draw() last used (compositeOver replays it so a
   *  roof's veil blit lands pixel-identical to the main sheet). */
  private drew = false;
  private drewW = 0; private drewH = 0;

  /** Per-actor smoothed hide fades (WeakMap: dead actors collect themselves). */
  private shades = new WeakMap<object, { v: number; f: number }>();
  private diagnosticGeometry?: unknown;
  private geometryRevision = 0;
  private sheetValid = false;
  private sheetVals = new Float64Array(16);
  private queryValid = false;
  private queryVals = new Float64Array(5);
  private discCandidates = new VisibilityCandidates<{body:OccDisc; reach:number}>();
  private rectCandidates = new VisibilityCandidates<{body:OccRect; reach:number}>();
  private lastPlaneEpoch = -1;

  /** Resolve strengths + refresh occluder caches. Once per frame, before
   *  draw. confineFrac is the room veil's wrap (this pass yields to a
   *  confined frame); vw/vh the view extent in world units (the veil reach
   *  derives from it); `concealed` is THE HULL LAW's roof-rect list (roofs
   *  standing this frame — their coverage reads solid from outside).
   *  Per-body smoothing rides actorShade's own dt. */
  update(view: SightView, confineFrac: number, vw: number, vh: number,
    concealed: readonly { x: number; y: number; w: number; h: number }[] = []): void {
    const started = visibilityDiagnosticsEnabled ? performance.now() : 0;
    let geometryChanged = false;
    const cfg = VIS_CFG.sightVeil;
    this.frame++;
    this.drew = false;
    const t = view.zone.theme?.sightVeil;
    const open = 1 - Math.min(1, confineFrac);
    const mul = (t?.mul ?? 1) * open * Math.max(0, Math.min(1, this.userMul));
    const targetRegionF = Math.max(0, Math.min(1, cfg.regionStrength * (t?.regionMul ?? 1) * mul));
    const targetDoodadF = Math.max(0, Math.min(1, cfg.doodadStrength * (t?.doodadMul ?? 1) * mul));
    const sw = view as unknown as { seamless?: { surfaceEpoch: number; activeZ: number } };
    const planeEpoch = view.seamlessSurfaceActive && sw.seamless
      ? sw.seamless.surfaceEpoch * 1024 + (sw.seamless.activeZ + 512)
      : -1;
    const planeSwitched = planeEpoch !== this.lastPlaneEpoch;
    this.lastPlaneEpoch = planeEpoch;
    if (view.seamlessSurfaceActive && this.strengthInit && !planeSwitched) {
      const k = 0.12;
      this.regionF += (targetRegionF - this.regionF) * k;
      this.doodadF += (targetDoodadF - this.doodadF) * k;
      if (Math.abs(targetRegionF - this.regionF) < 0.002) this.regionF = targetRegionF;
      if (Math.abs(targetDoodadF - this.doodadF) < 0.002) this.doodadF = targetDoodadF;
    } else {
      this.regionF = targetRegionF;
      this.doodadF = targetDoodadF;
      this.strengthInit = true;
    }
    this.active = cfg.enabled && !VIS_ABLATE.has('sightveil') && !this.suspend
      && (this.regionF > 0.01 || this.doodadF > 0.01);
    visibilityRecord("sightActive",this.active);
    if (!this.active) return;

    const p = view.player.pos;
    this.px = p.x; this.py = p.y;
    this.radius = Math.min(cfg.maxRadius, Math.hypot(vw, vh) / 2 + 120);

    // THE ELEVATION LAW: the eye's story joins both cache keys — stepping
    // off a ramp re-gathers, so a butte's own mass stops occluding the
    // moment the hero stands on its deck (and resumes when they leave).
    // THE SETTLE DEBOUNCE: on ramp lips and leap/dash landings the tier can
    // flicker frame-to-frame, each flip a full re-gather + re-extract — so
    // a CHANGED story is adopted only once it holds tierSettleFrames
    // consecutive frames (a flicker back home costs nothing), while the
    // first-ever story adopts instantly (a fresh veil has only cold caches).
    // Until adoption the caches AND occludedAt keep the committed story
    // TOGETHER — drawn==tested never splits mid-debounce.
    const hT = view.player.tier ?? 0;
    let heroLifted = false;
    if (!this.heroTInit) { this.heroTInit = true; this.heroT = hT; }
    else if (hT === this.heroT) this.pendTier = null;
    else if (this.pendTier !== hT) { this.pendTier = hT; this.pendTierN = 1; }
    else if (++this.pendTierN >= cfg.tierSettleFrames) {
      this.pendTier = null; this.heroT = hT; heroLifted = true;
    }

    // Doodad silhouettes: re-gather when the hero crosses a bucket, the
    // doodad list changes (identity/length/rev), or the reach outgrows the
    // last sweep. Between rebuilds this costs nothing per frame.
    const bx = Math.floor(p.x / GATHER_BUCKET), by = Math.floor(p.y / GATHER_BUCKET);
    const dooRev = view.doodadFamilyRev ? view.doodadFamilyRev('sight-blocker') : view.doodadRev;
    if (bx !== this.dooBx || by !== this.dooBy || dooRev !== this.dooRev
      || view.doodads !== this.dooArr || view.doodads.length !== this.dooLen
      || this.radius > this.dooR || heroLifted) {
      if (this.gatherDoodads(view)) geometryChanged = true;
      this.dooBx = bx; this.dooBy = by; this.dooRev = dooRev;
      this.dooArr = view.doodads; this.dooLen = view.doodads.length;
      this.dooR = this.radius + GATHER_PAD;
    }

    // The hull set: a change (a roof lifting as the hero steps in, a fresh
    // zone's structures) re-extracts — the concealed cells read solid below.
    const cNeed = concealed.length * 4;
    let hullChanged = cNeed !== this.concealSnapLen;
    if (!hullChanged) {
      for (let i = 0; i < concealed.length; i++) {
        const r = concealed[i], base = i * 4;
        if (this.concealSnap[base] !== r.x || this.concealSnap[base + 1] !== r.y
          || this.concealSnap[base + 2] !== r.w || this.concealSnap[base + 3] !== r.h) {
          hullChanged = true;
          break;
        }
      }
    }
    if (hullChanged) {
      if (cNeed > this.concealSnap.length) this.concealSnap = new Float64Array(Math.max(16, cNeed * 2));
      for (let i = 0; i < concealed.length; i++) {
        const r = concealed[i], base = i * 4;
        this.concealSnap[base] = r.x;
        this.concealSnap[base + 1] = r.y;
        this.concealSnap[base + 2] = r.w;
        this.concealSnap[base + 3] = r.h;
      }
      this.concealSnapLen = cNeed;
    }
    this.concealed = concealed;

    // Wall faces: re-extract when the hero crosses a 4-cell (120px) bucket, the
    // grid repaints (doors, terraforms, hollows — GridWalkField.version),
    // or the hull set changes. `extractEdges` gathers +3 extra cells (+90px)
    // beyond `GATHER_PAD` so every edge within `radius + GATHER_PAD` stays 100%
    // included across the entire 120px bucket while cutting rebuilds by 4×!
    const g = isCellWalkField(view.walk) ? view.walk : null; // worldmass also casts visible cell shadows
    if (g) {
      const stepPx = g.cellSize * 4;
      const gbx = Math.floor(p.x / stepPx), gby = Math.floor(p.y / stepPx);
      const gridSpan = this.radius + GATHER_PAD + stepPx;
      const gridDirty = g !== this.gridRef || (g.version !== this.gridV
        && cellWalkRectDirtySince(g, this.gridV, p.x - gridSpan, p.y - gridSpan, p.x + gridSpan, p.y + gridSpan));
      if (gbx !== this.gridBx || gby !== this.gridBy
        || gridDirty || this.radius > this.gridR || hullChanged
        || heroLifted) {
        this.extractEdges(g);
        geometryChanged = true;
        this.gridRef = g; this.gridBx = gbx; this.gridBy = gby;
        this.gridV = g.version; this.gridR = this.radius + GATHER_PAD;
      } else if (this.gridV !== g.version) {
        this.gridV = g.version;
      }
    } else if (this.gridRef) {
      this.gridRef = null;
      this.edges.length = 0;
      geometryChanged = true;
    }
    this.wallEye = wallContactEye(this.edges, p.x, p.y);
    if (geometryChanged) this.geometryRevision++;
    this.prepareCandidates();
    if (visibilityDiagnosticsEnabled) {
      if (geometryChanged || !this.diagnosticGeometry) this.diagnosticGeometry = {
        discs:this.discs.map(({owner,...c})=>({...c,kind:owner?.kind,tier:owner?.tier??0})),
        rects:this.rects.map(({owner,...r})=>({...r,kind:owner?.kind,tier:owner?.tier??0})),
        edges:this.edges.map(e=>({...e})),
      };
      visibilityRecord('sightGeometry', this.diagnosticGeometry);
    }
    if (visibilityDiagnosticsEnabled) visibilityRecord("sight", { updateMs:performance.now()-started,
      discs:this.discs.length,rects:this.rects.length,edges:this.edges.length,
      gridVersion:this.gridV,tier:this.heroT,wallEye:{...this.wallEye},
      region:this.regionF,doodad:this.doodadF,hulls:concealed.length });
  }

  /** Resolve eye-relative bounds once, not once per actor, label and prop.
   * The exact narrow-phase tests below remain authoritative. */
  private prepareCandidates(): void {
    const qv = this.queryVals;
    const fs = VIS_CFG.sightVeil.farSlack;
    if (this.queryValid
      && qv[0] === this.geometryRevision && qv[1] === this.px && qv[2] === this.py
      && qv[3] === this.radius && qv[4] === fs) {
      return;
    }
    this.queryValid = true;
    qv[0] = this.geometryRevision; qv[1] = this.px; qv[2] = this.py;
    qv[3] = this.radius; qv[4] = fs;
    this.discCandidates.clear();this.rectCandidates.clear();
    const far=this.radius*VIS_CFG.sightVeil.farSlack;
    for(const c of this.discs){
      const dx=c.x-this.px,dy=c.y-this.py,d=Math.hypot(dx,dy);
      if(d-c.r>this.radius)continue;
      const reach=discShadowReach(d,c.r,c.s,far);if(reach<=0)continue;
      this.discCandidates.add(dx,dy,c.r,{body:c,reach});
    }
    for(const r of this.rects){
      const dx=r.x-this.px,dy=r.y-this.py;
      if(Math.hypot(dx,dy)-r.boundR>this.radius)continue;
      const g=rectShadowGeometry(r,this.px,this.py,far);if(!g)continue;
      this.rectCandidates.add(dx,dy,r.boundR,{body:r,reach:g.reach});
    }
  }

  /** Is this WORLD point under a standing roof (THE HULL LAW)? Solid to the
   *  extraction and the query alike while the roof stands. */
  private concealedAt(x: number, y: number): boolean {
    for (const r of this.concealed) {
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return true;
    }
    return false;
  }

  /** Flatten every shadow-casting doodad in reach into discs/rects. Returns true if gathered geometry changed. */
  private gatherDoodads(view: SightView): boolean {
    const cfg = VIS_CFG.sightVeil;
    const reach = this.radius + GATHER_PAD;
    this.discs.length = 0;
    this.rects.length = 0;
    this.pierces.length = 0;
    let sig = 2166136261;
    const mixSig = (v: number): void => {
      sig = Math.imul(sig ^ (v | 0), 16777619) >>> 0;
    };
    const heroEye = this.heroT + LOS_CFG.elev.eye;
    for (const d of view.doodadsNear(this.px, this.py, reach)) {
      const dx = d.pos.x - this.px, dy = d.pos.y - this.py;
      if (dx * dx + dy * dy > reach * reach) continue;
      // THE ELEVATION LAW: a body occludes (and pierces) only the story
      // whose air it fills — deck furniture never shades the street below,
      // and a butte hero sees clean over the valley's trunks.
      const dT = d.tier ?? 0;
      if (heroEye < dT || heroEye >= dT + LOS_CFG.elev.doodadBand) continue;
      // Interactable reveals gather regardless of shadow policy (doors cast
      // nothing — the GRID owns their shadow — yet must pierce it).
      const vp = doodadRuleOf(d.kind).veilPierce;
      if (vp) {
        const spec = vp === true ? undefined : vp;
        const pr = spec?.radius ?? cfg.pierceRadius;
        const ps = Math.max(0, Math.min(1, spec?.strength ?? cfg.pierceStrength));
        this.pierces.push({ x: d.pos.x, y: d.pos.y, r: pr, s: ps });
        mixSig(Math.round(d.pos.x * 16)); mixSig(Math.round(d.pos.y * 16));
        mixSig(Math.round(pr * 16)); mixSig(Math.round(ps * 1024));
      }
      const sf = sightShadowFrac(d);
      if (sf <= 0) continue;
      const s = hitSurfaceOf(d, 'shot');
      if (s.kind === 'circle') {
        if (s.r > 0.5) {
          this.discs.push({ x: d.pos.x, y: d.pos.y, r: s.r, s: sf, owner: d });
          mixSig(Math.round(d.pos.x * 16)); mixSig(Math.round(d.pos.y * 16));
          mixSig(Math.round(s.r * 16)); mixSig(Math.round(sf * 1024));
        }
      } else if (s.kind === 'multi') {
        for (const q of s.parts) {
          if (q.r > 0.5) {
            const qx = d.pos.x + q.dx, qy = d.pos.y + q.dy;
            this.discs.push({ x: qx, y: qy, r: q.r, s: sf, owner: d });
            mixSig(Math.round(qx * 16)); mixSig(Math.round(qy * 16));
            mixSig(Math.round(q.r * 16)); mixSig(Math.round(sf * 1024));
          }
        }
      } else {
        const rot = s.rot ?? 0;
        this.rects.push({
          x: d.pos.x, y: d.pos.y, hw: s.hw, hh: s.hh, rot,
          boundR: Math.hypot(s.hw, s.hh), s: sf, owner: d,
        });
        mixSig(Math.round(d.pos.x * 16)); mixSig(Math.round(d.pos.y * 16));
        mixSig(Math.round(s.hw * 16)); mixSig(Math.round(s.hh * 16));
        mixSig(Math.round(rot * 1024)); mixSig(Math.round(sf * 1024));
      }
    }
    const counts = `${this.discs.length}|${this.rects.length}|${this.pierces.length}`;
    if (sig === this.lastCasterSig && counts === this.lastCasterCounts) return false;
    this.lastCasterSig = sig;
    this.lastCasterCounts = counts;
    return true;
  }

  private sightBlockMemo = new Map<string, ReturnType<typeof sightBlockOf>>();

  /** Extract the solid mass's facing edges (merged runs) within reach.
   *  Out-of-window and out-of-grid both read as SOLID, so no phantom edge
   *  ever appears at the sweep rim or the arena border. */
  private extractEdges(g: CellWalkField): void { // worldmass: bound the query, not the world
    this.edges.length = 0;
    const cs = g.cellSize;
    const reach = this.radius + GATHER_PAD + cs * 3;
    const x0 = Math.max(g.cols === undefined ? -Infinity : 0, Math.floor((this.px - reach) / cs));
    const x1 = Math.min(g.cols === undefined ? Infinity : g.cols - 1, Math.floor((this.px + reach) / cs));
    const y0 = Math.max(g.rows === undefined ? -Infinity : 0, Math.floor((this.py - reach) / cs));
    const y1 = Math.min(g.rows === undefined ? Infinity : g.rows - 1, Math.floor((this.py + reach) / cs));
    if (x1 < x0 || y1 < y0) return;
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    const area = w * h;
    if (this.solidScratch.length < area) {
      this.solidScratch = new Uint8Array(Math.max(area, 8192));
    }
    const solid = this.solidScratch;
    solid.fill(0, 0, area);
    const hasConcealed = this.concealed.length > 0;
    const memo = this.sightBlockMemo;
    const heroEye = this.heroT + LOS_CFG.elev.eye;
    const fastG = g as CellWalkField & {
      kindByteAtCell?(gx: number, gy: number): number;
      occFlags?: Uint8Array;
      occHanging?: Float64Array;
      occTierElev?: Float64Array;
    };
    if (fastG.kindByteAtCell !== undefined && fastG.occFlags !== undefined) {
      const occFlags = fastG.occFlags;
      const occHanging = fastG.occHanging!;
      const occTierElev = fastG.occTierElev!;
      for (let cy = y0; cy <= y1; cy++) {
        const rowOff = (cy - y0) * w;
        for (let cx = x0; cx <= x1; cx++) {
          const kb = fastG.kindByteAtCell(cx, cy);
          const fl = occFlags[kb];
          if (fl === 0) continue;
          if (((fl & 2) !== 0 && ((fl & 8) === 0 || heroEye < occTierElev[kb]))
            || ((fl & 4) !== 0 && this.heroT >= occHanging[kb])) {
            solid[rowOff + (cx - x0)] = 1;
          }
        }
      }
    } else {
      const fastCellKind = typeof g.cellKindIdAt === 'function';
      for (let cy = y0; cy <= y1; cy++) {
        const rowOff = (cy - y0) * w;
        const wy = (cy + 0.5) * cs;
        for (let cx = x0; cx <= x1; cx++) {
          const rkId = fastCellKind ? g.cellKindIdAt!(cx, cy) : g.regionAt((cx + 0.5) * cs, wy);
          let sb = memo.get(rkId);
          if (!sb) { sb = sightBlockOf(rkId); memo.set(rkId, sb); }
          if ((sb.b && (sb.e === null || heroEye < sb.e))
            || (sb.hf !== undefined && this.heroT >= sb.hf)) {
            solid[rowOff + (cx - x0)] = 1;
          }
        }
      }
    }
    if (hasConcealed) {
      for (let ri = 0; ri < this.concealed.length; ri++) {
        const r = this.concealed[ri];
        const rx0 = Math.max(x0, Math.ceil(r.x / cs - 0.5));
        const rx1 = Math.min(x1, Math.floor((r.x + r.w) / cs - 0.5));
        const ry0 = Math.max(y0, Math.ceil(r.y / cs - 0.5));
        const ry1 = Math.min(y1, Math.floor((r.y + r.h) / cs - 0.5));
        for (let cy = ry0; cy <= ry1; cy++) {
          const wy = (cy + 0.5) * cs;
          if (wy < r.y || wy > r.y + r.h) continue;
          const rowOff = (cy - y0) * w;
          for (let cx = rx0; cx <= rx1; cx++) {
            const wx = (cx + 0.5) * cs;
            if (wx >= r.x && wx <= r.x + r.w) solid[rowOff + (cx - x0)] = 1;
          }
        }
      }
    }
    const solidAt = (wx: number, wy: number): number =>
      wx < 0 || wy < 0 || wx >= w || wy >= h ? 1 : solid[wy * w + wx];
    // Horizontal faces (top: outward −y; bottom: outward +y), merged per row.
    for (let wy = 0; wy < h; wy++) {
      for (const [dy, ny] of [[-1, -1], [1, 1]] as const) {
        let run = -1;
        for (let wx = 0; wx <= w; wx++) {
          const face = wx < w && solid[wy * w + wx] === 1 && solidAt(wx, wy + dy) === 0;
          if (face && run < 0) run = wx;
          else if (!face && run >= 0) {
            const yEdge = (y0 + wy + (dy > 0 ? 1 : 0)) * cs;
            this.edges.push({
              ax: (x0 + run) * cs, ay: yEdge,
              bx: (x0 + wx) * cs, by: yEdge, nx: 0, ny,
            });
            run = -1;
          }
        }
      }
    }
    // Vertical faces (left: outward −x; right: outward +x), merged per column.
    for (let wx = 0; wx < w; wx++) {
      for (const [dx, nx] of [[-1, -1], [1, 1]] as const) {
        let run = -1;
        for (let wy = 0; wy <= h; wy++) {
          const face = wy < h && solid[wy * w + wx] === 1 && solidAt(wx + dx, wy) === 0;
          if (face && run < 0) run = wy;
          else if (!face && run >= 0) {
            const xEdge = (x0 + wx + (dx > 0 ? 1 : 0)) * cs;
            this.edges.push({
              ax: xEdge, ay: (y0 + run) * cs,
              bx: xEdge, by: (y0 + wy) * cs, nx, ny: 0,
            });
            run = -1;
          }
        }
      }
    }
  }

  /** How occluded a WORLD point is from the hero's eye (0 clear .. 1 fully
   *  hidden) — the label pass multiplies its reveal through this, exactly
   *  the roomVeil.veiledAt contract. Tested against the SAME cached
   *  occluders — same graded strengths, same far cull, same shadow lengths —
   *  the sheet draws, so text and pixels can never disagree.
   *  THE ELEVATION LAW: `targetElev` is the queried thing's STORY (an
   *  actor's tier — actorShade passes it); omitted, the point reads the
   *  floor it sits on. The region march lerps eye→target height exactly
   *  like castRay, so a rim-stander pokes above the cliff darkness while a
   *  deep-bench body stays honestly hidden. */
  occludedAt(pos: Pt, targetElev?: number): number {
    return this.occlusionAt(pos, targetElev);
  }

  /** A standing object's own raised art may rise above its ground shadow.
   * Other bodies, walls and roof hulls still conceal it. Never use this for
   * actors, labels or ground: their ordinary occlusion query stays unchanged. */
  raisedSurfaceReveal(d: Doodad): number {
    return 1 - this.occlusionAt(d.pos, d.tier, d);
  }

  private occlusionAt(pos: Pt, targetElev?: number, except?: Doodad): number {
    if (!this.active) return 0;
    const px = this.px, py = this.py;
    const qx = pos.x - px, qy = pos.y - py;
    const len2 = qx * qx + qy * qy;
    if (len2 < 1) return 0;
    let f = 0;
    if (this.doodadF > 0) {
      const len = Math.sqrt(len2);
      for (const {body:c,reach} of this.discCandidates.at(qx,qy)) {
        if (except && c.owner === except) continue;
        const v = this.doodadF * c.s;
        if (v <= f) continue;
        // The drawn pass's own guards, mirrored exactly: a body whose whole
        // shadow lies past the veil radius casts nothing; a point past a
        // body's shadow length reads clear of THAT body.
        if (len > reach) continue;
        if (segHitsCircle(px, py, qx, qy, len2, c.x, c.y, c.r)) {
          f = v;
          if (f >= this.doodadF) break;
        }
      }
      if (f < this.doodadF) {
        for (const {body:r,reach} of this.rectCandidates.at(qx,qy)) {
          if (except && r.owner === except) continue;
          const v = this.doodadF * r.s;
          if (v <= f) continue;
          if (len > reach) continue;
          // Broad phase at the bounding circle, then THE EXACT SLAB: the
          // drawn wedge walks the TRUE oriented corners (rectShadowPath),
          // so the query must test the same slab. The circle verdict alone
          // reported "hidden" over ground nothing painted — worst on long
          // thin slabs at 45° (wall runs, plank spans, wreck hulls), where
          // boundR sweeps a disc the body fills a sliver of.
          if (segHitsCircle(px, py, qx, qy, len2, r.x, r.y, r.boundR)
            && segHitsOBB(px, py, qx, qy, r)) {
            f = v;
            if (f >= this.doodadF) break;
          }
        }
      }
    }
    if (this.regionF > f && this.gridRef) {
      // Share gameplay's cell-crossing/elevation rules, but originate the
      // visual query at the same contact-adjusted eye as the painted walls.
      // Near stair-step corners the raw eye can hide visibly clear ground.
      const g = this.gridRef;
      const len = Math.hypot(pos.x - this.wallEye.x, pos.y - this.wallEye.y);
      const eye = LOS_CFG.elev.eye;
      const hFrom = this.heroT + eye;
      const hTo = (targetElev ?? (tierElevOf(g.regionAt(pos.x, pos.y)) ?? 0)) + eye;
      if (castGridRay(g, this.wallEye, pos, 'sight', { from: hFrom, to: hTo },
        Math.min(1, this.radius / len),
        this.concealed.length ? (x, y) => this.concealedAt(x, y) : undefined) !== null) f = this.regionF;
    }
    // The interactable reveals thin the answer exactly as they thin the
    // sheet (drawn==tested at the door's threshold).
    if (f > 0 && this.pierces.length) f *= 1 - this.pierceAt(pos.x, pos.y);
    return f;
  }

  /** The reveal fraction at a point (0 none .. 1 fully pierced) — the linear
   *  falloff the punched radial gradient paints. */
  private pierceAt(x: number, y: number): number {
    let m = 0;
    for (const q of this.pierces) {
      const d = Math.hypot(q.x - x, q.y - y);
      if (d < q.r) {
        const v = q.s * (1 - d / q.r);
        if (v > m) m = v;
      }
    }
    return m;
  }

  /** A body's smoothed hide-fade (0 visible .. 1 gone): occludedAt chased at
   *  fadeRate × the actor-hide lever, per actor, self-collecting. A stale
   *  entry (off-screen a while, zone swap) SNAPS instead of replaying.
   *  Rides the body's own STORY (THE ELEVATION LAW), so a same-tier butte
   *  neighbor draws solid and a rim archer pokes above the cliff's dark. */
  actorShade(a: { pos: Pt; tier?: number }, dt: number): number {
    if (!this.active) return 0;
    let e = this.shades.get(a);
    if (e?.f === this.frame) return e.v;
    const target = this.occludedAt(a.pos, a.tier ?? 0) * VIS_CFG.sightVeil.actorHide;
    if (!e) { e = { v: target, f: this.frame }; this.shades.set(a, e); return e.v; }
    e.v = this.frame - e.f > 3 ? target
      : e.v + (target - e.v) * Math.min(1, dt * VIS_CFG.sightVeil.fadeRate);
    e.f = this.frame;
    return e.v;
  }

  /** Build + composite the shadow sheet. Called mid-world-pass (the caller's
   *  transform is the world transform); composites at identity, projected
   *  through the same effective camera the light layer uses. Free when
   *  nothing in reach occludes. */
  draw(ctx: CanvasRenderingContext2D, camX: number, camY: number,
    zoom: number, w: number, h: number, rasterView?: VisibilityRasterView): void {
    const started = visibilityDiagnosticsEnabled ? performance.now() : 0;
    const cfg = VIS_CFG.sightVeil;
    if (!this.active) return;
    const regionA = cfg.alpha * this.regionF;
    const doodadA = cfg.alpha * this.doodadF;
    if (regionA <= 0.02 && doodadA <= 0.02) return;

    const px = this.px, py = this.py;
    const far = this.radius * cfg.farSlack;

    const { width:bw, height:bh, k } = visibilityRaster(w,h,zoom,cfg.scale,rasterView);
    const sv = this.sheetVals;
    if (this.buf && this.sheetValid
      && sv[0] === this.geometryRevision && sv[1] === px && sv[2] === py
      && sv[3] === this.radius && sv[4] === camX && sv[5] === camY
      && sv[6] === bw && sv[7] === bh && sv[8] === k
      && sv[9] === regionA && sv[10] === doodadA && sv[11] === cfg.featherPx
      && sv[12] === cfg.farSlack && sv[13] === cfg.tint.r && sv[14] === cfg.tint.g && sv[15] === cfg.tint.b) {
      this.present(ctx,w,h,started,true);return;
    }
    this.sheetValid = false; // a cleared/empty raster must never reuse an older key
    if (!this.buf) {
      this.buf = document.createElement('canvas');
      // Keep buf/mask/softMask in GPU VRAM together during live play so Path2D
      // fills, separable Gaussian blurs, and max-blend composites execute on
      // GPU with zero CPU<->GPU staging transfers; opt into software readback
      // only when visibility diagnostics capture pixel masks.
      this.bctx = visibilityDiagnosticsEnabled
        ? this.buf.getContext('2d', { willReadFrequently: true })
        : this.buf.getContext('2d');
    }
    const b = this.bctx;
    if (!b) return;
    if (this.buf.width !== bw || this.buf.height !== bh) {
      this.buf.width = bw; this.buf.height = bh;
    }
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.globalCompositeOperation = 'source-over';
    b.clearRect(0, 0, bw, bh);
    const ox = camX, oy = camY;
    const pad = Math.ceil(cfg.featherPx * 3) + 1;
    const minVX = -pad, minVY = -pad, maxVX = bw + pad, maxVY = bh + pad;

    // --- build the shadow LAYERS (one Path2D per distinct effective alpha) ----
    // Facing selection happens per frame (the caches hold BOTH facings so a
    // mid-cell hero move never pops a stale shadow). Off-viewport polygons are
    // culled before Path2D tessellation and each layer tracks its tight bounds.
    let quads = 0;
    const layers = this.layersScratch;
    layers.length = 0;
    const sink = this.viewSink;
    const mergeMargin = pad * 2 + 4;

    // True-wall shadows: one union path at the region strength (reusing
    // this.wallEye already resolved in update()).
    if (regionA > 0.02 && this.edges.length) {
      const path = new Path2D();
      const rBoxes = this.regionBoxesScratch;
      rBoxes.length = 0;
      sink.reset(path, minVX, minVY, maxVX, maxVY, rBoxes, mergeMargin);
      const eyeX = this.wallEye.x, eyeY = this.wallEye.y;
      const edges = this.edges;
      for (let i = 0; i < edges.length; i++) {
        edgeShadowForEye(sink, edges[i], eyeX, eyeY, far, ox, oy, k);
      }
      if (sink.emitted) {
        coalesceSubBoxes(rBoxes, mergeMargin);
        layers.push({ path, alpha: regionA, lx0: sink.lx0, ly0: sink.ly0, lx1: sink.lx1, ly1: sink.ly1, boxes: rBoxes });
        quads += sink.emitted;
      }
    }

    // Solid-body shadows: tangent wedges bucketed by their graded strength
    // (sightShadowFrac quantized upward to eighths — 1..8 fixed slots).
    if (doodadA > 0.02 && (this.discs.length || this.rects.length)) {
      const bPaths = this.bucketPaths, bN = this.bucketN;
      const bX0 = this.bucketX0, bY0 = this.bucketY0, bX1 = this.bucketX1, bY1 = this.bucketY1;
      const bBoxes = this.bucketBoxes;
      for (let qi = 1; qi <= 8; qi++) {
        bPaths[qi] = null; bN[qi] = 0;
        bX0[qi] = Infinity; bY0[qi] = Infinity; bX1[qi] = -Infinity; bY1[qi] = -Infinity;
        bBoxes[qi].length = 0;
      }
      const discs = this.discs;
      for (let i = 0; i < discs.length; i++) {
        const c = discs[i];
        const dx = c.x - px, dy = c.y - py;
        const maxR = this.radius + c.r;
        // Far cull (mirrored in occludedAt): beyond the veil radius it can't touch a pixel.
        if (dx * dx + dy * dy > maxR * maxR) continue;
        const qi = Math.min(8, Math.max(1, Math.ceil(c.s * 8)));
        let bPath = bPaths[qi];
        if (!bPath) { bPath = new Path2D(); bPaths[qi] = bPath; }
        sink.reset(bPath, minVX, minVY, maxVX, maxVY, bBoxes[qi], mergeMargin);
        discShadowPath(sink, c.x, c.y, c.r, c.s, px, py, far, ox, oy, k);
        if (sink.emitted) {
          bN[qi] += sink.emitted;
          if (sink.lx0 < bX0[qi]) bX0[qi] = sink.lx0;
          if (sink.ly0 < bY0[qi]) bY0[qi] = sink.ly0;
          if (sink.lx1 > bX1[qi]) bX1[qi] = sink.lx1;
          if (sink.ly1 > bY1[qi]) bY1[qi] = sink.ly1;
        }
      }
      const rects = this.rects;
      for (let i = 0; i < rects.length; i++) {
        const r = rects[i];
        const dx = r.x - px, dy = r.y - py;
        const maxR = this.radius + r.boundR;
        if (dx * dx + dy * dy > maxR * maxR) continue;
        const qi = Math.min(8, Math.max(1, Math.ceil(r.s * 8)));
        let bPath = bPaths[qi];
        if (!bPath) { bPath = new Path2D(); bPaths[qi] = bPath; }
        sink.reset(bPath, minVX, minVY, maxVX, maxVY, bBoxes[qi], mergeMargin);
        rectShadowPath(sink, r, px, py, far, ox, oy, k);
        if (sink.emitted) {
          bN[qi] += sink.emitted;
          if (sink.lx0 < bX0[qi]) bX0[qi] = sink.lx0;
          if (sink.ly0 < bY0[qi]) bY0[qi] = sink.ly0;
          if (sink.lx1 > bX1[qi]) bX1[qi] = sink.lx1;
          if (sink.ly1 > bY1[qi]) bY1[qi] = sink.ly1;
        }
      }
      for (let qi = 1; qi <= 8; qi++) {
        if (bN[qi] > 0) {
          coalesceSubBoxes(bBoxes[qi], mergeMargin);
          layers.push({
            path: bPaths[qi]!,
            alpha: doodadA * (qi * 0.125),
            lx0: bX0[qi], ly0: bY0[qi], lx1: bX1[qi], ly1: bY1[qi],
            boxes: bBoxes[qi],
          });
          quads += bN[qi];
        }
      }
    }
    if (!quads || !layers.length) return;

    // --- fill ascending weak → strong: punch, then paint (max, never sum) ---
    if (layers.length > 1) layers.sort((a, b2) => a.alpha - b2.alpha);
    const t = cfg.tint;
    // Rasterize each union into a viewport-sized mask before feathering.
    // Filtering a large multi-wedge Path2D directly can allocate/rasterize
    // its far-offscreen bounds twice per layer, causing large GPU stalls in
    // dense combat. One bounded blur supplies both max-blend operations.
    const mw = bw + pad * 2, mh = bh + pad * 2;
    // Keep mask/softMask CPU-backed (`willReadFrequently: true`) while `buf`
    // stays GPU-resident: under 2560px chunk streaming (`grB > 0`), GPU mask
    // tessellation contends with D3D12 command buffers (`off40`), whereas tight
    // dirty sub-rect clearing/blurring keeps the CPU raster fast and stall-free.
    if (!this.mask) {
      this.mask = document.createElement('canvas');
      this.mctx = this.mask.getContext('2d', { willReadFrequently: true });
    }
    if (!this.softMask) {
      this.softMask = document.createElement('canvas');
      this.sctx = this.softMask.getContext('2d', { willReadFrequently: true });
    }
    if (this.mask.width !== mw || this.mask.height !== mh) {
      this.mask.width = mw; this.mask.height = mh;
      this.maskDirty.w = 0; this.maskDirty.h = 0;
    }
    if (this.softMask.width !== mw || this.softMask.height !== mh) {
      this.softMask.width = mw; this.softMask.height = mh;
      this.softDirty.w = 0; this.softDirty.h = 0;
    }
    const mask = this.mctx!, soft = this.sctx!;
    mask.setTransform(1, 0, 0, 1, pad, pad);
    mask.fillStyle = `rgb(${t.r},${t.g},${t.b})`;
    const blurFilter = cfg.featherPx > 0 ? `blur(${cfg.featherPx}px)` : 'none';
    let firstLayer = true;
    for (let li = 0; li < layers.length; li++) {
      const L = layers[li];
      const uix0 = Math.max(0, Math.floor(L.lx0 + pad) - 1);
      const uiy0 = Math.max(0, Math.floor(L.ly0 + pad) - 1);
      const uix1 = Math.min(mw, Math.ceil(L.lx1 + pad) + 1);
      const uiy1 = Math.min(mh, Math.ceil(L.ly1 + pad) + 1);
      if (uix1 <= uix0 || uiy1 <= uiy0) continue;

      if (this.maskDirty.w > 0) {
        mask.clearRect(this.maskDirty.x - pad, this.maskDirty.y - pad, this.maskDirty.w, this.maskDirty.h);
      }
      mask.fill(L.path);
      this.maskDirty.x = uix0; this.maskDirty.y = uiy0;
      this.maskDirty.w = uix1 - uix0; this.maskDirty.h = uiy1 - uiy0;

      soft.filter = 'none';
      if (this.softDirty.w > 0) {
        soft.clearRect(this.softDirty.x, this.softDirty.y, this.softDirty.w, this.softDirty.h);
      }
      let sMinX = mw, sMinY = mh, sMaxX = 0, sMaxY = 0;
      const boxes = L.boxes;
      let drewAnyBox = false;
      for (let bi = 0; bi < boxes.length; bi++) {
        const box = boxes[bi];
        const ix0 = Math.max(0, Math.floor(box.x0 + pad) - 1);
        const iy0 = Math.max(0, Math.floor(box.y0 + pad) - 1);
        const ix1 = Math.min(mw, Math.ceil(box.x1 + pad) + 1);
        const iy1 = Math.min(mh, Math.ceil(box.y1 + pad) + 1);
        if (ix1 <= ix0 || iy1 <= iy0) continue;
        const sx0 = Math.max(0, ix0 - pad), sy0 = Math.max(0, iy0 - pad);
        const sx1 = Math.min(mw, ix1 + pad), sy1 = Math.min(mh, iy1 + pad);
        const sw = sx1 - sx0, sh = sy1 - sy0;
        soft.filter = blurFilter;
        soft.drawImage(this.mask, sx0, sy0, sw, sh, sx0, sy0, sw, sh);
        soft.filter = 'none';
        const sdx0 = Math.max(0, sx0 - pad), sdy0 = Math.max(0, sy0 - pad);
        const sdx1 = Math.min(mw, sx1 + pad), sdy1 = Math.min(mh, sy1 + pad);
        if (sdx0 < sMinX) sMinX = sdx0;
        if (sdy0 < sMinY) sMinY = sdy0;
        if (sdx1 > sMaxX) sMaxX = sdx1;
        if (sdy1 > sMaxY) sMaxY = sdy1;

        const dx0 = Math.max(0, sx0 - pad), dy0 = Math.max(0, sy0 - pad);
        const dx1 = Math.min(bw, sx1 - pad), dy1 = Math.min(bh, sy1 - pad);
        const dw = dx1 - dx0, dh = dy1 - dy0;
        if (dw <= 0 || dh <= 0) continue;
        if (!firstLayer) {
          b.globalCompositeOperation = 'destination-out'; b.globalAlpha = 1;
          b.drawImage(this.softMask, dx0 + pad, dy0 + pad, dw, dh, dx0, dy0, dw, dh);
        }
        b.globalCompositeOperation = 'source-over'; b.globalAlpha = L.alpha;
        b.drawImage(this.softMask, dx0 + pad, dy0 + pad, dw, dh, dx0, dy0, dw, dh);
        drewAnyBox = true;
      }
      if (drewAnyBox) firstLayer = false;
      if (sMaxX > sMinX && sMaxY > sMinY) {
        this.softDirty.x = sMinX; this.softDirty.y = sMinY;
        this.softDirty.w = sMaxX - sMinX; this.softDirty.h = sMaxY - sMinY;
      } else {
        this.softDirty.w = 0; this.softDirty.h = 0;
      }
    }
    b.globalAlpha = 1;
    b.globalCompositeOperation = 'source-over';

    // THE INTERACTABLE REVEALS (DoodadRule.veilPierce): punch a feathered
    // disc of visibility over each pierce doodad — a door must stay
    // discernible from the wall plane it shares. After every layer, so the
    // punch wins over any shadow family; occludedAt mirrors via pierceAt.
    if (this.pierces.length) {
      const punch = getPiercePunchSprite();
      b.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < this.pierces.length; i++) {
        const q = this.pierces[i];
        const sx = (q.x - ox) * k, sy = (q.y - oy) * k, sr = q.r * k;
        if (sx < -sr || sy < -sr || sx > bw + sr || sy > bh + sr || q.s <= 0) continue;
        b.globalAlpha = q.s;
        b.drawImage(punch, sx - sr, sy - sr, sr * 2, sr * 2);
      }
      b.globalAlpha = 1;
    }
    b.globalCompositeOperation = 'source-over';

    this.sheetValid = true;
    sv[0] = this.geometryRevision; sv[1] = px; sv[2] = py;
    sv[3] = this.radius; sv[4] = camX; sv[5] = camY;
    sv[6] = bw; sv[7] = bh; sv[8] = k;
    sv[9] = regionA; sv[10] = doodadA; sv[11] = cfg.featherPx;
    sv[12] = cfg.farSlack; sv[13] = cfg.tint.r; sv[14] = cfg.tint.g; sv[15] = cfg.tint.b;
    this.present(ctx,w,h,started,false);
  }

  private present(ctx:CanvasRenderingContext2D,w:number,h:number,started:number,cached:boolean):void {
    if (visibilityDiagnosticsEnabled) visibilityRecord('sightPresentation', {
      incomingAlpha:ctx.globalAlpha, incomingBlend:ctx.globalCompositeOperation, appliedAlpha:1,
    });
    withVisibilityComposite(ctx, () => {
      ctx.drawImage(this.buf!,0,0,this.buf!.width,this.buf!.height,0,0,w,h);
    });
    this.drew = true;
    this.drewW = w; this.drewH = h;
    if (visibilityDiagnosticsEnabled) {
      visibilityRecord("sightDrawMs",performance.now()-started);
      visibilityRecord('sightRaster',{cached,width:this.buf!.width,height:this.buf!.height});
      visibilityMask("sightMask",this.buf,this.sheetVals.join('|'));
    }
  }

  /** ROOFS WEAR THE VEIL: re-composite this frame's sheet clipped to the
   *  given WORLD-space rects (the caller's transform must be the world
   *  transform — drawRoofs'). The blit replays the mapping draw() used, so
   *  a roof's dark lands pixel-identical to the street's beside it and an
   *  occluded structure reads as ONE contiguous mass instead of a bright
   *  lid floating over its own shadow. Free when the sheet didn't draw. */
  compositeOver(ctx: CanvasRenderingContext2D,
    rects: readonly { x: number; y: number; w: number; h: number }[], alpha: number): void {
    if (!this.drew || !this.buf || alpha <= 0.02 || !rects.length) return;
    ctx.save();
    ctx.beginPath();
    for (const r of rects) ctx.rect(r.x, r.y, r.w, r.h);
    ctx.clip();
    withVisibilityComposite(ctx, () => {
      ctx.globalAlpha = alpha;
      ctx.drawImage(this.buf!, 0, 0, this.buf!.width, this.buf!.height, 0, 0, this.drewW, this.drewH);
    });
    ctx.restore();
  }
}

/** Append the far-boundary ARC between two eye-relative bearings (short way,
 *  θfrom → θto), one point per ≤ arcStep radians at radius R from the eye.
 *  This is what keeps a wide silhouette honest: a chord between the extreme
 *  far points sags toward the eye as the span approaches π (the wall-press
 *  inversion); the fan holds the boundary at full reach the whole way. */
const ARC_FAN_STEPS = Math.ceil(Math.PI / SIGHT_VEIL_GEO.arcStep);

function farArcVec(sink: PathSink, px: number, py: number, startX: number, startY: number,
  spanRad: number, R: number, ox: number, oy: number, k: number): void {
  const step = spanRad / ARC_FAN_STEPS;
  const cd = Math.cos(step), sd = Math.sin(step);
  let cx = startX, sy = startY;
  const baseX = (px - ox) * k, baseY = (py - oy) * k;
  const rk = R * k;
  for (let i = 1; i < ARC_FAN_STEPS; i++) {
    const nx = cx * cd - sy * sd;
    sy = sy * cd + cx * sd;
    cx = nx;
    sink.lineTo(baseX + cx * rk, baseY + sy * rk);
  }
}

function farArc(sink: PathSink, px: number, py: number, thFrom: number,
  thTo: number, R: number, ox: number, oy: number, k: number): void {
  let d = thTo - thFrom;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  farArcVec(sink, px, py, Math.cos(thFrom), Math.sin(thFrom), d, R, ox, oy, k);
}

/** Append one edge-shadow polygon (A→B, far side swept as an eye-centered
 *  fan). Exported for the headless probe — the sheet fills this exact
 *  geometry. THE CORNER LIMIT: an eye standing ON an endpoint (pressed into
 *  a wall corner — grid collision carries the eye to the face line, so
 *  sliding along a wall crosses every run endpoint within a px) keeps the
 *  face: the push direction's limit is the edge's own line, so that
 *  direction is substituted instead of dropping the polygon. The old
 *  `la < 1 → skip` blinked the ENTIRE wall shadow off for a frame at every
 *  corner passed, and held it off while standing in the pocket — the
 *  durance/flesh "changes abruptly, reverts, changes again", and the corner
 *  that granted sight it must obscure. */
export function edgeShadowPath(sink: PathSink, ax: number, ay: number,
  bx2: number, by2: number, px: number, py: number, far: number,
  ox: number, oy: number, k: number): number {
  // All subpaths in a nonzero fill must wind the SAME way. Oppositely
  // oriented wall faces used to cancel in their overlap, cutting moving
  // bright holes through hidden ground. Match the disc builder's winding;
  // rect shadows delegate here, so mixed body buckets obey the same union.
  if ((ax - px) * (by2 - py) - (ay - py) * (bx2 - px) > 0) {
    const x = ax, y = ay; ax = bx2; ay = by2; bx2 = x; by2 = y;
  }
  const dax = ax - px, day = ay - py;
  const dbx = bx2 - px, dby = by2 - py;
  const el = Math.hypot(bx2 - ax, by2 - ay);
  if (el < 0.5) return 0;                        // zero-length edge
  let la = Math.hypot(dax, day), lb = Math.hypot(dbx, dby);
  // Raw directions are numerically sound down to fractions of a px — an eye
  // rounding a free wall end honestly PEELS the far side fast (real corner
  // peeking), and freezing the direction near the endpoint would snap it
  // back in one frame instead. Only the measure-zero exact hit substitutes
  // the along-edge limit (an inner corner's other face covers its side via
  // faceSlack either way).
  let uax: number, uay: number, ubx: number, uby: number;
  if (la < 1e-4) { uax = (ax - bx2) / el; uay = (ay - by2) / el; la = 1e-4; }
  else { uax = dax / la; uay = day / la; }
  if (lb < 1e-4) { ubx = (bx2 - ax) / el; uby = (by2 - ay) / el; lb = 1e-4; }
  else { ubx = dbx / lb; uby = dby / lb; }
  const fax = ax + uax * far, fay = ay + uay * far;
  const fbx = bx2 + ubx * far, fby = by2 + uby * far;
  sink.moveTo((ax - ox) * k, (ay - oy) * k);
  sink.lineTo((bx2 - ox) * k, (by2 - oy) * k);
  sink.lineTo((fbx - ox) * k, (fby - oy) * k);
  // Fan radius rides past both endpoint anchors so the swept boundary never
  // dips inside them; overshoot beyond `far` is invisible (far already
  // clears the screen by farSlack).
  const R = (far + Math.max(la, lb)) / Math.cos(SIGHT_VEIL_GEO.arcStep / 2);
  farArc(sink, px, py, Math.atan2(uby, ubx), Math.atan2(uay, uax), R, ox, oy, k);
  sink.lineTo((fax - ox) * k, (fay - oy) * k);
  sink.closePath();
  return 1;
}

/** Resolve one contact-adjusted eye for wall pixels and visual queries. At joined faces,
 *  independent normal nudges give their shared endpoint DIFFERENT bearing
 *  angles and open a bright wedge through the corner. Resolve the nearby
 *  axis-aligned face constraints together before casting either shadow.
 *  Finite segment bounds keep distant collinear walls from moving the eye. */
export function wallContactEye(edges: readonly OccEdge[], px: number, py: number): Pt {
  const slack = SIGHT_VEIL_GEO.faceSlack, offset = SIGHT_VEIL_GEO.faceOffset;
  let minX = -Infinity, maxX = Infinity, minY = -Infinity, maxY = Infinity;
  for (const e of edges) {
    const dot = e.nx * (px - e.ax) + e.ny * (py - e.ay);
    if (dot <= -slack || dot >= offset) continue;
    if (e.nx) {
      if (py < Math.min(e.ay, e.by) - slack || py > Math.max(e.ay, e.by) + slack) continue;
      if (e.nx > 0) minX = Math.max(minX, e.ax + offset);
      else maxX = Math.min(maxX, e.ax - offset);
    } else {
      if (px < Math.min(e.ax, e.bx) - slack || px > Math.max(e.ax, e.bx) + slack) continue;
      if (e.ny > 0) minY = Math.max(minY, e.ay + offset);
      else maxY = Math.min(maxY, e.ay - offset);
    }
  }
  // An impossible opposing pair (e.g. an eye inside a sealed seam) has no
  // common open side; retain the per-face fallback on that axis. Resolution
  // is independent of cache ordering and carries no previous-frame state.
  if (minX <= maxX) px = Math.max(minX, Math.min(maxX, px));
  if (minY <= maxY) py = Math.max(minY, Math.min(maxY, py));
  return { x: px, y: py };
}

/** Draw and visibility queries share one contact resolver. */
export function wallShadowPath(sink: PathSink, edges: readonly OccEdge[], px: number,
  py: number, far: number, ox: number, oy: number, k: number): number {
  const eye = wallContactEye(edges, px, py);
  let n = 0;
  for (const e of edges) n += edgeShadowForEye(sink, e, eye.x, eye.y, far, ox, oy, k);
  return n;
}

/** One face's facing law and on-plane fallback. The wall union resolves
 *  contact at joined faces first; this also supports an isolated face. */
export function edgeShadowForEye(sink: PathSink, e: OccEdge, px: number,
  py: number, far: number, ox: number, oy: number, k: number): number {
  const dot = e.nx * (px - e.ax) + e.ny * (py - e.ay);
  if (dot <= -SIGHT_VEIL_GEO.faceSlack) return 0;
  if (dot < SIGHT_VEIL_GEO.faceOffset) {
    const push = SIGHT_VEIL_GEO.faceOffset - dot;
    px += e.nx * push; py += e.ny * push;
  }
  return edgeShadowPath(sink, e.ax, e.ay, e.bx, e.by, px, py, far, ox, oy, k);
}

/** Append a disc body's shadow wedge: tangent mouth, body-scaled reach
 *  (castLen × the graded strength), far side fanned at the reach arc. MELT:
 *  reach fades across the last few px of surface distance, so a displaced
 *  eye entering the body never pops the wedge — as d → r the tangent mouth
 *  and the reach both collapse. Exported for the headless probe. */
export function discShadowPath(sink: PathSink, cx: number, cy: number,
  r: number, s: number, px: number, py: number, far: number,
  ox: number, oy: number, k: number): number {
  const dx = cx - px, dy = cy - py;
  const d2 = dx * dx + dy * dy;
  const d = Math.sqrt(d2);
  const reach = discShadowReach(d, r, s, far);
  if (reach <= 0) return 0;
  const sin = r / d, cos = Math.sqrt(Math.max(0, 1 - sin * sin));
  const L = d * cos;
  if (reach <= L + 0.5) return 0;  // fully melted: the wedge has no length left
  const ux = dx / d, uy = dy / d;
  const t1x = ux * cos - uy * sin, t1y = ux * sin + uy * cos;
  const t2x = ux * cos + uy * sin, t2y = -ux * sin + uy * cos;
  sink.moveTo((px + t1x * L - ox) * k, (py + t1y * L - oy) * k);
  sink.lineTo((px + t2x * L - ox) * k, (py + t2y * L - oy) * k);
  sink.lineTo((px + t2x * reach - ox) * k, (py + t2y * reach - oy) * k);
  farArcVec(sink, px, py, t2x, t2y, 2 * Math.asin(Math.min(1, sin)), reach, ox, oy, k);
  sink.lineTo((px + t1x * reach - ox) * k, (py + t1y * reach - oy) * k);
  sink.closePath();
  return 1;
}

/** The same finite/melting shadow range for raster and reveal queries. */
function discShadowReach(d: number, r: number, s: number, far: number): number {
  if (d * d <= r * r + 1) return 0;
  const melt = Math.min(1, (d - r) / SIGHT_VEIL_GEO.surfaceFeather);
  const reach = Math.min(far, d + castLen(r, s)) * melt;
  return reach > Math.sqrt(Math.max(0, d * d - r * r)) + .5 ? reach : 0;
}

/** Append an oriented-rect body's shadow: the two bearing-extreme corners
 *  from the eye pushed to a body-scaled reach, far side fanned. MELT rides
 *  the eye's distance to the slab's SURFACE (the disc rule, oriented) — the
 *  old span-based melt engaged hw·tan(feather) px off any LONG face, i.e.
 *  at ordinary press distance against a wall slab. Exported for the probe. */
export function rectShadowPath(sink: PathSink, r: OccRectLike,
  px: number, py: number, far: number, ox: number, oy: number, k: number): number {
  const g = rectShadowGeometry(r, px, py, far);
  if (!g) return 0;
  // Unlike wall edges, a prop's reach is an absolute distance from the eye.
  // Adding it to both corner positions overextended the painted shadow past
  // the range used to reveal actors and labels.
  const la = Math.hypot(g.minX - px, g.minY - py), lb = Math.hypot(g.maxX - px, g.maxY - py);
  const ax = (g.minX - px) / la, ay = (g.minY - py) / la;
  const bx = (g.maxX - px) / lb, by = (g.maxY - py) / lb;
  sink.moveTo((g.maxX - ox) * k, (g.maxY - oy) * k);
  sink.lineTo((g.minX - ox) * k, (g.minY - oy) * k);
  sink.lineTo((px + ax * g.reach - ox) * k, (py + ay * g.reach - oy) * k);
  farArc(sink, px, py, Math.atan2(ay, ax), Math.atan2(by, bx), g.reach, ox, oy, k);
  sink.lineTo((px + bx * g.reach - ox) * k, (py + by * g.reach - oy) * k);
  sink.closePath();
  return 1;
}

function rectShadowGeometry(r: OccRectLike, px: number, py: number, far: number) {
  const cos = Math.cos(r.rot), sin = Math.sin(r.rot);
  // Surface distance in the slab's local frame (0 inside).
  const rx = px - r.x, ry = py - r.y;
  const lx = rx * cos + ry * sin, ly = -rx * sin + ry * cos;
  const ddx = Math.max(0, Math.abs(lx) - r.hw), ddy = Math.max(0, Math.abs(ly) - r.hh);
  const sd = Math.hypot(ddx, ddy);
  const melt = Math.min(1, sd / SIGHT_VEIL_GEO.surfaceFeather);
  if (melt <= 0) return null;         // the eye is inside (or on) the slab
  const base = Math.atan2(r.y - py, r.x - px);
  let minD = Infinity, maxD = -Infinity;
  let minX = 0, minY = 0, maxX = 0, maxY = 0;
  for (let i = 0; i < 4; i++) {
    const sx = i & 1 ? r.hw : -r.hw, sy = i & 2 ? r.hh : -r.hh;
    const cx = r.x + sx * cos - sy * sin, cy = r.y + sx * sin + sy * cos;
    let d = Math.atan2(cy - py, cx - px) - base;
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    if (d < minD) { minD = d; minX = cx; minY = cy; }
    if (d > maxD) { maxD = d; maxX = cx; maxY = cy; }
  }
  if (maxD - minD >= Math.PI) return null;   // degenerate (eye on a face plane)
  const reach = Math.min(far, Math.hypot(r.x - px, r.y - py) + castLen(r.boundR, r.s)) * melt;
  if (reach <= Math.max(Math.hypot(minX - px, minY - py), Math.hypot(maxX - px, maxY - py)) + .5) return null;
  return { minX, minY, maxX, maxY, reach };
}

/** The rect fields the shadow builder needs (structural, for the probe). */
export interface OccRectLike {
  x: number; y: number; hw: number; hh: number; rot: number; boundR: number; s: number;
}

/** Does the segment (P → P+Q, squared length len2) cross the circle? The
 *  occlusion test the queries share with the drawn wedges. */
function segHitsCircle(px: number, py: number, qx: number, qy: number,
  len2: number, cx: number, cy: number, r: number): boolean {
  const wx = cx - px, wy = cy - py;
  let t = (wx * qx + wy * qy) / len2;
  if (t < 0) t = 0; else if (t > 1) t = 1;
  const dx = wx - qx * t, dy = wy - qy * t;
  return dx * dx + dy * dy < r * r;
}

/** Does the segment (P → P+Q) cross the oriented slab? The EXACT rect
 *  mirror of segHitsCircle: the segment enters the slab's local frame
 *  through the SAME rotation rectShadowPath spins its corners by (and the
 *  melt measures surface distance in), then a standard slab clip walks
 *  both axes. Runs only behind the boundR broad phase. */
function segHitsOBB(px: number, py: number, qx: number, qy: number,
  r: { x: number; y: number; hw: number; hh: number; rot: number }): boolean {
  const cos = Math.cos(r.rot), sin = Math.sin(r.rot);
  const sx = px - r.x, sy = py - r.y;
  const lx = sx * cos + sy * sin, ly = -sx * sin + sy * cos;
  const dx = qx * cos + qy * sin, dy = -qx * sin + qy * cos;
  let t0 = 0, t1 = 1;
  // X slab, then Y slab (unrolled — this sits on the per-query hot path).
  if (Math.abs(dx) < 1e-9) {
    if (Math.abs(lx) > r.hw) return false;
  } else {
    let ta = (-r.hw - lx) / dx, tb = (r.hw - lx) / dx;
    if (ta > tb) { const t = ta; ta = tb; tb = t; }
    if (ta > t0) t0 = ta;
    if (tb < t1) t1 = tb;
    if (t0 > t1) return false;
  }
  if (Math.abs(dy) < 1e-9) {
    if (Math.abs(ly) > r.hh) return false;
  } else {
    let ta = (-r.hh - ly) / dy, tb = (r.hh - ly) / dy;
    if (ta > tb) { const t = ta; ta = tb; tb = t; }
    if (ta > t0) t0 = ta;
    if (tb < t1) t1 = tb;
    if (t0 > t1) return false;
  }
  return true;
}
