import type {expedition} from './expedition';

export const passSeventeen:typeof expedition=new Map();
type Study=NonNullable<ReturnType<typeof passSeventeen.get>>;

export const heldItems=new Map<string,string>();
export function study(id:string,family:string,frame:string,mark:string,radius:number,paint:Study['paint'],held?:string){
  if(passSeventeen.has(id))throw Error('Duplicate painting '+id);
  if(held)heldItems.set(id,held);
  passSeventeen.set(id,{family,frame,mark,radius,paint,continuous:true});
}
