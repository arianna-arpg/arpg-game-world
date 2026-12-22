import {pulseAt} from './livingMotion';
import {study} from './passEighteen';
import type {Brush} from './portraitInk';

const surf='#80caba',deep='#3d7373',coral='#ed8666',shell='#c7ede0';
function crab(d:Brush,reef=false){
  const {t,dark,bone,glow,at,pair,e,oval,ring,p,b,l,cord,hook,fleck}=d;
  pair(s=>{
    for(let i=0;i<4;i++){
      const step=d.phase===undefined?t*8*(i%2?1:-1):Math.sin(d.phase-i*1.8)*(reef?8:14);
      const x=11-i*17,u=x-i*5+s*step;
      cord(deep,reef?9:6,x,29,u,66-i*6);
      hook(reef?surf:shell,reef?8:5,u,66-i*6,u-13,84-i*6,u-28,95-i*7);
    }
    const snap=d.phase===undefined?0:pulseAt(d.phase,s>0?.7:3.8,8);
    const a=.29*t*s-.24*snap,x=(reef?56:49)+15*snap,y=(reef?62:58)-9*snap;
    cord(deep,reef?18:11,14,35,23,y+14,x,y);
    at(x,y,a-.32,()=>{
      const col=reef?coral:surf;
      b(col,-26,0,-13,28,23,21,57,3,16,10,9,-9,0,-18,-15,-19);
      hook(col,14,0,-8,15,-27+13*snap,50,-9+6*t+11*snap);
      hook(bone,8,33,12,53,6,58,1);e(bone,-7,9,7,4);
    },reef?(s>0?1.08:.89):.68);
    const peek=d.phase===undefined?0:7*Math.sin(d.phase*s+.5);
    cord(deep,6,23,14,61+peek,17);
    fleck(dark,63+peek,17,9);e(glow,66+peek,15,4);
  });
  b(reef?deep:surf,-70,0,-48,-68,2,-72,49,-38,47,37,-3,72,-50,66);
  pair(()=>{
    p(reef?'#588f85':shell,35,3,38,29,3,58,-28,49,-55,22,4,36);
    if(!reef){
      for(let i=0;i<3;i++)fleck(shell,-16+i*12,14,4-i*.7);
      l(bone,2.5,42,8,81,22,96,30+9*t);
    }
  });
  if(reef){
    l(coral,8,-35,21,-22,-14,-35,-51,-27,-76);
    l(coral,6,-29,-34,-51,-41,-55,-60);
    for(const [x,y,r] of [[-16,34,16],[5,17,12],[-33,12,11],[9,-32,14],[-8,-39,10]]){
      oval('#eeaf7e',x,y,r,r*.89);
      const open=d.phase===undefined?1:1-.87*pulseAt(d.phase,y*.06);
      e('#794453',x+1,y,r*.54,r*.47*open);ring(bone,3,x,y-2,r*.66,r*.56);
    }
  }else{
    hook(shell,9,-46,0,-15,-3,25,0);
    for(let i=0;i<3;i++)l(deep,3,-37+i*16,-29,-48+i*17,0,-37+i*16,29);
  }
}
function drift(d:Brush){
  const {t,dark,bone,at,pair,e,oval,ring,p,b,l,cord,hook,fleck,halo}=d;
  const rot='#779681',kelp='#437761',timber='#77513e',iron='#4c4542';
  pair(s=>{
    const x=57+t*14*s;
    cord(rot,15,-7,26,-33,68,5,73,x,61);
    for(let j=0;j<3;j++)hook(bone,6,x-3,59+j*4,x+13,51+j*6,x+24,49+j*7);
    hook(kelp,18,4,31,-60,58,-117,43+s*11*t);
    if(s===1){
      at(x+9,73,t*.14,()=>{
        ring(iron,5,0,7,15);
        p(iron,-19,10,19,10,16,49,-16,49);
        halo(surf,0,28,39);p(shell,-12,16,11,16,9,41,-10,41);l(iron,4,0,15,0,42);
      });
    }
  });
  p(timber,20,-42,-91,-37,-73,-18,-112,-2,-64,8,-81,37,20,41);
  for(let i=0;i<3;i++)hook(bone,9,8-21*i,-35,-23-19*i,4,3-21*i,37);
  l(kelp,9,-42,-48,-18,-29,-61,5,-40,19,-71,54);
  for(let i=0;i<4;i++)oval(surf,-41-9*i,-29+i*17,6);
  at(38+4*t,-4,-.09,()=>{
    b(rot,-43,0,-25,-44,19,-31,38,-20,50,16,9,40,-25,36);
    pair(()=>{e(dark,22,16,12,9);fleck(shell,25,16,4);p(bone,31,6,46,10,38,15)});
    p(dark,31,0,24,-5,24,6);
    hook(kelp,12,-15,-19,18,-44,36,-27);hook(kelp,10,-19,-25,-6,7,19,8);
  });
}
study('tide_skitter','Shore','sand crab','fine feelers and needle pincers',13,d=>crab(d));
study('reef_lurcher','Shore','reef crab','coral branches and a barnacled carapace',22,d=>crab(d,true));
study('tidewrack_shambler','Shore','drowned lantern bearer','kelp wound through driftwood ribs',21,drift);
