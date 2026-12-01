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
import type { DoodadVisualDef } from '../render/vis/painters';
import { registerDoodadRule } from '../engine/levelgen';
import { mod, type DamageType, type Modifier } from '../engine/stats';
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

export interface RitualCoverTheme {
  id: string;
  potKind: string;
  biomes: string[];
  clay: string;
  lid: string;
}

export const DEFAULT_RITUAL_COVER: RitualCoverTheme = {
  id: 'clay',
  potKind: 'ritual_pots_clay',
  biomes: ['field', 'downs', 'farmland', 'manor', 'borough', 'desert', 'steppes', 'butteland', 'beach'],
  clay: '#b88858',
  lid: '#7a5638',
};

export const RITUAL_COVER_THEMES: readonly RitualCoverTheme[] = [
  DEFAULT_RITUAL_COVER,
  {
    id: 'ossuary',
    potKind: 'ritual_pots_ossuary',
    biomes: ['grave', 'ossuary', 'sepulcher', 'ruin', 'flesh'],
    clay: '#867e72',
    lid: '#544e46',
  },
  {
    id: 'moss',
    potKind: 'ritual_pots_moss',
    biomes: ['grove', 'forest', 'jungle', 'taiga', 'garden', 'gloamwood', 'mycelia', 'marsh', 'caul', 'isle', 'littoral', 'river'],
    clay: '#6e7850',
    lid: '#465434',
  },
  {
    id: 'rime',
    potKind: 'ritual_pots_rime',
    biomes: ['tundra', 'highland'],
    clay: '#8aa4b8',
    lid: '#5c7286',
  },
  {
    id: 'slag',
    potKind: 'ritual_pots_slag',
    biomes: [
      'volcanic', 'flame', 'warfront', 'crystal', 'cavern', 'karst', 'rift', 'durance',
      'aether', 'aether_sanctum', 'aether_spires', 'aether_drift', 'aether_vesper', 'aether_bastion', 'aether_civitas',
    ],
    clay: '#6e4c42',
    lid: '#3c2a28',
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
    'aether_vesper', 'aether_bastion', 'aether_civitas',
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
    biomes: ['grove', 'forest', 'jungle', 'taiga', 'garden', 'field', 'downs', 'farmland', 'manor'],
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
    biomes: ['volcanic', 'flame', 'warfront', 'desert', 'steppes', 'butteland', 'beach'],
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
    biomes: ['grave', 'ossuary', 'sepulcher', 'ruin', 'flesh', 'gloamwood', 'mycelia', 'marsh', 'caul'],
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
    'field', 'downs', 'farmland', 'manor', 'borough',
    'aether', 'aether_sanctum', 'aether_spires', 'aether_drift',
    'aether_vesper', 'aether_bastion', 'aether_civitas',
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
    biomes: ['desert', 'steppes', 'butteland', 'beach', 'volcanic', 'flame', 'warfront', 'ruin', 'durance'],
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
      'gloamwood', 'mycelia', 'marsh', 'caul',
      'grave', 'ossuary', 'sepulcher', 'flesh', 'tundra',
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
  name: 'Battlefield Whetstone',
  style: 'whetstone',
  biomes: ['field', 'downs', 'farmland', 'manor', 'borough', 'ruin', 'grave', 'ossuary', 'sepulcher', 'karst'],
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
    style: 'oil',
    biomes: ['grove', 'forest', 'jungle', 'desert', 'steppes', 'butteland', 'beach', 'volcanic', 'flame', 'warfront', 'marsh', 'gloamwood', 'mycelia', 'caul', 'flesh'],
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
    style: 'anvil',
    biomes: [
      'tundra', 'highland', 'taiga', 'crystal', 'cavern', 'rift', 'durance',
      'isle', 'littoral', 'deepsea', 'river',
      'aether', 'aether_sanctum', 'aether_spires', 'aether_drift',
      'aether_vesper', 'aether_bastion', 'aether_civitas',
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
    biomes: ['flesh', 'caul'],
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
    biomes: ['warfront', 'ruin', 'durance', 'volcanic', 'flame', 'desert', 'steppes', 'butteland'],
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
    biomes: ['grave', 'ossuary', 'sepulcher', 'gloamwood'],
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
    biomes: ['highland', 'tundra', 'taiga', 'karst', 'borough', 'manor'],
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
      'aether_vesper', 'aether_bastion', 'aether_civitas',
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
  ['marsh', 'gloamwood', 'mycelia', 'caul', 'forest', 'grove', 'jungle', 'taiga', 'isle', 'littoral', 'deepsea', 'river', 'field', 'downs', 'farmland', 'garden', 'manor', 'borough'],
  '#283022',
  '#566246',
);

export const SINKING_COFFER_THEMES: readonly SinkingCofferTheme[] = [
  FALLBACK_SINKING_COFFER,
  defineSinkingCoffer('sand', ['desert', 'steppes', 'butteland', 'beach', 'karst', 'ruin'], '#8e7044', '#c8a66e'),
  defineSinkingCoffer('slag', ['volcanic', 'flame', 'warfront', 'durance', 'flesh'], '#4a1e16', '#ff6e2c'),
  defineSinkingCoffer(
    'rift',
    [
      'grave', 'ossuary', 'sepulcher', 'tundra', 'highland', 'crystal', 'cavern', 'rift',
      'aether', 'aether_sanctum', 'aether_spires', 'aether_drift', 'aether_vesper', 'aether_bastion', 'aether_civitas',
    ],
    '#241a38',
    '#9e68e8',
  ),
];

export function sinkingCofferForBiome(biome?: string): SinkingCofferTheme {
  if (!biome) return FALLBACK_SINKING_COFFER;
  return SINKING_COFFER_THEMES.find(t => t.biomes.includes(biome)) ?? FALLBACK_SINKING_COFFER;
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
    light: { radius: -2.2, color: '#e88a4e', intensity: 0.24, flicker: 1.5 },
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
    light: { radius: -2.0, color: '#ffd878', intensity: 0.16, flicker: 0.8 },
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
    params: { bowl: true },
    light: { radius: -4.2, color: '#d848ff', intensity: 0.48, flicker: 2.4 },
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
    order: 51,
    shadow: 0.4,
    params: { dug: false },
  },
  scavenger_grave_dug: {
    painter: 'scavengerGrave',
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
    light: { radius: -1.3, color: '#ffe066', intensity: 0.09, flicker: 2.0 },
  },
  glitter_hoard_log: {
    painter: 'glitterHoard',
    order: 52,
    shadow: 0.45,
    params: { form: 'log' },
    light: { radius: -1.3, color: '#5ef2b8', intensity: 0.09, flicker: 2.0 },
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
  registerDoodadRule(kind, { overlap: 'inert', blocksMove: false, blocksShot: false, spacing: 0 });
}
for (const kind of ['ritual_sigil_ring_0', 'ritual_sigil_ring_1', 'ritual_sigil_ring_2', 'ritual_sigil_ring_3', 'ritual_sigil_spent']) {
  registerDoodadRule(kind, { overlap: 'inert', blocksMove: false, blocksShot: false, spacing: 0 });
}

// Register biome-matched obscuring pots (pop on walk-over 'touch' or 'hit')
for (const theme of RITUAL_COVER_THEMES) {
  FIELD_CURIO_DOODAD_VISUALS[theme.potKind] = {
    painter: 'potCluster',
    order: 52,
    shadow: 0.4,
    params: { clay: theme.clay, lid: theme.lid },
  };
  registerDoodadRule(theme.potKind, {
    overlap: 'inert',
    spacing: 8,
    brittle: { on: ['hit', 'touch'], orbChance: 0.18, color: theme.clay },
    dissolve: { material: 'ceramic' },
  });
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
      light: { radius: -1.8, color: ws.coreColor, intensity: 0.12 + w * 0.04, flicker: 1.2 },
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
    light: { radius: -2.4, color: ws.coreColor, intensity: 0.26, flicker: 0.8 },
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
registerDoodadRule('glitter_hoard_stone', {
  overlap: 'inert',
  spacing: 180,
  brittle: { on: ['hit', 'touch'], remains: 'debris_rubble', color: '#ffe066' },
  dissolve: { material: 'stone' },
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
});
registerDoodadRule('glitter_hoard_log', {
  overlap: 'inert',
  spacing: 180,
  brittle: { on: ['hit', 'touch'], remains: 'debris_splinters', color: '#5ef2b8' },
  dissolve: { material: 'wood' },
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
});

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
    light: { radius: -2.1, color: brew.liquidColor, intensity: 0.24, flicker: 1.8 },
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
      radius: rack.style === 'oil' ? -2.6 : -1.7,
      color: rack.accentColor,
      intensity: rack.style === 'oil' ? 0.34 : 0.16,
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
    ...(stage > 0
      ? { light: { radius: -1.8 - stage * 0.5, color: '#e62848', intensity: 0.16 + stage * 0.12, flicker: 1.6 + stage } }
      : {}),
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
        radius: -1.9,
        color: mood === 'calm' ? '#7ce8ff' : '#ff3848',
        intensity: mood === 'calm' ? 0.18 : 0.24,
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
    light: { radius: -1.9, color: inst.accentColor, intensity: 0.2, flicker: 1.4 },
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
      light: { radius: -1.7, color: '#ffd86b', intensity: Math.max(0.08, 0.22 - depth * 0.04), flicker: 1.8 },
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
