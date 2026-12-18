// ---------------------------------------------------------------------------
// SIMULTANEOUS DOCKED PER-PLAYER CO-OP PANELS (1–4 LOCAL PLAYERS)
//
// While local co-op is active (`world.couchActive()`), every local player
// (P1..P4) gets their own independent, non-stealing character panel docked in
// their screen berth:
//   • 2 Players: P1 Left, P2 Right
//   • 3–4 Players: P1 Bottom-Left, P2 Bottom-Right, P3 Top-Left, P4 Top-Right
//
// Solo (`!world.couchActive()`) bypasses this module completely and uses the
// classic full-screen/movable solo panels untouched (THE SOLO INVARIANT).
//
// Every mutation dispatches through `world.applyAction(seat, action)` so host
// authority, inventory constraints, and WebRTC hybrid replication stay 100%
// unified. Each panel renders its own inline Item/Skill/Node Inspector so two
// players inspecting items simultaneously never fight over `#tooltip`.
// ---------------------------------------------------------------------------

import { padDisplay } from '../core/gamepad';
import {
  COUCH_CFG, couchBerthFor, couchPlayerInfo,
  type CouchBerth, type SeatProfileId,
} from '../data/couch';
import { ITEM_BASES } from '../data/itembases';
import { MONSTERS } from '../data/monsters';
import {
  choiceGroupOf, choiceLockReason, choicePickLimit, chosenOf,
} from '../data/passiveChoices';
import { rotatedPassiveAdjacency } from '../data/passiveRingRotation';
import { classStartNode, PASSIVE_NODES, type PassiveNode } from '../data/passives';
import { SKILLS } from '../data/skills';
import { SUPPORTS } from '../data/supports';
import { VOCATIONS, vocationRootId } from '../data/vocations';
import { describeItem } from '../engine/itemgen';
import {
  EQUIP_SLOTS, ITEM_RARITIES, slotsForCategory, type ItemInstance,
} from '../engine/items';
import {
  isMemoryItem, MEMORY_KINDS, memoryGroups, memoryKindOf,
  memoryProvenanceLabel,
} from '../engine/memories';
import { refundablePassiveIds } from '../engine/passiveRefund';
import { treePointBudget } from '../engine/skillEmpowerment';
import { SKILL_RARITIES, summonCrewOf, supportFitsInstOrCrew, treeNodeRefusal } from '../engine/skills';
import { treeGraph } from '../engine/skilltree';
import { ATTRIBUTE_IDS, ATTRIBUTE_TRIADS, ATTRIBUTES } from '../engine/stats';
import type { Seat, World } from '../engine/world';
import { modeById } from '../meta/modes';
import {
  keyDisplay, resolveSeatPadBinds, type Settings,
} from '../meta/settings';
import type { MetaAction } from '../net/intent';
import { esc } from './dom';
import { BagSearch, bagSearchHtml, bagSearchToggleHtml } from './bagSearch';
import { UI_SCALE_CFG } from './uiScale';
import { Z_LADDER } from './zorder';

export type CouchPanelTab = 'bag' | 'arts' | 'passives' | 'stats';

const TABS: ReadonlyArray<{ id: CouchPanelTab; label: string }> = [
  { id: 'bag', label: 'Bag & Gear' },
  { id: 'arts', label: 'Arts & Bar' },
  { id: 'passives', label: 'Passives' },
  { id: 'stats', label: 'Stats' },
];

const STYLE_ID = 'couch-dock-panels-styles';

export function installCouchPanelStyles(): void {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const el = document.createElement('style');
  el.id = STYLE_ID;
  const sideFrac = Math.round(COUCH_CFG.panels.sideWidthFrac * 100);
  const scale = `var(${UI_SCALE_CFG.cssVar}, 1)`;
  el.textContent = `
.couch-dock-panel {
  position: fixed;
  z-index: ${Z_LADDER.panel + 4};
  width: min(468px, calc(${sideFrac}vw / ${scale}));
  background: rgba(14, 12, 22, 0.95);
  border: 1.5px solid #4d4366;
  border-radius: 8px;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.72);
  color: #e6e0f0;
  font: 12px/1.35 Verdana, sans-serif;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;
}
.couch-dock-panel *, .couch-dock-panel *::before, .couch-dock-panel *::after {
  box-sizing: border-box;
  min-width: 0;
}
.couch-dock-panel[data-berth="left"] {
  left: 10px;
  top: 96px;
  bottom: 108px;
}
.couch-dock-panel[data-berth="right"] {
  right: 10px;
  top: 54px;
  bottom: 108px;
}
.couch-dock-panel[data-berth="bottom-left"] {
  left: 10px;
  bottom: 102px;
  height: calc(50dvh / ${scale} - 116px);
  max-height: calc(50dvh / ${scale} - 116px);
}
.couch-dock-panel[data-berth="bottom-right"] {
  right: 10px;
  bottom: 102px;
  height: calc(50dvh / ${scale} - 116px);
  max-height: calc(50dvh / ${scale} - 116px);
}
.couch-dock-panel[data-berth="top-left"] {
  left: 10px;
  top: 116px;
  height: calc(50dvh / ${scale} - 116px);
  max-height: calc(50dvh / ${scale} - 116px);
}
.couch-dock-panel[data-berth="top-right"] {
  right: 10px;
  top: 116px;
  height: calc(50dvh / ${scale} - 116px);
  max-height: calc(50dvh / ${scale} - 116px);
}
.cdp-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 7px 10px;
  background: rgba(24, 20, 36, 0.96);
  border-bottom: 1px solid #342c48;
  flex: 0 0 auto;
}
.cdp-badge {
  display: inline-block;
  padding: 1px 6px;
  border-radius: 7px;
  font-size: 10px;
  font-weight: bold;
  color: #0d0b14;
  margin-right: 5px;
}
.cdp-tabs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  padding: 5px 8px;
  background: rgba(18, 15, 28, 0.96);
  border-bottom: 1px solid #2d263f;
  flex: 0 0 auto;
}
.cdp-tab {
  flex: 1 1 auto;
  background: #171324;
  color: #b7aecb;
  border: 1px solid #352d4b;
  border-radius: 4px;
  padding: 4px 7px;
  font: 11px Verdana, sans-serif;
  cursor: var(--cursor-point, pointer);
  text-align: center;
}
.cdp-tab[data-active="true"] {
  background: #2b2340;
  color: #ffe88e;
  border-color: #e8c252;
  font-weight: bold;
}
.cdp-body {
  flex: 1 1 auto;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.cdp-sec {
  background: rgba(20, 17, 30, 0.85);
  border: 1px solid #2f2842;
  border-radius: 6px;
  padding: 7px 8px;
}
.cdp-sec-title {
  font-size: 11px;
  font-weight: bold;
  color: #c8bfe0;
  margin-bottom: 5px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.cdp-grid-doll {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(126px, 1fr));
  gap: 4px;
}
.cdp-grid-items {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.cdp-item-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  width: 100%;
  text-align: left;
  background: #14111f;
  border: 1px solid #352e4a;
  border-radius: 4px;
  padding: 5px 7px;
  color: #e6e0f0;
  font: 11px Verdana, sans-serif;
  cursor: var(--cursor-point, pointer);
}
.cdp-item-btn[data-sel="true"] {
  background: #251e38;
  border-color: #e8c252;
}
.cdp-btn {
  background: #1c172b;
  color: #e6d88c;
  border: 1px solid #4a3f64;
  border-radius: 4px;
  padding: 4px 8px;
  font: 11px Verdana, sans-serif;
  cursor: var(--cursor-point, pointer);
}
.cdp-btn-primary {
  background: #2b2414;
  border-color: #e8c252;
  color: #ffea92;
  font-weight: bold;
}
.cdp-btn-danger {
  color: #e49c9c;
  border-color: #6b3d46;
}
.cdp-btn:disabled {
  opacity: 0.45;
  cursor: var(--cursor-default, default);
}
.cdp-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}
.cdp-sub {
  font-size: 10.5px;
  color: #9e96b4;
  line-height: 1.35;
}
.cdp-inspector {
  background: #181427;
  border: 1px solid #605182;
  border-radius: 6px;
  padding: 8px 9px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.cdp-bar-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
}
.cdp-slot-chip {
  background: #14111f;
  border: 1px solid #38304f;
  border-radius: 4px;
  padding: 4px 5px;
  text-align: left;
  color: #e6e0f0;
  font: 10.5px Verdana, sans-serif;
  cursor: var(--cursor-point, pointer);
}
.cdp-slot-chip[data-sel="true"] {
  border-color: #e8c252;
  background: #27203a;
}
.cdp-stat-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 3px 10px;
  font-size: 11px;
}
.cdp-stat-row {
  display: flex;
  justify-content: space-between;
  gap: 4px;
  border-bottom: 1px dotted rgba(90, 80, 120, 0.3);
  padding: 2px 0;
}
.cdp-star-svg {
  width: 100%;
  height: 158px;
  background: radial-gradient(circle at 50% 50%, #19142b 0%, #0d0a16 100%);
  border: 1px solid #322a48;
  border-radius: 5px;
  display: block;
}
`;
  document.head.appendChild(el);
}

export interface CouchPanelDeps {
  getWorld: () => World;
  getSettings: () => Settings;
  getP1Mode: () => 'auto' | 'kbm' | 'pad';
  onOpenParkPointer?: (seatId: string, berth: CouchBerth) => void;
}

class CouchSeatPanel {
  readonly root: HTMLDivElement;
  private headEl: HTMLDivElement;
  private readonly nameEl: HTMLDivElement;
  private readonly searchButton: HTMLButtonElement;
  readonly search: BagSearch;
  private tabsEl: HTMLDivElement;
  private bodyEl: HTMLDivElement;

  tab: CouchPanelTab = 'bag';
  private selectedItemUid: number | null = null;
  private selectedEquipSlot: string | null = null;
  private selectedBarSlot = 0;
  private selectedSkillId: string | null = null;
  private selectedNodeId: string | null = null;
  private starZoom = 1;
  private pointerDownDepth = 0;
  private lastHeadSig = '';
  private lastTabsSig = '';
  private lastBodySig = '';

  constructor(
    readonly seatId: string,
    private readonly deps: CouchPanelDeps,
    private readonly onCloseSelf: (seatId: string) => void,
  ) {
    this.root = document.createElement('div');
    this.root.className = `${UI_SCALE_CFG.markerClass} couch-dock-panel`;
    this.root.dataset.couchSeat = seatId;

    this.root.addEventListener('pointerdown', () => { this.pointerDownDepth++; }, true);
    const release = (): void => {
      if (this.pointerDownDepth > 0) this.pointerDownDepth--;
    };
    this.root.addEventListener('pointerup', release, true);
    this.root.addEventListener('pointercancel', release, true);

    this.headEl = document.createElement('div');
    this.headEl.className = 'cdp-head';
    this.headEl.innerHTML = `<div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1"></div>
      ${bagSearchToggleHtml}
      <button class="cdp-btn cdp-btn-danger" data-cdp-close="1" title="Close">✕</button>`;
    this.nameEl = this.headEl.querySelector('div')!;
    this.searchButton = this.headEl.querySelector<HTMLButtonElement>('.bag-find-toggle')!;

    this.tabsEl = document.createElement('div');
    this.tabsEl.className = 'cdp-tabs';
    this.tabsEl.addEventListener('click', this.onTabsClick);

    this.bodyEl = document.createElement('div');
    this.bodyEl.className = 'cdp-body';
    this.bodyEl.addEventListener('click', this.onBodyClick);

    this.root.append(this.headEl, this.tabsEl, this.bodyEl);
    this.bodyEl.insertAdjacentHTML('beforebegin', bagSearchHtml);
    this.search = new BagSearch(this.root, this.searchButton, true);
    this.headEl.addEventListener('click', (ev) => {
      const btn = (ev.target as HTMLElement | null)?.closest<HTMLButtonElement>('button[data-cdp-close]');
      if (btn) this.onCloseSelf(this.seatId);
    });
  }

  mount(): void {
    if (!this.root.isConnected) document.body.appendChild(this.root);
  }

  unmount(): void {
    this.pointerDownDepth = 0;
    this.root.remove();
  }

  setTab(tab: CouchPanelTab): void {
    this.tab = tab;
    this.render(true);
  }

  stepTab(delta: -1 | 1): void {
    const idx = TABS.findIndex(t => t.id === this.tab);
    const next = TABS[(idx + delta + TABS.length) % TABS.length];
    this.tab = next.id;
    this.render(true);
  }

  private resolveSeat(): { seat: Seat; playerNum: 1 | 2 | 3 | 4; berth: CouchBerth; profileKey: SeatProfileId } | null {
    const w = this.deps.getWorld();
    const total = 1 + w.couchSeats().length;
    if (this.seatId === w.localSeat.id) {
      return {
        seat: w.localSeat,
        playerNum: 1,
        berth: couchBerthFor(1, total),
        profileKey: 'p1',
      };
    }
    const s = w.seats.find(st => st.id === this.seatId && st.couch);
    if (!s) return null;
    const num = s.couch?.playerNum ?? 2;
    return {
      seat: s,
      playerNum: num,
      berth: s.couch?.berth ?? couchBerthFor(num, total),
      profileKey: s.couch?.profileKey ?? couchPlayerInfo(num).profileKey,
    };
  }

  render(force = false): void {
    if (!force && this.pointerDownDepth > 0) return;
    const ctx = this.resolveSeat();
    if (!ctx) {
      this.onCloseSelf(this.seatId);
      return;
    }
    const { seat, playerNum, berth, profileKey } = ctx;
    const info = couchPlayerInfo(playerNum);
    const w = this.deps.getWorld();
    const hero = w.seatHero(seat);
    const m = seat.meta;

    if (this.root.dataset.berth !== berth) this.root.dataset.berth = berth;
    this.root.style.borderColor = `${info.color}aa`;

    const headHtml = `
      <span class="cdp-badge" style="background:${info.color}">${esc(info.label)}</span>
      <strong style="color:${info.color}">${esc(m.name || m.classDef.name)}</strong>
      <span class="cdp-sub"> · Lv ${hero.level} ${esc(m.classDef.name)}</span>`;
    if (headHtml !== this.lastHeadSig) {
      this.lastHeadSig = headHtml;
      this.nameEl.innerHTML = headHtml;
    }

    const passivePip = m.passivePoints > 0 ? ` (${m.passivePoints})` : '';
    const bagCount = m.items.length;
    const tabsHtml = TABS.map(t => {
      const extra = t.id === 'passives' ? passivePip : t.id === 'bag' ? ` (${bagCount})` : '';
      return `<button class="cdp-tab" data-tab="${t.id}" data-active="${this.tab === t.id}">${esc(t.label + extra)}</button>`;
    }).join('');
    if (tabsHtml !== this.lastTabsSig) {
      this.lastTabsSig = tabsHtml;
      this.tabsEl.innerHTML = tabsHtml;
    }

    let bodyHtml = '';
    switch (this.tab) {
      case 'bag': bodyHtml = this.renderBagTab(w, seat); break;
      case 'arts': bodyHtml = this.renderArtsTab(w, seat, playerNum, profileKey); break;
      case 'passives': bodyHtml = this.renderPassivesTab(w, seat); break;
      case 'stats': bodyHtml = this.renderStatsTab(w, seat); break;
    }
    const replaced = force || bodyHtml !== this.lastBodySig;
    if (replaced) {
      this.lastBodySig = bodyHtml;
      this.bodyEl.innerHTML = bodyHtml;
      this.searchButton.hidden = this.tab !== 'bag';
      if (this.searchButton.hidden) this.search.collapse();
    }
    if (this.tab === 'bag') this.search.sync(m.items, replaced);
  }

  private dispatch(action: MetaAction): void {
    const ctx = this.resolveSeat();
    if (!ctx) return;
    const w = this.deps.getWorld();
    w.applyAction(ctx.seat, action);
    this.render(true);
  }

  // --- TAB 1: BAG & GEAR ----------------------------------------------------

  private renderBagTab(w: World, seat: Seat): string {
    const m = seat.meta;
    const enabledSlots = EQUIP_SLOTS.filter(s => s.enabled);

    // Resolve current inspector target (either an equipped slot or a bag item uid)
    let inspected: { item: ItemInstance; wornSlot?: string } | null = null;
    if (this.selectedEquipSlot) {
      const eq = m.equipped[this.selectedEquipSlot];
      if (eq) inspected = { item: eq, wornSlot: this.selectedEquipSlot };
      else this.selectedEquipSlot = null;
    }
    if (!inspected && this.selectedItemUid !== null) {
      const bagHit = m.items.find(i => i.uid === this.selectedItemUid);
      if (bagHit) inspected = { item: bagHit };
      else this.selectedItemUid = null;
    }

    const dollHtml = enabledSlots.map(slot => {
      const eq = m.equipped[slot.id];
      const col = eq ? ITEM_RARITIES[eq.rarity]?.color ?? '#dcd6ea' : '#6f6785';
      const sel = inspected?.wornSlot === slot.id;
      return `<button class="cdp-item-btn" data-sel="${sel}" data-inspect-slot="${esc(slot.id)}">
        <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
          <span class="cdp-sub">${esc(slot.label)}:</span>
          <span style="color:${col};font-weight:${eq ? 'bold' : 'normal'}"> ${esc(eq ? eq.name : 'Empty')}</span>
        </span>
        ${eq?.locked ? '<span title="Locked">🔒</span>' : ''}
      </button>`;
    }).join('');

    const itemsHtml = m.items.length === 0
      ? `<div class="cdp-sub">Bag is empty — walk over loot or press Pickup.</div>`
      : m.items.map(it => {
        const sel = !inspected?.wornSlot && inspected?.item.uid === it.uid;
        let col = ITEM_RARITIES[it.rarity]?.color ?? '#e6e0f0';
        let tag = '';
        if (isMemoryItem(it)) {
          const mk = memoryKindOf(it)!;
          col = MEMORY_KINDS[mk].color;
          tag = `×${it.mem?.length ?? 0}`;
        } else if (it.gem) {
          if (it.gem.kind === 'skill') {
            col = SKILL_RARITIES[it.gem.rarity]?.color ?? col;
            tag = `Art Lv ${it.gem.level}`;
          } else {
            col = '#8ecae6';
            tag = `Support Lv ${it.gem.level}`;
          }
        } else {
          const base = ITEM_BASES[it.baseId];
          tag = base ? base.category : `T${it.tier}`;
        }
        return `<button class="cdp-item-btn" data-sel="${sel}" data-inspect-uid="${it.uid}">
          <span style="color:${col};font-weight:bold;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${it.locked ? '🔒 ' : ''}${esc(it.name)}</span>
          <span class="cdp-sub" style="flex:0 0 auto">${esc(tag)}</span>
        </button>`;
      }).join('');

    const essRows = Object.entries(m.essences).filter(([, c]) => c > 0);
    const abEssRows = Object.entries(m.abilityEssences).filter(([, c]) => c > 0);
    const walletText = [
      ...essRows.map(([k, v]) => `${k}: ${v}`),
      ...abEssRows.map(([k, v]) => `Ability T${k}: ${v}`),
    ].join(' · ');

    return `
      ${inspected ? this.renderItemInspector(w, seat, inspected.item, inspected.wornSlot) : ''}
      <div class="cdp-sec">
        <div class="cdp-sec-title"><span>Equipped Gear</span></div>
        <div class="cdp-grid-doll">${dollHtml}</div>
      </div>
      <div class="cdp-sec">
        <div class="cdp-sec-title">
          <span>Pack (${m.items.length} items)</span>
          <button class="cdp-btn" data-bag-sort="1">Sort Pack</button>
        </div>
        <div class="cdp-grid-items">${itemsHtml}</div>
      </div>
      ${walletText ? `<div class="cdp-sec"><div class="cdp-sec-title"><span>Essences</span></div><div class="cdp-sub">${esc(walletText)}</div></div>` : ''}
    `;
  }

  private renderItemInspector(w: World, seat: Seat, item: ItemInstance, wornSlot?: string): string {
    const m = seat.meta;

    // 1. Memory Pouch Inspector & Inline Recall!
    if (isMemoryItem(item)) {
      const kind = memoryKindOf(item)!;
      const def = MEMORY_KINDS[kind];
      const groups = memoryGroups(item.mem ?? []);
      const groupsHtml = groups.map(g => {
        const monName = MONSTERS[g.d]?.name;
        const prov = memoryProvenanceLabel(g.d, monName);
        if (def.facets) {
          return `<div class="cdp-row" style="justify-content:space-between;border-top:1px solid #2b243d;padding-top:4px">
            <span><strong>${esc(prov)}</strong> <span class="cdp-sub">×${g.count}</span></span>
            <span class="cdp-row">${ATTRIBUTE_TRIADS.map(tr =>
              `<button class="cdp-btn cdp-btn-primary" data-recall="${item.uid}:${esc(g.key)}:${tr.lead}">Recall ${esc(ATTRIBUTES[tr.lead].short)}</button>`,
            ).join('')}</span>
          </div>`;
        }
        return `<div class="cdp-row" style="justify-content:space-between;border-top:1px solid #2b243d;padding-top:4px">
          <span><strong>${esc(prov)}</strong> <span class="cdp-sub">×${g.count}</span></span>
          <button class="cdp-btn cdp-btn-primary" data-recall="${item.uid}:${esc(g.key)}:">Recall</button>
        </div>`;
      }).join('');
      return `<div class="cdp-inspector">
        <div style="font-weight:bold;color:${def.color}">${esc(def.glyph)} ${esc(item.name)} (×${item.mem?.length ?? 0})</div>
        <div class="cdp-sub">${esc(def.recallDescription)}</div>
        ${groupsHtml}
        <div class="cdp-row" style="margin-top:4px">
          <button class="cdp-btn cdp-btn-danger" data-drop-uid="${item.uid}">Drop Pouch (Share)</button>
        </div>
      </div>`;
    }

    // 2. Loose Skill / Support Gem Wrapper Inspector!
    if (item.gem) {
      if (item.gem.kind === 'skill') {
        const sDef = SKILLS[item.gem.skillId];
        const col = SKILL_RARITIES[item.gem.rarity]?.color ?? '#ffe680';
        return `<div class="cdp-inspector">
          <div style="font-weight:bold;color:${col}">${esc(sDef?.name ?? item.name)} · Lv ${item.gem.level} (${esc(item.gem.rarity)})</div>
          <div class="cdp-sub">${esc(sDef?.description ?? '')}</div>
          <div class="cdp-row" style="margin-top:4px">
            <button class="cdp-btn cdp-btn-primary" data-learn-uid="${item.uid}">Learn &amp; Equip</button>
            <button class="cdp-btn" data-lock-toggle="${item.uid}">${item.locked ? 'Unlock' : 'Lock 🔒'}</button>
            <button class="cdp-btn cdp-btn-danger" data-drop-uid="${item.uid}" ${item.gem.granted ? 'disabled' : ''}>Drop (Trade)</button>
          </div>
        </div>`;
      }
      const supDef = SUPPORTS[item.gem.supportId];
      const compatibleSkills = [...m.knownSkills.values()].filter(sk => {
        if (!supDef) return false;
        const crew = summonCrewOf(
          sk.def.delivery.type === 'summon' ? sk.def.delivery : undefined,
          id => MONSTERS[id],
          id => SKILLS[id],
        );
        return supportFitsInstOrCrew(supDef, sk, crew, item.gem?.kind === 'support' ? item.gem.rolled : undefined);
      });
      return `<div class="cdp-inspector">
        <div style="font-weight:bold;color:#8ecae6">${esc(supDef?.name ?? item.name)} · Support Lv ${item.gem.level}</div>
        <div class="cdp-sub">${esc(supDef?.description ?? '')}</div>
        ${compatibleSkills.length ? `<div class="cdp-row" style="margin-top:4px">
          <span class="cdp-sub">Socket into:</span>
          ${compatibleSkills.map(sk => `<button class="cdp-btn cdp-btn-primary" data-socket-sup="${item.uid}:${esc(sk.def.id)}">${esc(sk.def.name)}</button>`).join('')}
        </div>` : `<div class="cdp-sub">No learned skills match this support’s tags yet.</div>`}
        <div class="cdp-row" style="margin-top:4px">
          <button class="cdp-btn" data-lvl-sup-inv="${item.uid}">Level Up (+Essence)</button>
          <button class="cdp-btn" data-lock-toggle="${item.uid}">${item.locked ? 'Unlock' : 'Lock 🔒'}</button>
          <button class="cdp-btn cdp-btn-danger" data-drop-uid="${item.uid}">Drop (Trade)</button>
        </div>
      </div>`;
    }

    // 3. Standard Gear / Relic Inspector via engine `describeItem(item)`!
    const desc = describeItem(item);
    const base = ITEM_BASES[item.baseId];
    const fitSlots = base ? slotsForCategory(base.category) : [];
    const linesHtml = [
      ...desc.defense.map(d => `<div style="color:${d.augmented ? '#8fd4ff' : '#dcd6ea'}">${esc(d.text)}</div>`),
      ...desc.implicit.map(l => `<div style="color:#b8b0d0">${esc(l)}</div>`),
      ...desc.affix.map(a => `<div style="color:#9ec5ff">${esc(a.text)} <span class="cdp-sub">[${esc(a.tag)}]</span></div>`),
      ...desc.unique.map(u => `<div style="color:#f0b27a">${esc(u)}</div>`),
    ].join('');

    const actions: string[] = [];
    if (wornSlot) {
      actions.push(`<button class="cdp-btn cdp-btn-primary" data-unequip-slot="${esc(wornSlot)}">Unequip</button>`);
    } else if (fitSlots.length === 1) {
      actions.push(`<button class="cdp-btn cdp-btn-primary" data-equip-uid="${item.uid}:">Equip (${esc(fitSlots[0].label)})</button>`);
    } else if (fitSlots.length > 1) {
      for (const s of fitSlots) {
        actions.push(`<button class="cdp-btn cdp-btn-primary" data-equip-uid="${item.uid}:${esc(s.id)}">Equip ${esc(s.label)}</button>`);
      }
    }
    actions.push(`<button class="cdp-btn" data-lock-toggle="${item.uid}">${item.locked ? 'Unlock' : 'Lock 🔒'}</button>`);
    actions.push(`<button class="cdp-btn cdp-btn-danger" data-drop-uid="${item.uid}">Drop (Trade)</button>`);
    if (!wornSlot && !item.locked && w.nearSalvage(seat)) {
      actions.push(`<button class="cdp-btn cdp-btn-danger" data-salvage-uid="${item.uid}:break">Salvage</button>`);
    } else if (!wornSlot && !item.locked && w.nearAnyVendor(seat)) {
      actions.push(`<button class="cdp-btn cdp-btn-danger" data-salvage-uid="${item.uid}:sell">Sell</button>`);
    }

    return `<div class="cdp-inspector">
      <div style="font-weight:bold;color:${desc.color}">${item.locked ? '🔒 ' : ''}${esc(desc.title)}</div>
      <div class="cdp-sub">${esc(desc.baseLine)}${desc.reqLine ? ' · ' + esc(desc.reqLine) : ''}</div>
      <div style="font-size:11px;line-height:1.35">${linesHtml}</div>
      <div class="cdp-row" style="margin-top:4px">${actions.join('')}</div>
    </div>`;
  }

  // --- TAB 2: ARTS & ACTION BAR ---------------------------------------------

  private slotLabelsFor(playerNum: 1 | 2 | 3 | 4, profileKey: SeatProfileId): string[] {
    const s = this.deps.getSettings();
    const usePad = playerNum > 1 || this.deps.getP1Mode() === 'pad';
    if (usePad) {
      const pb = resolveSeatPadBinds(s, profileKey);
      return [
        pb.skillSlot0, pb.skillSlot1, pb.skillSlot2, pb.skillSlot3,
        pb.skillSlot4, pb.skillSlot5, pb.skillSlot6, pb.skillSlot7,
      ].map(padDisplay);
    }
    const kb = s.keybinds;
    return [
      'LMB', 'RMB', kb.skillSlot2, kb.skillSlot3, kb.skillSlot4,
      kb.skillSlot5, kb.skillSlot6, kb.skillSlot7,
    ].map(keyDisplay);
  }

  private renderArtsTab(w: World, seat: Seat, playerNum: 1 | 2 | 3 | 4, profileKey: SeatProfileId): string {
    const hero = w.seatHero(seat);
    const m = seat.meta;
    const labels = this.slotLabelsFor(playerNum, profileKey);

    const barHtml = hero.skills.map((inst, idx) => {
      const sel = this.selectedBarSlot === idx;
      return `<button class="cdp-slot-chip" data-sel="${sel}" data-bar-slot="${idx}">
        <div class="cdp-sub">#${idx + 1} · <strong>${esc(labels[idx] ?? '')}</strong></div>
        <div style="color:${inst ? inst.def.color : '#6f6785'};font-weight:${inst ? 'bold' : 'normal'};overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(inst ? inst.def.name : 'Empty')}</div>
      </button>`;
    }).join('');

    const known = [...m.knownSkills.values()];
    if (this.selectedSkillId && !m.knownSkills.has(this.selectedSkillId)) {
      this.selectedSkillId = null;
    }
    const activeSkill = (this.selectedSkillId ? m.knownSkills.get(this.selectedSkillId) : known[0]) ?? null;

    const skillsHtml = known.length === 0
      ? `<div class="cdp-sub">No learned arts yet — learn a skill gem from your bag below.</div>`
      : known.map(inst => {
        const budget = inst.def.tree && inst.level >= inst.def.tree.level ? treePointBudget(inst) : null;
        const pip = budget && budget.free > 0 ? ` · ★${budget.free} Tree Pt` : '';
        const sel = activeSkill?.def.id === inst.def.id;
        return `<button class="cdp-item-btn" data-sel="${sel}" data-sel-skill="${esc(inst.def.id)}">
          <span style="color:${inst.def.color};font-weight:bold">${esc(inst.def.name)} <span class="cdp-sub">Lv ${inst.level}${esc(pip)}</span></span>
          <span class="cdp-sub">${esc(inst.rarity ?? 'common')}</span>
        </button>`;
      }).join('');

    let skillDetail = '';
    if (activeSkill) {
      const sid = activeSkill.def.id;
      const socks = activeSkill.sockets.map((sup, si) => {
        if (!sup) return `<span class="cdp-sub">[Empty Socket #${si + 1}]</span>`;
        return `<span class="cdp-row" style="background:#141020;padding:2px 6px;border-radius:4px;border:1px solid #383050">
          <span style="color:#8ecae6">${esc(sup.def.name)} Lv ${sup.level}</span>
          <button class="cdp-btn" data-lvl-sup-sock="${esc(sid)}:${si}" title="Level Support">+</button>
          <button class="cdp-btn cdp-btn-danger" data-unsocket="${esc(sid)}:${si}" title="Unsocket">✕</button>
        </span>`;
      }).join(' ');

      const crew = summonCrewOf(
        activeSkill.def.delivery.type === 'summon' ? activeSkill.def.delivery : undefined,
        id => MONSTERS[id],
        id => SKILLS[id],
      );
      const bagSupports = m.items.filter(
        it => it.gem?.kind === 'support' && SUPPORTS[it.gem.supportId]
          && supportFitsInstOrCrew(SUPPORTS[it.gem.supportId], activeSkill, crew, it.gem.rolled),
      );

      let treeHtml = '';
      const graph = activeSkill.def.tree && activeSkill.level >= activeSkill.def.tree.level
        ? treeGraph(activeSkill.def)
        : undefined;
      if (graph) {
        const budget = treePointBudget(activeSkill);
        const taken = new Set(activeSkill.treeNodes ?? []);
        const graphNodes = [...graph.nodes.values()].map(gn => gn.node);
        treeHtml = `<div style="border-top:1px solid #2e2744;padding-top:5px;margin-top:4px">
          <div class="cdp-sub" style="color:#ffd700;margin-bottom:3px">Art Specialization (${budget.free} free / ${budget.total} total)</div>
          <div class="cdp-grid-items">${graphNodes.map(nd => {
            const isOwned = taken.has(nd.id);
            const refusal = isOwned ? null : treeNodeRefusal(activeSkill, nd.id);
            return `<div class="cdp-row" style="justify-content:space-between;background:#13101d;padding:4px 6px;border-radius:4px">
              <div style="flex:1 1 140px">
                <div style="font-weight:bold;color:${isOwned ? '#ffd700' : '#dcd6ea'}">${isOwned ? '✓ ' : ''}${esc(nd.name)}</div>
                <div class="cdp-sub">${esc(nd.description ?? '')}</div>
              </div>
              ${isOwned ? '' : `<button class="cdp-btn cdp-btn-primary" data-pick-skill-node="${esc(sid)}:${esc(nd.id)}" ${refusal ? 'disabled' : ''} title="${esc(refusal ?? '')}">Allocate</button>`}
            </div>`;
          }).join('')}</div>
        </div>`;
      }

      skillDetail = `<div class="cdp-inspector">
        <div style="font-weight:bold;color:${activeSkill.def.color}">${esc(activeSkill.def.name)} · Lv ${activeSkill.level}</div>
        <div class="cdp-sub">${esc(activeSkill.def.description)}</div>
        <div class="cdp-row" style="margin-top:3px">
          <button class="cdp-btn cdp-btn-primary" data-bind-bar="${this.selectedBarSlot}:${esc(sid)}">Bind → Slot #${this.selectedBarSlot + 1} (${esc(labels[this.selectedBarSlot] ?? '')})</button>
          <button class="cdp-btn" data-lvl-skill="${esc(sid)}">Level Up (+Essence)</button>
          <button class="cdp-btn cdp-btn-danger" data-unlearn-skill="${esc(sid)}">Unlearn to Pack</button>
        </div>
        <div class="cdp-row" style="margin-top:4px">${socks}</div>
        ${bagSupports.length ? `<div class="cdp-row" style="margin-top:3px">
          <span class="cdp-sub">Socket from pack:</span>
          ${bagSupports.map(it => `<button class="cdp-btn" data-socket-sup="${it.uid}:${esc(sid)}">${esc(it.name)}</button>`).join('')}
        </div>` : ''}
        ${treeHtml}
      </div>`;
    }

    // Missing class starters that can be re-kindled for free
    const missingStarters = (m.opening.length ? m.opening : m.classDef.bar)
      .filter((id): id is string => !!id && !!SKILLS[id] && !m.knownSkills.has(id)
        && !m.items.some(it => it.gem?.kind === 'skill' && it.gem.skillId === id));

    return `
      <div class="cdp-sec">
        <div class="cdp-sec-title">
          <span>Action Bar (Select slot #${this.selectedBarSlot + 1})</span>
          ${hero.skills[this.selectedBarSlot] ? `<button class="cdp-btn" data-clear-bar="${this.selectedBarSlot}">Clear Slot</button>` : ''}
        </div>
        <div class="cdp-bar-grid">${barHtml}</div>
      </div>
      ${skillDetail}
      <div class="cdp-sec">
        <div class="cdp-sec-title"><span>Learned Arts (${known.length})</span></div>
        <div class="cdp-grid-items">${skillsHtml}</div>
        ${missingStarters.length ? `<div class="cdp-row" style="margin-top:6px">
          <span class="cdp-sub">Re-kindle starter:</span>
          ${missingStarters.map(id => `<button class="cdp-btn" data-reacquire="${esc(id)}">${esc(SKILLS[id].name)}</button>`).join('')}
        </div>` : ''}
      </div>
    `;
  }

  // --- TAB 3: PASSIVE CONSTELLATION -----------------------------------------

  private renderPassivesTab(w: World, seat: Seat): string {
    const m = seat.meta;
    const adj = rotatedPassiveAdjacency(m.ringRotations);
    const startId = classStartNode(m.classDef.id);
    const alloc = m.allocated;

    // Collect allocatable next-step nodes (adjacent to any allocated node, or unallocated start/vocation root)
    const nextIds = new Set<string>();
    if (!alloc.has(startId) && PASSIVE_NODES[startId]) nextIds.add(startId);
    for (const vocId of m.vocations) {
      const vr = vocationRootId(vocId);
      if (!alloc.has(vr) && PASSIVE_NODES[vr]) nextIds.add(vr);
    }
    for (const id of alloc) {
      for (const nb of adj[id] ?? []) {
        const nd = PASSIVE_NODES[nb];
        if (!nd) continue;
        if (nd.vocation && !m.vocations.includes(nd.vocation)) continue;
        if (!alloc.has(nb)) {
          nextIds.add(nb);
        }
      }
      // Also include already-allocated multi-pick choice nodes that still have unspent picks!
      const selfNode = PASSIVE_NODES[id];
      if (selfNode?.choice && chosenOf(m.choices, id).length < choicePickLimit(selfNode)) {
        nextIds.add(id);
      }
    }

    const availableNodes = [...nextIds]
      .map(id => PASSIVE_NODES[id])
      .filter((n): n is PassiveNode => !!n)
      .sort((a, b) => {
        const rank = (k: PassiveNode['kind']): number =>
          k === 'keystone' ? 0 : k === 'notable' ? 1 : k === 'choice' ? 2 : k === 'vocation' ? 3 : 4;
        return rank(a.kind) - rank(b.kind) || a.name.localeCompare(b.name);
      });

    if (this.selectedNodeId && !PASSIVE_NODES[this.selectedNodeId]) {
      this.selectedNodeId = null;
    }
    const focusNode = (this.selectedNodeId ? PASSIVE_NODES[this.selectedNodeId] : availableNodes[0]) ?? PASSIVE_NODES[startId];
    const refundable = w.nearFont(seat) ? refundablePassiveIds(m, adj) : new Set<string>();

    // Build centered SVG viewport around focusNode / allocated centroid
    const svgHtml = this.buildMiniStarSvg(alloc, nextIds, adj, focusNode);

    let inspectorHtml = '';
    if (focusNode) {
      const isAlloc = alloc.has(focusNode.id);
      const isNext = nextIds.has(focusNode.id);
      const canRefund = refundable.has(focusNode.id);
      const pts = focusNode.vocation ? m.vocationPoints : m.passivePoints;
      const group = choiceGroupOf(focusNode);
      const chosen = chosenOf(m.choices, focusNode.id);

      let choiceHtml = '';
      if (group && (isNext || (isAlloc && chosen.length < choicePickLimit(focusNode)))) {
        choiceHtml = `<div class="cdp-grid-items" style="margin-top:4px">${group.options.map(opt => {
          const already = chosen.includes(opt.id);
          const lockReason = already ? null : choiceLockReason(focusNode, opt.id, m.choices, PASSIVE_NODES);
          return `<div class="cdp-row" style="justify-content:space-between;background:#13101e;padding:4px 6px;border-radius:4px">
            <div style="flex:1 1 130px">
              <div style="font-weight:bold;color:${already ? '#ffd700' : '#e6e0f0'}">${already ? '✓ ' : ''}${esc(opt.name)}</div>
              <div class="cdp-sub">${esc(opt.description)}</div>
              ${lockReason ? `<div class="cdp-sub" style="color:#e08a8a">${esc(lockReason)}</div>` : ''}
            </div>
            ${already ? '' : `<button class="cdp-btn cdp-btn-primary" data-alloc-node="${esc(focusNode.id)}:${esc(opt.id)}" ${pts <= 0 || !!lockReason ? 'disabled' : ''}>Choose</button>`}
          </div>`;
        }).join('')}</div>`;
      }

      inspectorHtml = `<div class="cdp-inspector">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
          <strong style="color:${isAlloc ? '#ffd700' : isNext ? '#6ee2ff' : '#b8b0cc'}">${esc(focusNode.name)}</strong>
          <span class="cdp-sub">${esc(focusNode.kind.toUpperCase())}</span>
        </div>
        <div class="cdp-sub">${esc(focusNode.description || (group ? group.name : 'Passive constellation node'))}</div>
        ${choiceHtml}
        <div class="cdp-row" style="margin-top:3px">
          ${!group && isNext && !isAlloc ? `<button class="cdp-btn cdp-btn-primary" data-alloc-node="${esc(focusNode.id)}:" ${pts <= 0 ? 'disabled' : ''}>Allocate (1 Pt)</button>` : ''}
          ${canRefund ? `<button class="cdp-btn cdp-btn-danger" data-refund-node="${esc(focusNode.id)}">Refund at Font</button>` : ''}
        </div>
      </div>`;
    }

    const availListHtml = availableNodes.length === 0
      ? `<div class="cdp-sub">No adjacent unallocated nodes.</div>`
      : availableNodes.slice(0, 24).map(nd => {
        const sel = focusNode?.id === nd.id;
        const badgeCol = nd.kind === 'keystone' ? '#f0a868' : nd.kind === 'notable' ? '#ffd700' : '#7fd8f5';
        return `<button class="cdp-item-btn" data-sel="${sel}" data-sel-node="${esc(nd.id)}">
          <span style="color:${badgeCol};font-weight:bold">${esc(nd.name)}</span>
          <span class="cdp-sub">${esc(nd.kind)}</span>
        </button>`;
      }).join('');

    return `
      <div class="cdp-sec">
        <div class="cdp-sec-title">
          <span style="color:${m.passivePoints > 0 ? '#ffd700' : '#c8bfe0'}">Passive Points: ${m.passivePoints}${m.vocationPoints > 0 ? ` · Vocation: ${m.vocationPoints}` : ''}</span>
          <span class="cdp-row">
            <button class="cdp-btn" data-star-zoom="0.75">−</button>
            <button class="cdp-btn" data-star-zoom="1.33">+</button>
          </span>
        </div>
        ${svgHtml}
      </div>
      ${inspectorHtml}
      <div class="cdp-sec">
        <div class="cdp-sec-title"><span>Reachable Next Nodes (${availableNodes.length})</span></div>
        <div class="cdp-grid-items">${availListHtml}</div>
      </div>
    `;
  }

  private buildMiniStarSvg(
    alloc: ReadonlySet<string>,
    nextIds: ReadonlySet<string>,
    adj: Record<string, string[]>,
    focus: PassiveNode | undefined,
  ): string {
    let cx = focus?.x ?? 2000;
    let cy = focus?.y ?? 2000;
    if (!focus && alloc.size > 0) {
      let sx = 0, sy = 0, n = 0;
      for (const id of alloc) {
        const nd = PASSIVE_NODES[id];
        if (nd && !nd.realm) { sx += nd.x; sy += nd.y; n++; }
      }
      if (n > 0) { cx = sx / n; cy = sy / n; }
    }
    const span = Math.round(540 / this.starZoom);
    const minX = cx - span, minY = cy - span * 0.56;
    const vw = span * 2, vh = span * 1.12;

    // Collect visible neighborhood nodes within the box
    const vis: PassiveNode[] = [];
    const visSet = new Set<string>();
    for (const id in PASSIVE_NODES) {
      const nd = PASSIVE_NODES[id];
      if (!nd || nd.realm) continue;
      if (nd.x >= minX - 60 && nd.x <= minX + vw + 60 && nd.y >= minY - 60 && nd.y <= minY + vh + 60) {
        vis.push(nd);
        visSet.add(id);
      }
    }

    const lines: string[] = [];
    for (const nd of vis) {
      for (const nbId of adj[nd.id] ?? []) {
        if (nbId < nd.id || !visSet.has(nbId)) continue;
        const nb = PASSIVE_NODES[nbId];
        if (!nb) continue;
        const bothAlloc = alloc.has(nd.id) && alloc.has(nbId);
        const touchNext = !bothAlloc && (alloc.has(nd.id) || alloc.has(nbId));
        const stroke = bothAlloc ? '#e8c252' : touchNext ? '#4ea6c8' : '#2d2642';
        const sw = bothAlloc ? 3.2 : touchNext ? 2 : 1.2;
        lines.push(`<line x1="${nd.x}" y1="${nd.y}" x2="${nb.x}" y2="${nb.y}" stroke="${stroke}" stroke-width="${sw}" />`);
      }
    }

    const circles = vis.map(nd => {
      const isAlloc = alloc.has(nd.id);
      const isNext = nextIds.has(nd.id);
      const isSel = focus?.id === nd.id;
      const r = nd.kind === 'keystone' ? 15 : nd.kind === 'notable' || nd.kind === 'start' ? 11.5 : 8;
      const fill = isAlloc ? '#e8c252' : isNext ? '#244e66' : '#181426';
      const stroke = isSel ? '#ffffff' : isAlloc ? '#fff2b2' : isNext ? '#6be0ff' : '#433a5c';
      const sw = isSel ? 3.5 : 2;
      return `<circle cx="${nd.x}" cy="${nd.y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" data-svg-node="${esc(nd.id)}" style="cursor:pointer" />`;
    }).join('');

    return `<svg class="cdp-star-svg" viewBox="${Math.round(minX)} ${Math.round(minY)} ${Math.round(vw)} ${Math.round(vh)}">
      ${lines.join('')}
      ${circles}
    </svg>`;
  }

  // --- TAB 4: CHARACTER STATS -----------------------------------------------

  private renderStatsTab(w: World, seat: Seat): string {
    const hero = w.seatHero(seat);
    const m = seat.meta;
    const mode = modeById(m.modeId);
    const stage = w.seatStageDef(seat);

    const attrRows = ATTRIBUTE_IDS.map(id => {
      const val = Math.round(hero.attributeValues?.[id] ?? m.baseAttrs[id] ?? 0);
      return `<div class="cdp-stat-row">
        <span class="cdp-sub">${esc(ATTRIBUTES[id].label)}</span>
        <strong>${val}</strong>
      </div>`;
    }).join('');

    const pct = (v: number): string => `${Math.round(v * 100)}%`;
    const vitals: Array<[string, string]> = [
      ['Life', `${Math.round(hero.life)} / ${Math.round(hero.maxLife())}`],
      ['Mana', `${Math.round(hero.mana)} / ${Math.round(hero.maxMana())}`],
      ['Energy Shield', `${Math.round(hero.es)} / ${Math.round(hero.maxEs())}`],
      ['Armor', `${Math.round(hero.sheet.get('armor'))}`],
      ['Evasion', `${Math.round(hero.sheet.get('evasion'))}`],
      ['Poise', `${Math.round(hero.maxPoise())}`],
      ['Fire Resist', pct(hero.sheet.get('fireRes'))],
      ['Cold Resist', pct(hero.sheet.get('coldRes'))],
      ['Lightning Resist', pct(hero.sheet.get('lightningRes'))],
      ['Move Speed', `${Math.round(hero.sheet.get('moveSpeed'))}`],
      ['Attack Speed', `${(1 + hero.sheet.get('attackSpeed')).toFixed(2)}×`],
      ['Cast Speed', `${(1 + hero.sheet.get('castSpeed')).toFixed(2)}×`],
    ];

    const vocNames = m.vocations.map(v => VOCATIONS[v]?.name ?? v).join(', ');

    return `
      <div class="cdp-sec">
        <div class="cdp-sec-title">
          <span>${esc(m.name || m.classDef.name)} · Level ${hero.level}</span>
          <span style="color:${mode.color}">${esc(mode.name)}${stage.badge ? ` (${esc(stage.badge)})` : ''}</span>
        </div>
        <div class="cdp-sub">XP: ${Math.floor(m.xp)} / ${Math.floor(m.xpNeeded)}${vocNames ? ` · Vocations: ${esc(vocNames)}` : ''}</div>
      </div>
      <div class="cdp-sec">
        <div class="cdp-sec-title"><span>Attributes</span></div>
        <div class="cdp-stat-grid">${attrRows}</div>
      </div>
      <div class="cdp-sec">
        <div class="cdp-sec-title"><span>Vitals, Defenses &amp; Speed</span></div>
        <div class="cdp-stat-grid">${vitals.map(([k, v]) =>
          `<div class="cdp-stat-row"><span class="cdp-sub">${esc(k)}</span><strong>${esc(v)}</strong></div>`,
        ).join('')}</div>
      </div>
    `;
  }

  // --- EVENT HANDLERS -------------------------------------------------------

  private onTabsClick = (ev: MouseEvent): void => {
    const btn = (ev.target as HTMLElement | null)?.closest<HTMLButtonElement>('button[data-tab]');
    if (!btn) return;
    this.setTab(btn.dataset.tab as CouchPanelTab);
  };

  private onBodyClick = (ev: MouseEvent): void => {
    const target = ev.target as Element | null;
    if (!target) return;

    const svgNode = target.closest('[data-svg-node]');
    if (svgNode) {
      const nid = svgNode.getAttribute('data-svg-node');
      if (nid) {
        if (this.selectedNodeId === nid) {
          // Second click on an ordinary reachable node allocates it right away!
          const nd = PASSIVE_NODES[nid];
          const ctx = this.resolveSeat();
          if (nd && !nd.choice && ctx && !ctx.seat.meta.allocated.has(nid)) {
            this.dispatch({ t: 'allocate', nodeId: nid });
            return;
          }
        }
        this.selectedNodeId = nid;
        this.render(true);
      }
      return;
    }

    const btn = target.closest<HTMLButtonElement>('button');
    if (!btn || btn.disabled) return;
    const d = btn.dataset;

    if (d.inspectSlot !== undefined) {
      this.selectedEquipSlot = this.selectedEquipSlot === d.inspectSlot ? null : d.inspectSlot;
      this.selectedItemUid = null;
      this.render(true);
      return;
    }
    if (d.inspectUid !== undefined) {
      const uid = Number(d.inspectUid);
      this.selectedItemUid = this.selectedItemUid === uid ? null : uid;
      this.selectedEquipSlot = null;
      this.render(true);
      return;
    }
    if (d.bagSort !== undefined) {
      this.dispatch({ t: 'sortBag', mode: 'category' });
      return;
    }
    if (d.equipUid !== undefined) {
      const [uidStr, slot] = d.equipUid.split(':');
      this.selectedItemUid = null;
      this.dispatch({ t: 'equipItem', uid: Number(uidStr), ...(slot ? { slot } : {}) });
      return;
    }
    if (d.unequipSlot !== undefined) {
      this.selectedEquipSlot = null;
      this.dispatch({ t: 'unequipItem', slot: d.unequipSlot });
      return;
    }
    if (d.lockToggle !== undefined) {
      const uid = Number(d.lockToggle);
      const ctx = this.resolveSeat();
      const it = ctx?.seat.meta.items.find(i => i.uid === uid)
        ?? Object.values(ctx?.seat.meta.equipped ?? {}).find(i => i?.uid === uid);
      if (it) this.dispatch({ t: 'salvageLock', uid, on: !it.locked });
      return;
    }
    if (d.dropUid !== undefined) {
      const uid = Number(d.dropUid);
      this.selectedItemUid = null;
      this.selectedEquipSlot = null;
      this.dispatch({ t: 'dropItem', uid });
      return;
    }
    if (d.salvageUid !== undefined) {
      const [uidStr, lane] = d.salvageUid.split(':');
      this.selectedItemUid = null;
      this.dispatch({ t: 'salvageItem', uid: Number(uidStr), lane: (lane as 'break' | 'sell') || undefined });
      return;
    }
    if (d.learnUid !== undefined) {
      const uid = Number(d.learnUid);
      this.selectedItemUid = null;
      this.dispatch({ t: 'learn', uid });
      return;
    }
    if (d.recall !== undefined) {
      const parts = d.recall.split(':');
      const uid = Number(parts[0]);
      const facet = parts[parts.length - 1] || undefined;
      const dropper = parts.slice(1, parts.length - 1).join(':');
      this.dispatch({ t: 'recallMemory', uid, dropper, ...(facet ? { facet } : {}) });
      return;
    }
    if (d.socketSup !== undefined) {
      const [uidStr, skillId] = d.socketSup.split(':');
      this.dispatch({ t: 'socket', uid: Number(uidStr), skillId });
      return;
    }
    if (d.lvlSupInv !== undefined) {
      this.dispatch({ t: 'levelSupportInv', uid: Number(d.lvlSupInv) });
      return;
    }
    if (d.barSlot !== undefined) {
      this.selectedBarSlot = Number(d.barSlot);
      this.render(true);
      return;
    }
    if (d.clearBar !== undefined) {
      this.dispatch({ t: 'bindSkill', slot: Number(d.clearBar), skillId: null });
      return;
    }
    if (d.selSkill !== undefined) {
      this.selectedSkillId = d.selSkill;
      this.render(true);
      return;
    }
    if (d.bindBar !== undefined) {
      const [slotStr, skillId] = d.bindBar.split(':');
      this.dispatch({ t: 'bindSkill', slot: Number(slotStr), skillId });
      return;
    }
    if (d.lvlSkill !== undefined) {
      this.dispatch({ t: 'levelSkill', skillId: d.lvlSkill });
      return;
    }
    if (d.unlearnSkill !== undefined) {
      this.dispatch({ t: 'unlearn', skillId: d.unlearnSkill });
      return;
    }
    if (d.unsocket !== undefined) {
      const [skillId, sockStr] = d.unsocket.split(':');
      this.dispatch({ t: 'unsocket', skillId, socket: Number(sockStr) });
      return;
    }
    if (d.lvlSupSock !== undefined) {
      const [skillId, sockStr] = d.lvlSupSock.split(':');
      this.dispatch({ t: 'levelSupportSocket', skillId, socket: Number(sockStr) });
      return;
    }
    if (d.pickSkillNode !== undefined) {
      const [skillId, nodeId] = d.pickSkillNode.split(':');
      this.dispatch({ t: 'pickTreeNode', skillId, nodeId });
      return;
    }
    if (d.reacquire !== undefined) {
      this.dispatch({ t: 'reacquireSkill', skillId: d.reacquire });
      return;
    }
    if (d.selNode !== undefined) {
      this.selectedNodeId = d.selNode;
      this.render(true);
      return;
    }
    if (d.allocNode !== undefined) {
      const [nodeId, optId] = d.allocNode.split(':');
      this.dispatch({ t: 'allocate', nodeId, ...(optId ? { optionId: optId } : {}) });
      return;
    }
    if (d.refundNode !== undefined) {
      this.dispatch({ t: 'refundPassive', nodeId: d.refundNode });
      return;
    }
    if (d.starZoom !== undefined) {
      this.starZoom = Math.max(0.45, Math.min(2.6, this.starZoom * Number(d.starZoom)));
      this.render(true);
    }
  };
}

export class CouchPanelManager {
  private readonly openPanels = new Map<string, CouchSeatPanel>();

  constructor(private readonly deps: CouchPanelDeps) {}

  isOpen(seatId: string): boolean {
    return this.openPanels.has(seatId);
  }

  get anyOpen(): boolean {
    return this.openPanels.size > 0;
  }

  openTab(seatId: string): CouchPanelTab | null {
    return this.openPanels.get(seatId)?.tab ?? null;
  }

  toggle(seatId: string, tab: CouchPanelTab): void {
    installCouchPanelStyles();
    const existing = this.openPanels.get(seatId);
    if (existing) {
      if (existing.tab === tab) {
        this.close(seatId);
      } else {
        existing.setTab(tab);
      }
      return;
    }
    const panel = new CouchSeatPanel(seatId, this.deps, (id) => this.close(id));
    panel.tab = tab;
    this.openPanels.set(seatId, panel);
    panel.mount();
    panel.render(true);
    const berth = (panel.root.dataset.berth as CouchBerth | undefined) ?? 'left';
    this.deps.onOpenParkPointer?.(seatId, berth);
  }

  stepTab(seatId: string, delta: -1 | 1): boolean {
    const p = this.openPanels.get(seatId);
    if (!p) return false;
    p.stepTab(delta);
    return true;
  }

  cancelSearch(seatId: string): boolean {
    return this.openPanels.get(seatId)?.search.cancel() ?? false;
  }

  close(seatId: string): boolean {
    const p = this.openPanels.get(seatId);
    if (!p) return false;
    p.unmount();
    this.openPanels.delete(seatId);
    return true;
  }

  closeAll(): void {
    for (const p of this.openPanels.values()) p.unmount();
    this.openPanels.clear();
  }

  /** Prune panels for seats that left/died, and live-refresh standing panels. */
  refreshAll(): void {
    if (this.openPanels.size === 0) return;
    const w = this.deps.getWorld();
    if (!w.couchActive()) {
      this.closeAll();
      return;
    }
    for (const [seatId, p] of [...this.openPanels.entries()]) {
      const seat = seatId === w.localSeat.id ? w.localSeat : w.seats.find(s => s.id === seatId && s.couch);
      if (!seat || seat.actor.dead || seat.actor.downed) {
        this.close(seatId);
        continue;
      }
      p.render(false);
    }
  }

  obstructionRects(): { x: number; y: number; w: number; h: number }[] {
    if (this.openPanels.size === 0) return [];
    const out: { x: number; y: number; w: number; h: number }[] = [];
    for (const p of this.openPanels.values()) {
      const r = p.root.getBoundingClientRect();
      if (r.width >= 8 && r.height >= 8) {
        out.push({ x: r.left, y: r.top, w: r.width, h: r.height });
      }
    }
    return out;
  }
}
