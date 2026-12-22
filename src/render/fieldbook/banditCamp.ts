import {study} from './passFifteen';
import type {Brush} from './portraitInk';
import {cycleProgress,flagFold,footfall,processionStep,pulseAt,swayAt,swingChain} from './livingMotion';
import {soundWaves} from './soundWaves';
import {coat,hand,hood} from './tollRoad';

const pine='#478e84',foam='#9eead2',hide='#805137',willow='#b58b51',rust='#b66338',purple='#905ca7',lilac='#e0a9e3',tawny='#d5994e';
function witch(d:Brush){
  const {t,bone,gold,at,pair,oval,p,l,cord,hook,fleck,gem,halo}=d;
  const phase=d.phase??d.stride;
  const spill=pulseAt(d.phase,2.48,5);
  processionStep(d,hide,44);
  pair(s=>{
    const x=44+17*s*t-16*s*spill,hem=12*t*s+14*s*swayAt(phase,1.16);
    p(pine,21,9,-18,53,-90,59+hem,-61,23,-19,0);
    hook(foam,11,-2,30,-48,22,-80,55+hem);
    hand(d,pine,x,58);
    if(s<0&&phase!==undefined){
      halo(foam,x+9,58,27+16*spill);
      for(let i=0;i<5;i++){
        const u=cycleProgress(d.phase===undefined?phase:2*phase,i*1.257);
        const spread=Math.sin(2.4*i+3*u),size=Math.sin(u*Math.PI);
        fleck(foam,x+9+u*(41+20*spill),58+u*(22+33*spread),8*size);
      }
    }else if(s<0){
      for(let i=0;i<3;i++){
        const a=t+i*2.094;
        fleck(foam,x+13+18*Math.cos(a),58+17*Math.sin(a),7);
      }
      halo(foam,x+15,58,25);
    }else at(x,58,.16*t,()=>{
      cord(hide,6,-119,0,55,0);p(gold,34,0,61,-17,80,0,61,17);
      gem(foam,61,0,15);fleck(bone,62,0,6);
    });
  });
  for(const y of [-15,10]){
    const x=-54+7*swayAt(phase,y*.11);
    oval(hide,x,y,17,12);l(gold,5,x+9,y-9,x+9,y+9);
  }
  hood(d,'#63b89f');
  const fold=23*swayAt(phase,1.87);
  p(pine,7,-33,-36,-42,-143,-76+15*t+fold,-72,-16,4,31,-7,0);
  l(foam,4,-13,-27,-43,-36,-121,-66+13*t+.8*fold);
}
function traps(d:Brush){
  const {t,bone,gold,at,pair,ring,p,l,cord,fleck}=d;
  const phase=d.phase??d.stride;
  const test=pulseAt(d.phase,2.48,5),lag=swayAt(phase,1.2);
  const pole=34-16*t+18*test,loop=34+16*t-13*test;
  coat(d,willow,1,'light');
  pair(s=>hand(d,hide,s<0?pole:loop,55));
  at(-48,12,-.4+.09*lag,()=>{
    p('#62362b',-24,-31,22,-31,30,28,-24,34);
    for(const y of [-15,0,15]){l(gold,4,-22,y,21,y);fleck(bone,7,y,4)}
  });
  at(pole,-60,-.2*t-.26*test,()=>{
    cord(hide,7,-46,0,77,0);
    if(phase!==undefined){
      // Tie mesh, lead weights and border to the same four corners.
      const left=-30+10*lag-6*test,right=29+11*swayAt(phase,1.83)+5*test;
      const mesh='#c3a163';
      p('#674b36',0,-30,65,left,75,right,4,31);
      for(let i=0;i<=4;i++){
        const u=i/4;
        l(mesh,3,4*u,-30+61*u,65+10*u,left+(right-left)*u);
        l(mesh,3,65*u,-30+(left+30)*u,4+71*u,31+(right-31)*u);
      }
      for(const [x,y] of [[0,-30],[65,left],[75,right],[4,31]])fleck('#bcc3c2',x,y,6);
      return;
    }
    p('#674b36',0,-30,61,-36,78,27,4,31);
    for(let i=0;i<4;i++){l('#c3a163',3,6,-27+16*i,64,-30+16*i);l('#c3a163',3,6+i*16,-30,16+i*16,28)}
    for(const x of [0,67])for(const y of [-32,26])fleck('#bcc3c2',x,y,6);
  });
  at(loop,55,.16*t+.28*lag,()=>{
    for(let i=0;i<2;i++)ring(gold,4,14,2,20+i*6-7*test,15+i*6-6*test);
    l(bone,4,12,3,36,8-9*test,62+9*test,-3+11*swayAt(phase,2));
  });
  hood(d,willow);
}
function champ(d:Brush){
  const {t,gold,pair,oval,ring,l,hook}=d;
  const phase=d.phase??d.stride;
  coat(d,rust,1.28);
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const guard=pulseAt(d.phase,s>0?1.93:3.3,8);
    const x=52+(step?28*step.reach:s*33*t)+11*guard,y=68-17*guard+11*(step?.lift??0);
    hand(d,'#bf714b',x,y,26);
    if(phase!==undefined)swingChain(-45,55,5,14,Math.PI,phase-.97*s,.47,(i,u,v,a)=>{
      ring(i%2?'#d2ac72':'#aca49b',5,u,v,11,i%2?5:9,a);
    });
    else for(let i=0;i<5;i++)ring(i%2?'#d2ac72':'#aca49b',5,-45-i*14,55+Math.sin(i*.78+t*s)*8,11,i%2?5:9);
    oval(hide,-32,53,27,23);
    for(let j=0;j<3;j++)hook(tawny,12,-22,28+j*12,-50,35+j*13,-76,23+j*9);
    d.at(x,y,-.35*guard,()=>{
      oval('#693a32',0,0,29,26,-.16);
      for(let j=-1;j<=1;j++)l('#d38151',12,6,13*j-1,23,12*j-3);
      l(gold,6,-15,-19,-10,0,-15,19);
    });
  });
  hood(d,rust,17,0,1.1);
}
function skald(d:Brush){
  const {t,bone,gold,at,pair,e,oval,p,b,l,hook,gem}=d;
  const call=pulseAt(d.phase,1.95,2);
  processionStep(d,hide,44);
  pair(s=>{
    const x=36+(d.stride===undefined?19*t*s:14*s*Math.cos(d.stride-.3))+s*10*call;
    const grip=59-(s>0?28:4)*call;
    const trail=17*t*s+9*s*swayAt(d.stride,1.3);
    p(purple,3,0,-5,45,-138,51+trail,-112,34+13*s*t,-134,17+16*s*t,-54,4);
    hook(lilac,11,-13,24,-73,32,-129,47+trail);
    hand(d,purple,x,grip);
    if(s<0)for(let i=0;i<3;i++){
      const accent=pulseAt(d.phase,1.32+.6*i,16);
      gem(lilac,x-57+i*29,78+6*Math.sin(i+t)+14*accent,11+3*accent,.27*t+.3*accent);
    }
    else at(x,grip,.24+.18*t-.23*call,()=>{
      b('#c88d57',-20,3,38,16,57,-12,100,16,62,35,9,28);
      oval(gold,77,0,15,35,-.66);e('#4a293b',79,0,10,29,-.66);
      l(bone,5,-10,6,18,18,53,15);
      if(d.phase!==undefined)at(79,0,-.66,()=>soundWaves(d,'shriek',0,'#ffc881'),.51);
    });
  });
  b('#60396b',-86,0,-18,52,26,8,-9,-43);
  hood(d,'#ae70c3',26,-2);
}
function banner(d:Brush){
  const {t,bone,gold,at,pair,p,l,cord,hook,fleck,gem}=d;
  const raise=pulseAt(d.phase,2.1,5),plant=pulseAt(d.phase,3.13,13);
  const snap=14*plant-8*raise;
  const edge=flagFold(d,1,snap),fold=flagFold(d,.52,snap);
  coat(d,tawny,1,'light');
  pair(s=>{
    const x=42+t*13*s-s*(27*raise-24*plant+19*swayAt(d.stride));
    hand(d,'#706466',x,56,18);
    if(s<0)at(x,58,.11*t+.4*raise-.13*plant,()=>{
      cord(hide,8,-143,0,50,0);
      p('#a26031',-123,3,-123+edge,59,-44+edge,64+16*t,-64+fold,31,-25+flagFold(d,.18,snap),12,-23,4);
      p(tawny,-121,4,-120+edge*.85,50,-63+edge*.85,52+16*t,-82+fold,30,-33,7);
      l(bone,5,-106,4,-106+edge*.85,50);gem(bone,-83+flagFold(d,.36,snap),24,14);
      gem(gold,55,0,18);
    });
    else at(x,56,.28*t+.37*plant,()=>{
      l(gold,6,9,-13,9,13);hook('#c7c7c6',17,13,0,66,4,94,-20);
    });
  });
  at(-7*plant,0,-.22*raise+.15*plant,()=>{
    hood(d,tawny);
    l('#79747c',9,-5,-26,-17,0,-6,23);fleck(gold,-7,-27,6);
  });
}
study('bandit_powder_witch','Upright','powder witch','mint veil, powder pouches and flame motes',18,witch);
study('bandit_trapsmith','Upright','snaresetter','weighted net and slip loop',19,traps);
study('pit_champion','Upright','pit champion','trailing chains and great wrapped fists',23,champ);
study('warband_skald','Upright','warband skald','lilac pennants and curling horn',20,skald);
study('camp_bannerman','Upright','camp bannerman','split ochre field standard',21,banner);
