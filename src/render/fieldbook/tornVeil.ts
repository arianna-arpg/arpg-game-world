import {study} from './passThirteen';
import {footfall,processionStep,pulseAt,swayAt} from './livingMotion';
import {firelight,shedEmber} from './vigilMotion';
import type {Brush} from './portraitInk';
import {cranium,ribs,limbs} from './bladeCourt';
import {lamp} from './evensong';

const grave='#80a1bb',mint='#a8f5cf',teal='#658f86',pearl='#ece8d3',wood='#82553e',plum='#814059',amethyst='#9069bf',blue='#86cbdc',iron='#68657c',storm='#afa0ef',fire='#ff8434',coal='#4d2731',red='#c44930';
// Chipped strips, long torn tips. The hem bends with the cast.
function shroud(d:Brush,col:string,ends:number[]){
  const {t,p,shade,tint,hook}=d;
  for(let i=0;i<ends.length;i++){
    const y=(i-(ends.length-1)*.5)*20,x=-ends[i];
    // The root stays pinned. Long strips trail the shorter ones.
    const wave=d.phase===undefined?Math.sin(i+t):Math.sin(d.phase+i+x*.012);
    const dy=y*1.23+wave*15;
    p(i%2?col:shade(col,.34),20,y*.5,-25,y-13,x*.61,dy-6,x,dy,-46,y+12,-16,y+15);
    hook(tint(col,.4),5,-19,y,-56,y+4,x+5,dy);
  }
}
function cowl(d:Brush,col:string,light:string,x:number,turn:number,width=1){
  const {at,dark,tint,shade,p,pair,fleck,hook}=d;
  at(x,0,turn,()=>{
    p(col,-56,0,-24,-33,21,-39,43,-13,43,15,18,35,-25,30);
    p(dark,-4,0,18,-27,41,-17,46,0,37,19,14,25);
    pair(()=>{
      hook(tint(col),6,39,20,3,20,-23,3);
      p(shade(col),-19,22,0,5,10,20,-36,41);
      fleck(light,27,10,4.5);
    });
  },width);
}
function bound(d:Brush){
  const {t,bone,ring,hook}=d;
  shroud(d,grave,[134,100,152,92,116]);
  ribs(d,-8,3,.86);
  limbs(d,s=>[41+s*t*18,49,-.13*t],()=>{
    ring(iron,5,1,0,12);
    for(let j=-1;j<=1;j++)hook(bone,5,10,j*5,24,j*11,31,j*6+3);
  });
  for(let j=0;j<4;j++){
    const pull=pulseAt(d.phase,j*.58,4);
    ring('#b5cadd',4,-38-21*j,3*j*swayAt(d.phase,.44*j),13,j%2?9:5+4*pull);
  }
  cowl(d,'#547089','#9ff4ff',25,.1*t);
}
function blade(d:Brush){
  const {t,bone,gold,at,pair,oval,l,cord,hook}=d;
  shroud(d,'#775791',[110,59,94,62,110]);
  pair(s=>at(-8,16,s*.34*t+.15*swayAt(d.phase,s*.74),()=>{
    cord(iron,12,-13,0,-22,40,48,62);
    oval(bone,44,61,11,9);
    l(gold,5,38,46,55,74);
    hook(pearl,13,48,61,108,90,144,7);
    hook('#ab97df',5,48,66,90,84,117,47);
    if(d.phase!==undefined){
      // Trace the quadratic cutting edge from hilt to tip.
      const u=(d.phase/(Math.PI*2)+(s>0?0:.5))%1,v=1-u;
      d.fleck('#faf1ff',48*v*v+216*v*u+144*u*u,61*v*v+180*v*u+7*u*u,7*Math.sin(Math.PI*u));
    }
  }));
  pair(()=>hook('#c3a6dc',13,24,20,-1,61,-64,68));
  cowl(d,'#594476','#ffa86e',28,.1*t);
}
function harvest(d:Brush,great:boolean){
  const {t,bone,gold,at,pair,p,cord,hook,gem}=d;
  shroud(d,great?'#633047':'#ae6276',great?[98,131,77,115,86]:[97,135,64]);
  pair(()=>{
    p(plum,14,8,-21,48,great?-81:-52,48,-49,24);
    hook('#ce8690',6,-54,33,-27,41,5,14);
  });
  if(great)ribs(d,-4,3,.87);
  const tilt=great?.19*swayAt(d.phase,1.3):.27*pulseAt(d.phase,2.7,6);
  limbs(d,s=>[s<0?20+16*t:34-12*t,s<0?61:51,.14*t+(s<0?tilt:0)],s=>{
    if(s<0){
      cord(wood,8,-101,0,68,0);
      hook(great?pearl:iron,great?22:18,57,3,123,2,110,great?-128:-82);
      hook(great?iron:pearl,6,58,9,114,-3,112,great?-93:-61);
      gem(gold,60,0,14);
    }else{
      for(let j=-1;j<=1;j++)hook(bone,5,9,j*4,26,j*8,32,j*11+4);
    }
  });
  if(great){
    p('#4b2339',-29,0,-13,-35,18,-44,55,-34,67,0,49,41,3,38);
    at(30,0,.11*t-tilt,()=>cranium(d,'#ef9188',.93));
    pair(()=>hook(plum,13,23,34,-22,40,-42,0));
  }else {
    hook('#bf7987',14,1,-29,-83,-65,-140,-38+11*t+19*swayAt(d.phase,1));
    cowl(d,plum,gold,24,-.13*t,.98);
  }
}
function sexton(d:Brush){
  const {t,oval,l,cord}=d;
  shroud(d,teal,[133,81,94,57]);
  for(let i=0;i<3;i++)l('#abb899',5,-17-i*17,-34+5*i,-4-i*16,3,-17-i*17,31);
  limbs(d,s=>[27+s*t*18,52,.29*t+.35*swayAt(d.phase,s*1.18)],s=>{
    if(s>0){
      cord(wood,5,0,0,23,0);lamp(d,57,0,mint,1.36);
      if(d.phase!==undefined)d.halo(mint,57,0,18+24*pulseAt(d.phase,2.1));
    }
    else for(let i=0;i<3;i++)oval('#88786c',11*i,-i*i,10-i,9-i);
  });
  cowl(d,'#486a65',mint,22,.08*t);
}
function skull(d:Brush){
  const {t,glow,at,hook}=d;
  for(let i=-1;i<=1;i++){
    const x=i===0?-125:-84;
    const flare=pulseAt(d.phase,i*1.77,4),tip=22*swayAt(d.phase,i*.9+1.2);
    hook(fire,22+12*flare,8,16*i,-58,24*i+t*19,x-24*flare,i*42+tip);
    hook(glow,12,-4,17*i,-52,23*i+t*16,x+13-17*flare,i*39+tip);
  }
  at(32+6*t,0,.14*t,()=>cranium(d,fire,1.25));
}
function rot(d:Brush){
  const {t,at,pair,p,cord,hook}=d;
  shroud(d,'#704795',[71,123,62,140,112]);
  pair(s=>{
    p(amethyst,6,23,-44,33,-84,76+11*s*t,-32,57,27,45);
    for(let i=0;i<3;i++)hook('#c8a9ea',4,-12,31+i*6,-47,46,-81,75-i*6+11*t*s);
  });
  ribs(d,-13,3,.89);
  const raise=pulseAt(d.phase,1.3,3),x=44+21*raise,y=59-18*raise;
  cord(iron,9,2,32,x-1,y);
  at(x,y,.24*t-.53*raise,()=>cranium(d,mint,.49));
  cowl(d,'#624287','#eebeef',24,.16*t);
}
function bombard(d:Brush){
  const {t,bone,glow,pair,oval,p,l,cord,hook}=d;
  const phase=d.stride??d.phase;
  for(let j=-2;j<=2;j++){
    const pressure=pulseAt(phase,2.4+.56*j,6);
    const x=(j%2?-112:-136)-20*pressure,y=j*(39+10*pressure);
    hook(red,(j===0?24:17)+6*pressure,-8,j*14,-69,j*24+t*9,x,y);
    if(phase!==undefined){
      hook(fire,4+6*pressure,-30,j*17,-79,j*27+t*8,x,y);
      d.halo(fire,x,y,7+22*pressure);
    }
  }
  oval(coal,-30,0,53,46);
  pair(s=>{
    hook(fire,10,-69,11,-21,4,0,27);
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const x=57+(step?27*step.reach:22*s*t);
    cord(red,29,8,28,-2,63,x,58);
    oval(red,-13,41,35,29);
    for(let j=-1;j<=1;j++)hook(bone,7,x-6,58+j*8,x+24,58+j*10,x+25,51+j*7);
    hook(bone,17,19,26,-16,60,-45,87);
  });
  p(red,-22,0,11,-37,51,-28,68,0,47,32,5,38);
  pair(()=>{
    p(coal,19,24,28,7,54,10,37,20);l(glow,5,32,14,45,12);
    hook(fire,7,24,9,1,19,-6,3);
    hook(bone,7,45,24,63,27,69,11);
  });
  p(coal,51,0,58,-11,67,0,59,11);
}
function double(d:Brush){
  const {t,gold,at,pair,oval,p,l,cord,hook,fleck}=d;
  // A fallback for the owner-shaped summon. Shadows trail the familiar face.
  const {phase}=d;
  const vanish=pulseAt(phase,3.23,5);
  if(phase!==undefined){
    // Let a darker impression of the face slip away down the shroud.
    const trail=(phase/(2*Math.PI)+.76)%1;
    d.c.save();
    d.c.globalAlpha*=.58*Math.sin(trail*Math.PI)**2;
    at(-18-102*trail,24*swayAt(phase,.84),.19*t,()=>{
      oval('#302744',0,0,45,35);
      pair(()=>fleck('#d0c6ff',18,14,6));
    });
    d.c.restore();
  }
  shroud(d,'#494066',[121,75,94,66,142]);
  ribs(d,-12,3,.91);
  pair(s=>{
    const x=31+17*t*s+10*swayAt(phase,1.1*s);
    cord(iron,13,-12,33,-25,51,x-3,53);
    at(x,55,.29*t*s-.24*vanish,()=>{
      oval('#413653',0,0,13);
      if(s>0){l(gold,5,10,-10,10,10);p('#a69fc7',14,-5,74,-17,53,3,11,6)}
      else for(let i=0;i<4;i++)at(12,0,i*1.57+(phase??0),()=>p('#aaaac6',0,-6,23,-7,3,7));
    });
  });
  at(-10*vanish,0,.21*swayAt(phase,.22),()=>{
    oval('#342d45',22,0,41,38);
    pair(()=>fleck('#e1d6ff',42,15,6+3*vanish));
    hook(iron,7,12,31,-12,4,12,-31);
  });
  pair(()=>hook('#9584bf',6,14,33,-8,49,-49,24));
}
function volts(d:Brush){
  const {t,glow,at,pair,p,l}=d;
  const tip=-119-16*t;
  pair(s=>{
    p(amethyst,18,11,-27,32,-81,35,-48,21,tip,34+s*t*14,-31,4);
    p(storm,1,17,-26,33,-68,65,-36,57,-77,93+s*t*12,20,54,-8,51,44,19);
    const charge=pulseAt(d.phase,s*1.52,6);
    l(glow,4+4*charge,8,25,-35,54+13*charge,-17,51,-64,85+9*t*s);
    if(charge>.02)d.halo('#bdd7ff',-64,85+9*t*s,36*charge);
  });
  at(16+7*t,0,.1*t,()=>{
    p('#6861a7',-55,0,-2,-47,49,-37,72,0,49,37,-2,47);
    p('#372758',4,0,43,-34,66,0,43,34);
    pair(()=>{l(storm,4,-5,5,42,33,65,0);l(glow,4,31,15,52,6)});
  });
}
function pyre(d:Brush){
  const {t,bone,gold,glow,at,pair,oval,p,cord,hook,fleck,gem,halo}=d;
  const beat=d.phase??d.stride,flare=pulseAt(beat,2.3,5),kindle=pulseAt(beat,3.84,4);
  const hem=13*swayAt(beat,1.27);
  processionStep(d,wood,43);
  p('#d39b51',-104,-43+hem,-39,-51,17,-29,26,0,17,38,-36,50,-104,32+hem,-82,-4+hem*.7);
  pair(s=>{
    hook(bone,21,-11,23,-44,30,-92,34+s*(12*t+hem*.8));
    const x=37+s*14*t+(s>0?15*flare:23*kindle),y=56+10*flare;
    cord('#df9440',19,-13,28,-5,52,x,y);oval(bone,x,y,12);
    if(s>0)at(x,y,-.14*t-.18*flare,()=>{
      cord(wood,8,-98,0,41,0);pair(()=>hook(gold,6,34,0,60,25,75,3));
      const f=firelight(d),tip=93+13*f.lift+22*flare,bend=9*t+18*f.lean;
      hook(fire,25+10*flare,44,0,61,-13+9*f.curl,tip,bend);
      if(beat!==undefined){
        hook(glow,12,47,0,63,-6,tip-19,bend*.7);
        shedEmber(d,tip,bend,2.3,65,6);shedEmber(d,tip,bend,4.9,48,4);
      }
      fleck(glow,49,0,10);halo(fire,53,0,31+28*flare);
    });
    else{
      if(beat!==undefined){
        const f=firelight(d,2);
        hook(fire,11+12*kindle,x+13,y,x+28,y+8*f.curl,x+34+27*kindle,y+13*f.lean);
      }
      fleck(glow,x+14,y,9+4*kindle);halo(fire,x+14,y,23+19*kindle);
    }
  });
  cowl(d,'#f2bf70',fire,14,.11*t+.19*(flare-kindle));
  p('#b6532e',4,0,-29,17,-18,0,-35,-12);gem(glow,-8,0,7);
}
function piper(d:Brush){
  const {t,dark,bone,gold,at,pair,l,cord,hook,fleck}=d;
  shroud(d,'#63949f',[94,68,124,73,99]);
  pair(s=>{
    hook(blue,15,12,33,-14,60,-81,62+s*t*12);
    cord('#cee7de',7,-7,21,-8,66,49-10*t*s,55+5*s);
  });
  cowl(d,blue,'#bffbff',13,.07*t);
  at(66,5,.2*t,()=>{
    cord('#88b7bf',9,0,-77,0,64);
    for(let i=-3;i<4;i++)fleck(dark,0,17*i,3);
    for(const j of [-1,1]){
      l(bone,8,-18,j*51,1,j*42);
      for(let i=0;i<3;i++){
        const lift=pulseAt(d.phase,i*.83+j*1.5,9);
        l(bone,4,-4,j*(36+i*8),6-10*lift,j*(31+i*8-7*lift));
      }
    }
    l(gold,5,-5,64,5,64);
    if(d.phase!==undefined)for(let i=0;i<2;i++){
      const u=(d.phase/(Math.PI*2)+i*.5)%1;
      fleck(mint,14*Math.sin(u*4),65+48*u,6*Math.sin(u*Math.PI));
    }
  });
}
study('gravebound_shade','Spirit','gravebound shade','torn shroud and trailing fetters',18,bound);
study('blade_wraith','Spirit','blade wraith','twin sweeping blades',18,blade);
study('harvester','Spirit','harvester','skull beneath a deep hood and long scythe',28,d=>harvest(d,true));
study('lesser_reaper','Spirit','lesser reaper','split tail and hooked blade',17,d=>harvest(d,false));
study('sexton_shade','Spirit','sexton shade','earth clods and swinging wick light',18,sexton);
study('raging_spirit','Spirit','cinderskull','three tapered flame trails',11,skull);
study('decay_wraith','Spirit','decay wraith','shredded sleeves and a little skull',16,rot);
study('bombard_demon','Upright','bombard demon','five pressure spines and ember channels',16,bombard);
study('shadow_self','Spirit','shadow self','trail of shadow and violet gaze',17,double);
study('voltaic_shade','Spirit','voltaic shade','prismatic hood and split arcs',17,volts);
study('pyre_acolyte','Upright','pyre acolyte','saffron mantle and living flame',17,pyre);
study('wraith_piper','Spirit','wraith piper','sea glass flute and trailing sleeves',17,piper);
