import {study} from './passTwelve';
import type {Brush} from './portraitInk';
import {cranium,ribs,limbs} from './bladeCourt';

const pine='#30646d',mist='#9ed1c8',deep='#2f415b',sand='#d49d54',wood='#865036',iron='#526778',sky='#8fc1e3',silver='#bbcdd3',olive='#73844a',leaf='#a4c173',amber='#e99a55',throat='#994f75',blush='#f29aba',silk='#f5d6ba',husk='#4a5847';
function cantor(d:Brush){
  const {t,bone,gold,at,pair,oval,ring,p,b,l,cord,hook,fleck}=d;
  for(let i=-2;i<=2;i++)hook(i%2?deep:pine,28,0,15*i,-48,28*i,-133+i*i*9,i*17+t*17);
  pair(()=>hook(mist,6,8,24,-47,67,-104,45+11*t));
  ribs(d,-13,3);
  limbs(d,s=>[24+s*14*t,52,.16*t],s=>{
    for(let j=0;j<2;j++)at(-12+j*28,0,t*.29,()=>{
      cord(wood,4,1,0,27,8);
      p(sand,23,1,23,14,45,18,45,-5);fleck(bone,47,7,5);
    });
  });
  at(25,0,.1*t,()=>{
    b(pine,-63,0,-9,-47,29,-34,42,0,29,34,-9,47);
    cranium(d,mist,.96);
    pair(()=>{oval(gold,17,15,10);ring(wood,2,17,15,7);l(wood,2,15,11,19,18)});
    ring(mist,3,51,0,7+4*t,12+6*t);ring(sky,2,65,0,8+5*t,19+9*t);
  });
}
function petalfan(d:Brush,x:number,y:number,a:number){
  const {gold,at,ring,b,hook,fleck}=d;
  at(x,y,a,()=>{
    for(let j=-2;j<=2;j++)at(0,0,.31*j,()=>{
      b(j%2?'#d56e91':blush,0,0,30,-12,54,-9,64,0,48,11,32,12);
      hook(silk,4,0,0,18,-2,55,0);
    });
    ring(throat,4,0,0,51,51,0,-.74,.74);fleck(gold,0,0,8);
  });
}
function scent(d:Brush){
  const {t,gold,glow,at,pair,oval,b,cord,hook,fleck}=d;
  pair(s=>{
    for(let j=0;j<3;j++)hook(j%2?leaf:olive,10,-39,10,-57-j*19,21+j*17,-124+j*19,7+j*24+t*s*14);
    cord(olive,8,-12,17,6,53,37,63);
    petalfan(d,37,63,.75+.31*s*t);
    hook(leaf,14,-26,21,-5,53,23,39);
  });
  b(olive,-95,0,-17,-51,27,-31,43,0,16,38,-23,42);
  for(let i=0;i<5;i++)fleck(i%2?gold:blush,-58+i*9,(i%2?9:-10)+3*t,6);
  at(26,0,t*.17,()=>{
    for(let i=0;i<6;i++)at(0,0,i*1.047,()=>{
      b(throat,0,0,17,-14,39,-8,45,4,19,15);
      hook(blush,8,7,0,26,12,38,0);
    });
    oval(husk,6,0,16);pair(()=>fleck(glow,14,8,4));
  });
}
function ephemerist(d:Brush){
  const {t,bone,gold,at,pair,oval,ring,cord,hook,fleck,gem,halo}=d;
  pair(s=>{
    cord(iron,9,-16,20,-42,49,-67,58);oval(sand,-72,58,13,9);
    hook(sky,18,-14,15,-74,30,-102,7);
    gem(silver,10+16*t*s,75,12,.9);
  });
  oval(deep,-5,0,35);ring(sand,6,0,0,65,65,0,.16,6.08);
  at(0,0,t*.48,()=>{
    ring(sky,5,0,0,89,22,.76);
    ring(silver,4,0,0,27,91,.49);
    pair(()=>{fleck(sky,49,42,9);gem(bone,-33,54,8)});
  });
  hook(gold,13,-23,8,20,2,105,-17);
  gem(sky,0,0,32,.37);gem(silk,0,0,17,.37);halo(sky,0,0,35);
}
function harness(d:Brush){
  const {t,dark,bone,gold,at,pair,e,oval,ring,p,b,l,cord,hook,gem}=d;
  pair(s=>{
    p(iron,-69,2,-77,29,-50,49,17,24,4,7);
    l(silver,6,-67,11,-60,33,-29,27);
    p(deep,-51,45,-30,66,-3,61,23,40,12,20,-32,22);
    p(silver,-41,46,-27,57,6,47,6,32,-31,33);
    hook(gold,6,-17,31,-19,49,-31,49);
    const x=51+8*t;
    cord(gold,5,0,36,13,51,x-10,43);
    at(x,52,.1*s*t,()=>{
      oval(iron,0,0,19,11);for(let j=-1;j<=1;j++)l(silver,5,j*9,4,j*9+4,-13);
    });
    gem(sky,-70+8*t*s,57,14,-.5);
  });
  oval(iron,-23,0,35,29);oval(deep,-15,0,26,20);e(dark,-10,0,18,15);ring(gold,3,-11,0,21,16);
  at(57+8*t,0,t*.05,()=>{
    pair(()=>{
      p(wood,-25,0,-34,44,34,46,36,0);
      b(bone,-32,0,-26,41,29,42,36,0,2,8);
      for(let j=0;j<5;j++)l(j===0?amber:iron,3,-16+j*9,12,-17+j*9,j%2?30:35);
    });
    l(gold,4,-30,0,48,0);gem(sky,41,0,9);
  });
}
function diviner(d:Brush){
  const {t,bone,gold,glow,at,pair,oval,p,b,l,cord,hook,fleck}=d;
  pair(s=>{
    hook('#ae6934',27,6,28,-65,73,-128,38+22*t*s);
    hook(gold,9,-6,33,-56,60,-99,58+13*t*s);
    oval(sand,2,42,25,16,.6);cord(wood,12,8,41,56,47);
    oval(gold,58,45,12);
  });
  p('#a26145',-92,0,-60,-42,6,-40,38,-17,34,18,0,39,-59,43);
  oval(sand,5,0,39,36);oval(deep,19,0,24,26);
  pair(()=>{hook(silk,10,23,26,-11,36,-29,2);fleck(gold,29,10,4)});
  at(76,0,.15*t,()=>{
    for(const s of [-1,1]){
      at(0,0,0,()=>{
        b('#97727b',0,0,-26,42,26,42);
        p(gold,0,6,-13,32,13,32);
        cord(wood,6,-27,42,27,42);l(bone,3,-6,10,-17,30);
        l(gold,4,26,-44,26,44);
      },1,s);
    }
    fleck(glow,0,0,5+t*2);
  });
}
function weaver(d:Brush){
  const {t,glow,at,pair,oval,b,l,cord,hook,fleck,halo}=d;
  pair(s=>{
    for(let j=0;j<3;j++){
      const x=23-j*28;
      const k=2.7*x+16*t*s;
      cord(olive,5,x,12,k,61);
      hook(leaf,5,k,61,k-11,85,k-33,101-j*5);
    }
    at(1,16,1.56+s*.28*t,()=>{
      b('#789d71',0,0,64,-41,113,-14,72,43,67,53,25,30);
      for(let i=-1;i<=1;i++)hook(leaf,6,12,0,52,22*i,88-12*i*i,13*i);
      hook(silk,6,58,31,93,-3,78,-16);
    });
    hook(leaf,4,38,11,92,33,80,59+14*t*s);
    fleck(glow,80,58+14*t*s,4);
  });
  oval(pine,-37,0,54,31);
  oval('#dbee88',-52,0,37,26);halo('#eafe7c',-50,0,50+t*9);
  for(let j=-1;j<=1;j++)l(olive,4,-46+14*j,-24,-54+14*j,2,-46+14*j,24);
  oval(olive,9,0,26);oval(husk,39,0,20);
  pair(()=>fleck(glow,50,13,5));
}
function fold(d:Brush){
  const {t,at,pair,e,oval,ring,p,l,hook,fleck,gem}=d;
  pair(s=>{
    at(-7,24,.14*t,()=>{
      hook(deep,29,-58,-9,-9,95,104,51);
      hook('#6686bb',11,16,56,67,76,111,45);
      p('#43598c',-47,14,-29,82,-15,49,19,72,-2,18);
      l(sky,3,-23,64,-10,34,5,48);
      hook(sky,4,16,41,-74,90,-102,12+t*s*12);
    });
    for(let j=0;j<3;j++)gem(j%2?iron:'#6778a5',-64+j*19,19+25*j+t*s*7,19-j*3,.64);
  });
  p(deep,-100,0,-46,-33,28,-34,58,0,28,34,-44,34);
  pair(()=>p('#647bb0',-86,0,-31,4,13,37,-37,23));
  at(33+t*9,0,t*.16,()=>{
    oval('#25213a',0,0,32,37);
    ring(sky,4,0,0,28,32);e(mist,4,0,15,23);e(deep,7,0,6,21,-.24);
    fleck(silk,10,-11,5);
  });
}
function cairn(d:Brush){
  const {t,dark,bone,gold,at,pair,e,oval,p,b,l,cord,hook,fleck,gem}=d;
  pair(s=>{
    const x=38+s*20*t;
    cord(husk,33,-9,32,-44,102,x,88);oval('#728269',-24,64,33,28);
    oval(husk,x,90,23,22);
    for(let j=-1;j<=1;j++)hook(bone,8,x+13,89+12*j,x+26,86+12*j,x+29,82+j*12);
    for(let j=0;j<3;j++)oval(olive,-61+17*j,47,14,10);
  });
  oval('#64745f',-16,0,61,56);
  hook(bone,19,-31,-44,-127,-60,-99,34);
  l(wood,10,-42,-37,-82,-17,-59,44);
  for(let j=0;j<3;j++){
    const x=-39+j*5;
    at(x,-3,0,()=>{p(j===1?'#73837c':'#8f9483',-31,4,-16,-36,8,-46,21,-29,23,29,-13,37);gem(mist,-8,-8,9)},1-j*.2);
  }
  at(42,0,.12*t,()=>{
    pair(()=>hook('#829376',19,-14,14,-39,52,-12,63));
    b('#859376',-50,0,2,-51,43,-34,56,0,43,34,2,51);
    pair(()=>{e(dark,13,17,9,6,-.46);fleck(gold,15,16,4);hook(bone,11,41,16,67,42,23,44)});
    b('#73866c',10,0,28,-16,41,-14,45,0,41,14,28,16);
    pair(()=>{hook('#425347',9,-8,10,6,24,15,33);e(dark,36,8,3)});
    l(dark,4,40,-19,56,0,40,19);
    for(let i=-1;i<=1;i++)hook(bone,5,50-i*i*5,i*10,49,i*10-1,41-i*i*3,i*10);
    for(let j=-1;j<=1;j++)oval(olive,-32,17*j,14,11);
    hook(olive,10,-11,0,-46,3,-47,32);
  });
}

study('river_obol_cantor','Spirit','obol cantor','coin eyes and four prayer chimes',18,cantor);
study('bloom_scentweaver','Spirit','scentweaver','rose fans and hanging roots',19,scent);
study('starfall_ephemerist','Spirit','ephemerist','meridian rings and star needle',21,ephemerist);
study('hollow_scripture_harness','Upright','scripture harness','empty gorget and suspended folio',20,harness);
study('sirocco_hourglass_diviner','Upright','sand diviner','framed glass and long veil',20,diviner);
study('glimmer_lantern_weaver','Arthropod','lantern weaver','silk fans and glowing abdomen',15,weaver);
study('abyssal_foldwright','Spirit','foldwright','folded talons and tidal iris',22,fold);
study('troll_cairncaller','Upright','troll caller','cairn pack and horn',35,cairn);
