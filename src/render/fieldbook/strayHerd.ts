import {hoofPose} from './herdMotion';
import {footfall,pulseAt,swayAt} from './livingMotion';
import {study} from './passTwentyOne';
import type {Brush} from './portraitInk';

const hide='#794333',fur='#aa7050',horn='#edd4a6',soot='#3a292c';
export function cattle(d:Brush,wild:boolean){
  const {t,pair,b,wash,hook,cord,oval,fleck,e,at,ring,l,dark}=d;
  const coat=wild?hide:'#b88453';
  const phase=wild?d.stride??d.phase:undefined;
  const lash=swayAt(phase,1.38),toss=wild?pulseAt(d.phase,2.7,7):0;
  const y=12+15*t+27*lash;
  cord(coat,6,-83,0,-134,-14+18*lash,-125,y);
  hook(soot,10,-125,y,-129,y+8,-112-14*lash,y+23);
  pair(s=>{
    for(const x of [-57,26]){
      if(phase===undefined){
        oval(soot,x+s*t*13,48,21,12,.21*s*t);
        continue;
      }
      const {reach,lift}=hoofPose(d,s,Math.sign(x),27,0);
      cord(coat,18,x,21,x+reach,61-12*lift);
      oval(soot,x+reach,61-12*lift,21,12,.4*lift);
    }
  });
  b(coat,-119,2,-84,-58,-29,-54,22,-71,61,-23,54,48,3,63,-97,48);
  wash(wild?'#92523d':'#d2a16c',-97,-14,-56,-61,33,-48,21,-13,-71,-5);
  pair(s=>{
    if(wild){
      for(let j=0;j<5;j++)hook(j%2?fur:'#4e2d2d',18,45,7+j*9,-24,5+j*11,-69+j*9,13+j*13+5*t*s+7*swayAt(phase,j*.37));
    }else hook('#946739',8,5,32,-56,63,-86,31);
  });
  if(!wild){
    cord('#74452c',14,0,-76,-17,0,0,76);
    l('#e1b67e',6,-3,-74,-19,-2,-4,74);
    pair(()=>{ring('#463432',4,0,68,11,8);l('#714427',5,-4,46,-47,40)});
  }
  at(58+5*t+10*toss,0,.08*t+.23*toss-.1*lash,()=>{
    pair(()=>{
      hook(soot,19,-15,18,-13,53,-39,52);
      if(wild){
        cord('#a66a45',14,3,22,-7,73,24,94);
        hook(horn,22,19,91,64,111,84,48);
      }else hook(horn,16,11,25,19,83,62,79);
    });
    b(wild?'#693130':'#c69962',-40,-6,-8,-39,25,-29,60,-22,62,23,2,39,-37,19);
    oval(wild?soot:'#654035',52,0,17,26);
    pair(()=>{e('#231721',56,11,5);fleck(wild?'#f8a346':dark,24,21,6);hook(wild?fur:'#e6be83',6,24,15,-6,30,-23,21)});
    if(wild)hook(fur,10,14,0,-5,0,-32,6+11*swayAt(phase,1.95));
  });
}
export function hen(d:Brush,wild:boolean){
  const {t,pair,hook,b,at,oval,e,p,l,dark,cord}=d;
  const tan=wild?'#bb844a':'#d39b64',pale=wild?'#f5d294':'#efcc94';
  const beat=d.stride??d.phase;
  const peck=pulseAt(d.phase,1.65,24)+.83*pulseAt(d.phase,wild?2.42:2.68,28);
  const alert=pulseAt(d.phase,4.77,7);
  for(let j=-2;j<=2;j++){
    const fan=j*(wild?8:4)*alert+9*swayAt(beat,.4*j+.72);
    hook(j%2?tan:pale,wild?26:19,-42,j*8,-90,19*j+t*7,wild?-124:-106,j*(wild?30:15)+7*t+fan);
  }
  pair(s=>{
    if(!wild&&d.stride===undefined)return;
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const reach=step?(wild?28:21)*step.reach:0;
    const foot=beat===undefined?12*t*s:reach;
    const y=(wild?64:54)-13*(step?.lift??0);
    cord('#e8b367',6,11,21,31+foot,y);
    for(let j=-1;j<=1;j++)hook(horn,5,31+foot,y,48+reach,y+4+j*8,52+(beat===undefined?10*t*s:reach),y+3+11*j);
  });
  oval(tan,-16,0,74,49);
  const flush=.37*alert+.22*swayAt(d.stride,1.05);
  pair(()=>at(11,34,wild?-.39-.25*t-flush:-.06*t-.14*alert-.08*swayAt(d.stride,.84),()=>{
    b(pale,22,0,-13,wild?33:21,-87,2,-45,-14);
    l('#ae7241',5,-69,3,-34,13,2,9);
    if(wild)for(let j=0;j<3;j++)hook('#ecb967',9,-14,j*5,-59,3+j*7,-93,12*j);
  }));
  // Hold the gaze between little forward thrusts, two per running cycle.
  const bob=7*(pulseAt(d.stride,.45,7)+pulseAt(d.stride,Math.PI+.45,7));
  at(47+7*t+15*peck-6*alert+bob,3*t,-.09*t+.35*alert+.12*swayAt(d.phase,.95),()=>{
    oval(pale,0,0,35,33);p('#edb344',29,-11,62,0,29,11);
    for(let j=0;j<3;j++)oval(wild?'#a73425':'#bd4934',-17+j*14,0,11,j*3+9);
    pair(()=>e(wild?soot:dark,16,19,wild?6:5));
  },1-.09*peck);
}
function aurochs(d:Brush){cattle(d,true)}
function feral(d:Brush){hen(d,true)}
function dog(d:Brush){
  const {t,pair,b,cord,hook,at,oval,l,fleck,gold}=d;
  hook('#896747',18,-62,0,-117,10+t*16,-139,-26+t*16);
  pair(s=>{
    for(let j=-1;j<=1;j+=2){
      const x=j*(58-12*t*s);
      cord('#745845',17,j*26,16,x*.79,47,x+4,46);oval('#ddbe86',x+9,46,13,8);
    }
  });
  b('#8a6e51',-99,-9,-58,-43,-6,-24,28,-45,55,0,26,40,-43,32,-92,28);
  hook('#5e483c',16,14,0,-36,-7,-83,4);
  pair(()=>hook('#e4d4a7',21,36,11,19,37,-7,31));
  l('#473332',9,29,-37,15,0,29,37);
  fleck(gold,26,27,8);
  at(59,3*t,.14*t,()=>{
    b('#957752',-42,-7,-14,-34,15,-25,56,-9,51,14,6,25,-30,29);
    pair(()=>{hook('#4d342a',19,-4,14,-10,39,-31,32+9*t);fleck(soot,15,16,6)});
    hook('#ecd19d',12,46,4,20,-2,5,-1);
    oval(soot,52,0,10,12);
  });
}
export function flock(d:Brush,kind:'ewe'|'bell'|'sheep'){
  const {t,at,pair,e,oval,l,ring,b,hook,fleck,dark,gold,glow}=d;
  const lead=kind==='bell',broken=kind==='ewe',wool=broken?'#dfd1b4':'#eee2c9';
  pair(s=>{for(const x of [-54,22])oval('#56483c',x+12*t*s,46,14,10)});
  e('#baa887',-19,0,87,59,0,4);
  for(let j=0;j<13;j++){
    const a=j*6.283/13;
    e(wool,-21+64*Math.cos(a),41*Math.sin(a),26,23+.9*t);
  }
  e(broken?'#f0e2c6':'#fcf1d9',-21,-3,63,44);
  pair(()=>{
    for(let i=0;i<3;i++)ring('#d8c6aa',5,-67+i*32,16+12*(i%2),11,9,.27,.2,3.7);
    if(broken)hook('#89745e',15,-74,34,-54,63,-18,28);
  });
  at(59+5*t,0,.14*t,()=>{
    pair(()=>{
      oval('#a59780',-10,33,27,10,.5+.2*t);
      if(broken||lead){
        const r=lead?34:24,end=broken?2.2:3.65;
        ring('#67422c',lead?21:15,4,49,r,r,.28,-2.84,end);
        ring(lead?'#c88b4a':'#a88969',lead?14:9,4,49,r,r,.28,-2.84,end);
        ring(horn,4,4,49,r-2,r-2,.28,-2.62,end-.39);
        if(lead)for(let j=0;j<5;j++)at(4,49,j*.7-.83,()=>l('#875739',3,27,0,40,0));
      }
    });
    b(lead?'#554338':'#887762',-38,-5,-21,-30,15,-29,45,-13,46,14,9,31,-26,25);
    oval('#59473f',31,0,16,17);
    pair(()=>{e(dark,36,7,3);fleck(broken?gold:dark,12,18,5.7)});
    for(let j=-1;j<=1;j++)e(wool,-21,j*12,12+Math.abs(j)*4,11);
  });
  if(lead){
    l('#854237',9,31,-28,10,1,33,32);
    at(19,3,.39*t,()=>{
      fleck('#815024',-40,0,9);
      b('#d89a3c',0,0,-1,14,-26,15,-38,24,-38,-24,-24,-15,-3,-14);
      l(glow,5,-31,-15,-31,14);
      hook('#f2ca65',6,-9,-9,-13,-17,-28,-9);
    });
  }
}
function bell(d:Brush){flock(d,'bell')}
function ewe(d:Brush){flock(d,'ewe')}
study('feral_aurochs','Chattel','feral bull','long ochre horns and a ragged forelock',33,aurochs);
study('feral_hen','Chattel','feral hen','flared hackles, outstretched wings and long tail fans',12,feral);
study('shepherds_hound','Chattel','lost sheepdog','a worn collar beneath a cream ruff',18,dog);
study('the_bellwether','Chattel','lead ram','a swinging bell between ringed horn curls',30,bell);
study('broken_ewe','Chattel','broken ewe','split fleece, amber eyes and weathered horns',16,ewe);
