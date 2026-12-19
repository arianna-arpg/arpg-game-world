import type { PanelOath } from '../engine/panelOath';
import { abilityArtworkImage, abilityArtworkUrl } from '../render/abilityArtwork';
import { oathMs, paintOath } from '../render/vis/oathArt';
import { PanelMotion } from './panelMotion';

/** Track a live node as the lens moves. Contract rows instead vanish on
 * success, so keep their original contact in panel coordinates. */
export class OathMotion extends PanelMotion {
  show(cue: PanelOath, panel: HTMLElement, contact: DOMRect, valid: () => boolean,
    follow?: () => Element | null): void {
    if (cue.kind === 'tree') abilityArtworkImage(abilityArtworkUrl('skill',cue.skill));
    // A small blossom should stay on the socket even at the viewport
    // edge. A full fork or a ledger needs the wider horizontal clearance.
    const terminal = cue.kind === 'tree' && !cue.closed && cue.cap === 1 && !cue.children;
    this.play('oathMotion',panel,contact,valid,oathMs(cue),
      (c,ms,quiet)=>paintOath(c,cue,ms,quiet),0,follow,terminal ? 40 : 72);
  }
}
