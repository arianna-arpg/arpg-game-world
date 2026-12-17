import {study} from './passTwentyOne';
import type {Brush} from './portraitInk';

const frost='#d3f0ef',sky='#8abcdb',blue='#5476a1',slate='#313f60',light='#baf9ff';
function splinter(d:Brush,x:number,y:number,a:number,n:number,w:number){
  const {at,p,l}=d;
  at(x,y,a,()=>{
    p(blue,-6,0,15,-w,n,0,13,w);
    p(sky,-6,0,15,-w,n,0,21,1);l(frost,4,12,-w*.6,n-8,0);
  });
}
function shardling(d:Brush){
  const {t,pair,oval,p,halo,fleck,hook}=d;
  pair(s=>{
    for(const j of [-1,1]){
      const x=j*(54+11*t*s),y=60+j*7;
      p(sky,j*19,8,x-j*13,y-6,x+j*11,y,j*31,10);
      hook(frost,16,x,y-5,x+j*11,y+16,x+j*23,97+7*t*j);
    }
  });
  p(blue,-85,0,-35,-39,31,-36,61,0,27,41,-34,38);
  splinter(d,23,0,Math.PI,111,31);
  oval(slate,48,0,31);halo(light,54,0,39);fleck(light,57,0,14);
}
function prism(d:Brush){
  const {t,pair,p,l,halo,gem,at}=d;
  at(0,0,.11*t,()=>{
    p(slate,-84,0,-44,-73,39,-74,87,0,39,75,-44,73);
    pair(()=>{
      p(blue,-73,0,-36,62,35,62,63,0);
      p(sky,-35,62,3,0,34,61);
      l(frost,4,-84,0,-44,74,39,74,87,0);
      splinter(d,1,52,.71-.15*t,58,12);
    });
    gem(slate,0,0,59);gem(light,0,0,32);halo(light,1,0,34+10*t);
  });
}
function gravity(d:Brush){
  const {t,pair,at,p,halo,e,ring,l,cord}=d;
  pair(s=>{
    const x=45+15*t*s;
    p(slate,-84,13,-32,18,-37,50,-79,63,-93,44);
    cord(blue,22,-8,26,6,75,x,82);
    p(slate,-56,40,-40,88,4,96,26,65,11,38);
    p('#7589a5',-49,48,-36,78,9,85,2,49);
    at(x,81,-.12*t*s,()=>{
      p('#586d8c',-24,-19,15,-23,37,-10,29,18,-14,23);
      l(sky,4,10,-19,1,21);
      for(let i=-1;i<=1;i++)splinter(d,22,10*i,.21*i,22,6);
    });
  });
  p(slate,-66,-52,46,-56,73,0,44,54,-67,52);
  p('#536b8b',-55,-43,31,-44,46,0,32,45,-56,36);
  ring(frost,4,-11,0,47,31,.37+t*.4);
  e('#181932',-9,0,27);ring(sky,4,-9,0,28);
  pair(()=>splinter(d,24,17,.17,50,12));
  halo(light,46,0,19);l(light,6,45,-12,48,14);
}
function star(d:Brush){
  const {t,at,oval,halo,p,e,ring}=d;
  oval(slate,-6,0,77,78);
  for(let i=0;i<6;i++)at(0,0,i*1.047+.08*t,()=>{
    p('#66749a',31,-29,62,-36,86,-17,82,12,33,31);
    splinter(d,37,0,.05*t,74+7*t,23);
  });
  ring(blue,6,0,0,47);halo(light,0,0,70);
  at(1,0,.26*t,()=>{
    for(let j=0;j<4;j++)at(0,0,j*1.571,()=>p(frost,0,-17,46,0,0,17));
  });
  e('#ffffff',0,0,15+5*t);
}
study('starfall_shardling','Starfall','crystal walker','four bent limbs around an icy shell',15,shardling);
study('starfall_prism','Starfall','celestial prism','an open hexagonal frame with twin splinters',20,prism);
study('gravity_warden','Starfall','gravity golem','a dark orbit set between stone fists',32,gravity);
study('fallen_star','Starfall','living meteorite','six rays erupt from a dark impact crust',32,star);
