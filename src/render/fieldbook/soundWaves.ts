import {cycleProgress} from './livingMotion';
import type {Brush} from './portraitInk';

// Facing space, measured from the open mouth. Each wave has a short attack,
// a long fade and a silent interval before its next emission.
type Call = 'wail' | 'obol' | 'siren' | 'shriek' | 'horn' | 'howl';
const calls = {
  wail:  {starts:[.48,1.19,1.9], life:3.22, reach:99, spread:90, width:5.5},
  obol:  {starts:[0,Math.PI/2,Math.PI,3*Math.PI/2], life:3.82, reach:78, spread:43, width:3.6},
  horn:  {starts:[1.86,2.39,2.92], life:1.57, reach:68, spread:37, width:4.1},
  howl:  {starts:[1.74,2.29], life:1.64, reach:70, spread:56, width:4.8},
  shriek: {starts:[1.32,1.92,2.52], life:2.28, reach:83, spread:72, width:4.4},
  siren: {starts:[.7,1.35,Math.PI+.7,Math.PI+1.35], life:2.54, reach:86, spread:83, width:5},
};

export function soundWaves(d:Brush, call:Call, x:number, color:string){
  if(d.phase===undefined)return;
  const {c,ring,phase}=d;
  const {starts,life,reach,spread,width}=calls[call];
  const sonar=call==='obol';
  c.save();
  const alpha=c.globalAlpha;
  for(const start of starts){
    const u=cycleProgress(phase,start)*2*Math.PI/life;
    if(u>=1)continue;
    const rise=Math.min(1,u/.105);
    c.globalAlpha=alpha*rise*rise*(3-2*rise)*(1-u*u)**2;
    const size=spread*u;
    const line=width*(1-.57*u);
    if(sonar){
      ring(color,line,x+reach*u,0,5+.23*size,7+size);
    }else{
      const arc=call==='wail'?1.04:.84;
      ring(color,line,x,0,14+reach*u,18+size,0,-arc,arc);
    }
  }
  c.restore();
}
