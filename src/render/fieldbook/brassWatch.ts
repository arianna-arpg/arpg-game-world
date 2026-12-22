import {study} from './passTwentyOne';
import type {Brush} from './portraitInk';

const verdigris='#377872',deep='#25454b',brass='#cd8d43',edge='#ffe293',arc='#7deedb';
function custodian(d:Brush){
  const {t,phase,pair,at,p,ring,l,gem,oval,cord,halo,fleck}=d;
  pair(s=>{
    const x=40+s*13*t;
    cord(deep,20,-30,11,-69+13*s*t,52);
    oval(verdigris,-69+13*s*t,52,22,13);
    cord(verdigris,15,-13,29,-8,77,x,74);
    oval(brass,-20,63,26,23);
    ring(edge,4,-20,63,18);oval(deep,-20,63,10);
    fleck(arc,-20,63,6);
    if(s===1)at(x,74,-.12*t,()=>{
      cord('#714734',8,-42,0,26,0);
      at(29,0,phase===undefined?.44*t:-phase/2,()=>{
        for(let j=0;j<6;j++)at(0,0,j*1.047,()=>p(brass,13,-7,30,-6,29,7,12,7));
        oval(brass,0,0,21);oval(deep,0,0,16);fleck(arc,0,0,9);
      });
    });
    else {oval(brass,x,74,15,14);gem(deep,x,74,11,phase??0)}
  });
  p(deep,-89,-28,-63,-46,45,-42,70,0,44,42,-63,46,-89,28);
  p(verdigris,-82,-26,-48,-31,23,-37,34,0,25,37,-52,32,-82,25);
  at(-32,0,phase===undefined?.35*t:phase/2,()=>{
    for(let j=0;j<10;j++)at(0,0,j*.628,()=>p(brass,28,-6,39,-6,39,6,27,6));
    ring(brass,9,0,0,27);ring(edge,3,0,0,23);
    l(brass,5,-21,0,21,0);l(brass,5,0,-21,0,21);oval(deep,0,0,12);
  });
  p(brass,14,-39,52,-32,81,0,52,32,14,39,33,0);
  oval(deep,48,0,24);ring(edge,3,48,0,23);
  halo(arc,50,0,28+6*t);fleck(arc,51,0,13+2*t);
}
study('awakened_custodian','Unrusted','walking dynamo','a brass drive wheel behind a green lens and toothed arm',23,custodian);
