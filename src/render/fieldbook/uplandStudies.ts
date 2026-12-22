import {wingBeat} from './wingMotion';
import {cycleProgress,footfall,pulseAt,swayAt} from './livingMotion';
import {study} from './passTen';
import type {Brush} from './portraitInk';
import {unquiet} from './wyrmStudies';
import {feet,whiskers} from './snowfieldStudies';
const saddle='#824f34',coal='#3b2c31',snow='#f9f3e3',mist='#b3b3c2',fawn='#d9b585',iron='#66586a';

// Preserve the king's cloak, skull, horns and ribs. The staff sits between
// the proximal and distal finger bones, leaving a visible gap in the forearm.
function lichArms(d:Brush){
  const {t,bone,at,pair,oval,p,l,cord,hook,gem,halo}=d;
  const summon=pulseAt(d.phase,2.52,3),close=pulseAt(d.phase,3.92,6);
  const crown=pulseAt(d.phase,4.47,5),beat=d.phase??d.stride;
  pair(s=>{
    const a=t*s,cast=s>0?crown:summon;
    const x=-26-a*8+12*cast,y=75-5*a+8*cast;
    const reach=49+a*16+22*cast-12*close+8*swayAt(d.stride,s*1.35);
    const hand=(s>0?80-8*t:67-15*t)+11*cast;
    p('#dfccaa',-4,27,4,35,x+4,y-7,x+10,y,x,y+7,x-9,y-2,x-4,y-11);
    l('#fff3cf',3,-2,33,x,y-4);oval('#ead4a6',-1,34,7,6);
    oval(bone,x,y,8,6);
    at(x,y,Math.atan2(hand-y,reach-x),()=>{
      const w=Math.hypot(hand-y,reach-x);
      pair(()=>{p(bone,2,3,7,11,w*.68,7,w-2,10,w+2,2,w*.6,3,12,5)});
    });
    at(reach,hand,.18*a+.27*cast+.1*swayAt(d.stride,.4*s),()=>{
      p(bone,-5,-9,8,-12,19,-6,18,8,5,12,-5,8);
      if(s>0){
        cord('#847292',8,-131,0,48,0);
        pair(()=>hook('#e1d4b7',6,34,0,47,43,78,22));
        gem('#debbff',56,0,20+5*crown,.27*swayAt(beat,.2));halo('#a581ff',55,0,29+32*crown);
        if(crown>.01)d.fleck('#fff9ff',56,0,8*crown);
        for(let j=-1;j<=1;j++)cord(bone,4,10+j*7,-9,14+j*7,0,11+j*7,6);
      }else{
        // The wisps converge on the open palm. The fingertips fold over
        // the light before the jewel in the opposite hand answers.
        if(d.phase!==undefined)for(let i=-1;i<=1;i++){
          const u=cycleProgress(d.phase,1.06+i*.43)*2.53;
          if(u>=1)continue;
          const r=Math.sin(Math.PI*u),angle=i*1.19+1.37*(1-u);
          const px=24+64*(1-u)*Math.cos(angle),py=64*(1-u)*Math.sin(angle);
          if(r>.001){halo('#ae80ff',px,py,23*r);d.fleck('#f5edff',px,py,6*r)}
        }
        if(close>.01)halo('#d4acff',24,0,34*close);
        for(let i=-1;i<=1;i++){
          const curl=pulseAt(d.phase,3.9+i*.17,7);
          const u=34-5*Math.abs(i),v=i*(13+3*t+10*summon);
          cord(bone,4,11,i*6,u,v);
          hook(bone,5,u,v,u+17,v-2,u+23-27*curl,6+v-(9+8*i)*curl);
        }
        hook(bone,6,4,-8,14,-26,25,-23+15*close);
      }
    });
  });
}
study('barrow_lich','Upright','unquiet king','jointed ivory arms and soul crook',26,d=>unquiet(d,false,lichArms));

function rooter(d:Brush){
  const {t,bone,at,pair,e,oval,p,b,l,cord,hook,fleck}=d;
  feet(d,'#674332',49,52,18,17,false,.2);
  cord(saddle,6,-65,0,-112,0,-105,27+11*t+10*swayAt(d.phase,1),-83,16,-94,7);
  oval('#83553c',-18,0,68,49);
  pair(()=>{oval('#a17655',-40,27,32,17,-.48);hook(fawn,7,-6,29,-31,43,-60,33)});
  for(let i=-3;i<=3;i++){
    hook(i%2?coal:'#684235',21,40,i*10,-7,i*16,-69+3*i*i,i*14);
    hook('#aa7b56',7,33,i*11,5,i*14,-47+4*i*i,i*13);
  }
  const dig=pulseAt(d.phase,1.42,6)+.8*pulseAt(d.phase,2.57,6);
  at(41-5*t-13*dig,0,.2*t,()=>{
    pair(()=>{
      p('#9b6443',-9,8,-18,54,19,27);p('#754038',-6,16,-12,44,13,28);
      hook(bone,12,42,11,78,51,57,57);hook('#d1bb91',7,34,19,37,39,54,45);
    });
    b('#966b50',-27,0,-7,-36,23,-34,64,-15,64,15,23,34,-7,36);
    pair(()=>{l(coal,7,5,26,20,14);fleck('#efb967',17,21,4)});
    oval('#b37863',54+6*dig,0,13,20+4*dig);pair(()=>e(coal,58+6*dig,8,5,4));
  });
}

function huntCat(d:Brush,lion:boolean){
  const {t,gold,at,pair,tint,e,oval,p,b,l,cord,hook,fleck}=d;
  const coat=lion?'#dda050':'#bea07f',ruff=lion?'#a55327':'#e1caa0';
  at(-56,0,.35*t+.23*swayAt(d.phase??d.stride,1.14),()=>{
    if(lion){cord(coat,9,-9,0,-78,6,-84,-47,-43,-68);hook(coal,19,-44,-67,-35,-82,-11,-58)}
    else{oval(coat,-29,0,25,10);oval(coal,-50,0,12,10)}
  });
  feet(d,coat,60,lion?55:45,lion?24:21,26,true,lion ? .28 : .54);
  b(coat,-88,0,-68,-49,-16,-25,35,-45,73,0,35,45,-16,25,-68,49);
  pair(()=>{
    hook(tint(coat),12,4,12,-22,33,-64,22);
    if(!lion)for(let j=0;j<5;j++)e('#79533e',-62+16*j,j%2?22:10,6,4,-.33);
  });
  at(lion?45:55,0,.13*t,()=>{
    if(lion)for(let j=0;j<13;j++)at(-12,0,j*.38+.86,()=>{
      b(j%2?'#b86830':'#934321',12,-19,61,-24,74,7,49,9,5,19);
      hook('#d8893e',9,24,-7,47,-16,68,1);
    },1+.135*Math.cos(j*2.31)+.12*pulseAt(d.phase,j*.34,4));
    pair(()=>{
      if(lion){oval(coat,-8,32,14);e(coal,-6,32,9)}
      else{
        p(coat,-9,5,-41,50,8,33);hook(coal,12,-26,36,-40,58,-63,60+10*t+14*pulseAt(d.phase,2.46,7));
        for(let j=0;j<3;j++)hook(ruff,18,13+j*7,19,-9+j*13,54,-29+j*12,52+9*pulseAt(d.phase,1+j*.7,4));
      }
    });
    oval(coat,6,0,lion?39:31,lion?35:28);
    pair(()=>{l(coal,8,4,23,23,12);fleck(lion?gold:'#d9f39a',17,16,5);e(ruff,32,10,13,10)});
    whiskers(d,36,10,.86);p(coal,30,-7,40,0,30,7);
  });
}

function raptor(d:Brush,peak:boolean){
  const {t,dark,bone,gold,at,pair,oval,b,l,cord,hook,fleck}=d;
  const w=wingBeat(d.phase,peak?3:4,peak ? .98 : .82);
  const swing=d.phase===undefined?t:w.sweep;
  const coat=peak?'#4f4145':'#ab7544',tip=peak?'#d0b890':'#553f38',span=peak?185:151;
  for(let j=-2;j<=2;j++){
    at(-24,0,j*((peak?.14:.085)+.031*w.fan)+.09*w.bank,()=>{
      const end=peak?-122:-102;
      b(tip,1,-14,end,-11,end-9,6,-42,10,8,8);l(coat,11,-20,0,end+20,0);
    });
  }
  pair(s=>{
    at(17,12,(peak?.21:.48)+.29*swing+.072*w.bank*s,()=>{
      for(let j=0;j<6;j++){
        const x=(peak?33-j*33:-11-j*21)+(19-j*2)*w.tip+j*3*w.fold;
        const y=span-j*(peak?20:15)-(19-j*2)*w.fold;
        b(tip,21-j*10,17,x-13,y-41,x-15,y-5,x+2,y,x+25,y-55,30-j*8,0);
        hook(coat,peak?19:14,11-9*j,29,x+17,y-58,x-7,y-16);
      }
      b(coat,-48,-4,41,-24,39,77,-6+12*w.tip,span-37-12*w.fold,-16,71,-69,89,-56,29);
      for(let j=0;j<4;j++)hook(peak?'#886547':fawn,15,22-j*17,12,23-j*23,67,3-j*24,98-j*9);
      hook(peak?snow:bone,11,23,-2,58,61,-9+13*w.tip,span-32-11*w.fold);
    },1,1-(peak ? .31 : .39)*w.fold);
    if(peak){
      const x=72+(d.phase===undefined?17*t*s:6*s*w.bank-22*w.fold);
      const y=56-17*w.fold,grip=12*w.fold;
      cord(gold,13,6,11,x-27,y-4,x,y);oval('#e4af50',x,y,12,15);
      for(let j=-1;j<=1;j++)hook(bone,10,x,y+10*j,x+47,y+11+j*21,x+44-grip,y-13+j*(14-.6*grip));
    }
  });
  oval(coat,-8,0,75,peak?32:21);pair(()=>hook(tip,12,31,12,-27,34,-83,4));
  if(peak)for(let j=-2;j<=2;j++)hook(snow,16,34,9*j,-7,13*j,-56+7*w.fan,20*j+4*w.bank);
  oval(peak?'#c5af8d':'#ecd198',44,0,peak?34:25,peak?29:22);
  pair(()=>{hook(coat,11,56,10,39,23,14,8);fleck(peak?gold:dark,53,14,5)});
  hook(peak?gold:coal,peak?23:14,62,0,peak?107:84,-7,peak?102:88,13);
}

// The White Hart clings to high open ground. Its near cousin wears a
// riding cloth and living shoots sprouting from the same brow tines.
export function hart(d:Brush,green:boolean){
  const {t,bone,gold,at,pair,oval,p,b,l,cord,hook,fleck,gem,halo}=d;
  const coat=green?'#b48a57':snow,rack=green?'#91713c':'#c0a571';
  feet(d,green?'#845338':'#bea98a',59,46,12,25,false,.23);
  hook(coat,16,-53,0,-92,4,-101,16*t+11*swayAt(d.phase,1.5));
  b(coat,-86,0,-63,-39,-9,-21,53,-38,76,0,53,38,-9,21,-63,39);
  pair(()=>hook(green?bone:'#d2cabc',11,31,23,-6,14,-69,24));
  if(green){
    p('#276457',-35,-40,15,-32,14,32,-35,40,-58,0);
    pair(()=>{l(gold,5,-49,1,-31,34,11,28);hook('#aece62',12,-7,13,-21,24,-36,10)});
    oval('#614236',-8,0,24,19);
  }
  at(54-8*pulseAt(d.phase,4,3),0,.15*t,()=>{
    pair(()=>{
      oval('#c5ad89',-2,24,22,10,-.63);
      cord(rack,8,7,17,-9,47,-54,79,-115,92);
      hook(bone,8,-107,91,-133,99,-144,81);
      for(let j=0;j<4;j++){
        const x=-9-26*j,y=[46,64,79,86][j];
        hook(rack,7,x,y,x+11,81+j*10,x-12,101+j*9);
        if(!green&&d.phase!==undefined)halo('#fff4c9',x-12,101+j*9,1+14*pulseAt(d.phase,j*.84,5));
        if(green){
          const phase=d.stride??d.phase;
          const flex=10*swayAt(phase,j*.81);
          hook('#83bb54',16,x,y+9,x-27,y+17,x-27+flex,y+43);
          hook('#c1e271',13,x+2,y+21,x+23,y+21,x+27+.7*flex,y+44);
          if(phase!==undefined)halo('#cdff6c',x-12,101+j*9,2+17*pulseAt(phase,j*.81,6));
        }
      }
    });
    b(coat,-16,0,-7,-25,22,-20,54,0,22,20,-7,25);
    pair(()=>fleck(coal,15,15,5));oval(coal,45,0,5,8);
    if(green){gem('#94ef72',0,0,9);halo('#9dff4b',0,0,23+15*pulseAt(d.stride??d.phase,3.2))}
  });
}

function weaver(d:Brush){
  const {t,bone,pair,oval,l,cord,hook,fleck}=d;
  pair(s=>{
    for(let j=0;j<4;j++){
      const foot=d.stride===undefined?undefined:footfall(d.stride,s,j,.54);
      const pull=j===0?pulseAt(d.phase,s>0?1.41:3.78,5):0;
      const x=-55+37*j,y=68+12*(j%2)-23*pull;
      const k=1.42*x+10*(foot?.reach??0)-24*pull;
      const dx=foot?28*foot.reach:d.phase===undefined?17*s*t*(j%2?1:-1):-32*pull;
      cord(iron,8,x*.61,13,k,y);
      cord(mist,5,k,y,1.78*x+dx,115-19*(j%2)-21*(foot?.lift??0)-91*pull);
      fleck(bone,k,y,6);
    }
    hook(bone,10,57,14,85,19,82,4);
  });
  const tug=pulseAt(d.phase,1.41,5)-pulseAt(d.phase,3.78,5);
  const silk=d.stride===undefined&&d.phase===undefined?15:26*tug+17*swayAt(d.stride,1.48);
  l(mist,2,-62,0,-106,-21*t+28*tug,-139-10*Math.abs(tug),silk);
  oval('#918494',-30,0,51,44);pair(()=>{for(let j=0;j<3;j++)hook('#d1c9b9',8,-16-15*j,6,-23-13*j,32,-37-14*j,32-j*6)});
  oval(iron,19,0,31,33);oval('#81798c',42,0,24,25);
  pair(()=>{for(let j=0;j<3;j++)fleck('#f3deb0',59-8*j,6+6*j,6-j)});
}
function creeper(d:Brush){
  const {t,at,pair,e,b,l,cord,hook}=d;
  const col='#ede7cc';
  pair(s=>{for(const j of [-1,1]){
    const step=d.stride===undefined?undefined:footfall(d.stride,s,j===1?0:1);
    const x=j*51+21*(step?step.reach:d.phase===undefined?t*j*s:0),y=58-14*(step?.lift??0);
    cord('#dcd4bb',9,j*33,12,x-23,42,x,y);
    for(let i=-1;i<=1;i++)hook(col,5,x,y,x+7,y-2+8*i,x+20,y-2+9*i);
  }});
  at(-46,0,.55*t+.17*swayAt(d.phase??d.stride,1.26),()=>{b(col,13,-17,-77,-27,-140,12,-72,-4,12,24);hook('#d69a90',8,-5,1,-80,-12,-112,2)});
  b(col,-88,0,-34,-29,29,-19,62,-28,93,-11,93,11,62,28,29,19,-34,29);
  pair(()=>{for(let j=0;j<5;j++)l('#c2b7a3',3,-55+j*19,8,-60+j*19,19+6*pulseAt(d.phase,j*.52,4));e('#967d6d',81,7,2)});
  l('#fff8f4',6,31,-4,63,-7,72,-3);
}
study('sod_boar','Beast','rooting boar','short plough tusks and mud bristles',21,rooter);
study('steppe_harrier','Winged','steppe hunter','barred sickle tips and long rudder',18,d=>raptor(d,false));
study('dust_lion','Beast','veld lion','russet mane and tufted switch',32,d=>huntCat(d,true));
study('crag_lynx','Beast','crag hunter','brush ears and stub tail',21,d=>huntCat(d,false));
study('peak_roc','Winged','mountain roc','ivory mantle and grasping feet',57,d=>raptor(d,true));
study('white_hart','Beast','white hart','high ivory rack',27,d=>hart(d,false));
study('dripstone_weaver','Arthropod','cavern spinner','eight pale knees and silk thread',20,weaver);
study('pallid_creeper','Beast','blind pool creeper','flat head and rudder tail',14,creeper);
