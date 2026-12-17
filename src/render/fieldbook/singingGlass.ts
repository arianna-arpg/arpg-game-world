import {study} from './passEighteen';
import type {Brush} from './portraitInk';
import {prism} from './crystalScore';

const sky='#89cef4',ice='#d0f6ff',deep='#3b6182',steel='#6389aa',iris='#bc83ec';
function skater(d:Brush,claws=false){
  const {t,glow,at,pair,oval,ring,p,cord,hook,fleck}=d;
  pair(s=>{
    for(let i=0;i<(claws?2:3);i++){
      const x=39-i*36,u=x*1.78,v=66+22*(i%2),z=u+20-i*31+s*16*t*(i===1?-1:1);
      cord(steel,claws?9:7,x,8,u,v);
      hook(ice,8,u,v,z,v+35,z-12,v+43-i*7);
      fleck(sky,u,v,5);
      ring(ice,2,z-12,v+43-i*7,13,5,.35);
    }
    hook(ice,4,58,9,86,14,96,37+8*t);
    if(claws){
      at(55,58,-.2+.23*t,()=>{
        cord(deep,14,-31,-32,-13,3,4,5);
        p(steel,-22,3,8,24,42,17,68,-18,32,4,2,-7);
        p(ice,3,2,37,8,68,-18,39,14);
        for(let j=0;j<3;j++)hook(ice,5,9+j*9,4,19+j*9,0,21+j*9,-9);
      });
    }
  });
  oval(deep,0,0,65,claws?34:12);
  prism(d,claws?steel:sky,-26,0,78,claws?23:16,-1.57);
  if(claws)pair(()=>prism(d,sky,8,21,68,14,-2));
  prism(d,ice,19,0,53,20,1.57);
  pair(()=>fleck(claws?glow:ice,58,13,6));
}
function chip(d:Brush){
  const {t,at,ring}=d;
  const a=t*.26;
  ring(steel,4,0,0,85,38,a);
  at(0,0,a,()=>{
    for(let i=0;i<3;i++)at(0,0,i*2.094,()=>prism(d,ice,42+4*t,0,53,10,1.57),1);
    prism(d,sky,8,0,84,39,-1.57);
    prism(d,ice,10,0,45,39,1.57);
  });
  ring(ice,3,0,0,85,38,a,.42,2.84);
}
function haunt(d:Brush){
  const {t,gold,glow,at,pair,e,oval,ring,b,l,cord,hook,fleck,gem,halo}=d;
  const brass='#b17c43',silk='#ffefb6';
  halo(gold,3,0,91);
  pair(s=>{
    hook(silk,12,-14,31,-79,31,-115,57+s*15*t);
    hook(gold,6,-25,19,-69,12,-100,28+s*14*t);
  });
  cord(brass,7,8,0,-73,11*t);oval(gold,-78,11*t,12);
  at(4,0,-.08*t,()=>{
    b(brass,-54,-66,35,-32,43,-16,43,17,34,32,-54,67,-30,17,-30,-17);
    pair(()=>{
      hook(gold,18,19,16,-20,19,-49,52);
      l(silk,5,-40,54,-23,25,-25,0);
    });
    oval(gold,34,0,40,38);
    e('#493240',51,0,24,29);
    pair(()=>{fleck(silk,58,11,5);hook(silk,9,25,9,17,31,40,34)});
  });
  ring(silk,3,7,0,30,79,.16+t*.28,.67,5.5);
  at(7,0,.16+t*.28,()=>pair(()=>gem(glow,0,79,9)));
}
function turtle(d:Brush){
  const {t,dark,at,pair,e,oval,p,b,l,hook,fleck}=d;
  hook(steel,22,-58,0,-89,4,-111,4*t);
  pair(s=>{
    for(const j of [-1,1]){
      at(j*42,37,j*s*t*.25,()=>{
        b(steel,-17,0,7,-9,j*28,40,j*27,66,0,53,-18,22);
        for(let i=0;i<3;i++)hook(ice,6,j*15+i*5,42,j*22+i*5,50,j*25+i*5,57-i*3);
      });
    }
  });
  oval(steel,79+6*t,0,34,24);
  pair(()=>{fleck(dark,94+6*t,15,6);e(ice,103+6*t,6,2)});
  oval(deep,-5,0,84,70);
  for(let i=0;i<10;i++)at(-5,0,Math.PI*i/5,()=>{
    p(steel,30,-8,66,-22,78,-14,78,14,66,22,30,8);
    l(ice,2,73,-15,75,8);
  },1,.83);
  oval(deep,-5,0,54,45);
  for(const [x,y,h,w,a] of [[-40,10,40,12,-2.3],[14,21,43,16,2.64],[17,-16,55,14,.29],[-16,-14,71,21,-.89],[-5,8,53,23,-2.87]])
    prism(d,sky,x,y,h,w,a);
}
function siren(d:Brush){
  const {t,dark,pair,e,ring,p,b,cord,hook,fleck,gem}=d;
  const plum='#503360',lilac='#efbcff';
  pair(s=>{
    for(let j=0;j<4;j++){
      const y=15+j*17+t*s*11,x=-133+j*18;
      hook(j%2?iris:plum,20,27,14+j*6,-36,j*4,x,y);
      if(j%2)hook(lilac,5,1,16+j*5,-35,j*6,x,y);
    }
    cord(plum,12,22,20,1,63,53,68+13*t);
    for(let i=0;i<3;i++)hook(lilac,5,51,66+13*t,61,64+13*t,65+i*4,56+13*t+i*6);
    prism(d,iris,5,32,65,14,-1+s*t*.16);
    gem(lilac,-79,54+12*s*t,8);
  });
  b(plum,-95,0,-9,-19,13,-37,64,-31,69,29,24,42,1,16);
  b(iris,-14,0,21,-35,56,-26,74,0,56,26,21,35);
  e(dark,56,0,17+4*t,13+5*t);ring(lilac,3,55,0,18+4*t,14+5*t);
  pair(()=>{p(plum,49,19,13,10,17,23,-37,43,10,10,43,5);fleck(ice,31,15,5)});
  for(let i=0;i<2;i++)ring(lilac,3,51,0,35+i*14+5*t,40+i*14+5*t,0,-.81,.81);
}
study('prism_creeper','Crystalkin','six-legged skater','glass feet dimpling the water',18,d=>skater(d));
study('resonant_shardling','Crystalkin','orbiting splinters','a double-ended prism',13,chip);
study('facet_stalker','Crystalkin','blade skater','toothed fin claws',22,d=>skater(d,true));
study('chime_haunt','Crystalkin','bell ghost','a hanging clapper and halo',19,haunt);
study('geode_shellback','Crystalkin','turtle of the shoals','a blue geode in a tiled shell',31,turtle);
study('discord_siren','Crystalkin','wailing apparition','violet shards tearing out of the veil',24,siren);
