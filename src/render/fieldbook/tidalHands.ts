import {footfall,pulseAt,swayAt} from './livingMotion';
import {study} from './passTwentyOne';
import type {Brush} from './portraitInk';

const coral='#dc8251',shade='#a54d35',peach='#ffbd7c';
function crab(d:Brush){
  const {t,pair,at,b,hook,cord,wash,fleck,dark}=d;
  pair(s=>{
    // Three short walking legs behind each of the two reaching limbs.
    for(let j=0;j<3;j++){
      const step=d.stride===undefined?undefined:footfall(d.stride,s,j,.33);
      const x=-84+j*34,y=82-j*6,k=x+11*(step?.reach??0);
      const foot=x-21+(step?23*step.reach:d.phase===undefined?8*t*s*(j===1?-1:1):0);
      const h=y+15-18*(step?.lift??0);
      cord(shade,9,x+14,28,k,y);
      cord(coral,7,k,y,foot,h);
      hook('#53383a',8,foot,h,foot-7,h+8,foot-16,h+6);
    }
    for(const outer of [true,false]){
      const gather=pulseAt(d.phase,(s>0?1.4:4.1)+(outer?.32:0),6);
      const y=(outer?68:33)+(outer?-9:9)*gather;
      const reach=(outer?73:86)+(outer?1:-1)*s*10*t+18*gather+6*s*swayAt(d.stride,outer?.9:0);
      const a=(outer ? .11 : -.11)+(outer?1:-1)*(t*.12-.24*gather);
      cord(shade,14,-5,outer?36:18,28,y,reach,y);
      at(reach,y,a,()=>{
        b(coral,-51,-5,-26,-17,6,-14,26,-5,13,11,-12,15,-44,10);
        hook(peach,10,-33,-7,1,-10,12,-5);
        cord('#f2a56c',12,13,0,36,outer?4:-4);
        hook('#4b3132',14,33,outer?4:-4,51,outer?6:-6,63,outer?-6:6);
      },s<0 ? .94 : 1);
    }
  });
  b(coral,-103,0,-82,-53,-35,-70,16,-51,44,2,9,55,-46,67,-88,42);
  pair(()=>{
    hook(peach,11,-75,29,-34,60,6,36);
    wash(shade,-91,3,-64,11,-54,35,-75,22);
    cord('#994d35',8,11,21,43,16);fleck(dark,43,16,10);
  });
  wash('#f4a762',-80,-7,-38,-29,7,-9,-47,-12,-72,5);
}
study('shore_crab','Wild','four reaching fingers','a coral shell, six walking legs and four dark tips',14,crab);
