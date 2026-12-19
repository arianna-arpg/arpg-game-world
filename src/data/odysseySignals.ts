/** Campaign messages have a physical source (a messenger, hunter or warband),
 * or are news for each adventurer. Both use ordinary replicated world flashes. */
export const ODYSSEY_SIGNS = {
  spotted:   { color: '#ffe09b', radius: 37, seconds: 1.5, personal: false },
  intercept: { color: '#efcc9b', radius: 42, seconds: 1.65, personal: false },
  escaped:   { color: '#ddb78c', radius: 42, seconds: 1.75, personal: false },
  hunt:      { color: '#d6c8ab', radius: 47, seconds: 1.80, personal: false },
  wave:      { color: '#cc744f', radius: 48, seconds: 2.15, personal: false },
  march:     { color: '#e6bc72', radius: 43, seconds: 2.15, personal: true },
  assault:   { color: '#da985e', radius: 45, seconds: 2.05, personal: true },
  raided:    { color: '#ed9269', radius: 42, seconds: 1.95, personal: true },
  secure:    { color: '#c5db9b', radius: 42, seconds: 2.10, personal: true },
  stores:    { color: '#f8ac5e', radius: 42, seconds: 2.15, personal: true },
  ledger:    { color: '#efcf96', radius: 41, seconds: 1.95, personal: true },
  crypt:     { color: '#b2d5ca', radius: 43, seconds: 2.20, personal: true },
  convoy:    { color: '#d9c299', radius: 43, seconds: 2.05, personal: true },
  furnace:   { color: '#cfdbda', radius: 44, seconds: 2.20, personal: true },
  tithe:     { color: '#c6d68b', radius: 44, seconds: 2.00, personal: true },
  brood:     { color: '#ffca74', radius: 42, seconds: 2.15, personal: true },
  feast:     { color: '#e7caa0', radius: 43, seconds: 2.00, personal: true },
} as const;
export type OdysseySign = keyof typeof ODYSSEY_SIGNS;
export type OdysseyOperationSign = 'stores' | 'ledger' | 'crypt' | 'convoy' | 'furnace' | 'tithe' | 'brood' | 'feast';
export const odysseyKey = (beat: OdysseySign) => `odyssey_${beat}` as const;
export interface OdysseyArt {
  kind: 'odysseySignal'; beat: OdysseySign; raised: true; witnessGap?: number; bearing?: boolean;
}
const signs = Object.keys(ODYSSEY_SIGNS) as OdysseySign[];
export const ODYSSEY_MOMENTS = Object.fromEntries(signs.map(beat => [
  odysseyKey(beat), { kind: 'odysseySignal', beat, raised: true, witnessGap: beat === 'spotted' ? 6 : 15 } satisfies OdysseyArt,
])) as Record<ReturnType<typeof odysseyKey>, OdysseyArt>;
export const ODYSSEY_PERSONAL = new Set<string>(signs.filter(beat => ODYSSEY_SIGNS[beat].personal).map(beat => 'world:' + odysseyKey(beat)));
type PhysicalSign = { [K in OdysseySign]: typeof ODYSSEY_SIGNS[K]['personal'] extends false ? K : never }[OdysseySign];
const physicalSigns = signs.filter((beat): beat is PhysicalSign => !ODYSSEY_SIGNS[beat].personal);
const bearingKey = (beat: PhysicalSign) => `odysseyBearing_${beat}` as const;
export const ODYSSEY_EDGE_ART = Object.fromEntries(physicalSigns.map(beat => [
  bearingKey(beat), { kind: 'odysseySignal', beat, raised: true, bearing: true } satisfies OdysseyArt,
])) as Record<ReturnType<typeof bearingKey>, OdysseyArt>;
export const ODYSSEY_BEARINGS = new Map<string,string>(physicalSigns.map(beat => ['world:' + odysseyKey(beat), 'world:' + bearingKey(beat)]));
