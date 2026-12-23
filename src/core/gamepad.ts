// ---------------------------------------------------------------------------
// GAMEPAD — controller input as data, riding the exact same seams as the
// keyboard. Nothing downstream knows a pad exists:
//
//   • Buttons are BINDING CODES ('pad:a', 'pad:rt', …) living in a second
//     settings map (padBinds) parallel to keybinds — same actions, same
//     swap-on-conflict rebinding, keyboard and pad coexist.
//   • Sticks are AXES, not binds: the move stick feeds the PlayerInput dx/dy
//     accumulator (analog magnitude preserved), the aim stick synthesizes a
//     WORLD-space aim point (deflection = reach), so cursor-space combat —
//     castAtCursor, GUIDE trajectories, meta targeting — works unchanged.
//   • Menus get a stick-driven virtual pointer (ui/padpointer.ts) that
//     dispatches real mouse events, so every DOM panel works without a
//     controller rewrite.
//
// All feel numbers live in PAD_CFG (engine defaults) or Settings.pad
// (player-tunable overrides, persisted). The device layer reads
// navigator.getGamepads() — or window.__fakePad when a test injects one, so
// live tests and headless smokes can drive the pad without hardware.
// ---------------------------------------------------------------------------

import {
  padPool, isPadMeaningfullyActive, formatPadShortName,
  type DetectedPadSummary,
} from './padPool';
export { padPool, formatPadShortName, type DetectedPadSummary };

/** Engine-side pad tunables. The player-facing subset (deadzone, aim reach,
 *  pointer speed, stick swap) lives in Settings.pad and OVERRIDES these; what
 *  remains here is feel plumbing a player rarely wants to touch — but a mod
 *  or a test freely can. */
export const PAD_CFG = {
  /** Radial stick deadzone (fraction of full deflection). */
  deadzone: 0.18,
  /** Response exponent past the deadzone: 1 = linear, higher = finer control
   *  near center without giving up full-tilt speed. */
  stickCurve: 1.5,
  /** AIM-STICK SENSITIVITY SPAN: Settings.pad.aimSensitivity (0..1) maps
   *  linearly across these exponent ends for the AIM stick only — relaxed
   *  (high exponent = soft, fine control near center) through twitchy
   *  (sub-linear = reach leaps out on a small tilt). The midpoint lands
   *  exactly on stickCurve, so the default dial position IS the classic feel.
   *  The move stick and menu pointer stay on stickCurve — walking precision
   *  is not an aim preference. */
  aimCurve: { relaxed: 2.5, twitchy: 0.5 },
  /** Analog triggers (LT/RT) count as "pressed" past this pull fraction. */
  triggerThreshold: 0.35,
  /** Aim-stick reach: deflection maps min→max world units from the hero.
   *  maxRadius is the PAD_CFG default; Settings.pad.aimRadius overrides. */
  aim: { minRadius: 70, maxRadius: 460 },
  /** SNAPBACK FILTER — a released aim stick springs home through arbitrary
   *  angles (often overshooting past center) before it settles, and every
   *  one of those transient samples used to steer the reticle: releasing
   *  the stick "bounced" your facing. The filter freezes aim the moment
   *  deflection COLLAPSES faster than a hand plausibly steers, and keeps it
   *  frozen until the spring settles or the player visibly re-commits. */
  aimFilter: {
    /** Deflection collapse rate (full deflections/sec) that reads as a
     *  release, not steering. Deliberate reach pull-ins measure ≈1–3;
     *  a sprung release measures ≈10–30. */
    fallVeto: 4,
    /** Seconds aim stays frozen after a veto — long enough for the spring
     *  oscillation (~100–150ms on real sticks) to die out. */
    holdoffSec: 0.25,
    /** Raw deflection that re-engages aim INSTANTLY, holdoff or not — a
     *  real flick must never wait on the filter. */
    resumeMag: 0.55,
  },
  /** The menu pointer (virtual mouse). speed = px/sec at full deflection
   *  (Settings.pad.pointerSpeed overrides); confirm/cancel are HARDWIRED
   *  pointer-mode buttons (like Escape on the keyboard — you can never
   *  rebind yourself out of clicking). scroll = px/sec of right-stick wheel;
   *  where nothing scrolls, the same stick banks synthetic wheel notches
   *  (zoomNotchesPerSec at full tilt) so pan/zoom surfaces zoom instead. */
  pointer: { speed: 1100, scrollSpeed: 900, zoomNotchesPerSec: 6, confirm: 'pad:a', cancel: 'pad:b' },
  /** Pressing START is the pad's hardwired Escape (pause / close cascade). */
  escapeButton: 'pad:start',
  /** While the PAD owns the reticle, the mouse must travel this many px
   *  (accumulated) to reclaim aim — a desk bump or sensor drift on an idle
   *  mouse must never yank targeting to wherever the arrow was abandoned. */
  mouseReclaimPx: 10,
  /** MOUSE HANDOFF: when the mouse does reclaim aim from the pad, the
   *  reticle HANDS IT the cursor — aim begins exactly where the reticle was
   *  (a parked, invisible arrow must never flip your facing), carried by a
   *  screen-space offset that MELTS as the mouse travels: each px of travel
   *  scales the offset down by (1 − px/mergePx), so arrow and aim re-unify
   *  after roughly mergePx of deliberate motion and the honest OS arrow
   *  returns. doneEps = the offset length (px) that counts as unified. */
  mouseHandoff: { mergePx: 240, doneEps: 2 },
  /** The pad counts as the ACTIVE input source for this long after its last
   *  activity (seconds) — drives pointer-mode handoff between mouse and pad. */
  activeWindow: 4,
} as const;

// ---------------------------------------------------------------------------
// AIM ASSIST DELIVERY MODES — how the soft assist (engine/aimassist.ts) hands
// its pull to the game. A registry, not a flag: settings validates against it,
// the options screen iterates it, and a future SkillDef-level override can
// name an id to force a mode per skill (a beam that must bend without moving
// your cursor, say) without touching this file.
// ---------------------------------------------------------------------------
export type AimAssistMode = 'cursor' | 'view';
export interface AimAssistModeDef {
  id: AimAssistMode;
  /** Player-facing button label (options screen). */
  name: string;
  /** One-line tooltip explaining the feel. */
  blurb: string;
}
export const AIM_ASSIST_MODES: AimAssistModeDef[] = [
  {
    id: 'cursor',
    name: 'MOVES THE CURSOR',
    blurb: 'The assist steers your aim itself — when a lock breaks or you grab the mouse, aim continues from where the reticle truly is. While the stick rests, a held lock gently tracks its target.',
  },
  {
    id: 'view',
    name: 'BENDS THE SHOT',
    blurb: 'The assist curves the delivered shot and reticle only; your underlying stick aim never moves, and losing the lock returns aim to your raw stick point.',
  },
];

/** Standard-mapping button names, in w3c index order (0–16). */
export const PAD_BUTTON_ORDER = [
  'a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt',
  'select', 'start', 'l3', 'r3', 'up', 'down', 'left', 'right', 'home',
] as const;
export type PadButton = (typeof PAD_BUTTON_ORDER)[number];

/** A pad binding code as stored in settings ('pad:a'). '' = unbound. */
export const padCode = (b: PadButton): string => 'pad:' + b;
export const isPadCode = (code: string): boolean => code.startsWith('pad:');
const PAD_BUTTON_CODES: readonly string[] = PAD_BUTTON_ORDER.map(padCode);

/** Display names for binding buttons/HUD (VIEW/MENU cover Xbox+Deck naming). */
const PAD_DISPLAY_NAMES: Record<string, string> = {
  a: 'Ⓐ', b: 'Ⓑ', x: 'Ⓧ', y: 'Ⓨ',
  lb: 'LB', rb: 'RB', lt: 'LT', rt: 'RT',
  select: 'VIEW', start: 'MENU', l3: 'L3', r3: 'R3',
  up: 'D-PAD ↑', down: 'D-PAD ↓', left: 'D-PAD ←', right: 'D-PAD →',
  home: 'GUIDE',
};
export function padDisplay(code: string): string {
  if (!code) return '—';
  const name = code.slice('pad:'.length);
  return PAD_DISPLAY_NAMES[name] ?? name.toUpperCase();
}

/** The resolved feel numbers PadState runs on each frame — PAD_CFG defaults
 *  merged with the player's Settings.pad by the caller (main.ts). */
export interface PadTuning {
  deadzone: number;
  stickCurve: number;
  /** AIM stick's response exponent — resolved from Settings.pad.aimSensitivity
   *  across PAD_CFG.aimCurve; the move stick stays on stickCurve. */
  aimCurve: number;
  triggerThreshold: number;
  aimMinRadius: number;
  aimMaxRadius: number;
  pointerSpeed: number;
  swapSticks: boolean;
}

/** Injectable stand-in for a physical pad: tests set window.__fakePad and the
 *  poll reads it INSTEAD of navigator.getGamepads(). Buttons accept bare
 *  numbers (value) or {pressed,value} objects, axes are [-1..1]. */
export interface FakePad {
  axes: number[];
  buttons: Array<number | { pressed?: boolean; value?: number }>;
  /** Hardware-semantics knobs (couch rigs). timestamp lets indexed fakes
   *  compete for the ROAMING read exactly like real pads (freshest wins —
   *  the couch claim deadlock lived in this rig-vs-hardware divergence);
   *  id is the device identity the couch re-bind matches on; mapping lets
   *  rigs exercise Steam Input virtual+raw shadow-twin deduplication. */
  timestamp?: number;
  id?: string;
  mapping?: string;
}

declare global {
  interface Window {
    __fakePad?: FakePad | null;
    /** Indexed fakes (couch tests): __fakePads[i] serves pad slot i exactly as
     *  a physical pad at that index would — connection census included. */
    __fakePads?: (FakePad | null | undefined)[];
  }
}

interface PadSource {
  axes: ReadonlyArray<number>;
  buttons: ReadonlyArray<number | { pressed?: boolean; value?: number }>;
}

const EMPTY_PAD_INDICES: readonly number[] = Object.freeze([]);
const protoGetGamepads = typeof Navigator !== 'undefined' ? Navigator.prototype.getGamepads : undefined;
let lastFakeArrayRef: unknown = null;

function syncFakePoolIfNeeded(fakes: (FakePad | null | undefined)[]): boolean {
  if (fakes !== lastFakeArrayRef) {
    lastFakeArrayRef = fakes;
    padPool.reset();
  }
  const hasShadowMeta = fakes.some(f => !!f && f.mapping !== undefined);
  if (hasShadowMeta) {
    const maxTs = fakes.reduce((m, f) => Math.max(m, f?.timestamp ?? 0), 0);
    padPool.sweepFakeArray(fakes, maxTs > 0 ? maxTs : (typeof performance !== 'undefined' ? performance.now() : Date.now()));
  }
  return hasShadowMeta;
}

/** Read one specific pad slot (couch seats bind by index). Fakes win. */
function readPadAt(index: number): PadSource | null {
  if (index < 0) return null;
  if (typeof window !== 'undefined') {
    const fake = window.__fakePads?.[index];
    if (fake) return fake;
    if (window.__fakePads) return null; // an indexed fake rig owns the whole census
  }
  const raw = padPool.readHardwareArray(protoGetGamepads);
  if (!raw) return null;
  const p = raw[index];
  return p && p.connected ? p : null;
}

/** The device read behind PadState.poll. Bound to a slot when `index` is set
 *  (an explicitly assigned P1 or couch guest pad); otherwise the solo read —
 *  STICKY on the current pad until another non-excluded, non-ignored,
 *  non-shadow pad produces genuine above-deadzone activity. Idle sub-deadzone
 *  sensor drift (e.g. a docked Steam Deck's built-in controller at slot 0)
 *  can therefore NEVER hijack an active controller. */
function readPadSource(index?: number, exclude?: ReadonlySet<number>):
  { src: PadSource; index: number | null } | null {
  if (index !== undefined) {
    const src = readPadAt(index);
    return src ? { src, index } : null;
  }
  if (typeof window !== 'undefined') {
    if (window.__fakePads) {
      const fakes = window.__fakePads;
      syncFakePoolIfNeeded(fakes);
      const anyTimestamped = fakes.some(f => !!f && f.timestamp !== undefined);
      if (!anyTimestamped) {
        for (let i = 0; i < fakes.length; i++) {
          if (!padPool.slotEligible(i, exclude)) continue;
          const f = fakes[i];
          if (f) return { src: f, index: i };
        }
        return null;
      }
      // Timestamped fakes: prefer genuinely active (above-deadzone) pads by
      // freshest timestamp; if none are currently deflected/pressed, hold the
      // sticky solo slot (preventing sub-deadzone noise on another pad from
      // stealing control), falling back to highest timestamp on cold boot.
      let bestActive: { src: PadSource; index: number } | null = null;
      let bestActiveTs = -Infinity;
      let bestAny: { src: PadSource; index: number } | null = null;
      let bestAnyTs = -Infinity;
      for (let i = 0; i < fakes.length; i++) {
        if (!padPool.slotEligible(i, exclude)) continue;
        const f = fakes[i];
        if (!f) continue;
        const ts = f.timestamp ?? 0;
        if (ts > bestAnyTs) { bestAny = { src: f, index: i }; bestAnyTs = ts; }
        if (isPadMeaningfullyActive(f) && ts > bestActiveTs) {
          bestActive = { src: f, index: i };
          bestActiveTs = ts;
        }
      }
      if (bestActive) {
        padPool.stickySoloSlot = bestActive.index;
        return bestActive;
      }
      const sticky = padPool.stickySoloSlot;
      if (sticky !== null && padPool.slotEligible(sticky, exclude) && fakes[sticky]) {
        return { src: fakes[sticky]!, index: sticky };
      }
      if (bestAny) padPool.stickySoloSlot = bestAny.index;
      return bestAny;
    }
    if (window.__fakePad) return { src: window.__fakePad, index: null };
  }
  const raw = padPool.readHardwareArray(protoGetGamepads);
  if (!raw) return null;
  let bestActive: Gamepad | null = null;
  let bestActiveMeaningfulMs = -Infinity;
  let bestFallback: Gamepad | null = null;
  for (let i = 0; i < raw.length; i++) {
    const p = raw[i];
    if (!p || !p.connected || !padPool.slotEligible(p.index, exclude)) continue;
    if (!bestFallback || (p.mapping === 'standard' && bestFallback.mapping !== 'standard')) {
      bestFallback = p;
    }
    const meaningfulNow = isPadMeaningfullyActive(p);
    const lastMs = padPool.lastMeaningfulAt(p.index);
    if (meaningfulNow || lastMs > -Infinity) {
      const score = meaningfulNow ? Number.MAX_SAFE_INTEGER - (100 - i) : lastMs;
      if (score > bestActiveMeaningfulMs) {
        bestActiveMeaningfulMs = score;
        bestActive = p;
      }
    }
  }
  if (bestActive && isPadMeaningfullyActive(bestActive)) {
    padPool.stickySoloSlot = bestActive.index;
    return { src: bestActive, index: bestActive.index };
  }
  const sticky = padPool.stickySoloSlot;
  if (sticky !== null && padPool.slotEligible(sticky, exclude)) {
    const sp = raw[sticky];
    if (sp && sp.connected) return { src: sp, index: sp.index };
  }
  const chosen = bestActive ?? bestFallback;
  if (chosen) {
    padPool.stickySoloSlot = chosen.index;
    return { src: chosen, index: chosen.index };
  }
  return null;
}

/** Connected eligible physical pad slots (excludes shadow twins and user-ignored slots by default). */
export function connectedPadIndices(opts?: { includeIgnored?: boolean; includeShadows?: boolean }): number[] {
  const incIgnored = !!opts?.includeIgnored;
  const incShadows = !!opts?.includeShadows;
  if (typeof window !== 'undefined') {
    if (window.__fakePads) {
      syncFakePoolIfNeeded(window.__fakePads);
      const out: number[] = [];
      for (let i = 0; i < window.__fakePads.length; i++) {
        if (!window.__fakePads[i]) continue;
        if (!incIgnored && padPool.isIgnored(i)) continue;
        if (!incShadows && padPool.shadowPrimaryOf(i) !== null) continue;
        out.push(i);
      }
      return out;
    }
    if (window.__fakePad) return [0];
  }
  const raw = padPool.readHardwareArray(protoGetGamepads);
  if (!raw) return EMPTY_PAD_INDICES as number[];
  const out: number[] = [];
  for (const p of raw) {
    if (!p || !p.connected) continue;
    if (!incIgnored && padPool.isIgnored(p.index)) continue;
    if (!incShadows && padPool.shadowPrimaryOf(p.index) !== null) continue;
    out.push(p.index);
  }
  return out;
}

/** Summary of all connected controllers (including ignored/shadow status) for the Co-op Controller Bar. */
export function detectedPadsSummary(): DetectedPadSummary[] {
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (typeof window !== 'undefined') {
    if (window.__fakePads) {
      syncFakePoolIfNeeded(window.__fakePads);
      return padPool.summarize(window.__fakePads, now);
    }
    if (window.__fakePad) {
      return padPool.summarize([{ ...window.__fakePad, id: window.__fakePad.id ?? 'Virtual Pad', index: 0 }], now);
    }
  }
  const raw = padPool.readHardwareArray(protoGetGamepads);
  if (!raw) return [];
  return padPool.summarize(raw, now);
}

export function setPadSlotIgnored(index: number, ignore: boolean): void {
  padPool.setIgnored(index, ignore);
}

export function isPadSlotIgnored(index: number): boolean {
  return padPool.isIgnored(index);
}

/** Device identity of a pad slot (the couch re-bind's match key; null =
 *  nothing connected there). Real pads report the browser's id string;
 *  indexed fakes may carry one ('fake:<slot>' when unset). */
export function padIdAt(index: number): string | null {
  if (index < 0) return null;
  if (typeof window !== 'undefined') {
    const fake = window.__fakePads?.[index];
    if (fake) return fake.id ?? `fake:${index}`;
    if (window.__fakePads) return null;
  }
  const raw = padPool.readHardwareArray(protoGetGamepads);
  if (!raw) return null;
  const p = raw[index];
  return p && p.connected ? p.id : null;
}

/** Raw pressed-state of one button on one pad slot — the couch join panel's
 *  claim scan ("press Ⓐ on the joining controller") polls this per frame and
 *  edge-detects itself; gameplay reads stay on PadState. */
export function padButtonDown(index: number, button: PadButton): boolean {
  const src = readPadAt(index);
  if (!src) return false;
  const i = PAD_BUTTON_ORDER.indexOf(button);
  const threshold = (button === 'lt' || button === 'rt') ? PAD_CFG.triggerThreshold : 0.5;
  return buttonValue(src.buttons[i]) >= threshold;
}

/** Raw horizontal D-pad / Left-Stick navigation sign (-1, 0, +1) on a specific pad slot
 *  — allows claimed seat cards in Co-op Setup to cycle class/vessel picks directly from
 *  each player's own controller without fighting over one virtual mouse cursor. */
export function padHorizontalNav(index: number, deadzone = 0.48): -1 | 0 | 1 {
  const src = readPadAt(index);
  if (!src) return 0;
  if (padButtonDown(index, 'left') || padButtonDown(index, 'lb')) return -1;
  if (padButtonDown(index, 'right') || padButtonDown(index, 'rb')) return 1;
  const lx = src.axes[0] ?? 0;
  if (lx <= -deadzone) return -1;
  if (lx >= deadzone) return 1;
  return 0;
}

const buttonValue = (b: number | { pressed?: boolean; value?: number } | undefined): number => {
  if (b === undefined) return 0;
  if (typeof b === 'number') return b;
  if (typeof b.value === 'number') return b.value;
  return b.pressed ? 1 : 0;
};

interface ShapedStick { x: number; y: number; mag: number; raw: number }

/** Radial deadzone + response curve: writes the shaped vector and magnitude,
 *  plus the RAW deflection (pre-deadzone) — the snapback filter reasons about
 *  the physical stick, not the shaped signal. */
function shapeStick(x: number, y: number, deadzone: number, curve: number, out: ShapedStick): ShapedStick {
  const raw = Math.hypot(x, y);
  out.raw = raw;
  if (raw <= deadzone) {
    out.x = 0; out.y = 0; out.mag = 0;
    return out;
  }
  const t = Math.min(1, (raw - deadzone) / (1 - deadzone));
  const mag = Math.pow(t, curve);
  out.x = (x / raw) * mag;
  out.y = (y / raw) * mag;
  out.mag = mag;
  return out;
}

const synthPadKeyEvents = new WeakSet<KeyboardEvent>();
export function isSynthPadKey(event: KeyboardEvent): boolean { return synthPadKeyEvents.has(event); }

/** Route controller Back through the focused element so modal and rebind
 *  capture handlers get the same priority as they do for keyboard Escape. */
export function synthEscape(): void {
  for (const type of ['keydown', 'keyup']) {
    const target = document.activeElement ?? document.body;
    const ev = new KeyboardEvent(type, { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true });
    synthPadKeyEvents.add(ev);
    target.dispatchEvent(ev);
  }
}

/** Per-frame pad state, polled once at the top of the main loop. Mirrors the
 *  Input class discipline exactly: `down` = held set, `pressed` = consumable
 *  edge set cleared in endFrame(), justPressed() consumes. */
export class PadState {
  connected = false;
  /** Bind this state to ONE physical pad slot (a couch guest's claimed pad).
   *  null = the classic solo read (most recently active pad). */
  padIndex: number | null = null;
  /** Slots the unbound read must skip — the couch guests' claims. Solo (no
   *  claims) supplies null and the read is byte-identical to the original. */
  padExclude: (() => ReadonlySet<number> | null) | null = null;
  /** THE CLAIM PIN (net/couch.ts CouchClaimSession): while a join overlay's
   *  raw claim scan is armed, the unbound ROAMING read freezes — a slot
   *  number pins it to exactly that pad, 'none' reads no pad at all (a
   *  keyboard hero) — so a joining pad's first press is never adopted by
   *  the hero's own freshest-timestamp roam (which would exclude it from
   *  the claim scan: the Steam Deck deadlock) and never drives the hero's
   *  pointer as a stray click. null = the classic roam. Bound reads
   *  (padIndex) ignore it. */
  padPin: number | 'none' | null = null;
  /** The slot the last poll actually read (null = none / the legacy any-pad
   *  fake) — the couch join scan treats a recently-active hero pad as taken. */
  sourceIndex: number | null = null;
  /** Shaped MOVE stick (left unless swapped): unit direction × curved magnitude. */
  move = { x: 0, y: 0 };
  moveMag = 0;
  /** Shaped AIM stick (right unless swapped). */
  aimStick = { x: 0, y: 0 };
  aimMag = 0;
  /** STICKY AIM: last nonzero aim direction (unit) + magnitude — releasing the
   *  stick keeps the reticle where you left it instead of snapping home. The
   *  PAD_CFG.aimFilter snapback gate decides which samples may write here, so
   *  the release transient itself never smears the held aim. */
  lastAimDir = { x: 1, y: 0 };
  lastAimMag = 0.5;
  private readonly downBufA = new Set<string>();
  private readonly downBufB = new Set<string>();
  private readonly mvScratch: ShapedStick = { x: 0, y: 0, mag: 0, raw: 0 };
  private readonly amScratch: ShapedStick = { x: 0, y: 0, mag: 0, raw: 0 };
  /** Held pad codes ('pad:a') and this frame's press edges (consumable). */
  down: Set<string> = this.downBufA;
  pressed = new Set<string>();
  /** Seconds timestamp of the last nonzero pad activity (buttons or sticks). */
  lastActive = -Infinity;
  /** Snapback-filter state: last raw aim deflection, previous poll time (for
   *  collapse-rate math), and when the current release-holdoff expires. */
  private prevAimRaw = 0;
  /** A menu scroll belongs to the menu through release, including its closing frame. */
  private menuAimHeld = false;
  private lastPollSec = -Infinity;
  private aimHoldUntil = -Infinity;
  /** Armed rebind capture: the NEXT button edge is swallowed (never reaches
   *  gameplay) and delivered to the callback as a binding code. */
  private capture: ((code: string) => void) | null = null;
  /** One-shot edge swallows: codes whose NEXT press-edge must not fire. The
   *  couch claim hands the claimed pad to the roam MID-HOLD — the very press
   *  that claimed would otherwise re-edge on the adoption frame and click
   *  the pick overlay. An entry survives device switches and clears when its
   *  button is seen UP on a stable read (a release before adoption frees it
   *  — genuine later presses always flow). Empty outside the claim moment. */
  private swallowEdge = new Set<string>();
  /** Codes masked from isDown/justPressed until physically observed UP (prevents a
   *  menu/dialogue-closing button hold from bleeding into a combat swing on close). */
  private heldMask = new Set<string>();
  suppressNextEdge(code: string): void { this.swallowEdge.add(code); }
  consumeUntilRelease(code: string): void {
    if (!code) return;
    this.pressed.delete(code);
    this.heldMask.add(code);
  }

  constructor(private tuning: () => PadTuning) {}

  armCapture(cb: (code: string) => void): void { this.capture = cb; }
  disarmCapture(): void { this.capture = null; }
  captureArmed(): boolean { return this.capture !== null; }

  poll(nowSec: number, rememberGameplayAim = true): void {
    // Poll spacing for the snapback filter's collapse-rate math — clamped so
    // a first frame or a long tab-freeze can't produce a degenerate rate.
    const dt = Math.min(0.1, Math.max(1e-3, nowSec - this.lastPollSec));
    this.lastPollSec = nowSec;
    const pin = this.padIndex === null ? this.padPin : null;
    const read = pin === 'none' ? null
      : readPadSource(this.padIndex ?? (typeof pin === 'number' ? pin : undefined),
        this.padExclude?.() ?? undefined);
    const src = read?.src;
    const prevSource = this.sourceIndex;
    this.sourceIndex = read?.index ?? null;
    if (!src || prevSource !== this.sourceIndex) this.menuAimHeld = false;
    if (!src) {
      if (this.connected) { this.down.clear(); this.pressed.clear(); }
      this.heldMask.clear();
      this.connected = false;
      this.move.x = this.move.y = this.moveMag = 0;
      this.aimStick.x = this.aimStick.y = this.aimMag = 0;
      this.prevAimRaw = 0;
      return;
    }
    const t = this.tuning();
    this.connected = true;

    // --- buttons: swap reusable held buffers, edge-detect against last frame ---
    const was = this.down;
    const next = was === this.downBufA ? this.downBufB : this.downBufA;
    next.clear();
    this.down = next;
    for (let i = 0; i < PAD_BUTTON_ORDER.length; i++) {
      const name = PAD_BUTTON_ORDER[i];
      const v = buttonValue(src.buttons[i]);
      const threshold = (name === 'lt' || name === 'rt') ? t.triggerThreshold : 0.5;
      if (v < threshold) continue;
      const code = PAD_BUTTON_CODES[i];
      next.add(code);
      if (!was.has(code)) {
        // A rebind capture eats the edge whole — it must not leak into play.
        if (this.capture) {
          const cb = this.capture;
          this.capture = null;
          cb(code);
        } else if (!this.swallowEdge.delete(code)) {
          this.pressed.add(code);
        }
        this.lastActive = nowSec;
      }
    }
    // Swallow hygiene: an armed swallow whose button is UP on a STABLE read
    // was released before adoption — clear it so real presses flow. (An
    // adoption frame skips the prune: the held claim press is the target.)
    if (prevSource === this.sourceIndex && this.swallowEdge.size > 0) {
      for (const c of this.swallowEdge) if (!next.has(c)) this.swallowEdge.delete(c);
    }
    if (this.heldMask.size > 0) {
      for (const c of this.heldMask) {
        if (!next.has(c)) this.heldMask.delete(c);
        else this.pressed.delete(c);
      }
    }
    if (next.size > 0) this.lastActive = nowSec;

    // --- sticks: axes 0/1 = left, 2/3 = right (standard mapping) ---
    const ax = (i: number): number => src.axes[i] ?? 0;
    const swap = t.swapSticks;
    const mv = shapeStick(ax(swap ? 2 : 0), ax(swap ? 3 : 1), t.deadzone, t.stickCurve, this.mvScratch);
    const am = shapeStick(ax(swap ? 0 : 2), ax(swap ? 1 : 3), t.deadzone, t.aimCurve, this.amScratch);
    this.move.x = mv.x; this.move.y = mv.y; this.moveMag = mv.mag;

    // SNAPBACK FILTER: a deflection collapsing faster than a hand steers is a
    // release in flight — freeze aim (direction AND reach) so the reticle
    // holds exactly where it was left, and sit out the spring-back
    // oscillation until it dies or the player visibly re-commits. Filtered
    // frames report a DEAD stick downstream (aimMag 0), so the sticky
    // lastAimDir/lastAimMag pair is the only aim anyone sees.
    const f = PAD_CFG.aimFilter;
    const falling = this.prevAimRaw > t.deadzone && (this.prevAimRaw - am.raw) / dt > f.fallVeto;
    if (falling) this.aimHoldUntil = nowSec + f.holdoffSec;
    // Re-commit clears the holdoff — but only on a sample that is NOT itself
    // part of the collapse, or a release passing through resumeMag territory
    // would bleed the held reach inward on its way out.
    else if (am.raw >= f.resumeMag) this.aimHoldUntil = -Infinity;
    this.prevAimRaw = am.raw;
    if (!rememberGameplayAim) this.menuAimHeld = am.mag > 0;
    else if (am.mag === 0) this.menuAimHeld = false;
    const menuOwnsStick = rememberGameplayAim && this.menuAimHeld;
    if (am.mag > 0 && nowSec >= this.aimHoldUntil && !menuOwnsStick) {
      this.aimStick.x = am.x; this.aimStick.y = am.y; this.aimMag = am.mag;
      // Menus use the live stick to scroll while the combat reticle stays parked.
      if (rememberGameplayAim) {
        this.lastAimDir.x = am.x / am.mag;
        this.lastAimDir.y = am.y / am.mag;
        this.lastAimMag = am.mag;
      }
    } else {
      this.aimStick.x = this.aimStick.y = 0; this.aimMag = 0;
    }
    if (mv.mag > 0 || am.mag > 0) this.lastActive = nowSec;
  }

  /** External aim steering — the 'cursor' assist mode writes the assisted
   *  point back HERE, making the sticky aim (the pad's persistent cursor)
   *  really and truly follow the assist. Live stick samples keep absolute
   *  priority: the very next poll with a live, unfiltered deflection
   *  overwrites whatever was steered — the player always wins the stick. */
  setStickyAim(dir: { x: number; y: number }, mag: number): void {
    this.lastAimDir.x = dir.x;
    this.lastAimDir.y = dir.y;
    this.lastAimMag = Math.min(1, Math.max(0, mag));
  }

  /** True once per physical press of the bound button ('' never fires). */
  justPressed(code: string): boolean {
    if (code && !this.heldMask.has(code) && this.pressed.has(code)) {
      this.pressed.delete(code);
      return true;
    }
    return false;
  }

  isDown(code: string): boolean {
    return !!code && !this.heldMask.has(code) && this.down.has(code);
  }

  /** The pad has spoken recently — it owns pad-flavored UX (pointer mode). */
  activeRecently(nowSec: number): boolean {
    return this.connected && nowSec - this.lastActive <= PAD_CFG.activeWindow;
  }

  /** activeRecently as of this pad's OWN last poll — clock-free for callers
   *  (the couch claim arm): a harness driving synthetic time and a caller
   *  sampling the wall clock must never disagree about "recent". */
  activeAtLastPoll(): boolean {
    return this.activeRecently(this.lastPollSec);
  }

  /** Aim reach in world units for a given deflection magnitude (0..1). */
  aimReach(mag: number, t: PadTuning): number {
    return t.aimMinRadius + (t.aimMaxRadius - t.aimMinRadius) * Math.min(1, Math.max(0, mag));
  }

  endFrame(): void { this.pressed.clear(); }
}
