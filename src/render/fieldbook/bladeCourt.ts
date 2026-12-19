import {study} from './passTwelve';
import type {Brush} from './portraitInk';

const cuticle='#6b7834',lime='#b0cd53',straw='#e3cc74',umber='#674d32';
function hive(d:Brush,queen=false){
  const {t,dark,glow,pair,e,oval,p,b,cord,hook,fleck}=d;
  const car=queen?lime:'#b5ac52';
  pair(s=>{
    for(let j=0;j<3;j++){
      const q=8*t*s*(j===1?-1:1),x=-54+42*j,y=queen?77:66;
      cord(cuticle,8,x,24,x*1.31,y);
      hook(straw,8,x*1.31,y,x*1.8+q,y+22,x*1.97+(j===2?3:-20)+q,y+24-j*4);
    }
    hook(cuticle,5,45,20,85,54,92,63+11*t*s);
    fleck(straw,92,63+11*t*s,5);
    hook(queen?umber:straw,queen?21:14,56,20,112,49+t*10,114,6+9*t);
    if(queen)hook(straw,9,78,30,95,9,95,17);
  });
  oval(umber,-33,0,61,queen?56:45);
  pair(()=>{
    const w=queen?54:43;
    b(car,7,1,-20,w+15,-75,w,-102,7,-86,2);
    hook(straw,7,-78,15,-50,w+9,-11,w-9);
    if(queen){
      for(let j=0;j<3;j++)hook(cuticle,11,-15-17*j,10,-27-16*j,28,-41-14*j,25);
      fleck('#dff671',-67,23,6);
    }else p(straw,-74,4,-44,20,-6,6);
  });
  oval(cuticle,39,0,35,29);
  pair(()=>{
    p(car,-19,1,-22,44,4,49,31,31,42,14,28,0);
    fleck(dark,58,19,8);e(glow,61,17,2.5);
  });
  if(queen){
    hook(cuticle,22,17,0,58,-1,80,0);
    pair(()=>hook(straw,8,56,0,78,1,85,10+4*t));
  }else p(straw,-18,0,10,-12,47,0,10,12);
}
study('hive_royal_guard','Arthropod','hive soldier','split ochre wing cases',12,d=>hive(d));
study('hive_sovereign','Arthropod','swarm sovereign','forked horn and venom grooves',35,d=>hive(d,true));

const ivo='#efdfc0',old='#c3a881',hollow='#302335',steel='#8590a0',light='#dae3de',slate='#4e5060',leather='#734633';
export function cranium(d:Brush,iris:string,w=1){
  const {bone,at,pair,e,p,b,l,hook,fleck}=d;
  at(0,0,0,()=>{
    b(ivo,-38,0,-29,-28,4,-36,25,-24,29,-13,42,-13,43,13,29,13,25,24,3,35,-28,28);
    pair(()=>{
      e(hollow,17,15,11,9,-.18);fleck(iris,20,14,4.9);
      hook(bone,6,11,24,23,31,34,17);
    });
    l(old,2.5,-30,-3,-13,-6,-14,2,-4,5);
    p(hollow,26,0,31,-4,31,4);
    for(let j=-1;j<=1;j++)l(umber,2.4,37,6*j,42,6*j);
  },w);
}
export function ribs(d:Brush,x=-13,n=4,k=1){
  const {bone,at,pair,e,oval,l,cord}=d;
  at(x,0,0,()=>{
    cord(old,7,27,0,-n*16-5,0);
    for(let j=0;j<n;j++){
      const h=36-j*2,u=-j*16;
      pair(()=>{
        l(hollow,8,u,2,u+9,h*.64,u-7,h+4);
        l(ivo,5.5,u,2,u+9,h*.64,u-7,h+4);
        e(bone,u-6,h+3,3.3);
      });
      oval(bone,u,0,6,5);
    }
  },k);
}
// Grips and wrists travel together. Leave air between the two forearm bones.
export function limbs(d:Brush,pose:(s:number)=>[number,number,number],grip:(s:number)=>void){
  const {at,cord,oval,bone,l}=d;
  for(const s of [-1,1]){
    const [x,y,a]=pose(s),elbow=-16+(x-31)*.38;
    at(0,0,0,()=>{
      cord(ivo,7,-3,15,elbow,y-6);
      oval(bone,elbow,y-6,7);
      for(const j of [-1,1])cord(bone,4,elbow,y-6+j*5,x,y+j*4);
      at(x,y,a,()=>{
        oval(old,0,0,10,9);grip(s);
        for(let j=-1;j<=1;j++)l(ivo,3,3,j*4,10,j*4);
      });
    },1,s);
  }
}
const elements=['#bdb0da','#f77332','#8fe8ff','#c5aeff','#a5d45b','#edbd69','#e2c09a'];
function blades(d:Brush,n:number){
  const {t,bone,gold,glow,at,pair,layer,oval,p,l,cord,hook,fleck,gem}=d;
  const col=elements[n],guard=n===5;
  if(n===0)pair(()=>hook('#625277',17,-11,14,-47,48,-115,27+t*13));
  if(n===1)pair(()=>hook('#aa412a',19,-7,24,-49,65,-89,51+t*8));
  if(n===2)pair(()=>{for(let j=0;j<3;j++)gem(j===1?col:'#5499b0',-17-j*14,39,18,.68)});
  if(n===3)pair(()=>hook(col,9,-15,31,-43,61,-85,70+t*9));
  if(n===4)pair(()=>{cord(leather,8,-2,33,-49,44);oval('#57784b',-49,44,15,10);fleck(col,-52,42,6)});
  if(guard){
    p('#595d73',1,0,-38,-51,-93,-29,-73,-4,-97,42,-27,49);
    pair(()=>{oval(steel,-9,40,22,16,.42);l(gold,4,-24,42,-9,54,4,51)});
  }
  ribs(d);
  layer('head',()=>at(25+3*t,0,t*.14,()=>{
    cranium(d,col);
    if(n===0)pair(()=>hook(slate,16,-36,0,-27,39,15,29));
    if(guard)l(steel,7,-17,-25,-24,0,-17,25);
  }));
  limbs(d,s=>[30+s*16*t,guard&&s<0?83:58+(n===3?7:0),(n===0?.35:.05)+s*.24*t],s=>{
    if(guard&&s===-1){
      layer('board',()=>{
        p(slate,-67,0,-53,-23,52,-23,70,0,52,23,-53,23);
        p(steel,-58,0,-47,-17,45,-17,61,0,45,17,-47,17);
        l(bone,5,-43,0,48,0);
        for(const x of [-31,31])l(bone,5,x,-14,x,14);
        oval(gold,0,0,12);fleck(slate,0,0,7);
      });return;
    }
    cord(leather,6,-18,0,23,0);l(n===6?gold:steel,6,16,-13,16,13);
    if(n===0){hook(light,13,18,0,47,14,69,-14);hook(slate,6,28,1,44,4,56,-4)}
    if(n===1){
      hook('#c13a25',18,20,0,68,7,97,-14);
      for(let j=0;j<3;j++)hook(col,12,28+j*13,0,57+j*10,31,58+j*14,11+t*9);
      hook(glow,7,22,-5,65,1,92,-12);
    }
    if(n===2){p('#5483a9',16,0,49,-11,73,-10,98,0,56,13);p(col,16,0,56,-9,98,0,56,1);l(light,3,42,3,57,10,89,1)}
    if(n===3){
      p(steel,18,0,59,-14,51,1,104,-9,36,15,47,0);
      l(col,5,18,0,59,-14,51,1,105,-9);
      l(light,2,39,-5,61,-19,59,-7,98,-12);
    }
    if(n===4){
      hook('#719e4d',18,17,0,71,27,81,-16);
      for(let j=0;j<3;j++)hook(col,9,38+j*13,6,56+j*9,3,49+j*11,-7);
    }
    if(guard)p(light,18,0,36,-8,105,0,36,8);
    if(n===6){hook(light,12,18,0,72,11,94,-27);l(gold,3,17,-8,26,0,17,8)}
    if(n>0&&n<5)fleck(col,16,0,6);
  });
}

study('skeletal_assassin','Upright','ossuary assassin','short hooks and trailing silk',15,d=>blades(d,0));
study('skeletal_fire_spellsword','Upright','cinder blades','flame tongues',16,d=>blades(d,1));
study('skeletal_cold_spellsword','Upright','frost blades','faceted edges',16,d=>blades(d,2));
study('skeletal_storm_spellsword','Upright','arcing blades','paired forks',16,d=>blades(d,3));
study('skeletal_venom_spellsword','Upright','venom blades','serrated crescents and phials',16,d=>blades(d,4));
study('skeletal_sentinel','Upright','ossuary guard','ribbed steel pavise',19,d=>blades(d,5));
study('skeletal_duelist','Upright','bone duelist','wide twin sabres',16,d=>blades(d,6));
