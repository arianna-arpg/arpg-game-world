/** The source chooses its own silhouette. Only surveying can open a chart. */
export const BEARING_ART = [
  'miasma','adrenal','mutant','drove','haunt','coach','court','stray','wisp',
  'lantern','bell','flags','writ','harbor','gulls','island','rootway','lodestone',
] as const;
export type BearingArt = typeof BEARING_ART[number];
export const BEARINGS = {
  gap: 58, whisperSec: 2.2, chartSec: 2.6, stagger: .38,
  separation: 1.12, concurrent: 2, backlog: 12,
};
export type WayfindingArt = {
  kind:'wayfinding'; mark:BearingArt; mapped:boolean; raised:true; witnessGap:number;
};
export const wayfindingKey = (mark:BearingArt, mapped:boolean) =>
  `wayfinding_${mark}_${mapped?'chart':'whisper'}` as const;
export const WAYFINDING_MOMENTS = {} as Record<ReturnType<typeof wayfindingKey>, WayfindingArt>;
for (const mark of BEARING_ART) for (const mapped of [false,true]) {
  WAYFINDING_MOMENTS[wayfindingKey(mark,mapped)] =
    { kind:'wayfinding',mark,mapped,raised:true,witnessGap:BEARINGS.gap };
}
