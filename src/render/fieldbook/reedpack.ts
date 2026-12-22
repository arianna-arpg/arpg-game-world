import {hoofPose} from './herdMotion';
import {footfall,pulseAt,swayAt} from './livingMotion';
import {study} from './passSixteen';
import type {Brush} from './portraitInk';
import {muzzle,paws} from './meadowFur';

const oat='#c4ae81',rush='#9a895f',wheat='#f2d493',umber='#784332',red='#ad5237',clay='#d37b4c',hoof='#502e31';
function coursing(d:Brush,alpha=false){
  const {t,dark,bone,gold,at,pair,oval,p,b,cord,hook,fleck}=d;
  const col=alpha?wheat:oat,base=alpha?'#ab7f52':rush;
  const flick=swayAt(d.phase??d.stride,1.32);
  if(alpha){
    hook(base,9,-60,0,-155,52*t,-137,-46+27*flick);
    pair(s=>{
      const fore=d.stride===undefined?undefined:footfall(d.stride,s,0);
      const rear=d.stride===undefined?undefined:footfall(d.stride,s,1,.35);
      const rest=d.phase===undefined?s*t:0;
      const u=48+21*(fore?.reach??rest),v=63-17*(fore?.lift??0);
      cord(base,22,-9,18,2,68,u,v);
      oval(col,u,v,24,17,.13);
      for(let j=-1;j<=1;j++)hook(bone,8,u+12,v+8*j,u+26,v+1+10*j,u+36,v-4+j*9);
      const x=-73+19*(rear?.reach??-rest),y=74-14*(rear?.lift??0);
      cord(base,14,-42,20,-91,48,x,y);
      oval(col,x,y,14,8);
    });
  }else{
    hook(base,20,-52,0,-126,-10,-163,27*t+20*flick);
    hook(col,11,-107,-1,-129,7,-163,27*t+20*flick);
    paws(d,base,col,d.phase===undefined&&d.stride===undefined?.78:1.08,25);
  }
  b(base,-106,0,-66,-36,19,-39,57,-22,41,29,-36,39,-81,25);
  pair(()=>{
    const h=alpha?57:39;
    for(let j=0;j<4;j++)p(j%2?base:col,25-j*21,4,14-j*22,h-j*3,-28-j*21,h-j*3+9,-7-j*21,12);
    if(!alpha)hook('#f1d292',6,-8,12,-71,11,-117,29);
  });
  p(col,29,0,-15,-17,-92,-3,-52,10,-73,15,-17,19);
  if(alpha){
    for(let j=0;j<3;j++){
      const flare=16+8*pulseAt(d.phase,1.8+j*.54,6);
      p('#e9dfbc',8-21*j,0,-13-21*j,-flare,-35-21*j,0,-13-21*j,flare);
    }
    at(40+9*t,0,.12*t,()=>{
      pair(()=>{
        p(col,2,27,-48,43,-27,3);
        p(col,-33,1,-13,31,17,31,58,22,75,4,43,0);
        p(dark,-9,28,18,10,26,13,21,23);fleck('#ffad53',17,18,4.8);
      });
      b(dark,18,0,35,-19,81,-12,76,12,35,19);
      pair(()=>{for(let j=0;j<3;j++)p(bone,31+13*j,12,39+13*j,12,38+13*j,1+j+7*pulseAt(d.phase,1.25,6))});
    });
  }else at(48+12*t,0,.1*t,()=>{
    muzzle(d,oat,'#e1c59a',gold,false);
    pair(s=>{
      const swing=14*pulseAt(d.phase,2+s*.6,7)+6*swayAt(d.stride,1.1);
      b(base,4,21,-8,46,-52,51+swing,-24,11);hook(oat,8,-11,22,-16,35,-40,44+swing);
    });
  },.9);
}
function gore(d:Brush){
  const {t,dark,bone,at,pair,e,oval,p,b,l,cord,hook,fleck}=d;
  const phase=d.stride??d.phase,tail=t*23+21*swayAt(phase,1.6);
  hook(umber,9,-57,0,-117,-3+12*swayAt(phase,.8),-124,-32+tail);
  hook(red,12,-122,-30+tail,-132,-45+tail,-125,-60+tail+9*swayAt(phase,2.2));
  pair(s=>{
    for(const j of [-1,1]){
      const step=hoofPose(d,s,j,24,13*t*s*j);
      const x=-17+49*j,u=x+17*j+step.reach;
      const y=phase===undefined?51:61-14*step.lift;
      cord(umber,27,x,24,u,y-2);oval(hoof,u,y,15,12);
      l('#a86b51',3,u+5,y-10,u+11,y-2,u+8,y+6);
      oval(red,x,35,28,22,-j*.27);
    }
  });
  b(red,-104,0,-86,-47,-54,-56,-23,-41,27,-61,61,-36,66,25,28,62,-29,44,-70,54,-92,32);
  pair(()=>{
    hook(clay,19,-81,24,-49,42,7,23);
    p(umber,47,9,5,51,-22,36,-53,37,-31,20,-52,17,-25,3);
    hook(red,14,19,27,-7,12,-35,13);
  });
  hook(clay,12,-90,0,-63,-9,-17,0);
  at(47+6*t,0,.11*t,()=>{
    pair(s=>{
      p(umber,-18,12,-46+13*pulseAt(phase,s*.58,7),60,-4,50,17,22);
      hook('#d9af77',23,10,28,9,95,91,75);
      hook('#ffeece',16,24,64,56,95,98,71);
      for(let i=0;i<3;i++)l('#896443',3,3+4*i,42+8*i,22+3*i,39+6*i);
    });
    p(red,-48,0,-21,-33,6,-38,39,-21,60,-16,60,16,39,21,6,38,-21,33);
    pair(()=>{
      p(hoof,-9,26,17,11,33,15,21,25);fleck('#ffc04f',22,17,4);
      hook(clay,9,17,12,-9,6,-27,30);
      hook(bone,8,35,15,53,36,69,19);
    });
    p(clay,-36,0,-8,-10,35,0,-8,10);
    oval('#813b34',48,0,15,21);pair(()=>e(dark,54,10,5,4+3*pulseAt(phase,2.8)));
  });
}
study('fen_hound','Beast','reed coursing hound','folded ears and trailing locks',14,d=>coursing(d));
study('alpha_stalker','Beast','pack alpha','saw jaws and ivory back plates',20,d=>coursing(d,true));
study('wilds_behemoth','Beast','Gorehorn','massive cloven feet and flared horns',69,gore);
