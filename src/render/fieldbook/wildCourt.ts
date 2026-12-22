import {study} from './passSixteen';
import {cycleProgress,footfall,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';

const bark='#7f5037',sap='#c48851',bud='#beed75',leaf='#6d9b42',pine='#3d663a',dew='#ddff9f';
function leaves(d:Brush,x:number,y:number,a:number,k=1){
  const {at,b,l,hook}=d;
  at(x,y,a+.32*swayAt(d.phase??d.stride,.037*x+.019*y),()=>{
    b(leaf,0,0,9,-13,42,0,15,10);
    l(bud,2,0,0,27,-2);
    hook(pine,12,3,1,14,10,23,21);
  },k);
}
function warden(d:Brush){
  const {t,dark,at,pair,oval,p,l,cord,hook,fleck,gem,halo}=d;
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const x=30+t*s*18-15*(step?.reach??0);
    cord(bark,18,-16,20,-37,50,x,50);
    if(s>0)at(x,55,-.12*t+.17*swayAt(d.phase,1.1),()=>{
      cord(bark,8,-128,4,57,0,75,12,94,0);
      hook(leaf,5,-99,4,-42,-20,14,4);
      leaves(d,49,0,-.84);
      const light=pulseAt(d.phase,2.5,3);
      halo(bud,80,0,38+26*light);oval(bud,80,0,12+5*light);
    });
    oval(sap,x,50,11);
    for(let i=0;i<3;i++)hook(sap,6,x,44+i*6,x+16,43+8*i,x+19,46+8*i);
    hook(bark,17,-11,18,-26,89,-96,84+t*s*9);
    hook(sap,8,-41,61,-27,86,-36,107);
    leaves(d,-64,78,2.67+t*s*.23);
    leaves(d,-38,64,.68);
    hook(bark,21,-8,13,-69,44,-117+26*(step?.reach??0),28+12*t*s-14*(step?.lift??0));
    hook(leaf,6,-52,27,-97,23,-105+26*(step?.reach??0),55+8*t*s-14*(step?.lift??0));
  });
  p(bark,-88,0,-69,-28,-22,-34,29,-31,56,-18,64,16,28,32,-32,37,-68,22);
  pair(()=>{
    p(sap,23,16,-38,16,-84,6,-25,2,9,9);
    l('#4d332c',4,-58,24,-31,27,0,19);
    p(dark,2,28,26,10,51,8,37,22);fleck(bud,32,15,7);
    leaves(d,-18,23,2.87);
  });
  p('#ad7246',-17,0,12,-10,53,0,14,10);gem(bud,-25,0,11+6*pulseAt(d.phase,1.1));
}
function sprite(d:Brush){
  const {t,bone,pair,oval,ring,hook,fleck,halo}=d;
  halo(bud,0,0,87+17*swayAt(d.phase,1.2));
  pair(s=>{
    hook(pine,18,-21,21,-69,64,-102,34+s*15*t);
    hook(bone,12,-21,31,-52,58,-52,83+s*12*t);
    const x=89+12*swayAt(d.phase,s*1.4),y=31+19*swayAt(d.phase,s*1.4+.92);
    hook(leaf,6,21,33,94,89+s*24*t,x,y);
    fleck(dew,x,y,6+5*pulseAt(d.phase,s*1.4));
  });
  oval('#86cb53',0,0,61,53);
  ring(dew,3,0,0,68,54,t*.36,-.28,3.55);
  for(let i=0;i<4;i++)hook(dew,7,16-i*16,-34,3-i*12,3,16-i*16,34);
  pair(()=>{fleck(pine,36,15,8);fleck(dew,39,14,5)});
}
function singer(d:Brush){
  const {t,dark,at,pair,e,oval,ring,p,b,l,hook,fleck}=d;
  pair(s=>{
    for(let j=0;j<3;j++){
      const y=8+j*23+s*t*16+13*swayAt(d.phase,j*.95);
      hook(pine,9,26,0,-39,y,-132+11*j,y+10);
    }
    for(let j=2;j>=0;j--)at(18,0,.15*t*s-j*.33+.18*swayAt(d.phase,j*.94),()=>{
      b(j%2?leaf:'#94c972',1,0,-24,-32,-102,-16,-115,2,-66,27,-19,24);
      hook(dew,5,-9,0,-65,11,-96,0);
    });
    leaves(d,25,25,2.25,.94);
  });
  ring(dew,3,-8,0,51,73,.23*t,.26,5.97);
  at(34,0,t*.14,()=>{
    p(bark,-54,0,-32,-14,-39,-31,-17,-24,24,-34,42,-19,42,19,24,34,-18,22,-42,31,-30,12);
    l(sap,4,-42,1,-19,-13,8,-10);
    const song=pulseAt(d.phase,1.2,4);
    oval(sap,22,0,24,32+6*song);e(dark,26,0,17+4*song,24+7*song);
    if(d.phase!==undefined){
      const wave=cycleProgress(d.phase,.6);
      d.c.save();d.c.globalAlpha*=Math.sin(wave*Math.PI);
      ring(dew,3,53+42*wave,0,11+17*wave,21+21*wave,0,-1.26,1.26);
      d.c.restore();
    }
    pair(()=>fleck(dew,30,10,4.7));
    for(let i=-1;i<=1;i++)hook(leaf,5,1,i*8,-41,i*34,-76,i*40+6*t);
  });
}
function briar(d:Brush){
  const {t,dark,bone,glow,at,pair,oval,p,b,cord,hook,fleck}=d;
  pair(s=>{
    const fore=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const hind=d.stride===undefined?undefined:footfall(d.stride,s,1);
    if(hind){
      const pad=-74+25*hind.reach,h=61-16*hind.lift;
      cord(pine,23,-48,22,-89,46,pad,h);
      oval(leaf,pad,h,19,14);
      for(let j=-1;j<=1;j++)hook(bone,7,pad+7,h+8*j,pad+28,h+13*j,pad+37,h-8+11*j);
    }
    const x=41+(fore?31*fore.reach:t*s*24),y=69-18*(fore?.lift??0);
    cord(pine,26,-6,24,-26,60,x,y);
    oval(leaf,x,y,22,18);
    for(let j=-1;j<=1;j++)hook(bone,10,x+11,y+10*j,x+42,y+1+14*j,x+68,y-11+j*14);
    for(let j=0;j<4;j++)hook(j%2?leaf:pine,21,6-22*j,24,-19-23*j,61,
      -52-22*j+24*(hind?.reach??0),72-j*9-14*(hind?.lift??0));
  });
  b(pine,-104,0,-68,-53,18,-57,58,-37,69,0,49,50,-52,58);
  for(let i=0;i<5;i++){
    const x=15-i*19+7*swayAt(d.phase??d.stride,i*.88);
    p(leaf,x+12,0,x,-43,x-29,-22,x-25,26,x,44);
    hook(bone,8,x,-34,x-14,2,x,35);
    hook('#c8bf75',10,x-11,-1,x-25,-7,x-36,-26-18*pulseAt(d.phase,i*.63));
  }
  at(51+7*t,0,.06*t,()=>{
    b('#608c40',-39,0,-24,-37,21,-34,47,0,21,34,-24,37);
    pair(()=>{
      p(dark,-6,26,19,8,36,13,27,22);fleck(glow,23,16,6);
      hook(leaf,10,17,8,0,8,-31,22);
      hook(bone,7,24,19,49,27,54,6+10*pulseAt(d.phase,3.8));
    });
    p('#92b550',-12,0,8,-9,43,0,8,9);
  });
}
study('sylvan_warden','Sylvan','forked oak','green shoots on antler boughs',24,warden);
study('thorn_sprite','Sylvan','floating burr','two hooked feelers',10,sprite);
study('grove_singer','Sylvan','bellflower','hollow branch above a petal skirt',17,singer);
study('briar_beast','Sylvan','bramble bear','bone thorns and triple claws',39,briar);
