import {wingBeat} from './wingMotion';
import {study} from './passThirteen';
import {cycleProgress,footfall,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';

const shell='#a6b950',moss='#657339',ivory='#ead5a9',amber='#f5a744',rust='#a44932',heat='#ff7431',ice='#bde7ff',sable='#483137',feather='#bd925a',umber='#754d35';
function grub(d:Brush,larva:boolean){
  const {t,dark,glow,at,pair,oval,l,cord,hook,fleck}=d;
  const col=larva?ivory:shell,beat=d.phase??d.stride;
  const nip=pulseAt(d.phase,2.26,7)+.68*pulseAt(d.phase,3.51,10);
  pair(s=>{
    for(let i=0;i<3;i++){
      const step=d.stride===undefined?undefined:footfall(d.stride,s,i,.26);
      const x=24-38*i,w=x+(step?20*step.reach:d.phase===undefined?12*s*t*(i%2?-1:1):0);
      if(larva){
        const pull=9*swayAt(d.stride,i*.85);
        oval('#b58a5d',beat===undefined?w:x+pull,38-i*2-.4*pull,13,10,.47);
      }else{
        const lift=16*(step?.lift??0);
        cord(moss,6,x,20,w+9,60-lift*.4,w+17-i*25,79-i*5-lift);
      }
    }
  });
  if(larva){
    for(let i=3;i>=0;i--){
      const lag=i*.92;
      const x=beat===undefined?5-i*(26-3*t):5-26*i+12*swayAt(d.stride,lag);
      const y=beat===undefined?5*Math.sin(t+i):2*swayAt(beat,lag);
      const swell=4*pulseAt(d.phase,2+i*.13,4)+7*swayAt(d.stride,lag-1.57);
      oval(ivory,x,y,27,44-2*i+swell);
      pair(s=>fleck(umber,x+4,27+(beat===undefined?0:s*y+swell*.61),3));
    }
  }else{
    const cases=()=>{
      oval(shell,-34,0,62,53);
      if(beat===undefined)oval(moss,9,0,35,46);
      for(let i=-1;i<=1;i++)l(moss,4,-39+i*28,-41+5*i*i,-26+i*29,0,-39+i*28,41-5*i*i);
      l('#e6e697',4,-68,-21,-44,-32,-26,-30);
    };
    if(beat===undefined)cases();
    else{
      oval(umber,-34,0,55,41);
      // The stripes part with the wing cases. Keep the collar in one piece.
      for(const s of [-1,1])at(0,0,-s*(.31*nip+.09*pulseAt(d.stride,s,4)),()=>{
        d.c.beginPath();d.c.rect(-104,0,160,s*64);d.c.clip();cases();
      });
      oval(moss,9,0,35,46);
    }
  }
  const stretch=larva?10*swayAt(d.stride,-.76):4*swayAt(beat,1.2);
  at(44+(beat===undefined?6*t:stretch+4*nip),0,0,()=>{
    pair(()=>{
      const spread=larva?38:29;
      const gape=beat===undefined?5*t:3*t+(larva?7:15)*nip;
      cord(larva?umber:moss,10,7,16,38,spread+7*t,62,spread*.62+gape);
      hook(col,9,60,spread*.68+gape,72,19+5*nip,69,4+4*t+12*nip);
    });
    oval(col,-1,0,32,34);
    pair(()=>{fleck(dark,14,19,8);fleck(glow,16,17,3)});
  });
}
function swarm(d:Brush,gnat:boolean){
  const {t,dark,gold,glow,at,pair,oval,b,l,cord,hook,fleck}=d;
  const scan=gnat?undefined:d.phase??d.stride;
  const w=wingBeat(gnat?d.phase:undefined,6,.08);
  pair(s=>{
    for(let i=-1;i<=1;i++){
      const step=!gnat&&d.stride!==undefined?footfall(d.stride,s,i+1,.2):undefined;
      const x=i*31,q=scan===undefined?t*s*9+(7-i*2)*w.tip:-16*(step?.lift??0);
      const dx=22*(step?.reach??0),toe=x*2-8-13*w.fold+dx;
      cord(moss,5,x,10,x+8+dx*.52,47+q,toe,67+q);
      fleck(amber,toe,67+q,3);
    }
    const probe=pulseAt(scan,2+s*.91,6);
    hook(gnat?ivory:gold,8,52,12,76,54-29*probe,93+18*probe,33+7*t+6*w.fan-23*probe);
    hook(moss,9,59,16,99,24,100,4+4*t);
  });
  if(gnat){
    pair(s=>at(0,0,d.phase===undefined ? .18*t : -.095+.15*w.sweep+.04*s*w.bank,()=>{
      b('#d2d695',1,11,-80,13,-157+26*w.fold,41+18*w.tip,-62,49,7,29);
      l(moss,3,-4,20,-53,27,-126+19*w.fold,39+11*w.tip);
    },1-.21*w.fold,1));
    oval(moss,-22,0,48,21);oval(shell,4,0,31,39);
  }else{
    at(0,0,.21*swayAt(scan,1.12),()=>{
      b(moss,12,0,-45,-48,-126,0,-45,48);
      for(let i=0;i<3;i++)l(i===1?ivory:shell,9,-83+i*25,-12-i*4,-59+i*25,0,-83+i*25,12+i*4);
    });
    oval(moss,15,0,37,36);
  }
  at(52,0,.08*t,()=>{
    oval(shell,0,0,27,32);
    pair(()=>{fleck(dark,14,19,gnat?14:8);fleck(gnat?amber:glow,17,19,gnat?10:4)});
  });
}
function spark(d:Brush){
  const {t,glow,oval,hook,fleck,halo}=d;
  for(let i=-1;i<=1;i++){
    const beat=pulseAt(d.phase,2.1+1.14*i,8),lash=swayAt(d.phase,1.7+i);
    const y=i*27,x=-123+i*i*46+(i?-34:26)*beat;
    const bend=y+t*26-17*lash;
    hook(heat,i===0?42:22,28,y,x*.52,bend,x,y*1.9-t*9+15*lash);
    hook(glow,i===0?29:13,28,y,x*.45,bend,x+18,y*1.74-t*9+15*lash);
    if(d.phase===undefined)fleck(amber,x-12,y*1.72-t*11,i?3:5);
    else{
      const u=cycleProgress(d.phase,2.1+1.14*i);
      fleck(amber,x+22-61*u,y*1.72-t*11+24*lash*u,(i?6:8)*Math.sin(Math.PI*u));
    }
  }
  oval(amber,30,0,32,32);fleck(glow,34,0,26);halo(heat,30,0,54);
}
export function cinderkin(d:Brush,face?:(d:Brush)=>void){
  const {t,glow,at,pair,oval,p,b,cord,hook,fleck}=d;
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const rear=d.stride===undefined?undefined:footfall(d.stride,s,1,.33);
    for(let j=0;j<3;j++){
      const shiver=swayAt(d.phase??d.stride,.8*j+1+s*.5);
      hook(rust,14,-6,20,-42,25+j*13,-107+j*18+7*shiver,26+j*18+8*t+10*shiver);
    }
    cord(rust,13,-35,2,-74,39,-34+(rear?18*rear.reach:s*10*t),55-12*(rear?.lift??0));
    const grasp=step?.lift??pulseAt(d.phase,2.3+.61*s,6);
    const x=62+(step?22*step.reach:s*12*t+10*grasp),y=58-15*grasp;
    cord(amber,12,-3,23,3+9*grasp,59,x,y);
    for(const i of [0,1])hook(glow,7,x,y,x+25,y+4-i*6,x+14-10*grasp,y-17-i*6+9*grasp);
  });
  oval(heat,-19,0,56,42);for(let i=0;i<3;i++)hook(rust,9,-8-i*12,-15,-21-i*12,2,-7-i*13,23);
  at(32+6*swayAt(d.phase??d.stride,1.3),0,.14*t,()=>{
    pair(()=>hook(ivory,15,-4,21,-13,56,-65,78));
    if(face){face(d);return}
    b(amber,-34,4,-7,-48,49,-32,53,-9,48,35,9,36,-8,36);
    p(sable,25,-20,43,-17,60,-8,52,19,32,21);
    pair(()=>{p(rust,3,24,24,19,16,8,-4,11);fleck(glow,12,15,5);hook(ivory,8,32,18,48,15,57,4+3*t)});
  });
}
function pale(d:Brush){
  const {t,at,pair,oval,ring,hook,fleck,halo}=d;
  pair(s=>{
    const wave=s*swayAt(d.phase,1.54);
    hook('#95bdd5',9,-8,13,-44,11+27*s*swayAt(d.phase),-116+14*wave,42+31*t*s+24*wave);
  });
  at(11,0,-.23*t,()=>{
    oval(ice,0,0,54,46);
    const breathe=swayAt(d.phase,.8);
    ring('#e2f7ff',6,1,0,65+5*breathe,57+6*breathe);
    pair(s=>{
      const blink=pulseAt(d.phase,s>0?1.25:2.33,12);
      if(blink>.001)halo('#cffaff',26,17,37*blink);
      fleck('#f7ffff',26,17,9+6*blink);
    });
    halo(ice,-6,1,54);
  });
}
function falcon(d:Brush){
  const {t,dark,gold,glow,at,pair,oval,p,b,l,hook,fleck}=d;
  const w=wingBeat(d.phase,4,.89);
  for(let j=-2;j<=2;j++)at(-43,0,j*(.093+.049*w.fan)+.13*w.bank,()=>{
    p(feather,12,-7,-62,-8,-69,5,0,8);l(umber,5,-56,-7,-57,6);
  });
  pair(s=>at(4,18,d.phase===undefined ? .24*t : .27*w.sweep+.065*s*w.bank,()=>{
    // Swept, tapered wings with a band across the primaries.
    for(let i=0;i<5;i++){
      const x=-95+9*i+(7+3*i)*w.tip,y=60+i*24-6*i*w.fold;
      p(umber,17,4,x,y-18,x+7,y,31,33);
      p(feather,17,9,x+24,y-24,x+21,y-7,29,32);
    }
    p(feather,-36,3,-65,62,-38,54,-45+6*w.tip,83,-17,68,-13+8*w.tip,99-8*w.fold,24,50,31,14);
    hook(ivory,9,22,14,14,62,-18,76);
  },1,1-.34*w.fold));
  b(feather,-73,0,-17,-39,22,-29,67,0,32,27,-35,28);
  for(let i=0;i<3;i++)pair(()=>hook(umber,4,-22+i*17,0,-39+i*17,12,-37+i*16,15));
  at(49,0,.13*t-.11*w.bank,()=>{
    oval(umber,0,0,29,28);
    pair(()=>{hook(ivory,9,15,16,-4,12,-20,27);fleck(dark,16,13,6);fleck(glow,18,12,2)});
    p(gold,19,-8,39,-6,47,4,32,9,19,7);
  });
}
study('broodling','Arthropod','broodling','striped wing cases and hinged jaws',11,d=>grub(d,false));
study('cinder_sprite','Spirit','cinder sprite','three parallel ember streaks',9,spark);
study('swarmling','Arthropod','worker swarmling','banded abdomen and gold feelers',9,d=>swarm(d,false));
study('cinderkin','Beast','latching cinderkin','backward horns and hooked fingers',11,cinderkin);
study('palewisp','Spirit','palewisp','pale twin lights and drifting trails',9,pale);
study('hunting_falcon','Bird','hunting falcon','banded tail and swept flight feathers',13,falcon);
study('gnatling','Arthropod','gnatling','trailing wings and amber eyes',7,d=>swarm(d,true));
study('marrowgrub','Arthropod','marrowgrub','ivory segments and long pincers',9,d=>grub(d,true));
