import {study} from './passSeventeen';
import {cycleProgress,footfall,pulseAt} from './livingMotion';
import type {Brush} from './portraitInk';
import {cranium} from './bladeCourt';

function grave(d:Brush){
  const {t,at,p,l,hook,gem}=d;
  p('#615c59',-79,39,-64,23,67,23,79,40,74,71,-65,71);
  p('#9e9281',-75,44,-55,20,64,20,75,44);
  p('#ada99a',-50,35,-50,-43,-32,-73,-15,-79,-6,-61,5,-80,27,-80,49,-45,49,36);
  l('#d5ceb9',4,-45,30,-45,-45,-31,-68,-20,-73);
  l('#625c5b',4,-7,-61,-13,-50,0,-37,-8,-19);
  at(0,-2,1.57,()=>cranium(d,'#574549',.68));
  for(let i=-1;i<=1;i++)gem('#dbd0b3',42*i,54,8+2*t);
  for(const s of [-1,1])hook('#a8d8c1',6,s*53,32,s*(90+17*t),-7,s*62,-41+9*t);
}
function avatar(d:Brush){
  const {t,at,pair,oval,b,cord,hook,fleck}=d;
  const clot='#8b213d',red='#ce3045',shine='#ff7a74';
  const phase=d.phase??d.stride;
  const beat=(delay:number)=>pulseAt(phase,1.38+delay,23)+.7*pulseAt(phase,2.37+delay,19);
  const pump=beat(0);
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const u=step?step.reach*24:s*t*22;
    const lift=step?.lift??0;
    cord(clot,23,-27,11,-45,57,21+u,61);
    b(red,-44,31,-53,77,25+u,91,43+u,46,-5,36);
    oval(red,-20,56,22,21);oval('#b32136',6+u,66,26,18);
    for(let j=0;j<3;j++){
      const flex=beat(.53+j*.31)+lift*.8;
      hook(clot,21+3*flex,14+u,54+13*j,66+u,46+20*j-9*lift,101+u-j*9-13*flex,22+j*21+19*flex);
      hook(shine,7,17+u,52+j*12,56+u,53+20*j-9*lift,94+u-j*9-13*flex,26+j*21+19*flex);
    }
    hook(red,16,-37,25,-76,79+u,-123,64-u);fleck(shine,-124,63-u,6);
  });
  for(const [x,y,r] of [[-70,3,28],[-42,19,33],[-36,-26,31],[8,0,41],[41,2,29]]){
    const swell=beat(.5-x*.01);
    oval(clot,x,y,r+3*t+6*swell);hook(red,7,x-19,y-7,x,y-27-8*swell,x+20,y-4);
  }
  for(const s of [-1,1])cord('#f35059',5,-77,3,-45,s*27,-14,s*12,4,0);
  at(11,0,.11*t,()=>{
    b(red,-36,0,-31,-30,2,-37,39,-7,43,0,6,34,-31,28);
    hook(shine,11,-24,-14,3,-32,31,-6);
    b('#5a1631',-7,0,7,-18,32,0,8,17);
    fleck('#ffb799',11,0,7);
  },1+.11*t+.22*pump);
  for(let i=0;i<4;i++){
    if(phase===undefined)fleck(red,-107-i*9,9*Math.sin(2*i+t)+i*2,7-i);
    else{
      const u=cycleProgress(phase,i*Math.PI/2);
      fleck(red,-86-61*u,17*Math.sin(phase-3*u+i)*u,9*Math.sin(Math.PI*u));
    }
  }
}
study('unquiet_grave','Puzzle','exhumation marker','split weathered cap and ivory relief',14,grave);
study('chalice_blood_avatar','Construct','walking blood clot','arterial claws and a beating core',27,avatar);
