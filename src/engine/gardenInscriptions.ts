import type { StringSpan } from './puppetStrings';
import { Rng } from '../core/rng';
import { angleTo, dist, type Vec2 } from '../core/math';

export const GARDEN = { pollenRadius: 56, seedfallRadius: 78, huntRadius: 84, eruptionRadius: 18,
  maxSegments: 8, runnerWidth: 3, contactInterval: 0.9 } as const;

export interface Runner extends StringSpan { from: Vec2; to: Vec2; born: number; }
export interface GardenPaint { runners: Runner[]; tip?: Vec2; }
export interface ObjectGarden extends GardenPaint {
  rng: Rng;
  origin: Vec2;
  stolon: number;
  healing: number;
  taproot: number;
  growth: number;
  nextRunner: number;
  nextPollen: number;
  nextHunt: number;
  until: number;
  prey?: number;
  contacts: WeakMap<object, number>;
}

export function plantGarden(id: number, pos: Vec2, now: number, stolon: number, healing: number, taproot: number, growth: number): ObjectGarden {
  const rng = new Rng(Math.imul(id, 2654435761) ^ Math.imul(Math.round(pos.x), 73856093) ^ Math.round(pos.y) ^ Math.round(now * 60));
  return { origin: { ...pos }, rng, runners: [], stolon, healing, taproot, growth, contacts: new WeakMap(),
    nextRunner: now + rng.range(.9, 1.5), nextPollen: now + rng.range(3, 5), nextHunt: now + rng.range(1.5, 2.2), until: 0 };
}

/** Most nodes extend the previous shoot. Occasional forks grow from an older joint or the crown. */
export function extendRunner(g: ObjectGarden, now: number, clip: (from: Vec2, to: Vec2) => Vec2): void {
  if (g.runners.length >= GARDEN.maxSegments) return;
  for (let attempt = 0; attempt < 4; attempt++) {
    const branch = g.rng.next();
    const parent = branch < .23 ? undefined : branch < .52 ? g.rng.pick(g.runners) : g.runners[g.runners.length - 1];
    const from = parent?.to ?? g.origin;
    const angle = parent ? angleTo(parent.from, from) + g.rng.range(-.95, .95) : g.rng.range(0, Math.PI * 2);
    const length = g.rng.range(20, 34);
    const to = clip(from, { x: from.x + Math.cos(angle) * length, y: from.y + Math.sin(angle) * length });
    if (dist(to, g.origin) > 96 || dist(from, to) < 10 || g.runners.some(r => dist(r.to, to) < 10)) continue;
    g.runners.push({ from, to, born: now });
    return;
  }
}

/** Collision and paint follow the same extending stem. */
export function runnerTip(runner: Runner, now: number): Vec2 {
  const t = Math.max(0, Math.min(1, (now - runner.born) / .45));
  return t === 1 ? runner.to : { x: runner.from.x + (runner.to.x - runner.from.x) * t,
    y: runner.from.y + (runner.to.y - runner.from.y) * t };
}
