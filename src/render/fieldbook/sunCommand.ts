import {study} from './passNineteen';
import type {Brush} from './portraitInk';
import {crusadeBoot,sunburst} from './crusadeLine';
import {golemStep,gripPoint,pulseAt,swayAt} from './livingMotion';

const blue='#384763',steel='#a7b9c7',ivory='#f7edcf',red='#aa3334',wine='#702c3a',wood='#855338';
// Keep the gold sun and bright cloth of the first rank. The commander's wings
// are enamel helmet ornaments, with the field sign visible on his red mantle.
function command(d:Brush,n:number){
  const {t,gold,at,pair,layer,oval,ring,p,b,l,cord,hook,gem}=d;
  const banner=n===0,marshal=n===2;
  const time=d.phase??d.stride;
  const active=time!==undefined&&(banner||marshal);
  const lift=banner?pulseAt(d.phase,2.54,4):0,salute=marshal?pulseAt(d.phase,2.69,4):0;
  const pole=63+6*t+17*lift,lean=.16*swayAt(d.phase,.84)+.104*swayAt(d.stride,.38);
  const reach=(s:number)=>marshal&&d.stride!==undefined?16*golemStep(d.stride,s).swing:9*t*s+s*13*salute;
  pair(s=>{
    if(active)crusadeBoot(d,s,'#68463b',-52+13*s*t,25,.19*s);
    else oval('#68463b',-52+13*s*t,25,26,14,.19*s);
    if(!banner){
      const y=42+s*11*t+(marshal?13*swayAt(time,1.17+s*.33):0);
      b(marshal?wine:ivory,26,26,-9,56,-75,y+25,-117,y+16,-81,19,-41,7);
      hook(marshal?red:'#d3b787',18,-8,37,-63,29,-109,y+15);
      hook(gold,5,-11,46,-68,57,-105,y+17);
    }
  });
  oval(blue,-5,0,59,47);
  pair(s=>{
    const grip=gripPoint(pole,0,lean,0,s*62);
    const x=banner?grip.x:45+reach(s),y=banner&&active?s*grip.y:63;
    cord(steel,19,-8,35,9,68,x,y);
    oval(blue,x,y,15,14);
    oval(marshal?gold:steel,-9,45,29,23,.49);
    ring(ivory,5,-9,45,24,19,.49,.25,3.46);
    if(!banner)l(blue,4,-24,27,-11,52,13,60);
  });
  p(marshal?red:ivory,8,29,-63,30,-83,18,-71,0,-83,-18,-63,-30,8,-29);
  pair(()=>l(gold,3,-73,18,-60,24,-16,23));
  sunburst(d,-41,0,1);
  if(banner){
    at(pole,0,lean,()=>{
      const wind=d.stride===undefined?14:19;
      const fold=wind*swayAt(time,1.12),tail=wind*swayAt(time,2.27);
      const lower=active?tail:9*t,upper=active?wind*swayAt(time,2.79):12*t;
      p(red,1,-54,-68,-60+fold,-164,-49+lower,-130,-76+lower,-174,-104+upper,-69,-112+fold,2,-102);
      hook(wine,12,-11,-60,-79,-76+fold,-153,-55+(active?tail:10*t));
      l(gold,4,0,-99,-71,-108+fold,-157,-102+upper);
      // The painted sun rolls with the central fold, inside the fork.
      sunburst(d,-79,-82+(active?fold*.84:3*t),1.13);
      cord(wood,9,0,85,0,-116);gem(gold,0,-121,13,1.57);
      pair(()=>{oval(blue,0,62,12,11);l(ivory,3,5,57,5,67)});
    });
  }else{
    at(45+reach(-1),-63,-.11+.12*t-.62*salute,()=>{
      cord(wood,8,-16,0,52,0);
      if(marshal){
        p(steel,6,-8,61,-8,91,0,60,8,6,8);
        p(ivory,7,-7,61,-7,91,0,7,0);
        l(gold,7,4,-19,4,19);gem(red,4,0,7);
      }else{
        pair(()=>p(steel,28,0,35,18,51,21,64,8,64,0));
        sunburst(d,47,0,.81);
      }
    });
    layer('board',()=>at(43+reach(1),72,.12*t+.18*salute,()=>{
      p(gold,-48,0,-10,-29,28,-26,40,0,28,26,-10,29);
      p(marshal?red:ivory,-40,0,-10,-23,24,-21,34,0,24,21,-10,23);
      sunburst(d,3,0,1.02);
      if(salute>.01)d.halo(gold,3,0,38*salute);
    }));
  }
  layer('head',()=>at(banner?16:21,0,.055*t-.19*salute,()=>{
    if(marshal)hook(red,20,-9,0,-46,-12,-98,7+t*9+12*swayAt(time,1.7));
    oval(steel,0,0,33,30);
    pair(()=>{
      p(blue,12,27,24,5,32,4,29,18);
      l(ivory,2.6,26,7,20,20);
      if(marshal){
        hook(gold,16,-1,25,-12,46,-49,41);
        hook(ivory,8,1,23,-7,38,-42,41);
      }
    });
    l(gold,6,-27,0,31,0);hook(ivory,7,-25,-2,-15,-17,0,-20);
    if(marshal)gem(red,-4,0,10);
  }));
}
study('crusade_standard_bearer','Iron Crusade','rally standard','a forked field banner held with both hands',23,d=>command(d,0));
study('crusade_templar','Iron Crusade','templar','an ivory kite shield and sweeping surcoat',26,d=>command(d,1));
study('crusade_marshal','Iron Crusade','march commander','red mantle and enamel helmet wings',42,d=>command(d,2));
