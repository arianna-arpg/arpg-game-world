import type { World } from './world';
/** Paint-only links on peers. No owner, damage, healing or update state. */
export interface SkillTetherVisual {
  ax: number; ay: number; bx: number; by: number; width: number; color: string;
  voice?: string; skillId?: string; age: number; fade: number;
  bend?: { x: number; y: number };
  fromTier?: number; toTier?: number;
  fromSeat?: string; toSeat?: string;
}
export function skillTetherVisual(t: World['tethers'][number]): SkillTetherVisual {
  return { bend: t.bend, ax: t.ax, ay: t.ay, bx: t.bx, by: t.by, width: t.width, color: t.color,
    voice: t.visual ?? (t.link === 'pack' ? 'pack' : t.affects === 'allies' ? 'healing_chain' : undefined),
    skillId: t.inst?.def.id ?? t.skillId, age: t.visualAge ?? 1,
    fade: Number.isFinite(t.remaining) ? Math.min(1, Math.max(0, t.remaining / 0.12)) : 1,
    fromTier: t.a.tier ?? 0, toTier: t.b.tier ?? 0 };
}

/** Local input prediction runs after the network sample. Keep the attached end
 * on the body the guest is actually drawing. Other ends use sampled geometry. */
export function predictedTetherPose(row: SkillTetherVisual, world: World): SkillTetherVisual {
  const hero = world.player;
  if (row.fromSeat !== undefined && row.fromSeat === world.clientSeatId && row.fromTier === hero.tier)
    return { ...row, ax: hero.pos.x, ay: hero.pos.y };
  if (row.toSeat !== undefined && row.toSeat === world.clientSeatId && row.toTier === hero.tier)
    return { ...row, bx: hero.pos.x, by: hero.pos.y };
  return row;
}
