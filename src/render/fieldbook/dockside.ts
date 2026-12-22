import {hoofPose} from './herdMotion';
import {cycleProgress,gripPoint,pulseAt,swayAt} from './livingMotion';
import {study} from './passTwentyOne';
import type {Brush} from './portraitInk';
import {coat,hand,hood,sleeve} from './tollRoad';

const oak='#704131',ochre='#bb884b',steel='#b1bbc1',soot='#423135';
function boar(d:Brush){
  const {t,pair,at,cord,b,oval,p,e,hook,fleck,bone,dark}=d;
  const phase=d.stride??d.phase,root=pulseAt(d.phase,2,6)-.8*pulseAt(d.phase,3.7,9);
  cord(oak,6,-74,0,-139,-13,-111,31+11*t,-101,12+12*t+15*swayAt(phase,1));
  pair(s=>{
    for(const x of [-59,21]){
      const {reach,lift}=hoofPose(d,s,Math.sign(x),23,10*s*t);
      const y=phase===undefined?48:54-10*lift;
      if(phase!==undefined)cord('#744632',16,x,24,x+reach,y);
      oval(soot,x+reach,y,21,14,.42*lift);
    }
  });
  b('#8b5538',-107,-12,-87,-52,22,-64,75,-42,60,40,-12,64,-91,47);
  pair(()=>{
    for(let j=0;j<4;j++){
      const x=16-22*j;
      const arch=9*pulseAt(phase,1.95+j*.44,6);
      hook('#bb7948',11,x,12,x-31,28,x-38,39+arch);
      hook('#57362e',15,x+12,8,x-8,19,x-16,42+arch);
    }
  });
  for(let j=0;j<6;j++)hook(j%2?'#643d32':'#a77142',13,32-18*j,0,8-18*j,8,-16-18*j,0);
  at(54+8*t+6*root,0,.09*t+.26*root+.06*swayAt(d.stride,1.4),()=>{
    b('#905538',-46,-30,3,-43,57,-19,58,20,4,41,-43,28);
    pair(()=>{
      p('#603530',0,21,-42,43,-20,5);p('#bd7664',-9,21,-32,36,-18,16);
      hook(bone,13,39,14,79,45+(phase===undefined?9*t:0),47,68);
      fleck(dark,18,22,6);
    });
    oval('#c88670',54,0,16,21);pair(()=>e(soot,60,9,5,4));
  });
}
function shiv(d:Brush){
  const {t,pair,p,hook}=d;
  const beat=d.phase??d.stride;
  coat(d,'#88653c',1,'light');
  pair(s=>{
    const feint=pulseAt(d.phase,s>0?2.1:3.05,10);
    const x=31+17*s*t+18*feint;
    hand(d,'#846440',x,56);
    p('#6c5335',17,32,-31,17,-97,43+t*12*s+15*swayAt(beat,s*1.2),-69,0);
    if(beat===undefined)hook(steel,12,x+4,56,76,63,99+8*s*t,44);
    else d.at(x,56,.67*feint+.19*swayAt(d.stride,s*1.5),()=>{
      hook(steel,12,4,0,45,7,68,-12);
      if(feint>.01)d.fleck(d.glow,64,-10,5*feint);
    });
  });
  hood(d,'#b59250',32,0,.96);
}
function ganger(d:Brush){
  const {t,pair,at,oval,l,cord}=d;
  const carrying=d.phase!==undefined||d.stride!==undefined;
  const brace=pulseAt(d.phase,2.63,5);
  // Keep the bar across the back as in the clinch and strike poses.
  const x=-56+21*brace+5*swayAt(d.stride,1.4);
  const tilt=carrying?.15*t-.24*brace:-.08*t;
  coat(d,'#73503e',1.35,'heavy');
  pair(s=>{
    if(carrying){
      const grip=gripPoint(x,0,tilt,0,s*73);
      sleeve(d,'#91604a',grip.x,s*grip.y,28);
    }else hand(d,'#91604a',41+8*s*t,73,28);
    oval('#805742',0,53,33,22);
    for(let i=-1;i<=1;i++)l(ochre,4,2+i*9,64,-4+i*9,37);
  });
  at(x,0,tilt,()=>{
    cord(oak,17,0,-104,0,104);
    pair(()=>{l(ochre,18,0,87,0,99);l('#45342a',6,1,67,1,71)});
    if(carrying)pair(()=>{
      oval('#b5754d',0,73,12,13);
      for(let i=-1;i<=1;i++)l('#ecb781',3,-4,73+5*i,6,73+5*i);
    });
  });
  hood(d,'#79523b',29,0,1.12);
}
function bellSwing(phase:number|undefined,pose:number){
  const lift=pulseAt(phase,2.52,3);
  const toll=phase===undefined?0:lift*Math.sin(4*(phase-2.14));
  return {x:39+11*pose+26*lift,tilt:.23*pose+.48*toll,toll};
}
function captain(d:Brush){
  const {t,pair,p,hook,cord,oval,l,gold,at}=d;
  const beat=d.phase??d.stride,call=pulseAt(d.phase,2.52,3);
  const bell=bellSwing(d.phase,t);
  const mantle=(s:number)=>{
    const hem=13*swayAt(beat,1.2*s);
    const fold=beat===undefined?0:-18;
    p('#684133',20,0,-13,55+fold,-112,64+t*11+hem+fold,-88,0);
    hook(ochre,7,4,31,-70,25,-108,58+hem+fold);
  };
  if(beat===undefined)pair(mantle);
  coat(d,'#9b6a3a',1,'heavy',beat===undefined?undefined:mantle);
  pair(s=>{
    const x=(s>0?bell.x:39-11*t-12*call)+7*s*swayAt(d.stride);
    hand(d,ochre,x,66,19);
    if(s<0){
      at(x,66,.43*call+.12*swayAt(d.stride,.7),()=>{
        cord(oak,7,-43,0,11,0);hook(steel,15,0,0,61,13,82,-21);
      });
    }else at(x,66,bell.tilt,()=>{
      cord(oak,6,0,0,17,0);
      const clapper=14*bell.toll-5*swayAt(d.stride,.6);
      if(beat!==undefined)l(gold,4,17,0,40,clapper);
      oval(gold,40,clapper,6);
      p(ochre,10,-6,28,-13,36,-21,36,21,26,13,10,8);
      l(gold,5,34,-16,34,16);
    });
  });
  // Each echo leaves at the strike angle, independent of the return swing.
  if(d.phase!==undefined)for(const strike of [1.75,2.54,3.32]){
    const u=cycleProgress(d.phase,strike)*4.6;
    if(u>=1)continue;
    const origin=bellSwing(strike,.68*Math.sin(strike));
    at(origin.x,66,origin.tilt,()=>{
      d.c.globalAlpha*=Math.sin(Math.PI*u)**2;
      d.ring(d.glow,3,29,0,20+42*u,24+42*u,0,-.82,.82);
    });
  }
  hood(d,ochre,26);
  pair(()=>l('#f0c36f',4,-14,3,-7,26,6,31));
}
study('sounder_boar','Wild','sounder boar','ridged bristles, turned tusks and a curled tail',24,boar);
study('gutter_shiv','Bandit','dock thief','a split coat and two short slivers of steel',17,shiv);
study('press_ganger','Bandit','press ganger','broad leather shoulders and a crosswise cudgel',24,ganger);
study('crimp_captain','Bandit','crimp captain','gold braid, muster bell and curved cutlass',22,captain);
