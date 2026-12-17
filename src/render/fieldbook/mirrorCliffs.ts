import {study} from './passSixteen';
import type {Brush} from './portraitInk';
import {sentinel} from './elementalBodies';
import {paws} from './meadowFur';

const shell='#756795',pearl='#dccfde',night='#3b344e',indigo='#4c486c',blue='#87dbff';
function pit(d:Brush){
  const {t,dark,bone,at,pair,e,oval,p,b,hook,fleck}=d;
  hook('#815238',12,-52,0,-121,15,-104,45+t*28);
  paws(d,'#94613f','#563933',1.25,15);
  b('#9c6941',-82,0,-65,-39,6,-56,52,-32,52,40,-48,49);
  pair(()=>{
    for(let j=0;j<3;j++)hook(j===2?'#c6945b':'#86583e',26,25-j*28,21,4-j*23,39,-45-j*21,39-j*8);
  });
  at(39+t*9,0,.11*t,()=>{
    p('#744733',-68,0,-39,-17,-56,-40,-11,-33,35,-22,55,0,30,26,-23,38,-55,33,-35,15);
    pair(()=>{
      hook('#d7b07b',25,-4,30,43,58,111,20+3*t);
      hook(bone,12,31,38,83,43,111,20+3*t);
      fleck(dark,24,17,7);fleck('#ffb843',26,16,4);
      hook('#c78851',11,21,10,3,8,-39,19);
    });
    oval('#b47b50',39,0,19,15);
    e(dark,51,0,9,13);pair(()=>e('#ae7961',54,6,3));
  });
}
function veil(d:Brush){
  const {t,bone,glow,at,pair,e,p,b,l,cord,hook}=d;
  hook(shell,10,-61,0,-173,-13+14*t,-123,-78+22*t);
  pair(s=>{
    const x=21*s*t;
    cord(shell,10,-40,16,-78,68,-46+x,95);
    hook(pearl,9,-46+x,95,-34+x,110,-25+x,116);
    cord(shell,12,29,18,5,67,81-x,78);
    hook(bone,11,81-x,78,122-x,88,124-x,41);
    p(indigo,38,28,11,85,4,68,9,25);
    p('#9889b6',7,8,-24,60,-48,14);
    l(pearl,3,2,14,-21,49);
  });
  b(shell,-95,0,-48,-32,2,-14,52,-31,71,0,41,30,1,14,-46,30);
  for(let i=0;i<4;i++)p('#a290b4',31-i*24,0,18-i*24,-12,-11-i*24,1,13-i*24,11);
  at(56,0,.2*t,()=>{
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
    const u=41+t*16*s;
    p(indigo,18,13,-2,43,-50,68,-118,94+t*20*s,-87,41,-125,35,-45,2);
    l(shell,4,-19,20,-45,46,-102,82+15*t*s);
    cord(shell,15,-16,17,-8,46,u,54);
    oval(night,u,54,12);
    at(u,54,.22*t,()=>{
      if(s>0){
        p(pearl,7,-4,91,-11,47,6,7,6);l(blue,3,28,0,70,-6);
      }else{
        halo('#a07df7',24,0,31);gem('#ac90fd',24,0,17,t);
        for(let j=0;j<3;j++)at(24,0,t+2.094*j,()=>gem(pearl,31,0,8));
      }
    });
  });
  p('#665689',-112,0,-18,-39,20,-21,25,22,-13,37);
  p(night,-83,0,2,-28,15,27);
  at(25,0,t*.09,()=>{
    p(shell,-44,0,-3,-38,36,-27,55,0,36,27,-3,38);
    p('#1e1831',-12,0,13,-27,37,-21,52,0,37,21,13,27);
    l(blue,3,33,-24,6,0,33,24);gem('#aa8cf5',29,0,11,1.57);
  });
}
function aegis(d:Brush){
  const {t,at,p,l,fleck,gem,halo}=d;
  halo(blue,0,0,77);
  for(const a of [0,Math.PI])at(0,0,a,()=>{
    p('#8197ac',-95,-3,-62,-46,30,-57,76,-42,32,-28,-56,-24);
    l('#dcffff',6,-85,-9,-59,-39,30,-48);
    fleck(snow,29,-42,8);
  });
  gem(blue,0,0,39+4*t,1.39+t*.14);gem(snow,0,0,20,1.39+t*.14);
}
const snow='#e7ffff';
function glassguard(d:Brush){
  const {at,pair,p,l,cord,gem}=d;
  sentinel(d,true);
  pair(s=>{
    p('#87aec3',-17,50,-46,69,-89,68,-69,55,-95,34,-46,36);
    l(snow,4,-36,49,-79,41);
    if(s<0)gem(blue,-58,58,27,-.24);
  });
  // Breakable ward. Keep the carrier and the standalone study on the same pivot.
  cord('#8eb9d5',20,-42,60,-73,82,-90,90);
  at(-90,90,.48,()=>!d.world&&aegis(d),.42);
}
function lumen(d:Brush){
  const {t,pair,e,oval,ring,hook,fleck,halo}=d;
  halo(blue,0,0,100);
  for(let i=0;i<3;i++)hook('#a5def4',5+3*i,4,6,-66,-23+21*i,-127+i*11,(i-1)*53+t*24);
  oval('#97cde9',9,0,54);
  ring(snow,3,9,0,59,88,-.51+t*.57,.3,5.97);
  ring(blue,2,9,0,67,95,-.54+t*.57,.6,3.9);
  pair(()=>{e('#3b5e85',37,15,9,7);fleck(snow,39,14,5)});
  hook(snow,7,8,-36,-22,-40,-32,-13);
}
study('pit_mauler','Beast','pit bull','low crescent tusks and a tawny hump',24,pit);
study('veilstalker','Beast','veil runner','stilt haunches and sickle toes',19,veil);
study('null_adept','Arcane','negative space','shard orbit and folded hood',18,adept);
study('glassguard_sentinel','Golem','glass colossus','quartz shoulders and the ward socket',24,glassguard);
study('aegis_crystal','Construct','ward prism','opposed glass forks',8,aegis);
study('lumen_wisp','Spirit','trailing light','silver orbit and two blue lights',11,lumen);
