// ---------------------------------------------------------------------------
// TOOLTIP — one shared floating box, event-delegated.
//
// Bind a panel container ONCE; on hover over any descendant carrying a
// `data-tip`, the supplied getContent() builds the box from LIVE data. The box
// follows the cursor. Inspection seats a linked card beside its source.
// Delegation means it survives the panels' innerHTML re-renders for free.
//
// PROXIMITY MODE (opt-in per bind): for surfaces whose targets shrink toward
// pixels — the zoomed-out passive tree above all — the tooltip can anchor to
// the NEAREST matching element within a radius of the cursor instead of
// demanding a direct hit. It is STICKY: the current anchor only yields to a
// rival that is decisively closer (hysteresis), so the box never flickers
// between neighbours mid-glide. A direct hit always wins outright, so precise
// hovering at high zoom behaves exactly like every other panel. Works for the
// mouse and the pad pointer alike (both speak pointermove).
// ---------------------------------------------------------------------------

import { esc as hintEscape } from './dom';
import { nearestTreeTarget } from './treeProximity';
import { TooltipReadingIdle } from './tooltipReading';
import { replaceAbilityPanelHtml } from '../render/abilityArtwork';
import { clearTooltipInspection } from './inspectableTooltips';
import { holdInspectionKey, inspectionEnabled, inspectionGestureHeld, matchesItemInspectionKey, keyboardInspection, onInspectionChange, syncInspectHost } from './inspectionMode';
import { enableTooltipMove, type TooltipPosition } from './tooltipMove';

const TIP_TARGET = '[data-tip], [data-ui-hint]';
const SUPPORTS_SELECT_OPEN = typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('selector(select:open)');
const tooltipRoots = new WeakSet<HTMLElement>();
let activeTooltipOwner: object | null = null;
/** THE STANDING CARD's anchor + the bind's own hide, for the per-frame
 *  sweep below (a closure per bind; one card at a time by construction). */
let activeAnchor: HTMLElement | null = null;
let activeAnchorChain: HTMLElement[] = [];
let anchorRectDirty = true;
let anchorSweepObserver: MutationObserver | undefined;
let sweepResizeBound = false;

function markAnchorRectDirty(): void {
  anchorRectDirty = true;
}

function setActiveAnchor(el: HTMLElement | null, hideFn: (() => void) | null): void {
  activeAnchor = el;
  activeHide = hideFn;
  anchorSweepObserver?.disconnect();
  activeAnchorChain.length = 0;
  if (!el) {
    anchorRectDirty = false;
    return;
  }
  anchorRectDirty = true;
  if (!sweepResizeBound && typeof window !== 'undefined') {
    sweepResizeBound = true;
    window.addEventListener('resize', markAnchorRectDirty, { passive: true });
  }
  if (!anchorSweepObserver && typeof MutationObserver !== 'undefined') {
    anchorSweepObserver = new MutationObserver(markAnchorRectDirty);
  }
  let p: HTMLElement | null = el;
  while (p) {
    activeAnchorChain.push(p);
    anchorSweepObserver?.observe(p, { attributes: true, attributeFilter: ['class', 'style', 'hidden', 'open'] });
    p = p.parentElement;
  }
}

function isOpenSelectHint(anchor: HTMLElement): boolean {
  return SUPPORTS_SELECT_OPEN && anchor instanceof HTMLSelectElement && anchor.hasAttribute('data-ui-hint')
    && anchor.matches(':open');
}
export const tooltipSource = (): HTMLElement | null => activeAnchor;
let activeHide: (() => void) | null = null;
let updateActiveMode: (() => void) | undefined;
let placeMovedCard: (() => void) | undefined;
let invalidateTipCache: (() => void) | undefined;
let movedCard: TooltipPosition | undefined;
let lastTipLeft = NaN, lastTipTop = NaN;

function setTipPosition(tip: HTMLElement, left: number, top: number): void {
  const rx = Math.round(left);
  const ry = Math.round(top);
  if (rx === lastTipLeft && ry === lastTipTop) return;
  lastTipLeft = rx;
  lastTipTop = ry;
  tip.style.transform = `translate3d(${rx}px, ${ry}px, 0) scale(var(--ui-scale, 1))`;
}
let lastTipHtml = '';
let tipAutoScrollRaf = 0;
let tipAutoScrollDist = 0;
let lastAutoTop = NaN;
let scrollingTip: HTMLElement | undefined;
const scrollObservedTips = new WeakSet<HTMLElement>();
function pauseDomScroll(): void {
  cancelAnimationFrame(tipAutoScrollRaf);
  tipAutoScrollRaf = 0;
}

const reading = new TooltipReadingIdle(() => {
  const tip = scrollingTip;
  if (!tip || document.hidden) return;
  const dist = tipAutoScrollDist;
  const travel = Math.max(TIP_CFG.hudScrollMinTravelMs, dist / TIP_CFG.hudScrollPxPerSec * 1000);
  const bottom = TIP_CFG.hudScrollBottomMs;
  const rewind = TIP_CFG.hudScrollFadeMs;
  const top = TIP_CFG.hudScrollTopMs;
  const cycle = travel + bottom + rewind + top;
  const start = performance.now() - Math.min(1, tip.scrollTop / dist) * travel;
  const tick = (now: number): void => {
    const t = (now - start) % cycle;
    lastAutoTop = t <= travel ? dist * t / travel : t <= travel + bottom ? dist
      : t < travel + bottom + rewind ? dist * (1 - (t - travel - bottom) / rewind) : 0;
    tip.scrollTop = lastAutoTop;
    tipAutoScrollRaf = requestAnimationFrame(tick);
  };
  tipAutoScrollRaf = requestAnimationFrame(tick);
}, pauseDomScroll);

function stopTipAutoScroll(tip: HTMLElement | null, resetTop = true): void {
  reading.stop();
  pauseDomScroll();
  scrollingTip = undefined;
  lastAutoTop = NaN;
  tipAutoScrollDist = 0;
  tip?.removeAttribute('data-auto-overflow');
  if (resetTop && tip) tip.scrollTop = 0;
}

function syncTipAutoScroll(tip: HTMLElement, precomputedDist?: number): void {
  if (document.hidden || heldCard || tip.contains(document.activeElement) || tip.matches('.hidden,.tt-beside-picker,[data-inspect-drag]') ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    stopTipAutoScroll(tip, false);
    return;
  }
  const dist = precomputedDist ?? (tip.scrollHeight - tip.clientHeight);
  if (dist < 2) { stopTipAutoScroll(tip); return; }
  if (scrollingTip === tip && tipAutoScrollDist === dist) return;
  reading.activity();
  scrollingTip = tip;
  tipAutoScrollDist = dist;
  tip.dataset.autoOverflow = 'true';
  reading.start();
}
onInspectionChange(() => updateActiveMode?.());
let heldCard = false;
let leaveTimer = 0;
const installedCards = new WeakSet<HTMLElement>();
const cancelLeave = (): void => { window.clearTimeout(leaveTimer); };
function leaveCard(tip: HTMLElement): void {
  cancelLeave();
  if (heldCard || tip.hasAttribute('data-inspect-drag')) return;
  leaveTimer = window.setTimeout(() => {
    // Pointer crossing may expire while a keyboard reader is still inside.
    // Actual focus owns the card regardless of Chromium's focus-ring heuristic.
    if (!heldCard && !tip.contains(document.activeElement) && !tip.matches(':hover') &&
        !activeAnchor?.matches(':hover,:focus-visible')) activeHide?.();
  }, TIP_CFG.crossingMs);
}
export function holdInteractiveTooltip(): () => void {
  cancelLeave();
  heldCard = true;
  stopTipAutoScroll(document.getElementById('tooltip'), false);
  return () => {
    heldCard = false;
    const tip = document.getElementById('tooltip');
    updateActiveMode?.();
    if (tip && !tip.classList.contains('hidden')) { syncTipAutoScroll(tip); leaveCard(tip); }
  };
}

function enableCardInteraction(tip: HTMLElement): void {
  if (installedCards.has(tip)) return;
  installedCards.add(tip);
  tip.tabIndex = -1;
  enableTooltipMove(tip,position => { movedCard = position; (placeMovedCard ?? updateActiveMode)?.(); },
    () => tip.classList.contains('tt-interactive') && !tip.classList.contains('hidden'));
  const reflow = () => {
    if (!tip.classList.contains('tt-interactive')) return;
    invalidateTipCache?.();
    placeMovedCard?.();
  };
  window.addEventListener('resize',reflow);
  tip.addEventListener('toggle',reflow,true);
  tip.addEventListener('pointerenter',cancelLeave);
  tip.addEventListener('pointerleave',() => leaveCard(tip));
  tip.addEventListener('wheel', () => reading.activity(), { passive:true });
  tip.addEventListener('focusin',() => stopTipAutoScroll(tip, false));
  tip.addEventListener('focusout',() => {
    queueMicrotask(() => { if (activeAnchor) syncTipAutoScroll(tip); });
    leaveCard(tip);
  });
  tip.addEventListener('keydown',event => {
    if (event.key === 'Tab') {
      event.stopPropagation();
      if (!tip.contains(document.activeElement)) return;
      const items = [...tip.querySelectorAll<HTMLElement>(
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
      return;
    }
    if (event.key !== 'Escape' || heldCard) return;
    event.preventDefault(); event.stopPropagation();
    activeAnchor?.focus({preventScroll:true});
    activeHide?.();
  });
}
function focusItemDetails(event: KeyboardEvent): void {
  const selector = '#tooltip:not(.hidden) [data-inspect-topic]';
  if (!document.querySelector(selector)) return;
  holdInspectionKey(event);
  event.preventDefault(); event.stopPropagation();
  keyboardInspection(true);
  document.querySelector<HTMLButtonElement>(selector)?.focus({preventScroll:true});
}
let tooltipDetail: () => 'compact' | 'full' = () => 'compact';

/** THE STALE CARD (2026-09-11, her report: "Step away" outlived the glyph it
 *  hinted). Once per frame (panels' folioSync): a card whose anchor left the
 *  page or the screen — torn out by a re-render, hidden by the very click it
 *  explained, closed by a key while the cursor rested on it — comes down.
 *  Cheap: one rect read while a card stands, nothing otherwise. */
export function tooltipSweep(): void {
  const anchor = activeAnchor;
  if (!anchor) return;
  if (!anchor.isConnected || anchor.hidden || isOpenSelectHint(anchor)) {
    activeHide?.();
    return;
  }
  for (let i = 0; i < activeAnchorChain.length; i++) {
    const p = activeAnchorChain[i];
    if (!p.isConnected || p.hidden || p.classList.contains('hidden') || p.classList.contains('folio-shelved')) {
      activeHide?.();
      return;
    }
  }
  if (anchorRectDirty) {
    anchorRectDirty = false;
    if (anchor.getClientRects().length === 0) {
      activeHide?.();
    }
  }
}
/** Read the preference only when a new card opens, so a displayed card stays steady. */
export function configureTooltipDetail(read: typeof tooltipDetail): void { tooltipDetail = read; }

const HINT_SKIP_CLASSES = [
  'tree-viewport', 'dnd-ghost', 'bag-landing', 'rune-field', 'rune-field-mote',
  'inv-frame-chrome', 'inv-heading-ornament', 'inv-ribbon-inset',
];
function shouldSkipHintScan(el: Element): boolean {
  if (el.id === 'hotbar-tooltip' || el.id === 'tooltip' || el.classList.contains('inspection-tooltip')) return true;
  for (let i = 0; i < HINT_SKIP_CLASSES.length; i++) {
    if (el.classList.contains(HINT_SKIP_CLASSES[i])) return true;
  }
  return false;
}

/** Native control hints use the same card as rich tips, including on a pad. */
export function installTooltipHints(root: HTMLElement = document.body): void {
  let converted = false;
  const convert = (el: Element): void => {
    const title = el.getAttribute('title');
    if (title === null) return;
    if (title) {
      el.setAttribute('data-ui-hint', title);
      if (el.matches('button, input, select') && !el.hasAttribute('aria-label')) el.setAttribute('aria-label', title);
    } else el.removeAttribute('data-ui-hint');
    el.removeAttribute('title');
    converted = true;
  };
  const scanWithoutSvg = (el: Element): void => {
    if (el instanceof SVGElement || shouldSkipHintScan(el)) return;
    convert(el);
    for (const child of el.children) {
      if (!(child instanceof SVGElement) && !shouldSkipHintScan(child)) scanWithoutSvg(child);
    }
  };
  const scan = (el: Element): void => {
    if (el instanceof SVGElement || shouldSkipHintScan(el)) return;
    if (el.id === 'passive-tree' || el.id === 'world-map' || el.classList.contains('map-body') || el.classList.contains('skill-tree')) {
      scanWithoutSvg(el);
      return;
    }
    convert(el);
    el.querySelectorAll('[title]').forEach(convert);
  };
  scan(root);
  const observer = new MutationObserver(records => {
    converted = false;
    for (const r of records) {
      if (r.target instanceof SVGElement) continue;
      if (r.type === 'attributes') {
        if (r.target instanceof HTMLElement && !(r.target instanceof SVGElement) && !shouldSkipHintScan(r.target)) convert(r.target);
      } else {
        for (const n of r.addedNodes) if (n instanceof HTMLElement && !(n instanceof SVGElement)) scan(n);
      }
    }
    if (converted) observer.takeRecords();
  });
  observer.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['title'] });
  bindTooltips(root, () => null);
  root.addEventListener('keydown',event => {
    if (heldCard || !activeAnchor?.matches(':hover')) return;
    if ((event.target as Element).closest('input,select,textarea,#tooltip,.inspection-tooltip,[data-tip="item"]')) return;
    const isTabInspect = event.key === 'Tab' && !event.shiftKey && inspectionEnabled();
    // A held modifier expands a mouse hover until release. Tab enters its links;
    // an explicit letter binding or a keyboard-focused tile can enter directly.
    const isItemInspect = activeAnchor.dataset.tip === 'item' && matchesItemInspectionKey(event)
      && !['Alt','Shift','Control','Meta'].includes(event.key);
    if (!isTabInspect && !isItemInspect) return;
    focusItemDetails(event);
  });
}

export interface TooltipContent {
  /** Re-read a pinned detail while its character's build can change. */
  live?: boolean;
  title?: string;
  description: string;
  meta?: string;
  /** WIDE content (opt-in per card): walls of text — the Vault's unlock
   *  stories — read badly in the narrow box; this widens it (CSS .tt-wide)
   *  for exactly this content and resets on the next card. */
  wide?: boolean;
}

export function tooltipHtml(content: TooltipContent): string {
  return (content.title ? `<div class="tt-title">${content.title}</div>` : '')
    + `<div class="tt-desc">${content.description}</div>`
    + (content.meta ? `<div class="tt-meta">${content.meta}</div>` : '');
}

/** Shared tooltip tunables — one home, no magic numbers at call sites. */
export const TIP_CFG = {
  /** Cursor→box gap when placing (px). */
  pad: 14,
  /** Keep anchored cards inside the usable viewport, in screen pixels. */
  edge: 4,
  /** HOVER INTENT: the standard "after a moment" reveal — binds that opt in
   *  (TooltipOpts.delayMs) keep the box DOWN until the cursor has settled on
   *  one anchor this long, so compact card walls (the Vault) stay quiet under
   *  a passing cursor and speak only to actual interest. */
  intentMs: 400,
  /** Continuous hover on the same gameplay HUD target. */
  hudIntentMs: 1000,
  /** Bounded layout height (px before --ui-scale) so dense hotbar cards stay compact and auto-scroll. */
  hudMaxHeightPx: 280,
  /** Initial pause at the top of an overflowing hotbar tooltip before downward scroll begins. */
  hudScrollTopMs: 2200,
  /** Pause at the bottom of an overflowing hotbar tooltip before looping back to the top. */
  hudScrollBottomMs: 2200,
  /** Soft fade transition when looping an overflowing hotbar tooltip back to the top. */
  hudScrollFadeMs: 360,
  /** Extra upward travel (layout px) so the last line clears the bottom feather mask during the bottom hold. */
  hudScrollTailPx: 10,
  /** Minimum downward travel duration so small overflows still glide gently. */
  hudScrollMinTravelMs: 2400,
  /** Steady downward reading speed for overflowing hotbar tooltips (layout px/sec). */
  hudScrollPxPerSec: 24,
  /** Refresh a visible skill preview as temporary effects change. */
  liveRefreshMs: 500,
  crossingMs: 240,
};

export interface TooltipProximity {
  /** Which descendants compete for the nearest-anchor pick. */
  selector: string;
  /** Max distance (px) from cursor to an element's center to anchor it. */
  radiusPx: number;
  /** Stickiness: the held anchor's distance is discounted by this fraction
   *  when rivals bid, so a challenger must be CLEARLY closer to steal the
   *  box (0 = free-for-all, 0.35 = needs ~35% closer). */
  hysteresis?: number;
  /** Re-scan cadence (ms) — proximity sweeps rects, so don't do it per event. */
  intervalMs?: number;
  suspended?: () => boolean;
}

/** THE ANCHOR MARK: the element the box currently speaks for wears this
 *  class while it does (removed on hide / re-anchor; a re-render's torn-out
 *  anchor takes the class with it). Surfaces style it as the "this is what
 *  you are pointing at" read — the passive tree and the skill-tree pane
 *  ring their anchored node with it, which also gives the PAD POINTER's
 *  synthetic hover a visible target (CSS :hover never fires for it) — and
 *  THE REACH (panels.ts reachNode) resolves a click on empty ground to it. */
export const TIP_ANCHOR_CLASS = 'tt-anchor';

export interface TooltipOpts {
  /** Observe the resolved anchor, including proximity and controller hover. */
  onAnchor?: (anchor: HTMLElement | null) => void;
  /** Align with the hovered option, keeping the whole picker clear when space permits. */
  placement?: 'besidePicker';
  proximity?: TooltipProximity;
  /** This surface offers a full-detail card. Choose compact/full at reveal
   *  from the saved preference; elapsed hover time never changes the card. */
  extend?: boolean;
  /** HOVER INTENT (opt-in per bind): the box only appears after the cursor
   *  has RESTED on an anchor this long (ms — pass TIP_CFG.intentMs for the
   *  house cadence). Moving to another anchor re-arms the clock; leaving
   *  cancels it. Absent/0 = immediate, exactly as every panel behaves today.
   *  Once shown, following and re-placing are undelayed. */
  delayMs?: number;
}

/** Use screen pixels throughout, including the tooltip's scaled dimensions. */
function placeBesidePicker(tip: HTMLElement, row: DOMRect, picker: DOMRect): { width: number; height: number } {
  const { pad, edge } = TIP_CFG;
  const width = window.innerWidth, height = window.innerHeight;
  const clamp = (value: number, limit: number): number => Math.max(edge, Math.min(value, limit - edge));
  const card = tip.getBoundingClientRect();
  const scrollH = tip.scrollHeight, offsetH = tip.offsetHeight, clientH = tip.clientHeight;
  const wasClipped = scrollH > clientH;
  const right = picker.right + pad, left = picker.left - pad - card.width;
  const fitsRight = right + card.width <= width - edge;
  let x: number, y: number, finalHeight: number;
  if (fitsRight || left >= edge) {
    const space = height - 2 * edge;
    const spacePx = `${space}px`;
    if (tip.style.getPropertyValue('--tt-space') !== spacePx) {
      tip.style.setProperty('--tt-space', spacePx);
      finalHeight = card.height > space || wasClipped ? tip.getBoundingClientRect().height : card.height;
    } else {
      finalHeight = card.height;
    }
    x = fitsRight ? right : left;
    y = row.top;
  } else {
    const below = Math.max(0, height - edge - picker.bottom - pad);
    const above = Math.max(0, picker.top - pad - edge);
    // Prefer a full card below. For a longer description use the larger
    // clear area, where the player can scroll the text over the hovered row.
    const fullCardHeight = offsetH > 0 ? card.height * (scrollH + offsetH - clientH) / offsetH : card.height;
    const useBelow = below >= fullCardHeight || (above < fullCardHeight && below >= above);
    const space = useBelow ? below : above;
    const spacePx = `${space}px`;
    if (tip.style.getPropertyValue('--tt-space') !== spacePx) {
      tip.style.setProperty('--tt-space', spacePx);
      finalHeight = card.height > space || wasClipped ? tip.getBoundingClientRect().height : card.height;
    } else {
      finalHeight = card.height;
    }
    x = row.left;
    y = useBelow ? picker.bottom + pad : picker.top - pad - finalHeight;
  }
  const nextLeft = clamp(x, width - card.width);
  const nextTop = clamp(y, height - finalHeight);
  setTipPosition(tip, nextLeft, nextTop);
  return { width: card.width, height: finalHeight };
}

export function bindTooltips(
  container: HTMLElement,
  getContent: (el: HTMLElement, extended?: boolean) => TooltipContent | null,
  opts?: TooltipOpts,
): void {
  const tip = document.getElementById('tooltip')!;
  if (!scrollObservedTips.has(tip)) {
    scrollObservedTips.add(tip);
    let px = NaN, py = NaN;
    tip.addEventListener('scroll', () => {
      if (scrollingTip === tip && !(Math.abs(tip.scrollTop - lastAutoTop) <= 1)) reading.activity();
    }, {passive:true});
    document.addEventListener('pointermove', e => {
      if (e.clientX === px && e.clientY === py) return;
      px = e.clientX; py = e.clientY;
      reading.activity();
    }, { passive: true, capture: true });
    let roSyncRaf = 0;
    const sync = () => { if (activeAnchor) syncTipAutoScroll(tip); };
    const scheduleRoSync = () => {
      invalidateTipCache?.();
      if (roSyncRaf) return;
      roSyncRaf = requestAnimationFrame(() => { roSyncRaf = 0; sync(); });
    };
    document.addEventListener('visibilitychange', sync);
    new ResizeObserver(scheduleRoSync).observe(tip);
    window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', sync);
  }
  const owner = {};
  tooltipRoots.add(container);
  const ownsEvent = (e: Event): boolean => {
    let n: Node | null = e.target as Node | null;
    while (n) {
      if (n instanceof HTMLElement && tooltipRoots.has(n)) return n === container;
      n = n.parentElement ?? n.parentNode;
    }
    return false;
  };
  let cur: HTMLElement | null = null;
  let lastTipContent: TooltipContent | null = null;
  let pointerOnAnchor = false;
  let placedAnchor: HTMLElement | null = null;
  let placedInteractive = false;
  let cachedTipW = 0, cachedTipH = 0;
  let normalTipW = 0, normalTipH = 0;
  let interactiveTipW = 0, interactiveTipH = 0;
  /** Last cursor point for delayed initial reveals. */
  let lastPt = { clientX: 0, clientY: 0 };

  const recordTipDims = (w: number, h: number): void => {
    cachedTipW = w;
    cachedTipH = h;
    if (tip.classList.contains('tt-interactive')) {
      interactiveTipW = w;
      interactiveTipH = h;
    } else {
      normalTipW = w;
      normalTipH = h;
    }
  };

  let autoScrollPending = false;
  const finishPlaceAutoScroll = (dist?: number): void => {
    if (!autoScrollPending) return;
    autoScrollPending = false;
    syncTipAutoScroll(tip, dist);
  };

  const place = (e: { clientX: number; clientY: number }): void => {
    lastPt = { clientX: e.clientX, clientY: e.clientY };
    if (activeTooltipOwner !== owner) return;
    if (movedCard && tip.classList.contains('tt-interactive')) {
      placedAnchor = null;
      placedInteractive = false;
      let dist: number | undefined;
      if (!cachedTipW || !cachedTipH) {
        const r = tip.getBoundingClientRect();
        if (autoScrollPending) dist = tip.scrollHeight - tip.clientHeight;
        recordTipDims(r.width, r.height);
      }
      const edge = TIP_CFG.edge;
      const left = Math.round(Math.max(edge, Math.min(movedCard.x, innerWidth - edge - cachedTipW)));
      const top = Math.round(Math.max(edge, Math.min(movedCard.y, innerHeight - edge - cachedTipH)));
      setTipPosition(tip, left, top);
      finishPlaceAutoScroll(dist);
      return;
    }
    if (opts?.placement === 'besidePicker' && cur) {
      if (activeTooltipOwner === owner && placedAnchor !== cur) {
        placedAnchor = cur;
        placedInteractive = false;
        const rowRect = cur.getBoundingClientRect();
        const pickerRect = container.getBoundingClientRect();
        const dims = placeBesidePicker(tip, rowRect, pickerRect);
        cachedTipW = dims.width;
        cachedTipH = dims.height;
      }
      finishPlaceAutoScroll(0);
      return;
    }
    if (cur && tip.classList.contains('tt-interactive')) {
      if (placedAnchor === cur && placedInteractive) { finishPlaceAutoScroll(); return; }
      placedAnchor = cur;
      placedInteractive = true;
      const row = cur.getBoundingClientRect();
      let dist: number | undefined;
      if (!cachedTipW || !cachedTipH) {
        const r = tip.getBoundingClientRect();
        if (autoScrollPending) dist = tip.scrollHeight - tip.clientHeight;
        recordTipDims(r.width, r.height);
      }
      const edge = TIP_CFG.edge;
      const maxLeft = Math.max(edge, innerWidth - cachedTipW - edge);
      const maxTop = Math.max(edge, innerHeight - cachedTipH - edge);
      let left: number, top: number;
      if (row.right + cachedTipW <= innerWidth - edge) {
        left = Math.max(edge, Math.min(row.right, maxLeft));
        top = Math.max(edge, Math.min(row.top, maxTop));
      } else if (row.left - cachedTipW >= edge) {
        left = Math.max(edge, Math.min(row.left - cachedTipW, maxLeft));
        top = Math.max(edge, Math.min(row.top, maxTop));
      } else if (row.bottom + edge + cachedTipH <= innerHeight - edge) {
        left = Math.max(edge, Math.min(row.left, maxLeft));
        top = row.bottom + edge;
      } else if (row.top - edge - cachedTipH >= edge) {
        left = Math.max(edge, Math.min(row.left, maxLeft));
        top = row.top - edge - cachedTipH;
      } else {
        left = Math.max(edge, Math.min(row.left - cachedTipW, maxLeft));
        top = Math.max(edge, Math.min(row.top, maxTop));
      }
      setTipPosition(tip, left, top);
      finishPlaceAutoScroll(dist);
      return;
    }
    placedAnchor = null;
    placedInteractive = false;
    const pad = TIP_CFG.pad, vw = window.innerWidth, vh = window.innerHeight;
    let dist: number | undefined;
    if (!cachedTipW || !cachedTipH) {
      const r = tip.getBoundingClientRect();
      if (autoScrollPending) dist = tip.scrollHeight - tip.clientHeight;
      recordTipDims(r.width, r.height);
    }
    let x = e.clientX + pad, y = e.clientY + pad;
    if (x + cachedTipW > vw) x = e.clientX - cachedTipW - pad;
    if (y + cachedTipH > vh) y = vh - cachedTipH - 6;
    const maxLeft = Math.max(4, Math.floor(vw - cachedTipW - 4));
    const maxTop = Math.max(4, Math.floor(vh - cachedTipH - 6));
    const left = Math.max(4, Math.min(x, maxLeft)), top = Math.max(4, Math.min(y, maxTop));
    setTipPosition(tip, left, top);
    finishPlaceAutoScroll(dist);
  };

  const render = (el: HTMLElement, c: TooltipContent): void => {
    lastTipContent = c;
    const html = tooltipHtml(c);
    // A directly inspectable sheet row already supplies the Alt target.
    const linkedSource = (el.dataset.tip === 'attr' || el.dataset.tip === 'stat') && !!el.querySelector('[data-inspect-topic]');
    const inspectable = el.dataset.tip === 'item' || html.includes('data-inspect-topic=');
    const interactive = inspectable && inspectionEnabled();
    movedCard = undefined;
    placedAnchor = null;
    placedInteractive = false;
    cachedTipW = 0;
    cachedTipH = 0;
    normalTipW = 0;
    normalTipH = 0;
    interactiveTipW = 0;
    interactiveTipH = 0;
    lastTipLeft = NaN;
    lastTipTop = NaN;
    if (html !== lastTipHtml || !tip.firstChild) {
      lastTipHtml = html;
      const existingShowcase = html.includes('data-skill-showcase=')
        ? tip.querySelector<HTMLElement>('.skill-showcase[data-skill-showcase]')
        : null;
      if (html.includes('data-ability-key=')) replaceAbilityPanelHtml(tip, html);
      else tip.innerHTML = html;
      if (existingShowcase) {
        const incoming = tip.querySelector<HTMLElement>('.skill-showcase[data-skill-showcase]');
        if (incoming && incoming !== existingShowcase) {
          existingShowcase.className = incoming.className;
          const styleAttr = incoming.getAttribute('style');
          if (styleAttr !== null) existingShowcase.setAttribute('style', styleAttr);
          else existingShowcase.removeAttribute('style');
          for (const attr of ['data-skill-showcase', 'data-showcase-level', 'data-showcase-supports']) {
            const val = incoming.getAttribute(attr);
            if (val !== null) existingShowcase.setAttribute(attr, val);
            else existingShowcase.removeAttribute(attr);
          }
          incoming.replaceWith(existingShowcase);
        }
      }
    }
    const hasRolls = html.includes('tt-roll-range') && !!tip.querySelector('.tt-roll-range');
    tip.toggleAttribute('data-show-rolls', hasRolls && inspectionGestureHeld());
    syncInspectHost(tip);
    tip.classList.toggle('tt-linked-source', linkedSource);
    tip.classList.toggle('tt-inspectable', inspectable);
    tip.classList.toggle('tt-interactive', interactive);
    tip.classList.toggle('tt-has-alt-detail', html.includes('tt-alt-detail'));
    if (inspectable) enableCardInteraction(tip);
    // Toggled per card, so a wide wall never leaves the next panel's compact
    // card rattling around an oversized box.
    tip.classList.toggle('tt-wide', !!c.wide);
    const besidePicker = opts?.placement === 'besidePicker';
    tip.classList.toggle('tt-beside-picker', besidePicker);
    if (besidePicker) tip.style.setProperty('--tt-space', `${window.innerHeight - 2 * TIP_CFG.edge}px`);
    else tip.style.removeProperty('--tt-space');
    tip.classList.remove('hidden');
    autoScrollPending = true;
    activeTooltipOwner = owner;
    invalidateTipCache = () => {
      cachedTipW = 0; cachedTipH = 0;
      normalTipW = 0; normalTipH = 0;
      interactiveTipW = 0; interactiveTipH = 0;
    };
    placeMovedCard = () => {
      placedAnchor = null;
      placedInteractive = false;
      place(lastPt);
    };
    updateActiveMode = () => {
      syncInspectHost(tip);
      // Roll windows follow the held input even while a reader keeps these links mounted.
      const showRolls = hasRolls && inspectionGestureHeld();
      const rollsChanged = tip.hasAttribute('data-show-rolls') !== showRolls;
      if (rollsChanged) {
        tip.toggleAttribute('data-show-rolls', showRolls);
        invalidateTipCache?.();
      }
      if (!heldCard && !tip.contains(document.activeElement) && el.isConnected && !el.dataset.uiHint) {
        if (!inspectionEnabled() && !pointerOnAnchor && !el.matches(':hover,:focus-visible')) {
          hide();
          return;
        }
        const extended = !!opts?.extend && (tooltipDetail() === 'full' || inspectionGestureHeld());
        const nextContent = getContent(el, extended);
        if (!nextContent) {
          hide();
          return;
        }
        if (nextContent !== lastTipContent) {
          const nextHtml = tooltipHtml(nextContent);
          if (nextHtml !== lastTipHtml) {
            const savedMoved = movedCard;
            render(el, nextContent);
            movedCard = savedMoved;
            place(lastPt);
            return;
          }
          lastTipContent = nextContent;
        }
      }
      if (!inspectable) return;
      const wasInteractive = tip.classList.contains('tt-interactive');
      // An open child keeps its source mounted until the trail closes.
      const nextInteractive = inspectionEnabled() || heldCard;
      if (!nextInteractive) movedCard = undefined;
      tip.classList.toggle('tt-interactive', nextInteractive);
      cancelLeave();
      if (!nextInteractive && (!el.isConnected || (!pointerOnAnchor && !el.matches(':hover,:focus-visible')))) { hide(); return; }
      if (nextInteractive === wasInteractive && !movedCard && !rollsChanged) return;
      syncTipAutoScroll(tip);
      placedAnchor = null;
      placedInteractive = false;
      const knownW = nextInteractive ? interactiveTipW : normalTipW;
      const knownH = nextInteractive ? interactiveTipH : normalTipH;
      if (knownW > 0 && knownH > 0) {
        cachedTipW = knownW;
        cachedTipH = knownH;
      } else {
        const bounds = tip.getBoundingClientRect();
        recordTipDims(bounds.width, bounds.height);
      }
      place(lastPt);
    };
  };

  // ---- HOVER INTENT (opts.delayMs): the not-yet-shown anchor + its clock ---
  let pendingEl: HTMLElement | null = null;
  let intentTimer: number | null = null;
  const disarmIntent = (): void => {
    if (intentTimer !== null) { window.clearTimeout(intentTimer); intentTimer = null; }
    pendingEl = null;
  };

  const hide = (): void => {
    cancelLeave();
    disarmIntent();
    pointerOnAnchor = false;
    if (!cur) return;
    cur.classList.remove(TIP_ANCHOR_CLASS);
    if (activeAnchor === cur) setActiveAnchor(null, null);
    cur = null;
    lastTipContent = null;
    placedAnchor = null;
    placedInteractive = false;
    opts?.onAnchor?.(null);
    if (activeTooltipOwner === owner) {
      stopTipAutoScroll(tip);
      tip.classList.add('hidden');
      if (tip.querySelector('.skill-showcase')) {
        tip.replaceChildren();
        lastTipHtml = '';
      }
      activeTooltipOwner = null;
      updateActiveMode = undefined;
      placeMovedCard = undefined;
      invalidateTipCache = undefined;
      movedCard = undefined;
      clearTooltipInspection();
      keyboardInspection(false);
    }
  };

  /** Actually raise the box on an anchor (the pre-intent show). */
  const reveal = (el: HTMLElement, e: { clientX: number; clientY: number }): void => {
    cancelLeave();
    if (heldCard && (activeTooltipOwner !== owner || cur !== el)) return;
    if (isOpenSelectHint(el)) { hide(); return; }
    if (el !== cur || activeTooltipOwner !== owner) {
      const extended = !!opts?.extend && (tooltipDetail() === 'full' || inspectionGestureHeld());
      const hint = el.dataset.uiHint;
      const c = el.dataset.tip ? getContent(el, extended)
        : hint ? { description: hintEscape(hint).replace(/\n/g, '<br>') } : getContent(el, extended);
      if (!c) { hide(); return; }
      if (activeTooltipOwner && activeTooltipOwner !== owner) activeHide?.();
      const prevAnchor = cur;
      const anchorChanged = prevAnchor !== el;
      cur = el;
      stopTipAutoScroll(tip);
      setActiveAnchor(el, hide);
      render(el, c);
      // Measure & place `#tooltip` BEFORE mutating `.tt-anchor` / `.route-neighbor`
      // inside the 55,000-element `#tree-svg` so `getBoundingClientRect` never triggers
      // a forced synchronous SVG style & layout pass!
      place(e);
      if (anchorChanged) {
        prevAnchor?.classList.remove(TIP_ANCHOR_CLASS);
        el.classList.add(TIP_ANCHOR_CLASS);
        opts?.onAnchor?.(el);
      }
      return;
    }
    place(e);
  };

  const show = (el: HTMLElement, e: { clientX: number; clientY: number }): void => {
    // While the drag fabric carries a payload (body.dnd-active — its public
    // in-flight signal), the hover card stays DOWN: the ghost chip and the
    // target marks own the pointer's attention, and a card popping over the
    // drop path mid-carry is pure noise. No import — the class IS the seam.
    if (document.body.classList.contains('dnd-active')) { hide(); return; }
    if (heldCard || tip.contains(el) || el.closest('.inspection-tooltip')) return;
    cancelLeave();
    lastPt = { clientX: e.clientX, clientY: e.clientY };
    // HOVER INTENT: with a delay bound, a NEW anchor only arms the dwell
    // clock — the box rises when the cursor has settled, never for a
    // drive-by. An anchor already showing keeps following undelayed.
    const delay = opts?.delayMs ?? 0;
    if (delay <= 0 || el === cur) {
      pointerOnAnchor = true;
      reveal(el, e);
      return;
    }
    if (pendingEl === el) return; // clock already running on this anchor
    disarmIntent();
    pendingEl = el;
    intentTimer = window.setTimeout(() => {
      intentTimer = null;
      const settled = pendingEl;
      pendingEl = null;
      // Torn out by a re-render, or a drag started mid-dwell? Stay down.
      if (!settled || !settled.isConnected) return;
      if (document.body.classList.contains('dnd-active')) return;
      pointerOnAnchor = true;
      reveal(settled, lastPt);
    }, delay);
  };

  // A HINT card (a translated native title — the close glyph's "Step away")
  // comes down on the click it explained, as a native tooltip would: the
  // click usually takes its button off the screen, and no mouseout ever
  // fires for a hidden node. Rich data-tip cards keep standing through a
  // click — a bag tile's card should survive the level-up press inside it.
  container.addEventListener('click', (e) => {
    if (!cur || !ownsEvent(e)) return;
    if (cur.dataset.uiHint !== undefined && cur.contains(e.target as Node)) hide();
  });

  container.addEventListener('wheel', e => {
    if (!e.deltaY || e.ctrlKey || e.metaKey || e.defaultPrevented || !cur || activeTooltipOwner !== owner
      || !ownsEvent(e) || (!cur.contains(e.target as Node) && !opts?.proximity)) return;
    if (tip.scrollHeight - tip.clientHeight < 2 || e.target instanceof Element && e.target.closest('.inspection-tooltip')) return;
    reading.activity();
    const step = e.deltaMode === WheelEvent.DOM_DELTA_PAGE ? tip.clientHeight
      : e.deltaMode === WheelEvent.DOM_DELTA_LINE ? parseFloat(getComputedStyle(tip).lineHeight) || 16 : 1;
    tip.scrollTop += e.deltaY * step;
    e.preventDefault();
    e.stopPropagation();
  }, { passive: false, capture: true });

  // ---- PROXIMITY MODE: pointermove owns every show/hide decision ----------
  const prox = opts?.proximity;
  if (prox) {
    let lastScan = 0;
    let cachedSvg: SVGSVGElement | null = null;
    container.addEventListener('pointermove', (e) => {
      if (!ownsEvent(e)) return;
      if (activeTooltipOwner === owner && tip.classList.contains('tt-interactive') && (tip.matches(':hover') || heldCard)) return;
      if (cachedSvg && !cachedSvg.isConnected) cachedSvg = null;
      if (cachedSvg?.hasAttribute('data-panzoom-gesture') || (e.target as Element | null)?.closest?.('[data-panzoom-gesture]')) {
        if (cur || pendingEl) hide();
        return;
      }
      if (prox.suspended?.() && (e.target as Element).closest('svg')) { hide(); return; }
      // A re-render tore the anchor out — release it so the scan re-picks the
      // rebuilt element (content refreshes from live data in the same beat).
      if (cur && !cur.isConnected) hide();
      // Direct hit wins outright — precision hovering stays precision.
      const direct = (e.target as HTMLElement).closest?.<HTMLElement>(TIP_TARGET);
      if (direct) { show(direct, e); return; }
      const now = performance.now();
      if (now - lastScan < (prox.intervalMs ?? 40)) {
        if (cur) place(e);
        return;
      }
      lastScan = now;
      const stick = 1 - (prox.hysteresis ?? 0.35);
      let best: HTMLElement | null = null;
      if (!cachedSvg || !cachedSvg.isConnected) {
        cachedSvg = container.querySelector<SVGElement>(prox.selector)?.ownerSVGElement ?? null;
      }
      if (cachedSvg) best = nearestTreeTarget(cachedSvg, prox.selector, e, prox.radiusPx, cur, stick) as unknown as HTMLElement | null;
      else {
        let bd = prox.radiusPx;
        for (const el of container.querySelectorAll<HTMLElement>(prox.selector)) {
          const r = el.getBoundingClientRect();
          if (!r.width) continue;
          const d = Math.hypot(e.clientX - r.x - r.width / 2, e.clientY - r.y - r.height / 2) * (el === cur ? stick : 1);
          if (d < bd) { bd = d; best = el; }
        }
      }
      if (best) show(best, e);
      else {
        pointerOnAnchor = false;
        if (activeTooltipOwner === owner && tip.classList.contains('tt-interactive')) leaveCard(tip);
        else hide();
      }
    });
    container.addEventListener('pointerleave', () => {
      pointerOnAnchor = false;
      if (activeTooltipOwner === owner && tip.classList.contains('tt-interactive')) leaveCard(tip);
      else hide();
    });
    return;
  }

  // ---- CLASSIC MODE: delegated hover, exactly as every panel expects ------
  // Native pickers can open on press and keep the release in their popup.
  // Dismiss the control's own hint before that handoff, including a pending reveal.
  const dismissSelectHint = (event: Event): void => {
    if (!cur && !pendingEl) return;
    const select = (event.target as Element).closest?.('select[data-ui-hint]');
    if (select && (select === cur || select === pendingEl)) hide();
  };
  container.addEventListener('pointerdown', event => { if (event.button === 0) dismissSelectHint(event); }, true);
  container.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'F4' || (event.altKey && event.key.startsWith('Arrow'))) dismissSelectHint(event);
  }, true);
  container.addEventListener('keydown',event => {
    if (heldCard || !matchesItemInspectionKey(event) || !ownsEvent(event)) return;
    const item = (event.target as Element).closest<HTMLElement>('[data-tip="item"]');
    if (!item) return;
    pointerOnAnchor = item.matches(':hover');
    const rect = item.getBoundingClientRect();
    reveal(item,{clientX:rect.right,clientY:rect.top});
    if (activeAnchor === item) focusItemDetails(event);
  });
  container.addEventListener('focusin',event => {
    if (!ownsEvent(event) || heldCard) return;
    const el = (event.target as HTMLElement).closest<HTMLElement>('[data-tip="item"]');
    if (!el || !el.matches(':focus-visible')) return;
    pointerOnAnchor = el.matches(':hover');
    const r = el.getBoundingClientRect();
    reveal(el,{clientX:r.right,clientY:r.top});
  });
  container.addEventListener('focusout',event => {
    if (activeTooltipOwner !== owner || !cur?.contains(event.target as Node)) return;
    if (tip.classList.contains('tt-interactive')) leaveCard(tip);
    else hide();
  });
  container.addEventListener('mouseover', (e) => {
    if (!ownsEvent(e)) return;
    const el = (e.target as HTMLElement).closest<HTMLElement>(TIP_TARGET);
    if (!el) {
      // The cursor is over plain panel area. Normally mouseout already hid the
      // box — but a panel re-render (the 0.5s char-sheet refresh, a co-op meta
      // re-render) DETACHES the hovered element, and no mouseout ever fires for
      // a removed node, so the box would stick and trail the cursor until it
      // left the whole panel. A non-tip hover is therefore treated as a leave.
      pointerOnAnchor = false;
      if (activeTooltipOwner === owner && tip.classList.contains('tt-interactive')) leaveCard(tip);
      else hide();
      return;
    }
    show(el, e);
  });
  container.addEventListener('mousemove', (e) => {
    if (!cur && !pendingEl) return;
    if (!ownsEvent(e)) return;
    // Track the point even pre-reveal: a pending intent must rise where the
    // cursor actually SETTLED, not where it first crossed the anchor's edge.
    lastPt = { clientX: e.clientX, clientY: e.clientY };
    if (!cur) return;
    // The anchor was torn out by a re-render: hide rather than trail the cursor.
    // (The next mouseover re-shows it if the pointer is over the rebuilt target.)
    if (!cur.isConnected) { hide(); return; }
    place(e);
  });
  container.addEventListener('mouseout', (e) => {
    if (!ownsEvent(e)) return;
    const to = e.relatedTarget as HTMLElement | null;
    if (cur && (!to || !cur.contains(to))) {
      pointerOnAnchor = false;
      if (activeTooltipOwner === owner && tip.classList.contains('tt-interactive')) leaveCard(tip);
      else hide();
    }
    // A pending intent dies with the exit too — leaving the CONTAINER fires
    // no in-container mouseover to catch it, and the clock must not pop the
    // box over whatever the cursor went to instead.
    else if (pendingEl && (!to || !pendingEl.contains(to))) disarmIntent();
  });
}

export function hideTooltip(): void {
  cancelLeave();
  activeHide?.();
  activeTooltipOwner = null;
  document.getElementById('tooltip')?.classList.add('hidden');
  clearTooltipInspection();
}
