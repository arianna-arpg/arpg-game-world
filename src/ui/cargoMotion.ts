import type { CargoCue } from '../engine/cargoSignal';
import { paintCargo, CARGO_MS } from '../render/vis/cargoArt';
import { PanelMotion } from './panelMotion';

export class CargoMotion extends PanelMotion {
  show(cue: CargoCue, panel: HTMLElement, contact: DOMRect, valid: () => boolean, inventory: boolean) {
    // A refused piece still has a live, scrollable home. A removed piece
    // must never jump onto the next item that takes its place.
    const uid = cue.piece.uid;
    const follow = inventory
      ? () => panel.querySelector('[data-bag-item][data-item-uid="' + uid + '"]')
      : cue.action === 'blocked' && !cue.batch
        ? () => panel.querySelector('[data-bounty-take="' + uid + '"]') : undefined;
    const beside = (!!follow && !inventory) || (cue.action === 'choose' && cue.remaining);
    const offset = beside ? { x:-93, y:6 } : cue.batch ? { x:-23, y:-23 } : undefined;
    this.play('cargoMotion', panel, contact, valid, CARGO_MS,
      (brush, ms, quiet) => paintCargo(brush, cue, ms, quiet),
      0, follow, 78, offset);
  }
}
