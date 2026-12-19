import type { PanelOath } from '../../engine/panelOath';
import { CLASSES } from '../../data/classes';
import { SKILLS } from '../../data/skills';
import { treeGraph } from '../../engine/skilltree';
import { drawIllustratedSkillIcon } from '../skillIcons';
import { portraitSubjectOf, portraitTile } from './portrait';
import { VIS_CFG } from './visConfig';
import {
  type Brush, arc, bone, brass, cos, dusk, frond, glint, oval, pale, panel, pearl,
  pi, pose, ramp, sides, silver, sin, tau, thread,
} from './callingBrush';

type Spend=Extract<PanelOath,{kind:'tree'}>;
type Contract=Exclude<PanelOath,Spend>;
const ink='#0b101c',night='#182232',gold='#ffda83',wine='#9e3540',jade='#91f1d9',lilac='#c4a0ff';
const pulse=(t:number,start:number,end:number)=>sin(pi*ramp(t,start,end));
export const oathMs=(cue:PanelOath)=>cue.kind==='tree'?1740:2040;

function shade(c:Brush,y:number,r:number){
  const g=c.createRadialGradient(0,y,4,0,y,r);
  g.addColorStop(0,'#060a14fa');g.addColorStop(.53,'#080b17c7');g.addColorStop(1,'#070c1700');
  c.fillStyle=g;c.fillRect(-r,y-r,r*2,2*r);
}

// Leave a window over the actual node, its permanent count and the
// incoming path engraving. The illuminated Art rises from that socket.
function jewel(c:Brush,cue:Spend,x:number,y:number,size:number,u:number){
  const def=SKILLS[cue.skill];
  if(u<.01)return;
  pose(c,x,y,0,u);c.scale(size/16,size/16);
  panel(c,[-12,-17,12,-17,17,-12,17,12,12,17,-12,17,-17,12,-17,-12],ink,def.color,2.3);
  drawIllustratedSkillIcon(c,def,-14,-14,28,false,2);
  for(const s of sides){
    thread(c,10*s,-17,18*s,-18,17*s,-10,bone,1.6);
    thread(c,10*s,17,18*s,18,17*s,10,bone,1.6);
  }
  c.restore();
}

function lock(c:Brush,x:number,y:number,u:number){
  if(!u)return;
  pose(c,x,y,0,u);
  arc(c,0,-1-4*(1-u),5,7,pi,tau,ink,5);
  arc(c,0,-1-4*(1-u),5,7,pi,tau,bone,2.6);
  panel(c,[-7,-2,7,-2,7,6,0,10,-7,6],brass,bone,1.3);
  oval(c,0,2,1.8,2,ink);thread(c,0,2,0,4,0,6,ink,2);c.restore();
}

function fork(c:Brush,cue:Spend,t:number,col:string){
  const g=treeGraph(SKILLS[cue.skill])!,n=g.nodes.get(cue.node)!;
  const opposite=[...n.excludes].map(id=>g.nodes.get(id)).find(v=>v&&v.x!==n.x);
  // Mirror the survivor to match the chosen side in the actual tree.
  const side=opposite&&opposite.x>n.x?-1:1;
  const u=ramp(t,.02,.57),cut=ramp(t,.44,1),win=ramp(t,.31,.96);
  for(const s of sides){
    const sealed=s!==side;
    const x=s*(12+18*u),y=-9-u*(31-(sealed?18*cut:0));
    pose(c,0,0,0,u);
    thread(c,0,-7,x*.7,-12,x,y,ink,6.4);
    thread(c,0,-7,x*.7,-12,x,y,sealed?'#938693':col,3.3);
    thread(c,0,-8,x*.7,-13,x,y,sealed?'#c1aa99':bone,1.1);
    if(sealed){
      pose(c,x,y,.34*s*cut,1-cut);
      panel(c,[0,-10,8,0,0,10,-8,0],night,silver);c.restore();
      lock(c,x,y,cut);
      glint(c,x+3,y-4,6*pulse(t,.84,1.22));
    }else{
      for(const k of [-1,1]){
        pose(c,x+s*13,y+9*k,s*.32*k,win);c.scale(s*win,win);
        frond(c,14,8,-6,col,bone);c.restore();
      }
      jewel(c,cue,x,y,9+8*win,win);
      glint(c,x+10*s,y-13,9*pulse(t,.8,1.26));
    }
    c.restore();
  }
}

function ranks(c:Brush,cue:Spend,t:number,col:string){
  const u=ramp(t,.06,.57),strike=ramp(t,.49,.91),full=cue.rank===cue.cap;
  const n=Math.min(10,cue.cap),step=Math.min(12,88/n),span=(n-1)*step*.5+8;
  const y=-13;
  jewel(c,cue,0,-19-16*u,10+4*u,u);
  pose(c,0,y,0,u);
  c.scale(.2+.8*u,1);
  panel(c,[-span-4,0,-span,-6,span,-6,span+4,0,span,6,-span,6],night,full&&strike>.9?gold:brass,1.5);
  // Very large empowerment budgets use a continuous inlay. No rounding
  // up a partial allocation to a fully lit final stone.
  if(cue.cap>n){
    const w=(span-2)*2;
    c.fillStyle=ink;c.fillRect(-w/2,-3,w,6);
    c.fillStyle=full?gold:col;c.fillRect(-w/2,-3,w*(cue.rank-1+strike)/cue.cap,6);
  }else for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*step;
    oval(c,x,0,4.4,4.4,brass);oval(c,x,0,3.6,3.6,ink);
    if(i<cue.rank){
      const newStone=i===cue.rank-1;
      pose(c,x,newStone?-14*(1-strike):0,0,newStone?strike:1);
      pearl(c,0,0,3.45,full?gold:col);c.restore();
      if(newStone)glint(c,x,0,9*pulse(t,.76,1.15));
    }
  }
  c.restore();
  if(full){
    const finish=ramp(t,.74,1.22);
    for(const s of sides){
      pose(c,s*18,-25,-.63*s,finish);
      c.scale(s*finish,finish);
      for(let j=0;j<3;j++){
        pose(c,0,-8*j,-.27*j);
        frond(c,15-j*2,7,-2,brass,bone);c.restore();
      }
      c.restore();
    }
    glint(c,0,-54,8*finish,gold);
  }
}

function limb(c:Brush,cue:Spend,t:number,col:string){
  const u=ramp(t,0,.62),v=ramp(t,.31,1.07);
  thread(c,0,-6,4,-13,0,-6-19*u,ink,5);
  thread(c,0,-6,4,-13,0,-6-19*u,col,3);
  if(cue.children){
    const n=Math.min(cue.children,6);
    for(let j=0;j<n;j++){
      const a=n===1?0:(2*j/(n-1))-1,side=a<0?-1:1;
      // Fan the pair outside the painting. Even a single successor
      // emerges above its rim instead of disappearing underneath it.
      const x=(n===2?36:46)*a*v,y=-27-(26-16*Math.abs(a))*v;
      pose(c,0,0,0,v);
      thread(c,0,-22,x*.82,-17,x,y,ink,5);
      thread(c,0,-22,x*.82,-17,x,y,brass,3.1);
      thread(c,0,-23,x*.82,-18,x,y,bone,1.1);
      pose(c,x,y,-side*(1.48-.66*Math.abs(a)));c.scale(side*v,v);
      frond(c,13,11,-2,col,bone);c.restore();
      pearl(c,x,y,3.4,col);c.restore();
    }
  }else{
    // A terminal socket closes like a flower rather than suggesting
    // another reachable generation of nodes.
    for(let j=0;j<8;j++){
      pose(c,0,-31,j*pi/4+(1-v)*.63,v);
      c.translate(9,0);c.scale(.2+.8*v,v);
      frond(c,20,13,-1,col,bone);c.restore();
    }
  }
  jewel(c,cue,0,-9-22*u,8+7*u,u);
  glint(c,12,-43,8*pulse(t,.64,1.12));
}

function choice(c:Brush,cue:Spend,t:number){
  const col=SKILLS[cue.skill].color;
  pose(c,0,0,0,ramp(t,0,.25));shade(c,-29,39);c.restore();
  if(cue.closed)fork(c,cue,t,col);
  else if(cue.cap>1)ranks(c,cue,t,col);
  else limb(c,cue,t,col);
}

function writ(c:Brush,open:number){
  const w=5+29*open;
  const g=c.createLinearGradient(-w,0,w,0);
  g.addColorStop(0,'#704228');g.addColorStop(.18,bone);
  g.addColorStop(.5,'#d9b478');g.addColorStop(.82,bone);g.addColorStop(1,'#704228');
  c.fillStyle=g;c.strokeStyle=dusk;c.lineWidth=2;
  c.fillRect(-w,-45,2*w,49);c.strokeRect(-w,-45,2*w,49);
  if(w>13){
    c.strokeStyle='#a26540';c.lineWidth=1;c.strokeRect(4-w,-42,w*2-8,43);
    for(let i=0;i<6;i++){
      const x=(w-6),y=-35+i*5.6;
      thread(c,-x,y,0,y+sin(i)*3,x-2-i%3,y,'#976a44',1.4);
    }
  }
  for(const s of sides){
    pose(c,s*w,-21);
    for(const v of sides){
      pearl(c,0,v*29,2.8,brass);
      oval(c,0,v*26,5,2,dusk);oval(c,0,v*26,4,1.3,gold);
    }
    panel(c,[-4,-25,3,-25,4,24,-4,24],'#bf8950');
    thread(c,-1,-23,-2,0,-1,23,bone,3.2);
    c.restore();
  }
}

function signatory(c:Brush,cue:Contract,x:number,y:number,u:number){
  const cls=CLASSES.find(v=>v.id===cue.classId);
  if(!cls||u<=.01)return;
  pose(c,x,y,0,u);c.scale(.57+.43*u,.57+.43*u);
  if(cue.veteran)for(const s of sides){
    pose(c,s*9,7,-.36*s);
    panel(c,[-5,0,5,0,5,26,0,21,-5,26],'#693d94',lilac);
    thread(c,-2,3,-2,10,-2,19,bone,1);c.restore();
  }
  oval(c,0,0,21.6,21.6,ink);
  arc(c,0,0,19.4,19.4,0,tau,cls.color,2.3);
  arc(c,0,0,21,21,pi,1.67*pi,bone,1.1);
  const face=portraitTile(portraitSubjectOf({shape:'circle',radius:VIS_CFG.portrait.seats.classRadius,
    color:cls.color,look:cls.look}),{size:48});
  c.drawImage(face,-18,-18,36,36);
  for(const s of sides)pearl(c,20*s,0,2.2,cue.veteran?lilac:brass);
  c.restore();
}

function seal(c:Brush,u:number,split:number,veteran:boolean){
  if(u<=.01)return;
  for(const s of sides){
    pose(c,s*split*22,3+split*12,s*split*.68,u*(1-split));
    c.scale(s*u,u);
    panel(c,[0,10,6,10,11,6,10,1,12,-4,7,-9,0,-10],wine);
    arc(c,0,0,7,7,-pi/2,pi/2,'#fa8562',1.5);
    panel(c,[0,-5,4,0,0,5],veteran?gold:silver,bone,.75);
    c.restore();
  }
}

function contract(c:Brush,cue:Contract,t:number){
  const hire=cue.kind==='hire',vet=cue.veteran;
  const unfold=hire?ramp(t,0,.51):1-ramp(t,.51,1.2);
  shade(c,-15,53);
  pose(c,0,hire?0:18*(1-unfold),0,hire?1:1-ramp(t,.95,1.36));
  writ(c,unfold);c.restore();
  if(hire){
    const inset=ramp(t,.17,.71);
    signatory(c,cue,-27*(1-inset),-23-13*(1-inset),inset);
    const pay=ramp(t,.23,1);
    pose(c,53*(1-pay),3-16*(1-pay)-31*sin(pi*pay),0,ramp(t,.15,.38)*(1-ramp(t,.96,1.17)));
    c.scale(.56+.44*Math.abs(cos(tau*pay)),1);
    if(vet){
      panel(c,[0,-12,8,0,0,12,-8,0],'#ebca45',pale);
      panel(c,[0,-10,3,0,0,9,-3,0],pale,gold);
    }else{
      oval(c,0,0,9,9,dusk);oval(c,0,0,7.5,7.5,silver);
      arc(c,0,0,5,5,0,tau,night,1.4);
      glint(c,0,0,4);
    }
    c.restore();
    seal(c,ramp(t,.83,1.24),0,vet);
    glint(c,-3,0,13*pulse(t,1.02,1.5));
  }else{
    // No reverse coin trail. A released veteran goes back on the books,
    // a hired blade walks away and the spent offer stays struck.
    const out=ramp(t,.35,1.49);
    if(vet){
      pose(c,40,5,0,ramp(t,.46,1.03));
      for(const s of sides){
        pose(c,0,0);c.scale(s,1);
        panel(c,[0,6,6,3,23,5,23,19,6,17,0,20],'#533c74',lilac);
        panel(c,[0,4,6,0,20,3,20,16,6,14,0,18],bone,brass);
        for(let i=0;i<3;i++)thread(c,4,5+i*3,8,3+i*3,17,6+i*3,'#985c45',1);
        c.restore();
      }
      glint(c,0,10,10*pulse(t,1.26,1.71),jade);
      c.restore();
    }else for(let j=0;j<5;j++){
      const step=ramp(t,.49+j*.16,.76+j*.16);
      pose(c,-10+j*12,11-j*3+(j%2)*8,1.16,step);
      oval(c,0,-3,3.7,5,ink);oval(c,0,-3,2.6,4,bone);
      oval(c,0,4,2.5,2,brass);c.restore();
    }
    signatory(c,cue,(vet?40:52)*out,-23+out*6-12*sin(pi*out),1-.21*out);
    seal(c,1,ramp(t,.19,.82),vet);
  }
}

// Refusals stay on the officer's sheet. The left portrait identifies the
// offer. On the right, the missing payment, occupied slot or other oath.
function refused(c:Brush,cue:Extract<PanelOath,{kind:'refused'}>,t:number){
  const u=ramp(t,0,.42), hit=ramp(t,.18,.72), bounce=pulse(t,.6,1.12);
  const red='#ff8974',why=cue.reason;
  shade(c,-14,56);
  pose(c,0,-15,0,u);
  if(why==='gone'){
    const vanish=ramp(t,.32,1.13);
    writ(c,1-.89*vanish);
    signatory(c,cue,-6*vanish,-20,1-vanish);
    for(let i=0;i<10;i++){
      const v=ramp(t,.26+i*.042,1.45);
      pose(c,17*cos(i*3)+v*32,-2-i*2-21*v,v*4,sin(v*pi));
      panel(c,[-3,-3,4,0,2,4,-2,2],i%2?lilac:bone);c.restore();
    }
    // Snapped seal and empty wax impression outlive the portrait.
    pose(c,0,0,0,vanish);
    for(const s of sides){
      pose(c,10*s,-9,s*.25);c.scale(s,1);
      panel(c,[0,-12,10,-10,15,0,11,11,-1,12,3,4,-3,-2,4,-6],wine,red);
      arc(c,0,0,10,9,-1.26,1.23,bone,1.5);c.restore();
    }
    c.restore();
  }else{
    signatory(c,cue,-24*hit,-9,u);
    pose(c,27,-5,0,hit);
    if(why==='company'||why==='retainer'){
      // One occupied crest or a closed rank matching the actual cap.
      const count=Math.min(5,cue.cap), gap=Math.min(16,40/Math.max(1,count-1));
      for(let i=0;i<count;i++){
        const x=gap*(i-(count-1)/2),y=-5-6*hit+Math.abs(x)*.26;
        pose(c,x,y);
        oval(c,0,-9,5,6,brass);arc(c,0,-9,5,6,pi,tau,pale,1.5);
        // Helmet ridge, visor and overlapping shoulder guards.
        thread(c,-5,-9,0,-8,5,-9,ink,2.6);
        thread(c,0,-15,0,-11,0,-6,gold,1.35);
        panel(c,[-8,5,-6,-3,0,-5,6,-3,8,5],night,gold);
        thread(c,-5,-3,0,2,5,-3,silver,1.2);c.restore();
      }
      const w=count===1?14:27;
      pose(c,0,21*(1-hit)+bounce*3);
      panel(c,[-w,-6,w,-6,w,5,-w,5],wine,red,1.6);
      for(const s of sides)pearl(c,(w-4)*s,0,1.9,gold);
      thread(c,-5,0,0,0,5,0,pale,2.4);c.restore();
    }else if(why==='purse'||why==='tint'){
      const tint=why==='tint',col=cue.color??silver;
      // The wallet tips empty. A tinted contract instead shows the exact
      // cut required by the captain, slipping out of its hollow setting.
      if(tint){
        panel(c,[0,-22,16,-4,0,15,-16,-4],night,col,2.2);
        panel(c,[0,-15,10,-4,0,9,-10,-4],ink,brass);
        pose(c,10+bounce*4,-24+33*hit,hit*.28);
        panel(c,[0,-11,8,0,0,11,-8,0],col,pale);
        panel(c,[0,-9,5,0,0,9],brass);
        glint(c,-3,-3,5);c.restore();
      }else{
        pose(c,1,-13,-.6+.9*hit);
        panel(c,[-13,-10,-8,-15,7,-15,13,-10,14,-3,7,8,-7,8,-14,-3],'#713729',gold);
        for(const s of sides){
          thread(c,4*s,6,13*s,-2,8*s,-12,'#c77b3c',2.2);
          thread(c,3*s,5,16*s,1,16*s,10,brass,1.3);
          pearl(c,16*s,10,1.9,gold);
        }
        // A stitched brass stud and cords keep the silhouette legible
        // while the mouth tips downward and the last coin tumbles out.
        panel(c,[0,-11,5,-5,0,1,-5,-5],brass,pale,1);
        panel(c,[-6,6,-11,14,10,14,6,6],brass,bone);
        oval(c,0,14,10,3,ink);thread(c,-9,6,0,9,9,6,gold,2.3);c.restore();
        const drop=ramp(t,.54,1.14);
        pose(c,-3+9*drop,2+18*drop-6*bounce,drop*2.9,drop);
        oval(c,0,0,7,7,brass);oval(c,0,0,5.5,5.5,gold);
        arc(c,0,0,3.6,3.6,0,tau,'#9f6e27',1);
        glint(c,-3,3,3);c.restore();
      }
      const cross=ramp(t,.6,.94);
      pose(c,-14,6,0,cross);
      for(const s of sides){
        thread(c,-7,-7*s,0,0,7,7*s,ink,5);
        thread(c,-7,-7*s,0,0,7,7*s,red,2.9);
      }
      c.restore();
    }else{
      // A green knot joins the current company. A foreign oath pulls a
      // second pennant away and closes its clasp between the two patrons.
      const mine=why==='riding',col=mine?jade:lilac;
      pose(c,mine?0:8*hit,0,0,hit);
      thread(c,-11,-25,-11,-4,-11,16,brass,3.5);
      pearl(c,-11,-26,3,gold);
      panel(c,[-10,-22,15,-16,9,-9,14,1,-10,-3],mine?'#17635c':'#6f4083',col,1.6);
      glint(c,1,-11,6);
      c.restore();
      thread(c,-34,-8,-18,11,-11+(mine?0:8*hit),-3,ink,5);
      thread(c,-34,-8,-18,11,-11+(mine?0:8*hit),-3,col,2.5);
      if(mine){
        for(const s of sides)arc(c,-22+6*s,2,6,4,0,tau,jade,2);
      }else lock(c,-20,2,ramp(t,.55,.96));
    }
    c.restore();
  }
  c.restore();
}

export function paintOath(c:Brush,cue:PanelOath,ms:number,quiet:boolean){
  const duration=oathMs(cue),t=quiet?(cue.kind==='tree'?1.27:1.47):ms/1000;
  pose(c,0,0,cue.tilt*.0015,ramp(ms,0,154)*(1-ramp(ms,duration-310,duration)));
  c.lineJoin='round';c.lineCap='round';
  if(cue.kind==='tree')choice(c,cue,t);
  else if(cue.kind==='refused')refused(c,cue,t);
  else contract(c,cue,t);
  c.restore();
}
