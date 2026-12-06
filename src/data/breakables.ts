// ---------------------------------------------------------------------------
// BIOME BREAKABLES & TACTICAL WRECKAGE — Data & Registry Module.
//
// Expands Hollow Wake's breakable ecosystem across all 10 biome families using
// 7 mechanically distinct archetypes (Zero floating text / Show-Don't-Tell):
//   I.   Rubble, Scree & Wrack Mounds (hit-only solid low cover + remains +
//        8% under-rubble vault-glint / jaw-snare surprises)
//   II.  Charnel Stacks, Cocoons & Effigies (BrittleSpec.corpses M-SPILL fuel)
//   III. Alchemical & Elemental Micro-Vessels (tar, brine, frost, gloam-light,
//        slag cinders, and canopic fumes)
//   IV.  Living Clutches, Resin Nodes & Blisters (sticky sap, life-orb bias,
//        and underfoot-squishable grubs/scarabs)
//   V.   Resonant & Conductive Shards (acoustic tolls, sympathetic domino
//        chain-shatter, and static lightning snaps)
//   VI.  Biome-Native & Plied Clutter Actors (automatic blueprint barrel/crate
//        biome substitution + 1-shot Heavy/Slam/Knockback strongboxes)
// ---------------------------------------------------------------------------

import '../render/vis/paintersBreakables';
import type { DoodadVisualDef } from '../render/vis/painters';
import { BREAKABLE_CLUTTER_LOOKS, BREAKABLE_CLUTTER_MONSTERS } from './breakableLooks';
import { registerDoodadRule, registerStamp, stampSingle, type DoodadRule } from '../engine/levelgen';

export const BREAKABLE_DOODAD_VISUALS: Record<string, DoodadVisualDef> = {};

// Translate fracture materials into the renderer's existing surface vocabulary.
const SURFACE_BY_FRACTURE: Record<string, string> = {
  earth: 'stone', iron: 'metal', glass: 'crystal', pod: 'verdant',
};

function defineBreakableDoodad(kind: string, visual: DoodadVisualDef, rule: DoodadRule): void {
  const fracture = rule.dissolve?.material;
  BREAKABLE_DOODAD_VISUALS[kind] = fracture
    ? { ...visual, params: { material: SURFACE_BY_FRACTURE[fracture] ?? fracture, ...visual.params } }
    : visual;
  registerDoodadRule(kind, rule);
  if (rule.brittle) {
    registerStamp(kind, stampSingle(kind, [12, 16]));
  }
}

const DRY_GROUNDS = ['water', 'lava', 'chasm', 'bog', 'swamp'] as const;
const SOLID_FORBID = ['water', 'lava', 'chasm'] as const;

// ===========================================================================
// 0. NON-BLOCKING REMAINS & DRYING SURFACES
// ===========================================================================

const REMAINS_SPECS: readonly {
  kind: string;
  variant: string;
  primary: string;
  secondary: string;
  accent: string;
  order?: number;
  light?: DoodadVisualDef['light'];
}[] = [
  { kind: 'cobble_scree', variant: 'cobble_scree', primary: '#7d776d', secondary: '#524d45', accent: '#aca496' },
  { kind: 'mudbrick_scree', variant: 'mudbrick_scree', primary: '#b58454', secondary: '#785232', accent: '#d9b082' },
  { kind: 'shoring_litter', variant: 'shoring_litter', primary: '#7e5a38', secondary: '#4a3624', accent: '#a88256' },
  { kind: 'driftwood_litter', variant: 'driftwood_litter', primary: '#8c9498', secondary: '#445458', accent: '#c4ccd0' },
  { kind: 'alabaster_scree', variant: 'alabaster_scree', primary: '#e2dfd6', secondary: '#9a9890', accent: '#f0d078' },
  { kind: 'tar_slick_puddle', variant: 'tar_slick', primary: '#221c20', secondary: '#120e12', accent: '#5c4e58', order: 14 },
  {
    kind: 'gloam_pollen_patch',
    variant: 'gloam_pollen',
    primary: '#4ad8c0',
    secondary: '#1e5854',
    accent: '#b8fff0',
    order: 16,
    light: { radius: 96, color: '#78ffe4', intensity: 0.42, flicker: 0.8 },
  },
];

for (const rem of REMAINS_SPECS) {
  defineBreakableDoodad(
    rem.kind,
    {
      painter: 'breakableRemainsScree',
      order: rem.order ?? 18,
      ...(rem.variant !== 'gloam_pollen' ? { bakeWhole: 'static' as const } : {}),
      params: {
        variant: rem.variant,
        primary: rem.primary,
        secondary: rem.secondary,
        accent: rem.accent,
      },
      ...(rem.light ? { light: rem.light } : {}),
    },
    { overlap: 'inert', spacing: 0 },
  );
}

// ===========================================================================
// 1. ARCHETYPE I — RUBBLE, SCREE & WRACK MOUNDS (Hit-Only Solid Low Cover)
// ===========================================================================

const RUBBLE_MOUNDS: readonly {
  kind: string;
  variant: string;
  primary: string;
  secondary: string;
  accent: string;
  remains: string;
  material: 'stone' | 'earth' | 'wood' | 'iron';
  motion?: 'crumble' | 'giveway';
  miTheme?: string;
}[] = [
  {
    kind: 'cobble_heap',
    variant: 'cobble',
    primary: '#7c766c',
    secondary: '#544e46',
    accent: '#b4aca0',
    remains: 'cobble_scree',
    material: 'stone',
    motion: 'crumble',
  },
  {
    kind: 'masonry_heap',
    variant: 'masonry',
    primary: '#6c6a72',
    secondary: '#46444c',
    accent: '#a2a0aa',
    remains: 'face_rubble',
    material: 'stone',
    motion: 'crumble',
  },
  {
    kind: 'cairn_tumble',
    variant: 'cairn',
    primary: '#828c96',
    secondary: '#525c66',
    accent: '#d2e4f0',
    remains: 'cobble_scree',
    material: 'stone',
    motion: 'crumble',
  },
  {
    kind: 'mudbrick_tumble',
    variant: 'mudbrick',
    primary: '#ba8856',
    secondary: '#825834',
    accent: '#e0ba8a',
    remains: 'mudbrick_scree',
    material: 'earth',
    motion: 'crumble',
  },
  {
    kind: 'collapsed_shoring',
    variant: 'shoring',
    primary: '#825c38',
    secondary: '#585450',
    accent: '#b48a5c',
    remains: 'shoring_litter',
    material: 'wood',
    motion: 'giveway',
    miTheme: 'goblin',
  },
  {
    kind: 'siege_gabion',
    variant: 'gabion',
    primary: '#5a5654',
    secondary: '#3c3432',
    accent: '#c87840',
    remains: 'cobble_scree',
    material: 'iron',
    motion: 'giveway',
    miTheme: 'bandit',
  },
  {
    kind: 'driftwood_wrack',
    variant: 'driftwood',
    primary: '#8e989c',
    secondary: '#3c524c',
    accent: '#d6dce0',
    remains: 'driftwood_litter',
    material: 'wood',
    motion: 'crumble',
  },
  {
    kind: 'alabaster_plinth_wreck',
    variant: 'alabaster',
    primary: '#e8e4da',
    secondary: '#aba69a',
    accent: '#f2cf70',
    remains: 'alabaster_scree',
    material: 'stone',
    motion: 'crumble',
    miTheme: 'carven',
  },
];

for (const m of RUBBLE_MOUNDS) {
  defineBreakableDoodad(
    m.kind,
    {
      painter: 'breakableRubbleMound',
      order: 48,
      shadow: 0.48,
      longShadow: 0.65,
      ...(m.variant !== 'cairn' ? { bakeWhole: 'static' as const } : {}),
      params: {
        variant: m.variant,
        primary: m.primary,
        secondary: m.secondary,
        accent: m.accent,
      },
    },
    {
      overlap: 'solid',
      blocksMove: true,
      blocksShot: false,
      spacing: 28,
      forbidOn: [...SOLID_FORBID],
      brittle: {
        on: ['hit'],
        loot: { table: 'breakable_rubble', ...(m.miTheme ? { miTheme: m.miTheme } : {}) },
        remains: m.remains,
        color: m.primary,
        surpriseChance: 0.08,
      },
      dissolve: {
        material: m.material,
        motion: m.motion ?? 'crumble',
      },
    },
  );
}

// ===========================================================================
// 2. ARCHETYPE II — CHARNEL STACKS, COCOONS & CARRION WRECKS (Corpse Fuel)
// ===========================================================================

defineBreakableDoodad(
  'ossuary_bone_stack',
  {
    painter: 'breakableCharnelWreck',
    order: 46,
    shadow: 0.42,
    bakeWhole: 'static',
    params: { variant: 'bone_stack', primary: '#dcd2ba', secondary: '#8c806c', accent: '#241c18' },
  },
  {
    overlap: 'inert',
    spacing: 24,
    forbidOn: [...DRY_GROUNDS],
    brittle: {
      on: ['hit', 'touch'],
      loot: { table: 'breakable_curio', miTheme: 'undead' },
      corpses: { monster: 'skeleton_warrior', count: [1, 2], chance: 0.85 },
      color: '#dcd2ba',
    },
    dissolve: { material: 'bone', motion: 'shatter' },
  },
);

defineBreakableDoodad(
  'silken_web_cocoon',
  {
    painter: 'breakableCharnelWreck',
    order: 47,
    shadow: 0.45,
    params: { variant: 'web_cocoon', primary: '#e2e6ea', secondary: '#9aa4ae', accent: '#7cd8b8' },
  },
  {
    overlap: 'solid',
    blocksMove: true,
    blocksShot: false,
    spacing: 30,
    forbidOn: [...DRY_GROUNDS],
    brittle: {
      on: ['hit'],
      loot: { table: 'breakable_curio', miTheme: 'verdant' },
      corpses: { monster: 'zombie', count: [1, 1], chance: 0.72 },
      spawn: { monster: 'spiderling', count: [1, 2], chance: 0.18 },
      color: '#dce2e8',
    },
    dissolve: { material: 'cloth', motion: 'burst', debrisLook: { color: '#cfd6dc', shape: 'scrap' } },
  },
);

defineBreakableDoodad(
  'bog_wicker_effigy',
  {
    painter: 'breakableCharnelWreck',
    order: 47,
    shadow: 0.45,
    bakeWhole: 'static',
    params: { variant: 'wicker_effigy', primary: '#8c7248', secondary: '#4c3c28', accent: '#9cd068' },
  },
  {
    overlap: 'solid',
    blocksMove: true,
    blocksShot: false,
    spacing: 32,
    forbidOn: ['water', 'lava', 'chasm'],
    brittle: {
      on: ['hit'],
      loot: { table: 'breakable_curio', miTheme: 'gnoll' },
      corpses: { monster: 'zombie', count: [1, 1], chance: 0.75 },
      color: '#8c7248',
    },
    dissolve: { material: 'wood', motion: 'shatter' },
  },
);

defineBreakableDoodad(
  'hollowed_rot_stump',
  {
    painter: 'breakableCharnelWreck',
    order: 46,
    shadow: 0.46,
    bakeWhole: 'static',
    params: { variant: 'rot_stump', primary: '#6e5036', secondary: '#2c2018', accent: '#c89648' },
  },
  {
    overlap: 'solid',
    blocksMove: true,
    blocksShot: false,
    spacing: 28,
    forbidOn: [...DRY_GROUNDS],
    brittle: {
      on: ['hit'],
      loot: { table: 'breakable_mundane' },
      squishBurst: { count: [2, 4] },
      color: '#7a5a3c',
    },
    dissolve: { material: 'wood', motion: 'crumble' },
  },
);

// ===========================================================================
// 3. ARCHETYPE III — ALCHEMICAL & ELEMENTAL MICRO-VESSELS
// ===========================================================================

defineBreakableDoodad(
  'tallow_pitch_jar',
  {
    painter: 'breakableMicroVessel',
    order: 45,
    shadow: 0.4,
    bakeWhole: 'static',
    params: { variant: 'pitch_jar', primary: '#9e623c', secondary: '#221a1e', accent: '#ff9640' },
  },
  {
    overlap: 'inert',
    spacing: 22,
    forbidOn: [...DRY_GROUNDS],
    brittle: {
      on: ['hit'],
      loot: { table: 'breakable_mundane' },
      splash: 'tar',
      color: '#5c4238',
    },
    dissolve: { material: 'ceramic', motion: 'shatter' },
  },
);

defineBreakableDoodad(
  'wicker_grain_hamper',
  {
    painter: 'breakableMicroVessel',
    order: 44,
    shadow: 0.38,
    bakeWhole: 'static',
    params: { variant: 'wicker_hamper', primary: '#b89054', secondary: '#6e5028', accent: '#f0d068' },
  },
  {
    overlap: 'inert',
    spacing: 18,
    forbidOn: [...DRY_GROUNDS],
    brittle: {
      on: ['hit', 'touch'],
      loot: { table: 'breakable_mundane' },
      color: '#c8a062',
    },
    dissolve: { material: 'cloth', motion: 'burst', debrisLook: { color: '#a88448', shape: 'splinter' } },
  },
);

defineBreakableDoodad(
  'rime_glazed_ewer',
  {
    painter: 'breakableMicroVessel',
    order: 45,
    shadow: 0.4,
    params: { variant: 'rime_ewer', primary: '#8ec4de', secondary: '#3a5c74', accent: '#e4f8ff' },
  },
  {
    overlap: 'inert',
    spacing: 22,
    forbidOn: ['water', 'lava', 'chasm'],
    brittle: {
      on: ['hit', 'touch'],
      loot: { table: 'breakable_curio', miTheme: 'rime' },
      splash: 'frost',
      color: '#bfeaff',
    },
    dissolve: { material: 'ice', motion: 'shatter' },
  },
);

defineBreakableDoodad(
  'gloam_lantern_gourd',
  {
    painter: 'breakableMicroVessel',
    order: 45,
    shadow: 0.38,
    params: { variant: 'gloam_gourd', primary: '#4c6858', secondary: '#203028', accent: '#7affdf' },
    light: { radius: -2.6, color: '#7affdf', intensity: 0.34, flicker: 0.9 },
  },
  {
    overlap: 'inert',
    spacing: 24,
    forbidOn: ['water', 'lava', 'chasm'],
    brittle: {
      on: ['hit', 'touch'],
      loot: { table: 'breakable_curio', miTheme: 'verdant' },
      splash: 'gloam_light',
      color: '#7affdf',
    },
    dissolve: { material: 'pod', motion: 'burst', debrisLook: { color: '#3e6250', shape: 'pulp' } },
  },
);

defineBreakableDoodad(
  'embalmer_canopic_jar',
  {
    painter: 'breakableMicroVessel',
    order: 45,
    shadow: 0.42,
    bakeWhole: 'static',
    params: { variant: 'canopic_jar', primary: '#c8bc9e', secondary: '#4c5e48', accent: '#dfb858' },
  },
  {
    overlap: 'inert',
    spacing: 22,
    forbidOn: [...DRY_GROUNDS],
    brittle: {
      on: ['hit', 'touch'],
      loot: { table: 'breakable_curio', miTheme: 'undead' },
      fume: { skillId: 'toxic_cloud', radius: 48, linger: 2.4, dmgMult: 0.6, delay: 0.35, color: '#8ac878', fx: 'sporeburst' },
      color: '#c8bc9e',
    },
    dissolve: { material: 'ceramic', motion: 'shatter' },
  },
);

defineBreakableDoodad(
  'cracked_slag_crucible',
  {
    painter: 'breakableMicroVessel',
    order: 46,
    shadow: 0.44,
    params: { variant: 'slag_crucible', primary: '#4e4442', secondary: '#282020', accent: '#ff7828' },
    light: { radius: -2.2, color: '#ff7828', intensity: 0.28, flicker: 1.4 },
  },
  {
    overlap: 'solid',
    blocksMove: true,
    blocksShot: false,
    spacing: 26,
    forbidOn: ['water', 'chasm'],
    brittle: {
      on: ['hit'],
      loot: { table: 'breakable_curio', miTheme: 'cinder' },
      fume: { skillId: 'rain_of_ash', radius: 52, linger: 2.6, dmgMult: 0.7, delay: 0.25, color: '#ff7832', fx: 'blast' },
      color: '#ff823a',
    },
    dissolve: { material: 'stone', motion: 'shatter' },
  },
);

defineBreakableDoodad(
  'barnacle_amphora',
  {
    painter: 'breakableMicroVessel',
    order: 45,
    shadow: 0.4,
    bakeWhole: 'static',
    params: { variant: 'barnacle_amphora', primary: '#9c6e52', secondary: '#425e5c', accent: '#d8e4e0' },
  },
  {
    overlap: 'inert',
    spacing: 20,
    forbidOn: ['lava', 'chasm'],
    brittle: {
      on: ['hit', 'touch'],
      loot: { table: 'breakable_mundane' },
      splash: 'brine',
      color: '#a8dce8',
    },
    dissolve: { material: 'ceramic', motion: 'shatter' },
  },
);

// ===========================================================================
// 4. ARCHETYPE IV — LIVING CLUTCHES, RESIN NODES & BROOD-PODS
// ===========================================================================

defineBreakableDoodad(
  'amber_resin_nodule',
  {
    painter: 'breakableLivingClutch',
    order: 46,
    shadow: 0.42,
    params: { variant: 'amber_nodule', primary: '#e29428', secondary: '#5e3a18', accent: '#ffea9c' },
    light: { radius: -2.0, color: '#ffb848', intensity: 0.22, flicker: 0.5 },
  },
  {
    overlap: 'solid',
    blocksMove: true,
    blocksShot: false,
    spacing: 28,
    forbidOn: [...DRY_GROUNDS],
    brittle: {
      on: ['hit'],
      loot: { table: 'breakable_curio', miTheme: 'verdant' },
      splash: 'sap',
      color: '#f2ad3c',
    },
    dissolve: { material: 'crystal', motion: 'shatter', debrisLook: { color: '#df9226', shape: 'glint' } },
  },
);

defineBreakableDoodad(
  'sanguine_blister',
  {
    painter: 'breakableLivingClutch',
    order: 45,
    shadow: 0.4,
    params: { variant: 'sanguine_blister', primary: '#b8283c', secondary: '#521420', accent: '#ff8292' },
  },
  {
    overlap: 'inert',
    spacing: 22,
    forbidOn: ['water', 'lava', 'chasm'],
    brittle: {
      on: ['hit', 'touch'],
      loot: { table: 'breakable_sanguine', miTheme: 'abyssal' },
      spawn: { monster: 'caul_tick', count: [1, 2], chance: 0.16 },
      color: '#d8384c',
    },
    dissolve: { material: 'pod', motion: 'burst', debrisLook: { color: '#7a1c2a', shape: 'pulp' } },
  },
);

defineBreakableDoodad(
  'peat_grub_mound',
  {
    painter: 'breakableLivingClutch',
    order: 44,
    shadow: 0.4,
    params: { variant: 'peat_grub_mound', primary: '#584834', secondary: '#342a1e', accent: '#d8cfa8' },
  },
  {
    overlap: 'inert',
    spacing: 22,
    forbidOn: ['water', 'lava', 'chasm'],
    brittle: {
      on: ['hit', 'touch'],
      loot: { table: 'breakable_mundane' },
      squishBurst: { count: [3, 5] },
      color: '#7a6848',
    },
    dissolve: { material: 'earth', motion: 'crumble' },
  },
);

defineBreakableDoodad(
  'brood_chitin_clutch',
  {
    painter: 'breakableLivingClutch',
    order: 45,
    shadow: 0.4,
    params: { variant: 'chitin_clutch', primary: '#c89646', secondary: '#5c4022', accent: '#f4d488' },
  },
  {
    overlap: 'inert',
    spacing: 22,
    forbidOn: [...DRY_GROUNDS],
    brittle: {
      on: ['hit', 'touch'],
      loot: { table: 'breakable_mundane', miTheme: 'gnoll' },
      squishBurst: { count: [3, 5] },
      color: '#d8a652',
    },
    dissolve: { material: 'bone', motion: 'burst', debrisLook: { color: '#b8883c', shape: 'sherd' } },
  },
);

// ===========================================================================
// 5. ARCHETYPE V — RESONANT & CONDUCTIVE SHARDS (Domino Chain & Static Arc)
// ===========================================================================

defineBreakableDoodad(
  'singing_calcite_cluster',
  {
    painter: 'breakableResonantShard',
    order: 47,
    shadow: 0.42,
    params: { variant: 'calcite_cluster', primary: '#9ad8f4', secondary: '#4c7898', accent: '#eefaff' },
  },
  {
    overlap: 'solid',
    blocksMove: true,
    blocksShot: false,
    spacing: 22,
    forbidOn: [...DRY_GROUNDS],
    resonance: { radius: 180, color: '#9ad8f4', voice: 'toll' },
    brittle: {
      on: ['hit'],
      loot: { table: 'breakable_curio', miTheme: 'carven' },
      sympatheticRadius: 56,
      color: '#a8e4ff',
    },
    dissolve: { material: 'crystal', motion: 'shatter' },
  },
);

defineBreakableDoodad(
  'charged_fulgurite_reed',
  {
    painter: 'breakableResonantShard',
    order: 47,
    shadow: 0.4,
    params: { variant: 'fulgurite_reed', primary: '#c8dce8', secondary: '#687a88', accent: '#78e8ff' },
    light: { radius: -2.0, color: '#78e8ff', intensity: 0.22, flicker: 1.8 },
  },
  {
    overlap: 'solid',
    blocksMove: true,
    blocksShot: false,
    spacing: 26,
    forbidOn: [...DRY_GROUNDS],
    brittle: {
      on: ['hit'],
      loot: { table: 'breakable_curio', miTheme: 'rime' },
      splash: 'static_arc',
      color: '#78e8ff',
    },
    dissolve: { material: 'glass', motion: 'shatter' },
  },
);

defineBreakableDoodad(
  'chime_porcelain_vessel',
  {
    painter: 'breakableResonantShard',
    order: 47,
    shadow: 0.42,
    params: { variant: 'chime_porcelain', primary: '#f0eee6', secondary: '#96a8c0', accent: '#ffe082' },
  },
  {
    overlap: 'inert',
    spacing: 20,
    forbidOn: [...DRY_GROUNDS],
    resonance: { radius: 190, color: '#ffe082', voice: 'toll' },
    brittle: {
      on: ['hit', 'touch'],
      loot: { table: 'breakable_curio', miTheme: 'carven' },
      sympatheticRadius: 56,
      color: '#fff0b8',
    },
    dissolve: { material: 'glass', motion: 'shatter', debrisLook: { color: '#ece8dc', shape: 'sherd' } },
  },
);

// ===========================================================================
// 6. ARCHETYPE VI — BIOME-NATIVE & PLIED CLUTTER ACTORS (Blueprint & Camps)
// ===========================================================================

export { BREAKABLE_CLUTTER_LOOKS, BREAKABLE_CLUTTER_MONSTERS };

export const HEAVY_CLUTTER_ACTOR_IDS: ReadonlySet<string> = new Set([
  'provision_trunk',
  'frost_supply_sled',
  'banded_ore_skip',
  'reliquary_chest',
  'munition_strongbox',
  'gilded_sky_coffer',
]);

export const ALL_CLUTTER_ACTOR_IDS: ReadonlySet<string> = new Set([
  'barrel',
  'crate',
  'drowned_coffer',
  ...Object.keys(BREAKABLE_CLUTTER_MONSTERS),
]);

export function isBreakableClutterActorId(defId?: string): boolean {
  return !!defId && ALL_CLUTTER_ACTOR_IDS.has(defId);
}

export function isHeavyClutterActorId(defId?: string): boolean {
  return !!defId && HEAVY_CLUTTER_ACTOR_IDS.has(defId);
}

export interface BiomeBreakableFamily {
  id: string;
  biomes: readonly string[];
  doodads: readonly string[];
  barrelId: string;
  crateId: string;
}

export const BIOME_BREAKABLE_FAMILIES: readonly BiomeBreakableFamily[] = [
  {
    id: 'worked_settled',
    biomes: ['field', 'downs', 'farmland', 'manor', 'borough', 'metropolis', 'courtland'],
    doodads: ['wicker_grain_hamper', 'tallow_pitch_jar', 'cobble_heap'],
    barrelId: 'barrel',
    crateId: 'provision_trunk',
  },
  {
    id: 'green_countries',
    biomes: ['grove', 'forest', 'jungle', 'taiga', 'garden'],
    doodads: ['amber_resin_nodule', 'hollowed_rot_stump', 'silken_web_cocoon'],
    barrelId: 'reed_hamper',
    crateId: 'reed_hamper',
  },
  {
    id: 'haunted_damp',
    biomes: ['gloamwood', 'mycelia', 'marsh'],
    doodads: ['gloam_lantern_gourd', 'peat_grub_mound', 'bog_wicker_effigy'],
    barrelId: 'mire_tar_cask',
    crateId: 'reed_hamper',
  },
  {
    id: 'sun_drylands',
    biomes: ['desert', 'steppes', 'butteland', 'beach'],
    doodads: ['mudbrick_tumble', 'charged_fulgurite_reed', 'brood_chitin_clutch'],
    barrelId: 'caravan_bale',
    crateId: 'caravan_bale',
  },
  {
    id: 'white_heights',
    biomes: ['tundra', 'highland'],
    doodads: ['rime_glazed_ewer', 'cairn_tumble'],
    barrelId: 'frost_supply_sled',
    crateId: 'frost_supply_sled',
  },
  {
    id: 'deep_karst',
    biomes: ['crystal', 'cavern', 'karst', 'rift'],
    doodads: ['singing_calcite_cluster', 'collapsed_shoring', 'silken_web_cocoon'],
    barrelId: 'banded_ore_skip',
    crateId: 'banded_ore_skip',
  },
  {
    id: 'dead_countries',
    biomes: ['grave', 'crypt', 'ossuary', 'sepulcher', 'ruin', 'soulway'],
    doodads: ['ossuary_bone_stack', 'masonry_heap', 'embalmer_canopic_jar'],
    barrelId: 'canopic_urn_stand',
    crateId: 'reliquary_chest',
  },
  {
    id: 'flesh_caul',
    biomes: ['flesh', 'caul', 'eldritch'],
    doodads: ['sanguine_blister', 'ossuary_bone_stack'],
    barrelId: 'canopic_urn_stand',
    crateId: 'reliquary_chest',
  },
  {
    id: 'burning_warfront',
    biomes: ['volcanic', 'flame', 'scald', 'warfront', 'durance'],
    doodads: ['cracked_slag_crucible', 'siege_gabion', 'tallow_pitch_jar'],
    barrelId: 'mire_tar_cask',
    crateId: 'munition_strongbox',
  },
  {
    id: 'wet_margins',
    biomes: ['isle', 'littoral', 'deepsea', 'river'],
    doodads: ['barnacle_amphora', 'driftwood_wrack'],
    barrelId: 'waterlogged_cargo',
    crateId: 'waterlogged_cargo',
  },
  {
    id: 'high_aether',
    biomes: [
      'aether', 'aether_sanctum', 'aether_spires', 'aether_drift',
      'aether_vesper', 'aether_bastion', 'aether_civitas', 'aether_stream',
    ],
    doodads: ['chime_porcelain_vessel', 'alabaster_plinth_wreck'],
    barrelId: 'gilded_sky_coffer',
    crateId: 'gilded_sky_coffer',
  },
];

/** Pure, zero-global-RNG resolver for blueprint `barrel` / `crate` slots:
 *  preserves tavern barrels & crates in safe towns/harbors, and dresses wild
 *  crypts, groves, warfronts, caverns, and sky-sanctums in local clutter. */
export function resolveBiomeClutterId(
  rawId: string,
  biome?: string,
  isSafe = false,
  seedHash = 0,
): string {
  if (isSafe || !biome || (rawId !== 'barrel' && rawId !== 'crate')) return rawId;
  const fam = BIOME_BREAKABLE_FAMILIES.find(f => f.biomes.includes(biome));
  if (!fam) return rawId;
  // In worked/settled biomes, mix classic wooden crates with heavy provision trunks (~35% trunk)
  // so village yards still feel grounded while rewarding heavy slams!
  if (fam.id === 'worked_settled') {
    if (rawId === 'barrel') return 'barrel';
    return (seedHash >>> 0) % 100 < 35 ? fam.crateId : 'crate';
  }
  return rawId === 'barrel' ? fam.barrelId : fam.crateId;
}
