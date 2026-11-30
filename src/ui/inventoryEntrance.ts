import { BUILD_PANEL_CFG } from './buildPanels';
import { uiScaleNow } from './uiScale';

export function openPackFilm(panel: HTMLElement): Animation {
  return panel.animate([
    { offset: 0, opacity: 0, '--folio-reveal': '0' },
    { offset: .25, opacity: 1, '--folio-reveal': '.25' },
    { offset: 1, opacity: 1, '--folio-reveal': '1' },
  ], { id: 'inventory-first-open', duration: BUILD_PANEL_CFG.firstOpenMs });
}

export function openArtsFilm(panel: HTMLElement, inventory: HTMLElement): Animation | undefined {
  const tab = inventory.querySelector(`[aria-controls~="${CSS.escape(panel.id)}"]`)?.getBoundingClientRect();
  if (tab?.width && tab.height) {
    const page = panel.getBoundingClientRect();
    panel.setAttribute('data-arts-opening', tab.left < page.left ? 'left' : 'right');
    panel.style.setProperty('--arts-ribbon-y', `${(tab.top + tab.height / 2 - page.top) / uiScaleNow()}px`);
  }
  return panel.getAnimations().find(a => a instanceof CSSAnimation && a.animationName === 'arts-unroll');
}

/** Each surface spends its own entrance once per UI instance. Redrawing its
 * contents leaves the animation on the persistent panel root. */
export class InventoryEntrance {
  private firstOpen = true;
  private queued = false;
  private finish?: () => void;

  constructor(private readonly marker: string, private readonly play: (panel: HTMLElement, signal: AbortSignal) => Animation | undefined) {}

  /** Several leaves may be fronted and shelved within one navigation request.
   * Start only after its final selection, before the browser paints it. */
  present(panel: HTMLElement, drawn: boolean): void {
    if (!drawn) { this.close(); return; }
    if (!this.firstOpen || this.queued) return;
    this.queued = true;
    queueMicrotask(() => {
      if (this.queued && panel.checkVisibility()) this.open(panel);
      this.queued = false;
    });
  }

  open(panel: HTMLElement): void {
    if (!this.firstOpen) return;
    this.firstOpen = false;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    if (motion.matches || document.hidden) return;

    panel.setAttribute(this.marker, '');
    const lifetime = new AbortController();
    const film = this.play(panel, lifetime.signal);
    if (!film) { lifetime.abort(); panel.removeAttribute(this.marker); return; }
    const finish = () => {
      film.onfinish = film.oncancel = null;
      lifetime.abort();
      panel.removeAttribute(this.marker);
      film.cancel();
      motion.removeEventListener('change', finish);
      document.removeEventListener('visibilitychange', finish);
      this.finish = undefined;
    };
    this.finish = finish;
    film.onfinish = film.oncancel = finish;
    motion.addEventListener('change', finish);
    document.addEventListener('visibilitychange', finish);
  }

  close(): void { this.queued = false; this.finish?.(); }
}
