import {study} from './passEight';
import type {Brush} from './portraitInk';
const green='#789646',iron='#666275',brown='#714534',hide='#ab6940',grey='#58494a';
function gnasher(d:Brush,n:number){
  const {t,dark,bone,gold,at,pair,shade,e,oval,b,cord,hook,fleck}=d;
  const col=['#bd6538','#c2af5d','#b34731'][n],big=n===2,k=big?1.18:n===1?.86:1;
  pair(s=>{
    at(-37,44,-.37+s*t*.29,()=>{
      oval(shade(col),0,0,35,24);cord(col,15,-17,12,25,37);
      for(let i=-1;i<2;i++)hook(bone,6,24,36+4*i,37,36+8*i,44,42+8*i);
    });
    if(n!==1)for(let j=0;j<3;j++)hook(bone,13,-32+j*20,14,-67+j*17,31,-91+18*j,53+7*j);
  });
  oval(col,-9,0,74,60+t*5);
  for(let j=0;j<(big?5:3);j++)hook(big?bone:brown,13,-23,-32+j*16,-70,-48+j*20,-107+5*t,-45+j*18);
  for(let i=0;i<7;i++)fleck(shade(col,.34),i%2*27-42,i*13-38,i%3+4);
  at(36,0,.06*t,()=>{
    b(shade(col),-22,-46,23,-59,66,-34,70,23,38,53,1,54);
    oval('#451e2d',28,0,33+t*7,48);
    oval('#bd565c',42,0,13,26);
    for(let i=-3;i<=3;i++){
      const y=i*12,x=i*i;
      hook(bone,9,3+.7*x-5*t,y,11+.6*x,y,24-4*t,y*.92);
      hook(bone,8,56-.72*x+6*t,y,43-.7*x,y,35+6*t,.89*y);
    }
    pair(()=>{oval(col,-4,42,18,13);e(dark,0,42,10);fleck(gold,1,42,6);
      if(big)hook(bone,15,42,39,29,70,-6,72)});
  },k);
}
function herder(d:Brush,n:number){
  const {t,dark,bone,gold,glow,at,pair,e,oval,ring,p,b,l,cord,hook,fleck}=d;
  const boss=!n,sling=n===2,hopper=n===1;
  pair(s=>{
    cord(brown,18,-23,18,-47,hopper?58:34,-61+14*t*s,hopper?66:43);
    cord(green,boss?28:17,-12,24,7,boss?75:62,45+13*s*t,60);
    oval(green,46+13*s*t,60,boss?17:12);
    l(hide,8,22+8*s*t,52,24+8*s*t,72);
    for(let j=-1;j<=1;j++)l('#486032',2,49+13*s*t,60+j*6,55+13*s*t,60+j*6);
  });
  oval(brown,-15,0,boss?58:46,boss?58:43);
  l(hide,12,-42,31,-3,-38);
  if(boss){
    pair(()=>{p(iron,-32,28,7,28,14,63,-26,76,-43,59);l('#afb4a7',5,-36,55,-23,67,6,59);fleck(gold,-25,46,6)});
    cord(brown,8,-55,47,-55,-87);p('#9f3128',-52,-84,-122,-79+t*15,-105,-54,-129,-34+t*16,-53,-28);
    l(gold,5,-62,-78,-63,-36);p(bone,-77,-68,-96,-57,-79,-42,-88,-57);
    at(45+13*t,61,.26*t,()=>{cord(brown,9,0,0,22,18);hook(bone,31,32,17,5,62,-43,37);ring(gold,6,32,15,13,19);e(brown,32,15,9,14)});
  }else if(sling){
    p(brown,-104,-43,-26,-43,-26,43,-104,43);
    for(let j=-1;j<2;j++)l(hide,20,-96,j*24,-34,j*24);
    at(-67,0,.22*t,()=>gnasher(d,1),.35);
    pair(()=>l('#d59656',9,-101,36,-29,36));
    l('#e3a760',8,-94,-31,-36,32);
  }else{
    if(!hopper){oval(hide,-54,-32,27,23);l(gold,5,-65,-50,-45,-17)}
    at(47+13*t,60,t*.21,()=>{
      cord(brown,8,hopper?-68:-127,0,51,0);
      for(let j=-1;j<=1;j++)hook(iron,7,39,0,48,j*16,87-j*j*14,j*13);
      l(gold,6,39,-7,39,7);
    });
    if(hopper)ring(hide,6,-32,0,47,72,.18*t,1.24,4.97);
  }
  at(23+t*4,0,.14*t,()=>{
    pair(()=>{p(green,3,16,-46,57,-21,12);p('#ad674d',-9,22,-34,45,-17,19);ring(gold,3,-17,31,6)});
    b(green,-34,0,-11,-37,36,-25,50,0,36,25,-11,37);
    pair(()=>{p(dark,6,9,26,7,10,21);e(glow,14,13,4);hook(bone,6,35,14,45,16,44,8)});
    p('#93ad58',19,-6,54,0,19,6);
    if(boss){l('#963329',8,-12,-25,-2,0,-12,25);fleck(gold,-4,0,5)}
    if(hopper)l(hide,6,-9,-26,-17,0,-9,26);
  },boss?1.05:.94);
}
function warg(d:Brush){
  const {t,dark,bone,gold,at,pair,e,oval,p,b,l,cord,hook,fleck}=d;
  hook(grey,29,-58,0,-124,13,-154,47*t);hook('#90765c',17,-68,0,-121,4,-146,44*t);
  pair(s=>{
    for(let j of [-1,1]){
      const x=j*(52+s*15*t);
      cord(grey,18,41*j,16,48*j,47,x,55);oval('#89735a',x,54,15,11);l('#412f2e',3,x+6,52,x+14,53);
    }
  });
  oval('#776048',-14,0,76,38);
  pair(()=>{for(let i=0;i<4;i++)hook(i%2?'#5e504a':'#8a7259',21,34,7+i*6,6,56,6-i*16,74-i*12+t*8)});
  p(brown,-64,-33,-14,-38,2,0,-14,38,-64,33);
  pair(()=>{oval(hide,-41,33,22,16);l(brown,6,-41,19,-41,45);fleck(gold,-41,36,5)});
  oval('#472e29',-35,0,19,22);
  at(51,0,.13*t,()=>{
    pair(()=>p(grey,21,13,-37,61,-15,8));
    b('#8d745b',-43,0,-3,-40,27,-27,42,-14,76,-11,76,11,42,14,27,27,-3,40);
    pair(()=>{p(dark,3,26,39,9,14,10);e(gold,19,16,4);hook(bone,8,46,13,60,27,65,12)});
    pair(()=>{p('#ab815c',-4,19,-26,46,-19,21);l('#584138',4,34,14,54,10);hook('#a28a6a',12,2,12,-16,23,-38,22)});
    oval('#2c2331',69,0,10,14);
  });
}
study('goblin_warboss','Upright','warband commander','horn and red war pennant',27,d=>herder(d,0));
study('cave_gnasher','Beast','cave hopper','arched jaws and spring legs',17,d=>gnasher(d,0));
study('gnasher_hopper','Upright','goblin rider','reins and short goad',14,d=>herder(d,1));
study('goblin_whelpsling','Upright','kennel porter','live whelp in crate',19,d=>herder(d,2));
study('gnasher_whelp','Beast','gnasher pup','young ochre hide',10,d=>gnasher(d,1));
study('great_gnasher','Beast','great gnasher','hooked tusks and spines',28,d=>gnasher(d,2));
study('gnasher_prodder','Upright','goblin herder','long fork and pack',17,d=>herder(d,3));
study('warg','Beast','saddled warg','shaggy mantle and saddle bags',25,warg);
