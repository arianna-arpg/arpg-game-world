import { cycleProgress } from './livingMotion';
import type { Brush } from './portraitInk';

// A common draft bends neighbouring flames. Each tip curls back and recovers
// at a slightly different time. Never detach the base from the wick.
export function firelight(d: Brush, offset = 0) {
  const phase = d.phase ?? d.stride;
  if (phase === undefined) return { lean: 0, lift: 0, curl: 0 };
  const wind = Math.sin(phase - offset * .32);
  if (d.stride !== undefined) {
    return { lean: .63 * wind, lift: .53 * Math.cos(phase - offset), curl: Math.sin(phase - offset) };
  }
  const ripple = Math.sin(5 * phase - offset * 1.4);
  const curl = Math.sin(8 * phase - offset + .55 * ripple);
  const lean = .66 * wind + .27 * ripple + .16 * curl;
  const lift = .58 * Math.cos(3 * phase - offset) + .28 * ripple - .14 * curl;
  return { lean, lift, curl };
}

// Drift downwind in the local coordinates of the flue. A spark is already
// cold when its phase wraps, so it never appears to return to the vent.
export function emberDrift(phase: number, offset: number) {
  const u = cycleProgress(phase, offset);
  return { distance: u, size: Math.sin(Math.PI * u) ** 2, curl: u * Math.sin(phase + offset) };
}

export function shedEmber(d: Brush, x: number, y: number, offset: number, reach: number, radius: number) {
  const phase = d.phase ?? d.stride;
  if (phase === undefined) return;
  const { distance, size, curl } = emberDrift(d.phase === undefined ? phase : 2 * phase, offset);
  if (size > .01) d.fleck('#ffd27a', x - reach * distance, y + .37 * reach * curl, radius * size);
}

// Top view of a rolling rim. Only the upper half is visible. The near side
// advances in facing space and the marks narrow as they roll out of sight.
export function wheelBands(d: Brush, x: number, y: number, radius: number, turns: number, color: string) {
  if (d.stride === undefined) return;
  const count = turns === 2 ? 10 : 8;
  for (let i = 0; i < count; i++) {
    const angle = d.stride * turns + i * (2 * Math.PI / count);
    const height = Math.sin(angle);
    if (height <= .001) continue;
    const u = x - radius * Math.cos(angle), half = 8 * height;
    d.l(color, 3.8 * height, u, y - half, u, y + half);
    if (!i) d.fleck('#ffd18c', u, y, 4.1 * height);
  }
}
