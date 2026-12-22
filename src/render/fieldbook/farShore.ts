import {study} from './passTwenty';
import type {Brush} from './portraitInk';
import {cycleProgress,pulseAt,swayAt} from './livingMotion';
import {veil} from './barrowSpirits';

const sky='#a2e0f1',deep='#314057',water='#588ea6',foam='#e1fffa';
function mote(d:Brush){
  const {t,at,pair,halo,hook,e,ring}=d;
  const weave=swayAt(d.phase,1.35),tilt=-.78+t*.22+.37*weave;
  const u=20*weave,v=31*swayAt(d.phase);
  // Convert the bead's orbit to facing space. The two threads start inside
  // the moving light, while their distant tips lag behind the hoop.
  const x=9+u*Math.cos(tilt)-v*Math.sin(tilt),y=u*Math.sin(tilt)+v*Math.cos(tilt);
  if(d.phase===undefined){
    halo(sky,4,0,80);
    pair(()=>hook(sky,10,0,25,-54,43,-96,14+11*t));
  }else{
    halo(sky,x,y,80);
    pair(s=>hook(sky,10,x-7,14+s*y,-54,43+20*s*swayAt(d.phase),-96+12*s*weave,14+11*t+43*weave));
  }
  at(9,0,tilt,()=>{
    const a=d.phase??0;
    ring(sky,6,0,0,43,74);
    e(foam,u,v,32+5*t);
    ring(foam,4,0,0,43,74,0,.9+a,2.5+a);
  });
}
function spring(d:Brush){
  const {t,at,halo,ring,e,hook,p}=d;
  e('#252c41',-3,0,81,89,0,4);
  for(let i=0;i<10;i++)at(0,0,i*.628,()=>{
    p(deep,63,-18,80,-23,92,-7,84,24,65,17);p(water,62,-19,85,-19,79,-9,65,7);
  });
  ring(sky,5,0,0,64,67);halo(water,0,0,80);
  for(let j=0;j<3;j++)at(0,0,j*2.094-(d.phase??0)+.41*t,()=>{
    hook(water,22,41,5,59,44,-27,63);
    hook(sky,9,38,8,52,51,-24,58);
    halo(sky,41,-1,28);e(foam,41,-1,8);
  });
  // Two souls have already escaped the rim. Their trails start in the current.
  for(const s of [-1,1]){
    // Stagger departures. Each thread fades out at its tip before it
    // can restart at the rim, while the stonework stays planted.
    const phase=d.phase;
    const u=phase===undefined?0:cycleProgress(phase,s>0?0:Math.PI);
    const x=phase===undefined?(s<0?-111:-84)-11*t:-42-97*u;
    const y=s*(phase===undefined?57+10*t:33+39*u+12*swayAt(phase,1));
    d.c.save();
    if(phase!==undefined)d.c.globalAlpha*=Math.sin(Math.PI*u)**.65;
    hook(water,12,-35,s*33,-84,s*15,x,y);
    hook(sky,5,-32,s*32,-81,s*16,x,y);
    halo(sky,x,y,26);e(foam,x,y,s<0?9:6);
    d.c.restore();
  }
  at(4+t*14,1,.21*t,()=>mote(d),.45);
}
function warden(d:Brush){
  const {t,layer,pair,p,hook,cord,at,ring,e,halo,gold}=d;
  const beat=d.stride??d.phase,offer=pulseAt(d.phase,2.2,4);
  const sweep=17*swayAt(d.stride,1.28),reach=9*t+20*offer+sweep;
  const lift=12*offer+5*swayAt(d.stride,.4);
  pair(s=>{
    const curl=16*s*swayAt(beat,1.63+s*.27);
    p(deep,12,5,29,47,-27,56,-114,65+9*s*t+curl,-78,32,-134,11+8*t+curl);
    hook(water,15,9,29,-46,51,-124,57+15*s*t+curl);
    hook('#8293a0',8,9,46,-47,51,-92,31+15*s*t+curl*.55);
    cord('#526479',12,3,33,-19,69,44+s*reach,76-(s>0?lift:0));
    hook(sky,5,9,39,45,57,57,34);
  });
  ring(sky,5,0,0,48,70,-.3+.1*swayAt(beat,.2),.65,5.73);
  at(44-reach,-76,.05+.12*t-.19*offer+.21*swayAt(d.stride,.37),()=>{
    cord('#886149',8,-156,0,58,0);e('#95b4ba',0,0,9,11);
    p(water,44,0,58,-14,94,-6,86,6,56,13);
    hook(sky,5,49,1,70,-1,91,-4);
  });
  layer('head',()=>at(0,0,.25*offer,()=>veil(d,28,1.05,'#485976')));
  layer('board',()=>at(44+reach,81-lift,.15*t-.31*offer,()=>{
    const flash=pulseAt(d.phase,2.91,9);
    at(0,0,0,()=>{
      e(deep,0,0,32,26,0,4);ring(gold,5,0,0,30,25);
      halo(sky,0,0,23+14*flash);e(foam,0,0,8);
      ring(sky,3,0,0,19,13,-.95);
    },1,1-.64*offer-.25*pulseAt(d.stride,2.15,3));
    // A single pale thread draws free of the obol, then dissolves.
    if(d.phase===undefined)return;
    const u=cycleProgress(d.phase,2.46)*1.86;
    if(u>=1)return;
    const x=86*u,y=23*Math.sin(u*6.28);
    at(0,0,0,()=>{
      d.c.globalAlpha*=Math.sin(Math.PI*u)**2;
      hook(water,6,0,0,.55*x,y-32,x,y);
      hook(sky,3,0,0,.55*x,y-32,x,y);
      halo(sky,x,y,22);e(foam,x,y,7,5);
    });
  }));
}
study('soul_wellspring','Riverbound','soul font','three spirits rising around a stone lip',23,spring);
study('soul_mote','Riverbound','untethered spark','twin trails thread a single pale loop',7,mote);
study('farshore_warden','Riverbound','keeper of the crossing','a ferryman oar and the coin of passage',27,warden);
