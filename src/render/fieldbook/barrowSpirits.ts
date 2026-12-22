import {study} from './passTwenty';
import {footfall,processionStep,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';

const frost='#acf2ff',slate='#536682',pale='#c3bfc3';
function polter(d:Brush){
  const {t,at,p,b,cord,hook,halo,ring,e,gold}=d;
  halo('#afa5ed',0,0,83);
  // Debris recoils from the spirit in a loose cascade.
  for(let i=0;i<5;i++)at(0,0,i*1.257+t*.48,()=>{
    const kick=pulseAt(d.phase,i*.91,8);
    const radius=85+24*kick;
    ring(slate,3,0,0,radius+1,radius+1,0,-.69,-.34);
    at(radius,0,i+t*.9+(i%2?1:-1)*kick,()=>{
      if(i===1){ring(gold,6,0,-14,9);cord(gold,5,0,-5,0,21,10,21);return}
      if(i%2){p('#8d5942',-8,-27,12,-23,7,27,-9,19);hook('#dc9f71',5,-4,14,4,-16,-3,-22)}
      else p(pale,-9,-13,13,-5,-5,19);
    });
  });
  b('#544664',-63,34,-17,-37,35,-34,61,1,21,33);
  d.pair(()=>{hook('#c8c6ff',10,-23,23,-34,52,34,52-10*t);e(frost,30,15,11,6,-.32)});
}
function banshee(d:Brush){
  const {t,pair,at,p,b,hook,e,cord,l,dark}=d;
  const wail=pulseAt(d.phase,1.6,4);
  pair(()=>{
    p('#836a98',24,19,-43,74,-26,43,-104,60,-74,24,-131,9+t*15,11,-4);
    for(let i=0;i<3;i++){
      const blow=pulseAt(d.phase,2+i*.4,3);
      hook('#cfbcdd',13,18,17+i*8,-41,16+i*17,-115+i*18-18*blow,5+i*27+10*t+22*blow);
    }
    cord(pale,9,4,35,8,73,58+13*t,78);
    for(let i=-1;i<=1;i++)hook('#e7d4d4',5,55+13*t,79,74,79+i*13,82+10*t,74+14*i);
  });
  b('#a993bf',-45,-5,-10,-63,54,-39,77,4,43,43,-22,54);
  at(39+4*t,0,0,()=>{
    b('#decfdd',-34,-4,0,-39,47,-24,57,0,38,27,-8,32);
    pair(()=>{hook('#765483',7,-9,24,-37,44,-71,42+12*t);e(dark,10,17,10,6,-.23);l('#775276',4,4,16,-17,11)});
    e(dark,35,0,12+5*t+5*wail,14+6*t+7*wail);
    if(wail>.02)d.ring(frost,2*wail,35,0,12+5*t,14+6*t+4*wail);
  });
}
function wight(d:Brush){
  const {t,at,pair,p,b,hook,cord,oval,e,l,bone,dark,gold}=d;
  const beat=d.phase??d.stride,brace=pulseAt(d.phase,2.84,3);
  const fold=13*swayAt(beat,1.26);
  processionStep(d,'#393944',46);
  p('#393944',25,-45,-97,-53+fold,-68,-24,-120,4+fold,-71,16,-90,56+fold,38,43);
  pair(s=>{
    for(let i=0;i<4;i++){
      const open=pulseAt(beat,2.03+.39*i,6);
      hook(bone,7,-11-i*18,1,-26-i*18,34+8*open,1-i*17,34+9*open);
      if(open>.01)d.halo(frost,-15-17*i,19,17*open);
    }
    const x=40+s*8*t+(s<0?29:-24)*brace,y=69-9*brace;
    cord(bone,8,11,39,-9,62,x,y);
    oval(bone,x,y,9,7);
    if(s<0)for(let i=-1;i<=1;i++)hook(bone,4,x+4,y+i*4,56+29*brace,y+i*9,63+29*brace,y-4+i*(8+6*brace));
    oval('#726f6a',8,42,22,16,.45);l(gold,4,-8,42,4,55,17,54);
  });
  at(40+(beat===undefined?0:8*t)-24*brace,69-9*brace,.72*brace+.17*swayAt(d.stride,.3),()=>{
    cord('#845637',7,-33,6,9,-2);p('#bfd4e0',5,-10,82+(beat===undefined?11*t:0),-21,63,-4,8,6);
    p(gold,3,-21,14,15,2,12);
  });
  at(-8*brace,0,-.31*brace+.1*swayAt(d.stride,.82),()=>{
    b(bone,12,-29,52,-42,67,-20,81,-15,81,16,65,18,53,41,2,21);
    pair(()=>{
      e(dark,51,16,11,9);e(frost,53,16,4);
      for(let j=0;j<2;j++)l('#6b544d',3,70,4+j*8,82,4+j*8);
    });
    p('#b98744',26,-35,-19,-44,1,-20,-22,0,2,21,-19,44,26,35,12,0);
    l(gold,5,24,-34,15,0,24,34);
  });
}
export function veil(d:Brush,x:number,r:number,col:string){
  const {t,at,pair,hook,b,e,glow,halo}=d;
  at(x,0,.08*t,()=>{
    b(col,-62,-4,-33,-42,13,-47,49,-25,53,14,31,43,-21,48);
    b('#171d2e',-3,-3,22,-37,51,-24,56,20,27,32);
    pair(()=>{hook('#93b2be',6,-23,36,24,56,49,14);halo(glow,33,13,11);e(glow,33,13,5,4)});
  },r);
}
function lorn(d:Brush){
  const {t,pair,hook,cord,p}=d;
  pair(s=>{
    const wake=s*swayAt(d.phase,1.27),reach=pulseAt(d.phase,2.6+s*1.48,4);
    p('#384462',21,0,-32,49,-92,64+12*t*s+17*wake,-70,32+12*wake,-121+12*wake,21-17*wake,-101,6);
    hook(slate,14,-13,15,-53,36+9*wake,-109,28+19*s*t+16*wake);
    const x=26*reach-7*s*t*reach,y=11*reach;
    const wrist=66+8*t+x;
    cord(slate,11,5,35,11+10*reach,70,wrist,53-y);
    for(let j=0;j<3;j++){
      const grasp=pulseAt(d.phase,3.28+s*1.48+.21*j,7);
      const root=d.phase===undefined?55:wrist-5;
      hook('#a2bdcb',5,root,57-y,73+x+11*grasp,59-j*9-y,87+9*t+x-16*grasp,52-j*9-y-12*grasp);
    }
  });
  veil(d,25+8*swayAt(d.phase,1.6),1,slate);
}
function hauler(d:Brush){
  const {t,pair,b,cord,oval,e,hook,at,ring,l,glow}=d;
  const skin='#688989',rust='#b48a63';
  const phase=d.phase??d.stride;
  const brace=pulseAt(d.phase,2.6,6)+.55*pulseAt(d.stride,1.65);
  const grip=52+15*t-19*brace;
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const x=s>0?grip:52-15*t+9*brace;
    cord('#46525e',24,-10,20,-58,31,step?-82+24*step.reach:-82+11*s*t,step?49-13*step.lift:47);
    cord(skin,17,22,37,-4,77,x,73);
    oval(skin,x,73,14,12);
  });
  b('#40525b',-90,0,-48,-55,35,-60,51,-22,48,43,-31,58);
  // Both shoulders carry the chain. Only its middle sags under the weight.
  if(phase===undefined){
    for(let j=0;j<6;j++)ring('#a1a7a7',4,-48+j*9,-41+j*17,12,7,1);
  }else{
    const sag=11+9*swayAt(phase,1.36);
    for(let j=0;j<=6;j++){
      const u=j/6,a=Math.PI*u,angle=Math.atan2(85,45-sag*Math.PI*Math.cos(a));
      ring('#a1a7a7',4,-48+45*u-sag*Math.sin(a),-41+85*u,12,j%2?5:7,angle);
    }
  }
  at(grip,73,-.24-.11*t+.29*brace-.16*swayAt(phase,1.32),()=>{
    cord('#876448',8,-91,0,58,0);hook('#cbcac0',12,52,0,95,0,70,-25);
    l(rust,12,-6,0,12,0);
  });
  b(skin,-11,-21,26,-44,76,-36,87,18,46,39,17,27);
  l('#9bb5a1',4,-1,-18,28,-34,52,-26);
  for(let i=0;i<3;i++)l('#a6bea7',4,67+i%2*3,-7+i*6,78,-9+i*7);
  pair(()=>{e('#2b3543',58,17,12,8);e(glow,61,18,5);hook('#334657',7,52,20,29,41,-19,29)});
  l('#2b3543',6,73,-12,65,2,76,13);
}
study('poltergeist','Undead','flying debris','a door key, wood and shards in a crooked orbit',17,polter);
study('banshee','Undead','mourning veil','a widening shriek and streaming ivory hair',21,banshee);
study('barrow_wight','Undead','barrow guard','a broken burial diadem and four exposed ribs',20,wight);
study('lorn_shade','Riverbound','adrift spirit','a ragged wake and two grasping hands',15,lorn);
study('drowned_hauler','Riverbound','drowned laborer','a rusted gaff and chain across a broad back',24,hauler);
