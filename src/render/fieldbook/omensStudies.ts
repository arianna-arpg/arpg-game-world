import {study} from './passEight';
import type {Brush} from './portraitInk';
const ink='#393044',ivory='#e2d1bc',sea='#a7d5e2',steel='#647993',carmine='#9d475c',skin='#ca888b';
export function folio(d:Brush){
  const {bone,gold,pair,p,b,l}=d;
  p('#723f37',-25,-34,27,-34,27,34,-25,34);
  pair(()=>{b(bone,-21,0,-24,26,21,34,22,5,5,-2);for(let i=-1;i<2;i++)l('#945846',2,i*10,8,i*10,23)});
  l(gold,4,-25,0,29,0);
}
export function chain(d:Brush,x:number,y:number,length:number,a:number){
  const {dark,at,ring}=d;
  at(x,y,a,()=>{for(let j=0;j<length;j++){
    const q=Math.sin(j*.68)*6;
    ring(dark,7,j*14,q,10,j%2?3:7);ring('#a69d94',3.6,j*14,q,10,j%2?3:7);
  }});
}
function lodge(d:Brush,n:number){
  const {t,bone,gold,at,pair,tint,shade,e,oval,ring,p,b,l,cord,hook,fleck,gaze,gem,halo}=d;
  const cloth=['#a46988','#6b6389','#50365f','#993f4c'][n],edge=tint(cloth,.44);
  pair(s=>{
    p(shade(cloth),36,0,-23,48,-98,37+s*t*13,-75,0);
    l(edge,4,-87,31+s*t*10,-43,36,-20,30);
    cord(cloth,28,-10,22,-6,62,42+t*s*10,58);
    oval(n?ivory:skin,46+t*s*10,58,12,10);
  });
  b(cloth,57,0,6,-58,-71,-38,-88,0,-71,38,6,58);
  pair(()=>{l(edge,4,2,41,-29,48,-66,28);l(shade(cloth),5,-23,24,-48,23,-75,6);l(edge,4,-4,55,12,68,29,67)});
  if(n===0||n===3){
    p(n? '#c17c55':'#d9a4aa',21,-24,21,25,-69,28,-80,-20);
    for(let j=-1;j<=1;j++)l(n?carmine:'#b36481',3,-22,0,-45,19*j,-64,10*j);
  }
  if(n===0){
    pair(s=>{cord('#c98697',6,-29,24,-28,102,57+s*t*10,58);fleck('#f4bbbb',-13,66,6)});
  }else if(n===1){
    at(53+t*10,62,-.35,()=>folio(d));
    at(44-t*10,-58,.32+t*.18,()=>{hook('#baa3d7',17,-7,0,-42,10,-64,-20);cord(ink,4,-16,0,42,0);l('#d7affa',4,42,0,59,9,75,-3,60,-16,46,-11)});
  }else if(n===2){
    pair(s=>{chain(d,-42,25,8,.37+.12*t*s);chain(d,45+t*s*10,59,5,.29+s*t*.19);gem(gold,94+s*t*7,87,13)});
    chain(d,-22,-39,6,1.58);
  }else{
    chain(d,40+t*10,59,3,.04);oval('#ac7045',80+t*10,60,22,18);ring(gold,5,80+t*10,60,15);halo('#d1ff70',86+t*10,60,24);
    hook(bone,14,44-t*10,-58,87,-58,97,-78);
  }
  at(19+5*t,0,.1*t,()=>{
    b(cloth,-50,-5,-13,-42,40,-32,48,0,40,32,-13,42);
    oval(ink,24,0,18,29);
    l(edge,7,23,-30,0,-20,-4,5,11,28,27,30);
    if(n===0)for(const [x,y,r] of [[22,0,8],[29,14,5],[29,-13,6]])gaze(x,y,r,'#da7493');
    else if(n===3){b('#d69a75',11,-22,44,-17,44,17,11,22);pair(()=>e(ink,24,10,4,7));gem(gold,6,0,10)}
    else{pair(()=>fleck(n===2?'#fa945e':'#d1bfff',25,11,4));if(n===2)l('#c29a93',5,37,-22,42,0,37,22)}
  });
}
function tick(d:Brush){
  const {t,pair,oval,ring,cord,hook}=d;
  pair(s=>{
    for(let i=0;i<4;i++)cord('#be8bb0',5,-51+24*i,23,-71+34*i,75+s*t*15,-57+32*i,90+s*t*10);
    hook('#d698c5',6,21,19,79,92,105,31+22*t*s);
  });
  oval('#945e92',-22,0,68,50);
  for(let i=0;i<3;i++)ring('#c98abc',5,-46+i*24,0,12,41+5*i,0,1.6,4.7);
  oval('#cf9cbd',40,0,35,32);
  pair(()=>{oval('#573b62',58,18,17);for(let i=0;i<3;i++)ring('#ffe5fb',3,58,18,5+4*i,5+4*i,t+i,0,4.75)});
}
function polyps(d:Brush){
  const {t,e,oval,ring,b,cord,hook,gaze}=d;
  const flesh='#899553';
  b(flesh,-93,0,-58,-58,54,-52,90,0,34,64,-84,50);
  for(const [x,y,r] of [[-36,-30,14],[-22,33,21],[12,-6,24],[11,-42,12],[-49,5,12]]){
    const X=x-28+t*r,Y=y*1.53;
    cord(flesh,r*1.55,x,y,X,Y);
    oval('#c6c574',X,Y,r,r*.77);e('#532e3a',X,Y,r*.67,r*.44);ring('#f5d699',3,X,Y,r*.57,r*.37);
  }
  for(const [x,y,r] of [[51,-19,9],[47,8,17],[63,24,6]])gaze(x,y,r,'#c1b64b');
  hook(flesh,12,52,36,87,57,114,30+t*19);
}
function sentinel(d:Brush){
  const {t,pair,layer,oval,hook,gaze}=d;
  pair(s=>{for(let i=0;i<4;i++)hook('#ac7c68',9,-48+i*23,36,-66+i*31,93,5+i*27,76+s*23*t)});
  oval('#76423a',7,0,26,47);
  layer('board',()=>{
    for(let i=0;i<3;i++)oval(['#86574e','#b57e69','#d3aa86'][i],-60+i*13,0,36,73-6*i);
  });
  layer('head',()=>{oval('#9c6652',51,0,43,54);gaze(58+3*t,0,36,'#c38335',true)});
}
function meridian(d:Brush){
  const {t,pair,oval,ring,hook,gaze}=d;
  pair(s=>{
    for(let i=0;i<3;i++)hook('#b0b89c',14,4,14,-51,28*i,-136,t*24*s+37*i);
    hook('#a4a478',21,43,19,71,78,107,72+t*22*s);
  });
  for(let j=0;j<5;j++){
    const x=-78+30*j,y=9*t*(2-j),r=33+16*Math.sin(j*.84);
    oval('#81967b',x,y,38,r);ring('#bdc3a2',6,x,y,26,r*.91,0,-1.26,1.26);
  }
  for(const [x,y] of [[60,-20],[71,-6],[64,10]])gaze(x,y-18*t,7,'#8aa8a1');
  hook('#d9dbb3',17,68,-18*t,96,-11*t,129,6*t);
}
function mirror(d:Brush,n:number){
  const {t,gold,at,pair,e,oval,ring,p,b,l,cord,hook}=d;
  if(!n){
    pair(s=>{
      for(let j=0;j<2;j++)hook(steel,11,-26,j*21,-77,j*42,-110,59*j+s*t*20);
      at(14,46,t*s*.38,()=>{cord(sea,14,-37,-28,1,1,27,0);hook('#e8f8ff',14,24,0,69,-1,84,24)});
    });
    oval('#afbecf',-7,0,68,42);oval('#e3edf4',18,0,43,37);
    pair(()=>l(ink,7,45,19,50,9));
  }else if(n===1){
    for(let j=-3;j<=3;j++)at(7,j*13,.29*j+t*.09,()=>{
      p(steel,13,-13,-94+6*Math.abs(j),-18,-67,9,16,13);
      p(j%2?'#acc6d5':'#cde9f3',12,-11,-90+6*Math.abs(j),-15,-58,-3,4,4);
    });
    for(let j=-1;j<=1;j++)at(33-Math.abs(j)*25,j*44,.43*j,()=>{
      p('#e4eaf3',-23,-19,7,-23,35,-8,41,0,32,13,-19,23);
      pair(()=>e(ink,0,10,9,4,.44));e(steel,21,0,9,5+2*t);
    });
  }else{
    ring('#92b7bf',4,-20,0,76);
    pair(s=>{
      b(s>0?steel:ink,-86,0,-40,79,26,48,35,-5);
      cord('#586581',21,1,21,-21*s,56,28*s+13*t,63);
    });
    at(26+13*t,62,-.2-.28*t,()=>{p(sea,0,-7,75,-7,106,0,75,8,0,8);l(gold,6,6,-16,6,16)});
    oval(ink,19,0,41,38);oval(ivory,41,0,26,29);
    p('#272539',30,-28,64,0,18,0);pair(()=>e(sea,43,13,5,8));
  }
}
function starfall(d:Brush,n:number){
  const {t,dark,bone,gold,glow,at,pair,e,oval,ring,p,b,cord,hook,fleck,gem,halo}=d;
  if(!n){
    for(let j=-4;j<=4;j++)at(12,0,.43*j,()=>hook(gold,16,-46,0,-86,0,j%2?-96:-124,0));
    pair(s=>{b('#aa5930',-96,0,-90,62,14,49,49,0);cord('#ce7d34',27,-17,16,4,54,55+t*s*13,53);oval(bone,59+t*s*13,53,12)});
    ring(gold,8,1,0,58);oval('#ce833d',17,0,39,36);oval('#60323b',36,0,18,24);
    fleck(glow,41,0,11);halo('#ffd873',41,0,27);
    fleck('#fa6c3a',76+13*t,57,21);hook(gold,16,73+13*t,49,63,28,97,17);
  }else if(n===1){
    hook('#9474a2',21,-62,0,-106,0,-148,40*t);
    pair(s=>{
      for(let j of [-1,1])cord('#b789ad',16,j*43,12,j*57,39,j*59+16*s*t*j,51);
    });
    b('#a07791',-95,0,-59,-39,-23,-20,16,-52,60,-29,77,0,60,29,16,52,-23,20,-59,39);
    for(let i=0;i<4;i++)gem('#d9c0e8',-51+25*i,0,23);
    pair(()=>p('#cc99b6',63,20,20,48,28,16));
    b('#d5abcd',34,0,60,-33,83,-26,94,-12,116,-11,116,11,94,12,83,26,60,33);
    pair(()=>{p('#835986',59,19,30,41,42,16);e(dark,74,15,5,7,.5);hook(bone,5,93,12,94,19,89,19)});oval(ink,108,0,11,13);
  }else{
    pair(s=>{cord(steel,14,-13,28,-30,59,15+s*t*24,72);oval(ink,19+s*t*24,72,22,11)});
    oval('#34374e',-9,0,64,58);ring(sea,5,-7,0,42,92,.43);
    oval(steel,34,0,42);oval('#373852',44,0,28);halo('#8fd8ff',51,0,38);fleck('#daf8ff',51,0,17);
    pair(s=>gem(sea,-36+s*12*t,84,15,.44));
  }
}
study('caul_midwife','Upright','swaddled mender','looped veins and lined apron',20,d=>lodge(d,0));
study('dream_tick','Arthropod','long feelers','twin hypnosis whorls',13,tick);
study('hex_scrivener','Upright','ink scribe','quill and open grimoire',19,d=>lodge(d,1));
study('goetic_binder','Upright','bound summoner','weighted chains',21,d=>lodge(d,2));
study('ninth_haruspex','Upright','ritual reader','smoldering censer and apron',20,d=>lodge(d,3));
study('polyp_shepherd','Mass','colony','nest of feeding tubes',24,polyps);
study('gaze_warden','Mass','living eye','layers of protective flesh',19,sentinel);
study('meridian_crawler','Beast','ringed crawler','gossamer wake',22,meridian);
study('quicksilver_shade','Spirit','liquid duelist','two mercury blades',17,d=>mirror(d,0));
study('glass_choir','Spirit','shard choir','three singing masks',21,d=>mirror(d,1));
study('the_antipode','Upright','mirror knight','bisected mask and counterturn',23,d=>mirror(d,2));
study('meteor_herald','Upright','solar prophet','meteor in the palm',21,d=>starfall(d,0));
study('perigee_hound','Beast','glass hound','spine of amethyst facets',19,d=>starfall(d,1));
study('aphelion_watcher','Construct','orbital lens','polar loop and cold light',19,d=>starfall(d,2));
