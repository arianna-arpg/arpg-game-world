import {study} from './passFifteen';
import {footfall,processionStep,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';
import {cranium,ribs,limbs} from './bladeCourt';

const ash='#44374b',pale='#b0dedb',ice='#9ff7ed',deep='#29213b',sea='#397687',ivory='#e3dfc4';
function saint(d:Brush){
  const {t,gold,at,pair,p,l,hook,gem}=d;
  const beat=d.phase??d.stride;
  const bow=pulseAt(d.phase,3.12,4);
  processionStep(d,ash,52);
  pair(s=>{
    const hem=s*14*t+16*swayAt(beat,s*1.2);
    p(ash,0,0,-28,44,-108,62+hem,-83,26,-136,18+hem,-52,5);
    hook('#867396',9,-20,21,-43,38,-102,52+hem);
    p('#66556f',-10,31,-44,28,-20,58,7,42);
  });
  ribs(d,-10,4,1.03);
  limbs(d,s=>{
    const cross=pulseAt(d.phase,3.05+.15*s,5);
    return [39+21*s*t+14*cross,58-5*cross,.34*s*t+.15-.84*cross];
  },s=>{
    l('#79604c',7,-32,0,16,0);
    l(gold,6,9,-12,9,12);
    hook('#90aab8',15,13,0,69,7,s>0?109:85,-24);
    hook(ice,5,11,-3,64,4,s>0?109:85,-24);
  });
  at(21-9*bow,0,.12*t,()=>{
    cranium(d,ice);
    l('#754659',9,-3,-29,-19,0,-2,30);
    hook('#af6878',10,-11,19,-27,49+7*swayAt(beat,.4),-89,28+15*t+20*swayAt(beat,1.45));
    gem(gold,-10,0,9);
  });
}
export function packFace(d:Brush,pelt:string,spots:string){
  const {dark,bone,glow,pair,e,oval,p,b,hook,fleck}=d;
  pair(()=>{oval(pelt,-13,33,15,17);e(spots,-14,34,9,11)});
  p(pelt,-40,-7,-15,-37,10,-33,37,-17,66,-8,66,9,36,19,5,36,-26,30);
  pair(()=>{
    p(spots,-10,29,9,9,29,10,17,21);
    fleck(glow,16,15,4);
    hook(bone,6,36,16,47,25,54,12);
  });
  b('#e7bc7d',11,0,55,-17,74,0,52,17);oval(dark,59,0,11,14);
}
function impaler(d:Brush){
  const {t,bone,at,pair,e,oval,p,l,cord,hook}=d;
  const pelt='#c4864d',spots='#6b402f';
  const beat=d.phase??d.stride;
  const pull=pulseAt(d.phase,1.97,5),level=pulseAt(d.phase,3.22,6);
  hook(spots,23,-53,0,-102,-12,-115,-54+19*t+26*swayAt(beat,1.27));
  pair(s=>{
    if(d.stride!==undefined){
      const step=footfall(d.stride+Math.PI/2,s,0),x=-57+31*step.reach,y=43-9*step.lift;
      cord(pelt,15,-35,21,x,y);oval(spots,x,y,22,12,.33-.42*step.lift);
    }
    const x=37+s*(24*t-31*pull+29*level-11*swayAt(d.stride));
    cord(pelt,19,-14,30,-9,56,x,60);
    if(s>0)at(x,60,-.11*t+.54*pull-.12*level,()=>{
      cord(spots,6,-161,0,74,0);
      p('#9e8070',64,0,88,-13,131,0,89,14);
      l(bone,3,79,0,117,0);hook('#ae5236',12,65,0,45,28+12*swayAt(beat),12,19+29*swayAt(beat,1.1));
    });
    oval(pelt,x,60,15);
    for(let i=-1;i<=1;i++)hook(bone,6,x+6,61+7*i,x+20,62+9*i,x+22,54+7*i);
    oval(pelt,-28,41,30,20,.37);
    for(const [u,v] of [[-41,40],[-27,49],[-18,40]])e(spots,u,v,4);
  });
  oval(pelt,-28,0,52,38);
  for(let j=-2;j<=2;j++)hook(j%2?'#885136':spots,23,12,j*9,-42,j*24,-110+j*j*7,j*(14+6*pull)+10*swayAt(beat,1.5+.36*j));
  at(28+6*t+13*level,0,.1*t+.28*pull-.13*level,()=>{
    packFace(d,pelt,spots);
  });
}
function iris(d:Brush,x:number,w:number,blink=0){
  const {t,bone,at,pair,e,oval,ring,hook}=d;
  at(x,0,.18*t,()=>{
    oval(deep,0,0,49,44);
    pair(()=>{hook(pale,11,2,37,-43,26,-45,0);hook(ice,8,3,36,50,28,49,0)});
    e('#171628',7,0,32,28);ring(sea,4,7,0,26,23);
    if(blink){
      d.c.save();d.c.translate(8,0);d.c.scale(1-.92*blink,1);d.c.translate(-8,0);
    }
    e(ice,8,0,13,26,-.27);e(deep,10,0,5,22,-.27);e(bone,4,-12,4);
    if(blink)d.c.restore();
  },w);
}
function clock(d:Brush){
  const {t,gold,at,pair,b,l,hook,gem}=d;
  // Each tick eases to a stop. The broken rim runs backwards by half a
  // turn, enough to place its two pairs of matching fragments back in register.
  const tick=d.phase===undefined?undefined:d.phase-Math.sin(6*d.phase)/6;
  pair(s=>{
    for(let i=0;i<3;i++)hook(sea,10,-9,9,-79,69,-106+i*20,19+i*24+18*t*s);
  });
  at(-3,0,tick===undefined?.57*t:-.5*tick,()=>{
    for(let j=0;j<4;j++)at(0,0,(tick===undefined?1.57:Math.PI/2)*j,()=>{
      const r=j%2?87:74;
      b(sea,r-13,-42,r+8,-23,r+11,26,r-17,47,r-8,1);
      hook(ice,6,r-13,-40,r+16,-17,r,23);
      for(let i=-1;i<=1;i++)l(pale,4,r-12,18*i,r-(i?19:25),15*i);
      gem(ice,r-14,48,11,.36);
    });
  });
  at(-2,0,tick??(-.8*t),()=>{l(pale,5,-73,0,-23,0,8,12,25,73);l(gold,3,-42,-61,7,0)});
  iris(d,0,.94);
}
function ascetic(d:Brush){
  const {t,bone,at,pair,p,cord,hook}=d;
  const {phase}=d,close=pulseAt(phase,3.1,5);
  pair(s=>{
    const x=37+26*t*s-12*close,y=60-18*close+7*swayAt(phase,1.14*s);
    p(ash,0,4,-24,43,-146,53+t*s*15+19*swayAt(phase,1.34)*s,-91,26,-111,7);
    p(ivory,-24,6,-25,32,-122,36+t*s*13+10*swayAt(phase,1.15)*s,-67,10);
    cord(sea,9,-32,2,-76,56,-20,89,x,y-2);
    p(ivory,-10,19,-44,28,-69,62,-22,79,14,63,-29,52);
    hook(pale,7,-50,49,-23,74,12,60);
    at(x,y,.31*t-.62*close,()=>{
      p(ivory,-32,0,0,-15,25,-8,0,16);
      for(let i=-1;i<=1;i++)hook(ivory,7,6,i*7,27,10*i,35-6*close,(10+5*close)*i-9);
    });
  });
  iris(d,13,.92,pulseAt(phase,3.55,23));
  pair(()=>hook(bone,12,52,37,8,70,-34,16));
}
function brood(d:Brush){
  const {t,pair,p,hook}=d;
  pair(s=>{
    const jet=pulseAt(d.phase,1.9+.25*s,5);
    for(let i=0;i<2;i++){
      const wake=swayAt(d.phase,1.22+i*.94);
      hook(ice,7,6,15,-12,76-14*jet,-106+i*44+10*wake,50+i*32+19*t*s+17*wake);
    }
    d.at(0,0,.18*jet,()=>{
      p(sea,38,16,-11,58,-116,37+13*t*s,-33,21,-75,1,12,10);
      hook(pale,8,1,39,-50,42,-101,36+13*t*s);
    },1+.08*jet,1-.24*jet);
    hook(ice,11,10,23,53,66,77,25+7*t-14*jet);
  });
  iris(d,21,.97);
}
study('barrow_swordsaint','Upright','barrow swordsaint','twin blades and a knotted burial cord',18,saint);
study('gnoll_impaler','Upright','gnoll impaler','spotted shoulders and a long barbed point',20,impaler);
study('abyssal_horologist','Spirit','rift horologist','shattered dial turning against its iris',20,clock);
study('rift_ascetic','Spirit','rift ascetic','counterposed hands in ivory wraps',19,ascetic);
study('abyssal_broodling','Spirit','abyssal broodling','forked fins, grasping tips and fine feelers',12,brood);
