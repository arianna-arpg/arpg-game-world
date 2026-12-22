import type { InlayReceipt } from '../engine/inlay';
import type { PlayerMeta } from '../engine/world';
import { paintInlay, inlayLifetime } from '../render/vis/inlayArt';
import { Z_LADDER } from './zorder';

const width = 136, height = 96;
type Playing = {
  cue: InlayReceipt;
  current: () => PlayerMeta | undefined;
  panel: HTMLElement;
  target: string;
  brush: CanvasRenderingContext2D;
  reduced: boolean;
};

/** One short, non-interactive engraving. Use wall time, since the simulation
 * can pause with the bag open. Reacquire the DOM anchor after panel rebuilds. */
export class InlayMotion {
  private playing?: Playing;
  private raf = 0;

  show(cue: InlayReceipt, panel: HTMLElement, current: Playing['current']): void {
    this.stop();
    const canvas = document.createElement('canvas');
    canvas.dataset.inlayMotion = '';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = `position:fixed;z-index:${Z_LADDER.panelCue};pointer-events:none;width:${width}px;height:${height}px`;
    canvas.width = width * 2;
    canvas.height = height * 2;
    const brush = canvas.getContext('2d');
    if (!brush) return;
    brush.scale(2, 2);
    const target = cue.next ? `[data-sock="${cue.uid}:${cue.index}"]` : `button[data-chisel="${cue.uid}"]`;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.playing = { cue, current, panel, target, brush, reduced };
    document.body.append(canvas);
    const birth = performance.now();
    const tick = () => {
      this.frame(performance.now() - birth);
      if (this.playing) this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop(): void {
    cancelAnimationFrame(this.raf);
    this.playing?.brush.canvas.remove();
    this.playing = undefined;
  }

  frame(ms: number): void {
    if (!this.playing) return;
    const { cue, current, panel, target, brush, reduced } = this.playing;
    if (ms >= inlayLifetime(cue)) return this.stop();
    // A host correction, moved item or closed panel invalidates the prediction.
    const meta = current();
    const item = meta?.items.find(i => i.uid === cue.uid) ??
      (meta && Object.values(meta.equipped).find(i => i?.uid === cue.uid));
    const slots = item?.sockets;
    if (slots?.length !== cue.shape.length || slots.some((s,i) => s !== cue.shape[i])) return this.stop();
    const anchor = panel.querySelector(target)?.getBoundingClientRect();
    if (!anchor?.width || !anchor.height) return this.stop();
    const x = anchor.left + anchor.width / 2, y = anchor.top + anchor.height / 2;
    const bounds = panel.getBoundingClientRect();
    if (x < Math.max(0, bounds.left) || x > Math.min(innerWidth, bounds.right) ||
        y < Math.max(0, bounds.top) || y > Math.min(innerHeight, bounds.bottom)) return this.stop();
    const left = Math.max(0, Math.min(innerWidth - width, Math.round(x - width / 2)));
    const below = y < height - 9;
    const top = Math.round(y - (below ? 9 : height - 9));
    brush.canvas.style.left = left + 'px';
    brush.canvas.style.top = top + 'px';
    brush.clearRect(0, 0, width, height);
    paintInlay(brush, cue, ms, x - left, y - top, below, reduced);
  }
}
