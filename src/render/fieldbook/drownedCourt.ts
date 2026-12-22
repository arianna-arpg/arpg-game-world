import {study} from './passFourteen';
import type {Brush} from './portraitInk';
import {cranium,ribs,limbs} from './bladeCourt';
import {cycleProgress,footfall,processionStep,pulseAt,swayAt,swingChain} from './livingMotion';
import {conch} from './pelagic';

const sea='#4f8a83',foam='#bfe8db',ink='#1c2433',brine='#344858',light='#8fffea',bronze='#b48551',wine='#73405b',salt='#a2b2ab',wood='#754c34';
function growth(d:Brush,x:number,y:number,k=1){
  const {at,oval,e}=d;
  at(x,y,0,()=>{
    for(const [u,v,r] of [[4,-7,6],[-5,5,7],[8,7,5]]){
      oval('#73b5ab',u,v,r);e(brine,u+1,v,r*.52);
    }
  },k);
}
function train(d:Brush,col:string,count:number,current?:number){
  const {t,p,shade,hook}=d;
  for(let i=-count;i<=count;i++){
    const y=i*16,x=-122+i*i*6,z=y*1.3+13*Math.sin(t*1.4+i)+15*swayAt(current,1.7+i*.53);
    p(i%2?col:shade(col),4,y,-50,y-13,x,z,-60,y+4,-76,y+13,-19,y+8);
    hook(sea,5,-21,y,-73,z-11,x,z);
  }
}
// Release small bubbles from the wet surface, in that implement's own frame.
function bubbles(d:Brush,x:number,y:number,start:number){
  const phase=d.phase;
  if(phase===undefined)return;
  for(let j=0;j<4;j++){
    const u=cycleProgress(phase,start+j*.32)*3.2;
    if(u>=1)continue;
    d.at(x+35*u,y+u*(14*Math.sin(4*u+j)+6*j),0,()=>{
      d.c.globalAlpha*=.86*Math.sin(Math.PI*u)**2;
      const r=2+j%3+3*u;
      d.ring(foam,1.8,0,0,r);d.e(light,1,-1,r*.4);
    });
  }
}
function drowned(d:Brush,officer:boolean){
  const {t,gold,at,pair,oval,ring,p,l,cord,hook,fleck,halo}=d;
  const beat=d.phase??d.stride;
  const draw=pulseAt(d.phase,2.2,4),release=pulseAt(d.phase,3.55,6);
  const ready=officer?draw-.43*release:0;
  const pull=officer?0:draw-.7*release;
  processionStep(d,brine,officer?42:46);
  train(d,officer?wine:brine,2,beat);
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const reach=step?-step.reach*(officer?12:24):s*t*(s>0?20:11);
    const x=(s>0?39:19)+reach-s*(21*pull+14*ready);
    const y=58+(s>0?17*pull+9*ready:8*ready)-7*(step?.lift??0);
    cord(officer?brine:sea,17,-27,22,-5,54,x,y);
    oval(sea,-16,39,27,18,.28);oval(salt,x,y,11);
    // The duelist makes a small salute. The oarsman rolls the broad
    // blade edge-on for recovery, then squares it for the next pull.
    const turn=officer?.28*t-.52*ready:.28*t+.39*pull+.21*swayAt(d.stride,1.4);
    if(s>0)at(x,y,turn,()=>{
      if(officer){
        ring(bronze,4,3,5,16);l(bronze,5,11,-17,11,16);
        p(foam,12,-5,107,1,11,4);
        if(d.phase!==undefined){
          const u=cycleProgress(d.phase,1.63)*3.7;
          if(u<1)at(13+92*u,0,0,()=>{
            d.c.globalAlpha*=Math.sin(Math.PI*u)**2;
            halo(light,0,0,18);l('#edfff9',3,0,-8,0,8);
          });
        }
      }else{
        cord(wood,7,-104,0,54,0);
        at(0,0,0,()=>{
          p('#996542',35,0,58,-12,91,-12,100,-2,92,13,59,10);
          l('#d3a171',3,58,-5,87,-6);
        },1,1-.53*release-.43*pulseAt(d.stride,1.33));
        bubbles(d,86,9,2.22);
      }
    });
    else for(const i of [-1,1])hook(foam,4,x,y-1,x+14,y+1+i*6,x+26,y+2+i*(5+6*draw));
  });
  oval(brine,-19,0,41,38);
  if(officer){ring(bronze,6,-8,0,32,38);growth(d,-39,-24)}
  else{l(wood,9,-41,-27,-38,25);l(foam,4,-49,-24,-46,24)}
  at(22-6*pull,0,.1*t+.19*ready-.12*pull,()=>{
    oval(officer?brine:'#4b646a',0,0,34);
    pair(()=>{fleck(light,17,13,5);halo(light,18,12,11)});
    if(officer){
      p(wine,-42,0,-19,-37,7,-46,-6,0,12,37,-17,32);
      hook(foam,9,-8,-25,-53,-36,-63,-77+8*t+16*swayAt(beat,1.57));
      l(gold,4,-4,-33,-14,-3,-3,31);
    }else{growth(d,-19,-27,.9);l(sea,4,-22,10,-52,18,-82,22+t*9+17*swayAt(beat,1.81))}
  });
}
function knight(d:Brush){
  const {t,at,pair,layer,oval,p,l,hook,fleck}=d;
  const beat=d.phase??d.stride,brace=pulseAt(d.phase,2.53,4);
  processionStep(d,brine,49);
  train(d,'#35474e',2,beat);
  limbs(d,s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const wall=s<0,reach=step?-step.reach*(wall?6:17):15*s*t;
    return [24+reach-s*21*brace,55-6*brace,.18*t+(wall?.42:.29)*brace+.09*swayAt(d.stride,1)];
  },s=>{
    if(s<0){
      const flex=beat===undefined?t:0;
      if(beat!==undefined)d.cord(bronze,7,0,0,-6+9*brace,28);
      layer('board',()=>at(-6+9*brace,28,.1*t+.21*brace,()=>{
        oval(brine,0,0,52,25);
        oval(sea,1,0,46,19);
        for(let i=-2;i<=2;i++)l(foam,3,26,i*5,-8,i*8,-28,i*6);
        growth(d,13,0,1.17);
        bubbles(d,17,0,2.47);
      },1+.12*flex,1+.16*flex));
    }else{
      l(bronze,6,-10,0,19,0);l(bronze,6,14,-14,14,14);
      p(salt,17,-8,59,-7,83,0,53,8,17,8);l(foam,3,25,-3,69,-1);
    }
  });
  pair(()=>{oval(sea,-21,36,28,21);growth(d,-26,36)});
  layer('head',()=>at(21-7*brace,0,.12*t-.22*brace,()=>{
    oval('#567572',0,0,45,36);
    p(ink,3,-30,29,-18,35,0,26,19,5,30,14,0);
    pair(()=>fleck(light,23,12,5));
    hook(salt,8,8,-30,-6,0,9,33);growth(d,-23,8,.8);
  }));
}
function vicar(d:Brush){
  const {t,gold,at,pair,e,oval,ring,b,l,cord,hook,fleck,gem,halo}=d;
  const {phase}=d;
  const call=pulseAt(phase,1.18,7)+.68*pulseAt(phase,4.32,8);
  const shell=57+9*t-10*call;
  if(phase!==undefined){
    for(const delay of [1.07,1.94]){
      const u=(phase/Math.PI+1-delay/Math.PI)%1;
      d.c.save();
      d.c.globalAlpha*=.86*Math.sin(Math.PI*u)**2;
      ring(foam,4-2*u,shell,-52,11+68*u,11+68*u,0,-1.73,.65);
      d.c.restore();
    }
  }
  train(d,brine,2);
  b('#366372',33,0,-2,-49,-59,-46,-87,-8,-63,40,-9,44);
  pair(s=>{
    const lift=8*swayAt(phase,.79);
    l(sea,15,-6,29,7,49,s<0&&phase!==undefined?shell-9:48,s<0?47:47+lift);
    hook(foam,7,-7,26,-27,44,-64,24);
    if(s<0)conch(d,shell,52,.86,.16*t+.31*call);
    else{
      cord(bronze,5,-52,57+lift,62+12*t,55+lift);
      fleck(light,63+12*t,55+lift,9);halo(light,63+12*t,55+lift,20+18*call);
    }
  });
  at(19,0,.07*t,()=>{
    oval(brine,-7,0,39,35);
    e(ink,7,0,27,27);ring(sea,6,6,0,26,28);
    for(let j=0;j<5;j++)at(6,0,j*1.257+(phase??0),()=>hook(sea,7,24,0,34,8,40,2+t*6));
    pair(()=>fleck(foam,18,11,5));gem(gold,-29,0,8);
  });
}
function wight(d:Brush){
  const {t,at,pair,ring,p,l,cord,hook}=d;
  const phase=d.phase??d.stride;
  const heave=pulseAt(d.phase,2.28,4);
  train(d,sea,2);ribs(d,-15,4);
  limbs(d,s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride-.57,s,0);
    const x=s<0?11+t*12-18*heave:42-t*8+11*heave;
    return [x+11*(step?.reach??0),53+12*(step?.lift??0)+6*heave,.19*t+.17*s*heave];
  },s=>{
    if(s<0){
      // Pivot on the grip at the near end of the 31-unit shank.
      const tilt=.08*t-.21*heave+.23*swayAt(phase,1.39);
      const x=phase===undefined?2:2-31*Math.sin(tilt);
      const y=phase===undefined?33:2+31*Math.cos(tilt);
      at(x,y,tilt,()=>{
        cord(sea,7,0,-31,0,0);
        ring(salt,5,-74,0,13);
        cord(salt,8,-61,0,64,0);l(sea,7,-44,-20,-44,20);
        pair(()=>{hook(salt,10,64,0,66,29,42,37);p(salt,31,38,48,20,53,42)});
      });
    }else if(phase!==undefined)swingChain(0,0,5,14,.09,phase-1.12,.52,(j,x,y,a)=>{
      ring(j%2?sea:salt,4,x,y,11,j%2?5:9,a);
    });
    else for(let j=0;j<5;j++)ring(j%2?sea:salt,4,j*14,Math.sin(j*.84+t)*9,11,j%2?5:9);
  });
  at(29+6*heave,0,.13*t+.11*swayAt(phase,.98),()=>{cranium(d,light,1.08);growth(d,-17,21,.88)});
}
function regent(d:Brush){
  const {t,gold,at,pair,e,oval,ring,p,l,cord,hook,fleck,gem,halo}=d;
  const beat=d.phase??d.stride,swell=pulseAt(d.phase,2.61,4);
  train(d,wine,3,beat);
  pair(s=>{
    const x=37+s*(16*t-21*swell+11*swayAt(d.stride,1.4));
    const y=62+14*swell+6*s*swayAt(d.stride,1.12);
    cord(brine,21,-10,22,-22,64,x,y);
    // A wave fans the ruff open from back to front. The gold ribs end
    // exactly on the corresponding tips of the webbing.
    const spread=(i:number)=>14*pulseAt(d.phase,2.34+i*.35,5)+11*swayAt(d.stride,.67*i+s*.34);
    const tips=[61+spread(0),85+spread(1),92+spread(2)];
    p(sea,-36,4,-94,tips[0],-70,63,-72,tips[1],-47,70,-34,tips[2],-17,67,15,49,24,27);
    for(let i=0;i<3;i++)hook(gold,8,-3,21,-50+i*16,39+i*7,[-94,-72,-34][i],tips[i]);
    oval(salt,x,y,13);
    if(s>0)at(x,y,-.22*t+.39*swell+.17*swayAt(d.stride,.7),()=>{
      cord(bronze,6,-111,0,58,0);
      pair(()=>hook(gold,9,39,0,67,39,83,19));
      gem(light,61,0,14);l(gold,5,68,0,94,0);
    });
    else at(x+11,y+2,0,()=>{
      ring(foam,3,0,0,25);fleck(light,0,0,13+5*swell);halo(light,0,0,27+19*swell);
      if(d.phase!==undefined)for(const start of [2.38,3.06]){
        const u=cycleProgress(d.phase,start)*2.1;
        if(u<1)at(0,0,0,()=>{
          d.c.globalAlpha*=.8*Math.sin(Math.PI*u)**2;
          ring(light,4-2*u,0,0,23+47*u);
        });
      }
    });
  });
  oval(brine,-6,0,48,47);
  at(22+7*swell,0,.07*t-.23*swell+.09*swayAt(d.stride,.4),()=>{
    e(ink,13,0,33);
    pair(()=>{
      fleck(light,28,14,6);halo(light,28,14,14);
      hook(gold,12,-17,4,-16,52,44,28);
      hook(foam,8,-8,31,-37,43,-48,31);
      growth(d,-28,35,.8);
    });
    gem(gold,-16,0,14);gem(light,-16,0,9);
  });
}
function coffer(d:Brush){
  const {t,gold,at,p,l,hook,fleck}=d;
  p('#493532',-81,-40,-55,-60,59,-60,82,-36,82,43,62,54,-64,54,-81,40);
  for(let i=-2;i<=2;i++)fleck(gold,24*i,35,12);
  at(0,-7-9*t,0,()=>{
    p(wood,-80,-34,-62,-51,58,-51,80,-33,80,42,-80,42);
    for(let j=-1;j<=1;j++)l('#aa7950',5,-70,j*21,70,j*21);
    for(const x of [-46,46]){
      l(brine,14,x,-47,x,44);l(sea,6,x-3,-48,x-3,44);
      fleck(bronze,x,30,4);
    }
    p(bronze,-16,23,16,23,16,48,0,56,-16,46);fleck(ink,0,36,6);
    growth(d,-54,-34,1.26);growth(d,36,-16,.91);
  });
  growth(d,63,24,1.04);
  hook(sea,11,67,24,122,38,73,78+t*12);hook(sea,8,-54,-47,-98,-30,-114,-71+9*t);
}
study('drowned_oarsman','Upright','drowned oarsman','broad oar and streaming kelp',18,d=>drowned(d,false));
study('barnacle_knight','Upright','barnacle knight','fluted shell shield and encrusted helm',21,knight);
study('tide_vicar','Spirit','tide vicar','shell blessing and tide ring',18,vicar);
study('sunken_courtier','Upright','sunken duelist','wine mantle and slender rapier',19,d=>drowned(d,true));
study('anchor_wight','Upright','anchor wight','exposed ribs and trailing chain',22,wight);
study('tidebound_regent','Upright','tidebound regent','gilded fin ruff and trident',34,regent);
study('drowned_coffer','Fixture','drowned coffer','salt-stained lid and kelp',17,coffer);
