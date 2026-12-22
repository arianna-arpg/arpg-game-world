import {study} from './passTwentyOne';
import {cycleProgress,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';

const pale='#fff1ca',cream='#efd291',drip='#d29e59',cup='#986335',char='#593837';
function taper(d:Brush,x:number,y:number,r:number,face=false){
  const {t,at,pair,oval,b,l,hook,halo,e,glow}=d;
  at(x,y,.05*t,()=>{
    b(cream,-28,-37,27,-40,47,-17,47,29,16,38,-25,35);
    if(face)pair(()=>{e(char,36,14,8,7);e(glow,38,14,4)});
    oval(pale,-6,0,33,39);
    for(let j=-1;j<=1;j++)d.wash(pale,5,j*22-8,41-9*j*j,j*22,9,j*22+7);
    oval(drip,-9,0,21,25);
    l(char,6,-6,1,-29,2);
    halo('#ffb030',-39,0,57+8*t);
    b('#f47c22',-20,0,-38,-24,-56,-10,-86+t*13,-13*t,-53,21,-32,16);
    hook('#fff9ac',19,-31,0,-43,5,-69+13*t,-9*t);
  },r);
}
function footman(d:Brush){
  const {t,pair,b,hook,cord,oval,l}=d;
  pair(s=>{
    const x=48+14*s*t;
    cord(drip,16,-22,22,-69+9*s*t,35);
    cord(cream,19,0,24,-12,72,x,67);
    oval(pale,x,67,15,13);
    oval(drip,2,49,30,24);
    hook(pale,13,21,41,-13,37,-38,60);
    if(s<0){
      cord(cup,8,x-60,67,x+27,67);oval(drip,x+24,67,13,24);
      l(pale,6,x+20,49,x+21,81);
    }
  });
  b('#c49a5d',-69,-40,22,-39,34,0,5,48,-62,37);
  taper(d,29,0,1.07,true);
}
function wick(d:Brush){
  const {t,pair,cord,hook}=d;
  pair(s=>{
    for(const i of [-1,1]){
      const x=i*53+s*11*t;
      cord(cream,10,0,21,x,46,x+4,65);
      hook(pale,9,x+4,64,x,86,x+24,91);
    }
  });
  taper(d,21,0,1.22,true);
}
function court(d:Brush,queen:boolean){
  const {t,pair,p,b,hook,ring,cord,gold,oval}=d;
  const w=queen?69:44;
  b(drip,28,-31,-57,-w,-123,-w,-90,0,-126,w,-33,w,30,32);
  pair(s=>{
    hook(cream,19,-6,23,-51,11,-108,w*.86);
    hook(pale,9,-1,8,-62,9,-96,12);
    cord(cream,15,7,35,-6,w+24,44+12*s*t,w+19);
    oval(pale,44+12*s*t,w+19,10);
    if(queen){
      hook(gold,11,-36,12,-82,87,32,89);
      p(cup,10,72,43,66,42,108,10,106);
      taper(d,28+10*s*t,89,.58);
    }
  });
  if(queen){
    ring(gold,5,-22,0,62,81);
    for(let j=-1;j<=1;j++)hook(pale,10,-65,27*j,-97,29*j,-134,33*j+7*t);
  }else{
    cord(cup,7,-92,-62,69-12*t,-63);
    oval(gold,75-12*t,-65,19,22);taper(d,75-12*t,-65,.43);
  }
  taper(d,39,0,queen?1.2:.97,true);
}
function chandler(d:Brush){court(d,false)}
function queen(d:Brush){court(d,true)}
function shrine(d:Brush){
  const {t,at,oval,ring,l,gem,gold}=d;
  oval(cup,0,0,80,80);ring(gold,6,0,0,81);
  for(let i=0;i<6;i++)at(0,0,i*1.047,()=>{
    l(drip,10,19,0,77,0);gem(gold,80,0,15);
  });
  ring(cream,4,0,0,55);
  taper(d,8,0,1.14);
  ring(gold,4,0,0,83,41,.46+.08*t,.55,3.35);
}
function pool(d:Brush){
  const {t,b,wash,oval,l,e,hook}=d;
  const a=9*swayAt(d.phase),bump=12*swayAt(d.phase,2),c=10*swayAt(d.phase,4);
  b(drip,-106-a,-7,-71,-42,-76,-74-a,-12,-59,47,-81-bump,79,-22,108+bump,8+13*t,54,47,35,86+c,-19,54,-102-a,67);
  wash(cream,-103-a,-9,-63,-42,-70,-72-a,-12,-54,43,-77-bump,74,-22,104+bump,6+13*t,51,42,29,78+c,-21,49,-94-a,63);
  oval(pale,4,-11,49,41,.35);oval(drip,4,-12,24,17);
  l(char,6,7,-9,-4,-14,-17,-6);
  for(let i=0;i<3;i++){
    const x=20-21*i,y=36+7*i;
    if(d.phase===undefined){e(pale,x,y,7+i+2*t);continue}
    const u=cycleProgress(d.phase,2.094*i);
    if(u<.62){
      const r=11*Math.sin(u/.62*Math.PI)**.55;
      d.fleck(pale,x,y,r);
    }else{
      const v=(u-.62)/.38;
      d.ring(pale,3.6*(1-v),x,y,3+17*v,2+12*v);
    }
  }
  hook('#b1a6a377',6,-18,-7,-51,-28+2*bump,-76,-17+9*t+2*c);
  if(d.phase!==undefined){
    const u=cycleProgress(d.phase);
    d.ring('#d6cfd488',3*Math.sin(Math.PI*u)+.01,-76-35*u,-17+9*t+2*c,2+10*u,1+6*u,.3,0,5.9);
  }
}
study('wax_footman','Wax','guttering sentry','a thick tallow helm and a blunt brass club',21,footman);
study('wickling','Wax','scuttling candle','a single lit stub on four wax legs',12,wick);
study('wax_chandler','Wax','court chandler','a second taper in a long handled dish',21,chandler);
study('chandler_queen','Wax','living candelabrum','two flanking lights and a flowing wax train',33,queen);
study('candle_shrine','Fixture','candle shrine','six bronze spokes support a single votive',23,shrine);
study('wax_pool','Fixture','spent wax','a blackened wick in a spreading pool',16,pool);
