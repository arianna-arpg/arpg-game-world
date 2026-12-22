import {study} from './passSixteen';
import {footfall,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';
import {sentinel} from './elementalBodies';
import {paws} from './meadowFur';

const shell='#756795',pearl='#dccfde',night='#3b344e',indigo='#4c486c',blue='#87dbff';
function pit(d:Brush){
  const {t,dark,bone,at,pair,e,oval,p,b,hook,fleck}=d;
  const phase=d.stride??d.phase;
  const rake=pulseAt(d.phase,2.1,7)-pulseAt(d.phase,3.7,6),lag=swayAt(phase,1.28);
  hook('#815238',12,-52,0,-121,15,-104-11*lag,45+t*28);
  paws(d,'#94613f','#563933',1.25,15);
  b('#9c6941',-82,0,-65,-39,6,-56,52,-32,52,40,-48,49);
  pair(()=>{
    for(let j=0;j<3;j++)hook(j===2?'#c6945b':'#86583e',26,25-j*28,21,4-j*23,39,-45-j*21,39-j*8+12*pulseAt(phase,2+j*.65,5));
  });
  at(39+t*9+6*rake,0,.11*t+.29*rake+.1*lag,()=>{
    p('#744733',-68,0,-39,-17,-56,-40,-11,-33,35,-22,55,0,30,26,-23,38,-55,33,-35,15);
    pair(()=>{
      hook('#d7b07b',25,-4,30,43,58,111,20+(phase===undefined?3*t:0));
      hook(bone,12,31,38,83,43,111,20+(phase===undefined?3*t:0));
      fleck(dark,24,17,7);fleck('#ffb843',26,16,4);
      hook('#c78851',11,21,10,3,8,-39,19);
    });
    oval('#b47b50',39,0,19,15);
    e(dark,51,0,9,13);pair(()=>e('#ae7961',54,6,3));
  });
}
function veil(d:Brush){
  const {t,bone,glow,at,pair,e,p,b,l,cord,hook}=d;
  const phase=d.stride??d.phase;
  hook(shell,10,-61,0,-173,-13+14*t,-123+24*swayAt(phase,1.48),-78+22*t);
  pair(s=>{
    const fore=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const hind=d.stride===undefined?undefined:footfall(d.stride,s,1,.52);
    const rear=hind?23*hind.reach:phase===undefined?21*s*t:0,lift=13*(hind?.lift??0);
    const knee=hind?rear:0;
    cord(shell,10,-40,16,-78+.48*knee,68,-46+rear,95-lift);
    hook(pearl,9,-46+rear,95-lift,-34+rear,110-lift,-25+rear,116-lift);
    const fold=pulseAt(d.phase,2.8+s*.52,5);
    const x=fore?28*fore.reach:phase===undefined?-21*s*t:-13*fold;
    const y=18*(fore?.lift??0)+10*fold;
    const elbow=phase===undefined?0:.45*x;
    cord(shell,12,29,18,5+elbow,67-y*.5,81+x,78-y);
    at(x,-y,0,()=>hook(bone,11,81,78,122-18*fold,88-18*fold,124-36*fold,41-13*fold));
    p(indigo,38,28,11+elbow,85-y*.5,4+elbow,68-y*.5,9,25);
    p('#9889b6',7,8,-24+.35*knee,60-lift,-48,14);
    l(pearl,3,2,14,-21+.28*knee,49-.75*lift);
  });
  b(shell,-95,0,-48,-32,2,-14,52,-31,71,0,41,30,1,14,-46,30);
  for(let i=0;i<4;i++)p('#a290b4',31-i*24,0,18-i*24,-12,-11-i*24,1,13-i*24,11);
  at(56+7*pulseAt(d.phase,3.4,4),0,.2*t+.065*swayAt(phase,.86),()=>{
    pair(()=>{
      hook(bone,8,0,15,6,31,-31,49);
      p(pearl,55,0,-14,26,-3,0);
      p(night,4,16,24,7,27,12);e(glow,15,13,4,2);
    });
  });
}
function adept(d:Brush){
  const {t,at,pair,oval,p,l,cord,gem,halo}=d;
  pair(s=>{
    const u=41+t*16*s,flow=swayAt(d.phase,1.32);
    p(indigo,18,13,-2,43,-50,68,-118,94+t*20*s+17*flow,-87,41,-125,35+23*s*flow,-45,2);
    l(shell,4,-19,20,-45,46,-102,82+15*t*s+15*flow);
    cord(shell,15,-16,17,-8,46,u,54);
    oval(night,u,54,12);
    at(u,54,.22*t+.27*flow,()=>{
      if(s>0){
        p(pearl,7,-4,91,-11,47,6,7,6);l(blue,3,28,0,70,-6);
      }else{
        halo('#a07df7',24,0,31+19*pulseAt(d.phase));gem('#ac90fd',24,0,17,t-(d.phase??0));
        for(let j=0;j<3;j++)at(24,0,t+2.094*j+2*(d.phase??0),()=>gem(pearl,31+9*flow,0,8));
      }
    });
  });
  p('#665689',-112,0,-18,-39,20,-21,25,22,-13,37);
  p(night,-83,0,2,-28,15,27);
  at(25,0,t*.09,()=>{
    p(shell,-44,0,-3,-38,36,-27,55,0,36,27,-3,38);
    p('#1e1831',-12,0,13,-27,37,-21,52,0,37,21,13,27);
    l(blue,3,33,-24,6,0,33,24);gem('#aa8cf5',29,0,11-8*pulseAt(d.phase),1.57);
  });
}
function aegis(d:Brush){
  const {t,phase,at,p,l,fleck,gem,halo}=d;
  const part=phase===undefined?0:Math.sin(phase);
  const turn=phase===undefined?0:Math.cos(phase);
  halo(blue,0,0,77+23*turn);
  for(const a of [0,Math.PI])at(0,0,a+.23*turn,()=>at(0,-15*part,0,()=>{
    p('#8197ac',-95,-3,-62,-46,30,-57,76,-42,32,-28,-56,-24);
    l('#dcffff',6,-85,-9,-59,-39,30,-48);
    fleck(snow,29,-42,8);
    if(phase!==undefined)gem(snow,-16+44*turn,-44-5*turn,9,phase);
  }));
  const axis=phase===undefined?1.39+t*.14:1.39-phase;
  gem(blue,0,0,39+4*t,axis);gem(snow,0,0,20,axis);
}
const snow='#e7ffff';
function glassguard(d:Brush){
  const {at,pair,p,l,cord,gem}=d;
  sentinel(d,true);
  pair(s=>{
    p('#87aec3',-17,50,-46,69,-89,68,-69,55,-95,34,-46,36);
    l(snow,4,-36,49,-79,41);
    if(s<0)gem(blue,-58,58,27+7*pulseAt(d.phase??d.stride,2.45),-.24+.32*swayAt(d.phase??d.stride));
  });
  // Breakable ward. Keep the carrier and the standalone study on the same pivot.
  cord('#8eb9d5',20,-42,60,-73,82,-90,90);
  at(-90,90,.48,()=>!d.world&&aegis(d),.42);
}
function lumen(d:Brush){
  const {t,pair,e,oval,ring,hook,fleck,halo}=d;
  const phase=d.phase,tilt=-.51+t*.57;
  halo(blue,0,0,100+12*swayAt(phase,1.9));
  for(let i=0;i<3;i++){
    const root=swayAt(phase,.68*i),tip=swayAt(phase,1.52+.68*i);
    hook('#a5def4',5+3*i,4,6,-66,-23+21*i+27*root,-127+i*11+13*root,(i-1)*53+t*24+27*tip);
  }
  oval('#97cde9',9,0,54);
  const turn=phase??0;
  ring(snow,3,9,0,59,88,tilt,.3+turn,5.97+turn);
  ring(blue,2,9,0,67,95,-.54+t*.57,.6-turn,3.9-turn);
  if(phase!==undefined){
    // Two lights ride the tips of the counter-rotating arcs.
    d.at(9,0,tilt,()=>{const a=turn+5.97,x=59*Math.cos(a),y=88*Math.sin(a);
      halo(blue,x,y,25);fleck(snow,x,y,9)});
    d.at(9,0,-.54+t*.57,()=>fleck(blue,67*Math.cos(.6-turn),95*Math.sin(.6-turn),7));
  }
  const look=4*swayAt(phase,-.51);
  pair(s=>{e('#3b5e85',37,15,9,7);fleck(snow,39,14+s*look,5)});
  hook(snow,7,8,-36,-22,-40,-32,-13);
}
study('pit_mauler','Beast','pit bull','low crescent tusks and a tawny hump',24,pit);
study('veilstalker','Beast','veil runner','stilt haunches and sickle toes',19,veil);
study('null_adept','Arcane','negative space','shard orbit and folded hood',18,adept);
study('glassguard_sentinel','Golem','glass colossus','quartz shoulders and the ward socket',18,glassguard);
study('aegis_crystal','Construct','ward prism','opposed glass forks',8,aegis);
study('lumen_wisp','Spirit','trailing light','silver orbit and two blue lights',11,lumen);
