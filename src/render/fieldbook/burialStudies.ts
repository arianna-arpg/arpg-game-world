import {study} from './passSeven';
import type {Brush} from './portraitInk';

const flax='#d8bf8c',clay='#9d774c',jet='#36333c',stone='#85817b',lapis='#386475',turq='#83e2cf';
function scarab(d:Brush){
  const {t,gold,glow,pair,oval,b,l,cord,hook,fleck,gem}=d;
  pair(s=>{
    for(let i=-1;i<2;i++){
      cord(clay,6,32*i,20,48*i+13*s*t,61,66*i+19*s*t,72);
    }
    hook(gold,8,46,21,89,43,88,11+t*7);
  });
  oval(clay,0,0,76,54);
  pair(()=>{
    b(gold,34,0,31,40,-24,61,-72,31,-76,1);
    hook(glow,7,-63,7,-24,43,20,28);
  });
  l(clay,5,-74,0,24,0);oval(gold,38,0,22,39);
  gem(lapis,33,0,15);pair(()=>fleck(jet,54,20,5));
}
function jar(d:Brush,x:number,y:number,k:number,kind=0){
  const {gold,at,pair,oval,p,l,hook,fleck}=d;
  at(x,y,0,()=>{
    oval(clay,-6,0,33,24);oval(flax,-8,0,27,22);
    l(gold,6,6,-19,9,0,6,19);oval(jet,20,0,15,19);
    if(kind===1)pair(()=>p(jet,15,4,-3,28,26,13));
    if(kind===2)hook(gold,16,26,1,44,1,35,14);
    if(kind===3)pair(()=>oval(stone,17,17,9));
    pair(()=>fleck(turq,24,8,3));
  },k);
}
function wrap(d:Brush,x:number,y:number,w:number,h:number){
  const {p,l}=d;
  p(flax,x-w,y-h*.75,x+4,y-h,x+w,y-h*.7,x+w,y+h*.7,x,y+h,x-w,y+h*.8);
  for(let j=-1;j<2;j++)l(clay,3,x+w*j*.52-9,y-h*.8,x+w*j*.48+9,y+h*.84);
}
function effigy(d:Brush,n:number){
  const {t,bone,gold,glow,at,pair,layer,e,oval,ring,p,b,l,cord,hook,fleck,gem,halo}=d;
  const file=n===6,royal=n===5,wide=n===2||royal;
  if(n===3){
    pair(s=>{
      cord(stone,12,-11,16,-37,56,36+s*t*20,68);
      for(let j=-1;j<2;j++)hook(flax,6,33+s*t*20,68,62,68+j*10,91+s*t*22,68+j*16);
      hook(clay,13,-8,18,-76,57,-108,30+14*s*t);
    });
    wrap(d,-24,0,43,34);
    l(jet,5,-56,-22,-20,28,-7,-6);
    oval(flax,29,0,29,26);p(flax,31,-22,61,-12,61,14,31,21);
    pair(()=>{oval(jet,37,12,9);fleck(glow,40,12,4);l(jet,3,53,6,60,6)});
    return;
  }
  if(n===1){
    p(clay,25,-24,-97,-46,-111,51,22,33);
    for(let j=-1;j<2;j++)l(flax,6,0,j*19,-89,30*j);
    cord(stone,14,1,17,31,58);
    cord(clay,7,-81,57,80+t*10,57);halo(glow,85+t*10,57,36);fleck(glow,85+t*10,57,16);
    cord(clay,15,-18,-19,10,-48);oval(stone,33,53,10);
    at(15,-51,.23*t,()=>jar(d,0,0,1.1));
    jar(d,-64,-32,.65);
  }else{
    pair(s=>cord(stone,21,-22,24,9,56,44+s*t*10,51));
    if(wide){
      p(clay,-122,-46,9,-62,42,-37,42,37,9,62,-122,46);
      p(flax,-114,-37,-6,-49,21,-21,21,21,-6,49,-114,37);
      l(gold,8,-98,-34,-98,34);
      if(!royal)l(jet,5,-116,13,-85,8,-89,-9,-61,-1,-68,-33);
      pair(()=>cord(royal?gold:stone,20,3,48,31,47));
    }
    pair(s=>{oval(stone,43+s*t*10,51,12,11);l(flax,5,2,49,6,59)});
    if(file)layer('board',()=>{
      p(lapis,-55,-48,-47,-89,48,-87,77,-60,47,-44);
      l(gold,5,-49,-77,39,-77,62,-59);gem(gold,11,-65,15);
    });
    else if(n===0){
      b(flax,-73,-42,-66,-87,43,-88,77,-59,41,-38);
      l(clay,5,-57,-67,45,-68);gem(stone,20,-66,16);
    }
    at(41+t*14,57,-.16*t,()=>{
      cord(clay,7,-33,0,39,0);
      if(n===2)p(stone,14,-20,59,-20,58,25,7,22);
      else if(n===4){ring(gold,6,37,0,18);fleck(turq,38,0,12)}
      else hook(royal?gold:bone,17,16,0,85,10,royal?118:84,-21);
    });
  }
  if(n===4||file){
    p(lapis,-66,-36,8,-29,23,27,-69,41);
    for(let j=-1;j<2;j++)gem(turq,-44,20*j,8);
  }
  wrap(d,wide?-16:-7,0,wide?46:39,wide?44:33);
  if(wide)pair(()=>{p(clay,-116,12,-78,28,-112,33);gem(royal?turq:gold,-84,0,14)});
  if(royal)pair(()=>{
    hook(gold,22,18,16,-23,95,-99,72+t*8);
    gem(turq,-74,71,11);gem(gold,32,83,13);
  });
  layer('head',()=>{
    oval(royal?gold:stone,33,0,26,wide?32:24);
    pair(()=>{e(jet,45,11,9,4,.3);if(n===4||royal)fleck(turq,48,11,4)});
    l(royal?jet:clay,5,14,-17,24,0,14,17);
    if(royal)gem(lapis,31,0,13);
  });
}
function ward(d:Brush,n:number){
  const {t,dark,bone,gold,at,pair,e,oval,p,l,cord,hook,fleck,gem}=d;
  const ape=n===3,hawk=n===2;
  if(hawk)pair(s=>{
    for(let i=0;i<6;i++)hook(i%2?gold:flax,20,4,19,-31,65,-124+i*13,28+i*19+s*t*16);
    hook(lapis,13,15,17,-11,69,-51,97);
  });
  if(n===4||hawk)p(clay,14,-24,-94,-44,-94,47,14,30);
  if(!hawk)pair(s=>{
    const y=ape?76:49,x=(ape?60:37)+s*16*t;
    cord(clay,ape?28:13,-21,21,-33,y,x,y);
    if(n===4){oval(flax,x,y,11);return;}
    oval(ape?stone:flax,x,y,ape?25:10,ape?25:11);
    for(let j=-1;j<2;j++)hook(flax,ape?12:6,x+9,y+j*9,x+28,y+j*14,x+40,y+j*8-9);
  });
  wrap(d,-10,0,ape?58:42,ape?54:34);
  if(n===4){
    at(40,60,-.08+t*.2,()=>{
      pair(()=>{p(bone,-25,0,-26,32,23,27,25,0);for(let j=1;j<=3;j++)l(clay,2,-13,7*j,12,7*j)});
    });
    pair(()=>gem(gold,-30,64+9*t,14));
  }
  jar(d,-43,n===4?-18:0,.91,n);
  if(ape)jar(d,-24,-53,.89,n);
  if(n===1)pair(()=>{p(jet,41,20,-22,53,11,4);hook(clay,9,31,22,2,33,-10,45)});
  oval(hawk?gold:jet,36,0,26,ape?37:25);
  if(n===1){p(jet,42,-21,103,0,42,21);fleck(dark,96,0,9)}
  if(hawk)hook(gold,26,51,0,93,1,70,22);
  if(ape){pair(()=>oval(stone,35,33,13));oval(stone,57,0,21,21)}
  if(n===4)l(gold,7,32,-21,25,0,32,21);
  pair(()=>{e(jet,48,13,8,6);fleck(turq,51,13,5)});
}
study('tomb_scarab','Arthropod','vault scarab','gilt wing cases',13,scarab);
study('sarcophate_legionary','Upright','linen legionary','wrapped limbs and lid',19,d=>effigy(d,0));
study('canopic_bearer','Upright','embalmer','sealed jars and light',21,d=>effigy(d,1));
study('sarcophagus_warden','Construct','walking tomb','cracked case',36,d=>effigy(d,2));
study('risen_husk','Upright','unsealed husk','frayed strips and bone fingers',17,d=>effigy(d,3));
study('ushabti_sentinel','Construct','watcher statue','turquoise glyphs',22,d=>effigy(d,4));
study('canopic_jackal','Upright','jackal courser','pointed stopper and muzzle',20,d=>ward(d,1));
study('canopic_falcon','Winged','falcon seer','ray feathers and hooked beak',21,d=>ward(d,2));
study('canopic_ape','Upright','ape guardian','double vessel and heavy knuckles',27,d=>ward(d,3));
study('canopic_vizier','Upright','vizier','sealed jar and open book',21,d=>ward(d,4));
study('sand_regent','Upright','burial regent','gilt case and orbiting seals',43,d=>effigy(d,5));
study('ushabti_file','Construct','ushabti infantry','faience guard',17,d=>effigy(d,6));
