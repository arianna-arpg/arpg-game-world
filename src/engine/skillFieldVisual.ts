import type { World } from './world';
import { hash01 } from './hash';
import { visualMotionId } from './visualMotion';

/** Optional geometry and animation samples for an already resolved hit. */
export interface FieldImpactDetail {
  /** Layout shared with the source field, including subsequent pulses. */
  layoutSeed?: number;
  /** Simulation time at impact, so successive gusts advance and replicas agree. */
  flowAt?: number;
  /** Fraction of the channel's native damage ramp at the instant the beat was paid. */
  strength?: number;
  edge?: number;
  seg?: { ax: number; ay: number; bx: number; by: number };
}
export function copyFieldImpact(detail?: FieldImpactDetail): FieldImpactDetail | undefined {
  if (!detail) return undefined;
  return detail.seg ? { ...detail, seg: { ...detail.seg } } : { ...detail };
}

/** A field's paint surface, shared by the host and replicas. No actor,
 * skill instance, damage, update method or simulated zone is reconstructed. */
export interface SkillFieldVisual {
  forecastFx?: string;
  meridian?: import('./meridian').Meridian;
  skillId: string;
  mendPhase?: number; mendAge?: number;
  layoutSeed?: number;
  motionId?: number;
  pos: { x: number; y: number };
  radius: number; color: string; shape: number; facing: number;
  foliarElement?: import('./stats').DamageType;
  delay: number; exploded: boolean; linger: number;
  strength?: number; flowAt?: number;
  tier: number; telegraph: number; hitAll?: boolean;
  arcRad?: number; edge?: number; edgeFrac?: number;
  delay0?: number; onGround?: string[];
  seg?: { ax: number; ay: number; bx: number; by: number };
  armed?: boolean; volatile?: boolean;
  lobFrom?: { x: number; y: number }; lobArc?: number;
  pulse?: { left: number; next: number; radiusMult: number };
}
/** Pick once at the original location, independently of gameplay randomness. */
export function placementLayoutSeed(field: { pos: {x:number; y:number}; layoutSeed?: number }, owner = 0): number {
  return field.layoutSeed ??= Math.floor(hash01(Math.round(field.pos.x), Math.round(field.pos.y), owner) * 0x100000000);
}
export function fieldLayoutSeed(z: World['zones'][number]): number {
  // Successive beats from a channel share the caster's pattern.
  if (z.inst.def.castMode === 'channel') return z.layoutSeed ??= z.caster.id;
  return placementLayoutSeed(z, z.caster.id);
}
export function fieldMendPhase(z: World['zones'][number]): number | undefined {
  return z.healTick && z.tickInterval > 0 && Number.isFinite(z.tickTimer)
    ? Math.max(0, Math.min(1, 1 - z.tickTimer / z.tickInterval)) : undefined;
}
export function fieldMendAge(z: World['zones'][number]): number | undefined {
  return z.healTick && z.linger0 !== undefined ? Math.max(0, z.linger0 - z.linger) : undefined;
}
// Two overlapping casts may have the same source and layout. Only the same
// surviving placement can interpolate across snapshots. IDs die with the zone.
export function skillFieldVisual(z: World['zones'][number], time: number): SkillFieldVisual {
  const motionId = z.follow || z.anchor || z.seek || z.drift ? visualMotionId(z) : undefined;
  return {
    mendPhase: fieldMendPhase(z), mendAge: fieldMendAge(z),
    skillId: z.skillVisualId ?? z.inst.def.id, forecastFx: z.forecastFx, meridian: z.meridian, layoutSeed: fieldLayoutSeed(z), motionId, pos: { ...z.pos }, radius: z.radius, color: z.color,
    shape: z.shape, facing: z.facing, delay: z.delay, exploded: z.exploded, foliarElement: z.foliarElement,
    linger: z.linger, strength: z.fieldStrength, tier: z.tier ?? z.caster.tier ?? 0, hitAll: z.hitAll,
    telegraph: (z.inst.def.delivery as { telegraph?: number }).telegraph ?? 1,
    arcRad: z.arcRad, edge: z.edge, edgeFrac: z.edgeFrac, delay0: z.delay0,
    onGround: z.onGround?.slice(), seg: z.seg ? { ...z.seg } : undefined,
    armed: !!(z.armed || (z.aftershock && time >= z.aftershock.readyAt) || (z.roulette && time < z.roulette.armedUntil)),
    volatile: !!z.volatile, lobFrom: z.lobFrom ? { ...z.lobFrom } : undefined, lobArc: z.lobArc,
    pulse: z.pulse ? { left: z.pulse.left, next: z.pulse.next, radiusMult: z.pulse.radiusMult } : undefined,
  };
}
export function cloneSkillFieldVisual(z: SkillFieldVisual): SkillFieldVisual {
  return { ...z, pos: { ...z.pos }, onGround: z.onGround?.slice(),
    seg: z.seg ? { ...z.seg } : undefined, lobFrom: z.lobFrom ? { ...z.lobFrom } : undefined,
    pulse: z.pulse ? { ...z.pulse } : undefined };
}

export function sampleSkillFields(current: SkillFieldVisual[], previous: SkillFieldVisual[] | undefined, alpha: number): SkillFieldVisual[] {
  const rows = current.map(cloneSkillFieldVisual);
  if (alpha >= 1 || !previous?.length || !rows.some(z => z.motionId !== undefined)) return rows;
  const byId = new Map<number, SkillFieldVisual>();
  for (const z of previous) if (z.motionId !== undefined) byId.set(z.motionId, z);
  for (const z of rows) {
    const from = z.motionId === undefined ? undefined : byId.get(z.motionId);
    if (!from || from.tier !== z.tier || from.skillId !== z.skillId) continue;
    z.pos.x = from.pos.x + (z.pos.x - from.pos.x) * alpha;
    z.pos.y = from.pos.y + (z.pos.y - from.pos.y) * alpha;
  }
  return rows;
}
