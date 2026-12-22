import {study} from './passSeventeen';
import type {Brush} from './portraitInk';
import {prism} from './crystalScore';
import {shoot} from './groveMarkers';
import {cycleProgress,pulseAt,swayAt,withOpacity} from './livingMotion';

export const essence='#bcffd9',kelp='#468673',pool='#28615e';
const violet='#aa76ab',mauve='#e097bb',slate='#493750',cinder='#533137',ash='#84534a';

// Branching mineral veins repeat on all seven sites and the animals drawn to them.
export function stream(d:Brush,x:number,y:number,a:number,col=essence,k=1){
  const {t,at,shade,l,hook,fleck}=d;
  at(x,y,a,()=>{
    l(shade(col,.69),7,-3,1,22,0,30,-9,60,2);
    l(col,3,0,0,23,0,31,-9,60,2);
    hook(col,4,22,0,27,9,49,14);
    fleck(col,58+4*t,2,5);
  },k);
}
export function flute(d:Brush,x:number,y:number,a:number,k:number,col:string,lip:string){
  const {at,tint,shade,e,ring,b,hook}=d;
  at(x,y,a,()=>{
    b(col,-18,14,-9,-19,-20,-43,19,-43,9,-17,21,10);
    hook(tint(col),4,-10,-41,-5,-28,-10,4);
    e(shade(col,.78),0,-39,19,11);
    ring(lip,5,0,-39,18,10);
  },k);
}
function spring(d:Brush){
  const {t,oval,ring,p,hook,fleck,halo}=d;
  p(kelp,-88,-8,-56,-49,35,-50,84,-19,74,38,25,63,-43,58,-77,38);
  oval(pool,-3,3,75,42);
  ring('#8fd6aa',8,0,-2,71,42);
  for(const [x,y,a,k] of [[-45,15,-.58,.78],[-1,-1,.16,1.32],[43,22,.78,.87]]){
    flute(d,x,y,a,k,'#6cb58b',essence);
    if(d.phase===undefined){
      const u=x+45*k*Math.sin(a),v=y-42*k*Math.cos(a);
      hook(essence,6,u,v,u+21*t,v-20,u+8*t,v-26-14*k);
      fleck(essence,u+8*t,v-27-17*k,4);
    }else{
      const phase=d.phase,delay=2+x*.046,jet=pulseAt(phase,delay,5);
      const u=x+39*k*Math.sin(a),v=y-39*k*Math.cos(a);
      const reach=(10+22*jet)*k,dx=reach*a*.7+5*t;
      halo(essence,u,v,15+22*jet);
      hook(essence,6+6*jet,u,v,u+dx*.25,v-.82*reach,u+dx,v-reach);
      for(const side of [-1,1]){
        const f=Math.min(1,cycleProgress(phase,delay-.27+side*.19)*2.34);
        withOpacity(d,Math.min(1,f*9)*(1-f**3),()=>{
          fleck('#e4ffea',u+dx+side*24*f,v-reach-68*f*(1-f)+10*f*f,5);
        });
      }
    }
  }
  prism(d,'#99d6ae',-38,41,36,16,-.56);
  prism(d,'#d5ffde',-1,38,55,20,.18);
  prism(d,'#85d5bf',38,45,46,17,.59);
  stream(d,-32,48,.11);halo(essence,-1,-2,44+t*10);
}
function bole(d:Brush){
  const {t,at,e,oval,ring,p,l,hook}=d;
  const wood='#805037';
  for(const a of [.21,.89,1.51,2.13,2.99,3.38]){
    at(0,4,a,()=>{
      hook(wood,29,22,0,78,-14,100,9);
      hook('#b17840',10,42,-4,68,-6,75,-31);
    });
  }
  p(wood,-57,39,-49,-42,28,-57,55,-28,57,33,23,52,-18,46);
  for(let j=-2;j<=2;j++)hook('#b37344',11,j*20,-25,14*j,19,26*j,39);
  oval('#563a2b',-2,-33,56,37);
  oval('#cc8e4b',-2,-34,48,30);
  for(let i=1;i<=3;i++){
    ring('#925236',3,-6,-33,13*i,8*i,-.12);
    withOpacity(d,pulseAt(d.phase,.85*i,6),()=>{
      ring('#fff696',4,-6,-33,13*i,8*i,-.12);d.halo('#edfa7e',-6,-33,14*i);
    });
  }
  l('#66442c',4,35,-52,14,-33,28,-29);
  shoot(d,-40,-45,-2.65+.13*t-.22*pulseAt(d.phase,3.05),.69);
  shoot(d,-38,-45,-1.76-.13*t+.27*pulseAt(d.phase,3.49),.73,'#8bbc58');
  if(d.phase!==undefined){
    const u=cycleProgress(d.phase,2.2);
    withOpacity(d,Math.sin(Math.PI*u)**.7,()=>{
      const y=-11+53*u*u;
      l('#ffa942',4,5,-10,5,y);e('#ffbc44',5,y,5,6+3*u);e('#fffaaa',4,y-3,2);
    });
  }
  for(const [x,y,w] of [[35,26,21],[23,10,14],[46,1,16]]){
    oval('#f3d289',x,y,w,w*.55);e('#b87935',x,y-3,w*.88,w*.4);
  }
  stream(d,-27,-6,1.96,'#c7fc82',.75);
}
function gloom(d:Brush){
  const {t,ring,p,gem,halo}=d;
  p(slate,-77,-20,-26,-49,65,-40,83,4,62,44,17,65,-43,58,-71,33);
  p('#2a2037',-66,-14,-37,-29,39,-34,64,-18,47,25,0,39,-52,21);
  for(const [x,a,h] of [[-41,-.34,76],[45,.43,94],[-16,-.18,47]]){
    prism(d,'#6d5187',x,12,h,20,a);
  }
  if(d.phase===undefined){
    halo('#de8aff',9,-20,49);gem('#dfa9ff',9,-16+t*13,28,1.61+.22*t);
    ring('#d9bcff',4,0,-12,87,36,-.3+t*.19,.1,3.6);
    ring('#9367a6',3,0,-12,87,36,-.3+t*.19,4.78,6.38);
  }else{
    const phase=d.phase,tilt=-.32+.14*t;
    // Pass behind the floating shard on the upper half of the orbit.
    const arc=(front:boolean)=>d.at(0,-12,tilt,()=>{
      const start=front?0:Math.PI;
      ring(front?'#d9bcff':'#9367a6',front?4:3,0,0,83,33,0,start,start+Math.PI);
      for(const [angle,size] of [[phase,7],[phase-.29,4],[phase+3.29,5]]){
        // Switch layers off to the side, clear of both the shard and the
        // place where the two strokes meet. This keeps the mote above the rim.
        if((Math.sin(angle)>=-.4)!==front)continue;
        const x=83*Math.cos(angle),y=33*Math.sin(angle);
        halo('#e292ff',x,y,16);gem('#fff2ff',x,y,size,angle);
      }
    });
    arc(false);
    const y=-20+17*t,x=6+4*Math.cos(phase);
    halo('#de8aff',x,y,51+10*Math.cos(phase));gem('#dfa9ff',x,y,29,1.61+.26*t);
    arc(true);
  }
  stream(d,-39,39,.2,'#c591ff',.98);
}
function spore(d:Brush){
  const {t,oval,b,l,hook,fleck}=d;
  b('#cfb9ac',-40,63,-14,15,-25,-20,26,-17,13,15,36,64);
  l('#937279',4,-17,53,-3,33,-5,22);
  const phase=d.phase,lift=pulseAt(phase,1.3,4)-.65*pulseAt(phase,2.55,8);
  const vents=[[-36,-14,.72],[2,-25,.99],[42,1,.65]];
  const cap=()=>{
    oval('#684060',0,3,87,42);
    for(let j=-4;j<=4;j++)l('#d593b0',4,j*9,14,j*16,33-j*j*.66);
    b(violet,-95,12,-66,-57,-18,-77,46,-68,78,-35,91,17,42,22,5,33,-56,17);
    for(const x of [-48,-17,18,46])hook('#dfa0cf',8,x*.6,-42,x,6,x*1.54,13);
    for(const [x,y,k] of vents){
      flute(d,x,y,x*.008,k,'#8e5d91',mauve);
      if(phase===undefined){
        for(let i=0;i<2;i++)fleck('#ffddbb',x*1.29+8*t+14*i,y-(55+16*i+8*t)*k,5-i);
      }
    }
    stream(d,-37,9,.19,'#fbc8ce',.87);
  };
  if(phase===undefined)return cap();
  const sx=1-.055*lift,sy=1+.08*lift;
  d.at(0,-7*lift,0,cap,sx,sy);
  // Free spores keep drifting when the cap sinks back down.
  for(const [x,y,k] of vents){
    const a=x*.008,u=x+39*k*Math.sin(a),v=y-39*k*Math.cos(a);
    for(let i=0;i<3;i++){
      const f=cycleProgress(phase,1.61+i*.84+.014*x);
      const dx=u*(1+(sx-1)*(1-f))+f*(x*.46+25*(i-1))+12*Math.sin(f*7+i)*f;
      const dy=v+((sy-1)*v-7*lift)*(1-f)**4-(71-8*i)*f;
      withOpacity(d,Math.min(1,12*f)*(1-f**2),()=>fleck('#ffdcaa',dx,dy,5.8-i));
    }
  }
}
function seam(d:Brush){
  const {t,glow,p,l,hook,fleck,halo}=d;
  p(cinder,-103,13,-65,-35,-19,-55,38,-52,99,-13,82,32,46,51,-44,62,-81,38);
  p(ash,-96,5,-55,-35,-11,-52,28,-20,6,-14,-24,8,-42,-4);
  p('#663942',-9,23,27,4,50,12,94,-10,71,36,29,44);
  p('#e44924',-99,9,-42,-7,-22,1,11,-20,43,-8,93,-11,49,12,15,5,-16,29,-44,14);
  l('#ffb33a',10,-84,7,-46,0,-22,19,11,-13,38,9,77,-7);
  l(glow,4,-84,7,-46,0,-22,19,11,-13,38,9,77,-7);
  hook('#ff862b',8,-20,9,-40,42,-15,51);
  stream(d,12,-7,-1.1,'#ffa530',.8);
  if(d.phase===undefined){
    for(let j=-2;j<=2;j++)fleck('#ffcd48',25*j+8*t,-28-(j%2)*14-(j+3)*t*6,4);
  }else{
    // The same path as the hot core above, swept by a single bright coal.
    const phase=d.phase,u=cycleProgress(phase);
    d.c.save();
    d.c.setLineDash([24,400]);d.c.lineDashOffset=24-204*u;
    d.c.globalAlpha*=Math.sin(Math.PI*u)**.6;
    l('#fff6ba',13,-84,7,-46,0,-22,19,11,-13,38,9,77,-7);
    d.c.restore();
    for(const [x,y,start] of [[-68,5,.61],[-34,9.5,1.51],[-5.5,3,2.49],[24.5,-2,3.22],[57.5,1,4.11]]){
      const v=cycleProgress(phase,start),dx=x+16*v*Math.sin(6*v+start),dy=y-80*v**.81;
      withOpacity(d,Math.sin(Math.PI*v)**.72,()=>{
        halo('#ff6526',dx,dy,18);d.e('#ffc13c',dx,dy,4,7-4*v);d.e('#fffabb',dx,dy,2);
      });
    }
  }
  halo('#ff7132',-20,1,46+t*12);
}
function brine(d:Brush){
  const {t,oval,ring,p}=d;
  p('#416268',-81,12,-66,-22,-41,-47,17,-31,73,-39,87,21,38,63,-25,54,-62,68);
  oval('#58aeaf',-3,5,72,40);
  ring('#a8f4ea',6,0,5,67,34);
  for(const [x,y,a,k] of [[-56,10,-.43,.78],[-31,-16,-.16,1.2],[42,-7,.28,.83],[58,32,.61,.54]]){
    flute(d,x,y,a,k,'#368788','#95e8d7');
    if(d.phase===undefined)ring('#ddffff',3,x+40*a+7*t,y-39*k-16-9*t,6);
    else{
      const u=x+39*k*Math.sin(a),v=y-39*k*Math.cos(a);
      for(let i=0;i<2;i++){
        const f=cycleProgress(d.phase,x*.04+i*3.07);
        const dx=u+6*Math.sin(8*f+x)*f,dy=v-(52+8*i)*f;
        const burst=Math.max(0,(f-.68)/.32),r=3+(9-3*i)*f+14*burst;
        withOpacity(d,Math.min(1,10*f)*(1-burst)**2,()=>{
          ring('#c4ffff',3,dx,dy,r,r*(1-.74*burst));
          d.e('#ffffff',dx-.38*r,dy-.34*r,2.1,1.5,-.5);
        });
        withOpacity(d,Math.sin(Math.PI*burst),()=>{
          for(const s of [-1,1])d.e('#dcffff',dx+s*r*.82,dy-6+12*burst,2.9);
        });
      }
    }
  }
  oval('#dce7cd',5,24,26,22,-.3);
  for(let i=0;i<2;i++)ring('#659999',4,3,24,9+8*i,7+7*i,-.2,.1,5.76);
  stream(d,13,44,-.28,'#bdf6e3',.86);
}
function bloom(d:Brush){
  const {t,at,oval,b,hook,fleck}=d;
  for(let i=0;i<8;i++)at(0,0,.785*i,()=>{
    const col=i%2?'#b75055':'#913a52';
    const clench=pulseAt(d.phase,3.45+i*.24);
    hook(col,26+5*clench,12,1,59,-26+12*clench,89,t*12);
    hook('#e88781',10,47,-6,75,4,82,29);
    if(i%2)stream(d,28,-9,.1,'#ffb0a0',.68);
  });
  for(let i=0;i<5;i++){
    const open=pulseAt(d.phase,1.1+.58*i),fill=pulseAt(d.phase,1.59+.58*i,6);
    at(0,0,1.256*i+.11*t+.17*open,()=>{
      b('#c97376',-7,0,18,-28,54,-21,79,0,39,22,8,18);
      hook('#efa699',11,6,-4,29,-22,56,-9);
      oval('#a92646',45,1,14+t*3+4*fill,13+4*fill);
      withOpacity(d,fill,()=>{d.halo('#ff7769',45,1,23);d.e('#ffcb9f',41,-5,5,3,-.52)});
    },1+.16*open-.09*fill,1+.10*fill);
  }
  oval('#8f2743',1,0,28,23);
  for(const [x,y] of [[-8,-7],[-3,11],[11,-1]])oval('#ff9d89',x,y,10+2*t);
  const bend=swayAt(d.phase,1.1),x=16+t*20+9*bend,y=-96+13*pulseAt(d.phase,4.96);
  hook('#ffd6bc',6,4,-4,14*bend,-50,x,y);
  fleck('#ffcdab',x,y,6+3*pulseAt(d.phase,4.78));
}
study('marrow_wellspring','Extraction','marrow vent','three pale chimneys and a green seam',30,spring);
study('marrow_bole','Extraction','sapheart stump','cut rings and shelf fungus',30,bole);
study('marrow_gloamheart','Extraction','gloam geode','a shard suspended in a violet orbit',28,gloom);
study('marrow_sporecrown','Extraction','vented mushroom','a gilled cap with hollow vents',29,spore);
study('marrow_cinderseam','Extraction','split basalt','a glowing fault in the rock',30,seam);
study('marrow_brinepool','Extraction','brine pool','a pale spiral between bubbling vents',29,brine);
study('marrow_gorebloom','Extraction','blood flower','five blisters and a pale filament',28,bloom);
