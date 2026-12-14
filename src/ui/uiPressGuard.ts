/** Keep live panels mounted under a press. Both the refresh scheduler and the
 * panel renderer consult the same pointer history, including native pickers. */
const presses = new Map<number, WeakRef<HTMLElement>[]>();
let installed = false;
let canReadOpen = false;

function pathRefs(raw: EventTarget[]): WeakRef<HTMLElement>[] {
  const refs: WeakRef<HTMLElement>[] = [];
  for (let i = 0; i < raw.length; i++) {
    const t = raw[i];
    if (t instanceof HTMLElement) refs.push(new WeakRef(t));
  }
  return refs;
}

function refsInclude(refs: WeakRef<HTMLElement>[], target: HTMLElement): boolean {
  for (let i = 0; i < refs.length; i++) {
    if (refs[i].deref() === target) return true;
  }
  return false;
}

export function installUiPressGuard(): void {
  if (installed || typeof window === 'undefined' || !window.addEventListener) return;
  installed = true;
  canReadOpen = typeof CSS !== 'undefined' && CSS.supports('selector(select:open)');
  const capture = {capture:true, passive:true};
  window.addEventListener('pointerdown', e => {
    if ((e.target as HTMLElement | null)?.id === 'game') return;
    const select = e.target instanceof Element ? e.target.closest('select') : null;
    // A mouse-operated dropdown can consume both release and cancellation.
    // Its native open state spans the whole interaction, including reselecting the same option.
    if (canReadOpen && e.pointerType === 'mouse' && select && !select.multiple && select.size <= 1) return;
    presses.set(e.pointerId, pathRefs(e.composedPath()));
  },capture);
  const release = (e: PointerEvent) => { presses.delete(e.pointerId); };
  window.addEventListener('pointerup',release,capture);
  window.addEventListener('pointercancel',release,capture);
  window.addEventListener('pointermove', e => { if (!e.buttons && presses.size) release(e); },capture);
  window.addEventListener('blur', () => presses.clear());
  // A system picker may deliver its change or focus loss without a DOM pointerup.
  const finishSelect = (e: Event) => {
    if (!(e.target instanceof HTMLSelectElement)) return;
    for (const [id, refs] of presses) if (refsInclude(refs, e.target)) presses.delete(id);
  };
  window.addEventListener('change',finishSelect,capture);
  window.addEventListener('focusout',finishSelect,capture);
}

export function uiPressHeld(panel?: HTMLElement): boolean {
  for (const refs of presses.values()) if (!panel || refsInclude(refs, panel)) return true;
  // Keyboard-opened lists also need to survive the next scheduled panel rebuild.
  if (canReadOpen) {
    const select = document.activeElement?.closest('select');
    if (select && (!panel || panel.contains(select))) return select.matches(':open');
  }
  return false;
}
