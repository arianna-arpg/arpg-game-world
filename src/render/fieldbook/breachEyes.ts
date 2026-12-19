import {study} from './passEighteen';
import type {Brush} from './portraitInk';

const flesh='#995399',shadeRed='#542655',veil='#371834',iris='#b73a82',light='#f19dc6';
function spawn(d:Brush){
  const {t,at,pair,p,b,hook,gaze}=d;
  pair(s=>{
    at(6,14,.26*t,()=>{
      p(shadeRed,12,0,-39,65,-109,69,-68,37,-98,23,-62,11);
      p(flesh,12,0,-39,54,-97,65,-51,37);
      hook(light,6,0,1,-21,40,-93,65);
    });
    hook(flesh,12,12,18,29,55,70,48+12*t*s);
  });
  b(flesh,-81,0,-8,-42,57,-38,73,0,57,38,-8,42);
  gaze(34,0,35,iris);
  pair(()=>hook(shadeRed,13,-26,12,41,59,81,7));
}
function horror(d:Brush){
  const {t,at,oval,b,hook,gaze}=d;
  for(let i=0;i<8;i++)at(0,0,i*.785+.13*t,()=>{
    hook(flesh,16,36,26,73,69,113,-20+i*t*4);
    hook(light,6,63,37,90,43,113,-20+i*t*4);
  });
  b(shadeRed,-78,0,-46,-71,34,-70,71,-19,66,52,12,75,-61,53);
  for(const [x,y,r] of [[-38,-33,12],[-8,-46,8],[22,-37,16],[48,-12,9],[-51,3,16],[-22,-11,10],[6,1,21],[44,20,14],[-27,34,15],[2,49,9],[22,38,8]]){
    oval(flesh,x,y,r+4);gaze(x,y,r,iris);
  }
}
function xal(d:Brush){
  const {t,bone,at,pair,e,oval,cord,hook,gaze,gem}=d;
  pair(s=>{
    const y=72+9*t;
    cord(shadeRed,17,-51,25,-84,y,8,y+14);
    for(let j=0;j<5;j++)oval(flesh,-61+j*16,y-9+j*5-j*j,13);
    hook(iris,23,10,y+12,70,y+22,109,26);
    hook(bone,11,77,y-8,93,y-18,109,26);
    for(let j=0;j<3;j++)gem(light,-91+j*42,y+14+s*t*6,6-j);
  });
  oval(shadeRed,-5,0,77,68);
  e(veil,15,0,56);
  at(15,0,.33*t,()=>{
    for(let i=0;i<13;i++)at(0,0,i*.4833,()=>{
      hook(i%2?light:bone,12,51,0,39,15,20+6*t,5);
    });
  });
  gaze(15,0,15+3*t,iris,true);
  for(const [x,y,r] of [[-55,-23,14],[-51,14,9],[-35,-46,10],[-26,44,13],[4,-59,8],[9,58,9],[45,-51,11],[57,45,7]]){
    oval(flesh,x,y,r+3);gaze(x,y,r,iris);
  }
}
study('breach_spawn','Breach','flying rift spawn','one bloodshot iris and glass fins',15,spawn);
study('breach_horror','Breach','many-eyed horror','a field of uneven eyes and trailing hooks',26,horror);
study('breach_lord','Breach','Xal the Riftmaw','a spiral of teeth held between scythes',49,xal);
