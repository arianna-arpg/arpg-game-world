// ---------------------------------------------------------------------------
// ITEM BASES — every equippable base family, as data.
//
// Armour-slot families are GENERATED from a defense-combo grid × the wearable
// categories: {armor, evasion, energy shield} pure and paired, each cell just
// a name. The tier ladder, budgets, and level requirements all come from
// ITEM_CFG — a family here is one row, never a hand-authored stat block, so
// the D2-style base progression is homogeneous by construction (which is what
// lets uniques pinned to a family scale wherever they drop).
//
// The EXOTIC defense kinds live in the grid too: belts run pure poise /
// endurance, and the armor_poise / evasion_insight combo columns (stats.ts's
// canonical pairings) put base poise and insight on every armour category.
// Jewelry carries identity IMPLICITS instead of budgets. Weapon/offhand/
// quiver categories are registered in the schema but ship no bases yet —
// the day they do, drops/affixes/uniques already know how to treat them.
// ---------------------------------------------------------------------------

import type { ItemBaseDef, ItemCategory, RangedLineDef } from '../engine/items';

/** Default bag footprints per category (bases may override individually). */
export const CATEGORY_SIZE: Record<ItemCategory, { w: number; h: number }> = {
  helmet: { w: 2, h: 2 },
  chest:  { w: 2, h: 3 },
  gloves: { w: 2, h: 2 },
  boots:  { w: 2, h: 2 },
  legs:   { w: 2, h: 2 },
  belt:   { w: 2, h: 1 },
  ring:   { w: 1, h: 1 },
  amulet: { w: 1, h: 1 },
  weapon: { w: 2, h: 4 },
  offhand:{ w: 2, h: 3 },
  quiver: { w: 2, h: 3 },
  gem:    { w: 1, h: 1 },
  /** THE RELIQUARY's pieces default to the charm's cell; each relic family
   *  authors its own footprint below (the footprint IS the power ladder). */
  relic:  { w: 1, h: 1 },
};

// ----------------------------------------------- armour family generation --

/** One defense-combo column: the mix, a name per armour category, and the
 *  combo's AFFIX-THEME AFFINITY — an ES base LEANS caster (multiplier, not
 *  a gate), so a Vestment fills with spell lines more often than a
 *  Warplate does, while fortitude-on-Vestment stays possible and rare. */
interface DefCombo {
  key: string;
  mix: Record<string, number>;
  names: Partial<Record<ItemCategory, string>>;
  affinity?: Record<string, number>;
}

const ARMOUR_CATEGORIES: ItemCategory[] = ['helmet', 'chest', 'gloves', 'boots', 'legs'];

const DEF_COMBOS: DefCombo[] = [
  {
    key: 'armor', mix: { armor: 1 },
    names: { helmet: 'Casque', chest: 'Warplate', gloves: 'Gauntlets', boots: 'Greaves', legs: 'Cuisses' },
    affinity: { martial: 1.7, defense: 1.5 },
  },
  {
    key: 'evasion', mix: { evasion: 1 },
    names: { helmet: 'Hood', chest: 'Jerkin', gloves: 'Grips', boots: 'Treads', legs: 'Trews' },
    affinity: { ranger: 1.8, sustain: 1.2 },
  },
  {
    key: 'es', mix: { energyShield: 1 },
    names: { helmet: 'Circlet', chest: 'Vestment', gloves: 'Cuffs', boots: 'Slippers', legs: 'Silks' },
    affinity: { caster: 2.4 },
  },
  {
    key: 'armor_evasion', mix: { armor: 1, evasion: 1 },
    names: { helmet: 'Sallet', chest: 'Brigandine', gloves: 'Handguards', boots: 'Warboots', legs: 'Chausses' },
    affinity: { martial: 1.4, ranger: 1.4 },
  },
  {
    key: 'armor_es', mix: { armor: 1, energyShield: 1 },
    names: { helmet: 'Crown', chest: 'Templar Plate', gloves: 'Sigil Fists', boots: 'Bastion Boots', legs: 'Faulds' },
    affinity: { caster: 1.5, defense: 1.4 },
  },
  {
    key: 'evasion_es', mix: { evasion: 1, energyShield: 1 },
    names: { helmet: 'Cowl', chest: 'Shroud', gloves: 'Wraps', boots: 'Sandals', legs: 'Windtrews' },
    affinity: { caster: 1.6, ranger: 1.3 },
  },
  // The EXOTIC pairings — stats.ts's canonical lanes (armor↔poise,
  // evasion↔insight) as wearable families: base poise/insight across the
  // whole doll, which is what the LOCAL "% … on this item" affixes scale
  // and what makes deep pool investment a real wardrobe, not a belt slot.
  {
    key: 'armor_poise', mix: { armor: 1, poise: 1 },
    names: { helmet: 'Barbute', chest: 'Bulwark Plate', gloves: 'Vambraces', boots: 'Sabatons', legs: 'Tassets' },
    affinity: { defense: 1.8, martial: 1.3 },
  },
  {
    key: 'evasion_insight', mix: { evasion: 1, insight: 1 },
    names: { helmet: "Seer's Coif", chest: 'Stalker Garb', gloves: 'Tracker Mitts', boots: 'Waystriders', legs: 'Scout Breeks' },
    affinity: { ranger: 1.5, defense: 1.3 },
  },
];

function armourBase(cat: ItemCategory, combo: DefCombo): ItemBaseDef {
  const size = CATEGORY_SIZE[cat];
  return {
    id: `${cat}_${combo.key}`,
    name: combo.names[cat] ?? `${combo.key} ${cat}`,
    category: cat,
    w: size.w, h: size.h,
    // Tags: the armour super-class, the category, and each defense kind in
    // the mix — affixes gate on any of these ("% armor only on armor gear").
    tags: ['armour', cat, ...Object.keys(combo.mix)],
    defense: combo.mix,
    affinity: combo.affinity,
    dropWeight: 100,
  };
}

// -------------------------------------------------------------- builders ---

function jewel(
  id: string, name: string, cat: ItemCategory, implicits: RangedLineDef[],
  dropWeight: number, affinity?: Record<string, number>,
): ItemBaseDef {
  const size = CATEGORY_SIZE[cat];
  return {
    id, name, category: cat, w: size.w, h: size.h,
    tags: ['jewelry', cat],
    implicits, dropWeight, affinity,
  };
}

function belt(id: string, name: string, mix: Record<string, number>, affinity?: Record<string, number>): ItemBaseDef {
  const size = CATEGORY_SIZE.belt;
  return {
    id, name, category: 'belt', w: size.w, h: size.h,
    tags: ['armour', 'belt', ...Object.keys(mix)],
    defense: mix, dropWeight: 70, affinity,
  };
}

// ---------------------------------------------------------------- registry -

const line = (
  stat: string, kind: RangedLineDef['kind'], range: [number, number],
): RangedLineDef => ({ stat, kind, range });

export const BASE_LIST: ItemBaseDef[] = [
  // Armour grid: 5 categories × 6 defense combos.
  ...ARMOUR_CATEGORIES.flatMap(cat => DEF_COMBOS.map(combo => armourBase(cat, combo))),

  // Belts — the exotic-pool showcase (poise mass, endurance stamina).
  belt('belt_armor', 'Warbelt', { armor: 1 }, { defense: 1.5, martial: 1.3 }),
  belt('belt_poise', 'Girdle', { poise: 1 }, { defense: 1.6 }),
  belt('belt_endurance', 'Cinch', { endurance: 1 }, { sustain: 1.6 }),

  // Rings — identity implicits (D2 palette: the gem names the element).
  jewel('ring_coral', 'Coral Ring', 'ring', [line('life', 'flat', [8, 15])], 40, { sustain: 1.4 }),
  jewel('ring_lapis', 'Lapis Ring', 'ring', [line('mana', 'flat', [10, 18])], 40, { caster: 1.7 }),
  jewel('ring_ruby', 'Ruby Ring', 'ring', [line('fireRes', 'flat', [0.1, 0.2])], 40),
  jewel('ring_sapphire', 'Sapphire Ring', 'ring', [line('coldRes', 'flat', [0.1, 0.2])], 40),
  jewel('ring_topaz', 'Topaz Ring', 'ring', [line('lightningRes', 'flat', [0.1, 0.2])], 40),
  jewel('ring_onyx', 'Onyx Ring', 'ring', [line('chaosRes', 'flat', [0.07, 0.15])], 30),
  jewel('ring_iron', 'Iron Ring', 'ring', [line('addedPhysical', 'flat', [1, 2])], 35, { martial: 1.8 }),

  // MONSTER INFREQUENTS — theme-pool bases (dropWeight 0: only their theme
  // mints them; see data/infrequents.ts). Signature implicits carry the
  // monster's flavor; the mi_<theme> tag opens the theme-only affixes.
  {
    id: 'boots_mi_goblin', name: 'Goblin Scrappers', category: 'boots',
    w: CATEGORY_SIZE.boots.w, h: CATEGORY_SIZE.boots.h,
    tags: ['armour', 'boots', 'evasion', 'mi_goblin'],
    defense: { evasion: 1 },
    implicits: [line('luck', 'increased', [0.08, 0.15])],
    dropWeight: 0,
  },
  {
    id: 'amulet_mi_goblin', name: 'Goblin Fetish', category: 'amulet',
    w: CATEGORY_SIZE.amulet.w, h: CATEGORY_SIZE.amulet.h,
    tags: ['jewelry', 'amulet', 'mi_goblin'],
    implicits: [line('apply_poison', 'flat', [0.06, 0.12])],
    dropWeight: 0,
  },
  {
    id: 'belt_mi_bandit', name: "Toll-Keeper's Cinch", category: 'belt',
    w: CATEGORY_SIZE.belt.w, h: CATEGORY_SIZE.belt.h,
    tags: ['armour', 'belt', 'endurance', 'mi_bandit'],
    defense: { endurance: 1 },
    implicits: [line('lifeOnKill', 'flat', [3, 6])],
    dropWeight: 0,
  },
  {
    id: 'gloves_mi_bandit', name: 'Cutpurse Grips', category: 'gloves',
    w: CATEGORY_SIZE.gloves.w, h: CATEGORY_SIZE.gloves.h,
    tags: ['armour', 'gloves', 'evasion', 'mi_bandit'],
    defense: { evasion: 1 },
    implicits: [line('attackSpeed', 'increased', [0.04, 0.08])],
    dropWeight: 0,
  },
  {
    id: 'chest_mi_undead', name: 'Cerecloth Shroud', category: 'chest',
    w: CATEGORY_SIZE.chest.w, h: CATEGORY_SIZE.chest.h,
    tags: ['armour', 'chest', 'energyShield', 'mi_undead'],
    defense: { energyShield: 1 },
    implicits: [line('chaosRes', 'flat', [0.08, 0.16])],
    dropWeight: 0,
  },
  {
    id: 'helmet_mi_undead', name: 'Gravebound Casque', category: 'helmet',
    w: CATEGORY_SIZE.helmet.w, h: CATEGORY_SIZE.helmet.h,
    tags: ['armour', 'helmet', 'armor', 'energyShield', 'mi_undead'],
    defense: { armor: 1, energyShield: 1 },
    implicits: [line('minionLife', 'increased', [0.08, 0.15])],
    dropWeight: 0,
  },
  {
    id: 'legs_mi_gnoll', name: 'Packhunter Trews', category: 'legs',
    w: CATEGORY_SIZE.legs.w, h: CATEGORY_SIZE.legs.h,
    tags: ['armour', 'legs', 'evasion', 'mi_gnoll'],
    defense: { evasion: 1 },
    implicits: [line('moveSpeed', 'increased', [0.04, 0.08])],
    dropWeight: 0,
  },
  {
    id: 'ring_mi_gnoll', name: "Impaler's Fang", category: 'ring',
    w: CATEGORY_SIZE.ring.w, h: CATEGORY_SIZE.ring.h,
    tags: ['jewelry', 'ring', 'mi_gnoll'],
    implicits: [line('apply_bleed', 'flat', [0.05, 0.1])],
    dropWeight: 0,
  },
  {
    id: 'amulet_mi_abyssal', name: "Horologist's Escapement", category: 'amulet',
    w: CATEGORY_SIZE.amulet.w, h: CATEGORY_SIZE.amulet.h,
    tags: ['jewelry', 'amulet', 'mi_abyssal'],
    implicits: [line('cooldownRecovery', 'increased', [0.05, 0.1])],
    dropWeight: 0,
  },
  {
    id: 'gloves_mi_abyssal', name: 'Riftbound Cuffs', category: 'gloves',
    w: CATEGORY_SIZE.gloves.w, h: CATEGORY_SIZE.gloves.h,
    tags: ['armour', 'gloves', 'energyShield', 'mi_abyssal'],
    defense: { energyShield: 1 },
    // THE UNTAMED BROOD at the base (the abyssal theme's throng rework,
    // data/infrequents.ts): EVERY pair of cuffs seeds rank 1 — dormant
    // broodlings condense around the wearer and join underfoot; the
    // 'of the Teeming Rift' suffix stacks the rank. tierScale 0 pins the
    // rank WHOLE at every base tier (the corpse_batch law — a fractional
    // brood rank would promise bodies that aren't there).
    implicits: [{ stat: 'wornThrong_abyssal_brood', kind: 'flat', range: [1, 1], tierScale: 0 }],
    dropWeight: 0,
  },

  // Amulets — attribute identities + two build-defining oddballs.
  jewel('amulet_amber', 'Amber Amulet', 'amulet', [line('strength', 'flat', [3, 6])], 30, { martial: 1.5 }),
  jewel('amulet_jade', 'Jade Amulet', 'amulet', [line('dexterity', 'flat', [3, 6])], 30, { ranger: 1.5 }),
  jewel('amulet_opal', 'Opal Amulet', 'amulet', [line('intelligence', 'flat', [3, 6])], 30, { caster: 1.8 }),
  jewel('amulet_bone', 'Bone Amulet', 'amulet', [line('vitality', 'flat', [3, 6])], 30, { sustain: 1.5 }),
  jewel('amulet_pearl', 'Pearl Amulet', 'amulet', [line('energyShield', 'flat', [10, 18])], 25, { caster: 2 }),
  jewel('amulet_carnelian', 'Carnelian Amulet', 'amulet', [line('healPower', 'increased', [0.05, 0.1])], 20, { sustain: 1.8 }),
  // Exotic-pool identities — poise and insight get the same jewelry
  // presence ES has with the Pearl: implicit BASE investment the global
  // "% increased" affixes then scale.
  jewel('amulet_agate', 'Agate Amulet', 'amulet', [line('poise', 'flat', [10, 18])], 25, { defense: 1.6 }),
  jewel('ring_moonstone', 'Moonstone Ring', 'ring', [line('insight', 'flat', [6, 12])], 30, { defense: 1.3, ranger: 1.2 }),

  // THE RESIDENCE (skill-items charter M1): the two gem WRAPPER bases —
  // loose skills and supports live in the one bag as 1×1 items carrying a
  // GemPayload. The base name is the KIND label (walk-1's Memory family);
  // the ITEM'S name is the skill's own ("Whirlwind", never "Memory of…").
  // dropWeight 0 + the categoryless slot keep them out of every gear roll:
  // gem items mint only through engine/gemitems.ts (drops stay bare gems on
  // the ground — the bag alone speaks the wrapper).
  {
    id: 'skill_gem', name: 'Art Memory', category: 'gem',
    w: 1, h: 1, tags: ['gem', 'skill'], dropWeight: 0,
  },
  {
    id: 'support_gem', name: 'Inscription Memory', category: 'gem',
    w: 1, h: 1, tags: ['gem', 'support'], dropWeight: 0,
  },
  // THE STONE (skill-items charter M2+M3): the MEMORY pouches — one
  // stacking 1×1 tile per kind (the `mem` units array is the count;
  // auto-minted at first pickup, auto-merged ever after). dropWeight 0
  // keeps them out of every gear roll: tiles mint only through the
  // kill-path conversion (world.rollDrops → dropGemAt's memory lane) and
  // the counter's shelf (engine/memories.ts is the seam).
  {
    id: 'rough_memory', name: 'Rough Memory', category: 'gem',
    w: 1, h: 1, tags: ['gem', 'memory'], dropWeight: 0,
  },
  // THE SMITH'S WRIT (the steady hand): the bounty board's craft credit —
  // a 1×1 carried paper, spent at Brandt's Forge by tracing the piece.
  // Never drops from the world (dropWeight 0 — minted only by the pay
  // lane); the writ payload rides ItemInstance.writ.
  {
    id: 'smith_writ', name: "Smith's Writ", category: 'gem',
    w: 1, h: 1, tags: ['writ'], dropWeight: 0,
  },
  { id: 'quest_hammer', name: 'Brandt’s Hammer', category: 'gem',
    w: 1, h: 2, tags: ['quest'], dropWeight: 0 },
  { id: 'quest_trophy', name: 'Iron Fang', category: 'gem',
    w: 1, h: 1, tags: ['quest'], dropWeight: 0 },
  // M3, §4 lane 2 THE TRUED CUT: the banner pouch — rarer by the drop
  // split (GEM_DROP_CFG.preformedShare), recall interposes THE FACET.
  {
    id: 'preformed_memory', name: 'Preformed Memory', category: 'gem',
    w: 1, h: 1, tags: ['gem', 'memory'], dropWeight: 0,
  },

  // THE RELIQUARY's pieces (engine/containers.ts + data/containers.ts —
  // docs/engine/containers.md): SLOTLESS gear that speaks only from a seat
  // in its case. Four families, priced by FOOTPRINT (the D2 charm ladder,
  // Last Epoch's idol shapes): the 1×1 charm carries one line each way
  // however rare, the 2×1 talisman and 1×2 idol two, the 2×2 effigy the
  // rarity's full six — affixCap under the rarity's own caps. Every relic
  // floors at MAGIC (a relic with no lines is nothing) and rolls the RELIC
  // REGISTER alone (affixPool 'explicit' — data/itemaffixes.ts RELIC_*):
  // its own words, never the armour wardrobe's. The generic tier prefixes
  // read as the D2 ladder by accident of language: Charm → Fine Charm →
  // Grand Charm. Drop weights are the world pool's share (a relic is a
  // find, not a floor); the relic_cache table pours them deliberately.
  relic('relic_charm', 'Charm', 'charm', 1, 1, 30, { prefix: 1, suffix: 1 }),
  relic('relic_talisman', 'Talisman', 'talisman', 2, 1, 14, { prefix: 2, suffix: 2 }),
  relic('relic_idol', 'Idol', 'idol', 1, 2, 14, { prefix: 2, suffix: 2 }),
  relic('relic_effigy', 'Effigy', 'effigy', 2, 2, 7, { prefix: 3, suffix: 3 }),
];

/** One relic family: category 'relic', tagged by its family word, magic-
 *  floored, register-exclusive, footprint-capped. */
function relic(
  id: string, name: string, family: string, w: number, h: number, dropWeight: number,
  affixCap: NonNullable<ItemBaseDef['affixCap']>,
): ItemBaseDef {
  return {
    id, name, category: 'relic', w, h,
    tags: ['relic', family],
    dropWeight, minRarity: 'magic', affixPool: 'explicit', affixCap,
  };
}

import { BREAKABLE_MI_BASES } from './breakableLoot';

export const ITEM_BASES: Record<string, ItemBaseDef> = {
  ...Object.fromEntries(BASE_LIST.map(b => [b.id, b])),
  ...BREAKABLE_MI_BASES,
};
