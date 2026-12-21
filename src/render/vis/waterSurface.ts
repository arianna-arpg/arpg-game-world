import { WATER_LOOK, ordinaryWater, WATER_SURFACE } from '../../data/waterSurface';
import { GridWalkField } from '../../world/gridWalk';
import { noise } from './wallFinishes';
import { hash01 } from './color';

export interface WaterBounds { x: number; y: number; w: number; h: number }
export interface WaterDiscLike { pos: { x: number; y: number }; radius: number }

/** World-anchored, simulation-clock motion; page and camera boundaries cannot
 * restart a wave. Callers clip to the actual wet union, including shallow fords. */
export function waterRipple(gx: number, gy: number, time: number) {
  const seed = (Math.imul(gx, 73856093) ^ Math.imul(gy, 19349663)) >>> 0;
  const phase = hash01(seed, 3) * Math.PI * 2;
  return {
    x: (gx + .2 + hash01(seed, 1) * .6) * WATER_SURFACE.spacingX,
    y: (gy + .2 + hash01(seed, 2) * .6) * WATER_SURFACE.spacingY
      + Math.sin(time * .31 + phase) * WATER_SURFACE.drift,
    phase: phase + time * WATER_SURFACE.speed,
    length: WATER_SURFACE.length * (.6 + hash01(seed, 4) * .6),
    alpha: WATER_SURFACE.opacity * (.6 + .4 * Math.sin(time * .43 + phase) ** 2),
  };
}

// Zero-allocation scratch structures for quantized-alpha stroke batching and
// analytical disc-union trimming (eliminates full-screen non-convex Skia GPU
// clip-mask uploads and collapses ~2,200 per-wave stroke() calls to <= 8!).
const ALPHA_BINS = 4;
const BUCKET_ALPHAS = [0.65, 0.77, 0.88, 1.0] as const;
const bucketPaths: number[][] = Array.from({ length: ALPHA_BINS * 2 }, () => []);

const GRID_CELL = 128;
let gridHead = new Int32Array(256);
let gridNext = new Int32Array(512);
let gridDiscIdx = new Int32Array(512);
const nearX: number[] = [];
const nearY: number[] = [];
const nearR2: number[] = [];

function pushPolyMove(buf: number[], x: number, y: number): void {
  buf.push(NaN, x, y);
}
function pushPolyLine(buf: number[], x: number, y: number): void {
  buf.push(x, y);
}

function inNearDiscs(x: number, y: number, count: number): boolean {
  for (let i = 0; i < count; i++) {
    const dx = x - nearX[i], dy = y - nearY[i];
    if (dx * dx + dy * dy <= nearR2[i]) return true;
  }
  return false;
}

export function paintWaterSurface(
  ctx: CanvasRenderingContext2D,
  bounds: WaterBounds,
  time: number,
  opacityAt?: (x: number, y: number) => number,
  discs?: readonly WaterDiscLike[],
  strength = 1,
): void {
  if (bounds.w <= 0 || bounds.h <= 0) return;
  const c = WATER_SURFACE;
  for (let b = 0; b < bucketPaths.length; b++) bucketPaths[b].length = 0;

  // Build spatial grid over `bounds` when `discs` are supplied so dry cells skip
  // in O(1), interior cells batch without clipping, and shoreline ripples trim
  // analytically against their 1–3 overlapping circles with zero ctx.clip()!
  let useDiscs = false;
  let gOx = 0, gOy = 0, gCols = 0, gRows = 0;
  if (discs && discs.length > 0) {
    useDiscs = true;
    const pad = c.length * 1.3 + c.amplitude + 8;
    gOx = Math.floor((bounds.x - pad) / GRID_CELL);
    gOy = Math.floor((bounds.y - pad) / GRID_CELL);
    const gX1 = Math.floor((bounds.x + bounds.w + pad) / GRID_CELL);
    const gY1 = Math.floor((bounds.y + bounds.h + pad) / GRID_CELL);
    gCols = Math.max(1, gX1 - gOx + 1);
    gRows = Math.max(1, gY1 - gOy + 1);
    const totalCells = gCols * gRows;
    if (gridHead.length < totalCells) {
      gridHead = new Int32Array(Math.max(totalCells, gridHead.length * 2));
    }
    gridHead.fill(-1, 0, totalCells);
    let nodeCount = 0;
    const bx0 = bounds.x - pad, by0 = bounds.y - pad;
    const bx1 = bounds.x + bounds.w + pad, by1 = bounds.y + bounds.h + pad;
    for (let di = 0; di < discs.length; di++) {
      const d = discs[di];
      const r = d.radius;
      if (d.pos.x + r < bx0 || d.pos.x - r > bx1 || d.pos.y + r < by0 || d.pos.y - r > by1) continue;
      const cx0 = Math.max(0, Math.floor((d.pos.x - r) / GRID_CELL) - gOx);
      const cx1 = Math.min(gCols - 1, Math.floor((d.pos.x + r) / GRID_CELL) - gOx);
      const cy0 = Math.max(0, Math.floor((d.pos.y - r) / GRID_CELL) - gOy);
      const cy1 = Math.min(gRows - 1, Math.floor((d.pos.y + r) / GRID_CELL) - gOy);
      for (let cy = cy0; cy <= cy1; cy++) {
        const rowOff = cy * gCols;
        for (let cx = cx0; cx <= cx1; cx++) {
          if (nodeCount >= gridNext.length) {
            const nextCap = gridNext.length * 2;
            const nn = new Int32Array(nextCap);
            nn.set(gridNext);
            gridNext = nn;
            const nd = new Int32Array(nextCap);
            nd.set(gridDiscIdx);
            gridDiscIdx = nd;
          }
          const cell = rowOff + cx;
          gridDiscIdx[nodeCount] = di;
          gridNext[nodeCount] = gridHead[cell];
          gridHead[cell] = nodeCount++;
        }
      }
    }
    if (nodeCount === 0) return;
  }

  const gy0 = Math.floor(bounds.y / c.spacingY) - 1;
  const gy1 = Math.ceil((bounds.y + bounds.h) / c.spacingY);
  const gx0 = Math.floor(bounds.x / c.spacingX) - 1;
  const gx1 = Math.ceil((bounds.x + bounds.w) / c.spacingX);
  const padY = c.amplitude + 3.5;

  for (let gy = gy0; gy <= gy1; gy++) {
    const gyHash = Math.imul(gy, 19349663);
    for (let gx = gx0; gx <= gx1; gx++) {
      const seed = (Math.imul(gx, 73856093) ^ gyHash) >>> 0;
      const phase0 = hash01(seed, 3) * Math.PI * 2;
      const waveX = (gx + .2 + hash01(seed, 1) * .6) * c.spacingX;
      const waveY = (gy + .2 + hash01(seed, 2) * .6) * c.spacingY + Math.sin(time * .31 + phase0) * c.drift;
      const waveLen = c.length * (.6 + hash01(seed, 4) * .6);

      let insideAll = !useDiscs;
      let nearCount = 0;
      if (useDiscs && discs) {
        const cellX = Math.floor(waveX / GRID_CELL) - gOx;
        const cellY = Math.floor(waveY / GRID_CELL) - gOy;
        if (cellX < 0 || cellX >= gCols || cellY < 0 || cellY >= gRows) continue;
        for (let node = gridHead[cellY * gCols + cellX]; node !== -1; node = gridNext[node]) {
          const d = discs[gridDiscIdx[node]];
          const adx = Math.abs(waveX - d.pos.x);
          const ady = Math.abs(waveY - d.pos.y);
          const r = d.radius;
          if (adx > r + waveLen || ady > r + padY) continue;
          const farX = adx + waveLen;
          const farY = ady + padY;
          if (farX * farX + farY * farY <= r * r) {
            insideAll = true;
            nearCount = 1;
            break;
          }
          nearX[nearCount] = d.pos.x;
          nearY[nearCount] = d.pos.y;
          nearR2[nearCount] = r * r;
          nearCount++;
        }
        if (!insideAll && nearCount === 0) continue;
      }

      const opacity = opacityAt ? opacityAt(waveX, waveY) : 1;
      if (opacity <= 0) continue;

      const s = Math.sin(time * .43 + phase0);
      const ratio = (.6 + .4 * s * s) * opacity;
      const bin = ratio < 0.71 ? 0 : ratio < 0.825 ? 1 : ratio < 0.94 ? 2 : 3;
      const wavePhase = phase0 + time * c.speed;

      for (let band = 0; band < 2; band++) {
        const buf = bucketPaths[band * ALPHA_BINS + bin];
        const bandOff = band * 3;
        if (insideAll) {
          for (let i = 0; i <= 8; i++) {
            const t = i * 0.125;
            const x = waveX + (t - .5) * waveLen * 2;
            const y = waveY + Math.sin(t * Math.PI * 2 + wavePhase) * c.amplitude + bandOff;
            if (i === 0) pushPolyMove(buf, x, y);
            else pushPolyLine(buf, x, y);
          }
        } else {
          let penDown = false;
          let prevX = 0, prevY = 0;
          for (let i = 0; i <= 8; i++) {
            const t = i * 0.125;
            const x = waveX + (t - .5) * waveLen * 2;
            const y = waveY + Math.sin(t * Math.PI * 2 + wavePhase) * c.amplitude + bandOff;
            const wet = inNearDiscs(x, y, nearCount);
            if (wet) {
              if (!penDown) {
                if (i > 0) {
                  const mx = (prevX + x) * 0.5, my = (prevY + y) * 0.5;
                  if (inNearDiscs(mx, my, nearCount)) pushPolyMove(buf, mx, my);
                  else pushPolyMove(buf, x, y);
                  if (inNearDiscs(mx, my, nearCount)) pushPolyLine(buf, x, y);
                } else {
                  pushPolyMove(buf, x, y);
                }
                penDown = true;
              } else {
                pushPolyLine(buf, x, y);
              }
            } else if (penDown) {
              const mx = (prevX + x) * 0.5, my = (prevY + y) * 0.5;
              if (inNearDiscs(mx, my, nearCount)) pushPolyLine(buf, mx, my);
              penDown = false;
            }
            prevX = x; prevY = y;
          }
        }
      }
    }
  }

  ctx.save();
  ctx.lineWidth = 1.28;
  ctx.lineCap = 'round';
  for (let band = 0; band < 2; band++) {
    ctx.strokeStyle = band ? c.shadow : c.highlight;
    const bandScale = band ? 0.5 : 1;
    for (let bin = 0; bin < ALPHA_BINS; bin++) {
      const buf = bucketPaths[band * ALPHA_BINS + bin];
      if (buf.length === 0) continue;
      ctx.globalAlpha = strength * c.opacity * BUCKET_ALPHAS[bin] * bandScale;
      ctx.beginPath();
      let i = 0;
      while (i < buf.length) {
        if (Number.isNaN(buf[i])) {
          ctx.moveTo(buf[i + 1], buf[i + 2]);
          i += 3;
        } else {
          ctx.lineTo(buf[i], buf[i + 1]);
          i += 2;
        }
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Sunlands surface light. Sample once in world units. Crossfade the last
// strip into the next repeat so chunk and pattern edges are both invisible.
let pigment: HTMLCanvasElement | undefined;
function seaLight(): HTMLCanvasElement {
  if (pigment) return pigment;
  const sheet=document.createElement('canvas'), n=384;
  sheet.width=sheet.height=n;
  const c=sheet.getContext('2d')!, im=c.createImageData(n,n), p=im.data;
  const {sin,cos,abs,max,min}=Math;
  function light(x:number,y:number) {
    const f=noise(x*.023,y*.027);
    const v=y+5*sin(.044*x+.019*y)+9*f, u=x+7*sin(.07*y)+13*f;
    const a=noise(u*.031,v*.087),wave=sin(v*.37+a*4+.066*x);
    const caustic=abs(sin(u*.205)+cos(v*.254+sin(.13*u)));
    return min(1,max(0,(.23-caustic)*5))*20+(f-.5)*23+(a-.5)*19+wave*4+
      min(1,max(0,(wave-.89)*9))*max(0,a-.4)*103;
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=4*(x+y*n), tx=max(0,1-x/32),ty=max(0,1-y/32);
    const row=(v:number)=>light(x,v)*(1-tx)+(tx?light(x+n,v)*tx:0);
    const l=row(y)*(1-ty)+(ty?row(y+n)*ty:0);
    p[i]=28+l*.8;p[i+1]=77+l*.84;p[i+2]=96+l*.86;p[i+3]=255;
  }
  c.putImageData(im,0,0);
  return pigment=sheet;
}

type WaterTrace=(c:CanvasRenderingContext2D,grow:number)=>void;
let bank:HTMLCanvasElement | undefined;
/** The inverse of the union casts the shallow shelf into the water. A
 * pair of overlapping circles or two wet cells has no internal shore.
 * Work only at chunk bake time with a halo, never read the screen back. */
export function paintWaterBody(ctx:CanvasRenderingContext2D,trace:WaterTrace,
  ox=0,oy=0,shore=true,alpha=1):void {
  const {rim}=WATER_LOOK;
  ctx.save();
  if(shore){
    ctx.fillStyle=rim.color;ctx.globalAlpha=rim.alpha*alpha;
    trace(ctx,rim.grow);ctx.fill();
  }
  trace(ctx,0);
  const paint=ctx.createPattern(seaLight(),'repeat')!;
  paint.setTransform(new DOMMatrix().translate(-ox,-oy));
  ctx.globalAlpha=alpha;ctx.fillStyle=paint;ctx.fill();
  if(shore){
    const gap=30, width=ctx.canvas.width+2*gap,height=ctx.canvas.height+2*gap;
    const t=ctx.getTransform();
    const tile=bank??=document.createElement('canvas');
    if(tile.width!==width||tile.height!==height){tile.width=width;tile.height=height}
    const m=tile.getContext('2d')!;
    m.save();m.fillStyle='#10222b';m.fillRect(0,0,width,height);
    m.globalCompositeOperation='destination-out';m.setTransform(t.a,t.b,t.c,t.d,t.e+gap,t.f+gap);
    trace(m,0);m.fill();m.restore();
    ctx.clip();ctx.resetTransform();
    ctx.shadowColor='#65b4ae';ctx.shadowBlur=24;ctx.globalAlpha=alpha;
    ctx.drawImage(tile,-gap,-gap);
    ctx.shadowBlur=5;ctx.shadowColor='#94d8c9';
    ctx.drawImage(tile,-gap,-gap);
  }
  ctx.restore();
}

/** Collected while visiting visible regions. Most maps never allocate a path. */
export class GridWater {
  private spans: number[] = [];
  constructor(private cell: number) {}
  add(x: number, y: number): void {
    const s = this.spans, n = s.length;
    if (n && s[n - 2] === y && s[n - 1] === x) s[n - 1] += this.cell;
    else s.push(x, y, x + this.cell);
  }
  get wet(): boolean { return this.spans.length > 0; }
  private trace(ctx: CanvasRenderingContext2D, grow: number): void {
    const s = this.spans;
    for (let i = 0; i < s.length; i += 3)
      ctx.rect(s[i] - grow, s[i + 1] - grow, s[i + 2] - s[i] + grow * 2, this.cell + grow * 2);
  }
  body(ctx: CanvasRenderingContext2D, ox=0,oy=0): void {
    if (this.wet) paintWaterBody(ctx, (c,grow) => { c.beginPath(); this.trace(c, grow); },ox,oy);
  }
  waves(ctx: CanvasRenderingContext2D, bounds: WaterBounds, time: number, strength = 1): void {
    if (!this.wet) return;
    ctx.save(); ctx.beginPath(); this.trace(ctx, 0); ctx.clip();
    paintWaterSurface(ctx, bounds, time, undefined, undefined, strength); ctx.restore();
  }
  exclude(ctx: CanvasRenderingContext2D, b: WaterBounds): void {
    if (!this.wet) return;
    ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); this.trace(ctx, 0); ctx.clip('evenodd');
  }
}

// Coastal layouts may carry both movement discs AND a region at the same
// point. Exclude the latter from the disc sheen, even on a half-wet crest.
export function clipBeyondGridWater(ctx: CanvasRenderingContext2D, grid: unknown, b: WaterBounds): void {
  if (!(grid instanceof GridWalkField)) return;
  const d = grid.cell, mask = new GridWater(d);
  for (let y = Math.max(0, Math.floor(b.y / d) * d); y < Math.min(b.y + b.h, grid.rows * d); y += d)
    for (let x = Math.max(0, Math.floor(b.x / d) * d); x < Math.min(b.x + b.w, grid.cols * d); x += d)
      {
        const ax=x+d/2,ay=y+d/2,k=grid.regionAt(ax,ay);
        if (ordinaryWater(k) || k==='bridge'||k==='locale_bridge'||!grid.isWalkable(ax,ay)) mask.add(x,y);
      }
  mask.exclude(ctx, b);
}

/** Local bowl geometry, world ripple coordinates. Leave the rim, depth shade,
 * state-specific glints and jets to the vessel painter. */
export function basinWater(ctx: CanvasRenderingContext2D, pos: {x: number; y: number}, time: number,
  rx: number, ry = rx, rotation = 0): void {
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0,0,rx,ry,0,0,Math.PI*2); ctx.clip();
  paintWaterBody(ctx, c => { c.beginPath(); c.rect(-rx,-ry,rx*2,ry*2); },pos.x,pos.y,false);
  ctx.rotate(-rotation); ctx.translate(-pos.x,-pos.y);
  const r = Math.max(rx,ry);
  paintWaterSurface(ctx,{x:pos.x-r,y:pos.y-r,w:2*r,h:2*r},time);
  ctx.restore();
}
