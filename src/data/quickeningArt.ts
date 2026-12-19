import type { ZoneDef } from './zones';

export const QUICK_GROUNDS = ['grain', 'wood', 'stone', 'ice'] as const;
export type QuickGround = typeof QUICK_GROUNDS[number];
export interface QuickLandscape { tilesets?: Record<string, QuickGround>; biomes?: Record<string, QuickGround>; default?: QuickGround }
export function quickGround(zone: Pick<ZoneDef, 'tileset' | 'biome'> | undefined, landscape?: QuickLandscape): QuickGround {
  return (zone?.tileset && landscape?.tilesets?.[zone.tileset]) || (zone?.biome && landscape?.biomes?.[zone.biome]) || landscape?.default || 'stone';
}
export const QUICK_TIME = { mapOpen: 2.30, mapClose: 2.30, wake: 2.40, rest: 2.40, form: 2.15, bearing: 2.05, break: 2.35, spent: 2.10 };
export type QuickBeat = keyof typeof QUICK_TIME;
export const quickGroup = (zoneId: string, arcId: string) => 'quick:' + zoneId + ':' + arcId;
export interface QuickNews { zoneId: string; arcId: string; beat: 'open' | 'close'; text: string; color: string }
export const quickKey = (ground: QuickGround, beat: QuickBeat) => `quicken_${ground}_${beat}` as const;
export interface QuickArt { kind: 'quickeningLand'; ground: QuickGround; beat: QuickBeat; raised: boolean; worn: boolean; upright: boolean; witnessGap?: number; bodyReveal?: { floor: number; fullAt: number } }
export const QUICK_MOMENTS = Object.fromEntries(QUICK_GROUNDS.flatMap(ground =>
  (Object.keys(QUICK_TIME) as QuickBeat[]).map(beat => [quickKey(ground, beat), {
    kind: 'quickeningLand', ground, beat, raised: beat !== 'wake' && beat !== 'rest',
    worn: beat === 'form', upright: true, bodyReveal: beat === 'form' ? { floor: .34, fullAt: .43 } : undefined,
    witnessGap: beat === 'mapOpen' || beat === 'mapClose' ? 23 : undefined,
  }])
)) as Record<ReturnType<typeof quickKey>, QuickArt>;
