import {study} from './passSeven';
import type {Brush} from './portraitInk';
import {render,sketch} from './art';
import {snare} from './shellArt';
import {bull,horde} from './burdenArt';
function trapper(d:Brush){
  const {c,t,bone,gold,at,l,cord}=d;
  sketch(c,'gnoll_trapper',t);
  at(42+6*t,-56,.14+.13*t,()=>{
    l(bone,3,-59,-14,56,-23);
    cord('#9b5f32',7,-59,-14,-45,-14,9,15,46,-23,56,-23);
    l(gold,5,-1,8,10,9);
  });
  at(45-6*t,55,-.27-.14*t,()=>snare(d),.34);
}
function rider(d:Brush){
  render(d.c,'howdah_archer','draft',100,d.t,0);
}
function father(d:Brush){
  const {c,t,bone,glow,at,pair,p,l,hook,fleck}=d;
  horde(d,()=>{
    pair(()=>{
      p('#555c5b',-19,4,4,58,31,49,56,15);
      hook(bone,27,7,43,35,94,99,71+t*5);
      l('#896844',6,6,63,25,48);
    });
    at(20,0,.045*t,()=>sketch(c,'goblin_colossus',t,'face'),1.47);
    pair(()=>{
      l('#ae3f2b',4,52,25,34,33,37,22,19,26);
      hook(bone,8,65,27,85,31,88,12);
      fleck(glow,72,18,4.5);
    });
    p('#544535',64,0,71,-5,79,0,71,5);
  });
}
study('gnoll_trapper','Upright','pack trapper','short bow and jaw snare',18,trapper);
study('siegeback_aurochs','Beast','war aurochs','two restored archers',38,d=>bull(d,rider));
study('howdah_archer','Part','cloven archer','original study',13,rider);
study('goblin_colossus','Upright','goblin hordefather','swept horns and clan paint',76,father);
const wood='#915534',steel='#9a9da4',moss='#789341';
function goblin(d:Brush,n:number){
  const {c,t,bone,glow,at,pair,oval,p,l,cord,hook,fleck}=d;
  if(n===0){
    sketch(c,'goblin_sapper',t);
    at(-42,-28,.18*t,()=>{
      p(wood,-34,-25,34,-26,34,26,-34,25);
      for(let j=-1;j<2;j++)l('#573725',4,-33,13*j,33,13*j);
      for(const i of [-1,1])cord(steel,6,22*i,-25,22*i,26);
      oval(wood,35,0,9,26);
    });
    l(bone,4,-63,-44,-81,-59,-70,-73);
    hook('#fc8839',13,-70,-73,-86,-78,-75,-96+t*12);fleck(glow,-71,-77,6);
  }else if(n===1){
    at(5,0,0,()=>render(c,'dire_wolf','fifth',97,t,0));
    at(-19,0,.08*t,()=>{oval(wood,-9,0,44,39);sketch(c,'goblin_sapper',t)},.82);
    cord(wood,7,-56,61,87+9*t,61);
    for(let j=-1;j<=1;j++)hook(steel,10,70+9*t,61,96,61+j*17,122+t*13,61+j*15);
    cord(moss,11,-9,26,25,61);
  }else{
    sketch(c,'hobgoblin_taskmaster',t);
    at(16,0,0,()=>sketch(c,'goblin_sapper',t,'face'),1.27);
    pair(()=>{
      hook(bone,10,53,16,64,34,69,7);
      l('#902f21',6,35,24,11,16,17,27);
    });
    at(32,51,.23*t,()=>{
      cord(wood,9,-14,0,31,0);
      l('#c78752',5,31,0,102,3,116,62,76,77,14,50+t*22);
    });
  }
}
function warden(d:Brush){
  const {c,t,bone,pair,oval,hook}=d;
  render(c,'troll_bridgewarden','sixth',100,t,0);
  for(const j of [-1,0,1]){
    hook('#4d623e',18,-17,28*j,-52,34*j,-91,47*j+7*t);
    oval(moss,-39,28*j,15,11);
  }
  pair(()=>hook(bone,8,45,17,70,24,77,6));
}
function pack(d:Brush,n:number){
  const {c,t,dark,bone,gold,glow,at,pair,e,oval,p,l,cord,hook,fleck,gem}=d;
  const id=['gnoll_bonepicker','gnoll_pyrekeeper','gnoll_matron','gnoll_skinner'][n];
  sketch(c,id,t);
  if(n===0){
    for(let j=-1;j<=1;j++)at(-38,-27,.34*j+.1*t,()=>{
      cord(bone,7,-33,0,31,0);pair(()=>oval(bone,-33,4,7));
    });
    at(46,49,-.12*t,()=>{
      oval(bone,0,0,18,21);pair(()=>e(dark,4,8,6));p(bone,12,-10,28,-9,23,9,13,10);
    });
  }else if(n===1){
    at(35,49,.2*t,()=>{
      cord(wood,8,-97,0,46,0);
      for(let j=-1;j<=1;j++)hook('#fc662e',17,31,j*10,55,20*j+t*21,87+17*j,25*j);
      fleck(glow,46,0,14);l(gold,7,24,-13,26,13);
    });
  }else if(n===2){
    cord(wood,7,-27,-18,-85,-77);
    p('#ae5529',-56,-46,-123,-41+t*18,-109,-60,-130,-83,-82,-76);
    p(bone,-101,-67,-72,-61,-84,-53);
    at(35,58,-.18*t,()=>{cord(wood,8,-93,0,58,0);oval(bone,62,0,16);gem('#8ed6a4',67,0,10)});
    for(let j=-1;j<=1;j++)hook(bone,9,-25,j*16,-46,14*j,-56,j*24);
  }else{
    pair(s=>{
      at(40+s*12*t,46,.21*s*t,()=>{
        cord(wood,7,-17,1,12,1);
        hook(steel,15,11,0,48,8,71,-13);
      });
      l('#893931',4,28,19,15,13);
    });
  }
}
function ram(d:Brush){
  const {c,t,bone,at,pair,ring,p,l,fleck}=d;
  render(c,'wool_sheep','sixth',92,t,0);
  pair(()=>{
    ring('#7d5e43',23,26,52,32,33,.1,-1.1,4.6);
    ring(bone,14,26,52,32,33,.1,-1.1,4.6);
    for(let j=0;j<5;j++)at(26,52,j*.73,()=>l('#a8875c',4,23,0,39,0));
  });
  at(8,19,.18*t,()=>{
    l(wood,8,0,-52,-12,21,7,21);
    p(steel,12,7,12,31,-18,36,-18,0);l(bone,4,-13,4,-13,34);fleck(steel,-23,17,6);
  });
}
function sow(d:Brush,little:boolean){
  const {t,dark,bone,pair,e,oval,ring,hook,fleck}=d;
  const hide=little?'#d3977b':'#a36d5c';
  pair(s=>{for(const x of [-42,37])oval('#754739',x+13*t*s,39,20,12)});
  ring(hide,7,-89,2+t*10,12,15,0,0,5.6);
  oval(hide,-13,0,76,little?43:53);
  if(!little)for(const [x,y,r] of [[-41,-24,19],[-59,-14,15],[0,29,11],[12,19,9]])e('#785646',x,y,r);
  oval(hide,43,0,42,37);
  pair(s=>{
    hook('#c78e75',26,35,23,21,54,little?13:3,(little?56:41)+6*s*t);
    fleck(dark,60,19,6);
    if(!little){hook(bone,13,66,19,95,50,108,17);hook('#764838',17,-5,42,-40,78,-67,45)}
  });
  oval('#e5a38a',83,0,17,21);pair(()=>e('#704035',87,9,4));
}
function rooster(d:Brush){
  const {c,t,bone,gold,pair,oval,cord,hook}=d;
  pair(s=>{
    for(let j=0;j<3;j++)hook(j%2?'#466763':'#27414b',24,-14,12,-137,105,-155+j*19,t*22+j*30);
    cord(gold,7,12,18,29+s*t*16,54);
    for(let j=0;j<3;j++)hook(bone,6,29+s*t*16,54,51,71-j*10,67+s*t*17,69-j*11);
  });
  render(c,'dooryard_hen','sixth',84,t,0);
  pair(()=>hook('#8e301a',19,37,17,21,38,0,32));
  for(let j=0;j<4;j++)oval('#c64125',19+11*j,0,9,11+j);
}
function yoke(d:Brush){
  const {c,t,gold,at,pair,ring,cord,fleck}=d;
  pair(s=>at(8*s*t,62,0,()=>render(c,'plow_ox','sixth',105,s*t,0)));
  cord(wood,17,16,-123,16,123);
  pair(()=>{for(let j=0;j<2;j++)cord('#483632',7,5,33+j*61,26,34+j*61);fleck(gold,16,112,7)});
  cord(wood,12,15,0,-95,0);ring(steel,6,-107,0,12);
}
study('goblin_sapper','Upright','sapper','lashed keg and lit fuse',16,d=>goblin(d,0));
study('goblin_wolfrider','Beast','mounted skirmisher','warg and trident',25,d=>goblin(d,1));
study('hobgoblin_taskmaster','Upright','taskmaster','painted cheek and lash',23,d=>goblin(d,2));
study('troll_bridgewarden','Upright','toll troll','moss mantle and timber guard',36,warden);
study('gnoll_bonepicker','Upright','bonepicker','scavenged skull and long bones',16,d=>pack(d,0));
study('gnoll_pyrekeeper','Upright','pyrekeeper','ridge torch',19,d=>pack(d,1));
study('gnoll_matron','Upright','den mother','pack banner and healing stone',23,d=>pack(d,2));
study('gnoll_skinner','Upright','skinner','twin curved knives',16,d=>pack(d,3));
study('bell_ram','Beast','bell ram','flock fleece and iron bell',22,ram);
study('muck_sow','Beast','wallow sow','mud patches and tusks',26,d=>sow(d,false));
study('muck_farrow','Beast','muck farrow','soft ears and curled tail',10,d=>sow(d,true));
study('pen_harrower','Winged','spur rooster','dark sickle tail and red comb',18,rooster);
study('the_long_yoke','Beast','draft pair','double team under a single beam',46,yoke);
