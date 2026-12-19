import type { LevelFinish } from '../../data/ascentArt';
import { type Brush, arc, bone, cos, dusk, frond, glint, oval, pale, panel, pi, pose, ramp, sides, sin, thread } from './callingBrush';

/** Exact same animation on the live earning seat and on the Wardrobe mannequin. */
export function drawLevelPoint(c:Brush,x:number,y:number,scale:number,t:number,device:LevelFinish,color:string) {
  const enter=ramp(t,0,.14),leave=ramp(t,.74,1);
  if(!enter||leave===1)return;
  pose(c,x,y+10*(1-enter)-8*leave,0,enter*(1-leave));
  const size=scale*(.62+.38*enter-.28*leave);
  c.scale(size,size);c.lineCap='round';c.lineJoin='round';
  const k=ramp(t,.09,.54),h=9-24*k,open=ramp(t,.22,.6);
  for(const s of sides) {
    pose(c,0,0,0,open);c.scale(s,1);
    if(device==='lunar'){
      arc(c,0,-11,24,24,.1,pi/2+.02,dusk,5);
      arc(c,0,-11,24,24,.1,pi/2+.02,color,3);
      arc(c,0,-10,22,22,.3,pi/2+.02,pale,1);
    }else if(device==='petal'){
      for(let i=0;i<3;i++){
        pose(c,2,11,-open*(1.26-.55*i));
        frond(c,27-i*3,12,-3,i===1?'#d75389':color,bone);c.restore();
      }
    }else{
      for(let i=0;i<3;i++){
        pose(c,0,-14,.2+i*.47);
        thread(c,11,0,14,0,21-3*i+2*sin(12*t),0,color,2);c.restore();
      }
    }
    c.restore();
    for(let i=0;i<3;i++){
      const u=ramp(t,i*.07,.54+i*.08);
      glint(c,s*(15+10*i)*sin(pi*u),19-50*u,4*sin(pi*u),color);
    }
  }
  for(let i=0;i<2;i++){
    const q=ramp(t,.02+i*.09,.39+i*.09);
    pose(c,0,15-15*q+i*9,0,q);
    panel(c,[-19,6,0,-6,19,6,15,10,0,2,-15,10],color,dusk,2);
    thread(c,-17,6,0,-11,17,6,bone,1.1);c.restore();
  }
  pose(c,0,h,0,k);
  const d=14+4*sin(pi*ramp(t,.29,.67));
  glint(c,0,0,d+2,dusk);glint(c,0,0,d,color);
  oval(c,0,0,3.7,3.7,pale);glint(c,0,0,d*.69,pale);
  if(device==='lunar')for(const s of sides)glint(c,s*24*cos(.1),-11-h+2,5*open);
  c.restore();c.restore();
}
