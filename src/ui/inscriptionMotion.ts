import { PanelMotion } from './panelMotion';
import { refusalShakeX } from '../render/vis/skillRefusal';
import { uiScaleNow } from './uiScale';
import { type Brush, bone, brass, dusk, ember, glint, oval, panel, pose, ramp, sides, sin, thread } from '../render/vis/callingBrush';

import type { BindingAddress, InscriptionBlock } from '../engine/inscriptionReply';
export type { InscriptionBlock } from '../engine/inscriptionReply';

export function clasp(c: Brush, block: InscriptionBlock, ms: number, quiet: boolean) {
  const t = quiet ? .46 : ms/1280;
  const snap = ramp(t,.04,.23), lift = ramp(t,.56,.9);
  const red = '#ff7664';
  c.lineJoin = c.lineCap = 'round';
  // A common, dark silhouette keeps the refusal legible above any support art.
  if (block === 'duplicate') {
    // Two copies try to share the same impression and push apart.
    for(const s of sides){
      pose(c,s*(11-snap*5+6*ramp(t,.3,.6)),s*2,-s*.25);
      panel(c,[-6,-9,6,-9,6,8,-6,8],'#443342',bone,1.2);
      thread(c,-3,-5,0,-6,3,-5,brass,1.3);
      panel(c,[-3,1,0,-3,3,1,0,5],red,red,.8);
      c.restore();
    }
    glint(c,0,0,5*sin(Math.PI*ramp(t,.15,.58)),bone);
  } else if (block === 'fit') {
    // Mismatched teeth collide, leaving the socket unchanged.
    for(const s of sides){
      pose(c,s*(12-7*snap+6*ramp(t,.25,.6)),s*1.5);
      c.scale(s,1);
      panel(c,[6,-11,-2,-8,-2,-4,-6,-4,-6,3,-2,3,-2,9,6,11],
        s===1?'#813836':'#755238',s===1?red:bone,1.6);
      c.restore();
    }
    const end = 11*ramp(t,.16,.36);
    thread(c,6,-11,0,0,6-end*1.15,-11+end*2,dusk,4);
    thread(c,6,-11,0,0,6-end*1.15,-11+end*2,red,2);
  } else if(block==='capacity'||block==='unbound'){
    // An empty binding is hollow. A full binding closes over filled wells.
    panel(c,[0,-14,13,-5,13,6,0,14,-13,6,-13,-5],dusk,bone,1.5);
    if(block==='capacity'){
      for(let i=-1;i<=1;i++)oval(c,i*7,1,2.6,3.6,brass);
      for(const s of sides)thread(c,-9,s*(9-snap*4),0,s*(10-snap*4),9,s*(9-snap*4),red,2);
    }else{
      panel(c,[0,-8,7,0,0,8,-7,0],'#30263c',red,1.4);
      glint(c,0,-9+9*snap,4*(1-snap),bone);
    }
  } else if(block==='occupied'){
    panel(c,[-10,-10,10,-10,10,10,-10,10],'#6a3835',red,1.6);
    for(const s of sides)thread(c,-6,-6*s,0,0,6,6*s,bone,2);
  } else if (block === 'full') {
    pose(c,0,-1+3*sin(t*7)*snap);
    thread(c,-6,-8,-6,-22,6,-12,dusk,6);
    thread(c,-6,-8,-6,-22,6,-12,brass,2);
    panel(c,[-13,-8,-10,-11,10,-11,13,-8,14,10,10,13,-10,13,-14,10],'#864037',dusk,2);
    panel(c,[-13,-9,-10,-12,10,-12,13,-9,10,0,-10,0],'#613735',bone,1.4);
    panel(c,[-3,-5,3,-5,3,4,-3,4],brass,dusk);
    for (const s of sides) {
      const x=s*(21-5*snap+4*lift);
      thread(c,x,7,x+s*2,0,x,-7,red,2.5);
    }
    thread(c,-8,8,0,8,8,8,red,2.4);
    c.restore();
  } else if (block === 'foe') {
    // Two approaching profiles close on the socket.
    for (const s of sides) {
      pose(c,s*(15-9*snap+3*lift),0);
      c.scale(s,1);
      panel(c,[0,9,-4,5,1,-3,2,-14,7,-7,13,-10,9,-1,10,6,4,12,5,6],'#512331',red,1.6);
      thread(c,0,1,4,1,5,-3,bone,2);
      panel(c,[-3,6,1,6,-2,10],bone,red,.7);
      c.restore();
    }
  } else {
    // Embers gutter as the combat restriction cools.
    const flicker = sin(21*t);
    panel(c,[-11,6,-10,-5,-6,-1,0,-15,5,-6,7,-1,10,-6,11,6,6,11,-6,11],'#a72e2b',red,1.6);
    panel(c,[-6,6,-3,-3,0,0,2,-7+3*flicker,6,5,2,10,-3,10],ember,bone,1);
    for (const s of sides) glint(c,s*(7+5*t),-7-8*t,1.6+s*flicker,ember);
  }
}

// The moving cuts show which way the binding was travelling. Keep the
// familiar cause in the middle. The same stroke works on an empty well,
// an occupied Inscription, a recovery control or an exact pack cell.
function recoilCut(c: Brush, flow: BindingAddress['flow'], ms: number, quiet: boolean) {
  const t = quiet ? .32 : ms/1280;
  const stop = ramp(t,.02,.22), retreat = ramp(t,.34,.76);
  const pull = stop*(1-retreat);
  const out = flow === 'recover' || flow === 'lift';
  const double = flow === 'exchange' || flow === 'reorder';
  const along = flow === 'transfer' || flow === 'move';
  const angle = flow === 'reorder' ? -.88+1.1*pull : along ? -.35 : Math.PI/2;
  const travel = out ? 1-pull : pull;
  const mark = 27-7*travel;
  c.save();
  c.globalAlpha *= ramp(t,0,.10)*(1-ramp(t,.48,.8));
  c.rotate(angle);
  for (const s of sides) {
    if (!double && s === 1) continue;
    c.save();
    c.scale(s,1);
    const y = double ? -4 : 0;
    c.translate(mark,y);
    if (out) c.rotate(Math.PI);
    const memory = flow === 'recover' || flow === 'transfer';
    thread(c,1,-6,-3,0,1,6,dusk,4);
    thread(c,1,-6,-3,0,1,6,memory?'#cdb4ff':brass,1.8);
    if (memory) thread(c,5,-4,1,0,5,4,'#eee2ff',1.4);
    else panel(c,[-4,0,1,-3,4,0,1,3],bone,dusk,1);
    c.restore();
  }
  c.restore();
}

export class InscriptionMotion extends PanelMotion {
  private moved?: { tile: HTMLElement; translate: string; button: HTMLElement; shadow: string };
  override stop() {
    if (this.moved) {
      this.moved.tile.style.translate = this.moved.translate;
      this.moved.button.style.boxShadow = this.moved.shadow;
    }
    this.moved = undefined;
    super.stop();
  }
  show(root: HTMLElement, button: HTMLElement, block: InscriptionBlock, valid: () => boolean, flow?: BindingAddress['flow']) {
    this.stop();
    const tile = button.closest<HTMLElement>('.arts-sup-capsule') ?? button;
    const translate = tile.style.translate;
    const contact = button.getBoundingClientRect();
    const shadow = button.style.boxShadow;
    // Stored removals can wrap or be wider than the overlay. Tint the
    // actual control and use the empty end of its row when there is room.
    const stored = button.hasAttribute('data-unsocket-bag');
    const inPlace = button.hasAttribute('data-drop');
    const face = inPlace ? button.querySelector<HTMLElement>('.arts-sup-icon,.arts-rack-icon')?.getBoundingClientRect() : null;
    const insetX = face ? face.left+face.width/2-contact.left-contact.width/2 : 0;
    const insetY = face ? face.top+face.height/2-contact.top-contact.height/2 : 0;
    const row = button.parentElement?.getBoundingClientRect();
    const beside = stored && !button.nextElementSibling && row && row.right-contact.right > 52;
    const offset = beside ? { x: contact.width/2+27, y: 0 } : undefined;
    const ink = this.play('inscriptionRefusal',root,contact,valid,1280,(c,ms,quiet)=>{
      const alpha = ramp(ms,0,130)*(1-ramp(ms,790,1280));
      const scale = uiScaleNow() || 1;
      const grow = Math.max(1, scale);
      if (!quiet) tile.style.translate = ms<420 ? (refusalShakeX(ms/1000)/scale)+'px' : translate;
      c.globalAlpha *= alpha;
      const h = Math.min(54*grow,contact.height+4);
      if (stored || contact.width>131*grow) {
        button.style.boxShadow = `0 0 0 2px rgba(255,121,100,${alpha}), inset 0 0 15px rgba(206,56,39,${alpha*.53})`;
      } else {
        const w = contact.width+4;
        c.beginPath(); c.roundRect(-w/2,-h/2,w,h,5);
        c.fillStyle = '#ce382747'; c.fill();
        c.strokeStyle = '#ff7964'; c.lineWidth = 1.8; c.stroke();
      }
      const easeIn = quiet ? 0 : 5*(1-ramp(ms,0,220));
      if (inPlace) {
        // Leave the heading, neighbour and bound key readable. Occupied
        // targets briefly carry the mark in the existing icon well.
        // A failed release strains towards the removal control, then
        // settles back into its well instead of covering the next row.
        const strain = !quiet && flow === 'lift' && face ? 8*sin(Math.PI*ramp(ms,0,510)) : 0;
        pose(c,insetX+strain,insetY+easeIn*.4);
        const cap = button.classList.contains('arts-rack-seat') ? .66 : 1;
        const size = Math.min(cap,Math.max(.72,(contact.height-3)/36));
        c.scale(size,size);
      } else if (beside) {
        thread(c,-27,0,-22,0,-19,0,'#ff9270',1.8);
        pose(c,-easeIn,0);
      } else {
        thread(c,0,-h/2,0,-h/2-3,0,-h/2-6,'#ff9270',1.8);
        pose(c,0,-h/2-20+easeIn);
      }
      oval(c,0,0,21,18,'#160e18ed');
      clasp(c,block,ms,quiet);
      if (flow) recoilCut(c,flow,ms,quiet);
      c.restore();
    },0,()=>button,30,offset);
    if (ink) ink.dataset.inscriptionRefusal = block;
    this.moved = { tile, translate, button, shadow };
  }
}
