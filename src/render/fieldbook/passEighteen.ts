import type {expedition} from './expedition';

export const passEighteen:typeof expedition=new Map();
type Study=NonNullable<ReturnType<typeof passEighteen.get>>;

export function study(id:string,family:string,frame:string,mark:string,radius:number,paint:Study['paint'],section?:Study['section']){
  if(passEighteen.has(id))throw Error('Duplicate painting '+id);
  passEighteen.set(id,{family,frame,mark,radius,paint,section,continuous:true});
}
