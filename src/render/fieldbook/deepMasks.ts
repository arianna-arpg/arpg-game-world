import {study} from './passNineteen';
import type {Brush} from './portraitInk';

const jet='#211c36',scale='#56327e',rim='#9a6ad7',ice='#acfff4',violet='#d5a6ff',sea='#41bfbc';
function iris(d:Brush,x:number,y:number,r:number){
  const {t,at,e,ring}=d;
  at(x,y,0,()=>{
    e(jet,0,0,36,35,0,4);ring(rim,4,0,0,33);
    ring(sea,7,3,0,21,24,.13);
    e(ice,6+3*t,0,5,18,-.25);e('#faffff',14,-13,6);
  },r/35);
}
function feelers(d:Brush,n:number){
  const {t,pair,hook}=d;
  pair(s=>{
    for(let i=0;i<n;i++){
      const y=25+19*i+10*t*s,x=-104+6*i;
      hook(scale,10,-27,11,-81,y-32,x,y);
      hook(violet,4,-62,y*.55,-93,y-22,x,y);
    }
  });
}
function crawler(d:Brush){
  const {t,bone,pair,p,cord,hook}=d;
  pair(s=>{
    for(let i=0;i<4;i++){
      const x=25-i*23,u=x-20+i*7+s*(i%2?1:-1)*8*t,y=56-i*6;
      cord(scale,7,x,15,u,y);
      hook(rim,7,u,y,u+5,73,u+20-12*i,81-i*4);
    }
    hook(bone,13,39,24,81,52,96,9+7*t);
  });
  feelers(d,2);
  for(let i=0;i<3;i++){
    const x=-35+i*27;
    p(scale,x-47,0,x-6,-27,x+18,-26,x+26,0,x+18,26,x-6,27);
    p(rim,x-40,0,x+5,-24,x+2,-10);
  }
  iris(d,43,0,30);
}
function wretch(d:Brush){
  const {t,bone,at,pair,b,hook,fleck}=d;
  feelers(d,3);
  b(scale,-88,0,-12,-45,29,-29,33,0,26,29,-14,48);
  pair(()=>{
    hook(rim,10,-42,18,-72,60,-57,82+5*t);
    at(1,0,.165*t,()=>{
      b(jet,-23,2,-6,40,39,56,102,37,98,13,44,16);
      hook(rim,13,0,30,51,66,104,23);
      for(let j=0;j<8;j++){
        const x=15+j*11;
        hook(bone,7,x,25+(j%3)*3,x+5,17,x-3,j%2?0:9);
      }
      hook(sea,7,-19,13,9,52,41,48);
      fleck(ice,7,36,6);
    });
  });
  hook(violet,7,6,0,56,-19,102,8*t);
}
function seer(d:Brush){
  const {t,pair,ring,p,b,hook,gem}=d;
  feelers(d,4);
  b(scale,-99,0,-15,-54,45,-39,44,43,-15,54);
  pair(()=>{
    p(rim,-12,3,-21,42,-70,56,-45,30,-70,28,-39,13);
    p(violet,-19,19,-54,45,-33,22);
    ring(ice,3,15,0,52,68,t*.19,.63,2.58);
    gem(ice,15-12*t,65,8,t);
    hook(scale,14,58,3,47,55,-25,60);
  });
  iris(d,24,0,45+3*t);
}
function carver(d:Brush,wall=false){
  const {t,bone,pair,p,b,l,cord,hook,fleck}=d;
  feelers(d,wall?1:2);
  pair(s=>{
    const x=65+t*s*14,y=wall?81:71;
    cord(scale,wall?21:13,5,27,-68,60,-53,y,x-26,y);
    if(wall){
      p(scale,-65,17,-14,34,32,46,19,76,-39,83,-88,63);
      p(rim,-72,32,13,52,22,66,-35,70);
      l(violet,4,-63,54,-23,68,10,64);
      hook(rim,24,x-39,y,x+28,89,x+37,22+8*t);
      hook(ice,12,x+5,64,x+29,56,x+37,22+8*t);
    }else{
      p(rim,x-40,y-8,x-4,y+11,x+47,36+13*t,x+2,56);
      p(ice,x-7,y+6,x+47,36+13*t,x+9,63);
      hook(violet,8,-19,69,-55,67,-59,47);
    }
  });
  b(scale,-77,0,-25,-41,35,-31,65,0,35,31,-25,41);
  if(wall){
    pair(()=>{p(jet,6,7,-23,34,-76,36,-47,9);hook(rim,8,-60,30,-20,12,2,17)});
    iris(d,23,0,27);
    pair(()=>hook(bone,10,39,22,77,35,79,6));
  }else{
    p(jet,-33,0,12,-25,58,-6,64,0,58,6,12,25);
    pair(()=>{
      for(let i=0;i<3;i++)fleck(i===1?ice:sea,4+i*19,13-i*3,6-i);
      hook(violet,9,-28,7,-21,39,42,24);
      hook(rim,12,27,18,82,36,87,3);
    });
    l(sea,2,-19,0,51,0);
  }
}
function horror(d:Brush){
  const {t,bone,at,pair,e,oval,ring,b,hook,fleck}=d;
  pair(s=>{
    at(-5,29,-.16*t,()=>{
      b(scale,27,3,15,52,-43,65,-104,51,-65,38,-89,23,-20,-10);
      for(let j=0;j<3;j++)hook(j===1?rim:violet,8,22-j*13,12,-7-j*11,45,-75-12*j,50-j*6);
    });
    hook(scale,13,-21,11,-73,4,-119,14*s*t);
  });
  oval(scale,-2,0,74,47);
  pair(()=>{fleck(ice,16,37,9);fleck(sea,-4,39,5);hook(rim,14,-35,38,-63,32,-80,6)});
  at(57+8*t,0,.1*t,()=>{
    b(jet,-52,0,-19,-49,43,-40,56,0,43,40,-19,49);
    ring(rim,6,3,0,44,36);e(sea,0,0,16,12+3*t);e(jet,0,0,11,9+3*t);
    for(let j=0;j<10;j++)at(0,0,j*.628,()=>hook(bone,13,41,0,30,11,17+5*t,4),1,.82);
  });
}
function tyrant(d:Brush){
  const {t,bone,at,pair,e,oval,p,b,cord,hook}=d;
  // The lord has a segmented vertical bite beneath two ivory brows.
  pair(s=>{
    at(-16,28,.13*t,()=>{
      p(jet,43,0,13,62,-78,110,-69,60,-123,78,-83,31,-114,16,-71,3);
      p(scale,24,6,5,59,-72,99,-57,48,-107,71,-70,23,-93,19);
      hook(rim,13,18,7,-26,37,-73,101);
      hook(rim,9,14,8,-31,12,-109,69);
      hook(violet,5,18,7,-17,11,-78,22);
    });
    const x=57+t*s*13;
    cord(scale,20,-11,26,0,77,x,77);
    oval(rim,x,72,18,15);
    for(let j=0;j<3;j++)hook(ice,7,x,68+j*7,x+36,63+j*8,x+36+j*5,41+j*9);
  });
  b(jet,-101,0,-30,-50,30,-45,52,0,30,45,-30,50);
  for(let j=0;j<3;j++)pair(()=>p(scale,21-18*j,0,-12-18*j,41,-57-18*j,39,-31-18*j,16));
  at(43+5*t,0,0,()=>{
    pair(()=>{
      oval(scale,-9,33,33,22,.31);
      hook(bone,15,5,27,-37,76,-70,46);
      p(rim,-32,16,19,10,40,25,-11,32);
      e(jet,15,21,15,8,.2);e(ice,18,21,10,3,.2);
      hook(violet,9,-2,37,31,53,46,22);
      hook(bone,7,44,15,51,19,61,8);
    });
    p(jet,-21,0,19,-13,62,0,19,13);
    for(let j=0;j<4;j++)pair(()=>hook(bone,7,9+j*10,9-j,13+j*10,5,16+j*10,1+2*t));
  });
}
study('abyssal_crawler','Abyssal','fissure crawler','eight jointed legs and ivory mandibles',15,crawler);
study('abyssal_wretch','Abyssal','rushing wretch','a hinged comb of glass teeth',18,wretch);
study('abyssal_seer','Abyssal','stasis seer','a watchful slit inside a broken orbit',20,seer);
study('abyssal_vanguard','Abyssal','armoured vanguard','broad carapace guards and two heavy hooks',25,d=>carver(d,true));
study('abyssal_render','Abyssal','reaping skirmisher','a seam of lights between long sickles',23,d=>carver(d));
study('abyssal_horror','Abyssal','fin-backed horror','pulling fins and a revolving throat',38,horror);
study('abyssal_tyrant','Abyssal','winged fissure lord','an ivory bite and a vault of purple wings',59,tyrant);
