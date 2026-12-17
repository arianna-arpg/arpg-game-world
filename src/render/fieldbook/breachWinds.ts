import {study} from './passEighteen';
import type {Brush} from './portraitInk';
import {prism} from './crystalScore';

const ruby='#ad3551',rose='#f66a79',sun='#ffc578',snow='#b9eaff',blue='#378ac2',night='#303557',arc='#93f2ff',lilac='#7466ae';
export function flare(d:Brush,x:number,y:number,a:number,k=1){
  const {t,at,hook}=d;
  at(x,y,a,()=>{
    hook(rose,30,0,0,-33,-20,-85,10*t);
    hook(sun,13,1,0,-26,-10,-80,10*t);
  },k);
}
function kindle(d:Brush){
  const {t,pair,b,hook,gaze,halo}=d;
  for(let i=-2;i<=2;i++)flare(d,-13,10*i,-i*.29,(1.21-.09*Math.abs(i)));
  pair(s=>{
    hook(ruby,16,3,21,46,77,78,21+10*t*s);
    hook(sun,7,54,47,72,40,78,21+10*t*s);
  });
  b(ruby,-67,0,-16,-49,47,-34,69,0,47,34,-16,49);
  halo(rose,0,0,69);gaze(33,0,31,'#f56032',true);
  pair(()=>hook(rose,8,-45,8,1,37,34,34));
}
function pyre(d:Brush){
  const {t,at,pair,oval,ring,cord,hook,gaze,halo}=d;
  halo(rose,0,0,102);
  for(let i=-2;i<=2;i++){
    const y=i*23;
    flare(d,-35,y,-i*.15,.89);
    hook(i%2?ruby:rose,26,21,0,-29,y,-98,y+13*t);
  }
  oval(ruby,11,0,62,55);
  pair(s=>{
    const a=s*t*.21;
    at(-3,0,a,()=>{
      cord(rose,14,-28,2,-17,51,48,63,69,32);
      for(let j=0;j<3;j++)hook(sun,7,17+j*17,54-j,32+j*15,48,31+j*15,36);
    });
  });
  ring(sun,4,17,0,72,81,t*.27);
  gaze(15,0,39,'#f34a29');
  gaze(-31,-25,13,'#f28838');
}
function carapace(d:Brush){
  const {t,pair,oval,hook,gaze}=d;
  pair(s=>{
    for(let i=0;i<4;i++)prism(d,blue,18-i*26,30-i,38,10,-2.56+s*t*.31*(i%2?1:-1));
  });
  for(let i=0;i<4;i++){
    const x=-64+30*i+t*(4-i)*3;
    oval(i===3?night:blue,x,0,38,34+i*5);
    pair(()=>hook(snow,10,x-25,3,x-24,29+i*5,x+1,34+i*5));
  }
  gaze(51,0,26,blue,true);
  pair(()=>hook(snow,20,23,37,74,51,95,12+6*t));
}
function chill(d:Brush){
  const {t,pair,e,ring,b,hook,gaze}=d;
  pair(s=>{
    for(let i=0;i<3;i++)prism(d,i%2?blue:snow,3-i*22,36-i*5,51,14,-2.78+i*.26);
    hook(blue,7,21,25,-55,13,-126,46+t*24*s);
  });
  b(night,-78,0,5,-58,53,-43,81,0,54,44,1,56);
  pair(()=>hook('#426891',12,-74,0,-17,21,3,36));
  e('#1d1b37',38,0,40,39);
  ring(snow,4,38,0,42,40);
  gaze(48+6*t,0,23,blue);
  pair(()=>hook(snow,10,19,33,-16,62,-72,69));
}
export function boltFin(d:Brush,x:number,y:number,a:number,k=1){
  const {at,p,l}=d;
  at(x,y,a,()=>{
    p(lilac,0,-10,-46,-22,-41,-6,-102,1,-28,13,-36,-4,0,8);
    l(arc,4,0,-7,-43,-17,-34,0,-94,1);
  },k);
}
function spark(d:Brush,storm=false){
  const {t,pair,ring,b,l,cord,fleck,gaze,gem,halo}=d;
  pair(s=>{
    const y=(storm?74:46)+10*t*s;
    boltFin(d,1,17,storm?-.72:-.45);
    if(storm)boltFin(d,-16,31,-.16,.83);
    cord(lilac,6,-23,12,-38,y,23,y+8,68,y-13);
    fleck(arc,68,y-13,8);
    if(storm){
      halo(arc,68,y-13,22);gaze(-9,y-1,12,blue);
      l(arc,3,69,y-16,91,25,78,22,98,0);
    }
  });
  b(lilac,storm?-117:-67,0,-7,-39,35,-44,68,0,35,44,-7,39);
  if(storm){
    ring(arc,3,34,0,46,56,t*.26);
    pair(()=>gem(snow,-36,15,9));
  }
  gaze(30,0,storm?30:23,blue,true);
}
function hunger(d:Brush){
  const {t,bone,at,pair,oval,b,hook,gaze}=d;
  const gum='#b3467d',pale='#ff92ac';
  oval('#70275b',-32,0,52,54);
  pair(s=>{
    hook(gum,8,-33,23,-64,71,-107,40+s*t*17);
    at(-31,0,.22*t,()=>{
      b(gum,-33,0,12,69,94,61,134,10,90,38,42,36,4,7);
      for(let i=0;i<5;i++){
        const x=25+19*i,y=32+9*Math.sin(i*.8);
        hook(bone,i===4?13:9,x,y,x+6,y-8,x+2,y-23+i%2*7);
      }
      hook(pale,7,1,18,58,91,128,16);
      gaze(9,28,14,gum);
    });
  });
  hook(pale,12,-28,0,36,-24,55,6+t*26);
}
study('breach_emberkin','Breach','rose pyre crawler','five tongues of pink fire',14,kindle);
study('breach_pyrelight','Breach','veiled fire','coiled tendons and a burning halo',22,pyre);
study('breach_rimehusk','Breach','frost larva','sliding plates on ice spurs',22,carapace);
study('breach_hollowchill','Breach','hollow ice mantle','an iris drifting inside a frozen rim',21,chill);
study('breach_arcling','Breach','spark with a pulse','paired live filaments',14,d=>spark(d));
study('breach_stormveil','Breach','living electrical field','forked glass and arcing filaments',22,d=>spark(d,true));
study('breach_gnawmouth','Breach','flying jaw','eyes in the hinges and a probing tongue',16,hunger);
