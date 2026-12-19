import { type Vec2, dist, pointSegDist } from '../core/math';

/** A cord is pinned at both ends. Its middle joint carries momentum while the
 * hand pulls sideways. Parameters stay attached to the material as it stretches. */
export interface StringSpan {
  bend?: Vec2;
  strain?: { offset: Vec2; velocity: Vec2 };
}
export function steerSpan(span: StringSpan, a: Vec2, b: Vec2, aim: Vec2 | undefined, dt: number,
  clip: (a: Vec2, b: Vec2) => Vec2): void {
  if (!aim && !span.strain) return;
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const reach = Math.min(48, dist(a, b) * .55);
  const gain = aim ? Math.min(1, reach / Math.max(1, dist(mid, aim))) : 0;
  const tx = aim ? (aim.x - mid.x) * gain : 0, ty = aim ? (aim.y - mid.y) * gain : 0;
  const { offset, velocity } = span.strain ??= { offset: { x: 0, y: 0 }, velocity: { x: 0, y: 0 } };
  let left = Math.min(dt, .15);
  while (left > 0) {
    const h = Math.min(left, 1 / 90);
    velocity.x += ((tx - offset.x) * 150 - velocity.x * 19) * h;
    velocity.y += ((ty - offset.y) * 150 - velocity.y * 19) * h;
    offset.x += velocity.x * h; offset.y += velocity.y * h; left -= h;
  }
  if (!aim && Math.hypot(offset.x, offset.y, velocity.x, velocity.y) < .4) {
    span.bend = span.strain = undefined; return;
  }
  const scale = Math.min(1, reach / Math.max(.001, Math.hypot(offset.x, offset.y)));
  span.bend = clip(mid, { x: mid.x + offset.x * scale, y: mid.y + offset.y * scale });
}
export function spanPoint(a: Vec2, b: Vec2, bend: Vec2 | undefined, t: number): Vec2 {
  if (bend) {
    if (t <= .5) { b = bend; t *= 2; }
    else { a = bend; t = 2 * t - 1; }
  }
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}
export function spanTouches(a: Vec2, b: Vec2, bend: Vec2 | undefined, p: Vec2, r: number): boolean {
  if (!bend) return pointSegDist(p.x, p.y, a.x, a.y, b.x, b.y) <= r;
  return pointSegDist(p.x, p.y, a.x, a.y, bend.x, bend.y) <= r || pointSegDist(p.x, p.y, bend.x, bend.y, b.x, b.y) <= r;
}
/** Clip each straight half to the disk; endpoints alone miss a crossing cord. */
export function spanInDisk(a: Vec2, b: Vec2, bend: Vec2 | undefined, center: Vec2, r: number): [number, number][] {
  const out: [number, number][] = [];
  for (const start of [0, .5]) {
    const p = spanPoint(a, b, bend, start), q = spanPoint(a, b, bend, start + .5);
    const dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy);
    if (len < .001) { if (dist(p, center) <= r) out.push([start, start + .5]); continue; }
    const along = ((center.x - p.x) * dx + (center.y - p.y) * dy) / len;
    const cross = ((center.x - p.x) * dy - (center.y - p.y) * dx) / len;
    if (Math.abs(cross) > r) continue;
    const chord = Math.sqrt(Math.max(0, r * r - cross * cross));
    const lo = Math.max(0, (along - chord) / len), hi = Math.min(1, (along + chord) / len);
    if (lo < hi) out.push([start + lo * .5, start + hi * .5]);
  }
  return out;
}

/** Test the walked path against the cord's previous position. On a cord tied to
 * the walker, retracing the interior also counts; standing at the knot does not. */
export function cordCrossing(from: Vec2, to: Vec2, a: Vec2, b: Vec2, bend?: Vec2): Vec2 | undefined {
  const ends = bend ? [a, bend, b] : [a, b];
  const dx = to.x - from.x, dy = to.y - from.y;
  for (let i = 1; i < ends.length; i++) {
    const p = ends[i-1], q = ends[i], sx = q.x-p.x, sy = q.y-p.y, len = Math.hypot(sx,sy);
    if (len < 8) continue;
    const det = dx*sy - dy*sx, px = p.x-from.x, py = p.y-from.y;
    if (Math.abs(det) > .001) {
      const t = (px*sy-py*sx)/det, u = (px*dy-py*dx)/det;
      if (t > 0 && t <= 1 && u > .03 && u < .97) return { x: p.x+u*sx, y: p.y+u*sy };
    }
    const u = ((to.x-p.x)*sx+(to.y-p.y)*sy)/(len*len);
    if (u > 0 && u < 1 && Math.min(dist(from,p),dist(from,q)) < 1 &&
      pointSegDist(to.x,to.y,p.x,p.y,q.x,q.y) < .75) return { ...to };
  }
}
