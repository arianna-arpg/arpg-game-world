import {study} from './passTwelve';
import {cycleProgress,footfall,gripPoint,processionStep,pulseAt,swayAt} from './livingMotion';
import {firelight,shedEmber} from './vigilMotion';
import type {Brush} from './portraitInk';

const cuticle='#6b7834',lime='#b0cd53',straw='#e3cc74',umber='#674d32';
function hive(d:Brush,queen=false){
  const {t,dark,glow,pair,e,oval,p,b,cord,hook,fleck}=d;
  const car=queen?lime:'#b5ac52',beat=d.phase??d.stride;
  const flare=queen?pulseAt(d.phase,2.85,4):
    pulseAt(d.phase,1.6,13)+.68*pulseAt(d.phase,2.85,14);
  const tilt=(queen?.16:.08)*swayAt(d.phase,1.3)+.06*swayAt(d.stride,.71);
  // Keep antennae, tip beads, mandibles, eyes and fork on one turning head.
  function head(paint:()=>void){
    d.at(39+9*flare,0,tilt,()=>d.at(-39,0,0,paint));
  }
  pair(s=>{
    for(let j=0;j<3;j++){
      const step=d.stride===undefined?undefined:footfall(d.stride,s,j,queen?.34:.18);
      const q=step?step.reach*(queen?29:23):8*t*s*(j===1?-1:1);
      const x=-54+42*j,y=queen?77:66,lift=19*(step?.lift??0);
      const knee=x*1.31+(step?q*.48:0);
      cord(cuticle,8,x,24,knee,y-lift*.45);
      const reach=j===0&&beat!==undefined?18:0;
      hook(straw,8,knee,y-lift*.45,x*1.8+q,y+22-lift,x*1.97+(j===2?3:-20)+q+reach,y+24-j*4-lift);
    }
  });
  head(()=>pair(s=>{
    const sample=swayAt(beat,s*1.2),x=92+14*sample,y=63+11*t*s-18*flare;
    hook(cuticle,5,45,20,85,54,x,y);fleck(straw,x,y,5);
    const gape=(beat===undefined?9:5)*t+(queen?18:11)*flare;
    hook(queen?umber:straw,queen?21:14,56,20,112,49+t*10,114,6+gape);
    if(queen)hook(straw,9,78,30,95,9,95,17+(beat===undefined?0:gape*.46));
  }));
  oval(umber,-33,0,61,queen?56:45);
  pair(s=>d.at(0,0,-(queen?.19:.48)*flare+.064*s*swayAt(d.stride,.6),()=>{
    const w=queen?54:43;
    b(car,7,1,-20,w+15,-75,w,-102,7,-86,2);
    hook(straw,7,-78,15,-50,w+9,-11,w-9);
    if(queen){
      for(let j=0;j<3;j++){
        const venom=pulseAt(beat,1.45+j*.56+s*.15,9);
        hook(cuticle,11,-15-17*j,10,-27-16*j,28,-41-14*j,25);
        if(venom)d.halo('#dcff65',-23-16*j,19,25*venom);
      }
      fleck('#dff671',-67,23,6);
    }else p(straw,-74,4,-44,20,-6,6);
  }));
  head(()=>oval(cuticle,39,0,35,29));
  pair(()=>p(car,-19,1,-22,44,4,49,31,31,42,14,28,0));
  head(()=>{
    pair(()=>{fleck(dark,58,19,8);e(glow,61,17,2.5)});
    if(queen){
      hook(cuticle,22,17,0,58,-1,80,0);
      pair(()=>hook(straw,8,56,0,78,1,85,10+4*t+8*flare));
    }else p(straw,-18,0,10,-12,47,0,10,12);
  });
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
// The court shares its footing. Each pair of hands sets the angles of
// its own weapons, including the two endpoints of the lightning bridge.
function courtGrip(d:Brush,n:number,s:number):[number,number,number]{
  const {t,phase,stride}=d;
  const width=n===5&&s<0?83:n===3?65:58;
  if((phase??stride)===undefined)return [30+s*16*t,width,(n===0?.35:.05)+s*.24*t];
  const swing=s*swayAt(stride,1.32);
  const x=31+s*11*t+15*swing,angle=.11*s*t-.12*swing;
  if(n===0){
    const turn=pulseAt(phase,2.75+s*.49,9);
    return [x+16*turn,width+8*turn,.19+angle+.88*turn];
  }
  if(n===5){
    const brace=pulseAt(phase,2.77,5);
    return s<0?[x+46*brace,width-19*brace,angle-.99*brace]
      :[x-15*brace,width+6*brace,.04+angle+.32*brace];
  }
  if(n===6){
    const open=pulseAt(phase,3+s*.28,3);
    return [x-15*open,width+8*open,angle-.12+.98*open];
  }
  const lift=pulseAt(phase,2.84+s*.24,4);
  const pitch=[0,.4,-.22,-.35,.51][n];
  return [x+17*lift,width+4*lift,.05+angle+pitch*lift];
}

function stormBridge(d:Brush){
  const {phase}=d;
  if(phase===undefined)return;
  const surge=pulseAt(phase,2.78,17)+.59*pulseAt(phase,3.55,29);
  if(surge<.015)return;
  const tip=(s:number)=>{
    const [x,y,a]=courtGrip(d,3,s);
    const point=gripPoint(x,y,a,104,-9);
    return {x:point.x,y:s*point.y};
  };
  const a=tip(-1),b=tip(1),c=d.c;
  c.save();c.globalAlpha*=surge;
  c.beginPath();c.moveTo(a.x,a.y);
  for(let j=1;j<7;j++){
    const bend=(j%2?1:-1)*(7+5*Math.sin(phase*11+2*j));
    c.lineTo(a.x+(b.x-a.x)*j/7+bend,a.y+(b.y-a.y)*j/7);
  }
  c.lineTo(b.x,b.y);
  c.strokeStyle='#9b75fc';c.lineWidth=6;c.stroke();
  c.strokeStyle='#f4eeff';c.lineWidth=2.5;c.stroke();
  c.restore();
}

function rimeEdge(d:Brush,s:number,beat:number){
  // A frost front advances from the guard. Each tooth thaws in place.
  for(let j=0;j<4;j++){
    const frost=pulseAt(beat,1.36+.48*j+.3*s,5);
    if(frost<.01)continue;
    const x=35+14*j,y=8-Math.abs(56-x)*.19;
    const h=j===1?23:16;
    d.at(x,y,0,()=>{
      d.p('#8fe8ff',-6,0,7,h,6,0);
      d.l('#e8ffff',2.5,0,0,7,h);
    },frost);
  }
  const u=cycleProgress(beat,.28+s*.3),x=20+76*u;
  const shine=Math.sin(Math.PI*u)**2;
  if(shine>.01){
    d.halo('#8fe8ff',x,0,28*shine);
    d.l('#f4fffe',4*shine,x-7,-10*shine,x+7,11*shine);
  }
}

const venomHook=[18,17,0,71,27,81,-16] as const;
function venomEdge(d:Brush,s:number,beat:number){
  // Follow the same outside quadratic as the hooked blade, then release.
  const [width,x0,y0,cx,cy,x1,y1]=venomHook;
  const a=Math.atan2(cy-y0,cx-x0),dx=-Math.sin(a)*width/2,dy=Math.cos(a)*width/2;
  const u=cycleProgress(beat,1.1+.73*s),v=Math.min(1,u/.63),w=1-v;
  const x=(x0+dx)*w*w+2*(cx+dx)*v*w+x1*v*v,y=(y0+dy)*w*w+2*(cy+dy)*v*w+y1*v*v;
  const drop=Math.max(0,(u-.63)/.37);
  const size=8*Math.sin(Math.PI*u)**2;
  if(size<.02)return;
  const px=x-26*drop*drop,py=y+48*drop*drop;
  if(drop>0&&drop<.56)d.l('#abde4f',4*(1-drop/.56),x,y,px,py);
  d.halo('#a5d45b',px,py,size*2.65);d.fleck('#c4ee64',px,py,size);
}

function blades(d:Brush,n:number){
  const {t,bone,gold,glow,at,pair,layer,oval,p,l,cord,hook,fleck,gem}=d;
  const col=elements[n],guard=n===5;
  const beat=d.phase??d.stride;
  processionStep(d,slate,guard?50:40);
  if(n===0)pair(s=>hook('#625277',17,-11,14,-47,48+9*swayAt(beat,s),-115,27+t*13+21*swayAt(beat,1.1+s)));
  if(n===1)pair(s=>hook('#aa412a',19,-7,24,-49,65,-89,51+t*8+14*swayAt(beat,1.4*s)));
  if(n===2)pair(s=>{
    for(let j=0;j<3;j++){
      const rise=10*pulseAt(beat,.82+.41*j+s*.3,5);
      gem(j===1?col:'#5499b0',-17-j*14,39+rise,18+rise*.3,.68+.03*rise);
    }
  });
  if(n===3)pair(s=>hook(col,9,-15,31,-43,61,-85,70+t*9+13*swayAt(beat,s*1.7)));
  if(n===4)pair(s=>{
    const swing=swayAt(beat,1.24*s),x=-49+6*swing,y=44+8*swing;
    cord(leather,8,-2,33,x,y);oval('#57784b',x,y,15,10,.3*swing);
    fleck(col,x-3,y-2,6+2*pulseAt(beat,1.1+.73*s,6));
  });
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
  limbs(d,s=>courtGrip(d,n,s),s=>{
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
      for(let j=0;j<3;j++){
        const f=firelight(d,j+1.29*s);
        const flare=beat===undefined?0:13+11*f.lift;
        hook(col,12,28+j*13,0,57+j*10+10*f.lean,31+flare,58+j*14+13*f.curl,11+t*9+flare);
      }
      hook(glow,7,22,-5,65,1,92,-12);
      if(beat!==undefined){
        d.halo(col,54,8,24+22*pulseAt(beat,2.8+.26*s,3));
        for(let j=0;j<3;j++)shedEmber(d,64+9*j,25+j*3,j*2.09+s,55,4);
      }
    }
    if(n===2){
      p('#5483a9',16,0,49,-11,73,-10,98,0,56,13);p(col,16,0,56,-9,98,0,56,1);l(light,3,42,3,57,10,89,1);
      if(beat!==undefined)rimeEdge(d,s,beat);
    }
    if(n===3){
      p(steel,18,0,59,-14,51,1,104,-9,36,15,47,0);
      l(col,5,18,0,59,-14,51,1,105,-9);
      l(light,2,39,-5,61,-19,59,-7,98,-12);
      if(beat!==undefined){
        const spark=pulseAt(beat,2.8,8)+.45*pulseAt(beat,3.52,18);
        d.halo(col,104,-9,12+26*spark);fleck('#f3eaff',104,-9,3+5*spark);
      }
    }
    if(n===4){
      hook('#719e4d',...venomHook);
      for(let j=0;j<3;j++)hook(col,9,38+j*13,6,56+j*9,3,49+j*11,-7);
      if(beat!==undefined)venomEdge(d,s,beat);
    }
    if(guard)p(light,18,0,36,-8,105,0,36,8);
    if(n===6){hook(light,12,18,0,72,11,94,-27);l(gold,3,17,-8,26,0,17,8)}
    if(n>0&&n<5)fleck(col,16,0,6);
  });
  if(n===3)stormBridge(d);
}

study('skeletal_assassin','Upright','ossuary assassin','short hooks and trailing silk',15,d=>blades(d,0));
study('skeletal_fire_spellsword','Upright','cinder blades','flame tongues',16,d=>blades(d,1));
study('skeletal_cold_spellsword','Upright','frost blades','faceted edges',16,d=>blades(d,2));
study('skeletal_storm_spellsword','Upright','arcing blades','paired forks',16,d=>blades(d,3));
study('skeletal_venom_spellsword','Upright','venom blades','serrated crescents and phials',16,d=>blades(d,4));
study('skeletal_sentinel','Upright','ossuary guard','ribbed steel pavise',19,d=>blades(d,5));
study('skeletal_duelist','Upright','bone duelist','wide twin sabres',16,d=>blades(d,6));
