import type { LookDef } from '../render/vis/parts';

export const QUAY_INSTRUMENTS = ['lantern','bell','flags'] as const;
export type QuayInstrument = typeof QUAY_INSTRUMENTS[number];
export type QuayBeat = 'arm'|'wave'|'ebb'|'break'|'bearing';
export interface HarborWave { current:number; total:number }
export interface QuayMoment { kind:'quaySignal'; instrument:QuayInstrument; beat:QuayBeat; worn:boolean; upright:true }
export const quayMoment = (instrument:QuayInstrument,beat:QuayBeat) => `quay_${instrument}_${beat}` as const;
export const QUAY_SIGNAL_TIME={strike:2.15,collapse:2.35,bearing:1.85};
export function quayTally(current:number,total:number):HarborWave {
  const slots=Math.min(8,Math.max(1,total));
  const lit=current>=total?slots:Math.min(slots-1,Math.max(current>0?1:0,Math.floor(current*slots/Math.max(1,total))));
  return {current:lit,total:slots};
}
export const quayFrame=(instrument:QuayInstrument)=>'quayWard_'+instrument+'_frame';
export function settledQuayLook(instrument:QuayInstrument,current:number,total:number){
  const tally=quayTally(current,total);
  return 'quayWard_'+instrument+'_set_'+tally.current+'_'+tally.total;
}
export const QUAY_MOMENTS=Object.fromEntries(QUAY_INSTRUMENTS.flatMap(instrument=>
  (['arm','wave','ebb','break','bearing'] as const).map(beat=>[quayMoment(instrument,beat),{kind:'quaySignal',instrument,beat,worn:beat!=='break'&&beat!=='bearing',upright:true}])
)) as Record<ReturnType<typeof quayMoment>,QuayMoment>;
export function buildQuayLooks(classes:Record<string,{signal?:QuayInstrument;siege:{waves:number}}>):Record<string,LookDef>{
  const looks:Record<string,LookDef>={quayWard_raising:{worldAligned:true,untargetableAlpha:1,parts:[]}};
  for(const cls of Object.values(classes)){
    const instrument=cls.signal??'lantern',total=quayTally(0,cls.siege.waves).total;
    const face=(settled:boolean,current=0):LookDef=>({worldAligned:true,untargetableAlpha:1,
      parts:[{kind:'quayInstrument',params:{instrument,settled,current,total}}]});
    looks[quayFrame(instrument)]=face(false);
    for(let i=0;i<=total;i++)looks[settledQuayLook(instrument,i,total)]=face(true,i);
  }
  return looks;
}
