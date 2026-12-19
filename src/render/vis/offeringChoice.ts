import type { BoneOffering } from '../../data/boneworkArt';
import type { World } from '../../engine/world';
import { paintBoneOffering, specimen } from './bonework';
import { type Brush, pose, arc, pi, sin, cos, pale, sides, bone, dusk } from './keeperBrush';
import { thread, oval, panel, ease } from './odysseyBrush';

export interface LiftedOffering extends BoneOffering { lift:number; offset:number; inspect:boolean }
interface Pose {x:number;y:number;art:string;lift:number;at:number;offset:number}

const silk='#9af2c5',shadow='#20171f';
// Ease back into drawGraft's starting pose before the hand-off.
function reach(p:LiftedOffering){return p.lift*(1-ease((p.frac-.72)/.28));}
function seam(c:Brush,p:LiftedOffering,t:number){
  const k=p.frac,h=p.lift;
  const spread=reach(p),x=spread*p.offset,y=-2-10*h-9*spread;
  pose(c,p.pos.x+x,p.pos.y+y);
  c.lineCap='round';c.lineJoin='round';
  const r=17+2*spread;
  // A pair of curved needles follow the two seams from bottom to top.
  // The track never continues sewing after the player leaves the spot.
  for(const sign of sides){
    pose(c,0,0);c.scale(sign,1);
    const a=pi/2-.17;
    if(h>0){
      pose(c,0,0,0,h);
      thread(c,-x*sign,-y+5,5-x*sign*.62,19,1,r,shadow,2.7);
      thread(c,-x*sign,-y+5,5-x*sign*.62,19,1,r,bone,1);
      c.restore();
    }
    pose(c,0,0,0,.55+.37*h);
    arc(c,0,0,r,r,-a,a,shadow,2.7);
    arc(c,0,0,r,r,-a,a,'#c3af91',1.05);
    c.restore();
    for(let i=0;i<7;i++){
      const theta=a-2*a*(i+.5)/7;
      const done=k>(i+.5)/7;
      pose(c,r*cos(theta),r*sin(theta),theta,.66+.34*h);
      thread(c,-2,-1,0,0,2,1,shadow,2.4);
      thread(c,-2,-1,0,0,2,1,done?pale:'#a0947e',1.1);
      c.restore();
    }
    if(k>0){
      const theta=a-2*a*k;
      arc(c,0,0,r,r,theta,a,dusk,3.7);
      arc(c,0,0,r,r,theta,a,silk,1.85);
      pose(c,r*cos(theta),r*sin(theta),theta);
      panel(c,[-1.4,4,-1,-1,-.4,-6,1.6,-1,1.4,4],pale,shadow,.85);
      oval(c,0,2.5,.55,1,shadow);
      c.restore();
    }
    if(p.inspect||k>0){
      pose(c,r+4,0,0,.7+.28*sin(t*6));
      panel(c,[-2,0,2,-3,2,3],p.inspect?bone:silk);c.restore();
    }
    c.restore();
  }
  c.restore();
}

export function drawOfferingChoice(c:Brush,p:LiftedOffering,t:number){
  seam(c,p,t);
  // Scale and lift the very same animated specimen the grave will receive.
  const spread=reach(p);
  pose(c,p.pos.x+spread*p.offset,p.pos.y-2-10*p.lift-9*spread);
  c.lineCap='round';c.lineJoin='round';
  specimen(c,p.art,0,0,1+.32*spread,0,t);
  if(p.inspect){
    c.font='bold 10px Verdana';c.textAlign='center';
    c.strokeStyle=shadow;c.lineWidth=3;c.strokeText(p.label,0,-25);
    c.fillStyle='#d5f8dd';c.fillText(p.label,0,-25);
  }
  c.restore();
}

export class OfferingChoice {
  private last:Pose[]=[];
  private world?:World;
  layOut(c:Brush,w:World,aim:{x:number;y:number}|null,raised:LiftedOffering[]){
    const picks=w.amalgamPickView();
    if(this.world!==w){this.last.length=0;this.world=w;}
    raised.length=0;this.last.length=picks.length;
    for(let i=0;i<picks.length;i++){
      const p=picks[i],{x,y}=p.pos;
      let state=this.last[i];
      if(!state||state.x!==x||state.y!==y||state.art!==p.art||state.at>w.time)
        state=this.last[i]={x,y,art:p.art,lift:0,at:w.time,offset:0};
      // Choose a clear side once. A player standing north of the offering
      // should not disappear beneath it or make it flip sides mid-stitch.
      if(!state.lift&&p.frac){
        const dx=x-w.player.pos.x,dy=y-21-w.player.pos.y;
        state.offset=Math.hypot(dx,dy)<27?(dx>0?30:-30):0;
      }
      state.lift=p.frac>0?ease(p.frac/.44):Math.max(0,state.lift-(w.time-state.at)*5.5);
      state.at=w.time;
      const choice={...p,lift:state.lift,offset:state.offset,inspect:false};
      const shift=reach(choice);
      choice.inspect=!!aim&&(Math.hypot(aim.x-x,aim.y-y)<22||
        Math.hypot(aim.x-x-state.offset*shift,aim.y-y+2+10*state.lift+9*shift)<18);
      if(p.frac||state.lift||choice.inspect){
        // Linen stays on the ground, the foreground pass owns the single specimen.
        paintBoneOffering(c,p,w.time,true);
        raised.push(choice);
      }else{
        seam(c,choice,w.time);
        paintBoneOffering(c,p,w.time);
      }
    }
  }
}
