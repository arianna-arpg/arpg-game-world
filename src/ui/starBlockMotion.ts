import type { StarBlock } from '../engine/passiveRefund';
import type { StarRingBand } from '../data/passiveRingRotation';
import { type Brush, arc, bone, brass, dusk, glint, oval, panel, pearl, pi, pose, ramp, sea, sides, sin, tau, thread } from '../render/vis/callingBrush';
import { refusalShakeX } from '../render/vis/skillRefusal';
import { PanelMotion } from './panelMotion';

type Turn = { band: StarRingBand; delta: -1 | 1 };
const stop = '#ff826f', edge = '#291a23';

function font(c: Brush, t: number) {
  const fall = ramp(t,.14,.52), ebb = ramp(t,.48,.86);
  panel(c,[-9,11,-4,7,-4,3,4,3,4,7,9,11],brass,bone,1);
  panel(c,[-14,-3,14,-3,8,4,-8,4],'#664735',bone,1.2);
  oval(c,0,-3,13,3,'#211728');
  oval(c,0,-3,11-10*ebb,2.1,sea);
  pose(c,0,-14+fall*11,0,1-ramp(t,.4,.54));
  panel(c,[0,-6,3,0,2,3,0,4,-2,3,-3,0],sea,'#ceffef',1);
  c.restore();
  for(const s of sides) {
    const splash = ramp(t,.38,.72);
    glint(c,s*(4+10*splash),-3-6*sin(pi*splash),3*sin(pi*splash),bone);
  }
}

// Only the dial on the pressed control moves. The playable Star, bearings
// and paths stay at the last accepted angle.
function dial(c: Brush, turn: Turn, kind: StarBlock, t: number) {
  const catchAt = ramp(t,.06,.31), back = ramp(t,.49,.8);
  const a = turn.delta*(catchAt-back)*.85;
  oval(c,0,0,23,23,'#10151ef5');
  for(const outer of [false,true]){
    const moving = outer === (turn.band==='outer');
    pose(c,0,0,moving?a:0);
    const r = outer?19:12;
    arc(c,0,0,r,r,0,tau,moving?bone:'#806c53',moving?1.5:1);
    for(let i=0;i<8;i++){
      if (moving && !i) glint(c,0,-r,5,stop);
      else oval(c,0,-r,moving?1.8:1.1,moving?1.8:1.1,moving?brass:bone);
      c.rotate(pi/4);
    }
    c.restore();
  }
  if(kind==='font'){
    pose(c,0,1); c.scale(.69,.69); font(c,t); c.restore();
  } else {
    if (kind==='strand') {
      for(const s of sides){
        pose(c,s*3,0,-pi/4);
        arc(c,0,0,3,5,0,tau,edge,3.4);
        arc(c,0,0,3,5,0,tau,bone,1.7);
        c.restore();
      }
    } else glint(c,0,0,7,bone);
    const r=turn.band==='outer'?19:12;
    pose(c,0,0,a);
    thread(c,0,-5,0,-8,0,-r,stop,1.8);
    c.restore();
  }
  pose(c,0,0,turn.delta*.98);
  panel(c,[-3,-24,3,-24,0,-16],stop,edge,.9);
  glint(c,0,-18,5*sin(pi*ramp(t,.23,.52)),bone);
  c.restore();
}

function crest(c: Brush, t: number) {
  const settle = ramp(t,.15,.54);
  pose(c,0,-3*(1-settle));
  for(const s of sides){
    thread(c,0,3,s*2,10,s*11,11,brass,2);
    thread(c,0,3,s*6,8,s*5,14,bone,1);
    thread(c,s*5,9,s*9,7,s*12,7,brass,1.1);
  }
  panel(c,[-12,-8,-5,-4,0,-13,5,-4,12,-8,8,3,-8,3],brass,bone,1.3);
  pearl(c,0,-3,2.4,stop);
  c.restore();
}

/** The link points at a real dependent allocation, including rotated
 * neighbours. Stop short of its face and leave the original ink visible. */
function tension(c: Brush, t: number, from: DOMRect, to?: DOMRect) {
  const x=to ? to.left+to.width/2-from.left-from.width/2 : 1;
  const y=to ? to.top+to.height/2-from.top-from.height/2 : -.55;
  const len=Math.max(1,Math.hypot(x,y));
  const angle=Math.atan2(y,x);
  const end = to ? Math.min(94,len) : 45;
  const reach = Math.max(12,end-Math.max(9,(to?.width??0)*.5+2));
  const joins = !!to && len<=94;
  const tight=ramp(t,.04,.33)*(1-ramp(t,.56,.87));
  pose(c,0,0,angle);
  for(const s of sides) {
    const h=3+4*(1-tight);
    thread(c,7,0,reach*.58,s*h,reach,0,edge,3.8);
    thread(c,7,0,reach*.58,s*h,reach,0,s>0?stop:bone,1.4);
  }
  const links = Math.max(1,Math.floor((reach-7)/8));
  for(let i=0;i<links;i++){
    const at=9+(reach-9)*(i+.5)/links;
    arc(c,at,0,4.7,i===1?1.7:3.3,0,tau,edge,3);
    arc(c,at,0,4.7,i===1?1.7:3.3,0,tau,i===1?bone:brass,1.6);
  }
  glint(c,8+(reach-8)*ramp(t,.13,.55),0,5*sin(pi*ramp(t,.1,.68)),bone);
  if(joins){
    const r=end-reach;
    for(const s of sides) {
      const a=pi+s*.66;
      arc(c,end,0,r,r,a-.62,a+.62,edge,4);
      arc(c,end,0,r,r,a-.62,a+.62,stop,2);
    }
  } else glint(c,reach,0,4,stop);
  c.restore();
}

export class StarBlockMotion extends PanelMotion {
  protected override readonly bleed = 64;
  show(root: HTMLElement, target: SVGCircleElement | HTMLButtonElement, kind: StarBlock, valid: () => boolean,
    turn?: Turn, dependent?: SVGCircleElement | null) {
    const button = target instanceof HTMLButtonElement;
    const point = target.getBoundingClientRect();
    const offset = button ? { x:0, y:22 } : undefined;
    this.play('starBlock',root,point,()=>target.isConnected && valid(),1460,(c,ms,quiet)=>{
      const t=quiet ? .39 : ms/1460;
      c.globalAlpha *= ramp(ms,0,160)*(1-ramp(ms,960,1460));
      c.lineCap=c.lineJoin='round';
      const recoil=quiet?0:refusalShakeX(ms/1000);
      pose(c,recoil,button?-22:0);
      if (button) {
        const w = Math.min(128,point.width+3);
        c.beginPath();c.roundRect(-w/2,-point.height/2,w,point.height,4);
        c.fillStyle='#b546393d';c.strokeStyle=stop;c.lineWidth=1.7;c.fill();c.stroke();
        thread(c,0,point.height/2,0,14,0,21,brass,2);
        c.translate(0,37);
      } else {
        const r=Math.min(28,Math.max(11,point.width*.5+4));
        for(const s of sides){
          pose(c,0,0,s*pi/2);
          const a=.66+.53*ramp(t,.05,.32);
          arc(c,0,0,r,r,-a,a,edge,4);
          arc(c,0,0,r,r,-a,a,stop,2);
          c.restore();
        }
      }
      if(turn) dial(c,turn,kind,t);
      else if(kind==='path'||kind==='shared'||kind==='vocation'){
        tension(c,t,target.getBoundingClientRect(),dependent?.isConnected?dependent.getBoundingClientRect():undefined);
      } else {
        if(!button)c.translate(0,-34+4*ramp(t,.08,.37));
        oval(c,0,0,19,19,'#10151ef2');
        if(kind==='font')font(c,t);
        else if(kind==='root')crest(c,t);
        else {
          arc(c,0,-4,6,8,pi,tau,bone,2);
          panel(c,[-10,-4,10,-4,9,10,-9,10],dusk,stop,1.5);
          glint(c,0,3,5,kind==='fallen'?bone:stop);
        }
      }
      c.restore();
    },0,()=>target,68,offset);
  }
}
