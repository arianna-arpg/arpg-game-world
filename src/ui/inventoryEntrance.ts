/** The first successful bag opening belongs to this game client. The persistent
 * panel carries one clock so replacing item or wallet markup cannot replay it. */
export class InventoryEntrance {
  private firstOpen = true;
  private finish?: () => void;

  open(panel: HTMLElement, durationMs: number): void {
    if (!this.firstOpen) return;
    this.firstOpen = false;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    if (motion.matches || document.hidden || durationMs <= 0) return;

    panel.setAttribute('data-pack-opening', '');
    const film = panel.animate([
      { offset: 0, opacity: 0, '--folio-reveal': '0' },
      { offset: .25, opacity: 1, '--folio-reveal': '.25' },
      { offset: 1, opacity: 1, '--folio-reveal': '1' },
    ], { id: 'inventory-first-open', duration: durationMs });
    const finish = () => {
      film.onfinish = film.oncancel = null;
      film.cancel();
      panel.removeAttribute('data-pack-opening');
      motion.removeEventListener('change', finish);
      document.removeEventListener('visibilitychange', finish);
      this.finish = undefined;
    };
    this.finish = finish;
    film.onfinish = film.oncancel = finish;
    motion.addEventListener('change', finish);
    document.addEventListener('visibilitychange', finish);
  }

  close(): void { this.finish?.(); }
}
