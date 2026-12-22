import {wingBeat} from './wingMotion';
import {study} from './passSixteen';
import {pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';
import {coat,hand} from './tollRoad';

const walnut='#73402c',oak='#b87642',brass='#d6a458',mauve='#a278b0',black='#412e4e',lilac='#dcbfe3';
function mimic(d:Brush){
  const {t,dark,bone,glow,at,pair,e,oval,p,l,cord,hook,fleck}=d;
  const yawn=pulseAt(d.phase,2.8,3);
  const open=24+t*14+16*yawn;
  const span=open+36;
  p('#381e2c',4-span,-83,4+span,-83,4+span,83,4-span,83);
  pair(()=>{
    for(const j of [-1,1])oval(walnut,4+(span-16)*j,85,11,7);
    p('#ad5153',-36,48,32,61,51,77,-42,74);
  });
  for(const s of [-1,1])at(4+s*open,0,0,()=>{
    p(oak,0,-85,40,-85,46,-72,46,72,40,85,0,85);
    l(walnut,4,27,-81,27,81);
    l('#e6ac69',3,22,-81,22,81);
    pair(()=>{
      p(brass,0,51,45,51,46,67,0,67);fleck(walnut,33,59,4);
      for(let i=0;i<3;i++){
        const y=13+22*i+(s<0?5:0);
        p(bone,2,y-9,2,y+10,i===1?-32:-17,y+2);
      }
    });
    l('#4b2a25',6,0,-84,0,84);
  },s,1);
  // The tongue slips out after the lid, then the tip curls back.
  const reach=pulseAt(d.phase,3.24,4),curl=swayAt(d.phase,1.14);
  at(0,0,0,()=>{
    cord('#a03b4d',21,0,1,28,4,35,45,84,45,96,1-28*t);
    hook('#df6b74',12,88,37,110,12,81-21*curl,-16-28*t+18*curl);
    l('#f2837c',4,0,-3,32,3,39,43,79,43);
  },d.phase===undefined?1:.74+.56*reach,1);
  at(-open,0,0,()=>{
    p(brass,-20,-15,3,-15,10,0,3,15,-20,15);
    e(dark,-4,0,7,9);fleck(glow,-4,0,4);
  });
}
// Rounded theatre masks, cut glass replica and stitched understudy half-mask.
function mask(d:Brush,col:string,kind:number){
  const {dark,gold,pair,tint,e,p,b,l,hook,gem}=d;
  if(kind===1)p(col,-33,0,-15,-28,13,-29,34,0,13,29,-15,28);
  else b(col,-38,0,-23,-29,11,-34,35,-13,35,13,11,34,-23,29);
  pair(()=>{
    if(kind===2)hook(gold,8,-3,23,-10,28,-30,37);
    p(dark,-13,19,7,6,18,11,9,20);
    l(tint(col,.75),3,-19,21,-28,5);
  });
  if(kind===2){const cry=pulseAt(d.phase,2.3,4);e(black,22,0,6+3*cry,4+8*cry)}
  else if(kind===3)l('#8a493a',3,22,-12,31,-4,27,10);
  else gem('#c99455',-15,0,7);
}
function bird(d:Brush){
  const {t,gold,at,pair,oval,p,b,l,hook,fleck}=d;
  const w=wingBeat(d.phase,6,.69);
  const call=pulseAt(d.phase,2.32,24)+.85*pulseAt(d.phase,3.42,31);
  pair(s=>{
    for(let i=0;i<3;i++)hook(i===1?mauve:black,15,-36,8,-104,i*12,-149+i*12,i*(28+8*w.fan)+s*19*w.bank);
    at(-5,20,d.phase===undefined?.36*t:.52*w.sweep+.12*s*w.bank,()=>{
      for(let i=0;i<4;i++){
        const x=-109+i*24+22*w.tip,y=67+i*(12+3*w.fan);
        hook(i%2?mauve:'#80578d',38,22,1,x+28,y*.62,x,y);
        hook(lilac,5,x+37,y-34,x+15,y-16,x,y);
      }
      b(mauve,40,0,-6,0,-68,41,-21,52,21,38);
      for(let j=0;j<3;j++)fleck(lilac,-23+14*j,35-5*j,4);
    },1,1-.47*w.fold);
  });
  oval(mauve,-18,0,66,42);
  hook(lilac,12,12,-7,-51,18,-76,3);
  at(43+7*t+10*call,0,.1*t+.22*swayAt(d.phase,1.4),()=>{
    oval(black,-4,0,41,36);
    mask(d,lilac,0);
    if(d.phase===undefined){
      p(gold,17,-9,29,-12,63,0,25,12);l(walnut,3,21,1,60,0);
    }else pair(()=>p(gold,18,0,25,12,63,13*call,31,6*call));
  });
}
function aper(d:Brush){
  const {t,bone,at,pair,p,cord,hook,gem}=d;
  const frost='#b3cfde',slate='#637b93';
  pair(s=>{
    const x=50+21*s*t,knock=pulseAt(d.phase,s*1.73,9);
    cord(slate,27,-5,25,-32,73,x,68-17*knock);
    p(frost,-20,24,-66,44,-41,89,14,79,7,46);
    gem('#e5ffff',-32,60,29,.57+.31*knock);
    at(x,68-17*knock,t*.1-.44*knock,()=>{
      p(frost,-32,16,-26,-15,11,-20,24,3,16,23);
      for(let j=-1;j<=1;j++)hook(bone,8,12,j*13,45,16*j,54,13*j-9);
    });
    p(slate,-6,1,-37,26,-100,48,-64,0);
    gem(frost,-55,21,35,-.42);
  });
  p('#89a6b9',28,-31,-27,-47,-78,0,-27,47,28,31);
  for(const [x,y] of [[-6,-29],[-18,26],[-39,0]])gem(frost,x,y,43,y*.019);
  at(39,0,-.11*t,()=>{
    p(slate,-41,0,-25,-41,16,-35,52,0,16,35,-25,41);
    mask(d,'#e2f2f2',1);
    pair(()=>hook(bone,10,24,21,50,29,55,11));
  });
}
function haunt(d:Brush){
  const {t,gold,at,pair,oval,p,l,hook,fleck}=d;
  pair(s=>{
    const y=20*s*t+13*swayAt(d.phase,1.4*s);
    p(black,39,12,-14,54,-135,76+y,-97,38,-153,12+y,1,0);
    p('#77547f',31,15,-8,46,-103,60+y,-49,34,-116,30+y);
    const x=-70+21*swayAt(d.phase,.81*s);
    l(lilac,4,31,22,11,89,-44,62,x,99+y);
    fleck(gold,x,99+y,6);
    hook(mauve,13,-2,22,-51,11,-126,26+y);
  });
  p(mauve,13,-32,-138,t*23,-13,26);
  at(32+t*10,0,.24*t,()=>{
    oval(black,-8,0,43);
    mask(d,lilac,2);
  },1.19);
}
function understudy(d:Brush){
  const {t,bone,at,pair,oval,p,l,cord,hook}=d;
  coat(d,'#cda670');
  pair(s=>{
    const x=34+s*t*22;
    hand(d,'#986039',x,55);
    at(x,55,.1-.25*t*s-.36*pulseAt(d.phase,1.41*s,7),()=>{
      cord(walnut,6,-12,0,19,0);
      p('#d2d5d5',14,0,32,-8,82,3,55,9,25,9);
      l('#817780',3,22,3,74,3);l(brass,6,16,-13,16,13);
    });
  });
  // Symmetric folds rooted on the spine, independent of the moving arms.
  pair(()=>{
    p('#cd995a',19,0,-5,33,-73,48+t*4,-62,32,-103,15,-87,0);
    hook(bone,11,2,10,-25,23,-73,36+t*4);
  });
  p(bone,-9,0,-74,-14,-96,0,-74,14);
  at(25,0,.14*t+.3*swayAt(d.phase,1.23),()=>{
    oval('#663930',-3,0,39,35);
    mask(d,bone,3);
    hook(brass,10,-23,7,-48,19,-54,0);
  });
}
study('mimic','Masque','hungry coffer','hinging jaws and a curling tongue',21,mimic);
study('mockthrush','Masque','masked bird','gold beak through a violet mask',12,bird);
study('glasskin_aper','Masque','mirror ape','quartz knuckles and a faceted mask',20,aper);
study('masque_haunt','Masque','floating mask','trailing ribbons and an open cry',17,haunt);
study('the_understudy','Masque','knife double','stitched smile and a pleated mantle',17,understudy);
