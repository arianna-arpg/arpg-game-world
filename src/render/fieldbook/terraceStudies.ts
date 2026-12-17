import {study} from './passTen';
import type {Brush} from './portraitInk';
import {feet} from './snowfieldStudies';
const jade='#47877c',pool='#83bbaa',aqua='#a1eadb',white='#ecf9ef',slate='#395962',chalk='#dfcea4',silt='#b29668',copper='#ac623b',ink='#253942';
function moth(d:Brush){
  const {t,at,pair,e,oval,b,l,hook,fleck}=d;
  pair(s=>{
    hook(chalk,5,38,10,59,59,102,46+t*11*s);
    at(16,13,.23*t,()=>{
      b(chalk,9,2,-32,101,-87,91,-71,43,-77,14);
      b(white,19,-12,60,91,28,113,-49,88,-35,51,-7,-4);
      l('#cbbd99',5,34,78,16,74,-1,86,-16,75,-33,76);
      oval('#bbc7be',2,52,11,9);e(white,4,54,6);
      hook(white,7,-65,62,-75,99,-119,97);
    });
  });
  oval('#bcad83',-17,0,51,14);oval(white,21,0,22,19);pair(()=>fleck(slate,33,12,5));
}
function gull(d:Brush){
  const {t,gold,at,pair,oval,p,b,l,hook,fleck}=d;
  pair(()=>{
    b(white,-34,2,-128,35,-87,4,-98,-6);
    at(5,11,.24*t,()=>{
      for(let j=0;j<4;j++)hook(slate,15,15-j*10,63,-9-j*9,137,-62-j*16,158-j*16);
      b('#c3d2d8',-32,-1,40,-11,41,89,-61,146,-29,78,-55,46);
      hook(white,14,24,0,48,77,-32,114);l(white,6,-16,6,-35,40,-5,82);
    });
  });
  oval(white,-4,0,78,22);oval(white,49,0,26,21);
  p(gold,64,-8,106,-3,91,6,64,9);pair(()=>fleck(ink,58,13,4));
}
function brood(d:Brush,mother:boolean){
  const {t,glow,at,pair,oval,b,l,cord,hook,fleck}=d;
  if(mother){
    pair(s=>{for(const i of [-1,1]){
      const x=53*i;
      cord(jade,11,23*i,20,x,66);hook(pool,10,x,66,x-16,91,x+25*s*t,98);
    }});
  }else{
    hook(pool,22,-35,0,-69,16,-109,t*45);pair(()=>hook(aqua,10,-62,t*4,-112,33,-126,37+t*32));
  }
  pair(()=>{
    for(let j=0;j<3;j++)hook(pool,18,9-j*17,23,-19-j*13,69,-55-j*12,48+t*14);
  });
  oval(jade,-16,0,69,mother?58:39);
  if(mother){
    pair(()=>{for(let i=0;i<3;i++){
      const x=i*24-52,y=26+i%2*11;
      oval('#daeee0',x,y,15+1.4*t);fleck(pool,x+3,y,7);
    }});
    l('#92c5ab',8,-73,0,2,0);
  }
  at(mother?47:30,0,.17*t,()=>{
    b(pool,-39,0,-15,-41,35,-28,53,0,35,28,-15,41);
    pair(()=>{l('#4c9386',6,8,30,-13,32,-19,21);oval(ink,23,18,10,8);fleck(glow,25,17,6)});
    l(slate,4,35,-14,42,0,35,14);pair(()=>hook(chalk,5,33,10,44,16,47,8));
  });
}
function lamprey(d:Brush){
  const {t,at,pair,oval,ring,l,cord,hook}=d;
  const y=43+t*46;
  cord('#4c7989',31,41,0,-11,12,-80,-y,-126,-7,-146,39);
  hook('#6ba3aa',29,-143,29,-158,73,-112,87+21*t);
  pair(()=>hook('#81c0bd',16,21,14,-15,65,-57,51+t*12));
  oval('#466c7a',29,0,52,36);
  for(let i=0;i<5;i++)l(slate,4,-8+10*i,-16,-12+10*i,0,-8+10*i,16);
  at(66,0,.18*t,()=>{
    oval('#af7873',0,0,34,42);oval('#39212e',3,0,27,34);
    for(let j=0;j<13;j++)at(3,0,j*.483,()=>hook(chalk,7,28,0,18,3,14+t*4,2));
    ring('#a35d66',4,2,0,9+t*3);
  });
}
function snail(d:Brush){
  const {t,pair,oval,b,l,cord,fleck,gem}=d;
  b('#7db6b1',-109,3,3,-41,65,-26,93,0,65,26,3,41,-75,32+t*14);
  pair(s=>{
    const x=91+12*s*t;
    cord(pool,8,57,12,x,44);oval(aqua,x,44,9);fleck(ink,x+4,46,5);
  });
  oval('#c0dfd6',-14,0,62,52);
  l('#60848c',9,17,40,-45,56,-75,2,-54,-44,12,-54,42,-3,2,29,-46,22,-40,-16,-12,-22,0,1,-18,5);
  for(const [x,y,a,r] of [[-42,-40,.78,37],[-8,-50,1.49,28],[-59,31,-.77,28],[-70,-8,.12,37]]){
    gem('#7cabca',x,y,r,a);gem('#e8faff',x,y,.57*r,a);
  }
  fleck('#f5fae3',-17,5,6+2*t);
}
function minnow(d:Brush){
  const {t,glow,at,pair,e,oval,b,l,hook,fleck}=d;
  at(-41,0,.56*t,()=>pair(()=>{b(jade,12,1,-71,-7,-92,56,-18,19);hook(aqua,8,-23,3,-38,6,-76,39)}));
  pair(()=>hook(jade,12,26,24,1,48,-46,46));
  b(pool,-81,0,-5,-43,53,-30,86,0,53,30,-5,43);
  for(let i=0;i<3;i++)l('#375b64',8,-16+i*20,-24,-35+i*21,0,-16+i*20,24);
  pair(()=>{oval(ink,52,19,11);fleck(glow,55,18,7)});e(aqua,72,0,7,9);
}
function cinder(d:Brush){
  const {t,at,pair,oval,p,b,l,hook,fleck,halo}=d;
  feet(d,'#7e4b37',57,38,13,26,true);
  at(-51,0,.47*t,()=>{hook('#473339',32,0,0,-52,18,-87,3);hook(copper,14,-43,6,-78,23,-100,-11)});
  oval('#5c423c',-7,0,68,32);
  pair(()=>{
    for(let j=0;j<4;j++)hook(j%2?'#864739':'#442f33',18,33-j*15,17,1-j*12,49,-32-j*10,28);
    hook('#df7940',9,28,14,7,31,-41,16);
  });
  at(46,0,t*.17,()=>{
    pair(()=>{
      p('#543b37',10,12,-19,68,-22,24,-7,3);
      hook('#b56b50',13,1,21,-11,31,-17,60);
    });
    b('#775142',-18,0,-5,-29,31,-24,76,0,31,24,-5,29);
    pair(()=>{l('#3e3037',11,3,21,33,8);fleck('#ff9e3a',19,16,6);halo('#fb5712',17,15,15)});
    oval('#40292e',65,0,7,9);
  });
}
function bladder(d:Brush){
  const {t,at,e,oval,ring,hook,halo}=d;
  for(let j=0;j<9;j++)at(0,0,.698*j,()=>{
    hook('#93633b',13,37,0,84,-32,101+10*Math.sin(j*3),17+6*t);
    hook(silt,7,53,0,79,-5,81,24);
  });
  const k=1+.13*t;
  at(0,0,0,()=>{
    oval('#aa7146',0,0,67,64);oval('#de9045',-6,-7,55,53);
    for(let j=0;j<6;j++)at(0,0,j*1.047,()=>hook('#f1bc74',12,13,0,57,-13,49,38));
    oval(copper,7,-2,23);ring(chalk,6,7,-2,17);e('#653633',7,-2,11+5*t);
    halo('#ffb137',-14,0,54);
  },k);
}
function geyser(d:Brush){
  const {t,at,pair,oval,ring,p,b,l,hook,fleck,gem,halo}=d;
  // Travertine shelves girdle the rear. The opening faces forward and
  // heaves up out of the vent, with twin hinged fang plates on its rim.
  oval(slate,-17,0,81,82);
  pair(s=>{
    for(let j=0;j<5;j++){
      const x=-66+22*j,y=46+22*Math.sin(j*.8);
      b(j%2?jade:pool,x+26,y-34,x+24,y+7,x-24,y+39+s*6*t,x-13,y-16);
      hook('#b3e0cb',11,x+18,y-9,x-15,y+28,x-45,y+25);
    }
    for(let j=0;j<3;j++)gem(j%2?chalk:pool,-75+j*17,19+j*18,39-j*3,-.39-j*.18);
    for(let j=0;j<2;j++)hook('#addec9',8,-25,33+j*12,-138,89,-118-j*17,13+t*28);
  });
  oval('#548f89',3,0,72,79);
  pair(()=>{for(let j=0;j<3;j++)hook('#a8ddc8',9,-46+j*10,13,-32+j*9,42,-43+j*13,52)});
  pair(()=>{
    oval(slate,5,58,18,13,-.28);fleck('#ffcc7b',9,58,9);
    l(aqua,4,-23,48,-11,65,6,70);
  });
  at(51+12*t,0,0,()=>{
    oval('#9ddbc6',0,0,56,63);ring('#d4f5da',6,0,0,49,57);
    at(0,0,0,()=>{
      b('#233641',-56,-15,-13,-63,39,-41,52,0,39,41,-13,63,-56,15);
      for(let q=0;q<3;q++)ring(['#41858a','#459fa1','#82e5ce'][q],5,-2+q*3,0,29-q*9,33-q*10,.21*t,-1.8+q*2,3.5+q*2);
      pair(()=>{
        p(chalk,-42,16,-25,38,3,49,-11,21,-17,32,-27,12,-31,24);
        for(let j=0;j<3;j++)hook(white,9,9+12*j,43-j*8,10+11*j,29-j*9,4+12*j,24-j*7);
      });
      halo(aqua,5,0,24+9*t);
    },1,.81+.17*t);
  });
}
function crone(d:Brush){
  const {t,pair,ring,p,b,l,cord,hook,fleck}=d;
  const kelp='#547e71',veil='#78afa0';
  for(let j=-3;j<=3;j++)hook(j%2?kelp:slate,21,6,9*j,-67,18*j+13*t,-123+j*j*5,23*j+33*t);
  pair(s=>{
    cord(kelp,14,0,25,1,74,54+s*19*t,65);
    for(let j=-1;j<=1;j++)hook(chalk,5,49+19*s*t,65+j*5,82+s*12*t,57+j*14,88+14*s*t,72+12*j);
    hook(ink,11,-15,11,-74,67,-82,53);
    hook(veil,11,-1,28,-38,109,-112,74+t*s*17);
  });
  ring('#a6c6bb',14,5,0,41,62,-.24);
  p(kelp,32,33,-22,27,-63,0,-21,-40,38,-18);
  b(ink,11,-33,46,-19,54,4,35,26,7,25,-9,0);
  pair(()=>{hook(veil,11,46,19,26,42,-36,16);fleck('#b3f0c8',25,12,5);l('#8dada1',2,33,20,42,13)});
  hook(chalk,8,28,0,50,2,52,12);
  ring(aqua,4,5,0,41,62,-.24,-1.4,1.05);
}
study('spring_moth','Winged','spring moth','ivory eyespots and swallow tails',8,moth);
study('scald_gull','Winged','spring gull','bright mantle and ink tips',14,gull);
study('brood_matron','Beast','brood wader','paired banks of eggs',33,d=>brood(d,true));
study('scald_spawn','Beast','fresh hatchling','fin fringe and forked tail',10,d=>brood(d,false));
study('vent_lamprey','Beast','vent lamprey','coiled body and rasp disc',17,lamprey);
study('prism_snail','Beast','prism snail','spiral of crystal spires',21,snail);
study('kettle_minnow','Beast','runoff fish','banded flank and split fin',8,minnow);
study('cinder_jackal','Beast','char scavenger','flame mane and coal snout',21,cinder);
study('kettle_bladder','Fixture','rooted polyp','amber pressure bladder',21,bladder);
study('geysermaw','Mass','vent dweller','swirling throat and hinged teeth',70,geyser);
study('cistern_crone','Upright','scalded naiad','cowl and ring of suspended water',25,crone);
