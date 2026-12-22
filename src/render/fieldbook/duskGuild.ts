import {study} from './passTwentyOne';
import {cycleProgress,footfall,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';

const night='#2c203c',silk='#513b61',edge='#9976a2',star='#ffdbff',steel='#b8bbd3';
// The Whisper folds a star above the palm. It never leaves the hand
// as a projectile, even as the last points dissolve.
function shadowStar(d:Brush,x:number,y:number,start:number){
  if(d.phase===undefined)return;
  const u=cycleProgress(d.phase,start)*1.78;
  if(u>=1)return;
  const size=Math.sin(Math.PI*u)**2;
  d.at(x+37+14*size,y-5,5*u,()=>{
    d.c.globalAlpha*=size;
    d.halo('#ce80ff',0,0,28);
    for(let j=0;j<4;j++)d.at(0,0,j*Math.PI/2,()=>{
      const tip=6+14*size,drift=12*(1-size);
      d.p(edge,drift,-4,drift+tip,1,drift+6,6,drift,3);
      d.l(star,2,drift,1,drift+tip,1);
    });
    d.e(night,0,0,5);d.e(star,0,0,2);
  });
}
function hood(d:Brush,role:'whisper'|'speaker'|'footpad'){
  const {t,pair,b,p,l,cord,hook,oval,e,halo,gem}=d;
  const lord=role==='speaker',quick=role==='footpad';
  const beat=lord?undefined:d.stride??d.phase;
  const drift=17*swayAt(beat,1.84);
  if(quick)pair(s=>{
    const leg=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const foot=-66+(leg?36*leg.reach:t*s*13),y=leg?47-13*leg.lift:33;
    cord(night,16,1,16,foot,y);
    if(leg)oval(night,foot,y,16,9,.36*leg.lift);
    hook(silk,19,13,14,-33,46,-111,32+s*t*17+s*drift);
  });
  else{
    p(silk,32,0,-14,-47,-125,-59+drift,-97,-15,-135,1+20*swayAt(beat,1.21),-93,19,-111,47+drift,-14,51);
    pair(s=>hook(edge,7,11,17,-48,31,-109,43+s*drift));
    if(lord){
      for(let i=-2;i<=2;i++)hook(night,22,-7,i*12,-51,i*51,-128+11*Math.abs(i),i*48+11*t);
      pair(()=>{p('#977499',-12,43,-43,88,-73,92,-36,58);gem(star,-32,62,7,-.9)});
    }
  }
  pair(s=>{
    const ready=lord?0:pulseAt(d.phase,2.73+s*(quick?.56:1.24),quick?9:5);
    const arm=lord||d.stride===undefined?s*t*12:-s*(quick?25:13)*Math.cos(d.stride-.24);
    const x=39+arm+16*ready,y=(lord?86:quick?54:69)+(quick?9:-12)*ready;
    cord(silk,14,3,29,-16,y,x,y);oval('#9c819d',x,y,10,8);
    if(quick){
      if(beat===undefined)hook(steel,14,x+2,y,82,y+8,113,y-14*s*t);
      else d.at(x,y,.53*ready-.19*s*t-.22*s*swayAt(d.stride,1.48),()=>{
        hook(steel,14,2,0,43,8,74,0);
        const glint=pulseAt(d.phase,2.96+s*.56,25);
        d.at(58,2,0,()=>{
          d.c.globalAlpha*=glint;
          halo(star,0,0,15);l(star,2,0,-9,0,9);
        });
      });
    }else if(lord)gem('#b67eb1',x+13,y,26,.32*t);
    else{
      for(let j=-1;j<=1;j++){
        const curl=10*pulseAt(d.phase,2.17+s*1.24+j*.27,9);
        const tip=beat===undefined?69+9*t*s:x+30-curl+4*swayAt(d.stride,j+.4);
        hook(star,4,x,y+j*5,beat===undefined?64:x+25,y+j*11,tip,y+13*j-7-curl);
      }
      shadowStar(d,x,y,.96+s*1.24);
    }
    hook(silk,17,13,26,-3,63,-63,68+t*15*s+9*s*swayAt(beat,.83));
  });
  const turn=lord?0:quick?.17*swayAt(beat,.31):.21*swayAt(beat,2.74);
  d.at(0,0,turn,()=>{
    b(quick?'#463151':silk,-71,4,5,-61,60,-43,78,10,40,52);
    b('#170f26',10,-1,46,-41,77,-24,75,21,44,32);
    pair(()=>{
      hook(edge,5,70,18,38,42,-6,23);
      if(lord){l(star,4,41,12,53,19);l('#d3b3c0',3,22,16,-9,43,-46,45)}
      else{halo('#dd9ad6',53,13,11);e(star,54,13,quick?6:4,quick?4:7)}
    });
  });
}
function foot(d:Brush){hood(d,'footpad')}
function whisper(d:Brush){hood(d,'whisper')}
function speaker(d:Brush){hood(d,'speaker')}
study('umbral_footpad','Umbral','footpad','a low hood above two forward blades',18,foot);
study('umbral_whisper','Umbral','shadow whisper','a peaked robe and outspread pale fingers',20,whisper);
study('speaker_of_dusk','Umbral','speaker','a fan of shadow and two violet seals',27,speaker);
