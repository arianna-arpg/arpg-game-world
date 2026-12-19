import type { MuState } from '../../engine/scenes';
import type { World } from '../../engine/world';
import { MU_CFG } from '../../data/mu';
import { type Brush, arc, pale, pi, pose, sides, sin, cos, ramp } from './keeperBrush';
import { ease, panel } from './odysseyBrush';
import { gleam, gold, night } from './waymarkBrush';

// One moving strand per guest. The last knot reaches the guest at precisely
// the moment their look changes. An interrupted strand unwinds at the source.
interface Strand { id:number; started:number; last:number; fill:number; finished?:boolean }
export class GuestThreads {
  private strands=new WeakMap<World['player'],Strand>();
  draw(c:Brush,w:World,st:MuState,quiet:boolean){
    for(const seat of w.seats){
      if(!seat.couch||seat.actor.dead)continue;
      const a=seat.actor,clock=st.guestDwell?.get(a);
      const age=a.guestVessel?w.time-a.guestVessel.at:Infinity;
      const success=!clock&&age>=0&&age<.92;
      const id=clock?.id??(success?a.guestVessel?.id:undefined);
      let s=this.strands.get(a);
      // A completed crest has already faded. Only a broken dwell retreats.
      if(s?.finished && !success){this.strands.delete(a);s=undefined;}
      if(id!==undefined){
        if(!s||s.id!==id||w.time<s.last)s={id,started:w.time,last:w.time,fill:0};
        s.last=w.time;s.finished=success;s.fill=clock?Math.min(1,clock.t/MU_CFG.dwell.sec):1;
        this.strands.set(a,s);
      }
      if(!s)continue;
      const v=w.actorById(s.id);
      const fade=1-ramp(w.time-s.last,0,.24);
      if(!v||fade<=0||w.time<s.last){this.strands.delete(a);continue;}
      const alpha=ramp(w.time-s.started,0,.13)*fade;
      const ink=success?a.color:v.color;
      const t=quiet?0:w.time;
      const f=s.fill*fade;
      const x=a.pos.x-v.pos.x,y=a.pos.y-v.pos.y;
      const d=Math.hypot(x,y);
      // Lift the chord from the statue's hands, away from both nameplates.
      pose(c,v.pos.x,v.pos.y,0,alpha*(success?1-ramp(age,0,.33):1));
      if(d>v.radius+a.radius+3 && d<170){
        pose(c,0,0,Math.atan2(y,x));
        const start=v.radius+2,end=d-a.radius-1,l=end-start;
        const bend=x<0?-1:1;
        const path=(z:number)=>sin(z*pi)*Math.min(13,l*.23)*bend;
        c.lineCap='round';
        for(const side of sides){
          c.beginPath();
          for(let k=0;k<=20;k++){
            const z=k/20*f;
            const h=path(z)+side*2.4*sin(z*pi*3);
            if(k)c.lineTo(start+z*l,h);else c.moveTo(start+z*l,h);
          }
          c.strokeStyle=night;c.lineWidth=2.7;c.stroke();
          c.strokeStyle=side<0?ink:gold;c.lineWidth=1;c.stroke();
        }
        for(let k=0;k<4;k++){
          const z=k===0?f:f*((k*.25+t*.91)%1);
          gleam(c,start+z*l,path(z),k?1.6:3.8,pale);
        }
        c.restore();
      }
      c.restore();
      const settle=success?ramp(age,0,.36):0;
      const glow=success?1-ramp(age,.45,.92):1;
      pose(c,a.pos.x,a.pos.y,0,alpha*glow);
      const rad=a.radius+5+(quiet?0:4*settle);
      for(const side of sides){
        pose(c,0,0);c.scale(side,1);
        const tip=pi/2-(pi-.22)*f;
        arc(c,0,0,rad,rad,tip,pi/2,night,3);
        arc(c,0,0,rad,rad,tip,pi/2,ink,1.6);
        gleam(c,rad*cos(tip),rad*sin(tip),2.7,pale);
        if(success){
          // The clasp opens like a pair of wings as the new body settles.
          pose(c,0,-rad,-.34*(quiet?0:1-settle));
          for(let j=0;j<3;j++){
            const len=(15-j*3)*(quiet?1:ease(age/.2));
            panel(c,[1,j*2,len,-6+j*4,len*.69,j*3,1,j*2+2],j===0?ink:night,gold,.85);
          }
          c.restore();
        }
        c.restore();
      }
      if(success){
        pose(c,0,-rad);
        panel(c,[0,-6,5,0,0,7,-5,0],ink,pale,1);
        gleam(c,0,0,quiet?3:2+4*sin(pi*settle),pale);c.restore();
      }
      c.restore();
    }
  }
}
