import {footfall,pulseAt,swayAt} from './livingMotion';
import {study} from './passTwentyOne';
import type {Brush} from './portraitInk';

const toe='#e4a486';
export function tail(d:Brush,x:number,y:number,bend:number,delay?:number){
  const {t,cord,hook,l}=d;
  const phase=delay===undefined?undefined:d.stride??d.phase;
  const curl=bend+(phase===undefined?t*23:22*swayAt(phase,1.6+(delay??0)));
  const wave=phase===undefined?0:swayAt(phase,delay);
  cord('#c8887c',8,x,y,x-37,y-9+12*wave,x-52,curl*.85+9*wave,x-73,curl);
  if(phase===undefined)hook(toe,8,x-70,curl,x-97,curl+8,x-103,curl*.33);
  else {
    // Follow the last segment's tangent so the tapered tip never kinks.
    hook(toe,8,x-73,curl,x-94,curl*1.15-9*wave,x-103,curl*.33-21*wave);
  }
  l('#8e514d',3,x-23,y-7,x-26,y+2);
}
export function muzzle(d:Brush,col:string,x:number,y:number,size:number,a:number,savage=false,delay?:number){
  const {t,at,pair,b,oval,hook,l,e,fleck,bone,tint,dark}=d;
  const sniff=delay===undefined?0:pulseAt(d.phase,delay,24)+.8*pulseAt(d.phase,delay+.73,28);
  at(x,y,a,()=>{
    pair(s=>{
      const ear=delay===undefined?0:6*pulseAt(d.phase,delay+1.2+s*.22,16)+3*swayAt(d.stride,delay+s);
      oval(col,-15-ear,36,21,19,.43+.05*ear);
      e('#d28d80',-13-ear,37,13,12);
    });
    b(col,-45,0,-14,-40,25,-30,72,0,20,30,-17,36);
    d.wash(tint(col),-21,0,-10,-6,44,0,4,4);
    pair(()=>{
      fleck(savage?'#fa8a4a':dark,21,17,7);
      if(savage)hook(bone,6,50,9,63,19,68,10);
      for(let j=0;j<2;j++)l('#f7d9b6',2.8,35+j*7,9,48+j*7,22,47+j*17+10*sniff,38+7*t-5*sniff);
    });
    oval(savage?'#533334':'#e99284',60+4*sniff,0,8,7+2*sniff);
  },size);
}
export function rat(d:Brush,col:string,run:boolean,large=false){
  const {t,pair,hook,b,cord,tint,shade}=d;
  const delay=large?2.3:run?1:1.6;
  tail(d,-68,0,run?-29:44,delay);
  pair(s=>{
    for(const i of [-1,1]){
      const step=d.stride===undefined?undefined:footfall(d.stride,s,i===1?0:1,run?.82:.38);
      const x=i*(run?54:43)+(step?step.reach*(run?22:18):d.phase===undefined?11*s*i*t:0);
      const y=44-10*(step?.lift??0);
      cord(shade(col),12,i*22,22,x,y);
      for(let j=-1;j<=1;j++)hook(toe,5,x,y,x+10,y+4+j*6,x+15,y+j*7);
    }
  });
  const h=run?31:large?46:39;
  b(col,-93,0,-64,-h-6,-26,-h-5,39,-h,54,3,30,h,-55,h+6);
  pair(()=>{
    hook(tint(col,.2),11,-61,20,-29,h-6,7,21);
    if(large)hook(shade(col),13,16,18,0,41,-39,46);
  });
  const nose=pulseAt(d.phase,delay,12)+.7*pulseAt(d.phase,delay+.73,18);
  muzzle(d,col,(run?55:50)+7*nose,3*t,run?.78:.9,.08*t+.18*swayAt(d.phase,.45),run||large,delay);
}
function gutter(d:Brush){rat(d,'#8b7466',false)}
function tide(d:Brush){rat(d,'#726049',true)}
study('gutter_rat','Vermin','gutter rat','soft grey ears, pink snout and a curling tail',9,gutter);
study('vermin_tide','Vermin','swarm runner','extended paws and a narrow biting muzzle',8,tide);
