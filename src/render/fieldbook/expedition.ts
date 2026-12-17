// From Bog Dweller onward. Multipart studies paint the actual child portraits
// on the same sockets as the game, with joints designed for that specific body.

import {type Brush,type Plate,type Paint} from './portraitInk';


type Section=(d:Brush,index:number,tip:boolean)=>void;
export const expedition=new Map<string,Plate & {section?:Section;continuous?:boolean}>();
export function plate(id:string,family:string,frame:string,mark:string,radius:number,paint:Paint,section?:Section){
  if(expedition.has(id))throw Error('Repeated plate '+id);
  expedition.set(id,{family,frame,mark,radius,paint,section});
}
