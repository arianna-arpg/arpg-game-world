import {study} from './passNineteen';
import type {Brush} from './portraitInk';
import {prism} from './crystalScore';
import {golemStep,processionStep,pulseAt,swayAt} from './livingMotion';
import {shedEmber} from './vigilMotion';
import {fire} from './caldera';
import {talons} from './pitImps';

const sky='#5bd5fd',aqua='#b9fcff',night='#243853',indigo='#486aa9';
function nexus(d:Brush){
  const {t,phase,gold,at,oval,ring,p,l,gem,halo}=d;
  halo(sky,0,0,112);
  ring(indigo,6,0,0,102,58,t*.29);
  ring(aqua,2,0,0,108,64,t*.29);
  at(0,0,.16*t,()=>{
    for(let i=0;i<8;i++)at(0,0,i*.7854,()=>{
      const chime=phase===undefined?0:pulseAt(phase,i*Math.PI/4,5);
      prism(d,i%2?indigo:sky,0,-35,(i%2?40:69)+22*chime,i%2?12:17,.16);
      if(i%2)gem(aqua,0,-93-16*chime,7+5*chime);
      if(chime>0)halo(aqua,7,(i%2?-79:-96)-20*chime,38*chime);
    });
    oval(night,0,0,47);ring(gold,4,0,0,42);
    for(let i=0;i<8;i++)at(0,0,i*.7854,()=>l(aqua,3,29,-4,35,0,29,4));
  });
  at(0,0,phase===undefined?-.43*t:-phase,()=>{
    p(indigo,0,-36,19,0,0,36,-19,0);p(sky,0,-36,0,36,-19,0);
    p(aqua,0,-36,-1,-2,-19,0);l(aqua,3,0,-26,0,27);
  });
  ring(sky,4,0,0,102,58,t*.29,.28,2.86);
}
function hellion(d:Brush){
  const {t,bone,gold,glow,at,pair,e,oval,p,b,l,cord,hook}=d;
  const rust='#a03c2b',sun='#ffaf45',black='#492333',hot='#f46831';
  const beat=d.phase??d.stride;
  const surge=pulseAt(d.phase,2.55,4);
  processionStep(d,black,49);
  pair(s=>{
    const step=d.stride===undefined?undefined:golemStep(d.stride,s);
    const billow=pulseAt(d.phase,3+s*.28,4);
    at(-20,25,-.18*t-.27*billow+.12*swayAt(d.stride,s*1.3),()=>{
      p(rust,43,7,-31,81,-115,78,-64,52,-103,22,-58,23,-76,5);
      p(hot,16,16,-26,69,-106,77,-54,51);
      hook(sun,9,29,11,-36,51,-114,79);
    });
    const x=47+(step?29*step.swing:14*t*s+11*surge);
    const y=66-16*(step?.curl??0)+13*surge;
    cord(rust,22,-13,35,-2,64,x,y);
    talons(d,x,y,-.37+.25*surge,.88,black,sun);
    oval(hot,-2,38+6*surge,27,18,.29);
    shedEmber(d,-31,63,s,65,6);
  });
  b(rust,-99,0,-15,-51,46,-31,56,0,24,36,-25,43);
  // The front ignites first. Fire runs along the spine and lifts
  // both halves of the mantle before streaming off the back.
  for(let j=0;j<3;j++){
    const flare=pulseAt(d.phase,1.48+j*.56,7)+.27*pulseAt(d.stride,1.3+j*.76,4);
    fire(d,-5-j*15,0,.18*swayAt(beat,j*1.8),1.1-j*.17+.5*flare);
    if(flare>.01)d.halo(sun,-38-j*21,0,47*flare);
  }
  at(43+5*t-9*surge,0,.13*swayAt(beat,1),()=>{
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
