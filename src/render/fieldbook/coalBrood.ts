import {study} from './passTwentyOne';
import type {Brush} from './portraitInk';

const soot='#392835',ash='#634352',rust='#9d482d',flare='#ff8729',core='#ffe790';
function stack(d:Brush,x:number,y:number,a:number,r:number){
  const {t,at,p,e,oval,hook,halo}=d;
  at(x,y,a,()=>{
    p(rust,6,-22,-49,-15,-53,14,9,17);
    hook('#d88349',6,3,-14,-24,-12,-51,-8);
    oval('#db8752',-46,0,14,17);e(soot,-46,0,10,12);
    halo(flare,-48,0,31+6*t);
    hook(flare,13,-49,0,-71,-8,-87-13*t,11*t);
    hook(core,6,-49,1,-64,0,-68-6*t,5*t);
  },r);
}
function furnace(d:Brush,x:number,r:number){
  const {t,at,pair,b,halo,oval,fleck,l,hook}=d;
  at(x,0,.08*t,()=>{
    b(soot,-51,-21,-5,-41,34,-27,45,5,23,37,-33,27);
    pair(()=>{
      oval('#9c4730',19,16,16,14);halo(flare,22,16,21);
      fleck(core,25,16,8);hook(ash,10,9,28,-13,41,-38,12);
    });
    l('#ff7139',4,33,9,43,4,37,-4,42,-11);
  },r);
}
function little(d:Brush){
  const {t,pair,cord,hook,oval,halo,fleck}=d;
  pair(s=>{
    for(let i=0;i<2;i++){
      const x=i?47:-59;
      cord(soot,11,x,19,x-11,61,x+i*13+12*t*s,67);
      hook(rust,9,x+i*13+12*t*s,66,x+32,69,x+27,51);
    }
  });
  oval(ash,-15,0,77,54);
  for(const [x,y] of [[-14,-26],[-56,6],[-6,19]]){
    oval(soot,x,y,18);halo(flare,x,y,17+4*t);fleck(flare,x,y,8);
  }
  furnace(d,53,.98);
}
function wretch(d:Brush){
  const {t,pair,cord,oval,hook,l}=d;
  oval(soot,-12,0,63,43);
  pair(s=>{
    const x=57+12*t*s;
    cord(ash,16,13,21,-9,60,x,63);
    for(let j=-1;j<=1;j++)hook(flare,6,x,64+j*7,x+28,67+j*8,x+31,56+j*11);
    stack(d,-19,24,-.47+.11*t,1.1);
    stack(d,11,42,-1.27,.66);
  });
  l('#c9683e',5,-62,3,-31,-7,-22,6,14,2);furnace(d,47,.83);
}
function shrike(d:Brush){
  const {t,pair,at,p,hook,oval,l,fleck}=d;
  pair(()=>at(0,13,.15*t,()=>{
    p(soot,24,0,27,79,-37,120,-57,36,-24,3);
    for(let j=0;j<5;j++){
      const x=21-16*j;
      hook(j%2?'#543546':soot,21,x,20,x+8,87,x-38,138-j*15);
      l(j%2?flare:rust,3,x,30,x+2,58,x-16,69,x-25,110-j*11);
    }
  },1,1+.22*t));
  for(let i=-1;i<=1;i++)hook(soot,13,-23,i*5,-64,13*i,-113,i*19);
  oval(soot,0,0,64,22);hook(ash,16,6,0,-39,10,-88,2);
  oval('#4a303d',52,0,29,22);hook(core,16,71,-3,111,0,97,11);
  pair(()=>{fleck(flare,63,13,6);hook(rust,11,53,14,21,28,1,11)});
}
function mother(d:Brush){
  const {t,pair,oval,p,ring,cord,hook,l}=d;
  ring('#f2ad54',4,-36,0,44,96,.08*t);
  pair(s=>{
    const x=46+t*s*14;
    cord(soot,26,-1,41,-13,94,x,90);
    oval(ash,-9,65,34,31);
    oval(rust,x,88,21,17);
    for(let j=-1;j<=1;j++)hook(core,7,x+11,87+8*j,x+40,87+j*16,x+36,69+12*j);
    stack(d,-25,33,-.21,1.08);
    l(flare,4,-36,50,-12,70,-15,82,6,86);
  });
  p(ash,-88,0,-34,-54,19,-49,63,0,17,52,-26,54);
  l(flare,7,-78,10,-45,-18,-30,15,-15,-13,17,0);
  furnace(d,39,1.13);
  pair(()=>{
    hook(soot,19,41,32,4,75,-41,49);
    hook('#d86437',9,16,44,-22,68,-49,41);
  });
}
study('smoulderling','Smoulder','coal crawler','glowing vents and four short hooked legs',13,little);
study('ash_wretch','Smoulder','walking kiln','four flues rising from hunched shoulders',20,wretch);
study('ember_shrike','Smoulder','ash raptor','embers along dark veins and a pale hooked bill',15,shrike);
study('the_ashmother','Smoulder','mother furnace','a broken seam, curling horns and an ember halo',42,mother);
