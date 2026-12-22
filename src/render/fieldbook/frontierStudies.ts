import {study} from './passSeven';
import {hoofPose,swingTrunk} from './herdMotion';
import {cycleProgress,footfall,processionStep,pulseAt,swayAt} from './livingMotion';
import {firelight,shedEmber} from './vigilMotion';
import type {Brush} from './portraitInk';
import {sketch} from './art';
import {soundWaves} from './soundWaves';
const root='#8d603b',leaf='#597531',reed='#daa55e',ember='#fd823e',coal='#482933',russet='#995039',ash='#68565e',glass='#b3e0df',silt='#94765a';
function horned(d:Brush,chase:boolean){
  const {c,t,bone,at,pair,p,l,cord,hook,gem}=d;
  const id=chase?'beastkin_chaser':'beastkin_earthshaker';
  if(chase)for(let j=-1;j<=1;j++)at(-21,-31,j*.34,()=>{
    cord(root,6,-58,0,18,0);gem(bone,-69,0,16);
  });
  sketch(c,id,t);
  pair(()=>{
    hook(bone,chase?12:19,14,26,-17,78,chase?-68:28,chase?79:91);
    l('#b65033',5,34,11,31,26);
  });
  at(41+t*11,57,.18*t,()=>{
    cord(root,9,-82,0,54,0);
    if(chase)for(let j=-1;j<=1;j++)hook(bone,7,32,0,72,31*j,96,15*j);
    else{
      p(ash,22,-23,72,-28,77,35,22,33);
      l(bone,4,39,-16,63,1,42,22,38,-12);gem(ember,49,1,9);
    }
  });
}
export function snake(d:Brush,nest:boolean,grown=false){
  const {t,dark,bone,at,pair,oval,ring,b,cord,hook,fleck,gem}=d;
  const dance=grown?(d.stride??d.phase):undefined;
  if(nest){
    const phase=d.stride??d.phase;
    const guard=pulseAt(phase,1.4,3);
    const rock=swayAt(d.stride,.6);
    at(0,0,.13*rock,()=>{
      ring(leaf,29,-19,1,66-6*guard,51+3*guard);
      ring('#92b166',18,-21,-2,62-6*guard,51+3*guard);
      for(let i=0;i<3;i++){
        const stir=pulseAt(phase,i*1.6,12);
        oval(bone,-11-i*14+3*stir,21*i-21,21,13,.2*t+.21*stir);
      }
      cord(leaf,26,-28,54,74-12*guard,46,39,4);
    });
  }else{
    for(let j=-1;j<2;j++){
      const fold=swayAt(dance,.85*j+1.8);
      hook(j?'#a1b58a':'#c8c8a2',18,13,j*8,-54,j*43+t*28+9*swayAt(dance,j*.85),
        -131+11*fold,54*j+12*t+31*fold);
    }
    oval(leaf,0,0,61,49);
    const sweep=swayAt(dance,1.2);
    pair(s=>at(23+14*s*sweep,45,t*.25*s+.27*s*sweep,()=>{
      if(grown){
        d.b('#69864c',-58,-15,-20,-18,11,-8,17,4,-10,14,-34,8);
        d.p('#e6d4a2',-19,8,0,-9,28,-9,51,1,77,26,40,12,34,18,20,9,14,15,4,8);
        d.l('#fff3cf',4,-6,-4,22,-9,54,4,70,21);
        for(let i=0;i<3;i++)d.oval('#95ab64',-31+i*11,-2,10,9);
        return;
      }
      cord(root,8,-42,0,22,0);hook('#e3e7db',14,17,0,60,1,73,12);
    }));
  }
  at(40,nest?12*swayAt(d.stride,1):5*swayAt(dance,.8),
    t*.13+(nest ? .18*swayAt(d.stride??d.phase,.7) : -.19*swayAt(dance,1.2)),()=>{
    b('#85ad68',-40,0,-16,-36,53,-15,53,15,-16,36);
    pair(()=>{fleck(dark,14,13,6);hook(bone,9,36,8,56,22,61,9)});
    gem(leaf,-11,0,16);
  });
}
export function harvest(d:Brush,n:number,reedless=false){
  const {t,dark,bone,gold,at,pair,e,oval,p,l,cord,hook,fleck,halo}=d;
  if(n===2){
    pair(s=>{
      for(const j of [-1,1]){
        const foot=d.stride===undefined?undefined:footfall(d.stride,s,j===1?0:1);
        const move=foot?27*foot.reach:d.phase===undefined?s*9*t:0;
        hook(root,12,j*32,19,j*68+(foot?move*.5:0),48,j*73+move,82-15*(foot?.lift??0));
      }
    });
    oval(russet,0,0,76,67);
    for(let j=-2;j<=2;j++)oval('#dd8338',4,j*19,69-6*j*j,25,-.08*j);
    hook(leaf,14,-55,0,-91,7,-86+12*swayAt(d.phase,1.4),-41+12*swayAt(d.phase,.6));
    pair(()=>p(coal,29,8,14,31,45,22));
    l(coal,8,50,-22,38,-11,56,0,45,9,49,24);
    halo(ember,40,0,20+t*12+32*pulseAt(d.phase,2,6));
    return;
  }
  const puppet=n===1,bird=n===0&&reedless;
  const beat=bird?d.phase??d.stride:undefined;
  const call=bird?pulseAt(d.phase,1.37,32)+pulseAt(d.phase,1.97,32)+pulseAt(d.phase,2.57,32):0;
  pair(s=>{
    if(bird&&d.stride!==undefined){
      const step=footfall(d.stride,s,0),x=-52+34*step.reach,y=76-19*step.lift;
      cord(root,8,-22,17,-32,49,x,y);
      for(let j=-1;j<=1;j++)hook(reed,4,x,y,x+14,y+7*j,x+22,y+10*j);
    }
    const tug=puppet?27*pulseAt(d.phase,s*1.5,10):bird?13*swayAt(beat,s*.75)-10*call:0;
    cord(root,10,-12,0,1,72,12+t*s*13-tug,96-tug);
    for(let j=-1;j<=1;j++)hook(reed,5,12+t*s*13-tug,92-tug,14+10*j-tug,98-tug,
      8+j*(14+10*call)-tug,116-tug);
    if(puppet)for(let j=0;j<3;j++){
      hook(leaf,9,-20,11*j,-76,70*j+t*23,-124+j*18,38*j+14*s*t-16*swayAt(d.phase,s+j*.83));
    }
    else for(let j=0;j<4;j++)hook('#3e3843',22,-13,19,-37,33+j*9,-113+17*j,
      j*27+t*s*19+13*s*swayAt(beat,.72+j*.45)+19*pulseAt(bird?d.phase:undefined,2.1+j*.19,5));
  });
  cord(root,17,-89,0,34,0);
  for(let j=-2;j<3;j++)hook(puppet?leaf:reed,9,-8,6*j,-53,j*14,-91,26*j);
  if(!puppet){
    if(!reedless)at(58,53,-.25+t*.12,()=>{
      for(let j=-2;j<=2;j++){
        cord(reed,9,9*j,-26,9*j,33-7*j);e(dark,9*j,-25,3);
      }
      l(root,5,-24,0,23,0);
    });
    const glance=bird?.46*pulseAt(d.phase,5.39,19)-.38*pulseAt(d.phase,.39,26)+.14*swayAt(d.stride,0):0;
    at(0,0,glance,()=>{
      oval('#443640',13,0,44,36);oval(dark,33,0,29,27);
      if(bird&&d.phase!==undefined){
        soundWaves(d,'shriek',84,'#edd897');
        hook('#927967',10,47,0,67,-1-14*call,79,9-24*call);
      }
      hook('#b6a189',24,46,0,98,-4,79,19);pair(()=>fleck(gold,44,14,5));
    });
  }else{
    for(let j=-2;j<3;j++)hook('#a9bc56',11,27,0,0,21*j,-48,36*j);
    at(31,0,.36*swayAt(d.phase,.63),()=>{
      oval(bone,0,0,29,23);pair(()=>e(dark,9,10,9,4,.53));
      l(root,3,-19,0,0,-5,13,0);
    });
  }
}
function caldera(d:Brush,crook:boolean){
  const {t,dark,gold,glow,at,pair,oval,ring,p,b,cord,hook,fleck,gem,halo}=d;
  const beat=d.phase??d.stride;
  const gather=crook?pulseAt(beat,3.14):0;
  const turn=t*.17+.24*swayAt(beat,.8);
  const gripX=51+9*t+17*gather,gripY=50+8*swayAt(beat,1.4);
  processionStep(d,coal,46);
  pair(s=>{
    const call=pulseAt(beat,s>0?1.5:4.64,4);
    const x=crook&&s>0?gripX:51+s*t*9+19*call;
    const y=crook&&s>0?gripY:50+10*call;
    hook(crook?ash:russet,38,8,16,-44,49,-96+s*t*6,38+s*t*12);
    cord(russet,15,3,15,4,56,x,y);
    fleck(ember,x,y,9+4*call);
    if(beat!==undefined){
      halo('#ff8d44',x,y,9+25*call);
      shedEmber(d,x,y,s,49,5);
    }
  });
  const hem=14*swayAt(d.stride,.87);
  b(crook?coal:russet,-113,-26+hem,-2,-49,39,-19,39,26,-27,41,-111,18+hem);
  if(crook){
    // Fix the shaft under the palm, then carry the hook and its fire as one.
    const live=beat!==undefined;
    at(live?gripX:32,live?gripY:54,turn,()=>at(live?-19:0,0,0,()=>{
      cord(ash,10,-119,0,37,0,72,-18,78,21,51,24);
      fleck(glow,56,18,10+5*gather);halo(ember,56,16,32+20*gather);
      if(live){
        for(let j=0;j<3;j++){
          const u=cycleProgress(beat,1.65*j);
          const heat=Math.sin(Math.PI*u)**2;
          fleck(glow,103-47*u,42-24*u+13*Math.sin(u*Math.PI),7*heat);
        }
      }
    }));
    for(let j=-1;j<=1;j++)hook(root,10,-8,j*15,-48,28*j,-82,j*11);
    oval(ash,27,0,40,31);oval(dark,44,0,25,20);
    pair(()=>fleck(ember,53,9,4));
  }else{
    const answer=beat===undefined?0:pulseAt(2*beat,4.6,5);
    ring(ember,7,-26,0,28+4*answer,33+6*answer);
    p(glow,-7,0,-42,14,-38,-13);gem(russet,-26,0,10);
    oval(coal,35,0,30,24);
    for(let j=-2;j<=2;j++){
      const fire=firelight(d,j);
      hook(ember,11,25,8*j,11,19*j+7*fire.lean,-15-t*17-12*fire.lift-11*answer,26*j+7*fire.curl);
    }
    pair(s=>{
      fleck(glow,41,11,5);
      for(let j=0;j<4;j++){
        const lit=pulseAt(beat,(s>0?1.5:4.64)-.39*(3-j),9);
        fleck(gold,-45+25*j,49+12*Math.sin(j+t)+12*lit,4+5*lit);
      }
    });
  }
}
function elephant(d:Brush){
  const {t,dark,bone,pair,oval,p,b,l,cord,hook,fleck}=d;
  const phase=d.stride??d.phase;
  pair(s=>{
    for(const j of [-1,1]){
      const step=hoofPose(d,s,j,23,12*t*s);
      oval('#615242',40*j-14+step.reach,phase===undefined?49:59-11*step.lift,23,20);
    }
    const fan=11*swayAt(phase,s*.47);
    b(silt,4,16,-39-fan,64,24,103+fan,57,41,51,13);
    hook(bone,15,61,24,138,62,129,12);
  });
  oval('#716044',-27,0,78,61);
  for(let j=-1;j<=1;j++)p(silt,-81,j*25,-45,j*25-19,-13,j*26,-37,21*j+17);
  for(const [x,y,r] of [[-50,-35,18],[-26,-25,15],[-40,24,19],[-65,15,9]])oval(leaf,x+3*swayAt(phase,x*.06),y,r,r*.7);
  pair(()=>{hook('#735143',18,32,39,21,84,-13,67);hook('#c19b6d',8,39,38,26,67,14,73)});
  oval(silt,44,0,45,46);pair(()=>fleck(dark,68,26,6));
  if(phase!==undefined)swingTrunk(d,silt,'#62493a',67,26,110,.62,1.05,-1.45);
  else{
    cord(silt,26,67,0,120,15*t,161,50*t+18,151,75*t+29);
    for(let i=0;i<4;i++)l('#62493a',3,86+12*i,-9+6*i*t,85+12*i,9+6*i*t);
  }
}
function garrote(d:Brush){
  const {t,glow,oval,ring,cord,hook,fleck}=d;
  for(let j=-3;j<4;j++)hook(j%2?leaf:'#82a343',14,0,5*j,-34,28*j,-128+12*Math.abs(j),j*23+t*16+15*swayAt(d.phase,j*.77));
  for(let j=-2;j<3;j++)hook(root,11,1,7*j,55,43*j,78-15*Math.abs(j),40*j+t*12+19*swayAt(d.phase,1+j*.8));
  const cinch=pulseAt(d.phase,1.3,4);
  cord(root,8,0,0,55,-14,73-13*cinch,5);
  ring(reed,6,86+t*8-17*cinch,5,27+t*9-15*cinch,36-8*t-17*cinch);
  oval(leaf,-3,0,24);fleck(glow,1,0,10);
}
function khamsin(d:Brush,lyre:boolean){
  const {t,bone,glow,at,pair,oval,ring,p,l,cord,hook,gem}=d;
  if(lyre){
    p(silt,-97,-39,-28,-56,38,-36,41,37,-33,54,-97,33);
    for(let j=-1;j<=1;j++)gem(glass,-74-15*pulseAt(d.phase,(j+1)*2.094),j*24,46);
    oval(ash,1,0,47,41);gem('#efffff',-23,0,24);
    pair(()=>cord(glass,10,66,71,1,68,-31,55,-43,0));
    cord('#708d91',9,53,-74,53,74);
    for(let j=-1;j<=1;j++){
      const offset=(j+1)*2.094, pluck=pulseAt(d.phase,offset,10);
      const x=12+21*t*j, y=33*j+13*pluck*Math.cos(10*((d.phase??0)-offset));
      if(d.phase===undefined)l(bone,3,-32,y,53,y);
      else l(bone,3,-32,33*j,x,y,53,33*j);
      gem([ember,'#8bdcea',glow][j+1],x,y,20+8*pluck);
    }
  }else{
    for(let j=0;j<5;j++)at(0,0,j*1.257+.64*t+2*(d.phase??0),()=>{
      hook(reed,26,28,6,67,64,116,12);
      gem(glass,62,25,27,.46);
    },1+.12*swayAt(d.phase,j*1.257),1+.27*swayAt(d.phase,j*1.257+.8));
    oval(reed,0,0,54);
    for(let j=0;j<3;j++)ring(bone,7,3,0,19+12*j,14+12*j,.6*t-(d.phase??0),j,j+4.8);
  }
}
study('beastkin_earthshaker','Upright','ground priest','ram horns and rune maul',24,d=>horned(d,false));
study('beastkin_chaser','Upright','tribal chaser','swept horns and throwing spears',20,d=>horned(d,true));
study('skinshed_dervish','Beast','molting dancer','pale cast skin',18,d=>snake(d,false));
study('brood_coiler','Beast','living clutch','eggs inside the coil',23,d=>snake(d,true));
study('crowfeather_piper','Upright','crow scarecrow','feather mantle and reed pipes',20,d=>harvest(d,0));
study('vine_marionette','Tree','vine puppet','straw arms and root strings',19,d=>harvest(d,1));
study('tithe_gourd','Mass','walking offering','carved gourd on vine feet',19,d=>harvest(d,2));
study('cinder_chorister','Upright','fire singer','spark wreath and brand',19,d=>caldera(d,false));
study('ember_shepherd','Upright','vent keeper','glowing slag crook',20,d=>caldera(d,true));
study('mireback_tusker','Beast','mire elephant','mossy plates and long trunk',40,elephant);
study('liana_garrote','Tree','liana snare','contracting loop',20,garrote);
study('khamsin_dervish','Spirit','whirling storm','glass fins and grit',19,d=>khamsin(d,false));
study('glasschanter','Construct','sand harp','three suspended voices',21,d=>khamsin(d,true));
