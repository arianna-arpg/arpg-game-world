import { RIFTWORK_FORMS, type RiftworkForm } from './riftworkArt';

export type WakeSign = 'fault' | 'clinker' | 'rime';
export interface TitanWarningArt { form:WakeSign; born:number; seconds:number; heading:number; seed:number }
export type HerdSign = 'broad' | 'amble' | 'file';
export type WildSign = WakeSign | HerdSign | RiftworkForm;
export type WildSignArt = {kind:'wildSign'; form:WildSign; raised:true; witnessGap?:number};
export const WILD_SIGN_SECONDS={wake:2.55, crossing:2.6, horizon:2.5} as const;
export const wildSignKey=(form:WildSign)=>`wildSign_${form}` as const;
const ground: (WakeSign|HerdSign)[]=['fault','clinker','rime','broad','amble','file'];
export const WILD_SIGNS=Object.fromEntries([
  ...ground.map(form=>[wildSignKey(form),{kind:'wildSign',form,raised:true}]),
  ...RIFTWORK_FORMS.map(form=>[wildSignKey(form),{kind:'wildSign',form,raised:true,witnessGap:31}]),
]) as Record<ReturnType<typeof wildSignKey>, WildSignArt>;
