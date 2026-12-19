export const QUARRY_CUTS=['cage','loom','latch','stitch'] as const;
export type QuarryCut=typeof QUARRY_CUTS[number];
export const HUNT_TIME={issue:2.15,chart:2.4,mark:2.3,trail:2.35,claim:2.45,home:2.42,empty:2.15} as const;
export type HuntBeat=keyof typeof HUNT_TIME;
export const sutureKey=(cut:QuarryCut,beat:HuntBeat)=>`suture_${cut}_${beat}` as const;
export interface SutureArt {kind:'sutureHunt';cut:QuarryCut;beat:HuntBeat;raised:true;witnessGap?:number}
export const SUTURE_MOMENTS=Object.fromEntries(QUARRY_CUTS.flatMap(cut=>
  (Object.keys(HUNT_TIME) as HuntBeat[]).map(beat=>[sutureKey(cut,beat),{
    kind:'sutureHunt',cut,beat,raised:true,
    ...(beat==='mark'?{witnessGap:0}:beat==='chart'||beat==='home'?{witnessGap:22}:beat==='trail'?{witnessGap:18}:{})
  }])
)) as Record<ReturnType<typeof sutureKey>,SutureArt>;
