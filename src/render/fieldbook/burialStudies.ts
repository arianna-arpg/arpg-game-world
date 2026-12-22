import {wingBeat} from './wingMotion';
import {study} from './passSeven';
import {footfall,processionStep,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';

const flax='#d8bf8c',clay='#9d774c',jet='#36333c',stone='#85817b',lapis='#386475',turq='#83e2cf';
function scarab(d:Brush){
  const {t,gold,glow,pair,oval,b,l,cord,hook,fleck,gem}=d;
  pair(s=>{
    for(let i=-1;i<2;i++){
      const foot=d.stride===undefined?undefined:footfall(d.stride,s,i+1);
      const a=foot?foot.reach:d.phase===undefined?s*t:0,h=16*(foot?.lift??0);
      cord(clay,6,32*i,20,48*i+13*a,61-h*.45,66*i+19*a,72-h);
    }
    hook(gold,8,46,21,89,43,88,11+t*7+8*swayAt(d.phase,s));
  });
  oval(clay,0,0,76,54);
  pair(()=>d.at(0,0,-.18*pulseAt(d.phase,1.8,5),()=>{
    b(gold,34,0,31,40,-24,61,-72,31,-76,1);
    hook(glow,7,-63,7,-24,43,20,28);
  }));
  l(clay,5,-74,0,24,0);oval(gold,38,0,22,39);
  gem(lapis,33,0,15+4*pulseAt(d.phase,.8));pair(()=>fleck(jet,54,20,5));
}
function jar(d:Brush,x:number,y:number,k:number,kind=0){
  const {gold,at,pair,oval,p,l,hook,fleck}=d;
  at(x,y,0,()=>{
    oval(clay,-6,0,33,24);oval(flax,-8,0,27,22);
    l(gold,6,6,-19,9,0,6,19);oval(jet,20,0,15,19);
    if(kind===1)pair(()=>p(jet,15,4,-3,28,26,13));
    if(kind===2)hook(gold,16,26,1,44,1,35,14);
    if(kind===3)pair(()=>oval(stone,17,17,9));
    pair(()=>fleck(turq,24,8,3));
  },k);
}
function wrap(d:Brush,x:number,y:number,w:number,h:number){
  const {p,l}=d;
  p(flax,x-w,y-h*.75,x+4,y-h,x+w,y-h*.7,x+w,y+h*.7,x,y+h,x-w,y+h*.8);
  for(let j=-1;j<2;j++)l(clay,3,x+w*j*.52-9,y-h*.8,x+w*j*.48+9,y+h*.84);
}
function effigy(d:Brush,n:number){
  const {t,bone,gold,glow,at,pair,layer,e,oval,ring,p,b,l,cord,hook,fleck,gem,halo}=d;
  const file=n===6,royal=n===5,wide=n===2||royal;
  // Both faience guards use the same drill. Bind the board, haft and
  // stone hands to their respective wrists across the split paint passes.
  const guard=n===4||file,coffin=n===2;
  const moving=guard||coffin||royal||n===1;
  const stride=moving?d.stride:undefined,phase=moving?d.phase:undefined;
  const beat=phase??stride,turn=swayAt(beat,1.2);
  if(moving)processionStep(d,stone,wide?57:39);
  if(n===3){
    pair(s=>{
      cord(stone,12,-11,16,-37,56,36+s*t*20,68);
      for(let j=-1;j<2;j++)hook(flax,6,33+s*t*20,68,62,68+j*10,91+s*t*22,68+j*16);
      hook(clay,13,-8,18,-76,57,-108,30+14*s*t);
    });
    wrap(d,-24,0,43,34);
    l(jet,5,-56,-22,-20,28,-7,-6);
    oval(flax,29,0,29,26);p(flax,31,-22,61,-12,61,14,31,21);
    pair(()=>{oval(jet,37,12,9);fleck(glow,40,12,4);l(jet,3,53,6,60,6)});
    return;
  }
  if(n===1){
    p(clay,25,-24,-97,-46,-111,51,22,33);
    for(let j=-1;j<2;j++)l(flax,6,0,j*19,-89,30*j);
    // The two wrists share the load. One raises the offering while the
    // other braces the lamp, with the light fixed to the end of the shaft.
    const offer=pulseAt(phase,2.15,5);
    const swing=15*swayAt(stride,1.45);
    const wrist=33+swing-7*offer,grip=15-swing+17*offer;
    cord(stone,14,1,17,wrist-2,58);
    at(wrist,57,.12*turn,()=>{
      cord(clay,7,-114,0,47+t*10,0);
      halo(glow,52+t*10,0,36+23*pulseAt(phase,2.8,5));
      fleck(glow,52+t*10,0,16);
    });
    cord(clay,15,-18,-19,grip-5,-48);oval(stone,wrist,53,10);
    at(grip,-51,.23*t-.36*offer,()=>jar(d,0,0,1.1));
    jar(d,-64,-32,.65);
  }else{
    const arc=10*t-(coffin?12:18)*swayAt(stride,-1.3);
    const lift=8*pulseAt(phase,1.9,5)+5*swayAt(stride,.43);
    pair(s=>cord(stone,21,-22,24,9,56,44+s*arc,51+s*lift));
    if(wide){
      d.c.save();d.c.rotate(-.084*turn);
      p(clay,-122,-46,9,-62,42,-37,42,37,9,62,-122,46);
      p(flax,-114,-37,-6,-49,21,-21,21,21,-6,49,-114,37);
      l(gold,8,-98,-34,-98,34);
      if(!royal)l(jet,5,-116,13,-85,8,-89,-9,-61,-1,-68,-33);
      d.c.restore();
      pair(()=>cord(royal?gold:stone,20,3,48,31,47));
    }
    pair(s=>{oval(stone,43+s*arc,51+s*lift,12,11);l(flax,5,2,49,6,59)});
    if(file)layer('board',()=>{
      if(beat!==undefined){
        d.c.translate(43-arc,-51+lift);d.c.rotate(.11*turn);d.c.translate(-43,51);
      }
      p(lapis,-55,-48,-47,-89,48,-87,77,-60,47,-44);
      l(gold,5,-49,-77,39,-77,62,-59);gem(gold,11,-65,15);
    });
    else if(n===0){
      b(flax,-73,-42,-66,-87,43,-88,77,-59,41,-38);
      l(clay,5,-57,-67,45,-68);gem(stone,20,-66,16);
    }
    at(41+arc+(beat===undefined?4*t:0),57+lift,-.16*t+(coffin?.25:.18)*turn,()=>{
      cord(clay,7,-33,0,39,0);
      if(n===2)p(stone,14,-20,59,-20,58,25,7,22);
      else if(n===4){ring(gold,6,37,0,18);fleck(turq,38,0,12)}
      else hook(royal?gold:bone,17,16,0,85,10,royal?118:84,-21);
    });
  }
  if(n===4||file){
    p(lapis,-66,-36,8,-29,23,27,-69,41);
    for(let j=-1;j<2;j++){
      const glow=pulseAt(phase,2+j*.55,8);
      gem(turq,beat===undefined?-44:-55,20*j,8+3*glow);
      if(glow)halo('#83f9ef',-55,20*j,21*glow);
    }
  }
  wrap(d,wide?-16:-7,0,wide?46:39,wide?44:33);
  if(wide)at(0,0,-.084*turn,()=>pair(()=>{
    p(clay,-116,12,-78,28,-112,33);gem(royal?turq:gold,-84,0,14);
  }));
  if(royal)pair(s=>{
    // The seals move along the curved gold arms of the headdress.
    const raise=12*pulseAt(phase,2.36,4)+s*6*turn;
    const tip=72+t*8+raise;
    hook(gold,22,18,16,-23,95+raise,-99,tip);
    if(beat===undefined){gem(turq,-74,71,11);gem(gold,32,83,13);return}
    const u=.84+.09*Math.sin(beat+s*.76),v=1-u;
    const x=18*v*v-46*u*v-99*u*u,y=16*v*v+2*(95+raise)*u*v+tip*u*u;
    gem(turq,x,y,11,4*(u-.84));
    gem(gold,32+8*s*swayAt(beat,-1.3),83+raise,13,4*(.84-u));
    if(phase!==undefined)halo(turq,x,y,10+21*pulseAt(phase,2.8+.49*s,6));
  });
  layer('head',()=>at(4*turn,0,(coffin?.11:.17)*turn,()=>{
    oval(royal?gold:stone,33,0,26,wide?32:24);
    pair(()=>{e(jet,45,11,9,4,.3);if(n===4||royal)fleck(turq,48,11,4)});
    l(royal?jet:clay,5,14,-17,24,0,14,17);
    if(royal)gem(lapis,31,0,13);
  }));
}
function ward(d:Brush,n:number){
  const {t,dark,bone,gold,at,pair,e,oval,p,l,cord,hook,fleck,gem}=d;
  const ape=n===3,hawk=n===2;
  const phase=hawk?undefined:d.phase,stride=hawk?undefined:d.stride;
  const beat=stride??phase;
  const listen=pulseAt(phase,2.18,7),shift=swayAt(stride,1.17);
  if(!hawk)processionStep(d,clay,ape?54:35);
  if(hawk){
    const w=wingBeat(d.phase,3,.42);
    const sweep=d.phase===undefined?0:-.12-.24*w.sweep;
    pair(s=>at(4,19,sweep+.04*s*w.bank,()=>{
      for(let i=0;i<6;i++){
        const reach=1+.08*w.tip-.13*w.fold;
        hook(i%2?gold:flax,20,0,0,-35,46,(-128+i*13)*reach,9+i*(19+3*w.fan)+s*t*16+(d.phase===undefined?0:18));
      }
      hook(lapis,13,11,-2,-15,50,-55,78);
    },1,1-.36*w.fold));
  }
  if(n===4||hawk)p(clay,14,-24,-94,-44,-94,47,14,30);
  let bookX=40,bookY=60;
  if(!hawk)pair(s=>{
    const step=stride===undefined?undefined:footfall(stride,s,1);
    const load=ape?pulseAt(phase,2.3+s*.6,6):0;
    const y=(ape?76:49)-(ape?21:11)*(step?.lift??0)+8*load;
    const x=(ape?60:37)+(step?(ape?32:n===1?27:12)*step.reach:
      phase===undefined?s*16*t:ape?-16*load:n===1?10*s*listen:5*s*t);
    cord(clay,ape?28:13,-21,21,-33+10*(step?.reach??0),y,x,y);
    if(n===4){
      if(s===1&&beat!==undefined){bookX=x+3;bookY=y+11}
      oval(flax,x,y,11);return;
    }
    oval(ape?stone:flax,x,y,ape?25:10,ape?25:11);
    for(let j=-1;j<2;j++)hook(flax,ape?12:6,x+9,y+j*9,x+28,y+j*14,x+40,y+j*8-9);
  });
  wrap(d,-10,0,ape?58:42,ape?54:34);
  if(n===4){
    // The codex follows the hand. Pin the moving leaf to the spine.
    at(bookX,bookY,-.08+t*.2,()=>{
      pair(()=>{p(bone,-25,0,-26,32,23,27,25,0);for(let j=1;j<=3;j++)l(clay,2,-13,7*j,12,7*j)});
      if(phase!==undefined){
        const u=Math.max(0,Math.min(1,(phase-1.2)/2.1));
        const edge=29*Math.cos(Math.PI*u),curl=11*Math.sin(Math.PI*u);
        d.c.save();
        d.c.globalAlpha*=Math.min(1,6*u,6*(1-u));
        p('#fff2ce',-24,0,-24+curl,edge,24+curl,edge*.94,24,0);
        for(let j=1;j<=3;j++)l(clay,2,-12+curl,j*edge/4,11+curl,j*edge/4);
        d.c.restore();
      }
    });
    pair(()=>gem(gold,-30,64+9*t,14));
  }
  if(hawk&&d.phase!==undefined){
    const rise=pulseAt(d.phase,3.16,6);
    // The jar lifts as a unit, including the little falcon lid.
    d.halo(turq,-43,0,24+33*rise);
    d.at(-43-14*rise,0,.21*swayAt(d.phase,.83),()=>jar(d,0,0,.91,n));
  }else if(beat!==undefined){
    const rock=.085*shift+.05*swayAt(phase,1.9);
    at(-43,n===4?-18:0,rock,()=>jar(d,0,0,.91,n));
    if(ape)at(-24,-53,-1.45*rock,()=>jar(d,0,0,.89,n));
  }else jar(d,-43,n===4?-18:0,.91,n);
  if(ape&&beat===undefined)jar(d,-24,-53,.89,n);
  // Pivot the entire mask, including the muzzle and both ears.
  if(beat!==undefined){
    d.c.save();
    d.c.translate(24+(n===1?9:4)*listen,0);
    d.c.rotate(n===1?.26*listen-.14*pulseAt(phase,4.3,7)+.075*shift:.105*swayAt(beat,1.8));
    d.c.translate(-24,0);
  }
  if(n===1)pair(s=>at(27,13,.22*pulseAt(phase,1.3+s*.35,13),()=>{
    p(jet,14,7,-49,40,-16,-9);hook(clay,9,4,9,-25,20,-37,32);
  }));
  oval(hawk?gold:jet,36,0,26,ape?37:25);
  if(n===1){p(jet,42,-21,103,0,42,21);fleck(dark,96,0,9)}
  if(hawk)hook(gold,26,51,0,93,1,70,22);
  if(ape){pair(()=>oval(stone,35,33,13));oval(stone,57,0,21,21)}
  if(n===4)l(gold,7,32,-21,25,0,32,21);
  pair(()=>{e(jet,48,13,8,6);fleck(turq,51,13,5)});
  if(beat!==undefined)d.c.restore();
}
study('tomb_scarab','Arthropod','vault scarab','gilt wing cases',13,scarab);
study('sarcophate_legionary','Upright','linen legionary','wrapped limbs and lid',19,d=>effigy(d,0));
study('canopic_bearer','Upright','embalmer','sealed jars and light',21,d=>effigy(d,1));
study('sarcophagus_warden','Construct','walking tomb','cracked case',36,d=>effigy(d,2));
study('risen_husk','Upright','unsealed husk','frayed strips and bone fingers',17,d=>effigy(d,3));
study('ushabti_sentinel','Construct','watcher statue','turquoise glyphs',22,d=>effigy(d,4));
study('canopic_jackal','Upright','jackal courser','pointed stopper and muzzle',20,d=>ward(d,1));
study('canopic_falcon','Winged','falcon seer','ray feathers and hooked beak',21,d=>ward(d,2));
study('canopic_ape','Upright','ape guardian','double vessel and heavy knuckles',27,d=>ward(d,3));
study('canopic_vizier','Upright','vizier','sealed jar and open book',21,d=>ward(d,4));
study('sand_regent','Upright','burial regent','gilt case and orbiting seals',43,d=>effigy(d,5));
study('ushabti_file','Construct','ushabti infantry','faience guard',17,d=>effigy(d,6));
