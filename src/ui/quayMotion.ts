import type { QuaySignal } from '../engine/quaySignal';
import { paintQuay, quayMs } from '../render/vis/quayArt';
import { PanelMotion } from './panelMotion';

export class QuayMotion extends PanelMotion {
  show(signal: QuaySignal, panel: HTMLElement, contact: DOMRect, valid: () => boolean, offer?: HTMLButtonElement): void {
    const bounds = panel.getBoundingClientRect();
    if (signal.kind === 'short' && offer) {
      const dx = contact.right + 108 < bounds.right ? contact.width/2 + 57
        : contact.left - 108 > bounds.left ? -contact.width/2 - 57 : 0;
      this.play('quayMotion',panel,contact,valid,quayMs,
        (c,ms,quiet)=>paintQuay(c,signal,ms,quiet),0,()=>offer.isConnected?offer:null,52,
        {x:dx,y:dx ? 12 : -37});
      return;
    }
    // Place ink alongside the pressed control, leaving room for the
    // disabled button's new rest timer. A spent rumor has no row to follow.
    const gap = signal.kind === 'writs' ? 106 : 76;
    const x = contact.right + gap <= bounds.right - 68 ? contact.right + gap
      : contact.left - gap >= bounds.left + 68 ? contact.left - gap
      : Math.max(bounds.left+70,Math.min(bounds.right-70,contact.left+contact.width/2));
    // Failure cues must leave the passage description and cost readable.
    const crossing = signal.kind !== 'chart' && signal.kind !== 'short' && signal.kind !== 'quiet' && signal.kind !== 'writs';
    const right = Math.min(bounds.right - 70, contact.left + 222);
    const useRight = crossing && right > contact.right + 62;
    const home = new DOMRect(useRight ? right : x, contact.top + contact.height/2 + (crossing ? 7 : 0), 0, 0);
    this.play('quayMotion',panel,home,valid,quayMs,(c,ms,quiet)=>{
      if (crossing) c.scale(.78,.78);
      paintQuay(c,signal,ms,quiet);
    });
  }
}
