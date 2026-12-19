import { handRank, handRanks, type ForgeBlock, type ForgeResult } from '../../engine/forgeSignal';
import type { World } from '../../engine/world';
import { drawGroundItem } from '../groundItems';
import {
  type Brush, arc, bone, brass, cos, dusk, ember, glint, oval, pale, panel, pearl,
  pi, pose, ramp, sides, silver, sin, tau, thread, wine,
} from './callingBrush';

type Point = { x:number; y:number };
type Stroke = NonNullable<ReturnType<World['traceView']>>;
const ink='#0b1320',iron='#455771',steel='#96afbe',hot='#ff8b3e',sun='#ffda71';
const red='#ff5645',mint='#7efad7',ice='#83cdec',vellum='#f3d599';
const pulse=(t:number,a:number,b:number)=>sin(pi*ramp(t,a,b));
export const resultSeconds=1.59;

function shade(c:Brush,x:number,y:number,r:number){
  const g=c.createRadialGradient(x,y,2,x,y,r);
  g.addColorStop(0,'#080d19f2');g.addColorStop(.62,'#080e1cb2');g.addColorStop(1,'#080b1600');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}

function center(pts:Point[]){
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
  for(const p of pts){
    l=Math.min(l,p.x);r=Math.max(r,p.x);
    t=Math.min(t,p.y);b=Math.max(b,p.y);
  }
  return {x:(l+r)/2,y:(t+b)/2,top:t};
}

function line(c:Brush,pts:Point[],a:number,b:number){
  c.beginPath(); c.moveTo(pts[a].x,pts[a].y);
  for(let i=a+1;i<=b;i++)c.lineTo(pts[i].x,pts[i].y);
}
function edge(c:Brush,col:string,w:number){
  c.lineWidth=w;c.strokeStyle=col;c.stroke();
}

// The same cut stones measure the hand on the live gauge and on the
// finished piece. They describe accuracy, independent of rolled rarity.
function facets(c:Brush,accuracy:number,t:number,empty=false){
  const n=handRanks.length;
  for(let j=0;j<n;j++){
    const x=(j-(n-1)/2)*14,lit=!empty&&j<n-handRank(accuracy);
    pose(c,x,0);
    panel(c,[-6,0,0,-6,6,0,0,6],lit?sun:ink,lit?brass:iron,1.7);
    if(lit){
      panel(c,[-5,0,0,0,0,5],ember,brass,.4);
      panel(c,[0,-5,0,0,5,0],pale,bone,.6);
      glint(c,0,-2,Math.max(0,6*cos(6*t-j*1.2)),pale);
    }
    c.restore();
  }
}

function gauge(c:Brush,v:Stroke,x:number,y:number,bind:string,t:number){
  pose(c,x,y);
  const warn=v.outside||v.slipCap>0&&v.slips>=v.slipCap;
  panel(c,[-74,-10,-66,-18,66,-18,74,-10,74,5,64,13,-64,13,-74,5],ink,brass,1.6);
  pose(c,0,-6);facets(c,v.accuracy,t,!v.ink.length);c.restore();
  // The unsmelted seam shows the exact remaining fraction.
  panel(c,[-62,3,62,3,62,8,-62,8],iron,iron,.5);
  const u=-62+124*v.progress;
  if(v.progress>0){
    c.fillStyle=v.outside?red:mint;c.fillRect(-62,3,u+62,5);
    glint(c,u,5,4+1.25*sin(t*5));
  }
  pose(c,-49,-7);
  if(bind==='LMB'||bind==='RMB'){
    panel(c,[-7,-5,-4,-8,4,-8,7,-5,7,5,4,8,-4,8,-7,5],iron,steel,1);
    c.fillStyle=v.outside?red:sun;c.fillRect(bind==='LMB'?-6:1,-7,5,7);
    thread(c,-7,1,0,1,7,1,ink,2);
  }else{
    // Respect rebound actions and the player's current pad layout.
    c.fillStyle=sun;c.font='bold 12px Verdana';c.textAlign='center';c.fillText(bind,0,4,33);
  }
  c.restore();
  if(v.slipCap){
    const gap=Math.min(11,31/v.slipCap);
    for(let i=0;i<v.slipCap;i++){
      const x=50+gap*(i-(v.slipCap-1)/2);
      if(i<v.slips){
        oval(c,x,-6,gap*.43,gap*.43,wine);
        thread(c,x-3,-10,x+1,-6,x-1,-2,ink,2);
      }else pearl(c,x,-6,gap*.34,steel);
    }
  }else{
    for(const s of sides)arc(c,49+s*5,-6,5,4,0,tau,steel,2);
  }
  if(warn)glint(c,65,-8,5+2*sin(t*7),red);
  c.restore();
}

/** The scored line never moves. Only the stylus, metal and gauge respond.
 * Animation takes a presentation clock because tracing freezes solo time. */
export function drawSmithLine(c:Brush,v:Stroke,bind:string,time:number,quiet:boolean){
  const pts=v.pts,at=center(pts),end=pts[v.frontier];
  const t=quiet?0:time;
  c.save();c.lineJoin=c.lineCap='round';
  line(c,pts,0,pts.length-1);
  edge(c,'#090f206e',v.band*2+3);
  edge(c,v.outside?'#a33d264d':'#cfa5593d',v.band*2);
  edge(c,ink,5);edge(c,'#b69766',1.8);
  if(v.frontier>0){
    line(c,pts,0,v.frontier);
    edge(c,'#e45d2f6b',10);edge(c,hot,5);edge(c,bone,2.1);
  }
  // Preserve deviation and pen lifts. Do not connect distant strokes.
  for(let i=1;i<v.ink.length;i++){
    const a=v.ink[i-1],b=v.ink[i];
    if(Math.hypot(b.x-a.x,b.y-a.y)>40)continue;
    c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);edge(c,b.in?mint:red,2.5);
  }
  const aim=v.ink[v.ink.length-1];
  if(v.outside&&aim){
    const a=Math.atan2(aim.y-end.y,aim.x-end.x);
    const distance=Math.hypot(aim.y-end.y,aim.x-end.x);
    const len=Math.min(88,distance);
    // A slip can lie under the gauge or far outside the guide. Keep a
    // short trail at the return point even when the pointer is off screen.
    pose(c,end.x,end.y,a);
    thread(c,8,0,len/2,0,len,0,ink,5);
    thread(c,8,0,len/2,0,len,0,wine,2.4);
    const count=Math.max(1,Math.min(3,Math.floor(len/18)));
    for(let i=0;i<count;i++){
      const q=quiet?(i+.5)/count:((t*1.23+i/count)%1);
      pose(c,12+(len-12)*(1-q),0,0,.42+.58*sin(q*pi));
      panel(c,[6,-7,-4,0,6,7,3,0],sun,ink,1.5);c.restore();
    }
    c.restore();
    const nearGauge=Math.abs(aim.x-at.x)<86&&Math.abs(aim.y-(at.top-v.band-21))<29;
    if(!nearGauge){
      pose(c,aim.x,aim.y);
      oval(c,0,0,11,11,ink);arc(c,0,0,10,10,0,tau,wine,2);
      for(const s of sides)thread(c,s*5,-5,0,0,-s*5,5,red,3.6);
      c.restore();
    }
  }
  pose(c,end.x,end.y);
  const cue=v.outside?red:sun;
  if(v.outside)arc(c,0,0,17+2*sin(t*6),17+2*sin(t*6),0,tau,sun,2.6);
  oval(c,0,0,8,8,ink);pearl(c,0,0,5,cue);
  for(const s of sides)arc(c,0,0,12,12,s*pi/2-1,s*pi/2+1,cue,2.3);
  if(!v.outside){
    pose(c,0,0,.62);
    panel(c,[-3,-7,-5,-24,5,-24,3,-7,0,0],silver,ink,1.8);
    panel(c,[-5,-27,5,-27,6,-21,-6,-21],brass);
    thread(c,-1,-7,0,-12,1,-20,pale,1);c.restore();
  }
  glint(c,0,0,6+2*sin(t*5.3));c.restore();
  gauge(c,v,at.x,at.top-v.band-21,bind,t);
  c.restore();
}

function sparks(c:Brush,t:number,n:number,range:number){
  for(let i=0;i<n;i++){
    const q=Math.min(1,Math.max(0,(t-.012*(i%4))/(.42+(i%6)*.052)));
    if(!q||q>=1)continue;
    const dir=i%2?1:-1,dx=dir*(.4+.6*cos(i*11)**2)*range,dy=36+84*sin(i*13)**2;
    pose(c,q*dx,q*(92*q-dy),dir*(q*2.7+.4),1-q*q);
    oval(c,0,0,1.6,5-i%3,i%2?sun:ember);
    oval(c,0,-2,1,2,pale);c.restore();
  }
}
function writ(c:Brush,u:number){
  const d=6+18*u;
  panel(c,[-d,-16,d,-16,d,16,-d,16],vellum,dusk,2);
  for(let i=0;i<3;i++)thread(c,3-d,i*6-8,0,i*6-7,d-3,i*6-8,brass,1.5);
  for(const s of sides){
    pose(c,d*s,0);
    panel(c,[-4,-18,4,-18,4,18,-4,18],bone,brass,2);
    oval(c,0,-17,4.3,2,dusk);oval(c,0,-17,2.4,1.3,brass);c.restore();
  }
  pose(c,0,1,0,1-u);
  panel(c,[-d-5,-4,d+5,-4,d+5,4,-d-5,4],wine);
  pearl(c,0,0,6,wine);glint(c,-2,-2,3,sun);c.restore();
}
function anvil(c:Brush){
  panel(c,[-43,-3,40,-3,37,6,21,10,11,19,21,29,28,30,32,37,-32,37,-28,30,-21,29,-12,19,-19,10,-30,7],
    iron,ink,2.7);
  panel(c,[-40,0,37,0,23,7,10,13,-10,13,-24,6],steel,ink);
  panel(c,[-24,28,22,28,27,33,-27,33],brass);
  thread(c,-39,-3,0,-4,38,-3,pale,2);
}
function hammer(c:Brush,t:number){
  const strike=ramp(t,.08,.36),lift=ramp(t,.36,.7);
  pose(c,0,-18-44*(1-strike)-26*lift,-.87*(1-strike)+.5*lift,1-lift);
  panel(c,[3,-5,58,-4,58,4,3,5],'#995033',ink,2);
  panel(c,[-14,-16,10,-16,17,-10,17,13,-14,13],steel,ink,2);
  panel(c,[-12,-14,-2,-14,-2,10,-12,10],iron);
  thread(c,-15,10,0,10,17,10,sun,3);c.restore();
}

// Reheat the exact trace. A stopped stroke reverses along the player's
// reached portion. On failure the halves peel off the fracture instead.
function release(c:Brush,r:ForgeResult,t:number,x:number,y:number){
  const pts=r.path.pts,broken=r.kind==='break',back=r.kind==='cancel';
  const u=ramp(t,.04,back ? .77:broken ? .72:.49);
  if(u>=1)return;
  pose(c,x,y,0,1-u*u);
  c.scale(1-.72*u,1-.72*u);c.translate(-x,-y);
  line(c,pts,0,pts.length-1);edge(c,'#dab37127',r.path.band*2*(1-u));
  edge(c,'#99794f',1.8);
  const n=Math.floor(r.frontier*(back?1-u:1));
  if(broken){
    const part=Math.max(1,Math.ceil(n/7));
    for(let i=0;i<n;i+=part){
      const d=Math.floor(i/part);
      pose(c,(d%2?1:-1)*u*29,(u*u*64-5*u)*(1+d%3*.45));
      line(c,pts,i,Math.min(n,i+part));edge(c,wine,7);edge(c,hot,3);c.restore();
    }
  }else{
    line(c,pts,0,n);edge(c,back?brass:hot,7);edge(c,back?bone:pale,2.6);
    if(back)glint(c,pts[n].x,pts[n].y,11,sun);
  }
  c.restore();
}

function hallmark(c:Brush,r:ForgeResult,t:number){
  const rank=handRank(r.accuracy),seal=ramp(t,.35,.77);
  if(!seal)return;
  pose(c,0,-12-28*seal,0,seal);
  c.scale(.52+.48*seal,.52+.48*seal);
  const trim=[sun,silver,brass,'#b86844'][rank];
  for(const s of sides){
    pose(c,0,0);c.scale(s,1);
    if(rank===0){
      // Folded gold leaves lift from the master die.
      for(let j=0;j<5;j++){
        const a=ramp(t,.52+j*.047,.82+j*.047);
        pose(c,18,8-j*4,-a*(.15+j*.13),a);
        panel(c,[0,0,16,1,28-j,-5,17,7,4,8],trim,dusk,2);
        thread(c,3,3,14,5,22,0,brass,1.6);c.restore();
      }
    }else if(rank===1){
      arc(c,28,1,10,11,-2,2.4,trim,3);
      arc(c,29,1,5,5,-1,pi*1.6,trim,2);
    }else if(rank===2){
      panel(c,[15,-14,29,-5,29,6,15,15],iron,brass,2);
      pearl(c,25,0,3,brass);
    }else{
      thread(c,21,-8,24,-5,28,-7,hot,2);
      thread(c,27,0,23,2,25,5,ember,2);
    }
    c.restore();
  }
  oval(c,0,0,24,24,ink);arc(c,0,0,22,22,0,tau,trim,3);
  arc(c,0,0,19,19,.6,3.7,iron,1.75);
  drawGroundItem(c,r.baseId,16,trim,iron,1.8);
  if(rank===0){
    panel(c,[-13,-22,-16,-33,-6,-28,0,-38,6,-28,16,-33,13,-22],sun,dusk,2);
    pearl(c,0,-28,3,wine);
  }
  glint(c,18,-14,12*pulse(t,.72,1.14));c.restore();
  pose(c,0,17,0,seal);facets(c,r.accuracy,t);c.restore();
}

function cooling(c:Brush,t:number){
  const u=ramp(t,.05,.5);
  pose(c,0,9+15*(1-u),0,u);
  panel(c,[-35,-5,-27,24,27,24,35,-5],iron,ink,2.4);
  panel(c,[-31,5,31,5,28,12,-28,12],steel);
  oval(c,0,-5,36,10,ink);oval(c,0,-6,31,7,ice);
  for(const s of sides){
    pose(c,9*s,-10-25*(1-u),s*.32);
    panel(c,[-9,-8,-1,-17,8,-10,3,3,-6,6],wine,dusk,2);
    thread(c,0,-15,-3,-5,5,1,sun,2);c.restore();
  }
  for(let j=0;j<4;j++){
    const v=ramp(t,.28+j*.065,1.1+j*.074);
    const x=(j-1.5)*11;
    pose(c,x,-11-32*v,0,sin(pi*v));
    thread(c,-3,3,10,-9,-1,-19,ice,3+2*v);c.restore();
  }
  c.restore();
  const roll=ramp(t,.44,.86);
  pose(c,0,-33*roll,-.13,roll);writ(c,1-roll);c.restore();
}

export function drawSmithResult(c:Brush,r:ForgeResult,elapsed:number,quiet:boolean){
  const {x,y}=center(r.path.pts);
  const fade=1-ramp(elapsed,1.19,resultSeconds),t=quiet ? .93:elapsed;
  c.save();c.lineJoin=c.lineCap='round';
  if(!quiet)release(c,r,t,x,y);
  const show=ramp(elapsed,0,.21)*fade;
  pose(c,x,y,0,show);shade(c,0,-7,85);
  if(r.kind==='mint'){
    const hit=quiet?0:pulse(t,.34,.51);
    pose(c,0,8+3*hit);
    anvil(c);hammer(c,t);
    if(!quiet){glint(c,0,-5,hit*24);sparks(c,t-.34,24-5*handRank(r.accuracy),77);}
    hallmark(c,r,t);c.restore();
  }else if(r.kind==='break'){
    if(!quiet)sparks(c,t-.06,13,55);
    cooling(c,t);
  }else{
    const q=ramp(t,.26,.85);
    pose(c,0,-11+14*q,-.25+.4*q,ramp(t,.09,.4));c.scale(1.48,1.48);
    writ(c,1-q);
    glint(c,0,1,11*pulse(t,.78,1.1));c.restore();
    if(!quiet){
      pose(c,0,0,0,pulse(t,.06,1.09));
      arc(c,0,0,47,34,.3,4.9,bone,2.6);
      panel(c,[39,3,49,12,56,1],bone);c.restore();
    }
  }
  c.restore();c.restore();
}

export const blockMs=1890;
export function paintForgeBlock(c:Brush,cue:ForgeBlock,ms:number,quiet:boolean){
  const t=quiet ? .84:ms/1000;
  pose(c,0,-5,0,ramp(ms,0,150)*(1-ramp(ms,1470,blockMs)));
  c.lineCap=c.lineJoin='round';shade(c,0,0,49);
  if(cue.kind==='danger'){
    const u=ramp(t,.05,.5);
    // Teeth converge, the outside tooth points toward the pressing foe.
    for(const s of sides){
      pose(c,0,s*(26-10*u),0,u);c.scale(1,-s);
      panel(c,[-22,-6,-18,9,-8,2,0,12,8,2,18,9,22,-6,0,-12],bone,wine,2);
      c.restore();
    }
    for(const s of sides){
      pose(c,s*9,0,s*.37);oval(c,0,0,6,3,red);glint(c,0,0,3);c.restore();
    }
    pose(c,0,0,cue.bearing);
    panel(c,[27,-6,40,0,27,6,30,0],red,ink,2);c.restore();
  }else{
    const rest=cue.kind==='rest';
    const q=Math.max(0,Math.min(1,cue.remaining/cue.total));
    arc(c,0,0,31,31,0,tau,iron,4);
    arc(c,0,0,31,31,-pi/2,-pi/2+tau*q*ramp(t,0,.36),rest?ice:hot,4);
    if(rest){
      pose(c,0,0,-.14);writ(c,0);c.restore();
      for(const s of sides){
        pose(c,s*13,7-7*ramp(t,.04,.5));
        panel(c,[-6,8,-5,-8,1,-15,6,-4,4,8,0,15],ice,ink,2);
        thread(c,0,-11,-2,1,0,10,pale,1.6);c.restore();
      }
    }else{
      pose(c,0,0,.5);
      panel(c,[-8,-17,-3,-24,7,-18,8,12,0,23,-8,12],wine,ink,2);
      thread(c,-3,-13,-2,2,-1,16,sun,4);
      panel(c,[-13,-17,13,-17,13,-10,-13,-10],brass);c.restore();
      for(let i=0;i<3;i++){
        const u=quiet ? .45:((t+i*.19)%.75)/.75;
        pose(c,i*12-12,5-19*u,0,sin(pi*u));
        thread(c,0,0,8,-7,0,-13,hot,3);c.restore();
      }
    }
  }
  c.restore();
}
