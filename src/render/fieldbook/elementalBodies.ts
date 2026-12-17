import {study} from './passSixteen';
import type {Brush} from './portraitInk';

const snow='#ebffff',aqua='#87e9fb',wind='#a3e2d9',ember='#fc7531',ice='#6caed6';
function eyes(d:Brush,x:number,col:string){
  const {dark,pair,e,fleck}=d;
  pair(()=>{e(dark,x,15,10,7,-.2);fleck(col,x+3,14,5)});
}
function fire(d:Brush){
  const {t,glow,pair,b,hook,fleck,halo}=d;
  halo(ember,1,0,96);
  pair(s=>{
    const y=20*t*s;
    hook('#ad3731',31,8,38,-66,81,-101,66+y);
    hook(ember,18,36,29,-9,98,-68,65+y*.5);
    hook('#ffbf48',13,8,41,-36,63,-57,41+y);
    fleck(glow,-104,37+y,4);
  });
  b(ember,-134,13*t,-46,-22,-66,-75,19,-52,72,-28,75,33,14,56,-51,48,-38,20);
  b('#ffb437',-85,9*t,-15,-14,-28,-48,37,-31,62,0,27,35,-47,41,-16,13);
  hook(glow,30,28,0,-21,18,-47,-14+15*t);eyes(d,44,glow);
}
function gale(d:Brush){
  const {t,pair,oval,ring,hook,halo}=d;
  const a=t*.48;
  for(let i=-1;i<=1;i++){
    const x=i===0?-159:-118,y=47*i+18*t;
    hook('#76bcb9',22,10,25*i,-83,10*i,x,y);
    hook('#cefcf0',9,10,28*i,-83,12*i,x,y);
  }
  halo(wind,0,0,91);
  ring('#65aeb2',5,0,0,56,87,a);
  oval(wind,6,0,61,51);
  for(let i=0;i<3;i++)ring(snow,5-i,3,0,35+i*19,52+i*14,a,1.1+i+t,3.3+i+t);
  eyes(d,44,'#f1ffff');
  pair(s=>hook(snow,12,-31,52,-67,101,-114,57+s*20*t));
}
function frost(d:Brush){
  const {t,at,oval,ring,p,l,gem,halo}=d;
  halo(aqua,0,0,93);
  for(let i=0;i<6;i++)at(0,0,1.047*i+t*.62,()=>{
    ring(ice,3,0,0,85,85,0,-.46,0);
    oval(aqua,85,0,i%2?9:15);
  });
  at(0,0,t*.13,()=>{
    p(ice,-70,0,-34,-53,32,-53,67,0,32,53,-34,53);
    p('#acdeee',-33,-52,31,-52,54,0,21,38,-39,27);
    p('#5992b9',-69,0,-33,-52,-33,5,30,53,-34,53);
    l(snow,4,-63,0,-33,-48,27,-48);
    gem(snow,-17,-9,16,1.2);eyes(d,34,aqua);
  });
}
// Cut each limb from the same material as the torso. Bevels catch light on two edges.
function block(d:Brush,col:string,x:number,y:number,w:number,h:number,crack=false){
  const {at,tint,shade,p,l}=d;
  at(x,y,0,()=>{
    p(shade(col),-w+6,-h,w-6,-h,w,3-h,w,h-7,w-7,h,6-w,h,-w,h-6,-w,8-h);
    p(col,3-w,8-h,8-w,2-h,w-8,2-h,w-5,h-10,w-11,h-6,2-w,h-6);
    l(tint(col,.62),3,5-w,h-12,5-w,8-h,9-w,5-h,w-12,5-h);
    if(crack){
      l(shade(col,.69),3,-6,-h,-2,1-h*.5,-8,0,1,7,-4,h-5);
      l(shade(col,.7),2,-8,0,6,2,11,-4);
    }
  });
}
export function sentinel(d:Brush,glass=false){
  const {t,dark,at,pair,shade,p,l,cord,gem}=d;
  const col=glass?'#a4cde1':'#a9a18d',light=glass?aqua:'#d6effd';
  block(d,col,-29,0,47,48);
  pair(s=>{
    const u=(glass?(s<0?60:19):37)+s*t*12,y=glass?68:65;
    cord(shade(col),24,-19,31,-23,y,u,y);
    if(glass&&s<0)block(d,col,16,y,18,18);
    at(u,y,-.09+t*.12*s,()=>{
      block(d,col,0,0,25,24,!glass);
      for(const x of [-11,1,13])l(shade(col),3,x,13,x,22);
      if(glass)gem(aqua,-2,-3,16,1.57);
    });
    block(d,col,-31,56,26,26,true);
    if(glass)gem(snow,-33,55,13,-.4);
  });
  for(let j=0;j<3;j++){
    const x=-54+j*23;
    block(d,col,x,0,10,34);
    l(light,glass?6:3,x-3,-26,x-3,24);
  }
  at(26+t*6,0,t*.08,()=>{
    block(d,col,0,0,30,26,true);
    pair(()=>{
      p(dark,10,4,26,6,30,19,9,15);
      l(light,4,18,9,26,13);
    });
    if(glass)p(snow,-17,0,-4,-9,26,0,-4,9);
  });
}
study('ember_elemental','Elemental','coiling fire','hot core and twin tongues',18,fire);
study('gale_elemental','Elemental','crosswind','seafoam curls around a tilted orbit',18,gale);
study('frost_elemental','Elemental','hexagonal ice','six alternating satellites',22,frost);
study('stone_sentinel','Golem','quarry giant','ribbed courses and cracked fists',22,d=>sentinel(d));
