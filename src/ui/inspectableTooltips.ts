import { esc } from './dom';
import { SKILLS } from '../data/skills';
import { inspectionEnabled, syncInspectHost } from './inspectionMode';
import { retopPadPointers } from './padpointer';
import { enableTooltipMove, type TooltipPosition } from './tooltipMove';
import { hideTooltip, holdInteractiveTooltip, TIP_CFG, tooltipHtml, tooltipSource, type TooltipContent } from './tooltip';

export function artName(id: string, label: string): string {
  const ink = SKILLS[id]?.color;
  return ink ? `<span class="tt-art-name" style="--tt-art-ink:${esc(ink)}">${esc(label)}</span>` : esc(label);
}

export function inspectionLink(key: string, label: string): string {
  const name = esc(label);
  const ink = key.startsWith('skill/') ? SKILLS[key.slice(6)]?.color : undefined;
  const term = ink ? `class="inspect-term tt-art-name" style="--tt-art-ink:${esc(ink)}"` : 'class="inspect-term"';
  return `<span ${term}><span class="inspect-label">${name}</span><button type="button" class="inspect-link" data-inspect-topic="${esc(key)}" aria-haspopup="dialog">${name}</button></span>`;
}

let active: InspectableTooltips | undefined;
const handledEvents = new WeakSet<Event>();
export const inspectionOpen = (): boolean => !!active;
export function clearInspection(within?: HTMLElement): void {
  if (!active) return;
  if (within) active.clearWithin(within);
  else active.clear();
}
export function clearTooltipInspection(): void {
  active?.clearTooltip();
}
export type InspectionReader = (key: string, source: HTMLElement, parentKey?: string) => TooltipContent | undefined;
interface InspectionCard {
  key: string; card: HTMLElement; anchor: HTMLElement; html: string; title: string;
  live?: boolean;
  position?: TooltipPosition;
}

/** One visible trail across the game. A scoped reader can supply live actor-specific topics. */
export class InspectableTooltips {
  private trail: InspectionCard[] = [];
  private frame = 0;
  private liveTimer = 0;
  private watching = false;
  private resizeObserver?: ResizeObserver;
  private mutationObserver?: MutationObserver;
  private origin?: HTMLElement;
  private releaseHover?: () => void;
  private inspectionSource?: HTMLElement;
  private lastLiveRead = 0;

  constructor(private root: HTMLElement, private read: InspectionReader) {
    root.addEventListener('click', this.click);
    root.addEventListener('keydown',this.activate);
  }

  private scheduleLayout = (): void => {
    if (!this.trail.length || this.frame) return;
    this.frame = requestAnimationFrame(this.layout);
  };

  private isIgnoredMutationNode(n: Element): boolean {
    return n instanceof SVGElement
      || n.id === 'hotbar-tooltip'
      || n.id === 'town-portal-button'
      || n.id === 'orb-readout'
      || (n.id === 'tooltip' && this.origin?.id !== 'tooltip')
      || n.classList.contains('menu-bar')
      || n.classList.contains('bag-landing')
      || n.classList.contains('dnd-ghost')
      || n.classList.contains('rune-field')
      || n.classList.contains('rune-field-mote')
      || n.classList.contains('inv-frame-chrome')
      || n.classList.contains('inv-heading-ornament')
      || n.classList.contains('inv-ribbon-inset');
  }

  private onMutation = (records: MutationRecord[]): void => {
    if (!this.trail.length || this.frame) return;
    const ignoreTooltip = this.origin?.id !== 'tooltip';
    const ignoredClosest = ignoreTooltip
      ? '#hotbar-tooltip,#tooltip,.menu-bar,#town-portal-button,#orb-readout,.rune-field,.dnd-ghost,.bag-landing,.inv-frame-chrome,.inv-heading-ornament,.inv-ribbon-inset'
      : '#hotbar-tooltip,.menu-bar,#town-portal-button,#orb-readout,.rune-field,.dnd-ghost,.bag-landing,.inv-frame-chrome,.inv-heading-ornament,.inv-ribbon-inset';
    for (let i = 0; i < records.length; i++) {
      const r = records[i];
      const t = r.target;
      if (!(t instanceof Element) || t instanceof SVGElement) continue;
      if (t.id === 'hotbar-tooltip' || t.id === 'town-portal-button' || t.id === 'orb-readout' || (ignoreTooltip && t.id === 'tooltip')) continue;
      if (t.closest(ignoredClosest)) continue;
      if (r.type === 'childList') {
        let relevant = false;
        for (let j = 0; j < r.addedNodes.length; j++) {
          const n = r.addedNodes[j];
          if (n instanceof Element && !this.isIgnoredMutationNode(n)) {
            relevant = true;
            break;
          }
        }
        if (!relevant) {
          for (let j = 0; j < r.removedNodes.length; j++) {
            const n = r.removedNodes[j];
            if (n instanceof Element && !this.isIgnoredMutationNode(n)) {
              relevant = true;
              break;
            }
          }
        }
        if (!relevant) continue;
      }
      this.scheduleLayout();
      return;
    }
  };

  private onLiveTick = (): void => {
    if (!this.trail.some(entry => entry.live)) {
      if (this.liveTimer) { window.clearInterval(this.liveTimer); this.liveTimer = 0; }
      return;
    }
    if (performance.now() - this.lastLiveRead < 350) return;
    this.refresh();
  };

  private syncWatchers(): void {
    if (!this.trail.length) {
      if (this.frame) { cancelAnimationFrame(this.frame); this.frame = 0; }
      if (this.liveTimer) { window.clearInterval(this.liveTimer); this.liveTimer = 0; }
      this.resizeObserver?.disconnect();
      this.mutationObserver?.disconnect();
      if (this.watching) {
        this.watching = false;
        window.removeEventListener('keydown', this.keyDown, true);
        document.removeEventListener('pointerdown', this.outside, true);
        document.removeEventListener('scroll', this.scheduleLayout, true);
        window.removeEventListener('resize', this.scheduleLayout);
      }
      return;
    }
    if (!this.watching) {
      this.watching = true;
      window.addEventListener('keydown', this.keyDown, true);
      document.addEventListener('pointerdown', this.outside, true);
      document.addEventListener('scroll', this.scheduleLayout, { capture: true, passive: true });
      window.addEventListener('resize', this.scheduleLayout, { passive: true });
      if (typeof MutationObserver !== 'undefined' && document.body) {
        this.mutationObserver ??= new MutationObserver(this.onMutation);
        this.mutationObserver.observe(document.body, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['class', 'hidden'],
        });
      }
    }
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver ??= new ResizeObserver(this.scheduleLayout);
      this.resizeObserver.disconnect();
      if (this.origin) {
        this.resizeObserver.observe(this.origin);
        const hostPanel = this.origin.closest<HTMLElement>('.panel');
        if (hostPanel && hostPanel !== this.origin) this.resizeObserver.observe(hostPanel);
      }
      for (let i = 0; i < this.trail.length; i++) this.resizeObserver.observe(this.trail[i].card);
    }
    const hasLive = this.trail.some(entry => entry.live);
    if (hasLive && !this.liveTimer) {
      this.liveTimer = window.setInterval(this.onLiveTick, TIP_CFG.liveRefreshMs);
    } else if (!hasLive && this.liveTimer) {
      window.clearInterval(this.liveTimer);
      this.liveTimer = 0;
    }
  }

  private activate = (event: KeyboardEvent): void => {
    if (handledEvents.has(event)) return;
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const button = event.target;
    if (!(button instanceof HTMLButtonElement) || !button.matches('[data-inspect-topic],[data-inspect-close],[data-inspect-back]')) return;
    handledEvents.add(event);
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) button.click();
  };

  private click = (event: MouseEvent): void => {
    if (handledEvents.has(event)) return;
    const button = (event.target as Element).closest<HTMLElement>('[data-inspect-topic],[data-inspect-close],[data-inspect-back]');
    if (!button) return;
    const parent = this.trail.findIndex(entry => entry.card.contains(button));
    if (!button.hasAttribute('data-inspect-topic')) {
      if (parent >= 0) {
        handledEvents.add(event);
        event.stopPropagation();
        this.trim(button.hasAttribute('data-inspect-back') ? parent : 0, true);
      }
      return;
    }
    if (parent < 0 && !inspectionEnabled()) return;
    const key = button.dataset.inspectTopic!;
    const surface = button.closest('#tooltip') ? tooltipSource() ?? button : button;
    const source = parent >= 0 ? this.inspectionSource! : surface.closest<HTMLElement>('[data-mechanic-source],.panel') ?? surface;
    const parentKey = parent >= 0 ? this.trail[parent].key : source.closest<HTMLElement>('[data-mechanic-source]')?.dataset.mechanicSource;
    const content = this.read(key,source,parentKey);
    if (!content) return;
    handledEvents.add(event);
    event.stopPropagation();
    if (active && active !== this) active.clear();
    const existing = this.trail.findIndex(entry => entry.key === key);
    if (existing >= 0 && existing <= parent) {
      this.trim(existing + 1, false);
      this.trail[existing].card.focus();
      return;
    }
    this.trim(parent + 1, false);
    if (!this.trail.length) {
      this.inspectionSource = source;
      this.origin = button.closest<HTMLElement>('[data-inspect-scope],#tooltip,.cx-detail,.memory-reveal-box,.choice-popup,.panel') ?? this.root;
      if (this.origin.id === 'tooltip') this.releaseHover = holdInteractiveTooltip();
      else hideTooltip();
      active = this;
    }
    const card = document.createElement('section');
    card.className = 'inspection-tooltip';
    card.popover = 'manual';
    card.tabIndex = -1;
    card.setAttribute('role', 'dialog');
    card.addEventListener('keydown', event => {
      if (event.key !== 'Tab') return;
      event.stopPropagation();
      const items = [...card.querySelectorAll<HTMLElement>(
        'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
      )].filter(el => el.getClientRects().length > 0);
      if (!items.length) {
        event.preventDefault();
        return;
      }
      const activeEl = document.activeElement as HTMLElement | null;
      const idx = activeEl ? items.indexOf(activeEl) : -1;
      if (idx < 0 || (event.shiftKey ? idx === 0 : idx === items.length - 1)) {
        event.preventDefault();
        const next = items[event.shiftKey ? items.length - 1 : 0];
        next.focus({ preventScroll: true });
        next.scrollIntoView({ block: 'nearest' });
      }
    });
    card.classList.toggle('tt-wide', !!content.wide);
    const title = content.title ?? esc(button.textContent || 'Mechanic detail');
    const html = tooltipHtml({...content,title:undefined});
    card.innerHTML = '<header class="inspect-nav">'
      + (parent >= 0 ? '<button type="button" data-inspect-back>← Back</button>' : '')
      + '<div class="tt-title">'+title+'</div><button type="button" data-inspect-close aria-label="Close inspection">×</button>'
      + '</header><div data-inspect-content></div>';
    card.setAttribute('aria-label',card.querySelector('.tt-title')!.textContent || 'Mechanic detail');
    card.lastElementChild!.innerHTML = html;
    syncInspectHost(card);
    // Hover cards and non-panel popups replace their contents or scale via transform, so keep their companions beside them on root.
    (this.origin?.matches('#tooltip,.choice-popup,.memory-reveal-box') ? this.root : this.origin ?? this.root).append(card);
    card.showPopover();
    retopPadPointers();
    const entry: InspectionCard = { key, card, anchor: button, html, title, live:content.live };
    this.trail.push(entry);
    if (entry.live) this.lastLiveRead = performance.now();
    enableTooltipMove(card,position => { entry.position = position; this.layout(); });
    this.syncWatchers();
    this.layout();
    card.focus({ preventScroll:true });
  };

  clear(): void { this.trim(0, false); }
  clearTooltip(): void { if (this.origin?.id === 'tooltip') this.clear(); }
  hasOriginWithin(el: HTMLElement): boolean { return !!this.origin && el.contains(this.origin); }
  clearWithin(owner?: HTMLElement): void {
    if (owner && ((this.origin && owner.contains(this.origin)) || (this.inspectionSource && owner.contains(this.inspectionSource)))) {
      this.clear();
    }
  }
  dispose(): void {
    this.clear();
    this.root.removeEventListener('click',this.click);
    this.root.removeEventListener('keydown',this.activate);
  }

  private trim(depth: number, restore: boolean): void {
    if (depth < 0) return;
    const removed = this.trail.splice(depth);
    for (const { card } of removed) card.remove();
    this.trail.at(-1)?.card.removeAttribute('inert');
    if (restore && removed[0]) {
      const anchor = removed[0].anchor;
      const target = depth > 0 || inspectionEnabled() ? anchor : anchor.closest<HTMLElement>('.inspect-term') ?? anchor;
      if (target !== anchor) target.tabIndex = -1;
      target.focus({preventScroll:true});
    }
    if (!this.trail.length) {
      if (active === this) active = undefined;
      this.releaseHover?.();
      this.releaseHover = undefined;
      this.origin = undefined;
      this.inspectionSource = undefined;
    }
    this.syncWatchers();
    this.scheduleLayout();
  }

  private keyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat) this.trim(this.trail.length - 1, true);
  };

  private outside = (event: PointerEvent): void => {
    const hit = event.composedPath();
    if (!this.trail.some(entry => hit.includes(entry.card) || hit.includes(entry.anchor))) this.clear();
  };

  private layout = (): void => {
    if (this.frame) { cancelAnimationFrame(this.frame); this.frame = 0; }
    if (!this.trail.length) return;
    if (!this.origin?.isConnected || !this.origin.getClientRects().length || this.origin.closest('.hidden,.folio-shelved,[hidden]')) {
      this.clear();
      return;
    }
    for (let index = 0; index < this.trail.length; index++) {
      const entry = this.trail[index];
      if (!entry.card.isConnected) { this.clear(); return; }
      if (!entry.anchor.isConnected) {
        const scope = index ? this.trail[index - 1].card : this.origin;
        const replacement = [...scope.querySelectorAll<HTMLElement>(`[data-inspect-topic="${CSS.escape(entry.key)}"]`)]
          .find(link => link.closest('.inspection-tooltip') === (index ? scope : null));
        if (!replacement) { this.trim(index, false); break; }
        entry.anchor = replacement;
      }
    }
    if (!this.trail.length || !this.origin) return;

    // READ PASS: measure all rects and offsetWidths before any style writes.
    const vw = window.innerWidth, vh = window.innerHeight, gap = 6;
    const originPane = (this.origin.closest<HTMLElement>('.panel') ?? this.origin).getBoundingClientRect();
    const count = this.trail.length;
    const anchorRects = new Array<DOMRect>(count);
    const cardRects = new Array<DOMRect>(count);
    const cardOffsetWidths = new Array<number>(count);
    for (let index = 0; index < count; index++) {
      const entry = this.trail[index];
      anchorRects[index] = (entry.anchor.closest('.inspect-term') ?? entry.anchor).getBoundingClientRect();
      cardRects[index] = entry.card.getBoundingClientRect();
      cardOffsetWidths[index] = entry.card.offsetWidth;
    }

    const writes: { card: HTMLElement; leftPx: string; topPx: string }[] = [];
    let trimAt = -1, stacked = false;
    let prevPane = { left: originPane.left, right: originPane.right, top: originPane.top, bottom: originPane.bottom };
    let prevDx = 0, prevDy = 0;
    for (let index = 0; index < count; index++) {
      const entry = this.trail[index];
      const anchor = anchorRects[index];
      const bounds = cardRects[index];
      const aLeft = index ? anchor.left + prevDx : anchor.left;
      const aTop = index ? anchor.top + prevDy : anchor.top;
      const aBottom = index ? anchor.bottom + prevDy : anchor.bottom;
      const pane = index ? prevPane : originPane;
      if (!entry.position && (!anchor.height || aBottom <= pane.top || aTop >= pane.bottom)) {
        trimAt = index;
        break;
      }
      const width = bounds.width, height = bounds.height;
      const zoom = width / cardOffsetWidths[index] || 1;
      const right = pane.right + gap, left = pane.left - gap - width;
      const fitsRight = right + width <= vw - gap;
      stacked = index > 0 && !entry.position && !fitsRight && left < gap;
      const preferredX = entry.position?.x ?? (fitsRight ? right : left >= gap ? left : stacked ? pane.left : aLeft);
      const x = Math.max(gap, Math.min(preferredX, vw - gap - width));
      const y = Math.max(gap, Math.min(entry.position?.y ?? (stacked ? pane.top : aTop), vh - height - gap));
      const leftCss = Math.round(x / zoom), topCss = Math.round(y / zoom);
      const actualLeft = leftCss * zoom, actualTop = topCss * zoom;
      prevDx = actualLeft - bounds.left;
      prevDy = actualTop - bounds.top;
      prevPane = { left: actualLeft, right: actualLeft + width, top: actualTop, bottom: actualTop + height };
      writes.push({ card: entry.card, leftPx: leftCss + 'px', topPx: topCss + 'px' });
    }

    // WRITE PASS: mutate card coordinates without triggering mid-loop reflows.
    // Keep history mounted for Back without letting older cards intercept clicks.
    const firstVisible = writes.length - (stacked ? 1 : 2);
    for (let i = 0; i < writes.length; i++) {
      const { card, leftPx, topPx } = writes[i];
      card.toggleAttribute('inert', i < firstVisible);
      if (card.style.left !== leftPx) card.style.left = leftPx;
      if (card.style.top !== topPx) card.style.top = topPx;
    }
    if (trimAt >= 0) this.trim(trimAt, false);
  };

  refresh(): void {
    if (!this.trail.length) return;
    this.lastLiveRead = performance.now();
    let changed = false;
    let liveChanged = false;
    for (const [index, entry] of this.trail.entries()) {
      const source = this.inspectionSource!;
      const parentKey = index ? this.trail[index - 1].key : source.closest<HTMLElement>('[data-mechanic-source]')?.dataset.mechanicSource;
      const content = this.read(entry.key,source,parentKey);
      if (!content) { this.trim(index, false); break; }
      if (entry.live !== content.live) { entry.live = content.live; liveChanged = true; }
      entry.card.classList.toggle('tt-wide', !!content.wide);
      if (content.title && entry.title !== content.title) {
        const title = entry.card.querySelector('.tt-title')!;
        title.innerHTML = entry.title = content.title;
        entry.card.setAttribute('aria-label',title.textContent || 'Mechanic detail');
      }
      const html = tooltipHtml({...content,title:undefined});
      if (entry.html !== html) {
        const body = entry.card.lastElementChild!;
        const scroll = body.scrollTop;
        // Learned arts and related mechanics can be expanded independently.
        const expanded = [...body.querySelectorAll('.inspect-more[open]')]
          .map(el => el.querySelector<HTMLElement>('[data-inspect-topic]')?.dataset.inspectTopic);
        const active = entry.card.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.inspectTopic : undefined;
        body.innerHTML = html;
        for (const key of expanded) {
          if (key) body.querySelector(`[data-inspect-topic="${CSS.escape(key)}"]`)?.closest('details')?.setAttribute('open','');
        }
        body.scrollTop = scroll;
        if (active) entry.card.querySelector<HTMLElement>(`[data-inspect-topic="${CSS.escape(active)}"]`)?.focus({preventScroll:true});
        entry.html = html;
        changed = true;
      }
    }
    if (liveChanged) this.syncWatchers();
    if (changed) this.scheduleLayout();
  }
}
