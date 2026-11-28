import { isTypingTarget } from '../core/input';
import type { Settings } from '../meta/settings';

let always = false;
let holdKey = '';
let itemKey = '';
const heldCodes = new Set<string>();
let padHeld = false;
let keyboard = false;
let installed = false;
let enabled = false;
const listeners = new Set<() => void>();
const inspectHosts = new Set<HTMLElement>();
const INSPECT_HOST_SELECTOR =
  '.panel:not(#passive-tree):not(#world-map):not(.skill-tree), .side-screen, .codex, #tooltip, .inspection-tooltip, .memory-reveal, .choice-popup';
const INSPECT_NESTED_SELECTOR = '.side-screen, .codex, .inspection-tooltip';

export function syncInspectHost(el: HTMLElement): void {
  el.dataset.inspectHost = '';
  inspectHosts.add(el);
  el.toggleAttribute('data-inspect-on', enabled);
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
    el.toggleAttribute('data-inspect-on', enabled);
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

function syncInspection(): void {
  const next = always || heldCodes.size > 0 || padHeld || keyboard;
  if (next === enabled) return;
  enabled = next;
  document.documentElement.toggleAttribute('data-inspecting', next);
  syncAllInspectHosts();
  for (const update of listeners) update();
}

export function configureInspection(settings: Pick<Settings,'inspectionAlways' | 'keybinds'>): void {
  always = settings.inspectionAlways;
  if (holdKey !== settings.keybinds.inspectTooltips) heldCodes.clear();
  holdKey = settings.keybinds.inspectTooltips;
  itemKey = settings.keybinds.focusItemTooltip;
  if (!installed) {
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
    window.addEventListener('keydown',event => {
      if (event.repeat && enabled) return;
      if (event.defaultPrevented || isTypingTarget(event.target) || event.isComposing || event.getModifierState('AltGraph')) return;
      if (!holdKey || event.key.toLowerCase() !== holdKey || (event.ctrlKey && holdKey !== 'control') || (event.metaKey && holdKey !== 'meta')) return;
      heldCodes.add(event.code || holdKey);
      if (shouldSuppressAltMenu()) event.preventDefault();
      syncInspection();
    });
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
export const inspectionGestureHeld = (): boolean => heldCodes.size > 0 || padHeld;
export function matchesItemInspectionKey(event: KeyboardEvent): boolean {
  return !!itemKey && event.key.toLowerCase() === itemKey && !event.defaultPrevented && !event.repeat
    && !event.isComposing && !event.getModifierState('AltGraph') && !isTypingTarget(event.target)
    && (!event.ctrlKey || itemKey === 'control') && (!event.metaKey || itemKey === 'meta');
}
export function setInspectionPadHeld(held: boolean): void {
  if (held !== padHeld) { padHeld = held; syncInspection(); }
}
export function keyboardInspection(on: boolean): void { keyboard = on; syncInspection(); }
export function onInspectionChange(update: () => void): void { listeners.add(update); }
