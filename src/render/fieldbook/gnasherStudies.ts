import {flagFold,footfall,gripPoint,springLegs,pulseAt,swayAt} from './livingMotion';
import {soundWaves} from './soundWaves';
import {study} from './passEight';
import type {Brush} from './portraitInk';
const green='#789646',iron='#666275',brown='#714534',hide='#ab6940',grey='#58494a';
function gnasher(d:Brush,n:number,carried=false){
  const {t,dark,bone,gold,at,pair,shade,e,oval,b,cord,hook,fleck}=d;
  const col=['#bd6538','#c2af5d','#b34731'][n],big=n===2,k=big?1.18:n===1?.86:1;
  const phase=carried?undefined:d.phase,stride=carried?undefined:d.stride,beat=stride??phase;
  const {load,tuck,kick}=stride===undefined?{load:0,tuck:0,kick:0}:springLegs(stride);
  const spring=big?.82:n===1?1.17:1;
  const gape=pulseAt(phase,2.25,big?4:9)+(n===1?.75*pulseAt(phase,3.6,10):0);
  const jaw=beat===undefined?t:-.38+1.35*gape+.92*tuck+.22*swayAt(stride,1.15);
  const slide=beat===undefined?0:jaw;
  pair(s=>{
    const angle=beat===undefined?s*t*.29:spring*(.48*kick-.34*tuck+.3*load);
    at(-37+spring*(12*load-18*kick),44+10*load-14*tuck,-.37+angle,()=>{
      oval(shade(col),0,0,35,24);cord(col,15,-17,12,25,37);
      for(let i=-1;i<2;i++)hook(bone,6,24,36+4*i,37,36+8*i,44,42+8*i);
    });
    if(n!==1)for(let j=0;j<3;j++)hook(bone,13,-32+j*20,14,-67+j*17,31,-91+18*j,53+7*j+8*swayAt(beat,.52*j));
  });
  oval(col,-9,0,74,60+t*5+9*load-7*tuck);
  for(let j=0;j<(big?5:3);j++)hook(big?bone:brown,13,-23,-32+j*16,-70,-48+j*20,-107+5*t,-45+j*18+10*swayAt(beat,.48*j+.7));
  for(let i=0;i<7;i++)fleck(shade(col,.34),i%2*27-42,i*13-38,i%3+4);
  at(36+6*gape+5*tuck,0,.06*t+.085*swayAt(phase,1.4),()=>{
    b(shade(col),-22,-46,23,-59,66,-34,70,23,38,53,1,54);
    oval('#451e2d',28,0,33+jaw*7,48);
    oval('#bd565c',42+4*slide,0,13,26);
    for(let i=-3;i<=3;i++){
      const y=i*12,x=i*i;
      hook(bone,9,3+.7*x-5*jaw,y,11+.6*x,y,24-4*jaw,y*.92);
      hook(bone,8,56-.72*x+6*jaw,y,43-.7*x,y,35+6*jaw,.89*y);
    }
    pair(()=>{oval(col,-4,42,18,13);e(dark,0,42,10);fleck(gold,1,42,6);
      if(big)hook(bone,15,42+5*slide,39,29+5*slide,70,-6+5*slide,72)});
  },k);
}
function herder(d:Brush,n:number){
  const {t,dark,bone,gold,glow,at,pair,e,oval,ring,p,b,l,cord,hook,fleck}=d;
  const boss=!n,sling=n===2,hopper=n===1;
  const beat=d.stride??d.phase;
  const prodder=n===3,tug=hopper?pulseAt(d.phase,2.42,5):0;
  const jab=prodder?pulseAt(d.phase,3.26,10)-.6*pulseAt(d.phase,2.31,6):0;
  const spring=hopper?swayAt(d.stride,.6):0;
  const grip=(s:number)=>({
    x:45+13*s*t+(s>0?28*jab+8*tug:-24*tug-16*jab)+s*9*spring,
    y:60+7*spring+(s>0?6*tug:-10*tug),
  });
  const stumble=sling?swayAt(d.stride,1):0;
  const peek=sling?pulseAt(d.phase,2.05,7):0;
  // Bring the mouthpiece to the lips before sounding. Hold it there until
  // the final wave has left the bell, then lower the horn into its sling.
  const lift=boss&&d.phase!==undefined?Math.min(1,2.25*pulseAt(d.phase,3.17,1))**2:0;
  const call=lift*(3-2*lift),march=boss?swayAt(d.stride):0;
  const mouthX=23+t*4*(1-call)+8*jab,turn=(.14*t+.36*peek-.09*stumble)*(1-call)+.1*call-.3*tug+.2*jab;
  const lips=gripPoint(mouthX,0,turn,45,3);
  const angle=.26*t*(1-call)+1.2*call;
  const tip=gripPoint(0,0,angle,-43,37);
  const hx=(45+13*t+7*march)*(1-call)+(lips.x-tip.x)*call,hy=61*(1-call)+(lips.y-tip.y)*call;
  const fist=gripPoint(hx,hy,angle,0,32*call);
  pair(s=>{
    const foot=(boss||prodder)&&d.stride!==undefined?footfall(d.stride+Math.PI/2,s,0):undefined;
    const step=foot?27*foot.reach:sling&&d.stride!==undefined?21*s*Math.cos(d.stride):sling&&d.phase!==undefined?0:14*t*s;
    cord(brown,18,-23,18,-47,hopper?58:34,-61+step,hopper?66-11*spring:foot?54-12*foot.lift:43);
    const raised=boss&&s>0&&beat!==undefined;
    const hand=grip(s);
    const x=raised?fist.x:hand.x-18*call+7*s*march,y=raised?fist.y:hand.y+11*call;
    cord(green,boss?28:17,-12,24,7+24*call,boss?75:62,x,y);
    oval(green,x+1,y,boss?17:12);
    if(!sling&&beat!==undefined){
      // Place the cuff on the centreline of the bent arm.
      const band=.04*-12+.32*(7+24*call)+.64*x,cuff=.04*24+.32*(boss?75:62)+.64*y;
      l(hide,8,band,cuff-10,band+2,cuff+10);
    }else l(hide,8,22+8*s*t,52,24+8*s*t,72);
    for(let j=-1;j<=1;j++)l('#486032',2,x+4,y+j*6,x+10,y+j*6);
  });
  oval(brown,-15,0,boss?58:46,boss?58:43);
  l(hide,12,-42,31,-3,-38);
  if(boss){
    pair(()=>{p(iron,-32,28,7,28,14,63,-26,76,-43,59);l('#afb4a7',5,-36,55,-23,67,6,59);fleck(gold,-25,46,6)});
    const edge=flagFold(d,1),fold=flagFold(d,.5);
    cord(brown,8,-55,47,-55,-87);p('#9f3128',-52,-84,-122,-79+t*15+edge,-105,-54+flagFold(d,.72),-129,-34+t*16+edge,-53,-28);
    l(gold,5,-62,-78,-63,-36);p(bone,-77,-68+fold,-96,-57+fold,-79,-42+fold,-88,-57+fold);
    at(hx,hy,angle,()=>{
      cord(brown,9,0,32*call,22,18);hook(bone,31,32,17,5,62,-43,37);
      ring(gold,6,32,15,13,19);e(brown,32,15,9,14);
      at(32,15,0,()=>soundWaves(d,'horn',0,'#ffcd77'));
    });
  }else if(sling){
    // The passenger can turn under the strap, even while the porter is still.
    at(-26,0,.15*stumble,()=>{
      d.c.translate(26,0);
      p(brown,-104,-43,-26,-43,-26,43,-104,43);
      for(let j=-1;j<2;j++)l(hide,20,-96,j*24,-34,j*24);
      const wriggle=beat===undefined?t:swayAt(beat*2,.7);
      at(-67+9*peek,beat===undefined?0:4*wriggle,.22*wriggle-.44*peek,()=>{
        gnasher({...d,t:wriggle},1,true);
      },.35+.06*peek);
      pair(()=>l('#d59656',9,-101,36,-29,36));
      l('#e3a760',8,-94,-31,-36,32);
    });
  }else{
    if(!hopper)at(0,0,.16*swayAt(beat,.78)+.21*jab,()=>{
      oval(hide,-54,-32,27,23);l(gold,5,-65,-50,-45,-17);
    });
    const hand=grip(1);
    at(hand.x+2,hand.y,t*.21+.37*tug-.21*jab,()=>{
      cord(brown,8,hopper?-68:-127,0,51,0);
      for(let j=-1;j<=1;j++)hook(iron,7,39,0,48,j*16,87-j*j*14,j*13);
      l(gold,6,39,-7,39,7);
    });
    if(hopper){
      if(beat===undefined)ring(hide,6,-32,0,47,72,.18*t,1.24,4.97);
      else{
        // One continuous loop. The loose section lags the hands and
        // snaps taut when the rider pulls the left rein.
        const left=grip(-1),slack=15*swayAt(beat,1.23)-23*tug;
        cord(hide,5,left.x,-left.y,-42,-88-slack,-91-slack,0,-42,88+slack,hand.x,hand.y);
        for(const s of [-1,1]){
          const h=grip(s);
          fleck(gold,h.x,s*h.y,5);
        }
      }
    }
  }
  at(mouthX,0,turn,()=>{
    pair(()=>{p(green,3,16,-46,57,-21,12);p('#ad674d',-9,22,-34,45,-17,19);ring(gold,3,-17,31,6)});
    b(green,-34,0,-11,-37,36,-25,50,0,36,25,-11,37);
    pair(()=>{p(dark,6,9,26,7,10,21);e(glow,14,13,4);hook(bone,6,35,14,45,16,44,8)});
    p('#93ad58',19,-6,54,0,19,6);
    if(boss){l('#963329',8,-12,-25,-2,0,-12,25);fleck(gold,-4,0,5)}
    if(hopper)l(hide,6,-9,-26,-17,0,-9,26);
  },boss?1.05:.94);
}
function warg(d:Brush){
  const {t,dark,bone,gold,at,pair,e,oval,p,b,l,cord,hook,fleck}=d;
  const {phase,stride}=d,beat=stride??phase;
  const snarl=pulseAt(phase,1.42,10)+.7*pulseAt(phase,2.13,16);
  const trail=26*swayAt(beat,1.55),load=swayAt(stride,.78);
  hook(grey,29,-58,0,-124,13+10*load,-154,47*t+trail);hook('#90765c',17,-68,0,-121,4+10*load,-146,44*t+trail);
  pair(s=>{
    for(let j of [-1,1]){
      const step=stride===undefined?null:footfall(stride,s,j===1?0:1,.65);
      const x=j*52+(step?24*step.reach:phase===undefined?j*s*15*t:0),y=55-15*(step?.lift??0);
      cord(grey,18,41*j,16,48*j+9*(step?.reach??0),47,x,y);
      oval('#89735a',x,y-1,15,11);l('#412f2e',3,x+6,y-3,x+14,y-2);
    }
  });
  oval('#776048',-14,0,76,38);
  pair(()=>{for(let i=0;i<4;i++)hook(i%2?'#5e504a':'#8a7259',21,34,7+i*6,6,56,6-i*16,74-i*12+t*8+12*snarl+8*swayAt(beat,.54*i))});
  p(brown,-64,-33,-14,-38,2,0,-14,38,-64,33);
  pair(s=>at(-41+4*s*load,20,.25*s*load,()=>{
    oval(hide,0,13,22,16);l(brown,6,0,-1,0,25);fleck(gold,0,16,5);
  }));
  oval('#472e29',-35,0,19,22);
  at(51+7*snarl+5*load,0,.13*t-.14*snarl,()=>{
    pair(()=>p(grey,21,13,-37,61,-15,8));
    b('#8d745b',-43,0,-3,-40,27,-27,42,-14,76,-11,76,11,42,14,27,27,-3,40);
    pair(()=>{p(dark,3,26,39,9,14,10);e(gold,19,16,4);hook(bone,8,46,13,60,27,65,12)});
    pair(()=>{p('#ab815c',-4,19,-26,46,-19,21);l('#584138',4,34,14,54,10);hook('#a28a6a',12,2,12,-16,23,-38,22)});
    oval('#2c2331',69,0,10,14);
  });
}
study('goblin_warboss','Upright','warband commander','horn and red war pennant',27,d=>herder(d,0));
study('cave_gnasher','Beast','cave hopper','arched jaws and spring legs',17,d=>gnasher(d,0));
study('gnasher_hopper','Upright','goblin rider','reins and short goad',14,d=>herder(d,1));
study('goblin_whelpsling','Upright','kennel porter','live whelp in crate',19,d=>herder(d,2));
study('gnasher_whelp','Beast','gnasher pup','young ochre hide',10,d=>gnasher(d,1));
study('great_gnasher','Beast','great gnasher','hooked tusks and spines',28,d=>gnasher(d,2));
study('gnasher_prodder','Upright','goblin herder','long fork and pack',17,d=>herder(d,3));
study('warg','Beast','saddled warg','shaggy mantle and saddle bags',25,warg);
