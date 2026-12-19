// ---------------------------------------------------------------------------
// ITEM SCHEMA — the foundational gear layer: bases, tiers, rarities, affixes.
//
// Everything here is OPEN DATA composed by one shared generator (itemgen.ts):
// base items, affixes, and uniques are plain registry entries; the engine
// rolls, compiles, and describes them through the same layered stat system
// (StatSheet sources) that passives, buffs, and monster rarities already use.
// An item is therefore never bespoke code — it is a bundle of Modifiers with
// provenance, and every existing seam (tags, conditions, links, gauges, the
// generated apply_<status> families) is an item seam for free.
//
// The four-rarity contract — each rarity is DISTINCT, not just "more affixes":
//  · COMMON (white)  — the BASE-STAT game. Whites roll their base defenses in
//    the WIDEST window (baseRollRange.common), and only whites can be SUPERIOR
//    (an implicit that extends the window further). A perfect superior white
//    out-armors any yellow's base — whites stay worth looking at forever.
//  · MAGIC (blue)    — one prefix + one suffix, but blues alone may roll the
//    EXQUISITE tier of an affix family (AffixTierDef.magicOnly): the highest
//    roll in the game, unrollable on rares — the D2 rule that keeps a blue
//    "+25% move speed boots" chase alive at every stage.
//  · RARE (yellow)   — up to 3 prefixes + 3 suffixes. Tier selection is
//    weighted by item level (rare.tierBias): a deep-zone rare leans toward
//    the top of the eligible pool instead of rolling floor trash.
//  · UNIQUE (orange) — a UniqueDef pinned to a BASE family. Because bases
//    resolve their tier from the drop's item level, the unique's line ranges
//    SCALE with the tier it dropped at (tierScale) — a "leveling unique"
//    found again at depth is simply a bigger one.
//
// The HOMOGENIZED TIER LADDER: base families do not hand-author per-tier
// stats. One global break table (tierBreaks) maps item level → tier, and a
// budget formula (defense + slotBudget) prices each slot's defense mix from
// its DefenseKind weights. New defense kinds, slots, or whole categories are
// registry rows, not engine edits.
//
// LOCAL vs GLOBAL — the two SCOPES a mod line can have:
//  · GLOBAL (default) — the line joins the wearer's stat sheet like any
//    passive: "10% increased Energy Shield" scales your whole pool.
//  · LOCAL (ModLineDef.local) — the line modifies THIS ITEM's own stats
//    before they ever reach the sheet: (base + Σlocal flat)·(1 + Σlocal
//    increased)·Π(1 + local more), folded by itemgen and shown already
//    applied in the defense header. Local lines display with the
//    ITEM_CFG.localLineSuffix (" on this item") so the two scopes are
//    distinguishable at a glance, and local values run several times
//    hotter than their global cousins BECAUSE they scale one item.
//    Any line anywhere can be local — affixes, implicits, unique lines —
//    and the fold is stat-agnostic: today it rides base defenses; the day
//    weapon bases seed their own damage/crit, "% increased crit chance on
//    this item" folds through the same seam.
//
// This file is the SCHEMA + CONFIG only (no data imports — data files import
// types from here, itemgen.ts composes both; same layering as skills.ts).
// ---------------------------------------------------------------------------

import { SKILL_RARITIES, SKILLGRANT_PREFIX, type SkillRarity } from './skills';
import type { MonsterRarity } from './rarity';
import { ATTRIBUTES, STAT_DEFS, type AttributeId, type ConditionId, type ModKind, type SkillTag } from './stats';
import { RECENT_CONDITION_LABELS } from './recency';
import { DERIVED_GAUGES } from './gauges';
import { chargeSingularLabel } from './charges';
import { STATUS_DEFS } from './status';
import { victimConditionLabel } from './victim';

// ------------------------------------------------------------- rarities ----

export type ItemRarity = 'common' | 'magic' | 'rare' | 'unique';

export interface ItemRarityDef {
  label: string;
  /** Shared with the skill-gem rarity palette — one visual language. */
  color: string;
}

export const ITEM_RARITIES: Record<ItemRarity, ItemRarityDef> = {
  common: { label: 'Common', color: SKILL_RARITIES.common.color },
  magic:  { label: 'Magic',  color: SKILL_RARITIES.magic.color },
  rare:   { label: 'Rare',   color: SKILL_RARITIES.rare.color },
  unique: { label: 'Unique', color: SKILL_RARITIES.legendary.color },
};

export const ITEM_RARITY_IDS = Object.keys(ITEM_RARITIES) as ItemRarity[];

/** THE NO-MAGIC-FIND CONSTITUTION: Item Rarity (Roll Potency) and Item Quantity
 *  (Drop Bounty) belong strictly to CONTENT (peril tiers, elites, bosses,
 *  surges, altars, delves) and may never appear on player gear, relics,
 *  vestiges, epitaphs, or passive nodes. */
const FORBIDDEN_GEAR_LOOT_STAT = /^(itemRarity|itemQuantity|magicFind|dropRarity|dropQuantity|lootPotency|lootBounty|goldFind)$/i;
export function isForbiddenGearLootStat(stat: string): boolean {
  return FORBIDDEN_GEAR_LOOT_STAT.test(stat);
}

// ------------------------------------------------------ slots & categories --

/** What KIND of thing an item is — drives slot compatibility, grid footprint
 *  defaults, affix gating (a category is always an implicit base tag), and
 *  defense budgeting. Weapon-side categories are registered NOW (future
 *  slated) so bases/affixes/uniques can target them the day they enable. */
export type ItemCategory =
  | 'helmet' | 'chest' | 'gloves' | 'boots' | 'legs' | 'belt'
  | 'amulet' | 'ring'
  | 'weapon' | 'offhand' | 'quiver'
  // THE RESIDENCE (skill-items charter M1): loose skill/support gems live in
  // the one bag as 1×1 wrapper items. No doll slot accepts 'gem' — a memory
  // is learned (rack seat) or socketed, never worn.
  | 'gem'
  // THE RELIQUARY (engine/containers.ts + data/containers.ts): relics —
  // charms, talismans, idols, effigies — are SLOTLESS gear: no doll slot
  // takes one; a relic speaks only from a seat in its container, and is
  // inert everywhere else. Carried through CONTAINER_CATEGORIES below.
  | 'relic';

/** One wearable slot on the doll. Two ring slots are two SLOTS accepting one
 *  CATEGORY — the registry, not code, decides how many of anything you wear.
 *  `enabled:false` slots exist in every pipeline (UI greys them, loot skips
 *  their categories) so flipping the flag is the whole launch. */
export interface EquipSlotDef {
  id: string;
  label: string;
  accepts: readonly ItemCategory[];
  enabled: boolean;
}

export const EQUIP_SLOTS: readonly EquipSlotDef[] = [
  { id: 'helmet', label: 'Helmet',     accepts: ['helmet'], enabled: true },
  { id: 'amulet', label: 'Amulet',     accepts: ['amulet'], enabled: true },
  { id: 'chest',  label: 'Chest',      accepts: ['chest'],  enabled: true },
  { id: 'gloves', label: 'Gloves',     accepts: ['gloves'], enabled: true },
  { id: 'belt',   label: 'Belt',       accepts: ['belt'],   enabled: true },
  { id: 'ring1',  label: 'Left Ring',  accepts: ['ring'],   enabled: true },
  { id: 'ring2',  label: 'Right Ring', accepts: ['ring'],   enabled: true },
  { id: 'legs',   label: 'Leggings',   accepts: ['legs'],   enabled: true },
  { id: 'boots',  label: 'Boots',      accepts: ['boots'],  enabled: true },
  // FUTURE SLATED — weapons & support-adjacent offhands ship as data later.
  { id: 'mainhand', label: 'Main Hand', accepts: ['weapon'], enabled: false },
  { id: 'offhand',  label: 'Off Hand',  accepts: ['offhand', 'quiver'], enabled: false },
];

export const SLOT_BY_ID: Record<string, EquipSlotDef> =
  Object.fromEntries(EQUIP_SLOTS.map(s => [s.id, s]));

/** The slots an item of this category can sit in (enabled ones first). */
export function slotsForCategory(cat: ItemCategory): EquipSlotDef[] {
  return EQUIP_SLOTS.filter(s => s.accepts.includes(cat) && s.enabled);
}

/** SLOTLESS CARRY (THE CONTAINER FABRIC — engine/containers.ts): the
 *  categories a registered CONTAINER accepts. A base whose category sits
 *  here is DROPPABLE and carriable with no doll slot at all — the relic's
 *  whole body is a seat in its case. Filled by registerContainer; read by
 *  the drop roller's droppable census and the bag sort's kind ladder. The
 *  schema leaf owns the set so itemgen never imports the container fabric
 *  (data registers into it; nothing cycles). */
export const CONTAINER_CATEGORIES = new Set<ItemCategory>();

/** Carriable at all — a doll slot takes the category, or a container does. */
export function isCarriableCategory(cat: ItemCategory): boolean {
  return slotsForCategory(cat).length > 0 || CONTAINER_CATEGORIES.has(cat);
}

// -------------------------------------------------------- defense kinds ----

/** A defense stat a base item can carry. `coeff` prices one point of budget
 *  in this stat (armor is the reference currency). Registering a new kind
 *  here (ward? phasing pools?) instantly makes it a valid base-item mix. */
export interface DefenseKindDef {
  stat: string;
  label: string;
  coeff: number;
}

export const DEFENSE_KINDS: Record<string, DefenseKindDef> = {
  armor:        { stat: 'armor',        label: 'Armor',         coeff: 1.0 },
  evasion:      { stat: 'evasion',      label: 'Evasion',       coeff: 1.0 },
  energyShield: { stat: 'energyShield', label: 'Energy Shield', coeff: 0.45 },
  // Exotic pools — priced conservatively; belts/special families use them.
  poise:        { stat: 'poise',        label: 'Poise',         coeff: 0.8 },
  endurance:    { stat: 'endurance',    label: 'Endurance',     coeff: 0.55 },
  insight:      { stat: 'insight',      label: 'Insight',       coeff: 0.55 },
};

/** stat → terse defense label ('Energy Shield') for item defense headers —
 *  the sheet's own labels say 'Maximum Energy Shield'; the header is curt. */
export const DEFENSE_LABEL_BY_STAT: Record<string, string> =
  Object.fromEntries(Object.values(DEFENSE_KINDS).map(k => [k.stat, k.label]));

// ----------------------------------------------------------- mod lines -----

/** One declarative stat line — the SHAPE of a Modifier without its value.
 *  Declarative (not a function) so instances serialize as pure rolls, the
 *  tooltip can self-describe any line, and a data patch retunes live items. */
export interface ModLineDef {
  stat: string;
  kind: ModKind;
  tags?: SkillTag[];
  when?: ConditionId;
  /** 'link' lines: gain `value` of fromStat as stat (single-hop rule). */
  fromStat?: string;
  gauge?: string;
  /** With `gauge`: THE GAUGE GATE (Modifier.gaugeAt) — the line applies at
   *  full value only while the gauge stands at or above this count. */
  gaugeAt?: number;
  /** kind 'link' only: 'flat' (default) or 'increased' (additive increased%). */
  linkTarget?: 'flat' | 'increased';
  /** Negated condition gate (Modifier.unless). */
  unless?: ConditionId;
  /** This line re-uses the FIRST line's roll (an all-res block moves as one). */
  sharedRoll?: boolean;
  /** LOCAL SCOPE: the line modifies THIS ITEM's own stats (folded into the
   *  defense header by itemgen) instead of the wearer's sheet. Displays with
   *  ITEM_CFG.localLineSuffix. Legal kinds: flat/increased/more of a plain
   *  stat — no when/tags/gauge/fromStat (the validator warns otherwise). */
  local?: boolean;
}

/** A mod line WITH its own range — implicits and unique lines. The range is
 *  the TIER-1 window; it grows by `tierScale` per base tier above 1 (default
 *  from ITEM_CFG), which is the entire "uniques scale with the base" rule. */
export interface RangedLineDef extends ModLineDef {
  range: [number, number];
  /** Fractional growth per tier above 1; 0 pins the line flat. */
  tierScale?: number;
  /** Tooltip override; '{v}' is replaced with the formatted value. */
  text?: string;
}

// ---------------------------------------------------------------- bases ----

/** One base-item FAMILY (e.g. "Jerkin" — the evasion chest). The family is
 *  tierless: the global ladder resolves tier from the drop's item level and
 *  the budget formula prices its defense mix — D2's normal/exceptional/elite
 *  progression without hand-authoring three copies of everything. */
export interface ItemBaseDef {
  id: string;
  /** Family display name; the resolved tier prepends ITEM_CFG.tierNames
   *  (or indexes namesByTier when the family brings its own ladder). */
  name: string;
  category: ItemCategory;
  /** Tetris footprint in bag cells. */
  w: number;
  h: number;
  /** Affix-gating tags (the category id is ALWAYS implied as a tag). */
  tags: string[];
  /** Defense mix as relative weights — {armor:1, evasion:1} splits the slot
   *  budget evenly. Omit for jewelry (implicit-driven, no defense budget). */
  defense?: Record<string, number>;
  /** AFFIX-THEME AFFINITY: theme → weight multiplier applied when rolling
   *  affixes onto THIS base ({caster: 2.5} makes caster-themed lines favor
   *  it). Bias, never a gate — gates stay with AffixDef.tags/excludeTags. */
  affinity?: Record<string, number>;
  /** Identity lines rolled at EVERY rarity (a Coral Ring is always life). */
  implicits?: RangedLineDef[];
  /** THE COMPLEXITY CLASS (the steady hand, walk 2 — her horizontal axis:
   *  intricacy, never strength): 1 plain · 2 fine · 3 ornate. Absent =
   *  DERIVED from what the base IS (defense-lane count for armour, the
   *  implicit count for jewelry — baseComplexityOf), so today's pure
   *  mixes read plain, the hybrid textures read fine, and the ornate
   *  class stands EMPTY until her exotic-base pass authors it (a fire-
   *  for-physical blade, a resistance-baseline plate) — the writ's high
   *  class and the masterwork trace lines turn on that day, by data. */
  complexity?: number;
  /** Optional per-tier display names replacing the generic tier prefixes. */
  namesByTier?: string[];
  /** Weight within its category's drop pool (0 = never drops naturally). */
  dropWeight: number;
  /** The family doesn't exist below this item level (deep-world exclusives). */
  minIlvl?: number;
  /** THE RARITY FLOOR: a family that never drops BELOW this rarity — the
   *  drop roller PROMOTES a lower roll (a relic with no lines is nothing,
   *  so relics floor at magic; the withFamily common→magic promotion is
   *  the same shape). Uniques stand outside the ladder as ever. */
  minRarity?: ItemRarity;
  /** THE AFFIX CAP: this family's OWN ceiling on rolled prefixes/suffixes,
   *  applied UNDER the rarity's caps (ITEM_CFG.affixSlots) — footprint
   *  prices power: a 1×1 charm carries one line each way however rare, an
   *  effigy the rarity's full six. Absent = the rarity's caps alone. */
  affixCap?: Partial<Record<AffixKind, number>>;
  /** THE POOL LAW: 'open' (default) lets every family whose tag gate
   *  passes roll here — INCLUDING untagged catch-all families (attributes,
   *  resists); 'explicit' admits only families that NAME one of this base's
   *  tags, so a base with its own register (relics) rolls its register and
   *  nothing else. The gate itself is never bent — this only decides what
   *  an absent gate means for this base. */
  affixPool?: 'open' | 'explicit';
}

// --------------------------------------------------------------- affixes ---

export type AffixKind = 'prefix' | 'suffix';

/** One rollable tier of an affix family, BEST-FIRST in AffixDef.tiers.
 *  `magicOnly` marks the EXQUISITE tier — rollable only while the item is
 *  MAGIC, the rule that keeps blues chase-worthy forever. */
export interface AffixTierDef {
  /** Minimum item level for this tier to enter the pool. */
  ilvl: number;
  /** [min,max] per affix line (index-matched with AffixDef.lines). */
  ranges: [number, number][];
  weight: number;
  magicOnly?: boolean;
}

export interface AffixDef {
  id: string;
  kind: AffixKind;
  /** Mod-group: one item never carries two affixes of the same family. */
  family: string;
  /** Name particles for magic items, tier-indexed best-first (falls back to
   *  the last entry) — prefixes prepend ("Vigorous X"), suffixes append
   *  ("X of the Zephyr"). */
  names: string[];
  /** The stat line shapes; each tier supplies index-matched ranges. */
  lines: ModLineDef[];
  tiers: AffixTierDef[];
  /** Family weight in the roll pool. */
  weight: number;
  /** Rolls only on bases sharing ≥1 tag (undefined = everything). */
  tags?: string[];
  /** Never rolls on bases carrying any of these tags. */
  excludeTags?: string[];
  /** THEME tags ('caster', 'martial', 'summoner', …) — open strings that
   *  meet ItemBaseDef.affinity multipliers. A themed family rolls more
   *  often where the base leans its way; themeless families are neutral. */
  themes?: string[];
}

// --------------------------------------------------------------- uniques ---

/** A pinned legend on a specific base family. Lines are RangedLineDefs, so a
 *  unique can carry conditions, tag filters, links, gauges — any Modifier the
 *  engine understands — and its ranges scale with the tier it dropped at. */
export interface UniqueDef {
  id: string;
  name: string;
  baseId: string;
  lines: RangedLineDef[];
  /** Independently rolled, persistent families of alternative modifier lines. */
  choices?: import('./itemchoices').UniqueChoiceGroup[];
  flavor?: string;
  /** Weight among the uniques of the same base (boss tables can force ids). */
  weight: number;
  /** Never drops below this item level. */
  minIlvl?: number;
  /** Maximum copies of this identity seated in one container. Omit for no
   * limit. Rolled choices and instance names never change the identity. */
  maxPerContainer?: number;
}

// -------------------------------------------------------------- instance ---

/** One rolled affix on an instance: which family, which tier, and the 0..1
 *  roll per line. Values are DERIVED (never stored) so a data rebalance
 *  retunes every existing item and saves stay tiny. */
export interface AffixRollState {
  id: string;
  tier: number;
  rolls: number[];
  /** Player-crafted line (the bench, not the drop): capped per item by
   *  CRAFT_CFG.maxCraftedAffixes, excluded from salvage lore, tagged in
   *  tooltips. Sits OUTSIDE the rarity's natural prefix/suffix caps — a
   *  white with one crafted line is the promised customizable base. */
  crafted?: boolean;
  /** ORACLE-LOCKED: this line has been communed over (rerolled) once and is
   *  sealed — the stone answers each question only once. */
  locked?: boolean;
  /** SEALED 7TH-SLOT AFFIX (Glyph-of-Despair / Experimental weave): bound into
   *  the item's dedicated sealed slot (capped by ITEM_CFG.sealing.maxSealedAffixes).
   *  Sits OUTSIDE the rarity's natural prefix/suffix caps — a Rare can hold
   *  3 prefixes + 3 suffixes + 1 sealed affix (7 total) — and cannot be
   *  rerolled or unsealed once bound. */
  sealed?: boolean;
  /** DROP-ONLY EXALTED (T0) AFFIX: a natural pinnacle-tier roll whose
   *  continuous stat ranges are amplified by ITEM_CFG.exalted.rangeLift
   *  beyond craftable T1 ceilings. Never minted by bench crafting. */
  exalted?: boolean;
}

// ---------------------------------------------------------------- gems -----
// THE RESIDENCE (skill-items charter M1, docs/design/skill-items.md §1): a
// loose gem is a 1×1 ItemInstance whose `gem` field carries the whole
// progression truth in SAVED form — the SavedSkill/SavedSocket idiom from
// meta/character.ts — so the wrapper keeps ItemInstance's pure-JSON law and
// saves/wire/corpse all ride the standing gear lanes verbatim. Learning
// rebuilds the live SkillInstance (engine/gemitems.ts is the one pack/unpack
// seam); THE KEEPER'S MARK lives on the WRAPPER (ItemInstance.locked) while
// loose and transfers to the instance at learn — one lock, one truth.

/** One socketed support riding a loose skill gem's cargo. */
export interface GemSocketRow {
  supportId: string; level: number; locked?: boolean;
  /** THE CUT (the support base — engine/supportbase.ts): a chassis gem's
   *  rolled rows, fixed at the vein; rides every serialization verbatim. */
  rolled?: Record<string, string>;
}

export interface SkillGemPayload {
  /** Legendary empowerment investment, independent of normal skill level. */
  empowermentRank?: number;
  replenishmentPaused?: true;
  kind: 'skill';
  skillId: string;
  level: number;
  rarity: SkillRarity;
  sockets: (GemSocketRow | null)[];
  /** GRANTED (reacquired class starter — worthless wherever value mints). */
  granted?: boolean;
  /** THE GRIMOIRE: attuned bestiary form (validated on rebuild). */
  attunedForm?: string;
  /** THE SKILL-MODE TREES: spent node ids (validated at learn). */
  treeNodes?: string[];
}

export interface SupportGemPayload {
  kind: 'support';
  supportId: string;
  level: number;
  /** THE CUT (the support base): fixed at the vein, read in the bag. */
  rolled?: Record<string, string>;
}

export type GemPayload = SkillGemPayload | SupportGemPayload;

/** THE PROMISE (THE MEMORY LAW, 2026-09-12): a Memory unit sealed around the
 *  EXACT gem a fixed spoil would have dropped — the Bonewright's built part,
 *  any boss's named spoil. The recall mints it verbatim (the pinned level and
 *  rarity, else level 1 and the seeded rarity) while the registry still knows
 *  the id; a vanished id falls to the wild cut, never a silent nothing. */
export interface MemoryPin {
  k: 'skill' | 'support';
  id: string;
  /** The promised rarity (skills only) — absent = the seeded cut's own roll. */
  r?: SkillRarity;
  /** The promised level — absent = 1 (DROP-AT-1). */
  l?: number;
  /** Unlabelled silent promise ("Show, Don't Tell"): stacks with ordinary `d`
   *  units and omits the `sealed to` spoiler chip until recalled. */
  u?: true;
}

/** THE STONE (skill-items M2): one Memory unit — THE EVENT FACTS and NOTHING
 *  else (THE LIVE-REGISTRY MANDATE: everything derivable re-derives at recall
 *  time from the standing registries, so an unlock-package edit flows through
 *  with zero data churn). A unit stores only what the DROP EVENT alone knew:
 *  `d` the dropper's def id (or a registered provenance word — 'found',
 *  'chest', 'quest', the vendor's 'traded'), `s` the foreordained seed, and
 *  — under THE MEMORY LAW — three optional event facts no registry could
 *  recover later: `e` the dropper's rolled ELITE tier (the def can't say
 *  what the body rolled; MEMORY_CFG.tierRarityLean reads it), `t` the
 *  TILESET the unit fell on where that country FLOORS gems (THE GROUND: the
 *  recall reads that floor, so "found in the scald" survives the memory
 *  form), `g` THE PROMISE (a pinned exact grant). Compact keys on purpose —
 *  a pouch may hold hundreds and rides saves/wire whole. */
export interface RoughMemoryUnit {
  d: string;
  s: number;
  e?: MonsterRarity;
  t?: string;
  g?: MemoryPin;
  /** Purchased memories retain their counter's rarity ceiling through recall. */
  ceiling?: SkillRarity;
  /** Monotonic per-run acquisition sequence (`0` = pre-existing before goal arming). */
  q?: number;
}

/** A live item — PURE JSON (ids + numbers only), which makes it the save
 *  shape, the corpse shape, and the wire shape all at once. */
export interface ItemInstance {
  /** Account-owned Relic identity; never exported to bag, trade or corpse. */
  relicKey?: string;
  /** Protected quest cargo. Only its owning quest's return leg consumes it. */
  questId?: string;
  uid: number;
  baseId: string;
  ilvl: number;
  /** Base tier resolved at mint from ilvl (tierForIlvl) — frozen thereafter. */
  tier: number;
  rarity: ItemRarity;
  name: string;
  /** 0..1 across this rarity's base-defense window (commons roll widest). */
  baseRoll: number;
  /** SUPERIOR (common-only): 0..1 across the superior extension window. */
  superior?: number;
  /** 0..1 per base implicit line. */
  implicitRolls: number[];
  affixes: AffixRollState[];
  uniqueId?: string;
  /** 0..1 per unique line (present iff uniqueId). */
  uniqueRolls?: number[];
  uniqueChoices?: Record<string, import('./itemchoices').UniqueChoiceRoll>;
  /** THE RESIDENCE ON THE ITEM (THE LEGEND FABRIC — skillgrant_<id>): the
   *  socketed supports + tree picks of every skill THIS item grants, keyed
   *  by skill id — written back by World.recalcSeat from the live granted
   *  instance (every socket/tree mutation recalcs), read when the instance
   *  is minted afresh (equip, load, the wire). Pure JSON like every field
   *  here; a skill or support that left the registry drops tolerantly. */
  grantState?: Record<string, GrantedSkillState>;
  /** SOCKETS: one entry per socket — a VESTIGE id, or null while empty.
   *  Rolled at mint (whites richest: ITEM_CFG.sockets) or chiseled at the
   *  bench (craftedSockets tracks those against the crafted-slot budget).
   *  Vestige effects and EPITAPH activation both derive from this array —
   *  no other socket state exists anywhere. */
  sockets?: (string | null)[];
  /** How many of the sockets were BENCH-ADDED — they share the one
   *  crafted-slot budget with crafted affixes (you chisel OR you inscribe,
   *  not both, unless the Vault sells you a second slot). */
  craftedSockets?: number;
  /** Bag grid position while carried (absent when equipped / on the ground). */
  x?: number;
  y?: number;
  /** THE KEEPER'S MARK (salvageLock intent): a locked piece refuses the
   *  breaker's hammer on BOTH lanes and every salvageBulk sweep passes it
   *  by. Rides the instance verbatim through saves and the co-op wire. */
  locked?: boolean;
  /** THE RESIDENCE (skill-items M1): a loose gem's cargo. Present exactly on
   *  the skill_gem/support_gem wrapper bases; pure JSON like everything else
   *  here. engine/gemitems.ts is the one pack/unpack/validate seam. */
  gem?: GemPayload;
  /** THE STONE (skill-items M2/M3): a Memory pouch's units, append-ordered
   *  (the array IS the count — the ONE stacking family; gems never stack).
   *  Present exactly on the MEMORY_KINDS bases ('rough_memory' /
   *  'preformed_memory'); engine/memories.ts is the seam. Mutations
   *  REPLACE the array (snapshot-alias safety). */
  mem?: RoughMemoryUnit[];
  /** THE SMITH'S WRIT (the steady hand — docs/design/steady-hand.md): a
   *  bounty-paid craft credit. Present exactly on the 'smith_writ' base;
   *  redeemed at Brandt's Forge face by TRACING the piece — the writ is
   *  consumed only at the verdict's mint (atomic; an aborted trace keeps
   *  it). COMPLEXITY is the named class (walk 2 — a pre-walk-2 writ's
   *  `tier` folds in tolerantly at every read). Never stacks; 1×1 by its
   *  base's own grid. */
  writ?: { category: ItemCategory; complexity: number };
}

/** One granted skill's persisted residence (ItemInstance.grantState): the
 *  saved-socket rows (meta/character.ts's SavedSocket shape, spelled here
 *  so the engine owns it) and the skill-mode tree picks. Level is NEVER
 *  stored — it is the grant stat's fold. */
export interface GrantedSkillState {
  sockets: ({ supportId: string; level: number; locked?: boolean; rolled?: Record<string, string> } | null)[];
  treeNodes?: string[];
}

/** THE COMPLEXITY READ (the steady hand): a base's class — authored, or
 *  derived from its own intricacy (defense lanes, then implicits), clamped
 *  to the three named classes. */
export function baseComplexityOf(base: ItemBaseDef): number {
  if (base.complexity !== undefined) return Math.max(1, Math.min(3, Math.floor(base.complexity)));
  const lanes = base.defense ? Object.keys(base.defense).length : 0;
  const derived = lanes > 0 ? lanes : (base.implicits?.length ?? 1);
  return Math.max(1, Math.min(3, derived));
}

// ---------------------------------------------------------------- config ---

/** Every tunable in the item economy, in one place. No literal in the
 *  generator or the UI — retuning the game IS editing this object. */
export const ITEM_CFG = {
  /** ilvl thresholds for base tiers T1.. — also each tier's level requirement. */
  tierBreaks: [1, 5, 9, 13, 17, 21],
  /** Generic tier display prefixes (families may override via namesByTier). */
  tierNames: ['', 'Fine ', 'Grand ', 'Exalted ', 'Mythic ', 'Primeval '],

  /** Defense budget: (base + perIlvl·ilvl) · (1 + tierBonus·(tier−1)) · slot. */
  defense: { base: 16, perIlvl: 5, tierBonus: 0.3 },
  slotBudget: {
    helmet: 0.65, chest: 1.0, gloves: 0.5, boots: 0.5, legs: 0.8, belt: 0.4,
  } as Partial<Record<ItemCategory, number>>,

  /** Base-defense roll window per rarity — COMMONS ROLL WIDEST (their game). */
  baseRollRange: { common: 0.15, magic: 0.05, rare: 0.05, unique: 0.05 } as Record<ItemRarity, number>,
  /** Superior implicit (commons only): chance, and the extended window top. */
  superior: { chance: 0.18, max: 0.25 },

  /** Affix capacity per rarity. */
  affixSlots: {
    common: { prefixes: 0, suffixes: 0 },
    magic:  { prefixes: 1, suffixes: 1 },
    rare:   { prefixes: 3, suffixes: 3 },
    unique: { prefixes: 0, suffixes: 0 },
  } as Record<ItemRarity, { prefixes: number; suffixes: number }>,

  /** Magic rolls: chance the blue takes BOTH slots; weight multiplier pulling
   *  its tier pick toward the exquisite tier when one is eligible; and the
   *  OVERROLL — the low-level lottery. A magic item may roll an affix tier
   *  ABOVE its item-level gate: up to maxSteps tiers past the cutoff, each
   *  further step's weight multiplied by stepDecay. Blues are therefore
   *  worth a look at EVERY depth — early ones can outroll their level, and
   *  at depth the EXQUISITE tier (its own gate; excluded from overroll
   *  unless canReachExquisite flips) remains the rare-proof ceiling.
   *  bothChance sits LOW by doctrine: the affix-count curve leans on its
   *  floor at every rarity — most blues carry ONE line, and the two-line
   *  blue reads as a find of its own. */
  magic: {
    bothChance: 0.22,
    exquisiteWeightMult: 2.2,
    overroll: { chance: 0.25, maxSteps: 2, maxIlvlSpan: 8, stepDecay: 0.45, canReachExquisite: false },
  },

  /** SLIDING AFFIX-TIER WINDOW: item level (`ilvl`) acts as BOTH the ceiling
   *  (`tier.ilvl <= ilvl`) AND the lower bound (`tier.ilvl >= ilvl - ilvlSpan`),
   *  while preserving at least `minNormalTiers` unlocked normal tiers so Relics,
   *  short ladders, and endgame drops keep a meaningful tier band for Content
   *  Potency to weight without starter chaff (`T4/T5`) diluting high-ilvl loot. */
  tierWindow: { ilvlSpan: 10, minNormalTiers: 3 },

  /** Rare rolls: total affix count distribution, and the ilvl-scaled tier
   *  bias — each step DOWN the eligible ladder multiplies weight by bias, and
   *  bias shrinks with depth (high-ilvl rares lean hard toward top tiers).
   *  The count curve leans HARD on its floor (the same doctrine as
   *  magic.bothChance): most rares land 3-4 lines, and the six-line rare
   *  is a genuine event — worth calling out loud when it hits the floor. */
  rare: {
    countWeights: [
      { count: 3, weight: 58 },
      { count: 4, weight: 27 },
      { count: 5, weight: 11 },
      { count: 6, weight: 4 },
    ],
    tierBias: { low: 0.85, high: 0.5 },
  },

  /** Auto-minted EXQUISITE tiers (itemaffixes fam() builder): range lift over
   *  T1, weight as a fraction of T1's, and the ilvl pad above T1's gate. */
  exquisite: { rangeLift: 0.18, weightFrac: 0.35, ilvlPad: 2 },

  /** DROP-ONLY EXALTED (T0) AFFIXES: high-ilvl non-relic Rares can crown a
   *  natural T1 continuous-range affix as Exalted (+30% over T1). */
  exalted: { minIlvl: 22, chance: 0.12, rangeLift: 0.30 },

  /** SEALED 7TH-SLOT AFFIXES (Glyph of Despair): one natural affix per item
   *  may be sealed into an extra slot outside prefix/suffix caps; sealing
   *  succeeds most readily on modest tiers (indexed worst -> best normal tier). */
  sealing: { maxSealedAffixes: 1, chanceByTierFromWorst: [0.92, 0.78, 0.60, 0.42, 0.25] },

  /** CONTENT-DRIVEN ROLL POTENCY (redefined "Item Rarity"): exclusively earned
   *  through in-world content difficulty (Fractures, Breaches, Descents, Realms,
   *  elites, bosses, surges, and risk-reward altars) — NEVER worn on player gear.
   *  Operates strictly WITHIN the item's `ilvl` [floor, ceiling] tier window:
   *   · Primary effect: shifts affix tier weights toward the `ilvl` ceiling tier,
   *     skews 0..1 within-tier rolls upward, lifts Magic Exquisite (EX) & 2-line
   *     odds, Rare Exalted T0 & 5-6 line odds, and Common Superior/socket counts.
   *   · Secondary effect (`raritySpread`): gently spreads open-world gear drops
   *     across White / Magic / Rare (preventing pure-White trash floods while
   *     preserving healthy White & Blue shares, and keeping wild Uniques scarce
   *     so Unique-reward Bounties remain premier chase targets). */
  potency: {
    rollSkewPerPoint: 0.55,
    tierSharpness: 0.65,
    exquisiteMultPerPoint: 0.65,
    magicBothPerPoint: 0.40,
    rareLineLift: 0.30,
    exaltedPerPoint: 0.75,
    superiorPerPoint: 0.80,
    commonSocketPerPoint: 0.35,
    socketCountLift: 0.55,
    raritySpread: {
      ratePerPoint: 0.45,
      target: { common: 26, magic: 41, rare: 32, unique: 1.0 } as Record<ItemRarity, number>,
    },
  },

  /** Default per-tier range growth for unique lines / base implicits. */
  uniqueTierScale: 0.12,
  implicitTierScale: 0.1,

  /** Display suffix marking LOCAL-scope lines ("+45 Energy Shield on this
   *  item") — the one glance-read that separates them from global lines. */
  localLineSuffix: ' on this item',

  /** Drop-time item rarity weights (loot tables may override per entry).
   *  Tuned BOTTOM-HEAVY on purpose: rares run a clear step rarer than
   *  blues (~1:4), and the world-path unique is a once-in-a-session shout —
   *  the authored tables (bosses, crowned, hoards) are where unique odds
   *  live, so chasing them means chasing FIGHTS, not floor time. */
  rarityWeights: { common: 58, magic: 33.5, rare: 8, unique: 0.5 } as Record<ItemRarity, number>,

  /** SOCKETS: the low-weight bonus. Whites are the socket-bearers — the
   *  highest chance AND the fattest counts (their crafting-canvas identity;
   *  epitaphs demand them). Caps are per-category and absolute: rolling and
   *  bench-chiseling both respect them. */
  sockets: {
    cap: { chest: 3, helmet: 2, legs: 2, gloves: 1, boots: 1, belt: 1 } as Partial<Record<ItemCategory, number>>,
    chanceByRarity: { common: 0.4, magic: 0.16, rare: 0.1, unique: 0.08 } as Record<ItemRarity, number>,
    /** Socket-count weights once the chance lands (clamped to the cap). */
    countWeights: {
      common: [{ n: 1, weight: 50 }, { n: 2, weight: 35 }, { n: 3, weight: 15 }],
      magic: [{ n: 1, weight: 85 }, { n: 2, weight: 15 }],
      rare: [{ n: 1, weight: 90 }, { n: 2, weight: 10 }],
      unique: [{ n: 1, weight: 100 }],
    } as Record<ItemRarity, { n: number; weight: number }[]>,
  },

  /** Bag grid (the tetris board). */
  inventory: { w: 12, h: 8 },
  /** Manual pickup reach (the pickup keybind), world units. */
  pickupRadius: 70,
  /** Walk-over TOUCH radii (world units) — each ground drop's hitbox, by
   *  family. Gear and gems sit TIGHT (deliberate finds, sized to their
   *  shrunken sprites — see VIS_CFG.drops); currency (essence, vestiges)
   *  keeps the fat vacuum ring — it exists to be hoovered mid-chase. */
  pickupTouch: { gear: 16, gem: 16, currency: 22 },

  /** Rare-name mint tables ("Storm Song", "Grim Ward", …). */
  rareNames: {
    first: [
      'Storm', 'Grim', 'Ember', 'Dusk', 'Iron', 'Blood', 'Gale', 'Hollow',
      'Raven', 'Frost', 'Dread', 'Sun', 'Ash', 'Viper', 'Ghoul', 'Oath',
      'Thorn', 'Wolf', 'Doom', 'Star', 'Bone', 'Rune', 'Shade', 'Brine',
    ],
    second: [
      'song', ' Ward', ' Grasp', ' Veil', ' Coil', ' Mark', ' Bite', ' Crest',
      ' Shroud', ' Pledge', ' Snare', ' Brand', ' Knell', ' Husk', ' Gyre',
      ' Fang', ' Weave', ' Keep', ' Whorl', ' Call',
    ],
  },
};

// ------------------------------------------------------------- tier math ---

/** The absolute socket cap for a category (0 = never socketed). */
export function socketCap(category: ItemCategory): number {
  return ITEM_CFG.sockets.cap[category] ?? 0;
}

/** Item level → base tier (1-based) on the global ladder. */
export function tierForIlvl(ilvl: number): number {
  let tier = 1;
  for (let i = 0; i < ITEM_CFG.tierBreaks.length; i++) {
    if (ilvl >= ITEM_CFG.tierBreaks[i]) tier = i + 1;
  }
  return tier;
}

export function maxTier(): number {
  return ITEM_CFG.tierBreaks.length;
}

/** The character level required to equip a tier-T item. */
export function levelReqForTier(tier: number): number {
  return ITEM_CFG.tierBreaks[Math.min(tier, ITEM_CFG.tierBreaks.length) - 1] ?? 1;
}

/** Tier display prefix for a base ("Grand Jerkin"); families with their own
 *  namesByTier ladder replace the whole name instead. */
export function tieredBaseName(base: ItemBaseDef, tier: number): string {
  if (base.namesByTier && base.namesByTier.length > 0) {
    return base.namesByTier[Math.min(tier, base.namesByTier.length) - 1];
  }
  return (ITEM_CFG.tierNames[tier - 1] ?? '') + base.name;
}

/** Total base-defense budget for a category at ilvl/tier (before the mix
 *  split and each kind's coeff). Zero for budget-less categories (jewelry). */
export function defenseBudget(ilvl: number, tier: number, category: ItemCategory): number {
  const slot = ITEM_CFG.slotBudget[category] ?? 0;
  if (slot <= 0) return 0;
  const d = ITEM_CFG.defense;
  return (d.base + d.perIlvl * ilvl) * (1 + d.tierBonus * (tier - 1)) * slot;
}

/** The item's total base-defense bonus fraction: the rarity roll window,
 *  extended into the superior window for superior commons. */
export function baseBonusFor(item: Pick<ItemInstance, 'rarity' | 'baseRoll' | 'superior'>): number {
  const range = ITEM_CFG.baseRollRange[item.rarity];
  if (item.superior !== undefined) {
    return range + item.superior * Math.max(0, ITEM_CFG.superior.max - range);
  }
  return item.baseRoll * range;
}

// ------------------------------------------------------------ formatting ---

/** Interpolate a [min,max] range at roll t (0..1), scaled by mult. */
export function lerpRange(range: [number, number], t: number, mult = 1): number {
  const lo = range[0] * mult;
  const hi = range[1] * mult;
  return lo + (hi - lo) * Math.max(0, Math.min(1, t));
}

/** Round a rolled stat value for APPLICATION: chunky stats snap to integers,
 *  fine-grained fractions (percents, small regen) keep 3 decimals. */
export function roundStatValue(v: number): number {
  return Math.abs(v) >= 3 ? Math.round(v) : Math.round(v * 1000) / 1000;
}

const CONDITION_LABELS: Record<ConditionId, string> = {
  mounted: 'while in the saddle',
  lowLife: 'on low life', highLife: 'above 75% life', fullLife: 'on full life',
  lowMana: 'on low mana', fullMana: 'on full mana',
  hasEs: 'while energy shield holds', fullEs: 'on full energy shield',
  lowEs: 'on low energy shield', lowInsight: 'below 35% insight', lowPoise: 'below 35% poise', guarding: 'while guarding',
  channeling: 'while channeling', hasWard: 'while ward holds',
  hasEndurance: 'while endurance holds',
  stationary: 'while stationary', moving: 'while moving', poised: 'while poised',
  poiseBroken: 'while your poise is broken',
  esRecharging: 'while energy shield is recharging',
  comboVaried: 'while your last three casts were all different arts',
  comboRepeated: 'while your last three casts repeated one art',
  // THE RECENCY LEDGER (engine/recency.ts) — the same words the ledger
  // declares, so a tooltip and the validator agree.
  ...RECENT_CONDITION_LABELS,
  // THE STRIDE (THE LEGEND FABRIC): armed by walking the sheet's reach,
  // spent by the next landed blow.
  strided: 'on your next blow after striding',
};

export function conditionLabel(id: ConditionId): string {
  return CONDITION_LABELS[id] ?? id.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
}

const RESERVE_GAUGE_LABELS: Readonly<Record<string, string>> = {
  wick: 'Taper',
  breath: 'Breath',
  sap: 'Sap',
  ember: 'Ember',
};

/** The words a gauge id reads in a line: status stacks, banked charges, or
 *  a registered derived gauge's own label. */
export function gaugeLabel(id: string): string {
  if (id.startsWith('status:')) {
    const sid = id.slice('status:'.length);
    return `per stack of ${STATUS_DEFS[sid]?.label ?? titleWords(sid)}`;
  }
  if (id.startsWith('charge:')) return `per ${chargeSingularLabel(id.slice('charge:'.length))} charge`;
  if (id.startsWith('reserve:')) {
    const rid = id.slice('reserve:'.length);
    return `per unit of ${RESERVE_GAUGE_LABELS[rid] ?? titleWords(rid)} reserve`;
  }
  if (id.startsWith('brim:')) return `per ${titleWords(id.slice('brim:'.length))} gauge pip`;
  const derived = DERIVED_GAUGES[id];
  if (derived) return derived.label;
  if (id.startsWith('seated:')) {
    const cid = id.slice('seated:'.length);
    return cid === 'reliquary'
      ? 'for every relic seated in your Reliquary'
      : `for every piece seated in your ${titleWords(cid)}`;
  }
  return `per ${titleWords(id.replace(/:/g, ' '))}`;
}

const CAST_TAG_LABELS: Record<string, string> = {
  'cast:instant': 'instant-cast',
  'cast:timed': 'cast-time',
  'cast:channel': 'channeled',
  'cast:held': 'held',
};

const PLAIN_TAG_LABELS: Record<string, string> = {
  aoe: 'area',
  dot: 'damage-over-time',
};

function titleWords(slug: string): string {
  return slug.split(/[_-]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
}

export function formatSkillTag(tag: string): string {
  if (CAST_TAG_LABELS[tag]) return CAST_TAG_LABELS[tag];
  if (PLAIN_TAG_LABELS[tag]) return PLAIN_TAG_LABELS[tag];
  if (tag.startsWith('body:') || tag.startsWith('minion:')) {
    const slug = tag.slice(tag.indexOf(':') + 1);
    return slug === 'skeletal_mage' ? 'Skeleton Mage' : titleWords(slug);
  }
  if (tag.startsWith('satellite:') || tag.startsWith('aurora:') || tag.startsWith('creeper:')) {
    const [prefix, rest] = tag.split(':', 2);
    return `${titleWords(rest)} ${prefix}`;
  }
  if (tag.includes(':')) {
    const [prefix, rest] = tag.split(':', 2);
    return `${rest.replace(/_/g, ' ')} ${prefix}`;
  }
  return tag.replace(/_/g, ' ');
}

function pluralizeGaugeUnit(word: string): string {
  const low = word.toLowerCase();
  const repl = low === 'enemy' ? 'enemies' : low === 'ally' ? 'allies' : `${low}s`;
  return word[0] === word[0].toUpperCase() ? repl[0].toUpperCase() + repl.slice(1) : repl;
}

export function formatGaugeThreshold(id: string, at: number): string {
  if (id === 'solitary') return gaugeLabel(id);
  const base = gaugeLabel(id)
    .replace(/^per /, '')
    .replace(/\s*\(up to \d+\)$/, '');
  const stepped = base.match(/^(\d+)(%?)\s+(?:of\s+)?(.+)$/);
  if (stepped) {
    const scaled = at * Number(stepped[1]);
    return `at ${scaled}${stepped[2]} or more ${stepped[3]}`;
  }
  if (at === 1) return `at 1 ${base}`;
  const pluralized = base.replace(
    /\b(second|stack|charge|enemy|ally|minion|note|swing|cast|hit|rune|round|count|ailment|buff|death|type)\b/i,
    pluralizeGaugeUnit,
  );
  return `at ${at} ${pluralized}`;
}

const CLAUSE_BOOLEAN_STATS = new Set<string>([
  'cannotMiss', 'critIgnoreRes', 'minionExpiryIsDeath',
]);

const EXTENDED_CLAUSE_BOOLEAN_STATS: Readonly<Record<string, string>> = {
  constructTaunt: 'Constructs Taunt nearby enemies',
  domeDeflects: 'Domes Deflect enemy projectiles',
  repeatRetarget: 'Repeats Retarget nearby enemies',
  thirstless: 'Grants Thirstless (flasks usable at full Life or Mana)',
};

const GRANTS_BOOLEAN_STATS = new Set<string>([
  'phasing', 'reflex', 'summonAtCursor', 'castAtCursor', 'sacrificeMinions',
  'targetMinionFallback', 'projHitDetonate', 'minionGuard', 'guardAegis',
  'conduction', 'suffusion', 'fireVolley', 'fireSalvo', 'meleeSweep',
  'knockBuffet', 'bashInvert', 'channelLockAim', 'channelPersist',
  'channelAutoSpin', 'summonSequence', 'foliarExchange', 'ultOverture',
  'ultSanctuary', 'projNova', 'projPulse', 'projReShatter',
  'minionAnchoredInvuln', 'minionSquad', 'highRollShockChain',
  'dualAilmentApply', 'cloudTrail', 'cloudCharge', 'cloudSalve', 'mimicWitness',
]);

function singularizeFlatOneLabel(label: string): string {
  return label
    .replace(/\s+Count$/, '')
    .replace(/\bPlies\b/, 'Ply')
    .replace(/\bWrits(?=\s+per\b|$)/, 'Writ')
    .replace(/\b(Pockets|Forks|Mirages|Fissures|Satellites|Guardians|Wisps|Souls|Bounces|Rays|Armatures|Terrellas|Cultivars|Pours|Placements|Projectiles|Chains|Targets|Branches|Pulses|Strikes)$/, s => s.slice(0, -1));
}

export function statLabel(stat: string): string {
  // Attribute grants (+12 Strength) are legal mod lines with no STAT_DEFS
  // entry — their display name lives on the attribute registry instead.
  return STAT_DEFS[stat]?.label
    ?? ATTRIBUTES[stat as AttributeId]?.label
    ?? titleWords(stat.replace(/([a-z])([A-Z])/g, '$1_$2').replace(/:/g, '_'));
}

/** Format a rolled value for a stat: percent-flagged stats (and all
 *  increased/more kinds) render as percentages, flats as signed numbers. */
export function formatStatValue(stat: string, kind: ModKind, v: number): string {
  const pct = kind === 'increased' || kind === 'more' || STAT_DEFS[stat]?.percent;
  if (pct) {
    // Sub-percent grants need two significant digits: 0.08% must not
    // become 0.1%, and tiny but real attribute bonuses must not read 0%.
    const p = Math.abs(v) < 0.01 ? Number((v * 100).toPrecision(2))
      : Math.round(v * 1000) / 10;
    return `${p}%`;
  }
  // Attribute training can grant tiny flat fractions (e.g. +0.004 to a
  // multiplier). A real nonzero bonus must never be presented as +0.
  const rounded = Math.abs(v) >= 3 ? Math.round(v) : Math.round(v * 100) / 100;
  return `${rounded === 0 && v !== 0 ? Number(v.toPrecision(2)) : rounded}`;
}

/** One human line for a declarative mod shape + rolled value — the shared
 *  describer for implicits, affixes, and unique lines (tooltips, corpse UI,
 *  the character sheet's provenance view). */
export function formatModLine(line: ModLineDef, v: number): string {
  let core: string;
  const label = statLabel(line.stat);
  // THE GRANTED SKILL reads as a grant, never as "+1 Granted Skill": the
  // registered label carries the skill's name after the family's prefix.
  if (line.stat.startsWith(SKILLGRANT_PREFIX) && line.kind === 'flat') {
    const level = Math.max(1, Math.floor(v));
    return `Grants Level ${level} ${label.replace(/^Granted (?:Skill|Art): /, '')}, or +${level} levels to your equipped copy`;
  }
  switch (line.kind) {
    case 'flat':
      const grant = STAT_DEFS[line.stat]?.grant;
      if (grant?.kind === 'proc' && v > 0) {
        core = grant.ppm ? `${grant.name} · ${Number((v * grant.ppm).toFixed(2))} base triggers per minute`
          : `${formatStatValue(line.stat,'flat',v)} chance to trigger ${grant.name}`;
      } else if (grant?.kind === 'combo' && v > 0) core = `Grants ${grant.name}`;
      else if (line.stat === 'escapementBridge' && v > 0) {
        core = v >= 1.5 ? 'Grants Bimetallic Alternating Escapement' : 'Grants Horologe Elemental Pendulum';
      } else if (line.stat === 'verdantGraft' && v > 0) {
        const mask = Math.round(v) & 3;
        core = mask === 3 ? 'Grants Epiphyte Seed-Coat & Symbiotic Foliar Feed'
          : mask === 2 ? 'Grants Symbiotic Foliar Feed' : 'Grants Epiphyte Seed-Coat';
      } else if (line.stat === 'leydenBridge' && v > 0) {
        const mask = Math.round(v) & 3;
        core = mask === 3 ? 'Grants Leyden projectile capture and charged bursts'
          : mask === 2 ? 'Grants Leyden charged bursts' : 'Grants Leyden projectile capture';
      } else if (v === 1 && CLAUSE_BOOLEAN_STATS.has(line.stat)) {
        core = label;
      } else if (v === 1 && EXTENDED_CLAUSE_BOOLEAN_STATS[line.stat]) {
        core = EXTENDED_CLAUSE_BOOLEAN_STATS[line.stat];
      } else if (v === 1 && GRANTS_BOOLEAN_STATS.has(line.stat)) {
        core = `Grants ${label}`;
      } else {
        const displayLabel = Math.abs(v) === 1 && !STAT_DEFS[line.stat]?.percent
          ? singularizeFlatOneLabel(label)
          : label;
        core = `${v >= 0 ? '+' : '−'}${formatStatValue(line.stat, 'flat', Math.abs(v))} ${displayLabel}`;
      }
      break;
    case 'increased':
      core = `${formatStatValue(line.stat, 'increased', Math.abs(v))} ${v >= 0 ? 'increased' : 'reduced'} ${label}`;
      break;
    case 'more':
      core = `${formatStatValue(line.stat, 'more', Math.abs(v))} ${v >= 0 ? 'more' : 'less'} ${label}`;
      break;
    case 'link':
      core = line.linkTarget === 'increased'
        ? `Gain ${formatStatValue(line.stat, 'increased', v)} of ${statLabel(line.fromStat ?? '')} as increased ${label}`
        : `Gain ${formatStatValue(line.stat, 'more', v)} of ${statLabel(line.fromStat ?? '')} as ${label}`;
      break;
    case 'override':
      core = `${label}: ${formatStatValue(line.stat, 'flat', v)}`;
      break;
  }
  if (line.tags && line.tags.length) {
    const skillTags = line.tags.filter(t => !t.startsWith('vs:'));
    const vsTags = line.tags.filter(t => t.startsWith('vs:'));
    if (skillTags.length) core += ` with ${skillTags.map(formatSkillTag).join(' ')} arts`;
    if (vsTags.length) core += ` ${vsTags.map(t => victimConditionLabel(t.slice(3))).join(' and ')}`;
  }
  if (line.when) core += ` ${CONDITION_LABELS[line.when]}`;
  if (line.unless) core += ` unless ${CONDITION_LABELS[line.unless]}`;
  if (line.gauge) {
    // THE GAUGE GATE reads as a threshold ("at 5 fury charges"), the
    // scaling gauge as a rate ("per second standing still").
    core += line.gaugeAt !== undefined
      ? ` ${formatGaugeThreshold(line.gauge, line.gaugeAt)}`
      : ` ${gaugeLabel(line.gauge)}`;
  }
  if (line.local) core += ITEM_CFG.localLineSuffix;
  return core;
}

/** THE SPOKEN LINE (RangedLineDef.text): '{v}' prints the raw rolled value,
 *  '{v%}' prints a percentage, '{v0}' rounds and '{vf}' floors — so an
 *  authored sentence never has to hand-format what the roller already
 *  knows how to say. */
export function speakLineText(text: string, stat: string, kind: ModKind, v: number): string {
  return text
    .replace(/\{v%\}/g, formatStatValue(stat, 'increased', v))
    .replace(/\{v0\}/g, String(Math.round(v)))
    .replace(/\{vf\}/g, String(Math.floor(v)))
    .replace(/\{v\}/g, formatStatValue(stat, kind, v));
}

/** Display endpoints in the unit the player reads on this modifier. */
export function formatRollWindow(line: ModLineDef & { text?: string }, a: number, b: number): string {
  const grant = STAT_DEFS[line.stat]?.grant;
  const token = line.text?.match(/\{v(?:%|0|f)?\}/)?.[0];
  const display = (v: number): string => {
    if (line.kind === 'flat' && grant?.kind === 'proc' && grant.ppm) return Number((v * grant.ppm).toFixed(2)) + '/min';
    if (line.kind === 'flat' && line.stat.startsWith(SKILLGRANT_PREFIX)) return String(Math.max(1, Math.floor(v)));
    if (token) return speakLineText(token, line.stat, line.kind, v);
    return formatStatValue(line.stat, line.kind === 'link' ? 'more' : line.kind, v);
  };
  const lo = display(Math.min(a, b)), hi = display(Math.max(a, b));
  return lo === hi ? 'Fixed at ' + lo : lo + '–' + hi;
}
