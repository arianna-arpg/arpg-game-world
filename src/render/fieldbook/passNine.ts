import type {expedition} from './expedition';

export const fauna:typeof expedition=new Map();
type Study=NonNullable<ReturnType<typeof fauna.get>>;

export function study(id:string,family:string,frame:string,mark:string,radius:number,paint:Study['paint'],section?:Study['section']){
  if(fauna.has(id))throw Error('Duplicate painting '+id);
  fauna.set(id,{family,frame,mark,radius,paint,section,continuous:true});
}
