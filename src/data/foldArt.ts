export const FOLD_PHASES=['found','feral','raid','withdraw','broken','held','gathered','empty'] as const;
export type FoldPhase=typeof FOLD_PHASES[number];
export type FoldAnimal='wool'|'feather'|'yoke';
export type FoldMotion=FoldPhase|'warning'|'touch'|'turn'|'lost'|'home'|'leave'|'trail';
export interface FoldCue { animal?:FoldAnimal; actor?:number; body?:number; from?:number; heading?:number; previous?:import('../engine/refugeDeparture').RefugeDeparture['body']; previousFacing?:number; fixture?:boolean }
export const foldKey=(motion:FoldMotion)=>`fold_${motion}` as const;
export type FoldArt={kind:'fold';motion:FoldMotion};
// Leave the middle of each gathering place open for livestock, combat and spoils.
export const foldFixtures = {
  pen: { x: -39, y: -17, radius: 21 },
  bell: { x: 27, y: -25, radius: 22 },
} as const;
export const foldSeconds:Record<FoldMotion,number>={found:2.1,feral:1.9,raid:2.1,withdraw:2.2,broken:1.9,held:1.85,gathered:1.82,empty:1.9,
  warning:1.45,touch:1.5,turn:1.55,lost:1.55,home:1.58,leave:1.25,trail:2.2};
export const FOLD_MOMENTS=Object.fromEntries((Object.keys(foldSeconds) as FoldMotion[]).map(motion=>
  [foldKey(motion),{kind:'fold',motion}])) as Record<ReturnType<typeof foldKey>,FoldArt>;
