import { planRelicStorage } from '../../engine/accountReliquary';
import { emptyStash, personalStashEntries, planStashMove } from '../../engine/stash';
import { RELIC_STASH, STASH_DEFS } from '../../data/stashes';
import { gridBlock } from '../../engine/storageBlock';
import { decorateInventoryPanel } from '../interfaceStyle';
import { disposalFittingHtml } from '../disposalFittings';
import { BUILD_PANEL_CFG } from '../buildPanels';
import { BagSearch, bagSearchHtml, bagSearchToggleHtml } from '../bagSearch';
import { memoryWisp } from '../../render/vis/recallArt';
import { EQUIP_SLOTS, ITEM_RARITIES, SLOT_BY_ID, type EquipSlotDef, type ItemInstance } from '../../engine/items';
import { bagSkillSupport, freeCellCount, packSkillGemPayload, packSupportGemPayload, skillGemPayloadOf, supportGemPayloadOf, supportOfGemItem } from '../../engine/gemitems';
import { MEMORY_CFG, MEMORY_KINDS, memoryKindOf } from '../../engine/memories';
import { bagBoard } from '../../engine/inventory';
import { containerOriginOf, findCarried, originContainerId } from '../../engine/containers';
import { BAG_SORT_MODES, type BagSortDir } from '../../engine/bagsort';
import { equipmentFaceHtml, itemFaceHtml } from '../../render/itemIcons';
import { iconSvg } from '../icons';
import { replaceAbilityPanelHtml } from '../../render/abilityArtwork';
import type { ItemHoldTarget } from '../itemhold';
import { VESTIGES, VESTIGE_LIST } from '../../data/vestiges';
import type { MerchantBlock } from '../../engine/merchantBlock';
import type { InscriptionBlock } from '../inscriptionMotion';
import { cargoGuard } from '../../engine/cargoSignal';
import { itemGridSize } from '../../engine/itemgen';
import { inspectionGestureHeld } from '../inspectionMode';
import { ITEM_BASES } from '../../data/itembases';
import { ABILITY_ESSENCES, ESSENCES, ESSENCE_IDS } from '../../data/essences';
import { sellMemoryYield } from '../../engine/crafting';
import { dndCancel, dndCarried, dndRefreshHover, registerDragSource, registerDropTarget, type DragPayload } from '../dnd';
import { isPadPointerId } from '../padpointer';
import { uiScaleNow } from '../uiScale';
import { uiPressHeld } from '../uiPressGuard';
import { SUPPORTS } from '../../data/supports';
import type { Seat, World } from '../../engine/world';
import { PAD_CFG, padDisplay, connectedPadIndices } from '../../core/gamepad';
import { esc } from '../dom';
import { hideTooltip } from '../tooltip';
import { prewarmSkillShowcases } from '../../showcase/host';
import { VENDORS } from '../../data/vendors';
import { DOLL_SEATS, dollColsFor, dollRowsFor, dollSilhouetteSvg, gemTileColorOf, gemTileFaceHtml, BAG_CELL_PX, type BagLanding } from './sharedFormatters';
import type { UI } from '../panels';

export function fastBagItem(this: UI, m: Seat['meta'], uid: number): ItemInstance | undefined {
  const items = m.items;
  const len = items.length;
  if (len === 0) return undefined;
  const firstUid = items[0].uid;
  const lastUid = items[len - 1].uid;
  let entry = this.bagIndexCache.get(m);
  if (entry && entry.len === len && entry.firstUid === firstUid && entry.lastUid === lastUid) {
    const idx = entry.byUid.get(uid);
    if (idx === undefined) return undefined;
    if (items[idx]?.uid === uid) return items[idx];
  }
  const byUid = entry?.byUid ?? new Map<number, number>();
  byUid.clear();
  for (let i = 0; i < len; i++) byUid.set(items[i].uid, i);
  this.bagIndexCache.set(m, { len, firstUid, lastUid, byUid });
  const idx = byUid.get(uid);
  return idx !== undefined ? items[idx] : undefined;
}

// --- THE GEAR LANES (ui/dnd.ts) --------------------------------------------
// The whole inventory speaks the ONE drag fabric — the same twin gestures
// (press-drag / click-lift) the grimoire taught. Sources mint payloads,
// targets consume them through requestMeta, and the DOM declares every
// participant with data-drag / data-drop attributes that survive re-renders.
// No lane keeps private lift state; the fabric IS the carry.

/** Where a gearItem payload was lifted from: 'bag' or a doll slot id. */
function payloadOrigin(this: UI, p: { data?: unknown }): string {
  const d = p.data as { from?: string } | undefined;
  return d?.from ?? 'bag';
}

/** The cell of the piece the hand took hold of (a bag lift; 0,0 off the
 *  doll) — THE LANDING LAW's offset: origin = hovered cell − grab. */
function payloadGrab(this: UI, p: { data?: unknown }): { x: number; y: number } {
  const d = p.data as { grab?: { x: number; y: number } } | undefined;
  return d?.grab ?? { x: 0, y: 0 };
}

/** Resolve a gearItem payload's live item (bag or doll — never stale).
 *  Reads the INVENTORY PANEL's owner — gear gestures lift from that bag. */
function payloadGear(this: UI, p: { arg: string }): ItemInstance | undefined {
  const m = this.panelSeat(this.inventory).meta;
  // ONE address space: bag, doll and every side board (findCarried).
  return findCarried(m, Number(p.arg))?.item;
}

/** The forgiving vestige landing (whole tile / worn chip): first EMPTY
 *  socket takes it; all full → the pips flash gold and nothing is consumed
 *  (an overwrite is only ever an AIMED pip drop, never guessed). */
function forgivingInlay(this: UI, el: HTMLElement, uid: number, vestigeId: string): void {
  const sockets = this.findItem(uid)?.sockets;
  if (!sockets?.length) return;
  const empty = sockets.findIndex(s => s === null);
  if (empty >= 0) { this.socketVestige(uid, empty, vestigeId); return; }
  el.querySelectorAll<HTMLElement>('[data-sock]').forEach(pip => {
    pip.style.textShadow = '0 0 8px #ffd700';
    window.setTimeout(() => { pip.style.textShadow = ''; }, 650);
  });
}

export function installGearDnd(this: UI): void {
  const world = (): World => this.getWorld();
  const gearRefresh = (): void => { this.refreshInventory(); this.refreshCharSheet(); this.refreshOracle(); };
  const relicRefresh = gearRefresh;
  const relicItem = (p: { arg: string }) => {
    const w = world(), seat = this.panelSeat(this.oracleMenu);
    return seat === w.localSeat ? w.account.reliquary.items.find(i => i.uid === Number(p.arg))
      ?? seat.meta.items.find(i => i.uid === Number(p.arg)) : undefined;
  };
  const stashPayload = (kind: string, arg: string, el: HTMLElement, at: { x: number; y: number } | undefined, item: ItemInstance | undefined): DragPayload | null => {
    if (!item || !world().canManageAccountRelics(this.panelSeat(this.oracleMenu))) return null;
    const size = itemGridSize(item), rect = el.getBoundingClientRect();
    const grab = { x: Math.max(0, Math.min(size.w - 1, Math.floor(((at?.x ?? rect.left) - rect.left) / (rect.width / size.w)))),
      y: Math.max(0, Math.min(size.h - 1, Math.floor(((at?.y ?? rect.top) - rect.top) / (rect.height / size.h)))) };
    return { kind, arg, label: item.name, data: { grab }, ghostHtml: footprintFaceHtml.call(this, item, size),
      ghostOffset: { x: rect.left - (at?.x ?? rect.left), y: rect.top - (at?.y ?? rect.top) }, ghostBare: true };
  };
  registerDragSource({ kind: 'relicTile', clickLift: true,
    payload: (arg, el, at) => stashPayload('relicTile', arg, el, at, relicItem({ arg })) });
  const relicCellPlan = (p: DragPayload, arg: string) => {
    const w = world(), seat = this.panelSeat(this.oracleMenu), item = relicItem(p);
    if (!['relicTile', 'gearItem'].includes(p.kind) || !item || !w.canManageAccountRelics(seat)) return;
    if ((seat.meta.containers.reliquary ?? []).includes(item) && w.reliquaryRefusal(seat)) return;
    const [page, cx, cy] = arg.split(':').map(Number), grab = payloadGrab.call(this, p);
    const target = { page, x: cx - grab.x, y: cy - grab.y };
    return planRelicStorage(w.account, item, target) ? target : undefined;
  };
  const storageMiss = (p: DragPayload, arg: string, reserve: boolean): boolean => {
    const w = world(), seat = this.panelSeat(this.oracleMenu);
    const def = reserve ? RELIC_STASH : STASH_DEFS[w.seatModeDef(seat).stash ?? ''];
    if (!def || !w.canManageAccountRelics(seat)) return false;
    const item = p.kind === 'relicTile' ? relicItem(p)
      : p.kind === 'personalStashTile' ? seat.meta.stash?.items.find(i => i.uid === Number(p.arg))
      : p.kind === 'gearItem' ? payloadGear.call(this, p) : undefined;
    if (!item) return false;
    const [cx, cy] = arg.split(':').slice(-2).map(Number), grab = payloadGrab.call(this, p);
    const kind = !def.accepts(item) ? (reserve ? 'account' : 'private')
      : seat.meta.containers.reliquary?.includes(item) ? w.reliquaryBlock(seat) : undefined;
    const block = kind ? { kind } as const : gridBlock(itemGridSize(item), cx - grab.x, cy - grab.y, def.board);
    const target = reserve ? 'relicCell' : 'personalStashCell';
    this.storageMotion.show(this.oracleMenu, `[data-drop="${target}:${arg}"]`, block);
    return true;
  };
  registerDropTarget({ kind: 'relicCell', accepts: (p, arg) => !!relicCellPlan(p, arg),
    refused: (p, arg) => storageMiss(p, arg, true), drop: (p, arg) => {
    const target = relicCellPlan(p, arg); if (!target) return;
    world().requestMeta({ t: 'relicStashMove', uid: Number(p.arg), ...target }); relicRefresh();
  } });
  registerDragSource({ kind: 'personalStashTile', clickLift: true, payload: (arg, el, at) => {
    const seat = this.panelSeat(this.oracleMenu);
    const item = seat.meta.stash?.items.find(i => i.uid === Number(arg));
    return stashPayload('personalStashTile', arg, el, at, item);
  } });
  // BOUNTY BOARD CLAIM SHELF (Ritual-style): press-and-drag lifts the real
  // footprint ghost onto any bag cell; a plain click takes straight to pack.
  registerDragSource({
    kind: 'bountyReward',
    clickLift: false,
    payload: (arg) => {
      const w = world();
      const r = w.bountyRewards.find(x => x.item.uid === Number(arg));
      if (!r || !w.nearBountyBoard(this.panelSeat(this.bountyMenu), r.boardId)) return null;
      const size = itemGridSize(r.item);
      const half = (BAG_CELL_PX / 2) * uiScaleNow();
      return {
        kind: 'bountyReward', arg, label: r.item.name,
        data: { from: 'bountyBoard', grab: { x: 0, y: 0 } },
        ghostHtml: footprintFaceHtml.call(this, r.item, size),
        ghostOffset: { x: -half, y: -half },
        ghostBare: true,
      };
    },
  });
  const personalStashPlan = (p: DragPayload, arg: string) => {
    const w = world(), seat = this.panelSeat(this.oracleMenu), def = STASH_DEFS[w.seatModeDef(seat).stash ?? ''];
    if (!def || !w.canManageAccountRelics(seat) || !['gearItem', 'personalStashTile'].includes(p.kind)) return;
    const stash = seat.meta.stash ?? { items: [], layout: emptyStash(def) };
    const item = (p.kind === 'gearItem' ? seat.meta.items : stash.items).find(i => i.uid === Number(p.arg));
    if (!item) return;
    const [cx, cy] = arg.split(':').map(Number), grab = payloadGrab.call(this, p), target = { page: 0, x: cx - grab.x, y: cy - grab.y };
    return planStashMove(def, personalStashEntries(stash), stash.layout, { key: String(item.uid), item }, target) ? target : undefined;
  };
  registerDropTarget({ kind: 'personalStashCell', accepts: (p, arg) => !!personalStashPlan(p, arg),
    refused: (p, arg) => storageMiss(p, arg, false), drop: (p, arg) => {
    const target = personalStashPlan(p, arg); if (!target) return;
    world().requestMeta({ t: 'personalStash', uid: Number(p.arg), operation: p.kind === 'gearItem' ? 'store' : 'move', x: target.x, y: target.y }); relicRefresh();
  } });

  // SOURCES ----------------------------------------------------------------
  // Bag tiles AND worn doll chips lift the same payload kind; `data.from`
  // remembers the origin so targets can route move vs unequip vs re-slot.
  registerDragSource({
    kind: 'gearItem',
    clickLift: true,
    payload: (arg, el, at) => {
      const item = payloadGear.call(this, { arg });
      if (!item) return null;
      const m = this.panelSeat(this.inventory).meta;
      // 'bag', a doll slot id, or 'c:<container>' for a piece lifted off a
      // side board (THE CONTAINER FABRIC — one origin word, every target).
      const from = containerOriginOf(m, item.uid);
      // THE FOOTPRINT GHOST (her ask 2026-09-05): the WHOLE piece rides the
      // hand, hanging from the cell it was taken hold of — a bag lift
      // CLONES its own tile (drawn == the tile: gem face, sockets, count,
      // the lock pip, nothing re-painted), a worn chip lifts the piece at
      // its bag size grabbed at its first cell's centre. `grab` is THE
      // LANDING LAW's other half: the origin lands at pointer-cell − grab
      // (bagLanding), so the ghost sits exactly where the piece will.
      const s = itemGridSize(item);
      if (from === 'bag' && el.hasAttribute('data-bag-item')) {
        const rect = el.getBoundingClientRect();
        const px = at ?? { x: rect.left, y: rect.top };
        // Measured, not assumed — honest under the UI-scale zoom.
        const cellW = rect.width / s.w, cellH = rect.height / s.h;
        const grab = {
          x: Math.max(0, Math.min(s.w - 1, Math.floor((px.x - rect.left) / cellW))),
          y: Math.max(0, Math.min(s.h - 1, Math.floor((px.y - rect.top) / cellH))),
        };
        return {
          kind: 'gearItem', arg, label: item.name,
          data: { from, grab, isSkillGem: item.gem?.kind === 'skill' },
          ghostHtml: bagTileGhostHtml.call(this, el),
          ghostOffset: { x: rect.left - px.x, y: rect.top - px.y },
          ghostBare: true,
        };
      }
      const half = (BAG_CELL_PX / 2) * uiScaleNow();
      return {
        kind: 'gearItem', arg, label: item.name,
        data: { from, grab: { x: 0, y: 0 }, isSkillGem: item.gem?.kind === 'skill' },
        ghostHtml: footprintFaceHtml.call(this, item, s),
        ghostOffset: { x: -half, y: -half },
        ghostBare: true,
      };
    },
  });
  // Satchel vestige rows (the native-HTML5 drag these rows used to carry is
  // gone — the fabric's pointer gestures serve mouse and pad alike).
  registerDragSource({
    kind: 'vestige',
    clickLift: true,
    payload: (vid) => {
      const v = VESTIGES[vid];
      if (!v || (this.panelSeat(this.inventory).meta.vestiges[vid] ?? 0) <= 0) return null;
      return {
        kind: 'vestige', arg: vid, label: v.name,
        ghostHtml: `<span style="color:${v.color};font-weight:bold">${v.glyph}</span>`
          + `<span style="color:${v.color}">${esc(v.name.split(',')[0])}</span>`,
      };
    },
  });
  // (THE RESIDENCE, M1: the old skillGem/supportGem row sources retired —
  // loose gems are bag tiles now and lift as ordinary gearItem payloads.)

  // TARGETS ----------------------------------------------------------------
  // Bag cells — THE LANDING LAW: the cell under the ghost's GRABBED cell
  // resolves the piece's origin (cell − grab), and ONE resolver
  // (bagLanding) answers accepts, drop and the painted preview alike: a
  // clean fit lands; a bag re-place may swap through ONE blocker that fits
  // the vacated spot (the engine's own swapBlockerFits — drawn == tested);
  // a worn piece lands clean, or trades with the one compatible piece its
  // footprint covers (the swap-equip). The lit cells still teach live —
  // each says "hover here and the piece lands".
  registerDropTarget({
    kind: 'bagCell',
    accepts: (p, arg, committing) => bagLanding.call(this, p, arg, committing).verdict !== 'blocked',
    refused: (p, arg, el) => {
      if (p.kind === 'rackSeat') return this.refuseRackLanding(p, arg);
      if (p.kind === 'relicTile' || p.kind === 'personalStashTile' ||
          (p.kind === 'gearItem' && originContainerId(payloadOrigin.call(this, p)) === 'reliquary')) {
        const { x, y, w, h } = bagLanding.call(this, p, arg, true);
        const gate = p.kind === 'gearItem' && world().reliquaryBlock(this.panelSeat(this.inventory));
        this.storageMotion.show(this.inventory, `[data-drop="bagCell:${arg}"]`,
          gate ? { kind: gate } : gridBlock({ w, h }, x, y, bagBoard()));
        return true;
      }
      if (p.kind !== 'gearItem') return this.refusedInscription(p, el, 'cell');
      const item = payloadGear.call(this, p);
      if (!item || !SLOT_BY_ID[payloadOrigin.call(this, p)]) return false;
      const { x, y, w, h } = bagLanding.call(this, p, arg, true);
      this.showWorkshopBlock(this.inventory, { kind: 'cell', uid: item.uid, x, y, w, h });
      return true;
    },
    drop: (p, arg) => {
      const l = bagLanding.call(this, p, arg, true);
      const uid = Number(p.arg);
      if (p.kind === 'relicTile') {
        if (l.verdict !== 'blocked') world().requestMeta({ t: 'withdrawRelic', uid, x: l.x, y: l.y });
        relicRefresh(); return;
      }
      if (p.kind === 'personalStashTile') {
        if (l.verdict !== 'blocked') world().requestMeta({ t: 'personalStash', uid, operation: 'take', x: l.x, y: l.y });
        relicRefresh(); return;
      }
      if (p.kind === 'bountyReward') {
        if (l.verdict !== 'blocked') {
          const target = this.bountyMenu.querySelector<HTMLElement>('[data-bounty-take="' + uid + '"]');
          this.onCargo(this.bountyMenu, target, () => {
            world().requestMeta({ t: 'bountyClaimReward', uid, x: l.x, y: l.y });
            if (!world().bountyRewards.some(r => r.item.uid === uid)) this.memFlash.set(uid, Date.now() + 2600);
            this.refreshBounties();
            this.refreshInventory();
          });
        }
        return;
      }
      if (p.kind === 'bagSockGem') {
        const [uid, bagSocket] = p.arg.split(':').map(Number);
        if (l.verdict === 'unequip') {
          world().requestMeta({ t: 'unsocketBagSkill', uid, socket: bagSocket, x: l.x, y: l.y });
        }
        gearRefresh();
        return;
      }
      if (p.kind === 'sockGem') {
        const idx = p.arg.lastIndexOf(':');
        const skillId = idx > 0 ? p.arg.slice(0, idx) : '';
        const socket = idx > 0 ? Number(p.arg.slice(idx + 1)) : -1;
        if (l.verdict === 'unequip') {
          world().requestMeta({ t: 'unsocket', skillId, socket, x: l.x, y: l.y });
        } else if (l.verdict === 'swap' && l.with) {
          world().requestMeta({ t: 'socket', uid: l.with.uid, skillId, socket });
        }
        gearRefresh();
        return;
      }
      if (p.kind === 'rackSeat' || p.kind === 'artCard') {
        const seat = this.panelSeat(this.inventory);
        const hero = world().seatHero(seat);
        const slot = p.kind === 'rackSeat' ? Number(p.arg) : hero.skills.findIndex(s => s?.def.id === p.arg);
        const inst = p.kind === 'rackSeat' ? hero.skills[slot] : seat.meta.knownSkills.get(p.arg);
        if (inst) {
          if (l.verdict === 'unequip') {
            this.requestMemory(this.inventory, `[data-cell="${arg}"]`, { t: 'unlearn', skillId: inst.def.id, x: l.x, y: l.y });
          } else if (l.verdict === 'swap' && l.with) {
            this.requestMemory(this.inventory, bagAddress.call(this, l.with.uid), slot >= 0 ? { t: 'learn', uid: l.with.uid, slot } : { t: 'learn', uid: l.with.uid });
          }
        }
        gearRefresh();
        return;
      }
      if (l.verdict === 'place' || l.verdict === 'swap') {
        world().requestMeta({ t: 'moveItem', uid, x: l.x, y: l.y });
        this.refreshInventory();
        return;
      }
      if (l.verdict === 'unequip') {
        // THE CONTAINER FABRIC: a piece lifted off a side board lands in
        // the bag through containerTake (the aimed cell, the unequip law).
        const cid = originContainerId(l.from);
        if (cid) world().requestMeta({ t: 'containerTake', container: cid, uid, x: l.x, y: l.y });
        else this.requestFitting({ t: 'unequipItem', slot: l.from, x: l.x, y: l.y });
      }
      else if (l.verdict === 'swapEquip' && l.with) this.requestFitting({ t: 'equipItem', uid: l.with.uid, slot: l.from });
      else return;
      gearRefresh();
    },
  });
  // Occupied tiles: a VESTIGE payload takes the forgiving inlay. Gear
  // payloads never reach a tile — under a gear carry the tiles are
  // pointer-transparent (index.html body.dnd-kind-gearItem), so the cell
  // beneath speaks THE LANDING LAW; a tile that somehow caught one refuses
  // and the ghost's miss face says so — never a silent wrong landing.
  registerDropTarget({
    kind: 'gearTile',
    accepts: (p, arg) => p.kind === 'vestige' && !!this.findItem(Number(arg))?.sockets?.length,
    drop: (p, arg, el) => {
      if (p.kind === 'vestige') forgivingInlay.call(this, el, Number(arg), p.arg);
    },
  });
  // Doll slots: gear equips (or re-slots, worn→worn); a vestige takes the
  // forgiving inlay on whatever the slot wears. Category gates the light-up;
  // the engine tests the level and identifies the attempted fitting.
  registerDropTarget({
    kind: 'equipSlot',
    accepts: (p, slotId) => {
      const m = this.panelSeat(this.inventory).meta;
      if (p.kind === 'vestige') return !!m.equipped[slotId]?.sockets?.length;
      if (p.kind !== 'gearItem') return false;
      if (payloadOrigin.call(this, p) === slotId) return false; // its own slot
      const item = payloadGear.call(this, p);
      const base = item && ITEM_BASES[item.baseId];
      const slot = SLOT_BY_ID[slotId];
      return !!(base && slot?.enabled && slot.accepts.includes(base.category));
    },
    drop: (p, slotId, el) => {
      if (p.kind === 'vestige') {
        const worn = this.panelSeat(this.inventory).meta.equipped[slotId];
        if (worn) forgivingInlay.call(this, el, worn.uid, p.arg);
        return;
      }
      this.requestFitting({ t: 'equipItem', uid: Number(p.arg), slot: slotId });
      gearRefresh();
    },
  });
  // Socket pips: the PRECISE vestige landing — occupied or not (an aimed,
  // deliberate overwrite, exactly the old drag's pip drop).
  registerDropTarget({
    kind: 'sock',
    accepts: (p) => p.kind === 'vestige',
    drop: (p, arg) => {
      const [uid, sock] = arg.split(':').map(Number);
      this.socketVestige(uid, sock, p.arg);
    },
  });
  // THE WORLD: the game canvas takes gear and gems alike — dragging a thing
  // out of the panel onto the ground drops it at your feet (the oldest ARPG
  // gesture there is). One address space now (M1): everything drops by uid,
  // and a gem wrapper unwraps as it falls (the ground speaks bare gems) —
  // the old index-drift re-resolve hack died with the index.
  registerDropTarget({
    kind: 'ground',
    // (a locked piece refuses the ground — the ghost's miss face says so
    // before the engine's own refusal would)
    accepts: (p) => p.kind === 'gearItem' && !payloadGear.call(this, p)?.locked,
    refused: p => {
      if (p.kind !== 'gearItem' || !payloadGear.call(this, p)?.locked) return false;
      this.showWorkshopBlock(this.inventory, { kind: 'lock', uid: Number(p.arg) });
      return true;
    },
    drop: (p) => {
      this.requestFitting({ t: 'dropItem', uid: Number(p.arg) });
      gearRefresh();
    },
  });
  registerDropTarget({
    kind: 'destroyItem',
    accepts: p => p.kind === 'gearItem' && payloadOrigin.call(this, p) === 'bag'
      && world().canDestroyBagItem(this.panelSeat(this.inventory), Number(p.arg)),
    drop: p => {
      world().requestMeta({ t: 'destroyItem', uid: Number(p.arg) });
      gearRefresh();
    },
  });
  // THE BOROUGH ARMING PANEL: drop a bag piece onto the open panel to gift
  // it to the villager under parley (the same intent the panel's buttons
  // route — one authority, two gestures).
  registerDropTarget({
    kind: 'armFolk',
    accepts: (p) => p.kind === 'gearItem' && !payloadGear.call(this, p)?.locked, // a locked piece is never gifted
    drop: (p, arg) => {
      world().requestMeta({ t: 'armFolkItem', folkId: Number(arg), uid: Number(p.arg) });
      this.refreshBorough();
      gearRefresh();
    },
  });

  // THE LANDING PREVIEW: while a gear payload is up, the bag grid paints
  // the resolved footprint under the pointer — gold lands clean, amber
  // swaps (the piece it trades with rims amber too), red is refused (the
  // ghost's miss face agrees). The cells beneath speak because the tiles
  // are pointer-transparent for the carry; the fabric's `dndend` clears
  // the paint, so a cancel never strands a painted promise. The pad's
  // glide dispatches the same pointermove, so its ring paints the same.
  document.addEventListener('dndhover', (e) => {
    const p = dndCarried();
    if (!p || (p.kind !== 'gearItem' && p.kind !== 'sockGem' && p.kind !== 'bagSockGem' && p.kind !== 'rackSeat' && p.kind !== 'artCard')) return;
    const cell = (e as CustomEvent<HTMLElement | null>).detail;
    const grid = cell?.hasAttribute('data-cell') && cell.closest<HTMLElement>('[data-bag-grid]');
    if (!cell || !grid) { clearBagLanding.call(this); return; }
    // A side board's grid names itself (data-container-grid): its cells
    // paint the CONTAINER landing law; the bag's cells paint the bag's.
    const cid = grid.dataset.containerGrid;
    paintBagLanding.call(this, grid, cid
      ? this.containerPane.landing(p, cid, cell.dataset.cell!)
      : bagLanding.call(this, p, cell.dataset.cell!), cell, p);
  }, true);
  document.addEventListener('dndend', () => {
    clearBagLanding.call(this);
    this.containerPane.clearLandingMemo();
  });
  // THE CONTAINER FABRIC's own targets (a board's cells, its tray).
  this.containerPane.registerDnd();
}

function bagAddress(this: UI, uid: number): string {
  return `[data-bag-item][data-item-uid="${uid}"]`;
}

/** Seals govern opening only. A visible page can always be closed. */
export function pageSealed(this: UI, id: string, _seat: Seat): boolean {
  return this.menuBar.showSeal(id);
}

export function toggleInventory(this: UI, seatId?: string): void {
  const seat = this.couchSeatFor(seatId);
  if (this.inventoryPages.isIndependent('passives', seat.id)) {
    if (this.openInventory(seat.id)) this.closeTree();
    return;
  }
  if (this.inventoryOpen && this.panelSeat(this.inventory) === seat) this.closeInventory();
  else this.openInventory(seat.id);
}

/** Every page request and the inventory toggle enter through this gate. */
export function openInventory(this: UI, seatId: string, deferSyncToCaller = false): boolean {
  const seat = this.couchSeatFor(seatId);
  if (this.pageSealed('inventory', seat)) return false;
  if (this.inventoryOpen && this.panelSeat(this.inventory) === seat) return true;
  if (this.inventoryOpen) this.closeInventory(); // release the old owner's folio before reusing roots
  this.ownPanel(this.inventory, seat);
  this.inventoryOpen = true;
  this.inventory.classList.remove('hidden');
  this.inventoryEntrance.open(this.inventory);
  if (seat.meta.items.some(i => i.gem?.kind === 'skill')) {
    prewarmSkillShowcases();
  }
  if (!deferSyncToCaller) {
    this.inventoryPages.sync();
    this.folio.sync();
    this.refreshInventory();
    if (this.treeOpen) this.refreshTree();
    this.refreshCharSheet();
    this.folioStrip.update();
  }
  return true;
}

/** Parent close suspends the complete workspace; it never detaches pages. */
export function closeInventory(this: UI): void {
  if (!this.inventoryOpen) return;
  this.inventoryOpen = false;
  this.invMountedDom?.search.reset();
  this.invMountedDom?.search.collapse();
  this.inventoryEntrance.close();
  this.inventory.classList.add('hidden');
  this.endLockHold();
  dndCancel(); hideTooltip();
  this.syncInventoryPages();
  this.folio.sync();
  this.folioStrip.update();
}

export function hasActiveMemFlash(this: UI): boolean {
  return this.memFlash.size > 0;
}

/** Automatic reads share the live-panel cadence. Compare each surface's
 *  markup separately, and defer while a press could lose its click target.
 *  Explicit actions retain their immediate refresh (including skill trees). */
export function refreshInventory(this: UI, live = false): void {
  if (!live) this.refreshSkillTree();
  if (!this.inventoryOpen && !this.treeFullWindow) return;
  if (live && [this.inventory, ...this.inventoryPages.entries().map(p => p.el)]
    .some(el => uiPressHeld(el))) return;
  // A grant can arrive while this page is open. Refresh identities and their
  // nodes only when they change, after the existing held-press guard.
  if (live && this.treeOpen) {
    this.refreshPassiveTreeLive();
  }
  if (!this.inventoryOpen) return;
  // Explicit refreshes and click-lift carries still ride the drag fabric:
  // its data attributes survive rebuilds and re-earn marks on the next beat.
  const world = this.getWorld();
  const invSeat = this.panelSeat(this.inventory);
  const m = invSeat.meta;
  const CELL = BAG_CELL_PX;
  // THE BAG BOARD: the grid draws the board the engine places on (base +
  // the account's expansions — engine/inventory.ts bagBoard, one read).
  const board = bagBoard();
  const W = board.w;
  const H = board.h;
  // THE SALVAGE BASELINE: while a salvage host is armed for THIS panel's
  // seat — the bench's hammer (break) or a counter's scrap wheel (sell) —
  // bag tiles trade their lift for the lane's click, gem rows become its
  // surfaces, and the mode's cursor marks the whole face. The doll keeps
  // its full gestures — unequipping mid-salvage is the intended flow.
  const salv = this.salvageLaneFor(this.inventory);
  const breaking = salv !== null;
  const lessonSkills = world.mireilleGiftLesson() === 'learn' ? world.mireilleLessonSkills() : [];
  const memoryRecallLesson = !breaking && world.memoryRecallLesson(invSeat);
  // THE REVEAL's found-flash (skill-items M2): a freshly-recalled gem's
  // tile announces itself for a beat; stale marks prune themselves here.
  const nowMs = this.memFlash.size > 0 ? Date.now() : 0;
  if (nowMs > 0) {
    for (const [uid, until] of this.memFlash) {
      if (nowMs > until) this.memFlash.delete(uid);
    }
  }
  const flashOf = (uid: number): string => {
    const until = this.memFlash.get(uid);
    if (!until) return '';
    if (nowMs > until) { this.memFlash.delete(uid); return ''; }
    return ' memflash';
  };

  if (this.inventoryRenderOwner?.world !== world || this.inventoryRenderOwner.seat !== invSeat || this.inventoryRenderOwner.meta !== m) {
    this.inventoryRenderOwner = { world, seat: invSeat, meta: m };
    this.invMountedDom = null;
    this.panelHtml.delete(this.inventory);
    this.panelHtml.delete(this.buildPanel);
  }

  const bsState = this.bagSort;
  const lockGesture = this.lockGestureText();
  const abilityEssStamp = ABILITY_ESSENCES.map(d => m.abilityEssences[d.id] ?? 0).join(',');
  const dollSlots = EQUIP_SLOTS.filter(s => s.enabled);
  const seatedSlots = dollSlots.filter(s => DOLL_SEATS[s.id]);
  const dollRows = dollRowsFor(seatedSlots);
  const frameMin = Math.ceil(dollRows * 34) + 48;
  const couchLeft = this.inventory.classList.contains('couch-left');

  // Fast O(N) state fingerprint for the equipment doll + bag grid so tab switches,
  // Art card interactions, and unchanged 500ms live polls skip 250KB HTML generation
  // and leave all ~3,000 bag DOM nodes & listeners completely untouched.
  const stampParts: string[] = [
    `${W}x${H}:${CELL}:${salv ?? ''}:${bsState?.mode ?? ''}:${bsState?.dir ?? ''}:${lockGesture}:${lessonSkills.join(',')}:${memoryRecallLesson ? 1 : 0}:${abilityEssStamp}`,
  ];
  for (let si = 0; si < dollSlots.length; si++) {
    const s = dollSlots[si];
    const worn = m.equipped[s.id];
    stampParts.push(worn
      ? `${s.id}=${worn.uid}.${worn.baseId}.${worn.rarity}.${worn.locked ? 1 : 0}.${worn.name}.${worn.sockets?.join('/') ?? ''}`
      : s.id);
  }
  const itemFlashes = new Array<string>(m.items.length);
  for (let ii = 0; ii < m.items.length; ii++) {
    const i = m.items[ii];
    const fl = flashOf(i.uid);
    itemFlashes[ii] = fl;
    const g = i.gem;
    const gemPart = g
      ? (g.kind === 'skill' ? `s.${g.skillId}.${g.level}.${g.rarity}` : `p.${g.supportId}.${g.level}`)
      : '';
    stampParts.push(`${i.uid}:${i.baseId}:${i.x ?? ''},${i.y ?? ''}:${i.rarity}:${i.locked ? 1 : 0}:${fl}:${i.mem?.length ?? ''}:${i.sockets?.join('/') ?? ''}:${gemPart}`);
  }
  const nextBodyStamp = stampParts.join('|');

  if (!this.invMountedDom || !this.invMountedDom.scroll.isConnected || this.inventory.firstElementChild !== this.invMountedDom.ribbons) {
    const shellHtml = `<div class="build-ribbons ${couchLeft ? 'build-ribbons-right' : ''}" style="--build-rail:${BUILD_PANEL_CFG.railWidth}px"></div>`
      + `${this.closeGlyphHtml()}<h2 class="inventory-header">`
      + `<span>${iconSvg('bag','folio-heading-icon')} Inventory</span><span class="inventory-wallet"></span>${bagSearchToggleHtml}</h2>`
      + `<div class="bag-frame" style="--bag-frame-min:${frameMin}px">`
      + `${bagSearchHtml}<div class="inv-scroll"></div><footer class="bag-footer"></footer></div>`;
    replaceAbilityPanelHtml(this.inventory, shellHtml);
    decorateInventoryPanel(this.inventory);
    this.panelHtml.set(this.inventory, shellHtml);
    this.panelHtmlRev++;
    this.invHtmlRev++;
    const frame = this.inventory.querySelector<HTMLElement>('.bag-frame')!;
    this.invMountedDom = {
      ribbons: this.inventory.querySelector<HTMLElement>('.build-ribbons')!,
      wallet: this.inventory.querySelector<HTMLElement>('.inventory-wallet')!,
      frame, search: new BagSearch(frame, this.inventory.querySelector<HTMLButtonElement>('.bag-find-toggle')!),
      scroll: this.inventory.querySelector<HTMLElement>('.inv-scroll')!,
      footer: this.inventory.querySelector<HTMLElement>('.bag-footer')!,
      couchLeft,
      frameMin,
      bodyStamp: '',
    };
  }
  const dom = this.invMountedDom;
  let inventoryChanged = false;

  if (dom.couchLeft !== couchLeft) {
    dom.couchLeft = couchLeft;
    dom.ribbons.classList.toggle('build-ribbons-right', couchLeft);
  }
  if (dom.frameMin !== frameMin) {
    dom.frameMin = frameMin;
    dom.frame.style.setProperty('--bag-frame-min', `${frameMin}px`);
  }

  // Both wallets read the inventory owner's data and their existing catalogs.
  // Currency needs no click; socket materials retain their lift/drag controls.
  const essenceChips = ESSENCE_IDS.filter(id => (m.essences[id] ?? 0) > 0).map(id => {
    const e = ESSENCES[id], n = m.essences[id];
    return `<span class="build-essence" data-inventory-essence="${id}" style="color:${e.color}"
      title="${esc(e.label)}: ${n}" aria-label="${esc(e.label)}: ${n}">${e.glyph} ${n}</span>`;
  }).join('');
  const ownedVestiges = VESTIGE_LIST.filter(v => (m.vestiges[v.id] ?? 0) > 0);
  const vestigeSatchel = ownedVestiges.length ? `<span class="inventory-vestiges">
    <button data-vestige-satchel aria-expanded="${this.vestigeSatchelOpen}" aria-controls="inventory-vestige-menu"
      title="Vestiges: socket materials">🎒 ${this.vestigeSatchelOpen ? '▾' : '▸'}</button>
    ${this.vestigeSatchelOpen ? `<span id="inventory-vestige-menu" class="inventory-vestige-menu">
      ${ownedVestiges.map(v => `<span data-drag="vestige:${v.id}" data-tip="vestige" data-vestige-id="${v.id}"
        style="display:block;color:${v.color};margin:2px 0;cursor:var(--cursor-grab, grab)">${v.glyph} ${m.vestiges[v.id]}
        <span style="color:#6a6478;font-size:9px">${esc(v.name.split(',')[0])}</span></span>`).join('')}
      <span style="display:block;color:#5a5668;font-size:8px;margin-top:3px">drag (or click to lift) a vestige,
        then a socket ◇ (a socketed item takes it in its first empty slot)</span>
    </span>` : ''}
  </span>` : '';
  if (this.setPanelHtml(dom.wallet, `${essenceChips}${vestigeSatchel}`)) {
    wireInventoryWallet.call(this, dom.wallet);
  }

  const flapGlow = (world.mireilleGiftLesson() !== null
    || world.hasSkillTreeFirstOpenGlow(invSeat)) && !this.skillsOpen;
  const ribbonsInnerHtml = `
      <button data-characterflap class="build-ribbon" aria-expanded="${this.charSheetOpen}" aria-controls="char-sheet" title="Open your character sheet">
        <span class="build-ribbon-label">${iconSvg('sheet','folio-ribbon-icon')} <span class="build-ribbon-name">CHARACTER</span></span>
      </button>
      <button data-passiveflap class="build-ribbon" aria-expanded="${this.treeOpen}" aria-controls="passive-tree" title="Open your passive tree">
        <span class="build-ribbon-label">${iconSvg('tree','folio-ribbon-icon')} <span class="build-ribbon-name">PASSIVES</span></span>
      </button>
      <button data-buildflap class="build-ribbon ${flapGlow ? 'tut-glow' : ''}"
        aria-expanded="${this.skillsOpen}" aria-controls="${this.buildPanel.id}" title="Manage your learned arts and Memory Essences">
        <span class="build-ribbon-label">${iconSvg('book','folio-ribbon-icon')} <span class="build-ribbon-name">ARTS</span></span>
      </button>
      ${this.containerPane.ribbonsHtml()}`;
  if (this.setPanelHtml(dom.ribbons, ribbonsInnerHtml)) {
    decorateInventoryPanel(this.inventory);
    this.passiveFlapEl = dom.ribbons.querySelector('[data-passiveflap]');
    this.passiveFlapRev = this.invHtmlRev;
    this.lastFlapExpanded = null;
    wireInventoryRibbons.call(this, dom.ribbons);
  }

  const bagFooterInner = `${disposalFittingHtml()}
      <div class="bag-footer-hint">${salv === 'break'
            ? `⚒ <b style="color:#e8c87a">BREAKING</b>: click a piece to break it for essence · ${this.salvageCancelHint()}`
            : salv === 'sell'
            ? `⚙ <b style="color:#e8c87a">SELLING</b>: click a piece to sell it · ${this.salvageCancelHint()}`
            : this.lockHintHtml()}</div>`;
  this.setPanelHtml(dom.footer, bagFooterInner);

  if (dom.bodyStamp !== nextBodyStamp) {
    dom.bodyStamp = nextBodyStamp;
    this.bagLandingMemo = null;
    this.bagIndexCache.delete(m);
    const expectedFrameStyle = `--bag-frame-min:${frameMin}px`;
    if (dom.frame.getAttribute('style') !== expectedFrameStyle) dom.frame.setAttribute('style', expectedFrameStyle);
    if (dom.scroll.hasAttribute('style')) dom.scroll.removeAttribute('style');
    const lockPipHtml = `<span style="position:absolute;top:0;right:1px;font-size:9px;line-height:10px;text-shadow:0 0 3px #000"
        title="Locked: it stays — no salvage, no drop, no sort (${esc(lockGesture)} to unlock)">🔒</span>`;
    const lockPip = (locked: boolean | undefined): string => locked ? lockPipHtml : '';
    const dollSeatHtml = (slot: EquipSlotDef, seat: { x: number; y: number; w: number; h: number }): string => {
      const worn = m.equipped[slot.id];
      const border = worn ? ITEM_RARITIES[worn.rarity].color : '#3a3644';
      const small = Math.min(seat.w, seat.h) < 1.5;
      const pips = worn?.sockets?.length ? `<span style="position:absolute;bottom:1px;left:0;right:0;text-align:center;font-size:11px;line-height:12px">${worn.sockets.map((vid, si) => {
        const v = vid ? VESTIGES[vid] : null;
        return `<span data-sock="${worn.uid}:${si}" data-drop="sock:${worn.uid}:${si}" title="${esc(v ? v.name : 'Empty socket: drop a vestige here')}"
          style="color:${v?.color ?? '#5a5668'};padding:0 2px;cursor:var(--cursor-copy, copy)">${v?.glyph ?? '◇'}</span>`;
      }).join('')}</span>` : '';
      const wornGlyph = worn ? itemFaceHtml(worn.baseId) : '';
      const face = worn
        ? `<span style="font-size:${small ? 14 : 21}px;line-height:1">${wornGlyph}</span>${lockPip(worn.locked)}${pips}`
        : `<span class="inv-ghost" style="font-size:${small ? 14 : 22}px;line-height:1">${equipmentFaceHtml(slot.accepts[0])}</span>
           ${small ? '' : `<span class="inv-empty-label" style="position:absolute;bottom:2px;left:0;right:0;font-size:7px;letter-spacing:0.5px;text-align:center">${slot.label.toUpperCase()}</span>`}`;
      return `<button data-doll="${slot.id}" data-drop="equipSlot:${slot.id}"
        ${worn ? `data-drag="gearItem:${worn.uid}" data-lock-uid="${worn.uid}" tabindex="0" data-tip="item" data-item-uid="${worn.uid}"` : `title="${esc(slot.label)}"`}
        style="position:absolute;left:${seat.x * CELL}px;top:${seat.y * CELL}px;
        width:${seat.w * CELL - 2}px;height:${seat.h * CELL - 2}px;box-sizing:border-box;padding:0;
        display:flex;align-items:center;justify-content:center;
        background:var(--inv-equip-fill,${worn ? '#221e2c' : '#171420'});border:${worn ? 2 : 1}px solid ${worn ? border : 'var(--inv-empty-edge,#3a3644)'};border-radius:4px;cursor:var(--cursor-point, pointer);
        ${worn?.rarity === 'unique' ? `box-shadow:0 0 10px ${border};` : ''}">${face}</button>`;
    };
    const spareSlots = dollSlots.filter(s => !DOLL_SEATS[s.id]);
    const dollCols = dollColsFor(seatedSlots);
    const dollW = Math.ceil(dollCols * CELL);
    const figure = `<div class="equipment-figure" style="position:relative;width:${dollW}px;height:${Math.ceil(dollRows * CELL)}px">
      ${dollSilhouetteSvg(CELL, dollCols, dollRows)}
      ${seatedSlots.map(s => dollSeatHtml(s, DOLL_SEATS[s.id])).join('')}</div>`;
    const spare = spareSlots.map(slot => {
      const worn = m.equipped[slot.id];
      const border = worn ? ITEM_RARITIES[worn.rarity].color : '#3a3644';
      const label = worn
        ? `<span style="color:${ITEM_RARITIES[worn.rarity].color}">${worn.name}</span>`
        : `<span style="color:#5a5668">${slot.label}</span>`;
      return `<button data-doll="${slot.id}" data-drop="equipSlot:${slot.id}"
        ${worn ? `data-drag="gearItem:${worn.uid}" data-lock-uid="${worn.uid}" tabindex="0" data-tip="item" data-item-uid="${worn.uid}"` : ''}
        style="display:block;width:${dollW}px;margin:3px 0;padding:6px 8px;text-align:left;font-size:10px;
        background:var(--inv-equip-fill,#1a1722);border:1px solid ${worn ? border : 'var(--inv-empty-edge,#3a3644)'};border-radius:4px;cursor:var(--cursor-point, pointer)">${worn?.locked ? '🔒 ' : ''}${label}</button>`;
    }).join('');
    const doll = figure + spare;
    const cellsCacheKey = `${W}x${H}:${CELL}`;
    let cells = this.bagCellsHtmlCache.get(cellsCacheKey);
    if (cells === undefined) {
      cells = '';
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          cells += `<div data-cell="${x}:${y}" data-drop="bagCell:${x}:${y}" style="position:absolute;left:${x * CELL}px;top:${y * CELL}px;
            width:${CELL - 2}px;height:${CELL - 2}px;background:var(--inv-cell-fill,#16131d);border:1px solid var(--inv-cell-edge,#2a2634)"></div>`;
        }
      }
      this.bagCellsHtmlCache.set(cellsCacheKey, cells);
    }
    const pipRow = (i: ItemInstance): string => {
      if (!i.sockets?.length) return '';
      return `<div style="position:absolute;bottom:0;left:0;right:0;text-align:center;font-size:12px;line-height:13px">
        ${i.sockets.map((vid, si) => {
          const v = vid ? VESTIGES[vid] : null;
          return `<span data-sock="${i.uid}:${si}" data-drop="sock:${i.uid}:${si}" title="${esc(v ? v.name : 'Empty socket: drop a vestige here')}"
            style="color:${v?.color ?? '#5a5668'};padding:0 2px;cursor:var(--cursor-copy, copy)">${v?.glyph ?? '◇'}</span>`;
        }).join('')}
      </div>`;
    };
    const tiles = m.items.map((i, idx) => {
      if (i.x === undefined || i.y === undefined) return '';
      const s = itemGridSize(i);
      const verb = breaking
        ? `data-salv-uid="${i.uid}"`
        : `data-drag="gearItem:${i.uid}"`;
      if (i.mem) {
        const mk = MEMORY_KINDS[memoryKindOf(i) ?? 'rough'];
        return `<div class="bag-item-tile${memoryRecallLesson ? ' tut-glow' : ''}" tabindex="0" data-tip="item" data-item-uid="${i.uid}" data-bag-item="1" data-lock-uid="${i.uid}"
          ${breaking ? (salv === 'sell' && !i.locked ? `data-salv-uid="${i.uid}"` : '') : `data-drag="gearItem:${i.uid}"`} data-drop="gearTile:${i.uid}"
          style="position:absolute;left:${i.x * CELL}px;top:${i.y * CELL}px;
          width:${s.w * CELL - 2}px;height:${s.h * CELL - 2}px;background:var(--inv-item-fill,#1c1626);
          border:2px solid ${mk.color};border-radius:3px;cursor:var(--cursor-point, pointer);box-sizing:border-box;
          display:flex;align-items:center;justify-content:center">
          <span style="width:22px;height:22px;border-radius:4px;background:${mk.color}22;border:1px solid ${mk.color};
            display:flex;align-items:center;justify-content:center;font-size:11px;color:${mk.color}">${mk.glyph}</span>
          <span style="position:absolute;bottom:-1px;right:0;font-size:9px;line-height:10px;padding:0 2px;
            background:#241d2e;border:1px solid ${mk.color};border-radius:3px;color:#e8e0f8">${i.mem.length}</span>
          ${lockPip(i.locked)}</div>`;
      }
      if (i.gem) {
        const color = gemTileColorOf(i);
        const sp = skillGemPayloadOf(i);
        const gp = supportGemPayloadOf(i);
        const teach = !!sp && lessonSkills.includes(sp.skillId);
        const gd = gp ? SUPPORTS[gp.supportId] : null;
        void gd;
        const lvlBtn = '';
        return `<div tabindex="0" data-tip="item" data-item-uid="${i.uid}" data-bag-item="1" data-lock-uid="${i.uid}"
          ${verb} data-drop="gearTile:${i.uid}" ${sp ? `data-gem-skill="${i.uid}"` : ''}
          class="bag-item-tile ability-item ${teach ? 'tut-glow' : ''}${itemFlashes[idx]}"
          style="--ability-rarity:${color};position:absolute;left:${i.x * CELL}px;top:${i.y * CELL}px;
          width:${s.w * CELL - 2}px;height:${s.h * CELL - 2}px;background:var(--inv-item-fill,#1c1626);
          border:2px solid ${color};border-radius:3px;cursor:${breaking ? 'inherit' : 'var(--cursor-point, pointer)'};box-sizing:border-box;
          display:flex;align-items:center;justify-content:center;
          ${sp?.rarity === 'legendary' ? `box-shadow:0 0 10px ${color};` : ''}">${gemTileFaceHtml(i)}${lockPip(i.locked)}${lvlBtn}</div>`;
      }
      const r = ITEM_RARITIES[i.rarity];
      return `<div class="bag-item-tile" tabindex="0" data-tip="item" data-item-uid="${i.uid}" data-bag-item="1" data-lock-uid="${i.uid}"
        ${verb} data-drop="gearTile:${i.uid}"
        style="position:absolute;left:${i.x * CELL}px;top:${i.y * CELL}px;
        width:${s.w * CELL - 2}px;height:${s.h * CELL - 2}px;background:var(--inv-item-fill,#221e2c);
        border:2px solid ${r.color};border-radius:3px;cursor:${breaking ? 'inherit' : 'var(--cursor-point, pointer)'};box-sizing:border-box;
        display:flex;align-items:center;justify-content:center;font-size:${Math.min(s.w, s.h) > 1 ? 16 : 12}px;
        ${i.rarity === 'unique' ? `box-shadow:0 0 10px ${r.color};` : ''}">${itemFaceHtml(i.baseId)}${lockPip(i.locked)}${pipRow(i)}</div>`;
    }).join('');
    const sortStrip = `
          <div style="display:flex;gap:3px;align-items:center;margin-left:auto">
            <span style="font-size:9px;color:#8a8678;letter-spacing:1px;text-transform:uppercase;margin-right:3px">sort</span>
            ${BAG_SORT_MODES.map(s => {
              const on = bsState?.mode === s.id;
              const dir = on ? bsState!.dir : 'desc';
              return `<button data-bag-sort="${esc(s.id)}" title="${esc(s.label)}"
                style="position:relative;width:22px;height:20px;padding:0;font-size:12px;line-height:18px;
                background:${on ? 'var(--inv-tab-active)' : 'var(--inv-control-fill)'};border:1px solid ${on ? 'var(--gold)' : 'var(--inv-line)'};border-radius:4px;
                color:${on ? 'var(--gold)' : 'var(--inv-muted)'};cursor:var(--cursor-point, pointer)">${s.icon}${on
                  ? `<span style="position:absolute;right:0;bottom:-3px;font-size:7px;line-height:8px;color:var(--gold)">${dir === 'desc' ? '▼' : '▲'}</span>`
                  : ''}</button>`;
            }).join('')}
          </div>`;
    const gearBody = `
      <div class="bag-gear-row" style="display:flex;gap:10px;align-items:flex-start">
        <div data-pack-layer="equipment">
          <h3 class="folio-section-title">Equipped</h3>
          ${doll}
        </div>
        <div data-pack-layer="bag">
          <div style="display:flex;align-items:center;gap:8px;width:${W * CELL}px">
            <h3 class="folio-section-title">Bag <small>${m.items.length} item${m.items.length === 1 ? '' : 's'}</small></h3>
            ${sortStrip}
          </div>
          <div data-bag-grid="1" style="position:relative;width:${W * CELL}px;height:${H * CELL}px">${cells}${tiles}</div>
        </div>
      </div>`;
    const prevScroll = dom.scroll.scrollTop;
    if (this.setPanelHtml(dom.scroll, gearBody)) {
      this.invHtmlRev++;
      dom.scroll.scrollTop = prevScroll;
      wireInventoryBody.call(this, dom.scroll);
      inventoryChanged = true;
    }
  }

  dom.search.sync(m.items, inventoryChanged);
  const skillsDrawn = this.skillsOpen && this.folioDrawn(this.buildPanel);
  let buildChanged = false;
  if (skillsDrawn) {
    const walletChips = ABILITY_ESSENCES.map(d =>
      `<span class="build-essence" style="color:${d.color}" title="${d.label}: ${m.abilityEssences[d.id] ?? 0}">${d.glyph} ${m.abilityEssences[d.id] ?? 0}</span>`).join('');
    const drawer = `
      ${this.closeGlyphHtml()}<h2 class="inventory-header arts-header">
        <span>${iconSvg('book', 'folio-heading-icon')} Arts</span><span class="inventory-wallet build-wallet-header">${walletChips}</span>
      </h2>
      ${this.learnedListHtml()}`;
    const prevBuildScroll = this.buildPanel.querySelector<HTMLElement>('.build-scroll')?.scrollTop ?? 0;
    buildChanged = this.setPanelHtml(this.buildPanel, drawer);
    if (buildChanged) {
      const buildEl = this.buildPanel.querySelector<HTMLElement>('.build-scroll');
      if (buildEl) buildEl.scrollTop = prevBuildScroll;
    }
  }
  const containersChanged = this.containerPane.renderAll(live);
  // Update the clock text independently: changing tenths must not replace a
  // dragged skill, its event handlers, scroll position or focused control.
  this.refreshSocketReadiness();
  this.syncInventoryPages();
  if (skillsDrawn) {
    this.artsEngraving.drawArts(invSeat, buildChanged);
    this.paintSelectedArt(invSeat, buildChanged);
  }
  if (buildChanged && this.skillsOpen) {
    this.wireLearnedList(this.buildPanel, () => this.refreshInventory());
    this.scheduleArtsMarqueeSync();
  }
  if (this.skillsOpen) this.syncArtsSupportMask();
  this.paintLockHold(); // a re-render mid-hold resumes the ring where the clock stands
  if (buildChanged) this.paintPortraitsIn(this.buildPanel); // the build flap's Spectre chip
  this.applyBreakChrome();
  if (inventoryChanged || buildChanged || containersChanged) dndRefreshHover();
  if (inventoryChanged) this.playWorkshop(this.inventory, 'fit');
}

function wireInventoryWallet(this: UI, root: ParentNode): void {
  root.querySelector<HTMLButtonElement>('[data-vestige-satchel]')?.addEventListener('click', () => {
    this.vestigeSatchelOpen = !this.vestigeSatchelOpen;
    this.refreshInventory();
  });
}

function wireInventoryRibbons(this: UI, root: HTMLElement): void {
  this.containerPane.wireRibbons(root);
  root.querySelector<HTMLButtonElement>('[data-buildflap]')?.addEventListener('click', () => this.toggleBuildPanel(this.panelSeat(this.inventory).id, 'toggle-page'));
  root.querySelector<HTMLButtonElement>('[data-characterflap]')?.addEventListener('click', () => this.toggleCharSheet(this.panelSeat(this.inventory).id, 'toggle-page'));
  root.querySelector<HTMLButtonElement>('[data-passiveflap]')?.addEventListener('click', () => {
    this.toggleTree(this.panelSeat(this.inventory).id, 'toggle-page');
  });
}

/** Re-attach bag/doll click handlers on `.inv-scroll` only when bag/doll markup changes. */
function wireInventoryBody(this: UI, root: ParentNode): void {
  const world = this.getWorld();
  const q = <T extends HTMLElement>(sel: string): T[] => [...root.querySelectorAll<T>(sel)];
  // THE BAG SORT: one press = one re-pack through the intent (the couch
  // latch stamps the owner during this dispatch, so a guest sorts the
  // GUEST's bag); a carry in flight rides along — it lifts by uid.
  q<HTMLButtonElement>('button[data-bag-sort]').forEach(btn => btn.addEventListener('click', () => {
    const mode = btn.dataset.bagSort!;
    const dir: BagSortDir = this.bagSort?.mode === mode ? (this.bagSort.dir === 'desc' ? 'asc' : 'desc') : 'desc';
    this.bagSort = { mode, dir };
    world.requestMeta({ t: 'sortBag', mode, dir });
    hideTooltip();
    this.refreshInventory();
  }));
  const salv = this.salvageLaneFor(this.inventory);
  const seatMeta = () => this.panelSeat(this.inventory).meta;
  // THE KEEPER'S MARK, HELD (her ruling 2026-09-05): button 2 on anything
  // carried — bag tiles (gear AND gem wrappers), worn chips; hammer up or
  // down — is TWO verbs on one button, split by time (LOCK_HOLD_CFG):
  //   · a TAP (released inside the seam, over the tile it pressed) USES
  //     the thing when it carries a use verb — bagUseVerb: a Memory pouch
  //     opens THE RECALL; gear and gems have none, so a tap does nothing;
  //   · a HOLD past the seam toggles the salvage lock — the tile's ring
  //     fills as the seam nears (drawn == timed, the clock IS the tell),
  //     and the release after a fired hold is inert, so the lock never
  //     doubles as a use.
  // ONE uid address space (M1). The dnd fabric's own button-2 (cancel a
  // carry) runs first at document capture and stops propagation, so a
  // carry-cancel never starts a hold; dndCarried() is the belt to that
  // suspender.
  // THE PAD'S LANE: the pad pointer speaks button 0 (Ⓐ — or whatever
  // confirm is bound to; the ring's events are what we see, never the
  // binding). Its press on a tile ARMS the same hold; the tap stays the
  // fabric's click-lift, so the pad's hold only ever LOCKS — and a fired
  // hold cancels the fabric's arming + eats the trailing click, so it can
  // never double as a lift. (The pad has no second button here, so a
  // pouch's Recall still has no pad door — named, not solved.)
  q<HTMLElement>('[data-lock-uid]').forEach(el => el.addEventListener('pointerdown', ev => {
    const pad = ev.button === 0 && isPadPointerId(ev.pointerId);
    if ((ev.button !== 2 && !pad) || dndCarried()) return;
    const uid = Number(el.dataset.lockUid);
    const it = findCarried(seatMeta(), uid)?.item; // bag, doll, or a side board
    if (!it) return;
    if (!pad) { ev.preventDefault(); ev.stopPropagation(); }
    this.beginLockHold(ev, uid, this.panelSeatIds.get(this.inventory), pad);
  }));

  // THE LOOSE LEVEL-UP: a support wrapper's corner + feeds the same
  // Ability-Essence lane the drawer serves socketed gems (inner control —
  // the fabric never lifts through it).
  q<HTMLButtonElement>('button[data-gemlvl-inv]').forEach(btn => btn.addEventListener('click', () => {
    const uid = Number(btn.dataset.gemlvlInv);
    this.requestMemory(this.inventory, bagAddress.call(this, uid), { t: 'levelSupportInv', uid }, () => this.refreshInventory());
  }));

  // THE HAMMER'S BITE (or the wheel's): while a lane is armed, a plain
  // click on a bag tile salvages it down that lane (the lift verb stood
  // down with data-drag; a carried doll piece's landing click is the
  // fabric's, never this).
  if (salv) {
    // Pouches outside the sell lane have no salvage verb. Keep them
    // protected locally and explain that protection at the tile.
    q<HTMLElement>('[data-salv-uid], [data-bag-item]').forEach(el => el.addEventListener('click', e => {
      if (inspectionGestureHeld() || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || dndCarried()) return;
      const uid = Number(el.dataset.salvUid ?? el.dataset.itemUid);
      const item = this.fastBagItem(seatMeta(), uid);
      if (!item) return;
      if (item.locked || (item.mem && salv === 'break')) {
        this.onCargo(this.inventory, el, () => {
          world.lastCargo.set(this.panelSeat(this.inventory), cargoGuard(item, item.locked ? 'lock' : 'protect', salv));
        });
        return;
      }
      if (!el.dataset.salvUid) return;
      // THE SALE PROMPT: a STACKED pouch under the wheel asks first (the
      // whole stack sells in one blow); the prompt dispatches the intent.
      if (item.mem && salv === 'sell' && this.memorySalePromptDue(item)) {
        this.showMemorySellPrompt(uid, this.panelSeatIds.get(this.inventory));
        return;
      }
      this.onSalvage(this.inventory, el, () => {
        world.requestMeta({ t: 'salvageItem', uid, lane: salv });
        hideTooltip();
        this.refreshInventory();
        this.refreshSalvage();
        this.refreshVendor();
      });
    }));
  }

  // CLICK VERBS on gear (the fast paths beside the drag):
  //  · double-click a bag tile = its USE (bagUseVerb: equip (auto slot) /
  //    learn / open the Recall) — its mirror, double-click a worn chip =
  //    unequip (first fit). One symmetry, zero aiming — and the right-TAP
  //    reads the same table, so the two can never disagree.
  //  · shift-click either = drop to the ground (the drag-to-world twin).
  q<HTMLElement>('[data-bag-item]').forEach(el => {
    const uid = Number(el.dataset.itemUid);
    el.addEventListener('click', (e) => {
      if (!e.shiftKey) return; // plain clicks belong to the fabric's lift
      if (this.fastBagItem(seatMeta(), uid)?.locked) return this.showWorkshopBlock(this.inventory, { kind: 'lock', uid });
      this.requestFitting({ t: 'dropItem', uid });
      this.refreshInventory();
    });
    el.addEventListener('dblclick', () => {
      if (salv) return; // one verb under an armed lane — the click salvaged it
      const item = this.fastBagItem(seatMeta(), uid);
      // ONE USE TABLE (bagUseVerb): equip / learn / open the Recall — the
      // right-TAP's twin, so the two gestures can never disagree on what a
      // use does (the seat carries through: the couch lens).
      const use = item && bagUseVerb.call(this, item, this.panelSeatIds.get(this.inventory));
      if (use) use.run();
    });
  });
  q<HTMLElement>('[data-doll]').forEach(el => {
    const slot = el.dataset.doll!;
    el.addEventListener('click', (e) => {
      if (!e.shiftKey) return; // plain click = the fabric's lift (or a drop)
      const worn = seatMeta().equipped[slot];
      if (!worn) return;
      if (worn.locked) return this.showWorkshopBlock(this.inventory, { kind: 'lock', uid: worn.uid });
      this.requestFitting({ t: 'dropItem', uid: worn.uid });
      this.refreshInventory();
      this.refreshCharSheet();
    });
    el.addEventListener('dblclick', () => {
      // ONE USE TABLE: a worn chip's use is the unequip (first fit) — the
      // right-TAP's twin, read off the bag panel's own seat.
      const worn = this.panelSeat(this.inventory).meta.equipped[slot];
      const use = worn && bagUseVerb.call(this, worn, this.panelSeatIds.get(this.inventory));
      if (use) use.run();
    });
  });
}

// --- THE HELD RIGHT-CLICK (LOCK_HOLD_CFG) ---------------------------------

/** THE USE VERB: what a right-TAP on a carried thing does, or null when it
 *  has no use. ONE table — the next usable kind joins here, and the hold
 *  gesture, the double-click and the tooltip words all read it. Today: a
 *  Memory pouch opens THE RECALL (the double-click's twin — the two
 *  gestures may never disagree, so both resolve through this). */
function bagUseVerb(this: UI, item: ItemInstance, seatId: string | undefined): { label: string; run: () => void } | null {
  const seat = this.couchSeatFor(seatId);
  const both = (): void => { this.refreshInventory(); this.refreshCharSheet(); };
  if (item.mem) return { label: 'open the Recall', run: () => this.showRecall(item.uid, seatId) };
  if (item.writ) return null; // redeemed at the Forge face by tracing — never from the bag
  if (item.gem) {
    // THE RESIDENCE: a skill wrapper LEARNS into the first free seat (the
    // gear equip's exact mirror); supports have no slotless verb — drag
    // them to a socket.
    if (item.gem.kind !== 'skill') return null;
    return { label: 'learn', run: () => this.requestMemory(this.inventory, bagAddress.call(this, item.uid), { t: 'learn', uid: item.uid }, both) };
  }
  // THE CONTAINER FABRIC: a piece some side board takes SEATS from the bag
  // (first open fit) and UNSEATS from its board by the same tap
  // (ui/containerPane.ts useVerb); ordinary gear falls through below.
  const seatVerb = this.containerPane.useVerb(item, seatId);
  if (seatVerb) return seatVerb;
  // GEAR (her ask 2026-09-05): a bag piece EQUIPS (auto slot); a worn piece
  // UNEQUIPS (first fit) — the double-click's one symmetry, now the tap's.
  const wornSlot = Object.keys(seat.meta.equipped).find(s => seat.meta.equipped[s]?.uid === item.uid);
  if (wornSlot) return { label: 'unequip', run: () => { this.requestFitting({ t: 'unequipItem', slot: wornSlot }); both(); } };
  return { label: 'equip', run: () => { this.requestFitting({ t: 'equipItem', uid: item.uid }); both(); } };
}

/** A carried thing by uid — bag OR doll — off the bag panel's own seat. */
function carriedByUid(this: UI, uid: number): ItemInstance | undefined {
  const m = this.panelSeat(this.inventory).meta;
  return findCarried(m, uid)?.item; // bag, doll, or a side board — one address space
}

/** Arm the held right-click on a tile: the TIMER is the lock, the release
 *  before it is the use. State lives on the panel (not the tile) so a
 *  re-render mid-hold — a pickup, a counter beat — neither strands nor
 *  double-arms it; release listens on the WINDOW (the press-guard idiom:
 *  captures retarget, replaced tiles vanish, but every release path still
 *  runs through here). */
function lockTarget(this: UI, uid: number, seatId: string | undefined): ItemHoldTarget {
  return {
    element: () => this.inventory.querySelector<HTMLElement>('[data-lock-uid="' + uid + '"]')
      ?? this.containerPane.tileElement(uid), // a seated piece's tile lives in its drawer
    toggle: () => {
      const it = carriedByUid.call(this, uid); if (!it) return;
      const world = this.getWorld(), previous = world.uiActionSeatId;
      world.uiActionSeatId = seatId ?? null;
      try { world.requestMeta({ t: 'salvageLock', uid, on: !it.locked }); }
      finally { world.uiActionSeatId = previous; }
    },
    tap: () => { const it = carriedByUid.call(this, uid); if (it) bagUseVerb.call(this, it, seatId)?.run(); },
  };
}

/** Keep the cue on the attempted item across ordinary timer repaints.
 * Selling the item or restocking the shelf must not mark its successor. */
export function merchantAnswer(this: UI, selector: string, block: MerchantBlock, current: () => boolean = () => true): void {
  const world = this.getWorld(), seat = this.panelSeat(this.vendorMenu);
  this.counterMotion.stop();
  this.merchantMotion.show(this.vendorMenu, () => this.vendorMenu.querySelector<HTMLElement>(selector), block,
    () => this.vendorOpen && this.getWorld() === world && this.panelSeat(this.vendorMenu) === seat &&
      this.folioDrawn(this.vendorMenu) && current());
}

export function merchantTile(this: UI, address: string, block: MerchantBlock): void {
  const [id, idx] = address.split(':'), vendor = VENDORS.find(v => v.id === id), world = this.getWorld();
  const index = Number(idx), entry = vendor?.stock(world)[index];
  if (!vendor || !entry) return;
  const selector = `[data-vware="${address}"],[data-vgem="${address}"]`;
  const row = this.vendorMenu.querySelector<HTMLElement>(selector);
  this.merchantAnswer(row?.matches('.skill-entry') ? `button[data-vbuy="${address}"]` : selector,
    block, () => vendor.stock(world)[index] === entry);
}

export function vendorHoldTarget(this: UI, el: HTMLElement): ItemHoldTarget | null {
  const address = el.dataset.vhold ?? el.dataset.vholdLimit!;
  const [vid, idx] = address.split(':');
  const vendor = VENDORS.find(v => v.id === vid), world = this.getWorld();
  const entry = vendor?.stock(world)[Number(idx)];
  if (!vendor || !entry) return null;
  const seatId = this.panelSeatIds.get(this.vendorMenu);
  // Semantic identity survives network rehydration. Any changed shelf or
  // restock cancels, so a shifted slot never acts on another ware.
  const shelfKey = (): string => JSON.stringify([world.vendorRestockAt,
    vendor.stock(world).map(e => e.kind === 'item' ? e.item
      : e.kind === 'skill' ? packSkillGemPayload(e.inst) : packSupportGemPayload(e.gem))]);
  const key = shelfKey();
  return {
    element: () => shelfKey() === key
      ? this.vendorMenu.querySelector<HTMLElement>(`[data-vhold="${address}"],[data-vhold-limit="${address}"]`) : null,
    toggle: () => {
      if (shelfKey() !== key) return;
      const index = Number(idx), current = vendor.stock(world)[index]; if (!current) return;
      const previous = world.uiActionSeatId; world.uiActionSeatId = seatId ?? null;
      const seat = this.panelSeat(this.vendorMenu), prior = world.lastMerchantBlock.get(seat);
      this.merchantMotion.stop();
      try {
        if (el.dataset.vholdLimit) {
          const cap = world.clientActionHook ? world.netVendorCap ?? 0 : world.vendorLockCap();
          const used = world.vendorHolds[world.vendorHoldKey(vendor)]?.locks.filter(r => !r.commission).length ?? 0;
          if (used >= cap) this.merchantTile(address, cap > 0 ? { kind: 'reserve', have: used, need: cap } : { kind: 'ledger' });
          return;
        }
        world.requestMeta({ t: 'vendorLock', vendor: vid, index,
          on: !world.vendorEntryHold(world.vendorHoldKey(vendor), current) });
        const block = world.lastMerchantBlock.get(seat);
        if (block && block !== prior) this.merchantTile(address, block);
      } finally { world.uiActionSeatId = previous; }
    },
  };
}

export function beginLockHold(this: UI, ev: PointerEvent, uid: number, seatId: string | undefined, pad = false): void {
  this.itemHold.begin(lockTarget.call(this, uid, seatId), ev.clientX, ev.clientY, pad, ev.pointerId);
}

export function endLockHold(this: UI): void { this.itemHold.end(); }

export function paintLockHold(this: UI): void { this.itemHold.paint(); }

/** THE LOCK GESTURE, spoken once (2026-09-11, her ask: the bag, the
 *  bench, the counter and every tooltip name it the same way, and never
 *  stale). Mouse uses held right-click; controller pointer uses held Ⓐ. */
export function lockGestureText(this: UI): string {
  const alts: string[] = [];
  if (connectedPadIndices().length > 0) alts.push(`hold ${padDisplay(PAD_CFG.pointer.confirm)}`);
  return `hold right-click${alts.length ? ` / ${alts.join(' / ')}` : ''}`;
}

/** "hold right-click: lock 🔒" — the bag's wording, worn by the bench
 *  and the counter too (a reserve IS a lock on the shelf's slot). */
export function lockHintHtml(this: UI): string {
  return `<b>${esc(this.lockGestureText())}</b>: lock 🔒`;
}

// --- THE LANDING LAW + THE FOOTPRINT GHOST (installGearDnd) ---------------

/** Explain a rejected Inscription at the destination. All acceptance and
 * mutation rules stay with the existing drop handlers and World. */
export function refusedInscription(this: UI, p: DragPayload, el: HTMLElement, landing: 'socket' | 'card' | 'rack' | 'cell',
    skillId?: string, index = -1): boolean {
  const world = this.getWorld(), seat = this.panelSeat(this.inventory), m = seat.meta;
  const skill = (id: string) => m.knownSkills.get(id) ?? seat.grantedInsts?.get(id);
  const [id, socket] = p.arg.split(':');
  const source = p.kind === 'sockGem' ? skill(id) : undefined;
  const item = p.kind === 'gearItem' || p.kind === 'bagSockGem' ? m.items.find(i => i.uid === Number(id)) : undefined;
  const gem = source ? source.sockets[Number(socket)] : !item ? null
    : p.kind === 'bagSockGem' ? bagSkillSupport(item, Number(socket)) : supportOfGemItem(item);
  if (!gem || (landing === 'cell' && p.kind === 'gearItem')) return false;
  const dest = skillId ? skill(skillId) : undefined;
  if (source && source === dest && (landing !== 'socket' || Number(socket) === index)) return false;
  const gate = world.swapReadiness(seat, landing === 'cell' ? 'unsocket' : 'socket', skillId);
  let block: InscriptionBlock;
  if (landing !== 'cell' && !dest) block = 'unbound';
  else if (dest && (index < 0 || index >= dest.sockets.length)) block = 'capacity';
  else if (dest && dest !== source && dest.sockets.some((s,i) => i !== index && s?.def.id === gem.def.id)) block = 'duplicate';
  else if (dest && dest !== source && !world.canSocketFitAt(dest, index, gem)) block = 'fit';
  else if (gate.reason) block = gate.remaining === undefined ? 'foe' : 'hot';
  else if (!freeCellCount(m.items)) block = 'full';
  else block = landing === 'cell' ? 'occupied' : 'fit';
  const root = this.inventory.contains(el) ? this.inventory : this.buildPanel;
  // A whole-card drop addresses its first free well. Use the same
  // destination even if the card is folded down to a row of miniatures.
  const anchor = landing === 'card' ? el.querySelectorAll<HTMLElement>('[data-drop^="gemSlot:"]')[Math.max(0,index)] ?? el : el;
  this.inscriptionMotion.show(root, anchor, block, () => anchor.isConnected && this.folioDrawn(root)
    && this.getWorld() === world && this.panelSeat(this.inventory) === seat);
  return true;
}

function buildBagOccupancyGrid(this: UI, bag: readonly ItemInstance[], board: { w: number; h: number }) {
  const w = board.w, h = board.h;
  const cells = new Array<ItemInstance | null>(w * h).fill(null);
  const byUid = new Map<number, ItemInstance>();
  for (let i = 0; i < bag.length; i++) {
    const it = bag[i];
    byUid.set(it.uid, it);
    if (it.x === undefined || it.y === undefined) continue;
    const sz = itemGridSize(it);
    const x0 = Math.max(0, it.x), y0 = Math.max(0, it.y);
    const x1 = Math.min(w, it.x + sz.w), y1 = Math.min(h, it.y + sz.h);
    for (let cy = y0; cy < y1; cy++) {
      const row = cy * w;
      for (let cx = x0; cx < x1; cx++) cells[row + cx] = it;
    }
  }
  return { w, h, cells, byUid };
}

/** THE LANDING LAW's one resolver: a gear payload over bag cell `cx:cy`
 *  lands its origin at (cell − grab), and the verdict is the engine's own —
 *  'place' (clean fit), 'swap' (one blocker that fits the vacated spot:
 *  swapBlockerFits, exactly moveBagItem's test), 'unequip' (a worn piece
 *  landing clean), 'swapEquip' (a worn piece over exactly one piece the
 *  vacated slot accepts — it wears that one, the engine returns this one
 *  to the bag), or 'blocked'. accepts, drop and the preview all read THIS. */
function bagLanding(this: UI, p: DragPayload, cellArg: string, fresh = false): BagLanding {
  const w = this.getWorld(), seat = this.panelSeat(this.inventory), m = seat.meta;
  const board = bagBoard();
  if (!fresh) {
    const stamp = `${seat.id}:${board.w}x${board.h}:${m.items.length}:${w.lastCombatAt}:${m.relicEnabled !== false ? 1 : 0}`;
    if (!this.bagLandingMemo || this.bagLandingMemo.payload !== p || this.bagLandingMemo.stamp !== stamp) {
      this.bagLandingMemo = {
        payload: p,
        stamp,
        map: new Map(),
        grid: buildBagOccupancyGrid.call(this, m.items, board),
      };
    }
    const hit = this.bagLandingMemo.map.get(cellArg);
    if (hit) return hit;
    const computed = computeBagLanding.call(this, p, cellArg, this.bagLandingMemo.grid);
    this.bagLandingMemo.map.set(cellArg, computed);
    return computed;
  }
  return computeBagLanding.call(this, p, cellArg, buildBagOccupancyGrid.call(this, m.items, board));
}

function computeBagLanding(this: UI, p: DragPayload,
    cellArg: string,
    grid: { w: number; h: number; cells: (ItemInstance | null)[]; byUid: Map<number, ItemInstance> }): BagLanding {
  const colon = cellArg.indexOf(':');
  const cx = Number(cellArg.slice(0, colon)), cy = Number(cellArg.slice(colon + 1));
  const grab = payloadGrab.call(this, p);
  const x = cx - grab.x, y = cy - grab.y;
  const from = payloadOrigin.call(this, p);
  const scanFootprint = (fw: number, fh: number, ignoreUid = -1): { inBounds: boolean; count: number; single: ItemInstance | null } => {
    if (x < 0 || y < 0 || x + fw > grid.w || y + fh > grid.h) {
      return { inBounds: false, count: 0, single: null };
    }
    let single: ItemInstance | null = null;
    let count = 0;
    for (let dy = 0; dy < fh; dy++) {
      const row = (y + dy) * grid.w;
      for (let dx = 0; dx < fw; dx++) {
        const hit = grid.cells[row + x + dx];
        if (!hit || hit.uid === ignoreUid || hit === single) continue;
        count++;
        if (count > 1) return { inBounds: true, count: 2, single: null };
        single = hit;
      }
    }
    return { inBounds: true, count, single };
  };
  const swapFitsInGrid = (moving: ItemInstance, mw: number, mh: number, other: ItemInstance): boolean => {
    if (moving.x === undefined || moving.y === undefined) return false;
    const ox = moving.x, oy = moving.y;
    const os = itemGridSize(other);
    if (ox < 0 || oy < 0 || ox + os.w > grid.w || oy + os.h > grid.h) return false;
    if (ox < x + mw && x < ox + os.w && oy < y + mh && y < oy + os.h) return false;
    for (let dy = 0; dy < os.h; dy++) {
      const row = (oy + dy) * grid.w;
      for (let dx = 0; dx < os.w; dx++) {
        const hit = grid.cells[row + ox + dx];
        if (hit && hit.uid !== moving.uid && hit.uid !== other.uid) return false;
      }
    }
    return true;
  };
  if (p.kind === 'relicTile') {
    const w = this.getWorld(), seat = this.panelSeat(this.inventory), item = w.account.reliquary.items.find(i => i.uid === Number(p.arg));
    const size = item ? itemGridSize(item) : { w: 1, h: 1 };
    const scan = item ? scanFootprint(size.w, size.h, item.uid) : { inBounds: false, count: 1, single: null };
    return { verdict: item && w.canManageAccountRelics(seat) && scan.inBounds && scan.count === 0 ? 'unequip' : 'blocked', x, y, ...size, from: 'relicStash' };
  }
  if (p.kind === 'personalStashTile') {
    const seat = this.panelSeat(this.inventory), item = seat.meta.stash?.items.find(i => i.uid === Number(p.arg));
    const size = item ? itemGridSize(item) : { w: 1, h: 1 };
    const scan = item ? scanFootprint(size.w, size.h, item.uid) : { inBounds: false, count: 1, single: null };
    return { verdict: item && this.getWorld().canManageAccountRelics(seat) && scan.inBounds && scan.count === 0 ? 'unequip' : 'blocked', x, y, ...size, from: 'personalStash' };
  }
  if (p.kind === 'bountyReward') {
    const w = this.getWorld(), seat = this.panelSeat(this.inventory);
    const r = w.bountyRewards.find(entry => entry.item.uid === Number(p.arg));
    const size = r ? itemGridSize(r.item) : { w: 1, h: 1 };
    const scan = r ? scanFootprint(size.w, size.h, r.item.uid) : { inBounds: false, count: 1, single: null };
    return {
      verdict: r && w.nearBountyBoard(seat, r.boardId) && scan.inBounds && scan.count === 0 ? 'unequip' : 'blocked',
      x, y, ...size, from: 'bountyBoard',
    };
  }
  if (p.kind === 'bagSockGem') {
    const [uid, bagSocket] = p.arg.split(':').map(Number);
    const w = this.getWorld(), seat = this.panelSeat(this.inventory);
    const item = grid.byUid.get(uid);
    const payload = item && skillGemPayloadOf(item);
    const gem = item && bagSkillSupport(item, bagSocket);
    if (!payload || !gem || w.swapRefusal(seat, 'unsocket', payload.skillId)) {
      return { verdict: 'blocked', x, y, w: 1, h: 1, from: 'bagSockGem' };
    }
    const scan = scanFootprint(1, 1);
    return { verdict: scan.inBounds && scan.count === 0 ? 'unequip' : 'blocked', x, y, w: 1, h: 1, from: 'bagSockGem' };
  }
  if (p.kind === 'sockGem') {
    const idx = p.arg.lastIndexOf(':');
    const skillId = idx > 0 ? p.arg.slice(0, idx) : '';
    const socket = idx > 0 ? Number(p.arg.slice(idx + 1)) : -1;
    const w = this.getWorld(), seat = this.panelSeat(this.inventory);
    const inst = seat.meta.knownSkills.get(skillId) ?? seat.grantedInsts?.get(skillId);
    const gem = inst?.sockets[socket];
    if (!gem || w.swapRefusal(seat, 'unsocket', skillId)) {
      return { verdict: 'blocked', x, y, w: 1, h: 1, from: 'sockGem' };
    }
    const scan = scanFootprint(1, 1);
    if (!scan.inBounds) return { verdict: 'blocked', x, y, w: 1, h: 1, from: 'sockGem' };
    if (scan.count === 0) return { verdict: 'unequip', x, y, w: 1, h: 1, from: 'sockGem' };
    if (scan.count === 1 && scan.single?.gem?.kind === 'support' && this.canBagSupportSocketAt(w, seat, scan.single, skillId, socket)) {
      return { verdict: 'swap', x, y, w: 1, h: 1, from: 'sockGem', with: scan.single };
    }
    return { verdict: 'blocked', x, y, w: 1, h: 1, from: 'sockGem' };
  }
  if (p.kind === 'rackSeat' || p.kind === 'artCard') {
    const w = this.getWorld(), seat = this.panelSeat(this.inventory);
    const hero = w.seatHero(seat);
    const slot = p.kind === 'rackSeat' ? Number(p.arg) : hero.skills.findIndex(s => s?.def.id === p.arg);
    const inst = p.kind === 'rackSeat' ? hero.skills[slot] : seat.meta.knownSkills.get(p.arg);
    if (!inst || inst.grantedBy || !seat.meta.knownSkills.has(inst.def.id) || w.unlearnRefusal(inst, seat)) {
      return { verdict: 'blocked', x, y, w: 1, h: 1, from: p.kind };
    }
    const scan = scanFootprint(1, 1);
    if (!scan.inBounds) return { verdict: 'blocked', x, y, w: 1, h: 1, from: p.kind };
    if (scan.count === 0) return { verdict: 'unequip', x, y, w: 1, h: 1, from: p.kind };
    if (scan.count === 1 && scan.single?.gem?.kind === 'skill' && (slot >= 0 || scan.single.gem.skillId === inst.def.id)) {
      return { verdict: 'swap', x, y, w: 1, h: 1, from: p.kind, with: scan.single };
    }
    return { verdict: 'blocked', x, y, w: 1, h: 1, from: p.kind };
  }
  const item = p.kind === 'gearItem' ? (grid.byUid.get(Number(p.arg)) ?? payloadGear.call(this, p)) : undefined;
  if (!item) return { verdict: 'blocked', x, y, w: 1, h: 1, from };
  const s = itemGridSize(item);
  const base: BagLanding = { verdict: 'blocked', x, y, w: s.w, h: s.h, from };
  if (originContainerId(from) === 'reliquary' && this.getWorld().reliquaryRefusal(this.panelSeat(this.inventory))) return base;
  const scan = scanFootprint(s.w, s.h, item.uid);
  if (!scan.inBounds) return base;
  if (scan.count === 0) return { ...base, verdict: from === 'bag' ? 'place' : 'unequip' };
  if (from === 'bag') {
    return scan.count === 1 && scan.single && swapFitsInGrid(item, s.w, s.h, scan.single)
      ? { ...base, verdict: 'swap', with: scan.single }
      : base;
  }
  const tileBase = scan.count === 1 && scan.single ? ITEM_BASES[scan.single.baseId] : undefined;
  const slot = SLOT_BY_ID[from];
  return tileBase && slot?.accepts.includes(tileBase.category) ? { ...base, verdict: 'swapEquip', with: scan.single! } : base;
}

/** Paint the resolved footprint into the bag grid (one box, re-seated per
 *  cell), and rim the piece a swap trades with. */
function paintBagLanding(this: UI, grid: HTMLElement, l: BagLanding, cell: HTMLElement | null = null, payload: DragPayload | null = null): void {
  const CELL = BAG_CELL_PX;
  const prev = this.bagLandingState;
  const tone = l.verdict === 'blocked' ? 'blocked' : l.verdict === 'swap' || l.verdict === 'swapEquip' ? 'swap' : 'place';
  const cls = `bag-landing ${tone}`;
  const swapUid = l.with?.uid ?? null;
  if (
    prev &&
    prev.grid === grid &&
    prev.box.isConnected &&
    !prev.box.hidden &&
    prev.x === l.x &&
    prev.y === l.y &&
    prev.w === l.w &&
    prev.h === l.h &&
    prev.cls === cls &&
    prev.swapUid === swapUid &&
    (swapUid === null || prev.swapEl?.isConnected)
  ) {
    prev.cell = cell;
    prev.payload = payload;
    return;
  }
  if (prev && (prev.grid !== grid || !prev.box.isConnected)) {
    if (prev.box.isConnected) {
      prev.box.hidden = true;
      prev.box.className = 'bag-landing';
    }
    prev.swapEl?.classList.remove('bag-swap-with');
  }
  let box = prev && prev.grid === grid && prev.box.isConnected
    ? prev.box
    : grid.querySelector<HTMLElement>(':scope > .bag-landing');
  if (!box) { box = document.createElement('div'); grid.appendChild(box); }
  box.hidden = false;
  if (box.className !== cls) box.className = cls;
  box.style.left = `${l.x * CELL}px`;
  box.style.top = `${l.y * CELL}px`;
  box.style.width = `${l.w * CELL - 2}px`;
  box.style.height = `${l.h * CELL - 2}px`;
  const nextSwap = swapUid !== null
    ? (prev && prev.grid === grid && prev.swapUid === swapUid && prev.swapEl?.isConnected
      ? prev.swapEl
      : grid.querySelector<HTMLElement>(`[data-bag-item][data-item-uid="${swapUid}"]`))
    : null;
  if (prev?.swapEl && prev.swapEl !== nextSwap) prev.swapEl.classList.remove('bag-swap-with');
  if (nextSwap && nextSwap !== prev?.swapEl) nextSwap.classList.add('bag-swap-with');
  this.bagLandingState = {
    grid, box, swapEl: nextSwap, cell, payload,
    x: l.x, y: l.y, w: l.w, h: l.h, cls, swapUid,
  };
}

function clearBagLanding(this: UI): void {
  this.bagLandingMemo = null;
  const st = this.bagLandingState;
  if (!st) return;
  if (st.box.isConnected) {
    st.box.hidden = true;
    st.box.className = 'bag-landing';
  }
  st.swapEl?.classList.remove('bag-swap-with');
  this.bagLandingState = null;
}

/** A bag tile's own face as the ghost: the tile CLONED (pixel-identical —
 *  gem initials, sockets, the lock pip, the count badge), shorn of every
 *  data-* hook, title and state class, and re-seated at 0,0 so nothing in
 *  the ghost is a drop target, a drag source or a tooltip anchor. */
function bagTileGhostHtml(this: UI, el: HTMLElement): string {
  const c = el.cloneNode(true) as HTMLElement;
  for (const n of [c, ...c.querySelectorAll<HTMLElement>('*')]) {
    for (const a of [...n.attributes]) {
      if (a.name.startsWith('data-') || a.name === 'id' || a.name === 'title') n.removeAttribute(a.name);
    }
    n.classList.remove('bag-item-tile', 'stash-item-tile', 'dnd-src', 'lock-hold', 'lock-hold-fired', 'tut-glow', 'memflash', 'bag-swap-with');
  }
  c.style.position = 'relative';
  c.style.left = '0px';
  c.style.top = '0px';
  c.style.cursor = '';
  return c.outerHTML;
}

/** A worn piece's footprint face (no tile to clone): its bag-size box in
 *  its rarity's border with its shared item face — the plain tile's look. */
function footprintFaceHtml(this: UI, item: ItemInstance, s: { w: number; h: number }): string {
  const CELL = BAG_CELL_PX;
  if (item.mem) {
    const mk = MEMORY_KINDS[memoryKindOf(item) ?? 'rough'];
    return `<div style="width:${s.w * CELL - 2}px;height:${s.h * CELL - 2}px;background:var(--inv-item-fill,#1c1626);border:2px solid ${mk.color};
      border-radius:3px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;color:${mk.color};font-size:12px">
      ${memoryWisp(mk.color,20,mk.facets)}</div>`;
  }
  if (item.gem) {
    const color = gemTileColorOf(item);
    return `<div class="ability-item" style="--ability-rarity:${color};width:${s.w * CELL - 2}px;height:${s.h * CELL - 2}px;background:var(--inv-item-fill,#1c1626);border:2px solid ${color};
      border-radius:3px;box-sizing:border-box;display:flex;align-items:center;justify-content:center">${gemTileFaceHtml(item)}</div>`;
  }
  const color = ITEM_RARITIES[item.rarity].color;
  return `<div style="width:${s.w * CELL - 2}px;height:${s.h * CELL - 2}px;background:var(--inv-item-fill,#221e2c);border:2px solid ${color};
    border-radius:3px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;
    font-size:${Math.min(s.w, s.h) > 1 ? 16 : 12}px;${item.rarity === 'unique' ? `box-shadow:0 0 10px ${color};` : ''}">
    ${itemFaceHtml(item.baseId)}</div>`;
}

/** Capture the opener and the prior receipt across a synchronous action.
 * A rejected request never replays the last successful engraving. */
export function withInlay(this: UI, panel: HTMLElement, apply: () => void): void {
  const world = this.getWorld(), seat = this.panelSeat(panel);
  const prior = world.lastInlay.get(seat);
  apply();
  const cue = world.lastInlay.get(seat);
  if (cue && cue !== prior) {
    this.inlayMotion.show(cue, panel, () =>
      world === this.getWorld() && seat === this.panelSeat(panel) ? seat.meta : undefined);
  }
}

/** The one socketVestige request path — native drag drops and click-to-lift
 *  inlays both land here, so the two gestures can never diverge. */
export function socketVestige(this: UI, uid: number, socket: number, vestigeId: string): void {
  this.withInlay(this.inventory, () => {
    this.getWorld().requestMeta({ t: 'socketVestige', uid, socket, vestigeId });
    this.refreshInventory();
    this.refreshCharSheet();
  });
}

/** Does THIS pouch's sale want the prompt? From MEMORY_CFG.sell.confirmFrom
 *  units up, while the setting stands ON. */
export function memorySalePromptDue(this: UI, item: ItemInstance): boolean {
  return !!item.mem && item.mem.length >= MEMORY_CFG.sell.confirmFrom && this.getSettings().confirmMemorySale;
}

export function closeMemorySellPrompt(this: UI): void {
  if (this.memorySellPopup) this.panelSeatIds.delete(this.memorySellPopup);
  this.memorySellPopup?.remove();
  this.memorySellPopup = null;
}

export function showMemorySellPrompt(this: UI, uid: number, seatId?: string): void {
  this.closeMemorySellPrompt();
  const world = this.getWorld();
  const seat = this.couchSeatFor(seatId);
  const item = seat.meta.items.find(i => i.uid === uid);
  if (!item?.mem) return;
  const kind = memoryKindOf(item) ?? 'rough';
  const mk = MEMORY_KINDS[kind];
  const count = item.mem.length;
  const pay = sellMemoryYield(kind, count);
  const pop = document.createElement('div');
  pop.id = 'memory-sell-popup';
  pop.className = 'panel';
  pop.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);'
    + 'width:340px;max-width:calc(92vw / var(--ui-scale, 1));max-height:calc(86dvh / var(--ui-scale, 1));overflow-y:auto;font-size:12px';
  this.writePanelHtml(pop, `
    ${this.closeGlyphHtml('Keep them')}<h2 style="color:${mk.color}">Sell the whole stack?</h2>
    <div style="font-size:11px;color:#a8a494;margin-bottom:6px">
      <b style="color:${mk.color}">${esc(mk.name)} ×${count}</b> — every memory in the stack sells at once
      for <b style="color:#e8c87a">${this.essCostText(pay)}</b>. Recalled instead, each could become an art or inscription.</div>
    <label style="display:flex;align-items:center;gap:6px;font-size:11px;color:#8a8678;margin:6px 0 8px;cursor:var(--cursor-point, pointer)">
      <input type="checkbox" data-memsell-quiet> Don't ask again (Options → Gameplay → Confirm Memory Sales)</label>
    <div style="display:flex;gap:8px;justify-content:flex-end">
      <button data-memsell-go>⚙ Sell ×${count}</button>
      <button data-memsell-keep>Keep them</button>
    </div>`);
  document.body.appendChild(pop);
  this.memorySellPopup = pop;
  this.panelSeatIds.set(pop, seat.id);
  const quiet = pop.querySelector<HTMLInputElement>('[data-memsell-quiet]');
  // The checkbox is a preference, not a verdict: ticked, it stands the
  // prompt down whichever button follows (the Options row shows it OFF).
  const applyQuiet = (): void => {
    if (!quiet?.checked) return;
    this.getSettings().confirmMemorySale = false;
    this.saveSettings();
  };
  pop.querySelector<HTMLButtonElement>('[data-memsell-go]')?.addEventListener('click', () => {
    applyQuiet();
    this.closeMemorySellPrompt();
    this.onSalvage(this.inventory, this.inventory.querySelector<HTMLElement>('[data-salv-uid="'+uid+'"]'), () => {
      world.requestMeta({ t: 'salvageItem', uid, lane: 'sell' });
      hideTooltip();
      this.refreshInventory();
      this.refreshSalvage();
      this.refreshVendor();
    });
  });
  const keep = (): void => { applyQuiet(); this.closeMemorySellPrompt(); };
  pop.querySelector<HTMLButtonElement>('[data-memsell-keep]')?.addEventListener('click', keep);
  pop.querySelector<HTMLButtonElement>('[data-panel-x]')?.addEventListener('click', keep);
}
