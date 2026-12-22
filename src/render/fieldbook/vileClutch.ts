import {study} from './passFifteen';
import {footfall,hoofStep,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';

const wood='#865235',timber='#b78048',strap='#4b3540',iron='#66606b',silver='#aaa5a2',brass='#ca8946',fire='#ff783e';
function beam(d:Brush,x:number,y:number,X:number,Y:number,w:number){
  const {l,cord,fleck}=d;
  cord(wood,w,x,y,X,Y);
  l(timber,3,x,y-3,X,Y-3);
  for(const [u,v] of [[x,y],[X,Y]])fleck(iron,u,v,w*.49);
}
function arm(d:Brush){
  const {t,gold,at,oval,ring,p,l,cord,fleck}=d;
  const {draw,snap}=throwArm(d);
  at(0,0,.17*t-.66*draw+.55*snap,()=>{
    p(iron,-94,-27,-49,-27,-49,27,-94,27);
    l(silver,5,-87,-19,-87,16);
    cord(strap,27,-70,0,155,0);beam(d,-71,0,156,0,18);l(gold,5,-46,-5,151,-5);
    l(brass,5,118,-8,118,8);
    oval(iron,0,0,18,18);fleck(silver,0,0,11);
    at(152,0,-.55*t-.66*pulseAt(d.phase,2.74,4)+1.14*pulseAt(d.phase,3.94,8),()=>{
      for(let i=1;i<4;i++)ring(strap,5,10*i,0,8,i%2?6:3);
      oval(wood,42,0,17,13);fleck(iron,43,0,11);
    });
  });
}
// Haul the sling back slowly. A short release leads the hanging links.
function throwArm(d:Brush){
  const draw=pulseAt(d.phase,2.25,2);
  const snap=pulseAt(d.phase,3.45,11);
  return {draw,snap};
}
function rig(d:Brush){
  const {at,pair,ring,p,l,cord,fleck}=d;
  // The arm pivots about the same socket as the breakable child.
  const {draw,snap}=throwArm(d);
  pair(()=>{
    beam(d,-92,65,93,65,17);cord(strap,11,-71,65,48,6);
    cord(strap,10,-35,8,49,65);
    l(iron,6,-62,54,-62,76);
    ring(brass,4,73,65,8+4*snap);
    if(d.phase!==undefined)cord('#cb9a5c',3,-72,55,-25,27+18*(1-draw),28,14);
  });
  beam(d,-75,-65,-75,65,14);beam(d,55,-65,55,65,12);
  p(wood,-69,15,-15,15,-15,58,-69,58);
  for(let i=0;i<4;i++)fleck(iron,-53+21*(i%2),26+19*Math.floor(i/2),10);
  beam(d,-35,-58,-35,58,15);
  at(-35,0,0,()=>!d.world&&arm(d),.60);
}
export function bombard(d:Brush){
  const {t,dark,e,oval,ring,b,l,halo}=d;
  b(iron,-62,-33,28,-22,67,-27,68,27,14,21,-65,36);
  l(silver,6,-36,-18,56,-15);
  for(const x of [-30,33])l(brass,7,x,-25,x,24);
  oval(brass,60,0,19,31);e(strap,64,0,14,23);e(dark,68,0,9,18);
  ring(fire,3,67,0,9,16);halo(fire,67,0,15+9*t);
}
function engine(d:Brush){
  const {t,at,pair,oval,ring,p,b,l,fleck}=d;
  pair(()=>{
    beam(d,-85,36,40,36,18);
    p(iron,-45,38,38,38,46,65,-38,65);
    b(wood,-56,55,-41,37,34,37,55,55,29,71,-34,71);
    for(let j=-1;j<=1;j++)l(timber,6,j*26,42,j*26,66);
    for(const x of [-39,38])l(silver,6,x,44,x,65);
  });
  beam(d,-58,-32,-58,32,18);
  oval(wood,-61,0,28,32);ring(strap,4,-61,0,23,27);
  for(let j=-1;j<=1;j++)fleck(iron,-62+10*(j%2),j*14,9);
  // Traverse the barrel on its bed. Only a real attack gives it recoil.
  const heat=pulseAt(d.phase,2.28,5),turn=swayAt(d.phase,1.13);
  at(19-(d.phase===undefined?13:4)*t,0,.14*turn,()=>{
    bombard(d);
    if(d.phase===undefined)return;
    d.halo(fire,67,0,17+23*heat);
    for(let i=0;i<3;i++){
      const vent=pulseAt(d.phase,1.24+i*.36,7);
      l(strap,6,-17+i*14,-6,-17+i*14,6);
      l(fire,1+3*vent,-17+i*14,-2-4*vent,-17+i*14,2+4*vent);
    }
  },1.23);
}
const rose='#b6596b',blood='#743547',soft='#e79a8a',clay='#ad5145';
function egg(d:Brush){
  const {t,dark,bone,at,pair,e,oval,p,b,l,hook,fleck}=d;
  pair(s=>{
    for(let i=0;i<2;i++)hook(blood,10,-42,8,-103+i*16,31+i*28,-80+i*64,68+12*s*t);
  });
  b('#ccad8b',-99,0,-55,-67,14,-53,82,0,14,54,-55,66);
  pair(()=>{
    hook(bone,12,-78,10,-27,77,53,21);
    l('#93675a',4,-70,24,-36,16,-26,37,4,23,18,33);
  });
  const open=pulseAt(d.phase,2.6,6)+.51*pulseAt(d.phase,3.52,14);
  const q=d.phase===undefined?16+10*t:8+16*open+1.4*t;
  oval(blood,22,0,39,26);e(dark,28,0,29,q);
  pair(()=>{
    p(rose,-12,22,-1,q+13,42,q+18,79,q-6,40,q-5,19,q-9);
    hook(soft,6,0,q,23,q-13,64,q+3);
    if(d.phase===undefined)fleck('#ffd676',36,6,4);
    else{
      const blink=1-.94*pulseAt(d.phase,2.95,52);
      at(32+5*open,5,0,()=>fleck('#ffd676',0,0,4),(.3+.7*open)*blink,.3+.7*open);
    }
  });
}
function mother(d:Brush){
  const {t,dark,bone,glow,at,pair,e,oval,b,l,cord,hook,fleck}=d;
  pair(s=>{
    for(const j of [-1,1]){
      const foot=d.stride===undefined?undefined:hoofStep(d.stride,s,j===1);
      const x=41*j+(foot?21*foot.reach:d.phase===undefined?j*s*t*13:0);
      const h=67-19*(foot?.lift??0);
      cord(blood,19,37*j,21,x-20,h-4,x+10,h);
      for(let i=-1;i<=1;i++)hook(bone,6,x+10,h+1+6*i,x+26,h+2+7*i,x+35,h-7+6*i);
    }
    hook(bone,20,27,32,58,79,98,52+8*t);
  });
  oval(rose,-17,0,86,62);
  pair(()=>{
    for(let j=0;j<3;j++)hook(soft,10,24-j*15,1,36-j*15,33,6-j*15,57);
  });
  const phase=d.stride??d.phase,press=pulseAt(phase,3,4);
  at(-41+6*press,5*swayAt(d.stride,.42),-.18+.12*swayAt(d.stride,1.3),()=>{
    oval(blood,0,0,52,51);
    const w=32+6*t-6*press;
    e('#381e32',0,0,43,w);
    let i=0;
    for(const [x,y,r] of [[-16,-12,13],[15,-4,16],[-8,16,11]]){
      const stir=pulseAt(phase,i++*1.83,10);
      oval('#e2c498',x+3*stir,y*(1-.27*press),r+2*t,r*.81,.46*stir);
    }
    pair(()=>{hook(soft,14,-49,1,-26,w+35,41,18);l(rose,5,-50,7,-31,w+10,13,w+8,42,18)});
  });
  at(52+6*t,0,.08*t,()=>{
    b(rose,-31,0,-2,-46,43,-30,66,0,43,30,-2,46);
    pair(()=>{
      e(blood,16,22,13,8);fleck(glow,20,23,5);hook(soft,6,-13,12,4,28,36,33);
    });
    oval(blood,46,0,18,25);e(dark,49,0,14,19-8*press);
    for(let i=-1;i<=1;i++)hook(bone,6,39-i*i*2,i*11,50,14*i,55,7*i);
  });
}
function mite(d:Brush){
  const {t,dark,glow,pair,oval,cord,hook,fleck}=d;
  const beat=d.phase??d.stride;
  const clench=pulseAt(d.phase,2.71,6);
  pair(s=>{
    for(let i=0;i<4;i++){
      const step=d.stride===undefined?undefined:footfall(d.stride,s,i,.41);
      const x=-46+28*i,q=step?20*step.reach:d.phase===undefined?s*t*14*(i%2?1:-1):0;
      const h=52-15*(step?.lift??0)-8*clench;
      cord(clay,8,x,16,x*1.3+q,h);
      hook(soft,8,x*1.3+q,h-3,x*1.7+q,h+10,x*1.7+q-17,h+28-3*i);
    }
    const snap=14*pulseAt(beat,1.9+s*.41,8);
    hook(soft,14,49,14,97,46+snap,106-snap,7+snap);
  });
  d.at(-8*clench,0,.11*swayAt(beat,1.6),()=>{
    oval(clay,-24,0,59,48);
    for(let i=0;i<3;i++){
      const fill=pulseAt(beat,1+i*.74,7);
      pair(()=>hook(blood,12+7*fill,-47+24*i,38,-33+24*i,17,-31+24*i,0));
    }
  },1-.12*clench,1+.17*clench);
  oval(rose,36,0,30,29);
  pair(()=>{fleck(dark,46,18,7);fleck(glow,49,17,4)});
}
study('hell_trebuchet','Fixture','bale trebuchet','oak trestle with a breakable arm',26,rig);
study('trebuchet_arm','Fixture','trebuchet arm','square weight and swinging sling',16,arm);
study('vile_broodmother','Beast','vile broodmother','a contracting pouch full of pale eggs',26,mother);
study('clutch_egg','Fixture','clutch egg','a split shell with a stir of life',11,egg);
study('vile_spawn','Arthropod','vile spawn','banded red shell and eight jointed legs',9,mite);
study('hellbore_engine','Fixture','hellbore engine','ember-lit iron on a low wheeled carriage',24,engine);
