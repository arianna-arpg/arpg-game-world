import {study} from './passEighteen';
import type {Brush} from './portraitInk';
import {talons} from './pitImps';

const wine='#6a2234',red='#b3343e',scarlet='#e64a37',coal='#391e30',tip='#ffc084';
function dread(d:Brush){
  const {t,bone,glow,at,pair,e,oval,p,cord,hook}=d;
  pair(s=>{
    const x=61+11*s*t;
    p(wine,3,25,-48,79,-108,83,-57,43,-119,40,-52,11);
    hook(red,13,-8,27,-55,36,-113,39);
    cord(red,26,-17,35,12,72,x,71);
    talons(d,x,71,-.25,1.17,red,bone);
    hook(bone,11,x,83,x-16,92,x-33,78);
  });
  oval(wine,-13,0,56,43);
  pair(()=>{oval(red,-6,39,28,21,.42);hook(tip,15,-5,47,-30,78,-56,61)});
  at(38+6*t,0,0,()=>{
    p(wine,-38,-27,10,-38,49,-21,58,0,49,21,10,38,-38,27);
    pair(()=>{
      hook(bone,17,2,26,15,67,66,41);
      p(red,-23,8,19,3,45,11,-7,16,-32,40);
      p(coal,7,24,18,12,41,10,28,23);e(glow,24,16,7,3,-.31);
      p(tip,37,23,44,16,53,32);
    });
    p(red,-19,0,9,-9,46,0,9,9);
  });
}
function warlord(d:Brush){
  const {t,bone,glow,at,pair,e,oval,p,b,l,cord,hook}=d;
  oval(wine,-16,0,70,57);
  pair(s=>{
    const x=47+12*t*s;
    oval(red,-31,45,42,29,.46);
    cord(red,38,-19,51,-5,74,x,79);
    talons(d,x,76,-.11,1.28,red,bone);
    for(let j=0;j<3;j++)hook(wine,19,-19-j*13,56-j*21,-48,62-j*17,-88-j*11,60-j*23);
    // Broad scimitar horns sit above the deltoids.
    hook(coal,33,30,28,-26,106,-120,61);
    hook(tip,17,-55,74,-84,79,-120,61);
    for(let j=0;j<3;j++)l('#a66452',3,1-11*j,38+j*6,12-11*j,57+j*6);
    hook('#fe7750',9,21,19,-14,30,-58,13);
  });
  at(45+5*t,0,0,()=>{
    b(wine,-47,-23,-21,-45,33,-34,61,-24,62,24,33,34,-21,45,-47,23);
    p(coal,48,-27,58,0,48,27,30,0);
    pair(()=>{
      hook(iron,15,-13,30,-46,62,-60,29);
      p(red,-35,35,-17,5,12,1,38,12,3,17);
      p(coal,27,8,40,8,26,23,3,24,15,11);
      e(glow,23,16,9,5,-.3);e(coal,26,15,2,5);
      hook(scarlet,10,37,29,15,43,-10,27);
      hook(bone,9,51,19,36,37,23,28);
      p(tip,46,6,53,9,43,14);
    });
    p(red,-36,0,-7,-10,38,0,-7,10);
    p(wine,25,0,40,-7,47,0,40,7);
  });
}
const iron='#673333';
function whelp(d:Brush){
  const {t,bone,gold,glow,pair,oval,p,b,cord,hook,fleck}=d;
  pair(s=>{
    const y=49+11*t*s;
    cord('#ae4933',17,-21,15,-58,y,-77,y-9);
    cord(scarlet,14,28,17,31,48,55,y+1);
    talons(d,57,y,-.5,.52,scarlet);
    fleck(gold,-87,y-13,5);
  });
  oval('#ca5331',-16,0,50,41);
  b('#ec713c',-23,-33,44,-52,78,-9,71,21,18,48,-27,34);
  pair(()=>{
    hook(bone,15,-6,28,-22,48,-37,62);
    fleck(coal,43,21,10);fleck(glow,45,20,6);
    p(coal,54,5,62,0,66,16);p(bone,55,6,63,10,55,17);
  });
  for(let i=0;i<3;i++)hook(iron,10,-17-12*i,2,-39-12*i,-10,-43-i*15,0);
}
function gorger(d:Brush){
  const {t,bone,at,pair,oval,b,l,cord,hook,gaze}=d;
  const meat='#cc4251',pink='#ff8674';
  pair(s=>{
    const y=s===1?71:53,x=s===1?31:62;
    cord(wine,21,-13,25,-37,y,-3,y);
    oval(meat,-10,y,21,14);
    cord(meat,11,9,18,x-32,y+16,x+8*s*t,y+3);
    gaze(x+8*s*t,y+3,s===1?15:12,wine);
  });
  b(meat,-100,-1,-69,-63,4,-53,66,-32,65,35,-25,67,-81,45);
  for(const [x,y,r] of [[-62,-9,24],[-51,20,22],[-26,-25,24],[-12,26,23],[7,-11,31]])oval(meat,x,y,r,r*.83);
  l(wine,5,-36,-49,-53,-19,-31,9,-46,48);
  for(let i=0;i<6;i++)l(coal,4,-52+6*Math.cos(i),-43+15*i,-32+8*Math.cos(i),-37+15*i);
  at(52,3,.22,()=>{
    oval('#ac293f',0,0,42,44);
    b(coal,-18,-32,35,-37,42,-4,10,41,-38,34,-17,4);
    hook(pink,16,-26,23,22,16,66,34+12*t);
    for(let j=0;j<4;j++){
      hook(bone,8,-12+j*13,-26,-14+j*14,-18,-6+j*11,-6+j*3);
      hook(tip,7,-24+j*13,27,-21+j*13,19,-18+j*14,5);
    }
  });
}
function cantor(d:Brush){
  const {t,dark,bone,gold,glow,at,pair,e,oval,ring,p,b,l,cord,hook}=d;
  const russet='#9c4631',ash='#54323b';
  pair(()=>{
    p(russet,26,0,-2,42,-77,62,-98,50,-72,41,-103,22,-80,0);
    p('#d07c3e',13,18,-79,52,-72,32,-97,24);
    l(gold,4,-58,45,-49,33,-73,16);
  });
  const x=78+11*t,y=54-19*t;
  cord(ash,15,7,28,43,53);
  l(gold,4,44,54,63,73,x,y);
  at(x,y,-.27*t,()=>{
    oval('#875037',0,0,17,21);
    for(let i=-1;i<2;i++)l(glow,3,7,i*9,-6,i*9);
    ring(gold,4,0,0,16,20);
    for(let j=1;j<4;j++)e('#ac8a77',-17-j*9,j*7+7*t,7-j);
  });
  pair(()=>{
    oval(russet,9,38,28,17,.55);
    hook(bone,17,9,34,-14,68,-48,65);
  });
  b('#d28442',-57,0,13,-46,48,-33,64,0,48,33,13,46);
  oval(ash,38,0,25,26);
  pair(()=>{hook(gold,7,13,0,14,26,46,27);e(glow,44,12,5,3,-.18)});
  e(dark,53,0,5,6+t*3);
}
function jailer(d:Brush){
  const {t,bone,glow,at,pair,oval,ring,p,b,l,cord,hook,fleck}=d;
  oval(wine,-7,0,57,33);
  pair(s=>{
    const x=49+s*t*16;
    cord(red,19,-13,20,-30,56,x,64);
    oval(red,-13,32,27,16,.57);
    talons(d,x,64,-.34,.88,red);
    for(let i=0;i<3;i++)ring('#baa08c',5,x-21-i*7,64-i,6,15);
    hook(bone,14,13,25,-48,69,-84,26);
    // Start at the moving cuff, then trail the links round to the spine.
    for(let i=0;i<=11;i++){
      const q=i/11,a=1.32+q*(Math.PI-1.32);
      const u=Math.cos(a)*102+(x-52)*(1-q)**2;
      const v=Math.sin(a)*(94-17*(1-q)**5-7*t*s*Math.sin(Math.PI*q));
      ring(i%2?'#b5a594':'#857f80',5,u,v,13,i%2?8:5,a+1.57);
    }
  });
  at(32+4*t,0,0,()=>{
    b(red,-41,-21,2,-40,41,-22,62,0,40,22,0,40,-41,21);
    pair(()=>{
      hook(coal,12,-15,14,-42,37,-58,12);
      p(wine,36,7,16,3,-21,22,-1,28,14,15);
      p(coal,34,8,14,13,7,25,29,19);fleck(glow,22,15,5);
      l(coal,4,48,0,43,12,29,23);
      hook(bone,7,41,12,50,19,51,24);
    });
    hook(scarlet,10,-14,0,7,1,34,0);
  });
}
study('dread_fiend','Legion','taloned fiend','upturned horns and long ivory fists',26,dread);
study('balor_warlord','Legion','wingless rift tyrant','great swept horns and a heavy biting jaw',53,warlord);
study('ash_whelp','Legion','cinder cub','short tusks and cooling heels',12,whelp);
study('bloodgorger','Legion','sutured flesh','uneven eyestalks and a twisting tongue',30,gorger);
study('brimstone_cantor','Legion','ashfall priest','an ochre cowl and swinging censer',21,cantor);
study('chained_tormentor','Legion','tether fiend','chained wrists and long swept horns',24,jailer);
