import {study} from './passThirteen';
import type {Brush} from './portraitInk';
import {cranium,ribs,limbs} from './bladeCourt';

const mint='#9be7be',jade='#4c9878',ivory='#fff2d1',honey='#d39953',veil='#a7a5d3',lilac='#655780',tarnish='#87644f',ash='#6c547f',venom='#88b959',aqua='#96d2dc';
function cradle(d:Brush){
  const {t,at,pair,oval,l,hook,halo}=d;
  pair(()=>{
    hook(jade,34,-53,20,-14,98,81,8+15*t);
    hook(mint,23,-53,19,-14,88,78,8+15*t);
  });
  at(7+12*t,0,0,()=>{
    oval(mint,0,0,42,34);halo(mint,0,0,53);
    l(jade,6,-16,0,18,0);l(jade,6,2,-16,2,16);
  });
}
function cherub(d:Brush){
  const {t,gold,at,pair,oval,ring,b,hook,fleck}=d;
  pair(()=>at(7,11,.27*t,()=>{
    for(let i=0;i<4;i++){
      const x=-97+i*22,y=44+i*25;
      b(ivory,21,4,-51,17,x,y,-28,y-11,15,55);
    }
    hook('#e4bb87',21,15,5,-4,16,-53,45);
    hook(ivory,14,16,7,3,47,-33,61);
  }));
  b(honey,29,0,-33,-41,-88,-20,-46,2,-74,34,-23,35);
  pair(()=>hook(ivory,12,-19,6,-48,20,-76,11));
  at(27,0,.11*t,()=>{
    oval(ivory,0,0,36,31);pair(()=>fleck(tarnish,18,12,5));
    ring(gold,5,-1,0,46,53);ring(ivory,2,0,0,46,53);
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
    p(ivory,16,7,-43,20,-107,17,-74,40,-28,42,0,31);
    l(honey,4,-39,34,-68,27,-85,26);
    const x=34+t*s*11;
    cord(honey,21,-10,23,-10,60,x,67);
    oval(ivory,-5,46,23,19);
    oval(honey,x,67,9,10);
    at(x,67,.21*t*s,()=>{cord(tarnish,3,0,0,29,0);lamp(d,55,0,'#ffb952',1.24)});
  });
  oval('#b08455',4,0,39,36);
  e('#594133',13,0,27,23);
  ring(gold,5,12,0,44,47);
  ring(glow,2,12,0,45,48);
  hook(ivory,10,5,0,11,-19,25,1);fleck(glow,8,0,7);
}
function sibyl(d:Brush){
  const {t,bone,gold,glow,pair,oval,p,b,l,cord,hook,fleck,halo}=d;
  p(lilac,15,0,-31,-48,-91,-48,-112,-12,-90,54,-43,46);
  pair(s=>{
    const x=33+19*s*t;
    b(veil,1,18,-16,45,-96,49+t*12*s,-72,13,-9,2);
    cord(lilac,16,-12,32,-1,55,x,56);
    oval(bone,x,56,11,11);
    cord(tarnish,6,x-42,56,x+32,56);
    hook('#ff9b53',15,x+28,56,x+36,47,x+56,59-10*t);
    fleck(glow,x+30,56,7);halo('#ffac61',x+33,56,17);
  });
  // A blindfold and crossed stitches seal the voice.
  p(veil,-65,0,-12,-39,28,-33,54,-14,54,16,17,38,-18,33);
  p('#403750',2,0,19,-24,44,-16,53,0,44,16,20,24);
  pair(()=>l('#d3cee7',4,-26,18,-65,28,-80,28));
  l('#e0deef',9,23,-28,18,-5,27,23);
  for(let i=-1;i<=1;i++)l(gold,3,32,i*8-2,43,i*8+2);
}
function shaman(d:Brush){
  const {t,bone,gold,at,pair,ring,p,cord,hook,gem,halo}=d;
  p('#453350',0,-46,-75,-60,-58,-31,-111,-27,-99,11,-54,10,-100,50,-17,37,24,10);
  pair(()=>hook(ash,26,-18,16,-58,10,-96,42));
  ribs(d,-9,3);
  limbs(d,s=>[s>0?42+t*17:20-t*8,58,-.14*t],s=>{
    if(s>0){
      cord(tarnish,8,-92,0,42,0);
      at(50,0,0,()=>cranium(d,mint,.51));
      for(let j=-1;j<=1;j++)hook(mint,6,42,16*j,19,22*j,11,21*j+12*t);
    }else{
      ring(honey,4,20,0,19);
      gem(venom,22,0,12);halo(venom,20,0,24);
    }
  });
  at(27,0,.08*t,()=>{
    cranium(d,mint);
    pair(()=>hook(bone,8,-18,22,-43,56,-66,33));
    p(ash,3,-33,-14,-25,-31,-31,-36,16,-7,34,-1,28,-13,-4);
    gem(gold,-12,0,10);
  });
}
function plague(d:Brush){
  const {t,dark,e,oval,b,fleck}=d;
  b('#527130',-96,4,-74,-52,-10,-59,34,-69,88,-17,66,38,45,75,-49,46);
  for(const [x,y,r] of [[-75,17,34],[-32,-28,45],[-18,23,38],[23,-39,31],[32,21,47]]){
    oval(venom,x,y,r+4*Math.sin(t+x),r);
  }
  b('#457234',12,6,50,-39,87,-19,100,11,76,39,43,15);
  oval('#b8d765',69,3,24,22);
  e(dark,76,3,13+t*4,13);fleck('#cffe72',81,4,7);
  for(const [x,y,r] of [[-40,-48,12],[2,-8,9],[20,47,14],[-28,18,19],[-78,3,10],[22,-52,8],[-9,36,6]])fleck('#c6ee5b',x,y,r*(1+.12*t));
}
function phantasm(d:Brush){
  const {t,at,pair,e,ring,p,hook,fleck}=d;
  pair(s=>{
    hook(aqua,7,10,13,-63,9,-139,55+18*s*t);
    p('#5895a8',17,7,-60,41,-37,17,-92,26+t*s*13,-5,-7);
  });
  at(21+11*t,0,.13*t,()=>{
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
