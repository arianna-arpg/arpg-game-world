import {footfall,pulseAt,swayAt} from './livingMotion';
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
    const delay=s>0?1.64:4.86;
    const peek=pulseAt(d.phase,delay,3);
    const x=d.phase===undefined?44+6*s*t:34+28*peek;
    at(x,24,.3*s-.32*peek,()=>muzzle(d,'#896756',0,0,.36,0,false,delay));
  });
}
function king(d:Brush){
  const {t,pair,cord,hook,oval,ring,l,gold,at,gem,phase,stride}=d;
  tail(d,-65,0,42,0);tail(d,-56,-9,-52,1.8);
  oval('#83634b',-26,0,64,58);
  pair(s=>{
    const step=stride===undefined?undefined:footfall(stride,s,0);
    const x=step?21*step.reach:phase===undefined?14*s*t:0,y=10*(step?.lift??0);
    cord('#724d3e',18,-11,22,-50,66,28+x,82-y);
    const claw=step?x:0;
    for(let j=0;j<3;j++)hook('#e8c894',6,24+x,75+j*6-y,47+claw,74+j*9-y,62+claw,68+j*10-y);
    const delay=s===1?1.15:4.3,seek=pulseAt(phase,delay,5);
    at(0,0,.07*swayAt(stride,delay)+.04*seek,()=>{
      for(let j=0;j<4;j++)hook(j%2?'#c69a68':'#98724c',16,6,12+j*9,-35,18+j*14,-97+j*7,19+j*19);
      for(let j=0;j<4;j++)ring(gold,4,-55+10*j,29+j*6,9,6,.37);
    });
    const turn=.1*s*t+.28*seek+.12*swayAt(stride,delay);
    at(21+10*seek+6*swayAt(stride,delay+.8),56+4*seek,.59+turn,()=>{
      muzzle(d,'#856349',0,0,.82,0,true,delay);
    });
  });
  // Crown and brow share the centre neck while the flank heads cast about.
  at(7*pulseAt(phase,2.85,8),4*swayAt(stride,.65),.16*swayAt(phase,1)+.07*swayAt(stride,1.8),()=>{
    muzzle(d,'#c39463',49,0,1.01,.06*t,true,2.85);
    l(gold,6,26,-21,18,0,26,21);gem('#aa3339',22,0,11);
  });
}
study('verminkin_skulker','Vermin','warren scout','a hood of brown fur and a hooked blade',17,skulker);
study('verminkin_broodpriest','Vermin','brood priest','sickly mantle, swollen gland and bone charm',20,priest);
study('warren_nest','Fixture','reed tunnel','two snouts peering from woven wicker',25,nest);
study('rat_king','Vermin','three headed rat','a tangled pair of tails and a golden chain',32,king);
