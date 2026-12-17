import {study} from './passFifteen';
import type {Brush} from './portraitInk';
import {cranium} from './bladeCourt';

const core='#ffca66',fire='#ed662d',slag='#8a3830',basalt='#48404b',stone='#817783',ash='#2c2634',cold='#daedff';
function wyrm(d:Brush){
  const {t,bone,at,pair,e,oval,p,b,hook,fleck,halo}=d;
  pair(s=>{
    hook(fire,27,5,24,-18,91,-119,85+13*t*s);
    hook(core,12,-14,45,-36,84,-114,84+13*t*s);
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
    const w=30+6*t;
    oval(slag,0,0,w,39);e(ash,2,0,w-4,32);
    pair(()=>{for(let j=-1;j<=1;j++)hook(core,7,j*14,24-j*j*4,j*12,16,j*14+6,5+5*j*j)});
    fleck(fire,5,0,9);halo(fire,5,0,22);
  });
}
function segment(d:Brush,i:number,tip:boolean){
  const {t,pair,oval,p,hook}=d;
  if(tip)hook(fire,63,22,0,-46,4,-124,28*t);
  else oval(slag,0,0,68,59);
  pair(s=>{
    if(!tip){
      hook(fire,17,-8,40,-38,82,-81,82+11*s*t);
      hook(core,8,-19,41,-39,72,-76,81+11*s*t);
    }
    p(fire,42,0,12,57,-21,49,-68,24,-11,19);
    hook(core,9,21,44,2,52,-50,25);
  });
  p('#b43c22',-70,0,-14,-28,24,0,-14,28);
  hook(core,13,-4,0,-34,8,-75,8*Math.sin(i+t));
}
function altar(d:Brush){
  const {t,bone,at,pair,oval,ring,p,hook,gem,halo}=d;
  p('#453c42',-88,-54,-60,-86,62,-86,86,-56,86,56,62,86,-60,86,-88,54);
  p('#968674',-80,-48,-52,-75,55,-75,75,-56,75,56,47,75,-51,75,-80,48);
  oval('#392f3b',0,0,72);
  ring('#c3a789',5,0,0,63);
  for(let j=0;j<6;j++)at(0,0,1.047*j,()=>{
    gem(bone,62,0,12);gem('#633a48',62,0,6);
    halo('#d9b4ff',62,0,13+6*Math.sin(t*2+j));
    if(j%3!==0)hook(bone,8,70,41,59,21,23,26);
  });
  ring('#80526b',4,0,0,47,47,.27*t,.1,5.32);
  at(1,0,0,()=>cranium(d,'#df94f9',1.17));
  pair(()=>halo('#db95fb',23,16,15+7*t));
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
  at(0,0,.38*t,()=>{
    ring(col,4,0,0,62,62,0,.23,5.72);
    for(let j=0;j<4;j++)at(0,0,1.57*j,()=>{
      gem(light,62,0,11);gem(basalt,62,0,6);
    });
  });
  halo(col,0,0,64);
  if(scar){
    at(0,0,-.5,()=>{
      p(col,-9,-89,25,-28,7,-4,27,36,-4,89,2,38,-28,4,-9,-23);
      l(light,6,-6,-74,8,-27,-15,2,11,34,-1,68);
      ring(col,4,0,0,42+6*t,28,1+.35*t);
    });
  }else{
    for(let j=0;j<3;j++)at(0,0,.41*t+j*2.094,()=>hook(fire,22,23,2,49,47,-10,52));
  }
  fleck(light,0,0,scar?15+3*t:24+5*t);halo(light,0,0,37);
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
