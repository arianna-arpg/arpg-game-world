import {study} from './passSeventeen';
import type {Brush} from './portraitInk';
import {citizen,rope,apron,oak,nut,bronze,amber,peach,inkhair,iron,silver,river,linen,ease,pinTool,reach} from './townTrades';
import {pulseAt,swayAt} from './livingMotion';

function odette(d:Brush){
  const {bone,gold,at,pair,p,l,cord,hook,gem}=d;
  const a=d.phase??0,raise=ease(a,.52,1.79)-ease(a,4.47,5.72);
  // Swing the tube about the same eye as the head turns. The near end
  // of the eyepiece lies 23 units behind the hand in reflected space.
  const scan=.18+.41*Math.sin(a*1.69-3.92),angle=raise*scan;
  const x=23+5*raise,eyeX=x+22*Math.cos(angle)-12*Math.sin(angle);
  const eyeY=22*Math.sin(angle)+12*Math.cos(angle);
  citizen(d,{cloth:'#416482',skin:amber,hair:inkhair,skirt:'#277177',mane:'braid',cuffs:'#90becc',
    look:[x,0,-angle],inFront:-1,
    hand:s=>s<0?reach([35+5*d.t,62,.15*d.t],pinTool(eyeX,eyeY,angle,-23),raise)
      :[34-13*raise,61+12*raise,.31*raise+.12*d.t],
    back:()=>{pair(()=>l(bone,5,-88,34,-64,26,-48,22));l(iron,11,-48,-28,-40,28)},
    headwear:()=>{
      p('#31506b',13,-23,-26,-41,-43,-11,-37,23,-25,37,12,24);
      hook('#7ab3bd',12,-15,0,-36,-7,-66,-24);l(gold,3,7,21,-17,0,9,-23);
      gem(gold,-6,0,9);
    },hold:s=>{
      if(s>0)at(7,0,.24,()=>rope(d,.34*swayAt(d.phase,.69)),.8);
      else{
        cord(iron,12,-23,0,35,0);cord(bronze,15,12,0,47,0);l('#aed8e2',6,49,-8,49,8);
        const sun=pulseAt(d.phase,3.15,38);
        if(sun>.01){d.halo('#92ebff',49,0,23*sun);d.fleck(bone,49,-2,5*sun)}
      }
    }});
}
function chandler(d:Brush){
  const {t,gold,glow,pair,ring,p,l,cord,hook,fleck,halo}=d;
  const a=d.phase??0,light=ease(a,.4,2.13)-ease(a,2.69,4.1);
  const kindle=ease(a,2.08,2.53)-ease(a,4.67,6.07);
  const flicker=(Math.sin(a*9)+.5*Math.cos(a*13))*kindle;
  citizen(d,{cloth:'#ba893c',skin:peach,hair:inkhair,cuffs:'#e5ad54',
    look:[23+7*light,2*kindle,.29*(kindle-light)],
    hand:s=>s>0?reach([32,64,.16*t],[59,26,-.4],light)
      :reach([33,61,.19*t],pinTool(89,-6,-.74,47),light),
    back:()=>{
      apron(d,'#86512d');
      for(let j=-1;j<=1;j++)cord(linen,10,-54+j*13,-34+j*5,-54+j*13,37+j*3);
      pair(()=>l(oak,7,-74,20,-36,20));
    },hold:s=>{
      if(s>0){
        ring(oak,5,4,0,11);
        p(iron,9,-16,42,-19,51,-9,51,11,39,19,9,16);
        p(gold,15,-11,42,-12,42,12,15,11);
        l(oak,4,18,0,44,0);halo('#ffe77b',30,0,31+20*kindle+3*flicker);fleck('#fff7b9',30,1,9+3*kindle);
      }else{
        cord(linen,8,-13,0,30,0);hook(glow,11,31,0,41,7,49+3*flicker,9*t*(1-light));
        if(d.phase!==undefined)halo('#ffb248',38,0,17+8*light+3*flicker);
      }
    }});
}
function gate(d:Brush){
  const {t,bone,gold,at,ring,p,l,cord,fleck,halo}=d;
  for(const x of [-59,59]){
    p(oak,x-10,-56,x,-90,x+10,-56,x+10,79,x-10,79);
    l(bronze,4,x-6,-53,x-6,69);l(iron,9,x-11,55,x+11,55);
    cord('#bf9353',5,x*.58,-52,x*.58,-23);
  }
  cord(nut,16,-81,-60,81,-60);
  for(const x of [-60,60])fleck(gold,x,-60,6);
  at(0,-36,.079*t,()=>{
    p('#265858',-47,0,47,0,45,72,0,99,-45,72);
    p('#317d77',-40,4,40,4,38,67,0,90,-38,67);
    l(gold,4,-40,4,-38,67,0,91,38,67,40,4);
    ring(bone,5,0,21,9);l(bone,5,0,29,0,71);l(bone,5,-20,37,20,37);
    for(const s of [-1,1]){
      l(bone,6,0,70,22*s,70,28*s,53);
      p(bone,30*s,47,19*s,56,32*s,62);
    }
    halo('#77dbde',0,21,26+9*t);
  });
}
function chest(d:Brush){
  const {t,dark,gold,at,e,ring,p,l,cord,fleck}=d;
  p('#69402c',-87,38,-87,-28,-70,-48,72,-48,89,-29,89,40,76,54,-75,54);
  for(let j=-1;j<=1;j++)cord(j?nut:'#b07544',21,-74,j*22-6,74,j*22-6);
  for(const s of [-1,1]){
    ring(bronze,6,s*83,8+6*t,18,20);
    p('#9d733b',s*45,-46,s*60,-44,s*63,46,s*44,51);
    l(gold,4,51*s,-40,51*s,34);
    for(let j=-1;j<=1;j++)fleck('#614739',52*s,j*32,4);
  }
  l(oak,6,-82,22,82,22);
  at(0,22,.13*t,()=>{
    p(bronze,-18,-13,18,-13,15,17,0,25,-15,17);
    e(dark,0,0,7);l(dark,6,0,2,0,13);
  });
}
function villager(d:Brush){
  const {pair,oval,p,b,l}=d;
  const hitch=pulseAt(d.phase,2.44,6),look=pulseAt(d.phase,4.42,5);
  const step=swayAt(d.stride,-Math.PI/2),swing=swayAt(d.phase,1.1);
  citizen(d,{cloth:'#8e904d',skin:peach,hair:'#8c5132',stride:14,
    walk:d.stride,look:[24-4*hitch,5*hitch,.37*hitch-.42*look+.08*step],
    hand:s=>s>0?[29+17*hitch-8*step,62-13*hitch,.52*hitch-.16*step]
      :[26-54*hitch+25*step,63-21*hitch,.31*step+.16*swing],
    back:()=>{p(oak,-76,-30,-27,-31,-27,25,-75,29);pair(()=>l(bronze,6,-75,18,-31,18))},
    headwear:()=>{b('#86543a',4,-30,-29,-37,-41,-9,-39,21,9,29);l('#b78657',5,3,23,-9,0,4,-26)},
    hold:s=>{
      if(s>0){oval('#c49a57',6,0,22,17);l(oak,6,21,-10,18,11);p(linen,21,0,36,-12+5*step,34,11+5*step)}
    }});
}
export function watch(d:Brush,captain=false){
  const {t,gold,pair,oval,p,b,l,cord,hook,gem}=d;
  const coat=captain?'#994c38':'#c08e3a';
  const signal=pulseAt(d.phase,captain?2.55:3.09,4);
  const scan=pulseAt(d.phase,4.78,5),step=swayAt(d.stride,-Math.PI/2);
  const plume=13*t+17*swayAt(d.phase,2.25)*signal;
  citizen(d,{cloth:coat,skin:captain?amber:peach,hair:captain?'#a09591':inkhair,width:captain?1.19:1.09,
    walk:d.stride,look:[23+5*signal,-4*signal,-.33*signal+.48*scan+.08*step],inFront:captain?-1:undefined,
    hand:s=>s>0?[31+18*signal-9*step,68+8*signal,.21*signal+.09*step]
      :captain?[33+14*signal,68-31*signal,-.86*signal]:[30+21*step,64-9*signal,.16*step-.23*scan],
    beard:captain,cuffs:iron,back:()=>{
      if(captain)pair(s=>{
        const fold=13*s*swayAt(d.phase,1.3);
        p('#8b3e32',-15,5,-51,43,-106,38+fold,-80,18,-102,0);l(gold,4,-61,38,-93,35+fold*.78);
      });
      l(iron,12,-54,-24,-39,22);gem(gold,-45,5,10);
      pair(()=>{oval(iron,-18,45,21,17);l(silver,4,-31,39,-19,31,-9,35)});
    },headwear:()=>{
      b(iron,9,-29,-24,-45,-47,-4,-26,40,8,29);
      l(silver,7,2,-30,-36,0,2,31);
      l(gold,6,9,-28,3,0,9,28);gem(river,0,0,8);
      if(captain){
        hook('#a43f2e',24,-16,0,-61,-32,-110,-19+plume);
        hook('#f3a54b',8,-16,0,-65,-21,-100,-19+plume);
      }
    },hold:s=>{
      if(s>0){
        cord(oak,7,-116,0,61,0);l(gold,5,41,-6,41,6);
        p(captain?gold:silver,48,0,64,-11,88,0,64,11);l(iron,3,54,0,80,0);
      }else{
        oval(captain?bronze:iron,-7,0,17,13);gem(river,-5,0,9);
      }
    }});
}
study('townsfolk_harbormaster','Townsfolk','Odette on watch','sea coat and brass spyglass',19,odette,'spyglass and coil');
study('townsfolk_chandler','Townsfolk','Cormac at the quay','wax tapers and a brass lantern',18,chandler,'lantern and candle');
study('quay_ward','Landmark','quay banner','a white anchor between gateposts',23,gate);
study('harbor_cache','Supply','sea chest','two brass bands and side handles',18,chest);
study('borough_villager','Townsfolk','returning villager','a tied bundle of grain',17,villager,'grain');
study('borough_warden','Townsfolk','borough watch','brass brow and open sallet',19,d=>watch(d),'watch staff');
