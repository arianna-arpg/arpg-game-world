import type { HitShape } from './shapes';

export interface BodyContact { t: number; nx: number; ny: number }
const EPS = 1e-7;

/** First inward contact of a moving disc with a solid. Unlike a sight ray,
 * a body touching a surface may move away or tangentially without sticking.
 * Rectangles have rounded Minkowski corners, not oversized square corners. */
const SIGNS = [-1, 1] as const;

export function sweepBodyShape(s: HitShape, ax: number, ay: number,
  fx: number, fy: number, dx: number, dy: number, radius: number): BodyContact | null {
  if (dx * dx + dy * dy < EPS * EPS) return null;
  if (s.kind === 'circle') return circle(s.r + radius, fx - ax, fy - ay, dx, dy);
  if (s.kind === 'multi') {
    let bestT = Infinity, bestNx = 0, bestNy = 0, found = false;
    const parts = s.parts;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      const hit = circle(p.r + radius, fx - ax - p.dx, fy - ay - p.dy, dx, dy);
      if (hit !== null && (!found || hit.t < bestT)) {
        found = true;
        bestT = hit.t;
        bestNx = hit.nx;
        bestNy = hit.ny;
      }
    }
    return found ? { t: bestT, nx: bestNx, ny: bestNy } : null;
  }
  const c = Math.cos(s.rot ?? 0), n = Math.sin(s.rot ?? 0);
  const x = (fx - ax) * c + (fy - ay) * n, y = -(fx - ax) * n + (fy - ay) * c;
  const vx = dx * c + dy * n, vy = -dx * n + dy * c;
  let bestT = Infinity, bestNx = 0, bestNy = 0, found = false;
  for (let si = 0; si < 2; si++) {
    const sign = SIGNS[si];
    if (vx * sign < -EPS) {
      const t = (sign * (s.hw + radius) - x) / vx;
      if (t >= -EPS && t <= 1 && Math.abs(y + vy * t) <= s.hh) {
        const ct = Math.max(0, t);
        if (!found || ct < bestT) { found = true; bestT = ct; bestNx = sign; bestNy = 0; }
      }
    }
    if (vy * sign < -EPS) {
      const t = (sign * (s.hh + radius) - y) / vy;
      if (t >= -EPS && t <= 1 && Math.abs(x + vx * t) <= s.hw) {
        const ct = Math.max(0, t);
        if (!found || ct < bestT) { found = true; bestT = ct; bestNx = 0; bestNy = sign; }
      }
    }
    for (let oi = 0; oi < 2; oi++) {
      const other = SIGNS[oi];
      const hit = circle(radius, x - sign * s.hw, y - other * s.hh, vx, vy);
      if (hit !== null && (x + vx * hit.t) * sign >= s.hw - EPS
        && (y + vy * hit.t) * other >= s.hh - EPS) {
        if (!found || hit.t < bestT) { found = true; bestT = hit.t; bestNx = hit.nx; bestNy = hit.ny; }
      }
    }
  }
  return found ? { t: bestT, nx: bestNx * c - bestNy * n, ny: bestNx * n + bestNy * c } : null;
}

function circle(r: number, x: number, y: number, dx: number, dy: number): BodyContact | null {
  const a = dx * dx + dy * dy, b = x * dx + y * dy, c = x * x + y * y - r * r;
  if (b >= -EPS) return null; // leaving/tangent, including a numerically overlapping contact
  const disc = b * b - a * c;
  if (disc <= 0) return null;
  const t = Math.max(0, (-b - Math.sqrt(disc)) / a);
  if (t > 1) return null;
  const hx = x + dx * t, hy = y + dy * t, len = Math.hypot(hx, hy);
  if (len < EPS) return { t, nx: -dx / Math.sqrt(a), ny: -dy / Math.sqrt(a) };
  return { t, nx: hx / len, ny: hy / len };
}
