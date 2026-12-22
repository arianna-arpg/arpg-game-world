import {wingBeat} from './wingMotion';
import {swingTrunk} from './herdMotion';
import {pulseAt,swayAt} from './livingMotion';
import {study} from './passTen';
import type {Brush} from './portraitInk';
import {feet} from './snowfieldStudies';
import {hart} from './uplandStudies';
const steel='#61717b',cloud='#bbd9e6',spark='#94f1ff',umber='#6d3925',leather='#945531',cream='#fff4ce',ash='#473544',ember='#f86f2a',brass='#c38b3e';
function saddle(d:Brush,storm:boolean){
  const {gold,at,pair,e,oval,p,b,l,hook}=d;
  const cloth=storm?'#4175a5':'#8c3730',trim=storm?cloud:gold;
  p(cloth,-51,0,-45,-40,16,-47,32,0,16,47,-45,40);
  pair(s=>{
    l(trim,5,-46,0,-41,34,11,42,19,18);
    const roll=storm?0:s*swayAt(d.stride,1.2);
    at(-21+4*roll,23,.21*roll,()=>{
      b(leather,-17,-1,9,-7,10,17,-13,20);l(cream,3,-11,0,-7,11,-1,8);
    });
  });
  oval(umber,-5,0,25,24);pair(()=>{hook(brass,10,-25,11,-19,30,12,15);e(trim,9,13,4)});
}
function horse(d:Brush,storm:boolean){
  const {t,dark,glow,at,pair,e,p,b,l,hook,fleck,gem}=d;
  const beat=storm?undefined:d.stride??d.phase;
  const tilt=storm?0:pulseAt(d.phase,1.7,6)-.7*pulseAt(d.phase,4.2,8);
  const drum=storm||d.stride===undefined?undefined:2*d.stride;
  const w=wingBeat(storm?d.phase:undefined,3,.6);
  const coat=storm?'#657998':'#b88950',mane=storm?spark:umber;
  for(let i=-2;i<=2;i++)hook(i%2?coat:mane,15,-51,4*i,-122,20*i+23*t,-159+7*i*i,12*i+41*t+22*w.tip+31*swayAt(beat,1.6+.19*i));
  feet(d,storm?steel:leather,63,41,16,27);
  if(storm)pair(s=>at(28,20,.24+.31*(d.phase===undefined?t:w.sweep)+.06*w.bank*s,()=>{
    for(let j=0;j<6;j++){
      const x=-69-j*13+(22-2*j)*w.tip,y=149-j*19-(21-3*j)*w.fold;
      b(j%2?cloud:'#669ab4',-7*j,9,7-15*j,80-8*j,x,y,x+6,y-20,x-16,y-11,-32-j*9,19);
      hook(spark,8,15-11*j,18,11-j*16,76-j*5,x,y-12);
      if(d.phase!==undefined)d.halo(spark,x,y-12,3+22*pulseAt(d.phase,1.5+.53*j,8));
    }
    hook(cream,10,12,0,43,81,-73+21*w.tip,138-18*w.fold);
  },1,1-.34*w.fold));
  b(coat,-97,0,-57,-47,2,-29,54,-47,73,0,54,47,2,29,-57,47);
  // The seat stays fixed under the rider. Only the bags roll against the flanks.
  saddle(d,storm);
  for(let j=0;j<4;j++)hook(mane,14,34+j*10,4,19+j*11,-37,13+j*7,-55+9*t+8*w.fan+11*swayAt(beat,.48*j));
  at(65+8*tilt+6*swayAt(drum,.8),0,beat===undefined?.18*t:.21*tilt+.07*t,()=>{
    pair(()=>{p(coat,7,9,-19,39,-18,11);hook(steel,9,16,13,32,25,51,9)});
    b(coat,-24,0,-5,-27,44,-16,74,0,44,16,-5,27);
    p(storm?cloud:brass,-13,-22,18,-14,44,0,18,14,-13,22,1,0);
    gem(storm?spark:glow,11,0,9);
    if(storm&&d.phase!==undefined)d.halo(spark,11,0,4+25*pulseAt(d.phase,1,6));
    pair(()=>{fleck(storm?spark:dark,20,15,5);e(dark,55,7,4,3)});
    l(umber,5,44,-12,40,0,44,12);
  });
}
function howdah(d:Brush,sun:boolean){
  const {t,gold,glow,at,pair,oval,ring,p,l,hook,fleck,gem,halo}=d;
  const stone=sun?'#9a5830':ash,trim=sun?gold:leather;
  const phase=d.stride??d.phase;
  feet(d,stone,62,61,31,d.stride===undefined?16:24,false,'march');
  oval(stone,-17,0,77,56);
  pair(s=>{
    for(let i=0;i<4;i++){
      const x=7-22*i;
      p(stone,x-22,26,x+14,23,x+8,56,x-25,71);
      l(ember,5,x-13,33,x-2,51,x-14,53,x-18,66);
      if(!sun&&phase!==undefined){
        const heat=pulseAt(phase,i*.79+.54*s,3);
        halo(ember,x-10,52,8+29*heat);
        l(glow,1+3*heat,x-13,33,x-2,51,x-14,53,x-18,66);
      }
    }
    oval(trim,26,48,22,24);
    if(sun)at(-19,52,.12*s*t,()=>{
      const fold=9*swayAt(phase,.6+s*.7),end=16*swayAt(phase,2.1+s*.7);
      p('#9f3230',12,-8,-137,-9+end,-116,7+fold,-161,31+end,15,16);
      l(gold,4,2,11,-126,24+.77*end);gem(glow,-37,3+.22*end,13);
    });
  });
  at(59,0,t*.1,()=>{
    pair(()=>{
      hook(trim,25,1,19,-23,86,35,75);hook(cream,16,20,77,62,79,44,42);
    });
    p(stone,-31,0,-9,-37,29,-29,53,-9,53,9,29,29,-9,37);
    pair(()=>{l(brass,7,-7,27,15,21,26,11);fleck(glow,25,16,6);halo(ember,28,17,18)});
    l(ember,5,-7,0,18,-3,26,4,45,0);
  });
  // A recessed saddle with four corner posts leaves a clear place for the rider.
  at(-21,0,0,()=>{
    p(trim,-50,-37,46,-37,46,37,-50,37);p('#412d32',-39,-27,36,-27,36,27,-39,27);
    for(let i=0;i<4;i++)l('#664339',6,-31+17*i,-21,-31+17*i,21);
    pair(()=>{for(const i of [-1,1]){oval(steel,i*43,33,11);fleck(gold,i*43,33,6)}});
    if(sun){
      ring(gold,5,-4,0,21);for(let i=0;i<8;i++)at(-4,0,i*.785+(phase??0),()=>hook(cream,6,17,0,25,2,27,0));
      halo('#ffb433',-4,0,23+9*t);
    }else pair(()=>{hook(steel,15,-41,18,-56,34,-78,26);fleck(ember,-56,28,6+2*t)});
  });
}
function outrider(d:Brush){
  const {t,gold,at,pair,oval,ring,p,l,cord,hook,fleck,gem,halo}=d;
  const beat=d.phase??d.stride;
  const wind=pulseAt(d.phase,1.68,7)+.9*pulseAt(d.phase,2.99,7);
  const lock=pulseAt(d.phase,4.19,6),brace=swayAt(d.stride,.8);
  // A ratchet turns in two increments with no reversal at the seam.
  const turn=beat===undefined?0:beat-.44*Math.sin(2*beat);
  const xBow=39+13*t+19*lock-5*wind,yBow=55+11*lock+5*brace;
  pair(s=>{
    const x=s>0?xBow:39-13*t-23*wind,y=s>0?yBow:55+11*wind;
    cord(steel,12,0,21,0,53,x,y);oval(gold,x,y,10);
    oval(steel,-41-s*t*10,29+7*brace,26,15);
    oval(brass,-11,44,22,20);ring(cream,3,-11,44,13);
    if(beat!==undefined)at(-11,44,turn,()=>l(umber,4,-10,0,10,0));
    for(let j=0;j<3;j++)hook(cream,8,-22,18,-63,41,-77,16+j*(11+5*wind)+7*s*swayAt(beat,.48*j));
  });
  oval(umber,-9,0,47,36);oval('#475164',22,0,32,32);
  p(brass,-39,0,6,-29,30,-24,17,0,30,24,6,29);
  ring(steel,5,-10,0,15);gem(gold,-10,0,9,beat===undefined?.4*t:-turn);
  pair(s=>{
    const focus=pulseAt(beat,4.26-.25*s,9);
    fleck(spark,39,14,7);halo(spark,38,13,16+12*focus);
    if(focus>.01)ring(cream,2*focus,39,14,8+5*focus);
  });
  at(xBow,yBow,.24-.2*t-.44*lock+.15*wind-.12*brace,()=>{
    const load=13*wind+6*lock;
    cord(umber,8,-34,0,72,0);
    pair(()=>{
      const end=31-.76*load,span=51-.29*load;
      hook(brass,10,51,0,61-.44*load,38,end,span);l(cloud,2,end,span,11-load,0);
    });
    if(beat!==undefined)l(cream,3,11-load,0,68-load,0);
    p(cloud,63-load,-6,88-load,0,63-load,6);
  });
}
function matriarch(d:Brush){
  const {t,dark,bone,glow,at,pair,oval,l,cord,hook,fleck}=d;
  const phase=d.stride??d.phase;
  feet(d,'#583939',63,62,32,d.stride===undefined?17:24,false,'march');
  oval('#9f643f',-21,0,79,58);
  for(let j=-4;j<=4;j++)hook(j%2?'#825036':'#b37d53',24,25,j*10,-41,j*21,-109+j*j*3,j*15+4*t+6*swayAt(phase,Math.abs(j)*.65));
  saddle(d,false);
  pair(s=>{
    const flap=8*swayAt(phase,s*.46);
    oval('#724639',29,45+.6*flap,28,29);
    hook(cloud,18,20,30,24,61+flap,-7+flap,87+flap);
    hook(spark,10,37,35,45,66+flap,34+flap,80+flap);
  });
  at(50,0,.12*t,()=>{
    pair(()=>{hook(bone,23,12,24,86,131,133,30);hook(cream,11,12,19,47,59,78,49)});
    oval('#95613f',0,0,47,44);
    pair(()=>{fleck(dark,23,29,6);hook('#c78c5d',15,13,14,-2,59,-40,48)});
    if(phase!==undefined)swingTrunk(d,'#976642',umber,25,24,143,.34,.72,2.15);
    else{
      cord('#976642',24,25,0,82,0,129,49*t+26,154,31*t+12);
      for(let j=0;j<5;j++)l(umber,3,36+j*11,-8,32+j*11,9);
    }
    for(let j=-2;j<=2;j++)hook('#bb8552',16,-32,j*11,6,j*15,20,j*8);
    pair(()=>{l('#643634',11,7,34,25,19);fleck(glow,22,24,5)});
  });
}
function alpha(d:Brush){
  const {t,dark,bone,glow,at,pair,e,oval,p,b,l,hook,fleck}=d;
  feet(d,umber,59,47,17,25,true,.34);
  at(-48,0,.54*t+.26*swayAt(d.phase??d.stride,1.34),()=>{hook('#a66638',28,12,0,-77,33,-115,-8);hook(bone,16,-84,1,-99,-2,-124,-19)});
  oval('#bd7439',-13,0,65,33);
  pair(()=>{
    for(let i=0;i<4;i++){
      const flare=pulseAt(d.phase,1.7+i*.51,4);
      hook(i%2?leather:'#d89950',24,35-i*14,9,12-i*19,66+17*flare,-16-i*22,46-i*6+13*flare);
      if(flare>.01)hook('#ffe9a6',5*flare,24-i*14,26,-4-i*19,59+15*flare,-16-i*22,46-i*6+13*flare);
    }
    hook('#ffdb92',11,17,15,-14,34,-66,13);
  });
  at(49+11*pulseAt(d.phase,1.57,4),0,.19*t,()=>{
    pair(()=>{p('#764430',14,22,-29,54,-19,8);hook(cream,13,-2,17,-15,39,-24,44)});
    b('#d5873f',-29,0,-7,-35,31,-24,70,0,31,24,-7,35);
    pair(()=>{l('#73392d',9,2,25,23,11);fleck(glow,18,17,6);hook(bone,9,29,19,55,32,62,12)});
    hook(cream,11,32,0,4,8,-39,-4);e(dark,57,0,9,10);
  });
}
function astral(d:Brush){
  const {t,at,pair,oval,ring,p,l,hook,fleck,gem,halo}=d;
  const rock='#405376';
  const phase=d.stride??d.phase;
  feet(d,steel,62,64,30,d.stride===undefined?18:23,false,'march');
  hook(rock,23,-45,0,-114,35,-161,-24+38*t);
  p(rock,-106,0,-68,-47,-13,-56,36,-59,78,0,36,59,-13,56,-68,47);
  pair(s=>{
    for(let i=0;i<3;i++){
      const x=-85+38*i;
      p(i%2?'#5c7394':steel,x,5,x+17,42,x+42,51,x+29,10);
      l(spark,4,x+8,7,x+14,25,x+24,25,x+34,49);
      const wave=phase===undefined?t*(i%2?16:-12):15*swayAt(phase,i*1.3+s*.9);
      gem('#86c0ee',x,78+wave,16-i*3,.6+t+.63*swayAt(phase,i*1.3+s*.9));
    }
    hook('#86c7ed',23,20,22,36,103,97,94);
    hook(spark,13,81,94,121,98,140,50);
  });
  at(56,0,t*.12,()=>{
    p('#556a90',-42,0,-14,-37,34,-27,58,0,34,27,-14,37);
    pair(()=>{l(inkBlue,10,9,21,28,12);fleck(spark,21,16,5)});
    gem(spark,0,0,19);halo('#87cbff',-6,0,35);oval(steel,43,0,16,17);
  });
  const tilt=.61+.28*t;
  ring(spark,3,-29,0,62,22,tilt);gem(cloud,-26,0,18);
  if(phase!==undefined)at(-29,0,tilt,()=>{
    const x=62*Math.cos(phase),y=22*Math.sin(phase);
    halo(spark,x,y,19);gem(spark,x,y,9,phase);
    fleck(cloud,-x,-y,5);
  });
}
const inkBlue='#282a47';

study('caparison_destrier','Beast','caparisoned charger','two panniers and a brass chamfron',32,d=>horse(d,false));
study('cinder_howdah','Beast','pyre carrier','forged deck and furnace seams',44,d=>howdah(d,false));
study('caparison_arbalist','Upright','clockwork escort','turquoise lenses and crossbow',17,outrider);
study('ult_primeval_alpha','Beast','primeval wolf','ruff of sunlit hackles',31,alpha);
study('ult_mammoth_matriarch','Beast','matriarch','wool mantle and ice tassels',64,matriarch);
study('ult_astral_behemoth','Beast','astral titan','orbital shards and sky horns',63,astral);
study('ult_sun_throne_howdah','Beast','solar carrier','sunburst seat and twin standards',51,d=>howdah(d,true));
study('ult_stormwing_destrier','Winged','storm charger','lightning vanes and blue tack',36,d=>horse(d,true));
study('ult_verdant_hart','Beast','verdant mount','leafing antlers and green tack',32,d=>hart(d,true));
