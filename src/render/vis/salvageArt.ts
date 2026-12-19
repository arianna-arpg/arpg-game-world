import { ESSENCE_IDS, ESSENCES, type EssenceId } from '../../data/essences';
import { SKILLS } from '../../data/skills';
import { MEMORY_KINDS } from '../../engine/memories';
import { SKILL_RARITIES } from '../../engine/skills';
import type { SalvageReceipt } from '../../engine/salvageReceipt';
import { drawIllustratedSkillIcon } from '../skillIcons';
import { illuminate } from './studyCarvings';
import {
  type Brush, arc, bone, brass, cos, dusk, glint, oval, pale, panel, pearl, pi,
  pose, ramp, sea, sides, silver, sin, tau, thread,
} from './callingBrush';

type Take<K extends SalvageReceipt['type']> = Extract<SalvageReceipt,{type:K}>;
const gold='#ffd36d', iron='#4a5567', shadow='#131320', leather='#7c4431';
const bloom=(t:number,a:number,b:number)=>sin(pi*ramp(t,a,b));

// The hammer comes down edge-first. The wheel winds in the opposite
// direction, taking the scrap down between its spokes.
function tool(c:Brush,bench:boolean,t:number) {
  const u=ramp(t,.18,.57),out=ramp(t,.64,1.04);
  if (bench) {
    pose(c,4,-32+u*32-out*18,-.84*(1-u)-.25*out,1-out);
    panel(c,[0,-4,36,-3,39,2,38,5,0,4],leather,brass);
    for(let i=0;i<5;i++)thread(c,19+i*3,-3,18+i*3,1,17+i*3,4,dusk,1.6);
    panel(c,[-11,-16,4,-14,9,-10,8,6,12,8,12,14,-13,14,-13,8,-9,6],iron,silver);
    panel(c,[-13,8,12,8,12,14,-13,14],silver);
    panel(c,[-5,-15,1,-14,1,8,-5,8],brass);
    pearl(c,-2,-4,3,gold);
    c.restore();
  }else{
    pose(c,0,-6,.2+u*2.7+out*.4,1-out);
    oval(c,0,0,25,25,shadow);
    arc(c,0,0,23,23,0,tau,brass,4.5);arc(c,0,0,21,21,0,tau,bone,1);
    for(let i=0;i<8;i++){
      c.rotate(tau/8);
      panel(c,[-2,2,-4,-17,0,-22,3,-16,2,1],leather,brass);
      oval(c,0,-23,1.4,1.4,pale);
    }
    pearl(c,0,0,7,gold);c.restore();
  }
}

function sweep(c:Brush,cue:Take<'sweep'>,t:number){
  const key=cue.rarity==='unique'?'legendary':cue.rarity;
  const color=key?SKILL_RARITIES[key].color:sea;
  const marks=key?SKILL_RARITIES[key].sockets:0;
  const n=Math.min(cue.count,5),bench=cue.lane==='break';
  const u=ramp(t,.25,.63),fall=ramp(t,.54,.83);
  if(!bench)tool(c,false,t);
  for(let i=0;i<n;i++){
    const s=i-(n-1)*.5, x=s*(n>3?23:32);
    pose(c,x*(1-.69*u),10+7*u+12*fall-Math.abs(x)*.19,s*(.3+.5*u),1-fall);
    if(cue.cat==='item'){
      panel(c,[-7,-14,0,-7,7,-14,16,-9,17,0,11,1,9,13,-9,13,-11,1,-17,0,-16,-9],iron,color,2);
      panel(c,[-9,-7,0,-2,9,-7,6,4,0,10,-6,4],color);
      thread(c,-8,9,0,15,8,9,bone,1.6);
    }else if(cue.cat==='skill'){
      panel(c,[-13,-14,12,-14,12,14,-13,14],shadow,color,2);
      panel(c,[-14,-14,-8,-14,-8,14,-14,14],leather,brass);
      glint(c,2,0,10,color);glint(c,2,0,5);
      thread(c,-10,12,0,12,11,12,bone,2);
    }else{
      panel(c,[0,-17,15,0,0,17,-15,0],shadow,sea,2);
      for(const side of sides)thread(c,0,-11,side*18,0,0,11,silver,2);
      pearl(c,0,0,4,sea);
    }
    for(let j=0;j<marks;j++)pearl(c,(j-(marks-1)*.5)*6,-15,2.2,color);
    c.restore();
  }
  if(bench)tool(c,true,t);
  glint(c,0,11,17*bloom(t,.46,.84),bone);
}

function grain(c:Brush,id:EssenceId,r:number){
  const col=ESSENCES[id].color;
  if(id==='brilliant'){glint(c,0,0,r*1.55,col);glint(c,0,0,r*.68);return;}
  if(id==='pristine'){
    const pts=[];
    for(let i=0;i<10;i++){
      const a=i*pi/5-pi/2,d=r*(i%2 ? .68:1.48);
      pts.push(d*cos(a),d*sin(a));
    }
    panel(c,pts,col,bone);glint(c,0,0,r*.7);return;
  }
  pose(c,0,0,id==='glimmering'?pi/4:0);
  panel(c,[-r,-r,r,-r,r,r,-r,r],col,shadow,1.8);
  panel(c,[-r,-r,r,-r,-r,r],pale,pale,.3);
  thread(c,-r,r,0,0,r,-r,col,1.4);c.restore();
}

// Each actual currency has its wallet silhouette. Clusters grow sublinearly
// so a large sale never drowns out a second, scarcer kind.
function yieldArc(c:Brush,cue:SalvageReceipt,t:number){
  const kinds=ESSENCE_IDS.filter(id=>cue.paid[id]);
  kinds.forEach((id,k)=>{
    const n=kinds.length>1 ? 1 : Math.min(6,Math.ceil(Math.sqrt(cue.paid[id]!)));
    for(let i=0;i<n;i++){
      const u=ramp(t,.54+i*.034,(cue.ranks.length?1.26:1.52)+i*.034);
      if(!u||u===1)continue;
      const offset=(i-(n-1)/2)*13;
      const x=(k-(kinds.length-1)*.5)*33+offset;
      const y=9-40*u-20*sin(u*pi)+10*(i%2);
      pose(c,x*(kinds.length>1?ramp(u,0,.35):sin(u*pi*.72)),y,.28*sin(t*6+i),
        ramp(u,0,.12)*(1-ramp(u,.61,1)));
      const r=6+(i===0?2:0);
      if(i===0)glint(c,0,0,r*1.8,ESSENCES[id].color);
      grain(c,id,r);c.restore();
    }
  });
}

function pouch(c:Brush,cue:Take<'pouch'>,t:number){
  const def=MEMORY_KINDS[cue.memory],n=Math.min(7,cue.count);
  const u=ramp(t,.13,.58),gone=ramp(t,.56,.95);
  pose(c,0,5+gone*7,0,1-gone);
  const lip=6+u*10;
  panel(c,[-lip,-10,-21,4,-18,17,-9,21,10,21,19,16,21,5,lip,-10],leather,brass,2);
  for(const s of sides)thread(c,s*lip,-11,s*8,5,s*14,18,brass,2);
  oval(c,0,-12,lip+4,7,def.color);oval(c,0,-12,lip,5,shadow);
  thread(c,-17,-4,0,2,17,-4,gold,2);
  pearl(c,0,8,6,def.color);
  c.restore();
  for(let i=0;i<n;i++){
    const v=ramp(t,.08+.03*i,.67+.03*i);
    const x=sin(pi*v)*(i-(n-1)*.5)*13;
    pose(c,x,-8-32*sin(pi*v)+15*v,.35*cos(i+t*6),1-ramp(v,.72,1));
    if(def.facets){
      panel(c,[0,-11,8,0,0,10,-8,0],def.color,bone);
      panel(c,[0,-10,0,10,-6,0],brass);
    }else{
      panel(c,[-6,-4,1,-11,7,-5,6,5,-2,9,-8,2],def.color,'#d8c5ff');
      panel(c,[-6,-4,2,-2,-2,9,-8,2],'#674e95');
    }
    glint(c,1,-3,4);c.restore();
  }
}

function spent(c:Brush,cue:Take<'spark'>,t:number){
  const split=ramp(t,.39,.92);
  const def=SKILLS[cue.art],bench=cue.lane==='break';
  // Leave the face legible through the strike. Unlike a paying sale the
  // fragments arc back down, losing their colour as they hit the bench.
  if(bench){
    pose(c,0,-10,0,1-ramp(t,.55,.79));tool(c,true,t);c.restore();
  }else tool(c,false,t);
  for(const s of sides){
    pose(c,s*split*13,5+split*5,s*split*.34,1-ramp(t,.75,1.23));
    c.beginPath();c.moveTo(3,-19);c.lineTo(-3,-3);c.lineTo(3,1);c.lineTo(-4,19);
    c.lineTo(s*20,19);c.lineTo(s*20,-19);c.closePath();c.clip();
    drawIllustratedSkillIcon(c,def,-18,-18,36,false,2);
    c.globalAlpha*=split*.57;oval(c,0,0,28,28,shadow);c.restore();
    for(let i=0;i<8;i++){
      const u=ramp(t,.43+i*.031,1.19+i*.044);
      const x=s*(5+u*(i*13%34+7)),h=14+(i*19%33);
      pose(c,x,1+u*24-h*4*u*(1-u),i+s*5*u,ramp(u,0,.18)*(1-ramp(u,.81,1)));
      panel(c,[-2,-3,2,-1,1,4],u>.42?'#aba19a':def.color,dusk,.65);c.restore();
    }
  }
  pose(c,0,26,0,ramp(t,.88,1.29)*(1-ramp(t,1.41,1.7)));
  for(let i=-6;i<=6;i++){
    const h=1+5*cos(i*.78)**2;
    oval(c,i*4,-h*.42,4,h*.62,i%2?'#837675':'#5a5252',i*.13);
  }
  c.restore();
}

export const salvageMs=(cue:SalvageReceipt)=>cue.type==='sweep'&&cue.ranks.length?2110:1740;

export function paintSalvage(c:Brush,cue:SalvageReceipt,ms:number,quiet:boolean) {
  const duration=salvageMs(cue),studied=cue.ranks.length>0;
  const t=quiet ? (studied ? .89 : cue.type==='spark' ? .86 : .48) : ms/1000;
  pose(c,0,-5,0,ramp(ms,0,150)*(1-ramp(ms,duration-370,duration)));
  const halo=c.createRadialGradient(0,0,10,0,0,59);
  halo.addColorStop(0,'#0e101ce3'); halo.addColorStop(1,'#0e101c00');
  c.fillStyle=halo;c.fillRect(-62,-62,124,105);
  pose(c,0,0,cue.tilt*.004);
  if(cue.type==='spark')spent(c,cue,t);
  if(cue.type==='pouch')pouch(c,cue,t);
  if(cue.type==='sweep' && !(studied && quiet))sweep(c,cue,t);
  if((cue.type==='sweep'||cue.type==='pouch') && !(studied && quiet))yieldArc(c,cue,quiet ? .98:t);
  c.restore();
  if(studied)illuminate(c,cue.ranks,t-(cue.type==='sweep'&&!quiet ? .87:0));
  c.restore();
}
