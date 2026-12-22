import {study} from './passSeven';
import {pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';

const iron='#68738a',rim='#afbcd0',ash='#41495e',ice='#a7effc';
function fist(d:Brush,flex=d.t,haunted=false){
  const {oval,p,cord,gem}=d;
  p(ash,-86,-43,-14,-34,29,-18,22,29,-24,32,-83,48);
  cord(iron,13,-68,-41,-66,45);
  if(haunted){
    // An empty cuff with a cold inner rim, visible even at rest.
    d.e('#1b2238',-83,2,13,44);
    d.ring(rim,4,-83,2,13,44);
    d.ring(ice,4,-82,2,8,32,0,-1.4,1.4);
  }
  oval(iron,12,0,47,35);
  for(let j=-1;j<3;j++){
    const y=16*j-8;
    cord(rim,14,29,y,48-3*j*j+9*flex,y);
  }
  oval(iron,21,27,26,13,-.24);gem(ice,-17,0,15);
}
function visor(d:Brush,saint=false){
  const {t,dark,pair,oval,ring,p,l,hook,gem}=d;
  if(saint){
    ring(ice,6,0,0,71+4*t);ring(rim,3,0,0,61);
    d.at(0,0,d.phase??0,()=>pair(()=>gem(ice,0,65+5*swayAt(d.phase),11+4*pulseAt(d.phase))));
  }
  oval(iron,-7,0,62,53);oval(dark,20,0,45,42);
  p(rim,11,-43,61,-39,80,-13,70,0,80,13,61,39,11,43,36,0);
  pair(()=>{hook(ice,10,23,10,36,12,57,20);l(ash,5,64,9,58,26)});
  hook(rim,17,25,0,-17,-14,-75,3);
}
function gauntlets(d:Brush){
  const {t,phase,at,halo}=d;
  // Each empty cuff stays in its own lane. A short catch and recoil
  // interrupts the drift, offset from the other two hands.
  for(let j=-1;j<=1;j++){
    const center=j===0;
    const x=(center?-29:23)+18*Math.sin(j);
    const wake=phase===undefined?0:phase+(j<0?.35:center?2.82:4.18);
    const catchUp=phase===undefined?0:pulseAt(wake,.32,18);
    const jerk=phase===undefined?0:catchUp-1.05*pulseAt(wake,.77,20);
    const dx=phase===undefined?18*(Math.sin(t+j)-Math.sin(j))
      :6*Math.sin(2*wake)+12*jerk;
    const dy=phase===undefined?5*t
      :9*Math.sin(wake)+3*Math.sin(3*wake+.6)+4*jerk;
    const tilt=phase===undefined?.12*t:.11*Math.sin(wake-.9)+.19*jerk;
    const flex=phase===undefined?t:.4*Math.sin(2*wake-.5)-catchUp;
    at(x+dx,54*j+dy,.24*j+tilt,()=>{
      halo(ice,-78,0,32+19*catchUp);
      fist(d,flex,true);
      halo(ice,-17,0,16+29*catchUp);
    },.48);
  }
}
function choir(d:Brush){
  const {t,phase,bone,at,pair,p,l,hook,fleck,halo}=d;
  for(let j=-1;j<=1;j++){
    const note=phase===undefined?0:pulseAt(phase+j*2*Math.PI/3,0,4);
    const x=22-j*j*48+18*Math.sin(t+j)+13*note;
    const y=54*j+5*t-11*note;
    hook('#548498',6,2,0,x*.6,y*.9+t*13,x,y);
    at(x,y,.24*j+.12*t-.29*note,()=>{
      visor(d);
      if(note>0)halo(ice,44,0,49*note);
    },.42+.08*note);
  }
  l('#88abbd',4,15,0,45,15,75,0);
  at(78,0,.14*t,()=>pair(()=>{
    p(bone,-26,0,-31,34,23,30,29,0);
    for(let j=1;j<=3;j++)l(ash,3,-16,j*7,13,7*j);
  }));
  if(phase!==undefined)fleck(ice,78+12*Math.sin(phase),19*Math.cos(phase),5);
}
function saintHand(d:Brush){
  const close=pulseAt(d.phase,1,2);
  d.at(0,0,.22*swayAt(d.phase,1.5),()=>fist(d,d.t-1.65*close),1,1-.13*close);
}
function armor(d:Brush,saint:boolean){
  const {t,at,pair,oval,p,cord,hook,gem,halo}=d;
  const h=saint?90:49;
  const gust=swayAt(d.phase,.85);
  pair(s=>{
    p(ash,-24,11,-27,43,-102,87+s*t*15+(saint?14*gust:0),-88,50,-128,25+t*s*13+(saint?18*swayAt(d.phase,1.6):0),-85,20,-108,0);
    if(saint){
      cord('#406475',11,0,36,13,84,40,90);
      at(40,h,.19*s*t,()=>!d.world&&saintHand(d),8/17);
    }else at(38+11*t*s,h,-.24,()=>fist(d),.28);
    oval(iron,0,49,32,22);
    hook(rim,13,20,46,-32,56,-58,36);
  });
  p(iron,-81,-35,-12,-55,36,-33,39,31,-12,54,-81,35);
  for(let i=0;i<3;i++){
    const glow=saint?pulseAt(d.phase,2.6-i*.65):0;
    cord(rim,11,-66+i*21,-35,-73+i*18-8*glow,0,-66+i*21,35);
    if(glow)halo(ice,-60+i*20,0,28*glow);
  }
  const prayer=saint?pulseAt(d.phase,.55):0;
  halo(ice,3,0,39+23*prayer);gem(ice,-7,0,17+8*prayer);
  if(saint)at(55,0,.07*t,()=>!d.world&&visor(d,true),8/17);
  else{
    at(44+6*gust,0,.08*t+.19*gust,()=>visor(d),.46);
    at(32+11*t,58,.08*t-.12*gust,()=>{
      cord(ash,7,-119,0,102,0);gem(rim,107,0,38);gem(ice,107,0,24);
    });
    at(18-11*t,-56,.11*t,()=>{
      cord(iron,7,-63,0,43,0);
      const tip=21*swayAt(d.phase,2.2);
      p('#487994',36,0,34,-62,-109,-76-12*t+tip,-70,-45+12*gust,-120,-14+tip);
      gem(ice,4,-34+5*gust,19,.21*gust);
    });
  }
}
study('gauntlet_swarm','Construct','three empty gauntlets','hollow cuffs drifting and twitching independently',18,gauntlets);
study('helm_choir','Construct','singing helms','three visors and score',23,choir);
study('bannered_lance','Construct','riderless lance','pennon and empty cuirass',22,d=>armor(d,false));
study('panoply_saint','Construct','panoply saint','nimbus and paired fists',17,d=>armor(d,true));
study('saint_crown','Part','singing helm','luminous nimbus',9,d=>visor(d,true));
study('saint_hand','Part','saint hand','plated knuckles',10,saintHand);
