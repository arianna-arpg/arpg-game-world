import {study} from './passSeventeen';
import type {Brush} from './portraitInk';

const pearl='#e0f4ff',sky='#86d5fa',sun='#ffdc77',lilac='#c7a6ec',mint='#9be8cc',coal='#ff9055';
const iron='#545469',rim='#8a8895',bronze='#a16b40';

// Long faces, bright bevel and an offset cleavage plane like the original cutPrism.
export function prism(d:Brush,col:string,x:number,y:number,h:number,w:number,a=0){
  const {at,tint,shade,p,l}=d;
  at(x,y,a,()=>{
    p(shade(col),0,-h,w,-h*.23,w*.76,6,0,w*.84,-w,1,-w*.9,-h*.28);
    p(col,0,-h,w,-h*.23,-w*.24,-h*.12,-w*.9,-h*.28);
    p(tint(col,.65),0,-h,-w*.24,-h*.12,-w*.9,-h*.28);
    p(shade(col,.18),-w*.24,-h*.12,w,-h*.23,0,w*.84);
    l('#fffbef',2.7,-w*.74,-h*.34,0,-h*.88,-w*.13,-h*.26);
  });
}
function base(d:Brush,col:string,x:number,y:number,w:number,h:number){
  const {at,tint,shade,p,l}=d;
  at(x,y,0,()=>{
    p(shade(col),-w,-h,w,-h,w,h,w-8,h+11,8-w,h+11,-w,h);
    p(col,-w,-h,w,-h,w,h,-w,h);
    l(tint(col),4,4-w,3-h,4-w,h-3,w-3,h-3);
  });
}
function heart(d:Brush){
  const {t,oval,ring,l,halo}=d;
  oval(iron,0,23,68,45);ring(rim,7,0,22,66,41);
  for(const s of [-1,1]){
    prism(d,'#98bfdd',33*s,21,89+s*20,18,s*.38);
    prism(d,'#afcce6',s*42,39,55,18,s*.96);
  }
  halo('#99daff',0,-23,78);
  prism(d,pearl,0,13-6*t,107,32,-.06);
  ring('#bce7ff',4,0,3+t*8,73,31,.02,.13,3.06);
  for(let j=0;j<3;j++)prism(d,j===1?pearl:'#9cbcd9',j*23-23,56,32+14*(j%2),15,(j-1)*.32);
  l('#f8ffff',4,-13,-48-t*6,-8,-57-t*6);
}
function chord(d:Brush){
  const {t,oval,ring,halo}=d;
  base(d,iron,0,39,69,16);
  base(d,rim,0,22,53,12);
  for(const s of [-1,1]){
    prism(d,sky,s*43,21,94+12*s,17,.17*s);
    prism(d,sky,s*29,23,60,9,.12*s);
  }
  const y=-16+14*t;
  ring('#e0fbff',3,0,y,36,16,.12*t);
  halo(sky,0,y,39);oval('#d7faff',0,y,17);
}
function chime(d:Brush){
  const {t,bone,gold,glow,at,ring,l,fleck}=d;
  base(d,bronze,-60,0,8,68);
  base(d,'#cea263',0,-58,78,9);
  for(let j=0;j<3;j++){
    const x=36*j-31,h=[58,87,68][j];
    // Each length takes a slightly different arc. All three return
    // to vertical at both edges of the puzzle's note window.
    const a=d.phase;
    const swing=a===undefined?t*[.19,.27,.15][j]:
      (10*Math.sin(a)+(j-1)*3.4*(1-Math.cos(a))+1.5*Math.sin(2*a))/h;
    at(x,-52,swing,()=>{
      l(bone,3,0,0,0,h);
      ring(gold,4,0,1,6);
      prism(d,'#ffe59e',0,h,35+j*6,11);
      l('#fff4d0',4,-8,h-11,7,h-11);
      if(j===1){
        const x=a===undefined?0:9*Math.sin(2*a);
        const y=4+Math.sqrt(25**2-x*x);
        l(gold,3,0,4,x,y-1);fleck(glow,x,y,9);
      }
    });
  }
  base(d,iron,-56,64,19,9);
}
function lattice(d:Brush){
  const {t,gold,glow,at,l,gem}=d;
  at(0,0,.785,()=>{
    base(d,iron,0,0,54,54);
    for(const s of [-1,1]){
      l(gold,3,s*38,-41,s*38,41);l(gold,3,-41,s*38,41,s*38);
      for(const j of [-1,1])gem(sun,s*47,j*47,17,.785);
    }
    l(gold,3,-40,-40,40,40);l(gold,3,40,-40,-40,40);
    gem(sun,0,0,42+6*t,.785);gem(glow,0,0,21-6*t,-.785);
  });
}
function tempo(d:Brush){
  const {t,gold,at,e,oval,p,l,cord,fleck}=d;
  base(d,iron,0,49,63,12);
  p('#715787',-56,41,-14,-74,14,-74,56,41);
  p('#382e50',-36,36,0,-54,36,36);
  for(let j=-2;j<=2;j++)l(lilac,4,j*21,50,j*21,54+(j%2?0:4));
  const a=d.phase;
  const tilt=a===undefined?-.64*t:-.43*Math.sin(a)*(1+.25*Math.sin(a));
  // The live arm extends up to the brass axle. Leave the original
  // three signed portraits in their own coordinate frame.
  const extension=a===undefined?0:7;
  at(0,-53-extension,tilt,()=>{
    cord('#c3a2d9',6,0,0,0,83+extension);
    oval('#e7b8fa',0,78+extension,19);
    e('#fff0ff',-6,72+extension,5);
  });
  fleck(gold,0,-60,10);
}
function accord(d:Brush){
  const {t,at,oval,ring,l,hook,gem}=d;
  oval('#607572',0,26,62,40);ring('#b6c6ad',6,0,23,54,32);
  for(const s of [-1,1]){
    at(0,0,0,()=>{
      hook('#639d92',27,15,36,106,-4,27,-64);
      hook('#e9fae1',7,28,36,86,-9,29,-63);
      prism(d,mint,48,20,33,11,.48);
      const x=18-5*t;
      gem(mint,x,-7+13*s,33,1.06);l('#edffeb',3,x-4,-24+13*s,x+6,-5+13*s);
    },s,1);
  }
}
function ember(d:Brush){
  const {t,glow,oval,ring,p,fleck,halo}=d;
  p('#753c32',-68,3,73,3,59,43,26,60,-37,57,-63,35);
  oval('#3e2930',1,7,71,34);ring(bronze,8,0,7,69,33);
  halo('#ff632d',0,-13,63);
  for(const s of [-1,1]){
    prism(d,'#e36a45',s*42,3,52+7*s,17,.6*s);
    fleck(glow,s*(30+t*16),-58+21*t*s,4);
  }
  prism(d,coal,-3,4,79+7*t,23,.1);
  prism(d,'#ffcf74',-18,25,30,13,-.19);prism(d,coal,20,21,32,11,.57);
}
study('heart_crystal','Puzzle','locked heart','ice spires around a fixed voice',26,heart);
study('chord_crystal','Puzzle','tuning fork','unequal prongs and a suspended note',18,chord);
study('chime_crystal','Puzzle','hanging chime','three free crystal bells',17,chime);
study('lattice_crystal','Puzzle','linked cell','four terminals and a central toggle',16,lattice);
study('tempo_crystal','Puzzle','stone metronome','violet pendulum',16,tempo);
study('accord_crystal','Puzzle','paired voices','two mint stones in a curved cradle',17,accord);
study('ember_crystal','Puzzle','banked coals','a low brazier of orange crystal',14,ember);
