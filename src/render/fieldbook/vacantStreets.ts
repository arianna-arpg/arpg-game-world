import {study} from './passSixteen';
import {pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';

const black='#221f30',slate='#423954',amethyst='#77678b',iris='#cdb5ff',wood='#a76a3d',honey='#d49353',brown='#6b3b2b',iron='#625b5d',steel='#969096';
function vacant(d:Brush,usher=false){
  const {t,bone,at,pair,e,oval,ring,p,l,cord,hook,fleck,gem,halo}=d;
  pair(s=>{
    const y=16*s*t+12*swayAt(d.phase,1.2*s);
    p(black,26,7,-12,52,-56,39,-123,82+y,-87,39,-134,46+y,-36,0);
    p(slate,-7,23,-34,45,-100,58+y,-54,37);
    cord(usher?amethyst:slate,13,-21,25,-18,56,33+s*t*13,52);
    if(!usher){
      p(slate,-51,31,-33,72,2,79,16,52,0,30);
      p(amethyst,-38,39,-22,64,1,65,6,46);
      l('#b0a599',3,-43,44,-28,69,1,73);
      for(let j=-1;j<=1;j++)hook(bone,5,30+s*t*13,51+j*5,44+s*t*13,56+j*5,53+s*t*13,49+j*6);
    }
  });
  if(usher){
    p(slate,29,-31,-67,-37,-131,4*t,-90,13,-114,35,32,30);
    for(let i=0;i<3;i++)l(amethyst,5,-12-i*14,-36,-33-i*15,0,-18-i*14,36);
    const swing=swayAt(d.phase,.83);
    at(33+t*13,52,-.25*t-.34*swing,()=>{
      cord('#907755',4,0,0,40,9);halo(iris,47,10,44+15*swing);
      p('#957953',22,10,34,-8,57,-7,70,11,56,25,30,24);
      gem('#f3e5ff',47,10,18+4*swing);
    });
    at(23,0,.14*t,()=>{
      p(black,-63,0,-5,-36,33,-29,47,0,30,26,-12,33);
      l(amethyst,4,35,-23,-1,-28,-20,1,4,27,33,20);
      pair(()=>fleck(iris,23,10,4));
    });
  }else{
    p(slate,-71,0,-26,-40,6,-34,28,0,0,32,-33,38);
    const peek=pulseAt(d.phase,2.7,4);
    at(26+4*t+12*peek,0,.17*t,()=>{
      oval(slate,0,0,47,43);
      e(black,5,0,37,35);ring(amethyst,4,5,0,38,36,0,-2.38,1.1);
      const x=14+10*peek,y=15*swayAt(d.phase,.23);
      halo(iris,x,y,24+11*peek);fleck(iris,x,y,8+3*peek);
    });
  }
}
function barrel(d:Brush){
  const {t,at,e,oval,ring,l,fleck}=d;
  at(0,0,.032*t,()=>{
    oval(brown,0,5,78,82);
    for(let j=-2;j<=2;j++){
      const x=j*26,y=Math.sqrt(78**2-x**2);
      l(wood,12,x,y-22,x+2,y+4);
    }
    ring(iron,10,0,5,76,78);
    e(wood,0,-8,71,69,0,4);
    for(let j=-2;j<2;j++){
      const y=29*j+14,x=Math.sqrt(66**2-y**2);
      l(brown,5,-x,y-8,x,y-8);l(honey,3,-x,y-4,x,y-4);
    }
    ring(brown,8,0,-8,68);ring(honey,4,0,-8,64);
    ring(steel,4,0,-8,75,73,0,-3.1,-.22);
    for(let j=0;j<8;j++)at(0,-8,j*.785,()=>fleck('#cabda2',72,0,4));
    oval(brown,35,-33,11);e('#4e3030',36,-33,6);
  });
}
function plank(d:Brush,col:string,x:number,y:number,w:number,h:number){
  const {tint,p,l}=d;
  p(col,x-w,y-h,x+w,y-h,x+w,y+h,x-w,y+h);
  l(tint(col),3,x-w+3,y+h-4,x-w+3,y-h+3,x+w-3,y-h+3);
}
function crate(d:Brush){
  const {t,at,l,fleck}=d;
  at(0,0,.025*t,()=>{
    plank(d,brown,0,0,74,74);
    for(let j=-2;j<=2;j++){
      const x=26*j;
      plank(d,j%2?wood:'#945531',x,0,13,68);
      l(brown,2,x-5,-43,x,-10,x-7,52);
    }
    for(let j=0;j<4;j++)at(0,0,j*Math.PI/2,()=>plank(d,wood,0,-66,74,9));
    for(const a of [-.785,.785])at(0,0,a,()=>{
      plank(d,honey,0,0,95,10);
      for(const x of [-85,85])fleck(iron,x,0,5);
    });
  });
}
function gate(d:Brush){
  const {t,gold,at,pair,ring,p,l,fleck}=d;
  plank(d,brown,0,0,73,97);
  for(let j=-2;j<=2;j++){
    const x=28*j;
    plank(d,j%2?'#91502f':wood,x,0,14,94);
    l(brown,2,x-7,-84,x+5,-17,x-5,79);
  }
  at(0,0,-.93,()=>plank(d,honey,0,0,98,9));
  pair(()=>{
    p(steel,-77,52,30,52,51,61,30,70,-77,70);
    for(const x of [-60,21])fleck('#53474b',x,61,5);
  });
  plank(d,iron,0,t*3,87,11);
  for(const x of [-46,46]){
    plank(d,steel,x,0,8,21);
    pair(()=>fleck('#453a38',x,16,4));
  }
  ring(gold,5,62,4+t*6,10);fleck('#b68959',62,-6,6);
}
study('vacant_shell','Vacant','hollow armor','a lone spark in a recessed gorget',17,d=>vacant(d));
study('seatless_usher','Vacant','draped escort','folded shroud and a violet lantern',16,d=>vacant(d,true));
study('barrel','Prop','coopered barrel','recessed lid with bung and iron hoop',14,barrel);
study('crate','Prop','shipping box','cross braces and four nail heads',15,crate);
study('door_timber','Prop','barred door','hinge straps and a sliding iron bar',21,gate);
