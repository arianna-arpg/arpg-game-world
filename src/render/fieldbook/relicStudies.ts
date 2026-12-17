import {study} from './passSeven';
import type {Brush} from './portraitInk';

const iron='#68738a',rim='#afbcd0',ash='#41495e',ice='#a7effc';
function fist(d:Brush){
  const {t,oval,p,cord,gem}=d;
  p(ash,-86,-43,-14,-34,29,-18,22,29,-24,32,-83,48);
  cord(iron,13,-68,-41,-66,45);
  oval(iron,12,0,47,35);
  for(let j=-1;j<3;j++){
    const y=16*j-8;
    cord(rim,14,29,y,48-3*j*j+9*t,y);
  }
  oval(iron,21,27,26,13,-.24);gem(ice,-17,0,15);
}
function visor(d:Brush,saint=false){
  const {t,dark,pair,oval,ring,p,l,hook,gem}=d;
  if(saint){ring(ice,6,0,0,71+4*t);ring(rim,3,0,0,61);pair(()=>gem(ice,0,65,11))}
  oval(iron,-7,0,62,53);oval(dark,20,0,45,42);
  p(rim,11,-43,61,-39,80,-13,70,0,80,13,61,39,11,43,36,0);
  pair(()=>{hook(ice,10,23,10,36,12,57,20);l(ash,5,64,9,58,26)});
  hook(rim,17,25,0,-17,-14,-75,3);
}
function swarm(d:Brush,choir:boolean){
  const {t,bone,at,pair,p,l,hook,fleck,halo}=d;
  for(let j=-1;j<=1;j++){
    const x=(choir?22:-29)+j*j*(choir?-48:52)+18*Math.sin(t+j),y=54*j+5*t;
    hook('#548498',6,2,0,x*.6,y*.9+t*13,x,y);
    at(x,y,.24*j+.12*t,()=>choir?visor(d):fist(d),choir?.42:.48);
  }
  if(choir){
    l('#88abbd',4,15,0,45,15,75,0);
    at(78,0,.14*t,()=>pair(()=>{
      p(bone,-26,0,-31,34,23,30,29,0);
      for(let j=1;j<=3;j++)l(ash,3,-16,j*7,13,7*j);
    }));
  }else{halo(ice,0,0,31);fleck(ice,0,0,9)}
}
function armor(d:Brush,saint:boolean){
  const {t,at,pair,oval,p,cord,hook,gem,halo}=d;
  const h=saint?90:49;
  pair(s=>{
    p(ash,-24,11,-27,43,-102,87+s*t*15,-88,50,-128,25+t*s*13,-85,20,-108,0);
    if(saint){
      cord('#406475',11,0,36,13,84,40,90);
      at(40,h,.19*s*t,()=>!d.world&&fist(d),8/17);
    }else at(38+11*t*s,h,-.24,()=>fist(d),.28);
    oval(iron,0,49,32,22);
    hook(rim,13,20,46,-32,56,-58,36);
  });
  p(iron,-81,-35,-12,-55,36,-33,39,31,-12,54,-81,35);
  for(let i=0;i<3;i++)cord(rim,11,-66+i*21,-35,-73+i*18,0,-66+i*21,35);
  halo(ice,3,0,39);gem(ice,-7,0,17);
  if(saint)at(55,0,.07*t,()=>!d.world&&visor(d,true),8/17);
  else{
    at(44,0,.08*t,()=>visor(d),.46);
    at(32+11*t,58,.08*t,()=>{
      cord(ash,7,-119,0,102,0);gem(rim,107,0,38);gem(ice,107,0,24);
    });
    at(18-11*t,-56,.11*t,()=>{
      cord(iron,7,-63,0,43,0);
      p('#487994',36,0,34,-62,-109,-76-12*t,-70,-45,-120,-14);
      gem(ice,4,-34,19);
    });
  }
}
study('gauntlet_swarm','Construct','three empty gauntlets','orbiting blue spark',18,d=>swarm(d,false));
study('helm_choir','Construct','singing helms','three visors and score',23,d=>swarm(d,true));
study('bannered_lance','Construct','riderless lance','pennon and empty cuirass',22,d=>armor(d,false));
study('panoply_saint','Construct','panoply saint','nimbus and paired fists',36,d=>armor(d,true));
study('saint_crown','Part','singing helm','luminous nimbus',15,d=>visor(d,true));
study('saint_hand','Part','saint hand','plated knuckles',13,fist);
