import type {expedition} from './expedition';

export const passNineteen:typeof expedition=new Map();
type Study=NonNullable<ReturnType<typeof passNineteen.get>>;

export function study(id:string,family:string,frame:string,mark:string,radius:number,paint:Study['paint'],section?:Study['section']){
  if(passNineteen.has(id))throw Error('Duplicate painting '+id);
  passNineteen.set(id,{family,frame,mark,radius,paint,section,continuous:true});
}
