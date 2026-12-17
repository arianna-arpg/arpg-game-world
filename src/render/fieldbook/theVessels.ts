import {study} from './passEighteen';
import type {Brush} from './portraitInk';
import {prism} from './crystalScore';
import {flare,boltFin} from './breachWinds';

const violet='#50254d',pink='#c65e92',rose='#ff6b82',ice='#b0ecff',sky='#89e6ff';
function unformed(d:Brush){
  const {t,bone,at,e,oval,l,cord,hook,gaze}=d;
  // Loops around negative space, budding extra jaws at different stages.
  for(let j=0;j<5;j++){
    const a=j*1.257+t*.14;
    at(0,0,a,()=>{
      const u=85+j%3*17,v=34+t*15*(j%2?1:-1);
      cord(violet,17,15,17,46,56,u,v,u+11,-9);
      hook(pink,10,u+12,-6,u+14,-48,u-25,-49);
      hook(bone,6,u+12,-6,u+12,-25,u+7,-33);
      if(j%2)gaze(u,v-9,10,pink,true);
      hook(pink,7,57,39,u,61,u+34,28);
    });
  }
  for(const [x,y,r] of [[-45,-21,36],[-35,28,37],[0,41,23],[17,-40,28],[31,3,41]]){
    oval('#7c356d',x,y,r,r*.91);
    l(pink,4,x-r*.8,y,x-r*.56,y-r*.78,x,y-r*.76);
  }
  at(-23,6,.31*t,()=>{
    e('#26152d',0,0,30,23);
    for(let j=0;j<8;j++)at(0,0,j*.785,()=>hook(bone,7,28,2,17,6,14,2),1,.76);
  });
  for(const [x,y,r] of [[-41,-37,16],[-51,29,10],[8,46,12],[15,-42,12],[34,4,31]])gaze(x,y,r,rose,true);
}
const ash='#922341',frost='#45658e',storm='#494487',voidskin='#562041';
// The vessels have wrists, shoulders and a single forward eye. The court
// grows out behind them in the same shapes that mark the lesser spawn.
function vessel(d:Brush,kind:number){
  const {t,bone,pair,oval,ring,p,b,l,cord,hook,fleck,gaze,gem,halo}=d;
  const col=[ash,frost,storm,voidskin][kind],edge=[rose,ice,sky,pink][kind],iris=['#ff653c','#3498e2','#7574ff','#c23770'][kind];
  pair(s=>{
    const x=52+10*t*s,y=[69,77,60,82][kind];
    if(kind===0){
      for(let i=0;i<3;i++)flare(d,-11,15+18*i,-i*.18,1.26-i*.11);
      p(ash,23,9,-41,52,-93,37,-66,19,-111,6,-45,0);
      hook(rose,10,-9,9,-49,29,-85,35);
      halo(rose,x+8,y,35);flare(d,x+14,y+8,-.42,.87);
    }else if(kind===1){
      for(let j=0;j<3;j++)prism(d,j%2?frost:ice,-3-j*19,28,72-10*j,19,-2.71+j*.32);
      prism(d,ice,-39,16,78,20,-1.89);
      prism(d,frost,x-26,y,56,20,1.51);
    }else if(kind===2){
      for(let i=0;i<3;i++)boltFin(d,-14,8+i*13,-i*.43,1.1-i*.09);
      cord(storm,6,3,16,-41,86,-9,108,43,104,70,77+10*s*t);
      l(sky,3,63,86+10*s*t,89,42,72,46,100,0);
      fleck(sky,68,81+10*s*t,8);
    }else{
      b(col,-5,3,-21,72,-91,94,-106,25,-79,43,-39,45,-37,4);
      hook(pink,10,-44,65,-88,80,-107,22);
      for(let j=0;j<5;j++)hook(bone,9,-81+j*15,50,-74+j*15,39,-78+16*j,24-j%2*8);
      hook(pink,7,2,55,-64,120,-122,38+16*t);
    }
    cord(col,kind===2?14:25,7,24,2,y,x,y);
    oval(col,x,y,16,14);
    for(let j=-1;j<=1;j++)hook(edge,7,x+6,y+j*8,x+27,y+10*j,x+35-4*Math.abs(j),y+j*10-9);
    oval(col,2,45,27,23,.52);
    if(kind===1)prism(d,ice,2,52,44,12,-2.46);
    else if(kind===3)for(let j=0;j<3;j++)hook(bone,9,7+j*12,57,15+j*12,71,12+j*12,82);
    else gaze(4,48,11,iris,true);
  });
  if(kind===0){
    b(col,-88,0,-56,-25,13,-41,68,-26,79,0,68,26,13,41,-56,25);
    pair(()=>{
      p('#c54459',15,0,-46,46,-93,49,-68,22,-101,4);
      hook(rose,9,5,7,-25,17,-79,43);
      hook('#ffd684',7,7,4,-43,11,-82,1);
    });
    flare(d,4,0,0,.76);
  }else if(kind===1){
    p(frost,-61,0,-33,-38,18,-45,61,-29,78,0,61,29,18,45,-33,38);
    for(let j=0;j<3;j++){
      const x=-59+24*j;
      p('#618db5',x,-32,x+23,-19,x+35,0,x+23,19,x,32,x-8,0);
      p(ice,x,-32,x+23,-19,x+35,0,x+11,-6);
    }
    pair(()=>hook(ice,12,-3,5,-10,38,-65,61));
  }else if(kind===2){
    b(storm,-92,0,-20,-21,17,-37,66,-24,75,0,66,24,17,37,-20,21);
    pair(()=>hook(sky,5,48,31,-25,31,-91,0));
    boltFin(d,5,0,0,1.18);
  }else{
    b(col,-73,0,-24,-26,9,-39,54,-34,78,0,54,34,9,39,-24,26);
    pair(()=>{
      hook(pink,9,31,32,-18,22,-75,1);
      hook('#8e3864',22,13,8,-24,51,-89,32);
      hook(bone,9,-63,35,-59,23,-44,19);
    });
  }
  pair(()=>{
    if(kind===0)hook('#ffc482',11,48,24,14,58,-78,64);
    if(kind===1)hook(ice,14,14,29,53,54,87,11);
    if(kind===2)gem(edge,-23,13,10,-.28);
    if(kind===3)hook(pink,10,54,25,75,53,103,11+t*8);
  });
  if(kind===3){gaze(-12,0,14,iris);gaze(-42,2,8,iris);}
  if(kind===2)ring(sky,3,39,0,41,49,t*.19);
  gaze(43+4*t,0,26,iris,true);
}
study('breach_unshaped','Breach','unstable rift body','uncoiling hooks and a budding mouth',42,unformed);
study('vessel_ashkarra','Breach','the Rose Pyre','a trailing train of rose fire',48,d=>vessel(d,0));
study('vessel_thulvane','Breach','the Stillness Between','a mantle of jagged ice',51,d=>vessel(d,1));
study('vessel_vexira','Breach','the Arc Across','lightning strung around glass fins',46,d=>vessel(d,2));
study('vessel_nulgrave','Breach','the Hunger Behind the Skin','a second set of jaws around the spine',54,d=>vessel(d,3));
