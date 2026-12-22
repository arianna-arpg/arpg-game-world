import {cycleProgress,footfall,pulseAt,swayAt} from './livingMotion';
import {study} from './passTwentyOne';
import type {Brush} from './portraitInk';
import {rat,tail,muzzle} from './sewerFur';

const hide='#846048',linen='#d4ac66',cloak='#54344a';
export function kin(d:Brush,col:string,robe:string,role:'piper'|'skulker'|'priest'){
  const {t,pair,hook,p,b,oval,l,cord,at,gold,dark,bone,e,fleck}=d;
  const priest=role==='priest',rogue=role==='skulker';
  const piper=role==='piper';
  const {stride,phase}=d;
  const beat=stride??phase,swell=pulseAt(phase,2.85,6);
  const hold=stride===undefined?t:Math.cos(stride-.23);
  const lift=piper?1-(1-pulseAt(phase,2.67,2))**4:0;
  const stalk=rogue?pulseAt(phase,3.81,7):0;
  const head=piper?.1*t+.3*lift:.1*t-.16*swell+.34*stalk;
  const reed=20*swayAt(phase,2.67);
  const pipeX=(53+12*hold)*(1-lift)+(98-reed)*lift;
  const pipeY=57+(60*Math.sin(head)-42)*lift;
  tail(d,-59,1,rogue?-55:47,priest?.28:piper?.64:1.18);
  pair(s=>{
    const step=stride===undefined?null:footfall(stride,s,0);
    const reach=step?-20*step.reach:phase===undefined?11*s*t:0;
    cord(col,16,-18,15,-59+reach,46-11*(step?.lift??0));
    const x=piper&&s>0?pipeX:53+s*12*hold,y=piper&&s>0?pipeY:57;
    cord(col,14,21,28,7,60,x,y);
    oval('#d18e72',x-1,y,11,9);
  });
  b(robe,44,-9,3,-49,-75,-51,-57,-9,-90,49,5,44);
  pair(()=>hook(rogue?'#97664d':linen,6,6,32,-34,24,-75,43));
  if(priest){
    oval('#acac43',-41,-28,25+7*swell);fleck('#dfd468',-15,-40,13+4*pulseAt(phase,3.62,6));
    at(55+12*hold,57,.13*t+.14*swayAt(beat,1.35),()=>{
      cord(hide,7,-135,0,33,0);oval(bone,38,0,23,16);
      pair(()=>{e(dark,43,7,5);hook(bone,7,31,9,12,38,4,19)});
    });
  }else if(rogue){
    l(hide,12,-63,-33,-4,35);
    // Keep the guard across the paw, even when the blade folds in.
    const turn=beat===undefined?0:.29+.27*swayAt(beat,1.1)+.4*stalk;
    at(53+(beat===undefined?0:12*hold),57,turn,()=>{
      p('#90a19c',-8,5,36,-23,67+(beat===undefined?8*t:0),-22,23,9);
      l(gold,6,-3,-11,12,15);
    });
  }else{
    // Carry the pipes low on the run. Lift the same wrist to the snout
    // for a descending scale, following the four reeds with the nose.
    at(pipeX+5,pipeY+1,.22-.36*lift+.14*swayAt(stride,.68),()=>{
      for(let j=0;j<4;j++){
        const x=j*9-14,note=pulseAt(phase,1.94+.49*j,42);
        cord(linen,6,x,-9,x,23-j*4);e(dark,x,-9,2);
        if(phase!==undefined){
          // The distal end of each reed answers the passing muzzle.
          const u=cycleProgress(phase,1.94+.49*j)*4;
          const end=23-j*4;
          d.halo('#fff5ae',x,end,1+17*note);
          if(u<1)at(x+29*u,end+18*u,0,()=>{
            d.c.globalAlpha*=Math.sin(Math.PI*u)**2;
            fleck('#ffec9b',0,0,5-2*u);
          });
        }
      }
      l(hide,5,-18,4,16,4);
    });
    l(linen,6,-23,-37,-35,-1,-31,32);
  }
  muzzle(d,col,38+6*lift+10*stalk,0,1,head,rogue,priest?1.15:piper?1.9:1.26);
}
function piper(d:Brush){kin(d,'#9f775c',cloak,'piper')}
function roach(d:Brush){
  const {t,pair,cord,b,oval,hook,fleck}=d;
  pair(s=>{
    for(let j=-1;j<=1;j++){
      const step=d.stride===undefined?undefined:footfall(d.stride,s,j+1,.1);
      const x=52*j+(step?17*step.reach:d.phase===undefined?12*s*t:0);
      cord('#714534',7,j*33,17,x,53,x-20,73-8*j-14*(step?.lift??0));
    }
    const sweep=34*swayAt(d.phase,1.15*s)+14*pulseAt(d.phase,s+2.7,14);
    hook('#c38b58',5,53,11,117,15+s*21*t+sweep*.4,153-12*swayAt(d.stride,s),54+s*12*t+sweep);
  });
  oval('#583639',51,0,37,33);
  pair(()=>{
    d.at(0,0,-.15*pulseAt(d.phase,4.5,22),()=>{
      b('#82533a',41,0,23,42,-55,41,-111,0,-29,2);
      hook('#cd925f',6,19,32,-28,25,-81,9);
    });
    fleck('#221720',72,14,7);
  });
}
function warren(d:Brush){rat(d,hide,false,true)}
function fester(d:Brush){
  rat(d,'#83803d',true,true);
  const {t,oval,fleck}=d;
  for(const [x,y,r] of [[-42,-29,23],[-16,-35,12],[-55,-5,9],[4,23,16],[-62,31,6]]){
    const swell=1+.2*pulseAt(d.phase,3+x*.052,6)+.085*swayAt(d.stride,x*.046);
    oval('#9e9131',x,y,r*swell,(r+2*t)*swell);
    fleck('#d9d355',x+swell,y-3*swell,r*.7*swell);
  }
}
study('vermin_piper','Vermin','warren musician','short pipes carried to one side',17,piper);
study('gutter_roach','Vermin','roach','split wing cases and two sweeping antennae',8,roach);
study('warren_rat','Vermin','burrow runner','a russet saddle of fur and ivory teeth',14,warren);
study('fester_rat','Vermin','plague rat','an uneven cluster of yellow boils',16,fester);
