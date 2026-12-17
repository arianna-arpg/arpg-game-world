import type {expedition} from './expedition';

export const passSixteen:typeof expedition=new Map();
type Study=NonNullable<ReturnType<typeof passSixteen.get>>;

export function study(id:string,family:string,frame:string,mark:string,radius:number,paint:Study['paint'],section?:Study['section']){
  if(passSixteen.has(id))throw Error('Duplicate painting '+id);
  passSixteen.set(id,{family,frame,mark,radius,paint,section,continuous:true});
}
