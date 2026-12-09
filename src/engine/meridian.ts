import { clamp, pointSegDist, rand, type Vec2 } from '../core/math';
import { AOE_SHAPE, socketSpec, type SkillInstance } from './skills';

export interface Meridian {
  start: number;
  span: number;
  bearing: number;
  shape?: number;
  facing?: number;
  ribbon?: boolean;
  wide?: boolean;
  /** Impacts keep the footprint that actually landed for their entire fade. */
  landedAt?: number;
}

export function castMeridian(inst: SkillInstance, start: number, span: number, facing: number, shape = 0): Meridian | undefined {
  const wide = !!socketSpec(inst, 'meridianBand');
  const ribbon = !!socketSpec(inst, 'meridianRibbon');
  if (ribbon && (shape === 0 || shape === AOE_SHAPE.square || shape === AOE_SHAPE.triangle)) {
    return { start, span, facing, shape, bearing: rand(0, 2 * Math.PI), wide, ribbon };
  }
  return wide && shape === 0 ? { start, span, bearing: facing, wide } : undefined;
}

export function meridianAxes(m: Meridian, radius: number, now: number) {
  const t = clamp(((m.landedAt ?? now) - m.start) / m.span, 0, 1);
  const open = t * t * (3 - 2 * t);
  return { long: radius * (1 + 1.1 * open), short: radius * (1 - .76 * open), open };
}

interface RibbonFootprint { outline: Vec2[]; lip: Vec2[]; minX: number; maxX: number; minY: number; maxY: number }
const ribbonCache = new WeakMap<Meridian, { time: number; field: RibbonFootprint }>();

// Distance to the original seal's perimeter along a radial spoke. The square
// is world-aligned and the triangle's apex follows the cast, just like inAoe.
function sealRadius(shape: number | undefined, angle: number, facing: number): number {
  if (shape === AOE_SHAPE.square) return 1 / Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle)));
  if (shape === AOE_SHAPE.triangle) {
    const sector = 2 * Math.PI / 3;
    const sideNormal = Math.round((angle - facing) / sector - .5) * sector + facing + sector / 2;
    return .625 / Math.cos(angle - sideNormal);
  }
  return 1;
}

/** The same closed outline, in world axes and units of cast radius, is used
 * for contact, the edge lighting and the mask over the native Art painter. */
export function ribbonFootprint(m: Meridian, now: number): RibbonFootprint {
  const time = m.landedAt ?? now, cached = ribbonCache.get(m);
  if (cached?.time === time) return cached.field;
  const { open } = meridianAxes(m, 1, time);
  const remaining = 1 - open, heading = m.bearing;
  const dx = Math.cos(heading), dy = Math.sin(heading);
  const halfLength = m.wide ? 2 : 1.65;
  const head = -halfLength * open;
  const outerAngle = heading - Math.PI / 2;
  const twist = .42 * Math.sin(Math.PI * open);
  const lip: Vec2[] = [], underside: Vec2[] = [];
  // The outside pays out first. The cut stays tangent to the outgoing tail
  // while the remaining turns rotate and shrink at the trailing end.
  const turns = 3 * remaining, steps = Math.max(1, Math.ceil(turns * 48));
  let seamX = 0, seamY = 0, seamWidth = 0;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const angle = outerAngle - 2 * Math.PI * turns * (1 - u);
    const perimeter = sealRadius(m.shape, angle - twist, m.facing ?? heading);
    // The last lap follows the original rim. Its inner edge follows the
    // preceding lap, leaving a fine seam even at the square's corners.
    const pitch = 1 / Math.max(turns, 2);
    const outer = Math.min(1, u / (1 - pitch));
    const inner = clamp((u - pitch) / (1 - pitch) + .042, 0, outer);
    const r = remaining * perimeter * (outer + inner) / 2;
    const width = remaining * perimeter * (outer - inner) / 2 + .065 * open;
    const nx = Math.cos(angle), ny = Math.sin(angle);
    seamX = head * dx + r * nx;
    seamY = head * dy + r * ny;
    seamWidth = width;
    lip.push({ x: seamX + width * nx, y: seamY + width * ny });
    underside.push({ x: seamX - width * nx, y: seamY - width * ny });
  }
  if (open > 0) {
    for (let i = 1; i <= 16; i++) {
      const u = i / 16;
      const along = 2 * halfLength * open * u;
      const belly = .075 * Math.sin(Math.PI * u) * Math.min(1, 6 * open) * remaining;
      const width = seamWidth * (1 - u * u) + belly;
      lip.push({ x: seamX + along * dx + width * dy, y: seamY + along * dy - width * dx });
      underside.push({ x: seamX + along * dx - width * dy, y: seamY + along * dy + width * dx });
    }
  }
  const outline = lip.concat(underside.reverse());
  const field = { outline, lip, minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
  for (const p of outline) {
    field.minX = Math.min(field.minX, p.x);
    field.maxX = Math.max(field.maxX, p.x);
    field.minY = Math.min(field.minY, p.y);
    field.maxY = Math.max(field.maxY, p.y);
  }
  ribbonCache.set(m, { time, field });
  return field;
}

export function meridianContains(m: Meridian, center: Vec2, radius: number, now: number, p: Vec2, body: number): boolean {
  if (radius <= 0) return false;
  const x = p.x - center.x, y = p.y - center.y;
  if (m.ribbon) {
    const { outline, minX, maxX, minY, maxY } = ribbonFootprint(m, now);
    const px = x / radius, py = y / radius, reach = body / radius;
    if (px < minX - reach || px > maxX + reach || py < minY - reach || py > maxY + reach) return false;
    let inside = false;
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      const a = outline[j], b = outline[i];
      if (px >= Math.min(a.x,b.x)-reach && px <= Math.max(a.x,b.x)+reach
        && py >= Math.min(a.y,b.y)-reach && py <= Math.max(a.y,b.y)+reach
        && pointSegDist(px,py,a.x,a.y,b.x,b.y) <= reach) return true;
      if ((a.y > py) !== (b.y > py) && px < a.x + (py-a.y)*(b.x-a.x)/(b.y-a.y)) inside = !inside;
    }
    return inside;
  }
  const { long, short } = meridianAxes(m, radius, now);
  const c = Math.cos(m.bearing), s = Math.sin(m.bearing);
  return ((x * c + y * s) / Math.max(.01, long + body)) ** 2
    + ((y * c - x * s) / Math.max(.01, short + body)) ** 2 <= 1;
}
