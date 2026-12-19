/** Road gear identifies the band. Its handling identifies intent. */
export const BRIGAND_KITS = ['pennon', 'grapnel', 'kerchief'] as const;
export type BrigandKit = typeof BRIGAND_KITS[number];
export const ROAD_RAID_TIME = {arrive:2.65, close:2.15, leave:2.7, approach:2.1, away:2.2, rush:1.35} as const;
export type RoadRaidBeat = keyof typeof ROAD_RAID_TIME;
export type BrigandGesture = 'arrive' | 'close' | 'leave';
export interface RoadRaidArt { kind:'roadRaid'; kit:BrigandKit; beat:RoadRaidBeat; worn:boolean; upright:boolean }
export const roadRaidKey = (kit:BrigandKit, beat:RoadRaidBeat) => `highway_${kit}_${beat}` as const;
export const ROAD_RAID_MOMENTS = Object.fromEntries(BRIGAND_KITS.flatMap(kit =>
  (Object.keys(ROAD_RAID_TIME) as RoadRaidBeat[]).map(beat => [roadRaidKey(kit,beat),{
    kind:'roadRaid', kit, beat, upright:kit==='pennon', worn:beat==='arrive'||beat==='close'||beat==='leave',
  }])
)) as Record<ReturnType<typeof roadRaidKey>,RoadRaidArt>;
