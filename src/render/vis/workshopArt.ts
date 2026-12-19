import type { WorkshopCue } from '../../engine/workshop';
import { ITEM_AFFIXES } from '../../data/itemaffixes';
import { ITEM_RARITIES } from '../../engine/items';
import { engraving } from './studyCarvings';
import {
  type Brush, arc, bone, brass, cos, ember, glint, oval, pale, panel, pearl, pi,
  pose, ramp, sides, silver, sin, tau, thread,
} from './callingBrush';

type Line = Exclude<WorkshopCue,{kind:'fit'}>;
type Fitting = Extract<WorkshopCue,{kind:'fit'}>;
const ink='#101423',iron='#45536b',gold='#ffc965',violet='#c78aff',amethyst='#5f428f';
const pulse=(t:number,start:number,end:number)=>sin(pi*ramp(t,start,end));

function carving(c:Brush,cue:Line,t:number,u:number){
  const def=ITEM_AFFIXES[cue.affix];
  pose(c,0,-7,0,u);
  c.scale(.63+.2*u,.63+.2*u);
  engraving(c,def?.family??cue.affix,u,t);
  c.restore();
}

// Higher tiers have smaller indices. Illuminate the actual result, including
// exquisite tiers, independently of expertise or mini-game score.
function facets(c:Brush,cue:Line,y:number,t:number,tint:string){
  const n=ITEM_AFFIXES[cue.affix]?.tiers.length??0;
  const dx=Math.min(8,51/Math.max(1,n));
  for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*dx;
    const light=i<n-cue.tier?ramp(t,.78+.32*i/n,1+.32*i/n):0;
    pose(c,x,y);c.scale(dx/8,1);
    panel(c,[-4,0,0,-4,4,0,0,4],ink,'#736473',.8);
    pose(c,0,0,0,light);
    panel(c,[-3,0,0,-3,3,0,0,3],tint,tint,.6);
    glint(c,0,0,2+4*sin(light*pi));
    c.restore();c.restore();
  }
}

function inscribe(c:Brush,cue:Line,t:number){
  const heat=ramp(t,.02,.45),burn=ramp(t,.27,.91),cool=ramp(t,.89,1.38);
  const tilt=cue.tilt*.008*(1-burn);
  // A small horned anvil. The hot blank rises into the jaws.
  pose(c,0,7*(1-heat),tilt);
  panel(c,[-43,13,-31,16,33,14,30,22,17,23,13,29,26,33,26,37,-26,37,-26,33,-13,29,-17,23,-29,22],iron,silver);
  panel(c,[-56,10,37,10,37,18,-34,18,-47,15],ink,brass);
  thread(c,-50,12,0,14,36,12,bone,1);
  for(const s of sides){
    pose(c,s*(35-6*heat),7,s*.24);
    panel(c,[-4,2,-3,-14,3,-15,5,4,1,11,-4,9],iron,brass);
    pearl(c,1,1,2.5,gold);c.restore();
  }
  pose(c,0,12*(1-heat));
  c.scale(.68+.32*heat,.25+.75*heat);
  const blank=[-27,-25,-19,-31,19,-31,27,-25,27,13,20,20,-20,20,-27,13];
  panel(c,blank,ink,brass,2);
  pose(c,0,0,0,heat*(1-cool));
  panel(c,blank,'#822f1f',ember,2.4);
  for(const s of sides) thread(c,s*25,10,s*25,-15,s*20,-28,gold,1.6);
  c.restore();
  for(const s of sides)for(const y of [-23,12])pearl(c,s*21,y,2,brass);
  // The engraving follows the tip, never strobes or re-rolls between frames.
  const x=-23+46*burn,y=-8+5*cos(3*pi*burn);
  pose(c,0,0);c.beginPath();c.rect(-26,-33,51*burn,49);c.clip();
  carving(c,cue,t,heat);c.restore();
  pose(c,x,y,.59,heat*(1-ramp(t,.84,1.1)));
  panel(c,[0,0,-4,-12,-3,-38,4,-38,5,-12],brass,bone);
  panel(c,[0,0,-4,-12,4,-12],pale,ember);
  for(let i=0;i<4;i++)thread(c,-3,-17-i*5,0,-16-i*5,4,-18-i*5,ink,2);
  glint(c,0,0,9+3*sin(19*t),gold);glint(c,0,0,6);
  c.restore();
  for(let i=0;i<9;i++){
    const u=ramp(t,.24+i*.064,.78+i*.064);
    pose(c,x-u*(20+i%4*9),y-24*sin(pi*u)-i*.9,i, sin(pi*u));
    oval(c,0,0,1.3,2.6,i%2?gold:ember);c.restore();
  }
  c.restore();c.restore();
  facets(c,cue,22,t,gold);
}

function commune(c:Brush,cue:Line,t:number){
  const open=ramp(t,0,.52),turn=ramp(t,.15,.85),latch=ramp(t,.75,1.17);
  // A faceted iris opens. Opposed halves of the outer stone come to
  // rest around the new roll, then its shackle drops into the keyway.
  pose(c,0,-7);
  c.scale(.54+.46*open,.35+.65*open);
  for(const s of sides){
    pose(c,0,0);c.scale(s,1);
    const l=28+24*open;
    thread(c,0,-21,l*.55,-27,l,0,amethyst,4);
    thread(c,0,21,l*.55,27,l,0,violet,2);
    for(let j=0;j<3;j++){
      const x=(24+j*9)*(.64+.36*open),y=-14+j*4;
      thread(c,x,y,x+5,y-3,x+9,y-10*open,violet,1.7);
    }
    c.restore();
  }
  pose(c,0,0,pi*(1-turn)+cue.tilt*.008*(1-turn));
  c.scale(.48+.52*open,.48+.52*open);
  for(let i=0;i<8;i++){
    c.rotate(pi/4);
    pose(c,0,(latch-1)*7);
    panel(c,[-11,-25,0,-31,11,-25,8,-19,-8,-19],i%2?amethyst:'#342b59',violet);
    glint(c,0,-25,2+3*pulse(t,.11+i*.07,.5+i*.07),silver);
    c.restore();
  }
  c.restore();
  oval(c,0,0,22,22,ink);
  arc(c,0,0,22,22,0,tau,silver,1.5);
  pose(c,0,0,0,1-ramp(t,.3,.72));
  oval(c,0,0,5+sin(t*12),15,violet);
  glint(c,0,-2,7);c.restore();c.restore();
  carving(c,cue,t,ramp(t,.32,.79));
  pose(c,0,0,0,ramp(t,.66,.98));
  for(const s of sides){
    const x=s*(32-18*latch);
    thread(c,x,13,x*.9,21,s*6,23,amethyst,4);
    pearl(c,x,13,2.5,violet);
  }
  c.restore();
  pose(c,0,21,0,ramp(t,.67,.94));
  pose(c,0,-9+9*latch);
  arc(c,0,-3,6,8,pi,tau,silver,3);
  for(const s of sides)thread(c,s*6,-4,s*6,0,s*6,4,silver,3);
  c.restore();
  panel(c,[-10,-3,10,-3,10,7,0,11,-10,7],brass,bone,1.6);
  oval(c,0,1,2.6,2.6,ink);
  panel(c,[0,1,-2,7,2,7],ink);
  glint(c,8,-3,8*pulse(t,1.05,1.47));
  c.restore();
  // Mount the tier marks beneath the lock, clear of the wallet above it.
  pose(c,0,4*(1-latch),0,ramp(t,.68,1));
  const span=Math.min(30,4+(ITEM_AFFIXES[cue.affix]?.tiers.length??0)*4);
  panel(c,[-span,33,span,33,span-3,43,3-span,43],ink,amethyst,1.4);
  facets(c,cue,38,t,violet);
  c.restore();
}

// Each side closes across the slot in the same coordinate system as the
// clasp. Pairs fit from the outside, continuous pieces meet on a centre seam.
function half(c:Brush,cue:Fitting,s:number,u:number,col:string){
  pose(c,s*(1-u)*(cue.category==='ring'?8:13),0,s*.28*(1-u));c.scale(s,1);
  switch(cue.category){
    case 'helmet':
      panel(c,[0,-23,10,-21,19,-12,21,5,16,20,8,16,10,3,0,-1],iron,silver);
      panel(c,[0,-9,18,-5,16,0,0,-3],col,silver);
      panel(c,[2,0,17,2,5,6],ink);
      thread(c,1,-20,3,-8,2,12,gold,2.7);
      break;
    case 'chest':
      panel(c,[0,-12,9,-21,20,-19,15,6,12,19,0,23],iron,silver);
      panel(c,[10,-15,17,-24,25,-19,29,-7,17,-4],col,silver);
      panel(c,[0,-9,14,-14,13,0,0,7],col);
      for(let i=0;i<3;i++)thread(c,1,8+i*5,8,7+i*5,13,3+i*5,brass,2);
      break;
    case 'gloves':
      pose(c,12,2,.24);
      panel(c,[-8,-14,7,-12,8,5,5,14,-6,13,-10,1,-14,-3,-12,-7,-7,-5],iron,silver);
      for(let i=0;i<4;i++){
        const x=-7+4*i;
        thread(c,x,-6,x,-14,x,-19-Math.sin(i)*3,col,3.5);
        oval(c,x,-11,1.2,1.4,pale);
      }
      panel(c,[-9,9,8,9,10,19,-10,19],col,bone);c.restore();
      break;
    case 'legs':
      panel(c,[0,-20,15,-20,21,18,7,21,1,-5],iron,silver);
      panel(c,[2,-17,14,-17,15,-2,5,0],col,silver);
      panel(c,[6,4,13,-1,19,4,14,14],brass,bone);
      thread(c,0,-20,9,-20,16,-20,gold,3);
      break;
    case 'boots':
      pose(c,12,0,.13);
      panel(c,[-8,-19,6,-19,7,5,17,11,17,18,-8,18],iron,silver);
      panel(c,[-9,-22,9,-22,7,-11,-8,-9],col,bone);
      for(let i=0;i<3;i++)thread(c,-6,5-i*5,-1,7-i*5,6,5-i*5,brass,2);
      thread(c,-8,16,4,19,17,16,bone,2.6);c.restore();
      break;
    case 'belt':
      panel(c,[0,-8,34,-13,34,5,0,11],'#773c2b',brass,1.8);
      for(let i=0;i<3;i++)pearl(c,15+7*i,-i,1.8,col);
      panel(c,[0,-12,12,-12,12,12,0,12],brass,bone);
      panel(c,[0,-7,7,-7,7,7,0,7],iron);
      break;
    case 'amulet':
      thread(c,0,3,19,-1,24,-22,gold,2.3);
      for(let i=0;i<6;i++){
        const f=i/6;
        pearl(c,31*f-7*f*f,2-24*f*f,2.3,i%2?brass:silver);
      }
      panel(c,[0,-7,12,7,0,22],col,bone,2);break;
    case 'ring':{
      const dir=cue.slot==='ring2'?1:-1;
      pose(c,0,3,.25*s*dir);
      arc(c,0,0,16,17,-pi/2,pi/2,brass,7);
      arc(c,0,0,18,19,-pi/2,pi/2,bone,1.5);
      for(let j=0;j<3;j++)pearl(c,11+j*2,-11+j*5,2,gold);
      panel(c,[0,-28,10,-19,0,-10],col,bone);c.restore();break;
    }
    default:
      panel(c,[0,-19,17,-10,14,11,0,19],col,silver);
  }
  c.restore();
}

function fitting(c:Brush,cue:Fitting,t:number){
  const col=ITEM_RARITIES[cue.rarity].color;
  const u=ramp(t,cue.swap ? .23:.05,.74),snap=pulse(t,.62,.96);
  if(cue.swap){
    // The outgoing echoes peel apart before the new fastenings close.
    const v=ramp(t,0,.59);
    for(const s of sides){
      pose(c,s*15*v,-14*v,s*v,1-v);
      c.scale(1-.34*v,1-.34*v);
      half(c,cue,s,1,'#918573');c.restore();
    }
  }
  pose(c,0,-10*(1-u)+2*snap,cue.tilt*.012*(1-u),ramp(t,cue.swap ? .12:0,.43));
  for(const s of sides)half(c,cue,s,u,col);
  for(const s of sides){
    pose(c,0,0,0,u*(1-ramp(t,.96,1.36)));
    const x=s*((cue.category==='ring'?22:31)+6*(1-u)),a=5+9*snap;
    thread(c,x,-a,x+s*3,0,x,a,col,2);
    glint(c,x,0,4+4*snap,bone);c.restore();
  }
  glint(c,0,-2,15*snap,gold);glint(c,0,-2,8*snap);
  const gleam=pulse(t,.81,1.45);
  glint(c,14*sin((t-1.12)*6),-14,7*gleam);
  c.restore();
}

export const workshopMs=(cue:WorkshopCue)=>cue.kind==='fit'?1530:1810;

export function paintWorkshop(c:Brush,cue:WorkshopCue,ms:number,quiet:boolean){
  const duration=workshopMs(cue),t=quiet?1.34:ms/1000;
  pose(c,0,cue.kind==='fit'?0:-4,0,ramp(ms,0,155)*(1-ramp(ms,duration-380,duration)));
  c.lineJoin='round';c.lineCap='round';
  const halo=c.createRadialGradient(0,0,12,0,0,53);
  halo.addColorStop(0,'#0b0915ef');halo.addColorStop(1,'#0b091500');
  c.fillStyle=halo;c.fillRect(-54,-54,108,101);
  if(cue.kind==='fit')fitting(c,cue,t);
  else if(cue.kind==='smith')inscribe(c,cue,t);
  else commune(c,cue,t);
  c.restore();
}
