// Small, overlapping banks cover only the visible viewport. Their position,
// travel and clearing order are independent of node count and tree topology.
const banks = [
  { x:-19, y:-24, dx:-34, dy:-18, clear:.50 },
  { x:31, y:-33, dx:18, dy:-25, clear:.65 },
  { x:65, y:0, dx:29, dy:-12, clear:.44 },
  { x:47, y:45, dx:32, dy:16, clear:.62 },
  { x:-1, y:56, dx:-13, dy:24, clear:.55 },
  { x:-37, y:18, dx:-23, dy:14, clear:.69 },
];

export function openPassiveFilm(panel: HTMLElement, signal: AbortSignal): Animation | undefined {
  const viewport = panel.querySelector<HTMLElement>('.tree-viewport');
  if (!viewport) return;
  const veil = document.createElement('div');
  veil.className = 'passive-entrance';
  veil.setAttribute('aria-hidden','true');
  const fog = document.createElement('div');
  fog.className = 'pe-terrain';
  for (const bank of banks) {
    const cloud = document.createElement('i');
    cloud.className = 'pe-bank';
    cloud.style.cssText = `left:${bank.x}%;top:${bank.y}%;--dx:${bank.dx}%;--dy:${bank.dy}%;--clear:${bank.clear}`;
    fog.append(cloud);
  }
  veil.append(fog);
  viewport.append(veil);
  // The active catalogue owns the portrait's crop, framing and world position.
  // Percentages also follow UI scale and the full-window camera's letterboxing.
  const svg = viewport.querySelector('#tree-svg');
  let portrait: Element | null = null;
  const fit = () => {
    portrait = svg?.querySelector('.passive-tree-art-image') ?? null;
    const art = portrait?.getBoundingClientRect();
    const box = viewport.getBoundingClientRect();
    if (!art?.width || !box.width || !box.height) {
      for (const key of ['x','y','rx','ry']) veil.style.removeProperty('--pe-' + key);
      return;
    }
    veil.style.setProperty('--pe-x', 100 * (art.x + art.width / 2 - box.x) / box.width + '%');
    veil.style.setProperty('--pe-y', 100 * (art.y + art.height / 2 - box.y) / box.height + '%');
    veil.style.setProperty('--pe-rx', 62 * art.width / box.width + '%');
    veil.style.setProperty('--pe-ry', 62 * art.height / box.height + '%');
  };
  fit();
  const film = veil.getAnimations().find(a => a instanceof CSSAnimation && a.animationName === 'passive-first-open');
  if (!film) { veil.remove(); return; }
  const size = new ResizeObserver(fit);
  size.observe(viewport);
  const skip = () => film.finish();
  for (const event of ['pointerdown','wheel','keydown']) panel.addEventListener(event, skip, { capture:true, passive:true, signal });
  // A realm/editor rebuild replaces the viewport. Its fresh tree is ready for
  // input immediately; the presentation never holds a renderer or camera open.
  const mount = new MutationObserver(() => {
    if (!veil.isConnected) film.cancel();
    else if ((svg?.querySelector('.passive-tree-art-image') ?? null) !== portrait) fit();
  });
  mount.observe(panel,{ childList:true });
  if (svg) mount.observe(svg,{ childList:true });
  signal.addEventListener('abort', () => { size.disconnect(); mount.disconnect(); veil.remove(); }, { once:true });
  return film;
}
