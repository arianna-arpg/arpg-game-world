import { ITEM_AFFIXES } from '../../data/itemaffixes';
import { SUPPORTS } from '../../data/supports';
import { maxRankFor } from '../../engine/crafting';
import type { SalvageReceipt } from '../../engine/salvageReceipt';
import { drawIllustratedSkillIcon, supportIconFace } from '../skillIcons';
import { stoneCarvings, wordCarvings } from './inlayArt';
import {
  type Brush, arc, bone, brass, cos, ember, frond, gear, glint, green, oval, pale, panel,
  pearl, pi, pose, ramp, sea, sides, silver, sin, tau, thread,
} from './callingBrush';

const ink='#0e1423', frost='#85dbff', plum='#bb86ff', gold='#f7bf52';
type Study = (c:Brush,u:number,t:number)=>void;
const stone = (name:string,tint:string): Study => (c,u,t)=>stoneCarvings[name](c,u,t,tint);

function blade(c:Brush,l:number,col:string) {
  panel(c,[-4,4,-3,-l+6,0,-l,4,-l+6,4,4],col);
  panel(c,[-3,3,0,-l,0,3],pale,pale,.4);
  panel(c,[-10,1,-4,3,4,3,10,1,8,6,-8,6],brass);
  thread(c,0,6,0,10,0,14,brass,4);
  pearl(c,0,5,2,ember);
}

const studies: Record<string,Study> = {
  life:stone('kessa','#e74854'),
  mana(c,u,t){
    c.scale(1,.7+.3*u);
    c.beginPath(); c.moveTo(0,-21); c.bezierCurveTo(-3,-10,-23,8,-5,16);
    c.bezierCurveTo(16,22,17,2,0,-21); c.fillStyle='#247ac9'; c.fill();
    c.lineWidth=2;c.strokeStyle=frost;c.stroke();
    arc(c,1,4,9,9,.8,2.7,frost,3);
    pearl(c,4,4-6*sin(t*4),2.8,frost);
  },
  armor_flat:stone('dur',silver),
  evasion_flat:stone('sylph',sea),
  es_flat(c,u,t){
    for(const s of sides) {
      pose(c,0,0); c.scale(s,1);
      panel(c,[0,-18,15,-12,12,6,0,20],s>0?'#2895d6':'#336796',frost);
      thread(c,17,-16,24,5,4,20*u,silver,1.7); c.restore();
    }
    glint(c,0,-2,8+2*sin(t*7));
  },
  poise_flat(c,u,t){
    const a=(1-u)*.42*cos(9*t);
    panel(c,[-11,16,0,-14,11,16],brass);
    pose(c,0,-7,a);
    for(const s of sides){
      thread(c,0,0,s*10,-3,s*19,-1,bone,2);
      thread(c,s*9,9,s*14,-14,s*20,9,gold,1.2);
      panel(c,[s*7,8,s*22,8,s*17,13,s*12,13],silver);
    }
    pearl(c,0,0,4,gold); c.restore();
  },
  endurance_flat(c,u,t){
    for(let i=0;i<3;i++){
      const y=12-i*12*u;
      oval(c,0,y,15-i*3,6,'#487953',i%2?.14:-.1);
      arc(c,0,y,14-i*3,5,pi,tau,'#cbeb8b',2);
    }
    glint(c,4,-15,3+sin(7*t));
  },
  insight_flat:stone('orra',plum),
  thorns(c,u,t){c.scale(.73,.93);wordCarvings.wakeward(c,u,t,green);},
  minion_life(c,u,t){
    c.scale(.84,.84); c.translate(0,-5);stoneCarvings.grim(c,u,t,bone);
    pose(c,0,20);c.scale(.5,.5);stoneCarvings.kessa(c,u,t,'#ec434d');c.restore();
  },
  fire:stone('thal',ember),
  cold(c,u,t){
    c.rotate(.18*t);
    for(let i=0;i<6;i++){
      c.rotate(pi/3);
      panel(c,[-2,0,0,-21*u,2,0],frost,silver);
      for(const s of sides)thread(c,0,-9*u,s*4,-10*u,s*6,-15*u,frost,2);
    }
    pearl(c,0,0,4,pale);
  },
  lightning(c,u,t){
    panel(c,[3,-20,15,-20,2,-4,11,-4,-10,20*u,-4,3,-14,3],gold,pale);
    glint(c,7,-17,4+sin(17*t)*3);
    for(const s of sides)thread(c,s*13,2,s*20,-6,s*21,-10,brass,1.7);
  },
  chaos(c,u,t){
    c.rotate(t*1.7);
    for(let i=0;i<3;i++){
      c.rotate(tau/3);
      thread(c,2,2,23,-6,9,-18*u,plum,4);
      pearl(c,9,-18*u,2.8,plum);
    }
    oval(c,0,0,7,7,ink);arc(c,0,0,7,7,0,tau,'#ee88d9',2);
  },
  physical(c,u){
    c.rotate(.6*u);blade(c,23,silver);
  },
  melee(c,u){
    for(const s of sides){pose(c,s*3,0,s*(1.3-.65*u));blade(c,21,s>0?ember:silver);c.restore();}
  },
  projectile(c,u){
    c.rotate(.88); c.translate(0,11*(1-u));
    thread(c,0,-16,0,0,0,19,bone,3);
    for(const s of sides)panel(c,[0,8,s*6,12,s*6,20,0,16],ember);
    panel(c,[0,-24,9,-7,0,-10,-9,-7],silver,pale);
  },
  spell(c,u,t){
    c.rotate(t*.5);
    for(let i=0;i<5;i++){c.rotate(tau/5);panel(c,[-4,-4,0,-22*u,4,-4],plum,silver);}
    pearl(c,0,0,6,pale);
  },
  aoe(c,u,t){
    for(let i=0;i<3;i++){
      const r=1+(i*7+t*9)%21;
      pose(c,0,2,0,1-r/28); arc(c,0,0,r,r*.48,0,tau,ember,2.6);c.restore();
    }
    for(const s of sides)panel(c,[0,0,s*13*u,-15,s*6,-1],gold);
    glint(c,0,-6,13);
  },
  channel(c,u,t){
    for(const s of sides)for(let i=0;i<3;i++){
      const y=i*11-13;
      thread(c,s*18,y,s*(4+sin(t*7+y)*4),y,s*2,12,sea,2.5);
    }
    thread(c,0,14,0,0,0,-19*u,pale,3);pearl(c,0,12,6,sea);
  },
  conjure(c,u,t){
    arc(c,0,13,17,5,0,tau,plum,2);
    for(const s of sides)thread(c,s*12,11,s*19,-3,s*8,-17*u,plum,1.8);
    pose(c,0,-7+sin(7*t)*2);c.scale(.64,.64);stoneCarvings.grim(c,u,t,plum);c.restore();
  },
  construct(c,u,t){gear(c,-6,4,15,t,brass);gear(c,11,-10*u,9,-t*1.7,silver);},
  writ(c,u,t){
    panel(c,[-13,-15,11,-15,11,15,-13,15],bone,brass);
    for(const y of [-8,-1,6])thread(c,-9,y,-3,y+1,5*u,y,brass,2);
    pose(c,3*u,6+sin(t*8),-.93);frond(c,27,9,0,sea,pale);c.restore();
    pearl(c,-4,11,4,'#d43945');
  },
  optic(c,u,t){
    thread(c,-23,1,-15,1,-7,1,pale,2.6);
    for(let i=-1;i<=1;i++)thread(c,0,0,10,0,22*u,i*11, [ember,gold,sea][i+1],2.4);
    panel(c,[-15,13,0,-17,13,13],'#5aaae19c',silver,2);
    glint(c,1,-1,4+sin(t*8));
  },
  armature(c,u,t){
    for(const s of sides){
      pose(c,0,0);c.scale(s,1);
      for(let i=0;i<3;i++){
        pose(c,0,5-i*7,-.33*u);
        panel(c,[0,0,15,-4,21,4,5,8],i===2?brass:silver);c.restore();
      }
      c.restore();
    }
    gear(c,0,3,8,t,brass);
  },
  cultivar(c,u,t){
    thread(c,0,18,-3,8,0,-6,green,3);
    for(const s of sides){pose(c,0,16,-.7*s);c.scale(s,1);frond(c,16,8,3,green,bone);c.restore();}
    pose(c,0,-5,t*.3);
    for(let i=0;i<7;i++){
      c.rotate(tau/7);oval(c,8*u,0,8,4,i%2?'#e67986':'#ffb473',.33);
    }
    pearl(c,0,0,6,gold);c.restore();
  },
  leyden(c,u,t){
    panel(c,[-8,-16,8,-16,13,10,7,16,-7,16,-13,10],'#194366',silver,2);
    for(const y of [-16,-10,11])thread(c,-11,y,0,y+2,11,y,brass,3);
    thread(c,0,-20,0,-12,0,2,gold,3);
    for(const s of sides){
      thread(c,0,3,s*11,1,s*18,-8+sin(12*t)*4,frost,2);
      glint(c,s*18,-8+sin(12*t)*4,4*u);
    }
    pearl(c,0,4,5,frost);
  },
  syzygy(c,u,t){
    c.rotate(-.52);oval(c,0,0,14,14,gold);oval(c,12-9*u,0,12.5,12.5,ink);
    arc(c,0,0,23,5,0,tau,silver,1.3);pearl(c,23*cos(5*t),5*sin(5*t),3,silver);
  },
  song(c,u,t){
    for(let i=-1;i<=1;i++)thread(c,-22,i*5,0,i*5+sin(t*6)*5,22,i*5-2,sea,1.5);
    for(const s of sides) {
      const x=8*s,y=9-3*s;
      oval(c,x-5,y,7,5,gold,-.5);
      thread(c,x,y,x,-1,x,y-21*u,gold,3);
    }
    thread(c,-8,12-21*u,0,9-21*u,8,6-21*u,gold,5);
  },
  tether(c,u,t){
    for(const s of sides){
      pose(c,s*(18-9*u),-s*6,.9);
      arc(c,0,0,6,13,0,tau,s>0?sea:gold,4);c.restore();
    }
    glint(c,0,0,5+sin(t*8));
  },
};

// Exact families take precedence, then a graft's own art, damage element,
// first stat or tag. Unclassified lines still get a rank and an engraving.
export function engraving(c:Brush,family:string,u:number,t:number) {
  const line=ITEM_AFFIXES[family]?.lines[0];
  const graft=family.match(/^slotgraft_\d+_(.+)$/)?.[1];
  if(graft && SUPPORTS[graft]){
    drawIllustratedSkillIcon(c,supportIconFace(SUPPORTS[graft]),-18,-18,36,false,2);
    return;
  }
  const key=[family,family.replace(/^dmg_/,''),line?.stat,...line?.tags??[]]
    .find(k=>k && Object.prototype.hasOwnProperty.call(studies,k));
  if(key) studies[key](c,u,t);
  else {
    pose(c,-13,14,-.8);frond(c,38,12,0,brass,pale);c.restore();
    glint(c,-10+u*13,12,4,silver);
  }
}

export function illuminate(c:Brush,ranks:SalvageReceipt['ranks'],t:number) {
  const u=ramp(t,0,.39), v=ramp(t,.17,.68);
  pose(c,0,-5*u,0,ramp(t,0,.22));
  c.scale(.16+.84*u,.8+.2*u);
  // A double spread when a single blow teaches more than one family.
  const wide=ranks.length>1, w=wide?55:38;
  for(const s of sides){
    pose(c,0,0);c.scale(s,1);
    panel(c,[0,-20,w+3,-25,w+3,26,0,30],'#733f29',brass,1.8);
    panel(c,[0,-24,w,-29,w,22,0,26],'#ceb68a',bone);
    panel(c,[0,-24,w-2,-30,w-2,19,0,24],'#24202b',brass);
    for(let i=0;i<4;i++)thread(c,w-12,-21+i*7,w-8,-22+i*7,w-5,-22+i*7,'#735839',1);
    c.restore();
  }
  ranks.slice(0,2).forEach(({family,rank},i)=>{
    const def=ITEM_AFFIXES[family],max=def?maxRankFor(def):rank;
    pose(c,wide?(i?1:-1)*w/2:0,-6,0,v);
    pose(c,0,0);c.scale(.65+.25*v,.65+.25*v);engraving(c,family,v,t);c.restore();
    for(let j=0;j<max;j++){
      const x=(j-(max-1)/2)*9,lit=j<rank,last=j===rank-1;
      const light=last?ramp(t,.47,.84):1;
      oval(c,x,29,4.1,4.1,ink);
      arc(c,x,29,3.2,3.2,0,tau,'#8a704b',.85);
      if(lit){
        pose(c,x,29,0,light);
        oval(c,0,0,3.3,3.3,gold);
        oval(c,-.6,-1,1.8,1.5,pale);
        if(last)glint(c,0,0,4*light+6*sin(pi*light));
        c.restore();
      }
    }
    c.restore();
  });
  if(ranks.length>2)for(let j=0;j<Math.min(5,ranks.length-2);j++)
    panel(c,[24+j*6,-25,24+j*6,-37,29+j*6,-37,29+j*6,-26],brass);
  c.restore();
}
