import {study} from './passFourteen';
import type {Brush} from './portraitInk';
import {cranium,ribs,limbs} from './bladeCourt';
import {conch} from './pelagic';

const sea='#4f8a83',foam='#bfe8db',ink='#1c2433',brine='#344858',light='#8fffea',bronze='#b48551',wine='#73405b',salt='#a2b2ab',wood='#754c34';
function growth(d:Brush,x:number,y:number,k=1){
  const {at,oval,e}=d;
  at(x,y,0,()=>{
    for(const [u,v,r] of [[4,-7,6],[-5,5,7],[8,7,5]]){
      oval('#73b5ab',u,v,r);e(brine,u+1,v,r*.52);
    }
  },k);
}
function train(d:Brush,col:string,count:number){
  const {t,p,shade,hook}=d;
  for(let i=-count;i<=count;i++){
    const y=i*16,x=-122+i*i*6,z=y*1.3+13*Math.sin(t*1.4+i);
    p(i%2?col:shade(col),4,y,-50,y-13,x,z,-60,y+4,-76,y+13,-19,y+8);
    hook(sea,5,-21,y,-73,z-11,x,z);
  }
}
function drowned(d:Brush,officer:boolean){
  const {t,gold,at,pair,oval,ring,p,l,cord,hook,fleck,halo}=d;
  train(d,officer?wine:brine,2);
  pair(s=>{
    const x=s>0?39+20*t:19-11*t;
    cord(officer?brine:sea,17,-27,22,-5,54,x,58);
    oval(sea,-16,39,27,18,.28);oval(salt,x,58,11);
    if(s>0)at(x,58,t*.28,()=>{
      if(officer){
        ring(bronze,4,3,5,16);l(bronze,5,11,-17,11,16);
        p(foam,12,-5,107,1,11,4);
      }else{
        cord(wood,7,-104,0,54,0);
        p('#996542',35,0,58,-12,91,-12,100,-2,92,13,59,10);
        l('#d3a171',3,58,-5,87,-6);
      }
    });
    else for(const i of [-1,1])hook(foam,4,x,57,x+14,59+i*6,x+26,60+i*5);
  });
  oval(brine,-19,0,41,38);
  if(officer){ring(bronze,6,-8,0,32,38);growth(d,-39,-24)}
  else{l(wood,9,-41,-27,-38,25);l(foam,4,-49,-24,-46,24)}
  at(22,0,.1*t,()=>{
    oval(officer?brine:'#4b646a',0,0,34);
    pair(()=>{fleck(light,17,13,5);halo(light,18,12,11)});
    if(officer){
      p(wine,-42,0,-19,-37,7,-46,-6,0,12,37,-17,32);
      hook(foam,9,-8,-25,-53,-36,-63,-77+8*t);
      l(gold,4,-4,-33,-14,-3,-3,31);
    }else{growth(d,-19,-27,.9);l(sea,4,-22,10,-52,18,-82,22+t*9)}
  });
}
function knight(d:Brush){
  const {t,at,pair,layer,oval,p,l,hook,fleck}=d;
  train(d,'#35474e',2);
  limbs(d,s=>[24+15*s*t,55,.18*t],s=>{
    if(s<0){
      layer('board',()=>at(-6,28,.1*t,()=>{
        oval(brine,0,0,52,25);
        oval(sea,1,0,46,19);
        for(let i=-2;i<=2;i++)l(foam,3,26,i*5,-8,i*8,-28,i*6);
        growth(d,13,0,1.17);
      },1+.12*t,1+.16*t));
    }else{
      l(bronze,6,-10,0,19,0);l(bronze,6,14,-14,14,14);
      p(salt,17,-8,59,-7,83,0,53,8,17,8);l(foam,3,25,-3,69,-1);
    }
  });
  pair(()=>{oval(sea,-21,36,28,21);growth(d,-26,36)});
  layer('head',()=>at(21,0,.12*t,()=>{
    oval('#567572',0,0,45,36);
    p(ink,3,-30,29,-18,35,0,26,19,5,30,14,0);
    pair(()=>fleck(light,23,12,5));
    hook(salt,8,8,-30,-6,0,9,33);growth(d,-23,8,.8);
  }));
}
function vicar(d:Brush){
  const {t,gold,at,pair,e,oval,ring,b,l,cord,hook,fleck,gem,halo}=d;
  train(d,brine,2);
  b('#366372',33,0,-2,-49,-59,-46,-87,-8,-63,40,-9,44);
  pair(s=>{
    l(sea,15,-6,29,7,49,48,47);
    hook(foam,7,-7,26,-27,44,-64,24);
    if(s<0)conch(d,57+9*t,52,.86,.16*t);
    else{
      cord(bronze,5,-52,57,62+12*t,55);
      fleck(light,63+12*t,55,9);halo(light,63+12*t,55,20);
    }
  });
  at(19,0,.07*t,()=>{
    oval(brine,-7,0,39,35);
    e(ink,7,0,27,27);ring(sea,6,6,0,26,28);
    for(let j=0;j<5;j++)at(6,0,j*1.257,()=>hook(sea,7,24,0,34,8,40,2+t*6));
    pair(()=>fleck(foam,18,11,5));gem(gold,-29,0,8);
  });
}
function wight(d:Brush){
  const {t,at,pair,ring,p,l,cord,hook}=d;
  train(d,sea,2);ribs(d,-15,4);
  limbs(d,s=>[s<0?11+t*12:42-t*8,53,.19*t],s=>{
    if(s<0)at(2,33,.08*t,()=>{
      cord(sea,7,0,-31,0,0);
      ring(salt,5,-74,0,13);
      cord(salt,8,-61,0,64,0);l(sea,7,-44,-20,-44,20);
      pair(()=>{hook(salt,10,64,0,66,29,42,37);p(salt,31,38,48,20,53,42)});
    });
    else for(let j=0;j<5;j++)ring(j%2?sea:salt,4,j*14,Math.sin(j*.84+t)*9,11,j%2?5:9);
  });
  at(29,0,.13*t,()=>{cranium(d,light,1.08);growth(d,-17,21,.88)});
}
function regent(d:Brush){
  const {t,gold,at,pair,e,oval,ring,p,l,cord,hook,fleck,gem,halo}=d;
  train(d,wine,3);
  pair(s=>{
    const x=37+s*16*t;
    cord(brine,21,-10,22,-22,64,x,62);
    p(sea,-36,4,-94,61,-70,63,-72,85,-47,70,-34,92,-17,67,15,49,24,27);
    for(let i=0;i<3;i++)hook(gold,8,-3,21,-50+i*16,39+i*7,[-94,-72,-34][i],[61,85,92][i]);
    oval(salt,x,62,13);
    if(s>0)at(x,62,-.22*t,()=>{
      cord(bronze,6,-111,0,58,0);
      pair(()=>hook(gold,9,39,0,67,39,83,19));
      gem(light,61,0,14);l(gold,5,68,0,94,0);
    });
    else {ring(foam,3,x+11,64,25);fleck(light,x+11,64,13);halo(light,x+11,64,27)}
  });
  oval(brine,-6,0,48,47);
  at(22,0,.07*t,()=>{
    e(ink,13,0,33);
    pair(()=>{
      fleck(light,28,14,6);halo(light,28,14,14);
      hook(gold,12,-17,4,-16,52,44,28);
      hook(foam,8,-8,31,-37,43,-48,31);
      growth(d,-28,35,.8);
    });
    gem(gold,-16,0,14);gem(light,-16,0,9);
  });
}
function coffer(d:Brush){
  const {t,gold,at,p,l,hook,fleck}=d;
  p('#493532',-81,-40,-55,-60,59,-60,82,-36,82,43,62,54,-64,54,-81,40);
  for(let i=-2;i<=2;i++)fleck(gold,24*i,35,12);
  at(0,-7-9*t,0,()=>{
    p(wood,-80,-34,-62,-51,58,-51,80,-33,80,42,-80,42);
    for(let j=-1;j<=1;j++)l('#aa7950',5,-70,j*21,70,j*21);
    for(const x of [-46,46]){
      l(brine,14,x,-47,x,44);l(sea,6,x-3,-48,x-3,44);
      fleck(bronze,x,30,4);
    }
    p(bronze,-16,23,16,23,16,48,0,56,-16,46);fleck(ink,0,36,6);
    growth(d,-54,-34,1.26);growth(d,36,-16,.91);
  });
  growth(d,63,24,1.04);
  hook(sea,11,67,24,122,38,73,78+t*12);hook(sea,8,-54,-47,-98,-30,-114,-71+9*t);
}
study('drowned_oarsman','Upright','drowned oarsman','broad oar and streaming kelp',18,d=>drowned(d,false));
study('barnacle_knight','Upright','barnacle knight','fluted shell shield and encrusted helm',21,knight);
study('tide_vicar','Spirit','tide vicar','shell blessing and tide ring',18,vicar);
study('sunken_courtier','Upright','sunken duelist','wine mantle and slender rapier',19,d=>drowned(d,true));
study('anchor_wight','Upright','anchor wight','exposed ribs and trailing chain',22,wight);
study('tidebound_regent','Upright','tidebound regent','gilded fin ruff and trident',34,regent);
study('drowned_coffer','Fixture','drowned coffer','salt-stained lid and kelp',17,coffer);
