import {study} from './passSeven';
import type {Brush} from './portraitInk';

const fire='#f06a34',lava='#ffbd49',plate='#686b83',rim='#aaaec5',flesh='#b44960',scar='#75283a',rift='#8950ad',star='#eabfff',brass='#af8537',veil='#345357',mist='#a2cdc0',forge='#905039',olive='#697332',soul='#deff70';
type Rank=0|1|2; // retinue, marshal, lord
function pennant(d:Brush,col:string){
  const {t,gold,p,l,cord}=d;
  cord('#724737',7,-15,0,-83,-92);
  p(col,-49,-61,-126,-67+t*12,-112,-85,-142,-117+t*18,-80,-99);
  l(gold,4,-72,-76,-101,-84,-127,-107+t*15);
}
function pyre(d:Brush,lord:boolean){
  const {t,dark,bone,gold,glow,at,pair,oval,ring,p,b,l,cord,hook,fleck}=d;
  pair(s=>{
    if(lord)at(-1,33,.1*s*t,()=>{
      p('#923739',0,9,-44,128,-81,93,-124,82,-99,51,-138,3,-57,18);
      for(let j=0;j<4;j++)hook(fire,22,-12,14,-65,28,-142+j*25,5+j*43);
      hook(lava,10,-13,0,-68,37,-58,144);
    });
    cord('#a4422f',29,-28,30,-18,67,45+s*t*18,66);
    oval(fire,43+s*t*18,67,18);
    if(lord)hook(lava,14,43+s*t*18,67,103,114,109,70+s*t*25);
  });
  if(!lord)pennant(d,fire);
  at(51+t*16,64,-.1*t,()=>{
    cord(brass,10,-27,0,24,0);l(gold,5,8,-19,12,19);
    p(plate,12,-9,92,-12,128,7,67,13,12,9);
    hook(lava,13,14,-5,103,7,133,-15-15*t);
  });
  b('#883434',-92,0,-46,-54,36,-51,61,0,26,51,-44,51);
  pair(()=>{
    for(let j=-1;j<=1;j++)hook(fire,15,-11,20+j*12,-64,17+j*29,-107-j*10,31+j*17+t*14);
    l(lava,5,-55,25,-28,20,-21,38,2,18);
    if(lord){
      hook('#552434',24,25,19,-13,82,54,112);
      hook(lava,16,2,48,-32,68,-16,102+t*16);
      hook(gold,10,11,21,-64,55,-112,44);
    }else ring(bone,11,5,40,26,25,0,-1.45,3.8);
  });
  p(fire,0,0,12,-28,49,-31,81,0,46,31,14,26);
  pair(()=>{p(dark,34,6,60,11,38,24);fleck(glow,49,13,5)});
  hook('#962d2b',20,25,0,56,-1,72,0);
  if(lord){
    pair(()=>{hook(bone,8,57,18,82,37,91,7);hook('#b63c26',9,46,26,71,44,100,25)});
    l('#621b2a',6,63,-6,74,0,62,6);
  }
}
function chain(d:Brush,x:number,y:number,a:number,n:number){
  const {t,at,ring}=d;
  at(x,y,a,()=>{
    for(let j=0;j<n;j++)ring(j%2?rim:plate,5,j*18,6*Math.sin(j*.9+t*2),14,j%2?10:6);
  });
}
function iron(d:Brush,rank:Rank){
  const {t,bone,at,pair,oval,p,l,cord,hook,gem}=d;
  const lord=rank===2;
  pair(s=>{
    const h=lord?79:58;
    if(lord){chain(d,-26,h,-2.8+t*.16,6);chain(d,20,65,.43+s*t*.17,5)}
    cord(plate,29,-22,28,3,h,51+s*t*13,h);
    oval(rim,46+s*t*13,h,20,18);
    oval(plate,-21,h-12,32,29);
    if(rank===0)chain(d,24,h,.12+s*t*.3,5);
    if(lord)for(let i=-1;i<=1;i++)hook(rim,14,-24,60+16*i,-57,68,-76,86+23*i);
  });
  if(rank===1)pennant(d,plate);
  if(rank>0)at(42+t*12,75,.13*t,()=>{
    cord('#514049',10,-29,0,63,0);
    at(75,0,.4*t,()=>{for(let j=0;j<6;j++)at(0,0,j*1.047,()=>p(rim,14,-10,43,0,12,9));oval(plate,0,0,25)});
  });
  p(plate,-74,-38,-14,-56,40,-39,52,41,-18,52,-77,41);
  for(let i=0;i<3;i++)cord(rim,12,-51+i*22,-38,-75+i*22,0,-51+i*22,38);
  oval('#363241',34,0,41,39);
  pair(()=>{
    if(lord)for(let j=0;j<2;j++)hook(rim,18,36-j*22,26,24,59,86-j*64,60+j*37);
    else hook(bone,13,24,26,5,61,60,43);
    gem(lava,54,14,9);
  });
  p(plate,3,-21,39,-33,52,-9,78,-6,77,7,48,11,39,35,3,22);
  l(rim,4,12,0,66,0);
}
function hunger(d:Brush,lord:boolean){
  const {t,dark,bone,at,pair,oval,b,l,cord,hook}=d;
  if(!lord)pennant(d,scar);
  pair(s=>{
    const h=s>0?91:64;
    cord(s>0?flesh:scar,s>0?38:26,-39,20,-37,h,42+s*16*t,h);
    for(let j=-1;j<=1;j++)hook(bone,11,45+s*16*t,h+11*j,84,h+17*j,103+s*13*t,h+j*20-14);
    oval(flesh,47+s*16*t,h,21,24);
  });
  b(scar,-108,0,-55,-83,38,-48,77,20,9,61,-60,54);
  for(const [x,y,r] of [[-61,16,31],[-22,34,26],[-37,-38,47],[0,-20,34]])oval(flesh,x,y,r);
  l(dark,6,-65,-19,-16,6,-5,44);
  for(let i=0;i<5;i++)l(bone,3,-71+i*13,-10+i*11,-52+i*13,-25+i*11);
  if(lord)for(let i=0;i<4;i++)hook(bone,18,8+i*10,-28,11,-69,-62+i*45,-114+13*(i%2));
  at(49,5,.22,()=>{
    b(dark,-22,-38,41,-52,23,-8,50,27,-9,51,-33,6);
    for(let i=0;i<7;i++)hook(bone,8,i%2?23:-19,i*10-28,4,-26+i*10,(i%2?6:-5)+4*t,-33+i*10);
    hook('#ed807c',14,4,19,32,64,76,43+t*23);
  });
}
function gate(d:Brush,lord:boolean){
  const {t,pair,oval,ring,p,l,cord,hook,fleck,gem,halo}=d;
  if(!lord)pennant(d,rift);
  for(let j=-2;j<=2;j++)hook(rift,21,0,j*9,-93,-j*13+t*41,-115,42*j-17*t);
  pair(s=>{
    cord('#725585',19,-21,22,0,79,49,72);
    for(let j=-2;j<=2;j++)hook(star,8,59,74+j*7,81,76+j*9,98+s*t*10,67+16*j);
    oval(rift,55,76,24,18);
    p(rift,25,21,-5,22,-72,77,-7,116,26,61,-17,83,-37,76);
    l(star,5,9,24,-73,77,-11,109);
    if(lord)for(let i=-1;i<=1;i++)gem(star,22+i*59,131+13*s*t,12,.37*i+t);
  });
  oval('#39213f',6,0,57,42);
  pair(()=>{fleck(star,37,17,7);fleck(star,17,12,4)});
  if(lord){
    ring(rift,12,-25,0,94,67);ring(star,3,-25,0,87,61);
    oval(rift,91,0,34);halo(star,91,0,48+t*11);gem('#fff1ff',90,0,25);
  }else gem(star,-16,0,28);
}
function sermon(d:Brush,lord:boolean){
  const {t,dark,bone,gold,glow,pair,oval,ring,p,l,cord,hook,fleck,gem}=d;
  pair(s=>{
    p(brass,3,17,-90,103,-66,28);
    if(lord)for(let j=0;j<3;j++)hook(gold,16,0,26,-44,58,-110+j*27,83+j*22+s*15*t);
    cord('#886740',13,1,23,31,54,61,54);
    if(lord||s===1){
      l(gold,4,61,54,77,69,98,69+t*23);
      oval(brass,98,69+t*23,14);fleck(glow,102,69+t*23,7);
    }
  });
  if(!lord)pennant(d,brass);
  p('#71582f',-80,-51,27,-36,50,0,34,45,-88,58);
  for(let j=-2;j<=2;j++){
    const x=-104+14*Math.abs(j);
    if(!lord&&Math.abs(j)===2)continue;
    cord(gold,18,-9,j*14,x,j*24);oval(dark,x,j*24,10,9);fleck(lava,x,j*24,5+3*t);
  }
  oval(brass,29,0,40,37);oval(dark,49,0,27,23);
  pair(()=>{
    hook(bone,18,32,27,75,51,79,12);
    hook(gold,7,48,12,77,20,71,0);
  });
  gem(glow,31,0,13);
  if(lord)for(let j=0;j<3;j++)ring(gold,3,69,0,26+17*j+t*9,30+j*25,0,-1,1);
}
function hush(d:Brush,rank:Rank,stalker=false){
  const {t,at,pair,oval,ring,p,b,l,hook,fleck}=d;
  const lord=rank===2;
  pair(s=>{
    if(!stalker)at(-27,13,.18*s*t,()=>{
      p('#47716f',36,1,-29,lord?142:95,-51,63,-95,56,-66,3);
      hook(mist,8,23,9,-6,31,-29,lord?142:95);
      if(lord)for(let i=0;i<3;i++)hook('#6a9995',16,0,17,-55,58,-157,25+i*28);
    });
    hook(veil,24,2,16,34,76,86,47+t*13*s);
    if(stalker||rank>0)hook(mist,14,72,54+t*s*8,114,46,124+s*t*12,6);
    if(stalker)for(let i=0;i<3;i++)hook(veil,11,-6,12,-61,15*i,-118+14*i,24+t*27);
  });
  if(rank===1)pennant(d,veil);
  b('#20313b',-116,0,-51,-31,16,-40,49,0,-5,45,-51,22);
  pair(()=>{
    hook(mist,9,19,21,-27,57,-96,54+t*14);
    hook(veil,12,16,17,47,58,83,39);
  });
  if(!stalker)at(-53,0,t*.33,()=>{
    p(mist,22,-9,22,9,-4,16,-17,24,-17,-24,-4,-16);l(veil,5,-9,-19,-9,19);fleck(mist,-23,0,7);
  });
  oval('#d6d6bc',36,0,30,26);
  pair(()=>l(veil,5,37,7,47,15));
  for(let j=-1;j<=1;j++)l(veil,2,49,5*j-1,58,5*j+2);
  if(lord){
    ring(veil,4,31,0,17);
    pair(()=>hook('#8bb8b4',7,26,14,56,90,135,68+12*t));
  }
}
function anvil(d:Brush,lord:boolean){
  const {t,bone,at,pair,oval,ring,p,l,cord,hook,fleck}=d;
  if(!lord)pennant(d,forge);
  pair(s=>{
    cord(forge,34,-39,37,5,73,47+13*t*s,71);
    oval('#995430',46+13*t*s,70,24);
    ring(bone,13,3,57,32,31,.14,-1,3.4);
    if(lord){
      p(plate,-93,48,-44,49,-49,91,-101,100);
      for(let j=0;j<3;j++)l(lava,5,-86+j*13,62,-87+j*13,85);
    }
  });
  p(forge,-87,-47,33,-45,63,0,33,45,-87,47);
  for(let i=0;i<3;i++)cord(plate,18,-67+25*i,-43,-67+25*i,43);
  if(lord)pair(()=>hook(bone,24,-44,38,-100,78,-132,27));
  oval('#562e35',39,0,37,32);
  pair(()=>{hook(brass,17,26,21,-22,61,-31,13);fleck(lava,56,14,6)});
  p(plate,17,-29,58,-26,41,-8,55,0,42,9,59,27,13,30);
  if(lord)pair(()=>{
    hook('#592b2b',19,49,23,96,60,119,35);
    hook(brass,9,52,24,74,36,103,38);
    for(let i=0;i<3;i++)l(lava,3,18+i*8,21,22+i*8,10);
  });
  at(43+15*t,71,-.24*t,()=>{
    cord(forge,11,-63,0,68,0);
    p(rim,44,-36,89,-31,81,36,36,31);
    l(plate,8,61,-31,53,31);
  });
}
function levy(d:Brush,rank:Rank){
  const {t,bone,gold,at,pair,oval,ring,p,b,l,cord,hook,fleck,gem,halo}=d;
  const lord=rank===2;
  if(rank===1)pennant(d,olive);
  pair(s=>{
    cord(olive,19,-22,28,2,58,44+s*t*11,64);
    if(lord){
      for(let j=-1;j<=1;j++)hook(soul,7,38+s*t*11,66+j*6,77,66+j*13,83,53+j*22);
      chain(d,5,85,-.14+s*t*.31,5);
    }
  });
  if(!lord)at(45+t*11,68,.16*t,()=>{
    cord('#704733',9,-106,0,43,0);hook('#b4c79b',19,37,0,117,-12,90,-72);
  });
  b(olive,-89,-39,22,-41,73,-24,64,31,-42,44,-96,48);
  p('#596057',-78,-32,-16,-35,-9,34,-78,32);
  for(let j=0;j<2;j++)l(rim,6,-62+j*31,-32,-62+j*31,31);
  if(rank>0){
    cord(brass,8,-57,lord?-113:-81,-57,lord?113:81);
    for(let j=lord?-3:-2;j<=(lord?3:2);j++){
      const x=-87-12*Math.sin(t+j);
      l(gold,3,-57,j*34,x,j*34);ring(gold,5,x,j*34,10);fleck(soul,x,j*34,6);
    }
  }
  oval('#46512d',39,0,36,31);
  pair(()=>{
    if(rank>0)ring(gold,10,15,43,24,20,0,-2,3.5);
    else hook(bone,15,20,22,-26,50,-28,21);
    fleck(soul,53,14,8);
    if(lord)hook(gold,11,52,25,115,65,136,12);
  });
  if(lord){
    p('#36412f',44,-8,69,-19,88,-9,87,8,68,21,39,6);
    pair(()=>{for(let j=0;j<3;j++)hook(bone,6,55+j*11,10,63+j*11,10,67+j*11,1)});
    gem(soul,25,0,14);halo(soul,26,0,20+t*8);
  }
}
study('chain_warden','Upright','fetters','twin dragging chains',23,d=>iron(d,0));
study('hushmaiden','Winged','hushmaiden','single bell and sealed mask',21,d=>hush(d,0));
study('veil_stalker','Spirit','stalking veil','mask and ghost hands',18,d=>hush(d,0,true));
study('tithe_reaper','Upright','debt collector','iron chest and sickle',22,d=>levy(d,0));
study('marshal_surtash','Upright','brandmarshal','ember edge and rams horns',29,d=>pyre(d,false));
study('marshal_vormaul','Upright','iron marshal','articulated pauldrons',32,d=>iron(d,1));
study('marshal_morgrath','Mass','gorge marshal','sutured sacs and ripping claws',33,d=>hunger(d,false));
study('marshal_vethriss','Spirit','gate marshal','angular horns and long fingers',29,d=>gate(d,false));
study('marshal_ozrimoth','Winged','sermon marshal','triple pipes and censer',30,d=>sermon(d,false));
study('marshal_nyxara','Winged','hush marshal','masked bell bearer',27,d=>hush(d,1));
study('marshal_bhorog','Upright','siege marshal','riveted iron and mallet',32,d=>anvil(d,false));
study('marshal_molochai','Upright','tithe marshal','tally rack and reaping hook',29,d=>levy(d,1));
study('lord_surtash','Winged','pyre sovereign','furnace wings and obsidian spurs',56,d=>pyre(d,true));
study('lord_vormaul','Upright','chainfather','spiked shoulders and chain trains',60,d=>iron(d,2));
study('lord_morgrath','Mass','carrion duke','jutting bone and tearing maw',60,d=>hunger(d,true));
study('lord_vethriss','Spirit','lord of doors','horn arches and orbiting gate',53,d=>gate(d,true));
study('lord_ozrimoth','Winged','last word','broadcasting pipes and paired censers',54,d=>sermon(d,true));
study('lord_nyxara','Winged','hollow hush','bound mouth and veil pinions',50,d=>hush(d,2));
study('lord_bhorog','Construct','siegewright','back furnaces and horned helm',60,d=>anvil(d,true));
study('lord_molochai','Upright','tithe king','soul ledger and clawed hands',53,d=>levy(d,2));
