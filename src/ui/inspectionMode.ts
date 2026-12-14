import { isTypingTarget } from '../core/input';
import type { Settings } from '../meta/settings';

let always = false;
let holdKey = '';
const heldCodes = new Set<string>();
let padHeld = false;
let keyboard = false;
let installed = false;
let enabled = false;
let gestureHeld = false;
const listeners = new Set<(on: boolean) => void>();
const inspectHosts = new Set<HTMLElement>();
const observedHosts = new WeakSet<HTMLElement>();
let hostAttrObserver: MutationObserver | undefined;
const INSPECT_HOST_SELECTOR =
  '.panel:not(#passive-tree):not(#world-map):not(.skill-tree), .side-screen, .codex, #tooltip, .inspection-tooltip, .memory-reveal, .choice-popup';
const INSPECT_NESTED_SELECTOR = '.side-screen, .codex, .inspection-tooltip';

function isHostHiddenOrShelved(el: HTMLElement): boolean {
  return el.hidden || el.classList.contains('hidden') || el.classList.contains('folio-shelved');
}

function syncHost(el: HTMLElement): void {
  if (isHostHiddenOrShelved(el)) return;
  if (el.hasAttribute('data-inspect-on') !== enabled) {
    el.toggleAttribute('data-inspect-on', enabled);
  }
}

function observeHostVisibility(el: HTMLElement): void {
  if (observedHosts.has(el) || typeof MutationObserver === 'undefined') return;
  observedHosts.add(el);
  if (!hostAttrObserver) {
    hostAttrObserver = new MutationObserver(records => {
      for (let i = 0; i < records.length; i++) {
        const target = records[i].target;
        if (target instanceof HTMLElement && target.isConnected && !isHostHiddenOrShelved(target)) {
          if (target.hasAttribute('data-inspect-on') !== enabled) {
            target.toggleAttribute('data-inspect-on', enabled);
          }
        }
      }
    });
  }
  hostAttrObserver.observe(el, { attributes: true, attributeFilter: ['class', 'hidden'] });
}

export function syncInspectHost(el: HTMLElement): void {
  if (inspectHosts.size >= 16) {
    for (const h of inspectHosts) {
      if (!h.isConnected) inspectHosts.delete(h);
    }
  }
  el.dataset.inspectHost = '';
  inspectHosts.add(el);
  observeHostVisibility(el);
  if (el.hasAttribute('data-inspect-on') !== enabled) {
    el.toggleAttribute('data-inspect-on', enabled);
  }
}

function discoverInspectNode(el: Element): void {
  if (!(el instanceof HTMLElement) || el instanceof SVGElement) return;
  if (el.id === 'game' || el.id === 'passive-tree' || el.id === 'world-map' || el.classList.contains('skill-tree') || el.classList.contains('dnd-ghost')) return;
  if (el.matches(INSPECT_HOST_SELECTOR)) {
    syncInspectHost(el);
    return;
  }
  const nested = el.querySelectorAll<HTMLElement>(INSPECT_NESTED_SELECTOR);
  for (let i = 0; i < nested.length; i++) syncInspectHost(nested[i]);
}

function discoverAllInspectHosts(): void {
  if (typeof document === 'undefined' || !document.body) return;
  const children = document.body.children;
  for (let i = 0; i < children.length; i++) discoverInspectNode(children[i]);
}

function syncAllInspectHosts(): void {
  for (const el of inspectHosts) {
    if (!el.isConnected) {
      inspectHosts.delete(el);
      continue;
    }
    syncHost(el);
  }
}

function shouldSuppressAltMenu(): boolean {
  const tip = document.getElementById('tooltip');
  if (tip && !tip.classList.contains('hidden')) return true;
  for (const el of inspectHosts) {
    if (!el.isConnected) continue;
    if (el.classList.contains('inspection-tooltip') && el.matches(':popover-open')) return true;
    if (el.classList.contains('panel') && !el.classList.contains('hidden') && !el.classList.contains('folio-shelved') && el.matches(':hover')) return true;
    if ((el.classList.contains('memory-reveal') || el.classList.contains('choice-popup')) && !el.classList.contains('hidden') && el.matches(':hover')) return true;
  }
  return false;
}

function matchesHoldKey(event: KeyboardEvent): boolean {
  return !!holdKey && event.key.toLowerCase() === holdKey && !event.defaultPrevented
    && !event.isComposing && !event.getModifierState('AltGraph') && !isTypingTarget(event.target)
    && (!event.ctrlKey || holdKey === 'control') && (!event.metaKey || holdKey === 'meta');
}

/** Item keyboard navigation also calls this before it consumes the keydown. */
export function holdInspectionKey(event: KeyboardEvent): void {
  if ((event.repeat && gestureHeld) || !matchesHoldKey(event)) return;
  heldCodes.add(event.code || holdKey);
  if (shouldSuppressAltMenu()) event.preventDefault();
  syncInspection();
}

function syncInspection(): void {
  const nextGesture = heldCodes.size > 0 || padHeld;
  const nextEnabled = always || nextGesture || keyboard;
  const enabledChanged = nextEnabled !== enabled;
  const gestureChanged = nextGesture !== gestureHeld;
  if (!enabledChanged && !gestureChanged) return;
  enabled = nextEnabled;
  gestureHeld = nextGesture;
  if (enabledChanged) {
    if (typeof document !== 'undefined') document.documentElement.toggleAttribute('data-inspecting', nextEnabled);
    syncAllInspectHosts();
  }
  for (const update of listeners) update(nextEnabled);
}

export function configureInspection(settings: Pick<Settings,'inspectionAlways' | 'keybinds'>): void {
  always = settings.inspectionAlways;
  if (holdKey !== settings.keybinds.inspectTooltips) heldCodes.clear();
  holdKey = settings.keybinds.inspectTooltips;
  if (!installed && typeof window !== 'undefined' && typeof document !== 'undefined') {
    installed = true;
    discoverAllInspectHosts();
    syncAllInspectHosts();
    if (typeof MutationObserver !== 'undefined' && document.body) {
      new MutationObserver(records => {
        for (let i = 0; i < records.length; i++) {
          const added = records[i].addedNodes;
          for (let j = 0; j < added.length; j++) {
            const node = added[j];
            if (node instanceof Element) discoverInspectNode(node);
          }
        }
      }).observe(document.body, { childList: true });
    }
    const release = () => { heldCodes.clear(); padHeld = false; keyboard = false; syncInspection(); };
    window.addEventListener('keydown',holdInspectionKey);
    window.addEventListener('keyup',event => {
      if (heldCodes.delete(event.code || event.key.toLowerCase())) syncInspection();
    },true);
    window.addEventListener('blur',release);
    document.addEventListener('visibilitychange',() => { if (document.hidden) release(); });
    document.addEventListener('focusin',event => {
      if (keyboard && event.target instanceof Element && !event.target.closest('#tooltip,.inspection-tooltip,[data-tip="item"]')) keyboardInspection(false);
    });
  }
  syncInspection();
}
export const inspectionEnabled = (): boolean => enabled;
export const inspectionGestureHeld = (): boolean => gestureHeld;
export function matchesItemInspectionKey(event: KeyboardEvent): boolean {
  return !event.repeat && matchesHoldKey(event);
}
export function setInspectionPadHeld(held: boolean): void {
  if (held !== padHeld) { padHeld = held; syncInspection(); }
}
export function keyboardInspection(on: boolean): void { keyboard = on; syncInspection(); }
export function onInspectionChange(fn: (on: boolean) => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
