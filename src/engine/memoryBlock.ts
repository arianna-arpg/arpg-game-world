import type { AbilityCost } from '../data/essences';
import type { ItemInstance } from './items';
import type { SkillMergePlan } from './skillMerge';
import type { SkillRarity } from './skills';
import type { AttributeId } from './stats';

/** A description of the stopped action. Anchors and input methods belong
 * to the panel. These transient results never enter the save or snapshot. */
export type DisciplineBlock = 'hot' | 'foe' | 'clock' | 'cast';
export type MemoryBlock =
  | { kind: DisciplineBlock | 'life' | 'mana' | 'full' | 'granted' | 'rack' | 'cap' | 'max' | 'occupied' }
  | { kind: 'attributes'; missing: AttributeId[] }
  | { kind: 'cost' | 'up' | 'down'; cost: AbilityCost; have: number }
  | { kind: 'copies' | 'gift' | 'locked' | 'sealed'; need: number; available: number; rarity: SkillRarity };

/** Use the actual recipe counts. A locked donor can be released, a free
 * gift cannot. Prefer the actionable restriction when both are present. */
export function mergeBlock(plan: SkillMergePlan, bag: readonly ItemInstance[], id: string, rarity: SkillRarity): MemoryBlock {
  const { need, available, barred } = plan;
  const locked = barred && bag.some(it => it.locked && it.gem?.kind === 'skill' &&
    it.gem.skillId === id && it.gem.rarity === rarity && !it.gem.granted);
  const kind = !need || available >= need ? 'sealed' : locked ? 'locked' : barred ? 'gift' : 'copies';
  return { kind, need, available, rarity };
}
