// ---------------------------------------------------------------------------
// THE ATLAS's DATA — the MAP FEATURE KINDS (registered into world/atlas.ts)
// and the CHART DRESSING table (which glyph each biome wears on the painted
// world map).
//
// A feature kind is one row: how it is FOUND on the seed's own fields, how
// far it REACHES, what a zone minted within reach INHERITS, what the pane
// READS, and how the chart MARKS it. Adding a kind is adding a row; nothing
// in the engine names 'peak' or 'lode'. Every number here is a DIAL
// (unblessed): spans, chances, reaches, the bounty, the relief lift.
//
//   peak  — SUMMITS: local maxima of the elevation axis on a jittered
//           lattice. A zone under a summit rolls the lone_mountain landmark
//           and lifts + domes its own height field, so its high-ground stamps
//           (crags, cairns, snow teeth) find the heights they ask for.
//   lode  — ORE COUNTRY: a strewn deal gated to the high ground. A zone on a
//           lode ALWAYS stands harvest nodes and stands more of them (the
//           harvest fabric's own rows — the country still says which).
//   lake  — LAKE BASINS: where a traced river dies inland. A zone at the
//           basin rolls the great lake (or a lake) so the water the map shows
//           is the water you wade.
//
// The dressing table is presentation only: a biome without a row wears no
// glyphs (the sea's sparse waves, the desert's dunes, the wood's crowns).
// Colours omitted default to a darkened biome tint.
// ---------------------------------------------------------------------------

import { ESCARPMENT_CFG } from '../world/escarpments';
import { registerMapFeature } from '../world/atlas';
import './landformFeatures';

registerMapFeature({
  id: 'river_citadel', label: 'river citadel', glyph: 'tower', icon: '♜', color: '#d7c39a',
  find: { kind: 'river-sites', minRun: 8, progress: [0.3, 0.65], chance: 0.38, salt: 0xc17ade1 },
  reach: 180, size: 58, destination: { locale: 'river_fortress' },
  names: { first: ['Broken', 'Iron', 'Drowned', 'Silent', 'Hollow'], second: ['Watch', 'Gate', 'Bastion', 'Crown'] },
  read: 'a fortress on the river — approach its walls, seek a crossing, or explore the grotto beyond',
});
registerMapFeature({
  id: 'river_arches', label: 'sundered arches', glyph: 'ruin', icon: '◈', color: '#b7c6bc',
  find: { kind: 'river-sites', minRun: 8, progress: [0.25, 0.7], chance: 0.35, salt: 0xa2c4e5 },
  reach: 170, size: 64, destination: { locale: 'sundered_arches' },
  names: { first: ['Sundered', 'Pale', 'Weeping', 'Forgotten', 'Storm'], second: ['Arches', 'Pillars', 'Sanctuary', 'Steps'] },
  read: 'a river through broken stone — branching trails lead to a sanctuary, an overlook, and a deep grotto',
});

registerMapFeature({
  id: 'scarp', label: 'escarpment', glyph: 'summit', icon: '⛰', color: '#d5c9af', find: { kind: 'scarps' },
  reach: ESCARPMENT_CFG.reach, size: 46,
  destination: { locale: ESCARPMENT_CFG.ascentLocale, reach: ESCARPMENT_CFG.passHalfWidth },
  names: { first: ['Broken', 'Windworn', 'Black', 'Pale', 'Storm'], second: ['Stair', 'Escarpment', 'Climb', 'Wall'] },
  read: 'a cliff wall — follow its foot to the pass, then climb the broken ledges',
});

export interface ChartGlyphSpec {
  /** Glyph painter id (ui/atlasPaint.ts registry). */
  glyph: string;
  /** Mean spacing between glyphs, node units (thinned by probability on
   *  the shared lattice; never denser than the px floor). */
  spacing: number;
  /** Glyph size, node units (scaled by the chart's px-per-unit). */
  size: number;
  /** Ink; absent = the biome's tint darkened. */
  color?: string;
  /** An alternate glyph mixed in at `altChance` (a wood with some firs). */
  alt?: string;
  altChance?: number;
}

export const ATLAS_GLYPHS: Record<string, ChartGlyphSpec> = {
  grove: { glyph: 'tree', spacing: 60, size: 24, color: '#275529' },
  forest: { glyph: 'tree', spacing: 44, size: 26, color: '#1c4628', alt: 'conifer', altChance: 0.35 },
  gloamwood: { glyph: 'dead_tree', spacing: 52, size: 26, color: '#182828', alt: 'tree', altChance: 0.45 },
  jungle: { glyph: 'tree', spacing: 40, size: 26, color: '#143f36' },
  taiga: { glyph: 'conifer', spacing: 48, size: 26, color: '#25504a' },
  garden: { glyph: 'tree', spacing: 72, size: 22, color: '#385327' },
  isle: { glyph: 'tree', spacing: 84, size: 22, color: '#236261' },
  highland: { glyph: 'peak', spacing: 74, size: 34, color: '#454642' },
  butteland: { glyph: 'hill', spacing: 80, size: 30, color: '#703e28' },
  karst: { glyph: 'spire', spacing: 60, size: 28, color: '#4e534b' },
  desert: { glyph: 'dune', spacing: 80, size: 30, color: '#905a34' },
  beach: { glyph: 'dune', spacing: 90, size: 22, color: '#9a7243' },
  steppes: { glyph: 'hill', spacing: 96, size: 26, color: '#502e2b' },
  downs: { glyph: 'hill', spacing: 84, size: 30, color: '#596334' },
  courtland: { glyph: 'ruin', spacing: 90, size: 24, color: '#724834' },
  marsh: { glyph: 'reed', spacing: 56, size: 22, color: '#243e30' },
  tundra: { glyph: 'snow', spacing: 70, size: 22, color: '#f6fbf4' },
  volcanic: { glyph: 'cone', spacing: 84, size: 30, color: '#552932' },
  scald: { glyph: 'cone', spacing: 90, size: 26, color: '#327174' },
  flame: { glyph: 'flame', spacing: 70, size: 24, color: '#702d26' },
  rift: { glyph: 'flame', spacing: 84, size: 22, color: '#f28775' },
  warfront: { glyph: 'flame', spacing: 84, size: 22, color: '#ffac64' },
  field: { glyph: 'hedge', spacing: 70, size: 30, color: '#46582c' },
  farmland: { glyph: 'hedge', spacing: 56, size: 28, color: '#65582d' },
  metropolis: { glyph: 'tower', spacing: 52, size: 26, color: '#3e414c' },
  manor: { glyph: 'tower', spacing: 88, size: 24, color: '#b7966e' },
  durance: { glyph: 'tower', spacing: 70, size: 24, color: '#ccb589' },
  grave: { glyph: 'cross', spacing: 60, size: 20, color: '#ede0b8' },
  ossuary: { glyph: 'cross', spacing: 56, size: 20, color: '#705346' },
  sepulcher: { glyph: 'ruin', spacing: 70, size: 24, color: '#724631' },
  ruin: { glyph: 'ruin', spacing: 64, size: 26, color: '#b4ac82' },
  crystal: { glyph: 'shard', spacing: 64, size: 26, color: '#7359a9' },
  cavern: { glyph: 'shard', spacing: 80, size: 20, color: '#b7a8c8' },
  eldritch: { glyph: 'shard', spacing: 90, size: 24, color: '#cbb66b' },
  mycelia: { glyph: 'mushroom', spacing: 56, size: 22, color: '#834472' },
  caul: { glyph: 'mushroom', spacing: 66, size: 22, color: '#bc86ad' },
  flesh: { glyph: 'reed', spacing: 80, size: 20, color: '#ed9575' },
  soulway: { glyph: 'spire', spacing: 90, size: 24, color: '#305785' },
  ocean: { glyph: 'wave', spacing: 120, size: 26, color: '#548cad' },
  deepsea: { glyph: 'wave', spacing: 110, size: 26, color: '#88c2d4' },
  littoral: { glyph: 'wave', spacing: 90, size: 22, color: '#bde0d0' },
  aether: { glyph: 'spire', spacing: 90, size: 24, color: '#425e8a' },
  aether_drift: { glyph: 'shard', spacing: 92, size: 27, color: '#436a8c' },
  aether_vesper: { glyph: 'spire', spacing: 86, size: 26, color: '#523f79' },
  aether_sanctum: { glyph: 'tower', spacing: 96, size: 28, color: '#485a8b' },
  aether_stream: { glyph: 'wave', spacing: 92, size: 25, color: '#377ea0' },
  aether_spires: { glyph: 'spire', spacing: 60, size: 28, color: '#806044' },
  aether_bastion: { glyph: 'tower', spacing: 70, size: 24, color: '#735030' },
  aether_civitas: { glyph: 'tower', spacing: 56, size: 24, color: '#855332' },
};

// --- the feature kinds ------------------------------------------------------------

registerMapFeature({
  id: 'peak', label: 'summit', glyph: 'summit', icon: '⛰', color: '#ece8dc',
  find: { kind: 'peaks', span: 520, minElevation: 0.72, salt: 0x9ea4, jitter: 0.6 },
  reach: 240, size: 52,
  names: {
    first: ['Grey', 'Black', 'Broken', 'Cloven', 'Old', 'High', 'Iron', 'Storm', "Widow's", "Crow's", 'Bleak', 'Hoar', 'Red', 'Silent'],
    second: ['Fang', 'Tooth', 'Horn', 'Crown', 'Cairn', 'Spire', 'Knuckle', 'Anvil', 'Watch', 'Peak', 'Helm', 'Throne'],
  },
  read: 'high ground — the summit stands in this country; crags crown the heights',
  inherit: {
    landmarks: [{ landmark: 'lone_mountain', chance: 0.6 }],
    relief: { lift: 0.16, dome: 0.3 },
  },
});

registerMapFeature({
  id: 'lode', label: 'lode', glyph: 'lode', icon: '⛏', color: '#f0c060',
  find: { kind: 'strewn', span: 1300, chance: 0.42, salt: 0x10de, jitter: 0.7, gates: [{ axis: 'elevation', min: 0.5 }] },
  reach: 230, size: 40,
  names: {
    first: ['Red', 'Deep', 'Cold', 'Old', 'Bright', 'Bitter', 'Grey', 'Rich', 'Black', 'Blind'],
    second: ['Lode', 'Seam', 'Vein', 'Delving', 'Gash', 'Adit', 'Reef'],
  },
  read: 'ore country — the harvest always stands here, and stands thick',
  inherit: { harvest: { bonus: [2, 4], always: true } },
});

registerMapFeature({
  id: 'lake', label: 'lake basin', glyph: 'lake', icon: '◉', color: '#5fa6d9',
  destination: { locale: 'lake_shores' },
  find: { kind: 'lakes', minRun: 6, radius: [34, 70] },
  reach: 200,
  names: {
    first: ['Still', 'Black', 'Mirror', 'Cold', 'Long', 'Dead', 'Silver', 'Grey', 'Hollow'],
    second: ['Mere', 'Tarn', 'Water', 'Lake', 'Pool', 'Loch'],
  },
  read: 'a lake basin — the river dies here and the water stands',
  inherit: {
    landmarks: [{ landmark: 'great_lake', chance: 0.75 }, { landmark: 'lake', chance: 0.5 }],
  },
});
