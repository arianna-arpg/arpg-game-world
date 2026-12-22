import {footfall,pulseAt,swayAt} from './livingMotion';
import {plate} from './expedition';
import type {Brush} from './portraitInk';

import {CANINE_LOOKS} from '../../data/canineLooks';
import {paintLook,lookPalette} from '../vis/parts';

const cloud='#cedff1',mist='#f6fbff',rain='#7894b3',sky='#4f607e',hull='#494477',iris='#8575ae',dusk='#312c52',aurora='#76e1cf';
function flight(d:Brush,k:number){
  const {t,dark,bone,gold,at,pair,oval,p,b,l,cord,hook,fleck}=d;
  const rookie=k===2,swift=k===1;
  // A condor holds the glide, a falcon tucks to stoop, a shrike rows
  // almost continuously. The nest stays on the body between the shoulders.
  const fold=d.phase===undefined?0:pulseAt(d.phase,1.85,rookie?4:swift?2:1);
  const drag=d.phase===undefined?0:Math.cos(d.phase-.55);
  pair(s=>{
    at(6,15,t*.19+s*.06+fold*(swift?.48:.17),()=>{
      if(rookie){
        p(sky,-16,-1,26,36,12,112,-28,145,-54,84);
        for(let j=0;j<7;j++)hook(j%2?sky:rain,15,3-j*6,57+4*j,30-12*j,117,8-j*11+drag*(14-3*j),164-j*6);
        hook(cloud,19,24,14,24,54,9,91);
        for(let i=0;i<3;i++)l(mist,3,4-i*10,74,-5-i*10,102);
      }else if(swift){
        b(rain,16,-11,55,48,-61,147,-30,84,-61,60,-35,20);
        for(let i=0;i<5;i++)hook(i%2?cloud:sky,13,-2-i*9,29,33-i*17,79,-57-i*7-14*drag,131-i*17);
        hook(mist,12,14,-2,36,45,10,71);
      }else{
        b(mist,15,4,22,56,-83,81,-32,44,-63,15);
        for(let i=0;i<5;i++)hook(i%2?mist:cloud,12,4-i*6,8+i*8,-21,17+i*11,-112+i*7,31+i*14+(i-2)*7*drag);
      }
    },1,1-fold*(rookie?.31:swift?.55:.42));
    hook(swift?sky:cloud,19,-6,6,-72,19,-112,(rookie?32:15)+10*drag);
    hook(gold,7,12,21,43,34,51,17);
  });
  oval(rookie?sky:cloud,0,0,64,27);
  if(rookie){
    oval('#6a4a3a',-7,0,40,41);
    for(let i=0;i<11;i++)at(-7,0,i*.571,()=>cord(i%2?'#996944':'#ba8760',5,38,-25,35,27));
    for(const [x,y] of [[-23,-7],[-8,14],[6,-9]])oval('#fff4cc',x,y,13,9,.27*x);
  }else for(let j=-1;j<2;j++)hook(swift?rain:mist,14,24,8*j,-32,11*j,-101,12*j);
  oval(mist,49,0,26,23);
  pair(()=>{hook(sky,11,64,9,42,31,32,14);fleck(dark,57,11,5)});
  hook(rookie?gold:bone,18,66,0,108,3,90,14);
}
function ibis(d:Brush){
  const {t,gold,pair,oval,l,cord,hook,fleck,halo}=d;
  pair(s=>{
    cord('#ad945c',5,-5,10,-34,41,-76+14*t*s,36);
    for(let j=-1;j<2;j++)l(gold,3,-76+14*t*s,36,-96+13*t*s,36+9*j);
    hook(cloud,38,17,15,-26,59,-83,15);
    hook(mist,15,3,18,-24,46,-63,20);
  });
  oval(mist,-9,0,49,22);cord(mist,19,1,0,32,-17,50,-9);
  oval(mist,51,-9,21);fleck(sky,58,-22,5);fleck(sky,58,4,5);
  const dip=d.phase===undefined?0:pulseAt(d.phase,1.7,4);
  hook(gold,12,64,-10,130,-24+12*dip,147-9*dip,17+t*15+20*dip);
  pair(()=>hook(cloud,8,46,3,27,4,-21,28));
  if(d.phase===undefined){halo(aurora,125,1,30);fleck(aurora,131,10+t*15,5)}
  else {
    const u=(d.phase/(Math.PI*2)+.7)%1;
    const x=147-9*dip-18*u*u,y=17+t*15+20*dip+65*u*u;
    const k=Math.sin(Math.PI*u);
    if(k>.01){halo(aurora,x,y,29*k);fleck(aurora,x,y,8*k)}
  }
}
function matron(d:Brush){
  const {t,gold,at,pair,e,oval,ring,b,l,cord,hook,fleck,halo}=d;
  pair(s=>{
    const fold=d.phase===undefined?0:pulseAt(d.phase,4,2);
    at(0,19,.21*t+.21*fold,()=>{
      for(let j=0;j<5;j++)hook(j%2?cloud:mist,19,4,10,-23-j*9,56,-36-j*20,140-j*19);
      hook(rain,11,22,-3,7,55,-49,105);
    },1,1-.32*fold);
    b(sky,-97,46+s*11*t,-47,0,13,-13,33,36,-21,21);
    hook(cloud,9,3,17,-16,7,-83,36+t*8*s);
    cord(rain,13,13,24,26,59,66,55);
    if(s===1)at(64,55,.09*t,()=>{
      cord('#846e50',6,-144,0,20,0);
      const glow=d.phase===undefined?0:pulseAt(d.phase,1,4);
      ring(gold,7,25,0,19);halo(mist,25,0,35+25*glow);fleck(mist,25,0,12+4*glow);
    });
    else for(let i=0;i<3;i++){
      const angle=d.phase===undefined?0:d.phase+i*2*Math.PI/3;
      if(d.phase===undefined)fleck(cloud,62+i*9,53-i%2*7,7+t*2);
      else fleck(cloud,70+25*Math.cos(angle),55+18*Math.sin(angle),7+2*Math.sin(angle));
    }
  });
  oval(mist,-4,0,55,23);
  pair(()=>{hook('#85a6ce',18,0,6,-51,52,-97,39+t*9);l(gold,3,3,21,-45,31,-74,33)});
  oval(rain,30,0,31);
  pair(()=>{hook(cloud,14,32,19,-8,41,-40,9);e(mist,46,10,5,3)});
  hook(mist,13,21,0,-22,-27,-54,1+t*9);
  oval('#3e4b68',44,0,18,21);pair(()=>{e(mist,50,9,5,3);hook(gold,6,47,18,33,34,15,19)});
}
function stars(d:Brush,x:number,y:number,k:number,n:number){
  const {t,at,e,l}=d;
  at(x,y,0,()=>{
    for(let j=0;j<n;j++){
      const r=Math.sqrt(j/n),u=49*r*Math.cos(j*2.4),v=31*r*Math.sin(j*2.4);
      const twinkle=d.phase===undefined?Math.sin(j+t*2):Math.sin(j+d.phase);
      e(j%3?'#c3c8fb':mist,u,v,2+twinkle);
      if(j%6===0){l(mist,2,u-5,v,u+5,v);l(mist,2,u,v-6,u,v+6)}
    }
  },k);
}
function moth(d:Brush){
  const {t,at,pair,oval,b,hook,fleck,halo}=d;
  pair(()=>{
    const fold=d.phase===undefined?0:pulseAt(d.phase,2.1,2);
    at(0,12,.24*t,()=>{
      b('#d3b7df',1,-9,38,19,42,85,8,115,-46,42,-32,17);
      b('#e9dbed',-7,12,-26,78,-94,66,-73,9);
      hook(mist,14,17,6,53,64,13,98);
      const drift=d.phase===undefined?0:26*Math.cos(d.phase-.55);
      hook('#b595cc',9,-39,21,-74,80,-119,78+drift);
      oval(mist,8,59,16,22);fleck(iris,8,59,8);
      if(d.phase!==undefined)halo(mist,8,59,13+21*(1-fold));
    },1,1-.45*fold);
    hook(cloud,6,31,9,69,44,81,22);
  });
  oval(mist,-3,0,57,19);oval(iris,34,0,21);
  pair(()=>fleck('#faf1af',45,12,7));
  halo('#f4e5ff',-8,0,52);
}
function grazer(d:Brush){
  const {t,at,pair,oval,cord,hook,fleck}=d;
  pair(s=>{
    for(const j of [-1,1]){
      const x=54*j+(d.phase===undefined?t*s*9:0);
      cord(hull,9,31*j,10,x-12,44,x,51);
      oval(dusk,x,53,10,6);
    }
    hook(iris,18,45,14,22,48,7,43);
    at(57,17,.12*t,()=>{
      cord(cloud,6,0,0,8,49,-56,92,-97,92);
      for(let j=0;j<3;j++){
        const x=17-j*24,y=75+j*18;
        hook(mist,6,-10-j*23,57+13*j,0-j*24,79+j*11,x,y);
        if(d.phase!==undefined){
          const star=pulseAt(d.phase,.95*j+.25*s,5);
          fleck(mist,x,y,3+5*star);d.halo(aurora,x,y,9+18*star);
        }
      }
    });
  });
  oval('#69598e',-15,0,70,31);stars(d,-23,0,.89,24);
  hook(mist,13,-59,0,-94,7,-98,-13);
  oval(iris,48,0,29,25);oval('#aa9bc1',76,0,22,13);
  pair(()=>fleck(mist,59,15,5));oval(dusk,93,0,7,10);
}
function comet(d:Brush){
  const {c,t,glow,pair,l,hook,fleck}=d;
  const stride=d.phase===undefined?t:0;
  const parts=CANINE_LOOKS.wolf_coursing.parts.map(v=>{
    if(v.kind==='brushTail')return {...v,rot:t*.28};
    if(v.kind==='runningHaunch'||v.kind==='reachingPaw')return {...v,x:(v.x??0)+(v.kind==='runningHaunch'?-1:1)*stride*.16};
    return v;
  });
  paintLook(c,79,{parts},lookPalette('#7760a0','fur'));
  pair(()=>{
    for(let j=0;j<3;j++){
      const ripple=d.phase===undefined?9*t:17*Math.sin(d.phase-.72*j);
      hook(j%2?iris:'#a598d9',12,41,12+j*7,-16,44,-76-j*13,28+9*j+ripple);
    }
    l(glow,4,70,9,61,14);
    if(d.phase===undefined)fleck(mist,-93,32+t*19,4);
    else for(let j=0;j<3;j++){
      const u=(d.phase/(Math.PI*2)+j/3)%1;
      fleck(mist,-58-86*u,29+20*Math.sin(5*u+d.phase),6*Math.sin(Math.PI*u));
    }
  });
  stars(d,-6,0,.91,19);hook(mist,6,-43,0,-99,5,-143,-24+t*13);
}
function orrery(d:Brush){
  const {t,gold,glow,at,oval,ring,hook,fleck,halo}=d;
  oval('#896644',-19,0,60,47);
  ring(gold,5,-19,0,53,40);
  for(let j=0;j<3;j++)at(0,0,j*1.047+.29*t,()=>{
    ring(j===0?'#bf8746':gold,5,0,0,91,36);
    const orbit=j+(d.phase===undefined?t:(j===1?-d.phase:d.phase));
    const x=91*Math.cos(orbit),y=36*Math.sin(orbit);
    oval(j?'#98a9c5':hull,x,y,11+(d.phase===undefined?0:3*Math.sin(orbit)));
    if(d.phase!==undefined)fleck(glow,x-3,y-3,4);
  });
  halo('#ffe988',0,0,62);
  for(let j=0;j<4;j++)at(0,0,j*1.571,()=>hook(gold,15,0,0,17,2,39,0));
  fleck(glow,0,0,15);
}
function noctarch(d:Brush){
  const {t,gold,glow,at,pair,e,oval,b,l,cord,hook,fleck,halo}=d;
  pair(s=>{
    const veil=d.phase===undefined?0:pulseAt(d.phase,3.14,2);
    at(0,0,.12*t+.32*veil,()=>{
      for(let j=0;j<6;j++)hook(j%2?'#7865ab':iris,15,5,23,-10-j*17,52,-51-j*14,134-j*19);
      hook('#d195e1',13,9,14,-27,93,-88,107);
    },1,1-.37*veil);
    b('#65528f',0,0,42,24,-61,68,-107,46+t*s*12,-83,-4);
    l('#ac92cd',4,-84,31,-26,40,0,26);
    cord(hull,14,9,26,56,44,79,22);
  });
  oval(dusk,-15,0,66,33);stars(d,-31,0,1,24);
  oval('#312642',26,0,33,30);
  pair(()=>{hook(gold,14,32,28,-12,61,-35,26);fleck(glow,44,10,5)});
  const shadow=d.phase===undefined?0:pulseAt(d.phase,Math.PI,1.5);
  halo('#f4ccff',86,0,43+25*shadow);oval('#eed4f0',85,0,30);
  e(dusk,93-8*shadow,1,25+4*shadow);
}
function tortoise(d:Brush){
  const {t,bone,at,pair,oval,ring,p,cord,hook,fleck}=d;
  pair(s=>{
    for(const j of [-1,1]){
      const step=d.stride===undefined?undefined:footfall(d.stride,s,j===1?0:1,.35);
      const reach=step?16*step.reach:0,x=reach+(d.phase===undefined&&!step?t*s*8:0);
      const y=65-(step?.lift??0)*11;
      cord(iris,17,31*j,35,56*j+x,y);
      for(let i=-1;i<2;i++)hook(bone,5,55*j+x,y-5+6*i,73*j+reach,y-2+7*i,71*j+reach,y+4+7*i);
    }
  });
  const neck=8*swayAt(d.phase,1.1);
  oval(iris,76+neck,0,30,24);pair(()=>fleck(mist,91+neck,12,5));
  oval(dusk,-6,0,80,66);ring('#aba1d7',6,-6,0,73,59);
  for(let j=0;j<6;j++)at(-6,0,j*1.047,()=>{
    p(j%2?hull:'#5f578e',20,-14,38,-32,59,-20,56,17,32,29,18,11);
    if(d.phase!==undefined)d.halo(mist,39,0,2+15*pulseAt(d.phase,j*1.047,5));
  });
  p('#75679f',-44,0,-22,-30,11,-30,30,0,11,30,-22,30);stars(d,-6,0,1.33,38);
}
function ribbon(d:Brush){
  const {t,at,pair,ring,b,hook,fleck,halo}=d;
  for(let i=-2;i<=2;i++)at(18,0,i*.39,()=>{
    const v=29*Math.sin((d.phase??t)+i);
    const tip=d.phase===undefined?-v:36*Math.sin(d.phase+i-2.1);
    hook(i%2?aurora:'#6094b0',34,1,i*3,-68,v,-131,tip);
    hook(mist,5,4,i*3,-65,v-4,-118,tip);
    if(d.phase!==undefined){
      const u=(d.phase/(Math.PI*2)+1+.13*i)%1;
      const y=(1-u)**2*i*3+2*u*(1-u)*v+tip*u*u;
      fleck(mist,4-138*u+16*u*u,y,7*Math.sin(Math.PI*u));
    }
  });
  halo('#7bffe1',38,0,60);
  b('#cafcec',-23,0,8,-26,59,-35,84,0,43,24,8,23);
  pair(()=>{
    hook('#8df8e6',11,53,14,11,68,-47,24+t*12);
    ring(mist,4,7,36,25,11,t*.57,0,4.88);
    fleck('#4e777d',50,11,6);
  });
  fleck(mist,22,0,11);
}
function whale(d:Brush){
  const {t,at,pair,b,hook,fleck}=d;
  const fluke=d.phase===undefined?0:Math.sin(d.phase-.85);
  const stroke=d.phase===undefined?0:pulseAt(d.phase,1.7,2);
  at(-60,0,t*.22+.24*fluke,()=>{
    pair(()=>{
      b(iris,6,-4,-14,29,-64,64,-57,18,-33,0,-60,-3);
      hook('#c7b6ed',7,-18,12,-29,38,-60,49);
    });
  });
  pair(s=>at(15,26,.19*t*s+.29*stroke,()=>{
    b('#655490',10,-7,37,38,-51,100,-84,92,-39,50,-29,2);
    hook('#a59ed4',8,16,19,-20,72,-74,88);
    stars(d,-15,52,.5,14);
  },1,1-.32*stroke));
  b(hull,-94,0,-18,-59,67,-56,109,-20,108,28,65,55,-9,56);
  pair(()=>{
    hook(iris,10,-72,6,-8,66,95,33);
    fleck(mist,68,35,6);
    for(let j=0;j<3;j++)hook('#c7bcdf',4,85,19+j*6,110,9,100,1);
  });
  stars(d,18,0,1.47,54);
  for(let j=0;j<6;j++)hook(iris,12,13-j*14,-4,2-j*14,-15,-16-j*14,0);
  for(let j=0;j<3;j++){
    if(d.phase===undefined)fleck(mist,59-9*j,-8-9*j-t*5,5-j);
    else {
      const u=(d.phase/(Math.PI*2)+1-j*.05)%1;
      if(u<.55){
        const k=Math.sin(Math.PI*u/.55);
        const x=59-135*u+j*7,y=-14-182*u+58*u*u;
        if(k>.01){d.halo(mist,x,y,20*k);fleck(mist,x,y,(8-j)*k)}
      }
    }
  }
  pair(()=>hook('#9c93bd',7,-27,16,-61,34,-99,29+t*9));
}
plate('mistwing_shrike','Winged','mist shrike','streaming pinions',14,d=>flight(d,0));
plate('zephyrid_matron','Winged','cloud matron','spindle staff and gathering mist',32,matron);
plate('zenith_falcon','Winged','high stooper','sickle wings and barred back',20,d=>flight(d,1));
plate('balmbill_ibis','Winged','walking ibis','curved bill and mint balm',19,ibis);
plate('rookery_condor','Winged','rookery carrier','nest between broad primaries',38,d=>flight(d,2));
plate('lumen_moth','Winged','moon moth','hindwing streamers',10,moth);
plate('star_grazer','Beast','star hart','starlit antlers',23,grazer);
plate('comet_hound','Beast','constellation wolf','spark mane and comet tail',18,comet);
plate('orrery_keeper','Construct','brass orrery','star inside three orbits',20,orrery);
plate('noctarch_of_the_wane','Winged','twilight sovereign','waning moon and gilt crescents',27,noctarch);
plate('welkin_tortoise','Beast','celestial tortoise','hexagonal star dome',28,tortoise);
plate('aurora_weaver','Spirit','polar lights','five shifting ribbons',17,ribbon);
plate('eventide_whale','Aquatic','night whale','wide flukes and constellation hide',69,whale);
