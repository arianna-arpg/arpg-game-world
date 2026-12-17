import {study} from './passFourteen';
import type {Brush} from './portraitInk';
import {cranium,ribs,limbs} from './bladeCourt';


const claret='#693747',tooth='#d6bd99',mud='#77614b',brass='#ba844c',fog='#dffaff',mint='#93edda',plum='#735483',veil='#ae93c1',hollow='#261b34';
function devourer(d:Brush){
  const {t,bone,at,pair,e,oval,p,b,l,cord,hook,fleck}=d;
  const flesh='#a58a65';
  pair(s=>{
    const x=42+19*t*s;
    cord(mud,28,-11,23,-47,68,x,81);
    p(flesh,-41,76,-50,47,-15,34,0,66,x,62,x+11,88);
    for(let j=0;j<3;j++)hook(bone,8,-17+j*12,63,-5+j*14,86,-22+j*11,92);
    oval(flesh,x,79,21,22);
    for(let j=-1;j<=1;j++)hook(tooth,11,x+5,81+10*j,x+35,85+13*j,x+40,64+9*j);
  });
  b(mud,-119,5,-80,-59,2,-81,58,-32,62,28,-7,73,-82,56);
  ribs(d,-34,4,1.24);
  l(claret,12,-62,-49,-40,-20,-24,32,-44,55);
  pair(()=>{
    hook(tooth,16,-21,43,-69,84,-99,43);
    at(-23,48,.52,()=>cranium(d,'#9e5853',.54));
  });
  at(27+6*t,0,.075*t,()=>{
    b(flesh,-64,-25,-18,-72,38,-50,63,0,46,47,-25,58,-61,38);
    const w=33+9*t;
    p(claret,1,-4,43,-w-13,80,-w,64,0,84,w,26,w+9);
    p(hollow,16,0,44,-w,72,-w+7,56,0,69,w-6,38,w);
    pair(()=>{
      hook(bone,15,6,17,33,w+22,86,w);
      for(let j=0;j<4;j++)hook(j%2?tooth:bone,9,30+12*j,w-4*(1-j)**2,39+11*j,w-12,38+11*j,w-(j===2?29:18));
      e(hollow,3,28,16,11,.25);fleck(mint,8,26,7);
      hook(mud,13,16,45,-12,27,-27,13);
    });
    p(tooth,-42,0,-15,-14,24,0,-15,14);
    l(mud,4,-17,-29,-31,-14,-24,-6,-36,2);
  });
}
function choir(d:Brush){
  const {t,gold,at,pair,e,oval,p,b,l,hook,gem,halo}=d;
  // Three necks grow out of one robe. Stagger their breathing and singing.
  pair(s=>{
    p(plum,17,2,-17,65,-86,94+12*s*t,-49,48,-120,56,-92,19);
    hook(veil,10,-4,15,-61,45,-82,90+11*t*s);
    hook(plum,38,-27,1,-31,52,18,74);
    l('#cfc0d9',5,-38,4,-33,57,6,67);
  });
  p('#544272',-146,18*t,-52,-40,40,-22,55,11,-40,41);
  hook(veil,15,12,0,-44,-11,-119,14*t);
  for(const s of [-1,1,0]){
    const a=s===0?1:.81,q=Math.sin(1.45*t+2*s);
    at(s===0?42+6*q:6+9*q,68*s,.19*s+.06*q,()=>{
      p(veil,-68,0,-28,-36,11,-41,41,-20,45,17,2,44,-30,35);
      b(plum,-37,0,11,-49,43,-30,51,0,42,34,2,39);
      oval(hollow,14,0,29,31);
      pair(()=>{hook(fog,8,18,11,12,23,2,17);halo('#b284ff',14,14,10)});
      e('#ccb6ed',31,0,8,8+5*q);e(hollow,33,0,6,6+4*q);
      hook('#ecdbf5',6,-31,-26,21,-53,39,-15);
    },a);
  }
  gem(gold,-26,0,12);gem(fog,-26,0,7);
}
function shepherd(d:Brush){
  const {t,bone,gold,at,pair,p,b,l,cord,hook,fleck,gem,halo}=d;
  pair(s=>{
    const x=-107+10*s*t;
    p('#526459',10,1,4,44,x,66,-83,39,-140,21+9*s*t,-86,2);
    p('#c6c8b0',-22,0,-5,28,x,50,-58,18);
    l(bone,5,-21,36,x,61);
  });
  limbs(d,s=>[s<0?63-17*t:31+16*t,s<0?56:65,.16*t],s=>{
    if(s>0){
      cord('#74503d',8,-120,0,56,0);
      cord('#92623c',9,53,0,83,2,95,26,77,48,54,43,51,28);
      fleck(mint,65,23,10);halo(mint,65,23,23);l(gold,6,34,-5,38,6);
    }else{
      for(let j=-1;j<=1;j++)hook(bone,5,4,3*j,28,13*j,40,11*j-9);
      halo(mint,33,0,26);
    }
  });
  pair(()=>{
    b('#839487',-43,21,-46,65,8,68,21,39);
    l(bone,7,-33,59,-6,62,10,43);
    gem(hollow,-11,45,13);fleck(mint,-11,45,5);
  });
  at(21,0,.1*t,()=>{
    b('#e2e0c6',-103,0,-33,-45,16,-45,47,0,19,43,-39,44);
    hook('#8a997d',12,-23,26,-46,14,-75,1);
    b('#29383b',-22,0,8,-38,44,-21,48,24,7,38);
    at(20,0,0,()=>cranium(d,mint,.78));
    pair(()=>hook(bone,8,-11,29,24,45,42,15));
  });
}
function throne(d:Brush){
  const {t,bone,at,pair,oval,p,l,cord,hook,gem,halo}=d;
  const onyx='#4b3744';
  pair(s=>{
    for(let i=0;i<4;i++){
      const y=i*23+11;
      hook(tooth,20,-7,y*.55,-75,y+6,-134+i*12,y*1.26);
      l(bone,4,-27,y*.64,-111+i*7,y*1.2);
    }
    cord(onyx,22,-64,54,-1,82,26,57);
    cord(brass,8,-65,53,0,77,25,59);
    at(-5,75,.16,()=>cranium(d,mint,.63));
    const x=69+s*18*t;
    cord(bone,10,0,29,30,60);
    for(let j=-1;j<2;j+=2)cord(tooth,6,29,61+j*5,x,60+8*j);
    oval(bone,x,60,16,14);
    for(let j=-2;j<=2;j++)hook(bone,5,x+8,61+5*j,x+31,60+10*j,x+36,54+9*j);
  });
  p(onyx,-119,0,-67,-65,11,-53,35,0,11,53,-67,65);
  pair(()=>{
    l(brass,7,-101,0,-61,59,2,48);
    hook(bone,13,-7,33,-49,88,-91,52);
  });
  ribs(d,-9,5,1.18);
  at(36,0,t*.085,()=>{
    cranium(d,mint,1.24);
    pair(()=>{
      hook(tooth,15,-5,32,-54,64,-90,8);
      l(brass,6,-11,33,-34,28,-40,10);
      halo(mint,24,16,13);
    });
    gem(brass,-22,0,15);gem(mint,-22,0,9);
  });
}
function convergence(d:Brush){
  const {t,bone,at,pair,e,p,b,l,cord,hook,fleck}=d;
  const flesh='#96567f',pink='#d18cab',shadeSkin='#5c305b';
  for(let i=0;i<7;i++){
    const a=i*.78+Math.PI-.78*3,h=14*Math.sin(1.9*t+i*1.7);
    at(-10,0,a,()=>{
      const y=h+12;
      cord(shadeSkin,24,36,0,83,y-21,107,y);
      hook(flesh,25,97,y-7,137,y+35,145+h,y-11);
      l(pink,6,39,1,82,y-21,102,y,124,y+15);
      for(let j=0;j<3;j++)fleck('#e4b2c9',72+j*14,y-19+j*j*4,4-j*.55);
    });
  }
  b(shadeSkin,-95,1,-45,-78,35,-74,87,-26,74,42,22,76,-46,72);
  b(flesh,-93,2,-36,-72,17,-62,53,-4,42,57,-52,61);
  for(let i=-2;i<=2;i++){
    const y=19*i;
    hook('#b67899',13,16,y,-21,y+14,-74+8*Math.abs(i),y);
  }
  at(43,0,.12*t,()=>{
    const w=22+6*t;
    b(claret,-18,0,21,-56,55,-37,34,-11,52,34,13,51);
    p(hollow,-3,1,26,-w-11,53,-w,29,3,43,w+6,9,w-3);
    pair(s=>{
      for(let j=0;j<3;j++)hook(bone,7,11+11*j,w-7+j*3,19+10*j,8,23+9*j,w-25+j*2);
      hook(pink,17,5,37,52,57,96,32+15*t*s);
      for(const [x,y,r] of [[-1,32,10],[-14,44,7],[-20,27,5]]){e(hollow,x,y,r);fleck('#ef95e6',x+2,y,r*.57)}
    });
  });
}
study('deadwake_gravemaw','Upright','Gravemaw','buried skulls and a split bone jaw',40,devourer);
study('deadwake_hollow_choir','Upright','hollow choir','three hoods singing out of phase',30,choir);
study('deadwake_pale_shepherd','Upright','pale shepherd','long shroud and shepherd’s crook',23,shepherd);
study('deadwake_bonelord','Upright','ossuary throne','a fan of spires and skull armrests',46,throne);
study('vhal_serrat','Beast','convergence','violet mantle and curling sucker arms',42,convergence);
