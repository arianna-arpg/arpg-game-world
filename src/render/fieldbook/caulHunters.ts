import {study} from './passTwenty';
import type {Brush} from './portraitInk';

export const shell='#774966',joint='#4b2d50',velvet='#ad6c8d',silk='#f3dfca',pulse='#e59cf5';
export function feet(d:Brush,n:number,span:number){
  const {t,pair,cord,oval,hook}=d;
  pair(s=>{
    for(let i=0;i<n;i++){
      const x=(i/(n-1)-.5)*span, K=x*1.7+11*t*s*(i%2?1:-1), y=58+10*(i%2);
      cord(joint,9,x,20,K,y);oval(shell,K,y,7);
      hook(velvet,9,K,y,K-8,90,K-28+12*t*s,95-9*(i%2));
    }
  });
}
function tick(d:Brush){
  const {t,oval,pair,hook,fleck,at}=d;
  feet(d,4,77);oval(shell,-28,0,65,55);
  for(let j=-1;j<=1;j++)hook(j===0?joint:velvet,9,4,j*33,-42,j*29,-87,j*18);
  at(44+6*t,0,0,()=>{
    oval('#62405c',0,0,38,34);
    pair(()=>{hook(silk,15,24,17,60,39+10*t,69,7+6*t);fleck(pulse,17,15,9)});
  });
}
function amnion(d:Brush){
  const {t,pair,b,oval,hook,l,fleck}=d;
  feet(d,3,61);
  oval(joint,53,0,39,27);
  pair(s=>{
    hook(shell,7,65,8,130,13+s*t*11,119,64+14*t);
    fleck(pulse,77,13,7);
    b(silk,-115,1,-80,56,3,63,61,30,76,4,34,8,-1,-9);
    hook('#c48291',5,-88,8,-13,11,21,43);
  });
  l(velvet,4,-103,0,-16,-11,56,4);oval('#f5baef',36,-2,11);
}
function lash(d:Brush){
  const {t,pair,hook,cord,oval,fleck}=d;
  pair(s=>{
    for(let j=0;j<2;j++){
      const y=94-j*42+s*13*t,x=51+j*63+15*t;
      cord(velvet,10,-50+j*43,15,-93+j*46,80,-2+j*15,y,x,y-10);
      hook(silk,11,x-7,y-9,x+14,y-13,x+31-9*j,y-32);
    }
    hook(joint,10,16,9,71,-3,102,21+11*t*s);
  });
  for(let j=0;j<4;j++){
    const x=-73+j*34,y=30+10*Math.sin(.9*j);
    oval(shell,x,0,29,y);
    hook(silk,10,x-12,-y+2,x+12,-3,x-12,y-1);
  }
  pair(()=>fleck(pulse,40,15,8));
}
function maw(d:Brush){
  const {t,bone,at,pair,oval,hook,b,cord,gaze}=d;
  pair(s=>{hook(joint,42,-31,21,-57,76,-112,75+s*t*16);hook(velvet,18,21,26,41,75,5,88+7*t*s)});
  b(velvet,-114,0,-46,-67,38,-49,52,29,-32,63);
  for(let j=0;j<3;j++)hook('#d597ab',10,-79+j*18,-14,-59+j*19,-4,-62+j*14,32);
  gaze(-17,-35,12,shell);gaze(-38,-23,7,shell);
  at(41+5*t,0,0,()=>{
    oval('#d89baa',0,0,48,56+4*t);oval(joint,5,0,39,47+4*t);
    for(let j=0;j<18;j++)at(5,0,j*Math.PI/9,()=>{
      const x=37-6*Math.cos(j*Math.PI/9*2);
      hook(j%3?bone:velvet,9,x,1,x-9,1,x-15-j%3*4+4*t,-8);
    });
    cord('#bb4164',10,6,1,26,14,50,-21,78+29*t,-3+18*t);
  });
}
function nerve(d:Brush){
  const {t,pair,p,b,hook,cord,gem,halo,fleck}=d;
  pair(s=>{
    for(let i=0;i<2;i++){
      const x=39+i*38+12*t*s,y=90-i*43;
      cord(velvet,6,25,16,x-18,y+11,x,y);
      halo(pulse,x,y,21+7*t);fleck(pulse,x,y,9);
    }
    hook(joint,12,0,9,-22,69,-69,82+10*s*t);
    p(silk,-6,5,-51,53,-112,72+10*t,-48,10);
    p('#cd97aa',-18,6,-61,36,-105,67+10*t,-42,13);
  });
  b(shell,-72,0,18,-52,64,0,15,52);gem(joint,3,0,41);
  gem(pulse,14,0,21);halo(pulse,17,0,22+10*t);
  pair(()=>fleck(silk,37,11,6));
}
study('caul_tick','Caulborn','blood tick','eight hooked legs and pale nippers',11,tick);
study('amnion_creeper','Caulborn','veiled creeper','a translucent split mantle and two feelers',17,amnion);
study('caul_lasher','Caulborn','whip crawler','four sickle lashes around a ribbed body',22,lash);
study('vor_maw','Caulborn','reeling maw','gripping fins and inward ranks of teeth',32,maw);
study('nerve_weaver','Caulborn','nerve spindle','two bony vanes and four charged terminals',18,nerve);
