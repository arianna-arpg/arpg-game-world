import type {expedition} from './expedition';

export const passTwelve:typeof expedition=new Map();
type Study=NonNullable<ReturnType<typeof passTwelve.get>>;

export function study(id:string,family:string,frame:string,mark:string,radius:number,paint:Study['paint'],section?:Study['section']){
  if(passTwelve.has(id))throw Error('Duplicate painting '+id);
  passTwelve.set(id,{family,frame,mark,radius,paint,section,continuous:true});
}
