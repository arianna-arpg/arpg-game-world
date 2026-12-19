import { GRAB_VERB_LABEL, type GrabVerb } from '../../engine/grab';

type Brush=CanvasRenderingContext2D;
type Point=[number,number];
const metal='#aba5ae',cream='#efe0bb',shadow='#312d33',leather='#b17a50';
const oldVerbs=new Map(Object.entries(GRAB_VERB_LABEL).map(([verb,name])=>[name,verb as GrabVerb]));
export const legacyGripVerb=(label:string)=>oldVerbs.get(label);
function stroke(c:Brush,points:Point[],color:string,width:number,solid=false):void{
  c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
  if(solid){c.closePath();c.fillStyle=color;c.fill();}
  c.strokeStyle=solid?shadow:color;c.lineWidth=width;c.stroke();
}
export function paintRestraint(c:Brush,x:number,y:number,verb:GrabVerb,frac:number,age:number):void{
  const k=Math.min(1,Math.max(0,age/.16)),close=k*k*(3-2*k);
  const opening=1-close+.70*frac;
  c.save();c.translate(x,y-3);c.lineCap='round';c.lineJoin='round';c.globalAlpha*=close;
  switch(verb){
    case 'carry':{
      // A weight-bearing sling sags between two buckled handles.
      const sag=1+2*close-2*frac;
      // Two straps cradle the padded shoulder load; the fitting stays legible at HUD scale.
      stroke(c,[[-6,-6],[-4,-9],[4,-9],[7,-5],[5,0],[-5,0]],'#8e6a5e',1,true);
      stroke(c,[[-3,-8],[-3,-1]],cream,1.15);stroke(c,[[3,-8],[3,-1]],cream,1.15);
      c.beginPath();c.moveTo(-12,-8);c.quadraticCurveTo(-8,sag,0,sag);
      c.quadraticCurveTo(8,sag,12,-8);c.lineTo(9,-9);c.quadraticCurveTo(5,sag-3,0,sag-3);
      c.quadraticCurveTo(-6,sag-3,-9,-9);c.closePath();c.fillStyle=leather;c.fill();c.strokeStyle=shadow;c.lineWidth=1.2;c.stroke();
      for(const s of [-1,1]){c.save();c.scale(s,1);c.translate(10+opening,-8);
        stroke(c,[[-2,-2],[2,-2],[3,0],[1,3],[-2,2]],cream,1,true);c.restore();}
      break;
    }
    case 'drag':{
      // The hauling rope pulls straight; struggling shakes slack into the hook.
      c.save();c.rotate(-.09+.22*opening);
      c.beginPath();c.moveTo(-14,-5);c.quadraticCurveTo(-8,-5+5*opening,0,-5);c.strokeStyle='#b59464';c.lineWidth=2.8;c.stroke();
      for(let i=0;i<3;i++)stroke(c,[[-12+i*4,-6],[-11+i*4,-4+opening]],cream,.8);
      stroke(c,[[-1,-7],[6,-7],[9,-4],[9,0],[6,2],[3,1],[2,-2],[5,-1],[6,-3],[5,-4],[-1,-4]],metal,1.2,true);c.restore();break;
    }
    case 'pin':{
      for(const s of [-1,1]){
        c.save();c.scale(s,1);c.translate(3*opening,0);
        stroke(c,[[1,-3],[4,-3],[4,-7],[9,-7],[11,-5],[8,-5],[8,-1],[1,-1]],metal,1,true);
        stroke(c,[[5,-6],[7,-6]],cream,1.1);c.restore();
      }
      c.save();c.translate(0,-5*opening);c.rotate(.19);
      stroke(c,[[-4,-9],[4,-9],[4,-7],[1,-6],[0,1],[-1,-6],[-4,-7]],cream,.9,true);c.restore();break;
    }
    case 'swallow':{
      c.save();c.translate(0,-2);
      c.beginPath();c.ellipse(0,-3,10,4.3+opening,0,0,Math.PI*2);
      c.fillStyle='#583a4c';c.fill();c.strokeStyle=shadow;c.lineWidth=1;c.stroke();
      c.save();c.translate(0,-2*opening);
      stroke(c,[[-11,-5],[-7,-10],[0,-11],[7,-10],[11,-5],[6,-7],[0,-7],[-6,-7]],'#cf9690',1,true);
      for(const x of [-5.5,5.5])stroke(c,[[x-2.2,-7.5],[x+2,-7.5],[x-.4,-1.7]],'#ffe8bd',.75,true);c.restore();
      stroke(c,[[-11,-3],[-7,1+opening],[0,3+opening],[7,1+opening],[11,-3],[5,-.8],[0,.1],[-5,-.8]],'#cb9290',1,true);
      c.restore();break;
    }
  }
  c.restore();
}
