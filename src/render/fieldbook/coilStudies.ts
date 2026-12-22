import {pulseAt,swayAt} from './livingMotion';
import {study} from './passSeven';
import type {Brush} from './portraitInk';

const leaves=['#86ad54','#4c947e','#94bd4f','#58aa89','#507d71','#54a7ac','#399377'];
const scale='#284c47',pearl='#c0ffce',iron='#70757f';
function coil(d:Brush,n:number,i:number,end:boolean){
  const {t,gold,pair,tint,oval,hook,gem}=d;
  const col=leaves[n],w=n===0?35:n===4?59:45;
  // The trail already follows the actor. Only scales and the rattle move here.
  const ridge=pulseAt(d.phase,i*.71,4);
  // Links point along +X at the preceding link. Cover the opening where
  // the tail tapers faster than its spacing, without enlarging its plates.
  if(d.phase!==undefined&&i>1)d.cord(col,w*.87,34,0,Math.min(142,55+i*15),0);
  if(end){
    hook(col,55,1,0,-61,-7,-100,22+t*24+9*swayAt(d.phase,i*.72));
    if(n===6)for(let j=0;j<3;j++)oval(gold,-43-23*j,j*j*(3+4*t+5*swayAt(d.phase,j*.73)),17,24-4*j);
  }
  oval(col,0,0,68,w);
  pair(()=>{
    hook(n===4?iron:scale,15,-35,.76*w,6,.72*w+9*ridge,19,0);
    if(n===6||i%2===0)hook(tint(col),9,-1,0,-7,22,-41,20);
  });
  if(n===4)gem(iron,0,0,38);
  if(n===6)gem(gold,-6,0,18+6*ridge);
}
function cobra(d:Brush,n:number){
  const {t,bone,gold,glow,at,pair,layer,oval,ring,p,b,l,cord,hook,fleck,gem,halo}=d;
  const col=leaves[n],queen=n===6;
  const motion=d.stride??d.phase,lean=swayAt(motion,.94),flare=pulseAt(motion,2.7,3);
  cord(col,n===0?42:56,-73,10*lean,5,0);
  if(n>=3&&n!==4)ring(scale,18,-34,0,59,54,.2,-2.5,2.51);
  if(queen||n===5)pair(s=>{
    hook(n===5?'#93e2e0':col,17,-6,31,-22,131,-126,77+s*t*23+13*lean);
    hook(n===5?col:gold,12,7,47,-9,134,-91-14*lean,108-12*flare);
  });
  if(n===1||n===3||queen){
    cord(col,17,-22,7,14,56,40,73);
    at(36,78,.1*t+.15*lean,()=>{
      cord('#986337',7,-111,0,66,0);
      if(n===3){ring(gold,6,73,0,19);halo(pearl,74,0,39+17*flare);fleck(pearl,74,0,12+6*flare)}
      else for(let j=-1;j<=1;j++)hook(gold,9,54,0,76,30*j,103,18*j);
    });
    if(n===1)cord(col,11,0,-17,0,-54);
    if(n===1)for(let j=0;j<4;j++)ring(bone,3,0,-53,34+7*flare,8+j*4,j*.3-.45+.25*lean);
  }
  if(n===4){
    cord(iron,25,-5,25,11,57,43,67);
    at(39,66,.25*t-.17*lean,()=>{cord('#8a7356',9,-46,0,28,0);p(iron,13,-11,43,-21,62,0,43,19,13,12);gem(gold,38,0,10)});
    cord(iron,17,-12,-12,3,-55);
    layer('board',()=>at(-6*lean,-9*flare,.12*lean,()=>{p(iron,-33,-57,6,-92,52,-86,81,-64,31,-49);l(gold,6,-16,-61,38,-76,65,-66)}));
  }
  if(n!==0)pair(()=>{
    const h=(queen?93:n===2?71+16*t:n===4?39:57)+flare*(queen||n===2?18:7);
    b(n===4?iron:col,-69,14,-43,h,15,h+7,66,19,-4,0);
    for(let j=-1;j<=2;j++)hook(n===4?bone:scale,6,22,16,j*21,h-20,j*18-18,h-5);
    if(n===3||queen||n===5)ring(queen?gold:pearl,5,-9,h-19,14+5*flare,10);
  });
  layer('head',()=>at(4*flare,7*lean,.12*lean,()=>{
    b(col,-54,0,-2,-38,31,-37,79,-12,79,13,32,36,-14,36);
    pair(()=>{
      oval(scale,33,20,12,8,-.28);fleck(n===5?pearl:glow,38,19,6);
      hook(bone,n===0?9:12,63,10,84,23,90,12+t*6);
      if(queen)hook(gold,13,25,14,7,48,-52,29);
    });
    gem(n===4?iron:scale,11,0,27);
  }));
  if(n===0){
    const tip=motion===undefined?126+t*14:80+53*(pulseAt(motion,1,12)+pulseAt(motion,2.23,16));
    pair(s=>l('#ca6986',3,70,15*s*lean,tip-17,16*s*lean,tip,11+20*s*lean));
  }
  if(n===2){fleck('#c5fa61',87+t*15,14*lean,11+5*flare);halo(pearl,94,14*lean,19+9*flare)}
  if(n===5){
    const y=-32+24*lean;
    hook(col,7,21,-33,92,-89,115,y);halo(pearl,114,y,27+13*flare);fleck(pearl,114,y,12+5*flare);
  }
}

study('marsh_adder','Beast','marsh adder','forked tongue',12,d=>cobra(d,0),(d,i,end)=>coil(d,0,i,end));
study('bog_strider','Beast','reed scout','net and trident',16,d=>cobra(d,1),(d,i,end)=>coil(d,1,i,end));
study('hooded_spitter','Beast','venom cobra','flaring hood',17,d=>cobra(d,2),(d,i,end)=>coil(d,2,i,end));
study('fang_priest','Beast','fang priest','luminous staff',19,d=>cobra(d,3),(d,i,end)=>coil(d,3,i,end));
study('constrictor_knight','Beast','constrictor','iron scales and shield',24,d=>cobra(d,4),(d,i,end)=>coil(d,4,i,end));
study('siren_adder','Beast','reed siren','veil and lure',19,d=>cobra(d,5),(d,i,end)=>coil(d,5,i,end));
study('coil_matriarch','Beast','matriarch','ocellated hood and rattle',37,d=>cobra(d,6),(d,i,end)=>coil(d,6,i,end));
