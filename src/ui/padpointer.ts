// ---------------------------------------------------------------------------
// PAD POINTER — a stick-driven virtual mouse for every DOM surface (start
// menu, inventory, tree, vendor, death screen, …), so controller support
// never requires rewriting a panel. While a blocking surface is up and the
// pad is the active input source:
//
//   • move stick   → moves a gold cursor ring (clamped to the viewport)
//   • hover        → the element under the ring gets the REAL mouse hover
//                    grammar (pointer/mouse over·out·enter·leave·move), so
//                    tooltips and hover previews track the ring unmodified —
//                    re-checked every frame, so a panel re-render under a
//                    stationary ring re-hovers on its own
//   • Ⓐ (confirm)  → REAL button semantics: press = pointerdown, release =
//                    pointerup (+ click when it lands on what it pressed).
//                    Press-glide-release is therefore a genuine DRAG — the
//                    panzoom surfaces (passive tree, world map) pan with it
//                    and never know a pad exists
//   • Ⓐ held still on a bag tile / worn chip past LOCK_HOLD_CFG's seam
//                    LOCKS it (ui/panels.ts — the mouse's held right-click,
//                    by the pad's one button); the fabric then eats the
//                    trailing click, so a fired hold never doubles as a lift
//   • aim stick ↑↓ → scrolls the scrollable under the ring; where nothing
//                    scrolls it banks synthetic wheel notches instead, so
//                    wheel-zoom surfaces (tree, map) zoom on the same stick
//   • Ⓑ (cancel)   → the hardwired Escape (same close-cascade as the key)
//
// The pointer OWNS the pad while active: gameplay reads gate on
// pointer.active, so Ⓐ never double-fires a skill under a menu click. Mouse
// users never see it — it only wakes when the pad spoke recently
// (PAD_CFG.activeWindow) and goes away the moment the surfaces close,
// retiring cleanly (any in-flight drag is cancelled, hover is parted).
//
// KNOWN SEAMS: CSS :hover styling skips synthetic events; the ring itself is
// the hover feedback. (The old native-HTML5-drag seam is GONE: every drag
// gesture rides THE DRAG FABRIC (ui/dnd.ts) — pure pointer events — so the
// pad's press-glide-release drives inventory, vestige, and grimoire drags
// unmodified, and click-lift remains the one-button twin.)
// ---------------------------------------------------------------------------

import { PAD_CFG, PadState, PadTuning, synthEscape } from '../core/gamepad';
import type { CouchBerth } from '../data/couch';
import { menuMouseEvent } from '../core/input';
import { panelMoveEpoch } from './panelmove';
import { hideTooltip, tooltipSource } from './tooltip';
import { Z_LADDER } from './zorder';

/** Base pointerId for P1's pad pointer (guests take PAD_POINTER_ID + 1..3).
 *  isPadPointerId() matches every local controller's virtual cursor. */
export const PAD_POINTER_ID = 7;
export function isPadPointerId(id: number): boolean {
  return id >= PAD_POINTER_ID && id <= PAD_POINTER_ID + 7;
}

export interface PadPointerOptions {
  pointerId?: number;
  color?: string;
  badge?: string | (() => string | null);
  berth?: CouchBerth;
}

const instances = new Set<PadPointer>();

export function retopPadPointers(): void {
  for (const pointer of instances) pointer.retop();
}

export class PadPointer {
  /** The pointer owns the pad this frame (menus up + pad recently active). */
  active = false;
  readonly pointerId: number;
  position(): { x: number; y: number } { return { x: this.x, y: this.y }; }
  private x = window.innerWidth / 2;
  private y = window.innerHeight / 2;
  private ring: HTMLDivElement;
  private dot: HTMLDivElement;
  private badgeEl: HTMLDivElement;
  private badgeSource: string | (() => string | null) | undefined;
  private lastBadgeText = '';
  /** Element currently under the ring — the synthetic :hover anchor. */
  private hovered: Element | null = null;
  /** Ⓐ is held: the pointerdown target anchoring the drag. Subsequent moves
   *  and the release dispatch here (manual pointer-capture semantics), so a
   *  drag that glides off its surface keeps steering that surface. */
  private dragAnchor: Element | null = null;
  /** Fractional wheel notches banked by the zoom stick between frames. */
  private zoomAcc = 0;
  private underValid = false;
  private lastUnderX = NaN;
  private lastUnderY = NaN;
  private lastUnderEpoch = -1;
  private cachedUnder: Element | null = null;

  /** Ⓑ's meaning while this pointer is active. The default is the hardwired
   *  global Escape; a COUCH GUEST's pointer (data/couch.ts) overrides it to
   *  close the guest's own panels first — their cancel, their cascade. */
  onCancel: () => void = synthEscape;

  constructor(private pad: PadState, private tuning: () => PadTuning, opts?: PadPointerOptions) {
    this.pointerId = opts?.pointerId ?? PAD_POINTER_ID;
    this.badgeSource = opts?.badge;
    const col = opts?.color ?? '#c8a84b';
    this.ring = document.createElement('div');
    if ('popover' in this.ring) this.ring.popover = 'manual';
    // Self-contained styling — no stylesheet dependency, renders over any panel.
    this.ring.style.cssText =
      'position:fixed;inset:auto;left:0;top:0;width:26px;height:26px;margin:-13px 0 0 -13px;padding:0;background:transparent;overflow:visible;'
      + `border:2px solid ${col};border-radius:50%;pointer-events:none;z-index:${Z_LADDER.padPointer};`
      + `box-shadow:0 0 8px ${col}cc,inset 0 0 4px ${col}80;`
      + 'display:none;';
    this.dot = document.createElement('div');
    this.dot.style.cssText =
      'position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px 0 0 -2px;'
      + `border-radius:50%;background:${col};`;
    this.badgeEl = document.createElement('div');
    this.badgeEl.style.cssText =
      `position:absolute;left:18px;top:14px;padding:1px 5px;border-radius:8px;font:bold 9px/1.2 Verdana,sans-serif;`
      + `color:#0b0a10;background:${col};box-shadow:0 1px 4px rgba(0,0,0,0.75);white-space:nowrap;display:none;`;
    this.ring.appendChild(this.dot);
    this.ring.appendChild(this.badgeEl);
    document.body.appendChild(this.ring);
    if (opts?.berth) this.parkInBerth(opts.berth);
    this.syncBadge();
    instances.add(this);
  }

  /** Seat the pointer comfortably inside its player's assigned screen berth. */
  parkInBerth(berth: CouchBerth): void {
    const w = Math.max(320, window.innerWidth), h = Math.max(240, window.innerHeight);
    switch (berth) {
      case 'left': this.x = w * 0.25; this.y = h * 0.45; break;
      case 'right': this.x = w * 0.75; this.y = h * 0.45; break;
      case 'top-left': this.x = w * 0.25; this.y = h * 0.26; break;
      case 'top-right': this.x = w * 0.75; this.y = h * 0.26; break;
      case 'bottom-left': this.x = w * 0.25; this.y = h * 0.68; break;
      case 'bottom-right': this.x = w * 0.75; this.y = h * 0.68; break;
    }
    if (this.active) this.place(this.x, this.y);
  }

  setVisuals(color: string, badge?: string | (() => string | null)): void {
    this.ring.style.borderColor = color;
    this.ring.style.boxShadow = `0 0 8px ${color}cc,inset 0 0 4px ${color}80`;
    this.dot.style.background = color;
    this.badgeEl.style.background = color;
    if (badge !== undefined) this.badgeSource = badge;
    this.syncBadge();
  }

  private syncBadge(): void {
    const raw = typeof this.badgeSource === 'function' ? this.badgeSource() : (this.badgeSource ?? '');
    const txt = raw ?? '';
    if (txt === this.lastBadgeText) return;
    this.lastBadgeText = txt;
    this.badgeEl.textContent = txt;
    this.badgeEl.style.display = txt ? 'block' : 'none';
  }

  /** Once per frame from the main loop. `menuMode` = a blocking DOM surface
   *  is up (panels/menus/dialogs/start screen) — the pointer's habitat. */
  update(dt: number, menuMode: boolean, nowSec: number): void {
    const want = menuMode && this.pad.activeRecently(nowSec);
    if (want !== this.active) {
      this.active = want;
      this.ring.style.display = want ? 'block' : 'none';
      if (want) {
        try { this.ring.showPopover?.(); } catch {}
        this.place(this.x, this.y); // re-clamp after any resize away
      } else {
        try { this.ring.hidePopover?.(); } catch {}
        // Mask still-held confirm/cancel buttons through physical release so a
        // click that closed the last menu never bleeds into a combat attack.
        this.pad.consumeUntilRelease(PAD_CFG.pointer.confirm);
        this.pad.consumeUntilRelease(PAD_CFG.pointer.cancel);
        this.retire();              // never leave a drag/hover dangling
      }
    }
    if (!this.active) return;
    this.syncBadge();

    // --- glide: move stick drives the cursor (curved magnitude = precision) ---
    const t = this.tuning();
    const glided = this.pad.moveMag > 0;
    if (glided) {
      this.place(
        this.x + this.pad.move.x * t.pointerSpeed * dt,
        this.y + this.pad.move.y * t.pointerSpeed * dt,
      );
    }

    // --- hover: re-read what's under the ring EVERY frame (panels re-render
    // beneath a stationary cursor); a live drag freezes hover on its anchor ---
    const under = this.under();
    const held = this.pad.isDown(PAD_CFG.pointer.confirm);
    if (!this.dragAnchor) this.hoverTo(under);
    if (glided) {
      // Real coordinates ride real events — tooltips, panzoom idle-hover and
      // drag maths all track the virtual cursor exactly like the real one.
      const target = this.dragAnchor?.isConnected ? this.dragAnchor : under;
      target?.dispatchEvent(new PointerEvent('pointermove', this.pointerInit(held ? 1 : 0)));
      target?.dispatchEvent(menuMouseEvent('mousemove', this.mouseInit(held ? 1 : 0)));
    }

    // --- Ⓐ: real button semantics (press anchors, release resolves) ---
    if (this.pad.justPressed(PAD_CFG.pointer.confirm)) { this.press(under); this.underValid = false; }
    else if (this.dragAnchor && !held) { this.release(under); this.underValid = false; }

    // --- aim stick: scroll what scrolls; wheel-zoom what doesn't ---
    const zs = this.pad.aimStick.y;
    if (Math.abs(zs) > 0) {
      const el = this.scrollable(under);
      if (el) {
        el.scrollTop += zs * PAD_CFG.pointer.scrollSpeed * dt;
        this.zoomAcc = 0;
        this.underValid = false;
      } else {
        // Bank stick-time into whole wheel notches (stick up = wheel up =
        // zoom in) — pan/zoom surfaces listen for real wheel events.
        this.zoomAcc += zs * PAD_CFG.pointer.zoomNotchesPerSec * dt;
        while (Math.abs(this.zoomAcc) >= 1) {
          const s = Math.sign(this.zoomAcc);
          this.zoomAcc -= s;
          under?.dispatchEvent(new WheelEvent('wheel', { ...this.mouseInit(0), deltaY: s * 100 }));
          this.underValid = false;
        }
      }
    } else this.zoomAcc = 0;

    // --- hardwired cancel (consume the edge so gameplay never sees it) ---
    if (this.pad.justPressed(PAD_CFG.pointer.cancel)) { this.onCancel(); this.underValid = false; }
  }

  retop(): void {
    if (!this.active || typeof this.ring.showPopover !== 'function') return;
    try {
      this.ring.hidePopover();
      this.ring.showPopover();
    } catch {}
  }

  /** Tear the pointer down for good (a couch guest left): retire any live
   *  drag/hover and remove the ring from the DOM. */
  dispose(): void {
    this.retire();
    this.active = false;
    try { this.ring.hidePopover?.(); } catch {}
    instances.delete(this);
    this.ring.remove();
  }

  private place(x: number, y: number): void {
    this.x = Math.max(0, Math.min(window.innerWidth - 1, x));
    this.y = Math.max(0, Math.min(window.innerHeight - 1, y));
    this.ring.style.transform = `translate(${this.x}px, ${this.y}px)`;
  }

  private under(): Element | null {
    // The ring is pointer-events:none, so it never occludes its own target
    // (and so is the shared tooltip box — it can never occlude either).
    // Skip hit-test reflows while rounded coords and layout epoch are steady
    // and any previously hit element remains connected.
    const rx = Math.round(this.x), ry = Math.round(this.y);
    const epoch = panelMoveEpoch();
    if (
      this.underValid
      && rx === this.lastUnderX
      && ry === this.lastUnderY
      && epoch === this.lastUnderEpoch
      && (this.cachedUnder === null || this.cachedUnder.isConnected)
    ) {
      return this.cachedUnder;
    }
    const el = document.elementFromPoint(this.x, this.y);
    this.underValid = true;
    this.lastUnderX = rx;
    this.lastUnderY = ry;
    this.lastUnderEpoch = epoch;
    this.cachedUnder = el;
    return el;
  }

  private mouseInit(buttons: number, related: Element | null = null): MouseEventInit {
    return {
      bubbles: true, cancelable: true, view: window,
      clientX: this.x, clientY: this.y, button: 0, buttons,
      relatedTarget: related,
    };
  }

  private pointerInit(buttons: number, related: Element | null = null): PointerEventInit {
    return {
      ...this.mouseInit(buttons, related),
      pointerId: this.pointerId,
      pointerType: 'mouse',
      isPrimary: this.pointerId === PAD_POINTER_ID,
    };
  }

  /** Move the synthetic hover from the current element to `next`, dispatching
   *  the full mouse hover grammar: over/out BUBBLE (delegated listeners like
   *  the shared tooltip live on panel containers), enter/leave DON'T (walked
   *  along the ancestor chains, outermost-in, exactly as a real mouse). */
  private hoverTo(next: Element | null): void {
    const prev = this.hovered;
    if (next === prev) return;
    this.hovered = next;
    if (prev) {
      prev.dispatchEvent(new PointerEvent('pointerout', this.pointerInit(0, next)));
      prev.dispatchEvent(menuMouseEvent('mouseout', this.mouseInit(0, next)));
      for (let n: Element | null = prev; n; n = n.parentElement) {
        if (next && n.contains(next)) break;
        n.dispatchEvent(new PointerEvent('pointerleave', { ...this.pointerInit(0, next), bubbles: false }));
        n.dispatchEvent(menuMouseEvent('mouseleave', { ...this.mouseInit(0, next), bubbles: false }));
      }
    }
    if (next) {
      next.dispatchEvent(new PointerEvent('pointerover', this.pointerInit(0, prev)));
      next.dispatchEvent(menuMouseEvent('mouseover', this.mouseInit(0, prev)));
      const chain: Element[] = [];
      for (let n: Element | null = next; n; n = n.parentElement) {
        if (prev && n.contains(prev)) break;
        chain.push(n);
      }
      for (let i = chain.length - 1; i >= 0; i--) {
        chain[i].dispatchEvent(new PointerEvent('pointerenter', { ...this.pointerInit(0, prev), bubbles: false }));
        chain[i].dispatchEvent(menuMouseEvent('mouseenter', { ...this.mouseInit(0, prev), bubbles: false }));
      }
    }
  }

  /** Ⓐ went down: anchor a real pointerdown on whatever is under the ring.
   *  Whether this becomes a click or a drag is decided by what the hand does
   *  next — the same contract a physical mouse gives the panels. */
  private press(under: Element | null): void {
    if (!under) return;
    this.dragAnchor = under;
    under.dispatchEvent(new PointerEvent('pointerdown', this.pointerInit(1)));
    under.dispatchEvent(menuMouseEvent('mousedown', this.mouseInit(1)));
  }

  /** Ⓐ came up: resolve the press — pointerup on the anchor, plus a click
   *  only when the release still lands on it (the browser's own rule, so
   *  dragging off a control and letting go cancels, and a drag-pan's ending
   *  click is left for panzoom's moved-swallow to eat). */
  private release(under: Element | null): void {
    const anchor = this.dragAnchor!;
    this.dragAnchor = null;
    const target = anchor.isConnected ? anchor : under; // anchor torn out by a re-render
    if (!target) return;
    target.dispatchEvent(new PointerEvent('pointerup', this.pointerInit(0)));
    target.dispatchEvent(menuMouseEvent('mouseup', this.mouseInit(0)));
    const clickEl = !under ? null
      : target.contains(under) ? target
      : under.contains(target) ? under : null;
    clickEl?.dispatchEvent(menuMouseEvent('click', this.mouseInit(0)));
  }

  /** The surfaces closed (or the mouse took over): finish any drag as a
   *  cancel so pan gestures can't wedge, part from the hovered element so
   *  delegated hover state clears, and hide the shared tooltip outright
   *  (its anchor may already be detached and unable to bubble the out). */
  private retire(): void {
    const prev = this.hovered;
    if (this.dragAnchor) {
      const a = this.dragAnchor;
      this.dragAnchor = null;
      a.dispatchEvent(new PointerEvent('pointercancel', this.pointerInit(0)));
      a.dispatchEvent(menuMouseEvent('mouseup', this.mouseInit(0)));
    }
    this.hoverTo(null);
    this.zoomAcc = 0;
    this.underValid = false;
    this.cachedUnder = null;
    const src = tooltipSource();
    if (src && (!src.isConnected || (prev && (prev === src || prev.contains(src) || src.contains(prev))))) {
      hideTooltip();
    }
  }

  /** Nearest self-or-ancestor that actually scrolls. */
  private scrollable(el: Element | null): Element | null {
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      if (n.scrollHeight > n.clientHeight + 1) {
        const oy = getComputedStyle(n).overflowY;
        if (oy === 'auto' || oy === 'scroll') return n;
      }
    }
    return null;
  }
}
