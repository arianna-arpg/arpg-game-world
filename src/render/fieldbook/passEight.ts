import type {expedition} from './expedition';

export const voyage:typeof expedition=new Map();
type Study=NonNullable<ReturnType<typeof voyage.get>>;

export function study(id:string,family:string,frame:string,mark:string,radius:number,paint:Study['paint'],section?:Study['section']){
  if(voyage.has(id))throw Error('Duplicate painting '+id);
  voyage.set(id,{family,frame,mark,radius,paint,section});
}
