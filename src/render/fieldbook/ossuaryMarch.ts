import {study} from './passFourteen';
import type {Brush} from './portraitInk';
import {cranium,ribs,limbs} from './bladeCourt';


const ink='#292435',bronze='#a86a42',lead='#627182',steel='#acbdc7',amethyst='#916bad',light='#e7b7ff',rust='#8a4033',ember='#ff9e41',old='#c8ab84',ghost='#83e4db';
function marshal(d:Brush){
  const {t,bone,gold,at,pair,p,l,cord,hook,gem,halo}=d;
  pair(s=>{
    const y=13*t*s;
    p('#4d3c61',1,5,-19,46,-125,42+y,-88,19+y,-132,y);
    l(amethyst,6,-29,25,-71,18+y,-116,6+y);
  });
  ribs(d,-11,3);
  limbs(d,s=>[s<0?30-19*t:47+14*t,68,t*.18],s=>{
    if(s<0){
      cord(old,6,-129,0,47,0);
      p('#6c435c',-111,-2,-96,-50,-70,-35,-34,-47,-25,-3);
      l(gold,3,-101,-4,-88,-33,-74,-24,-49,-30);
      gem(bone,-67,-14,11);gem(light,51,0,18);halo(light,51,0,22);
    }else for(let i=-2;i<=2;i++)hook(bone,5,5,i*3,33,9*i,41,8*i-8*t);
  });
  pair(()=>{
    p(lead,4,28,-28,15,-61,40,-32,66,1,55,16,39);
    p(steel,-7,30,-27,25,-47,41,-25,57,3,50);
    l(gold,4,-55,41,-35,66,-2,56);gem(amethyst,-19,41,12);
  });
  at(28,0,.11*t,()=>{
    cranium(d,light,1.1);l('#654875',8,-6,-34,-17,0,-6,34);
    gem(gold,-12,0,14);gem(light,-12,0,9);
  });
}
function guard(d:Brush,thief=false){
  const {t,bone,gold,at,pair,layer,oval,ring,p,l,cord,fleck,halo}=d;
  ribs(d,-8,4,1.23);
  pair(s=>{
    oval(thief?rust:lead,-17,46,24,s>0?22:17,-.23);
    l(thief?bronze:steel,6,-28,36,-15,35,-1,44);
  });
  if(thief){
    cord(bronze,7,-65,37,-71,-34);
    for(let i=-1;i<=1;i++)at(-56,i*17,i*.18,()=>{
      l('#5e4131',7,-34,0,14,0);
      p(lead,-20,-5,-43,-13,-52,-6,-32,-3,-39,11,-26,10);
    });
  }
  limbs(d,s=>[36+s*14*t,63,.17*t],s=>{
    if(s<0)layer('board',()=>at(-6,thief?20:23,-.1*t,()=>{
      if(thief){
        p('#663324',-62,-27,48,-31,65,-15,63,31,-57,32);
        for(let j=-1;j<=1;j++)l('#a75736',14,-50,j*18,53,j*18);
        for(const x of [-42,42]){
          l(lead,12,x,-30,x,33);
          for(const j of [-18,18])fleck(gold,x,j,4);
        }
        oval(lead,1,-1,24,21);ring(bronze,5,1,-1,16);p(ink,-4,-10,8,-12,2,12,-6,13);
      }else{
        oval(lead,0,0,47,36);ring(gold,5,0,0,42,32);
        for(let i=0;i<8;i++)fleck(bone,34*Math.cos(.785*i),25*Math.sin(.785*i),3);
        oval(steel,0,0,17,14);
      }
    }));
    else{
      cord('#6c4f40',8,-43,0,58,0);
      if(thief){
        p(lead,39,-23,66,-31,81,-22,78,27,38,18);l(steel,6,69,-19,66,18);
        l(bronze,7,44,-18,47,16);
      }else{
        oval(lead,54,0,18);for(let i=0;i<6;i++)at(54,0,i*1.047,()=>p(steel,9,-7,29,0,9,7));
      }
    }
  });
  layer('head',()=>at(32+5*t,0,.08*t,()=>{
    cranium(d,thief?ember:ghost,1.1);
    if(thief){
      p(ink,28,-13,51,-21,60,0,51,21,28,13);
      for(let j=-2;j<=2;j++)l(ember,4,35,j*6,50,j*7);
      halo(ember,47,0,19);l(rust,8,-8,-34,-30,-7,-12,35);
    }else{
      p(lead,-43,0,-22,-32,0,-33,-10,0,0,33,-22,32);
      l(steel,6,-34,0,-6,0);pair(()=>fleck(gold,-15,23,4));
    }
  }));
}
function serpent(d:Brush){
  const {t,bone,pair,e,b,l,hook,fleck}=d;
  b(bone,-80,-19,-32,-64,38,-50,98,-26,111,0,98,26,38,50,-32,64,-80,19);
  pair(()=>{
    e(ink,15,35,27,13,-.36);fleck('#99d462',25,32,9);
    hook(old,16,0,51,-29,59,-60,31);
    hook(bone,13,65,29,115,48,124,17+8*t);
    e(ink,78,12,9,5,-.32);
    hook(old,6,-59,4,-25,19,50,5);
  });
  l(ink,5,100,0,144+9*t,0);
  pair(()=>hook('#b95066',6,135+9*t,0,158+9*t,3,166+6*t,15+4*t));
}
function vertebra(d:Brush,i:number,tip:boolean){
  const {bone,at,pair,p,l,cord,hook}=d;
  cord(old,17,-75,0,74,0);
  for(const j of [-1,1])at(j*24,0,0,()=>{
    if(!tip)pair(()=>hook(bone,16,5,4,14,40,-25,54-i*2));
    p(bone,-29,0,-3,-20,24,-12,28,9,-4,21);
    l(old,4,-7,-12,-6,12);
  });
  if(tip)hook(bone,32,-22,0,-73,12,-114,27);
}
function steed(d:Brush){
  const {t,bone,at,pair,e,oval,p,b,l,cord,hook,fleck}=d;
  pair(s=>{
    for(const j of [-1,1]){
      const x=j*48-14,y=x+17*j+17*s*j*t;
      cord(bone,9,x,22,x+j*17,49);
      oval(old,x+j*17,49,7);
      cord(bone,6,x+j*17,49,y,77);
      p('#4d4653',y-10,71,y+10,72,y+15,87,y-8,88);l(steel,3,y-8,74,y+9,74);
    }
  });
  for(let i=0;i<6;i++)oval(bone,-78-i*13,(5+t*16)*Math.sin(.58*i),10-i,8-i*.6);
  ribs(d,16,5,1.1);
  pair(()=>{hook(bone,15,-80,5,-92,46,-53,44);l(bronze,7,-51,31,-42,38,-9,33)});
  b('#664139',-42,-24,-8,-35,-1,24,-39,30);
  l(bronze,6,-31,-23,-30,24);
  at(57,0,.15*t,()=>{
    pair(()=>hook(bone,13,-15,15,-42,21,-38,39));
    p(bone,-36,-10,-19,-34,14,-28,27,-19,67,-17,76,0,67,17,28,19,15,28,-20,34,-36,12);
    pair(()=>{
      e(ink,9,20,12,7,-.25);fleck(ghost,13,20,4);
      e(ink,59,9,6,4);l(old,3,17,7,48,9);
    });
    l(bronze,6,40,-18,40,18);l(old,4,-18,0,-3,0);
  });
}
function lancer(d:Brush){
  const {t,bone,at,pair,layer,oval,p,l,cord,hook}=d;
  pair(s=>{hook('#49606d',14,-2,21,-55,59,-94,49+17*s*t);oval(lead,-5,36,21,16)});
  ribs(d,-8,4,.93);
  limbs(d,s=>[35+14*s*t,s<0?56:60,.23*t],s=>{
    if(s>0){
      cord('#6e4540',8,-141,0,81,0);
      p(steel,61,0,85,-13,136,0,85,13);
      l(bone,4,77,0,120,0);hook('#4c9e96',13,64,-7,38,-28,-3,-17);
    }else for(const j of [-1,0,1])l(bone,4,4,j*5,31,j*10-3);
  });
  layer('head',()=>at(26,0,.08*t,()=>{
    cranium(d,ghost,.95);
    p(lead,-34,0,-22,-29,14,-33,3,0,14,33,-22,29);
    l(steel,6,-26,0,10,0);pair(()=>l(steel,4,9,30,17,24));
    hook('#3b827c',18,-12,0,-46,-27,-97,-15+14*t);
  }));
}
study('lich_marshal','Upright','lich marshal','plum campaign pennant and silver pauldrons',23,marshal);
study('crypt_warden','Upright','crypt warden','bossed round shield and star mace',24,d=>guard(d));
study('cindermaw_toolthief','Upright','tool thief','furnace jaw and stolen chest lid',34,d=>guard(d,true));
study('bone_serpent','Serpent','bone serpent','twin fangs and a chain of paired vertebrae',15,serpent,vertebra);
study('bone_steed','Beast','bone steed','saddle on open ribs and a long skull',25,steed);
study('barrow_lancer','Upright','barrow lancer','teal pennon and long lance',16,lancer);
