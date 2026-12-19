import type { CounterSale } from '../engine/counterSale';
import type { VendorDef } from '../data/vendors';
import { paintExchange, exchangeMs } from '../render/vis/counterArt';

import { PanelMotion } from './panelMotion';

export class CounterMotion extends PanelMotion {
  show(cue: CounterSale, vendor: VendorDef, panel: HTMLElement, contact: DOMRect, valid: () => boolean): void {
    this.play('counterMotion', panel, contact, valid, exchangeMs(cue),
      (c,ms,quiet) => paintExchange(c,cue,vendor,ms,quiet), 68);
  }
}
