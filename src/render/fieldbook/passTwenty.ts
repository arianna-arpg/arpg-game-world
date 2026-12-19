import type {expedition} from './expedition';

export const passTwenty:typeof expedition=new Map();
type Study=NonNullable<ReturnType<typeof passTwenty.get>>;

export function study(id:string,family:string,frame:string,mark:string,radius:number,paint:Study['paint'],section?:Study['section']){
  if(passTwenty.has(id))throw Error('Duplicate painting '+id);
  passTwenty.set(id,{family,frame,mark,radius,paint,section,continuous:true});
}
