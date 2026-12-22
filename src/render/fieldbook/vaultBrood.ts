import {study} from './passTwentyOne';
import {footfall,pulseAt,swayAt} from './livingMotion';
import {firelight,shedEmber} from './vigilMotion';
import type {Brush} from './portraitInk';

const sage='#7b9e86',iron='#374f50',light='#c4dbad',brass='#cda864';
function ember(d:Brush){
  const {t,at,pair,p,hook,halo,oval,cord,fleck}=d;
  const phase=d.phase??d.stride;
  pair(s=>{
    for(let i=0;i<2;i++){
      const step=d.stride===undefined?undefined:footfall(d.stride,s,i,.26);
      const probe=i?pulseAt(d.phase,2+s*1.1,7):0;
      const x=(i?77:-64)+(step?17*step.reach:i?14*s*t+6*probe:0);
      const y=63-13*(step?.lift??probe);
      cord('#4c3640',10,-16,28,x*.53,y+7,x,y);
      if(i)for(let j=0;j<2;j++)hook('#ffbd57',5,x,y+5*j,x+20,y-2+j*9,x+25,y-8+8*j);
    }
  });
  p('#49343b',-94,-22,-33,-56,15,-46,76,-29,81,15,29,53,-55,46);
  for(const [x,y,r] of [[-48,-24,18],[-39,18,13],[-10,6,15]])at(x,y,.11*t,()=>{
    const offset=r===18?0:r===13?2.1:4.2;
    const {lean,curl,lift}=firelight(d,offset),flare=pulseAt(phase,offset,5);
    const length=phase===undefined?r*t:14*lift+17*flare;
    oval('#261f30',0,0,r+6);
    hook('#f2641d',r*(2+.34*flare),-4,0,-45,10*lean,-63-length,phase===undefined?-16*t:22*lean+9*curl);
    halo('#ff7a20',-4,0,41+10*flare);fleck('#ffda60',0,0,r*(.8+.32*flare));
    shedEmber(d,-56,13*lean,offset,43,5);
  });
  pair(()=>{halo('#ff640f',52,15,21);fleck('#ffce57',54,15,8)});
}
function tick(d:Brush){
  const {t,pair,cord,hook,oval,b,l,fleck,gem}=d;
  pair(s=>{
    for(let j=-1;j<=1;j++){
      const step=d.stride===undefined?undefined:footfall(d.stride,s,j+1,.25);
      const feel=pulseAt(d.phase,2+j*.8+s*.48,7);
      const x=56*j+(step?20*step.reach:t*s*11),y=73-6*j-14*(step?.lift??0)-9*feel;
      cord(iron,11,j*24,6,x,y);oval(sage,x,y,10);
      hook(light,8,x,y,x-8+j*18,92-13*feel,x-11+j*27-12*feel,104-26*(step?.lift??0)-11*feel);
    }
  });
  oval(iron,49,0,37,29);pair(()=>fleck('#d7fbdf',69,17,8));
  b(sage,-100,0,-63,-46,26,-53,52,0,20,51,-60,46);
  for(let i=-1;i<=1;i++){
    const click=swayAt(d.phase??d.stride,1.5-i*.96);
    l(iron,6,i*31-32,-39,i*31-12+9*click,-5,i*31-34,37);
  }
  gem(light,-9,0,17);
}
function jar(d:Brush){
  const {t,pair,at,b,p,ring,oval,e,l,gem}=d;
  b('#d1ba89',-107,-40,-46,-73,33,-64,67,0,31,66,-76,71);
  pair(()=>{p(sage,-95,0,-90,49,-71,56,-73,0);l(brass,5,-77,47,-16,57,18,46)});
  oval(iron,28,0,55,66);ring(brass,7,28,0,47,57);
  e('#1c2930',30,0,41,49);
  const pry=pulseAt(d.phase,2.24,4)+.62*pulseAt(d.phase,4.8,11);
  at(-21-12*t-16*pry,-14-8*t,-.19-.17*t-.36*pry,()=>{
    oval(sage,0,0,43,56);ring(light,4,0,0,34,44);gem(brass,0,0,21);
  });
  for(const [x,y,a,delay] of [[38,-31,-1,2.76],[47,14,.3,3.52],[33,50,1.9,5.14]]){
    const reach=pulseAt(d.phase,delay,5);
    const phase=d.phase===undefined?undefined:d.phase*3-delay;
    at(x+7*t+18*reach*Math.cos(a),y+14*reach*Math.sin(a),a+.28*swayAt(phase),()=>{
      tick(phase===undefined?d:{...d,phase,t:Math.sin(phase*2)});
    },.21);
  }
}
study('emberling','Smoulder','coal beetle','three flaring vents in a cracked black shell',9,ember);
study('vault_tick','Hollowborn','vault scavenger','green jointed legs and a slotted brass carapace',9,tick);
study('tick_reliquary','Fixture','tick reliquary','three ticks escaping beneath the tilting lid',21,jar);
