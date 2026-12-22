import {study} from './passSixteen';
import {footfall,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';
import {coat} from './tollRoad';

const husk='#78503d',oak='#946c4c',silk='#e1ceb0',joint='#b58961',ivory='#fff0ce';
function eggs(d:Brush,x:number,y:number,k:number){
  const {at,oval,l}=d;
  at(x,y,.25+.1*swayAt(d.phase,x*.053),()=>{
    for(const [u,v,r] of [[-8,-10,13],[8,-7,11],[-12,11,11],[8,9,15],[-2,2,11]]){
      const twitch=pulseAt(d.phase,x*.053+u*.14+v*.09,12);
      oval(silk,u,v-4*twitch,r,r*(.85+.18*twitch),.33);
    }
    l(ivory,2,-23,-6,-19,17,13,21,24,7);
  },k);
}
function spider(d:Brush,matron=false){
  const {t,dark,at,pair,e,oval,p,b,cord,hook,fleck}=d;
  const h=matron?13:9;
  pair(s=>{
    for(const [i,[u,v,j,k,x,y]] of [[-49,41,-72,77,-123,95],[-17,40,-28,87,-58,127],[17,37,37,86,74,114],[45,27,81,61,125,52]].entries()){
      const step=d.stride===undefined?undefined:footfall(d.stride,s,i,.24);
      const a=step?step.reach:d.phase===undefined?(i%2?1:-1)*t*s:.38*pulseAt(d.phase,i+s,8);
      const rise=(step?.lift??0)*19,w=j+10*a,knee=k-rise*.45;
      cord(husk,h,6+i*6,12,u,v,w,knee);
      oval(joint,w,knee,h*.57);
      hook(oak,h*.8,w,knee,x-12+13*a,y+9-rise,x+21*a,y-rise);
    }
    hook(husk,9,-93,6,-102,9,-109-11*pulseAt(d.phase,s),6);
    hook(silk,matron?16:9,60,15,97,29+6*s*t,98,5+14*pulseAt(d.phase,2.5));
    if(matron)hook(joint,14,48,22,68,66,113,34+9*s*t);
  });
  at(-17,0,0,()=>{
    b(husk,28,0,-2,-31,-50,-53,-87,-22,-88,27,-40,52,1,30);
    pair(()=>{
      b(oak,9,1,-38,40,-75,23,-83,8,-40,20,-25,3);
      hook(joint,9,2,6,-36,38,-69,18);
    });
  },matron?1.13:1,matron?1.44:1);
  if(matron){
    eggs(d,-64,0,1.5);pair(()=>eggs(d,-32,35,.58));
  }else p(joint,-23,0,-53,-10,-79,0,-53,10);
  oval(oak,27,0,40,30);
  pair(()=>{
    p(joint,-4,3,6,18,40,26,22,12);
    fleck(dark,52,11,9);e(matron?'#ff9545':ivory,55,10,3);
    for(let j=0;j<2;j++)fleck(dark,42-j*11,18+j*4,4);
  });
}
function nest(d:Brush){
  const {t,bone,at,oval,l,cord}=d;
  const n=9;
  for(let j=0;j<n;j++)at(0,0,j*6.283/n,()=>{
    const u=102+j%3*12,y=9*(j%2),a=6.283/n,r=102+(j+1)%3*12,q=9*((j+1)%2);
    l('#d5c5a6',3,46,-28,u,y,48,25);
    l('#b19879',2.5,u,y,74+11*pulseAt(d.phase,j*.698,7),29,r*Math.cos(a)-q*Math.sin(a),r*Math.sin(a)+q*Math.cos(a));
    l(bone,2.5,32,0,u,y);
  });
  oval('#665446',0,0,67,63);
  for(let j=0;j<n;j++)at(0,0,j*6.283/n,()=>{
    cord('#ac9574',8,47,-36,71,-12,60,25);
    l(silk,3,53,-31,70+9*pulseAt(d.phase,j*.698-.68,7),5,47,41);
  });
  eggs(d,-16,-16,1.24);eggs(d,-11,23,.86);eggs(d,27,2+4*t,1+.09*t);
  for(let j=0;j<4;j++)at(0,0,j*1.39,()=>l(ivory,2,5,-63,53,4,29,58));
}
const lashCurve=[-.26,-.29,-.25,0,.5,1,1.68,2.3,2.6,2.95,3.26,3.53,3.48,3.2,3,2.91];
function maiden(d:Brush){
  const {t,dark,bone,gold,glow,at,pair,oval,ring,p,l,cord,hook,fleck}=d;
  const fur='#d39a58';
  const phase=d.stride??d.phase;
  hook(fur,13,-48,12,-124,82+18*swayAt(phase,.8),-114,10+31*t+26*swayAt(phase,2));
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const u=36+(step?18*step.reach:t*19*s),v=57+9*(step?.lift??pulseAt(d.phase,1.65,4));
    cord(fur,15,-6,24,-28,57,u,v);
    if(s>0){
      l('#6c3930',8,u-19,v,u+32,v);
      if(phase===undefined){
        l('#c58954',5,u+28,57,126,31-51*t,161,76,89,114+t*20,49,84,8,103);
        hook(gold,7,18,99,-12,109,-30,99);
      }else{
        // Pass a bend down the coiled whip without stretching it. The barb
        // rides the last tangent, even when the wrist reverses direction.
        let x=u+28,y=v,a=0;
        const lash=[x,y];
        for(const [i,rest] of lashCurve.entries()){
          a=rest+.21*Math.sin(phase-.41*i)+.12*pulseAt(d.phase,1.5+i*.16,10);
          x+=13.4*Math.cos(a);y+=13.4*Math.sin(a);
          lash.push(x,y);
        }
        l('#c58954',5,...lash);
        at(x,y,a,()=>hook(gold,7,-3,0,23,0,36,11));
      }
    }else{
      at(u,v,.11*t+.12*swayAt(phase,1.2),()=>{
        cord(husk,6,-120,0,80,0);
        p('#c9c7bf',60,0,77,-9,104,0,77,9);
      });
    }
    oval(fur,u,v,13,10);ring(gold,4,u-13,v-1,4,10);
    for(let i=0;i<4;i++)ring('#999493',3,-16-i*12,51-i*3,9,6);
  });
  coat(d,'#8c4c32',.9);
  p('#bf854e',-50,0,-88,-24,-72,4,-99,14,-60,25,13,4);
  at(27,0,.11*t,()=>{
    pair(()=>{
      p(fur,14,18,-26,59,-30,15);p('#934d40',3,23,-24,49,-22,22);
      ring(gold,4,-14,46,6);
    });
    oval(fur,0,0,38,33);
    pair(()=>{
      hook('#824534',10,-27,17,-10,22,7,12);
      p(dark,10,6,24,13,6,23);fleck(glow,15,13,4.5);
      oval(bone,30,7,11,9);
    });
    p('#503033',31,-6,31,6,37,0);
  });
}
study('spiderling','Arthropod','silk runner','pin joints and amber teardrop',6,d=>spider(d));
study('spider_nest','Nest','silk hammock','nine anchors around three clutches',15,nest);
study('broodmother','Arthropod','brood carrier','egg saddle and forward palps',22,d=>spider(d,true));
study('lash_maiden','Demon','lynx outrider','pierced ears and a coiling lash',19,maiden);
