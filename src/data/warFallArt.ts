/** Defeat marks share a house material. Rank chooses between the front's tool and its seat of power. */
export const WAR_FALL_HOUSES = ['pyre','chain','carrion','door','edict','hush','siege','tithe','banner'] as const;
export type WarHouse = typeof WAR_FALL_HOUSES[number];
export type WarRank = 'marshal' | 'lord';
export interface WarFallArt { kind:'warFall'; house:WarHouse; rank:WarRank }
export const warFallKey=(house:WarHouse,rank:WarRank)=>`warFall_${house}_${rank}` as const;
export const WAR_FALL_TIME = {marshal:2.35,lord:2.9} as const;
export const WAR_FALL_MOMENTS=Object.fromEntries(WAR_FALL_HOUSES.flatMap(house=>
  (['marshal','lord'] as const).map(rank=>[warFallKey(house,rank),{kind:'warFall',house,rank}]))) as
  Record<ReturnType<typeof warFallKey>,WarFallArt>;
