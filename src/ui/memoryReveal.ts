import type { Account } from '../meta/account';
import { skillMechanics, skillReferenceKey, supportReferenceKey } from '../meta/mechanics';
import type { Settings } from '../meta/settings';
import { MEMORY_UNLOCK_CFG, type MemoryKind, type MemoryUnlockDef } from '../data/memoryUnlocks';
import { SKILLS } from '../data/skills';
import { SUPPORTS } from '../data/supports';
import {
  activeMemoryBanners,
  bannerFeaturedLookup,
  bannerProgress,
  bannerResonanceShare,
  formatBannerCountdown,
  formatBannerWindowDate,
  fullBannerCycleDirectory,
  memoryBannerById,
  resolveSelectedMemoryBanner,
  selectMemoryBanner,
  upcomingWeeklyBanners,
} from '../meta/memoryBanners';
import {
  memoryDiscovered,
  memoryKey,
  memoryUnlockCandidates,
  memoryUnlockDef,
  type MemoryCandidate,
  type MemoryReceipt,
} from '../meta/memoryUnlocks';
import { INVEST_CFG } from '../meta/unlocks';
import { replaceAbilityPanelHtml } from '../render/abilityArtwork';
import { skillIconSvg } from '../render/skillIcons';
import { skillShowcaseMarkup } from '../showcase/host';
import { memoryBannerMotifSvg } from './memoryBannersView';
import { clearInspection, inspectionLink, inspectionOpen } from './inspectableTooltips';
import { syncInspectHost } from './inspectionMode';
import { mechanicProse, supportDescription } from './mechanicReference';
import { hideTooltip } from './tooltip';
import { Z_LADDER } from './zorder';
import { MEMORY_REVEAL_CFG as CFG } from './memoryRevealConfig';
import { memoryChanceLabel, memoryPoolOdds, memoryPresentation, memoryRevealReel } from './memoryRevealModel';
// Styles enter through main.ts so headless UI-helper imports remain valid.

const esc = (s: string | number): string => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const reducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function memoryDescriptionHtml(kind: MemoryKind, id: string, fallback: string): string {
  if (kind === 'support' && SUPPORTS[id]) return supportDescription(SUPPORTS[id]);
  if (kind === 'skill' && SKILLS[id]) return mechanicProse(SKILLS[id].description, skillMechanics(SKILLS[id]));
  return esc(fallback);
}

function memoryRefLinkHtml(kind: MemoryKind, id: string): string {
  if (kind === 'support' && SUPPORTS[id]) return ` · ${inspectionLink(supportReferenceKey(id), 'Inscription reference')}`;
  if (kind === 'skill' && SKILLS[id]) return ` · ${inspectionLink(skillReferenceKey(id), 'Art reference')}`;
  return '';
}

/** Live quote for continuing to unlock or partially invest from a Memory receipt. */
export interface MemoryRevealOffer {
  cost: number;
  totalCost: number;
  invested: number;
  available: number;
  currency: string;
  eligible: boolean;
  unavailable?: string;
}

/** The Vault quotes and commits each explicit purchase or partial pour; theater only reads its receipt. */
export interface MemoryRevealContinuation {
  offer: () => MemoryRevealOffer;
  purchase: () => { receipt: MemoryReceipt; pool: readonly MemoryCandidate[] } | undefined;
  invest: (amount: number, syncSave: boolean) => {
    poured: number;
    awarded?: { receipt: MemoryReceipt; pool: readonly MemoryCandidate[] };
  };
}

export interface MemoryVaultCallbacks {
  onSelectBanner?: (bannerId: string) => void;
  onToggleExpand?: () => void;
}

/** Receipt reader, never an economy writer. Each opening owns its timers,
 * input boundary, focus return and showcase mounts. */
export class MemoryReveal {
  private root: HTMLDivElement | null = null;
  private owner: HTMLElement | null = null;
  private returnFocus: (() => HTMLElement | null) | null = null;
  private ownerWasInert = false;
  private timer = 0;
  private animation: Animation | null = null;
  private observer: MutationObserver | null = null;
  private reveal: (() => void) | null = null;
  private changedAt = 0;
  private previewCleanup: (() => void) | null = null;
  private stopPreview: (() => void) | null = null;
  private nextPressCleanup: (() => void) | null = null;
  private motion = window.matchMedia('(prefers-reduced-motion: reduce)');

  constructor(private settings: () => Settings, private saveSettings: () => void) {}
  get isOpen(): boolean { return !!this.root; }

  bindVault(root: HTMLElement, account: Account, defs: MemoryUnlockDef[], callbacks?: MemoryVaultCallbacks): void {
    const foot = root.querySelector<HTMLElement>('[data-memory-foot]');
    if (foot) {
      foot.innerHTML = `<label class="vault-foot-reveal"><span class="vault-foot-reveal-label">Memory reveals</span><select data-memory-mode aria-label="Memory reveal mode">
        <option value="cinematic">Cinematic</option><option value="instant">Instant</option></select></label>`;
      const mode = foot.querySelector<HTMLSelectElement>('[data-memory-mode]')!;
      mode.value = this.settings().memoryReveal;
      mode.onchange = () => {
        this.settings().memoryReveal = mode.value === 'instant' ? 'instant' : 'cinematic';
        this.saveSettings();
      };
    }

    root.querySelectorAll<HTMLButtonElement>('[data-memory-pool]').forEach(button => {
      button.onclick = () => {
        const id = button.dataset.memoryPool ?? '';
        const def = defs.find(d => d.id === id) ?? memoryUnlockDef(id);
        if (!def || (def.tier === 'secondary' && !MEMORY_UNLOCK_CFG.secondary.vault)) return;
        this.showPool(root, account, def, () =>
          root.querySelector<HTMLElement>(`[data-memory-pool="${CSS.escape(def.id)}"]`));
      };
    });

    root.querySelectorAll<HTMLButtonElement>('[data-memory-review]').forEach(button => {
      button.onclick = () => {
        const id = button.dataset.memoryReview ?? '';
        const receipt = account.memoryReceipts[id];
        if (!receipt || (receipt.tier === 'secondary' && !MEMORY_UNLOCK_CFG.secondary.vault)) return;
        this.showReceipt(root, receipt, [], false, () =>
          root.querySelector<HTMLElement>(`[data-memory-review="${CSS.escape(id)}"]`), undefined, account);
      };
    });

    root.querySelectorAll<HTMLButtonElement>('[data-banner-select]').forEach(button => {
      button.onclick = () => {
        const id = button.dataset.bannerSelect;
        if (!id || id === resolveSelectedMemoryBanner(account).def.id) return;
        selectMemoryBanner(account, id);
        callbacks?.onSelectBanner?.(id);
      };
    });

    root.querySelectorAll<HTMLButtonElement>('[data-banner-inspect]').forEach(button => {
      button.onclick = () => {
        const raw = button.dataset.bannerInspect ?? '';
        const sep = raw.indexOf(':');
        if (sep < 0) return;
        const kind = raw.slice(0, sep) as MemoryKind;
        const id = raw.slice(sep + 1);
        if (kind !== 'skill' && kind !== 'support') return;
        const bannerId = button.dataset.bannerSource;
        this.showSpotlight(root, account, kind, id, bannerId, () =>
          root.querySelector<HTMLElement>(`[data-banner-inspect="${CSS.escape(raw)}"]`));
      };
    });

    root.querySelectorAll<HTMLButtonElement>('[data-banner-expand]').forEach(button => {
      button.onclick = () => {
        callbacks?.onToggleExpand?.();
      };
    });

    root.querySelectorAll<HTMLButtonElement>('[data-memory-schedule]').forEach(button => {
      button.onclick = () => {
        this.showSchedule(root, account, callbacks, () =>
          root.querySelector<HTMLElement>('[data-memory-schedule]'));
      };
    });
  }

  celebrate(
    owner: HTMLElement,
    receipt: MemoryReceipt,
    pool: readonly MemoryCandidate[],
    purchaseId: string,
    continuation?: MemoryRevealContinuation,
    account?: Account,
  ): boolean {
    if (this.settings().memoryReveal === 'instant') return false;
    this.showReceipt(owner, { ...receipt }, pool, !reducedMotion(), () =>
      owner.querySelector<HTMLElement>(`[data-invest="${CSS.escape(purchaseId)}"]`)
      ?? owner.querySelector<HTMLElement>(`[data-memory-review="${CSS.escape(purchaseId)}"]`), continuation, account);
    return true;
  }

  close = (): void => {
    this.clearRoll();
    this.previewCleanup?.(); this.previewCleanup = null; this.stopPreview = null;
    this.observer?.disconnect(); this.observer = null;
    this.motion.removeEventListener('change', this.onMotion);
    window.removeEventListener('keydown', this.onKey, true);
    window.removeEventListener('focusin', this.onFocus, true);
    if (this.root) clearInspection(this.root);
    this.root?.remove(); this.root = null;
    const owner = this.owner;
    if (owner) owner.inert = this.ownerWasInert;
    const mode = owner?.querySelector<HTMLSelectElement>('[data-memory-mode]');
    if (mode) mode.value = this.settings().memoryReveal;
    const target = this.returnFocus?.();
    if (owner?.isConnected && !owner.classList.contains('hidden') && target?.isConnected) target.focus({ preventScroll: true });
    this.owner = null; this.returnFocus = null;
  };

  private clearRoll(): void {
    this.nextPressCleanup?.(); this.nextPressCleanup = null;
    window.clearTimeout(this.timer); this.timer = 0;
    if (this.animation) { this.animation.onfinish = null; this.animation.cancel(); this.animation = null; }
    this.reveal = null;
  }

  private onMotion = (): void => { if (this.motion.matches) { this.reveal?.(); this.stopPreview?.(); } };
  private onFocus = (e: FocusEvent): void => {
    if (!this.root || !(e.target instanceof Node)) return;
    if (this.root.contains(e.target) || (e.target instanceof Element && e.target.closest('.inspection-tooltip'))) return;
    this.focusFirst();
  };
  private focusFirst(): void { this.root?.querySelector<HTMLElement>('button:not(:disabled), input, select')?.focus({ preventScroll: true }); }
  private onKey = (e: KeyboardEvent): void => {
    if (!this.root) return;
    if (inspectionOpen() && (e.key === 'Escape' || (e.target as Element)?.closest?.('.inspection-tooltip'))) return;
    // Includes synthetic Escape from the controller. Keyup still clears the
    // game's held keys. Repeated Enter/Space cannot skip and then dismiss.
    e.stopImmediatePropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      if (!e.repeat && (this.reveal || performance.now() - this.changedAt >= CFG.settleGuardMs)) {
        if (this.reveal) this.reveal(); else this.close();
      }
    } else if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
    else if (e.key === 'Tab') {
      const items = [...this.root.querySelectorAll<HTMLElement>('button:not(:disabled), input, select, [tabindex="0"]')].filter(el => el.getClientRects().length);
      const i = items.indexOf(document.activeElement as HTMLElement);
      if (i < 0 || (e.shiftKey ? i === 0 : i === items.length - 1)) {
        e.preventDefault(); items[e.shiftKey ? items.length - 1 : 0]?.focus();
      }
    }
  };

  private open(owner: HTMLElement, focus: () => HTMLElement | null): HTMLDivElement {
    this.close(); hideTooltip();
    this.owner = owner; this.ownerWasInert = owner.inert; owner.inert = true; this.returnFocus = focus;
    const root = document.createElement('div');
    root.className = 'memory-reveal'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'memory-reveal-title'); root.style.zIndex = String(Z_LADDER.cover);
    this.root = root; document.body.appendChild(root); syncInspectHost(root); this.changedAt = performance.now();
    root.addEventListener('click', e => {
      if (!this.reveal || this.root !== root) return;
      // Preferences keep their own change/skip behavior. Consume every other
      // animation click before replacing its target with result controls.
      if (e.target instanceof Element && e.target.closest('label')) return;
      e.preventDefault(); e.stopImmediatePropagation(); this.reveal();
    }, true);
    window.addEventListener('keydown', this.onKey, true);
    window.addEventListener('focusin', this.onFocus, true);
    this.motion.addEventListener('change', this.onMotion);
    this.observer = new MutationObserver(() => { if (!owner.isConnected || owner.classList.contains('hidden')) this.close(); });
    this.observer.observe(owner, { attributes: true, attributeFilter: ['class'] });
    return root;
  }

  private mountSkillPreview(root: HTMLElement, skillId: string | undefined): void {
    let playing = !!skillId && this.settings().memoryPreview && !reducedMotion();
    const preview = (): void => {
      this.previewCleanup?.(); this.previewCleanup = null;
      const seat = root.querySelector<HTMLElement>('[data-memory-preview]');
      if (!seat) return;
      if (!skillId) { seat.innerHTML = '<p class="memory-subtitle">A new possibility for your build</p>'; return; }
      seat.innerHTML = `${playing ? `<div class="memory-preview-stage" data-memory-preview-state="loading">${skillShowcaseMarkup({ skillId })}<p class="memory-preview-loading" role="status">Preparing art preview…</p><p class="memory-preview-fallback" role="status">Preview unavailable. This Memory remains unlocked.</p></div>` : ''}
        <button data-memory-play aria-pressed="${playing}">${playing ? 'Pause' : 'Play'} art preview</button>`;
      seat.querySelector<HTMLButtonElement>('[data-memory-play]')!.onclick = () => { playing = !playing; preview(); seat.querySelector<HTMLButtonElement>('button')?.focus(); };
      if (playing) {
        const stage = seat.querySelector<HTMLElement>('.memory-preview-stage')!;
        const host = stage.querySelector<HTMLElement>('.skill-showcase');
        const read = (): void => {
          stage.dataset.memoryPreviewState = !host || host.hasAttribute('data-showcase-empty') ? 'unavailable'
            : host.hasAttribute('data-showcase-ready') ? 'ready' : stage.dataset.memoryPreviewState;
        };
        const observer = new MutationObserver(read);
        if (host) observer.observe(host, { attributes: true, attributeFilter: ['data-showcase-empty', 'data-showcase-ready'] });
        const timer = window.setTimeout(() => { if (stage.dataset.memoryPreviewState === 'loading') stage.dataset.memoryPreviewState = 'unavailable'; }, CFG.previewWaitMs);
        this.previewCleanup = () => { window.clearTimeout(timer); observer.disconnect(); };
        read();
      }
    };
    this.stopPreview = () => { if (playing) { playing = false; preview(); } };
    root.querySelector<HTMLInputElement>('[data-memory-autoplay]')?.addEventListener('change', e => {
      this.settings().memoryPreview = (e.target as HTMLInputElement).checked; this.saveSettings();
      playing = this.settings().memoryPreview && !reducedMotion(); preview();
    });
    preview();
  }

  private showReceipt(
    owner: HTMLElement,
    receipt: MemoryReceipt,
    pool: readonly MemoryCandidate[],
    animate: boolean,
    focus: () => HTMLElement | null,
    continuation?: MemoryRevealContinuation,
    account?: Account,
  ): void {
    const root = this.open(owner, focus), tier = CFG.tiers[receipt.tier];
    const banner = memoryBannerById(receipt.bannerId);
    const accent = banner && banner.cadence !== 'standard' ? banner.palette.accent : tier.color;
    root.style.setProperty('--memory-accent', accent);
    const finish = (): void => {
      if (this.root !== root) return;
      this.clearRoll(); this.changedAt = performance.now(); root.dataset.phase = 'result';
      this.result(root, receipt, continuation, account);
    };
    if (!animate) { finish(); return; }
    const reel = memoryRevealReel(receipt, pool);
    const lookup = banner && banner.cadence !== 'standard' ? bannerFeaturedLookup(banner) : null;
    root.dataset.phase = 'rolling';
    const eyebrowContext = banner && banner.cadence !== 'standard'
      ? banner.title.toUpperCase()
      : receipt.tier === 'secondary' ? 'AWAKENING' : 'DISCOVERY';
    root.innerHTML = `<section class="memory-reveal-box${receipt.featured ? ' is-featured-hit' : ''}">
      <div class="memory-eyebrow">THE VAULT / ${esc(eyebrowContext)}</div>
      <h1 id="memory-reveal-title">${esc(tier.rolling)}</h1>
      <p class="memory-subtitle">One permanent unlock · No duplicates · Click anywhere to reveal</p>
      <div class="memory-orbit" aria-hidden="true"><i></i><i></i><span>${banner ? memoryBannerMotifSvg(banner.motif, 68, 'memory-orbit-motif') : '✧'}</span></div>
      <div class="memory-reel" aria-hidden="true"><div class="memory-reel-track">${reel.cards.map(card => {
        const face = memoryPresentation(card);
        const ref = lookup?.get(memoryKey(card.kind, card.id));
        const isSpot = !!(ref?.spotlight || (card as { spotlight?: boolean }).spotlight);
        const isFeat = !!(ref || (card as { featured?: boolean }).featured);
        const badge = isSpot ? '<em class="memory-reel-badge spotlight">★ HEADLINER</em>'
          : isFeat ? '<em class="memory-reel-badge">✦ FEATURED</em>' : '';
        return `<div class="memory-reel-card${isFeat ? ' featured' : ''}${isSpot ? ' spotlight' : ''}" style="--card-color:${esc(face.color)}">${badge}${skillIconSvg(face.face, 48)}<span>${esc(face.name)}</span><small>${card.kind === 'skill' ? 'ART' : 'INSCRIPTION'}</small></div>`;
      }).join('')}</div><div class="memory-reel-marker"></div></div>
      <div class="memory-reveal-footer"><label><input type="checkbox" data-memory-instant> Use Instant next time</label>
        <button data-memory-skip>Skip reveal</button></div></section>`;
    root.style.setProperty('--memory-card-width', `${CFG.cardWidth}px`);
    root.style.setProperty('--memory-card-gap', `${CFG.cardGap}px`);
    this.reveal = finish;
    root.querySelector<HTMLButtonElement>('[data-memory-skip]')!.onclick = finish;
    root.querySelector<HTMLInputElement>('[data-memory-instant]')!.onchange = e => {
      this.settings().memoryReveal = (e.target as HTMLInputElement).checked ? 'instant' : 'cinematic';
      this.saveSettings(); finish();
    };
    const end = -CFG.cardWidth / 2 - reel.landing * (CFG.cardWidth + CFG.cardGap);
    this.animation = root.querySelector<HTMLElement>('.memory-reel-track')!.animate([
      { transform: `translateX(${-CFG.cardWidth / 2}px)` }, { transform: `translateX(${end}px)` },
    ], { duration: CFG.durationMs, easing: 'cubic-bezier(.12,.62,.12,1)', fill: 'forwards' });
    this.animation.onfinish = finish;
    // A background tab or interrupted animation still reaches its receipt.
    this.timer = window.setTimeout(finish, CFG.durationMs + 150);
    root.querySelector<HTMLButtonElement>('[data-memory-skip]')!.focus();
  }

  private result(root: HTMLElement, receipt: MemoryReceipt, continuation?: MemoryRevealContinuation, account?: Account): void {
    const face = memoryPresentation(receipt), tier = CFG.tiers[receipt.tier];
    const banner = memoryBannerById(receipt.bannerId);
    const prog = banner && account && banner.cadence !== 'standard' ? bannerProgress(account, banner) : null;
    const nextSharePct = banner && account && banner.cadence !== 'standard' && !prog?.completed
      ? Math.round(bannerResonanceShare(banner, account.memoryBannerPity ?? 0) * 100)
      : null;

    const bannerCallout = banner && banner.cadence !== 'standard'
      ? receipt.featured
        ? `<div class="memory-banner-hit${receipt.spotlight ? ' spotlight' : ''}">
            <span>${receipt.spotlight ? '★ BANNER HEADLINER UNLOCKED' : '✦ FEATURED BANNER UNLOCK'}</span>
            <small>${esc(banner.title)}${prog ? ` · ${prog.owned}/${prog.total} Claimed` : ''}</small>
          </div>`
        : nextSharePct !== null
          ? `<div class="memory-banner-pity">
              <span>◆ Banner Resonance Charged</span>
              <small>${esc(banner.title)} next roll: <b>${nextSharePct === 100 ? '100% Guaranteed Featured!' : `${nextSharePct}% Featured Rate-Up`}</b></small>
            </div>`
          : ''
      : '';

    root.innerHTML = `<section class="memory-reveal-box${receipt.featured ? ' is-featured-hit' : ''}">
      <div class="memory-eyebrow">THE VAULT / ${esc((banner && banner.cadence !== 'standard' ? banner.title : tier.title).toUpperCase())} / #${receipt.sequence}</div>
      ${bannerCallout}
      <div class="memory-result-grid"><div class="memory-result-art">
        <div class="memory-emblem${receipt.featured ? ' featured' : ''}" style="--card-color:${esc(face.color)}" aria-hidden="true">${skillIconSvg(face.face, 94)}</div>
        <div data-memory-preview></div></div><div class="memory-result-copy">
        <div class="memory-kind">${receipt.kind === 'skill' ? 'ART' : 'INSCRIPTION'}${receipt.spotlight ? ' · ★ HEADLINER' : receipt.featured ? ' · ✦ FEATURED' : ''}${memoryRefLinkHtml(receipt.kind, receipt.id)}</div>
        <h1 id="memory-reveal-title">${esc(face.name)}</h1>
        <p class="memory-description">${memoryDescriptionHtml(receipt.kind, receipt.id, face.description)}</p>
        <div class="memory-tags">${face.tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>
        <div class="memory-benefit"><span aria-hidden="true">✦</span><p>${esc(tier.benefit)}</p></div>
        <p class="memory-note">${esc(tier.note)}</p>
        ${receipt.kind === 'support' ? '<p class="memory-note">Inscribe this inscription onto a compatible art to mutate how it plays.</p>' : ''}
      </div></div>
      <div class="memory-reveal-footer"><div class="memory-preferences">
        <label><input type="checkbox" data-memory-instant ${this.settings().memoryReveal === 'instant' ? 'checked' : ''}> Use Instant next time</label>
        ${face.skillId ? `<label><input type="checkbox" data-memory-autoplay ${this.settings().memoryPreview ? 'checked' : ''}> Autoplay art previews</label>` : ''}
      </div><div class="memory-result-actions">
        ${continuation ? '<div class="memory-next"><button type="button" data-memory-next aria-describedby="memory-next-note"></button><div class="memory-next-bar" data-memory-next-bar aria-hidden="true"><i></i></div><p id="memory-next-note" class="memory-note" role="status"></p></div>' : ''}
        <button data-memory-done>Return to Vault</button></div></div>
      <div class="memory-sr" role="status">${esc(tier.title)}: ${esc(face.name)}. ${esc(tier.benefit)}</div>
      </section>`;
    const done = root.querySelector<HTMLButtonElement>('[data-memory-done]')!;
    done.onclick = e => { if (this.root === root && e.detail < 2 && performance.now() - this.changedAt >= CFG.settleGuardMs) this.close(); };
    if (continuation) {
      const next = root.querySelector<HTMLButtonElement>('[data-memory-next]')!;
      const barTrack = root.querySelector<HTMLElement>('[data-memory-next-bar]')!;
      const barFill = barTrack.querySelector<HTMLElement>('i')!;
      const note = root.querySelector<HTMLElement>('#memory-next-note')!;
      let pressActive = false;
      let suppressClickUntil = 0;
      const openAwarded = (awarded: { receipt: MemoryReceipt; pool: readonly MemoryCandidate[] }): void => {
        const owner = this.owner, focus = this.returnFocus;
        if (!owner?.isConnected || owner.classList.contains('hidden') || !focus) return;
        this.showReceipt(owner, awarded.receipt, awarded.pool,
          this.settings().memoryReveal !== 'instant' && !reducedMotion(), focus, continuation, account);
      };
      const refreshOffer = (): MemoryRevealOffer => {
        const offer = continuation.offer();
        const pct = offer.totalCost > 0 ? Math.min(100, Math.round((offer.invested / offer.totalCost) * 100)) : 0;
        barFill.style.width = `${pct}%`;
        barTrack.classList.toggle('has-progress', offer.invested > 0);
        if (!offer.eligible) {
          next.textContent = `${tier.again} · ${offer.cost} ${offer.currency}`;
          next.disabled = true;
          next.removeAttribute('title');
          note.textContent = offer.unavailable ?? 'No eligible Memories available.';
        } else if (offer.available >= offer.cost) {
          next.textContent = `${tier.again} · ${offer.cost} ${offer.currency}`;
          next.disabled = false;
          next.title = 'Unlock another Memory right away';
          note.textContent = offer.invested > 0 && offer.cost > 0
            ? `${offer.invested}/${offer.totalCost} invested · ${offer.available} ${offer.currency} available`
            : offer.available > 0 ? `${offer.available} ${offer.currency} available` : '';
        } else if (offer.available > 0) {
          next.textContent = `${tier.investAgain} · ${offer.available} ${offer.currency}`;
          next.disabled = false;
          next.title = 'Click to invest remaining Essence · Hold to pour incrementally';
          note.textContent = offer.invested > 0
            ? `${offer.invested}/${offer.totalCost} invested · ${offer.cost} more ${offer.currency} needed`
            : `${offer.cost} ${offer.currency} needed · invest what you carry`;
        } else {
          next.textContent = `${tier.again} · ${offer.cost} ${offer.currency}`;
          next.disabled = true;
          next.removeAttribute('title');
          note.textContent = offer.invested > 0
            ? `${offer.invested}/${offer.totalCost} invested · ${offer.cost} more ${offer.currency} needed.`
            : `${offer.cost} more ${offer.currency} needed.`;
        }
        return offer;
      };
      const activateClickOrTap = (): void => {
        const owner = this.owner, focus = this.returnFocus;
        if (!owner?.isConnected || owner.classList.contains('hidden') || !focus) return;
        const offer = refreshOffer();
        if (!offer.eligible || next.disabled) return;
        if (offer.available >= offer.cost) {
          next.disabled = true;
          const awarded = continuation.purchase();
          if (!awarded) { refreshOffer(); return; }
          openAwarded(awarded);
          return;
        }
        if (offer.available > 0) {
          const res = continuation.invest(offer.available, true);
          if (res.awarded) { openAwarded(res.awarded); return; }
          refreshOffer();
        }
      };
      next.addEventListener('pointerdown', e => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        if (this.root !== root || pressActive || performance.now() - this.changedAt < CFG.settleGuardMs) return;
        const owner = this.owner;
        if (!owner?.isConnected || owner.classList.contains('hidden')) return;
        const initial = refreshOffer();
        if (!initial.eligible || initial.available <= 0 || initial.available >= initial.cost) return;
        e.preventDefault();
        pressActive = true;
        const pointerId = e.pointerId;
        try { next.setPointerCapture(pointerId); } catch { /* best-effort */ }
        let held = false;
        let pouredTotal = 0;
        let holdTimer = 0;
        let pourTimer = 0;
        let settled = false;
        const stopTimers = (): void => {
          if (holdTimer) { window.clearTimeout(holdTimer); holdTimer = 0; }
          if (pourTimer) { window.clearInterval(pourTimer); pourTimer = 0; }
        };
        const finishPress = (): void => {
          stopTimers();
          window.removeEventListener('pointerup', onPointerEnd, true);
          window.removeEventListener('pointercancel', onPointerEnd, true);
          window.removeEventListener('blur', onBlur);
          pressActive = false;
          if (this.nextPressCleanup === abortPress) this.nextPressCleanup = null;
        };
        const settleHold = (awarded?: { receipt: MemoryReceipt; pool: readonly MemoryCandidate[] }): void => {
          if (settled) return;
          settled = true;
          stopTimers();
          if (awarded) { finishPress(); openAwarded(awarded); return; }
          if (pouredTotal > 0) continuation.invest(0, true);
          refreshOffer();
        };
        const abortPress = (): void => {
          const wasPouring = held && !settled && pouredTotal > 0;
          finishPress();
          if (wasPouring) { settled = true; continuation.invest(0, true); }
        };
        const beginPour = (): void => {
          holdTimer = 0;
          if (this.root !== root || !this.owner?.isConnected || this.owner.classList.contains('hidden')) {
            finishPress(); return;
          }
          held = true;
          let rate = INVEST_CFG.baseRate;
          let frac = INVEST_CFG.tapAmount;
          let last = performance.now();
          const stepPour = (dt: number): boolean => {
            if (this.root !== root || !this.owner?.isConnected || this.owner.classList.contains('hidden')) {
              settleHold(); return true;
            }
            if (dt > 0) {
              rate = Math.min(INVEST_CFG.maxRate, rate * Math.pow(INVEST_CFG.accel, dt));
              frac += rate * dt;
            }
            const whole = Math.floor(frac);
            if (whole < 1) return false;
            frac -= whole;
            const res = continuation.invest(whole, false);
            pouredTotal += res.poured;
            if (res.awarded) { settleHold(res.awarded); return true; }
            const fresh = refreshOffer();
            if (res.poured < whole || fresh.available <= 0) { settleHold(); return true; }
            return false;
          };
          if (stepPour(0)) return;
          pourTimer = window.setInterval(() => {
            const now = performance.now();
            const dt = (now - last) / 1000;
            last = now;
            stepPour(dt);
          }, INVEST_CFG.tickMs);
        };
        const onPointerEnd = (ev: PointerEvent): void => {
          if (ev.pointerId !== pointerId) return;
          const wasHeld = held;
          finishPress();
          suppressClickUntil = performance.now() + 450;
          if (!wasHeld) {
            if (ev.type === 'pointercancel' || this.root !== root) return;
            activateClickOrTap();
            return;
          }
          settleHold();
        };
        const onBlur = (): void => {
          const wasHeld = held;
          finishPress();
          if (wasHeld) settleHold();
        };
        this.nextPressCleanup = abortPress;
        holdTimer = window.setTimeout(beginPour, INVEST_CFG.holdDelayMs);
        window.addEventListener('pointerup', onPointerEnd, true);
        window.addEventListener('pointercancel', onPointerEnd, true);
        window.addEventListener('blur', onBlur);
      });
      next.onclick = e => {
        if (pressActive || performance.now() < suppressClickUntil) return;
        if (this.root !== root || e.detail > 1 || performance.now() - this.changedAt < CFG.settleGuardMs) return;
        activateClickOrTap();
      };
      refreshOffer();
    }
    root.querySelector<HTMLInputElement>('[data-memory-instant]')!.onchange = e => {
      this.settings().memoryReveal = (e.target as HTMLInputElement).checked ? 'instant' : 'cinematic'; this.saveSettings();
      const mode = this.owner?.querySelector<HTMLSelectElement>('[data-memory-mode]');
      if (mode) mode.value = this.settings().memoryReveal;
    };
    this.mountSkillPreview(root, face.skillId);
    done.focus();
  }

  /** Interactive Spotlight Preview when clicking any Featured Art/Inscription on a Banner. */
  private showSpotlight(
    owner: HTMLElement,
    account: Account,
    kind: MemoryKind,
    id: string,
    bannerId: string | undefined,
    focus: () => HTMLElement | null,
    returnView?: { label: string; reopen: () => void },
  ): void {
    const root = this.open(owner, focus);
    const face = memoryPresentation({ kind, id });
    const banner = memoryBannerById(bannerId) ?? resolveSelectedMemoryBanner(account).def;
    const ref = bannerFeaturedLookup(banner).get(memoryKey(kind, id));
    const owned = memoryDiscovered(account, kind, id);
    const discovery = memoryUnlockDef('memory_discovery');
    const isBannerActive = activeMemoryBanners().some(b => b.def.id === banner.id);
    const pool = discovery && isBannerActive ? memoryUnlockCandidates(account, discovery, { bannerId: banner.id }) : [];
    const chance = memoryPoolOdds(pool).find(c => c.kind === kind && c.id === id)?.chance;

    root.dataset.phase = 'spotlight';
    root.style.setProperty('--memory-accent', banner.palette.accent);
    root.innerHTML = `<section class="memory-reveal-box">
      <div class="memory-eyebrow">BANNER SPOTLIGHT / ${esc(banner.title.toUpperCase())}</div>
      <div class="memory-result-grid">
        <div class="memory-result-art">
          <div class="memory-emblem featured" style="--card-color:${esc(face.color)}" aria-hidden="true">${skillIconSvg(face.face, 94)}</div>
          <div data-memory-preview></div>
        </div>
        <div class="memory-result-copy">
          <div class="memory-kind">${kind === 'skill' ? 'ART' : 'INSCRIPTION'}${ref?.spotlight ? ' · ★ BANNER HEADLINER' : ref ? ' · ✦ FEATURED RATE-UP' : ''}${memoryRefLinkHtml(kind, id)}</div>
          <h1 id="memory-reveal-title">${esc(face.name)}</h1>
          <p class="memory-description">${memoryDescriptionHtml(kind, id, face.description)}</p>
          <div class="memory-tags">${face.tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>
          <div class="memory-benefit">
            <span aria-hidden="true">${owned ? '✓' : '✦'}</span>
            <p>${owned
              ? 'Already unlocked in your account’s permanent find &amp; selection pools.'
              : chance !== undefined
                ? `Next-roll unlock chance on ${esc(banner.title)}: ${memoryChanceLabel(chance)}`
                : `Featured on ${esc(banner.title)} when this Banner rotates into the Vault.`}</p>
          </div>
          <p class="memory-note">${kind === 'support'
            ? 'Inscribe this inscription onto a compatible art to mutate how it plays.'
            : 'Previewing spends no Mortal Essence. Unlocking adds this Art permanently to your drop &amp; selection pools.'}</p>
        </div>
      </div>
      <div class="memory-reveal-footer">
        <div class="memory-preferences">
          ${face.skillId ? `<label><input type="checkbox" data-memory-autoplay ${this.settings().memoryPreview ? 'checked' : ''}> Autoplay art previews</label>` : ''}
        </div>
        <div class="memory-result-actions">
          ${returnView ? `<button type="button" data-spotlight-back>${esc(returnView.label)}</button>` : ''}
          <button data-memory-done>${returnView ? 'Return to Vault' : 'Return to Banner'}</button>
        </div>
      </div>
    </section>`;
    const backBtn = root.querySelector<HTMLButtonElement>('[data-spotlight-back]');
    if (backBtn && returnView) backBtn.onclick = () => returnView.reopen();
    const done = root.querySelector<HTMLButtonElement>('[data-memory-done]')!;
    done.onclick = this.close;
    this.mountSkillPreview(root, face.skillId);
    (backBtn ?? done).focus();
  }

  /** Full Featured Roster preview for any active or upcoming Playstyle Banner. */
  private showBannerRoster(
    owner: HTMLElement,
    account: Account,
    bannerId: string,
    callbacks: MemoryVaultCallbacks | undefined,
    focus: () => HTMLElement | null,
    scheduleState?: { query: string; showAll: boolean },
  ): void {
    const nowMs = Date.now();
    const entry = fullBannerCycleDirectory(nowMs).find(d => d.banner.id === bannerId);
    if (!entry) return;
    const { banner } = entry;
    const root = this.open(owner, focus);
    const prog = bannerProgress(account, banner);
    const currentId = resolveSelectedMemoryBanner(account, nowMs).def.id;
    const isSel = entry.activeNow && banner.id === currentId;
    const sorted = [...prog.items].sort((a, b) => Number(!!b.spotlight) - Number(!!a.spotlight));
    const discovery = memoryUnlockDef('memory_discovery');
    const oddsMap = new Map<string, number>();
    if (entry.activeNow && discovery) {
      for (const row of memoryPoolOdds(memoryUnlockCandidates(account, discovery, { bannerId: banner.id, nowMs }))) {
        oddsMap.set(memoryKey(row.kind, row.id), row.chance);
      }
    }

    const windowLabel = entry.activeNow
      ? entry.lane === 'special'
        ? `Active Debut · Ends in ${formatBannerCountdown(entry.nextEndsAtMs, nowMs)}`
        : entry.lane === 'weekly'
          ? `Active Weekly (Wk ${entry.weekNumber ?? ''}) · Rotates in ${formatBannerCountdown(entry.nextEndsAtMs, nowMs)}`
          : 'Permanent Baseline Pool'
      : entry.nextStartsAtMs && entry.nextEndsAtMs
        ? `Arrives ${entry.weekNumber ? `Week ${entry.weekNumber} · ` : ''}${formatBannerWindowDate(entry.nextStartsAtMs)} – ${formatBannerWindowDate(entry.nextEndsAtMs)}`
        : 'Upcoming Rotation';

    root.dataset.phase = 'roster';
    root.style.setProperty('--memory-accent', banner.palette.accent);
    root.innerHTML = `<section class="memory-reveal-box memory-pool-box">
      <div class="memory-eyebrow">PLAYSTYLE BANNER ROSTER / ${esc(windowLabel.toUpperCase())}</div>
      <h1 id="memory-reveal-title">${esc(banner.title)}</h1>
      <p class="memory-subtitle">${esc(banner.subtitle)} · ${prog.owned}/${prog.total} Claimed · Click any Art or Inscription to preview live</p>
      <p class="memory-note">${esc(banner.blurb)}</p>
      <div class="memory-pool-list memory-roster-grid">
        ${sorted.map(item => {
          const face = memoryPresentation(item);
          const key = memoryKey(item.kind, item.id);
          const chance = oddsMap.get(key);
          return `<button type="button" class="memory-roster-card${item.spotlight ? ' spotlight' : ''}${item.owned ? ' owned' : ''}"
            data-roster-spot="${esc(key)}" style="--card-color:${esc(face.color)}">
            <span class="memory-roster-icon">${skillIconSvg(face.face, 36)}</span>
            <span class="memory-roster-copy">
              <strong>${esc(face.name)}${item.spotlight ? ' <em>★ Headliner</em>' : ''}</strong>
              <small>${esc([item.kind === 'skill' ? 'Art' : 'Inscription', ...face.tags.slice(0, 3)].join(' · '))}</small>
            </span>
            <span class="memory-roster-state">${item.owned ? '✓ Claimed' : chance !== undefined ? memoryChanceLabel(chance) : 'Rate-Up'}</span>
          </button>`;
        }).join('')}
      </div>
      <div class="memory-reveal-footer">
        <button type="button" data-roster-back>← Back to Schedule</button>
        <div class="memory-result-actions">
          ${entry.activeNow ? `<button type="button" data-roster-attune ${isSel ? 'disabled' : ''}>${isSel ? 'Currently Attuned' : 'Attune This Banner'}</button>` : ''}
          <button data-memory-done>Return to Vault</button>
        </div>
      </div>
    </section>`;

    root.querySelectorAll<HTMLButtonElement>('[data-roster-spot]').forEach(btn => {
      btn.onclick = () => {
        const raw = btn.dataset.rosterSpot ?? '';
        const sep = raw.indexOf(':');
        if (sep < 0) return;
        const kind = raw.slice(0, sep) as MemoryKind;
        const id = raw.slice(sep + 1);
        this.showSpotlight(owner, account, kind, id, banner.id, focus, {
          label: `← Back to ${banner.title}`,
          reopen: () => this.showBannerRoster(owner, account, banner.id, callbacks, focus, scheduleState),
        });
      };
    });
    root.querySelector<HTMLButtonElement>('[data-roster-back]')!.onclick = () => {
      this.showSchedule(owner, account, callbacks, focus, scheduleState);
    };
    const attuneBtn = root.querySelector<HTMLButtonElement>('[data-roster-attune]');
    if (attuneBtn) {
      attuneBtn.onclick = () => {
        selectMemoryBanner(account, banner.id, nowMs);
        callbacks?.onSelectBanner?.(banner.id);
        this.close();
      };
    }
    root.querySelector<HTMLButtonElement>('[data-memory-done]')!.onclick = this.close;
    root.querySelector<HTMLButtonElement>('[data-roster-back]')!.focus();
  }

  /** Banner Rotation, Release Cadence & Full Playstyle Directory modal. */
  private showSchedule(
    owner: HTMLElement,
    account: Account,
    callbacks: MemoryVaultCallbacks | undefined,
    focus: () => HTMLElement | null,
    initialState?: { query: string; showAll: boolean },
  ): void {
    const nowMs = Date.now();
    const root = this.open(owner, focus);
    const active = activeMemoryBanners(nowMs);
    const upcoming = upcomingWeeklyBanners(nowMs);
    const directory = fullBannerCycleDirectory(nowMs);
    const currentId = resolveSelectedMemoryBanner(account, nowMs).def.id;
    const playstyleCount = directory.filter(d => d.banner.cadence !== 'standard').length;

    const indexed = directory.map(entry => {
      const prog = bannerProgress(account, entry.banner);
      const featuredDetails = prog.items.map(item => {
        const face = memoryPresentation(item);
        return {
          item,
          face,
          key: memoryKey(item.kind, item.id),
          haystack: `${face.name} ${face.tags.join(' ')} ${face.description}`.toLocaleLowerCase(),
        };
      });
      const bannerHaystack = `${entry.banner.title} ${entry.banner.subtitle} ${entry.banner.blurb} ${entry.banner.tag}`.toLocaleLowerCase();
      return {
        entry,
        prog,
        featuredDetails,
        fullHaystack: `${bannerHaystack} ${featuredDetails.map(f => f.haystack).join(' ')}`,
      };
    });

    let showAll = initialState?.showAll ?? false;

    root.dataset.phase = 'schedule';
    root.innerHTML = `<section class="memory-reveal-box memory-pool-box">
      <div class="memory-eyebrow">THE VAULT / BANNER CADENCE &amp; PLAYSTYLE DIRECTORY</div>
      <h1 id="memory-reveal-title">Memory Banner Schedule</h1>
      <p class="memory-subtitle">${playstyleCount} curated Playstyle Banners cover every discoverable Art &amp; Inscription. Special &amp; Debut Banners run alongside the Monday 00:00 UTC Weekly Rotation, then graduate into the weekly cadence.</p>
      <div class="memory-pool-search">
        <input data-schedule-search type="search" aria-label="Search Playstyle Banners, Arts, Inscriptions or tags" placeholder="Search ${playstyleCount} playstyle Banners, Arts, Inscriptions or tags…">
        <button type="button" data-schedule-all aria-pressed="${showAll}">${showAll ? 'Show Next 8 Weeks' : `Show All ${playstyleCount} Playstyles`}</button>
      </div>
      <p data-schedule-count class="memory-note" role="status"></p>
      <div class="memory-pool-list memory-schedule-list" data-schedule-list></div>
      <div class="memory-reveal-footer"><button data-memory-done>Return to Vault</button></div>
    </section>`;

    const searchInput = root.querySelector<HTMLInputElement>('[data-schedule-search]')!;
    const allBtn = root.querySelector<HTMLButtonElement>('[data-schedule-all]')!;
    const countEl = root.querySelector<HTMLElement>('[data-schedule-count]')!;
    const listEl = root.querySelector<HTMLElement>('[data-schedule-list]')!;
    if (initialState?.query) searchInput.value = initialState.query;

    const renderMatchesChips = (row: typeof indexed[number], q: string): string => {
      if (!q || row.entry.banner.cadence === 'standard') return '';
      const hits = row.featuredDetails.filter(f => f.haystack.includes(q)).slice(0, 6);
      if (!hits.length) return '';
      return `<div class="memory-sched-matches">${hits.map(h =>
        `<button type="button" class="memory-sched-chip${h.item.spotlight ? ' spotlight' : ''}${h.item.owned ? ' owned' : ''}"
          data-sched-spot="${esc(h.key)}" data-sched-banner="${esc(row.entry.banner.id)}">
          ${h.item.spotlight ? '★ ' : ''}${esc(h.face.name)}${h.item.owned ? ' ✓' : ''}
        </button>`).join('')}</div>`;
    };

    const draw = (): void => {
      const q = searchInput.value.trim().toLocaleLowerCase();
      allBtn.setAttribute('aria-pressed', String(showAll));
      allBtn.textContent = showAll ? 'Show Next 8 Weeks' : `Show All ${playstyleCount} Playstyles`;

      if (!q && !showAll) {
        countEl.textContent = `Showing ${active.length} Active Now + Next ${upcoming.length} Weekly Rotations · Search or toggle above to browse all ${playstyleCount} Playstyle Banners.`;
        replaceAbilityPanelHtml(listEl, `<h2 class="memory-sched-sub">Active Now</h2>
          ${active.map(b => {
            const prog = bannerProgress(account, b.def);
            const isSel = b.def.id === currentId;
            const timeText = b.lane === 'special'
              ? `Ends in ${formatBannerCountdown(b.endsAtMs, nowMs)}${b.def.window?.graduateToWeekly && b.endsAtMs ? ` · Graduates ${formatBannerWindowDate(b.endsAtMs)}` : ''}`
              : b.lane === 'weekly'
                ? `Rotates in ${formatBannerCountdown(b.endsAtMs, nowMs)}`
                : 'Permanent Baseline';
            return `<article class="memory-sched-row" style="--sched-accent:${esc(b.def.palette.accent)}">
              <div class="memory-sched-icon">${memoryBannerMotifSvg(b.def.motif, 38)}</div>
              <div class="memory-sched-copy">
                <div class="memory-sched-top">
                  <span class="memory-sched-tag">${esc(b.lane === 'special' ? b.def.tag : b.lane === 'weekly' ? `Weekly · Wk ${b.weekNumber ?? ''}` : 'Standard Vault')}</span>
                  <span class="memory-sched-time">${esc(timeText)}</span>
                </div>
                <b>${esc(b.def.title)}</b>
                <p>${esc(b.def.subtitle)}${b.lane !== 'standard' ? ` · ${prog.owned}/${prog.total} Claimed` : ''}</p>
              </div>
              <div class="memory-sched-actions">
                ${b.lane !== 'standard' ? `<button type="button" class="memory-sched-ghost" data-sched-roster="${esc(b.def.id)}">Roster</button>` : ''}
                <button type="button" data-sched-pick="${esc(b.def.id)}" ${isSel ? 'disabled' : ''}>${isSel ? 'Attuned' : 'Select'}</button>
              </div>
            </article>`;
          }).join('')}
          <h2 class="memory-sched-sub">Upcoming Weekly Rotations</h2>
          ${upcoming.map(u => {
            const prog = bannerProgress(account, u.banner);
            return `<article class="memory-sched-row upcoming" style="--sched-accent:${esc(u.banner.palette.accent)}">
              <div class="memory-sched-icon">${memoryBannerMotifSvg(u.banner.motif, 34)}</div>
              <div class="memory-sched-copy">
                <div class="memory-sched-top">
                  <span class="memory-sched-tag">Week ${u.weekNumber}${u.graduated ? ' · Graduated Debut' : ''}</span>
                  <span class="memory-sched-time">${esc(formatBannerWindowDate(u.startsAtMs))} – ${esc(formatBannerWindowDate(u.endsAtMs))}</span>
                </div>
                <b>${esc(u.banner.title)}</b>
                <p>${esc(u.banner.subtitle)} · ${prog.owned}/${prog.total} Claimed</p>
              </div>
              <div class="memory-sched-actions">
                <button type="button" class="memory-sched-ghost" data-sched-roster="${esc(u.banner.id)}">Roster</button>
              </div>
            </article>`;
          }).join('')}`);
      } else {
        const matches = indexed.filter(r => !q || r.fullHaystack.includes(q));
        const activeMatches = matches.filter(r => r.entry.activeNow);
        const upcomingMatches = matches.filter(r => !r.entry.activeNow);
        countEl.textContent = matches.length
          ? q
            ? `Found ${matches.length} Banner${matches.length === 1 ? '' : 's'} matching “${searchInput.value.trim()}”`
            : `Showing complete rotation across all ${matches.length} Vault Banners (${playstyleCount} Playstyles + Baseline)`
          : `No Playstyle Banners, Arts, or Inscriptions match “${searchInput.value.trim()}”.`;

        const renderEntry = (r: typeof indexed[number]): string => {
          const { entry, prog } = r;
          const b = entry.banner;
          const isSel = entry.activeNow && b.id === currentId;
          const tagText = entry.activeNow
            ? entry.lane === 'special' ? b.tag : entry.lane === 'weekly' ? `Active · Wk ${entry.weekNumber ?? ''}` : 'Standard Vault'
            : entry.weekNumber
              ? `Week ${entry.weekNumber}${entry.graduated ? ' · Graduated Debut' : ''}`
              : b.tag;
          const timeText = entry.activeNow
            ? entry.lane === 'special'
              ? `Ends in ${formatBannerCountdown(entry.nextEndsAtMs, nowMs)}`
              : entry.lane === 'weekly'
                ? `Rotates in ${formatBannerCountdown(entry.nextEndsAtMs, nowMs)}`
                : 'Permanent Baseline'
            : entry.nextStartsAtMs && entry.nextEndsAtMs
              ? `${formatBannerWindowDate(entry.nextStartsAtMs)} – ${formatBannerWindowDate(entry.nextEndsAtMs)}`
              : 'Scheduled';
          return `<article class="memory-sched-row${entry.activeNow ? '' : ' upcoming'}" style="--sched-accent:${esc(b.palette.accent)}">
            <div class="memory-sched-icon">${memoryBannerMotifSvg(b.motif, entry.activeNow ? 38 : 34)}</div>
            <div class="memory-sched-copy">
              <div class="memory-sched-top">
                <span class="memory-sched-tag">${esc(tagText)}</span>
                <span class="memory-sched-time">${esc(timeText)}</span>
              </div>
              <b>${esc(b.title)}</b>
              <p>${esc(b.subtitle)}${b.cadence !== 'standard' ? ` · ${prog.owned}/${prog.total} Claimed` : ''}</p>
              ${renderMatchesChips(r, q)}
            </div>
            <div class="memory-sched-actions">
              ${b.cadence !== 'standard' ? `<button type="button" class="memory-sched-ghost" data-sched-roster="${esc(b.id)}">Roster</button>` : ''}
              ${entry.activeNow ? `<button type="button" data-sched-pick="${esc(b.id)}" ${isSel ? 'disabled' : ''}>${isSel ? 'Attuned' : 'Select'}</button>` : ''}
            </div>
          </article>`;
        };

        replaceAbilityPanelHtml(listEl, [
          activeMatches.length ? `<h2 class="memory-sched-sub">Active Now (${activeMatches.length})</h2>${activeMatches.map(renderEntry).join('')}` : '',
          upcomingMatches.length ? `<h2 class="memory-sched-sub">Scheduled Playstyle Rotations (${upcomingMatches.length})</h2>${upcomingMatches.map(renderEntry).join('')}` : '',
        ].join(''));
      }

      listEl.querySelectorAll<HTMLButtonElement>('[data-sched-pick]').forEach(btn => {
        btn.onclick = () => {
          const id = btn.dataset.schedPick!;
          selectMemoryBanner(account, id, nowMs);
          callbacks?.onSelectBanner?.(id);
          this.close();
        };
      });
      listEl.querySelectorAll<HTMLButtonElement>('[data-sched-roster]').forEach(btn => {
        btn.onclick = () => {
          const id = btn.dataset.schedRoster!;
          this.showBannerRoster(owner, account, id, callbacks, focus, { query: searchInput.value, showAll });
        };
      });
      listEl.querySelectorAll<HTMLButtonElement>('[data-sched-spot]').forEach(btn => {
        btn.onclick = () => {
          const raw = btn.dataset.schedSpot ?? '';
          const sep = raw.indexOf(':');
          if (sep < 0) return;
          const kind = raw.slice(0, sep) as MemoryKind;
          const id = raw.slice(sep + 1);
          const bannerId = btn.dataset.schedBanner;
          this.showSpotlight(owner, account, kind, id, bannerId, focus, {
            label: '← Back to Schedule',
            reopen: () => this.showSchedule(owner, account, callbacks, focus, { query: searchInput.value, showAll }),
          });
        };
      });
    };

    searchInput.oninput = () => draw();
    allBtn.onclick = () => { showAll = !showAll; draw(); };
    const done = root.querySelector<HTMLButtonElement>('[data-memory-done]')!;
    done.onclick = this.close;
    draw();
    searchInput.focus();
  }

  private showPool(owner: HTMLElement, account: Account, def: MemoryUnlockDef, focus: () => HTMLElement | null): void {
    const nowMs = Date.now();
    const root = this.open(owner, focus);
    const activeBanners = def.tier === 'discovery' ? activeMemoryBanners(nowMs) : [];
    let lensBannerId = def.tier === 'discovery' ? resolveSelectedMemoryBanner(account, nowMs).def.id : '';

    root.dataset.phase = 'pool';
    root.innerHTML = `<section class="memory-reveal-box memory-pool-box">
      <div class="memory-eyebrow">THE VAULT / POSSIBILITIES</div><h1 id="memory-reveal-title">${esc(def.label)}</h1>
      <p class="memory-subtitle" data-memory-pool-sub></p>
      <p class="memory-note">Each chance is for your next completed purchase, before rounding. Your pool changes as you unlock Memories. Browsing spends nothing.</p>
      <div class="memory-pool-search">
        <input data-memory-search type="search" aria-label="Search eligible Memories" placeholder="Search names, descriptions or tags…">
        ${activeBanners.length > 0 ? `<select data-memory-pool-banner aria-label="Inspect Banner odds">${activeBanners.map(b =>
          `<option value="${esc(b.def.id)}" ${b.def.id === lensBannerId ? 'selected' : ''}>${esc(b.def.title)}${b.lane === 'standard' ? ' (1×)' : ''}</option>`).join('')}</select>` : ''}
        <select data-memory-kind aria-label="Memory kind"><option value="all">All Memories</option><option value="skill">Arts</option><option value="support">Inscriptions</option>${def.tier === 'discovery' ? '<option value="featured">Featured Only</option>' : ''}</select>
      </div>
      <p data-memory-count class="memory-note" role="status"></p><div class="memory-pool-list" data-memory-list></div>
      <div class="memory-reveal-footer"><button data-memory-more>Show more</button><button data-memory-done>Return to Vault</button></div></section>`;
    let limit = CFG.poolPageSize;
    const search = root.querySelector<HTMLInputElement>('[data-memory-search]')!;
    const kind = root.querySelector<HTMLSelectElement>('[data-memory-kind]')!;
    const bannerSel = root.querySelector<HTMLSelectElement>('[data-memory-pool-banner]');
    const more = root.querySelector<HTMLButtonElement>('[data-memory-more]')!;
    const sub = root.querySelector<HTMLElement>('[data-memory-pool-sub]')!;
    const listEl = root.querySelector<HTMLElement>('[data-memory-list]')!;
    const countEl = root.querySelector<HTMLElement>('[data-memory-count]')!;

    const faceHaystackByKey = new Map<string, { face: ReturnType<typeof memoryPresentation>; haystack: string }>();
    const getFaceEntry = (c: MemoryCandidate) => {
      const k = memoryKey(c.kind, c.id);
      let entry = faceHaystackByKey.get(k);
      if (!entry) {
        const face = memoryPresentation(c);
        entry = { face, haystack: `${c.name} ${face.description} ${face.tags.join(' ')}`.toLocaleLowerCase() };
        faceHaystackByKey.set(k, entry);
      }
      return entry;
    };

    type IndexedPoolRow = ReturnType<typeof memoryPoolOdds>[number] & {
      face: ReturnType<typeof memoryPresentation>;
      haystack: string;
    };
    const lensCache = new Map<string, { poolLen: number; rows: IndexedPoolRow[] }>();
    const getLensRows = (bannerId: string): { poolLen: number; rows: IndexedPoolRow[] } => {
      let hit = lensCache.get(bannerId);
      if (hit) return hit;
      const pool = memoryUnlockCandidates(account, def, bannerId ? { bannerId, nowMs } : { nowMs });
      const odds = memoryPoolOdds(pool).sort((a, b) =>
        Number(!!b.spotlight) - Number(!!a.spotlight)
        || Number(!!b.featured) - Number(!!a.featured)
        || a.name.localeCompare(b.name));
      const rows: IndexedPoolRow[] = odds.map(c => {
        const { face, haystack } = getFaceEntry(c);
        return { ...c, face, haystack };
      });
      hit = { poolLen: pool.length, rows };
      lensCache.set(bannerId, hit);
      return hit;
    };

    const draw = (): void => {
      const { poolLen, rows: allRows } = getLensRows(lensBannerId);
      const banner = memoryBannerById(lensBannerId);
      if (banner && banner.cadence !== 'standard') {
        root.style.setProperty('--memory-accent', banner.palette.accent);
      } else {
        root.style.setProperty('--memory-accent', CFG.tiers[def.tier].color);
      }
      sub.textContent = `${poolLen} eligible Memories · ${def.cost} Mortal Essence per unlock · No duplicates${banner && banner.cadence !== 'standard' ? ` · Viewing ${banner.title}` : ''}`;
      const q = search.value.trim().toLocaleLowerCase();
      const kindVal = kind.value;
      const rows = allRows.filter(c =>
        (kindVal === 'all' || (kindVal === 'featured' ? !!c.featured : c.kind === kindVal))
        && (!q || c.haystack.includes(q)));
      replaceAbilityPanelHtml(listEl, rows.slice(0, limit).map(c =>
        `<article class="memory-pool-row${c.featured ? ' is-featured' : ''}">
          <div aria-hidden="true">${skillIconSvg(c.face.face, 36)}</div>
          <div>
            <b>${c.kind === 'support' && SUPPORTS[c.id] ? inspectionLink(supportReferenceKey(c.id), c.name) : c.kind === 'skill' && SKILLS[c.id] ? inspectionLink(skillReferenceKey(c.id), c.name) : esc(c.name)}</b>${c.spotlight ? ' <span class="memory-pool-badge">★ Headliner</span>' : c.featured ? ' <span class="memory-pool-badge">✦ Featured</span>' : ''}
            <small>${c.kind === 'skill' ? 'Art' : 'Inscription'}</small>
            <p>${memoryDescriptionHtml(c.kind, c.id, c.face.description)}</p>
          </div>
          <strong>${memoryChanceLabel(c.chance)}</strong>
        </article>`).join(''));
      countEl.textContent = rows.length
        ? `Showing ${Math.min(rows.length, limit)} of ${rows.length} matches`
        : poolLen ? 'No matching Memories.' : 'Every eligible Memory in this pool is unlocked.';
      more.hidden = limit >= rows.length;
    };
    search.oninput = kind.onchange = () => { limit = CFG.poolPageSize; draw(); };
    if (bannerSel) {
      bannerSel.onchange = () => { lensBannerId = bannerSel.value; limit = CFG.poolPageSize; draw(); };
    }
    more.onclick = () => { limit += CFG.poolPageSize; draw(); if (more.hidden) root.querySelector<HTMLButtonElement>('[data-memory-done]')!.focus(); };
    root.querySelector<HTMLButtonElement>('[data-memory-done]')!.onclick = this.close;
    draw(); search.focus();
  }
}
