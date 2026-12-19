import {study,mounts} from './passThirteen';
import type {Brush} from './portraitInk';
import {cranium,ribs,limbs} from './bladeCourt';
import {lamp} from './evensong';

const aged='#bcac8b',tomb='#857963',leather='#704b36',mint='#86e6bc',iron='#5c5860',fog='#b0b8b7',dusk='#534969',lilac='#c4a8ff',brass='#af804b',wine='#863654',umber='#493b39';
function bowman(d:Brush,watch:boolean){
  const {t,bone,gold,at,pair,oval,p,l,cord,hook,gem}=d;
  const x=99+5*t;
  if(watch){
    p('#526056',7,28,-48,44,-74,32,-65,3,-109,-33,-47,-43,-8,-24);
    lamp(d,-48,54,mint,1.18);
  }else{
    for(let i=0;i<3;i++){
      const y=-18-i*9;
      l(aged,4,-97,y,-42,y+8);
      p(fog,-103,y-6,-91,y-5,-79,y+4,-96,y+4);
    }
    cord(leather,21,-76,-21,-8,-5);
  }
  ribs(d,-6,4,.96);
  pair(s=>{
    const hand=s<0?x-4:66+10*t;
    cord(bone,6,0,18,-20,54,hand,40);
    l(aged,4,-21,60,hand,46);
    if(s>0)cord(bone,5,hand,40,x-14+t*6,8);oval(bone,-19,55,7);
    oval(bone,hand,41,9);
  });
  at(23,0,.05*t,()=>{
    cranium(d,watch?mint:gold,.93);
    if(watch){
      p('#696956',-57,0,-21,-33,19,-38,1,-12,7,27,20,34,-28,33);
      hook(aged,6,20,-36,-19,-9,18,34);
    }
  });
  pair(()=>{
    cord(watch?aged:leather,7,x+8,0,x,58,x-29,83);
    l(bone,2,x-29,83,x-17+6*t,0);
  });
  l(leather,6,x-17+6*t,0,x+44,0);
  gem(watch?mint:fog,x+46,0,13);
}
function gravedigger(d:Brush){
  const {t,gold,at,p,b,l,cord,fleck}=d;
  p(umber,-112,-40,-78,-62,-5,-36,35,-8,-23,51,-104,59,-92,28,-119,17);
  p(tomb,-95,-45,-14,-33,8,24,-83,46,-71,7);
  for(let i=-1;i<=1;i++)l(aged,3,-87,i*28,-34,i*19);
  ribs(d,-7,3,.91);
  limbs(d,s=>[34+t*s*20,54,.26*t],s=>{
    if(s>0){
      cord(leather,8,-119,0,49,0);
      p(iron,42,-13,68,-16,90,0,68,16,42,13);
      l(fog,4,56,-12,71,-12,85,0,72,11);
    }else{
      b('#704f39',-8,0,12,-20,36,-12,44,7,23,19,1,9);
      fleck(aged,19,3,5);fleck(tomb,11,-7,4);
    }
  });
  at(18,0,-.15*t,()=>{
    cranium(d,gold);
    p(umber,-5,-37,-21,-26,-48,-21,-58,8,-30,29,3,36,-9,2);
    l(tomb,6,-18,-25,-28,7,-12,30);
  });
}
function bonehound(d:Brush){
  const {t,dark,bone,at,pair,e,oval,p,l,cord,hook,fleck}=d;
  // Tapering vertebrae continue from the breastbone into the tail.
  let x=-54,y=0;
  for(let j=0;j<8;j++){
    const u=x-13,v=y-4+Math.sin(t*1.4-.55*j)*7;
    l(aged,5,x,y,u,v);oval(bone,u,v,8-j*.57,9-j*.75);x=u;y=v;
  }
  pair(s=>{
    const leg=s*t*15;
    for(const j of [-1,1]){
      const a=j===1?24:-56,joint=j===1?9:-83,end=(j===1?82:-45)+j*leg;
      cord(bone,6,a,5,joint,40,end,51);
      l(aged,4,joint,45,end,58);
      oval(aged,joint,42,6,7);oval(aged,end,54,6);
      for(const i of [-1,0,1])hook(bone,5,end,54,end+10,54+i*8,end+16,55+i*7);
    }
  });
  ribs(d,13,5,.82);
  at(47+6*t,0,.1*t,()=>{
    p(bone,-30,-16,-10,-27,23,-23,34,-12,71,-10,74,10,36,13,24,23,-16,26);
    pair(()=>{
      e(dark,13,14,10,7,-.12);fleck(mint,16,14,3);
      p(aged,24,19,49,14,34,12);
      hook(bone,6,44,10,52,23,60,10);
      l(tomb,2,22,5,48,4);
    });
    p(dark,59,0,70,-7,75,0,70,7);
  });
}
function lich(d:Brush){
  const {t,bone,gold,at,pair,p,l,cord,hook,gem,halo}=d;
  // Slabs pushed aside as the lich rises from the turf.
  pair(s=>{
    for(let j=0;j<3;j++){
      const x=-64-j*16,y=54-j*22+s*t*7;
      p(tomb,x,y-14,x+20,y-12,x+12,y+11,x-11,y+13,x-19,y);
      l(aged,3,x-12,y,x+5,y-8,x+15,y-5);
    }
    p(dusk,-89,18,-48,57,10,46,34,17,8,-5);
    hook(lilac,8,-69,19,-49,53,3,38);
  });
  at(6+9*t,0,0,()=>{
    ribs(d,-6,4);
    limbs(d,s=>[40+t*15,61,.23*t],s=>{
      if(s>0){
        cord(dusk,9,-80,0,37,0);
        pair(()=>hook(brass,9,29,0,52,33,71,8));
        gem(lilac,55,0,19);halo(lilac,56,0,29);
      }else for(let j=-1;j<=1;j++)hook(bone,5,7,6*j,25,13*j,42,10*j+6);
    });
    at(25,0,.1*t,()=>{
      cranium(d,lilac,1.05);
      pair(()=>{
        p(dusk,-7,32,-31,52,-22,27,-53,32,-30,8);
        l(gold,4,-10,29,-32,10,-31,1);
      });
      gem(lilac,-19,0,11);
    });
  });
}
function urn(d:Brush){
  const {t,glow,at,pair,ring,b,l,cord,gem}=d;
  pair(()=>cord(brass,10,-17,39,10,78,30,78,47,32));
  b('#c4a673',-70,-47,-32,-65,51,-55,66,-17,66,25,38,55,-42,62,-74,37);
  for(const j of [-1,1])l(brass,9,36*j,-50,42*j,0,36*j,50);
  ring(umber,12,-6,0,37,40);
  at(-5,0,.1*t,()=>cranium(d,glow,1.1));
  pair(()=>gem(glow,58,34,8+3*t));
}
function regent(d:Brush){
  const {t,bone,gold,at,pair,p,cord,hook,gem}=d;
  p(tomb,-102,-46,0,-54,34,0,3,43,-113,50,-83,8);
  limbs(d,s=>[s>0?36+17*t:25,61,.27*t],s=>{
    if(s<0){for(let j=-1;j<=1;j++)hook(bone,5,8,6*j,26,9*j,30,7*j+6);return}
    cord(umber,8,-65,0,56,0);
    hook(fog,23,48,9,108,0,104,-89);
    hook(aged,6,50,14,101,6,105,-67);
    gem(brass,49,0,13);
  });
  ribs(d,-1,4,1.09);mounts(d,'tomb_regent');
  at(23,0,.05*t,()=>{
    cranium(d,gold,1.09);
    pair(()=>{
      hook(brass,13,-19,9,-16,49,12,26);
      for(let i=0;i<3;i++)hook(gold,8,-13,18+i*6,-29,19+i*9,-34+i*10,16+i*14);
    });
    gem(gold,-15,0,13);
  });
}
function coffin(d:Brush){
  const {t,bone,at,pair,ring,p,l,cord,hook}=d;
  p(umber,-106,-28,43,-57,94,-28,94,28,43,57,-106,28);
  pair(()=>{
    for(let i=0;i<4;i++)ring(iron,5,-46+26*i,43+i*4,19,i%2?5:9,.16);
    p(aged,-96,24,41,42,94,17,90,30,46,57,-102,29);
    for(let j=0;j<4;j++)hook(bone,11,41+15*j,39-j*6,56+j*12,24-j*4,58+j*13,16-j*3);
  });
  const x=126+41*t;
  cord(wine,12,27,0,84,0,x,17*t);
  p('#e87985',x-9,17*t,x+9,17*t-9,x+5,17*t,x+9,17*t+8);
  at(-24-19*t,0,-.065*t,()=>{
    p(tomb,-102,-29,30,-51,74,-25,74,25,30,51,-102,29);
    p('#d6c8ac',-93,-21,27,-43,65,-21,65,21,27,43,-93,21);
    pair(()=>l(iron,6,-57,26,22,-30));
    l(aged,4,-88,-14,-72,-16);
  });
}
study('skeleton_archer','Upright','skeletal archer','bone hand and fletched quiver',15,d=>bowman(d,false));
study('barrow_watchman','Upright','barrow watchman','olive cowl and green lantern',16,d=>bowman(d,true));
study('barrow_gravemaker','Upright','gravemaker','grave earth and broad spade',20,gravedigger);
study('barrow_hound','Beast','grave tracker','vertebral tail and narrow skull',17,bonehound);
study('crypt_lich','Upright','surfacing lich','broken ground and lilac crook',22,lich);
study('tomb_regent','Upright','tomb regent','funerary gold leaves and long sickle',21,regent);
study('tomb_phylactery','Fixture','tomb phylactery','skull stopper and gilt handles',12,urn);
study('casket_maw','Fixture','casket maw','sliding lid and reeling tongue',22,coffin);
