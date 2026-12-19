import type { Seat, World } from '../engine/world';
import type { StorageBlock } from '../engine/storageBlock';
import type { MetaAction } from '../net/intent';
import { type Brush, arc, bone, brass, dusk, glint, oval, panel, pearl, pi, pose, ramp, sides, silver, sin, tau, thread } from '../render/vis/callingBrush';
import { refusalShakeX } from '../render/vis/skillRefusal';
import { clasp } from './inscriptionMotion';
import { PanelMotion } from './panelMotion';

const coral = '#ff8068', teal = '#93e7d6', violet = '#e3bbff';

function face(c: Brush, x: number, y: number, r: number, tint: string) {
  panel(c,[x-r,y,x,y-r*1.25,x+r,y,x,y+r*1.25],dusk,tint,1.8);
  pearl(c,x,y,r*.39,tint);
}

export function drawFullPack(c: Brush, t: number) {
  const press=ramp(t,.04,.33)-.42*ramp(t,.49,.87);
  // A bulging leather satchel and a drawstring that tightens, then relaxes.
  const neck=9-5*press;
  c.beginPath(); c.moveTo(-neck,-7);
  c.bezierCurveTo(-20,4,-13,13,0,13);
  c.bezierCurveTo(13,13,20,4,neck,-7);
  c.lineTo(10,-13); c.lineTo(-10,-13); c.closePath();
  c.fillStyle='#81472d'; c.fill(); c.strokeStyle=bone; c.lineWidth=1.7; c.stroke();
  for (const s of sides) {
    thread(c,0,-6,s*(14+press*4),-9,s*(9+press*7),2,coral,2.4);
    thread(c,s*2,-3,s*9,2,s*8,7,brass,1.6);
  }
  thread(c,-neck-1,-6,0,-4,neck+1,-6,bone,2.2);
  face(c,0,3,4,brass);
}

function drawBlock(c: Brush, block: StorageBlock, t: number) {
  const snap=ramp(t,.04,.33), ease=ramp(t,.49,.87);
  const press=snap-.42*ease, flash=sin(pi*ramp(t,.15,.5));
  switch (block.kind) {
    case 'hot': case 'foe':
      clasp(c,block.kind,t*1280,false);
      break;
    case 'pack': drawFullPack(c,t); break;
    case 'reserve':
      // Paged account reserve. Separate leaves fold under a metal clasp.
      for (let i=-1;i<=1;i++) {
        pose(c,0,12,i*(.72-.43*press));
        panel(c,[-7,0,-7,-22,3,-22,7,-18,7,0],'#513066',i===1?bone:violet,1.4);
        face(c,0,-13,3.2,violet);
        c.restore();
      }
      thread(c,-13,7,0,8,13,7,coral,3);
      glint(c,0,7,3+4*flash,bone);
      break;
    case 'locker': case 'private':
      // A banded chest with a single keyhole. An account seal cannot enter it.
      panel(c,[-13,-3,13,-3,12,11,-12,11],'#315867',silver,1.8);
      pose(c,0,-3-7*(1-press));
      panel(c,[-14,0,-13,-5,-9,-8,9,-8,13,-5,14,0],'#467788',teal,1.7);
      c.restore();
      for (const s of sides) thread(c,8*s,-3,8*s,3,8*s,10,brass,2);
      if (block.kind==='private') {
        face(c,0,-1,8,violet);
        thread(c,-8,8,0,0,8,-8,coral,2.8);
      } else {
        pearl(c,0,1,4,brass); pearl(c,0,1,1.9,dusk);
        thread(c,0,2,0,4,0,6,dusk,2);
        thread(c,-12,-3,0,-3,12,-3,coral,2);
      }
      break;
    case 'board':
      // The casket rosette fills from the rim inwards.
      arc(c,0,0,14,14,0,tau,brass,1.7);
      for (const s of sides) for (const q of sides) face(c,s*6,q*6,3.3,teal);
      face(c,0,-9*(1-press),5.6,coral);
      glint(c,0,0,7*flash,bone);
      break;
    case 'duplicate':
      for (const s of sides) {
        pose(c,s*(11-5*press),s*2,s*.28);
        face(c,0,0,7,s<0?teal:coral);
        c.restore();
      }
      thread(c,-3,13,0,0,3,-13,bone,2.3);
      glint(c,0,0,7*flash,bone);
      break;
    case 'exchange':
      for (const s of sides) {
        pose(c,0,0,s<0?pi:0);
        const tip=13-5*press;
        thread(c,-11,2,-13,-7,tip,-7,s>0?teal:coral,2.4);
        panel(c,[tip,-12,tip+5,-7,tip,-2],s>0?teal:coral);
        c.restore();
      }
      thread(c,-5,-5,0,0,5,5,bone,2.4);
      thread(c,5,-5,0,0,-5,5,bone,2.4);
      break;
    case 'edge': case 'cell': {
      // Use the dimensions of the actual payload, including the grab offset
      // in the landing check. A corner stop and a blocked cell read differently.
      const w=block.size?.w??1,h=block.size?.h??1;
      const d=24/Math.max(2,w,h), clip=block.clip;
      const dx=clip ? Math.sign(clip.left-(w-clip.right)) : 0;
      const dy=clip ? Math.sign(clip.top-(h-clip.bottom)) : 0;
      const x=-w*d/2+dx*4*(1-press), y=-h*d/2+dy*4*(1-press);
      for (let i=0;i<w;i++) for (let j=0;j<h;j++) {
        const outside=clip && (i<clip.left || i>=clip.right || j<clip.top || j>=clip.bottom);
        const l=x+i*d+1.2, top=y+j*d+1.2, a=d-2.4;
        c.fillStyle=outside?'#923e38':'#24565a'; c.fillRect(l,top,a,a);
        c.lineWidth=1.3; c.strokeStyle=outside?coral:teal; c.strokeRect(l,top,a,a);
      }
      if (clip) {
        const u=x+d*(dx>0?clip.left:clip.right),v=y+d*(dy>0?clip.top:clip.bottom);
        if (dx) thread(c,u,-14,u,0,u,14,bone,2);
        if (dy) thread(c,-14,v,0,v,14,v,bone,2);
        glint(c,dx?u:0,dy?v:0,6*flash,bone);
      } else {
        face(c,0,0,7,coral);
        thread(c,-9,9,0,0,9,-9,coral,2);
      }
      break;
    }
    case 'cast':
      for (const s of sides) {
        thread(c,-12,s*10,0,-s*18,12,s*10,violet,2);
        glint(c,-12+24*press,s*5,3,bone);
      }
      glint(c,0,0,10+3*flash,brass); glint(c,0,0,5,bone);
      break;
    case 'fallen':
      panel(c,[-10,-6,-5,-11,5,-11,10,-6,10,0,5,5,5,10,-5,10,-5,5,-10,0],dusk,bone,2);
      for (const s of sides) oval(c,4*s,-2,2.6,3,coral);
      break;
    case 'host': case 'account':
      arc(c,0,-3,11,11,0,tau,violet,1.9);
      face(c,0,-3,6,brass);
      for(const s of sides)thread(c,0,8,s*3,10,s*8,13,brass,2);
      thread(c,-11,9,0,-2,11,-13,coral,2.6);
      break;
  }
}

/** One player action owns one transient cue. Follow the live address even
 * when a refresh replaces the tile, and never bleed into another seat. */
export class StorageMotion extends PanelMotion {
  protected override readonly bleed = 76;
  constructor(private world: () => World, private owner: (root?: HTMLElement) => Seat,
    private inventory: () => HTMLElement, private drawn: (root: HTMLElement) => boolean) { super(); }

  request(root: HTMLElement | undefined, selector: string, action: MetaAction, refresh: () => void) {
    this.stop();
    const world=this.world(), seat=this.owner(root);
    const before=world.lastStorageBlock.get(seat);
    world.requestMeta(action);
    const block=world.lastStorageBlock.get(seat);
    refresh();
    if (block && block!==before && this.world()===world && this.owner(root)===seat)
      this.show(root,selector,block);
  }

  show(root: HTMLElement | undefined, selector: string, block: StorageBlock) {
    // Paint the response at the live control.
    this.stop();
    const world=this.world(),seat=this.owner(root),panel=root??this.inventory();
    const find=()=>panel.querySelector<HTMLElement>(selector);
    const tile=find();
    if (!tile) return;
    const valid=()=>this.world()===world && this.owner(root)===seat && this.drawn(panel);
    const mark=this.play('storageBlock',panel,tile.getBoundingClientRect(),valid,1360,(c,ms,quiet)=>{
      const el=find();
      if (!el) return;
      const t=quiet ? .44:ms/1360, fade=ramp(ms,0,120)*(1-ramp(ms,824,1360));
      const b=el.getBoundingClientRect();
      const w=Math.min(256,b.width+1), h=Math.min(112,b.height+1);
      c.globalAlpha*=fade;
      c.translate(quiet?0:refusalShakeX(ms/1000),0);
      c.lineJoin=c.lineCap='round';
      c.beginPath(); c.roundRect(-w/2,-h/2,w,h,Math.min(5,h*.23));
      c.fillStyle='#db452d35'; c.fill(); c.strokeStyle=coral; c.lineWidth=1.8; c.stroke();
      const side=el.matches('[data-relic-operation],[data-reliquary-toggle]');
      if (side) {
        const edge=-w/2;
        thread(c,edge,0,edge-7,0,edge-14,0,brass,1.8);
        c.translate(edge-29,0);
      } else if (el.matches('.relic-return')) {
        c.translate(-Math.min(w/2-23,84),0);
      } else if (el.matches('button')) {
        // Use the empty end of a locker row where possible. Never put a
        // badge over the label that explains the action.
        const left=el.previousElementSibling?.getBoundingClientRect();
        const right=el.nextElementSibling?.getBoundingClientRect();
        if (b.right+46<innerWidth && (!right || right.top>=b.bottom || right.left>=b.right+46))
          c.translate(w/2+22,0);
        else if (b.left>=29 && (!left || left.bottom<=b.top+1 || left.right<=b.left-46)) {
          const gap=Math.min(22,(b.left-4)/2);
          c.translate(-w/2-gap,0);
          c.scale(gap/20,gap/20);
        } else c.translate(0,-h/2-18);
      }
      const size=(side||el.matches('button,.relic-return') ? .93:Math.min(1,Math.min(w,h)/39))*(.68+.32*ramp(t,.01,.18));
      c.scale(size,size);
      oval(c,0,0,20,18,'#120e1cfa');
      drawBlock(c,block,t);
    },0,find,21);
    if(mark)mark.dataset.storageBlock=block.kind;
  }
}
