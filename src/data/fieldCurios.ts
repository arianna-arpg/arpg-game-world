// ---------------------------------------------------------------------------
// FIELD CURIOS — Obscured Ritual Altars & Category I Break-to-Wake Discoveries.
//
// Pure data definitions, biome-matched cover/seal tables, extensible Dreadspawn
// wave rosters, doodad rules, visual definitions, and dwell transit rings.
//
// SHOW, DON'T TELL: zero floating instructions, countdown captions, or prose
// banners. Discovery, progression, and danger communicate strictly through:
//   · Corner runes glimmering beneath obscuring pots
//   · 3 perimeter ritual braziers igniting 1 -> 2 -> 3 across cursed waves
//   · Snapping iron casket straps (3 -> 2 -> 1 -> open) & widening lid cracks
//   · Elemental core glow vs. biome seal shell on choked waystones
//   · Perched carrion crows scattering aloft when neared
//   · Twinkling gold/emerald flecks beneath glitter-hoard stones and logs
// ---------------------------------------------------------------------------

import '../render/vis/paintersFieldCurios';
import type { WorldMoment } from './worldMoments';
import type { DoodadVisualDef } from '../render/vis/painters';
import type { Rng } from '../core/rng';
import type { ItemCategory } from '../engine/items';
import { registerDoodadRule } from '../engine/levelgen';
import { registerActivityCoverRules } from './activityDisguises';
import { DAMAGE_TYPES, mod, type DamageType, type Modifier } from '../engine/stats';
import { registerTrackRider } from '../engine/tracks';
import type { OccKinRow } from '../engine/occurrences';
import { registerTransit } from './transit';

// --- 1. Obscured Ritual Altars & Dreadspawn Roster ---------------------------

export interface RitualWaveRosterSpec {
  id: string;
  /** Explicit leveled monster list (default: Abyssal kin). */
  kin?: OccKinRow[];
  /** Optional registered faction id — allows swapping to a dedicated
   *  'dreadspawn' faction later with a one-line data edit. */
  faction?: string;
  /** Optional share (0..1) of spawns drawn from the current zone's native pack
   *  table as corrupted local biome kin. 0 = pure kin/faction roster. */
  blendBiomeShare?: number;
}

export const ABYSSAL_RITUAL_ROSTER: RitualWaveRosterSpec = {
  id: 'abyssal_dreadspawn',
  kin: [
    { id: 'abyssal_crawler', weight: 4 },
    { id: 'abyssal_wretch', weight: 3, presence: { from: 3, fadeIn: 2 } },
    { id: 'abyssal_seer', weight: 2, presence: { from: 5, fadeIn: 3 } },
    { id: 'abyssal_render', weight: 2, presence: { from: 7, fadeIn: 4 } },
    { id: 'abyssal_vanguard', weight: 1, presence: { from: 10, fadeIn: 5 } },
  ],
  blendBiomeShare: 0,
};

export interface RitualCoverEntry {
  /** Genuine native breakable: either a brittle DoodadKind ('burial_urn', 'clay_pots',
   *  'kiln_urn', 'icicle_cluster', 'crystal_cluster', etc.) or a passive clutter
   *  MonsterDef ('barrel', 'crate', or future breakables). */
  kind: 'doodad' | 'actor';
  id: string;
  weight: number;
  radius?: [number, number];
}

export interface RitualCoverTheme {
  id: string;
  biomes: string[];
  entries: readonly RitualCoverEntry[];
}

export const DEFAULT_RITUAL_COVER: RitualCoverTheme = {
  id: 'settlement_worked',
  biomes: ['field', 'downs', 'farmland', 'manor', 'borough', 'metropolis', 'courtland'],
  entries: [
    { kind: 'doodad', id: 'cobble_heap', weight: 3, radius: [12, 15] },
    { kind: 'doodad', id: 'wicker_grain_hamper', weight: 3, radius: [11, 13.5] },
    { kind: 'doodad', id: 'tallow_pitch_jar', weight: 1.5, radius: [10.5, 13] },
    { kind: 'doodad', id: 'clay_pots', weight: 2, radius: [10.5, 13.5] },
    { kind: 'actor', id: 'barrel', weight: 1.2 },
    { kind: 'actor', id: 'provision_trunk', weight: 1.3 },
  ],
};

export const RITUAL_COVER_THEMES: readonly RitualCoverTheme[] = [
  DEFAULT_RITUAL_COVER,
  {
    id: 'drylands_arid',
    biomes: ['desert', 'steppes', 'butteland', 'beach'],
    entries: [
      { kind: 'doodad', id: 'mudbrick_tumble', weight: 3.5, radius: [12, 15] },
      { kind: 'doodad', id: 'brood_chitin_clutch', weight: 2, radius: [11, 13.5] },
      { kind: 'doodad', id: 'charged_fulgurite_reed', weight: 1.5, radius: [11, 14] },
      { kind: 'actor', id: 'caravan_bale', weight: 1.2 },
    ],
  },
  {
    id: 'grave_yard',
    biomes: ['grave', 'soulway'],
    entries: [
      { kind: 'doodad', id: 'ossuary_bone_stack', weight: 3.5, radius: [11.5, 14.5] },
      { kind: 'doodad', id: 'embalmer_canopic_jar', weight: 2, radius: [10.5, 13.5] },
      { kind: 'doodad', id: 'burial_urn', weight: 3, radius: [11, 14.5] },
    ],
  },
  {
    id: 'ossuary',
    biomes: ['crypt', 'ossuary', 'sepulcher', 'ruin'],
    entries: [
      { kind: 'doodad', id: 'masonry_heap', weight: 3, radius: [12, 15] },
      { kind: 'doodad', id: 'ossuary_bone_stack', weight: 3, radius: [11.5, 14.5] },
      { kind: 'doodad', id: 'embalmer_canopic_jar', weight: 2, radius: [10.5, 13.5] },
      { kind: 'doodad', id: 'burial_urn', weight: 2, radius: [11, 14.5] },
    ],
  },
  {
    id: 'verdant',
    biomes: ['grove', 'forest', 'jungle', 'taiga', 'garden'],
    entries: [
      { kind: 'doodad', id: 'hollowed_rot_stump', weight: 3, radius: [12, 15] },
      { kind: 'doodad', id: 'amber_resin_nodule', weight: 2.5, radius: [11.5, 14] },
      { kind: 'doodad', id: 'silken_web_cocoon', weight: 2, radius: [11.5, 14.5] },
      { kind: 'doodad', id: 'jungle_brush', weight: 2, radius: [12.5, 15.5] },
      { kind: 'actor', id: 'reed_hamper', weight: 1 },
    ],
  },
  {
    id: 'haunted_marsh',
    biomes: ['gloamwood', 'mycelia', 'marsh'],
    entries: [
      { kind: 'doodad', id: 'bog_wicker_effigy', weight: 3, radius: [12, 14.5] },
      { kind: 'doodad', id: 'peat_grub_mound', weight: 2.5, radius: [11.5, 14] },
      { kind: 'doodad', id: 'gloam_lantern_gourd', weight: 2.5, radius: [11, 13.5] },
      { kind: 'actor', id: 'mire_tar_cask', weight: 1 },
    ],
  },
  {
    id: 'wet_margins',
    biomes: ['isle', 'littoral', 'river', 'deepsea'],
    entries: [
      { kind: 'doodad', id: 'driftwood_wrack', weight: 3.5, radius: [12.5, 15.5] },
      { kind: 'doodad', id: 'barnacle_amphora', weight: 3, radius: [11, 14] },
      { kind: 'actor', id: 'waterlogged_cargo', weight: 1.2 },
    ],
  },
  {
    id: 'rime',
    biomes: ['tundra', 'highland'],
    entries: [
      { kind: 'doodad', id: 'cairn_tumble', weight: 3, radius: [12, 15] },
      { kind: 'doodad', id: 'rime_glazed_ewer', weight: 2.5, radius: [11, 13.5] },
      { kind: 'doodad', id: 'icicle_cluster', weight: 2.5, radius: [11.5, 14.5] },
      { kind: 'actor', id: 'frost_supply_sled', weight: 1 },
    ],
  },
  {
    id: 'slag_forge',
    biomes: ['volcanic', 'flame', 'warfront', 'scald', 'durance'],
    entries: [
      { kind: 'doodad', id: 'siege_gabion', weight: 3, radius: [12, 15] },
      { kind: 'doodad', id: 'cracked_slag_crucible', weight: 2.5, radius: [11.5, 14] },
      { kind: 'doodad', id: 'kiln_urn', weight: 2, radius: [11.5, 14.5] },
      { kind: 'actor', id: 'munition_strongbox', weight: 1 },
    ],
  },
  {
    id: 'subterranean_crystal',
    biomes: ['crystal', 'cavern', 'karst', 'rift'],
    entries: [
      { kind: 'doodad', id: 'collapsed_shoring', weight: 3, radius: [12, 15] },
      { kind: 'doodad', id: 'singing_calcite_cluster', weight: 3, radius: [11.5, 14] },
      { kind: 'doodad', id: 'crystal_cluster', weight: 2, radius: [11.5, 14.5] },
      { kind: 'doodad', id: 'spelunker_pack', weight: 1.2, radius: [11, 13.5] },
    ],
  },
  {
    id: 'flesh_caul',
    biomes: ['caul', 'flesh', 'eldritch'],
    entries: [
      { kind: 'doodad', id: 'sanguine_blister', weight: 3.5, radius: [11.5, 14.5] },
      { kind: 'doodad', id: 'caul_sac', weight: 2.5, radius: [11.5, 14.5] },
      { kind: 'doodad', id: 'ocular_knot', weight: 2, radius: [11.5, 14] },
    ],
  },
  {
    id: 'aether',
    biomes: [
      'aether', 'aether_sanctum', 'aether_spires', 'aether_drift',
      'aether_vesper', 'aether_bastion', 'aether_civitas', 'aether_stream',
    ],
    entries: [
      { kind: 'doodad', id: 'alabaster_plinth_wreck', weight: 3, radius: [12, 15] },
      { kind: 'doodad', id: 'chime_porcelain_vessel', weight: 3, radius: [11, 14] },
      { kind: 'doodad', id: 'skyglass_spur', weight: 2, radius: [11.5, 14.5] },
      { kind: 'actor', id: 'gilded_sky_coffer', weight: 1 },
    ],
  },
];

export function ritualCoverForBiome(biome?: string): RitualCoverTheme {
  if (!biome) return DEFAULT_RITUAL_COVER;
  return RITUAL_COVER_THEMES.find(t => t.biomes.includes(biome)) ?? DEFAULT_RITUAL_COVER;
}

// --- 2. Category I #2: Element-Choked Waystones ------------------------------

export interface WaystoneSealDef {
  id: string;
  name: string;
  seal: 'briar' | 'rime' | 'slag' | 'bonewax' | 'lattice';
  biomes: string[];
  /** Dominant damage type that shatters the seal in a single blow. */
  weakTo: DamageType;
  coreColor: string;
  shellColor: string;
  breakCues?: { chip: WorldMoment; release: WorldMoment; releaseColor?: string };
  buffMods: Modifier[];
  /** Wear doodad kinds [wear0, wear1, wear2, wear3] + unsealed kind. */
  wearKinds: [string, string, string, string];
  unsealedKind: string;
}

function defineWaystone(spec: Omit<WaystoneSealDef, 'wearKinds' | 'unsealedKind'>): WaystoneSealDef {
  return {
    ...spec,
    wearKinds: [
      `waystone_${spec.id}_0`,
      `waystone_${spec.id}_1`,
      `waystone_${spec.id}_2`,
      `waystone_${spec.id}_3`,
    ],
    unsealedKind: `waystone_${spec.id}_unsealed`,
  };
}

export const FALLBACK_WAYSTONE_SEAL: WaystoneSealDef = defineWaystone({
  id: 'lattice',
  name: 'Lattice-Caged Waystone',
  seal: 'lattice',
  biomes: [
    'crystal', 'cavern', 'karst', 'rift', 'durance',
    'aether', 'aether_sanctum', 'aether_spires', 'aether_drift',
    'aether_vesper', 'aether_bastion', 'aether_civitas', 'aether_stream',
  ],
  weakTo: 'lightning',
  coreColor: '#ffe066',
  shellColor: '#7e62c8',
  buffMods: [
    mod('damage', 'increased', 0.22),
    mod('castSpeed', 'increased', 0.14),
    mod('attackSpeed', 'increased', 0.14),
  ],
});

export const WAYSTONE_SEALS: readonly WaystoneSealDef[] = [
  defineWaystone({
    id: 'briar',
    name: 'Briar-Choked Waystone',
    seal: 'briar',
    breakCues: {chip:'briarSnaps',release:'briarSheds'},
    biomes: ['grove', 'forest', 'jungle', 'taiga', 'garden', 'field', 'downs', 'farmland', 'manor', 'borough', 'metropolis', 'courtland'],
    weakTo: 'fire',
    coreColor: '#ff9642',
    shellColor: '#3f642e',
    buffMods: [
      mod('damage', 'increased', 0.24),
      mod('moveSpeed', 'increased', 0.15),
    ],
  }),
  defineWaystone({
    id: 'rime',
    name: 'Rime-Bound Waystone',
    seal: 'rime',
    breakCues: {chip:'rimeChips',release:'rimeSplinters'},
    biomes: ['tundra', 'highland', 'isle', 'littoral', 'deepsea', 'river'],
    weakTo: 'fire',
    coreColor: '#ffa84c',
    shellColor: '#98d6f0',
    buffMods: [
      mod('damage', 'increased', 0.24),
      mod('coldRes', 'flat', 0.2),
    ],
  }),
  defineWaystone({
    id: 'slag',
    name: 'Slag-Crusted Waystone',
    seal: 'slag',
    breakCues: {chip:'slagChips',release:'slagVents',releaseColor:'#ff994d'},
    biomes: ['volcanic', 'flame', 'warfront', 'scald', 'desert', 'steppes', 'butteland', 'beach'],
    weakTo: 'cold',
    coreColor: '#84e4ff',
    shellColor: '#4e2c22',
    buffMods: [
      mod('damage', 'increased', 0.24),
      mod('fireRes', 'flat', 0.2),
    ],
  }),
  defineWaystone({
    id: 'bonewax',
    name: 'Bonewax-Sealed Waystone',
    seal: 'bonewax',
    breakCues: {chip:'bonewaxChips',release:'bonewaxSplits'},
    biomes: ['grave', 'ossuary', 'sepulcher', 'ruin', 'flesh', 'gloamwood', 'mycelia', 'marsh', 'caul', 'soulway', 'eldritch'],
    weakTo: 'physical',
    coreColor: '#e6dcc8',
    shellColor: '#8e8470',
    buffMods: [
      mod('armor', 'flat', 55),
      mod('damage', 'increased', 0.22),
    ],
  }),
  FALLBACK_WAYSTONE_SEAL,
];

export function waystoneSealForBiome(biome?: string): WaystoneSealDef {
  if (!biome) return FALLBACK_WAYSTONE_SEAL;
  return WAYSTONE_SEALS.find(w => w.biomes.includes(biome)) ?? FALLBACK_WAYSTONE_SEAL;
}

// --- 3. Category I #4: Glitter-Hoard Form by Biome ---------------------------

const LOG_GLITTER_BIOMES = new Set([
  'grove', 'forest', 'jungle', 'taiga', 'garden',
  'gloamwood', 'mycelia', 'marsh', 'caul', 'field', 'farmland',
]);

export function glitterHoardKindForBiome(biome?: string): 'glitter_hoard_log' | 'glitter_hoard_stone' {
  return biome && LOG_GLITTER_BIOMES.has(biome) ? 'glitter_hoard_log' : 'glitter_hoard_stone';
}

interface HoardCover {
  kind: string;
  weight: number;
  /** A registered scenery body and its reflection attachment points. */
  disguise?: { scenery: string; glint: NonNullable<DoodadVisualDef['surfaceMotion']> };
}
interface HoardForm {
  material: 'wood' | 'stone';
  remains: string;
  debrisColor: string;
  covers: HoardCover[];
}
export const GLITTER_HOARD_FORMS: Record<ReturnType<typeof glitterHoardKindForBiome>, HoardForm> = {
  glitter_hoard_log: {
    material:'wood', remains:'debris_splinters', debrisColor:'#5ef2b8',
    covers:[
      {kind:'glitter_hoard_log', weight:1},
      {kind:'glitter_fallen_log', weight:1, disguise:{scenery:'log',
        glint:{kind:'glint', color:'#ffdf8a', size:.37, anchors:[[-1.22,-.07],[.28,-.30],[1.14,.12]]}}},
    ],
  },
  glitter_hoard_stone: {
    material:'stone', remains:'debris_rubble', debrisColor:'#ffe066',
    covers:[
      {kind:'glitter_hoard_stone', weight:1},
      {kind:'glitter_field_rock', weight:1, disguise:{scenery:'rock',
        glint:{kind:'glint', color:'#ffe18a', size:.34, anchors:[[-.24,-.29],[.12,.11],[.36,-.06]]}}},
    ],
  },
};

export function rollGlitterCover(biome: string | undefined, appearanceRng: Rng) {
  const form = GLITTER_HOARD_FORMS[glitterHoardKindForBiome(biome)];
  return { kind:appearanceRng.weighted(form.covers).kind, remains:form.remains };
}

// --- 4. Category II #5: Wild Alchemist's Stills & Witch-Pots -----------------

export type AlchemistBrewId = 'cinder' | 'quicksilver' | 'ironbark';

export interface AlchemistBrewDef {
  id: AlchemistBrewId;
  name: string;
  vessel: 'alembic' | 'retort' | 'cauldron';
  biomes: string[];
  buffId: string;
  stacks: number;
  liquidColor: string;
  vaporColor: string;
  trimColor: string;
  kindReady: string;
  kindSpent: string;
}

export const FALLBACK_ALCHEMIST_BREW: AlchemistBrewDef = {
  id: 'quicksilver',
  name: 'Quicksilver Wash',
  vessel: 'retort',
  biomes: [
    'crystal', 'cavern', 'karst', 'rift', 'highland',
    'isle', 'littoral', 'deepsea', 'river',
    'field', 'downs', 'farmland', 'manor', 'borough', 'metropolis', 'courtland',
    'aether', 'aether_sanctum', 'aether_spires', 'aether_drift',
    'aether_vesper', 'aether_bastion', 'aether_civitas', 'aether_stream',
  ],
  buffId: 'curio_brew_quicksilver',
  stacks: 3,
  liquidColor: '#66ecff',
  vaporColor: '#dcffff',
  trimColor: '#8aa0b4',
  kindReady: 'still_quicksilver_ready',
  kindSpent: 'still_quicksilver_spent',
};

export const ALCHEMIST_BREWS: readonly AlchemistBrewDef[] = [
  {
    id: 'cinder',
    name: 'Cinder-Brew',
    vessel: 'alembic',
    biomes: ['desert', 'steppes', 'butteland', 'beach', 'volcanic', 'flame', 'warfront', 'scald', 'ruin', 'durance'],
    buffId: 'curio_brew_cinder',
    stacks: 3,
    liquidColor: '#ff7828',
    vaporColor: '#ffd27a',
    trimColor: '#b87642',
    kindReady: 'still_cinder_ready',
    kindSpent: 'still_cinder_spent',
  },
  {
    id: 'ironbark',
    name: 'Ironbark Decoction',
    vessel: 'cauldron',
    biomes: [
      'grove', 'forest', 'jungle', 'taiga', 'garden',
      'gloamwood', 'mycelia', 'marsh', 'caul', 'eldritch',
      'grave', 'ossuary', 'sepulcher', 'flesh', 'soulway', 'tundra',
    ],
    buffId: 'curio_brew_ironbark',
    stacks: 3,
    liquidColor: '#56d878',
    vaporColor: '#c8f8a8',
    trimColor: '#4c5448',
    kindReady: 'still_ironbark_ready',
    kindSpent: 'still_ironbark_spent',
  },
  FALLBACK_ALCHEMIST_BREW,
];

export function alchemistBrewForBiome(biome?: string): AlchemistBrewDef {
  if (!biome) return FALLBACK_ALCHEMIST_BREW;
  return ALCHEMIST_BREWS.find(b => b.biomes.includes(biome)) ?? FALLBACK_ALCHEMIST_BREW;
}

// --- 5. Category II #6: Whetstones, Pitch-Oil Braziers & Frost-Anvils --------

export type WeaponRackId = 'whetstone' | 'oil' | 'anvil';

export interface WeaponRackDef {
  id: WeaponRackId;
  prepareMoment: WorldMoment;
  name: string;
  style: 'whetstone' | 'oil' | 'anvil';
  biomes: string[];
  buffId: string;
  charges: number;
  statusId: 'bleed' | 'burn' | 'chill';
  damageType: 'physical' | 'fire' | 'cold';
  accentColor: string;
  kindReady: string;
  kindSpent: string;
}

export const FALLBACK_WEAPON_RACK: WeaponRackDef = {
  id: 'whetstone',
  prepareMoment: 'bladeHoned',
  name: 'Battlefield Whetstone',
  style: 'whetstone',
  biomes: ['field', 'downs', 'farmland', 'manor', 'borough', 'metropolis', 'courtland', 'ruin', 'grave', 'ossuary', 'sepulcher', 'soulway', 'karst'],
  buffId: 'curio_rack_whetstone',
  charges: 8,
  statusId: 'bleed',
  damageType: 'physical',
  accentColor: '#e2e8f0',
  kindReady: 'rack_whetstone_ready',
  kindSpent: 'rack_whetstone_spent',
};

export const WEAPON_RACKS: readonly WeaponRackDef[] = [
  FALLBACK_WEAPON_RACK,
  {
    id: 'oil',
    name: 'Pitch-Oil Brazier',
    prepareMoment: 'bladeOiled',
    style: 'oil',
    biomes: ['grove', 'forest', 'jungle', 'desert', 'steppes', 'butteland', 'beach', 'volcanic', 'flame', 'warfront', 'scald', 'marsh', 'gloamwood', 'mycelia', 'caul', 'flesh', 'eldritch'],
    buffId: 'curio_rack_oil',
    charges: 10,
    statusId: 'burn',
    damageType: 'fire',
    accentColor: '#ff8a34',
    kindReady: 'rack_oil_ready',
    kindSpent: 'rack_oil_spent',
  },
  {
    id: 'anvil',
    name: 'Rime-Quench Anvil',
    prepareMoment: 'bladeQuenched',
    style: 'anvil',
    biomes: [
      'tundra', 'highland', 'taiga', 'crystal', 'cavern', 'rift', 'durance',
      'isle', 'littoral', 'deepsea', 'river',
      'aether', 'aether_sanctum', 'aether_spires', 'aether_drift',
      'aether_vesper', 'aether_bastion', 'aether_civitas', 'aether_stream',
    ],
    buffId: 'curio_rack_anvil',
    charges: 6,
    statusId: 'chill',
    damageType: 'cold',
    accentColor: '#7ce4ff',
    kindReady: 'rack_anvil_ready',
    kindSpent: 'rack_anvil_spent',
  },
];

export function weaponRackForBiome(biome?: string): WeaponRackDef {
  if (!biome) return FALLBACK_WEAPON_RACK;
  return WEAPON_RACKS.find(r => r.biomes.includes(biome)) ?? FALLBACK_WEAPON_RACK;
}

// --- 6. Category III #10: Biome-Native Muster Instruments --------------------
//
// Like Biome Wells, Muster Instruments morph their physical silhouette, material,
// and acoustic/visceral note to fit the land — e.g. in Flesh/Caul biomes the
// instrument is a tendon-strung visceral nerve-tympanum with pulsing appendages
// that releases a wet squelching 'thrum' + blood burst rather than a bronze bell!
//
// Biomes where a standalone muster instrument makes no environmental sense
// (open marsh/bog, wheatfields, beaches, gardens, open woods) intentionally
// resolve to `null` until future generative micro-setpieces (e.g. a Depthkin
// Villa in a bog) explicitly request an instrument via `forceFallback`.

export type MusterInstrumentStyle = 'flesh' | 'gong' | 'chime' | 'drum' | 'spire';

export interface MusterInstrumentDef {
  id: MusterInstrumentStyle;
  name: string;
  style: MusterInstrumentStyle;
  biomes: string[];
  /** Effect-voice key ('toll' sonic rings, 'thrum' visceral squelch/buzz, 'tune' harmonic). */
  voice: 'toll' | 'thrum' | 'tune';
  /** Extra visceral burst moment for organic/flesh instruments. */
  extraMoment?: 'bloodContact';
  accentColor: string;
  frameColor: string;
  ringKind: string;
  kindReady: string;
  kindSpent: string;
}

export const MUSTER_INSTRUMENTS: readonly MusterInstrumentDef[] = [
  {
    id: 'flesh',
    name: 'Visceral Nerve-Tympanum',
    style: 'flesh',
    biomes: ['flesh', 'caul', 'eldritch'],
    voice: 'thrum',
    extraMoment: 'bloodContact',
    accentColor: '#d9386a',
    frameColor: '#6e2236',
    ringKind: 'muster_ring_flesh',
    kindReady: 'instrument_flesh_ready',
    kindSpent: 'instrument_flesh_spent',
  },
  {
    id: 'gong',
    name: 'Legion Bronze Muster-Gong',
    style: 'gong',
    biomes: ['warfront', 'ruin', 'durance', 'volcanic', 'flame', 'scald', 'desert', 'steppes', 'butteland'],
    voice: 'toll',
    accentColor: '#f0b84c',
    frameColor: '#5c422c',
    ringKind: 'muster_ring_sonic',
    kindReady: 'instrument_gong_ready',
    kindSpent: 'instrument_gong_spent',
  },
  {
    id: 'chime',
    name: 'Ossuary Femur-Carillon',
    style: 'chime',
    biomes: ['grave', 'ossuary', 'sepulcher', 'gloamwood', 'soulway'],
    voice: 'toll',
    accentColor: '#b8e8d8',
    frameColor: '#484a50',
    ringKind: 'muster_ring_bone',
    kindReady: 'instrument_chime_ready',
    kindSpent: 'instrument_chime_spent',
  },
  {
    id: 'drum',
    name: 'Highland Hide War-Drum',
    style: 'drum',
    biomes: ['highland', 'tundra', 'taiga', 'karst', 'borough', 'metropolis', 'courtland', 'manor'],
    voice: 'toll',
    accentColor: '#8ec8f0',
    frameColor: '#6a4c32',
    ringKind: 'muster_ring_drum',
    kindReady: 'instrument_drum_ready',
    kindSpent: 'instrument_drum_spent',
  },
  {
    id: 'spire',
    name: 'Harmonic Tuning-Spire',
    style: 'spire',
    biomes: [
      'crystal', 'cavern', 'rift',
      'aether', 'aether_sanctum', 'aether_spires', 'aether_drift',
      'aether_vesper', 'aether_bastion', 'aether_civitas', 'aether_stream',
    ],
    voice: 'tune',
    accentColor: '#d49cff',
    frameColor: '#685888',
    ringKind: 'muster_ring_spire',
    kindReady: 'instrument_spire_ready',
    kindSpent: 'instrument_spire_spent',
  },
];

export const FALLBACK_MUSTER_INSTRUMENT: MusterInstrumentDef = MUSTER_INSTRUMENTS[1]; // 'gong'

/** Resolve the native instrument for `biome`, or `null` when the biome has no
 *  ambient muster tradition (e.g. open bog/marsh/farmland/beach). Pass
 *  `forceStyle` from future generative micro-tiles (e.g. Depthkin Villa) to
 *  place a bespoke instrument regardless of outer biome. */
export function musterInstrumentForBiome(
  biome?: string,
  forceStyle?: MusterInstrumentStyle,
): MusterInstrumentDef | null {
  if (forceStyle) {
    return MUSTER_INSTRUMENTS.find(m => m.id === forceStyle) ?? FALLBACK_MUSTER_INSTRUMENT;
  }
  if (!biome) return null;
  return MUSTER_INSTRUMENTS.find(m => m.biomes.includes(biome)) ?? null;
}

// --- 7. Category III #11: Sinking / Crumbling Spoil-Coffers ------------------

export type SinkingSubstrate = 'mud' | 'sand' | 'slag' | 'rift';

export interface SinkingCofferTheme {
  id: SinkingSubstrate;
  biomes: string[];
  poolColor: string;
  rimColor: string;
  stageKinds: [string, string, string, string];
  openedKind: string;
  submergedKind: string;
}

function defineSinkingCoffer(
  id: SinkingSubstrate,
  biomes: string[],
  poolColor: string,
  rimColor: string,
): SinkingCofferTheme {
  return {
    id,
    biomes,
    poolColor,
    rimColor,
    stageKinds: [
      `sinking_coffer_${id}_0`,
      `sinking_coffer_${id}_1`,
      `sinking_coffer_${id}_2`,
      `sinking_coffer_${id}_3`,
    ],
    openedKind: `sinking_coffer_${id}_opened`,
    submergedKind: `sinking_coffer_${id}_submerged`,
  };
}

export const FALLBACK_SINKING_COFFER = defineSinkingCoffer(
  'mud',
  ['marsh', 'gloamwood', 'mycelia', 'caul', 'forest', 'grove', 'jungle', 'taiga', 'isle', 'littoral', 'deepsea', 'river', 'field', 'downs', 'farmland', 'garden', 'manor', 'borough', 'metropolis', 'courtland'],
  '#283022',
  '#566246',
);

export const SINKING_COFFER_THEMES: readonly SinkingCofferTheme[] = [
  FALLBACK_SINKING_COFFER,
  defineSinkingCoffer('sand', ['desert', 'steppes', 'butteland', 'beach', 'karst', 'ruin'], '#8e7044', '#c8a66e'),
  defineSinkingCoffer('slag', ['volcanic', 'flame', 'warfront', 'scald', 'durance', 'flesh', 'eldritch'], '#4a1e16', '#ff6e2c'),
  defineSinkingCoffer(
    'rift',
    [
      'grave', 'ossuary', 'sepulcher', 'soulway', 'tundra', 'highland', 'crystal', 'cavern', 'rift',
      'aether', 'aether_sanctum', 'aether_spires', 'aether_drift', 'aether_vesper', 'aether_bastion', 'aether_civitas', 'aether_stream',
    ],
    '#241a38',
    '#9e68e8',
  ),
];

export function sinkingCofferForBiome(biome?: string): SinkingCofferTheme {
  if (!biome) return FALLBACK_SINKING_COFFER;
  return SINKING_COFFER_THEMES.find(t => t.biomes.includes(biome)) ?? FALLBACK_SINKING_COFFER;
}

// --- 8. Category IV #12: Biome Volatile Casks & Spore-Bladders ---------------

/** Honest blast reach (px): drawn danger-ring radius == tested detonation disc. */
export const VOLATILE_CASK_BLAST_RADIUS = 122;

export type VolatileCaskStyle = 'powder_keg' | 'spore_bladder' | 'magma_pod' | 'arc_cell' | 'bile_cyst';

export interface VolatileCaskDef {
  id: VolatileCaskStyle;
  burstMoment: WorldMoment;
  name: string;
  biomes: string[];
  primaryType: DamageType;
  secondaryType?: DamageType;
  statusId: string;
  statusChance: number;
  secondaryStatusId?: string;
  blastImpulse: number;
  bodyColor: string;
  glowColor: string;
  ringKind: string;
  kindIntact: string;
  kindPrimed: string;
  kindSpent: string;
}

function defineVolatileCask(
  id: VolatileCaskStyle,
  burstMoment: WorldMoment,
  name: string,
  biomes: string[],
  primaryType: DamageType,
  secondaryType: DamageType | undefined,
  statusId: string,
  statusChance: number,
  blastImpulse: number,
  bodyColor: string,
  glowColor: string,
  secondaryStatusId?: string,
): VolatileCaskDef {
  return {
    id,
    burstMoment,
    name,
    biomes,
    primaryType,
    secondaryType,
    statusId,
    statusChance,
    secondaryStatusId,
    blastImpulse,
    bodyColor,
    glowColor,
    ringKind: `volatile_cask_ring_${id}`,
    kindIntact: `cask_${id}_intact`,
    kindPrimed: `cask_${id}_primed`,
    kindSpent: `cask_${id}_spent`,
  };
}

export const FALLBACK_VOLATILE_CASK: VolatileCaskDef = defineVolatileCask(
  'powder_keg',
  'kegBursts',
  'Iron-Hooped Blackpowder Keg',
  [
    'borough', 'metropolis', 'courtland', 'manor', 'warfront', 'durance', 'ruin', 'field', 'downs',
    'farmland', 'beach', 'isle', 'littoral', 'river', 'steppes', 'butteland',
  ],
  'fire',
  'physical',
  'burn',
  0.85,
  295,
  '#6e4a30',
  '#ff8a38',
);

export const VOLATILE_CASK_DEFS: readonly VolatileCaskDef[] = [
  FALLBACK_VOLATILE_CASK,
  defineVolatileCask(
    'spore_bladder',
    'bladderBursts',
    'Bloated Marsh Spore-Bladder',
    ['marsh', 'gloamwood', 'mycelia', 'forest', 'grove', 'jungle', 'taiga', 'garden'],
    'chaos',
    undefined,
    'poison',
    0.95,
    205,
    '#3e5e38',
    '#7af26e',
    'disoriented',
  ),
  defineVolatileCask(
    'magma_pod',
    'magmaPodBursts',
    'Pressurized Magma-Pod',
    ['volcanic', 'flame', 'scald', 'desert', 'karst'],
    'fire',
    undefined,
    'burn',
    1.0,
    255,
    '#4a2822',
    '#ff5824',
  ),
  defineVolatileCask(
    'arc_cell',
    'arcCellBursts',
    'Cracked Prismatic Arc-Cell',
    [
      'crystal', 'cavern', 'rift', 'tundra', 'highland', 'deepsea',
      'aether', 'aether_sanctum', 'aether_spires', 'aether_drift',
      'aether_vesper', 'aether_bastion', 'aether_civitas', 'aether_stream',
    ],
    'lightning',
    undefined,
    'shock',
    0.9,
    235,
    '#425874',
    '#66ddff',
  ),
  defineVolatileCask(
    'bile_cyst',
    'bileCystBursts',
    'Throbbing Sanguine Bile-Cyst',
    ['flesh', 'caul', 'eldritch', 'grave', 'ossuary', 'sepulcher', 'soulway'],
    'chaos',
    'physical',
    'bleed',
    0.9,
    240,
    '#681e2c',
    '#e83858',
  ),
];

export function volatileCaskForBiome(biome?: string): VolatileCaskDef {
  if (!biome) return FALLBACK_VOLATILE_CASK;
  return VOLATILE_CASK_DEFS.find(c => c.biomes.includes(biome)) ?? FALLBACK_VOLATILE_CASK;
}

// --- 9. Category IV #13: Dormant Ley-Capacitors (Player-Charged Obelisks) ----

/** Honest turret perimeter reach (px): drawn ground ring == tested arc range. */
export const LEY_TURRET_RADIUS = 235;

export const LEY_CAPACITOR_BIOMES: readonly string[] = [
  'ruin', 'durance', 'warfront', 'highland', 'tundra', 'desert', 'butteland',
  'karst', 'volcanic', 'flame', 'scald', 'grave', 'ossuary', 'sepulcher', 'soulway', 'eldritch',
  'manor', 'borough', 'metropolis', 'courtland',
  'crystal', 'cavern', 'rift',
  'aether', 'aether_sanctum', 'aether_spires', 'aether_drift',
  'aether_vesper', 'aether_bastion', 'aether_civitas', 'aether_stream',
];

export const LEY_TONE_COLORS: Record<DamageType, { core: string; rim: string; statusId: string; statusChance: number }> = {
  physical: { core: '#e6d8be', rim: '#b8a484', statusId: 'bleed', statusChance: 0.7 },
  fire: { core: '#ff8238', rim: '#ffc468', statusId: 'burn', statusChance: 0.85 },
  cold: { core: '#74d8ff', rim: '#cff2ff', statusId: 'chill', statusChance: 1.0 },
  lightning: { core: '#ffe868', rim: '#78d8ff', statusId: 'shock', statusChance: 0.8 },
  chaos: { core: '#c868ff', rim: '#88e8a8', statusId: 'poison', statusChance: 0.8 },
};

export function leyCapacitorEligibleForBiome(biome?: string, forceSpawn = false): boolean {
  if (forceSpawn) return true;
  if (!biome) return false;
  return LEY_CAPACITOR_BIOMES.includes(biome);
}

export function leyCapacitorDoodadKind(stage: 0 | 1 | 2 | 3 | 4, tone: DamageType): string {
  if (stage === 0) return 'ley_cap_dormant';
  if (stage === 4) return 'ley_cap_fused';
  if (stage === 3) return `ley_cap_active_${tone}`;
  return `ley_cap_charge_${stage}_${tone}`;
}

export function leyCapacitorRingKind(tone: DamageType): string {
  return `ley_turret_ring_${tone}`;
}

// --- 10. Category IV #14: Chocked Deadfalls & Suspended Chandeliers ----------

export type DeadfallStyle = 'timber_stack' | 'ridge_boulder' | 'bone_chandelier' | 'slag_ladle';

export interface DeadfallDef {
  id: DeadfallStyle;
  releaseCue: WorldMoment;
  name: string;
  biomes: string[];
  riderId: string;
  laneLength: number;
  speed: number;
  delaySec: number;
  chockOffset: number;
  accentColor: string;
  chockColor: string;
  cradleKind: string;
  chockKind: string;
  grooveKind: string;
  spentKind: string;
}

function defineDeadfall(
  id: DeadfallStyle,
  name: string,
  biomes: string[],
  riderId: string,
  laneLength: number,
  speed: number,
  chockOffset: number,
  accentColor: string,
  chockColor: string,
  releaseCue: WorldMoment = 'deadfallLoosed',
): DeadfallDef {
  return {
    id,
    name,
    biomes,
    riderId,
    laneLength,
    speed,
    delaySec: 0.32,
    releaseCue,
    chockOffset,
    accentColor,
    chockColor,
    cradleKind: `deadfall_cradle_${id}`,
    chockKind: `deadfall_chock_${id}`,
    grooveKind: `deadfall_groove_${id}`,
    spentKind: `deadfall_spent_${id}`,
  };
}

export const FALLBACK_DEADFALL: DeadfallDef = defineDeadfall(
  'timber_stack',
  'Wedged Quarry Timber-Stack',
  [
    'forest', 'grove', 'jungle', 'taiga', 'gloamwood', 'marsh', 'mycelia',
    'garden', 'river', 'isle', 'littoral', 'farmland', 'field', 'downs', 'manor', 'borough', 'metropolis', 'courtland',
  ],
  'deadfall_logs',
  255,
  265,
  -22,
  '#c89456',
  '#e0aa5e',
  'timberWedgeSplits',
);

export const DEADFALL_DEFS: readonly DeadfallDef[] = [
  FALLBACK_DEADFALL,
  defineDeadfall(
    'ridge_boulder',
    'Chocked Scree-Boulder',
    [
      'highland', 'tundra', 'desert', 'steppes', 'butteland', 'karst', 'cavern',
      'crystal', 'beach', 'deepsea', 'rift',
      'aether', 'aether_sanctum', 'aether_spires', 'aether_drift',
      'aether_vesper', 'aether_bastion', 'aether_civitas', 'aether_stream',
    ],
    'deadfall_boulder',
    275,
    275,
    -23,
    '#9ea8b4',
    '#d8a45c',
  ),
  defineDeadfall(
    'bone_chandelier',
    'Chain-Hung Ossuary Chandelier',
    ['grave', 'ossuary', 'sepulcher', 'soulway', 'ruin', 'durance', 'warfront'],
    'deadfall_chandelier',
    225,
    250,
    -26,
    '#d8ceb8',
    '#9aa8b8',
    'boneShackleParts',
  ),
  defineDeadfall(
    'slag_ladle',
    'Tipping Foundry Slag-Crucible',
    ['volcanic', 'flame', 'scald', 'flesh', 'caul', 'eldritch'],
    'deadfall_slag_wave',
    240,
    255,
    -22,
    '#ff6e2c',
    '#c87844',
    'slagLadleTips',
  ),
];

export function deadfallForBiome(biome?: string, forceStyle?: DeadfallStyle): DeadfallDef {
  if (forceStyle) return DEADFALL_DEFS.find(d => d.id === forceStyle) ?? FALLBACK_DEADFALL;
  if (!biome) return FALLBACK_DEADFALL;
  return DEADFALL_DEFS.find(d => d.biomes.includes(biome)) ?? FALLBACK_DEADFALL;
}

// --- 11. Category V #15: Fallen Adventurer Micro-Scenes ----------------------

export type FallenAdventurerId = 'shieldbearer' | 'arcanist' | 'zealot' | 'outrider';

export interface FallenAdventurerDef {
  id: FallenAdventurerId;
  name: string;
  biomes: readonly string[];
  targetCategories: readonly ItemCategory[];
  preferredDefense?: 'armor' | 'evasion' | 'energyShield';
  guaranteesGem?: boolean;
  guaranteesEssence?: boolean;
  echoPool: readonly string[];
  primaryColor: string;
  accentColor: string;
  kindReady: string;
  kindSpent: string;
}

export const FALLEN_ADVENTURER_DEFS: readonly FallenAdventurerDef[] = [
  {
    id: 'shieldbearer',
    name: 'Pinned Vanguard Shieldbearer',
    biomes: ['warfront', 'ruin', 'durance', 'highland', 'karst', 'field', 'downs', 'farmland', 'borough', 'manor'],
    targetCategories: ['chest', 'helmet', 'gloves'],
    preferredDefense: 'armor',
    echoPool: ['barrow_swordsaint', 'skeleton_warrior'],
    primaryColor: '#7a8694',
    accentColor: '#e2b866',
    kindReady: 'fallen_shieldbearer_ready',
    kindSpent: 'fallen_shieldbearer_spent',
  },
  {
    id: 'arcanist',
    name: 'Rime-Scorched Arcanist',
    biomes: [
      'tundra', 'crystal', 'cavern', 'rift', 'volcanic', 'flame',
      'aether', 'aether_sanctum', 'aether_spires', 'aether_drift', 'aether_vesper', 'aether_bastion', 'aether_civitas',
    ],
    targetCategories: ['helmet', 'chest', 'gloves'],
    preferredDefense: 'energyShield',
    guaranteesGem: true,
    echoPool: ['skeleton_mage', 'blade_wraith'],
    primaryColor: '#486898',
    accentColor: '#68e2ff',
    kindReady: 'fallen_arcanist_ready',
    kindSpent: 'fallen_arcanist_spent',
  },
  {
    id: 'zealot',
    name: 'Fallen Reliquary Zealot',
    biomes: ['grave', 'ossuary', 'sepulcher', 'flesh', 'caul', 'gloamwood', 'mycelia'],
    targetCategories: ['relic', 'amulet', 'ring', 'belt'],
    guaranteesEssence: true,
    echoPool: ['skeletal_cleric', 'blade_wraith'],
    primaryColor: '#6e3a4c',
    accentColor: '#f0c868',
    kindReady: 'fallen_zealot_ready',
    kindSpent: 'fallen_zealot_spent',
  },
  {
    id: 'outrider',
    name: 'Wayfarer Outrider',
    biomes: ['forest', 'grove', 'jungle', 'taiga', 'garden', 'marsh', 'desert', 'steppes', 'butteland', 'beach', 'river', 'isle', 'littoral'],
    targetCategories: ['boots', 'legs', 'belt', 'gloves'],
    preferredDefense: 'evasion',
    echoPool: ['skeleton_archer', 'night_hunter'],
    primaryColor: '#546e48',
    accentColor: '#9ce070',
    kindReady: 'fallen_outrider_ready',
    kindSpent: 'fallen_outrider_spent',
  },
];

export function fallenAdventurerForBiome(biome?: string, rollOffset = 0): FallenAdventurerDef {
  if (biome) {
    const matches = FALLEN_ADVENTURER_DEFS.filter(f => f.biomes.includes(biome));
    if (matches.length > 0) {
      return matches[Math.abs(rollOffset) % matches.length]!;
    }
  }
  return FALLEN_ADVENTURER_DEFS[Math.abs(rollOffset) % FALLEN_ADVENTURER_DEFS.length]!;
}

// --- 12. Category V #16: Active Turf-Clashes & Cornered Mules ----------------

export type CorneredCaravanStyle = 'pack_ox' | 'sled_elk' | 'pilgrim_steward';

export interface CorneredCaravanDef {
  id: CorneredCaravanStyle;
  name: string;
  allyName: string;
  allyMonsterId: string;
  biomes: readonly string[];
  sheltersSoul: boolean;
  frameColor: string;
  accentColor: string;
  kindIntact: string;
  kindSaved: string;
  kindWrecked: string;
}

export const FALLBACK_CARAVAN: CorneredCaravanDef = {
  id: 'pack_ox',
  name: 'Cornered Supply-Wain',
  allyName: 'Laden Pack-Ox',
  allyMonsterId: 'plow_ox',
  biomes: [
    'field', 'downs', 'farmland', 'forest', 'grove', 'jungle', 'garden', 'marsh',
    'gloamwood', 'mycelia', 'desert', 'steppes', 'butteland', 'beach', 'river', 'isle', 'littoral',
  ],
  sheltersSoul: false,
  frameColor: '#7a5838',
  accentColor: '#f0b858',
  kindIntact: 'caravan_wain_intact',
  kindSaved: 'caravan_wain_saved',
  kindWrecked: 'caravan_wain_wrecked',
};

export const CORNERED_CARAVAN_DEFS: readonly CorneredCaravanDef[] = [
  FALLBACK_CARAVAN,
  {
    id: 'sled_elk',
    name: 'Cornered Provision-Sledge',
    allyName: 'Harnessed Sled-Elk',
    allyMonsterId: 'taiga_elk',
    biomes: ['tundra', 'highland', 'taiga', 'alpine'],
    sheltersSoul: false,
    frameColor: '#5c6c7c',
    accentColor: '#78dcff',
    kindIntact: 'caravan_sledge_intact',
    kindSaved: 'caravan_sledge_saved',
    kindWrecked: 'caravan_sledge_wrecked',
  },
  {
    id: 'pilgrim_steward',
    name: 'Besieged Wayfarer Envoy',
    allyName: 'Besieged Wayfarer',
    allyMonsterId: 'wayfarer_pilgrim',
    biomes: [
      'ruin', 'grave', 'ossuary', 'sepulcher', 'warfront', 'durance', 'crystal', 'karst', 'cavern',
      'volcanic', 'flame', 'flesh', 'caul', 'rift', 'borough', 'manor',
      'aether', 'aether_sanctum', 'aether_spires', 'aether_drift', 'aether_vesper', 'aether_bastion', 'aether_civitas',
    ],
    sheltersSoul: true,
    frameColor: '#645c6e',
    accentColor: '#ffd878',
    kindIntact: 'caravan_envoy_intact',
    kindSaved: 'caravan_envoy_saved',
    kindWrecked: 'caravan_envoy_wrecked',
  },
];

export function corneredCaravanForBiome(biome?: string): CorneredCaravanDef {
  if (!biome) return FALLBACK_CARAVAN;
  return CORNERED_CARAVAN_DEFS.find(c => c.biomes.includes(biome)) ?? FALLBACK_CARAVAN;
}

// --- 13. Category V #17: Ravenous Root-Maws & Carrion Totems -----------------

export type RavenousMawStyle = 'root_maw' | 'carrion_idol' | 'slag_gullet';

export const RAVENOUS_MAW_RADIUS = 175;

export interface RavenousMawDef {
  id: RavenousMawStyle;
  name: string;
  biomes: readonly string[];
  siphonProfile: 'flesh' | 'ritual';
  bodyColor: string;
  gulletColor: string;
  stageKinds: readonly [string, string, string, string];
  bloomKind: string;
  ringKind: string;
}

export const FALLBACK_RAVENOUS_MAW: RavenousMawDef = {
  id: 'root_maw',
  name: 'Ravenous Strangler-Maw',
  biomes: [
    'forest', 'grove', 'jungle', 'taiga', 'garden', 'gloamwood', 'mycelia',
    'marsh', 'field', 'downs', 'farmland', 'river', 'isle', 'littoral',
  ],
  siphonProfile: 'flesh',
  bodyColor: '#3c5e34',
  gulletColor: '#d84268',
  stageKinds: ['maw_plant_0', 'maw_plant_1', 'maw_plant_2', 'maw_plant_3'],
  bloomKind: 'maw_plant_bloom',
  ringKind: 'maw_ring_plant',
};

export const RAVENOUS_MAW_DEFS: readonly RavenousMawDef[] = [
  FALLBACK_RAVENOUS_MAW,
  {
    id: 'carrion_idol',
    name: 'Ossuary Carrion-Idol',
    biomes: ['grave', 'ossuary', 'sepulcher', 'flesh', 'caul', 'ruin', 'warfront', 'durance', 'borough', 'manor'],
    siphonProfile: 'flesh',
    bodyColor: '#8c8478',
    gulletColor: '#e62848',
    stageKinds: ['maw_idol_0', 'maw_idol_1', 'maw_idol_2', 'maw_idol_3'],
    bloomKind: 'maw_idol_bloom',
    ringKind: 'maw_ring_idol',
  },
  {
    id: 'slag_gullet',
    name: 'Crucible Slag-Gullet',
    biomes: [
      'volcanic', 'flame', 'desert', 'steppes', 'butteland', 'beach', 'highland', 'tundra',
      'crystal', 'cavern', 'karst', 'rift', 'deepsea',
      'aether', 'aether_sanctum', 'aether_spires', 'aether_drift', 'aether_vesper', 'aether_bastion', 'aether_civitas',
    ],
    siphonProfile: 'ritual',
    bodyColor: '#584e5e',
    gulletColor: '#ff7a32',
    stageKinds: ['maw_gullet_0', 'maw_gullet_1', 'maw_gullet_2', 'maw_gullet_3'],
    bloomKind: 'maw_gullet_bloom',
    ringKind: 'maw_ring_gullet',
  },
];

export function ravenousMawForBiome(biome?: string): RavenousMawDef {
  if (!biome) return FALLBACK_RAVENOUS_MAW;
  return RAVENOUS_MAW_DEFS.find(m => m.biomes.includes(biome)) ?? FALLBACK_RAVENOUS_MAW;
}

export function ravenousMawStageForKills(kills: number, requiredKills: number): 0 | 1 | 2 | 3 {
  if (kills <= 0) return 0;
  const frac = kills / Math.max(1, requiredKills);
  if (frac >= 0.8) return 3;
  if (frac >= 0.48) return 2;
  return 1;
}

export function ravenousMawRingKind(mawDef: RavenousMawDef, kills: number): string {
  const clamped = Math.max(0, Math.min(5, Math.floor(kills)));
  return clamped <= 0 ? mawDef.ringKind : `${mawDef.ringKind}_${clamped}`;
}

// --- 14. Category VI #19: Sky-Reflecting Scrying Pools -----------------------

export type ScryingPoolStyle = 'sun_mirror' | 'sylvan_bowl' | 'astral_font';

export interface ScryingPoolDef {
  id: ScryingPoolStyle;
  name: string;
  biomes: readonly string[];
  rimColor: string;
  dayColor: string;
  nightColor: string;
  kindDay: string;
  kindNight: string;
  kindRippled: string;
  kindSpent: string;
}

const SHELTERED_SCRYING_BIOMES = new Set<string>([
  'cavern', 'karst', 'crystal', 'ossuary', 'sepulcher', 'durance',
]);

export function scryingPoolEligibleForBiome(biome?: string, skySheltered = false): boolean {
  if (skySheltered) return false;
  if (biome && SHELTERED_SCRYING_BIOMES.has(biome)) return false;
  return true;
}

export const FALLBACK_SCRYING_POOL: ScryingPoolDef = {
  id: 'sun_mirror',
  name: 'Astrolabe Scrying Basin',
  biomes: [
    'field', 'downs', 'farmland', 'manor', 'borough', 'metropolis', 'courtland',
    'desert', 'steppes', 'butteland', 'beach', 'highland', 'volcanic', 'flame', 'warfront', 'scald',
  ],
  rimColor: '#c8a668',
  dayColor: '#ffe68c',
  nightColor: '#9c86ff',
  kindDay: 'scrying_sun_day',
  kindNight: 'scrying_sun_night',
  kindRippled: 'scrying_sun_rippled',
  kindSpent: 'scrying_sun_spent',
};

export const SCRYING_POOL_DEFS: readonly ScryingPoolDef[] = [
  FALLBACK_SCRYING_POOL,
  {
    id: 'sylvan_bowl',
    name: 'Moonstone Root-Mirror',
    biomes: [
      'forest', 'grove', 'jungle', 'taiga', 'garden', 'gloamwood', 'mycelia',
      'marsh', 'river', 'isle', 'littoral', 'deepsea', 'caul', 'flesh',
    ],
    rimColor: '#8aa498',
    dayColor: '#8ef6ff',
    nightColor: '#b08aff',
    kindDay: 'scrying_sylvan_day',
    kindNight: 'scrying_sylvan_night',
    kindRippled: 'scrying_sylvan_rippled',
    kindSpent: 'scrying_sylvan_spent',
  },
  {
    id: 'astral_font',
    name: 'Celestial Orrery Laver',
    biomes: [
      'tundra', 'ruin', 'grave', 'soulway', 'rift', 'eldritch',
      'aether', 'aether_sanctum', 'aether_spires', 'aether_drift',
      'aether_vesper', 'aether_bastion', 'aether_civitas', 'aether_stream',
    ],
    rimColor: '#d4dce8',
    dayColor: '#fff0a8',
    nightColor: '#84b2ff',
    kindDay: 'scrying_astral_day',
    kindNight: 'scrying_astral_night',
    kindRippled: 'scrying_astral_rippled',
    kindSpent: 'scrying_astral_spent',
  },
];

export function scryingPoolForBiome(biome?: string): ScryingPoolDef {
  if (!biome) return FALLBACK_SCRYING_POOL;
  return SCRYING_POOL_DEFS.find(p => p.biomes.includes(biome)) ?? FALLBACK_SCRYING_POOL;
}

// --- 15. Category VI #20: Glimmer-Foxes, Lantern-Moths & Starlight Owlets ----

export type GlimmerGuideStyle = 'glimmer_fox' | 'lantern_moth' | 'astral_owlet';

export interface GlimmerGuideDef {
  id: GlimmerGuideStyle;
  name: string;
  biomes: readonly string[];
  bodyColor: string;
  glowColor: string;
  kindPerched: string;
  kindBound: string;
  kindWait: string;
}

export const FALLBACK_GLIMMER_GUIDE: GlimmerGuideDef = {
  id: 'glimmer_fox',
  name: 'Wayside Glimmer-Fox',
  biomes: [
    'forest', 'grove', 'taiga', 'garden', 'field', 'downs', 'farmland',
    'manor', 'borough', 'metropolis', 'courtland', 'highland', 'tundra', 'ruin', 'warfront',
  ],
  bodyColor: '#ffcf86',
  glowColor: '#8cf4ff',
  kindPerched: 'guide_fox_perched',
  kindBound: 'guide_fox_bound',
  kindWait: 'guide_fox_wait',
};

export const GLIMMER_GUIDE_DEFS: readonly GlimmerGuideDef[] = [
  FALLBACK_GLIMMER_GUIDE,
  {
    id: 'lantern_moth',
    name: 'Phosphor Lantern-Moth',
    biomes: [
      'gloamwood', 'mycelia', 'marsh', 'jungle', 'cavern', 'karst', 'crystal',
      'caul', 'flesh', 'ossuary', 'durance', 'volcanic', 'flame', 'scald',
    ],
    bodyColor: '#b8f6d4',
    glowColor: '#d89eff',
    kindPerched: 'guide_moth_perched',
    kindBound: 'guide_moth_bound',
    kindWait: 'guide_moth_wait',
  },
  {
    id: 'astral_owlet',
    name: 'Starlight Way-Owlet',
    biomes: [
      'desert', 'steppes', 'butteland', 'beach', 'isle', 'littoral', 'deepsea', 'river',
      'grave', 'sepulcher', 'soulway', 'rift', 'eldritch',
      'aether', 'aether_sanctum', 'aether_spires', 'aether_drift',
      'aether_vesper', 'aether_bastion', 'aether_civitas', 'aether_stream',
    ],
    bodyColor: '#e8eefc',
    glowColor: '#ffe28a',
    kindPerched: 'guide_owlet_perched',
    kindBound: 'guide_owlet_bound',
    kindWait: 'guide_owlet_wait',
  },
];

export function glimmerGuideForBiome(biome?: string): GlimmerGuideDef {
  if (!biome) return FALLBACK_GLIMMER_GUIDE;
  return GLIMMER_GUIDE_DEFS.find(g => g.biomes.includes(biome)) ?? FALLBACK_GLIMMER_GUIDE;
}

// --- 16. Category VI #21: Wild Font Shards (Field Memory Transmuter) ---------

export type WildFontShardStyle = 'ley_splinter' | 'void_splinter' | 'aether_splinter';

export interface WildFontShardDef {
  id: WildFontShardStyle;
  name: string;
  biomes: readonly string[];
  crystalColor: string;
  coreColor: string;
  kindReady: string;
  kindSpent: string;
  kindShattered: string;
}

export const FALLBACK_WILD_FONT_SHARD: WildFontShardDef = {
  id: 'ley_splinter',
  name: 'Wild Font Splinter',
  biomes: [
    'forest', 'grove', 'jungle', 'taiga', 'garden', 'field', 'downs', 'farmland',
    'manor', 'borough', 'metropolis', 'courtland', 'river', 'isle', 'littoral', 'highland',
  ],
  crystalColor: '#b894f6',
  coreColor: '#ffe082',
  kindReady: 'font_shard_ley_ready',
  kindSpent: 'font_shard_ley_spent',
  kindShattered: 'font_shard_ley_shattered',
};

export const WILD_FONT_SHARD_DEFS: readonly WildFontShardDef[] = [
  FALLBACK_WILD_FONT_SHARD,
  {
    id: 'void_splinter',
    name: 'Rift-Scarred Font Shard',
    biomes: [
      'gloamwood', 'mycelia', 'marsh', 'grave', 'ossuary', 'sepulcher', 'ruin',
      'caul', 'flesh', 'rift', 'eldritch', 'durance', 'volcanic', 'flame', 'warfront', 'scald',
    ],
    crystalColor: '#d068ff',
    coreColor: '#ff7ca8',
    kindReady: 'font_shard_void_ready',
    kindSpent: 'font_shard_void_spent',
    kindShattered: 'font_shard_void_shattered',
  },
  {
    id: 'aether_splinter',
    name: 'Astral Font Monolith',
    biomes: [
      'tundra', 'desert', 'steppes', 'butteland', 'beach', 'cavern', 'karst', 'crystal', 'deepsea', 'soulway',
      'aether', 'aether_sanctum', 'aether_spires', 'aether_drift',
      'aether_vesper', 'aether_bastion', 'aether_civitas', 'aether_stream',
    ],
    crystalColor: '#7ce4ff',
    coreColor: '#ffe898',
    kindReady: 'font_shard_aether_ready',
    kindSpent: 'font_shard_aether_spent',
    kindShattered: 'font_shard_aether_shattered',
  },
];

export function wildFontShardForBiome(biome?: string): WildFontShardDef {
  if (!biome) return FALLBACK_WILD_FONT_SHARD;
  return WILD_FONT_SHARD_DEFS.find(s => s.biomes.includes(biome)) ?? FALLBACK_WILD_FONT_SHARD;
}

// --- 17. Category VI #22: 3-Spire Geode Chimes (5-Second Passing Riddle) -----

export type GeodeChimeStyle = 'amethyst' | 'prism_rime' | 'sun_topaz';

export interface GeodeChimeDef {
  id: GeodeChimeStyle;
  prefix: 'amethyst' | 'rime' | 'topaz';
  name: string;
  biomes: readonly string[];
  shellColor: string;
  crystalColor: string;
  glowColor: string;
  heartSealedKind: string;
  heartOpenKind: string;
}

export const FALLBACK_GEODE_CHIME: GeodeChimeDef = {
  id: 'amethyst',
  prefix: 'amethyst',
  name: 'Resonant Amethyst Geode',
  biomes: [
    'cavern', 'karst', 'crystal', 'rift', 'gloamwood', 'mycelia', 'marsh',
    'grave', 'ossuary', 'sepulcher', 'ruin', 'caul', 'flesh', 'durance', 'eldritch',
  ],
  shellColor: '#564c64',
  crystalColor: '#c482ff',
  glowColor: '#f2c6ff',
  heartSealedKind: 'geode_heart_amethyst_sealed',
  heartOpenKind: 'geode_heart_amethyst_open',
};

export const GEODE_CHIME_DEFS: readonly GeodeChimeDef[] = [
  FALLBACK_GEODE_CHIME,
  {
    id: 'prism_rime',
    prefix: 'rime',
    name: 'Singing Frost-Prism Geode',
    biomes: [
      'tundra', 'highland', 'taiga', 'isle', 'littoral', 'deepsea', 'river', 'soulway',
      'aether', 'aether_sanctum', 'aether_spires', 'aether_drift',
      'aether_vesper', 'aether_bastion', 'aether_civitas', 'aether_stream',
    ],
    shellColor: '#4e5e70',
    crystalColor: '#6ce2ff',
    glowColor: '#d8fbff',
    heartSealedKind: 'geode_heart_rime_sealed',
    heartOpenKind: 'geode_heart_rime_open',
  },
  {
    id: 'sun_topaz',
    prefix: 'topaz',
    name: 'Solar Topaz Chime-Geode',
    biomes: [
      'desert', 'steppes', 'butteland', 'beach', 'volcanic', 'flame', 'warfront', 'scald',
      'forest', 'grove', 'jungle', 'garden', 'field', 'downs', 'farmland',
      'manor', 'borough', 'metropolis', 'courtland',
    ],
    shellColor: '#665444',
    crystalColor: '#ffbe4e',
    glowColor: '#fff0a6',
    heartSealedKind: 'geode_heart_topaz_sealed',
    heartOpenKind: 'geode_heart_topaz_open',
  },
];

export function geodeChimeForBiome(biome?: string): GeodeChimeDef {
  if (!biome) return FALLBACK_GEODE_CHIME;
  return GEODE_CHIME_DEFS.find(g => g.biomes.includes(biome)) ?? FALLBACK_GEODE_CHIME;
}

export function geodeProngKind(def: GeodeChimeDef, rankZeroBased: number, lit: boolean): string {
  const rank = Math.max(1, Math.min(3, rankZeroBased + 1));
  return `geode_prong_${def.prefix}_${rank}_${lit ? 'lit' : 'unlit'}`;
}

// --- 4. Doodad Rules, Visuals & Transit Registrations ------------------------

export const FIELD_CURIO_DOODAD_VISUALS: Record<string, DoodadVisualDef> = {
  // Ritual Altar plinth lifecycle
  ritual_plinth_buried: {
    painter: 'ritualPlinth',
    order: 45, // sits directly beneath obscuring pots (order 52) while corner runes peek out
    shadow: 0.35,
    params: { state: 'buried' },
    light: { radius: -1.5, color: '#e88448', intensity: 0.11, flicker: 1.2 },
  },
  ritual_plinth_ready: {
    painter: 'ritualPlinth',
    order: 53,
    shadow: 0.55,
    params: { state: 'ready' },
    light: { radius: -2.4, color: '#e88a4e', intensity: 0.3, flicker: 1.5 },
  },
  ritual_plinth_cursed: {
    painter: 'ritualPlinth',
    order: 53,
    shadow: 0.6,
    params: { state: 'cursed' },
    light: { radius: -3.0, color: '#d83cff', intensity: 0.42, flicker: 3.4 },
  },
  ritual_plinth_sanctified: {
    painter: 'ritualPlinth',
    order: 53,
    shadow: 0.5,
    params: { state: 'sanctified' },
    light: { radius: -2.2, color: '#ffd878', intensity: 0.28, flicker: 0.8 },
  },
  ritual_plinth_spent: {
    painter: 'ritualPlinth',
    order: 50,
    shadow: 0.4,
    params: { state: 'spent' },
  },
  // Perimeter wave braziers (wordless 1 -> 2 -> 3 cursed wave progress)
  ritual_brazier_cold: {
    painter: 'campfire',
    order: 53,
    shadow: 0.45,
    params: { bowl: true, cold: true },
  },
  ritual_brazier_lit: {
    painter: 'campfire',
    order: 53,
    shadow: 0.5,
    longShadow: 0.55,
    params: { bowl: true, flame: '#cc73dd', fuel: '#ffa951' },
    light: { radius: -4.2, color: '#d478b1', intensity: 0.48, flicker: 2.4 },
  },
  // Ground containment sigil & 3 ley-spokes connecting braziers to cursed plinth
  ritual_sigil_ring_0: { painter: 'ritualSigilRing', order: 29, params: { litCount: 0 } },
  ritual_sigil_ring_1: { painter: 'ritualSigilRing', order: 29, params: { litCount: 1 } },
  ritual_sigil_ring_2: { painter: 'ritualSigilRing', order: 29, params: { litCount: 2 } },
  ritual_sigil_ring_3: { painter: 'ritualSigilRing', order: 29, params: { litCount: 3 } },
  ritual_sigil_spent:  { painter: 'ritualSigilRing', order: 29, params: { spent: true } },
  // Category I #1: Iron-Banded Ossuary Caskets (3 -> 2 -> 1 -> 0 straps)
  casket_strapped_3: {
    painter: 'casketEffigy',
    order: 53,
    shadow: 0.55,
    longShadow: 0.7,
    params: { straps: 3 },
  },
  casket_strapped_2: {
    painter: 'casketEffigy',
    order: 53,
    shadow: 0.55,
    longShadow: 0.7,
    params: { straps: 2 },
    light: { radius: -1.4, color: '#ffd884', intensity: 0.1, flicker: 1.2 },
  },
  casket_strapped_1: {
    painter: 'casketEffigy',
    order: 53,
    shadow: 0.55,
    longShadow: 0.7,
    params: { straps: 1 },
    light: { radius: -1.8, color: '#ffd884', intensity: 0.18, flicker: 1.8 },
  },
  casket_open: {
    painter: 'casketEffigy',
    order: 48,
    shadow: 0.35,
    params: { straps: 0 },
  },
  // Category I #3: Scavenger-Circled Shallow Graves + Perched Crows
  scavenger_grave: {
    painter: 'scavengerGrave',
    bakeWhole: 'static',
    order: 51,
    shadow: 0.4,
    params: { dug: false },
  },
  scavenger_grave_dug: {
    painter: 'scavengerGrave',
    bakeWhole: 'static',
    order: 44,
    params: { dug: true },
  },
  grave_perched_crow: {
    painter: 'perchedCrow',
    order: 54,
    shadow: 0.3,
  },
  // Category I #4: Glitter-Hoard Rocks & Beetle Logs
  glitter_hoard_stone: {
    painter: 'glitterHoard',
    order: 52,
    shadow: 0.45,
    params: { form: 'stone' },
    surfaceMotion: { kind:'glint', color:'#ffe18a', size:.37, anchors:[[.88,.23],[.60,.70],[.17,.88]] },
  },
  glitter_hoard_log: {
    painter: 'glitterHoard',
    order: 52,
    shadow: 0.45,
    params: { form: 'log' },
    surfaceMotion: { kind:'glint', color:'#ffdf8a', size:.37, anchors:[[.76,-.18],[.94,.03],[.80,.20]] },
  },
};

// Register Ritual Plinth + Brazier rules
registerDoodadRule('ritual_plinth_buried', {
  overlap: 'inert', blocksMove: false, blocksShot: false, spacing: 220,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
});
for (const kind of ['ritual_plinth_ready', 'ritual_plinth_cursed', 'ritual_plinth_sanctified']) {
  registerDoodadRule(kind, {
    overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 220,
    forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
  });
}
registerDoodadRule('ritual_plinth_spent', {
  overlap: 'inert', blocksMove: false, blocksShot: false, spacing: 220,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
});
for (const kind of ['ritual_brazier_cold', 'ritual_brazier_lit']) {
  registerDoodadRule(kind, {
    overlap: 'solid', blocksMove: true, blocksShot: false, bodyScale: 0.75, spacing: 0,
  });
}
for (const kind of ['ritual_sigil_ring_0', 'ritual_sigil_ring_1', 'ritual_sigil_ring_2', 'ritual_sigil_ring_3', 'ritual_sigil_spent']) {
  registerDoodadRule(kind, { overlap: 'inert', blocksMove: false, blocksShot: false, spacing: 0 });
}

// Register Ossuary Caskets
for (const kind of ['casket_strapped_3', 'casket_strapped_2', 'casket_strapped_1']) {
  registerDoodadRule(kind, {
    overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 220,
    forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
  });
}
registerDoodadRule('casket_open', {
  overlap: 'inert', blocksMove: false, blocksShot: false, spacing: 220,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
});

// Register Element-Choked Waystones across wear stages + unsealed face
for (const ws of WAYSTONE_SEALS) {
  for (let w = 0; w < 4; w++) {
    const kind = ws.wearKinds[w];
    FIELD_CURIO_DOODAD_VISUALS[kind] = {
      painter: 'sealedWaystone',
      order: 54,
      shadow: 0.55,
      longShadow: 0.95,
      params: { seal: ws.seal, weakTo: ws.weakTo, wear: w, core: ws.coreColor, shell: ws.shellColor },
      light: { radius: -1.9, color: ws.coreColor, intensity: 0.15 + w * 0.04, flicker: 1.2 },
    };
    registerDoodadRule(kind, {
      overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 220,
      forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
    });
  }
  FIELD_CURIO_DOODAD_VISUALS[ws.unsealedKind] = {
    painter: 'sealedWaystone',
    order: 54,
    shadow: 0.5,
    longShadow: 0.95,
    params: { seal: 'unsealed', weakTo: ws.weakTo, core: ws.coreColor, shell: ws.shellColor },
    light: { radius: -2.5, color: ws.coreColor, intensity: 0.32, flicker: 0.8 },
  };
  registerDoodadRule(ws.unsealedKind, {
    overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 220,
    forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
  });
}

// Register Shallow Graves & Perched Crows
registerDoodadRule('scavenger_grave', {
  overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 220,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
});
registerDoodadRule('scavenger_grave_dug', {
  overlap: 'inert', blocksMove: false, blocksShot: false, spacing: 220,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
});
registerDoodadRule('grave_perched_crow', {
  overlap: 'inert', blocksMove: false, blocksShot: false, spacing: 0,
});

// Register Glitter-Hoard Rocks & Logs (pop on walk-over 'touch' or 'hit')
for (const form of Object.values(GLITTER_HOARD_FORMS)) {
  for (const cover of form.covers) registerDoodadRule(cover.kind, {
    overlap:'inert', spacing:180,
    brittle:{on:['hit','touch'], remains:form.remains, color:form.debrisColor},
    dissolve:{material:form.material},
    forbidOn:['water','lava','chasm','bog','swamp'],
  });
}

// Register Category II #5: Wild Alchemist's Stills & Witch-Pots
for (const brew of ALCHEMIST_BREWS) {
  FIELD_CURIO_DOODAD_VISUALS[brew.kindReady] = {
    painter: 'alchemistStill',
    order: 54,
    shadow: 0.52,
    longShadow: 0.72,
    params: {
      vessel: brew.vessel,
      spent: false,
      liquid: brew.liquidColor,
      vapor: brew.vaporColor,
      trim: brew.trimColor,
    },
    light: { radius: -2.2, color: brew.liquidColor, intensity: 0.3, flicker: 1.8 },
  };
  FIELD_CURIO_DOODAD_VISUALS[brew.kindSpent] = {
    painter: 'alchemistStill',
    order: 52,
    shadow: 0.44,
    longShadow: 0.65,
    params: {
      vessel: brew.vessel,
      spent: true,
      liquid: brew.liquidColor,
      vapor: brew.vaporColor,
      trim: brew.trimColor,
    },
  };
  for (const kind of [brew.kindReady, brew.kindSpent]) {
    registerDoodadRule(kind, {
      overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 220,
      forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
    });
  }
}

// Register Category II #6: Battlefield Whetstones, Pitch-Oil Braziers & Frost-Anvils
for (const rack of WEAPON_RACKS) {
  FIELD_CURIO_DOODAD_VISUALS[rack.kindReady] = {
    painter: 'weaponPrepRack',
    order: 53,
    shadow: 0.5,
    longShadow: 0.7,
    params: { style: rack.style, spent: false, accent: rack.accentColor },
    light: {
      radius: rack.style === 'oil' ? -2.6 : -1.9,
      color: rack.accentColor,
      intensity: rack.style === 'oil' ? 0.36 : 0.27,
      flicker: rack.style === 'oil' ? 2.4 : 0.9,
    },
  };
  FIELD_CURIO_DOODAD_VISUALS[rack.kindSpent] = {
    painter: 'weaponPrepRack',
    order: 51,
    shadow: 0.42,
    longShadow: 0.62,
    params: { style: rack.style, spent: true, accent: rack.accentColor },
  };
  for (const kind of [rack.kindReady, rack.kindSpent]) {
    registerDoodadRule(kind, {
      overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 220,
      forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
    });
  }
}

// Register Category II #7: Unlit & Kindled Wayfarer Fire-Rings
export const WAYFARER_WARM_RADIUS = 148;

FIELD_CURIO_DOODAD_VISUALS.wayfarer_fire_cold = {
  painter: 'wayfarerHearth',
  order: 52,
  shadow: 0.44,
  params: { lit: false },
};
FIELD_CURIO_DOODAD_VISUALS.wayfarer_fire_lit = {
  painter: 'wayfarerHearth',
  order: 53,
  shadow: 0.48,
  longShadow: 0.55,
  params: { lit: true },
  light: { radius: WAYFARER_WARM_RADIUS, color: '#ffa24a', intensity: 0.58, flicker: 1.8 },
};
FIELD_CURIO_DOODAD_VISUALS.wayfarer_ember_ring = {
  painter: 'wayfarerEmberRing',
  order: 28,
};

registerDoodadRule('wayfarer_fire_cold', {
  overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 220,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
});
registerDoodadRule('wayfarer_fire_lit', {
  overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 220,
  warms: WAYFARER_WARM_RADIUS,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
});
registerDoodadRule('wayfarer_ember_ring', {
  overlap: 'inert', blocksMove: false, blocksShot: false, spacing: 0,
});

// Register Category III #8: Blood Tithe Chalices (0 -> 1 -> 2 -> spent)
for (let stage = 0; stage < 3; stage++) {
  const kind = `blood_chalice_${stage}`;
  FIELD_CURIO_DOODAD_VISUALS[kind] = {
    painter: 'bloodChalice',
    order: 54,
    shadow: 0.52,
    longShadow: 0.72,
    params: { stage, spent: false },
    light: { radius: -1.9 - stage * 0.4, color: '#e62848', intensity: 0.26 + stage * 0.08, flicker: 1.5 + stage * 0.8 },
  };
  registerDoodadRule(kind, {
    overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 220,
    forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
  });
}
FIELD_CURIO_DOODAD_VISUALS.blood_chalice_spent = {
  painter: 'bloodChalice',
  order: 50,
  shadow: 0.4,
  params: { stage: 0, spent: true },
};
registerDoodadRule('blood_chalice_spent', {
  overlap: 'inert', blocksMove: false, blocksShot: false, spacing: 220,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
});

// Register Category III #9: Three-Chain Iron Cages (calm vs. feral tell, 3->2->1->open)
for (const mood of ['calm', 'feral'] as const) {
  for (let chains = 1; chains <= 3; chains++) {
    const kind = `iron_cage_${mood}_${chains}`;
    FIELD_CURIO_DOODAD_VISUALS[kind] = {
      painter: 'chainedCage',
      order: 54,
      shadow: 0.58,
      longShadow: 0.85,
      params: { mood, chains },
      light: {
        radius: -2.0,
        color: mood === 'calm' ? '#7ce8ff' : '#ff3848',
        intensity: mood === 'calm' ? 0.27 : 0.32,
        flicker: mood === 'calm' ? 0.9 : 3.6,
      },
    };
    registerDoodadRule(kind, {
      overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 220,
      forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
    });
  }
}
FIELD_CURIO_DOODAD_VISUALS.iron_cage_open = {
  painter: 'chainedCage',
  order: 49,
  shadow: 0.36,
  params: { mood: 'calm', chains: 0 },
};
registerDoodadRule('iron_cage_open', {
  overlap: 'inert', blocksMove: false, blocksShot: false, spacing: 220,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
});

// Register Category III #10: Biome-Native Muster Instruments + Challenge Rings
export const MUSTER_RING_RADIUS = 175;
export const MUSTER_LURE_RADIUS = 340;

for (const inst of MUSTER_INSTRUMENTS) {
  FIELD_CURIO_DOODAD_VISUALS[inst.kindReady] = {
    painter: 'musterInstrument',
    order: 54,
    shadow: 0.54,
    longShadow: 0.82,
    params: {
      style: inst.style,
      spent: false,
      accent: inst.accentColor,
      frame: inst.frameColor,
    },
    light: { radius: -2.0, color: inst.accentColor, intensity: 0.28, flicker: 1.4 },
  };
  FIELD_CURIO_DOODAD_VISUALS[inst.kindSpent] = {
    painter: 'musterInstrument',
    order: 52,
    shadow: 0.46,
    longShadow: 0.72,
    params: {
      style: inst.style,
      spent: true,
      accent: inst.accentColor,
      frame: inst.frameColor,
    },
  };
  FIELD_CURIO_DOODAD_VISUALS[inst.ringKind] = {
    painter: 'musterChallengeRing',
    order: 28,
    params: { style: inst.style, accent: inst.accentColor },
  };
  for (const kind of [inst.kindReady, inst.kindSpent]) {
    registerDoodadRule(kind, {
      overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 220,
      forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
    });
  }
  registerDoodadRule(inst.ringKind, {
    overlap: 'inert', blocksMove: false, blocksShot: false, spacing: 0,
  });
}

// Register Category III #11: Sinking / Crumbling Spoil-Coffers
for (const coffer of SINKING_COFFER_THEMES) {
  for (let depth = 0; depth < 4; depth++) {
    const kind = coffer.stageKinds[depth];
    FIELD_CURIO_DOODAD_VISUALS[kind] = {
      painter: 'sinkingCoffer',
      order: 52 - depth,
      shadow: Math.max(0.2, 0.5 - depth * 0.08),
      params: {
        substrate: coffer.id,
        depth,
        state: 'sinking',
        pool: coffer.poolColor,
        rim: coffer.rimColor,
      },
      light: { radius: -1.8, color: '#ffd86b', intensity: Math.max(0.1, 0.28 - depth * 0.05), flicker: 1.8 },
    };
    registerDoodadRule(kind, {
      overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 220,
      forbidOn: ['water', 'lava', 'chasm'],
    });
  }
  FIELD_CURIO_DOODAD_VISUALS[coffer.openedKind] = {
    painter: 'sinkingCoffer',
    order: 49,
    shadow: 0.35,
    params: {
      substrate: coffer.id,
      depth: 1,
      state: 'opened',
      pool: coffer.poolColor,
      rim: coffer.rimColor,
    },
  };
  FIELD_CURIO_DOODAD_VISUALS[coffer.submergedKind] = {
    painter: 'sinkingCoffer',
    order: 45,
    shadow: 0.15,
    params: {
      substrate: coffer.id,
      depth: 4,
      state: 'submerged',
      pool: coffer.poolColor,
      rim: coffer.rimColor,
    },
  };
  for (const kind of [coffer.openedKind, coffer.submergedKind]) {
    registerDoodadRule(kind, {
      overlap: 'inert', blocksMove: false, blocksShot: false, spacing: 220,
      forbidOn: ['water', 'lava', 'chasm'],
    });
  }
}

// Category IV #12: Biome Volatile Casks & Spore-Bladders
for (const cask of VOLATILE_CASK_DEFS) {
  FIELD_CURIO_DOODAD_VISUALS[cask.kindIntact] = {
    painter: 'volatileCask',
    order: 53,
    shadow: 0.5,
    params: { style: cask.id, state: 'intact', body: cask.bodyColor, glow: cask.glowColor },
  };
  FIELD_CURIO_DOODAD_VISUALS[cask.kindPrimed] = {
    painter: 'volatileCask',
    order: 54,
    shadow: 0.56,
    params: { style: cask.id, state: 'primed', body: cask.bodyColor, glow: cask.glowColor },
    light: { radius: -3.2, color: cask.glowColor, intensity: 0.44, flicker: 4.5 },
  };
  FIELD_CURIO_DOODAD_VISUALS[cask.kindSpent] = {
    painter: 'volatileCask',
    order: 32,
    shadow: 0.12,
    params: { style: cask.id, state: 'spent', body: cask.bodyColor, glow: cask.glowColor },
  };
  FIELD_CURIO_DOODAD_VISUALS[cask.ringKind] = {
    painter: 'volatileCaskRing',
    order: 28,
    params: { style: cask.id, glow: cask.glowColor },
  };
  registerDoodadRule(cask.kindIntact, {
    overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 64,
    forbidOn: ['water', 'lava', 'chasm'],
  });
  registerDoodadRule(cask.kindPrimed, {
    overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 64,
    forbidOn: ['water', 'lava', 'chasm'],
  });
  registerDoodadRule(cask.kindSpent, {
    overlap: 'inert', blocksMove: false, blocksShot: false, spacing: 64,
    forbidOn: ['water', 'lava', 'chasm'],
  });
  registerDoodadRule(cask.ringKind, {
    overlap: 'inert', blocksMove: false, blocksShot: false,
  });
}

// Category IV #13: Dormant Ley-Capacitors
FIELD_CURIO_DOODAD_VISUALS.ley_cap_dormant = {
  painter: 'leyCapacitor',
  order: 53,
  shadow: 0.55,
  longShadow: 0.65,
  params: { stage: 0, tone: 'physical', core: '#7a8494', rim: '#525a68' },
};
FIELD_CURIO_DOODAD_VISUALS.ley_cap_fused = {
  painter: 'leyCapacitor',
  order: 50,
  shadow: 0.4,
  longShadow: 0.45,
  params: { stage: 4, tone: 'physical', core: '#3c3a42', rim: '#524e58' },
};
registerDoodadRule('ley_cap_dormant', {
  overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 220,
  forbidOn: ['water', 'lava', 'chasm'],
});
registerDoodadRule('ley_cap_fused', {
  overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 220,
  forbidOn: ['water', 'lava', 'chasm'],
});
for (const tone of DAMAGE_TYPES) {
  const pal = LEY_TONE_COLORS[tone];
  for (const stage of [1, 2, 3] as const) {
    const kind = leyCapacitorDoodadKind(stage, tone);
    FIELD_CURIO_DOODAD_VISUALS[kind] = {
      painter: 'leyCapacitor',
      order: 54,
      shadow: 0.58,
      longShadow: 0.72,
      params: { stage, tone, core: pal.core, rim: pal.rim },
      light: {
        radius: stage === 3 ? -4.8 : -2.2 - stage * 0.6,
        color: pal.core,
        intensity: stage === 3 ? 0.52 : 0.18 + stage * 0.08,
        flicker: stage === 3 ? 2.8 : 1.4,
      },
    };
    registerDoodadRule(kind, {
      overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 220,
      forbidOn: ['water', 'lava', 'chasm'],
    });
  }
  const rKind = leyCapacitorRingKind(tone);
  FIELD_CURIO_DOODAD_VISUALS[rKind] = {
    painter: 'leyTurretRing',
    order: 28,
    params: { tone, core: pal.core, rim: pal.rim },
  };
  registerDoodadRule(rKind, {
    overlap: 'inert', blocksMove: false, blocksShot: false,
  });
}

// Category IV #14: Chocked Deadfalls & Track Riders
for (const df of DEADFALL_DEFS) {
  FIELD_CURIO_DOODAD_VISUALS[df.cradleKind] = {
    painter: 'deadfallCradle',
    order: 54,
    shadow: 0.58,
    params: { style: df.id, state: 'armed', accent: df.accentColor },
    ...(df.id === 'slag_ladle'
      ? { light: { radius: -3.0, color: '#ff6e2c', intensity: 0.36, flicker: 2.0 } }
      : {}),
  };
  FIELD_CURIO_DOODAD_VISUALS[df.spentKind] = {
    painter: 'deadfallCradle',
    order: 48,
    shadow: 0.25,
    params: { style: df.id, state: 'spent', accent: df.accentColor },
  };
  FIELD_CURIO_DOODAD_VISUALS[df.chockKind] = {
    painter: 'deadfallChock',
    order: 53,
    shadow: 0.38,
    params: { style: df.id, chock: df.chockColor, accent: df.accentColor },
  };
  FIELD_CURIO_DOODAD_VISUALS[df.grooveKind] = {
    painter: 'deadfallGroove',
    order: 26,
    params: { style: df.id, accent: df.accentColor, length: df.laneLength },
  };
  registerDoodadRule(df.cradleKind, {
    overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 220,
    forbidOn: ['water', 'lava', 'chasm'],
  });
  registerDoodadRule(df.spentKind, {
    overlap: 'inert', blocksMove: false, blocksShot: false, spacing: 220,
    forbidOn: ['water', 'lava', 'chasm'],
  });
  const chockDissolve = df.id === 'ridge_boulder'
    ? { material: 'stone' as const }
    : df.id === 'bone_chandelier'
      ? { material: 'bone' as const, motion: 'shatter' as const }
      : df.id === 'slag_ladle'
        ? { material: 'iron' as const }
        : { material: 'wood' as const, motion: 'shatter' as const };
  registerDoodadRule(df.chockKind, {
    overlap: 'solid', blocksMove: false, blocksShot: false,
    brittle: { on: ['hit'], color: df.chockColor },
    dissolve: chockDissolve,
    forbidOn: ['water', 'lava', 'chasm'],
  });
  registerDoodadRule(df.grooveKind, {
    overlap: 'inert', blocksMove: false, blocksShot: false,
  });
}

// Deadfall TrackRider visual rows + track rider registrations
// (Note: rect riders carry beamHw/beamHh matching surface.hw/hh per validate.ts!)
FIELD_CURIO_DOODAD_VISUALS.deadfall_logs = {
  painter: 'deadfallRider',
  order: 55,
  shadow: 0.55,
  params: { style: 'timber_stack', beamHw: 18, beamHh: 36, accent: '#c89456' },
};
FIELD_CURIO_DOODAD_VISUALS.deadfall_boulder = {
  painter: 'deadfallRider',
  order: 55,
  shadow: 0.6,
  params: { style: 'ridge_boulder', accent: '#9ea8b4' },
};
FIELD_CURIO_DOODAD_VISUALS.deadfall_chandelier = {
  painter: 'deadfallRider',
  order: 55,
  shadow: 0.55,
  params: { style: 'bone_chandelier', accent: '#d8ceb8' },
};
FIELD_CURIO_DOODAD_VISUALS.deadfall_slag_wave = {
  painter: 'deadfallRider',
  order: 55,
  shadow: 0.45,
  params: { style: 'slag_ladle', beamHw: 20, beamHh: 34, accent: '#ff6e2c' },
  light: { radius: -3.6, color: '#ff6e2c', intensity: 0.48, flicker: 3.0 },
};
for (const rk of ['deadfall_logs', 'deadfall_boulder', 'deadfall_chandelier', 'deadfall_slag_wave']) {
  registerDoodadRule(rk, { overlap: 'inert', blocksMove: false, blocksShot: false });
}

registerTrackRider({
  id: 'deadfall_logs',
  kind: 'deadfall_logs',
  surface: { kind: 'rect', hw: 18, hh: 36 },
  orient: 'radial',
  payload: {
    hit: { base: 34, perLevel: 8.5, type: 'physical' },
    status: { id: 'bleed', chance: 0.85 },
    impulse: 320,
    icdSec: 0.6,
  },
  warnAhead: 150,
  color: '#d8a45c',
});
registerTrackRider({
  id: 'deadfall_boulder',
  kind: 'deadfall_boulder',
  surface: { kind: 'circle', r: 26 },
  spin: 8,
  payload: {
    hit: { base: 38, perLevel: 9.5, type: 'physical' },
    status: { id: 'stun', chance: 0.75 },
    impulse: 360,
    icdSec: 0.6,
  },
  warnAhead: 165,
  color: '#b8c4d0',
});
registerTrackRider({
  id: 'deadfall_chandelier',
  kind: 'deadfall_chandelier',
  surface: { kind: 'circle', r: 27 },
  spin: 5,
  payload: {
    hit: { base: 35, perLevel: 8.8, type: 'physical' },
    status: { id: 'bleed', chance: 0.9 },
    impulse: 300,
    icdSec: 0.6,
  },
  warnAhead: 145,
  color: '#e0d6be',
});
registerTrackRider({
  id: 'deadfall_slag_wave',
  kind: 'deadfall_slag_wave',
  surface: { kind: 'rect', hw: 20, hh: 34 },
  orient: 'radial',
  payload: {
    hit: { base: 32, perLevel: 8.5, type: 'fire' },
    status: { id: 'burn', chance: 1.0 },
    impulse: 290,
    icdSec: 0.55,
  },
  warnAhead: 150,
  color: '#ff7834',
});

// Register Dwell Transit Rings
registerTransit({
  kind: 'curio:ritual_altar',
  dwell: 0.85,
  radius: 68,
  ring: { radius: 28, width: 3.5, color: '#e88a4e' },
});
registerTransit({
  kind: 'curio:shallow_grave',
  dwell: 1.05,
  radius: 66,
  ring: { radius: 26, width: 3, color: '#c8a86a' },
});
registerTransit({
  kind: 'curio:alchemist_still',
  dwell: 0.75,
  radius: 64,
  ring: { radius: 25, width: 3.2, color: '#6ee8b8' },
});
registerTransit({
  kind: 'curio:weapon_rack',
  dwell: 0.55,
  radius: 64,
  ring: { radius: 25, width: 3.2, color: '#f0b860' },
});
registerTransit({
  kind: 'curio:wayfarer_hearth',
  dwell: 0.65,
  radius: 66,
  ring: { radius: 26, width: 3.2, color: '#ff9e48' },
});
registerTransit({
  kind: 'curio:blood_chalice',
  dwell: 0.7,
  radius: 66,
  ring: { radius: 26, width: 3.4, color: '#e62848' },
});
registerTransit({
  kind: 'curio:sinking_coffer',
  dwell: 0.65,
  radius: 68,
  ring: { radius: 26, width: 3.4, color: '#ffd86b' },
});
registerTransit({
  kind: 'curio:fallen_adventurer',
  dwell: 0.7,
  radius: 66,
  ring: { radius: 26, width: 3.2, color: '#e2c488' },
});
registerTransit({
  kind: 'curio:smuggler_camp',
  dwell: 0.65,
  radius: 64,
  ring: { radius: 25, width: 3.2, color: '#d8a85c' },
});

// Category V doodad visuals & rules: Fallen Adventurers, Cornered Caravans, Ravenous Maws & Smuggler Camps
for (const fa of FALLEN_ADVENTURER_DEFS) {
  FIELD_CURIO_DOODAD_VISUALS[fa.kindReady] = {
    painter: 'fallenAdventurer',
    order: 52,
    shadow: 0.45,
    params: { style: fa.id, state: 'ready', primary: fa.primaryColor, accent: fa.accentColor },
    surfaceMotion: { kind:'glint', color:fa.accentColor, size:.29,
      anchors:fa.id === 'arcanist' ? [[.67,-.40]] : fa.id === 'outrider' ? [[.44,-.08]] : [[0,-.05]] },
  };
  FIELD_CURIO_DOODAD_VISUALS[fa.kindSpent] = {
    painter: 'fallenAdventurer',
    order: 49,
    shadow: 0.35,
    params: { style: fa.id, state: 'spent', primary: fa.primaryColor, accent: fa.accentColor },
  };
  registerDoodadRule(fa.kindReady, {
    overlap: 'solid', blocksMove: false, blocksShot: false, spacing: 200,
    forbidOn: ['water', 'lava', 'chasm'],
  });
  registerDoodadRule(fa.kindSpent, {
    overlap: 'inert', blocksMove: false, blocksShot: false, spacing: 200,
    forbidOn: ['water', 'lava', 'chasm'],
  });
}

for (const cv of CORNERED_CARAVAN_DEFS) {
  FIELD_CURIO_DOODAD_VISUALS[cv.kindIntact] = {
    painter: 'caravanWain',
    order: 54,
    shadow: 0.58,
    params: { style: cv.id, state: 'intact', frame: cv.frameColor, accent: cv.accentColor },
    light: { radius: -2.6, color: cv.accentColor, intensity: 0.32, flicker: 2.2 },
  };
  FIELD_CURIO_DOODAD_VISUALS[cv.kindSaved] = {
    painter: 'caravanWain',
    order: 54,
    shadow: 0.55,
    params: { style: cv.id, state: 'saved', frame: cv.frameColor, accent: cv.accentColor },
    light: { radius: -3.2, color: cv.accentColor, intensity: 0.42, flicker: 1.2 },
  };
  FIELD_CURIO_DOODAD_VISUALS[cv.kindWrecked] = {
    painter: 'caravanWain',
    order: 49,
    shadow: 0.35,
    params: { style: cv.id, state: 'wrecked', frame: cv.frameColor, accent: cv.accentColor },
  };
  for (const ck of [cv.kindIntact, cv.kindSaved]) {
    registerDoodadRule(ck, {
      overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 230,
      forbidOn: ['water', 'lava', 'chasm'],
    });
  }
  registerDoodadRule(cv.kindWrecked, {
    overlap: 'inert', blocksMove: false, blocksShot: false, spacing: 230,
    forbidOn: ['water', 'lava', 'chasm'],
  });
}

for (const maw of RAVENOUS_MAW_DEFS) {
  for (let st = 0; st < 4; st++) {
    const sk = maw.stageKinds[st]!;
    FIELD_CURIO_DOODAD_VISUALS[sk] = {
      painter: 'ravenousMaw',
      order: 53,
      shadow: 0.52,
      params: { style: maw.id, stage: st, body: maw.bodyColor, gullet: maw.gulletColor },
      light: { radius: -(2.0 + st * 0.45), color: maw.gulletColor, intensity: 0.22 + st * 0.08, flicker: 1.8 + st * 0.6 },
    };
    registerDoodadRule(sk, {
      overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 230,
      forbidOn: ['water', 'lava', 'chasm'],
    });
  }
  FIELD_CURIO_DOODAD_VISUALS[maw.bloomKind] = {
    painter: 'ravenousMaw',
    order: 52,
    shadow: 0.45,
    params: { style: maw.id, stage: 4, body: maw.bodyColor, gullet: maw.gulletColor },
    light: { radius: -2.2, color: '#ffe07a', intensity: 0.24, flicker: 0.8 },
  };
  registerDoodadRule(maw.bloomKind, {
    overlap: 'inert', blocksMove: false, blocksShot: false, spacing: 230,
    forbidOn: ['water', 'lava', 'chasm'],
  });

  for (let k = 0; k <= 5; k++) {
    const rk = ravenousMawRingKind(maw, k);
    FIELD_CURIO_DOODAD_VISUALS[rk] = {
      painter: 'ravenousMawRing',
      order: 24,
      params: { style: maw.id, kills: k, body: maw.bodyColor, gullet: maw.gulletColor },
    };
    registerDoodadRule(rk, {
      overlap: 'inert', blocksMove: false, blocksShot: false,
    });
  }
}

FIELD_CURIO_DOODAD_VISUALS.smuggler_stash_ready = {
  painter: 'smugglerStash',
  order: 53,
  shadow: 0.52,
  params: { state: 'ready' },
  light: { radius: -2.1, color: '#ff9642', intensity: 0.28, flicker: 2.0 },
};
FIELD_CURIO_DOODAD_VISUALS.smuggler_stash_looted = {
  painter: 'smugglerStash',
  order: 50,
  shadow: 0.4,
  params: { state: 'looted' },
};
FIELD_CURIO_DOODAD_VISUALS.smuggler_stash_sprung = {
  painter: 'smugglerStash',
  order: 49,
  shadow: 0.36,
  params: { state: 'sprung' },
};
for (const sk of ['smuggler_stash_ready', 'smuggler_stash_looted']) {
  registerDoodadRule(sk, {
    overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 210,
    forbidOn: ['water', 'lava', 'chasm'],
  });
}
registerDoodadRule('smuggler_stash_sprung', {
  overlap: 'inert', blocksMove: false, blocksShot: false, spacing: 210,
  forbidOn: ['water', 'lava', 'chasm'],
});

FIELD_CURIO_DOODAD_VISUALS.smuggler_rig_peg = {
  painter: 'smugglerRigPeg',
  order: 51,
  shadow: 0.32,
  params: { state: 'armed' },
};
FIELD_CURIO_DOODAD_VISUALS.smuggler_rig_cut = {
  painter: 'smugglerRigPeg',
  order: 48,
  shadow: 0.25,
  params: { state: 'cut' },
};
registerDoodadRule('smuggler_rig_peg', {
  overlap: 'solid', blocksMove: false, blocksShot: false,
  brittle: { on: ['hit'], color: '#c89e64' },
  dissolve: { material: 'wood', motion: 'shatter', pieces: [3, 5], debris: false },
  forbidOn: ['water', 'lava', 'chasm'],
});
registerDoodadRule('smuggler_rig_cut', {
  overlap: 'inert', blocksMove: false, blocksShot: false,
  forbidOn: ['water', 'lava', 'chasm'],
});

// Category VI dwell transit rings
registerTransit({
  kind: 'curio:scrying_pool',
  dwell: 0.75,
  radius: 66,
  ring: { radius: 26, width: 3.3, color: '#9ed8ff' },
});
registerTransit({
  kind: 'curio:wild_font_shard',
  dwell: 0.85,
  radius: 66,
  ring: { radius: 26, width: 3.4, color: '#d28eff' },
});

// Category VI #19: Sky-Reflecting Scrying Pools (Day vs. Night Dualism)
for (const sp of SCRYING_POOL_DEFS) {
  FIELD_CURIO_DOODAD_VISUALS[sp.kindDay] = {
    painter: 'scryingPool',
    order: 53,
    shadow: 0.5,
    params: { style: sp.id, state: 'day', rim: sp.rimColor, day: sp.dayColor, night: sp.nightColor },
    light: { radius: -2.8, color: sp.dayColor, intensity: 0.36, flicker: 0.9 },
  };
  FIELD_CURIO_DOODAD_VISUALS[sp.kindNight] = {
    painter: 'scryingPool',
    order: 53,
    shadow: 0.52,
    params: { style: sp.id, state: 'night', rim: sp.rimColor, day: sp.dayColor, night: sp.nightColor },
    light: { radius: -3.1, color: sp.nightColor, intensity: 0.42, flicker: 2.1 },
  };
  FIELD_CURIO_DOODAD_VISUALS[sp.kindRippled] = {
    painter: 'scryingPool',
    order: 53,
    shadow: 0.52,
    params: { style: sp.id, state: 'rippled', rim: sp.rimColor, day: sp.dayColor, night: sp.nightColor },
    light: { radius: -2.6, color: sp.nightColor, intensity: 0.34, flicker: 3.6 },
  };
  FIELD_CURIO_DOODAD_VISUALS[sp.kindSpent] = {
    painter: 'scryingPool',
    order: 50,
    shadow: 0.42,
    params: { style: sp.id, state: 'spent', rim: sp.rimColor, day: sp.dayColor, night: sp.nightColor },
  };
  for (const sk of [sp.kindDay, sp.kindNight, sp.kindRippled]) {
    registerDoodadRule(sk, {
      overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 220,
      forbidOn: ['water', 'lava', 'chasm'],
    });
  }
  registerDoodadRule(sp.kindSpent, {
    overlap: 'inert', blocksMove: false, blocksShot: false, spacing: 220,
    forbidOn: ['water', 'lava', 'chasm'],
  });
}

// Category VI #20: Glimmer-Foxes, Lantern-Moths & Starlight Owlets ("Follow Me" Guides)
for (const gg of GLIMMER_GUIDE_DEFS) {
  FIELD_CURIO_DOODAD_VISUALS[gg.kindPerched] = {
    painter: 'glimmerGuide',
    order: 55,
    shadow: 0.34,
    params: { style: gg.id, state: 'perched', body: gg.bodyColor, glow: gg.glowColor },
    light: { radius: -3.2, color: gg.glowColor, intensity: 0.44, flicker: 1.5 },
  };
  FIELD_CURIO_DOODAD_VISUALS[gg.kindBound] = {
    painter: 'glimmerGuide',
    order: 56,
    shadow: 0.24,
    params: { style: gg.id, state: 'bound', body: gg.bodyColor, glow: gg.glowColor },
    light: { radius: -3.6, color: gg.glowColor, intensity: 0.5, flicker: 2.4 },
  };
  FIELD_CURIO_DOODAD_VISUALS[gg.kindWait] = {
    painter: 'glimmerGuide',
    order: 55,
    shadow: 0.3,
    params: { style: gg.id, state: 'wait', body: gg.bodyColor, glow: gg.glowColor },
    light: { radius: -3.4, color: gg.glowColor, intensity: 0.46, flicker: 1.8 },
  };
  for (const gk of [gg.kindPerched, gg.kindBound, gg.kindWait]) {
    registerDoodadRule(gk, {
      overlap: 'inert', blocksMove: false, blocksShot: false,
      forbidOn: ['water', 'lava', 'chasm'],
    });
  }
}

FIELD_CURIO_DOODAD_VISUALS.guide_wayside_stone = {
  painter: 'guideWaysideStone',
  surfaceMotion: {kind:'glint', anchors:[[0,0]], size:.26, color:'#caefff', rhythm:'mineral'},
  order: 50,
  shadow: 0.38,
};
FIELD_CURIO_DOODAD_VISUALS.guide_mote_ring = {
  painter: 'guideMoteRing',
  order: 28,
  light: { radius: -2.6, color: '#9ef4ff', intensity: 0.3, flicker: 1.2 },
};
FIELD_CURIO_DOODAD_VISUALS.glimmer_trove_bloom = {
  painter: 'guideMoteRing',
  order: 49,
  shadow: 0.28,
  params: { trove: true },
  light: { radius: -2.4, color: '#ffe48a', intensity: 0.28, flicker: 1.0 },
};
for (const ak of ['guide_wayside_stone', 'guide_mote_ring', 'glimmer_trove_bloom']) {
  registerDoodadRule(ak, {
    overlap: 'inert', blocksMove: false, blocksShot: false,
    forbidOn: ['water', 'lava', 'chasm'],
  });
}

// Category VI #21: Wild Font Shards (Field Memory Transmuter)
for (const fs of WILD_FONT_SHARD_DEFS) {
  FIELD_CURIO_DOODAD_VISUALS[fs.kindReady] = {
    painter: 'wildFontShard',
    order: 54,
    shadow: 0.55,
    longShadow: 0.85,
    params: { style: fs.id, state: 'ready', crystal: fs.crystalColor, core: fs.coreColor },
    light: { radius: -3.3, color: fs.crystalColor, intensity: 0.46, flicker: 2.2 },
  };
  FIELD_CURIO_DOODAD_VISUALS[fs.kindSpent] = {
    painter: 'wildFontShard',
    order: 50,
    shadow: 0.42,
    longShadow: 0.65,
    bakeWhole: 'static',
    params: { style: fs.id, state: 'spent', crystal: fs.crystalColor, core: fs.coreColor },
  };
  FIELD_CURIO_DOODAD_VISUALS[fs.kindShattered] = {
    painter: 'wildFontShard',
    order: 48,
    shadow: 0.3,
    bakeWhole: 'static',
    params: { style: fs.id, state: 'shattered', crystal: fs.crystalColor, core: fs.coreColor },
  };
  registerDoodadRule(fs.kindReady, {
    overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 220,
    forbidOn: ['water', 'lava', 'chasm'],
  });
  for (const fk of [fs.kindSpent, fs.kindShattered]) {
    registerDoodadRule(fk, {
      overlap: 'inert', blocksMove: false, blocksShot: false, spacing: 220,
      forbidOn: ['water', 'lava', 'chasm'],
    });
  }
}

// Category VI #22: 3-Spire Geode Chimes (5-Second Passing Riddle)
for (const gc of GEODE_CHIME_DEFS) {
  FIELD_CURIO_DOODAD_VISUALS[gc.heartSealedKind] = {
    painter: 'geodeHeart',
    order: 54,
    shadow: 0.56,
    longShadow: 0.68,
    params: { style: gc.id, state: 'sealed', shell: gc.shellColor, crystal: gc.crystalColor, glow: gc.glowColor },
    light: { radius: -2.2, color: gc.crystalColor, intensity: 0.26, flicker: 1.2 },
  };
  FIELD_CURIO_DOODAD_VISUALS[gc.heartOpenKind] = {
    painter: 'geodeHeart',
    order: 50,
    shadow: 0.42,
    bakeWhole: 'static',
    params: { style: gc.id, state: 'open', shell: gc.shellColor, crystal: gc.crystalColor, glow: gc.glowColor },
    light: { radius: -2.5, color: gc.glowColor, intensity: 0.3, flicker: 0.8 },
  };
  registerDoodadRule(gc.heartSealedKind, {
    overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 220,
    forbidOn: ['water', 'lava', 'chasm'],
  });
  registerDoodadRule(gc.heartOpenKind, {
    overlap: 'inert', blocksMove: false, blocksShot: false, spacing: 220,
    forbidOn: ['water', 'lava', 'chasm'],
  });

  for (let rank = 0; rank < 3; rank++) {
    const unlitKind = geodeProngKind(gc, rank, false);
    const litKind = geodeProngKind(gc, rank, true);
    FIELD_CURIO_DOODAD_VISUALS[unlitKind] = {
      painter: 'geodeProng',
      order: 53,
      shadow: 0.36,
      longShadow: 0.5 + rank * 0.1,
      params: { style: gc.id, rank: rank + 1, lit: false, shell: gc.shellColor, crystal: gc.crystalColor, glow: gc.glowColor },
      light: { radius: -1.6, color: gc.crystalColor, intensity: 0.18, flicker: 1.0 + rank * 0.8 },
    };
    FIELD_CURIO_DOODAD_VISUALS[litKind] = {
      painter: 'geodeProng',
      order: 54,
      shadow: 0.4,
      longShadow: 0.5 + rank * 0.1,
      bakeWhole: 'static',
      bakeScope: 2.0,
      params: { style: gc.id, rank: rank + 1, lit: true, shell: gc.shellColor, crystal: gc.crystalColor, glow: gc.glowColor },
      light: { radius: -2.6, color: gc.glowColor, intensity: 0.42, flicker: 0.8 },
    };
    for (const pk of [unlitKind, litKind]) {
      registerDoodadRule(pk, {
        overlap: 'solid', blocksMove: false, blocksShot: false,
        forbidOn: ['water', 'lava', 'chasm'],
      });
    }
  }
}

// The alias travels on the existing curio snapshot. Reach, obstruction and
// strike behavior belong to the activity even when it wears another body.
for(const kind of Object.keys(FIELD_CURIO_DOODAD_VISUALS)) registerActivityCoverRules(kind);
