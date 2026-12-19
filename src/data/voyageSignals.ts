/** The sea atlas may choose a landing sign per island. Ship encounters use
 * the same lifetime, scale and layer declarations as the landing artwork. */
export const VOYAGE_SIGNS = {
  castoff:   { radius: 48, seconds: 1.65, color: '#a7dfdf' },
  harbor:    { radius: 38, seconds: 1.75, color: '#e7c692' },
  breakers:  { radius: 49, seconds: 1.65, color: '#dceae7' },
  sighting:  { radius: 66, seconds: 2.20, color: '#b8e4db' },
  boarding:  { radius: 40, seconds: 1.80, color: '#c2d9cf' },
  court:     { radius: 56, seconds: 2.15, color: '#a0c8bc' },
  retreat:   { radius: 45, seconds: 1.90, color: '#c5e1ce' },
  beastfang: { radius: 43, seconds: 1.80, color: '#c2bd80' },
  corsair:   { radius: 43, seconds: 2.00, color: '#d9bc87' },
  reliquary: { radius: 44, seconds: 2.10, color: '#becbdb' },
  atoll:     { radius: 43, seconds: 1.95, color: '#efaf70' },
  siren:     { radius: 46, seconds: 2.25, color: '#ccdde4' },
  refuge:    { radius: 44, seconds: 2.15, color: '#b7d69a' },
  leviathan: { radius: 51, seconds: 2.25, color: '#c3d3c5' },
} as const;
export type VoyageSign = keyof typeof VOYAGE_SIGNS;
export const voyageKey = (beat: VoyageSign) => `voyage_${beat}` as const;
export interface VoyageArt {kind:'voyage'; beat: VoyageSign; raised:boolean; bearing?:boolean}
const signs = Object.keys(VOYAGE_SIGNS) as VoyageSign[];
export const VOYAGE_MOMENTS = Object.fromEntries(signs.map(beat => [voyageKey(beat), {
  kind:'voyage', beat, raised:!['court','breakers','castoff'].includes(beat),
} satisfies VoyageArt])) as Record<ReturnType<typeof voyageKey>, VoyageArt>;
export const VOYAGE_BEARINGS = new Map([
  ['world:voyage_sighting','world:voyageSailBearing'],
  ['world:voyage_court','world:voyageCourtBearing'],
  ['world:voyage_retreat','world:voyageRetreatBearing'],
]);
