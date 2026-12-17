import type {expedition} from './expedition';

export const passFifteen:typeof expedition=new Map();
type Study=NonNullable<ReturnType<typeof passFifteen.get>>;

export function study(id:string,family:string,frame:string,mark:string,radius:number,paint:Study['paint'],section?:Study['section']){
  if(passFifteen.has(id))throw Error('Duplicate painting '+id);
  passFifteen.set(id,{family,frame,mark,radius,paint,section,continuous:true});
}
