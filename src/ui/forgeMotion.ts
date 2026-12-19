import type { ForgeBlock } from '../engine/forgeSignal';
import { blockMs, paintForgeBlock } from '../render/vis/smithLine';
import { PanelMotion } from './panelMotion';

export class ForgeMotion extends PanelMotion {
  show(block: ForgeBlock, panel: HTMLElement, button: DOMRect, valid: () => boolean): void {
    const box = panel.getBoundingClientRect();
    const x = button.right + 62 < box.right - 49 ? button.right + 62 : button.left - 62;
    const home = new DOMRect(x, button.top + button.height/2 + (block.kind === 'rest' ? 5 : 7), 0, 0);
    this.play('forgeMotion',panel,home,valid,blockMs,(ctx,ms,quiet)=>{
      // Keep the action row clear of the instructions and the cooling meter.
      const scale = block.kind === 'rest' ? .56 : .78;
      ctx.scale(scale,scale);
      paintForgeBlock(ctx,block,ms,quiet);
    },50);
  }
}
