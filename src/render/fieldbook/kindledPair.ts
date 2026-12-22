import {study} from './passEighteen';
import {cycleProgress,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';
import {fire} from './caldera';

const orange='#ff9235',heat='#d9441d',ivory='#fff8c1';
function mote(d:Brush){
  const {t,glow,at,ring,p,l,fleck,halo}=d;
  const a=.25*t+.46*swayAt(d.phase,1.36);
  // Use the ellipse itself to place each spark. The amber hides the far half.
  const sparks=(front:boolean)=>{
    if(d.phase===undefined)return;
    for(let i=0;i<3;i++){
      const angle=d.phase*2+i*Math.PI*2/3,y=Math.sin(angle);
      if((y>=0)!==front)continue;
      at(0,0,a,()=>fleck(glow,88*Math.cos(angle),38*y,7+2*y));
    }
  };
  halo(orange,0,0,100);
  ring(heat,11,0,0,88,38,a);ring(glow,4,0,0,89,39,a);
  sparks(false);
  at(0,0,-.4*t-.23*swayAt(d.phase,.6),()=>{
    p(heat,-52,-24,-17,-52,34,-44,55,13,17,48,-44,32);
    p(orange,-52,-24,-17,-52,34,-44,19,14,-44,32);
    p(glow,-52,-24,-17,-52,23,-39,-8,3);
    l(ivory,4,-41,-25,-20,-45,6,-43);
  });
  ring(orange,11,0,0,88,38,a,.05,3.09);ring(ivory,4,0,0,87,37,a,.05,3.09);
  if(d.phase===undefined){
    for(let i=0;i<3;i++)at(0,0,i*2.094+t*.55,()=>fleck(glow,82,2,5));
  }else sparks(true);
}
function sprite(d:Brush){
  const {t,glow,at,pair,e,b,wash,hook,fleck,halo}=d;
  const beat=d.phase===undefined?undefined:4*d.phase+.5*Math.sin(d.phase);
  const flick=swayAt(beat,.7);
  halo(orange,3,0,97+13*flick);
  fire(d,41,0,.1*t+.18*swayAt(d.phase,.74),1.85+.27*flick);
  pair(s=>{
    const fan=swayAt(beat,.21*s);
    at(26,12,.2*fan,()=>{
      fire(d,0,0,-1.86+.23*t,1.07+.11*fan);
      fire(d,-18,0,-1.2+.26*t+.17*flick,1.06+.17*flick);
      fire(d,-22,4,-.61+.17*t+.22*swayAt(beat,1.5),.85+.21*swayAt(beat,1.5));
      if(d.phase===undefined)fleck(glow,-63,56+s*17*t,5);
      else{
        const u=cycleProgress(2*d.phase,s*1.7);
        fleck(glow,-47-82*u,53+s*17*t+14*fan,7*Math.sin(Math.PI*u));
      }
    });
  });
  b(orange,-31,0,25,-41,65,-23,86,0,65,23,25,41);
  wash(glow,-52,-1,49,-37,83,0,49,37);
  pair(()=>{e('#71302a',60,10,6,4,-.6);e(ivory,62,8,2)});
  hook(ivory,12,39,0,8,-4,-52-16*flick,5*t+16*swayAt(beat,1.8));
}
study('ember_wisp','Caldera','orbiting spark','a fire ring around cut amber',10,mote);
study('flame_sprite','Summon','fire sprite','a flutter of living flame',13,sprite);
