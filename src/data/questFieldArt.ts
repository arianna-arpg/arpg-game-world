import { ASCENT_MOMENTS } from './ascentArt';
import { CALLING_MOMENTS, CALLINGS } from './callingArt';
import { FIELD_WORK, type FieldWork } from './vocationWorkArt';

export const VOCATION_DEEDS = [
  ...Object.keys(FIELD_WORK) as FieldWork[],
  ...CALLINGS,
] as const;
export type VocationDeed = typeof VOCATION_DEEDS[number];

/** A quest declares its field read independently of its payout or turn-in route. */
export const FIELD_DEVICES = {
  ratchet:'#deac6b', fetters:'#bec0d1', rawhide:'#d4b17e', brand:'#ed9a68',
  briar:'#b5c781', husk:'#cfce89', jaw:'#dec4a2',
} as const;
export const RETURN_TOKENS = {
  gravecall:{color:'#c0c6ad', destination:'cottage'}, keepsakes:{color:'#cebad5', destination:'stones'},
  depths:{color:'#a6c4c6', destination:'cottage'}, unmade:{color:'#d6b995', destination:'cottage'},
} as const;
export type FieldDevice = keyof typeof FIELD_DEVICES;
export type ReturnToken = keyof typeof RETURN_TOKENS;
type LegionStage = 'trail'|'release'|'memory';
export type QuestFieldCue = {kind:'trail'; device:FieldDevice; destination:string}
  | {kind:'release'|'memory'; device:FieldDevice} | {kind:'handoff'; device:ReturnToken}
  | {kind:'deed'; device:VocationDeed; color:string};
type FieldVoice = {stage:LegionStage;device:FieldDevice}|{stage:'handoff';device:ReturnToken}|{stage:'deed';device:VocationDeed};
export type QuestFieldArt = FieldVoice & {kind:'questField'; raised:true; witnessGap?:number; worn?:boolean; upright?:boolean; bearing?:boolean};
type FieldKey = `questField_${LegionStage}_${FieldDevice}` | `questField_handoff_${ReturnToken}` | `questField_deed_${VocationDeed}`;
type GuideKey = `questFieldGuide_${FieldDevice}`;
export const fieldKey = (cue:QuestFieldCue):FieldKey => `questField_${cue.kind}_${cue.device}` as FieldKey;
export const FIELD_STYLE = {
  trail:   {seconds:2.60, radius:39, gap:18, facing:-2.36},
  release: {seconds:2.65, radius:0,  gap:0,  facing:0},
  memory:  {seconds:2.70, radius:42, gap:17, facing:2.49},
  deed:    {seconds:2.80, radius:44, gap:41, facing:-2.90},
  handoff: {seconds:2.65, radius:42, gap:33, facing:3.02},
} satisfies Record<QuestFieldCue['kind'],{seconds:number;radius:number;gap:number;facing:number}>;
const art = {} as Record<FieldKey|GuideKey,QuestFieldArt>;
export const FIELD_ORDERS = new Set<string>();
export const FIELD_PERSONAL = new Set<string>();
for (const id of Object.keys(ASCENT_MOMENTS)) {
  FIELD_PERSONAL.add('world:'+id);
  FIELD_ORDERS.add('world:'+id);
}
for (const [id,art] of Object.entries(CALLING_MOMENTS)) if (art.stage==='crest') {
  FIELD_PERSONAL.add('world:'+id);
  FIELD_ORDERS.add('world:'+id);
}
export const FIELD_BEARINGS = new Map<string,string>();
for (const device of Object.keys(FIELD_DEVICES) as FieldDevice[]) {
  for (const stage of ['trail','release','memory'] as const) {
    const key = `questField_${stage}_${device}` as const;
    if (stage==='release') {
      art[key]={kind:'questField',stage,device,raised:true,worn:true,upright:true};
      const guide=`questFieldGuide_${device}` as const;
      art[guide]={kind:'questField',stage,device,raised:true,bearing:true};
      FIELD_BEARINGS.set('world:'+key,'world:'+guide);
    } else {
      art[key]={kind:'questField',stage,device,raised:true,witnessGap:FIELD_STYLE[stage].gap};
      FIELD_PERSONAL.add('world:'+key);
    }
  }
}
for (const device of Object.keys(RETURN_TOKENS) as ReturnToken[]) {
  const key=`questField_handoff_${device}` as const;
  art[key]={kind:'questField',stage:'handoff',device,raised:true,witnessGap:FIELD_STYLE.handoff.gap};
  FIELD_PERSONAL.add('world:'+key);
}
for(const device of VOCATION_DEEDS){
  const key=`questField_deed_${device}` as const;
  FIELD_ORDERS.add('world:'+key);
  art[key]={kind:'questField',stage:'deed',device,raised:true,witnessGap:FIELD_STYLE.deed.gap};
  FIELD_PERSONAL.add('world:'+key);
}
export const QUEST_FIELD_MOMENTS=art;
