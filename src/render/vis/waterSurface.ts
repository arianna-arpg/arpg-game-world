import { WATER_SURFACE } from '../../data/waterSurface';
import { hash01 } from './color';
export interface WaterBounds { x: number; y: number; w: number; h: number }
/** World-anchored, simulation-clock motion; page and camera boundaries cannot
 * restart a wave. Callers clip to the actual wet union, including shallow fords. */
export function waterRipple(gx: number, gy: number, time: number) {
  const seed = (Math.imul(gx, 73856093) ^ Math.imul(gy, 19349663)) >>> 0;
  const phase = hash01(seed, 3) * Math.PI * 2;
  return { x: (gx + .2 + hash01(seed, 1) * .6) * WATER_SURFACE.spacingX,
    y: (gy + .2 + hash01(seed, 2) * .6) * WATER_SURFACE.spacingY
      + Math.sin(time * .31 + phase) * WATER_SURFACE.drift,
    phase: phase + time * WATER_SURFACE.speed,
    length: WATER_SURFACE.length * (.6 + hash01(seed, 4) * .6),
    alpha: WATER_SURFACE.opacity * (.6 + .4 * Math.sin(time * .43 + phase) ** 2) };
}
const BUCKETS = 12;
const bucketWaves: number[][] = Array.from({ length: BUCKETS }, () => []);

export function paintWaterSurface(ctx: CanvasRenderingContext2D, bounds: WaterBounds, time: number, opacityAt?: (x: number, y: number) => number): void {
  const c = WATER_SURFACE;
  const maxOp = Math.max(0.01, c.opacity);
  for (let b = 0; b < BUCKETS; b++) bucketWaves[b].length = 0;
  let anyWave = false;
  const gy0 = Math.floor(bounds.y / c.spacingY) - 1, gy1 = Math.ceil((bounds.y + bounds.h) / c.spacingY);
  const gx0 = Math.floor(bounds.x / c.spacingX) - 1, gx1 = Math.ceil((bounds.x + bounds.w) / c.spacingX);
  for (let gy = gy0; gy <= gy1; gy++) {
    const gyTerm = Math.imul(gy, 19349663);
    for (let gx = gx0; gx <= gx1; gx++) {
      const seed = (Math.imul(gx, 73856093) ^ gyTerm) >>> 0;
      const p0 = hash01(seed, 3) * Math.PI * 2;
      const wx = (gx + .2 + hash01(seed, 1) * .6) * c.spacingX;
      const wy = (gy + .2 + hash01(seed, 2) * .6) * c.spacingY + Math.sin(time * .31 + p0) * c.drift;
      const opacity = opacityAt ? opacityAt(wx, wy) : 1;
      if (opacity <= 0) continue;
      const s = Math.sin(time * .43 + p0);
      const alpha = c.opacity * (.6 + .4 * s * s) * opacity;
      if (alpha <= 0.004) continue;
      const wPhase = p0 + time * c.speed;
      const wLen = c.length * (.6 + hash01(seed, 4) * .6);
      const bi = Math.min(BUCKETS - 1, Math.max(0, Math.floor((alpha / maxOp) * BUCKETS)));
      bucketWaves[bi].push(wx, wy, wPhase, wLen);
      anyWave = true;
    }
  }
  if (!anyWave) return;
  ctx.save(); ctx.lineWidth = 1; ctx.lineCap = 'round';
  for (let band = 0; band < 2; band++) {
    ctx.strokeStyle = band ? c.shadow : c.highlight;
    const bandMul = band ? 0.5 : 1;
    const yShift = band * 3;
    for (let bi = 0; bi < BUCKETS; bi++) {
      const arr = bucketWaves[bi];
      if (arr.length === 0) continue;
      ctx.globalAlpha = ((bi + 0.5) / BUCKETS) * maxOp * bandMul;
      ctx.beginPath();
      for (let k = 0; k < arr.length; k += 4) {
        const wx = arr[k], wy = arr[k + 1], wPhase = arr[k + 2], wLen2 = arr[k + 3] * 2;
        for (let i = 0; i <= 8; i++) {
          const t = i * 0.125;
          const x = wx + (t - .5) * wLen2;
          const y = wy + Math.sin(t * Math.PI * 2 + wPhase) * c.amplitude + yShift;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}
