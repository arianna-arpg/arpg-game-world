// ---------------------------------------------------------------------------
// BREAKABLE LEVELED LOOT LISTS & BIOME MONSTER INFREQUENTS — Pure Data Module.
//
// 1. UNIFIED BREAKABLE LEVELED LOOT LISTS (`BREAKABLE_LOOT_TABLES`)
//    Unifies every breakable doodad and passive clutter actor — including
//    classic `clay_pots`, `burial_urn`, `kiln_urn`, `barrel`, and `crate` —
//    onto genuine level-scaled `LootTableDef` lists:
//      · `nothing`   — honest quiet majority so finds feel meaningful
//      · `orb`       — single Life or Mana Orb (= +1 Life/Mana Flask charge)
//      · `essence`   — very low-quantity `ilvl`-scaled Essence packet
//      · `item`      — low-to-medium standard Common/Magic zone-`ilvl` gear
//      · `memory`    — rare single `rough` Memory (never Preformed spam)
//
// 2. STRICT THEME PRIORITY FOR MONSTER INFREQUENTS (`miTheme`)
//    Breakables are NOT synonymous with Monster Infrequents: mundane human and
//    natural breakables (clay pots, barrels, cobble/mudbrick/driftwood rubble,
//    provision trunks, reed hampers, caravan bales, pitch/brine jars) carry NO
//    `miTheme` and never mint MI bases. Only breakables whose theme emanates
//    faction or elemental/eldritch power opt into `miTheme`, drawing from the
//    5 shipped MI themes (`undead`, `bandit`, `goblin`, `gnoll`, `abyssal`)
//    plus 4 biome-native MI themes defined below (`carven`, `verdant`, `rime`,
//    `cinder`), shared with the living monsters of those families.
// ---------------------------------------------------------------------------

import {
  ITEM_CFG,
  type AffixDef,
  type AffixKind,
  type AffixTierDef,
  type ItemBaseDef,
  type ItemCategory,
  type ModLineDef,
  type RangedLineDef,
} from '../engine/items';
import type { LootTableDef } from '../engine/loot';

// ===========================================================================
// 1. UNIFIED LEVELED BREAKABLE LOOT LISTS
// ===========================================================================

const BREAKABLE_TABLE_LIST: LootTableDef[] = [
  // Everyday pottery, baskets, barrels, crates, bales, and simple natural mounds:
  // mostly nothing or a single flask-charging Life/Mana orb, with a modest shot
  // at 1 low Essence, a grounded Common/Magic item, and a rare Rough Memory.
  {
    id: 'breakable_mundane',
    rolls: [{
      count: 1,
      entries: [
        { weight: 630, kind: 'nothing' },
        { weight: 120, kind: 'orb', orb: 'life' },
        { weight: 120, kind: 'orb', orb: 'mana' },
        { weight: 80, kind: 'essence', mul: 0.25 },
        { weight: 38, kind: 'item', rarityWeights: { common: 84, magic: 15, rare: 1, unique: 0 } },
        { weight: 12, kind: 'memory', memoryKind: 'rough', count: 1 },
      ],
    }],
  },

  // Solid low-cover rubble, shoring, gabions, wrack, and broken plinths:
  // tactical cover first, salvage grit & buried field gear second.
  {
    id: 'breakable_rubble',
    rolls: [{
      count: 1,
      entries: [
        { weight: 660, kind: 'nothing' },
        { weight: 80, kind: 'orb', orb: 'life' },
        { weight: 80, kind: 'orb', orb: 'mana' },
        { weight: 105, kind: 'essence', mul: 0.3 },
        { weight: 58, kind: 'item', rarityWeights: { common: 80, magic: 18, rare: 2, unique: 0 } },
        { weight: 17, kind: 'memory', memoryKind: 'rough', count: 1 },
      ],
    }],
  },

  // Sacred/funerary urns, charnel wrecks, resonant crystal/porcelain shards,
  // amber resin nodules, and elemental vessels: richer salvage & item slice
  // (unlocking thematic MI pulls ONLY when the specimen declares `miTheme`).
  {
    id: 'breakable_curio',
    rolls: [{
      count: 1,
      entries: [
        { weight: 530, kind: 'nothing' },
        { weight: 105, kind: 'orb', orb: 'life' },
        { weight: 105, kind: 'orb', orb: 'mana' },
        { weight: 135, kind: 'essence', mul: 0.35 },
        { weight: 90, kind: 'item', rarityWeights: { common: 74, magic: 23, rare: 3, unique: 0 } },
        { weight: 25, kind: 'memory', memoryKind: 'rough', count: 1 },
        { weight: 10, kind: 'vestige', count: 1 },
      ],
    }],
  },

  // Sanguine Blister: preserves its signature guaranteed Life Orb (+1 Life Flask
  // charge) on roll 1, paired with a lean secondary leveled-list roll.
  {
    id: 'breakable_sanguine',
    rolls: [
      { count: 1, entries: [{ weight: 1, kind: 'orb', orb: 'life' }] },
      {
        count: 1,
        entries: [
          { weight: 820, kind: 'nothing' },
          { weight: 95, kind: 'essence', mul: 0.3 },
          { weight: 65, kind: 'item', rarityWeights: { common: 76, magic: 21, rare: 3, unique: 0 } },
          { weight: 20, kind: 'memory', memoryKind: 'rough', count: 1 },
        ],
      },
    ],
  },

  // 2-Ply Heavy Strongboxes (peeled by pokes or 1-shot by Heavy/Slam/Shove):
  // rewarding two-roll chest feel without flooding Uniques or Preformed Memories.
  {
    id: 'breakable_strongbox',
    rolls: [
      {
        count: 1,
        entries: [
          { weight: 360, kind: 'nothing' },
          { weight: 170, kind: 'orb', orb: 'life' },
          { weight: 170, kind: 'orb', orb: 'mana' },
          { weight: 300, kind: 'essence', mul: 0.45 },
        ],
      },
      {
        count: 1,
        entries: [
          { weight: 580, kind: 'nothing' },
          { weight: 275, kind: 'item', rarityWeights: { common: 65, magic: 30, rare: 5, unique: 0 } },
          { weight: 95, kind: 'essence', mul: 0.4 },
          { weight: 35, kind: 'memory', memoryKind: 'rough', count: 1 },
          { weight: 15, kind: 'vestige', count: 1 },
        ],
      },
    ],
  },

  // Vault-Glint Surprise (the 65% treasure outcome when an 8% Under-Rubble
  // Surprise triggers on a natural `!curioCoverId` mound): guarantees 1 glint.
  {
    id: 'breakable_rubble_glint',
    rolls: [{
      count: 1,
      entries: [
        { weight: 460, kind: 'essence', mul: 0.5 },
        { weight: 360, kind: 'item', rarityWeights: { common: 68, magic: 28, rare: 4, unique: 0 } },
        { weight: 120, kind: 'memory', memoryKind: 'rough', count: 1 },
        { weight: 60, kind: 'vestige', count: 1 },
      ],
    }],
  },
];

export const BREAKABLE_LOOT_TABLES: Record<string, LootTableDef> =
  Object.fromEntries(BREAKABLE_TABLE_LIST.map(t => [t.id, t]));

// ===========================================================================
// 2. BIOME-NATIVE MONSTER INFREQUENT EXPANSION (`carven`, `verdant`, `rime`, `cinder`)
// ===========================================================================

function line(stat: string, kind: RangedLineDef['kind'], range: [number, number]): RangedLineDef {
  return { stat, kind, range };
}

const SLOT_DIMS: Record<ItemCategory, { w: number; h: number }> = {
  helmet: { w: 2, h: 2 },
  chest: { w: 2, h: 3 },
  gloves: { w: 2, h: 2 },
  boots: { w: 2, h: 2 },
  legs: { w: 2, h: 2 },
  belt: { w: 2, h: 1 },
  ring: { w: 1, h: 1 },
  amulet: { w: 1, h: 1 },
  weapon: { w: 2, h: 4 },
  offhand: { w: 2, h: 3 },
  quiver: { w: 2, h: 3 },
  gem: { w: 1, h: 1 },
  relic: { w: 1, h: 1 },
};

const MI_BASE_LIST: ItemBaseDef[] = [
  // --- CARVEN (Aetherial & Resonant Construct kin + Aether/Calcite curios) ---
  {
    id: 'chest_mi_carven',
    name: 'Alabaster Carapace',
    category: 'chest',
    w: SLOT_DIMS.chest.w,
    h: SLOT_DIMS.chest.h,
    tags: ['armour', 'chest', 'armor', 'energyShield', 'mi_carven'],
    defense: { armor: 1, energyShield: 1 },
    implicits: [line('energyShield', 'flat', [12, 24])],
    dropWeight: 0,
  },
  {
    id: 'ring_mi_carven',
    name: 'Chime-Spun Signet',
    category: 'ring',
    w: SLOT_DIMS.ring.w,
    h: SLOT_DIMS.ring.h,
    tags: ['jewelry', 'ring', 'mi_carven'],
    implicits: [line('aoeRadius', 'increased', [0.05, 0.1])],
    dropWeight: 0,
  },

  // --- VERDANT (Sylvan / Spore / Mire kin + Amber/Gloam/Cocoon curios) ---
  {
    id: 'amulet_mi_verdant',
    name: 'Amberheart Talisman',
    category: 'amulet',
    w: SLOT_DIMS.amulet.w,
    h: SLOT_DIMS.amulet.h,
    tags: ['jewelry', 'amulet', 'mi_verdant'],
    implicits: [line('healPower', 'increased', [0.06, 0.12])],
    dropWeight: 0,
  },
  {
    id: 'boots_mi_verdant',
    name: 'Sporeweave Sabatons',
    category: 'boots',
    w: SLOT_DIMS.boots.w,
    h: SLOT_DIMS.boots.h,
    tags: ['armour', 'boots', 'evasion', 'energyShield', 'mi_verdant'],
    defense: { evasion: 1, energyShield: 1 },
    implicits: [line('apply_poison', 'flat', [0.06, 0.12])],
    dropWeight: 0,
  },

  // --- RIME (Hoarfrost / Glacial kin + Rime-Ewer / Fulgurite curios) ---
  {
    id: 'helmet_mi_rime',
    name: 'Rime-Glazed Circlet',
    category: 'helmet',
    w: SLOT_DIMS.helmet.w,
    h: SLOT_DIMS.helmet.h,
    tags: ['armour', 'helmet', 'energyShield', 'mi_rime'],
    defense: { energyShield: 1 },
    implicits: [line('coldRes', 'flat', [0.08, 0.16])],
    dropWeight: 0,
  },
  {
    id: 'ring_mi_rime',
    name: 'Glacial Band',
    category: 'ring',
    w: SLOT_DIMS.ring.w,
    h: SLOT_DIMS.ring.h,
    tags: ['jewelry', 'ring', 'mi_rime'],
    implicits: [line('apply_chill', 'flat', [0.06, 0.12])],
    dropWeight: 0,
  },

  // --- CINDER (Pyre / Foundry / Demon kin + Slag-Crucible / Kiln-Urn curios) ---
  {
    id: 'gloves_mi_cinder',
    name: 'Slag-Forged Gauntlets',
    category: 'gloves',
    w: SLOT_DIMS.gloves.w,
    h: SLOT_DIMS.gloves.h,
    tags: ['armour', 'gloves', 'armor', 'mi_cinder'],
    defense: { armor: 1 },
    implicits: [line('apply_burn', 'flat', [0.06, 0.12])],
    dropWeight: 0,
  },
  {
    id: 'belt_mi_cinder',
    name: 'Crucible Girdle',
    category: 'belt',
    w: SLOT_DIMS.belt.w,
    h: SLOT_DIMS.belt.h,
    tags: ['armour', 'belt', 'armor', 'endurance', 'mi_cinder'],
    defense: { armor: 1, endurance: 1 },
    implicits: [line('fireRes', 'flat', [0.08, 0.16])],
    dropWeight: 0,
  },
];

export const BREAKABLE_MI_BASES: Record<string, ItemBaseDef> =
  Object.fromEntries(MI_BASE_LIST.map(b => [b.id, b]));

function buildMiAffix(opts: {
  id: string;
  kind: AffixKind;
  names: string[];
  lines: ModLineDef[];
  top: number[];
  floor?: number;
  count?: number;
  baseTags: string[];
  weight?: number;
}): AffixDef {
  const floor = opts.floor ?? 0.28;
  const count = opts.count ?? 4;
  const maxIlvl = ITEM_CFG.tierBreaks[Math.max(0, ITEM_CFG.tierBreaks.length - 2)];
  const post = (top: number, i: number): number =>
    top * (floor + (1 - floor) * Math.pow(i / count, 1.15));
  const ordered = (a: number, b: number): [number, number] => (a <= b ? [a, b] : [b, a]);

  const tiers: AffixTierDef[] = [];
  for (let t = 0; t < count; t++) {
    const k = count - t;
    tiers.push({
      ilvl: Math.max(1, Math.round(1 + (maxIlvl - 1) * ((k - 1) / Math.max(1, count - 1)))),
      ranges: opts.top.map(top => ordered(post(top, k - 1), post(top, k))),
      weight: 100,
    });
  }
  const ex = ITEM_CFG.exquisite;
  tiers.unshift({
    ilvl: tiers[0].ilvl + ex.ilvlPad,
    ranges: opts.top.map(top => ordered(top, top * (1 + ex.rangeLift))),
    weight: Math.round(100 * ex.weightFrac),
    magicOnly: true,
  });

  return {
    id: opts.id,
    kind: opts.kind,
    family: opts.id,
    names: opts.names,
    lines: opts.lines,
    tiers,
    weight: opts.weight ?? 90,
    tags: opts.baseTags,
  };
}

export const BREAKABLE_MI_AFFIX_LIST: AffixDef[] = [
  buildMiAffix({
    id: 'mi_carven_resonance',
    kind: 'prefix',
    names: ['Harmonic', 'Chime-Wrought', 'Resonant'],
    lines: [
      { stat: 'damage', kind: 'increased', tags: ['spell'] },
      { stat: 'castSpeed', kind: 'increased' },
    ],
    top: [0.28, 0.08],
    baseTags: ['mi_carven'],
  }),
  buildMiAffix({
    id: 'mi_carven_sanctum',
    kind: 'suffix',
    names: ['of the Spires', 'of Living Alabaster', 'of the Plinth'],
    lines: [
      { stat: 'aoeRadius', kind: 'increased' },
      { stat: 'lightningRes', kind: 'flat' },
    ],
    top: [0.1, 0.18],
    baseTags: ['mi_carven'],
  }),
  buildMiAffix({
    id: 'mi_verdant_sap',
    kind: 'prefix',
    names: ['Amber-Veined', 'Sap-Bound', 'Loam-Woven'],
    lines: [
      { stat: 'lifeRegen', kind: 'flat' },
      { stat: 'effectDuration', kind: 'increased' },
    ],
    top: [6, 0.14],
    baseTags: ['mi_verdant'],
  }),
  buildMiAffix({
    id: 'mi_verdant_mycelia',
    kind: 'suffix',
    names: ['of the Gloam-Spore', 'of Ambergris', 'of Deep Root'],
    lines: [
      { stat: 'apply_poison', kind: 'flat' },
      { stat: 'chaosRes', kind: 'flat' },
    ],
    top: [0.12, 0.16],
    baseTags: ['mi_verdant'],
  }),
  buildMiAffix({
    id: 'mi_rime_permafrost',
    kind: 'prefix',
    names: ['Hoarfrost', 'Glaciated', 'Rime-Bound'],
    lines: [
      { stat: 'damage', kind: 'increased', tags: ['cold'] },
      { stat: 'apply_chill', kind: 'flat' },
    ],
    top: [0.3, 0.12],
    baseTags: ['mi_rime'],
  }),
  buildMiAffix({
    id: 'mi_rime_squall',
    kind: 'suffix',
    names: ['of the Whiteout', 'of Rime-Glass', 'of the Cairn-Wind'],
    lines: [
      { stat: 'coldRes', kind: 'flat' },
      { stat: 'apply_shock', kind: 'flat' },
    ],
    top: [0.2, 0.1],
    baseTags: ['mi_rime'],
  }),
  buildMiAffix({
    id: 'mi_cinder_crucible',
    kind: 'prefix',
    names: ['Crucible', 'Slag-Born', 'Smelted'],
    lines: [
      { stat: 'damage', kind: 'increased', tags: ['fire'] },
      { stat: 'apply_burn', kind: 'flat' },
    ],
    top: [0.3, 0.12],
    baseTags: ['mi_cinder'],
  }),
  buildMiAffix({
    id: 'mi_cinder_durance',
    kind: 'suffix',
    names: ['of the Foundry', 'of Molten Slag', 'of Cinders'],
    lines: [
      { stat: 'fireRes', kind: 'flat' },
      { stat: 'lifeOnKill', kind: 'flat' },
    ],
    top: [0.2, 8],
    baseTags: ['mi_cinder'],
  }),
];

/** Real living monsters sharing the 4 biome-native MI themes so both combat
 *  hunting AND power-emanating curios participate in the same MI triangle. */
export const BREAKABLE_MI_MONSTER_THEMES: Record<string, string> = {
  // Carven / Aetherial & Resonant Constructs
  stone_golem: 'carven',
  stone_sentinel: 'carven',
  glassguard_sentinel: 'carven',
  ruin_sentinel: 'carven',
  glasskin_aper: 'carven',
  // Verdant / Sylvan & Spore-Gloom Kin
  mire_hag: 'verdant',
  thorn_sprite: 'verdant',
  briar_beast: 'verdant',
  fungal_brute: 'verdant',
  fungal_tender: 'verdant',
  spore_caller: 'verdant',
  // Rime / Hoarfrost & Glacial Kin
  frost_witch: 'rime',
  ice_golem: 'rime',
  frost_elemental: 'rime',
  rime_hound: 'rime',
  hoarfrost_lancer: 'rime',
  glacial_horror: 'rime',
  // Cinder / Foundry & Infernal Pyre Kin
  ashling: 'cinder',
  cinder_hound: 'cinder',
  pyre_acolyte: 'cinder',
  fire_cultist: 'cinder',
  bombard_demon: 'cinder',
  ember_elemental: 'cinder',
};
