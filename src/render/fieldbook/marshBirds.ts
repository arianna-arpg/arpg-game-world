import {footfall,pulseAt,swayAt} from './livingMotion';
import {study} from './passTwenty';
import type {Brush} from './portraitInk';

function toad(d:Brush){
  const {t,pair,hook,b,cord,oval,l,e,fleck,dark}=d;
  const launch=pulseAt(d.stride,.82,3),brace=pulseAt(d.stride,2.6,4);
  const call=pulseAt(d.phase,1.8,3);
  pair(s=>{
    const x=-75-14*t-35*launch,y=79+9*t-40*launch;
    oval('#6a7037',-52-13*launch,43,44,22,-.43+.4*launch);
    cord('#929650',13,-82,57,-29-56*launch,74-24*launch,x,y);
    cord('#758644',10,33,29,19,73,55+s*7*t+18*brace,69);
    for(let i=-1;i<=1;i++){
      hook('#c5b46a',6,x,y,x-12,y+i*8,x-30,y+12*i);
      hook('#b6bc68',5,53+s*7*t+18*brace,69,70+18*brace,66+i*9,79+18*brace,73+i*12);
    }
  });
  oval('#899444',-17,0,66,53+5*t-6*call);
  for(const [x,y,r] of [[-47,-21,8],[-22,-33,6],[-30,8,11],[-58,16,5],[-8,30,8]])fleck('#536437',x,y,r);
  if(d.phase!==undefined)pair(()=>oval('#d1bb67',59,24,19+23*call,8+14*call));
  b('#939c4d',-11,-42,39,-55,92,-29,97,25,47,54,1,40);
  l(dark,4,66,-36,101,0,67,36);
  pair(()=>{oval('#656733',43,37,22,15);e('#ffc865',49,37,14,10);e(dark,51,37,4,10);e('#fff9ce',53,33,3);e(dark,76,12,3)});
}
function heron(d:Brush){
  const {t,pair,cord,hook,oval,p,fleck,gold}=d;
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const lift=step?.lift??0;
    const standing=d.phase!==undefined;
    const x=step?-42+78*step.reach:standing?-38+s*19:-132;
    const y=step?52+18*lift:standing?54:20+8*s*t;
    cord('#8b7049',5,-21,13,step?-71+32*lift:-88,y,x,y+5);
    if(step||standing){
      for(let j=-1;j<=1;j++)hook(gold,4,x,y+5,x+16,y+5+j*7,x+29-12*lift,y+6+j*13);
    }else hook(gold,5,x+4,y+5,x-13,y+8,x-16,y+17);
  });
  oval('#78879b',-23,0,58,34);
  pair(()=>{for(let j=0;j<3;j++)hook(j%2?'#b8c8cd':'#94a7b6',20,6,14+8*j,-58,17+(17+6*t)*j,-97,6+j*16)});
  // Coil the neck before the jab. The skull, plumes and bill move as one.
  const coil=pulseAt(d.phase,2.22,7),jab=pulseAt(d.phase,3.08,42);
  const reach=36*jab-14*coil+6*swayAt(d.stride,.9);
  const scan=12*swayAt(d.phase,1.37)+6*swayAt(d.stride);
  cord('#ddd9c7',19,9,0,48,19+14*coil-17*jab,41+reach,-14+scan,72+reach,-7+scan);
  d.at(71+reach,-6+scan,.018*scan,()=>{
    oval('#dfdfd2',0,0,24,17);
    pair(s=>hook('#394054',8,3,6+s*6,-15,13+s*6,-59,1+8*t+s*6));
    fleck(gold,9,-9,5);fleck(gold,9,10,5);
    p('#dda15e',15,-7,77+10*t,3,16,8);
  });
}
export function moth(d:Brush,maze:boolean){
  const {t,pair,at,b,hook,oval,cord,fleck,halo,ring}=d;
  const pale=maze?'#9ad0c5':'#b5f3cf',ink=maze?'#36435a':'#588f82',light=maze?'#edd490':'#e5ffdb';
  const phase=d.phase,fold=phase===undefined?0:(.5+.5*Math.sin(phase))**2;
  const lightUp=phase===undefined?0:.5+.5*Math.cos(phase+.62);
  if(!maze)halo(pale,-41,0,100+22*lightUp);
  pair(()=>at(2,9,.13*t+.21*fold,()=>{
    if(maze){
      b(pale,9,0,-14,48,-60,83,-95,45,-51,4);
      hook(ink,8,-16,15,-59,38,-84,64+8*t);
      b(pale,-19,6,-41,66,-24,115,37,121,76,105,68,52,35,6);
      hook(ink,12,28,16,61,52,62,111);
      hook(light,11,47,89,16,118,-18,101);
    }else{
      b(pale,9,0,-21,54,-88,52,-129,11+t*10,-39,7);
      const tip=17+11*t+(phase===undefined?0:17*Math.cos(phase));
      hook(light,10,-14,24,-84,51,-149,tip);
      if(phase!==undefined)halo(light,-148,tip,9+19*lightUp);
      b(pale,-22,6,-37,60,11,107,69,123,55,52,35,6);
      hook(ink,9,28,16,50,55,63,115);
    }
    if(maze){
      const turn=phase??0;
      ring(ink,8,23,67,20,15,.7,turn,5.5+turn);
      ring(light,6,24,67,12,9,.7,2-turn,7-turn);fleck(ink,-54,43,10);
    }else for(let j=0;j<3;j++)hook(light,8,j*10,7,-6+j*22,49,15+20*j,95+j*8);
  },1,.94-.28*t-(maze?.18:.31)*fold));
  oval(ink,-10,0,61,14);oval(pale,25,0,31,23);
  pair(s=>{
    const y=phase===undefined?28:28+9*Math.sin(phase+.45*s);
    cord(pale,3,40,9,67,32,77,y);fleck(light,78,y,6+2*lightUp);fleck(ink,40,12,5);
  });
}
function glowMoth(d:Brush){moth(d,false)}
function elk(d:Brush){
  const {t,at,pair,hook,oval,b,fleck,dark,bone}=d;
  const {stride,phase}=d,beat=stride??phase;
  const scan=pulseAt(phase,1.92,3)-.83*pulseAt(phase,4.74,5);
  const bob=stride===undefined?0:Math.sin(stride*2-.6);
  pair(s=>{
    for(const x of [-61,20]){
      const step=stride===undefined?null:footfall(stride,s,x>0?0:1,.54);
      const reach=step?step.reach:phase===undefined?t*s:0;
      oval('#674535',x+(step?24:10)*reach,32+(step?11-13*step.lift:0),20,11,reach*.32);
    }
  });
  oval('#936240',-24,0,78,38);hook(bone,22,-76,0,-98,0,-118,5*t+15*swayAt(beat,1.1));
  pair(()=>{hook('#ce9b65',13,5,16,-45,24,-86,12);hook('#573635',22,28,22,-7,49,-34,35)});
  // Both beams and all ten tines are a rigid extension of the skull.
  at(47+6*bob+5*scan,0,beat===undefined?.11*t:.215*scan+.066*swayAt(stride,.83),()=>{
    pair(s=>{
      const flick=pulseAt(phase,s>0?2.32:5.09,16);
      hook('#a2714f',19,0,18,-34,48,-48+15*flick,29+19*flick);
      hook(bone,12,14,17,-19,99,-132,110);
      for(let j=0;j<5;j++){
        const x=-5-j*21,y=[42,62,78,90,98][j];
        hook(bone,8,x,y,x-10,y+19,x+2-j*5,y+34-j);
      }
    });
    b('#a6724d',-34,-32,20,-29,59,-15,62,14,-5,36,-36,22);
    pair(()=>{hook('#eac48b',7,27,11,-3,22,-21,15);fleck(dark,21,19,6)});
    oval(dark,55,0,11,16);
  });
}
function crab(d:Brush){
  const {t,at,pair,cord,oval,hook,b,fleck,dark}=d;
  pair(s=>{
    for(let j=0;j<4;j++){
      const x=-55+20*j;
      cord('#bc6546',7,x,22,x+4,72,x-25+8*t*s,90-j*3);
      hook('#744333',7,x-25+8*t*s,90-j*3,x-37,97,x-41,93-j*4);
    }
    at(6,34,.18*t*s,()=>{
      cord('#c76742',15,0,0,41,44,69,21);
      oval('#e48954',65,23,22,17);
      hook('#ffbf77',16,70,31,112,23,105,1);
      hook('#b74f36',10,77,17,94,9,93,-2+10*t);
    },s===1?1.09:.85);
  });
  b('#e18354',-80,-33,-16,-66,43,-47,58,0,43,47,-16,66,-80,33);
  pair(()=>{hook('#ffc78d',11,-61,13,-16,52,37,34);cord('#b65837',8,31,19,58,21);fleck(dark,58,21,8)});
  hook('#b65c3b',7,-59,0,-17,8,4,0);
}
study('marsh_toad','Wild','marsh hopper','warts, folded haunches and spreading toes',13,toad);
study('bog_heron','Wild','wading bird','an S neck and trailing legs behind folded wings',20,heron);
study('glow_moth','Wild','reed moth','pale fans and trailing comet tails',8,glowMoth);
study('taiga_elk','Wild','taiga stag','swept beams with five branching tines',31,elk);
study('shore_crab','Wild','shore scavenger','an orange shell and unequal snapping claws',13,crab);
