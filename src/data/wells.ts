// ---------------------------------------------------------------------------
// BIOME-MORPHING WELLS — Diablo-II-vein wilderness sustenance that transforms
// into native environmental objects per country/biome, with a crash-proof
// stone-well fallback for any future or unmapped biome.
//
// SHOW, DON'T TELL: state is communicated strictly through the basin's physical
// waterline, shimmer ripples, dynamic light, dwell progress ring, and measured
// restoration arc (restorationCueFlash) — zero text captions or banners.
// ---------------------------------------------------------------------------

import '../render/vis/paintersFieldCurios';
import type { DoodadVisualDef } from '../render/vis/painters';
import type { WellVisualStyle } from '../render/vis/paintersFieldCurios';
import { registerDoodadRule } from '../engine/levelgen';
import { registerTransit } from './transit';

export interface WellFamilySpec {
  id: string;
  name: string;
  style: WellVisualStyle;
  material?: string;
  biomes: string[];
  tilesets?: string[];
  weight?: number;
  accent: string;
  rim: string;
  inner: string;
  water: string;
  gleam: string;
  trim: string;
}

export interface WellFamilyDef extends WellFamilySpec {
  kindFull: string;
  kindHalf: string;
  kindDry: string;
}

function defineWellFamily(spec: WellFamilySpec): WellFamilyDef {
  return {
    ...spec,
    kindFull: `well_${spec.id}_full`,
    kindHalf: `well_${spec.id}_half`,
    kindDry: `well_${spec.id}_dry`,
  };
}

/** Universal fallback well used whenever a zone's biome/tileset has no bespoke
 *  row yet (or if a custom row's visual entry is ever missing). */
export const FALLBACK_WELL_FAMILY: WellFamilyDef = defineWellFamily({
  id: 'fallback',
  name: 'Weathered Stone Well',
  style: 'crank',
  biomes: [],
  accent: '#74c8f0',
  rim: '#6a655c',
  inner: '#0c1218',
  water: '#3688bc',
  gleam: '#dff6ff',
  trim: '#56412c',
});

export const WELL_FAMILIES: readonly WellFamilyDef[] = [
  // 1. Worked & settled countries — classic mossy fieldstone crank-well.
  defineWellFamily({
    id: 'fieldstone',
    name: 'Fieldstone Crank-Well',
    style: 'crank',
    biomes: ['field', 'downs', 'farmland', 'manor', 'borough', 'metropolis', 'courtland'],
    accent: '#74c8f0',
    rim: '#6e685c',
    inner: '#0c141c',
    water: '#368cc4',
    gleam: '#e4f7ff',
    trim: '#5e462e',
  }),
  // 2. Green countries — ancient root-cradled canopy dew basin.
  defineWellFamily({
    id: 'heartwood',
    name: 'Heartwood Dew-Basin',
    style: 'root',
    material: 'wood',
    biomes: ['grove', 'forest', 'jungle', 'taiga', 'garden'],
    accent: '#7ee8b8',
    rim: '#5c432b',
    inner: '#141b12',
    water: '#34a884',
    gleam: '#dcfff0',
    trim: '#4f7c38',
  }),
  // 3. Haunted & rotting damp — bioluminescent fungal pitcher-cup.
  defineWellFamily({
    id: 'pitcher',
    name: 'Luminous Pitcher-Cup',
    style: 'pitcher',
    material: 'verdant',
    biomes: ['gloamwood', 'mycelia', 'marsh', 'caul', 'eldritch'],
    accent: '#8ef0dc',
    rim: '#3f5a5e',
    inner: '#101c1e',
    water: '#3cb8aa',
    gleam: '#d8fff8',
    trim: '#7ad8c8',
  }),
  // 4. Sun-baked drylands — shaded terracotta seep-cistern.
  defineWellFamily({
    id: 'cistern',
    name: 'Shaded Oasis Seep-Jar',
    style: 'cistern',
    material: 'ceramic',
    biomes: ['desert', 'steppes', 'butteland', 'beach'],
    accent: '#5ed4e6',
    rim: '#9c6846',
    inner: '#1e1510',
    water: '#2ca4bc',
    gleam: '#d8faff',
    trim: '#c2a06e',
  }),
  // 5. White heights — steaming rime-rimmed geothermal melt-bowl.
  defineWellFamily({
    id: 'thermal',
    name: 'Geothermal Melt-Bowl',
    style: 'thermal',
    biomes: ['tundra', 'highland', 'scald'],
    accent: '#a8ecff',
    rim: '#56606b',
    inner: '#101a24',
    water: '#4cb8d8',
    gleam: '#f0fcff',
    trim: '#cfe8f6',
  }),
  // 6. Deep karst & veins — crystal-studded travertine stalagmite font.
  defineWellFamily({
    id: 'stalagmite',
    name: 'Weeping Stalagmite Font',
    style: 'stalagmite',
    biomes: ['crystal', 'cavern', 'karst', 'rift', 'durance'],
    accent: '#b8bcff',
    rim: '#6a6678',
    inner: '#12101c',
    water: '#626ed4',
    gleam: '#eceeff',
    trim: '#9e88f0',
  }),
  // 7. Dead countries — cracked funerary marble lustral laver.
  defineWellFamily({
    id: 'laver',
    name: 'Sanctified Tear-Laver',
    style: 'laver',
    biomes: ['grave', 'ossuary', 'sepulcher', 'ruin', 'flesh', 'soulway'],
    accent: '#dce8f8',
    rim: '#8a8680',
    inner: '#18181c',
    water: '#8aa4c4',
    gleam: '#ffffff',
    trim: '#525056',
  }),
  // 8. Burning & warfront lands — riveted legion slag-vapor condenser.
  defineWellFamily({
    id: 'condenser',
    name: 'Slag-Vapor Condenser',
    style: 'condenser',
    material: 'metal',
    biomes: ['volcanic', 'flame', 'warfront'],
    accent: '#ffb86c',
    rim: '#3e3836',
    inner: '#18110e',
    water: '#d47c38',
    gleam: '#ffe8c2',
    trim: '#96643c',
  }),
  // 9. Wet coastal & river margins — tideglass-lined freshwater spring cairn.
  defineWellFamily({
    id: 'spring',
    name: 'Spring-Rock Catch-Cairn',
    style: 'spring',
    biomes: ['isle', 'littoral', 'deepsea', 'river'],
    accent: '#84ece0',
    rim: '#647274',
    inner: '#0e1a1c',
    water: '#36aca4',
    gleam: '#e6fffb',
    trim: '#9cebe2',
  }),
  // 10. High shelves / Aetherial — floating alabaster & gilt star-chalice.
  defineWellFamily({
    id: 'chalice',
    name: 'Aureole Star-Chalice',
    style: 'chalice',
    biomes: [
      'aether', 'aether_sanctum', 'aether_spires', 'aether_drift',
      'aether_vesper', 'aether_bastion', 'aether_civitas', 'aether_stream',
    ],
    accent: '#fff0a8',
    rim: '#dfd8ca',
    inner: '#242018',
    water: '#e4be58',
    gleam: '#ffffea',
    trim: '#d4ab4c',
  }),
];

const ALL_REGISTERED_WELLS: readonly WellFamilyDef[] = [FALLBACK_WELL_FAMILY, ...WELL_FAMILIES];
const WELL_BY_ID = new Map<string, WellFamilyDef>(ALL_REGISTERED_WELLS.map(w => [w.id, w]));

/** Resolve matching biome well families; ALWAYS returns at least
 *  `[FALLBACK_WELL_FAMILY]` so newly authored biomes never crash or go dry. */
export function wellFamiliesFor(biome?: string, tileset?: string): readonly WellFamilyDef[] {
  const matched = WELL_FAMILIES.filter(r =>
    (biome !== undefined && r.biomes.includes(biome))
    || (tileset !== undefined && !!r.tilesets?.includes(tileset)));
  return matched.length > 0 ? matched : [FALLBACK_WELL_FAMILY];
}

export function wellFamilyById(id?: string): WellFamilyDef {
  return (id ? WELL_BY_ID.get(id) : undefined) ?? FALLBACK_WELL_FAMILY;
}

export const WELL_DOODAD_VISUALS: Record<string, DoodadVisualDef> = {};

for (const fam of ALL_REGISTERED_WELLS) {
  const baseParams = {
    style: fam.style,
    material: fam.material ?? 'stone',
    rim: fam.rim,
    inner: fam.inner,
    water: fam.water,
    gleam: fam.gleam,
    trim: fam.trim,
  };
  WELL_DOODAD_VISUALS[fam.kindFull] = {
    painter: 'biomeWell',
    order: 54,
    shadow: 0.52,
    longShadow: 0.75,
    params: { ...baseParams, fillState: 'full' },
    light: { radius: -2.4, color: fam.accent, intensity: 0.3, flicker: 0.8 },
  };
  WELL_DOODAD_VISUALS[fam.kindHalf] = {
    painter: 'biomeWell',
    order: 54,
    shadow: 0.52,
    longShadow: 0.75,
    params: { ...baseParams, fillState: 'half' },
    light: { radius: -1.8, color: fam.accent, intensity: 0.2, flicker: 0.5 },
  };
  WELL_DOODAD_VISUALS[fam.kindDry] = {
    painter: 'biomeWell',
    order: 54,
    shadow: 0.48,
    longShadow: 0.75,
    bakeWhole: 'static',
    params: { ...baseParams, fillState: 'dry' },
  };

  for (const kind of [fam.kindFull, fam.kindHalf, fam.kindDry]) {
    registerDoodadRule(kind, {
      overlap: 'solid',
      blocksMove: true,
      blocksShot: false,
      spacing: 240,
      forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
    });
  }

  registerTransit({
    kind: `well:${fam.id}`,
    dwell: 0.55,
    radius: 68,
    ring: { radius: 28, width: 3, color: fam.accent },
  });
}

// Base family transit fallback.
registerTransit({
  kind: 'well',
  dwell: 0.55,
  radius: 68,
  ring: { radius: 28, width: 3, color: FALLBACK_WELL_FAMILY.accent },
});

/** Safe doodad kind resolver for a well's remaining charge count (2/1/0),
 *  falling back to `FALLBACK_WELL_FAMILY` if an external def omits a visual. */
export function wellDoodadKindForCharges(fam: WellFamilyDef | undefined, charges: number): string {
  const resolved = fam && WELL_DOODAD_VISUALS[fam.kindFull] ? fam : FALLBACK_WELL_FAMILY;
  if (charges >= 2) return resolved.kindFull;
  if (charges === 1) return resolved.kindHalf;
  return resolved.kindDry;
}
