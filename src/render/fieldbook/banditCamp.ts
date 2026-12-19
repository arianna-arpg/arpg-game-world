import {study} from './passFifteen';
import type {Brush} from './portraitInk';
import {coat,hand,hood} from './tollRoad';

const pine='#478e84',foam='#9eead2',hide='#805137',willow='#b58b51',rust='#b66338',purple='#905ca7',lilac='#e0a9e3',tawny='#d5994e';
function witch(d:Brush){
  const {t,bone,gold,at,pair,oval,p,l,cord,hook,fleck,gem,halo}=d;
  pair(s=>{
    const x=44+17*s*t;
    p(pine,21,9,-18,53,-90,59+12*t*s,-61,23,-19,0);
    hook(foam,11,-2,30,-48,22,-80,55+12*t*s);
    hand(d,pine,x,58);
    if(s<0){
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
  for(const y of [-15,10]){oval(hide,-54,y,17,12);l(gold,5,-45,y-9,-45,y+9)}
  hood(d,'#63b89f');
  p(pine,7,-33,-36,-42,-143,-76+15*t,-72,-16,4,31,-7,0);
  l(foam,4,-13,-27,-43,-36,-121,-66+13*t);
}
function traps(d:Brush){
  const {t,bone,gold,at,pair,ring,p,l,cord,fleck}=d;
  coat(d,willow);
  pair(s=>hand(d,hide,34+t*16*s,55));
  at(-48,12,-.4,()=>{
    p('#62362b',-24,-31,22,-31,30,28,-24,34);
    for(const y of [-15,0,15]){l(gold,4,-22,y,21,y);fleck(bone,7,y,4)}
  });
  at(34-16*t,-60,-.2*t,()=>{
    cord(hide,7,-46,0,77,0);
    p('#674b36',0,-30,61,-36,78,27,4,31);
    for(let i=0;i<4;i++){l('#c3a163',3,6,-27+16*i,64,-30+16*i);l('#c3a163',3,6+i*16,-30,16+i*16,28)}
    for(const x of [0,67])for(const y of [-32,26])fleck('#bcc3c2',x,y,6);
  });
  at(34+16*t,55,.16*t,()=>{
    for(let i=0;i<2;i++)ring(gold,4,14,2,20+i*6,15+i*6);
    l(bone,4,12,3,36,8,62,-3);
  });
  hood(d,willow);
}
function champ(d:Brush){
  const {t,gold,pair,oval,ring,l,hook}=d;
  coat(d,rust,1.28);
  pair(s=>{
    const x=52+s*33*t;
    hand(d,'#bf714b',x,68,26);
    for(let i=0;i<5;i++)ring(i%2?'#d2ac72':'#aca49b',5,-45-i*14,55+Math.sin(i*.78+t*s)*8,11,i%2?5:9);
    oval(hide,-32,53,27,23);
    for(let j=0;j<3;j++)hook(tawny,12,-22,28+j*12,-50,35+j*13,-76,23+j*9);
    oval('#693a32',x,68,29,26,-.16);
    for(let j=-1;j<=1;j++)l('#d38151',12,x+6,67+13*j,x+23,65+12*j);
    l(gold,6,x-15,49,x-10,68,x-15,87);
  });
  hood(d,rust,17,0,1.1);
}
function skald(d:Brush){
  const {t,bone,gold,at,pair,e,oval,p,b,l,hook,gem}=d;
  pair(s=>{
    const x=36+19*t*s;
    p(purple,3,0,-5,45,-138,51+17*s*t,-112,34+13*s*t,-134,17+16*s*t,-54,4);
    hook(lilac,11,-13,24,-73,32,-129,47+17*t*s);
    hand(d,purple,x,59);
    if(s<0)for(let i=0;i<3;i++)gem(lilac,x-57+i*29,78+6*Math.sin(i+t),11,.27*t);
    else at(x,59,.24+.18*t,()=>{
      b('#c88d57',-20,3,38,16,57,-12,100,16,62,35,9,28);
      oval(gold,77,0,15,35,-.66);e('#4a293b',79,0,10,29,-.66);
      l(bone,5,-10,6,18,18,53,15);
    });
  });
  b('#60396b',-86,0,-18,52,26,8,-9,-43);
  hood(d,'#ae70c3',26,-2);
}
function banner(d:Brush){
  const {t,bone,gold,at,pair,p,l,cord,hook,fleck,gem}=d;
  coat(d,tawny);
  pair(s=>{
    const x=42+t*13*s;
    hand(d,'#706466',x,56,18);
    if(s<0)at(x,58,.11*t,()=>{
      cord(hide,8,-143,0,50,0);
      p('#a26031',-123,3,-123,59,-44,64+16*t,-64,31,-25,12,-23,4);
      p(tawny,-121,4,-120,50,-63,52+16*t,-82,30,-33,7);
      l(bone,5,-106,4,-106,50);gem(bone,-83,24,14);
      gem(gold,55,0,18);
    });
    else at(x,56,.28*t,()=>{
      l(gold,6,9,-13,9,13);hook('#c7c7c6',17,13,0,66,4,94,-20);
    });
  });
  hood(d,tawny);
  l('#79747c',9,-5,-26,-17,0,-6,23);fleck(gold,-7,-27,6);
}
study('bandit_powder_witch','Upright','powder witch','mint veil, powder pouches and flame motes',18,witch);
study('bandit_trapsmith','Upright','snaresetter','weighted net and slip loop',19,traps);
study('pit_champion','Upright','pit champion','trailing chains and great wrapped fists',23,champ);
study('warband_skald','Upright','warband skald','lilac pennants and curling horn',20,skald);
study('camp_bannerman','Upright','camp bannerman','split ochre field standard',21,banner);
