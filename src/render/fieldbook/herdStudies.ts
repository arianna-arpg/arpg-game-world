import {swingTrunk} from './herdMotion';
import {study} from './passNine';
import {flagFold,footfall,pulseAt,swayAt} from './livingMotion';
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
      const step=d.stride===undefined?undefined:footfall(d.stride,s,i===1?0:1);
      const x=i*55+(step?23*step.reach:d.phase===undefined?13*t*s:0),h=19*(step?.lift??0);
      cord(grass,6,-22,11,x-19,50-h*.45,x-47,83-h);
      hook(leaf,6,x-47,83-h,x-33,108-h,x-9,113-h);
    }
    b('#8baf67',11,0,-56,74,-124,37+16*swayAt(d.phase,1.3),-87,0);
    l(leaf,4,-27,19,-69,38,-103,34);
    const fold=pulseAt(d.phase,2.4,2);
    const x=91+t*27*s-18*fold;
    cord(grass,11,19,7,35,65,x,77);
    b(leaf,x+2,82,x-10,55,34,36,65,77);
    hook('#e6eaa9',11,72-12*fold,54,115,29,135-9*fold,47-24*fold);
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
  const phase=d.stride??d.phase;
  feet(d,mammoth?shale:coal,60,mammoth?57:59,25,d.stride===undefined?17:23,false,'march');
  const swish=24*t+17*swayAt(phase,1.7);
  cord(col,10,-66,0,-97,12*swayAt(phase,.4),-108,swish);oval(col,-109,swish,10,7);
  oval(col,-17,0,77,49);
  if(mammoth){
    pair(()=>{
      for(let j=0;j<5;j++)hook(ice,13,-68+j*24,32,-73+j*24,47,-80+j*23,63+j%2*12);
    });
    for(let j=0;j<4;j++){
      const x=-69+31*j+4*swayAt(phase,(3-j)*.67);
      p('#76a5be',x-13,0,x,-43,x+22,-52,x+31,0,x+22,52,x,43);
      p('#d0edee',x-10,0,x,-38,x+21,-48,x+9,-6,x+20,39,x,33);
    }
    at(61,0,.09*t,()=>{
      pair(()=>{oval(shale,-10,32+6*pulseAt(phase,.3),28,24);hook(bone,17,15,22,82,83,110,21);e(dark,20,21,6)});
      oval(col,-4,0,33,36);pair(()=>fleck('#12354c',20,18,5));
      if(phase!==undefined)swingTrunk(d,'#7498ac','#456782',17,22,118,.1,.62,1.58);
      else{
        cord('#7498ac',22,17,0,83,0,109,t*35,128,23*t);
        for(let i=0;i<4;i++)l('#456782',3,33+i*12,-9,28+i*12,8);
      }
    });return;
  }
  for(let j=-3;j<=3;j++){
    hook(j%2?'#6a3a2a':'#4f3530',29,43,j*12,-6,16*j,-44,19*j+t*5+6*swayAt(phase,Math.abs(j)*.59));
    hook('#ac6642',9,24,j*11,0,16*j,-25,j*17);
  }
  at(55+5*pulseAt(phase,2.5),0,.15*t,()=>{
    pair(()=>{hook('#b38353',27,-6,24,3,101,62,102);hook(bone,14,43,96,92,114,104,44);
      oval(earth,7,30,21,11,.58)});
    b(chestnut,-31,0,-8,-37,37,-25,65,0,37,25,-8,37);
    pair(()=>{l(coal,9,2,23,26,11);e(gold,17,18,4)});
    oval('#bd8b69',48,0,16,21);pair(()=>e(dark,55,10,6,4+3*pulseAt(phase,2.5)));
    for(let i=-1;i<=1;i++)hook(earth,15,-17,i*12,5,i*16,25,i*6);
  });
}
function rider(d:Brush,mount:boolean){
  const {t,dark,at,pair,e,oval,p,b,l,cord,hook,fleck}=d;
  if(mount){
    const phase=d.stride??d.phase;
    for(let j=-1;j<=1;j++)hook('#886181',18,-46,7*j,-109,12*j+13*swayAt(phase,.7),-161,24*j+26*t+19*swayAt(phase,1.9+.4*j));
    feet(d,night,59,46,16,25);
    b('#614057',-93,0,-66,-44,-18,-23,37,-38,69,0,37,38,-18,23,-66,44);
    p(blood,-46,-35,3,-42,4,41,-46,35);l('#cf7364',5,-36,-32,-36,32);
    oval('#352532',-14,0,25,29);
    for(let j=0;j<4;j++)hook('#bda0bb',18,46+j*9,0,16+j*8,-38,8+j*15-8*swayAt(phase,j*.8),-48+t*11+7*swayAt(phase,(3-j)*.67));
    at(66,0,t*.16,()=>{
      pair(s=>p(night,14,11,-15+11*pulseAt(phase,s*.48,9),39,-9,8));
      b('#995f77',-22,0,-1,-27,48,-12,65,0,48,12,-1,27);
      pair(()=>{if(phase!==undefined)d.halo('#8feadd',13,15,8+16*pulseAt(phase,2));fleck('#8feadd',13,15,5);e(dark,51,6,3)});
      l(night,6,27,-15,31,0,27,15);return;
    });
  }else{
    const beat=d.phase??d.stride;
    const couch=pulseAt(d.phase,3.24,3),brace=swayAt(d.stride,.84);
    const x=47+14*t+18*couch-7*brace,y=56+10*couch-5*brace;
    pair(s=>{
      const fold=s*flagFold(d,1),edge=s*flagFold(d,.71);
      p(night,17,0,-29,49,-117,54+t*s*27+fold,-71,21+edge,-142,7+s*t*18+fold);
      l(blood,6,-21,43,-86,43+18*t*s+edge);
      const u=s>0?x-1:46-14*t-18*couch+6*brace,v=s>0?y+1:57-5*couch;
      cord('#453648',21,-23,16,-1,61,u-3,v);
      p('#796276',-27,26,-11,15,20,40,-2,67,-40,58);l('#bc8486',5,-30,54,-2,60,12,45);
      oval('#604e5d',u,v,14);
    });
    const angle=d.phase!==undefined?.48*(1-couch)-.13*couch+.07*t:-.09+.15*t-.12*brace;
    at(x,y,angle,()=>{
      cord('#aa7652',7,-153,0,79,0);p('#b2bed1',70,-12,124,0,70,12,81,0);
      hook(blood,11,59,1,40,26+flagFold(d,.48),-38,20+t*14+flagFold(d,1));
      if(couch>.01)d.halo('#90f2ec',110,0,14*couch);
    });
    at(8*couch,0,.23*swayAt(d.phase,.53)+.08*brace,()=>{
      b('#653649',-69,0,-17,-33,22,-36,46,0,22,36,-17,33);oval(dark,27,0,22,27);
      pair(()=>{
        if(beat!==undefined)d.halo('#90f2ec',36,11,9+9*couch);
        fleck('#90f2ec',36,11,5);l('#aa6679',4,12,28,-9,19,-44,10);
      });
    });
  }
}
function matron(d:Brush){
  const {t,pair,oval,ring,b,hook,fleck}=d;
  pair(s=>{
    for(let j=0;j<7;j++){
      const wave=swayAt(d.phase,1.6-.58*j+s*.56);
      hook(j%2?'#599690':'#8bcaba',15,4,24,-67+j*16,103+14*wave,-96+j*26+15*wave,68+17*t*s+18*wave);
    }
  });
  b('#78ad9d',-42,-51,72,-47,91,0,72,47,-42,51);
  // Keep the four vents fixed to the expanding shell.
  const shell=d.phase===undefined?1:.98+.07*t+.13*pulseAt(d.phase,2.75);
  d.at(-15,0,0,()=>{
    spiral(d,0,0,pearl,d.phase===undefined?.98+.07*t:1);
    for(const [x,y,r] of [[-1,-34,14],[-29,9,9],[32,33,12],[-26,36,6]]){
      const bloom=pulseAt(d.phase,Math.atan2(y,x),6);
      oval('#66968b',x,y,r);ring('#285559',4,x,y,r*.56);
      if(bloom>.01)fleck('#b4ffef',x,y,r*.6*bloom);
    }
  },shell);
  pair(s=>hook('#3d7a76',6,49,10,80,87,122,42+t*18*s+19*swayAt(d.phase,1.42*s)));
  oval('#3c6c6b',56,0,33,43);pair(()=>{hook(pearl,10,81,19,108,12,101,4);fleck('#9df6ca',70,23,5)});
  ring('#9cd8b6',5,53,0,20,34,0,1.72,4.53);oval('#244f5c',76,0,10,15+5*t);
}
function drummer(d:Brush,chief:boolean){
  const {t,dark,glow,pair,oval,l,cord,hook,fleck}=d;
  const coat=chief?'#b75333':ochre;
  pair(s=>{
    for(let i=0;i<4;i++){
      const x=-56+i*25;
      const step=d.stride!==undefined?footfall(d.stride,s,i,.46):undefined;
      const dx=step?step.reach*24:t*s*(d.phase===undefined?24:chief?4:0),lift=step?step.lift*19:0;
      const knee=x*1.48+(step?dx*.46:0);
      cord(coat,6,x,13,knee,59);hook(ochre,8,knee,59,x*1.65,83-lift,x*1.45+dx,91-lift);
    }
    const heavy=chief&&s===1;
    // Left, right, then both. Each clasp closes on the downbeat.
    const tap=chief?0:pulseAt(d.phase,s>0?1.2:2.17,23)+pulseAt(d.phase,3.7,16);
    const hit=heavy?pulseAt(d.phase,2.1,18)+.71*pulseAt(d.phase,3.34,23)+.61*pulseAt(d.stride,1,4):tap;
    const y=heavy?89-16*hit:63-11*tap,x=heavy?43+19*hit:51+s*12*t+18*tap;
    cord(coat,heavy?20:12,11,27,10,y,x,y);
    claw(d,x,y,-.17+.36*t*s-.74*hit,heavy?1.64:.8,heavy?'#c86d40':'#e2a461',false,tap);
  });
  oval(coat,-4,0,63,48);
  for(let j=-1;j<=1;j++)l('#f1bd74',7,-24+j*26,-38,-35+j*24,0,-24+j*26,39);
  pair(()=>{cord(coat,7,42,18,64,25);fleck(dark,65,26,8)});
  for(let i=0;i<(chief?2:3);i++)fleck(glow,-30+i*25,0,8+(i===0?3*t:-3*t)+(chief?5*pulseAt(d.phase,2.14+i*1.24,18):5*pulseAt(d.phase,[1.2,2.17,3.7][i],20)));
}
function chainwright(d:Brush){
  const {t,bone,at,pair,oval,p,l,cord,hook,halo}=d;
  const phase=d.phase??d.stride;
  const draw=pulseAt(d.phase,1.92,5),drop=pulseAt(d.phase,3.32,8);
  const grip=(s:number)=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const pull=s>0?17*draw-10*drop:-9*draw;
    return {x:42+(step?-step.reach*21:s*17*t)-pull,y:71+10*(step?.lift??0)+pull*.53};
  };
  pair(s=>{
    const {x,y}=grip(s);
    const foot=d.stride===undefined?undefined:footfall(d.stride,s,0);
    cord(ash,23,-8,12,-68+23*(foot?.reach??0),39+(foot?-10*foot.lift:t*s*12));
    cord('#984335',27,-17,36,1,67,x,y);
    p('#695864',-42,34,-8,18,16,36,6,73,-41,62);
    if(phase===undefined)chain(d,-40,56,7,.13*s*t);
    else{
      // The shoulder and the wrist constrain the ends. Spare chain sags between them.
      for(let i=0;i<7;i++){
        const q=i/6,u=-40+(x+40)*q;
        const v=56+(y-56)*q+Math.sin(q*Math.PI)*(18-(x-42)*.46+5*swayAt(phase,1.2+q));
        d.ring(i%2?'#776973':'#b6aaa0',5,u,v,11,i%2?4:7);
      }
    }
    oval(coal,x+7,y,15,18);
    hook('#dda868',19,20,25,-49,76,-86,45);p(bone,-78,48,-91,38,-79,14);
  });
  oval('#743327',-12,0,51,39);
  for(let i=0;i<4;i++)l('#cd5637',5,-49+i*13,-21,-41+i*13,-2,-49+i*13,18);
  const hand=grip(1);
  at(hand.x+3,hand.y,.29*t+.48*draw-.25*drop,()=>{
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
// Fixed hide landmarks in body space. Leave gaps between clutches and
// keep the large blisters clear of the head at full inflation.
const sapNodules=[
  [-64,4,7],[-51,-18,12],[-33,-32,6],[-45,13,10],[-30,28,6],
  [-18,6,13],[-8,-19,7],[8,-32,10],[13,-8,6],[6,22,9],[23,33,5],
] as const;
const cricketSpots=[[-61,-5,5],[-44,-14,8],[-40,2,4],[-17,16,7],[-7,27,4],[10,-10,6]] as const;
function grub(d:Brush,sleep:boolean){
  const {t,dark,bone,gold,at,pair,oval,ring,p,l,cord,hook,fleck}=d;
  const coat=sleep?'#dcb370':'#d9c598';
  pair(s=>{
    for(let j=0;j<3;j++){
      const step=d.stride===undefined?undefined:footfall(d.stride,s,j,.18);
      const dx=step?20*step.reach:d.phase===undefined?14*s*t:0;
      l(ochre,6,-53+28*j,11,-78+39*j+(step?.reach??0)*9,42,-71+36*j+dx,68-13*(step?.lift??0));
    }
    const rake=pulseAt(d.phase,s>0?1.45:3.35,5);
    if(!sleep)at(17+15*rake,29,.21*t*s-.45*rake+.24*s*swayAt(d.stride,.12),()=>{
      cord('#875434',18,-12,-8,7,38,44,32);
      p('#986738',17,22,42,12,59,26,56,50,12,53);
      for(let j=-1;j<=1;j++)hook(bone,11,47,33+14*j,81,31+19*j,90,18+j*18);
    });
  });
  oval(coat,-13,0,71,sleep?57:46);
  for(let j=0;j<4;j++)ring(sleep?'#b97e38':'#ab936e',5,-48+j*24,0,12,38,0,1.6,4.7);
  if(sleep){
    for(const [x,y,r] of sapNodules){
      const fill=pulseAt(d.phase??d.stride,1.5+.46*(15-x)/16,7);
      oval('#c98b36',x,y,r*(1+.34*fill));
      if(fill>0)fleck(gold,x,y,.65*r*fill);
    }
  }else{
    for(const [x,y,r] of cricketSpots)oval('#927557',x,y,r,.78*r,.014*y);
  }
  oval(sleep?'#bb8345':'#a78a68',49,0,28,31);
  pair(()=>{l(dark,5,51,23,60,13);hook(bone,10,63,14,96,32,92,6)});
  if(sleep){
    const draw=pulseAt(d.phase,.67,6),tip=104+23*draw;
    cord(earth,10,49,2,82,0,tip,28*t);
    fleck(gold,87+15*draw,14*t,8+6*draw);
  }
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
