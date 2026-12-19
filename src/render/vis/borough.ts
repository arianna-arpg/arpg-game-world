import type { BoroughMotion, BoroughPhase } from '../../data/boroughArt';
import { ITEM_BASES } from '../../data/itembases';
import type { World } from '../../engine/world';
import type { Doodad } from '../../engine/levelgen';
import { drawGroundItem } from '../groundItems';
import type { EffectVoiceFlash } from './effectVoice';

type Brush = CanvasRenderingContext2D;
const tau = Math.PI*2;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
function ease(x: number): number { const t=clamp(x); return t*t*(3-2*t); }
const mix = (a: number,b: number,t: number) => a+(b-a)*t;
function line(c: Brush, points: number[], color: string, width=1.4): void {
  c.beginPath(); c.moveTo(points[0],points[1]);
  for (let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function plate(c: Brush, points: number[], color: string, edge='#372d2d', width=1.15): void {
  c.beginPath(); c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.closePath();c.fillStyle=color;c.fill();c.strokeStyle=edge;c.lineWidth=width;c.stroke();
}
function oval(c: Brush,x:number,y:number,rx:number,ry:number,col:string):void {
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fillStyle=col;c.fill();
}
function lantern(c: Brush,x:number,y:number,lit:number):void {
  c.save();c.translate(x,y);
  line(c,[-2,-6,-2,-8,2,-8,2,-6],'#92794d',1.4);
  plate(c,[-5,-4,-2,-7,2,-7,5,-4,4,4,0,6,-4,4],'#604935');
  plate(c,[-3,-3,3,-3,2.7,3,-2.7,3],'#b7783e');
  c.save();c.globalAlpha*=lit;
  oval(c,0,0,6.1,7.1,'rgba(255,184,84,.18)');oval(c,0,0,2,3.1,'#ffe3a0');c.restore();
  line(c,[-4,-4,4,-4],'#ccb686');line(c,[-3,4,3,4],'#a99870');c.restore();
}
function bell(c: Brush,x:number,y:number,swing:number):void {
  c.save();c.translate(x,y);c.rotate(swing);
  line(c,[0,0,0,6],'#b4a68a',1.8);oval(c,0,13,2.3,2.2,'#bf9b58');
  c.fillStyle='#ab8654';c.strokeStyle='#483a31';c.lineWidth=1.3;c.beginPath();
  c.moveTo(-6.5,12);c.quadraticCurveTo(-4,9,-4,6);c.quadraticCurveTo(0,-1,4,6);c.quadraticCurveTo(4,9,6.5,12);c.closePath();c.fill();c.stroke();
  line(c,[-5,11,4.8,11],'#edd799',1.3);c.restore();
}
function flame(c:Brush,x:number,y:number,height:number,col:string):void{
  c.fillStyle=col;c.beginPath();c.moveTo(x-3,y);
  c.bezierCurveTo(x-6,y-height*.37,x+2,y-height*.49,x,y-height);
  c.quadraticCurveTo(x+9,y-1,x+1.5,y);c.fill();
}

type SignalState = 'idle' | BoroughPhase;
function signal(c: Brush, state: SignalState, age:number, time:number, priorMuster:boolean, roadAngle=0):void {
  const open = state==='idle'?0:state==='muster'?ease((age-.09)/.69):1;
  const fallen = state==='lost'?ease((age-.06)/.76):0;
  const warning = state==='assault'?ease(age/.39):state==='lost'&&!priorMuster?1-fallen:state==='held'?1-ease(age/.48):0;
  const road = state==='held'?ease((age-.13)/.7):0;
  oval(c,0,3,17,3.7,'rgba(29,23,24,.36)');
  // Pegs, lashings and a conspicuously asymmetric base visually plant the frame.
  line(c,[-14,3,-10,-3,-8,-1],'#675943',3);line(c,[8,3,14,2,17,-2],'#735e47',3);
  c.save();c.translate(-7,1);c.rotate(fallen*1.31);
  plate(c,[-2,1,-1.8,-28,1.2,-30,2,1],'#816344');
  line(c,[-.9,-25,-.7,-3],'#b19972',.9);
  plate(c,[-3,-25,16,-28,17,-25,-3,-22],'#9e7c52');
  line(c,[-2,-22,1,-17,9,-25],'#6c503a',2.2);
  line(c,[-2,-24,2,-22,-2,-21,2,-19],'#d2b795',1.3);
  const hoist = mix(-7,-16,open), sway=.4*Math.sin(time*2.5)*(1-fallen);
  line(c,[12,-26,12+sway,hoist-6],'#ccaf76',1.2);
  lantern(c,12+sway,hoist,open*(1-.8*warning)*(1-fallen));

  bell(c,-4,-23,warning*(.14+.45*Math.sin(time*10)*(.4+.6*Math.sin(Math.PI*age))));
  // A folded strip pays out into a broad split warning pennant. On success a
  // wooden wayboard swings out from its hook, leaving the road signal standing.
  if(warning>.01){
    const length=3+20*warning,hem=2*Math.sin(time*5.8);
    plate(c,[2,-26,length*.58,-28,length,-26+hem,length-4,-22+hem,length,-19+hem,9,-20,2,-22],'#aa5141');
    line(c,[4,-25,length*.57,-26.4,length-3,-25+hem],'#f0ba77',1.3);
  }
  if(road>.01){
    c.save();c.translate(0,-15);c.scale(Math.cos(roadAngle)<0?-1:1,1);c.rotate(-1.44*(1-road)+.32*Math.sin(roadAngle)*road);
    plate(c,[-4,-2,12,-4,18,-1,12,3,-4,3],'#99805b');
    line(c,[-1,.5,12,-.5],'#f0d59d',1.45);c.restore();
  }
  c.restore();
  if(fallen>.03){
    c.save();c.globalAlpha*=Math.sin(Math.PI*age);
    for(let i=0;i<5;i++){const rise=(age+i*.12)%1;oval(c,4+i*2+rise*8,-3-rise*17,1.5+rise*2.7,1+rise*1.8,'rgba(142,129,118,.55)');}
    c.restore();
  }
}
function workbench(c: Brush, state: SignalState, age: number): void {
  const exposed = state === 'idle' ? 0 : state === 'muster' ? ease(age / .75) :
    state === 'assault' ? 1 - ease(age / .56) : 0;
  oval(c,0,4,17,3.7,'rgba(26,19,17,.35)');
  for (const x of [-11,10]) {
    line(c,[x-2,5,x+2,-4,x+4,4],'#694832',2.8);
    line(c,[x-2,4,x,-1],'#ab8052',1.1);
  }
  line(c,[-11,1,12,0],'#745139',2.2);
  plate(c,[-16,-5,9,-9,16,-5,-11,0],'#bb9061');
  plate(c,[-16,-5,-11,0,16,-5,16,-2,-11,3,-16,-2],'#79543c');
  line(c,[-10,.2,14,-4],'#e0b77c',1.2);
  // The leather roll unbuckles across the tabletop; the trestle stays planted.
  const end = mix(-7,9,exposed);
  plate(c,[-12,-4,-7,-6,end+4,-6.6,end,-2.3],'#896442');
  oval(c,end,-4.8,2,2.7,'#c5a071');
  c.save();c.globalAlpha*=exposed;
  line(c,[-7,-3.6,-4,-7.5],'#92613c',1.8);line(c,[-6.5,-8,-2,-6.7],'#d1d3c5',2.3);
  line(c,[0,-4.8,3,-7.7,5,-8.5],'#abb7b2',1.35);
  line(c,[2,-4,3,-7.7,2,-9],'#c1c4b6',1.1);c.restore();
}
export function drawBoroughFixture(c: Brush,d:Doodad,w:World,time:number):void{
  const ashes=d.kind==='borough_embers';
  const bench = d.kind.startsWith('borough_bench_');
  const hearthId = bench ? d.curioNetId?.replace(/_bench$/, '_hearth') : d.curioNetId;
  const flash=w.flashes.find(f=>f.boroughCue?.fixture && (ashes || bench ? f.boroughCue.site===hearthId :
    Math.abs(f.pos.x-d.pos.x)<1 && Math.abs(f.pos.y-d.pos.y)<1));
  const age=flash?clamp(1-flash.life/flash.maxLife):1;
  c.save();c.translate(d.pos.x,d.pos.y);c.scale(d.radius/19,d.radius/19);c.lineCap='round';c.lineJoin='round';
  if(ashes){
    oval(c,0,1,13,6,'#453b36');
    line(c,[-9,-3,8,3],'#53473c',4);line(c,[-7,3,7,-3],'#393536',3.8);
    line(c,[-6,1,-2,-1,2,-.4],'#915843',1.5);
    if(flash){c.globalAlpha*=1-ease(age/.72);flame(c,-2,1,17*(1-age),'#e78842');flame(c,1,1,10*(1-age),'#ffcd74');}
  }else if(bench) workbench(c,d.kind.slice('borough_bench_'.length) as SignalState,age);
  else signal(c,d.kind.slice('borough_signal_'.length) as SignalState,age,time,!!flash?.boroughCue?.fromMuster,d.rot);
  c.restore();
}

/** An open satchel hooks the arming dwell to the person who would receive it. */
export function drawArmOffer(c:Brush,pos:{x:number;y:number},time:number,reach:number,dwell:number):void {
  c.save();c.globalAlpha*=ease(reach)*(1-ease((dwell-.78)/.22));
  c.translate(pos.x+13,pos.y-18);c.scale(.9,.9);
  const lift=.6*Math.sin(time*2.8)-3.5*ease(dwell/.65);plate(c,[-6,-2,-3,4,6,3,7,-4,1,-1],'#aa8254');
  line(c,[-6,-2,-6,-6+lift,-2,-8+lift,1,-3],'#e9d0a0',1.6);
  line(c,[0,1,3,.5],'#e9d0a0',1.6);c.restore();
}

function gift(c:Brush,base:string,col:string):void {
  const slot=ITEM_BASES[base]?.category,metal='#9daab0',dark='#4d535b',leather='#906347',trim='#e9c990';
  switch(slot){
    case 'helmet':
      plate(c,[-7,2,-7,-3,-3,-7,2,-8,7,-4,8,3,5,7,3,3,1,3,1,0,-3,0,-4,5],metal);
      line(c,[-5,-1,3,-2,7,-.8],dark,1.8);line(c,[-2,-5,1,-6,4,-4],trim);break;
    case 'chest':
      plate(c,[-8,-5,-4,-8,-1,-5,2,-5,5,-8,9,-4,6,0,5,7,-4,8,-6,1],dark);
      plate(c,[-5,-4,-1,-2,4,-4,5,2,0,5,-5,2],metal);line(c,[-4,5,4,5],trim,1.6);break;
    case 'legs':
      for(const x of [-4,3]){plate(c,[x-3,-6,x+3,-6,x+2,6,x-1,8,x-2,3],dark);oval(c,x,0,2.7,3,metal);line(c,[x-1,3,x-1,6],trim,1);}
      line(c,[-6,-6,6,-6],leather,2);break;
    case 'gloves':
      plate(c,[-4,8,-6,4,-8,-2,-6,-3,-3,0,-4,-6,-2,-7,0,-2,0,-8,2,-8,3,-2,4,-6,6,-5,6,1,4,6],leather);
      line(c,[-4,4,4,2],metal,2.4);oval(c,0,5,1.1,1,trim);break;
    case 'boots':
      plate(c,[-5,-7,3,-7,2,-1,4,3,8,4,8,7,-6,7,-5,2],leather);
      line(c,[-5,-4,2,-4],metal,2);line(c,[-5,6,7,6],trim,1.5);break;
    case 'belt':
      oval(c,0,0,9,4.7,leather);oval(c,0,-.8,6,1.8,'#423735');
      plate(c,[-2,-1,3,-1,3,4,-2,4],trim);line(c,[0,1,3,1],dark,1);break;
    case 'amulet':
      line(c,[-7,-7,-4,-1,0,3,5,-2,7,-7],trim,1.5);
      plate(c,[0,0,4,4,0,9,-4,4],col);line(c,[-1,3,0,2],trim);break;
    case 'ring':
      c.strokeStyle=trim;c.lineWidth=2.4;c.beginPath();c.ellipse(0,2,5.4,5.8,-.3,0,tau);c.stroke();
      plate(c,[-5,-4,-2,-8,2,-7,4,-4,0,-1],col);break;
    default:drawGroundItem(c,base,7,col,'#463932',1.4);break;
  }
}
function drawInfusion(c:Brush,m:BoroughMotion,col:string,t:number):void{
  const fit=ease(t/.75);
  if(m==='coarse'){
    // A linen field dressing winds around a little roll. The stitches draw tight.
    c.save();c.rotate(-.26);plate(c,[-8,-4,4,-5,7,-2,6,5,-8,6],'#b6a789');
    for(let i=0;i<3;i++)line(c,[-5+i*3,-3,-2+i*3,4],i===2?col:'#e9ddc3',1.8);
    c.rotate(.26);line(c,[5,1,10,1-5*(1-fit),13-6*fit,3],col,1.1);c.restore();
  }else if(m==='glimmering'){
    c.strokeStyle=col;c.lineWidth=2.2;c.beginPath();c.moveTo(-6,-9);c.quadraticCurveTo(11,-1,-6,9);c.stroke();
    const draw=7*Math.sin(Math.PI*fit);line(c,[-6,-9,-6-draw,0,-6,9],'#e0e6df',1);
    line(c,[-8-draw,0,7,0],'#dbe3fa',1.6);plate(c,[9,0,4,-2,4,2],col);
  }else if(m==='brilliant'){
    for(let i=0;i<3;i++){const y=(i-1)*4,spread=(1-fit)*(i-1)*4;
      plate(c,[-7,y-4+spread,0,y+spread,7,y-4+spread,6,y+spread,0,y+4+spread,-6,y+spread],i===1?col:'#ac925d');}
    oval(c,0,0,1.2,1.2,'#fff2bb');
  }else{
    const pulse=1+.12*Math.sin(t*Math.PI*3);c.save();c.scale(pulse,pulse);
    plate(c,[-8,-3,-6,-6,-2,-6,0,-3,3,-7,7,-5,8,-1,0,8], '#b75e49');
    flame(c,0,3,10+fit*3,col);line(c,[-7,-2,-9,3,-4,8],'#e0b47b',1.7);line(c,[6,-2,9,3,4,8],'#e0b47b',1.7);c.restore();
  }
}
function sockets(c:Brush,count:number,cap:number,age:number,col:string):void{
  const n=Math.min(8,Math.max(1,cap)),step=4.3;
  for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*step;
    oval(c,x,12,1.9,1.6,'#493c34');
    if(i<count){c.save();if(i===count-1)c.globalAlpha*=ease((age-.37)/.27);oval(c,x,11.7,1.3,1.25,col);c.restore();}
  }
}
function refusal(c:Brush,m:BoroughMotion,col:string,t:number):void {
  const recoil=Math.sin(Math.PI*ease(t/.73))*2.4;
  c.save();c.rotate(-recoil*.04);
  if(m==='locked'){
    c.strokeStyle='#d2ac6b';c.lineWidth=2.7;c.beginPath();c.arc(0,-3-recoil,4.3,Math.PI,0);c.stroke();
    line(c,[-4.3,-3-recoil,-4.3,0,4.3,0,4.3,-3-recoil],'#c39b60',1.9);
    plate(c,[-6,-1,6,-1,6,7,-6,7],'#a18351');oval(c,0,1.7,1.25,1.4,'#352b2c');line(c,[0,2,0,4.8],'#352b2c',1.5);
  }else if(m==='sated'){
    plate(c,[-5,-7,5,-7,7,-1,4,7,-4,7,-7,-1],col);line(c,[-5,-2,0,5,5,-2],'#f4e4bd',1.25);
    line(c,[-7,-8-recoil,7,-8-recoil],'#8b7761',3);line(c,[-6,-8-recoil,5,-8-recoil],'#efe0b9',1);
  }else{
    const packed=m==='packFull';
    plate(c,[-8,-5,6,-5,8,3,5,7,-6,7,-9,1],packed?'#926f50':'#6e5845');
    if(packed){for(const x of [-4,0,4])line(c,[x,-5,x+1,5],'#d3b589',1.9);line(c,[-7,-1,6,-1],'#4a3931',1.6);}
    else{oval(c,-1,-4,5.2,2,'#302b2c');line(c,[-5,5,2,0,5,3],'#bda58b');oval(c,3,-6-recoil,1.6,1.2,col);}
  }
  c.restore();
}
export function paintBorough(c:Brush,f:EffectVoiceFlash,age:number,m:BoroughMotion):void{
  if(f.boroughCue?.fixture)return; // The installed prop paints its moving pieces and its settled pose.
  const cue=f.boroughCue??{},t=clamp(age);
  c.save();c.translate(f.pos.x,f.pos.y);c.lineCap='round';c.lineJoin='round';
  if(m==='muster'||m==='assault'||m==='held'||m==='lost'){
    c.scale(f.radius/19,f.radius/19);signal(c,m,t,t*1.8,!!cue.fromMuster);c.restore();return;
  }
  c.globalAlpha*=ease(t/.12)*ease((1-t)/.22);
  if(m==='road'){
    // The strapped bedroll travels on the refugee's trailing shoulder.
    const dir=f.facing??0;
    c.translate(-Math.cos(dir)*f.radius*.62,-Math.sin(dir)*f.radius*.62-3);
    c.rotate(.27*Math.cos(dir)+.12*Math.sin(t*15));
    line(c,[-5,-2,-3,-5,2,-5,5,-1],'#594537',1.5);
    plate(c,[-7,-2,-5,-4,6,-3,7,1,5,4,-5,3],'#b09973');
    oval(c,-5.5,.1,2.1,2.7,'#d7bd8e');oval(c,-5.5,.1,.9,1.3,'#76634d');
    line(c,[-2,-3,-2,3],'#695039',1.7);line(c,[3,-2.9,3,3],'#695039',1.7);
    c.restore();return;
  }
  const ok=m==='gift'||m==='coarse'||m==='glimmering'||m==='brilliant'||m==='pristine';
  const hand=ease((t-.045)/.47),r=f.radius,dx=cue.dx??-20,dy=cue.dy??0;
  const side=dx>0?1:-1,ex=side*(r*.60+4),ey=-r*1.18-8;
  const x=ok?mix(dx,ex,hand):ex, y=ok?mix(dy-r*.6,ey,hand)-Math.sin(Math.PI*hand)*12:ey;
  c.translate(x,y);
  if(m==='gift'){
    c.save();c.rotate((hand-1)*.56);gift(c,cue.item??'',f.color);c.restore();
    if(hand>.82){c.save();c.globalAlpha*=ease((hand-.82)/.18);sockets(c,cue.count??1,cue.capacity??3,t,'#ddbc81');c.restore();}
  }else if(ok){
    drawInfusion(c,m,f.color,t);sockets(c,cue.count??1,cue.capacity??1,t,f.color);
  }else{
    refusal(c,m,f.color,t);
    if(m==='packFull'||m==='sated')sockets(c,cue.capacity??1,cue.capacity??1,1,f.color);
  }
  c.restore();
}
