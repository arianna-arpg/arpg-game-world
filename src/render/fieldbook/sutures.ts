import {study} from './passNineteen';
import type {Brush} from './portraitInk';
import {cranium} from './bladeCourt';

const meat='#b24753',purple='#512436',gum='#e27d72',fat='#e9aa83',wine='#822f40',acid='#cddc68';
export function seam(d:Brush,x:number,y:number,a:number,n:number){
  const {dark,at,l}=d;
  at(x,y,a,()=>{
    l(wine,7,-7,1,n*7,4,n*14,0);
    for(let j=0;j<n;j++)l(dark,3.7,j*14-3,-7-j%2*4,j*14+4,11);
  });
}
function hurl(d:Brush){
  const {t,at,e,oval,b,l,cord,hook,fleck,gaze}=d;
  const x=60+12*t;
  b(meat,-86,20,-42,-51,9,-59,47,-17,33,31,-16,58,-64,57);
  for(const [u,v,r] of [[-47,-23,37],[-55,31,26],[-5,-27,32],[13,10,28]])oval(gum,u,v,r,r*.94);
  cord(wine,14,0,8,-9,70,-60,83,-97,61,-79,30);
  l(gum,4,0,6,-9,66,-58,80,-97,57,-81,28);
  seam(d,-63,-38,.48,5);
  hook(fat,11,-32,8,-10,-20,-43,-49);hook(meat,22,8,-9,42,-95,-20,-82);
  gaze(18,-44,14,wine);gaze(39,-21,9,wine);
  cord(wine,32,-9,25,21,60,x,13);l(gum,12,1,23,22,51,x,10);
  at(x,11,-.2*t,()=>{
    oval(meat,9,0,28,34);e(purple,14,1,19,24);
    for(let i=-1;i<=1;i++)l(fat,4,13+i*8,-21,12+i*8,-14);
    hook(acid,10,17,7,32,-1,57,31+11*t);
    fleck(acid,31,24,4);
  });
}
function graft(d:Brush){
  const {t,bone,at,oval,b,cord,hook,gaze}=d;
  // Two borrowed skulls face outwards, above mismatched limbs.
  cord(wine,27,-9,-6,-83,-62,-2,-87,53+14*t,-76);
  cord(meat,42,8,6,-32,75,51-14*t,76);
  for(let j=0;j<4;j++)hook(bone,14,43-14*t,57+j*12,94,49+15*j,107-j*7,27+j*22);
  for(let j=0;j<3;j++)hook(fat,6,48+14*t,-84+j*7,80,-106+j*9,88+j*6,-91+j*11);
  b(meat,-99,-7,-64,-62,5,-60,44,-40,80,26,5,55,-51,57);
  oval('#c76159',-23,-6,56,41,.32);
  oval(wine,-57,14,29,31);
  for(const [x,y,k] of [[-50,-50,.69],[2,43,1]])at(x,y,Math.sign(y)*.75,()=>cranium(d,'#e8a162',k));
  seam(d,-75,21,-.47,6);
  seam(d,7,-52,.96,4);
  at(45+5*t,-12,-.18,()=>{
    b(gum,-39,-23,0,-33,38,-26,45,8,15,47,-31,19);
    gaze(9,-7,15,wine);gaze(29,4,8,meat);gaze(-11,13,9,wine);
    hook(bone,13,17,-22,69,-35,46,-58);
    hook(meat,16,9,27,52,67,64,26+14*t);
  });
}
function film(d:Brush){
  const {t,b,l,cord,hook,gaze}=d;
  const lift=12*t;
  b('#b45b53b0',-81,-45,-43,-91,9,-70,78,-85+lift,59,-11,89,44,17,71,-61,78,-92,36);
  for(let j=0;j<6;j++){
    const x=j*26-69,y=-61+lift*Math.cos(j),u=x+Math.sin(j*3)*17;
    cord(j%2?gum:'#d28d74',10,x,y,u,-8,x+12,56+8*Math.sin(j));
  }
  for(let i=0;i<3;i++){
    const u=-66+i*38;
    l(wine,3,u,-26,u+24,1,u+35,39);l(wine,2,u+21,2,u+39,5,u+56,-5);
  }
  hook(meat,12,-78,51,-4,80,71,30);
  seam(d,-42,33,-.17,6);
  gaze(31,-15,13,wine);gaze(12,-2,8,wine);
  hook(gum,8,55,-55,77,-113,99,-72-lift);
}
function bloom(d:Brush){
  const {t,bone,at,pair,oval,b,hook}=d;
  // A five-lipped spawning sac. Its mouth opens along a crooked seam.
  for(let j=0;j<5;j++)at(0,0,j*1.257+.17,()=>{
    hook(wine,16,48,5,110,47,110,-42+14*t);
    hook(gum,5,78,14,117,30,110,-42+14*t);
    oval(meat,46+4*t,0,32,37);
    for(let i=-1;i<=1;i++)hook(fat,6,67,i*12,47,8*i,27,4*i);
  });
  oval(purple,0,0,50,43);
  pair(()=>{
    b(gum,-46,8,-29,24+8*t,-18,8+7*t,12,23+8*t,26,11+7*t,49,7,22,38,0,39,-31,39);
    for(let j=0;j<4;j++){
      const u=-30+j*17;
      hook(bone,7,u,23+7*t,u+3,13+6*t,u+7,5+5*t+j%2*5);
    }
  });
  oval('#f36868',12,0,9+4*t,6+4*t);
}
study('gutspray_hurler','Glut','gut slinger','a coiling tube and an acid drip',22,hurl);
study('flesh_amalgam','Glut','stitched giant','unequal arms between borrowed skulls',32,graft);
study('membrane','Glut','living membrane','blood vessels drawn across flexing pleats',26,film);
study('corpse_bloom','Glut','flesh nursery','five muscular pods around a spawning slit',26,bloom);
