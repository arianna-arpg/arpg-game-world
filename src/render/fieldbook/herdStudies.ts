import {study} from './passNine';
import type {Brush} from './portraitInk';
import {feet} from './snowfieldStudies';
import {spiral} from './dripstoneStudies';
import {claw} from './drylandStudies';
import {chain} from './omensStudies';
const grass='#789448',leaf='#aec477',chestnut='#733f30',earth='#995932',coal='#402f35',ice='#beeeff',shale='#5e6c89',night='#483144',blood='#8b354b',pearl='#e6ddb9',ochre='#cd8249';
function abbess(d:Brush){
  const {t,bone,glow,pair,oval,p,b,l,cord,hook,fleck}=d;
  pair(s=>{
    for(const i of [-1,1]){
      const x=i*55+13*t*s;
      cord(grass,6,-22,11,x-19,50,x-47,83);
      hook(leaf,6,x-47,83,x-33,108,x-9,113);
    }
    b('#8baf67',11,0,-56,74,-124,37,-87,0);
    l(leaf,4,-27,19,-69,38,-103,34);
    const x=91+t*27*s;
    cord(grass,11,19,7,35,65,x,77);
    b(leaf,x+2,82,x-10,55,34,36,65,77);
    hook('#e6eaa9',11,72,54,115,29,135,47);
    for(let i=0;i<3;i++)hook(bone,6,61+i*9,54+i*5,72+i*9,48+i*5,74+i*9,39+i*5);
  });
  oval('#8da955',-43,0,73,28);l(leaf,5,-109,0,-15,0);
  cord(grass,18,0,0,53,0);
  pair(s=>{hook(leaf,5,54,14,119,71,153,24+27*t*s);oval('#f4e3b0',-64,20,11,5)});
  p(leaf,33,-29,74,0,33,29);pair(()=>{oval('#42613b',45,22,13,10);fleck(glow,51,23,6)});
}
function great(d:Brush,mammoth:boolean){
  const {t,dark,bone,gold,at,pair,e,oval,p,b,l,cord,hook,fleck}=d;
  const col=mammoth?'#95bace':chestnut;
  feet(d,mammoth?shale:coal,60,mammoth?57:59,mammoth?25:25,17);
  cord(col,10,-66,0,-97,0,-108,24*t);oval(col,-109,t*24,10,7);
  oval(col,-17,0,77,49);
  if(mammoth){
    pair(()=>{
      for(let j=0;j<5;j++)hook(ice,13,-68+j*24,32,-73+j*24,47,-80+j*23,63+j%2*12);
    });
    for(let j=0;j<4;j++){
      const x=-69+31*j;
      p('#76a5be',x-13,0,x,-43,x+22,-52,x+31,0,x+22,52,x,43);
      p('#d0edee',x-10,0,x,-38,x+21,-48,x+9,-6,x+20,39,x,33);
    }
    at(61,0,.09*t,()=>{
      pair(()=>{oval(shale,-10,32,28,24);hook(bone,17,15,22,82,83,110,21);e(dark,20,21,6)});
      oval(col,-4,0,33,36);pair(()=>fleck('#12354c',20,18,5));
      cord('#7498ac',22,17,0,83,0,109,t*35,128,23*t);
      for(let i=0;i<4;i++)l('#456782',3,33+i*12,-9,28+i*12,8);
    });return;
  }
  for(let j=-3;j<=3;j++){
    hook(j%2?'#6a3a2a':'#4f3530',29,43,j*12,-6,16*j,-44,19*j+t*5);
    hook('#ac6642',9,24,j*11,0,16*j,-25,j*17);
  }
  at(55,0,.15*t,()=>{
    pair(()=>{hook('#b38353',27,-6,24,3,101,62,102);hook(bone,14,43,96,92,114,104,44);
      oval(earth,7,30,21,11,.58)});
    b(chestnut,-31,0,-8,-37,37,-25,65,0,37,25,-8,37);
    pair(()=>{l(coal,9,2,23,26,11);e(gold,17,18,4)});
    oval('#bd8b69',48,0,16,21);pair(()=>e(dark,55,10,6,4));
    for(let i=-1;i<=1;i++)hook(earth,15,-17,i*12,5,i*16,25,i*6);
  });
}
function rider(d:Brush,mount:boolean){
  const {t,dark,at,pair,e,oval,p,b,l,cord,hook,fleck}=d;
  if(mount){
    for(let j=-1;j<=1;j++)hook('#886181',18,-46,7*j,-109,12*j,-161,24*j+26*t);
    feet(d,night,59,46,16,25);
    b('#614057',-93,0,-66,-44,-18,-23,37,-38,69,0,37,38,-18,23,-66,44);
    p(blood,-46,-35,3,-42,4,41,-46,35);l('#cf7364',5,-36,-32,-36,32);
    oval('#352532',-14,0,25,29);
    for(let j=0;j<4;j++)hook('#bda0bb',18,46+j*9,0,16+j*8,-38,8+j*15,-48+t*11);
    at(66,0,t*.16,()=>{
      pair(()=>p(night,14,11,-15,39,-9,8));
      b('#995f77',-22,0,-1,-27,48,-12,65,0,48,12,-1,27);
      pair(()=>{fleck('#8feadd',13,15,5);e(dark,51,6,3)});
      l(night,6,27,-15,31,0,27,15);return;
    });
  }else{
    pair(s=>{
      p(night,17,0,-29,49,-117,54+t*s*27,-71,21,-142,7+s*t*18);
      l(blood,6,-21,43,-86,43+18*t*s);
      cord('#453648',21,-23,16,-1,61,43+14*s*t,57);
      p('#796276',-27,26,-11,15,20,40,-2,67,-40,58);l('#bc8486',5,-30,54,-2,60,12,45);
      oval('#604e5d',46+14*t*s,57,14);
    });
    at(47+14*t,56,-.09+.15*t,()=>{cord('#aa7652',7,-153,0,79,0);p('#b2bed1',70,-12,124,0,70,12,81,0);hook(blood,11,59,1,40,26,-38,20+t*14)});
    b('#653649',-69,0,-17,-33,22,-36,46,0,22,36,-17,33);oval(dark,27,0,22,27);
    pair(()=>{fleck('#90f2ec',36,11,5);l('#aa6679',4,12,28,-9,19,-44,10)});
  }
}
function matron(d:Brush){
  const {t,pair,oval,ring,b,hook,fleck}=d;
  pair(s=>{for(let j=0;j<7;j++)hook(j%2?'#599690':'#8bcaba',15,4,24,-67+j*16,103,-96+j*26,68+17*t*s)});
  b('#78ad9d',-42,-51,72,-47,91,0,72,47,-42,51);
  spiral(d,-15,0,pearl,.98+.07*t);
  for(const [x,y,r] of [[-16,-34,14],[-44,9,9],[17,33,12],[-41,36,6]]){
    oval('#66968b',x,y,r);ring('#285559',4,x,y,r*.56);
  }
  pair(s=>hook('#3d7a76',6,49,10,80,87,122,42+t*18*s));
  oval('#3c6c6b',56,0,33,43);pair(()=>{hook(pearl,10,81,19,108,12,101,4);fleck('#9df6ca',70,23,5)});
  ring('#9cd8b6',5,53,0,20,34,0,1.72,4.53);oval('#244f5c',76,0,10,15+5*t);
}
function drummer(d:Brush,chief:boolean){
  const {t,dark,glow,pair,oval,l,cord,hook,fleck}=d;
  const coat=chief?'#b75333':ochre;
  pair(s=>{
    for(let i=0;i<4;i++){
      const x=-56+i*25;
      cord(coat,6,x,13,x*1.48,59);hook(ochre,8,x*1.48,59,x*1.65,83,x*1.45+t*s*24,91);
    }
    const heavy=chief&&s===1,y=heavy?89:63,x=heavy?43:51+s*12*t;
    cord(coat,heavy?20:12,11,27,10,y,x,y);
    claw(d,x,y,-.17+.36*t*s,heavy?1.64:.8,heavy?'#c86d40':'#e2a461');
  });
  oval(coat,-4,0,63,48);
  for(let j=-1;j<=1;j++)l('#f1bd74',7,-24+j*26,-38,-35+j*24,0,-24+j*26,39);
  pair(()=>{cord(coat,7,42,18,64,25);fleck(dark,65,26,8)});
  for(let i=0;i<(chief?2:3);i++)fleck(glow,-30+i*25,0,8+(i===0?3*t:-3*t));
}
function chainwright(d:Brush){
  const {t,bone,at,pair,oval,p,l,cord,hook,halo}=d;
  pair(s=>{
    cord(ash,23,-8,12,-68,39+t*s*12);
    cord('#984335',27,-17,36,1,67,42+s*17*t,71);
    p('#695864',-42,34,-8,18,16,36,6,73,-41,62);
    chain(d,-40,56,7,.13*s*t);
    oval(coal,49+s*17*t,71,15,18);
    hook('#dda868',19,20,25,-49,76,-86,45);p(bone,-78,48,-91,38,-79,14);
  });
  oval('#743327',-12,0,51,39);
  for(let i=0;i<4;i++)l('#cd5637',5,-49+i*13,-21,-41+i*13,-2,-49+i*13,18);
  at(45+17*t,71,.29*t,()=>{
    cord(chestnut,12,-83,0,36,0);p('#584f54',28,-31,63,-37,78,-17,72,29,38,35,25,20);
    p('#968c88',28,-31,63,-37,78,-17,44,-9);l(ochre,5,39,-5,36,20,69,15);
  });
  at(28,0,.14*t,()=>{
    p('#8c3524',-24,0,-9,-33,24,-26,54,0,24,26,-9,33);
    pair(()=>{p(coal,-11,23,23,9,9,24);l('#ffb049',5,13,17,24,11);hook(bone,9,34,13,51,31,25,30)});
    l(ash,6,39,-9,53,0,39,9);halo('#ff5725',23,0,21);
  });
}
const ash='#503836';
function grub(d:Brush,sleep:boolean){
  const {t,dark,bone,gold,at,pair,oval,ring,p,l,cord,hook,fleck}=d;
  const coat=sleep?'#dcb370':'#d9c598';
  pair(s=>{
    for(let j=0;j<3;j++)l(ochre,6,-53+28*j,11,-78+39*j,42,-71+36*j+14*s*t,68);
    if(!sleep)at(17,29,.21*t*s,()=>{
      cord('#875434',18,-12,-8,7,38,44,32);
      p('#986738',17,22,42,12,59,26,56,50,12,53);
      for(let j=-1;j<=1;j++)hook(bone,11,47,33+14*j,81,31+19*j,90,18+j*18);
    });
  });
  oval(coat,-13,0,71,sleep?57:46);
  for(let j=0;j<4;j++)ring(sleep?'#b97e38':'#ab936e',5,-48+j*24,0,12,38,0,1.6,4.7);
  for(let i=0;i<(sleep?11:6);i++)oval(sleep?'#c98b36':'#927557',-49+16*(i%5),-23+19*Math.floor(i/5),sleep?11:8);
  oval(sleep?'#bb8345':'#a78a68',49,0,28,31);
  pair(()=>{l(dark,5,51,23,60,13);hook(bone,10,63,14,96,32,92,6)});
  if(sleep){cord(earth,10,49,2,82,0,104,28*t);fleck(gold,87,14*t,8)}
}
study('great_aurochs','Beast','charging aurochs','turned horns and shaggy hump',57,d=>great(d,false));
study('rimeclad_elder','Beast','glacial mammoth','overlapping ice plates and trunk',62,d=>great(d,true));
study('hollow_huntsman','Upright','spectral rider','trailing mantle and couched lance',23,d=>rider(d,false));
study('gloam_courser','Beast','night steed','empty saddle and streaming mane',28,d=>rider(d,true));
study('tideheart_matron','Mass','chambered shell','pulsing spiral and sea frills',40,matron);
study('drumclaw_patriarch','Arthropod','drum crab','oversize striking claw',36,d=>drummer(d,true));
study('strand_drummer','Arthropod','drummer','three pips and even claws',17,d=>drummer(d,false));
study('chainwright','Upright','demon smith','hooked horns and linked pauldrons',30,chainwright);
study('mole_cricket','Arthropod','tunnel mason','splayed digging claws',24,d=>grub(d,false));
study('sap_sleeper','Arthropod','root tapper','amber nodules and feeding tube',27,d=>grub(d,true));
study('mantis_abbess','Arthropod','scythe matron','folded forearms and signaling feelers',31,abbess);
