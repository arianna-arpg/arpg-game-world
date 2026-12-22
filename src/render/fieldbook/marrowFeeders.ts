import {wingBeat} from './wingMotion';
import {footfall,grubRing,pulseAt,swayAt} from './livingMotion';
import {study} from './passSeventeen';
import type {Brush} from './portraitInk';
import {essence,kelp,flute,stream} from './marrowSeams';

const bonegreen='#d8f3c7',moss='#839858',mire='#657b44',rose='#a14c57';
function moth(d:Brush){
  const {t,dark,glow,at,pair,e,oval,b,l,hook,fleck}=d;
  const w=wingBeat(d.phase,4,.32);
  pair(s=>{
    at(-9,6,d.phase===undefined ? .31*t : .34*w.sweep+.075*s*w.bank,()=>{
      at(0,0,.23*(w.tip-w.sweep),()=>{
        hook(kelp,15,-16,10,-41,83,-117+15*w.tip,109+15*w.fan);
        b('#83c2a6',-1,4,-66,12,-99,70,-41,90,5,42);
      },1,1-.18*w.fold);
      b(bonegreen,43,-7,-52,12,-44,89,9,119,61,135,46,78,71,27);
      l(kelp,5,0,12,47,63,12,108);
      stream(d,13,18,1.62,kelp,1.02);
      oval('#4b786e',18,83,13,19,.62);oval(essence,20,82,7,11,.62);
      at(0,0,.23*(w.tip-w.sweep),()=>{
        for(let i=0;i<3;i++)fleck('#ffedbb',-38-13*i,60-i*4,5);
      },1,1-.18*w.fold);
      if(d.phase!==undefined)d.halo(essence,20,82,5+22*pulseAt(d.phase,s*.65,4));
    },1,1-.47*w.fold);
    for(let j=0;j<3;j++)hook('#bd936e',5,28-j*13,9,70-j*15,35,73-j*15,48+t*s*8);
    const u=42+t*s*12+9*w.tip;
    hook(essence,6,45,9,103,17,114,u);
    fleck(essence,114,u,5);
    if(d.phase!==undefined)d.halo(essence,114,u,5+14*pulseAt(d.phase,1.5+s*.65,4));
  });
  oval(mire,-19,0,54,15);
  for(let i=0;i<3;i++)l(essence,4,-14-14*i,-11,-23-14*i,0,-15-14*i,11);
  oval(bonegreen,19,0,25,21);oval(kelp,44,0,19);
  pair(()=>{fleck(dark,51,13,7);e(glow,55,12,2.6)});
}
function leech(d:Brush){
  const {t,dark,bone,at,pair,e,oval,hook,fleck}=d;
  const grip=pulseAt(d.stride,1.2,3)+pulseAt(d.phase,.78,5);
  const curl=d.phase===undefined?t:.12*t;
  for(let i=9;i>=0;i--){
    const {swell,shift}=grubRing(d.phase,d.stride,9-i);
    const q=i*.69+curl*.89,x=56-i*18+shift,y=Math.sin(q)*27;
    at(x,y,-.64*Math.cos(q),()=>{
      const h=(31-i*2)*(1+swell);
      oval(i%2?mire:moss,0,0,22,h);
      hook(bonegreen,5,-6,-h*.64,7,-h*.41,0,h*.63);
    });
  }
  at(72+grubRing(d.phase,d.stride,9).shift,26*Math.sin(.89*curl),-.29*curl,()=>{
    oval(rose,0,0,30,36);e('#421e33',6,0,21+4*grip,26+5*grip);
    for(let j=0;j<3;j++)at(6,0,j*2.094+.16*t+.36*grip,()=>{
      hook('#e89c92',9,16,7,22,-11,4,-17);
      hook(bone,5,11,-11,5,-4,9-6*grip,0);
    });
    pair(()=>{oval('#c1c388',-5,30,11);fleck(dark,1,30,6)});
  });
}
function burrower(d:Brush){
  const {t,dark,bone,pair,p,b,cord,hook,fleck}=d;
  const sand='#c7a171',snap=pulseAt(d.phase,2.2,6);
  pair(s=>{
    for(let j=0;j<5;j++){
      const step=d.stride===undefined?undefined:footfall(d.stride,s,j,.52);
      const x=-71+29*j,u=step?step.reach*21:d.phase===undefined?(j%2?1:-1)*t*s*14:0;
      const lift=17*(step?.lift??0);
      cord('#92613f',8,x,18,x-7,47,x+u,65-lift);
      hook('#e3c391',8,x+u,65-lift,x+10+u,80-lift,x+19+u,75-j*2-lift);
    }
    const gape=21*pulseAt(d.phase,1.22,5)-7*snap+7*swayAt(d.stride);
    hook('#c79765',18,51,20,114,56+6*t+gape,121,7+gape);
    hook(bone,9,87,32+gape*.5,114,29+gape,121,7+gape);
  });
  b('#785236',-119,0,-68,-43,17,-39,61,-23,61,25,-51,42,-96,27);
  for(let j=0;j<4;j++){
    const x=-66+26*j+5*swayAt(d.stride,j*.63),w=(j===0?26:37)+5*pulseAt(d.phase,3.5-j*.37,6);
    p(j%2?sand:'#dfc498',x-37,0,x-11,-w,x+15,-w+5,x+6,0,x+15,w-5,x-11,w);
    pair(()=>fleck('#906537',x-4,16,5));
  }
  p('#e7ca9b',4,0,22,-39,64,-32,86,-13,82,18,51,35,24,34);
  pair(()=>{fleck(dark,62,19,8);hook(bone,8,14,29,38,1,63,6)});
  stream(d,-75,0,.03,essence,1.18);
}
function feeder(d:Brush,tyrant=false){
  const {t,dark,bone,at,pair,e,oval,p,b,l,cord,hook,fleck}=d;
  pair(s=>{
    const y=(d.phase===undefined?24:10)*s*t;
    for(let j=0;j<2;j++){
      const sweep=y+15*swayAt(d.phase??d.stride,j*1.62+s*.61);
      hook(j?kelp:essence,16-j*4,-41,26-j*22,-91,74-j*23+y,-129-j*22,44+sweep-25*j);
      fleck(essence,-133-21*j,45+sweep-25*j,5-j);
    }
    if(tyrant){
      const x=54+t*19*s+15*pulseAt(d.phase,s*1.45,5);
      cord(kelp,24,-26,27,-16,65,x,75);
      oval(mire,x,73,24,22);hook(bonegreen,12,x+2,65,x-23,50,x-42,48);
      for(let j=-1;j<=1;j++)hook(bone,10,x+9,73+j*11,x+51,73+18*j,x+56-12*pulseAt(d.phase,s*1.45+.55,6),56+j*14+9*swayAt(d.stride,s));
    }
  });
  b(kelp,-103,4,-79,-43,-29,-66,31,-56,63,6,34,54,-32,69,-86,44);
  const phase=d.phase??d.stride,feed=pulseAt(phase,1.75,4);
  oval(tyrant?mire:'#83b485',-20,1,65,tyrant?51:58+9*pulseAt(phase,3.9,4));
  for(let i=-1;i<=1;i++)stream(d,-12,i*22,3.15+i*.26,essence,.93);
  const x=tyrant?42:26;
  at(x,0,-.08*t,()=>{
    oval(mire,-7,0,34,tyrant?53:46);
    if(tyrant){
      b(rose,3,0,11,-24,43,-23,51,0,37,27,12,23);
      oval('#da9278',32,0,17,24+5*feed);e('#441e36',36,0,12+3*feed,18+6*feed);
      pair(()=>{
        hook(bone,9,29,17,42,19,47,6);
        hook('#e8e698',10,18,24,56,38,64,13+6*t);
        p(bone,28,9,34,2,29,0);
      });
    }else{
      const y=-6*t+7*swayAt(phase,2),tip=49+30*feed;
      cord('#91515d',22,8,0,36,y,tip,2*y);
      oval('#d68285',tip,2*y,12,22+7*feed,.2*t);
      e('#4a2739',tip+2,2*y,7,16+5*feed,.2*t);l('#ffc4ac',3,tip-3,2*y+12,tip-8,2*y,tip-3,2*y-13);
      l('#dc9392',3,10,-6,26,-7+y,tip-8,-6+2*y);
    }
    pair(()=>{
      cord('#90b77e',6,13,17,35,34+6*t);
      oval('#ffc0a6',35,34+6*t,10);fleck('#551f35',39,35+6*t,6);
    });
  });
  if(tyrant){
    at(-7+4*t,0,.11*t,()=>{
      oval('#415839',-14,0,38,84);
      for(let i=-3;i<=3;i++)hook('#c2c788',6,-28,i*14,1,i*22,17,i*24);
      b(moss,14,-89,-27,-92,-73,-54,-85,-10,-66,57,-12,97,15,85,-14,0);
      for(const [u,v,k] of [[-22,-47,.62],[-48,-6,.9],[-26,38,.58]]){
        const vent=pulseAt(phase,3+v*.043,6);
        flute(d,u,v,-1.14,k*(1+.22*vent),kelp,essence);
        if(vent)d.halo(essence,u-37*k,v-16*k,27*vent);
        fleck(essence,u-52*k,v-32*k+7*t,5);
      }
      stream(d,-14,-24,1.66);fleck(bonegreen,-47,-35,6);fleck(bonegreen,-61,23,5);
    });
  }else{
    flute(d,-44,-33,-.55,.72,kelp,essence);
    for(const [u,v,w] of [[-46,23,14],[-71,11,10],[-62,38,9],[-25,46,7]])oval('#9cd4aa',u,v,w+2*t+7*pulseAt(phase,3+.035*v,6));
    hook(rose,6,24,-30,17,-47,-14,-47);fleck('#ffd3be',-14,-47,8);fleck(dark,-12,-47,4);
  }
}
study('marrow_moth','Marrow','moon moth','tailed hindwings and white feelers',10,moth);
study('marrow_leech','Marrow','ringed leech','a threefold sucker with raised eyes',18,leech);
study('seep_burrower','Marrow','tunnel beetle','ten working legs and pale jaws',17,burrower);
study('vein_glutton','Marrow','swollen siphon','an uneven trail of marrow sacs',29,d=>feeder(d));
study('marrow_tyrant','Marrow','cap tyrant','a vented mantle and long ivory claws',38,d=>feeder(d,true));
