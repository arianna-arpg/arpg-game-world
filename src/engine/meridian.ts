import { clamp, pointSegDist, rand, type Vec2 } from '../core/math';
import { AOE_SHAPE, hostSockets, type SkillInstance } from './skills';

export interface Meridian {
  start: number;
  span: number;
  bearing: number;
  shape: number;
  facing: number;
  along: number;
  across: number;
  turns: number;
  length: number;
  /** Impacts keep the footprint that actually landed for their entire fade. */
  landedAt?: number;
}

export function castMeridian(inst: SkillInstance, start: number, span: number, facing: number, shape = 0): Meridian | undefined {
  if (shape !== AOE_SHAPE.circle && shape !== AOE_SHAPE.square && shape !== AOE_SHAPE.triangle) return;
  let along = 1, across = 1, turns = 0, length = 0;
  for (const gem of hostSockets(inst)) {
    const morph = gem.def.fieldMorph;
    if (morph?.stretch) {
      along *= morph.stretch.along;
      across *= morph.stretch.across;
    }
    if (morph?.unwind) {
      turns += morph.unwind.turns;
      length += morph.unwind.length;
    }
  }
  if (along === 1 && across === 1 && !turns) return;
  return { start, span, facing, shape, bearing: turns ? rand(0, 2 * Math.PI) : facing, along, across, turns, length };
}

/** Furthest reach from the cast point in units of the original field radius. */
export function meridianReach(m?: Meridian): number {
  if (!m) return 1;
  const rim = m.shape === AOE_SHAPE.square ? Math.SQRT2 : m.shape === AOE_SHAPE.triangle ? 1.25 : 1;
  return Math.max(rim, m.length) * Math.max(1, m.along, m.across);
}

function morphProgress(m: Meridian, now: number): number {
  const t = clamp(((m.landedAt ?? now) - m.start) / m.span, 0, 1);
  return t * t * (3 - 2 * t);
}

/** World-space transform about the cast point, independent of the release bearing. */
export function fieldStretch(m: Meridian, now: number) {
  const open = morphProgress(m, now);
  const along = 1 + (m.along - 1) * open, across = 1 + (m.across - 1) * open;
  const c = Math.cos(m.facing), s = Math.sin(m.facing), delta = along - across;
  return { xx: across + delta * c * c, xy: delta * c * s, yy: across + delta * s * s, along, across };
}

interface FieldFootprint { outline: Vec2[]; lip: Vec2[]; minX: number; maxX: number; minY: number; maxY: number }
const footprintCache = new WeakMap<Meridian, { time: number; field: FieldFootprint }>();

// Distance to the original seal's perimeter along a radial spoke. The square
// is world-aligned and the triangle's apex follows the cast, just like inAoe.
function sealRadius(shape: number, angle: number, facing: number): number {
  if (shape === AOE_SHAPE.square) return 1 / Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle)));
  if (shape === AOE_SHAPE.triangle) {
    const sector = 2 * Math.PI / 3;
    const sideNormal = Math.round((angle - facing) / sector - .5) * sector + facing + sector / 2;
    return .625 / Math.cos(angle - sideNormal);
  }
  return 1;
}

/** Map the Art's ink along the strip before the whole field receives its aimed stretch. */
export function ribbonInkScale(m: Meridian, now: number) {
  const open = morphProgress(m, now);
  return { along: 1 + (m.length / sealRadius(m.shape, m.bearing, m.facing) - 1) * open, across: 1 - .76 * open };
}

function peelRibbon(m: Meridian, open: number) {
  const remaining = 1 - open, heading = m.bearing;
  const dx = Math.cos(heading), dy = Math.sin(heading);
  const payout = m.length * open;
  const outerAngle = heading - Math.PI / 2;
  const facing = m.facing;
  const lip: Vec2[] = [], underside: Vec2[] = [];
  // Sample back from the peel point in fixed angular increments. As turns
  // are released, vertices retire at the hub without shifting the seam.
  const pitch = 1 / Math.max(2, m.turns);
  const turns = m.turns * remaining, steps = Math.max(1, Math.ceil(turns * 48));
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
    const outer = Math.min(1, material / (1 - pitch));
    const inner = clamp((material - pitch) / (1 - pitch) + .042, 0, outer);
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
  return { outline: lip.concat(underside.reverse()), lip };
}

function sealOutline(m: Meridian): Vec2[] {
  if (m.shape === AOE_SHAPE.square) return [{x:-1,y:-1}, {x:1,y:-1}, {x:1,y:1}, {x:-1,y:1}];
  const count = m.shape === AOE_SHAPE.triangle ? 3 : 96;
  const radius = count === 3 ? 1.25 : 1;
  return Array.from({ length: count }, (_, i) => {
    const a = m.facing + i * 2 * Math.PI / count;
    return { x: radius * Math.cos(a), y: radius * Math.sin(a) };
  });
}

/** Final silhouette in units of cast radius. Hit tests and paint use the
 * same vertices, including the exposed lip of a partially unwound seal. */
export function fieldFootprint(m: Meridian, now: number): FieldFootprint {
  const time = m.landedAt ?? now, cached = footprintCache.get(m);
  if (cached?.time === time) return cached.field;
  const { outline, lip } = m.turns ? peelRibbon(m, morphProgress(m, time)) : { outline: sealOutline(m), lip: [] };
  const { xx, xy, yy } = fieldStretch(m, time);
  const field = { outline, lip, minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
  for (const p of outline) {
    const { x, y } = p;
    p.x = xx * x + xy * y;
    p.y = xy * x + yy * y;
    field.minX = Math.min(field.minX, p.x);
    field.maxX = Math.max(field.maxX, p.x);
    field.minY = Math.min(field.minY, p.y);
    field.maxY = Math.max(field.maxY, p.y);
  }
  footprintCache.set(m, { time, field });
  return field;
}

export function meridianContains(m: Meridian, center: Vec2, radius: number, now: number, p: Vec2, body: number): boolean {
  if (radius <= 0) return false;
  const x = p.x - center.x, y = p.y - center.y;
  if (m.turns || m.shape !== AOE_SHAPE.circle) {
    const { outline, minX, maxX, minY, maxY } = fieldFootprint(m, now);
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
  const { along, across } = fieldStretch(m, now);
  const c = Math.cos(m.facing), s = Math.sin(m.facing);
  return ((x * c + y * s) / Math.max(.01, radius * along + body)) ** 2
    + ((y * c - x * s) / Math.max(.01, radius * across + body)) ** 2 <= 1;
}
