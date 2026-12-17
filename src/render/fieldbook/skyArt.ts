import {plate} from './expedition';
import type {Brush} from './portraitInk';

const mist='#d7edf1',haze='#a9c4db',rain='#6e91ae',storm='#455976',bolt='#94ecff',pearl='#f5ffff';
function gust(d:Brush,k:number,ram=false){
  const {t,gold,at,pair,e,oval,b,cord,hook,fleck,gem}=d;
  at(-42,0,t*.19,()=>{
    pair(()=>hook(haze,11,13,6,-39,3,-64,22+t*5));
    if(k)hook(storm,9,0,0,-58,0,-106,-22+t*22);
  });
  pair(()=>{
    if(k===1){
      at(7,6,.21*t,()=>{
        b(haze,-47,6,59,-4,13,63,-94,127,-57,71);
        hook(pearl,11,22,11,32,45,-78,111);
        for(let j=0;j<3;j++)hook(rain,7,-21+j*9,21,-30+j*7,49,-54,67+j*7);
      });
    }else{
      if(!ram)hook(mist,18,-26,13,-52,25,-93,13+t*11);
      hook(k?rain:mist,22,23,13,-5,62,-67,49+t*16);
      hook(haze,11,-6,21,-51,37,-118,37+12*t);
    }
  });
  b(k?rain:haze,-88,0,-34,-39,56,-34,90,0,56,34,-34,39);
  hook(mist,19,46,0,3,-22,-66,0);
  pair(()=>{
    fleck(storm,52,19,8);e(pearl,55,18,4);
    if(ram){
      cord('#b69555',16,33,20,97,87,112,41);
      hook(gold,15,109,48,126,23,91,26);
    }else if(k===1)hook(mist,8,54,4,87,31,104,6+t*9);
    else {oval(mist,67,11,14,8);e(storm,75,10,4)}
  });
  if(k)for(let j=0;j<4;j++)gem(mist,23-j*20,0,10);
}
function eel(d:Brush){
  const {t,at,pair,oval,ring,cord,hook,fleck}=d;
  const y=26+t*16;
  const xy:number[]=[];
  for(let j=0;j<=24;j++)xy.push(-119+j*7,y*Math.sin(j*.23));
  cord(rain,24,...xy,60,-6);
  for(let j=3;j<=22;j+=4){
    at(xy[2*j],xy[2*j+1],Math.atan(y*.032*Math.cos(j*.23)),()=>ring(mist,5,0,0,6,14));
  }
  pair(()=>hook(haze,12,-115,0,-144,10,-151,25+7*t));
  oval(mist,63,-5,34,18,.14);
  pair(()=>{fleck(storm,77,9,6);hook(haze,10,44,7,18,26,5,14)});
}
function gale(d:Brush,herder:boolean){
  const {t,bone,gold,at,pair,e,oval,ring,b,cord,hook,fleck,halo}=d;
  if(herder){
    pair(s=>{
      b(rain,31,2,-12,35,-100,55+t*s*9,-68,7,-85,-11);
      hook(mist,10,23,12,-12,32,-76,39);
      cord(haze,17,-6,19,2,55,36+s*t*7,63);
    });
    at(38+t*7,65,.08*t,()=>{
      cord('#97764c',7,-107,0,32,0);ring(gold,7,48,0,17);
      halo(bolt,48,0,33);fleck(pearl,48,0,11);
    });
    oval(haze,19,0,40,33);oval(storm,36,0,24,26);
    for(let j=-2;j<=2;j++)hook(mist,7,47,8*j,25,3*j,17,12*j);
    hook(pearl,11,17,-17,-24,-68,-83,-57+t*13);
    oval(mist,40,-60,12,9);hook(bolt,6,42,-60,70,-47,64,-19);
  }else{
    at(-41,0,.4*t,()=>{
      ring(haze,12,0,0,54,42,0,.4,5.82);
      ring(mist,10,0,0,29,27,0,2.4,8.24);fleck(bolt,0,0,13);
    });
    pair(s=>{
      hook(haze,22,5,23,29,84,-59,78+t*17*s);
      hook(bolt,7,59,48,101,62,99,21+t*s*13);
      cord(rain,21,17,26,39,63,74,47+s*t*12);
      oval(mist,76,46+s*t*12,14);
    });
    cord(mist,11,-52,0,13,0);oval(storm,19,0,39,37);
    b(bone,7,0,28,-33,60,-23,74,0,60,23,28,33);
    pair(()=>{e(storm,48,12,10,5,.34);e(bolt,53,11,4,3)});hook(bolt,12,25,0,-5,-23,-39,3);
  }
}
function tempest(d:Brush){
  const {t,oval,l,fleck,halo}=d;
  for(let i=0;i<7;i+=1){
    const y=(i-3)*21;
    l(i%2?rain:bolt,i%2?6:3,1,y*.68,-63,y,-53,y+12,-103+i%3*18,y+12*t);
    oval(storm,-15,y*.68,55,29);
  }
  for(let i=0;i<5;i++)oval(i%2?haze:rain,16+Math.sin(i)*16,(i-2)*25,41,33+t*3);
  for(let j=0;j<3;j++){const y=26*j-26;oval(storm,55,y,19,16);fleck(bolt,59,y,9);halo(bolt,59,y,23)}
  l(pearl,5,-39,31,-17,-7,-2,10,21,-42);
  for(let j=-1;j<=1;j++){
    const y=j*33;
    l('#c5fbfe',4,-21,y,-62,y+8,-49,y-5,-105+t*15,y-14);
  }
}
function medusa(d:Brush){
  const {t,at,pair,oval,b,l,cord,hook,fleck,halo}=d;
  for(let j=-3;j<=3;j++)at(16,j*13,.09*j,()=>{
    const v=t*20+Math.sin(j*3)*27;
    cord(j%2?rain:mist,j%2?5:8,0,0,-51,v,-76,-v,-113,v*.25);
    if(j%2===0)l(bolt,3,-49,v*.5,-79,-v,-75,2,-121,-7);
  });
  oval(storm,29,0,51,62);
  b(haze,-3,-67,56,-61,92,0,56,61,-3,67,21,0);
  pair(()=>{for(let j=0;j<2;j++)hook(pearl,6,65,5,34,30+j*20,8,23+j*26)});
  halo(bolt,35,0,53+9*t);fleck(pearl,33,0,20);
}
function glass(d:Brush){
  const {t,bone,pair,oval,cord,hook,fleck,gem}=d;
  pair(s=>{
    for(let j=0;j<3;j++){
      const x=23-31*j;
      cord(storm,8,x,22,x-26,63,x-29,86);
      hook(haze,10,x-28,86,x-39,104,x-50+12*s*t,106);
    }
    cord(rain,16,31,14,46,56,83,63+t*9);
    hook(bone,23,79,64+t*9,131,66,133,28);
    oval('#7295b4',76,56+t*5,19,15);
    hook(mist,14,74,54+t*5,98,27,123,29);
  });
  oval('#64819a',-6,0,74,48);
  for(let j=-2;j<=2;j++)gem(j%2?mist:haze,-22+j%2*17,j*16,47,.53*j);
  pair(()=>fleck(bolt,49,17,8));
}
function pasture(d:Brush,bull:boolean){
  const {t,at,pair,e,oval,l,cord,hook,fleck}=d;
  pair(s=>{
    if(bull)for(const j of [-1,1]){
      cord(storm,20,j*35,19,45*j+s*t*8*j,60);
      oval('#3c4659',45*j+s*t*8*j,61,14,11);
    }
    else hook(mist,11,-19,31,-54,61,-95,27+t*11);
  });
  if(bull){
    oval(rain,-17,0,78,53);oval('#759bb6',16,0,52,63);
    for(let j=0;j<5;j++)hook(mist,15,27-j*17,0,-13-j*17,24,-15-j*16,6);
    pair(()=>{
      hook('#d3ac60',21,53,29,57,81,126,65+t*4);
      l(bolt,3,27,35,-14,51,-21,36,-78,57+7*t);
    });
  }else{
    for(let i=0;i<10;i++)oval(i%2?'#ccd9e4':mist,-17+50*Math.cos(i*.628),35*Math.sin(i*.628),26+3*Math.sin(i+t));
    oval(pearl,-16,0,51,38);
    for(let j=0;j<5;j++)fleck('#9faec7',-37+j*13,15*Math.sin(j*2),5+j%3);
    pair(()=>hook(haze,19,34,17,47,44,25,62+t*7));
  }
  at(53+t*4,0,.11*t,()=>{
    oval(bull?storm:mist,0,0,36,29);
    oval(bull?'#33394b':haze,29,0,17,18);
    pair(()=>{fleck(bull?bolt:storm,11,18,6);e(bull?rain:storm,37,6,4)});
  });
}
plate('cirrus_fingerling','Aquatic','cloud minnow','silk streamers',10,d=>gust(d,0));
plate('drift_ray','Aquatic','soaring ray','broad banking fins',20,d=>gust(d,1));
plate('zephyr_eel','Coiled','wind eel','ringed ribbon',16,eel);
plate('gale_djinn','Spirit','weather spirit','porcelain mask over cyclone',18,d=>gale(d,false));
plate('nimbus_shepherd','Upright','sky shepherd','feather hood and crook',23,d=>gale(d,true));
plate('thunderhead_tyrant','Spirit','living thundercloud','anvil and sheet lightning',32,tempest);
plate('derecho_ram','Aquatic','storm ram','golden curling horns',25,d=>gust(d,2,true));
plate('levin_medusa','Aquatic','electric jelly','pulsing bell and bolts',19,medusa);
plate('skyglass_lurker','Arthropod','skyglass crab','paired hooks and dorsal crystals',19,glass);
plate('stormbrow_bull','Beast','storm bull','conductive ridge',30,d=>pasture(d,true));
plate('cloud_grazer','Beast','cloud fleece','floating spotted wool',22,d=>pasture(d,false));
