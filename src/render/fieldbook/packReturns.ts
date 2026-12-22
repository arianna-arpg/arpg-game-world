import type {Brush} from './portraitInk';
import {packFace} from './riftClock';
import {cycleProgress,flagFold,footfall,pulseAt,swayAt} from './livingMotion';
import {firelight,shedEmber} from './vigilMotion';

const leather='#734331',umber='#4e2e2c',rust='#ae4734',iron='#6a6974',steel='#cac6bf',mint='#85e6b6';

type Pelt={fur:string; mane:string; streak:string; bulk:number};
const sand={fur:'#c18a50',mane:'#6c3f2e',streak:'#955633',bulk:.96};
const scruff={fur:'#b37a49',mane:'#674234',streak:'#92613d',bulk:.88};
const coal={fur:'#ce7740',mane:'#542f2c',streak:'#9e432b',bulk:1};
const pale={fur:'#d9ab6a',mane:'#71503d',streak:'#a7784b',bulk:1.15};
const red={fur:'#ae643e',mane:'#502e30',streak:'#7d402d',bulk:.92};

// Keep the shoulders, tufted tail and spotted hide in the same proportions
// as the Prowler. Each role sets its own reach, coat and hand positions.
function stride(d:Brush,coat:Pelt,sweep:number){
  const {pair,t,oval,hook}=d,{bulk,fur,mane}=coat;
  hook(mane,19,-54,0,-110,-8,-124,sweep+25*t);
  hook(fur,10,-59,0,-106,-6,-114,sweep*.78+20*t);
  pair(s=>{
    if((coat===sand||coat===scruff||coat===coal||coat===pale)&&d.stride!==undefined){
      const step=footfall(coat===sand?d.stride:d.stride+Math.PI/2,s,0);
      const x=-56+25*step.reach,y=42-9*step.lift;
      if(coat!==sand)d.cord(fur,14,-33,17,x,y);
      oval(leather,x,y,23,14,.32-.44*step.lift);
    }else oval(leather,-56-12*t*s,26*bulk,23,14,.32);
  });
  oval(fur,-21,0,55,39*bulk);
}
function arm(d:Brush,coat:Pelt,x:number,y:number,claws=false){
  const {bone,cord,oval,e,hook}=d,{fur,bulk,mane}=coat;
  cord(fur,18*bulk,-20,20,-19,y,x,y);
  oval(fur,-24,41*bulk,27*bulk,21*bulk,.27);
  for(const [u,v] of [[-35,43],[-20,49],[-13,37]])e(mane,u,v*bulk,4.5);
  if(claws)for(let j=-1;j<=1;j++)hook(bone,6,x+6,y+j*6,x+26,y+j*10,x+32,y+j*8-6);
  oval(fur,x,y,14*bulk,12*bulk);
}
function hackles(d:Brush,coat:Pelt,length:number,spread:number){
  const {hook,t}=d;
  for(let j=-2;j<=2;j++){
    hook(j%2?coat.streak:coat.mane,19*coat.bulk,10,j*8,-30,j*19,-length+5*j*j,spread*j+4*t);
  }
}
function head(d:Brush,coat:Pelt,x:number,turn:number,scale:number){
  const {at,layer,hook,tint}=d;
  layer('head',()=>at(x,0,turn,()=>{
    packFace(d,coat.fur,coat.mane);
    hook(tint(coat.fur),7,11,0,-6,3,-22,-8);
    if(coat===red){
      d.p(rust,-32,-8,-6,-6,6,0,-5,5,-19,3);
      d.pair(()=>d.l('#ffe1b8',4,1,23,-8,30));
    }
  },scale));
}

export function trapper(d:Brush){
  const {pair,at,t,bone,cord,p,l,ring,layer,gold}=d;
  const phase=d.phase??d.stride,check=pulseAt(d.phase,1.8,7);
  const swing=.28*swayAt(phase,1.42)-.38*check;
  stride(d,sand,36+15*swayAt(phase,1.9));
  pair(s=>{
    const bow=s<0,x=bow?54+12*t:40-11*t+14*check,y=70;
    layer('board',()=>at(x,y,bow?-.08+.16*t:.12*t+swing,()=>{
      if(bow){
        cord('#8b4c2d',8,-66,-5,-37,25,0,19,39,25,68,-3);
        l(bone,2.5,-66,-5,1,1-6*t,68,-3);
        l(leather,8,-11,18,10,18);
      }else{
        // The jaw trap swings from a short loop on the free wrist.
        ring(gold,4,18,0,15,8);
        const tilt=-.23*t+.33*swayAt(phase,2.06);
        // Hinge the trap at its rear rivet so the loop cannot pull away.
        const dx=phase===undefined?57:28+29*Math.cos(tilt);
        at(dx,phase===undefined?0:29*Math.sin(tilt),tilt,()=>{
          const jaw=22-3*t-8*pulseAt(d.phase,2.23,16);
          l(iron,6,-26,0,26,0);d.oval('#d69d4c',0,0,7);
          pair(()=>{
            cord(iron,8,-29,0,-28,jaw,28,jaw,29,0);
            for(let j=-1;j<=1;j++){
              const u=17*j;
              p(steel,u-8,jaw,u,jaw-13,u+8,jaw);
            }
          });
          for(const k of [-1,1])d.oval(gold,k*29,0,6);
        });
      }
    }));
    arm(d,sand,x,bow?y+17:y);
  });
  hackles(d,sand,81,19);
  layer('board',()=>at(-69,0,.1*t+.11*swayAt(phase,1),()=>{
    p(leather,-29,-35,29,-35,29,35,-29,35);
    p('#a27242',-22,-30,20,-30,20,30,-22,30);
    l(umber,9,-5,-33,-5,33);l(umber,7,-25,0,23,0);d.gem(gold,-6,0,12);
  }));
  head(d,sand,27+4*t,-.06-.08*t+.34*check,.94);
}

export function bonepicker(d:Brush){
  const {t,at,pair,cord,bone,layer,oval,e,p,dark,hook}=d;
  const beat=d.phase??d.stride,lag=swayAt(beat,1.57);
  const inspect=pulseAt(d.phase,2.24,5);
  const grip=51+24*t+14*inspect,y=66-23*inspect+6*lag;
  stride(d,scruff,49+23*lag);
  pair(s=>arm(d,scruff,s>0?grip:27-13*t-12*inspect,s>0?y:56,s<0));
  hackles(d,scruff,90,18);
  layer('board',()=>{
    at(-65,-12,.18+.07*t+.16*lag,()=>{
      p('#604036',-34,-33,6,-44,27,26,-19,41,-44,22);
      cord(bone,9,-17,-46,-7,30);
      for(let i=0;i<4;i++){
        const y=-32+i*17;
        hook(bone,12,-13,y,-44,y-6,-55+i*3,y+8);
        hook(bone,10,-15,y,9,y-13,19,y);
      }
      oval(bone,-17,-46,8);d.l(leather,6,-32,9,9,3);
    });
    at(grip+18,y+3,.45*t-.97*inspect+.32*swayAt(beat,.96),()=>{
      oval(bone,0,0,21,18);
      p(bone,8,-11,29,-8,29,9,8,11);
      pair(()=>e(dark,6,8,6,5));e(umber,17,0,3);
      for(const j of [-1,0,1])d.l(umber,2,24,j*4,30,j*4);
    });
  });
  head(d,scruff,32+6*t,.12*t+.52*inspect-.1*lag,.91);
}

export function pyrekeeper(d:Brush){
  const {t,pair,at,layer,cord,hook,l,halo,b,p,glow,gold,oval}=d;
  const beat=d.phase??d.stride,brand=pulseAt(beat,2.84),flame=firelight(d);
  stride(d,coal,-38+19*swayAt(beat,1.3));
  pair(s=>{
    const y=s>0?84-8*brand:65,x=s>0?32+12*t+17*brand:48-16*t-12*brand;
    const hem=11*s*swayAt(beat,1.25);
    p('#883528',-19,13,-79,12,-128,25+12*s*t+hem,-91,37,-108,56+6*t+hem,-41,51,9,28);
    hook('#e38941',8,-32,31,-63,36,-108,48+t*6+hem);
    if(s>0)layer('board',()=>at(x,y,-.10-.10*t+.21*swayAt(beat,1.78),()=>{
      cord(umber,9,-104,0,62,0);l(gold,7,49,-12,49,12);
      oval(iron,62,0,16,17);
      const tip=-17+t*15+25*flame.lean;
      halo('#ff7124',77,0,51+5*t+17*flame.lift);
      b('#ea4a1f',54,-3,70,-28,87,-12,120+19*flame.lift,tip,102,6,116+9*flame.curl,19+13*flame.lean,76,25);
      hook('#ffa328',34,63,1,76,11,108+17*flame.lift,-9+12*t+13*flame.lean);
      hook(glow,18,62,2,77,-9,92+11*flame.lift,5+6*t+10*flame.curl);
      shedEmber(d,112,tip,.35,96,7);shedEmber(d,98,18,3.49,73,5);
    }));
    arm(d,coal,x,y,s<0);
  });
  hackles(d,coal,100,19);
  l('#c25829',8,-53,-25,-46,0,-53,25);
  head(d,coal,28+5*t+6*brand,.1*t+.17*swayAt(beat,1.16),.97);
}

export function matron(d:Brush){
  const {pair,t,bone,at,p,l,hook,cord,oval,gem,layer,ring,halo,gold}=d;
  const beat=d.phase??d.stride,raise=pulseAt(d.phase,2.48,4),mend=pulseAt(d.phase,3.34,5);
  const wrist=39-8*t+32*raise+23*swayAt(d.stride),edge=flagFold(d,1);
  stride(d,pale,28+19*swayAt(beat,1.7));
  pair(s=>{
    const x=s<0?54+15*t+19*mend-11*swayAt(d.stride):wrist;
    for(let j=0;j<3;j++)hook(j%2?pale.mane:'#c58a53',26,-16,18+j*8,-58,26+14*j,-109+14*j,31+j*17+6*s*t+16*pulseAt(d.phase,2.76+.28*j)+9*swayAt(beat,j*.37+s));
    arm(d,pale,x,s<0?72:91,s<0);
  });
  hackles(d,pale,114,25);
  layer('board',()=>{
    at(-42,-31,.08*t+.15*swayAt(beat,1.19),()=>{
      cord(umber,7,9,23,-30,-63);
      p('#b44832',-32,-63,-114,-58-9*t+edge,-94,-38+flagFold(d,.76),-119,-15+10*t+edge,-13,-21);
      const fold=flagFold(d,.4);
      hook(gold,6,-28,-57,-63,-50+fold,-108,-56-8*t+edge);
      p(bone,-42,-50+fold,-70,-40+fold,-51,-29+fold,-56,-39+fold);oval(gold,-32,-64,6);
    });
    at(wrist,91,-.1*t-.32*raise+.18*mend,()=>{
      cord(leather,9,-115,0,48,0);
      ring(bone,7,64,0,21,23);gem(mint,64,0,20,.17*t+Math.PI*mend);
      halo(mint,64,0,25+8*t+27*mend);
      if(d.phase!==undefined){
        const u=cycleProgress(d.phase,2.69)*2.63;
        if(u<1){
          d.c.save();d.c.globalAlpha*=Math.sin(Math.PI*u)**2;
          ring(mint,3,64,0,21+36*u);d.c.restore();
        }
      }
    });
    for(let j=-2;j<=2;j++){
      const x=-34-3*j*j;
      hook(bone,10,x,13*j,x-17,17*j,x-29,18*j);
      l(gold,4,x,13*j-2,x-4,13*j+3);
    }
  });
  oval(pale.fur,wrist,91,16,12);
  head(d,pale,30+5*t+9*mend,-.07*t+.34*raise-.23*mend,1.08);
}

export function skinner(d:Brush){
  const {t,pair,at,cord,hook,l,layer,bone}=d;
  stride(d,red,-43);
  pair(s=>{
    const x=61+s*21*t,y=62+5*s;
    layer('board',()=>at(x,y,-.04+s*.26*t,()=>{
      cord(umber,8,-16,0,18,0);
      l('#cb8a42',6,16,-11,16,13);
      hook(iron,20,19,1,59,15,82,-14);
      hook(steel,10,19,6,62,14,82,-14);
    }));
    arm(d,red,x,y);
    for(let i=0;i<2;i++)hook(bone,8,-31+i*17,49,-50+i*17,67,-72+i*17,60);
  });
  hackles(d,red,110,16);
  head(d,red,37+t*5,.09*t,.93);
}
