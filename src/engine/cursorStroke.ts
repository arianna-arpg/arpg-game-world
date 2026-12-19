import { angleTo, dist, type Vec2 } from '../core/math';

/** A world-space drawing tip. Both its target and its actual position stay
 * within reach of the moving hand, even when the hand outruns the tip. */
export function advanceCursorTip(from: Vec2, origin: Vec2, aim: Vec2, reach: number, travel: number,
  clip: (from: Vec2, to: Vec2) => Vec2): Vec2 {
  const toward = (a: Vec2, b: Vec2, limit: number): Vec2 => {
    const angle = angleTo(a, b), length = Math.min(dist(a, b), limit);
    return { x: a.x + Math.cos(angle) * length, y: a.y + Math.sin(angle) * length };
  };
  const goal = toward(origin, aim, reach);
  return clip(origin, toward(origin, toward(from, goal, travel), reach));
}
