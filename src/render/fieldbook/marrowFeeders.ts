import {study} from './passSeventeen';
import type {Brush} from './portraitInk';
import {essence,kelp,flute,stream} from './marrowSeams';

const bonegreen='#d8f3c7',moss='#839858',mire='#657b44',rose='#a14c57';
function moth(d:Brush){
  const {t,dark,glow,at,pair,e,oval,b,l,hook,fleck}=d;
  pair(s=>{
    at(-9,6,.31*t,()=>{
      hook(kelp,15,-16,10,-41,83,-117,109);
      b('#83c2a6',-1,4,-66,12,-99,70,-41,90,5,42);
      b(bonegreen,43,-7,-52,12,-44,89,9,119,61,135,46,78,71,27);
      l(kelp,5,0,12,47,63,12,108);
      stream(d,13,18,1.62,kelp,1.02);
      oval('#4b786e',18,83,13,19,.62);oval(essence,20,82,7,11,.62);
      for(let i=0;i<3;i++)fleck('#ffedbb',-38-13*i,60-i*4,5);
    });
    for(let j=0;j<3;j++)hook('#bd936e',5,28-j*13,9,70-j*15,35,73-j*15,48+t*s*8);
    const u=42+t*s*12;
    hook(essence,6,45,9,103,17,114,u);
    fleck(essence,114,u,5);
  });
  oval(mire,-19,0,54,15);
  for(let i=0;i<3;i++)l(essence,4,-14-14*i,-11,-23-14*i,0,-15-14*i,11);
  oval(bonegreen,19,0,25,21);oval(kelp,44,0,19);
  pair(()=>{fleck(dark,51,13,7);e(glow,55,12,2.6)});
}
function leech(d:Brush){
  const {t,dark,bone,at,pair,e,oval,hook,fleck}=d;
  // Locomotion travels along the rings of the body to the sucker.
  for(let i=9;i>=0;i--){
    const q=i*.69+t*.89,x=56-i*18,y=Math.sin(q)*27;
    at(x,y,-.64*Math.cos(q),()=>{
      const h=31-i*2;
      oval(i%2?mire:moss,0,0,22,h);
      hook(bonegreen,5,-6,-h*.64,7,-h*.41,0,h*.63);
    });
  }
  at(72,26*Math.sin(.89*t),-.29*t,()=>{
    oval(rose,0,0,30,36);e('#421e33',6,0,21,26);
    for(let j=0;j<3;j++)at(6,0,j*2.094+.16*t,()=>{
      hook('#e89c92',9,16,7,22,-11,4,-17);
      hook(bone,5,11,-11,5,-4,9,0);
    });
    pair(()=>{oval('#c1c388',-5,30,11);fleck(dark,1,30,6)});
  });
}
function burrower(d:Brush){
  const {t,dark,bone,pair,p,b,cord,hook,fleck}=d;
  const sand='#c7a171';
  pair(s=>{
    for(let j=0;j<5;j++){
      const x=-71+29*j,u=(j%2?1:-1)*t*s*14;
      cord('#92613f',8,x,18,x-7,47,x+u,65);
      hook('#e3c391',8,x+u,65,x+10+u,80,x+19+u,75-j*2);
    }
    hook('#c79765',18,51,20,114,56+6*t,121,7);
    hook(bone,9,87,32,114,29,121,7);
  });
  b('#785236',-119,0,-68,-43,17,-39,61,-23,61,25,-51,42,-96,27);
  for(let j=0;j<4;j++){
    const x=-66+26*j,w=j===0?26:37;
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
    const y=24*s*t;
    for(let j=0;j<2;j++){
      hook(j?kelp:essence,16-j*4,-41,26-j*22,-91,74-j*23+y,-129-j*22,44+y-25*j);
      fleck(essence,-133-21*j,45+y-25*j,5-j);
    }
    if(tyrant){
      const x=54+t*19*s;
      cord(kelp,24,-26,27,-16,65,x,75);
      oval(mire,x,73,24,22);hook(bonegreen,12,x+2,65,x-23,50,x-42,48);
      for(let j=-1;j<=1;j++)hook(bone,10,x+9,73+j*11,x+51,73+18*j,x+56,56+j*14);
    }
  });
  b(kelp,-103,4,-79,-43,-29,-66,31,-56,63,6,34,54,-32,69,-86,44);
  oval(tyrant?mire:'#83b485',-20,1,65,tyrant?51:58);
  for(let i=-1;i<=1;i++)stream(d,-12,i*22,3.15+i*.26,essence,.93);
  const x=tyrant?42:26;
  at(x,0,-.08*t,()=>{
    oval(mire,-7,0,34,tyrant?53:46);
    if(tyrant){
      b(rose,3,0,11,-24,43,-23,51,0,37,27,12,23);
      oval('#da9278',32,0,17,24);e('#441e36',36,0,12,18);
      pair(()=>{
        hook(bone,9,29,17,42,19,47,6);
        hook('#e8e698',10,18,24,56,38,64,13+6*t);
        p(bone,28,9,34,2,29,0);
      });
    }else{
      const y=-6*t;
      cord('#91515d',22,8,0,36,y,49,2*y);
      oval('#d68285',49,2*y,12,22,.2*t);
      e('#4a2739',51,2*y,7,16,.2*t);l('#ffc4ac',3,46,2*y+12,41,2*y,46,2*y-13);
      l('#dc9392',3,10,-6,26,-7+y,41,-6+2*y);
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
        flute(d,u,v,-1.14,k,kelp,essence);
        fleck(essence,u-52*k,v-32*k+7*t,5);
      }
      stream(d,-14,-24,1.66);fleck(bonegreen,-47,-35,6);fleck(bonegreen,-61,23,5);
    });
  }else{
    flute(d,-44,-33,-.55,.72,kelp,essence);
    for(const [u,v,w] of [[-46,23,14],[-71,11,10],[-62,38,9],[-25,46,7]])oval('#9cd4aa',u,v,w+2*t);
    hook(rose,6,24,-30,17,-47,-14,-47);fleck('#ffd3be',-14,-47,8);fleck(dark,-12,-47,4);
  }
}
study('marrow_moth','Marrow','moon moth','tailed hindwings and white feelers',10,moth);
study('marrow_leech','Marrow','ringed leech','a threefold sucker with raised eyes',18,leech);
study('seep_burrower','Marrow','tunnel beetle','ten working legs and pale jaws',17,burrower);
study('vein_glutton','Marrow','swollen siphon','an uneven trail of marrow sacs',29,d=>feeder(d));
study('marrow_tyrant','Marrow','cap tyrant','a vented mantle and long ivory claws',38,d=>feeder(d,true));
