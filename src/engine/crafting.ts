import type { Account } from "../meta/account";
// ---------------------------------------------------------------------------
// CRAFTING — salvage pricing, affix EXPERTISE, and crafting onto items.
//
// The loop: salvaging an item pays essence (SALVAGE_CFG quality formula) and
// STUDIES every natural affix on it — one lore point per line's family into
// the account's craftLore ledger (knowledge outlives characters; the essences
// themselves die with the run). Lore crosses CRAFT_CFG.loreThresholds to earn
// expertise RANKS: rank 1 unlocks crafting the family at all, each further
// rank raises the roll's UPPER bound one tier higher (the craft itself still
// rolls the whole unlocked span uniformly — expertise widens the ceiling, it
// never guarantees it). Crafted lines are marked on the instance, capped at
// maxCraftedAffixes per item (config; +1 via an account feature for the
// Vault to sell later), never enter lore (studying your own handiwork is
// free knowledge), and can land on ANY rarity — a white with one crafted
// line is exactly the "customizable base" whites were promised to be.
//
// Pure functions over plain data: lore is a Record the world passes in from
// the account; nothing here touches World, meta, or the DOM.
// ---------------------------------------------------------------------------

import { ITEM_AFFIXES } from '../data/itemaffixes';
import { ITEM_BASES } from '../data/itembases';
import {
  ESSENCE_OF_GEM, ESSENCE_OF_RARITY, SALVAGE_CFG, SELL_CFG, VENDOR_ITEM_CFG,
  type EssenceCost, type EssenceId,
} from '../data/essences';
import { UNIQUES } from '../data/uniques';
import type { SkillInstance, SupportInstance } from './skills';
import type { MemoryKind } from './memories';
import {
  ITEM_CFG,
  type AffixDef, type AffixRollState, type ItemBaseDef, type ItemInstance,
} from './items';
import { affixCapsFor, affixPoolsFor, eligibleTiers } from './itemgen';

/** One family's study ledger: the unlocked RANK and the progress toward the
 *  next. Progress is TIER-TRUE — only salvaged lines at or above the NEXT
 *  ceiling teach (see studySalvage) — so rank+progress is the whole state;
 *  a flat lifetime count can't express "your weak salvage stopped counting". */
export interface LoreEntry { rank: number; progress: number; }

export type CraftLore = Record<string, LoreEntry>;

export const CRAFT_CFG = {
  /** Studies required to cross INTO each rank (index 0 → rank 1 …). */
  stepsPerRank: [3, 5, 8, 12, 16],
  /** Crafted lines allowed per item (the golden rule: one). */
  maxCraftedAffixes: 1,
  /** Account feature id granting +1 crafted slot (Vault-ready seam). */
  extraSlotFeature: 'craft_second_affix',
  /** Essence cost to craft, by the family's expertise rank being used. */
  cost(rank: number): EssenceCost {
    if (rank <= 1) return { essence: 'glimmering', count: 6 };
    if (rank === 2) return { essence: 'brilliant', count: 5 };
    return { essence: 'pristine', count: 4 };
  },
  /** Chiseling a SOCKET at the bench (shares the crafted-slot budget). */
  socketCost: { essence: 'brilliant', count: 6 } as EssenceCost,

  // --- THE MINIGAME CONTRACT: skill, not magic-find -------------------------
  /** The UNSKILLED roll across the unlocked span: 'inverse' piles weight on
   *  the LOW end (min of two uniforms — the anti-rare rule), 'uniform' is
   *  flat chaos. Player skill is the only ladder out. */
  baseWeighting: 'inverse' as 'inverse' | 'uniform',
  /** How far a PERFECT minigame (score 1) lifts the roll toward the unlocked
   *  ceiling: t' = t + (1−t)·score·skillLift. */
  skillLift: 0.85,
  /** SMITHING (the bench): heat-bar timing game. */
  smith: {
    duration: 6,        // seconds of work
    sweepPeriod: 1.1,   // slider full oscillation
    sweetWidth: 0.16,   // the bright band, as a fraction of the track
    passiveRate: 0.05,  // fill/second while the metal rests
    clickBoost: 0.09,   // a struck sweet-spot's surge
    missPenalty: 0.02,  // a mistimed strike's cooling
  },
  /** COMMUNION (the Oracle): rune-chase precision game. */
  runes: {
    count: 5,           // runes per communion
    perRuneTime: 1.4,   // seconds before a rune gutters out
    hitRadius: 30,      // px — how close the cursor must pass
    speedWeight: 0.4,   // share of each rune's credit paid for swiftness
  },
};

/** The unskilled 0..1 roll position per CRAFT_CFG.baseWeighting. */
function baseRollT(rng: () => number): number {
  return CRAFT_CFG.baseWeighting === 'inverse' ? Math.min(rng(), rng()) : rng();
}

/** Minigame lift: score pulls the roll toward the ceiling, never past it. */
function liftT(t: number, score: number): number {
  const s = Math.max(0, Math.min(1, score));
  return t + (1 - t) * s * CRAFT_CFG.skillLift;
}

// ---------------------------------------------------------------- salvage ---

/** Non-exquisite tier count of a family (the craftable ladder). */
function normalTiers(def: AffixDef): number {
  return def.tiers.filter(t => !t.magicOnly).length;
}

/** 1 = the family's best tier, 0 = its worst (exquisite counts as 1). */
function tierQuality(def: AffixDef, tierIdx: number): number {
  if (def.tiers.length <= 1) return 1;
  return 1 - tierIdx / (def.tiers.length - 1);
}

/** The cross-rarity QUALITY scalar — "what the item IS" as one number: its
 *  tier, every affix (tier quality + roll heat), a white's base-roll game,
 *  exquisite and unique lines (SALVAGE_CFG weights). THE shared input to
 *  BOTH salvage lanes: the bench pays it in the RARITY's essence, Brandt's
 *  counter pays it in coarse through SELL_CFG's exchange rates. */
export function itemQuality(item: ItemInstance): number {
  const c = SALVAGE_CFG;
  let q = c.base + c.perTier * (item.tier - 1);
  for (const a of item.affixes) {
    const def = ITEM_AFFIXES[a.id];
    if (!def) continue;
    q += c.perAffix
      + c.affixTierQuality * tierQuality(def, a.tier)
      + c.affixRollQuality * (a.rolls.reduce((s, r) => s + r, 0) / Math.max(1, a.rolls.length));
    if (def.tiers[a.tier]?.magicOnly || a.exalted || a.sealed) q += c.exquisiteBonus;
  }
  if (item.rarity === 'common') {
    q += c.baseRollQuality * item.baseRoll + (item.superior !== undefined ? c.superiorBonus : 0);
  }
  if (item.uniqueId) q += c.uniqueBonus;
  return q;
}

/** A carried gem's quality (its level curve — SALVAGE_CFG's gem knobs). */
function gemQuality(level: number): number {
  return SALVAGE_CFG.gemBase + SALVAGE_CFG.gemPerLevel * (level - 1);
}

// THE BENCH LANE (break): pays the RARITY's essence — the only mint for the
// deep tints — and (in World.salvageItem) studies each broken line into lore.

/** Essence yield for BREAKING a piece of GEAR at the bench. */
export function salvageItemYield(item: ItemInstance): EssenceCost {
  return { essence: ESSENCE_OF_RARITY[item.rarity], count: Math.max(1, Math.round(itemQuality(item))) };
}

/** Essence yield for a carried skill gem — GRANTED sparks yield NOTHING. */
export function salvageSkillYield(inst: SkillInstance): EssenceCost | null {
  if (inst.granted) return null;
  return { essence: ESSENCE_OF_GEM[inst.rarity ?? 'common'], count: Math.max(1, Math.round(gemQuality(inst.level))) };
}

export function salvageSupportYield(gem: SupportInstance): EssenceCost {
  return { essence: 'glimmering' satisfies EssenceId, count: Math.max(1, Math.round(gemQuality(gem.level))) };
}

// THE COUNTER LANE (sell): Brandt converts ANYTHING to COARSE — quality ×
// SELL_CFG's cross-rarity exchange rate. Volume, never tints, never lore.

/** Coarse yield for SELLING a piece of gear to a scrap counter. */
export function sellItemYield(item: ItemInstance): EssenceCost {
  return {
    essence: 'coarse',
    count: Math.max(1, Math.round(itemQuality(item) * SELL_CFG.rarityMul[item.rarity] * SELL_CFG.mul)),
  };
}

/** Coarse yield for selling a carried skill gem — GRANTED sparks sell as
 *  nothing (the rescue hatch can never become a mint, on either lane). */
export function sellSkillYield(inst: SkillInstance): EssenceCost | null {
  if (inst.granted) return null;
  return {
    essence: 'coarse',
    count: Math.max(1, Math.round(gemQuality(inst.level) * SELL_CFG.gemRarityMul[inst.rarity ?? 'common'] * SELL_CFG.mul)),
  };
}

export function sellSupportYield(gem: SupportInstance): EssenceCost {
  return {
    essence: 'coarse',
    count: Math.max(1, Math.round(gemQuality(gem.level) * SELL_CFG.supportMul * SELL_CFG.mul)),
  };
}

/** THE COUNTER'S BUY-BACK (2026-09-12): coarse yield for selling a whole
 *  Memory pouch — per-unit rate by KIND (SELL_CFG.memoryUnit) × the stack's
 *  unit count × the global crank. The stack sells as one blow (a pouch is
 *  one tile); the panel's sale prompt prints exactly this number. */
export function sellMemoryYield(kind: MemoryKind, count: number): EssenceCost {
  return {
    essence: 'coarse',
    count: Math.max(1, Math.round(Math.max(0, count) * SELL_CFG.memoryUnit[kind] * SELL_CFG.mul)),
  };
}

/** Brandt's PRICE for a rolled shelf item (VENDOR_ITEM_CFG): coarse at the
 *  sell value × markup, plus — magic and up — a component of the rarity's
 *  own essence. The mixture is the point: selling alone can't buy the good
 *  shelf; the bench's tints complete the price. */
export function vendorItemPrice(item: ItemInstance): EssenceCost[] {
  const out: EssenceCost[] = [{
    essence: 'coarse',
    count: Math.max(1, Math.round(sellItemYield(item).count * VENDOR_ITEM_CFG.markup)),
  }];
  const mul = VENDOR_ITEM_CFG.tierComponent[item.rarity];
  const tint = ESSENCE_OF_RARITY[item.rarity];
  if (mul > 0 && tint !== 'coarse') {
    out.push({ essence: tint, count: Math.max(1, Math.ceil(itemQuality(item) * mul)) });
  }
  return out;
}

// -------------------------------------------------------------- expertise ---

export function expertiseRank(lore: CraftLore, family: string): number {
  return lore[family]?.rank ?? 0;
}

/** Progress toward the NEXT rank: [have, need] (need = 0 at max rank). */
export function expertiseProgress(lore: CraftLore, family: string): [number, number] {
  const e = lore[family];
  const rank = e?.rank ?? 0;
  return [e?.progress ?? 0, CRAFT_CFG.stepsPerRank[rank] ?? 0];
}

/** The rank ceiling a family can ever reach (its ladder length caps it). */
export function maxRankFor(def: AffixDef): number {
  return Math.min(CRAFT_CFG.stepsPerRank.length, normalTiers(def));
}

/** STUDY a salvaged item's natural lines — the TIER-TRUE rule: a line
 *  teaches only if its tier is AT LEAST as strong as the NEXT ceiling being
 *  worked toward. A T1 salvage counts toward every unlock on the way up; a
 *  T5 salvage stops teaching the moment your ceiling passes it — mastery
 *  demands studying work BETTER than what you already understand. Crafted
 *  lines never teach (no studying your own handiwork). Mutates `lore`;
 *  returns the families that advanced (rank-ups flagged). */
export function studySalvage(
  lore: CraftLore, item: ItemInstance,
): { family: string; rankedUp: boolean }[] {
  const out: { family: string; rankedUp: boolean }[] = [];
  for (const a of item.affixes) {
    if (a.crafted) continue;
    const def = ITEM_AFFIXES[a.id];
    if (!def) continue;
    const entry = lore[def.family] ?? (lore[def.family] = { rank: 0, progress: 0 });
    if (entry.rank >= maxRankFor(def)) continue;
    // The tier this study must match or beat: the NEXT rank's ceiling.
    const nextCeiling = bestUnlockedTier(def, entry.rank + 1);
    if (a.tier > nextCeiling) continue; // weaker than the ceiling — teaches nothing
    entry.progress++;
    let rankedUp = false;
    if (entry.progress >= CRAFT_CFG.stepsPerRank[entry.rank]) {
      entry.rank++;
      entry.progress = 0;
      rankedUp = true;
    }
    out.push({ family: def.family, rankedUp });
  }
  return out;
}

/** The tier index (into def.tiers) of the BEST tier `rank` unlocks — climbing
 *  from the family's worst tier, never into the exquisite. */
function bestUnlockedTier(def: AffixDef, rank: number): number {
  const firstNormal = def.tiers.findIndex(t => !t.magicOnly);
  const worst = def.tiers.length - 1;
  return Math.max(firstNormal, worst - (Math.min(rank, normalTiers(def)) - 1));
}

/** Families this base could take a crafted line from, given the account's
 *  lore: tag-gated like natural rolls, rank ≥ 1, and no family duplicate on
 *  the item (natural, implicit-independent, or already crafted). */
export function craftableAffixesFor(
  item: ItemInstance, lore: CraftLore, account?: Account,
): { def: AffixDef; rank: number }[] {
  const base: ItemBaseDef | undefined = ITEM_BASES[item.baseId];
  if (!base) return [];
  const pools = affixPoolsFor(base, account);
  const used = new Set(item.affixes.map(a => ITEM_AFFIXES[a.id]?.family).filter(Boolean));
  if (item.uniqueId && !UNIQUES[item.uniqueId]) return [];
  const out: { def: AffixDef; rank: number }[] = [];
  for (const def of [...pools.prefix, ...pools.suffix]) {
    if (used.has(def.family)) continue;
    const rank = expertiseRank(lore, def.family);
    if (rank >= 1) out.push({ def, rank });
  }
  return out;
}

/** Crafted-slot usage: bench affixes AND chiseled sockets share the one
 *  budget — you inscribe OR you chisel, not both (unless the Vault's
 *  second slot is owned). */
export function craftedCount(item: ItemInstance): number {
  return item.affixes.filter(a => a.crafted).length + (item.craftedSockets ?? 0);
}

/** Land a value in the span [worstIdx..bestIdx] (tier indices, best-first)
 *  and store it as (tier, fraction) — the same shape as every natural roll. */
function rollIntoSpan(
  def: AffixDef, bestIdx: number, worstIdx: number,
  rng: () => number, score: number,
): { tier: number; rolls: number[] } | null {
  if (bestIdx < 0 || worstIdx < 0 || bestIdx > worstIdx) return null;
  // THE LADDER'S DIRECTION. Windows are ordered [min,max] and the ladder is
  // best-first — but "best" is the LARGER number only for a family that reads
  // UPWARD. A REDUCTION family ladders downward (manaCost's base-1 multiplier,
  // the quiet half of threatGen: its best tier is its most negative), so the
  // worst tier's weak end is its MAX and the best tier's strong end is its
  // MIN. Read the direction off the ladder itself rather than assuming it —
  // taking `worst[0]` as the floor and `best[1]` as the ceiling collapses a
  // downward family's span to a POINT wherever the two windows meet, and the
  // tier walk below then can never step off the worst rung. A no-op for every
  // upward family, where weak/strong are exactly the old lo/hi.
  const down = def.tiers[bestIdx].ranges[0][1] < def.tiers[worstIdx].ranges[0][1];
  const weak = def.tiers[worstIdx].ranges[0][down ? 1 : 0];
  const strong = def.tiers[bestIdx].ranges[0][down ? 0 : 1];
  const v = weak + (strong - weak) * liftT(baseRollT(rng), score);
  let tier = worstIdx;
  for (let i = worstIdx; i >= bestIdx; i--) {
    const [tLo, tHi] = def.tiers[i].ranges[0];
    if (v >= tLo && v <= tHi) { tier = i; break; }
    if (down ? v < tLo : v > tHi) tier = Math.max(bestIdx, i - 1);
  }
  const [tLo, tHi] = def.tiers[tier].ranges[0];
  const frac0 = tHi > tLo ? Math.max(0, Math.min(1, (v - tLo) / (tHi - tLo))) : 0.5;
  const rolls = def.lines.map((line, i) => (i === 0 || line.sharedRoll ? frac0 : rng()));
  return { tier, rolls };
}

/** Roll a crafted line across the unlocked span (worst floor → the rank's
 *  ceiling). The tier is NEVER chosen — the minigame score lifts an
 *  otherwise low-weighted roll (baseWeighting), and expertise only raises
 *  where the ceiling sits. Returns null only on malformed data. */
export function rollCraftedAffix(
  def: AffixDef, rank: number, rng: () => number = Math.random, score = 0,
): AffixRollState | null {
  const landed = rollIntoSpan(def, bestUnlockedTier(def, rank), def.tiers.length - 1, rng, score);
  return landed ? { id: def.id, ...landed, crafted: true } : null;
}

/** ORACLE REROLL: re-land a NATURAL affix across the tiers the ITEM itself
 *  could legally roll (its ilvl gates; exquisite only if it is magic) — and
 *  the caller LOCKS it after, so the stone cannot be farmed. */
export function rollRerolledAffix(
  def: AffixDef, item: ItemInstance, rng: () => number = Math.random, score = 0,
): AffixRollState | null {
  const elig = eligibleTiers(def, item.ilvl, item.rarity);
  if (elig.length === 0) return null;
  const landed = rollIntoSpan(def, elig[0].index, elig[elig.length - 1].index, rng, score);
  return landed ? { id: def.id, ...landed, locked: true } : null;
}

// --------------------------------------------------------- glyph sealing ---

/** True when the item already holds its maximum allowed sealed affixes. */
export function hasSealedAffix(item: ItemInstance): boolean {
  return item.affixes.filter(a => a.sealed).length >= ITEM_CFG.sealing.maxSealedAffixes;
}

/** Probability (0..1) of sealing a natural affix at `tierIdx`: modest tiers
 *  seal reliably (92% on weakest), while top-tier T1 gambles sit at 25%. */
export function sealChanceForAffix(def: AffixDef, tierIdx: number): number {
  const stepFromWorst = Math.max(0, (def.tiers.length - 1) - tierIdx);
  const table = ITEM_CFG.sealing.chanceByTierFromWorst;
  return table[Math.min(stepFromWorst, table.length - 1)] ?? 0.25;
}

/** Remaining unsealed, uncrafted prefix/suffix capacity on `item`. Sealing a
 *  natural affix frees one natural slot of its kind immediately. */
export function openNaturalSlots(item: ItemInstance): { prefixes: number; suffixes: number } {
  const base = ITEM_BASES[item.baseId];
  if (!base || item.uniqueId) return { prefixes: 0, suffixes: 0 };
  const caps = affixCapsFor(base, item.rarity);
  let usedPre = 0;
  let usedSuf = 0;
  for (const a of item.affixes) {
    if (a.sealed || a.crafted) continue;
    const kind = ITEM_AFFIXES[a.id]?.kind;
    if (kind === 'prefix') usedPre++;
    else if (kind === 'suffix') usedSuf++;
  }
  return {
    prefixes: Math.max(0, caps.prefixes - usedPre),
    suffixes: Math.max(0, caps.suffixes - usedSuf),
  };
}

export interface SealAttemptResult {
  ok: boolean;
  sealed: boolean;
  reason?: string;
  chance?: number;
}

/** GLYPH OF DESPAIR SEALING: attempt to bind a natural affix into the item's
 *  dedicated 7th (sealed) slot, freeing its natural prefix/suffix slot for a
 *  fresh inscription. On a miss, the line is tempered (`locked = true`) rather
 *  than bricked or destroyed. Crafted, Exalted T0, and locked lines refuse. */
export function sealAffixOnItem(
  item: ItemInstance, affixIndex: number, rng: () => number = Math.random,
): SealAttemptResult {
  if (item.rarity !== 'magic' && item.rarity !== 'rare') {
    return { ok: false, sealed: false, reason: 'rarity' };
  }
  const base = ITEM_BASES[item.baseId];
  if (!base || base.category === 'relic') {
    return { ok: false, sealed: false, reason: 'category' };
  }
  if (hasSealedAffix(item)) {
    return { ok: false, sealed: false, reason: 'already_sealed' };
  }
  const a = item.affixes[affixIndex];
  if (!a) return { ok: false, sealed: false, reason: 'missing' };
  if (a.sealed) return { ok: false, sealed: false, reason: 'already_sealed' };
  if (a.crafted) return { ok: false, sealed: false, reason: 'crafted' };
  if (a.exalted) return { ok: false, sealed: false, reason: 'exalted' };
  if (a.locked) return { ok: false, sealed: false, reason: 'locked' };
  const def = ITEM_AFFIXES[a.id];
  if (!def) return { ok: false, sealed: false, reason: 'unknown' };
  const chance = sealChanceForAffix(def, a.tier);
  if (rng() < chance) {
    a.sealed = true;
    return { ok: true, sealed: true, chance };
  }
  a.locked = true;
  return { ok: true, sealed: false, chance };
}

/** Inscribe a natural-slot affix into an open prefix/suffix slot (such as one
 *  freed by sealing an affix into the 7th slot), respecting base tag gates,
 *  family uniqueness across all slots (including sealed), and lore ceiling. */
export function inscribeOpenAffix(
  item: ItemInstance, def: AffixDef, rank: number,
  rng: () => number = Math.random, score = 0,
): AffixRollState | null {
  const base = ITEM_BASES[item.baseId];
  if (!base || item.uniqueId || rank < 1) return null;
  const pools = affixPoolsFor(base);
  if (!(def.kind === 'prefix' ? pools.prefix : pools.suffix).includes(def)) return null;
  if (item.affixes.some(a => ITEM_AFFIXES[a.id]?.family === def.family)) return null;
  const open = openNaturalSlots(item);
  if ((def.kind === 'prefix' ? open.prefixes : open.suffixes) <= 0) return null;
  const landed = rollIntoSpan(def, bestUnlockedTier(def, rank), def.tiers.length - 1, rng, score);
  if (!landed) return null;
  const created: AffixRollState = { id: def.id, ...landed };
  item.affixes.push(created);
  return created;
}
