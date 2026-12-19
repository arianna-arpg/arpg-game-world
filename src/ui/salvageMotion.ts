import { PanelMotion } from './panelMotion';
import type { SalvageReceipt } from '../engine/salvageReceipt';
import { ESSENCES, ESSENCE_IDS } from '../data/essences';
import { SKILLS } from '../data/skills';
import { MEMORY_KINDS } from '../engine/memories';
import { paintSalvage, salvageMs } from '../render/vis/salvageArt';

/** Exact quantities belong on the tool, where a long list can be read at leisure. */
export function lastSalvageDetails(cue: SalvageReceipt): string {
  const subject = cue.type === 'spark' ? SKILLS[cue.art]?.name ?? cue.art :
    cue.type === 'pouch' ? MEMORY_KINDS[cue.memory].name :
    cue.type === 'study' || cue.cat === 'item' ? 'Gear' : cue.cat === 'skill' ? 'Art' : 'Inscription';
  const results = ESSENCE_IDS.filter(id => cue.paid[id]).map(id => cue.paid[id]+' '+ESSENCES[id].label);
  const ranks = cue.ranks.map(({family,rank}) => family.replaceAll('_',' ')+' · rank '+rank);
  const verb = cue.lane === 'sell' ? 'sale' : 'break';
  return ['Last '+verb+' · '+cue.count+' × '+subject, results.join(', ') || 'No essence', ...ranks].join('\n');
}

export class SalvageMotion extends PanelMotion {
  show(cue: SalvageReceipt, panel: HTMLElement, contact: DOMRect, valid: () => boolean): void {
    this.play('salvageMotion', panel, contact, valid, salvageMs(cue),
      (c,ms,quiet) => paintSalvage(c,cue,ms,quiet));
  }
}
