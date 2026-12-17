import {study} from './passTwentyOne';
import type {Brush} from './portraitInk';
import {coat,hand,hood} from './tollRoad';

const oak='#704131',ochre='#bb884b',steel='#b1bbc1',soot='#423135';
function boar(d:Brush){
  const {t,pair,at,cord,b,oval,p,e,hook,fleck,bone,dark}=d;
  cord(oak,6,-74,0,-139,-13,-111,31+11*t,-101,12+12*t);
  pair(s=>{
    for(const x of [-59,21])oval(soot,x+10*s*t,48,21,14);
  });
  b('#8b5538',-107,-12,-87,-52,22,-64,75,-42,60,40,-12,64,-91,47);
  pair(()=>{
    for(let j=0;j<4;j++){
      const x=16-22*j;
      hook('#bb7948',11,x,12,x-31,28,x-38,39);
      hook('#57362e',15,x+12,8,x-8,19,x-16,42);
    }
  });
  for(let j=0;j<6;j++)hook(j%2?'#643d32':'#a77142',13,32-18*j,0,8-18*j,8,-16-18*j,0);
  at(54+8*t,0,.09*t,()=>{
    b('#905538',-46,-30,3,-43,57,-19,58,20,4,41,-43,28);
    pair(()=>{
      p('#603530',0,21,-42,43,-20,5);p('#bd7664',-9,21,-32,36,-18,16);
      hook(bone,13,39,14,79,45+9*t,47,68);
      fleck(dark,18,22,6);
    });
    oval('#c88670',54,0,16,21);pair(()=>e(soot,60,9,5,4));
  });
}
function shiv(d:Brush){
  const {t,pair,p,hook}=d;
  coat(d,'#88653c');
  pair(s=>{
    const x=31+17*s*t;
    hand(d,'#846440',x,56);
    p('#6c5335',17,32,-31,17,-97,43+t*12*s,-69,0);
    hook(steel,12,x+4,56,76,63,99+8*s*t,44);
  });
  hood(d,'#b59250',32,0,.96);
}
function ganger(d:Brush){
  const {t,pair,at,oval,l,cord}=d;
  coat(d,'#73503e',1.35);
  pair(s=>{
    hand(d,'#91604a',41+8*s*t,73,28);
    oval('#805742',0,53,33,22);
    for(let i=-1;i<=1;i++)l(ochre,4,2+i*9,64,-4+i*9,37);
  });
  at(-56,0,-.08*t,()=>{
    cord(oak,17,0,-104,0,104);
    pair(()=>{l(ochre,18,0,87,0,99);l('#45342a',6,1,67,1,71)});
  });
  hood(d,'#79523b',29,0,1.12);
}
function captain(d:Brush){
  const {t,pair,p,hook,cord,oval,l,gold,at}=d;
  pair(()=>{p('#684133',20,0,-13,55,-112,64+t*11,-88,0);hook(ochre,7,4,31,-70,25,-108,58)});
  coat(d,'#9b6a3a');
  pair(s=>{
    const x=39+11*s*t;
    hand(d,ochre,x,66,19);
    if(s<0){
      cord(oak,7,x-43,66,x+11,66);hook(steel,15,x,66,x+61,79,x+82,45);
    }else at(x,66,.23*t,()=>{
      cord(oak,6,0,0,17,0);oval(gold,40,0,6);
      p(ochre,10,-6,28,-13,36,-21,36,21,26,13,10,8);
      l(gold,5,34,-16,34,16);
    });
  });
  hood(d,ochre,26);
  pair(()=>l('#f0c36f',4,-14,3,-7,26,6,31));
}
study('sounder_boar','Wild','sounder boar','ridged bristles, turned tusks and a curled tail',24,boar);
study('gutter_shiv','Bandit','dock thief','a split coat and two short slivers of steel',17,shiv);
study('press_ganger','Bandit','press ganger','broad leather shoulders and a crosswise cudgel',24,ganger);
study('crimp_captain','Bandit','crimp captain','gold braid, muster bell and curved cutlass',22,captain);
