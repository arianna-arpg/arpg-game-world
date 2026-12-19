import type { WorkshopCue } from '../engine/workshop';
import { paintWorkshop, workshopMs } from '../render/vis/workshopArt';
import { PanelMotion } from './panelMotion';

/** Follow the new piece through live panel repaints. The previous button
 * can disappear or even be recycled for a different item after the action. */
export class WorkshopMotion extends PanelMotion {
  private readonly seen = new WeakSet<WorkshopCue>();

  show(cue: WorkshopCue, panel: HTMLElement, valid: () => boolean): void {
    if (this.seen.has(cue)) return;
    this.seen.add(cue);
    if (!valid()) return;
    const selector = cue.kind === 'fit'
      ? `[data-doll="${cue.slot}"][data-item-uid="${cue.uid}"]`
      : `[${cue.kind === 'smith' ? 'data-ctar' : 'data-otar'}="${cue.uid}"].bound`;
    const find = () => panel.querySelector<HTMLElement>(selector);
    const el = find();
    if (!el) return;
    const box = el.getBoundingClientRect(), bounds = panel.getBoundingClientRect();
    // A long craft list can scroll the selected piece out of view.
    if (box.bottom < bounds.top || box.top > bounds.bottom)
      el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const scale = cue.kind === 'fit'
      ? Math.max(.59, Math.min(1, box.width/69, box.height/57)) : 1;
    this.play('workshopMotion', panel, el.getBoundingClientRect(), valid, workshopMs(cue),
      (c,ms,quiet) => {
        c.scale(scale,scale);
        paintWorkshop(c,cue,ms,quiet);
      }, 0, find);
  }
}
