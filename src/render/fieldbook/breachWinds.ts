import {study} from './passEighteen';
import {footfall,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';
import {prism} from './crystalScore';

const ruby='#ad3551',rose='#f66a79',sun='#ffc578',snow='#b9eaff',blue='#378ac2',night='#303557',arc='#93f2ff',lilac='#7466ae';
// Keep the hot centre inside the same moving tip as the outer flame.
export function flare(d:Brush,x:number,y:number,a:number,k=1,lag=0){
  const {t,at,hook}=d;
  const phase=d.phase===undefined?d.stride:3*d.phase;
  const lean=swayAt(phase,lag),tip=10*t+16*swayAt(phase,lag+.72);
  const length=85+14*lean+12*pulseAt(phase,lag,4);
  at(x,y,a,()=>{
    hook(rose,30,0,0,-33,-20+10*lean,-length,tip);
    hook(sun,13,1,0,-26,-10+7*lean,5-length,tip);
  },k);
}
function kindle(d:Brush){
  const {t,pair,b,hook,gaze,halo}=d;
  for(let i=-2;i<=2;i++)flare(d,-13,10*i,-i*.29,(1.21-.09*Math.abs(i)),i*1.24);
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const x=step?78+29*step.reach:78,y=step?33-18*step.lift:21+10*t*s;
    hook(ruby,16,3,21,x-32,77,x,y);
    // Trace the outer half of the moving limb with the same curve.
    if(step)hook(sun,7,(3+2*(x-32)+x)/4,(21+154+y)/4,x-16,(77+y)/2,x,y);
    else hook(sun,7,x-24,47,x-6,40,x,y);
  });
  b(ruby,-67,0,-16,-49,47,-34,69,0,47,34,-16,49);
  halo(rose,0,0,69);gaze(33,0,31,'#f56032',true,d.phase===undefined?undefined:d.phase-1.4);
  pair(()=>hook(rose,8,-45,8,1,37,34,34));
}
function pyre(d:Brush){
  const {t,at,pair,oval,ring,cord,hook,gaze,halo}=d;
  const bloom=pulseAt(d.phase,3.1,4);
  halo(rose,0,0,102+37*bloom);
  for(let i=-2;i<=2;i++){
    const y=i*23;
    flare(d,-35,y,-i*.15,.89,i*.85);
    hook(i%2?ruby:rose,26,21,0,-29,y,-98-16*bloom,y+13*t+14*swayAt(d.phase,.7*i));
  }
  oval(ruby,11,0,62,55);
  pair(s=>{
    const a=s*t*.21-.33*bloom;
    at(-3,0,a,()=>{
      cord(rose,14,-28,2,-17,51,48,63,69,32);
      for(let j=0;j<3;j++)hook(sun,7,17+j*17,54-j,32+j*15,48,31+j*15,36);
    });
  });
  const rx=72+18*bloom,ry=81+12*bloom;
  ring(sun,4,17,0,rx,ry,t*.27);
  if(d.phase!==undefined)for(let i=0;i<2;i++){
    const a=d.phase*2+i*Math.PI;
    ring('#fff2bf',7,17,0,rx,ry,t*.27,a,a+.61);
  }
  gaze(15,0,39,'#f34a29',false,d.phase===undefined?undefined:d.phase-3.1);
  gaze(-31,-25,13,'#f28838',false,d.phase===undefined?undefined:d.phase-3.53);
}
function carapace(d:Brush){
  const {t,pair,oval,hook,gaze}=d;
  // A contraction runs from tail to head. Each spur rides the plate
  // above it, digging in and then folding through the recovery.
  const phase=d.stride??d.phase;
  const shift=(i:number)=>phase===undefined?t*(4-i)*3:
    (d.stride===undefined?3:16)*swayAt(phase,i*1.09);
  pair(s=>{
    for(let i=0;i<4;i++){
      const turn=phase===undefined?s*t*.31*(i%2?1:-1):.48*swayAt(d.stride,(3-i)*1.09+.78);
      prism(d,blue,18-i*26+(phase===undefined?0:shift(3-i)),30-i,38,10,-2.56+turn);
    }
  });
  for(let i=0;i<4;i++){
    const x=-64+30*i+shift(i),width=34+i*5+6*pulseAt(phase,i*1.09,3);
    oval(i===3?night:blue,x,0,38,width);
    pair(()=>hook(snow,10,x-25,3,x-24,width-5,x+1,width));
  }
  const head=phase===undefined?0:shift(3);
  gaze(51+head,0,26,blue,true,d.phase===undefined?undefined:d.phase-4.8);
  pair(()=>hook(snow,20,23+head,37,74+head,51,95+head,12+6*t));
}
function chill(d:Brush){
  const {t,pair,e,ring,b,hook,gaze}=d;
  pair(s=>{
    for(let i=0;i<3;i++)prism(d,i%2?blue:snow,3-i*22,36-i*5,51,14,-2.78+i*.26+.29*swayAt(d.phase,.82*i));
    hook(blue,7,21,25,-55,13,-126,46+t*24*s+19*swayAt(d.phase,1.03));
  });
  b(night,-78,0,5,-58,53,-43,81,0,54,44,1,56);
  pair(()=>hook('#426891',12,-74,0,-17,21,3,36));
  e('#1d1b37',38,0,40,39);
  ring(snow,4,38,0,42,40);
  gaze(48+6*t-3*pulseAt(d.phase,1.57,2),10*swayAt(d.phase,1.1),23,blue,false,d.phase===undefined?undefined:d.phase-2.1);
  pair(()=>hook(snow,10,19,33,-16,62,-72,69));
}
export function boltFin(d:Brush,x:number,y:number,a:number,k=1,lag=0){
  const {at,p,l}=d;
  const phase=d.phase===undefined?undefined:2*d.phase;
  const charge=pulseAt(phase,lag,5);
  at(x,y,a+.16*swayAt(phase,lag),()=>{
    p(lilac,0,-10,-46,-22,-41,-6,-102,1,-28,13,-36,-4,0,8);
    l(arc,4,0,-7,-43,-17,-34,0,-94,1);
    if(charge>.01){
      l('#f4fbff',3*charge,0,-7,-43,-17,-34,0,-94,1);
      d.halo(arc,-94,1,24*charge);
    }
  },k*(1+.15*charge),k);
}
function spark(d:Brush,storm=false){
  const {t,pair,ring,b,l,cord,fleck,gaze,gem,halo}=d;
  pair(s=>{
    const phase=d.phase===undefined?undefined:d.phase*(storm?2:3);
    const lag=s>0?0:Math.PI,charge=pulseAt(phase,lag,5);
    const y=(storm?74:46)+10*t*s+12*swayAt(phase,lag+.62);
    const x=68+17*charge;
    boltFin(d,1,17,storm?-.72:-.45,1,lag);
    if(storm)boltFin(d,-16,31,-.16,.83,lag+.88);
    cord(lilac,6,-23,12,-38,y,23,y+8,x,y-13);
    fleck(arc,x,y-13,8+4*charge);
    if(charge>.01)halo(arc,x,y-13,30*charge);
    if(storm){
      halo(arc,x,y-13,22);gaze(-9,y-1,12,blue,false,d.phase===undefined?undefined:d.phase-lag-.82);
      l(arc,3+2*charge,x+1,y-16,91+11*swayAt(phase,lag),25,78,22+8*swayAt(phase,lag+.8),98,0);
    }
  });
  b(lilac,storm?-117:-67,0,-7,-39,35,-44,68,0,35,44,-7,39);
  if(storm){
    ring(arc,3,34,0,46,56,t*.26);
    pair(()=>gem(snow,-36,15,9));
  }
  gaze(30,0,storm?30:23,blue,true,d.phase===undefined?undefined:d.phase-(storm?4.3:2.6));
}
function hunger(d:Brush){
  const {t,bone,at,pair,oval,b,hook,gaze}=d;
  const gum='#b3467d',pale='#ff92ac';
  const probe=pulseAt(d.phase,2.15,3),bite=pulseAt(d.phase,3.55,17);
  oval('#70275b',-32,0,52,54);
  pair(s=>{
    hook(gum,8,-33,23,-64,71,-107,40+s*t*17);
    at(-31,0,d.phase===undefined?.22*t:.29*probe-.09*bite,()=>{
      b(gum,-33,0,12,69,94,61,134,10,90,38,42,36,4,7);
      for(let i=0;i<5;i++){
        const x=25+19*i,y=32+9*Math.sin(i*.8);
        hook(bone,i===4?13:9,x,y,x+6,y-8,x+2,y-23+i%2*7);
      }
      hook(pale,7,1,18,58,91,128,16);
      gaze(9,28,14,gum,false,d.phase===undefined?undefined:d.phase-3.55);
    });
  });
  hook(pale,12,-28,0,36+17*probe,-24,55+72*probe-20*bite,6+t*26+12*swayAt(d.phase,1.4));
}
study('breach_emberkin','Breach','rose pyre crawler','five tongues of pink fire',14,kindle);
study('breach_pyrelight','Breach','veiled fire','coiled tendons and a burning halo',22,pyre);
study('breach_rimehusk','Breach','frost larva','sliding plates on ice spurs',22,carapace);
study('breach_hollowchill','Breach','hollow ice mantle','an iris drifting inside a frozen rim',21,chill);
study('breach_arcling','Breach','spark with a pulse','paired live filaments',14,d=>spark(d));
study('breach_stormveil','Breach','living electrical field','forked glass and arcing filaments',22,d=>spark(d,true));
study('breach_gnawmouth','Breach','flying jaw','eyes in the hinges and a probing tongue',16,hunger);
