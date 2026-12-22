import {footfall,golemStep,hoofStep,pulseAt,swayAt} from './livingMotion';
import {study} from './passEighteen';
import type {Brush} from './portraitInk';
import {paws} from './meadowFur';

const jade='#16785d',night='#163737',mint='#66c98b',lime='#c0ea64',ochre='#d99938';
function jaguar(d:Brush){
  const {t,dark,bone,glow,at,pair,e,oval,ring,p,b,l,cord,hook}=d;
  const y=-61+29*t+18*swayAt(d.phase??d.stride,1.19);
  cord(night,12,-66,0,-123,15,-147,y+29,-132,y-6,-112,y,-109,y+14);
  l(jade,5,-74,-3,-121,12,-144,y+29,-131,y,-117,y+4);
  paws(d,night,jade,1.24,19);
  b(jade,-100,0,-67,-43,-20,-18,26,-48,69,-24,66,36,33,44,-17,19,-74,40);
  pair(s=>{
    oval(jade,20-s*t*6,23,36,18,-.19);
    for(const [x,y,r] of [[-66,14,8],[-44,21,5],[-23,9,8],[6,18,7],[25,29,6]]){
      e(night,x,y,r+2,r);ring(mint,2.6+2*pulseAt(d.phase,2.4-x*.033,8),x,y,r,r*.75,.2,.1,4.8);
    }
    hook(mint,6,-42,2,-25,1,11,3);
  });
  at(56+t*5,0,.07*t,()=>{
    pair(s=>{
      const ear=9*pulseAt(d.phase,1.5+s*.51,11);
      oval(night,-19+ear,32,14,13);e(mint,-20+ear,32,7,6);
    });
    b(jade,-45,0,-14,-43,21,-36,39,-16,41,22,1,43,-29,29);
    pair(()=>{
      p(night,33,8,5,12,-2,25,18,23,34,17);
      e(glow,19,16,8,4,-.46);e(dark,21,15,2,4);
      hook(mint,7,25,8,9,8,-11,19);
      for(const y of [7,16])l(bone,2,32,10,49,14+y,57,23+y);
      oval('#c5ce99',35,8,13,10);
      p(night,-18,2,-7,6,-3,2);
    });
    p(night,36,-9,47,0,36,9,32,0);
  });
}
function saurus(d:Brush){
  const {t,dark,bone,glow,at,pair,e,oval,p,b,cord,hook,fleck}=d;
  const hide='#63754a',scale='#a6af62',y=28*t+22*swayAt(d.phase??d.stride,1.1);
  hook(hide,56,-49,0,-85,-4,-151,y);
  at(-133,y*.74,-t*.29,()=>{
    p(hide,18,0,2,17,-26,8,-30,-8,-4,-17);
    p(scale,17,0,-6,8,-27,-7,-3,-13);
  });
  pair(s=>{
    for(const j of [-1,1]){
      const step=d.stride===undefined?undefined:footfall(d.stride,s,j===1?0:1,.34);
      const x=j*39-8,u=x-19+(step?19*step.reach:d.phase===undefined?j*s*9*t:0);
      const lift=15*(step?.lift??0);
      cord(hide,25,x,19,u,67-lift,u+j*32,76-lift);
      oval(scale,u,60-lift,15,13);
      for(const i of [-1,0,1])hook(bone,7,u+j*32,73-lift+i*5,u+j*43,72-lift+i*6,u+j*50,68-lift+i*9);
    }
  });
  oval(hide,-12,0,79,54);
  b(hide,26,0,47,-37,103,-22,120,-9,116,18,73,31,46,29);
  pair(()=>{
    hook(scale,13,99,12,77,15,47,32);
    e(dark,81,19,9,6);fleck(glow,84,18,4);e(dark,106,9,3);
    for(let j=0;j<4;j++){
      const x=50-j*29;
      p(scale,x,7,x-9,34,x-36,52-j*2,x-26,17);
      p('#dace83',x-10,16,x-14,30,x-32,45-j*2);
    }
  });
  for(let j=0;j<5;j++){
    const x=-69+j*28,w=18-Math.abs(j-2)*3+6*pulseAt(d.phase,.76*j,4);
    p(hide,x+22,0,x+7,w,x-33,0,x+8,-w);
    p(scale,x+17,0,x-26,0,x+7,-w+1);
  }
}
const rock='#939478',lit='#d5c699',moss='#607941',recess='#424d48';
function block(d:Brush,x:number,y:number,w:number,h:number,a=0){
  const {at,p,l}=d;
  at(x,y,a,()=>{
    p(recess,-w,-h,w-8,-h,w,h-7,w-8,h,-w,h);
    p(rock,-w,-h+7,-w+9,-h,w-9,-h,w-5,h-10,-w,h-7);
    l(lit,4,-w+3,h-12,-w+3,-h+8,-w+9,-h+3,w-15,-h+3);
    p(recess,-w,3,-w+16,-3,-w+10,4,-w+21,11);
  });
}
function colossus(d:Brush,broken=false){
  const {t,at,pair,e,oval,p,l,cord,halo}=d;
  const phase=d.phase??d.stride;
  const surge=pulseAt(phase,2.1,5);
  pair(s=>{
    const step=d.stride===undefined?undefined:golemStep(d.stride,s);
    block(d,-54+19*(step?.reach??0),27-9*(step?.lift??0),28,22,.13*t*s);
    if(broken&&s===1){
      // The dead arm drags until the sound arm finishes its pull.
      const drag=17*swayAt(d.stride,1.8)+6*pulseAt(d.phase,3.15,8);
      const pull=swayAt(phase,1.24);
      cord(recess,25,0,36,-46,64,-74+drag,62+9*pull);
      at(drag,9*pull,0,()=>{
        block(d,-76,64,41,27,.18*t);
        for(let i=0;i<3;i++)block(d,-111,44+i*18,16,10,.08*t);
      });
      return;
    }
    const lift=step?step.curl:pulseAt(d.phase,2.4+s*.44,6);
    const reach=step?step.swing*(broken?32:22):13*t*s;
    const x=57+reach,y=64+14*lift;
    const elbow=step?reach*.57:0;
    block(d,16+elbow,60+8*lift,34,24,.06-.17*lift);
    at(x,y,-.32*lift,()=>{
      block(d,0,0,26,29,.15*t*s);
      l(recess,5,9,-14,12,14);
      for(const v of [-6,6])l(recess,3,13,v,23,v+1);
    });
  });
  block(d,-9,0,57,51);
  pair(s=>{
    block(d,6,45,35,17,-.09);
    const leaf=swayAt(phase,.9+s*.54);
    l(moss,7,22,46,7,43,-3,55,-37,51,-59,39);
    for(let i=0;i<3;i++)oval(i===1?lime:moss,-10-14*i,51-i*4,9,5,.54*s+.41*leaf);
  });
  l(recess,8,-34,-44,-31,-21,-17,-16,-25,-1,-12,10,-26,44);
  l(lime,3,-32,-40,-29,-23,-14,-17,-23,-1,-12,8);
  if(broken){
    p(recess,4,-36,38,-29,59,-13,30,0,53,18,23,33,-3,24,-12,-11);
    p(rock,1,-32,43,-12,11,-17,-6,12);
    p(lit,2,22,14,1,39,16,17,12);
    halo(lime,15,0,25+5*t+32*surge);l(lime,5,-3,20,9,11,2,1,29,-2,18,-8);
  }else{
    at(48+4*t+8*surge,0,.17*swayAt(phase,1.34),()=>{
      block(d,0,0,36,33);
      p(recess,6,-29,35,-27,34,26,6,27);
      pair(()=>{halo(lime,20,14,22+13*surge);e(lime,21,15,9,6);e('#f2ffd2',24,14,4);p(lit,7,0,-8,21,-23,22,-13,14)});
      p(rock,29,-6,41,0,29,6,8,0);
    });
  }
}
function tyrant(d:Brush){
  const {t,bone,glow,at,pair,e,oval,p,b,cord,hook,fleck}=d;
  // The hood spreads as the two foreclaws come in for the pounce.
  pair(s=>{
    const fore=d.stride===undefined?undefined:hoofStep(d.stride,s,true);
    const hind=d.stride===undefined?undefined:hoofStep(d.stride,s,false);
    const fan=pulseAt(d.phase,2.6+s*.14,4);
    const x=61+(fore?26*fore.reach:13*t)-13*fan,y=80-(fore?20*fore.lift:8*t)-17*fan;
    const dx=hind?28*hind.reach:0,dy=hind?-16*hind.lift:0;
    cord(jade,26,-30,29,-69+dx*.5,62,-89+dx,49+dy);
    for(let j=0;j<3;j++)hook(ochre,9,-85+dx,46+j*6+dy,-96+dx,48+j*5+dy,-106+dx,42+j*8+dy);
    cord(jade,29,4,37,3,y+15,x,y);
    oval(mint,x-6,y,23,14,-.29);
    const u=d.stride===undefined?-13*fan:x-61,v=d.stride===undefined?-17*fan:y-80;
    for(let j=0;j<3;j++)hook(j===1?glow:bone,13,x,y+10-10*j,104+u,78-j*10+v,112-j*8+u,51-7*j+v);
    for(let i=0;i<5;i++){
      const open=pulseAt(d.phase,2+i*.29,5);
      const fold=swayAt(d.stride,.37*i+.2*s);
      const u=-116+i*17+18*open-7*fold,v=(22+i*16)*(1+.08*t+.49*open+.13*fold);
      p(i%2?jade:'#329151',35,9,-9,48,u,v,-38,8);
      hook(i%2?mint:lime,8,4,21,-42,24,u+6,v);
    }
  });
  oval(night,-1,0,67,41);
  for(let j=0;j<4;j++){
    const x=-55+j*22;
    p(jade,x+19,0,x,30,x-38,0,x,-30);
    p(lime,x+9,0,x-4,10,x-34,0,x-4,-10);
  }
  at(58+t*6+14*pulseAt(d.phase,3.28,10),0,.09*swayAt(d.phase,1.65),()=>{
    b(jade,-44,0,-16,-50,23,-32,52,-13,54,12,14,37,-17,49);
    pair(()=>{
      p(mint,42,9,0,12,-36,47,5,37);
      p(night,41,11,15,9,1,27,26,22);fleck(glow,23,16,6);
      hook(bone,9,40,14,61,21,63,30);
      e(night,40,5,4,2);
    });
    hook(ochre,13,18,0,-5,1,-49,0);
  });
}
study('emerald_prowler','Junglekin','low stalking cat','looped tail and jade rosettes',22,jaguar);
study('saurian_bulwark','Junglekin','clubtail lizard','overlapping olive scutes',30,saurus);
study('ruin_sentinel','Junglekin','stepped temple guardian','vine-bound fists and visor',36,d=>colossus(d));
study('colossus_shard','Junglekin','headless temple fragment','one forearm dragging behind',24,d=>colossus(d,true));
study('verdant_tyrant','Junglekin','pouncing canopy lord','spreading dart frill and sickle claws',41,tyrant);
