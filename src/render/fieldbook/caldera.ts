import {cycleProgress,footfall,golemStep,processionStep,pulseAt,swayAt,swingChain} from './livingMotion';
import {study} from './passSeventeen';
import {shedEmber} from './vigilMotion';
import type {Brush} from './portraitInk';
import {paws,muzzle} from './meadowFur';
import {bronze} from './townTrades';

const black='#372733',lava='#ed5828',golden='#ffb544',basalt='#5e3b3a',kiln='#91473a',silk='#be6740';
function crack(d:Brush,x:number,y:number,a:number,k=1){
  const {glow,at,l,hook}=d;
  at(x,y,a,()=>{
    const line=[-45,0,-18,-7,-4,5,14,-3,39,0];
    l(lava,8,...line);l(glow,3,...line);
    hook(golden,5,3,2,3,11,14,22);
  },k);
}
function sparks(d:Brush,x:number,y:number){
  const {t,fleck}=d;
  for(let i=-2;i<=2;i++)fleck(i%2?golden:lava,x-24*(i%2)-16*t,y+i*13+10*t,4-i*.6);
}
export function fire(d:Brush,x:number,y:number,a:number,k=1){
  const {t,glow,at,b,hook}=d;
  at(x,y,a,()=>{
    b(lava,10,0,3,-14,-16,-21,-34,-10,-44,-24,-50,-6,-81,13*t,-46,18,-28,10,-13,18);
    hook('#ff9e29',18,3,0,-32,11,-65,7*t);hook(glow,9,5,0,-13,-6,-44,7*t);
  },k);
}
function ashling(d:Brush){
  const {t,pair,e,ring,b,wash,fleck,halo}=d;
  const phase=d.phase;
  halo('#b58175',-11,0,93);
  for(let i=0;i<12;i++){
    const a=i*2.4+(phase===undefined?t*.6:phase);
    const drift=9*swayAt(phase,i*1.7);
    e(i%2?'#736369':'#a18d82',(63+drift)*Math.cos(a),(56-drift)*Math.sin(a),4+i*.45);
    const inner=phase===undefined?a:i*2.4-phase;
    e(i%2?'#514552':'#76666a',43.47*Math.cos(inner),43.12*Math.sin(inner),13+i*.75);
  }
  b('#66585c',-67,4,-18,-52,24,-48,68,-16,63,24,-15,40,-85,28);
  for(let i=-1;i<=1;i++){
    const y=29*i;
    const eddy=swayAt(phase,i+1.9);
    wash(i?'#93857e':'#aa9686',27,y,-27,y-23+9*swayAt(phase,i),-99+12*i,y+t*22+24*eddy,-52,y+11);
    for(let j=0;j<3;j++){
      if(phase===undefined)e(j?'#796b68':'#928785',-60-16*j+8*t,y+i*j*5+t*11,11-3*j);
      else{
        const u=cycleProgress(phase,i+j*2.094);
        e(j?'#796b68':'#928785',-39-84*u,y+u*(i*13+26*eddy),12*Math.sin(Math.PI*u)**2);
      }
    }
  }
  crack(d,8,-6,.3,.53);
  pair(()=>{e(black,43,16,10);fleck(golden,46,16,7)});
  ring('#ba9d87',4,0,0,84,36,.2*t,.1,2.63);
}
function coal(d:Brush){
  const {t,glow,pair,e,p,cord,hook,fleck}=d;
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const rear=d.stride===undefined?undefined:footfall(d.stride,s,1,.28);
    const snap=pulseAt(d.phase,3+s*.41,10);
    const x=40+(step?22*step.reach:18*s*t+9*snap),lift=step?.lift??snap;
    cord(kiln,13,-6,19,0,51,x,54-12*lift);
    d.at(x,54-12*lift,-.25*lift,()=>{
      p(silk,-17,3,-5,-15,32,-11,15,13,0,17);
      for(const i of [-1,1])hook(golden,7,7,-1+i*7,29,i*9,40,-9+i*(10-8*snap));
    });
    const kick=rear?16*rear.reach:-s*t*17;
    const fold=rear?-14*rear.lift:14*t*s;
    hook(kiln,14,-22,17,-55,46,-62+kick,47);
    p(basalt,3,18,-70,46,-101+(rear?.reach??0)*10,44+fold,-26,1);
    hook(lava,10,-9,16,-49,30,-98+(rear?.reach??0)*10,40+fold);
  });
  p(basalt,-71,0,-36,-32,3,-38,48,-20,67,4,38,31,3,37,-45,29);
  p('#914b36',-65,-1,-21,-31,12,-26,-6,3,-36,13);
  crack(d,-14,-3,-.22,.79);
  pair(()=>{e(black,34,15,12,9);fleck(glow,39,15,8)});
  if((d.phase??d.stride)===undefined)sparks(d,-83,0);
  else for(let i=-2;i<=2;i++)shedEmber(d,-51,i*12,1.24*i,66,5-i*.6);
}
function wisp(d:Brush){
  const {t,glow,at,pair,p,hook,fleck,halo}=d;
  for(let i=-1;i<=1;i++){
    const phase=d.phase===undefined?undefined:d.phase*2;
    const root=swayAt(phase,i*.77),tip=swayAt(phase,1.68+i*.77);
    const y=i*49+t*24+24*tip,x=-138+22*i*i+15*root;
    hook(lava,14,12,14*i,-67,17*i-8*t+27*root,x,y);
    hook('#ffcd50',6,6,12*i,-51,20*i-7*t+27*root,x,y);
    const heat=pulseAt(phase,2.9+i*.77,5);
    if(heat>.001)halo(golden,x,y,22*heat);
    fleck(glow,x,y,4+4*heat);
  }
  halo('#fb822e',19,0,64);
  at(25+9*t,-9*swayAt(d.phase,.7),-.16*t,()=>{
    p(basalt,-54,0,-27,-30,9,-37,34,-17,42,11,22,30,-19,29);
    crack(d,-14,0,1.31,.66);
    pair(()=>fleck(glow,22,14,7));
  });
}
function hound(d:Brush){
  const {t,bone,glow,at,pair,p,b,hook}=d;
  paws(d,basalt,'#a5533a',1.23,34);
  const motion=d.phase??d.stride;
  const flare=pulseAt(motion,2.38,5),whip=swayAt(motion,1.03);
  hook(black,19,-53,0,-95,2,-149,32*t+19*whip);
  fire(d,-97,9*t+7*whip,-.28*t-.18*whip,.8+flare*.18);
  b(black,-99,0,-70,-37,17,-35,43,0,8,44,-66,33);
  pair(s=>{
    fire(d,-21,22,-.07+.12*s*t,.9+.31*pulseAt(motion,2.95+s*.4,5));
    fire(d,24,32,-.09-.13*t*s,.64);
    hook(kiln,15,22,14,-16,43,-53,22);
  });
  fire(d,18,0,0,1.21+.32*flare);
  at(50+t*10,0,.13*t,()=>{
    pair(()=>{p(black,5,14,-41,47,-24,6);hook(lava,9,-7,19,-20,21,-36,42)});
    muzzle(d,basalt,'#ac5844',glow,false);
    pair(()=>{hook(golden,6,24,11,1,9,-16,24);hook(bone,5,43,13,55,21,59,11)});
    crack(d,-14,0,.24,.41);
  });
  if(motion===undefined)sparks(d,-123,0);
  else for(let j=-2;j<=2;j++){
    const u=cycleProgress(motion,j*1.23);
    d.fleck(j%2?golden:lava,-89-87*u,9*t+12*j*u+9*Math.sin(7*u+j),4.6*Math.sin(Math.PI*u));
  }
}
function brute(d:Brush){
  const {t,glow,at,pair,p,cord,hook}=d;
  pair(s=>{
    const step=d.stride===undefined?undefined:golemStep(d.stride,s);
    const load=step?step.settle:pulseAt(d.phase,2.8+s*.93,5);
    const x=33+(step?27*step.swing:t*23*s),y=62+14*load;
    cord(black,25,-9,28,-21,64,x,y);
    p(basalt,-52,24,-66,51,-33,78,-7,74,4,43,-18,28);
    p(kiln,-46,28,-61,49,-42,61,-12,58,-20,39);
    at(x,y,-.23*s*t-.38*load,()=>{
      p(black,-28,-9,-4,-29,31,-22,47,3,28,27,-10,31,-32,18);
      p(kiln,-26,-4,0,-21,23,-16,16,9,-16,18);
      for(const j of [-1,0,1])p(basalt,18,j*13,32,j*13-8,46,j*13,33,j*13+9);
      crack(d,-3,0,-.86,.53);
      if(load>.001)d.halo(golden,-3,0,34*load);
    });
  });
  p(black,-88,0,-58,-43,14,-46,46,-16,40,33,5,50,-57,44);
  for(let i=0;i<3;i++){
    const x=-37+i*18-11*pulseAt(d.phase,2.41-.55*i,7)+7*swayAt(d.stride,.6*i);
    p(basalt,x-39,-9,x-8,-40,x+22,-17,x+27,19,x,42,x-34,19);
    p('#814939',x-37,-8,x-9,-36,x+17,-18,x-10,2);
  }
  const heat=pulseAt(d.phase,2.08,4);
  crack(d,-17,-2,-1.2,1+.22*heat);
  if(heat>.001)d.halo(lava,-17,-2,42*heat);
  at(41+t*5,0,.08*t,()=>{
    p(basalt,-35,0,-19,-32,20,-29,40,-14,31,23,0,27,-25,19);
    pair(()=>{p(black,-8,20,26,18,28,4,11,8);hook(glow,6,23,13,4,10,-11,20)});
    p(kiln,-23,0,-3,-16,16,0,-2,13);
  });
}
// Both fire tenders wear seams of hot thread. The priest swings a censer.
// The Matriarch has a trailing split mantle with naturally cooled spires.
function tender(d:Brush,queen=false){
  const {t,gold,glow,at,pair,oval,ring,p,b,l,cord,hook,fleck,gem,halo}=d;
  const beat=d.phase??d.stride;
  const lift=pulseAt(d.phase,queen?2.24:1.8,5);
  processionStep(d,kiln,queen?39:33);
  pair(s=>{
    const step=d.stride===undefined?undefined:golemStep(d.stride,s);
    const offer=queen&&s>0?pulseAt(d.phase,3.48,6):lift;
    const u=34+(step?(queen?15:21)*step.swing:s*t*14+16*offer);
    const y=(queen?72:64)-9*(step?.curl??0);
    const drift=13*t*s+9*swayAt(beat,1.4*s);
    b(queen?'#693343':kiln,26,10,-3,40,-54,y-8,-105+drift,y-20,-88,-4);
    l(silk,6,-88+6*t*s+6*swayAt(beat,1.4*s),y-21,-51,24,-22,14);
    hook(golden,6,-33,28,-61,49,-101+drift,y-20);
    if(queen){
      fire(d,-33,37,-.25+.15*t*s-.16*offer,1.03+.27*offer);
      p('#903d33',9,33,-63,68,-31,27,-7,11);
    }
    cord(kiln,18,-16,19,-23,y-3,u,y);
    oval(silk,-14,y-16,25,17,.3);cord(golden,6,u-15,y-9,u-15,y+9);
    at(u,y,-.18*t*s-.18*offer,()=>{
      if(queen&&s<0){
        cord('#9a5839',7,-139,0,49,0);
        for(const j of [-1,1])hook(gold,9,37,0,50,j*27,78,j*13);
        at(68,0,0,()=>{
          fire(d,0,0,2.93,.69+.35*offer);
          shedEmber(d,39,3,2.5,57,5);
        });
      }else if(!queen&&s>0){
        if(beat===undefined)at(0,0,.32*t+.15,()=>{
          for(let i=0;i<4;i++)ring(gold,3,10+i*10,0,7,5);
          oval(bronze,61,0,20);ring(black,3,61,0,14);
          halo(lava,61,0,37);fleck(glow,61,0,10);
          for(const j of [-1,1])hook('#b39488',6,71,j*6,111,j*29,120,j*15+17*t);
        });
        else{
          // A short chain swings twice between each slow draft of smoke.
          const chain=swingChain(6,0,5,10,.04,d.phase===undefined?beat:beat*2,.64,
            (i,x,y,a)=>ring(gold,3,x,y,7,i%2?3:5,a));
          at(chain.x,chain.y,chain.tangent,()=>{
            oval(bronze,16,0,20);ring(black,3,16,0,14);
            halo(lava,16,0,37+13*lift);fleck(glow,16,0,10+3*lift);
            for(const j of [-1,1]){
              const curl=21*swayAt(beat,.6*j);
              hook('#b39488',6,26,j*6,62,j*29+curl,75,j*15+17*t);
              shedEmber(d,48,j*12,j,45,4);
            }
          });
        }
      }else{
        if(queen){
          halo('#e45e22',26,0,35+27*offer);hook(golden,6,4,0,19,5,33,-5);
          fire(d,24,0,2.98,.64+.44*offer);
        }
        else{l(black,6,13,-7,28,0,13,7);fleck(gold,26,0,5)}
      }
      oval('#9a5841',0,0,12,10);
    });
  });
  p(queen?'#74333a':basalt,-95,0,-57,-23,18,-29,32,2,9,27,-56,21);
  l(golden,4,-82,0,-39,0,-6,0);
  at(18+5*t,0,.12*t+.13*swayAt(beat,2.2),()=>{
    if(queen){
      pair(()=>{
        for(let i=0;i<3;i++){
          const u=-75+23*i;
          p(black,10,17,u,29+i*16,-19,7);
          hook('#b0613f',6,-8,14,u+24,26+13*i,u,29+i*16);
        }
      });
      p(basalt,-54,0,-22,-32,37,-31,55,0,37,31,-22,32);
      p(black,6,0,20,-25,42,-21,50,0,42,21,20,25);
      pair(()=>hook(glow,8,37,9,35,15,20,19));
      pair(()=>{
        hook(silk,10,10,22,-7,31,-34,18);
        l(golden,3,44,17,21,29,2,28);
      });
      gem(golden,2,0,16);
    }else{
      b('#a25138',-59,0,-20,-45,24,-34,48,0,24,36,-20,44);
      oval(black,19,0,25,29);l(gold,4,23,-29,-13,-18,-13,19,22,29);
      pair(()=>fleck(glow,29,12,6));
    }
  });
}
study('ashling','Emberkin','swirl of ash','orange pin lights in drifting soot',13,ashling);
study('cinderling','Emberkin','coal crawler','a pair of shale pincers',11,coal);
study('emberwisp','Emberkin','flying spark','three filament streamers',10,wisp);
study('cinder_hound','Emberkin','hound of the vents','a low muzzle and a running flame',19,hound);
study('slag_brute','Emberkin','slag giant','cracked knuckles and a basalt ridge',30,brute);
study('vent_priest','Emberkin','keeper of the vent','hood and smoking censer',19,d=>tender(d));
study('emberkin_matriarch','Emberkin','caldera matriarch','ember brand and split mantle',28,d=>tender(d,true));
