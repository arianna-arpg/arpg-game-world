/** Standing thresholds, independent of the hero. All poses are a function of
 * world time, the doorway's authoring row and its opening time. */
import { type GateLook, gateLookOf, EVENT_COLOR } from '../../data/gateVisuals';
import { FRONT_TIME } from '../../data/campaignFrontArt';
import { riftworkClosure } from '../../data/riftworkArt';
import { WAKE_TIMING } from '../../data/deadwakeArt';
import { transitRing } from '../../data/transit';
import type { RealmGateView, World } from '../../engine/world';
import { type Brush, pose, sides, ramp, pi, sin, cos, frond } from './keeperBrush';
import { oval, panel, thread } from './odysseyBrush';
import { line, gleam, bead, night } from './waymarkBrush';
import { paintCampaignDevice } from './campaignStandard';
import { RIFT_MATERIALS, RIFT_WAKE_SECONDS } from '../../data/riftWake';
import { splinter, crest as faultCrest } from './riftWake';
import { drawCleftGate } from './worldTears';
import { wakeArch } from './deadwake';

type Arch = NonNullable<GateLook['arch']>;
const white='#fff4cc', gold='#efb759', ice='#a4eaff', lilac='#ddabff', ghost='#8af5cf';
const light:Record<Arch,string>={rose:'#ff773e',rime:ice,arc:'#ffe663',hunger:lilac,ossuary:ghost};

function haze(c:Brush,x:number,y:number,w:number,h:number,col:string,alpha:number){
  pose(c,x,y,0,alpha);c.scale(w,h);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,col);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function flame(c:Brush,x:number,y:number,w:number,h:number,t:number){
  pose(c,x,y);c.scale(w,h);
  const lean=.48*sin(t*4);
  c.beginPath();c.moveTo(-1,0);
  c.bezierCurveTo(-1.3,-.44,.1+lean,-.57,lean-.25,-1);
  c.bezierCurveTo(.8+lean,-.66,1.35,-.11,.78,0);
  c.fillStyle='#ff792c';c.fill();
  c.beginPath();c.moveTo(-.6,0);c.quadraticCurveTo(-.71,-.18,lean,-.63);
  c.quadraticCurveTo(.2,-.21,.58,0);c.fillStyle='#ffef99';c.fill();c.restore();
}
function petal(c:Brush,len:number,w:number){
  c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-w,-len*.5,-w,-len*.84,1,-len);
  c.bezierCurveTo(w,-len*.64,w*.8,-len*.41,0,0);
  const g=c.createLinearGradient(0,-len,0,0);
  g.addColorStop(0,'#ff8e51');g.addColorStop(.4,'#cb3840');g.addColorStop(1,'#461629');
  c.fillStyle=g;c.fill();c.strokeStyle='#3e141e';c.lineWidth=1.5;c.stroke();
  thread(c,0,-1,-w*.51,-len*.51,1,-len+2,gold,1.1);
}
function furnace(c:Brush,t:number,k:number){
  // The outer petals peel back first. Through the opening, a bed of coals.
  for(const s of sides){
    pose(c,0,0);c.scale(s,1);
    for(let j=0;j<3;j++){
      pose(c,9,13,.04+k*(.16+j*.36)+.022*sin(t*2+j));
      petal(c,57-7*j,14);c.restore();
    }
    c.restore();
  }
  oval(c,0,-5,19,24,'#481323');
  haze(c,0,6,23,37,'#ff3d14',.9);
  for(let i=-3;i<=3;i++)flame(c,i*4.6,12,4.8,k*(23+5*sin(4*t+i*4)-Math.abs(i)*3),t+i);
  for(const s of sides){
    pose(c,0,0);c.scale(s,1);
    thread(c,29,14,13,4,24,-18,'#411c2a',9);
    thread(c,27,13,13,5,23,-18,gold,1.8);
    for(let j=0;j<3;j++){
      pose(c,16+j*2,11-j*8,.86+j*.18+.18*k);petal(c,18,8);c.restore();
    }
    for(let j=0;j<3;j++){
      pose(c,0,-25,s*.05+.95*j*k);petal(c,22-j*3,8);c.restore();
    }
    c.restore();
  }
  bead(c,0,-26,4.2,gold);gleam(c,0,-26,3,white);
  oval(c,0,12,18,2.5,'#ffbe41');haze(c,0,13,27,7,'#ff7241',.88);
}
function crystal(c:Brush,x:number,y:number,w:number,h:number,a:number,col:string){
  pose(c,x,y,a);
  panel(c,[-w,0,-w*.88,-h*.72,0,-h,w,-h*.71,w*.73,-2,0,2],'#316099',col,1);
  panel(c,[-w*.88,-h*.72,0,-h,0,-h*.27],col,'#f4ffff',.7);
  panel(c,[0,-h,w,-h*.71,0,-h*.43],'#91a8fa',col,.7);
  line(c,0,-h*.4,-w,0,col,.8);c.restore();
}
function stillness(c:Brush,t:number,k:number){
  for(const s of sides){
    pose(c,0,0);c.scale(s,1);
    for(let i=0;i<3;i++)crystal(c,22+i*3,13,6,56-i*14,-.17+i*.32,ice);
    crystal(c,1,-34,5,25,1.89,ice);
    for(let i=0;i<4;i++){
      const x=3+i*4;
      panel(c,[x-3,-33,x+2,-34,x,-27+6*(i%2)-3*k],'#709dda',ice,.9);
    }
    crystal(c,13,14,4,18,.23,ice);
    c.restore();
  }
  crystal(c,0,-30,6,21,0,ice);
  for(let i=0;i<13;i++){
    const u=(t*.4+i*.618)%1;
    pose(c,12*sin(i*9)+sin(t*2+i)*3,-25+u*38,0,sin(pi*u));
    gleam(c,0,0,i%3===1?1.8:.9,ice);c.restore();
  }
  for(let j=0;j<3;j++)oval(c,0,12+j*3,18-j*2,1.7, j===0?'#dffafe':'#608dc0');
}
export { crystal, gleam };
export function column(c:Brush,t:number,k:number,s=1){
    pose(c,0,0);c.scale(s,1);
    panel(c,[15,15,20,-23,27,-23,32,15],'#373548','#b17538',2);
    for(let i=0;i<4;i++){
      const y=5-i*7;
      panel(c,[16,y+3,17,y,30,y-3,30,y+1],'#bc7730',night);
      line(c,17,y,29,y-3,gold,1.3);
    }
    line(c,22,-18,16,-33,night,7);line(c,22,-18,16,-33,gold,3);
    bead(c,16,-33,5,gold);bead(c,16,-33,3,white);
    panel(c,[13,15,15,9,32,9,35,15],'#544456',gold);
    haze(c,16,-33,14,14,'#fcda52',.8);
    c.restore();
  }
function span(c:Brush,t:number,k:number){
  for(const s of sides)column(c,t,k,s);
  // Coherent, smoothly wandering arcs rather than frame-random sparks.
  for(let j=0;j<2;j++){
    pose(c,0,0,0,(j===0?1:.55)*ramp(k,.3,.75));
    c.beginPath();c.moveTo(-16,-33);
    for(let i=1;i<8;i++){
      const a=i/8,w=sin(a*pi);
      c.lineTo(-16+4*i+sin(i*7+t*5)*2*w,-33+w*((j?11:-8)+sin(i*4+7*t+j)*5));
    }
    c.lineTo(16,-33);
    c.strokeStyle='#e98937';c.lineWidth=3.5;c.stroke();c.strokeStyle='#ffffc5';c.lineWidth=1.45;c.stroke();
    c.restore();
  }
  for(let i=0;i<5;i++){
    const f=(.6*t+i*.21)%1;
    pose(c,12*sin(i*8),12-f*34,0,sin(pi*f));line(c,0,0,1,-4,white,1.4);c.restore();
  }
}
function hunger(c:Brush,t:number,k:number){
  oval(c,0,-6,23,26,'#0f0718');
  for(let j=0;j<3;j++){
    const f=(.41*t+j/3)%1;
    pose(c,0,-5,f*2,.48*sin(pi*f));c.scale(1-f,1-f);
    for(const s of sides)thread(c,s*23,0,0,s*30,-s*14,0,'#d278ff',3);
    c.restore();
  }
  for(const s of sides){
    pose(c,0,0);c.scale(s,1);
    // A pair of tapering tendrils draw back into the opening with each breath.
    const sway=sin(2.6*t+s*.54);
    for(let j=0;j<2;j++){
      pose(c,22,11-j*17,-.67*j+.12*sway);
      const x=10+4*k+2*sway;
      c.beginPath();c.moveTo(-5,3);c.bezierCurveTo(x,7,x+13,-13,x,-19-3*sway);
      c.bezierCurveTo(x+6,-9,x-5,-3,-2,-8);c.closePath();
      c.fillStyle='#532457';c.fill();c.strokeStyle='#27142e';c.lineWidth=1.2;c.stroke();
      thread(c,0,0,x+4,3,x+2,-12,'#cf82dc',1.4);c.restore();
    }
    thread(c,0,-32,39,-39,23,11,'#371735',13);
    thread(c,0,-32,39,-39,23,11,'#87447f',7);
    for(let j=0;j<6;j++){
      const a=(j+.5)*.286;
      pose(c,26*sin(a),-8-25*cos(a),-a+.02*sin(t*3+j));
      const h=4+(j%3===0?8:3)*k;
      panel(c,[-4,0,0,h,3.5,0,0,-3],'#f7d8c7','#462439',1);
      line(c,0,h-2,1,0,'#c590aa',.9);c.restore();
    }
    thread(c,9,12,21,17,32,6,'#ac63b1',2);
    panel(c,[23,14,14,10,11,-3,8,9,12,15],'#e9d7ec','#5d376b');c.restore();
  }
}
function skull(c:Brush,x:number,y:number,size:number){
  pose(c,x,y);c.scale(size,size);
  panel(c,[-7,-5,-3,-8,3,-8,7,-5,8,1,5,4,4,8,-4,8,-5,4,-8,1],'#decfa9','#362f3a',1.4);
  for(const s of sides){
    oval(c,s*3.5,0,2.6,2.9,'#2c2934',s*.32);oval(c,s*3.5,.3,1.3,1.3,ghost);
    line(c,s*1.6,6,s*1.6,8,'#564342',1);
  }
  panel(c,[-1.3,4,0,2,1.3,4],'#4a3b36',night,.5);c.restore();
}
function ossuary(c:Brush,t:number,age:number){
  const f=age/WAKE_TIMING.gateOpen,k=ramp(f,.06,.82);
  for(let j=0;j<5;j++){
    const w=11+j*4,y=-4+j*4;
    panel(c,[-w,y,w,y,w+2,y+4,-w-2,y+4],'#49495a',night);
    line(c,-w,y,w,y,'#aca897',1.1);
  }
  for(const s of sides){
    pose(c,0,0);c.scale(s,1);
    for(let i=0;i<4;i++){
      const x=20+i*5;
      thread(c,x,14,x-6,8-19*k,5+i*6,3-25*k,'#31202b',6);
      thread(c,x,14,x-6,8-19*k,5+i*6,3-25*k,'#c7b897',3);
    }
    for(let i=0;i<2;i++){
      const x=30+i*6,y=4+i*5;
      line(c,x,12,x,y,'#e2bc85',4);flame(c,x,y,2,6+sin(4*t+i),t+i);haze(c,x,y,9,9,gold,.5);
    }
    c.restore();
  }
  // Continue the exact vertebrae laid down by the existing wake opening.
  pose(c,0,0,0,ramp(f,.72,1));wakeArch(c,44,k);c.restore();
  skull(c,0,3-32*k,1.05+.29*k);
  for(let i=0;i<4;i++){
    const u=(t*.28+i*.25)%1;
    pose(c,sin(i*8+t)*10,9-26*u,0,.7*sin(pi*u));haze(c,0,0,8,14,ghost,.8);
    thread(c,0,6,sin(i+t)*4,1,0,-6,ghost,1.6);c.restore();
  }
}
export function drawLiminalArch(c:Brush,g:RealmGateView,arch:Arch,radius:number,tint:string,time:number,quiet:boolean){
  const age=g.openedAt===undefined?10:Math.max(0,time-g.openedAt);
  const k=ramp(age,0,arch==='ossuary'?1.1:.78);
  if(k===0)return;
  const col=light[arch],t=quiet ? .37 : time;
  pose(c,g.pos.x,g.pos.y,0,ramp(age,0,.31));
  const s=radius/(arch==='ossuary'?44:38);
  c.scale(s,s);c.lineCap='round';c.lineJoin='round';
  oval(c,0,14,39,9,'rgba(12,8,14,.65)');
  haze(c,0,-4,62,61,tint,.35);
  if(!quiet && arch!=='ossuary'){c.translate(0,12*(1-k));c.scale(.55+.45*k,.24+.76*k);}
  const lift=arch==='ossuary'?ramp(age/WAKE_TIMING.gateOpen,.06,.82):1;
  oval(c,0,9-15*lift,24,5+24*lift,night);
  haze(c,0,3,26,37,col,.47+.05*sin(t*3));
  switch(arch){
    case 'rose':furnace(c,t,k);break;
    case 'rime':stillness(c,t,k);break;
    case 'arc':span(c,t,k);break;
    case 'hunger':hunger(c,t,k);break;
    case 'ossuary':ossuary(c,t,age);break;
  }
  haze(c,0,15,37,8,col,.47);c.restore();
}

// The raised mineral banks are the last pose of the actual opening.
// On a return visit the gate is already open. Never replay the eruption.
function material(variant:string){
  return RIFT_MATERIALS[variant as keyof typeof RIFT_MATERIALS]??RIFT_MATERIALS.abyssal;
}
export function drawLiminalSeam(c:Brush,g:RealmGateView,tint:string,r:number,time:number,quiet:boolean){
  const age=g.openedAt===undefined?10:Math.max(0,time-g.openedAt);
  const f=age/RIFT_WAKE_SECONDS.faultGate,k=ramp(f,0,.5);
  if(!k)return;
  const t=quiet?0:time;
  c.save();c.globalAlpha*=ramp(age,0,.32);
  drawCleftGate(c,g.pos,r*(quiet?1:.24+.76*k),gateLookOf(g.kind).core,tint,t);
  // Crossfade from the transient crest into the persistent one.
  if(f>.68&&g.variant){
    pose(c,g.pos.x,g.pos.y,0,ramp(f,.68,1));
    const m=material(g.variant);
    c.scale(r/36,r/36);c.lineJoin=c.lineCap='round';
    faultCrest(c,m,1,true);
    for(const s of sides)haze(c,17*s,-14,10,23,m.vein,.23+.11*sin(3*t));
    c.restore();
  }
  c.restore();
}

// Keep the destination visible while the player is still deciding whether to enter.
// The interior follows the native hinges or breach, never the dwell clock.
export function drawLiminalInterior(c:Brush,g:RealmGateView,r:number,col:string,time:number,quiet:boolean){
  const age=g.openedAt===undefined?10:Math.max(0,time-g.openedAt);
  const t=quiet?1:time,form=g.riftForm;
  const campaign=age/FRONT_TIME.gate;
  const open=g.crest?ramp(campaign,.22,.72):1-ramp(riftworkClosure(time,g.openedAt),.02,.81);
  if(open<.01)return;
  pose(c,g.pos.x,g.pos.y,0,ramp(open,.06,.73));
  c.scale(r/34,r/34);c.lineCap=c.lineJoin='round';
  if(g.crest){
    // A narrow flight of steps leads through the space between the doors.
    // Clip the light to the exposed stone as the leaves swing apart.
    pose(c,0,0);c.scale(open,1);
    const glow=c.createLinearGradient(0,18,0,-19);
    glow.addColorStop(0,'#181820');glow.addColorStop(1,col);
    c.globalAlpha*=.8;c.fillStyle=glow;
    c.beginPath();c.moveTo(-16,18);c.lineTo(-4,-14);c.lineTo(4,-14);c.lineTo(16,18);c.fill();
    for(let i=0;i<5;i++){
      const y=17-i*6+i*i*.4,w=15-i*2.1;
      line(c,-w,y,w,y,night,2.3);
      line(c,-w,y-1,w,y-1,col,1.2);
    }
    haze(c,0,-12,11,15,col,.68);c.restore();
    // Light travels out from the house's device into both sets of hinges.
    const u=ramp(campaign,.24,.74);
    pose(c,0,0,0,sin(pi*u));
    for(const s of sides){
      const x=s*(11+14*ramp(u,0,.39)),y=-30+15*ramp(u,0,.39)+29*ramp(u,.39,1);
      haze(c,x,y,10,11,col,.82);gleam(c,x,y,2.8,white);
    }
    c.restore();
  }else if(form==='steppe'){
    // Imp eyes blink independently in the dark under the upper teeth.
    for(let i=0;i<3;i++){
      const x=11*(i-1)*open,y=6-open*(i===1?8:5),lid=ramp(sin(t*3+i*4),-.99,-.64);
      haze(c,x,y,7,4,'#ff7129',.6*lid);
      for(const s of sides)oval(c,x+s*2,y,1.6,.14+lid,white,-s*.38);
    }
  }else if(form==='foundry'){
    // Furnace grating, with heat rising from below the iron bars.
    pose(c,0,6);c.scale(open,open);
    haze(c,0,-5,19,15,'#ff520e',.87);
    for(let i=-2;i<=2;i++){
      const x=i*5,h=9+2*sin(t*3+i*7);
      line(c,x,0,x,-h,night,4);line(c,x,-1,x,-h+2,'#ff892c',2);
      line(c,x,-1,x,-3,white,1.5);
      const u=(t*.86+i*.41+2)%1;
      pose(c,x+sin(u*6),-3-u*19,0,sin(pi*u));oval(c,0,0,.8,1.4,gold);c.restore();
    }
    c.restore();
  }else if(form==='river'){
    for(let i=-1;i<=1;i++){
      const x=i*13*open,u=(.71*t+i*.27+1)%1;
      pose(c,x,8,0,.82);haze(c,0,1,13,5,'#ff7b28',.7);
      flame(c,0,0,4*open,(10+4*sin(4*t+i*2))*open,t+i);
      c.globalAlpha*=sin(pi*u);
      thread(c,0,1,4,2+u*6,8,1,gold,1.45);c.restore();
    }
  }else if(form==='sanctum'){
    // The rite kindles a watching eye within the diamond.
    pose(c,0,7-17*open);c.scale(open,open);
    const lid=.78+.2*cos(t*2);
    haze(c,0,0,13,13,'#ff372d',.87);
    panel(c,[-7,0,0,-5*lid,7,0,0,5*lid],'#ffbb59','#812531');
    oval(c,0,0,1.7,4*lid,night);oval(c,1,-1,.95,.95,white);
    c.restore();
  }
  c.restore();
}

function finial(c:Brush,g:RealmGateView,arch:Arch|undefined,col:string,t:number){
  if(g.crest){
    c.scale(.81,.81);paintCampaignDevice(c,g.crest,col);
  }else if(g.variant){
    splinter(c,material(g.variant),0,0,-pi/2,.77,.24);
  }else if(arch==='ossuary'){
    skull(c,0,0,.72);
  }else if(arch==='rose'){
    for(const i of [-1,0,1]){pose(c,0,4,i*.75);petal(c,11,3.8);c.restore();}
  }else if(arch==='rime'){
    for(let i=0;i<3;i++){pose(c,0,0,i*pi/3);line(c,0,-6,0,6,ice,2);c.restore();}
    gleam(c,0,0,2,white);
  }else if(arch==='arc'){
    panel(c,[-1,-7,4,-7,1,-1,5,-1,-3,8,-1,1,-5,1],col,night);
  }else if(arch==='hunger'){
    oval(c,0,0,7,4,'#291633');oval(c,0,0,5,3,col);oval(c,0,0,1.6,3,night);
  }else if(g.riftForm==='steppe'){
    for(const s of sides)panel(c,[0,4,s*6,-6,s*1,-3],white,'#7c3031');
  }else if(g.riftForm==='foundry'){
    panel(c,[-5,-5,5,-5,5,2,0,6,-5,2],'#392d32',gold);
    bead(c,0,-1,2.8,gold);
  }else if(g.riftForm==='river'){
    flame(c,0,5,5,14,t);
  }else{
    for(const s of sides){pose(c,0,4);c.scale(s,1);c.rotate(-1.28);frond(c,12,7,3,'#80353a',white);c.restore();}
  }
}

type Dwell={pos:{x:number;y:number};frac:number;kind:string};
interface Crossing {
  gate:RealmGateView;
  ring:Dwell;
  time:number;
  zone:World['zone'];
  player:World['player'];
}
const release=.23;

/** Per viewport. Never infer a dwell from distance. Only the actual selected
 * gate can light, even if two thresholds or two heroes occupy the same patch. */
export class LiminalCrossing {
  private last?: Crossing;
  private current=false;

  offer(w:World,ring:Dwell):boolean{
    if(!ring.kind.startsWith('realm_gate:'))return false;
    const g=w.realmGatesView().find(a=>ring.kind==='realm_gate:'+a.kind &&
      ring.pos.x===a.pos.x && ring.pos.y===a.pos.y);
    if(!g || !(g.court || g.crest || g.riftForm || g.variant || gateLookOf(g.kind).arch))return false;
    this.last={gate:g,ring,time:w.time,zone:w.zone,player:w.player};
    this.current=true;
    return true;
  }

  paint(c:Brush,w:World,quiet:boolean){
    const prior=this.last;
    if(!prior)return;
    const {gate:g,ring,time,zone,player}=prior,dt=w.time-time;
    const active=this.current;
    this.current=false;
    if(zone!==w.zone || player!==w.player || dt<0 || dt>=release ||
      (!active&&!w.realmGatesView().some(a=>a.kind===g.kind && a.pos.x===g.pos.x && a.pos.y===g.pos.y))){
      this.last=undefined;return;
    }
    const fade=active?1:1-ramp(dt,0,release);
    const f=ring.frac*(quiet?1:fade);
    if(f<=.001)return;
    const look=gateLookOf(g.kind),arch=g.court??look.arch,style=transitRing(ring.kind);
    const col=style.color??(arch?light[arch]:look.rim===EVENT_COLOR?g.color??gold:look.rim);
    const r=style.radius,width=style.width??4;
    pose(c,g.pos.x,g.pos.y,0,(style.alpha??.96)*fade*ramp(ring.frac,0,.16));
    c.lineCap='round';c.lineJoin='round';
    // The two traces share a visible destination. The last pixels at the
    // crown are reserved for the last fraction of the actual dwell time.
    const height=g.crest?1.4:arch==='ossuary' ? .98
      :g.riftForm==='river' ? .83:g.riftForm==='steppe'?1.02:g.riftForm==='foundry'?1.29
      :g.riftForm==='sanctum'?1.3:1.57;
    const h=look.radius*height;
    const reach=Math.max(r,look.radius+7);
    const u=(q:number)=>2.35*(1-q);
    const x=(q:number)=>reach*sin(u(q)),y=(q:number)=>-h*cos(u(q));
    for(const s of sides){
      pose(c,0,0);c.scale(s,1);
      const trace=(q:number,ink:string,wt:number)=>{
        c.beginPath();c.ellipse(0,0,reach,h,0,u(0)-pi/2,u(q)-pi/2,true);
        c.strokeStyle=ink;c.lineWidth=wt;c.stroke();
      };
      trace(1,'rgba(13,10,22,.72)',width+2);
      trace(1,'rgba(246,231,189,.33)',1.4);
      trace(f,col,width);
      trace(f,white,width*.38);
      for(let i=1;i<4;i++){
        const q=i/4;
        oval(c,x(q),y(q),2.3,2.3,q>f?night:white);
      }
      const a=x(f),b=y(f);
      haze(c,a,b,15,15,col,.9);
      pose(c,a,b);const k=1-.57*ramp(f,.93,1);c.scale(k,k);
      finial(c,g,arch,col,quiet?0:w.time);c.restore();
      c.restore();
    }
    gleam(c,0,-h,3+3*ramp(f,.83,1),f>.95?white:col);
    c.restore();
  }
}
