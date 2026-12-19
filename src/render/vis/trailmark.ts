import type { Trailmark } from '../../world/trailmark';
import { type Brush, pi, tau, sin, cos, sides, pose, arc, pale, bone, brass, dusk, frond } from './keeperBrush';
import { panel, oval, thread } from './odysseyBrush';
import { night, red, aqua, gold, line, gleam, bead, drop, gauge, unit } from './waymarkBrush';

type Mark<K extends Trailmark['kind']> = Extract<Trailmark,{kind:K}>;
const wood='#954c30', slate='#8195af', mint='#97e49a', ice='#b5e9ff', plum='#cc92fc';

function hearth(c:Brush,m:Mark<'borough'>,t:number){
  const quiet=m.phase==='dormant',gather=m.phase==='muster',grace=m.phase==='grace';
  const bob=sin(t*4);
  if(quiet){
    for(let j=0;j<3;j++){
      const f=(t*.68+j/3)%1;
      pose(c,6+2*sin(4*f),-7-f*8,0,sin(pi*f)*.78);
      oval(c,0,0,1.2+f,1.9,ice);c.restore();
    }
    panel(c,[4,-2,4,-9,8,-9,8,-2],wood,bone);
  }
  pose(c,0,quiet?1:-3);
  panel(c,[-9,0,0,-7,9,0,9,9,-9,9],wood,bone);
  panel(c,[-13,1,0,-10,13,1,8,1,0,-5,-8,1],brass,pale);
  if(quiet){
    panel(c,[-3,9,-3,2,3,2,3,9],gold,night);
    gleam(c,0,5,2.3+.42*bob,pale);
  }else if(gather){
    pose(c,0,-4,bob*.52);
    bead(c,0,11,2.4,gold);
    panel(c,[-7,9,-4,6,-4,2,0,0,4,2,4,6,7,9],gold,night,1.5);
    line(c,-5,8,5,8,pale);c.restore();
    for(const s of sides){
      pose(c,11*s,2,s*.35,.5+.45*s*bob);line(c,0,-2,2*s,1,pale,2);c.restore();
    }
  }else{
    for(let j=-2;j<=2;j++){
      const x=j*5,y=grace?4+Math.abs(j):2+Math.abs(j);
      panel(c,[x-2,11,x-2,y,x,y-3,x+2,y,x+2,11],grace?'#756559':brass,bone,.9);
    }
    line(c,-11,7,11,7,wood,2);
    if(grace){
      for(let j=0;j<4;j++){
        const f=(t*.7+j/4)%1;
        pose(c,(j%2?1:-1)*(4+f*7),6-f*16,0,sin(pi*f));bead(c,0,0,1.8,gold);c.restore();
      }
    }else{
      // Two pitched brands above the roof distinguish the assault
      // from the embers that remain while the last raiders disperse.
      for(const s of sides){
        pose(c,11*s,-2+bob,-s*.46);
        line(c,0,-4,0,8,night,4);line(c,0,-4,0,8,red,2.5);
        drop(c,0,-5,.46+.05*sin(t*8+s),red);c.restore();
      }
    }
  }
  c.restore();
  if(!quiet){
    // One window per villager for the current scales. Modded crowds
    // above nine use a continuous ribbon, with exact numbers on inspection.
    if(m.total>9){
      line(c,-10,11,10,11,'#514343',2.7);
      if(m.alive)line(c,-10,11,20*m.alive/m.total-10,11,gold,2.7);
    }else{
      const pitch=Math.min(4.5,23/Math.max(1,m.total-1));
      for(let i=0;i<m.total;i++){
        const x=(i-(m.total-1)/2)*pitch;
        oval(c,x,11,Math.min(1.65,pitch*.35),1.65,i<m.alive?(m.alive===1?red:gold):'#5e4d4b');
      }
    }
    gauge(c,m.clock,grace?ice:gather?gold:red);
  }
}

function turnstile(c:Brush,m:Mark<'toll'>,t:number){
  const wave=sin(t*3.2);
  for(const s of sides){
    line(c,s*12,-5,s*12,6,brass,2.1);
    line(c,s*10,-7,s*13,-7,bone,2.6);
  }
  pose(c,0,-3);
  switch(m.stand){
    case 'weighbeam':
      line(c,0,-7,0,8,bone,2);
      pose(c,0,-3,wave*.21);
      line(c,-8,0,8,0,gold,2);
      for(const s of sides){
        pose(c,s*7,0,-wave*.21);line(c,0,0,0,6,brass);
        panel(c,[-4,5,4,5,2,8,-2,8],gold,pale,.9);c.restore();
      }
      c.restore();break;
    case 'thurible':
      pose(c,0,-9,wave*.3);
      for(const s of sides)line(c,0,0,6*s,9,bone);
      panel(c,[-7,9,7,9,4,14,0,17,-4,14],wood,gold,1.6);
      oval(c,0,10,5,2,red);gleam(c,0,7,2+.5*wave,gold);c.restore();break;
    case 'assay':
      panel(c,[-8,7,-5,-1,4,-3,8,5],brass,gold,1.7);
      line(c,-3,0,5,-1,pale,1.8);gleam(c,-4+wave*3,-6,3.3,pale);break;
    case 'crown':
      panel(c,[-8,-6,-4,-1,0,-9,4,-1,8,-6,6,6,-6,6],brass,gold,2);
      line(c,-6,4,6,4,pale,2);gleam(c,0,0,2+.5*wave,pale);break;
    case 'gemClaw':
      for(const s of sides)thread(c,s*6,7,s*11,-4,s*3,-6,bone,2.3);
      thread(c,0,5,-4,1,2,-6,plum,2.8);gleam(c,0,1+wave*2,2.4,pale);break;
  }
  c.restore();
  if(m.phase==='hostile'){
    pose(c,0,2,-.56);
    panel(c,[-14,-3,14,-3,14,3,-14,3],red,night,2);
    line(c,-10,-1,10,-1,bone,1);c.restore();
  }else if(m.phase==='ready'){
    line(c,-6,9,-2,13,gold,3.5);line(c,-2,13,7,6,gold,3.5);
  }else{
    arc(c,0,9+.8*wave,4,4,0,tau,bone,2);
  }
}

function lift(c:Brush,t:number){
  const u=(t*.54)%1;
  for(const s of sides){
    panel(c,[8*s,-10,13*s,-6,12*s,8,8*s,12,9*s,2,6*s,-2],slate,ice);
    line(c,5*s,-8,5*s,10,'#4e696c',1.5);
  }
  pose(c,0,-10,t*3);arc(c,0,0,4,4,0,tau,brass,2);line(c,-3,0,3,0,pale);c.restore();
  const y=-4+15*u;
  pose(c,0,y,0,Math.min(1,sin(pi*u)*2.8));
  line(c,0,-7-y,0,0,bone,1.5);
  panel(c,[-8,0,8,0,6,4,-6,4],wood,gold,1.7);
  line(c,-3,5,0,8,aqua,2.5);line(c,0,8,3,5,aqua,2.5);c.restore();
}

function spoor(c:Brush,m:Mark<'tracks'>,t:number){
  for(let i=0;i<3;i++){
    const f=(t*.57+1-i/3)%1;
    pose(c,(i%2?5:-5),9-9*i,i%2?.22:-.22,.22+.78*sin(pi*f)**.7);
    oval(c,0,1,3.6,3,brass);
    for(let j=-1;j<=1;j++)oval(c,j*3,-3+Math.abs(j),1.1,1.65,pale,j*.42);
    c.restore();
  }
  gauge(c,m.found/Math.max(1,m.total),gold);
}

function antlers(c:Brush,t:number){
  for(const s of sides){
    thread(c,0,6,10*s,3,s*(8+sin(t*3)),-8,bone,2.6);
    thread(c,7*s,0,s*4,-2,s*4,-6,bone,2);
    line(c,s*8,-3,s*11,-6,bone,1.7);
  }
}
function leaf(c:Brush,x:number,y:number,a:number,col:string){
  pose(c,x,y,a);frond(c,12,7,2,col,pale);c.restore();
}
function iceShard(c:Brush,x:number,y:number,angle:number,col:string){
  pose(c,x,y,angle);panel(c,[-3,6,-4,-3,0,-10,4,-3,3,6],col,pale);
  line(c,-1,-5,1,4,pale,1.4);c.restore();
}
function wing(c:Brush,t:number,col:string){
  pose(c,-4,6,-.25+.19*sin(6*t));
  panel(c,[-3,2,0,-12,13,-14,9,-9,12,-9,8,-4,10,-4,4,1],col,bone,1.3);
  line(c,0,-1,7,-9,pale);c.restore();
}

/** Distinct heads once the trail has been read. A running beast leans into
 *  its stride. Streaks trail the silhouette and leave the health arc free. */
function beast(c:Brush,m:Mark<'quarry'>,t:number){
  const run=m.phase==='running',bounce=run?sin(15*t):sin(3*t);
  if(run)for(let i=0;i<3;i++){
    const f=(t*2.2+i/3)%1;
    pose(c,-7-6*f,-5+i*5,0,sin(pi*f));line(c,-3,0,2,0,bone,2);c.restore();
  }
  pose(c,run?2:0,bounce*(run?1.35:.65),run?.16:0);
  switch(m.sign){
    case 'splitHoof':
      for(const s of sides)thread(c,s*4,-3,s*13,-4,s*12,-12,bone,3.8);
      panel(c,[-9,-6,0,-9,9,-6,5,7,0,10,-5,7],wood,brass,2);
      oval(c,0,6,6,4,bone);
      for(const s of sides){oval(c,2.4*s,6,1.2,1.5,night);line(c,3*s,0,6*s,-1,gold,2);}
      break;
    case 'scaleLoop':
      thread(c,-7,9,14,7,3,-5,'#338798',7);
      thread(c,-6,8,12,6,2,-4,aqua,2);
      panel(c,[-11,-4,-1,-10,6,-6,1,-1,-10,0],'#319890',aqua);
      bead(c,-3,-6,2,gold);line(c,-9,1,-12,3+bounce,red);break;
    case 'sootPad':
      panel(c,[-11,-12,-4,-7,4,-7,11,-12,8,0,0,11,-8,0],'#564456','#c3b6ca',1.8);
      for(const s of sides)line(c,6*s,-3,s*2,0,red,2.7);
      panel(c,[-4,4,4,4,0,9],night,bone,.8);break;
    case 'longDigits':
      pose(c,0,-5);antlers(c,t);c.restore();
      panel(c,[-6,-4,6,-4,3,10,-3,10],bone,pale);
      for(const s of sides)oval(c,2.6*s,0,1.45,2.5,dusk,.25*s);
      line(c,0,6,0,9,night,2);break;
    case 'downwash':
      for(const s of sides){
        pose(c,0,0);c.scale(s,1);c.rotate(.19*bounce);
        panel(c,[1,0,7,-3,14,-11,12,-3,14,-4,10,2,12,2,6,6,2,5],slate,ice,1.1);
        line(c,5,2,10,-2,pale,1.3);c.restore();
      }
      panel(c,[-5,-3,0,-7,5,-3,4,4,-4,4],ice,night,1.4);
      for(const s of sides)line(c,1*s,0,3*s,-1,night,1.6);
      panel(c,[-3,2,4,2,0,10,-1,6],gold,brass);break;
    case 'mixedSpoor':
      for(const i of [-1,1,0]){
        pose(c,i*8,i===0?-3:3+sin(4*t+i),i*.36);
        panel(c,[-6,-8,0,-5,6,-8,4,4,0,8,-4,4],i<0?'#66a975':i===0?brass:'#d55540',bone);
        for(const s of sides)oval(c,2*s,0,1,2,night);c.restore();
      }break;
    case 'ironHeel':
      panel(c,[-10,-2,-7,-9,0,-12,7,-9,10,-2,8,7,3,11,4,1,-4,1,-3,11,-8,7],slate,ice);
      line(c,0,-11,0,6,bone,2.4);line(c,-10,-3,10,-3,pale,2.1);
      for(const s of sides)line(c,3*s,1,6*s,0,aqua,2);break;
    default:spoor(c,{kind:'tracks',phase:'trail',found:0,total:1},t);
  }
  c.restore();gauge(c,m.health,run?red:gold);
}

function keepers(c:Brush,m:Mark<'keepers'>,t:number){
  const v=sin(t*3.8);
  for(const s of sides){
    const a=s>0?0:pi;
    arc(c,0,-1,15,14,a-.69,a+.69,bone,2.1);
    line(c,12*s,-1,16*s,-1,bone,2);
  }
  pose(c,0,-2+.6*v);
  switch(m.art){
    case 'foldLeaves':
      for(const s of sides)leaf(c,0,5,-pi/2+s*(.72+v*.14),mint);
      bead(c,0,-6,2.4,gold);break;
    case 'cairnStones':
      for(let j=0;j<3;j++){
        oval(c,j===2?v:0,7-j*6,10-j*2,3,slate);
        arc(c,j===2?v:0,7-j*6,9-j*2,2.7,pi,tau,ice,1.4);
      }break;
    case 'watchLantern':
      pose(c,0,-9,v*.25);
      arc(c,0,2,3,3,pi,tau,bone,1.8);
      panel(c,[-6,5,0,1,6,5,4,15,0,17,-4,15],wood,gold);
      gleam(c,0,10,4.2,pale);c.restore();break;
    case 'mootCord':
      thread(c,-10,-6,0,3,10,-6,brass,3);
      for(let j=-1;j<=1;j++)panel(c,[j*6-2,-1,j*6+2,-1,j*6+v,8-Math.abs(j)*4],bone,pale,1);
      break;
    case 'springPetals':
      arc(c,0,4,10,4,0,pi,aqua,2);
      for(let i=0;i<5;i++){const a=t*.6+i*tau/5;oval(c,5*cos(a),-2+5*sin(a),4,2,ice,a);}
      bead(c,0,-2,2.6,gold);break;
    case 'wallowReeds':
      for(let j=-1;j<=1;j++){
        const x=j*6+v,y=-8+Math.abs(j)*4;
        line(c,j*3,7,x,y,mint,2);oval(c,x,y,2.2,4,brass,.22*j);
      }
      thread(c,-10,5,0,10,10,5,aqua,2);break;
    case 'wickSnuff':
      panel(c,[-5,-1,5,-1,4,8,-4,8],slate,ice);
      drop(c,0,-6+v,.55,aqua);break;
    case 'groundedFork':
      for(const s of sides)line(c,0,4,9*s,-5+v,ice,2);
      panel(c,[3,-11,-5,0,0,1,-3,9,6,-2,1,-2],aqua,pale);break;
    default:gleam(c,0,0,7,bone);
  }
  c.restore();
  if(m.remaining===1)gleam(c,0,12,2.5+.6*v,gold);
  else{
    // An arched gold tally is five, an ivory tooth is one. Large
    // authored packs used to look identical once they filled seven teeth.
    const groups=Math.floor(m.remaining/5),units=m.remaining%5;
    const n=groups+units;
    if(n>8){
      arc(c,0,0,16,16,pi*.25,pi*.75,gold,2.6);
      gleam(c,0,14,2.4,pale);
    }else for(let i=0;i<n;i++){
      const a=pi*.5+(i-(n-1)/2)*.274;
      if(i<groups){
        arc(c,0,0,15.5,15.5,a-.052,a+.052,gold,2.8);
        oval(c,cos(a)*12,sin(a)*12,1,1,gold);
      }else line(c,cos(a)*13,sin(a)*13,cos(a)*17,sin(a)*17,pale,1.9);
    }
  }
}

/** The lintel denotes a usable entrance. Its living crest is selected by
 *  the same authored motif as the corresponding return, never by name. */
function door(c:Brush,m:Mark<'den'>,t:number){
  const v=sin(3*t),w=sin(5*t);
  arc(c,0,1,14,15,pi,2*pi,'#83654c',2.8);
  for(const s of sides){
    panel(c,[s*15,-2,s*12,-2,s*10,11,s*14,9],wood,bone,1.2);
    line(c,s*11,10,s*6,10,bone,1.8);
  }
  // Warm light under the door, not a completion tick.
  oval(c,0,13,5+1.6*v,1.3,gold);
  pose(c,0,-1+.45*v);
  switch(m.art){
    case 'seedRelease':
      for(const s of sides)leaf(c,0,3,-pi/2+s*(.67+.17*v),mint);
      bead(c,0,6,3.8,gold);break;
    case 'kennelSlack':
      pose(c,0,-9,v*.26);
      arc(c,0,2,3,4,0,tau,ice,2);arc(c,0,11,7,5,0,tau,brass,3);
      for(const s of sides)line(c,5*s,14,6*s,18,ice,2);c.restore();break;
    case 'organRest':
      for(const s of sides){
        const top=-6-3*sin(3*t+s);
        line(c,7*s,6,7*s,top,bone,3.5);oval(c,7*s,top,2.1,1.3,pale);
      }
      oval(c,0,0,6,6,pale);line(c,0,3,0,8,bone,6);
      for(const s of sides)oval(c,s*2.5,0,1.6,2.3,night,s*.33);break;
    case 'cruciblePour':
      pose(c,-2,-4,.25+.3*v);
      panel(c,[-8,-4,8,-4,5,4,-5,4],wood,'#ffa34d',1.6);
      oval(c,0,-4,8,2,gold);c.restore();
      drop(c,6,3+(t*2%1)*4,.46,red);break;
    case 'sumpDrain':
      for(const s of sides){
        thread(c,s*6,-9,s*7,-2,s*3,8,mint,3);
        bead(c,s*5,-7+(t*1.2%1)*14,1.7,pale);
      }
      for(let j=0;j<3;j++)line(c,-9,-6+j*4,9,-6+j*4,slate,2);
      break;
    case 'mawThaw':
      for(const s of sides){
        panel(c,[s*9,-7,s*2,-6,s*6,5+v],ice,pale);
        panel(c,[s*8,9,s*3,9,s*5,4+v],aqua,pale);
      }break;
    case 'hagBroom':
      pose(c,0,0,.48+.2*v);thread(c,0,4,2,-7,-2,-11,bone,2.5);
      panel(c,[-2,0,2,0,6,10,-6,10],brass,gold);
      line(c,-3,2,3,2,wood,2);line(c,0,4,-1,10,bone,1);c.restore();break;
    case 'sphinxAnswer':
      panel(c,[-10,8,0,-10,10,8],brass,gold);
      oval(c,0,1,7,3.7,pale);oval(c,v*2,1,2.6,3,night);break;
    case 'mazePass':
      pose(c,0,0,.13*v);c.beginPath();c.moveTo(-8,8);
      for(const [x,y]of [[-8,-8],[8,-8],[8,8],[-3,8],[-3,-3],[3,-3],[3,3]])c.lineTo(x,y);
      c.strokeStyle=gold;c.lineWidth=2.8;c.stroke();bead(c,3,3,2.1,pale);c.restore();break;
    case 'wyrmVent':
      for(const s of sides)thread(c,1*s,3,11*s,-1,8*s,-10,red,3);
      arc(c,0,4,5,5,t*4,t*4+5,gold,2.5);gleam(c,0,-4,3+w,pale);break;
    case 'silkCurtain':
      for(let i=0;i<4;i++)line(c,10*cos(i*pi/4),10*sin(i*pi/4),-10*cos(i*pi/4),-10*sin(i*pi/4),ice,1.35);
      arc(c,0,0,6,6,0,tau,ice,1.2);bead(c,3*v,3*v,2.6,pale);break;
    case 'roostCinders':
      wing(c,t,red);for(const s of sides)bead(c,5*s,8+sin(t*4+s),1.5,gold);break;
    case 'trenchAir':
      for(const s of sides)thread(c,0,10,s*12,6,s*8,-5,'#419cdc',3.5);
      for(let i=0;i<2;i++)bead(c,sin(t*3+i*pi)*2.5,4-13*((t*.84+i/2)%1),2.6,aqua);
      break;
    case 'kilnShards':
      panel(c,[-5,-7,5,-7,4,-3,8,1,4,9,-4,9,-8,1,-4,-3],wood,'#ff9a57',1.7);
      line(c,-6,-7,6,-7,bone,2);gleam(c,0,2,3.5+w,gold);break;
    case 'bowerOpen':
      for(const s of sides)thread(c,0,10,s*12,4,s*(6+v),-7,mint,3);
      drop(c,0,-3,.62,'#ff819d');break;
    case 'herdDust':
      for(const s of sides){
        pose(c,s*5,s*4,s*.35,.71+s*.28*w);
        arc(c,0,0,3.8,5.5,pi*.86,pi*2.14,bone,2.8);c.restore();
      }break;
    case 'glacierSplit':
      for(const s of sides)iceShard(c,s*(5+.8*v),1,s*.28,'#4eb9f1');
      break;
    case 'huntTrail':antlers(c,t);bead(c,0,7,2.4,mint);break;
    case 'ebbWrack':
      arc(c,-1,-2,7,7,-pi*.85,pi*.76,aqua,3.5);
      bead(c,4,-5+v,2.6,pale);thread(c,-9,6,-3,10,9,6+v,ice,2.8);break;
    case 'drumQuiet':
      panel(c,[-8,-1,8,-1,6,8,-6,8],wood,brass,1.6);
      oval(c,0,-1+w,8,3,bone);
      for(const s of sides)line(c,s*8,-9,s*3,-4+s*w*2,brass,2.8);break;
    case 'windlassLift':
      pose(c,0,0,t*1.6);arc(c,0,0,7,7,0,tau,brass,3);
      for(let j=0;j<3;j++){c.rotate(pi/3);line(c,-9,0,9,0,bone,1.8);}
      c.restore();bead(c,0,0,2.7,gold);
      for(const s of sides)arc(c,0,9*s,2,3,0,tau,ice,1.3);break;
    case 'geodeVein':
      for(const s of sides)iceShard(c,5*s,3,s*.49,'#a075ed');
      iceShard(c,0,-1,0,plum);gleam(c,-3,-5+v,2.4+w,pale);break;
    case 'waxFlow':
      for(const s of sides){
        pose(c,s*4.5,-4);
        panel(c,[-4,-2,0,-5,4,-2,4,2,0,5,-4,2],wood,gold,1.7);c.restore();
      }
      drop(c,0,4+(t*.85%1)*3,.5,gold);break;
    case 'larderGrass':
      for(let j=-1;j<=1;j++){
        line(c,j*5,9,j*7+v,-5,mint,1.9);
        line(c,j*5-3,4,j*5+3,-9,red,2.6);
      }break;
    case 'middenScatter':
      thread(c,-10,-6,0,4,10,-6,brass,2);
      for(const s of sides)bead(c,6*s,-3,2.5,red);
      pose(c,0,-1,v*.45);line(c,0,0,0,9,pale,3.3);
      for(const s of sides)oval(c,2*s,9,2,2,bone);c.restore();break;
    case 'watchHush':
      thread(c,-8,-6,-6,10,6,3,gold,4);
      panel(c,[-1,4,7,-3,10,6],brass,bone);
      pose(c,0,0,0,unit(.5+.5*v));arc(c,2,-2,5,6,-pi*.85,-.4,ice,1.9);c.restore();break;
    default:gleam(c,0,0,6,bone);
  }
  c.restore();
}

export function drawTrailmark(c:Brush,m:Trailmark,t:number){
  switch(m.kind){
    case 'borough':return hearth(c,m,t);
    case 'toll':return turnstile(c,m,t);
    case 'shaft':return lift(c,t);
    case 'tracks':return spoor(c,m,t);
    case 'quarry':return beast(c,m,t);
    case 'keepers':return keepers(c,m,t);
    case 'den':return door(c,m,t);
  }
}
