/** Container boards register inventory pages on first use. InventoryPages owns
 * their lifecycle; this module renders boards, ribbons and item gestures.
 * See docs/ui/inventory-pages.md and docs/engine/containers.md. */

import { dndCarried, registerDropTarget, type DragPayload } from './dnd';
import { hideTooltip } from './tooltip';
import {
  CONTAINERS, CONTAINER_ORIGIN_PREFIX, boardOpenAt, containerBoard, containerFor, containerFullBoard,
  containerLanding, containerOriginOf, containerRungAt, findCarried, originContainerId,
  type ContainerDef, type ContainerLanding,
} from '../engine/containers';
import { CONTAINER_DEFS } from '../data/containers';
import { bagBoard, autoPlace, placeAt } from '../engine/inventory';
import { itemGridSize } from '../engine/itemgen';
import { ITEM_BASES } from '../data/itembases';
import { ITEM_RARITIES, type ItemInstance } from '../engine/items';
import { itemFaceHtml } from '../render/itemIcons';
import { RELIC_ART, reliquarySealSvg, reliquaryBackdropHtml, reliquaryPaneFieldHtml } from '../render/relicArt';
import { mountRuneFields } from './runeField';
import type { Seat, World } from '../engine/world';
import { reliquarySummaryHtml, reliquaryRulesHtml } from './reliquary';
import { RELIC_COPY } from './reliquaryPresentation';
import { ReliquaryInscription, retainReliquaryRingAngles } from './reliquaryInscription';
import { iconSvg } from './icons';
import { isVaultAvailable } from '../meta/account';
import { gridBlock } from '../engine/storageBlock';
import { uniqueContainerRefusal } from '../engine/itemLimits';
import type { StorageMotion } from './storageMotion';
import { planRelicStorage } from '../engine/accountReliquary';
import { BUILD_PANEL_CFG } from './buildPanels';
import { currentInterfaceStyle, decorateInventoryPanel, onRuneActivityChange } from './interfaceStyle';
import type { InventoryPages, InventoryPageRequest } from './inventoryPages';

/** What the drawers need from the panel that hosts them — read live, never
 *  held. The folio ids (`container:<id>`) and the docking law stay the
 *  panel's: the pane hands it a bare container id and a root. */
export interface ContainerPaneHost {
  world(): World;
  /** The inventory panel's owning seat (the couch lens). */
  seat(): Seat;
  pages: InventoryPages;
  storage: StorageMotion;
  /** Re-render the inventory (which re-renders every open drawer) + the sheet. */
  refresh(): void;
  /** The bag's cell size in CSS px (the tiles share it). */
  cellPx: number;
  /** A salvage lane is armed on the panel. */
  breaking(): boolean;
  lockGestureText(): string;
  lockHintHtml(): string;
  closeGlyphHtml(): string;
  /** Item tooltips on a minted root (the inventory's resolver). */
  bindItemTooltips(el: HTMLElement): void;
  /** The pad's lock press (button 0 from the pad pointer under its lock bind). */
  padLock(ev: PointerEvent): boolean;
  beginLockHold(ev: PointerEvent, uid: number, pad: boolean): void;
}

/** A container landing with the payload's ORIGIN word — the shape the bag's
 *  preview box paints (verdict / footprint / from / with). */
export interface ContainerLandingView extends ContainerLanding { from: string }

const esc = (s: string): string => s.replace(/[&<>"']/g, ch =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch] ?? ch));

/** The drawer root's DOM id for a container. */
export const containerPanelId = (id: string): string => `container-panel-${id}`;

interface ReliquaryMountedDom {
  upperSlot: HTMLElement;
  upperHtml: string;
  casket: HTMLElement;
  grid: HTMLElement;
  gridHtml: string;
  boardW: number;
  boardH: number;
  lowerSlot: HTMLElement;
  lowerHtml: string;
}

export class ContainerPane {
  /** The minted roots, by container id. */
  private readonly panels = new Map<string, HTMLElement>();
  private readonly rendered = new WeakMap<HTMLElement, string>();
  private stopAmbience?: () => void;
  private reliquaryDom?: ReliquaryMountedDom;
  private readonly inscription = new ReliquaryInscription();
  private landingMemo: { payload: DragPayload; stamp: string; map: Map<string, ContainerLandingView> } | null = null;

  constructor(private readonly host: ContainerPaneHost) {}

  clearLandingMemo(): void {
    this.landingMemo = null;
  }

  reset(): void {
    this.landingMemo = null;
    this.inscription.reset();
    this.stopAmbience?.();
    this.stopAmbience = undefined;
    this.reliquaryDom = undefined;
  }

  // ------------------------------------------------------------- reads ----

  /** Every container that EXISTS for the run (rung 0 owned — the existence
   *  law; on a client, the host's shipped boards). */
  owned(): ContainerDef[] {
    return CONTAINER_DEFS.filter(c => containerBoard(c) !== null);
  }

  /** A drawer stands open (its board still exists for the run). */
  isOpen(id: string): boolean {
    return this.host.pages.isOpen(`container:${id}`);
  }

  /** The tile element carrying a uid in any drawer (the lock hold's anchor). */
  tileElement(uid: number): HTMLElement | null {
    for (const el of this.panels.values()) {
      const t = el.querySelector<HTMLElement>(`[data-lock-uid="${uid}"]`);
      if (t) return t;
    }
    return null;
  }

  private held(id: string): ItemInstance[] {
    return this.host.seat().meta.containers[id] ?? [];
  }

  // ----------------------------------------------------------- ribbons ----

  /** One RIBBON per owned container, for the inventory's build rail (drawn
   *  after SKILLS and PASSIVES): the glyph, the name, the seated count. */
  ribbonsHtml(): string {
    return this.owned().map(c => {
      const board = containerBoard(c)!;
      const n = this.held(c.id).length;
      const reliquaryLesson = c.id === 'reliquary' && this.host.world().reliquaryLesson();
      return `<button data-containerflap="${esc(c.id)}" class="build-ribbon ${reliquaryLesson ? 'tut-glow' : ''}" aria-expanded="${this.isOpen(c.id)}"
          aria-controls="${containerPanelId(c.id)}" title="${esc(c.blurb)}">
          <span class="build-ribbon-label">${iconSvg(c.icon, 'relic-ribbon-icon')} <span class="build-ribbon-name">${esc(c.label.toUpperCase())}</span>${reliquaryLesson ? '<span class="build-ribbon-hint"> · LESSON</span>' : ''}</span>
          <span class="build-ribbon-count" title="${n} equipped · ${board.cells} cells open">${n}</span>
        </button>`;
    }).join('');
  }

  /** Wire the ribbons after an inventory render. */
  wireRibbons(root: HTMLElement): void {
    root.querySelectorAll<HTMLButtonElement>('button[data-containerflap]').forEach(btn =>
      btn.addEventListener('click', () => this.toggle(btn.dataset.containerflap!, this.host.seat().id, 'toggle-page')));
  }

  // ----------------------------------------------------------- drawers ----

  /** The shared request distinguishes page-only ribbons from workspace toggles. */
  toggle(id: string, seatId = this.host.seat().id, mode: InventoryPageRequest = 'toggle'): void {
    const def = CONTAINERS[id];
    if (!def || !containerBoard(def)) return;
    this.paneFor(id);
    this.host.pages.request(`container:${id}`, seatId, mode);
  }

  /** Menu requests use the local player unless a couch owner is supplied. */
  openFromMenu(id: string, seatId?: string): void {
    this.toggle(id, seatId ?? this.host.world().localSeat.id);
  }

  /** Re-render every open drawer (the inventory's beat). */
  renderAll(live = false): boolean {
    this.landingMemo = null;
    let changed = false;
    for (const id of this.panels.keys()) {
      if (this.isOpen(id) && this.render(id, live)) changed = true;
    }
    return changed;
  }

  /** Mint a drawer's root on first open: the skill-tree pane idiom — a
   *  panel root on the body, tooltips bound once, the close glyph wired,
   *  movable by its ribbon, enrolled in THE FOLIO as an explicit ask that
   *  arrives in front. */
  private paneFor(id: string): HTMLElement {
    const standing = this.panels.get(id);
    if (standing) return standing;
    const def = CONTAINERS[id];
    const el = document.createElement('div');
    el.id = containerPanelId(id);
    el.className = 'panel container-panel hidden';
    if (id === 'reliquary') for (const [key, value] of Object.entries(RELIC_ART.layout)) el.style.setProperty(key, value);
    document.body.appendChild(el);
    this.panels.set(id, el);
    this.host.bindItemTooltips(el);
    this.host.pages.register({ id: `container:${id}`, el,
      title: () => def?.label ?? id, width: BUILD_PANEL_CFG.containerWidth,
      available: () => !!CONTAINERS[id] && containerBoard(CONTAINERS[id]) !== null,
      leave: id === 'reliquary' ? () => this.inscription.reset() : undefined,
      refresh: () => { hideTooltip(); this.render(id); } });
    return el;
  }

  /** One drawer's face: the header, the board, the return strip, the hints. */
  private render(id: string, live = false): boolean {
    void live;
    const def = CONTAINERS[id];
    const board = def ? containerBoard(def) : null;
    if (!def || !board) return false;
    const el = this.paneFor(id);
    const CELL = this.host.cellPx;
    const full = containerFullBoard(def);
    const held = this.held(id);
    const reliquaryLesson = id === 'reliquary' && this.host.world().reliquaryLesson();
    const lessonCharm = reliquaryLesson ? this.host.seat().meta.items.find(i =>
      ITEM_BASES[i.baseId]?.category === 'relic' && itemGridSize(i).w === 1 && itemGridSize(i).h === 1) : undefined;
    const boardW = Math.max(1, full.w) * CELL, boardH = Math.max(1, full.h) * CELL;

    // THE BOARD: live seats are drop cells (the landing law lights them);
    // seats a later rung opens are SEALED — dim, locked, named on hover.
    let cells = '';
    for (let y = 0; y < full.h; y++) {
      for (let x = 0; x < full.w; x++) {
        const px = `position:absolute;left:${x * CELL}px;top:${y * CELL}px;width:${CELL - 2}px;height:${CELL - 2}px;box-sizing:border-box;`;
        if (boardOpenAt(board, x, y)) {
          cells += `<div data-cell="${x}:${y}" data-drop="containerCell:${esc(id)}:${x}:${y}"
            style="${px}background:var(--inv-cell-fill,#16131d);border:1px solid ${reliquaryLesson ? '#e4cb97;box-shadow:inset 0 0 12px #9b805566' : 'var(--inv-cell-edge,#2a2634)'}"></div>`;
        } else if (boardOpenAt(full, x, y)) {
          const rung = containerRungAt(def, x, y);
          cells += `<div class="relic-cell-sealed" title="${esc(rung ? `Sealed: opens with ${rung.label}${isVaultAvailable(this.host.world().account) ? ' (the Vault)' : ''}` : 'Sealed')}" aria-label="Sealed cell"
            style="${px}"><span aria-hidden="true">◇</span></div>`;
        }
      }
    }
    const tiles = held.map(i => (i.x !== undefined && i.y !== undefined) ? this.tileHtml(i, i.x, i.y) : '').join('');
    const gridHtml = `${cells}${tiles}`;
    const sealed = full.cells - board.cells;

    if (id === 'reliquary') {
      this.inscription.sync(el, this.host.seat());
      const loaded = held.length > 0;
      const awake = this.host.seat().meta.relicEnabled !== false && loaded;
      const loadedStr = String(loaded), awakeStr = String(awake);
      const upperHtml = `${reliquarySummaryHtml(this.host.world(), this.host.seat(), held, board.cells)}${reliquaryLesson ? `<div class="relic-lesson">
        <strong>${RELIC_COPY.lessonTitle}</strong><p>${RELIC_COPY.lessonHint}</p>
        ${lessonCharm ? `<button type="button" data-reliquary-lesson-seat="${lessonCharm.uid}">Seat ${esc(lessonCharm.name)}</button>`
          : `<p>${RELIC_COPY.lessonMissing}</p>`}
      </div>` : ''}<div class="relic-board-caption"><span>${held.length} ${held.length === 1 ? 'Relic' : 'Relics'} equipped</span><span>${sealed > 0 ? `${sealed} cells sealed` : 'All cells unlocked'}</span></div>`;
      const lowerHtml = `<div class="relic-return" data-drop="containerUnseat:${esc(id)}" title="${esc(RELIC_COPY.returnTitle)}">↓ ${RELIC_COPY.returnHint}</div>
      <p class="relic-caption">${RELIC_COPY.equipHint}</p>
      ${reliquaryRulesHtml(this.host.world(), this.host.lockHintHtml())}`;

      const dom = this.reliquaryDom;
      if (dom && dom.casket.isConnected && this.stopAmbience) {
        if (upperHtml === dom.upperHtml && gridHtml === dom.gridHtml && lowerHtml === dom.lowerHtml
          && dom.casket.dataset.relicLoaded === loadedStr && dom.casket.dataset.relicAwake === awakeStr
          && dom.boardW === boardW && dom.boardH === boardH) {
          return false;
        }
        const scroll = el.scrollTop;
        if (upperHtml !== dom.upperHtml) {
          const toggleFocused = document.activeElement === dom.upperSlot.querySelector('[data-reliquary-toggle]');
          dom.upperSlot.innerHTML = upperHtml;
          dom.upperHtml = upperHtml;
          this.wireReliquaryUpper(dom.upperSlot, id);
          if (toggleFocused) dom.upperSlot.querySelector<HTMLButtonElement>('[data-reliquary-toggle]')?.focus({ preventScroll: true });
        }
        const wasAwake = dom.casket.dataset.relicAwake === 'true';
        const restoreRings = wasAwake && !awake ? retainReliquaryRingAngles(el) : undefined;
        if (dom.casket.dataset.relicLoaded !== loadedStr) dom.casket.dataset.relicLoaded = loadedStr;
        if (dom.casket.dataset.relicAwake !== awakeStr) dom.casket.dataset.relicAwake = awakeStr;
        restoreRings?.();
        if (dom.boardW !== boardW || dom.boardH !== boardH) {
          dom.boardW = boardW;
          dom.boardH = boardH;
          dom.casket.style.setProperty('--relic-grid-w', `${boardW}px`);
          dom.casket.style.setProperty('--relic-grid-h', `${boardH}px`);
          dom.grid.style.width = `${boardW}px`;
          dom.grid.style.height = `${boardH}px`;
        }
        if (gridHtml !== dom.gridHtml) {
          dom.grid.innerHTML = gridHtml;
          dom.gridHtml = gridHtml;
          this.wireLockHoldTiles(dom.grid);
        }
        if (lowerHtml !== dom.lowerHtml) {
          const openDetails = [...dom.lowerSlot.querySelectorAll<HTMLDetailsElement>('details[data-relic-details][open]')].map(d => d.dataset.relicDetails);
          dom.lowerSlot.innerHTML = lowerHtml;
          dom.lowerHtml = lowerHtml;
          for (const detail of dom.lowerSlot.querySelectorAll<HTMLDetailsElement>('details[data-relic-details]')) {
            detail.open = openDetails.includes(detail.dataset.relicDetails);
          }
        }
        decorateInventoryPanel(el);
        el.scrollTop = scroll;
        return true;
      }

      const scroll = el.scrollTop;
      const details = [...el.querySelectorAll<HTMLDetailsElement>('details[data-relic-details][open]')].map(d => d.dataset.relicDetails);
      const toggleFocused = document.activeElement === el.querySelector('[data-reliquary-toggle]');
      const restoreRings = retainReliquaryRingAngles(el);
      this.stopAmbience?.();
      el.innerHTML = `${this.host.closeGlyphHtml()}<h2>${iconSvg(def.icon, 'relic-heading-icon')} ${esc(def.label)}</h2>
      <div class="relic-pane-region" data-relic-region="upper">${reliquaryPaneFieldHtml('upper')}<div data-relic-slot="upper" style="display:contents">${upperHtml}</div></div>
      <div class="relic-board-frame relic-casket" data-relic-loaded="${loadedStr}" data-relic-awake="${awakeStr}" style="--relic-grid-w:${boardW}px;--relic-grid-h:${boardH}px">
        ${reliquaryBackdropHtml()}<div class="relic-casket-crest" aria-hidden="true"><span></span></div><div class="relic-case-shell">${reliquarySealSvg()}
        <div data-bag-grid="c:${esc(id)}" data-container-grid="${esc(id)}"
          style="position:relative;width:${boardW}px;height:${boardH}px">${gridHtml}</div>
        </div><div class="relic-casket-inscription runescript" aria-hidden="true" data-engraving="${RELIC_COPY.caseInscription}">${RELIC_COPY.caseInscription}</div>
      </div>
      <div class="relic-pane-region" data-relic-region="lower">${reliquaryPaneFieldHtml('lower')}<div data-relic-slot="lower" style="display:contents">${lowerHtml}</div></div>`;
      restoreRings();
      decorateInventoryPanel(el);
      const upperSlot = el.querySelector<HTMLElement>('[data-relic-slot="upper"]')!;
      const casket = el.querySelector<HTMLElement>('.relic-casket')!;
      const grid = casket.querySelector<HTMLElement>('[data-container-grid]')!;
      const lowerSlot = el.querySelector<HTMLElement>('[data-relic-slot="lower"]')!;
      this.reliquaryDom = { upperSlot, upperHtml, casket, grid, gridHtml, boardW, boardH, lowerSlot, lowerHtml };
      for (const detail of lowerSlot.querySelectorAll<HTMLDetailsElement>('details[data-relic-details]')) {
        detail.open = details.includes(detail.dataset.relicDetails);
      }
      this.wireReliquaryUpper(upperSlot, id);
      this.wireLockHoldTiles(grid);
      if (toggleFocused) upperSlot.querySelector<HTMLButtonElement>('[data-reliquary-toggle]')?.focus({ preventScroll: true });
      el.scrollTop = scroll;
      const fields = mountRuneFields(el, RELIC_ART.ambience.enabled ? [casket] : [],
        currentInterfaceStyle().runeActivity);
      const unsubscribe = onRuneActivityChange(fields.setActivity);
      this.stopAmbience = () => { unsubscribe(); fields.dispose(); };
      return true;
    }

    const html = `${this.host.closeGlyphHtml()}<h2>${iconSvg(def.icon, 'relic-heading-icon')} ${esc(def.label)}</h2>
      <p class="relic-caption">${held.length} seated · ${board.cells} cells open${sealed > 0 ? ` · ${sealed} sealed` : ''}</p>
      <div class="relic-board-caption"><span>${held.length} ${held.length === 1 ? 'item' : 'items'} equipped</span><span>${sealed > 0 ? `${sealed} cells sealed` : 'All cells unlocked'}</span></div>
      <div class="relic-board-frame">
        <div data-bag-grid="c:${esc(id)}" data-container-grid="${esc(id)}"
          style="position:relative;width:${boardW}px;height:${boardH}px">${gridHtml}</div>
      </div>
      <div class="relic-return" data-drop="containerUnseat:${esc(id)}" title="Drop an equipped item here to return it to your pack.">↓ ${RELIC_COPY.returnHint}</div>
      <p class="relic-caption">Drag items from your pack into open cells.</p>
      <p class="relic-caption">${esc(def.blurb)}</p><p class="relic-caption">${this.host.lockHintHtml()}</p>`;
    if (this.rendered.get(el) === html && el.childElementCount > 0) return false;
    this.rendered.set(el, html);
    const scroll = el.scrollTop;
    el.innerHTML = html;
    decorateInventoryPanel(el);
    el.scrollTop = scroll;
    this.wireLockHoldTiles(el);
    return true;
  }

  private wireReliquaryUpper(root: ParentNode, id: string): void {
    const toggle = root.querySelector<HTMLButtonElement>('[data-reliquary-toggle]');
    const panel = this.panels.get(id);
    toggle?.addEventListener('pointerdown', ev => {
      if (ev.button !== 0 || !toggle.disabled) return;
      const kind = this.host.world().reliquaryBlock(this.host.seat());
      if (kind) this.host.storage.show(panel, '[data-reliquary-toggle]', { kind });
    });
    toggle?.addEventListener('click', () => {
      this.host.storage.request(panel, '[data-reliquary-toggle]',
        { t: 'reliquaryToggle', enabled: this.host.seat().meta.relicEnabled === false }, () => this.host.refresh());
    });
    root.querySelector<HTMLButtonElement>('[data-reliquary-lesson-seat]')?.addEventListener('click', ev => {
      const uid = Number((ev.currentTarget as HTMLButtonElement).dataset.reliquaryLessonSeat);
      this.host.storage.request(panel, '[data-reliquary-lesson-seat]', { t: 'containerPlace', container: id, uid }, () => this.host.refresh());
    });
  }

  // THE KEEPER'S MARK, HELD, on the drawer's tiles — the bag's own hold
  // gesture (a tap unseats, a hold locks), through the panel's one seam.
  private wireLockHoldTiles(root: ParentNode): void {
    root.querySelectorAll<HTMLElement>('[data-lock-uid]').forEach(t => t.addEventListener('pointerdown', ev => {
      const pad = this.host.padLock(ev);
      if ((ev.button !== 2 && !pad) || dndCarried()) return;
      const uid = Number(t.dataset.lockUid);
      if (!findCarried(this.host.seat().meta, uid)) return;
      if (!pad) { ev.preventDefault(); ev.stopPropagation(); }
      this.host.beginLockHold(ev, uid, pad);
    }));
  }

  /** One seated piece as a tile — the bag's plain gear face (rarity border,
   *  the shared item face, the lock pip), lifted by the fabric as a gearItem.
   *  A seated piece is out of the hammer's reach: it always lifts. */
  private tileHtml(i: ItemInstance, x: number, y: number): string {
    const CELL = this.host.cellPx;
    const s = itemGridSize(i);
    const r = ITEM_RARITIES[i.rarity];
    const lock = i.locked
      ? `<span style="position:absolute;top:0;right:1px;font-size:9px;line-height:10px;text-shadow:0 0 3px #000"
          title="Locked: it stays — no salvage, no drop, no sort (${esc(this.host.lockGestureText())} to unlock)">🔒</span>`
      : '';
    return `<div class="bag-item-tile" data-tip="item" data-item-uid="${i.uid}" data-bag-item="1" data-lock-uid="${i.uid}"
      data-drag="gearItem:${i.uid}" data-drop="gearTile:${i.uid}"
      style="position:absolute;left:${x * CELL}px;top:${y * CELL}px;
      width:${s.w * CELL - 2}px;height:${s.h * CELL - 2}px;background:var(--inv-item-fill,#221e2c);
      border:2px solid ${r.color};border-radius:3px;cursor:var(--cursor-point, pointer);box-sizing:border-box;
      display:flex;align-items:center;justify-content:center;font-size:${Math.min(s.w, s.h) > 1 ? 16 : 12}px;
      ${i.rarity === 'unique' ? `box-shadow:0 0 10px ${r.color};` : ''}">${itemFaceHtml(i.baseId)}${lock}</div>`;
  }

  // ---------------------------------------------------------- gestures ----

  /** The right-click TAP's verb for a piece some container takes: a seated
   *  piece UNSEATS (first fit in the bag), a bag piece SEATS (first open
   *  fit) when its board exists; null otherwise (the bag's own verbs run). */
  useVerb(item: ItemInstance, seatId: string | undefined): { label: string; run: () => void } | null {
    const world = this.host.world();
    const m = this.host.seat().meta;
    const found = findCarried(m, item.uid);
    if (!found) return null;
    const request = (action: Parameters<World['requestMeta']>[0]): void => {
      const previous = world.uiActionSeatId;
      world.uiActionSeatId = seatId ?? null;
      try {
        const root = found.where.kind === 'container' ? this.panels.get(found.where.container) : undefined;
        this.host.storage.request(root, `[data-lock-uid="${item.uid}"]`, action, () => this.host.refresh());
      } finally { world.uiActionSeatId = previous; }
    };
    if (found.where.kind === 'container') {
      const cid = found.where.container;
      return { label: 'unseat', run: () => request({ t: 'containerTake', container: cid, uid: item.uid }) };
    }
    if (found.where.kind !== 'bag') return null;
    const def = containerFor(item);
    if (!def || !containerBoard(def)) return null;
    return { label: `seat in the ${def.label}`, run: () => request({ t: 'containerPlace', container: def.id, uid: item.uid }) };
  }

  /** The tooltip's one line for a piece some container takes: where it
   *  stands and whether it speaks. null for ordinary gear. */
  tooltipNote(item: ItemInstance): { text: string; color: string } | null {
    const def = containerFor(item);
    if (!def) return null;
    const found = findCarried(this.host.seat().meta, item.uid);
    if (item.relicKey && !found) return { text: RELIC_COPY.storedNote, color: '#8a8678' };
    if (found?.where.kind === 'container') {
      const active = def.id !== 'reliquary' || this.host.seat().meta.relicEnabled !== false;
      return { text: `${def.glyph} Seated in the ${def.label} · ${active ? 'active' : 'inactive'}.`, color: '#c8a84b' };
    }
    if (def.id === 'reliquary' && found?.where.kind === 'bag') {
      return { text: RELIC_COPY.packNote, color: '#c8a84b' };
    }
    if (!containerBoard(def)) {
      return { text: `${def.glyph} Silent in the pack — ${isVaultAvailable(this.host.world().account) ? `the ${def.label} that could seat it waits in the Vault` : `find the ${def.label} to seat it`}.`, color: '#6a6478' };
    }
    return { text: `${def.glyph} Silent in the pack — seat it in the ${def.label} (the ${def.label.toUpperCase()} ribbon beside ARTS; right-click tap, or drag) to wake its lines.`, color: '#8a8678' };
  }

  /** THE LANDING LAW for a gear payload over a container cell — the engine's
   *  own verdict (containerLanding), with the payload's origin word so the
   *  drop can route place / move. */
  landing(p: DragPayload, containerId: string, cellArg: string, fresh = false): ContainerLandingView {
    if (!fresh) {
      const w = this.host.world(), seat = this.host.seat(), m = seat.meta;
      const stamp = `${seat.id}:${m.items.length}:${(m.containers[containerId] ?? []).length}:${w.lastCombatAt}:${m.relicEnabled !== false ? 1 : 0}:${w.seatHero(seat).level}`;
      if (!this.landingMemo || this.landingMemo.payload !== p || this.landingMemo.stamp !== stamp) {
        this.landingMemo = { payload: p, stamp, map: new Map() };
      }
      const key = `${containerId}:${cellArg}`;
      const hit = this.landingMemo.map.get(key);
      if (hit) return hit;
      const computed = this.computeLanding(p, containerId, cellArg);
      this.landingMemo.map.set(key, computed);
      return computed;
    }
    return this.computeLanding(p, containerId, cellArg);
  }

  private computeLanding(p: DragPayload, containerId: string, cellArg: string): ContainerLandingView {
    const [cx, cy] = cellArg.split(':').map(Number);
    const d = p.data as { grab?: { x: number; y: number } } | undefined;
    const grab = d?.grab ?? { x: 0, y: 0 };
    const x = cx - grab.x, y = cy - grab.y;
    const m = this.host.seat().meta;
    const accountItem = p.kind === 'relicTile' && containerId === 'reliquary'
      ? this.host.world().account.reliquary.items.find(i => i.uid === Number(p.arg)) : undefined;
    const carried = ['gearItem', 'relicTile'].includes(p.kind) ? findCarried(m, Number(p.arg)) : undefined;
    const found = carried ?? (accountItem ? { item: accountItem } : undefined);
    const from = found ? containerOriginOf(m, found.item.uid) : 'bag';
    const def = CONTAINERS[containerId];
    if (def?.accountStorage && (this.host.world().reliquaryRefusal(this.host.seat())
      || (accountItem && !carried && !this.host.world().canManageAccountRelics(this.host.seat())))
      && !(from === 'bag' && this.host.world().reliquaryLesson())) return { verdict: 'blocked', x, y, w: 1, h: 1, from, why: 'Leave combat before changing Relics.' };
    if (!found || !def) return { verdict: 'blocked', x, y, w: 1, h: 1, from };
    const fromKind = from === 'bag' ? 'bag' : originContainerId(from) === containerId ? 'self' : 'other';
    const level = this.host.world().seatHero(this.host.seat()).level;
    const l = containerLanding(def, containerBoard(def), m.containers[containerId] ?? [], found.item, fromKind,
      x, y, level, m.items, bagBoard());
    if (def.accountStorage && l.with && fromKind !== 'self') {
      const bagged = m.items.includes(found.item), bag = m.items.filter(i => i !== found.item).map(i => ({ ...i })), other = { ...l.with };
      const fits = bagged ? (found.item.x !== undefined && found.item.y !== undefined && placeAt(bag, other, found.item.x, found.item.y)) || autoPlace(bag, other)
        : !!planRelicStorage(this.host.world().account, l.with, undefined, found.item.relicKey);
      if (!fits) return { ...l, verdict: 'blocked', from, why: 'No room for the exchanged Relic.' };
    }
    return { ...l, from };
  }

  /** Register the drawers' drop targets with the fabric (once). */
  registerDnd(): void {
    const world = (): World => this.host.world();
    // A container CELL: seat from the bag, or re-place inside the board.
    registerDropTarget({
      kind: 'containerCell',
      accepts: (p, arg, committing) => {
        const [cid, cx, cy] = arg.split(':');
        return ['gearItem', 'relicTile'].includes(p.kind) && this.landing(p, cid, `${cx}:${cy}`, committing).verdict !== 'blocked';
      },
      refused: (p, arg) => {
        const [cid, cx, cy] = arg.split(':');
        const def = CONTAINERS[cid], seat = this.host.seat();
        if (!def?.accountStorage || !['gearItem', 'relicTile'].includes(p.kind)) return false;
        const item = findCarried(seat.meta, Number(p.arg))?.item ??
          world().account.reliquary.items.find(i => i.uid === Number(p.arg));
        const board = containerBoard(def);
        if (!item || !board) return false;
        const landing = this.landing(p, cid, `${cx}:${cy}`, true);
        const gate = !(landing.from === 'bag' && world().reliquaryLesson()) && world().reliquaryBlock(seat);
        const blocked = gate || (landing.with ? 'exchange' :
          uniqueContainerRefusal(seat.meta.containers[cid] ?? [], item) ? 'duplicate' : undefined);
        const size = itemGridSize(item);
        this.host.storage.show(this.panels.get(cid), `[data-drop="containerCell:${arg}"]`,
          blocked ? { kind: blocked, size } : gridBlock(size, landing.x, landing.y, board));
        return true;
      },
      drop: (p, arg) => {
        const [cid, cx, cy] = arg.split(':');
        const l = this.landing(p, cid, `${cx}:${cy}`, true);
        if (l.verdict === 'blocked') return;
        const uid = Number(p.arg);
        if (l.from === 'bag') world().requestMeta({ t: 'containerPlace', container: cid, uid, x: l.x, y: l.y });
        else if (originContainerId(l.from) === cid) world().requestMeta({ t: 'containerMove', container: cid, uid, x: l.x, y: l.y });
        else return;
        this.host.refresh();
      },
    });
    // THE RETURN STRIP: a seated piece dropped on it unseats, first fit.
    registerDropTarget({
      kind: 'containerUnseat',
      accepts: (p, cid) => {
        if (p.kind !== 'gearItem') return false;
        const found = findCarried(this.host.seat().meta, Number(p.arg));
        if (cid === 'reliquary' && found && (world().reliquaryRefusal(this.host.seat())
          || !autoPlace(this.host.seat().meta.items.map(i => ({ ...i })), { ...found.item }))) return false;
        return found?.where.kind === 'container' && found.where.container === cid;
      },
      refused: (p, cid) => {
        if (p.kind !== 'gearItem' || !CONTAINERS[cid]?.accountStorage) return false;
        const seat = this.host.seat(), found = findCarried(seat.meta, Number(p.arg));
        if (found?.where.kind !== 'container' || found.where.container !== cid) return false;
        this.host.storage.show(this.panels.get(cid), `[data-drop="containerUnseat:${cid}"]`,
          { kind: world().reliquaryBlock(seat) ?? 'pack', size: itemGridSize(found.item) });
        return true;
      },
      drop: (p, cid) => {
        world().requestMeta({ t: 'containerTake', container: cid, uid: Number(p.arg) });
        this.host.refresh();
      },
    });
  }
}

/** The origin-word prefix the bag's landing law reads to recognise a piece
 *  lifted from a side board (re-exported so panels.ts speaks one spelling). */
export const CONTAINER_FROM_PREFIX = CONTAINER_ORIGIN_PREFIX;
