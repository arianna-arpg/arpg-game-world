import type { WorkshopBlock } from '../engine/workshop';
import { ESSENCES } from '../data/essences';
import { type Brush, arc, bone, brass, ember, glint, oval, panel, pearl, pi, pose, ramp, sea, sides, silver, sin, tau, thread } from '../render/vis/callingBrush';
import { refusalShakeX } from '../render/vis/skillRefusal';
import { PanelMotion } from './panelMotion';
import { uiScaleNow } from './uiScale';

const red='#ff8066', shade='#180f1b', iron='#555566', hide='#80422f', lilac='#e2afff';

function padlock(c: Brush, t: number, col: string) {
  const lift = 6*(1-ramp(t,.08,.34));
  pose(c,0,-lift);
  arc(c,0,-3,6,7,pi,tau,col,3);
  for(const s of sides)thread(c,6*s,-3,6*s,-1,6*s,3,col,3);
  c.restore();
  panel(c,[-10,-2,10,-2,10,8,0,12,-10,8],hide,bone,1.3);
  panel(c,[-9,-1,9,-1,8,2,-8,2],brass);
  oval(c,0,3,2.2,2.2,shade);
  panel(c,[-.9,3,.9,3,2,8,-2,8],shade);
  glint(c,7,-2,5*sin(pi*ramp(t,.27,.55)),bone);
}

function hammer(c: Brush, t: number, bench: boolean, cap: number) {
  const hit = ramp(t,.1,.32), spring = ramp(t,.33,.55);
  pose(c,-8,2,-.75+.84*hit-.19*spring);
  thread(c,0,3,6,-1,12,-6,brass,3.4);
  panel(c,[6,-10,11,-15,20,-5,15,0],iron,silver,1.4);
  thread(c,12,-2,14,-4,18,-7,bone,1.3);
  c.restore();
  const flare = sin(pi*ramp(t,.24,.59));
  if(bench){
    panel(c,[-15,2,14,2,12,6,6,7,6,10,10,13,-7,13,-4,9,-5,7,-11,6],iron,silver,1.2);
    thread(c,-14,2,0,2,14,2,red,2);
    const n=Math.min(5,cap);
    for(let j=0;j<n;j++)oval(c,1+(j-(n-1)/2)*4,5,1.4,1.4,ember);
  }else{
    panel(c,[-10,4,9,4,11,9,6,12,-7,12,-12,8],hide,brass,1.2);
    for(const s of sides)thread(c,1,6,s*3,11,s*6,6,bone,1.2);
  }
  for(const s of sides)glint(c,5+s*10*hit,-2-5*spring,4*flare,ember);
}

// Keep a common recoil for failure. The material explains the restriction.
function motif(c: Brush, cue: WorkshopBlock, t: number) {
  const catchAt=ramp(t,.08,.32), back=ramp(t,.36,.64);
  const snap=catchAt-.26*back;
  switch(cue.kind) {
    case 'level': {
      const y=5*(1-snap);
      for(const s of sides)thread(c,s*13,-5+y,s*8,-8+y,0,-11+y,red,2.4);
      thread(c,-12,-13,0,-13,12,-13,bone,1.8);
      c.font='bold 15px Verdana';c.textAlign='center';c.textBaseline='middle';
      c.lineWidth=3;c.strokeStyle=shade;c.fillStyle='#fff1d3';
      c.strokeText(String(cue.required),0,4,27);c.fillText(String(cue.required),0,4,27);
      break;
    }
    case 'pack': {
      const squeeze=sin(pi*catchAt);
      c.scale(1+.13*squeeze,1-.14*squeeze);
      arc(c,0,-8,6,5,pi,tau,brass,2.4);
      panel(c,[-11,-6,-7,-9,7,-9,11,-6,13,8,9,12,-9,12,-13,8],hide,bone,1.4);
      panel(c,[-11,-5,11,-5,9,1,0,4,-9,1],'#bb643d',bone,1.1);
      for(const s of sides){
        thread(c,s*6,-7,s*6,2,s*6,10,shade,2.6);
        const x=s*(17-5*snap);
        panel(c,[x+s*4,-3,x,1,x+s*4,5],red);
      }
      panel(c,[-3,1,3,1,3,6,-3,6],brass,bone,1);
      break;
    }
    case 'quest': {
      const h=4+7*catchAt;
      panel(c,[-10,-h,7,-h,7,h,-10,h],'#e8c48a',brass,1);
      for(const s of sides)thread(c,-12,s*h,0,s*h,9,s*h,bone,3);
      for(let i=0;i<3;i++)thread(c,-7,-6+4*i,-4,-6+4*i,2-i,-6+4*i,hide,1);
      panel(c,[3,7,9,4,12,14,7,11,4,14],'#aa302a');
      pearl(c,7,5,5,'#de4530');
      arc(c,5,-2,10,10,-pi/2,-pi/2+pi*.64*catchAt,sea,2);
      panel(c,[1,-12,7,-16,7,-8],sea);
      break;
    }
    case 'lock':case 'spoken':padlock(c,t,cue.kind==='spoken'?lilac:brass);break;
    case 'budget':hammer(c,t,true,cue.cap);break;
    case 'crafted':hammer(c,t,false,0);break;
    case 'sockets': {
      const n=Math.max(1,Math.min(5,cue.cap)),step=Math.min(13,36/n),r=step*.42;
      for(let i=0;i<n;i++){
        const x=(i-(n-1)/2)*step,seat=ramp(t,i*.07,.27+i*.07);
        arc(c,x,0,r,r,0,tau,silver,1.8);
        pearl(c,x,-9*(1-seat),r*.72,red);
        glint(c,x+1,-2,3*sin(pi*seat),bone);
      }
      for(const s of sides)thread(c,-14,s*(12-4*back),0,s*(12-4*back),14,s*(12-4*back),brass,1.5);
      break;
    }
    case 'sealed': {
      // Two bindings cross, then the centre pins the weave shut.
      for(const s of sides){
        pose(c,s*7*(1-catchAt),0,s*pi/4);
        arc(c,0,0,6,15,0,tau,shade,4);
        arc(c,0,0,6,15,0,tau,s>0?brass:bone,2);
        c.restore();
      }
      pose(c,0,-6*(1-catchAt));
      panel(c,[0,-6,5,0,0,6,-5,0],'#82495b',bone,1.2);
      glint(c,0,0,4,lilac);
      c.restore();
      break;
    }
    case 'exalted': {
      c.translate(0,6*(1-catchAt));
      panel(c,[-14,-8,-6,-2,0,-13,6,-2,14,-8,9,6,-9,6],'#823b95',lilac,1.6);
      thread(c,-9,9,0,11,9,9,bone,2.5);
      glint(c,0,0,5,bone);
      for(const s of sides)glint(c,s*12,-9-4*back,3*sin(pi*back),lilac);
      break;
    }
    case 'runes': {
      for(const s of sides){
        const d=s*(7-6*catchAt+5*back);
        thread(c,d,-11,d+s*14,0,d,11,lilac,2);
        glint(c,d,0,3,bone);
      }
      thread(c,5,-14,0,-1,-5,14,red,2);
      break;
    }
    case 'funds': {
      const col=ESSENCES[cue.cost.essence].color;
      panel(c,[-8,-11,-1,-8,8,-11,5,-5,-5,-5],hide,brass,1.4);
      panel(c,[-5,-4,5,-4,12,6,9,12,-9,12,-12,6],hide,bone,1.4);
      thread(c,-7,-5,0,-4,7,-5,brass,2.6);
      arc(c,0,4,5,5,0,tau,col,2);
      thread(c,-6,10,0,4,6,-2,red,2);
      for(const s of sides)glint(c,s*(6+7*catchAt),-5-8*catchAt,3*(1-back),col);
      break;
    }
    case 'cell': break; // The actual footprint is the mark.
  }
}

// Match a living target by item identity after the panel rebuilds. In
// particular, the old Craft and Commune buttons may have ceased to exist.
function anchor(root: HTMLElement, b: WorkshopBlock) {
  const find = (selector: string) => root.querySelector<HTMLElement>(selector);
  const {uid}=b;
  if (b.kind==='cell') return find(`[data-cell="${b.x}:${b.y}"]`);
  if (b.kind==='level' && b.slot) return find(`[data-doll="${b.slot}"]`);
  if ('index' in b && b.index!=null)
    return find(`[data-oracle-line="${uid}:${b.index}"] .bind-btns > :first-child`);
  if (b.kind==='sockets' || b.kind==='budget' || b.kind==='funds'){
    if (!find(`[data-ctar="${uid}"].bound`)) return null;
    if (b.kind==='funds' && b.affix) return find(`[data-craft="${uid}:${b.affix}"]`);
    if (b.kind==='budget' && b.from==='smith') return find('[data-craft-limit] span');
    return find(`[data-chisel="${uid}"]`);
  }
  return find(`[data-item-uid="${uid}"][data-drag]`);
}

export class WorkshopBlockMotion extends PanelMotion {
  protected override readonly bleed = 46;
  private marked?: { el: HTMLElement; opacity: string; shadow: string; translate: string };

  override stop() {
    const m = this.marked;
    if (m) {
      m.el.style.opacity = m.opacity;
      m.el.style.boxShadow = m.shadow;
      m.el.style.translate = m.translate;
      this.marked = undefined;
    }
    super.stop();
  }

  show(root: HTMLElement, cue: WorkshopBlock, valid: () => boolean) {
    this.stop();
    const find=()=>anchor(root,cue);
    const el=find();
    if (!el || !valid()) return;
    const box=el.getBoundingClientRect();
    const cell=cue.kind==='cell';
    const beside=!(cell || cue.kind==='pack' || cue.kind==='quest' || cue.kind==='level' || cue.kind==='lock');
    const right = box.right+57 < Math.min(innerWidth,root.getBoundingClientRect().right);
    const left = box.left-57 > Math.max(0,root.getBoundingClientRect().left);
    const side=right?1:left?-1:0;
    const offset=beside ? {x:side*(box.width/2+31),y:side?0:-box.height/2-23} : undefined;
    const syncMarked = (live: HTMLElement) => {
      if (this.marked?.el === live) return this.marked;
      if (this.marked) {
        this.marked.el.style.opacity = this.marked.opacity;
        this.marked.el.style.boxShadow = this.marked.shadow;
        this.marked.el.style.translate = this.marked.translate;
      }
      return this.marked = {
        el: live,
        opacity: live.style.opacity,
        shadow: live.style.boxShadow,
        translate: live.style.translate,
      };
    };
    if (!cell) syncMarked(el);
    const mark=this.play('workshopBlock',root,box,valid,1450,(c,ms,quiet)=>{
      const t=quiet ? .47 : ms/1450;
      const fade=ramp(ms,0,150)*(1-ramp(ms,930,1450));
      c.globalAlpha*=fade;
      c.lineCap=c.lineJoin='round';
      const recoil=quiet?0:refusalShakeX(ms/1000);
      const scale=uiScaleNow() || 1;
      const live=find();
      if(!live)return;
      const liveBox=live.getBoundingClientRect();
      if (cell) {
        // Only cells inside the board light up, including partial edge fits.
        for(let j=0;j<cue.h;j++)for(let i=0;i<cue.w;i++){
          const tile=root.querySelector(`[data-cell="${cue.x+i}:${cue.y+j}"]`)?.getBoundingClientRect();
          if(!tile)continue;
          const w=tile.width,h=tile.height;
          pose(c,tile.x-liveBox.x+recoil,tile.y-liveBox.y);
          c.fillStyle='#8e2529ae';c.strokeStyle=red;c.lineWidth=1.8;
          c.beginPath();c.roundRect(-w/2,-h/2,w,h,4);c.fill();c.stroke();
          const r=Math.min(w,h)*.23*ramp(t,.02,.21+(i+j)*.035);
          for(const s of sides){
            thread(c,-r,s*r,0,0,r,-s*r,shade,4.6);
            thread(c,-r,s*r,0,0,r,-s*r,bone,2.2);
          }
          c.restore();
        }
        return;
      }
      const saved=syncMarked(live);
      if (beside) {
        if (live.matches(':disabled')) live.style.opacity=String(.42+.58*fade);
        live.style.boxShadow=live.tagName==='SPAN'
          ? `-4px 0 0 rgba(255,133,96,${fade}), 0 2px 8px rgba(247,100,49,${.26*fade})`
          : `0 0 0 1px rgba(255,133,96,${fade}),0 0 10px rgba(247,100,49,${.36*fade})`;
        if(side)thread(c,-31*side,0,-28*side,0,-19*side,0,red,1.8);
        else thread(c,0,19,0,21,0,23,red,1.8);
      } else {
        if(!quiet)live.style.translate=recoil ? (recoil/scale)+'px' : saved.translate;
        const w=liveBox.width+1,h=liveBox.height+1;
        c.translate(recoil,0);
        c.beginPath();c.roundRect(-w/2,-h/2,w,h,4);
        c.fillStyle='#791d2d66';c.fill();c.lineWidth=2;c.strokeStyle=red;c.stroke();
        // Pin to the lower part of large pieces, leaving the item face visible.
        c.translate(0,Math.max(0,h/2-18));
      }
      const size=(beside?1:Math.min(1,(Math.min(liveBox.width,liveBox.height)+3)/(40*scale)))*(.78+.22*ramp(t,0,.21));
      c.scale(size,size);
      if(beside)c.translate(recoil,0);
      // A single cell has no spare gutter. Keep the backing inside it
      // while retaining the same size for the number and its chevron.
      oval(c,0,0,!beside && liveBox.width<38*scale ? 16 : 21,!beside && liveBox.height<38*scale ? 15.5 : 18,'#160e18f5');
      motif(c,cue,t);
    },0,find,25,offset);
    if(mark){
      mark.dataset.workshopBlock=cue.kind;
    }
  }
}
