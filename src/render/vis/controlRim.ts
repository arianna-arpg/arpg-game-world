import { AFFLICTION_CUE_CFG } from '../../data/afflictionCues';
import type { AfflictionEdge } from './afflictionEdge';
import type { ActiveFx } from '../screenFx';
import { VIS_CFG } from './visConfig';
import { type Brush, pale, pi, pose, sides, sin, cos, tau } from './keeperBrush';
import { ease, panel, thread } from './odysseyBrush';
import { aqua, gold, line, gleam } from './waymarkBrush';

type Channel='fern'|'ice'|'daze'|'reverse'|'pall'|'darken';
type Layer={from:number;target:number;start:number};
const cfg=VIS_CFG.controlRim;
const level=(l:Layer,t:number)=>l.from+(l.target-l.from)*ease((t-l.start)/(l.target?cfg.enter:cfg.retire));

/** Each renderer keeps one track per material. Refreshing a status never
 * restarts it, and removing one cannot extend the life of another. */
export class ControlRim {
  private body?:object;
  private at=0;
  private readonly layers=new Map<Channel,Layer>();
  get active(){return this.layers.size>0;}
  sample(body:object,t:number,fx:readonly ActiveFx[],quiet:boolean,dead:boolean){
    if(this.body!==body||dead||t<this.at||t-this.at>1)this.layers.clear();
    this.body=body;this.at=t;
    if(dead||!fx.length&&!this.active)return;
    const strengths={fern:0,ice:0,daze:0,reverse:0,pall:0,darken:0};
    for(const {def,id,k} of fx){
      const channel=def.kind==='stars'?'daze':def.kind==='spin'?'reverse':
        def.kind==='frost'?(id==='frozen'?'ice':'fern'):
        def.kind==='pall'||def.kind==='darken'?def.kind:undefined;
      if(channel)strengths[channel]=Math.max(strengths[channel],Math.min(1,k*(def.intensity??1)));
    }
    for(const key of Object.keys(strengths) as Channel[]){
      const target=strengths[key];
      let l=this.layers.get(key);
      if(!l&&!target)continue;
      const wash=key==='darken'||key==='pall';
      const immediate=quiet||(wash&&!AFFLICTION_CUE_CFG.specialDetails);
      if(!l||l.target!==target||immediate){
        // Give even a short stun an immediate tell, then bloom to full.
        l={start:t,from:immediate?target:l?level(l,t):wash?0:target*.32,target};
        this.layers.set(key,l);
      }
      if(!target&&level(l,t)<=0)this.layers.delete(key);
    }
    if(!this.active)return;
    const read=(key:Channel)=>{const l=this.layers.get(key);return l?level(l,t):0;};
    return {fern:read('fern'),ice:read('ice'),daze:read('daze'),reverse:read('reverse'),
      pall:read('pall'),darken:read('darken')};
  }
}
/** The edge effects run below the ordinary HUD. Reserve contrast at the
 * actual title and key labels, including mirrored couch positions. */
export function shadeControlReadout(c:Brush,amount:number,x:number,y:number,rx:number,ry:number){
  pose(c,x,y,0,amount);
  c.scale(rx,ry);
  const shade=c.createRadialGradient(0,0,0,0,0,1);
  shade.addColorStop(0,'rgba(8,9,16,.86)');
  shade.addColorStop(.68,'rgba(8,9,16,.79)');
  shade.addColorStop(1,'rgba(8,9,16,0)');
  c.fillStyle=shade;c.fillRect(-1,-1,2,2);c.restore();
}

const rim='#84d8ff',shine='#e1fbff';

/** Crystalline veins grow along the edges. No snow in the aiming area. */
function fern(c:Brush,t:number,power:number){
  const n=5;
  for(let i=0;i<n;i++){
    const u=(i+1)/n;
    pose(c,0,0,.09+i*.34,1-.42*u);
    const h=(48+19*cos(i*4.2))*(.48+.88*power);
    line(c,0,0,h,0,rim,1.5);
    for(let j=1;j<6;j++){
      const x=h*j/6;
      for(const s of sides){
        const len=h*(.19-j*.017);
        line(c,x,0,x+len,s*len,shine,1);
        if(j<4)line(c,x+len*.56,s*len*.56,x+len*1.08,s*len*.54,rim,.9);
      }
    }
    if(i%2===0)gleam(c,h*.84,0,1.9+.65*sin(t*2+i),shine);
    c.restore();
  }
}

function floes(c:Brush,extent:number,power:number,t:number,seed:number){
  const length=extent*cfg.reach*(.58+.42*power);
  const n=8;
  for(let j=n-1;j>=0;j--){
    const r=length/n;
    const x=r*(j+.18*sin(j*4.3+seed));
    const h=power*(15+11*cos(seed+j*4.5)+14*(1-j/n));
    const peak=x+r*(.55+.33*sin(j*9+seed));
    // Fishbone inclusions and a smaller crystal at the root soften the seam.
    const root=peak-.22*r;
    thread(c,root,-1,x,h*.24,root-r*.68,h*.77,'#5399bf',1.15);
    panel(c,[x-r*.25,-1,x+r*1.18,-1,peak+r*.21,h*.46,peak,h],'#315f89','#9ce4ff',1);
    panel(c,[x,-1,peak,h,peak-r*.11,h*.32],'#67b5e0','#b1e8ff',.75);
    line(c,x+r*.9,0,peak,h,shine,.7);
    if(j%2===0){
      panel(c,[root-.35*r,-1,root,h*.43,root+.21*r,-1],'#a1daf1','#8dcaef',.85);
      line(c,peak,h*.44,peak-r*.14,h*.28,rim,.7);
    }
    pose(c,0,0,0,(.5+.5*sin(t*2+seed+j))*.73);
    line(c,x,-1,peak,h,shine,1.4);
    c.restore();
  }
}

function stars(c:Brush,w:number,h:number,t:number,k:number){
  const rx=w*.34,ry=Math.min(h*.069,50),cy=ry+21;
  for(let j=0;j<6;j++){
    const a=t*cfg.orbit+j*tau/6;
    const x=w*.5+rx*cos(a),y=cy+ry*sin(a),bright=.5+.5*sin(a*3+t*2);
    pose(c,0,0,0,k*(.63+.37*bright));
    for(let m=0;m<4;m++){
      const u=a-m*.066,v=u-.066;
      line(c,w*.5+rx*cos(u),cy+ry*sin(u),w*.5+rx*cos(v),cy+ry*sin(v),'#d58c38',2.2-m*.52);
    }
    pose(c,x,y,a*.5);
    const r=(6+2*bright)*(.55+.55*k),p:number[]=[];
    for(let z=0;z<10;z++){
      const d=z%2===0?r:r*.44;
      p.push(d*sin(z*pi/5),-d*cos(z*pi/5));
    }
    panel(c,p,gold,'#7a461e',1.3);
    gleam(c,0,0,r*.5,pale);
    c.restore();c.restore();
  }
}

/** Fitted intervals already account for repetitions and the two sides.
 * Let each arrow's head and tail fade before touching a foreground cue. */
export function eddyVisibility(x:number,y:number,w:number,h:number,edge?:AfflictionEdge){
  if(!edge)return 1;
  const side=x<w*.5?-1:1;
  const margin=Math.min(x,w-x)-Math.min(w,h)*AFFLICTION_CUE_CFG.sideBand;
  if(margin>=24)return 1;
  let visible=1;
  for(const layer of edge.layers)if(layer.seats)for(const s of layer.seats){
    if(s.side!==side)continue;
    const gap=Math.abs(y-s.y*h)-s.height*h/2;
    const fade=ease((Math.max(margin,gap)-10)/14);
    visible=Math.min(visible,1-(1-fade)*s.opacity*(layer.reveal??1));
  }
  return visible;
}

function eddies(c:Brush,w:number,h:number,t:number,k:number,edge?:AfflictionEdge){
  // Tangent of a rounded rectangle keeps the curl near the edge at all aspect ratios.
  const at=(a:number)=>{
    const x=cos(a),y=sin(a),f=1/Math.pow(x**6+y**6,1/6);
    return [w*.5+(w*.5-21)*x*f,h*.5+(h*.5-21)*y*f];
  };
  for(let j=0;j<7;j++){
    const a=j*tau/7-t*cfg.turn,[x,y]=at(a),[u,v]=at(a+.025);
    const visibility=eddyVisibility(x,y,w,h,edge);
    if(!visibility)continue;
    pose(c,x,y,Math.atan2(y-v,x-u),k*visibility*(.79+.21*sin(2*t+j)));
    thread(c,-23,0,-4,7,3,0,'#277e85',3.5);
    thread(c,-18,5,-7,6,1,0,aqua,1.1);
    panel(c,[-8,-7,8,0,-8,6,-4,0],'#399e98',aqua,1.2);
    line(c,-6,-5,5,0,pale,1.1);c.restore();
  }
}

export function drawControlRim(c:Brush,width:number,height:number,time:number,quiet:boolean,ui:number,
    state:NonNullable<ReturnType<ControlRim['sample']>>,edge?:AfflictionEdge){
  const scale=Math.max(.1,Math.min(ui,width/300,height/200));
  const w=width/scale,h=height/scale,t=quiet?0:time;
  c.save();c.scale(scale,scale);c.lineJoin='round';c.lineCap='round';
  if(state.fern||state.ice)for(const x of sides)for(const y of sides){
    pose(c,x<0?w:0,y<0?h:0);
    c.scale(x,y);
    if(state.fern){
      pose(c,0,0,0,Math.min(1,state.fern*1.6)*(1-.55*state.ice));
      fern(c,t+x+y*2,state.fern);c.restore();
    }
    if(state.ice){
      pose(c,0,0,0,.86*state.ice);
      floes(c,Math.min(w,580),state.ice,t,x-y*2.57);
      c.transform(0,1,1,0,0,0);
      floes(c,Math.min(h,480),state.ice,t,y+x*1.77);
      c.restore();
    }
    c.restore();
  }
  if(state.reverse)eddies(c,w,h,t,state.reverse,edge);
  if(state.daze)stars(c,w,h,t,state.daze);
  c.restore();
}
