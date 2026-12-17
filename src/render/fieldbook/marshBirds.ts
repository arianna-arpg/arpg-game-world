import {study} from './passTwenty';
import type {Brush} from './portraitInk';

function toad(d:Brush){
  const {t,pair,hook,b,cord,oval,l,e,fleck,dark}=d;
  pair(s=>{
    const x=-75-14*t,y=79+9*t;
    oval('#6a7037',-52,43,44,22,-.43);
    cord('#929650',13,-82,57,-29,74,x,y);
    cord('#758644',10,33,29,19,73,55+s*7*t,69);
    for(let i=-1;i<=1;i++){
      hook('#c5b46a',6,x,y,x-12,y+i*8,x-30,y+12*i);
      hook('#b6bc68',5,53+s*7*t,69,70,66+i*9,79,73+i*12);
    }
  });
  oval('#899444',-17,0,66,53+5*t);
  for(const [x,y,r] of [[-47,-21,8],[-22,-33,6],[-30,8,11],[-58,16,5],[-8,30,8]])fleck('#536437',x,y,r);
  b('#939c4d',-11,-42,39,-55,92,-29,97,25,47,54,1,40);
  l(dark,4,66,-36,101,0,67,36);
  pair(()=>{oval('#656733',43,37,22,15);e('#ffc865',49,37,14,10);e(dark,51,37,4,10);e('#fff9ce',53,33,3);e(dark,76,12,3)});
}
function heron(d:Brush){
  const {t,pair,cord,hook,oval,p,fleck,gold}=d;
  pair(s=>{
    const y=20+8*s*t;
    cord('#8b7049',5,-21,13,-88,y,-132,y+5);
    hook(gold,5,-128,y+5,-145,y+8,-148,y+17);
  });
  oval('#78879b',-23,0,58,34);
  pair(()=>{for(let j=0;j<3;j++)hook(j%2?'#b8c8cd':'#94a7b6',20,6,14+8*j,-58,17+(17+6*t)*j,-97,6+j*16)});
  cord('#ddd9c7',19,9,0,48,19,41,-14,72,-7);
  oval('#dfdfd2',71,-6,24,17);
  pair(()=>hook('#394054',8,74,6,56,13,12,1+8*t));
  fleck(gold,80,-15,5);fleck(gold,80,4,5);
  p('#dda15e',86,-13,148+10*t,-3,87,2);
}
export function moth(d:Brush,maze:boolean){
  const {t,pair,at,b,hook,oval,cord,fleck,halo,ring}=d;
  const pale=maze?'#9ad0c5':'#b5f3cf',ink=maze?'#36435a':'#588f82',light=maze?'#edd490':'#e5ffdb';
  if(!maze)halo(pale,-41,0,100);
  pair(()=>at(2,9,.13*t,()=>{
    if(maze){
      b(pale,9,0,-14,48,-60,83,-95,45,-51,4);
      hook(ink,8,-16,15,-59,38,-84,64+8*t);
      b(pale,-19,6,-41,66,-24,115,37,121,76,105,68,52,35,6);
      hook(ink,12,28,16,61,52,62,111);
      hook(light,11,47,89,16,118,-18,101);
    }else{
      b(pale,9,0,-21,54,-88,52,-129,11+t*10,-39,7);
      hook(light,10,-14,24,-84,51,-149,17+11*t);
      b(pale,-22,6,-37,60,11,107,69,123,55,52,35,6);
      hook(ink,9,28,16,50,55,63,115);
    }
    if(maze){
      ring(ink,8,23,67,20,15,.7,0,5.5);ring(light,6,24,67,12,9,.7,2,7);fleck(ink,-54,43,10);
    }else for(let j=0;j<3;j++)hook(light,8,j*10,7,-6+j*22,49,15+20*j,95+j*8);
  },1,.94-.28*t));
  oval(ink,-10,0,61,14);oval(pale,25,0,31,23);
  pair(()=>{cord(pale,3,40,9,67,32,77,28);fleck(light,78,28,6);fleck(ink,40,12,5)});
}
function glowMoth(d:Brush){moth(d,false)}
function elk(d:Brush){
  const {t,at,pair,hook,oval,b,fleck,dark,bone}=d;
  pair(s=>{
    for(const x of [-61,20])oval('#674535',x+10*t*s,32,20,11,s*t*.32);
  });
  oval('#936240',-24,0,78,38);hook(bone,22,-76,0,-98,0,-118,5*t);
  pair(()=>{hook('#ce9b65',13,5,16,-45,24,-86,12);hook('#573635',22,28,22,-7,49,-34,35)});
  at(47,0,.11*t,()=>{
    pair(()=>{
      hook('#a2714f',19,0,18,-34,48,-48,29);
      hook(bone,12,14,17,-19,99,-132,110);
      for(let j=0;j<5;j++){
        const x=-5-j*21,y=[42,62,78,90,98][j];
        hook(bone,8,x,y,x-10,y+19,x+2-j*5,y+34-j);
      }
    });
    b('#a6724d',-34,-32,20,-29,59,-15,62,14,-5,36,-36,22);
    pair(()=>{hook('#eac48b',7,27,11,-3,22,-21,15);fleck(dark,21,19,6)});
    oval(dark,55,0,11,16);
  });
}
function crab(d:Brush){
  const {t,at,pair,cord,oval,hook,b,fleck,dark}=d;
  pair(s=>{
    for(let j=0;j<4;j++){
      const x=-55+20*j;
      cord('#bc6546',7,x,22,x+4,72,x-25+8*t*s,90-j*3);
      hook('#744333',7,x-25+8*t*s,90-j*3,x-37,97,x-41,93-j*4);
    }
    at(6,34,.18*t*s,()=>{
      cord('#c76742',15,0,0,41,44,69,21);
      oval('#e48954',65,23,22,17);
      hook('#ffbf77',16,70,31,112,23,105,1);
      hook('#b74f36',10,77,17,94,9,93,-2+10*t);
    },s===1?1.09:.85);
  });
  b('#e18354',-80,-33,-16,-66,43,-47,58,0,43,47,-16,66,-80,33);
  pair(()=>{hook('#ffc78d',11,-61,13,-16,52,37,34);cord('#b65837',8,31,19,58,21);fleck(dark,58,21,8)});
  hook('#b65c3b',7,-59,0,-17,8,4,0);
}
study('marsh_toad','Wild','marsh hopper','warts, folded haunches and spreading toes',13,toad);
study('bog_heron','Wild','wading bird','an S neck and trailing legs behind folded wings',20,heron);
study('glow_moth','Wild','reed moth','pale fans and trailing comet tails',8,glowMoth);
study('taiga_elk','Wild','taiga stag','swept beams with five branching tines',31,elk);
study('shore_crab','Wild','shore scavenger','an orange shell and unequal snapping claws',13,crab);
