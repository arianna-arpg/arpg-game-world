import { ESSENCES } from '../data/essences';
import type { MerchantBlock } from '../engine/merchantBlock';
import { type Brush, arc, bone, brass, dusk, glint, oval, panel, pearl, pi, pose, ramp, sides, silver, sin, tau, thread } from '../render/vis/callingBrush';
import { refusalShakeX } from '../render/vis/skillRefusal';
import { drawFullPack } from './storageMotion';
import { PanelMotion } from './panelMotion';

const red='#ff7967', gold='#ffd78a', aqua='#8de2d6', amethyst='#dbb5ff';
const duration=1400;

function stroke(c: Brush, x: number, y: number, u: number, v: number, color: string, weight=1.8) {
  thread(c,x,y,(x+u)/2,(y+v)/2,u,v,color,weight);
}

function pigment(c: Brush, cue: MerchantBlock, t: number) {
  const rise=ramp(t,.025,.34), relax=ramp(t,.5,.86);
  const press=rise-.28*relax, shine=sin(pi*ramp(t,.15,.55));
  switch(cue.kind) {
    case 'full':
      drawFullPack(c,t);
      break;
    case 'cost': {
      // A single missing denomination. The price tag stays visible on the shelf.
      const tint=ESSENCES[cue.price.essence].color;
      const part=Math.max(0,Math.min(1,cue.have/cue.price.count));
      pose(c,4-5*press,-3+2*press,1.7*(1-press));
      oval(c,0,0,10,10,dusk);
      arc(c,0,0,10,10,0,tau,tint,2.2);
      panel(c,[-5,0,-1,-6,5,-2,3,4,-3,5],tint,bone,1);
      stroke(c,-8,9,8,-9,dusk,4.8);
      stroke(c,-8,9,8,-9,red,2.4);
      c.restore();
      stroke(c,-12,13,12,13,'#703736',4);
      if(part)stroke(c,-12,13,-12+24*part*rise,13,tint,2.5);
      stroke(c,12,11,12,15,red);
      break;
    }
    case 'raid': {
      // Goblin ears and eyes over a slamming timber barricade.
      const y=3-6*press;
      pose(c,0,y);
      panel(c,[-16,-8,-6,-5,0,-11,6,-5,16,-8,10,2,5,5,0,8,-5,5,-10,2],'#48562c','#b6cb70',1.4);
      for (const s of sides) stroke(c,2*s,0,6*s,-2,gold,2.6);
      c.restore();
      for(const s of sides){
        pose(c,0,8-3*press,s*(.12+.23*press));
        panel(c,[-15,-3,15,-3,14,3,-14,3],'#69432c',brass,1.2);
        pearl(c,s*10,0,1.4,bone);
        c.restore();
      }
      glint(c,0,5,5*shine,red);
      break;
    }
    case 'trade':
      stroke(c,0,-12,0,11,brass,2.5);
      stroke(c,-5,12,5,12,brass,2.5);
      pose(c,0,-7,.5*(1-press));
      stroke(c,-12,0,12,0,bone);
      for(const s of sides) {
        const x=s*10;
        for(const q of sides)stroke(c,x,0,x+q*5,10,brass,1.3);
        panel(c,[x-5,10,x+5,10,x+3,14,x-3,14],gold,brass,1.2);
      }
      c.restore();
      stroke(c,-13,12,13,12-24*rise,dusk,4.4);
      stroke(c,-13,12,13,12-24*rise,red,2.3);
      break;
    case 'depth': {
      // A windlass lowers the lamp, catching short of the lower gallery.
      const y=-6+10*press, reached=Math.min(1,cue.have/Math.max(1,cue.need));
      for(const s of sides) {
        stroke(c,s*12,12,s*10,-11,brass,2.6);
        stroke(c,s*6,-12,s*11,-6,bone,1.7);
      }
      stroke(c,-14,-12,14,-12,gold,2.1);
      stroke(c,0,-11,0,y-5,silver,1.5);
      panel(c,[-5,y-3,0,y-7,5,y-3,4,y+5,-4,y+5],'#9b4924',gold);
      glint(c,0,y,4+shine*2,bone);
      stroke(c,-14,13,14,13,red,2.5);
      if(reached)stroke(c,-14,13,-14+28*rise*reached,13,gold,2.5);
      break;
    }
    case 'tier': {
      const n=Math.min(6,Math.max(1,cue.need)), d=23/n;
      for(const s of sides)stroke(c,8*s,13,8*s,-13,brass,2.6);
      for(let i=0;i<n;i++) {
        const y=10-i*d;
        if(i<cue.have)stroke(c,-8,y,8,y,aqua,2.3);
        else for(const s of sides)stroke(c,8*s,y,3*s,y+3*press,red,2);
      }
      glint(c,0,11-d*press*Math.min(n,cue.have+.5),4+shine,bone);
      break;
    }
    case 'service':
      for(let i=0;i<3;i++) {
        const y=6-i*6-10*(1-press);
        panel(c,[-14,y-3,14,y-3,13,y+3,-13,y+3],'#2c525b',silver,1.4);
      }
      stroke(c,-14,11,14,11,red,2.6);
      break;
    case 'reserve': case 'ledger': case 'finds': {
      const open=cue.kind==='ledger'?1-press:press;
      for(const s of sides) {
        pose(c,0,0,s*(.6-.52*open)); c.scale(s,1);
        panel(c,[0,-8,5,-11,15,-11,15,9,5,9,0,12],'#683d2a',gold,1.5);
        for(let i=0;i<3;i++)stroke(c,4,-5+i*4,11,-6+i*4,brass,1.1);
        c.restore();
      }
      if(cue.kind==='ledger') {
        stroke(c,-15,1,15,1,red,3.5);
        arc(c,0,-1,3.6,5,pi,tau,bone,2);
        panel(c,[-5,-1,5,-1,5,7,-5,7],dusk,bone,1.5);
        pearl(c,0,3,1.6,red);
      } else {
        const n=Math.min(6,Math.max(1,cue.need)), step=25/n;
        for(let i=0;i<n;i++) {
          const x=(i-(n-1)/2)*step, w=step*.36;
          if(cue.kind==='reserve'){
            const y=-12+6*ramp(t,.025+i*.05,.3+i*.05);
            panel(c,[x-w,y,x+w,y,x+w,y+14,x,y+11,x-w,y+14],'#ae4338',bone,1.1);
          }else {
            oval(c,x,0,w+1,w+1,dusk);
            arc(c,x,0,w,w,0,tau,i<cue.have?aqua:red,1.6);
            if(i<cue.have)pearl(c,x,0,w*.75*press,aqua);
          }
        }
      }
      break;
    }
    case 'proof':
      // A quill tries to leave its mark on an unproven Art.
      pose(c,-4+5*press,3-5*press,-.22+.25*press);
      panel(c,[-6,7,-3,-7,8,-14,12,-13,11,-4,4,2],amethyst,bone,1.4);
      stroke(c,-10,11,7,-9,brass);
      c.restore();
      stroke(c,-13,12,-6,12,red,2.6);
      stroke(c,2,12,12,12,red,2.6);
      glint(c,-4,10,5*shine,bone);
      break;
    case 'awakening':
      for(const s of sides) {
        const x=s*(14-6*press);
        panel(c,[x,-12,x+s*6,-5,x+s*4,4,x,11,x-s*5,3,x-s*4,-6],'#50326d',amethyst,1.6);
        stroke(c,x,-6,x,4,gold);
      }
      stroke(c,-11,7,11,7,red,3);
      glint(c,0,-2,3+5*shine,bone);
      break;
    case 'odds':
      pose(c,0,0,1.5-1.65*press);
      panel(c,[-11,-6,0,-13,11,-6,11,7,0,13,-11,7],'#334365',silver);
      stroke(c,-11,-6,0,0,silver); stroke(c,11,-6,0,0,silver);stroke(c,0,0,0,13,silver);
      pearl(c,0,-6,2,gold);
      for(const s of sides)pearl(c,s*6,4,1.8,bone);
      c.restore();
      stroke(c,-12,12,12,-12,dusk,4.6);
      stroke(c,-12,12,12,-12,red,2.4);
      break;
  }
}

/** Short local recoil, then a readable hold. The original price tag is
 * above the seal. Memory Essence purchases keep their price beside it. */
export class MerchantMotion extends PanelMotion {
  protected override readonly bleed=32;

  show(panel: HTMLElement, find: () => HTMLElement | null, cue: MerchantBlock, valid: () => boolean) {
    // Paint the merchant refusal.
    this.stop();
    const el=find();
    if(!el)return;
    const control=el.matches('button'), essence=el.hasAttribute('data-vabuy');
    const mark=this.play('merchantBlock',panel,el.getBoundingClientRect(),valid,duration,(c,ms,quiet)=>{
      const box=find()?.getBoundingClientRect();
      if(!box)return;
      const t=quiet ? .46 : ms/duration;
      const w=Math.min(136,box.width+1), h=Math.min(132,box.height+1);
      c.globalAlpha*=ramp(ms,0,120)*(1-ramp(ms,862,duration));
      const compact=h<42;
      c.translate(quiet?0:refusalShakeX(ms/1000)*(compact ? .36 : 1),0);
      c.lineJoin=c.lineCap='round';
      c.beginPath(); c.roundRect(-w/2,-h/2,w,h,4);
      c.fillStyle=control&&!essence?'#24161bfa':'#ef62421f'; c.fill(); c.lineWidth=1.9; c.strokeStyle=red; c.stroke();
      // Keep the answer inside the button. A floating pendant would
      // obstruct the picker close control or the row of live balances.
      let size=Math.min(1.16,w/36,h/40);
      if(essence) {
        c.translate(12-w/2,0);
        size=.69;
      } else if(control) {
        size=.83;
        if(w>52)for(const s of sides) {
          stroke(c,s*16,0,s*(w/2-7),0,brass,1.4);
          pearl(c,s*(w/2-7),0,1.9,gold);
        }
      } else {
        if(compact)size=Math.min(size,(h-10)/34);
        c.translate(compact?1.5:0,compact?5:4);
      }
      const scale=size*(.7+.3*ramp(t,.01,.17));
      c.scale(scale,scale);
      oval(c,0,0,19,17,'#100e19fa');
      pigment(c,cue,t);
    },0,find,20);
    if(mark)mark.dataset.merchantBlock=cue.kind;
  }
}
