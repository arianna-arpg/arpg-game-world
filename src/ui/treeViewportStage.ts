import { PASSIVE_TREE_ROUTE_CFG } from '../data/passiveTreeLayoutConfig';
import { passiveTreeNodeRadius } from '../data/passiveTreePresentation';
import type { PassiveNode } from '../data/passives';
import { VOCATIONS } from '../data/vocations';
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

interface CachedRealmPaths {
  minor: Path2D;
  skel: Path2D;
  edgeCount: number;
}

const realmPathCache = new Map<string, CachedRealmPaths>();
const routePathMemo = new WeakMap<PassiveTreeRoute, Path2D>();
const OVERVIEW_PX = 1536;
const TAU = Math.PI * 2;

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

function getCachedRealmPaths(realm: string, src: StaticRealmOverviewSource): CachedRealmPaths | null {
  if (typeof Path2D === 'undefined') return null;
  const existing = realmPathCache.get(realm);
  if (existing && existing.edgeCount === src.stdEdges.length) return existing;
  const minor = new Path2D();
  const skel = new Path2D();
  for (let i = 0; i < src.stdEdges.length; i++) {
    const e = src.stdEdges[i];
    const route = src.passiveRoutes.get(e.routeKey);
    const p2d = route ? getRoutePath2D(route) : null;
    if (p2d) {
      if (e.skel) skel.addPath(p2d);
      else minor.addPath(p2d);
    } else {
      const target = e.skel ? skel : minor;
      target.moveTo(e.a.x, e.a.y);
      target.lineTo(e.b.x, e.b.y);
    }
  }
  const built: CachedRealmPaths = { minor, skel, edgeCount: src.stdEdges.length };
  realmPathCache.set(realm, built);
  return built;
}

/**
 * GPU-composited pan/zoom viewport stage for #tree-svg.
 *
 * During continuous drag-pan and wheel-zoom gestures, #tree-svg translates and
 * scales on the browser's compositor (`transform: translate3d(...) scale(...)`)
 * instead of mutating `viewBox` on every in-flight frame (which would force
 * Skia to re-walk and re-rasterize ~51,000 SVG vector elements every frame).
 * Whenever panning or zooming out exposes viewport margin outside the
 * pre-rasterized SVG quad, a lightweight Canvas2D overview backdrop fills only
 * the newly exposed margin strips in ~0.05ms, then commits the crisp vector
 * `viewBox` cleanly the instant the gesture settles.
 */
export class TreeViewportStage {
  private committed: ViewBoxRect;
  private viewportSize: { width: number; height: number } | null = null;
  private backdropVisible = false;
  private overviewCanvas: HTMLCanvasElement | null = null;
  private overviewKey = '';
  private overviewBox: ViewBoxRect = { x: 0, y: 0, w: 6000, h: 6000 };

  constructor(
    private readonly viewport: HTMLElement,
    private readonly svg: SVGSVGElement,
    private readonly backdrop: HTMLCanvasElement | null,
    initialViewBox: ViewBoxRect,
  ) {
    this.committed = { ...initialViewBox };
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
    this.overviewKey = '';
  }

  commitViewBox(box: ViewBoxRect, boxAttr: string): void {
    if (this.svg.style.transform !== '') this.svg.style.transform = '';
    if (this.backdropVisible && this.backdrop) {
      this.backdrop.style.opacity = '0';
      this.backdropVisible = false;
    }
    this.committed = { x: box.x, y: box.y, w: box.w, h: box.h };
    if (this.svg.getAttribute('viewBox') !== boxAttr) {
      this.svg.setAttribute('viewBox', boxAttr);
    }
  }

  applyInteractive(
    live: ViewBoxRect,
    boxAttr: string,
    realm: string,
    treeBox: { minX: number; minY: number; w: number; h: number },
    source: StaticRealmOverviewSource | null,
    allocated: ReadonlySet<string>,
    vocations: readonly string[],
    allNodes: Readonly<Record<string, PassiveNode>>,
  ): void {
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

    this.svg.style.transform = `translate3d(${tx.toFixed(2)}px,${ty.toFixed(2)}px,0) scale(${k.toFixed(5)})`;

    const exposesEdge = tx > 0.5 || ty > 0.5 || (tx + W * k) < (W - 0.5) || (ty + H * k) < (H - 0.5);
    if (exposesEdge && this.backdrop && source) {
      this.ensureOverview(realm, treeBox, source, allocated, vocations, allNodes);
      if (this.overviewCanvas) {
        const bw = Math.max(1, Math.round(W));
        const bh = Math.max(1, Math.round(H));
        if (this.backdrop.width !== bw || this.backdrop.height !== bh) {
          this.backdrop.width = bw;
          this.backdrop.height = bh;
        }
        const ctx = this.backdrop.getContext('2d');
        if (ctx) {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, bw, bh);
          const ob = this.overviewBox;
          const imgToWorldX = ob.w / OVERVIEW_PX;
          const imgToWorldY = ob.h / OVERVIEW_PX;
          const blitRect = (rx: number, ry: number, rw: number, rh: number): void => {
            const x0 = Math.max(0, rx), y0 = Math.max(0, ry);
            const x1 = Math.min(bw, rx + rw), y1 = Math.min(bh, ry + rh);
            if (x1 <= x0 || y1 <= y0) return;
            // Convert screen rect [x0..x1, y0..y1] -> world -> overviewCanvas source pixels
            const wx0 = (x0 - ox1) / s1, wy0 = (y0 - oy1) / s1;
            const wx1 = (x1 - ox1) / s1, wy1 = (y1 - oy1) / s1;
            let sx = (wx0 - ob.x) / imgToWorldX;
            let sy = (wy0 - ob.y) / imgToWorldY;
            let sw = (wx1 - wx0) / imgToWorldX;
            let sh = (wy1 - wy0) / imgToWorldY;
            let dx = x0, dy = y0, dw = x1 - x0, dh = y1 - y0;
            if (sx < 0) { const trim = -sx / sw; dx += dw * trim; dw -= dw * trim; sx = 0; sw = (wx1 - ob.x) / imgToWorldX; }
            if (sy < 0) { const trim = -sy / sh; dy += dh * trim; dh -= dh * trim; sy = 0; sh = (wy1 - ob.y) / imgToWorldY; }
            if (sx + sw > OVERVIEW_PX) { const over = (sx + sw - OVERVIEW_PX) / sw; dw -= dw * over; sw = OVERVIEW_PX - sx; }
            if (sy + sh > OVERVIEW_PX) { const over = (sy + sh - OVERVIEW_PX) / sh; dh -= dh * over; sh = OVERVIEW_PX - sy; }
            if (sw > 0.01 && sh > 0.01 && dw > 0.1 && dh > 0.1) {
              ctx.drawImage(this.overviewCanvas!, sx, sy, sw, sh, dx, dy, dw, dh);
            }
          };
          // Blit ONLY the exposed margin strips outside the GPU-transformed #tree-svg quad [tx..tx+W*k, ty..ty+H*k]!
          const qx0 = Math.max(0, Math.min(bw, tx));
          const qy0 = Math.max(0, Math.min(bh, ty));
          const qx1 = Math.max(0, Math.min(bw, tx + W * k));
          const qy1 = Math.max(0, Math.min(bh, ty + H * k));
          if (qx1 <= qx0 || qy1 <= qy0) {
            blitRect(0, 0, bw, bh);
          } else {
            if (qy0 > 0) blitRect(0, 0, bw, qy0);                // Top strip
            if (qy1 < bh) blitRect(0, qy1, bw, bh - qy1);        // Bottom strip
            if (qx0 > 0) blitRect(0, qy0, qx0, qy1 - qy0);       // Left strip
            if (qx1 < bw) blitRect(qx1, qy0, bw - qx1, qy1 - qy0); // Right strip
          }
        }
        if (!this.backdropVisible) {
          this.backdrop.style.opacity = '1';
          this.backdropVisible = true;
        }
      }
    } else if (this.backdropVisible && this.backdrop) {
      this.backdrop.style.opacity = '0';
      this.backdropVisible = false;
    }
  }

  private ensureOverview(
    realm: string,
    treeBox: { minX: number; minY: number; w: number; h: number },
    source: StaticRealmOverviewSource,
    allocated: ReadonlySet<string>,
    vocations: readonly string[],
    allNodes: Readonly<Record<string, PassiveNode>>,
  ): void {
    let allocSig = '';
    for (const id of allocated) allocSig += id + ',';
    const key = `${realm}|${treeBox.minX},${treeBox.minY},${treeBox.w},${treeBox.h}|${vocations.join(',')}|${allocSig}`;
    if (this.overviewKey === key && this.overviewCanvas) return;
    this.overviewKey = key;

    const pad = 120;
    const ob: ViewBoxRect = {
      x: treeBox.minX - pad,
      y: treeBox.minY - pad,
      w: Math.max(1, treeBox.w + pad * 2),
      h: Math.max(1, treeBox.h + pad * 2),
    };
    this.overviewBox = ob;

    if (!this.overviewCanvas) {
      this.overviewCanvas = document.createElement('canvas');
      this.overviewCanvas.width = OVERVIEW_PX;
      this.overviewCanvas.height = OVERVIEW_PX;
    }
    const ctx = this.overviewCanvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, OVERVIEW_PX, OVERVIEW_PX);

    const sx = OVERVIEW_PX / ob.w;
    const sy = OVERVIEW_PX / ob.h;
    ctx.setTransform(sx, 0, 0, sy, -ob.x * sx, -ob.y * sy);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Subtle concentric star guide rings on the main constellation
    if (realm === 'tree') {
      ctx.strokeStyle = 'rgba(196, 178, 146, 0.14)';
      ctx.lineWidth = 3;
      const radii = [280, 620, 1080, 1560, 2060, 2540, 2920];
      for (let i = 0; i < radii.length; i++) {
        ctx.beginPath();
        ctx.arc(3000, 3000, radii[i], 0, TAU);
        ctx.stroke();
      }
    }

    const paths = getCachedRealmPaths(realm, source);
    if (paths) {
      ctx.strokeStyle = PASSIVE_TREE_ROUTE_CFG.inactive;
      ctx.lineWidth = PASSIVE_TREE_ROUTE_CFG.width;
      ctx.stroke(paths.minor);
      ctx.lineWidth = PASSIVE_TREE_ROUTE_CFG.skeletonWidth;
      ctx.stroke(paths.skel);
    }

    if (allocated.size > 1) {
      ctx.strokeStyle = PASSIVE_TREE_ROUTE_CFG.active;
      ctx.lineWidth = PASSIVE_TREE_ROUTE_CFG.activeWidth;
      for (let i = 0; i < source.stdEdges.length; i++) {
        const e = source.stdEdges[i];
        if (!allocated.has(e.a.id) || !allocated.has(e.b.id)) continue;
        const route = source.passiveRoutes.get(e.routeKey);
        const p2d = route ? getRoutePath2D(route) : null;
        if (p2d) ctx.stroke(p2d);
      }
    }

    // Batch-fill standard nodes by state/kind bucket (only ~7 fill/stroke pairs total!)
    const buckets = new Map<string, { fill: string; stroke: string; sw: number; discs: { x: number; y: number; r: number }[] }>();
    const pushNode = (node: PassiveNode): void => {
      const isAlloc = allocated.has(node.id);
      const voc = node.vocation !== undefined ? VOCATIONS[node.vocation] : undefined;
      const fill = isAlloc ? (voc?.color ?? (node.kind === 'choice' ? '#8a68c8' : '#c8a84b'))
        : node.kind === 'keystone' ? '#351c27'
        : node.kind === 'notable' ? '#24253b'
        : node.kind === 'attr' ? '#1c3128'
        : node.kind === 'choice' ? '#241b36'
        : '#181922';
      const stroke = isAlloc ? '#ffe9a0'
        : voc ? voc.color
        : node.kind === 'keystone' || node.kind === 'notable' ? '#9e9284'
        : '#5e5a68';
      const sw = node.kind === 'keystone' || node.kind === 'notable' || node.kind === 'vocation' || node.kind === 'choice' ? 2.4 : 1.5;
      const bKey = `${fill}|${stroke}|${sw}`;
      let b = buckets.get(bKey);
      if (!b) { b = { fill, stroke, sw, discs: [] }; buckets.set(bKey, b); }
      b.discs.push({ x: node.x, y: node.y, r: passiveTreeNodeRadius(node) });
    };

    for (let i = 0; i < source.stdNodes.length; i++) pushNode(source.stdNodes[i]);
    if (vocations.length) {
      const vocSet = new Set(vocations);
      for (const k in allNodes) {
        const n = allNodes[k];
        if (n.vocation !== undefined && vocSet.has(n.vocation)) pushNode(n);
      }
    }

    for (const b of buckets.values()) {
      ctx.beginPath();
      for (let i = 0; i < b.discs.length; i++) {
        const d = b.discs[i];
        ctx.moveTo(d.x + d.r, d.y);
        ctx.arc(d.x, d.y, d.r, 0, TAU);
      }
      ctx.fillStyle = b.fill;
      ctx.fill();
      ctx.strokeStyle = b.stroke;
      ctx.lineWidth = b.sw;
      ctx.stroke();
    }
  }
}
