import { ease, oval, panel, thread } from './odysseyBrush';

type Brush=CanvasRenderingContext2D;
type Paint=(c:Brush, motion:number, t:number, accent:string)=>void;
const ink='#342c2c', steel='#9aadb0', shine='#eee2c4', brass='#d2aa60', wood='#97734f',
  bone='#d6c8a6', shadow='#53505a', moss='#8aab79', coal='#665566', tau=Math.PI*2;

function local(c:Brush,x:number,y:number,turn:number,draw:()=>void){
  c.save();c.translate(x,y);c.rotate(turn);draw();c.restore();
}
function rod(c:Brush,x:number,y:number,ex:number,ey:number,tint:string,width:number){
  const cx=(x+ex)/2,cy=(y+ey)/2;
  thread(c,x,y,cx,cy,ex,ey,ink,width+1.5);thread(c,x,y,cx,cy,ex,ey,tint,width);
}
function arc(c:Brush,x:number,y:number,rx:number,ry:number,start:number,end:number,tint:string,width:number,angle=0){
  c.beginPath();c.ellipse(x,y,rx,ry,angle,start,end);c.strokeStyle=tint;c.lineWidth=width;c.stroke();
}
function gem(c:Brush,x:number,y:number,w:number,h:number,tint:string){
  panel(c,[x,y-h,x+w,y-1,x+1,y+h,x-w,y+1],tint,ink,.85);
  thread(c,x-w+.7,y,x-1,y-2,x,y-h+1,shine,.95);
}
function leaf(c:Brush,x:number,y:number,angle:number,size:number,tint:string){
  local(c,x,y,angle,()=>{
    c.beginPath();c.moveTo(-size,0);c.quadraticCurveTo(-2,-size,size,0);c.quadraticCurveTo(1,size*.62,-size,0);
    c.fillStyle=tint;c.fill();c.strokeStyle=ink;c.lineWidth=1;c.stroke();
    thread(c,-size+2,0,0,-1,size-1,0,shine,.9);
  });
}
function flag(c:Brush,x:number,y:number,size:number,lean:number,tint:string,fray=false){
  local(c,x,y,lean,()=>{
    rod(c,0,1,0,-size,wood,1.9);
    const h=size*.53,w=size*.64;
    panel(c,[0,-size,w*.42,-size+1,w,-size+.2,w-1,-size+h*.57,w+(fray?-3:1),-size+h-1,
      w*.45,-size+h-(fray?3:1),0,-size+h],tint,ink,1);
    thread(c,.5,-size+2,w*.46,-size+3,w-1,-size+1.4,shine,.9);
  });
}
function blade(c:Brush,x:number,y:number,angle:number,length:number,tint=steel){
  local(c,x,y,angle,()=>{
    rod(c,0,0,0,4.5,wood,2.2);rod(c,-3.5,0,3.5,0,brass,1.6);
    panel(c,[-2,-1,-1,-length+3,.6,-length,2,-2],tint,ink,.85);
    thread(c,0,-3,0,-length*.6,.6,-length+2,shine,.8);
  });
}
function cog(c:Brush,x:number,y:number,r:number,turn:number){
  const p:number[]=[];for(let i=0;i<32;i++){const a=turn+i*tau/32,rad=i%4<2?r:r*.79;p.push(x+rad*Math.cos(a),y+rad*Math.sin(a));}
  panel(c,p,'#a98d63',ink,1);arc(c,x,y,r*.52,r*.52,0,tau,shine,1);oval(c,x,y,r*.20,r*.20,ink);
}
function horn(c:Brush,x:number,y:number,angle:number,size:number,tint=bone){
  local(c,x,y,angle,()=>{
    c.beginPath();c.moveTo(-3,2);c.quadraticCurveTo(0,-size*.33,size,-size);c.quadraticCurveTo(size*.27,-size*.12,2,3);
    c.closePath();c.fillStyle=tint;c.fill();c.strokeStyle=ink;c.lineWidth=1.1;c.stroke();
  });
}
function struck(t:number,start=.24,span=.36){return Math.sin(Math.PI*ease((t-start)/span));}

export type { Brush, Paint };
export { ink, steel, shine, brass, wood, bone, shadow, moss, coal, tau, local, rod, arc, gem, leaf, flag, blade, cog, horn, struck };
