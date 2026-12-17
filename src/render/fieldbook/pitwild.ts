import {study} from './passFourteen';
import type {Brush} from './portraitInk';
import {limbs,cranium} from './bladeCourt';

const hide='#965044',clay='#b47154',ink='#321f29',scarlet='#a83530',ember='#f17541',wine='#622736',sand='#c39551',bronze='#986236',ivory='#f9db97',moss='#81983e',sap='#b8d751';
function crawler(d:Brush,kind:number){
  const {t,bone,glow,at,pair,shade,e,oval,b,cord,hook,fleck,halo}=d;
  const mite=kind===1,spit=kind===0,stalker=kind===3;
  const col=[moss,'#c94347',sand,'#d0a05b'][kind],edge=[sap,'#fb8781',ivory,ivory][kind];
  pair(s=>{
    const n=mite||stalker?4:3;
    for(let j=0;j<n;j++){
      const x=-54+94*j/(n-1),f=t*s*(j%2?9:-9);
      const h=spit?86:mite?63:72;
      cord(shade(col),mite?6:7,x,22,x+f,52,x*1.52+f,h-j%2*10);
      hook(edge,4,x*1.52+f,h-j%2*10,x*1.52+f,h+7,x*1.52+f+11,h+6);
    }
  });
  if(stalker){
    // The hinged tail coils clear of the foreclaws.
    at(-58,-5,.21*t,()=>{
      const route=[[1,0],[-34,-15],[-66,-46],[-73,-82],[-56,-111],[-17,-119]];
      for(const [i,[x,y]] of route.entries()){
        if(i)cord(bronze,12,route[i-1][0],route[i-1][1],x,y);
        oval(sand,x,y,17-i,17-i);
      }
      hook(ivory,14,-11,-119,27,-123,23,-94);
    });
    oval(bronze,-14,0,68,47);
    for(let j=-2;j<=1;j++)oval(col,j*26-4,0,20,46-Math.abs(j)*5);
    pair(s=>{
      const x=68+s*t*10;
      cord(bronze,10,36,12,39,74,x,70);
      oval(col,x,70,23,16);
      hook(ivory,14,x,78,x+39,90,x+48,60-t*8);
      hook(sand,11,x,58,x+32,47,x+41,65);
    });
  }else{
    oval(shade(col),-17,0,71,spit?66:56);
    pair(()=>{
      b(col,-86,1,-65,50,-11,65,32,51,42,5,-12,1);
      if(mite)hook(edge,9,27,21,-16,15,-69,33);
      else for(let j=0;j<2;j++)hook(edge,6,17,18+j*10,-3,29+13*j,-61,22+j*10);
    });
  }
  at(47+4*t,0,0,()=>{
    oval(col,0,0,spit?44:30,mite?32:39);
    if(spit){
      b('#688040',-22,-19,45,-34,74,-10,79,7,48,31,-20,27);
      oval(sap,47,0,26,34);
      e(ink,54,0,14+t*4,21);fleck('#c8e65a',63,0,8);halo(sap,66,0,14);
      pair(()=>hook(bone,7,29,26,51,34,72,19));
    }else{
      pair(()=>{
        hook(edge,mite?12:8,13,15,41,27,47,6+t*4);
        if(!mite&&!stalker)hook(bronze,5,-2,17,29,44,16,66+8*t);
      });
    }
    pair(()=>{
      fleck(ink,10,22,7);fleck(glow,12,20,3);
      if(mite||stalker)for(let i=0;i<2;i++)fleck(bone,-9-16*i,25+i*6,4);
    });
  });
}
function pit(d:Brush,lord:boolean){
  const {t,bone,gold,glow,at,pair,e,oval,p,b,l,cord,hook,fleck}=d;
  const skin=lord?scarlet:hide;
  if(lord)pair(()=>at(-25,24,.14*t,()=>{
    p(ink,18,2,3,80,-38,143,-73,105,-125,112,-107,65,-141,39,-59,28);
    p(wine,1,28,-32,125,-76,95,-114,101,-99,65,-118,44);
    for(let j=0;j<3;j++)hook(scarlet,11,-5,16,-58,50,-38-j*41,137-j*22);
    hook(ember,5,-12,1,-10,71,-33,115);
  }));
  oval(lord?wine:hide,-24,0,71,58);
  pair(s=>{
    const x=58+19*t*s;
    oval(ink,-61,44,32,19);
    cord(skin,lord?24:39,0,12,-26,68,x,66);
    oval(skin,-17,48,lord?29:41,29,.38);
    if(lord){
      p(ink,-37,31,0,27,10,64,-63,71);
      l(ember,5,-40,42,-8,45,1,62);
      for(let j=0;j<3;j++)hook(bone,7,x,57+j*9,x+27,50+j*10,x+36,61+j*4);
    }else{
      oval(clay,x,66,29,25);
      for(const i of [-1,0,1])l('#edb490',6,x+17,66+i*11,x+25,65+i*10);
      hook(clay,9,-39,29,-10,31,3,50);
    }
  });
  if(lord){
    for(let i=0;i<3;i++)p(scarlet,-53-i*24,0,-17-i*20,-19,-23-i*17,18);
    at(43,0,.1*t,()=>{
      pair(()=>{
        hook(bone,21,19,26,-38,72,-92,29+t*14);
        hook(bronze,9,1,32,-39,58,-70,39+t*10);
      });
      p(scarlet,-29,0,-22,-42,33,-38,62,-18,67,0,62,18,33,38,-22,42);
      pair(()=>{
        p(ink,-1,29,21,9,52,6,39,20);
        p(glow,20,21,34,12,41,12,34,17);
        p(ember,-45,43,-19,9,17,4,32,11,4,16);
        hook(bone,11,50,19,74,28,72,9);
      });
      p(ink,43,0,62,-12,61,10);l(ember,4,-28,0,8,0);
    });
    at(54+18*t,76,.28*t,()=>{
      l(bronze,7,-21,0,12,0);l(gold,6,11,-13,11,14);
      hook(ember,18,15,0,79,13,107,-42);hook(glow,6,21,-3,83,4,106,-39);
    });
  }else at(27,0,.07*t,()=>{
    b(clay,-49,2,-33,-42,18,-43,55,-22,60,0,39,36,-19,39);
    pair(()=>{
      p(ink,1,27,32,13,12,11,-9,22);fleck(glow,17,17,4);
      hook(bone,14,34,24,77,45,77,9+t*9);
    });
    oval(hide,37,0,17,14);
    pair(()=>e(ink,44,6,4,3));
  });
}
function caller(d:Brush){
  const {t,bone,gold,at,pair,e,p,cord,hook,fleck,gem}=d;
  pair(s=>{
    p('#503a65',21,3,-20,43,-107,57+s*11*t,-66,26,-121,11,-35,-4);
    hook('#9564c0',12,-10,31,-47,29,-94,46+s*7*t);
    for(let i=0;i<3;i++)hook(bone,6,-22-13*i,4,-18-i*11,24,-31-13*i,33);
  });
  limbs(d,s=>[34+16*s*t,57,.2*t],s=>{
    if(s<0){for(let j=-1;j<=1;j++)hook(bone,5,5,j*6,23,j*12,34,7*j+5)}
    else{cord('#815749',8,-88,0,43,0);at(57,0,0,()=>cranium(d,'#cc96ff',.6))}
  });
  p('#694683',-51,0,0,-41,42,-33,54,0,42,33,2,40);
  e(ink,29,0,26,28);
  pair(()=>{fleck('#c39bff',39,12,5);hook('#b389d2',8,24,26,-5,21,-19,5)});
  gem(gold,-11,0,10);
}
study('spitting_horror','Arthropod','spitting horror','acid nozzle and raised legs',24,d=>crawler(d,0));
study('brute','Upright','pit brute','heavy knuckles and tusked muzzle',31,d=>pit(d,false));
study('pit_lord','Upright','lord of the pit','swept horns and bat wings',53,d=>pit(d,true));
study('gravecaller','Upright','gravecaller','ribbed mantle and violet skull staff',23,caller);
study('blood_mite','Arthropod','blood mite','red abdomen and a bank of white eyes',9,d=>crawler(d,1));
study('husk_swarmer','Arthropod','husk swarmer','wheat-colored wing cases and feelers',12,d=>crawler(d,2));
study('dune_stalker','Arthropod','dune stalker','arched stinger and two pincers',20,d=>crawler(d,3));
