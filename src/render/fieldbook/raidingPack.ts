import {study} from './passSixteen';
import type {Brush} from './portraitInk';
import {goblinFace} from './goblinVanguard';
import {packFace} from './riftClock';
import {footfall,golemStep,processionStep,pulseAt,swayAt} from './livingMotion';
import {soundWaves} from './soundWaves';

const hide='#774432',bronze='#b67a3e',iron='#65616a',steel='#b4b2ae',wine='#a33a32';
function chief(d:Brush){
  const {t,bone,gold,at,pair,oval,ring,p,l,cord,hook,gem}=d;
  const green='#94b53f';
  const beat=d.phase??d.stride;
  const beckon=pulseAt(d.phase,1.82,14)+.9*pulseAt(d.phase,2.92,15);
  const sweep=pulseAt(d.phase,3.64,5);
  processionStep(d,hide,47);
  pair(s=>{
    const x=43+s*19*t+(s>0?16*sweep:24*beckon)+8*s*swayAt(d.stride);
    const hem=13*t*s+18*swayAt(beat,1.42*s);
    p('#76312c',12,2,-14,51,-89,55+14*t*s+10*swayAt(beat,.8*s),-76,33,-130,22+hem,-56,1);
    hook('#dd8c3d',9,-14,23,-54,45,-114,23+hem);
    cord(green,17,-19,19,-23,56,x,59);
    oval(hide,-25,45,24,21);
    p(bronze,-48,38,-28,27,-3,37,-2,53,-30,64);
    l(gold,5,-41,39,-29,56,-9,50);
    at(x,59,.27*t+(s>0?.64*sweep:-.51*beckon),()=>{
      if(s>0){
        l(gold,7,11,-16,11,16);hook(steel,19,13,1,85,15,104,-39);
        hook(bone,5,20,5,87,10,104,-39);
      }else for(let j=-1;j<=1;j++)hook(bone,6,7,6*j,28,10*j,35-19*beckon,8*j-8-9*beckon);
      oval(green,0,0,15,13);
    });
  });
  oval(hide,-32,0,38,39);l(bronze,7,-51,-29,-30,0,-48,31);
  at(25+4*t+8*beckon,0,.1*t-.24*beckon+.25*sweep,()=>{
    goblinFace(d,green);
    l(wine,12,-12,-32,-25,-1,-12,31);
    pair(()=>{l(gold,4,-14,29,-24,5);ring(gold,4,-25,44,6)});
    gem('#ffbf54',-19,0,12);
    hook(wine,19,-19,0,-60,-23,-105,13+18*t+29*swayAt(beat,1.24));
  });
}
function ravager(d:Brush){
  const {t,dark,bone,at,pair,e,oval,p,b,l,cord,hook,fleck}=d;
  const moss='#578349',brow='#98ae61';
  pair(s=>{
    const x=38+s*23*t;
    oval(hide,-50+s*t*12,32,28,18);
    cord(moss,24,-28,21,-19,62,x,65);
    p(iron,-55,43,-29,22,0,27,13,52,-13,76,-42,68);
    l(steel,5,-46,43,-24,60,-7,65);
    if(s<0)for(const j of [-1,1])hook(bone,12,-26+j*13,55,-22+j*14,72,-29+j*15,94);
    at(x,65,.36*t,()=>{
      if(s>0){
        cord(hide,9,-69,0,62,0);
        p(iron,38,-20,79,-28,67,-6,90,31,58,44,17,34,37,7);
        hook(steel,13,20,31,61,50,91,27);l(bronze,7,48,-11,56,14);
      }
      oval(hide,0,0,19,17);
      for(let j=-1;j<=1;j++)l(brow,7,2,8*j,19,7*j);
    });
  });
  oval(moss,-14,0,55,49);
  l(hide,14,-41,-29,-29,16,-5,45);
  l(wine,8,-50,-25,-34,-25,-23,9);
  at(30+6*t,0,.12*t,()=>{
    pair(()=>hook(bone,22,-12,25,-56,70,-87,52));
    p(moss,-43,0,-18,-36,22,-37,49,-24,58,0,49,24,22,37,-18,36);
    pair(()=>{
      p(dark,0,27,19,7,36,12,26,24);fleck('#ffad55',24,15,5);
      hook(brow,9,20,11,-2,19,-19,34);
      hook(bone,12,40,22,66,30,74,5);
    });
    b('#3f613d',16,-4,28,-13,47,-9,50,9,22,13);
    pair(()=>e(dark,38,6,4,3));
    p(wine,-42,-4,-21,-14,11,-4,-12,0,0,7,-31,12);
  });
}
function troll(d:Brush){
  const {t,dark,bone,glow,at,pair,e,oval,p,b,l,cord,hook,fleck}=d;
  const fern='#517e68',rock='#718788',moss='#92ab56';
  const beat=d.phase??d.stride;
  const lean=pulseAt(d.phase,2.22,4),catchUp=pulseAt(d.phase,3.13,9);
  pair(s=>{
    const step=d.stride===undefined?undefined:golemStep(d.stride,s);
    if(step){
      const x=-71+25*step.reach,y=48-9*step.lift;
      cord('#3d5e53',21,-35,27,x,y);oval(fern,x,y,22,15);
    }
    const x=48+(step?26*step.swing:s*23*t)-s*(20*lean-11*catchUp);
    const y=77+11*lean-8*(step?.curl??0);
    cord(fern,35,-25,15,-40,78,x,y);
    oval(fern,-28,57,38,32);
    hook('#7aab82',11,-30,76,1,88,x,y);
    at(x,y,.22*t+.35*lean-.19*catchUp+.21*swayAt(d.stride,1.24),()=>{
      if(s>0){
        cord(hide,10,-89,0,48,0);
        p(rock,32,-28,61,-42,85,-19,79,32,44,37,25,14);
        p('#95aaa2',32,-23,60,-36,78,-21,58,-10);
        l(iron,6,54,-16,46,8,61,17);
      }
      oval(fern,0,0,25,23);
      for(let j=-1;j<=1;j++)hook(bone,8,11,11*j,33,11*j,36,11*j-5);
    });
  });
  b('#3d5e53',-100,-7,-58,-65,36,-62,51,0,38,59,-53,62,-88,32);
  for(const [x,y,k] of [[-43,31,17],[-57,-21,16],[-73,5,13],[-16,-41,15],[-23,0,12]]){
    const raise=pulseAt(d.phase,2.36-x*.016,6);
    const tip=y*(1.56+.38*raise)+9*swayAt(beat,1.1-x*.019);
    oval(moss,x,y,k+6+3*raise,k+2*raise);
    hook('#aec3ac',k,x,y,x-17,y*1.3,x-37-13*raise,tip);
  }
  at(25+t*8+9*lean,0,.13*t-.24*lean+.1*swayAt(d.stride,.8),()=>{
    pair(()=>hook(fern,18,-3,23,-24,58,-62,59));
    b(fern,-53,0,-21,-46,44,-36,51,-11,51,31,3,43,-39,30);
    pair(()=>{
      e(dark,21,22,12,8);fleck(glow,25,21,5);
      hook('#84a478',13,15,12,-14,26,-27,16);
      hook(bone,12,31,29,64,36,73,12);
    });
    b('#77a686',-6,-6,36,-7,65,-19,81,0,64,18,21,10);
    pair(()=>e('#365547',58,8,5,3));
    for(const j of [-1,0,1])l('#355c54',3,-17+9*j,-8,-23+9*j,5);
  });
}
function pack(d:Brush,n:number){
  const {t,dark,bone,gold,at,pair,tint,e,oval,p,b,l,cord,hook,gem}=d;
  const butcher=n===1,archer=n===2,howl=n===3,pelt=['#b77f48','#a6693d','#c89652','#e0ac64'][n],mane=butcher?'#553233':'#6e412c';
  const h=butcher?1.14:archer?.84:1;
  const prowler=n===0,beat=howl||prowler||archer?d.phase??d.stride:undefined;
  const bow=archer&&beat!==undefined;
  const draw=bow?pulseAt(d.phase,3,4):0;
  // In the living pose the arrow occupies the gap beside the muzzle.
  // Both paws, both ends of the string and the shaft share these anchors.
  const grip=107+14*draw+7*t,line=-31-7*swayAt(beat,1.75)*(1-draw);
  const nock=grip-47-45*draw,gripY=line+14;
  const tip=grip-25-17*draw,top=line-80+9*draw,bottom=line+102-8*draw;
  const bark=howl?pulseAt(d.phase,1.85,19)+.86*pulseAt(d.phase,2.44,21):0;
  const sniff=prowler?pulseAt(d.phase,2.12,14)+.8*pulseAt(d.phase,3.03,19):0;
  const trail=swayAt(beat,1.62),tail=20*trail-19*bark;
  if(beat!==undefined){
    // One centreline keeps the lighter streak inside the tuft at full sweep.
    const tip=21+34*t+tail;
    hook(mane,20,-56,0,-104,-17+8*trail,-121,tip);
    hook(pelt,10,-56,0,-104,-17+8*trail,-121,tip);
  }else{
    hook(mane,17,-56,0,-104,-17,-121,21+34*t);
    hook(pelt,10,-60,0,-102,-14,-112,12+30*t);
  }
  pair(s=>{
    const flex=prowler?pulseAt(d.phase,2.4+.79*s,7)+.56*swayAt(d.stride,.8*s):0;
    const aimX=bow?(s<0?nock:grip):(s<0?13-12*t:90+13*t);
    const x=archer?aimX:howl?39+16*t*s-11*bark:butcher?47+20*t*s:68+24*t*s+16*flex;
    const y=bow?(s<0?-line:gripY):(archer?54:64)*h+10*bark+7*flex;
    if(beat!==undefined&&d.stride!==undefined){
      const step=footfall(d.stride+Math.PI/2,s,0);
      const foot=-55+29*step.reach,heel=41-10*step.lift;
      cord(pelt,15,-35,21,foot,heel);
      oval(hide,foot,heel,25,13,.33-.49*step.lift);
    }else oval(hide,-55-13*s*t,25+11*bark,25,13,.33);
    if(bow)cord(pelt,14,-13,19,s<0?-16:74,65,s<0?x:grip,s<0?y:gripY);
    else cord(pelt,butcher?23:14,-13,19,-12,y,x,y);
    oval(pelt,-21,40*h,29*h,19*h,.32);
    for(const [a,b] of [[-32,39],[-17,46],[-9,36]])e(mane,a,b*h,4);
    if(s>0&&n!==0&&!bow)at(x,y,.18*t+.22*trail+.25*bark,()=>{
      if(butcher){
        cord(hide,9,-40,1,67,0);
        p(iron,21,-14,53,-15,80,-23,90,20,24,35);
        l(steel,8,32,28,85,16);e(dark,73,-10,5);
      }else if(archer){
        cord(hide,7,2,-102,32,-57,9,0,16,39,-27,68);
        l(bone,2,2,-102,-46,-4,-27,68);l(bronze,5,-69,-4,67,-4);gem(bone,67,-4,16);
      }else{
        b(bronze,-27,2,27,16,57,-23,96,6,53,33,12,24);
        oval(gold,76,-5,14,31,-.54);e(hide,78,-5,10,25,-.54);
        hook(bone,5,3,16,36,29,66,9);
      }
    });
    if(bow)return;
    oval(pelt,x,y,14*h,12*h);
    for(let j=-1;j<=1;j++)hook(bone,5,x+7,y+j*6,x+23,y+j*(10+5*flex),x+(prowler?34:22)-8*flex,y+j*(8+6*flex)-6+9*flex);
  });
  oval(pelt,-24,0,55,39*h);
  if(bow){
    cord(hide,7,tip,top,grip,line-49,grip,line,grip,gripY,grip,bottom-31,tip,bottom);
    l(bone,2,tip,top,nock,line);l(bone,2,nock,line,tip,bottom);
    oval(pelt,grip,gripY,11,10);
    for(let j=-1;j<=1;j++)l(bone,3,grip+4,gripY+4*j,grip+11,gripY+4*j);
  }
  if(butcher){l(hide,16,-34,-32,-28,33);l(wine,5,-49,-23,-43,25)}
  if(archer)for(let i=0;i<3;i++)hook(bone,10,-7,-21,-48,-47,-96,-58+i*12+11*swayAt(beat,.3*i+1.5));
  for(let j=-2;j<=2;j++){
    const flare=howl?pulseAt(d.phase,2.3+.17*Math.abs(j),5):0;
    hook(j%2?mane:howl?'#ae6939':'#905537',howl?24:17,12,j*9,-36,j*22,
      -(howl?120:92)+5*j*j-11*flare,j*((howl?32:20)+11*flare)+9*swayAt(beat,1.5+.29*j));
  }
  at(30+(howl?13:6)*t+11*bark+13*sniff,howl?-6:bow?11:0,.12*t+(prowler?.25:.09)*trail-.17*draw,()=>{
    pair(()=>{p(mane,-31,29,-36,54,-7,44,1,28);p(pelt,-30,34,-31,48,-11,40)});
    packFace(d,pelt,mane);
    hook(tint(pelt),7,11,0,-6,3,-22,-8);
    if(howl){
      pair(()=>hook(bone,8,-9,26,-28,50,-49,43));
      p(dark,26,-7,47,-11-6*bark,51+6*bark,0,47,11+6*bark,24,9);
      l('#df8371',5,31,0,44+6*bark,0);
      soundWaves(d,'howl',51+6*bark,'#ffd39a');
    }
  },n===0?.9:1);
  if(bow){
    l(bronze,5,nock,line,nock+121,line);gem(bone,nock+121,line,16);
    oval(pelt,nock,line,11,9);
    for(let j=-1;j<=1;j++)l(bone,3,nock+4,line+4*j,nock+11,line+4*j);
  }
}
study('goblin_chief','Upright','goblin chief','scarlet headband and a torn command cloak',16,chief);
study('orc_ravager','Upright','orc ravager','red brow stripe, tusks and broad axe',24,ravager);
study('troll_mauler','Upright','troll mauler','mossy spines, wide fists and stone maul',37,troll);
study('gnoll_prowler','Upright','gnoll prowler','forward reach and long pale claws',18,d=>pack(d,0));
study('gnoll_butcher','Upright','gnoll butcher','dark ruff and heavy cleaver',22,d=>pack(d,1));
study('gnoll_longshot','Upright','gnoll longshot','a sheaf of arrows and a short bow',18,d=>pack(d,2));
study('gnoll_howler','Upright','gnoll howler','pale flaring mane and open war horn',20,d=>pack(d,3));
