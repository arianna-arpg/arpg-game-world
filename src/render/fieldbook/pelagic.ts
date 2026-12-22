import {study} from './passFourteen';
import {pulseAt} from './livingMotion';
import type {Brush} from './portraitInk';

const navy='#253851',surf='#89dbdd',slate='#41627c',foam='#cdf5e9',kelp='#438390',iris='#aaffe9',lip='#81526c';
function tail(d:Brush,col:string,x:number,k:number,sweep:number,lag=0){
  const {t,at,pair,p,hook}=d;
  // The fin follows the stroke instead of reversing with the shoulders.
  const flick=d.phase===undefined||!lag?t:Math.sin(d.phase-lag);
  at(x,0,flick*sweep,()=>pair(()=>{
    p(col,22,0,-47,9,-89,46,-65,6,-67,-2);
    hook(surf,6,-25,5,-56,11,-82,38);
  }),k);
}
function thresher(d:Brush){
  const {t,bone,pair,p,b,l,hook,fleck}=d;
  tail(d,slate,-64,1,.47,.72);
  pair(()=>{p(slate,-33,11,-103,47,-86,17);hook(surf,5,-50,17,-84,21,-103,47)});
  pair(s=>{
    const bank=d.phase===undefined?0:s*.19*Math.cos(d.phase);
    d.at(12,23,bank,()=>{
      p(slate,0,0,-85,55+t*11,-54,-1);hook(surf,7,-19,6,-34,23,-74,45+t*8);
    });
  });
  b('#417fa0',-114,0,-7,-49,47,-45,120,-3,50,43,-22,41);
  for(let i=0;i<3;i++){
    const gill=d.phase===undefined?0:pulseAt(d.phase,.5*i);
    pair(()=>l(navy,4+3*gill,19-i*12,16,27-i*12-9*gill,29));
  }
  hook(surf,11,81,0,47,-11,-78,-1);
  pair(()=>{fleck(navy,60,20,8);fleck(iris,62,19,4);hook(bone,5,67,19,101,19,114,0)});
}
function angler(d:Brush){
  const {t,bone,at,pair,e,oval,ring,b,l,cord,hook,fleck,halo}=d;
  tail(d,navy,-51,.93,.33);
  pair(()=>{
    b(slate,12,31,-31,97,-57,78,-28,27);l(surf,4,-9,47,-35,75);
  });
  oval('#2b5278',-14,0,83,64);
  for(let j=-1;j<=1;j++)hook(slate,8,-5,22*j,-51,22*j,-91,48*j);
  const flare=d.phase===undefined?0:pulseAt(d.phase,.4,6);
  const gape=d.phase===undefined?0:pulseAt(d.phase,1.65,5);
  at(48+7*gape,0,0,()=>{
    const w=42+9*t+6*gape;
    oval(navy,0,0,w+10,67);
    e('#1c182c',2,0,w,55);
    ring(lip,5,4,0,w-2,53);
    oval('#43334f',-5,0,w*.43,18);
    pair(()=>{
      for(let j=0;j<6;j++){
        const a=.3+.49*j,x=4+(w-2)*Math.cos(a),y=52*Math.sin(a);
        hook(bone,j%2?8:5,x,y,x*.59,y*.61,x*(j%2?.41:.61),y*(j%2?.36:.65));
      }
      fleck(navy,-22,52,12);fleck(iris,-21,51,6);
    });
  });
  const x=123+(d.phase===undefined?0:13*Math.cos(d.phase)),y=-45+16*t-8*gape;
  cord(foam,4,-35,-22,-32,-107,72,-108,x-8,-70,x,y);
  fleck(iris,x,y,13+5*flare);halo(iris,x,y,31+28*flare);
}
export function conch(d:Brush,x:number,y:number,k:number,turn:number){
  const {at,b,bone,e,l,ring}=d;
  at(x,y,turn,()=>{
    b(bone,-58,-3,-16,-34,15,-18,47,-12,58,-24,52,23,23,14,-9,30,-37,21);
    e(navy,52,0,6,18);
    ring(slate,4,-13,0,17,14,0,.15,5.8);l(slate,4,6,0,-7,-4,-13,1);
  },k);
}
function caller(d:Brush){
  const {t,at,pair,b,cord,hook,fleck,halo}=d;
  pair(s=>{
    for(let i=0;i<3;i++){
      const y=12+i*17,z=s*(d.phase===undefined?t*19:22*Math.sin(d.phase-i*.81));
      hook(i===2?kelp:navy,22-i*2,8,y,-62,y-11,-126+i*19,y*2+z);
      hook(surf,4,-18,y,-65,y+8,-110+i*19,y*2-7+z);
    }
  });
  b('#32586d',-92,-3,-20,-55,22,-63,61,-34,50,46,-4,57);
  pair(()=>{
    hook('#59bdbd',16,-26,5,-5,62,42,69);
    for(let j=0;j<3;j++)hook(surf,6,-20+j*9,25+j*13,-42+j*8,37+j*14,-51+j*5,36+j*20);
    hook(foam,6,5,3,-11,8,-1,22);
    fleck(iris,26,21,7);halo(surf,26,21,13);
  });
  at(2,1,-.11*t,()=>{
    cord('#64b1b4',10,12,47,46,84,76,59);
    conch(d,68+7*t,50,.92,-.23);
    hook(foam,4,107,46,132,41,130,23-6*t);
    if(d.phase!==undefined){
      // Two ripples leave the lip of the conch in quick succession.
      for(const delay of [0,.16]){
        const u=(d.phase/(2*Math.PI)+1-delay)%1;
        if(u<.65){
          d.c.save();d.c.globalAlpha*=Math.sin(Math.PI*u/.65);
          d.ring(foam,4-4*u,112+7*t,39,9+72*u,8+59*u,-.23,-.89,.89);
          d.c.restore();
        }
      }
    }
  });
}
function leviathan(d:Brush){
  const {t,bone,at,pair,p,b,l,hook,fleck}=d;
  tail(d,kelp,-73,.96,.3,.92);
  pair(s=>{
    const y=116+9*s*t-(d.phase===undefined?0:32*pulseAt(d.phase,2,2));
    p('#36636e',33,15,23,78,-42,y,-54,y-19,-102,y-10,-67,23);
    for(let j=0;j<3;j++)hook(surf,7,-18-j*11,34,-20,78,-36-j*21,y-6*j);
  });
  b(kelp,-113,0,-84,-73,-24,-89,50,-94,103,-62,116,0,106,63,37,92,-45,83,-91,65);
  for(let i=0;i<4;i++){
    const lift=d.phase===undefined?0:pulseAt(d.phase,3-i*.68,5);
    const x=-92+i*34;
    pair(()=>d.at(0,0,0,()=>{
      hook('#62b1b8',19,x+33,17,x+20,52,x-11,53+i*4);
      p(slate,x+25,56+i*3,x-12,59+i*6,x-20,84+i*3);
    },1,1+.19*lift));
    p('#8acbca',x,0,x+33,-14,x+50,0,x+32,14);
    if(lift>.08)fleck(foam,x+30,0,7*lift);
  }
  const gape=d.phase===undefined?0:pulseAt(d.phase,.55,3);
  at(64+5*t+10*gape,0,0,()=>{
    p(navy,4,-62,41,-78,63,-42,69,6,63,49,42,77,7,68,23,10);
    pair(()=>{
      for(let i=0;i<6;i++){
        const y=6+10*i,x=42-i*i*.59;
        hook(bone,i%2?8:5,x,y,x+8,y+5,x+12+4*t,y+1);
      }
      hook(surf,13,44,68,66,41,68,0);
      l(navy,9,-15,59,8,56,26,46);
      fleck(iris,9,54,5);fleck(iris,-6,59,3);
      hook('#74c7bf',11,-14,40,10,47,19,35);
    });
    b('#5499a0',-47,-31,6,-51,34,-36,44,0,32,42,1,45,-44,29);
    pair(()=>{l(navy,4,19,13,27,9);hook(surf,7,-30,7,4,14,14,33)});
  },1+.15*gape,1+.14*gape);
}
study('deep_thresher','Beast','tide thresher','sweeping tail and long pectoral fins',22,thresher);
study('deep_angler','Beast','abyssal angler','luminous lure above a needle-lined gape',25,angler);
study('deep_tidecaller','Spirit','tidecaller','branching coral and spiral conch',20,caller);
study('deep_leviathan','Beast','drowned leviathan','armored ridges and a broad filter jaw',73,leviathan);
