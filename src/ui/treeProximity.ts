import { panelMoveEpoch } from './panelmove';

/** Project each band once per pointer scan, bucketed into a 160-unit 2D spatial
 * hash in frame-local coordinates. Inverting the band's screen CTM visits only
 * the 4–8 nearby circles instead of scanning all 3,160 passive nodes. */
type Candidate = { el: SVGCircleElement; x: number; y: number };
type FrameBucket = { grid: Map<number, Candidate[]>; all: Candidate[] };
type Index = Map<SVGGraphicsElement, FrameBucket>;
type CachedCtm = { key: string; m: DOMMatrix | null };

const CELL_SIZE = 160;
const CELL_OFFSET = 0x8000;
const CELL_STRIDE = 0x10000;

function packCell(gx: number, gy: number): number {
  return (gx + CELL_OFFSET) * CELL_STRIDE + (gy + CELL_OFFSET);
}

const indices = new WeakMap<SVGSVGElement, { selector: string; index: Index | null }>();
const ctmMemo = new WeakMap<SVGGraphicsElement, CachedCtm>();
const svgResizeRev = new WeakMap<SVGSVGElement, number>();
const observedSvgs = new WeakSet<SVGSVGElement>();
let sharedResizeObserver: ResizeObserver | null = null;

function observeSvgResize(svg: SVGSVGElement): number {
  if (!observedSvgs.has(svg) && typeof ResizeObserver === 'function') {
    observedSvgs.add(svg);
    sharedResizeObserver ??= new ResizeObserver((entries) => {
      for (let i = 0; i < entries.length; i++) {
        const target = entries[i].target;
        if (target instanceof SVGSVGElement) {
          svgResizeRev.set(target, (svgResizeRev.get(target) ?? 0) + 1);
        }
      }
    });
    sharedResizeObserver.observe(svg);
  }
  return svgResizeRev.get(svg) ?? 0;
}

function getFrameScreenCTM(svg: SVGSVGElement, frame: SVGGraphicsElement, svgStamp: string): DOMMatrix | null {
  const key = frame === svg ? svgStamp : `${svgStamp}|${frame.style.transform}`;
  const hit = ctmMemo.get(frame);
  if (hit && hit.key === key) return hit.m;
  const m = frame.getScreenCTM();
  ctmMemo.set(frame, { key, m });
  return m;
}

/** Pre-seed the 2D spatial hash from already-indexed circles so the very first
 *  proximity hover runs in O(1) without walking 51,000+ SVG elements. */
export function seedTreeProximityCircles(
  svg: SVGSVGElement,
  selector: string,
  circles: Iterable<SVGCircleElement>,
  layered = false,
): void {
  const index: Index = new Map();
  let defaultBucket: FrameBucket | undefined;
  for (const el of circles) {
    const frame: SVGGraphicsElement = layered ? (el.closest<SVGGElement>('[data-star-band]') ?? svg) : svg;
    let bucket: FrameBucket | undefined;
    if (frame === svg) {
      if (!defaultBucket) {
        defaultBucket = { grid: new Map(), all: [] };
        index.set(svg, defaultBucket);
      }
      bucket = defaultBucket;
    } else {
      bucket = index.get(frame);
      if (!bucket) {
        bucket = { grid: new Map(), all: [] };
        index.set(frame, bucket);
      }
    }
    const x = el.cx.baseVal.value, y = el.cy.baseVal.value;
    const cand: Candidate = { el, x, y };
    bucket.all.push(cand);
    const gx = Math.floor(x / CELL_SIZE), gy = Math.floor(y / CELL_SIZE);
    if (gx >= -CELL_OFFSET && gx < CELL_OFFSET && gy >= -CELL_OFFSET && gy < CELL_OFFSET) {
      const key = packCell(gx, gy);
      const cell = bucket.grid.get(key);
      if (cell) cell.push(cand);
      else bucket.grid.set(key, [cand]);
    }
  }
  indices.set(svg, { selector, index });
}

export function invalidateTreeProximity(svg: SVGSVGElement): void {
  indices.delete(svg);
  svgResizeRev.set(svg, (svgResizeRev.get(svg) ?? 0) + 1);
}

function circleIndex(svg: SVGSVGElement, selector: string): Index | null {
  const cached = indices.get(svg);
  if (cached?.selector === selector) return cached.index;
  const temporarySheets = !!svg.querySelector('foreignObject[data-star-sheet]');
  const index: Index = new Map();
  for (const el of svg.querySelectorAll(selector)) {
    if (!(el instanceof SVGCircleElement)) {
      if (!temporarySheets) indices.set(svg, { selector, index: null });
      return null;
    }
    const frame = el.closest<SVGGElement>('[data-star-band]') ?? svg;
    let bucket = index.get(frame);
    if (!bucket) {
      bucket = { grid: new Map(), all: [] };
      index.set(frame, bucket);
    }
    const x = el.cx.baseVal.value, y = el.cy.baseVal.value;
    const cand: Candidate = { el, x, y };
    bucket.all.push(cand);
    const gx = Math.floor(x / CELL_SIZE), gy = Math.floor(y / CELL_SIZE);
    if (gx >= -CELL_OFFSET && gx < CELL_OFFSET && gy >= -CELL_OFFSET && gy < CELL_OFFSET) {
      const key = packCell(gx, gy);
      const cell = bucket.grid.get(key);
      if (cell) cell.push(cand);
      else bucket.grid.set(key, [cand]);
    }
  }
  if (!temporarySheets) indices.set(svg, { selector, index });
  return index;
}

export function nearestTreeTarget(svg: SVGSVGElement, selector: string, point: { clientX: number; clientY: number },
  radius: number, held: Element | null = null, stick = 1): SVGElement | null {
  if (svg.hasAttribute('data-panzoom-gesture')) return null;
  let best: SVGElement | null = null, distance = radius;
  function consider(el: SVGElement, x: number, y: number): void {
    const d = Math.hypot(point.clientX - x, point.clientY - y) * (el === held ? stick : 1);
    if (d < distance) { distance = d; best = el; }
  }
  const index = circleIndex(svg, selector);
  if (index) {
    const pad = radius / Math.max(.01, stick);
    const svgConnected = svg.isConnected;
    const resizeRev = observeSvgResize(svg);
    const docRoot = svg.ownerDocument?.documentElement;
    const uiScale = docRoot ? docRoot.style.getPropertyValue('--ui-scale') : '';
    const panelCls = svg.parentElement?.parentElement?.className ?? '';
    const winDims = typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : '';
    const svgStamp = `${resizeRev}|${panelMoveEpoch()}|${winDims}|${uiScale}|${panelCls}|${svg.getAttribute('viewBox') ?? ''}|${svg.style.transform}`;
    for (const [frame, bucket] of index) {
      const m = getFrameScreenCTM(svg, frame, svgStamp);
      if (!m) continue;
      const det = m.a * m.d - m.b * m.c;
      if (Math.abs(det) > 1e-8) {
        const invDet = 1 / det;
        const dx = point.clientX - m.e, dy = point.clientY - m.f;
        const lx = (m.d * dx - m.c * dy) * invDet;
        const ly = (m.a * dy - m.b * dx) * invDet;
        const absInv = Math.abs(invDet);
        const localPad = pad / Math.hypot(m.a, m.b);
        const padX = Math.max(localPad, (Math.abs(m.d) + Math.abs(m.c)) * absInv * pad) + 1e-4;
        const padY = Math.max(localPad, (Math.abs(m.a) + Math.abs(m.b)) * absInv * pad) + 1e-4;
        const gx0 = Math.floor((lx - padX) / CELL_SIZE), gx1 = Math.floor((lx + padX) / CELL_SIZE);
        const gy0 = Math.floor((ly - padY) / CELL_SIZE), gy1 = Math.floor((ly + padY) / CELL_SIZE);
        if (gx0 >= -CELL_OFFSET && gx1 < CELL_OFFSET && gy0 >= -CELL_OFFSET && gy1 < CELL_OFFSET &&
            (gx1 - gx0 + 1) * (gy1 - gy0 + 1) <= bucket.all.length) {
          const { grid } = bucket;
          for (let gx = gx0; gx <= gx1; gx++) {
            for (let gy = gy0; gy <= gy1; gy++) {
              const cell = grid.get(packCell(gx, gy));
              if (!cell) continue;
              for (let i = 0; i < cell.length; i++) {
                const { el, x, y } = cell[i];
                if (svgConnected && !el.isConnected) continue;
                const sx = m.a * x + m.c * y + m.e, sy = m.b * x + m.d * y + m.f;
                if (Math.abs(point.clientX - sx) <= pad && Math.abs(point.clientY - sy) <= pad) consider(el, sx, sy);
              }
            }
          }
          continue;
        }
      }
      // Fallback for singular CTM or very small node sets zoomed far out
      for (const { el, x, y } of bucket.all) {
        if (svgConnected && !el.isConnected) continue;
        const sx = m.a * x + m.c * y + m.e, sy = m.b * x + m.d * y + m.f;
        if (Math.abs(point.clientX - sx) <= pad && Math.abs(point.clientY - sy) <= pad) consider(el, sx, sy);
      }
    }
  } else {
    for (const el of svg.querySelectorAll<SVGElement>(selector)) {
      const r = el.getBoundingClientRect();
      if (r.width > 0) consider(el, r.x + r.width / 2, r.y + r.height / 2);
    }
  }
  return best;
}
