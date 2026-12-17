import {study} from './passTwentyOne';
import type {Brush} from './portraitInk';

const sage='#7b9e86',iron='#374f50',light='#c4dbad',brass='#cda864';
function ember(d:Brush){
  const {t,at,pair,p,hook,halo,oval,cord,fleck}=d;
  pair(s=>{
    for(let i=0;i<2;i++){
      const x=i?77+14*s*t:-64;
      cord('#4c3640',10,-16,28,x*.53,70,x,63);
      if(i)for(let j=0;j<2;j++)hook('#ffbd57',5,x,63+5*j,x+20,61+j*9,x+25,55+8*j);
    }
  });
  p('#49343b',-94,-22,-33,-56,15,-46,76,-29,81,15,29,53,-55,46);
  for(const [x,y,r] of [[-48,-24,18],[-39,18,13],[-10,6,15]])at(x,y,.11*t,()=>{
    oval('#261f30',0,0,r+6);hook('#f2641d',r*2,-4,0,-45,0,-63-r*t,-16*t);
    halo('#ff7a20',-4,0,41);fleck('#ffda60',0,0,r*.8);
  });
  pair(()=>{halo('#ff640f',52,15,21);fleck('#ffce57',54,15,8)});
}
function tick(d:Brush){
  const {t,pair,cord,hook,oval,b,l,fleck,gem}=d;
  pair(s=>{
    for(let j=-1;j<=1;j++){
      const x=56*j+t*s*11,y=73-6*j;
      cord(iron,11,j*24,6,x,y);oval(sage,x,y,10);
      hook(light,8,x,y,x-8+j*18,92,x-11+j*27,104);
    }
  });
  oval(iron,49,0,37,29);pair(()=>fleck('#d7fbdf',69,17,8));
  b(sage,-100,0,-63,-46,26,-53,52,0,20,51,-60,46);
  for(let i=-1;i<=1;i++)l(iron,6,i*31-32,-39,i*31-12,-5,i*31-34,37);
  gem(light,-9,0,17);
}
function jar(d:Brush){
  const {t,pair,at,b,p,ring,oval,e,l,gem}=d;
  b('#d1ba89',-107,-40,-46,-73,33,-64,67,0,31,66,-76,71);
  pair(()=>{p(sage,-95,0,-90,49,-71,56,-73,0);l(brass,5,-77,47,-16,57,18,46)});
  oval(iron,28,0,55,66);ring(brass,7,28,0,47,57);
  e('#1c2930',30,0,41,49);
  at(-21-12*t,-14-8*t,-.19-.17*t,()=>{
    oval(sage,0,0,43,56);ring(light,4,0,0,34,44);gem(brass,0,0,21);
  });
  for(const [x,y,a] of [[38,-31,-1],[47,14,.3],[33,50,1.9]])
    at(x+7*t,y,a,()=>tick(d),.21);
}
study('emberling','Smoulder','coal beetle','three flaring vents in a cracked black shell',9,ember);
study('vault_tick','Hollowborn','vault scavenger','green jointed legs and a slotted brass carapace',9,tick);
study('tick_reliquary','Fixture','tick reliquary','three ticks escaping beneath the tilting lid',21,jar);
