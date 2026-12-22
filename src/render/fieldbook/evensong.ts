import {wingBeat} from './wingMotion';
import {study} from './passThirteen';
import {firelight} from './vigilMotion';
import type {Brush} from './portraitInk';
import {cycleProgress,processionStep,pulseAt,swayAt} from './livingMotion';
import {cranium,ribs,limbs} from './bladeCourt';

const mint='#9be7be',jade='#4c9878',ivory='#fff2d1',honey='#d39953',veil='#a7a5d3',lilac='#655780',tarnish='#87644f',ash='#6c547f',venom='#88b959',aqua='#96d2dc';
function cradle(d:Brush){
  const {t,at,pair,oval,l,hook,halo}=d;
  const bloom=pulseAt(d.phase,2.7,4);
  pair(s=>{
    const fold=pulseAt(d.phase,2.2+.16*s,4),tip=8+15*t+59*fold;
    hook(jade,34,-53,20,-14,98+17*fold,81-13*fold,tip);
    hook(mint,23,-53,19,-14,88+17*fold,78-13*fold,tip);
  });
  at(7+12*t+22*bloom,0,0,()=>{
    if(d.phase!==undefined){
      const u=cycleProgress(d.phase,2.25);
      if(u<.42){
        d.c.save();
        d.c.globalAlpha*=.72*Math.sin(Math.PI*u/.42)**2;
        d.ring(mint,5,0,0,37+155*u,31+155*u);
        d.c.restore();
      }
    }
    oval(mint,0,0,42,34);halo(mint,0,0,53+29*bloom);
    l(jade,6,-16,0,18,0);l(jade,6,2,-16,2,16);
  },1+.14*bloom);
}
function cherub(d:Brush){
  const {t,gold,at,pair,oval,ring,b,hook,fleck}=d;
  const w=wingBeat(d.phase,4,.37);
  pair(s=>at(7,11,d.phase===undefined?.27*t:.38*w.sweep+.075*s*w.bank,()=>{
    for(let i=0;i<4;i++){
      const x=-97+i*22+i*6*w.tip,y=44+i*25+i*4*w.fan;
      b(ivory,21,4,-51,17,x,y,-28,y-11,15,55);
    }
    hook('#e4bb87',21,15,5,-4,16,-53,45);
    hook(ivory,14,16,7,3,47,-33,61);
  },1,1-.34*w.fold));
  b(honey,29,0,-33,-41,-88,-20,-46,2,-74,34,-23,35);
  pair(s=>hook(ivory,12,-19,6,-48,20,-76,11+7*w.tip+5*s*w.bank));
  at(27+5*w.fan,0,.11*t,()=>{
    oval(ivory,0,0,36,31);pair(()=>fleck(tarnish,18,12,5));
    const halo=4*swayAt(d.phase,1.76);
    ring(gold,5,-1+halo,0,46,53);ring(ivory,2,halo,0,46,53);
  });
}
export function lamp(d:Brush,x:number,y:number,col:string,r=1){
  const {at,oval,dark,gold,p,ring,halo,glow,l}=d;
  at(x,y,0,()=>{
    ring(tarnish,4,-21,0,10);
    p(dark,-17,-13,10,-18,20,-8,20,8,10,18,-17,13);
    p(col,-11,-9,9,-12,15,0,9,12,-11,9);
    l(gold,4,-16,-13,-16,13);oval(glow,2,0,7,6);halo(col,0,0,33);
  },r);
}
function chorister(d:Brush){
  const {t,gold,glow,at,pair,e,oval,ring,p,l,cord,hook,fleck}=d;
  p(honey,-117,-25,-73,-46,-18,-39,24,0,-4,32,-80,47,-118,12,-98,1);
  pair(s=>{
    const sway=swayAt(d.phase,1.2),rise=pulseAt(d.phase,2.6+1.36*s,4);
    at(0,0,.14*s*sway,()=>{
      p(ivory,16,7,-43,20,-107,17,-74,40,-28,42,0,31);
      l(honey,4,-39,34,-68,27,-85,26);
    });
    const x=34+t*s*11+14*rise,y=67+9*rise;
    cord(honey,21,-10,23,-10,60,x,y);
    oval(ivory,-5,46,23,19);
    oval(honey,x,y,9,10);
    at(x,y,.21*t*s+.37*s*sway+.26*rise,()=>{
      cord(tarnish,3,0,0,29,0);
      lamp(d,55,0,'#ffb952',1.24);
      if(rise>.001)d.halo(glow,55,0,43*rise);
    });
  });
  oval('#b08455',4,0,39,36);
  e('#594133',13,0,27,23);
  ring(gold,5,12,0,44,47);
  ring(glow,2,12,0,45,48);
  if(d.phase!==undefined)fleck(glow,12+44*Math.cos(d.phase),47*Math.sin(d.phase),6);
  hook(ivory,10,5,0,11,-19,25,1);fleck(glow,8,0,7);
}
function sibyl(d:Brush){
  const {t,bone,gold,glow,pair,oval,p,b,l,cord,hook,fleck,halo}=d;
  p(lilac,15,0,-31,-48,-91,-48,-112,-12,-90,54,-43,46);
  pair(s=>{
    const lift=swayAt(d.phase,s*1.43),trail=swayAt(d.phase,s+.95);
    const x=33+19*s*t,y=56+7*lift;
    b(veil,1,18,-16,45,-96+10*trail,49+t*12*s+18*trail,-72,13+7*lift,-9,2);
    cord(lilac,16,-12,32,-1,55,x,y);
    d.at(x,y,.23*lift,()=>{
      const flame=firelight(d,s*1.44);
      oval(bone,0,0,11,11);
      cord(tarnish,6,-42,0,32,0);
      hook('#ff9b53',15,28,0,36,-9+5*flame.curl,56+11*flame.lift,3-10*t+14*s*flame.lean);
      fleck(glow,30,0,7);halo('#ffac61',33,0,17+6*flame.lift);
    });
  });
  // A blindfold and crossed stitches seal the voice.
  d.at(0,0,.12*swayAt(d.phase,.7),()=>{
    p(veil,-65,0,-12,-39,28,-33,54,-14,54,16,17,38,-18,33);
    p('#403750',2,0,19,-24,44,-16,53,0,44,16,20,24);
    pair(()=>l('#d3cee7',4,-26,18,-65,28,-80,28));
    l('#e0deef',9,23,-28,18,-5,27,23);
    for(let i=-1;i<=1;i++)l(gold,3,32,i*8-2,43,i*8+2);
  });
}
function shaman(d:Brush){
  const {t,bone,gold,at,pair,ring,p,cord,hook,gem,halo}=d;
  const beat=d.phase??d.stride;
  const wake=pulseAt(d.phase,2.42,4),bloom=pulseAt(d.phase,3.53,5);
  const hem=14*swayAt(beat,1.33);
  processionStep(d,ash,49);
  p('#453350',0,-46,-75,-60,-58,-31,-111,-27+hem,-99,11,-54,10,-100,50+hem,-17,37,24,10);
  pair(s=>hook(ash,26,-18,16,-58,10,-96,42+s*hem));
  ribs(d,-9,3);
  limbs(d,s=>[s>0?42+t*17+14*wake:20-t*8+25*bloom,58,-.14*t-.22*wake],s=>{
    if(s>0){
      cord(tarnish,8,-92,0,42,0);
      at(50,0,-.96*wake+.14*swayAt(beat,.62),()=>{
        cranium(d,mint,.51);
        if(wake>.01)halo(mint,9,0,23*wake);
      });
      for(let j=-1;j<=1;j++)hook(mint,6,42,16*j,19,22*j,11-10*wake,21*j+12*t+10*swayAt(beat,j));
    }else{
      ring(honey,4,20,0,19);
      gem(venom,22,0,12+6*bloom,.48*swayAt(beat,.8));halo(venom,20,0,24+17*bloom);
      if(d.phase!==undefined)for(let j=-1;j<=1;j++){
        const u=cycleProgress(d.phase,2.67+.42*j)*2.7;
        if(u<1) d.fleck('#c6ef72',22+43*u,15*j*u+7*Math.sin(u*6),5*Math.sin(Math.PI*u));
      }
    }
  });
  at(27,0,.08*t+.26*wake-.31*bloom,()=>{
    cranium(d,mint);
    pair(()=>hook(bone,8,-18,22,-43,56,-66,33));
    p(ash,3,-33,-14,-25,-31,-31,-36,16,-7,34,-1,28,-13,-4);
    gem(gold,-12,0,10);
  });
}
function plague(d:Brush){
  const {t,dark,e,oval,b,fleck}=d;
  const phase=d.stride??d.phase;
  // Fluid moves from the rear lobe into the duct. Surface pustules ride
  // the same wave as the lobe underneath them.
  const wave=(x:number)=>swayAt(phase,.029*(x+75));
  const discharge=pulseAt(phase,5.58,5);
  b('#527130',-96,4,-74,-52,-10,-59,34,-69,88,-17,66,38,45,75,-49,46);
  for(const [x,y,r] of [[-75,17,34],[-32,-28,45],[-18,23,38],[23,-39,31],[32,21,47]]){
    const lift=wave(x);
    oval(venom,x+9*lift,y+4*lift,r+4*Math.sin(t+x)+6*lift,r-5*lift);
  }
  d.at(12*discharge,0,.08*wave(62),()=>{
    b('#457234',12,6,50,-39,87,-19,100,11,76,39,43,15);
    oval('#b8d765',69,3,24,22);
    e(dark,76,3,13+t*4,13+5*discharge);fleck('#cffe72',81,4,7+5*discharge);
  });
  for(const [x,y,r,host] of [[-40,-48,12,-32],[2,-8,9,-32],[20,47,14,32],[-28,18,19,-18],
    [-78,3,10,-75],[22,-52,8,23],[-9,36,6,-18]]){
    const lift=wave(host);
    fleck('#c6ee5b',x+9*lift,y+4*lift,r*(1+.12*t+.14*lift));
  }
}
function phantasm(d:Brush){
  const {t,at,pair,e,ring,p,hook,fleck}=d;
  const slip=pulseAt(d.phase,2.05,5);
  pair(s=>{
    const wave=s*swayAt(d.phase,1.68);
    hook(aqua,7,10,13,-63,9+18*s*swayAt(d.phase),-139+10*wave,55+18*s*t+23*wave-24*slip);
    p('#5895a8',17,7,-60,41+17*wave,-37,17,-92,26+t*s*13+14*wave,-5,-7);
  });
  if(d.phase!==undefined){
    // Leave a steadily receding impression under the moving veil.
    const u=cycleProgress(d.phase,1.25);
    if(u<.48){
      const age=u/.48;
      d.c.save();
      d.c.globalAlpha*=.68*Math.sin(Math.PI*age)**2;
      ring('#bcfcff',4,47-129*age,5-37*age,24+8*age,29+11*age);
      d.c.restore();
    }
  }
  at(21+11*t+18*slip,13*swayAt(d.phase,.91),.13*t,()=>{
    p(aqua,-81,0,-13,-42,27,-32,48,0,27,32,-13,42);
    hook('#d9f8f7',8,-68,0,-6,-42,17,-24);
    e('#2b4657',20,0,25,28);ring('#defaff',5,20,0,24,29);
    pair(()=>fleck('#c9fffa',27,11,5));
  });
}
study('mender_sprite','Spirit','mender sprite','paired jade leaves around a healing light',10,cradle);
study('cherub','Spirit','cherub','ivory pinions and halo',14,cherub);
study('lampad_chorister','Spirit','votive bearer','gold ring and suspended lights',17,chorister);
study('quiet_sibyl','Spirit','veiled oracle','sealed mouth and twin tapers',17,sibyl);
study('grave_shaman','Upright','grave shaman','skull crook and venom bead',18,shaman);
study('plaguefather','Ooze','plaguefather','swollen pustules and toxin duct',24,plague);
study('phantasm','Spirit','phantasm','ribbon tails and a floating mask',14,phantasm);
