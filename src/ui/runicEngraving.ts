const ns = 'http://www.w3.org/2000/svg';
type Attributes = Record<string, string | number>;
export function svg<K extends keyof SVGElementTagNameMap>(name: K, attrs: Attributes = {}): SVGElementTagNameMap[K] {
  const el = document.createElementNS(ns, name);
  for (const [attr, value] of Object.entries(attrs))
    el.setAttribute(attr, String(value));
  return el;
}
export function hidden<T extends Element>(el: T): T { el.setAttribute('aria-hidden', 'true'); el.setAttribute('focusable', 'false'); return el; }
export function word(text: string, attrs: Attributes) {
  const el = svg('text', { 'font-family': 'Segoe UI Symbol,Noto Sans Runic,serif', ...attrs });
  el.textContent = text;
  return el;
}
export function engravedPlate(script: string) {
  const seal = hidden(svg('svg', { viewBox: '-50 -50 100 100', class: 'engraved-plate' }));
  const lines = svg('g', { stroke: 'currentColor', fill: 'none', 'stroke-width': '.7' });
  for (const r of [46, 44, 32, 30, 18])
    lines.append(svg('circle', { r }));
  lines.append(svg('circle', { r: 27, 'stroke-dasharray': '1 3' }), svg('path', { d: 'M0 -23 16 0 0 23 -16 0Z M0 -15 10 0 0 15 -10 0Z' }));
  const letters = Array.from(script.replace(/\s/g, ''));
  letters.slice(0, 16).forEach((_, i, all) => {
    const g = svg('g', { transform: 'rotate(' + i * 360 / all.length + ')' });
    g.append(word(letters[i], { y: -35, 'text-anchor': 'middle', 'font-size': 8, fill: 'currentColor' }));
    seal.append(g);
  });
  seal.append(lines);
  return seal;
}
