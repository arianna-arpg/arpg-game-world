import {study} from './passTwenty';
import type {Brush} from './portraitInk';

const frost='#acf2ff',slate='#536682',pale='#c3bfc3';
function polter(d:Brush){
  const {t,at,p,b,cord,hook,halo,ring,e,gold}=d;
  halo('#afa5ed',0,0,83);
  for(let i=0;i<5;i++)at(0,0,i*1.257+t*.48,()=>{
    ring(slate,3,0,0,86,86,0,-.69,-.34);
    at(85,0,i+t*.9,()=>{
      if(i===1){ring(gold,6,0,-14,9);cord(gold,5,0,-5,0,21,10,21);return}
      if(i%2){p('#8d5942',-8,-27,12,-23,7,27,-9,19);hook('#dc9f71',5,-4,14,4,-16,-3,-22)}
      else p(pale,-9,-13,13,-5,-5,19);
    });
  });
  b('#544664',-63,34,-17,-37,35,-34,61,1,21,33);
  d.pair(()=>{hook('#c8c6ff',10,-23,23,-34,52,34,52-10*t);e(frost,30,15,11,6,-.32)});
}
function banshee(d:Brush){
  const {t,pair,at,p,b,hook,e,cord,l,dark}=d;
  pair(()=>{
    p('#836a98',24,19,-43,74,-26,43,-104,60,-74,24,-131,9+t*15,11,-4);
    for(let i=0;i<3;i++)hook('#cfbcdd',13,18,17+i*8,-41,16+i*17,-115+i*18,5+i*27+10*t);
    cord(pale,9,4,35,8,73,58+13*t,78);
    for(let i=-1;i<=1;i++)hook('#e7d4d4',5,55+13*t,79,74,79+i*13,82+10*t,74+14*i);
  });
  b('#a993bf',-45,-5,-10,-63,54,-39,77,4,43,43,-22,54);
  at(39+4*t,0,0,()=>{
    b('#decfdd',-34,-4,0,-39,47,-24,57,0,38,27,-8,32);
    pair(()=>{hook('#765483',7,-9,24,-37,44,-71,42+12*t);e(dark,10,17,10,6,-.23);l('#775276',4,4,16,-17,11)});
    e(dark,35,0,12+5*t,14+6*t);
  });
}
function wight(d:Brush){
  const {t,pair,p,b,hook,cord,oval,e,l,bone,dark,gold}=d;
  p('#393944',25,-45,-97,-53,-68,-24,-120,4,-71,16,-90,56,38,43);
  pair(s=>{
    for(let i=0;i<4;i++)hook(bone,7,-11-i*18,1,-26-i*18,34,1-i*17,34);
    cord(bone,8,11,39,-9,62,40+s*8*t,69);
    oval(bone,40+s*8*t,69,9,7);
    if(s<0)for(let i=-1;i<=1;i++)hook(bone,4,44+s*8*t,69+i*4,56,69+i*9,63,65+i*8);
    oval('#726f6a',8,42,22,16,.45);l(gold,4,-8,42,4,55,17,54);
  });
  cord('#845637',7,7,75,49,67);p('#bfd4e0',45,59,122+11*t,48,103,65,48,75);
  p(gold,43,48,54,84,42,81);
  b(bone,12,-29,52,-42,67,-20,81,-15,81,16,65,18,53,41,2,21);
  pair(()=>{
    e(dark,51,16,11,9);e(frost,53,16,4);
    for(let j=0;j<2;j++)l('#6b544d',3,70,4+j*8,82,4+j*8);
  });
  p('#b98744',26,-35,-19,-44,1,-20,-22,0,2,21,-19,44,26,35,12,0);
  l(gold,5,24,-34,15,0,24,34);
}
export function veil(d:Brush,x:number,r:number,col:string){
  const {t,at,pair,hook,b,e,glow,halo}=d;
  at(x,0,.08*t,()=>{
    b(col,-62,-4,-33,-42,13,-47,49,-25,53,14,31,43,-21,48);
    b('#171d2e',-3,-3,22,-37,51,-24,56,20,27,32);
    pair(()=>{hook('#93b2be',6,-23,36,24,56,49,14);halo(glow,33,13,11);e(glow,33,13,5,4)});
  },r);
}
function lorn(d:Brush){
  const {t,pair,hook,cord,p}=d;
  pair(s=>{
    p('#384462',21,0,-32,49,-92,64+12*t*s,-70,32,-121,21,-101,6);
    hook(slate,14,-13,15,-53,36,-109,28+19*s*t);
    cord(slate,11,5,35,11,70,66+8*t,53);
    for(let j=0;j<3;j++)hook('#a2bdcb',5,55,57,73,59-j*9,87+9*t,52-j*9);
  });
  veil(d,25,1,slate);
}
function hauler(d:Brush){
  const {t,pair,b,cord,oval,e,hook,at,ring,l,glow}=d;
  const skin='#688989',rust='#b48a63';
  pair(s=>{
    cord('#46525e',24,-10,20,-58,31,-82+11*s*t,47);
    cord(skin,17,22,37,-4,77,52+15*t*s,73);
    oval(skin,52+15*t*s,73,14,12);
  });
  b('#40525b',-90,0,-48,-55,35,-60,51,-22,48,43,-31,58);
  for(let j=0;j<6;j++)ring('#a1a7a7',4,-48+j*9,-41+j*17,12,7,1);
  at(52+15*t,73,-.24-.11*t,()=>{
    cord('#876448',8,-91,0,58,0);hook('#cbcac0',12,52,0,95,0,70,-25);
    l(rust,12,-6,0,12,0);
  });
  b(skin,-11,-21,26,-44,76,-36,87,18,46,39,17,27);
  l('#9bb5a1',4,-1,-18,28,-34,52,-26);
  for(let i=0;i<3;i++)l('#a6bea7',4,67+i%2*3,-7+i*6,78,-9+i*7);
  pair(()=>{e('#2b3543',58,17,12,8);e(glow,61,18,5);hook('#334657',7,52,20,29,41,-19,29)});
  l('#2b3543',6,73,-12,65,2,76,13);
}
study('poltergeist','Undead','flying debris','a door key, wood and shards in a crooked orbit',17,polter);
study('banshee','Undead','mourning veil','a widening shriek and streaming ivory hair',21,banshee);
study('barrow_wight','Undead','barrow guard','a broken burial diadem and four exposed ribs',20,wight);
study('lorn_shade','Riverbound','adrift spirit','a ragged wake and two grasping hands',15,lorn);
study('drowned_hauler','Riverbound','drowned laborer','a rusted gaff and chain across a broad back',24,hauler);
