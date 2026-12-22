import {hoofPose} from './herdMotion';
import {cycleProgress,footfall,processionStep,pulseAt,swayAt,threadFlow} from './livingMotion';
import {study} from './passFourteen';
import type {Brush} from './portraitInk';
import {cranium,ribs} from './bladeCourt';
import {firelight,shedEmber} from './vigilMotion';

const cloth='#96915d',hide='#784739',skin='#ba7c57',leaf='#7aa338',soot='#372332',flare='#ff8533',sun='#ffe282',rust='#b23b2f';
function scout(d:Brush){
  const {t,dark,bone,gold,at,pair,oval,p,b,l,cord,hook,fleck}=d;
  pair(s=>{
    const x=48+t*19*s;
    oval('#533636',-53+s*12*t,26,27,14,-.16);
    cord(skin,14,-10,31,1,54,x,55);
    oval(cloth,-12,43,26,21,.34);
    l(bone,5,-10,59,2,52,8,37);
    if(s>0)at(x,55,.16*t,()=>{
      cord('#946646',6,-137,0,74,0);
      p('#c2c5ba',63,0,78,-10,116,0,78,9);l(bone,3,76,0,102,0);
      for(let i=0;i<3;i++)l(bone,3,57-i*5,-4,58-i*5,4);
    });
    oval(skin,x,54,14,11);
  });
  b(cloth,-94,6,-60,-39,18,-37,23,34,-60,40);
  l(hide,11,-54,-29,-15,35);l(gold,4,-48,-22,-34,-5);
  at(27,0,.14*t,()=>{
    oval(skin,3,0,34,31);pair(()=>fleck(dark,23,13,5));
    b('#443231',-42,-11,-17,-39,23,-29,4,-15,18,12,10,35,-38,28);
    l(bone,6,6,-31,-5,0,6,31);hook(bone,10,-4,28,-30,23,-55,47);
  });
}
function hex(d:Brush){
  const {t,dark,bone,gold,glow,at,pair,oval,p,b,l,cord,hook,fleck,gem}=d;
  const beat=d.phase??d.stride;
  const draw=pulseAt(d.phase,2.3,3),knot=pulseAt(d.phase,4.4,6);
  const focus=114+6*t-15*draw+9*knot;
  processionStep(d,'#4f512e',44);
  pair(s=>{
    const x=43+14*s*t-10*draw,y=62+18*draw-9*knot+6*swayAt(beat,s);
    p('#4f6530',7,1,-32,40,-119,62+s*12*t,-73,26,-88,9);
    cord('#688832',10,-8,21,-32,65,x,y-1);hook(leaf,17,-8,21,-39,75,x,y-1);
    oval('#839942',x,y-3,12,9);l(sun,3,2,35,x-13,y+4,x,y-2);
    at(x+19,y,.3*t*s+(d.phase??0)+.27*swayAt(d.stride,1.2),()=>{
      const points=Array.from({length:6},(_,i)=>[21*Math.cos(i*1.047),21*Math.sin(i*1.047)]);
      l('#d0f368',4,...points.flat(),21,0);
      l(bone,2,21,0,-10,18,-10,-18,21,0);
      fleck(glow,0,0,6);
    });
    if(beat===undefined)l('#c6ed59',4,x+19,62,134,47,focus,0);
    else threadFlow(d,'#c6ed59',glow,4,cycleProgress(beat,1.27+.24*s),x+19,y,149-37*draw,y*.83,focus,0);
  });
  if(beat!==undefined)d.halo('#dbff56',focus,0,10+29*knot);
  gem(glow,focus,0,15+5*knot);
  at(22,0,.065*t,()=>{
    p('#51692e',-160,0,-59,-27,-12,-44,32,-31,42,0,32,31,-12,44,-67,23);
    p(leaf,-156,0,-69,-11,-10,-38,34,-30,6,2,32,31,-36,13);
    hook('#c5e267',8,-9,-26,-56,-3,-121,0);
    b(dark,1,0,22,-34,47,-21,50,19,23,33);
    pair(()=>{fleck('#ddff63',35,13,5);l(gold,4,-20,35,-32,16,-33,11)});
  });
}
function magma(d:Brush){
  const {t,bone,at,pair,oval,p,b,l,cord,hook,fleck,gem,halo}=d;
  const beat=d.phase??d.stride,charge=pulseAt(beat,3.3,6);
  processionStep(d,soot,48);
  pair(s=>{
    const x=42+17*s*t+17*s*charge;
    const hem=s*12*swayAt(beat,1.3);
    p(soot,12,17,-21,48,-115,78+s*10*t+hem,-95,56,-133,42+hem,-36,9);
    hook(flare,10,8,26,-58,57,-129,43+hem);
    cord(rust,19,-23,29,-21,55,x,58);
    if(s>0)at(x,58,.16*t+.23*swayAt(beat,1.82),()=>{
      cord(soot,9,-126,0,56,0);
      p('#643436',25,0,41,-20,83,-14,101,0,84,17,42,21);
      gem(flare,67,0,29);gem(sun,67,0,16+8*charge);halo(flare,66,0,37+25*charge);
      shedEmber(d,76,19,2.2,86,7);shedEmber(d,73,-19,5.31,72,5);
    });
    oval('#d4854f',x,58,13,11);
    for(let j=-1;j<=1;j++)l(bone,3,x+3,59+j*5,x+17,59+j*6);
  });
  oval('#c35832',-22,0,49,48);
  pair(s=>{for(let i=0;i<3;i++)at(-38+i*21,30+7*(i%2)+6*charge,.17*i,()=>{
    const melt=pulseAt(beat,1.4+.55*i+.27*s,7);
    p('#48323a',-23,4,3,-16,18,6,-8,28);l(flare,4+3*melt,-10,16,11,4,2,-9);
    if(melt>.01)l(sun,3*melt,-10,16,11,4,2,-9);
  })});
  at(24,0,.11*t,()=>{
    b(rust,-39,0,-7,-46,29,-28,44,0,29,28,-7,46);
    oval(soot,21,0,19,25);pair(()=>{fleck(sun,26,12,5);hook(flare,10,25,29,-4,39,-74,0)});
    gem(sun,-7,0,12);
  });
}
function zeal(d:Brush){
  const {t,at,pair,e,oval,p,b,l,cord,hook,fleck,halo}=d;
  const beat=d.phase??d.stride,flash=pulseAt(beat,1.44,9);
  processionStep(d,soot,47);
  pair(s=>{
    const x=36+16*t*s+13*flash;
    cord('#b86546',13,-7,18,-23,58,x,69);
    l(sun,4,-16,54,7,58,0,64,x,68);
    for(let j=-1;j<=1;j++)hook('#eda35b',6,x,68,x+18,69+j*10,x+26-9*flash,65+j*(11-5*flash));
    p(rust,-51,0,-79,39,-48,32,-96,64,-13,43,29,24);
    l(flare,5,-63,44,-26,31,-9,13);
  });
  b('#863432',38,23,-7,41,-58,26,-88,1,-38,-32,29,-32);
  for(let j=-2;j<=2;j++){
    const flame=firelight(d,j),fuse=pulseAt(beat,2.31+.27*Math.abs(j),7);
    const y=j*14,u=11*Math.sin(2*t+j)+12*flame.lean;
    const tip=-142+Math.abs(j)*23-24*fuse-14*flame.lift;
    hook(j%2?'#d74627':flare,22,-5,y*.6,-61,y+u,tip,y-u+11*flame.curl);
    hook(sun,9+5*fuse,-9,y*.6,-38,y+u,-89+8*Math.abs(j)-28*fuse,y);
    if(j%2)shedEmber(d,tip+12,y-u,2.4*j,43,5);
  }
  at(28+8*t+10*flash,0,.08*t,()=>{
    oval('#bb5136',0,0,33,30);l(sun,4+6*flash,-24,0,-7,6,2,-6,15,0);
    pair(()=>{e(soot,18,15,10,7);fleck(sun,20,14,6)});
    e(soot,28,0,7,9);halo(flare,22,0,24+28*flash);
  });
}
function colossus(d:Brush){
  const {t,bone,at,pair,oval,b,l,cord}=d;
  const phase=d.phase??d.stride;
  const breath=swayAt(phase,1.17);
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride-.41,s,0);
    const x=47+(step?step.reach*25:15*t*s),y=80+(step?13*step.lift:6*breath);
    const elbow=-42+12*s*swayAt(d.stride,1.31);
    cord('#d3b999',13,-20,23,elbow+3,y-7);
    oval(bone,elbow,y-8,11);
    for(const a of [-1,1])cord(bone,7,elbow+4,y-8+a*6,x,y+a*8);
    b(bone,x-16,y,x+4,y-25,x+27,y-18,x+22,y+25,x-1,y+22);
    for(let i=-2;i<=2;i++){
      const curl=pulseAt(phase,2.61-.34*i+.51*s,5);
      const v=x+46-3*i*i-6*curl,w=y+1+i*(11-3*curl);
      cord(bone,5,x+16,y+1+i*7,v,w);
      l(bone,5,v,w,v+11-14*curl,w-5-4*t-9*curl);
    }
  });
  at(0,0,0,()=>ribs(d,2,5,1.44),1,1+.09*breath);
  at(32+7*t-5*breath,0,.09*t+.14*swayAt(phase,1.41),()=>cranium(d,'#a174ca',1.4));
}
function tundra(d:Brush){
  const {t,dark,bone,at,pair,e,oval,p,b,l,cord,hook,fleck}=d;
  const wool='#a9c4d6',ice='#e1f7fa',shadow='#6889a7';
  const phase=d.stride??d.phase;
  pair(s=>{
    for(const j of [-1,1]){
      const step=hoofPose(d,s,j,23,9*t*s*j);
      const x=j*67+step.reach,y=54-13*step.lift;
      cord(shadow,35,39*j,23,x,y-2);
      oval(wool,x,y,21,18);
      for(let i=-1;i<=1;i++)oval(ice,x+15,y+i*8,6,5);
    }
  });
  oval(shadow,-26,0,82,65);
  pair(s=>{
    for(let j=0;j<6;j++){
      const x=-72+j*20,y=55-Math.pow(j-3,2)*2+5*swayAt(phase,(5-j)*.54+s*.6);
      hook(wool,28,x,28,x-13,y+13,x-39,y+10);
      hook(ice,8,x,34,x-13,y+12,x-32,y+6);
    }
    hook(ice,28,7,33,-6,80,-35+7*swayAt(phase,1.3),93+4*swayAt(phase));
  });
  oval(wool,-29,0,68,45);
  for(let j=0;j<4;j++)pair(()=>{
    const x=-43+j*21;
    hook(j%2?'#92b4c9':'#c6dce8',23,x+18,8,x-9,14,x-46,28-j*3);
    hook(ice,6,x+8,6,x-10,5,x-40,23-j*2);
  });
  l(ice,7,-90,0,-32,-7,3,1);
  at(51+4*pulseAt(phase,1),0,.09*t,()=>{
    pair(()=>{
      hook(bone,32,30,23,36,101,105,43);hook(ice,11,22,27,24,70,60,65);
      b(shadow,3,14,-8,52,-46,48,-27,3);
    });
    oval(wool,4,0,45,42);
    pair(()=>{e(dark,26,24,10,6);fleck('#8bf1fa',29,22,4);hook(ice,11,19,19,-18,19,-57,28)});
    b(shadow,22,-16,58,-23,77,-11,77,13,58,22,21,18);
    pair(()=>{e(dark,62,10,7+2*pulseAt(phase,1),4+2*pulseAt(phase,1),-.47);hook(wool,9,43,9,48,27,36,31)});
    for(const x of [27,36,45])l('#a9c6d5',3,x,-8,x+4,0,x,8);
    p(ice,-20,0,-8,-15,26,0,-8,15);
  });
}
function stalker(d:Brush){
  const {t,bone,at,pair,p,b,cord,hook,fleck}=d;
  const dusk='#352c4d',mist='#a88cd4';
  const phase=d.stride??d.phase;
  cord(dusk,9,-65,0,-108,35+17*t,-124,-11+8*t+14*swayAt(phase,1.4),-153,13-15*t+27*swayAt(phase,2.3));
  pair(s=>{
    const fore=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const hind=d.stride===undefined?undefined:footfall(d.stride,s,1,.93);
    const rear=hind?26*hind.reach:phase===undefined?t*s*15:0,rise=14*(hind?.lift??0);
    const knee=hind?rear:0;
    cord('#5d4d80',9,-55,8,-84+.4*knee,54,-65+rear,74-rise);
    p(dusk,6,19,-62+.38*knee,37,-89,17,-46,18,-73,2);
    const fan=pulseAt(d.phase,s===1?1.65:4.2,6);
    const swing=fore?32*fore.reach:phase===undefined?22*s*t:17*fan;
    const x=51+swing,y=12*fan-17*(fore?.lift??0),elbow=phase===undefined?0:.42*swing;
    cord(dusk,19,4,14,-16+elbow,68+y*.5,x,92+y);
    p(mist,-20+elbow,58+y*.5,-7+elbow,81+y*.5,x,105+y,x+22,88+y,13+elbow,74+y*.5);
    hook(bone,14,x+8,95+y,x+39+12*fan,71+y,x+32+24*fan,48+y+(phase===undefined?t*9:0));
    hook(dusk,15,-11,43,-36+.5*knee,54,-51+knee,86-rise);
  });
  b(dusk,-98,0,0,-36,44,-14,42,20,-6,34);
  for(let j=0;j<4;j++)p('#6d5796',-54+17*j,0,-31+17*j,-12,-18+17*j,0,-33+17*j,12);
  at(35+6*swayAt(phase,.9),0,.15*t+.11*swayAt(d.phase,1.3),()=>{
    p(mist,-26,-27,14,-21,54,0,14,22,-27,28,-12,0);
    pair(()=>{p(dusk,-5,18,9,6,30,7,13,18);fleck(sun,12,11,4)});
  });
}
function chief(d:Brush){
  const {t,dark,bone,gold,at,pair,oval,ring,p,l,cord,hook,fleck,gem}=d;
  const beat=d.phase??d.stride;
  const signal=pulseAt(d.phase,2.3,5),settle=pulseAt(d.phase,3.65,7);
  processionStep(d,hide,48);
  pair(s=>{
    const x=42+14*t*s+s*(25*signal-13*settle+8*swayAt(d.stride));
    cord(skin,21,-16,21,-6,63,x,62);
    oval(hide,-16,50,29,25,.35);l(gold,5,-29,65,-14,71,1,62);
    if(s>0)at(x,63,.18*t+.53*signal-.27*settle,()=>{
      cord(hide,8,-86,0,70,0);
      p('#968278',51,-18,76,-9,90,27,42,28,58,6);l(bone,6,45,28,68,31,89,26);
    });
    oval(skin,x,62,14,13);
    for(let j=-1;j<=1;j++)l(bone,4,x+5,61+6*j,x+15,61+6*j);
  });
  oval(hide,-24,0,55,45);
  // Quills spread in pairs from the centre. Each shaft and vane pivot as one.
  for(let j=-3;j<=3;j++){
    const fan=pulseAt(d.phase,2.42+.24*Math.abs(j),4);
    at(0,0,(.185+.145*fan)*j+.07*t+.12*swayAt(beat,1+.26*j),()=>{
      const h=-137+5*Math.abs(j);
      p(j%2?rust:'#d78b3c',12,1,-65,-17,h,0,h+29,2,h+19,9,-50,15);
      hook(bone,5,-18,1,-58,2,h+8,0);
    });
  }
  at(33+9*signal-6*settle,0,.13*t+.23*signal-.18*settle,()=>{
    oval('#a06342',0,0,39,37);
    pair(()=>{l(bone,5,22,26,14,9,4,15);fleck(dark,24,14,6);ring(gold,4,1,34,7)});
    p('#4c3030',26,-10,43,-22,38,0,43,22,26,9);
    l(hide,16,-10,-35,-22,0,-10,35);l(gold,6,-11,-36,-23,0,-11,36);
    gem(bone,-19,0,15);
  });
}
study('javelin_skirmisher','Upright','skirmisher','linen headwrap and javelin',17,scout);
study('hex_weaver','Upright','hex weaver','paired thread hexes and acid hood',18,hex);
study('pyroclast_magus','Upright','pyroclast','clinker collar and meteor staff',20,magma);
study('volatile_zealot','Upright','burning zealot','torn sleeves and exposed fire fissures',16,zeal);
study('bone_colossus','Upright','bone colossus','open thorax and two great splayed hands',46,colossus);
study('tundra_behemoth','Beast','tundra behemoth','ice mane and upswept ivory tusks',68,tundra);
study('gloom_stalker','Beast','gloom stalker','bent forearms and long sickle claws',18,stalker);
study('warband_chieftain','Upright','war leader','rust and ochre feather fan',22,chief);
