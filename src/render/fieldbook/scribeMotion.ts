import type {Brush} from './portraitInk';
import {pulseAt,swayAt} from './livingMotion';

type Desk = 'hex' | 'dusk' | 'ledger';

function ease(x:number){
  const u=Math.min(1,Math.max(0,x));
  return u*u*(3-2*u);
}

// Paths are in page coordinates. Paint exactly as far as the nib, even
// when the whole book rocks or the writer draws it closer.
function trace(role:Desk,u:number):[number,number]{
  if(role==='hex')return [11*Math.sin(2*Math.PI*u),-16+9*Math.sin(4*Math.PI*u)];
  if(role==='dusk')return [-15+1.5*Math.sin(2*Math.PI*u),-25+19*u];
  return u<.36?[3-6*u/.36,-19+9*u/.36]:[-3+19*(u-.36)/.64,-10-9*(u-.36)/.64];
}

export function scribeMotion(d:Brush,role:Desk){
  const phase=d.phase,step=d.stride;
  if(phase===undefined&&step===undefined)return;
  const hex=role==='hex',ledger=role==='ledger';
  const p=phase??0,turn=role==='dusk'?ease(p/1.76):0;
  const start=hex?1.32:ledger?2.3:2.04,end=hex?4.89:ledger?3.63:4.23;
  const write=ease((p-.12)/(start-.12))*(1-ease((p-end)/1.1));
  const progress=ease((p-start)/(end-start));
  const swing=11*swayAt(step,1.32);
  const bx=56+swing+6*d.t+35*write,by=61-28*write+4*swayAt(phase,.64);
  const angle=(hex?-.35:ledger?-.58:.2)*(1-write)+.11*d.t;
  const scale=ledger?1.12:1;
  const [x,y]=trace(role,progress);
  const nx=bx+scale*(x*Math.cos(angle)-y*Math.sin(angle));
  const ny=by+scale*(x*Math.sin(angle)+y*Math.cos(angle));
  const a=(.28+.21*d.t)*(1-write)+(1.31+angle+.11*Math.sin(4*Math.PI*progress))*write;
  const length=43;
  // Lift in an arc clear of the hood. At contact the tip sits exactly
  // on the transformed ink path, with no residual offset from the lift.
  const lift=4*write*(1-write);
  const px=(46-swing-8*d.t)*(1-write)+(nx-length*Math.cos(a))*write+22*lift;
  const py=-58*(1-write)+(ny-length*Math.sin(a))*write-13*lift;
  const feather=hex?'#b6a0eb':ledger?'#ffe5ad':'#c1bddc';
  const color=hex?'#7939bc':ledger?'#a22934':'#516797';
  return {
    // The brush mirrors the far arm, so return its distance from the spine.
    hand:(side:number):[number,number]=>side>0?[bx-15,by+12]:[px,-py],
    paint:(book:()=>void)=>{
      d.at(bx,by,angle,()=>{
        book();
        if(turn>0&&turn<1)d.at(0,0,0,()=>{
          d.c.globalAlpha*=ease(12*turn)*ease(12*(1-turn));
          const edge=27*Math.cos(turn*Math.PI),curl=10*Math.sin(turn*Math.PI);
          d.p('#fff0d3',-21,0,-22+curl,edge,20+curl,edge,21,0);
          d.l('#c29378',2,-15,0,-14+curl,edge*.72);
        });
        const opacity=1-ease((p-end-.2)/.96);
        if(progress>0&&opacity>0){
          const ink:number[]=[];
          for(let i=0;i<=32;i++)ink.push(...trace(role,i*progress/32));
          d.c.globalAlpha*=opacity*ease(progress*20);
          d.l(color,3.1,...ink);
          if(hex)d.halo('#c190ff',x,y,14);
          if(ledger)d.halo('#ffbd67',1,9,24*pulseAt(p,end,11)+1);
        }
      },scale);
      d.at(px,py,a,()=>{
        // A feather, its shaft, ferrule and nib turn in one grip.
        d.hook(feather,17,-9,0,-32,13,-71,ledger?-30:hex?-16:26);
        d.l('#765042',4,-25,1,0,0,length-6,0);
        d.l(d.gold,5,14,0,20,0);
        d.p(color,length-9,-3,length,0,length-9,3);
        d.oval(ledger?'#986040':hex?'#e2d1bc':'#aa93a9',0,0,10,9);
        if(hex)d.fleck('#edd2ff',-16,1,4);
      });
    },
  };
}
