// Facing space. Each subject is painted in units of 1/100 of its portrait radius.
// Contours use the material's shadow. Broad lights describe planes at play size.
import {mix} from '../vis/color';
import {pulseAt} from './livingMotion';
export type Socket={monster:string;dx:number;dy:number;rot?:number;scale:number};
export type Ctx=CanvasRenderingContext2D;
export type Pass='art'|'head'|'board';
export function ink(c:Ctx,t:number,pass:Pass='art',sockets:Socket[]=[],world=false,phase?:number,stride?:number){
  const dark='#251e2a',bone='#f3dfbc',gold='#e6b962',glow='#ffed9c';
  c.lineCap=c.lineJoin='round';
  const tint=(b:string,f=.32)=>mix(b,'#fff1ce',f),shade=(b:string,f=.42)=>mix(b,'#20182a',f);
  function at(x:number,y:number,a:number,paint:()=>void,sx=1,sy=sx){
    c.save();c.translate(x,y);c.rotate(a);c.scale(sx,sy);paint();c.restore();
  }
  function pair(paint:(s:number)=>void){paint(1);at(0,0,0,()=>paint(-1),1,-1)}
  function layer(which:Pass,paint:()=>void){
    if(pass!=='art'&&pass!==which)return;
    c.save();c.globalAlpha=1;paint();c.restore();
  }
  function fill(col:string,edge=0){
    c.fillStyle=col;c.fill();
    if(edge){c.strokeStyle=shade(col,.72);c.lineWidth=edge;c.stroke()}
  }
  function e(col:string,x:number,y:number,u:number,v=u,a=0,edge=0){
    c.beginPath();c.ellipse(x,y,u,v,a,0,Math.PI*2);fill(col,edge);
  }
  function oval(col:string,x:number,y:number,u:number,v=u,a=0){
    at(x,y,a,()=>{
      e(shade(col,.28),0,0,u,v,0,3);
      e(col,-u*.06,-v*.12,u*.93,v*.85);
      e(tint(col,.29),-u*.23,-v*.45,u*.47,v*.235,-.18);
    });
  }
  function ring(col:string,w:number,x:number,y:number,u:number,v=u,a=0,start=0,end=6.284){
    c.beginPath();c.ellipse(x,y,u,v,a,start,end);c.lineWidth=w;c.strokeStyle=col;c.stroke();
  }
  function path(q:number[],smooth:boolean,closed:boolean){
    const n=q.length;
    c.beginPath();
    if(smooth&&closed)c.moveTo((q[n-2]+q[0])/2,(q[n-1]+q[1])/2);else c.moveTo(q[0],q[1]);
    if(smooth){
      for(let j=closed?0:2;j<n-2;j+=2)c.quadraticCurveTo(q[j],q[j+1],(q[j]+q[j+2])/2,(q[j+1]+q[j+3])/2);
      if(closed)c.quadraticCurveTo(q[n-2],q[n-1],(q[n-2]+q[0])/2,(q[n-1]+q[1])/2);
      else c.lineTo(q[n-2],q[n-1]);
    }else for(let j=2;j<n;j+=2)c.lineTo(q[j],q[j+1]);
    if(closed)c.closePath();
  }
  function p(col:string,...q:number[]){path(q,false,true);fill(col,3)}
  function b(col:string,...q:number[]){path(q,true,true);fill(col,3)}
  function wash(col:string,...q:number[]){path(q,true,true);fill(col)}
  function l(col:string,w:number,...q:number[]){path(q,true,false);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
  function cord(col:string,w:number,...q:number[]){
    l(shade(col,.65),w+4,...q);l(col,w,...q);l(tint(col),w*.27,...q.map((v,i)=>i%2?v-w*.19:v));
  }
  // Taper a curved stroke from a broad root to a fine end.
  function hook(col:string,w:number,x:number,y:number,u:number,v:number,X:number,Y:number){
    const a=Math.atan2(v-y,u-x),dx=Math.sin(a)*w/2,dy=-Math.cos(a)*w/2;
    c.beginPath();c.moveTo(x+dx,y+dy);c.quadraticCurveTo(u+dx,v+dy,X,Y);
    c.quadraticCurveTo(u-dx,v-dy,x-dx,y-dy);c.closePath();fill(col,2.6);
    c.beginPath();c.moveTo(x+dx*.48,y+dy*.48);c.quadraticCurveTo(u,v,X,Y);
    c.strokeStyle=tint(col,.41);c.lineWidth=Math.max(1.3,w*.12);c.stroke();
  }
  function fleck(col:string,x:number,y:number,r:number){
    e(shade(col),x,y,r);e(col,x-r*.07,y-r*.13,r*.81);e(tint(col,.76),x-r*.22,y-r*.39,r*.27);
  }
  function gaze(x:number,y:number,r:number,iris:string,slit=false,scan?:number){
    const open=scan===undefined?1:1-.91*pulseAt(scan,0,19);
    at(x,y,0,()=>{
      e('#682f42',0,0,1.08,1.04,0,.12);e('#edaca1',0,0,.97,.94);
      e('#ffdfc7',.08,-.04,.84,.84);
      for(const a of [-2.91,-1.95,-1.28,.86,1.74,2.52]){
        at(0,0,a,()=>{l('#bd4b54',.065,.96,0,.7,.09,.47,-.02);l('#b93e50',.04,.76,.06,.64,.25)});
      }
      if(scan!==undefined)c.translate(.17*Math.tanh(3*Math.cos(scan)),.19*Math.sin(scan));
      e(dark,.16,0,.59,.6);e(iris,.16,0,.49,.51);e('#1c1423',.22+.05*t,0,slit?.14:.31,.4);
      e('#fff9ed',.28,-.32,.145);e('#fff2dd',-.12,.24,.06);
    },r,r*open);
  }
  function gem(col:string,x:number,y:number,r:number,a=0){
    at(x,y,a,()=>{p(shade(col),-r,0,0,-r*.64,r,0,0,r*.64);
      p(col,-r,0,0,-r*.64,r,0);l(tint(col,.69),2.5,-r*.7,-1,0,-r*.43,r*.57,-2)});
  }
  function halo(col:string,x:number,y:number,r:number){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col+'a8');g.addColorStop(1,col+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  if(pass!=='art')c.globalAlpha=0;
  return {c,t,phase,stride,sockets,world,dark,bone,gold,glow,at,pair,layer,tint,shade,e,oval,ring,p,b,wash,l,cord,hook,fleck,gaze,gem,halo};
}
export type Brush=ReturnType<typeof ink>;
export type Paint=(d:Brush)=>void;
export interface Plate{family:string;frame:string;mark:string;radius:number;paint:Paint}
export const atlas=new Map<string,Plate>();
export function plate(id:string,family:string,frame:string,mark:string,radius:number,paint:Paint){
  if(atlas.has(id))throw Error('Repeated portrait '+id);
  atlas.set(id,{family,frame,mark,radius,paint});
}
