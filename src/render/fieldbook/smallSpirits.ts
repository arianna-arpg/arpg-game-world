import {study} from './passThirteen';
import type {Brush} from './portraitInk';

const shell='#a6b950',moss='#657339',ivory='#ead5a9',amber='#f5a744',rust='#a44932',heat='#ff7431',ice='#bde7ff',sable='#483137',feather='#bd925a',umber='#754d35';
function grub(d:Brush,larva:boolean){
  const {t,dark,glow,at,pair,oval,l,cord,hook,fleck}=d;
  const col=larva?ivory:shell;
  pair(s=>{
    for(let i=0;i<3;i++){
      const x=24-38*i,w=x+12*s*t*(i%2?-1:1);
      if(larva)oval('#b58a5d',w,38-i*2,13,10,.47);
      else cord(moss,6,x,20,w+9,60,w+17-i*25,79-i*5);
    }
  });
  if(larva){
    for(let i=3;i>=0;i--){
      const x=5-i*(26-3*t);
      oval(ivory,x,5*Math.sin(t+i),27,44-2*i);
      pair(()=>fleck(umber,x+4,27,3));
    }
  }else{
    oval(shell,-34,0,62,53);oval(moss,9,0,35,46);
    for(let i=-1;i<=1;i++)l(moss,4,-39+i*28,-41+5*i*i,-26+i*29,0,-39+i*28,41-5*i*i);
    l('#e6e697',4,-68,-21,-44,-32,-26,-30);
  }
  at(44+6*t,0,0,()=>{
    pair(()=>{
      const spread=larva?38:29;
      cord(larva?umber:moss,10,7,16,38,spread+7*t,62,spread*.62+5*t);
      hook(col,9,60,spread*.68+5*t,72,19,69,4+4*t);
    });
    oval(col,-1,0,32,34);
    pair(()=>{fleck(dark,14,19,8);fleck(glow,16,17,3)});
  });
}
function swarm(d:Brush,gnat:boolean){
  const {t,dark,gold,glow,at,pair,oval,b,l,cord,hook,fleck}=d;
  pair(s=>{
    for(let i=-1;i<=1;i++){
      const x=i*31,q=t*s*9;
      cord(moss,5,x,10,x+8,47+q,x*2-8,67+q);
      fleck(amber,x*2-8,67+q,3);
    }
    hook(gnat?ivory:gold,8,52,12,76,54,93,33+7*t);
    hook(moss,9,59,16,99,24,100,4+4*t);
  });
  if(gnat){
    pair(()=>at(0,0,.18*t,()=>{
      b('#d2d695',1,11,-80,13,-157,41,-62,49,7,29);
      l(moss,3,-4,20,-53,27,-126,39);
    }));
    oval(moss,-22,0,48,21);oval(shell,4,0,31,39);
  }else{
    b(moss,12,0,-45,-48,-126,0,-45,48);
    for(let i=0;i<3;i++)l(i===1?ivory:shell,9,-83+i*25,-12-i*4,-59+i*25,0,-83+i*25,12+i*4);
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
    const y=i*27,x=-123+i*i*46;
    hook(heat,i===0?42:22,28,y,x*.52,y+t*26,x,y*1.9-t*9);
    hook(glow,i===0?29:13,28,y,x*.45,y+t*26,x+18,y*1.74-t*9);
    fleck(amber,x-12,y*1.72-t*11,i?3:5);
  }
  oval(amber,30,0,32,32);fleck(glow,34,0,26);halo(heat,30,0,54);
}
export function cinderkin(d:Brush,face?:(d:Brush)=>void){
  const {t,glow,at,pair,oval,p,b,cord,hook,fleck}=d;
  pair(s=>{
    for(let j=0;j<3;j++)hook(rust,14,-6,20,-42,25+j*13,-107+j*18,26+j*18+8*t);
    cord(rust,13,-35,2,-74,39,-34+s*10*t,55);
    const x=62+s*12*t;
    cord(amber,12,-3,23,3,59,x,58);
    for(const i of [0,1])hook(glow,7,x,58,x+25,62-i*6,x+14,41-i*6);
  });
  oval(heat,-19,0,56,42);for(let i=0;i<3;i++)hook(rust,9,-8-i*12,-15,-21-i*12,2,-7-i*13,23);
  at(32,0,.14*t,()=>{
    pair(()=>hook(ivory,15,-4,21,-13,56,-65,78));
    if(face){face(d);return}
    b(amber,-34,4,-7,-48,49,-32,53,-9,48,35,9,36,-8,36);
    p(sable,25,-20,43,-17,60,-8,52,19,32,21);
    pair(()=>{p(rust,3,24,24,19,16,8,-4,11);fleck(glow,12,15,5);hook(ivory,8,32,18,48,15,57,4+3*t)});
  });
}
function pale(d:Brush){
  const {t,at,pair,oval,ring,hook,fleck,halo}=d;
  pair(s=>hook('#95bdd5',9,-8,13,-44,11,-116,42+31*t*s));
  at(11,0,-.23*t,()=>{
    oval(ice,0,0,54,46);
    ring('#e2f7ff',6,1,0,65,57);
    pair(()=>fleck('#f7ffff',26,17,9));
    halo(ice,-6,1,54);
  });
}
function falcon(d:Brush){
  const {t,dark,gold,glow,at,pair,oval,p,b,l,hook,fleck}=d;
  for(let j=-2;j<=2;j++)at(-43,0,j*.093,()=>{
    p(feather,12,-7,-62,-8,-69,5,0,8);l(umber,5,-56,-7,-57,6);
  });
  pair(()=>at(4,18,.24*t,()=>{
    // Swept, tapered wings with a band across the primaries.
    for(let i=0;i<5;i++){
      const x=-95+9*i,y=60+i*24;
      p(umber,17,4,x,y-18,x+7,y,31,33);
      p(feather,17,9,x+24,y-24,x+21,y-7,29,32);
    }
    p(feather,-36,3,-65,62,-38,54,-45,83,-17,68,-13,99,24,50,31,14);
    hook(ivory,9,22,14,14,62,-18,76);
  }));
  b(feather,-73,0,-17,-39,22,-29,67,0,32,27,-35,28);
  for(let i=0;i<3;i++)pair(()=>hook(umber,4,-22+i*17,0,-39+i*17,12,-37+i*16,15));
  at(49,0,.13*t,()=>{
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
