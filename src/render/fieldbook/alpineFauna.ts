import {wingBeat} from './wingMotion';
import {hoofPose} from './herdMotion';
import {pulseAt,swayAt} from './livingMotion';
import {study} from './passNineteen';
import type {Brush} from './portraitInk';

const sable='#493742',wing='#705346',tip='#d9b37d',sand='#b49c7c',rock='#756b60',slate='#474352';
function condor(d:Brush){
  const {t,dark,bone,at,pair,oval,p,b,hook,fleck}=d;
  // A short pair of strokes gives way to a long, banked soar.
  const w=wingBeat(d.phase,3,1),level=pulseAt(d.phase,3.14,2);
  for(let j=-2;j<=2;j++)hook(j%2?sable:wing,18,-28,6*j,-62,j*10,-96+j*j*4,j*(14+5*level)+16*w.bank);
  pair(s=>{
    at(4,12,.21*t+.21*w.sweep+.14*s*w.bank,()=>{
      for(let i=0;i<7;i++){
        const x=-102+14*i+(i-3)*3*level+12*w.tip,y=51+i*15+6*w.fan;
        hook(sable,23,-4,29+i*8,x+21,y+7,x,y-15);
        hook(tip,5,-3,29+i*8,x+29,y,x,y-15);
      }
      b(wing,42,-6,52,36,24,110,-33,111,-61,52,-49,9);
      hook(sand,17,34,17,44,69,1,99);
      for(let i=0;i<3;i++)hook(sable,13,11,27+i*15,-21,30+i*16,-61+i*9,51+15*i);
    },1,1-.26*w.fold-.1*s*w.bank);
  });
  oval(sable,-8,0,51,24);
  hook(wing,22,13,0,-13,0,-62,0);
  pair(()=>{
    for(let i=0;i<3;i++)oval(bone,25,8+11*i,17,10,.23*i);
  });
  oval('#b56854',56+5*t,0,27,21);
  pair(()=>{fleck(dark,68+5*t,12,5);hook(tip,5,69+5*t,8,48,10,49,16)});
  at(72+5*t,0,0,()=>{
    p(tip,0,-9,18,-10,33,-1,29,13,22,4,1,10);
    hook(bone,7,3,-6,31,-11,32,7);
  });
}
function crag(d:Brush){
  const {t,bone,glow,at,pair,e,oval,p,b,l,cord,fleck}=d;
  pair(s=>{
    for(const j of [-1,1]){
      const step=hoofPose(d,s,j,22,12*j*t*s);
      const x=45*j-8+step.reach,y=61-12*step.lift;
      cord(rock,22,d.stride===undefined?x:45*j-8,23,x-10,y-10,x,y+2);
      oval(sand,x,y,20,14);
      for(let i=-1;i<=1;i++)p(slate,x+8,y-6+i*7,x+23,y-2+i*7,x+8,y+1+i*7);
    }
  });
  oval(rock,-12,0,76,54+2*t);
  at(70+5*t,0,.07*t,()=>{
    b(rock,-33,0,-13,-39,39,-17,59,0,39,17,-13,39);
    oval(slate,41,0,12,15);pair(()=>{
      fleck(glow,18,16,5);p(sand,-23,7,-15,26,28,11,16,4);
      e('#241e29',46,7,3);
    });
  });
  for(let i=0;i<3;i++){
    const x=-60+i*37+6*swayAt(d.stride??d.phase,(2-i)*.85);
    pair(()=>{
      p(slate,x+27,0,x+18,40,x-13,60,x-34,13);
      p(rock,x+22,0,x+9,31,x-17,46,x-25,9);
      p(sand,x+9,31,x-17,46,x-11,17);
    });
    p(slate,x+33,3,x+14,-21,x-14,-29,x-41,4,x-18,33,x+11,26);
    p(rock,x+27,5,x+9,-16,x-12,-25,x-32,0,x-9,20);
    p(sand,x+27,5,x-11,-6,x-32,0,x-12,-25,x+9,-16);
    l(bone,3,x-28,-1,x-11,-21,x+5,-15);
  }
}
study('crag_condor','Highland','soaring condor','splayed outer feathers and an ivory ruff',21,condor);
study('boulderback','Highland','stone-backed grazer','a moving ridge of fractured granite',33,crag);
