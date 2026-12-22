import {cycleProgress,pulseAt,swayAt} from './livingMotion';
import {study as plate} from './pageForty';
import type {Brush} from './portraitInk';

import {CANINE_LOOKS} from '../../data/canineLooks';
import {lookPalette} from '../vis/parts';
import {canineParts} from './canineMotion';

// Stout feet sit under the outer contour of the shoulder, even at full stride.
function herd(d:Brush,boar:boolean){
  const {t,dark,bone,glow,at,pair,shade,e,oval,ring,b,wash,l,cord,hook}=d;
  const hide=boar?'#825738':'#b66142',leg=shade(hide,.24);
  if(boar){
    cord('#a77556',6,-54,0,-96,-20,-113,4,-87,15,-88,-13,-115,-22+t*9);
  }else{
    cord(leg,10,-65,0,-103,-3,-118,23+t*12);hook('#5d322c',15,-118,19+t*12,-128,31,-113,49+t*11);
  }
  pair(s=>{
    for(const j of [-1,1]){
      const x=39*j-15,dx=s*t*j*8,y=(boar?41:55)+j*4;
      oval(leg,x+dx,y,boar?18:24,boar?16:21,.22*j);
      oval('#44322e',x+dx+9,y+7,boar?11:16,boar?10:13);
      l('#806555',3,x+dx+13,y+5,x+dx+20,y+6);
    }
  });
  oval(hide,-24,0,74,boar?43:56);
  oval(hide,11,0,59,boar?49:65);
  pair(()=>{
    if(boar){
      for(let i=0;i<5;i++)hook(i%2?'#785039':'#ae7a46',15,40-i*17,16+i*5,-2-i*13,43+i*4,-17-i*15,36+i*2);
    }else{
      wash('#cd8053',-84,12,-65,49,9,63,-18,36);
      ring('#8c432d',5,12,1,47,51,.1,1.48,2.53);
      l('#d48b5a',4,-20,13,-28,28,-15,43);hook('#8d462e',13,0,35,-12,42,-37,28);
    }
  });
  if(boar)for(let i=0;i<5;i++)hook(i%2?'#593830':'#442b29',22,30-i*23,0,13-i*24,-11,-9-i*22,0);
  at(56+4*t,0,.048*t,()=>{
    pair(()=>{
      if(boar){hook('#52302c',25,-3,19,-22,49,-34,39);hook('#c78b68',13,-6,21,-20,38,-28,36)}
      else{
        oval('#81382b',-21,40,23,13,-.18);
        cord('#c29869',21,6,31,7,84,47,90);
        hook('#f7e7bf',19,34,87,78,98,102,53);
        for(let i=0;i<3;i++)l('#987751',3,-2+4*i,48+i*11,17+6*i,45+i*9);
      }
    });
    b(hide,-50,0,-23,-42,23,-37,59,-12,59,12,23,37,-23,42);
    pair(()=>{
      wash(shade(hide),-13,33,6,10,34,18,19,28);e(dark,16,20,7,5,-.36);e(glow,18,19,3);
      if(boar){hook(bone,12,39,13,63,43,34,49);hook('#612f2b',11,0,9,-20,17,-29,6)}
      else hook('#793029',16,13,10,-5,33,-27,24);
    });
    if(boar)oval('#c18569',56,0,13,18);
    else{oval('#763832',41,0,19,25);wash('#d9905c',-35,-11,13,0,-34,13)}
    pair(()=>e(dark,boar?60:49,boar?7:11,4,6,.31));
  });
}

type Canine='infernal'|'matron'|'pup'|'dire'|'howler'|'rime';
function pack(d:Brush,kind:Canine){
  const {t,dark,bone,glow,at,pair,tint,shade,e,oval,ring,b,wash,l,cord,hook,halo}=d;
  const pup=kind==='pup',hot=kind==='infernal',ice=kind==='rime',dire=kind==='dire',moon=kind==='howler',mother=kind==='matron';
  const coat={infernal:'#9e3026',matron:'#9b7251',pup:'#b48c69',dire:'#584943',howler:'#b4a589',rime:'#8daec1'}[kind];
  const base=pup||mother?CANINE_LOOKS.hound_drover:CANINE_LOOKS.wolf_coursing;
  const motion=d.phase??d.stride;
  const call=moon?pulseAt(d.phase,2.6,3):0;
  const sniff=pulseAt(d.phase,1.25,9)+.68*pulseAt(d.phase,2.1,11);
  const wag=pup?swayAt(motion===undefined?undefined:motion*3,.3):swayAt(motion,1.3);
  const stance=motion===undefined?t:0;
  const tail=(pup?.84:moon?-.53:hot?.22:.08)+t*.31+.23*wag;
  // The pup's slim tail replaces the adult brush during its wag.
  if(pup&&motion!==undefined)at(-58,0,.18+.64*wag,()=>{
    cord(coat,12,0,0,-29,10,-52,1);
    hook('#f7d39e',10,-44,3,-53,0,-61,-8);
  });
  const parts=base.parts.filter(v=>!(pup&&motion!==undefined&&v.kind==='brushTail')&&
    !['droverCollar','prickedEar','foldedEar','canineMuzzle'].includes(v.kind)).map(v=>{
    const u=v.kind;
    if(u==='brushTail')return {...v,rot:tail,scale:pup?.41:dire?.88:.68};
    if(u==='runningHaunch'||u==='reachingPaw')return {...v,x:v.x!+stance*(pup?.09:dire?.18:.145)*(u==='runningHaunch'?-1:1),scale:dire?.96:pup?.74:v.scale};
    if(u==='shaggyRuff')return {...v,scale:pup?.51:dire?.88:.69};
    return v;
  });
  at(-6,0,0,()=>canineParts(d,83,parts,lookPalette(coat,'fur'),pup?.68:dire?.42:.24),pup?.82:1,1);
  if(pup&&motion===undefined)cord(coat,10,-51,0,-84,27,-111,3+t*19);
  if(ice){
    if(motion===undefined)hook('#e4f8fa',19,-76,0,-127,31,-152,-19+t*12);
    else at(-6-.88*83,0,tail,()=>hook('#e4f8fa',14,0,0,-35,5,-66,-14));
  }
  if(hot){
    pair(s=>{
      cord('#722331',14,11,28,12,53,56+t*10*s,56);
      for(let j=0;j<3;j++)hook('#f8a578',5,52+t*10*s,51+j*5,66,52+j*7,73+t*10*s,46+j*7);
    });
    for(let j=-2;j<=2;j++){
      const y=j*12;
      wash('#551c26',51,y,0,y*2,-79,y*1.1,-22,y*.8);
      hook(j%2?'#bc2b22':'#ff8731',16,28,y,-42,y*2-13,-87+5*j*j,y*1.37+t*11);
      wash('#ffdb73',20,y,1,y*1.2-9,-67+j*j*4,y*1.45+t*9);
    }
  }
  if(mother)for(const [x,y,r] of [[-47,-18,10],[-26,9,8],[0,-17,6],[-42,16,4],[-17,-27,5]])e('#634736',x,y,r,r*.7,-.24);
  pair(()=>{
    if(ice)for(let i=0;i<3;i++)hook(i===1?'#b7ebf6':'#e1faf8',17,32-i*17,24,8-i*21,49,-17-i*22,60-7*i);
    if(dire)for(let i=0;i<3;i++)hook(i===1?'#786254':'#413742',16,37,13+i*8,-19,61-i*6,-54+i*20,49+i*4+12*pulseAt(d.phase,1.1+i*.59,5));
    if(moon)hook('#eee5cf',16,35,22,-13,63,-65,39);
  });
  const lead=moon?12*call:mother?8*pulseAt(d.phase,3,4):6*sniff;
  at((pup?46:56)+lead,0,moon?.19+.08*t-.26*call:.056*t+.12*swayAt(d.phase,1),()=>{
    const snout=pup?40:moon?66:hot?78:61;
    pair(s=>{
      const ear=pulseAt(d.phase,3+s*.68,12);
      if(mother){hook('#583d33',27,-2,18,-8,38,-17-14*ear,59);hook('#dbab8a',14,1,18,-6,33,-14-12*ear,49)}else if(pup){
        oval(shade(coat),-6,26,15,18,.59+.55*ear);oval('#dbab8a',-7-3*ear,31,7,12,.56+.55*ear);
      }else{
        hook(shade(coat),25,0,16,-10,33,(dire?-41:-23)-10*ear,dire?44:52);
        hook(hot?'#ed7247':ice?'#d5f8fc':'#bd9281',11,0,19,-12,34,-21-7*ear,41);
      }
    });
    b(coat,-32,0,-9,-32,24,-28,snout,-9,snout,9,24,28,-10,32);
    pair(()=>{
      hook(hot?'#552336':tint(coat,.43),12,21,14,5,26,-14,28);
      e(dark,22,14,8,6,-.42);e(ice||moon?'#a9faff':hot?glow:'#edc480',24,14,4,3);
      if(hot||dire){hook(bone,7,42,14,59,22,62,10);l('#351d23',3,32,17,52,9,snout-6,7)}
      if(hot){hook('#3b2130',14,10,12,-24,41,-51,13);l('#fe7231',4,37,12,21,18,9,25)}
    });
    wash(tint(coat,.43),0,0,38,-7,snout,0,38,7);
    oval('#261c25',snout-4,0,pup?9:11,pup?10:12);
    if(moon){
      if(motion===undefined){
        ring('#e0fcfa',3,46,0,36,40,0,-.83,.83);ring('#9bdddc',3,46,0,47+5*t,55,0,-.68,.68);
      }else if(d.phase!==undefined){
        // A single call sends two widening arcs out past the muzzle.
        for(let i=0;i<2;i++){
          const u=cycleProgress(d.phase,1.48+i*.51)*2.25;
          if(u>0&&u<1)ring(i?'#9bdddc':'#e0fcfa',4*Math.sin(Math.PI*u),46,0,23+53*u,25+56*u,0,-.78,.78);
        }
      }
    }
    if(ice){
      halo('#a6edf9',snout+6,0,32+16*pulseAt(d.phase,2,3));
      for(let i=0;i<3;i++){
        if(motion===undefined)e('#e1faff',snout+14+i*10,i*8-7+t*7,6-i);
        else{
          const puff=cycleProgress(motion,1.1+i*.63);
          e('#e1faff',snout+9+45*puff,(i-1)*15*puff+t*6,(8-i)*Math.sin(Math.PI*puff)**2);
        }
      }
    }
  });
}
function bedsheet(d:Brush){
  const {t,pair,e,b,wash,halo}=d;
  const hem=-81+t*10;
  halo('#a1bdd6',7,0,93);
  b('#c5bece',hem,-58,-43,-66,36,-66,93,-29,93,29,36,66,-52,62,hem-15,77,hem+27,38,hem-24,21,hem+19,-11,hem-13,-27,hem+19,-38);
  pair(s=>{
    b('#f6eedf',-48,27,-10,49,22,48,17,81+t*11*s,-13,67,-34,48,hem-13,49);
    wash('#a4a1ba',35,35,-13,56,hem+7,30,-8,46);
  });
  b('#f7f2e4',hem+8,-37,-4,-57,54,-53,84,-21,83,30,33,59,-24,43,hem,53,hem+25,24,hem-12,9,hem+27,-11);
  wash('#ded9db',29,-29,1,-5,hem,10,-23,21,-31,36,-4,24);
  pair(()=>{e('#362f43',45,21,15,10,-.12);e('#1f1c31',48,20,11,7)});
}

plate('wilds_behemoth','Beast','heavy ox','sweeping horn bosses',69,d=>herd(d,false));
plate('hellhound','Beast','infernal coursing hound','fire along the spine',24,d=>pack(d,'infernal'));
plate('sheeted_haunt','Spirit','bedsheet ghost','scalloped hem',17,bedsheet);
plate('sounder_boar','Beast','sounder boar','razorback and cheek tusks',21,d=>herd(d,true));
plate('den_matron','Beast','den mother','dappled saddle',24,d=>pack(d,'matron'));
plate('den_whelp','Beast','short stride','folded puppy ears',12,d=>pack(d,'pup'));
plate('dire_wolf','Beast','winter wolf','double mantle of guard hairs',29,d=>pack(d,'dire'));
plate('moon_howler','Beast','silver howler','carrying call',23,d=>pack(d,'howler'));
plate('rime_hound','Beast','ice runner','frost on the breath',19,d=>pack(d,'rime'));
