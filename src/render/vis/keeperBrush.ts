import { ease, oval, thread } from './odysseyBrush';

export type Brush = CanvasRenderingContext2D;
export const pi = Math.PI, tau = 2*pi;
export const {sin,cos} = Math;
export const sides = [-1,1] as const;
export const ramp = (t:number,a:number,b:number) => ease((t-a)/(b-a));
export const dusk='#231e27', bone='#f3dfac', pale='#f5f4d8', brass='#d18f44', ember='#ff813c';
export function pose(c:Brush,x:number,y:number,angle=0,alpha=1) {
  c.save(); c.translate(x,y); c.rotate(angle); c.globalAlpha*=alpha;
}
export function arc(c:Brush,x:number,y:number,rx:number,ry:number,a:number,b:number,color:string,width:number) {
  c.beginPath(); c.ellipse(x,y,rx,ry,0,a,b); c.strokeStyle=color; c.lineWidth=width; c.stroke();
}


/** Shaded curved blade or leaf, with a tapered tip and raised midrib. */
export function frond(c:Brush,len:number,width:number,bend:number,base:string,vein:string) {
  c.beginPath(); c.moveTo(0,0);
  c.quadraticCurveTo(len*.34,bend-width,len,bend);
  c.quadraticCurveTo(len*.55,bend+width,0,0);
  c.fillStyle=base; c.fill(); c.strokeStyle=dusk; c.lineWidth=.9; c.stroke();
  thread(c,1,0,len*.51,bend,len*.89,bend,vein,.9);
}
export function vapour(c:Brush,t:number,x:number,y:number,spread:number,height:number,color:string) {
  for(let i=0;i<7;i++) {
    const q=ramp(t,i*.055,.54+i*.064),r=(2+4*q)*(1+.2*sin(i*9));
    pose(c,x+spread*(sin(i*17+q*3)*q+.25*sin(i*7)),y-height*q,0,.62*sin(pi*q));
    oval(c,0,0,r,r*.84,color); c.restore();
  }
}
export function dust(c:Brush,t:number,x:number,y:number,side:number,color:string) {
  for(let i=0;i<6;i++){
    const q=ramp(t,.012*i,.38+.026*i),h=3+(i*7)%9;
    pose(c,x+side*(5+i*3)*q,y-h*4*q*(1-q)+3*q,i+side*q*4,sin(pi*q));
    oval(c,0,0,2.2-i*.21,1.3,color); c.restore();
  }
}

export type Motif=(c:Brush,t:number,facing:number)=>void;
