import { RIFTWORK_FORMS } from './riftworkArt';
import type { WarHouse } from './warFallArt';

export const CHAMBER_FORMS = [...RIFTWORK_FORMS, 'cleft', 'prism', 'slag'] as const;
export type ChamberForm = typeof CHAMBER_FORMS[number];
export interface ChamberSeal {form:ChamberForm; color:string; house?:WarHouse}
export const CHAMBER_TIME = {manifest:2.35, bearing:2.35, release:2.45} as const;
export type ChamberBeat = keyof typeof CHAMBER_TIME;
export const chamberKey=(form:ChamberForm,beat:ChamberBeat)=>`chamber_${form}_${beat}` as const;
export interface ChamberArt {kind:'chamber'; form:ChamberForm; beat:ChamberBeat; raised:true; witnessGap?:number}
export const CHAMBER_MOMENTS=Object.fromEntries(CHAMBER_FORMS.flatMap(form=>
  (Object.keys(CHAMBER_TIME) as ChamberBeat[]).map(beat=>[chamberKey(form,beat),{
    kind:'chamber',form,beat,raised:true,
    // Independent shoulder attachment lets a warded champion wear its ward-breaking arrival too.
    ...(beat==='manifest'?{witnessGap:0}:beat==='bearing'?{witnessGap:19}:{})
  }])
)) as Record<ReturnType<typeof chamberKey>,ChamberArt>;
