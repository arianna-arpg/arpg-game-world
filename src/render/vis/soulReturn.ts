import type { ReturnArt } from '../../data/soulReturnArt';
import type { EffectVoiceFlash } from './effectVoice';

type Brush = CanvasRenderingContext2D;
type Point = [number, number];
const ink = '#332e3b', silver = '#d4ced8', white = '#f5efdb', iron = '#746c83';
function ease(t:number,a:number,b:number):number {
  const u=Math.max(0,Math.min(1,(t-a)/(b-a))); return u*u*(3-2*u);
}
function path(c:Brush,points:Point[],color:string,width:number,fill=false):void {
  c.beginPath(); c.moveTo(...points[0]);
  for(let i=1;i<points.length;i++) c.lineTo(...points[i]);
  if(fill){c.closePath(); c.fillStyle=color; c.fill();}
  c.strokeStyle=fill?ink:color; c.lineWidth=width; c.stroke();
}
function curve(c:Brush,start:Point,a:Point,b:Point,end:Point,color:string,width:number):void {
  c.beginPath(); c.moveTo(...start); c.bezierCurveTo(...a,...b,...end); c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function wisp(c:Brush,x:number,y:number,r:number,color:string):void {
  c.save();c.translate(x,y);c.scale(r,r);
  c.beginPath();c.moveTo(0,-7);c.bezierCurveTo(4,-3,6,0,3,4);
  c.bezierCurveTo(-1,8,-7,3,-3,-2);c.quadraticCurveTo(-1,0,0,-7);
  c.fillStyle=color;c.fill();c.strokeStyle=ink;c.lineWidth=1;c.stroke();
  curve(c,[-1,3],[-2,2],[-1,0],[1,-1],white,1.1);c.restore();
}

export function paintSoulReturn(c:Brush,f:EffectVoiceFlash,t:number,art:ReturnArt):void {
  const settle=ease(t,.18,.70), tail=1-ease(t,.65,.94);
  c.save(); c.translate(f.pos.x,f.pos.y);c.lineJoin='round';c.lineCap='round';
  c.globalAlpha*=ease(t,0,.13)*(1-ease(t,.80,1));
  const angle=f.chartBearing??0, drift=(1-settle)*12, x=Math.cos(angle)*drift, y=Math.sin(angle)*drift;
  switch(art.beat){
    case 'open': {
      // A willing release: the fingers open outwards before the breath settles into the palms.
      for(const s of [-1,1]){
        c.save();c.scale(s,1);const spread=ease(t,.08,.50);
        c.rotate(-.42*(1-spread));
        path(c,[[2,6],[5,5],[9,1],[11,-4],[13,-5],[12,2],[10,7],[5,10],[2,9]],'#92b4aa',1,true);
        path(c,[[5,6],[8,3],[9,0]],white,.85);c.restore();
      }
      wisp(c,x,y-5+5*settle,.85,f.color);break;
    }
    case 'clock': {
      const drain=ease(t,.13,.73);
      c.rotate(.18*(1-drain));
      path(c,[[-6,-8],[6,-8],[4,-4],[1,0],[5,5],[6,8],[-6,8],[-4,4],[-1,0],[-5,-5]],'#5c555e',1.6,true);
      path(c,[[-8,-9],[8,-9]],'#ddbf83',2.5);path(c,[[-8,9],[8,9]],'#ddbf83',2.5);
      if(drain<.99)path(c,[[-4+3*drain,-5+4*drain],[4-3*drain,-5+4*drain],[0,0]],f.color,.6,true);
      path(c,[[-4,7],[0,6-3*drain],[4,7]],f.color,.7,true);
      c.globalAlpha*=tail;path(c,[[0,1],[0,4]],white,1);break;
    }
    case 'pain': {
      // The cord pulls taut through a wound before its two torn lips can close.
      const pull=ease(t,.10,.45);
      for(const s of [-1,1]){
        c.save();c.scale(s,1); c.translate(2.5*(1-pull),0);
        path(c,[[1,-8],[7,-4],[9,2],[6,8],[2,6],[4,2],[1,-1],[3,-4]],'#a06071',1,true);
        path(c,[[2,-6],[4,-4],[2,-1],[5,2]],'#ffc5a7',1.25);c.restore();
      }
      for(let i=0;i<3;i++){const h=-4+i*4;curve(c,[-5,h],[-10*(1-pull),h+6],[3,h+5*(1-pull)],[5,h-1],white,1.35);}
      wisp(c,x,y-1,.55*(1-.5*settle),f.color);break;
    }
    case 'pin': {
      const lock=ease(t,.16,.55);
      for(const s of [-1,1]){
        c.save();c.scale(s,1);c.translate(4*(1-lock),0);
        path(c,[[2,-9],[7,-8],[11,-3],[10,4],[6,8],[1,8],[2,4],[6,3],[7,-2],[4,-5],[1,-5]],iron,1.2,true);
        path(c,[[3,-7],[6,-6],[8,-3]],silver,1.35);c.restore();
      }
      for(let i=0;i<2;i++){const g=lock*(4+i*4);c.save();c.translate(0,8+g);c.rotate(i?-.44:.4);c.strokeStyle=silver;c.lineWidth=1.5;c.strokeRect(-2,-2,4,5);c.restore();}
      wisp(c,x*.5,y*.5,.56,f.color);break;
    }
    case 'shatter': {
      const split=ease(t,.10,.62);
      for(const s of [-1,1]){
        c.save();c.translate(s*5*split,5*split*split);c.scale(s,1);c.rotate(.53*split);
        path(c,[[0,-8],[6,-6],[8,-1],[5,5],[1,9],[2,3],[-1,0],[2,-3]],'#ab9aab',1.2,true);
        path(c,[[2,-2],[6,-3],[5,0],[2,1]],ink,.7,true);c.restore();
      }
      wisp(c,0,-1-8*settle,.65+.15*settle,f.color);break;
    }
    case 'snuff': {
      const sink=ease(t,.13,.63);
      path(c,[[-4,4],[-3,-1],[3,-1],[4,4],[8,6],[-8,6]],iron,1,true);
      c.save();c.globalAlpha*=1-sink;wisp(c,0,-5,.95*(1-.75*sink),f.color);c.restore();
      path(c,[[-7,-12+12*sink],[5,-12+12*sink],[7,-9+12*sink],[-8,-9+12*sink]],'#84778b',1,true);
      path(c,[[2,-12+12*sink],[9,-17+12*sink]],silver,1.8);
      c.globalAlpha*=sink;curve(c,[-3,0],[-9,-6],[3,-7],[-3,-12-3*sink],silver,1);break;
    }
    case 'unwind': {
      const loose=ease(t,.08,.80);
      curve(c,[-11,-5],[-2,-12],[10,11-12*loose],[4,4-6*loose],silver,2);
      curve(c,[4,4-6*loose],[-5,10-12*loose],[-7,-6],[8+4*loose,-4+9*loose],f.color,2.2);
      wisp(c,x*.5,y*.5-2,.64,f.color);break;
    }
  }c.restore();
}
