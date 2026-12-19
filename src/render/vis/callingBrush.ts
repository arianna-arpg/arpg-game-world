import { type Brush, arc, bone, brass, cos, dusk, dust, ember, frond, pale, pi, pose, ramp, sides, sin, tau, vapour } from './keeperBrush';
import { oval, panel, thread } from './odysseyBrush';

export { type Brush, arc, bone, brass, cos, dusk, dust, ember, frond, oval, pale, panel, pi, pose, ramp, sides, sin, tau, thread, vapour };
export const silver='#b8daeb', sea='#59c3c6', wine='#bd3945', green='#79bb56';
export function glint(c:Brush,x:number,y:number,r:number,col=pale) {
  if (r<.05) return;
  pose(c,x,y); c.scale(r,r);
  panel(c,[0,-1,.19,-.2,.75,0,.19,.2,0,1,-.19,.2,-.75,0,-.19,-.2],col,col,.04);
  c.restore();
}
export function pearl(c:Brush,x:number,y:number,r:number,col=sea){
  oval(c,x,y,r+1,r+1,dusk); oval(c,x,y,r,r,col);
  oval(c,x-r*.22,y-r*.33,r*.51,r*.37,pale,-.5);
}
export function gear(c:Brush,x:number,y:number,r:number,angle:number,col:string){
  pose(c,x,y,angle);
  const rim:number[]=[];
  for(let i=0;i<32;i++){
    const a=i*tau/32,d=i%4<2?r:r*.76;
    rim.push(d*cos(a),d*sin(a));
  }
  panel(c,rim,col);
  arc(c,0,0,r*.63,r*.63,0,tau,bone,1);
  for (let i=0;i<4;i++){c.rotate(pi/2);oval(c,r*.45,0,r*.15,r*.14,dusk);}
  pearl(c,0,0,r*.16,brass); c.restore();
}
export function paw(c:Brush,x:number,y:number,a:number,u:number,col:string){
  pose(c,x,y,a,u);
  oval(c,0,2,5,4.1,dusk); oval(c,0,2,4,3.2,col);
  for(const s of sides)for(let i=0;i<2;i++){
    const X=s*(1.94+i*3.8), Y=-4.5+i*2.6;
    oval(c,X,Y,2.24,3,dusk,s*.44); oval(c,X,Y,1.52,2.15,col,s*.44);
  }
  c.restore();
}
export function fly(c:Brush,x:number,y:number,a:number,t:number,spread=1){
  pose(c,x,y,a);
  for(const s of sides){
    const l=spread*(4.4+1.5*sin(51*t));
    oval(c,s*l,-1,l+.5,2.5,silver,-s*.6);
  }
  oval(c,0,0,3.2,5.3,dusk);oval(c,0,1.5,2.15,2.6,brass);
  thread(c,-2,0,0,-1,2,0,bone,1);
  c.restore();
}
export function wake(c:Brush,y:number,u:number){
  for (const s of sides) {
    pose(c,0,y,0,sin(pi*u));c.scale(s,1);
    const x=10+20*u;
    thread(c,0,0,x*.72,6,x,-6,sea,4);
    arc(c,x+3,-3,5,4,pi,2.5*pi,pale,1.6);
    thread(c,2,3,x*.62,8,x,2,silver,1.5);
    c.restore();
  }
}
