import type { SkillRarity } from './skills';

/** Only the resolved transaction knows which inscriptions stayed and
 * which were pried out, or which paths existed before a tree reset. */
export type FontRite = { tilt: number } & (
  | { kind: 'reforge' | 'empower'; skill: string; copies: number; source: SkillRarity;
      result: SkillRarity; rank: number; held: string[]; returned: string[] }
  | { kind: 'up' | 'down'; from: number; to: number; paid: number; gain: number }
  | { kind: 'unmake'; skill: string; nodes: string[]; tier: number; paid: number }
);
