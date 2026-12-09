import { clamp, pointSegDist, type Vec2 } from '../core/math';
import { socketSpec, type SkillInstance } from './skills';

export interface Meridian {
  start: number;
  span: number;
  bearing: number;
  ribbon?: boolean;
  wide?: boolean;
  /** Impacts keep the footprint that actually landed for their entire fade. */
  landedAt?: number;
}

export function castMeridian(inst: SkillInstance, start: number, span: number, bearing: number): Meridian | undefined {
  const wide = !!socketSpec(inst, 'meridianBand');
  const ribbon = !!socketSpec(inst, 'meridianRibbon');
  return wide || ribbon ? { start, span, bearing, wide, ribbon } : undefined;
}

export function meridianAxes(m: Meridian, radius: number, now: number) {
  const t = clamp(((m.landedAt ?? now) - m.start) / m.span, 0, 1);
  const open = t * t * (3 - 2 * t);
  const extension = m.ribbon && !m.wide ? .55 : 1.1;
  return { long: radius * (1 + extension * open), short: radius * (1 - .76 * open), open };
}

const ribbonCache = new WeakMap<Meridian, { time: number; paths: Vec2[][] }>();
export const ribbonThickness = .09;
// Paths are normalized in world-facing coordinates, shared by the canvas mask and combat.
export function ribbonStrands(m: Meridian, now: number): Vec2[][] {
  const time = m.landedAt ?? now, cached = ribbonCache.get(m);
  if (cached?.time === time) return cached.paths;
  const { open, long } = meridianAxes(m, 1, time);
  const c = Math.cos(m.bearing), s = Math.sin(m.bearing);
  const paths: Vec2[][] = [];
  for (let strand = 0; strand < 3; strand++) {
    const points: Vec2[] = [];
    for (let j = 0; j <= 16; j++) {
      const u = (strand + .16 + .68 * j / 16) / 3;
      const a = u * Math.PI * 3.5, r = .14 + .76 * u;
      const x = (1-open) * r * Math.cos(a) + open * (2*u-1) * long;
      const y = (1-open) * r * Math.sin(a);
      points.push({ x: x*c-y*s, y: x*s+y*c });
    }
    paths.push(points);
  }
  ribbonCache.set(m, {time, paths});
  return paths;
}

export function meridianContains(m: Meridian, center: Vec2, radius: number, now: number, p: Vec2, body: number): boolean {
  if (radius <= 0) return false;
  const x = p.x - center.x, y = p.y - center.y;
  if (m.ribbon) {
    const limit = ribbonThickness + body / radius;
    for (const path of ribbonStrands(m, now)) {
      for (let i = 1; i < path.length; i++) {
        if (pointSegDist(x/radius, y/radius, path[i-1].x, path[i-1].y, path[i].x, path[i].y) <= limit) return true;
      }
    }
    return false;
  }
  const { long, short } = meridianAxes(m, radius, now);
  const c = Math.cos(m.bearing), s = Math.sin(m.bearing);
  return ((x * c + y * s) / Math.max(.01, long + body)) ** 2
    + ((y * c - x * s) / Math.max(.01, short + body)) ** 2 <= 1;
}
