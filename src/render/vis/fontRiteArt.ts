import type { FontRite } from '../../engine/fontRite';
import { SKILL_RARITIES, type SkillRarity } from '../../engine/skills';
import { treeGraph } from '../../engine/skilltree';
import { abilityEssenceOfTier } from '../../data/essences';
import { SKILLS } from '../../data/skills';
import { SUPPORTS } from '../../data/supports';
import { drawIllustratedSkillIcon, supportIconFace } from '../skillIcons';
import {
  type Brush, arc, bone, brass, cos, glint, oval, pale, panel, pearl, pi,
  pose, ramp, sides, silver, sin, tau, thread,
} from './callingBrush';

type Merge = Extract<FontRite,{copies:number}>;
type Exchange = Extract<FontRite,{from:number}>;
type Refund = Extract<FontRite,{nodes:string[]}>;
const ink='#100c1a',stone='#4a4056',rim='#9984a9',iris='#c499ff',violet='#9149c7',gold='#ffce6e';
const pulse=(t:number,start:number,end:number)=>sin(pi*ramp(t,start,end));

// The field Font's chiselled rim, six cuts and violet petal fire, seen
// in profile. Everything enters or leaves through the same well.
function basin(c:Brush,t:number,heat:number) {
  const rise=ramp(t,0,.29);
  pose(c,0,24-7*rise,0,rise);
  c.scale(.69+.31*rise,.72+.28*rise);
  panel(c,[-33,0,-25,10,-12,14,-16,19,16,19,12,14,25,10,33,0],stone,rim,1.5);
  for(const s of sides){
    thread(c,s*25,3,s*20,11,s*7,13,ink,2);
    thread(c,s*13,17,s*7,17,0,17,brass,2);
  }
  oval(c,0,0,34,10,rim);oval(c,0,-1,31,8,stone);oval(c,0,-1,26,6,ink);
  for(let j=0;j<6;j++){
    const a=(j+.5)*pi/3;
    thread(c,26*cos(a),-1+6*sin(a),28*cos(a),-1+7*sin(a),32*cos(a),-1+8*sin(a),iris,1.8);
  }
  oval(c,0,-1,20+4*heat,3.8,violet);
  for(let i=-3;i<=3;i++){
    const x=i*5,h=(1-Math.abs(i)/4)*(10+24*heat)+3*sin(t*10+i);
    c.beginPath();c.moveTo(x-5,-1);
    c.quadraticCurveTo(x+1,-h*.5,x+4*sin(7*t+i),-h);
    c.quadraticCurveTo(x+6,-h*.42,x+5,-1);
    c.fillStyle=i%2?violet:iris;c.fill();
  }
  arc(c,0,-1,23,4,0,pi,pale,1.3);
  pearl(c,0,9,4,iris);
  c.restore();
}

function face(c:Brush,skill:string,rarity:SkillRarity|undefined,size:number){
  const def=SKILLS[skill],col=rarity?SKILL_RARITIES[rarity].color:def.color;
  pose(c,0,0);
  c.scale(size/36,size/36);
  const rim=[-16,-20,16,-20,20,-16,20,16,16,20,-16,20,-20,16,-20,-16];
  panel(c,rim,ink,col,2.5);
  drawIllustratedSkillIcon(c,def,-18,-18,36,false,2);
  for(const s of sides){
    thread(c,12*s,-20,21*s,-21,20*s,-12,bone,1.4);
    thread(c,12*s,20,21*s,21,20*s,12,bone,1.4);
  }
  c.restore();
}

function inscription(c:Brush,id:string,x:number,y:number,scale:number){
  const def=SUPPORTS[id];
  if(!def)return;
  pose(c,x,y);c.scale(scale,scale);
  panel(c,[0,-14,14,0,0,14,-14,0],ink,def.color??silver,2);
  drawIllustratedSkillIcon(c,supportIconFace(def),-8,-8,16,false,2);
  c.restore();
}

// Donor inscriptions peel away independently of the formation. A retained
// socket stays physically pinned to the keeper throughout the rite.
function cargo(c:Brush,cue:Merge,t:number){
  const n=Math.min(6,cue.returned.length);
  for(let i=0;i<n;i++){
    const side=i%2?1:-1,y=Math.floor(i/2)*21;
    const u=ramp(t,.28+i*.034,.99+i*.034);
    const x=side*(20+35*u),h=7-34*sin(pi*u)+u*(y-38);
    pose(c,0,0,0,ramp(u,0,.22)*(1-ramp(t,1.36,1.74)));
    thread(c,side*16,5,x*.8,h+10,x,h,'#b98edf91',1.5);
    inscription(c,cue.returned[i],x,h,.56+.28*u);
    c.restore();
  }
}

function reforge(c:Brush,cue:Merge,t:number){
  const n=Math.min(cue.copies,8),pour=ramp(t,.33,.92),rise=ramp(t,.83,1.36);
  const col=SKILL_RARITIES[cue.result].color;
  basin(c,t,pulse(t,.46,1.41));
  // A fan of actual copies closes, spirals down, then releases a single
  // intact portrait with the resulting rarity and its new socket count.
  for(let i=0;i<n;i++){
    const q=(i-(n-1)*.5)/Math.max(1,(n-1)*.5);
    const a=q*1.1, r=(1-pour)*Math.min(54,27+5*n);
    const x=r*sin(a+.18*sin(pi*pour));
    const y=6-(1-pour)*(11+30*cos(a));
    pose(c,x,y,a*.53+pour*.48,ramp(t,i*.022,.27+i*.022)*(1-ramp(t,.71,.94)));
    face(c,cue.skill,cue.source,(n>4?20:24)*(1-.68*pour));
    c.restore();
  }
  glint(c,0,4,21*pulse(t,.72,1.11),col);
  pose(c,0,6-24*rise,0,ramp(t,.79,1.04));
  face(c,cue.skill,cue.result,13+25*rise);
  const count=SKILL_RARITIES[cue.result].sockets;
  for(let i=0;i<count;i++){
    const x=(i-(count-1)*.5)*9;
    pose(c,x,22,0,ramp(t,1.04+i*.055,1.25+i*.055));
    oval(c,0,0,4.4,4.4,col);oval(c,0,0,2.8,2.8,ink);
    glint(c,0,0,5*pulse(t,1.14+i*.055,1.46+i*.055));c.restore();
  }
  glint(c,19,-19,10*pulse(t,1.17,1.65));
  c.restore();
  cargo(c,cue,t);
}

function empower(c:Brush,cue:Merge,t:number){
  const join=ramp(t,.24,.86),crown=ramp(t,.78,1.28);
  const x=-20*(1-join),y=-13-3*crown;
  basin(c,t,pulse(t,.48,1.4));
  for(let i=1;i<Math.min(cue.copies,7);i++){
    const off=cue.copies===2?0:(i-cue.copies/2)*.52;
    pose(c,(1-join)*26*cos(off),y+(1-join)*27*sin(off)-14*sin(join*pi),.24-join*.68,1-ramp(t,.63,.86));
    face(c,cue.skill,cue.source,23-12*join);
    c.restore();
  }
  pose(c,x,y);
  face(c,cue.skill,cue.result,32+3*crown+4*pulse(t,.65,1.08));
  const n=Math.min(cue.held.length,5),step=n>3?14:18;
  for(let i=0;i<n;i++)inscription(c,cue.held[i],(i-(n-1)*.5)*step,18,n>3 ? .45 : .58);
  glint(c,16,-9,13*pulse(t,.56,1));
  pose(c,0,-20,0,crown);c.scale(1,.2+.8*crown);
  panel(c,[-19,-13,-9,-7,0,-19,9,-7,19,-13,16,2,-16,2],brass,gold,1.7);
  for(const s of sides)thread(c,s*15,-6,s*13,1,s*6,-5,ink,1.6);
  pearl(c,0,-9,3.7,iris);glint(c,0,-17,7*pulse(t,1.1,1.6));
  c.restore();c.restore();
  // Seat the rank stones in one dark gold-edged setting. The Font's
  // own amethyst must never look like one more rank. For unbounded
  // ranks use an ascending crest instead of a misleading capped count.
  const count=cue.rank<=10 ? cue.rank : 0;
  const span=count ? 6+4.6*(count-1) : 13;
  const seat=ramp(t,.83,1.12);
  pose(c,0,31-5*seat,0,seat);
  panel(c,[-span-4,0,-span,-6,span,-6,span+4,0,span,6,-span,6],ink,brass,1.5);
  for(let i=0;i<count;i++){
    const u=ramp(t,.91+.027*i,1.17+.027*i);
    pose(c,(i-(count-1)/2)*9.2,4*(1-u),0,u);
    pearl(c,0,0,3.1,gold);
    glint(c,0,-1,6*pulse(u,.45,1));
    c.restore();
  }
  if(!count){
    for(const s of sides)thread(c,s*11,3,s*7,3,s*4,-2,gold,1.5);
    glint(c,0,0,4+2*crown,gold);
  }
  c.restore();
  cargo(c,cue,t);
}

// Cut, core and ray count echo the wallet's hollow diamond, nested
// diamond, four facets and star. Tier colours follow the live definitions.
function crystal(c:Brush,tier:number,r:number,spin:number){
  const col=abilityEssenceOfTier(tier).color;
  pose(c,0,0,spin);c.scale(r/15,r/15);
  if(tier>=4){
    for(let i=0;i<8;i++){
      c.rotate(tau/8);
      panel(c,[-4,-7,0,-20,4,-7],col,gold,1.1);
    }
    pearl(c,0,0,9,col);glint(c,0,0,8);c.restore();return;
  }
  panel(c,[-14,0,0,-17,14,0,0,17],ink,col,2);
  if(tier===1){
    panel(c,[-14,0,0,-17,0,-10,-8,0],silver,pale,.9);
    panel(c,[14,0,0,17,0,10,8,0],col);
  }else if(tier===2){
    panel(c,[-10,0,0,-12,10,0,0,12],col,silver);
    panel(c,[-9,0,0,-11,0,0,0,11],silver,col,.6);
    glint(c,-2,-4,5);
  }else{
    for(let j=0;j<4;j++){
      c.rotate(pi/2);
      panel(c,[-5,-7,0,-14,5,-7,0,-1],col,bone,.7);
    }
    glint(c,0,0,5);
  }
  c.restore();
}

function exchange(c:Brush,cue:Exchange,t:number){
  const up=cue.kind==='up',burn=pulse(t,.28,1.21);
  basin(c,t,burn);
  const n=Math.min(8,cue.paid),m=Math.min(8,cue.gain);
  // Refining draws the low stones inward along three streams. A break
  // cuts one high stone down its seam and fans the pieces back out.
  if(up){
    for(let j=0;j<n;j++){
      const u=ramp(t,.2+j*.04,.82+j*.04),q=(j-(n-1)/2)/Math.max(1,(n-1)/2);
      const x=q*44,y=-40+14*Math.abs(q);
      pose(c,0,0,0,1-ramp(t,.72,1.02));
      thread(c,x,y,x*.86,6,0,11,violet,2);
      pose(c,x*(1-u*u),y*(1-u)+u*10,0,1-ramp(u,.73,1));
      crystal(c,cue.from,11-4*u,.34*sin(pi*u)*q);c.restore();c.restore();
    }
  }else{
    const fracture=ramp(t,.32,.76);
    pose(c,0,-20+11*fracture,0,1-ramp(t,.54,.76));
    for(const s of sides){
      pose(c,s*10*fracture,0,s*.24*fracture);
      c.beginPath();c.moveTo(0,-27);c.lineTo(-4,-3);c.lineTo(4,0);c.lineTo(0,28);
      c.lineTo(28*s,28);c.lineTo(28*s,-27);c.closePath();c.clip();
      crystal(c,cue.from,19,0);c.restore();
    }
    thread(c,0,-26,-2,0,0,22,iris,3*fracture+.01);c.restore();
  }
  glint(c,0,up?4:-8,21*pulse(t,up ? .61:.4,up?1.12:.97),iris);
  for(let j=0;j<m;j++){
    const u=ramp(t,up ? .78:.54,1.26),q=(j-(m-1)*.5)/Math.max(.5,(m-1)*.5);
    const x=q*26*u, y=up?7-32*u:-7-9*u-11*sin(pi*u);
    pose(c,x,y,0,ramp(u,0,.32));
    crystal(c,cue.to,(up?18:14)*(.64+.36*u),q*(1-u)*.63);
    glint(c,6,-11,7*pulse(t,1.05+j*.06,1.64));
    c.restore();
  }
}

function unmake(c:Brush,cue:Refund,t:number){
  const def=SKILLS[cue.skill], graph=treeGraph(def);
  const drain=ramp(t,.18,.62),a=abilityEssenceOfTier(cue.tier);
  // A cost sinks into the bowl first. The branches then run backwards.
  basin(c,t,pulse(t,.28,1.16));
  pose(c,-39+31*drain,-13+25*drain,0,1-ramp(t,.43,.72));
  crystal(c,a.tier,9,-.23*(1-drain));c.restore();
  const nodes=cue.nodes.slice(0,10),count=nodes.length;
  const col=def.color??iris;
  for(let j=0;j<count;j++){
    const index=nodes[j],node=graph?.nodes.get(index);
    const q=(j-(count-1)/2)/Math.max(1,(count-1)/2);
    const x=q*46, y=-44+Math.abs(q)*11;
    const delay=(count-j-1)*.48/count;
    const unbind=ramp(t,.42+delay,1.1+delay);
    const out=ramp(t,.96+delay,1.42+delay);
    const fork=node?.links.some(id=>nodes.includes(id));
    const branch=fork?x*.57:x*.16;
    pose(c,0,0,0,1-ramp(unbind,0,.86));
    thread(c,0,-6,branch,-27,x,y,violet,3.6);
    thread(c,0,-6,branch,-27,x,y,silver,1.1);
    c.restore();
    const dx=(j-(count-1)/2)*Math.min(13,83/count);
    const v=1-unbind;
    pose(c,v*v*x+2*v*unbind*branch+dx*out,
      v*v*y-54*v*unbind-6*unbind*unbind-35*out);
    if(node?.children.length)pearl(c,0,0,5,col);
    else panel(c,[-7,0,0,-8,7,0,0,8],col,bone);
    glint(c,0,0,4+5*pulse(unbind,.49,1));
    c.restore();
  }
  const bloom=pulse(t,.78,1.49);
  pose(c,0,-6,0,ramp(t,0,.31));face(c,cue.skill,undefined,26+6*bloom);c.restore();
  for(const s of sides){
    const u=ramp(t,.62,1.26);
    pose(c,s*(17+10*u),-7,-s*.45*u,1-u);
    arc(c,0,0,5,14,s>0?-pi/2:pi/2,s>0?pi/2:pi*1.5,brass,3);c.restore();
  }
}

export function riteDuration(cue:FontRite){
  return cue.kind==='unmake'?2060:cue.kind==='empower'?1980:1840;
}

export function paintRite(c:Brush,cue:FontRite,ms:number,quiet:boolean){
  const duration=riteDuration(cue),t=quiet?(cue.kind==='unmake'?1.83:cue.kind==='empower'?1.43:1.33):ms/1000;
  pose(c,0,0,cue.tilt*.002,ramp(ms,0,155)*(1-ramp(ms,duration-345,duration)));
  c.lineJoin='round';c.lineCap='round';
  const halo=c.createRadialGradient(0,-11,10,0,-11,57);
  halo.addColorStop(0,'#0b0816f0');halo.addColorStop(1,'#0b081600');
  c.fillStyle=halo;c.fillRect(-72,-68,144,110);
  if('from' in cue)exchange(c,cue,t);
  else if(cue.kind==='unmake')unmake(c,cue,t);
  else if(cue.kind==='empower')empower(c,cue,t);
  else reforge(c,cue,t);
  c.restore();
}
