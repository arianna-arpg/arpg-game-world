import type { SlateSignal } from '../engine/slateSignal';
import { paintSlate, SLATE_MS } from '../render/vis/slateArt';
import { PanelMotion } from './panelMotion';

/** Attach to the new tack or receipt after layout. A torn slip has no
 * successor, so keep that last contact point even as the folio closes. */
export class SlateMotion extends PanelMotion {
  private shown = new WeakSet<SlateSignal>();

  show(cue: SlateSignal, panel: HTMLElement, contact: DOMRect | null, valid: () => boolean) {
    if (this.shown.has(cue)) return;
    const receipt = () => panel.querySelector('.bounty-payout-dismiss');
    const tack = () => panel.querySelector('[data-bounty-lock="' + CSS.escape(cue.id) + '"]');
    const noteTack = () => panel.querySelector('[data-bounty-note-id="' + CSS.escape(cue.id) + '"] .bounty-note-tack');
    const abandon = () => panel.querySelector('[data-bounty-abandon="' + CSS.escape(cue.id) + '"]');
    const follow = cue.receipt ? receipt
      : cue.action === 'pin' || cue.action === 'release' ? tack
      : cue.action === 'full' || cue.action === 'unowned' ? noteTack
      : cue.action === 'unfinished' ? abandon : undefined;
    const offset = cue.receipt ? { x:-84, y:12 } : cue.action === 'unfinished' ? { x:90, y:0 } : undefined;
    const target = follow?.();
    const box = target?.getBoundingClientRect() ?? contact;
    if (!box) return;
    if (cue.receipt) panel.querySelector('.bounty-receipt')?.scrollIntoView({block:'nearest', behavior:'instant'});
    this.shown.add(cue);
    this.play('slateMotion', panel, box, valid, SLATE_MS, (c, ms, quiet) => {
      paintSlate(c, cue, ms, quiet);
    }, 0, follow, 80, offset);
  }
}
