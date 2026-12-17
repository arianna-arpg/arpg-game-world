// The next review is isolated from the frozen Page 40 paintings.

import {type Brush,type Plate,type Paint} from './portraitInk';


type Segment=(brush:Brush,index:number,end:boolean)=>void;
export const next=new Map<string,Plate & {segment?:Segment}>();
export function study(id:string,family:string,frame:string,mark:string,radius:number,paint:Paint,segment?:Segment){
  if(next.has(id))throw Error('Repeated subject '+id);
  next.set(id,{family,frame,mark,radius,paint,segment});
}
