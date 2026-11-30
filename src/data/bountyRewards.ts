import type { Rng } from '../core/rng';
import { ITEM_BASES } from './itembases';
import { ESSENCES, ESSENCE_IDS, type EssenceCost } from './essences';
import {
  bountyPassiveOfferChance, bountyUniquePool, BOUNTY_BOARD_CFG, rollBountyPay,
  type BountyChoiceSpec, type BountyPay, type BountyPosting, type BountyRollHost,
} from './bountyboard';

type Lane = keyof typeof BOUNTY_BOARD_CFG.lanes.weights;
export type BountyChoiceRecipeMode = 'pick_1_of_3' | 'pick_2_of_4' | 'paired_1_of_3' | 'unique_1_of_2';
export type BountyRewardRecipe = {
  id: string;
  lane: Lane;
  weight: number;
  essence?: 'mixed' | 'coarse' | 'fine';
  choiceMode?: BountyChoiceRecipeMode;
} & ({
  /** Normalized shares divide one budget between composable rewards. */
  shares: { essence?: number; xp?: number; unique?: number; craft?: number; legacy?: never };
} | {
  /** Established targeted rewards occupy a whole budget, exclusively. */
  shares: { legacy: number; essence?: never; xp?: never; unique?: never; craft?: never };
});

/** Relative economy estimates, not vendor prices. Item level stays fixed;
 * concentrating on a Unique improves rarity odds within that level's pool. */
export const BOUNTY_REWARD_CFG = {
  xpPerValue: 8,
  uniqueWeightPower: { mixed: 1, focused: 0.55 },
  /** Protected choices on each fresh slate, space and band lanes permitting.
   * Pins/standing offers can satisfy a choice but are never rewritten. */
  slateChoices: [
    { lane: 'craft', recipe: 'smith_writ' },
    { lane: 'essence', recipe: 'coarse_cache' },
  ] as const,
};

/** Open recipe table: category targeting remains available beside mixed pay. */
export const BOUNTY_REWARD_RECIPES: BountyRewardRecipe[] = [
  { id: 'essence_mix', lane: 'essence', weight: 3, shares: { essence: 1 }, essence: 'mixed' },
  { id: 'coarse_cache', lane: 'essence', weight: 1, shares: { essence: 1 }, essence: 'coarse' },
  { id: 'fine_cache', lane: 'essence', weight: 1, shares: { essence: 1 }, essence: 'fine' },
  { id: 'experience', lane: 'essence', weight: 1, shares: { xp: 1 } },
  { id: 'field_pay', lane: 'essence', weight: 2, shares: { xp: 1, essence: 1 }, essence: 'mixed' },
  { id: 'unique_cache', lane: 'unique', weight: 2, shares: { unique: 4, essence: 1 }, essence: 'mixed' },
  { id: 'unique_prize', lane: 'unique', weight: 2, shares: { unique: 1 } },
  { id: 'targeted_unique', lane: 'unique', weight: 2, shares: { legacy: 1 } },
  { id: 'unique_choice', lane: 'unique', weight: 1, shares: { legacy: 1 }, choiceMode: 'unique_1_of_2' },
  { id: 'equipment', lane: 'lot', weight: 2, shares: { legacy: 1 } },
  { id: 'equipment_choice', lane: 'lot', weight: 2, shares: { legacy: 1 }, choiceMode: 'pick_1_of_3' },
  { id: 'equipment_pick_two', lane: 'lot', weight: 1, shares: { legacy: 1 }, choiceMode: 'pick_2_of_4' },
  { id: 'paired_choice', lane: 'lot', weight: 1, shares: { legacy: 1 }, choiceMode: 'paired_1_of_3' },
  { id: 'memories', lane: 'pouch', weight: 1, shares: { legacy: 1 } },
  { id: 'smith_writ', lane: 'craft', weight: 1, shares: { craft: 3, essence: 2 }, essence: 'coarse' },
];

/** Exact denomination exchange: no upward rounding and no lost remainder. */
export function bountyEssenceMix(value: number, level: number, style: BountyRewardRecipe['essence'], rng: Rng): EssenceCost[] {
  let left = Math.max(0, Math.floor(value));
  const eligible = ESSENCE_IDS.filter((_, i) => level >= (BOUNTY_BOARD_CFG.pay.tierAt[i] ?? Infinity));
  const cheapest = ESSENCE_IDS.reduce((a, b) => ESSENCES[a].mortalWorth <= ESSENCES[b].mortalWorth ? a : b);
  const counts = new Map<typeof cheapest, number>();
  while (left > 0) {
    const pool = eligible.filter(id => ESSENCES[id].mortalWorth <= left);
    const id = style === 'coarse' || !pool.length ? cheapest : style === 'fine'
      ? pool.reduce((a, b) => ESSENCES[a].mortalWorth >= ESSENCES[b].mortalWorth ? a : b) : rng.pick(pool);
    counts.set(id, (counts.get(id) ?? 0) + 1);
    left -= ESSENCES[id].mortalWorth;
  }
  return ESSENCE_IDS.filter(id => counts.has(id)).map(essence => ({ essence, count: counts.get(essence)! }));
}

export function rollBudgetBountyPay(host: Pick<BountyRollHost, 'pickGemId'>, rng: Rng, level: number,
  weights: Record<Lane, number> = BOUNTY_BOARD_CFG.lanes.weights, recipeId?: string): BountyPay {
  const value = Math.max(1, Math.round(BOUNTY_BOARD_CFG.pay.base + BOUNTY_BOARD_CFG.pay.perLevel * level));
  // Normalize recipe weights within each lane so extra recipes don't inflate it.
  const recipes = BOUNTY_REWARD_RECIPES.filter(r => r.weight > 0 && (recipeId ? r.id === recipeId : weights[r.lane] > 0));
  if (!recipes.length) return { level, essence: bountyEssenceMix(value, level, 'mixed', rng) };
  const recipe = rng.weighted(recipes.map(r => ({ ...r, weight: r.weight * (recipeId ? 1 : weights[r.lane])
    / recipes.filter(x => x.lane === r.lane).reduce((n, x) => n + x.weight, 0) })));
  const total = Object.values(recipe.shares).reduce((n, v) => n + Math.max(0, v), 0);
  const pay: BountyPay = { level, budget: { value, recipe: recipe.id } };
  if (!(total > 0)) return { ...pay, essence: bountyEssenceMix(value, level, 'mixed', rng) };
  if (recipe.shares.legacy) {
    if (recipe.choiceMode) {
      const cats = BOUNTY_BOARD_CFG.lanes.lot.categories.filter(cat => Object.values(ITEM_BASES)
        .some(b => b.category === cat && b.dropWeight > 0 && (b.minIlvl ?? 0) <= level));
      if (recipe.choiceMode === 'unique_1_of_2') {
        if (bountyUniquePool(level).length >= 2) {
          return { ...pay, choices: [{ pick: 1, of: 2, pool: 'unique' }] };
        }
        return { ...rollBountyPay(host, rng, level, { essence: 0, pouch: 0, lot: 0, unique: 1, craft: 0 }), ...pay };
      }
      if (cats.length) {
        let choices: BountyChoiceSpec[];
        if (recipe.choiceMode === 'pick_1_of_3') {
          choices = [{ pick: 1, of: 3, pool: 'gear', category: rng.pick(cats) }];
        } else if (recipe.choiceMode === 'pick_2_of_4') {
          choices = [{ pick: 2, of: 4, pool: 'gear' }];
        } else {
          const first = rng.pick(cats);
          const rest = cats.filter(c => c !== first);
          const second = rest.length ? rng.pick(rest) : first;
          choices = [
            { pick: 1, of: 3, pool: 'gear', category: first },
            { pick: 1, of: 3, pool: 'gear', category: second },
          ];
        }
        return { ...pay, choices };
      }
    }
    // These established targeted lanes consume a whole budget. Their own
    // category/count/complexity dials remain the single source of truth.
    return { ...rollBountyPay(host, rng, level, { essence: 0, pouch: 0, lot: 0, unique: 0, craft: 0, [recipe.lane]: 1 }), ...pay };
  }
  let left = value;
  if (recipe.shares.craft) {
    const spend = Math.floor(value * recipe.shares.craft / total);
    const writ = rollBountyPay(host, rng, level, { essence: 0, pouch: 0, lot: 0, unique: 0, craft: 1 }).craft;
    if (writ && spend > 0) { pay.craft = writ; left -= spend; }
  }
  if (recipe.shares.unique) {
    const spend = Math.floor(value * recipe.shares.unique / total);
    const focused = recipe.shares.unique === total;
    const pool = bountyUniquePool(level).map(u => ({ ...u, weight: Math.pow(u.weight,
      focused ? BOUNTY_REWARD_CFG.uniqueWeightPower.focused : BOUNTY_REWARD_CFG.uniqueWeightPower.mixed) }));
    if (pool.length && spend > 0) {
      pay.unique = { id: rng.weighted(pool).id, random: true, essenceValue: spend, ...(focused ? { focused: true } : {}) };
      left -= spend;
    } // Missing pools refund their share to essence, never a lower-grade item.
  }
  if (recipe.shares.xp) {
    const spend = Math.min(left, Math.floor(value * recipe.shares.xp / total));
    pay.xp = spend * BOUNTY_REWARD_CFG.xpPerValue;
    left -= spend;
  }
  if (left > 0) pay.essence = bountyEssenceMix(left, level, recipe.essence ?? 'mixed', rng);
  return pay;
}

/** Assign guaranteed reward choices across randomly chosen new postings.
 * Targets keep their own frozen level; no specific easy route owns the writ. */
export function ensureBountyRewardChoices(offers: BountyPosting[], preserved: ReadonlySet<string>,
  host: Pick<BountyRollHost, 'pickGemId'>, rng: Rng, weights: Record<Lane, number>): void {
  const choices = BOUNTY_REWARD_CFG.slateChoices.filter(c => weights[c.lane] > 0);
  const matches = (p: BountyPosting, lane: 'craft' | 'essence'): boolean => lane === 'craft'
    ? !!p.pay.craft : !!p.pay.essence?.length && !p.pay.passivePoints && !p.pay.xp && !p.pay.craft && !p.pay.unique && !p.pay.lot && !p.pay.pouch && !p.pay.gem && !p.pay.choices?.length;
  const protectedIds = new Set(preserved);
  for (const choice of choices) {
    const matching = offers.filter(p => matches(p, choice.lane));
    const existing = matching.length ? rng.pick(matching) : undefined;
    if (existing) protectedIds.add(existing.id);
  }
  for (const choice of choices) {
    if (offers.some(p => matches(p, choice.lane))) continue;
    const pool = offers.filter(p => !p.locked && !protectedIds.has(p.id));
    if (!pool.length) continue;
    const p = rng.pick(pool);
    p.pay = rollBudgetBountyPay(host, rng, p.pay.level ?? 1, weights, choice.recipe);
    protectedIds.add(p.id);
  }
}

/** Dynamically promote at most one eligible posting on a fresh slate to offer a
 *  Passive Point reward when below the exclusive 10-point ceiling (`maxPoints`).
 *  Preserves protected slate choices (`smith_writ`, `coarse_cache`) and pinned
 *  offers whenever spare seats exist, and returns true when a Passive Point
 *  offering was dealt onto `offers`. */
export function maybeOfferBountyPassivePoint(
  offers: BountyPosting[],
  preserved: ReadonlySet<string>,
  rng: Rng,
  opts: {
    playerLevel: number;
    committedPoints: number;
    hardHeadroom: number;
  },
): boolean {
  const C = BOUNTY_BOARD_CFG.passives;
  if (opts.hardHeadroom <= 0 || opts.committedPoints >= C.maxPoints) return false;
  const localPassives = offers.reduce((n, o) => n + (o.pay.passivePoints ?? 0), 0);
  if (localPassives >= C.maxPerSlate) return false;
  const chance = bountyPassiveOfferChance(opts.playerLevel, opts.committedPoints);
  if (!(chance > 0) || rng.next() >= chance) return false;

  const isCraft = (p: BountyPosting): boolean => !!p.pay.craft;
  const isPureEssence = (p: BountyPosting): boolean => !!p.pay.essence?.length
    && !p.pay.passivePoints && !p.pay.xp && !p.pay.craft && !p.pay.unique
    && !p.pay.lot && !p.pay.pouch && !p.pay.gem && !p.pay.choices?.length;
  const fresh = offers.filter(p => !p.locked && !preserved.has(p.id) && !p.pay.passivePoints);
  if (!fresh.length) return false;

  const crafts = offers.filter(isCraft);
  const essences = offers.filter(isPureEssence);
  const preferred = fresh.filter(p =>
    (!isCraft(p) || crafts.length > 1)
    && (!isPureEssence(p) || essences.length > 1));
  const pool = preferred.length ? preferred : fresh;
  const target = rng.pick(pool);
  const level = target.pay.level ?? 1;
  const value = Math.max(1, Math.round(BOUNTY_BOARD_CFG.pay.base + BOUNTY_BOARD_CFG.pay.perLevel * level));
  target.pay = {
    level,
    budget: { value, recipe: 'passive_point' },
    passivePoints: 1,
  };
  return true;
}
