// ---------------------------------------------------------------------------
// LOOT TABLES — declarative, NESTABLE drop economics.
//
// A LootTableDef is a list of rolls; each roll draws `count` weighted entries.
// An entry mints an item (optionally constrained: category, exact base, forced
// rarity, rarity re-weights, ilvl bonus), delegates to the EXISTING gem drop,
// drops nothing, or recurses into ANOTHER TABLE — so "the warlord rolls the
// jewelry cache twice and one guaranteed rare" is pure data. Monsters opt in
// via MonsterDef.loot; everything else falls back to DROP_CFG defaults keyed
// off what the kill already knows (boss flag, elite rarity tier).
//
// The resolver returns RESULTS — the world decides what a result becomes
// (a ground drop today; a vendor shelf, chest fill, or quest reward feeds
// from the identical tables tomorrow).
// ---------------------------------------------------------------------------

import { rollMemoryEssenceTier, rollSpillPacket, type EssenceCost } from '../data/essences';
import { makeMemoryItem, type MemoryKind } from './memories';
import { LOOT_TABLES } from '../data/loottables';
import { MI_CFG } from '../data/infrequents';
import { VESTIGE_LIST } from '../data/vestiges';
import { pickThemedBase, rollItem } from './itemgen';
import type { ItemCategory, ItemInstance, ItemRarity } from './items';
import type { MonsterRarity } from './rarity';
import type { SkillTag } from './stats';

export type LootEntry =
  | { weight: number; kind: 'nothing' }
  /** Delegate to the existing skill/support gem droplet (world.dropGemAt). */
  /** A gem DROP through World.dropGemAt's whole policy (skill/support split,
   *  the killer's bias, the country's floor — and THE MEMORY LAW: it lands as
   *  a Memory of the table's provenance, LootCtx.sourceId, at
   *  GEM_DROP_CFG.memoryShare). A 'memory' entry below is the AUTHORED
   *  pouch instead — its own count/kind/source, no gem lane consulted. */
  | { weight: number; kind: 'gem' }
  | {
      weight: number; kind: 'item';
      category?: ItemCategory; baseId?: string;
      rarity?: ItemRarity;
      rarityWeights?: Partial<Record<ItemRarity, number>>;
      ilvlBonus?: number;
      /** Guarantee one affix from this FAMILY on the minted item (commons
       *  promote to magic; skipped where the base can't carry it) — the
       *  THEMED-CACHE lever. See RollItemOpts.withFamily. */
      withFamily?: string;
      /** Bind one affix from this FAMILY into the item's dedicated SEALED 7th slot. */
      withSealedFamily?: string;
      /** Content Roll Potency bonus added onto the table & context potency. */
      potencyBonus?: number;
    }
  | { weight: number; kind: 'unique'; uniqueId?: string; category?: ItemCategory; ilvlBonus?: number; potencyBonus?: number }
  /** A VESTIGE bundle (id omitted = weighted pick from the registry). */
  | { weight: number; kind: 'vestige'; id?: string; count?: number | [number, number] }
  | { weight: number; kind: 'memory'; memoryKind?: MemoryKind; sourceId?: string; count?: number | [number, number] }
  | { weight: number; kind: 'memoryEssence'; count: number | [number, number] }
  | { weight: number; kind: 'essence'; mul?: number }
  | { weight: number; kind: 'orb'; orb?: 'life' | 'mana' }
  | { weight: number; kind: 'table'; table: string };

export interface LootRoll {
  /** Draws per roll — fixed, or an inclusive [min,max]. */
  count: number | [number, number];
  entries: LootEntry[];
}

export interface LootTableDef {
  id: string;
  /** Innate Content Roll Potency of this table tier (bosses, hoards, caches). */
  potency?: number;
  rolls: LootRoll[];
}

export type LootResult =
  | { kind: 'item'; item: ItemInstance }
  | { kind: 'gem' }
  | { kind: 'vestige'; id: string; count: number }
  | { kind: 'memoryEssence'; tier: number; count: number }
  | { kind: 'essence'; gain: EssenceCost }
  | { kind: 'orb'; orb: 'life' | 'mana' };

export interface LootCtx {
  ilvl: number;
  /** Provenance sealed into Memory units; never invents a monster reward. */
  sourceId?: string;
  rng?: () => number;
  /** MONSTER INFREQUENT theme of the source kill (data/infrequents.ts):
   *  unconstrained item pulls may swap into the theme's base pool at
   *  MI_CFG.chance — through every nested table. */
  miTheme?: string;
  /** Content Roll Potency earned from peril tier, elite rarity, rich ground,
   *  surges, and altars — elevates affix tiers & roll percentiles across every
   *  dropped rarity without cannibalizing Commons or Magics. */
  potency?: number;
}

/** The kill-path levers (world.rollDrops reads these — never literals there).
 *  Tuned SCARCE on purpose: a drop that happens less often reads as a find,
 *  not as noise — rarity of the EVENT is the cheapest quality multiplier. */
export const DROP_CFG = {
  /** Baseline chance a credited kill rolls the gear table at all. */
  killItemChance: 0.035,
  killTable: 'world_gear',
  bossTable: 'boss_gear',
  /** Baseline chance a credited kill drops a GEM (skill/support), and the
   *  guaranteed gem count on bosses — the old world.ts literals, now levers.
   *  Runs LEAN by doctrine: the guaranteed paths (bosses, elite tiers,
   *  event payouts, the vendor shelf) are where gems arrive ON PURPOSE —
   *  the kill trickle just keeps the floor alive between them. */
  killGemChance: 0.045,
  bossGemDrops: 2,
  /** Baseline chance a credited kill sheds a VESTIGE (socket material). */
  vestigeChance: 0.04,
  /** Bonus gear rolls by ELITE tier — the item-side mirror of RarityDef.drops. */
  eliteBonusItemRolls: { normal: 0, magic: 0, rare: 1, champion: 1, crowned: 2 } as Record<MonsterRarity, number>,
  /** Crowned leaders promote their bonus rolls onto the apex table. */
  eliteBonusTable: { normal: 'world_gear', magic: 'world_gear', rare: 'world_gear', champion: 'world_gear', crowned: 'crowned_gear' } as Record<MonsterRarity, string>,
  /** Innate Content Roll Potency contributed by enemy elite rarity & bosses. */
  elitePotency: { normal: 0, magic: 0.25, rare: 0.65, champion: 1.10, crowned: 1.75 } as Record<MonsterRarity, number>,
  bossPotency: 1.25,
  /** Roll Potency gained per +1.0 of Rich Ground (`zone.bounty` above 1.0). */
  potencyFromBounty: 0.45,
  /** Roll Potency gained per +1.0 of World Event Severity above 1.0. */
  potencyFromSeverity: 0.60,
  /** Dynamic Roll Potency contributed by opt-in, escalating world mechanics
   *  (Fractures, Breaches/Extractions, Abyssal Descents, off-graph Realms,
   *  commissioned Bounty Marks, and named Event Apex foes). */
  eventPotency: {
    fractureBase: 0.45,
    fracturePerChasm: 0.15,
    fractureDivertedBonus: 0.30,
    fractureRiftBase: 0.90,
    encounterScaleRate: 0.35,
    encounterEscalationBonus: 0.45,
    descentPerDepth: 0.12,
    descentMax: 1.60,
    realmBase: 0.75,
    realmRewardSlope: 0.25,
    bountyMarkBonus: 0.40,
    eventApexBonus: 0.55,
  },
  /** Nesting rope — a cyclic table chain stops, never hangs a kill burst. */
  maxTableDepth: 8,
};

/** GEM drop-policy levers (skills + supports; gear has its own ladder). */
export const GEM_DROP_CFG = {
  /** Global tag→weight multipliers over every gem's drop weight —
   *  {summon: 0.5} halves every summon gem's frequency without touching a
   *  single def. Empty = neutral (per-def weights alone decide). */
  tagWeights: {} as Partial<Record<SkillTag, number>>,
  /** Weight multiplier when a gem shares a tag with the killer's gemBias
   *  (MonsterDef.gemBias — the shaman drops caster gems rule). */
  biasMult: 2.5,
  /** Skill-vs-support split of the generic gem droplet (world.dropGemAt):
   *  this fraction lands as a SKILL gem, the rest as a support. */
  skillShare: 0.4,
  /** THE MEMORY LAW (2026-09-12, her ruling; skill-items §4 lane 3 re-ruled):
   *  the share of EVERY gem DROP — every World.dropGemAt mint: the kill
   *  trickle, per-def counts, boss guarantees, elite spills, loot-table
   *  'gem' payouts, event/objective/breakable payouts, quest pay, the
   *  Bonewright's built spoils — that arrives as a MEMORY unit of its
   *  provenance instead of the bare gem. 1 = the law whole (a gem DROPS as
   *  a stone; it arrives NAMED only where it is OFFERED — the counter, the
   *  board, the class kit, the recall itself). 0 = the pre-law world. The
   *  form is read OFF THE SEALED SEED (engine/memories.ts memoryFormOf — a
   *  hash-derived uniform, zero global draws), so the seeded sim is
   *  byte-identical whatever this says, at every lane (THE STREAM LAW,
   *  probe-pinned). A PINNED drop (a fixed exact spoil) obeys the same
   *  dial: memory → the promise rides the unit; bare → the exact gem. */
  memoryShare: 1,
  /** THE TRUED CUT's drop split (skill-items M3, §4 lane 2): the share of
   *  the MEMORY form that mints a PREFORMED Memory instead of a Rough one —
   *  the banner pouch should read as a FIND, so it rides well below half.
   *  Read off the sealed seed too (memoryKindForSeed): given a memory,
   *  P(preformed) = this dial, and the global stream never moves. An
   *  explicit kind at the call site (an authored pouch lane) wins; a pinned
   *  promise always rides ROUGH (the facet law never binds a promise). */
  preformedShare: 0.16,
  /** THE FRESH-FIND LEAN — the catalog-agency lever. A gem the party
   *  already CARRIES (any seat: bag, bar, or socketed) rolls at this
   *  fraction of its weight, so a growing catalog keeps surfacing gems
   *  you DON'T own — new play over the fifth copy of the same stone.
   *  Duplicates still drop (second copies have builds), just seldom.
   *  Applies to every pickGem consumer: kill drops AND the vendor shelf
   *  (Brandt leans fresh too — browsing him is deterministic catalog
   *  access). 1 = off. */
  carriedMult: 0.25,
  // (The deep-zone preLevel roll retired with M-ECON: gems always drop at
  // level 1 — leveling is the Ability Essence economy's job.)
  /** THE GEM FLOOR's lean (GEM_FLOORS — THE SCALD KIT K2): a gem the
   *  CURRENT zone's country floors into the pool rolls at this multiple of
   *  its weight while you stand there — "deep zones advertise themselves by
   *  what falls there". 1 = floored gems drop at their plain weight. */
  floorMult: 2,
};

// --- THE GEM FLOOR (THE SCALD KIT K2 — charter §4 "found in the country,
// owned everywhere") ---------------------------------------------------------
// A country may FLOOR gems into the kill-path drop pool of its own ground:
// while the player stands in a zone whose tileset a floor row names, the
// row's skill/support gems drop THERE even before the account has unlocked
// them (the account-wide pool — isSkillUnlockedForDrop — stays the law
// everywhere else, and the vendor shelf / the standing order's odds never
// read a floor: only the mint path does, World.dropGemAt → rollSkillGem).
// The NO-LOCK LAW's acquisition half: found in the scald, then everywhere
// once the ledger opens the pool. Registry, never literals: a new country's
// floor is one registerGemFloor row in its own data leaf.
export interface GemFloorDef {
  id: string;
  /** TilesetDef ids whose zones floor these gems. */
  tilesets: readonly string[];
  skills?: readonly string[];
  supports?: readonly string[];
}
export const GEM_FLOORS: Record<string, GemFloorDef> = {};
export function registerGemFloor(def: GemFloorDef): void {
  GEM_FLOORS[def.id] = def;
  gemFloorCache.clear();
}
/** The floor standing on a tileset — every row naming it, merged. Cached
 *  per tileset id (rebuilt when a row registers); empty sets for unfloored
 *  ground, so the hot drop path pays one Map read. */
export interface GemFloor { skills: ReadonlySet<string>; supports: ReadonlySet<string> }
const EMPTY_FLOOR: GemFloor = { skills: new Set(), supports: new Set() };
const gemFloorCache = new Map<string, GemFloor>();
export function gemFloorFor(tilesetId: string | undefined): GemFloor {
  if (!tilesetId) return EMPTY_FLOOR;
  let f = gemFloorCache.get(tilesetId);
  if (f) return f;
  const skills = new Set<string>(), supports = new Set<string>();
  for (const row of Object.values(GEM_FLOORS)) {
    if (!row.tilesets.includes(tilesetId)) continue;
    for (const id of row.skills ?? []) skills.add(id);
    for (const id of row.supports ?? []) supports.add(id);
  }
  f = skills.size || supports.size ? { skills, supports } : EMPTY_FLOOR;
  gemFloorCache.set(tilesetId, f);
  return f;
}

/** Weighted vestige pick from the registry — the kill path and every
 *  loot table share the one distribution. */
export function rollVestigeId(rng: () => number = Math.random): string | null {
  let total = 0;
  for (const v of VESTIGE_LIST) total += v.weight;
  if (total <= 0) return null;
  let r = rng() * total;
  for (const v of VESTIGE_LIST) {
    r -= v.weight;
    if (r <= 0) return v.id;
  }
  return VESTIGE_LIST[VESTIGE_LIST.length - 1]?.id ?? null;
}

const warned = new Set<string>();
function warnOnce(key: string, msg: string): void {
  if (warned.has(key)) return;
  warned.add(key);
  console.warn(`[loot] ${msg}`);
}

function drawCount(count: number | [number, number], rng: () => number): number {
  if (typeof count === 'number') return count;
  const [lo, hi] = count;
  return lo + Math.floor(rng() * (hi - lo + 1));
}

function pickEntry(entries: readonly LootEntry[], rng: () => number): LootEntry | null {
  let total = 0;
  for (const e of entries) total += Math.max(0, e.weight);
  if (total <= 0) return null;
  let r = rng() * total;
  for (const e of entries) {
    r -= Math.max(0, e.weight);
    if (r <= 0) return e;
  }
  return entries[entries.length - 1] ?? null;
}

function resolveEntry(entry: LootEntry, ctx: LootCtx, depth: number, out: LootResult[]): void {
  const rng = ctx.rng ?? Math.random;
  switch (entry.kind) {
    case 'nothing':
      return;
    case 'gem':
      out.push({ kind: 'gem' });
      return;
    case 'memory': {
      const units = Array.from({ length: Math.max(0, drawCount(entry.count ?? 1, rng)) },
        () => ({ d: entry.sourceId ?? ctx.sourceId ?? 'found', s: (rng() * 4294967296) >>> 0 }));
      if (units.length) out.push({ kind: 'item', item: makeMemoryItem(entry.memoryKind ?? 'rough', units) });
      return;
    }
    case 'memoryEssence': {
      const tier = rollMemoryEssenceTier(ctx.ilvl, rng);
      if (tier !== null) out.push({ kind: 'memoryEssence', tier, count: drawCount(entry.count, rng) });
      return;
    }
    case 'essence':
      out.push({ kind: 'essence', gain: rollSpillPacket(ctx.ilvl, { mul: entry.mul }, rng) });
      return;
    case 'orb':
      out.push({ kind: 'orb', orb: entry.orb ?? (rng() < 0.5 ? 'life' : 'mana') });
      return;
    case 'item': {
      // An UNCONSTRAINED pull from a themed kill may become an infrequent —
      // same rarity pipeline, themed base pool (exclusive implicit + lines).
      let baseId = entry.baseId;
      if (!baseId && !entry.category && ctx.miTheme && rng() < MI_CFG.chance) {
        baseId = pickThemedBase(ctx.miTheme, ctx.ilvl + (entry.ilvlBonus ?? 0), rng) ?? undefined;
      }
      const potency = Math.max(0, (ctx.potency ?? 0) + (entry.potencyBonus ?? 0));
      const item = rollItem({
        ilvl: ctx.ilvl + (entry.ilvlBonus ?? 0), rng,
        category: entry.category, baseId,
        rarity: entry.rarity, rarityWeights: entry.rarityWeights,
        ...(entry.withFamily !== undefined ? { withFamily: entry.withFamily } : {}),
        ...(entry.withSealedFamily !== undefined ? { withSealedFamily: entry.withSealedFamily } : {}),
        ...(potency > 0 ? { potency } : {}),
      });
      if (item) out.push({ kind: 'item', item });
      return;
    }
    case 'unique': {
      const potency = Math.max(0, (ctx.potency ?? 0) + (entry.potencyBonus ?? 0));
      const item = rollItem({
        ilvl: ctx.ilvl + (entry.ilvlBonus ?? 0), rng,
        rarity: 'unique', uniqueId: entry.uniqueId, category: entry.category,
        ...(potency > 0 ? { potency } : {}),
      });
      if (item) out.push({ kind: 'item', item });
      return;
    }
    case 'vestige': {
      const vid = entry.id ?? rollVestigeId(rng);
      if (vid) out.push({ kind: 'vestige', id: vid, count: drawCount(entry.count ?? 1, rng) });
      return;
    }
    case 'table':
      resolveInto(entry.table, ctx, depth + 1, out);
      return;
  }
}

function resolveInto(tableId: string, ctx: LootCtx, depth: number, out: LootResult[]): void {
  if (depth > DROP_CFG.maxTableDepth) {
    warnOnce(`depth:${tableId}`, `table '${tableId}' exceeds nesting depth ${DROP_CFG.maxTableDepth} (cycle?)`);
    return;
  }
  const table = LOOT_TABLES[tableId];
  if (!table) {
    warnOnce(`missing:${tableId}`, `unknown loot table '${tableId}'`);
    return;
  }
  const nextCtx = table.potency
    ? { ...ctx, potency: (ctx.potency ?? 0) + table.potency }
    : ctx;
  const rng = nextCtx.rng ?? Math.random;
  for (const roll of table.rolls) {
    const n = drawCount(roll.count, rng);
    for (let i = 0; i < n; i++) {
      const entry = pickEntry(roll.entries, rng);
      if (entry) resolveEntry(entry, nextCtx, depth, out);
    }
  }
}

/** Resolve a table into concrete results (empty for unknown ids — warned). */
export function resolveLootTable(tableId: string, ctx: LootCtx): LootResult[] {
  const out: LootResult[] = [];
  resolveInto(tableId, ctx, 0, out);
  return out;
}
