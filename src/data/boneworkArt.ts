export const BONE_PARTS = ['heart','skull','ribs','claws','maw','legs','eyes','spine','gut','hide','lung','trigger_hand','powder_gut','chambered_eye','specimen'] as const;
export type BonePart=typeof BONE_PARTS[number];
export const BONEWORK_TIME={tools:2.3, graft:2.2, stow:.65, rise:2.45, fall:2.4, depart:2.3} as const;
export type BoneworkBeat=keyof typeof BONEWORK_TIME;
export interface BoneworkCue {parts:BonePart[]; target?:{x:number;y:number}}
export interface BoneOffering {pos:{x:number;y:number}; art:BonePart; glyph:string; label:string; frac:number}
export const boneworkKey=(beat:BoneworkBeat)=>`bonework_${beat}` as const;
export interface BoneworkArt {kind:'bonework';beat:BoneworkBeat;raised:true;witnessGap?:number}
export const BONEWORK_MOMENTS=Object.fromEntries((Object.keys(BONEWORK_TIME) as BoneworkBeat[]).map(beat=>[
  boneworkKey(beat),{kind:'bonework',beat,raised:true,...(beat==='rise'?{witnessGap:0}:{})}
])) as Record<ReturnType<typeof boneworkKey>,BoneworkArt>;
export function copyBonework(cue?:BoneworkCue):BoneworkCue|undefined{
  return cue&&{parts:[...cue.parts],target:cue.target&&{...cue.target}};
}
