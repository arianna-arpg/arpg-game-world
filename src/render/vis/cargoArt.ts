import { drawMemoryWisp } from './memoryWisp';
import type { CargoCue, CargoPiece } from '../../engine/cargoSignal';
import { drawGroundSymbol } from '../groundItems';
import { type Brush, arc, bone, brass, cos, dusk, glint, oval, pale, panel, pearl, pi, pose, ramp, sea, sides, silver, sin, tau, thread, wine } from './callingBrush';

export const CARGO_MS = 1580;
const ink='#1b1620', hide='#84442a', bronze='#c67b39', gold='#ffd178', red='#ff7055';
const moss='#347363', mint='#8cfad5', purple='#cb9eff';
function line(c:Brush,x:number,y:number,u:number,v:number,col:string,w=1.6){
  c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
}
function gleam(c:Brush,x:number,y:number,r:number,color:string){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color+'9b');g.addColorStop(1,color+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
function sparks(c:Brush,x:number,y:number,t:number,color:string){
  for(let i=0;i<7;i++){
    const a=(i*.149+.04)*tau;
    glint(c,x+cos(a)*(15+15*t),y+sin(a)*(9+11*t)-6*t,(i%3+2)*sin(t*pi),i%2?pale:color);
  }
}
function stone(c:Brush,x:number,y:number,r:number,col:string){
  pose(c,x,y);
  panel(c,[0,-r,r*.8,-1,0,r,-r*.82,0],col,ink,1.7);
  panel(c,[0,-r,0,1,-r*.7,0],pale,col,.7);
  line(c,0,1,r*.62,-1,bone,1);c.restore();
}
function pouch(c:Brush,col:string,open:number,kind:'rough'|'preformed'='rough'){
  const w=5+6*open;
  panel(c,[-w,-7,-w-3,-13,0,-10,w+4,-13,w,-7,13,4,10,12,3,14,-9,13,-13,5],hide,ink,2);
  oval(c,0,2,10,9,bronze);oval(c,0,-10,w+1,3*open+.5,ink);
  thread(c,-w,-7,0,-4,w,-7,col,2.7);thread(c,w,-7,w+6,-5,w+4,0,col,1.6);
  drawMemoryWisp(c,kind,0,3,8,col,open*.3);
}
function piece(c:Brush,p:CargoPiece,t:number){
  if(p.kind==='rough'||p.kind==='preformed'){pouch(c,p.kind==='rough'?purple:gold,0,p.kind);return;}
  if(p.kind==='writ'){
    pose(c,0,0,.24);
    panel(c,[-10,-12,10,-12,9,12,-10,12],bone,ink,2);
    for(const d of sides)line(c,-11,11*d,11,11*d,brass,3);
    for(let i=0;i<3;i++)line(c,-6,-6+i*4,i===2?1:6,-6+i*4,hide,1.3);
    panel(c,[3,6,11,6,13,16,8,13,4,16],wine);pearl(c,7,5,5,wine);c.restore();return;
  }
  if(p.kind==='gem'){
    drawMemoryWisp(c,'skill',0,0,13,p.trim,t);return;
  }
  pose(c,0,0);
  drawGroundSymbol(c,p.kind,14,p.trim,ink,3.6);
  // Rim light follows the native category silhouette, including rings.
  switch(p.kind){
    case 'chest':
      for(const d of sides){
        line(c,d*5,-10,d*10,-6,pale,2);
        line(c,d*5,-5,0,1,hide,1.6);
        line(c,d*6,5,0,8,hide,1.7);
      }
      stone(c,0,0,4,mint);break;
    case 'helmet':
      panel(c,[-10,-5,10,-5,8,0,1,2,0,6,-1,2,-8,0],ink,hide,.8);
      line(c,0,-10,0,3,gold,2);line(c,-6,-9,6,-9,pale,1.6);break;
    case 'boots':
      line(c,-7,7,9,7,hide,2.3);line(c,-7,-8,3,-8,pale,2);
      line(c,-6,-4,3,-2,hide,2);pearl(c,0,-3,1.7,gold);break;
    case 'gloves':
      line(c,-8,6,2,6,hide,2);line(c,-6,-8,-5,-3,hide,1.3);line(c,-2,-9,-1,-4,hide,1.3);
      stone(c,-3,0,4,silver);break;
    case 'belt':
      panel(c,[-5,-5,5,-5,5,5,-5,5],hide,gold,1.5);
      line(c,-4,0,1,0,pale,2);break;
    case 'ring':
      stone(c,0,-9,5,mint);glint(c,-3,-10,3+sin(16*t));break;
    case 'amulet':
      stone(c,0,7,6,p.trim);glint(c,3,4,3+sin(t*13));break;
  }
  if(p.unique){
    for(const d of sides){
      thread(c,d*6,13,d*20,9,d*15,-6,gold,1.8);
      glint(c,d*14,-5,3+sin(t*17));
    }
  }
  c.restore();
}
function card(c:Brush,p:CargoPiece,t:number){
  panel(c,[-16,-15,-12,-19,13,-19,16,-16,16,16,13,19,-13,19,-16,16],ink,ink,4);
  panel(c,[-16,-15,-12,-19,13,-19,16,-16,16,16,13,19,-13,19,-16,16],dusk,p.trim,1.7);
  piece(c,p,t);
}

// The pack is drawn in two layers so that goods cross its lip on the
// way in. A denied piece must never pass behind a closed buckle.
function pack(c:Brush,open:number,front:boolean,trim=gold){
  if(!front){
    arc(c,0,-10,10,7,pi,tau,ink,6);arc(c,0,-10,10,7,pi,tau,brass,2.5);
    for(const d of sides){
      pose(c,d*16,3,d*.1);
      panel(c,[-6,-5,5,-5,6,10,-6,10],hide,ink,2);
      line(c,-4,-3,5,-3,brass,2);c.restore();
    }
    panel(c,[-17,-9,-13,-14,13,-14,17,-9,16,15,-16,15],hide,ink,2.5);
    oval(c,0,-7,15,6,ink);
    if(open>.04)oval(c,0,-7,12,open*3,'#8cfad54a');
    return;
  }
  panel(c,[-17,-5,17,-5,16,14,12,17,-13,17,-17,13],hide,ink,2);
  for(const d of sides)line(c,d*11,-2,d*11,14,brass,3);
  thread(c,-14,12,0,16,14,12,brass,1);
  pose(c,0,-4*open);
  c.scale(1,1-.77*open);
  panel(c,[-18,-10,18,-10,17,-1,10,4,-10,4,-17,-1],bronze,ink,2);
  thread(c,-14,-3,0,5,14,-3,bone,1.2);
  panel(c,[-4,-9,4,-9,4,6,0,9,-4,6],hide);
  c.restore();
  pose(c,0,5-10*open,0,1-open);
  panel(c,[-6,-4,6,-4,6,4,-6,4],ink,trim,2);
  line(c,0,-3,0,1,trim,2);c.restore();
}
function stow(c:Brush,q:CargoCue,t:number){
  const part=q.action==='partial',x=part?-26:0;
  const open=ramp(t,.05,.22)-ramp(t,.49,.63);
  const done=ramp(t,.51,.66),impact=sin(pi*ramp(t,.47,.6));
  pose(c,x,11+2.6*impact);
  pack(c,open,false);
  const count=Math.min(3,q.received);
  for(let j=count-1;j>=0;j--){
    const fall=ramp(t,.17+j*.065,.45+j*.055),a=(j-(count-1)*.5)*.52;
    pose(c,(1-fall)*(a*33-7),-37+39*fall-5*sin(pi*fall),a-.23*(1-fall),1-ramp(fall,.8,1));
    c.scale(1-.47*fall,1-.47*fall);
    piece(c,q.delivered?.[j] ?? q.piece,t);
    c.restore();
  }
  pack(c,open,true);
  sparks(c,0,-5,ramp(t,.43,.81),gold);
  glint(c,2,5,6*sin(pi*done));c.restore();
  if(part&&q.refused){
    const bounce=sin(pi*ramp(t,.16,.58));
    pose(c,25-16*bounce,-6-11*bounce,.22*bounce);
    card(c,q.refused,t);c.restore();
    line(c,10,18,40,18,ink,6);line(c,10,18,40,18,red,3);
  }
}
function noRoom(c:Brush,q:CargoCue,t:number){
  const {w,h}=q.piece,grid=q.obstruction;
  const hit=ramp(t,.06,.4),recoil=ramp(t,.38,.68);
  const x=18-18*hit+(grid?30:24)*recoil;
  pose(c,-22-3*sin(pi*recoil),5);
  if(grid){
    const {used,cols,rows,left,top}=grid;
    const step=Math.min(4.8,49/cols,39/rows),u=cols*step/2,v=rows*step/2;
    // The same occupied cells as the bag. Mint shows available space,
    // scarlet marks only collisions under the approaching rectangle.
    panel(c,[-u-3,-v-3,u+3,-v-3,u+3,v+3,-u-3,v+3],ink,brass,2);
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const occupied=used[j*cols+i];
      const inside=i>=left&&i<left+w&&j>=top&&j<top+h;
      c.fillStyle=inside&&hit>.35?(occupied?red:mint):occupied?'#946849':'#234d49';
      c.fillRect(i*step-u,j*step-v,step-.7,step-.7);
    }
    pose(c,left*step-u+(1-hit)*14,top*step-v-(1-hit)*6,0,hit);
    c.strokeStyle=bone;c.lineWidth=1.2;c.strokeRect(-.5,-.5,w*step+.3,h*step+.3);
    c.restore();
  }else{
    pack(c,0,false);pack(c,0,true,red);
    line(c,-19,-2,19,-2,ink,7);line(c,-19,-2,19,-2,red,3);
  }
  c.restore();
  pose(c,x,-6-7*sin(pi*recoil),.25*(hit-recoil));
  if(q.batch)for(const d of sides){
    pose(c,d*7,1,d*.32);
    panel(c,[-13,-16,13,-16,13,16,-13,16],hide,brass);c.restore();
  }
  card(c,q.piece,t);
  const step=Math.min(7,24/w,16/h);
  pose(c,-w*step/2,21,0,hit);
  for(let i=0;i<w;i++)for(let j=0;j<h;j++){
    c.fillStyle=ink;c.fillRect(i*step-1,j*step-1,step+1,step+1);
    c.fillStyle=red;c.fillRect(i*step,j*step,step-2,step-2);
  }
  c.restore();c.restore();
  glint(c,-2,-5,7*sin(pi*ramp(t,.29,.52)),red);
}

function fan(c:Brush,q:CargoCue,t:number){
  const open=ramp(t,.02,.22),lift=ramp(t,.18,.47);
  const more=!!q.remaining,close=more?0:ramp(t,.35,.62);
  for(const d of sides){
    pose(c,d*(6+16*open)*(1-close),4+8*close,open*d*.42*(1-close),1-close);
    panel(c,[-13,-17,13,-17,13,17,-13,17],moss,ink,4);
    panel(c,[-13,-17,13,-17,13,17,-13,17],moss,gold,1.7);
    if(q.piece.kind==='gem')drawMemoryWisp(c,'skill',0,0,9,mint,t);
    else stone(c,0,0,8,mint);
    c.restore();
  }
  pose(c,0,-14*lift);
  card(c,q.piece,t);
  const press=ramp(t,.38,.55);
  pose(c,10,13+7*(1-press),0,press);
  oval(c,0,0,9,9,ink);oval(c,0,0,7.6,7.6,moss);
  line(c,-4,-1,0,3,mint,2);line(c,0,3,5,-4,mint,2);
  c.restore();c.restore();
  if(more){
    const n=Math.min(6,q.remaining!);
    for(let j=0;j<n;j++)pearl(c,10*(j-(n-1)/2),21,3.2,mint);
  }else{
    pose(c,0,14,0,close);
    panel(c,[-16,-3,16,-3,16,3,-16,3],brass,ink,1.6);
    pearl(c,0,0,4,gold);c.restore();
  }
  sparks(c,0,-12,ramp(t,.34,.72),mint);
}
function discard(c:Brush,q:CargoCue,t:number){
  const drop=ramp(t,.26,.78),wide=q.action==='dismiss',w=wide?40:25;
  oval(c,0,14,w+3,8,ink);
  pose(c,0,0);
  c.beginPath();c.rect(-56,-44,112,59);c.clip();
  for(const d of wide?[-1,1,0]:[0]){
    pose(c,d*20*(1-drop),-9+49*drop, d*.4*(1-drop)-.26*drop);
    if(d){
      panel(c,[-15,-17,15,-17,15,17,-15,17],hide,ink,3);
      panel(c,[-15,-17,15,-17,15,17,-15,17],hide,brass);
      if(q.piece.kind==='gem')drawMemoryWisp(c,'skill',0,0,8,gold,t);
      else stone(c,0,0,7,gold);
    }else card(c,q.piece,t);
    c.restore();
  }
  c.restore();
  panel(c,[-w,14,w,14,w-5,25,5,25,0,30,-5,25,5-w,25],wine,ink,2);
  line(c,-w+1,15,w-1,15,red,2);
  for(const d of sides){
    line(c,0,25,5*d,19,bone,2);
    for(let j=0;j<4;j++){
      const k=ramp(t,.26+.09*j,.65+.09*j);
      pose(c,d*(8+23*k),14-(15+j*6)*k,j+k*5,sin(pi*k));
      panel(c,[-2,-2,4,-1,1,3],j%2?brass:red);c.restore();
    }
  }
}
function merge(c:Brush,t:number,units:number){
  const u=ramp(t,.06,.23)-ramp(t,.53,.7);
  pose(c,0,11);c.scale(1.27,1.27);pouch(c,purple,u);c.restore();
  const count=Math.min(6,units);
  for(let i=0;i<count;i++){
    const stagger=.28*i/count;
    const k=ramp(t,.03+stagger,.38+stagger);
    pose(c,(i%2?1:-1)*(20+3*i)*(1-k),-18+20*k-12*sin(pi*k),.43*(1-k),1-ramp(k,.81,1));
    drawMemoryWisp(c,'rough',0,0,7,purple,t);c.restore();
  }
  sparks(c,0,0,ramp(t,.45,.81),purple);
}
function guard(c:Brush,q:CargoCue,t:number){
  const strike=ramp(t,.07,.36),stop=sin(pi*ramp(t,.28,.45)),back=ramp(t,.37,.74);
  const col=q.piece.kind==='preformed'?gold:purple;
  if(q.action==='protect'){
    for(const d of sides){
      pose(c,0,0,d*.42*(1-strike));
      arc(c,0,3,20,18,d<0?pi/2:-pi/2,d<0?pi*1.5:pi/2,col,2);
      c.restore();
    }
    pose(c,0,5);pouch(c,col,1-strike,q.piece.kind==='preformed'?'preformed':'rough');c.restore();
    drawMemoryWisp(c,q.piece.kind==='preformed'?'preformed':'rough',0,-22+22*strike,8,col,t);
    glint(c,0,-4,7*stop);return;
  }
  if(q.action==='return'){
    // The seal stays intact as its delivery route turns back.
    pose(c,0,5,.12*(1-strike));
    panel(c,[-20,-12,20,-12,20,12,-20,12],bone,ink,2.4);
    panel(c,[-20,-12,20,-12,0,3],gold,hide);
    pearl(c,0,0,6,wine);c.restore();
    pose(c,-3*back,-11,0,strike);
    thread(c,21,5,22,-20,-15,-11,ink,6);
    thread(c,21,5,22,-20,-15,-11,gold,3);
    panel(c,[-11,-18,-23,-9,-10,-5],gold);c.restore();return;
  }
  if(q.action==='host'){
    // The relic cannot leave its own vault. Draw a hinged pair of gates.
    stone(c,0,1,14,sea);
    for(const d of sides){
      pose(c,d*(14+10*(1-strike)),0);
      panel(c,[-4,-9,4,-9,4,17,-4,17],silver,ink,2);
      line(c,-5,17,5,17,brass,3);c.restore();
    }
    panel(c,[-25,-8,0,-26,25,-8],ink,gold,2);
    pearl(c,0,-15,4,sea);
    line(c,-17,6,17,6,ink,7);line(c,-17,6,17,6,red,3);return;
  }
  // Stop the incoming tool or coin at a closed shackle. Let the
  // underlying item and the permanent lock pip stay visible.
  pose(c,0,7+stop);
  arc(c,0,-6,9,11,pi,tau,ink,7);
  arc(c,0,-6,9,11,pi,tau,gold,3.6);
  panel(c,[-14,-6,14,-6,14,9,9,14,-9,14,-14,9],hide,ink,2.5);
  panel(c,[-12,-5,12,-5,12,7,8,12,-8,12,-12,7],brass,gold);
  oval(c,0,1,3.6,3.6,ink);line(c,0,2,0,7,ink,3);
  c.restore();
  if(q.lane==='sell'){
    pose(c,24-21*strike+23*back,-25+8*strike-6*back,.55*back);
    oval(c,0,0,10,10,ink);oval(c,0,0,8.5,8.5,brass);
    arc(c,0,0,7,7,0,tau,gold,1.6);stone(c,0,0,4,gold);c.restore();
    line(c,-10,-14,14,-14,red,2.4);
  }else{
    pose(c,-15+16*strike-11*back,-32+14*strike-10*back,-.56+.62*strike-.54*back);
    line(c,0,0,26,-3,ink,7);line(c,0,0,26,-3,hide,4);
    panel(c,[-6,-10,5,-10,8,-6,8,7,-9,7,-9,-6],silver,ink,2);
    line(c,-7,4,6,4,bone,2);c.restore();
  }
  glint(c,0,-12,7*stop);sparks(c,0,-14,ramp(t,.32,.61),gold);
}

export function paintCargo(c:Brush,q:CargoCue,ms:number,quiet:boolean){
  const age=ms/CARGO_MS,enter=ramp(age,0,.115),leave=ramp(age,.76,1);
  // With motion reduced show the meaningful instant, before a rejected
  // item retreats or a discarded one disappears into the chute.
  const still=q.action==='discard'||q.action==='dismiss' ? .37 : q.action==='take'||q.action==='sweep'||q.action==='partial' ? .31 : .56;
  const t=quiet?still:age;
  pose(c,0,-6+(quiet?0:5*(1-enter)-4*leave),0,enter*(1-leave));
  c.lineJoin=c.lineCap='round';
  const k=(quiet?1:.86+.14*enter-.1*leave)*(q.batch ? .78 : 1);c.scale(k,k);
  gleam(c,0,0,39,ink);
  switch(q.action){
    case 'take':case 'partial':case 'sweep':stow(c,q,t);break;
    case 'merge':merge(c,t,q.piece.units??1);break;
    case 'choose':fan(c,q,t);break;
    case 'discard':case 'dismiss':discard(c,q,t);break;
    case 'blocked':noRoom(c,q,t);break;
    default:guard(c,q,t);
  }
  c.restore();
}
