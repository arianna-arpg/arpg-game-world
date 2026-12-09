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

/** Furthest reach from the cast point in units of the original field radius. */
export function meridianReach(m?: Meridian): number {
  if (!m) return 1;
  if (m.ribbon) return m.wide ? 4 : 3.3;
  return 2.1;
}

function unwindProgress(m: Meridian, now: number): number {
  const t = clamp(((m.landedAt ?? now) - m.start) / m.span, 0, 1);
  return t * t * (3 - 2 * t);
}

export function meridianAxes(m: Meridian, radius: number, now: number) {
  const open = unwindProgress(m, now);
  const reach = meridianReach(m);
  const stretch = m.ribbon ? reach / sealRadius(m.shape, m.bearing, m.facing ?? m.bearing) : reach;
  return { long: radius * (1 + (stretch - 1) * open), short: radius * (1 - .76 * open), open };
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
  const open = unwindProgress(m, time);
  const remaining = 1 - open, heading = m.bearing;
  const dx = Math.cos(heading), dy = Math.sin(heading);
  const payout = meridianReach(m) * open;
  const outerAngle = heading - Math.PI / 2;
  const facing = m.facing ?? heading;
  const lip: Vec2[] = [], underside: Vec2[] = [];
  // Sample back from the peel point in fixed angular increments. As turns
  // are released, vertices retire at the hub without shifting the seam.
  const turns = 3 * remaining, steps = Math.max(1, Math.ceil(turns * 48));
  let seamX = 0, seamY = 0, seamWidth = 0;
  for (let i = 0; i <= steps; i++) {
    const turnsFromSeam = Math.min(turns, (steps - i) / 48);
    const u = turns > 0 ? 1 - turnsFromSeam / turns : i / steps;
    const angle = outerAngle - 2 * Math.PI * turnsFromSeam;
    const perimeter = sealRadius(m.shape, angle, facing);
    // The last lap follows the original rim. Its inner edge follows the
    // preceding lap, leaving a fine seam even at the square's corners.
    // Measure the original strip from the hub. Cutting the outer material
    // off that same spiral gradually exposes its full thickness at the seam.
    const material = remaining * u;
    const outer = Math.min(1, 1.5 * material);
    const inner = clamp(1.5 * (material - 1 / 3) + .042, 0, outer);
    const r = perimeter * (outer + inner) / 2;
    const width = perimeter * (outer - inner) / 2 * remaining + .065 * open * u;
    const nx = Math.cos(angle), ny = Math.sin(angle);
    seamX = r * nx;
    seamY = r * ny;
    seamWidth = width;
    lip.push({ x: seamX + width * nx, y: seamY + width * ny });
    underside.push({ x: seamX - width * nx, y: seamY - width * ny });
  }
  if (open > 0) {
    // Leave a polygon on the tangent of its current face. Ease the free
    // length onto the release bearing as the roll empties and tension rises.
    const seamRadius = sealRadius(m.shape, outerAngle, facing);
    const slope = (sealRadius(m.shape, outerAngle - .01, facing) - sealRadius(m.shape, outerAngle + .01, facing)) / (.02 * seamRadius);
    const bend = Math.hypot(seamX, seamY) * open;
    for (let i = 1; i <= 16; i++) {
      const u = i / 16;
      const along = payout * u;
      const curve = bend * u * u * (3 - 2 * u) + payout * slope * remaining * u * (1 - u) ** 2;
      const width = seamWidth * (1 - u * u);
      const x = seamX + along * dx - curve * dy, y = seamY + along * dy + curve * dx;
      lip.push({ x: x + width * dy, y: y - width * dx });
      underside.push({ x: x - width * dy, y: y + width * dx });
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
