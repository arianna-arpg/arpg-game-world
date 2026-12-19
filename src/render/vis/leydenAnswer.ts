import type { Actor } from '../../engine/actor';
import type { BuffIconRect } from './buffIcons';
import { type Brush, arc, pale, pi, pose, sides, sin, ramp } from './keeperBrush';
import { oval, panel, thread } from './odysseyBrush';
import { gleam, gold, line, night } from './waymarkBrush';

const span=.88;
type Answer=NonNullable<Actor['leydenAnswer']>;

/** A new cast always wins the space. Nothing follows a skill to a new seat. */
export function leydenAnswer(a:Actor,now:number){
  const v=a.leydenAnswer;
  if(!v||a.dead||a.downed||a.casting||now<v.at||now>=v.at+span||a.skills[v.slot]?.def.id!==v.art)return;
  return v;
}

/** Reuse the prompt's bounded space, including on a short couch bar. The
 * sockets discharging along the bottom are the original commitment. */
export function drawLeydenAnswer(c:Brush,r:BuffIconRect,v:Answer,now:number,quiet:boolean){
  const t=(now-v.at)/span;
  const show=ramp(t,0,.105)*(1-ramp(t,.69,1));
  const u=quiet?1:ramp(t,.02,.4),fall=quiet?0:ramp(t,.6,1);
  const ink=v.complete?v.ink:v.paid?gold:'#ff926c';
  const w=r.w/2,h=r.h/2;
  pose(c,r.x+w,r.y+h,0,show);
  c.beginPath();c.rect(-w,-h,r.w,r.h);c.clip();
  c.lineCap=c.lineJoin='round';
  panel(c,[-w,0,4-w,1-h,w-4,1-h,w,0,w-4,h-1,4-w,h-1],night,'#7a6956',.9);
  c.scale(Math.min(1.18,(w-2)/20),Math.min(1,h/12));
  pose(c,0,-2+3*fall);
  if(v.complete){
    // The two terminals close around a bright, continuous discharge.
    for(const s of sides){
      pose(c,s*(4+7*(1-u)),0);c.scale(s,1);
      line(c,3,0,13,0,ink,1.5);
      for(let i=0;i<2;i++){
        const x=3+4*i;
        panel(c,[x+4,-5,x+1,0,x+4,5,x,4,x-2,0,x,-4],ink,pale,.7);
      }
      c.restore();
    }
    if(v.needle){
      pose(c,0,0,.7);
      panel(c,[0,-11,2,4,0,6,-2,4],ink,pale,1.25);
      line(c,-4,5,4,5,gold,2);line(c,0,6,0,9,pale,1.6);c.restore();
    }else panel(c,[0,-8,5,-8,1,-2,5,-2,-3,8,-1,1,-5,1],ink,pale,1.15);
    if(!quiet)gleam(c,0,0,4*sin(pi*u),pale);
  }else if(v.paid){
    // A single charge tips out of the reserve vessel.
    pose(c,-5,-1,.75*u);
    panel(c,[-3,-6,3,-6,3,-3,6,1,5,6,-5,6,-6,1,-3,-3],'#262435','#b9e0c8',1.3);
    line(c,-4,-6,4,-6,pale,1.8);
    panel(c,[-4,2,0,1,4,2,3,5,-3,5],v.ink,ink,.8);c.restore();
    const x=2+11*u,y=-6+9*u-3*sin(pi*u);
    thread(c,1,-6,10,-10,x,y,ink,1);
    oval(c,x,y,3.8,3.8,ink);gleam(c,x,y,2.9,pale);
  }else{
    // A broken link recoils. The unpowered strike still goes through.
    for(const s of sides){
      pose(c,s*(2+4*u),0);c.scale(s,1);
      arc(c,8,0,4.5,3.3,0,pi*2,'#aa7665',1.5);
      arc(c,2,0,4,3.7,-pi*.76,pi*.76,ink,2.1);c.restore();
    }
    line(c,-3,6,3,-6,night,4);
    line(c,-3,6,3,-6,'#ffbea3',2.1);
  }
  c.restore();
  const count=Math.min(10,Math.max(v.committed,v.paid));
  const dx=Math.min(6,36/count);
  for(let j=0;j<count;j++){
    const x=(j-(count-1)/2)*dx;
    line(c,x-dx*.31,8,x+dx*.31,8,j<v.paid?ink:'#695650',1.8);
  }
  c.restore();
}
