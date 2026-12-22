import {study} from './passTwenty';
import {footfall,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';

export const shell='#774966',joint='#4b2d50',velvet='#ad6c8d',silk='#f3dfca',pulse='#e59cf5';
export function feet(d:Brush,n:number,span:number){
  const {t,pair,cord,oval,hook}=d;
  pair(s=>{
    for(let i=0;i<n;i++){
      const x=(i/(n-1)-.5)*span;
      const step=d.stride===undefined?undefined:footfall(d.stride,s,i,n===3?0:.28);
      const idle=d.phase===undefined?t:0;
      const reach=step?step.reach*(span>90?22:15):12*idle*s;
      const lift=step?step.lift*18:0;
      const K=x*1.7+(step?.reach??idle*s*(i%2?1:-1))*11, y=58+10*(i%2)-lift*.36;
      cord(joint,9,x,20,K,y);oval(shell,K,y,7);
      hook(velvet,9,K,y,K-8+(step?reach*.36:0),90-lift,K-28+reach,95-9*(i%2)-lift);
    }
  });
}
function tick(d:Brush){
  const {t,oval,pair,hook,fleck,at}=d;
  const nip=pulseAt(d.phase,.4,15)+.77*pulseAt(d.phase,1.39,21);
  const swell=pulseAt(d.phase,3,3);
  feet(d,4,77);oval(shell,-28,0,65+4*swell,55+7*swell);
  for(let j=-1;j<=1;j++)hook(j===0?joint:velvet,9,4,j*33,-42,j*29,-87,j*18);
  at(44+6*t+10*nip,0,.11*swayAt(d.phase,2),()=>{
    oval('#62405c',0,0,38,34);
    pair(()=>{hook(silk,15,24,17,60,39+10*t-9*nip,69,7+6*t+9*pulseAt(d.phase,-.29,4)-7*nip);fleck(pulse,17,15,9)});
  });
}
function amnion(d:Brush){
  const {t,pair,b,oval,hook,l,fleck}=d;
  feet(d,3,61);
  const drift=d.phase??d.stride;
  const fold=9*swayAt(drift,1.9),tip=15*swayAt(drift,2.8);
  oval(joint,53,0,39,27);
  pair(s=>{
    hook(shell,7,65,8,130,13+s*t*11,119+12*swayAt(drift,s),64+14*t+13*swayAt(drift,2*s));
    fleck(pulse,77,13,7);
    b(silk,-115,1+s*tip,-80,56+s*fold,3,63+.6*fold,61,30,76,4,34,8,-1,-9);
    hook('#c48291',5,-88,8+s*fold,-13,11,21,43+.5*fold);
  });
  l(velvet,4,-103,tip,-16,-11,56,4);oval('#f5baef',36,-2,11);
}
function lash(d:Brush){
  const {t,pair,hook,cord,oval,fleck}=d;
  pair(s=>{
    for(let j=0;j<2;j++){
      const a=d.phase===undefined?undefined:d.phase-j*1.43-(s<0?Math.PI:0);
      const flick=pulseAt(a,2,12),gather=pulseAt(a,1.1,5);
      const y=94-j*42+s*13*t+13*gather-24*flick,x=51+j*63+15*t+16*flick-29*gather;
      cord(velvet,10,-50+j*43,15,-93+j*46-16*gather,80,-2+j*15+16*swayAt(a),y,x,y-10);
      hook(silk,11,x-7,y-9,x+14,y-13,x+31-9*j+6*flick,y-32+14*gather);
    }
    hook(joint,10,16,9,71,-3,102,21+11*t*s);
  });
  for(let j=0;j<4;j++){
    const x=-73+j*34,y=30+10*Math.sin(.9*j)+6*pulseAt(d.phase,j*.42,4);
    oval(shell,x,0,29,y);
    hook(silk,10,x-12,-y+2,x+12,-3,x-12,y-1);
  }
  pair(()=>fleck(pulse,40,15,8));
}
function maw(d:Brush){
  const {t,bone,at,pair,oval,hook,b,cord,gaze}=d;
  pair(s=>{hook(joint,42,-31,21,-57,76,-112,75+s*t*16);hook(velvet,18,21,26,41,75,5,88+7*t*s)});
  b(velvet,-114,0,-46,-67,38,-49,52,29,-32,63);
  for(let j=0;j<3;j++)hook('#d597ab',10,-79+j*18,-14,-59+j*19,-4,-62+j*14,32);
  gaze(-17,-35,12,shell);gaze(-38,-23,7,shell);
  // The rim opens ahead of the tongue, then the teeth close in succession.
  const open=pulseAt(d.phase,2.1,2),gulp=pulseAt(d.phase,3.56,9);
  at(41+5*t+9*open-6*gulp,0,0,()=>{
    oval('#d89baa',0,0,48,56+4*t);oval(joint,5,0,39+4*open,47+4*t+4*open);
    for(let j=0;j<18;j++)at(5,0,j*Math.PI/9,()=>{
      const x=37-6*Math.cos(j*Math.PI/9*2)+4*open;
      const close=pulseAt(d.phase,3.25+.19*Math.sin(j*Math.PI/9),11);
      hook(j%3?bone:velvet,9,x,1,x-9,1,x-15-j%3*4+4*t+9*open-10*close,-8+7*open);
    });
    cord('#bb4164',10,6,1,26,14-13*gulp,50,-21+22*gulp,78+29*t+28*pulseAt(d.phase,2.42,8)-24*gulp,-3+18*t+14*swayAt(d.phase,2.9));
  });
}
function nerve(d:Brush){
  const {t,pair,p,b,hook,cord,gem,halo,fleck}=d;
  pair(s=>{
    for(let i=0;i<2;i++){
      const phase=d.phase, offset=(s<0?Math.PI:0)+i*.72;
      const x=39+i*38+12*t*s,y=90-i*43+(phase===undefined?0:8*Math.cos(phase-offset));
      cord(velvet,6,25,16,x-18,y+11,x,y);
      const charge=phase===undefined?0:pulseAt(phase,offset+2.4,7);
      if(phase!==undefined){
        // Follow the same quadratic as the nerve, from the core to its bulb.
        const u=((phase-offset+2*Math.PI)%(2*Math.PI))/2.4;
        if(u<1){
          const v=1-u;
          fleck('#fff2fd',25*v*v+2*(x-18)*u*v+x*u*u,16*v*v+2*(y+11)*u*v+y*u*u,8);
        }
      }
      halo(pulse,x,y,21+7*t+24*charge);fleck(pulse,x,y,9+6*charge);
    }
    hook(joint,12,0,9,-22,69,-69,82+10*s*t);
    p(silk,-6,5,-51,53,-112,72+10*t,-48,10);
    p('#cd97aa',-18,6,-61,36,-105,67+10*t,-42,13);
  });
  b(shell,-72,0,18,-52,64,0,15,52);gem(joint,3,0,41);
  gem(pulse,14,0,21);halo(pulse,17,0,22+(d.phase===undefined?10*t:26*pulseAt(d.phase*2)));
  pair(()=>fleck(silk,37,11,6));
}
study('caul_tick','Caulborn','blood tick','eight hooked legs and pale nippers',11,tick);
study('amnion_creeper','Caulborn','veiled creeper','a translucent split mantle and two feelers',17,amnion);
study('caul_lasher','Caulborn','whip crawler','four sickle lashes around a ribbed body',22,lash);
study('vor_maw','Caulborn','reeling maw','gripping fins and inward ranks of teeth',32,maw);
study('nerve_weaver','Caulborn','nerve spindle','two bony vanes and four charged terminals',18,nerve);
