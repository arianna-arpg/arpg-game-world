import {study} from './passEighteen';
import {pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';
import {paws} from './meadowFur';

const hot='#ff9c3f',milk='#ffefd2',lilac='#b886ed',violet='#744c99',mist='#a3eaff';
function core(d:Brush){
  const {t,glow,at,pair,e,oval,ring,hook,gem,halo}=d;
  const turn=d.phase??0,outer=-.47+t*.32+turn,inner=.44-t*.26-turn;
  const flash=pulseAt(d.phase===undefined?undefined:2*turn,2.25,9);
  pair(s=>{
    const tip=52+t*17*s+23*swayAt(d.phase,.8*s+1.5);
    hook(hot,12,-11,12,-82,61,-114,tip);
    hook(glow,6,-11,12,-82,44,-113,tip-1);
  });
  halo(hot,0,0,103);
  ring(hot,8,0,0,56,77,outer);
  at(0,0,outer,()=>pair(()=>gem(milk,0,77,11+3*flash)));
  if(d.phase!==undefined)ring(glow,4,0,0,81,35,inner,3.2,Math.PI*2-.07);
  oval(hot,1,0,52,52);e(glow,1,0,39+4*t+6*flash);e(milk,6,-3,26+4*t+12*flash);
  at(0,0,inner,()=>{
    ring(glow,4,0,0,81,35,0,-.07,3.2);
  });
}
function fox(d:Brush){
  const {t,dark,glow,at,pair,e,oval,p,b,hook,fleck,gem,phase,stride}=d;
  const beat=stride??phase;
  const turn=pulseAt(phase,2.4,4)-pulseAt(phase,5.12,5);
  paws(d,violet,milk,.79,14);
  oval(violet,-5,0,63,34);
  pair(()=>{
    gem(milk,-18,22,5);
    hook(milk,11,14,24,4,22,-21,33);
  });
  // Paint the raised brush over the haunch. The root stays buried in the
  // coat while the bend and the cream tip follow at different delays.
  const sweep=-.16+.26*t+.19*swayAt(beat,.85);
  const curl=12*swayAt(beat,1.6)+6*swayAt(phase===undefined?undefined:phase*2,1.2);
  at(-37,0,sweep,()=>{
    const tip=58+curl,mid=23+curl*.43;
    b(violet,8,0,-14,-14,-57,-23,-93,-7,-101,tip,-67,mid+18,-25,26);
    // Keep the start of the dorsal stripe on the spine as the brush turns.
    const x=Math.cos(sweep),y=-Math.sin(sweep);
    d.cord(lilac,18,60*x,60*y,26*x,26*y-4,0,0,-50,-9,-78,mid);
    if(beat!==undefined)d.halo(mist,-78,mid,12+18*pulseAt(beat,3.9));
    b(milk,-51,-15,-87,-11,-101,tip,-73,mid+18,-46,25,-62,14,-45,7,-65,3);
  });
  at(52+5*swayAt(stride,.3),0,.11*t+.16*turn,()=>{
    // Both ear roots are inside the skull's outline, even during a flick.
    pair(s=>{
      const flick=.32*pulseAt(phase,s>0?2.15:4.87,15)+.12*swayAt(stride,.28*s);
      at(-8,23,flick,()=>{
        p(lilac,18,-4,-35,38,-18,-8);
        p(violet,5,3,-27,29,-14,1);
        hook(milk,5,-15,2,-19,9,-23,19);
      });
    });
    b(lilac,-38,0,-25,-40,12,-34,53,0,12,34,-25,40);
    pair(()=>{
      hook(milk,13,34,5,15,26,-14,31);
      fleck(dark,15,14,6.5);
    });
    if(beat!==undefined)d.halo(mist,-3,0,8+17*pulseAt(beat,1.9));
    gem(glow,-3,0,8);e(dark,44,0,6);
  });
}
function spirit(d:Brush){
  const {t,pair,e,oval,ring,l,hook,fleck,halo}=d;
  const nod=pulseAt(d.phase,2.52,6),tilt=t*.3+.26*swayAt(d.phase,.94);
  halo(mist,9,0,92+12*nod);
  pair(s=>{
    const wave=s*swayAt(d.phase,1.55),y=35+23*t*s+31*wave;
    const x=-114+20*nod;
    hook(mist,14,-1,20,-66,-1+24*s*swayAt(d.phase,.37),x,y);
    l(milk,3,-4,17,-84,19+15*s*swayAt(d.phase,.37),x-5,y);
    fleck(mist,x+32,y+8,4+2*nod);
  });
  ring(mist,4,-5,0,36,76,tilt);
  const open=1-.92*pulseAt(d.phase,2.6,32);
  d.at(-9*nod,0,.16*swayAt(d.phase),()=>{
    oval(mist,14,0,59,54);
    e('#ddf9ff',25,0,46,44);
    pair(()=>{
      d.at(50,18,0,()=>{
        fleck('#263749',0,0,9);e(milk,1,-3,3);
      },open,1);
      e('#edbcbd',35,28,5,3);
    });
  });
  ring(milk,3,-5,0,36,76,tilt,1.5,4.72);
}
study('flame_core','Summon','twin-tailed fire mote','a white heart inside two hoops',10,core);
study('arcane_familiar','Summon','companion fox','cream brush and amethyst ears',14,fox);
study('spirit_wisp','Summon','spirit of the frost','a pair of ink eyes and silk trails',11,spirit);
