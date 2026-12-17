import {study} from './passEighteen';
import type {Brush} from './portraitInk';
import {paws} from './meadowFur';
import {fire} from './caldera';

const wine='#6b2437',coal='#36202e',flame='#ee5730',iron='#784137';
export function talons(d:Brush,x:number,y:number,a:number,k=1,col=flame,tip='#ffdcad'){
  const {at,oval,hook}=d;
  at(x,y,a,()=>{
    oval(col,0,0,24,19);
    for(let j=-1;j<=1;j++)hook(tip,10,14,11*j,33,12*j,46-6*Math.abs(j),9*j-4);
  },k);
}
function imp(d:Brush,bolt=false){
  const {t,bone,glow,at,pair,e,oval,p,b,l,cord,hook}=d;
  const skin=bolt?'#d69a26':'#df3452',hot=bolt?'#ffea65':'#ff6c64',y=26*t;
  cord(skin,6,-30,0,-73,12,-98,y,-124,y);
  p(hot,-138,y,-112,y-10,-115,y+9);
  pair(s=>{
    const x=43+16*s*t;
    cord(skin,11,13,20,-1,57,x,65);
    talons(d,x,65,-.18,.51,skin);
    at(-16,18,.17*t,()=>{
      if(bolt){
        p(skin,6,0,-6,53,-27,44,-50,101,-49,50,-63,58,-34,4);
        p(hot,-7,6,-10,44,-25,30,-48,85,-38,32,-51,45,-28,6);
      }else{
        p(wine,0,0,-17,64,-44,47,-86,64,-63,31,-85,14,-24,5);
        hook(skin,19,-1,-3,-1,56,-40,83);
        for(const j of [0,1])hook(skin,9,-10,26,-36,33,-82,17+j*43);
      }
    });
  });
  oval(skin,-13,0,54,31);
  at(29+t*5,0,0,()=>{
    b(skin,-48,0,-23,-41,28,-34,56,-11,53,15,5,38,-28,34);
    pair(()=>{
      p(skin,17,20,-3,42,-44,49,-20,21);
      if(bolt)p(glow,-18,20,-17,55,7,49,38,92,15,39,-2,42,-2,19);
      else hook(bone,13,-12,23,-18,69,26,87);
      p(coal,12,26,2,12,37,6,34,19);
      p(glow,11,19,30,10,28,18);e(milk,24,15,2.7);
      p(hot,-37,24,-13,4,27,6,9,13);
      l(coal,4,46,1,43,12,34,23);
      hook(bone,7,41,15,52,18,55,26);
    });
    p(hot,-24,0,-6,-6,34,0,-6,6);
  });
}
const milk='#fff7c7';
function hound(d:Brush){
  const {t,dark,bone,glow,at,pair,e,oval,p,b,l,hook}=d;
  const fur='#492332',mane='#a33126';
  hook(fur,21,-62,1,-121,29,-158,18*t);
  fire(d,-101,10,-.1*t,.83);
  paws(d,fur,mane,1.29,17);
  b(fur,-94,0,-51,-36,-9,-20,27,-50,58,-28,61,27,14,47,-6,24,-57,36);
  pair(()=>{
    for(let j=0;j<3;j++)fire(d,18-j*23,26-j*5,-.28+.12*j,.84-j*.11);
    p(mane,49,26,0,48,8,36,-32,43,0,12);
  });
  at(46+5*t,0,.05*t,()=>{
    b(fur,-33,0,-22,-34,21,-28,69,-14,75,0,69,14,23,30,-27,38);
    pair(()=>{
      p(mane,5,20,-43,52,-31,18,-5,7);p(coal,-8,23,-38,47,-23,23);
      hook(iron,14,-1,15,-30,27,-54,10);
      hook(flame,11,29,10,11,9,-19,27);
      e(glow,22,14,8,3,-.5);
      l(mane,6,30,18,47,12,67,9);
      for(let j=0;j<3;j++)hook(bone,6,37+10*j,16-j*2,40+9*j,22-j*3,46+8*j,26-j*3);
    });
    hook(mane,15,62,0,31,-6,1,0);oval(dark,66,0,10,12);
  });
}
function furnace(d:Brush){
  const {t,bone,glow,at,pair,e,oval,p,l,cord,hook,fleck}=d;
  oval(iron,-20,0,62,50);
  pair(s=>{
    const x=58+10*t*s;
    cord(iron,27,-17,33,5,76,x,67);
    talons(d,x,67,-.24,.9,iron,glow);
    l(flame,4,4,80,21,66,39,77);
    at(-8,29,-.55,()=>{
      p(iron,18,-20,-70,-20,-70,20,18,20);
      for(const x of [-56,-19])l('#d07842',6,x,-20,x,20);
      oval('#ae5634',-65,0,20,25);e(coal,-67,0,15,18);e(flame,-65,1,10,14);
      for(let i=1;i<=3;i++){
        const z=-65-i*16+t*5;
        e('#51404a',z,8*t*s*i,6+i*2);fleck(i===1?glow:flame,z,7*t*s*i,6-i);
      }
    });
  });
  at(42+3*t,0,0,()=>{
    p(coal,-51,0,-25,-40,25,-34,49,-17,45,17,11,40,-24,35);
    pair(()=>{
      hook(iron,16,1,24,-24,55,-35,27);
      p('#ad5030',-34,25,-15,2,26,9,2,16,15,26,-7,28);
      p(glow,11,23,3,15,32,10,24,19);
      l(flame,5,41,0,33,9,43,15,27,28);
      hook(bone,8,36,16,49,19,51,28);
    });
    l(glow,4,-24,1,-8,-4,1,1,17,0);
  });
}
function cask(d:Brush){
  const {t,glow,pair,oval,p,l,cord,hook,fleck,halo}=d;
  fire(d,-47,0,0,1);
  pair(s=>{
    hook(iron,7,29,18,88,98,77,42+22*s*t);fleck(flame,77,42+22*s*t,4);
    cord(iron,9,-23,25,-37,55,-51,63+10*s*t);
    talons(d,-49,62+10*s*t,2.4,.41,iron);
  });
  p(iron,-78,-26,-44,-40,21,-32,44,-17,44,17,21,33,-44,40,-78,26);
  for(const x of [-62,-25,13])l(coal,11,x,-32,x-6,0,x,32);
  l(flame,6,-74,-9,-46,-5,-42,6,-22,1,16,9);
  halo(flame,-33,1,45+t*11);
  oval(coal,53,0,36,28);
  pair(()=>{fleck(glow,70,12,7);hook(iron,8,53,21,55,37,40,41)});
}
function doll(d:Brush){
  const {t,bone,glow,at,pair,e,oval,p,b,l,cord,hook}=d;
  const green='#a5de4d',moss='#57722f';
  pair(s=>{
    for(const j of [-1,1]){
      const x=33*j,y=j===1?71:42,u=x+14*s*t*j;
      cord('#997753',6,x-6*j,8,x-j*9,y,u+24*j,y+11);
      oval(moss,x-j*9,y,7);talons(d,u+24*j,y+11,j===1?.31:2.9,.45,moss);
    }
    l(bone,2.6,7,13,10+s*t*13,91,17,108);
  });
  b('#93794c',-75,-28,-20,-42,42,-18,41,18,-20,40,-75,28);
  l(coal,4,-66,-12,-48,7,-6,-4);
  for(let i=0;i<4;i++)l(bone,4,-60+i*12,-10,-55+i*12,13);
  at(48,0,.16*t,()=>{
    p(moss,-33,0,-19,-39,21,-31,48,0,21,31,-19,39);
    pair(()=>{
      hook(green,7,-14,19,-24,67,-43,76);
      p(green,-28,0,-13,32,19,25,43,0);
      p(coal,10,8,-1,20,20,18);e(glow,11,15,3);
      l(bone,3,27,0,34,9,26,19);
    });
    p(moss,-22,0,4,-5,22,0,4,5);
  });
}
study('imp','Legion','rift imp','split bat wings and a narrow grin',14,d=>imp(d));
study('fulgur_imp','Legion','fulgur imp','forked yellow vanes and horn tips',15,d=>imp(d,true));
study('hellhound','Legion','hellhound','black muzzle and a running mane of fire',24,hound);
study('cinder_fiend','Legion','walking furnace','twin belching stacks and split clinker jaws',23,furnace);
study('searing_spawn','Legion','living powder keg','a hot seam through charred staves',15,cask);
study('stygian_doll','Legion','string puppet','stitched straw and a green death mask',14,doll);
