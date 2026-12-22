import {study} from './passNineteen';
import {pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';

const reed='#749b71',hide='#416f62',wet='#24494c',lit='#bfd296',ivory='#f1d8a2';
// The four sockets belong to the torso. A claw includes its own elbow,
// and the tail is built towards +x, then turned by the rear socket.
function carapace(d:Brush,x:number,y:number,k:number){
  const {at,pair,p,l,hook}=d;
  at(x,y,0,()=>{
    p(hide,-47,0,-24,-53,19,-54,36,-36,29,0,36,36,19,54,-24,53);
    pair(()=>{
      p(reed,-40,1,-21,40,17,51,10,22,21,0);
      hook(lit,6,-35,5,-29,33,-13,43);
      l(wet,3,-11,3,3,22,-3,34);
    });
    p(wet,32,0,-6,12,-48,0,-6,-12);
    p(lit,21,0,-5,-6,-45,0);
  },k);
}
function trunk(d:Brush){
  const {t,pair,oval,cord,hook}=d;
  cord(hide,48,-115,0,111,0);
  pair(()=>{
    cord(wet,37,-2,52,12,97,45,113);
    hook(lit,7,-19,48,5,105,39,112);
    hook(reed,20,-41,47,-79,95,-146,87+7*t+26*swayAt(d.phase,1.28));
    hook(lit,8,-39,55,-95,79,-122,98+8*t+24*swayAt(d.phase,1.39));
  });
  oval(wet,-5,0,119,86+2*t);
  for(let j=0;j<5;j++)carapace(d,83-41*j+8*swayAt(d.phase,.8*j),0,1.45-.24*Math.abs(j-2)+.03*t+.15*pulseAt(d.phase,.74*j));
  pair(()=>hook(lit,6,87,52,52,82,-55,68));
}
function head(d:Brush){
  const {t,dark,glow,pair,e,b,cord,hook,fleck}=d;
  const jaw=15+8*t+28*pulseAt(d.phase,2.5,5)-10*pulseAt(d.phase,3.4,28);
  cord(hide,50,-94,0,-7,0);
  b(wet,-60,-23,-3,-55,32,-44,106,-29,115,0,106,29,32,44,-3,55,-60,23);
  pair(()=>{
    b(hide,-64,4,-40,49,10,58,94,28+jaw,107,12+jaw,60,5);
    for(let i=0;i<4;i++)hook(ivory,8,43+16*i,32-4*i+jaw,48+16*i,42-4*i+jaw,54+i*16,41-i*4+jaw);
    hook(lit,8,-14,48,-39,59,-76,38);
  });
  b(reed,-63,0,-16,-51,17,-47,46,-29,103,-25,116,0,103,25,46,29,17,47,-16,51);
  pair(()=>{
    e(wet,16,31,16,10,-.31);fleck(glow,20,30,7);e(dark,22,30,2,5);
    hook(lit,8,31,17,-3,19,-39,35);
    hook(wet,8,90,10,84,6,81,17);
    e(lit,41,11,4);
  });
  hook(hide,16,-47,0,0,-9,70,0);
}
function claw(d:Brush){
  const {t,at,pair,oval,p,cord,hook}=d;
  cord(wet,58,-95,-54,-86,-9,-45,6,10,0);
  for(let i=0;i<3;i++)oval(i===1?reed:hide,-85+i*26,-24+i*13,24,35,-.59+i*.17);
  oval(hide,18,0,55,45);
  pair(()=>at(31,0,.15*t+.38*pulseAt(d.phase,2,4)-.13*pulseAt(d.phase,3.3,14),()=>{
    hook(ivory,23,17,25,80,53,113,8);
    p(reed,-31,1,2,38,39,38,25,19,30,1);
    hook(lit,6,-18,9,17,24,34,29);
  }));
  p(wet,-28,0,7,-11,59,0,7,11);
}
function tail(d:Brush){
  const {t,at,pair,cord,hook}=d;
  const rudder=12*swayAt(d.phase,1.8);
  cord(hide,58,-105,0,-20,0,63,t*14+rudder);
  at(35,rudder,.29*t+.44*swayAt(d.phase,2.35),()=>{
    pair(()=>{hook(hide,26,0,5,51,23,117,49);hook(lit,9,11,6,77,26,115,48)});
    hook(reed,24,-1,0,64,7,115,0);
  });
  for(let i=0;i<4;i++)carapace(d,45-37*i,(1-.3*i)*rudder,.45+i*.14);
}
study('marsh_leviathan','Fen','armoured leviathan','a single long keel between four breakable parts',60,trunk);
study('leviathan_head','Fen','venomous head','broad snout and an opening lower jaw',38,head);
study('leviathan_claw','Fen','foreclaw','scalloped elbow and ivory pincers',28,claw);
study('leviathan_tail','Fen','rudder tail','a forked sweep behind the last scute',30,tail);
