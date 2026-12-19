import {study} from './passEleven';
import type {Brush} from './portraitInk';
const moss='#719e4b',leaf='#acd35c',amber='#e98c28',leather='#6c3e2b',cedar='#ad6935',black='#191823',silk='#393744',flax='#deb570',red='#a82f38',iron='#525064',steel='#99a8b2',pit='#491f32',flame='#ff6824',frost='#85f2cb',violet='#8b74ba',royal='#513e71';
function grask(d:Brush){
  const {t,dark,bone,gold,glow,at,pair,e,oval,ring,p,b,l,cord,hook,fleck,gem,halo}=d;
  pair(s=>{
    const x=28+s*18*t;
    oval(leather,-48-s*t*13,29,26,14,.24);
    cord(moss,17,-6,29,3,68,x,68);
    oval(leather,x,68,13,15);l(gold,4,x-8,55,x-8,81);
    p(red,-9,3,-43,47,-102,59+s*t*13,-92,12);
    p(cedar,12,25,-12,64,-34,59,-35,29);
    hook(gold,7,-35,30,-21,72,8,50);
  });
  // The green charge in the traveling strongbox echoes the siege stores.
  p(leather,-90,-43,-42,-43,-28,-29,-28,29,-42,43,-90,43,-102,0);
  for(let j=-1;j<=1;j++)l(j?gold:iron,9,-91,j*26,-31,j*26);
  l(flax,4,-94,-40,-95,40);gem(frost,-62,0,17);halo(frost,-62,0,23);
  at(23,0,.15*t,()=>{
    pair(()=>{
      b(moss,-16,8,-53,111,-10,79,14,17);
      hook('#d89762',14,-9,28,-26,64,-43,88);
      ring(gold,4,-27,66,8);
    });
    oval(moss,0,0,41,36);
    pair(()=>{
      hook(leaf,17,14,10,-15,30,18,35);
      e(dark,22,20,10,7,-.28);fleck(glow,25,19,5);
      hook(bone,7,38,11,54,17,42,24);
    });
    hook(leaf,15,16,0,40,-2,54,6);
    l(red,11,-19,-27,-22,0,-17,28);
    e(steel,-22,0,12,16);gem(frost,-20,0,10);
  });
  at(28+18*t,68,.21+t*.21,()=>{l(gold,6,4,-12,4,12);hook(steel,16,5,0,66,8,77,-24)});
  at(28-18*t,-68,-.3,()=>{oval(iron,14,0,18);gem(frost,15,0,11)});
}
function hood(d:Brush,col:string,edge:string){
  const {e,b,l}=d;
  b(col,-58,0,-9,-45,33,-32,45,0,33,33,-11,45);
  e(black,14,0,28,28,0,3);
  l(edge,4,16,-27,-17,-25,-22,0,-15,26,16,27);
}
function road(d:Brush,messenger:boolean){
  const {t,bone,gold,at,pair,oval,p,l,cord,hook,fleck,gem}=d;
  const col=messenger?'#a17643':'#742637',w=messenger?31:50;
  pair(s=>{
    const step=messenger?29:13,x=38+t*s*step;
    oval(leather,-42-t*s*step,22,25,12,.28);
    cord(col,19,-9,w-7,-6,w+16,x,w+14);
    oval(leather,x,w+14,12);
    oval(messenger?cedar:iron,-15,w,25,15,.33);
    l(flax,5,-27,w+9,-5,w+14);
  });
  if(messenger){
    hook(red,15,2,23,-43,64,-125,34+t*21);
    p(leather,-73,-26,-16,-34,1,11,-54,31);
    p(cedar,-75,-22,-24,-31,-25,8,-52,27);
    l(flax,8,-24,-27,-49,28);
    at(38-29*t,-45,-.37+.18*t,()=>{
      p(bone,-19,-17,25,-17,25,19,-19,19);l(cedar,3,-18,17,8,0,-17,-16);fleck(red,6,0,7);
    });
    at(38+29*t,45,.23,()=>hook(steel,10,6,0,44,4,59,-14));
  }else{
    p(silk,9,-23,-52,-55,-128,-42,-96,-10,-146,18+t*18,-91,30,-110,62,-16,55,9,15);
    l(flax,5,-34,-37,-78,-48,-109,-43);
    l(leather,16,-55,-46,-32,45);
    for(let j=0;j<6;j++)l(gold,5,-59+j*4,-39+j*14,-43+j*4,-43+j*14);
    at(38-13*t,-64,-.02-.15*t,()=>{
      cord(cedar,6,-74,0,83,0);
      p('#25222f',59,-41,-36,-47,-107,-19+t*14,-51,-4,62,2);
      p(bone,17,-37,-14,-23,19,-9,6,-23);
      l('#826146',3,51,-39,-26,-44,-96,-21+t*14);l(gold,4,56,1,56,-40);gem(gold,82,0,11);
    });
    at(38+13*t,64,.13+.13*t,()=>{
      cord(iron,12,-83,0,93,0);l(steel,4,8,-3,94,-3);
      p(cedar,-9,4,-47,15,-82,21,-85,4);l(gold,6,83,-9,83,7);
    });
  }
  at(messenger?29:24,0,.13*t,()=>{
    hood(d,col,flax);
    if(!messenger){
      hook(red,15,-10,-24,-63,-66,-101,-29+t*22);
      gem(gold,-14,-25,9);
    }
  });
}
function deathMask(d:Brush){
  const {bone,pair,e,p,b,l,fleck}=d;
  b(bone,-36,-17,-9,-37,24,-25,21,-14,42,-12,39,16,24,14,19,30,-17,30,-36,17);
  pair(()=>{e(black,11,12,11,9,-.32);fleck(frost,15,12,5)});
  p(iron,22,0,27,-4,27,4);
  for(let j=-1;j<=1;j++)l(leather,2,32,6*j,38,6*j);
}
function nhal(d:Brush){
  const {t,bone,gold,at,pair,oval,b,cord,hook,gem,halo}=d;
  for(let j=-3;j<=3;j++)hook(j%2?royal:violet,28,16,j*12,-41,j*29,-145+j*j*8,j*25+t*17);
  pair(s=>{
    hook(gold,7,3,31,-51,78,-108,59+s*15*t);
    const x=38+s*18*t;
    cord(bone,9,-17,35,-4,71);
    for(let j=0;j<2;j++)cord(bone,5,-5,69+j*6,x,65+j*6);
    for(let j=-1;j<=1;j++)hook(bone,5,x,68+j*4,x+19,68+j*12,x+28,65+j*9);
    at(-35,39,.63,()=>deathMask(d),.66);
  });
  for(let j=0;j<4;j++)pair(()=>hook(bone,8,-80+15*j,0,-92+15*j,24,-62+j*16,25));
  at(38+18*t,69,.18*t,()=>{
    cord(iron,8,-142,0,62,0);
    pair(()=>hook(gold,8,45,0,79,45,105,7));
    gem(frost,79,0,19);halo(frost,79,0,31);
  });
  at(38-18*t,-68,-t*.42,()=>{
    oval(royal,17,0,23,18);gem(frost,18,0,11);
    for(let j=-1;j<=1;j++)hook(frost,6,17,12*j,-18,33*j,-46,j*19);
  });
  at(24+6*t,0,t*.14,()=>{
    b(royal,-68,0,-11,-56,36,-36,40,0,36,36,-11,56);
    pair(()=>hook(gold,8,12,33,-34,47,-57,0));deathMask(d);
  });
}
function orun(d:Brush){
  const {t,bone,gold,at,pair,e,oval,ring,b,l,cord,hook,fleck}=d;
  oval('#6b3320',-27,0,71,56);
  pair(s=>{
    for(const j of [-1,1]){
      const x=j*58+s*t*j*22;
      cord('#9a552e',32,j*26,31,x,66);
      oval(black,x+j*11,72,18,20);
      l(cedar,4,x+j*12,71,x+j*28,72);
    }
    for(let j=0;j<6;j++)hook(j%2?flax:cedar,19,24-j*11,17,-12-j*15,62,-61-j*12,44-6*j);
    hook(red,17,-8,37,-92,104,-128,71+16*t*s);
  });
  hook(flax,23,-84,0,-117,-17,-125,8+t*14);
  at(43+10*t,0,.14*t,()=>{
    pair(()=>{
      cord('#d9c5a5',17,-4,19,6,71,-57,97,-82,59,-49,51);
      hook(bone,14,-49,51,-13,46,-28,74);
      for(const [x,y,a] of [[-58,81,.63],[-42,83,0],[-22,77,-.57],[-7,61,-1.1]]){
        at(x,y,a,()=>l(leather,3,-2,-8,1,7));
      }
    });
    b('#ab5e35',-47,0,-13,-54,19,-42,72,-17,71,21,13,43,-19,39);
    pair(()=>{hook(bone,17,-6,18,12,21,47,15);hook(leather,12,6,12,18,35,41,24);fleck(black,23,24,6);e(gold,25,23,2.5)});
    hook(bone,20,-36,0,11,-5,55,0);
    oval(leather,60,0,12,16);ring(gold,4,72,0,8);
    l(red,6,-20,-32,-27,0,-20,32);
  });
}
function azrath(d:Brush){
  const {t,bone,gold,glow,at,pair,oval,ring,p,b,cord,hook,gem}=d;
  pair(s=>{
    at(-18,31,.14*t,()=>{
      b(pit,0,-4,31,56,9,109,-66,145,-61,97,-108,99,-85,54,-125,48,-73,10);
      p('#a3322b',7,2,13,78,-53,119,-42,79,-93,81,-66,41,-107,32,-54,13);
      for(let j=0;j<3;j++)hook(flame,8,6,43,-44,29+j*26,-97+j*17,37+j*37);
      hook(iron,16,9,0,46,115,-71,151);
      hook(flax,10,13,68,39,118,17,124);
    });
    const x=61+s*15*t;
    cord('#92262b',24,2,27,14,70,x,78);
    oval(pit,x,76,15);
    for(let j=-1;j<=1;j++)hook(flax,8,x+5,76+j*9,x+33,74+13*j,x+35-j*j*6,65+11*j);
  });
  oval(pit,-10,0,74,52);
  for(let i=-2;i<=2;i++)hook(i%2?red:flame,15,-43,12*i,-98,29*i,-138+5*i*i,13*i+18*t);
  ring(flame,9,-38,0,32);ring(gold,4,-38,0,23,23,0,t,t+5);
  pair(()=>p(flame,-55,17,-21,17,-38,1));
  at(44,0,.16*t,()=>{
    pair(()=>{
      hook(iron,24,-13,21,-46,119,25,99+t*5);
      hook(gold,8,-19,69,-11,103,28,98+t*5);
      hook(flame,17,0,24,27,86,64,63);
      p(red,-37,3,-24,31,26,43,57,13,33,4);
      hook(glow,13,32,9,11,25,-1,18);
    });
    p(pit,-39,0,-8,-12,62,-2,60,4,-8,12);
    for(let j=-1;j<=1;j++)hook(bone,7,43,18*j,54,26*j,72-j*j*5,15*j);
    gem(flame,-7,0,13);
  });
}


function rootcrown(d:Brush){
  const {t,gold,glow,at,pair,oval,p,l,cord,hook,fleck,gem,halo}=d;
  for(let i=-4;i<=4;i++)hook(i%2?'#587442':'#824429',22,0,i*9,-36,23*i,-134+3*i*i,18*i+t*14);
  pair(s=>{
    cord(leather,14,-19,9,-30,59,41+14*s*t,66);
    for(let j=-1;j<=1;j++)hook(flax,5,39+14*s*t,67,55+14*s*t,65+18*j,68+14*s*t,57+14*j);
    hook(leaf,9,2,33,-65,74,-114,36+s*t*23);
    hook('#597035',19,-24,35,-46,66,-76,45);
  });
  at(41+14*t,66,.2*t+.21,()=>{
    cord(leather,8,-139,0,67,0);hook(steel,21,64,3,102,25,12,88);
    l(gold,8,55,-6,57,7);
  });
  at(12,0,.14*t,()=>{
    pair(()=>{
      cord(cedar,11,-24,27,-73,64,-95,41,-81,24);
      for(let i=0;i<3;i++)hook(flax,8,-41-i*19,48,-40-i*25,77,-57-i*31,84-i*4);
      hook(moss,15,-43,55,-25,77,-7,61);
    });
    for(let j of [-2,2,-1,1,0])oval(j%2?'#ce5324':amber,1,j*18,51-Math.abs(j)*8,16,-j*.21);
    pair(()=>{
      p(pit,-6,7,24,12,9,37);hook(glow,9,11,28,8,14,4,12);
      l(pit,9,24,33,38,22,30,13,46,0);
      hook(moss,11,-31,0,-48,45,-62,29);
    });
    gem(glow,-17,0,11);
  });
  halo(amber,60-14*t,-69,21);fleck(glow,60-14*t,-69,9);
}
function tergite(d:Brush,i:number,end:boolean){
  const {t,glow,pair,oval,p,hook,gem}=d;
  pair(s=>{
    hook(leather,11,-8,19,-46,72,-29+s*14*t,93);
    hook(flax,8,21,26,8,73,42+s*12*t,93);
    if(end)hook(amber,18,-9,26,-107,73,-135,9+7*t);
  });
  oval(leather,1,0,67,57);
  pair(()=>{
    p(i%2?cedar:'#c88a32',43,0,43,53,-9,72,-76,49,-48,0);
    hook(flax,10,-45,0,-44,63,-72,50);
  });
  gem(amber,5,0,43);gem(glow,11,0,21);
}
function matriarch(d:Brush){
  const {t,glow,pair,e,oval,p,hook,fleck,gem}=d;
  pair(s=>{
    hook(leather,10,14,32,71,99,149,68+s*t*18);
    fleck(glow,149,68+s*t*18,6);
    hook(amber,23,24,16,108,80+t*18,123,7+t*7);
    hook(flax,9,47,20,76,49,102,10);
    for(let i=0;i<4;i++)hook(amber,19,11-i*17,26,-1-18*i,91,-42-i*22,100-i*12+10*t);
  });
  oval(leather,-9,0,69,66);
  pair(()=>{
    p('#c4842e',-75,3,-66,63,3,78,55,29,29,5);
    for(let i=0;i<3;i++)gem(i%2?flax:amber,-31+26*i,51-i*7,19,-.7);
    for(let j=0;j<3;j++)fleck(black,51-j*7,12+10*j,6);
  });
  gem(amber,-13,0,47);gem(glow,-7,0,23);e(leather,0,1,10,7,.27);
  pair(()=>hook(leather,4,4,3,-13,12,-14,1));
}
function rakh(d:Brush){
  const {t,dark,bone,gold,at,pair,oval,ring,l,cord,hook,fleck}=d;
  cord('#864939',15,-55,0,-119,27,-132,-18+t*17);hook(leather,23,-131,-17+t*17,-143,-38,-100,-59+t*12);
  pair(s=>{
    const x=27+24*s*t;
    cord(cedar,21,-20,15,-32,59,x,84);
    oval(leather,x,84,17,14);
    for(let i=-1;i<=1;i++)hook(bone,6,x+4,83+i*8,x+21,87+i*12,x+27,80+i*10);
    oval(leather,-57-s*17*t,32,24,14,.38);
    hook(red,18,-7,41,-39,93,-93,76+18*t*s);
  });
  oval(cedar,-15,0,61,49);
  for(let i=-4;i<=4;i++)hook(i%2?leather:flax,19,3,8*i,-47,16*i,-103+3*i*i,13*i+7*t);
  ring('#dca856',5,-3,0,65,58);
  for(let j=-3;j<=3;j++)at(-3,0,3.14+j*.42,()=>{l(leather,5,47,0,71,0);oval(bone,70,0,8,6)});
  at(31+t*6,0,.18*t,()=>{
    pair(()=>{
      oval(cedar,-7,36,21,13,-.98);oval(leather,-7,37,13,7,-.98);
      hook(flax,23,13,17,-4,43,-30,36);
    });
    oval(cedar,4,0,34,35);
    pair(()=>{
      l(red,6,-6,10,13,25,7,30);fleck(dark,21,17,6);
      oval(leather,42,10+t*3,22,11,.18);
      hook(bone,6,35,6+4*t,47,1,48,9);
    });
    oval(black,62,0,9,16);ring(gold,4,-5,47,8);
  });
}

study('odyssey_goblin','Upright','war chest keeper','quartz strongbox and long ears',25,grask);
study('odyssey_bandit','Upright','road sovereign','black ensign and gilt bandolier',29,d=>road(d,false));
study('odyssey_undead','Upright','procession marshal','funeral masks and spectral censer',28,nhal);
study('odyssey_beastkin','Beast','tribal khan','highland fleece and worn curling horns',41,orun);
study('odyssey_demon','Upright','furnace regent','hourglass furnace and cinder wings',51,azrath);
study('odyssey_carven','Upright','root sovereign','living diadem and hooked harvest blade',28,rootcrown);
study('odyssey_chitin','Coiled','amber matriarch','resin chambers and hooked pincers',30,matriarch,tergite);
study('odyssey_gnoll','Beast','voice of hunger','toothed singing collar and red streamers',26,rakh);
study('odyssey_messenger','Upright','road runner','speed scarf and sealed letter',18,d=>road(d,true));
