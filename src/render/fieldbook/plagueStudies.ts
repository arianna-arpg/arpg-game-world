import {study} from './passEight';
import {cycleProgress,footfall,gripPoint,hoofStep,processionStep,pulseAt,stokerPump,swayAt,threadFlow} from './livingMotion';
import type {Brush} from './portraitInk';
import {next} from './pageForty';
import {osseinBow} from './retainedMotion';
import {render} from './art';
import {chain} from './omensStudies';
const rust='#985c37',pewter='#96a2aa',bronze='#ab7d40',moss='#7c8448',sage='#94a58d',wine='#783142';

function plague(d:Brush,n:number){
  const {t,dark,bone,gold,at,pair,tint,shade,e,oval,ring,p,b,l,cord,hook,fleck,halo}=d;
  if(n===1){
    const {stride,phase}=d,beat=stride??phase;
    const heave=pulseAt(phase,3.8,7)+.66*pulseAt(stride,1.6);
    pair(s=>{
      const pull=stride===undefined?t*s:-s*Math.cos(stride);
      const h=8*heave;
      cord('#a08660',24,-40,23,4,70,36+16*pull,65-h);
      for(let i=0;i<3;i++)hook(bone,7,38+16*pull,58+8*i-h,65+14*pull,64+8*i-h,54+17*pull,73+7*i-h);
    });
    oval('#a8a664',-10,0,76+5*heave,62-4*heave);
    for(let i=0;i<3;i++)l('#d7c59b',10,-47+24*i,-42,-61+23*i,12,-26+23*i,50);
    for(const [x,y,r] of [[-51,-24,25],[-12,-49,28],[-28,-5,17],[2,48,13],[-66,15,12],[17,-25,11]]){
      const size=beat===undefined?r+2*t:r*(1+.18*swayAt(beat,x*.055+y*.024));
      const glint=beat===undefined?r:size;
      oval('#b4be4e',x,y,size);fleck('#ecf49b',x-glint*.32,y,glint*.33);
    }
    at(7*heave,0,.09*swayAt(beat,.64),()=>{
      oval('#91845d',48,6,32,35);pair(()=>{e(dark,52,17,7);e('#dfec8a',53,16,3)});b(wine,64,-10,89,-20,94,16,69,26);
      pair(()=>hook(bone,6,73,11,76,6,82,4));fleck('#c5c956',39,29,9);
      hook('#b4cc50',10,77,10,110,14,84-8*heave,42+9*t+18*heave);
    });
    return;
  }
  const cloth=n?'#877058':moss;
  const phase=d.phase??d.stride;
  const toll=n===2?pulseAt(d.phase,1.97,6):pulseAt(d.phase,2.16,5);
  const pull=10*toll+6*swayAt(phase,1.18);
  if(!n)processionStep(d,cloth,45);
  pair(s=>{
    p(cloth,27,0,-19,52,-95,44+s*t*9,-71,19,-104,11+s*t*8,-42,0);
    l(tint(cloth),5,-81,39,-31,24,0,26);cord(cloth,22,-3,32,7,63,44+s*t*11+pull*s,57);
    oval('#bc9a6f',44+s*t*11+pull*s,57,11);
  });
  pair(()=>{l(tint(cloth),4,-14,42,-59,31,-80,31);l(shade(cloth),4,-22,14,-65,11)});
  oval(cloth,5,0,45,41);oval(dark,29,0,19,31);
  if(n){
    chain(d,-45,-32,7,1.49,phase,.17);
    const swing=t*.26-.46*toll+.39*pulseAt(d.phase,3.21,6)+.27*swayAt(d.stride,1.38);
    at(53+t*11+pull,60,swing,()=>{cord(rust,8,-77,0,32,0);
      b(bronze,4,-21,39,-18,64,-36,64,36,35,18,4,22);oval('#533338',62,0,11,34);
      ring(gold,4,61,0,12,32);fleck(gold,70,9*t+15*swayAt(phase,1.39),10)});
    l(bone,5,24,-30,4,-24,2,15,21,32);
    hook('#d8b994',13,-29,-9,-75,-31,-111,-2+t*18+12*swayAt(phase,2.04));
  }else{
    b('#aa8151',17,-22,57,-18,99,0,93,20,82,25,80,11,15,22);
    pair(()=>{oval(bronze,36,18,11);e(dark,38,18,7);fleck('#dcf98a',38,17,4)});
    if(phase!==undefined){
      const tip=chain(d,44+t*11+pull,57,4,.36+.22*toll,phase,.48)!;
      const x=tip.x+6*Math.cos(tip.tangent),y=tip.y+6*Math.sin(tip.tangent);
      const heat=pulseAt(phase,2.95,5);
      oval(bronze,x,y,16,19);
      for(let i=-1;i<2;i++)l(dark,3,x-7,y+i*8,x+6,y+i*8);
      halo('#b3d874',x,y,29+21*heat);
      // A fresh curl grows at the vent as the last one thins downwind.
      const flow=d.phase===undefined?phase:phase*2;
      hook('#a9cd72',13,x+4,y,x-24,y+38,x-82,y+19+17*swayAt(flow,1.61));
      for(let j=0;j<3;j++){
        const u=cycleProgress(flow,j*2.094);
        const drift=y+76*u*(1-u)+u*u*(19+17*swayAt(flow,1.61));
        at(x+4-56*u-30*u*u,drift,0,()=>{
          d.c.globalAlpha*=.82*Math.sin(Math.PI*u)**2;
          halo('#ccf085',0,0,14+23*u);
          halo('#99cc76',-7,8*swayAt(flow,2*u),10+19*u);
        });
      }
      return;
    }
    chain(d,44+t*11,55,4,.27);oval(bronze,87+11*t,70,16,19);
    for(let i=-1;i<2;i++)l(dark,3,80+11*t,70+i*8,93+11*t,70+i*8);
    hook('#a9cd72',13,91+11*t,70,49,105,-3,89+11*t);halo('#b3d874',87,71,31);
  }
}
// Refine the existing faction drawings in place. The earlier plates still
// render independently when selected as a comparison.
function trade(d:Brush,id:string){
  const {t,bone,gold,at,pair,oval,ring,p,l,cord,hook,fleck,gem,halo}=d;
  if(id==='astrolabe_warden'){
    pair(s=>{oval('#2b4747',-3,63,45,22);l('#79ae98',6,-32,73,9+s*t*9,75,24,73)});
  }
  if(id==='toll_bailiff'){
    p(rust,-84,-43,-27,-43,-27,43,-84,43);
    for(let j of [-1,1])cord('#bba576',6,-78,26*j,-28,26*j);
  }
  next.get(id)!.paint(d);
  switch(id){
    case 'bellows_stoker':{
      const {fold,flare,x,y}=stokerPump(d);
      pair(()=>{cord(rust,7,-74,31*fold,-104,48*fold);fleck(gold,-76,33*fold,5)});
      hook('#ff702c',18+5*flare,x-1,y,x+13,y-20,x+1+t*17,y-39-21*flare);
      halo('#ff901d',x+3,y-10,23+16*flare);break;
    }
    case 'soot_veil':
      pair(s=>{
        const billow=swayAt(d.phase,.8+s);
        hook('#806366',16,21,23,-32,74+17*billow,-86+13*billow,51+18*t*s+19*swayAt(d.phase,2.2+s));
        l('#c57255',4,-37,23,-9,34+6*billow,20,28);
      });
      halo('#ee652a',44,0,22+10*pulseAt(d.phase,1.52));break;
    case 'shrike_juggler':
      pair(s=>{
        const spin=d.phase===undefined?0:4*s*d.phase;
        at(53+s*t*9,57,spin,()=>{
          p(pewter,-11,0,0,-14,13,0,0,14);fleck(gold,0,0,6);
        });
        hook('#75afb8',6,-25,48,-51,59,-74,67+t*s*15+12*Math.sin(spin));
      });break;
    case 'bauble_golem':
      for(let j=-1;j<2;j++)cord(bronze,8,-68,j*28,-91,j*29);
      l(gold,9,-89,-36,-89,36);pair(()=>fleck('#95fff3',56,16,6));gem('#6f92c9',13,20,15);break;
    case 'gnomon_lancer':
      for(let j=0;j<20;j++)at(-14,0,j*.314,()=>l(gold,3,58,0,j%5?63:71,0));
      fleck('#8effd7',-28,0,8);break;
    case 'astrolabe_warden':
      ring('#daa558',4,0,0,51);for(let i=0;i<12;i++)at(0,0,.524*i-.21*t,()=>l(gold,3,47,0,57,0));break;
    case 'ledger_arbiter':
      // The animated Compact painter already carries the whole quill.
      if(d.phase===undefined&&d.stride===undefined){
        hook(bone,12,43-9*t,-58,25,-94,-25,-84);l('#d9b576',3,-26,-85,24,-81,43-9*t,-58);
      }
      gem('#90dad5',-24,0,7);break;
    case 'toll_bailiff':
      pair(s=>{oval('#969696',48+8*s*t,65,17,15);for(let j=-1;j<2;j++)l('#49404a',3,48+8*s*t,65+j*7,60+8*s*t,65+j*7)});
  }
}
function graft(d:Brush,surgeon:boolean){
  const {t,dark,bone,gold,at,pair,e,oval,p,b,l,cord,hook,fleck}=d;
  const beat=d.phase??d.stride;
  const pull=surgeon?pulseAt(d.phase,2.38,5):pulseAt(d.phase,2.04,10)-.42*pulseAt(d.phase,2.68,13);
  const reach=11*t+(surgeon?23:17)*pull-14*swayAt(d.stride,-1.57);
  const lift=(surgeon?-12:9)*pull+6*swayAt(d.stride,.6);
  const turn=.18*t+(surgeon?-.34:.41)*pull+.15*swayAt(d.stride,1.65);
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const x=step?-58+27*step.reach:-66,y=step?38-9*step.lift:37+t*s*12;
    cord('#64735e',16,-35,23,x,y);
    if(step)oval('#596c55',x,y,17,10);
    cord(sage,s>0?25:15,-2,24,0,71,45+s*reach,59+s*lift);
    oval('#bfba90',47+s*reach,58+s*lift,12,10);
  });
  b(sage,-83,0,-50,-48,-2,-57,47,-26,46,39,-33,44,-68,30);
  pair(s=>{
    const seam=beat===undefined?0:s*reach*.63;
    l('#586d5c',4,27+seam,51+s*lift*.6,32+seam,65+s*lift*.6);
    l(bone,4,-15,36,-6,46);l('#526050',3,48+s*reach,54+s*lift,54+s*reach,59+s*lift);
  });
  if(surgeon){
    p('#b9c4a4',17,-34,17,31,-66,34,-77,-32);
    l(wine,5,-50,-16,-45,16);l(wine,5,-62,0,-32,0);
    at(45+reach,58+lift,turn,()=>{
      cord(rust,8,-107,0,43,0);hook(pewter,10,40,0,83,-4,75,-30);
      if(beat===undefined)hook(wine,5,70,-17,103,21,80,29);
      else{
        // The eye is fixed in the needle. The loose end trails the hand.
        const slack=1-pull;
        threadFlow(d,wine,'#ffd3be',4,cycleProgress(beat,.52),76,-19,
          40+66*slack,10+27*slack,49-45*pull,40+11*swayAt(beat,1.8));
      }
    });
    at(0,0,.19*pull-.09*swayAt(beat,.6),()=>{
      oval('#596c55',29,2,35,31);
      l(bone,9,12,-24,21,-25,17,28);fleck('#c79e54',18,2,6);l('#3a4137',5,54,-9,49,5,56,16);pair(()=>fleck('#dfffba',52,12,6));
    });
  }else{
    at(-6*pull,0,-.23*pull+.1*swayAt(beat,1.28),()=>{
      oval('#808c65',20,0,33,28);b('#9faa8d',8,-29,56,-19,71,31,10,20);
      p('#5d7055',-8,-18,25,-28,11,8,16,22,-8,13);
      pair(()=>{e(dark,47,12,8,7);fleck('#cdfb93',47,12,5)});l(wine,4,56,22,45,24,35,21);
    });
    at(46+reach,58+lift,-.19+turn,()=>{
      cord(rust,8,-112,0,52,0);hook('#d0d2cb',21,47,0,92,-35,35,-87);l(gold,5,37,-6,38,7);
    });
  }
  at(surgeon?-8:-32,-1,(surgeon?.32:-.65)+.08*pull,()=>{
    l(wine,4,0,-42,3,40);
    for(let i=-2;i<=2;i++){
      const stretch=surgeon?0:6*pulseAt(beat,1.78+i*.17,12);
      l(dark,4,-7-stretch,i*14,10+stretch,i*14+6);
    }
  });
}
function boneborn(d:Brush,lance:boolean){
  const {c,t,dark,bone,gold,at,pair,e,oval,p,l,cord,hook}=d;
  if(lance){
    const beat=d.phase??d.stride;
    const sway=.16*swayAt(beat,1.06);
    if(beat===undefined)render(c,'ossein_lancer','seventh',98,t,0);
    else osseinBow(d,98,sway);
    at(-32,-34,.59+sway,()=>{
      cord('#826046',19,-32,0,17,0);
      for(let j=-1;j<=1;j++)hook(bone,6,-25,j*5,-45,j*6,-56,12*j+4*swayAt(beat,1.8+.34*j));
      l(gold,4,-18,-10,-18,10);
    });
    return;
  }
  pair(s=>{
    for(const j of [-1,1]){
      const step=d.stride===undefined?undefined:hoofStep(d.stride,s,j>0);
      const x=41*j+(step?24*step.reach:d.phase===undefined?s*t*12*j:0);
      const y=61-13*(step?.lift??0);
      cord('#79553b',14,36*j,12,49*j,48,x,y);
      if(step)oval('#79553b',x,y,12,8);
    }
  });
  oval('#d8c896',-9,0,72,49);
  for(let j=-2;j<=2;j++)for(let i=0;i<3;i++){
    const x=-42+30*i,y=16*j;
    const lag=(2-i)*.71+Math.abs(j)*.28;
    const flare=.41*pulseAt(d.phase,2+lag,7)+.15*swayAt(d.stride,lag);
    d.at(x,y,-j*.5*flare,()=>{
      p(j%2?'#ede0b9':'#fff6d7',17,-10,-68+t*9,y,6,13);
      l('#bfb290',3,-52,y*.8,5,5);
    });
  }
  const sniff=swayAt(d.phase??d.stride,1);
  d.at(5*sniff,0,.15*sniff,()=>{
    oval(bone,52,0,36,29);pair(()=>e(dark,68,14,4));e('#754935',86,0,6,8);
  });
}
function crusade(d:Brush,healer:boolean){
  const {t,dark,bone,gold,at,pair,oval,ring,p,l,cord,fleck,halo}=d;
  const time=healer?undefined:d.phase??d.stride;
  const heft=healer?0:pulseAt(d.phase,2.9,4);
  const x=time===undefined?36+12*t:47+8*t-10*heft;
  const y=55-13*heft+4*swayAt(time,1.26);
  const tilt=time===undefined?-.2+t*.1:-.66+.49*heft+.08*t;
  pair(s=>{
    const step=!healer&&d.stride!==undefined?footfall(d.stride,s,0):undefined;
    cord('#4d3e44',20,-23,20,step?-45+34*step.reach:-58,step?46-10*step.lift:29+s*t*10);
    const grip=gripPoint(x,y,tilt,s>0?-17:38);
    if(time===undefined){
      cord(pewter,24,-13,16,-10,58,43+12*s*t,55);
      oval('#63534b',46+12*s*t,56,14);
    }else{
      cord(pewter,24,-13,16,12,72,grip.x,s*grip.y);
      oval('#63534b',grip.x,s*grip.y,16);
    }
  });
  p('#cebda5',-82,-31,-7,-54,32,-21,29,34,-52,49,-84,35);
  pair(()=>{l(bone,7,-73,29,-28,39,-11,22);oval(pewter,-11,43,23,19);l(gold,4,-19,59,1,54)});
  if(healer){
    p('#f1e6cd',-67,-54,-18,-55,-18,-6,-66,-6);l(wine,7,-42,-45,-42,-16);l(wine,7,-55,-30,-28,-30);
    at(43+12*t,55,t*.15,()=>{cord(rust,8,-113,0,42,0);ring(gold,5,54,0,17);fleck('#b9ebcd',54,0,11);halo('#7fffc3',54,0,20)});
  }else{
    at(-61+6*swayAt(time,1.73),-35-7*heft,.32*swayAt(time,1.24),()=>{
      oval(rust,0,0,31);ring(pewter,6,0,0,25);l('#613d31',3,-12,-17,-12,17);
    });
    at(x,y,tilt,()=>{
      cord('#475262',26,-45,0,77,0);
      for(const j of [-30,57,76])l(gold,6,j,-13,j,13);
      oval(dark,80,0,6,15);
      if(time!==undefined)for(const u of [-17,38]){
        oval('#63534b',u,0,11,15);
        for(let i=-1;i<=1;i++)l(pewter,4,u+5*i,-9,u+5*i,7);
      }
    });
  }
  oval('#777e87',23,0,38,34);oval('#404255',42,0,20,30);
  l(gold,6,39,-29,44,0,39,29);l(gold,7,-9,0,61,0);
  if(healer)pair(()=>l('#faf4dc',5,46,10,44,21));
}
study('miasma_piper','Upright','plague mask','smoking brass censer',19,d=>plague(d,0));
study('pox_bearer','Mass','pustule carrier','pox sacs and wraps',25,d=>plague(d,1));
study('bell_penitent','Upright','bell ringer','chain and swinging bell',19,d=>plague(d,2));
study('bellows_stoker','Upright','kiln tender','bellows handles and torch',18,d=>trade(d,'bellows_stoker'));
study('soot_veil','Spirit','smoke veil','ragged trailing folds',17,d=>trade(d,'soot_veil'));
study('shrike_juggler','Winged','corvid juggler','spinning steel lozenges',16,d=>trade(d,'shrike_juggler'));
study('bauble_golem','Construct','treasure chest','gilt hinges and gem fists',27,d=>trade(d,'bauble_golem'));
study('gnomon_lancer','Construct','walking sundial','graduated dial',20,d=>trade(d,'gnomon_lancer'));
study('astrolabe_warden','Construct','armillary engine','rolling celestial dial',22,d=>trade(d,'astrolabe_warden'));
study('ledger_arbiter','Upright','guild assessor','goose quill and sealed ledger',19,d=>trade(d,'ledger_arbiter'));
study('toll_bailiff','Upright','collector','strongbox and iron fists',23,d=>trade(d,'toll_bailiff'));
study('seam_ripper','Upright','patchwork reaper','stitched shoulder',19,d=>graft(d,false));
study('graft_chirurgeon','Upright','field surgeon','crooked needle and coarse apron',20,d=>graft(d,true));
study('ossein_lancer','Upright','skeletal bowman','rib arrows',16,d=>boneborn(d,true));
study('spur_harrow','Beast','burrowing harrow','fan of osseous spurs',21,d=>boneborn(d,false));
study('crusade_chirurgeon','Upright','field medic','crossed satchel and light',19,d=>crusade(d,true));
study('crusade_culverin','Upright','armored gunner','powder barrel and culverin',22,d=>crusade(d,false));
