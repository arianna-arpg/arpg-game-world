import {study} from './passFifteen';
import type {Brush} from './portraitInk';
import {bombard} from './vileClutch';

const flesh='#9c4337',rust='#c46a37',bronze='#bb8144',iron='#605765',silver='#a4a0a2',black='#2f2032',timber='#825135',flame='#ff8f34';
function rack(d:Brush){
  const {t,gold,glow,oval,ring,p,l,hook,fleck,halo}=d;
  p(timber,-66,-51,66,-51,66,51,-66,51);
  p(black,-55,-43,55,-43,55,42,-55,42);
  for(const y of [-47,0,47])l(bronze,7,-61,y,61,y);
  for(const x of [-62,0,62])l(timber,7,x,-45,x,45);
  for(const x of [-30,30])for(const y of [-23,23]){
    ring(bronze,4,x,y,18);
    oval(iron,x,y,15);hook(flame,6,x-13,y+3,x,y-10,x+12,y+7);
    halo(flame,x,y,13+7*Math.sin(x+y+t*2));fleck(glow,x,y,4);
    fleck(gold,x*2,y*2,4);
  }
}
function standard(d:Brush){
  const {t,bone,gold,at,pair,oval,p,b,l,cord,hook,gem}=d;
  pair(s=>{
    const x=31+s*t*17;
    if(s>0)hook(flesh,21,-8,21,-42,56,-105,28+15*t);
    cord(rust,21,-18,19,-26,59,x,67);
    oval(iron,-14,47,26,23);
    hook(bronze,8,8,43,-17,25,-38,48);
    if(s<0)at(x,67,.14*t,()=>{
      cord(timber,7,-143,0,46,0);
      p('#79312a',-125,0,-130,63,-83,48,-49,68+10*t,-63,43,-17,54,-27,0);
      p(rust,-125,4,-123,52,-79,38,-31,45,-36,3);
      l(gold,5,-111,0,-111,46);gem(black,-76,21,23);gem(flame,-76,21,10);gem(silver,52,0,20);
    });
    else at(x,67,.28*t,()=>{
      l(bronze,9,12,-19,12,18);
      p(iron,15,0,38,-12,89,-7,108,-23,95,3,69,13,29,11);
      hook(silver,7,31,10,91,18,108,-23);
    });
    oval(flesh,x,66,13,11);
  });
  b('#844534',-97,0,-37,-43,33,-32,42,6,1,44,-54,41);
  for(let j=0;j<3;j++)p(iron,-57+j*18,0,-40+j*18,-31,-28+j*18,0,-40+j*18,31);
  at(33,0,.14*t,()=>{
    pair(()=>{
      hook(bronze,24,-7,27,-68,43,-32,78);hook(bone,14,-42,62,-25,85,12,62);
    });
    p(iron,-45,0,-14,-33,21,-34,55,-13,55,13,21,34,-14,33);
    pair(()=>{
      p(black,10,23,32,21,44,6,14,9);
      hook(flame,7,17,18,30,16,36,7);
      hook(bone,8,40,23,57,23,66,9);
    });
    p(bronze,-37,0,-6,-9,40,0,-6,9);
  });
}
function master(d:Brush){
  const {t,bone,glow,at,pair,oval,p,l,cord,hook,fleck,gem}=d;
  oval(flesh,-10,0,64,59);
  pair(s=>{
    p(iron,-57,6,-26,53,-4,58,37,32,18,0);
    l(bronze,7,-37,26,-17,52,17,34);
    cord(rust,24,-5,19,-14,69,47+s*t*18,67);
    oval(iron,-16,54,29,25,.1);hook(bronze,9,1,37,-21,30,-44,57);
    if(s>0)at(46+18*t,69,.29*t,()=>{
      cord(timber,9,-77,0,47,0);oval(rust,-1,0,18,14);
      p(iron,38,-29,68,-23,84,-5,78,26,39,31,30,6);
      l(silver,6,44,23,72,19,76,0);gem(bronze,51,0,15);
    });
  });
  at(35,0,.1*t,()=>{
    p(rust,-32,-9,-7,-36,39,-30,63,-13,63,13,37,29,-3,37,-32,16);
    pair(()=>{
      hook(iron,20,-8,20,-23,63,-62,28);
      hook(bone,10,-33,42,-56,42,-64,22);
      p(black,4,28,11,7,41,5,29,22);fleck(glow,26,14,5);
      p('#e39446',-26,21,2,3,32,3,15,10,6,10);
    });
    p(black,37,-8,57,-19,68,0,55,20,37,9);
    for(let j=-2;j<=2;j++)l(flame,4,43,6*j,60-2*j*j,6*j);
    l(iron,6,-8,-28,-20,0,-8,28);
  });
  at(28-13*t,-75,-.16,()=>{
    bombard(d);
    pair(()=>hook(bronze,9,-25,0,7,28,29,16));
    gem(black,-6,0,14);gem(flame,-6,0,9);
  },1.02);
  at(-75,0,Math.PI/2,()=>!d.world&&rack(d),.58);
}
function acolyte(d:Brush){
  const {t,bone,gold,at,pair,e,oval,p,b,l,cord,hook,gem,halo}=d;
  const rot='#5c6542',acid='#c6fb76';
  pair(s=>{
    const x=42+16*s*t;
    p('#514148',17,0,-24,68,-129,84+14*s*t,-78,29,-96,5);
    hook(rot,17,21,13,-40,43,-90,66+13*s*t);
    cord(rot,17,-23,28,-13,58,x,57);
    for(let i=-1;i<=1;i++)hook(bone,6,x,57+4*i,x+21,56+i*11,x+24,57+6*i);
    gem(acid,x+28,55,11,t+s);halo('#90f944',x+28,55,19);
  });
  for(let i=-1;i<=1;i++)at(-28,i*27,-i*.11,()=>{
    const u=-115+26*i*i;
    cord('#758456',20,17,0,u,0);l('#c5c78c',6,-2,-4,u,-4);
    oval(rot,u,0,9,13);e(black,u-2,0,5,10);l(gold,5,u+22,-10,u+22,10);
    halo('#9cae64',u,0,14);
  });
  at(25,0,.08*t,()=>{
    pair(()=>{
      hook(black,22,-15,15,-48,37,1,59);hook(acid,8,-18,45,0,61,26,44);
    });
    p(rot,-56,0,-22,-44,31,-32,29,31,-20,43);
    b(black,-8,0,19,-41,49,-18,56,17,22,36);
    p('#97be59',-23,0,8,-14,18,0,6,14);gem(acid,6,0,10);
    pair(()=>{l(acid,4,23,20,30,7);hook(bone,7,32,22,55,23,61,8)});
  });
}
function hulk(d:Brush){
  const {t,bone,gold,at,pair,e,oval,ring,p,b,l,cord,hook,fleck}=d;
  const hide='#944458',skin='#b85d61';
  b(hide,-110,-9,-66,-61,33,-67,77,-17,66,45,-48,70);
  pair(s=>{
    const x=50+19*t*s;
    cord(hide,34,-28,23,-32,71,x,83);
    oval(skin,x,81,22,27);
    for(let j=-1;j<=1;j++)hook(bone,8,x+11,81+12*j,x+31,82+12*j,x+36,76+12*j);
    p(iron,-4,26,-49,36,-71,67,-39,92,5,81,22,52);
    l(silver,6,-57,63,-32,82,1,72);
    for(let i=0;i<4;i++)ring(i%2?silver:bronze,5,-33+i*16,44+i*10,12,8,-.39);
  });
  at(49+7*t,0,.11*t,()=>{
    pair(()=>hook('#c19375',21,-9,30,15,70,48,56));
    b(skin,-51,0,-9,-57,50,-29,68,0,48,34,-1,50);
    pair(()=>{b(black,-9,31,36,27,47,6,11,11);fleck('#ffbb70',25,18,6)});
    l('#ffc36b',5,-16,0,1,-12,9,0,1,12,-16,0);
    p(hide,33,-9,52,-21,66,-5,60,13,43,11);pair(()=>e(black,51,8,5,3));
  });
  at(-45,0,.04*t,()=>{
    p(timber,-59,-55,49,-55,49,55,-59,55);
    p(black,-48,-43,39,-43,39,44,-48,44);
    p('#78523b',-40,-36,18,-36,30,-14,-40,-14);l(bronze,7,-16,-36,-16,-14);
    l(iron,10,-40,24,25,19);l(silver,4,-38,20,23,15);l(bronze,7,3,7,5,32);
    for(const x of [-51,41])for(const y of [-48,48])fleck(gold,x,y,7);
  });
}
study('grind_bannerman','Upright','grind bannerman','swept ram horns and a torn copper standard',21,standard);
study('ordnance_master','Upright','master of ordnance','shoulder bombard and breakable rack',26,master);
study('shot_rack','Fixture','shot rack','four glowing rounds in a divided tray',15,rack);
study('unmaker_acolyte','Upright','unmaker acolyte','three sermon pipes and a green brand',20,acolyte);
study('hatebound_hulk','Beast','hatebound hulk','chained pauldrons and a plunder platform',30,hulk);
