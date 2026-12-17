import {study} from './passEighteen';
import type {Brush} from './portraitInk';
import {fire} from './caldera';
import {prism} from './crystalScore';
import {limbs,ribs,cranium} from './bladeCourt';

const stone='#b0a798',ice='#87cfe9',blood='#b6374c',ember='#ed6336';
type Matter='stone'|'fire'|'ice'|'blood';
function lump(d:Brush,kind:Matter,x:number,y:number,k:number,a=0){
  const {bone,glow,at,shade,oval,p,b,l,hook}=d;
  at(x,y,a,()=>{
    switch(kind){
      case 'stone':
        p(shade(stone),-30,16,-28,-16,-14,-29,22,-26,32,9,16,30,-21,26);
        p(stone,-26,12,-24,-15,-14,-26,22,-23,25,10,10,19,-19,20);
        l(bone,4,-21,-4,-20,-13,-11,-21,9,-20);
        l('#695f59',3,-25,12,-10,5,-8,-5,1,-9);
        break;
      case 'ice':
        prism(d,ice,-5,0,45,31,Math.PI/2);
        p('#73b0d3',-5,-27,-33,-17,-39,9,-8,26);
        p('#bfe9fc',-5,-27,-33,-17,-39,9,-5,-11);
        break;
      case 'blood':
        oval(blood,0,0,32,30);l('#ff9692',4,-25,-8,-14,-24,1,-24);
        break;
      case 'fire':
        fire(d,20,0,0,1.15);
        b(ember,-35,0,-4,-32,19,-25,32,0,17,28,-2,26);
        hook('#ffb367',22,19,-7,2,-16,-38,-6);
        hook(glow,8,11,-13,-3,-17,-25,-9);
        break;
    }
  },k);
}
// A common summoning contract. Same stance, different weight distribution in the hands.
function conjure(d:Brush,kind:Matter){
  const {t,dark,bone,glow,at,pair,tint,shade,e,oval,l,cord,hook,fleck}=d;
  const col={stone,fire:ember,ice,blood}[kind],warm=kind==='fire',cold=kind==='ice',wet=kind==='blood';
  const eye=warm?glow:cold?'#e0fdff':wet?'#ffaaa0':bone;
  pair(s=>{
    const x=(wet&&s>0?65:54)+t*s*15,y=(cold?66:61)-t*4;
    lump(d,kind,-56-t*s*10,29,.69,.17);
    cord(shade(col),27,0,44,x,y);
    lump(d,kind,x*.52,y,.61,.07*t*s);
    lump(d,kind,x,y,wet?s>0?1.25:.85:cold?.89:.98,.17*s*t);
    if(!cold&&!wet)for(let j=-1;j<=1;j++)l(shade(col),3,x+13,y+j*12,x+24,y+j*10);
    if(wet)hook(blood,14,-49,20,-71,37,-95,27+t*21*s);
  });
  lump(d,kind,-14,0,1.56);
  pair(s=>{
    lump(d,kind,-13,48,1,.17*s*t);
    if(cold)for(let j=0;j<3;j++)prism(d,ice,-28+17*j,58,51-j*7,12,-2.28-j*.3);
  });
  if(wet){
    for(let i=0;i<5;i++)at(-21,0,i*1.26,()=>l('#eb6f75',4,7,0,19,5,33,1));
    oval('#dc4150',-20,0,14+2*t,16+2*t);
    for(let i=0;i<3;i++)fleck('#e36a79',-88+t*13,-36+i*27,5+i);
  }else if(warm){
    for(let j=-1;j<=1;j++)fire(d,-6,j*15,j*-.21,1.04);
  }else if(cold)prism(d,ice,6,0,74,22,-Math.PI/2);
  at(48+t*5,0,0,()=>{
    lump(d,kind,0,0,.91);
    pair(()=>{
      e(dark,17,11,9,6,-.35);e(eye,20,10,4,3);
      hook(tint(col),6,18,5,5,7,0,17);
    });
  });
}
function skeleton(d:Brush){
  const {t,bone,at,pair,oval,cord,hook}=d;
  at(0,0,0,()=>{
    limbs(d,s=>[47+12*t*s,61,.17*t*s],()=>{
      for(let j=-2;j<=2;j++){
        cord(bone,5,2,0,15,6*j,27,7*j);
        oval(bone,29,7*j,4,4);
      }
    });
    ribs(d,-7,4,1.13);
    pair(()=>hook(bone,11,-3,30,-14,60,-51,64));
  },1.19);
  at(43+6*t,0,0,()=>cranium(d,'#99e4d5',1.24));
}
study('stone_golem','Summon','stone golem','bevelled blocks with split seams',23,d=>conjure(d,'stone'));
study('fire_golem','Summon','fire golem','windblown mantle and burning fists',20,d=>conjure(d,'fire'));
study('bone_golem','Summon','bone golem','knucklebones and an open rib cage',23,skeleton);
study('ice_golem','Summon','ice golem','blue crystal shoulder fans',20,d=>conjure(d,'ice'));
study('blood_golem','Summon','blood golem','a pulsing heart feeding a swollen fist',21,d=>conjure(d,'blood'));
