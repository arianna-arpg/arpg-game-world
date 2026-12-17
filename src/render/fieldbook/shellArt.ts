import {plate} from './expedition';
import type {Brush} from './portraitInk';

const shell='#a87553',sand='#d1ae6d',moss='#788461',oak='#8e5438',iron='#838895',ash='#55545e';
function beetle(d:Brush,large:boolean){
  const {t,dark,bone,glow,at,pair,layer,e,oval,ring,p,l,cord,hook,fleck}=d;
  const hide=large?'#99653b':moss;
  pair(s=>{
    for(let i=-1;i<2;i++){
      const x=i*42;
      cord(hide,large?13:8,x*.51,17,x,51,x-12,68);
      hook(large?'#816149':'#bbbe8c',large?13:7,x-12,68,x-26,95,x-18+t*s*12,106-i*i*9);
    }
  });
  oval(hide,-8,0,73,50);
  if(large){
    for(let j=0;j<4;j++){
      const x=-67+j*29;
      p(j%2?sand:'#dabf8c',x-31,0,x-10,-51,x+14,-47,x+8,0,x+14,47,x-10,51);
      pair(()=>{hook(bone,9,x,27,x-26,39,x-33,46);fleck('#956d40',x-4,16,6)});
      hook('#f1dcad',9,x-21,3,x-17,-23,x+4,-44);
    }
    l('#7b4831',5,-89,3,-49,-8,-42,12,-18,7,-6,22,7,7,18,11);
  }else layer('board',()=>{
    // Turtles by rotating its *rear* shield into contact.
    at(-33,0,-.12*t,()=>{
      oval('#606650',0,0,46,76);oval('#8a9271',-6,0,38,65);
      ring('#c2ce95',5,0,0,41,71);
      for(let i=-1;i<2;i++)l('#525f46',4,-37,24*i,0,18*i,32,33*i);
      p('#a1b381',-31,0,-10,-26,10,-21,22,0,10,21,-11,23);
    });
  });
  layer('head',()=>{
    oval(hide,51,0,30,27);
    pair(s=>{
      hook(large?'#825338':'#bdc797',15,65,19,105,43,116,7+s*5*t);
      if(!large)hook('#bfc592',5,47,20,44,68,87,81+t*9);
      fleck(dark,62,14,7);e(glow,65,13,3);
    });
  });
}
function swimmer(d:Brush,mud:boolean){
  const {t,dark,bone,glow,at,pair,e,oval,p,hook,fleck}=d;
  if(mud){
    oval('#988259',7,0,81,45);
    pair(()=>{
      hook('#a6b65c',9,-9,40,-49,60,-119,36+9*t);
      oval('#5a4933',46,27,17,14);fleck(glow,51,25,9);
      hook('#ebd3a0',11,59,22,78,52,103,20+t*8);
    });
    oval('#562838',78,0,23,27);e(dark,83,0,14,21);
    hook('#ed8c7b',8,74,0,99,-8,127,9*t);
  }else{
    oval('#b98749',1,0,81,61);
    for(let i=0;i<5;i++)at(33,0,i*1.257+.22*t,()=>{
      p('#b48b58',17,-27,61,-42,88,-12,54,35,19,31);
      hook('#f7dcaa',18,61,-9,89,-3,87,36);
    });
    oval('#512e32',33,0,51);
    for(let i=0;i<13;i++)at(33,0,i*.483+.15*t,()=>hook(bone,11,46,0,32,14,16+i%3*5+t*3,0));
  }
}
function links(d:Brush,mud:boolean,i:number,end:boolean){
  const {pair,oval,hook,fleck}=d;
  const color=mud?'#877456':sand;
  oval(color,0,0,77,mud?43:57);
  pair(()=>{
    hook(mud?'#b5a478':'#efda9b',19,28,14,-29,47,-66,12);
    if(!mud)hook('#956333',11,15,32,-13,72,-55,47);
    if(end)hook(color,28,-13,15,-89,43,-127,mud?32:4);
  });
  if(i%2===0)fleck(mud?'#b7c477':'#fbd690',4,0,8);
}
function gnoll(d:Brush){
  const {t,dark,bone,gold,glow,at,pair,e,oval,ring,p,b,l,cord,hook,fleck}=d;
  const fur='#b38043';
  hook('#72412e',16,-44,0,-93,16,-97,-46+t*20);
  pair(s=>{
    cord(fur,17,-11,24,-4,65,43+12*t*s,58);
    oval('#693c2a',44+12*t*s,58,12,9);
    oval('#845032',-39,22,24,17);
    for(let j=0;j<3;j++)e('#58352e',-12+8*j,44+j%2*7,4);
  });
  at(48-11*t,-60,-.37+.11*t,()=>{
    l(bone,2,-54,-21,10,10,69,-19);cord(oak,6,-54,-21,-26,9,10,10,55,6,69,-19);
    hook(bone,8,44,7,61,2,72,-18);
  });
  oval(fur,-6,0,46,35);
  p(oak,-71,-35,-24,-27,-32,38,-79,24);l(gold,5,-60,-31,-65,26);
  for(let i=0;i<3;i++)hook('#57352d',20,17,13*i-13,-4,-3,-43,25*i-26);
  pair(()=>{oval('#70402d',25,31,14,13);e('#d9a778',27,31,8);hook('#e3b571',11,13,19,-12,44,-23,23)});
  b('#c98f48',6,-29,42,-36,82,-9,82,9,42,36,6,29);
  pair(()=>{l(dark,8,32,9,44,19);fleck(glow,39,14,4);e(oak,22,17,4)});
  oval('#492d30',67,0,17,12);fleck(dark,81,0,9);
  at(49+10*t,63,-.3,()=>{ring(iron,6,0,0,22);pair(()=>l(bone,3,-19,5,19,5))});
}
export function snare(d:Brush){
  const {t,gold,at,pair,oval,p,fleck}=d;
  p(ash,-81,-35,-36,-47,72,-29,72,31,-36,47,-81,35);
  p(iron,-53,-23,26,-24,41,0,26,24,-54,23);
  p('#ae8659',-37,-16,23,-15,24,17,-38,17);
  pair(()=>at(-62,0,-t*.24,()=>{
    p('#b3b9b8',-17,17,9,56,120,48,151,14,110,29,24,33);
    for(let j=0;j<4;j++)p('#d9dcd3',20+24*j,38,36+24*j,14,45+24*j,36);
  }));
  oval(ash,-67,0,15);fleck(gold,-67,0,7);
}
function board(d:Brush){
  const {t,at,p,l,cord,fleck}=d;
  at(0,0,.07*t,()=>{
    p(oak,-32,-82,19,-99,31,-85,31,84,18,97,-32,82);
    for(let j=-2;j<=2;j++)l('#633c35',4,-26,j*33,27,j*33);
    cord(iron,9,-6,-87,-6,87);
    for(let j=-1;j<=1;j++)fleck('#c0b89d',-6,j*62,8);
    l('#d8a668',4,20,-76,20,78);
  });
}
function crab(d:Brush){
  const {t,dark,glow,at,pair,layer,e,oval,cord,hook,fleck}=d;
  pair(s=>{
    for(let j=0;j<3;j++){
      const x=5-21*j;
      cord(shell,9,x,24,x-19,62,x-47,69);
      hook(shell,10,x-45,69,x-69,85,x-66+s*t*10,98-10*j);
    }
    cord(shell,17,7,23,15,76,61,96,96,85);
    oval('#d88753',71,89,22,18);
    layer('board',()=>at(95,85,0,()=>!d.world&&board(d),10/17));
  });
  oval(shell,-15,0,64,54);
  pair(()=>{hook('#f3aa6c',14,17,30,-45,71,-81,19);for(let i=0;i<3;i++)e('#e6af7f',-43+i*17,16,6)});
  layer('head',()=>{
    pair(()=>{cord('#c68751',9,17,13,46,26);oval(dark,46,26,11,10);fleck(glow,50,24,6)});
    hook('#773936',12,50,0,22,-17,0,0);
  });
}
function censer(d:Brush){
  const {t,bone,at,pair,oval,ring,hook,fleck,halo}=d;
  for(let i=0;i<5;i++)ring('#be955b',6,12-i*22,0,13,i%2?7:11);
  at(35,0,t*.2,()=>{
    oval('#84502d',0,0,45,41);halo('#ffb746',0,0,62);oval('#ffb84d',0,0,35,31);
    for(let i=-1;i<=1;i++)ring('#935d32',7,-21+i*14,0,19,32);
    pair(()=>fleck(bone,15,37,5));
    for(let j=0;j<3;j++)hook('#cbc2a2',9,32,12*j-11,52,30*t,102+13*j,28*j-28);
  });
}
function bearer(d:Brush){
  const {t,dark,bone,gold,at,pair,e,oval,b,l,cord,hook}=d;
  pair(s=>{
    for(let j=0;j<3;j++)hook(j===1?'#807456':'#50474a',32,10,7+j*11,-44,27+j*16,-72,24+j*27+t*12*s);
    cord(bone,8,8,31,-3,56,48+s*t*11,73);
    oval('#8b7c61',-7,38,21,19);
    for(let j=0;j<3;j++)hook(bone,4,46+s*t*11,73,62,64+j*9,68+s*t*11,62+10*j);
  });
  at(44-11*t,-75,.15*t,()=>{
    cord(oak,6,-100,0,35,0);hook('#d6d6bf',14,29,1,79,5,69,67);
  });
  b('#867458',-84,0,-2,-42,47,-32,47,32,-2,42);oval(dark,30,0,34);
  oval(bone,40,0,22,21);pair(()=>{e(ash,47,10,8,6);e('#a3efdd',49,11,4)});
  for(const j of [-1,0,1])l(ash,3,55,j*6,64,j*6);
  cord(gold,5,-25,4,-91,16);
  at(-105,15,3.14+t*.36,()=>!d.world&&censer(d),8/15);
}
plate('molting_behemoth','Arthropod','molting carapace','seams and split scutes',43,d=>beetle(d,true));
plate('bulwark_scuttler','Arthropod','rear shield beetle','pivoting shell',21,d=>beetle(d,false));
plate('sand_wyrm','Coiled','dune wyrm','five grinding plates',21,d=>swimmer(d,false),(d,i,e)=>links(d,false,i,e));
plate('mire_burrower','Coiled','mud swimmer','split feelers',15,d=>swimmer(d,true),(d,i,e)=>links(d,true,i,e));
plate('gnoll_trapper','Upright','hyena scout','pack bow and snare',18,gnoll);
plate('jaw_snare','Fixture','iron jaws','bronze plate',11,snare);
plate('pavise_crab','Arthropod','littoral crab','paired plank shields',25,crab);
plate('pavise_board','Part','pavise','riveted plank wall',15,board);
plate('thurible_bearer','Upright','processional dead','smoking thurible',20,bearer);
plate('swung_censer','Part','hanging brazier','link chain and smoke',13,censer);
