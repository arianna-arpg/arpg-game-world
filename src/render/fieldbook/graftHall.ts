import {study} from './passFourteen';
import {cycleProgress,footfall,processionStep,pulseAt,swayAt,threadFlow} from './livingMotion';
import type {Brush} from './portraitInk';
import {cranium,ribs,limbs} from './bladeCourt';

const sage='#75b29c',moss='#42665d',ash='#453345',blood='#962f51',red='#d45b74',brass='#bf915b',iron='#5c6371',silver='#aaa9a5',bonewhite='#fae4bf',teal='#93f2d4';
function keeper(d:Brush){
  const {t,bone,at,pair,e,oval,ring,p,l,cord,fleck}=d;
  const beat=d.phase,inspect=pulseAt(beat,2.32,4),read=pulseAt(beat,3.74,7);
  pair(s=>{
    const breeze=6*s*swayAt(beat,1.72);
    p(moss,16,2,-29,42,-82,51+breeze,-98,24+breeze,-76,-1);
    p(sage,0,0,-33,28,-79,33+breeze,-88,14+breeze,-63,0);
    const x=32+8*s*t+(s<0?33*inspect:13*read);
    const y=57+(s<0?-10*inspect:7*inspect);
    cord(moss,19,-18,32,0,55,x,y);
    oval(sage,-6,44,23,16,.4);oval(bone,x,y,11);
    if(s>0){
      at(beat===undefined?32:x,y,-.21*read+.13*swayAt(beat,1.3),()=>{
        cord('#775343',7,-121,1,54,0);
        at(56,0,.1*t,()=>cranium(d,teal,.54));
        if(read>.01)d.halo(teal,61,0,33*read);
      });
    }else{
      at(x-13,y+4,.18*t-.4*inspect,()=>{
        p(brass,-36,-14,15,-20,24,11,-31,20);l(moss,5,-19,-14,-14,17);
        if(inspect>.01)d.halo(teal,7,0,30*inspect);
        at(0,0,.38*inspect,()=>{
          cord(bone,6,-3,2,12,-3);oval(bone,15,-4,4);
        });
      });
    }
  });
  at(0,0,-.39*inspect+.21*read,()=>{
    p(sage,-49,0,-12,-33,20,-38,51,-20,54,18,20,38,-12,32);
    e('#233436',32,0,25,27);ring('#c9ecd5',4,35,0,25,29,0,1.7,4.6);
    pair(()=>fleck(teal,42,11,4.5+2*read));
    l(moss,4,1,-28,-14,-3,-39,1);
  });
}
function lord(d:Brush){
  const {t,bone,at,pair,oval,p,hook,gem}=d;
  const beat=d.phase??d.stride,spread=pulseAt(d.phase,2.48,4);
  const fold=13*swayAt(beat,1.62);
  processionStep(d,ash,51);
  p('#5d4538',20,0,-40,-63,-93,-44+fold,-72,-11,-116,18+fold,-61,49,-28,42);
  ribs(d,-9,5,1.19);
  limbs(d,s=>[45+t*s*21+16*spread,64+16*spread,-.24*t+.27*spread],s=>{
    for(let i=-1;i<=1;i++){
      const grip=13*pulseAt(beat,3.07+i*.21+s*.27,6);
      hook(bonewhite,7,5,i*5,30,16*i,42-grip,9*i+4-grip);
    }
  });
  pair(s=>{
    // Open the three spines in sequence, always pinned at the brass boss.
    for(let j=0;j<3;j++){
      const fan=pulseAt(d.phase,2.23+.38*j+.18*s,6);
      const turn=-(j-1)*.39*fan+.15*s*swayAt(d.stride,.47*j);
      at(-10,33+j*8,turn,()=>hook(bone,13,0,0,-27,6,-56-j*9,1+j*15));
    }
    oval(ash,-11,46,16);gem(brass,-9,45,13);
  });
  at(32+7*spread,0,-.14*t+.13*swayAt(beat,1.4),()=>{
    cranium(d,'#efad49',1.12);
    pair(()=>{
      hook(bonewhite,16,-12,24,-43,47,-54,66);
      hook(brass,6,-18,20,-28,37,-42,42);
    });
    p(brass,-24,0,-32,24,-9,14,-5,0,-9,-14,-32,-24);
  });
}
function weaver(d:Brush){
  const {t,bone,at,pair,e,ring,p,l,cord,fleck}=d;
  const beat=d.stride??d.phase;
  const stitch=pulseAt(d.phase,2.5,4),pull=pulseAt(d.phase,4.32,4);
  // The needle eye and skull stay in their respective hand frames.
  const grip=(s:number):[number,number,number]=>[
    53+s*21*t+(s>0?14:27)*stitch-9*s*pull,
    52-(s>0?16:24)*stitch+20*pull,
    .2*t-(s>0?1.48:.45)*stitch+.31*pull-.14*swayAt(d.stride,1.2),
  ];
  processionStep(d,ash,45);
  const train=10*swayAt(beat,1.3);
  p('#52213f',6,1,-57,-51,-119,-31+train,-94,2+train,-118,34+train,-43,45);
  pair(s=>{
    const [x,y,a]=grip(s);
    const hem=7*t*s+s*train;
    p(blood,23,24,-20,53,-109,51+hem,-83,16+.65*s*train,-27,5);
    l(red,6,-24,33,-54,37+.31*s*train,-97,39+t*6*s+s*train);
    const shift=(j:number)=>j*(s*train+6*t*s)/4;
    if(beat===undefined)cord(red,5,2,8,-56,0,-80,83,x-17,83,x+17,53);
    else{
      const eye=s>0?10:13;
      threadFlow(d,red,'#ffbeab',4,cycleProgress(beat,2.58+.21*s),x+eye*Math.cos(a),y+eye*Math.sin(a),
        -20,141+15*stitch-65*pull,-81,41+shift(3));
    }
    for(let j=0;j<4;j++){
      const offset=beat===undefined?0:shift(j);
      l(bone,3,-32-j*14,23+offset,-39-j*14,41+offset);
    }
  });
  limbs(d,grip,s=>{
    if(s<0)at(13,0,.25*t,()=>cranium(d,'#fa759d',.51));
    else {p(silver,2,-5,62,0,2,6);ring(ash,3,10,0,4)}
  });
  at(16,0,.12*t,()=>{
    p(blood,-44,0,8,-34,42,-25,56,0,36,28,0,37);
    e(ash,28,0,23,25);pair(()=>fleck('#ff799b',38,11,4));
    for(let j=-1;j<=1;j++)l(bone,3,-8+5*j,8*j,7+6*j,8*j-7);
  });
}
function ward(d:Brush){
  const {t,at,pair,layer,oval,p,l,cord,hook,gem}=d;
  const guard=pulseAt(d.phase,2.14,4),set=pulseAt(d.phase,3.45,6);
  const walk=swayAt(d.stride,-1.45);
  processionStep(d,iron,49);
  ribs(d,-7,4,1.13);
  pair(()=>{oval(iron,-12,43,26,21);hook(silver,9,6,42,-21,26,-52,51)});
  limbs(d,s=>s<0?[29-16*t+26*guard+14*walk,59-7*guard,.14*t-.21*guard]:
    [29+16*t-18*guard-14*walk,59+8*guard,.14*t+.34*guard-.31*set+.18*walk],s=>{
    if(s<0)layer('board',()=>at(0,22,.08*t+.17*walk,()=>{
      p(iron,-53,-9,-28,-23,43,-20,65,0,38,24,-32,23);
      p(silver,-37,-5,-17,-15,36,-13,52,0,23,16,-23,14);
      l(iron,6,27,-15,25,14);l(iron,6,-22,0,40,0);gem(brass,9,0,12);
      if(set>.01)d.halo(brass,9,0,24*set);
    }));
    else {cord(ash,7,-27,0,60,0);oval(iron,53,0,19,22);for(const j of [-1,0,1])l(silver,5,43+9*j,-13,52+9*j,12)}
  });
  layer('head',()=>at(29-7*guard,0,.14*t-.24*guard,()=>{
    cranium(d,teal,1.07);
    p(iron,-39,0,-19,-30,9,-29,-5,1,8,31,-17,33);
    l(silver,6,-14,-24,-22,-2,-13,26);
  }));
}
function graft(d:Brush){
  const {t,bone,at,pair,e,oval,p,b,l,cord,hook,fleck}=d;
  const rot='#95ae89',mauve='#865768';
  const phase=d.phase??d.stride;
  const bite=pulseAt(phase,3.38,7);
  b(rot,-93,-67,-16,-74,46,-48,64,2,22,73,-63,77,-106,18);
  ribs(d,-40,3,1.09);
  cord(mauve,6,-67,-55,-11,-17,-46,32,-47,66);
  for(let j=0;j<5;j++)l(ash,4,-38-4*j,-20+j*16,-14-5*j,-12+j*16);
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const x=60+(step?step.reach*(s>0?21:31):s*17*t);
    const bend=step?step.lift*15:6*swayAt(phase,1.4*s);
    if(s>0){
      cord(rot,37,-12,29,-26,76+bend,x,71);
      oval(rot,x,70,25,23);
      for(let j=-1;j<=1;j++)hook(bone,8,x+5,73+j*10,x+29,74+j*11,x+36-bite*10,60+j*8-bite*8);
    }else{
      const elbow=-47+12*swayAt(d.stride,1.18),y=78+bend;
      cord(bone,10,-23,24,elbow,y);oval(bone,elbow,y,9);cord(bone,10,elbow,y,x,y);
      l(bone,5,elbow+7,y+10,x,y+9);oval(bone,x,y+3,16,13);
      for(let j=-1;j<=1;j++)l(bone,7,x+5,y+3+j*6,x+33,y+5+j*9+bite*12);
    }
  });
  at(-21+7*swayAt(phase,1.72),-47-7*bite,-.36+.37*swayAt(phase,.65),()=>cranium(d,teal,.74));
  at(27+t*7+12*bite,3,.12*t+.12*swayAt(phase,2.1),()=>{
    oval(rot,0,0,46,43);
    pair(()=>{e(ash,14,23,10,7);fleck(teal,17,21,5)});
    const jaw=8*pulseAt(phase,2.29)-6*bite;
    p(ash,21,-13,47,-27-jaw,69,-11-jaw,61,16+jaw,31,21);
    for(let j=-2;j<=2;j++)hook(bone,7,28+Math.abs(j)*3,8*j,46,j*6,51+t*4,j*(9+jaw*.42)-6);
    l(mauve,5,-31,-24,-13,0,-25,31);
    for(const j of [-1,0,1])l(ash,3,-28,16*j,-9,16*j-2);
  });
}
study('amalgam_necromancer','Upright','the Bonewright','green mantle and specimen case',18,keeper);
study('amalgam_bonelord','Upright','bone collector','splayed bone fans and hooked fingers',29,lord);
study('amalgam_fleshweaver','Upright','fleshweaver','threaded needle and stitched train',22,weaver);
study('amalgam_gravewarden','Upright','gravewarden','slab shield and fluted hammer',23,ward);
study('amalgam_horror','Upright','stitched giant','grafted skull and mismatched arms',34,graft);
