import type { SkillTreeKind } from './skills';

export type HireBarrier = 'gone' | 'riding' | 'sworn' | 'retainer' | 'company' | 'tint' | 'purse';

/** Resolved choices only. Screens can vanish on a successful click, so keep
 * the outcome on its owner independently of the source button's lifetime. */
export type PanelOath = { tilt: number } & (
  | { kind: 'refused'; classId: string; veteran: boolean; reason: HireBarrier; color?: string; cap: number }
  | { kind: 'hire' | 'leave'; classId: string; veteran: boolean }
  | { kind: 'tree'; skill: string; node: string; grade: SkillTreeKind; closed: number;
      rank: number; cap: number; children: number; hotbarAt?: number }
);
