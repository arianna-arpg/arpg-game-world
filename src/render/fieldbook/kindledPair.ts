import {study} from './passEighteen';
import type {Brush} from './portraitInk';
import {fire} from './caldera';

const orange='#ff9235',heat='#d9441d',ivory='#fff8c1';
function mote(d:Brush){
  const {t,glow,at,ring,p,l,fleck,halo}=d;
  const a=.25*t;
  halo(orange,0,0,100);
  ring(heat,11,0,0,88,38,a);ring(glow,4,0,0,89,39,a);
  at(0,0,-.4*t,()=>{
    p(heat,-52,-24,-17,-52,34,-44,55,13,17,48,-44,32);
    p(orange,-52,-24,-17,-52,34,-44,19,14,-44,32);
    p(glow,-52,-24,-17,-52,23,-39,-8,3);
    l(ivory,4,-41,-25,-20,-45,6,-43);
  });
  ring(orange,11,0,0,88,38,a,.05,3.09);ring(ivory,4,0,0,87,37,a,.05,3.09);
  for(let i=0;i<3;i++)at(0,0,i*2.094+t*.55,()=>fleck(glow,82,2,5));
}
function sprite(d:Brush){
  const {t,glow,at,pair,e,b,wash,hook,fleck,halo}=d;
  halo(orange,3,0,97);
  fire(d,41,0,.1*t,1.85);
  pair(s=>{
    at(26,12,0,()=>{
      fire(d,0,0,-1.86+.23*t,1.07);fire(d,-18,0,-1.2+.26*t,1.06);
      fire(d,-22,4,-.61+.17*t,.85);
      fleck(glow,-63,56+s*17*t,5);
    });
  });
  b(orange,-31,0,25,-41,65,-23,86,0,65,23,25,41);
  wash(glow,-52,-1,49,-37,83,0,49,37);
  pair(()=>{e('#71302a',60,10,6,4,-.6);e(ivory,62,8,2)});
  hook(ivory,12,39,0,8,-4,-52,5*t);
}
study('ember_wisp','Caldera','orbiting spark','a fire ring around cut amber',10,mote);
study('flame_sprite','Summon','fire sprite','a flutter of living flame',13,sprite);
