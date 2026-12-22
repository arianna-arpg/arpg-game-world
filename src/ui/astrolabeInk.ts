/** Paint the mounted vector artwork into transparent band surfaces before a
 * turn or viewport gesture. Chromium can rotate, pan, and zoom these without
 * repainting tens of thousands of SVG paths per frame. The original vector tree
 * takes over as soon as the gesture or sockets settle. */
interface Sheet {
  surface: SVGForeignObjectElement;
  canvas: HTMLCanvasElement;
  x: number; y: number; w: number; h: number;
  scale: number;
  dirty: boolean;
  paintCursor: number;
  paintingScale: number;
  paintingSearch: boolean;
}

const sharedPaths = new Map<string, Path2D>();
const EMPTY_DASH: number[] = [];
const dashCache = new Map<string, number[]>();

const MAX_SHARED_PATHS = 4096;
const MAX_DASH_CACHE = 256;

function putSharedPath(key: string, p: Path2D): Path2D {
  if (sharedPaths.size >= MAX_SHARED_PATHS) sharedPaths.delete(sharedPaths.keys().next().value!);
  sharedPaths.set(key, p);
  return p;
}

function cachedPath(d: string): Path2D {
  return sharedPaths.get(d) ?? putSharedPath(d, new Path2D(d));
}

function cachedCirclePath(cx: number, cy: number, r: number): Path2D {
  const key = `@c:${cx},${cy},${r}`;
  let p = sharedPaths.get(key);
  if (!p) { p = new Path2D(); p.arc(cx, cy, r, 0, 2 * Math.PI); putSharedPath(key, p); }
  return p;
}

function cachedLinePath(x1: number, y1: number, x2: number, y2: number): Path2D {
  const key = `@l:${x1},${y1},${x2},${y2}`;
  let p = sharedPaths.get(key);
  if (!p) { p = new Path2D(); p.moveTo(x1, y1); p.lineTo(x2, y2); putSharedPath(key, p); }
  return p;
}

function cachedDash(raw: string): number[] {
  let d = dashCache.get(raw);
  if (!d) {
    d = raw.trim().split(/[ ,]+/).map(Number);
    if (dashCache.size >= MAX_DASH_CACHE) dashCache.delete(dashCache.keys().next().value!);
    dashCache.set(raw, d);
  }
  return d;
}

export class AstrolabeInk {
  private sheets = new Map<SVGGElement, Sheet>();
  private groups?: SVGGElement[];
  private shown = false;
  private size?: { width: number; height: number };
  private observer?: ResizeObserver;
  private warmup?: number;
  private activityDeferTimer = 0;
  private prepared = false;
  constructor(private readonly svg: SVGSVGElement) {}

  /** Detached vectors still own their node identity and search styling. */
  *detachedInk(): Iterable<SVGGElement> {
    if (this.shown) for (const [ink, sheet] of this.sheets) {
      if (sheet.surface.isConnected) yield ink;
    }
  }

  private ensureObserver(): void {
    if (this.observer || typeof ResizeObserver !== 'function') return;
    this.observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0 && entry.contentRect.height > 0) {
        this.size = { width: entry.contentRect.width, height: entry.contentRect.height };
      }
    });
    this.observer.observe(this.svg);
  }

  svgSize(): { width: number; height: number } | undefined {
    return this.size;
  }

  isReady(): boolean {
    if (!this.prepared || !this.groups || !this.groups.length) return false;
    if (this.sheets.size !== this.groups.length) return false;
    for (const sheet of this.sheets.values()) {
      if (sheet.dirty || !sheet.scale) return false;
    }
    return true;
  }

  private screenScale(): number {
    this.ensureObserver();
    if (!this.size || !this.size.width) {
      const cw = this.svg.clientWidth, ch = this.svg.clientHeight;
      if (cw > 0 && ch > 0) this.size = { width: cw, height: ch };
    }
    const [, , w, h] = (this.svg.getAttribute('viewBox') ?? '').trim().split(/[ ,]+/).map(Number);
    return w && h && this.size ? Math.min(this.size.width / w, this.size.height / h) : .2;
  }

  invalidate(changed?: Element): void {
    this.prepared = false;
    if (!changed) {
      for (const sheet of this.sheets.values()) { sheet.dirty = true; sheet.paintCursor = 0; }
      return;
    }
    const group = changed.closest<SVGGElement>('[data-star-ink]');
    const sheet = group && this.sheets.get(group);
    if (sheet) { sheet.dirty = true; sheet.paintCursor = 0; }
  }

  private get inkGroups(): SVGGElement[] {
    return this.groups ??= [...this.svg.querySelectorAll<SVGGElement>('[data-star-ink]')];
  }

  private scale(): number {
    return Math.min(.4, Math.max(.18, this.screenScale() * devicePixelRatio));
  }

  private ensureSheet(ink: SVGGElement): Sheet | undefined {
    let sheet = this.sheets.get(ink);
    if (!sheet) {
      const box = ink.getBBox(), pad = 12;
      if (!box.width || !box.height) return undefined;
      const x = box.x - pad, y = box.y - pad, w = box.width + 2*pad, h = box.height + 2*pad;
      const canvas = document.createElement('canvas');
      const surface = document.createElementNS('http://www.w3.org/2000/svg', 'foreignObject');
      surface.setAttribute('data-star-sheet', '');
      surface.setAttribute('aria-hidden', 'true');
      surface.setAttribute('pointer-events', 'none');
      canvas.style.cssText = 'width:100%;height:100%;display:block;pointer-events:none';
      surface.append(canvas);
      sheet = { surface, canvas, x, y, w, h, scale: 0, dirty: true, paintCursor: 0, paintingScale: 0, paintingSearch: false };
      this.sheets.set(ink, sheet);
    }
    return sheet;
  }

  private paintSheetSlice(ink: SVGGElement, scale: number, searching: boolean, reuseCleanScale: boolean, budgetMs: number): boolean {
    const sheet = this.ensureSheet(ink);
    if (!sheet) return true;
    const needScaleUpgrade = !reuseCleanScale && scale > sheet.scale + .08;
    if (!sheet.dirty && sheet.scale && !needScaleUpgrade) return true;
    const { canvas, w, h, x, y } = sheet;
    const cw = Math.ceil(w * scale), ch = Math.ceil(h * scale);
    const children = ink.children;
    const total = children.length;
    const resumeSlice = sheet.paintCursor > 0 && sheet.paintCursor < total
      && sheet.paintingScale === scale && sheet.paintingSearch === searching
      && canvas.width === cw && canvas.height === ch;
    const ctx = canvas.getContext('2d');
    if (!ctx) return true;
    if (!resumeSlice) {
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw; canvas.height = ch;
        // Size the embedded HTML surface in bitmap pixels. Its SVG transform
        // places those pixels in the authored band without a world-sized backing.
        sheet.surface.setAttribute('width', String(cw));
        sheet.surface.setAttribute('height', String(ch));
        sheet.surface.setAttribute('transform', `translate(${x} ${y}) scale(${w / cw} ${h / ch})`);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      sheet.paintCursor = 0;
      sheet.paintingScale = scale;
      sheet.paintingSearch = searching;
    }
    ctx.setTransform(cw / w, 0, 0, ch / h, -x * cw / w, -y * ch / h);
    if (!Number.isFinite(budgetMs)) {
      for (let i = sheet.paintCursor; i < total; i++) {
        paint(ctx, children[i] as SVGGraphicsElement, searching, 'black', 'none', 1);
      }
      sheet.paintCursor = total;
      sheet.dirty = false;
      sheet.scale = scale;
      return true;
    }
    const deadline = performance.now() + budgetMs;
    while (sheet.paintCursor < total) {
      const chunkEnd = Math.min(total, sheet.paintCursor + 28);
      for (let i = sheet.paintCursor; i < chunkEnd; i++) {
        paint(ctx, children[i] as SVGGraphicsElement, searching, 'black', 'none', 1);
      }
      sheet.paintCursor = chunkEnd;
      if (sheet.paintCursor < total && performance.now() >= deadline) return false;
    }
    sheet.dirty = false;
    sheet.scale = scale;
    return true;
  }

  private paintSheet(ink: SVGGElement, scale: number, searching: boolean, reuseCleanScale = false): void {
    this.paintSheetSlice(ink, scale, searching, reuseCleanScale, Infinity);
  }

  /** Use sub-frame idle slices (<= 2.5ms) to prepare band surfaces between input
   *  frames so pointer hovers never inherit a multi-frame main-thread overhang. */
  warm(): void {
    if (this.warmup !== undefined || this.shown || typeof requestIdleCallback !== 'function') return;
    this.ensureObserver();
    if (this.prepared && this.groups && this.sheets.size === this.groups.length &&
        this.size && [...this.sheets.values()].every(s => !s.dirty && this.scale() <= s.scale + .08)) {
      return;
    }
    let next = 0;
    const drawNext = (deadline: IdleDeadline) => {
      this.warmup = undefined;
      if (this.shown || !this.svg.isConnected || this.svg.closest('.hidden, .folio-shelved') || (this.size ? !this.size.width : !this.svg.getClientRects().length)) return;
      const groups = this.inkGroups;
      if (!groups.length) return;
      if (next === 0 && this.prepared && this.sheets.size === groups.length &&
          [...this.sheets.values()].every(s => !s.dirty && this.scale() <= s.scale + .08)) {
        return;
      }
      const rem = typeof deadline?.timeRemaining === 'function' ? deadline.timeRemaining() : 2.5;
      const budget = Math.max(1.2, Math.min(2.5, rem - 1));
      const group = groups[next];
      if (group) {
        const done = this.paintSheetSlice(group, this.scale(), this.svg.classList.contains('tree-searching'), false, budget);
        if (done) next++;
      } else {
        next++;
      }
      if (next < groups.length) this.warmup = requestIdleCallback(drawNext);
      else this.prepared = true;
    };
    this.warmup = requestIdleCallback(drawNext);
  }

  /** Pause background band rasterization during active pointer movement so
   *  60fps hover frames never contend with offscreen canvas path drawing. */
  deferWarmOnActivity(): void {
    if (this.shown || this.prepared) return;
    if (this.warmup === undefined && !this.activityDeferTimer) return;
    if (this.warmup !== undefined) {
      cancelIdleCallback(this.warmup);
      this.warmup = undefined;
    }
    if (this.activityDeferTimer) clearTimeout(this.activityDeferTimer);
    this.activityDeferTimer = window.setTimeout(() => {
      this.activityDeferTimer = 0;
      if (!this.shown && !this.prepared && this.svg.isConnected && !this.svg.closest('.hidden, .folio-shelved')) {
        this.warm();
      }
    }, 180);
  }

  pauseWarmup(): void {
    this.stopWarmup();
  }

  private stopWarmup(): void {
    if (this.warmup !== undefined) cancelIdleCallback(this.warmup);
    this.warmup = undefined;
    if (this.activityDeferTimer) {
      clearTimeout(this.activityDeferTimer);
      this.activityDeferTimer = 0;
    }
  }

  show(reuseCleanScale = false): void {
    this.stopWarmup();
    const scale = this.scale();
    const searching = this.svg.classList.contains('tree-searching');
    for (const ink of this.inkGroups) this.paintSheet(ink, scale, searching, reuseCleanScale);
    this.prepared = true;
    // Read every bounding box before changing the mounted SVG. Interleaved
    // measurements and inserts force the whole tree through layout per band.
    if (!this.shown) for (const [ink, sheet] of this.sheets) {
      if (!sheet.scale) continue;
      ink.replaceWith(sheet.surface);
    }
    this.shown = true;
  }

  hide(): void {
    if (!this.shown) return;
    for (const [ink, sheet] of this.sheets) {
      if (sheet.surface.parentNode) sheet.surface.replaceWith(ink);
    }
    this.shown = false;
  }

  release(): void {
    this.stopWarmup();
    this.prepared = false;
    this.hide();
    for (const sheet of this.sheets.values()) {
      sheet.canvas.width = 0;
      sheet.canvas.height = 0;
    }
    this.sheets.clear();
    this.observer?.disconnect();
    this.observer = undefined;
  }
}

interface ParsedTransform {
  a: number; b: number; c: number; d: number; e: number; f: number;
}
const transformCache = new Map<string, ParsedTransform | null>();

/** Fast pure-JS parser for the passive tree's `translate(...) scale(...) [translate(...)]`
 *  transforms, avoiding tens of thousands of Blink SVGTransform Tear-Off allocations. */
function parseFastTransform(raw: string): ParsedTransform | null {
  const hit = transformCache.get(raw);
  if (hit !== undefined) return hit;
  let res: ParsedTransform | null = null;
  // Pattern 1: translate(tx ty) scale(s)
  // Pattern 2: translate(tx ty) scale(s) translate(tx2 ty2)
  const m = /^translate\(([-0-9.]+)[ ,]+([-0-9.]+)\)\s*scale\(([-0-9.]+)(?:[ ,]+([-0-9.]+))?\)(?:\s*translate\(([-0-9.]+)[ ,]+([-0-9.]+)\))?$/.exec(raw.trim());
  if (m) {
    const tx1 = +m[1], ty1 = +m[2];
    const sx = +m[3], sy = m[4] !== undefined ? +m[4] : sx;
    const tx2 = m[5] !== undefined ? +m[5] : 0;
    const ty2 = m[6] !== undefined ? +m[6] : 0;
    res = { a: sx, b: 0, c: 0, d: sy, e: tx1 + sx * tx2, f: ty1 + sy * ty2 };
  }
  if (transformCache.size >= 8192) transformCache.clear();
  transformCache.set(raw, res);
  return res;
}

function applyElementTransform(ctx: CanvasRenderingContext2D, el: SVGGraphicsElement, rawXf: string): void {
  const fast = parseFastTransform(rawXf);
  if (fast) {
    ctx.transform(fast.a, fast.b, fast.c, fast.d, fast.e, fast.f);
    return;
  }
  const transforms = el.transform.baseVal;
  for (let i = 0; i < transforms.numberOfItems; i++) {
    const m = transforms.getItem(i).matrix;
    ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f);
  }
}

/** The authored node/route painters use groups, paths, lines and circles with
 * local SVG transforms. Keep the hub painting and Vocation gate outside these
 * sheets so image resources and page-level masks stay with their renderer. */
function paint(ctx: CanvasRenderingContext2D, el: SVGGraphicsElement,
  searching: boolean, inheritedFill: string, inheritedStroke: string, alpha: number): void {
  const cls = el.getAttribute('class');
  if (cls && cls.includes('passive-node-hit')) return; // transparent input surface
  let localAlpha = alpha;
  const opAttr = el.style.opacity || el.getAttribute('opacity');
  if (opAttr) localAlpha *= +opAttr;
  if (searching && cls && cls.includes('passive-node-visual') && !el.querySelector('.search-hit')) localAlpha *= .16;
  if (localAlpha <= 0) return;

  const fill = el.getAttribute('fill') ?? inheritedFill;
  const stroke = el.getAttribute('stroke') ?? inheritedStroke;
  const tag = el.tagName;

  if (tag === 'g' || tag === 'G') {
    const rawXf = el.getAttribute('transform');
    const cap = el.getAttribute('stroke-linecap') as CanvasLineCap | null;
    const join = el.getAttribute('stroke-linejoin') as CanvasLineJoin | null;
    const width = el.getAttribute('stroke-width');
    const dash = el.getAttribute('stroke-dasharray');
    const needSave = rawXf !== null || cap !== null || join !== null || width !== null || dash !== null;
    if (needSave) {
      ctx.save();
      if (rawXf !== null) applyElementTransform(ctx, el, rawXf);
      if (width !== null) ctx.lineWidth = +width;
      if (dash !== null) ctx.setLineDash(cachedDash(dash));
      if (cap !== null) ctx.lineCap = cap;
      if (join !== null) ctx.lineJoin = join;
    }
    const children = el.children;
    for (let i = 0; i < children.length; i++) {
      paint(ctx, children[i] as SVGGraphicsElement, searching, fill, stroke, localAlpha);
    }
    if (needSave) ctx.restore();
    return;
  }

  let path: Path2D | undefined;
  if (tag === 'path' || tag === 'PATH') {
    const d = el.getAttribute('d');
    if (d) path = cachedPath(d);
  } else if (tag === 'circle' || tag === 'CIRCLE') {
    path = cachedCirclePath(+(el.getAttribute('cx') ?? 0), +(el.getAttribute('cy') ?? 0), +(el.getAttribute('r') ?? 0));
  } else if (tag === 'line' || tag === 'LINE') {
    path = cachedLinePath(+(el.getAttribute('x1') ?? 0), +(el.getAttribute('y1') ?? 0), +(el.getAttribute('x2') ?? 0), +(el.getAttribute('y2') ?? 0));
  }
  if (!path) return;

  const rawXf = el.getAttribute('transform');
  if (rawXf !== null) {
    ctx.save();
    applyElementTransform(ctx, el, rawXf);
  }
  const prevAlpha = ctx.globalAlpha;
  if (prevAlpha !== localAlpha) ctx.globalAlpha = localAlpha;

  if (fill !== 'none') {
    const fillOp = el.getAttribute('fill-opacity');
    const fillAlpha = fillOp !== null ? localAlpha * +fillOp : localAlpha;
    if (fillAlpha > 0) {
      if (ctx.globalAlpha !== fillAlpha) ctx.globalAlpha = fillAlpha;
      ctx.fillStyle = fill;
      ctx.fill(path);
    }
  }
  if (stroke !== 'none') {
    const strokeOp = el.getAttribute('stroke-opacity');
    const strokeAlpha = strokeOp !== null ? localAlpha * +strokeOp : localAlpha;
    if (strokeAlpha > 0) {
      if (ctx.globalAlpha !== strokeAlpha) ctx.globalAlpha = strokeAlpha;
      const width = el.getAttribute('stroke-width');
      const dash = el.getAttribute('stroke-dasharray');
      const cap = el.getAttribute('stroke-linecap') as CanvasLineCap | null;
      const join = el.getAttribute('stroke-linejoin') as CanvasLineJoin | null;
      const prevWidth = ctx.lineWidth;
      const prevCap = ctx.lineCap;
      const prevJoin = ctx.lineJoin;
      if (width !== null) ctx.lineWidth = +width;
      if (dash !== null) ctx.setLineDash(cachedDash(dash));
      if (cap !== null) ctx.lineCap = cap;
      if (join !== null) ctx.lineJoin = join;
      ctx.strokeStyle = stroke;
      ctx.stroke(path);
      if (dash !== null) ctx.setLineDash(EMPTY_DASH);
      if (width !== null) ctx.lineWidth = prevWidth;
      if (cap !== null) ctx.lineCap = prevCap;
      if (join !== null) ctx.lineJoin = prevJoin;
    }
  }

  if (ctx.globalAlpha !== prevAlpha) ctx.globalAlpha = prevAlpha;
  if (rawXf !== null) ctx.restore();
}
