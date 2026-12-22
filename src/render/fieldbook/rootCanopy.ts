import {study} from './passTwelve';
import {footfall,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';

const bark='#805736',stalk='#637d41',fern='#8ead54',lime='#c4d46e',peat='#354c37',rose='#e48eaa',bud='#ac5571',wine='#612e4a',cream='#ffe7ab',pollen='#edb851',seed='#a37544',haze='#76a66b';
function leaf(d:Brush,x:number,y:number,a:number,k:number,col=fern){
  const {at,tint,shade,b,l,hook}=d;
  at(x,y,a,()=>{
    b(col,0,0,22,-24,54,-18,85,-8,65,7,38,16,11,12);
    hook(tint(col),5,3,0,31,-5,68,-7);
    l(shade(col,.23),2,18,-2,32,5);
  },k);
}
function roots(d:Brush,n:number,size=1){
  const {t,pair,cord,hook}=d;
  pair(s=>{
    for(let i=0;i<n;i++){
      const step=d.stride===undefined?undefined:footfall(d.stride,s,i,.38);
      const x=(i-(n-1)*.5)*38,y=(62+i%2*12)*size-18*(step?.lift??0);
      const k=x*1.9+(step?24*step.reach:s*t*14*(i%2?-1:1));
      cord(bark,8*size,x,13,k,y-17);
      hook(seed,8*size,k,y-17,k-3,y+2,k-24,y+10);
      hook(seed,4*size,k,y-16,k+9,y,k+6,y+5);
    }
  });
}
function bract(d:Brush,x:number,y:number,a:number,k:number){
  const {at,cord,hook}=d;
  at(x,y,a,()=>{
    cord(stalk,8,0,0,23,29,77,43,99,18,92,4);
    hook(fern,8,92,5,83,-9,74,14);
    for(let i=0;i<3;i++)hook(cream,7,21+21*i,23+i*6,28+21*i,41+i*5,17+21*i,47+i*6);
  },k);
}
function mouth(d:Brush,x:number,scale:number,base:string,span:number,teeth:number){
  const {phase,at,pair,b,hook}=d;
  // Hold the trap open, nip shut, ease the hinge back out.
  const t=phase===undefined?d.t:1.62*pulseAt(phase,2.5,9)-.62;
  at(x+(phase===undefined?0:7*t),0,0,()=>{
    const gap=span-10*t;
    b(wine,-61,0,-22,-gap,37,-gap,65,0,37,gap,-22,gap);
    if(teeth===3)hook(bud,8,-17,-5,-10,17,39,9);
    pair(s=>{
      at(-55,0,.16-.16*t,()=>{
        b(base,-15,0,15,59,66,76,124,45,113,10,51,27);
        b(rose,1,2,28,33,106,9,119,27,76,45,16,32);
        hook(bud,8,7,4,45,31,104,14);
        hook(lime,6,16,36,52,77,104,41);
        for(let j=0;j<teeth;j++){
          const u=26+(68/(teeth-1))*j+s*4;
          hook(cream,teeth===3?11:7,u,21,u-3,7,u+6,-8+j%2*6);
        }
      });
    });
  },scale,teeth===5?scale*.78:scale);
}
function trap(d:Brush,n:number){
  const {t,pair,oval,ring,fleck}=d;
  const coil=!n,hooked=n===1;
  roots(d,hooked?2:3,.74);
  pair(s=>{
    leaf(d,-8,12,2.64+.12*s*t,coil?1.1:.91);
    if(hooked){
      const reach=d.phase===undefined?0:pulseAt(d.phase,2.1+s*.57,5);
      bract(d,2,25,.21+.24*t*s-.36*reach,1.36+.26*reach);
    }
    else leaf(d,-22,16,2.14,.74,stalk);
  });
  if(coil){
    const wind=d.phase===undefined?0:pulseAt(d.phase,1.5,4);
    ring(peat,15,-28,0,42-9*wind,43+8*wind,.15,.62,5.76);
    ring(fern,7,-28,0,42-9*wind,43+8*wind,.15,.76,5.69);
  }
  if(n===2){
    oval(stalk,-13,0,51,53);
    pair(()=>{
      leaf(d,-6,24,1.76+t*.14,.78);
      oval(lime,-21,46,14);fleck(bark,-21,46,8);
    });
  }
  mouth(d,coil?28:hooked?20:34,coil?1.12:hooked?.59:.94,coil?'#94ad44':hooked?haze:stalk,32,coil?3:5);
}
function dragbloom(d:Brush){
  const {t,at,pair,hook,fleck}=d;
  for(let i=0;i<7;i++)at(0,0,(i+.4)*.897+.09*t,()=>{
    const spread=d.phase===undefined?0:Math.sin(d.phase-i*2*Math.PI/7);
    leaf(d,5,0,.24*spread,1.13+.18*spread,i%2?rose:bud);
    const x=99+12*spread,y=-17+24*spread;
    hook(rose,5,19,-4,74,-29,x,y);fleck(cream,x,y,5);
  });
  pair(s=>bract(d,-5,33,.49+t*.31*s,1.26));
  mouth(d,3,.61,bud,34,5);
}
function bell(d:Brush,x:number,y:number,a:number,k:number){
  const {t,glow,at,e,oval,b,l,cord,hook,fleck}=d;
  at(x,y,a,()=>{
    cord(stalk,6,-49,0,-7,0);
    b(pollen,-24,0,5,-24,35,-29,27,2,33,26,3,23);
    oval(cream,29,0,9,24);e(seed,31,0,5,18);
    const sway=d.phase===undefined?6*t:12*Math.sin(d.phase-y*.026);
    l(glow,4,28,0,46,sway);fleck(glow,46,sway,6);
    if(d.phase!==undefined){
      const u=(d.phase/(2*Math.PI)+1+y*.005)%1;
      fleck(cream,47+41*u,sway+19*u*u,5*Math.sin(Math.PI*u));
    }
    hook(cream,6,-4,-10,6,-16,22,-17);
  },k);
}
function nectar(d:Brush){
  const {t}=d;
  roots(d,2,.77);
  for(let j=-2;j<=2;j++)leaf(d,0,0,3.14+j*.56,.97,j%2?stalk:fern);
  for(let i of [-1,1,0]){
    const swing=d.phase===undefined?.18*t:.29*Math.sin(d.phase-i*1.23);
    bell(d,i?22:42,48*i,.71*i+swing,i?.86:1.05);
  }
}
function pitcher(d:Brush,swing:boolean){
  const {t,glow,at,pair,e,oval,ring,b,cord,hook,fleck}=d;
  roots(d,2,.83);
  pair(()=>{
    leaf(d,-14,12,2.13,.86,stalk);
    leaf(d,-21,9,2.91,.94);
  });
  if(swing){
    cord(bark,11,-25,0,-62,-61,4,-103,65,-68);
    leaf(d,-39,-55,-1.26,.59,lime);
  }
  const sway=d.phase===undefined?23*t:32*Math.sin(d.phase);
  const lift=d.phase===undefined?0:sway*sway/115;
  if(swing)cord(stalk,7,65,-68,54+sway,-18-lift);
  at(swing?45+sway:12,swing?4-lift:0,.21*t,()=>{
    b(swing?lime:haze,-69,-8,-47,-48,4,-37,42,-48,43,48,6,37,-48,47);
    for(let j=-1;j<=1;j++){
      if(swing){oval(seed,-18,24*j,13,10);fleck(pollen,-16,24*j,7)}
      else hook(fern,6,-51,6*j,-15,24*j,27,32*j);
    }
    oval(swing?bud:rose,42,0,29,47);e(wine,46,0,20,38);
    e(peat,48,1,15,31);ring(lime,4,51,0,10,23,.12*t,-1,1.35);
    for(let i=0;i<4;i++)fleck(glow,45+10*Math.sin(1.3*i+t),-18+i*11,4);
    if(!swing)leaf(d,16,-26,-1.43+(d.phase===undefined?0:.87*pulseAt(d.phase,1.4)),.69,haze);
    if(d.phase!==undefined){
      for(let i=0;i<3;i++){
        const u=(d.phase/(2*Math.PI)+i/3)%1;
        fleck(swing?cream:lime,56+u*(swing?51:29),17*(i-1)+u*12*Math.sin(i*7+u*5),6*Math.sin(Math.PI*u));
      }
    }
  },swing?.84:1);
}


function thornfan(d:Brush){
  const {t,at,pair,oval,hook,gem}=d;
  roots(d,2,.67);
  pair(()=>leaf(d,0,10,2.69,.91,stalk));
  for(let i=-2;i<=2;i++)at(-12,0,i*(.49-.09*t+.12*swayAt(d.phase,i*.26+1.1)),()=>{
    leaf(d,0,0,.09,.86,i%2?stalk:fern);
    hook(cream,10,39,0,72,3,115-i*i*4,0);
    hook(wine,6,88-i*i*4,1,109-i*i*4,-2,117-i*i*4,0);
  });
  oval(peat,-11,0,18);gem(lime,-6,0,14+5*pulseAt(d.phase,1.3));
}
function burr(d:Brush,x:number,y:number,k:number){
  const {t,glow,at,oval,p,l,hook,fleck}=d;
  at(x,y,.12*t+.22*swayAt(d.phase,x*.03+.8),()=>{
    for(let i=0;i<11;i++)at(0,0,.571*i,()=>hook(bark,17,31,0,59,-6,64+5*(i%2)+17*pulseAt(d.phase,i*.571,5),6));
    oval('#8e9c4b',0,0,49,42);
    l(peat,5,-43,2,-24,-4,-6,6,19,-5,33,-2);
    p(peat,11,0,33,-15,54,-2,34,10);fleck(glow,36,-3,6);
  },k);
}
function burrling(d:Brush){
  roots(d,3,.73);leaf(d,-7,2,3.28+.35*swayAt(d.phase,1.8),1.1);burr(d,1,0,.98);
}
function bramble(d:Brush){
  const {t,at,pair,p,hook}=d;
  roots(d,3,1.07);
  pair(()=>{leaf(d,-9,15,2.65,1.18);hook(cream,17,19,22,59,72,94,53+t*9)});
  for(let j=0;j<4;j++)at(41-j*29+6*swayAt(d.phase??d.stride,j*.87),0,0,()=>{
    p(peat,-52,0,-18,-47,25,-63,8,0,25,63,-18,47);
    pair(()=>{
      p(stalk,-49,0,-14,43,15,58,0,9,-17,0);
      hook(fern,9,-35,3,-8,32,7,45);
      hook(seed,13,-6,28,-22,45,-43,69+15*pulseAt(d.phase,j*.94));
    });
  });
  pair(()=>{
    hook(fern,9,21,33,-52,91,-109,27);
    leaf(d,-57,49,2.6,.64);
  });
  burr(d,44,0,.56);
}
function samara(d:Brush){
  const {t,at,pair,oval,b,l,hook}=d;
  at(0,0,d.phase===undefined?t*.44:d.phase+.12*Math.sin(2*d.phase),()=>{
    pair(()=>{
      b('#b6965e',0,2,-24,42,-31,109,-8,133,16,102,29,38);
      hook(cream,6,3,13,28,56,-14,117);
      for(let j=0;j<3;j++)l('#916237',3,7,39+j*16,-18,56+j*15);
    });
    oval(seed,6,0,31,19);l(cream,4,23,0,-22,0);
    hook(fern,7,-14,2,-45,9,-58,-14);
  },1,1-.28*pulseAt(d.phase,.3,2));
}
function sundew(d:Brush){
  const {t,at,oval,cord,fleck}=d;
  for(let j=0;j<8;j++)at(0,0,j*.785+.11*swayAt(d.phase,.785*j),()=>{
    leaf(d,0,0,.1,.92,j%2?bud:'#99526a');
    for(let i=0;i<2;i++){
      const curl=pulseAt(d.phase,.785*j+.7*i,4);
      const x=(i?61:90+7*Math.cos(j+t))-26*curl,y=(i?-22:15*t)+27*curl;
      cord(rose,i?3:5,14,2,x*.7,y+14,x,y);
      fleck(i?cream:rose,x,y,(i?5:9)+4*curl);
    }
  });
  oval(wine,0,0,25);
  for(let j=0;j<5;j++)at(0,0,j*1.256+t*.15,()=>fleck(pollen,14,0,5));
}
function heartwood(d:Brush,regent:boolean){
  const {t,at,pair,oval,b,l,hook,fleck}=d;
  roots(d,regent?4:3,1.19);
  for(let j=-2;j<=2;j++)leaf(d,-23,0,3.14+j*.58+.19*swayAt(d.phase,j*.73),1.23,j%2?lime:stalk);
  if(regent){
    pair(s=>{
      bract(d,6,27,.54+.17*t*s+.28*swayAt(d.phase,s*1.26),1.42);
      leaf(d,-6,37,1.6,1.17,fern);
      for(let i=-1;i<=1;i++)hook(cream,9,56,44,78,66,106+10*t,74+16*i);
    });
  }
  oval(peat,1,0,71,57);
  for(let i=-2;i<=2;i++)oval(cream,17*i,0,11,13+7*pulseAt(d.phase,i*.77));
  pair(()=>{
    at(0,12+4*t+11*pulseAt(d.phase,1.7,3),0,()=>{
      b(bark,-81,4,-24,-5,71,5,77,16,26,57,-49,46);
      hook(seed,13,-56,12,-21,52,54,16);
      for(let j=0;j<4;j++)l('#58382b',4,-46+j*24,7,-39+j*28,22);
    });
    if(regent)bell(d,-32,53,2.5-.18*t,.66);
    else burr(d,-41,42,.47);
  });
  if(regent){
    for(let i=-2;i<=2;i++)leaf(d,-57,0,3.14+i*1.256,.63+.21*pulseAt(d.phase,i*.57),i%2?rose:bud);
    fleck(pollen,-51,1,11+7*pulseAt(d.phase,1.1));
  }else burr(d,55,26,.46);
}
study('rootwild_coilmaw','Beast','coilmaw','coiled stem and pink lobes',24,d=>trap(d,0));
study('rootwild_dragbloom','Beast','dragbloom','rose trap and thorn lashes',26,dragbloom);
study('rootwild_sporependulum','Beast','sporependulum','slung pod and golden vents',20,d=>pitcher(d,true));
study('rootwild_thornfan','Beast','thornfan','five folding thorn spines',16,thornfan);
study('rootwild_nectar_bell','Beast','nectar bell','three swaying nectar cups',21,nectar);
study('rootwild_brambleback','Beast','brambleback','nested thorn rampart',32,bramble);
study('rootwild_windseed','Spirit','windseed','veined helicopter wings',12,samara);
study('rootwild_hookvine','Beast','hookvine','paired grappling vines',20,d=>trap(d,1));
study('rootwild_rhizarch','Beast','rhizarch','flowering split heartwood',55,d=>heartwood(d,true));
study('rootwild_burrling','Beast','burrling','burr coat and forked roots',11,burrling);
study('rootwild_hingejaw','Beast','hingejaw','hinge studs and pink traps',21,d=>trap(d,2));
study('rootwild_pitcher','Beast','sourpitcher','raised leaf lid and brimming cup',22,d=>pitcher(d,false));
study('rootwild_sundew','Spirit','sundew','eight sticky dew fronds',20,sundew);
study('rootwild_coppice','Beast','coppice matron','ripe seedcase and nestling burrs',32,d=>heartwood(d,false));
