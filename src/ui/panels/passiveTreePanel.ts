import { passiveTreeArtAnchor, passiveTreeArtSvg } from '../passiveTreeArt';
import { passiveTreeEdge } from '../passiveTreeEdges';
import { passiveTreeRoutes, passiveTreeRouteArt, passiveRouteKey, invalidatePassiveRouteHighlights, refreshPassiveRouteHighlightOverlay, seedPassiveRouteHighlights } from '../passiveTreeRoutes';
import { TreeViewportStage, type ViewBoxRect } from '../treeViewportStage';
import { passiveTreeNodeRadius } from '../../data/passiveTreePresentation';
import { PASSIVE_TREE_ROUTE_CFG, PASSIVE_TREE_VIEW_CFG } from '../../data/passiveTreeLayoutConfig';
import { passiveNodeArt } from '../passiveNodeArt';
import { resolvePassiveNodeVisual } from '../passiveNodeConfig';
import { VOCATION_LAYOUT_CFG } from '../../data/vocationLayouts';
import { decorateInventoryPanel } from '../interfaceStyle';
import { clamp } from '../../core/math';
import { DEV } from '../../config';
import { ATTRIBUTES, type AttributeId } from '../../engine/stats';
import type { InventoryPageRequest } from '../inventoryPages';
import { modTriggerReferences } from '../../engine/procReference';
import { clearInspection, inspectionLink } from '../inspectableTooltips';
import { linkedDescription, mechanicProse, supportDescription, tooltipLinks } from '../mechanicReference';
import { inspectionEnabled, syncInspectHost } from '../inspectionMode';
import { modifierTopics, statRuleTopics, supportReferenceKey } from '../../meta/mechanics';
import { PASSIVE_NODE_DETAILS, type PassiveDetailRow } from '../../data/passiveDetails';
import { GOLEM_INVOCATIONS, PACK_CONDUCT_STANCES, formatGolemInvocationLine, formatPackConductLine, formatStanceDanceLine, golemInvocationScale } from '../../engine/passiveBoonSpec';
import { FONT_CFG } from '../../data/essences';
import { FOLIO_SHELVED_CLASS } from '../folio';
import { uiPressHeld } from '../uiPressGuard';
import { classStartNode, PASSIVE_ADJACENCY, PASSIVE_NODES, STAR_CENTER, vocationGateNodeId, vocationGateOpen, type PassiveNode } from '../../data/passives';
import { canRotateStarRing, remapCrossSeamEdge, rotatedPassiveAdjacency, starNodeRing, starSocketRings, sanitizeRingRotations, type StarRingBand, type StarRingRotations } from '../../data/passiveRingRotation';
import { AstrolabeLayers, PassiveAstrolabe, astrolabeControls, astrolabeTracks, ringInView, updateAstrolabeControls, type AstrolabeMountSlice } from '../passiveAstrolabe';
import { nearestTreeTarget, seedTreeProximityCircles, invalidateTreeProximity } from '../treeProximity';
import { CHOICE_GROUPS, PASSIVE_CHOICE_CFG, choiceDealClaimant, choiceDealSpent, choiceGroupOf, choiceLockReason, choiceNodeLocked, choiceOptionOf, choicePickLimit, choiceSearchText, chosenOf, nodeChoiceOpen } from '../../data/passiveChoices';
import { passiveRefund, refundablePassiveIds } from '../../engine/passiveRefund';
import { MAIN_REALM, PASSIVE_REALMS, openRealms, realmIdOf, realmOf, realmOpen } from '../../data/passiveRealms';
import { SUPPORTS } from '../../data/supports';
import { VOCATIONS, vocationRootId } from '../../data/vocations';
import type { Seat, World } from '../../engine/world';
import { keyDisplay } from '../../meta/settings';
import { esc } from '../dom';
import { bindTooltips, hideTooltip, TIP_ANCHOR_CLASS, type TooltipContent } from '../tooltip';
import { formatModLine } from '../../engine/items';
import { attachPanZoom, clampZoom, PANZOOM_DEFAULTS } from '../panzoom';
import { TREE_REACH_PX, type PassiveRouteView } from './sharedFormatters';
import type { UI } from '../panels';

export function refreshPassiveTreeLive(this: UI): void {
  if (!this.treeOpen) return;
  if (uiPressHeld(this.passiveTree)) return;
  const w = this.getWorld(), seat = this.panelSeat(this.passiveTree);
  const service = this.treeRealm === MAIN_REALM && !DEV.passiveTreeEditor && w.starAstrolabeUnlocked(seat)
    ? w.starAstrolabeRefusal(seat) ?? '' : null;
  if (service !== this.astrolabeService || this.passiveTreeArtStamp !== JSON.stringify(getPassiveTreeArtContext.call(this))) {
    this.refreshTree();
  }
}

// ------------------------------------------------------------ passive tree

export function toggleTree(this: UI, seatId?: string, mode: InventoryPageRequest = 'toggle'): boolean {
  const seat = this.couchSeatFor(seatId);
  if (this.inventoryPages.isIndependent('passives', seat.id)) {
    if (mode === 'show') return true;
    this.closeTree();
    return false;
  }
  if (this.pageSealed('passives', seat)) return false;
  const front = this.inventoryPages.isOpen('passives') && this.panelSeat(this.passiveTree) === seat
    && this.folio.bookFor('passives')?.front === 'passives';
  if (!front && !DEV.passiveTreeEditor && this.getSettings().passiveTreeFullWindow) {
    return maximizeTree.call(this, seat.id);
  }
  return this.inventoryPages.request('passives', seat.id, mode);
}

function maximizeTree(this: UI, owner: string): boolean {
  const opener = document.activeElement;
  if (!this.inventoryPages.openIndependent('passives', owner)) return false;
  this.treeOpener = opener instanceof HTMLElement && !this.passiveTree.contains(opener) ? opener : null;
  this.closeTreePopup();
  focusTreeWindowButton.call(this);
  return true;
}

function focusTreeWindowButton(this: UI): void {
  this.passiveTree.querySelector<HTMLButtonElement>('[data-tree-window]')?.focus({ preventScroll: true });
}

export function closeTree(this: UI): void {
  const fullWindow = this.treeFullWindow;
  const opener = this.treeOpener;
  this.inventoryPages.close('passives');
  if (fullWindow) {
    const target = opener?.isConnected && opener !== document.body && opener.getClientRects().length
      ? opener : this.inventory.querySelector<HTMLElement>('[data-passiveflap]');
    if (target?.getClientRects().length) target.focus({ preventScroll: true });
  }
}

export function dismissFullWindowTree(this: UI, seatId = this.localSeatId()): boolean {
  if (!seatId || !this.inventoryPages.isIndependent('passives', seatId)) return false;
  if (this.choicePopup) this.closeChoicePopup();
  else this.closeTree();
  return true;
}

/** Fit box over the ACTIVE REALM's nodes (+padding) — the zoom/pan
 *  reference frame. Each realm tab auto-fits its own constellation. */
function computeTreeBox(this: UI): void {
  const seat = this.panelSeat(this.passiveTree);
  const circular = !DEV.passiveTreeEditor && this.treeRealm === MAIN_REALM &&
    !!(this.getWorld().starAstrolabeUnlocked(seat) || seat.meta.ringRotations?.middle || seat.meta.ringRotations?.outer);
  const memoKey = !DEV.passiveTreeEditor ? `${this.treeRealm}|${circular ? 1 : 0}` : '';
  if (memoKey) {
    const hit = this.treeBoxMemo.get(memoKey);
    if (hit) { this.treeBox = { ...hit }; return; }
  }
  const allNodes: PassiveNode[] = [];
  for (const k in PASSIVE_NODES) {
    const n = PASSIVE_NODES[k];
    if (realmIdOf(n) === this.treeRealm) allNodes.push(n);
  }
  if (!allNodes.length) { this.treeBox = { minX: 0, minY: 0, w: 1000, h: 1000 }; }
  else {
    const PAD = 45;
    if (circular) {
      let maxR = 0;
      for (let i = 0; i < allNodes.length; i++) {
        const d = Math.hypot(allNodes[i].x - STAR_CENTER.x, allNodes[i].y - STAR_CENTER.y);
        if (d > maxR) maxR = d;
      }
      const r = maxR + PAD;
      this.treeBox = { minX: STAR_CENTER.x - r, minY: STAR_CENTER.y - r, w: 2 * r, h: 2 * r };
      if (memoKey) this.treeBoxMemo.set(memoKey, { ...this.treeBox });
      return;
    }
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < allNodes.length; i++) {
      const p = allNodes[i];
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    let bMinX = minX - PAD, bMaxX = maxX + PAD;
    const bMinY = minY - PAD, bMaxY = maxY + PAD;
    const rawW = bMaxX - bMinX, rawH = bMaxY - bMinY;
    // The main star is circular; keep its fitted box at least 1:1 wide so
    // width:100%/height:auto never stretches the opening view past shorter screens.
    if (this.treeRealm === MAIN_REALM && rawW < rawH) {
      const padX = (rawH - rawW) / 2;
      bMinX -= padX; bMaxX += padX;
    }
    this.treeBox = { minX: bMinX, minY: bMinY, w: bMaxX - bMinX, h: rawH };
  }
  // EDITOR: keep the whole authoring space reachable, not just the fitted
  // nodes — the main star unions with the raw 6000×6000 canvas (the editor's
  // old fixed viewBox), realm constellations pad outward so new nodes have
  // empty room to grow into. Pan clamps then honour the expanded box.
  if (DEV.passiveTreeEditor) {
    let { minX, minY } = this.treeBox;
    let maxX = minX + this.treeBox.w, maxY = minY + this.treeBox.h;
    if (this.treeRealm === MAIN_REALM) {
      minX = Math.min(minX, 0); minY = Math.min(minY, 0);
      maxX = Math.max(maxX, 6000); maxY = Math.max(maxY, 6000);
    } else {
      const GROW = 300;
      minX -= GROW; minY -= GROW; maxX += GROW; maxY += GROW;
    }
    this.treeBox = { minX, minY, w: maxX - minX, h: maxY - minY };
  } else if (memoKey) {
    this.treeBoxMemo.set(memoKey, { ...this.treeBox });
  }
}

/** DEFAULT VIEW: passiveTreeArtAnchor centres the hub/class region at a readable
 *  zoom (a ~1200-unit window), instead of the whole 6000-unit expanse —
 *  the tree can grow without the first impression shrinking. Zoom out /
 *  reset to survey everything; pan clamps keep the window on the tree. */
export function centerTreeOnStart(this: UI): void {
  computeTreeBox.call(this);
  // The EDITOR opens surveying the whole authoring canvas (its old fixed
  // viewBox framing) — zoom/pan navigate in from there.
  if (DEV.passiveTreeEditor) { this.treeZoom = 1; this.treePan = { x: 0, y: 0 }; return; }
  // Realm tabs open FIT-TO-CONSTELLATION (small stars read whole); only
  // the main star frames its central portrait and nearby starts at a readable zoom.
  if (this.treeRealm !== MAIN_REALM) { this.treeZoom = 1; this.treePan = { x: 0, y: 0 }; return; }
  const start = PASSIVE_NODES[classStartNode(this.panelSeat(this.passiveTree).meta.classDef.id)];
  if (!start) return;
  const focus = passiveTreeArtAnchor(start);
  const b = this.treeBox;
  const VIEW = PASSIVE_TREE_VIEW_CFG.openingSpan;
  this.treeZoom = clamp(Math.max(b.w, b.h) / VIEW, 1, 8);
  this.treePan = {
    x: focus.x - (b.minX + b.w / 2),
    y: focus.y - (b.minY + b.h / 2),
  };
}

export function cancelPendingTreePrewarm(this: UI): void {
  if (this.passivePrewarmTimer) {
    clearTimeout(this.passivePrewarmTimer);
    this.passivePrewarmTimer = 0;
  }
  this.passivePrewarmScheduled = false;
  if (this.pendingTreePrewarmTimer) {
    clearTimeout(this.pendingTreePrewarmTimer);
    this.pendingTreePrewarmTimer = 0;
  }
  if (this.pendingTreeLockRaf) {
    cancelAnimationFrame(this.pendingTreeLockRaf);
    this.pendingTreeLockRaf = 0;
  }
  this.pendingTreePrewarmSvg = null;
  this.pendingTreePrewarmSlices.length = 0;
  this.pendingTreePrewarmCursor = 0;
  this.pendingTreePrewarmConsume = null;
  this.pendingTreePrewarmFinalize = null;
}

function flushPendingTreePrewarmBatches(this: UI): void {
  if (this.pendingTreePrewarmTimer) {
    clearTimeout(this.pendingTreePrewarmTimer);
    this.pendingTreePrewarmTimer = 0;
  }
  if (this.pendingTreeLockRaf) {
    cancelAnimationFrame(this.pendingTreeLockRaf);
    this.pendingTreeLockRaf = 0;
  }
  const svg = this.pendingTreePrewarmSvg;
  const consume = this.pendingTreePrewarmConsume;
  const finalize = this.pendingTreePrewarmFinalize;
  if (svg && svg.isConnected && consume) {
    const slices = this.pendingTreePrewarmSlices;
    for (let i = this.pendingTreePrewarmCursor; i < slices.length; i++) {
      consume(slices[i]);
    }
    this.cancelPendingTreePrewarm();
    finalize?.(true);
    return;
  }
  this.cancelPendingTreePrewarm();
}

export function invalidatePassiveTreeDomCache(this: UI): void {
  this.cancelPendingTreePrewarm();
  this.passiveTreeDomCache?.stage?.destroy();
  this.passiveTreeDomCache?.astrolabe?.destroy();
  this.passiveTreeDomCache = null;
  this.treeViewOwner = undefined;
  this.passiveTree.classList.remove('tree-warm');
  this.passiveTree.replaceChildren();
  this.panelHtml.delete(this.passiveTree);
}

/** True when an opaque full-window DOM page covers 100% of the viewport so
 *  Canvas2D world rendering behind it is completely invisible. */
export function isWorldCanvasOccluded(this: UI): boolean {
  return !DEV.passiveTreeEditor && this.treeOpen && this.treeFullWindow
    && !this.passiveTree.classList.contains('hidden')
    && !this.passiveTree.classList.contains(FOLIO_SHELVED_CLASS);
}

export function tickPassiveTreePrewarm(this: UI): void {
  if (DEV.passiveTreeEditor || !this.startMenu.classList.contains('hidden') || !this.accountScreen.classList.contains('hidden') || this.escapeMenuOpen) {
    this.passiveLivePlayFrames = 0;
    return;
  }
  const world = this.getWorld();
  if (!world.seats.length) return;
  if (!this.passiveDataPrewarmed && !this.passivePrewarmScheduled) {
    schedulePassiveDataSlice.call(this);
  }
  if (this.passiveTreeDomCache || this.treeOpen || this.uiBlocking()) {
    this.passiveLivePlayFrames = 0;
    return;
  }
  if (world.time !== this.passiveLastLiveWorldTime) {
    this.passiveLastLiveWorldTime = world.time;
    this.passiveLivePlayFrames++;
    if (this.passiveLivePlayFrames >= 6 && this.passiveDataPrewarmed && !this.passivePrewarmScheduled) {
      schedulePassiveDomPrewarm.call(this);
    }
  }
}

function schedulePassiveDomPrewarm(this: UI): void {
  if (this.passivePrewarmScheduled || this.passiveTreeDomCache || this.pendingTreePrewarmSvg) return;
  this.passivePrewarmScheduled = true;
  this.passivePrewarmTimer = window.setTimeout(() => {
    this.passivePrewarmTimer = 0;
    this.passivePrewarmScheduled = false;
    if (DEV.passiveTreeEditor || this.passiveTreeDomCache || this.pendingTreePrewarmSvg || this.treeOpen || !this.startMenu.classList.contains('hidden') || this.escapeMenuOpen || this.uiBlocking()) return;
    if (!this.getWorld().seats.length) return;
    this.refreshTree(true);
  }, 16);
}

function schedulePassiveDataSlice(this: UI): void {
  this.passivePrewarmScheduled = true;
  this.passivePrewarmTimer = window.setTimeout(() => {
    this.passivePrewarmTimer = 0;
    this.passivePrewarmScheduled = false;
    if (DEV.passiveTreeEditor || this.passiveDataPrewarmed || this.escapeMenuOpen) return;
    if (!this.staticRealmGraphMemo.has(MAIN_REALM)) {
      getStaticRealmGraph.call(this, MAIN_REALM, false);
      schedulePassiveDataSlice.call(this);
      return;
    }
    const g = getStaticRealmGraph.call(this, MAIN_REALM, false);
    const t0 = performance.now();
    if (g.formattedEdgeCursor < g.stdEdges.length) {
      advanceStaticRealmEdgeFormatting.call(this, g, 4.0);
      schedulePassiveDataSlice.call(this);
      return;
    }
    let i = this.passivePrewarmNodeCursor;
    const cap = Math.min(g.stdNodes.length, i + 900);
    while (i < cap) {
      const batchEnd = Math.min(cap, i + 48);
      for (; i < batchEnd; i++) getDefaultStdNodeMarkup.call(this, g.stdNodes[i]);
      if (performance.now() - t0 >= 4.0) break;
    }
    this.passivePrewarmNodeCursor = i;
    if (i >= g.stdNodes.length) {
      this.passiveDataPrewarmed = true;
      if (!this.startMenu.classList.contains('hidden') || !this.accountScreen.classList.contains('hidden')) return;
      if (this.getWorld().seats.length && !this.treeOpen && !this.uiBlocking()) {
        schedulePassiveDomPrewarm.call(this);
      }
    } else {
      schedulePassiveDataSlice.call(this);
    }
  }, 8);
}

function getDefaultStdNodeMarkup(this: UI, node: PassiveNode): string {
  let html = this.defaultStdNodeMarkupMemo.get(node);
  if (html !== undefined) return html;
  const fill = node.kind === 'keystone' ? '#5a2a3a'
    : node.kind === 'notable' ? '#3a3a5a'
    : node.kind === 'attr' ? '#2a4a3a'
    : node.kind === 'choice' ? '#33244a'
    : '#26262e';
  const stroke = '#4a4a5e';
  const radius = passiveTreeNodeRadius(node);
  const passiveNodeVisual = resolvePassiveNodeVisual({
    id: node.id, kind: node.kind, node,
    group: undefined, localId: node.id,
  });
  const hitCircle = `<circle cx="${node.x}" cy="${node.y}" r="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${node.kind === 'keystone' || node.kind === 'notable' || node.kind === 'vocation' || node.kind === 'choice' ? 2.5 : 1.5}"${node.choice ? ' stroke-dasharray="4 3"' : ''} data-node="${node.id}" data-tip="pnode" class="tree-node${passiveNodeVisual ? ' passive-node-hit' : ''}"/>`;
  html = passiveNodeVisual
    ? `<g class="passive-node-visual">${hitCircle}${passiveNodeArt(node.x, node.y, radius, passiveNodeVisual, { allocated: false, available: false, locked: false, choice: !!node.choice, refund: false, keystone: node.kind === 'keystone' })}</g>`
    : hitCircle;
  this.defaultStdNodeMarkupMemo.set(node, html);
  return html;
}

function getPassiveTreeArtContext(this: UI) {
  const { classDef, vocations } = this.panelSeat(this.passiveTree).meta;
  return { subjects: { class: [classDef.id], vocation: vocations }, variant: classDef.id, color: classDef.color };
}

function advanceStaticRealmEdgeFormatting(this: UI, g: NonNullable<ReturnType<typeof this.staticRealmGraphMemo.get>>,
    budgetMs: number): void {
  const t0 = budgetMs < Infinity ? performance.now() : 0;
  let i = g.formattedEdgeCursor;
  const n = g.stdEdges.length;
  while (i < n) {
    const batchEnd = Math.min(n, i + 48);
    for (; i < batchEnd; i++) {
      const e = g.stdEdges[i];
      const route = g.passiveRoutes.get(e.routeKey);
      e.inactiveHtml = route ? passiveTreeRouteArt(route, false, e.skel)
        : `<line x1="${e.a.x}" y1="${e.a.y}" x2="${e.b.x}" y2="${e.b.y}" data-a="${e.a.id}" data-b="${e.b.id}" stroke="${PASSIVE_TREE_ROUTE_CFG.inactive}" stroke-width="1.5"/>`;
      g.allInactiveEdgesHtml += e.inactiveHtml;
      g.edgeChunkBuf += e.inactiveHtml;
      if (++g.edgeChunkCount >= 260) {
        g.inactiveEdgeChunks.push(g.edgeChunkBuf);
        g.edgeChunkBuf = '';
        g.edgeChunkCount = 0;
      }
    }
    if (budgetMs < Infinity && performance.now() - t0 >= budgetMs) break;
  }
  g.formattedEdgeCursor = i;
  if (i >= n && g.edgeChunkBuf) {
    g.inactiveEdgeChunks.push(g.edgeChunkBuf);
    g.edgeChunkBuf = '';
    g.edgeChunkCount = 0;
  }
}

function getStaticRealmGraph(this: UI, realm: string, ensureFormatted = true) {
  let g = this.staticRealmGraphMemo.get(realm);
  if (g) {
    if (ensureFormatted && g.formattedEdgeCursor < g.stdEdges.length) {
      advanceStaticRealmEdgeFormatting.call(this, g, Infinity);
    }
    return g;
  }
  const isSkelNode = (n: PassiveNode): boolean => n.kind === 'start' || n.kind === 'attr' || n.id.startsWith('node_');
  const stdNodes = Object.values(PASSIVE_NODES).filter(n => realmIdOf(n) === realm && !n.vocation);
  const stdClearNodes = stdNodes.map(n => ({ node: n, x: n.x, y: n.y, radius: passiveTreeNodeRadius(n) }));
  const drawn = new Set<string>();
  const baseRouteEdges: [string, string][] = [];
  const stdEdges: { a: PassiveNode; b: PassiveNode; skel: boolean; len: number; key: string; routeKey: string; inactiveHtml: string }[] = [];
  for (let i = 0; i < stdNodes.length; i++) {
    const node = stdNodes[i];
    for (const other of PASSIVE_ADJACENCY[node.id] ?? []) {
      const b = PASSIVE_NODES[other];
      if (!b || b.vocation !== undefined || realmIdOf(b) !== realm) continue;
      const key = node.id < other ? `${node.id}|${other}` : `${other}|${node.id}`;
      if (drawn.has(key)) continue;
      drawn.add(key);
      baseRouteEdges.push(node.id < other ? [node.id, other] : [other, node.id]);
      stdEdges.push({
        a: node, b,
        skel: isSkelNode(node) && isSkelNode(b),
        len: Math.hypot(b.x - node.x, b.y - node.y),
        key,
        routeKey: passiveRouteKey(node.id, other),
        inactiveHtml: '',
      });
    }
  }
  const stdEdgesByKey = [...stdEdges].sort((u, v) => u.key.localeCompare(v.key));
  stdEdges.sort((u, v) => {
    const tu = u.skel ? 1 : 0, tv = v.skel ? 1 : 0;
    if (tu !== tv) return tu - tv;
    return tu === 0 ? (v.len - u.len) || u.key.localeCompare(v.key) : u.key.localeCompare(v.key);
  });
  const passiveRoutes = passiveTreeRoutes(stdNodes, baseRouteEdges);
  const skelMap = new Map(stdEdges.map(e => [e.routeKey, e.skel]));
  const stdClearEdges = stdEdges.map(e => [e.a, e.b] as const);
  g = {
    stdNodes,
    stdClearNodes,
    stdEdges,
    stdEdgesByKey,
    allInactiveEdgesHtml: '',
    inactiveEdgeChunks: [],
    formattedEdgeCursor: 0,
    edgeChunkBuf: '',
    edgeChunkCount: 0,
    stdClearEdges,
    passiveRoutes,
    skelMap,
  };
  if (ensureFormatted) {
    advanceStaticRealmEdgeFormatting.call(this, g, Infinity);
  }
  this.staticRealmGraphMemo.set(realm, g);
  return g;
}

function renderPassiveNodeMarkup(this: UI, node: PassiveNode,
    m: Seat['meta'],
    adjacency: Record<string, string[]>,
    refundMode: boolean,
    refundableSet: Set<string> | null,
    nodeStateKeys: Map<string, string>): string {
  const allocated = m.allocated.has(node.id);
  const voc = node.vocation !== undefined ? VOCATIONS[node.vocation] : undefined;
  const gateOpen = node.vocation === undefined || vocationGateOpen(m.allocated, node.vocation);
  const dealClaimed = node.choice ? choiceDealClaimant(node, m.choices, PASSIVE_NODES) : null;
  const dealSpent = dealClaimed !== null && choiceGroupOf(node)?.deal === 'first';
  const clusterLocked = dealClaimed !== null && choiceGroupOf(node)?.deal === 'sole';
  const available = refundMode ? (allocated && !!refundableSet?.has(node.id)) : nodeAllocatable.call(this, node, m, adjacency);
  const refundActive = refundMode && (allocated || available || !!voc);
  const stateKey = `${allocated ? 1 : 0}${available ? 1 : 0}${gateOpen ? 1 : 0}${dealSpent ? 1 : 0}${clusterLocked ? 1 : 0}${refundActive ? 1 : 0}`;
  nodeStateKeys.set(node.id, stateKey);
  if (!DEV.passiveTreeEditor && voc === undefined && stateKey === '001000') {
    return getDefaultStdNodeMarkup.call(this, node);
  }
  const fill = refundMode && available ? '#9963bd'
    : allocated ? (voc?.color ?? (node.kind === 'choice' ? '#8a68c8' : '#c8a84b'))
    : node.kind === 'keystone' ? '#5a2a3a'
    : node.kind === 'notable' ? '#3a3a5a'
    : node.kind === 'attr' ? '#2a4a3a'
    : node.kind === 'vocation' ? '#241f33'
    : node.kind === 'choice' ? '#33244a'
    : '#26262e';
  const stroke = refundMode ? (available ? '#cf92f0' : '#4a4a5e')
    : node.kind === 'vocation' ? (voc?.color ?? '#ffe9a0')
    : allocated ? (available ? '#e6d8ff' : '#ffe9a0')
    : available ? (node.kind === 'choice' ? '#cbb8f0' : '#d8d4c8')
    : voc && !gateOpen ? VOCATION_LAYOUT_CFG.lockedStroke
    : voc ? VOCATION_LAYOUT_CFG.inactiveStroke : '#4a4a5e';
  const radius = passiveTreeNodeRadius(node);
  const passiveNodeVisual = !DEV.passiveTreeEditor ? resolvePassiveNodeVisual({
    id: node.id, kind: node.kind, node,
    group: node.vocation ? 'vocation:' + node.vocation : undefined,
    localId: node.vocation ? node.id.slice(('voc_' + node.vocation + '_').length) : node.id,
  }) : undefined;
  const hitCircle = `<circle cx="${node.x}" cy="${node.y}" r="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${node.kind === 'keystone' || node.kind === 'notable' || node.kind === 'vocation' || node.kind === 'choice' ? 2.5 : 1.5}"${node.choice && !dealSpent ? ' stroke-dasharray="4 3"' : ''}${clusterLocked ? ' opacity="0.45"' : ''} data-node="${node.id}" data-tip="pnode" class="tree-node${passiveNodeVisual ? ' passive-node-hit' : ''}${available ? ' available' : ''}${allocated ? ' allocated' : ''}"/>`;
  if (passiveNodeVisual) {
    return `<g class="passive-node-visual"${clusterLocked ? ' opacity="0.45"' : ''}>${hitCircle}${passiveNodeArt(node.x, node.y, radius, passiveNodeVisual,
      { allocated, available, locked: !gateOpen, choice: !!node.choice && !dealSpent, refund: refundMode && available, keystone: node.kind === 'keystone' })}</g>`;
  }
  return (voc ? `<circle cx="${node.x}" cy="${node.y}" r="${radius + VOCATION_LAYOUT_CFG.nodeBacking}" fill="${VOCATION_LAYOUT_CFG.backing}" pointer-events="none" aria-hidden="true"/>` : '') + hitCircle;
}

function buildVocationConstellationHtml(this: UI, realm: string,
    m: Seat['meta'],
    adjacency: Record<string, string[]>,
    refundMode: boolean,
    refundableSet: Set<string> | null,
    nodeStateKeys: Map<string, string>): { vocEdgesHtml: string; vocGatesHtml: string; vocNodesHtml: string } {
  if (!m.vocations.length) return { vocEdgesHtml: '', vocGatesHtml: '', vocNodesHtml: '' };
  const vocSet = new Set(m.vocations);
  const visibleVocNode = (n: PassiveNode | undefined): n is PassiveNode =>
    !!n && realmIdOf(n) === realm && (n.vocation === undefined || vocSet.has(n.vocation));
  const vocNodes: PassiveNode[] = [];
  for (const k in PASSIVE_NODES) {
    const n = PASSIVE_NODES[k];
    if (n.vocation !== undefined && vocSet.has(n.vocation) && realmIdOf(n) === realm) vocNodes.push(n);
  }
  if (!vocNodes.length) return { vocEdgesHtml: '', vocGatesHtml: '', vocNodesHtml: '' };

  let vocEdgesHtml = '';
  const drawnVocEdges = new Set<string>();
  const vocClearEdges: (readonly [PassiveNode, PassiveNode])[] = [];
  for (let i = 0; i < vocNodes.length; i++) {
    const node = vocNodes[i];
    const voc = VOCATIONS[node.vocation!];
    if (!voc) continue;
    for (const other of PASSIVE_ADJACENCY[node.id] ?? []) {
      const b = PASSIVE_NODES[other];
      if (!visibleVocNode(b)) continue;
      const key = node.id < other ? `${node.id}|${other}` : `${other}|${node.id}`;
      if (drawnVocEdges.has(key)) continue;
      drawnVocEdges.add(key);
      vocClearEdges.push([node, b]);
      const active = m.allocated.has(node.id) && m.allocated.has(other);
      vocEdgesHtml += passiveTreeEdge({ ...node, radius: passiveTreeNodeRadius(node) }, { ...b, radius: passiveTreeNodeRadius(b) }, {
        from: node.id, to: other, color: active ? voc.color : PASSIVE_TREE_ROUTE_CFG.inactive,
        width: active ? 3 : 1.5, gap: VOCATION_LAYOUT_CFG.edgeEndGap, backing: VOCATION_LAYOUT_CFG.backing,
      });
    }
  }

  let vocGatesHtml = '';
  const staticGraph = !DEV.passiveTreeEditor ? getStaticRealmGraph.call(this, realm) : null;
  const vocClearNodes = vocNodes.map(n => ({ node: n, x: n.x, y: n.y, radius: passiveTreeNodeRadius(n) }));
  const allClearEdges = staticGraph ? [...staticGraph.stdClearEdges, ...vocClearEdges] : null;
  for (const vid of m.vocations) {
    const gate = vocationGateNodeId(vid);
    const root = PASSIVE_NODES[vocationRootId(vid)];
    const gateNode = gate ? PASSIVE_NODES[gate] : undefined;
    const voc = VOCATIONS[vid];
    if (!root || !gateNode || !voc || !visibleVocNode(root) || !visibleVocNode(gateNode)) continue;
    const open = vocationGateOpen(m.allocated, vid);
    const clearNodes = staticGraph
      ? [...staticGraph.stdClearNodes, ...vocClearNodes].filter(c => c.node !== root && c.node !== gateNode)
      : Object.values(PASSIVE_NODES).filter(n => visibleVocNode(n) && n !== root && n !== gateNode)
          .map(n => ({ x: n.x, y: n.y, radius: passiveTreeNodeRadius(n) }));
    const clearEdges = allClearEdges ?? (() => {
      const seen = new Set<string>();
      const out: (readonly [PassiveNode, PassiveNode])[] = [];
      for (const n of Object.values(PASSIVE_NODES)) {
        if (!visibleVocNode(n)) continue;
        for (const oid of PASSIVE_ADJACENCY[n.id] ?? []) {
          const b = PASSIVE_NODES[oid];
          if (!visibleVocNode(b)) continue;
          const k = n.id < oid ? `${n.id}|${oid}` : `${oid}|${n.id}`;
          if (seen.has(k)) continue;
          seen.add(k);
          out.push([n, b]);
        }
      }
      return out;
    })();
    vocGatesHtml += passiveTreeEdge({ ...root, radius: passiveTreeNodeRadius(root) }, { ...gateNode, radius: passiveTreeNodeRadius(gateNode) }, {
      color: voc.color, width: open ? 1.5 : 2.5, dash: '6 7', opacity: open ? 0.4 : 0.8, gate: vid,
      gap: VOCATION_LAYOUT_CFG.edgeEndGap, backing: VOCATION_LAYOUT_CFG.backing,
      clear: { gap: VOCATION_LAYOUT_CFG.edgeClearance, nodes: clearNodes, edges: clearEdges },
    });
  }

  let vocNodesHtml = '';
  for (let i = 0; i < vocNodes.length; i++) {
    vocNodesHtml += renderPassiveNodeMarkup.call(this, vocNodes[i], m, adjacency, refundMode, refundableSet, nodeStateKeys);
  }
  return { vocEdgesHtml, vocGatesHtml, vocNodesHtml };
}

function indexVocationElements(this: UI, svg: SVGSVGElement,
    m: Seat['meta'],
    nodeStateKeys: Map<string, string>,
    nodeMap: Map<string, { stateKey: string; g: Element | null; circle: SVGCircleElement; node: PassiveNode }>) {
  const splitLinePairs = (g: SVGGElement) => {
    const backings: SVGLineElement[] = [];
    const faces: SVGLineElement[] = [];
    let idx = 0;
    for (let el = g.firstElementChild; el; el = el.nextElementSibling) {
      if (el.tagName === 'line') {
        if ((idx++ & 1) === 0) backings.push(el as SVGLineElement);
        else faces.push(el as SVGLineElement);
      }
    }
    return { backings, faces };
  };
  const vocationEdges: NonNullable<typeof this.passiveTreeDomCache>['vocationEdges'] = [];
  const edgeHost = svg.querySelector<SVGGElement>(':scope > [data-vocation-edges]');
  if (edgeHost) {
    for (let el = edgeHost.firstElementChild; el; el = el.nextElementSibling) {
      if (!(el instanceof SVGGElement)) continue;
      const a = el.dataset.a ?? '', b = el.dataset.b ?? '';
      if (!a || !b) continue;
      const vocId = PASSIVE_NODES[a]?.vocation ?? PASSIVE_NODES[b]?.vocation;
      const color = (vocId ? VOCATIONS[vocId]?.color : undefined) ?? '#ffe9a0';
      const { backings, faces } = splitLinePairs(el);
      vocationEdges.push({ a, b, color, active: m.allocated.has(a) && m.allocated.has(b), g: el, backings, faces });
    }
  }
  const vocationGates: NonNullable<typeof this.passiveTreeDomCache>['vocationGates'] = [];
  const gateHost = svg.querySelector<SVGGElement>(':scope > [data-vocation-gates]');
  if (gateHost) {
    for (let el = gateHost.firstElementChild; el; el = el.nextElementSibling) {
      if (!(el instanceof SVGGElement)) continue;
      const vid = el.dataset.vocationGate;
      if (!vid) continue;
      const { backings, faces } = splitLinePairs(el);
      vocationGates.push({ vid, open: vocationGateOpen(m.allocated, vid), g: el, backings, faces });
    }
  }
  const nodeHost = svg.querySelector<SVGGElement>(':scope > [data-vocation-nodes]');
  if (nodeHost) {
    for (const circle of nodeHost.querySelectorAll<SVGCircleElement>('.tree-node')) {
      const nid = circle.dataset.node;
      const node = nid ? PASSIVE_NODES[nid] : undefined;
      if (!nid || !node) continue;
      nodeMap.set(nid, {
        stateKey: nodeStateKeys.get(nid) ?? '',
        g: circle.parentElement?.classList.contains('passive-node-visual') ? circle.parentElement : null,
        circle,
        node,
      });
    }
  }
  return { vocationEdges, vocationGates };
}

function syncAstrolabeRoutes(this: UI, cache: NonNullable<typeof this.passiveTreeDomCache>, rot: StarRingRotations): void {
  const sockets = starSocketRings();
  for (const { baseA, baseB, route } of cache.seams) {
    const edge = remapCrossSeamEdge(baseA, baseB, rot, sockets);
    route.g.dataset.a = route.a = edge.a;
    route.g.dataset.b = route.b = edge.b;
  }
  cache.rotation = rot;
  if (this.treeSearch.trim()) cache.astrolabe?.ink.invalidate();
  invalidatePassiveRouteHighlights(cache.svg);
}

function patchPassiveRouteStates(this: UI, cache: NonNullable<typeof this.passiveTreeDomCache>, allocated: Set<string>): void {
  for (const r of cache.routes.values()) {
    const active = allocated.has(r.a) && allocated.has(r.b);
    if (active === r.active) continue;
    r.active = active;
    cache.astrolabe?.ink.invalidate(r.g);
    const w = active ? PASSIVE_TREE_ROUTE_CFG.activeWidth : r.skel ? PASSIVE_TREE_ROUTE_CFG.skeletonWidth : PASSIVE_TREE_ROUTE_CFG.width;
    r.face.setAttribute('stroke', active ? PASSIVE_TREE_ROUTE_CFG.active : PASSIVE_TREE_ROUTE_CFG.inactive);
    r.face.setAttribute('stroke-width', String(w));
    r.backing.setAttribute('stroke-width', String(w + PASSIVE_TREE_ROUTE_CFG.bridgeClearance * 2));
    const inkGroup = r.g.closest('[data-star-ink]');
    if (active && inkGroup) inkGroup.append(r.g);
    else if (active && r.g.parentNode !== cache.svg) r.g.parentElement?.append(r.g);
    else if (active && cache.firstNodeEl?.parentNode === cache.svg) cache.firstNodeEl.before(r.g);
  }
  for (let i = 0; i < cache.vocationEdges.length; i++) {
    const ve = cache.vocationEdges[i];
    const active = allocated.has(ve.a) && allocated.has(ve.b);
    if (active === ve.active) continue;
    ve.active = active;
    const stroke = active ? ve.color : PASSIVE_TREE_ROUTE_CFG.inactive;
    const faceW = active ? '3' : '1.5';
    const backW = active ? '6' : '4.5';
    for (const b of ve.backings) b.setAttribute('stroke-width', backW);
    for (const f of ve.faces) {
      f.setAttribute('stroke', stroke);
      f.setAttribute('stroke-width', faceW);
    }
  }
  for (let i = 0; i < cache.vocationGates.length; i++) {
    const vg = cache.vocationGates[i];
    const open = vocationGateOpen(allocated, vg.vid);
    if (open === vg.open) continue;
    vg.open = open;
    vg.g.setAttribute('opacity', open ? '0.4' : '0.8');
    const faceW = open ? '1.5' : '2.5';
    const backW = open ? '4.5' : '5.5';
    for (const b of vg.backings) b.setAttribute('stroke-width', backW);
    for (const f of vg.faces) f.setAttribute('stroke-width', faceW);
  }
}

/** Keep the lookup of the outgoing SVG outside the new controls' listener scope. */
function rotatedTreeRevealFrom(this: UI, seat: Seat, ringRot: StarRingRotations): string | null {
  const cache = this.passiveTreeDomCache;
  if (cache?.owner !== seat || !cache.astrolabe?.visible || !cache.svg.isConnected) return null;
  const outside = (['middle', 'outer'] as const).some(band =>
    cache.rotation[band] !== ringRot[band] && !ringInView(cache.svg.viewBox.baseVal, band));
  return outside ? cache.svg.getAttribute('viewBox') : null;
}

export function refreshTree(this: UI, prewarm = false): void {
  // A refresh rebuilds the SVG under the popup's feet — never orphan it.
  this.closeChoicePopup();
  if (!prewarm) flushPendingTreePrewarmBatches.call(this);
  if (!prewarm && (!this.treeOpen || (!this.treeFullWindow && !this.folioDrawn(this.passiveTree)))) return;
  const world = this.getWorld();
  const seat = this.panelSeat(this.passiveTree);
  const m = seat.meta;

  const passiveTreeArtContext = getPassiveTreeArtContext.call(this);
  this.passiveTreeArtStamp = JSON.stringify(passiveTreeArtContext);

  // Inventory retains pages by controller seat. A new character can reuse
  // that seat while the camera still points at the previous character's branch.
  const viewOwner = m.charId || seat;
  const newCharacter = this.treeViewOwner !== viewOwner;
  if (newCharacter) {
    this.treeViewOwner = viewOwner;
    this.treeRealm = MAIN_REALM;
    this.treeRefundMode = false;
  }
  const refundWhy = world.passiveRefundRefusal(seat);
  if (refundWhy || DEV.passiveTreeEditor) this.treeRefundMode = false;
  const refundMode = this.treeRefundMode;
  // REALM TABS (data/passiveRealms.ts): resolve the open set, snap the
  // active tab back to the star if its realm closed, seed root crests.
  const realms = openRealms(world.ledger);
  if (!realms.some(r => r.id === this.treeRealm)) this.treeRealm = MAIN_REALM;
  const activeRealm = PASSIVE_REALMS[this.treeRealm];
  const mainStar = !DEV.passiveTreeEditor && this.treeRealm === MAIN_REALM;
  const ringRot = sanitizeRingRotations(mainStar ? m.ringRotations : undefined);
  const adjacency = rotatedPassiveAdjacency(ringRot);
  const astrolabeOpen = mainStar && world.starAstrolabeUnlocked(seat);
  const astrolabeWhy = astrolabeOpen ? world.starAstrolabeRefusal(seat) : null;
  this.astrolabeService = astrolabeOpen ? astrolabeWhy ?? '' : null;
  const layered = astrolabeOpen || !!(ringRot.middle || ringRot.outer);
  const updateRingButtons = () => updateAstrolabeControls(this.passiveTree, ringRot,
    (band, delta) => astrolabeWhy ?? canRotateStarRing(m, band, delta).refusal);
  world.ensureOpenRealmRoots(this.panelSeat(this.passiveTree));

  // Fit the view to the NODE BOUNDS (not a fixed viewBox) so the tree stays
  // extensible — adding nodes anywhere just grows the fitted box; zoom/pan navigate.
  if (newCharacter) this.centerTreeOnStart();
  else computeTreeBox.call(this);

  const cache = this.passiveTreeDomCache;
  const revealFrom = mainStar ? rotatedTreeRevealFrom.call(this, seat, ringRot) : null;
  if (revealFrom) {
    this.treeZoom = 1;
    this.treePan = { x: 0, y: 0 };
  }
  const viewBoxRect = treeViewBoxRect.call(this);
  const viewBox = formatTreeViewBox.call(this, viewBoxRect);
  const zPct = Math.round(this.treeZoom * 100);
  const vocChips = this.treeRealm !== MAIN_REALM ? '' : m.vocations.map(vid => {
    const voc = VOCATIONS[vid];
    if (!voc) return '';
    const open = vocationGateOpen(m.allocated, vid);
    const gateName = PASSIVE_NODES[vocationGateNodeId(vid) ?? '']?.name;
    return `<span style="color:${voc.color}">${m.vocationPoints} vocation (${voc.name})</span>`
      + (open ? '' : ` <span style="color:#8a8678;font-size:11px">— locked: allocate ${gateName ?? 'its class start'}</span>`);
  }).join(' · ');
  const currency = activeRealm?.currency ?? 'passive';
  const poolChip = currency === 'passive'
    ? ''
    : `<span style="color:${activeRealm?.color ?? '#ffd700'}">${m.realmPoints[currency] ?? 0} ${currency}</span>`;
  const passivePoints = m.passivePoints > 0
    ? ` <span class="passive-points" title="Passive points available to allocate">· ${m.passivePoints} point${m.passivePoints === 1 ? '' : 's'}</span>` : '';
  const realmChip = activeRealm && this.treeRealm !== MAIN_REALM
    ? `<b style="color:${activeRealm.color ?? '#c8a84b'}">${activeRealm.label}</b>` : '';
  const treeChips = [realmChip, poolChip, vocChips].filter(Boolean).join(' · ');
  const statusText = DEV.passiveTreeEditor
    ? 'EDITOR · scroll to zoom · drag empty space to pan'
    : refundMode ? 'Refund mode · click a lit node · choices refund together · keep every path connected'
    : `${m.allocated.size} allocated · click to allocate · scroll to zoom, drag to pan`;

  // INCREMENTAL IN-PLACE PATCH: when the same realm/class SVG is already
  // mounted (including Vocation grants, gate openings, Vocation & regular
  // node clicks, refunds, and zoom/pan refreshes), patch only the changed
  // nodes/routes/vocation constellation + portrait in place instead of
  // tearing down and re-parsing 3,160 nodes & 4,685 SVG routes.
  const structKey = JSON.stringify([
    this.treeRealm,
    m.classDef.id,
    realms.map(r => r.id),
    currency,
    !!DEV.passiveTreeEditor,
    layered,
    astrolabeOpen,
  ]);
  const vocationsKey = m.vocations.join(',');
  if (!DEV.passiveTreeEditor && cache?.owner === seat && cache.key === structKey && cache.svg.isConnected && this.passiveTree.contains(cache.svg)) {
    this.passiveHoverKeyMemo = null;
    this.treeViewportInteractive = false;
    const fullChanged = this.lastTreeFullWindow !== this.treeFullWindow;
    this.lastTreeFullWindow = this.treeFullWindow;
    if (cache.svg !== this.observedTreeSvg || fullChanged) {
      cache.stage?.invalidateViewportSize();
    }
    const committedBox = syncTreeWindowControls.call(this, cache.svg);
    let syncedBox = committedBox;
    if (!syncedBox) {
      const syncedRect = treeViewBoxRect.call(this);
      syncedBox = formatTreeViewBox.call(this, syncedRect);
      if (cache.stage) cache.stage.commitViewBox(syncedRect, syncedBox);
      else if (cache.svg.getAttribute('viewBox') !== syncedBox) cache.svg.setAttribute('viewBox', syncedBox);
    }
    const points = this.passiveTree.querySelector<HTMLElement>('[data-tree-heading-points]')!;
    if (points.innerHTML !== passivePoints) points.innerHTML = passivePoints;
    const chipsEl = this.passiveTree.querySelector<HTMLElement>('[data-tree-chips]');
    if (chipsEl) {
      if (chipsEl.innerHTML !== treeChips) chipsEl.innerHTML = treeChips;
      const nextDisp = treeChips ? '' : 'none';
      if (chipsEl.style.display !== nextDisp) chipsEl.style.display = nextDisp;
    }
    const refBtn = this.passiveTree.querySelector<HTMLButtonElement>('[data-passive-refund-mode]');
    if (refBtn) {
      const nextDisabled = !!refundWhy;
      const nextHint = refundWhy ?? 'Return a whole node and its choices to their original point pool.';
      const nextLabel = refundMode ? 'Finish refunding' : 'Refund at Font';
      const nextPressed = String(refundMode);
      if (refBtn.disabled !== nextDisabled) refBtn.disabled = nextDisabled;
      if (refBtn.dataset.uiHint !== nextHint) refBtn.dataset.uiHint = nextHint;
      if (refBtn.getAttribute('aria-label') !== nextLabel) refBtn.setAttribute('aria-label', nextLabel);
      if (refBtn.getAttribute('aria-pressed') !== nextPressed) refBtn.setAttribute('aria-pressed', nextPressed);
      if (refBtn.textContent !== nextLabel) refBtn.textContent = nextLabel;
    }
    const zoomLbl = this.passiveTree.querySelector<HTMLElement>('[data-tz="reset"]');
    const nextZoomTxt = `${zPct}%`;
    if (zoomLbl && zoomLbl.textContent !== nextZoomTxt) zoomLbl.textContent = nextZoomTxt;
    const statusEl = this.passiveTree.querySelector<HTMLElement>('[data-tree-status]');
    if (statusEl && statusEl.textContent !== statusText) statusEl.textContent = statusText;

    const parserSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const refundableSet = refundMode ? getPassiveRefundCache.call(this, seat, m, ringRot, adjacency).refundable : null;

    if (cache.artStamp !== this.passiveTreeArtStamp) {
      cache.artStamp = this.passiveTreeArtStamp;
      cache.stage?.invalidateOverview();
      const nextArtHtml = passiveTreeArtSvg(passiveTreeArtContext, PASSIVE_NODES[classStartNode(m.classDef.id)], this.treeRealm, false);
      const oldArt = cache.svg.querySelector(':scope > .passive-tree-art');
      parserSvg.innerHTML = nextArtHtml;
      const freshArt = parserSvg.firstElementChild;
      if (oldArt && freshArt) oldArt.replaceWith(freshArt);
      else if (oldArt) oldArt.remove();
      else if (freshArt) cache.svg.prepend(freshArt);
    }

    if (cache.vocationsKey !== vocationsKey) {
      cache.vocationsKey = vocationsKey;
      cache.stage?.invalidateOverview();
      for (const [nid, entry] of cache.nodes) {
        if (entry.node.vocation !== undefined) cache.nodes.delete(nid);
      }
      const vocStateKeys = new Map<string, string>();
      const { vocEdgesHtml, vocGatesHtml, vocNodesHtml } = buildVocationConstellationHtml.call(this, this.treeRealm, m, adjacency, refundMode, refundableSet, vocStateKeys,
      );
      const edgeHost = cache.svg.querySelector<SVGGElement>(':scope > [data-vocation-edges]');
      const gateHost = cache.svg.querySelector<SVGGElement>(':scope > [data-vocation-gates]');
      const nodeHost = cache.svg.querySelector<SVGGElement>(':scope > [data-vocation-nodes]');
      if (edgeHost) edgeHost.innerHTML = vocEdgesHtml;
      if (gateHost) gateHost.innerHTML = vocGatesHtml;
      if (nodeHost) nodeHost.innerHTML = vocNodesHtml;
      const { vocationEdges, vocationGates } = indexVocationElements.call(this, cache.svg, m, vocStateKeys, cache.nodes);
      cache.vocationEdges = vocationEdges;
      cache.vocationGates = vocationGates;
      cache.searchEdges = vocationEdges.length
        ? [...cache.baseSearchEdges, ...vocationEdges.map(e => e.g)]
        : cache.baseSearchEdges;
      const nodeById = new Map<string, Element>();
      const circles: SVGCircleElement[] = [];
      for (const [nid, entry] of cache.nodes) {
        nodeById.set(nid, entry.circle);
        circles.push(entry.circle);
      }
      seedPassiveRouteHighlights(cache.svg, cache.searchEdges, nodeById);
      seedTreeProximityCircles(cache.svg, '.tree-node', circles, cache.layered);
    }

    const turned = cache.rotation.middle !== ringRot.middle || cache.rotation.outer !== ringRot.outer;
    if (turned) {
      hideTooltip();
      syncAstrolabeRoutes.call(this, cache, ringRot);
      cache.stage?.invalidateOverview();
    }
    patchPassiveRouteStates.call(this, cache, m.allocated);

    // Patch only nodes whose allocation / availability / deal / refund state changed
    let anyNodePatched = false;
    for (const entry of cache.nodes.values()) {
      const node = entry.node;
      const allocated = m.allocated.has(node.id);
      const voc = node.vocation !== undefined ? VOCATIONS[node.vocation] : undefined;
      const gateOpen = node.vocation === undefined || vocationGateOpen(m.allocated, node.vocation);
      const dealClaimed = node.choice ? choiceDealClaimant(node, m.choices, PASSIVE_NODES) : null;
      const dealSpent = dealClaimed !== null && choiceGroupOf(node)?.deal === 'first';
      const clusterLocked = dealClaimed !== null && choiceGroupOf(node)?.deal === 'sole';
      const available = refundMode ? (allocated && !!refundableSet?.has(node.id)) : nodeAllocatable.call(this, node, m, adjacency);
      const refundActive = refundMode && (allocated || available || !!voc);
      const nextKey = `${allocated ? 1 : 0}${available ? 1 : 0}${gateOpen ? 1 : 0}${dealSpent ? 1 : 0}${clusterLocked ? 1 : 0}${refundActive ? 1 : 0}`;
      if (nextKey === entry.stateKey) continue;
      entry.stateKey = nextKey;
      anyNodePatched = true;
      cache.astrolabe?.ink.invalidate(entry.circle);

      const fill = refundMode && available ? '#9963bd'
        : allocated ? (voc?.color ?? (node.kind === 'choice' ? '#8a68c8' : '#c8a84b'))
        : node.kind === 'keystone' ? '#5a2a3a'
        : node.kind === 'notable' ? '#3a3a5a'
        : node.kind === 'attr' ? '#2a4a3a'
        : node.kind === 'vocation' ? '#241f33'
        : node.kind === 'choice' ? '#33244a'
        : '#26262e';
      const stroke = refundMode ? (available ? '#cf92f0' : '#4a4a5e')
        : node.kind === 'vocation' ? (voc?.color ?? '#ffe9a0')
        : allocated ? (available ? '#e6d8ff' : '#ffe9a0')
        : available ? (node.kind === 'choice' ? '#cbb8f0' : '#d8d4c8')
        : voc && !gateOpen ? VOCATION_LAYOUT_CFG.lockedStroke
        : voc ? VOCATION_LAYOUT_CFG.inactiveStroke : '#4a4a5e';

      entry.circle.setAttribute('fill', fill);
      entry.circle.setAttribute('stroke', stroke);
      if (node.choice && !dealSpent) entry.circle.setAttribute('stroke-dasharray', '4 3');
      else entry.circle.removeAttribute('stroke-dasharray');
      if (clusterLocked) entry.circle.setAttribute('opacity', '0.45');
      else entry.circle.removeAttribute('opacity');
      entry.circle.classList.toggle('available', available);
      entry.circle.classList.toggle('allocated', allocated);

      if (entry.g) {
        if (clusterLocked) entry.g.setAttribute('opacity', '0.45');
        else entry.g.removeAttribute('opacity');
        const visual = resolvePassiveNodeVisual({
          id: node.id, kind: node.kind, node,
          group: node.vocation ? 'vocation:' + node.vocation : undefined,
          localId: node.vocation ? node.id.slice(('voc_' + node.vocation + '_').length) : node.id,
        });
        if (visual) {
          parserSvg.innerHTML = passiveNodeArt(node.x, node.y, passiveTreeNodeRadius(node), visual, {
            allocated, available, locked: !gateOpen, choice: !!node.choice && !dealSpent, refund: refundMode && available, keystone: node.kind === 'keystone',
          });
          const oldArt = entry.g.querySelector('.passive-node-art');
          const nextArt = parserSvg.firstElementChild;
          if (oldArt && nextArt) oldArt.replaceWith(nextArt);
        }
      }
    }
    if (anyNodePatched) cache.stage?.invalidateOverview();
    if (astrolabeOpen) updateRingButtons();
    this.applyTreeSearch();
    refreshPassiveRouteHighlightOverlay(this.passiveTree);
    if (revealFrom) cache.astrolabe?.reveal(revealFrom, syncedBox);
    cache.astrolabe?.sync(ringRot);
    if (astrolabeOpen && !astrolabeWhy) cache.astrolabe?.ink.warm();
    if (!prewarm) this.artsEngraving.drawPassives(seat);
    return;
  }

  // Release any reference to an outgoing SVG before replacing innerHTML so GC can collect it immediately.
  this.cancelPendingTreePrewarm();
  cache?.stage?.destroy();
  cache?.astrolabe?.destroy();
  this.passiveTreeDomCache = null;
  this.treeViewportInteractive = false;

  const edgeLayers = new AstrolabeLayers(layered), nodeLayers = new AstrolabeLayers(layered);
  const nodeStateKeys = new Map<string, string>();
  const refundableSet = refundMode ? getPassiveRefundCache.call(this, seat, m, ringRot, adjacency).refundable : null;
  let skelMap: Map<string, boolean>;

  if (!DEV.passiveTreeEditor) {
    const staticGraph = getStaticRealmGraph.call(this, this.treeRealm);
    skelMap = staticGraph.skelMap;
    const emitStdEdge = (e: typeof staticGraph.stdEdges[number], active: boolean) => {
      const route = staticGraph.passiveRoutes.get(e.routeKey);
      const markup = !active ? e.inactiveHtml : (route ? passiveTreeRouteArt(route, true, e.skel)
        : `<line x1="${e.a.x}" y1="${e.a.y}" x2="${e.b.x}" y2="${e.b.y}"
          data-a="${e.a.id}" data-b="${e.b.id}"
          stroke="${PASSIVE_TREE_ROUTE_CFG.active}" stroke-width="3"/>`);
      const ra = layered ? starNodeRing(e.a) : 0, rb = layered ? starNodeRing(e.b) : 0;
      edgeLayers.add(markup, Math.min(ra, rb), ra !== rb, mainStar ? (e.a.x + e.b.x) * 0.5 : undefined, mainStar ? (e.a.y + e.b.y) * 0.5 : undefined);
    };
    // Z-order: inactive cluster/bridge web -> inactive skeleton -> active allocated paths on top.
    if (!layered && m.allocated.size <= 1) {
      edgeLayers.addChunks(staticGraph.inactiveEdgeChunks);
    } else {
      for (let i = 0; i < staticGraph.stdEdges.length; i++) {
        const e = staticGraph.stdEdges[i];
        if (!(m.allocated.has(e.a.id) && m.allocated.has(e.b.id))) emitStdEdge(e, false);
      }
      if (m.allocated.size > 1) {
        for (let i = 0; i < staticGraph.stdEdgesByKey.length; i++) {
          const e = staticGraph.stdEdgesByKey[i];
          if (m.allocated.has(e.a.id) && m.allocated.has(e.b.id)) emitStdEdge(e, true);
        }
      }
    }
    for (let i = 0; i < staticGraph.stdNodes.length; i++) {
      const node = staticGraph.stdNodes[i];
      const circles = renderPassiveNodeMarkup.call(this, node, m, adjacency, refundMode, refundableSet, nodeStateKeys);
      nodeLayers.add(circles, layered ? starNodeRing(node) : 0, false, mainStar ? node.x : undefined, mainStar ? node.y : undefined);
    }
  } else {
    const visibleNode = (n: PassiveNode): boolean =>
      realmIdOf(n) === this.treeRealm && n.vocation === undefined;
    const drawnEdges = new Set<string>();
    const isSkelNode = (n: PassiveNode): boolean => n.kind === 'start' || n.kind === 'attr' || n.id.startsWith('node_');
    const stdEdges: { a: PassiveNode; b: PassiveNode; active: boolean; skel: boolean; len: number; key: string }[] = [];
    for (const node of Object.values(PASSIVE_NODES)) {
      if (!visibleNode(node)) continue;
      for (const other of PASSIVE_ADJACENCY[node.id] ?? []) {
        const b = PASSIVE_NODES[other];
        if (!b || !visibleNode(b)) continue;
        const key = node.id < other ? `${node.id}|${other}` : `${other}|${node.id}`;
        if (drawnEdges.has(key)) continue;
        drawnEdges.add(key);
        stdEdges.push({ a: node, b, active: m.allocated.has(node.id) && m.allocated.has(other), skel: isSkelNode(node) && isSkelNode(b), len: Math.hypot(b.x - node.x, b.y - node.y), key });
      }
    }
    stdEdges.sort((u, v) => {
      const tu = u.active ? 2 : u.skel ? 1 : 0, tv = v.active ? 2 : v.skel ? 1 : 0;
      if (tu !== tv) return tu - tv;
      return tu === 0 ? (v.len - u.len) || u.key.localeCompare(v.key) : u.key.localeCompare(v.key);
    });
    skelMap = new Map(stdEdges.map(e => [passiveRouteKey(e.a.id, e.b.id), e.skel]));
    for (const { a, b, active } of stdEdges) {
      const markup = `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"
        data-a="${a.id}" data-b="${b.id}"
        stroke="${active ? PASSIVE_TREE_ROUTE_CFG.active : PASSIVE_TREE_ROUTE_CFG.inactive}" stroke-width="${active ? 3 : 1.5}"/>`;
      edgeLayers.add(markup, 0, false, undefined, undefined);
    }
    for (const node of Object.values(PASSIVE_NODES)) {
      if (!visibleNode(node)) continue;
      const circles = renderPassiveNodeMarkup.call(this, node, m, adjacency, refundMode, refundableSet, nodeStateKeys);
      nodeLayers.add(circles, 0, false, undefined, undefined);
    }
  }

  const { vocEdgesHtml, vocGatesHtml, vocNodesHtml } = buildVocationConstellationHtml.call(this, this.treeRealm, m, adjacency, refundMode, refundableSet, nodeStateKeys,
  );
  const tracksHtml = astrolabeOpen ? astrolabeTracks() : '';
  const slicePrewarm = prewarm && !DEV.passiveTreeEditor && typeof requestAnimationFrame === 'function';
  const inlineSvgBody = slicePrewarm
    ? ''
    : `${tracksHtml}<g data-vocation-edges>${vocEdgesHtml}</g>${edgeLayers.html()}<g data-vocation-gates>${vocGatesHtml}</g>${nodeLayers.html()}<g data-vocation-nodes>${vocNodesHtml}</g>`;

  const realmTabs = realms.length > 1 ? `<div class="realm-tabs">${realms.map(r => `
    <button class="realm-tab ${r.id === this.treeRealm ? 'active' : ''}" data-realm="${r.id}"
      style="--realm-color:${r.color ?? '#c8a84b'}" title="${esc(r.blurb ?? '')}">${esc(r.label)}</button>`).join('')}</div>` : '';
  this.passiveTree.innerHTML = `
    ${this.closeGlyphHtml()}<h2>✧ Passive Tree<span data-tree-heading-points>${passivePoints}</span></h2>
    <div class="tree-tools">
      ${DEV.passiveTreeEditor ? '' : `<div class="tree-window-controls" role="group" aria-label="Tree window">
        <label><input type="checkbox" data-tree-window-default>Open full screen by default</label>
        <button type="button" data-tree-window aria-controls="tree-svg"></button>
      </div>`}
      <div class="build-tree-tools">
        ${realmTabs}
        <span data-tree-chips${treeChips ? '' : ' style="display:none"'}>${treeChips}</span>
        ${!DEV.passiveTreeEditor && FONT_CFG.passiveRespec.enabled ? `<button data-passive-refund-mode aria-pressed="${refundMode}"
          ${refundWhy ? 'disabled' : ''} title="${esc(refundWhy ?? 'Return a whole node and its choices to their original point pool.')}"
          style="color:#cf92f0">${refundMode ? 'Finish refunding' : 'Refund at Font'}</button>` : ''}
        ${astrolabeOpen ? astrolabeControls() : ''}
        <input id="tree-search" class="tree-search" type="text" placeholder="search nodes…"
          value="${esc(this.treeSearch)}" title="Matches node names, descriptions, and granted lines — hits glow, the rest dims.">
        <span id="tree-search-n" class="tree-search-n"></span>
        <span class="tree-zoom-grp">
          <button class="tree-zoom" data-tz="out" title="zoom out">−</button>
          <button class="tree-zoom" data-tz="reset" title="reset zoom">${zPct}%</button>
          <button class="tree-zoom" data-tz="in" title="zoom in">＋</button>
        </span>
        <span data-tree-status>${statusText}</span>
      </div>
    </div>
    <div class="tree-viewport" style="aspect-ratio:${this.treeBox.w} / ${this.treeBox.h}"><canvas class="tree-panzoom-backdrop" aria-hidden="true"></canvas><svg viewBox="${viewBox}" id="tree-svg" style="cursor:var(--cursor-grab, grab);touch-action:none;--passive-hover-brightness:${PASSIVE_TREE_ROUTE_CFG.hoverBrightness};--passive-hover-duration:${PASSIVE_TREE_ROUTE_CFG.hoverDurationMs}ms">${passiveTreeArtSvg(passiveTreeArtContext, PASSIVE_NODES[classStartNode(m.classDef.id)], this.treeRealm, !!DEV.passiveTreeEditor)}${inlineSvgBody}</svg><svg viewBox="${viewBox}" id="tree-hover-svg" class="tree-hover-overlay" style="--passive-hover-brightness:${PASSIVE_TREE_ROUTE_CFG.hoverBrightness};--passive-hover-duration:${PASSIVE_TREE_ROUTE_CFG.hoverDurationMs}ms" aria-hidden="true"></svg><div class="tree-pan-shield" aria-hidden="true"></div></div>`;
  decorateInventoryPanel(this.passiveTree);
  this.passiveTree.querySelector('[data-tree-window]')?.addEventListener('click', () => {
    const owner = this.panelSeat(this.passiveTree).id;
    if (this.treeFullWindow) {
      if (this.inventoryPages.request('passives', owner, 'show')) {
        this.treeOpener = null;
        focusTreeWindowButton.call(this);
      }
    } else maximizeTree.call(this, owner);
  });
  this.passiveTree.querySelector<HTMLInputElement>('[data-tree-window-default]')?.addEventListener('change', e => {
    this.getSettings().passiveTreeFullWindow = (e.currentTarget as HTMLInputElement).checked;
    this.saveSettings();
  });
  if (astrolabeOpen) updateRingButtons();

  // THE TREE LENS: typing filters LIVE via class toggles on the standing
  // circles (never a re-render — the input keeps its focus); a refresh
  // re-applies the sticky query to the fresh SVG below.
  const searchEl = this.passiveTree.querySelector<HTMLInputElement>('#tree-search');
  searchEl?.addEventListener('input', () => {
    this.treeSearch = searchEl.value;
    this.applyTreeSearch();
    this.passiveTreeDomCache?.stage?.invalidateOverview();
    const astrolabe = this.passiveTreeDomCache?.astrolabe;
    astrolabe?.ink.invalidate();
    if (astrolabe?.moving) astrolabe.ink.show();
  });

  // Disabled buttons don't dispatch click. Answer pointer contact without
  // enabling the control, submitting a turn, or rotating the live topology.
  const refundButton = this.passiveTree.querySelector<HTMLButtonElement>('[data-passive-refund-mode]');
  const currentTree = () => this.treeOpen && this.getWorld() === world && this.panelSeat(this.passiveTree) === seat;
  refundButton?.addEventListener('pointerdown', e => {
    if (e.button === 0 && refundButton.disabled)
      this.starBlockMotion.show(this.passiveTree, refundButton, world.starServiceBlock(seat, false) ?? 'sealed', currentTree);
  });
  refundButton?.addEventListener('click', () => {
    const blocked = world.starServiceBlock(seat, false);
    if (blocked) {
      this.starBlockMotion.show(this.passiveTree, refundButton, blocked, currentTree);
      return;
    }
    this.starBlockMotion.stop();
    this.treeRefundMode = !this.treeRefundMode;
    this.refreshTree();
  });
  this.passiveTree.querySelectorAll<HTMLButtonElement>('.tree-ring-btn').forEach(btn => {
    const band = btn.dataset.ringBand as StarRingBand;
    const delta = Number(btn.dataset.ringDelta) as -1 | 1;
    const show = (kind: import('../../engine/passiveRefund').StarBlock) =>
      this.starBlockMotion.show(this.passiveTree, btn, kind, currentTree, { band, delta });
    const reason = () => world.starServiceBlock(seat, true)
      ?? (canRotateStarRing(seat.meta, band, delta).refusal ? 'strand' : undefined);
    btn.addEventListener('pointerdown', e => {
      if (e.button === 0 && btn.disabled) show(reason() ?? 'sealed');
    });
    btn.addEventListener('click', () => {
      this.starBlockMotion.stop();
      const old = world.lastStarBlock.get(seat);
      world.requestMeta({ t: 'rotateStarRing', band, delta });
      if (!world.clientActionHook) this.refreshTree();
      const reply = world.lastStarBlock.get(seat);
      const kind = world.clientActionHook ? reason() : reply !== old ? reply?.kind : undefined;
      if (kind) show(kind);
    });
  });

  // In EDITOR mode, clicks SELECT nodes (the editor wires that up) — skip the
  // play-mode allocate handler so the two don't fight over the same click.
  // Realm tab clicks re-aim the whole panel at that constellation.
  this.passiveTree.querySelectorAll<HTMLButtonElement>('.realm-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.realm === this.treeRealm) return;
      this.treeRealm = btn.dataset.realm ?? MAIN_REALM;
      this.centerTreeOnStart();
      this.refreshTree();
    });
  });
  const svg = this.passiveTree.querySelector<SVGSVGElement>('#tree-svg');
  if (!DEV.passiveTreeEditor && svg) {
    this.passiveTree.classList.add('tree-warm');
    svg.addEventListener('click', (e) => {
      const el = (e.target as Element).closest?.<SVGCircleElement>('.tree-node');
      if (!el) return;
      if (!el.classList.contains(this.treeRefundMode ? 'allocated' : 'available')) return;
      activateTreeNode.call(this, el);
    });
    // Single-pass top-level sibling indexing: visits only the ~7,850 route &
    // node groups without descending into the ~43,500 inner .passive-node-art
    // paths, and simultaneously pre-seeds route highlights + proximity buckets.
    const routeMap = new Map<string, PassiveRouteView>();
    const baseSearchEdges: SVGElement[] = [];
    const seams: { baseA: string; baseB: string; route: PassiveRouteView }[] = [];
    const nodeMap = new Map<string, { stateKey: string; g: Element | null; circle: SVGCircleElement; node: PassiveNode }>();
    let firstNodeEl: Element | null = null;

    const indexGroupChildren = (host: Element, inSeam: boolean, topLevelOfSvg: boolean): void => {
      for (let el = host.firstElementChild; el; el = el.nextElementSibling) {
        if (el.classList.contains('passive-tree-route')) {
          const g = el as SVGGElement;
          const a = g.dataset.a ?? '', b = g.dataset.b ?? '';
          const backing = g.firstElementChild as SVGPathElement | null;
          const face = backing?.nextElementSibling as SVGPathElement | null;
          if (!a || !b || !backing || !face) continue;
          const key = passiveRouteKey(a, b);
          const entry = { a, b, active: m.allocated.has(a) && m.allocated.has(b), skel: !!skelMap.get(key), g, backing, face };
          routeMap.set(key, entry);
          baseSearchEdges.push(g);
          if (inSeam) seams.push({ baseA: a, baseB: b, route: entry });
        } else if (el.classList.contains('passive-node-visual')) {
          if (!firstNodeEl && topLevelOfSvg) firstNodeEl = el;
          const circle = el.firstElementChild as SVGCircleElement | null;
          const nid = circle?.dataset.node;
          const node = nid ? PASSIVE_NODES[nid] : undefined;
          if (!circle || !nid || !node || node.vocation !== undefined) continue;
          nodeMap.set(nid, { stateKey: nodeStateKeys.get(nid) ?? '', g: el, circle, node });
        } else if (el.classList.contains('tree-node')) {
          if (!firstNodeEl && topLevelOfSvg) firstNodeEl = el;
          const circle = el as SVGCircleElement;
          const nid = circle.dataset.node;
          const node = nid ? PASSIVE_NODES[nid] : undefined;
          if (!nid || !node || node.vocation !== undefined) continue;
          nodeMap.set(nid, { stateKey: nodeStateKeys.get(nid) ?? '', g: null, circle, node });
        } else if (el.tagName === 'line' && el.hasAttribute('data-a') && el.hasAttribute('data-b')) {
          baseSearchEdges.push(el as SVGElement);
        } else if (topLevelOfSvg && el.hasAttribute('data-vocation-nodes') && !firstNodeEl) {
          firstNodeEl = el;
        } else if (
          el.tagName === 'g' &&
          !el.classList.contains('passive-tree-art') &&
          !el.hasAttribute('data-vocation-edges') &&
          !el.hasAttribute('data-vocation-gates') &&
          !el.hasAttribute('data-vocation-nodes') &&
          !el.hasAttribute('data-star-track')
        ) {
          indexGroupChildren(el, inSeam || el.hasAttribute('data-star-seam'), false);
        }
      }
    };

    const finalizeMountedSvg = (immediateLock: boolean): void => {
      if (!firstNodeEl) {
        firstNodeEl = svg.querySelector(':scope > [data-vocation-gates]')?.nextElementSibling ?? null;
      }
      const { vocationEdges, vocationGates } = indexVocationElements.call(this, svg, m, nodeStateKeys, nodeMap);
      const searchEdges = vocationEdges.length ? [...baseSearchEdges, ...vocationEdges.map(e => e.g)] : baseSearchEdges;
      const highlightNodeById = new Map<string, Element>();
      const allCircles: SVGCircleElement[] = [];
      for (const [nid, entry] of nodeMap) {
        highlightNodeById.set(nid, entry.circle);
        allCircles.push(entry.circle);
      }
      seedPassiveRouteHighlights(svg, searchEdges, highlightNodeById);
      seedTreeProximityCircles(svg, '.tree-node', allCircles, layered);

      const viewportEl = svg.parentElement as HTMLElement | null;
      const backdropEl = viewportEl?.querySelector<HTMLCanvasElement>(':scope > .tree-panzoom-backdrop') ?? null;
      const stage = viewportEl ? new TreeViewportStage(viewportEl, svg, backdropEl, viewBoxRect) : undefined;

      this.passiveTreeDomCache = {
        key: structKey,
        artStamp: this.passiveTreeArtStamp,
        vocationsKey,
        layered,
        svg,
        owner: seat, rotation: ringRot, seams,
        stage,
        astrolabe: layered ? new PassiveAstrolabe(svg, ringRot) : undefined,
        firstNodeEl,
        nodes: nodeMap,
        routes: routeMap,
        vocationEdges,
        vocationGates,
        baseSearchEdges,
        searchEdges,
      };
      this.applyTreeSearch();
      if (astrolabeOpen && !astrolabeWhy) {
        this.passiveTreeDomCache.astrolabe?.ink.warm();
      }
      if (ringRot.middle || ringRot.outer) {
        syncAstrolabeRoutes.call(this, this.passiveTreeDomCache, ringRot);
        patchPassiveRouteStates.call(this, this.passiveTreeDomCache, m.allocated);
        this.applyTreeSearch();
      }
    };

    if (slicePrewarm) {
      const stagingSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      const directStaging = (): Element => stagingSvg;
      const slices: (AstrolabeMountSlice & { index: boolean })[] = [];
      if (tracksHtml) slices.push({ ensureParent: directStaging, html: tracksHtml, inSeam: false, index: false });
      slices.push({ ensureParent: directStaging, html: `<g data-vocation-edges>${vocEdgesHtml}</g>`, inSeam: false, index: false });
      for (const s of edgeLayers.mountPlan(stagingSvg)) slices.push({ ...s, index: true });
      slices.push({ ensureParent: directStaging, html: `<g data-vocation-gates>${vocGatesHtml}</g>`, inSeam: false, index: false });
      for (const s of nodeLayers.mountPlan(stagingSvg)) slices.push({ ...s, index: true });
      slices.push({ ensureParent: directStaging, html: `<g data-vocation-nodes>${vocNodesHtml}</g>`, inSeam: false, index: false });

      const parserWrap = document.createElement('div');
      const consume = (slice: AstrolabeMountSlice & { index: boolean }): void => {
        const targetParent = slice.ensureParent();
        if (!slice.html) return;
        parserWrap.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg">${slice.html}</svg>`;
        const parsedSvg = parserWrap.firstElementChild as SVGSVGElement | null;
        if (!parsedSvg) return;
        if (slice.index) indexGroupChildren(parsedSvg, slice.inSeam, targetParent === stagingSvg);
        const frag = document.createDocumentFragment();
        frag.append(...parsedSvg.childNodes);
        targetParent.appendChild(frag);
      };

      this.pendingTreePrewarmSvg = svg;
      this.pendingTreePrewarmSlices = slices;
      this.pendingTreePrewarmCursor = 0;
      this.pendingTreePrewarmConsume = consume;
      this.pendingTreePrewarmFinalize = (immediateLock: boolean) => {
        const frag = document.createDocumentFragment();
        frag.append(...stagingSvg.childNodes);
        svg.appendChild(frag);
        finalizeMountedSvg(immediateLock);
      };

      const stepPrewarm = (): void => {
        this.pendingTreePrewarmTimer = 0;
        if (this.pendingTreePrewarmSvg !== svg || !svg.isConnected) {
          this.cancelPendingTreePrewarm();
          return;
        }
        if (this.pendingTreePrewarmCursor < this.pendingTreePrewarmSlices.length) {
          const t0 = performance.now();
          while (this.pendingTreePrewarmCursor < this.pendingTreePrewarmSlices.length) {
            consume(this.pendingTreePrewarmSlices[this.pendingTreePrewarmCursor++]);
            if (performance.now() - t0 >= 4.0) break;
          }
          this.pendingTreePrewarmTimer = window.setTimeout(stepPrewarm, 8);
          return;
        }
        const finalize = this.pendingTreePrewarmFinalize;
        this.cancelPendingTreePrewarm();
        finalize?.(false);
      };
      this.pendingTreePrewarmTimer = window.setTimeout(stepPrewarm, 8);
    } else {
      indexGroupChildren(svg, false, true);
      finalizeMountedSvg(true);
    }
  } else {
    this.passiveTree.classList.remove('tree-warm');
    this.passiveTreeDomCache = null;
    if (svg) invalidateTreeProximity(svg);
    this.applyTreeSearch();
  }
  // Wheel-zoom + drag-pan + zoom buttons — BOTH modes. In editor mode the
  // pan and the editor's node-drag are disjoint by construction: pans
  // ignore '.tree-node' targets, node-drags start only on them.
  wireTreeControls.call(this);
  if (!prewarm && !DEV.passiveTreeEditor) this.artsEngraving.drawPassives(seat);
  // Let the DEV passive-tree editor re-attach its handlers to the new SVG.
  this.onTreeRender?.();
}

function activateTreeNode(this: UI, el: SVGCircleElement): void {
  if (this.passiveTreeDomCache?.astrolabe?.moving) return;
  const world = this.getWorld();
  const m = this.panelSeat(this.passiveTree).meta;
  const node = PASSIVE_NODES[el.dataset.node!];
  if (this.treeRefundMode) {
    const seat = this.panelSeat(this.passiveTree), id = el.dataset.node!;
    const old = world.lastStarBlock.get(seat);
    this.starBlockMotion.stop();
    world.requestMeta({ t: 'refundPassive', nodeId: id });
    this.refreshTree();
    this.refreshCharSheet();
    hideTooltip();
    const reply = world.lastStarBlock.get(seat);
    const resolve = (key: string) => this.passiveTree.querySelector<SVGCircleElement>(`.tree-node[data-node="${CSS.escape(key)}"]`);
    const target = reply && reply !== old && resolve(id);
    if (target && reply) this.starBlockMotion.show(this.passiveTree, target, reply.kind,
      () => this.treeOpen && this.getWorld() === world && this.panelSeat(this.passiveTree) === seat,
      undefined, reply.dependent ? resolve(reply.dependent) : null);
    return;
  }
  if (node?.choice && !choiceDealSpent(node, m.choices, PASSIVE_NODES)) { openChoicePopup.call(this, node, el); return; }
  world.requestMeta({ t: 'allocate', nodeId: el.dataset.node! });
  this.refreshTree();
  this.refreshCharSheet();
}

/** Everything a passive node SAYS, lowercased for THE TREE LENS: its name,
 *  its description, every granted line (the tooltip's own formatter), its
 *  attribute grants, and its kind — so "fire", "totem", "keystone" or
 *  "strength" all find their nodes. */
function passiveNodeSearchText(this: UI, node: PassiveNode): string {
  const cached = this.passiveSearchTextMemo.get(node);
  if (cached !== undefined) return cached;
  const parts: string[] = [node.name, node.description ?? '', node.kind];
  const clusterCap = node.id.match(/^(?:prep_)?(.+)_(?:entry|a|b|junction)$/)?.[1];
  if (clusterCap && PASSIVE_NODES[clusterCap]) parts.push(PASSIVE_NODES[clusterCap].name);
  if (node.graft) parts.push(node.graft.support, SUPPORTS[node.graft.support]?.description ?? '');
  for (const mo of node.mods ?? []) parts.push(formatModLine(mo, mo.value));
  const detailRows = PASSIVE_NODE_DETAILS[node.id];
  if (detailRows) {
    for (const r of detailRows) parts.push(r.label, r.value);
  }
  for (const k of Object.keys(node.attributes ?? {})) parts.push(k);
  for (const k of Object.keys(node.attributesPct ?? {})) parts.push(k);
  if (node.choice) parts.push('choice', choiceSearchText(node, id => {
    const support = SUPPORTS[id];
    return support ? `${support.name} ${support.description}` : '';
  }));
  const out = parts.join(' ').toLowerCase();
  this.passiveSearchTextMemo.set(node, out);
  return out;
}

/** Apply THE TREE LENS to the standing SVG: hits glow (`search-hit`), the
 *  rest dims under the svg-level `tree-searching` class, and the count
 *  chip speaks. Pure class toggles — cheap enough for every keystroke. */
export function applyTreeSearch(this: UI): void {
  const svg = this.passiveTree.querySelector<SVGSVGElement>('#tree-svg');
  if (!svg) return;
  const q = this.treeSearch.trim().toLowerCase();
  const wasSearching = svg.classList.contains('tree-searching');
  if (q.length === 0 && !wasSearching) {
    const n = this.passiveTree.querySelector<HTMLElement>('#tree-search-n');
    if (n) n.textContent = '';
    return;
  }
  svg.classList.toggle('tree-searching', q.length > 0);
  let hits = 0;
  const searchRouteIds = new Set<string>();
  const cache = this.passiveTreeDomCache?.svg === svg ? this.passiveTreeDomCache : null;
  if (cache) {
    for (const entry of cache.nodes.values()) {
      const hit = q.length > 0 && passiveNodeSearchText.call(this, entry.node).includes(q);
      if (entry.circle.classList.contains('search-hit') !== hit) entry.circle.classList.toggle('search-hit', hit);
      if (hit) { hits++; searchRouteIds.add(entry.node.id); }
    }
    for (const el of cache.searchEdges) {
      const nextOpacity = q && !searchRouteIds.has(el.dataset.a!) && !searchRouteIds.has(el.dataset.b!) ? '0.1' : '';
      if (el.style.opacity !== nextOpacity) el.style.opacity = nextOpacity;
    }
  } else {
    const roots: ParentNode[] = [svg];
    for (const root of roots) root.querySelectorAll<SVGCircleElement>('.tree-node').forEach(el => {
      const node = PASSIVE_NODES[el.dataset.node ?? ''];
      const hit = q.length > 0 && !!node && passiveNodeSearchText.call(this, node).includes(q);
      el.classList.toggle('search-hit', hit);
      if (hit) { hits++; searchRouteIds.add(node.id); }
    });
    for (const root of roots) root.querySelectorAll<SVGElement>('.passive-tree-route,.vocation-tree-edge[data-a],:scope > line[data-a][data-b]').forEach(el => {
      el.style.opacity = q && !searchRouteIds.has(el.dataset.a!) && !searchRouteIds.has(el.dataset.b!) ? '0.1' : '';
    });
  }
  const n = this.passiveTree.querySelector<HTMLElement>('#tree-search-n');
  if (n) n.textContent = q ? `${hits} hit${hits === 1 ? '' : 's'}` : '';
}

export function stopTreeResize(this: UI): void {
  if (this.treeResizeRaf) {
    cancelAnimationFrame(this.treeResizeRaf);
    this.treeResizeRaf = 0;
  }
  this.treeResizeObserver?.disconnect();
  this.observedTreeSvg = undefined;
}

function syncTreeWindowControls(this: UI, svg: SVGSVGElement): string | null {
  const full = this.treeFullWindow;
  this.lastTreeFullWindow = full;
  const button = this.passiveTree.querySelector<HTMLButtonElement>('[data-tree-window]');
  if (button) {
    const nextText = full ? 'Restore' : 'Maximize';
    const nextLabel = full ? 'Restore docked passive tree' : 'Maximize passive tree';
    const nextHint = full ? 'Return the tree to Inventory' : 'Use the entire game window';
    if (button.textContent !== nextText) button.textContent = nextText;
    if (button.getAttribute('aria-label') !== nextLabel) button.setAttribute('aria-label', nextLabel);
    if (button.dataset.uiHint !== nextHint) button.dataset.uiHint = nextHint;
    if (button.hasAttribute('title')) button.removeAttribute('title');
  }
  const preference = this.passiveTree.querySelector<HTMLInputElement>('[data-tree-window-default]');
  const nextChecked = this.getSettings().passiveTreeFullWindow;
  if (preference && preference.checked !== nextChecked) preference.checked = nextChecked;
  if (this.treeOpen && svg !== this.observedTreeSvg) {
    this.stopTreeResize();
    this.observedTreeSvg = svg;
    this.treeResizeObserver ??= new ResizeObserver(() => {
      if (this.treeResizeRaf) return;
      this.treeResizeRaf = requestAnimationFrame(() => {
        this.treeResizeRaf = 0;
        const current = this.observedTreeSvg;
        if (!current || !this.treeOpen || (!this.treeFullWindow && !this.folioDrawn(this.passiveTree))) return;
        const cache = this.passiveTreeDomCache?.svg === current ? this.passiveTreeDomCache : null;
        cache?.stage?.invalidateViewportSize();
        const rect = treeViewBoxRect.call(this);
        const box = formatTreeViewBox.call(this, rect);
        if (box !== current.getAttribute('viewBox') || current.style.transform !== '') {
          if (cache?.stage) cache.stage.commitViewBox(rect, box);
          else {
            current.setAttribute('viewBox', box);
            current.parentElement?.querySelector(':scope > #tree-hover-svg')?.setAttribute('viewBox', box);
          }
          this.closeChoicePopup();
          hideTooltip();
        }
      });
    });
    // SVG resize observations follow the artwork's bounds. The HTML viewport
    // changes with the window, UI scale and wrapped toolbar.
    this.treeResizeObserver.observe(svg.parentElement!);
    const rect = treeViewBoxRect.call(this);
    const box = formatTreeViewBox.call(this, rect);
    const cache = this.passiveTreeDomCache?.svg === svg ? this.passiveTreeDomCache : null;
    if (cache?.stage) cache.stage.commitViewBox(rect, box);
    else {
      svg.setAttribute('viewBox', box);
      svg.parentElement?.querySelector(':scope > #tree-hover-svg')?.setAttribute('viewBox', box);
    }
    return box;
  }
  return null;
}

/** Expand the available field of view on the long axis, at a uniform scale. */
function treeViewportBox(this: UI): { w: number; h: number } {
  const b = this.treeBox;
  if (!this.treeOpen) return b;
  const stage = this.passiveTreeDomCache?.stage;
  const size = stage
    ? stage.captureViewportSize()
    : (this.passiveTree.querySelector('.tree-viewport') ?? this.passiveTree.querySelector('#tree-svg'))?.getBoundingClientRect();
  if (!size?.width || !size.height) return b;
  const units = Math.max(b.w / size.width, b.h / size.height);
  return { w: size.width * units, h: size.height * units };
}

function treeViewBoxRect(this: UI): ViewBoxRect {
  const b = this.treeBox;
  // Deeper than the map — the tree is dense; deeper still for the EDITOR,
  // whose box spans the whole 6000-unit authoring canvas.
  const z = clamp(this.treeZoom, 1, DEV.passiveTreeEditor ? 16 : 8);
  this.treeZoom = z;
  const viewport = treeViewportBox.call(this);
  const vw = viewport.w / z, vh = viewport.h / z;
  // Both presentations permit the same camera centers when switching or resizing.
  const maxPanX = (b.w - b.w / z) / 2, maxPanY = (b.h - b.h / z) / 2;
  const px = clamp(this.treePan.x, -maxPanX, maxPanX);
  const py = clamp(this.treePan.y, -maxPanY, maxPanY);
  this.treePan.x = px; this.treePan.y = py;
  const cx = b.minX + b.w / 2 + px, cy = b.minY + b.h / 2 + py;
  return { x: cx - vw / 2, y: cy - vh / 2, w: vw, h: vh };
}

function formatTreeViewBox(this: UI, r: ViewBoxRect): string {
  return `${r.x.toFixed(1)} ${r.y.toFixed(1)} ${r.w.toFixed(1)} ${r.h.toFixed(1)}`;
}

/** THE REACH (both trees): resolve a click on EMPTY tree ground to the node
 *  it meant — the node the hover card is anchored to (TIP_ANCHOR_CLASS:
 *  drawn == allocated, the card and the click agree by construction),
 *  else the nearest node within TREE_REACH_PX. A direct hit on a node
 *  answers null: its own click handler already ran. The caller decides
 *  what a non-allocatable resolve does (nothing — its card already says
 *  why). Sized so a thumb on the pad, or a mouse a few pixels off a
 *  small circle, still lands the allocation. */
export function reachNode(this: UI, svg: SVGSVGElement, selector: string, e: MouseEvent): SVGElement | null {
  if ((e.target as Element).closest?.(selector)) return null;
  const anchored = svg.querySelector<SVGElement>(`${selector}.${TIP_ANCHOR_CLASS}`);
  if (anchored) return anchored;
  return nearestTreeTarget(svg, selector, e, TREE_REACH_PX);
}

/** Wire the tree's zoom buttons + wheel-zoom + drag-pan onto the freshly rendered
 *  SVG (listeners live on the re-created SVG, GC'd each refresh — no leak).
 *  wireTreeControls lets play-mode nodes join the shared click/pan gesture;
 *  only editor nodes keep their own position-drag behavior. Gesture rules
 *  live in attachPanZoom. Mirrors wireMapControls.
 *  THE REACH rides the helper's real-click hook: a click on empty ground within
 *  reach of an allocatable node allocates it (never in the editor — its clicks
 *  select). */
function wireTreeControls(this: UI): void {
  const svg = this.passiveTree.querySelector<SVGSVGElement>('#tree-svg');
  if (!svg) return;
  syncTreeWindowControls.call(this, svg);
  const lbl = this.passiveTree.querySelector<HTMLElement>('[data-tz="reset"]');
  const panShield = svg.parentElement?.querySelector<HTMLElement>(':scope > .tree-pan-shield') ?? null;
  const apply = (): void => {
    this.passiveTreeDomCache?.astrolabe?.endReveal();
    this.closeChoicePopup(); // pan/zoom slides the node out from under it
    const rect = treeViewBoxRect.call(this);
    const boxStr = formatTreeViewBox.call(this, rect);
    const cache = this.passiveTreeDomCache?.svg === svg ? this.passiveTreeDomCache : null;
    if (this.treeViewportInteractive && !DEV.passiveTreeEditor && cache?.stage && !cache.astrolabe?.moving) {
      const seat = this.panelSeat(this.passiveTree);
      const staticGraph = this.staticRealmGraphMemo.get(this.treeRealm) ?? null;
      cache.stage.applyInteractive(rect, boxStr, {
        realm: this.treeRealm,
        treeBox: this.treeBox,
        source: staticGraph,
        nodes: cache.nodes,
        seams: cache.seams,
        vocationEdges: cache.vocationEdges,
        allocated: seat.meta.allocated,
        vocations: seat.meta.vocations,
        rotation: cache.rotation,
        astrolabeOpen: !!cache.astrolabe,
        refundMode: this.treeRefundMode,
        searchQuery: this.treeSearch,
      });
    } else if (cache?.stage) {
      cache.stage.commitViewBox(rect, boxStr);
    } else {
      svg.setAttribute('viewBox', boxStr);
      svg.parentElement?.querySelector(':scope > #tree-hover-svg')?.setAttribute('viewBox', boxStr);
    }
    const nextZoomTxt = `${Math.round(this.treeZoom * 100)}%`;
    if (lbl && lbl.textContent !== nextZoomTxt) lbl.textContent = nextZoomTxt;
  };
  this.passiveTree.querySelectorAll<HTMLButtonElement>('.tree-zoom').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const tz = btn.dataset.tz;
      if (tz === 'in') this.treeZoom = clampZoom(this.treeZoom * PANZOOM_DEFAULTS.buttonFactor);
      else if (tz === 'out') this.treeZoom = clampZoom(this.treeZoom / PANZOOM_DEFAULTS.buttonFactor);
      else { this.treeZoom = 1; this.treePan = { x: 0, y: 0 }; }
      apply();
    });
  });
  attachPanZoom(svg, {
    getZoom: () => this.treeZoom,
    setZoom: (z) => { this.treeZoom = z; },
    panBy: (dx, dy) => { this.treePan.x += dx; this.treePan.y += dy; },
    box: () => treeViewportBox.call(this),
    apply,
    ignore: DEV.passiveTreeEditor ? '.tree-node' : undefined,
    preserveCursor: true,
    onPanDrag: DEV.passiveTreeEditor ? undefined : (active) => {
      if (panShield) panShield.style.pointerEvents = active ? 'auto' : 'none';
    },
    onPanPause: DEV.passiveTreeEditor ? undefined : () => {
      const cache = this.passiveTreeDomCache?.svg === svg ? this.passiveTreeDomCache : null;
      if (!cache?.stage || cache.astrolabe?.moving) return;
      const rect = treeViewBoxRect.call(this);
      cache.stage.settleViewBox(rect, formatTreeViewBox.call(this, rect));
    },
    viewportSize: DEV.passiveTreeEditor ? undefined : () => {
      const stage = this.passiveTreeDomCache?.svg === svg ? this.passiveTreeDomCache.stage : undefined;
      if (stage) return stage.captureViewportSize();
      const r = (svg.parentElement ?? svg).getBoundingClientRect();
      return { width: r.width, height: r.height };
    },
    onViewportGesture: DEV.passiveTreeEditor ? undefined : (active) => {
      this.treeViewportInteractive = active;
      const cache = this.passiveTreeDomCache?.svg === svg ? this.passiveTreeDomCache : null;
      if (active) {
        hideTooltip();
        cache?.stage?.invalidateViewportSize();
        cache?.stage?.captureViewportSize();
      } else if (cache?.stage) {
        const rect = treeViewBoxRect.call(this);
        cache.stage.settleViewBox(rect, formatTreeViewBox.call(this, rect));
      }
    },
    onClick: DEV.passiveTreeEditor ? undefined : (e) => {
      if (this.passiveTreeDomCache?.astrolabe?.moving) return;
      const el = this.reachNode(svg, '.tree-node', e);
      if (el?.classList.contains('available')) {
        activateTreeNode.call(this, el as SVGCircleElement);
      }
    },
  });
}

/** The ONE allocation-availability rule, shared by the tree render and the
 *  node tooltip: unallocated, adjacent to an allocated node, and payable
 *  from the right pool (vocation nodes also need their gate open).
 *  CHOICE NODES stay "available" while picks remain open — clicking deals
 *  the popup again; world.allocateNode holds the same line. */
function nodeAllocatable(this: UI, node: PassiveNode, m: World['meta'],
    adjacency = rotatedPassiveAdjacency(DEV.passiveTreeEditor ? undefined : m.ringRotations)): boolean {
  // Realm gates mirror world.allocateNode: the constellation must be open,
  // 'free' realms skip pathing, and the realm's own currency pays.
  const realm = realmOf(node);
  if (!realmOpen(realm, this.getWorld().ledger)) return false;
  const already = m.allocated.has(node.id);
  // THE DEAL LAW: a 'sole' cluster claimed at a sibling locks this node out
  // entirely; a 'first' deal spent elsewhere degrades it to plain pathing
  // (allocatable once, deals nothing — the shortcut lane).
  if (node.choice && choiceNodeLocked(node, m.choices, PASSIVE_NODES)) return false;
  const dealSpent = node.choice !== undefined && choiceDealSpent(node, m.choices, PASSIVE_NODES);
  if (already && !(node.choice && !dealSpent && nodeChoiceOpen(node, m.choices))) return false;
  if (!already && realm?.adjacency !== 'free'
    && !(adjacency[node.id] ?? []).some(n => m.allocated.has(n))) return false;
  const cost = node.choice && !dealSpent ? PASSIVE_CHOICE_CFG.pickCost : 1;
  if (node.vocation !== undefined) {
    return m.vocationPoints >= cost && vocationGateOpen(m.allocated, node.vocation);
  }
  const currency = realm?.currency ?? 'passive';
  return currency === 'passive' ? m.passivePoints >= cost : (m.realmPoints[currency] ?? 0) >= cost;
}

function passiveHoverStateKey(this: UI, seat: Seat, m: World['meta'], ringRot: StarRingRotations): string {
  let choiceKeys = 0, choiceTotal = 0;
  for (const k in m.choices) {
    const arr = m.choices[k];
    if (arr?.length) { choiceKeys++; choiceTotal += arr.length; }
  }
  const memo = this.passiveHoverKeyMemo;
  if (memo
    && memo.seatId === seat.id
    && memo.classId === m.classDef.id
    && memo.allocSize === m.allocated.size
    && memo.middle === ringRot.middle
    && memo.outer === ringRot.outer
    && memo.vocCount === m.vocations.length
    && memo.choiceKeys === choiceKeys
    && memo.choiceTotal === choiceTotal) {
    return memo.key;
  }
  let allocSig = '';
  for (const id of m.allocated) allocSig += id + ',';
  let choiceSig = '';
  for (const k in m.choices) {
    const arr = m.choices[k];
    if (arr?.length) choiceSig += `${k}:${arr.join('+')};`;
  }
  const key = `${seat.id}|${m.classDef.id}|${m.allocated.size}|${ringRot.middle}:${ringRot.outer}|${m.vocations.join(',')}|${allocSig}|${choiceSig}`;
  this.passiveHoverKeyMemo = {
    seatId: seat.id,
    classId: m.classDef.id,
    allocSize: m.allocated.size,
    middle: ringRot.middle,
    outer: ringRot.outer,
    vocCount: m.vocations.length,
    choiceKeys,
    choiceTotal,
    key,
  };
  return key;
}

function liveSummonBranchStamp(this: UI, nodeId: string, world: World, hero: World['player'], seat: Seat): string {
  let memo = this.liveSummonStampMemo;
  if (!memo || memo.world !== world || memo.time !== world.time || memo.hero !== hero) {
    let golemMask = 0;
    let beastStance = '';
    for (let i = 0; i < world.actors.length; i++) {
      const a = world.actors[i];
      if (a.dead || a.owner !== hero) continue;
      if (a.defId?.endsWith('_golem')) {
        for (let g = 0; g < GOLEM_INVOCATIONS.length; g++) {
          if (GOLEM_INVOCATIONS[g].monsterId === a.defId) golemMask |= (1 << g);
        }
      } else if (!beastStance && a.companion) {
        beastStance = a.standingOrder?.kind ?? 'stance:defensive';
      }
    }
    memo = this.liveSummonStampMemo = { world, time: world.time, hero, golemMask, beastStance };
  }
  if (nodeId === 'spec_golem_renewal') {
    let ownedMask = 0;
    for (let g = 0; g < GOLEM_INVOCATIONS.length; g++) {
      const sid = GOLEM_INVOCATIONS[g].skillId;
      if (seat.meta.knownSkills.has(sid) || hero.skills.some(s => s?.def.id === sid)) ownedMask |= (1 << g);
    }
    return `g:${ownedMask}:${memo.golemMask}`;
  }
  return `b:${memo.beastStance}`;
}

function getPassiveRefundCache(this: UI, seat: Seat,
    m: World['meta'],
    ringRot: StarRingRotations,
    adjacency: Record<string, string[]>): { key: string; refundable: Set<string>; refusals: Map<string, string | null> } {
  const key = passiveHoverStateKey.call(this, seat, m, ringRot);
  if (this.passiveRefundHoverCache && this.passiveRefundHoverCache.key === key) {
    return this.passiveRefundHoverCache;
  }
  const entry = {
    key,
    refundable: refundablePassiveIds(m, adjacency),
    refusals: new Map<string, string | null>(),
  };
  this.passiveRefundHoverCache = entry;
  return entry;
}

/** Dismiss the choice popup (idempotent). Every path that could slide the
 *  node out from under it — refresh, pan/zoom, panel close — calls this. */
export function closeChoicePopup(this: UI): void {
  if (this.choicePopupDismiss) {
    window.removeEventListener('pointerdown', this.choicePopupDismiss, true);
    this.choicePopupDismiss = null;
  }
  if (this.choicePopup) {
    clearInspection(this.choicePopup);
    this.choicePopup.remove();
    this.choicePopup = null;
  }
}

function openChoicePopup(this: UI, node: PassiveNode, el: SVGCircleElement): void {
  const world = this.getWorld();
  const m = this.panelSeat(this.passiveTree).meta;
  // Compute the node's screen anchor before mutating the DOM so opening a
  // popup never forces synchronous SVG layout over 48k passive tree elements.
  let anchorX = 0, anchorTop = 0, haveAnchor = false;
  const svg = el.ownerSVGElement;
  const rotated = !!(m.ringRotations?.middle || m.ringRotations?.outer);
  if (svg && !rotated) {
    let sr = this.treeSvgOrigin;
    if (!sr || !sr.width) {
      const r = svg.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) sr = this.treeSvgOrigin = { left: r.left, top: r.top, width: r.width, height: r.height };
    }
    const vb = (svg.getAttribute('viewBox') ?? '').trim().split(/[ ,]+/).map(Number);
    if (sr && sr.width > 0 && sr.height > 0 && vb.length === 4 && vb[2] > 0 && vb[3] > 0) {
      const scale = Math.min(sr.width / vb[2], sr.height / vb[3]);
      const ox = sr.left + (sr.width - vb[2] * scale) * 0.5;
      const oy = sr.top + (sr.height - vb[3] * scale) * 0.5;
      const nr = passiveTreeNodeRadius(node) * scale;
      anchorX = ox + (node.x - vb[0]) * scale;
      anchorTop = oy + (node.y - vb[1]) * scale - nr;
      haveAnchor = true;
    }
  }
  if (!haveAnchor) {
    const r = el.getBoundingClientRect();
    anchorX = r.left + r.width / 2;
    anchorTop = r.top;
  }
  this.closeChoicePopup();
  const group = choiceGroupOf(node);
  if (!group) return;
  const chosen = chosenOf(m.choices, node.id);
  const limit = choicePickLimit(node);
  const pool = node.vocation !== undefined ? m.vocationPoints : m.passivePoints;
  const canPay = pool >= PASSIVE_CHOICE_CFG.pickCost;

  // Choice grants retain their own names; graft mechanics come from the
  // real support at presentation time, without a data-registry import cycle.
  const choiceDescriptions = new Map(group.options.map(o => {
    const support = o.graft ? SUPPORTS[o.graft.support] : undefined;
    return [o.id, o.description + (support ? ` ${support.name}: ${support.description}` : o.graft ? ' Inscription unavailable.' : '')];
  }));
  const choiceAttributeBenefits = new Map(group.options.map(o => [o.id,
    Object.entries(o.attributes ?? {}).flatMap(([id, amount]) =>
      ATTRIBUTES[id as AttributeId]?.perPoint.map(mo => formatModLine(mo, mo.value * amount)) ?? []).join(' · '),
  ]));

  const pop = document.createElement('div');
  pop.className = 'choice-popup';
  pop.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.closeChoicePopup();
    }
  });
  pop.innerHTML = `
    <div class="choice-head">${esc(group.name)}
      <span class="choice-count">${chosen.length}/${limit} chosen${group.unique === 'character' ? ' · once per character' : ''}${
        group.deal === 'sole' ? ' · claims its whole cluster, sibling nodes lock'
        : group.deal === 'first' ? ' · only the first node deals, siblings become plain paths' : ''}</span>
      <input class="tree-search choice-search" type="search" placeholder="Search choices…" aria-label="Search passive choices" autocomplete="off">
      <span class="choice-search-count" aria-live="polite">${group.options.length} choices · refundable together at the Font</span></div>
    ${group.options.map(o => {
      const taken = chosen.includes(o.id);
      const why = taken ? null : choiceLockReason(node, o.id, m.choices, PASSIVE_NODES);
      const locked = taken || why !== null || !canPay;
      const note = taken ? '✓ chosen' : why !== null ? `✕ ${why}` : !canPay ? 'no points' : '';
      return `<button class="choice-opt${taken ? ' chosen' : ''}${locked ? ' locked' : ''}"
        data-tip="choice-opt" data-choice-group="${esc(group.id)}" data-opt="${esc(o.id)}" ${locked ? 'disabled' : ''}>
        <span class="opt-name">${esc(o.name)}</span>
        <span class="opt-desc">${esc(choiceDescriptions.get(o.id) ?? '')}</span>
        ${choiceAttributeBenefits.get(o.id) ? `<span class="opt-desc">${esc(choiceAttributeBenefits.get(o.id)!)}</span>` : ''}
        ${note ? `<span class="opt-note">${esc(note)}</span>` : ''}
      </button>`;
    }).join('')}`;
  bindTooltips(pop, (tipEl) => tipEl.dataset.tip === 'choice-opt'
    ? choiceOptionTooltip.call(this, group.id, tipEl.dataset.opt!) : null,
    { placement: 'besidePicker', extend: true });
  const choiceSearch = pop.querySelector<HTMLInputElement>('.choice-search')!;
  const choiceSearchCount = pop.querySelector<HTMLElement>('.choice-search-count')!;
  const choiceSearchRows = [...pop.querySelectorAll<HTMLButtonElement>('.choice-opt')].map(btn => {
    const option = group.options.find(o => o.id === btn.dataset.opt)!;
    return { btn, text: `${option.name} ${choiceDescriptions.get(option.id)}`.toLowerCase() };
  });
  choiceSearch.addEventListener('input', () => {
    const query = choiceSearch.value.trim().toLowerCase();
    let visible = 0;
    for (const row of choiceSearchRows) {
      row.btn.hidden = !row.text.includes(query);
      if (!row.btn.hidden) visible++;
    }
    choiceSearchCount.textContent = visible ? `${visible} of ${group.options.length} choices · refundable together at the Font` : 'No matching choices';
  });
  document.body.appendChild(pop);
  syncInspectHost(pop);
  // Fixed-position above the node's screen rect, clamped to the viewport.
  // Measured via rects, not offsetWidth: the popup rides the UI-scale dial
  // ('scale' mode — ui/uiScale.ts) and offset* is blind to transforms; the
  // rect is the box the player actually sees.
  const pRect = pop.getBoundingClientRect();
  const pw = pRect.width, ph = pRect.height;
  pop.style.left = `${Math.max(8, Math.min(window.innerWidth - pw - 8, anchorX - pw / 2))}px`;
  pop.style.top = `${Math.max(8, anchorTop - ph - 10)}px`;

  pop.querySelectorAll<HTMLButtonElement>('.choice-opt:not(.locked)').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      world.requestMeta({ t: 'allocate', nodeId: node.id, optionId: btn.dataset.opt! });
      const willRemain = chosenOf(m.choices, node.id).length < limit;
      this.refreshTree();       // closes this popup + repaints allocation
      this.refreshCharSheet();
      // Multi-pick deals re-open on the freshly rendered circle so a
      // litany's three verses are three clicks, not three hunts.
      if (willRemain && nodeChoiceOpen(node, m.choices) && nodeAllocatable.call(this, node, m)) {
        const el2 = this.passiveTree.querySelector<SVGCircleElement>(`.tree-node[data-node="${node.id}"]`);
        if (el2) openChoicePopup.call(this, node, el2);
      }
    });
  });
  // Outside pointerdown dismisses (capture phase; armed next tick so the
  // opening click itself doesn't). Persistent until closed — a first click
  // INSIDE the popup must not disarm it.
  const dismiss = (ev: PointerEvent): void => {
    if (this.choicePopup === pop && !pop.contains(ev.target as Node)) this.closeChoicePopup();
  };
  setTimeout(() => {
    if (this.choicePopup !== pop) return; // already superseded/closed
    window.addEventListener('pointerdown', dismiss, true);
    this.choicePopupDismiss = dismiss;
  }, 0);
  this.choicePopup = pop;
}

function choiceOptionTooltip(this: UI, groupId: string, optId: string): TooltipContent | null {
  const group = CHOICE_GROUPS[groupId];
  const opt = group?.options.find(o => o.id === optId);
  if (!group || !opt) return null;
  const topics = [
    ...modifierTopics(opt.mods ?? []),
    ...(opt.mods ?? []).flatMap(mo => statRuleTopics(mo.stat)),
    ...Object.keys(opt.attributes ?? {}).map(a => 'attr/' + a),
    ...Object.keys(opt.attributesPct ?? {}).map(a => 'attr/' + a),
  ];
  const parts: string[] = [linkedDescription(opt.description, topics)];
  if (opt.attributes && Object.keys(opt.attributes).length) {
    parts.push(Object.entries(opt.attributes).map(([a, v]) =>
      `+${v} ${inspectionLink('attr/' + a, ATTRIBUTES[a as AttributeId].label)}`).join(', '));
  }
  if (opt.attributesPct && Object.keys(opt.attributesPct).length) {
    parts.push(Object.entries(opt.attributesPct).map(([a, v]) =>
      `${Math.round(v * 100)}% increased ${inspectionLink('attr/' + a, ATTRIBUTES[a as AttributeId].label)}`).join(', '));
  }
  if (opt.graft) {
    const s = SUPPORTS[opt.graft.support];
    if (s) parts.push(`<strong>${inspectionLink(supportReferenceKey(s.id), s.name)}</strong>: ${supportDescription(s)}`);
  }
  return {
    title: esc(opt.name),
    description: parts.filter(Boolean).join('<br>'),
    meta: esc(group.name),
  };
}

/** Structured Alt-inspection / Full-detail rows for multi-branch and formula-dense passive nodes. */
function renderPassiveNodeDetails(this: UI, node: PassiveNode, seat: ReturnType<UI['panelSeat']>, extended: boolean): string {
  const baseRows = PASSIVE_NODE_DETAILS[node.id];
  if (!baseRows?.length) return '';
  const inspecting = inspectionEnabled();
  if (!extended && !inspecting) {
    const st = this.getSettings();
    const inspectKey = st.keybinds.inspectTooltips;
    return inspectKey && !st.inspectionAlways
      ? `<div class="tt-alt-hint">Hold ${esc(keyDisplay(inspectKey))} for breakdown</div>`
      : '';
  }
  let rowsHtml = '';
  if (node.id === 'spec_golem_renewal') {
    const world = this.getWorld();
    const hero = world.seatHero(seat);
    const ownedSet = new Set<string>();
    for (const g of GOLEM_INVOCATIONS) {
      if (seat.meta.knownSkills.has(g.skillId) || hero.skills.some(s => s?.def.id === g.skillId)) {
        ownedSet.add(g.monsterId);
      }
    }
    const activeDistinct = new Set<string>();
    for (const a of world.actors) {
      if (!a.dead && a.owner === hero && a.defId?.endsWith('_golem')) activeDistinct.add(a.defId);
    }
    const gpb = Math.max(1, hero.sheet.get('golemPrimordialBond'));
    const gcs = hero.sheet.get('golemConcordatScale');
    const distinct = Math.max(1, activeDistinct.size || ownedSet.size);
    const scale = golemInvocationScale(gpb, gcs, distinct);
    const aoeScale = hero.sheet.get('aoeRadius');
    const anyOwned = ownedSet.size > 0;
    const ordered = anyOwned
      ? [...GOLEM_INVOCATIONS.filter(g => ownedSet.has(g.monsterId)), ...GOLEM_INVOCATIONS.filter(g => !ownedSet.has(g.monsterId))]
      : GOLEM_INVOCATIONS;
    rowsHtml = ordered.map(g => {
      const owned = ownedSet.has(g.monsterId);
      const cls = anyOwned ? (owned ? ' class="tt-branch-active"' : ' class="tt-branch-muted"') : '';
      const prefix = owned ? '◈ ' : '';
      const val = formatGolemInvocationLine(g.monsterId, hero.level, scale, aoeScale);
      return `<div${cls}><dt>${prefix}${inspectionLink(g.ruleKey, g.shortLabel)}</dt><dd>${esc(val)}</dd></div>`;
    }).join('');
  } else if (node.id === 'spec_beast_conduct') {
    const world = this.getWorld();
    const hero = world.seatHero(seat);
    const comp = world.actors.find(a => !a.dead && a.companion && a.owner === hero);
    const activeStance = comp ? (comp.standingOrder?.kind ?? 'stance:defensive') : null;
    const bsm = Math.max(1, hero.sheet.get('beastStanceMastery'));
    const ordered = activeStance
      ? [...PACK_CONDUCT_STANCES.filter(s => s.stance === activeStance), ...PACK_CONDUCT_STANCES.filter(s => s.stance !== activeStance)]
      : PACK_CONDUCT_STANCES;
    rowsHtml = ordered.map(s => {
      const isAct = activeStance === s.stance;
      const cls = activeStance ? (isAct ? ' class="tt-branch-active"' : ' class="tt-branch-muted"') : '';
      const prefix = isAct ? '◈ ' : '';
      return `<div${cls}><dt>${prefix}${inspectionLink('rule/packConduct', s.label)}</dt><dd>${esc(formatPackConductLine(s.stance, bsm))}</dd></div>`;
    }).join('');
  } else if (node.id === 'cl_melee_c') {
    const hero = this.getWorld().seatHero(seat);
    const sdm = Math.max(1, hero.sheet.get('stanceDanceMelee'));
    rowsHtml = `<div><dt>${inspectionLink('rule/stanceDance', 'Cleaving Stance')}</dt><dd>${esc(formatStanceDanceLine(true, sdm))}</dd></div>`
      + `<div><dt>${inspectionLink('rule/stanceDance', 'Thrusting Stance')}</dt><dd>${esc(formatStanceDanceLine(false, sdm))}</dd></div>`;
  } else {
    const parentTopics = [
      ...modifierTopics(node.mods ?? []),
      ...(node.mods ?? []).flatMap(mo => statRuleTopics(mo.stat)),
    ];
    rowsHtml = (baseRows as readonly PassiveDetailRow[]).map(r =>
      `<div><dt>${r.topic ? inspectionLink(r.topic, r.label) : esc(r.label)}</dt><dd>${mechanicProse(r.value, [...(r.topic ? [r.topic] : []), ...parentTopics])}</dd></div>`,
    ).join('');
  }
  if (extended) {
    return `<div class="tt-passive-detail"><dl class="tt-passive-rows">${rowsHtml}</dl></div>`;
  }
  const st = this.getSettings();
  const inspectKey = st.keybinds.inspectTooltips;
  const hint = inspectKey && !st.inspectionAlways
    ? `<div class="tt-alt-hint">Hold ${esc(keyDisplay(inspectKey))} for breakdown</div>`
    : '';
  return `${hint}<div class="tt-alt-detail"><dl class="tt-passive-rows">${rowsHtml}</dl></div>`;
}

/** Tooltip for a passive-tree node — the same shared styled box every panel
 *  uses, built from LIVE allocation state on each hover. (The old inline
 *  SVG <title> was slow to appear, unstylable, and never showed for the
 *  pad pointer, which the browser's native tooltip can't see.) */
export function passiveNodeTooltip(this: UI, nodeId: string, extended?: boolean): TooltipContent | null {
  const node = PASSIVE_NODES[nodeId];
  if (!node) return null;
  const world = this.getWorld();
  const seat = this.panelSeat(this.passiveTree);
  const m = seat.meta;
  const hero = world.seatHero(seat);
  const mainStar = !DEV.passiveTreeEditor && this.treeRealm === MAIN_REALM;
  const ringRot = sanitizeRingRotations(mainStar ? m.ringRotations : undefined);
  const isAllocated = m.allocated.has(node.id);
  const worldRefusal = isAllocated ? world.passiveRefundRefusal(seat) : null;
  let cacheEntryKey = '';
  if (!DEV.passiveTreeEditor) {
    let realmPtsSig = '';
    for (const rk in m.realmPoints) realmPtsSig += `${rk}=${m.realmPoints[rk]};`;
    const stateStamp = `${passiveHoverStateKey.call(this, seat, m, ringRot)}|${this.treeRealm}|${this.treeRefundMode ? 1 : 0}|${m.passivePoints}|${m.vocationPoints}|${hero.level}:${hero.sheet.revision}:${m.knownSkills.size}|${realmPtsSig}`;
    if (this.passiveNodeTipCache.stamp !== stateStamp) {
      this.passiveNodeTipCache.stamp = stateStamp;
      this.passiveNodeTipCache.adjacency = rotatedPassiveAdjacency(ringRot);
      this.passiveNodeTipCache.entries.clear();
    }
    const rOpen = realmOpen(realmOf(node), world.ledger) ? 1 : 0;
    const st = this.getSettings();
    const liveBranchStamp = (nodeId === 'spec_golem_renewal' || nodeId === 'spec_beast_conduct')
      ? liveSummonBranchStamp.call(this, nodeId, world, hero, seat)
      : '';
    cacheEntryKey = `${nodeId}|${extended ? 1 : 0}|${rOpen}|${st.keybinds.inspectTooltips}:${st.inspectionAlways ? 1 : 0}|${worldRefusal ?? ''}|${liveBranchStamp}`;
    if (this.passiveNodeTipCache.entries.has(cacheEntryKey)) {
      const cached = this.passiveNodeTipCache.entries.get(cacheEntryKey)!;
      const needsAltUpgrade = !extended
        && inspectionEnabled()
        && !!PASSIVE_NODE_DETAILS[nodeId]?.length
        && !!cached
        && !cached.description.includes('tt-alt-detail');
      if (!needsAltUpgrade) return cached;
    }
  }
  const adjacency = (!DEV.passiveTreeEditor && this.passiveNodeTipCache.adjacency)
    ? this.passiveNodeTipCache.adjacency
    : rotatedPassiveAdjacency(ringRot);
  const KIND_LABELS: Record<PassiveNode['kind'], string> = {
    start: 'class start', small: 'passive', notable: 'notable',
    keystone: 'keystone', attr: 'attribute', vocation: 'vocation',
    choice: 'choice node',
  };
  const attrLines: string[] = [];
  if (node.attributes) {
    attrLines.push(Object.entries(node.attributes).map(([a, v]) =>
      `+${v} ${inspectionLink('attr/'+a,ATTRIBUTES[a as AttributeId].label)}`).join(', '));
  }
  if (node.attributesPct) {
    attrLines.push(Object.entries(node.attributesPct).map(([a, v]) =>
      `${Math.round(v * 100)}% increased ${inspectionLink('attr/'+a,ATTRIBUTES[a as AttributeId].label)}`).join(', '));
  }
  const attrText = attrLines.join('<br>');
  // CHOICE NODES: the deal (group, pick count, uniqueness, deal law) + what
  // this character has already picked here, each with its granted line.
  let choiceText = '';
  const group = choiceGroupOf(node);
  const dealClaimant = node.choice ? choiceDealClaimant(node, m.choices, PASSIVE_NODES) : null;
  const dealSpent = dealClaimant !== null && group?.deal === 'first';
  if (node.choice && group) {
    const limit = choicePickLimit(node);
    const chosen = chosenOf(m.choices, node.id);
    choiceText = `<span style="color:#b8a2e8">${esc(group.name)}</span>`
      + `: pick ${limit} of ${group.options.length}`
      + (group.unique === 'character' ? ' (each option once per character)' : '')
      + (group.deal === 'sole' ? ' — only one node in this cluster can be allocated'
        : group.deal === 'first' ? ' — only the first node allocated grants a choice; additional nodes act as pathing nodes'
        : '');
    if (dealClaimant !== null) {
      const cName = PASSIVE_NODES[dealClaimant]?.name ?? dealClaimant;
      choiceText += group.deal === 'sole'
        ? `<br><span style="color:#e88a8a">cluster claimed at ${esc(cName)}; this node can no longer be taken</span>`
        : `<br><span style="color:#8a8678">deal spent at ${esc(cName)}: allocates as a plain path (no grant)</span>`;
    }
    for (const oid of chosen) {
      const opt = choiceOptionOf(node, oid);
      if (opt) {
        const optTopics = [
          ...modifierTopics(opt.mods ?? []),
          ...(opt.mods ?? []).flatMap(mo => statRuleTopics(mo.stat)),
          ...Object.keys(opt.attributes ?? {}).map(a => 'attr/' + a),
          ...Object.keys(opt.attributesPct ?? {}).map(a => 'attr/' + a),
        ];
        const optGraft = opt.graft ? SUPPORTS[opt.graft.support] : undefined;
        const optGraftHtml = optGraft ? ` · ${inspectionLink(supportReferenceKey(optGraft.id), optGraft.name)}: ${supportDescription(optGraft)}` : '';
        choiceText += `<br><span style="color:#e6d8ff">✓ ${esc(opt.name)}</span>: ${linkedDescription(opt.description, optTopics)}${optGraftHtml}`;
      }
    }
  }
  const openPicks = node.choice && group && !dealSpent
    ? ` — ${chosenOf(m.choices, node.id).length}/${choicePickLimit(node)} picked`
    : '';
  let meta = isAllocated
    ? `${KIND_LABELS[node.kind]} — allocated${openPicks}${!this.treeRefundMode && nodeAllocatable.call(this, node, m, adjacency) ? ' — click to choose' : ''}`
    : nodeAllocatable.call(this, node, m, adjacency) ? `${KIND_LABELS[node.kind]} — click to ${node.choice && !dealSpent ? 'choose' : 'allocate'}`
    : KIND_LABELS[node.kind];
  if (node.vocation !== undefined) {
    const voc = VOCATIONS[node.vocation];
    const gateName = PASSIVE_NODES[vocationGateNodeId(node.vocation) ?? '']?.name;
    meta += `<br><span style="color:${esc(voc?.color ?? 'var(--gold)')}">${esc(voc?.name ?? String(node.vocation))}</span>`
      + ` vocation — spends vocation points`
      + (vocationGateOpen(m.allocated, node.vocation) ? ''
        : ` — Locked until ${esc(gateName ?? 'its class start node')} is allocated`);
  }
  const graftSupport = node.graft ? SUPPORTS[node.graft.support] : undefined;
  const graftText = graftSupport
    ? `Inscribes ${inspectionLink(supportReferenceKey(graftSupport.id), graftSupport.name)}: ${supportDescription(graftSupport)}`
    : '';
  const detailHtml = renderPassiveNodeDetails.call(this, node, seat, !!extended);
  const triggerRefs = node.mods ? modTriggerReferences(node.mods) : [];
  const triggerText = extended && triggerRefs.length
    ? `<div style="border-top:1px dashed #4a4458;margin-top:5px;padding-top:4px;font-size:11px;color:#c9c1b1">${triggerRefs.map(r => `<div><strong>${inspectionLink(r.key,r.name)}</strong> — ${esc(r.text)}</div>`).join('')}</div>`
    : '';
  if (isAllocated) {
    let why = worldRefusal;
    let points = 0;
    let currency = 'passive';
    if (why === null) {
      const refundRingRot = mainStar ? ringRot : sanitizeRingRotations(DEV.passiveTreeEditor ? undefined : m.ringRotations);
      const refundAdj = mainStar ? adjacency : rotatedPassiveAdjacency(refundRingRot);
      const cache = getPassiveRefundCache.call(this, seat, m, refundRingRot, refundAdj);
      if (cache.refundable.has(nodeId)) {
        const picks = chosenOf(m.choices, nodeId).length;
        points = picks ? picks * PASSIVE_CHOICE_CFG.pickCost : 1;
        currency = node.vocation ? 'vocation' : realmOf(node)?.currency ?? 'passive';
      } else {
        if (!cache.refusals.has(nodeId)) {
          cache.refusals.set(nodeId, passiveRefund(m, nodeId, refundAdj).refusal);
        }
        why = cache.refusals.get(nodeId) ?? null;
      }
    }
    meta += `<br><span style="color:#cf92f0">${esc(why ?? `${this.treeRefundMode ? 'Click to refund' : 'Font refund'}: ${points} ${currency} point${points === 1 ? '' : 's'}${chosenOf(m.choices, nodeId).length ? ' (all choices)' : ''}`)}</span>`;
  }
  const choicePoolTopics = node.choice && group
    ? [...new Set(group.options.flatMap(o => [
      ...Object.keys(o.attributes ?? {}).map(a => 'attr/' + a),
      ...Object.keys(o.attributesPct ?? {}).map(a => 'attr/' + a),
      ...modifierTopics(o.mods ?? []),
      ...(o.mods ?? []).flatMap(mo => statRuleTopics(mo.stat)),
    ]))].slice(0, 6)
    : [];
  const vocRootTopics = node.vocation !== undefined && !node.mods?.length && !node.choice && !node.graft
    ? this.vocationSignatureTopics(node.vocation)
    : [];
  const nodeTopics = [
    ...modifierTopics(node.mods ?? []),
    ...(node.mods ?? []).flatMap(mo => statRuleTopics(mo.stat)),
    ...choicePoolTopics,
    ...vocRootTopics,
  ];
  const linked = new Set(extended ? triggerRefs.map(r => r.key) : []);
  if (!extended) nodeTopics.push(...triggerRefs.map(r => r.key));
  const baseDescription = node.description ? linkedDescription(node.description, nodeTopics, linked) : tooltipLinks(nodeTopics, linked);
  const bodyHtml = [baseDescription, attrText, choiceText, graftText].filter(Boolean).join('<br>');
  const result: TooltipContent = {
    title: esc(node.name),
    description: bodyHtml + detailHtml + triggerText,
    meta,
    ...(extended && detailHtml ? { wide: true } : {}),
  };
  if (cacheEntryKey) {
    if (this.passiveNodeTipCache.entries.size >= 512) {
      this.passiveNodeTipCache.entries.delete(this.passiveNodeTipCache.entries.keys().next().value!);
    }
    this.passiveNodeTipCache.entries.set(cacheEntryKey, result);
  }
  return result;
}

export function vocationSignatureTopics(this: UI, vocationId: string): readonly string[] {
  let hit = this.vocationTopicsCache.get(vocationId);
  if (hit) return hit;
  const seen = new Set<string>();
  const rankOrder: Record<string, number> = { keystone: 0, vocation: 1, notable: 2, minor: 3 };
  const nodes = Object.values(PASSIVE_NODES)
    .filter(n => n.vocation === vocationId && (n.mods?.length || n.graft))
    .sort((a, b) => (rankOrder[a.kind] ?? 4) - (rankOrder[b.kind] ?? 4));
  for (const n of nodes) {
    for (const k of (n.mods ?? []).flatMap(mo => statRuleTopics(mo.stat))) seen.add(k);
    for (const k of modifierTopics(n.mods ?? [])) seen.add(k);
    if (n.graft && SUPPORTS[n.graft.support]) seen.add(supportReferenceKey(n.graft.support));
    if (seen.size >= 5) break;
  }
  hit = [...seen].slice(0, 5);
  this.vocationTopicsCache.set(vocationId, hit);
  return hit;
}
