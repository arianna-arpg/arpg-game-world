import {study} from './passNineteen';
import type {Brush} from './portraitInk';

const skin='#78957c',pale='#b6c7a3',rot='#493341',weed='#285852',surf='#91e9d6',hide='#775148';
function drowned(d:Brush){
  const {t,dark,bone,at,pair,e,oval,ring,p,b,l,cord,hook,fleck,halo}=d;
  // Two different strides and one dragging foot keep the weight off centre.
  pair(s=>{
    const x=-69+16*s*t;
    cord('#514044',16,-26,16,x,27);
    oval(s>0?skin:hide,x-9,29,20,11,.25*s);
  });
  p(weed,-55,-41,13,-37,32,-9,10,39,-66,47,-47,28,-95,19,-58,7,-82,-12,-52,-12);
  b(skin,-52,-24,-15,-44,37,-30,26,39,-36,33);
  p(rot,-44,-18,-12,-34,6,-13,-19,-1,-31,18,-47,4);
  for(let j=0;j<3;j++)hook(bone,6,-33+j*12,-23-j*2,-40+j*12,-11,-42+j*10,1);
  p('#8c6151',-18,10,-48,19,-65,38,-31,30,-37,44,23,30,12,6);
  l('#c39769',4,-52,12,-48,-12,-54,-29);
  // A torn sleeve, a bare ulna and an open, reaching hand.
  pair(s=>{
    const reach=s<0,x=reach?71+18*t:36-12*t,y=reach?58-7*t:76;
    cord(skin,18,-4,26,-22,57,1,70);
    cord(bone,6,-4,68,x, y+3);
    cord(skin,10,-6,61,x-4,y-5);
    p(hide,16,29,0,54,-8,46,-25,62,-32,37,-13,20);
    hook(weed,9,-19,41,-44,69,-81,54+s*t*13);
    at(x,y,reach?-.24-.2*t:.04*t,()=>{
      oval(skin,0,0,15,12);
      if(reach){
        for(let i=-1;i<=1;i++){
          cord(pale,5,8,i*6,24,i*10,31-5*i*i,7*i-6);
          l(cream,3,23,10*i,30-5*i*i,7*i-6);
        }
        cord(bone,4,2,-6,9,-18,17,-17);
      }else{
        at(9,2,.27*t,()=>{
          ring('#bf965f',4,11,0,14);l('#a67644',5,23,0,30,0);
          p('#493e43',18,-13,29,-20,57,-15,57,15,29,20,18,13);
          halo(surf,39,0,39);
          p(surf,28,-11,50,-10,50,10,28,11);l(weed,4,29,0,52,0);
          l('#e0bf78',4,55,-14,55,14);
        });
      }
    });
  });
  at(32+t*3,3,.16+.08*t,()=>{
    b('#99ad8c',-38,-8,-21,-36,10,-37,27,-23,39,-17,35,13,22,31,-5,35,-34,21);
    p(rot,20,-28,22,-15,8,-8,4,-21,-9,-31,9,-34);
    e(dark,13,15,12,10);e(dark,16,-16,10,8);
    fleck('#dcf7d6',15,14,7);e(weed,17,14,2);fleck(surf,18,-16,3.4);
    hook(pale,6,12,5,-1,8,-2,24);
    p(rot,19,0,27,-5,27,3);
    b(rot,26,-17,45,-13,53,9,40,18,30,9,35,0);
    hook(skin,9,26,22,62,16,43,-14-4*t);
    for(let j=0;j<4;j++)l(bone,4,31+j%2*2,-10+6*j,37,-9+6*j);
    l('#6b7660',3,-18,1,-13,10,-7,6,-2,12);hook(pale,7,-21,-17,-8,-26,-2,-21);
    hook(weed,12,-20,-21,-5,-40,14,-42);
  });
}
const cream='#f6e8c8',wine='#711d37',red='#c33449',rose='#f87373';
// Striated muscle sits behind a thin, wet membrane. Preserve the canvas alpha
// between fibres so the ground is visible through the edges of each lobe.
function lobe(d:Brush,x:number,y:number,k:number,a:number,fist=false){
  const {c,t,at,e,ring,wash,l}=d;
  at(x,y,a,()=>{
    e('#98203c68',0,0,32,29,0,2.6);
    wash('#62173099',-29,1,-8,-23,22,-18,27,8,6,21,-17,15);
    // The fibre fan converges at the joint and bends with the contracting heart.
    const bend=fist?5:1+5*t;
    for(let j=-2;j<=2;j++){
      const v=j*5;
      l(j===0?red:'#ce394cb8',4,-26,2+3*j,-8,-14+v,11,bend+v-9,22,v+3);
      l('#ffb29477',1.6,-23,3*j,-6,-15+v,11,v+bend-10,19,v+1);
    }
    if(fist)for(const j of [-1,0,1])e('#741933',20,9*j,6,5);
    l('#711833',2,-25,13,-10,15,1,7,12,9,21,3);
    l('#711833',1.6,-4,13,2,15,7,21);
    const sheen=c.createRadialGradient(-8,-10,3,0,0,32);
    sheen.addColorStop(0,'#ffaea142');sheen.addColorStop(.45,'#c3234317');
    sheen.addColorStop(.86,'#60132d54');sheen.addColorStop(1,'#f943616e');
    c.beginPath();c.ellipse(0,0,32,29,0,0,Math.PI*2);c.fillStyle=sheen;c.fill();
    ring('#ef526671',3,0,0,29,26,0,.53,2.7);
    ring('#ffc4ad',3.2,0,0,27,24,0,3.59,4.63);
    e('#ffbbaa91',-13,-15,9,4,-.44);e('#ffe1bc',5,-22,3,2,.38);
  },k);
}
function sanguine(d:Brush){
  const {t,glow,pair,e,oval,p,l,hook,fleck}=d;
  pair(s=>{
    const x=61+s*t*13,y=65-4*t;
    l('#9f2844a8',24,-21,33,10,64,x,65);
    l(rose,4,-17,28,0,54,x+5,y);
    l(wine,6,-4,41,23,76,x,y+4);
    l(wine,14,-16,9,-56+10*t*s,29);
    l(red,6,-24,12,-57+10*t*s,28);
    lobe(d,-56+10*t*s,28,.73,.45);
    lobe(d,x,y,s===1?1.24:.99,-.25,true);
    hook(red,11,-42,13,-64,9,-87,25+14*s*t);
  });
  lobe(d,-18,0,1.51,.24);
  pair(()=>{
    lobe(d,-10,46,1,-.83);
    l('#f88680',3,-23,13,-13,24,10,24,25,8);
    l(wine,5,-18,12,3,22,-3,48);
  });
  oval('#ee4855',-14,0,13+2*t,16+3*t);
  lobe(d,44+4*t,0,.99,-.27);
  pair(()=>{
    p(wine,45+4*t,16,63+4*t,6,71+4*t,14,55+4*t,20);
    e(glow,60+4*t,13,5,2.5,-.39);
  });
  for(let i=0;i<3;i++)fleck(rose,-92-t*12,-28+i*22,4+i);
}
study('tidewrack_shambler','Shore','drowned zombie','torn jaw, milky eye and a swaying wreck lantern',22,drowned);
study('blood_golem','Summon','blood golem','translucent lobes around living muscle',21,sanguine);
