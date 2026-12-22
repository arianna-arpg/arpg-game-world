import {wingBeat} from './wingMotion';
import {study} from './passTwenty';
import {cycleProgress,footfall,processionStep,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';
import {cowl} from './wickRoad';

const bruise='#332c43',iron='#565167',brass='#b59056',wax='#fff2c4';
function shepherd(d:Brush){
  const {t,pair,p,cord,oval,ring,hook,e,gold}=d;
  p(bruise,17,-53,-94,-59,-75,-22,-115,7,-87,56,14,53);
  pair(s=>{
    cord(iron,19,18,30,-5,74,50+t*s*9,69);
    oval(bruise,50+t*s*9,69,13);
    hook('#998584',8,-22,24,-63,27,-102,50);
  });
  for(let i=0;i<3;i++)hook('#a48889',7,-67+15*i,-53,-46+15*i,1,-67+15*i,54);
  cowl(d,30,0,1.14);
  d.at(49+9*t,69,-.06+.09*t+.14*swayAt(d.phase,.87),()=>{
    cord('#876240',8,-141,0,36,0);
    ring(gold,7,36,-16,17,18,-.22,.9,5.97);
    e(wax,41,-17,6);
  });
  const x=d.phase===undefined?51:51-9*t,y=-67+7*swayAt(d.phase,1.4);
  const twist=swayAt(d.phase,1.7);
  ring('#7e6c8d',5,x,y,20,17,t);
  ring('#b9a6c7',3,x,y,7+5*twist,17,t+.38*twist);
}
function crow(d:Brush){
  const {t,pair,at,oval,hook,p,fleck,gold}=d;
  const w=wingBeat(d.phase,4,.6);
  pair(s=>at(0,16,d.phase===undefined ? .23*t : .27*w.sweep+.11*s*w.bank,()=>{
    p('#2b283a',35,-12,32,51,-6+12*w.tip,99-11*w.fold,-49,47,-59,2);
    for(let i=0;i<6;i++)hook(i%2?'#443b59':'#322e45',16,13-i*10,21,8-i*17,90-i*6,-16-i*(18+3*w.fan)+18*w.tip,126-12*i-15*w.fold);
    hook('#665e89',9,21,5,39,62,-11+12*w.tip,97-11*w.fold);
  },1,d.phase===undefined ? .91+.22*t : 1-.4*w.fold));
  p('#211e30',-19,0,-122,-34-9*w.fan+13*w.bank,-112,13*w.bank,-122,34+9*w.fan+13*w.bank);
  oval('#39354c',1,0,66,24);
  hook('#666184',8,-1,0,-49,2,-103,-5);
  const turn=.19*(pulseAt(d.phase,1.2,6)-pulseAt(d.phase,4.4,8));
  at(58,0,turn,()=>{
    oval('#292637',0,0,32,25);
    p('#766877',17,-9,68,0,17,11);
    pair(()=>fleck(gold,12,14,6));
  });
}
function hag(d:Brush){
  const {t,pair,at,b,hook,oval,cord,e,l,dark,bone}=d;
  const beat=d.phase??d.stride,beckon=pulseAt(d.phase,2.87,3);
  const staff=d.stride===undefined?11*t+13*beckon:23*Math.cos(d.stride-.42);
  processionStep(d,'#ada96a',54);
  b('#636543',-114,-35,-44,-58,34,-42,31,49,-67,58);
  pair(s=>{
    const x=43+s*staff;
    hook('#ada96a',9,-9,32,-33,51,-107,34+9*s*swayAt(beat,1.1));
    cord('#72734b',16,10,26,-8,68,x,66);
    oval('#aa996e',x,66,11);
  });
  at(44+staff,66,-.17+.1*t-.19*beckon,()=>{
    cord('#8a613b',9,-132,0,38,0);oval(bone,48,0,20,15);
    pair(s=>{
      e(dark,52,7,6,4);
      if(d.phase===undefined)return;
      const u=cycleProgress(d.phase,1.1+.39*s)*2.84;
      if(u<1)at(52,7,0,()=>{
        const r=1-u;
        d.c.globalAlpha*=Math.sin(Math.PI*u);
        for(let j=0;j<4;j++){
          const v=r+j*.044;
          d.fleck('#d4efbd',58*v,26*v+10*Math.sin(7*v),4-j);
        }
      });
      const caught=pulseAt(d.phase,3.32+.39*s,12);
      at(52,7,0,()=>{
        d.c.globalAlpha*=caught;
        d.halo('#a1f6c5',0,0,18);e('#dbffe3',0,0,4);
      });
    });l(dark,4,64,0,69,0);
  });
  hook('#90924e',8,-79,34,-38,11,-28,-34);
  for(let j=0;j<3;j++)l('#cdc187',4,-83+11*j,22,-69+11*j,28);
  b('#818052',-57,8,2,-56,49,-48,85,2,35,51,-13,40);
  at(6*beckon,0,.33*beckon+.08*swayAt(d.stride,.7),()=>{
    b('#ac9a6c',13,-14,49,-29,74,-18,76,20,43,28);
    pair(s=>{
      e(dark,51,14,9,6);e('#f3e277',54,14,4);
      for(let j=0;j<3;j++)hook(j%2?'#b5aa91':'#d5c9aa',6,36,26+j*4,-11,59,-53,
        42+j*7+10*t+7*s*swayAt(beat,1+j*.47));
    });
    hook('#c6ab77',13,55,0,117,0,91,15+5*t);
  });
}
function hollow(d:Brush){
  const {t,at,halo,ring,e,p,hook,l,dark}=d;
  const copper='#b76130',light='#f9a94d';
  const draft=swayAt(d.phase,1.3);
  const flicker=pulseAt(d.phase,2,5)+.6*pulseAt(d.phase,3.2,13);
  halo(light,0,0,114+20*draft);
  ring(brass,7,-63,0,38,43);
  at(0,0,t*.12,()=>{
    ring(copper,5,1,0,82,56,.55+.25*draft);ring(copper,5,1,0,82,56,-.55-.25*draft);
    p(copper,-68,-33,42,-45,74,0,42,45,-68,33);
    p(light,-41,-30,30,-34,58,0,30,34,-41,30);
    halo('#ffe588',2,0,65+19*flicker);
    hook(wax,33+9*flicker,28,0,-15,-8+10*draft,-53-15*flicker,9+18*t-14*draft);
    d.pair(()=>{e(dark,29,13,7,5,-.34);l('#e29649',6,-49,28,32,34)});
    l(copper,9,-50,33,-50,-33);
  });
}
function rider(d:Brush){
  const {t,phase,stride,at,pair,hook,cord,b,p,e,oval,l}=d;
  const beat=stride??phase,turn=pulseAt(phase,2,4)-.75*pulseAt(phase,4.4,6);
  const rise=swayAt(stride,.4),lag=swayAt(beat,1.25);
  const head=5*turn+6*rise,seat=3*turn-4*rise;
  for(let i=-1;i<=1;i++)hook(bruise,23,-67,10*i,-123,23*i+9*lag,-151,30*i+t*22+12*swayAt(beat,2+i*.35));
  oval('#4b4152',-22,0,80,34);
  pair(s=>{
    const fore=stride===undefined?null:footfall(stride,s,0);
    const hind=stride===undefined?null:footfall(stride,s,1,.75);
    const f=fore?fore.reach:phase===undefined?s*t:0,h=hind?hind.reach:phase===undefined?s*t:0;
    const lift=fore?.lift??0;
    cord(iron,13,-43,23,-79+h*13,39,-99+h*12,38-13*(hind?.lift??0));
    cord(iron,12,28,17,64+f*17,39,86+f*19,33-11*lift);
    p(bruise,46,7,64,27,58,7);
  });
  b(iron,8,0,62+head,-24,126+head,-14,126+head,15,69+head,21);
  pair(s=>{
    const fore=stride===undefined?null:footfall(stride,s,0);
    const f=fore?fore.reach:phase===undefined?s*t:0;
    hook('#888097',10,49+head,13,66+head,41,32+head,25);
    p('#888097',78+head,12,55+head,31,60+head,11);
    oval('#756477',87+f*19,34-11*(fore?.lift??0),9,6);
    hook('#755c77',10,11,17,-49,44,-93,27+9*s*t+9*s*lag);
  });
  oval('#302639',119+head,0,10,14);
  pair(()=>{e('#c5cfff',87+head,12,5);hook('#b1a489',4,113+head,14,87,26+3*lag,10+seat,34)});
  // The reins end at the seat. Rotate the weapon around the gloved hand.
  at(seat,0,0,()=>{
    p('#302839',-1,0,-22,41,-108,28+16*lag,-79,0,-97,-40+14*lag,-13,-37);
    cowl(d,3,1,.78);
    at(-7,-52,.15*turn+.12*swayAt(stride,1.4),()=>{
      const shift=beat===undefined?12*t:0;
      cord('#80604e',7,-92,6,1,0,91+shift,-9);
      hook('#c3c6cf',14,91+shift,-9,59,-66,-14,-46);
    });
    cord('#695d79',10,-2,-20,-7,-52);oval(brass,-7,-52,9);
    l(brass,8,-21,-50,-3,-53);
  });
}
study('hollow_shepherd','Gloamborn','shepherd of shades','a bone binding and an empty spirit cage',27,shepherd);
study('carrion_crow','Wild','black corvid','a long straight bill and splayed flight feathers',12,crow);
study('grave_hag','Undead','grave crone','a hooked nose under a mossy hood and a skull staff',20,hag);
study('hollow_lantern','Undead','living lantern','two copper guards enclose a watchful flame',17,hollow);
study('dusk_rider','Undead','mounted reaper','a split riding cloak and a scythe beside the horse',29,rider);
