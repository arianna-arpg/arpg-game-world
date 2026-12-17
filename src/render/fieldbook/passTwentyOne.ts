import type {expedition} from './expedition';

export const passTwentyOne:typeof expedition=new Map();
type Study=NonNullable<ReturnType<typeof passTwentyOne.get>>;

export function study(id:string,family:string,frame:string,mark:string,radius:number,paint:Study['paint'],section?:Study['section']){
  if(passTwentyOne.has(id))throw Error('Duplicate painting '+id);
  passTwentyOne.set(id,{family,frame,mark,radius,paint,section,continuous:true});
}
