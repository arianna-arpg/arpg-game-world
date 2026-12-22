import { abilityEssenceOfTier } from '../data/essences';
import type { MemoryBlock } from '../engine/memoryBlock';
import { SKILL_RARITIES } from '../engine/skills';
import { ATTRIBUTES } from '../engine/stats';
import { type Brush, arc, bone, brass, glint, oval, panel, pearl, pi, pose, ramp, sides, silver, sin, tau, thread } from '../render/vis/callingBrush';
import { refusalShakeX } from '../render/vis/skillRefusal';
import { clasp } from './inscriptionMotion';
import { PanelMotion } from './panelMotion';
import { uiScaleNow } from './uiScale';

const red='#ff816d', night='#130e1c', violet='#e2b8ff';

function lock(c: Brush, t: number) {
  const lift=6*(1-ramp(t,.08,.34));
  arc(c,0,-2-lift,4,5,pi,tau,bone,2.3);
  for(const s of sides)thread(c,s*4,-2-lift,s*4,0,s*4,2,bone,2);
  panel(c,[-7,0,7,0,7,7,0,10,-7,7],'#995235',bone,1);
  oval(c,0,4,1.6,2.4,night);
  glint(c,6,1,4*sin(pi*ramp(t,.28,.6)),bone);
}

// Memories collect like loose, illuminated pages. Keep the holes in the
// fan, even at rest. The recipe itself supplies counts and rarity.
function gather(c: Brush, cue: Extract<MemoryBlock,{need:number}>, t: number) {
  const n=Math.max(2,Math.min(5,cue.need)),color=SKILL_RARITIES[cue.rarity].color;
  const join=ramp(t,.03,.38),apart=ramp(t,.46,.74);
  const spread=1.15-.42*join+.26*apart;
  for(let i=0;i<n;i++){
    const pos=(i-(n-1)/2)/(n-1);
    const has=i<cue.available;
    pose(c,0,10,spread*pos*1.72);
    panel(c,[-5,-18,1,-18,5,-14,5,0,-5,0],has?'#392948':night,has?color:red,1.4);
    if(has){
      thread(c,-2,-12,0,-12,2,-12,bone,1);
      thread(c,-2,-9,0,-9,1,-9,color,1);
      glint(c,-1,-17,3*sin(pi*join),bone);
    } else {
      for(const s of sides)thread(c,-2,-13+2*s,0,-13,2,-13-2*s,red,1.4);
    }
    c.restore();
  }
  if(cue.kind==='gift'){
    for(const s of sides){
      pose(c,s*4,3,-s*.6);
      arc(c,0,0,4,2.5,0,tau,bone,1.8);
      c.restore();
      thread(c,0,4,s*2,9,s*7,13,red,2.6);
    }
    pearl(c,0,4,2.2,red);
  }else if(cue.kind!=='copies'){
    pose(c,0,5);lock(c,t);c.restore();
  }
}

function offering(c: Brush, cue: Extract<MemoryBlock,{cost:unknown}>, t: number) {
  const color=abilityEssenceOfTier(cue.cost.tier).color;
  const rise=ramp(t,.04,.36),fall=ramp(t,.4,.73);
  const r=cue.kind==='down'?9:6;
  const y=cue.kind==='down'?-4:cue.kind==='up'?-7:-3;
  // The source is hollow. Never show a successful conversion burst.
  panel(c,[-r,y,0,y-r,r,y,0,y+r],night,color,2);
  thread(c,-r-1,y+r+1,0,y,r+1,y-r-1,red,2);
  if(cue.kind==='down'){
    for(const s of sides){
      const x=s*(3+8*rise-5*fall);
      thread(c,0,4,x,6,x,12,silver,1.6);
      thread(c,x-3,11,x,11,x+3,11,red,1.9);
    }
    return;
  }
  // Large prices need a continuous fill. Six dots would imply a
  // different price and make e.g. 7/8 and 11/12 look identical.
  if(cue.cost.count>6){
    const part=Math.max(0,Math.min(1,cue.have/cue.cost.count));
    thread(c,-14,10,0,10,14,10,'#673640',5);
    if(part>0){
      const end=-14+28*part*ramp(t,.04,.32);
      thread(c,-14,10,(end-14)/2,10,end,10,color,3);
    }
    thread(c,14,7,14,10,14,13,red,1.4);
    return;
  }
  const count=cue.cost.count,filled=cue.have;
  const step=Math.min(10,30/Math.max(1,count-1));
  for(let i=0;i<count;i++){
    const d=(i-(count-1)/2)*step;
    if(i<filled){
      const f=rise-fall;
      pearl(c,d*(1-.25*f),10-7*f,Math.min(3.1,step*.39),color);
    } else arc(c,d,10,2.4,2.4,0,tau,red,1.2);
  }
}

function stopped(c:Brush, cue:MemoryBlock, t:number) {
  const press=ramp(t,.06,.32),release=ramp(t,.46,.82);
  const pull=press-.33*release;
  switch(cue.kind){
    case 'foe': case 'hot': case 'full': case 'occupied':
      clasp(c,cue.kind,1280*t,false);
      break;
    case 'clock': {
      pose(c,0,0,-.68*(1-press)+.12*sin(pi*release));
      for(const s of sides){
        panel(c,[-9,s*11,9,s*11,7,s*6,0,0,-7,s*6],'#433043',silver,1.4);
        thread(c,-11,s*12,0,s*12,11,s*12,brass,2.7);
      }
      const h=7-4*press;
      panel(c,[-h,-h,h,-h,0,0],bone);
      panel(c,[-6,10,0,9-5*press,6,10],brass);
      pearl(c,0,2+3*press,1.6,red);
      c.restore();break;
    }
    case 'cast':
      for(const s of sides){
        const x=s*(16-6*pull);
        thread(c,x,-12,x*1.6,0,x,12,brass,2);
        thread(c,x,8,0,-5+7*s,x,-8,violet,1.8);
        glint(c,x,-9+18*pull,3,bone);
      }
      glint(c,0,0,9+3*sin(t*9),violet);glint(c,0,0,5,bone);
      break;
    case 'mana':case 'life': {
      const col=cue.kind==='mana'?'#53baff':'#ff574c';
      c.beginPath();c.moveTo(0,-15);
      c.bezierCurveTo(-3,-7,-12,0,-8,7);c.bezierCurveTo(-4,15,6,14,9,5);
      c.bezierCurveTo(11,-1,3,-8,0,-15);c.fillStyle=col;c.fill();
      c.lineWidth=1.4;c.strokeStyle=bone;c.stroke();
      glint(c,-3,-2,3,bone);
      for(let i=-2;i<=2;i++){
        const x=i*(7-1.6*pull),y=5+3*(1-press)-x*.25;
        arc(c,x,y,4,i%2?1.4:3.3,0,tau,night,3);
        arc(c,x,y,4,i%2?1.4:3.3,0,tau,brass,1.6);
      }
      break;
    }
    case 'attributes': {
      const group=ATTRIBUTES[cue.missing[0]]?.group;
      const col=group==='force'?red:group==='execution'?'#91e08c':group==='life'?bone:'#88bcff';
      for(let i=0;i<3;i++){
        const y=7-i*7+3*(1-press);
        panel(c,[-11,y,0,y-6,11,y,11,y+4,0,y-1,-11,y+4],i===2?night:col,i===2?red:bone,1.3);
      }
      thread(c,-13,13,0,13,13,13,red,2);
      break;
    }
    case 'cap':case 'rack': {
      for(let j=0;j<2;j++)for(let i=0;i<4;i++){
        const x=(i-1.5)*(8-1.55*pull),y=j*9-5;
        panel(c,[x-3,y-3,x+3,y-3,x+3,y+3,x-3,y+3],'#573446',i===3?red:bone,1);
      }
      if(cue.kind==='cap'){pose(c,0,1);lock(c,t);c.restore();}
      else for(const s of sides)thread(c,s*16,-8,s*(16-5*press),0,s*16,8,red,2);
      break;
    }
    case 'granted':
      panel(c,[-13,1,-11,-8,0,-14,11,-8,13,1,8,9,4,12,4,1,0,4,-4,1,-4,12,-8,9],'#475163',brass,1.7);
      for(const s of sides)thread(c,s*11,-2,s*6,-1,0,0,night,3);
      thread(c,0,-13,0,-8,0,-3,bone,1.8);
      glint(c,0,-3+7*press,4,bone);
      break;
    case 'max':
      for(const s of sides)thread(c,s*10,7,s*6,2,0,-5+4*(1-press),bone,3);
      thread(c,-12,-10,0,-10,12,-10,brass,3);break;
    case 'up':case 'down':case 'cost':offering(c,cue,t);break;
    case 'gift':case 'copies':case 'sealed':case 'locked':gather(c,cue,t);break;
  }
}

/** Move with the live control, including replacements made by the readiness
 * refresh. Leave the price and the bar's binding legible during the response. */
export class MemoryBlockMotion extends PanelMotion {
  protected override readonly bleed = 40;
  private marked?: { el: HTMLElement; opacity: string };
  override stop() {
    if (this.marked) this.marked.el.style.opacity=this.marked.opacity;
    this.marked=undefined;
    super.stop();
  }
  show(root:HTMLElement, find:()=>HTMLElement|null, cue:MemoryBlock, valid:()=>boolean) {
    // Start the local response.
    this.stop();
    const el=find();
    if (!el || !valid()) return;
    const b=el.getBoundingClientRect();
    const rack=el.matches('.arts-rack-seat,.arts-rack-empty');
    const gem=el.matches('[data-gemlvl]');
    const rite=el.hasAttribute('data-fontmerge')||el.hasAttribute('data-fontconv')||el.hasAttribute('data-fontreset');
    const level=el.closest('.arts-power-bar');
    // Read the icon after every repaint. A new readiness message can
    // replace the entire rack while the hand is releasing the Memory.
    const faceOf=(live:HTMLElement)=>rack?live.querySelector('.arts-rack-icon'):
      gem?live.closest('.arts-sup-capsule')?.querySelector('.arts-sup-icon'):null;
    const fadedOf=(live:HTMLElement)=>{
      const accent=live.matches('button')?live:live.querySelector<HTMLButtonElement>('button');
      return accent?.matches(':disabled')?accent:null;
    };
    const initialFaded=fadedOf(el);
    const alpha=initialFaded?Number(getComputedStyle(initialFaded).opacity):1;
    if (initialFaded) this.marked = { el: initialFaded, opacity: initialFaded.style.opacity };
    const mark=this.play('memoryBlock',root,b,valid,1380,(c,ms,quiet)=>{
      const t=quiet ? .43 : ms/1380;
      const fade=ramp(ms,0,135)*(1-ramp(ms,845,1380));
      const recoil=quiet?0:refusalShakeX(ms/1000);
      const current=find();
      if(!current)return;
      const liveFaded=fadedOf(current);
      if (liveFaded) {
        if (this.marked?.el !== liveFaded) {
          if (this.marked) this.marked.el.style.opacity = this.marked.opacity;
          this.marked = { el: liveFaded, opacity: liveFaded.style.opacity };
        }
        liveFaded.style.opacity=String(alpha+(1-alpha)*fade);
      }
      c.globalAlpha*=fade;c.lineJoin=c.lineCap='round';
      const box=current.getBoundingClientRect(),face=faceOf(current);
      const grow=Math.max(1,uiScaleNow());
      const w=Math.min(127*grow,box.width+1),h=Math.min(60*grow,box.height+1);
      c.translate(recoil,0);
      c.beginPath();c.roundRect(-w/2,-h/2,w,h,Math.min(5,h*.25));
      c.strokeStyle=red;c.lineWidth=1.8;c.stroke();
      c.fillStyle='#d93b3436';c.fill();
      let scale=.79;
      if(rite||level){
        const prev=current.previousElementSibling?.getBoundingClientRect();
        const space=prev?box.left-prev.right:0;
        if(space>42){
          const gap=Math.min(32,space/2),d=-box.width/2;
          thread(c,d,0,d-gap/2,0,d-gap+11,0,brass,1.8);
          c.translate(d-gap,0);scale=Math.min(1,space/51);
        }else scale=Math.min(.8,box.height/34);
      }else if(face){
        const f=face.getBoundingClientRect();
        c.translate(f.left+f.width/2-box.left-box.width/2,f.top+f.height/2-box.top-box.height/2);
        scale=gem ? .68 : .665;
      }
      scale*=.78+.22*ramp(t,.02,.2);
      c.scale(scale,scale);
      oval(c,0,0,20,17,'#160f1bf5');
      stopped(c,cue,t);
    },0,find,24);
    if(mark){
      mark.dataset.memoryBlock=cue.kind;
    }
  }
}
