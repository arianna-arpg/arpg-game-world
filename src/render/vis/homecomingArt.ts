import type { ArtGraft, Rekindled, StockTurn } from '../../engine/homecoming';
import { SKILLS } from '../../data/skills';
import { drawIllustratedSkillIcon } from '../skillIcons';
import {
  type Brush, arc, bone, brass, dusk, ember, frond, glint, oval,
  pale, panel, pearl, pi, pose, ramp, sides, silver, sin, tau, thread,
} from './callingBrush';

export const returnMs=1990, graftMs=2080, stockMs=2030;
const ink='#100f19',teal='#7eeee0',pine='#236252',copper='#ba6c3f',amber='#ffca6b',violet='#b991ff';
const breath=(t:number,a:number,b:number)=>sin(pi*ramp(t,a,b));

function wash(c:Brush,x:number,y:number,r:number){
  const bg=c.createRadialGradient(x,y,6,x,y,r);
  bg.addColorStop(0,'#09091af5');bg.addColorStop(.54,'#090a16bf');bg.addColorStop(1,'#09091a00');
  c.fillStyle=bg;c.fillRect(x-r,y-r,r*2,r*2);
}

// Paired cut corners frame the real Art, including Wardrobe art preferences.
function portrait(c:Brush,skill:string,x:number,y:number,r:number,angle=0){
  if(r<.1)return;
  const def=SKILLS[skill];
  pose(c,x,y,angle);c.scale(r/18,r/18);
  panel(c,[-16,-20,16,-20,20,-16,20,16,16,20,-16,20,-20,16,-20,-16],ink,def.color,2);
  drawIllustratedSkillIcon(c,def,-18,-18,36,false,2);
  for(const s of sides){
    thread(c,11*s,-20,21*s,-21,20*s,-11,bone,1.55);
    thread(c,11*s,20,21*s,21,20*s,11,bone,1.55);
  }
  c.restore();
}

function clasp(c:Brush,x:number,y:number,u:number){
  if(!u)return;
  pose(c,x,y,0,u);
  arc(c,0,-2,4.8,6,-pi,0,ink,4.8);arc(c,0,-2,4.8,6,-pi,0,bone,2.4);
  panel(c,[-7,-2,7,-2,7,7,0,9,-7,7],brass,bone,1.2);
  oval(c,0,2,1.8,2,ink);thread(c,0,2,0,4,0,6,ink,1.8);
  c.restore();
}

// Stitched leather, a folded gusset and a lid that swings forward AFTER
// the portrait lands. Draw the rear and front separately for occlusion.
function pack(c:Brush,front:boolean,open:number,trim:string){
  if(!front){
    arc(c,0,-8,16,14,pi,tau,ink,7);arc(c,0,-8,16,14,pi,tau,copper,3.7);
    panel(c,[-22,-9,-19,-15,19,-15,22,-9,24,15,18,19,-18,19,-24,15],dusk,brass,1.5);
    oval(c,0,-9,21,6,ink);
    return;
  }
  panel(c,[-22,-8,-8,-5,9,-5,22,-8,22,14,15,19,-16,19,-22,15],'#754433',copper,1.6);
  for(const s of sides){
    panel(c,[s*18,-6,s*23,-7,s*26,12,s*19,16],'#442833',copper);
    thread(c,s*15,-4,s*14,8,s*14,17,brass,2);
    for(let i=0;i<4;i++)oval(c,s*10,5+i*3,.65,.9,bone);
  }
  pose(c,0,-8);c.scale(1,.23+.77*(1-open));
  panel(c,[-23,0,23,0,21,10,10,15,0,18,-11,15,-21,10],'#9c593a',bone,1.4);
  thread(c,-19,8,0,20,19,8,'#522933',2.5);
  c.restore();
  pearl(c,0,9-9*open,3.7,trim);
}

// The sparks come from the Art's own tags. The page offers a refund
// into the bag, so no particles escape toward an enemy or a hotbar seat.
function kindle(c:Brush,skill:string,t:number){
  const def=SKILLS[skill],tags:readonly string[]=def.tags,col=def.color;
  for(const s of sides)for(let i=0;i<3;i++){
    const u=ramp(t,.02+i*.095,.81+i*.11),fade=sin(pi*u);
    const x=s*(8+(24+i*6)*sin(pi*u)),y=21-44*u-14*i*u;
    pose(c,x,y,-s*(1-u)*1.4,fade);
    if(tags.includes('lightning')){
      panel(c,[-2,-9,3,-9,0,-1,5,-1,-3,10,-1,2,-5,2],col,pale,.85);
    }else if(tags.includes('cold')){
      panel(c,[0,-9,4,-1,0,7,-4,0],col,silver);
      thread(c,0,-6,1,-1,0,4,bone,1);
    }else if(tags.includes('fire')){
      c.beginPath();c.moveTo(0,-11);c.bezierCurveTo(1,-5,8,2,0,6);c.bezierCurveTo(-6,4,-4,-5,0,-11);
      c.fillStyle=col;c.fill();glint(c,0,1,4,amber);
    }else if(tags.includes('melee')){
      arc(c,-5,1,10,12,-1.48,.85,col,3);arc(c,-4,1,10,12,-1.24,.36,pale,1.2);
    }else if(tags.includes('projectile')){
      panel(c,[0,-8,4,4,0,1,-4,4],col,bone,1);
    }else if(tags.includes('summon')||tags.includes('minion')){
      pearl(c,0,2,3.5,col);for(const d of [-1,0,1])oval(c,d*3,-4+Math.abs(d)*2,1.4,2,col);
    }else{
      glint(c,0,0,9,col);glint(c,0,0,4.7);
    }
    c.restore();
  }
}

export function paintReturn(c:Brush,cue:Rekindled,ms:number,quiet:boolean){
  const t=quiet?1.11:ms/1000;
  pose(c,0,0,0,ramp(ms,0,145)*(1-ramp(ms,1630,returnMs)));
  c.lineCap='round';c.lineJoin='round';wash(c,0,-10,53);
  const rise=ramp(t,.02,.45),close=ramp(t,1.31,1.61);
  pose(c,0,29-13*rise,0,rise);pack(c,false,1-close,violet);c.restore();
  kindle(c,cue.skill,t);
  const u=ramp(t,.14,.8),land=ramp(t,1.08,1.54);
  // Two halves of a fractured gem knit back together above the pouch.
  for(const s of sides){
    pose(c,s*29*(1-u),-6-17*u+35*land,s*(1-u)*.64+cue.tilt*.003,1-close);
    c.beginPath();c.moveTo(0,-24);c.lineTo(-3,-6);c.lineTo(3,0);c.lineTo(-2,5);c.lineTo(0,25);
    c.lineTo(s*26,25);c.lineTo(s*26,-24);c.closePath();c.clip();
    portrait(c,cue.skill,0,0,(11+8*u)*(1-.39*land));c.restore();
  }
  glint(c,0,-23,16*breath(t,.61,.94),pale);
  pose(c,0,29-13*rise,0,rise);pack(c,true,1-close,violet);c.restore();
  glint(c,0,25,10*breath(t,1.4,1.8),violet);
  c.restore();
}

function sprig(c:Brush,s:number,u:number,t:number){
  if(u<.01)return;
  pose(c,0,0,0,u);c.scale(s*u,u);
  const bend=2.5*sin(4*t+s);
  thread(c,0,0,35,-5,29+bend,-44,ink,4);
  thread(c,0,0,35,-5,29+bend,-44,'#3fbfa0',2.3);
  for(let j=0;j<4;j++){
    const v=ramp(u,.08+j*.13,.56+j*.14);
    pose(c,18+11*sin(j*.56)+bend*j/4,-7-j*10,-.16-.26*j+.23*sin(t*5+j));
    c.scale(v,v);frond(c,18-j,9,-4,j%2?pine:'#318858',teal);c.restore();
  }
  glint(c,29+bend,-44,7*breath(u,.45,1),teal);c.restore();
}

export function paintGraft(c:Brush,cue:ArtGraft,x:number,y:number,slot:number,ms:number,quiet:boolean){
  const seated=cue.dest==='bar',t=quiet?(seated?1.45:1.13):ms/1000;
  const scale=Math.min(1,Math.max(.5,slot/54));
  pose(c,x,y,0,ramp(ms,0,200)*(1-ramp(ms,1620,graftMs)));
  c.lineCap='round';c.lineJoin='round';c.scale(scale,scale);
  const bloom=ramp(t,0,.69),land=ramp(t,1.01,1.54),seat=seated?land:0;
  // Free-seat sprouts clasp the exact new tile and recede. A packed
  // copy is shown above the bar with no seat highlight.
  pose(c,0,-33+seat*36,0,1-.3*land);
  wash(c,0,-14,50*(1-.82*seat));
  for(const s of sides)sprig(c,s,bloom*(1-.12*land),t);
  c.restore();
  const open=1-ramp(t,1.34,1.63);
  if(!seated){
    pose(c,0,-24,0,bloom);pack(c,false,open,teal);c.restore();
  }
  pose(c,0,-50+seat*76+(seated?0:land*24),0,bloom*(1-ramp(t,seated?1.07:1.3,1.59)));
  if(cue.dest==='spare')portrait(c,cue.skill,-11,-4,15*bloom,-.22);
  portrait(c,cue.skill,cue.dest==='spare'?8:0,0,(6+11*bloom)*(1-land*.31),.055*sin(4*t));
  glint(c,12,-14,10*breath(t,.53,.98),teal);c.restore();
  if(seated){
    for(const s of sides){
      pose(c,0,0,0,ramp(t,1,1.42));
      thread(c,s*25,26,s*27,2,s*15,1,teal,2);
      thread(c,s*25,26,s*27,51,s*15,52,teal,2);
      glint(c,s*24,4,8*breath(t,1.18,1.75));c.restore();
    }
  }else{
    pose(c,0,-24,0,bloom);pack(c,true,open,teal);
    if(cue.dest==='requirements')clasp(c,0,6,ramp(t,.76,1.17));
    if(cue.dest==='full')for(let i=-2;i<=2;i++)pearl(c,i*7,6,2.5,amber);
    c.restore();
  }
  c.restore();
}

function newStock(c:Brush,cue:StockTurn,t:number){
  // A small sample, always bounded by the actual number of free wares.
  const n=Math.min(3,cue.free);
  for(let i=0;i<n;i++){
    const u=ramp(t,.68+.1*i,1.16+.1*i),x=(i-(n-1)/2)*18;
    const port=cue.key==='chandler',lift=breath(t,.68+.1*i,1.31+.1*i);
    // Clear the lip, then settle the cargo against it. Stagger the
    // unloading so no pieces hover in front of the sail.
    pose(c,x*u,1-u*(port?10:14)-lift*(i===1?14:8),x*.013,u);
    if(cue.key==='brandt'){
      // Firebright steel ingots with a triangular maker's stamp.
      panel(c,[-8,7,-6,-10,2,-13,8,-8,8,7],silver,dusk,1.6);
      panel(c,[-8,7,-6,-9,-1,-7,-1,9],'#547086');
      panel(c,[-6,-10,2,-13,8,-8,-1,-6],pale);
      panel(c,[1,-3,5,-3,3,1],brass,dusk,.9);
    }else{
      // Sealed amphorae with corks, shoulders and paired loop handles.
      for(const side of sides)arc(c,side*5,-3,4,6,0,tau,brass,1.8);
      panel(c,[-3,-10,3,-10,4,-5,7,-2,6,4,2,10,-2,10,-6,4,-7,-2,-4,-5],
        i%2?'#618cad':'#369880',bone);
      thread(c,-5,-10,0,-12,5,-10,copper,3.6);
      thread(c,-6,-1,0,1,6,-1,amber,1.9);
    }
    glint(c,4,-9,7*breath(t,.98+.1*i,1.43+.1*i));c.restore();
  }
}

function toolChest(c:Brush,cue:StockTurn,t:number){
  const open=ramp(t,.25,.83);
  pose(c,0,9-9*ramp(t,0,.45));
  // Raised lid, dark well, then stock, then the foreground lip.
  pose(c,0,-4);c.scale(1,.22+.78*open);
  panel(c,[-31,0,-31,-12,-23,-22,23,-22,31,-12,31,0],'#58342a',brass,2);
  panel(c,[-26,-3,-25,-13,-20,-17,20,-17,25,-13,26,-3],ink,copper);
  c.restore();
  oval(c,0,-4,30,7,ink);
  newStock(c,cue,t);
  panel(c,[-32,-7,32,-7,29,19,21,24,-21,24,-29,19],'#763e29',brass,2);
  thread(c,-29,7,0,9,29,7,'#431f20',2);
  for(const s of sides){
    panel(c,[20*s,-6,26*s,-6,24*s,20,18*s,22],'#3c4454',silver);
    for(const y of [-2,16])pearl(c,22*s,y,1.65,brass);
    for(let i=0;i<4;i++){
      const v=ramp(t,.36+i*.035,.93+i*.073);
      pose(c,s*(21+v*(15+i*4)),2-24*sin(pi*v)-9*i*v,s*v,sin(pi*v));
      glint(c,0,0,4.8,i%2?amber:ember);c.restore();
    }
  }
  // Hammer and anvil stamp.
  panel(c,[-15,2,12,2,8,7,3,8,3,13,8,17,-9,17,-5,13,-5,9,-11,7],silver,ink);
  const strike=ramp(t,.09,.43);
  pose(c,9,8,-.12-1.04*strike+.57*breath(t,.43,.86),1-ramp(t,.47,.79));
  thread(c,0,0,0,-6,0,-12,brass,4);
  panel(c,[-9,-17,8,-17,8,-9,-9,-9],'#627989',pale);c.restore();
  glint(c,-4,1,14*breath(t,.37,.71),amber);
  if(cue.held)clasp(c,26,13,ramp(t,.15,.51));
  c.restore();
}

function portDelivery(c:Brush,cue:StockTurn,t:number){
  const arrive=ramp(t,0,.85);
  for(let i=0;i<3;i++){
    const x=8*sin(5*t+i),y=16+6*i;
    thread(c,x-32,y,x,y+3,x+31,y,i===1?teal:'#407085',2);
  }
  pose(c,-31*(1-arrive),-6*(1-arrive)+1.7*sin(t*6),-.14*(1-arrive)+.036*sin(5*t));
  thread(c,-16,1,-16,-23,-16,-48,copper,3.6);
  const furl=ramp(t,.57,1.15);
  pose(c,-16,-42);c.scale(1-.55*furl,1-.75*furl);c.translate(16,42);
  panel(c,[-18,-43,-18,-9,-40,-12,-30,-21],'#da9859',bone);
  panel(c,[-13,-43,9,-34,21,-10,-12,-6],'#fae4b8',copper);
  panel(c,[-10,-39,6,-32,14,-14,-11,-13],'#297984',teal);
  c.restore();
  newStock(c,cue,t);
  panel(c,[-37,-5,-16,0,21,0,38,-8,28,9,17,17,-20,17,-31,9],'#6e4033',brass,2);
  thread(c,-34,0,0,11,32,-1,bone,2.1);
  for(let j=-1;j<=1;j++)pearl(c,j*10,10,2,teal);
  for(const s of sides){
    const v=breath(t,.16,.94);
    thread(c,s*13,16,s*31,17-10*v,s*(29+13*v),16-7*v,silver,2);
  }
  if(cue.held)clasp(c,26,11,ramp(t,.34,.71));
  c.restore();
}

export function paintStock(c:Brush,cue:StockTurn,ms:number,quiet:boolean){
  const t=quiet?1.48:ms/1000;
  pose(c,0,0,cue.tilt*.002,ramp(ms,0,170)*(1-ramp(ms,1680,stockMs)));
  c.lineCap='round';c.lineJoin='round';wash(c,0,-11,54);
  if(cue.key==='brandt')toolChest(c,cue,t);
  else portDelivery(c,cue,t);
  c.restore();
}
