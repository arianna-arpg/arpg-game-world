import {study} from './passFifteen';
import type {Brush} from './portraitInk';
import {footfall,hoofStep,pulseAt,swayAt} from './livingMotion';

const rot='#637039',skin='#94a34a',golden='#c2c86a',wound='#723442',sap='#d0ec4b',ink='#302133',fur='#6c6945';
function boil(d:Brush,x:number,y:number,r:number){
  const {t,oval,fleck,e}=d;
  oval(rot,x,y,r+2);fleck(sap,x,y,r*(.9+.06*t));e('#faffa2',x-2,y-3,r*.26);
}
function rat(d:Brush){
  const {t,bone,at,pair,oval,b,l,cord,hook,fleck}=d;
  const pink='#d69c83';
  const phase=d.stride??d.phase;
  const twitch=13*pulseAt(d.phase,2.3,9)+8*pulseAt(d.phase,3.18,17);
  const curl=25*swayAt(phase,1.4);
  cord(pink,9,-51,0,-109,-5,-119,47+18*t,-164,49+15*t+curl);
  hook(pink,10,-148,49+16*t+.8*curl,-182,49+12*t+curl,-184+curl*.63,20+curl);
  pair(s=>{
    for(const j of [-1,1]){
      const step=d.stride===undefined?undefined:hoofStep(d.stride,s,j===1);
      const hip=j*38-12,x=hip+(step?22*step.reach:d.phase===undefined?s*j*11*t:0);
      const y=57-15*(step?.lift??0);
      cord(fur,13,phase===undefined?x:hip,22,x-9,y-2,x+12,y);
      for(let i=-1;i<=1;i++)l(pink,4,x+9,y-2,x+26,y+1+6*i);
    }
  });
  oval(fur,-26,0,60,44);
  for(let i=-1;i<=1;i++)hook('#989054',13,9,17*i,-42,14*i,-87,27*i);
  for(const [x,y,r] of [[-29,-25,11],[-7,-33,7],[-47,-30,5]])boil(d,x,y,r);
  at(42+6*t+twitch,0,.18*t,()=>{
    pair(s=>{
      const ear=6*pulseAt(d.phase,s>0?1.4:4.1,14);
      oval(rot,-9-ear,30+ear,20);oval(pink,-9-ear,30+ear,12);
      for(let i=0;i<3;i++)l(bone,2.5,38,7,32+15*i+twitch,31+6*i-.6*twitch);
    });
    b('#92864f',-43,0,-9,-35,31,-24,73,0,31,24,-9,35);
    pair(()=>{fleck(ink,20,17,8);fleck('#ff7271',23,16,4)});
    oval(ink,55,0,7,9);
  });
}
function spitter(d:Brush){
  const {t,bone,at,pair,e,oval,b,cord,hook,fleck}=d;
  const phase=d.stride??d.phase;
  const load=pulseAt(phase,2.8,4);
  pair(s=>{
    for(let i=0;i<3;i++){
      const step=d.stride===undefined?undefined:footfall(d.stride,s,i,.13);
      const stride=step?step.reach*22:d.phase===undefined?s*t*(i===1?-16:16):0;
      const x=-58+38*i,u=x*1.26,v=u+24*(i-1)+stride;
      const knee=u+9*(step?.reach??0),h=56-10*(step?.lift??0);
      cord(rot,11,x,21,knee,h+1);
      hook(golden,11,knee,h,knee,h+23,v,87+10*(i%2)-24*(step?.lift??0));oval(skin,knee,h,7);
    }
  });
  oval(rot,-27,0,69,52);
  pair(()=>{b(skin,-98,2,-65,58,-3,47,33,5);hook(golden,9,13,21,-38,57,-83,21)});
  for(const [x,y,r] of [[-4,21,12],[-46,13,23],[-18,-16,18],[-71,-15,14],[-44,-34,9],[-70,27,8]])boil(d,x,y,r*(1+.22*pulseAt(phase,2+x*.025,5)));
  at(41+9*t+7*load,0,.09*t,()=>{
    oval(skin,0,0,34,33);
    pair(()=>{fleck(ink,12,25,7);fleck(sap,14,24,3);hook(bone,8,4,23,18,51,53,30)});
    b('#aea948',3,0,27,-26,56,-17,56,17,27,26);
    oval(golden,52,0,13+5*load,21+5*load);e(wound,55,0,9+5*load,15+6*load);e(ink,58,0,6+4*load,10+4*load);
    fleck(sap,64+4*load,10,5+5*load);hook(sap,5,62,11,74,13,79+t*8+12*load,10+8*load);
  });
}
function factory(d:Brush){
  const {t,bone,at,pair,e,oval,p,l,cord,hook,fleck}=d;
  pair(s=>{
    for(const j of [-1,1]){
      const step=d.stride===undefined?undefined:hoofStep(d.stride,s,j===1);
      const x=j*51+(step?23*step.reach:d.phase===undefined?11*s*t*j:0),y=57-17*(step?.lift??0);
      cord(rot,30,j*31,18,x,y);
      oval(skin,x,y,21,16);
      for(let i=-1;i<=1;i++)l(bone,5,x+10,y-2+i*6,x+21,y+i*6);
    }
    hook(bone,19,34,35,53,80,85,43);
  });
  oval(rot,-12,0,83,65);
  l(wound,8,-93,2,-46,9,-9,0,39,19);
  for(let j=0;j<5;j++)l(bone,4,-81+j*17,-6,-72+j*17,16);
  let vent=0;
  for(const [x,y,r] of [[-48,-24,28],[-13,34,26],[7,-29,23],[-67,23,15]]){
    const push=pulseAt(d.stride??d.phase,vent++*Math.PI/2,6);
    const w=r*(.44+.15*t+.23*push);
    oval(golden,x,y,r);e(wound,x+4,y,w+5,r*.76);e(ink,x+5,y,w,r*.6);
    for(let i=-1;i<=1;i++)fleck(sap,x+2+(i%2)*6+7*push,y+i*r*.36,r*(.27+.11*push));
    hook('#dbde82',7,x,y-r*.75,x-r*(.72+.32*push),y,x,y+r*.75);
  }
  at(55+4*t,8,.1*t,()=>{
    p(skin,-30,0,-13,-30,15,-29,41,-10,38,17,9,29,-13,24);
    pair(()=>{e(ink,18,15,9,6);fleck(sap,20,15,4)});
    for(const y of [-7,1,9])l(wound,4,25,y,36,y+1);
  });
}
function tendril(d:Brush){
  const {t,bone,at,oval,ring,l,cord,hook,gaze}=d;
  oval('#504a33',-12,0,58,57);
  for(let j=0;j<3;j++)at(-9,0,2.094*j+.11*t+.28*swayAt(d.phase,j*2.094),()=>{
    const coil=pulseAt(d.phase,j*2.094,4);
    const y=19*t+14*j,x=85-21*coil;
    cord(rot,24,19,0,56,-19,x,y);
    at(x,y,.72*coil,()=>{
      hook(skin,24,-8,-6,26,6,15,61);
      hook(bone,11,14,41,23,57,3,78);
      hook(golden,9,-6,-2,10,-6,12,-21);
    });
    l(golden,4,26,-6,63,-12,x-2,y+4);
  });
  oval(rot,-11,0,49,43);
  for(const [x,y,r] of [[-25,-12,14],[2,-21,9],[-28,19,7]])boil(d,x,y,r);
  ring(golden,5,8,8,18,24);gaze(10,8,17,sap,true,d.phase);
}
function host(d:Brush){
  const {t,bone,at,pair,e,oval,p,b,l,cord,hook,fleck,gaze}=d;
  const phase=d.stride??d.phase;
  const strain=pulseAt(phase,2.47,5);
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    for(let j=0;j<2;j++){
      // The four hooks lag their own roots. Keep the bright channel inside
      // each moving stem all the way to the point where the hook curls.
      const delay=.96*j+1.4*s;
      const fold=pulseAt(phase,delay,4);
      const x=-113+j*66+14*swayAt(phase,delay+.9),y=94-j*12+(phase===undefined?t*s*22:12-27*fold);
      const curl=26*swayAt(phase,delay+1.74);
      cord(rot,14,-15,12,x+16,44,x,y);
      hook(golden,14,x+3,y-9,x-9+.35*curl,y+18,x+35,y+23+curl);
      l(sap,3,-12,13,x+6,47,x,y);
    }
    const x=63+(step?26*step.reach:s*t*18)-9*strain;
    p(rot,-12,20,-23,68,20,84,x,79,x,59,2,47,27,18);
    cord(skin,13,-2,36,1,66,x,68);
    l(golden,5,6,60,34,60,x,65);
    oval(golden,x,70,14,12);
    for(let j=-1;j<=1;j++)hook(bone,7,x+8,71+j*6,x+36,75+j*9,x+35,62+j*11);
  });
  b(rot,-91,-8,-57,-55,12,-63,61,-21,45,42,-26,57,-76,26);
  p(skin,-83,0,-39,-46,8,-27,18,39,-45,30);
  for(let j=0;j<4;j++){
    const x=-12-j*16;
    hook(bone,8,x,-3,x+12,22,x-12,40-j*4);
    oval(golden,x,0,7,5);
  }
  for(const [x,y,r] of [[-10,-46,21],[-44,-26,17],[-58,-48,11],[-23,-19,8],[17,40,12]])boil(d,x,y,r*(1+.21*pulseAt(phase,2.1-.034*x+.017*y,6)));
  at(39+8*t-11*strain,4*strain,.15*t-.17*strain,()=>{
    p(skin,-36,-4,-23,-27,7,-36,38,-24,48,7,30,31,-7,29);
    e(wound,21,-13,16,12,-.54);gaze(23,-13,11,sap,false,d.phase);
    p(ink,0,15,31,6,22,22);fleck(sap,18,15,4);
    p(wound,31,-4,50,-7,54,6,32,12);
    for(const j of [-1,0,1])hook(bone,6,34,j*5+2,43,6*j+5,48,7*j);
    l(wound,3,-21,-21,-3,-12,-9,0,12,6);
  });
}
study('plague_carrier','Beast','plague rat','bare tail and rosy ears',16,rat);
study('plague_spitter','Arthropod','pustule spitter','bile siphon and swollen abdomen',19,spitter);
study('plague_bloat','Beast','bloated husk','four hatching vents and a stitched seam',32,factory);
study('plague_tendril','Beast','plague tendril','three coiled barbs and one watching eye',19,tendril);
study('patient_zero','Upright','first host','ruptured left shoulder and sprouting tendrils',43,host);
