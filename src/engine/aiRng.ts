// ---------------------------------------------------------------------------
// AI OFF-STREAM PRNG — deterministic per-actor mulberry32 rolls.
//
// Every AI cadence, wander, morale, dodge, feint, and routine roll steps the
// actor's own `aiDie` state rather than global `Math.random()`. Thus AI tick
// timing, streaming residency, or ambient wildlife routines never perturb the
// global loot/combat/worldgen RNG stream.
//
// Seamless-safe seed source: prefers `world.manifest.seed` on campaign World,
// falling back cleanly to `world.zone.seed` on `NativeSceneAIHost` (where
// `MASS_ZONE.seed` carries the worldmass run seed).
// ---------------------------------------------------------------------------

export interface AIRngBody {
  readonly id: number;
  aiDie?: number;
  aiMotorRng?: number;
}

export interface AIRngWorld {
  readonly manifest?: { readonly seed?: number };
  readonly zone?: { readonly seed?: number };
}

/** Advance and return a uniform float in [0, 1) on the actor's private die. */
export function aiRoll(actor: AIRngBody, world?: AIRngWorld): number {
  const seed = (world?.manifest?.seed ?? world?.zone?.seed ?? 0) >>> 0;
  let t = (actor.aiDie ?? ((seed ^ Math.imul(actor.id, 0x9e3779b1) ^ 0x1e7e17) >>> 0)) >>> 0;
  t = (t + 0x6d2b79f5) >>> 0;
  actor.aiDie = t;
  let x = Math.imul(t ^ (t >>> 15), t | 1);
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
}

/** Uniform float in [lo, hi) on the actor's private die. */
export function aiRange(actor: AIRngBody, world: AIRngWorld | undefined, lo: number, hi: number): number {
  return lo === hi ? lo : lo + aiRoll(actor, world) * (hi - lo);
}

/** Bernoulli trial with probability `p` on the actor's private die. */
export function aiChance(actor: AIRngBody, world: AIRngWorld | undefined, p: number): boolean {
  if (p <= 0) return false;
  if (p >= 1) return true;
  return aiRoll(actor, world) < p;
}

/** Uniform element selection from a non-empty array on the actor's private die. */
export function aiPick<T>(actor: AIRngBody, world: AIRngWorld | undefined, items: readonly T[]): T {
  return items[Math.min(items.length - 1, Math.floor(aiRoll(actor, world) * items.length))];
}

/** Dedicated motor/cadence/locomotion PRNG stream (`aiMotorRng`), isolated from
 *  `intent.ts`'s `aiDie` and `updateHaunt`'s `hauntRng` so locomotion ticks never
 *  re-deal intent/stance decisions or global `Math.random()`. */
export function aiMotorRoll(actor: AIRngBody, world?: AIRngWorld): number {
  const seed = (world?.manifest?.seed ?? world?.zone?.seed ?? 0) >>> 0;
  let t = (actor.aiMotorRng ?? ((Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(actor.id, 0xc2b2ae35)) >>> 0)) >>> 0;
  t = (t + 0x6d2b79f5) >>> 0;
  actor.aiMotorRng = t;
  let x = Math.imul(t ^ (t >>> 15), t | 1);
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
}

export function aiMotorRange(actor: AIRngBody, world: AIRngWorld | undefined, lo: number, hi: number): number {
  return lo === hi ? lo : lo + aiMotorRoll(actor, world) * (hi - lo);
}

export function aiMotorChance(actor: AIRngBody, world: AIRngWorld | undefined, p: number): boolean {
  if (p <= 0) return false;
  if (p >= 1) return true;
  return aiMotorRoll(actor, world) < p;
}

