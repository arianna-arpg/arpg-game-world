import {study} from './passEleven';
import type {Brush} from './portraitInk';
import {carry,links} from './mantles';

const straw='#d5a458',oak='#825431',fur='#99512f',mane='#622f27',ivory='#f9e5bb',iron='#373142',ash='#544451',grave='#5d4c7c',lilac='#bd9bea',clay='#a43c2c',pit='#492331',lava='#ff6c24',sap='#90b452',bark='#4a5836';
function morvhaal(d:Brush){
  const {t,bone,at,pair,e,oval,p,b,l,cord,hook,fleck,gem}=d;
  for(let i=-3;i<=3;i++)hook(i%2?grave:'#493b60',27,-7,i*16,-79,34*i,-144+6*i*i,i*26+8*t);
  p(grave,-107,0,-59,-68,7,-74,54,-36,67,0,52,44,-3,75,-63,64);
  pair(s=>{
    const x=50+s*t*22;
    cord(bone,11,-25,41,-20,92);
    oval(bone,-20,92,10);
    for(const j of [-1,1])cord(bone,6,-17,92+j*6,x,96+j*4);
    at(x,96,s*t*.3,()=>{
      oval(bone,5,0,12,11);
      for(let i=-1;i<=2;i++)cord(bone,4,11,i*5,25,i*9,34-i*i*3,i*8-7);
    });
    hook(bone,14,-39,30,-24,84,30,54);
    for(let j=0;j<4;j++)hook(bone,8,-67+j*20,2,-84+j*20,42,-51+j*21,34);
    links(d,-75,30,.55,9,.52);
  });
  for(let i=0;i<6;i++)oval(bone,-83+i*16,0,10,7);
  carry(d,'grave_colossus');
  at(41+4*t,0,.11*t,()=>{
    pair(()=>{for(let i=0;i<3;i++)hook(i%2?straw:ivory,8,-4,27-i*7,-28,53-i*10,-35-i*11,43-i*11)});
    b(bone,-37,-21,-7,-43,27,-27,43,-13,43,14,23,27,1,42,-39,24);
    pair(()=>{e(iron,14,15,12,10,-.34);fleck(lilac,17,14,6);hook(bone,6,23,25,40,26,44,16)});
    p(iron,24,0,30,-4,30,4);
    for(let j=-2;j<=2;j++)l(ash,2,35,j*5,41,j*5);
    l(ash,1.7,-13,-12,-2,-7,-6,-2,2,1);
    pair(()=>hook(ivory,5,31,20,35,26,39,23));
    l(straw,6,-12,-31,-17,1,-12,31);gem(lilac,-15,0,11);
  });
}
function uzkharn(d:Brush){
  const {t,bone,glow,at,pair,oval,p,b,l,cord,hook,fleck}=d;
  pair(s=>{
    const x=17+t*s*23;
    oval(mane,-51-16*t*s,42,38,24,.48);
    oval(fur,-2,71,54,33);
    at(x+19,79,s*t*.15,()=>{
      oval(fur,5,0,35,29);
      for(let j=-1;j<=1;j++)oval(iron,35,j*13,14,10,-j*.23);
      for(let j=-1;j<=1;j++)hook(bone,6,-14,16*j,-4,16*j,4,16*j-5);
    });
  });
  oval(mane,-18,0,79,77);
  for(let i=-4;i<=4;i++)hook(i%2?fur:'#bf7035',23,-14,12*i,-64,19*i,-126+i*i*3,18*i+t*7);
  pair(()=>hook(straw,13,-8,19,-47,38,-96,37));
  carry(d,'herd_colossus');
  at(36+7*t,0,.08*t,()=>{
    oval(fur,13,0,52,46);
    pair(()=>{
      // A great curling horn and the worn growth bands behind its point.
      cord(straw,23,-5,29,12,65,-24,70,-40,42,-23,32);
      hook(ivory,11,-22,31,-8,30,-12,49);
      for(const [x,y,a] of [[3,48,-.21],[-14,65,.95],[-33,57,-.51]])at(x,y,a,()=>l(oak,3,-9,-4,7,5));
      p(mane,17,13,50,24,28,32);fleck(glow,32,22,5);
      hook(ivory,11,59,17,80,40,44,47);
    });
    b('#bf8050',15,-13,63,-24,75,0,61,24,13,14);
    oval(iron,61,0,10,16);p('#fae3aa',-37,0,-9,-12,27,0,-9,12);p(clay,-20,0,-9,-8,13,0,-9,8);
  });
}
function mazghor(d:Brush){
  const {t,glow,at,pair,oval,ring,p,b,l,cord,hook,gem,halo}=d;
  pair(s=>{
    const x=43+t*s*16;
    cord(pit,40,-19,37,-24,104,x,94);
    for(let i=0;i<3;i++){
      const k=-64+26*i;
      p(ash,k-22,54,k-40,103,k-1,84,k+28,111,k+19,53);
      hook(lava,6,k+12,56,k+14,77,k-12,83);
    }
    oval(pit,x,90,28,25);
    for(let j=-1;j<=1;j++)hook(clay,14,x+10,95+14*j,x+43,105+18*j,x+58-j*j*6,87+j*11);
  });
  oval(pit,-4,0,83,74);
  for(let j=-2;j<=2;j++)hook(j%2?lava:clay,31,-51,j*16,-109,31*j,-144+6*j*j,j*19+t*13);
  pair(()=>{
    p(ash,21,11,-40,41,-87,28,-105,11,-44,22);
    l(lava,5,-79,23,-43,24,-18,10);
    links(d,-53,50,-.57,10,.6);
  });
  oval(iron,-34,0,33,24);ring(lava,5,-34,0,23,17);
  for(let i=-1;i<=1;i++)l(glow,4,-45,i*8,-23,i*8);
  halo(lava,-33,0,32);
  carry(d,'pyre_colossus');
  at(43+4*t,0,t*.13,()=>{
    pair(()=>{
      p(clay,-16,17,5,57,47,72,69,43,43,60,24,38,27,13);
      hook(straw,11,38,60,61,67,73,35);
      hook(clay,14,-21,12,-71,47,-83,27);
      p('#78353b',-36,1,-13,38,26,46,12,20,44,11,32,0);
      hook(glow,8,37,10,28,22,9,24);
    });
    p(iron,-21,0,10,-14,58,0,11,14);
    l(lava,4,-18,0,4,4,9,-5,37,0);
    b(pit,22,-31,53,-24,69,0,50,27,24,31,44,0);
    pair(()=>{
      hook(lava,10,21,24,39,35,62,14);
      hook(ivory,7,43,21,64,28,70,11);
      p(glow,27,13,13,17,19,24);
      l(lava,3,-11,26,-6,34,7,39);
    });
    gem(lava,49,0,11);
  });
}
function wickerwane(d:Brush){
  const {t,glow,at,pair,oval,p,b,l,cord,hook}=d;
  pair(s=>{
    const x=58+s*t*21;
    for(let i=-2;i<=2;i++)hook(i%2?straw:oak,13,-24,60,-51,89,-98+12*i,103+8*i);
    cord(oak,14,-35,26,-16,105,x,99);
    for(let j=-1;j<=1;j++){
      hook(straw,7,-29,39+j*6,-17,109+j*9,x,99+j*7);
      hook(straw,9,x-8,98+j*4,x+27,101+j*18,x+41-j*j*9,89+j*15);
    }
    for(const k of [0,7])l(iron,5,x-19+k,89,x-19+k,108);
  });
  for(let i=-4;i<=4;i++)hook(i%2?oak:straw,20,-17,15*i,-66,18*i,-138+3*i*i,19*i+12*t);
  b(oak,-112,0,-54,-85,19,-67,69,0,20,74,-72,79);
  for(let i=-3;i<=3;i++){
    l(straw,5,-99+5*i*i,i*12,-32,17*i,24,13*i);
    l('#bb7841',6,-29+i*11,-49,-53+12*i,0,-26+i*12,50);
  }
  pair(()=>hook('#86923d',20,-35,17,23,85,69,67));
  carry(d,'carven_colossus');
  at(41,0,t*.11,()=>{
    for(let i=-2;i<=2;i++)hook(straw,9,-21,i*10,-33,26*i,-62+4*i*i,30*i+t*9);
    for(const i of [-2,2,-1,1,0])oval(i%2?'#c65223':'#e07724',1,i*20,43-Math.abs(i)*7,17,-.17*i);
    pair(()=>{p(pit,-4,41,1,9,20,16);hook(glow,7,9,18,3,23,1,36)});
    l(pit,10,17,-39,34,-24,21,-11,47,-1,20,12,36,23,15,40);
    l(glow,3,17,-39,34,-24,21,-11,47,-1,20,12,36,23,15,40);
    hook(bark,16,-29,0,-57,27,-74,-7);
  });
}
function szikkith(d:Brush){
  const {t,at,pair,oval,p,cord,hook,fleck,gem}=d;
  pair(s=>{
    for(let i=0;i<6;i++){
      const x=-99+26*i,y=72+18*Math.sin(i*.65),foot=x*1.5+13*Math.sin(i+2*t*s);
      cord(bark,9,x,24,foot,y);hook(sap,9,foot,y,foot+19,y+32,foot+37-5*i,y+38);
    }
  });
  for(let j=0;j<6;j++){
    const x=-109+j*23;
    at(x,0,.09*t*(5-j)/5,()=>{
      const w=36+j*8;
      p(bark,-32,0,-23,-w,14,-w+7,31,0,14,w-7,-23,w);
      pair(()=>{
        p('#81a751',-29,0,-40,w,-13,w*.84,14,w*.69,8,11);
        hook(sap,9,-12,11,-21,w*.6,-27,w*.74);
      });
      gem('#d6cf69',-17,0,14);
    });
  }
  carry(d,'chitin_colossus');
  at(41,0,.12*t,()=>{
    oval('#3c4f36',3,0,40,51);
    pair(s=>{
      hook(sap,6,18,31,67,96,109,65+19*s*t);
      hook(ivory,19,37,28,98,42+11*t,95,4+10*t);
      for(let i=0;i<3;i++)hook(bark,8,51+i*10,34,57+i*10,31,54+i*9,22);
      p(sap,-35,3,-53,36,-7,48,15,22,32,8);
      for(const [x,y,r] of [[24,18,10],[14,34,7],[1,41,5]])fleck('#fcba40',x,y,r);
    });
    p(bark,-32,0,-11,-17,28,0,-11,17);
  });
}
function rrakhan(d:Brush){
  const {t,bone,glow,at,pair,e,oval,p,l,cord,hook,fleck}=d;
  hook(mane,25,-73,1,-151,14,-135,-69+t*17);
  pair(s=>{
    const x=66+t*s*28;
    cord(mane,19,-56,34,-105-17*s*t,58);
    oval(fur,-57-17*s*t,44,44,21,.37);oval(mane,-101-17*s*t,59,21,14,.34);
    cord(fur,30,-33,35,-19,95,x,80);
    for(let i=0;i<3;i++)hook(mane,14,-31+i*20,69,-71+16*i,114,-79+19*i,101);
    oval(mane,x,79,23,24);
    for(let j=-1;j<=1;j++)hook(bone,9,x+10,79+11*j,x+28,81+14*j,x+42-j*j*8,71+14*j);
  });
  oval(fur,-22,0,83,74);
  for(let j=0;j<7;j++)hook(j%2?mane:'#cc7c43',26,39-19*j,11,-11-17*j,-33,-32-18*j,-15+t*10);
  l('#4b2931',11,-64,34,-1,-25);
  for(let j=0;j<7;j++)hook(bone,10,-66+11*j,37-11*j,-59+11*j,53-11*j,-42+11*j,47-11*j);
  carry(d,'gnoll_colossus');
  at(53+8*t,0,.17*t,()=>{
    oval(fur,0,0,49,45);
    pair(()=>{
      oval(mane,-15,43,26,17,-.81);e('#c58c62',-16,44,18,9,-.81);
      hook(straw,24,-4,19,-22,37,-46,28);
      p(mane,2,6,35,20,12,31);fleck(glow,21,19,5);
      oval(mane,43,13,22,12);hook(bone,7,52,19,68,27,72,12);
    });
    oval(iron,64,0,13,15);
    for(let j=-1;j<2;j++)l('#e4bf8a',3,-13,6+j*7,2,16+j*7);
  });
}
study('grave_colossus','Upright','walking barrow','funeral shroud and iron cradle',88,morvhaal);
study('herd_colossus','Beast','mountain ram','ringed horn and bone yoke',94,uzkharn);
study('pyre_colossus','Upright','furnace giant','swept horns and barred furnace',94,mazghor);
study('carven_colossus','Upright','wicker effigy','tithe light and stake fingers',86,wickerwane);
study('chitin_colossus','Arthropod','walking hive','six keel plates and wing organ',92,szikkith);
study('gnoll_colossus','Beast','scarred alpha','trophies and loping paws',87,rrakhan);
