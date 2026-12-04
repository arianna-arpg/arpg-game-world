import { poolLoss, type DeathRecap, type RecapGroup } from '../engine/deathRecap';
import { DAMAGE_COLOR, type DamageType } from '../engine/stats';
import { esc } from './dom';

const number = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
const scaleNumber = new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 });
export const points = (n: number): string => n > 0 && n < 1 ? '<1' : number.format(n);
const secs = (n: number) => String(Number(n.toFixed(2)));
type Mode = 'source' | 'type';
type Scope = number | 'all' | null;
export interface ChartPick { scope: Scope; mode: Mode; row: number | null }
type Chart = NonNullable<DeathRecap['chart']>;
type Detail = (pick: ChartPick, label: string, group: RecapGroup) => string;

function interval(chart: Chart, i: number): string {
  const step = chart.seconds / chart.buckets.length;
  const near = (chart.buckets.length - i - 1) * step;
  return near === 0 ? (step === 1 ? 'Final second' : `Final ${secs(step)}s`) : `${secs(near)}–${secs(near + step)}s before death`;
}
function loss(g: RecapGroup): string {
  return [g.life && points(g.life) + ' life', g.shield && points(g.shield) + ' shield'].filter(Boolean).join(' · ') || '0 life or shield lost';
}
const totalGroup = (r: DeathRecap) => ({ life: r.totalLife, shield: r.totalShield });
const wholeLabel = (r: DeathRecap) => r.chart ? `Last ${secs(r.chart.seconds)}s` : 'Recorded damage';
function hasSeries(r: DeathRecap): boolean { return !!r.chart?.buckets.some(b => b.detail?.count || poolLoss(b)); }

export function timelineHtml(r: DeathRecap): string {
  const c = r.chart;
  if (!c || !hasSeries(r)) return '';
  const max = Math.max(1, ...c.buckets.map(poolLoss));
  const step = 10 ** Math.floor(Math.log10(max));
  const top = Math.ceil(2 * max / step) * step / 2;
  const x = (i: number) => (i + .5) * 100 / c.buckets.length;
  const y = (g: RecapGroup) => 94 - poolLoss(g) * 88 / top;
  const segments: { x: number; y: number }[][] = [];
  let segment: typeof segments[number] | undefined;
  const markers = c.buckets.map((b, i) => {
    const partial = i <= (c.incompleteThrough ?? -1);
    const known = !partial || !!b.detail?.count;
    if (known) {
      if (!segment) { segment = []; segments.push(segment); }
      segment.push({ x: x(i), y: y(b) });
    } else segment = undefined;
    const fatal = i === c.fatalBucket;
    const amount = poolLoss(b);
    const reading = amount < 1000 ? points(amount) : scaleNumber.format(amount);
    const label = [interval(c, i), known ? loss(b) : 'No retained events', fatal && 'Killing blow', partial && 'Partial history'].filter(Boolean).join(' · ');
    return `<button type="button" class="recap-bin${fatal ? ' is-fatal' : ''}${partial ? ' is-incomplete' : ''}" data-chart-mark data-recap-bin="${i}" aria-pressed="false" aria-label="${esc(label)}" data-ui-hint="${esc(label)}" style="--y:${y(b)}%">
      ${known ? `<i class="recap-dot" aria-hidden="true"></i><span aria-hidden="true" class="recap-reading${y(b) < 20 ? ' below' : ''}">${esc(reading)}</span>` : ''}</button>`;
  }).join('');
  // Close each retained stretch independently, leaving unobserved time unpainted.
  const traces = segments.map(points => {
    const line = 'M' + points.map(p => p.x + ',' + p.y).join(' L');
    return `<path class="recap-wash" d="${line} V94 H${points[0].x} Z"/><path class="recap-trace" d="${line}"/>`;
  }).join('');
  const duration = secs(c.seconds);
  return `<section class="recap-chart" aria-label="Damage taken over the last ${duration} seconds">
    <div class="recap-chart-head"><div><h3>Damage taken</h3><small>${esc(points(poolLoss(totalGroup(r))))} life and shield lost over ${duration}s</small></div>
      <button type="button" class="recap-whole" data-recap-all aria-pressed="false">All ${duration}s</button></div>
    <div class="recap-plot"><div class="recap-scale" aria-hidden="true"><span>${scaleNumber.format(top)}</span><span>0</span></div>
      <div class="recap-lines" role="group" aria-label="Select an interval to see its damage sources">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${traces}</svg>
        <div class="recap-targets">${markers}</div></div></div>
    <div class="recap-axis" aria-hidden="true"><span>−${duration}s</span><span>−${secs(c.seconds / 2)}s</span><b>Death</b></div>
    <small class="recap-chart-hint">Select a point to see its damage sources.</small></section>`;
}

function sliceColor(index: number, label: string, mode: Mode): string {
  const type = label.toLowerCase();
  if (mode === 'type' && Object.hasOwn(DAMAGE_COLOR, type)) return DAMAGE_COLOR[type as DamageType];
  return sliceColors[index % sliceColors.length];
}
const sliceColors = ['var(--recap-life)', 'var(--recap-shield)', 'var(--gold)', '#ad90be', '#8aaf83', '#ac9c83'];
function scopedRows(r: DeathRecap, scope: Scope, mode: Mode) {
  const rows = mode === 'source' ? r.sources : r.damageTypes ?? [];
  if (typeof scope !== 'number') return rows.map((group, index) => ({ index, label: group.label, group }));
  const b = r.chart!.buckets[scope];
  const shares = mode === 'source' ? b.contributors : b.typeContributors ?? [];
  return shares.filter(s => rows[s.index]).map(s => ({
    index: s.index, label: rows[s.index].label,
    group: s.detail || shares.length !== 1 ? s : { ...s, detail: b.detail },
  }))
    .sort((a, b) => poolLoss(b.group) - poolLoss(a.group));
}

function pieHtml(r: DeathRecap, pick: ChartPick): string {
  const group = typeof pick.scope === 'number' ? r.chart!.buckets[pick.scope] : totalGroup(r);
  const scope = typeof pick.scope === 'number' ? interval(r.chart!, pick.scope) : wholeLabel(r);
  const rows = scopedRows(r, pick.scope, pick.mode), total = poolLoss(group);
  const positive = rows.filter(row => poolLoss(row.group) > 0);
  let angle = -Math.PI / 2;
  const xy = (a: number) => `${50 + 48 * Math.cos(a)},${50 + 48 * Math.sin(a)}`;
  const parts = positive.map(({ index, label, group: part }) => {
    const share = poolLoss(part) / total, from = angle;
    angle += share * 2 * Math.PI;
    const attrs = `data-pie-part="${index}" fill="${sliceColor(index, label, pick.mode)}" data-ui-hint="${esc(label + ' · ' + loss(part))}"`;
    return positive.length === 1 ? `<circle cx="50" cy="50" r="48" ${attrs}/>`
      : `<path d="M50,50 L${xy(from)} A48,48 0 ${share > .5 ? 1 : 0} 1 ${xy(angle)} Z" ${attrs}/>`;
  }).join('');
  const list = rows.map(({ index, label, group: part }) => {
    const d = part.detail?.defense ?? ('defense' in part ? part.defense : undefined);
    const rate = d && d.incoming > 0 && pick.mode === 'type' ? defenseRate(d, part.detail?.count ?? ('count' in part ? part.count : undefined)) : '';
    const share = total ? points(100 * poolLoss(part) / total) + '%' : '—';
    return `<button type="button" class="recap-source" data-chart-mark data-recap-source="${index}" aria-pressed="false"
      data-ui-hint="${esc(label + ' · ' + loss(part))}"><i style="--swatch:${sliceColor(index, label, pick.mode)}" aria-hidden="true"></i>
      <span>${esc(label)}${rate ? '<small>' + esc(rate) + '</small>' : ''}</span><b>${esc(share)}</b></button>`;
  }).join('');
  const partial = typeof pick.scope === 'number' && pick.scope <= (r.chart?.incompleteThrough ?? -1);
  return `<div class="recap-scope-head"><div><h3>${esc(scope)}</h3><small>${esc(loss(group))}${partial ? ' · Partial history' : ''}</small></div>
    <button type="button" data-scope-close aria-label="Close damage breakdown">×</button></div>
    ${r.damageTypes?.length ? `<div class="recap-modes" role="group" aria-label="Group damage by">
      <button type="button" data-recap-mode="source" aria-pressed="${pick.mode === 'source'}">By source</button>
      <button type="button" data-recap-mode="type" aria-pressed="${pick.mode === 'type'}">By type</button></div>` : ''}
    <div class="recap-pie-layout">${parts ? `<svg class="recap-pie" viewBox="-4 -4 108 108" role="img" aria-label="${esc('Damage by ' + pick.mode + ' · ' + scope)}">${parts}<circle class="recap-dial-scale" cx="50" cy="50" r="51.5" pathLength="100"/></svg>` : ''}
    <div class="recap-ranking">${list || (partial ? '<p>No events retained for this interval.</p>' : '<p>No damage was recorded in this interval.</p>')}</div></div>`;
}
export function defenseRate(d: {incoming: number; through: number; measured?: number}, count?: number): string {
  const change = 100 * (d.incoming - d.through) / d.incoming;
  return (Math.abs(change) < 1e-8 ? '0% reduced' : points(Math.abs(change)) + (change < 0 ? '% amplified' : '% reduced'))
    + (count && d.measured !== undefined && d.measured < count ? ' on measured events' : '');
}

/** Keep outgoing ink in place while the fold closes. Only the latest choice can finish a fold. */
function recapFold(content: HTMLElement) {
  const frame = content.parentElement!;
  let active: Animation | undefined;
  let current: string | null = null;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  return (html: string | null, motion: boolean): void => {
    if (html === current) return;
    const wasOpen = current !== null;
    current = html;
    const style = getComputedStyle(frame);
    const time = style.getPropertyValue('--recap-duration').trim();
    const ms = parseFloat(time) * (time.endsWith('ms') ? 1 : 1000);
    const animate = motion && !reduced.matches && ms > 0 && frame.getClientRects().length > 0;
    const fromHeight = animate ? parseFloat(style.height) : 0;
    let fromOpacity = animate ? parseFloat(style.opacity) : 1;
    if (html && fromHeight === 0) fromOpacity = 0;
    else if (html && wasOpen) fromOpacity = Math.min(fromOpacity, .84);
    active?.cancel();
    active = undefined;
    frame.removeAttribute('data-folding');
    frame.inert = !html;
    content.hidden = !html;
    if (html) content.innerHTML = html;
    if (!animate) {
      if (!html) content.replaceChildren();
      return;
    }
    const toHeight = html ? parseFloat(getComputedStyle(frame).height) : 0;
    frame.setAttribute('data-folding', '');
    const animation = frame.animate([
      { height: fromHeight + 'px', opacity: fromOpacity },
      { height: toHeight + 'px', opacity: html ? 1 : 0 },
    ], { duration: ms, easing: 'cubic-bezier(.22,.68,.22,1)' });
    active = animation;
    const finish = (): void => {
      if (active !== animation) return;
      active = undefined;
      frame.removeAttribute('data-folding');
      if (!current) content.replaceChildren();
    };
    const onReduce = (): void => { if (reduced.matches && active === animation) animation.finish(); };
    reduced.addEventListener('change', onReduce);
    void animation.finished.then(finish, () => {}).finally(() => reduced.removeEventListener('change', onReduce));
  };
}

export function bindRecapCharts(root: HTMLElement, r: DeathRecap, detailHtml: Detail) {
  const panel = root.querySelector<HTMLElement>('.recap-sources')!;
  const detail = root.querySelector<HTMLElement>('.recap-detail')!;
  const showPanel = recapFold(panel), showDetail = recapFold(detail);
  // Highlight the corresponding legend entry or slice without committing a selection.
  function highlight(target: EventTarget | null): void {
    const mark = target instanceof Element ? target.closest<HTMLElement>('[data-recap-source],[data-pie-part]') : null;
    const index = mark && panel.contains(mark) ? mark.dataset.recapSource ?? mark.dataset.piePart : undefined;
    panel.querySelectorAll<HTMLElement>('[data-recap-source],[data-pie-part]').forEach(el =>
      el.classList.toggle('recap-match', index !== undefined && index === (el.dataset.recapSource ?? el.dataset.piePart)));
  }
  panel.addEventListener('pointerover', e => highlight(e.target));
  panel.addEventListener('pointerout', e => highlight(e.relatedTarget));
  panel.addEventListener('focusin', e => highlight(e.target));
  panel.addEventListener('focusout', e => highlight(e.relatedTarget));
  let shownScope: Scope | undefined, shownMode: Mode | undefined;
  let pick: ChartPick = { scope: hasSeries(r) || !r.sources.length ? null : 'all', mode: 'source', row: null };
  function render(motion = false): void {
    root.querySelectorAll<HTMLButtonElement>('[data-recap-bin]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.recapBin) === pick.scope)));
    root.querySelector('[data-recap-all]')?.setAttribute('aria-pressed', String(pick.scope === 'all'));
    if (shownScope !== pick.scope || shownMode !== pick.mode) {
      const oldPie = motion && !panel.hidden ? panel.querySelector('.recap-pie') : null;
      showPanel(pick.scope === null ? null : pieHtml(r, pick), motion);
      panel.querySelector('[data-scope-close]')?.toggleAttribute('hidden', !hasSeries(r));
      const pie = panel.querySelector('.recap-pie');
      if (oldPie && pie && oldPie !== pie && !panel.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        // Let the new values receive input immediately. The former dial is only ink.
        const ink = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        ink.classList.add('recap-dial-echo');
        ink.setAttribute('aria-hidden', 'true');
        oldPie.querySelectorAll(':scope > [data-pie-part]').forEach(part => {
          part.removeAttribute('data-pie-part');
          part.removeAttribute('data-ui-hint');
          part.removeAttribute('data-tooltip');
          ink.append(part);
        });
        pie.append(ink);
        void Promise.allSettled(ink.getAnimations().map(a => a.finished)).then(() => ink.remove());
      }
      shownScope = pick.scope;
      shownMode = pick.mode;
    }
    const row = pick.row === null ? undefined : scopedRows(r, pick.scope, pick.mode).find(g => g.index === pick.row);
    showDetail(row ? detailHtml(pick, row.label, row.group) : null, motion);
    panel.querySelectorAll<HTMLButtonElement>('[data-recap-source]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.recapSource) === pick.row)));
    panel.querySelectorAll<SVGElement>('[data-pie-part]').forEach(node => node.classList.toggle('recap-dim', !!row && Number(node.dataset.piePart) !== pick.row));
  }
  function restore(state: ChartPick): void {
    if (!state || !['source','type'].includes(state.mode)) return;
    if (state.scope !== null && state.scope !== 'all' && !(Number.isInteger(state.scope) && r.chart?.buckets[state.scope])) return;
    pick = { scope: state.scope, mode: state.mode === 'type' && !r.damageTypes?.length ? 'source' : state.mode, row: state.row };
    render();
  }
  root.addEventListener('click', event => {
    const el = event.target instanceof Element ? event.target.closest<HTMLElement>('button,[data-pie-part]') : null;
    if (!el || !root.contains(el)) return;
    let focus = '';
    if (el.hasAttribute('data-recap-bin') || el.hasAttribute('data-recap-all')) {
      const scope = el.hasAttribute('data-recap-all') ? 'all' : Number(el.dataset.recapBin);
      pick = { scope: pick.scope === scope ? null : scope, mode: 'source', row: null };
    } else if (el.hasAttribute('data-scope-close')) {
      focus = pick.scope === 'all' ? '[data-recap-all]' : `[data-recap-bin="${pick.scope}"]`;
      pick.scope = null; pick.row = null;
    } else if (el.dataset.recapMode === 'type' || el.dataset.recapMode === 'source') {
      pick.mode = el.dataset.recapMode; pick.row = null;
      focus = `[data-recap-mode="${pick.mode}"]`;
    } else if (el.hasAttribute('data-recap-source') || el.hasAttribute('data-pie-part') || el.hasAttribute('data-recap-close')) {
      const index = Number(el.dataset.recapSource ?? el.dataset.piePart ?? pick.row);
      pick.row = index === pick.row ? null : index;
      focus = `[data-recap-source="${index}"]`;
    } else return;
    render(true);
    if (focus) root.querySelector<HTMLButtonElement>(focus)?.focus({preventScroll: true});
  });
  root.addEventListener('keydown', event => {
    if (!(event.target instanceof HTMLButtonElement)) return;
    const bin = event.target.hasAttribute('data-recap-bin');
    if (!bin && !event.target.hasAttribute('data-recap-source')) return;
    const back = event.key === (bin ? 'ArrowLeft' : 'ArrowUp');
    if (!back && event.key !== (bin ? 'ArrowRight' : 'ArrowDown')) return;
    const choices = [...root.querySelectorAll<HTMLButtonElement>(bin ? '[data-recap-bin]' : '[data-recap-source]')];
    event.preventDefault();
    choices[(choices.indexOf(event.target) + (back ? -1 : 1) + choices.length) % choices.length]?.focus();
  });
  render();
  return { restore, selection: () => ({ ...pick }) };
}
