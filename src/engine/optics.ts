// ---------------------------------------------------------------------------
// GLASSWORKS OF THE SPECULUM — Catoptric & Dioptric Optics (Pure Leaf)
//
// A pane has a finite face for owner-shot collisions and a separate footprint
// for holding an enemy. The normal used for reflection is also drawn in world space.

import type { Vec2 } from '../core/math';

export interface GlassFixture {
  face?: number;
  dullUntil?: number;
  arrayLevel?: number;
  partner?: Vec2;
  sightReadyAt?: number;
  marked?: number;
  markUntil?: number;
  boreLevel?: number;
  glintAt?: number;
  ember?: { pos: Vec2; angle: number; until: number; use: number; level: number };
}

export const GLASS = {
  holdTime: 1.6, focusDelay: .95, contactLife: .32,
  polishRecharge: 2, parallelPower: .15, returnPower: .4,
  sightReach: 200, sightRecharge: 1, glintReach: 112, glintRecharge: 1.5,
  emberLife: 2, emberRadius: 25, emberCatch: 8,
} as const;

export function glassFace(pos: Vec2, radius: number, angle: number) {
  const reach = Math.max(8, radius);
  return { center: { x: pos.x + Math.cos(angle) * (reach + 2), y: pos.y + Math.sin(angle) * (reach + 2) },
    span: reach * .85 };
}

export function reflectedBearing(incoming: number, normal: number): number {
  return 2 * normal + Math.PI - incoming;
}

export function beamFraction(from: Vec2, point: Vec2, angle: number, start: number, total: number): number {
  const forward = (point.x - from.x) * Math.cos(angle) + (point.y - from.y) * Math.sin(angle);
  return Math.min(1, Math.max(0, (start + Math.max(0, forward)) / Math.max(1, total)));
}

export const beamHalfWidth = (fraction: number) => 6 - 5 * fraction;

export interface MirrorPane {
  kind: OpticKind;
  /** Ultimate apparatuses retain their own chassis and autonomous pulse. */
  apparatus?: true;
  span: number;
  depth: number;
  targetId?: number;
  focus?: Vec2;
  fireAt?: number;
  power?: number;
  prisoner?: number;
  releaseAt?: number;
  /** Short-lived paint only, copied by value in the existing pane snapshot. */
  contactAt?: number;
  contactX?: number;
  contactY?: number;
  incoming?: number;
  outgoing?: number;
  outputStep?: number;
  outputCount?: number;
}

// Strike the finite silvered surface. The drawn long axis is perpendicular to its normal.
export function mirrorContact(from: Vec2, dir: number, reach: number, center: Vec2, normal: number, span: number, pad = 0): number | undefined {
  const nx = Math.cos(normal), ny = Math.sin(normal);
  const dx = Math.cos(dir), dy = Math.sin(dir);
  const incidence = dx * nx + dy * ny;
  if (Math.abs(incidence) < .0001) return;
  const along = ((center.x - from.x) * nx + (center.y - from.y) * ny) / incidence;
  if (along < -.001 || along > reach + .001) return;
  const offset = -(from.x + along * dx - center.x) * ny + (from.y + along * dy - center.y) * nx;
  return Math.abs(offset) <= span + pad ? Math.max(0, along) : undefined;
}

/** Circular body contained by the actual outline, with the actor centered in the pane. */
export function fitsMirror(m: MirrorPane, radius: number): boolean {
  if (m.kind === 'prism') return radius <= m.depth * m.span / Math.hypot(m.span, m.depth * 2);
  return radius <= Math.min(m.span, m.depth);
}

export type OpticKind = 'speculum' | 'prism' | 'lens' | 'witness' | 'focus';

export interface OpticSpec {
  kind: OpticKind;
  /** Damage multiplier applied to beams, projectiles, and ambient glints routed through this apparatus. */
  gain: number;
  /** Target acquisition & ambient glint reach (default OPTIC_CFG.aimRadius). */
  aimRadius?: number;
  /** Base number of outgoing rays/bolts emitted (default 1 for speculum/lens, 3 for prism). */
  splitCount?: number;
  /** Angular spacing (radians) between dispersed rays when splitCount + opticSplitCount > 1. */
  spreadRad?: number;
  /** Outgoing beam/flight range multiplier (default 1). */
  rangeMult?: number;
  /** Innate AoE flare damage fraction around the apparatus when triggered (default 0; stacked with opticFlareDamage). */
  flareScale?: number;
  /** Base radius of the AoE aperture flare around the apparatus (default OPTIC_CFG.flareRadius). */
  flareRadius?: number;
}

export const OPTIC_CFG = {
  /** Base maximum number of distinct Optical Apparatuses one beam or projectile can chain across. */
  defaultBounces: 5,
  /** Extra capture padding around an Optical Apparatus's body radius so aiming into mirrors feels crisp. */
  touchPad: 20,
  /** Default auto-aim / glint reach for Optical Apparatuses. */
  aimRadius: 420,
  /** Default aperture flare radius around an Optical Apparatus. */
  flareRadius: 28,
  /**Default angular step (radians) for multi-ray dispersion. */
  spreadRad: 0.34,
} as const;

/** Compute `count` evenly centered ray angles around `centerAngle` with spacing `spreadRad`. */
export function opticFanAngles(centerAngle: number, count: number, spreadRad: number = OPTIC_CFG.spreadRad): number[] {
  const n = Math.max(1, Math.round(count));
  if (n === 1) return [centerAngle];
  const out: number[] = [];
  const half = (n - 1) / 2;
  for (let i = 0; i < n; i++) {
    out.push(centerAngle + (i - half) * spreadRad);
  }
  return out;
}
