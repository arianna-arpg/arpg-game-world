import type { World } from '../engine/world';
import type { Waystar } from '../engine/waystar';
import { paintWaystar } from '../render/vis/waystar';
import { Z_LADDER } from './zorder';

/** Share the menu clock. A draggable dock or an opening tray can move the
 *  target during a receipt. Never keep a reference to a rebuilt tile. */
export class WaystarMotion {
  private owner?: World;
  private receipt?: Waystar;
  private canvas?: HTMLCanvasElement;
  private rim?: HTMLDivElement;
  private elapsed = 0;
  private reduced = false;

  stop(): void {
    this.clear();
  }

  private clear(): void {
    this.canvas?.remove();
    this.rim?.remove();
    this.rim = undefined;
    this.canvas = undefined;
    this.receipt = undefined;
    this.owner = undefined;
  }

  sync(world: World, root: HTMLElement, dt: number, visible: boolean): void {
    if (this.owner && (!visible || world !== this.owner)) this.clear();
    const queue = world.waystars;
    if (!visible || (!this.receipt && !queue.length)) return;
    if (!this.receipt) {
      while (queue.length && world.time - queue[0].born > 5) queue.shift();
      if (!queue.length) return;
      this.receipt = queue.shift()!;
      this.owner = world;
      this.elapsed = 0;
      this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const c = this.canvas = document.createElement('canvas');
      c.width = 336;
      c.height = 336;
      c.dataset.waystar = this.receipt.entry;
      c.setAttribute('aria-hidden', 'true');
      c.style.cssText = `position:fixed;width:168px;height:168px;pointer-events:none;z-index:${Z_LADDER.menuCue}`;
      const rim = this.rim = document.createElement('div');
      rim.style.cssText = `position:fixed;pointer-events:none;z-index:${Z_LADDER.menuCue};box-sizing:border-box;border-radius:8px;border:2px solid currentColor;box-shadow:0 0 12px currentColor,inset 0 0 9px currentColor`;
      document.body.append(rim,c);
    }
    this.elapsed += dt;
    const t = this.elapsed / 1.95;
    if (t >= 1) return this.clear();
    const c = this.canvas!;
    const ctx = c.getContext('2d');
    if (!ctx) return this.clear();
    const selector = '[data-menu-entry="' + this.receipt.entry + '"]';
    const target = [root.querySelector('.menu-tray ' + selector), root.querySelector('.menu-dock ' + selector)]
      .find(el => {
        if (!el?.getClientRects().length) return false;
        const b = el.getBoundingClientRect();
        const clip = el.closest('.menu-tray')?.getBoundingClientRect();
        return b.top >= (clip?.top ?? 0) && b.bottom <= (clip?.bottom ?? innerHeight);
      }) ?? root.querySelector('[data-menu-toggle]');
    const b = target?.getBoundingClientRect();
    ctx.clearRect(0, 0, c.width, c.height);
    const rim = this.rim!.style;
    rim.opacity = '0';
    if (!b?.width) return;
    // Unfold entirely outside even a wrapped dock. A tall tray can use
    // either side. The rim stays on the spending tile through a reflow.
    const tray = target?.closest('.menu-tray')?.getBoundingClientRect();
    const bounds = tray ?? root.getBoundingClientRect();
    let x = b.left + b.width/2, y = b.top + b.height/2;
    let dx = 0, dy = 0;
    if (tray || (bounds.top < 110 && innerHeight - bounds.bottom < 110)) {
      dx = innerWidth - bounds.right >= bounds.left ? -1 : 1;
      x = dx === -1 ? bounds.right + 56 : bounds.left - 56;
    } else {
      dy = bounds.top >= 110 ? 1 : -1;
      y = dy === 1 ? bounds.top - 56 : bounds.bottom + 56;
    }
    // The extended needle and its tip glint clear the rim of the usual
    // receipt, even when the compact menu is pinned to a screen edge.
    const pad = this.receipt.bearing === undefined ? 54 : 61;
    c.style.left = Math.round(Math.max(pad, Math.min(innerWidth - pad, x)) - 84) + 'px';
    c.style.top = Math.round(Math.max(pad, Math.min(innerHeight - pad, y)) - 84) + 'px';
    rim.left = b.left + 'px';
    rim.top = b.top + 'px';
    rim.width = b.width + 'px';
    rim.height = b.height + 'px';
    rim.color = this.receipt.award === 'passive' ? '#abedff' : '#ffd978';
    rim.opacity = String(Math.min(1,t/.12,(1-t)/.2) * (this.reduced ? 1 : .78+.22*Math.cos(t*13)));
    ctx.save();
    ctx.translate(168,168);
    ctx.scale(2,2);
    paintWaystar(ctx, this.receipt, t, dx, dy, this.reduced);
    ctx.restore();
  }
}
