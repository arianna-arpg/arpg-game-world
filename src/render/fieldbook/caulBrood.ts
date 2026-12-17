import {study} from './passTwenty';
import type {Brush} from './portraitInk';
import {feet,joint,shell,velvet,silk,pulse} from './caulHunters';

function mother(d:Brush){
  const {t,b,oval,pair,hook,at,fleck,e}=d;
  feet(d,4,103);
  pair(()=>{
    hook(shell,29,10,24,32,101,100,75+10*t);
    hook(silk,13,71,78+8*t,119,84+7*t,119,39+9*t);
  });
  b(shell,-126,-4,-44,-74,28,-58,64,-4,13,67,-62,62);
  pair(()=>{
    for(let i=0;i<3;i++){
      const x=-91+i*39,y=26+i%2*12;
      oval('#c27b96',x,y,29,28+t*3,-.27);oval('#efb09e',x+4,y-1,16,14);
    }
    hook(silk,12,-93,11,-29,40,7,7);
  });
  oval(shell,20,0,38,44);
  at(64+5*t,0,0,()=>{
    oval(velvet,0,0,37,34);e(joint,11,0,24,26);
    for(let i=0;i<10;i++)at(11,0,i*.628,()=>hook(silk,7,21,0,13,0,10+3*t,5));
    pair(()=>{fleck(pulse,-15,23,7);hook(velvet,8,-11,22,3,56,45,49+10*t)});
  });
}
function heart(d:Brush){
  const {t,at,oval,hook,b,halo,fleck}=d;
  oval(joint,0,0,84,78);
  for(let i=0;i<7;i++)at(0,0,i*.898,()=>{
    hook(shell,15,60,0,95,31,108,4+7*t);
    b(velvet,88,0,56,-39,5,-16,8,16,61,27);
    hook('#edbac2',7,77,0,54,-4,11,4);
  });
  at(0,0,.09*t,()=>{
    oval('#883a67',0,0,48,43);
    oval('#dc6987',-7,-4,31,29);
    halo(pulse,1,0,40);fleck('#ffdfcb',-2,-2,12);
  },1+.13*t);
  for(let i=0;i<5;i++)at(0,0,i*1.257,()=>hook(silk,10,70,0,59,33,19+7*t,21));
}
function pod(d:Brush){
  const {t,pair,b,oval,hook,l,at,halo}=d;
  oval(shell,-32,0,62,67);
  pair(()=>{
    for(let j=0;j<3;j++)oval(velvet,-72+j*38,j===1?55:41,20,18);
    hook(joint,12,-47,22,-21,59,72,56);
  });
  oval(velvet,6,0,70,43);halo(pulse,53,0,28+11*t);
  pair(()=>at(-52,0,.09*t,()=>{
    b(silk,-19,1,-8,39,58,54,114,30,154,1,100,6,47,-4);
    hook('#d6a4a5',9,0,21,83,33,116,17);
    l('#b57289',3,0,2,56,-2,140,3);
  }));
}
study('chrysalid_broodmother','Caulborn','egg bearer','a clutch of six under the dorsal ribs',34,mother);
study('caul_heart','Caulborn','living anchor','a contracting heart within radial splints',33,heart);
study('birthing_pod','Caulborn','hatching sac','a pearl seam parting above a bed of nodules',23,pod);
