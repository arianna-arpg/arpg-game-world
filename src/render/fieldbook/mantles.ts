import {study} from './passEleven';
import type {Brush} from './portraitInk';
import {passEleven} from './passEleven';

const steel='#788193',iron='#40394b',brass='#bc8242',violet='#bc98fb',hide='#955336',flax='#cb9a51',ruby='#a4342e',coal='#46222c',fire='#ff7431',lime='#bdcd68',moss='#52663a',honey='#f5a53a',wood='#82502e';

// Two roles per shoulder pair. Keep the game sockets and the child painter
// in sync so a player can recognize and choose the part to break.
export function carry(d:Brush,id:string){
  for(const p of d.sockets){
    const k=p.scale;
    d.at(p.dx*100,p.dy*100,p.rot??0,()=>{
      // A shallow mounting shoe separates each trophy from the hide or plates.
      d.oval(iron,0,0,84,73);
      d.ring(p.dy>0?flax:steel,5,0,0,79,66);
      passEleven.get(p.monster)!.paint(d);
    },k,p.dy<0?-k:k);
  }
}
export function links(d:Brush,x:number,y:number,a:number,n:number,k=1){
  const {at,ring}=d;
  at(x,y,a,()=>{
    for(let i=0;i<n;i++){
      const r=i%2?4:9;
      ring(iron,9,15*i,0,13,r);ring(steel,4,15*i,0,13,r);
    }
  },k);
}
function knell(d:Brush){
  const {t,gold,at,pair,e,oval,b,l,cord,fleck}=d;
  pair(()=>{cord(iron,14,-66,0,-66,73,40,75);fleck(steel,-58,57,11)});
  at(-61,0,.26*t,()=>{
    oval(steel,0,0,15);
    b(brass,0,0,23,-34,73,-35,111,-63,124,0,111,63,73,35,23,34);
    l(gold,6,35,-29,43,0,35,29);l(gold,7,27,-16,62,-23,98,-40);
    oval(gold,112,0,19,59);e(iron,116,0,14,47);
    cord(brass,9,113,0,138,-21*t);oval(violet,138,-21*t,13);
  });
}
function reliquary(d:Brush){
  const {t,gold,pair,p,cord,fleck,gem,halo}=d;
  p(iron,-74,-37,-49,-58,57,-58,81,-28,81,30,56,58,-49,58,-74,37);
  p('#71506a',-65,-35,-44,-48,58,-48,70,-17,70,21,59,48,-48,48,-65,32);
  for(const x of [-51,47]){cord(brass,12,x,-50,x,50);pair(()=>fleck(gold,x,42,6))}
  pair(()=>links(d,-72,48,-.56,12,.95));
  gem(brass,0,0,31,1.57);gem(violet,0,0,18+5*t,1.57);
  halo(violet,1,0,21+12*t);
}
function drum(d:Brush){
  const {t,bone,gold,at,pair,oval,ring,p,l,cord,hook,fleck}=d;
  pair(()=>hook(bone,23,-77,14,-47,119,73,63));
  oval(hide,-25,0,60,63);p(wood,-45,-58,12,-67,14,67,-45,58);
  for(let i=-2;i<3;i++)l(flax,5,-45,i*23,-19,i*24+17,9,i*23);
  at(16,0,0,()=>{
    oval(flax,0,0,66);ring(hide,10,0,0,60);ring(bone,4,0,0,51);
    pair(()=>hook(ruby,18,-25,27,23,38,26,2));
    fleck(ruby,0,0,10+5*t);
    for(let j=0;j<10;j++)at(0,0,j*.628,()=>fleck(gold,58,0,4));
  });
  at(-49,71,-.67-.41*t,()=>{cord(wood,10,0,0,78,0);oval(bone,83,0,13)});
}
function standard(d:Brush){
  const {t,bone,pair,p,l,cord,hook,gem}=d;
  p(ruby,29,-56,-56,-57,-143,-40+t*20,-100,-8,-158,21+t*20,-77,40,26,53);
  pair(()=>{
    l(flax,5,15,40,-39,39,-100,31+t*7);
    cord(bone,9,45,0,75,52,58,97);
    for(let j=0;j<3;j++)hook(bone,8,61,26+21*j,50,41+21*j,23,39+20*j);
  });
  cord(wood,10,32,-68,32,68);gem(brass,37,0,18);
  pair(()=>hook(bone,12,-47,5,17,61,-9,0));
}
function censer(d:Brush){
  const {t,glow,at,pair,oval,ring,l,hook,gem,halo}=d;
  at(43,0,-.31*t,()=>{
    pair(()=>links(d,6,3,2.58,7,.86));
    at(-78,0,.18*t,()=>{
      for(let i=-2;i<=2;i++)hook(i%2?fire:ruby,24,-13,i*12,-81,23*i,-105+i*i*12,13*i+10*t);
      oval(iron,0,0,55,47);oval(fire,-3,0,42,40);
      for(let i=-2;i<=2;i++)l(iron,8,28,i*15,-19,i*26,-43,i*10);
      ring(brass,8,0,0,53,44);gem(glow,0,0,16);halo(fire,0,0,39);
    });
  });
}
function icon(d:Brush){
  const {t,glow,pair,p,hook,gem}=d;
  pair(()=>hook(brass,29,-13,35,-94,107,-104,24));
  p(coal,-60,0,-27,-69,32,-51,88,0,32,51,-27,69);
  pair(()=>{
    p('#aa4330',-33,4,-9,53,45,48,70,9,30,23);
    hook(fire,15,37,13,1,12,-1,37);
    links(d,-32,60,.13*t-1.17,10,.85);
  });
  gem(brass,29,0,23);gem(glow,31,0,10+t*4);
}
function lantern(d:Brush){
  const {t,glow,at,pair,ring,p,l,cord,hook,halo}=d;
  ring(wood,11,-56,0,44,36);ring(flax,4,-57,0,43,34);
  at(7,0,.21*t,()=>{
    p(wood,-68,0,-34,-56,54,-46,77,0,54,46,-34,56);
    p(honey,-41,0,-22,-44,44,-36,57,0,44,36,-22,44);
    hook(glow,29,43,8,5,29,-19,-12+18*t);
    pair(()=>{cord(wood,7,-33,43,6,66,55,40);l(wood,5,-33,21,54,28);l(flax,5,-45,42,-31,0)});
    cord(wood,7,50,-41,50,41);halo(honey,13,0,46+8*t);
  });
}
function gourd(d:Brush){
  const {t,glow,pair,oval,p,l,hook,fleck}=d;
  pair(()=>{for(let j=0;j<4;j++)hook(flax,17,-13,24,-61,56,-95+26*j,50+11*j)});
  hook(moss,26,-24,0,-98,-5,-83,-49);
  for(const j of [-2,2,-1,1,0])oval(j%2?'#bd5925':'#dd782b',0,24*j,67-7*Math.abs(j),23,-j*.12);
  pair(()=>{p(coal,14,9,-9,37,22,33);fleck(glow,11,25,6+2*t)});
  l(coal,10,29,-49,54,-28,41,-14,58,1,39,20,45,32,27,46);
}
function casewing(d:Brush){
  const {t,glow,at,pair,b,l,hook,fleck}=d;
  pair(()=>at(36,0,.21*t,()=>{
    b('#e4d490',14,1,-46,64,-136,67,-79,13);l(moss,4,-9,15,-32,38,-101,57);
  }));
  b(moss,-97,0,-25,-51,55,-43,88,0,55,43,-25,51);
  for(let i=0;i<6;i++){
    const x=-57+i*22,w=17+17*Math.sin((i+1)*.46);
    pair(()=>hook(i%2?lime:'#84a34d',14,x,1,x-28,w*.7,x-6,w));
  }
  l(iron,9,-67,0,49,0);fleck(glow,57,0,11);
}
function clutch(d:Brush){
  const {t,pair,e,oval,b,hook,fleck}=d;
  pair(()=>hook(moss,24,-42,19,-47,79,63,53));
  b('#81853d',-95,0,-5,-82,84,-38,75,43,-9,75);
  for(const [x,y,k] of [[-58,-7,23],[-17,34,29],[33,32,25],[47,-18,30],[-10,-31,28],[0,4,26]]){
    oval('#e1d993',x,y,k*1.1,k,.28);e('#b9aa65',x+4,y+2,k*.54,k*.64,t*.54);
    hook(lime,10,x+12,y+4,x,y-16,x-7,y+4);fleck('#fffae3',x-8,y-11,k*.21);
  }
}
function trophy(d:Brush){
  const {t,bone,pair,e,p,b,l,hook}=d;
  p(hide,59,-43,-7,-55,-104,-89,-76,-34,-148,-17+t*19,-81,17,-122,64,2,42,52,58);
  pair(()=>{l(flax,6,13,35,-28,27,-84,54);hook(bone,16,32,44,-19,81,-76,64)});
  b(bone,-36,0,-7,-52,29,-42,72,-18,81,12,31,33,18,50);
  pair(()=>{e(iron,23,21,14,9,-.31);hook(bone,10,49,14,76,30,97,11+t*5)});
  e(coal,65,0,6,9);
}
function cache(d:Brush){
  const {t,bone,pair,oval,p,b,cord,hook,gem}=d;
  for(let i=-1;i<=1;i++){
    const x=-106+15*i;
    cord(bone,13,x,i*37,24,0);for(const s of [-1,1])oval(bone,x,6*s+i*37,10,8);
  }
  b(hide,-69,-49,41,-64,77,0,46,54,-64,52);
  p(wood,-35,-51,32,-50,65,-23,65,29,26,52,-32,52);
  for(let j=0;j<4;j++)pair(()=>hook(bone,12,-34+j*23,0,-67+j*23,25,-42+j*23,58+t*7));
  cord(flax,10,-47,0,57,0);gem(iron,6,0,17);
}

study('gravefather_knell','Fixture','grave bell','cradle and swinging clapper',21,knell);
study('gravefather_reliquary','Fixture','saint chest','crossed chains and prayer stone',19,reliquary);
study('herdfather_wardrum','Fixture','hide drum','bone yoke and beater',22,drum);
study('herdfather_standard','Fixture','herd banner','antlers and forked pennons',20,standard);
study('pyrefather_censer','Fixture','pit thurible','swinging brazier',21,censer);
study('pyrefather_icon','Fixture','bound icon','penitent iron and curled horns',21,icon);
study('harvestfather_lantern','Fixture','tithing light','wicker cage and candle',20,lantern);
study('harvestfather_gourd','Fixture','first gourd','straw cradle and jagged grin',18,gourd);
study('swarmfather_shrillcase','Fixture','wing case','ridged sound chamber',21,casewing);
study('swarmfather_clutch','Fixture','egg clutch','six wet shells',20,clutch);
study('packfather_skin','Fixture','howling pelt','skull on flayed hide',20,trophy);
study('packfather_cache','Fixture','carrion bag','bone haul and stitched hide',18,cache);
