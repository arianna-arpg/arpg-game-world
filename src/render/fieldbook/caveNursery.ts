import {wingBeat} from './wingMotion';
import {study} from './passNineteen';
import {grubRing,pulseAt,swayAt} from './livingMotion';
import {soundWaves} from './soundWaves';
import type {Brush} from './portraitInk';

const violet='#79647d',smoke='#a390a2',coal='#392b41',stone='#927e6c',shale='#5d5451',chalk='#d6c6a7',shell='#f2dfa4',lamp='#a3f6ec';
function bat(d:Brush){
  const {t,bone,at,pair,e,oval,p,b,cord,hook,fleck}=d;
  const w=wingBeat(d.phase,5,.22);
  pair(s=>{
    // The wrist, finger bones and both membrane contours share the bend.
    const dx=21*w.tip,dy=23*w.fold,elbow=14*w.sweep;
    at(8,16,d.phase===undefined?-.32*t:.28*w.sweep+.08*s*w.bank,()=>{
      b(coal,16,-5,35+elbow,38,24+elbow,81,-43+dx,128-dy,-25+dx*.6,80,-63+dx*.4,87-dy*.4,-35,56,-68,39,-32,24,-42,5);
      p(violet,16,2,26+elbow,48,17+elbow,81,-38+dx,122-dy,-17+dx*.6,76,-54+dx*.4,81-dy*.4,-26,51,-57,39,-22,22);
      cord(smoke,5,16,0,37+elbow,54,-39+dx,122-dy);
      for(const [u,v] of [[-52+dx*.4,80-dy*.4],[-55,39],[-42+dx,110-dy]])hook(smoke,5,22+elbow*.7,39,1,47,u,v);
    },1,1-.4*w.fold);
  });
  hook(coal,15,-35,0,-60,5*w.bank,-84,11*w.tip);
  oval(violet,-7,0,54,23);
  oval(coal,37,0,29,24);
  pair(s=>{
    const listen=13*pulseAt(d.phase,s*.63,9);
    b(violet,19,12,9,30,-1+listen,55,37,33,39,19);
    hook('#d48b9e',10,27,23,19,34,5+listen,48);
    fleck('#ffb493',50,13,6);hook(bone,5,57,5,67,7,67,14);
  });
  e('#b97982',62,0,5,7);
}
function flight(d:Brush){
  const {t,at,phase}=d;
  if(phase!==undefined){
    // Offset two short flights. Follow the tangent through each bank
    // and tuck into the twigs on the near side of the arc.
    for(const side of [-1,1]){
      const a=phase+(side>0?0:2.77);
      const h=.5-.5*Math.cos(a),s=Math.sin(a);
      const angle=Math.atan2(side*(25*s+25*Math.cos(a)),39*s);
      at(17+78*h,side*(11+50*h+25*s),angle,()=>{
        d.c.globalAlpha*=Math.min(1,5*h);
        bat({...d,phase:3*a});
      },.13+.18*h);
    }
    return;
  }
  if(t===0)return;
  // A still nest at rest. Its two inhabitants peel away as the colony wakes.
  for(const j of [-1,1])at(27+57*Math.abs(t),j*(21+54*Math.abs(t)),j*.72,()=>bat(d),Math.abs(t)*.24);
}
function grub(d:Brush){
  const {t,bone,glow,at,pair,oval,p,hook,fleck}=d;
  for(let j=0;j<5;j++){
    const {shift,swell}=grubRing(d.phase,d.stride,j);
    const pose=d.stride===undefined&&d.phase===undefined?t:0;
    const x=-75+j*29+shift,y=pose*(j-3)**2*4;
    at(x,y,.14*pose*(j-3)+.34*swell,()=>{
      oval(stone,0,0,30,39);
      p(chalk,-23,-19,-4,-38,13,-31,22,-3,12,34,-6,39,-26,18);
      p('#b2a080',-20,15,0,6,19,-3,12,31,-6,38);
      pair(()=>hook(bone,6,8,29,-4,47,8-shift,54+30*swell));
    },1,1+.42*swell);
  }
  const jaw=d.phase===undefined?9*t:3*pulseAt(d.phase,2.5);
  at(grubRing(d.phase,d.stride,4).shift,0,0,()=>{
    oval(shale,66,0,30,28);
    pair(()=>{hook('#ce9053',13,72,17,106,42,116,4+jaw);fleck(glow,80,17,5)});
  });
}
function clutch(d:Brush){
  const {t,bone,at,e,oval,l,hook}=d;
  for(let i=0;i<18;i++)at(0,0,i*.349,()=>{
    hook(i%2?stone:'#a07743',9,58,-47,93,1,66,60);
    if(i%3===0)hook(chalk,5,61,-22,79,8,113,29);
  });
  for(const [x,y,r] of [[-31,-29,33],[-40,20,27],[6,39,23],[34,-19,36],[12,7,28]]){
    const knock=pulseAt(d.phase,x*.06+y*.03,11);
    at(x,y-6*knock,t*x*.004+.21*knock,()=>{oval(shell,0,0,r*1.19,r,-.28);e(bone,-5,-r*.49,r*.55,4)});
  }
  l(shale,4,10,-18,14,-6,6,-2,16,6,5,17);
}
function lurker(d:Brush){
  const {t,at,pair,oval,p,hook,fleck}=d;
  oval(shale,-5,0,77,61);
  for(let i=0;i<9;i++){
    const a=.61+i*.633;
    at(0,0,a,()=>{
      const u=91+19*(i%3)+8*pulseAt(d.phase,i*.21,6);
      p(stone,36,-28,u,8,45,30,22,3);
      p(chalk,36,-28,u,8,49,2);
      p(shale,45,30,u,8,49,2);
    });
  }
  at(38+6*t,0,0,()=>{
    p(coal,-47,0,-19,-38,28,-36,59,0,28,36,-19,38);
    pair(()=>at(0,0,.31*pulseAt(d.phase,2.4,6),()=>{
      p(stone,-25,3,-31,34,5,50,56,23,20,18);
      for(let i=0;i<4;i++)p(chalk,6+i*12,23,10+i*12,5+i%2*7,17+i*12,23);
      fleck(lamp,-4,30,8+3*pulseAt(d.phase,1.4));
    }));
    hook('#c87565',10,4,0,34,-9,77+29*pulseAt(d.phase,2.7,8),4+13*t);
  });
}
function fisher(d:Brush){
  const {t,bone,pair,oval,b,cord,hook,fleck,halo}=d;
  const blue='#465970',ash='#7a909d';
  pair(s=>{
    const x=55+11*s*t;
    cord(blue,17,2,18,-51,72,x,58);
    oval(ash,x,57,17,12);
    for(let j=0;j<3;j++)hook(bone,7,x+7,50+j*7,x+27,48+8*j,x+34,34+12*j);
    cord(blue,12,-35,17,-86,8,-93,45+s*t*12);hook(chalk,9,-93,43+s*t*12,-81,53+s*t*12,-66,46+s*t*12);
  });
  b(blue,-109,0,-52,-36,16,-39,61,-27,78,0,61,27,16,39,-52,36);
  hook(ash,15,-68,0,-37,-27,27,-11);
  oval('#2f3b51',36,0,41,32);
  pair(()=>{
    fleck(lamp,44,17,6);fleck(lamp,31,20,4);
    hook(bone,8,57,14,76,28,82,10);
  });
  const x=103+14*swayAt(d.phase,1.2),y=-5+19*t+11*swayAt(d.phase,.8);
  const flash=pulseAt(d.phase,1.8,5);
  cord(ash,5,21,0,41,-44,x-2,-34,x,y);
  halo(lamp,x,y,31+25*flash);fleck(lamp,x,y,11+5*flash);
}
function shriek(d:Brush){
  const {t,bone,at,pair,e,oval,ring,p,b,hook,fleck}=d;
  // Cup the ears before the first note, then let each call leave the mouth.
  const listen=pulseAt(d.phase,.66,6),sing=pulseAt(d.phase,1.94,4);
  const open=d.phase===undefined?t:-.83+1.84*sing;
  pair(s=>{
    at(0,23,.11*t-.37*listen+.27*sing+.07*s*swayAt(d.phase,1),()=>{
      b(stone,17,1,29,39,-25,66,-89,85,-39,29,-19,1);
      p('#c88f73',14,11,-11,36,-75,74,-32,21);
      hook(chalk,7,6,17,-25,24,-53,54);
    });
  });
  oval('#ba9068',-11,0,53,42);
  pair(()=>{fleck(coal,14,24,7);hook(bone,6,-33,26,-57,36,-77,6)});
  oval(stone,39,0,31+3*sing,32+5*sing);
  e(coal,47,0,19+5*open,22+6*open);
  if(sing>.001)e('#c88f73',46,0,11*sing,13*sing);
  pair(()=>{for(let i=0;i<3;i++)hook(bone,5,38+8*i,17+6*open,40+8*i,13+6*open,41+8*i,9+6*open)});
  if(d.phase===undefined){
    for(let i=0;i<2;i++)ring(chalk,3,45,0,37+i*17+6*t,45+17*i+6*t,0,-.84,.84);
  }else soundWaves(d,'shriek',55,chalk);
}
study('cave_bat','Cavern','cave bat','scalloped membrane and cupped ears',12,bat);
study('bat_roost','Fixture','broken nest','two diving bats emerge as the twigs shift',13,flight);
study('rockgrub','Cavern','armoured larva','overlapping limestone and hooked jaws',20,grub);
study('grub_clutch','Fixture','egg clutch','pale eggs among broken sticks',21,clutch);
study('stalagmite_lurker','Cavern','rock ambush','a line of ivory needles inside limestone',27,lurker);
study('gloom_fisher','Cavern','torchlight hunter','a glowing lure over raking claws',23,fisher);
study('cavern_shrieker','Cavern','watcher of the cave','broad listening ears and a pulsing shout',16,shriek);
