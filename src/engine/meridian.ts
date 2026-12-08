import { clamp, type Vec2 } from '../core/math';
export interface Meridian {
  start: number;
  span: number;
  bearing: number;
}
export function meridianAxes(m: Meridian, radius: number, now: number) {
  const t = clamp((now - m.start) / m.span, 0, 1);
  const open = t * t * (3 - 2 * t);
  return { long: radius * (1 + 1.1 * open), short: radius * (1 - .76 * open), open };
}
// Use the same oriented ellipse for the occupied ground and its painted rim.
export function meridianContains(m: Meridian, center: Vec2, radius: number, now: number, p: Vec2, body: number): boolean {
  const { long, short } = meridianAxes(m, radius, now);
  const c = Math.cos(m.bearing), s = Math.sin(m.bearing);
  const x = p.x - center.x, y = p.y - center.y;
  return ((x * c + y * s) / Math.max(.01, long + body)) ** 2
    + ((y * c - x * s) / Math.max(.01, short + body)) ** 2 <= 1;
}
