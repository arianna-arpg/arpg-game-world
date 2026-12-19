import type { World } from '../../engine/world';
import { clamp, mixHex } from '../../core/math';
import { type Brush, pose, frond, sides, ramp, pale, arc, pi } from './keeperBrush';
import { panel, oval } from './odysseyBrush';
import { line, gleam, bead, drop } from './waymarkBrush';
import { targetSkin, type TargetSkin } from './targetFrame';
import type { InterfaceStyle } from '../../ui/interfaceStyleConfig';
import { paintHarvestHold } from './harvestHold';

type Rite=NonNullable<ReturnType<World['harvestView']>>['rites'][number];
type Material=(c:Brush,t:number,lift:number,color:string,shade:string)=>void;
const ink='#14131d';
const leaf=(c:Brush,x:number,y:number,a:number,l:number,w:number,fill:string)=>{
  pose(c,x,y,a);frond(c,l,w,1,fill,pale);c.restore();
};

/** One movement per material. Each accepted cut releases a short accent.
 * All motifs fit the same end fitting regardless of the binding widths. */
const materials:Record<string,Material>={
  amberbole(c,t,u,col,shade){
    for(const d of sides){
      leaf(c,0,-5,d===1?-.46:pi+.46,11,3.2,'#93b364');
      line(c,0,-4,6*d,-10,'#c38646',2);
    }
    drop(c,0,2+u*3,.87+.09*Math.sin(t*4),col);
    bead(c,0,-5,1.8,shade);
    gleam(c,-1.6,3+u*3,1.8,pale);
  },
  gloomcap(c,t,u,col,shade){
    for(const d of [-1,1,0]){
      pose(c,d*5.8,d?4:0,d*.36);
      if(d)c.scale(.55,.55);
      line(c,0,6,0,-3,pale,3);
      const h=6+u*3+Math.sin(t*4);
      c.beginPath();c.moveTo(-9,-1);c.bezierCurveTo(-7,-h*1.9,7,-h*1.9,9,-1);
      c.closePath();c.fillStyle=shade;c.fill();c.strokeStyle=col;c.lineWidth=1.2;c.stroke();
      oval(c,0,-1,8,1.5,col);bead(c,-3,-5,1.4,pale);c.restore();
    }
  },
  geode(c,t,u,col,shade){
    for(const d of [-1,1,0]){
      pose(c,4*d,6,d*(.49+.26*u));
      const y=d?-11:-16;
      panel(c,[-3,0,-3,y+5,0,y,3,y+5,3,0],shade,col,1.1);
      panel(c,[0,y,2,y+5,1,-1,0,-3],col,col,.6);
      line(c,-2,y+5,0,y,pale,1.4);c.restore();
    }
    gleam(c,1,-5,1.6+Math.sin(t*5),pale);
  },
  sunstone(c,t,u,col,shade){
    pose(c,0,0,t*.38);
    for(let i=0;i<8;i++){c.rotate(pi/4);line(c,6,0,(i%2?8:10)+u*2,0,col,1.4);}
    c.restore();bead(c,0,0,5.5,shade);bead(c,0,0,4,col);
  },
  frostvein(c,t,u,col){
    pose(c,0,0,.22*Math.sin(t*2));
    for(let i=0;i<6;i++){
      c.rotate(pi/3);line(c,0,0,9+u*2,0,col,1.55);
      for(const d of sides)line(c,4,0,6.5,2.6*d,col,1.2);
    }
    gleam(c,0,0,2+u,pale);c.restore();
  },
  marrowheap(c,t,u,col,shade){
    for(const d of sides){
      pose(c,0,0,d*(.64+u*.28+.04*Math.sin(t*6)));
      line(c,-7,0,7,0,shade,4);line(c,-7,-.6,7,-.6,col,2);
      for(const x of sides)for(const y of sides)bead(c,x*7,y*1.5,2.15,col);
      c.restore();
    }
  },
  cinderbloom(c,t,u,col,shade){
    for(const d of [-1,1,0]){
      pose(c,3*d,7,(-pi/2)+d*(.46+u*.3));
      frond(c,13+3*Math.sin(t*6+d*2),5,1.6,d?shade:col,col);c.restore();
    }
    drop(c,0,4,.48,pale);
  },
  tideglass(c,t,u,col,shade){
    pose(c,0,0,.12*Math.cos(t*4));
    for(const d of [-1,1]){
      arc(c,0,d*3,8,6,d<0?pi:0,d<0?2*pi:pi,col,1.4);
    }
    const y=Math.sin(t*4)*2+u;
    c.beginPath();c.moveTo(-9,y);c.bezierCurveTo(-3,-10,4,10,9,-y);c.lineTo(4,6);c.lineTo(-4,6);
    c.fillStyle=shade;c.fill();c.strokeStyle=col;c.lineWidth=1.5;c.stroke();
    bead(c,3,-3-u*3,2.2,pale);c.restore();
  },
  cropstone(c,t,u,col){
    pose(c,0,0,.14*Math.sin(t*3));line(c,0,10,0,-8,col,1.2);
    for(const d of sides)for(let i=0;i<3;i++)
      leaf(c,0,7-i*5,d>0?-.72+u*.27:pi+.72-u*.27,8,2.8,col);
    leaf(c,0,-4,-pi/2,7,2.5,col);c.restore();
  },
  aetherbloom(c,t,u,col,shade){
    pose(c,0,0,t*.65);
    for(let i=0;i<6;i++){
      c.rotate(pi/3);frond(c,8+u*3,3,1,shade,col);
    }
    c.restore();gleam(c,0,0,3.2+u,pale);
  }
};

const strokes=new WeakMap<number[],{step:number;at:number}>();
function socket(c:Brush,half:number,s:TargetSkin,active:boolean,color:string){
  const b=half;
  panel(c,[-b,-6,-b+3,-9,b-3,-9,b,-6,b,6,b-3,9,-b+3,9,-b,6],
    active?s.raised:s.base,active?color:s.edge,active?1.6:1);
  line(c,3-b,-7,b-3,-7,active?s.light:s.shade,.85);
}

export function drawRite(c:Brush,r:Rite,labels:string[],quiet:boolean,style?:InterfaceStyle){
  const s=targetSkin(style),age=Math.max(0,r.window-r.left);
  let last=strokes.get(r.steps);
  if(!last||last.step!==r.done||age<last.at){
    last={step:r.done,at:age};strokes.set(r.steps,last);
  }
  const t=quiet?0:age,enter=quiet?1:ramp(t,0,.18);
  const frac=clamp(r.left/r.window,0,1),miss=clamp(r.missT/.3,0,1);
  const strike=quiet?0:1-ramp(t-last.at,0,.29);
  const accent=miss>0?mixHex(r.accent,'#ff5440',miss):r.accent;
  const shake=quiet?0:Math.sin(miss*13)*3*miss;
  const y=r.y-48+4*(1-enter);
  pose(c,r.x+shake,y,0,.55+.45*enter);
  c.lineJoin='round';c.lineCap='round';c.textBaseline='middle';c.textAlign='center';
  c.font='bold 12px '+s.reading;
  const sizes=labels.map(label=>Math.max(20,Math.ceil(c.measureText(label).width)+12));
  const width=sizes.reduce((sum,n)=>sum+n+4,0)-4,b=width/2;
  const scale=Math.min(1,244/(width+34));
  c.scale(scale,scale);
  const x0=-b+13;
  const glyph=x0-19;
  line(c,glyph,0,x0+width,0,ink,6);
  line(c,glyph,0,x0+width,0,s.edge,2);
  pose(c,glyph,0);
  panel(c,[-13,-5,-5,-13,5,-13,13,-5,13,5,5,13,-5,13,-13,5],s.dark,s.edge,1.3);
  const symbol=materials[r.harvestId??'']??materials.geode;
  symbol(c,t,strike,accent,mixHex(ink,accent,.56));c.restore();
  let x=x0;
  labels.forEach((label,i)=>{
    const done=i<r.done,active=i===r.done,h=sizes[i]/2;
    pose(c,x+h,active?-1-strike*2:0,0,done ? .77 : 1);
    socket(c,h,s,active,accent);
    if(done){
      line(c,-4,0,-1,3,accent,2);line(c,-1,3,4,-3,accent,2);
    }else{
      c.fillStyle=active?s.title:s.text;c.fillText(label,0,.6);
      if(active){
        const rise=quiet?0:1.25*Math.sin(t*6);
        panel(c,[-4,-15-rise,4,-15-rise,0,-11-rise],accent,ink,.8);
      }
    }
    c.restore();x+=sizes[i]+4;
  });
  const timer=frac<.25?'#ff7965':accent;
  line(c,x0,14,x0+width,14,s.dark,5);
  line(c,x0,14,x0+width*frac,14,timer,2.5);
  bead(c,x0+width*frac,14,2.2,pale);
  if(strike>0&&r.done>0){
    for(const d of sides){
      pose(c,glyph+d*7*(1-strike),-7-13*(1-strike),0,strike);gleam(c,0,0,1.7,accent);c.restore();
    }
  }
  c.restore();
  if(r.pausePulse&&r.pausePulse<1)paintHarvestHold(c,r.x+shake,y,width*scale,r.harvestId,r.accent,r.pausePulse);
}
