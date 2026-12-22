import {study} from './passFourteen';
import {footfall,processionStep,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';
import {limbs,cranium} from './bladeCourt';

const hide='#965044',clay='#b47154',ink='#321f29',scarlet='#a83530',ember='#f17541',wine='#622736',sand='#c39551',bronze='#986236',ivory='#f9db97',moss='#81983e',sap='#b8d751';
function crawler(d:Brush,kind:number){
  const {t,bone,glow,at,pair,shade,e,oval,b,cord,hook,fleck,halo}=d;
  const mite=kind===1,spit=kind===0,stalker=kind===3;
  const col=[moss,'#c94347',sand,'#d0a05b'][kind],edge=[sap,'#fb8781',ivory,ivory][kind];
  const beat=d.phase??d.stride;
  const pump=spit?pulseAt(beat,2.62,6):0;
  const heart=mite?pulseAt(beat,1.6,11)+.6*pulseAt(beat,2.82,15):0;
  const husk=kind===2,rustle=husk?pulseAt(d.phase,2.3,4):0;
  const stance=beat===undefined?0:mite?24:husk?14:spit?9:0;
  pair(s=>{
    const n=mite||stalker?4:3;
    for(let j=0;j<n;j++){
      const step=d.stride===undefined?undefined:footfall(d.stride,s,j,n===4?.42:.22);
      const x=-54+94*j/(n-1),f=step?step.reach*(mite?16:23):d.phase===undefined?t*s*(j%2?9:-9):0;
      const lift=19*(step?.lift??0),brace=spit&&j===2?12*pump:0;
      const h=(spit?86:mite?63:72)+stance-lift+brace,u=x*1.52+f;
      cord(shade(col),mite?6:7,x,22,x+f,52+stance*.6-lift*.45,u,h-j%2*10);
      hook(edge,4,u,h-j%2*10,u,h+7,u+11,h+6);
    }
  });
  if(stalker){
    // Bend each fixed-length link in turn. The barb inherits the final
    // joint's position and curls a beat after the base of the tail.
    at(-58,-5,beat===undefined?.21*t:0,()=>{
      // Straighten the middle links on the return so the tip clears
      // the rearmost leg even when it is fully planted.
      const clear=pulseAt(beat,4.22,2);
      let x=1,y=0;
      oval(sand,x,y,17);
      const links=[[-35,-15],[-32,-31],[-7,-36],[17,-29],[39,-8]];
      for(const [i,[dx,dy]] of links.entries()){
        const a=.28*swayAt(d.phase,i*.39)+.14*swayAt(d.stride,i*.3)+.135*(2-i)*clear;
        const u=x+dx*Math.cos(a)-dy*Math.sin(a),v=y+dx*Math.sin(a)+dy*Math.cos(a);
        cord(bronze,12,x,y,u,v);oval(sand,u,v,16-i);
        x=u;y=v;
      }
      at(x,y,.56*swayAt(beat,2.2)-.19*clear,()=>hook(ivory,14,6,0,44,-4,40,25));
    });
    oval(bronze,-14,0,68,47);
    for(let j=-2;j<=1;j++)oval(col,j*26-4,0,20,46-Math.abs(j)*5);
    pair(s=>{
      const pinch=pulseAt(d.phase,2.8+s*.85,8);
      const x=68+s*t*10+13*pinch+10*s*swayAt(d.stride,.82);
      cord(bronze,10,36,12,39,74,x,70);
      oval(col,x,70,23,16);
      const open=beat===undefined?0:1-pinch;
      const tip=beat===undefined?60-t*8:65+(12-4*t)*open;
      hook(ivory,14,x,78,x+39,90,x+48,tip);
      hook(sand,11,x,58,x+32,47,x+41+6*pinch,65-12*open);
    });
  }else{
    const swell=1+.17*heart+(spit?.1*pulseAt(beat,1.68):0);
    at(0,0,0,()=>{
      oval(shade(col),-17,0,71,spit?66:56);
      pair(s=>{
        const buzz=!husk||d.phase===undefined?0:Math.sin(5*d.phase+.3*s);
        const open=rustle*(.32+.13*buzz);
        at(0,0,-open,()=>{
          b(col,-86,1,-65,50,-11,65,32,51,42,5,-12,1);
          if(mite)hook(edge,9,27,21,-16,15,-69,33);
          else for(let j=0;j<2;j++)hook(edge,6,17,18+j*10,-3,29+13*j,-61,22+j*10);
        });
      });
    },1+.1*heart,swell);
  }
  const turn=(stalker?.065:.15)*swayAt(beat,1.34);
  at(47+4*t+9*pump,0,turn,()=>{
    oval(col,0,0,spit?44:30,mite?32:39);
    if(spit){
      b('#688040',-22,-19,45,-34,74,-10,79,7,48,31,-20,27);
      const bead=pulseAt(beat,3.1,8);
      oval(sap,47,0,26+5*pump,34+6*pump);
      e(ink,54,0,14+t*4+6*pump,21+6*pump);
      fleck('#c8e65a',63+9*bead,0,8+7*bead);halo(sap,66+9*bead,0,14+17*bead);
      pair(()=>hook(bone,7,29,26,51,34+9*pump,72,19+8*pump));
    }else{
      pair(()=>{
        hook(edge,mite?12:8,13,15,41,27,47,6+t*4);
        if(husk)hook(bronze,5,-2,17,29,44,16+24*rustle+(beat===undefined?0:26),66+8*t);
      });
    }
    pair(()=>{
      fleck(ink,10,22,7);fleck(glow,12,20,3);
      if(mite||stalker)for(let i=0;i<2;i++){
        const blink=mite?pulseAt(d.phase,4.2+i*.49,18):0;
        fleck(bone,-9-16*i,25+i*6,4-3.6*blink);
      }
    });
  });
}
function pit(d:Brush,lord:boolean){
  const {t,bone,gold,glow,at,pair,e,oval,p,b,l,cord,hook,fleck}=d;
  const skin=lord?scarlet:hide;
  // The Lord walks under the weight of folded wings. Let them unfurl
  // once at rest and take up the heel strike on the march.
  const phase=lord?d.stride??d.phase:undefined;
  const mantle=lord?pulseAt(d.phase,2.25,4):0;
  const flare=mantle+.36*swayAt(d.stride,.64);
  const heft=lord?pulseAt(d.phase,3.5,5):0;
  if(lord)pair(s=>at(-25,24,phase===undefined?.14*t:.13-.28*flare+.04*s*t,()=>{
    p(ink,18,2,3,80,-38,143,-73,105,-125,112,-107,65,-141,39,-59,28);
    p(wine,1,28,-32,125,-76,95,-114,101,-99,65,-118,44);
    for(let j=0;j<3;j++)hook(scarlet,11,-5,16,-58,50,-38-j*41,137-j*22);
    hook(ember,5,-12,1,-10,71,-33,115);
  },1,phase===undefined?1:.85+.24*flare-.055*swayAt(phase,1.17)));
  oval(lord?wine:hide,-24,0,71,58);
  pair(s=>{
    const step=!lord||d.stride===undefined?undefined:footfall(d.stride,s,0);
    const x=58+(step?21*step.reach:phase===undefined?19*t*s:s*7*t+14*heft);
    oval(ink,-61-18*(step?.reach??0),44-9*(step?.lift??0),32,19);
    cord(skin,lord?24:39,0,12,-26,68,x,66);
    oval(skin,-17,48,lord?29:41,29,.38);
    if(lord){
      p(ink,-37,31,0,27,10,64,-63,71);
      l(ember,5,-40,42,-8,45,1,62);
      for(let j=0;j<3;j++)hook(bone,7,x,57+j*9,x+27,50+j*10,x+36,61+j*4);
    }else{
      oval(clay,x,66,29,25);
      for(const i of [-1,0,1])l('#edb490',6,x+17,66+i*11,x+25,65+i*10);
      hook(clay,9,-39,29,-10,31,3,50);
    }
  });
  if(lord){
    for(let i=0;i<3;i++)p(scarlet,-53-i*24,0,-17-i*20,-19,-23-i*17,18);
    at(43,0,.1*t,()=>{
      pair(()=>{
        hook(bone,21,19,26,-38,72,-92,29+t*14);
        hook(bronze,9,1,32,-39,58,-70,39+t*10);
      });
      p(scarlet,-29,0,-22,-42,33,-38,62,-18,67,0,62,18,33,38,-22,42);
      pair(()=>{
        p(ink,-1,29,21,9,52,6,39,20);
        p(glow,20,21,34,12,41,12,34,17);
        p(ember,-45,43,-19,9,17,4,32,11,4,16);
        hook(bone,11,50,19,74,28,72,9);
      });
      p(ink,43,0,62,-12,61,10);l(ember,4,-28,0,8,0);
    });
    // Match the weapon grip to the forward hand even through recovery.
    const grip=d.stride===undefined?7*t+14*heft:21*Math.cos(d.stride);
    at(54+(phase===undefined?18*t:grip),76,phase===undefined?.28*t:.13*t-.24*heft,()=>{
      l(bronze,7,-21,0,12,0);l(gold,6,11,-13,11,14);
      hook(ember,18,15,0,79,13,107,-42);hook(glow,6,21,-3,83,4,106,-39);
    });
  }else at(27,0,.07*t,()=>{
    b(clay,-49,2,-33,-42,18,-43,55,-22,60,0,39,36,-19,39);
    pair(()=>{
      p(ink,1,27,32,13,12,11,-9,22);fleck(glow,17,17,4);
      hook(bone,14,34,24,77,45,77,9+t*9);
    });
    oval(hide,37,0,17,14);
    pair(()=>e(ink,44,6,4,3));
  });
}
function caller(d:Brush){
  const {t,bone,gold,at,pair,e,p,cord,hook,fleck,gem}=d;
  const beat=d.phase??d.stride,call=pulseAt(d.phase,2.49,4);
  const answer=pulseAt(d.phase,3.85,5);
  processionStep(d,ink,56);
  pair(s=>{
    const fold=18*swayAt(beat,s*1.33);
    p('#503a65',21,3,-20,43,-107,57+s*11*t+fold,-66,26,-121,11+fold,-35,-4);
    hook('#9564c0',12,-10,31,-47,29,-94,46+s*7*t+fold);
    for(let i=0;i<3;i++){
      const fan=27*pulseAt(d.phase,1.65+i*.37,5)+7*swayAt(d.stride,.55*i+.3*s);
      hook(bone,6,-22-13*i,4,-18-i*11,24+fan,-31-13*i,33+fan);
    }
  });
  limbs(d,s=>[34+16*s*t+(s>0?26*answer:23*call),57+12*call,.2*t+.22*call],s=>{
    if(s<0){
      for(let j=-1;j<=1;j++){
        const spread=pulseAt(d.phase,2.46+.22*j,5);
        hook(bone,5,5,j*6,23,j*12,34+8*spread,(7+17*spread)*j+5);
      }
    }else{
      cord('#815749',8,-88,0,43,0);
      at(57,0,.37*answer,()=>{
        cranium(d,'#cc96ff',.6);
        if(answer>.01)pair(()=>d.halo('#dfb5ff',12,8,19*answer));
      });
    }
  });
  p('#694683',-51,0,0,-41,42,-33,54,0,42,33,2,40);
  e(ink,29,0,26,28);
  pair(()=>{fleck('#c39bff',39,12,5);hook('#b389d2',8,24,26,-5,21,-19,5)});
  gem(gold,-11,0,10);
  if(call>.01)d.halo('#d39aff',-11,0,29*call);
}
study('spitting_horror','Arthropod','spitting horror','acid nozzle and raised legs',24,d=>crawler(d,0));
study('brute','Upright','pit brute','heavy knuckles and tusked muzzle',31,d=>pit(d,false));
study('pit_lord','Upright','lord of the pit','swept horns and bat wings',53,d=>pit(d,true));
study('gravecaller','Upright','gravecaller','ribbed mantle and violet skull staff',23,caller);
study('blood_mite','Arthropod','blood mite','red abdomen and a bank of white eyes',9,d=>crawler(d,1));
study('husk_swarmer','Arthropod','husk swarmer','wheat-colored wing cases and feelers',12,d=>crawler(d,2));
study('dune_stalker','Arthropod','dune stalker','arched stinger and two pincers',20,d=>crawler(d,3));
