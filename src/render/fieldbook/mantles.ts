import {passEleven,study} from './passEleven';
import type {Brush} from './portraitInk';
import {pulseAt,swayAt} from './livingMotion';
import {firelight,shedEmber} from './vigilMotion';

const steel='#788193',iron='#40394b',brass='#bc8242',violet='#bc98fb',hide='#955336',flax='#cb9a51',ruby='#a4342e',coal='#46222c',fire='#ff7431',lime='#bdcd68',moss='#52663a',honey='#f5a53a',wood='#82502e';

// Two roles per shoulder pair. Keep the game sockets and the child painter
// in sync so a player can recognize and choose the part to break.
export function carry(d:Brush,id:string){
  for(const p of d.sockets){
    // Match the field art. Collision radii only describe the breakable cores.
    const part=passEleven.get(p.monster)!;
    const k=part.radius/passEleven.get(id)!.radius;
    d.at(p.dx*100,p.dy*100,p.rot??0,()=>{
      // A shallow mounting shoe separates each trophy from the hide or plates.
      d.oval(iron,0,0,84,73);
      d.ring(p.dy>0?flax:steel,5,0,0,79,66);
      part.paint(d);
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
  const phase=d.stride??d.phase;
  // The tongue lags the bell, coming up against alternate lips as it reverses.
  const swing=d.stride===undefined?.26*t+.17*swayAt(phase,.45):.48*t;
  const tongue=phase===undefined?-21*t:-34*Math.sin(phase-.47);
  at(-61,0,swing,()=>{
    oval(steel,0,0,15);
    b(brass,0,0,23,-34,73,-35,111,-63,124,0,111,63,73,35,23,34);
    l(gold,6,35,-29,43,0,35,29);l(gold,7,27,-16,62,-23,98,-40);
    oval(gold,112,0,19,59);e(iron,116,0,14,47);
    cord(brass,9,113,0,138,tongue);oval(violet,138,tongue,13);
    const toll=pulseAt(phase,2.04,9)+pulseAt(phase,2.04+Math.PI,9);
    if(toll>.02)d.halo(gold,117,tongue,34*toll);
  });
}
function reliquary(d:Brush){
  const {t,gold,pair,p,cord,fleck,gem,halo}=d;
  p(iron,-74,-37,-49,-58,57,-58,81,-28,81,30,56,58,-49,58,-74,37);
  p('#71506a',-65,-35,-44,-48,58,-48,70,-17,70,21,59,48,-48,48,-65,32);
  for(const x of [-51,47]){cord(brass,12,x,-50,x,50);pair(()=>fleck(gold,x,42,6))}
  const phase=d.stride??d.phase;
  const answer=pulseAt(phase,2.51,5)+pulseAt(phase,2.51+Math.PI,5);
  pair(s=>{
    const angle=-.56+.07*s*swayAt(phase,1.13);
    links(d,-72,48,angle,12,.95);
    for(let i=0;i<4;i++){
      const u=(3+2*i)*15*.95;
      const spark=pulseAt(phase,2.54+.2*i+(s<0?Math.PI:0),12);
      if(spark>.01)fleck(d.glow,-72+u*Math.cos(angle),48+u*Math.sin(angle),6*spark);
    }
  });
  gem(brass,0,0,31,1.57);gem(violet,0,0,18+5*t+7*answer,1.57);
  halo(violet,1,0,21+12*t+37*answer);
}
function drum(d:Brush){
  const {t,bone,gold,at,pair,oval,ring,p,l,cord,hook,fleck}=d;
  const phase=d.stride??d.phase;
  const beat=pulseAt(phase,1.57,13)+pulseAt(phase,4.71,13);
  const recoil=pulseAt(phase,1.98,9)+pulseAt(phase,5.12,9);
  pair(()=>hook(bone,23,-77,14,-47,119,73,63));
  oval(hide,-25,0,60,63);p(wood,-45,-58,12,-67,14,67,-45,58);
  for(let i=-2;i<3;i++)l(flax,5,-45,i*23,-19,i*24+17,9,i*23);
  at(16,0,0,()=>{
    oval(flax,0,0,66);ring(hide,10,0,0,60);ring(bone,4,0,0,51);
    pair(()=>hook(ruby,18,-25,27,23,38,26,2));
    fleck(ruby,0,0,10+5*t+6*beat);
    if(recoil>.01)ring(gold,4*recoil,0,0,31+13*recoil);
    for(let j=0;j<10;j++)at(0,0,j*.628,()=>fleck(gold,58,0,4));
  });
  const angle=phase===undefined?-.67-.41*t:-.06-.78*beat+.19*recoil+.045*swayAt(phase,.4);
  at(-49,71,angle,()=>{cord(wood,10,0,0,78,0);oval(bone,83,0,13)});
}
function standard(d:Brush){
  const {t,bone,pair,p,l,cord,hook,gem}=d;
  const phase=d.stride??d.phase;
  const near=12*swayAt(phase,.64),far=23*swayAt(phase,2.25);
  p(ruby,29,-56,-56,-57+near,-143+near,-40+t*20+far,-100,-8+16*swayAt(phase,1.54),
    -158-near,21+t*20+24*swayAt(phase,2.67),-77,40+near,26,53);
  pair(s=>{
    l(flax,5,15,40,-39,39+s*near,-100,31+t*7+s*16*swayAt(phase,1.54));
    cord(bone,9,45,0,75,52,58,97);
    for(let j=0;j<3;j++)hook(bone,8,61,26+21*j,50,41+21*j,23,39+20*j);
  });
  cord(wood,10,32,-68,32,68);gem(brass,37,0,18);
  pair(()=>hook(bone,12,-47,5,17,61,-9,0));
}
function censer(d:Brush){
  const {t,glow,at,pair,oval,ring,l,hook,gem,halo}=d;
  const phase=d.stride??d.phase;
  const drag=swayAt(phase,1.35);
  at(43,0,-.31*t-.27*swayAt(phase,.62),()=>{
    pair(()=>links(d,6,3,2.58,7,.86));
    at(-78,0,.18*t+.27*drag,()=>{
      for(let i=-2;i<=2;i++){
        const flame=firelight(d,i+.9);
        hook(i%2?fire:ruby,24,-13,i*12,-81,23*i+8*flame.curl,
          -105+i*i*12-17*flame.lift,13*i+10*t+22*flame.lean-26*drag);
        if(i%2)shedEmber(d,-75,14*i-19*drag,i,49,6);
      }
      oval(iron,0,0,55,47);oval(fire,-3,0,42,40);
      for(let i=-2;i<=2;i++)l(iron,8,28,i*15,-19,i*26,-43,i*10);
      ring(brass,8,0,0,53,44);gem(glow,0,0,16);halo(fire,0,0,39+16*pulseAt(phase,1.6));
    });
  });
}
function icon(d:Brush){
  const {t,glow,pair,p,hook,gem}=d;
  pair(()=>hook(brass,29,-13,35,-94,107,-104,24));
  p(coal,-60,0,-27,-69,32,-51,88,0,32,51,-27,69);
  const phase=d.phase??d.stride;
  const blaze=pulseAt(phase,2,5)+.66*pulseAt(phase,4.8,6);
  pair(s=>{
    p('#aa4330',-33,4,-9,53,45,48,70,9,30,23);
    hook(fire,15+6*blaze,37,13,1,12,-1,37);
    links(d,-32,60,.13*t-1.17+.16*s*swayAt(phase,1.26),10,.85);
  });
  gem(brass,29,0,23);gem(glow,31,0,10+t*4+7*blaze);
  if(blaze>.01)d.halo(fire,31,0,57*blaze);
}
function lantern(d:Brush){
  const {t,glow,at,pair,ring,p,l,cord,hook,halo}=d;
  ring(wood,11,-56,0,44,36);ring(flax,4,-57,0,43,34);
  const flame=firelight(d,1.2);
  const swing=.21*t+.25*swayAt(d.stride??d.phase,1.27);
  // Rotate the entire cage about its bail. Only the flame moves inside.
  const arm=(d.stride??d.phase)===undefined?0:63;
  at(7-arm,0,swing,()=>{
    if(arm)d.c.translate(arm,0);
    p(wood,-68,0,-34,-56,54,-46,77,0,54,46,-34,56);
    p(honey,-41,0,-22,-44,44,-36,57,0,44,36,-22,44);
    hook(glow,29,43,8,5,29+6*flame.curl,-19-12*flame.lift,-12+18*t+12*flame.lean);
    pair(()=>{cord(wood,7,-33,43,6,66,55,40);l(wood,5,-33,21,54,28);l(flax,5,-45,42,-31,0)});
    cord(wood,7,50,-41,50,41);halo(honey,13,0,46+8*t+13*flame.lift);
  });
}
function gourd(d:Brush){
  const {t,glow,pair,oval,p,l,hook,fleck}=d;
  const phase=d.stride??d.phase;
  const grin=pulseAt(phase,1.68,5),roll=swayAt(phase,1.13);
  pair(s=>{for(let j=0;j<4;j++){
    const straw=swayAt(phase,s*.56+j*.39);
    hook(flax,17,-13,24,-61,56,-95+26*j+12*straw,50+11*j+11*straw);
  }});
  hook(moss,26,-24,0,-98,-5+11*roll,-83+15*roll,-49);
  d.at(0,0,.17*roll,()=>{
    for(const j of [-2,2,-1,1,0])oval(j%2?'#bd5925':'#dd782b',0,24*j,67-7*Math.abs(j),23,-j*.12);
    pair(()=>{p(coal,14,9,-9,37,22,33);fleck(glow,11,25,6+2*t+5*grin)});
    l(coal,10,29,-49,54,-28,41,-14,58,1,39,20,45,32,27,46);
    if(grin>.01)l(glow,4*grin,29,-49,54,-28,41,-14,58,1,39,20,45,32,27,46);
  });
}
function casewing(d:Brush){
  const {t,glow,at,pair,b,l,hook,fleck}=d;
  const phase=d.stride??d.phase;
  const song=pulseAt(phase,1.65,3)+.7*pulseAt(phase,4.64,4);
  const buzz=phase===undefined?0:Math.sin((d.stride===undefined?16:8)*phase);
  pair(s=>at(36,0,.21*t-.48*song+.18*buzz*song+.09*s*swayAt(phase,1.3),()=>{
    b('#e4d490',14,1,-46,64,-136,67,-79,13);l(moss,4,-9,15,-32,38,-101,57);
  }));
  b(moss,-97,0,-25,-51,55,-43,88,0,55,43,-25,51);
  for(let i=0;i<6;i++){
    const x=-57+i*22,w=17+17*Math.sin((i+1)*.46)+8*pulseAt(phase,2.82-i*.27,8);
    pair(()=>hook(i%2?lime:'#84a34d',14,x,1,x-28,w*.7,x-6,w));
  }
  l(iron,9,-67,0,49,0);fleck(glow,57,0,11+5*song);
}
function clutch(d:Brush){
  const {t,pair,e,oval,b,hook,fleck}=d;
  pair(()=>hook(moss,24,-42,19,-47,79,63,53));
  b('#81853d',-95,0,-5,-82,84,-38,75,43,-9,75);
  const phase=d.stride??d.phase;
  for(const [x,y,k,offset] of [[-58,-7,23,2.7],[-17,34,29,.5],[33,32,25,4.9],[47,-18,30,1.6],[-10,-31,28,3.9],[0,4,26,5.7]]){
    const stir=pulseAt(phase,offset,11),turn=swayAt(phase,offset);
    const shell=(u:number,v:number)=>{
      oval('#e1d993',u,v,k*1.1,k,.28);e('#b9aa65',u+4,v+2,k*.54,k*.64,t*.54+.5*turn);
      hook(lime,10,u+12,v+4,u,v-16-4*stir,u-7,v+4);fleck('#fffae3',u-8,v-11,k*.21);
    };
    if(phase===undefined)shell(x,y);
    else d.at(x+3*turn,y-5*stir,.32*stir+.1*turn,()=>shell(0,0));
  }
}
function trophy(d:Brush){
  const {t,bone,pair,e,p,b,l,hook}=d;
  const phase=d.stride??d.phase;
  const ripple=19*swayAt(phase,1.2),tail=26*swayAt(phase,2.43);
  p(hide,59,-43,-7,-55,-104,-89+tail,-76,-34+ripple,-148,-17+t*19+tail,-81,17+ripple,-122,64+tail,2,42,52,58);
  pair(s=>{l(flax,6,13,35,-28,27,-84,54+s*ripple);hook(bone,16,32,44,-19,81,-76,64+s*ripple)});
  d.at(0,0,.16*swayAt(phase,.65),()=>{
    b(bone,-36,0,-7,-52,29,-42,72,-18,81,12,31,33,18,50);
    pair(()=>{e(iron,23,21,14,9,-.31);hook(bone,10,49,14,76,30,97,11+t*5)});
    e(coal,65,0,6,9);
  });
}
function cache(d:Brush){
  const {t,bone,pair,oval,p,b,cord,hook,gem}=d;
  const phase=d.stride??d.phase;
  for(let i=-1;i<=1;i++){
    const x=-106+15*i,y=i*37;
    const rattle=phase===undefined?0:Math.sin(phase*3-i*.46)*pulseAt(phase,3.1+.26*i,3);
    d.at(24,0,.13*swayAt(phase,i*.59+1.5)+.19*rattle,()=>{
      cord(bone,13,x-24,y,0,0);for(const s of [-1,1])oval(bone,x-24,6*s+y,10,8);
    });
  }
  b(hide,-69,-49,41,-64,77,0,46,54,-64,52);
  p(wood,-35,-51,32,-50,65,-23,65,29,26,52,-32,52);
  for(let j=0;j<4;j++)pair(()=>hook(bone,12,-34+j*23,0,-67+j*23,25,-42+j*23,58+t*7+6*swayAt(phase,.63*j)));
  cord(flax,10,-47,0,57,0);gem(iron,6,0,17);
}

// Field sockets use the smaller collision body. Seat the bulk of each
// piece just outside its core, mirrored by the renderer on the far side.
// Portrait sockets are already spaced across the full painted shoulders.
function fixture(id:string,frame:string,mark:string,radius:number,paint:(d:Brush)=>void){
  study(id,'Fixture',frame,mark,radius,d=>{
    if(d.world)d.at(0,23,0,()=>paint(d));
    else paint(d);
  });
}

fixture('gravefather_knell','grave bell','cradle and swinging clapper',35,knell);
fixture('gravefather_reliquary','saint chest','crossed chains and prayer stone',32,reliquary);
fixture('herdfather_wardrum','hide drum','bone yoke and beater',34,drum);
fixture('herdfather_standard','herd banner','antlers and forked pennons',31,standard);
fixture('pyrefather_censer','pit thurible','swinging brazier',35,censer);
fixture('pyrefather_icon','bound icon','penitent iron and curled horns',34,icon);
fixture('harvestfather_lantern','tithing light','wicker cage and candle',34,lantern);
fixture('harvestfather_gourd','first gourd','straw cradle and jagged grin',32,gourd);
fixture('swarmfather_shrillcase','wing case','ridged sound chamber',36,casewing);
fixture('swarmfather_clutch','egg clutch','six wet shells',33,clutch);
fixture('packfather_skin','howling pelt','skull on flayed hide',33,trophy);
fixture('packfather_cache','carrion bag','bone haul and stitched hide',31,cache);
