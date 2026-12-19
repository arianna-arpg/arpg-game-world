import {type Brush, pi, pose, arc, pale} from './keeperBrush';
import {oval,panel} from './odysseyBrush';

export const night='#12131d', red='#ff674d', aqua='#83f3fa', gold='#ffce6d';
export const WAYMARK_CFG={ enter:.21, change:.24, retire:.23, critical:.28, pitch:53, hover:24 };

export function line(c:Brush,x:number,y:number,u:number,v:number,color:string,width=1.6){
  c.beginPath(); c.moveTo(x,y); c.lineTo(u,v); c.strokeStyle=color; c.lineWidth=width; c.stroke();
}
export function gleam(c:Brush,x:number,y:number,size:number,color:string){
  pose(c,x,y);c.scale(size,size);
  panel(c,[-1,0,-.22,-.22,0,-1.5,.22,-.22,1,0,.22,.22,0,1.5,-.22,.22],color,color,.35);
  c.restore();
}
export function bead(c:Brush,x:number,y:number,size:number,color:string){
  oval(c,x,y,size,size,color);
  oval(c,x-size*.27,y-size*.32,size*.34,size*.27,pale);
}
export function drop(c:Brush,x:number,y:number,s:number,color:string){
  pose(c,x,y);c.scale(s,s);
  c.beginPath();c.moveTo(0,-8);c.bezierCurveTo(-1,-5,-6,0,-6,3);
  c.bezierCurveTo(-6,10,6,10,6,3);c.bezierCurveTo(6,0,2,-5,0,-8);
  c.fillStyle=color;c.fill();arc(c,0,2,3.5,4,pi*.65,pi*1.08,pale,1.6);c.restore();
}
export const unit=(n:number)=>Math.max(0,Math.min(1,n));
export function gauge(c:Brush,frac:number,color:string){
  const a=pi*.21,b=pi*.79;
  arc(c,0,0,18,18,a,b,'#514343',3);
  if(frac>0)arc(c,0,0,18,18,b-(b-a)*unit(frac),b,color,2.6);
}
