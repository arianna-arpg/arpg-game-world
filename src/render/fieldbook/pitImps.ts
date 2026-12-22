import {cycleProgress,footfall,pulseAt,swayAt} from './livingMotion';
import {study} from './passEighteen';
import {wingBeat} from './wingMotion';
import type {Brush} from './portraitInk';
import {paws} from './meadowFur';
import {fire} from './caldera';

const wine='#6b2437',coal='#36202e',flame='#ee5730',iron='#784137';
export function talons(d:Brush,x:number,y:number,a:number,k=1,col=flame,tip='#ffdcad'){
  const {at,oval,hook}=d;
  at(x,y,a,()=>{
    oval(col,0,0,24,19);
    for(let j=-1;j<=1;j++)hook(tip,10,14,11*j,33,12*j,46-6*Math.abs(j),9*j-4);
  },k);
}
function imp(d:Brush,bolt=false){
  const {t,bone,glow,at,pair,e,oval,p,b,l,cord,hook}=d;
  const w=wingBeat(d.phase,bolt?6:5,bolt ? .64 : .25);
  const spark=bolt?pulseAt(d.phase,2.76,13):0;
  const skin=bolt?'#d69a26':'#df3452',hot=bolt?'#ffea65':'#ff6c64',y=26*t+13*swayAt(d.phase,1.75)+6*w.tip;
  cord(skin,6,-30,0,-73,12+11*w.bank,-98,y,-124,y);
  p(hot,-138,y,-112,y-10,-115,y+9);
  pair(s=>{
    const x=43+16*s*t-11*w.fold+7*spark;
    cord(skin,11,13,20,-1,57,x,65);
    talons(d,x,65,-.18,.51,skin);
    at(-16,18,.17*t+.28*w.sweep-.09*s*w.bank,()=>{
      if(bolt){
        p(skin,6,0,-6,53,-27,44,-50+12*w.tip,101,-49,50,-63,58,-34,4);
        p(hot,-7,6,-10,44,-25,30,-48+10*w.tip,85,-38,32,-51,45,-28,6);
        if(spark>.01)l(glow,5*spark,-17,17,-18,40,-29,33,-46+10*w.tip,78);
      }else{
        p(wine,0,0,-17,64,-44,47,-86,64+13*w.tip,-63,31,-85,14+8*w.tip,-24,5);
        hook(skin,19,-1,-3,-1,56,-40,83);
        for(const j of [0,1])hook(skin,9,-10,26,-36,33,-82,17+j*43+(8+j*5)*w.tip);
      }
    },1-.15*w.fold,1-(bolt ? .54 : .41)*w.fold+.06*w.fan);
  });
  oval(skin,-13,0,54,31);
  at(29+t*5+3*w.tip,0,.09*w.bank,()=>{
    b(skin,-48,0,-23,-41,28,-34,56,-11,53,15,5,38,-28,34);
    pair(()=>{
      p(skin,17,20,-3,42,-44,49,-20,21);
      if(bolt)p(glow,-18,20,-17,55,7,49,38,92,15,39,-2,42,-2,19);
      else hook(bone,13,-12,23,-18,69,26,87);
      p(coal,12,26,2,12,37,6,34,19);
      p(glow,11,19,30,10,28,18);e(milk,24,15,2.7);
      p(hot,-37,24,-13,4,27,6,9,13);
      l(coal,4,46,1,43,12,34,23);
      hook(bone,7,41,15,52,18,55,26);
    });
    p(hot,-24,0,-6,-6,34,0,-6,6);
  });
}
const milk='#fff7c7';
function hound(d:Brush){
  const {t,dark,bone,glow,at,pair,e,oval,p,b,l,hook}=d;
  const fur='#492332',mane='#a33126';
  const motion=d.phase??d.stride;
  const whip=swayAt(motion,1.32);
  hook(fur,21,-62,1,-121,29,-158,18*t+24*whip);
  fire(d,-101,10+9*whip,-.1*t-.23*whip,.83+.19*pulseAt(motion,4,4));
  paws(d,fur,mane,1.29,17);
  b(fur,-94,0,-51,-36,-9,-20,27,-50,58,-28,61,27,14,47,-6,24,-57,36);
  pair(()=>{
    for(let j=0;j<3;j++){
      const flash=pulseAt(motion,1.1+j*.93,4);
      fire(d,18-j*23,26-j*5,-.28+.12*j-.26*flash,.84-j*.11+.28*flash);
    }
    p(mane,49,26,0,48,8,36,-32,43,0,12);
  });
  at(46+5*t+9*pulseAt(d.phase,.7,6),0,.05*t,()=>{
    b(fur,-33,0,-22,-34,21,-28,69,-14,75,0,69,14,23,30,-27,38);
    pair(()=>{
      p(mane,5,20,-43,52,-31,18,-5,7);p(coal,-8,23,-38,47,-23,23);
      hook(iron,14,-1,15,-30,27,-54,10);
      hook(flame,11,29,10,11,9,-19,27);
      e(glow,22,14,8,3,-.5);
      l(mane,6,30,18,47,12,67,9);
      for(let j=0;j<3;j++)hook(bone,6,37+10*j,16-j*2,40+9*j,22-j*3,46+8*j,26-j*3);
    });
    hook(mane,15,62,0,31,-6,1,0);oval(dark,66,0,10,12);
  });
}
function furnace(d:Brush){
  const {t,bone,glow,at,pair,e,oval,p,l,cord,hook,fleck}=d;
  const phase=d.phase??d.stride;
  oval(iron,-20,0,62,50);
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const lift=step?.lift??0,vent=pulseAt(phase,1.5+s*1.55,6);
    const x=58+(step?24*step.reach:10*t*s),y=67-13*lift;
    cord(iron,27,-17,33,5,76-8*lift,x,y);
    talons(d,x,y,-.24-.27*lift,.9,iron,glow);
    l(flame,4,4,80-8*lift,step?(x-16)*.5:21,y-1,step?x-19:39,y+10);
    at(-8,29,-.55-.14*vent+.08*lift,()=>{
      p(iron,18,-20,-70,-20,-70,20,18,20);
      for(const x of [-56,-19])l('#d07842',6,x,-20,x,20);
      oval('#ae5634',-65,0,20,25);e(coal,-67,0,15,18);e(flame,-65,1,10+4*vent,14+3*vent);
      for(let i=1;i<=3;i++){
        if(phase===undefined){
          const z=-65-i*16+t*5;
          e('#51404a',z,8*t*s*i,6+i*2);fleck(i===1?glow:flame,z,7*t*s*i,6-i);
          continue;
        }
        const u=cycleProgress(phase,i*2*Math.PI/3+s*1.55);
        const z=-67-66*u,drift=17*u*Math.sin(phase-4*u+s);
        d.c.save();
        d.c.globalAlpha*=Math.sin(Math.PI*u)**2;
        e('#51404a',z,drift,7+11*u);
        fleck(u<.45?glow:flame,z,drift,7-5*u);
        d.c.restore();
      }
    });
  });
  at(42+3*t,0,0,()=>{
    p(coal,-51,0,-25,-40,25,-34,49,-17,45,17,11,40,-24,35);
    pair(()=>{
      hook(iron,16,1,24,-24,55,-35,27);
      p('#ad5030',-34,25,-15,2,26,9,2,16,15,26,-7,28);
      p(glow,11,23,3,15,32,10,24,19);
      l(flame,5,41,0,33,9,43,15,27,28);
      hook(bone,8,36,16,49,19,51,28);
    });
    l(glow,4,-24,1,-8,-4,1,1,17,0);
  });
}
function cask(d:Brush){
  const {t,glow,pair,oval,p,l,cord,hook,fleck,halo}=d;
  const phase=d.phase??d.stride;
  const flare=pulseAt(phase,2.6,8);
  fire(d,-47,0,.2*swayAt(phase,.82),1+.22*flare+.09*swayAt(phase,2));
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const lift=step?.lift??0,reach=step?22*step.reach:0;
    const x=77-reach,y=42+(step?14*s*t:22*s*t);
    hook(iron,7,29,18,88-reach*.5,98,x,y);fleck(flame,x,y,4+2*flare);
    const foot=63+(step?-15*lift:10*s*t);
    cord(iron,9,-23,25,-37+.6*reach,55,-51+reach,foot);
    talons(d,-49+reach,foot-1,2.4-.56*lift,.41,iron);
  });
  p(iron,-78,-26,-44,-40,21,-32,44,-17,44,17,21,33,-44,40,-78,26);
  for(const x of [-62,-25,13])l(coal,11,x,-32,x-6,0,x,32);
  l(flame,6,-74,-9,-46,-5,-42,6,-22,1,16,9);
  if(phase!==undefined){
    // Run a single hot dash along the same curved stroke as the seam.
    const u=cycleProgress(phase,.46),c=d.c;
    c.save();
    c.globalAlpha*=Math.sin(Math.PI*u)**2;
    c.setLineDash([8,120]);
    c.lineDashOffset=8-108*u;
    c.strokeStyle=glow;c.lineWidth=8;c.stroke();
    c.restore();
  }
  halo(flame,-33,1,45+t*11+17*flare);
  oval(coal,53,0,36,28);
  pair(()=>{fleck(glow,70,12,7);hook(iron,8,53,21,55,37,40,41)});
}
function doll(d:Brush){
  const {t,bone,glow,at,pair,e,oval,p,b,l,cord,hook}=d;
  const green='#a5de4d',moss='#57722f';
  const phase=d.stride??d.phase;
  pair(s=>{
    // The controller takes up the slack before the mask follows the wrist.
    const pull=pulseAt(phase,s===1?1:1+Math.PI,d.stride===undefined?9:4);
    const leg=d.stride===undefined?undefined:footfall(d.stride,s,0);
    for(const j of [-1,1]){
      const arm=j===1,x=33*j,y=arm?71:42;
      const lift=arm?pull:leg?.lift??0;
      const u=x+(arm?14*s*t+13*pull:leg?20*leg.reach:-14*s*t);
      const endX=u+24*j,endY=y+11-(arm?23:14)*lift;
      const jointX=x-j*9+(arm?10:-7)*lift,jointY=y-(arm?18:12)*lift;
      if(phase===undefined)cord('#997753',6,x-6*j,8,jointX,jointY,endX,endY);
      else{
        // Join both rods at the pin so the hinge stays seated through a sharp pull.
        cord('#997753',6,x-6*j,8,jointX,jointY);
        cord('#997753',6,jointX,jointY,endX,endY);
      }
      oval(moss,jointX,jointY,7);
      if(arm&&phase!==undefined){
        const slack=1-pull;
        l(bone,2.6,17,108,37+19*slack,(108+endY)*.5+12*slack,endX,endY);
      }
      talons(d,endX,endY,arm?.31-.71*pull:2.9+.45*lift,.45,moss);
    }
    l(bone,2.6,7,13,10+s*t*13*(1-pull),91-23*pull,17,108);
  });
  b('#93794c',-75,-28,-20,-42,42,-18,41,18,-20,40,-75,28);
  l(coal,4,-66,-12,-48,7,-6,-4);
  for(let i=0;i<4;i++)l(bone,4,-60+i*12,-10,-55+i*12,13);
  const jerk=pulseAt(phase,1.42,6)-pulseAt(phase,1.42+Math.PI,6);
  at(48+5*Math.abs(jerk),0,.16*t+.23*jerk,()=>{
    p(moss,-33,0,-19,-39,21,-31,48,0,21,31,-19,39);
    pair(()=>{
      hook(green,7,-14,19,-24,67,-43,76);
      p(green,-28,0,-13,32,19,25,43,0);
      p(coal,10,8,-1,20,20,18);e(glow,11,15,3);
      l(bone,3,27,0,34,9,26,19);
    });
    p(moss,-22,0,4,-5,22,0,4,5);
  });
}
study('imp','Legion','rift imp','split bat wings and a narrow grin',14,d=>imp(d));
study('fulgur_imp','Legion','fulgur imp','forked yellow vanes and horn tips',15,d=>imp(d,true));
study('hellhound','Legion','hellhound','black muzzle and a running mane of fire',24,hound);
study('cinder_fiend','Legion','walking furnace','twin belching stacks and split clinker jaws',23,furnace);
study('searing_spawn','Legion','living powder keg','a hot seam through charred staves',15,cask);
study('stygian_doll','Legion','string puppet','stitched straw and a green death mask',14,doll);
