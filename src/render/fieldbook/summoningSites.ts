import {study} from './passFifteen';
import type {Brush} from './portraitInk';
import {cycleProgress,pulseAt,swayAt} from './livingMotion';
import {cranium} from './bladeCourt';

const core='#ffca66',fire='#ed662d',slag='#8a3830',basalt='#48404b',stone='#817783',ash='#2c2634',cold='#daedff';
function wyrm(d:Brush){
  const {t,bone,at,pair,e,oval,p,b,hook,fleck,halo}=d;
  const heat=pulseAt(d.stride??d.phase,1.2,4);
  pair(s=>{
    hook(fire,27,5,24,-18,91,-119,85+13*t*s+17*heat);
    hook(core,12,-14,45,-36,84,-114,84+13*t*s+17*heat);
  });
  b(slag,-83,2,-51,-68,52,-59,107,0,42,60,-57,62);
  pair(()=>{
    p(fire,-79,0,-36,59,7,57,65,35,5,17,-35,27);
    hook(core,9,-60,18,-33,54,22,50);
    e(ash,26,34,17,9,-.15);fleck(core,32,33,7);
    hook(bone,13,50,32,98,44,109,23+6*t);
  });
  p('#b93e25',-81,0,-20,-27,25,0,-20,27);
  hook(core,14,0,0,-36,11,-92,0);
  at(69,0,.07*t,()=>{
    const w=30+6*t+9*heat;
    oval(slag,0,0,w,39);e(ash,2,0,w-4,32);
    pair(()=>{for(let j=-1;j<=1;j++)hook(core,7,j*14,24-j*j*4,j*12,16,j*14+6,5+5*j*j)});
    fleck(fire,5,0,9+10*heat);halo(fire,5,0,22+41*heat);
  });
}
function segment(d:Brush,i:number,tip:boolean){
  const {t,pair,oval,p,hook}=d;
  const heat=pulseAt(d.phase,1.2+i*.75,5);
  if(tip)hook(fire,63,22,0,-46,4,-124,28*t+46*swayAt(d.phase,i*.75));
  else oval(slag,0,0,68,59);
  pair(s=>{
    if(!tip){
      hook(fire,17,-8,40,-38,82,-81,82+11*s*t+21*heat);
      hook(core,8,-19,41,-39,72,-76,81+11*s*t+21*heat);
    }
    p(fire,42,0,12,57,-21,49,-68,24,-11,19);
    hook(core,9,21,44,2,52,-50,25);
  });
  p('#b43c22',-70,0,-14,-28,24,0,-14,28);
  hook(core,13+9*heat,-4,0,-34,8,-75,8*Math.sin(i+t));
  if(heat>.01)d.halo(fire,-20,0,69*heat);
}
function altar(d:Brush){
  const {t,bone,at,pair,oval,ring,p,hook,gem,halo}=d;
  p('#453c42',-88,-54,-60,-86,62,-86,86,-56,86,56,62,86,-60,86,-88,54);
  p('#968674',-80,-48,-52,-75,55,-75,75,-56,75,56,47,75,-51,75,-80,48);
  oval('#392f3b',0,0,72);
  ring('#c3a789',5,0,0,63);
  for(let j=0;j<6;j++)at(0,0,1.047*j,()=>{
    gem(bone,62,0,12);gem('#633a48',62,0,6);
    const kindle=pulseAt(d.phase,.35+j*.61,17);
    halo('#d9b4ff',62,0,13+6*Math.sin(t*2+j)+27*kindle);
    if(kindle>.01)d.e('#efd2ff',62,0,6*kindle);
    if(j%3!==0)hook(bone,8,70,41,59,21,23,26);
  });
  // The last stone wakes the skull. Both lights stay in its sockets.
  const wake=pulseAt(d.phase,4.12,6);
  ring('#80526b',4,0,0,47,47,d.phase??.27*t,.1,5.32);
  at(1+5*wake,0,.32*wake,()=>{
    cranium(d,'#df94f9',1.17+.11*wake);
    pair(()=>halo('#db95fb',22+2*wake,16+wake,15+7*t+24*wake));
  });
}
function gate(d:Brush,scar=false){
  const {t,at,oval,ring,p,l,hook,fleck,gem,halo}=d;
  const col=scar?'#9ef244':fire,light=scar?'#d6ff8e':core;
  oval(ash,0,0,79,77);ring(stone,6,0,0,75);
  for(let j=0;j<(scar?2:3);j++)at(0,0,scar?1.05+Math.PI*j:.39+2.094*j,()=>{
    const x=scar?124:103;
    p(basalt,42,-18,69,-39,93,-28,x,8,85,36,53,24);
    p(stone,52,-15,73,-28,x,8,73,6);p(ash,73,6,x,8,79,27);
    hook(col,8,47,-7,69,16,x,8);
  });
  const pulse=pulseAt(d.phase,2.33,5);
  at(0,0,d.phase===undefined?.38*t:scar?.17*t:-d.phase,()=>{
    ring(col,4,0,0,62,62,0,.23,5.72);
    for(let j=0;j<4;j++)at(0,0,1.57*j,()=>{
      gem(light,62,0,11);gem(basalt,62,0,6);
    });
  });
  halo(col,0,0,64+21*pulse);
  if(scar){
    at(0,0,-.5,()=>{
      // Both tips are locked in the spires. Only the fault opens.
      const gap=15*pulse;
      p(col,-9,-89,25+gap,-28,7+gap,-4,27+gap,36,-4,89,2-gap,38,-28-gap,4,-9-gap,-23);
      l(light,6+3*pulse,-6,-74,8+gap,-27,-15-gap,2,11+gap,34,-1,68);
      ring(col,4,0,0,42+6*t+gap,28,1+.35*t);
      if(d.phase!==undefined)for(const s of [-1,1]){
        const u=cycleProgress(d.phase,2.18+s*.24);
        const r=9*Math.sin(u*Math.PI)**2;
        if(r>.01)fleck(light,12*Math.sin(u*3*Math.PI)*s,(12+70*u)*s,r);
      }
    });
  }else{
    // Draw the embers inward against the slow counter-rotating rim.
    for(let j=0;j<3;j++)at(0,0,(d.phase===undefined?.41*t:2*d.phase)+j*2.094,()=>{
      hook(fire,22+5*pulse,23,2,49,47,-10,52);
      if(d.phase===undefined)return;
      const u=cycleProgress(d.phase*2,j*2.094);
      const r=8*Math.sin(Math.PI*u)**2;
      if(r>.01)fleck(core,65-46*u,18*Math.sin(u*Math.PI),r);
    });
  }
  fleck(light,0,0,(scar?15+3*t:24+5*t)+6*pulse);halo(light,0,0,37+25*pulse);
}
function rime(d:Brush){
  const {t,pair,ring,p,hook,fleck,gem,halo}=d;
  const ice='#a7dae5',frost='#e8fafb';
  p('#527b94',-89,-56,-49,-77,44,-64,78,-41,78,50,44,70,-60,66,-89,38);
  p(ice,-81,-50,-37,-66,36,-58,52,-18,38,53,-63,58,-77,12);
  p('#79aebe',-48,-55,4,-46,14,50,-36,49,-56,11);
  p(frost,-84,-43,-43,-67,18,-64,1,-43,-57,-28,-81,26);
  for(const j of [-1,0,1]){
    const x=-34+21*j;
    p('#36596e',x,-20,x+9,-18,x+7,22,x-2,16);
    hook(cold,7,x,10,x-3,-11,x+3,-31);
  }
  pair(()=>{hook(frost,10,8,48,52,72,93,24);p(ice,18,29,57,65,90,25,49,43)});
  ring(cold,4,53,0,29,38,.21*t);fleck(ice,53,0,23+4*t);halo(frost,53,0,30);
  for(let i=0;i<3;i++)gem(frost,54+8*t,-28+i*28,6);
}
function crystal(d:Brush){
  const {t,at,ring,p,l,fleck,halo}=d;
  p(basalt,-84,0,-47,-55,10,-75,68,-57,79,4,64,47,11,75,-51,49);
  for(let i=-2;i<=2;i++)at(33,i*13,-i*.47,()=>{
    const n=141-24*Math.abs(i)+6*Math.sin(i+2*t);
    p('#6981ab',0,0,-38,-25,26-n,-17,-n,0,34-n,22,-40,21);
    p('#bbd2f2',0,0,-38,-19,26-n,-17,-n,0);
    l(cold,4,-n+6,1,-35,0,-4,0);
  });
  for(let j=0;j<2;j++)ring('#8fbaff',4,41,0,39+15*j+7*t,45+19*j+7*t,.15*t,-.98,1.06);
  fleck('#96baf2',39,0,28+5*t);halo('#aeecff',39,0,44);
}
study('magma_worm','Serpent','magma worm','seven tapering rings of molten armour',21,wyrm,segment);
study('bone_altar','Fixture','bone altar','skull above a stepped stone plinth',21,altar);
study('ember_rift','Fixture','ember rift','three basalt teeth around a fire vortex',21,d=>gate(d));
study('breach_scar','Fixture','breach scar','green fault splitting two dark spires',22,d=>gate(d,true));
study('rime_stone','Fixture','rime stone','three ice slots above a frozen focus',23,rime);
study('resonant_stone','Fixture','resonant stone','faceted blue spires and sound waves',22,crystal);
