import { replaceAbilityPanelHtml } from '../render/abilityArtwork';
import type { Actor } from '../engine/actor';
import type { SkillInstance } from '../engine/skills';
import type { World } from '../engine/world';
import { OrbReadout, type GuardDial, type HudOrb, type OrbReadoutKey } from './orbReadout';
import { inspectionGestureHeld, onInspectionChange } from './inspectionMode';
import { TIP_CFG, type TooltipContent } from './tooltip';
import { TooltipReadingIdle } from './tooltipReading';

interface HudRect { x: number; y: number; w: number; h: number; tooltipY?: number }
export type HotbarHoverTarget = HudRect & ({ slot: number } | { orb: HudOrb; guard?: GuardDial });
const targetKey = (target: HotbarHoverTarget) => 'slot' in target ? target.slot : target.guard ?? target.orb;

/** A read-only card for the drawn skill slots and resource orbs. The canvas keeps the pointer. */
export class HotbarTooltip {
  private readonly card = document.createElement('div');
  private readonly titleEl = document.createElement('div');
  private readonly scrollBody = document.createElement('div');
  private readonly scrollText = document.createElement('div');
  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private hasPointer = false;
  private pointerX = 0;
  private pointerY = 0;
  private pointerTrusted = false;
  private actor: Actor | null = null;
  private target: number | OrbReadoutKey | null = null;
  private mouseDown = false;
  private orbReadout?: OrbReadout;
  private skillId = '';
  private revealAt = 0;
  private refreshAt = 0;
  private html = '';
  private wasInspecting = false;
  private isPlaced = false;
  private placedX = NaN;
  private placedY = NaN;
  private placedW = NaN;
  private placedTipY = NaN;
  private viewportWidth = 0;
  private viewportHeight = 0;
  private lastLeftCss = '';
  private lastBottomCss = '';
  private lastSpaceCss = '';
  private scrollAnim: Animation | null = null;
  private scrollDuration = 0;
  private scrollKey = '';
  private manualScroll = false;
  private hasScrollOffset = false;
  private cachedLineHeight = 0;
  private readonly reading = new TooltipReadingIdle(() => this.resumeReading(), () => this.scrollAnim?.pause());

  constructor(canvas: HTMLCanvasElement,
    private inspectAt: (x: number, y: number, trustedCanvasHit: boolean) => { world: World; target: HotbarHoverTarget } | null,
    private describe: (actor: Actor, skill: SkillInstance) => TooltipContent,
    private clusters?: () => readonly HudRect[]) {
    this.card.id = 'hotbar-tooltip';
    this.card.className = 'tooltip hidden';
    this.card.setAttribute('role', 'tooltip');
    this.card.style.transformOrigin = 'bottom left';
    this.card.style.setProperty('--tt-hud-max', `${TIP_CFG.hudMaxHeightPx}px`);
    this.titleEl.className = 'tt-title';
    this.scrollBody.className = 'tt-scroll-body';
    this.scrollText.className = 'tt-scroll-text';
    this.scrollBody.append(this.scrollText);
    document.body.append(this.card);

    const leave = () => {
      this.hasPointer = false;
      this.pointerTrusted = false;
      this.clear();
    };
    const track = (e: PointerEvent) => {
      if (!e.isTrusted) return; // A controller's synthetic menu pointer cannot inspect the play surface.
      if (e.pointerType !== 'mouse') { leave(); return; }
      this.mouseDown = e.buttons !== 0;
      if (e.clientX !== this.pointerX || e.clientY !== this.pointerY || e.type === 'pointerdown') this.reading.activity();
      this.hasPointer = true;
      this.pointerX = e.clientX;
      this.pointerY = e.clientY;
      this.pointerTrusted = true;
      if (this.target !== null) {
        const hit = this.inspectAt(e.clientX, e.clientY, true);
        if (!hit || hit.world.localSeat.actor !== this.actor || targetKey(hit.target) !== this.target) this.clear();
      }
    };
    canvas.addEventListener('pointerenter', track);
    canvas.addEventListener('pointermove', track);
    canvas.addEventListener('pointerup', track);
    canvas.addEventListener('pointerdown', track);
    canvas.addEventListener('pointerleave', leave);
    canvas.addEventListener('pointercancel', leave);
    window.addEventListener('blur', leave);
    onInspectionChange(() => { this.refreshAt = 0; });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) leave();
    });
    this.reducedMotion.addEventListener('change', () => {
      this.scrollKey = '';
      if (this.isPlaced && this.scrollBody.parentElement === this.card) {
        this.applyScroll(this.scrollBody.clientWidth, this.scrollBody.clientHeight, this.scrollText.offsetHeight, false, 0, this.scrollBody.scrollTop);
      }
    });
    canvas.addEventListener('wheel', e => {
      if (!this.isPlaced || this.scrollBody.parentElement !== this.card) return;
      const distance = this.scrollText.offsetHeight - this.scrollBody.clientHeight;
      if (distance < 2) return;
      this.reading.activity();
      if (!this.manualScroll) {
        const bodyRect = this.scrollBody.getBoundingClientRect();
        const textRect = this.scrollText.getBoundingClientRect();
        const scale = bodyRect.height / Math.max(1, this.scrollBody.offsetHeight) || 1;
        const offset = Math.max(0, Math.min(distance, (bodyRect.top - textRect.top) / scale));
        this.scrollAnim?.cancel();
        this.scrollAnim = null;
        this.scrollDuration = 0;
        this.scrollKey = '';
        this.manualScroll = true;
        if (this.scrollBody.dataset.manual !== 'true') this.scrollBody.dataset.manual = 'true';
        this.scrollBody.scrollTop = offset;
      }
      const step = e.deltaMode === WheelEvent.DOM_DELTA_PAGE ? this.scrollBody.clientHeight
        : e.deltaMode === WheelEvent.DOM_DELTA_LINE
          ? (this.cachedLineHeight ||= parseFloat(getComputedStyle(this.scrollBody).lineHeight) || 16)
          : 1;
      this.scrollBody.scrollTop += e.deltaY * step;
      this.hasScrollOffset = this.scrollBody.scrollTop > 0;
      e.preventDefault();
    }, { passive: false });
  }

  private ensureSkillFrame(): void {
    if (this.orbReadout || this.scrollBody.parentElement !== this.card) {
      this.orbReadout = undefined;
      this.card.replaceChildren(this.titleEl, this.scrollBody);
    }
  }

  private stopScroll(): void {
    this.reading.stop();
    if (this.scrollAnim) {
      this.scrollAnim.cancel();
      this.scrollAnim = null;
    }
    this.scrollDuration = 0;
    this.scrollKey = '';
    this.manualScroll = false;
    if ('overflow' in this.scrollBody.dataset) delete this.scrollBody.dataset.overflow;
    if ('manual' in this.scrollBody.dataset) delete this.scrollBody.dataset.manual;
  }

  private resetScrollTop(): void {
    if (this.hasScrollOffset) {
      this.scrollBody.scrollTop = 0;
      this.hasScrollOffset = false;
    }
  }

  private syncPlayState(): void {
    if (!this.scrollAnim) return;
    const shouldPlay = this.isPlaced && !this.card.classList.contains('hidden')
      && !document.hidden && !this.reducedMotion.matches && !this.manualScroll && this.reading.settled;
    if (shouldPlay) {
      if (this.scrollAnim.playState !== 'running') this.scrollAnim.play();
    } else if (this.scrollAnim.playState !== 'paused') {
      this.scrollAnim.pause();
    }
  }

  private resumeReading(): void {
    if (!this.isPlaced || document.hidden || this.reducedMotion.matches) return;
    if (!this.manualScroll) { this.syncPlayState(); return; }
    const offset = this.scrollBody.scrollTop;
    this.manualScroll = false;
    this.applyScroll(this.scrollBody.clientWidth, this.scrollBody.clientHeight, this.scrollText.offsetHeight, false, 0, offset);
  }

  private applyScroll(bodyW: number, bodyH: number, textH: number, opening: boolean, prevCycleRatio: number, prevTop: number): void {
    const rawDistance = Math.max(0, textH - bodyH);
    if (rawDistance < 2) {
      this.stopScroll();
      this.resetScrollTop();
      return;
    }
    if (this.scrollBody.dataset.overflow !== 'true') this.scrollBody.dataset.overflow = 'true';
    if (this.reducedMotion.matches) this.reading.stop();
    else this.reading.start();
    if (this.manualScroll && !opening) {
      if (this.scrollBody.dataset.manual !== 'true') this.scrollBody.dataset.manual = 'true';
      const clamped = Math.min(rawDistance, prevTop);
      this.scrollBody.scrollTop = clamped;
      this.hasScrollOffset = clamped > 0;
      return;
    }
    if ('manual' in this.scrollBody.dataset) delete this.scrollBody.dataset.manual;
    const reduced = this.reducedMotion.matches;
    const key = `${bodyW}|${bodyH}|${textH}|${reduced}`;
    if (!opening && this.scrollKey === key) {
      this.syncPlayState();
      return;
    }
    this.scrollKey = key;
    if (this.scrollAnim) {
      this.scrollAnim.cancel();
      this.scrollAnim = null;
    }
    this.scrollDuration = 0;
    this.resetScrollTop();
    if (reduced) return;

    const travelDistance = rawDistance + TIP_CFG.hudScrollTailPx;
    const top = TIP_CFG.hudScrollTopMs;
    const travel = Math.max(TIP_CFG.hudScrollMinTravelMs, (travelDistance / TIP_CFG.hudScrollPxPerSec) * 1000);
    const bottom = TIP_CFG.hudScrollBottomMs;
    const fade = TIP_CFG.hudScrollFadeMs;
    const duration = top + travel + bottom + fade * 2;
    const at = (t: number) => t / duration;
    const end = `translateY(-${travelDistance}px)`;
    this.scrollDuration = duration;
    this.scrollAnim = this.scrollText.animate([
      { transform: 'translateY(0)', opacity: 1, offset: 0 },
      { transform: 'translateY(0)', opacity: 1, offset: at(top) },
      { transform: end, opacity: 1, offset: at(top + travel) },
      { transform: end, opacity: 1, offset: at(top + travel + bottom) },
      { transform: end, opacity: 0, offset: at(duration - fade) },
      { transform: 'translateY(0)', opacity: 0, offset: at(duration - fade) + 0.00001 },
      { transform: 'translateY(0)', opacity: 1, offset: 1 },
    ], { duration, iterations: Infinity, easing: 'linear' });
    this.scrollAnim.pause();
    this.scrollAnim.currentTime = !opening && prevCycleRatio > 0 ? prevCycleRatio * duration
      : top + Math.min(rawDistance, prevTop) / travelDistance * travel;
    this.syncPlayState();
  }

  clear(): void {
    if (this.target === null) return;
    this.stopScroll();
    this.card.classList.add('hidden');
    this.actor = null;
    this.target = null;
    this.orbReadout = undefined;
    this.html = '';
    this.wasInspecting = false;
    this.isPlaced = false;
  }

  update(now: number): void {
    const trusted = this.pointerTrusted;
    this.pointerTrusted = false;
    if (!this.hasPointer) { this.clear(); return; }
    if (this.target === null && this.clusters) {
      const rects = this.clusters();
      let near = false;
      const px = this.pointerX, py = this.pointerY;
      for (let i = 0; i < rects.length; i++) {
        const c = rects[i];
        if (px >= c.x - 140 && px <= c.x + c.w + 140 && py >= c.y - 140 && py <= c.y + c.h + 140) {
          near = true;
          break;
        }
      }
      if (!near) return;
    }
    const hit = this.inspectAt(this.pointerX, this.pointerY, trusted);
    if (!hit) { this.clear(); return; }
    const { world, target: rect } = hit;
    const actor = world.localSeat.actor;
    const key = targetKey(rect);
    const skill = typeof key === 'number' ? actor.skills[key] : null;
    if (typeof key === 'number' && !skill) { this.clear(); return; }
    const skillId = skill?.def.id ?? '';
    if (this.target !== key || this.actor !== actor || this.skillId !== skillId) {
      this.clear();
      this.actor = actor;
      this.target = key;
      this.skillId = skillId;
      this.revealAt = now + TIP_CFG.hudIntentMs;
      this.refreshAt = this.revealAt;
    }
    if (now < this.revealAt) return;

    // A skill press clears the view for casting without restarting the hover clock.
    // An orb remains readable even while a mouse-bound skill is held.
    if (skill && this.mouseDown) {
      if (this.isPlaced) {
        this.reading.stop();
        this.scrollAnim?.pause();
        this.card.classList.add('hidden');
        this.isPlaced = false;
      }
      return;
    }
    let pendingScroll: { opening: boolean; prevCycleRatio: number; prevTop: number } | undefined;
    if (typeof key !== 'number') {
      if (!this.orbReadout) {
        this.stopScroll();
        this.orbReadout = new OrbReadout(this.card, key);
        this.card.classList.remove('tt-wide');
        this.isPlaced = false;
      }
      this.orbReadout.update(actor, world);
    } else if (skill && now >= this.refreshAt) {
      this.refreshAt = now + TIP_CFG.liveRefreshMs;
      const inspecting = inspectionGestureHeld();
      const modeSwitched = inspecting !== this.wasInspecting;
      this.wasInspecting = inspecting;
      const content = this.describe(actor, skill);
      const titleHtml = content.title ?? '';
      const bodyHtml = `<div class="tt-desc">${content.description}</div>`
        + (content.meta ? `<div class="tt-meta">${content.meta}</div>` : '');
      const html = `${titleHtml}\n${bodyHtml}`;
      const wantWide = !!content.wide;
      if (html !== this.html || this.card.classList.contains('tt-wide') !== wantWide) {
        const opening = !this.html || modeSwitched;
        const prevCycleRatio = !opening && this.scrollAnim && this.scrollDuration > 0 && typeof this.scrollAnim.currentTime === 'number'
          ? (this.scrollAnim.currentTime % this.scrollDuration) / this.scrollDuration : 0;
        const prevTop = !opening && this.manualScroll ? this.scrollBody.scrollTop : 0;
        this.ensureSkillFrame();
        this.html = html;
        if (this.titleEl.hidden !== !titleHtml) this.titleEl.hidden = !titleHtml;
        if (this.titleEl.innerHTML !== titleHtml) this.titleEl.innerHTML = titleHtml;
        replaceAbilityPanelHtml(this.scrollText, bodyHtml);
        this.card.classList.toggle('tt-wide', wantWide);
        if (opening) this.stopScroll();
        pendingScroll = { opening, prevCycleRatio, prevTop };
        this.isPlaced = false;
      }
    }
    const tipY = rect.tooltipY ?? rect.y;
    if (this.isPlaced && this.placedX === rect.x && this.placedY === rect.y && this.placedW === rect.w
      && this.placedTipY === tipY && this.viewportWidth === innerWidth && this.viewportHeight === innerHeight) return;

    // Phase 1: pre-measurement style writes.
    if (this.card.classList.contains('hidden')) this.card.classList.remove('hidden');
    const bottom = tipY - TIP_CFG.pad;
    const spaceCss = Math.max(0, bottom - TIP_CFG.edge) + 'px';
    if (this.lastSpaceCss !== spaceCss) {
      this.lastSpaceCss = spaceCss;
      this.card.style.setProperty('--tt-space', spaceCss);
    }
    const bottomCss = (innerHeight - bottom) + 'px';
    if (this.lastBottomCss !== bottomCss) {
      this.lastBottomCss = bottomCss;
      this.card.style.bottom = bottomCss;
    }

    // Phase 2: single unified layout read pass.
    const cardWidth = this.card.getBoundingClientRect().width;
    let bodyW = 0, bodyH = 0, textH = 0;
    if (typeof key === 'number' && this.scrollBody.parentElement === this.card) {
      bodyW = this.scrollBody.clientWidth;
      bodyH = this.scrollBody.clientHeight;
      textH = this.scrollText.offsetHeight;
    }

    // Phase 3: post-measurement style and compositor animation writes.
    this.isPlaced = true;
    this.placedX = rect.x;
    this.placedY = rect.y;
    this.placedW = rect.w;
    this.placedTipY = tipY;
    this.viewportWidth = innerWidth;
    this.viewportHeight = innerHeight;
    const left = Math.min(rect.x + (rect.w - cardWidth) / 2, innerWidth - cardWidth - TIP_CFG.edge);
    const leftCss = Math.max(TIP_CFG.edge, left) + 'px';
    if (this.lastLeftCss !== leftCss) {
      this.lastLeftCss = leftCss;
      this.card.style.left = leftCss;
    }
    if (typeof key === 'number') {
      const ratio = this.scrollDuration ? Number(this.scrollAnim?.currentTime ?? 0) % this.scrollDuration / this.scrollDuration : 0;
      this.applyScroll(bodyW, bodyH, textH, pendingScroll?.opening ?? false, pendingScroll?.prevCycleRatio ?? ratio,
        pendingScroll?.prevTop ?? (this.manualScroll ? this.scrollBody.scrollTop : 0));
    }
  }
}
