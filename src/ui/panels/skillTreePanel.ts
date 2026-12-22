import { skillIconSvg } from '../../render/skillIcons';
import { empowermentPassive, empowermentRank, skillInstanceName, treeAbilityNodes, treeInstanceNodeRanks, treePointBudget } from '../../engine/skillEmpowerment';
import { BUILD_PANEL_CFG } from '../buildPanels';
import { clamp } from '../../core/math';
import { SKILL_LEVEL_BANDS, treeNodeRefusal, treeSpentBranch, type SkillInstance, type SkillTreeNode } from '../../engine/skills';
import { modTriggerReferences } from '../../engine/procReference';
import { inspectionLink } from '../inspectableTooltips';
import { mechanicProse, modifierHtml, supportDescription, tooltipLinks } from '../mechanicReference';
import { syncInspectHost } from '../inspectionMode';
import { modifierTopics, skillTreeNodeTopics, supportReferenceKey } from '../../meta/mechanics';
import { SKILLS } from '../../data/skills';
import { seedTreeProximityCircles } from '../treeProximity';
import { SUPPORTS } from '../../data/supports';
import type { Seat } from '../../engine/world';
import { esc } from '../dom';
import { bindTooltips, hideTooltip, type TooltipContent } from '../tooltip';
import { treeGraph, treeLimbOfNode, treeLimbs, treeSealedSet, treeSpentCount, TREE_LAYOUT_CFG, type TreeGraphNode } from '../../engine/skilltree';
import { attachPanZoom, clampZoom, PANZOOM_DEFAULTS } from '../panzoom';
import { TREE_REACH_PX, type SkillTreePane } from './sharedFormatters';
import type { UI } from '../panels';

export function closeTreePopup(this: UI): void {
  if (this.treePopup) this.panelSeatIds.delete(this.treePopup);
  this.treePopup?.remove();
  this.treePopup = null;
}

export function showTreePopup(this: UI, seatId: string, skillId: string): void {
  // OPT-IN since 2026-09-11 (her law — show, don't tell): the shown tells
  // stand regardless (the slot's blooming pip, the drawer's pip, the Menu
  // button's roll-up); the chooser opens only for a player who asked.
  if (!this.getSettings().treePrompt || this.treePopup) return;
  const world = this.getWorld();
  const seat = this.couchSeatFor(seatId);
  const inst = seat.meta.knownSkills.get(skillId);
  const tree = inst?.def.tree;
  if (!inst || !tree || world.memorySecondaryRefusal(skillId)) return;
  const spent = inst.treeNodes ?? [];
  const free = treePointBudget(inst).free;
  if (!free) return;
  const chip = (node: SkillTreeNode, branchName?: string): string => {
    if (treeSpentCount(spent, node.id) >= treeInstanceNodeRanks(inst, node.id) || treeNodeRefusal(inst, node.id) !== null) return '';
    return `<button data-poppick="${node.id}" class="gem-chip"
      style="display:block;width:100%;margin:4px 0;padding:8px 10px;text-align:left;border-color:${inst.def.color}"
      title="${esc(node.description ?? node.name)}">
      ${branchName ? `<span style="color:#8a8678">${esc(branchName)} · </span>` : ''}<b>${esc(node.name)}</b>
      ${node.description ? `<div style="font-size:10px;color:#a8a494">${esc(node.description)}</div>` : ''}
    </button>`;
  };
  const graph = treeGraph(inst.def)!;
  const chips = graph.order.map(id => {
    const gn = graph.nodes.get(id)!;
    const limb = treeLimbOfNode(inst.def, id);
    return chip(gn.node, limb ? limb.name : gn.links.length ? undefined : 'lock-free');
  }).join('');
  if (!chips) return; // nothing spendable right now (sealed under the lock)
  const pop = document.createElement('div');
  pop.id = 'tree-milestone-popup';
  pop.className = 'panel';
  pop.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);'
    + 'width:360px;max-width:calc(92vw / var(--ui-scale, 1));max-height:calc(86dvh / var(--ui-scale, 1));overflow-y:auto;font-size:12px';
  this.writePanelHtml(pop, `
    ${this.closeGlyphHtml('Later')}<h2 style="color:#d8b86a">An Ability Point Awakens</h2>
    <div style="font-size:11px;color:#a8a494;margin-bottom:6px">
      <b style="color:${inst.def.color}">${esc(skillInstanceName(inst))}</b> has grown into a choice
      (${spent.length}/${treePointBudget(inst).total} points placed).
      ${treeSpentBranch(inst) || treeLimbs(inst.def).length < 2 ? '' : 'The first point into a limb SEALS its rivals.'}</div>
    ${chips}
    <div style="margin-top:8px;display:flex;gap:8px;justify-content:flex-end">
      <button data-popopen title="Open the whole tree — spend from there">⟡ Open the tree</button>
      <button data-poplater>Later (the drawer keeps the pip)</button>
    </div>`);
  document.body.appendChild(pop);
  this.treePopup = pop;
  this.panelSeatIds.set(pop, seat.id);
  pop.querySelectorAll<HTMLButtonElement>('button[data-poppick]').forEach(btn =>
    btn.addEventListener('click', () => {
      const nodeId = btn.dataset.poppick!;
      const current = seat.meta.knownSkills.get(skillId);
      if (!current || this.getWorld() !== world || this.treePopup !== pop) return;
      const block = world.treePickBlock(seat, current, nodeId);
      if (block && treeSpentCount(current.treeNodes, nodeId) < treeInstanceNodeRanks(current, nodeId)) {
        this.branchMotion.show(pop, () => btn, current, nodeId, block,
          () => this.treePopup === pop && this.getWorld() === world && seat.meta.knownSkills.get(skillId) === current);
        return;
      }
      this.branchMotion.stop();
      const prior = world.lastOath?.get(seat);
      world.requestMeta({ t: 'pickTreeNode', skillId, nodeId });
      const cue = world.lastOath?.get(seat);
      // The chooser closes on commit. A slotted Art can carry the
      // result itself. A benched one uses the original contact point.
      if (cue?.kind === 'tree' && cue !== prior) {
        if (seat.actor.skills.some(inst => inst?.def.id === skillId)) cue.hotbarAt = world.time;
        else this.oathMotion.show(cue, document.body, btn.getBoundingClientRect(),
          () => this.getWorld() === world && world.lastOath.get(seat) === cue && !this.treePopup);
      }
      this.closeTreePopup();
      if (this.inventoryOpen) this.refreshInventory();
    }));
  pop.querySelector<HTMLButtonElement>('[data-poplater]')?.addEventListener('click', () => this.closeTreePopup());
  pop.querySelector<HTMLButtonElement>('[data-popopen]')?.addEventListener('click', () => {
    this.closeTreePopup();
    this.openSkillTree(skillId, seatId);
  });
  pop.querySelector<HTMLButtonElement>('[data-panel-x]')?.addEventListener('click', () => this.closeTreePopup()); // the close glyph (closeGlyphHtml) = Later
}

// ------------------------------------------------------ the skill tree panes
/** One registered inventory page per learned skill. Rendering uses the shared
 * graph layout, pan/zoom, tooltips and host-authoritative pickTreeNode intent.
 * Lifecycle and ownership: docs/ui/inventory-pages.md. */
function skillTreePaneFor(this: UI, skillId: string): SkillTreePane {
  const standing = this.skillTreePanes.get(skillId);
  if (standing) return standing;
  const el = document.createElement('div');
  el.id = `skill-tree-${skillId}`;
  el.className = 'panel skill-tree hidden';
  document.body.appendChild(el);
  const pane: SkillTreePane = {
    skillId, el, zoom: 1, pan: { x: 0, y: 0 },
    box: { minX: -280, minY: -210, w: 560, h: 420 },
  };
  this.skillTreePanes.set(skillId, pane);
  bindTooltips(el,
    (t, ext) => t.dataset.tip === 'stnode' ? skillTreeNodeTooltip.call(this, skillId, t.dataset.node!, this.panelSeat(el), ext)
      : t.dataset.tip === 'tree-point' ? this.skillTreePointTooltip(skillId, Number(t.dataset.point), this.panelSeat(el), ext) : null,
    { proximity: { selector: '.st-node', radiusPx: TREE_REACH_PX, hysteresis: 0.35 }, extend: true });
  this.inventoryPages.register({ id: `skilltree:${skillId}`, el,
    title: () => {
      const empowermentInst = this.panelSeat(el).meta.knownSkills.get(skillId);
      return empowermentInst ? skillInstanceName(empowermentInst) : SKILLS[skillId]?.name ?? 'Art Tree';
    }, width: BUILD_PANEL_CFG.passivesWidth,
    available: owner => !!this.couchSeatFor(owner).meta.knownSkills.get(skillId)?.def.tree
      && !this.getWorld().memorySecondaryRefusal(skillId),
    enter: (_owner, fresh) => { if (fresh) { pane.zoom = 1; pane.pan = { x: 0, y: 0 }; } },
    presented: visible => { if (!visible) { this.artsEngraving.hideTree(el); this.branchVeil.hide(el); } },
    refresh: () => { hideTooltip(); this.refreshSkillTree(skillId); } });
  return pane;
}

export function openSkillTreePanes(this: UI): SkillTreePane[] {
  return [...this.skillTreePanes.values()].filter(p => this.inventoryPages.isOpen(`skilltree:${p.skillId}`));
}

/** Open a skill's pane (a treeless or unknown skill is a no-op). Already
 *  open and shelved behind a book-mate → it comes forward. */
export function openSkillTree(this: UI, skillId: string, seatId?: string): void {
  const seat = this.couchSeatFor(seatId);
  const inst = seat.meta.knownSkills.get(skillId);
  if (!inst?.def.tree || this.getWorld().memorySecondaryRefusal(skillId)) return;
  if (this.getWorld().clearSkillTreeFirstOpenGlow(skillId)) {
    this.refreshInventory();
  }
  skillTreePaneFor.call(this, skillId);
  this.inventoryPages.request(`skilltree:${skillId}`, seat.id, 'show');
}

/** Dismiss one skill-tree page, or all currently visible skill-tree pages. */
export function closeSkillTree(this: UI, skillId?: string): void {
  this.closeChoicePopup();
  const panes = skillId ? [this.skillTreePanes.get(skillId)].filter((p): p is SkillTreePane => !!p) : this.openSkillTreePanes();
  for (const pane of panes) {
    this.inventoryPages.close(`skilltree:${pane.skillId}`);
  }
}

/** Present existing content as a tree link only when its tree is accessible. */
export function skillTreeLinkHtml(this: UI, inst: SkillInstance, content: string, classes = ''): string {
  if (!inst.def.tree || inst.level < inst.def.tree.level || this.getWorld().memorySecondaryRefusal(inst.def.id)) {
    return `<span class="${classes}">${content}</span>`;
  }
  return `<button type="button" class="skill-tree-link ${classes}" data-drag-pass data-treeopen="${inst.def.id}"
    aria-label="${esc(`Open ${skillInstanceName(inst)} art tree`)}">${content}</button>`;
}

export function empowermentBudgetHtml(this: UI, inst: SkillInstance): string {
  const b = treePointBudget(inst);
  return empowermentRank(inst) ? '<span style="color:#e8b878">Ability: ' + b.abilityFree + ' free · '
    + 'Empowerment: ' + b.passiveFree + '/' + b.passive + ' free (passive only)</span>' : '';
}

/** One hoverable segment per earned point, in allocation order. Partial
 *  fill shows level progress; the number below each tick is its unlock. */
export function treeLevelBarHtml(this: UI, inst: SkillInstance, width = 110): string {
  const segments = SKILL_LEVEL_BANDS.map((level, point) => {
    const start = SKILL_LEVEL_BANDS[point - 1] ?? 0;
    const fill = Math.max(0, Math.min(100, (inst.level - start) / (level - start) * 100));
    const allocated = !!treeAbilityNodes(inst)[point];
    return `<span class="tree-point${allocated ? ' allocated' : inst.level >= level ? ' earned' : ''}"
      data-tip="tree-point" data-skill-id="${inst.def.id}" data-point="${point}">
      <span class="tree-point-track"><span style="width:${fill}%;background:${inst.def.color}"></span></span>
      <span class="tree-point-level">${level}</span>
    </span>`;
  }).join('');
  return `<span class="tree-points" style="width:${width}px;grid-template-columns:repeat(${SKILL_LEVEL_BANDS.length},1fr)">${segments}</span>`;
}

export function skillTreePointTooltip(this: UI, skillId: string, point: number, seat: Seat, extended?: boolean): TooltipContent | null {
  const inst = seat.meta.knownSkills.get(skillId) ?? seat.grantedInsts?.get(skillId);
  const level = SKILL_LEVEL_BANDS[point];
  if (!inst || level === undefined) return null;
  const nodeId = treeAbilityNodes(inst)[point];
  if (nodeId) {
    const tip = skillTreeNodeTooltip.call(this, skillId, nodeId, seat, extended);
    if (!tip) return null;
    const rank = treeSpentCount(inst.treeNodes, nodeId); // includes empowerment-funded ranks
    const ranks = treeInstanceNodeRanks(inst, nodeId);
    return { ...tip, meta: `Point ${point + 1} · unlocked at Lv ${level} · allocated${ranks > 1 ? ` · rank ${rank}/${ranks}` : ''}` };
  }
  return {
    title: `${skillInstanceName(inst)} · Tree point ${point + 1}`,
    description: this.getWorld().memorySecondaryRefusal(skillId)
      ?? (inst.level >= level ? 'An Ability point is ready. Open the tree to choose an upgrade.'
        : `Unlocks at art level ${level}.`),
    meta: inst.level >= level ? `Unlocked at Lv ${level} · unallocated` : `Current art level: ${inst.level}`,
  };
}

/** Re-render one skill's pane, or every open pane (the drawer's beat). */
export function refreshSkillTree(this: UI, skillId?: string): void {
  this.closeChoicePopup();
  const panes = this.openSkillTreePanes().filter(p => !skillId || p.skillId === skillId);
  for (const pane of panes) renderSkillTreePane.call(this, pane);
  if (panes.length) this.folioStrip.invalidate();
}

function renderSkillTreePane(this: UI, pane: SkillTreePane): void {
  const world = this.getWorld();
  const seat = this.panelSeat(pane.el);
  const inst = seat.meta.knownSkills.get(pane.skillId);
  const graph = inst ? treeGraph(inst.def) : undefined;
  if (!inst || !graph || world.memorySecondaryRefusal(pane.skillId)) { this.closeSkillTree(pane.skillId); return; }
  const def = inst.def;
  const tree = def.tree!;
  const open = inst.level >= tree.level;
  const spent = inst.treeNodes ?? [];
  const budget = treePointBudget(inst).total;
  const free = Math.max(0, budget - spent.length);
  const discipline = world.memorySecondaryRefusal(def.id) ?? world.swapRefusal(seat, 'socket');
  const committed = treeSpentBranch(inst);
  const sealed = treeSealedSet(def, spent);
  const limbs = treeLimbs(def);
  const R = TREE_LAYOUT_CFG.radius;
  pane.box = graph.box;

  // Node state through THE ONE SPEND PREDICATE (+ the field discipline).
  type NodeState = 'spent' | 'open' | 'sealed' | 'locked';
  const stateOf = (id: string): { state: NodeState; have: number; ranks: number } => {
    const have = treeSpentCount(spent, id);
    const ranks = treeInstanceNodeRanks(inst, id);
    if (have >= ranks) return { state: 'spent', have, ranks: ranks };
    const why = treeNodeRefusal(inst, id) ?? discipline;
    if (why === null) return { state: 'open', have, ranks: ranks };
    return { state: sealed.has(id) ? 'sealed' : 'locked', have, ranks: ranks };
  };

  // EDGES: every link (cross-links included); a root child hangs on a
  // spoke from the root, which is always walked.
  let edges = '';
  for (const id of graph.order) {
    const gn = graph.nodes.get(id)!;
    const to = stateOf(id);
    const ends: (TreeGraphNode | null)[] = gn.links.length
      ? gn.links.map(l => graph.nodes.get(l) ?? null).filter(n => n !== null)
      : [null];
    for (const from of ends) {
      const fromWalked = from ? treeSpentCount(spent, from.id) > 0 : true;
      const lit = fromWalked && to.have > 0;
      const reach = fromWalked && to.state === 'open';
      const stroke = lit ? def.color : reach ? '#8a7a5a' : to.state === 'sealed' ? '#2e2a36' : '#3a3a52';
      edges += `<line class="st-edge" x1="${from ? from.x : 0}" y1="${from ? from.y : 0}" x2="${gn.x}" y2="${gn.y}"
        stroke="${stroke}" stroke-width="${lit ? 3 : 1.5}"${to.state === 'sealed' ? ' stroke-dasharray="4 4"' : ''}/>`;
    }
  }
  // THE ROOT: the skill itself — always walked, dim below the milestone.
  let circles = `<g class="skill-tree-seal" aria-hidden="true" pointer-events="none" stroke="${def.color}" opacity="${open ? 1 : 0.55}">
    <circle r="${R.root + 7}" fill="none" stroke-dasharray="3 5"/>
    <circle r="${R.root}" fill="var(--inv-surface)" stroke-width="3"/>
    <path d="M0 -11 8 0 0 11 -8 0z" fill="${def.color}" stroke="none"/><circle r="3" fill="var(--inv-surface)" stroke="none"/>
    </g><text class="st-label" x="0" y="${R.root + 24}" text-anchor="middle" fill="var(--inv-title)">${esc(skillInstanceName(inst))}</text>`;
  for (const id of graph.order) {
    const gn = graph.nodes.get(id)!;
    const st = stateOf(id);
    const r = R[gn.kind];
    const fill = st.have > 0 ? def.color
      : st.state === 'open' ? '#2a2438'
      : st.state === 'sealed' ? '#1a171f'
      : '#221f2a';
    const stroke = st.state === 'spent' ? '#ffe9a0'
      : st.have > 0 ? '#e6d8ff'
      : st.state === 'open' ? '#d8b86a'
      : st.state === 'sealed' ? '#3a3444'
      : '#4a4a5e';
    const cls = `st-node${st.state === 'open' ? ' available' : ''}${st.have > 0 ? ' allocated' : ''}${st.state === 'sealed' ? ' sealed' : ''}`;
    circles += `<circle class="${cls}" cx="${gn.x}" cy="${gn.y}" r="${r}" fill="${fill}" stroke="${stroke}"
      stroke-width="${gn.kind === 'minor' ? 1.5 : 2.5}"${st.state === 'sealed' ? ' opacity="0.55"' : ''}
      data-node="${id}" data-tip="stnode"/>`;
    if (st.state === 'sealed') {
      // One lock at the actual exclusion. The paper carries its descendants.
      if (spent.some(key => graph.nodes.get(key)?.excludes.has(id))) {
        circles += `<g transform="translate(${gn.x} ${gn.y}) scale(${r / 14})" pointer-events="none" aria-hidden="true">
          <path d="M-5 0V-4a5 5 0 0 1 10 0V0" fill="none" stroke="var(--inv-light)" stroke-width="2.7"/>
          <path d="M-7 -2H7V6L0 9L-7 6Z" fill="var(--inv-light)"/>
          <path d="M0 1V5" stroke="var(--inv-surface)" stroke-width="3" stroke-linecap="round"/>
        </g>`;
      }
    } else if (st.ranks > 1) {
      circles += `<text x="${gn.x}" y="${gn.y + 3}" text-anchor="middle" font-size="8" font-weight="bold"
        fill="${st.have > 0 ? '#0a0a0e' : '#8a8678'}" style="pointer-events:none">${st.have}/${st.ranks}</text>`;
    }
    const labelFill = st.have > 0 ? 'var(--inv-text)' : st.state === 'open' ? '#e8dcc0' : 'var(--inv-muted)';
    // At the rim, read inward so the fitted chart includes the entire name.
    const reach = TREE_LAYOUT_CFG.pad + r + 1;
    const anchor = gn.x <= graph.box.minX + reach ? 'start' : gn.x >= graph.box.minX + graph.box.w - reach ? 'end' : 'middle';
    circles += `<text class="st-label" x="${gn.x}" y="${gn.y + r + 18}" text-anchor="${anchor}" fill="${labelFill}">${esc(gn.node.name)}</text>`;
  }

  const pip = free > 0 && !discipline
    ? `<span style="color:#ffd700" title="${free} tree point${free === 1 ? '' : 's'} waiting — click a lit node">◉ ${free} waiting</span>`
    : '';
  // Reserve the same route line before and after the pick. Shorter names
  // must not pull the entire tree out from under the pointer.
  const status = committed
    ? `<span style="color:${def.color}" title="${esc(committed.description ?? committed.name)}">${esc(committed.name)}</span>`
    : open
      ? `<span style="color:#8a8678">no path chosen${limbs.length > 1 ? ' — the first point into a limb seals its rivals' : ''}</span>`
      : `<span style="color:#6a6478">the path opens at Lv ${tree.level}</span>`;
  const zPct = Math.round(pane.zoom * 100);
  const html = `
    ${this.closeGlyphHtml()}<h2 style="color:${def.color}"><span class="ability-icon-holder tree-skill-icon">${skillIconSvg(def,22)}</span> ${esc(skillInstanceName(inst))}
      <span class="tree-page-kind">Art tree</span>
      <span style="float:right;color:#8a8678;font-size:11px;font-weight:normal;text-transform:none;letter-spacing:0">
        <span class="tree-zoom-grp">
          <button class="tree-zoom" data-stz="out" title="zoom out">−</button>
          <button class="tree-zoom" data-stz="reset" title="reset zoom">${zPct}%</button>
          <button class="tree-zoom" data-stz="in" title="zoom in">＋</button>
        </span></span></h2>
    <div class="tree-point-ledger">
      <span>Lv ${inst.level}</span>${this.treeLevelBarHtml(inst, 140)}
      <span style="color:#8a8678">${spent.length}/${budget} pt${budget === 1 ? '' : 's'}</span>${pip}${this.empowermentBudgetHtml(inst)}
      ${open && limbs.length > 1 ? `<span style="flex-basis:100%">${status}</span>` : status}
    </div>
    <svg viewBox="${skillTreeViewBox.call(this, pane)}" class="st-svg">${edges}${circles}</svg>
    <div class="tree-navigation-hint">
      ${discipline ? esc(discipline) : open ? 'click a lit node to spend a point · scroll to zoom, drag to pan' : `no points yet — the tree opens at level ${tree.level}`}
    </div>`;

  const rebuilt = this.setPanelHtml(pane.el, html);
  const visible = this.folioDrawn(pane.el);
  this.branchVeil.sync(pane.el, seat.meta, graph, sealed, spent, visible);
  if (visible) this.artsEngraving.drawTree(pane.el, seat, inst);
  if (!rebuilt) return;
  // Clicks: a lit node spends through the ordinary intent; the drawer
  // (when open) re-renders and cascades back into every open pane.
  const stCircles = pane.el.querySelectorAll<SVGCircleElement>('.st-node');
  const stSvg = pane.el.querySelector<SVGSVGElement>('.st-svg');
  if (stSvg) seedTreeProximityCircles(stSvg, '.st-node', stCircles, false);
  stCircles.forEach(el => {
    el.addEventListener('click', () => {
      // Identical markup can be reused when the pane changes owners.
      // Resolve the skill and action permissions for the player clicking now.
      const currentWorld = this.getWorld(), owner = this.panelSeat(pane.el);
      const current = owner.meta.knownSkills.get(pane.skillId);
      // Both explicit nodes and older branch definitions are drawn
      // from this resolved graph. Resolve the click the same way.
      const node = current && treeGraph(current.def)?.nodes.get(el.dataset.node!)?.node;
      if (!current || !node) return;
      const choices = node.over?.summon?.arts;
      const have = treeSpentCount(current.treeNodes, node.id);
      const editable = have > 0 && (choices?.balanceSchools || node.choiceActions?.length);
      const spend = el.classList.contains('available');
      const follow = () => pane.el.querySelector<SVGCircleElement>('.st-node[data-node="' + CSS.escape(node.id) + '"]');
      // A spent node can still own a chooser. Never turn an edit into
      // another purchase, or play a refusal over an ordinary capped node.
      if (!spend && editable) {
        if (currentWorld.memorySecondaryRefusal(pane.skillId) || currentWorld.swapRefusal(owner, 'socket')) return;
      } else {
        if (have >= treeInstanceNodeRanks(current, node.id)) return;
        const block = currentWorld.treePickBlock(owner, current, node.id);
        if (block) {
          if (spend && block.reason !== 'dormant') this.refreshSkillTree(pane.skillId);
          if (block.reason === 'fork' || block.reason === 'sealed') this.branchVeil.close(pane.el, node.id);
          this.branchMotion.show(pane.el, follow, current, node.id, block, () =>
            this.getWorld() === currentWorld && this.panelSeat(pane.el) === owner && this.folioDrawn(pane.el) &&
            owner.meta.knownSkills.get(pane.skillId) === current);
          return;
        }
        if (!spend) { this.refreshSkillTree(pane.skillId); return; }
      }
      this.branchMotion.stop();
      const prior = currentWorld.lastOath?.get(owner);
      if (el.classList.contains('available')) currentWorld.requestMeta({ t: 'pickTreeNode', skillId: pane.skillId, nodeId: node.id });
      if (this.inventoryOpen) this.refreshInventory(); else this.refreshSkillTree(pane.skillId);
      const cue = currentWorld.lastOath?.get(owner);
      if (cue?.kind === 'tree' && cue !== prior && cue.skill === pane.skillId && cue.node === node.id) {
        const circle = follow();
        if (circle) this.oathMotion.show(cue, pane.el, circle.getBoundingClientRect(), () =>
          this.getWorld() === currentWorld && this.panelSeat(pane.el) === owner && this.folioDrawn(pane.el) &&
          currentWorld.lastOath.get(owner) === cue, follow);
      }
      if (choices?.balanceSchools && choices.schools?.length || node.choiceActions?.length) {
        const anchor = pane.el.querySelector<SVGCircleElement>('[data-node="' + node.id + '"]');
        if (anchor) openSkillNodeChoicePopup.call(this, current, node, anchor, pane);
      }
    });
  });
  wireSkillTreeControls.call(this, pane);
}

/** Allocated-node choices and actions share the passive tree's anchored picker. */
function openSkillNodeChoicePopup(this: UI, inst: SkillInstance, node: import('../../engine/skills').SkillTreeNode, el: SVGCircleElement, pane: SkillTreePane): void {
  this.closeChoicePopup();
  if (!inst.treeNodes?.includes(node.id)) return;
  const spec = node.over?.summon?.arts, schools = spec?.balanceSchools ? spec.schools ?? [] : [];
  const selected = new Set(inst.summonSchools?.length ? inst.summonSchools : schools.map(s => s.id));
  const actions = node.choiceActions ?? [], seat = this.panelSeat(pane.el);
  // The popup is outside the panel DOM; carry its owner's action context explicitly.
  const send = (action: import('../../net/intent').MetaAction): void => {
    const world = this.getWorld(), previous = world.uiActionSeatId;
    world.uiActionSeatId = seat.id;
    try { world.requestMeta(action); } finally { world.uiActionSeatId = previous; }
  };
  const frameActive = seat.actor.summonToggles.has(inst.def.id) || !!seat.actor.remoteFrames?.[inst.def.id];
  const pop = document.createElement('div'); pop.className = 'choice-popup'; pop.setAttribute('role', 'dialog');
  const label = spec?.choicesLabel ?? node.name;
  pop.setAttribute('aria-label', label);
  pop.innerHTML = '<div class="choice-head">' + esc(label) + (schools.length ? '<span class="choice-count">Choose one or more. Each change immediately dismisses this art’s current minions.</span>' : '') + '</div>'
    + schools.map(s => '<button class="choice-opt" data-st-school="' + s.id + '"><span class="opt-name">' + esc(s.name) + '</span></button>').join('')
    + actions.map(a => '<button class="choice-opt" data-st-action="' + a.action + '"' + (a.action === 'dismissFrame' && !frameActive ? ' disabled' : '') + '><span class="opt-name">' + esc(a.label) + '</span><span class="opt-desc">' + esc(a.description ?? '') + '</span></button>').join('')
    + '<button class="choice-opt" data-school-close>Close</button>';
  pop.querySelectorAll<HTMLButtonElement>('[data-st-school]').forEach(b => {
    const id = b.dataset.stSchool!, on = selected.has(id);
    b.setAttribute('aria-pressed', String(on)); b.classList.toggle('chosen', on);
    b.disabled = on && selected.size === 1;
    if (b.disabled) b.title = 'Keep at least one element selected.';
    b.addEventListener('click', () => {
      const next = new Set(selected); if (next.has(id)) next.delete(id); else next.add(id);
      if (!next.size) return;
      send({ t: 'setSummonSchools', skillId: inst.def.id, schools: [...next] });
      if (this.inventoryOpen) this.refreshInventory(); else this.refreshSkillTree(pane.skillId);
      // Re-read the applied choice after validation; keep multi-selection convenient.
      const current = this.panelSeat(pane.el).meta.knownSkills.get(inst.def.id);
      const anchor = pane.el.querySelector<SVGCircleElement>('[data-node="' + node.id + '"]');
      if (current && anchor) {
        openSkillNodeChoicePopup.call(this, current, node, anchor, pane);
        this.choicePopup?.querySelector<HTMLButtonElement>('[data-st-school="' + id + '"]:not(:disabled)')?.focus();
      }
    });
  });
  pop.querySelectorAll<HTMLButtonElement>('[data-st-action]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.stAction === 'dismissFrame') send({ t: 'dismissFrame', skillId: inst.def.id });
    this.closeChoicePopup();
    if (this.inventoryOpen) this.refreshInventory(); else this.refreshSkillTree(pane.skillId);
  }));
  pop.querySelector('[data-school-close]')!.addEventListener('click', () => this.closeChoicePopup());
  pop.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); this.closeChoicePopup(); } });
  document.body.appendChild(pop);
  syncInspectHost(pop);
  const r = el.getBoundingClientRect(), p = pop.getBoundingClientRect();
  pop.style.left = Math.max(8, Math.min(window.innerWidth - p.width - 8, r.left + r.width / 2 - p.width / 2)) + 'px';
  pop.style.top = Math.max(8, Math.min(window.innerHeight - p.height - 8, r.top - p.height - 10)) + 'px';
  this.choicePopup = pop;
  const dismiss = (event: PointerEvent) => { if (this.choicePopup === pop && !pop.contains(event.target as Node)) this.closeChoicePopup(); };
  setTimeout(() => { if (this.choicePopup === pop) { window.addEventListener('pointerdown', dismiss, true); this.choicePopupDismiss = dismiss; } }, 0);
  pop.querySelector<HTMLButtonElement>('.choice-opt:not(:disabled)')?.focus();
}

/** A pane's viewBox from its graph's fitted box + its live zoom/pan,
 *  pan-clamped so the window can't slide off the tree (mirrors
 *  treeViewBox; shallower zoom — the trees are small). */
function skillTreeViewBox(this: UI, pane: SkillTreePane): string {
  const b = pane.box;
  const z = clamp(pane.zoom, 1, 4);
  pane.zoom = z;
  const vw = b.w / z, vh = b.h / z;
  const maxPanX = Math.max(0, (b.w - vw) / 2), maxPanY = Math.max(0, (b.h - vh) / 2);
  const px = clamp(pane.pan.x, -maxPanX, maxPanX);
  const py = clamp(pane.pan.y, -maxPanY, maxPanY);
  pane.pan.x = px; pane.pan.y = py;
  const cx = b.minX + b.w / 2 + px, cy = b.minY + b.h / 2 + py;
  return `${(cx - vw / 2).toFixed(1)} ${(cy - vh / 2).toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`;
}

/** Zoom buttons + wheel-zoom + drag-pan on a pane's freshly rendered SVG
 *  (mirrors wireTreeControls; gesture rules live in attachPanZoom). THE
 *  REACH rides the helper's real-click hook. */
function wireSkillTreeControls(this: UI, pane: SkillTreePane): void {
  const svg = pane.el.querySelector<SVGSVGElement>('.st-svg');
  if (!svg) return;
  const apply = (): void => {
    this.closeChoicePopup();
    svg.setAttribute('viewBox', skillTreeViewBox.call(this, pane));
    const lbl = pane.el.querySelector<HTMLElement>('[data-stz="reset"]');
    if (lbl) lbl.textContent = `${Math.round(pane.zoom * 100)}%`;
  };
  pane.el.querySelectorAll<HTMLButtonElement>('.tree-zoom').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const tz = btn.dataset.stz;
      if (tz === 'in') pane.zoom = clampZoom(pane.zoom * PANZOOM_DEFAULTS.buttonFactor);
      else if (tz === 'out') pane.zoom = clampZoom(pane.zoom / PANZOOM_DEFAULTS.buttonFactor);
      else { pane.zoom = 1; pane.pan = { x: 0, y: 0 }; }
      apply();
    });
  });
  attachPanZoom(svg, {
    getZoom: () => pane.zoom,
    setZoom: (z) => { pane.zoom = z; },
    panBy: (dx, dy) => { pane.pan.x += dx; pane.pan.y += dy; },
    box: () => pane.box,
    apply,
    preserveCursor: true,
    onClick: (e) => {
      // THE REACH: the same leeway the passive tree gives.
      const el = this.reachNode(svg, '.st-node', e);
      el?.dispatchEvent(new MouseEvent('click', { bubbles: false }));
    },
  });
}

/** Tooltip for a skill-tree node — the shared styled box, built from LIVE
 *  state on each hover: the payload in words (overrides, mods, graft),
 *  the node's standing through THE ONE SPEND PREDICATE, what it seals. */
function skillTreeNodeTooltip(this: UI, skillId: string, nodeId: string, owner?: Seat, extended?: boolean): TooltipContent | null {
  const pane = this.skillTreePanes.get(skillId);
  const seat = owner ?? (pane ? this.panelSeat(pane.el) : undefined);
  if (!seat) return null;
  const inst = seat.meta.knownSkills.get(skillId) ?? seat.grantedInsts?.get(skillId);
  const graph = inst ? treeGraph(inst.def) : undefined;
  const gn = graph?.nodes.get(nodeId);
  if (!inst || !graph || !gn) return null;
  const node = gn.node;
  const ranks = treeInstanceNodeRanks(inst, nodeId);
  const have = treeSpentCount(inst.treeNodes, nodeId);
  const lines: string[] = [];
  const over = node.over;
  const printedMods = [
    ...(node.mods ?? []),
    ...(over?.aura?.selfMods ?? []),
    ...(over?.aura?.allyMods ?? []),
    ...(over?.aura?.enemyMods ?? []),
    ...(node.buffs ?? []).flatMap(b => b.mods ?? []),
  ];
  const printedModTopics = new Set(modifierTopics(printedMods));
  const nodeTopics = skillTreeNodeTopics(inst.def, inst, node);
  if (empowermentPassive(inst.def, nodeId)) lines.push('Accepts passive-only empowerment points; each adds rank capacity.');
  const matchedInDesc = new Set<string>();
  if (node.description) lines.push(mechanicProse(node.description, nodeTopics, matchedInDesc));
  const extraNodeTopics = nodeTopics.filter(k => !matchedInDesc.has(k) && !printedModTopics.has(k));
  const summonTree = over?.summon;
  if (have && summonTree?.arts?.balanceSchools) {
    const selected = summonTree.arts.schools?.filter(s => !inst.summonSchools?.length || inst.summonSchools.includes(s.id));
    if (selected?.length) lines.push('Selected: ' + selected.map(s => esc(s.name)).join(', ') + '. Click to change.');
  }
  if (have && node.choiceActions?.length) lines.push('Click for ' + node.choiceActions.map(a => esc(a.label)).join(', ') + '.');
  if (summonTree?.count !== undefined) lines.push(`${summonTree.count} summoned per birth`);
  if (summonTree?.maxActive !== undefined) lines.push(`base active cap ${summonTree.maxActive}`);
  if (summonTree?.duration !== undefined) lines.push(summonTree.duration ? `base lifespan ${summonTree.duration}s` : 'no lifespan limit');
  if (summonTree?.replenish) lines.push(`replenishes every ${summonTree.replenish.interval}s; ${summonTree.replenish.toggle ? 'toggle future births on/off; existing bodies remain' : 'replaces casting'}`);
  const pct = (v: number): string => `${Math.round(v * 100)}%`;
  if (over?.arcDeg !== undefined) lines.push(`arc ${over.arcDeg}°`);
  if (over?.spreadDeg !== undefined) lines.push(`spread ${over.spreadDeg}°`);
  if (over?.channel?.ramp) lines.push(`held damage ramps +${pct(over.channel.ramp.per)}/s to +${pct(over.channel.ramp.max)}`);
  if (over?.channel?.rampMove) lines.push(`held stride frees +${pct(over.channel.rampMove.per)}/s to +${pct(over.channel.rampMove.max)}`);
  for (const mo of node.mods ?? []) lines.push(modifierHtml(mo));
  // TreeAuraPatch affects recipients inside the field, not the casting stat sheet.
  for (const mo of over?.aura?.selfMods ?? []) lines.push('While your aura is active: ' + modifierHtml(mo));
  for (const mo of over?.aura?.allyMods ?? []) lines.push('Allies in aura: ' + modifierHtml(mo));
  for (const mo of over?.aura?.enemyMods ?? []) lines.push('Enemies in aura: ' + modifierHtml(mo));
  for (const patch of node.buffs ?? []) {
    for (const mo of patch.mods ?? []) lines.push('While blessed: ' + modifierHtml(mo));
  }
  if (node.graft) {
    const s = SUPPORTS[node.graft.support];
    lines.push(`inscribes ${s ? inspectionLink(supportReferenceKey(s.id), s.name) : esc(node.graft.support)} L${node.graft.level ?? 1} — slot-free`);
    if (s) lines.push(supportDescription(s));
  }
  const triggerMods = [...(node.mods ?? []), ...(node.graft ? SUPPORTS[node.graft.support]?.mods ?? [] : [])];
  const triggerRefs = modTriggerReferences(triggerMods);
  const triggerKeys = triggerRefs.map(r => r.key);
  if (extended && triggerRefs.length) {
    for (const r of triggerRefs) lines.push(`<span style="color:#c9c1b1"><strong>${inspectionLink(r.key,r.name)}</strong> — ${esc(r.text)}</span>`);
  }
  const remainingTopics = extended ? extraNodeTopics.filter(k => !triggerKeys.includes(k))
    : [...extraNodeTopics, ...triggerKeys.filter(k => !printedModTopics.has(k) && !matchedInDesc.has(k))];
  if (remainingTopics.length) lines.push(`<div class="tt-meta tt-inspect-only">${tooltipLinks(remainingTopics)}</div>`);
  if (ranks > 1) lines.push(`<span style="color:#8a8678">${ranks} ranks — each point applies the payload again</span>`);
  const limb = treeLimbOfNode(inst.def, nodeId);
  const isLimbRoot = limb ? graph.limbRoots.get(limb.id) === nodeId : false;
  const kindLabel = gn.kind === 'keystone' ? 'capstone'
    : gn.kind === 'major' ? (isLimbRoot ? 'identity' : 'major')
    : 'node';
  let meta: string;
  if (have >= ranks) {
    meta = ranks > 1 ? `walked — ${have}/${ranks} ranks` : 'walked';
  } else {
    const why = this.getWorld().memorySecondaryRefusal(skillId) ?? treeNodeRefusal(inst, nodeId) ?? this.getWorld().swapRefusal(seat, 'socket');
    meta = why ? esc(why)
      : have > 0 ? `${have}/${ranks} ranks — click to deepen`
      : ranks > 1 ? `click to spend a point (${ranks} ranks)` : 'click to spend a point';
  }
  if (gn.excludes.size) {
    meta += `<br><span style="color:#a08a6a">seals: ${[...gn.excludes].map(e => esc(graph.nodes.get(e)?.node.name ?? e)).join(', ')}</span>`;
  }
  if (gn.links.length > 1) {
    meta += `<br><span style="color:#8a8678">after any of: ${gn.links.map(l => esc(graph.nodes.get(l)?.node.name ?? l)).join(', ')}</span>`;
  }
  return {
    title: `${esc(node.name)}${limb && limb.name !== node.name ? ` · ${esc(limb.name)}` : ''}`,
    description: lines.join('<br>'),
    meta: `${kindLabel} — ${meta}`,
  };
}
