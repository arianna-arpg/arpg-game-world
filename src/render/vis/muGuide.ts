import type { MuState, SceneRuntime } from '../../engine/scenes';
import type { World } from '../../engine/world';
import { GuestThreads } from './guestThread';
import { MU_CFG } from '../../data/mu';
import { type Brush, arc, pale, pi, pose, sides, sin, tau } from './keeperBrush';
import { ease, oval, panel, thread } from './odysseyBrush';
import { aqua, gleam, gold, line, night } from './waymarkBrush';

// Leave the class name and the contract mark above the body. The answering
// light gathers below it, in the same place as the last fold of the shroud.
function palms(c:Brush,t:number,lit:string,u:number,quiet:boolean) {
  for(const s of sides){
    pose(c,0,0);c.scale(s,1);
    const open=1-u;
    pose(c,6*open,0,.21*open);
    panel(c,[1,6,6,2,9,1,12,-4,15,-5,13,1,19,-6,21,-5,18,2,12,7,5,9],night,lit,1.3);
    thread(c,6,6,15,4,19,-3,pale,.85);
    line(c,4,7,8,9,lit,1);
    c.restore();
    const k=quiet?.45:(t*.81)%1;
    pose(c,(26-21*k)*open+3,-9+7*sin(k*pi),0,sin(pi*k)*open);
    gleam(c,0,0,1.9,aqua);
    c.restore();c.restore();
  }
  const y=-5-4*u+(quiet?0:sin(t*3)*1.1);
  oval(c,0,y,8,8,'rgba(113,238,255,.15)');
  oval(c,0,y,4.2,4.2,night);
  arc(c,0,y,4,4,0,tau,lit,1.35);
  gleam(c,0,y,2+u,pale);
}

function unanswered(c:Brush,t:number,faint:boolean,pending:boolean,quiet:boolean) {
  if(faint){
    // An empty cowl loses its hem to the mist. No key for an unknown calling.
    const k=quiet?.35:t%1;
    for(const s of sides){
      thread(c,0,-12,s*8,-10,s*(7+k),1,'#c6c1e6',1.5);
      thread(c,s*4,-5,s*3,-7,0,-7,'#938da9',1.4);
      for(let i=0;i<3;i++){
        const a=(k+i/3)%1;
        pose(c,s*(7+a*8),2+a*5,0,1-a);
        oval(c,0,0,2.1,1.1,'#d6d2ec');c.restore();
      }
    }
  } else if(pending) {
    const h=quiet?0:sin(4*t);
    pose(c,0,-3+h,-.6);
    oval(c,0,-6,5.3,5.3,night);arc(c,0,-6,4,4,0,tau,gold,2);
    line(c,0,-2,0,8,gold,2.5);
    for(const y of [4,8])line(c,0,y,4,y,gold,2);
    gleam(c,-3,-9,1.6,pale);c.restore();
  } else {
    for(const s of sides){
      pose(c,0,0);c.scale(s,1);
      panel(c,[1,-11,9,-7,11,3,1,7],night,'#a799d3',1.1);
      line(c,0,-6,7,2,'#ccc2eb',1.5);c.restore();
    }
  }
}

interface Light { strength:number; fill:number; settled:number; born:number }

/** Renderer-local fades only. Reading the director's nearest vessel, dwell
 * fraction and latch keeps a moving spirit from accumulating false credit. */
export class MuGuide {
  private guests=new GuestThreads();
  private state?: MuState;
  private lights=new Map<number,Light>();
  private last=0;
  draw(c:Brush,w:World,sc:SceneRuntime,quiet:boolean){
    const st=sc.state as MuState;
    if(!st.apps)return;
    this.guests.draw(c,w,st,quiet);
    if(this.state!==st){this.state=st;this.lights.clear();this.last=w.time;}
    const dt=Math.max(0,w.time-this.last);
    this.last=w.time;
    const first=w.account.runRecords.length<MU_CFG.promptRuns;
    for(const row of st.apps){
      const a=w.actorById(row.id);
      if(!a)continue;
      const near=st.engagedId===row.id;
      const awake=row.rank==='awake';
      const l=this.lights.get(row.id)??{strength:0,fill:0,settled:0,born:w.time};
      this.lights.set(row.id,l);
      const lit=near&&(awake||first);
      l.strength=Math.min(1,Math.max(0,l.strength+(lit?dt/.21:-dt/.27)));
      const target=near&&awake?row.t/MU_CFG.dwell.sec:0;
      l.fill=Math.min(1,Math.max(target,l.fill-dt/.19));
      l.settled=near&&awake&&row.noted?l.settled+dt:0;
      const invite=first&&awake&&st.engagedId==null?.75*ease((w.time-l.born)/.38):0;
      const u=ease(l.strength),done=ease(l.settled/.52);
      const alpha=Math.max(invite,u)*(1-done);
      if(alpha<.01)continue;
      const t=quiet?0:w.time+row.id*.31;
      pose(c,a.pos.x,a.pos.y+a.radius+10,0,alpha);
      c.lineCap=c.lineJoin='round';
      if(awake){
        const f=l.fill,ink=a.color||gold;
        const scale=.66+.34*u;
        c.scale(scale,scale);
        palms(c,t,near?gold:aqua,f,quiet);
        if(u>0){
          // Both sides climb to a single point as the wisp settles.
          pose(c,0,-a.radius-10,0,u);
          const radius=a.radius+9;
          for(const s of sides){
            pose(c,0,0);c.scale(s,1);
            const lo=-pi/2+.56,hi=pi/2-.59,end=hi-(hi-lo)*f;
            arc(c,0,0,radius,radius,lo,hi,night,3.1);
            arc(c,0,0,radius,radius,lo,hi,'#786b56',.95);
            arc(c,0,0,radius,radius,end,hi,ink,3);
            arc(c,0,0,radius,radius,end,hi,pale,1.1);
            gleam(c,radius*Math.cos(end),radius*sin(end),2.1,pale);
            c.restore();
          }
          if(l.settled>0)gleam(c,0,radius-2,3+4*sin(pi*done),pale);
          c.restore();
        }
      }else{
        // Let the native 1.85s key / curtain answer finish first.
        if(a.vesselAnswer)c.globalAlpha*=ease((w.time-a.vesselAnswer.at-1.21)/.48);
        unanswered(c,t,row.rank==='faint',!!a.vesselAnswer?.pending,quiet);
      }
      c.restore();
    }
  }
}
