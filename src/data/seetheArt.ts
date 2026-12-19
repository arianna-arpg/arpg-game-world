/** The host supplies the real brood pressure or stream cap at the moment of the cue. */
export const SEETHE_SECONDS = {
  throat:2.9, cache:2.65, spill:1.8, pinch:2.1, sealed:2.5, spent:2.65,
  passage:2.75, alate:1.35, shed:1.75, stray:1.6, wheel:2.7, tremor:2.55, nectar:2.55,
} as const;
export type SeetheBeat=keyof typeof SEETHE_SECONDS;
export type FlightForm='veil'|'braid'|'bank';
export interface SeetheCue { load:number; form?:FlightForm }
export type SeetheArt={kind:'seethe';beat:SeetheBeat;worn:boolean};
export const seetheKey=(beat:SeetheBeat)=>`seethe_${beat}` as const;
export const SEETHE_MOMENTS=Object.fromEntries((Object.keys(SEETHE_SECONDS) as SeetheBeat[])
  .map(beat=>[seetheKey(beat),{kind:'seethe',beat,worn:beat==='throat'||beat==='cache'}])) as Record<ReturnType<typeof seetheKey>,SeetheArt>;
