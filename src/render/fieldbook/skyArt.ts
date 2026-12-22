import {hoofPose} from './herdMotion';
import {cycleProgress,footfall,gripPoint,processionStep,pulseAt,swayAt} from './livingMotion';
import {plate} from './expedition';
import type {Brush} from './portraitInk';

const mist='#d7edf1',haze='#a9c4db',rain='#6e91ae',storm='#455976',bolt='#94ecff',pearl='#f5ffff';
function gust(d:Brush,k:number,ram=false){
  const {t,gold,at,pair,e,oval,b,cord,hook,fleck,gem}=d;
  const flick=d.phase===undefined?0:Math.sin(d.phase-.8);
  at(-42,0,t*.19+.23*flick,()=>{
    pair(()=>hook(haze,11,13,6,-39,3,-64,22+t*5));
    if(k)hook(storm,9,0,0,-58,0,-106,-22+t*22);
  });
  pair(s=>{
    if(k===1){
      const roll=d.phase===undefined?0:s*Math.cos(d.phase);
      at(7,6,.21*t+.14*roll,()=>{
        b(haze,-47,6,59,-4,13,63,-94,127,-57,71);
        hook(pearl,11,22,11,32,45,-78,111);
        for(let j=0;j<3;j++)hook(rain,7,-21+j*9,21,-30+j*7,49,-54,67+j*7+flick*8);
      },1,1+.19*roll+.13*flick);
    }else{
      if(!ram)hook(mist,18,-26,13,-52,25,-93,13+t*11);
      hook(k?rain:mist,22,23,13,-5,62,-67,49+t*16);
      const curl=d.phase===undefined?0:16*s*Math.sin(d.phase-1.6);
      hook(haze,11,-6,21,-51,37+flick*9,-118,37+12*t+curl);
    }
  });
  b(k?rain:haze,-88,0,-34,-39,56,-34,90,0,56,34,-34,39);
  hook(mist,19,46,0,3,-22,-66,0);
  pair(()=>{
    fleck(storm,52,19,8);e(pearl,55,18,4);
    if(ram){
      cord('#b69555',16,33,20,97,87,112,41);
      hook(gold,15,109,48,126,23,91,26);
      if(d.phase!==undefined){
        const spark=pulseAt(d.phase,2.4,8);
        d.halo(bolt,94,27,13+34*spark);fleck(pearl,94,27,3+7*spark);
      }
    }else if(k===1)hook(mist,8,54,4,87,31,104,6+t*9);
    else {oval(mist,67,11,14,8);e(storm,75,10,4)}
  });
  if(k)for(let j=0;j<4;j++){
    const charge=d.phase===undefined?0:pulseAt(d.phase,(ram?-1:1)*j*.58+1.7,7);
    gem(mist,23-j*20,0,10+5*charge);
    if(charge>.1)d.halo(bolt,23-j*20,0,21*charge);
  }
}
function eel(d:Brush){
  const {t,at,pair,oval,ring,cord,hook,fleck}=d;
  const y=26+t*16;
  const xy:number[]=[];
  // Carry the bend from the jaw down to the fork. The amplitude grows
  // towards the tail, and the rings turn with the local spine tangent.
  for(let j=0;j<=24;j++){
    const v=d.phase===undefined?y*Math.sin(j*.23)
      :-6+(38-1.35*j)*Math.sin(j*.23+d.phase);
    xy.push(-119+j*7,v);
  }
  cord(rain,24,...xy,60,-6);
  for(let j=3;j<=22;j+=4){
    const slope=d.phase===undefined?y*.032*Math.cos(j*.23):(xy[2*j+3]-xy[2*j-1])/14;
    at(xy[2*j],xy[2*j+1],Math.atan(slope),()=>ring(mist,5,0,0,6,14));
  }
  const bend=d.phase===undefined?0:Math.atan((xy[3]-xy[1])/7);
  at(-115,xy[1],bend,()=>pair(()=>hook(haze,12,0,0,-29,10,-36,25+7*t)));
  oval(mist,63,-5,34,18,.14);
  pair(()=>{fleck(storm,77,9,6);hook(haze,10,44,7,18,26,5,14)});
}
function gale(d:Brush,herder:boolean){
  const {t,bone,gold,at,pair,e,oval,ring,b,cord,hook,fleck,halo}=d;
  if(herder){
    const beat=d.phase??d.stride;
    const call=pulseAt(beat,1.87,4),catchWind=pulseAt(beat,4.4,5);
    const crook=38+t*7+15*catchWind+11*swayAt(d.stride);
    const tilt=.08*t-.28*catchWind+.16*swayAt(beat,.6);
    const palm=40+26*call-14*swayAt(d.stride);
    processionStep(d,storm,36);
    pair(s=>{
      const billow=16*s*swayAt(beat,1.3)+10*call;
      b(rain,31,2,-12,35,-100,55+t*s*9+billow,-68,7,-85,-11);
      hook(mist,10,23,12,-12,32,-76,39+billow*.66);
      cord(haze,17,-6,19,2,55,beat===undefined?36+s*t*7:s>0?crook:palm,63);
    });
    at(crook,65,tilt,()=>{
      cord('#97764c',7,-107,0,32,0);ring(gold,7,48,0,17);
      halo(bolt,48,0,33+22*catchWind);fleck(pearl,48,0,11+4*catchWind);
    });
    at(0,0,.21*(catchWind-call),()=>{
      oval(haze,19,0,40,33);oval(storm,36,0,24,26);
      for(let j=-2;j<=2;j++)hook(mist,7,47,8*j,25,3*j,17,12*j);
      hook(pearl,11,17,-17,-24,-68+10*swayAt(beat,.66),-83,-57+t*13+18*swayAt(beat,1.35));
    });
    oval(mist,palm,-60,12,9);hook(bolt,6,palm+2,-60,70+19*call,-47,64+33*call,-19);
    if(beat!==undefined){
      // A little gust sheds from the glove and winds into the eye of the crook.
      const eye=gripPoint(crook,65,tilt,48);
      const u=cycleProgress(beat,1.04)*(d.phase===undefined?1:1.88);
      if(u<1){
        const lift=Math.sin(Math.PI*u);
        const x=(1-u)*palm+u*eye.x+lift*(54+9*Math.cos(4*Math.PI*u));
        const y=-60*(1-u)+eye.y*u+lift*10*Math.sin(4*Math.PI*u);
        if(lift>.01)at(x,y,.34+2.3*u,()=>{
          halo(bolt,0,0,25);
          ring(pearl,4,0,0,11,11,0,-Math.PI/2,3.37);
          hook(mist,4,0,-11,-15,-11,-31,-3);
          hook(bolt,4,-13,2,-26,0,-38,14);
          hook(bolt,3,8,-17,-9,-21,-21,-16);
        },lift);
      }
    }
  }else{
    const spin=d.phase??0;
    at(-41,9*swayAt(d.phase,1),.4*t+spin,()=>{
      ring(haze,12,0,0,54,42,0,.4,5.82);
      ring(mist,10,0,0,29,27,0,2.4-3*spin,8.24-3*spin);fleck(bolt,0,0,13);
    });
    pair(s=>{
      const gather=pulseAt(d.phase,s>0?1.25:4.39,3);
      hook(haze,22,5,23,29,84+16*gather,-59,78+t*17*s+16*s*swayAt(d.phase,.93));
      const x=76-24*gather,y=46+15*gather;
      hook(bolt,7,x-17,y+2,x+25,y+16,x+23,21+t*s*13+27*gather);
      cord(rain,21,17,26,39,63,x-2,y+1+s*t*12);
      oval(mist,x,y+s*t*12,14);
    });
    cord(mist,11,-52,0,13,0);oval(storm,19,0,39,37);
    b(bone,7,0,28,-33,60,-23,74,0,60,23,28,33);
    pair(()=>{e(storm,48,12,10,5,.34);e(bolt,53,11,4,3)});hook(bolt,12,25,0,-5,-23,-39,3);
  }
}
function tempest(d:Brush){
  const {t,oval,l,fleck,halo}=d;
  const surge=d.phase===undefined?0:pulseAt(d.phase,3,10);
  for(let i=0;i<7;i+=1){
    const y=(i-3)*21;
    const wind=d.phase===undefined?0:13*Math.sin(d.phase-i);
    l(i%2?rain:bolt,(i%2?6:3)+4*surge,1,y*.68,-63,y,-53,y+12,-103+i%3*18+wind,y+12*t);
    oval(storm,-15+wind,y*.68,55,29);
    if(surge>.05)halo(bolt,-32,y*.68,36*surge);
  }
  for(let i=0;i<5;i++)oval(i%2?haze:rain,16+Math.sin(i)*16,(i-2)*25,41,33+t*3);
  for(let j=0;j<3;j++){
    const y=26*j-26,charge=d.phase===undefined?0:pulseAt(d.phase,.75+j*.8,7);
    oval(storm,55,y,19,16);fleck(bolt,59,y,9+4*charge);halo(bolt,59,y,23+16*charge);
  }
  l(pearl,5+5*surge,-39,31,-17+10*surge,-7,-2,10,21,-42);
  if(surge>.05)halo(bolt,-10,0,98*surge);
  for(let j=-1;j<=1;j++){
    const y=j*33;
    l('#c5fbfe',4,-21,y,-62,y+8,-49,y-5,-105+t*15,y-14);
  }
}
function medusa(d:Brush){
  const {t,at,pair,oval,b,l,cord,hook,fleck,halo}=d;
  const thrust=d.phase===undefined?0:pulseAt(d.phase,.6,3);
  for(let j=-3;j<=3;j++)at(16,j*13,.09*j,()=>{
    const v=d.phase===undefined?t*20+Math.sin(j*3)*27:31*Math.sin(d.phase-j*.6);
    const tip=d.phase===undefined?v*.25:24*Math.sin(d.phase-j*.6-2.1);
    cord(j%2?rain:mist,j%2?5:8,0,0,-51,v,-76,-v,-113,tip);
    if(d.phase!==undefined){
      const u=(d.phase/(Math.PI*2)+1.01-.023*Math.abs(j))%1;
      const spark=7*Math.sin(u*Math.PI);
      // Follow the two quadratic arcs used by cord, meeting at their midpoint.
      const f=2*u%1,b=1-f;
      const x=u<.5?-102*b*f-63.5*f*f:-63.5*b*b-152*b*f-113*f*f;
      const y=u<.5?2*b*f*v:-2*b*f*v+tip*f*f;
      if(spark>.05)fleck(pearl,x,y,spark);
    }
    if(j%2===0)l(bolt,3,-49,v*.5,-79,-v,-75,2,-121,-7);
  });
  at(0,0,0,()=>{
    oval(storm,29,0,51,62);
    b(haze,-3,-67,56,-61,92,0,56,61,-3,67,21,0);
    pair(()=>{for(let j=0;j<2;j++)hook(pearl,6,65,5,34,30+j*20,8,23+j*26)});
    halo(bolt,35,0,53+9*t+22*thrust);fleck(pearl,33,0,20+6*thrust);
  },1+.19*thrust,1-.24*thrust);
}
function glass(d:Brush){
  const {t,bone,pair,oval,cord,hook,fleck,gem}=d;
  const beat=d.phase??d.stride;
  pair(s=>{
    for(let j=0;j<3;j++){
      const x=23-31*j;
      const step=d.stride===undefined?undefined:footfall(d.stride,s,j,.34);
      const dx=step?22*step.reach:0,dy=step?23*step.lift:0;
      cord(storm,8,x,22,x-26+dx*.5,63-dy*.55,x-29+dx,86-dy);
      hook(haze,10,x-28+dx,86-dy,x-39+dx,104-dy,x-50+dx+12*s*t,106-dy);
    }
    const close=pulseAt(d.phase,2+s*.58,7),draw=16*s*swayAt(d.stride,-1.3)-11*close;
    cord(rain,16,31,14,46,56,83+draw,63+t*9);
    d.at(draw,0,0,()=>{
      hook(bone,23,79,64+t*9,131,66+9*close,133,28+17*close);
      oval('#7295b4',76,56+t*5,19,15);
      hook(mist,14,74,54+t*5,98,27+19*close,123,29+16*close);
    });
  });
  oval('#64819a',-6,0,74,48);
  for(let j=-2;j<=2;j++){
    const spread=pulseAt(beat,2.7+j*.48,5);
    gem(j%2?mist:haze,-22+j%2*17-9*spread,j*16,47+8*spread,.53*j-.16*j*spread);
  }
  pair(()=>fleck(bolt,49,17,8));
}
function pasture(d:Brush,bull:boolean){
  const {t,at,pair,e,oval,l,cord,hook,fleck}=d;
  pair(s=>{
    if(bull)for(const j of [-1,1]){
      const step=hoofPose(d,s,j,21,8*s*t*j);
      const x=45*j+step.reach,y=61-12*step.lift;
      cord(storm,20,j*35,19,x,y-1);
      oval('#3c4659',x,y,14,11);
    }
    else hook(mist,11,-19,31,-54,61+9*swayAt(d.phase,.71*s),-95,27+t*11+17*swayAt(d.phase,1.7+s));
  });
  if(bull){
    const phase=d.stride??d.phase;
    oval(rain,-17,0,78,53);oval('#759bb6',16,0,52,63);
    for(let j=0;j<5;j++)hook(mist,15,27-j*17,0,-13-j*17,24,-15-j*16,6+10*swayAt(phase,j*.74));
    pair(s=>{
      hook('#d3ac60',21,53,29,57,81,126,65+t*4);
      const flash=pulseAt(phase,2.8+s*.23,10);
      l(bolt,3+4*flash,27,35,-14,51,-21,36,-78,57+7*t);
      if(phase!==undefined){
        d.halo(bolt,126,65+t*4,3+26*flash);
        d.fleck(bolt,126,65+t*4,1+6*flash);
      }
    });
  }else{
    for(let i=0;i<10;i++){
      const a=i*.628,roll=swayAt(d.phase,1.65-1.45*Math.cos(a));
      oval(i%2?'#ccd9e4':mist,-17+50*Math.cos(a),(35+5*roll)*Math.sin(a),26+3*Math.sin(i+t)+3*roll);
    }
    at(-16,0,0,()=>{
      oval(pearl,0,0,51,38);
      for(let j=0;j<5;j++)fleck('#9faec7',-21+j*13,15*Math.sin(j*2),5+j%3);
    },1,1+.09*swayAt(d.phase,1.2));
    pair(s=>hook(haze,19,34,17,47,44,25+15*pulseAt(d.phase,3.3+s*.28,10),62+t*7));
  }
  const graze=bull?0:pulseAt(d.phase,2.8,4);
  at(53+t*4+8*graze,0,.11*t-.26*graze,()=>{
    oval(bull?storm:mist,0,0,36,29);
    oval(bull?'#33394b':haze,29,0,17,18);
    pair(()=>{fleck(bull?bolt:storm,11,18,6);e(bull?rain:storm,37,6,4)});
  });
}
plate('cirrus_fingerling','Aquatic','cloud minnow','silk streamers',10,d=>gust(d,0));
plate('drift_ray','Aquatic','soaring ray','broad banking fins',20,d=>gust(d,1));
plate('zephyr_eel','Coiled','wind eel','ringed ribbon',16,eel);
plate('gale_djinn','Spirit','weather spirit','porcelain mask over cyclone',18,d=>gale(d,false));
plate('nimbus_shepherd','Upright','sky shepherd','feather hood and crook',23,d=>gale(d,true));
plate('thunderhead_tyrant','Spirit','living thundercloud','anvil and sheet lightning',32,tempest);
plate('derecho_ram','Aquatic','storm ram','golden curling horns',25,d=>gust(d,2,true));
plate('levin_medusa','Aquatic','electric jelly','pulsing bell and bolts',19,medusa);
plate('skyglass_lurker','Arthropod','skyglass crab','paired hooks and dorsal crystals',19,glass);
plate('stormbrow_bull','Beast','storm bull','conductive ridge',30,d=>pasture(d,true));
plate('cloud_grazer','Beast','cloud fleece','floating spotted wool',22,d=>pasture(d,false));
