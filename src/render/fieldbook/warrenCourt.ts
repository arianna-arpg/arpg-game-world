import {study} from './passTwentyOne';
import type {Brush} from './portraitInk';
import {kin} from './ratBurrows';
import {muzzle,tail} from './sewerFur';

function skulker(d:Brush){kin(d,'#735341','#43333c','skulker')}
function priest(d:Brush){kin(d,'#938644','#505632','priest')}
function nest(d:Brush){
  const {t,pair,cord,oval,b,hook,e,at}=d;
  b('#795134',-97,0,-79,-72,41,-75,82,0,38,81,-79,66);
  for(let i=0;i<7;i++){
    const y=(i-3)*18;
    hook('#c39253',12,16,y,-71,y*1.2,-110+i%3*12,y*1.5);
  }
  for(let i=0;i<4;i++){
    const x=i*21-71;
    cord('#956137',8,x,-55,x+8,4,x,57);
  }
  oval('#a16d43',37,0,39,66);e('#291d26',48,0,30,55);
  pair(s=>{
    hook('#e7b96c',5,12,50,46,82,100,53+12*s*t);
    at(44+6*s*t,24,.3*s,()=>muzzle(d,'#896756',0,0,.36,0));
  });
}
function king(d:Brush){
  const {t,pair,cord,hook,oval,ring,l,gold,at,gem}=d;
  tail(d,-65,0,42);tail(d,-56,-9,-52);
  oval('#83634b',-26,0,64,58);
  pair(s=>{
    cord('#724d3e',18,-11,22,-50,66,28+14*s*t,82);
    for(let j=0;j<3;j++)hook('#e8c894',6,24+14*s*t,75+j*6,47,74+j*9,62,68+j*10);
    for(let j=0;j<4;j++)hook(j%2?'#c69a68':'#98724c',16,6,12+j*9,-35,18+j*14,-97+j*7,19+j*19);
    for(let j=0;j<4;j++)ring(gold,4,-55+10*j,29+j*6,9,6,.37);
    at(21,56,.59+.1*s*t,()=>muzzle(d,'#856349',0,0,.82,0,true));
  });
  muzzle(d,'#c39463',49,0,1.01,.06*t,true);
  l(gold,6,26,-21,18,0,26,21);gem('#aa3339',22,0,11);
}
study('verminkin_skulker','Vermin','warren scout','a hood of brown fur and a hooked blade',17,skulker);
study('verminkin_broodpriest','Vermin','brood priest','sickly mantle, swollen gland and bone charm',20,priest);
study('warren_nest','Fixture','reed tunnel','two snouts peering from woven wicker',25,nest);
study('rat_king','Vermin','three headed rat','a tangled pair of tails and a golden chain',32,king);
