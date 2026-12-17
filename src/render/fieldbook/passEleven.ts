import type {expedition} from './expedition';

export const passEleven:typeof expedition=new Map();
type Study=NonNullable<ReturnType<typeof passEleven.get>>;

export function study(id:string,family:string,frame:string,mark:string,radius:number,paint:Study['paint'],section?:Study['section']){
  if(passEleven.has(id))throw Error('Duplicate painting '+id);
  passEleven.set(id,{family,frame,mark,radius,paint,section,continuous:true});
}
