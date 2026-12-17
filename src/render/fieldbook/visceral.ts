import {study} from './passTwenty';
import type {Brush} from './portraitInk';
import {seam} from './sutures';

const gut='#903943',wine='#622236',rose='#d4776b',lip='#f0a386',acid='#d8ed65';
function retcher(d:Brush){
  const {t,at,oval,b,p,hook,l,fleck,gaze,dark}=d;
  hook(gut,26,-20,-20,-115,-60,-113,-9+14*t);
  b('#91653c',-107,6,-46,-76,42,-45,61,22,-44,77,-86,45);
  for(let j=0;j<3;j++){
    const x=j*29-67;
    oval(j===1?'#c1bd4c':'#a1a240',x,-5+j*4,34,49+6*t,-.19);
    hook('#e2df85',10,x-12,-34,x+16,-28,x+18,32);
  }
  seam(d,-71,23,-.31,4);
  hook(rose,17,-7,23,9,84,57,69-14*t);
  gaze(22,-39,16,'#bec54e');gaze(1,-50,9,rose);
  at(53+8*t,4,.14*t,()=>{
    b('#acb351',-46,-29,0,-16,33,-40,40,35,-23,38);
    oval(gut,24,0,24,35+5*t);b(dark,13,-23,43,-33,45,23,15,27);
    for(const i of [-1,1])for(let j=0;j<3;j++)p(lip,18+j*8,i*24,26+j*8,i*23,22+j*8,i*(10+j*2));
    l(acid,7,19,6,40,10,54+9*t,4);fleck(acid,66+14*t,9,5);
  });
}
function pylorus(d:Brush){
  const {t,bone,b,at,oval,hook,l,gaze,cord}=d;
  cord(gut,23,-30,-17,-55,-58,-11,-89,40,-74+11*t);
  hook(bone,14,25,-77,71,-77,65,-53+t*8);
  b('#a54d42',-109,-41,-61,-65,12,-61,66,-33,53,34,-20,68,-93,35);
  for(let j=0;j<4;j++)hook('#e18565',19,-76+j*22,-48,-41+j*21,-30,-63+j*19,42);
  seam(d,-76,6,.22,6);
  at(38,-18,-.34,()=>{
    oval(gut,2,0,38,36);
    gaze(13,-19,12,lip);gaze(26,0,8,rose);gaze(4,2,8,rose);
    l(wine,7,-8,23,24,33,31,10);
  });
  at(-24,35,-.17*t,()=>{
    b(wine,-42,-7,1,-14,46,7,121,-8,125,62,63,83,-12,65);
    oval('#b74f48',73,32,54,37,-.21);
    for(let j=0;j<3;j++)hook(bone,16,97,8+j*20,136,4+j*23,148-j*6,-14+j*21);
    hook(rose,12,0,12,75,7,98,-3);seam(d,26,35,-.15,5);
  });
}
function watcher(d:Brush){
  const {t,at,hook,oval,gaze,fleck}=d;
  for(let j=0;j<18;j++)at(0,0,j*2.4,()=>{
    const r=84+j%4*8;
    hook(j%3?wine:'#502133',7,48,0,81,38+18*t,r,9+25*t);
    fleck(gut,62,3,6);
  });
  for(let i=-1;i<=1;i++)hook('#e7b05a',8,-38,i*21,-78,i*18,-124+10*i,i*40-12*t);
  oval('#e2af54',-4,0,71,65);gaze(17+6*t,0,54,'#f3ac31',true);
}
function weeper(d:Brush){
  const {t,at,b,oval,gaze,l,hook,fleck}=d;
  for(let j=-2;j<=2;j++){
    const x=-93+(j%2)*16-15*t,y=j*20+7*t;
    hook('#96d2dd',10,-23,j*22,x+15,y+9,x,y);
    fleck('#b6faff',x-9,y,8-Math.abs(j));
  }
  oval('#aebed6',-1,0,68,59,.13);gaze(13,-3,50,'#4bb4c8');
  b('#91dceb',-43,25,-5,36,34,37,52,19,41,42,6,51,-35,42);
  l('#eeffff',4,-23,36,14,46,41,29);
  for(let j=0;j<3;j++)at(22-20*j,43,.57,()=>{
    const r=21+8*t+j%2*11;
    hook('#a6e8fc',10,0,0,8,r,-2,r);fleck('#aff7fd',0,r,9-j);
  });
}
function shepherd(d:Brush){
  const {t,at,b,cord,hook,gaze,oval}=d;
  for(const s of [-1,1])for(let i=0;i<3;i++)hook(gut,15,-57+i*26,s*18,-81+i*31,s*52,-76+i*40+10*t,s*65);
  b(rose,-99,-8,-42,-47,34,-42,96,-3,36,44,-24,55);
  seam(d,-64,5,.09,8);
  for(const [a,x,y,r] of [[-2.9,-38,1,12],[-1.62,-14,-11,17],[1.8,-27,21,14],[.99,23,8,20],[-.51,18,-12,24]]){
    at(x,y,a+t*.21,()=>{
      const h=61+r;
      oval(gut,0,0,19,14);cord(rose,12,0,0,31,14*t,h,-3);
      gaze(h,-3,r,'#a73653');
    });
  }
  gaze(53,10,10,wine);
}
study('bile_retcher','Glut','bilious crop','three swollen sacs pump a toothed throat',22,retcher);
study('pyloric_warden','Glut','gate muscle','a crushing right forelimb and a vestigial hook',34,pylorus);
study('lidless_watcher','Glut','lidless eye','follicles and barbed optic nerves',18,watcher);
study('weeping_orb','Glut','tear vessel','a milky eye overflowing its lower rim',16,weeper);
study('stalk_shepherd','Glut','walking ganglion','five independently swaying eyestalks',24,shepherd);
