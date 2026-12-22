import {wingBeat} from './wingMotion';
import {cycleProgress,footfall,pulseAt,swayAt} from './livingMotion';
import {study} from './passNine';
import type {Brush} from './portraitInk';
import {cricket} from './drylandStudies';
const clay='#956b4b',brown='#694530',white='#f6f4e4',pewter='#96a9b5',blue='#485574',aqua='#7ad3dc',ember='#e76228',stone='#897c6c';
function piper(d:Brush){
  const {t,dark,bone,at,pair,e,oval,b,l,hook,fleck}=d;
  const probe=pulseAt(d.phase,1.4,21)+pulseAt(d.phase,2.44,29)+.74*pulseAt(d.phase,3.4,42);
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const reach=step?step.reach:d.phase===undefined?s*t:0;
    const lift=step?.lift??0,x=12+41*reach,y=54-17*lift;
    l('#d7ab6b',5,-11,11,-31+22*reach*lift,45,x,y);
    for(let j=-1;j<2;j++)l('#d7ab6b',3,x,y,x+16-11*lift,y+j*6);
  });
  oval(bone,-15,0,66,34);
  pair(()=>{b('#958571',29,7,-3,41,-90,32,-51,5);l(white,5,6,26,-23,31,-56,21);for(let i=0;i<3;i++)e(brown,-13-i*16,12,4,2)});
  const nod=d.stride===undefined?0:6*Math.sin(2*d.stride-.7);
  at(46+10*probe+nod,0,.18*t+.24*swayAt(d.phase,1.2),()=>{
    oval(bone,0,0,27,23);hook(brown,9,19,0,76,-1,94-34*probe,9);
    pair(()=>{l('#786653',9,-17,18,8,15);fleck(dark,5,16,5)});
  });
}
function gull(d:Brush){
  const {t,dark,gold,at,pair,oval,p,b,hook,fleck}=d;
  const w=wingBeat(d.phase,3,.99);
  pair(s=>{p(white,-18,0,-97,23+9*w.fan+s*11*w.bank,-92,-3+s*11*w.bank);
    at(0,14,d.phase===undefined ? .18*t : .22*w.sweep+.14*s*w.bank,()=>{
      p(pewter,-38,0,27,-7,51,66,-5+13*w.tip,136-12*w.fold,-23+7*w.tip,91,-12,61);
      for(let i=0;i<4;i++){
        const dx=(18-2*i)*w.tip,dy=(15-2*i)*w.fold;
        hook(blue,18,28-i*11,75,19-i*11+dx*.6,116-dy*.6,-16-i*11+dx,149-11*i-dy);
        hook(white,7,11-i*11+dx*.45,107-i*4-dy*.45,10-i*11+dx*.6,117-dy*.6,-8-i*11+.8*dx,132-8*i-.8*dy);
      }
      b('#e0e3df',-24,6,14,-8,47,52,36,79,5+7*w.tip,105-6*w.fold,9,63);
    },1,1-.32*w.fold);
  });
  oval(white,-5,0,65,24);oval(white,50,0,28,21);pair(()=>fleck(dark,61,14,4));hook(gold,14,68,0,95,0,90,9);
}
export function swift(d:Brush,n:number){
  const {t,dark,gold,at,pair,e,p,b,l,hook,fleck}=d;
  const coat=[blue,'#3885a7',aqua][n],light=[pewter,'#b1f4ef',white][n];
  const w=wingBeat(n===2?undefined:d.phase,n===1?7:5,n===1?.73:.94);
  const bank=n===1?.18*w.bank:0;
  pair(s=>{
    const sweep=d.phase===undefined?0:Math.cos(d.phase);
    hook(coat,n?16:12,-23,6,-74,6,-104,(n?39:23)+14*sweep+8*w.fan+s*11*w.bank);
    at(7,11,(n===1?.16:n===2?.45:0)+(n===2||d.phase===undefined ? .24*t : .34*w.sweep+.1*s*w.bank+s*bank),()=>{
      if(n===2){
        hook('#91bacf',25,2,6,3,65,-50-17*sweep,84);
        hook(light,21,7,8,47,62,17+23*sweep,105);
        hook(coat,13,5,10,14,84,-32,107);
      }else{
        b(coat,-31,-12,45,-12,34,68,-72+24*w.tip,138-21*w.fold,-22,41);
        hook(light,10,19,5,49,58,-56+20*w.tip,123-17*w.fold);
        for(let j=0;j<3;j++)hook(n===1?light:'#363346',12,-3-j*8,27,3-j*9,70,-54-j*11+15*w.tip,106-10*j-12*w.fold);
      }
    },1,n===2||d.phase===undefined?1-.29*sweep*sweep:1-.46*w.fold-.76*s*bank);
  });
  b(coat,-81,0,4,-27,54,-16,63,0,54,16,4,27);
  if(!n){l(pewter,4,-36,-3,0,-14,27,-9);pair(()=>e(white,44,12,3))}
  if(n)pair(()=>hook(light,10,39,7,-5,26,-62,5));
  p(n===1?gold:dark,45,-6,n===2?102:74,0,45,6);pair(()=>fleck(dark,42,11,5));
}
function marmot(d:Brush){
  const {t,dark,bone,at,pair,e,oval,l,cord,hook,fleck}=d;
  const {phase,stride}=d,beat=stride??phase;
  const call=pulseAt(phase,1.84,11)+.78*pulseAt(phase,2.62,16);
  const gather=pulseAt(stride,4.28,3),stretch=pulseAt(stride,1.14,3);
  hook(brown,26,-41,0,-100,24+12*gather,-119,-26+t*31+24*swayAt(beat,1.45));
  pair(s=>{
    const reach=stride===undefined?0:swayAt(stride,s*.13);
    oval(brown,-34-18*reach,36+7*gather,29,16,-.35+.37*reach);
    const x=48+(beat===undefined?13*s*t:22*reach-13*call);
    cord(brown,17,4,21,21,51+9*stretch,x,39-13*call-10*gather);
  });
  oval(clay,-18,0,65+8*stretch-6*gather,48+6*gather+4*call);
  pair(()=>{l('#c0925d',6,-54,23,-36,34,-9,34);oval(brown,22,27,12);e('#d2a26a',23,27,6)});
  at(38+9*call+7*stretch-7*gather,0,beat===undefined?t*.24:.26*swayAt(phase,.11)+.06*t,()=>{
    oval('#ac8155',-2,0,37,33);pair(()=>{e('#614335',9,17,10,8);fleck(dark,13,17,6);oval(bone,25,9+3*call,13+3*call,10+4*call)});
    e(dark,32+3*call,0,6,8);
  });
}
export function spiral(d:Brush,x:number,y:number,coat:string,k:number){
  const {at,tint,shade,oval,ring,fleck}=d;
  at(x,y,0,()=>{
    oval(coat,0,0,68,63);ring(shade(coat),9,0,0,49,48,0,-1.46,3.31);
    ring(shade(coat),8,-8,-6,39,35,0,3.21,6.18);ring(shade(coat),8,1,-9,30,26,0,-.08,3.2);
    ring(shade(coat),7,-8,-9,21,18,0,3.15,6.09);fleck(tint(coat),-4,-7,9);
    ring(tint(coat,.58),6,0,0,57,54,0,3.42,5.69);
  },k);
}
function snail(d:Brush){
  const {t,bone,at,pair,p,b,l,cord,hook,fleck}=d;
  const col='#a28b9e';
  const slide=swayAt(d.stride,.92),flex=d.phase===undefined?t:.24*t;
  hook('#6d6574',28,-47,0,-92,0,-136-12*slide,24*flex);
  b(col,-111,0,-76,-24,74,-38-8*slide,97+12*slide,0,74,38+8*slide,-76,24);
  pair(s=>{
    const eye=117+12*swayAt(d.phase,1.6*s)+9*slide;
    cord(col,6,61,12,94,17,eye,48+13*t*s);fleck('#d9d1df',eye,48+13*t*s,8);
    hook(col,7,71,9,96,8,103,13);
  });
  at(-17+6*flex,0,-.17,()=>{
    spiral(d,6,0,'#c8b09b',.84);
    p(bone,19,-23,21,20,-67,0);l('#96735d',4,-17,-14,-9,1,-16,12);
  });
}
function salamander(d:Brush,fire:boolean){
  const {t,dark,gold,at,pair,e,oval,b,l,cord,hook,fleck,halo}=d;
  const col=fire?'#cc5429':'#efcfcd';
  pair(s=>{for(const j of [-1,1]){
    const step=d.stride===undefined?undefined:footfall(d.stride,s,j===1?0:1);
    const x=39*j+16*(step?step.reach:d.phase===undefined?t*s*j:0),y=46-13*(step?.lift??0);
    cord(col,10,27*j,12,x-j*15,37,x,y);
    for(let i=-1;i<=1;i++)l(col,3,x,y,x+11+j*i*7,y+5-i*4);
  }});
  const tail=swayAt(d.phase??d.stride,1.3);
  if(fire){
    at(-39,0,-.38*t-.19*tail,()=>{b(col,12,0,-52,-32,-116,-8,-131,22,-80,8,-28,25);l('#f4b657',5,-23,0,-80,-11,-118,11)});
  }else hook(col,34,-40,0,-96,3,-159,49*t+22*tail);
  b(col,-88,0,-33,-24,12,-23,57,-14,58,14,12,23,-33,24);
  at(53,0,t*.17,()=>{
    if(!fire)pair(()=>{for(let i=0;i<3;i++)hook('#cd807c',10,-3-i*5,9,-2-i*8,37,-11-i*12-7*swayAt(d.phase,i*.7),49+13*pulseAt(d.phase,i*.69,4))});
    oval(fire?'#e27035':'#f1dedd',9,0,36,25);
    if(fire)pair(()=>fleck(dark,26,17,6));
    else pair(()=>e('#cb8f8f',35,7,2));
  });
  if(fire){for(let i=0;i<9;i++)fleck(gold,-66+i*11,i%2?9:-7,4+i%3+3*pulseAt(d.phase,.52*i,6));halo(ember,4,0,28+t*12)}
  else l('#fff3dc',4,22,-6,-46,-10,-109,19*t+9*tail);
}
function drifter(d:Brush){
  const {t,ring,b,hook,halo}=d;
  // The bell contracts first. The skirt fans out on the return stroke.
  const squeeze=pulseAt(d.phase,1.5,5),fan=pulseAt(d.phase,3.2,3);
  const w=54+8*t-24*squeeze+8*fan;
  for(let j=-2;j<=2;j++){
    const lag=swayAt(d.phase,2+.38*j);
    hook(j%2?'#a69aca':'#e5d9fc',13,7,12*j,-73,j*(24-8*squeeze)+14*swayAt(d.phase),
      -128+13*j*j+19*fan,j*(22+14*fan)+32*t+21*lag);
  }
  d.at(12*squeeze,0,0,()=>{
    ring('#b2b2e8',4,2,0,31,82-15*squeeze,t*.22,1.57,4.71);
    b('#ab9ece',-36,-w,13,-w,51,-w,74,0,51,w,-36,w,-9,20,-39,0,-12,-25);
    b('#dbd1ed',0,-w+10,46,-w+9,63,0,46,w-8,0,w-10,24,0);
    ring('#e6dfff',5,2,0,31,82-15*squeeze,t*.22,-1.57,1.57);halo('#cec5ff',22,0,44+18*squeeze);
  },1+.17*squeeze,1);
}
function stonefolk(d:Brush,gemstone:boolean){
  const {t,glow,at,pair,oval,ring,p,l,fleck,gem,halo}=d;
  if(!gemstone){
    pair(s=>{
      for(const j of [-1,1]){
        const foot=d.stride===undefined?undefined:footfall(d.stride,s,j<0?1:0,.72);
        const step=foot?18*foot.reach:d.phase===undefined?s*t*15:0;
        oval('#61584e',j*43+step,46+14*(foot?.lift??0),16,14);
      }
    });
    p('#675e5a',-78,-26,-46,-56,31,-54,77,-25,69,33,6,57,-58,49);
    p(stone,-49,-49,23,-49,41,-8,27,40,-47,37,-63,-12);
    p('#b3aa91',-47,-49,23,-49,10,-16,-39,6,-62,-11);
    l('#50463f',4,8,-47,-5,-19,12,-9);pair(()=>fleck(glow,53,17,6));
    for(let i=0;i<4;i++){
      const moss=pulseAt(d.phase??d.stride,2+i*.65,5);
      oval('#83865b',-43+i*11,-27+i%2*11-10*moss,9,7+3*moss);
    }
    const crack=pulseAt(d.phase,1.4,6);
    if(crack>.01){halo('#ebdd8a',-4,-19,29*crack);l('#fff6a3',3*crack,8,-47,-5,-19,12,-9)}
  }else{
    ring(aqua,4,0,0,82,53-23*swayAt(d.phase,1),.28*t-(d.phase??0));oval('#58768c',0,0,38);
    for(let i=0;i<5;i++){
      const unfold=pulseAt(d.phase,i*Math.PI*.4,3);
      at(0,0,i*1.257+.24*t+(d.phase??0),()=>{
        gem(i%2?aqua:'#90bcea',36+22*unfold,0,i%2?22:37,.18+.68*unfold);
      });
    }
    gem('#e7fdff',0,0,31);halo('#8edfff',0,0,42);
  }
}
study('strand_piper','Winged','surf runner','running feet and needle bill',9,piper);
study('harbor_gull','Winged','harbor glider','angular wings and black tips',13,gull);
study('whistle_marmot','Beast','alpine sentinel','folded paws and cheek patches',14,marmot);
study('gorge_swift','Winged','sickle glider','slate crescents',10,d=>swift(d,0));
study('dripstone_snail','Beast','cave snail','limestone spire and lavender foot',10,snail);
study('cave_cricket','Arthropod','blind hopper','bowed antennae and hind shanks',8,d=>cricket(d,false));
study('blind_salamander','Beast','eyeless newt','pink external gills',12,d=>salamander(d,false));
study('veil_drifter','Spirit','floating bell','gauze skirt and tilted hoop',12,drifter);
study('pale_strider','Arthropod','pool walker','six long knees',15,strider);
study('rockling','Construct','moss pebble','block feet and fissures',12,d=>stonefolk(d,false));
study('geodeling','Construct','crystal seed','spinning facets',10,d=>stonefolk(d,true));
study('vent_salamander','Beast','melt basker','golden vent spots',14,d=>salamander(d,true));
function strider(d:Brush){
  const {t,dark,bone,pair,e,oval,l}=d;
  pair(s=>{
    for(let j=-1;j<=1;j++){
      const foot=d.stride===undefined?undefined:footfall(d.stride,s,j+1,.49);
      const beat=1.75*j+2.22+(s>0?0:2.8);
      const tap=pulseAt(d.phase,beat,10);
      const dx=foot?36*foot.reach:d.phase===undefined?18*t*s*(j===0?-1:1):0;
      const x=80*j+dx,y=(j===0?122:84)-16*(foot?.lift??0)-6*tap;
      const k=x*.61+j*2;
      if(d.stride===undefined&&d.phase===undefined)l('#cdd1c2',5,18*j,5,x*.8,y*.47,x,y);
      else{l('#cdd1c2',5,18*j,5,k,y*.5);l('#cdd1c2',5,k,y*.5,x,y)}
      oval('#c8ccd1',k,y*.5,5);
      e('#9eb6bc',x,y,8,3,-.28);
      if(d.phase!==undefined){
        const ripple=cycleProgress(d.phase,beat-.34);
        if(ripple<.3){
          d.c.save();d.c.globalAlpha*=Math.sin(Math.PI*ripple/.3)**2;
          d.ring('#b0d9de',2,x,y,8+72*ripple,4+33*ripple);d.c.restore();
        }
      }
    }
  });
  oval(bone,-7,0,31,16);oval('#d4c4b6',23,0,13);pair(()=>e(dark,29,8,4));
}
