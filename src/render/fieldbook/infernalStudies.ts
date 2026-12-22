import {wingBeat} from './wingMotion';
import {study} from './passSeven';
import {cycleProgress,footfall,golemStep,processionStep,pulseAt,swayAt,swingChain} from './livingMotion';
import type {Brush} from './portraitInk';

const fire='#f06a34',lava='#ffbd49',plate='#686b83',rim='#aaaec5',flesh='#b44960',scar='#75283a',rift='#8950ad',star='#eabfff',brass='#af8537',veil='#345357',mist='#a2cdc0',forge='#905039',olive='#697332',soul='#deff70';
type Rank=0|1|2; // retinue, marshal, lord
function pennant(d:Brush,col:string){
  const {t,gold,p,l,cord}=d;
  cord('#724737',7,-15,0,-83,-92);
  p(col,-49,-61,-126,-67+t*12,-112,-85,-142,-117+t*18,-80,-99);
  l(gold,4,-72,-76,-101,-84,-127,-107+t*15);
}
// The pole stays in its socket. Each cut in the fly trails the one before it.
function standard(d:Brush,col:string){
  const time=d.phase??d.stride;
  if(time===undefined)return pennant(d,col);
  const {cord,p,l,gold}=d,span=d.stride===undefined?13:20;
  const billow=span*swayAt(time,.76),tip=span*swayAt(time,1.58);
  cord('#724737',7,-15,0,-83,-92);
  p(col,-49,-61,-126,-67+billow,-112,-85+billow,-142,-117+tip,-80,-99);
  l(gold,4,-72,-76,-101,-84+billow*.5,-127,-107+tip*.85);
}
function pyre(d:Brush,lord:boolean){
  const {t,dark,bone,gold,glow,at,pair,oval,ring,p,b,l,cord,hook,fleck}=d;
  const phase=lord?d.phase:d.phase??d.stride,wing=wingBeat(phase,4,.43);
  const brand=lord?0:pulseAt(d.phase,2.28,5);
  if(!lord)processionStep(d,scar,49);
  const reach=(s:number)=>!lord&&d.stride!==undefined?19*golemStep(d.stride,s).swing:s*t*18;
  const flame=phase===undefined?undefined:phase*4;
  pair(s=>{
    if(lord)at(-1,33,(phase===undefined?.1*s*t:.24*wing.sweep+.045*s*wing.bank),()=>{
      p('#923739',0,9,-44,128,-81,93,-124,82,-99,51,-138,3,-57,18);
      for(let j=0;j<4;j++)hook(fire,22,-12,14,-65,28,-142+j*25+17*wing.tip,5+j*43+10*wing.fan);
      hook(lava,10,-13,0,-68,37,-58+17*wing.tip,144+9*wing.fan);
    },1-.11*wing.fold,1-.39*wing.fold);
    cord('#a4422f',29,-28,30,-18,67,45+reach(s),66);
    oval(fire,43+reach(s),67,18);
    if(lord)hook(lava,14,43+s*t*18,67,103,114,109,70+s*t*25);
  });
  if(!lord)standard(d,fire);
  at(!lord&&phase!==undefined?51+reach(1):51+t*16,64,-.1*t-.37*brand,()=>{
    cord(brass,10,-27,0,24,0);l(gold,5,8,-19,12,19);
    p(plate,12,-9,92,-12,128,7,67,13,12,9);
    hook(lava,13,14,-5,103,7,133,-15-15*t);
    if(phase!==undefined)for(let i=0;i<6;i++){
      const flare=lord?pulseAt(phase*3,.52*i,8):pulseAt(phase,d.stride===undefined?1.5+.25*i:.75*i,9);
      if(flare>.01)fleck(glow,24+17*i,-4+i,7*flare);
      if(!lord&&flare>.01){
        const x=24+17*i;
        d.halo(lava,x,0,27*flare);
        hook(lava,9*flare,x,1,x-4,-15*flare,x-17,-31*flare);
      }
    }
  });
  b('#883434',-92,0,-46,-54,36,-51,61,0,26,51,-44,51);
  pair(()=>{
    for(let j=-1;j<=1;j++)hook(fire,15,-11,20+j*12,-64,17+j*29,-107-j*10,31+j*17+t*14+12*swayAt(flame,j*.82));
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
  const phase=d.phase??d.stride;
  const brace=lord?pulseAt(d.phase,2.64,5):rank===1?pulseAt(d.phase,2.4,6):0;
  if(rank===1)processionStep(d,plate,46);
  const wrist=(s:number)=>{
    const step=rank>0&&d.stride!==undefined?golemStep(d.stride,s):undefined;
    const reach=step?step.swing*21:s*t*13;
    return {x:46+reach-12*brace,y:(lord?79:58)+9*swayAt(phase,1.37*s)+9*brace};
  };
  pair(s=>{
    const {x,y:h}=wrist(s);
    const train=(u:number,v:number,a:number,n:number,lag:number,swing:number)=>{
      if(phase===undefined)return chain(d,u,v,a,n);
      swingChain(u,v,n,18,a,phase-lag,swing,(i,X,Y,r)=>{
        d.ring(i%2?rim:plate,5,X,Y,14,i%2?10:6,r);
      });
    };
    if(lord){
      train(-26,h,-2.8+t*.16,6,1.24*s,.32);
      train(20,65,.43+s*t*.17,5,1.73*s,.35);
    }
    cord(plate,29,-22,28,3,h,x+5,h);
    oval(rim,x,h,20,18);
    const lock=rank===1?pulseAt(d.phase,1.8+.42*s,5)+.45*pulseAt(d.stride,s>0?0:Math.PI,5):0;
    oval(plate,-21,h-12+11*lock,32,29);
    if(rank===1&&phase!==undefined)at(-21,h-12+11*lock,-.39*lock,()=>{
      l(rim,5,-16,7,-4,18,13,14);
      gem(lava,0,6,5+4*lock);
    });
    if(rank===0)train(phase===undefined?24:x-19,h,.12+s*t*.3,5,.86*s,.47);
    if(lord)for(let i=-1;i<=1;i++)hook(rim,14,-24,60+16*i,-57,68,-76,86+23*i);
  });
  if(rank===1)standard(d,plate);
  const grip=wrist(1);
  if(rank>0)at(phase!==undefined?grip.x-4:42+t*12,lord?grip.y-4:phase!==undefined?grip.y:75,.13*t-.32*brace+.12*swayAt(phase,1.22),()=>{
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
  const {phase,stride}=d;
  const bite=pulseAt(phase,lord?3.8:2.48,6)+.65*pulseAt(stride,lord?1.2:1.83,4);
  if(!lord)pennant({...d,t:t+.55*swayAt(phase??stride,1.47)},scar);
  pair(s=>{
    const step=stride===undefined?undefined:footfall(stride-(lord||s>0?0:.59),s,0);
    const h=(s>0?91:64)-(step?18*step.lift:0);
    const pull=step?36*step.reach:s*16*t;
    cord(s>0?flesh:scar,s>0?38:26,-39,20,-37,h,42+pull,h);
    for(let j=-1;j<=1;j++)hook(bone,11,45+pull,h+11*j,84+(step?pull*.62:0),h+17*j,
      103+(step?pull:s*13*t),h+j*20-14+12*bite);
    oval(flesh,47+pull,h,21,24);
  });
  b(scar,-108,0,-55,-83,38,-48,77,20,9,61,-60,54);
  for(const [x,y,r] of [[-61,16,31],[-22,34,26],[-37,-38,47],[0,-20,34]])oval(flesh,x,y,r+6*pulseAt(phase,1.8+x*.03,3)+(lord?0:4*swayAt(stride,y*.04)));
  l(dark,6,-65,-19,-16,6,-5,44);
  for(let i=0;i<5;i++)l(bone,3,-71+i*13,-10+i*11,-52+i*13,-25+i*11);
  if(lord)for(let i=0;i<4;i++)hook(bone,18,8+i*10,-28,11,-69,-62+i*45,-114+13*(i%2)-14*swayAt(phase??stride,.58*i));
  at(49+12*bite,5,.22+.17*swayAt(phase??stride,.8),()=>{
    b(dark,-22,-38,41,-52,23,-8,50,27,-9,51,-33,6);
    for(let i=0;i<7;i++)hook(bone,8,i%2?23:-19,i*10-28,4,-26+i*10,(i%2?6:-5)+4*t,-33+i*10);
    hook('#ed807c',14,4,19,32,64,76+22*bite,43+t*23);
  },1+.21*bite,1+.12*bite);
}
function gate(d:Brush,lord:boolean){
  const {t,at,pair,oval,ring,p,l,cord,hook,fleck,gem,halo}=d;
  const phase=d.phase,open=pulseAt(phase,2.6,3);
  if(!lord)pennant({...d,t:t+.6*swayAt(phase,1.5)},rift);
  for(let j=-2;j<=2;j++)hook(rift,21,0,j*9,-93,-j*13+t*41,-115,42*j-17*t+24*swayAt(phase,j*.63));
  pair(s=>{
    const cast=lord?0:pulseAt(phase,2.13+.48*s,4);
    cord('#725585',19,-21,22,0,79,49+15*cast,72-13*cast);
    at(55+15*cast,76-13*cast,-.33*cast,()=>{
      for(let j=-2;j<=2;j++)hook(star,8,4,j*7-2,26,j*9,43+s*t*10,-9+(16+6*cast)*j);
      oval(rift,0,0,24,18);
    });
    p(rift,25,21,-5,22,-72,77,-7,116,26,61,-17,83,-37,76);
    l(star,5,9,24,-73,77,-11,109);
    if(lord)for(let i=-1;i<=1;i++){
      if(phase===undefined)gem(star,22+i*59,131+13*s*t,12,.37*i+t);
      else{
        // Two opposing sets of keystones describe one continuous orbit.
        const a=phase+i*Math.PI/3;
        gem(star,-20+s*119*Math.cos(a),s*(127+12*open)*Math.sin(a),12,a);
      }
    }
  });
  oval('#39213f',6,0,57,42);
  pair(()=>{fleck(star,37,17,7);fleck(star,17,12,4)});
  if(lord){
    const width=67+23*open;
    ring(rift,12,-25,0,94,width);ring(star,3,-25,0,87,width-6);
    if(phase!==undefined)for(let i=0;i<3;i++){
      const a=-phase*2+i*2*Math.PI/3;
      ring('#fff1ff',4,-25,0,94,width,0,a,a+.44);
    }
    oval(rift,91,0,34);halo(star,91,0,48+t*11+42*open);gem('#fff1ff',90,0,25+7*open);
  }else{
    if(phase!==undefined)halo(star,-16,0,18+44*open);
    gem(star,-16,0,28+7*open,.21*swayAt(phase,.48));
  }
}
function sermon(d:Brush,lord:boolean){
  const {t,dark,bone,gold,glow,pair,oval,ring,p,l,cord,hook,fleck,gem}=d;
  const wing=wingBeat(d.phase,lord?3:5,lord?.68:.24);
  pair(s=>{
    d.at(0,0,.24*wing.sweep,()=>{
      p(brass,3,17,-90,103,-66,28);
      if(lord)for(let j=0;j<3;j++)hook(gold,16,0,26,-44,58,-110+j*27+wing.tip*14,83+j*22+s*15*t+12*wing.fan);
    },1,1-.3*wing.fold);
    cord('#886740',13,1,23,31,54,61,54);
    if(lord||s===1){
      const swing=swayAt(d.phase,.9+s*.58),heat=pulseAt(d.phase,2+s*.58,3);
      d.at(61,54,.47*swing,()=>{
        l(gold,4,0,0,16,15,37,15+t*23);
        oval(brass,37,15+t*23,14);fleck(glow,41,15+t*23,7+4*heat);
        if(heat)d.halo(lava,41,15+t*23,35*heat);
      });
    }
  });
  if(!lord)d.at(0,0,.09*wing.tip,()=>pennant(d,brass));
  p('#71582f',-80,-51,27,-36,50,0,34,45,-88,58);
  for(let j=-2;j<=2;j++){
    const note=pulseAt(d.phase,(j+2)*1.13,8);
    const x=-104+14*Math.abs(j)-21*note;
    if(!lord&&Math.abs(j)===2)continue;
    cord(gold,18,-9,j*14,x,j*24);oval(dark,x,j*24,10+3*note,9);fleck(lava,x,j*24,5+3*t+4*note);
    if(note)d.halo(lava,x,j*24,31*note);
  }
  oval(brass,29,0,40,37);oval(dark,49,0,27,23);
  pair(()=>{
    hook(bone,18,32,27,75,51,79,12);
    hook(gold,7,48,12,77,20,71,0);
  });
  gem(glow,31,0,13);
  if(lord)for(let j=0;j<3;j++)ring(gold,3,69,0,26+17*j+t*9+13*pulseAt(d.phase,.8*j),30+j*25,0,-1,1);
}
function hush(d:Brush,rank:Rank,stalker=false){
  const {t,at,pair,oval,ring,p,b,l,hook,fleck}=d;
  const lord=rank===2;
  const wing=wingBeat(d.phase,lord?3:rank?6:9,lord?.78:rank?.33:.61);
  const knell=swayAt(d.phase,.8);
  pair(s=>{
    if(!stalker)at(-27,13,.18*s*t+.32*wing.sweep+.07*s*wing.bank,()=>{
      p('#47716f',36,1,-29,lord?142:95,-51,63,-95,56,-66,3);
      hook(mist,8,23,9,-6,31,-29,lord?142:95);
      if(lord)for(let i=0;i<3;i++)hook('#6a9995',16,0,17,-55,58,-157+13*wing.tip,25+i*28+(14+i*6)*wing.fan);
    },1+.08*wing.tip,1-.42*wing.fold);
    const reach=stalker?24*swayAt(d.phase,s*1.57):7*wing.tip;
    hook(veil,24,2,16,34+reach*.55,76,86+reach,47+t*13*s);
    if(stalker||rank>0)hook(mist,14,72+reach,54+t*s*8,114+reach,46,124+s*t*12+reach,6-8*knell);
    if(stalker)for(let i=0;i<3;i++)hook(veil,11,-6,12,-61,15*i-13*s*knell,-118+14*i,24+t*27+19*s*swayAt(d.phase,i*1.2));
  });
  if(rank===1)at(0,0,.12*wing.tip,()=>pennant(d,veil));
  b('#20313b',-116,0,-51,-31,16,-40,49,0,-5,45,-51,22);
  pair(()=>{
    hook(mist,9,19,21,-27,57,-96,54+t*14+16*knell);
    hook(veil,12,16,17,47,58,83,39);
  });
  if(!stalker)at(-53,0,t*.33+.31*knell,()=>{
    p(mist,22,-9,22,9,-4,16,-17,24,-17,-24,-4,-16);l(veil,5,-9,-19,-9,19);fleck(mist,-23,11*swayAt(d.phase,1.55),7);
  });
  oval('#d6d6bc',36,0,30,26);
  pair(()=>l(veil,5,37,7,47,15));
  for(let j=-1;j<=1;j++)l(veil,2,49,5*j-1,58,5*j+2);
  if(lord){
    ring(veil,4,31,0,17+9*pulseAt(d.phase,2));
    pair(()=>hook('#8bb8b4',7,26,14,56,90,135+12*wing.bank,68+12*t+18*wing.tip));
  }
}
function anvil(d:Brush,lord:boolean){
  const {t,bone,at,pair,oval,ring,p,l,cord,hook,fleck}=d;
  const {stride,phase}=d;
  const heft=lord?0:pulseAt(phase,2.45,4);
  const drive=(s:number)=>stride===undefined?13*t*s-17*s*heft:-25*s*Math.cos(stride);
  if(!lord)standard(d,forge);
  pair(s=>{
    if(stride!==undefined){
      const step=footfall(stride,s,0);
      const x=-23+39*step.reach,y=46-16*step.lift;
      cord(forge,28,-32,21,x,y);
      p(plate,x-31,y-16,x+24,y-16,x+35,y,x+21,y+15,x-31,y+15);
      l(rim,5,x+14,y-10,x+14,y+9);
    }
    cord(forge,34,-39,37,5,73,47+drive(s),71);
    oval('#995430',46+drive(s),70,24);
    ring(bone,13,3,57,32,31,.14-.28*s*heft,-1,3.4);
    if(lord){
      const exhaust=pulseAt(phase??stride,s>0?0:Math.PI,5);
      d.at(-11*exhaust,0,0,()=>{
        p(plate,-93,48,-44,49,-49,91,-101,100);
        for(let j=0;j<3;j++)l(lava,5,-86+j*13,62,-87+j*13,85);
        if(exhaust>.01){
          d.halo(lava,-87,74,50*exhaust);
          hook(lava,13,-93,73,-106,71,-98-36*exhaust,79);
        }
      });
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
  at(43+(stride===undefined&&(lord||phase===undefined)?15*t:drive(1)),71,-.24*t-.23*swayAt(stride,.85)+.69*heft,()=>{
    cord(forge,11,-63,0,68,0);
    p(rim,44,-36,89,-31,81,36,36,31);
    l(plate,8,61,-31,53,31);
  });
}
function levy(d:Brush,rank:Rank){
  const {t,bone,gold,at,pair,oval,ring,p,b,l,cord,hook,fleck,gem,halo}=d;
  const lord=rank===2,time=d.phase??d.stride;
  const collect=pulseAt(d.phase,lord?4.55:2.37,5);
  const wrist=(s:number)=>44+(d.stride===undefined?s*t*11+collect*(lord?19:-12):golemStep(d.stride,s).swing*21);
  processionStep(d,'#46512d',48);
  if(rank===1)standard(d,olive);
  pair(s=>{
    const x=wrist(s);
    cord(olive,19,-22,28,2,58,x,64);
    if(lord){
      for(let j=-1;j<=1;j++){
        const curl=pulseAt(d.phase,4.56+.21*j,8);
        hook(soul,7,x-6,66+j*6,time===undefined?77:x+33,66+j*13,
          time===undefined?83:x+39-19*curl,53+j*22+curl*(9-j*11));
      }
      if(time===undefined)chain(d,5,85,-.14+s*t*.31,5);
      else swingChain(x-10,71,5,18,2.14,time-1.18*s,.42,(i,u,v,a)=>{
        ring(i%2?rim:plate,5,u,v,14,i%2?10:6,a);
      });
    }
  });
  if(!lord)at(wrist(1)+1,68,.16*t+.55*collect+.19*swayAt(d.stride,1.14),()=>{
    cord('#704733',9,-106,0,43,0);hook('#b4c79b',19,37,0,117,-12,90,-72);
    if(time!==undefined){
      const u=cycleProgress(time,1.1),v=1-u;
      const x=v*v*37+2*v*u*117+u*u*90,y=-24*u*v-72*u*u;
      const glint=Math.sin(Math.PI*u)**4;
      if(glint>.01){halo(soul,x,y,23*glint);fleck(bone,x,y,6*glint)}
    }
  });
  b(olive,-89,-39,22,-41,73,-24,64,31,-42,44,-96,48);
  p('#596057',-78,-32,-16,-35,-9,34,-78,32);
  for(let j=0;j<2;j++)l(rim,6,-62+j*31,-32,-62+j*31,31);
  if(rank===0&&time!==undefined){
    // The lid opens just far enough to expose a line of captive light.
    const gap=11*pulseAt(d.phase,2.85,5)+3*pulseAt(d.stride,1.4,3);
    l('#292f35',gap+4,-46,-27,-46,27);
    l(soul,gap,-46,-26,-46,26);
    halo(soul,-46,0,4*gap);
  }
  if(rank>0){
    cord(brass,8,-57,lord?-113:-81,-57,lord?113:81);
    const count=lord?3:2;
    for(let j=-count;j<=count;j++){
      const delay=.95+.49*(j+count);
      const paid=pulseAt(d.phase,delay,15);
      const angle=.33*swayAt(time,delay);
      const reach=31+14*paid+4*swayAt(d.stride,delay);
      const x=time===undefined?-87-12*Math.sin(t+j):-57-reach*Math.cos(angle);
      const y=j*34+reach*Math.sin(angle);
      l(gold,3,-57,j*34,x,y);ring(gold,5,x,y,10);fleck(soul,x,y,6+3*paid);
      if(paid>.01)halo(soul,x,y,32*paid);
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
    gem(soul,25,0,14+5*collect);halo(soul,26,0,20+t*8+38*collect);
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
