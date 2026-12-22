import {study} from './passFourteen';
import type {Brush} from './portraitInk';
import {cycleProgress,footfall,processionStep,pulseAt,swayAt} from './livingMotion';
import {cranium,ribs,limbs} from './bladeCourt';


const rag='#54414a',bruise='#62414b',iron='#556073',steel='#a6b3c2',grave='#ded0ab',fog='#94ebe1',plum='#594576',ice='#ccf9ff';
// Both ghouls hunt low. The charnel feeder plants its hands wide,
// the ravenous one leads with the right shoulder and rakes forwards.
function corpse(d:Brush,kind:number){
  const {t,dark,glow,at,pair,tint,shade,e,oval,p,b,l,cord,hook,fleck}=d;
  const wretch=kind===0,eater=kind===1,rush=kind===2,sick=kind===3;
  const skin=['#849571','#9d976a','#ad775f','#95a549'][kind],stain=shade(skin,.34);
  // Hands pull the low feeders forward. The ravenous one loads its long
  // arm before the shorter hand catches up. Keep both hands down at rest.
  const phase=d.stride??d.phase;
  const grasp=wretch?pulseAt(d.phase,2.61,4):0;
  const clutch=wretch?pulseAt(d.phase,3.57,6):0;
  const dart=rush?pulseAt(phase,1.94,6):0;
  const taste=eater?pulseAt(phase,2.2,9):0;
  const heave=sick?pulseAt(phase,3.8,4):0;
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride-(rush&&s===1?.53:wretch&&s<0?.41:0),s,0);
    const lift=step?.lift??0;
    const leg=step?-step.reach*(sick?15:wretch?22:10):phase===undefined?10*s*t:0;
    const back=sick?-49:rush?-87:-67;
    at(back+leg,26+6*lift,(rush?-.25:.31)+.18*lift,()=>{
      cord(stain,sick?23:14,-22,9,29,-11);
      p(rag,-4,-8,46,-27,50,7,1,10,-11,1);
      for(let j=-1;j<=1;j++)l(skin,4,-18,9+5*j,-29,10+7*j);
    });
    const stretch=pulseAt(wretch?undefined:d.phase,s===1?1.65:4.2,8);
    const q=step?step.reach*(eater?34:rush&&s===-1?26:wretch&&s>0?31:18)
      :phase===undefined?s*19*t:wretch?(s>0?35*grasp-22*clutch:-16*grasp+13*clutch):11*stretch;
    const x=(wretch?(s>0?89:37):eater?37:rush?(s<0?93:6):50)+q;
    const y=(wretch?51-14*grasp*s+7*clutch:eater?87:rush?(s>0?87:48):70)-lift*(eater?21:13)+4*stretch;
    const u=(eater?-49:rush&&s<0?14:-30)+(phase===undefined?0:q*.42);
    const v=(eater?63:rush&&s>0?75:53)+6*lift;
    p(stain,-25,9,u-14,v-10,u+6,v+14,17,32,9,13);
    cord(skin,sick?18:11,u,v,x,y);
    p(skin,u-11,v-9,u+13,v-17,u+6,v+9,u-11,v+10);
    l(grave,4,u+3,v+3,x-6,y+3);
    at(x,y,(s===1&&rush?.66:eater?-.46:0)+.15*t+.35*lift-.18*stretch-.29*grasp*s+.33*clutch,()=>{
      oval(stain,0,0,11,10);
      for(let j=-1;j<=1;j++){
        // The long hand opens wide, then grips from little finger to thumb.
        const curl=wretch&&s>0?pulseAt(phase,3.43+.19*j,8):0;
        const joint=j*(8+5*grasp-2*curl);
        cord(skin,5,5,j*5,18,joint);
        hook(grave,5,17,joint,34-5*curl,12*j+8*grasp*j,35-18*curl,(11+11*grasp-6*curl)*j-7-3*curl);
      }
    });
  });
  const w=sick?65:wretch?32:39;
  b(stain,-95,4,-63,-w,0,-w-13,32,-19,21,w,-50,w+6);
  p(skin,-67,-5,-36,-w+6,16,-w+5,29,18,-18,w,-51,w-9);
  for(let j=0;j<4;j++)oval(tint(skin),-59+14*j,4*Math.sin(j),6,7);
  if(sick){
    for(const [x,y,r] of [[-52,-35,26],[-21,20,23],[-47,44,12],[-11,-48,13],[-64,3,17],[13,43,9],[-29,-13,10]]){
      const size=r*(1+.24*pulseAt(phase,3.25+.043*x-.021*y,6));
      oval('#6c7736',x,y,size);
      fleck('#d1e560',x+2,y,size*.83);fleck(glow,x+size*.2,y-size*.32,size*.23);
    }
  }else{
    const side=rush?-1:1;
    for(let j=0;j<3;j++)hook(grave,7,-15-j*14,2,-4-j*14,side*18,-18-j*13,side*36);
    if(wretch)l(rag,8,-40,-36,-29+6*grasp,9,-64,27+10*swayAt(phase,1.3));
    if(rush)for(let j=0;j<4;j++)hook(bruise,15,-4-12*j,15,-30-15*j,38,-46-19*j,43-j*8);
  }
  at((wretch?21+12*grasp:eater?11:rush?49:34)+9*t+15*dart+6*taste-9*heave,sick?11:rush?-9:-4,(wretch?-.25+.42*grasp:rush?.18:.05)+.14*t,()=>{
    p(skin,-39,-5,-18,-31,18,-27,39,-11,35,16,7,30,-22,24);
    pair(()=>{e(dark,14,15,10,7,-.29);fleck(wretch?fog:sick?glow:'#ffb984',17,14,4)});
    hook(tint(skin),6,0,1,-25,1,-31,-10);
    const x=eater?48+6*taste:rush?61-12*dart:37;
    p(bruise,21,-9,x-5,-17,x,0,x-11,17,22,11);
    if(sick)hook('#cee063',12,30,0,48,-8,65+16*heave,4+t*13+7*swayAt(phase,1.6));
    else for(let j=-1;j<=1;j++)hook(grave,6,27,j*8,x-6,j*9-6,x+2,j*10);
    if(eater)hook('#ad4f58',9,41,8,59+12*taste,22,69+7*t+22*taste,5+11*swayAt(phase,1.81));
  });
}
function revenant(d:Brush){
  const {t,dark,at,pair,layer,oval,p,l,cord,hook,fleck,gem}=d;
  const beat=d.phase??d.stride;
  const ward=pulseAt(d.phase,2.14,4),riposte=pulseAt(d.phase,3.8,5);
  processionStep(d,iron,48);
  pair(s=>{
    const billow=14*s*swayAt(beat,1.12)+8*riposte;
    const fold=18*t*s+billow;
    p('#394352',14,5,-26,39,-148,62+fold,-87,26,-98,16+billow*.44);
    hook('#6e8593',9,-16,22,-68,38,-136,51+fold);
    p(iron,-54,4,-36,42,-6,58,23,29,21,0);
    l(steel,6,-43,5,-22,36,7,44);
    const x=33+13*s*t+(s<0?37*ward-10*riposte:14*riposte-19*ward);
    const y=64+(s<0?-14*ward:9*ward);
    cord(iron,19,-11,30,-19,62,x,y);
    oval(steel,-14,47,23,18);
    if(s<0)layer('board',()=>at(x,y+21,t*.19-.79*ward+.17*riposte,()=>{
      p(iron,-69,-17,32,-30,62,1,29,32,-66,17);
      p('#778797',-50,-12,28,-21,50,0,28,21,-50,11);
      l(steel,6,-55,0,44,0);l(steel,5,5,-23,5,24);gem(fog,6,0,13);
      if(ward>.01)d.halo(fog,6,0,25*ward);
    }));
    else at(x,y,.23*t+.36*ward-.29*riposte,()=>{
      cord(rag,7,-25,0,23,0);p(steel,15,0,33,-9,111,0,33,9);
      l(ice,3,21,0,98,0);l(iron,7,16,-19,16,18);oval(steel,0,0,13);
    });
  });
  layer('head',()=>at(28-10*ward,0,t*.09-.18*ward+.19*riposte,()=>{
    oval(iron,0,0,43,38);
    p(steel,-12,-35,27,-33,49,0,27,33,-12,35,5,0);
    p(dark,9,-30,22,-21,28,0,22,21,9,30,16,0);
    pair(()=>{fleck(fog,18,16,4);l(iron,3,29,9,34,6);l(iron,3,26,17,33,13)});
    l('#ced8d9',5,-34,0,8,0);
  }));
}
function caller(d:Brush){
  const {t,bone,at,pair,oval,ring,p,b,cord,hook,fleck}=d;
  const beat=d.phase??d.stride,invoke=pulseAt(d.phase,3.27,3);
  processionStep(d,rag,42);
  pair(s=>{
    const fold=13*s*swayAt(beat,1.33)+12*invoke;
    p('#846a48',17,2,6,39,-66,48,-104,58+14*t*s+fold,-77,24,-112,9+fold*.58,-35,0);
    p('#bca87c',8,23,-65,37,-113,16+9*t*s+fold*.58,-50,3);
  });
  ribs(d,-29,3,.92);
  limbs(d,s=>[s<0?72-20*t-19*invoke:32+16*t+24*invoke,s<0?49:64+10*invoke,.18*t-.26*invoke],s=>{
    if(s<0)for(let i=-1;i<=1;i++)hook(bone,5,5,4*i,24,9*i,31,8*i-7+12*i*invoke);
    else{
      cord('#6e5240',7,-118,0,70,0);
      ring(bone,5,54,0,21);fleck(fog,54,0,9+7*invoke);
      for(let i=-1;i<=1;i++){
        const note=pulseAt(beat,3.27+.5*i,14);
        const x=89-i*i*8+10*note,y=(29+11*invoke)*i;
        hook(bone,7,57,0,69,24*i,x,y);
        if(note>.01)d.halo(fog,x,y,23*note);
        if(d.phase!==undefined){
          const u=cycleProgress(d.phase,2.82+.5*i)*4;
          if(u<1){
            const c=d.c;c.save();c.globalAlpha*=Math.sin(Math.PI*u)**2;
            ring(fog,2,x,y,6+22*u);c.restore();
          }
        }
        fleck(ice,x,y,5+4*note);
      }
    }
  });
  at(21-6*invoke,0,t*.12+.24*invoke,()=>{
    b(grave,-76,0,-33,-43,13,-41,42,0,13,41,-34,44);
    oval(rag,8,0,30,33);at(11,0,0,()=>cranium(d,fog,.8));
    pair(()=>hook('#b2986c',10,13,33,-21,47,-54,6));
  });
}
function wight(d:Brush){
  const {t,bone,at,pair,p,hook,halo}=d;
  const beat=d.phase??d.stride,freeze=pulseAt(d.phase,3.14,4);
  processionStep(d,plum,39);
  pair(s=>{
    for(let j=0;j<3;j++){
      const y=13+j*17,z=y*1.5+14*t*s+19*s*swayAt(beat,1.88-.44*j)+9*freeze;
      const billow=10*s*swayAt(beat,.9-.29*j);
      p(j===1?'#8470ac':plum,15,y*.32,-40,y+12,-159+26*j,z,-68,y-7+billow,-28,0);
      hook('#aba3d9',5,-23,y-1,-70,y-1+billow,-159+26*j,z);
    }
  });
  ribs(d,-15,4,.87);
  limbs(d,s=>[s<0?22-17*t+34*freeze:62+12*t-21*freeze,s<0?69:51,.23*t-.42*freeze],s=>{
    if(s<0){
      p(steel,5,-6,15,-8,46,-9,92,4,25,5,12,8);
      hook(ice,6,10,4,66,9,92,4);
      if(beat!==undefined){
        // Let the edge ice over from guard to point, then thaw in place.
        for(let i=0;i<5;i++){
          const r=pulseAt(beat,2.26+.37*i,9);
          if(r<.012)continue;
          const x=25+14*i;
          halo(fog,x,5,23*r);
          d.gem(ice,x,5,12*r,1.34);
        }
      }
    }else for(let j=-1;j<=1;j++)hook(bone,6,3,3*j,20,12*j,39-7*freeze,(12+7*freeze)*j-11);
  });
  at(18,0,.16*t-.25*freeze,()=>{
    p(plum,-65,0,-11,-38,24,-39,40,0,17,37,-26,34);
    at(13,0,0,()=>cranium(d,ice,.93));
    hook('#867bb0',14,-12,-26,-9,21,-37,33);
    pair(()=>halo(fog,30,13,13));
  });
}
study('deadwake_gravewretch','Upright','gravewretch','one reaching hand and a broken shroud',16,d=>corpse(d,0));
study('charnel_ghoul','Upright','charnel ghoul','low crawl and splayed arms',18,d=>corpse(d,1));
study('deadwake_ghoul','Upright','ravenous ghoul','lopsided pounce and exposed teeth',19,d=>corpse(d,2));
study('deadwake_plague_bearer','Upright','plague bearer','hunched back with swollen plague sacs',24,d=>corpse(d,3));
study('deadwake_revenant_knight','Upright','revenant knight','sealed visor and long kite shield',24,revenant);
study('deadwake_bonecaller','Upright','bonecaller','ochre shroud and ivory summoning fork',18,caller);
study('deadwake_grave_wight','Upright','grave wight','ragged indigo train and icy knife',18,wight);
