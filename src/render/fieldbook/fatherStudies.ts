import {study} from './passEleven';
import type {Brush} from './portraitInk';
import {footfall,hoofStep,pulseAt,swayAt} from './livingMotion';
import {firelight,shedEmber} from './vigilMotion';
import {carry,links} from './mantles';

const straw='#d5a458',oak='#825431',fur='#99512f',mane='#622f27',ivory='#f9e5bb',iron='#373142',ash='#544451',grave='#5d4c7c',lilac='#bd9bea',clay='#a43c2c',pit='#492331',lava='#ff6c24',sap='#90b452',bark='#4a5836';
function morvhaal(d:Brush){
  const {t,bone,at,pair,e,oval,p,b,l,cord,hook,fleck,gem}=d;
  const phase=d.stride??d.phase;
  const toll=pulseAt(phase,1.82,6),draw=swayAt(phase,.9);
  for(let i=-3;i<=3;i++){
    const fold=swayAt(phase,1.7+.53*i);
    hook(i%2?grave:'#493b60',27,-7,i*16,-79,34*i+12*swayAt(phase,.53*i),
      -144+6*i*i+13*fold,i*26+8*t+22*fold);
  }
  p(grave,-107,0,-59,-68,7,-74,54,-36,67,0,52,44,-3,75,-63,64);
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const curl=step?.lift??pulseAt(d.phase,2.4+s*.63,5);
    const x=50+(step?29*step.reach:s*t*22),y=96+12*curl;
    const elbow=-20+9*s*draw;
    cord(bone,11,-25,41,elbow,92);
    oval(bone,elbow,92,10);
    for(const j of [-1,1])cord(bone,6,elbow+3,92+j*6,x,y+j*4);
    at(x,y,s*t*.3-.32*curl,()=>{
      oval(bone,5,0,12,11);
      for(let i=-1;i<=2;i++)cord(bone,4,11,i*5,25,i*9,34-i*i*3-11*curl,i*8-7-10*curl);
    });
    hook(bone,14,-39,30,-24,84,30,54);
    for(let j=0;j<4;j++){
      const lift=6*swayAt(phase,1.6-j*.35);
      hook(bone,8,-67+j*20,2,-84+j*20,42+lift,-51+j*21,34+lift);
    }
    links(d,-75,30,.55+.11*s*draw,9,.52);
  });
  for(let i=0;i<6;i++)oval(bone,-83+i*16,0,10,7);
  carry(d,'grave_colossus');
  at(41+4*t-9*toll,5*draw,.11*t+.13*draw,()=>{
    pair(()=>{for(let i=0;i<3;i++)hook(i%2?straw:ivory,8,-4,27-i*7,-28,53-i*10,-35-i*11,43-i*11)});
    b(bone,-37,-21,-7,-43,27,-27,43,-13,43,14,23,27,1,42,-39,24);
    pair(()=>{e(iron,14,15,12,10,-.34);fleck(lilac,17,14,6+3*toll);hook(bone,6,23,25,40,26,44,16)});
    p(iron,24,0,30,-4,30,4);
    for(let j=-2;j<=2;j++)l(ash,2,35,j*5,41,j*5);
    l(ash,1.7,-13,-12,-2,-7,-6,-2,2,1);
    pair(()=>hook(ivory,5,31,20,35,26,39,23));
    l(straw,6,-12,-31,-17,1,-12,31);gem(lilac,-15,0,11);
  });
}
function uzkharn(d:Brush){
  const {t,bone,glow,at,pair,oval,p,b,l,cord,hook,fleck}=d;
  const phase=d.stride??d.phase;
  const nod=d.stride===undefined?pulseAt(d.phase,3.8,5):swayAt(2*d.stride,1.1);
  pair(s=>{
    const fore=d.stride===undefined?undefined:hoofStep(d.stride,s,true);
    const hind=d.stride===undefined?undefined:hoofStep(d.stride,s,false);
    const x=17+(fore?31*fore.reach:t*s*23),lift=fore?.lift??0;
    const back=hind?21*hind.reach:-16*t*s;
    oval(mane,-51+back,42+11*(hind?.lift??0),38,24,.48-.26*(hind?.lift??0));
    oval(fur,-2+(fore?12*fore.reach:0),71+6*lift,54,33);
    at(x+19,79+10*lift,s*t*.15-.22*lift,()=>{
      oval(fur,5,0,35,29);
      for(let j=-1;j<=1;j++)oval(iron,35,j*13,14,10,-j*.23);
      for(let j=-1;j<=1;j++)hook(bone,6,-14,16*j,-4,16*j,4,16*j-5);
    });
  });
  oval(mane,-18,0,79,77);
  for(let i=-4;i<=4;i++){
    const bristle=swayAt(phase,1.1+.35*i);
    hook(i%2?fur:'#bf7035',23,-14,12*i,-64,19*i,-126+i*i*3+9*bristle,18*i+t*7+12*bristle);
  }
  pair(()=>hook(straw,13,-8,19,-47,38,-96,37));
  carry(d,'herd_colossus');
  // Keep the wear marks, nose and both horns on the same heavy downward nod.
  at(36+7*t+8*nod,4*swayAt(phase,1.4),.08*t+.08*swayAt(phase,.86),()=>{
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
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const close=step?.lift??pulseAt(d.phase,3.6+s*.47,5);
    const x=43+(step?29*step.reach:t*s*16),y=90+12*close;
    cord(pit,40,-19,37,-24,104,x,y+4);
    for(let i=0;i<3;i++){
      const k=-64+26*i,angle=.14*s*swayAt(d.phase??d.stride,1.2-.43*i);
      at(k,54,angle,()=>{
        p(ash,-22,0,-40,49,-1,30,28,57,19,-1);
        hook(lava,6,12,2,14,23,-12,29);
      });
    }
    oval(pit,x,y,28,25);
    for(let j=-1;j<=1;j++)hook(clay,14,x+10,y+5+14*j,x+43,y+15+18*j,x+58-j*j*6-18*close,y-3+j*11-15*close);
  });
  oval(pit,-4,0,83,74);
  const phase=d.phase??d.stride;
  const draft=pulseAt(phase,1.6,4)+.56*pulseAt(phase,4.4,6);
  for(let j=-2;j<=2;j++){
    const {lift,lean,curl}=firelight(d,j*.89);
    hook(j%2?lava:clay,31+7*draft,-51,j*16,-109,31*j+9*curl,
      -144+6*j*j-17*lift-15*draft,j*19+t*13+20*lean);
    if(j%2)shedEmber(d,-118,j*24,j,55,4);
  }
  pair(()=>{
    p(ash,21,11,-40,41,-87,28,-105,11,-44,22);
    l(lava,5,-79,23,-43,24,-18,10);
    links(d,-53,50,-.57,10,.6);
  });
  oval(iron,-34,0,33,24);ring(lava,5,-34,0,23,17);
  for(let i=-1;i<=1;i++)l(glow,4,-45,i*8,-23,i*8);
  halo(lava,-33,0,32+34*draft);
  carry(d,'pyre_colossus');
  at(43+4*t+11*draft,0,t*.13-.09*swayAt(phase,1.5),()=>{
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
  const phase=d.stride??d.phase;
  const lean=swayAt(phase,1.4);
  // Stiff branches catch at each extreme. The straw keeps moving after the wood stops.
  const hitch=phase===undefined?0:Math.tanh(2.4*Math.sin(phase-.42));
  pair(s=>{
    const reach=d.stride===undefined?s*t*21:27*s*hitch;
    const fan=pulseAt(phase,s>0?1.3:4.44,6);
    const x=58+reach,y=99+11*fan;
    for(let i=-2;i<=2;i++){
      const twist=swayAt(phase,1.7+.35*i+s);
      hook(i%2?straw:oak,13,-24,60,-51,89,-98+12*i+11*twist,103+8*i+14*twist);
    }
    cord(oak,14,-35,26,-16,105,x,y);
    for(let j=-1;j<=1;j++){
      hook(straw,7,-29,39+j*6,-17,109+j*9,x,y+j*7);
      hook(straw,9,x-8,y-1+j*4,x+27,y+2+j*18,x+41-j*j*9,y-10+j*(15+13*fan));
    }
    for(const k of [0,7])l(iron,5,x-19+k,y-10,x-19+k,y+9);
  });
  for(let i=-4;i<=4;i++)hook(i%2?oak:straw,20,-17,15*i,-66,18*i,
    -138+3*i*i+12*lean,19*i+12*t+20*swayAt(phase,2+.47*i));
  b(oak,-112,0,-54,-85,19,-67,69,0,20,74,-72,79);
  for(let i=-3;i<=3;i++){
    l(straw,5,-99+5*i*i,i*12,-32,17*i,24,13*i);
    l('#bb7841',6,-29+i*11,-49,-53+12*i,0,-26+i*12,50);
  }
  pair(()=>hook('#86923d',20,-35,17,23,85,69,67));
  carry(d,'carven_colossus');
  at(41+7*lean,4*hitch,t*.11+.17*hitch,()=>{
    for(let i=-2;i<=2;i++)hook(straw,9,-21,i*10,-33,26*i,-62+4*i*i,30*i+t*9);
    for(const i of [-2,2,-1,1,0])oval(i%2?'#c65223':'#e07724',1,i*20,43-Math.abs(i)*7,17,-.17*i);
    pair(()=>{p(pit,-4,41,1,9,20,16);hook(glow,7,9,18,3,23,1,36)});
    l(pit,10,17,-39,34,-24,21,-11,47,-1,20,12,36,23,15,40);
    l(glow,3+2*pulseAt(phase,1.54,4),17,-39,34,-24,21,-11,47,-1,20,12,36,23,15,40);
    hook(bark,16,-29,0,-57,27,-74,-7);
  });
}
function szikkith(d:Brush){
  const {t,at,pair,oval,p,cord,hook,fleck,gem}=d;
  const phase=d.stride??d.phase;
  const bite=pulseAt(phase,1.43,9)+.72*pulseAt(phase,2.55,12);
  pair(s=>{
    for(let i=0;i<6;i++){
      // A wave travels aft on each flank. Adjacent feet stay in order
      // even at full reach, with the opposite side half a turn behind.
      const step=d.stride===undefined?undefined:footfall(d.stride-.94*(5-i),s,0);
      const lift=step?.lift??pulseAt(d.phase,1.4-.42*i+s*.55,8)*.36;
      const x=-99+26*i,y=72+18*Math.sin(i*.65)-13*lift;
      const foot=x*1.5+(step?24*step.reach:13*Math.sin(i+2*t*s));
      cord(bark,9,x,24,foot,y);
      hook(sap,9,foot,y,foot+19,y+32,foot+37-5*i-12*lift,y+38-10*lift);
    }
  });
  for(let j=0;j<6;j++){
    const coil=swayAt(phase,.74*(5-j));
    const x=-109+j*23+4*coil;
    at(x,6*coil,.09*t*(5-j)/5+.06*coil,()=>{
      const w=36+j*8+4*swayAt(phase,.74*(5-j)+1.3);
      p(bark,-32,0,-23,-w,14,-w+7,31,0,14,w-7,-23,w);
      pair(()=>{
        p('#81a751',-29,0,-40,w,-13,w*.84,14,w*.69,8,11);
        hook(sap,9,-12,11,-21,w*.6,-27,w*.74);
      });
      gem('#d6cf69',-17,0,14);
    });
  }
  carry(d,'chitin_colossus');
  at(41+7*bite,0,.12*t,()=>{
    oval('#3c4f36',3,0,40,51);
    pair(s=>{
      const feel=swayAt(phase,s*1.3+.7);
      hook(sap,6,18,31,67,96+12*feel,109-11*feel,65+19*s*t+26*feel);
      const jaw=(bend:number)=>{
        hook(ivory,19,37,28,98,42+11*bend,95,4+10*bend);
        for(let i=0;i<3;i++)hook(bark,8,51+i*10,34,57+i*10,31,54+i*9,22);
      };
      if(phase===undefined)jaw(t);
      else at(37,28,.2-.24*bite+.032*swayAt(phase,1.43),()=>{
        d.c.translate(-37,-28);
        jaw(0);
      });
      p(sap,-35,3,-53,36,-7,48,15,22,32,8);
      for(const [x,y,r] of [[24,18,10],[14,34,7],[1,41,5]])fleck('#fcba40',x,y,r);
    });
    p(bark,-32,0,-11,-17,28,0,-11,17);
  });
}
function rrakhan(d:Brush){
  const {t,bone,glow,at,pair,e,oval,p,l,cord,hook,fleck}=d;
  const phase=d.stride??d.phase;
  const sniff=pulseAt(d.phase,2.05,8)+.66*pulseAt(d.phase,3.28,11);
  hook(mane,25,-73,1,-151,14+29*swayAt(phase,.67),-135-21*swayAt(phase,2),-69+t*17+28*swayAt(phase,1.75));
  pair(s=>{
    const paw=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const hind=d.stride===undefined?undefined:footfall(d.stride,s,1,.72);
    const x=66+(paw?34*paw.reach:t*s*28),y=79-16*(paw?.lift??0);
    const kick=hind?27*hind.reach:-17*s*t,hock=59-13*(hind?.lift??0);
    cord(mane,19,-56,34,-105+kick,hock-1);
    oval(fur,-57+kick,44,44,21,.37);oval(mane,-101+kick,hock,21,14,.34);
    cord(fur,30,-33,35,-19,95,x,y+1);
    for(let i=0;i<3;i++)hook(mane,14,-31+i*20,69,-71+16*i,114,-79+19*i+13*s*swayAt(phase,i*.33),101);
    oval(mane,x,y,23,24);
    for(let j=-1;j<=1;j++)hook(bone,9,x+10,y+11*j,x+28,y+2+14*j,x+42-j*j*8,y-8+14*j);
  });
  oval(fur,-22,0,83,74);
  for(let j=0;j<7;j++)hook(j%2?mane:'#cc7c43',26,39-19*j,11,-11-17*j,-33,-32-18*j,-15+t*10+15*swayAt(phase,.43*j));
  l('#4b2931',11,-64,34,-1,-25);
  for(let j=0;j<7;j++)hook(bone,10,-66+11*j,37-11*j,-59+11*j,53-11*j,-42+11*j,47-11*j);
  carry(d,'gnoll_colossus');
  at(53+8*t+11*sniff,7*swayAt(phase,1.2),.17*t-.12*sniff,()=>{
    oval(fur,0,0,49,45);
    pair(s=>{
      const ear=-.81+.58*pulseAt(phase,3.6+.43*s,11);
      oval(mane,-15,43,26,17,ear);e('#c58c62',-16,44,18,9,ear);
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
