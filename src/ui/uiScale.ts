// ---------------------------------------------------------------------------
// THE UI SCALE FABRIC — one player dial that grows every reading surface.
//
// Accessibility is the point: a player who can't read 11px Verdana turns ONE
// slider (Options → UI Scale) and the whole interface — DOM panels, tooltips,
// popups, the hint bar, the canvas HUD — grows together. The dial itself is a
// Settings field (persisted, re-clamped on load like every numeric option);
// this module owns the config rails and the DOM half of the delivery. The
// canvas HUD rides the SAME value in the renderer as a scaled sub-pass over
// virtual dimensions (renderer.ts, the UI-scale sub-pass) — one dial, two
// delivery layers, zero drift.
//
// Every DOM surface rides through ONE injected stylesheet built from the
// UI_SCALE_SURFACES registry below. A new static surface is one entry; a
// dynamically-built overlay root opts in by wearing UI_SCALE_CFG.markerClass.
// Never a hand-edited style block. Three delivery modes, because position
// math differs by how a surface is anchored:
//
//   'zoom'  — CSS-anchored frames (panels, the hint bar, fullscreen overlay
//             roots). zoom scales the element's own px lengths INCLUDING its
//             top/right offsets, so the frame grows away from its screen
//             edge proportionally. Under standardized CSS zoom (Chromium 128+),
//             viewport units (vw/vh/dvh) inside a zoomed box ALSO multiply by
//             zoom, so screen-fraction caps inside zoomed roots must divide the
//             dial back out: `calc(94vw / var(--ui-scale, 1))`.
//   'scale' — JS-positioned floaters (tooltip, choice popup) whose left/top
//             are written in viewport px at runtime. zoom would multiply
//             those coordinates out from under the code that wrote them;
//             transform: scale leaves layout coordinates alone and scales
//             only the drawn box. Origin pins to top-left so growth hangs
//             off the anchor corner — placement code that measures via
//             getBoundingClientRect (which sees transforms) stays correct.
//   'self'  — floaters that OWN their inline transform (the drag ghost rides
//             a translate() every mousemove; an inline transform overrides
//             any stylesheet one). The element composes scale(uiScaleNow())
//             into its own transform; the sheet only pins the origin.
//
// Deliberately NOT on this dial: world-anchored text (damage numbers,
// nameplates, prompts over doodads) — that ink belongs to the battlefield,
// scales with the camera, and hiding the world behind bigger numbers helps
// no one. If combat text ever earns its own legibility dial, that is a
// SECOND Settings field beside this one, not a rider on it.
// ---------------------------------------------------------------------------

/** The dial's rails. The slider builds its range from these, the save
 *  re-clamps into them on load, and the renderer clamps its live read —
 *  retune here and every consumer follows. */
export const UI_SCALE_CFG = {
  min: 0.75,
  max: 2,
  step: 0.05,
  default: 1,
  /** The custom property the injected stylesheet reads; stamped on :root. */
  cssVar: '--ui-scale',
  /** Opt-in class for dynamically-built overlay roots (co-op lobby, crafting
   *  minigames, …): wear it and ride the dial in 'zoom' mode — no registry
   *  edit, no import, at the cost of building your own DOM. */
  markerClass: 'ui-scaled',
} as const;

export type UiScaleMode = 'zoom' | 'scale' | 'self';

/** THE REGISTRY of scaled DOM surfaces. Selector + delivery mode (see the
 *  header for when each mode is correct). Order is irrelevant; keep entries
 *  commented with what they are, not what they look like. */
export const UI_SCALE_SURFACES: ReadonlyArray<{ sel: string; mode: UiScaleMode }> = [
  { sel: '.panel', mode: 'zoom' },                        // every static panel root (index.html)
  { sel: '.memory-reveal', mode: 'zoom' },                // Vault Memory discovery reel, Pool & Odds, and Banner dialogs
  { sel: 'body > .inspection-tooltip', mode: 'zoom' },    // body-mounted inspection popovers (from #tooltip / .choice-popup)
  { sel: '#hint-bar', mode: 'zoom' },                     // bottom keybind strip (its own translateX(-50%) is untouched — zoom ≠ transform)
  { sel: `.${UI_SCALE_CFG.markerClass}`, mode: 'zoom' },  // dynamic overlay roots that opted in
  { sel: '#tooltip', mode: 'self' },                      // main hover card — composes its own translate3d + scale() on GPU (ui/tooltip.ts)
  { sel: '.tooltip:not(#tooltip)', mode: 'scale' },       // fixed-seat hover cards (e.g. #hotbar-tooltip) — scaled from top-left
  { sel: '.choice-popup', mode: 'scale' },                // passive choice-node deals — placed over the node's rect (ui/panels.ts)
  // (.kit-pop stays unscaled so it + its besidePicker #tooltip both fit on 320x568 at scale 2)
  { sel: '.folio-strip', mode: 'scale' },                 // THE FOLIO's thumb index — seated at the front leaf's measured viewport rect (ui/folio.ts)
  { sel: '.dnd-ghost', mode: 'self' },                    // the drag ghost — composes its own scale into its translate (ui/dnd.ts)
];

const STYLE_ID = 'ui-scale-fabric';

/** Build (or rebuild — idempotent, HMR-safe) the one stylesheet that delivers
 *  the dial to every registered DOM surface. Call once at boot, before the
 *  first applyUiScale. */
export function installUiScaleStyles(): void {
  document.getElementById(STYLE_ID)?.remove();
  const v = `var(${UI_SCALE_CFG.cssVar}, 1)`;
  const rules: string[] = [];
  for (const s of UI_SCALE_SURFACES) {
    if (s.mode === 'zoom') rules.push(`${s.sel} { zoom: ${v}; }`);
    else if (s.mode === 'scale') rules.push(`${s.sel} { transform: scale(${v}); transform-origin: top left; }`);
    else rules.push(`${s.sel} { transform-origin: top left; }`); // 'self': the element composes its own scale()
  }
  const el = document.createElement('style');
  el.id = STYLE_ID;
  el.textContent = rules.join('\n');
  document.head.appendChild(el);
}

const clampScale = (v: number): number =>
  Math.min(UI_SCALE_CFG.max, Math.max(UI_SCALE_CFG.min, v));

let current: number = UI_SCALE_CFG.default;

/** Stamp the dial onto :root (every registered surface follows the same
 *  frame) and cache it for JS composers. Clamps to the rails — callers pass
 *  whatever the save or slider holds. */
export function applyUiScale(v: number): void {
  current = clampScale(Number.isFinite(v) ? v : UI_SCALE_CFG.default);
  document.documentElement.style.setProperty(UI_SCALE_CFG.cssVar, String(current));
}

/** The live dial value, for surfaces that must compose it in JS ('self'
 *  mode floaters, or any future measure-in-layout-px math). Always the
 *  clamped value applyUiScale last stamped. */
export function uiScaleNow(): number {
  return current;
}
