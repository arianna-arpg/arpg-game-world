import type {expedition} from './expedition';

export const passTen:typeof expedition=new Map();
type Study=NonNullable<ReturnType<typeof passTen.get>>;

export function study(id:string,family:string,frame:string,mark:string,radius:number,paint:Study['paint'],section?:Study['section']){
  if(passTen.has(id))throw Error('Duplicate painting '+id);
  passTen.set(id,{family,frame,mark,radius,paint,section,continuous:true});
}
