/** One water material. Geometry, hazard tells and shore dressing belong to callers. */
export const WATER_SURFACE = {
  deep: '#1c4d60', rim: '#65b4ae', highlight: '#e3fffd', shadow: '#0a2635',
  spacingX: 44, spacingY: 22, length: 14, amplitude: 1.55,
  speed: 1.65, drift: 4.6, opacity: .47,
};
export const WATER_LOOK = {
  rim: { color: '#142e35', alpha: 0.65, grow: 2 },
  core: { color: WATER_SURFACE.deep, alpha: 0.95 },
  fords: { lighten: 0.3, alpha: 0.55 },
  sheen: { color: WATER_SURFACE.highlight },
  waterMotion: true,
};

const waters = new Set(['water', 'deep_water', 'locale_river', 'lake_shallows', 'lake_deep',
  'tide_pool', 'spring_pool', 'rimstone_pool', 'weep_spring', 'soul_water', 'mere_water', 'mere_water_fading', 'cistern_water',
  'sulphur_shelf', 'sulphur_deep', 'sulphur_pool', 'prism_pool', 'brine_sink']);
export function ordinaryWater(region: string): boolean { return waters.has(region); }
