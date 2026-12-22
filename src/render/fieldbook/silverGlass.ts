import {study} from './passTwentyOne';
import {pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';

const pearl='#edf1ef',metal='#718ca8',night='#343655',shine='#bfeaff';
function porcelain(d:Brush,x:number,size:number){
  const {t,at,b,p,pair,e,l}=d;
  const glance=swayAt(d.phase,1.42);
  at(x,6*glance,-.09*t+.19*glance,()=>{
    b(pearl,-37,-12,-9,-38,29,-23,44,0,28,24,-8,39,-34,14);
    p('#91a4ba',-24,3,1,-6,32,4,16,24,-10,30);
    pair(()=>{e(night,14,14,9,5,-.37);l(shine,2,9,15,18,13)});
    l(night,3,-28,-10,-7,1,-13,8,4,18);
    if(d.phase!==undefined){
      const k=pulseAt(d.phase,1.24,5);
      d.halo(shine,-9,4,9+21*k);
    }
  },size);
}
function husk(d:Brush){
  const {t,pair,p,ring,e,hook,cord,l}=d;
  e(night,-6,0,55,83,0,4);e(metal,-4,0,47,73);ring(shine,4,-5,0,50,76);
  pair(s=>{
    p(shine,-10,79,-31,95,3,90,17,71);
    cord(metal,7,-3,59,21,86,48+s*t*13,80);
    hook(pearl,10,43+s*t*13,82,76,78,84,46+s*t*17);
  });
  const sweep=19*swayAt(d.phase,-.7),push=pulseAt(d.phase,2.75,3);
  l('#c1e3ed',9,-29+sweep,-46,-3+sweep,39);l(shine,3,-39+sweep,-32,-18+sweep,32);
  porcelain(d,40+7*t+17*push,1.07+.27*push);
}
function reflection(d:Brush){
  const {t,pair,p,hook,cord,gem,oval}=d;
  pair(s=>{
    const x=52+t*s*18;
    p(night,20,4,-23,57,-89,47,-55,26,-114,4);
    hook(metal,12,12,19,-37,17,-92,48+t*9*s);
    cord('#4c5978',15,12,32,-19,73,x,65);
    const turn=swayAt(d.phase,1.2*s);
    gem(shine,x+21,65,39,-.15+.63*turn);
  });
  oval(night,12,0,52,45);
  pair(()=>hook(metal,7,17,28,-13,25,-47,0));
  porcelain(d,49,.93);
}
study('mirror_husk','Mirrorkin','silver frame','a cracked porcelain face pushing through a mirror',19,husk);
study('mirrorkin_reflection','Mirrorkin','walking reflection','the same fracture above two slivers of glass',20,reflection);
