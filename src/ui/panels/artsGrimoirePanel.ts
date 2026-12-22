import { skillIconSvg, supportIconFace } from '../../render/skillIcons';
import { storedSupportsHtml } from '../storedSupports';
import { empowermentRank, hasEmpowermentPassive, skillInstanceName, treeInstanceNodeRanks, treePointBudget } from '../../engine/skillEmpowerment';
import { BUILD_PANEL_CFG } from '../buildPanels';
import { decorateArtCard } from '../artsEngraving';
import { supportCompatibilityHtml } from '../supportCompatibility';
import { swapReadinessText } from '../swapReadiness';
import { replenishingDelivery } from '../../engine/replenishment';
import { instanceBaseTags } from '../../engine/skills';
import { crewBoardingOpen, crewSkillsServed, effectiveSkillLevel, skillMaxLevel, treeSpentBranch, type SkillInstance, type SupportInstance } from '../../engine/skills';
import type { SupportRolled } from '../../engine/supportbase';
import type { ItemInstance } from '../../engine/items';
import { bagSkillSupport, freeCellCount, skillGemPayloadOf, supportGemPayloadOf } from '../../engine/gemitems';
import type { InventoryPageRequest } from '../inventoryPages';
import { replaceAbilityPanelHtml } from '../../render/abilityArtwork';
import type { MemoryBlock } from '../../engine/memoryBlock';
import { abilityEssenceOfTier, skillLevelAbilityCost, type AbilityCost } from '../../data/essences';
import { SKILLS } from '../../data/skills';
import { mimicEntries } from '../../engine/mimic';
import { dndCarried, dndRefreshHover, registerDragSource, registerDropTarget, type DragPayload } from '../dnd';
import { MONSTERS } from '../../data/monsters';
import type { Actor } from '../../engine/actor';
import { formatPreviewMetric, previewSkill } from '../../engine/skillPreview';
import { VIS_CFG } from '../../render/vis/visConfig';
import { PASSIVE_NODES } from '../../data/passives';
import { graftSourcesOf } from '../../data/passiveChoices';
import { SUPPORTS } from '../../data/supports';
import type { Seat, World } from '../../engine/world';
import { elementCssScale, esc } from '../dom';
import { hideTooltip } from '../tooltip';
import { treeSpentCount } from '../../engine/skilltree';
import type { UI } from '../panels';

function rollSig(this: UI, rolled: SupportRolled | undefined): string {
  if (!rolled) return '';
  let out = '';
  for (const k in rolled) out += `${k}=${rolled[k]};`;
  return out;
}

export function supportCutKey(this: UI, def: SupportInstance['def'], rolled: SupportRolled | undefined): string {
  const rb = def.rollBase;
  const rbSig = rb
    ? `${rb.forceEnabled ? 1 : 0}:${rb.axes.length}:${rb.axes[0]?.id ?? ''}:${rb.axes[0]?.rows.length ?? 0}`
    : '';
  return `${def.id}|${rollSig.call(this, rolled)}|${rbSig}`;
}

export function artsLoadoutStamp(this: UI, world: World, seat: Seat): string {
  const hero = world.seatHero(seat);
  const m = seat.meta;
  const sockWhy = world.swapRefusal(seat, 'socket') ?? '';
  const unsockWhy = world.swapRefusal(seat, 'unsocket') ?? '';
  const encodeInst = (inst: SkillInstance): string => {
    let s = `${inst.def.id}:${inst.level}:${inst.sockets.length}[`;
    for (let i = 0; i < inst.sockets.length; i++) {
      const g = inst.sockets[i];
      if (i > 0) s += ',';
      if (g) s += `${g.def.id}:${g.level}:${rollSig.call(this, g.rolled)}`;
    }
    s += `]{${inst.treeNodes?.join(',') ?? ''}}(`;
    if (inst.grafts?.length) {
      for (let i = 0; i < inst.grafts.length; i++) {
        if (i > 0) s += ',';
        s += inst.grafts[i].def.id;
      }
    }
    s += `)<${inst.attunedForm ?? ''}:${inst.summonSchools?.join(',') ?? ''}:${inst.grantedBy ?? ''}>`;
    return s;
  };
  let out = `${seat.id}|${hero.id}:${hero.level}:${hero.sheet.revision}|${sockWhy}|${unsockWhy}|bar:`;
  for (let i = 0; i < hero.skills.length; i++) {
    const inst = hero.skills[i];
    if (i > 0) out += ';';
    if (inst) out += `${i}=${encodeInst(inst)}`;
  }
  out += '|known:';
  for (const inst of m.knownSkills.values()) out += encodeInst(inst) + ';';
  if (seat.grantedInsts?.size) {
    out += '|grant:';
    for (const inst of seat.grantedInsts.values()) out += encodeInst(inst) + ';';
  }
  return out;
}

function getArtsSupportCache(this: UI, world: World, seat: Seat) {
  const stamp = this.artsLoadoutStamp(world, seat);
  if (!this.artsSupportCache || this.artsSupportCache.world !== world || this.artsSupportCache.stamp !== stamp) {
    this.artsSupportCache = {
      world,
      stamp,
      crewByInst: new WeakMap(),
      compatHtmlByKey: new Map(),
      bagSlotFitByKey: new Map(),
      bagArtFitByKey: new Map(),
    };
  }
  return this.artsSupportCache;
}

export function cachedSummonCrew(this: UI, world: World, seat: Seat, inst: SkillInstance): ReturnType<World['summonCrewSkills']> {
  const cache = getArtsSupportCache.call(this, world, seat);
  let crew = cache.crewByInst.get(inst);
  if (!crew) {
    crew = world.summonCrewSkills(inst);
    cache.crewByInst.set(inst, crew);
  }
  return crew;
}

export function cachedSupportCompatibilityHtml(this: UI, world: World,
    seat: Seat,
    gem: Pick<SupportInstance, 'def' | 'rolled'>): string {
  const cache = getArtsSupportCache.call(this, world, seat);
  const key = this.supportCutKey(gem.def, gem.rolled);
  let html = cache.compatHtmlByKey.get(key);
  if (html === undefined) {
    html = supportCompatibilityHtml(gem, world.seatHero(seat).skills, inst => {
      let crew = cache.crewByInst.get(inst);
      if (!crew) {
        crew = world.summonCrewSkills(inst);
        cache.crewByInst.set(inst, crew);
      }
      return crew;
    });
    cache.compatHtmlByKey.set(key, html);
  }
  return html;
}

export function canBagSupportSocketAt(this: UI, world: World, seat: Seat, item: ItemInstance, skillId: string, socketIndex: number): boolean {
  const gp = supportGemPayloadOf(item);
  const def = gp ? SUPPORTS[gp.supportId] : undefined;
  if (!gp || !def) return false;
  const cache = getArtsSupportCache.call(this, world, seat);
  const slotKey = `${this.supportCutKey(def, gp.rolled)}|${skillId}:${socketIndex}`;
  let ok = cache.bagSlotFitByKey.get(slotKey);
  if (ok === undefined) {
    ok = world.canSocketSupportAt(item.uid, skillId, socketIndex, seat);
    cache.bagSlotFitByKey.set(slotKey, ok);
  }
  return ok;
}

function getBagSupportArtFits(this: UI, world: World, seat: Seat, item: ItemInstance): { cutKey: string; fitsById: Map<string, boolean> } | null {
  const gp = supportGemPayloadOf(item);
  const def = gp ? SUPPORTS[gp.supportId] : undefined;
  if (!gp || !def) return null;
  const cache = getArtsSupportCache.call(this, world, seat);
  const cutKey = this.supportCutKey(def, gp.rolled);
  let fitsById = cache.bagArtFitByKey.get(cutKey);
  if (!fitsById) {
    fitsById = new Map<string, boolean>();
    const m = seat.meta;
    const checkInst = (inst: SkillInstance): void => {
      let any = false;
      let testedEmpty = false;
      for (let idx = 0; idx < inst.sockets.length; idx++) {
        if (inst.sockets[idx] === null) {
          if (testedEmpty) continue;
          testedEmpty = true;
        }
        if (this.canBagSupportSocketAt(world, seat, item, inst.def.id, idx)) {
          any = true;
          break;
        }
      }
      fitsById!.set(inst.def.id, any);
    };
    for (const inst of m.knownSkills.values()) checkInst(inst);
    if (seat.grantedInsts) {
      for (const inst of seat.grantedInsts.values()) checkInst(inst);
    }
    cache.bagArtFitByKey.set(cutKey, fitsById);
  }
  return { cutKey, fitsById };
}

export function refreshSocketReadiness(this: UI): void {
  if (!this.inventoryOpen || !this.skillsOpen) return;
  const swapReadout = this.buildPanel.querySelector<HTMLElement>('[data-socket-readiness]');
  if (!swapReadout) return;
  const world = this.getWorld();
  const invSeat = this.panelSeat(this.inventory);
  const text = swapReadinessText(world.swapReadiness(invSeat, 'socket'), !world.clientActionHook, this.getSettings().supportReadyHint);
  if (swapReadout.textContent !== text) swapReadout.textContent = text;
  swapReadout.hidden = !text;
}

export function toggleBuildPanel(this: UI, seatId?: string, mode: InventoryPageRequest = 'toggle'): void {
  const owner = this.couchSeatFor(seatId).id;
  this.inventoryPages.request('skills', owner, mode);
}

/** Route the receipt through the initiating panel. A learned Art's button
 * may be rebuilt, a granted Art has no level button, and a depleted loose
 * Inscription loses its plus sign. Keep the owning slot or tile as anchor. */
function memoryAnswer(this: UI, root: HTMLElement, selector: string, block: MemoryBlock): void {
  const world = this.getWorld(), owner = root === this.fontMenu ? root : this.inventory;
  const seat = this.panelSeat(owner);
  const find = () => {
    const el = root.querySelector<HTMLElement>(selector);
    if (block.kind === 'granted' && el?.closest('.arts-power-bar'))
      return el.closest('.arts-card')?.querySelector<HTMLElement>('.arts-art-icon') ?? el;
    return el;
  };
  this.memoryBlockMotion.show(root, find, block,
    () => this.getWorld() === world && this.panelSeat(owner) === seat && this.folioDrawn(root));
}

export function requestMemory(this: UI, root: HTMLElement, selector: string, action: import('../../net/intent').MetaAction,
    refresh?: () => void): void {
  const world = this.getWorld(), owner = root === this.fontMenu ? root : this.inventory;
  const seat = this.panelSeat(owner), before = world.lastMemoryBlock?.get(seat);
  this.memoryBlockMotion.stop();
  world.requestMeta(action);
  const block = world.lastMemoryBlock?.get(seat);
  refresh?.();
  if (block && block !== before && world === this.getWorld() && seat === this.panelSeat(owner))
    memoryAnswer.call(this, root, selector, block);
}

export function bindMemoryLimit(this: UI, root: HTMLElement, button: HTMLButtonElement, selector: string,
    read: () => MemoryBlock | undefined): void {
  if (!button.disabled) return;
  button.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !button.disabled) return;
    const block = read();
    if (block) memoryAnswer.call(this, root, selector, block);
  });
}

export function shortMemoryCost(this: UI, seat: Seat, cost: AbilityCost, kind: 'cost' | 'up' | 'down' = 'cost'): MemoryBlock | undefined {
  const have = seat.meta.abilityEssences[abilityEssenceOfTier(cost.tier).id] ?? 0;
  return have < cost.count ? { kind, cost, have } : undefined;
}

function rackAddress(this: UI, slot: number): string {
  return `[data-drop="rackSeat:${slot}"]`;
}

export function refuseRackLanding(this: UI, p: DragPayload, cell: string): boolean {
  const world = this.getWorld(), seat = this.panelSeat(this.inventory);
  const inst = world.seatHero(seat).skills[Number(p.arg)];
  if (!inst) return false;
  const kind = inst.grantedBy ? 'granted' : world.unlearnRefusal(inst, seat)?.block ?? 'occupied';
  memoryAnswer.call(this, this.inventory, `[data-cell="${cell}"]`, { kind });
  return true;
}

/** THE RACK's drag fabric (skill-items charter M0 — the Build drawer's
 *  eight-seat rack): seats lift their seated skill and take seat/strip
 *  payloads; the holding strip takes seats back (unseat). Every landing
 *  routes through requestMeta like any gesture — the couch action latch
 *  stamps the owning seat during the drop's dispatch, so a guest's
 *  drawer reorders the GUEST's bar. Reads aim at the HERO body
 *  (seatHero — the bar bindSkill/swapSkillSlots actually edit), so the
 *  rack can never draw one bar and mutate another. */
export function installRackDnd(this: UI): void {
  const heroOf = () => this.getWorld().seatHero(this.panelSeat(this.inventory));
  const refresh = (): void => this.refreshInventory();
  const artGhostHtml = (inst: SkillInstance): string =>
    `${skillIconSvg(inst.def, 18)}<span style="color:${esc(inst.def.color)}">${esc(skillInstanceName(inst))} <b>Lv ${inst.level}</b></span>`;
  // A SEATED skill lifts from its seat via press-and-drag; plain left-click
  // navigates to & expands that Art's card below (the unseat ✕ inside is an
  // inner control: its clicks never lift).
  registerDragSource({
    kind: 'rackSeat',
    clickLift: false,
    payload: (arg) => {
      const inst = heroOf().skills[Number(arg)];
      if (!inst) return null;
      return {
        kind: 'rackSeat', arg, label: inst.def.name,
        data: { defId: inst.def.id, grab: { x: 0, y: 0 } },
        ghostHtml: artGhostHtml(inst),
      };
    },
  });
  // Lower collapsible Art cards lift with the exact same press-and-drag
  // contract as top-rack seats so players can hot-swap Arts across cards,
  // into any rack seat, or back into the bag without impeding quick-clicks.
  registerDragSource({
    kind: 'artCard',
    clickLift: false,
    payload: (arg) => {
      const seat = this.panelSeat(this.inventory);
      const inst = seat.meta.knownSkills.get(arg) ?? seat.grantedInsts?.get(arg);
      if (!inst) return null;
      return {
        kind: 'artCard', arg, label: inst.def.name,
        data: { defId: inst.def.id, grab: { x: 0, y: 0 } },
        ghostHtml: artGhostHtml(inst),
      };
    },
  });
  // The bag skill tile a gearItem payload carries, when it is one — the
  // LEARN gesture's freight test (THE RESIDENCE: learn = drag skill tile
  // onto a rack seat or Art card).
  const payloadSkillGem = (pl: { kind: string; arg: string }): ItemInstance | null => {
    if (pl.kind !== 'gearItem') return null;
    const seat = this.panelSeat(this.inventory);
    const item = this.fastBagItem(seat.meta, Number(pl.arg));
    return item?.gem?.kind === 'skill' ? item : null;
  };
  const resolveCarriedArt = (pl: { kind: string; arg: string }): {
    inst: SkillInstance;
    skillId: string;
    slot: number;
    learned: boolean;
  } | null => {
    const seat = this.panelSeat(this.inventory);
    const hero = heroOf();
    if (pl.kind === 'rackSeat') {
      const slot = Number(pl.arg);
      const inst = hero.skills[slot];
      if (!inst) return null;
      return { inst, skillId: inst.def.id, slot, learned: seat.meta.knownSkills.has(inst.def.id) && !inst.grantedBy };
    }
    if (pl.kind === 'artCard') {
      const skillId = pl.arg;
      const inst = seat.meta.knownSkills.get(skillId) ?? seat.grantedInsts?.get(skillId);
      if (!inst) return null;
      const slot = hero.skills.findIndex(s => s?.def.id === skillId);
      return { inst, skillId, slot, learned: seat.meta.knownSkills.has(skillId) && !inst.grantedBy };
    }
    if (pl.kind === 'rackGrant') {
      const skillId = pl.arg;
      const inst = seat.grantedInsts?.get(skillId) ?? this.getWorld().seatSkillById(seat, skillId);
      if (!inst) return null;
      const slot = hero.skills.findIndex(s => s?.def.id === skillId);
      if (slot >= 0) return null;
      return { inst, skillId, slot: -1, learned: false };
    }
    return null;
  };
  // Rack seats and lower Art cards share one hot-swap contract: seat↔seat,
  // card↔card, and card↔seat exchange through atomic swapSkillSlots (occupied
  // swaps, empty moves); a bag SKILL tile LEARNS into the seat (an occupied
  // seat is a REPLACE: the engine runs the sitter's full unlearn gates and
  // refuses with its own words). A copy of a KNOWN skill lands like any other
  // tile (THE ONE-COPY LAW: the engine swaps the knownCopy out to the bag and
  // seats the newcomer where it was dropped). Reordering is UNGATED — choosing
  // a seat is play, not surgery.
  // An UNSEATED granted skill (THE LEGEND FABRIC — the Granted strip's chip)
  // lifts as its own payload and binds onto an EMPTY seat (or swaps with a
  // granted sitter): a grant never evicts a learned sitter.
  registerDragSource({
    kind: 'rackGrant',
    clickLift: true,
    payload: (arg) => {
      const row = this.panelSeat(this.inventory).grantedSkills?.find(r => r.def.id === arg);
      if (!row || row.slot >= 0) return null;
      return {
        kind: 'rackGrant', arg, label: row.def.name, data: { defId: row.def.id },
        ghostHtml: `${skillIconSvg(row.def, 18)}<span style="color:${esc(row.def.color)}">◆ ${esc(row.def.name)} <b>L${row.level}</b></span>`,
      };
    },
  });
  const parseSockArg = (arg: string): { skillId: string; socket: number } | null => {
    const idx = arg.lastIndexOf(':');
    if (idx <= 0) return null;
    const socket = Number(arg.slice(idx + 1));
    return Number.isInteger(socket) && socket >= 0 ? { skillId: arg.slice(0, idx), socket } : null;
  };
  const supportDefIdOf = (pl: { kind: string; arg: string }): string | null => {
    const seat = this.panelSeat(this.inventory);
    if (pl.kind === 'gearItem') {
      const item = this.fastBagItem(seat.meta, Number(pl.arg));
      return item?.gem?.kind === 'support' ? item.gem.supportId : null;
    }
    if (pl.kind === 'sockGem') {
      const src = parseSockArg(pl.arg);
      const inst = src ? (seat.meta.knownSkills.get(src.skillId) ?? seat.grantedInsts?.get(src.skillId)) : undefined;
      return src ? (inst?.sockets[src.socket]?.def.id ?? null) : null;
    }
    if (pl.kind === 'bagSockGem') {
      const [uid, bagSocket] = pl.arg.split(':').map(Number);
      const item = this.fastBagItem(seat.meta, uid);
      return (item && bagSkillSupport(item, bagSocket)?.def.id) ?? null;
    }
    return null;
  };
  const canDropSupportAt = (pl: { kind: string; arg: string }, skillId: string, slot: number): boolean => {
    const w = this.getWorld(), seat = this.panelSeat(this.inventory);
    if (pl.kind === 'gearItem') {
      const item = this.fastBagItem(seat.meta, Number(pl.arg));
      return !!item && item.gem?.kind === 'support' && this.canBagSupportSocketAt(w, seat, item, skillId, slot);
    }
    if (pl.kind === 'sockGem') {
      const src = parseSockArg(pl.arg);
      return !!src && w.canMoveSocketSupport(src.skillId, src.socket, skillId, slot, seat);
    }
    if (pl.kind === 'bagSockGem') {
      const [uid, bagSocket] = pl.arg.split(':').map(Number);
      return w.canTransferBagSupport(uid, bagSocket, skillId, slot, seat);
    }
    return false;
  };
  const resolveWholeArtSocket = (pl: { kind: string; arg: string }, skillId: string): number => {
    if (pl.kind === 'sockGem') {
      const src = parseSockArg(pl.arg);
      if (!src || src.skillId === skillId) return -1;
    }
    const seat = this.panelSeat(this.inventory);
    const inst = seat.meta.knownSkills.get(skillId) ?? seat.grantedInsts?.get(skillId);
    if (!inst || !inst.sockets.length) return -1;
    const incomingId = supportDefIdOf(pl);
    if (!incomingId) return -1;
    const sameIdx = inst.sockets.findIndex(s => s?.def.id === incomingId);
    if (sameIdx >= 0) return canDropSupportAt(pl, skillId, sameIdx) ? sameIdx : -1;
    for (let i = 0; i < inst.sockets.length; i++) {
      if (inst.sockets[i] === null && canDropSupportAt(pl, skillId, i)) return i;
    }
    let uniqueOccupied = -1;
    for (let i = 0; i < inst.sockets.length; i++) {
      if (inst.sockets[i] !== null && canDropSupportAt(pl, skillId, i)) {
        if (uniqueOccupied >= 0) return -1;
        uniqueOccupied = i;
      }
    }
    return uniqueOccupied;
  };
  const canBindGraftOnArt = (pl: { kind: string; arg: string }, skillId: string): boolean => {
    if (pl.kind !== 'graftChip') return false;
    const m = this.panelSeat(this.inventory).meta;
    return m.knownSkills.has(skillId) && m.grafts[pl.arg] !== skillId;
  };
  // A failed drop still needs a destination for its refusal cue.
  const wholeArtTargetSocket = (skillId: string, payload: DragPayload): number => {
    const seat = this.panelSeat(this.inventory);
    const inst = seat.meta.knownSkills.get(skillId) ?? seat.grantedInsts?.get(skillId);
    if (!inst?.sockets.length) return -1;
    const id = supportDefIdOf(payload);
    const same = id ? inst.sockets.findIndex(s => s?.def.id === id) : -1;
    const free = inst.sockets.indexOf(null);
    return same >= 0 ? same : free >= 0 ? free : inst.sockets.length === 1 ? 0 : -1;
  };
  const canDropSupportOnArt = (pl: { kind: string; arg: string }, skillId: string): boolean => {
    if (canBindGraftOnArt(pl, skillId)) return true;
    return resolveWholeArtSocket(pl, skillId) >= 0;
  };
  const dropSupportOnArt = (pl: { kind: string; arg: string }, skillId: string): void => {
    if (pl.kind === 'graftChip') {
      this.liftedGraftKey = null;
      this.getWorld().requestMeta({ t: 'bindGraft', key: pl.arg, skillId });
      return;
    }
    const slot = resolveWholeArtSocket(pl, skillId);
    if (slot < 0) return;
    if (pl.kind === 'gearItem') {
      this.getWorld().requestMeta({ t: 'socket', uid: Number(pl.arg), skillId, socket: slot });
    } else if (pl.kind === 'sockGem') {
      const src = parseSockArg(pl.arg);
      if (src && src.skillId !== skillId) {
        this.getWorld().requestMeta({
          t: 'moveSocket', fromSkillId: src.skillId, fromSocket: src.socket, toSkillId: skillId, toSocket: slot,
        });
      }
    } else if (pl.kind === 'bagSockGem') {
      const [uid, bagSocket] = pl.arg.split(':').map(Number);
      this.getWorld().requestMeta({ t: 'transferBagSupport', uid, bagSocket, skillId, socket: slot });
    }
  };
  // Passive graft chips support BOTH single-click (liftedGraftKey -> ⊕ graft here)
  // AND direct press-and-drag onto any learned Art card, rack seat, or unbind strip.
  registerDragSource({
    kind: 'graftChip',
    clickLift: false,
    payload: (arg) => {
      const m = this.panelSeat(this.inventory).meta;
      const src = graftSourcesOf(m.allocated, m.choices, PASSIVE_NODES).find(s => s.key === arg);
      const sup = src ? SUPPORTS[src.graft.support] : undefined;
      if (!src || !sup) return null;
      this.liftedGraftKey = null;
      return {
        kind: 'graftChip', arg, label: sup.name,
        ghostHtml: `<span style="color:${esc(sup.color ?? '#b8a2e8')}">✦ ${esc(sup.name)}</span>`,
      };
    },
  });
  // Stored-art inscription buttons retain single-click "Remove -> bag", while
  // press-and-drag lifts them directly onto seated Arts, socket chips, or bag cells.
  registerDragSource({
    kind: 'bagSockGem',
    clickLift: false,
    payload: (arg) => {
      const [uid, bagSocket] = arg.split(':').map(Number);
      const w = this.getWorld(), seat = this.panelSeat(this.inventory);
      const item = this.fastBagItem(seat.meta, uid);
      const payload = item && skillGemPayloadOf(item);
      const gem = item && bagSkillSupport(item, bagSocket);
      if (!payload || !gem || w.swapRefusal(seat, 'unsocket', payload.skillId)) return null;
      return {
        kind: 'bagSockGem', arg, label: gem.def.name,
        data: { uid, bagSocket, grab: { x: 0, y: 0 } },
        ghostHtml: `${skillIconSvg(supportIconFace(gem.def), 18)}<span style="color:${esc(gem.def.color)}">${esc(gem.def.name)} <b>L${gem.level}</b></span>`,
      };
    },
  });
  // Socketed inscription chips lift directly (inner +◈ and ✕ buttons remain
  // ordinary click controls) so players can drag inscriptions between arts,
  // reorder slots, swap onto occupied chips, or pull back into the bag.
  registerDragSource({
    kind: 'sockGem',
    clickLift: true,
    payload: (arg) => {
      const parsed = parseSockArg(arg);
      if (!parsed) return null;
      const w = this.getWorld(), seat = this.panelSeat(this.inventory);
      const inst = seat.meta.knownSkills.get(parsed.skillId) ?? seat.grantedInsts?.get(parsed.skillId);
      const gem = inst?.sockets[parsed.socket];
      if (!inst || !gem) return null;
      if (w.swapRefusal(seat, 'unsocket', parsed.skillId)) return null;
      return {
        kind: 'sockGem', arg, label: gem.def.name,
        data: { skillId: parsed.skillId, socket: parsed.socket, grab: { x: 0, y: 0 } },
        ghostHtml: `${skillIconSvg(supportIconFace(gem.def), 18)}<span style="color:${esc(gem.def.color)}">${esc(gem.def.name)} <b>L${gem.level}</b></span>`,
      };
    },
  });
  registerDropTarget({
    kind: 'gemSlot',
    refused: (p, arg, el) => {
      const target = parseSockArg(arg);
      return !!target && this.refusedInscription(p, el, 'socket', target.skillId, target.socket);
    },
    accepts: (pl, arg) => {
      const target = parseSockArg(arg);
      if (!target) return false;
      return canBindGraftOnArt(pl, target.skillId) || canDropSupportAt(pl, target.skillId, target.socket);
    },
    drop: (pl, arg) => {
      const target = parseSockArg(arg);
      if (!target) return;
      if (pl.kind === 'graftChip') {
        this.liftedGraftKey = null;
        this.getWorld().requestMeta({ t: 'bindGraft', key: pl.arg, skillId: target.skillId });
      } else {
        if (pl.kind === 'gearItem') {
          this.getWorld().requestMeta({ t: 'socket', uid: Number(pl.arg), skillId: target.skillId, socket: target.socket });
        } else if (pl.kind === 'sockGem') {
          const src = parseSockArg(pl.arg);
          if (src) {
            this.getWorld().requestMeta({
              t: 'moveSocket', fromSkillId: src.skillId, fromSocket: src.socket,
              toSkillId: target.skillId, toSocket: target.socket,
            });
          }
        } else if (pl.kind === 'bagSockGem') {
          const [uid, bagSocket] = pl.arg.split(':').map(Number);
          this.getWorld().requestMeta({ t: 'transferBagSupport', uid, bagSocket, skillId: target.skillId, socket: target.socket });
        }
      }
      refresh();
    },
  });
  registerDropTarget({
    kind: 'rackSeat',
    refused: (p, arg, el) => {
      const skill = heroOf().skills[Number(arg)]?.def.id;
      return this.refusedInscription(p, el, 'rack', skill, skill ? wholeArtTargetSocket(skill, p) : -1);
    },
    accepts: (pl, arg) => {
      const targetSlot = Number(arg);
      const carriedArt = resolveCarriedArt(pl);
      if (carriedArt) {
        if (carriedArt.slot >= 0) return carriedArt.slot !== targetSlot;
        const sitter = heroOf().skills[targetSlot];
        return !sitter || (!carriedArt.learned && !!sitter.grantedBy);
      }
      if (payloadSkillGem(pl)) return true; // any bag SKILL tile — the engine gates the rest (knownCopy swaps)
      const seated = heroOf().skills[targetSlot];
      return !!seated && canDropSupportOnArt(pl, seated.def.id);
    },
    drop: (pl, arg) => {
      const targetSlot = Number(arg);
      const carriedArt = resolveCarriedArt(pl);
      if (carriedArt) {
        if (carriedArt.slot >= 0) {
          this.getWorld().requestMeta({ t: 'swapSkillSlots', a: carriedArt.slot, b: targetSlot });
        } else {
          this.getWorld().requestMeta({ t: 'bindSkill', slot: targetSlot, skillId: carriedArt.skillId });
        }
      } else if (payloadSkillGem(pl)) {
        this.requestMemory(this.buildPanel, rackAddress.call(this, targetSlot), { t: 'learn', uid: Number(pl.arg), slot: targetSlot });
      } else {
        const seated = heroOf().skills[targetSlot];
        if (seated) dropSupportOnArt(pl, seated.def.id);
      }
      refresh();
    },
  });
  // The strip under the rack: a seat or learned card dropped here UNLEARNS —
  // and a socketed inscription dropped here unsockets cleanly into the bag.
  registerDropTarget({
    kind: 'rackFree',
    refused: (p, _arg, el) => p.kind === 'sockGem' && this.refusedInscription(p, el, 'cell'),
    accepts: (pl) => {
      const carriedArt = resolveCarriedArt(pl);
      if (carriedArt) return carriedArt.learned;
      if (pl.kind === 'graftChip') {
        return !!this.panelSeat(this.inventory).meta.grafts[pl.arg];
      }
      if (pl.kind === 'sockGem') {
        const src = parseSockArg(pl.arg);
        const seat = this.panelSeat(this.inventory);
        return !!src && !this.getWorld().swapRefusal(seat, 'unsocket', src.skillId);
      }
      if (pl.kind === 'bagSockGem') {
        const [uid, bagSocket] = pl.arg.split(':').map(Number);
        const seat = this.panelSeat(this.inventory);
        const item = this.fastBagItem(seat.meta, uid);
        const payload = item && skillGemPayloadOf(item);
        return !!payload && !!bagSkillSupport(item, bagSocket)
          && !this.getWorld().swapRefusal(seat, 'unsocket', payload.skillId);
      }
      return false;
    },
    drop: (pl) => {
      if (pl.kind === 'graftChip') {
        this.liftedGraftKey = null;
        this.getWorld().requestMeta({ t: 'bindGraft', key: pl.arg, skillId: null });
        refresh();
        return;
      }
      if (pl.kind === 'sockGem') {
        const src = parseSockArg(pl.arg);
        if (src) this.getWorld().requestMeta({ t: 'unsocket', skillId: src.skillId, socket: src.socket });
        refresh();
        return;
      }
      if (pl.kind === 'bagSockGem') {
        const [uid, bagSocket] = pl.arg.split(':').map(Number);
        this.getWorld().requestMeta({ t: 'unsocketBagSkill', uid, socket: bagSocket });
        refresh();
        return;
      }
      const carriedArt = resolveCarriedArt(pl);
      if (carriedArt?.learned) this.requestMemory(this.buildPanel, rackAddress.call(this, heroOf().skills.findIndex(s => s?.def.id === carriedArt.skillId)), { t: 'unlearn', skillId: carriedArt.skillId });
      refresh();
    },
  });
  // UNIFIED ART CARD TARGET: lower detail cards accept another Art (from
  // either the lower section or the top rack) to hot-swap hotbar slots, a
  // bag Art Memory to replace/upgrade in place, or any compatible Inscription
  // / Graft to socket directly onto the Art.
  registerDropTarget({
    kind: 'gemSock',
    refused: (p, id, el) => this.refusedInscription(p, el, 'card', id, wholeArtTargetSocket(id, p)),
    accepts: (pl, skillId) => {
      const carriedArt = resolveCarriedArt(pl);
      if (carriedArt) {
        if (carriedArt.skillId === skillId) return false;
        const hero = heroOf();
        const targetSlot = hero.skills.findIndex(s => s?.def.id === skillId);
        const seat = this.panelSeat(this.inventory);
        const targetInst = seat.meta.knownSkills.get(skillId) ?? seat.grantedInsts?.get(skillId);
        if (!targetInst) return false;
        if (carriedArt.slot >= 0 && targetSlot >= 0) return true;
        if (carriedArt.slot < 0 && targetSlot >= 0) return !!targetInst.grantedBy;
        if (carriedArt.slot >= 0 && targetSlot < 0) return !carriedArt.learned;
        return false;
      }
      const bagSkill = payloadSkillGem(pl);
      if (bagSkill) {
        const targetSlot = heroOf().skills.findIndex(s => s?.def.id === skillId);
        const seat = this.panelSeat(this.inventory);
        const targetInst = seat.meta.knownSkills.get(skillId) ?? seat.grantedInsts?.get(skillId);
        if (!targetInst || targetInst.grantedBy) return false;
        return targetSlot >= 0 || (bagSkill.gem?.kind === 'skill' && bagSkill.gem.skillId === skillId);
      }
      return canDropSupportOnArt(pl, skillId);
    },
    drop: (pl, skillId) => {
      const carriedArt = resolveCarriedArt(pl);
      if (carriedArt) {
        if (carriedArt.skillId !== skillId) {
          const targetSlot = heroOf().skills.findIndex(s => s?.def.id === skillId);
          if (carriedArt.slot >= 0 && targetSlot >= 0) {
            this.getWorld().requestMeta({ t: 'swapSkillSlots', a: carriedArt.slot, b: targetSlot });
          } else if (carriedArt.slot < 0 && targetSlot >= 0) {
            this.getWorld().requestMeta({ t: 'bindSkill', slot: targetSlot, skillId: carriedArt.skillId });
          } else if (carriedArt.slot >= 0 && targetSlot < 0 && !carriedArt.learned) {
            this.getWorld().requestMeta({ t: 'bindSkill', slot: carriedArt.slot, skillId });
          }
        }
        refresh();
        return;
      }
      const bagSkill = payloadSkillGem(pl);
      if (bagSkill) {
        const targetSlot = heroOf().skills.findIndex(s => s?.def.id === skillId);
        this.getWorld().requestMeta(targetSlot >= 0
          ? { t: 'learn', uid: bagSkill.uid, slot: targetSlot }
          : { t: 'learn', uid: bagSkill.uid });
        refresh();
        return;
      }
      dropSupportOnArt(pl, skillId);
      refresh();
    },
  });
  registerDropTarget({
    kind: 'artsEmptyLearn',
    accepts: (pl) => !!payloadSkillGem(pl),
    drop: (pl) => {
      if (payloadSkillGem(pl)) {
        this.getWorld().requestMeta({ t: 'learn', uid: Number(pl.arg) });
        refresh();
      }
    },
  });
  installArtsMaskListeners.call(this);
  document.addEventListener('keydown', e => {
    if (this.inventoryOpen && this.folioDrawn(this.inventory) && !this.choicePopup && !this.armedRebind
      && !this.treeFullWindow && !this.escapeMenuOpen && !this.memoryReveal.isOpen && !this.couchJoinOpen)
      this.invMountedDom?.search.shortcut(e);
  });
}

/** The local seat's GRIMOIRE-capable skill instances (delivery.grimoire),
 *  in learned order — the book's binding slots, one per instance. */
export function grimoireSkills(this: UI): SkillInstance[] {
  const out: SkillInstance[] = [];
  // The grimoire strip lives on the BESTIARY panel — its owner's book.
  for (const inst of this.panelSeat(this.bestiaryMenu).meta.knownSkills.values()) {
    const d = inst.def.delivery;
    if (d.type === 'summon' && d.grimoire) out.push(inst);
  }
  return out;
}

// -------------------------------------------------------------- skill book

/** The LEARNED-SKILLS list — the skill book's body AND the gear tab's
 *  Build flap render this same full-management view (one build, two
 *  vantages; every button works in both). */
function buildArtCardContext(this: UI, seat: Seat) {
  const world = this.getWorld();
  const p = seat.actor;
  const m = seat.meta;
  const graftSources = graftSourcesOf(m.allocated, m.choices, PASSIVE_NODES);
  const wornRows = seat.wornGrafts ?? [];
  const bar = world.seatHero(seat).skills;
  const labels = this.slotLabels();
  const unsocketWhy = world.swapRefusal(seat, 'unsocket');
  const socketWhy = world.swapRefusal(seat, 'socket');
  const barOrder = new Map(bar.flatMap((inst, slot) => inst ? [[inst.def.id, slot] as const] : []));
  const wornBySkill = new Map<string, typeof wornRows>();
  for (const r of wornRows) {
    if (!r.skillId) continue;
    let arr = wornBySkill.get(r.skillId);
    if (!arr) { arr = []; wornBySkill.set(r.skillId, arr); }
    arr.push(r);
  }
  return { world, seat, p, m, graftSources, wornRows, bar, labels, unsocketWhy, socketWhy, barOrder, wornBySkill };
}

function renderSingleArtCardHtml(this: UI, inst: SkillInstance,
    isExpanded: boolean,
    ctx: ReturnType<typeof buildArtCardContext>): string {
  const { world, seat, p, m, graftSources, labels, unsocketWhy, socketWhy, barOrder, wornBySkill } = ctx;
  const chevronDown = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;
  const chevronUp = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>`;
  const def = inst.def;
  const maxLv = skillMaxLevel(def);
  let crew: ReturnType<typeof world.summonCrewSkills> | undefined;
  const getCrew = () => crew ??= this.cachedSummonCrew(world, seat, inst);
  const doorOpen = crewBoardingOpen(inst);
  const boardsCrew = (s: SupportInstance | null): boolean =>
    !!s && crewSkillsServed(s.def, inst, getCrew()) !== null;
  const crewMark = (s: SupportInstance | null): string => !boardsCrew(s) ? ''
    : doorOpen ? ' ⤳' : ' <span style="opacity:0.55">⤳✕</span>';
  const crewTip = (s: SupportInstance | null): string => !boardsCrew(s) ? ''
    : doorOpen
      ? ' — boards the crew: forwarded to the minions’ own arts; its costs bill your cast.'
      : ' — DORMANT: would board the crew, but the door is closed. Inscribe Resonance to open it (no effect, no cost until then).';
  const seatIdx = barOrder.get(def.id) ?? -1;
  const keyPill = seatIdx >= 0
    ? `<span class="arts-key-pill"
        title="${esc(`Seated on ${labels[seatIdx]} — drag this art onto any seat or art to reorder${inst.grantedBy ? '' : ', or into your bag / right-click to unlearn'}`)}">${labels[seatIdx]}</span>`
    : `<span class="arts-key-pill is-unseated"
        title="${esc(inst.grantedBy ? 'Granted art (not on bar) — drag onto an empty seat above to bind' : 'Learned but not on the bar — drag onto a seat to bind, or right-click to unlearn')}">—</span>`;
  const dispName = esc(skillInstanceName(inst));
  const eff = effectiveSkillLevel(inst);
  const toggleBtn = `<button type="button" class="arts-chevron-btn" data-arts-toggle="${def.id}"
    aria-expanded="${isExpanded}" title="${isExpanded ? 'Collapse' : 'Expand'} ${dispName}">${isExpanded ? chevronUp : chevronDown}</button>`;
  const flashCls = this.artsFlashSkillId === def.id ? ' is-flash' : '';

  if (!isExpanded) {
    const miniSockets = inst.sockets.map((s, i) => s
      ? `<span class="gem-chip arts-mini-sup" style="--sup-col:${esc(s.def.color)};border-color:${esc(s.def.color)}"
          data-drag="sockGem:${def.id}:${i}" data-drop="gemSlot:${def.id}:${i}"
          data-tip="socketed-support" data-skill-id="${def.id}" data-socket="${i}" data-crew="${esc(crewTip(s).replace(/^ — /, ''))}">
          ${skillIconSvg(supportIconFace(s.def), 20)}</span>`
      : `<span class="gem-chip empty support-slot arts-mini-empty" data-drop="gemSlot:${def.id}:${i}" aria-label="Empty inscription slot"
          title="${esc(socketWhy ?? 'Inscribe an inscription here by dragging an Inscription Memory onto this art.')}">
          <svg width="11" height="11" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 22 12 12 22 2 12Z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></span>`
    ).join('');
    return `
      <div class="skill-entry arts-card is-collapsed${flashCls}" data-tip="skill" data-skill-id="${def.id}" data-drag="artCard:${def.id}" data-drop="gemSock:${def.id}" style="--art-col:${esc(def.color)}">
        <span class="arts-spine-inlay" aria-hidden="true"></span>
        ${toggleBtn}
        <div class="arts-collapsed-row" data-arts-row-expand="${def.id}">
          ${keyPill}
          <span class="ability-icon-holder arts-art-icon" style="width:26px;height:26px">${skillIconSvg(def, 26)}</span>
          <div class="arts-collapsed-mid">
            <div class="arts-collapsed-line1">
              <div class="name arts-collapsed-name">
                <span class="arts-name-ellipsis">${this.skillTreeLinkHtml(inst, dispName)}</span>
                <span class="arts-name-glider" aria-hidden="true">${dispName}</span>
              </div>
              <span class="arts-lv-inline">Lv ${inst.level}${eff > inst.level ? ` <span style="color:#8ad0ff">(+${eff - inst.level})</span>` : ''}</span>
              ${this.rarityTagHtml(inst)}
            </div>
            <div class="tags">${instanceBaseTags(inst).join(' · ')}</div>
          </div>
          <div class="sockets arts-collapsed-sockets">${miniSockets}</div>
        </div>
      </div>`;
  }

  const sockets = inst.sockets.map((s, i) => s ? `
    <span class="gem-chip arts-sup-capsule" style="--sup-col:${esc(s.def.color)};border-color:${esc(s.def.color)}"
      data-drag="sockGem:${def.id}:${i}" data-drop="gemSlot:${def.id}:${i}"
      data-tip="socketed-support" data-skill-id="${def.id}" data-socket="${i}" data-crew="${esc(crewTip(s).replace(/^ — /, ''))}">
      <span class="arts-sup-icon">${skillIconSvg(supportIconFace(s.def), 21)}</span>
      <span class="arts-sup-label">${esc(s.def.name)}${crewMark(s)}${s.level > 1 ? ` <b>L${s.level}</b>` : ''}</span>
      <span class="arts-sup-actions"><button data-unsocket="${def.id}:${i}" ${unsocketWhy ? `aria-disabled="true" style="opacity:.62;cursor:not-allowed" title="${esc(unsocketWhy)}"` : `title="Remove ${esc(s.def.name)} to bag"`}>✕</button></span>
    </span>` : `<span class="gem-chip empty support-slot arts-sup-empty" data-drop="gemSlot:${def.id}:${i}" aria-label="Empty inscription slot"
      title="${esc(socketWhy ?? 'Inscribe an inscription here by dragging an Inscription Memory onto this art.')}">
      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2 22 12 12 22 2 12Z M12 6.5 17.5 12 12 17.5 6.5 12Z"
          fill="none" stroke="currentColor" stroke-width="1.35"/>
      </svg></span>`).join('');
  const nextThresh = def.thresholds?.find(t => eff < t.level);
  const reached = def.thresholds?.filter(t => eff >= t.level) ?? [];
  let grimoire = '';
  if (def.delivery.type === 'summon' && def.delivery.grimoire) {
    const form = inst.attunedForm ? MONSTERS[inst.attunedForm] : undefined;
    const chip = form
      ? `<span class="gem-chip" style="border-color:#a8d8a0" title="This copy summons ${esc(form.name)} outright, no corpse read. Rebind or release at the Tracker's book.">
          ${this.monsterPortraitHtml(form, false, VIS_CFG.portrait.seats.spectreChip)} ${esc(form.name)}</span>`
      : `<span style="color:#8a8678">unattuned: reads corpses</span>`;
    grimoire = `<div style="margin-top:2px;font-size:10px">
      <span style="color:#a8d8a0">Grimoire:</span> ${chip}
      <span style="color:#6a6478">— binds at the Tracker's book</span></div>`;
  }
  let mimicRow = '';
  if (def.mimic) {
    const sel = p.mimicSel;
    const chips = mimicEntries(p, world.time).map(e => {
      const art = SKILLS[e.sid]; const src = MONSTERS[e.src];
      if (!art || !src) return '';
      return `<button class="gem-chip" data-mimicsel="${esc(e.sid)}"
        style="border-color:${e.sid === sel ? art.color : '#4a4458'}"
        title="${esc(art.name)}, learned from the ${esc(src.name)}. Click to take this form (shift-press the slot cycles).">
        ${this.monsterPortraitHtml(src, false, VIS_CFG.portrait.seats.spectreChip)} ${esc(art.name)}${e.sid === sel ? ' ◈' : ''}</button>`;
    }).join('');
    mimicRow = `<div style="margin-top:2px;font-size:10px">
      <span style="color:#c8a0e8">Repertoire:</span>
      ${chips || `<span style="color:#8a8678">no arts captured: take a studied kind's blow</span>`}
    </div>`;
  }
  let modeRow = empowermentRank(inst) && !hasEmpowermentPassive(def)
    ? `<div style="font-size:10px">${this.empowermentBudgetHtml(inst)}<span style="color:#8a8678"> · banked until this art has a passive slot</span></div>` : '';
  if (def.tree && !world.memorySecondaryRefusal(def.id)) {
    const tree = def.tree;
    const open = inst.level >= tree.level;
    const spent = inst.treeNodes ?? [];
    const budget = treePointBudget(inst).total;
    const free = Math.max(0, budget - spent.length);
    const committed = treeSpentBranch(inst);
    const pip = free > 0
      ? `<span title="${free} tree point${free === 1 ? '' : 's'} waiting" style="color:#ffd700">◉ ${free}</span>`
      : '';
    const firstOpenGlow = world.skillTreeFirstOpenGlow(seat, def.id);
    modeRow = this.skillTreeLinkHtml(inst, `
        <span>Tree:</span>
        ${committed ? `<span style="color:${def.color}">${esc(committed.name)}</span>` : open ? '<span style="color:#8a8678">unchosen</span>' : ''}
        <span style="margin-left:auto;color:#8a8678">${spent.length}/${budget} pt${budget === 1 ? '' : 's'} ${pip}</span>
        ${this.treeLevelBarHtml(inst)}${this.empowermentBudgetHtml(inst)}
      `, `tree-summary${free > 0 ? ' tree-summary-ready' : ''}${firstOpenGlow ? ' tut-glow' : ''}`);
  }
  const wornHere = wornBySkill.get(def.id) ?? [];
  const graftRow = (inst.grafts?.length || wornHere.some(r => r.state !== 'live') || this.liftedGraftKey) ? `
    <div class="grafts" style="margin-top:2px">
      ${(inst.grafts ?? []).map(g => {
        const src = graftSources.find(s => m.grafts[s.key] === def.id && SUPPORTS[s.graft.support] === g.def);
        const worn = src ? undefined : wornHere.find(r => r.state === 'live' && r.def === g.def);
        return `<span class="gem-chip graft-chip ${src && this.liftedGraftKey === src.key ? 'lifted' : ''}"${src ? ` data-graft-lift="${esc(src.key)}" data-drag="graftChip:${esc(src.key)}"` : ''} style="border-color:${g.def.color ?? '#b8a2e8'}"
          title="${esc(g.def.description)} — grafted by ${src ? `${esc(src.name)} (drag onto another art or click to rebind)` : worn ? `your worn gear (Art Slot ${worn.slot + 1})` : 'a passive power'}; no inscription slot spent.">
          ✦ ${esc(g.def.name)} <b>L${g.level}</b>${src ? `<button data-graft-unbind="${esc(src.key)}">✕</button>` : ''}</span>`;
      }).join('')}
      ${wornHere.filter(r => r.state !== 'live').map(r => `<span class="gem-chip graft-chip" style="border-color:#4a4458;opacity:0.62"
        title="${esc(r.def.description)}
Worn inscription (Art Slot ${r.slot + 1}), DORMANT: ${r.state === 'duplicate'
          ? 'this Memory is already inscribed here; the worn copy yields.'
          : 'it does not fit this art; an inscription granting the mechanism would wake it, or seat a fitting art here.'}">
        ✦ ${esc(r.def.name)} <b>L${r.level}</b> — dormant</span>`).join('')}
      ${this.liftedGraftKey ? `<button class="graft-land" data-graft-bind="${def.id}">⊕ graft here</button>` : ''}
    </div>` : '';

  return `
    <div class="skill-entry arts-card is-expanded${flashCls}" data-tip="skill" data-skill-id="${def.id}" data-drag="artCard:${def.id}" data-drop="gemSock:${def.id}" style="--art-col:${esc(def.color)}">
      <span class="arts-spine-inlay" aria-hidden="true"></span>
      ${toggleBtn}
      <div class="arts-expanded-grid">
        <div class="arts-col-main">
          <div class="arts-expanded-head" data-arts-head-collapse="${def.id}">
            ${keyPill}
            <span class="ability-icon-holder arts-art-icon" style="width:36px;height:36px">${skillIconSvg(def, 36)}</span>
            <div class="arts-expanded-meta">
              <div class="name arts-expanded-name">${this.skillTreeLinkHtml(inst, dispName)}</div>
              <div class="arts-expanded-sub">
                <span style="color:#ffd700;font-weight:600">Lv ${inst.level}${eff > inst.level ? ` <span style="color:#8ad0ff">(+${eff - inst.level} → ${eff})</span>` : inst.level >= maxLv ? ' (max)' : ''}</span>
                ${this.rarityTagHtml(inst)}
                ${reached.map(t => `<span style="font-size:9px;padding:1px 5px;border-radius:7px;background:#2a2438;color:#c8a8ff"
                  data-tip="skill-threshold" data-skill-id="${def.id}" data-threshold="${t.level}">${esc(t.label)}</span>`).join('')}
                ${nextThresh ? `<span style="font-size:9px;color:#8a8498"
                  data-tip="skill-threshold" data-skill-id="${def.id}" data-threshold="${nextThresh.level}">Next Lv ${nextThresh.level}: ${esc(nextThresh.label)}</span>` : ''}
                ${replenishingDelivery(inst) ? `<span style="color:#8a8678;font-size:10px">${replenishingDelivery(inst)?.replenish?.toggle ? (inst.replenishmentPaused ? 'Toggle · paused' : 'Toggle · replenishing') : 'Passive · replenishes while seated'}</span>` : ''}
              </div>
              <div class="tags">${instanceBaseTags(inst).join(' · ')}</div>
            </div>
          </div>
          <div class="arts-power-bar">
            <span class="arts-metric">${artHeadlineMetricHtml.call(this, p, inst)}</span>
            <div class="bind-btns">
              ${inst.grantedBy
                ? `<span style="font-size:10px;color:#e8a860" title="Its level is the gear's to give; there is no Memory to unlearn — take the piece off instead.">◆ granted by ${esc(inst.grantedBy)}</span>`
                : this.abilityLevelBtn(`data-levelup="${def.id}"`, inst.level, inst.level >= maxLv)}
            </div>
          </div>
          ${modeRow}
          ${graftRow}
          ${grimoire}
          ${mimicRow}
        </div>
        <div class="arts-col-ins">
          <div class="arts-ins-header">Inscriptions</div>
          <div class="sockets arts-conduit-wrap">
            ${inst.sockets.length > 1 ? '<span class="arts-conduit-line" aria-hidden="true"></span>' : ''}
            ${sockets}
          </div>
        </div>
      </div>
    </div>`;
}

export function learnedListHtml(this: UI): string {
  const seat = this.panelSeat(this.inventory);
  const ctx = buildArtCardContext.call(this, seat);
  const { world, m, graftSources, wornRows, bar, labels, unsocketWhy, socketWhy, barOrder } = ctx;
  // THE GRAFT BANK (data/passiveChoices.ts GraftSpec): every bindable
  // power the tree has granted — bound chips name their carrier, unbound
  // ones lift on click and land on the next skill row clicked. Same
  // requestMeta routing as every other build mutation.
  const bankChips = graftSources.map(s => {
    const sup = SUPPORTS[s.graft.support];
    if (!sup) return '';
    const boundTo = m.grafts[s.key];
    const carrier = boundTo ? m.knownSkills.get(boundTo)?.def : undefined;
    const lifted = this.liftedGraftKey === s.key;
    return `<span class="gem-chip graft-chip ${lifted ? 'lifted' : ''}" data-graft-lift="${esc(s.key)}" data-drag="graftChip:${esc(s.key)}"
      style="border-color:${sup.color ?? '#b8a2e8'}" title="${esc(s.name)}: ${esc(sup.name)} — ${esc(sup.description)}
${carrier ? `Bound to ${esc(carrier.name)}. Drag onto another art or click to rebind.` : 'Unbound. Drag onto an art (or click, then click an art) to graft it on; no inscription slot spent.'}">
      ✦ ${esc(sup.name)}${carrier ? ` → ${esc(carrier.name)}` : ' — unbound'}
      ${boundTo ? `<button data-graft-unbind="${esc(s.key)}">✕</button>` : ''}
    </span>`;
  }).join('');
  // THE WORN LEDGER (engine/world.ts WornGraftRow — recalcSeat's own
  // verdicts, one derivation one spelling): every slot-bound support the
  // seat's gear/passives grant, incl. dormant copies and empty seats, so
  // the whole hand is legible in one place. Read-only chips — the "bind"
  // gesture is the bar itself.
  const wornChips = wornRows.map(r => {
    const live = r.state === 'live';
    const word = live ? 'live on the art seated there'
      : r.state === 'duplicate' ? 'DORMANT: that inscription is already inscribed there; the worn copy yields'
        : r.state === 'unfit' ? 'DORMANT: it does not fit the art seated there (an inscription granting the mechanism would wake it)'
          : `EMPTY SEAT: bind an art to Art Slot ${r.slot + 1} and it rides`;
    return `<span class="gem-chip graft-chip" style="border-color:${live ? (r.def.color ?? '#b8a2e8') : '#4a4458'}${live ? '' : ';opacity:0.62'}"
      title="${esc(r.def.description)}
Worn inscription: your gear grants this to Art Slot ${r.slot + 1}; no inscription slot spent. ${word}.">
      ✦ ${esc(r.def.name)} <b>L${r.level}</b> → Slot ${r.slot + 1}${live ? '' : ' — dormant'}</span>`;
  }).join('');
  // THE GRANTED LEDGER (engine/world.ts GrantedSkillRow — THE LEGEND
  // FABRIC): every skill the seat's gear/passives GRANT, with its level,
  // its source and whether it sits on the bar. A seated grant is a
  // read-only chip (the rack tile carries the skill); an UNSEATED one is
  // a drag source — drop it on an empty rack seat to bind it (the rack
  // triggers remain usable without a bar seat; manual casts need a seat).
  const grantRows = seat.grantedSkills ?? [];
  const grantChips = grantRows.map(r => {
    const beneficiary = seat.meta.knownSkills.get(r.def.id);
    const boosted = !!beneficiary && world.seatHero(seat).skills.includes(beneficiary);
    const seated = r.slot >= 0 || boosted;
    return `<span class="gem-chip graft-chip"${seated ? '' : ` data-drag="rackGrant:${r.def.id}"`}
      style="border-color:${r.def.color}${seated ? '' : ';opacity:0.78;cursor:var(--cursor-point, pointer)'}"
      title="${esc(r.def.description)}
${boosted ? `+${r.level} levels to your equipped art from ${esc(r.source)}; its inscriptions and tree remain yours.` : `Granted by ${esc(r.source)} at Level ${r.level}. Triggers require no bar slot. Drag onto an empty seat for manual use; the granted copy’s inscriptions live on the item.`}">
      ◆ ${esc(r.def.name)} <b>${boosted ? '+' : 'L'}${r.level}</b> ← ${esc(r.source)}${boosted ? ' — equipped art bonus' : seated ? '' : ' — optional art'}</span>`;
  }).join('');
  const graftBank = (graftSources.length || wornRows.length || grantRows.length) ? `
    <div class="graft-bank">
      ${graftSources.length ? `<span style="color:#b8a2e8;font-size:10px">Grafts${this.liftedGraftKey ? ' (click an art to bind)' : ''}:</span>
      ${bankChips}` : ''}
      ${wornRows.length ? `<span style="color:#b8a2e8;font-size:10px">Worn:</span> ${wornChips}` : ''}
      ${grantRows.length ? `<span style="color:#e8a860;font-size:10px">Granted:</span> ${grantChips}` : ''}
    </div>` : '';
  const lessonSkills = world.mireilleGiftLesson() !== null ? world.mireilleLessonSkills() : [];
  const seatTiles = labels.map((label, slot) => {
    const seated = bar[slot] ?? null;
    if (!seated) {
      const teachSeat = lessonSkills.length > 0;
      return `<div data-drop="rackSeat:${slot}" class="arts-rack-empty ${teachSeat ? 'tut-glow' : ''}"
        title="Empty seat ${esc(label)} — drag an art here to bind it">
        <span style="font-size:9px;color:#8a8678">${esc(label)}</span>
        <span style="font-size:12px;color:#3f3950;line-height:1">◇</span>
      </div>`;
    }
    const sd = seated.def;
    const socketPips = seated.sockets.map(s => s
      ? `<i class="rack-pip is-filled" style="--pip-col:${esc(s.def.color)}"></i>`
      : '<i class="rack-pip"></i>').join('');
    const graftPips = (seated.grafts ?? []).map(g =>
      `<i class="rack-pip is-graft" style="--pip-col:${esc(g.def.color ?? '#b8a2e8')}"></i>`).join('');
    const rackPips = (socketPips || graftPips)
      ? `<span class="rack-pips" aria-hidden="true">${socketPips}${graftPips}</span>` : '';
    return `<div data-drag="rackSeat:${slot}" data-drop="rackSeat:${slot}" data-rack-jump="${sd.id}"
      data-tip="skill" data-skill-id="${sd.id}" class="arts-rack-seat"
      style="--unlearn-size:${BUILD_PANEL_CFG.unlearnSize}px;--art-col:${esc(sd.color)}">
      <div class="arts-rack-top">
        <span class="arts-rack-key">${esc(label)}</span>
        ${seated.grantedBy
          ? `<span title="Granted by ${esc(seated.grantedBy)} — take the piece off to unseat it; there is no Memory to unlearn"
              style="font-size:9px;color:#e8a860;padding:0 1px;line-height:1">◆</span>`
          : `<button data-rackunbind="${slot}" class="rack-unlearn" aria-label="Unlearn ${esc(skillInstanceName(seated))}"
            title="Unlearn ${esc(skillInstanceName(seated))}"
            style="--unlearn-size:${BUILD_PANEL_CFG.unlearnSize}px">✕</button>`}
      </div>
      <div class="arts-rack-body">
        <span class="ability-icon-holder arts-rack-icon">${skillIconSvg(sd, 18)}</span>
        <span style="min-width:0;flex:1 1 auto">
          <span class="rack-skill-name">${esc(skillInstanceName(seated))}</span>
          <span class="rack-skill-sub"><span>Lv ${seated.level}</span>${rackPips}</span>
        </span>
      </div>
    </div>`;
  });
  const rackHtml = `<div class="arts-rack-grid">${seatTiles.join('')}</div>`;
  const wielded = [...m.knownSkills.values(), ...(seat.grantedInsts?.values() ?? [])]
    .sort((a, b) => (barOrder.get(a.def.id) ?? bar.length) - (barOrder.get(b.def.id) ?? bar.length));
  const expandedSet = artsExpandedForSeat.call(this, seat, wielded, bar);
  const rows = wielded.map(inst => renderSingleArtCardHtml.call(this, inst, expandedSet.has(inst.def.id), ctx)).join('');
  const storedHtml = storedSupportsHtml(m.items, unsocketWhy);
  return `<div class="build-rack">${rackHtml}</div><div class="build-scroll">${socketWhy
    ? `<div data-socket-readiness data-socket-refusal role="status" style="color:#e4b58b;font-size:11px;line-height:1.5;padding:8px">Inscription changes unavailable: ${esc(socketWhy)}.</div>` : `<div data-socket-readiness role="status" ${this.getSettings().supportReadyHint ? '' : 'hidden'} style="color:#a9bc9d;font-size:11px;line-height:1.5;padding:8px">${esc(swapReadinessText({ reason: null }, !world.clientActionHook, this.getSettings().supportReadyHint))}</div>`}${graftBank}${storedHtml}${rows
    || '<div data-drop="artsEmptyLearn" style="color:#8a8678;font-size:11px;padding:6px 2px">Nothing seated. Drag an Art Memory from your pack onto one of the eight seats above to learn it.</div>'}</div>`;
}

function artsExpandedForSeat(this: UI, seat: Seat, wielded: readonly SkillInstance[], bar: readonly (SkillInstance | null)[]): Set<string> {
  const m = seat.meta;
  let st = this.artsStateByMeta.get(m);
  const ids = wielded.map(i => i.def.id);
  const idSet = new Set(ids);
  const seedDefaults = (expanded: Set<string>): void => {
    if (ids.length <= 3) {
      for (const id of ids) expanded.add(id);
    } else {
      for (const slot of [0, 1]) {
        const s = bar[slot];
        if (s) expanded.add(s.def.id);
      }
      for (const id of ids) {
        if (expanded.size >= 2) break;
        expanded.add(id);
      }
    }
  };
  if (!st) {
    const expanded = new Set<string>();
    seedDefaults(expanded);
    st = { expanded, seen: new Set(ids) };
    this.artsStateByMeta.set(m, st);
    return st.expanded;
  }
  const prevSeenCount = st.seen.size;
  if (st.selected && !idSet.has(st.selected)) delete st.selected;
  for (const id of [...st.expanded]) if (!idSet.has(id)) st.expanded.delete(id);
  for (const id of [...st.seen]) if (!idSet.has(id)) st.seen.delete(id);
  const newlyAdded = ids.filter(id => !st!.seen.has(id));
  for (const id of newlyAdded) st.seen.add(id);
  if (newlyAdded.length === 1 && prevSeenCount > 0) {
    st.expanded.add(newlyAdded[0]);
  } else if (newlyAdded.length > 1 && st.expanded.size === 0) {
    seedDefaults(st.expanded);
  }
  return st.expanded;
}

function artHeadlineMetricHtml(this: UI, hero: Actor, inst: SkillInstance): string {
  const preview = previewSkill(hero, inst);
  const eff = effectiveSkillLevel(inst);
  const cached = this.artHeadlineMemo.get(preview);
  if (cached && cached.lvl === eff) return cached.html;
  let html: string;
  if (preview.estimatedHitDps !== undefined) {
    html = `Est. hit DPS <strong>≈ ${esc(formatPreviewMetric(preview.estimatedHitDps))}</strong>`;
  } else {
    const rows = preview.rows;
    const priority = ['minionCap', 'guardArtAbsorb', 'guardArtCapacity', 'guardSurge_protection', 'absorb', 'invocation_release', 'replenish', 'trigger'];
    const feature = priority.map(k => rows.find(r => r.key === k)).find(Boolean)
      ?? rows.find(r => r.key.startsWith('buff_'))
      ?? rows.find(r => r.key === 'damage');
    if (feature && !/\d+\s*mana\b|\d+(?:\.\d+)?s\s*cd\b/i.test(feature.value)) {
      html = `${esc(feature.label)} <strong>${esc(feature.value)}</strong>`;
    } else {
      html = `Effective level <strong>Lv ${eff}</strong>`;
    }
  }
  this.artHeadlineMemo.set(preview, { lvl: eff, html });
  return html;
}

function toggleArtCard(this: UI, skillId: string): void {
  const seat = this.panelSeat(this.inventory);
  const m = seat.meta;
  const st = this.artsStateByMeta.get(m);
  if (!st) return;
  const scrollEl = this.buildPanel.querySelector<HTMLElement>('.build-scroll');
  const cardBefore = this.buildPanel.querySelector<HTMLElement>(`.arts-card[data-skill-id="${CSS.escape(skillId)}"]`);
  const needScrollPin = !!scrollEl && scrollEl.scrollTop > 0;
  const offsetBefore = needScrollPin && cardBefore
    ? cardBefore.getBoundingClientRect().top - scrollEl!.getBoundingClientRect().top
    : null;
  const nextExpanded = !st.expanded.has(skillId);
  if (nextExpanded) st.expanded.add(skillId);
  else st.expanded.delete(skillId);

  const inst = m.knownSkills.get(skillId) ?? seat.grantedInsts?.get(skillId);
  if (inst && cardBefore && cardBefore.isConnected && this.skillsOpen && this.folioDrawn(this.buildPanel)) {
    const cardHtml = renderSingleArtCardHtml.call(this, inst, nextExpanded, buildArtCardContext.call(this, seat));
    const tmp = document.createElement('div');
    const marker = document.createComment('');
    cardBefore.before(marker);
    tmp.appendChild(cardBefore);
    replaceAbilityPanelHtml(tmp, cardHtml);
    const newCard = tmp.firstElementChild as HTMLElement | null;
    if (newCard) {
      marker.replaceWith(newCard);
      this.panelHtml.delete(this.buildPanel);
      this.panelHtmlRev++;
      decorateArtCard(newCard, inst.def.name);
      this.paintSelectedArt(seat, true);
      this.artsEngraving.restoreLive();
      this.wireLearnedList(newCard, () => this.refreshInventory());
      this.paintPortraitsIn(newCard);
      this.syncArtsSupportMask();
      dndRefreshHover();
      if (scrollEl && offsetBefore !== null && scrollEl.isConnected) {
        const offsetAfter = newCard.getBoundingClientRect().top - scrollEl.getBoundingClientRect().top;
        if (Math.abs(offsetAfter - offsetBefore) > 0.5) {
          scrollEl.scrollTop += (offsetAfter - offsetBefore) / elementCssScale(scrollEl);
        }
      }
      if (!nextExpanded) this.scheduleArtsMarqueeSync();
      return;
    }
    marker.remove();
  }

  this.refreshInventory();
  if (offsetBefore !== null) {
    const nextScroll = this.buildPanel.querySelector<HTMLElement>('.build-scroll');
    const cardAfter = this.buildPanel.querySelector<HTMLElement>(`.arts-card[data-skill-id="${CSS.escape(skillId)}"]`);
    if (nextScroll && cardAfter) {
      const offsetAfter = cardAfter.getBoundingClientRect().top - nextScroll.getBoundingClientRect().top;
      nextScroll.scrollTop += (offsetAfter - offsetBefore) / elementCssScale(nextScroll);
    }
  }
}

export function syncArtsMarquees(this: UI, container: HTMLElement): void {
  const slots = container.querySelectorAll<HTMLElement>('.arts-collapsed-name');
  if (!slots.length) return;
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    for (const slot of slots) {
      if (slot.classList.contains('is-gliding')) {
        slot.classList.remove('is-gliding');
        slot.style.removeProperty('--marquee-shift');
        slot.style.removeProperty('--marquee-dur');
      }
    }
    return;
  }
  // Strict read pass first so setting custom properties / classes never interleaves forced reflows.
  const updates: { slot: HTMLElement; over: number }[] = [];
  for (const slot of slots) {
    const glider = slot.querySelector<HTMLElement>('.arts-name-glider');
    updates.push({ slot, over: glider ? glider.scrollWidth - slot.clientWidth : 0 });
  }
  for (let i = 0; i < updates.length; i++) {
    const { slot, over } = updates[i];
    if (over > 2) {
      const shift = `-${Math.ceil(over + 8)}px`;
      const dur = `${Math.max(4.5, Math.ceil(over + 8) / 24 + 2.4).toFixed(2)}s`;
      if (slot.style.getPropertyValue('--marquee-shift') !== shift) slot.style.setProperty('--marquee-shift', shift);
      if (slot.style.getPropertyValue('--marquee-dur') !== dur) slot.style.setProperty('--marquee-dur', dur);
      slot.classList.add('is-gliding');
    } else if (slot.classList.contains('is-gliding')) {
      slot.classList.remove('is-gliding');
      slot.style.removeProperty('--marquee-shift');
      slot.style.removeProperty('--marquee-dur');
    }
  }
}

export function syncArtsSupportMask(this: UI): void {
  const panel = this.buildPanel;
  if (!this.skillsOpen || panel.classList.contains('hidden')) {
    this.appliedArtsMaskKey = '';
    if (panel.hasAttribute('data-sup-mask') || panel.hasAttribute('data-art-carry')) {
      panel.removeAttribute('data-sup-mask');
      panel.removeAttribute('data-art-carry');
      for (const el of panel.querySelectorAll<HTMLElement>('.is-art-src, .is-sup-masked, .is-sup-fit, .is-sup-fit-slot')) {
        el.classList.remove('is-art-src', 'is-sup-masked', 'is-sup-fit', 'is-sup-fit-slot');
        el.style.removeProperty('--sup-mask-col');
      }
    }
    return;
  }
  const w = this.getWorld();
  const seat = this.panelSeat(this.inventory);
  const m = seat.meta;
  const carried = dndCarried();
  let isArtCarry = false;
  let carriedArtId = '';
  if (carried) {
    if (carried.kind === 'rackSeat') {
      isArtCarry = true;
      carriedArtId = w.seatHero(seat).skills[Number(carried.arg)]?.def.id ?? '';
    } else if (carried.kind === 'artCard' || carried.kind === 'rackGrant') {
      isArtCarry = true;
      carriedArtId = carried.arg;
    } else if (carried.kind === 'gearItem') {
      const item = this.fastBagItem(m, Number(carried.arg));
      if (item?.gem?.kind === 'skill') isArtCarry = true;
    }
  }

  let testFit: ((inst: SkillInstance) => boolean) | null = null;
  let cachedFitsById: Map<string, boolean> | null = null;
  let fitSourceKey = 'none';
  let maskColor = '';

  if (carried) {
    if (carried.kind === 'gearItem') {
      const item = this.fastBagItem(m, Number(carried.arg));
      const sup = item?.gem?.kind === 'support' ? SUPPORTS[item.gem.supportId] : undefined;
      if (item && sup) {
        maskColor = sup.color;
        const hit = getBagSupportArtFits.call(this, w, seat, item);
        if (hit) {
          cachedFitsById = hit.fitsById;
          fitSourceKey = `bagSup:${hit.cutKey}`;
        }
      }
    } else if (carried.kind === 'sockGem') {
      const idx = carried.arg.lastIndexOf(':');
      const fromSkill = idx > 0 ? carried.arg.slice(0, idx) : '';
      const fromSock = idx > 0 ? Number(carried.arg.slice(idx + 1)) : -1;
      const srcInst = m.knownSkills.get(fromSkill) ?? seat.grantedInsts?.get(fromSkill);
      const gem = srcInst?.sockets[fromSock];
      if (gem) {
        maskColor = gem.def.color;
        fitSourceKey = `sockGem:${carried.arg}`;
        testFit = inst => fromSkill === inst.def.id
          || inst.sockets.some((_, sIdx) => w.canMoveSocketSupport(fromSkill, fromSock, inst.def.id, sIdx, seat));
      }
    } else if (carried.kind === 'bagSockGem') {
      const [uid, bagSock] = carried.arg.split(':').map(Number);
      const item = this.fastBagItem(m, uid);
      const gem = item && bagSkillSupport(item, bagSock);
      if (gem) {
        maskColor = gem.def.color;
        fitSourceKey = `bagSockGem:${carried.arg}:${this.supportCutKey(gem.def, gem.rolled)}`;
        testFit = inst => inst.sockets.some((_, sIdx) => w.canTransferBagSupport(uid, bagSock, inst.def.id, sIdx, seat));
      }
    } else if (carried.kind === 'graftChip') {
      const src = graftSourcesOf(m.allocated, m.choices, PASSIVE_NODES).find(s => s.key === carried.arg);
      const sup = src ? SUPPORTS[src.graft.support] : undefined;
      if (sup) {
        maskColor = sup.color ?? '#b8a2e8';
        fitSourceKey = `graft:${carried.arg}:${m.grafts[carried.arg] ?? ''}`;
        testFit = inst => m.knownSkills.has(inst.def.id) && m.grafts[carried.arg] !== inst.def.id;
      }
    }
  } else if (this.hoveredBagSupportUid !== null) {
    const item = this.fastBagItem(m, this.hoveredBagSupportUid);
    const sup = item?.gem?.kind === 'support' ? SUPPORTS[item.gem.supportId] : undefined;
    if (item && sup) {
      maskColor = sup.color;
      const hit = getBagSupportArtFits.call(this, w, seat, item);
      if (hit) {
        cachedFitsById = hit.fitsById;
        fitSourceKey = `bagSup:${hit.cutKey}`;
      }
    }
  }

  const cacheStamp = (cachedFitsById || testFit) ? getArtsSupportCache.call(this, w, seat).stamp : '';
  const nextAppliedKey = `${this.panelHtmlRev}|${isArtCarry ? 1 : 0}:${carriedArtId}|${fitSourceKey}|${maskColor}|${cacheStamp}`;
  if (this.appliedArtsMaskKey === nextAppliedKey) return;
  this.appliedArtsMaskKey = nextAppliedKey;

  const hadArtCarry = panel.hasAttribute('data-art-carry');
  if (isArtCarry !== hadArtCarry) panel.toggleAttribute('data-art-carry', isArtCarry);
  if (isArtCarry || hadArtCarry) {
    for (const el of panel.querySelectorAll<HTMLElement>('.arts-rack-seat[data-skill-id], .arts-card[data-skill-id]')) {
      el.classList.toggle('is-art-src', !!carriedArtId && el.dataset.skillId === carriedArtId);
    }
  }

  if (!cachedFitsById && !testFit) {
    if (!panel.hasAttribute('data-sup-mask')) return;
    panel.removeAttribute('data-sup-mask');
    for (const el of panel.querySelectorAll<HTMLElement>('.is-sup-masked, .is-sup-fit, .is-sup-fit-slot')) {
      el.classList.remove('is-sup-masked', 'is-sup-fit', 'is-sup-fit-slot');
      el.style.removeProperty('--sup-mask-col');
    }
    return;
  }

  if (!panel.hasAttribute('data-sup-mask')) panel.setAttribute('data-sup-mask', '1');
  let fitsById = cachedFitsById;
  if (!fitsById) {
    fitsById = new Map<string, boolean>();
    for (const inst of m.knownSkills.values()) fitsById.set(inst.def.id, testFit!(inst));
    if (seat.grantedInsts) {
      for (const inst of seat.grantedInsts.values()) fitsById.set(inst.def.id, testFit!(inst));
    }
  }
  for (const el of panel.querySelectorAll<HTMLElement>('.arts-rack-empty')) {
    el.classList.add('is-sup-masked');
  }
  for (const el of panel.querySelectorAll<HTMLElement>('.arts-rack-seat[data-skill-id], .arts-card[data-skill-id]')) {
    const fits = !!fitsById.get(el.dataset.skillId!);
    el.classList.toggle('is-sup-fit', fits);
    el.classList.toggle('is-sup-masked', !fits);
    if (el.classList.contains('arts-card')) {
      if (fits) el.style.setProperty('--sup-mask-col', maskColor);
      else el.style.removeProperty('--sup-mask-col');
      for (const slotEl of el.querySelectorAll<HTMLElement>('.arts-sup-empty')) {
        slotEl.classList.toggle('is-sup-fit-slot', fits);
        if (fits) slotEl.style.setProperty('--sup-mask-col', maskColor);
        else slotEl.style.removeProperty('--sup-mask-col');
      }
    }
  }
}

// More than one Art can be expanded. Only the last one chosen by this
// seat keeps its light, on both the rack and the complete entry.
export function paintSelectedArt(this: UI, seat: Seat, replaced = false): void {
  const id = this.artsStateByMeta.get(seat.meta)?.selected;
  // Two co-op seats can have identical cached markup but different choices.
  if (!replaced && id === this.paintedArtId) return;
  this.paintedArtId = id;
  for (const el of this.buildPanel.querySelectorAll<HTMLElement>('.arts-card, .arts-rack-seat')) {
    el.classList.toggle('is-art-selected', !!id && el.dataset.skillId === id);
  }
}

function installArtsMaskListeners(this: UI): void {
  // Capture before a chevron or rack jump replaces its own target.
  this.buildPanel.addEventListener('click', e => {
    if (dndCarried() || !(e.target instanceof Element) || e.target.closest('[data-rackunbind]')) return;
    const id = e.target.closest<HTMLElement>('.arts-card, .arts-rack-seat')?.dataset.skillId;
    if (!id) return;
    const seat = this.panelSeat(this.inventory);
    const state = this.artsStateByMeta.get(seat.meta);
    if (!state || state.selected === id) return;
    state.selected = id;
    this.paintSelectedArt(seat);
  }, true);
  document.addEventListener('dndstart', () => this.syncArtsSupportMask());
  document.addEventListener('dndend', () => this.syncArtsSupportMask());
  this.inventory.addEventListener('mouseover', (e) => {
    if (dndCarried()) return;
    const tile = (e.target as Element | null)?.closest<HTMLElement>('.bag-item-tile[data-item-uid]');
    const uid = tile ? Number(tile.dataset.itemUid) : null;
    if (uid === this.lastHoveredBagTileUid) return;
    this.lastHoveredBagTileUid = uid;
    const m = this.panelSeat(this.inventory).meta;
    const item = uid !== null ? this.fastBagItem(m, uid) : undefined;
    const next = item?.gem?.kind === 'support' ? item.uid : null;
    if (next !== this.hoveredBagSupportUid) {
      this.hoveredBagSupportUid = next;
      this.syncArtsSupportMask();
    }
  });
  this.inventory.addEventListener('mouseleave', () => {
    this.lastHoveredBagTileUid = null;
    if (this.hoveredBagSupportUid !== null) {
      this.hoveredBagSupportUid = null;
      this.syncArtsSupportMask();
    }
  });
  window.addEventListener('resize', this.scheduleArtsMarqueeSync);
  if (typeof ResizeObserver === 'function') {
    this.artsResizeObserver = new ResizeObserver(this.scheduleArtsMarqueeSync);
    this.artsResizeObserver.observe(this.buildPanel);
  }
}

/** Wire the learned-list buttons in whichever container rendered it. */
export function wireLearnedList(this: UI, container: HTMLElement, refresh: () => void): void {
  const world = this.getWorld();
  const q = <T extends HTMLElement>(sel: string): T[] => {
    const out = [...container.querySelectorAll<T>(sel)];
    if (container.matches(sel)) out.unshift(container as unknown as T);
    return out;
  };
  // Top-rack explicit ✕ unlearn button:
  q<HTMLButtonElement>('button[data-rackunbind]').forEach(btn => btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const hero = this.getWorld().seatHero(this.panelSeat(this.inventory));
    const inst = hero.skills[Number(btn.dataset.rackunbind)];
    if (inst) this.requestMemory(this.buildPanel, rackAddress.call(this, Number(btn.dataset.rackunbind)),
      { t: 'unlearn', skillId: inst.def.id }, refresh);
  }));
  // Top-rack left-click -> navigate to & expand that Art card; right-click -> unlearn!
  q<HTMLElement>('.arts-rack-seat[data-rack-jump]').forEach(seatEl => {
    seatEl.addEventListener('click', (e) => {
      if (dndCarried() || (e.target as Element | null)?.closest('button')) return;
      const skillId = seatEl.dataset.rackJump!;
      const seat = this.panelSeat(this.inventory);
      const st = this.artsStateByMeta.get(seat.meta);
      if (st) st.expanded.add(skillId);
      this.artsFlashSkillId = skillId;
      refresh();
      const card = container.querySelector<HTMLElement>(`.arts-card[data-skill-id="${CSS.escape(skillId)}"]`);
      card?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      setTimeout(() => {
        if (this.artsFlashSkillId === skillId) {
          this.artsFlashSkillId = null;
          container.querySelector(`.arts-card[data-skill-id="${CSS.escape(skillId)}"]`)?.classList.remove('is-flash');
        }
      }, 680);
    });
    seatEl.addEventListener('contextmenu', (e) => {
      if (dndCarried()) return;
      const skillId = seatEl.dataset.rackJump!;
      const seat = this.panelSeat(this.inventory);
      const selector = `[data-rack-jump="${CSS.escape(skillId)}"]`;
      if (!seat.meta.knownSkills.has(skillId)) {
        if (seat.grantedInsts?.has(skillId)) {
          e.preventDefault();
          hideTooltip();
          memoryAnswer.call(this, this.buildPanel, selector, { kind: 'granted' });
        }
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      hideTooltip();
      this.requestMemory(this.buildPanel, selector, { t: 'unlearn', skillId }, refresh);
    });
  });
  // Lower Art card right-click -> unlearn back to inventory (identical to top rack),
  // while keeping sockets, conduit wells, grafts, and utility buttons protected.
  q<HTMLElement>('.arts-card[data-skill-id]').forEach(card => card.addEventListener('contextmenu', (e) => {
    if (dndCarried()) return;
    const target = e.target as Element | null;
    if (target?.closest('[data-tip="socketed-support"], .support-slot, .arts-col-ins, .arts-collapsed-sockets, .graft-chip, button:not(.skill-tree-link), .tree-summary')) {
      e.preventDefault();
      return;
    }
    const skillId = card.dataset.skillId!;
    const seat = this.panelSeat(this.inventory);
    if (!seat.meta.knownSkills.has(skillId) && !seat.grantedInsts?.has(skillId)) return;
    e.preventDefault();
    hideTooltip();
    world.requestMeta({ t: 'unlearn', skillId });
    refresh();
  }));
  // Inscribed inscription right-click (collapsed medallion OR expanded capsule) -> unsocket to bag:
  q<HTMLElement>('[data-tip="socketed-support"]').forEach(chip => chip.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (dndCarried()) return;
    const skillId = chip.dataset.skillId;
    const socket = Number(chip.dataset.socket);
    if (!skillId || !Number.isInteger(socket) || socket < 0) return;
    hideTooltip();
    world.requestMeta({ t: 'unsocket', skillId, socket });
    refresh();
  }));
  // Passive/worn graft chips right-click -> unbind movable graft (never unlearn parent Art):
  q<HTMLElement>('.graft-chip').forEach(chip => chip.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (dndCarried()) return;
    const key = chip.dataset.graftLift;
    if (!key) return;
    const seat = this.panelSeat(this.inventory);
    if (!seat.meta.grafts[key]) return;
    hideTooltip();
    if (this.liftedGraftKey === key) this.liftedGraftKey = null;
    world.requestMeta({ t: 'bindGraft', key, skillId: null });
    refresh();
  }));
  // Pinned card collapse/expand chevron [⌄]/[⌃] (preserves exact viewing position):
  q<HTMLButtonElement>('button[data-arts-toggle]').forEach(btn => btn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleArtCard.call(this, btn.dataset.artsToggle!);
  }));
  // Clicking a collapsed card row (outside inner buttons/sockets) expands it cleanly:
  q<HTMLElement>('[data-arts-row-expand]').forEach(row => row.addEventListener('click', (e) => {
    if (dndCarried()) return;
    const inner = (e.target as Element | null)?.closest('button, [data-tip="socketed-support"], .support-slot');
    if (inner && row.contains(inner)) return;
    toggleArtCard.call(this, row.dataset.artsRowExpand!);
  }));
  // Symmetric quick-click on an expanded card's header (outside tree-link/threshold chips) collapses it:
  q<HTMLElement>('[data-arts-head-collapse]').forEach(head => head.addEventListener('click', (e) => {
    if (dndCarried()) return;
    const inner = (e.target as Element | null)?.closest('button, [data-tip="skill-threshold"]');
    if (inner && head.contains(inner)) return;
    toggleArtCard.call(this, head.dataset.artsHeadCollapse!);
  }));
  // Mimic repertoire chips: pick the form this press wears.
  q<HTMLButtonElement>('button[data-mimicsel]').forEach(btn => btn.addEventListener('click', () => {
    world.requestMeta({ t: 'mimicSelect', sid: btn.dataset.mimicsel! });
    refresh();
  }));
  // Skill-mode tree chips: spend/replace the pick (host-authoritative
  // via the pickTreeNode intent — the engine gate speaks the refusals).
  q<HTMLButtonElement>('button[data-modepick]').forEach(btn => btn.addEventListener('click', () => {
    const [skillId, nodeId] = btn.dataset.modepick!.split(':');
    const seat = this.panelSeat(container), prior = world.lastOath?.get(seat);
    const current = seat.meta.knownSkills.get(skillId);
    const block = current && world.treePickBlock(seat, current, nodeId);
    if (block && current && treeSpentCount(current.treeNodes, nodeId) < treeInstanceNodeRanks(current, nodeId)) {
      this.branchMotion.show(container, () => btn, current, nodeId, block,
        () => this.getWorld() === world && this.panelSeat(container) === seat && this.folioDrawn(container));
      return;
    }
    this.branchMotion.stop();
    const contact = btn.getBoundingClientRect();
    world.requestMeta({ t: 'pickTreeNode', skillId, nodeId });
    refresh();
    const cue = world.lastOath?.get(seat);
    if (cue?.kind === 'tree' && cue !== prior) this.oathMotion.show(cue, container, contact,
      () => this.getWorld() === world && world.lastOath.get(seat) === cue && this.folioDrawn(container));
  }));
  const owner = this.panelSeat(this.inventory);
  q<HTMLButtonElement>('button[data-levelup]').forEach(btn => {
    const skillId = btn.dataset.levelup!, id = CSS.escape(skillId);
    const selector = `.arts-card[data-skill-id="${id}"] .arts-power-bar .bind-btns`;
    this.bindMemoryLimit(this.buildPanel, btn, selector, () => {
      const inst = owner.meta.knownSkills.get(skillId);
      if (!inst) return;
      if (inst.level >= skillMaxLevel(inst.def)) return { kind: 'max' };
      return this.shortMemoryCost(owner, skillLevelAbilityCost(inst.level + 1));
    });
    btn.addEventListener('click', () => this.requestMemory(this.buildPanel, selector, { t: 'levelSkill', skillId }, refresh));
  });
  // Tree surfaces follow the Skills page's owner. Native buttons also keep
  // keyboard activation and data-drag-pass press-drag passthrough.
  q<HTMLButtonElement>('button[data-treeopen]').forEach(btn => btn.addEventListener('click', () => {
    const seatId = this.panelSeatIds.get(container) ?? this.panelSeatIds.get(this.buildPanel) ?? this.panelSeatIds.get(this.inventory);
    this.openSkillTree(btn.dataset.treeopen!, seatId);
  }));
  // Re-read at contact. A new attacker or a full pack can invalidate an
  // already-open card. No rejected click queues a change on another seat.
  q<HTMLButtonElement>('button[data-unsocket],button[data-unsocket-bag]').forEach(btn => btn.addEventListener('click', () => {
    const seat = this.panelSeat(this.inventory);
    const stored = btn.dataset.unsocketBag !== undefined;
    const [id, index] = (btn.dataset.unsocketBag ?? btn.dataset.unsocket!).split(':');
    const socket = Number(index);
    const gate = world.swapReadiness(seat, 'unsocket', stored ? undefined : id);
    const reason = gate.reason ? (gate.remaining !== undefined ? 'hot' : 'foe')
      : freeCellCount(seat.meta.items) < 1 ? 'full' : undefined;
    if (reason) {
      // Refresh a stale field warning before anchoring. Otherwise the
      // next readiness refresh replaces the pressed control mid-recoil.
      const attr = stored ? 'data-unsocket-bag' : 'data-unsocket';
      const selector = `button[${attr}="${CSS.escape(id + ':' + index)}"]`;
      if (gate.reason && !btn.hasAttribute('aria-disabled')) refresh();
      const target = this.buildPanel.querySelector<HTMLButtonElement>(selector);
      if (target) this.inscriptionMotion.show(this.buildPanel, target, reason, () =>
        this.getWorld() === world && target.isConnected && this.folioDrawn(this.buildPanel) && this.panelSeat(this.inventory) === seat);
      return;
    }
    this.inscriptionMotion.stop();
    if (stored) hideTooltip();
    if (stored) world.requestMeta({ t: 'unsocketBagSkill', uid: Number(id), socket });
    else world.requestMeta({ t: 'unsocket', skillId: id, socket });
    refresh();
  }));
  q<HTMLButtonElement>('button[data-unsocket-bag]').forEach(btn => btn.addEventListener('contextmenu', e => {
    e.preventDefault();
    e.stopPropagation();
    if (!dndCarried()) btn.click();
  }));
  q<HTMLElement>('[data-graft-lift]').forEach(chip => chip.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('[data-graft-unbind]')) return;
    const key = chip.dataset.graftLift!;
    this.liftedGraftKey = this.liftedGraftKey === key ? null : key;
    refresh();
  }));
  q<HTMLButtonElement>('button[data-graft-bind]').forEach(btn => btn.addEventListener('click', () => {
    if (!this.liftedGraftKey) return;
    world.requestMeta({ t: 'bindGraft', key: this.liftedGraftKey, skillId: btn.dataset.graftBind! });
    this.liftedGraftKey = null;
    refresh();
  }));
  q<HTMLButtonElement>('button[data-graft-unbind]').forEach(btn => btn.addEventListener('click', (e) => {
    e.stopPropagation();
    world.requestMeta({ t: 'bindGraft', key: btn.dataset.graftUnbind!, skillId: null });
    this.liftedGraftKey = null;
    refresh();
  }));
}
