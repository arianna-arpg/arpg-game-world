import type { World } from '../../engine/world';
import type { CounterInvitation } from '../../engine/quaySignal';
import {
  type Brush, arc, bone, brass, dusk, gear, glint, oval, pale, panel, pearl,
  pose, ramp, sides, silver, sin, tau, thread, wine,
} from './callingBrush';

type Sign = { hint: CounterInvitation; strength: number; born: number };
const ink='#111323',gold='#ffcf72',wood='#915238';

function icon(c:Brush,mark:CounterInvitation['mark'],t:number,p:number){
  const v=sin(t*5),u=ramp(p,0,1);
  switch(mark){
    case 'read':
      // Turning the loose sheet exposes the postings behind it.
      for(const s of sides){
        pose(c,s*(5+5*u),0,s*(.16+.27*u)+.055*v);
        panel(c,[-9,-10,9,-10,9,11,3,9,-3,12,-9,10],bone,dusk,1.6);
        for(let i=0;i<3;i++)thread(c,-5,i*4-5,0,i*4-4,5,i*4-5,wood,1.3);
        pearl(c,0,-10,2,brass);c.restore();
      }
      pearl(c,7+5*u,5,3.8,wine);break;
    case 'return':
      for(const s of sides){
        pose(c,s*(5-3*u),0,s*(.22-.2*u));c.scale(s,1);
        panel(c,[0,-13,10,-13,10,9,0,10,4,4,0,-1,4,-5],bone);
        thread(c,3,-8,8,-2,9,1,wine,2.3);c.restore();
      }
      panel(c,[-16,5,-12,14,12,14,16,5],wood);
      thread(c,-14,5,0,9,14,5,brass,2.5);break;
    case 'collect':
      panel(c,[-11,-13,11,-13,6,-6,13,5,11,11,0,14,-12,10,-13,4,-6,-6],wood);
      thread(c,-7,-6,1,-3,8,-6,gold,3);
      for(let i=0;i<3;i++){
        const x=i*8-8,y=6-8*u-2*sin(t*6+i);
        pearl(c,x,y,5,brass);oval(c,x,y,3.4,3.4,gold);
      }
      glint(c,8,-6,4+2*v);break;
    case 'shelf':
      pose(c,0,-3-10*u-v);
      panel(c,[-16,0,-13,-7,13,-7,16,0],wood,gold);c.restore();
      for(const s of sides)glint(c,s*7,-5-5*u,3.5+s*2*v,pale);
      panel(c,[-16,-2,16,-2,14,12,-14,12],wood,brass,2);
      panel(c,[-4,-2,4,-2,4,6,0,8,-4,6],gold);
      oval(c,0,2,1.5,2,dusk);break;
    case 'oracle':
      for(const s of sides){
        pose(c,s*11,3,s*.27);
        panel(c,[-4,10,-5,-8,1,-13,5,-6,4,10],'#504876','#b89aff');
        c.restore();
      }
      oval(c,0,10,12,4,dusk);oval(c,0,9,9,2,'#e6baff');
      pose(c,0,-3-6*u+1.2*v,t*.6);
      arc(c,0,0,10,7,0,tau,'#d6c3ff',1.3);
      panel(c,[0,-11,7,0,0,10,-7,0],'#965fd8',pale);
      panel(c,[0,-9,3,0,0,8,-3,0],'#f1dfff','#b199ff');c.restore();break;
    case 'salvage':
      gear(c,-6,4,11,t*.4+u,brass);
      pose(c,13,-7,.54+.35*v-.6*u);
      panel(c,[-2,-6,2,-6,2,20,-2,20],wood);
      panel(c,[-10,-9,9,-9,12,-2,-10,-2],silver,ink,2);c.restore();
      glint(c,3,-3,3+2*v,gold);break;
  }
}

export class CounterSigns {
  private world?:World;
  private zone?:string;
  private time=0;
  private readonly signs=new Map<CounterInvitation['mark'],Sign>();
  paint(c:Brush,w:World,quiet:boolean){
    const now=w.time;
    if(this.world!==w||this.zone!==w.zone.id||now<this.time){
      this.world=w;this.zone=w.zone.id;this.time=now;this.signs.clear();
    }
    const dt=Math.min(.08,now-this.time);this.time=now;
    const bench=w.salvageHint(),board=w.bountyBoardHint(),stone=w.oracleHint();
    const invite=(h:CounterInvitation)=>{
      let sign=this.signs.get(h.mark);
      if(!sign){sign={hint:h,strength:0,born:now};this.signs.set(h.mark,sign);}
      sign.hint=h;
    };
    if(bench)invite(bench);
    if(board)invite(board);
    if(stone)invite(stone);
    for(const [key,sign] of this.signs){
      const {hint:h}=sign;
      const present=h===bench||h===board||h===stone;
      sign.strength=Math.max(0,Math.min(1,sign.strength+dt*(present?6:-8)));
      if(!sign.strength){if(!present)this.signs.delete(key);continue;}
      const t=quiet?0:now-sign.born,alpha=ramp(sign.strength,0,1);
      pose(c,h.pos.x,h.pos.y-45+(quiet?0:5*(1-alpha)+1.35*sin(4*t)),0,alpha);
      c.lineCap=c.lineJoin='round';
      const g=c.createRadialGradient(0,0,2,0,0,27);
      g.addColorStop(0,'#090d1cf4');g.addColorStop(.56,'#090f1ea8');g.addColorStop(1,'#090e1600');
      c.fillStyle=g;c.fillRect(-27,-27,54,54);
      icon(c,key,t,h.progress);
      c.restore();
    }
  }
}
