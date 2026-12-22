import {study} from './passEight';
import {firelight} from './vigilMotion';
import {soundWaves} from './soundWaves';
import {cycleProgress,footfall,processionStep,pulseAt,swayAt} from './livingMotion';
import {scribeMotion} from './scribeMotion';
import type {Brush} from './portraitInk';
import {chain,folio} from './omensStudies';
const deep='#354960',brine='#609999',mist='#9dd2c7',lume='#d5ffff',moss='#596650',iron='#62576b',wax='#f2dcb1',brass='#aa7844';
function depths(d:Brush,n:number){
  const {t,dark,bone,at,pair,e,oval,ring,p,b,l,cord,hook,fleck,gaze,halo}=d;
  if(n===0){
    pair(s=>{
      p(brine,-28,0,-109,29+t*s*22,-92,0);
      for(let j=0;j<3;j++)hook(brine,20,-11+j*12,23,-34,48,-90+j*20,44+8*j+t*16*s);
    });
    oval('#516681',-4,0,77,52);
    pair(()=>{p(brine,-15,23,19,38,-49,72);l(mist,4,-59,14,-35,45,18,44);fleck(lume,39,25,6)});
    b(dark,42,-13,72,-30,79,0,72,30,42,13);
    pair(()=>{for(let j=0;j<3;j++)hook(bone,6,54+8*j,15,61+7*j,11,56+8*j,1)});
    const swing=d.phase===undefined?0:Math.cos(d.phase);
    const x=108+13*swing,y=-24+t*14;
    cord(deep,7,9,0,76+19*swing,-94,x,y);
    // Two short signals travel out along the stem.
    if(d.phase!==undefined){
      const u=d.phase%Math.PI/Math.PI,v=1-u;
      fleck(lume,9*v*v+2*(76+19*swing)*v*u+x*u*u,-188*v*u+y*u*u,6);
    }
    const flash=d.phase===undefined?0:pulseAt(d.phase*2,.5,4);
    fleck(lume,x,y,15+4*flash);halo('#8affee',x,y,37+27*flash);
  }else if(n===1){
    const phase=d.phase??d.stride;
    const press=pulseAt(phase,3.6,6);
    pair(s=>{
      for(let i=0;i<4;i++){
        const step=d.stride===undefined?undefined:footfall(d.stride,s,i,.49);
        const reach=step?27*step.reach:0;
        hook('#788d9a',18,-51+i*20,24,-65+i*23+.59*reach,71,-72+i*23+reach,
          92+(step?-18*step.lift:t*s*(d.phase===undefined?11:3)));
      }
      at(20+12*press,46-9*press,.15*t*s+.12*swayAt(phase,.8)-.36*press,()=>{
        cord(brine,29,-38,-18,4,28,35,25);
        b('#81aaa7',5,22,31,-1,68,0,98,26+6*press,57,17,42,35,93,42-8*press,40,55,11,47);
        l(mist,6,23,17,39,4,65,6);
      });
    });
    oval('#4b737c',-16,0,70,61);
    for(let i=0;i<3;i++)at(8*pulseAt(phase,2.2+.53*i,5),0,0,()=>{
      p(i===1?brine:'#6a9197',-83+27*i,0,-53+26*i,-51,-23+27*i,-48,-36+27*i,0,-23+27*i,48,-53+26*i,51);
    });
    oval(deep,48,0,31,37);pair(()=>{gaze(58,19,10,mist,false,d.phase);hook(mist,10,71,11,94,12,81,1)});
  }else if(n===2){
    b('#346873',39,0,-47,-58,-98,-38,-82,0,-98,38,-47,58);
    const breath=pulseAt(d.phase,.25,2);
    const throat=pulseAt(d.phase,.48,13)+pulseAt(d.phase,1.19,13)+pulseAt(d.phase,1.9,13);
    for(let i=-5;i<=5;i++){
      const flare=pulseAt(d.phase,.22+.15*Math.abs(i),3);
      at(24,0,i*(.33+.061*flare)+.065*swayAt(d.phase,.42*i),()=>{
        p(i%2?brine:mist,0,0,-87,-18,-99-6*t-15*flare,4,-81,13);l('#daf3dd',3,-89-11*flare,2,-47,0);
      });
    }
    oval('#518d8a',23,0,39,45);pair(()=>e(bone,42,29,6));
    oval(deep,58,0,26+6*breath,30+5*breath);
    ring(mist,4,60,0,18+4*throat,23+3*breath);e(dark,65,0,10+6*throat,12+6*t+6*throat);
    at(12+10*swayAt(d.phase,1.15),68,.14*t-.19*breath,()=>{
      cord(brass,8,-93,0,75,0);fleck(lume,74,0,11);halo('#abfff1',74,0,21+13*throat);oval(brine,7,0,16,11);
    });
    if(d.phase!==undefined)at(78,0,0,()=>soundWaves(d,'wail',0,'#aaf6ec'),.85);
  }else{
    pair(s=>{
      oval(moss,-42,43,39,25,.42);cord('#8a996c',16,4,38,14,83,60+13*t*s,73);
      for(let i=-1;i<=1;i++)hook(bone,6,58+13*t*s,73,68,73+i*9,87+12*t*s,72+i*13);
    });
    oval('#536448',-12,0,71,61);for(let j=0;j<6;j++)fleck('#879464',-55+j%2*19,j*13-33,5);
    at(28,0,.11*t,()=>{
      b('#93a075',-57,0,-17,-61,56,-42,61,0,56,42,-17,61);
      oval('#492634',36,0,21,43);
      for(let i=-2;i<=2;i++){hook(bone,8,22,13*i,31,15*i,40,14*i);hook(bone,6,53,12*i,49,10*i,43,10*i)}
      pair(()=>fleck('#d7eda7',6,36,11));
      const twitch=d.phase===undefined?0:pulseAt(d.phase,2,6);
      const x=85-8*twitch,y=-2-26*twitch;
      cord(moss,7,-22,0,32,-58-17*twitch,x,y);
      halo('#deff9a',x,y,29+21*twitch);fleck('#eeffc1',x,y,11+4*twitch);
    });
  }
}
export function taper(d:Brush,x:number,y:number,k:number,offset=0){
  const {t,dark,glow,at,oval,b,l,cord,hook,halo}=d;
  const {lean,lift,curl}=firelight(d,offset);
  at(x,y,0,()=>{
    oval(brass,-5,0,20,21);cord(wax,23,-8,0,17,0);oval('#fff8d9',17,0,10,13);
    l(dark,4,17,0,28,0);b('#f8822d',20,0,29,-14+5*curl,60+14*lift,6*t+22*lean,30,13+4*curl);
    hook(glow,11,24,0,34,-4+3*curl,49+9*lift,6*t+14*lean);halo('#ffbe39',31,0,20+11*lift);
  },k);
}
function vigil(d:Brush,n:number){
  const {t,dark,gold,glow,at,pair,e,oval,ring,p,l,cord,hook,fleck,halo}=d;
  const hulking=n===2,phase=d.phase??d.stride;
  const arm=d.stride===undefined?t*8:17*Math.cos(d.stride);
  const dip=22*pulseAt(d.phase,2.39,5);
  const rise=15*swayAt(phase,.83);
  pair(s=>{
    cord('#59463c',23,0,22,-55-1.2*s*(d.stride===undefined?0:arm),37+t*s*9);
    cord(brass,hulking?37:23,-9,26,0,63,38+arm*s,62);
    oval(wax,41+arm*s,62,hulking?23:12);
  });
  if(n===1){
    p('#946e4e',20,0,-49,-48,-96,-36,-86,31,-41,51);
    l(gold,5,-62,-42,-67,38);oval('#6c503d',14,0,43,38);oval(dark,37,0,20,26);pair(()=>fleck(glow,39,11,4));
    at(40+arm,62,.16*t+.33*swayAt(phase,1.09),()=>{
      cord(gold,8,-113,0,50,0,50,-24);
      // The bell pivots from the end of the rod. Wisps escape after it dips.
      const smoke=pulseAt(d.phase,3.45,5);
      at(50,-24,.026*dip,()=>{
        p(brass,-9,-4,12,-4,35,34,-28,34);l(gold,6,-31,34,34,34);oval('#614342',2,37,31,8);
        if(smoke){
          halo('#a5e3d9',2,38,28*smoke);
          hook(mist,9*smoke,2,37,43,54,13+rise,38+49*smoke);
        }
      });
    });
    pair(s=>{hook(mist,10,-7,43,-50,80,-96,62+t*19*s);halo('#a5e3d9',-32,59,23)});
    return;
  }
  oval('#926e44',-14,0,hulking?74:58,hulking?64:52);
  for(let i=-1;i<=1;i++)ring(gold,5,-13+20*i,0,33,46,0,1.62,4.65);
  oval('#4c4141',35,0,33,38);l(gold,6,32,-35,44,0,32,35);pair(()=>e(glow,49,14,4,9,.3));
  if(hulking){
    for(let i=-2;i<=2;i++){
      const lag=swayAt(phase,.54*i);
      const x=-93+18*Math.abs(i)+9*lag,y=i*43+5*swayAt(phase,.54*i+.7);
      cord(gold,9,-20,0,-43,y,x,y);taper(d,x,y,.89,i*1.28);
    }
  }else{
    pair(s=>at(.32*s*rise,0,.12*s*swayAt(phase,.83),()=>{
      oval('#77615a',-4,48,27,23);ring(gold,4,-4,48,20,17);taper(d,-27,49,.74,s*1.4);
    }));
    at(44+arm,62,.26*t+.18*pulseAt(d.phase,3.6,6),()=>{p('#c9c8b1',0,-9,63,-9,84,0,63,9,0,9);l(gold,7,7,-18,7,18);l(wax,4,13,0,70,0)});
  }
}
function court(d:Brush,n:number){
  const {t,dark,bone,gold,at,pair,layer,tint,shade,oval,ring,p,b,l,cord,hook,fleck,gem,halo}=d;
  const phase=d.phase??d.stride;
  const desk=n===2?scribeMotion(d,'dusk'):undefined;
  if(desk||n===3)processionStep(d,iron,47);
  const green=n<2,col=green?moss:n===3?iron:'#73566e',cloak=shade(col,.37);
  const train=(s:number)=>s*(14*t+12*swayAt(d.stride,1.23));
  pair(s=>{
    const grasp=n===3?pulseAt(d.phase,2.36+.95*s,7):0;
    const y=t*14*s+17*grasp,hem=green?13*swayAt(phase,s*1.3):0;
    p(cloak,28,14,-29,54,-106,desk?49+train(s):49+y+hem,-73,18,-115,desk?10+train(s):10+y+hem,-61,0,21,0);
    l(tint(col),4,-92,desk?42+.71*train(s):40+y+hem,-38,39,5,25);
    if(n!==4){
      const [x,wrist]=desk?.hand(s)??[43+y,57];
      cord(col,n===3?32:21,-10,23,-16,61,x-2,wrist);
      oval(n===3?iron:green?'#bcc299':'#aa93a9',x,wrist,n===3?20:11);
    }
    if(n===3){
      p('#827485',-41,36,-16,27,8,43,8,75,-17,85,-40,70);
      const lag=phase===undefined?undefined:phase-s*1.57;
      chain(d,-15,59,6,.11+s*.19*t,lag,.35);
      for(let j=-1;j<2;j++){
        const curl=grasp+.32*swayAt(d.stride,1.07*s);
        hook('#afa5b8',10,46+y,60+j*10,79+y,66+j*(16+4*curl),81+y-13*curl,56+j*(8-7*curl));
      }
    }
  });
  if(green){
    b('#485643',-52,-42,12,-58,29,0,12,58,-52,42,-81,0);
    for(let i=-1;i<2;i++)l('#7d8465',5,-19,11*i,-48,25*i,-73,17*i);
  }else if(n===3){
    p('#41344e',-57,-48,6,-39,14,0,6,39,-57,48,-66,0);
    chain(d,-36,-41,6,1.6,phase,.11);
  }else if(n===2){
    pair(s=>{
      l('#b08093',6,-38,32,-4,44,21,37);
      l('#ac849c',3,-26,18,-84,desk?37+.58*train(s):35+t*7);
    });
  }
  if(!n){
    at(43+t*14,57,.16*t,()=>{
      cord('#99663f',7,-123,0,50,0);for(let i=0;i<4;i++)l(bone,4,12+i*11,6,15+i*11,-6);
    });
    at(44-14*t,-59,.22*t+.46*swayAt(phase,1.19),()=>{
      const flare=pulseAt(phase,2.42,6);
      ring(gold,4,11,0,13);p('#503e39',19,-15,50,-21,61,0,50,21,19,15);
      oval('#ffd897',36,0,15,10+5*flare);halo('#f5c477',34,0,26+29*flare);
    });
  }else if(n===1){
    layer('board',()=>{p('#445247',4,63,37,50,68,61,78,79,35,102,-7,81);l('#b6c6a1',5,1,72,34,89,67,75);gem('#b3e2b4',34,69,11+5*pulseAt(phase,3))});
    for(let i=-1;i<2;i++){
      const lag=swayAt(phase,1.5*i);
      const cy=-114+16*lag,x=-122+i*19+17*lag,y=-38+i*30+17*t+21*swayAt(phase,1.5*i+.88);
      hook('#99afa2',9,32,-55,-45,cy,x,y);
      if(d.phase!==undefined){
        // Trace the ribbon's quadratic curve all the way to its moving end.
        const u=cycleProgress(d.phase,i*.86),v=1-u;
        const px=32*v*v-90*u*v+x*u*u,py=-55*v*v+2*cy*u*v+y*u*u;
        const shine=Math.sin(Math.PI*u);
        halo('#cdf8cb',px,py,17*shine);fleck('#e8ffe3',px,py,5*shine);
      }
    }
  }else if(desk){
    desk.paint(()=>folio(d));
  }else if(n===2){
    at(49+14*t,60,.2,()=>folio(d));
    hook('#aaa0bf',13,40-14*t,-57,76,-32,112,-73);
  }
  layer('head',()=>{
    for(let i=n===4?-1:0;i<=(n===4?1:0);i++){
      const whisper=n===4&&d.phase!==undefined?pulseAt(d.phase,i*2*Math.PI/3,4):0;
      at(25-47*Math.abs(i)+5*t+18*whisper,(50-9*whisper)*i,.42*i+t*.08-.72*i*whisper,()=>{
        b(col,-66,0,-24,-39,19,-36,33,0,19,36,-24,39);
        oval(n===3?'#2f2339':dark,16,0,18,28);
        l(tint(col),5,17,-30,-14,-20,-8,27,17,30);
        if(n===3)l('#a490a9',9,10,-29,10,29);
        pair(()=>fleck(green?'#d1edb8':'#d6b9ff',21,11,4+4*whisper));
        if(whisper>0)halo('#deabff',23,0,33*whisper);
      },n===4?.79:1);
    }
  });
}
study('hadal_lantern','Beast','deepwater lantern','single cold light',18,d=>depths(d,0));
study('pressure_hulk','Arthropod','crushing crab','overlapping scutes',29,d=>depths(d,1));
study('brine_cantor','Upright','gill singer','pleated fan and sounding throat',19,d=>depths(d,2));
study('murk_angler','Beast','amphibious lure','needle teeth and webbed arms',23,d=>depths(d,3));
study('dusk_sexton','Upright','burial attendant','wrapped rod and night lamp',18,d=>court(d,0));
study('hush_warden','Upright','shrouded doorkeeper','gauze streamers',21,d=>court(d,1));
study('taper_knight','Upright','wax knight','lit shoulder cups',20,d=>vigil(d,0));
study('snuffer_priest','Upright','wick priest','hood and hanging snuffer',19,d=>vigil(d,1));
study('candelabrum_hulk','Construct','walking candelabrum','five lit sconces',32,d=>vigil(d,2));
study('dusk_advocate','Upright','reader','silver quill and pages',19,d=>court(d,2));
study('shadow_bailiff','Upright','masked bailiff','iron grasp and chain',23,d=>court(d,3));
study('murmur_quorum','Spirit','parliament','three whispering hoods',22,d=>court(d,4));
