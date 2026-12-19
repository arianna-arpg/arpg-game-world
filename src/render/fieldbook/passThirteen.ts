import type {expedition} from './expedition';

export const passThirteen:typeof expedition=new Map();
type Study=NonNullable<ReturnType<typeof passThirteen.get>>;

export function study(id:string,family:string,frame:string,mark:string,radius:number,paint:Study['paint'],section?:Study['section']){
  if(passThirteen.has(id))throw Error('Duplicate painting '+id);
  passThirteen.set(id,{family,frame,mark,radius,paint,section,continuous:true});
}

// Keep every targetable part aligned with its game socket, even in motion.
import type {Brush} from './portraitInk';

export function mounts(d:Brush,id:string){
  for(const socket of d.sockets){

    const k=socket.scale;
    d.at(socket.dx*100,socket.dy*100,socket.rot??0,()=>passThirteen.get(socket.monster)!.paint(d),k,socket.dy<0?-k:k);
  }
}
