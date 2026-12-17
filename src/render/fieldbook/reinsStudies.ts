import {study} from './passTen';
import type {Brush} from './portraitInk';
import {feet} from './snowfieldStudies';
import {hart} from './uplandStudies';
const steel='#61717b',cloud='#bbd9e6',spark='#94f1ff',umber='#6d3925',leather='#945531',cream='#fff4ce',ash='#473544',ember='#f86f2a',brass='#c38b3e';
function saddle(d:Brush,storm:boolean){
  const {gold,pair,e,oval,p,b,l,hook}=d;
  const cloth=storm?'#4175a5':'#8c3730',trim=storm?cloud:gold;
  p(cloth,-51,0,-45,-40,16,-47,32,0,16,47,-45,40);
  pair(()=>{
    l(trim,5,-46,0,-41,34,11,42,19,18);
    b(leather,-38,22,-12,16,-11,40,-34,43);l(cream,3,-32,23,-28,34,-22,31);
  });
  oval(umber,-5,0,25,24);pair(()=>{hook(brass,10,-25,11,-19,30,12,15);e(trim,9,13,4)});
}
function horse(d:Brush,storm:boolean){
  const {t,dark,glow,at,pair,e,p,b,l,hook,fleck,gem}=d;
  const coat=storm?'#657998':'#b88950',mane=storm?spark:umber;
  for(let i=-2;i<=2;i++)hook(i%2?coat:mane,15,-51,4*i,-122,20*i+23*t,-159+7*i*i,12*i+41*t);
  feet(d,storm?steel:leather,63,41,16,27);
  if(storm)pair(()=>at(28,20,.24+.31*t,()=>{
    for(let j=0;j<6;j++){
      const x=-69-j*13,y=149-j*19;
      b(j%2?cloud:'#669ab4',-7*j,9,7-15*j,80-8*j,x,y,x+6,y-20,x-16,y-11,-32-j*9,19);
      hook(spark,8,15-11*j,18,11-j*16,76-j*5,x,y-12);
    }
    hook(cream,10,12,0,43,81,-73,138);
  }));
  b(coat,-97,0,-57,-47,2,-29,54,-47,73,0,54,47,2,29,-57,47);
  saddle(d,storm);
  for(let j=0;j<4;j++)hook(mane,14,34+j*10,4,19+j*11,-37,13+j*7,-55+9*t);
  at(65,0,.18*t,()=>{
    pair(()=>{p(coat,7,9,-19,39,-18,11);hook(steel,9,16,13,32,25,51,9)});
    b(coat,-24,0,-5,-27,44,-16,74,0,44,16,-5,27);
    p(storm?cloud:brass,-13,-22,18,-14,44,0,18,14,-13,22,1,0);
    gem(storm?spark:glow,11,0,9);
    pair(()=>{fleck(storm?spark:dark,20,15,5);e(dark,55,7,4,3)});
    l(umber,5,44,-12,40,0,44,12);
  });
}
function howdah(d:Brush,sun:boolean){
  const {t,gold,glow,at,pair,oval,ring,p,l,hook,fleck,gem,halo}=d;
  const stone=sun?'#9a5830':ash,trim=sun?gold:leather;
  feet(d,stone,62,61,31,16);
  oval(stone,-17,0,77,56);
  pair(s=>{
    for(let i=0;i<4;i++){
      const x=7-22*i;
      p(stone,x-22,26,x+14,23,x+8,56,x-25,71);
      l(ember,5,x-13,33,x-2,51,x-14,53,x-18,66);
    }
    oval(trim,26,48,22,24);
    if(sun)at(-19,52,.12*s*t,()=>{
      p('#9f3230',12,-8,-137,-9,-116,7,-161,31,15,16);
      l(gold,4,2,11,-126,24);gem(glow,-37,3,13);
    });
  });
  at(59,0,t*.1,()=>{
    pair(()=>{
      hook(trim,25,1,19,-23,86,35,75);hook(cream,16,20,77,62,79,44,42);
    });
    p(stone,-31,0,-9,-37,29,-29,53,-9,53,9,29,29,-9,37);
    pair(()=>{l(brass,7,-7,27,15,21,26,11);fleck(glow,25,16,6);halo(ember,28,17,18)});
    l(ember,5,-7,0,18,-3,26,4,45,0);
  });
  // A recessed saddle with four corner posts leaves a clear place for the rider.
  at(-21,0,0,()=>{
    p(trim,-50,-37,46,-37,46,37,-50,37);p('#412d32',-39,-27,36,-27,36,27,-39,27);
    for(let i=0;i<4;i++)l('#664339',6,-31+17*i,-21,-31+17*i,21);
    pair(()=>{for(const i of [-1,1]){oval(steel,i*43,33,11);fleck(gold,i*43,33,6)}});
    if(sun){
      ring(gold,5,-4,0,21);for(let i=0;i<8;i++)at(-4,0,i*.785,()=>hook(cream,6,17,0,25,2,27,0));
      halo('#ffb433',-4,0,23+9*t);
    }else pair(()=>{hook(steel,15,-41,18,-56,34,-78,26);fleck(ember,-56,28,6+2*t)});
  });
}
function outrider(d:Brush){
  const {t,gold,at,pair,oval,ring,p,l,cord,hook,fleck,gem,halo}=d;
  pair(s=>{
    const x=39+13*t*s;
    cord(steel,12,0,21,0,53,x,55);oval(gold,x,55,10);
    oval(steel,-41-s*t*10,29,26,15);
    oval(brass,-11,44,22,20);ring(cream,3,-11,44,13);
    for(let j=0;j<3;j++)hook(cream,8,-22,18,-63,41,-77,16+j*11);
  });
  oval(umber,-9,0,47,36);oval('#475164',22,0,32,32);
  p(brass,-39,0,6,-29,30,-24,17,0,30,24,6,29);
  ring(steel,5,-10,0,15);gem(gold,-10,0,9,.4*t);
  pair(()=>{fleck(spark,39,14,7);halo(spark,38,13,16)});
  at(39+13*t,55,.24-.2*t,()=>{
    cord(umber,8,-34,0,72,0);pair(()=>{hook(brass,10,51,0,61,38,31,51);l(cloud,2,31,51,11,0)});
    p(cloud,63,-6,88,0,63,6);
  });
}
function matriarch(d:Brush){
  const {t,dark,bone,glow,at,pair,oval,l,cord,hook,fleck}=d;
  feet(d,'#583939',63,62,32,17);
  oval('#9f643f',-21,0,79,58);
  for(let j=-4;j<=4;j++)hook(j%2?'#825036':'#b37d53',24,25,j*10,-41,j*21,-109+j*j*3,j*15+4*t);
  saddle(d,false);
  pair(()=>{oval('#724639',29,45,28,29);hook(cloud,18,20,30,24,61,-7,87);hook(spark,10,37,35,45,66,34,80)});
  at(50,0,.12*t,()=>{
    pair(()=>{hook(bone,23,12,24,86,131,133,30);hook(cream,11,12,19,47,59,78,49)});
    oval('#95613f',0,0,47,44);
    pair(()=>{fleck(dark,23,29,6);hook('#c78c5d',15,13,14,-2,59,-40,48)});
    cord('#976642',24,25,0,82,0,129,49*t+26,154,31*t+12);
    for(let j=0;j<5;j++)l(umber,3,36+j*11,-8,32+j*11,9);
    for(let j=-2;j<=2;j++)hook('#bb8552',16,-32,j*11,6,j*15,20,j*8);
    pair(()=>{l('#643634',11,7,34,25,19);fleck(glow,22,24,5)});
  });
}
function alpha(d:Brush){
  const {t,dark,bone,glow,at,pair,e,oval,p,b,l,hook,fleck}=d;
  feet(d,umber,59,47,17,25,true);
  at(-48,0,.54*t,()=>{hook('#a66638',28,12,0,-77,33,-115,-8);hook(bone,16,-84,1,-99,-2,-124,-19)});
  oval('#bd7439',-13,0,65,33);
  pair(()=>{
    for(let i=0;i<4;i++)hook(i%2?leather:'#d89950',24,35-i*14,9,12-i*19,66,-16-i*22,46-i*6);
    hook('#ffdb92',11,17,15,-14,34,-66,13);
  });
  at(49,0,.19*t,()=>{
    pair(()=>{p('#764430',14,22,-29,54,-19,8);hook(cream,13,-2,17,-15,39,-24,44)});
    b('#d5873f',-29,0,-7,-35,31,-24,70,0,31,24,-7,35);
    pair(()=>{l('#73392d',9,2,25,23,11);fleck(glow,18,17,6);hook(bone,9,29,19,55,32,62,12)});
    hook(cream,11,32,0,4,8,-39,-4);e(dark,57,0,9,10);
  });
}
function astral(d:Brush){
  const {t,at,pair,oval,ring,p,l,hook,fleck,gem,halo}=d;
  const rock='#405376';
  feet(d,steel,62,64,30,18);
  hook(rock,23,-45,0,-114,35,-161,-24+38*t);
  p(rock,-106,0,-68,-47,-13,-56,36,-59,78,0,36,59,-13,56,-68,47);
  pair(()=>{
    for(let i=0;i<3;i++){
      const x=-85+38*i;
      p(i%2?'#5c7394':steel,x,5,x+17,42,x+42,51,x+29,10);
      l(spark,4,x+8,7,x+14,25,x+24,25,x+34,49);
      gem('#86c0ee',x,78+t*(i%2?16:-12),16-i*3,.6+t);
    }
    hook('#86c7ed',23,20,22,36,103,97,94);
    hook(spark,13,81,94,121,98,140,50);
  });
  at(56,0,t*.12,()=>{
    p('#556a90',-42,0,-14,-37,34,-27,58,0,34,27,-14,37);
    pair(()=>{l(inkBlue,10,9,21,28,12);fleck(spark,21,16,5)});
    gem(spark,0,0,19);halo('#87cbff',-6,0,35);oval(steel,43,0,16,17);
  });
  ring(spark,3,-29,0,62,22,.61+.28*t);gem(cloud,-26,0,18);
}
const inkBlue='#282a47';

study('caparison_destrier','Beast','caparisoned charger','two panniers and a brass chamfron',32,d=>horse(d,false));
study('cinder_howdah','Beast','pyre carrier','forged deck and furnace seams',44,d=>howdah(d,false));
study('caparison_arbalist','Upright','clockwork escort','turquoise lenses and crossbow',17,outrider);
study('ult_primeval_alpha','Beast','primeval wolf','ruff of sunlit hackles',31,alpha);
study('ult_mammoth_matriarch','Beast','matriarch','wool mantle and ice tassels',64,matriarch);
study('ult_astral_behemoth','Beast','astral titan','orbital shards and sky horns',63,astral);
study('ult_sun_throne_howdah','Beast','solar carrier','sunburst seat and twin standards',51,d=>howdah(d,true));
study('ult_stormwing_destrier','Winged','storm charger','lightning vanes and blue tack',36,d=>horse(d,true));
study('ult_verdant_hart','Beast','verdant mount','leafing antlers and green tack',32,d=>hart(d,true));
