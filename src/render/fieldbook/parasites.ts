import {study} from './passNineteen';
import type {Brush} from './portraitInk';
import {pulseAt,swayAt} from './livingMotion';
import {seam} from './sutures';

const wine='#822639',darkRed='#571d2d',blood='#bc364a',skin='#d98674',rot='#954654',pulp='#f2b192';
function sucker(d:Brush){
  const {t,bone,at,pair,oval,b,l,hook,gaze}=d;
  const phase=d.phase??d.stride;
  const probe=pulseAt(phase,2.27,8),draw=pulseAt(phase,3.6,5);
  hook(wine,19,-38,1,-104,-23+14*swayAt(phase,1),-119,24+26*t);
  oval(blood,-21,0,67-6*draw,48+8*draw,-.08);
  for(let j=0;j<3;j++){
    const x=-57+j*21+8*pulseAt(phase,4-j*.42,7);
    hook(wine,8,x,38,x+27,0,x+2,-42);
    l('#fe7771',3,x,24,x+14,-6,x,-36);
  }
  at(28+6*t+11*probe,0,-.08*t,()=>{
    b(wine,-20,-25,24,-27,43,-4,24,25,-26,29);
    pair(()=>hook(bone,12,21,15,62,45+14*t,93,7+10*t+11*probe));
    hook(darkRed,17,14,0,66,-6,98+16*t+28*probe,8*t);
    hook('#fa6d70',6,22,-4,53,-9,96+16*t+28*probe,8*t);
    gaze(14,-20,13,wine,false,d.phase);
  });
}
function clot(d:Brush){
  const {t,dark,bone,at,pair,e,oval,b,l,cord,hook,fleck}=d;
  pair(s=>{
    const grip=pulseAt(d.stride,(s<0?Math.PI:0)+1.82,4);
    const x=51+(d.stride===undefined?14*s*t:25*s*Math.cos(d.stride)),y=60+9*s+9*grip;
    cord(wine,17,-17,23,-51,y,2,y+14,x,y);
    oval(blood,x,y,16,12);
    for(let i=0;i<3;i++)hook(bone,8,x+7,y-8+i*7,x+26,y+10*i,x+39-17*grip,y-14+9*i+11*grip+8*pulseAt(d.phase,i*.47+s,7));
    hook(rot,12,-17,12,-84,77,-91,27+t*15*s);
  });
  b(darkRed,-98,-5,-64,-51,7,-47,51,-31,64,27,-7,53,-69,39);
  oval(wine,-12,0,56,47,.18);
  for(let i=0;i<3;i++)hook(blood,10,-54+14*i,32,-23+14*i,14,-26+14*i,-43);
  seam(d,-58+6*swayAt(d.stride,1.7),12,.22,6);
  at(42+5*t,-7,-.18,()=>{
    oval(wine,0,0,37,31);
    pair(()=>{e(dark,19,13,11,7);fleck('#ff9872',21,13,5)});
    l(skin,4,27,-17,33,0,28,15);
    for(let i=-1;i<=1;i++)l(darkRed,4,26,i*8,37,i*8);
    hook(blood,8,-15,-20,16,-33,41,-21);
  });
}
function cell(d:Brush){
  const {t,at,e,oval,b,hook,fleck}=d;
  // Sweep by angular position, since the insertion order spirals around the cell.
  for(let j=0;j<20;j++)at(0,0,j*2.4,()=>{
    const wave=d.phase===undefined?undefined:2*d.phase-j*4.8;
    const length=92+j%4*7+10*swayAt(wave,1.6);
    const y=wave===undefined?(j%2?1:-1)*(17+11*t):10*(j%2?1:-1)+31*Math.sin(wave);
    hook(j%3?darkRed:rot,7,47,0,81,wave===undefined?y*2:34*Math.sin(wave+.94),length,y);
  });
  b('#edc8c0',-72,-11,-54,-55,-7,-73,42,-55,70,-20,61,40,18,71,-48,56);
  e('#f8e2d9',-3,-5,54,49);
  for(let i=0;i<20;i++)at(0,0,i*2.4,()=>{
    const r=52+i%3*4+4*swayAt(d.phase,i*2.4);
    oval('#d48f88',r,0,i%2?6:8);
    e(wine,r+2,1,3);
  });
  for(let j=0;j<4;j++)fleck('#e1afb4',-27+j*6,-19+j*13,4+j%2*3);
  const x=24+4*t+13*swayAt(d.phase,1.57),y=-7+19*swayAt(d.phase);
  oval(rot,x,y,16,14+4*pulseAt(d.phase));fleck('#ff746e',x+4,y,8);
}
function fold(d:Brush,index:number,tip:boolean){
  const {t,pair,oval,hook}=d;
  // Preserve each simulation link's center. A swallow passes down the folds.
  const push=pulseAt(d.phase,1.82+index*.76,5);
  if(tip)hook(rot,40,0,0,-85,11+13*swayAt(d.phase),-107,-40+14*t+23*swayAt(d.phase,.83));
  oval(index%2?skin:'#c37a67',0,0,59,38+4*t+8*push);
  hook(pulp,10,-18,-34-7*push,16,-21,6,32+6*push);
  hook(rot,6,-6,-36-8*push,30,0,10,36+7*push);
  pair(()=>hook(rot,8,-8,30+7*push,-16,46+6*push,-31,48+8*push));
}
function worm(d:Brush){
  const {t,bone,at,pair,e,oval,hook}=d;
  const gape=pulseAt(d.phase??d.stride,1.3,4);
  oval(skin,3,0,58,46+5*pulseAt(d.phase??d.stride,2.5,4));
  for(let j=0;j<3;j++)hook(j%2?pulp:rot,9,-36+j*19,39,-19+j*19,0,-38+j*19,-42);
  at(52+8*t,0,0,()=>{
    oval(rot,0,0,34,42);
    e(darkRed,10,0,26,32+4*gape);
    pair(()=>{
      hook(bone,9,9,29,24,24,34,8+7*t+13*gape);
      for(let i=0;i<3;i++)hook(pulp,7,-9+i*8,20,-6+8*i,11,-5+8*i,7+2*t);
      hook(rot,6,24,26,58,49,66,14+t*16+14*gape);
    });
    hook(blood,9,3,0,36,7,53+17*gape,-3*t);
  });
}
study('hemophage','Glut','blood feeder','an extending stylet between curved fangs',18,sucker);
study('clot_shambler','Glut','shambling clot','a stitched face and grasping arms',25,clot);
study('pale_corpuscle','Glut','arterial scavenger','a red nucleus and a fringe of cilia',21,cell);
study('tract_worm','Glut','folded parasite','fleshy rings behind a grasping mouth',18,worm,fold);
