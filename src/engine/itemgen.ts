import type { Account } from "../meta/account";
import { isAffixUnlockedForAccount } from "./pillarUnlocks";
import { isUniqueUnlockedForAccount } from "./pillarUnlocks";
import { relicUniqueValue } from './relicPower';
import { uniqueContainerLimit } from './itemLimits';
// ---------------------------------------------------------------------------
// ITEM GENERATOR — the one roller every drop source shares.
//
// Composes the schema (items.ts) with the data registries (itembases /
// itemaffixes / uniques) exactly the way world.ts composes skills: data files
// import types, this file imports data, nothing cycles. Monsters, chests,
// vendors, quest rewards, and the corpse reclaim all mint through rollItem()
// with the same context {ilvl, rng} — a boss "drops better" only by what its
// loot table PASSES here, never by a special code path.
//
// Performance shape: the roller is called in kill bursts, so the hot lookups
// are precomputed/cached — droppable bases per category, and each base's
// eligible prefix/suffix pools (keyed by base id; base tags are static data).
// Tier eligibility is a handful of comparisons per family at roll time.
//
// Instances store 0..1 ROLLS, never final values: compileItemMods() derives
// live Modifiers on equip and describeItem() derives tooltip lines, so a
// data retune re-prices every item ever dropped (saves stay tiny and the
// economy stays patchable).
// ---------------------------------------------------------------------------

import { ITEM_AFFIXES, ITEM_AFFIX_LIST } from '../data/itemaffixes';
import { ITEM_BASES } from '../data/itembases';
import { SUPPORTS } from '../data/supports';
import { UNIQUES, UNIQUE_LIST } from '../data/uniques';
import { epitaphFor, VESTIGES, type VestigeLine } from '../data/vestiges';
import {
  DEFENSE_KINDS, DEFENSE_LABEL_BY_STAT, ITEM_CFG, ITEM_RARITIES, ITEM_RARITY_IDS,
  baseBonusFor, defenseBudget, formatModLine, formatRollWindow, formatStatValue, isForbiddenGearLootStat, lerpRange,
  isCarriableCategory, levelReqForTier, roundStatValue, socketCap, speakLineText, statLabel,
  tierForIlvl, tieredBaseName,
  type AffixDef, type AffixKind, type AffixRollState, type AffixTierDef,
  type ItemBaseDef, type ItemCategory, type ItemInstance, type ItemRarity,
  type ModLineDef, type RangedLineDef, type UniqueDef,
} from './items';
import { STAT_DEFS, isAttributeId, type Modifier } from './stats';
import { rollUniqueChoices, resolveUniqueChoices, rolledUniqueLines, uniqueDefinitionLines } from './itemchoices';


type RngFn = () => number;

// ------------------------------------------------------------------ uids ---

let uidCounter = 1;

export function nextItemUid(): number {
  return uidCounter++;
}

/** Keep freshly-minted uids above everything a save restored. */
export function bumpItemUidFloor(seen: number): void {
  if (Number.isFinite(seen) && seen >= uidCounter) uidCounter = Math.floor(seen) + 1;
}

// ----------------------------------------------------------------- pools ---

function pickWeighted<T extends { weight: number }>(arr: readonly T[], rng: RngFn): T | null {
  let total = 0;
  for (const e of arr) total += Math.max(0, e.weight);
  if (total <= 0) return null;
  let r = rng() * total;
  for (const e of arr) {
    r -= Math.max(0, e.weight);
    if (r <= 0) return e;
  }
  return arr[arr.length - 1] ?? null;
}

/** Droppable bases: weight > 0 AND the category is CARRIABLE — an enabled
 *  doll slot takes it, or a registered container does (items.ts
 *  isCarriableCategory: the relic's slotless carry). A future category's
 *  bases stay dormant until its slot flips on or a container claims it. */
function droppableBases(): ItemBaseDef[] {
  return Object.values(ITEM_BASES).filter(
    b => b.dropWeight > 0 && isCarriableCategory(b.category),
  );
}

function basePool(ilvl: number, category?: ItemCategory): ItemBaseDef[] {
  return droppableBases().filter(b =>
    (category === undefined || b.category === category) &&
    (b.minIlvl === undefined || ilvl >= b.minIlvl));
}

/** MONSTER-INFREQUENT pool: bases tagged mi_<theme>. Deliberately IGNORES
 *  dropWeight (theme bases sit at 0 to stay out of the world pool) — the
 *  theme itself is the gate; picks are uniform within it. */
export function pickThemedBase(theme: string, ilvl: number, rng: () => number = Math.random): string | null {
  const tag = `mi_${theme}`;
  const pool = Object.values(ITEM_BASES).filter(b =>
    b.tags.includes(tag) && (b.minIlvl === undefined || ilvl >= b.minIlvl)
    && isCarriableCategory(b.category));
  if (pool.length === 0) return null;
  return pool[Math.floor(rng() * pool.length)].id;
}

const affixPoolCache = new Map<string, { prefix: AffixDef[]; suffix: AffixDef[] }>();

/** The prefix/suffix families this base can roll (tag-gated, plus optional account-unlock filter), cached. */
export function affixPoolsFor(base: ItemBaseDef, account?: Account): { prefix: AffixDef[]; suffix: AffixDef[] } {
  let pools = affixPoolCache.get(base.id);
  if (!pools) {
    const baseTags = new Set([...base.tags, base.category]);
    // THE POOL LAW (ItemBaseDef.affixPool): an UNTAGGED family is a catch-all
    // that rolls everywhere on an 'open' base; an 'explicit' base admits only
    // families that NAME one of its tags — its own register and nothing else.
    const openPool = base.affixPool !== 'explicit';
    const fits = (a: AffixDef): boolean =>
      (a.tags ? a.tags.some(t => baseTags.has(t)) : openPool) &&
      (!a.excludeTags || !a.excludeTags.some(t => baseTags.has(t)));
    pools = {
      prefix: ITEM_AFFIX_LIST.filter(a => a.kind === 'prefix' && fits(a)),
      suffix: ITEM_AFFIX_LIST.filter(a => a.kind === 'suffix' && fits(a)),
    };
    affixPoolCache.set(base.id, pools);
  }
  if (!account) return pools;
  return {
    prefix: pools.prefix.filter(a => isAffixUnlockedForAccount(a, account)),
    suffix: pools.suffix.filter(a => isAffixUnlockedForAccount(a, account)),
  };
}

// -------------------------------------------------------- tier selection ---

export interface AffixQuality {
  bestTierCount: number;
  rollFloor: number;
}

/** A mint-time quality policy. It never adds families, bends rarity gates,
 * or downgrades a naturally overrolled Magic tier. Ordinary drops opt out. */
export function improveAffixQuality(affixes: AffixRollState[], ilvl: number, rarity: ItemRarity,
  quality: AffixQuality, rng: RngFn): void {
  if (rarity !== 'magic' && rarity !== 'rare') return;
  const floor = Math.max(0, Math.min(1, quality.rollFloor));
  for (const a of affixes) a.rolls = a.rolls.map(r => floor + (1 - floor) * r);
  const pool = [...affixes];
  for (let i = 0; i < Math.max(0, Math.floor(quality.bestTierCount)) && pool.length; i++) {
    const a = pool.splice(Math.min(pool.length - 1, Math.floor(rng() * pool.length)), 1)[0];
    const def = ITEM_AFFIXES[a.id];
    const best = def && eligibleTiers(def, ilvl, rarity)[0];
    if (best) a.tier = Math.min(a.tier, best.index);
  }
}

export interface EligibleTier { index: number; def: AffixTierDef; }

/** Eligible affix tiers for `(ilvl, rarity)`, best-first.
 *  `ilvl` acts as BOTH the strict ceiling (`t.ilvl <= ilvl`) AND the sliding
 *  lower bound (`t.ilvl >= ilvl - ilvlSpan`), while retaining at least
 *  `minNormalTiers` unlocked normal tiers so short ladders, Relics, and
 *  endgame items always preserve a rollable tier band without starter chaff. */
export function eligibleTiers(def: AffixDef, ilvl: number, rarity: ItemRarity): EligibleTier[] {
  const unlocked: EligibleTier[] = [];
  for (let i = 0; i < def.tiers.length; i++) {
    const t = def.tiers[i];
    if (t.ilvl > ilvl) continue;
    if (t.magicOnly && rarity !== 'magic') continue;
    unlocked.push({ index: i, def: t });
  }
  const { ilvlSpan, minNormalTiers } = ITEM_CFG.tierWindow;
  const normals = unlocked.filter(e => !e.def.magicOnly);
  if (normals.length <= minNormalTiers) return unlocked;
  const anchorIlvl = normals[minNormalTiers - 1].def.ilvl;
  const floorIlvl = Math.min(anchorIlvl, ilvl - ilvlSpan);
  if (floorIlvl <= 1) return unlocked;
  return unlocked.filter(e => e.def.magicOnly || e.def.ilvl >= floorIlvl);
}

/** Continuous upward 0..1 roll skew under Content Potency `p >= 0`.
 *  Exact identity (`u`) when `p === 0` (zero extra RNG draws); for `p > 0`,
 *  shifts probability mass toward 1.0 while keeping full [0, 1] support on
 *  low-difficulty content so patient farmers can still strike gold. */
export function skewRoll(u: number, potency = 0): number {
  const p = potency > 0 && Number.isFinite(potency) ? potency : 0;
  if (p <= 0) return u;
  const clamped = Math.max(0, Math.min(1, u));
  return 1 - Math.pow(1 - clamped, 1 + p * ITEM_CFG.potency.rollSkewPerPoint);
}

/** Weighted tier pick within the `[floor, ceiling]` window set by `ilvl`.
 *  Rares multiply each step DOWN the eligible ladder by an ilvl-shrinking bias;
 *  magic items pull toward an eligible EXQUISITE tier — and may modestly OVERROLL
 *  up to `maxIlvlSpan` above `ilvl` (never reaching pinnacle tiers from Lv1).
 *  Content Potency (`potency > 0`) shifts tier weights strictly WITHIN the
 *  `ilvl`-legal window toward its ceiling tier without ever breaching `ilvl`. */
function pickTier(def: AffixDef, ilvl: number, rarity: ItemRarity, rng: RngFn, potency = 0): number | null {
  const elig = eligibleTiers(def, ilvl, rarity);
  if (elig.length === 0) return null;
  const p = potency > 0 && Number.isFinite(potency) ? potency : 0;
  const pCfg = ITEM_CFG.potency;
  const topIlvl = ITEM_CFG.tierBreaks[ITEM_CFG.tierBreaks.length - 1];
  const t = Math.max(0, Math.min(1, ilvl / topIlvl));
  const bias = ITEM_CFG.rare.tierBias.low + (ITEM_CFG.rare.tierBias.high - ITEM_CFG.rare.tierBias.low) * t;
  const potencyDecay = p > 0 ? 1 / (1 + p * pCfg.tierSharpness) : 1;
  const exqMult = ITEM_CFG.magic.exquisiteWeightMult * (p > 0 ? 1 + p * pCfg.exquisiteMultPerPoint : 1);
  const weighted = elig.map((e, rank) => ({
    e,
    weight: e.def.weight
      * (rarity === 'rare' ? Math.pow(bias, rank) : 1)
      * (p > 0 ? Math.pow(potencyDecay, rank) : 1)
      * (e.def.magicOnly ? exqMult : 1),
  }));
  const over = ITEM_CFG.magic.overroll;
  if (rarity === 'magic' && over.chance > 0 && rng() < over.chance) {
    // Walk UP from the best normally-eligible tier, bounded by maxIlvlSpan so a
    // low-level enemy can never jump across the ladder into pinnacle tiers.
    const bestElig = elig[0].index;
    for (let step = 1; step <= over.maxSteps; step++) {
      const idx = bestElig - step;
      if (idx < 0) break;
      const above = def.tiers[idx];
      if (above.magicOnly && !over.canReachExquisite) continue;
      if (above.ilvl > ilvl + over.maxIlvlSpan) break;
      weighted.push({
        e: { index: idx, def: above },
        weight: above.weight * Math.pow(over.stepDecay, step),
      });
    }
  }
  return pickWeighted(weighted, rng)?.e.index ?? null;
}

// ----------------------------------------------------------- affix rolls ---

function rollLineSet(count: number, rng: RngFn, potency = 0): number[] {
  const rolls: number[] = [];
  for (let i = 0; i < count; i++) rolls.push(skewRoll(rng(), potency));
  return rolls;
}

/** The base's affinity multiplier for a family: the PRODUCT of its theme
 *  matches (a caster+sustain family on a caster:2×sustain:1.5 base = 3×).
 *  Themeless families and affinity-less bases are neutral (×1). */
function affinityMult(base: ItemBaseDef, def: AffixDef): number {
  if (!base.affinity || !def.themes) return 1;
  let mult = 1;
  for (const t of def.themes) mult *= base.affinity[t] ?? 1;
  return mult;
}

function rollOneAffix(
  base: ItemBaseDef, pool: AffixDef[], used: Set<string>,
  ilvl: number, rarity: ItemRarity, rng: RngFn, potency = 0,
): AffixRollState | null {
  const open = pool
    .filter(a => !used.has(a.family) && eligibleTiers(a, ilvl, rarity).length > 0)
    .map(a => ({ a, weight: a.weight * affinityMult(base, a) }));
  const def = pickWeighted(open, rng)?.a;
  if (!def) return null;
  const tier = pickTier(def, ilvl, rarity, rng, potency);
  if (tier === null) return null;
  used.add(def.family);
  const rolls = rollLineSet(def.lines.length, rng, potency);
  for (let i = 1; i < def.lines.length; i++) if (def.lines[i].sharedRoll) rolls[i] = rolls[0];
  return { id: def.id, tier, rolls };
}

/** THE AFFIX CAPS a roll honors: the rarity's ceilings (ITEM_CFG.affixSlots)
 *  lowered by the base family's OWN cap (ItemBaseDef.affixCap — footprint
 *  prices power: a 1×1 charm carries one line each way however rare). ONE
 *  read for the organic roll, the forced family and the forge, so no lane
 *  can mint a line count another would refuse. */
export function affixCapsFor(base: ItemBaseDef, rarity: ItemRarity): { prefixes: number; suffixes: number } {
  const r = ITEM_CFG.affixSlots[rarity];
  const own = base.affixCap;
  if (!own) return r;
  return {
    prefixes: Math.min(r.prefixes, own.prefix ?? r.prefixes),
    suffixes: Math.min(r.suffixes, own.suffix ?? r.suffixes),
  };
}

function rollAffixSet(base: ItemBaseDef, ilvl: number, rarity: ItemRarity, rng: RngFn, potency = 0, account?: Account): AffixRollState[] {
  const caps = affixCapsFor(base, rarity);
  if (caps.prefixes + caps.suffixes === 0) return [];
  const p = potency > 0 && Number.isFinite(potency) ? potency : 0;
  const pCfg = ITEM_CFG.potency;
  let nPre = 0;
  let nSuf = 0;
  if (rarity === 'magic') {
    const bothChance = p > 0
      ? Math.min(0.60, ITEM_CFG.magic.bothChance * (1 + p * pCfg.magicBothPerPoint))
      : ITEM_CFG.magic.bothChance;
    if (rng() < bothChance) { nPre = 1; nSuf = 1; }
    else if (rng() < 0.5) nPre = 1;
    else nSuf = 1;
  } else {
    const countTable = p > 0
      ? ITEM_CFG.rare.countWeights.map(row => ({
          count: row.count,
          weight: row.weight * Math.pow(1 + p * pCfg.rareLineLift, Math.max(0, row.count - 3)),
        }))
      : ITEM_CFG.rare.countWeights;
    const total = Math.min(
      caps.prefixes + caps.suffixes,
      pickWeighted(countTable, rng)?.count ?? ITEM_CFG.rare.countWeights[0].count,
    );
    for (let i = 0; i < total; i++) {
      const preOpen = caps.prefixes - nPre;
      const sufOpen = caps.suffixes - nSuf;
      if (preOpen <= 0 && sufOpen <= 0) break;
      if (rng() * (preOpen + sufOpen) < preOpen) nPre++;
      else nSuf++;
    }
  }
  const pools = affixPoolsFor(base, account);
  const used = new Set<string>();
  const out: AffixRollState[] = [];
  for (let i = 0; i < nPre; i++) {
    const a = rollOneAffix(base, pools.prefix, used, ilvl, rarity, rng, p);
    if (a) out.push(a);
  }
  for (let i = 0; i < nSuf; i++) {
    const a = rollOneAffix(base, pools.suffix, used, ilvl, rarity, rng, p);
    if (a) out.push(a);
  }
  return out;
}

/** Guarantee ONE affix from `family` on a magic/rare affix set — the
 *  themed-drop lever behind RollItemOpts.withFamily. Respects everything the
 *  organic roll respects: the base's tag gate (a family that cannot roll on
 *  this base is skipped silently — never bent), family dedup (an item that
 *  already carries the family is done), ilvl-eligible tiers, and the
 *  rarity's prefix/suffix caps — when the set is full on that kind, the
 *  forced line replaces one rolled sibling of the kind. */
function forceFamilyAffix(
  base: ItemBaseDef, affixes: AffixRollState[], family: string,
  ilvl: number, rarity: ItemRarity, rng: RngFn, potency = 0,
): void {
  if (affixes.some(a => ITEM_AFFIXES[a.id]?.family === family)) return;
  const pools = affixPoolsFor(base);
  const def = pools.prefix.find(a => a.family === family)
    ?? pools.suffix.find(a => a.family === family);
  if (!def) return;
  const tier = pickTier(def, ilvl, rarity, rng, potency);
  if (tier === null) return;
  const caps = affixCapsFor(base, rarity);
  const cap = def.kind === 'prefix' ? caps.prefixes : caps.suffixes;
  const sameKind = affixes.filter(a => !a.sealed && !a.crafted && ITEM_AFFIXES[a.id]?.kind === def.kind);
  if (cap > 0 && sameKind.length >= cap) {
    const evict = sameKind[Math.floor(rng() * sameKind.length)];
    affixes.splice(affixes.indexOf(evict), 1);
  }
  const rolls = rollLineSet(def.lines.length, rng, potency);
  for (let i = 1; i < def.lines.length; i++) if (def.lines[i].sharedRoll) rolls[i] = rolls[0];
  affixes.push({ id: def.id, tier, rolls });
}

/** Bind ONE affix from `family` into the item's dedicated SEALED slot — sits
 *  outside natural prefix/suffix caps (up to ITEM_CFG.sealing.maxSealedAffixes),
 *  allowing Experimental / Exiled drops to carry up to 7 affixes on a Rare. */
function sealFamilyAffix(
  base: ItemBaseDef, affixes: AffixRollState[], family: string,
  ilvl: number, rarity: ItemRarity, rng: RngFn, potency = 0,
): void {
  if (affixes.filter(a => a.sealed).length >= ITEM_CFG.sealing.maxSealedAffixes) return;
  const existing = affixes.find(a => ITEM_AFFIXES[a.id]?.family === family);
  if (existing) {
    existing.sealed = true;
    return;
  }
  const pools = affixPoolsFor(base);
  const def = pools.prefix.find(a => a.family === family)
    ?? pools.suffix.find(a => a.family === family);
  if (!def) return;
  const tier = pickTier(def, ilvl, rarity, rng, potency);
  if (tier === null) return;
  const rolls = rollLineSet(def.lines.length, rng, potency);
  for (let i = 1; i < def.lines.length; i++) if (def.lines[i].sharedRoll) rolls[i] = rolls[0];
  affixes.push({ id: def.id, tier, rolls, sealed: true });
}

/** Crown one eligible affix on a Rare item as DROP-ONLY EXALTED (T0).
 *  Natural drops only crown an affix that already rolled its family's top
 *  normal tier (T1) with a continuous stat range — zero tier mutation and
 *  zero RNG consumption. Explicit `forceTier` (Exalted caches / tests) lifts
 *  the first continuous-range affix to its T1 ceiling if needed. */
function promoteExaltedAffix(affixes: AffixRollState[], ilvl: number, forceTier: boolean): void {
  if (affixes.some(a => a.exalted)) return;
  const isExaltable = (a: AffixRollState): { def: AffixDef; firstNormal: number } | null => {
    if (a.crafted || a.sealed) return null;
    const def = ITEM_AFFIXES[a.id];
    if (!def) return null;
    const firstNormal = def.tiers.findIndex(t => !t.magicOnly);
    if (firstNormal < 0) return null;
    if (!def.tiers[firstNormal].ranges.some(r => r[0] !== r[1])) return null;
    return { def, firstNormal };
  };
  for (const a of affixes) {
    const info = isExaltable(a);
    if (info && a.tier === info.firstNormal && info.def.tiers[info.firstNormal].ilvl <= ilvl) {
      a.exalted = true;
      return;
    }
  }
  if (!forceTier) return;
  for (const a of affixes) {
    const info = isExaltable(a);
    if (info && info.def.tiers[info.firstNormal].ilvl <= ilvl) {
      a.tier = info.firstNormal;
      a.exalted = true;
      return;
    }
  }
  for (const a of affixes) {
    const info = isExaltable(a);
    if (info) {
      a.tier = info.firstNormal;
      a.exalted = true;
      return;
    }
  }
}

// ---------------------------------------------------------------- naming ---

function affixName(a: AffixRollState): string {
  const def = ITEM_AFFIXES[a.id];
  if (!def) return '';
  return def.names[Math.min(a.tier, def.names.length - 1)] ?? '';
}

function mintName(
  base: ItemBaseDef, tier: number, rarity: ItemRarity,
  affixes: AffixRollState[], unique: UniqueDef | undefined,
  superior: boolean, rng: RngFn,
): string {
  const tiered = tieredBaseName(base, tier);
  if (unique) return unique.name;
  if (rarity === 'common') return (superior ? 'Superior ' : '') + tiered;
  if (rarity === 'magic') {
    const pre = affixes.find(a => ITEM_AFFIXES[a.id]?.kind === 'prefix');
    const suf = affixes.find(a => ITEM_AFFIXES[a.id]?.kind === 'suffix');
    return [pre ? affixName(pre) : '', tiered, suf ? affixName(suf) : '']
      .filter(Boolean).join(' ');
  }
  const names = ITEM_CFG.rareNames;
  return names.first[Math.floor(rng() * names.first.length)]
    + names.second[Math.floor(rng() * names.second.length)];
}

// ---------------------------------------------------------------- roller ---

export interface RollItemOpts {
  account?: Account;
  ilvl: number;
  rng?: RngFn;
  /** Force a rarity (loot-table entries); otherwise weighted by config. */
  rarity?: ItemRarity;
  /** Constrain the base pool to one category. */
  category?: ItemCategory;
  /** Force an exact base family. */
  baseId?: string;
  /** Force an exact unique (implies rarity 'unique' and its base). */
  uniqueId?: string;
  /** Per-call rarity weight overrides layered over ITEM_CFG.rarityWeights. */
  rarityWeights?: Partial<Record<ItemRarity, number>>;
  /** A constrained supplier excludes bases whose native rarity floor exceeds
   * this ceiling; it never downgrades their identity after minting. */
  rarityCeiling?: ItemRarity;
  /** Guarantee ONE affix from this FAMILY (AffixDef.family) on the minted
   *  item — the THEMED-DROP lever (a royal-jelly cache forcing its register;
   *  any future themed cache names any family, pure data). Commons promote
   *  to magic so the line has a slot; uniques ignore it (legends are
   *  authored). Silently skipped when the family cannot roll on the
   *  resolved base — the tag gate is never bent. */
  withFamily?: string;
  /** Bind ONE affix from this FAMILY into the item's dedicated SEALED 7th slot
   *  (outside prefix/suffix caps — Experimental / Exiled drops). Promotes
   *  common → magic; skipped on uniques or incompatible bases. */
  withSealedFamily?: string;
  /** Force (`true`) or suppress (`false`) Exalted T0 promotion on a Rare.
   *  Omitted = natural high-ilvl lottery with zero extra RNG draws. */
  exalted?: boolean;
  /** CONTENT ROLL POTENCY (`>= 0`, default `0`): earned exclusively from in-world
   *  content difficulty (Fractures, Breaches, Descents, Realms, elites, bosses,
   *  surges, and risk-reward altars). Primarily shifts affix-tier weights toward
   *  the `ilvl` ceiling tier and skews 0..1 rolls upward across every rarity;
   *  secondarily applies a modest, bounded spread to open-world rarity weights
   *  so White/Magic/Rare share drops more evenly while Uniques remain scarce. */
  potency?: number;
  affixQuality?: AffixQuality;
}

function rollRarity(opts: RollItemOpts, rng: RngFn): ItemRarity {
  const p = opts.potency && opts.potency > 0 && Number.isFinite(opts.potency) ? opts.potency : 0;
  const spread = ITEM_CFG.potency.raritySpread;
  const blend = !opts.rarityWeights && p > 0
    ? (p * spread.ratePerPoint) / (1 + p * spread.ratePerPoint)
    : 0;
  const table = ITEM_RARITY_IDS.map(id => {
    if (opts.rarityCeiling && ITEM_RARITY_IDS.indexOf(id) > ITEM_RARITY_IDS.indexOf(opts.rarityCeiling)) {
      return { id, weight: 0 };
    }
    const baseW = opts.rarityWeights?.[id] ?? ITEM_CFG.rarityWeights[id];
    const weight = blend > 0 ? baseW + (spread.target[id] - baseW) * blend : baseW;
    return { id, weight };
  });
  return pickWeighted(table, rng)?.id ?? 'common';
}

function candidateUniques(ilvl: number, category?: ItemCategory, baseId?: string, account?: Account): UniqueDef[] {
  return UNIQUE_LIST.filter(u => {
    if (u.minIlvl !== undefined && ilvl < u.minIlvl) return false;
    const base = ITEM_BASES[u.baseId];
    if (!base) return false;
    if (category !== undefined && base.category !== category) return false;
    if (baseId !== undefined && u.baseId !== baseId) return false;
    if (!isUniqueUnlockedForAccount(u, account)) return false;
    return true;
  });
}

/** Mint one item. Returns null only when the constraints are unsatisfiable
 *  (unknown base id, empty category pool) — never throws from a kill burst. */
export function rollItem(opts: RollItemOpts): ItemInstance | null {
  ensureValidated();
  const rng = opts.rng ?? Math.random;
  const ilvl = Math.max(1, Math.round(opts.ilvl));

  let unique: UniqueDef | undefined = opts.uniqueId ? UNIQUES[opts.uniqueId] : undefined;
  if (opts.uniqueId && !unique) return null;
  let rarity: ItemRarity = unique ? 'unique' : opts.rarity ?? rollRarity(opts, rng);
  // A forced-family pull needs an affix SLOT: commons promote to magic (the
  // themed cache must always pay); an explicit/rolled magic+ stands as-is.
  if ((opts.withFamily || opts.withSealedFamily) && !unique && rarity === 'common') rarity = 'magic';
  const ceiling = opts.rarityCeiling ? ITEM_RARITY_IDS.indexOf(opts.rarityCeiling) : Infinity;
  if (ITEM_RARITY_IDS.indexOf(rarity) > ceiling) return null;

  if (rarity === 'unique' && !unique) {
    const pool = candidateUniques(ilvl, opts.category, opts.baseId, opts.account);
    unique = pickWeighted(pool, rng) ?? undefined;
    if (!unique) rarity = 'rare'; // no legend fits — degrade gracefully
  }

  // THE THEMED-CACHE AIM: a forced family constrains the base LOTTERY to
  // bases that can actually carry it — the tag gate itself is still never
  // bent (an explicit baseId/category that misfits keeps skipping the
  // force), this only aims the open pick. Without it a register cache paid
  // a plain piece whenever the dice drew a base outside the family's tags:
  // a silently unthemed payout every themed table shares (royal / drowned /
  // pastoral). Falls back to the whole pool when nothing fits — a themed
  // pull must degrade to an ordinary item, never to null.
  let openPool = basePool(ilvl, opts.category).filter(b => ITEM_RARITY_IDS.indexOf(b.minRarity ?? 'common') <= ceiling);
  const aimFamily = opts.withFamily ?? opts.withSealedFamily;
  if (aimFamily && !unique && !opts.baseId) {
    const fits = openPool.filter(b => {
      const pools = affixPoolsFor(b);
      return pools.prefix.some(a => a.family === aimFamily)
        || pools.suffix.some(a => a.family === aimFamily);
    });
    if (fits.length) openPool = fits;
  }
  const base = unique
    ? ITEM_BASES[unique.baseId]
    : opts.baseId
      ? ITEM_BASES[opts.baseId]
      : pickWeighted(openPool.map(b => ({ b, weight: b.dropWeight })), rng)?.b;
  if (!base) return null;
  if (ITEM_RARITY_IDS.indexOf(base.minRarity ?? 'common') > ceiling) return null;
  // THE RARITY FLOOR (ItemBaseDef.minRarity): a family that never drops
  // below a rarity PROMOTES a lower roll — the withFamily common→magic
  // shape, authored per base (a relic with no lines is nothing). Uniques
  // stand outside the ladder; an explicit lower ask is lifted the same way.
  if (base.minRarity && !unique && ITEM_RARITY_IDS.indexOf(rarity) < ITEM_RARITY_IDS.indexOf(base.minRarity)) {
    rarity = base.minRarity;
  }

  const tier = tierForIlvl(ilvl);
  const p = opts.potency && opts.potency > 0 && Number.isFinite(opts.potency) ? opts.potency : 0;
  const pCfg = ITEM_CFG.potency;
  const supChance = p > 0
    ? Math.min(0.68, ITEM_CFG.superior.chance * (1 + p * pCfg.superiorPerPoint))
    : ITEM_CFG.superior.chance;
  const superior = rarity === 'common' && rng() < supChance;
  const affixes = rarity === 'magic' || rarity === 'rare'
    ? rollAffixSet(base, ilvl, rarity, rng, p, opts.account)
    : [];
  if (opts.withFamily && !unique && (rarity === 'magic' || rarity === 'rare')) {
    forceFamilyAffix(base, affixes, opts.withFamily, ilvl, rarity, rng, p);
  }
  if (opts.withSealedFamily && !unique && (rarity === 'magic' || rarity === 'rare')) {
    sealFamilyAffix(base, affixes, opts.withSealedFamily, ilvl, rarity, rng, p);
  }
  if (opts.affixQuality) improveAffixQuality(affixes, ilvl, rarity, opts.affixQuality, rng);

  const name = mintName(base, tier, rarity, affixes, unique, superior, rng);
  const rawBaseRoll = rng();
  const item: ItemInstance = {
    uid: nextItemUid(),
    baseId: base.id,
    ilvl,
    tier,
    rarity,
    name,
    baseRoll: skewRoll(rawBaseRoll, p),
    implicitRolls: (base.implicits ?? []).map(() => skewRoll(rng(), p)),
    affixes,
  };
  if (!unique && rarity === 'rare' && base.category !== 'relic' && opts.exalted !== false) {
    const exChance = p > 0
      ? Math.min(0.45, ITEM_CFG.exalted.chance * (1 + p * pCfg.exaltedPerPoint))
      : ITEM_CFG.exalted.chance;
    const shouldExalt = opts.exalted === true || (
      ilvl >= ITEM_CFG.exalted.minIlvl &&
      ((rawBaseRoll * 9973 + (affixes[0]?.rolls[0] ?? 0) * 997) % 1) < exChance
    );
    if (shouldExalt) promoteExaltedAffix(affixes, ilvl, opts.exalted === true);
  }
  if (superior) item.superior = skewRoll(rng(), p);
  // SOCKETS: a low-weight bonus — whites both chance-richer AND count-fatter
  // (ITEM_CFG.sockets), clamped to the category's absolute cap. Content Potency
  // enriches Common socket chance and tilts socket counts toward max-socket
  // Epitaph canvases without touching affix slots.
  const cap = socketCap(base.category);
  const sockChance = rarity === 'common' && p > 0
    ? Math.min(0.85, ITEM_CFG.sockets.chanceByRarity.common * (1 + p * pCfg.commonSocketPerPoint))
    : ITEM_CFG.sockets.chanceByRarity[rarity];
  if (cap > 0 && rng() < sockChance) {
    const baseWeights = ITEM_CFG.sockets.countWeights[rarity];
    const sockWeights = p > 0
      ? baseWeights.map(row => ({
          n: row.n,
          weight: row.weight * Math.pow(1 + p * pCfg.socketCountLift, Math.max(0, row.n - 1)),
        }))
      : baseWeights;
    const n = Math.min(cap, pickWeighted(sockWeights, rng)?.n ?? 1);
    item.sockets = new Array<string | null>(n).fill(null);
  }
  if (unique) {
    item.uniqueId = unique.id;
    item.uniqueRolls = rollLineSet(unique.lines.length, rng, p);
    if (unique.choices?.length) item.uniqueChoices = rollUniqueChoices(unique, rng);
    for (let i = 1; i < unique.lines.length; i++) {
      if (unique.lines[i].sharedRoll) item.uniqueRolls[i] = item.uniqueRolls[0];
    }
  }
  return item;
}

// ----------------------------------------------------------------- forge ---

/** One explicit affix on a forged item. */
export interface ForgeAffixPick {
  /** Affix id — must belong to the base's tag-gated pool (illegal picks are
   *  dropped, never bent into an instance no drop could produce). */
  id: string;
  /** Tier INDEX into AffixDef.tiers (best-first, exquisite included). Omitted
   *  = the best ilvl-legal tier; an explicit index may exceed the ilvl gate
   *  on purpose (testing a top tier on a low item). */
  tier?: number;
}

export interface ForgeItemOpts {
  ilvl: number;
  /** Exact base family (or implied by uniqueId). */
  baseId?: string;
  /** Exact unique — implies its base and rarity 'unique'. */
  uniqueId?: string;
  /** Default: 'unique' with uniqueId, else 'rare' when affixes are picked,
   *  else 'common'. */
  rarity?: ItemRarity;
  /** Explicit affix families (family-deduped, kind-capped by the rarity). */
  affixes?: ForgeAffixPick[];
  /** Explicit sealed 7th-slot affix (bound outside prefix/suffix caps). */
  sealedAffix?: ForgeAffixPick;
  /** Index into forged `affixes` to crown as Drop-Only Exalted (T0). */
  exaltedSlot?: number;
  /** Top up the remaining prefix/suffix slots with normal weighted rolls. */
  fillRandom?: boolean;
  /** Pin EVERY numeric roll (base/superior/implicits/affixes/unique lines) to
   *  this 0..1 quality. Omitted = random, exactly like a drop. */
  quality?: number;
  /** Force the superior implicit (commons only). */
  superior?: boolean;
  /** Exact socket count, clamped to the category cap (0 = none). Omitted =
   *  the natural rarity-weighted roll. */
  sockets?: number;
  rng?: RngFn;
}

/** DELIBERATE mint — the dev/QA and future-bench counterpart to rollItem's
 *  weighted lottery. Same registries, same instance shape, same derivation:
 *  everything is spec'd instead of rolled, so a tester (or a crafting recipe)
 *  can ask for "this base, these families at these tiers, max rolls" and get
 *  a legal item the whole pipeline already knows how to price and describe.
 *  Returns null only for unknown ids — never mints an off-registry instance. */
export function forgeItem(opts: ForgeItemOpts): ItemInstance | null {
  ensureValidated();
  const rng = opts.rng ?? Math.random;
  const q = opts.quality;
  const roll = (): number => (q !== undefined ? Math.min(1, Math.max(0, q)) : rng());
  const rollSet = (n: number): number[] => { const out: number[] = []; for (let i = 0; i < n; i++) out.push(roll()); return out; };
  const ilvl = Math.max(1, Math.round(opts.ilvl));

  const unique = opts.uniqueId ? UNIQUES[opts.uniqueId] : undefined;
  if (opts.uniqueId && !unique) return null;
  const rarity: ItemRarity = unique ? 'unique' : opts.rarity ?? ((opts.affixes?.length || opts.sealedAffix) ? 'rare' : 'common');
  const base = ITEM_BASES[unique?.baseId ?? opts.baseId ?? ''];
  if (!base) return null;

  const caps = affixCapsFor(base, rarity);
  const pools = affixPoolsFor(base);
  const used = new Set<string>();
  const counts: Record<AffixKind, number> = { prefix: 0, suffix: 0 };
  const affixes: AffixRollState[] = [];
  for (const pick of opts.affixes ?? []) {
    const def = ITEM_AFFIXES[pick.id];
    if (!def || used.has(def.family)) continue;
    if (!(def.kind === 'prefix' ? pools.prefix : pools.suffix).includes(def)) continue;
    if (counts[def.kind] >= (def.kind === 'prefix' ? caps.prefixes : caps.suffixes)) continue;
    const tier = pick.tier !== undefined
      ? Math.max(0, Math.min(def.tiers.length - 1, Math.round(pick.tier)))
      : eligibleTiers(def, ilvl, rarity)[0]?.index ?? def.tiers.length - 1;
    used.add(def.family);
    counts[def.kind]++;
    const rolls = rollSet(def.lines.length);
    for (let i = 1; i < def.lines.length; i++) if (def.lines[i].sharedRoll) rolls[i] = rolls[0];
    affixes.push({ id: def.id, tier, rolls });
  }
  if (opts.fillRandom) {
    for (const kind of ['prefix', 'suffix'] as const) {
      const cap = kind === 'prefix' ? caps.prefixes : caps.suffixes;
      const pool = kind === 'prefix' ? pools.prefix : pools.suffix;
      while (counts[kind] < cap) {
        const a = rollOneAffix(base, pool, used, ilvl, rarity, rng);
        if (!a) break; // pool exhausted for this kind
        if (q !== undefined) a.rolls = a.rolls.map(() => Math.min(1, Math.max(0, q)));
        counts[kind]++;
        affixes.push(a);
      }
    }
  }
  if (opts.exaltedSlot !== undefined && rarity === 'rare' && base.category !== 'relic') {
    const target = affixes[opts.exaltedSlot];
    const def = target && ITEM_AFFIXES[target.id];
    const firstNormal = def ? def.tiers.findIndex(t => !t.magicOnly) : -1;
    if (target && def && firstNormal >= 0 && def.tiers[firstNormal].ranges.some(r => r[0] !== r[1])) {
      target.tier = firstNormal;
      target.exalted = true;
    }
  }
  if (opts.sealedAffix && !unique && (rarity === 'magic' || rarity === 'rare')) {
    const sDef = ITEM_AFFIXES[opts.sealedAffix.id];
    if (sDef && !used.has(sDef.family) && (sDef.kind === 'prefix' ? pools.prefix : pools.suffix).includes(sDef)) {
      const sTier = opts.sealedAffix.tier !== undefined
        ? Math.max(0, Math.min(sDef.tiers.length - 1, Math.round(opts.sealedAffix.tier)))
        : eligibleTiers(sDef, ilvl, rarity)[0]?.index ?? sDef.tiers.length - 1;
      used.add(sDef.family);
      const sRolls = rollSet(sDef.lines.length);
      for (let i = 1; i < sDef.lines.length; i++) if (sDef.lines[i].sharedRoll) sRolls[i] = sRolls[0];
      affixes.push({ id: sDef.id, tier: sTier, rolls: sRolls, sealed: true });
    }
  }

  const tier = tierForIlvl(ilvl);
  const superior = rarity === 'common' && (opts.superior ?? false);
  const item: ItemInstance = {
    uid: nextItemUid(),
    baseId: base.id,
    ilvl,
    tier,
    rarity,
    name: mintName(base, tier, rarity, affixes, unique, superior, rng),
    baseRoll: roll(),
    implicitRolls: (base.implicits ?? []).map(() => roll()),
    affixes,
  };
  if (superior) item.superior = roll();
  const cap = socketCap(base.category);
  if (opts.sockets !== undefined) {
    const n = Math.max(0, Math.min(cap, Math.round(opts.sockets)));
    if (n > 0) item.sockets = new Array<string | null>(n).fill(null);
  } else if (cap > 0 && rng() < ITEM_CFG.sockets.chanceByRarity[rarity]) {
    const n = Math.min(cap, pickWeighted(ITEM_CFG.sockets.countWeights[rarity], rng)?.n ?? 1);
    item.sockets = new Array<string | null>(n).fill(null);
  }
  if (unique) {
    item.uniqueId = unique.id;
    item.uniqueRolls = rollSet(unique.lines.length);
    if (unique.choices?.length) item.uniqueChoices = rollUniqueChoices(unique, rng, roll);
    for (let i = 1; i < unique.lines.length; i++) {
      if (unique.lines[i].sharedRoll) item.uniqueRolls[i] = item.uniqueRolls[0];
    }
  }
  return item;
}

// ------------------------------------------------------------- compiling ---

function rangedLineValue(line: RangedLineDef, roll: number, tier: number, defaultScale: number): number {
  const scale = 1 + (line.tierScale ?? defaultScale) * (tier - 1);
  return roundStatValue(lerpRange(line.range, roll, scale));
}

/** Base defense contributions: the slot budget split by the family's mix,
 *  priced per kind, lifted by the base roll (+superior). These are the
 *  item-own SEEDS the local fold multiplies over — weapon bases will seed
 *  their damage/crit through the same shape the day they ship. */
function defenseMods(base: ItemBaseDef, item: ItemInstance): Modifier[] {
  if (!base.defense) return [];
  const budget = defenseBudget(item.ilvl, item.tier, base.category) * (1 + baseBonusFor(item));
  const totalW = Object.values(base.defense).reduce((s, w) => s + w, 0);
  if (budget <= 0 || totalW <= 0) return [];
  const out: Modifier[] = [];
  for (const [kind, w] of Object.entries(base.defense)) {
    const def = DEFENSE_KINDS[kind];
    if (!def) continue;
    const value = Math.round(budget * (w / totalW) * def.coeff);
    if (value > 0) out.push({ stat: def.stat, kind: 'flat', value });
  }
  return out;
}

export function affixLineValue(a: AffixRollState, tierDef: AffixTierDef, line: ModLineDef, i: number,
  roll = a.rolls[line.sharedRoll ? 0 : i] ?? 0.5): number {
  const range = tierDef.ranges[i];
  const mult = a.exalted && range[0] !== range[1] ? 1 + ITEM_CFG.exalted.rangeLift : 1;
  return roundStatValue(lerpRange(range, roll, mult));
}

/** Visit every rolled line on the instance with its derived value —
 *  implicits, affixes, unique lines. ONE walker shared by the compiler and
 *  the local fold, so the sheet and the tooltip can never disagree. */
function eachItemLine(
  base: ItemBaseDef, item: ItemInstance,
  visit: (line: ModLineDef, value: number) => void,
): void {
  (base.implicits ?? []).forEach((line, i) => {
    visit(line, rangedLineValue(line, item.implicitRolls[i] ?? 0.5, item.tier, ITEM_CFG.implicitTierScale));
  });
  for (const a of item.affixes) {
    const def = ITEM_AFFIXES[a.id];
    const tierDef = def?.tiers[a.tier];
    if (!def || !tierDef) continue;
    def.lines.forEach((line, i) => {
      visit(line, affixLineValue(a, tierDef, line, i));
    });
  }
  if (item.uniqueId) {
    const unique = UNIQUES[item.uniqueId];
    if (unique) for (const { line, roll } of rolledUniqueLines(item, unique)) {
      const value = rangedLineValue(line, roll, base.category === 'relic' ? 1 : item.tier, ITEM_CFG.uniqueTierScale);
      visit(line, base.category === 'relic' ? relicUniqueValue({ ...line, value }) : value);
    }
  }
}

// ------------------------------------------------------- local-scope fold --

/** One folded ITEM-OWN stat (a defense-header row): the base-budget seed
 *  with every LOCAL line multiplied through. `augmented` marks stats any
 *  local line touched (the UI tints those, PoE-style). */
export interface OwnStatFold {
  stat: string;
  value: number;
  augmented: boolean;
}

/** Fold the item's OWN stats: (seed + Σlocal flat)·(1 + Σlocal increased)
 *  ·Π(1 + local more), floored at 0. Stat-agnostic on purpose — a local
 *  flat can CREATE a stat the base doesn't carry (flat Energy Shield on a
 *  Warplate mints a hybrid), and a local increase over nothing folds to
 *  nothing. Items without local lines fold to exactly their seeds. */
export function foldOwnStats(base: ItemBaseDef, item: ItemInstance): OwnStatFold[] {
  const seed = new Map<string, number>();
  for (const m of defenseMods(base, item)) seed.set(m.stat, m.value);
  const flat = new Map<string, number>();
  const inc = new Map<string, number>();
  const more = new Map<string, number>();
  const touched = new Set<string>();
  eachItemLine(base, item, (line, v) => {
    if (!line.local) return;
    touched.add(line.stat);
    if (line.kind === 'flat') flat.set(line.stat, (flat.get(line.stat) ?? 0) + v);
    else if (line.kind === 'increased') inc.set(line.stat, (inc.get(line.stat) ?? 0) + v);
    else if (line.kind === 'more') more.set(line.stat, (1 + (more.get(line.stat) ?? 0)) * (1 + v) - 1);
  });
  // Registry order first (armor, evasion, ES, poise, …), created stats after.
  const order = [...new Set([
    ...Object.values(DEFENSE_KINDS).map(k => k.stat).filter(s => seed.has(s) || touched.has(s)),
    ...seed.keys(), ...touched.keys(),
  ])];
  const out: OwnStatFold[] = [];
  for (const stat of order) {
    const value = roundStatValue(Math.max(0,
      ((seed.get(stat) ?? 0) + (flat.get(stat) ?? 0))
      * (1 + (inc.get(stat) ?? 0)) * (1 + (more.get(stat) ?? 0))));
    if (value > 0) out.push({ stat, value, augmented: touched.has(stat) });
  }
  return out;
}

/** Every Modifier this item grants while worn — the folded item-own stats
 *  (base defenses × local lines), then every GLOBAL line. Pure derivation
 *  from the instance's stored rolls. */
export function compileItemMods(item: ItemInstance): Modifier[] {
  const base = ITEM_BASES[item.baseId];
  if (!base) return [];
  const out: Modifier[] = foldOwnStats(base, item)
    .map(f => ({ stat: f.stat, kind: 'flat' as const, value: f.value }));

  eachItemLine(base, item, (line, value) => {
    if (line.local) return; // already folded into the item-own stats above
    out.push({
      stat: line.stat, kind: line.kind, value,
      tags: line.tags, when: line.when, unless: line.unless,
      fromStat: line.fromStat, linkTarget: line.linkTarget,
      gauge: line.gauge, gaugeAt: line.gaugeAt,
    });
  });

  // SOCKETED VESTIGES: deterministic lines by the HOST's category ('default'
  // fallback) — the same Kessa reads differently in a chest than in gloves,
  // but identically in every chest. An activated EPITAPH (white base, exact
  // sequence — epitaphFor owns the whole contract) adds its word's lines ON
  // TOP of every vestige's own.
  if (item.sockets) {
    for (const vid of item.sockets) {
      if (!vid) continue;
      const v = VESTIGES[vid];
      const lines: VestigeLine[] = v?.effects[base.category] ?? v?.effects.default ?? [];
      for (const ln of lines) {
        out.push({ stat: ln.stat, kind: ln.kind, value: ln.value, tags: ln.tags, when: ln.when });
      }
    }
    const epi = epitaphFor(item.rarity, base.category, item.sockets);
    for (const ln of epi?.effects ?? []) {
      out.push({ stat: ln.stat, kind: ln.kind, value: ln.value, tags: ln.tags, when: ln.when });
    }
  }
  return out;
}

// ------------------------------------------------------------ describing ---

export interface ItemDescription {
  title: string;
  color: string;
  baseLine: string;
  reqLine: string;
  /** Item-own defense rows ('Armor 84'), local lines already folded in —
   *  `augmented` marks values a local line touched (UI tints them). */
  defense: { text: string; augmented: boolean }[];
  /** Superior + base implicit lines. */
  implicit: string[];
  /** Rolled affix lines with their tier tag ('T2', 'EX'). */
  affix: { text: string; tag: string }[];
  unique: string[];
  /** One entry per socket (glyph ◇ when empty; the vestige's line here). */
  sockets?: { glyph: string; color: string; name: string; line: string }[];
  /** The activated word (white base, exact sequence) — name + its lines. */
  epitaph?: { name: string; lines: string[]; flavor?: string };
  flavor?: string;
}

/** The tier tag for an affix roll: EXQUISITE tiers show 'EX'; numbered tiers
 *  count only the normally-rollable ladder (T1 = best rare-legal tier). A
 *  WHOLLY magic-exclusive family numbers M1.. instead — every tier is blue. */
function tierTag(def: AffixDef, tierIndex: number): string {
  if (def.tiers.every(t => t.magicOnly)) return `M${tierIndex + 1}`;
  const t = def.tiers[tierIndex];
  if (t?.magicOnly) return 'EX';
  let n = 0;
  for (let i = 0; i <= tierIndex; i++) if (!def.tiers[i].magicOnly) n++;
  return `T${n}`;
}

const ITEM_MEMO_CAP = 256;
const itemObjIds = new WeakMap<object, number>();
let nextItemObjId = 0;

function itemObjId(obj: object | undefined | null): number {
  if (!obj) return 0;
  let id = itemObjIds.get(obj);
  if (id === undefined) itemObjIds.set(obj, id = ++nextItemObjId);
  return id;
}

function rolledRecSig(rolled: Record<string, string> | undefined): string {
  if (!rolled) return '';
  let out = '';
  for (const k in rolled) out += `${k}=${rolled[k]};`;
  return out;
}

/** Deterministic content signature covering every mutable field on an ItemInstance. */
export function itemContentStamp(item: ItemInstance): string {
  let affixSig = '';
  for (let i = 0; i < item.affixes.length; i++) {
    const a = item.affixes[i];
    affixSig += `${a.id}:${a.tier}:${+!!a.exalted}:${+!!a.sealed}:${+!!a.crafted}:${+!!a.locked}:${a.rolls.join(',')};`;
  }
  let choiceSig = '';
  if (item.uniqueChoices) {
    for (const k in item.uniqueChoices) {
      const c = item.uniqueChoices[k];
      choiceSig += `${k}=${c.id}:${c.rolls.join(',')};`;
    }
  }
  let sockSig = '';
  if (item.sockets) {
    for (let i = 0; i < item.sockets.length; i++) {
      if (i > 0) sockSig += ',';
      sockSig += item.sockets[i] ?? '_';
    }
  }
  let gemSig = '';
  const gem = item.gem;
  if (gem) {
    if (gem.kind === 'skill') {
      let gs = '';
      for (let i = 0; i < gem.sockets.length; i++) {
        const s = gem.sockets[i];
        if (i > 0) gs += ',';
        if (s) gs += `${s.supportId}@${s.level}:${s.locked ? 1 : 0}:${itemObjId(SUPPORTS[s.supportId]?.rollBase)}:${rolledRecSig(s.rolled)}`;
      }
      gemSig = `S:${gem.skillId}:${gem.level}:${gem.rarity}:${gem.empowermentRank ?? 0}:${gem.replenishmentPaused ? 1 : 0}:${gem.granted ? 1 : 0}:${gem.attunedForm ?? ''}:${gem.treeNodes?.join(',') ?? ''}[${gs}]`;
    } else {
      gemSig = `G:${gem.supportId}:${gem.level}:${itemObjId(SUPPORTS[gem.supportId]?.rollBase)}:${rolledRecSig(gem.rolled)}`;
    }
  }
  const uniqueObj = item.uniqueId ? itemObjId(UNIQUES[item.uniqueId]) : 0;
  const extraFields = item as { quality?: number; corrupted?: boolean; epitaph?: string };
  return `${item.uid}|${item.name}|${item.baseId}|${item.uniqueId ?? ''}:${uniqueObj}|${item.rarity}|${item.ilvl}|${item.tier}|${item.baseRoll}|${item.superior ?? ''}|${extraFields.quality ?? ''}|${extraFields.corrupted ? 1 : 0}|${extraFields.epitaph ?? ''}|${item.locked ? 1 : 0}|${item.craftedSockets ?? 0}|${item.implicitRolls.join(',')}|${item.uniqueRolls?.join(',') ?? ''}|${choiceSig}|${affixSig}|${sockSig}|${gemSig}|${item.mem?.length ?? 0}|${item.writ ? `${item.writ.category}:${item.writ.complexity}` : ''}`;
}

/** Present each modifier while its source is known, including local stats and the selected Unique rolls. */
type PresentItemLine = (text: string, line?: Pick<ModLineDef, 'stat' | 'fromStat'>, range?: string) => string;
const IDENTITY_PRESENT_LINE: PresentItemLine = text => text;
const describeCacheByFn = new WeakMap<PresentItemLine, Map<string, ItemDescription>>();

export function describeItem(item: ItemInstance, presentLine: PresentItemLine = IDENTITY_PRESENT_LINE, showRolls = false): ItemDescription {
  let cache = describeCacheByFn.get(presentLine);
  const stamp = itemContentStamp(item) + (showRolls ? '|ranges' : '');
  if (cache !== undefined) {
    const cached = cache.get(stamp);
    if (cached !== undefined) {
      if (cache.size >= (ITEM_MEMO_CAP * 7) >> 3) {
        cache.delete(stamp);
        cache.set(stamp, cached);
      }
      return cached;
    }
  }
  const computed = computeDescribeItem(item, presentLine, showRolls);
  if (cache === undefined) {
    cache = new Map();
    describeCacheByFn.set(presentLine, cache);
  } else if (cache.size >= ITEM_MEMO_CAP) {
    cache.delete(cache.keys().next().value!);
  }
  cache.set(stamp, computed);
  return computed;
}

function computeDescribeItem(item: ItemInstance, presentLine: PresentItemLine, showRolls: boolean): ItemDescription {
  const base = ITEM_BASES[item.baseId];
  const rarity = ITEM_RARITIES[item.rarity];
  const d: ItemDescription = {
    title: item.name,
    color: rarity.color,
    baseLine: base
      ? `${tieredBaseName(base, item.tier)} · ${base.category} · Tier ${item.tier} · ilvl ${item.ilvl}`
      : `(unknown base) · ilvl ${item.ilvl}`,
    reqLine: `Requires Level ${itemLevelReq(item)}`,
    defense: [], implicit: [], affix: [], unique: [],
  };
  if (!base) return d;

  for (const f of foldOwnStats(base, item)) {
    d.defense.push({
      text: presentLine(`${DEFENSE_LABEL_BY_STAT[f.stat] ?? statLabel(f.stat)} ${formatStatValue(f.stat, 'flat', f.value)}`, f),
      augmented: f.augmented,
    });
  }
  if (item.superior !== undefined) {
    d.implicit.push(presentLine(`Superior (+${Math.round(baseBonusFor(item) * 100)}% base)`));
  }
  (base.implicits ?? []).forEach((line, i) => {
    const v = rangedLineValue(line, item.implicitRolls[i] ?? 0.5, item.tier, ITEM_CFG.implicitTierScale);
    const bounds = showRolls && line.range[0] !== line.range[1] ? formatRollWindow(line,
      rangedLineValue(line, 0, item.tier, ITEM_CFG.implicitTierScale), rangedLineValue(line, 1, item.tier, ITEM_CFG.implicitTierScale)) : undefined;
    d.implicit.push(presentLine(line.text ? speakLineText(line.text, line.stat, line.kind, v) : formatModLine(line, v), line, bounds));
  });
  for (const a of item.affixes) {
    const def = ITEM_AFFIXES[a.id];
    const tierDef = def?.tiers[a.tier];
    if (!def || !tierDef) continue;
    def.lines.forEach((line, i) => {
      const v = affixLineValue(a, tierDef, line, i);
      const baseTag = a.sealed ? 'SEALED' : a.exalted ? 'EXALT' : a.crafted ? 'CRAFT' : tierTag(def, a.tier);
      const tag = baseTag + (a.locked ? ' 🔒' : '');
      const bounds = showRolls ? formatRollWindow(line, affixLineValue(a, tierDef, line, i, 0), affixLineValue(a, tierDef, line, i, 1)) : undefined;
      d.affix.push({ text: presentLine(formatModLine(line, v), line, bounds), tag });
    });
  }
  if (item.uniqueId) {
    const u = UNIQUES[item.uniqueId];
    if (u) rolledUniqueLines(item, u).forEach(({ line, roll }) => {
      const valueAt = (fraction: number) => {
        const raw = rangedLineValue(line, fraction, base.category === 'relic' ? 1 : item.tier, ITEM_CFG.uniqueTierScale);
        return base.category === 'relic' ? relicUniqueValue({ ...line, value: raw }) : raw;
      };
      const v = valueAt(roll);
      const text = line.text && !(line.kind === 'flat' && STAT_DEFS[line.stat]?.grant)
        ? speakLineText(line.text, line.stat, line.kind, v) : formatModLine(line, v);
      const bounds = showRolls && line.range[0] !== line.range[1] ? formatRollWindow(line, valueAt(0), valueAt(1)) : undefined;
      d.unique.push(presentLine(text, line, bounds));
    });
    d.flavor = u?.flavor;
    const limit = uniqueContainerLimit(item);
    if (limit !== undefined) d.unique.push(presentLine(`Limited to ${limit} equipped ${limit === 1 ? 'copy' : 'copies'}.`));
  }
  if (item.sockets) {
    d.sockets = item.sockets.map(vid => {
      if (!vid) return { glyph: '◇', color: '#5a5668', name: 'Empty socket', line: 'Empty — inlay a vestige' };
      const v = VESTIGES[vid];
      const lines: VestigeLine[] = v?.effects[base.category] ?? v?.effects.default ?? [];
      return {
        glyph: v?.glyph ?? '?', color: v?.color ?? '#888', name: v?.name ?? vid,
        line: lines.map(ln => presentLine(formatModLine(ln, ln.value), ln)).join(' · '),
      };
    });
    const epi = epitaphFor(item.rarity, base.category, item.sockets);
    if (epi) {
      d.epitaph = {
        name: epi.name,
        lines: epi.effects.map(ln => presentLine(formatModLine(ln, ln.value), ln)),
        flavor: epi.flavor,
      };
    }
  }
  return d;
}

// ------------------------------------------------------------- comparing ---

/** One row of an A-vs-B grant comparison (compareItemMods). */
export interface ModCompareRow {
  /** Full human line at the CANDIDATE's folded value ('loss' rows: the worn
   *  value — the line the swap gives up). */
  text: string;
  /** 'delta' = shared line whose value moves · 'same' = shared and equal ·
   *  'gain' = only the candidate grants it · 'loss' = only the worn piece does. */
  kind: 'delta' | 'same' | 'gain' | 'loss';
  /** 'delta' rows: signed change (candidate − worn) and its display label. */
  delta?: number;
  deltaText?: string;
}

/** Line-identity bucket: stat+kind+source+gauge+condition+tags — a
 *  conditional line must never fold into (or diff against) its unconditional
 *  cousin, and "+10 fire damage with melee skills" is not "+10 fire damage". */
function modSig(m: Modifier): string {
  const tags = m.tags;
  let tagPart = '';
  if (tags && tags.length > 0) {
    if (tags.length === 1) tagPart = tags[0];
    else if (tags.length === 2) tagPart = tags[0] <= tags[1] ? `${tags[0]}+${tags[1]}` : `${tags[1]}+${tags[0]}`;
    else tagPart = tags.slice().sort().join('+');
  }
  return `${m.stat}§${m.kind}§${m.fromStat ?? ''}§${m.linkTarget ?? ''}§${m.gauge ?? ''}§${m.gaugeAt ?? ''}§${m.when ?? ''}§${m.unless ?? ''}§${tagPart}`;
}

/** Fold one item's grants into per-identity totals, the way the stat sheet
 *  folds them: flat/increased/link ADD, 'more' COMPOUNDS, override last-wins. */
function foldMods(mods: Modifier[]): Map<string, { line: ModLineDef; value: number }> {
  const out = new Map<string, { line: ModLineDef; value: number }>();
  for (const m of mods) {
    const k = modSig(m);
    const b = out.get(k);
    if (!b) {
      out.set(k, {
        line: {
          stat: m.stat, kind: m.kind, tags: m.tags, when: m.when, unless: m.unless,
          fromStat: m.fromStat, linkTarget: m.linkTarget, gauge: m.gauge, gaugeAt: m.gaugeAt,
        },
        value: m.value,
      });
      continue;
    }
    b.value = m.kind === 'more' ? (1 + b.value) * (1 + m.value) - 1
      : m.kind === 'override' ? m.value
        : b.value + m.value;
  }
  return out;
}

const foldedItemModsCache = new Map<string, Map<string, { line: ModLineDef; value: number }>>();
const compareCacheByFn = new WeakMap<PresentItemLine, Map<string, ModCompareRow[]>>();

function getFoldedItemMods(item: ItemInstance, stamp: string): Map<string, { line: ModLineDef; value: number }> {
  const hit = foldedItemModsCache.get(stamp);
  if (hit !== undefined) {
    if (foldedItemModsCache.size >= (ITEM_MEMO_CAP * 7) >> 3) {
      foldedItemModsCache.delete(stamp);
      foldedItemModsCache.set(stamp, hit);
    }
    return hit;
  }
  const folded = foldMods(compileItemMods(item));
  if (foldedItemModsCache.size >= ITEM_MEMO_CAP) {
    foldedItemModsCache.delete(foldedItemModsCache.keys().next().value!);
  }
  foldedItemModsCache.set(stamp, folded);
  return folded;
}

/** Compare everything two items GRANT — derived from compileItemMods, the
 *  same derivation the worn stat sheet plays by, so the card can never
 *  disagree with the engine. Rows come back deltas first, then unchanged,
 *  then gains, then losses; values inside each group keep grant order.
 *  Presentation (colors, glyphs) stays the caller's business. */
export function compareItemMods(candidate: ItemInstance, worn: ItemInstance, presentLine: PresentItemLine = IDENTITY_PRESENT_LINE): ModCompareRow[] {
  const candStamp = itemContentStamp(candidate);
  const wornStamp = itemContentStamp(worn);
  const pairKey = `${candStamp}\0${wornStamp}`;
  let fnCache = compareCacheByFn.get(presentLine);
  if (fnCache !== undefined) {
    const cachedRows = fnCache.get(pairKey);
    if (cachedRows !== undefined) return cachedRows.slice();
  }
  const cand = getFoldedItemMods(candidate, candStamp);
  const cur = getFoldedItemMods(worn, wornStamp);
  const rows: ModCompareRow[] = [];
  const EPS = 1e-9;
  for (const [k, a] of cand) {
    const b = cur.get(k);
    const text = presentLine(formatModLine(a.line,a.value),a.line);
    if (!b) {
      rows.push({ text, kind: 'gain' });
    } else if (Math.abs(a.value - b.value) <= EPS) {
      rows.push({ text, kind: 'same' });
    } else {
      const d = a.value - b.value;
      rows.push({
        text, kind: 'delta', delta: d,
        deltaText: `${d > 0 ? '+' : '−'}${formatStatValue(a.line.stat, a.line.kind, Math.abs(d))}`,
      });
    }
  }
  for (const [k, b] of cur) {
    if (!cand.has(k)) rows.push({ text:presentLine(formatModLine(b.line,b.value),b.line), kind: 'loss' });
  }
  const rank: Record<ModCompareRow['kind'], number> = { delta: 0, same: 1, gain: 2, loss: 3 };
  rows.sort((x, y) => rank[x.kind] - rank[y.kind]);
  if (fnCache === undefined) {
    fnCache = new Map();
    compareCacheByFn.set(presentLine, fnCache);
  } else if (fnCache.size >= ITEM_MEMO_CAP) {
    fnCache.delete(fnCache.keys().next().value!);
  }
  fnCache.set(pairKey, rows);
  return rows.slice();
}

/** Bag footprint (1×1 fallback keeps unknown bases carryable, not stuck). */
export function itemGridSize(item: ItemInstance): { w: number; h: number } {
  const base = ITEM_BASES[item.baseId];
  return base ? { w: base.w, h: base.h } : { w: 1, h: 1 };
}

export function itemLevelReq(item: ItemInstance): number {
  return ITEM_BASES[item.baseId]?.category === 'relic' ? 1 : levelReqForTier(item.tier);
}

// --------------------------------------------------------------- rebuild ---

/** Restore a saved/corpse/wire item against the LIVE registries: unknown
 *  bases/uniques drop the item (null), unknown affixes drop the line, tier
 *  indices clamp — a data patch never crashes a load (character.ts rule). */
export function rebuildItem(saved: ItemInstance): ItemInstance | null {
  const base = ITEM_BASES[saved.baseId];
  if (!base) return null;
  if (saved.uniqueId && !UNIQUES[saved.uniqueId]) return null;
  let sealedSeen = 0;
  let exaltedSeen = false;
  const item: ItemInstance = {
    ...saved,
    affixes: (saved.affixes ?? []).flatMap(a => {
      const def = ITEM_AFFIXES[a.id];
      if (!def) return [];
      const tier = Math.max(0, Math.min(def.tiers.length - 1, a.tier));
      const cloned: AffixRollState = {
        ...a,
        tier,
        rolls: Array.isArray(a.rolls) ? [...a.rolls] : [],
      };
      if (cloned.sealed) {
        if (cloned.crafted || sealedSeen >= ITEM_CFG.sealing.maxSealedAffixes) delete cloned.sealed;
        else sealedSeen++;
      }
      if (cloned.exalted) {
        if (exaltedSeen || cloned.crafted || cloned.sealed || saved.uniqueId || base.category === 'relic') {
          delete cloned.exalted;
        } else {
          exaltedSeen = true;
        }
      }
      return [cloned];
    }),
    implicitRolls: [...(saved.implicitRolls ?? [])],
    ...(Array.isArray(saved.mem) ? { mem: saved.mem.map(u => ({ ...u, ...(u.g ? { g: { ...u.g } } : {}) })) } : {}),
  };
  // Sockets: clamp to the (possibly retuned) cap; unknown vestiges empty out.
  if (item.sockets) {
    item.sockets = item.sockets
      .slice(0, Math.max(1, socketCap(base.category)))
      .map(v => (v && VESTIGES[v] ? v : null));
    if (item.sockets.length === 0) delete item.sockets;
  }
  bumpItemUidFloor(item.uid);
  if (item.uniqueId) item.uniqueChoices = resolveUniqueChoices(item, UNIQUES[item.uniqueId]);
  return item;
}

// ------------------------------------------------------------ validation ---

/** Stats minted at runtime by other registries (status families, conversion
 *  lanes) — absent from STAT_DEFS at module load yet perfectly valid. */
const GENERATED_STAT = /^(apply|damageVs|minionApply|popPower|dotLeech|convert|extraAs|addedMin|addedMax|proc|procPower|classSkill|sympathy|skillgrant)_/;

/** THE acceptance contract for stat names in the item pipeline: real
 *  STAT_DEFS entries, attribute ids, and the runtime-minted families above
 *  all count — EXCEPT forbidden Magic-Find / Drop-Quantity stats, which are
 *  strictly content-driven and barred from player gear. */
export function isKnownItemStat(stat: string): boolean {
  if (isForbiddenGearLootStat(stat)) return false;
  return !!STAT_DEFS[stat] || isAttributeId(stat) || GENERATED_STAT.test(stat);
}

let validated = false;

/** One-shot dev sweep: every data reference resolves, every tier's ranges
 *  match its lines. Console warnings only — bad data degrades, never throws. */
function ensureValidated(): void {
  if (validated) return;
  validated = true;
  const warn = (msg: string): void => { console.warn(`[items] ${msg}`); };
  // LOCAL lines fold arithmetically into the item's own stats — filters and
  // exotic kinds have no meaning there (and attributes are never item-own).
  const lintLocal = (owner: string, line: ModLineDef): void => {
    if (!line.local) return;
    if (line.kind !== 'flat' && line.kind !== 'increased' && line.kind !== 'more') {
      warn(`${owner}: local lines fold flat/increased/more only (got '${line.kind}')`);
    }
    if (line.when || line.unless || line.tags?.length || line.gauge || line.fromStat || line.linkTarget) {
      warn(`${owner}: local lines take no when/unless/tags/gauge/fromStat/linkTarget filters`);
    }
    if (isAttributeId(line.stat)) warn(`${owner}: attribute '${line.stat}' cannot be local`);
  };
  for (const a of ITEM_AFFIX_LIST) {
    for (const line of a.lines) {
      lintLocal(`affix '${a.id}'`, line);
      if (isAttributeId(line.stat)) {
        // Attribute grants route through Actor.setAttributes (recalcSeat
        // splits them out of the sheet) — FLAT adds points, INCREASED feeds
        // the percent phase. Other kinds have no meaning there.
        if (line.kind !== 'flat' && line.kind !== 'increased') {
          warn(`affix '${a.id}': attribute '${line.stat}' supports flat/increased lines only (got '${line.kind}')`);
        }
      } else if (!isKnownItemStat(line.stat)) {
        warn(`affix '${a.id}' references unknown stat '${line.stat}'`);
      }
    }
    for (const t of a.tiers) {
      if (t.ranges.length !== a.lines.length) {
        warn(`affix '${a.id}' tier ilvl ${t.ilvl}: ${t.ranges.length} ranges for ${a.lines.length} lines`);
      }
    }
  }
  for (const u of UNIQUE_LIST) {
    if (!ITEM_BASES[u.baseId]) warn(`unique '${u.id}' pinned to unknown base '${u.baseId}'`);
    for (const line of uniqueDefinitionLines(u)) {
      lintLocal(`unique '${u.id}'`, line);
      if (isAttributeId(line.stat)) {
        if (line.kind !== 'flat' && line.kind !== 'increased') {
          warn(`unique '${u.id}': attribute '${line.stat}' supports flat/increased lines only (got '${line.kind}')`);
        }
      } else if (!isKnownItemStat(line.stat)) {
        warn(`unique '${u.id}' references unknown stat '${line.stat}'`);
      }
    }
  }
  for (const b of Object.values(ITEM_BASES)) {
    for (const k of Object.keys(b.defense ?? {})) {
      if (!DEFENSE_KINDS[k]) warn(`base '${b.id}' uses unknown defense kind '${k}'`);
    }
    for (const line of b.implicits ?? []) lintLocal(`base '${b.id}' implicit`, line);
  }
}
