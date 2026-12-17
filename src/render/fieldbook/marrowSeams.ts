import {study} from './passSeventeen';
import type {Brush} from './portraitInk';
import {prism} from './crystalScore';
import {shoot} from './groveMarkers';

export const essence='#bcffd9',kelp='#468673',pool='#28615e';
const violet='#aa76ab',mauve='#e097bb',slate='#493750',cinder='#533137',ash='#84534a';

// Branching mineral veins repeat on all seven sites and the animals drawn to them.
export function stream(d:Brush,x:number,y:number,a:number,col=essence,k=1){
  const {t,at,shade,l,hook,fleck}=d;
  at(x,y,a,()=>{
    l(shade(col,.69),7,-3,1,22,0,30,-9,60,2);
    l(col,3,0,0,23,0,31,-9,60,2);
    hook(col,4,22,0,27,9,49,14);
    fleck(col,58+4*t,2,5);
  },k);
}
export function flute(d:Brush,x:number,y:number,a:number,k:number,col:string,lip:string){
  const {at,tint,shade,e,ring,b,hook}=d;
  at(x,y,a,()=>{
    b(col,-18,14,-9,-19,-20,-43,19,-43,9,-17,21,10);
    hook(tint(col),4,-10,-41,-5,-28,-10,4);
    e(shade(col,.78),0,-39,19,11);
    ring(lip,5,0,-39,18,10);
  },k);
}
function spring(d:Brush){
  const {t,oval,ring,p,hook,fleck,halo}=d;
  p(kelp,-88,-8,-56,-49,35,-50,84,-19,74,38,25,63,-43,58,-77,38);
  oval(pool,-3,3,75,42);
  ring('#8fd6aa',8,0,-2,71,42);
  for(const [x,y,a,k] of [[-45,15,-.58,.78],[-1,-1,.16,1.32],[43,22,.78,.87]]){
    flute(d,x,y,a,k,'#6cb58b',essence);
    const u=x+45*k*Math.sin(a),v=y-42*k*Math.cos(a);
    hook(essence,6,u,v,u+21*t,v-20,u+8*t,v-26-14*k);
    fleck(essence,u+8*t,v-27-17*k,4);
  }
  prism(d,'#99d6ae',-38,41,36,16,-.56);
  prism(d,'#d5ffde',-1,38,55,20,.18);
  prism(d,'#85d5bf',38,45,46,17,.59);
  stream(d,-32,48,.11);halo(essence,-1,-2,44+t*10);
}
function bole(d:Brush){
  const {t,at,e,oval,ring,p,l,hook}=d;
  const wood='#805037';
  for(const a of [.21,.89,1.51,2.13,2.99,3.38]){
    at(0,4,a,()=>{
      hook(wood,29,22,0,78,-14,100,9);
      hook('#b17840',10,42,-4,68,-6,75,-31);
    });
  }
  p(wood,-57,39,-49,-42,28,-57,55,-28,57,33,23,52,-18,46);
  for(let j=-2;j<=2;j++)hook('#b37344',11,j*20,-25,14*j,19,26*j,39);
  oval('#563a2b',-2,-33,56,37);
  oval('#cc8e4b',-2,-34,48,30);
  for(let i=1;i<=3;i++)ring('#925236',3,-6,-33,13*i,8*i,-.12);
  l('#66442c',4,35,-52,14,-33,28,-29);
  shoot(d,-40,-45,-2.65+.13*t,.69);shoot(d,-38,-45,-1.76-.13*t,.73,'#8bbc58');
  for(const [x,y,w] of [[35,26,21],[23,10,14],[46,1,16]]){
    oval('#f3d289',x,y,w,w*.55);e('#b87935',x,y-3,w*.88,w*.4);
  }
  stream(d,-27,-6,1.96,'#c7fc82',.75);
}
function gloom(d:Brush){
  const {t,ring,p,gem,halo}=d;
  p(slate,-77,-20,-26,-49,65,-40,83,4,62,44,17,65,-43,58,-71,33);
  p('#2a2037',-66,-14,-37,-29,39,-34,64,-18,47,25,0,39,-52,21);
  for(const [x,a,h] of [[-41,-.34,76],[45,.43,94],[-16,-.18,47]]){
    prism(d,'#6d5187',x,12,h,20,a);
  }
  halo('#de8aff',9,-20,49);gem('#dfa9ff',9,-16+t*13,28,1.61+.22*t);
  ring('#d9bcff',4,0,-12,87,36,-.3+t*.19,.1,3.6);
  ring('#9367a6',3,0,-12,87,36,-.3+t*.19,4.78,6.38);
  stream(d,-39,39,.2,'#c591ff',.98);
}
function spore(d:Brush){
  const {t,oval,b,l,hook,fleck}=d;
  b('#cfb9ac',-40,63,-14,15,-25,-20,26,-17,13,15,36,64);
  l('#937279',4,-17,53,-3,33,-5,22);
  oval('#684060',0,3,87,42);
  for(let j=-4;j<=4;j++)l('#d593b0',4,j*9,14,j*16,33-j*j*.66);
  b(violet,-95,12,-66,-57,-18,-77,46,-68,78,-35,91,17,42,22,5,33,-56,17);
  for(const x of [-48,-17,18,46])hook('#dfa0cf',8,x*.6,-42,x,6,x*1.54,13);
  for(const [x,y,k] of [[-36,-14,.72],[2,-25,.99],[42,1,.65]]){
    flute(d,x,y,x*.008,k,'#8e5d91',mauve);
    for(let i=0;i<2;i++)fleck('#ffddbb',x*1.29+8*t+14*i,y-(55+16*i+8*t)*k,5-i);
  }
  stream(d,-37,9,.19,'#fbc8ce',.87);
}
function seam(d:Brush){
  const {t,glow,p,l,hook,fleck,halo}=d;
  p(cinder,-103,13,-65,-35,-19,-55,38,-52,99,-13,82,32,46,51,-44,62,-81,38);
  p(ash,-96,5,-55,-35,-11,-52,28,-20,6,-14,-24,8,-42,-4);
  p('#663942',-9,23,27,4,50,12,94,-10,71,36,29,44);
  p('#e44924',-99,9,-42,-7,-22,1,11,-20,43,-8,93,-11,49,12,15,5,-16,29,-44,14);
  l('#ffb33a',10,-84,7,-46,0,-22,19,11,-13,38,9,77,-7);
  l(glow,4,-84,7,-46,0,-22,19,11,-13,38,9,77,-7);
  hook('#ff862b',8,-20,9,-40,42,-15,51);
  stream(d,12,-7,-1.1,'#ffa530',.8);
  for(let j=-2;j<=2;j++)fleck('#ffcd48',25*j+8*t,-28-(j%2)*14-(j+3)*t*6,4);
  halo('#ff7132',-20,1,46+t*12);
}
function brine(d:Brush){
  const {t,oval,ring,p}=d;
  p('#416268',-81,12,-66,-22,-41,-47,17,-31,73,-39,87,21,38,63,-25,54,-62,68);
  oval('#58aeaf',-3,5,72,40);
  ring('#a8f4ea',6,0,5,67,34);
  for(const [x,y,a,k] of [[-56,10,-.43,.78],[-31,-16,-.16,1.2],[42,-7,.28,.83],[58,32,.61,.54]]){
    flute(d,x,y,a,k,'#368788','#95e8d7');
    ring('#ddffff',3,x+40*a+7*t,y-39*k-16-9*t,6);
  }
  oval('#dce7cd',5,24,26,22,-.3);
  for(let i=0;i<2;i++)ring('#659999',4,3,24,9+8*i,7+7*i,-.2,.1,5.76);
  stream(d,13,44,-.28,'#bdf6e3',.86);
}
function bloom(d:Brush){
  const {t,at,oval,b,hook,fleck}=d;
  for(let i=0;i<8;i++)at(0,0,.785*i,()=>{
    const col=i%2?'#b75055':'#913a52';
    hook(col,26,12,1,59,-26,89,t*12);
    hook('#e88781',10,47,-6,75,4,82,29);
    if(i%2)stream(d,28,-9,.1,'#ffb0a0',.68);
  });
  for(let i=0;i<5;i++)at(0,0,1.256*i+.11*t,()=>{
    b('#c97376',-7,0,18,-28,54,-21,79,0,39,22,8,18);
    hook('#efa699',11,6,-4,29,-22,56,-9);
    oval('#a92646',45,1,14+t*3,13);
  });
  oval('#8f2743',1,0,28,23);
  for(const [x,y] of [[-8,-7],[-3,11],[11,-1]])oval('#ff9d89',x,y,10+2*t);
  hook('#ffd6bc',6,4,-4,0,-50,16+t*20,-96);
  fleck('#ffcdab',16+t*20,-96,6);
}
study('marrow_wellspring','Extraction','marrow vent','three pale chimneys and a green seam',30,spring);
study('marrow_bole','Extraction','sapheart stump','cut rings and shelf fungus',30,bole);
study('marrow_gloamheart','Extraction','gloam geode','a shard suspended in a violet orbit',28,gloom);
study('marrow_sporecrown','Extraction','vented mushroom','a gilled cap with hollow vents',29,spore);
study('marrow_cinderseam','Extraction','split basalt','a glowing fault in the rock',30,seam);
study('marrow_brinepool','Extraction','brine pool','a pale spiral between bubbling vents',29,brine);
study('marrow_gorebloom','Extraction','blood flower','five blisters and a pale filament',28,bloom);
