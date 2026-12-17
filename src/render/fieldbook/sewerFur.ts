import {study} from './passTwentyOne';
import type {Brush} from './portraitInk';

const toe='#e4a486';
export function tail(d:Brush,x:number,y:number,bend:number){
  const {t,cord,hook,l}=d;
  const curl=bend+t*23;
  cord('#c8887c',8,x,y,x-37,y-9,x-52,curl*.85,x-73,curl);
  hook(toe,8,x-70,curl,x-97,curl+8,x-103,curl*.33);
  l('#8e514d',3,x-23,y-7,x-26,y+2);
}
export function muzzle(d:Brush,col:string,x:number,y:number,size:number,a:number,savage=false){
  const {t,at,pair,b,oval,hook,l,e,fleck,bone,tint,dark}=d;
  at(x,y,a,()=>{
    pair(()=>{
      oval(col,-15,36,21,19,.43);
      e('#d28d80',-13,37,13,12);
    });
    b(col,-45,0,-14,-40,25,-30,72,0,20,30,-17,36);
    d.wash(tint(col),-21,0,-10,-6,44,0,4,4);
    pair(()=>{
      fleck(savage?'#fa8a4a':dark,21,17,7);
      if(savage)hook(bone,6,50,9,63,19,68,10);
      for(let j=0;j<2;j++)l('#f7d9b6',2.8,35+j*7,9,48+j*7,22,47+j*17,38+7*t);
    });
    oval(savage?'#533334':'#e99284',60,0,8,7);
  },size);
}
export function rat(d:Brush,col:string,run:boolean,large=false){
  const {t,pair,hook,b,cord,tint,shade}=d;
  tail(d,-68,0,run?-29:44);
  pair(s=>{
    for(const i of [-1,1]){
      const x=i*(run?54:43)+11*s*i*t;
      cord(shade(col),12,i*22,22,x,44);
      for(let j=-1;j<=1;j++)hook(toe,5,x,44,x+10,48+j*6,x+15,44+j*7);
    }
  });
  const h=run?31:large?46:39;
  b(col,-93,0,-64,-h-6,-26,-h-5,39,-h,54,3,30,h,-55,h+6);
  pair(()=>{
    hook(tint(col,.2),11,-61,20,-29,h-6,7,21);
    if(large)hook(shade(col),13,16,18,0,41,-39,46);
  });
  muzzle(d,col,run?55:50,3*t,run?.78:.9,.08*t,run||large);
}
function gutter(d:Brush){rat(d,'#8b7466',false)}
function tide(d:Brush){rat(d,'#726049',true)}
study('gutter_rat','Vermin','gutter rat','soft grey ears, pink snout and a curling tail',9,gutter);
study('vermin_tide','Vermin','swarm runner','extended paws and a narrow biting muzzle',8,tide);
