import { BUILD_PANEL_CFG } from './buildPanels';

/** The sword blade and feather share one finish. The shield rim and
 * nib share another. Keep the paint servers local to each opening SVG. */
export function entranceMetals(prefix: string): string {
  return `
    <linearGradient id="${prefix}-steel" x2="84%" y2="100%">
      <stop stop-color="var(--ce-silver)"/><stop offset=".49" stop-color="var(--inv-edge)"/>
      <stop offset=".53" stop-color="var(--ce-silver)"/><stop offset="1" stop-color="var(--inv-raised)"/>
    </linearGradient>
    <linearGradient id="${prefix}-metal" x2="35%" y2="100%">
      <stop stop-color="var(--ce-ivory)"/><stop offset=".46" stop-color="var(--inv-edge)"/>
      <stop offset="1" stop-color="var(--inv-light)"/>
    </linearGradient>`;
}

export function openPackFilm(panel: HTMLElement): Animation {
  return panel.animate([
    { offset: 0, opacity: 0, '--folio-reveal': '0' },
    { offset: .25, opacity: 1, '--folio-reveal': '.25' },
    { offset: 1, opacity: 1, '--folio-reveal': '1' },
  ], { id: 'inventory-first-open', duration: BUILD_PANEL_CFG.firstOpenMs });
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
      if (this.queued && panel.isConnected && !panel.classList.contains('hidden') && !panel.classList.contains('folio-shelved')) this.open(panel);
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
