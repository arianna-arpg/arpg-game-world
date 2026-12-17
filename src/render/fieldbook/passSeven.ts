import type {expedition} from './expedition';

export const caravan:typeof expedition=new Map();
type Study=NonNullable<ReturnType<typeof caravan.get>>;

export function study(id:string,family:string,frame:string,mark:string,radius:number,paint:Study['paint'],section?:Study['section']){
  if(caravan.has(id))throw Error('Duplicate painting '+id);
  caravan.set(id,{family,frame,mark,radius,paint,section});
}
