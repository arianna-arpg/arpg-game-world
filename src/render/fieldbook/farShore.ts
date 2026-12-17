import {study} from './passTwenty';
import type {Brush} from './portraitInk';
import {veil} from './barrowSpirits';

const sky='#a2e0f1',deep='#314057',water='#588ea6',foam='#e1fffa';
function mote(d:Brush){
  const {t,at,pair,halo,hook,e,ring}=d;
  halo(sky,4,0,80);
  pair(()=>hook(sky,10,0,25,-54,43,-96,14+11*t));
  at(9,0,-.78+t*.22,()=>{
    ring(sky,6,0,0,43,74);
    e(foam,0,0,32+5*t);ring(foam,4,0,0,43,74,0,.9,2.5);
  });
}
function spring(d:Brush){
  const {t,at,halo,ring,e,hook,p}=d;
  e('#252c41',-3,0,81,89,0,4);
  for(let i=0;i<10;i++)at(0,0,i*.628,()=>{
    p(deep,63,-18,80,-23,92,-7,84,24,65,17);p(water,62,-19,85,-19,79,-9,65,7);
  });
  ring(sky,5,0,0,64,67);halo(water,0,0,80);
  for(let j=0;j<3;j++)at(0,0,j*2.094+.41*t,()=>{
    hook(water,22,41,5,59,44,-27,63);
    hook(sky,9,38,8,52,51,-24,58);
    halo(sky,41,-1,28);e(foam,41,-1,8);
  });
  // Two souls have already escaped the rim. Their trails start in the current.
  for(const s of [-1,1]){
    const x=(s<0?-111:-84)-11*t,y=s*(57+10*t);
    hook(water,12,-35,s*33,-84,s*15,x,y);
    hook(sky,5,-32,s*32,-81,s*16,x,y);
    halo(sky,x,y,26);e(foam,x,y,s<0?9:6);
  }
  at(4+t*14,1,.21*t,()=>mote(d),.45);
}
function warden(d:Brush){
  const {t,layer,pair,p,hook,cord,at,ring,e,halo,gold}=d;
  pair(s=>{
    p(deep,12,5,29,47,-27,56,-114,65+9*s*t,-78,32,-134,11+8*t);
    hook(water,15,9,29,-46,51,-124,57+15*s*t);
    hook('#8293a0',8,9,46,-47,51,-92,31+15*s*t);
    cord('#526479',12,3,33,-19,69,44+9*t*s,76);
    hook(sky,5,9,39,45,57,57,34);
  });
  ring(sky,5,0,0,48,70,-.3,.65,5.73);
  at(44-9*t,-76,.05+.12*t,()=>{
    cord('#886149',8,-156,0,58,0);e('#95b4ba',0,0,9,11);
    p(water,44,0,58,-14,94,-6,86,6,56,13);
    hook(sky,5,49,1,70,-1,91,-4);
  });
  layer('head',()=>veil(d,28,1.05,'#485976'));
  layer('board',()=>at(44+9*t,81,.15*t,()=>{
    e(deep,0,0,32,26,0,4);ring(gold,5,0,0,30,25);
    halo(sky,0,0,23);e(foam,0,0,8);
    ring(sky,3,0,0,19,13,-.95);
  }));
}
study('soul_wellspring','Riverbound','soul font','three spirits rising around a stone lip',23,spring);
study('soul_mote','Riverbound','untethered spark','twin trails thread a single pale loop',7,mote);
study('farshore_warden','Riverbound','keeper of the crossing','a ferryman oar and the coin of passage',27,warden);
