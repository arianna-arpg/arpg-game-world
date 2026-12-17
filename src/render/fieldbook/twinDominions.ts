import {study} from './passNineteen';
import type {Brush} from './portraitInk';
import {prism} from './crystalScore';
import {fire} from './caldera';
import {talons} from './pitImps';

const sky='#5bd5fd',aqua='#b9fcff',night='#243853',indigo='#486aa9';
function nexus(d:Brush){
  const {t,gold,at,oval,ring,p,l,gem,halo}=d;
  halo(sky,0,0,112);
  ring(indigo,6,0,0,102,58,t*.29);
  ring(aqua,2,0,0,108,64,t*.29);
  at(0,0,.16*t,()=>{
    for(let i=0;i<8;i++)at(0,0,i*.7854,()=>{
      prism(d,i%2?indigo:sky,0,-35,i%2?40:69,i%2?12:17,.16);
      if(i%2)gem(aqua,0,-93,7);
    });
    oval(night,0,0,47);ring(gold,4,0,0,42);
    for(let i=0;i<8;i++)at(0,0,i*.7854,()=>l(aqua,3,29,-4,35,0,29,4));
  });
  at(0,0,-.43*t,()=>{
    p(indigo,0,-36,19,0,0,36,-19,0);p(sky,0,-36,0,36,-19,0);
    p(aqua,0,-36,-1,-2,-19,0);l(aqua,3,0,-26,0,27);
  });
  ring(sky,4,0,0,102,58,t*.29,.28,2.86);
}
function hellion(d:Brush){
  const {t,bone,gold,glow,at,pair,e,oval,p,b,l,cord,hook}=d;
  const rust='#a03c2b',sun='#ffaf45',black='#492333',hot='#f46831';
  pair(s=>{
    at(-20,25,-.18*t,()=>{
      p(rust,43,7,-31,81,-115,78,-64,52,-103,22,-58,23,-76,5);
      p(hot,16,16,-26,69,-106,77,-54,51);
      hook(sun,9,29,11,-36,51,-114,79);
    });
    const x=47+14*t*s;
    cord(rust,22,-13,35,-2,64,x,66);
    talons(d,x,66,-.37,.88,black,sun);
    oval(hot,-2,38,27,18,.29);
  });
  b(rust,-99,0,-15,-51,46,-31,56,0,24,36,-25,43);
  for(let j=0;j<3;j++)fire(d,-5-j*15,0,0,1.1-j*.17);
  at(43+5*t,0,0,()=>{
    pair(()=>{
      hook(black,20,9,20,15,93,-77,80);
      hook(gold,12,-40,76,-55,80,-79,80);
      hook(hot,13,-3,33,-25,66,-52,54);
    });
    p(rust,-49,0,-18,-37,27,-27,61,-8,61,8,27,27,-18,37);
    pair(()=>{
      p(black,-5,13,35,8,26,22,5,26);
      e(glow,21,15,9,3,-.44);
      p(hot,-41,28,-10,0,32,6,0,13);
      hook(bone,8,39,14,58,24,68,11);
    });
    p(black,45,0,55,-6,64,0,55,6);
    l(sun,4,-28,0,2,0,35,0);
  });
}
study('leyline_sovereign','Elemental','leyline nexus','a silent crystal spindle inside turning runes',58,nexus);
study('hellion_tyrant','Legion','riftborn hellion','long forked horns over a fire mantle',58,hellion);
