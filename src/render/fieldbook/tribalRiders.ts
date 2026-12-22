import {pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';
import {ramFace,curl,ramStep} from './hornTribes';
import {bull} from './burdenArt';

const hair='#a56538',sorrel='#b47743',hide='#633e31',wool='#dcac66',milk='#ffe7be';
const brass='#bd8748',flint='#514550',stone='#928389',rust='#b33a26';

function hoof(d:Brush,x:number,y:number,angle:number,fur:string){
  const {dark,at,oval,p}=d;
  at(x,y,angle,()=>{
    oval(fur,0,0,18,13);
    for(const j of [-1,1])p(dark,-7,0,-24,j,-27,12*j,-7,10*j);
  });
}
function fleece(d:Brush,fur:string,width:number,length:number){
  const {oval,pair,p,hook}=d;
  oval(hide,-17,0,54,width);oval(fur,-10,0,44,width-6);
  pair(()=>{
    for(let j=0;j<3;j++){
      const v=j*width/3,u=-length+j*10;
      p(j%2?hide:fur,23,0,14,v+15,u,5+v,-25,2);
      hook(j%2?brass:wool,6,8,v*.63+7,-28,v+7,u,v+5);
    }
  });
}

export function archer(d:Brush){
  const {t,pair,at,cord,bone,layer,p,l,oval,hook}=d;
  const tension=pulseAt(d.phase,2.78,3);
  const draw=95+7*t-42*tension,grip=121+4*t+7*tension;
  const arrow=10*t-42*tension;
  pair(s=>{
    // Folded legs and short curls leave space for the second rider.
    cord(hide,15,-6,21,-33,43,-55,37);
    hoof(d,-56,35,.42,sorrel);
    const x=s>0?grip:draw;
    cord(hair,15,-9,26,14,56,68,48,x,s>0?11:6);
    oval(hide,1,41,18,12,.43);
  });
  fleece(d,hair,37,70);
  layer('board',()=>{
    cord(hide,16,-51,-26,-27,15);
    for(let j=0;j<3;j++)hook(bone,9,-50,-22,-68,-43,-93+j*10,-45-j*6);
    // The nock moves with the draw hand. The arc remains ahead of the muzzle.
    cord(brass,8,71,-69,107,-55,grip,-23,grip,23,107,55,71,69);
    l(milk,3.2,71,-69,draw,0,71,69);
    l(bone,4,draw,0,146+arrow,0);
    p(flint,138+arrow,-9,159+arrow,0,138+arrow,9);
    hook(milk,4,143+arrow,-6,151+arrow,-4,159+arrow,0);
  });
  oval(hide,draw,-7,10,9);oval(hide,grip,11,11,10);
  layer('head',()=>at(20+3*t,0,.04*t,()=>ramFace(d,hair,()=>curl(d,-5,22,.71)),.88));
}

// Both seats use the standalone drawing with the existing mount's scale,
// mirrored placement and outward cant. The aurochs itself is unchanged.
export function mounted(d:Brush){bull(d,archer)}

export function earthshaker(d:Brush){
  const {t,pair,at,cord,hook,p,oval,bone,gem,layer,l,gold}=d;
  const beat=d.phase??d.stride,roll=swayAt(beat,1.2);
  const lift=pulseAt(d.phase,2.34,5),settle=pulseAt(d.phase,3.38,12);
  const x=41+21*t-19*lift+12*settle,y=104-14*lift+6*roll;
  const free=50-12*t+21*lift-9*settle;
  pair(s=>{
    const gait=d.stride===undefined?undefined:ramStep(d.stride,s,23);
    const step=-57+(gait?.x??8*s*t),ankle=32+(gait?.y??0)+8*lift;
    cord(hide,20,-24,12,step,ankle);
    hoof(d,step,ankle+1,.21+s*t*.09+(gait?.angle??0),hide);
    cord(hair,27,-21,20,-24,78,s>0?x:free,s>0?y:81);
    oval(hide,-25,52,31,24,.21);
    hook(brass,10,-48,47,-22,78,-3,52);
    if(s<0){
      oval(hide,free,81,20,17);
      for(let i=-1;i<=1;i++)l(bone,5,free+9,80+i*6,free+19,78+i*7);
    }
  });
  fleece(d,hair,49,99);
  layer('board',()=>at(x,y,.09-.095*t+.45*lift-.23*settle+.14*roll,()=>{
    cord(hide,12,-99,0,67,0);l(brass,7,-83,-9,-85,9);
    p(flint,35,-34,86,-34,96,-26,96,30,85,39,34,39,24,30,24,-25);
    p(stone,35,-34,85,-34,92,-25,78,-10,36,-10,25,-25);
    l('#d6b7a0',5,26,-25,39,-13,78,-13,93,-23);
    l(brass,6,28,24,89,24);
    l(gold,4,42,0,53,12,65,1,76,11);gem('#f5853b',57,3,13);
    if(settle>0)d.halo('#ffab5b',57,3,38*settle);
  }));
  oval(hide,x,y,17,15);
  for(const i of [-1,0,1])l(wool,5,x+4,y+7*i,x+12,y+6*i);
  layer('head',()=>at(21+6*t-6*lift+8*settle,0,.05*t+.19*lift-.1*roll,()=>{
    ramFace(d,hair,()=>{
      cord(bone,19,0,20,-25,34,-15,59,11,60,27,48);
      hook(milk,17,24,50,36,34,14,31);
      l(brass,4,-22,31,-7,39);l(brass,4,-7,51,-9,69);
    },rust,true);
  },1.05));
}

export function chaser(d:Brush){
  const {t,pair,at,cord,hook,oval,p,layer,bone,l,gem}=d;
  const beat=d.phase??d.stride,trail=swayAt(beat,1.4);
  const sight=pulseAt(d.phase,2.23,6);
  const x=53+24*t+19*sight,y=79-16*sight+6*trail,free=47-22*t-13*sight;
  pair(s=>{
    const gait=d.stride===undefined?undefined:ramStep(d.stride,s,32);
    const step=-70+(gait?.x??21*s*t),ankle=32+(gait?.y??0);
    cord(hide,14,-20,18,step,ankle);
    hoof(d,step,ankle,.14+s*.16*t+(gait?.angle??0),sorrel);
    cord(sorrel,16,-10,24,-5,63,s>0?x:free,s>0?y:61);
    oval(hide,-9,46,18,12,.18);
    if(s<0)oval(hide,free,61,13,11);
  });
  fleece(d,sorrel,36,91);
  layer('board',()=>{
    at(-69,-16,.22-.06*t+.17*trail,()=>{
      for(const j of [-1,1])at(0,8*j,-.18*j,()=>{
        cord(hide,7,12,0,-61,0);
        p(flint,-57,-10,-84,0,-57,10);p(bone,-60,-6,-84,0,-60,0);
      });
      cord('#754132',12,-21,-24,-10,23);gem(brass,-16,0,10);
    });
    at(x,y,-.07+.1*t+.23*trail-.23*sight,()=>{
      cord(hide,7,-105,0,56,0);
      cord(brass,9,35,0,47,0);
      p(bone,48,-6,89,0,48,6);
      pair(()=>hook(milk,8,42,4,52,23,77,15));
    });
  });
  oval(hide,x,y,15,12);
  layer('head',()=>at(29+7*t+8*sight,0,-.06*t+.24*sight-.09*trail,()=>{
    ramFace(d,sorrel,()=>{
      cord(bone,13,3,21,-12,44,-28,48);
      hook(milk,14,-25,48,-51,55,-68,43);
      l(brass,4,-20,37,-12,50);
    },wool,true);
  },.96));
}
