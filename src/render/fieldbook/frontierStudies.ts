import {study} from './passSeven';
import type {Brush} from './portraitInk';
import {sketch} from './art';
const root='#8d603b',leaf='#597531',reed='#daa55e',ember='#fd823e',coal='#482933',russet='#995039',ash='#68565e',glass='#b3e0df',silt='#94765a';
function horned(d:Brush,chase:boolean){
  const {c,t,bone,at,pair,p,l,cord,hook,gem}=d;
  const id=chase?'beastkin_chaser':'beastkin_earthshaker';
  if(chase)for(let j=-1;j<=1;j++)at(-21,-31,j*.34,()=>{
    cord(root,6,-58,0,18,0);gem(bone,-69,0,16);
  });
  sketch(c,id,t);
  pair(()=>{
    hook(bone,chase?12:19,14,26,-17,78,chase?-68:28,chase?79:91);
    l('#b65033',5,34,11,31,26);
  });
  at(41+t*11,57,.18*t,()=>{
    cord(root,9,-82,0,54,0);
    if(chase)for(let j=-1;j<=1;j++)hook(bone,7,32,0,72,31*j,96,15*j);
    else{
      p(ash,22,-23,72,-28,77,35,22,33);
      l(bone,4,39,-16,63,1,42,22,38,-12);gem(ember,49,1,9);
    }
  });
}
export function snake(d:Brush,nest:boolean,grown=false){
  const {t,dark,bone,at,pair,oval,ring,b,cord,hook,fleck,gem}=d;
  if(nest){
    ring(leaf,29,-19,1,66,51);
    ring('#92b166',18,-21,-2,62,51);
    for(let i=0;i<3;i++)oval(bone,-11-i*14,21*i-21,21,13,.2*t);
    cord(leaf,26,-28,54,74,46,39,4);
  }else{
    for(let j=-1;j<2;j++){
      hook(j?'#a1b58a':'#c8c8a2',18,13,j*8,-54,j*43+t*28,-131,54*j+12*t);
    }
    oval(leaf,0,0,61,49);
    pair(s=>at(23,45,t*.25*s,()=>{
      if(grown){
        d.b('#69864c',-58,-15,-20,-18,11,-8,17,4,-10,14,-34,8);
        d.p('#e6d4a2',-19,8,0,-9,28,-9,51,1,77,26,40,12,34,18,20,9,14,15,4,8);
        d.l('#fff3cf',4,-6,-4,22,-9,54,4,70,21);
        for(let i=0;i<3;i++)d.oval('#95ab64',-31+i*11,-2,10,9);
        return;
      }
      cord(root,8,-42,0,22,0);hook('#e3e7db',14,17,0,60,1,73,12);
    }));
  }
  at(40,0,t*.13,()=>{
    b('#85ad68',-40,0,-16,-36,53,-15,53,15,-16,36);
    pair(()=>{fleck(dark,14,13,6);hook(bone,9,36,8,56,22,61,9)});
    gem(leaf,-11,0,16);
  });
}
export function harvest(d:Brush,n:number,reedless=false){
  const {t,dark,bone,gold,at,pair,e,oval,p,l,cord,hook,fleck,halo}=d;
  if(n===2){
    pair(s=>{
      for(const j of [-1,1])hook(root,12,j*32,19,j*68,48,j*73+s*9*t,82);
    });
    oval(russet,0,0,76,67);
    for(let j=-2;j<=2;j++)oval('#dd8338',4,j*19,69-6*j*j,25,-.08*j);
    hook(leaf,14,-55,0,-91,7,-86,-41);
    pair(()=>p(coal,29,8,14,31,45,22));
    l(coal,8,50,-22,38,-11,56,0,45,9,49,24);
    halo(ember,40,0,20+t*12);
    return;
  }
  const puppet=n===1;
  pair(s=>{
    cord(root,10,-12,0,1,72,12+t*s*13,96);
    for(let j=-1;j<=1;j++)hook(reed,5,12+t*s*13,92,14+10*j,98,8+j*14,116);
    if(puppet)for(let j=0;j<3;j++){
      hook(leaf,9,-20,11*j,-76,70*j+t*23,-124+j*18,38*j+14*s*t);
    }
    else for(let j=0;j<4;j++)hook('#3e3843',22,-13,19,-37,33+j*9,-113+17*j,j*27+t*s*19);
  });
  cord(root,17,-89,0,34,0);
  for(let j=-2;j<3;j++)hook(puppet?leaf:reed,9,-8,6*j,-53,j*14,-91,26*j);
  if(!puppet){
    if(!reedless)at(58,53,-.25+t*.12,()=>{
      for(let j=-2;j<=2;j++){
        cord(reed,9,9*j,-26,9*j,33-7*j);e(dark,9*j,-25,3);
      }
      l(root,5,-24,0,23,0);
    });
    oval('#443640',13,0,44,36);oval(dark,33,0,29,27);
    hook('#b6a189',24,46,0,98,-4,79,19);pair(()=>fleck(gold,44,14,5));
  }else{
    for(let j=-2;j<3;j++)hook('#a9bc56',11,27,0,0,21*j,-48,36*j);
    oval(bone,31,0,29,23);pair(()=>e(dark,40,10,9,4,.53));
    l(root,3,12,0,31,-5,44,0);
  }
}
function caldera(d:Brush,crook:boolean){
  const {t,dark,gold,glow,at,pair,oval,ring,p,b,cord,hook,fleck,gem,halo}=d;
  pair(s=>{
    hook(crook?ash:russet,38,8,16,-44,49,-96+s*t*6,38+s*t*12);
    cord(russet,15,3,15,4,56,51+s*t*9,50);
    fleck(ember,51+s*t*9,50,9);
  });
  b(crook?coal:russet,-113,-26,-2,-49,39,-19,39,26,-27,41,-111,18);
  if(crook){
    at(32,54,t*.17,()=>{
      cord(ash,10,-119,0,37,0,72,-18,78,21,51,24);
      fleck(glow,56,18,10);halo(ember,56,16,32);
    });
    for(let j=-1;j<=1;j++)hook(root,10,-8,j*15,-48,28*j,-82,j*11);
    oval(ash,27,0,40,31);oval(dark,44,0,25,20);
    pair(()=>fleck(ember,53,9,4));
  }else{
    ring(ember,7,-26,0,28,33);
    p(glow,-7,0,-42,14,-38,-13);gem(russet,-26,0,10);
    oval(coal,35,0,30,24);
    for(let j=-2;j<=2;j++)hook(ember,11,25,8*j,11,19*j,-15-t*17,26*j);
    pair(()=>{
      fleck(glow,41,11,5);
      for(let j=0;j<4;j++)fleck(gold,-45+25*j,49+12*Math.sin(j+t),4);
    });
  }
}
function elephant(d:Brush){
  const {t,dark,bone,pair,oval,p,b,l,cord,hook,fleck}=d;
  pair(s=>{
    for(const j of [-1,1])oval('#615242',40*j-14+t*12*s,49,23,20);
    b(silt,4,16,-39,64,24,103,57,41,51,13);
    hook(bone,15,61,24,138,62,129,12);
  });
  oval('#716044',-27,0,78,61);
  for(let j=-1;j<=1;j++)p(silt,-81,j*25,-45,j*25-19,-13,j*26,-37,21*j+17);
  for(const [x,y,r] of [[-50,-35,18],[-26,-25,15],[-40,24,19],[-65,15,9]])oval(leaf,x,y,r,r*.7);
  pair(()=>{hook('#735143',18,32,39,21,84,-13,67);hook('#c19b6d',8,39,38,26,67,14,73)});
  oval(silt,44,0,45,46);pair(()=>fleck(dark,68,26,6));
  cord(silt,26,67,0,120,15*t,161,50*t+18,151,75*t+29);
  for(let i=0;i<4;i++)l('#62493a',3,86+12*i,-9+6*i*t,85+12*i,9+6*i*t);
}
function garrote(d:Brush){
  const {t,glow,oval,ring,cord,hook,fleck}=d;
  for(let j=-3;j<4;j++)hook(j%2?leaf:'#82a343',14,0,5*j,-34,28*j,-128+12*Math.abs(j),j*23+t*16);
  for(let j=-2;j<3;j++)hook(root,11,1,7*j,55,43*j,78-15*Math.abs(j),40*j+t*12);
  cord(root,8,0,0,55,-14,73,5);
  ring(reed,6,86+t*8,5,27+t*9,36-8*t);
  oval(leaf,-3,0,24);fleck(glow,1,0,10);
}
function khamsin(d:Brush,lyre:boolean){
  const {t,bone,glow,at,pair,oval,ring,p,l,cord,hook,gem}=d;
  if(lyre){
    p(silt,-97,-39,-28,-56,38,-36,41,37,-33,54,-97,33);
    for(let j=-1;j<=1;j++)gem(glass,-74,j*24,46);
    oval(ash,1,0,47,41);gem('#efffff',-23,0,24);
    pair(()=>cord(glass,10,66,71,1,68,-31,55,-43,0));
    cord('#708d91',9,53,-74,53,74);
    for(let j=-1;j<=1;j++){
      l(bone,3,-32,33*j,53,33*j);gem([ember,'#8bdcea',glow][j+1],12+21*t*j,33*j,20);
    }
  }else{
    for(let j=0;j<5;j++)at(0,0,j*1.257+.64*t,()=>{
      hook(reed,26,28,6,67,64,116,12);
      gem(glass,62,25,27,.46);
    });
    oval(reed,0,0,54);
    for(let j=0;j<3;j++)ring(bone,7,3,0,19+12*j,14+12*j,.6*t,j,j+4.8);
  }
}
study('beastkin_earthshaker','Upright','ground priest','ram horns and rune maul',24,d=>horned(d,false));
study('beastkin_chaser','Upright','tribal chaser','swept horns and throwing spears',20,d=>horned(d,true));
study('skinshed_dervish','Beast','molting dancer','pale cast skin',18,d=>snake(d,false));
study('brood_coiler','Beast','living clutch','eggs inside the coil',23,d=>snake(d,true));
study('crowfeather_piper','Upright','crow scarecrow','feather mantle and reed pipes',20,d=>harvest(d,0));
study('vine_marionette','Tree','vine puppet','straw arms and root strings',19,d=>harvest(d,1));
study('tithe_gourd','Mass','walking offering','carved gourd on vine feet',19,d=>harvest(d,2));
study('cinder_chorister','Upright','fire singer','spark wreath and brand',19,d=>caldera(d,false));
study('ember_shepherd','Upright','vent keeper','glowing slag crook',20,d=>caldera(d,true));
study('mireback_tusker','Beast','mire elephant','mossy plates and long trunk',40,elephant);
study('liana_garrote','Tree','liana snare','contracting loop',20,garrote);
study('khamsin_dervish','Spirit','whirling storm','glass fins and grit',19,d=>khamsin(d,false));
study('glasschanter','Construct','sand harp','three suspended voices',21,d=>khamsin(d,true));
