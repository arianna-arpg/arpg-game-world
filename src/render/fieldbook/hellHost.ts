import {study} from './passEighteen';
import {footfall,golemStep,processionStep,pulseAt,swayAt} from './livingMotion';
import {soundWaves} from './soundWaves';
import {wingBeat} from './wingMotion';
import type {Brush} from './portraitInk';
import {talons} from './pitImps';
import {fire} from './caldera';

const ash='#362437',violet='#784494',night='#281a34',mulberry='#7c2846',blush='#f57786';
function herald(d:Brush){
  const {t,bone,gold,at,pair,e,oval,p,b,l,cord,hook,fleck}=d;
  const beat=d.phase??d.stride;
  const call=pulseAt(d.phase,2.28,3);
  processionStep(d,ash,41);
  pair(s=>{
    const v=s*10*t+13*swayAt(beat,.68+s*.9);
    p(ash,24,4,-18,55,-57,68,-39,41,-119,61+v,-81,21,-101,4);
    p(violet,8,7,-39,34,-109,55+v,-45,5);
    p('#bd7ad1',-9,3,-62,16,-84,6);
    oval(violet,13,40,19,14);
  });
  // Keep the mouthpiece against the hood. The echoes originate at
  // the moving bell, never at a fixed point in front of the herald.
  const angle=.12*t-.36*call+.14*swayAt(d.stride,1.25);
  const pivot=beat===undefined?0:angle,cos=Math.cos(pivot),sin=Math.sin(pivot);
  const x=60-19*cos-36*sin,y=8+36*cos-19*sin;
  if(beat!==undefined){
    // The elbow stays outside the hood as the fingers lift the horn.
    cord(violet,13,13,40,22,64,x+10*cos-5*sin,y+10*sin+5*cos);
    cord(ash,7,12,-37,-7,-58);
  }
  at(x,y,angle,()=>{
    cord('#9d6f42',13,19,-36,7,4,34,16);
    p(gold,21,13,50,4,37,55,24,34,9,23);
    oval(gold,43,30,21,30,.48);e(ash,45,30,15,24,.47);
    for(let j=0;j<3;j++)l(bone,4,6+j*5,0,1+j*6,10);
    if(d.phase!==undefined)at(45,30,.47,()=>soundWaves(d,'shriek',0,'#ffc881'),.66);
  });
  b(violet,-53,0,-10,-38,40,-37,65,0,40,37,-10,38);
  oval(night,35,0,27,28);
  pair(()=>{hook('#ddb0fe',7,-7,2,2,32,42,29);fleck('#dbb7ff',42,12,5)});
  at(0,-43,-.24+.13*swayAt(beat,1.1),()=>{
    const fold=17*swayAt(beat,2.15);
    p(violet,-9,-5,-2,-45,-79,-76+fold,-49,-39,-87,-39+.62*fold);
    l(gold,4,-5,-19,-61,-57+.72*fold);
  });
}
function flayer(d:Brush){
  const {t,bone,at,pair,oval,p,b,cord,hook,fleck}=d;
  const flesh='#a04760',beat=d.phase??d.stride;
  const spread=pulseAt(d.phase,2.9,7);
  processionStep(d,mulberry,34);
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,1);
    const coil=pulseAt(d.phase,1.84+s*.66,5);
    const x=56+(step?32*step.reach:13*s*t-16*coil),y=63+13*coil-11*(step?.lift??0);
    hook(mulberry,11,-31,8,-71,62+9*coil,-112,23+s*23*t+15*swayAt(beat,s));
    cord(flesh,13,-1,22,-28,66+11*coil,x,y);
    oval(mulberry,2,30,24,21,.46);
    for(let j=0;j<3;j++){
      const curl=step?.lift??pulseAt(d.phase,1.93+s*.66+.34*j,10);
      hook(bone,8,x-2,y-6+7*j,x+38+14*curl,y-18+13*j,x+50-j*5-30*curl,y-49+12*j-12*curl);
    }
    hook(ash,22,21,32,-3,75,-61,63);
    hook(bone,10,-23,62,-42,67,-63,62);
  });
  b(mulberry,-98,0,-10,-41,39,-26,44,0,39,26,-10,41);
  for(let j=0;j<3;j++)hook(blush,9,-26+j*13,15,-49+14*j,0,-47+14*j,-24);
  at(37+t*5+10*spread,0,.13*swayAt(beat,1.79),()=>{
    p(ash,-43,0,-4,-39,30,-24,51,0,30,24,-4,39);
    pair(()=>{
      p('#dbb291',-22,18,21,13,31,22,10,30,-17,36,3,24);
      fleck(blush,16,10,6);
      hook(flesh,9,29,8,62,52+17*spread,78,15+t*16+25*spread);
      hook(bone,10,35,12,49,26+11*spread,54,9+13*spread);
    });
    p('#e35168',-23,0,0,-8,29,0,0,8);
  });
}
function gate(d:Brush){
  const {t,bone,at,pair,oval,ring,p,b,cord,hook,fleck,halo}=d;
  const silk='#523267';
  const open=pulseAt(d.phase,2.54,3);
  pair(s=>{
    p(ash,18,0,-2,42,-71,52,-113,31,-74,24,-105,0);
    hook(silk,24,-17,19,-60,28,-98,13);
    const x=38+9*t+17*open,y=76-7*t*s+15*open;
    cord(silk,17,-8,26,-27,59,x,y);
    at(x,y,-.13*t+.42*open-.16*swayAt(d.phase,s),()=>{
      oval(mulberry,0,0,22,15);
      for(let i=0;i<5;i++){
        const flex=pulseAt(d.phase,1.03+.25*i+s*.17,6);
        hook(blush,7,6,5*i-10,37+11*flex,11*i-27,56-4*(i-2)**2-16*flex,i*14-47-17*flex);
      }
      fleck('#ffbdae',4,0,7);
    });
    p(bone,12,27,-7,47,-66,46,-90,77,-53,61,5,63,38,32);
  });
  b(silk,-49,0,8,-37,47,-32,71,0,47,32,8,37);
  oval(night,37,0,27);
  ring('#a271b7',4,37,0,26);fleck('#cf92ff',44,0,15);halo('#b589f9',46,0,35);
  if(d.phase===undefined)ring('#c792f6',3,77,0,28+6*t,44+4*t);
  else{
    // A thin slit opens between the palms. Both orbiting lights
    // stay on the changing ellipse as the fingers let it close.
    const x=77+12*open,rx=5+29*open,ry=31+24*open;
    halo('#ac60ed',x,0,54*open+9);
    ring('#c792f6',3,x,0,rx,ry);
    for(let i=0;i<2;i++){
      const angle=2*d.phase+i*Math.PI;
      fleck('#faddff',x+rx*Math.cos(angle),ry*Math.sin(angle),4+3*open);
    }
  }
}
function vent(d:Brush){
  const {t,bone,at,e,ring,p,l,hook,halo}=d;
  const heat=d.phase===undefined?0:Math.cos(d.phase);
  p('#97303e',-104,-24,-73,-64,-21,-75,46,-58,89,-31,91,26,33,63,-25,76,-72,62,-97,35);
  for(let j=0;j<9;j++)at(-1,0,j*.698,()=>{
    p(j%2?'#bb424a':'#d75d54',56,-18,84,-20,60,-7,73,15,51,23);
  },1,.79);
  e(night,0,0,69,56);
  ring(mulberry,7,0,0,66,55);ring('#f46953',3,0,0,72,59);
  halo('#f33735',0,0,50+17*heat);e('#ffa462',0,0,18+6*t+6*heat,12+5*t+4*heat);
  for(let i=0;i<12;i++)at(0,0,i*.524,()=>{
    const snap=d.phase===undefined?0:Math.sin(d.phase-i*Math.PI/3);
    hook(i%2?bone:'#ffb688',14,62,0,49,8+9*snap,32+7*t+13*snap,2+7*snap);
  },1,.82);
  for(const j of [-1,1])l(blush,3,-94,18*j,-73,15*j,-55,31*j);
}
const lava='#f36229',kiln='#88332e';
function tower(d:Brush){
  const {t,gold,glow,at,pair,oval,p,l,cord,hook}=d;
  const phase=d.phase??d.stride;
  oval(kiln,-12,0,73,58);
  pair(s=>{
    const step=d.stride===undefined?undefined:golemStep(d.stride,s);
    const heat=pulseAt(phase,2.46+s*.93,5);
    const lift=step?step.curl:heat;
    const x=54+(step?31*step.swing:13*t*s),y=81-15*lift;
    fire(d,-20,50,-.25+.14*swayAt(phase,1+s),1.28+.47*heat);
    cord(lava,41,-20,39,9,y+3,x,y);
    talons(d,x,y-3,-.21-.22*lift,1.33,lava,glow);
    oval(lava,-19,49+9*lift,38,27,.5-.3*lift);
    l(glow,5,-47,57,-18,48+9*lift,-2,66,14,60,x-7,y+5);
    hook('#ff922f',14,-20,51,-55,55,-91-17*heat,34+12*lift);
    // Two seats carved into the heated ridge.
    p(kiln,15,0,9,36,-51,35,-69,13,-64,0);
    p(ash,5,6,-2,27,-46,27,-52,6);
    l('#a85534',5,-35,8,-38,15,-33,26);
    l('#d78449',3,-8,7,-12,16,-8,26);
    l('#e4924f',5,10,2,-60,2,-60,25,-48,33);
  });
  at(51+4*t,0,.11*swayAt(phase,.87),()=>{
    pair(()=>{
      cord(kiln,15,-3,25,-36,55,-63,28,-34,13);
      hook('#ffb135',14,-38,12,-13,8,-19,33);
      l('#f8873c',4,-7,26,-32,49,-52,27);
    });
    p(kiln,-23,-27,13,-36,48,-21,58,0,48,21,13,36,-23,27);
    pair(()=>{
      p(lava,-23,18,-4,3,32,10,0,20,6,29);
      p(glow,11,21,29,10,40,14,27,21);
      hook(glow,10,41,18,53,40,32,44);
      l(glow,4,54,2,43,7,48,17);
    });
    l(gold,5,-24,0,-6,-3,15,2,29,0);
  });
}
function legate(d:Brush){
  const {t,bone,glow,at,pair,e,oval,p,b,l,cord,hook,gem}=d;
  const red='#cd3247',wine='#712339';
  const w=wingBeat(d.phase,2,.45);
  pair(s=>{
    const reach=pulseAt(d.phase,2.83+.54*s,5);
    const hem=15*w.tip+8*s*w.bank;
    at(-9,35,.16*t+.17*w.sweep,()=>{
      p(wine,25,0,-12,67,-109,107+hem,-67,58,-120,63+hem*.64,-61,29,-105,8+hem*.29,-49,0);
      for(let i=0;i<3;i++)hook(red,12,13,8,-27,19+i*17,-104-i%2*14,10+i*47+hem*(.29+.35*i));
      l(blush,3,13,0,-8,59,-85,95+hem*.8);
    },1+.1*w.fan,1-.36*w.fold);
    const x=57+13*t*s+23*reach;
    cord(wine,22,-12,29,12,70,x,65-12*reach);
    talons(d,x,65-12*reach,-.36-.44*reach,.86,red);
    oval(red,5,43,31,23,.42);
    hook(ash,11,21,53,-3,82,-38,69);
    hook(red,8,19,55,-12,102,-51,87);
  });
  b(wine,-112,0,-21,-38,34,-31,48,0,34,31,-21,38);
  for(let i=0;i<3;i++)p(red,26-i*22,0,-11-i*22,-17,-46-i*22,0,-11-i*22,17);
  at(45+6*t-4*w.tip,0,.1*w.bank,()=>{
    p(red,-41,0,-11,-36,24,-34,56,-10,58,10,24,34,-11,36);
    pair(()=>{
      hook(ash,17,-1,22,27,51,-21,85);
      hook(bone,8,1,57,-2,69,-21,85);
      p(wine,35,6,-3,4,-28,43,14,24);
      p(ash,37,9,7,24,18,28,42,18);
      e(glow,29,17,8,4,-.41);
      hook(bone,7,42,14,58,18,63,24);
    });
    p(wine,25,0,46,-7,54,0,46,7);
    gem(glow,5,0,8);
  });
}
study('doomherald','Legion','hooded herald','purple standard and sounding horn',22,herald);
study('abyssal_flayer','Legion','stalking flayer','split bone cheeks and hooked fingers',22,flayer);
study('hellgate_caller','Legion','gate summoner','ivory horns and fanned red fingers',25,gate);
study('rift_maw','Legion','anchored nest','a tooth-lined fissure in a red rock bed',22,vent);
study('pyre_titan','Legion','walking siege tower','two saddle wells and curling ram horns',60,tower);
study('archfiend_legate','Legion','winged field officer','pennant wings and high hooked horns',33,legate);
