import {study} from './passSixteen';
import {footfall,pulseAt,swayAt} from './livingMotion';
import {wingBeat} from './wingMotion';
import type {Brush} from './portraitInk';
import {cranium,ribs,limbs} from './bladeCourt';

const sour='#d7f15e',lichen='#7d9941',violet='#a17aca',steel='#66617a',silver='#bcb5bf',plum='#513956';
function gloam(d:Brush){
  const {t,dark,glow,at,pair,p,b,l,hook}=d;
  pair(s=>{
    for(let i=0;i<3;i++){
      const y=i*21+10*t*s;
      const delay=i*.72+s*.36;
      const curl=swayAt(d.phase,delay+2.3);
      hook(i===1?lichen:sour,14-i*3,21,i*13,-35,y-6+16*s*swayAt(d.phase,delay),
        -139+24*i+s*7+9*curl,y+9+32*s*curl);
    }
    const fan=swayAt(d.phase,1.2+.45*s);
    p(lichen,15,16,-67+10*fan,81+9*t*s+11*fan,-43,37,-89,44+10*fan,-29,8);
    hook(sour,9,14,20,-33,34,-60+10*fan,72+10*t*s+11*fan);
  });
  ribs(d,-1,4,.77);
  at(35+t*7,5*swayAt(d.phase,1.4),.1*t,()=>{
    b(sour,-78,5,-10,-57,36,-37,55,0,31,38,-4,48,-49,28);
    p(lichen,-52,4,-13,-10,-2,0,-12,10);
    b(dark,4,0,20,-36,37,-27,48,0,37,27,20,36);
    pair(()=>{hook(glow,9+5*pulseAt(d.phase,3.6),31,8,34,16,24,19);l(lichen,3,9,30,-7,25,-26,28)});
  });
}
function knight(d:Brush){
  const {t,dark,at,pair,e,p,l,cord,hook,gem}=d;
  pair(s=>{
    const y=s*t*13;
    p(plum,21,11,-51,82+y,-44,54,-123,53+y,-103,21,-135,y,-5,-8);
    l(violet,4,-33,31,-95,43+y);
  });
  ribs(d,-25,4,.95);
  limbs(d,s=>s>0?[33+t*19,70,-.16-.21*t]:[38-t*9,56,.18],s=>{
    if(s>0){
      cord('#724741',7,-21,0,37,0);
      p(silver,23,0,44,-14,119,-10,146,0,119,10,44,14);
      p(steel,24,0,143,0,115,10,41,14);
      p('#8b7187',41,-26,30,0,41,26,21,16,17,0,21,-16);gem(violet,29,0,11);
    }else p(steel,-25,-9,-15,15,1,12,4,-10);
  });
  pair(()=>{
    p(steel,-41,17,-60,52,-24,78,1,63,11,33);
    p('#494359',-29,31,-22,67,6,57,18,40,3,24);
    l(silver,4,-57,52,-28,71,-21,68);
    gem(violet,-13,47,10,1.3);
  });
  at(26+4*t,0,-.09*t,()=>{
    cranium(d,violet,.91);
    pair(()=>{
      p(steel,-51,1,-36,30,3,36,30,26,25,20,5,19,9,5);
      l(silver,4,-22,28,11,28,27,24);
      e(dark,14,13,13,5,-.18);l('#ecc1ff',5,10,14,25,11);
    });
    p('#92889e',-78,0,-26,-12,8,-7,35,0,8,7,-26,12);
    hook('#b276dc',13,-20,0,-62,-12,-120,4*t);
  });
}
function finger(d:Brush){
  const {t,at,pair,oval,p,b,l,cord,hook,gaze,gem}=d;
  p(plum,14,-34,-102,-52,-65,-15,-129,9*t,-60,18,-80,49,21,32);
  oval('#784e98',-17,0,58,39);
  pair(s=>{
    hook('#b392ca',16,-19,24,-54,55,-113,39+12*t*s);
    const side=s>0?0:Math.PI;
    const cast=pulseAt(d.phase,1.86+side,5);
    gem('#d2f198',-82+21*cast,67+14*s*t+19*cast,10+6*cast,.67+.72*swayAt(d.phase,side));
    const hand=14+17*t+19*cast;
    cord(violet,16,-24,20,-42,62,hand-8,73);
    at(hand,73,-.22*t*s-.22*cast,()=>{
      oval('#abbe8b',0,0,27,23);
      hook('#d1e7a7',14,1,-11,21,-40,41,-34);
      for(let i=0;i<4;i++){
        const curl=pulseAt(d.phase,side+.7+i*.48,9);
        const x=57-(i-1)**2*4-13*curl,y=(i-1.5)*(15+5*t+5*cast);
        cord('#bfd598',8,13,(i-1.5)*9,x,y);
        hook('#e7f1ba',9,x,y,x+32-13*curl,y*1.55+14*curl,x+44-44*curl,y*1.55-13-7*curl);
      }
      l('#ebffcc',4,-14,0,-2,7,8,-2);
    });
  });
  b(violet,-18,0,0,-37,40,-33,62,0,42,33,3,36);
  p(plum,12,0,33,-17,56,0,33,17);
  gaze(35,0,12,'#d0ed76',true,d.phase);
  l(sour,3,-55,-3,-32,4,-24,-5,11,0);
}
function siege(d:Brush){
  const {t,dark,bone,gold,glow,at,pair,oval,ring,p,b,l,cord,hook,fleck}=d;
  // Keep the perch level for the crew. The hammer trails its shoulder
  // while the two horns and the lower jaw ride the same turning skull.
  const {stride,phase}=d,heave=swayAt(phase??stride,1.27);
  if(stride!==undefined)pair(s=>{
    const {reach,lift}=footfall(stride,s,0);
    at(-34+41*reach,52-15*lift,.13*reach,()=>{
      oval('#653f37',0,0,30,19);
      for(let j=-1;j<2;j++)hook(bone,10,18,j*9,28,j*9,34,j*12);
    });
  });
  oval('#946349',-14,0,74,59);
  pair(s=>{
    const u=42+s*t*16-23*s*swayAt(stride,-1.32);
    const y=71-7*s*swayAt(stride)+9*pulseAt(phase,2.2,5);
    cord('#ac7351',26,-9,40,2,y,u,y-4);
    if(s>0)at(u,y+7,-.035-.09*t+.25*heave,()=>{
      cord('#774530',10,-44,0,63,0);
      p('#938994',46,-33,77,-33,85,-23,85,29,50,34,42,24);
      p(silver,46,-33,77,-33,82,-23,54,-20,52,31,44,24);
      l(steel,5,62,-8,65,24);
    });
    oval('#b78258',u,y,16);
    p('#918890',-50,30,-44,69,-10,79,8,60,0,32);
    fleck(silver,-29,61,6);
    hook(bone,14,-9,54,-33,52,-58,92);
  });
  // The hollow between two raised saddle rails is the rider's perch.
  p('#563a36',-91,-36,-37,-37,-17,-21,-17,21,-37,37,-91,36);
  pair(()=>{cord('#b17c48',9,-92,30,-53,31,-22,22);fleck(gold,-79,29,4)});
  l('#915c3f',6,-80,-23,-76,1,-80,23);
  at(47+4*t+8*pulseAt(phase,2.4),6*heave,.06*t+.16*heave,()=>{
    b('#925035',-55,0,-44,-37,7,-40,41,-26,46,26,-14,45,-44,28);
    pair(()=>{
      ring('#4d3832',21,-20,49,27,27,.3,-.84,4.6);
      ring('#d4b38b',15,-20,49,27,27,.3,-.84,4.6);
      hook(bone,13,7,48,7,70,-23,64);
      l(bone,3,-45,47,-38,66,-16,76);
      p(dark,-13,24,19,20,25,7,9,5);fleck(glow,14,14,5);
      hook('#d39b66',11,6,10,-15,13,-32,29);
    });
    b(dark,24,-25,50,-27,63,0,49,27,23,25,36,0);
    pair(()=>{for(let i=0;i<3;i++)hook(bone,7,50-i*2,5+8*i,42,7+i*8,34-i*3,8+i*10);
      hook(bone,12,33,24,60,41,65,17)});
    oval('#62372d',27,0,9,12);
  });
}
function darter(d:Brush){
  const {t,dark,bone,glow,at,pair,e,oval,p,l,hook}=d;
  const w=wingBeat(d.phase,6,.93),dart=pulseAt(d.phase,3.16,5);
  const wake=18*swayAt(d.phase,1.48);
  hook('#bd5032',10,-8,0,-100,-40*t+8*w.tip,-124,22*t+wake);
  p('#ff9352',-144,24*t+wake,-113,22*t-11+wake,-120,22*t+10+wake);
  pair(s=>{
    at(-4,15,.26*t+.17*w.sweep+.33*dart,()=>{
      p('#8d3c34',18,-8,-11,88,-32,57,-75,75,-69,42,-118,47+16*w.tip,-61,3);
      p('#e76538',10,0,-13,78,-23,49,-48,25,-94,37+12*w.tip,-38,0);
      l('#ffad5c',3,8,0,-21,17,-70,65);
    },1+.055*w.fan,1-.52*w.fold-.29*dart);
    const dx=10*s*t-23*dart;
    hook('#f88244',12,4,19,20,62-16*dart,64+dx,46-13*dart);
    hook(bone,6,55+dx,47-13*dart,64-23*dart,46-13*dart,74-23*dart,39-13*dart);
  });
  oval('#d9502f',-15,0,43,29);
  at(34+t*9+12*dart,0,.13*t,()=>{
    p('#e65f32',-45,0,-20,-32,21,-27,51,0,21,27,-20,32);
    pair(()=>{
      hook('#573139',17,-6,18,-10,48,-55,66);
      hook(bone,7,-32,54,-39,60,-56,66);
      p(dark,-8,24,13,6,29,8,23,18);e(glow,14,14,6,3,-.56);
      l(dark,4,39,0,31,16,16,23);
      p(bone,30,15,41,18,35,10);
    });
  });
}
function ice(d:Brush){
  const {t,at,pair,oval,p,b,l,fleck}=d;
  pair(s=>{
    for(let i=0;i<3;i++){
      const x=-48+i*42;
      const row=d.phase===undefined?0:Math.sin(d.phase*2+.86*i);
      at(x,39,.22*t*s+.58*row,()=>{
        p('#5785b1',20,-9,7,31,-37,60-i*6,-21,28,-30,0);
        p('#a9e7f5',10,2,4,25,-32,54-i*6,-9,16);
      },1,1-.34*Math.max(0,-row));
    }
  });
  b('#80c2e2',-92,4,-79,-48,-22,-61,49,-58,86,-22,87,27,38,55,-43,60,-83,41);
  pair(()=>{
    for(let i=0;i<3;i++)oval('#b9e6fa',-51+i*38,42-i*5,9-i);
    b('#2c506b',43,17,69,10,80,22,70,29);fleck('#ccfffc',67,20,5);
  });
  for(const [x,y,z] of [[-42,17,34],[24,-11,35],[8,11,64]]){
    at(x+9*pulseAt(d.phase,x*.048,4),y,.06*t+.09*swayAt(d.phase,y*.09),()=>{
      p('#7badd0',14,2,-4,-18,-z,-11,-z-18,0,-z,11,-4,16);
      p('#d6f9fc',11,1,-4,-18,-z,-11,-z-18,0);
      l('#f3ffff',3,-9,1,-z-12,0);
    });
  }
}
study('gloam','Undead','lantern cowl','lemon streamers and bare spine',14,gloam);
study('oblivion_knight','Undead','visor knight','split sallet and a broad fuller',22,knight);
study('finger_mage','Demon','rift palmist','splayed jade digits',19,finger);
study('siege_hulk','Demon','siege bearer','coiled horns flanking the saddle',35,siege);
study('demonkin_darter','Demon','coal dart','forked pinions and a needle tail',14,darter);
study('glacial_horror','Elemental','ice floe','stacked ice keel and paddle fins',28,ice);
