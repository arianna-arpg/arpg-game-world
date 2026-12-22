import { uiScaleNow } from './uiScale';
import { Z_LADDER } from './zorder';

type Paint = (brush: CanvasRenderingContext2D, ms: number, quiet: boolean) => void;

interface Playback {
  duration: number;
  paint: Paint;
  inset: number;
  /** Horizontal extent of visible ink, excluding the transparent gutter. */
  edge: number;
  follow?: () => Element | null;
  offset?: { x:number; y:number };
  panel: HTMLElement;
  valid: () => boolean;
  brush: CanvasRenderingContext2D;
  x: number;
  y: number;
  quiet: boolean;
  topAnchor: number;
}

/** The sold tile no longer exists after refresh. Keep its contact point in
 * panel coordinates, never bind to the next item packed into its index. */
export class PanelMotion {
  /** Transparent margin for effects that travel along a neighbouring route. */
  protected readonly bleed: number = 0;
  protected readonly baseWidth: number = 160;
  protected readonly baseHeight: number = 112;
  protected readonly baseTopAnchor: number = 69;
  protected readonly zIndex: number = Z_LADDER.panelCue;
  private active?: Playback;
  private raf = 0;

  protected play(key: string, panel: HTMLElement, contact: DOMRect, valid: () => boolean,
    duration: number, paint: Paint, inset = 0, follow?: () => Element | null, edge = 72,
    offset?: Playback['offset']): HTMLCanvasElement | undefined {
    this.stop();
    const bounds = panel.getBoundingClientRect();
    const grow = Math.max(1, uiScaleNow());
    const bleed = Math.ceil(this.bleed * grow);
    const width = Math.ceil(this.baseWidth * grow) + bleed * 2;
    const height = Math.ceil(this.baseHeight * grow) + bleed * 2;
    const topAnchor = Math.ceil(this.baseTopAnchor * grow) + bleed;
    const canvas = document.createElement('canvas');
    canvas.dataset[key] = '';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = `position:fixed;z-index:${this.zIndex};pointer-events:none;width:${width}px;height:${height}px`;
    canvas.width = width*2;
    canvas.height = height*2;
    const brush = canvas.getContext('2d');
    if (!brush) return;
    brush.scale(2,2);
    const quiet = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const x = contact.left + contact.width/2 - bounds.left;
    const y = contact.top + contact.height/2 - bounds.top;
    this.active = { duration, paint, inset, edge, panel, valid, brush, x, y, quiet, follow, offset, topAnchor };
    document.body.append(canvas);
    const start = performance.now();
    const tick = () => {
      this.frame(performance.now() - start);
      if (this.active) this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
    return canvas;
  }

  stop(): void {
    cancelAnimationFrame(this.raf);
    this.active?.brush.canvas.remove();
    this.active = undefined;
  }

  frame(ms: number): void {
    if (!this.active) return;
    const { duration, paint, inset, edge, panel, valid, brush, follow, quiet, topAnchor } = this.active;
    if (ms >= duration || !valid()) return this.stop();
    const b = panel.getBoundingClientRect();
    if (!b.width || !b.height) return this.stop();
    const tile = follow?.()?.getBoundingClientRect();
    if (follow && (!tile?.width || !tile.height || tile.bottom < b.top || tile.top > b.bottom ||
      tile.right < b.left || tile.left > b.right)) return this.stop();
    const x = (tile ? tile.left + tile.width/2 - b.left : this.active.x) + (this.active.offset?.x ?? 0);
    const y = (tile ? tile.top + tile.height/2 - b.top : this.active.y) + (this.active.offset?.y ?? 0);
    const width = brush.canvas.width/2, height = brush.canvas.height/2;
    const bottomClear = Math.max(8, height - topAnchor);
    const cx = Math.max(edge,Math.min(innerWidth-edge,b.left+Math.max(inset,Math.min(b.width-inset,x))));
    const cy = Math.max(topAnchor,Math.min(innerHeight-bottomClear,b.top+Math.max(inset ? 62 : 0,Math.min(b.height-8,y))));
    brush.canvas.style.left = Math.round(cx-width/2)+'px';
    brush.canvas.style.top = Math.round(cy-topAnchor)+'px';
    brush.clearRect(0,0,width,height);
    brush.save();
    brush.translate(width/2,topAnchor);
    paint(brush,ms,quiet);
    brush.restore();
  }
}
