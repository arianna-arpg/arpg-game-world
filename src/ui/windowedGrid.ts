/** A continuous, fixed-row grid with bounded DOM and keyed, focus-safe recycling.
 * Geometry is shared by layout, scrolling and keyboard navigation. No catalog or
 * game knowledge lives here; consumers supply their own cards and painters. */
export interface GridAnchor { key: string; offset: number }
export interface WindowedGridOptions<T extends { key: string }> {
  minWidth: number; rowHeight: number; gap: number; overscanRows: number;
  render(item: T): HTMLElement;
  signature(item: T): string;
  paint?(item: HTMLElement): void;
  selected(node: HTMLElement, selected: boolean, tabStop: boolean): void;
  scrolled?(top: number, anchor?: GridAnchor): void;
}
export interface WindowedGrid<T> {
  setItems(items: readonly T[], selected: string | null, position?: { top?: number; anchor?: GridAnchor }): void;
  select(key: string | null): void;
  focus(key?: string | null, reveal?: boolean): void;
  refresh(): void;
  snapshot(): { top: number; anchor?: GridAnchor };
  readonly columns: number;
  readonly pageStep: number;
  readonly firstVisible: number;
  dispose(): void;
}
export function mountWindowedGrid<T extends { key: string }>(viewport: HTMLElement, opts: WindowedGridOptions<T>): WindowedGrid<T> {
  const content = document.createElement('div');
  content.className = 'windowed-grid-content'; content.style.position = 'relative'; content.setAttribute('role', 'list');
  viewport.replaceChildren(content);
  viewport.tabIndex = 0;
  let items: readonly T[] = [], selected: string | null = null, currentTabStopKey: string | null = null, columns = 1, width = 0;
  let raf = 0, disposed = false, lastAnchor: GridAnchor | undefined;
  let positions = new Map<string, number>();
  let signatures = new WeakMap<T, string>();
  const mounted = new Map<string, { root: HTMLElement; card: HTMLElement; signature: string }>();
  const stride = opts.rowHeight + opts.gap;
  const firstVisible = (): number => Math.min(Math.max(0, items.length - 1), Math.floor(viewport.scrollTop / stride) * columns);
  const anchor = (): GridAnchor | undefined => {
    const first = firstVisible(), kept = lastAnchor ? positions.get(lastAnchor.key) : undefined;
    // A reflow can put the anchored entry in a later column of the top row.
    // Keep that identity until scrolling leaves the row, rather than adopting
    // its new first item and drifting upward on every column-count change.
    const index = kept !== undefined && Math.floor(kept / columns) === Math.floor(first / columns) ? kept : first;
    return items[index] ? { key: items[index].key, offset: viewport.scrollTop % stride } : undefined;
  };
  const height = (): void => { content.style.height = Math.max(0, Math.ceil(items.length / columns) * stride - opts.gap) + 'px'; };
  const restore = (a?: GridAnchor, top = viewport.scrollTop): void => {
    const index = a ? positions.get(a.key) : undefined;
    viewport.scrollTop = index === undefined ? top : Math.floor(index / columns) * stride + a!.offset;
  };
  const layout = (): boolean => {
    if (!viewport.getClientRects().length || viewport.clientWidth <= 0 || viewport.clientHeight <= 0) return false;
    const nextWidth = viewport.clientWidth;
    const nextColumns = Math.max(1, Math.floor((nextWidth + opts.gap) / (opts.minWidth + opts.gap)));
    if (nextColumns !== columns || nextWidth !== width) {
      const keep = lastAnchor ?? anchor(); width = nextWidth; columns = nextColumns; height(); restore(keep);
    }
    return true;
  };
  const render = (): void => {
    if (disposed || !layout()) return;
    const firstRow = Math.floor(viewport.scrollTop / stride);
    const start = Math.max(0, firstRow - opts.overscanRows) * columns;
    const end = Math.min(items.length, (Math.ceil((viewport.scrollTop + viewport.clientHeight) / stride) + opts.overscanRows) * columns);
    const indices = new Set<number>();
    for (let i = start; i < end; i++) indices.add(i);
    // Scrolling must not destroy native keyboard focus. At most one extra card
    // is retained outside the window; it is recycled after focus moves away.
    const activeEl = document.activeElement;
    const focusInsideContent = !!activeEl && activeEl !== document.body && content.contains(activeEl);
    if (focusInsideContent) {
      for (const [key, node] of mounted) if (node.root.contains(activeEl)) {
        const i = positions.get(key); if (i !== undefined) indices.add(i);
      }
    }
    const wanted = new Set([...indices].map(i => items[i].key));
    const lostFocus = focusInsideContent && [...mounted].some(([key, node]) => !wanted.has(key) && node.root.contains(activeEl));
    for (const [key, node] of mounted) if (!wanted.has(key)) {
      for (const c of node.root.querySelectorAll('canvas')) { c.width = 0; c.height = 0; }
      node.root.remove();
      mounted.delete(key);
    }
    const selectedIndex = selected ? positions.get(selected) : undefined;
    const tabIndex = selectedIndex !== undefined && indices.has(selectedIndex) ? selectedIndex : firstVisible();
    currentTabStopKey = items[tabIndex]?.key ?? null;
    const cardWidth = (width - (columns - 1) * opts.gap) / columns;
    let previous: HTMLElement | null = null;
    for (const i of [...indices].sort((a, b) => a - b)) {
      const item = items[i];
      let signature = signatures.get(item);
      if (signature === undefined) { signature = opts.signature(item); signatures.set(item, signature); }
      let node = mounted.get(item.key), fresh = false;
      if (!node) {
        const root = document.createElement('div'); root.className = 'windowed-grid-item'; root.style.cssText = 'position:absolute;left:0;top:0'; root.setAttribute('role', 'listitem');
        const card = opts.render(item); root.append(card); node = { root, card, signature }; mounted.set(item.key, node); fresh = true;
      } else if (node.signature !== signature) {
        const focus = focusInsideContent && node.card.contains(activeEl);
        for (const c of node.root.querySelectorAll('canvas')) { c.width = 0; c.height = 0; }
        node.card = opts.render(item); node.root.replaceChildren(node.card); node.signature = signature; fresh = true;
        if (focus) node.card.focus({ preventScroll: true });
      }
      const { root, card } = node;
      root.style.width = cardWidth + 'px'; root.style.height = opts.rowHeight + 'px';
      root.style.transform = `translate(${(i % columns) * (cardWidth + opts.gap)}px,${Math.floor(i / columns) * stride}px)`;
      root.setAttribute('aria-posinset', String(i + 1)); root.setAttribute('aria-setsize', String(items.length));
      const next: Element | null = previous ? previous.nextElementSibling : content.firstElementChild;
      if (next !== root) {
        const focus = focusInsideContent && card.contains(activeEl);
        content.insertBefore(root, next);
        if (focus) card.focus({ preventScroll: true });
      }
      previous = root; opts.selected(card, item.key === selected, i === tabIndex);
      if (fresh) opts.paint?.(root);
    }
    viewport.tabIndex = items.length ? -1 : 0;
    viewport.dataset.windowStart = String(start); viewport.dataset.windowEnd = String(end); viewport.dataset.total = String(items.length);
    lastAnchor = anchor(); opts.scrolled?.(viewport.scrollTop, lastAnchor);
    if (lostFocus) api.focus(null, false);
  };
  const schedule = (): void => { if (!raf && !disposed) raf = requestAnimationFrame(() => { raf = 0; render(); }); };
  const flush = (): void => { if (raf) cancelAnimationFrame(raf); raf = 0; render(); };
  viewport.addEventListener('scroll', schedule, { passive: true });
  viewport.addEventListener('focusout', schedule);
  const resize = new ResizeObserver(schedule); resize.observe(viewport);
  const api: WindowedGrid<T> = {
    setItems(next, key, position) {
      const keep = position?.anchor ?? (position ? undefined : anchor());
      const top = position?.top ?? viewport.scrollTop;
      if (!next.length || !viewport.getClientRects().length) {
        for (const node of mounted.values()) {
          for (const c of node.root.querySelectorAll('canvas')) { c.width = 0; c.height = 0; }
          node.root.remove();
        }
        mounted.clear(); currentTabStopKey = null;
      }
      items = next; selected = key; signatures = new WeakMap(); viewport.dataset.total = String(items.length); positions = new Map(items.map((e, i) => [e.key, i]));
      lastAnchor = keep; layout(); height(); restore(keep, top); flush();
    },
    select(key) {
      if (key === selected) return;
      const prevSelected = selected;
      const prevTabStop = currentTabStopKey;
      selected = key;
      if (raf || !mounted.size) return;
      const nextTabStop = (key && mounted.has(key)) ? key : (items[firstVisible()]?.key ?? null);
      currentTabStopKey = nextTabStop;
      const dirty = new Set<string>();
      if (prevSelected) dirty.add(prevSelected);
      if (prevTabStop) dirty.add(prevTabStop);
      if (key) dirty.add(key);
      if (nextTabStop) dirty.add(nextTabStop);
      for (const k of dirty) {
        const node = mounted.get(k);
        if (node) opts.selected(node.card, k === selected, k === nextTabStop);
      }
    },
    focus(key = selected, reveal = true) {
      if (!layout() || !items.length) { viewport.focus({ preventScroll: true }); return; }
      let index = key ? positions.get(key) : undefined;
      if (!reveal && (index === undefined || index < firstVisible() || index >= firstVisible() + api.pageStep)) index = firstVisible();
      index ??= firstVisible();
      let scrolled = false;
      if (reveal) {
        const top = Math.floor(index / columns) * stride, bottom = top + opts.rowHeight;
        if (opts.rowHeight > viewport.clientHeight || top < viewport.scrollTop) { viewport.scrollTop = top; scrolled = true; }
        else if (bottom > viewport.scrollTop + viewport.clientHeight) { viewport.scrollTop = bottom - viewport.clientHeight; scrolled = true; }
      }
      const targetKey = items[index].key;
      if (scrolled || raf || !mounted.has(targetKey)) flush();
      mounted.get(targetKey)?.card.focus({ preventScroll: true });
    },
    refresh: flush,
    snapshot: () => ({ top: viewport.scrollTop, anchor: anchor() }),
    get columns() { return columns; },
    get pageStep() { return Math.max(1, Math.floor(viewport.clientHeight / stride)) * columns; },
    get firstVisible() { return firstVisible(); },
    dispose() {
      disposed = true; if (raf) cancelAnimationFrame(raf); resize.disconnect();
      viewport.removeEventListener('scroll', schedule); viewport.removeEventListener('focusout', schedule);
      for (const node of mounted.values()) for (const c of node.root.querySelectorAll('canvas')) { c.width = 0; c.height = 0; }
      mounted.clear(); content.remove();
    },
  };
  return api;
}
