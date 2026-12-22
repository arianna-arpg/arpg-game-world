import {mix} from '../vis/color';
import {wingBeat} from './wingMotion';
import {cycleProgress,footfall,pulseAt,swayAt} from './livingMotion';
import {study} from './passNine';
import type {Brush} from './portraitInk';
import {covey,feet,whiskers} from './snowfieldStudies';
const sand='#c69f61',rust='#ae583d',coal='#523734',dune='#a38361',hide='#795040',milk='#f2ebd9',slate='#615769';
function chorister(d:Brush){
  const {t,dark,bone,gold,glow,at,pair,oval,p,l,cord,hook,fleck,phase,stride}=d;
  const beat=stride??phase,call=pulseAt(phase,2.85,9)+.75*pulseAt(phase,3.9,12);
  // Keep the golden barbs on one tail. The note travels up the dorsal
  // plates, reaching the bill as it opens.
  at(0,0,-.24*swayAt(beat,.95),()=>{
    const bend=beat===undefined?45*t:0;
    hook(dune,21,-30,0,-106,0,-152,bend);
    for(let j=0;j<4;j++)hook(gold,9,-72-j*14,0,-73-j*15,-21,-78-j*17,-23+t*9*j);
  });
  pair(s=>{
    const step=stride===undefined?undefined:footfall(stride,s,0);
    const x=10+(step?38*step.reach:phase===undefined?42*s*t:0),y=57-15*(step?.lift??0);
    cord(dune,14,-18,17,-28+(step?.reach??0)*9.5,51,x,y);
    for(let i=-1;i<=1;i++)hook(bone,5,x,y,x+18,y+1+i*6,x+26,y+i*10);
  });
  oval(sand,-16,0,62,41);
  pair(()=>{for(let i=0;i<5;i++)oval('#876542',-52+i*16,19+i%2*9,8,6)});
  for(let j=0;j<4;j++){
    const x=-56+j*23,offset=1.45+.35*j;
    const note=pulseAt(beat,offset,7);
    const flare=beat===undefined?9*t:10*note+3*swayAt(beat,offset);
    p(beat===undefined?(t>.1?gold:dune):mix(dune,gold,note),x,-11,x+9,0,x,11,x-20-flare,0);
    l(beat===undefined?(t>.1?glow:bone):mix(bone,glow,note),3,x-17-flare,0,x-6,-6,x+3,0);
  }
  at(53+8*call,0,t*.15+.09*swayAt(stride,.9),()=>{
    oval(sand,0,0,32,33);
    if(phase===undefined)p('#70513d',18,-12,54,0,18,12);
    else pair(()=>p('#70513d',18,0,18,12,54,10*call));
    pair(()=>{fleck(dark,11,19,7);hook(gold,10,0,23,-13,22,-38,33+12*call)});
  });
}
function serpent(d:Brush,horned:boolean){
  const {t,dark,bone,glow,at,pair,e,ring,b,l,cord,hook,gem}=d;
  const col=horned?sand:'#837356',band=horned?'#916535':'#463835';
  const ripple=swayAt(d.phase??d.stride,1.1);
  const dart=d.phase===undefined?0:28*(pulseAt(d.phase,1,13)+pulseAt(d.phase,1.98,16)-1);
  const x=(horned?-17:-24)+6*ripple;
  ring(dark,38,x,0,64,52);ring(col,32,x,0,64,52);
  for(let j=0;j<12;j++)at(x,0,j*.524,()=>{
    const r=52+12*Math.cos(j*.524)**2;
    if(horned)gem(band,r,0,9,.7);else l(band,6,r-8,-13,r+8,0,r-8,12);
  });
  cord(col,25,-10,52,-60+9*ripple,29,-45,-11,26,-6);
  hook(col,16,-27,-49,-95,-79,-101+15*ripple,-51+23*t);
  at(42+14*t,1+9*ripple,-.22+t*.17,()=>{
    b(col,-39,0,-28,-36,13,-29,62,-12,62,12,13,29,-28,36);
    pair(()=>{l(band,6,-14,23,20,14);e(dark,20,14,8,6);e(glow,20,14,4,3);
      if(horned)hook(bone,13,9,18,8,37,-13,44);
      else l(bone,3,26,12,40,6);
      l('#ca5e60',2,52,0,78+5*t+dart,0,87+5*t+dart,5);
    });
    gem(band,-9,0,14);
  });
}
export function dove(d:Brush,bright:boolean){
  const {t,dark,gold,glow,at,pair,e,oval,ring,p,b,fleck,halo}=d;
  const w=bright?wingBeat(d.phase,5,.55):wingBeat(d.phase,7,.81);
  const coat=bright?'#fff6d6':'#cec5b9';
  if(bright)ring(gold,4,5,0,84,65,.45*t);
  for(let j=-2;j<=2;j++)at(-12,0,j*((bright?.32:.15)+.075*w.fan)+.09*w.bank,()=>oval(coat,bright?-55:-44,0,bright?60:42,11));
  const sweep=d.phase===undefined?.33*t:(bright?.33:.4)*w.sweep;
  pair(s=>at(12,14,(bright?.22:.59)+sweep+.056*s*w.bank,()=>{
    b(coat,27,-16,31,58,-19,93,-56,61,-43,8);
    for(let j=0;j<5;j++)at(13-j*12,28,j*(.12+.038*w.fan)-.2-.18*w.tip,()=>{
      const h=81-j*6;
      b(milk,0,-7,18,4,8,h,0,h+7,-11,h-19,-14,9);
      if(bright){
        fleck(gold,2,h-16,5);
        if(d.phase!==undefined)halo(glow,2,h-16,3+16*pulseAt(d.phase,j*.84,7));
      }
    });
    b(milk,24,-6,28,44,-12,59,-48,22,-36,0);
    if(!bright)for(let j=0;j<3;j++)e(slate,j*14-28,29+s*2,4);
  },1,1-.41*w.fold));
  oval(milk,-4,0,57,26);
  at(bright?0:4*w.tip,0,bright?0:-.12*w.bank,()=>{
    oval(bright?'#f0c372':'#8d9798',34,0,18,25);
    oval(coat,52,0,26,23);p(bright?gold:coal,66,-7,95,0,66,7);pair(()=>fleck(dark,60,15,5));
  });
  if(bright){ring(glow,4,48,0,34);halo('#ffda5a',43,0,27+13*pulseAt(d.phase,4.1))}
}
function ibex(d:Brush){
  const {t,dark,bone,at,pair,e,oval,b,l,hook}=d;
  feet(d,coal,50,44,14,18,false,.31);
  b('#bca78d',-87,0,-71,-35,12,-40,71,0,12,40,-71,35);l('#826a55',8,-66,0,28,0);
  pair(()=>{hook(bone,14,41,5,12,39,-22,26);l('#a98c6a',5,-64,15,-37,22,-17,18);oval(dune,42,24,15,7,-.54)});
  at(54-12*pulseAt(d.phase,2.56,4),0,.13*t,()=>{
    pair(()=>{
      oval(dune,-11,25,19,10,-.6+.45*swayAt(d.phase,1.37));
      hook('#bd995e',22,0,12,-59,118,-135,59);
      for(let j=0;j<5;j++)l('#735438',4,-7-j*12,34+j*10-j*j*.73,5-j*12,40+j*10-j*j*.73);
    });
    b('#d8c8a9',-21,0,-1,-28,37,-15,50,0,37,15,-1,28);
    pair(()=>{e(dark,16,16,5,4);hook(coal,7,30,10,49,14,63,3)});
    oval(coal,40,0,8,11);
  });
}
function otter(d:Brush){
  const {t,dark,at,pair,oval,b,hook,fleck}=d;
  hook(hide,36,-51,0,-117,12+25*swayAt(d.phase??d.stride,.98),-176,60*t);
  feet(d,'#654033',52,42,17,14,false,.51);
  b('#90583b',-91,0,-64,-40,-6,-17,44,-30,64,0,44,30,-6,17,-64,40);
  hook('#b7805b',12,-62,-15,-20,-17,27,-8);
  at(57+6*pulseAt(d.phase,2.16,5),0,.25*t,()=>{
    pair(()=>oval(hide,-6,25,10,9));
    oval(hide,6,0,34,33);pair(()=>{fleck(dark,17,16,6);oval('#e2b785',29,9,14,11)});
    whiskers(d,32,10,.9+.23*swayAt(d.phase,1.22));oval(dark,36,0,6,8);
  });
}
function terrapin(d:Brush){
  const {t,dark,bone,gold,at,pair,e,oval,p,hook,fleck}=d;
  const hide='#798450';
  hook(hide,21,-41,0,-92,11,-123,t*29);feet(d,hide,46,59,21,13,true);
  const peek=pulseAt(d.phase,1.7,3);
  at(63+14*t+15*peek,0,-.09*t,()=>{
    oval(hide,12,0,42,28);pair(()=>{e(dark,25,17,7);fleck(gold,26,16,4)});
    p(bone,33,-13,61,0,42,11+6*peek,47,0);
  });
  oval('#514b37',-11,0,72,61);
  for(let j=0;j<10;j++)at(-10,0,j*.628,()=>{
    const r=46+9*Math.cos(j*.628)**2;
    p(j%2?'#707447':'#62643d',24,-9,r,-15,r+13,0,r,15,24,12);
  });
  for(let j=-1;j<=1;j++)at(j*31-10,0,0,()=>p('#8d8b54',-22,0,-9,-28,11,-25,18,0,11,25,-9,28));
}
export function claw(d:Brush,x:number,y:number,a:number,k:number,col:string,wide=false,close=0){
  const {at,tint,b,l,hook}=d;
  at(x,y,a,()=>{
    b(col,-19,-14,0,-27,31,-19,52,2,22,-3,15,6,6,18,-17,19);
    hook(tint(col,.3),13,2,13,31,(wide?28:20)-11*close,47,(wide?15:4)-(wide?14:8)*close);
    l(tint(col,.55),4,-6,-15,9,-19,25,-13);
  },k);
}
export function crab(d:Brush,vent:number){
  const {t,dark,gold,pair,tint,e,oval,b,l,cord,hook,fleck,halo}=d;
  const big=vent===2,col=big?'#873e3c':vent?'#974636':rust;
  pair(s=>{
    for(let i=0;i<4;i++){
      const step=d.stride===undefined?undefined:footfall(d.stride,s,i,.51);
      const x=-54+i*21,dx=x*1.45+(step?14*step.reach:!big&&d.phase!==undefined?0:t*12*s*(i%2?1:-1));
      const lift=step?18*step.lift:0;
      cord(col,10,x,20,dx,58);hook(col,10,dx,58,dx-1,75-lift,dx-18+(step?14*step.reach:0),84-lift);
    }
    const snap=big?0:pulseAt(d.phase,s>0?1.6:3.8,vent?6:17);
    const x=56+17*snap,y=(vent?69:54)-10*snap;
    cord(col,17,6,31,26,y+9,x-1,y);
    claw(d,x,y-3,-.23+s*t*.28-.33*snap,big&&s===1?1.52:vent?1:.81,vent?'#b85831':'#df8459',true,snap);
  });
  b(col,-77,0,-52,-51,-2,-57,44,-42,56,0,44,42,-2,57,-52,51);
  pair(s=>{
    const x=60+(vent?0:12*pulseAt(d.phase,s>0?.9:3.1));
    l(tint(col),5,-49,27,-12,48,21,38);cord(col,9,31,15,x,25);fleck(vent?gold:dark,x,25,9);
  });
  if(vent){
    for(let j=-1;j<=(big?2:0);j++){
      const x=-17-j%2*19,y=j*20-6;
      const phase=d.phase??d.stride;
      const venting=pulseAt(phase,(big?1.2:Math.PI)*(j+1),6);
      oval('#543537',x,y,14);fleck('#ff8e32',x,y,9+5*venting);halo('#ff611d',x,y,20+24*venting);
      if(!big&&phase!==undefined){
        // Separate wisps drift away, losing opacity before the next puff.
        const side=j===0?1:-1;
        for(let i=0;i<4;i++){
          const u=cycleProgress(phase,(j+1)*Math.PI+i*.66-.35);
          if(u>.61)continue;
          const dx=x-10-182*u,dy=y+side*41*u+10*Math.sin(phase+i*.72);
          d.c.save();d.c.globalAlpha*=(.84-i*.11)*Math.sin(u*Math.PI/.61)**2;
          e('#b0b6b3',dx,dy,9+21*u,6+15*u,.33*side);
          e('#e1dec9',dx-2,dy-3,6+14*u,3+9*u,.33*side);
          d.c.restore();
        }
      }else hook('#c2c6bb',9+7*venting,x,y,x-28,y-15+13*swayAt(phase,j),-94+9*j-36*venting,y+19*t+16*swayAt(phase,j+.95));
    }
    if(big)pair(()=>{for(let j=0;j<4;j++)hook('#562f35',16,-44+j*20,28,-60+j*22,44,-74+j*24,59)});
  }else for(let i=0;i<4;i++)e('#eea470',-38+16*i,10*(i%2)-4,6);
}
export function cricket(d:Brush,ash:boolean){
  const {t,dark,bone,pair,tint,oval,b,l,cord,hook,fleck}=d;
  const col=ash?'#986552':'#bfa386';
  pair(s=>{
    // Both shanks straighten together. Fold the feet back past the knees
    // on recovery. The forelegs come forward to catch the landing.
    const spring=d.stride===undefined?0:Math.max(0,Math.sin(d.stride));
    const tuck=d.stride===undefined?0:Math.max(0,-Math.sin(d.stride));
    // The limbs trail on takeoff and lead on descent at the same height.
    const landing=d.stride===undefined?0:-Math.cos(d.stride);
    const live=d.stride!==undefined||d.phase!==undefined;
    const x=(ash?-72:-96)+(live?18*tuck-11*spring+6*landing:22*t*s),y=47-16*spring+7*tuck;
    cord(col,13,5,12,x,y);
    oval(col,x*.51,(12+y)*.5+.5,36,9,live?Math.atan2(12-y,-x):-.35);
    const toe=13+(live?18*tuck-157*spring:-8*s*t);
    l(tint(col),5,x,y,-31-81*spring,64-29*spring,toe,(ash?76:99)-(ash?37:61)*spring);
    for(let j=0;j<2;j++)l(col,6,7+j*18,8,2+j*41,48-11*spring,21+j*49+16*tuck-19*spring+17*landing,57-21*spring+8*landing);
    const scan=26*swayAt(d.phase,s*.77)+19*pulseAt(d.phase,s+2,10);
    hook(bone,5,48,13,82,69+scan*.35,ash?103:155,(ash?47:71)+(live?scan+21*spring+14*landing:t*s*29));
  });
  oval(col,-14,0,62,22);
  if(ash)pair(()=>d.at(0,0,-.28*pulseAt(d.phase,2.36,9)-.49*pulseAt(d.stride,1.58,3),()=>{
    b('#a3c3c3',24,2,-29,42,-132,24,-107,6,-22,0);l('#759096',3,8,8,-101,21);
  }));
  else for(let j=0;j<5;j++)l('#886853',4,-57+j*14,-15,-65+j*15,0,-57+j*14,16);
  oval(col,40,0,25,23);pair(()=>fleck(dark,52,16,6));
}
function cinderback(d:Brush){
  const {t,glow,at,pair,oval,b,l,hook,fleck,halo}=d;
  pair(s=>{
    for(let i=0;i<3;i++){
      const foot=d.stride===undefined?undefined:footfall(d.stride,s,i,.14);
      const y=84+(foot?-18*foot.lift:d.phase===undefined?t*11*s:0);
      hook('#613631',14,-44+29*i,24,-71+32*i,68,-58+34*i+20*(foot?.reach??0),y);
    }
    hook('#512f32',22,49,26,94,35,96,4);
  });
  oval('#ed6b2c',-6,0,78,62);
  for(let j=0;j<4;j++){
    const x=-55+j*34,y=45+13*Math.sin(j*1.3);
    const heat=pulseAt(d.phase??d.stride,j*.61+1,5);
    at(x+3*t*j+9*heat,0,0,()=>{
      b(j%2?'#83442d':'#6f392e',-31,0,-17,-y,23,-y,1,0,23,y,-17,y);
      l('#af6340',5,-7,-y*.74,-17,-5,-9,29);
    });
  }
  pair(()=>{fleck(glow,56,18,6);hook('#eda24b',6,-45,37,-91,57,-117,25+t*29)});
  halo('#fc6f24',1,0,30+t*17+44*pulseAt(d.phase??d.stride,1.91,5));
}
study('crag_chorister','Beast','rock runner','folding ochre crest',18,chorister);
study('dust_quail','Winged','dune covey','black topknot and buff cheek',9,d=>covey(d,2));
study('horned_viper','Coiled','sand viper','raised brow horns and rosettes',13,d=>serpent(d,true));
study('tomb_dove','Winged','urn dove','ash wing bars and dark bill',10,d=>dove(d,false));
study('salt_ibex','Beast','ledge grazer','ridged backswept horns',21,ibex);
study('river_otter','Beast','river hunter','long tail and cream whisker pads',15,otter);
study('snapping_terrapin','Beast','snapping turtle','scalloped carapace and hooked beak',17,terrapin);
study('land_crab','Arthropod','shore crab','stalks and pale pincers',10,d=>crab(d,0));
study('ash_hopper','Arthropod','ash cricket','glassy folded wings',9,d=>cricket(d,true));
study('cinderback','Arthropod','furnace beetle','ember seams between plates',20,cinderback);
study('heath_adder','Coiled','sunbathing adder','zigzag dorsal band',12,d=>serpent(d,false));
