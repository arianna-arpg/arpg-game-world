import {study} from './passEight';
import type {Brush} from './portraitInk';
import {next} from './pageForty';
import {render} from './art';
import {chain} from './omensStudies';
const rust='#985c37',pewter='#96a2aa',bronze='#ab7d40',moss='#7c8448',sage='#94a58d',wine='#783142';

function plague(d:Brush,n:number){
  const {t,dark,bone,gold,at,pair,tint,shade,e,oval,ring,p,b,l,cord,hook,fleck,halo}=d;
  if(n===1){
    pair(s=>{
      cord('#a08660',24,-40,23,4,70,36+16*t*s,65);
      for(let i=0;i<3;i++)hook(bone,7,38+16*t*s,58+8*i,65+14*t*s,64+8*i,54+17*t*s,73+7*i);
    });
    oval('#a8a664',-10,0,76,62);
    for(let i=0;i<3;i++)l('#d7c59b',10,-47+24*i,-42,-61+23*i,12,-26+23*i,50);
    for(const [x,y,r] of [[-51,-24,25],[-12,-49,28],[-28,-5,17],[2,48,13],[-66,15,12],[17,-25,11]]){
      oval('#b4be4e',x,y,r+t*2);fleck('#ecf49b',x-r*.32,y,r*.33);
    }
    oval('#91845d',48,6,32,35);pair(()=>{e(dark,52,17,7);e('#dfec8a',53,16,3)});b(wine,64,-10,89,-20,94,16,69,26);
    pair(()=>hook(bone,6,73,11,76,6,82,4));fleck('#c5c956',39,29,9);
    hook('#b4cc50',10,77,10,110,14,84,42+9*t);
    return;
  }
  const cloth=n?'#877058':moss;
  pair(s=>{
    p(cloth,27,0,-19,52,-95,44+s*t*9,-71,19,-104,11+s*t*8,-42,0);
    l(tint(cloth),5,-81,39,-31,24,0,26);cord(cloth,22,-3,32,7,63,44+s*t*11,57);
    oval('#bc9a6f',44+s*t*11,57,11);
  });
  pair(()=>{l(tint(cloth),4,-14,42,-59,31,-80,31);l(shade(cloth),4,-22,14,-65,11)});
  oval(cloth,5,0,45,41);oval(dark,29,0,19,31);
  if(n){
    chain(d,-45,-32,7,1.49);
    at(53+t*11,60,t*.26,()=>{cord(rust,8,-77,0,32,0);
      b(bronze,4,-21,39,-18,64,-36,64,36,35,18,4,22);oval('#533338',62,0,11,34);
      ring(gold,4,61,0,12,32);fleck(gold,70,9*t,10)});
    l(bone,5,24,-30,4,-24,2,15,21,32);
    hook('#d8b994',13,-29,-9,-75,-31,-111,-2+t*18);
  }else{
    b('#aa8151',17,-22,57,-18,99,0,93,20,82,25,80,11,15,22);
    pair(()=>{oval(bronze,36,18,11);e(dark,38,18,7);fleck('#dcf98a',38,17,4)});
    chain(d,44+t*11,55,4,.27);oval(bronze,87+11*t,70,16,19);
    for(let i=-1;i<2;i++)l(dark,3,80+11*t,70+i*8,93+11*t,70+i*8);
    hook('#a9cd72',13,91+11*t,70,49,105,-3,89+11*t);halo('#b3d874',87,71,31);
  }
}
// Refine the existing faction drawings in place. The earlier plates still
// render independently when selected as a comparison.
function trade(d:Brush,id:string){
  const {t,bone,gold,at,pair,oval,ring,p,l,cord,hook,fleck,gem,halo}=d;
  if(id==='astrolabe_warden'){
    pair(s=>{oval('#2b4747',-3,63,45,22);l('#79ae98',6,-32,73,9+s*t*9,75,24,73)});
  }
  if(id==='toll_bailiff'){
    p(rust,-84,-43,-27,-43,-27,43,-84,43);
    for(let j of [-1,1])cord('#bba576',6,-78,26*j,-28,26*j);
  }
  next.get(id)!.paint(d);
  switch(id){
    case 'bellows_stoker':
      pair(()=>{cord(rust,7,-74,31,-104,48);fleck(gold,-76,33,5)});
      hook('#ff702c',18,64,64,78,44,66+t*17,25);halo('#ff901d',68,54,23);break;
    case 'soot_veil':
      pair(s=>{hook('#806366',16,21,23,-32,74,-86,51+18*t*s);l('#c57255',4,-37,23,-9,34,20,28)});
      halo('#ee652a',44,0,22);break;
    case 'shrike_juggler':
      pair(s=>{p(pewter,42+s*t*9,57,53+s*t*9,43,66+s*t*9,57,53+s*t*9,71);fleck(gold,53+s*t*9,57,6);
        hook('#75afb8',6,-25,48,-51,59,-74,67+t*s*15)});break;
    case 'bauble_golem':
      for(let j=-1;j<2;j++)cord(bronze,8,-68,j*28,-91,j*29);
      l(gold,9,-89,-36,-89,36);pair(()=>fleck('#95fff3',56,16,6));gem('#6f92c9',13,20,15);break;
    case 'gnomon_lancer':
      for(let j=0;j<20;j++)at(-14,0,j*.314,()=>l(gold,3,58,0,j%5?63:71,0));
      fleck('#8effd7',-28,0,8);break;
    case 'astrolabe_warden':
      ring('#daa558',4,0,0,51);for(let i=0;i<12;i++)at(0,0,.524*i-.21*t,()=>l(gold,3,47,0,57,0));break;
    case 'ledger_arbiter':
      hook(bone,12,43-9*t,-58,25,-94,-25,-84);l('#d9b576',3,-26,-85,24,-81,43-9*t,-58);
      gem('#90dad5',-24,0,7);break;
    case 'toll_bailiff':
      pair(s=>{oval('#969696',48+8*s*t,65,17,15);for(let j=-1;j<2;j++)l('#49404a',3,48+8*s*t,65+j*7,60+8*s*t,65+j*7)});
  }
}
function graft(d:Brush,surgeon:boolean){
  const {t,dark,bone,gold,at,pair,e,oval,p,b,l,cord,hook,fleck}=d;
  pair(s=>{
    cord('#64735e',16,-35,23,-66,37+t*s*12);
    cord(sage,s>0?25:15,-2,24,0,71,45+t*s*11,59);
    oval('#bfba90',47+t*s*11,58,12,10);
  });
  b(sage,-83,0,-50,-48,-2,-57,47,-26,46,39,-33,44,-68,30);
  pair(s=>{l('#586d5c',4,27,51,32,65);l(bone,4,-15,36,-6,46);l('#526050',3,48+11*t*s,54,54+11*t*s,59)});
  if(surgeon){
    p('#b9c4a4',17,-34,17,31,-66,34,-77,-32);
    l(wine,5,-50,-16,-45,16);l(wine,5,-62,0,-32,0);
    at(45+11*t,58,t*.18,()=>{cord(rust,8,-107,0,43,0);hook(pewter,10,40,0,83,-4,75,-30);hook(wine,5,70,-17,103,21,80,29)});
    oval('#596c55',29,2,35,31);
    l(bone,9,12,-24,21,-25,17,28);fleck('#c79e54',18,2,6);l('#3a4137',5,54,-9,49,5,56,16);pair(()=>fleck('#dfffba',52,12,6));
  }else{
    oval('#808c65',20,0,33,28);b('#9faa8d',8,-29,56,-19,71,31,10,20);
    p('#5d7055',-8,-18,25,-28,11,8,16,22,-8,13);
    pair(()=>{e(dark,47,12,8,7);fleck('#cdfb93',47,12,5)});l(wine,4,56,22,45,24,35,21);
    at(46+11*t,58,-.19+t*.18,()=>{cord(rust,8,-112,0,52,0);hook('#d0d2cb',21,47,0,92,-35,35,-87);l(gold,5,37,-6,38,7)});
  }
  at(surgeon?-8:-32,-1,surgeon?.32:-.65,()=>{
    l(wine,4,0,-42,3,40);for(let i=-2;i<=2;i++)l(dark,4,-7,i*14,10,i*14+6);
  });
}
function boneborn(d:Brush,lance:boolean){
  const {c,t,dark,bone,gold,at,pair,e,oval,p,l,cord,hook}=d;
  if(lance){
    render(c,'ossein_lancer','seventh',98,t,0);
    at(-32,-34,.59,()=>{cord('#826046',19,-32,0,17,0);for(let j=-1;j<=1;j++)hook(bone,6,-25,j*5,-45,j*6,-56,12*j);l(gold,4,-18,-10,-18,10)});
    return;
  }
  pair(s=>{for(let j of [-1,1])cord('#79553b',14,36*j,12,49*j,48,41*j+s*t*12*j,61)});
  oval('#d8c896',-9,0,72,49);
  for(let j=-2;j<=2;j++)for(let i=0;i<3;i++){
    const x=-42+30*i,y=16*j;
    p(j%2?'#ede0b9':'#fff6d7',x+17,y-10,x-68+t*9,y*2,x+6,y+13);
    l('#bfb290',3,x-52,y*1.8,x+5,y+5);
  }
  oval(bone,52,0,36,29);pair(()=>e(dark,68,14,4));e('#754935',86,0,6,8);
}
function crusade(d:Brush,healer:boolean){
  const {t,dark,bone,gold,at,pair,oval,ring,p,l,cord,fleck,halo}=d;
  pair(s=>{
    cord('#4d3e44',20,-23,20,-58,29+s*t*10);
    cord(pewter,24,-13,16,-10,58,43+12*s*t,55);
    oval('#63534b',46+12*s*t,56,14);
  });
  p('#cebda5',-82,-31,-7,-54,32,-21,29,34,-52,49,-84,35);
  pair(()=>{l(bone,7,-73,29,-28,39,-11,22);oval(pewter,-11,43,23,19);l(gold,4,-19,59,1,54)});
  if(healer){
    p('#f1e6cd',-67,-54,-18,-55,-18,-6,-66,-6);l(wine,7,-42,-45,-42,-16);l(wine,7,-55,-30,-28,-30);
    at(43+12*t,55,t*.15,()=>{cord(rust,8,-113,0,42,0);ring(gold,5,54,0,17);fleck('#b9ebcd',54,0,11);halo('#7fffc3',54,0,20)});
  }else{
    oval(rust,-61,-35,31);ring(pewter,6,-61,-35,25);l('#613d31',3,-73,-52,-73,-18);
    at(36+12*t,55,-.2+t*.1,()=>{cord('#475262',26,-45,0,77,0);for(const j of [-30,57,76])l(gold,6,j,-13,j,13);oval(dark,80,0,6,15)});
  }
  oval('#777e87',23,0,38,34);oval('#404255',42,0,20,30);
  l(gold,6,39,-29,44,0,39,29);l(gold,7,-9,0,61,0);
  if(healer)pair(()=>l('#faf4dc',5,46,10,44,21));
}
study('miasma_piper','Upright','plague mask','smoking brass censer',19,d=>plague(d,0));
study('pox_bearer','Mass','pustule carrier','pox sacs and wraps',25,d=>plague(d,1));
study('bell_penitent','Upright','bell ringer','chain and swinging bell',19,d=>plague(d,2));
study('bellows_stoker','Upright','kiln tender','bellows handles and torch',18,d=>trade(d,'bellows_stoker'));
study('soot_veil','Spirit','smoke veil','ragged trailing folds',17,d=>trade(d,'soot_veil'));
study('shrike_juggler','Winged','corvid juggler','spinning steel lozenges',16,d=>trade(d,'shrike_juggler'));
study('bauble_golem','Construct','treasure chest','gilt hinges and gem fists',27,d=>trade(d,'bauble_golem'));
study('gnomon_lancer','Construct','walking sundial','graduated dial',20,d=>trade(d,'gnomon_lancer'));
study('astrolabe_warden','Construct','armillary engine','rolling celestial dial',22,d=>trade(d,'astrolabe_warden'));
study('ledger_arbiter','Upright','guild assessor','goose quill and sealed ledger',19,d=>trade(d,'ledger_arbiter'));
study('toll_bailiff','Upright','collector','strongbox and iron fists',23,d=>trade(d,'toll_bailiff'));
study('seam_ripper','Upright','patchwork reaper','stitched shoulder',19,d=>graft(d,false));
study('graft_chirurgeon','Upright','field surgeon','crooked needle and coarse apron',20,d=>graft(d,true));
study('ossein_lancer','Upright','skeletal bowman','rib arrows',16,d=>boneborn(d,true));
study('spur_harrow','Beast','burrowing harrow','fan of osseous spurs',21,d=>boneborn(d,false));
study('crusade_chirurgeon','Upright','field medic','crossed satchel and light',19,d=>crusade(d,true));
study('crusade_culverin','Upright','armored gunner','powder barrel and culverin',22,d=>crusade(d,false));
