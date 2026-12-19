import type { CounterSale } from '../../engine/counterSale';
import type { VendorDef } from '../../data/vendors';
import { ITEM_BASES } from '../../data/itembases';
import { SKILLS } from '../../data/skills';
import { SUPPORTS } from '../../data/supports';
import type { ItemCategory } from '../../engine/items';
import { drawIllustratedSkillIcon, supportIconFace } from '../skillIcons';
import { type Brush, arc, bone, brass, ember, frond, gear, glint, oval,
  pale, panel, pearl, pi, pose, ramp, sea, sides, silver, sin, tau } from './callingBrush';
import { thread } from './odysseyBrush';

const ink='#0d101b', steel='#617999', hide='#743c30', gold='#ffcd68', light='#cdeefb';
type Tool = (c: Brush, u: number, t: number, tint: string) => void;
type Ware = (c: Brush, u: number, t: number, tint: string) => void;

function mirror(c: Brush, paint: (side: number) => void) {
  for(const s of sides) {
    c.save(); c.scale(s,1); paint(s); c.restore();
  }
}

// All enabled equipment slots have their own construction motion. Small
// materials (fasteners, piping and leather) carry across the whole set.
const wares: Record<ItemCategory, Ware> = {
  chest(c,u) {
    panel(c,[-14,-13,-6,-15,0,-9,6,-15,14,-13,9,4,10,12,0,17,-10,12,-9,4],steel,ink,2);
    mirror(c,()=>{
      panel(c,[0,-7,8,-14,13,-6,10,1,0,5],silver,ink);
      for(let i=0;i<3;i++)thread(c,0,5+i*4,5,4+i*4,9,1+i*4,i===2?gold:ink,1.7);
      pose(c,7+(1-u)*7,-13+(1-u)*5);
      panel(c,[0,1,6,-2,13,3,12,10,3,7],steel,ink);
      thread(c,2,0,10,-2,12,5,light,2);pearl(c,8,5,1.6,gold);c.restore();
    });
    pearl(c,0,-4,3.3,brass);
  },
  helmet(c,u) {
    panel(c,[-13,9,-13,-6,-9,-12,0,-16,9,-12,13,-6,13,9,5,16,0,11,-5,16],steel,ink,2);
    panel(c,[-10,-6,10,-6,9,6,0,13,-9,6],ink,silver);
    for(const s of sides)oval(c,s*5,0,3,1,ember);
    pose(c,0,-6+6*u);
    panel(c,[-13,-7,-2,-12,0,-17,2,-12,13,-7,12,0,3,-2,2,10,0,15,-2,10,-3,-2,-12,0],silver,ink);
    thread(c,0,-14,0,-3,0,9,brass,2.6);c.restore();
    mirror(c,()=>{for(let i=0;i<3;i++)thread(c,5,6+i*3,8,5+i*3,11,3+i*3,silver,1.3);});
  },
  gloves(c,u) {
    mirror(c,()=>{
      pose(c,8+(1-u)*6,2,.28-.2*u);
      panel(c,[-6,-4,-2,-7,5,-7,7,3,4,11,-5,11,-7,1],hide,ink);
      for(let i=0;i<3;i++){
        const x=-5+4*i;
        panel(c,[x,-2,x,-11-i%2*2,x+4,-12-i%2*2,x+4,-1],silver,ink);
      }
      panel(c,[-4,0,-8,-6,-11,-3,-6,6],brass,ink);
      panel(c,[-6,6,5,6,7,13,-7,13],steel,gold);
      pearl(c,0,2,2.7,gold);c.restore();
    });
  },
  boots(c,u) {
    for(const s of sides){
      pose(c,7*s,1+s*3-sin(pi*u)*s*5,-.12+s*.1);
      panel(c,[-7,-14,5,-14,4,2,12,8,11,13,-6,13,-4,2],hide,ink,2);
      panel(c,[-8,-15,6,-15,6,-10,-7,-9],steel,silver);
      thread(c,-4,3,3,1,6,4,brass,2);
      panel(c,[4,10,7,5,12,8,12,12,4,12],silver,ink);
      pearl(c,0,-4,2,gold);c.restore();
    }
  },
  legs(c,u) {
    mirror(c,()=>{
      panel(c,[0,-8,12,-11,12,1,10,16,3,16,2,2,0,0],steel,ink,2);
      pose(c,7,8-6*u);
      panel(c,[-5,-4,1,-6,6,-3,3,4,0,7,-4,4],silver,ink);
      pearl(c,0,0,2.4,brass);c.restore();
      thread(c,4,12,7,13,10,12,light,1.6);
    });
    panel(c,[-13,-15,13,-15,12,-9,0,-6,-12,-9],hide,brass);
    pearl(c,0,-11,2.8,gold);
  },
  belt(c,u) {
    const span=11+9*u;
    arc(c,0,-4,span,8,pi,2*pi,hide,6);
    arc(c,0,-5,span,9,pi,2*pi,brass,1.6);
    arc(c,0,-4,span,10,0,pi,ink,13);
    arc(c,0,-4,span,10,0,pi,hide,10);
    for(const s of sides)pearl(c,s*(span-6),2,1.7,bone);
    pose(c,0,5-(1-u)*10);
    panel(c,[-8,-7,8,-7,8,7,-8,7],ink,gold,3);
    thread(c,8,0,3,0,-1,0,bone,2);c.restore();
  },
  ring(c,u,t,tint) {
    pose(c,0,4,(u-1)*1.3);
    arc(c,0,0,11,11,0,tau,brass,6);
    arc(c,0,0,12,12,.4,2.8,bone,1.8);
    panel(c,[-11,-12,-6,-18,6,-18,11,-12,0,-5],tint,gold,2);
    glint(c,-3,-14,3+sin(t*6));c.restore();
  },
  amulet(c,u,t,tint) {
    pose(c,0,-16,sin(8*t)*.38*(1-u));
    for(const s of sides) {
      thread(c,s*16,0,s*11,11,0,16,brass,2);
      for(let j=0;j<4;j++)pearl(c,s*(14-j*3),3+j*3,1.7,bone);
    }
    panel(c,[0,11,11,19,0,34,-11,19],brass,ink,1.7);
    panel(c,[0,13,7,20,0,30,-7,20],tint,bone);
    glint(c,-2,19,3.5);c.restore();
  },
  gem(c,u,t,tint) {
    for(let i=0;i<3;i++){
      pose(c,(i-1)*10,Math.abs(i-1)*5,(i-1)*u*.5);
      panel(c,[0,-15,6,-6,4,7,0,11,-4,7,-6,-6],tint,ink);
      thread(c,0,-12,0,-3,0,5,pale,1.6);c.restore();
    }
  },
  relic(c,u,t,tint) {
    panel(c,[-10,-9,0,-17,10,-9,7,14,-7,14],hide,gold);
    pearl(c,0,-3,5,tint);glint(c,0,-4,5*u);
    thread(c,0,2,0,5,0,12,bone,2);
  },
  weapon(c,u) {
    pose(c,0,0,.2+.53*u);
    panel(c,[-4,6,-4,-13,0,-21,4,-13,4,6],silver,ink);
    thread(c,0,5,0,12,0,19,hide,4);
    thread(c,-9,7,0,4,9,7,gold,3);pearl(c,0,19,2.8,brass);c.restore();
  },
  offhand(c,u) {
    panel(c,[0,-17,14,-10,10,7,0,17,-10,7,-14,-10],steel,gold,1.7);
    panel(c,[0,-15,11,-9,8,6,0,14],silver,steel);
    pearl(c,0,0,5*u,brass);
  },
  quiver(c,u) {
    for(let i=-1;i<=1;i++) {
      pose(c,0,0,i*u*.3);thread(c,0,1,0,-7,0,-17,silver,2);
      frond(c,5,3,-16,brass,pale);c.restore();
    }
    panel(c,[-10,-5,10,-5,5,16,-5,16],hide,gold);
  },
};

// Contact is at (0,0) and each counter supports the ware on its own tool.
// The leading beat is shared with the lift so a forge strike, a swell or a
// tautening cable always precedes the reveal.
const tools: Record<NonNullable<VendorDef['exchange']>, Tool> = {
  forge(c,u,t,tint) {
    const hit=ramp(t,.13,.36),raise=ramp(t,.37,.75);
    pose(c,0,8+2*sin(hit*pi));
    panel(c,[-22,18,-16,12,-18,4,-30,3,-41,-5,32,-5,30,4,18,5,15,13,23,18],steel,ink,2);
    panel(c,[-13,5,14,5,10,13,-9,13],'#364051',ink);
    thread(c,-38,-5,-8,-6,31,-5,silver,3);
    for(const s of sides)pearl(c,s*14,0,1.8,brass);
    pose(c,0,0,0,1-raise);
    thread(c,-28,-6,0,-5,24,-6,ember,3);
    c.restore();c.restore();
    pose(c,-45,8,-.84*(1-hit+raise*.68),1-raise);
    thread(c,-6,-2,6,-7,20,-12,hide,6);
    thread(c,-6,-3,6,-8,20,-13,brass,2);
    panel(c,[13,-19,26,-23,31,-7,17,-5],silver,ink,2);
    panel(c,[15,-17,24,-20,27,-10,18,-8],steel,ink);
    c.restore();
    for(let i=0;i<12;i++){
      const v=ramp(t,.3+i*.008,.79+i*.012);
      const x=-22+(i%2?1:-1)*(i+4)*2.5*v,y=1-(29+12*sin(i))*v+20*v*v;
      glint(c,x,y,3.9*sin(pi*v),i%3?ember:tint);
    }
  },
  quay(c,u,t,tint) {
    const swell=sin(5*t);
    pose(c,0,10+swell*1.9,.04*swell);
    panel(c,[-38,-10,-20,-5,22,-5,38,-12,28,5,16,10,-22,10,-32,2],hide,ink,2);
    thread(c,-37,-10,0,3,37,-11,bone,2.7);
    thread(c,-31,-2,0,8,31,-2,brass,1.8);
    for(let i=-2;i<=2;i++)pearl(c,i*9,4-Math.abs(i),1.7,tint);
    for(const s of sides){
      pose(c,s*27,-8,s*.21);
      thread(c,0,4,0,-10,0,-27,brass,2);
      panel(c,[0,-24,s*13,-21,s*7,-17,s*13,-13,0,-15],sea,ink);
      c.restore();
    }
    c.restore();
    mirror(c,()=>{
      const x=26+u*20;
      thread(c,-3,22,34,29,x,10+swell*3,sea,4.6);
      thread(c,-3,21,34,27,x,9+swell*3,light,1.6);
      arc(c,x+4,12+swell*3,5,5,pi,pi*2.64,light,1.8);
      for(let i=0;i<3;i++)oval(c,x+5+i*4,5-6*sin(t*6+i),1.6,1.7,sea);
    });
  },
  shaft(c,u,t,tint) {
    pose(c,0,12*(1-u));
    for(const s of sides) {
      thread(c,s*25,12,s*30,-14,s*35,-39,brass,2.4);
      gear(c,s*34,-34,8,t*3*s,brass);
      thread(c,s*42,-35,s*43,-24,s*43,-16,brass,1.9);
      pose(c,s*43,-12,s*.09*sin(t*6));
      panel(c,[-4,-5,4,-5,5,4,0,7,-5,4],tint,ink,2);
      glint(c,0,0,4,pale);c.restore();
    }
    panel(c,[-31,3,31,3,24,20,-24,20],hide,ink,2);
    for(let i=-2;i<=2;i++){
      const x=i*10;
      panel(c,[x-4,4,x+4,4,x+3,18,x-3,18],i%2?brass:'#976046',ink);
      pearl(c,x,13,1.4,silver);
    }
    thread(c,-31,4,0,5,31,4,silver,3);
    thread(c,-24,19,0,20,24,19,steel,3);
    c.restore();
  },
};

// Repeat the maker's device when a held order is collected. Both halves
// carry the imprint with them so it breaks along with the wax.
function wax(c: Brush, quay: boolean, split: number) {
  for(const s of sides) {
    pose(c,s*14*split,5*split,s*split*.46,1-split);
    c.beginPath();c.rect(s===1?0:-18,-17,18,38);c.clip();
    panel(c,[-9,3,9,3,12,17,6,14,3,18,0,8,-3,18,-6,14,-12,17], '#ab3430',ink);
    oval(c,0,0,13,13,ink);oval(c,0,0,12,12,'#aa352d');
    arc(c,0,0,10,10,0,tau,brass,1.2);
    if(quay){
      arc(c,0,-5,2,2,0,tau,bone,1.6);
      thread(c,0,-3,0,0,0,6,bone,2);
      thread(c,-6,0,0,13,6,0,bone,2);
      thread(c,-3,-1,0,-1,3,-1,bone,1.3);
    }else{
      c.rotate(.69);
      thread(c,0,-2,0,3,0,7,gold,2.6);
      panel(c,[-6,-6,6,-6,6,-1,-6,-1],bone,hide,.65);
    }
    c.restore();
  }
}

function scroll(c: Brush, u: number) {
  const x=8+27*u;
  panel(c,[-x,-19,x,-19,x,18,-x,18],bone,ink,2);
  mirror(c,()=>{
    thread(c,x,-21,x+3,0,x,20,brass,7);
    thread(c,x-1,-20,x+1,0,x-1,20,pale,2);
    for(let i=0;i<3;i++)thread(c,x-14,i*5-7,x-10,i*5-8,x-5,i*5-7,brass,1);
  });
}

const jewelTints: Readonly<Record<string,string>> = {
  fireRes:'#d0394b', coldRes:'#518dd3', lightningRes:gold, chaosRes:'#b481d9',
  life:'#ef816d', mana:'#4083cf', addedPhysical:silver, insight:light,
  strength:'#ef973d', dexterity:'#42bf94', intelligence:'#a2b2ff', vitality:bone,
  healPower:'#d45941', energyShield:pale, poise:'#a5b09d',
};

function face(c: Brush, cue: CounterSale, u: number, time: number, tint: string) {
  if (cue.kind==='item') {
    const base=ITEM_BASES[cue.id];
    const stat=base?.implicits?.[0]?.stat;
    wares[base?.category??'gem'](c,u,time,stat ? jewelTints[stat]??tint : tint);
    return;
  }
  const def=cue.kind==='skill'?SKILLS[cue.id]:SUPPORTS[cue.id];
  if (!def) return;
  const inscribed=cue.kind==='support';
  if(inscribed) {
    pose(c,0,0,pi/4);
    panel(c,[-17,-17,17,-17,17,17,-17,17],ink,def.color,1.7);
    c.restore();
    arc(c,0,0,17,17,0,tau,brass,2.4);
  } else {
    panel(c,[-18,-19,18,-19,18,18,-18,18],ink,bone,1.5);
    for(const s of sides)pearl(c,s*17,-17,2,gold);
  }
  c.save();
  if(inscribed){c.beginPath();c.arc(0,0,16,0,tau);c.clip();}
  drawIllustratedSkillIcon(c,inscribed?supportIconFace(def):def,-16,-16,32,false,2);
  c.restore();
}

export const exchangeMs=(cue:CounterSale)=>cue.action==='fulfill'?1880:1500;

export function paintExchange(c: Brush, cue: CounterSale, vendor: VendorDef, ms: number, quiet: boolean) {
  const end=exchangeMs(cue);
  if (ms<=0 || ms>=end) return;
  const order=cue.action==='order', reserved=cue.action==='fulfill';
  const tint=vendor.accent, style=vendor.exchange??'forge';
  const t=ms*.001, time=quiet ? .9 : t;
  const local=time-(reserved ? .38 : 0);
  const reveal=quiet && reserved ? ramp(ms,350,600) : 1;
  const open=quiet?1:ramp(local,.02,.45);
  const out=quiet?0:ramp(ms,end-390,end);
  const alpha=ramp(ms,0,165)*(1-ramp(ms,end-345,end));
  pose(c,0,-8,0,alpha);
  c.lineCap='round';c.lineJoin='round';
  const shade=c.createRadialGradient(0,0,12,0,0,49);
  shade.addColorStop(0,'rgba(7,10,16,.98)');shade.addColorStop(.54,'rgba(7,10,16,.91)');shade.addColorStop(1,'rgba(4,7,15,0)');
  c.save();c.scale(1.6,1);c.fillStyle=shade;c.fillRect(-49,-49,98,98);c.restore();
  if(reserved && ms<600) {
    pose(c,0,0,0,1-ramp(ms,330,590));
    c.scale(1.3,1.3);
    wax(c,style==='quay',quiet?0:ramp(ms,200,580));c.restore();
  }
  if(local>0 && reveal>0){
    c.globalAlpha*=reveal;
    pose(c,0,quiet?0:8*(1-open)+4*out,0,ramp(local,0,.19));
    if(order) {
      scroll(c,open);
      const write=quiet?1:ramp(t,.16,.64);
      pose(c,-29+5*write,5-6*write,style==='quay'?-1.25:-1.02,ramp(open,.3,.9));
      frond(c,33,10,-5,style==='quay'?sea:hide,brass);
      thread(c,-5,0,8,-1,28,-5,ink,1.4);c.restore();
    }else tools[style](c,open,local,tint);
    c.restore();
    const lift=quiet?1:ramp(local,.21,.64);
    if (lift>0) {
      const scale=(.52+.48*lift)*(1-out*.74)*(order ? .84 : 1);
      const y=order?-1:-18;
      pose(c,0,y*lift+(quiet?0:out*10),cue.tilt*.018*(1-lift),ramp(lift,0,.56));
      c.scale(scale,scale);
      face(c,cue,quiet?1:ramp(local,.36,.81),time,tint);
      c.restore();
      if (order) {
        const stamp=quiet?1:ramp(t,.54,.82);
        pose(c,31,10-14*(1-stamp),.15,stamp);
        c.scale(1.3-.3*stamp,1.3-.3*stamp);
        wax(c,style==='quay',0);glint(c,-5,-7,6*sin(pi*stamp));
        c.restore();
      }
      if(!quiet){
        const sweep=ramp(local,.48,.99);
        glint(c,-21+42*sweep,y+5-18*sweep,6*sin(sweep*pi),pale);
        for(const s of sides)glint(c,s*(17+7*sweep),y-7,3*sin(sweep*pi),tint);
      }
    }
  }
  c.restore();
}
