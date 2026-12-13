import { PASSIVE_EMBLEM_MOTIFS, type PassiveEmblemMotif } from '../data/passiveMajorEmblems';
import { PASSIVE_TREE_ROUTE_CFG } from '../data/passiveTreeLayoutConfig';
import { passiveTreeNodeRadius } from '../data/passiveTreePresentation';
import {
  RING1_INNER_R,
  RING2_INNER_R,
  STAR_RING_STEPS,
  STAR_RING_STEP_DEG,
  isDefaultRingRotations,
  rotateStarPoint,
  rotatedNodePos,
  starNodeRing,
  type StarRingRotations,
} from '../data/passiveRingRotation';
import { PASSIVE_NODES, STAR_CENTER, type PassiveNode } from '../data/passives';
import { VOCATIONS } from '../data/vocations';
import { hash01 } from '../engine/hash';
import { ICON_SUBJECTS, type IconLayer, type IconSubject } from '../render/skillIconArt';
import { valueNoise } from '../render/vis/color';
import { currentInterfaceTokens } from './interfaceStyle';
import {
  PASSIVE_NODE_SILHOUETTES,
  PASSIVE_NODE_STATE_STYLES,
  PASSIVE_RIM_INLAYS,
  passiveNodeTint,
  resolvePassiveNodeVisual,
} from './passiveNodeConfig';
import type { PassiveTreeRoute } from './passiveTreeRoutes';

export interface ViewBoxRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface StaticRealmOverviewSource {
  stdNodes: PassiveNode[];
  stdEdges: { a: PassiveNode; b: PassiveNode; skel: boolean; routeKey: string }[];
  passiveRoutes: Map<string, PassiveTreeRoute>;
}

export interface TreeStageNodeEntry {
  stateKey: string;
  circle: SVGCircleElement;
  node: PassiveNode;
}

export interface TreeStageSeamEntry {
  baseA: string;
  baseB: string;
  route: { a: string; b: string; active: boolean; skel: boolean; face: SVGPathElement };
}

export interface TreeStageVocationEdge {
  a: string;
  b: string;
  color: string;
  active: boolean;
}

export interface TreeStageRenderContext {
  realm: string;
  treeBox: { minX: number; minY: number; w: number; h: number };
  source: StaticRealmOverviewSource | null;
  nodes: ReadonlyMap<string, TreeStageNodeEntry>;
  seams: readonly TreeStageSeamEntry[];
  vocationEdges: readonly TreeStageVocationEdge[];
  allocated: ReadonlySet<string>;
  vocations: readonly string[];
  rotation: StarRingRotations;
  astrolabeOpen: boolean;
  refundMode: boolean;
  searchQuery: string;
}

interface CompiledGlyphStroke {
  path: Path2D;
  useSymbol: boolean;
  width: number;
}

interface CompiledGlyph {
  fillPath: Path2D | null;
  fillOutlineWidth: number;
  strokes: CompiledGlyphStroke[];
}

interface CompiledMotif {
  path: Path2D;
  tx: number;
  ty: number;
  scale: number;
}

interface PreparedRoute {
  path: Path2D;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  backingW: number;
  faceW: number;
  faceColor: string;
  alpha: number;
}

interface PreparedNode {
  x: number;
  y: number;
  r: number;
  isCircle: boolean;
  silhouettePath: Path2D | null;
  dark: string;
  face: string;
  rim: string;
  rimW: number;
  outerW: number;
  inner: string;
  innerW: number;
  innerOpacity: number;
  metal: boolean;
  enamel: boolean;
  ink: string;
  symbol: string;
  choice: boolean;
  allocated: boolean;
  available: boolean;
  alpha: number;
  inlayPath: Path2D | null;
  motif: CompiledMotif | null;
  glyph: CompiledGlyph | null;
  keystone: boolean;
}

interface PortraitArtSpec {
  href: string;
  img: HTMLImageElement | null;
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  opacity: number;
  fadeStart: number;
  haloX: number;
  haloY: number;
  haloR: number;
  haloOpacity: number;
  haloColor: string;
  ringR: number;
  ringOpacity: number;
}

interface PreparedRealmScene {
  key: string;
  revision: number;
  ob: ViewBoxRect;
  surfaceColor: string;
  astrolabeOpen: boolean;
  realm: string;
  portrait: PortraitArtSpec | null;
  routes: PreparedRoute[];
  nodes: PreparedNode[];
  cellRoutes: Int32Array[];
  cellNodes: Int32Array[];
  routeVisit: Uint32Array;
  nodeVisit: Uint32Array;
  visitClock: number;
  overviewReady: boolean;
}

interface StageGeometry {
  W: number;
  H: number;
  dpr: number;
  qx0: number;
  qy0: number;
  qx1: number;
  qy1: number;
  ix0: number;
  iy0: number;
  ix1: number;
  iy1: number;
}

const OVERVIEW_PX = 2048;
const GRID_DIM = 16;
const FEATHER_PX = 38;
const SETTLE_DURATION_MS = 260;
const EROSION_BUDGET_PX = 144_000;
const EROSION_MAX_SIDE = 680;
const EROSION_EDGE_WIDTH = 2;
const EROSION_SEED = 173;
const TEAR_SIZE = 256;
const TAU = Math.PI * 2;
const CHOICE_DASH = [3.5, 2.4];
const RING_DASH = [14, 14];
const PORTRAIT_RING_DASH = [2, 9];
const EMPTY_DASH: number[] = [];

interface CachedPortraitEntry {
  img: HTMLImageElement;
  waiters: Set<() => void>;
}

const routePathMemo = new WeakMap<PassiveTreeRoute, Path2D>();
const rotatedRoutePathCache = new Map<string, Path2D>();
const silhouettePathCache = new Map<string, Path2D>();
const inlayPathCache = new Map<string, Path2D>();
const motifCache = new Map<string, CompiledMotif>();
const glyphCache = new Map<string, CompiledGlyph>();
const portraitImageCache = new Map<string, CachedPortraitEntry>();

let earnedCheckPath: Path2D | null = null;
let availableCrownPath: Path2D | null = null;
let enamelSheenPath: Path2D | null = null;
let tearFieldLut: Float32Array | null = null;
let mistTileCanvas: HTMLCanvasElement | null = null;
let mistTileKey = '';
let mistTilePattern: CanvasPattern | null = null;
let erosionPoolW = 0;
let erosionPoolH = 0;
let erosionHoleImg: ImageData | null = null;
let erosionRimImg: ImageData | null = null;
let erosionArrival = new Uint8Array(0);
let erosionSortedIdx = new Uint32Array(0);
const erosionCounts = new Uint32Array(256);
const erosionOffsets = new Uint32Array(257);
const erosionBucketMinY = new Uint16Array(256);
const erosionBucketMaxY = new Uint16Array(256);
let colorParseCtx: CanvasRenderingContext2D | null = null;
const packedColorCache = new Map<string, number>();

function ensureSharedUnitPaths(): void {
  if (typeof Path2D === 'undefined' || earnedCheckPath) return;
  earnedCheckPath = new Path2D('M9.8 20l1.5 1.4 3-3');
  availableCrownPath = new Path2D('M8 2.8L12 1.2L16 2.8');
  enamelSheenPath = new Path2D('M7 5Q12 2 17 5L12 7Z');
}

function getSilhouettePath(name: string): Path2D | null {
  if (typeof Path2D === 'undefined') return null;
  let p = silhouettePathCache.get(name);
  if (p) return p;
  const spec = PASSIVE_NODE_SILHOUETTES[name];
  if (!spec) return null;
  p = new Path2D(spec.path);
  silhouettePathCache.set(name, p);
  return p;
}

function getInlayPath(name: string | undefined): Path2D | null {
  if (!name || name === 'plain' || typeof Path2D === 'undefined') return null;
  let p = inlayPathCache.get(name);
  if (p) return p;
  const raw = PASSIVE_RIM_INLAYS[name as keyof typeof PASSIVE_RIM_INLAYS];
  if (!raw) return null;
  p = new Path2D(raw);
  inlayPathCache.set(name, p);
  return p;
}

function getCompiledMotif(name: PassiveEmblemMotif | null | undefined): CompiledMotif | null {
  if (!name || typeof Path2D === 'undefined' || !Object.hasOwn(PASSIVE_EMBLEM_MOTIFS, name)) return null;
  let m = motifCache.get(name);
  if (m) return m;
  const spec = PASSIVE_EMBLEM_MOTIFS[name];
  const match = /translate\(([-0-9.]+)[ ,]+([-0-9.]+)\)\s*scale\(([-0-9.]+)\)/.exec(spec.subject);
  m = {
    path: new Path2D(spec.path),
    tx: match ? +match[1] : 0,
    ty: match ? +match[2] : 0,
    scale: match ? +match[3] : 1,
  };
  motifCache.set(name, m);
  return m;
}

function getCompiledGlyph(icon: IconSubject, symbolsMode: string): CompiledGlyph | null {
  if (typeof Path2D === 'undefined') return null;
  const key = `${icon}|${symbolsMode}`;
  const hit = glyphCache.get(key);
  if (hit) return hit;
  const layers = ICON_SUBJECTS[icon] as IconLayer[] | undefined;
  if (!layers?.length) return null;
  const anyFill = layers.some(l => l.fill);
  const outline = symbolsMode === 'outline';
  const bold = symbolsMode === 'bold';

  let fillPath: Path2D | null = null;
  const strokeBuckets = new Map<string, CompiledGlyphStroke>();
  for (let i = 0; i < layers.length; i++) {
    const layer = layers[i];
    const solid = !!layer.fill;
    if (bold && !solid && anyFill) continue;
    const filled = solid && !outline;
    const useSymbol = solid || outline || !anyFill;
    const width = outline ? 1.9 : solid ? 0.85 : layer.width ?? 1.5;
    if (filled) {
      if (!fillPath) fillPath = new Path2D();
      fillPath.addPath(new Path2D(layer.path));
    } else {
      const sk = `${useSymbol ? 1 : 0}|${width}`;
      let sb = strokeBuckets.get(sk);
      if (!sb) {
        sb = { path: new Path2D(), useSymbol, width };
        strokeBuckets.set(sk, sb);
      }
      sb.path.addPath(new Path2D(layer.path));
    }
  }
  const compiled: CompiledGlyph = {
    fillPath,
    fillOutlineWidth: outline ? 1.9 : 0.85,
    strokes: [...strokeBuckets.values()],
  };
  if (glyphCache.size >= 1024) glyphCache.delete(glyphCache.keys().next().value!);
  glyphCache.set(key, compiled);
  return compiled;
}

function getRoutePath2D(route: PassiveTreeRoute): Path2D | null {
  if (typeof Path2D === 'undefined') return null;
  let cached = routePathMemo.get(route);
  if (cached) return cached;
  const pts = route.points;
  const d = route.d ?? (pts.length ? pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(3)} ${p.y.toFixed(3)}`).join(' ') : '');
  if (!d) return null;
  route.d = d;
  cached = new Path2D(d);
  routePathMemo.set(route, cached);
  return cached;
}

function getRotatedRoutePath2D(
  realm: string,
  routeKey: string,
  route: PassiveTreeRoute,
  steps: number,
): { path: Path2D; minX: number; minY: number; maxX: number; maxY: number } | null {
  if (typeof Path2D === 'undefined' || !route.points.length) return null;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const pts = route.points;
  if (steps === 0) {
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
    const p2d = getRoutePath2D(route);
    return p2d ? { path: p2d, minX, minY, maxX, maxY } : null;
  }
  const cacheKey = `${realm}|${routeKey}|${steps}`;
  let p2d = rotatedRoutePathCache.get(cacheKey);
  const needBuild = !p2d;
  if (needBuild) p2d = new Path2D();
  for (let i = 0; i < pts.length; i++) {
    const rp = rotateStarPoint(pts[i], steps);
    if (rp.x < minX) minX = rp.x;
    if (rp.y < minY) minY = rp.y;
    if (rp.x > maxX) maxX = rp.x;
    if (rp.y > maxY) maxY = rp.y;
    if (needBuild) {
      if (i === 0) p2d!.moveTo(rp.x, rp.y);
      else p2d!.lineTo(rp.x, rp.y);
    }
  }
  if (needBuild) {
    if (rotatedRoutePathCache.size >= 16_384) rotatedRoutePathCache.clear();
    rotatedRoutePathCache.set(cacheKey, p2d!);
  }
  return { path: p2d!, minX, minY, maxX, maxY };
}

function parseBoundsFromPathD(d: string): { minX: number; minY: number; maxX: number; maxY: number } {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const re = /[-+]?(?:\d+\.?\d*|\.\d+)/g;
  let m: RegExpExecArray | null;
  let isX = true;
  while ((m = re.exec(d)) !== null) {
    const v = +m[0];
    if (isX) {
      if (v < minX) minX = v;
      if (v > maxX) maxX = v;
    } else {
      if (v < minY) minY = v;
      if (v > maxY) maxY = v;
    }
    isX = !isX;
  }
  if (!Number.isFinite(minX)) return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  return { minX, minY, maxX, maxY };
}

/** Shared procedural parchment-tear noise LUT matching `passiveEntrance.ts`. */
function ensureTearField(): Float32Array {
  if (tearFieldLut) return tearFieldLut;
  const out = new Float32Array(TEAR_SIZE * TEAR_SIZE);
  const sites = Array.from({ length: 9 }, (_, i) => ({
    x: (i % 3 + 0.18 + 0.64 * hash01(i, 0, EROSION_SEED)) / 3,
    y: (Math.floor(i / 3) + 0.18 + 0.64 * hash01(i, 1, EROSION_SEED)) / 3,
    bias: 0.14 * (hash01(i, 2, EROSION_SEED) - 0.5),
  }));
  const invU32 = 1 / 4294967296;
  const seamSeed = Math.imul(EROSION_SEED + 1, 69068069) | 0;
  for (let y = 0; y < TEAR_SIZE; y++) {
    const v = (y + 0.5) / TEAR_SIZE;
    const ySeam = (Math.imul(y, 668265263) + seamSeed) | 0;
    for (let x = 0; x < TEAR_SIZE; x++) {
      const u = (x + 0.5) / TEAR_SIZE;
      let siteDist = 1;
      for (let s = 0; s < sites.length; s++) {
        const site = sites[s];
        let dx = Math.abs(u - site.x);
        let dy = Math.abs(v - site.y);
        if (dx > 0.5) dx = 1 - dx;
        if (dy > 0.5) dy = 1 - dy;
        const d = Math.sqrt(dx * dx + dy * dy) + site.bias;
        if (d < siteDist) siteDist = d;
      }
      const coarse = valueNoise(u * 9.5, v * 9.5, EROSION_SEED) - 0.5;
      const mid = valueNoise(u * 21, v * 21, EROSION_SEED + 19) - 0.5;
      let hs = (Math.imul(x, 374761393) + ySeam) | 0;
      hs = Math.imul(hs ^ (hs >>> 13), 1274126177);
      const fine = ((hs ^ (hs >>> 16)) >>> 0) * invU32 - 0.5;
      out[y * TEAR_SIZE + x] = Math.max(0, Math.min(1, 0.44 + 0.55 * (siteDist - 0.18) + coarse * 0.34 + mid * 0.16 + fine * 0.06));
    }
  }
  tearFieldLut = out;
  return out;
}

function packColorWithAlpha(cssColor: string, alpha01: number): number {
  const key = `${cssColor}|${alpha01.toFixed(3)}`;
  const hit = packedColorCache.get(key);
  if (hit !== undefined) return hit;
  if (!colorParseCtx && typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = 1;
    c.height = 1;
    colorParseCtx = c.getContext('2d', { willReadFrequently: true });
  }
  if (!colorParseCtx) return 0x70586c7a;
  colorParseCtx.clearRect(0, 0, 1, 1);
  colorParseCtx.fillStyle = cssColor;
  colorParseCtx.fillRect(0, 0, 1, 1);
  const d = colorParseCtx.getImageData(0, 0, 1, 1).data;
  const a = Math.max(0, Math.min(255, Math.round(alpha01 * 255)));
  const packed = ((a << 24) | (d[2] << 16) | (d[1] << 8) | d[0]) >>> 0;
  if (packedColorCache.size >= 512) packedColorCache.delete(packedColorCache.keys().next().value!);
  packedColorCache.set(key, packed);
  return packed;
}

function sampleTearBilinear(tear: Float32Array, u: number, v: number): number {
  const mask = TEAR_SIZE - 1;
  const fx = u - Math.floor(u);
  const fy = v - Math.floor(v);
  const sx = fx * TEAR_SIZE;
  const sy = fy * TEAR_SIZE;
  const x0 = Math.floor(sx) & mask;
  const y0 = Math.floor(sy) & mask;
  const x1 = (x0 + 1) & mask;
  const y1 = (y0 + 1) & mask;
  const tx = sx - Math.floor(sx);
  const ty = sy - Math.floor(sy);
  const r0 = y0 * TEAR_SIZE;
  const r1 = y1 * TEAR_SIZE;
  const top = tear[r0 + x0] + (tear[r0 + x1] - tear[r0 + x0]) * tx;
  const bot = tear[r1 + x0] + (tear[r1 + x1] - tear[r1 + x0]) * tx;
  return top + (bot - top) * ty;
}

function ensureMistTile(surface: string, raised: string): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const key = `${surface}|${raised}`;
  if (mistTileCanvas && mistTileKey === key) return mistTileCanvas;
  mistTileKey = key;
  if (!mistTileCanvas) {
    mistTileCanvas = document.createElement('canvas');
    mistTileCanvas.width = TEAR_SIZE;
    mistTileCanvas.height = TEAR_SIZE;
  }
  const ctx = mistTileCanvas.getContext('2d');
  if (!ctx) return null;
  const c0 = packColorWithAlpha(surface, 1);
  const c1 = packColorWithAlpha(raised, 1);
  const r0 = c0 & 0xff, g0 = (c0 >>> 8) & 0xff, b0 = (c0 >>> 16) & 0xff;
  const r1 = c1 & 0xff, g1 = (c1 >>> 8) & 0xff, b1 = (c1 >>> 16) & 0xff;

  const img = ctx.createImageData(TEAR_SIZE, TEAR_SIZE);
  const u32 = new Uint32Array(img.data.buffer);
  const tear = ensureTearField();
  for (let i = 0; i < tear.length; i++) {
    const t = tear[i];
    const mix = Math.max(0, Math.min(1, (t - 0.22) * 0.95));
    const warm = Math.max(0, t - 0.68) * 0.35;
    const r = Math.min(255, Math.round(r0 + (r1 - r0) * mix + (208 - r1) * warm));
    const g = Math.min(255, Math.round(g0 + (g1 - g0) * mix + (188 - g1) * warm));
    const b = Math.min(255, Math.round(b0 + (b1 - b0) * mix + (146 - b1) * warm));
    const a = Math.round(52 + t * 44); // ~20%–37% smooth parchment mist
    u32[i] = ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
  }
  ctx.putImageData(img, 0, 0);
  return mistTileCanvas;
}

function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * GPU-composited pan/zoom & organic parchment-erosion stage for `#tree-svg`.
 *
 * During continuous drag-pan and wheel-zoom gestures:
 * 1. `#tree-svg` translates and scales on the GPU compositor (`translate3d` + `scale`)
 *    so the 51,000-element SVG never re-rasterizes per frame.
 * 2. Any viewport margin newly uncovered outside the shifted `#tree-svg` quad is
 *    drawn at native HiDPI resolution using exact authored silhouettes, branch-theme
 *    palettes, available/allocated rims, glyphs, rotated Astrolabe rings, and
 *    background artwork, softly feathered across `#tree-svg`'s edge with a subtle
 *    folio-parchment mist so there is never an empty void or hard clip seam.
 * 3. When panning pauses mid-hold or settles on release/wheel-idle, `#tree-svg`
 *    commits its crisp vector `viewBox` immediately (`t = 0ms`, preserving instant
 *    clicks and hover tooltips) while the `pointer-events: none` stage overlay
 *    organically erodes away over ~235ms with the same parchment-puncture &
 *    `--inv-edge` cut-rim visual language as `passiveEntrance.ts`.
 */
export class TreeViewportStage {
  private committed: ViewBoxRect;
  private viewportSize: { width: number; height: number } | null = null;
  private backdropVisible = false;
  private overviewCanvas: HTMLCanvasElement | null = null;
  private preparedScene: PreparedRealmScene | null = null;
  private sceneRevision = 1;
  private lastGeometry: StageGeometry | null = null;

  private settleRaf = 0;
  private holeCanvas: HTMLCanvasElement | null = null;
  private rimCanvas: HTMLCanvasElement | null = null;
  private readonly hoverSvg: SVGSVGElement | null;
  private readonly portraitUnsubscribers: (() => void)[] = [];
  private destroyed = false;

  constructor(
    private readonly viewport: HTMLElement,
    private readonly svg: SVGSVGElement,
    private readonly backdrop: HTMLCanvasElement | null,
    initialViewBox: ViewBoxRect,
  ) {
    this.committed = { ...initialViewBox };
    this.hoverSvg = viewport.querySelector<SVGSVGElement>(':scope > #tree-hover-svg');
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.cancelSettle();
    for (const unsub of this.portraitUnsubscribers) unsub();
    this.portraitUnsubscribers.length = 0;
    this.preparedScene = null;
    this.lastGeometry = null;
    if (this.overviewCanvas) {
      this.overviewCanvas.width = 0;
      this.overviewCanvas.height = 0;
      this.overviewCanvas = null;
    }
    if (this.holeCanvas) {
      this.holeCanvas.width = 0;
      this.holeCanvas.height = 0;
      this.holeCanvas = null;
    }
    if (this.rimCanvas) {
      this.rimCanvas.width = 0;
      this.rimCanvas.height = 0;
      this.rimCanvas = null;
    }
    if (this.backdrop) {
      this.backdrop.style.opacity = '0';
      this.backdrop.width = 0;
      this.backdrop.height = 0;
    }
    this.backdropVisible = false;
  }

  captureViewportSize(): { width: number; height: number } {
    if (this.viewportSize && this.viewportSize.width > 0 && this.viewportSize.height > 0) {
      return this.viewportSize;
    }
    const r = this.viewport.getBoundingClientRect();
    const size = { width: r.width, height: r.height };
    if (size.width > 0 && size.height > 0) this.viewportSize = size;
    return size;
  }

  invalidateViewportSize(): void {
    this.viewportSize = null;
  }

  invalidateOverview(): void {
    this.sceneRevision++;
    if (this.preparedScene) this.preparedScene.overviewReady = false;
  }

  private cancelSettle(): void {
    if (this.settleRaf !== 0) {
      cancelAnimationFrame(this.settleRaf);
      this.settleRaf = 0;
    }
  }

  private hideBackdropImmediate(): void {
    this.cancelSettle();
    this.lastGeometry = null;
    if (this.backdropVisible && this.backdrop) {
      this.backdrop.style.opacity = '0';
      this.backdropVisible = false;
    }
  }

  /** Immediate non-animated commit for resizes, realm switches, and refreshes. */
  commitViewBox(box: ViewBoxRect, boxAttr: string): void {
    this.hideBackdropImmediate();
    if (this.svg.style.transform !== '') this.svg.style.transform = '';
    if (this.hoverSvg && this.hoverSvg.style.transform !== '') this.hoverSvg.style.transform = '';
    this.committed = { x: box.x, y: box.y, w: box.w, h: box.h };
    if (this.svg.getAttribute('viewBox') !== boxAttr) {
      this.svg.setAttribute('viewBox', boxAttr);
    }
    if (this.hoverSvg && this.hoverSvg.getAttribute('viewBox') !== boxAttr) {
      this.hoverSvg.setAttribute('viewBox', boxAttr);
    }
  }

  /**
   * Commit `#tree-svg`'s `viewBox` synchronously (so hit-testing, tooltips, and
   * clicks are immediately live) while dissolving any newly charted margin
   * organically via the `passiveEntrance`-inspired parchment erosion effect.
   */
  settleViewBox(box: ViewBoxRect, boxAttr: string): void {
    this.cancelSettle();
    if (this.svg.style.transform !== '') this.svg.style.transform = '';
    if (this.hoverSvg && this.hoverSvg.style.transform !== '') this.hoverSvg.style.transform = '';
    this.committed = { x: box.x, y: box.y, w: box.w, h: box.h };
    if (this.svg.getAttribute('viewBox') !== boxAttr) {
      this.svg.setAttribute('viewBox', boxAttr);
    }
    if (this.hoverSvg && this.hoverSvg.getAttribute('viewBox') !== boxAttr) {
      this.hoverSvg.setAttribute('viewBox', boxAttr);
    }
    const geom = this.lastGeometry;
    this.lastGeometry = null;
    if (!this.backdropVisible || !this.backdrop || !geom || prefersReducedMotion()) {
      this.hideBackdropImmediate();
      return;
    }
    this.startErosionSettle(geom);
  }

  applyInteractive(live: ViewBoxRect, boxAttr: string, context: TreeStageRenderContext): void {
    this.cancelSettle();
    const size = this.captureViewportSize();
    const W = size.width, H = size.height;
    const c = this.committed;
    if (W <= 0 || H <= 0 || c.w <= 0 || c.h <= 0 || live.w <= 0 || live.h <= 0) {
      this.commitViewBox(live, boxAttr);
      return;
    }
    const s0 = Math.min(W / c.w, H / c.h);
    const ox0 = (W - c.w * s0) * 0.5 - c.x * s0;
    const oy0 = (H - c.h * s0) * 0.5 - c.y * s0;

    const s1 = Math.min(W / live.w, H / live.h);
    const ox1 = (W - live.w * s1) * 0.5 - live.x * s1;
    const oy1 = (H - live.h * s1) * 0.5 - live.y * s1;

    const k = s1 / s0;
    const tx = ox1 - k * ox0;
    const ty = oy1 - k * oy0;

    const xf = `translate3d(${tx.toFixed(2)}px,${ty.toFixed(2)}px,0) scale(${k.toFixed(5)})`;
    this.svg.style.transform = xf;
    if (this.hoverSvg) this.hoverSvg.style.transform = xf;

    const leftExposed = tx > 0.5;
    const topExposed = ty > 0.5;
    const rightExposed = (tx + W * k) < (W - 0.5);
    const bottomExposed = (ty + H * k) < (H - 0.5);
    const exposesEdge = leftExposed || topExposed || rightExposed || bottomExposed;

    if (!exposesEdge || !this.backdrop || !context.source) {
      this.hideBackdropImmediate();
      return;
    }

    const tokens = currentInterfaceTokens();
    const surfaceColor = tokens['--inv-surface'] || '#0c171b';
    const raisedColor = tokens['--inv-raised'] || '#132229';

    const scene = this.ensureRealmScene(context, surfaceColor);
    const dpr = Math.min(2, typeof devicePixelRatio === 'number' && devicePixelRatio > 0 ? devicePixelRatio : 1);
    const bw = Math.max(1, Math.round(W * dpr));
    const bh = Math.max(1, Math.round(H * dpr));
    if (this.backdrop.width !== bw || this.backdrop.height !== bh) {
      this.backdrop.width = bw;
      this.backdrop.height = bh;
    }
    const ctx = this.backdrop.getContext('2d');
    if (!ctx) return;

    const qx0 = Math.max(0, Math.min(W, tx));
    const qy0 = Math.max(0, Math.min(H, ty));
    const qx1 = Math.max(0, Math.min(W, tx + W * k));
    const qy1 = Math.max(0, Math.min(H, ty + H * k));

    const ix0 = leftExposed ? Math.min(W, qx0 + FEATHER_PX) : 0;
    const iy0 = topExposed ? Math.min(H, qy0 + FEATHER_PX) : 0;
    const ix1 = rightExposed ? Math.max(0, qx1 - FEATHER_PX) : W;
    const iy1 = bottomExposed ? Math.max(0, qy1 - FEATHER_PX) : H;

    this.lastGeometry = { W, H, dpr, qx0, qy0, qx1, qy1, ix0, iy0, ix1, iy1 };

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // Clip to the newly exposed strips + 34px inward feather overlap
    ctx.beginPath();
    if (ix1 <= ix0 || iy1 <= iy0) {
      ctx.rect(0, 0, W, H);
    } else {
      if (iy0 > 0) ctx.rect(0, 0, W, iy0);
      if (iy1 < H) ctx.rect(0, iy1, W, H - iy1);
      if (ix0 > 0) ctx.rect(0, iy0, ix0, iy1 - iy0);
      if (ix1 < W) ctx.rect(ix1, iy0, W - ix1, iy1 - iy0);
    }
    ctx.clip();

    ctx.fillStyle = surfaceColor;
    ctx.fillRect(0, 0, W, H);

    const ob = scene.ob;
    const overviewScale = OVERVIEW_PX / Math.max(ob.w, ob.h);
    const useOverview = s1 * dpr <= overviewScale * 1.22;

    if (useOverview) {
      this.ensureOverviewSheet(scene);
      if (this.overviewCanvas) {
        const dx = ox1 + ob.x * s1;
        const dy = oy1 + ob.y * s1;
        const dw = ob.w * s1;
        const dh = ob.h * s1;
        ctx.drawImage(this.overviewCanvas, 0, 0, OVERVIEW_PX, OVERVIEW_PX, dx, dy, dw, dh);
      }
    } else {
      this.paintSpatialViewport(ctx, scene, W, H, ox1, oy1, s1, dpr, ix0, iy0, ix1, iy1);
    }

    // Subtle atmospheric folio-parchment mist over newly uncovered territory
    const prevKey = mistTileKey;
    const mistTile = ensureMistTile(surfaceColor, raisedColor);
    if (mistTile) {
      if (!mistTilePattern || mistTileKey !== prevKey) {
        mistTilePattern = ctx.createPattern(mistTile, 'repeat');
      }
      if (mistTilePattern) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = mistTilePattern;
        ctx.fillRect(0, 0, W, H);
      }
    }
    ctx.restore();

    // Seamlessly feather the 34px overlap into the live GPU-shifted #tree-svg quad
    // using a disjoint 9-slice mask (center + 4 edges + 4 radial corners) so corners
    // never double-erase #tree-svg's perimeter clip edge during diagonal pans.
    if (ix1 > ix0 && iy1 > iy0 && qx1 > qx0 && qy1 > qy0) {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = '#000';
      ctx.fillRect(ix0, iy0, ix1 - ix0, iy1 - iy0);

      if (ix0 > qx0) {
        const g = ctx.createLinearGradient(qx0, 0, ix0, 0);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(0,0,0,1)');
        ctx.fillStyle = g;
        ctx.fillRect(qx0, iy0, ix0 - qx0, iy1 - iy0);
      }
      if (qx1 > ix1) {
        const g = ctx.createLinearGradient(qx1, 0, ix1, 0);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(0,0,0,1)');
        ctx.fillStyle = g;
        ctx.fillRect(ix1, iy0, qx1 - ix1, iy1 - iy0);
      }
      if (iy0 > qy0) {
        const g = ctx.createLinearGradient(0, qy0, 0, iy0);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(0,0,0,1)');
        ctx.fillStyle = g;
        ctx.fillRect(ix0, qy0, ix1 - ix0, iy0 - qy0);
      }
      if (qy1 > iy1) {
        const g = ctx.createLinearGradient(0, qy1, 0, iy1);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(0,0,0,1)');
        ctx.fillStyle = g;
        ctx.fillRect(ix0, iy1, ix1 - ix0, qy1 - iy1);
      }
      const eraseCorner = (cx: number, cy: number, rx: number, ry: number, rw: number, rh: number): void => {
        if (rw <= 0 || rh <= 0) return;
        const r = Math.max(rw, rh);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, 'rgba(0,0,0,1)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(rx, ry, rw, rh);
      };
      if (ix0 > qx0 && iy0 > qy0) eraseCorner(ix0, iy0, qx0, qy0, ix0 - qx0, iy0 - qy0);
      if (qx1 > ix1 && iy0 > qy0) eraseCorner(ix1, iy0, ix1, qy0, qx1 - ix1, iy0 - qy0);
      if (ix0 > qx0 && qy1 > iy1) eraseCorner(ix0, iy1, qx0, iy1, ix0 - qx0, qy1 - iy1);
      if (qx1 > ix1 && qy1 > iy1) eraseCorner(ix1, iy1, ix1, iy1, qx1 - ix1, qy1 - iy1);
      ctx.restore();
    }

    if (!this.backdropVisible) {
      this.backdrop.style.opacity = '1';
      this.backdropVisible = true;
    }
  }

  private startErosionSettle(geom: StageGeometry): void {
    const backdrop = this.backdrop;
    if (!backdrop) return;
    const { W, H, ix0, iy0, ix1, iy1 } = geom;
    const ratio = Math.min(
      1,
      EROSION_MAX_SIDE / Math.max(W, H),
      Math.sqrt(EROSION_BUDGET_PX / Math.max(1, W * H)),
    );
    const mw = Math.max(8, Math.round(W * ratio));
    const mh = Math.max(8, Math.round(H * ratio));
    const total = mw * mh;

    if (!this.holeCanvas) this.holeCanvas = document.createElement('canvas');
    if (!this.rimCanvas) this.rimCanvas = document.createElement('canvas');
    if (this.holeCanvas.width !== mw || this.holeCanvas.height !== mh) {
      this.holeCanvas.width = mw;
      this.holeCanvas.height = mh;
    }
    if (this.rimCanvas.width !== mw || this.rimCanvas.height !== mh) {
      this.rimCanvas.width = mw;
      this.rimCanvas.height = mh;
    }
    const holeCtx = this.holeCanvas.getContext('2d');
    const rimCtx = this.rimCanvas.getContext('2d');
    const dstCtx = backdrop.getContext('2d');
    if (!holeCtx || !rimCtx || !dstCtx) {
      this.hideBackdropImmediate();
      return;
    }

    if (!erosionHoleImg || !erosionRimImg || erosionPoolW !== mw || erosionPoolH !== mh) {
      erosionPoolW = mw;
      erosionPoolH = mh;
      erosionHoleImg = holeCtx.createImageData(mw, mh);
      erosionRimImg = rimCtx.createImageData(mw, mh);
    }
    const holeImg = erosionHoleImg;
    const rimImg = erosionRimImg;
    const holeRgba = new Uint32Array(holeImg.data.buffer);
    const rimRgba = new Uint32Array(rimImg.data.buffer);
    holeRgba.fill(0);
    rimRgba.fill(0);

    const hasCore = ix1 > ix0 && iy1 > iy0;
    const maxSpan = hasCore
      ? Math.max(16, ix0, W - ix1, iy0, H - iy1)
      : Math.max(16, Math.hypot(W * 0.5, H * 0.5));

    if (erosionArrival.length < total) {
      erosionArrival = new Uint8Array(Math.max(total, 144_000));
      erosionSortedIdx = new Uint32Array(Math.max(total, 144_000));
    }
    const arrival = erosionArrival;
    const counts = erosionCounts;
    counts.fill(0);
    const bucketMinY = erosionBucketMinY;
    bucketMinY.fill(65535);
    const bucketMaxY = erosionBucketMaxY;
    bucketMaxY.fill(0);
    const tear = ensureTearField();
    let maxBucket = 1;

    const scaleX = W / mw;
    const scaleY = H / mh;
    const invPeriod = 1 / 460;
    for (let my = 0; my < mh; my++) {
      const py = (my + 0.5) * scaleY;
      const v = py * invPeriod;
      const rowOff = my * mw;
      for (let mx = 0; mx < mw; mx++) {
        const px = (mx + 0.5) * scaleX;
        const i = rowOff + mx;
        if (hasCore && px >= ix0 && px <= ix1 && py >= iy0 && py <= iy1) {
          arrival[i] = 0;
          counts[0]++;
          continue;
        }
        let dist: number;
        if (hasCore) {
          const dx = px < ix0 ? ix0 - px : px > ix1 ? px - ix1 : 0;
          const dy = py < iy0 ? iy0 - py : py > iy1 ? py - iy1 : 0;
          dist = Math.hypot(dx, dy) / maxSpan;
        } else {
          dist = Math.hypot(px - W * 0.5, py - H * 0.5) / maxSpan;
        }
        const noise = sampleTearBilinear(tear, px * invPeriod, v);
        const loss = Math.max(0.008, Math.min(0.985, 0.015 + 0.62 * Math.min(1.15, dist) + 0.36 * (noise - 0.18)));
        const arr = Math.max(1, Math.min(252, Math.round(loss * 252)));
        arrival[i] = arr;
        if (arr > maxBucket) maxBucket = arr;
        counts[arr]++;
        if (my < bucketMinY[arr]) bucketMinY[arr] = my;
        bucketMaxY[arr] = my;
      }
    }

    const offsets = erosionOffsets;
    offsets[0] = 0;
    for (let b = 0; b < 256; b++) offsets[b + 1] = offsets[b] + counts[b];
    counts.set(offsets.subarray(0, 256));
    const sortedIdx = erosionSortedIdx;
    for (let i = 0; i < total; i++) sortedIdx[counts[arrival[i]]++] = i;

    const raisedCss = currentInterfaceTokens()['--inv-raised'] || '#132229';
    const rimTint = passiveNodeTint('#c8a84b', raisedCss.startsWith('#') ? raisedCss : '#18242b', 0.45);
    const rimColor = packColorWithAlpha(rimTint, 0.22);
    const bw = backdrop.width;
    const bh = backdrop.height;
    let prevCut = 0;
    const t0 = performance.now();

    const step = (now: number): void => {
      if (!this.backdropVisible || !backdrop.isConnected) {
        this.settleRaf = 0;
        return;
      }
      const rawT = Math.max(0, Math.min(1, (now - t0) / SETTLE_DURATION_MS));
      if (rawT >= 1) {
        this.settleRaf = 0;
        this.hideBackdropImmediate();
        return;
      }
      const eased = 1 - Math.pow(1 - rawT, 2.35);
      const cut = Math.min(255, Math.round(eased * (maxBucket + EROSION_EDGE_WIDTH)));
      if (cut > prevCut) {
        let hMinY = mh, hMaxY = -1;
        const erodeStart = prevCut + 1;
        const erodeEnd = Math.min(255, cut);
        for (let b = erodeStart; b <= erodeEnd; b++) {
          const s = offsets[b], e = offsets[b + 1];
          if (s === e) continue;
          if (bucketMinY[b] < hMinY) hMinY = bucketMinY[b];
          if (bucketMaxY[b] > hMaxY) hMaxY = bucketMaxY[b];
          // Soft 2-stage feather on eroded edge so upscaling has zero stair-stepping
          const softEdge = b === erodeEnd && erodeEnd > erodeStart ? 0xa8ffffff : 0xffffffff;
          for (let k = s; k < e; k++) holeRgba[sortedIdx[k]] = softEdge;
        }
        if (hMinY <= hMaxY) {
          holeCtx.putImageData(holeImg, 0, 0, 0, hMinY, mw, hMaxY - hMinY + 1);
          dstCtx.save();
          dstCtx.setTransform(1, 0, 0, 1, 0, 0);
          dstCtx.imageSmoothingEnabled = true;
          dstCtx.imageSmoothingQuality = 'high';
          dstCtx.globalCompositeOperation = 'destination-out';
          dstCtx.drawImage(this.holeCanvas!, 0, 0, bw, bh);
          dstCtx.restore();
          // Ensure the softened frontier bucket finishes fully clearing on the next tick
          const clearEnd = erodeEnd > erodeStart ? erodeEnd - 1 : erodeEnd;
          for (let b = erodeStart; b <= clearEnd; b++) {
            const s = offsets[b], e = offsets[b + 1];
            for (let k = s; k < e; k++) holeRgba[sortedIdx[k]] = 0;
          }
        }

        let rMinY = mh, rMaxY = -1;
        const rimStart = Math.max(cut + 1, prevCut + 1 + EROSION_EDGE_WIDTH);
        const rimEnd = Math.min(255, cut + EROSION_EDGE_WIDTH);
        for (let b = rimStart; b <= rimEnd; b++) {
          const s = offsets[b], e = offsets[b + 1];
          if (s === e) continue;
          if (bucketMinY[b] < rMinY) rMinY = bucketMinY[b];
          if (bucketMaxY[b] > rMaxY) rMaxY = bucketMaxY[b];
          for (let k = s; k < e; k++) rimRgba[sortedIdx[k]] = rimColor;
        }
        if (rMinY <= rMaxY) {
          rimCtx.putImageData(rimImg, 0, 0, 0, rMinY, mw, rMaxY - rMinY + 1);
          dstCtx.save();
          dstCtx.setTransform(1, 0, 0, 1, 0, 0);
          dstCtx.imageSmoothingEnabled = true;
          dstCtx.imageSmoothingQuality = 'high';
          dstCtx.globalCompositeOperation = 'source-atop';
          dstCtx.drawImage(this.rimCanvas!, 0, 0, bw, bh);
          dstCtx.restore();
          for (let b = rimStart; b <= rimEnd; b++) {
            const s = offsets[b], e = offsets[b + 1];
            for (let k = s; k < e; k++) rimRgba[sortedIdx[k]] = 0;
          }
        }
        prevCut = cut > erodeStart ? cut - 1 : cut;
      }
      this.settleRaf = requestAnimationFrame(step);
    };

    this.settleRaf = requestAnimationFrame(step);
  }

  private extractPortraitSpec(): PortraitArtSpec | null {
    const artGroup = this.svg.querySelector<SVGGElement>(':scope > .passive-tree-art');
    if (!artGroup) return null;
    const imgEl = artGroup.querySelector<SVGImageElement>('.passive-tree-art-image');
    const clipEllipse = artGroup.querySelector<SVGEllipseElement>('#passive-art-clip ellipse');
    const circles = artGroup.querySelectorAll<SVGCircleElement>(':scope > circle');
    const haloCircle = circles[0] ?? null;
    const ringCircle = circles[1] ?? null;
    const haloStop = artGroup.querySelector<SVGStopElement>('#passive-art-halo stop');
    const vigStop = artGroup.querySelector<SVGStopElement>('#passive-art-vignette stop');

    const href = imgEl?.getAttribute('href') ?? '';
    let htmlImg: HTMLImageElement | null = null;
    if (href && typeof Image !== 'undefined') {
      let entry = portraitImageCache.get(href);
      if (!entry) {
        const img = new Image();
        const waiters = new Set<() => void>();
        img.decoding = 'async';
        img.onload = () => {
          img.onload = null;
          img.onerror = null;
          const list = [...waiters];
          waiters.clear();
          for (const fn of list) fn();
        };
        img.onerror = () => {
          img.onload = null;
          img.onerror = null;
          waiters.clear();
        };
        img.src = href;
        entry = { img, waiters };
        if (portraitImageCache.size >= 64) portraitImageCache.delete(portraitImageCache.keys().next().value!);
        portraitImageCache.set(href, entry);
      }
      htmlImg = entry.img;
      if (!htmlImg.complete && !this.destroyed) {
        const onReady = () => { if (!this.destroyed) this.invalidateOverview(); };
        entry.waiters.add(onReady);
        this.portraitUnsubscribers.push(() => entry!.waiters.delete(onReady));
      }
    }

    const x = +(imgEl?.getAttribute('x') ?? 0);
    const y = +(imgEl?.getAttribute('y') ?? 0);
    const w = +(imgEl?.getAttribute('width') ?? 0);
    const h = +(imgEl?.getAttribute('height') ?? 0);
    const cx = +(clipEllipse?.getAttribute('cx') ?? (x + w * 0.5));
    const cy = +(clipEllipse?.getAttribute('cy') ?? (y + h * 0.5));
    const rx = +(clipEllipse?.getAttribute('rx') ?? w * 0.5);
    const ry = +(clipEllipse?.getAttribute('ry') ?? h * 0.5);
    const opacity = +(imgEl?.getAttribute('opacity') ?? 0.55);
    const fadeStart = +(vigStop?.getAttribute('offset') ?? 0.45);

    const haloX = +(haloCircle?.getAttribute('cx') ?? STAR_CENTER.x);
    const haloY = +(haloCircle?.getAttribute('cy') ?? STAR_CENTER.y);
    const haloR = +(haloCircle?.getAttribute('r') ?? 0);
    const haloOpacity = +(haloCircle?.getAttribute('fill-opacity') ?? haloCircle?.getAttribute('opacity') ?? 0);
    const haloColor = haloStop?.getAttribute('stop-color') ?? '#c8a84b';
    const ringR = +(ringCircle?.getAttribute('r') ?? 0);
    const ringOpacity = +(ringCircle?.getAttribute('stroke-opacity') ?? ringCircle?.getAttribute('opacity') ?? 0);

    return {
      href,
      img: htmlImg,
      x, y, w, h, cx, cy, rx, ry, opacity, fadeStart,
      haloX, haloY, haloR, haloOpacity, haloColor, ringR, ringOpacity,
    };
  }

  private ensureRealmScene(context: TreeStageRenderContext, surfaceColor: string): PreparedRealmScene {
    const key = `${context.realm}|${context.treeBox.minX},${context.treeBox.minY},${context.treeBox.w},${context.treeBox.h}|${context.rotation.middle}:${context.rotation.outer}|${context.refundMode ? 1 : 0}|${context.astrolabeOpen ? 1 : 0}|${context.searchQuery}`;
    if (
      this.preparedScene &&
      this.preparedScene.revision === this.sceneRevision &&
      this.preparedScene.key === key &&
      this.preparedScene.surfaceColor === surfaceColor
    ) {
      return this.preparedScene;
    }

    ensureSharedUnitPaths();
    const pad = 200;
    const ob: ViewBoxRect = {
      x: context.treeBox.minX - pad,
      y: context.treeBox.minY - pad,
      w: Math.max(1, context.treeBox.w + pad * 2),
      h: Math.max(1, context.treeBox.h + pad * 2),
    };
    const invCellW = GRID_DIM / ob.w;
    const invCellH = GRID_DIM / ob.h;
    const cellRouteLists: number[][] = Array.from({ length: GRID_DIM * GRID_DIM }, () => []);
    const cellNodeLists: number[][] = Array.from({ length: GRID_DIM * GRID_DIM }, () => []);

    const hasSearch = context.searchQuery.trim().length > 0;
    const searchHitIds = hasSearch ? new Set<string>() : null;
    if (searchHitIds) {
      for (const [nid, entry] of context.nodes) {
        if (entry.circle.classList.contains('search-hit')) searchHitIds.add(nid);
      }
    }

    const seamByKey = new Map<string, TreeStageSeamEntry>();
    if (!isDefaultRingRotations(context.rotation)) {
      for (let i = 0; i < context.seams.length; i++) {
        const s = context.seams[i];
        const k = s.baseA < s.baseB ? `${s.baseA}|${s.baseB}` : `${s.baseB}|${s.baseA}`;
        seamByKey.set(k, s);
      }
    }

    const routes: PreparedRoute[] = [];
    const addRouteToCells = (idx: number, minX: number, minY: number, maxX: number, maxY: number): void => {
      const gx0 = Math.max(0, Math.min(GRID_DIM - 1, Math.floor((minX - ob.x) * invCellW)));
      const gy0 = Math.max(0, Math.min(GRID_DIM - 1, Math.floor((minY - ob.y) * invCellH)));
      const gx1 = Math.max(0, Math.min(GRID_DIM - 1, Math.floor((maxX - ob.x) * invCellW)));
      const gy1 = Math.max(0, Math.min(GRID_DIM - 1, Math.floor((maxY - ob.y) * invCellH)));
      for (let gy = gy0; gy <= gy1; gy++) {
        const row = gy * GRID_DIM;
        for (let gx = gx0; gx <= gx1; gx++) {
          cellRouteLists[row + gx].push(idx);
        }
      }
    };

    const cfg = PASSIVE_TREE_ROUTE_CFG;
    const source = context.source;
    if (source && typeof Path2D !== 'undefined') {
      const defaultRot = isDefaultRingRotations(context.rotation);
      for (let i = 0; i < source.stdEdges.length; i++) {
        const e = source.stdEdges[i];
        let p2d: Path2D | null = null;
        let minX = 0, minY = 0, maxX = 0, maxY = 0;
        let endA = e.a.id, endB = e.b.id;
        let active = context.allocated.has(endA) && context.allocated.has(endB);

        const seam = !defaultRot ? seamByKey.get(e.routeKey) : undefined;
        if (seam) {
          endA = seam.route.a;
          endB = seam.route.b;
          active = seam.route.active;
          const dAttr = seam.route.face.getAttribute('d') ?? '';
          if (dAttr) {
            p2d = new Path2D(dAttr);
            const b = parseBoundsFromPathD(dAttr);
            minX = b.minX; minY = b.minY; maxX = b.maxX; maxY = b.maxY;
          }
        } else {
          const ring = defaultRot ? 0 : starNodeRing(e.a);
          const steps = ring === 1 ? context.rotation.middle : ring === 2 ? context.rotation.outer : 0;
          const route = source.passiveRoutes.get(e.routeKey);
          if (route) {
            const rr = getRotatedRoutePath2D(context.realm, e.routeKey, route, steps);
            if (rr) {
              p2d = rr.path;
              minX = rr.minX; minY = rr.minY; maxX = rr.maxX; maxY = rr.maxY;
            }
          }
          if (!p2d) {
            const pa = steps ? rotateStarPoint(e.a, steps) : e.a;
            const pb = steps ? rotateStarPoint(e.b, steps) : e.b;
            p2d = new Path2D();
            p2d.moveTo(pa.x, pa.y);
            p2d.lineTo(pb.x, pb.y);
            minX = Math.min(pa.x, pb.x); minY = Math.min(pa.y, pb.y);
            maxX = Math.max(pa.x, pb.x); maxY = Math.max(pa.y, pb.y);
          }
        }
        if (!p2d) continue;

        const faceW = active ? cfg.activeWidth : e.skel ? cfg.skeletonWidth : cfg.width;
        const backingW = faceW + cfg.bridgeClearance * 2;
        const faceColor = active ? cfg.active : cfg.inactive;
        const alpha = searchHitIds && !searchHitIds.has(endA) && !searchHitIds.has(endB) ? 0.1 : 1;
        const idx = routes.length;
        routes.push({ path: p2d, minX: minX - 6, minY: minY - 6, maxX: maxX + 6, maxY: maxY + 6, backingW, faceW, faceColor, alpha });
        addRouteToCells(idx, minX - 6, minY - 6, maxX + 6, maxY + 6);
      }

      for (let i = 0; i < context.vocationEdges.length; i++) {
        const ve = context.vocationEdges[i];
        const na = PASSIVE_NODES[ve.a];
        const nb = PASSIVE_NODES[ve.b];
        if (!na || !nb) continue;
        const p2d = new Path2D();
        p2d.moveTo(na.x, na.y);
        p2d.lineTo(nb.x, nb.y);
        const faceW = ve.active ? cfg.activeWidth : cfg.width;
        const backingW = faceW + cfg.bridgeClearance * 2;
        const faceColor = ve.active ? ve.color : passiveNodeTint(ve.color, '#4a4a5e', 0.55);
        const alpha = searchHitIds && !searchHitIds.has(ve.a) && !searchHitIds.has(ve.b) ? 0.1 : 1;
        const minX = Math.min(na.x, nb.x) - 6, minY = Math.min(na.y, nb.y) - 6;
        const maxX = Math.max(na.x, nb.x) + 6, maxY = Math.max(na.y, nb.y) + 6;
        const idx = routes.length;
        routes.push({ path: p2d, minX, minY, maxX, maxY, backingW, faceW, faceColor, alpha });
        addRouteToCells(idx, minX, minY, maxX, maxY);
      }
    }

    const nodes: PreparedNode[] = [];
    for (const entry of context.nodes.values()) {
      const node = entry.node;
      const sk = entry.stateKey;
      const allocated = sk.charCodeAt(0) === 49;
      const available = sk.charCodeAt(1) === 49;
      const gateOpen = sk.length < 3 || sk.charCodeAt(2) === 49;
      const dealSpent = sk.length >= 4 && sk.charCodeAt(3) === 49;
      const clusterLocked = sk.length >= 5 && sk.charCodeAt(4) === 49;
      const searchHit = searchHitIds ? searchHitIds.has(node.id) : false;

      const pos = rotatedNodePos(node, context.rotation);
      const r = passiveTreeNodeRadius(node);
      const visual = resolvePassiveNodeVisual({
        id: node.id,
        kind: node.kind,
        node,
        group: node.vocation ? 'vocation:' + node.vocation : undefined,
        localId: node.vocation ? node.id.slice(('voc_' + node.vocation + '_').length) : node.id,
      });

      let isCircle = true;
      let silhouettePath: Path2D | null = null;
      let dark = '#17131e';
      let face = '#26262e';
      let rim = '#4a4a5e';
      let rimW = allocated || available ? 1.8 : 1.2;
      const outerW = Math.min(4, 72 / r);
      let inner = '#fff4df';
      let innerW = 0.65;
      let innerOpacity = 0.45;
      let metal = false;
      let enamel = false;
      let ink = '#fff4df';
      let symbol = '#fff4df';
      let inlayPath: Path2D | null = null;
      let motif: CompiledMotif | null = null;
      let glyph: CompiledGlyph | null = null;

      if (visual) {
        const style = { ...PASSIVE_NODE_STATE_STYLES[allocated ? 'learned' : 'unlearned'], ...visual.style };
        const silhouette = style.silhouette === 'theme' ? visual.silhouette : style.silhouette;
        isCircle = silhouette === 'circle' || !PASSIVE_NODE_SILHOUETTES[silhouette];
        silhouettePath = isCircle ? null : getSilhouettePath(silhouette);
        const refund = context.refundMode && available;
        const accent = refund ? '#cf92f0' : visual.palette.accent;
        ink = style.palette === 'vocation' ? visual.palette.ink : '#fff4df';
        dark = style.palette === 'contrast' ? '#07090e' : visual.palette.dark;
        rim = searchHit ? '#fff7e8' : (allocated || available ? ink : passiveNodeTint(accent, '#d8d4dc', 0.28));
        if (searchHit) rimW = 2.2;
        enamel = style.material === 'enamel';
        metal = style.material === 'engraved';
        face = enamel ? passiveNodeTint(accent, dark, allocated ? 0.38 : 0.7) : dark;
        symbol = allocated || style.palette !== 'vocation' ? ink : passiveNodeTint(accent, ink, 0.65);
        inner = style.material === 'luminous' ? accent : metal ? passiveNodeTint(accent, ink, 0.25) : ink;
        innerW = style.material === 'luminous' ? 1.1 : 0.65;
        innerOpacity = style.material === 'luminous' ? 0.85 : 0.45;
        inlayPath = getInlayPath(visual.inlay);
        motif = getCompiledMotif(visual.motif);
        glyph = getCompiledGlyph(visual.icon, style.symbols);
      } else {
        const voc = node.vocation !== undefined ? VOCATIONS[node.vocation] : undefined;
        face = allocated ? (voc?.color ?? '#c8a84b') : '#26262e';
        rim = searchHit ? '#fff7e8' : allocated ? '#ffe9a0' : available ? '#d8d4c8' : (voc && gateOpen ? voc.color : '#4a4a5e');
      }

      const alpha = (clusterLocked ? 0.45 : 1) * (searchHitIds && !searchHit ? 0.16 : 1);
      const idx = nodes.length;
      nodes.push({
        x: pos.x,
        y: pos.y,
        r,
        isCircle,
        silhouettePath,
        dark,
        face,
        rim,
        rimW,
        outerW,
        inner,
        innerW,
        innerOpacity,
        metal,
        enamel,
        ink,
        symbol,
        choice: !!node.choice && !dealSpent,
        allocated,
        available,
        alpha,
        inlayPath,
        motif,
        glyph,
        keystone: node.kind === 'keystone',
      });

      const padR = r + 6;
      const gx0 = Math.max(0, Math.min(GRID_DIM - 1, Math.floor((pos.x - padR - ob.x) * invCellW)));
      const gy0 = Math.max(0, Math.min(GRID_DIM - 1, Math.floor((pos.y - padR - ob.y) * invCellH)));
      const gx1 = Math.max(0, Math.min(GRID_DIM - 1, Math.floor((pos.x + padR - ob.x) * invCellW)));
      const gy1 = Math.max(0, Math.min(GRID_DIM - 1, Math.floor((pos.y + padR - ob.y) * invCellH)));
      for (let gy = gy0; gy <= gy1; gy++) {
        const row = gy * GRID_DIM;
        for (let gx = gx0; gx <= gx1; gx++) {
          cellNodeLists[row + gx].push(idx);
        }
      }
    }

    const scene: PreparedRealmScene = {
      key,
      revision: this.sceneRevision,
      ob,
      surfaceColor,
      astrolabeOpen: context.astrolabeOpen,
      realm: context.realm,
      portrait: this.extractPortraitSpec(),
      routes,
      nodes,
      cellRoutes: cellRouteLists.map(a => Int32Array.from(a)),
      cellNodes: cellNodeLists.map(a => Int32Array.from(a)),
      routeVisit: new Uint32Array(routes.length),
      nodeVisit: new Uint32Array(nodes.length),
      visitClock: 1,
      overviewReady: false,
    };
    this.preparedScene = scene;
    return scene;
  }

  private paintPortraitAndTracks(
    ctx: CanvasRenderingContext2D,
    scene: PreparedRealmScene,
    wx0: number,
    wy0: number,
    wx1: number,
    wy1: number,
  ): void {
    const p = scene.portrait;
    if (p) {
      const boundR = Math.max(p.rx, p.ry, p.haloR, p.ringR) + 12;
      if (p.cx + boundR >= wx0 && p.cx - boundR <= wx1 && p.cy + boundR >= wy0 && p.cy - boundR <= wy1) {
        if (p.img && p.img.complete && p.img.naturalWidth > 0 && p.w > 0 && p.h > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(p.cx, p.cy, p.rx, p.ry, 0, 0, TAU);
          ctx.clip();
          const iw = p.img.naturalWidth, ih = p.img.naturalHeight;
          const scale = Math.max(p.w / iw, p.h / ih);
          const dw = iw * scale, dh = ih * scale;
          ctx.globalAlpha = p.opacity;
          ctx.drawImage(p.img, p.x + (p.w - dw) * 0.5, p.y + (p.h - dh) * 0.5, dw, dh);
          ctx.globalAlpha = 1;
          const maxR = Math.max(p.rx, p.ry) + 1;
          const vg = ctx.createRadialGradient(p.cx, p.cy, 0, p.cx, p.cy, maxR);
          vg.addColorStop(Math.max(0, Math.min(0.95, p.fadeStart)), 'rgba(12,21,25,0)');
          vg.addColorStop(0.76, 'rgba(12,21,25,0.35)');
          vg.addColorStop(1, 'rgba(12,21,25,1)');
          ctx.fillStyle = vg;
          ctx.fillRect(p.cx - maxR, p.cy - maxR, maxR * 2, maxR * 2);
          ctx.restore();
        }
        if (p.haloR > 0 && p.haloOpacity > 0) {
          ctx.save();
          ctx.globalAlpha = p.haloOpacity;
          const hg = ctx.createRadialGradient(p.haloX, p.haloY, 0, p.haloX, p.haloY, p.haloR);
          hg.addColorStop(0, p.haloColor);
          hg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = hg;
          ctx.beginPath();
          ctx.arc(p.haloX, p.haloY, p.haloR, 0, TAU);
          ctx.fill();
          ctx.restore();
        }
        if (p.ringR > 0 && p.ringOpacity > 0) {
          ctx.save();
          ctx.globalAlpha = p.ringOpacity;
          ctx.strokeStyle = p.haloColor;
          ctx.lineWidth = 1;
          ctx.setLineDash(PORTRAIT_RING_DASH);
          ctx.beginPath();
          ctx.arc(p.haloX, p.haloY, p.ringR, 0, TAU);
          ctx.stroke();
          ctx.setLineDash(EMPTY_DASH);
          ctx.restore();
        }
      }
    }

    if (scene.astrolabeOpen && scene.realm === 'tree') {
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.strokeStyle = '#c8a84b';
      ctx.lineWidth = 2;
      ctx.setLineDash(RING_DASH);
      for (const rad of [RING1_INNER_R, RING2_INNER_R]) {
        if (STAR_CENTER.x + rad < wx0 || STAR_CENTER.x - rad > wx1 || STAR_CENTER.y + rad < wy0 || STAR_CENTER.y - rad > wy1) continue;
        ctx.beginPath();
        ctx.arc(STAR_CENTER.x, STAR_CENTER.y, rad, 0, TAU);
        ctx.stroke();
      }
      ctx.setLineDash(EMPTY_DASH);
      const stepRad = (STAR_RING_STEP_DEG * Math.PI) / 180;
      ctx.lineWidth = 3;
      for (const rad of [RING1_INNER_R, RING2_INNER_R]) {
        if (STAR_CENTER.x + rad < wx0 || STAR_CENTER.x - rad > wx1 || STAR_CENTER.y + rad < wy0 || STAR_CENTER.y - rad > wy1) continue;
        for (let s = 0; s < STAR_RING_STEPS; s++) {
          ctx.save();
          ctx.translate(STAR_CENTER.x, STAR_CENTER.y);
          ctx.rotate(s * stepRad);
          ctx.beginPath();
          ctx.moveTo(rad - 12, -7);
          ctx.lineTo(rad - 3, 0);
          ctx.lineTo(rad - 12, 7);
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();
    }
  }

  private paintPreparedNode(ctx: CanvasRenderingContext2D, n: PreparedNode, screenScale: number): void {
    const screenR = n.r * screenScale;
    const unitScale = n.r / 12;
    ctx.save();
    ctx.globalAlpha = n.alpha;
    ctx.translate(n.x - n.r, n.y - n.r);
    ctx.scale(unitScale, unitScale);

    if (n.isCircle || !n.silhouettePath) {
      ctx.beginPath();
      ctx.arc(12, 12, 12, 0, TAU);
      ctx.fillStyle = n.dark;
      ctx.fill();
      ctx.strokeStyle = '#080c13';
      ctx.lineWidth = n.outerW;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(12, 12, 12, 0, TAU);
      ctx.fillStyle = n.face;
      ctx.fill();
      if (n.choice) ctx.setLineDash(CHOICE_DASH);
      ctx.strokeStyle = n.rim;
      ctx.lineWidth = n.rimW;
      ctx.stroke();
      if (n.choice) ctx.setLineDash(EMPTY_DASH);

      if (screenR >= 3.2) {
        ctx.save();
        ctx.globalAlpha = n.alpha * n.innerOpacity;
        ctx.beginPath();
        ctx.arc(12, 12, 9.96, 0, TAU);
        if (n.metal) {
          ctx.fillStyle = n.dark;
          ctx.fill();
        }
        ctx.strokeStyle = n.inner;
        ctx.lineWidth = n.innerW * 0.83;
        ctx.stroke();
        ctx.restore();
      }
    } else {
      const sp = n.silhouettePath;
      ctx.fillStyle = n.dark;
      ctx.fill(sp);
      ctx.strokeStyle = '#080c13';
      ctx.lineWidth = n.outerW;
      ctx.stroke(sp);

      ctx.fillStyle = n.face;
      ctx.fill(sp);
      if (n.choice) ctx.setLineDash(CHOICE_DASH);
      ctx.strokeStyle = n.rim;
      ctx.lineWidth = n.rimW;
      ctx.stroke(sp);
      if (n.choice) ctx.setLineDash(EMPTY_DASH);

      if (screenR >= 3.2) {
        ctx.save();
        ctx.globalAlpha = n.alpha * n.innerOpacity;
        ctx.translate(12, 12);
        ctx.scale(0.83, 0.83);
        ctx.translate(-12, -12);
        if (n.metal) {
          ctx.fillStyle = n.dark;
          ctx.fill(sp);
        }
        ctx.strokeStyle = n.inner;
        ctx.lineWidth = n.innerW;
        ctx.stroke(sp);
        ctx.restore();
      }
    }

    // Smooth semantic detail fade-in: below 4.2px radius clean seals prevent sub-pixel shimmer;
    // from 4.2px to 7.5px glyphs, inlays, and motifs crystallize smoothly into full emblem detail.
    const detailAlpha = Math.max(0, Math.min(1, (screenR - 4.2) / 3.3));
    if (detailAlpha > 0.02) {
      ctx.globalAlpha = n.alpha * detailAlpha;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (n.enamel && enamelSheenPath) {
        ctx.save();
        ctx.globalAlpha = n.alpha * detailAlpha * 0.2;
        ctx.fillStyle = n.ink;
        ctx.fill(enamelSheenPath);
        ctx.restore();
      }

      if (n.inlayPath) {
        ctx.fillStyle = n.rim;
        ctx.fill(n.inlayPath);
        ctx.strokeStyle = n.dark;
        ctx.lineWidth = 0.65;
        ctx.stroke(n.inlayPath);
      }

      if (n.glyph) {
        ctx.save();
        const emblemScale = n.motif ? 0.65 : n.keystone ? 0.57 : 0.6;
        ctx.translate(12, n.allocated ? 11.2 : 12);
        ctx.scale(emblemScale, emblemScale);
        ctx.translate(-12, -12);

        if (n.motif) {
          ctx.strokeStyle = n.symbol;
          ctx.lineWidth = 2.3;
          ctx.stroke(n.motif.path);
          ctx.translate(n.motif.tx, n.motif.ty);
          ctx.scale(n.motif.scale, n.motif.scale);
        }

        if (n.glyph.fillPath) {
          ctx.fillStyle = n.symbol;
          ctx.fill(n.glyph.fillPath);
          ctx.strokeStyle = n.symbol;
          ctx.lineWidth = n.glyph.fillOutlineWidth;
          ctx.stroke(n.glyph.fillPath);
        }
        for (let s = 0; s < n.glyph.strokes.length; s++) {
          const st = n.glyph.strokes[s];
          ctx.strokeStyle = st.useSymbol ? n.symbol : n.dark;
          ctx.lineWidth = st.width;
          ctx.stroke(st.path);
        }
        ctx.restore();
      }

      if (n.allocated && earnedCheckPath) {
        ctx.strokeStyle = n.ink;
        ctx.lineWidth = 1.3;
        ctx.stroke(earnedCheckPath);
      }
      if (n.available && availableCrownPath) {
        ctx.strokeStyle = n.ink;
        ctx.lineWidth = 1.5;
        ctx.stroke(availableCrownPath);
      }
    }

    ctx.restore();
  }

  private paintSpatialViewport(
    ctx: CanvasRenderingContext2D,
    scene: PreparedRealmScene,
    W: number,
    H: number,
    ox1: number,
    oy1: number,
    s1: number,
    dpr: number,
    ix0: number,
    iy0: number,
    ix1: number,
    iy1: number,
  ): void {
    const worldX0 = (0 - ox1) / s1;
    const worldY0 = (0 - oy1) / s1;
    const worldX1 = (W - ox1) / s1;
    const worldY1 = (H - oy1) / s1;

    ctx.save();
    ctx.setTransform(s1 * dpr, 0, 0, s1 * dpr, ox1 * dpr, oy1 * dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    this.paintPortraitAndTracks(ctx, scene, worldX0, worldY0, worldX1, worldY1);

    const ob = scene.ob;
    const invCellW = GRID_DIM / ob.w;
    const invCellH = GRID_DIM / ob.h;

    const visit = ++scene.visitClock;
    if (visit >= 0x7ffffff0) {
      scene.routeVisit.fill(0);
      scene.nodeVisit.fill(0);
      scene.visitClock = 1;
    }
    const stamp = scene.visitClock;

    const collectedRoutes: number[] = [];
    const collectedNodes: number[] = [];

    const collectStrip = (sx0: number, sy0: number, sx1: number, sy1: number): void => {
      if (sx1 <= sx0 || sy1 <= sy0) return;
      const wx0 = (sx0 - ox1) / s1, wy0 = (sy0 - oy1) / s1;
      const wx1 = (sx1 - ox1) / s1, wy1 = (sy1 - oy1) / s1;
      const gx0 = Math.max(0, Math.min(GRID_DIM - 1, Math.floor((wx0 - ob.x) * invCellW)));
      const gy0 = Math.max(0, Math.min(GRID_DIM - 1, Math.floor((wy0 - ob.y) * invCellH)));
      const gx1 = Math.max(0, Math.min(GRID_DIM - 1, Math.floor((wx1 - ob.x) * invCellW)));
      const gy1 = Math.max(0, Math.min(GRID_DIM - 1, Math.floor((wy1 - ob.y) * invCellH)));
      for (let gy = gy0; gy <= gy1; gy++) {
        const row = gy * GRID_DIM;
        for (let gx = gx0; gx <= gx1; gx++) {
          const cell = row + gx;
          const rList = scene.cellRoutes[cell];
          for (let i = 0; i < rList.length; i++) {
            const rIdx = rList[i];
            if (scene.routeVisit[rIdx] === stamp) continue;
            scene.routeVisit[rIdx] = stamp;
            const rt = scene.routes[rIdx];
            if (rt.maxX >= worldX0 && rt.minX <= worldX1 && rt.maxY >= worldY0 && rt.minY <= worldY1) {
              collectedRoutes.push(rIdx);
            }
          }
          const nList = scene.cellNodes[cell];
          for (let i = 0; i < nList.length; i++) {
            const nIdx = nList[i];
            if (scene.nodeVisit[nIdx] === stamp) continue;
            scene.nodeVisit[nIdx] = stamp;
            const nd = scene.nodes[nIdx];
            if (nd.x + nd.r >= worldX0 && nd.x - nd.r <= worldX1 && nd.y + nd.r >= worldY0 && nd.y - nd.r <= worldY1) {
              collectedNodes.push(nIdx);
            }
          }
        }
      }
    };

    if (ix1 <= ix0 || iy1 <= iy0) {
      collectStrip(0, 0, W, H);
    } else {
      if (iy0 > 0) collectStrip(0, 0, W, iy0);
      if (iy1 < H) collectStrip(0, iy1, W, H);
      if (ix0 > 0) collectStrip(0, iy0, ix0, iy1);
      if (ix1 < W) collectStrip(ix1, iy0, W, iy1);
    }

    collectedRoutes.sort((a, b) => a - b);
    const backingColor = PASSIVE_TREE_ROUTE_CFG.backing;
    for (let i = 0; i < collectedRoutes.length; i++) {
      const rt = scene.routes[collectedRoutes[i]];
      ctx.globalAlpha = rt.alpha;
      ctx.strokeStyle = backingColor;
      ctx.lineWidth = rt.backingW;
      ctx.stroke(rt.path);
      ctx.strokeStyle = rt.faceColor;
      ctx.lineWidth = rt.faceW;
      ctx.stroke(rt.path);
    }

    ctx.globalAlpha = 1;
    const screenScale = s1 * dpr;
    for (let i = 0; i < collectedNodes.length; i++) {
      this.paintPreparedNode(ctx, scene.nodes[collectedNodes[i]], screenScale);
    }
    ctx.restore();
  }

  private ensureOverviewSheet(scene: PreparedRealmScene): void {
    if (scene.overviewReady && this.overviewCanvas) return;
    if (!this.overviewCanvas) {
      this.overviewCanvas = document.createElement('canvas');
      this.overviewCanvas.width = OVERVIEW_PX;
      this.overviewCanvas.height = OVERVIEW_PX;
    }
    const ctx = this.overviewCanvas.getContext('2d');
    if (!ctx) return;

    const ob = scene.ob;
    const sx = OVERVIEW_PX / ob.w;
    const sy = OVERVIEW_PX / ob.h;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = scene.surfaceColor;
    ctx.fillRect(0, 0, OVERVIEW_PX, OVERVIEW_PX);

    ctx.setTransform(sx, 0, 0, sy, -ob.x * sx, -ob.y * sy);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    this.paintPortraitAndTracks(ctx, scene, ob.x, ob.y, ob.x + ob.w, ob.y + ob.h);

    const backingColor = PASSIVE_TREE_ROUTE_CFG.backing;
    for (let i = 0; i < scene.routes.length; i++) {
      const rt = scene.routes[i];
      ctx.globalAlpha = rt.alpha;
      ctx.strokeStyle = backingColor;
      ctx.lineWidth = rt.backingW;
      ctx.stroke(rt.path);
      ctx.strokeStyle = rt.faceColor;
      ctx.lineWidth = rt.faceW;
      ctx.stroke(rt.path);
    }

    ctx.globalAlpha = 1;
    const overviewScale = Math.min(sx, sy);
    for (let i = 0; i < scene.nodes.length; i++) {
      this.paintPreparedNode(ctx, scene.nodes[i], overviewScale);
    }
    ctx.restore();
    scene.overviewReady = true;
  }
}
