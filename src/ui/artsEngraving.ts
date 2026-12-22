import { engravedPlate, hidden, svg, word } from './runicEngraving';
import { passiveRoutesForNode } from './passiveTreeRoutes';
import { encipher } from '../data/runescript';
import type { SkillInstance } from '../engine/skills';
import type { Seat } from '../engine/world';
type ArtCue<K extends string> = {
  kind: K;
  id: string;
  color: string;
};
type SocketCue<K extends string> = ArtCue<K> & {
  slot: number;
  name: string;
};
type Cue = ArtCue<'rank'> | ArtCue<'awaken'> | SocketCue<'inscribe'> | SocketCue<'release'> | {
  kind: 'node';
  id: string;
  node: string;
  color: string;
} | {
  kind: 'passive';
  node: string;
  from: ReadonlySet<string>;
  color?: string;
};
interface CueEffect {
  key: string;
  restore(): void;
  stop(): void;
}
const borderTemplateByScript = new Map<string, SVGSVGElement>();
const plateTemplateByScript = new Map<string, SVGSVGElement>();
let railTemplate: SVGSVGElement | null = null;

function buildBorderTemplate(script: string): SVGSVGElement {
  let tpl = borderTemplateByScript.get(script);
  if (tpl) return tpl;
  tpl = hidden(svg('svg', { class: 'engraved-border' }));
  const motif = 'M1 15 1 8 7 2 26 2 M5 15 5 10 11 4 20 4 M29 2h5 M8 6l2-2 2 2-2 2Z';
  for (const [x, y, sx, sy] of [[0, 0, 1, 1], ['100%', 0, -1, 1], [0, '100%', 1, -1], ['100%', '100%', -1, -1]]) {
    const corner = svg('svg', { x, y, width: 1, height: 1, overflow: 'visible' });
    corner.append(svg('path', { d: motif, transform: 'scale(' + sx + ' ' + sy + ')', stroke: 'currentColor', fill: 'none', 'stroke-width': '.8', opacity: '.8' }));
    tpl.append(corner);
  }
  const ledge = svg('svg', { x: '68%', y: '100%', width: 1, height: 1, overflow: 'visible' });
  ledge.append(svg('path', { d: 'M-72 -3h23l3 -2h8m76 0h8l3 2h23', fill: 'none', stroke: 'currentColor', opacity: '.65', 'stroke-width': '.65' }));
  ledge.append(word(script.slice(0, 13), { y: -2, 'text-anchor': 'middle', 'font-size': 7, 'letter-spacing': 1.2, fill: 'currentColor', opacity: '.76' }));
  tpl.append(ledge);
  borderTemplateByScript.set(script, tpl);
  return tpl;
}

function buildRailTemplate(): SVGSVGElement {
  if (railTemplate) return railTemplate;
  railTemplate = hidden(svg('svg', { viewBox: '0 0 90 8', preserveAspectRatio: 'none', class: 'engraved-rail' }));
  railTemplate.append(svg('path', { d: 'M0 4h53l4 -2 4 2-4 2-4-2m8 0h20l3-2 3 2-3 2-3-2', fill: 'none', stroke: 'currentColor', 'stroke-width': '.75', 'vector-effect': 'non-scaling-stroke' }));
  return railTemplate;
}

function buildPlateTemplate(script: string): SVGSVGElement {
  let tpl = plateTemplateByScript.get(script);
  if (!tpl) {
    tpl = engravedPlate(script);
    plateTemplateByScript.set(script, tpl);
  }
  return tpl;
}

export function decorateArtCard(card: HTMLElement, plainName: string): void {
  decorate(card, encipher(plainName));
}

function decorate(card: HTMLElement, script: string) {
  const column = card.querySelector('.arts-col-ins');
  column?.classList.toggle('is-inscribed', !!column.querySelector('.arts-sup-capsule'));
  if (card.querySelector('.engraved-border'))
    return;
  card.prepend(buildBorderTemplate(script).cloneNode(true));
  const head = card.querySelector('.arts-ins-header');
  if (head) {
    head.append(buildRailTemplate().cloneNode(true));
    head.parentElement?.prepend(buildPlateTemplate(script).cloneNode(true));
  }
}
export function decorateArts(pane: HTMLElement, names: ReadonlyMap<string, string>): void {
  pane.querySelectorAll<HTMLElement>('.arts-card').forEach(card => decorate(card, encipher(names.get(card.dataset.skillId ?? '') ?? '')));
  const header = pane.querySelector('.arts-header');
  if (header && !header.querySelector('.engraved-title')) {
    const stripe = hidden(svg('svg', { class: 'engraved-title', viewBox: '0 0 148 16' }));
    stripe.append(svg('path', { d: 'M0 8h28l4 -2 4 2-4 2-4-2 M112 8l4-2 4 2-4 2-4-2h36', fill: 'none', stroke: 'currentColor', 'stroke-width': '.7' }));
    stripe.append(word(encipher('Arts'), { x: 74, y: 12, fill: 'currentColor', 'text-anchor': 'middle', 'font-size': 11, 'letter-spacing': 4 }));
    header.querySelector('.build-wallet-header')?.before(stripe);
  }
}
function light(pane: HTMLElement, events: Cue[], live: Set<CueEffect>) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce.matches || document.hidden)
    return;
  const paneDeep = pane.dataset.uiEngraving !== 'silver';
  for (const e of events) {
    let layer: SVGElement | HTMLSpanElement;
    let restore = () => { };
    const sequence: Animation[] = [];
    const motion = (el: Element, frames: Keyframe[], ms: number, delay = 0, easing = 'cubic-bezier(.2,.64,.3,1)') => {
      const a = el.animate(frames, { duration: ms, delay, fill: 'both', easing });
      sequence.push(a);
    };
    if (e.kind === 'node' || e.kind === 'passive') {
      const passive = e.kind === 'passive';
      const root = passive ? document.getElementById('tree-svg') : document.getElementById('skill-tree-' + e.id);
      const node = root?.querySelector<SVGCircleElement>('[data-node="' + CSS.escape(e.node) + '"].allocated');
      if (!node?.getClientRects().length)
        continue;
      const tree = node.ownerSVGElement;
      if (!tree)
        continue;
      const surfaceEngraving = root?.closest<HTMLElement>('[data-ui-engraving]')?.dataset.uiEngraving;
      const deep = surfaceEngraving ? surfaceEngraving !== 'silver' : paneDeep;
      const x = Number(node.getAttribute('cx')), y = Number(node.getAttribute('cy')), r = Number(node.getAttribute('r'));
      const ctm = node.getScreenCTM();
      const pixel = passive && ctm ? 1 / Math.max(.05, Math.hypot(ctm.a, ctm.b)) : 1;
      layer = hidden(svg('g', { 'pointer-events': 'none', class: 'arts-cue', color: e.color || 'var(--inv-light,#ead49a)' }));
      // Use the path and coordinate space of the revealed artwork, including panned maps.
      const candidates = e.kind === 'passive'
        ? (passiveRoutesForNode(tree, e.node) ?? tree.querySelectorAll<SVGGElement>('.passive-tree-route[data-a="' + CSS.escape(e.node) + '"],.passive-tree-route[data-b="' + CSS.escape(e.node) + '"]'))
        : undefined;
      let route: SVGGElement | undefined;
      if (e.kind === 'passive' && candidates) {
        for (const cand of candidates) {
          const g = cand as SVGGElement;
          if (e.from.has((g.dataset.a === e.node ? g.dataset.b : g.dataset.a) ?? '')) { route = g; break; }
        }
      }
      const edge = passive ? route?.querySelector('.passive-route-face') : [...tree.querySelectorAll('.st-edge')].find(v => Number(v.getAttribute('x2')) === x && Number(v.getAttribute('y2')) === y && Number(v.getAttribute('stroke-width')) >= 3);
      const edgeMatrix = edge ? (edge as SVGGraphicsElement).getScreenCTM() : null;
      const parentMatrix = edge && node.parentElement instanceof SVGGraphicsElement ? node.parentElement.getScreenCTM() : null;
      node.parentElement?.append(layer);
      if (edge) {
        const trace = edge.cloneNode(false) as SVGElement;
        // A rotated Passive Tree ring can put the route and node in different groups.
        const layerMatrix = parentMatrix ?? (layer as SVGGElement).getScreenCTM();
        if (edgeMatrix && layerMatrix) {
          const m = layerMatrix.inverse().multiply(edgeMatrix);
          trace.setAttribute('transform', `matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`);
        }
        trace.removeAttribute('class');
        trace.setAttribute('stroke', 'currentColor');
        trace.setAttribute('pathLength', '1');
        trace.setAttribute('stroke-dasharray', '1');
        trace.setAttribute('stroke-width', '4');
        layer.append(trace);
        trace.setAttribute('fill', 'none');
        if (passive) {
          trace.setAttribute('vector-effect', 'non-scaling-stroke');
          trace.setAttribute('stroke-width', '1.7');
        }
        motion(trace, [{ strokeDashoffset: route && route.dataset.a === e.node ? '-1' : '1', opacity: .2 }, { strokeDashoffset: '0', opacity: 1, offset: .62 }, { strokeDashoffset: '0', opacity: 0 }], 550);
      }
      const hold = svg('g', { transform: 'translate(' + x + ' ' + y + ')' });
      layer.append(hold);
      const lens = svg('g', { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.35 });
      lens.append(svg('circle', { r: r + (passive ? 3 * pixel : 5) }), svg('circle', { r: r + (passive ? 7 * pixel : 10), 'stroke-dasharray': '2 5' }));
      if (deep)
        for (let i = 0; i < 4; i++)
          lens.append(svg('path', { d: 'M0 -' + (r / pixel + 4) + 'l3 -5 -3 -5 -3 5Z', transform: 'rotate(' + i * 90 + ') scale(' + pixel + ')' }));
      if (passive)
        for (const mark of lens.children) {
          mark.setAttribute('vector-effect', 'non-scaling-stroke');
          mark.setAttribute('stroke-width', '1.1');
        }
      hold.append(lens);
      motion(lens, [{ opacity: 0, transform: 'scale(.65)' }, { opacity: 1, transform: 'scale(1)', offset: .28 }, { opacity: 0, transform: 'scale(1.6)' }], 710, 100);
    }
    else {
      const getHost = () => {
        const c = pane.querySelector<HTMLElement>('.arts-card[data-skill-id="' + CSS.escape(e.id) + '"]');
        if (e.kind === 'rank')
          return c;
        if (e.kind === 'awaken')
          return c?.querySelector<HTMLElement>('.arts-col-ins,.arts-collapsed-sockets');
        return c?.querySelector<HTMLElement>('[data-drop="gemSlot:' + CSS.escape(e.id) + ':' + e.slot + '"]');
      };
      const host = getHost();
      if (!host?.getClientRects().length)
        continue;
      const w = host.clientWidth, h = host.clientHeight;
      const rankIconRect = e.kind === 'rank' ? host.querySelector('.arts-art-icon')?.getBoundingClientRect() : undefined;
      const emblem = e.kind !== 'awaken' && e.kind !== 'rank' ? host.querySelector(':scope > .arts-sup-icon,:scope > svg') : null;
      const inkRect = emblem?.getBoundingClientRect();
      const hostRect = e.kind !== 'awaken' ? host.getBoundingClientRect() : undefined;
      const hostClientLeft = e.kind !== 'awaken' ? host.clientLeft : 0;
      const hostClientTop = e.kind !== 'awaken' ? host.clientTop : 0;
      const hostScale = hostRect && host.offsetWidth > 0 ? hostRect.width / host.offsetWidth : 1;
      const deep = paneDeep;
      layer = document.createElement('span');
      layer.className = 'arts-cue';
      hidden(layer);
      layer.style.color = 'color-mix(in srgb,' + (e.color || 'var(--enamel)') + ' 62%,var(--inv-title,#eee5d1))';
      host.append(layer);
      restore = () => { if (!layer.isConnected) {
        const next = getHost();
        if (next?.getClientRects().length && (e.kind === 'awaken' || (Math.abs(next.clientWidth - w) <= 2 && Math.abs(next.clientHeight - h) <= 2)))
          next.append(layer);
      } };
      const art = svg('svg', { viewBox: '0 0 ' + w + ' ' + h });
      layer.append(art);
      if (e.kind === 'awaken') {
        layer.className = 'arts-conduit-light';
        art.remove();
        const seal = host.querySelector('.engraved-plate');
        if (seal)
          layer.append(seal.cloneNode(true));
        motion(layer, [{ opacity: 0 }, { opacity: .9, offset: .32 }, { opacity: .58, offset: .62 }, { opacity: 0 }], 900, 0, 'ease-in-out');
      }
      else if (e.kind === 'rank') {
        const b = rankIconRect ?? host.querySelector('.arts-art-icon')!.getBoundingClientRect();
        const c = hostRect ?? host.getBoundingClientRect();
        const scale = host.offsetWidth > 0 ? c.width / host.offsetWidth : hostScale;
        const iconW = b.width / scale;
        const x = (b.x - c.x + b.width / 2) / scale - hostClientLeft;
        const y = (b.y - c.y + b.height / 2) / scale - hostClientTop;
        const frame = svg('rect', { x: 2, y: 2, width: w - 4, height: h - 4, rx: 4, class: 'cue-etch cue-lamp', 'stroke-width': 1.4, pathLength: 1, 'stroke-dasharray': 1 });
        art.append(frame);
        motion(frame, [{ strokeDashoffset: '1', opacity: .6 }, { strokeDashoffset: '0', opacity: .95, offset: .54 }, { strokeDashoffset: '0', opacity: 0 }], 890);
        const at = svg('g', { transform: 'translate(' + x + ' ' + y + ')' });
        art.append(at);
        const ring = svg('g', { class: 'cue-etch cue-lamp', 'stroke-width': 1 });
        at.append(ring);
        ring.append(svg('circle', { r: iconW * .54 }), svg('circle', { r: iconW * .64, 'stroke-dasharray': '2 6' }));
        motion(ring, [{ opacity: 0, transform: 'scale(.76)' }, { opacity: .95, transform: 'scale(1.03)', offset: .30 }, { opacity: 0, transform: 'scale(1.45)' }], 760);
        const lv = host.querySelector('.arts-lv-inline,.arts-expanded-sub > span');
        if (lv)
          motion(lv, [{ textShadow: '0 0 0 transparent' }, { textShadow: '0 0 7px currentColor', offset: .3 }, { textShadow: '0 0 0 transparent' }], 780);
      }
      else {
        const on = e.kind === 'inscribe';
        const well = hostRect ?? host.getBoundingClientRect();
        const scale = host.offsetWidth > 0 ? well.width / host.offsetWidth : hostScale;
        const x = inkRect ? (inkRect.left + inkRect.width / 2 - well.left) / scale - hostClientLeft : w / 2;
        const y = inkRect ? (inkRect.top + inkRect.height / 2 - well.top) / scale - hostClientTop : h / 2;
        const origin = svg('g', { transform: 'translate(' + x + ' ' + y + ')' });
        art.append(origin);
        const ring = svg('g', { class: 'cue-etch cue-lamp', 'stroke-width': 1.2 });
        ring.append(svg('circle', { r: 13 }), svg('circle', { r: 17, 'stroke-dasharray': '2 4' }));
        if (deep)
          ring.append(svg('path', { d: 'M0 -20l2 3-2 2-2-2z M20 0l-3 2-2-2 2-2z M0 20l-2-3 2-2 2 2z M-20 0l3-2 2 2-2 2z' }));
        origin.append(ring);
        motion(ring, on ? [{ opacity: 0 }, { opacity: .95, offset: .40 }, { opacity: 0 }] : [{ opacity: .86, transform: 'scale(1.16)' }, { opacity: .62, transform: 'scale(.83)', offset: .46 }, { opacity: 0, transform: 'scale(.27)' }], on ? 680 : 590);
        if (on) {
          const trace = svg('rect', { x: 1, y: 1, width: w - 2, height: h - 2, rx: h / 2, class: 'cue-etch cue-lamp', pathLength: 1, 'stroke-dasharray': 1, 'stroke-width': 1.65 });
          art.append(trace);
          motion(trace, [{ strokeDashoffset: '1', opacity: .25 }, { strokeDashoffset: '0', opacity: 1, offset: .57 }, { strokeDashoffset: '0', opacity: 0 }], 720);
        }
        else {
          const remnant = word(encipher(e.name).slice(0, 1), { x, y: y + 4, 'text-anchor': 'middle', fill: 'currentColor', 'font-size': 13 });
          art.append(remnant);
          motion(remnant, [{ opacity: .9 }, { opacity: .7, offset: .28 }, { opacity: 0 }], 500);
        }
      }
    }
    layer.setAttribute('data-art-cue', e.kind);
    const key = 'slot' in e ? JSON.stringify([e.id, e.slot]) : JSON.stringify([e.kind, 'id' in e && e.id, 'node' in e && e.node]);
    for (const previous of live)
      if (previous.key === key)
        previous.stop();
    const stop = () => {
      for (const animation of sequence)
        animation.cancel();
      live.delete(effect);
      layer.remove();
    };
    const effect = { key, restore, stop };
    live.add(effect);
    const remove = () => { live.delete(effect); layer.remove(); };
    reduce.addEventListener('change', stop);
    void Promise.allSettled(sequence.map(a => a.finished)).then(() => { reduce.removeEventListener('change', stop); remove(); });
  }
}
function artState(inst: SkillInstance) {
  return { level: inst.level, sockets: inst.sockets.map(s => s && ({ id: s.def.id, color: s.def.color })) };
}
/** Compare painted, confirmed state for the player who owns each visible page. */
export class ArtsEngraving {
  private owner?: Seat['meta'];
  private arts = new Map<string, ReturnType<typeof artState>>();
  private trees = new WeakMap<HTMLElement, {
    owner: Seat['meta'];
    points: string[];
  }>();
  private passive?: {
    owner: Seat['meta'];
    points: Set<string>;
  };
  private readonly live = new Set<CueEffect>();
  constructor(private pane: HTMLElement) { }
  hideArts(): void {
    this.owner = undefined;
    this.arts.clear();
    for (const effect of this.live)
      effect.stop();
  }
  drawArts(seat: Seat, rebuilt: boolean): void {
    if (!rebuilt && this.owner === seat.meta)
      return;
    if (this.owner !== seat.meta)
      this.hideArts();
    const skills = [...seat.meta.knownSkills.values(), ...(seat.grantedInsts?.values() ?? [])];
    if (rebuilt) {
      const names = new Map(skills.map(s => [s.def.id, s.def.name]));
      decorateArts(this.pane, names);
    }
    const next = new Map<string, ReturnType<typeof artState>>();
    const events: Cue[] = [];
    for (const inst of skills) {
      const { id, color, name } = inst.def;
      const prev = this.arts.get(id), state = artState(inst);
      next.set(id, state);
      if (!prev)
        continue;
      if (state.level > prev.level)
        events.push({ kind: 'rank', id, color });
      const first = state.sockets.find(s => s !== null);
      if (first && !prev.sockets.some(Boolean))
        events.push({ kind: 'awaken', id, color: first.color });
      state.sockets.forEach((now, slot) => {
        const was = prev.sockets[slot];
        if (now?.id === was?.id)
          return;
        if (now)
          events.push({ kind: 'inscribe', id, name, slot, color: now.color });
        else if (was)
          events.push({ kind: 'release', id, name, slot, color: was.color });
      });
    }
    this.owner = seat.meta;
    this.arts = next;
    if (rebuilt)
      this.restoreLive();
    if (events.length)
      light(this.pane, events, this.live);
  }
  restoreLive(): void {
    for (const effect of this.live)
      effect.restore();
  }
  hideTree(el: HTMLElement): void { this.trees.delete(el); }
  drawTree(el: HTMLElement, seat: Seat, inst: SkillInstance): void {
    const prev = this.trees.get(el), points = inst.treeNodes ?? [];
    if (prev?.owner === seat.meta && points.length === prev.points.length && points.every((p, i) => prev.points[i] === p)) return;
    this.trees.set(el, { owner: seat.meta, points: [...points] });
    if (prev?.owner !== seat.meta)
      return;
    const remaining = [...prev.points];
    const events: Cue[] = [];
    for (const node of points) {
      const index = remaining.indexOf(node);
      if (index >= 0)
        remaining.splice(index, 1);
      else
        events.push({ kind: 'node', id: inst.def.id, color: inst.def.color, node });
    }
    if (events.length)
      light(this.pane, events, this.live);
  }
  hidePassives(): void { this.passive = undefined; }
  reset(): void {
    this.hideArts();
    this.passive = undefined;
  }
  drawPassives(seat: Seat): void {
    const prev = this.passive, points = seat.meta.allocated;
    const events: Cue[] = [];
    if (prev?.owner === seat.meta) {
      for (const node of points)
        if (!prev.points.has(node))
          events.push({ kind: 'passive', node, from: prev.points });
      if (!events.length && prev.points.size === points.size)
        return;
    }
    this.passive = { owner: seat.meta, points: new Set(points) };
    if (events.length)
      light(this.pane, events, this.live);
  }
}
