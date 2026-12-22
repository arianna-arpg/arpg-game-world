// ---------------------------------------------------------------------------
// PANEL SURFACE REGISTRY — single source of truth for dialog, station, popup,
// and modal lifecycle metadata across UI input blocking, couch seat-action
// routing, Escape dismissal cascades, close-glyph delegation, and speech-bubble
// obstruction bounds.
// ---------------------------------------------------------------------------

import { FOLIO_SHELVED_CLASS } from './folio';

export type PanelOwnership = 'seat' | 'host' | 'global';

export interface PanelSurfaceSpec {
  readonly id: string;
  /** Live DOM root for this surface (supports dynamically mounted popups). */
  readonly el: () => HTMLElement | null;
  /** True while this surface is logically open / active. */
  readonly isOpen: () => boolean;
  /** Canonical close / dismiss action for this surface. */
  readonly close: () => void;
  /**
   * Ownership model:
   * - 'seat': per-player surface (defaults to localSeatId when unstamped)
   * - 'host': town/world parley dismissed by localSeatId, blocks all hands while up
   * - 'global': full-screen or modal surface blocking all hands
   */
  readonly ownership: PanelOwnership;
  /** Interactions inside this surface stamp `world.uiActionSeatId` for couch guests. */
  readonly routesSeatActions?: boolean;
  /** Binds delegated `[data-panel-x]` clicks on `el()` once at registration time. */
  readonly closeGlyph?: boolean;
  /** Participates in the Escape dialog belt (`escapeSweep`, `escCascadeFor`, `hideAllFor`). */
  readonly escDialog?: boolean;
  /** Ephemeral popup dismissed first on `'step'` Escape. */
  readonly escPopup?: boolean;
  /** Contributes its visible bounding box to `obstructionRects()`. */
  readonly obstructs?: boolean;
  /** Blocks gameplay input / activates pad virtual cursor while open (default: true). */
  readonly blocksInput?: boolean;
}

export class PanelSurfaceRegistry {
  private readonly specs: PanelSurfaceSpec[] = [];
  private readonly blockingSpecs: PanelSurfaceSpec[] = [];
  private readonly seatRoutingSpecs: PanelSurfaceSpec[] = [];
  private readonly escPopupSpecs: PanelSurfaceSpec[] = [];
  private readonly escDialogSpecs: PanelSurfaceSpec[] = [];
  private readonly obstructionSpecs: PanelSurfaceSpec[] = [];

  constructor(initial: readonly PanelSurfaceSpec[] = []) {
    for (let i = 0; i < initial.length; i++) this.register(initial[i]);
  }

  register(spec: PanelSurfaceSpec): void {
    this.specs.push(spec);
    if (spec.blocksInput !== false) this.blockingSpecs.push(spec);
    if (spec.routesSeatActions) this.seatRoutingSpecs.push(spec);
    if (spec.escPopup) this.escPopupSpecs.push(spec);
    if (spec.escDialog) this.escDialogSpecs.push(spec);
    if (spec.obstructs) this.obstructionSpecs.push(spec);
  }

  bindCloseGlyphs(): void {
    for (let i = 0; i < this.specs.length; i++) {
      const spec = this.specs[i];
      if (!spec.closeGlyph) continue;
      const root = spec.el();
      if (!root) continue;
      root.addEventListener('click', (e) => {
        if (!(e.target instanceof Element) || !e.target.closest('[data-panel-x]')) return;
        e.preventDefault();
        e.stopPropagation();
        spec.close();
      });
    }
  }

  couchOwnerOf(
    target: EventTarget | null,
    localSeatId: string | undefined,
    seatMap: ReadonlyMap<HTMLElement, string>,
    dynamicPages?: readonly { el: HTMLElement }[],
  ): string | null {
    if (seatMap.size === 0 || !(target instanceof Node)) return null;
    for (let i = 0; i < this.seatRoutingSpecs.length; i++) {
      const el = this.seatRoutingSpecs[i].el();
      if (el && el.contains(target)) {
        const id = seatMap.get(el);
        return id && id !== localSeatId ? id : null;
      }
    }
    if (dynamicPages) {
      for (let i = 0; i < dynamicPages.length; i++) {
        const el = dynamicPages[i].el;
        if (el.contains(target)) {
          const id = seatMap.get(el);
          return id && id !== localSeatId ? id : null;
        }
      }
    }
    return null;
  }

  isAnyBlocking(): boolean {
    for (let i = 0; i < this.blockingSpecs.length; i++) {
      if (this.blockingSpecs[i].isOpen()) return true;
    }
    return false;
  }

  isBlockingFor(
    seatId: string,
    localSeatId: string | undefined,
    seatMap: ReadonlyMap<HTMLElement, string>,
  ): boolean {
    for (let i = 0; i < this.blockingSpecs.length; i++) {
      const spec = this.blockingSpecs[i];
      if (!spec.isOpen()) continue;
      if (spec.ownership === 'global' || spec.ownership === 'host') return true;
      const el = spec.el();
      const owner = (el && seatMap.get(el)) ?? localSeatId;
      if (owner === seatId) return true;
    }
    return false;
  }

  private ownedBySeat(
    spec: PanelSurfaceSpec,
    seatId: string,
    localSeatId: string | undefined,
    seatMap: ReadonlyMap<HTMLElement, string>,
  ): boolean {
    if (spec.ownership === 'global') return true;
    if (spec.ownership === 'host') return localSeatId !== undefined && seatId === localSeatId;
    const el = spec.el();
    return ((el && seatMap.get(el)) ?? localSeatId) === seatId;
  }

  dismissTopPopupFor(
    seatId?: string,
    localSeatId?: string,
    seatMap?: ReadonlyMap<HTMLElement, string>,
  ): boolean {
    for (let i = 0; i < this.escPopupSpecs.length; i++) {
      const spec = this.escPopupSpecs[i];
      if (!spec.isOpen()) continue;
      if (seatId && localSeatId && seatMap && !this.ownedBySeat(spec, seatId, localSeatId, seatMap)) {
        continue;
      }
      spec.close();
      return true;
    }
    return false;
  }

  closeEscDialogsFor(
    seatId: string,
    localSeatId: string | undefined,
    seatMap: ReadonlyMap<HTMLElement, string>,
    stopAfterFirst = false,
    seatOwnedOnly = false,
  ): number {
    let closed = 0;
    for (let i = 0; i < this.escDialogSpecs.length; i++) {
      const spec = this.escDialogSpecs[i];
      if (seatOwnedOnly && spec.ownership !== 'seat') continue;
      if (!spec.isOpen()) continue;
      if (!this.ownedBySeat(spec, seatId, localSeatId, seatMap)) continue;
      spec.close();
      closed++;
      if (stopAfterFirst) return closed;
    }
    return closed;
  }

  obstructionMask(): number {
    let mask = 0;
    for (let i = 0; i < this.obstructionSpecs.length; i++) {
      const el = this.obstructionSpecs[i].el();
      if (el && !el.classList.contains('hidden') && !el.classList.contains(FOLIO_SHELVED_CLASS)) {
        mask |= (1 << (i + 1));
      }
    }
    return mask;
  }

  get obstructions(): readonly PanelSurfaceSpec[] {
    return this.obstructionSpecs;
  }
}
