/** A sovereign's signature follows its local body, its omen and its distant seal. */
export const APPARITION_FORMS = ['hoarfrost','conductor','fault','furnace','bell'] as const;
export type ApparitionForm = typeof APPARITION_FORMS[number];
export const APPARITION_TIME = { omen:2.25, bearing:2.15, rise:2.2, sink:2.15, limp:2.25, fall:2.35, portend:2.15, signal:2.25, recede:2.1, scar:2.2 };
export type ApparitionBeat = keyof typeof APPARITION_TIME;
export const apparitionKey = (form:ApparitionForm,beat:ApparitionBeat) => `sovereign_${form}_${beat}` as const;
export const apparitionGroup = (zone:string,id:string) => 'apparition:'+zone+':'+id;
export interface ApparitionBodyPart {
  shape:import('../engine/actor').ActorShape; color:string; look?:string; material?:string; adorn?:import('../engine/actor').ActorAdorn;
  radius:number; facing:number; dx:number; dy:number;
}
export interface ApparitionBody extends ApparitionBodyPart { parts?:ApparitionBodyPart[] }
export interface ApparitionNews { zone:string; id:string; form:ApparitionForm; phase:'herald'|'manifest'|'depart'|'wounded'|'slain' }
export interface ApparitionArt { kind:'sovereign'; form:ApparitionForm; beat:ApparitionBeat; raised:boolean; worn:boolean; upright:boolean; witnessGap?:number; bodyReveal?: {floor:number;fullAt:number} }
export const APPARITION_MOMENTS = Object.fromEntries(APPARITION_FORMS.flatMap(form =>
  (Object.keys(APPARITION_TIME) as ApparitionBeat[]).map(beat=>[apparitionKey(form,beat),{
    kind:'sovereign', form, beat, raised:true, upright:true, worn:beat==='rise',
    witnessGap:['portend','signal','recede','scar'].includes(beat)?25:undefined,
    bodyReveal:beat==='rise'?{floor:.23,fullAt:.48}:undefined,
  }])
)) as Record<ReturnType<typeof apparitionKey>,ApparitionArt>;
