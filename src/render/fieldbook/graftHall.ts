import {study} from './passFourteen';
import type {Brush} from './portraitInk';
import {cranium,ribs,limbs} from './bladeCourt';

const sage='#75b29c',moss='#42665d',ash='#453345',blood='#962f51',red='#d45b74',brass='#bf915b',iron='#5c6371',silver='#aaa9a5',bonewhite='#fae4bf',teal='#93f2d4';
function keeper(d:Brush){
  const {t,bone,at,pair,e,oval,ring,p,l,cord,fleck}=d;
  pair(s=>{
    p(moss,16,2,-29,42,-82,51,-98,24,-76,-1);
    p(sage,0,0,-33,28,-79,33,-88,14,-63,0);
    const x=32+8*s*t;
    cord(moss,19,-18,32,0,55,x,57);
    oval(sage,-6,44,23,16,.4);oval(bone,x,57,11);
    if(s>0){
      cord('#775343',7,-89,58,86,57);
      at(88,57,.1*t,()=>cranium(d,teal,.54));
    }else{
      at(x-13,61,.18*t,()=>{
        p(brass,-36,-14,15,-20,24,11,-31,20);l(moss,5,-19,-14,-14,17);
        cord(bone,6,-3,2,12,-3);oval(bone,15,-4,4);
      });
    }
  });
  p(sage,-49,0,-12,-33,20,-38,51,-20,54,18,20,38,-12,32);
  e('#233436',32,0,25,27);ring('#c9ecd5',4,35,0,25,29,0,1.7,4.6);
  pair(()=>fleck(teal,42,11,4.5));
  l(moss,4,1,-28,-14,-3,-39,1);
}
function lord(d:Brush){
  const {t,bone,at,pair,oval,p,hook,gem}=d;
  p('#5d4538',20,0,-40,-63,-93,-44,-72,-11,-116,18,-61,49,-28,42);
  ribs(d,-9,5,1.19);
  limbs(d,s=>[45+t*s*21,64,-.24*t],()=>{
    for(let i=-1;i<=1;i++)hook(bonewhite,7,5,i*5,30,16*i,42,9*i+4);
  });
  pair(()=>{
    for(let j=0;j<3;j++)hook(bone,13,-10,33+j*8,-37,39+8*j,-66-j*9,34+j*23);
    oval(ash,-11,46,16);gem(brass,-9,45,13);
  });
  at(32,0,-.14*t,()=>{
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
  p('#52213f',6,1,-57,-51,-119,-31,-94,2,-118,34,-43,45);
  pair(s=>{
    const x=53+s*21*t;
    p(blood,23,24,-20,53,-109,51+7*t*s,-83,16,-27,5);
    l(red,6,-24,33,-54,37,-97,39+t*6*s);
    cord(red,5,2,8,-56,0,-80,83,x-17,83,x+17,53);
    for(let j=0;j<4;j++)l(bone,3,-32-j*14,23,-39-j*14,41);
  });
  limbs(d,s=>[53+s*21*t,52,.2*t],s=>{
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
  ribs(d,-7,4,1.13);
  pair(()=>{oval(iron,-12,43,26,21);hook(silver,9,6,42,-21,26,-52,51)});
  limbs(d,s=>[29+s*16*t,59,.14*t],s=>{
    if(s<0)layer('board',()=>at(0,22,.08*t,()=>{
      p(iron,-53,-9,-28,-23,43,-20,65,0,38,24,-32,23);
      p(silver,-37,-5,-17,-15,36,-13,52,0,23,16,-23,14);
      l(iron,6,27,-15,25,14);l(iron,6,-22,0,40,0);gem(brass,9,0,12);
    }));
    else {cord(ash,7,-27,0,60,0);oval(iron,53,0,19,22);for(const j of [-1,0,1])l(silver,5,43+9*j,-13,52+9*j,12)}
  });
  layer('head',()=>at(29,0,.14*t,()=>{
    cranium(d,teal,1.07);
    p(iron,-39,0,-19,-30,9,-29,-5,1,8,31,-17,33);
    l(silver,6,-14,-24,-22,-2,-13,26);
  }));
}
function graft(d:Brush){
  const {t,bone,at,pair,e,oval,p,b,l,cord,hook,fleck}=d;
  const rot='#95ae89',mauve='#865768';
  b(rot,-93,-67,-16,-74,46,-48,64,2,22,73,-63,77,-106,18);
  ribs(d,-40,3,1.09);
  cord(mauve,6,-67,-55,-11,-17,-46,32,-47,66);
  for(let j=0;j<5;j++)l(ash,4,-38-4*j,-20+j*16,-14-5*j,-12+j*16);
  pair(s=>{
    const x=60+s*17*t;
    if(s>0){
      cord(rot,37,-12,29,-26,76,x,71);
      oval(rot,x,70,25,23);
      for(let j=-1;j<=1;j++)hook(bone,8,x+5,73+j*10,x+29,74+j*11,x+36,60+j*8);
    }else{
      cord(bone,10,-23,24,-47,78);oval(bone,-47,78,9);cord(bone,10,-47,78,x,78);
      l(bone,5,-40,88,x,87);oval(bone,x,81,16,13);
      for(let j=-1;j<=1;j++)l(bone,7,x+5,81+j*6,x+33,83+j*9);
    }
  });
  at(-21,-47,-.36,()=>cranium(d,teal,.74));
  at(27+t*7,3,.12*t,()=>{
    oval(rot,0,0,46,43);
    pair(()=>{e(ash,14,23,10,7);fleck(teal,17,21,5)});
    p(ash,21,-13,47,-27,69,-11,61,16,31,21);
    for(let j=-2;j<=2;j++)hook(bone,7,28+Math.abs(j)*3,8*j,46,j*6,51+t*4,j*9-6);
    l(mauve,5,-31,-24,-13,0,-25,31);
    for(const j of [-1,0,1])l(ash,3,-28,16*j,-9,16*j-2);
  });
}
study('amalgam_necromancer','Upright','the Bonewright','green mantle and specimen case',18,keeper);
study('amalgam_bonelord','Upright','bone collector','splayed bone fans and hooked fingers',29,lord);
study('amalgam_fleshweaver','Upright','fleshweaver','threaded needle and stitched train',22,weaver);
study('amalgam_gravewarden','Upright','gravewarden','slab shield and fluted hammer',23,ward);
study('amalgam_horror','Upright','stitched giant','grafted skull and mismatched arms',34,graft);
