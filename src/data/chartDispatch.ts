import type { QuayInstrument } from './quaySignals';

export type CoastSignal=QuayInstrument|'watch';
export type ChartDispatchForm=`${CoastSignal}_siege`|`${CoastSignal}_fall`|'riftRoad'|'questRoad'|'observer';
export type ChartDispatchArt={kind:'chartDispatch';form:ChartDispatchForm;raised:true;witnessGap:number};
export const dispatchKey=(form:ChartDispatchForm)=>`dispatch_${form}` as const;
const forms:ChartDispatchForm[]=['riftRoad','questRoad','observer'];
for(const instrument of ['lantern','bell','flags','watch'] as const)forms.push(`${instrument}_siege`,`${instrument}_fall`);
export const DISPATCH_ART=Object.fromEntries(forms.map(form=>[dispatchKey(form),{kind:'chartDispatch',form,raised:true,witnessGap:25}])) as Record<ReturnType<typeof dispatchKey>,ChartDispatchArt>;
