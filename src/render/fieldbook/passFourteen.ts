import type {expedition} from './expedition';

export const passFourteen:typeof expedition=new Map();
type Study=NonNullable<ReturnType<typeof passFourteen.get>>;

export function study(id:string,family:string,frame:string,mark:string,radius:number,paint:Study['paint'],section?:Study['section']){
  if(passFourteen.has(id))throw Error('Duplicate painting '+id);
  passFourteen.set(id,{family,frame,mark,radius,paint,section,continuous:true});
}
