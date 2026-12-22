import {study} from './passNineteen';
import {footfall,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';

const bark='#764633',cut='#c6884c',pith='#edbd72',moss='#568238',leaf='#9cbb4b',shadeWood='#4e322b';
function spray(d:Brush,x:number,y:number,a:number,k=1){
  const {at,b,l}=d;
  const wind=d.phase??d.stride;
  const delay=.026*x+.014*y;
  at(x,y,a+.22*swayAt(wind,delay),()=>{
    for(let i=-1;i<=1;i++){
      const u=41-12*Math.abs(i),v=23*i+9*swayAt(wind,delay+.7*i);
      b(i===0?leaf:moss,-5,0,12,v-15,u+8,v,18,v+11);
      l('#c9d971',2,2,0,u-2,v);
    }
  },k);
}
function grain(d:Brush,x:number,y:number,k=1){
  const {at,oval,ring,l}=d;
  at(x,y,0,()=>{
    oval(cut,0,0,22,27);ring(pith,3,0,0,16,21);
    ring(bark,3,-2,2,9,13);l(shadeWood,3,3,-10,9,-11,7,-16,14,-23);
  },k);
}
function bough(d:Brush){
  const {t,at,p,l,cord,hook}=d;
  // A short broken branch continues under the base of the elbow.
  p(shadeWood,-73,-99,-36,-104,-40,-39,11,-16,25,26,-34,24,-84,-24);
  l(bark,26,-57,-88,-65,-19,-23,7,15,5);
  hook(cut,11,-62,-91,-79,17,5,7);
  grain(d,-59,-90,.8);
  at(0,0,.26*t,()=>{
    for(let j=-1;j<=1;j++){
      const y=j*31+12*swayAt(d.phase,j*.86);
      cord(bark,14,-12,1,25,6,52,y,88,y+j*10);
      hook(pith,10,80,y+j*9,104,y+j*7,117-13*Math.abs(j)-16*pulseAt(d.phase,j*.86),y-11);
      hook(cut,9,55,y,74,y+j*21,65,y+j*39);
    }
    p(bark,-41,7,1,-24,44,-27,28,-3,56,22,13,16,-6,27);
    l(cut,6,-25,3,6,-5,30,-19);
    spray(d,15,14,1.19,.84);spray(d,23,-18,-1.03,.65);
  });
}
function ward(d:Brush,elder=false){
  const {t,glow,pair,e,p,b,l,cord,hook}=d;
  pair(s=>{
    for(let j=0;j<3;j++){
      const step=d.stride===undefined?undefined:footfall(d.stride,s,j,.28);
      const reach=step?27*step.reach:0,lift=step?18*step.lift:0;
      const y=18+j*16,tip=11*swayAt(d.phase,s+j*.9);
      hook(j===0?moss:bark,20,-22,y,-76+reach*.5,y+36-lift,-120+j*13+reach,9+j*31+s*10*t+tip-lift);
      hook(leaf,5,-21,y+5,-71+reach*.5,y+42-lift,-129+j*17+reach,18+j*30+s*t*12+tip-lift);
    }
    if(elder){
      cord(bark,27,-7,37,18,69,43,77);
      hook(cut,13,28,68,45,75,57,109);
      l(cut,6,-6,41,9,67,34,73);
      spray(d,34,80,2.31,.64);
      spray(d,-19,57,2.5+.08*t,1.22);
    }else{
      const x=45+13*s*t+10*swayAt(d.phase,s*1.25);
      cord(bark,23,2,39,-28,68,x,71);
      for(let i=-1;i<=1;i++)hook(cut,12,x-11,71+i*8,x+30,68+i*18,x+56-i*i*7-18*pulseAt(d.phase,i*.7+s),50+i*24+7*swayAt(d.phase,i+s));
      grain(d,-17,63,.8);spray(d,-17,63,2.8,.96);
    }
  });
  b(shadeWood,-85,0,-47,-67,26,-54,74,-33,80,0,71,41,-17,60,-64,42);
  pair(()=>{
    p(bark,53,8,4,53,-56,52,-18,37,-75,25,4,4);
    hook(cut,10,31,14,-26,51,-71,23);
    spray(d,-35,40,2.04,.77);
    p(cut,78,4,34,39,47,20,12,26,34,5);
    e(shadeWood,49,18,13,8,-.35);
    e(glow,51,17,elder?10:7,(elder?3:5)*(1-.89*pulseAt(d.phase,3.9,14)),-.38);
    hook(bark,10,46,8,22,15,15,35);
    if(elder)hook(pith,10,55,22,73,38,90,16);
  });
  p(bark,-73,0,-27,-20,18,-14,66,0,21,14,-29,20);
  hook(cut,8,37,0,-7,2,-56,-4);
  if(elder){
    grain(d,-23,1,1.33);
    const sap=pulseAt(d.phase,1.2,3);
    if(sap>0)d.halo(leaf,-23,1,39*sap);
    spray(d,-40,-12,-2.14,.92);
    for(let i=0;i<3;i++)hook(moss,8,57,7*i-7,88,2*i,105-i*6,14*i-21+6*t+12*swayAt(d.phase,.7*i));
  }else{
    pair(()=>hook(pith,7,-33,18,3,26,32,6));
    hook(cut,13,48,0,77,1,91,4*t);
  }
}
function sapling(d:Brush){
  const {t,glow,pair,p,cord,hook,fleck}=d;
  pair(s=>{
    const foot=d.stride===undefined?undefined:footfall(d.stride,s,0);
    hook(bark,10,-23,11,-67,44,-98+22*(foot?.reach??0),foot?53-19*foot.lift:21+15*s*t);
    cord(bark,10,4,16,-23,52,28+s*15*t,59);
    for(let j=-1;j<=1;j++)hook(cut,6,23+s*t*15,59,39,57+j*12,63+s*6*t,52+j*14+11*swayAt(d.phase,.9*j+s));
  });
  p(bark,-63,-17,9,-36,49,-24,65,0,49,24,9,36,-63,17);
  pair(()=>{
    hook(cut,10,47,17,26,37,-56,15);
    fleck(glow,44,13,7);
  });
  grain(d,-48,0,.9);spray(d,-42,1,3.14+.23*t,1.31);
  hook(cut,9,-21,0,23,-9,25,5);
}
function twig(d:Brush){
  const {t,glow,at,pair,p,cord,hook,fleck}=d;
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const snap=pulseAt(d.phase,s*.92,9);
    at(-4,11,.23*t*s+.24*snap-.36*(step?.reach??0),()=>{
      cord(bark,8,0,0,-23,50,30,66);
      hook(bark,8,-13,51,-3,71,-18,93-13*(step?.lift??0));
      hook(cut,7,22,63,42,70,56-15*snap,52-15*snap);
      hook(cut,8,-10,33,-48,41,-81,28);
    });
    hook(cut,8,-38,11,-66,27,-89,3+s*13*t);
  });
  p(bark,-78,1,-49,-17,10,-28,37,-14,76,-44,48,2,84,28,28,19,-9,24,-46,17);
  hook(cut,11,-55,0,13,-25,62,19);
  grain(d,-57,0,.54);pair(()=>fleck(glow,18,12,6));
  spray(d,-20,-39,-2.05,.47);
}
function roots(d:Brush){
  const {t,glow,at,oval,cord,hook,fleck}=d;
  for(let i=0;i<8;i++)at(0,0,i*.785+.16*t+.14*swayAt(d.phase,.785*i),()=>{
    const y=26+17*t*(i%2?1:-1)+24*swayAt(d.phase,.785*i+1);
    cord(i%2?bark:cut,14,-9,-13,19,-47,59,-34,81,y);
    hook(cut,12,80,y,91,y+32,55,y+53);hook(bark,6,67,-17,108,3,119,-23);
  });
  for(let j=0;j<4;j++)at(0,0,1.56*j,()=>cord(j%2?bark:cut,14,-59,3,-28,41,12,7,30,-49));
  oval(shadeWood,19,0,25,22);
  for(const [x,y] of [[24,10],[29,-7],[9,-5]])fleck(glow,x,y,6+5*pulseAt(d.phase,.18*y));
}
study('sylvan_sapling','Sylvan','young treant','a soft green shoot and twig fingers',14,sapling);
study('twig_snarl','Sylvan','broken sprig','a split wooden beak and a single bud',17,twig);
study('treant_warden','Sylvan','bark sentinel','branch fingers and sunlit knots',32,d=>ward(d));
study('root_snarl','Sylvan','coiled roots','a clutch of eyes between twisting roots',25,roots);
study('elder_treant','Sylvan','walking grove','an old heartwood scar and two breaking arms',59,d=>ward(d,true));
study('treant_bough','Sylvan','elder branch','leafy elbow and forked wooden fingers',32,bough);
