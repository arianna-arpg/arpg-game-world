import { skillIconSvg, supportIconFace } from '../../render/skillIcons';
import { empowermentPoints, empowermentRank, hasEmpowermentPassive, skillInstanceName } from '../../engine/skillEmpowerment';
import { skillMergePlan } from '../../engine/skillMerge';
import { SKILL_EMPOWERMENT } from '../../data/skillEmpowerment';
import { oracleReliquaryHtml, oracleReliquaryResultsHtml } from '../reliquary';
import { RELIC_COPY } from '../reliquaryPresentation';
import { personalStashHtml } from '../stash';
import { independentPanelSeat } from '../panelPlacement';
import { MEMORY_RECALL_UI_CFG, requestMemoryRecall } from '../memoryRecall';
import { recallStatus } from '../recallMotion';
import { facetMark, memoryWisp, signOf } from '../../render/vis/recallArt';
import { ATTRIBUTES } from '../../engine/stats';
import { essenceTierForLevel, SKILL_RARITIES, treeSpentBranch, type SkillDef, type SkillRarity } from '../../engine/skills';
import { ITEM_RARITIES, socketCap, type ItemInstance } from '../../engine/items';
import { skillGemPayloadOf, skillOfGemItem, supportOfGemItem } from '../../engine/gemitems';
import { memoryProvenanceLabel, MEMORY_CFG, MEMORY_KINDS, memoryFacets, memoryKindOf, type MemoryRecallResult } from '../../engine/memories';
import { GEM_DROP_CFG } from '../../engine/loot';
import { findCarried } from '../../engine/containers';
import { itemFaceHtml, supportBadgeHtml } from '../../render/itemIcons';
import { ABILITY_ICON_VIEW } from '../../render/abilityArtwork';
import { TRACE_CFG, traceSlipCapFor } from '../../engine/trace';
import { lastSalvageDetails } from '../salvageMotion';
import { riteDetails } from '../fontRiteMotion';
import type { WorkshopBlock, WorkshopCue } from '../../engine/workshop';
import { mergeBlock } from '../../engine/memoryBlock';
import { affixLineValue, itemGridSize } from '../../engine/itemgen';
import { inspectionLink } from '../inspectableTooltips';
import { skillReferenceKey, supportReferenceKey } from '../../meta/mechanics';
import { ITEM_BASES } from '../../data/itembases';
import { ABILITY_ESSENCE_CFG, ABILITY_ESSENCES, abilityEssenceOfTier, ESSENCES, FONT_CFG, type AbilityCost, type EssenceCost } from '../../data/essences';
import { CRAFT_CFG, craftableAffixesFor, craftedCount, expertiseProgress, expertiseRank, salvageItemYield, salvageSkillYield, salvageSupportYield, sellItemYield, sellSkillYield, sellSupportYield } from '../../engine/crafting';
import { SKILLS, SKILL_LIST } from '../../data/skills';
import { dndCancel, dndCarried } from '../dnd';
import { isPadPointerId } from '../padpointer';
import { uiScaleNow } from '../uiScale';
import { MONSTERS, type MonsterDef } from '../../data/monsters';
import { SUPPORTS, SUPPORT_LIST } from '../../data/supports';
import type { Seat, VendorEntry, VendorHoldRow, World } from '../../engine/world';
import { featureEnabled, FEATURE, isSkillUnlockedForDrop, isVaultAvailable, isSupportUnlockedForDrop, gemDropKey } from '../../meta/account';
import { resolveBindTokens } from '../../meta/settings';
import { PAD_CFG, padDisplay } from '../../core/gamepad';
import { esc } from '../dom';
import { hideTooltip } from '../tooltip';
import { runRuneMinigame, runSmithMinigame } from '../minigames';
import { VENDORS, VENDOR_CFG, type VendorDef } from '../../data/vendors';
import { oracleRerollCost } from '../../data/essences';
import { ITEM_AFFIXES } from '../../data/itemaffixes';
import { formatModLine } from '../../engine/items';
import { memoryProgressionOpen } from '../../meta/memoryUnlocks';
import { panelMoved } from '../panelmove';
import { SCRAP_CURSOR, BREAK_CURSOR, SALVAGE_STATION, type SalvageModeView } from './sharedFormatters';
import type { UI } from '../panels';

// ---------------------------------------------------------- salvage station

export function showSalvage(this: UI, seatId?: string): void {
  this.ownPanel(this.salvageMenu, this.couchSeatFor(seatId));
  this.salvageOpen = true;
  // THE BREAKER'S EYE: arriving at the bench opens the bag beside it — the
  // inventory IS the salvage menu (click things to break them once the
  // hammer is up; the station panel holds the sweeps and the craft bench)
  // — and ARMS the hammer only by THE ARRIVAL CHOICE (SALVAGE_STATION).
  // Never steal a bag another couch seat is browsing — the seat-match gate
  // (salvageLaneFor) keeps the hammer off a borrowed panel anyway.
  if (SALVAGE_STATION.autoArm) this.benchBreakMode = true;
  if (SALVAGE_STATION.openBag && !this.inventoryOpen) this.openInventory(this.panelSeat(this.salvageMenu).id);
  this.salvageMenu.classList.remove('hidden');
  this.refreshSalvage();
  this.refreshInventory(); // re-render the bag with benchBreakMode's verbs armed
  this.folio.adopt('salvage');
}

export function closeSalvage(this: UI): void {
  this.salvageOpen = false;
  this.salvageMenu.classList.add('hidden');
  this.craftTargetUid = null;
  // Next bench visit re-arms fresh — or waits for the toggle, by THE
  // ARRIVAL CHOICE.
  this.benchBreakMode = SALVAGE_STATION.autoArm;
  this.applyBreakChrome();
  if (this.inventoryOpen) this.refreshInventory(); // shed the break verbs
  hideTooltip();
}

// ------------------------------------------------- the Sacrificial Font ---
// THE FONT SCREEN (skill-mode trees M1 — docs/design/skill-modes.md §5/§7,
// the M-ECON UI debt paid): the station's dedicated panel. Three recipe
// tabs — MERGE (triples fuse up a rarity), CONVERT (essence tiers up/down),
// RESET (the tree-respec ritual) — every row a DETERMINISTIC PREVIEW LINE
// of exactly what the recipe will do, refusals in the standing words (the
// keeper's mark, the field discipline). The engine recipes are the gates
// (fontMergeSkill / fontConvertEssence / fontResetTree); this panel only
// speaks them. The drawer's inline affordances stand — this screen is the
// station's own face on the same intents.

export function showFont(this: UI, seatId?: string): void {
  this.ownPanel(this.fontMenu, this.couchSeatFor(seatId));
  this.fontOpen = true;
  this.fontMenu.classList.remove('hidden');
  this.refreshFont();
  this.folio.adopt('font');
}

export function closeFont(this: UI): void {
  this.fontRiteMotion.stop();
  this.fontOpen = false;
  this.fontMenu.classList.add('hidden');
  hideTooltip();
}

// --- THE RECALL (skill-items M2/M3, docs/design/skill-items.md §3b) -------
// The pouches' picker: rows grouped by dropper (portrait + name + ×count),
// THE LEAN CHIPS restating the exact derived weights the cut will roll
// (drawn == rolled — the view and the roller share World.memoryLeanOf),
// one press = one unit (FIFO within the group), the reveal as an event.
// A PREFORMED pouch interposes THE FACET choice (three triad cards, each
// naming its triad's three attributes — the cards double as attribute
// teaching, walk-2 ruled) before the RECALL buttons arm.

export function showRecall(this: UI, uid: number, seatId?: string): void {
  this.recallBatch.stop();
  this.recallMotion.reset();
  this.recallWorld = this.getWorld();
  this.recallOwner = this.couchSeatFor(seatId);
  this.recallRefreshAt = 0;
  hideTooltip(); // Retire the pouch card before opening its recall choice.
  this.ownPanel(this.recallMenu, this.couchSeatFor(seatId));
  this.recallOpen = true;
  this.recallUid = uid;
  this.recallFacet = null;
  this.recallReveals.clear();
  this.recallMenu.classList.remove('hidden');
  this.refreshRecall();
  this.folio.adopt('recall');
}

export function closeRecall(this: UI): void {
  this.recallBatch.stop();
  this.recallMotion.reset();
  this.recallWorld = null;
  this.recallOwner = null;
  this.recallOpen = false;
  this.recallMenu.classList.add('hidden');
  hideTooltip();
}

/** Reconcile a visible recall with live bag space and the surrounding panels. */
export function syncRecall(this: UI): void {
  if (!this.recallOpen) return;
  const world = this.getWorld(), seat = this.panelSeat(this.recallMenu);
  if (world !== this.recallWorld || seat !== this.recallOwner || !world.seats.includes(seat) || seat.actor.dead) {
    this.closeRecall(); return;
  }
  const now = performance.now(), wasActive = this.recallBatch.active, wasPaused = this.recallBatch.paused;
  const got = !this.escapeMenuOpen && !this.minigameActive && this.folioDrawn(this.recallMenu)
    ? this.recallBatch.tick(world, seat, this.recallUid, now) : null;
  if (got) rememberRecall.call(this, got.group, got.result);
  let changed = !!got || wasActive !== this.recallBatch.active || wasPaused !== this.recallBatch.paused;
  if (now >= this.recallRefreshAt) {
    this.recallRefreshAt = now + MEMORY_RECALL_UI_CFG.refreshMs;
    const view = world.memoryRecallView(seat, this.recallUid);
    changed ||= this.recallViewKey !== JSON.stringify(view && [view.total, view.refusal, view.groups.map(g => [g.key, g.count])]);
  }
  if (changed) this.refreshRecall();
  if (got && this.inventoryOpen && this.panelSeat(this.inventory) === seat) this.refreshInventory();
  if (this.folioDrawn(this.recallMenu)) this.recallMotion.frame(now);
  placeRecall.call(this);
}

function placeRecall(this: UI): void {
  if (!this.recallOpen || !this.folioDrawn(this.recallMenu) || panelMoved(this.recallMenu)) return;
  const c = MEMORY_RECALL_UI_CFG, scale = uiScaleNow(), edge = c.edge * scale;
  const bottom = Math.max(edge, Math.min(window.innerHeight - edge,
    (this.hudCluster?.()?.y ?? window.innerHeight) - edge));
  const visible = (el: HTMLElement) => !el.classList.contains('hidden') && this.folioDrawn(el);
  const neighbors = [this.inventory, ...this.inventoryPages.entries().map(p => p.el),
    ...document.querySelectorAll<HTMLElement>('.build-ribbons, .folio-strip')]
    .filter(visible).map(el => el.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0);
  const width = c.width * scale;
  const seat = independentPanelSeat({ left: edge, right: Math.max(edge, window.innerWidth - edge), top: edge, bottom },
    neighbors, { left: (window.innerWidth - width) / 2, top: window.innerHeight * c.topFraction, width },
    c.minWidth * scale, c.gap * scale);
  this.recallMenu.dataset.recallLayout = '1';
  for (const [key, value] of Object.entries(seat)) this.recallMenu.style.setProperty('--recall-' + key, (value / scale) + 'px');
}

function rememberRecall(this: UI, group: string, got: MemoryRecallResult): void {
  this.recallReveals.set(group, {
    name: got.name, itemUid: got.itemUid, id: got.id, kind: got.kind,
    color: got.kind === 'skill' ? SKILL_RARITIES[got.rarity ?? 'common'].color : (SUPPORTS[got.id]?.color ?? '#b8b8b8'),
    sockets: got.kind === 'skill' ? SKILL_RARITIES[got.rarity ?? 'common'].sockets : 0,
  });
  const reveal = this.recallReveals.get(group)!;
  this.recallMotion.receive(group, this.recallFacet, {
    face: got.kind === 'support' ? supportIconFace(reveal) : SKILLS[got.id] ?? reveal,
    color: reveal.color, sockets: reveal.sockets,
  });
  this.memFlash.set(got.itemUid, Date.now() + 1700);
}

export function refreshRecall(this: UI): void {
  if (!this.recallOpen) return;
  const world = this.getWorld();
  const seat = this.panelSeat(this.recallMenu);
  const view = world.memoryRecallView(seat, this.recallUid);
  // The pouch left the bag — the panel follows it out, UNLESS reveals
  // still owe their showing (the pouch SPENT itself: the last grants
  // stand until the player closes the panel).
  if (!view && this.recallReveals.size === 0) { this.closeRecall(); return; }
  if (view) this.recallKind = view.kind;
  const mk = MEMORY_KINDS[this.recallKind];
  const groups = view?.groups ?? [];
  const total = view?.total ?? 0;
  this.recallViewKey = JSON.stringify(view && [view.total, view.refusal, view.groups.map(g => [g.key, g.count])]);
  const refusal = view?.refusal ?? null;
  // THE FACET (M3, §4 lane 2 — walk-2 ruled): a Preformed pouch arms its
  // RECALL buttons only once a triad is committed. The three cards derive
  // LIVE from the attribute registry (memoryFacets — the exact fold the
  // trued cut rolls) and TEACH: each names its triad's three attributes.
  const needsFacet = mk.facets;
  if (needsFacet && this.recallFacet && !memoryFacets().some(f => f.id === this.recallFacet)) this.recallFacet = null;
  const facetChosen = !needsFacet || this.recallFacet !== null;
  const facetStrip = needsFacet ? `
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 6px">
      ${memoryFacets().map(f => {
        const sel = this.recallFacet === f.id;
        const tone = signOf(f.id).color;
        return `<button data-mem-facet="${f.id}" aria-pressed="${sel}" ${!view || this.recallBatch.active ? 'disabled' : ''}
          style="position:relative;overflow:hidden;flex:1 1 94px;min-width:0;overflow-wrap:anywhere;text-align:left;padding:4px 6px;
          background:${sel ? tone + '1c' : '#1c1824'};border:1px solid ${sel ? tone : '#3a3644'};
          border-radius:4px;cursor:var(--cursor-point, pointer)">
          ${sel ? '<canvas aria-hidden="true" width="320" height="120" class="recall-trace"></canvas>' : ''}
          <span style="display:flex;gap:4px;align-items:center;font-size:11px;font-weight:bold;color:${sel ? tone : '#d8d0c0'}">${facetMark(f.id)} ${f.label}</span>
          <div style="font-size:9px;color:#9a94a8">${f.attrs.map(a => a.label).join(' · ')}</div>
        </button>`;
      }).join('')}
    </div>
    ` : '';
  const chipStyle = 'display:inline-flex;align-items:center;gap:3px;padding:1px 5px;margin:1px 2px;'
    + 'background:#241d2e;border:1px solid #4a3a5a;border-radius:8px;font-size:9px';
  const revealHtml = (reveal: { name: string; color: string; sockets: number; itemUid: number; id: string; kind: string }): string =>
    `<div data-recall-result style="margin-top:2px;font-size:10px;color:${reveal.color}">
      <span class="ability-icon-holder" style="display:inline-flex;width:14px;height:14px;border-radius:2px;background:${reveal.color}33;border:1px solid ${reveal.color};
        align-items:center;justify-content:center;font-size:6px;vertical-align:middle">${skillIconSvg(reveal.kind === 'support' ? supportIconFace(reveal) : SKILLS[reveal.id] ?? {id:reveal.id,name:reveal.name,color:reveal.color},14)}</span>
      ${reveal.kind === 'support' && SUPPORTS[reveal.id] ? inspectionLink(supportReferenceKey(reveal.id), reveal.name) : SKILLS[reveal.id] ? inspectionLink(skillReferenceKey(reveal.id), reveal.name) : esc(reveal.name)}${reveal.sockets ? ` <span style="color:#9a94a8">${'◆'.repeat(reveal.sockets)}</span>` : ''}
      ${seat.meta.items.some(i=>i.uid===reveal.itemUid && i.gem) ? `<button data-mem-find="${reveal.itemUid}" style="margin-left:6px;padding:3px 7px;font-size:10px">View in bag</button>` : ''}</div>`;
  const portraitOf = (def: MonsterDef | undefined, key: string): string =>
    `<span data-recall-source="${esc(key)}">
      ${def ? this.monsterPortraitHtml(def, false, 42) : memoryWisp(mk.color, 36)}
      <canvas data-recall-echo width="192" height="192" aria-hidden="true"></canvas>
    </span>`;
  const rows = groups.map(g => {
    const def = MONSTERS[g.d];
    const reveal = this.recallReveals.get(g.key);
    // THE LEAN CHIPS — the row's honest odds face (§3b): the kit skills
    // as their own icon chips × the kit mult; a kit that teaches nothing
    // shows its gemBias tag chips at the standing ×2.5; neither → the
    // wide pool, plain. The engine derived these from the same fold the
    // cut rolls.
    const chips = g.rung === 'pinned' && g.pin
      // THE PROMISE's row: the sealed gem IS the odds face — one chip, the
      // grant itself (and its pinned grade where the spoil named one).
      ? `<span style="${chipStyle}" title="${esc(g.pin.name)} — ${MEMORY_CFG.strings.pinned} this very memory">
          <span class="ability-icon-holder" style="width:12px;height:12px;border-radius:2px;background:${g.pin.color}33;border:1px solid ${g.pin.color};
            display:inline-flex;align-items:center;justify-content:center;font-size:6px;color:${g.pin.color}">${skillIconSvg(g.pin.kind === 'support' ? supportIconFace(g.pin) : SKILLS[g.pin.id] ?? g.pin,12)}</span>
          <span style="color:${g.pin.rarity ? SKILL_RARITIES[g.pin.rarity].color : '#c8bce0'}">${g.pin.kind === 'support' && SUPPORTS[g.pin.id] ? inspectionLink(supportReferenceKey(g.pin.id), g.pin.name) : SKILLS[g.pin.id] ? inspectionLink(skillReferenceKey(g.pin.id), g.pin.name) : esc(g.pin.name)}${g.pin.rarity ? ` · ${SKILL_RARITIES[g.pin.rarity].label}` : ''}</span></span>`
      : needsFacet
      ? `<span style="color:#5a5668;font-size:9px">the committed facet decides</span>`
      : g.rung === 'kit'
        ? g.kit.map(c => `<span style="${chipStyle}" title="${c.name} — ×${c.mult} lean">
            <span class="ability-icon-holder" style="width:12px;height:12px;border-radius:2px;background:${c.color}33;border:1px solid ${c.color};
              display:inline-flex;align-items:center;justify-content:center;font-size:6px;color:${c.color}">${skillIconSvg(SKILLS[c.id] ?? c,12)}</span>
            <span style="color:#c8bce0">×${c.mult}</span></span>`).join('')
        : g.rung === 'bias'
          ? g.tags.map(t => `<span style="${chipStyle}" title="tag lean — ×${GEM_DROP_CFG.biasMult}">
              <span style="color:#b8a2e8">#${t}</span><span style="color:#c8bce0">×${GEM_DROP_CFG.biasMult}</span></span>`).join('')
          : `<span style="color:#5a5668;font-size:9px">the wide pool</span>`;
    // THE REVEAL (§3b): the row flips to the granted skill — icon, name,
    // rarity color, socket pips — until the next press re-arms it.
    const revealLine = reveal ? revealHtml(reveal) : '';
    const canRecall = !refusal && facetChosen && !this.recallBatch.active;
    return `<div class="recall-row" style="order:${this.recallMotion.order(g.key)}">
      ${portraitOf(def, g.key)}
      <div style="flex:1;min-width:0">
        <div style="font-size:11px;color:#e0d8c8">${esc(g.name)} <span style="color:#9a94a8">×${g.count}</span></div>
        <div>${chips}</div>${revealLine}
      </div>
      <button data-mem-recall="${esc(g.key)}" ${canRecall ? '' : 'disabled'}
        ${refusal || !facetChosen ? `title="${esc(refusal ?? MEMORY_CFG.strings.noFacet)}"` : ''}
        style="padding:4px 10px;font-size:10px;background:${canRecall ? '#2a2138' : '#1a1722'};
        border:1px solid ${canRecall ? mk.color : '#3a3644'};border-radius:4px;
        color:${canRecall ? '#e8e0f8' : '#5a5668'};cursor:var(--cursor-point, pointer)">${view?.gate
          ? '<span style="opacity:0">RECALL</span><canvas class="recall-trace" data-recall-block aria-hidden="true" width="200" height="80"></canvas>'
          : 'RECALL'}</button>
    </div>`;
  }).join('');
  // A SPENT group keeps its reveal row (portrait + the grant, no button):
  // the last unit's answer must outlive the group it emptied, or the
  // reveal event eats itself.
  const spent = [...this.recallReveals.entries()]
    .filter(([key]) => !groups.some(g => g.key === key))
    .map(([key, reveal]) => {
      // A reveal is keyed by GROUP KEY; the dropper id is its head (a
      // pinned promise's key carries the gem after the bar).
      const d = key.split('|')[0];
      const def = MONSTERS[d];
      return `<div class="recall-row" style="order:${this.recallMotion.order(key)}">
        ${portraitOf(def, key)}
        <div style="flex:1;min-width:0">
          <div style="font-size:11px;color:#8a8678">${esc(memoryProvenanceLabel(d, def?.name))} <span style="color:#5a5668">— spent</span></div>
          ${revealHtml(reveal)}
        </div>
      </div>`;
    }).join('');
  // Keep the header and batch control mounted while results change, so a
  // pointer-down/up or keyboard focus cannot be lost to the next reveal.
  if (!this.recallMenu.querySelector('[data-memory-body]')) {
    this.writePanelHtml(this.recallMenu, `${this.closeGlyphHtml()}
      <h2 class="recall-title"><span data-memory-title></span></h2>
      <div class="recall-toolbar"><button data-mem-all type="button" style="min-width:5.5em">Open all</button>
        ${recallStatus}</div>
      <div data-memory-body></div>`);
    this.recallMenu.querySelector('[data-mem-all]')!.addEventListener('click', () => {
      if (this.recallBatch.active) {
        this.recallBatch.stop();
        this.recallMotion.cancel();
      }
      else this.recallBatch.start(this.getWorld(), this.panelSeat(this.recallMenu), this.recallUid, this.recallFacet ?? undefined);
      this.refreshRecall();
    });
  }
  const title = this.recallMenu.querySelector<HTMLElement>('[data-memory-title]')!;
  title.style.color = mk.color;
  title.textContent = mk.name.replace(/Memory$/, 'Memories') + ' · ' + total + ' held';
  const all = this.recallMenu.querySelector<HTMLButtonElement>('[data-mem-all]')!;
  all.textContent = this.recallBatch.active ? 'Stop' : 'Open all';
  all.disabled = !this.recallBatch.active && (!total || !facetChosen);
  all.title = this.recallBatch.active ? 'Stop opening this pouch.'
    : 'Open every Memory in this pouch. Pauses when the bag is full and resumes when space is available.';
  const body = this.recallMenu.querySelector<HTMLElement>('[data-memory-body]')!;
  this.panelHtmlRev++;
  body.innerHTML = `
    <div data-memory-purpose style="font-size:11px;line-height:1.5;color:#c8bce0;margin-bottom:6px">${esc(mk.recallDescription)}</div>
    ${facetStrip}
    <div style="display:flex;flex-direction:column">${rows}${spent}</div>`;
  this.recallMenu.querySelectorAll<HTMLElement>('[data-mem-find]').forEach(el => {
    el.addEventListener('click', () => {
      const owner=this.panelSeat(this.recallMenu), uid=Number(el.dataset.memFind);
      if (!owner.meta.items.some(i=>i.uid===uid && i.gem) || !this.openInventory(owner.id)) return;
      this.closeRecall();
      this.memFlash.set(uid,Date.now()+1700); this.refreshInventory();
    });
  });
  this.recallMenu.querySelectorAll<HTMLElement>('[data-mem-facet]').forEach(el => {
    el.addEventListener('click', () => {
      this.recallBatch.stop();
      this.recallMotion.choose(el.dataset.memFacet!);
      this.recallFacet = el.dataset.memFacet!;
      this.refreshRecall();
    });
  });
  this.recallMenu.querySelectorAll<HTMLElement>('[data-mem-recall]').forEach(el => {
    el.addEventListener('click', () => {
      const dropper = el.dataset.memRecall!;
      const got = requestMemoryRecall(this.getWorld(), this.panelSeat(this.recallMenu), this.recallUid,
        dropper, needsFacet ? this.recallFacet ?? undefined : undefined);
      if (got) rememberRecall.call(this, dropper, got);
      this.refreshRecall();
      if (this.inventoryOpen) this.refreshInventory();
    });
  });
  this.paintPortraitsIn(this.recallMenu);
  this.recallMotion.sync(this.recallMenu, view, this.recallFacet, needsFacet, this.recallBatch.active);
  placeRecall.call(this);
}

export function refreshFont(this: UI): void {
  if (!this.fontOpen) return;
  const world = this.getWorld();
  const seat = this.panelSeat(this.fontMenu);
  const m = seat.meta;
  // Walking away closes the screen (the station panels' proximity law).
  if (!world.nearFont(seat)) { this.closeFont(); return; }

  const treesOpen = [...m.knownSkills.values()].some(inst => inst.def.tree && !world.memorySecondaryRefusal(inst.def.id));
  if (this.fontTab === 'reset' && !treesOpen) this.fontTab = 'merge';

  const lastRite = world.lastFont?.get(seat);
  const detail = lastRite ? esc(riteDetails(lastRite)) : '';
  const tabBtn = (id: typeof this.fontTab, label: string): string =>
    `<button class="book-tab ${this.fontTab === id ? 'active' : ''}" data-fonttab="${id}">${label}</button>`;
  const wallet = ABILITY_ESSENCES.map(d =>
    `<span style="color:${d.color};margin-right:8px" title="${d.label}">${d.glyph} ${m.abilityEssences[d.id] ?? 0}</span>`).join('');

  let body = '';
  if (this.fontTab === 'merge') {
    const groups = new Map<string, { def: SkillDef; rarity: SkillRarity }>();
    for (const item of m.items) {
      const p = skillGemPayloadOf(item), def = p && SKILLS[p.skillId];
      if (p && def) groups.set(p.skillId + ':' + p.rarity, { def, rarity: p.rarity });
    }
    const rows = [...groups.values()]
      .filter(g => g.rarity === 'legendary' ? SKILL_EMPOWERMENT.enabled : FONT_CFG.merge[g.rarity] !== undefined)
      .sort((a, b) => a.def.name.localeCompare(b.def.name))
      .map(g => {
        const plan = skillMergePlan(m.items, g.def.id, g.rarity);
        const result = plan.result;
        const ready = !plan.refusal && !!result;
        const preview = result
          ? plan.need + '× ' + g.def.name + ' (' + SKILL_RARITIES[g.rarity].label + ') → ' + skillInstanceName(result)
            + ' (' + SKILL_RARITIES[result.rarity!].label + '), level ' + result.level
          : plan.available + '/' + plan.need + ' carried — ' + plan.refusal;
        const barred = plan.barred ? ' · ' + plan.barred + ' locked or granted' : '';
        const reward = result && empowermentRank(result)
          ? '<div style="color:#e8b878;font-size:10px">' + empowermentPoints(result) + ' passive-only point' + (empowermentPoints(result) === 1 ? '' : 's') + ' from empowerment'
            + (hasEmpowermentPassive(result.def) ? '' : ' · banked until this art has a passive slot') + '</div>' : '';
        return '<div class="skill-entry" style="border-left:3px solid ' + SKILL_RARITIES[g.rarity].color + '">'
          + '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">'
          + '<span style="font-size:11px">' + esc(preview + barred) + '</span>'
          + '<button data-fontmerge="' + g.def.id + ':' + g.rarity + '" ' + (ready ? '' : 'disabled') + '>'
          + (g.rarity === 'legendary' ? 'Empower' : 'Reforge') + '</button></div>' + reward
          + '<div style="font-size:9px;color:#8a8678">' + (g.rarity === 'legendary'
            ? 'Keeps the highest-rank copy’s tree, inscriptions and attunement. Donor inscriptions return to your bag; overflow drops at your feet.'
            : 'Keeps the highest input level. Inscriptions return to your bag; overflow drops at your feet.') + '</div></div>';
      }).join('');
    body = rows || '<div style="color:#8a8678;font-size:11px">Carry matching Art Memories to reforge them. Matching legendary copies can be empowered.</div>';
  } else if (this.fontTab === 'convert') {
    body = ABILITY_ESSENCES.slice(0, -1).map((lo, i) => {
      const hi = ABILITY_ESSENCES[i + 1];
      const canUp = (m.abilityEssences[lo.id] ?? 0) >= FONT_CFG.convertUp;
      const canDown = (m.abilityEssences[hi.id] ?? 0) >= 1;
      return `<div class="skill-entry" style="border-left:3px solid ${hi.color}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <span style="font-size:11px">${FONT_CFG.convertUp}× <span style="color:${lo.color}">${lo.glyph} ${lo.label}</span>
            → 1× <span style="color:${hi.color}">${hi.glyph} ${hi.label}</span></span>
          <button data-fontconv="${lo.tier}:up" ${canUp ? '' : 'disabled'}>Refine</button>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:2px">
          <span style="font-size:11px">1× <span style="color:${hi.color}">${hi.glyph} ${hi.label}</span>
            → ${FONT_CFG.convertDown}× <span style="color:${lo.color}">${lo.glyph} ${lo.label}</span></span>
          <button data-fontconv="${hi.tier}:down" ${canDown ? '' : 'disabled'}>Break down</button>
        </div>
      </div>`;
    }).join('')
      + `<div style="font-size:9px;color:#6a6478;margin-top:4px">Deliberately lossy both ways — conversion never beats farming at depth.</div>`;
  } else {
    const why = world.swapRefusal(seat, 'socket');
    const rows = [...m.knownSkills.values()]
      .filter(inst => inst.treeNodes?.length && !world.memorySecondaryRefusal(inst.def.id))
      .map(inst => {
        const cost: AbilityCost = { tier: essenceTierForLevel(inst.level), count: FONT_CFG.reset.count };
        const dd = abilityEssenceOfTier(cost.tier);
        const afford = world.canAffordAbilityEssence(seat, cost);
        const branch = treeSpentBranch(inst);
        const n = inst.treeNodes!.length;
        const preview = `${skillInstanceName(inst)} — ${branch ? `the ${branch.name} path, ` : ''}${n} spent point${n === 1 ? '' : 's'} refunded for ${cost.count}× ${dd.label}`;
        const refusal = why ?? (afford ? null : `the ritual asks ${cost.count}× ${dd.label}`);
        return `<div class="skill-entry" style="border-left:3px solid ${inst.def.color}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
            <span style="font-size:11px">${preview}</span>
            <button data-fontreset="${inst.def.id}" ${refusal ? `disabled title="${esc(refusal)}"` : ''}>
              ↺ Unmake (${this.abilityCostText(cost)})</button>
          </div>
          ${refusal ? `<div style="font-size:9px;color:#8a8678">${refusal}</div>` : ''}
        </div>`;
      }).join('');
    body = rows || `<div style="color:#8a8678;font-size:11px">No spent Ability points to unmake.
      The ritual refunds an art's WHOLE tree (never node-wise), priced in its current band.</div>`;
  }

  this.writePanelHtml(this.fontMenu, `
    ${this.closeGlyphHtml()}<h2 style="color:#b06bd4" ${detail ? `title="${esc(detail)}" aria-description="${esc(detail)}"` : ''}>Sacrificial Font</h2>
    <div style="font-size:11px;color:#8a8678;margin-bottom:6px">
      Memories merged, essences broken, choices unmade. &nbsp;${wallet}</div>
    <div class="book-tabs" style="margin-bottom:8px">
      ${tabBtn('merge', 'Merge')}${tabBtn('convert', 'Convert')}${treesOpen ? tabBtn('reset', 'Reset') : ''}
    </div>
    ${body}
    <div class="bind-btns panel-foot">
      ${FONT_CFG.passiveRespec.enabled ? `<button data-fontpassives ${world.passiveRefundRefusal(seat) ? 'disabled' : ''}>Refund passives</button>` : ''}
      <button data-fontclose>Leave the font</button></div>`);

  const q = <T extends HTMLElement>(sel: string): T[] => [...this.fontMenu.querySelectorAll<T>(sel)];
  const perform = (btn: HTMLButtonElement, selector: string, action: import('../../net/intent').MetaAction): void => {
    const prior = world.lastFont?.get(seat), contact = btn.getBoundingClientRect();
    const tab = this.fontTab;
    this.requestMemory(this.fontMenu, selector, action, () => {
      this.refreshFont();
      if (this.inventoryOpen) this.refreshInventory();
    });
    const cue = world.lastFont?.get(seat);
    if (!cue || cue === prior || !this.fontOpen) return;
    this.fontRiteMotion.show(cue, this.fontMenu, contact, () =>
      this.fontOpen && this.fontTab === tab && this.getWorld() === world &&
      this.panelSeat(this.fontMenu) === seat && this.folioDrawn(this.fontMenu) &&
      world.lastFont.get(seat) === cue);
  };
  q<HTMLButtonElement>('button[data-fonttab]').forEach(btn => btn.addEventListener('click', () => {
    this.fontRiteMotion.stop();
    this.fontTab = btn.dataset.fonttab as typeof this.fontTab;
    this.refreshFont();
  }));
  q<HTMLButtonElement>('button[data-fontmerge]').forEach(btn => {
    const [skillId, grade] = btn.dataset.fontmerge!.split(':'), rarity = grade as SkillRarity;
    const selector = `[data-fontmerge="${CSS.escape(btn.dataset.fontmerge!)}"]`;
    this.bindMemoryLimit(this.fontMenu, btn, selector, () => {
      const plan = skillMergePlan(m.items, skillId, rarity);
      if (plan.refusal) return mergeBlock(plan, m.items, skillId, rarity);
    });
    btn.addEventListener('click', () => perform(btn, selector, { t: 'fontMerge', skillId, rarity }));
  });
  q<HTMLButtonElement>('button[data-fontconv]').forEach(btn => {
    const [raw, direction] = btn.dataset.fontconv!.split(':'), tier = Number(raw), dir = direction as 'up' | 'down';
    const selector = `[data-fontconv="${tier}:${dir}"]`;
    this.bindMemoryLimit(this.fontMenu, btn, selector, () => this.shortMemoryCost(seat,
      { tier, count: dir === 'up' ? FONT_CFG.convertUp : 1 }, dir));
    btn.addEventListener('click', () => perform(btn, selector, { t: 'fontConvert', tier, dir }));
  });
  q<HTMLButtonElement>('button[data-fontreset]').forEach(btn => {
    const skillId = btn.dataset.fontreset!, selector = `[data-fontreset="${CSS.escape(skillId)}"]`;
    this.bindMemoryLimit(this.fontMenu, btn, selector, () => {
      const block = world.swapReadiness(seat, 'socket').block;
      if (block) return { kind: block };
      const inst = m.knownSkills.get(skillId);
      if (inst) return this.shortMemoryCost(seat, { tier: essenceTierForLevel(inst.level), count: FONT_CFG.reset.count });
    });
    btn.addEventListener('click', () => perform(btn, selector, { t: 'fontReset', skillId }));
  });
  this.fontMenu.querySelector<HTMLButtonElement>('[data-fontclose]')?.addEventListener('click', () => this.closeFont());
  this.fontMenu.querySelector<HTMLButtonElement>('[data-fontpassives]')?.addEventListener('click', () => {
    this.closeFont();
    if (!this.toggleTree(seat.id, 'show')) return;
    this.treeRefundMode = true;
    this.refreshTree();
    if (!this.treeFullWindow) this.folio.front('passives');
    this.folioStrip.update();
  });
}

/** Is the breaker's hammer up? (Salvage panel open on its salvage tab,
 *  mode armed.) The INVENTORY half additionally demands both panels
 *  belong to the same couch seat — see salvageLaneFor. */
function breakArmed(this: UI): boolean {
  return this.salvageOpen && this.salvageTab === 'salvage' && this.benchBreakMode && this.folioDrawn(this.salvageMenu);
}

/** Which salvage lane is ARMED over this panel, if any: 'break' under the
 *  bench's hammer, 'sell' under a counter's scrap wheel. Both hosts obey
 *  the couch lens rule — the host and the bag must belong to the SAME
 *  seat (seat B's browsing must never break under seat A's hammer) — and
 *  the bench wins a same-seat tie: its lane studies, the wheel only pays. */
export function salvageLaneFor(this: UI, panel: HTMLElement): 'break' | 'sell' | null {
  if (breakArmed.call(this) && this.panelSeat(this.salvageMenu) === this.panelSeat(panel)) return 'break';
  if (this.vendorOpen && this.scrapMode && this.folioDrawn(this.vendorMenu) && this.panelSeat(this.vendorMenu) === this.panelSeat(panel)) return 'sell';
  return null;
}

/** Cancel the seat's armed inventory verbs, including shelved siblings, so
 *  switching folio tabs cannot silently re-arm a destructive mode. No intent
 *  is sent and no panels close; each mode still re-arms through its toggle. */
export function cancelSalvageMode(this: UI, seatId: string): boolean {
  const armed = [...this.salvageModes].filter(([root, view]) =>
    view.open() && view.armed() && this.panelSeat(root).id === seatId);
  if (!armed.length) return false;
  for (const [, view] of armed) view.setArmed(false);
  if (this.memorySellPopup && this.panelSeat(this.memorySellPopup).id === seatId) this.closeMemorySellPrompt();
  this.endLockHold();
  dndCancel();
  hideTooltip();
  for (const [, view] of armed) view.refresh();
  this.refreshInventory();
  this.applyBreakChrome();
  return true;
}

export function salvageCancelHint(this: UI): string {
  return `Right-click, Esc or ${esc(padDisplay(PAD_CFG.pointer.cancel))} to stop selling/breaking`;
}

/** One seam for the salvage-mode cursor dress: the ⚒ rides the bench and
 *  the ⚙ a counter's armed wheel, each spilling onto the (same-seat)
 *  inventory while armed — and every face comes back clean the moment
 *  its mode stands down. */
export function applyBreakChrome(this: UI): void {
  this.salvageMenu.style.cursor = breakArmed.call(this) ? BREAK_CURSOR : '';
  this.vendorMenu.style.cursor = this.vendorOpen && this.scrapMode ? SCRAP_CURSOR : '';
  const lane = this.salvageLaneFor(this.inventory);
  this.inventory.style.cursor = lane === 'break' ? BREAK_CURSOR : lane === 'sell' ? SCRAP_CURSOR : '';
}

/** THE BREAKER'S EYE, portable — the one salvage control cluster every
 *  salvage-capable view composes (the bench's salvage face, a counter's
 *  scrap section): the arm toggle, the lane's teaching line, and THE
 *  SWEEPS, with the keeper's-lock read woven through. The LANE keeps each
 *  view honest — the bench BREAKS (typed essence + study), a counter
 *  SELLS (coarse, no study) — same controls, same laws, never a verb the
 *  host would refuse (World.salvageLane gates break to the bench, sell to
 *  an open scrap counter). Eligible sets mirror the host's salvageBulk
 *  filters exactly: locks skipped, granted sparks out, worn gear
 *  structurally out of reach. */
function salvageClusterHtml(this: UI, seat: Seat, lane: 'break' | 'sell', armed: boolean): string {
  const m = seat.meta;
  const sell = lane === 'sell';
  const itemY = sell ? sellItemYield : salvageItemYield;
  const skillY = sell ? sellSkillYield : salvageSkillYield;
  const supY = sell ? sellSupportYield : salvageSupportYield;
  const verb = sell ? 'Sell' : 'Break';
  // THE ONE BAG (M1): gear tiles and gem wrappers share m.items — the
  // sweeps split them exactly as the host's salvageBulk filters do.
  const gemItems = m.items.filter(i => i.gem);
  const gearItems = m.items.filter(i => !i.gem && !i.mem && !i.questId && (!i.relicKey || this.getWorld().canRetireRelics(seat)));
  const gearAll = gearItems.filter(i => !i.locked);
  const gearLocked = gearItems.length - gearAll.length;
  const skillRows = gemItems.flatMap(i => {
    const p = skillGemPayloadOf(i);
    return p ? [{ item: i, p }] : [];
  });
  const skillAll = skillRows.filter(r => !r.item.locked && !r.p.granted);
  const skillLocked = skillRows.filter(r => r.item.locked).length;
  const supRows = gemItems.filter(i => i.gem?.kind === 'support');
  const supAll = supRows.filter(i => !i.locked);
  const supLocked = supRows.length - supAll.length;
  const bulkBtn = (
    cat: 'item' | 'skill' | 'support', label: string,
    yields: (EssenceCost | null)[], rarity?: string, color?: string,
  ): string => {
    const n = yields.length;
    const pay = n ? this.essSumText(yields) : '';
    return `<button data-bulk="${cat}${rarity ? `:${rarity}` : ''}" ${n ? '' : 'disabled'}
      ${color ? `style="border-color:${color};color:${color}"` : ''}
      title="${n ? `${verb} ${n} — locked things are skipped` : 'Nothing eligible'}">
      ${label} (${n})${pay ? ` → ${pay}` : ''}</button>`;
  };
  const keptNote = (n: number): string =>
    n > 0 ? ` <span style="color:#8a8678;font-weight:normal;font-size:10px">· ${n} 🔒 kept aside</span>` : '';
  const toggle = sell
    ? `⚙ ${armed ? 'Scrap wheel ON — click things in your bag to sell them' : 'Flip the scrap wheel (click-to-sell in the bag)'}`
    : `⚒ ${armed ? 'Hammer in hand — click things in your bag to break them' : 'Take up the hammer (click-to-break in the bag)'}`;
  const teaches = sell
    ? `Selling pays Coarse Essence by quality and teaches nothing — the bench's hammer studies, the counter's wheel only pays.
        Worn gear never sells — unequip it first.`
    : `Breaking pays Essence by quality and STUDIES each affix (expertise, on the account, survives death).
        Worn gear never breaks — unequip it first.`;
  const tool = sell ? 'the wheel' : 'the hammer';
  const last = this.getWorld().lastSalvage?.get(seat);
  const details = last?.lane === lane ? esc(lastSalvageDetails(last)) : '';
  return `<div class="bind-btns" style="margin-bottom:6px">
        <button data-breaker ${details ? `title="${details}" aria-description="${details}"` : ''} class="${armed ? 'bound' : ''}">
          ${toggle}</button>
      </div>
      <div class="desc" style="color:#8a8678;font-size:10px;margin-bottom:6px">
        ${armed ? `<div>${this.salvageCancelHint()}.</div>` : ''}
        ${teaches} ${armed ? 'With the mode off, ' : ''}<b>${this.lockGestureText()}</b> on anything carried locks 🔒 it:
        locked things refuse ${tool}, and every sweep below skips them. Granted sparks sit out of sweeps.
      </div>
      <h3>Gear${keptNote(gearLocked)}</h3>
      <div class="bind-btns">
        ${bulkBtn('item', `${verb} all`, gearAll.map(itemY))}
        ${(['common', 'magic', 'rare', 'unique'] as const).map(r => bulkBtn(
          'item', ITEM_RARITIES[r].label, gearAll.filter(i => i.rarity === r).map(itemY),
          r, ITEM_RARITIES[r].color)).join('')}
      </div>
      <h3>Art Memories${keptNote(skillLocked)}</h3>
      <div class="bind-btns">
        ${bulkBtn('skill', `${verb} all`, skillAll.flatMap(r => { const inst = skillOfGemItem(r.item); return inst ? [skillY(inst)] : []; }))}
        ${(['common', 'magic', 'rare', 'legendary'] as const).map(r => bulkBtn(
          'skill', SKILL_RARITIES[r].label,
          skillAll.filter(row => row.p.rarity === r).flatMap(row => { const inst = skillOfGemItem(row.item); return inst ? [skillY(inst)] : []; }),
          r, SKILL_RARITIES[r].color)).join('')}
      </div>
      <h3>Inscription Memories${keptNote(supLocked)}</h3>
      <div class="bind-btns">
        ${bulkBtn('support', `${verb} all`, supAll.flatMap(i => { const g = supportOfGemItem(i); return g ? [supY(g)] : []; }))}
      </div>`;
}

/** Wire a composed salvage cluster (the toggle + THE SWEEPS) inside its
 *  hosting view. The host stays sovereign — it owns the armed flag and
 *  its own repaint — and the bag repaints alongside because both verbs
 *  move it. Arming (re)opens the bag beside the counter: the inventory
 *  IS the salvage menu, whichever roof it stands under. */
function bindSalvageCluster(this: UI, root: HTMLElement, lane: 'break' | 'sell', view: SalvageModeView): void {
  this.salvageModes.set(root, view);
  const world = this.getWorld();
  root.querySelector<HTMLButtonElement>('button[data-breaker]')?.addEventListener('click', () => {
    view.setArmed(!view.armed());
    if (view.armed() && !this.inventoryOpen) {
      this.toggleInventory(this.panelSeat(root).id);
    }
    view.refresh();
    this.refreshInventory();
  });
  // THE SWEEPS: one blow per category, optionally narrowed to a rarity.
  // The host re-filters (locks, granted, lane) — these buttons only ask.
  [...root.querySelectorAll<HTMLButtonElement>('button[data-bulk]')].forEach(btn => btn.addEventListener('click', () => {
    const [cat, rarity] = btn.dataset.bulk!.split(':') as [
      'item' | 'skill' | 'support',
      ('common' | 'magic' | 'rare' | 'unique' | 'legendary') | undefined,
    ];
    this.onSalvage(root, btn, () => {
      world.requestMeta({ t: 'salvageBulk', cat, rarity, lane });
      view.refresh();
      this.refreshInventory(); // the sweep emptied bag tiles — repaint them
    });
  }));
}

/** Resolve against the panel after repaint. Only a new response from this
 * particular request can play, even when the same button is pressed twice. */
function attemptWorkshop(this: UI, panel: HTMLElement, apply: () => void): void {
  const world = this.getWorld(), seat = this.panelSeat(panel);
  const prior = world.lastWorkshopBlock?.get(seat);
  this.workshopBlockMotion.stop();
  apply();
  const next = world.lastWorkshopBlock?.get(seat);
  if (next && next !== prior && this.getWorld() === world && this.panelSeat(panel) === seat)
    this.showWorkshopBlock(panel, next);
}

export function requestFitting(this: UI, action: Extract<import('../../net/intent').MetaAction,
    { t: 'equipItem' | 'unequipItem' | 'dropItem' }>): void {
  attemptWorkshop.call(this, this.inventory, () => this.getWorld().requestMeta(action));
}

export function showWorkshopBlock(this: UI, panel: HTMLElement, block: WorkshopBlock): void {
  const world = this.getWorld(), seat = this.panelSeat(panel);
  this.workshopBlockMotion.show(panel, block, () => this.getWorld() === world &&
    this.panelSeat(panel) === seat && this.folioDrawn(panel));
}

/** A disabled button must remain disabled. Only the primary press gets
 * feedback. Hover, focus and the click after a successful craft do nothing. */
function bindWorkshopLimit(this: UI, panel: HTMLElement, button: HTMLButtonElement, block: WorkshopBlock): void {
  if (!button.disabled) return;
  button.addEventListener('pointerdown', e => {
    if (e.button === 0 && button.disabled) this.showWorkshopBlock(panel, block);
  });
}

export function playWorkshop(this: UI, panel: HTMLElement, kind: WorkshopCue['kind']): void {
  const world = this.getWorld(), seat = this.panelSeat(panel);
  const cue = world.lastWorkshop?.get(seat);
  if (!cue || cue.kind !== kind) return;
  this.workshopMotion.show(cue, panel, () =>
    this.getWorld() === world && world.lastWorkshop.get(seat) === cue &&
    this.panelSeat(panel) === seat && this.folioDrawn(panel));
}

export function onCargo(this: UI, panel: HTMLElement, target: HTMLElement | null, apply: () => void): void {
  const world = this.getWorld(), seat = this.panelSeat(panel);
  const prior = world.lastCargo?.get(seat), board = this.bountyBoardId;
  const contact = target?.getBoundingClientRect();
  apply();
  const cue = world.lastCargo?.get(seat);
  if (!contact || !cue || prior === cue) return;
  const bag = panel === this.inventory;
  if (bag) this.salvageMotion.stop();
  else this.slateMotion.stop();
  this.cargoMotion.show(cue, panel, contact, () =>
    this.getWorld() === world && this.panelSeat(panel) === seat && this.folioDrawn(panel)
    && world.lastCargo.get(seat) === cue && (bag
      ? this.inventoryOpen && (!cue.lane || this.salvageLaneFor(panel) === cue.lane)
      : this.bountiesOpen && this.bountyBoardId === board), bag);
}

export function onSalvage(this: UI, panel: HTMLElement, target: HTMLElement | null, apply: () => void): void {
  const world = this.getWorld(), seat = this.panelSeat(panel);
  const prior = world.lastSalvage?.get(seat);
  const contact = target?.getBoundingClientRect();
  this.cargoMotion.stop();
  this.onCargo(panel, target, apply);
  const cue = world.lastSalvage?.get(seat);
  if (!contact || !cue || prior === cue) return;
  this.salvageMotion.show(cue, panel, contact, () =>
    this.getWorld() === world && this.panelSeat(panel) === seat && this.folioDrawn(panel)
    && world.lastSalvage.get(seat) === cue);
}

export function refreshSalvage(this: UI): void {
  if (!this.salvageOpen) return;
  const world = this.getWorld();
  const seat = this.panelSeat(this.salvageMenu);
  const m = seat.meta;
  const acc = this.getAccount();

  const tabs = `<div class="bind-btns" style="margin-bottom:8px">
    <button data-stab="salvage" class="${this.salvageTab === 'salvage' ? 'bound' : ''}">Salvage</button>
    <button data-stab="craft" class="${this.salvageTab === 'craft' ? 'bound' : ''}">Craft</button>
  </div>`;
  let body: string;

  if (this.salvageTab === 'salvage') {
    // THE BREAKER'S EYE — the bag IS the menu. This face composes the
    // shared cluster (the hammer toggle + THE SWEEPS, salvageClusterHtml)
    // on the BREAK lane; individual breaking happens by clicking things
    // in the inventory beside it (the break cursor marks it).
    body = `<div style="margin-bottom:6px">${this.essWallet(seat)}</div>
      ${salvageClusterHtml.call(this, seat, 'break', this.benchBreakMode)}`;
  } else {
    const targets = [...m.items, ...Object.values(m.equipped).filter((x): x is ItemInstance => !!x)];
    const targetRows = targets.map(i =>
      `<button data-ctar="${i.uid}" class="${this.craftTargetUid === i.uid ? 'bound' : ''}"
        data-tip="item" data-item-uid="${i.uid}"
        style="color:${ITEM_RARITIES[i.rarity].color}">${i.name}${m.equipped && Object.values(m.equipped).some(w => w?.uid === i.uid) ? ' (worn)' : ''}</button>`,
    ).join(' ') || '<span style="color:#8a8678;font-size:11px">Nothing carried or worn.</span>';
    const target = targets.find(i => i.uid === this.craftTargetUid);
    let chisel = '';
    let affixRows = '<div style="color:#8a8678;font-size:11px">Pick a piece above.</div>';
    if (target) {
      // CHISEL: +1 socket, sharing the crafted-slot budget with affixes.
      const cap = socketCap(ITEM_BASES[target.baseId]?.category ?? 'ring');
      const have = target.sockets?.length ?? 0;
      const chiselable = cap > 0 && have < cap && craftedCount(target) < world.craftSlots();
      const affordChisel = world.canAffordEssence(seat, CRAFT_CFG.socketCost);
      chisel = cap > 0 ? `
        <div class="bind-btns" style="margin:4px 0 8px">
          <button data-chisel="${target.uid}" ${chiselable && affordChisel ? '' : 'disabled'}>
            ⛏ Chisel a socket (${this.essCostText(CRAFT_CFG.socketCost)}) — ${have}/${cap}
            ${!chiselable && have >= cap ? ' · at cap' : !chiselable ? ' · no craft slot' : !affordChisel ? ' · not enough' : ''}</button>
        </div>` : '';
      const slotsLeft = world.craftSlots() - craftedCount(target);
      if (slotsLeft <= 0) {
        affixRows = '<div data-craft-limit style="color:#bfaa86;font-size:11px"><span>This piece holds no more craft.</span></div>';
      } else {
        const options = craftableAffixesFor(target, acc.craftLore, acc);
        affixRows = options.map(o => {
          const cost = CRAFT_CFG.cost(o.rank);
          const afford = world.canAffordEssence(seat, cost);
          return `<div class="skill-entry">
            <div class="name">${o.def.names[o.def.names.length - 1]}
              <span style="color:#c8a84b;font-size:10px">expertise rank ${o.rank}</span></div>
            <div class="bind-btns"><button data-craft="${target.uid}:${o.def.id}" ${afford ? '' : 'disabled'}>
              Craft (${this.essCostText(cost)})${afford ? '' : ' — not enough'}</button></div>
          </div>`;
        }).join('') || '<div style="color:#8a8678;font-size:11px">No studied affix fits this piece yet; salvage more of what you want to learn.</div>';
      }
    }
    const loreRows = Object.entries(acc.craftLore)
      .sort((a, b) => (b[1].rank - a[1].rank) || (b[1].progress - a[1].progress))
      .slice(0, 24).map(([fam]) => {
        const [have, need] = expertiseProgress(acc.craftLore, fam);
        const rank = expertiseRank(acc.craftLore, fam);
        return `<div class="stat-row"><span>${fam}</span>
          <span class="val">${rank > 0 ? `rank ${rank}` : 'unstudied'}${need > 0 ? ` · ${have}/${need}` : ' · MAX'}</span></div>`;
      }).join('') || '<div style="color:#8a8678;font-size:11px">Salvage affixed gear to begin studying.</div>';
    body = `<div style="margin-bottom:6px">${this.essWallet(seat)}</div>
      <div class="desc" style="color:#8a8678;font-size:10px;margin-bottom:6px">
        One crafted line per piece${world.craftSlots() > 1 ? ` (yours: ${world.craftSlots()})` : ''}; expertise raises the roll CEILING; the roll itself stays wild.
      </div>
      <h3>Piece</h3><div class="bind-btns">${targetRows}</div>
      <h3>Craft onto it</h3>${chisel}${affixRows}
      <h3>Expertise <span style="color:#8a8678;font-weight:normal;font-size:10px">— only salvaged lines at or ABOVE your next tier teach you anything</span></h3>${loreRows}`;
  }

  this.writePanelHtml(this.salvageMenu, `${this.closeGlyphHtml()}<h2>Salvage Station</h2>${tabs}${body}
    <div class="bind-btns panel-foot"><button data-salv-close>Step away</button></div>`);

  const q = <T extends HTMLElement>(sel: string): T[] => [...this.salvageMenu.querySelectorAll<T>(sel)];
  q<HTMLButtonElement>('button[data-stab]').forEach(btn => btn.addEventListener('click', () => {
    this.salvageTab = btn.dataset.stab as 'salvage' | 'craft';
    this.refreshSalvage();
  }));
  // THE BREAKER'S HAMMER toggle + THE SWEEPS: the shared cluster's verbs,
  // bound on the BREAK lane (bindSalvageCluster).
  bindSalvageCluster.call(this, this.salvageMenu, 'break', {
    open: () => this.salvageOpen,
    armed: () => this.benchBreakMode,
    setArmed: on => { this.benchBreakMode = on; },
    refresh: () => this.refreshSalvage(),
  });
  q<HTMLButtonElement>('button[data-ctar]').forEach(btn => btn.addEventListener('click', () => {
    this.craftTargetUid = Number(btn.dataset.ctar);
    this.refreshSalvage();
  }));
  for (const btn of q<HTMLButtonElement>('button[data-chisel]:disabled,button[data-craft]:disabled')) {
    const [raw, affix] = (btn.dataset.craft ?? btn.dataset.chisel!).split(':');
    const uid = Number(raw), item = findCarried(seat.meta, uid)?.item;
    if (!item) continue;
    const cap = socketCap(ITEM_BASES[item.baseId]?.category ?? 'ring');
    const cost = affix ? CRAFT_CFG.cost(expertiseRank(acc.craftLore, ITEM_AFFIXES[affix].family)) : CRAFT_CFG.socketCost;
    bindWorkshopLimit.call(this, this.salvageMenu, btn, !affix && (item.sockets?.length ?? 0) >= cap
      ? { kind: 'sockets', uid, cap }
      : craftedCount(item) >= world.craftSlots() ? { kind: 'budget', uid, cap: world.craftSlots() }
      : { kind: 'funds', uid, cost, affix });
  }
  q<HTMLButtonElement>('button[data-chisel]').forEach(btn => btn.addEventListener('click', () => {
    attemptWorkshop.call(this, this.salvageMenu, () => this.withInlay(this.salvageMenu, () => {
      world.requestMeta({ t: 'craftSocket', uid: Number(btn.dataset.chisel) });
      this.refreshSalvage();
      this.refreshInventory();
    }));
  }));
  q<HTMLButtonElement>('button[data-craft]').forEach(btn => btn.addEventListener('click', () => {
    // THE SMITHING MINIGAME: the strike-timing bar decides how far the
    // roll lifts toward the unlocked ceiling — skill, not magic-find.
    if (this.minigameActive) return;
    const [uid, affixId] = btn.dataset.craft!.split(':');
    this.minigameActive = true;
    runSmithMinigame(({ score }) => {
      this.minigameActive = false;
      attemptWorkshop.call(this, this.salvageMenu, () => {
        world.requestMeta({ t: 'craftAffix', uid: Number(uid), affixId, score });
        this.refreshSalvage();
        this.refreshCharSheet(); // a worn-piece craft moves live stats
        this.playWorkshop(this.salvageMenu, 'smith');
      });
    });
  }));
  this.salvageMenu.querySelector<HTMLButtonElement>('[data-salv-close]')?.addEventListener('click', () => this.closeSalvage());
  this.applyBreakChrome();
}

// ------------------------------------------------------------ oracle stone

export function showOracle(this: UI, seatId?: string): void {
  this.ownPanel(this.oracleMenu, this.couchSeatFor(seatId));
  if (!this.inventoryOpen) this.openInventory(this.panelSeat(this.oracleMenu).id);
  this.oracleOpen = true;
  this.oracleMenu.classList.remove('hidden');
  this.refreshOracle();
  this.folio.adopt('oracle');
}

export function closeOracle(this: UI): void {
  dndCancel();
  this.oracleOpen = false;
  this.oracleMenu.classList.add('hidden');
  this.oracleTargetUid = null;
  hideTooltip();
}

export function refreshOracle(this: UI): void {
  if (!this.oracleOpen) return;
  const world = this.getWorld();
  const seat = this.panelSeat(this.oracleMenu);
  const m = seat.meta;
  const targets = [...m.items, ...Object.values(m.equipped).filter((x): x is ItemInstance => !!x)]
    .filter(i => i.affixes.some(a => !a.crafted));
  const targetRows = targets.map(i =>
    `<button data-otar="${i.uid}" class="${this.oracleTargetUid === i.uid ? 'bound' : ''}"
      data-tip="item" data-item-uid="${i.uid}"
      style="color:${ITEM_RARITIES[i.rarity].color}">${i.name}</button>`,
  ).join(' ') || '<span style="color:#8a8678;font-size:11px">Nothing you carry bears a natural affix.</span>';
  const target = targets.find(i => i.uid === this.oracleTargetUid);
  let affixRows = '<div style="color:#8a8678;font-size:11px">Lay a piece on the stone (pick one above).</div>';
  if (target) {
    const cost = oracleRerollCost(target.rarity);
    const afford = world.canAffordEssence(seat, cost);
    affixRows = target.affixes.map((a, idx) => {
      const def = ITEM_AFFIXES[a.id];
      const tierDef = def?.tiers[a.tier];
      if (!def || !tierDef) return '';
      const line = def.lines.map((ln, i) =>
        formatModLine(ln, affixLineValue(a, tierDef, ln, i)),
      ).join(' · ');
      const state = a.crafted ? '<span style="color:#8a8678">bench-work: the stone will not touch it</span>'
        : a.exalted ? '<span style="color:#e69cff">✦ exalted crown: beyond the stone’s reach</span>'
        : a.sealed ? '<span style="color:#b89c6f">◈ sealed weave: bound in the seventh slot</span>'
        : a.locked ? '<span style="color:#8a8678">🔒 sealed: the stone has spoken</span>'
        : `<button data-commune="${target.uid}:${idx}" ${afford ? '' : 'disabled'}>
            Commune (${this.essCostText(cost)})${afford ? '' : ' — not enough'}</button>`;
      return `<div class="skill-entry" data-oracle-line="${target.uid}:${idx}">
        <div class="name" style="font-size:11px">${line}</div>
        <div class="bind-btns">${state}</div>
      </div>`;
    }).join('');
    affixRows += `<div style="color:#8a8678;font-size:10px;margin-top:4px">
      A communed line rerolls within what this item could legally carry, then SEALS forever. Trace well.</div>`;
  }
  const relicDetails = [...this.oracleMenu.querySelectorAll<HTMLDetailsElement>('details[data-relic-details][open]')].map(el => el.dataset.relicDetails);
  const oracleScroll = this.oracleMenu.scrollTop;
  this.writePanelHtml(this.oracleMenu, `
    ${this.closeGlyphHtml()}<h2>The Oracle Stone</h2>
    <div class="desc" style="color:#8a8678;font-size:10px;margin-bottom:6px">
      ${this.essWallet(seat)}</div>
    ${oracleReliquaryHtml(world, seat, this.oracleRelicQuery, this.relicStashPage)}
    ${personalStashHtml(world, seat)}
    <h3>Commune with equipment</h3><div class="bind-btns">${targetRows}</div>
    <h3>Lines</h3>${affixRows}
    <div class="bind-btns" style="margin-top:8px"><button data-oracle-close>Step back</button></div>`);

  for (const detail of this.oracleMenu.querySelectorAll<HTMLDetailsElement>('details[data-relic-details]')) detail.open = relicDetails.includes(detail.dataset.relicDetails);
  this.oracleMenu.scrollTop = oracleScroll;

  const q = <T extends HTMLElement>(sel: string): T[] => [...this.oracleMenu.querySelectorAll<T>(sel)];
  const refreshStorage = (): void => { this.refreshOracle(); this.refreshInventory(); this.refreshCharSheet(); };
  const wireRelicResults = (scope: ParentNode): void => {
    scope.querySelectorAll<HTMLButtonElement>('[data-relic-page]').forEach(btn => btn.addEventListener('click', () => {
      this.relicStashPage = Number(btn.dataset.relicPage); this.refreshOracle();
    }));
    scope.querySelectorAll<HTMLElement>('[data-stash-tile]').forEach(tile => tile.addEventListener('contextmenu', ev => {
      ev.preventDefault(); if (dndCarried()) return;
      const uid = Number(tile.dataset.itemUid), equipped = seat.meta.containers.reliquary?.some(i => i.uid === uid);
      this.storageMotion.request(this.oracleMenu, `[data-stash-tile][data-item-uid="${uid}"]`,
        tile.dataset.drag?.startsWith('personalStashTile:') ? { t: 'personalStash', uid, operation: 'take' }
          : { t: 'oracleRelic', uid, operation: equipped ? 'unseat' : 'withdraw' }, refreshStorage);
    }));
    scope.querySelectorAll<HTMLButtonElement>('[data-relic-release]').forEach(btn => btn.addEventListener('click', () => {
      // A deliberate second press, kept inline so the game never opens a native modal.
      if (!btn.dataset.confirmRelease) { btn.dataset.confirmRelease = 'yes'; btn.textContent = RELIC_COPY.releaseConfirm; return; }
      world.requestMeta({ t: 'oracleRelic', uid: Number(btn.dataset.relicRelease), operation: 'release' });
      this.refreshOracle();
    }));
    scope.querySelectorAll<HTMLButtonElement>('button[data-relic-operation]').forEach(btn => btn.addEventListener('click', () => {
      const uid = Number(btn.dataset.relicUid), operation = btn.dataset.relicOperation as 'store' | 'equip' | 'unseat' | 'withdraw';
      this.storageMotion.request(this.oracleMenu, `[data-relic-operation="${operation}"][data-relic-uid="${uid}"]`,
        { t: 'oracleRelic', uid, operation }, refreshStorage);
    }));
  };
  for (const operation of ['store', 'take'] as const) q<HTMLButtonElement>(`[data-personal-stash-${operation}]`).forEach(btn => btn.addEventListener('click', () => {
    const uid = Number(btn.getAttribute(`data-personal-stash-${operation}`));
    const parent = btn.closest('details') ? 'details[data-relic-details="locker"] ' : '';
    this.storageMotion.request(this.oracleMenu, `${parent}[data-personal-stash-${operation}="${uid}"]`,
      { t: 'personalStash', uid, operation }, () => { this.refreshOracle(); this.refreshInventory(); });
  }));
  wireRelicResults(this.oracleMenu);
  const search = this.oracleMenu.querySelector<HTMLInputElement>('[data-relic-search]');
  search?.addEventListener('input', () => {
    this.oracleRelicQuery = search.value;
    const resultsEl = this.oracleMenu.querySelector<HTMLElement>('[data-relic-results]');
    if (!resultsEl) { this.refreshOracle(); return; }
    const openDetails = [...resultsEl.querySelectorAll<HTMLDetailsElement>('details[data-relic-details][open]')].map(el => el.dataset.relicDetails);
    const tpl = document.createElement('template');
    tpl.innerHTML = oracleReliquaryResultsHtml(world, seat, this.oracleRelicQuery, this.relicStashPage);
    const nextResults = tpl.content.firstElementChild as HTMLElement;
    for (const detail of nextResults.querySelectorAll<HTMLDetailsElement>('details[data-relic-details]')) {
      detail.open = openDetails.includes(detail.dataset.relicDetails);
    }
    resultsEl.replaceWith(nextResults);
    wireRelicResults(nextResults);
    if (document.activeElement !== search) search.focus({ preventScroll: true });
  });
  this.oracleMenu.querySelector('[data-oracle-attune]')?.addEventListener('click', () => {
    world.requestMeta({ t: 'oracleAttune' }); this.refreshOracle();
  });
  q<HTMLButtonElement>('button[data-otar]').forEach(btn => btn.addEventListener('click', () => {
    this.oracleTargetUid = Number(btn.dataset.otar);
    this.refreshOracle();
  }));
  if (target) q<HTMLButtonElement>('button[data-commune]:disabled').forEach(btn => {
    bindWorkshopLimit.call(this, this.oracleMenu, btn, { kind: 'funds', uid: target.uid,
      index: Number(btn.dataset.commune!.split(':')[1]), cost: oracleRerollCost(target.rarity) });
  });
  q<HTMLButtonElement>('button[data-commune]').forEach(btn => btn.addEventListener('click', () => {
    // THE COMMUNION MINIGAME: trace the runes; precision + haste = score.
    if (this.minigameActive) return;
    const [uid, idx] = btn.dataset.commune!.split(':');
    this.minigameActive = true;
    runRuneMinigame(({ score }) => {
      this.minigameActive = false;
      attemptWorkshop.call(this, this.oracleMenu, () => {
        world.requestMeta({ t: 'rerollAffix', uid: Number(uid), affix: Number(idx), score });
        this.refreshOracle();
        this.refreshCharSheet();
        this.playWorkshop(this.oracleMenu, 'oracle');
      });
    });
  }));
  this.oracleMenu.querySelector<HTMLButtonElement>('[data-oracle-close]')?.addEventListener('click', () => this.closeOracle());
}

// ---------------------------------------------------------- vendor screen

export function showVendor(this: UI, seatId?: string): void {
  this.ownPanel(this.vendorMenu, this.couchSeatFor(seatId));
  const world = this.getWorld();
  if (this.panelSeat(this.vendorMenu) === world.localSeat) {
    const speaker = world.actors.find(a => this.conversationShopAvailable(a.id));
    if (speaker && !this.shopVisited(speaker.id)) {
      this.getSettings().npcShopVisits = [...this.getSettings().npcShopVisits, this.shopVisitKey(speaker.id)];
      this.saveSettings();
    }
  }
  this.vendorOpen = true;
  this.vendorTickerRestockAt = world.vendorRestockAt;
  // THE BREAKER'S EYE, abroad (the salvage baseline): arriving at a
  // counter whose scrap gate is open opens the bag beside it — the
  // inventory IS the sell menu — and ARMS the wheel only by THE ARRIVAL
  // CHOICE (SALVAGE_STATION, the one seam the bench reads too; the
  // host's own nearScrapVendor read keeps both honest).
  const scrapHere = this.getWorld().nearScrapVendor(this.panelSeat(this.vendorMenu));
  if (SALVAGE_STATION.autoArm && scrapHere) this.scrapMode = true;
  if (SALVAGE_STATION.openBag && scrapHere && !this.inventoryOpen) this.openInventory(this.panelSeat(this.vendorMenu).id);
  this.vendorMenu.classList.remove('hidden');
  this.refreshVendor();
  this.refreshInventory(); // re-render the bag with the wheel's verbs armed
  // THE LIVE COUNTER: tick the restock countdown IN PLACE (no rebuild —
  // hovers, tooltips and the order-search box all survive); when a restock
  // actually lands the shelves changed, so THAT repaints whole (the search
  // box's focus is preserved through the rebuild).
  if (this.vendorTicker === null) {
    this.vendorTicker = window.setInterval(() => {
      if (!this.vendorOpen) return;
      const world = this.getWorld();
      if (world.vendorRestockAt !== this.vendorTickerRestockAt) { this.refreshVendor(); return; }
      // A cooling writ can become available while the counter stays open.
      for (const bar of this.vendorMenu.querySelectorAll<HTMLProgressElement>('[data-forge-cooling]')) {
        const uid = Number(bar.dataset.forgeCooling);
        const w = world.forgeWrits(this.panelSeat(this.vendorMenu)).find(row => row.uid === uid);
        if (!w) continue;
        bar.value = bar.max - w.restSec;
        if (w.restSec > 0) continue;
        const button = this.vendorMenu.querySelector<HTMLButtonElement>(`[data-forge-begin="${uid}"]`);
        const base = this.vendorMenu.querySelector<HTMLSelectElement>(`[data-forge-base="${uid}"]`);
        if (button && base?.value) button.disabled = false;
        bar.remove();
      }
      for (const el of this.vendorMenu.querySelectorAll<HTMLElement>('[data-vheadline]')) {
        const v = VENDORS.find(x => x.id === el.dataset.vheadline);
        if (v?.headline) el.textContent = `· ${v.headline(world)}`;
      }
    }, 500);
  }
  this.folio.adopt('vendor');
}

export function closeVendor(this: UI, reenterDialogue = true): void {
  this.forgeMotion.stop();
  this.counterMotion.stop();
  if (reenterDialogue && this.vendorOpen && this.panelSeat(this.vendorMenu) === this.getWorld().localSeat) {
    this.conversation?.armReentry();
  }
  this.vendorOpen = false;
  this.scrapMode = false;
  this.vendorCommOpen = null;
  this.vendorCommQuery = '';
  if (this.vendorTicker !== null) { window.clearInterval(this.vendorTicker); this.vendorTicker = null; }
  this.applyBreakChrome(); // sheds the ⚙ from counter AND bag together
  this.vendorMenu.classList.add('hidden');
  if (this.inventoryOpen) this.refreshInventory(); // shed the sell verbs
  hideTooltip();
}

/** THE STANDING ORDER's picker: one row per gem the DROP INDEX has SEEN
 *  (unlocked for drops + at least one genuine mint on the ledger).
 *  Eligible rows (count ≥ need, rollable here) commission; the rest show
 *  their progress — the bestiary's fill-bar doctrine on the gem shelf. */
function commissionPickerHtml(this: UI, world: World, v: VendorDef): string {
  const need = VENDOR_CFG.commission.need;
  const acc = world.account;
  const query = this.vendorCommQuery.trim().toLowerCase();
  interface PickRow {
    kind: 'skill' | 'support'; id: string; name: string; color: string;
    count: number; odds: number;
  }
  const odds = world.commissionOddsTable();
  const rows: PickRow[] = [];
  for (const s of SKILL_LIST) {
    if (s.noDrop || !isSkillUnlockedForDrop(acc, s.id)) continue;
    const count = acc.ledger[gemDropKey(s.id)] ?? 0;
    if (!count && !world.commissionReady('skill', s.id)) continue;
    if (query && !s.name.toLowerCase().includes(query)) continue;
    rows.push({ kind: 'skill', id: s.id, name: s.name, color: s.color,
      count, odds: odds.skill.get(s.id) ?? 0 });
  }
  for (const d of SUPPORT_LIST) {
    if (!isSupportUnlockedForDrop(acc, d.id)) continue;
    const count = acc.ledger[gemDropKey(d.id)] ?? 0;
    if (!count) continue;
    if (query && !d.name.toLowerCase().includes(query)) continue;
    rows.push({ kind: 'support', id: d.id, name: d.name, color: d.color,
      count, odds: odds.support.get(d.id) ?? 0 });
  }
  rows.sort((a, b) =>
    Number(world.commissionReady(b.kind, b.id)) - Number(world.commissionReady(a.kind, a.id))
    || b.count - a.count || a.name.localeCompare(b.name));
  const CAP = 40;
  const shown = rows.slice(0, CAP);
  const oddsText = (p: number): string => p < 0.01 ? '<1%' : `~${Math.round(p * 100)}%`;
  const line = (r: PickRow): string => {
    const eligible = world.commissionReady(r.kind, r.id);
    const ready = eligible && r.odds > 0;
    const why = !eligible ? (r.kind === 'skill' ? world.memorySecondaryRefusal(r.id, 'commission') ?? `${r.count}/${need} found` : `${r.count}/${need} found`)
      : r.odds <= 0 ? 'not rollable here yet'
      : `${oddsText(r.odds)} each restock`;
    return `<div data-tip="gem-overview" data-gem-kind="${r.kind}" data-gem-id="${esc(r.id)}"
      style="display:flex;align-items:center;gap:6px;margin:1px 0;${ready ? '' : 'opacity:0.55'}">
      <span style="color:${r.color};flex:1">${esc(r.name)}</span>
      <span style="font-size:10px;color:#8a8678">${r.kind === 'skill' ? 'art' : 'inscription'} · ${why}</span>
      <button data-vcomm-pick="${v.id}:${r.kind}:${r.id}" ${ready ? '' : 'disabled'}>Commission</button>
    </div>`;
  };
  return `
    <div style="margin-top:6px;border:1px dashed ${v.accent}55;border-radius:4px;padding:6px">
      <div style="display:flex;gap:6px;align-items:center;margin-bottom:4px">
        <input data-vcomm-search type="text" placeholder="Search the drop index…" value="${esc(this.vendorCommQuery)}"
          style="flex:1;background:var(--inv-surface,#141210);border:1px solid var(--inv-edge,#3a352c);color:var(--inv-text,#d8d4c8);padding:3px 6px;font:inherit;font-size:11px">
        <button data-vcomm-close>Close</button>
      </div>
      <div style="max-height:180px;overflow-y:auto">
        ${shown.map(line).join('') || `<div style="color:#8a8678;font-size:11px">The index knows nothing by that name; Memories are indexed as they actually DROP (${need} finds name one).</div>`}
      </div>
      ${rows.length > CAP ? `<div style="color:#8a8678;font-size:10px;margin-top:3px">…${rows.length - CAP} more; refine the search.</div>` : ''}
    </div>`;
}

export function refreshVendor(this: UI): void {
  if (!this.vendorOpen) return;
  const world = this.getWorld();
  const seat = this.panelSeat(this.vendorMenu);
  const near = VENDORS.filter(v => v.near(world, seat));
  // The order-search box must survive the rebuild (the ticker, a buy, a
  // keystroke all repaint) — capture focus + caret, restore after.
  const prevSearch = this.vendorMenu.querySelector<HTMLInputElement>('input[data-vcomm-search]');
  const searchFocused = !!prevSearch && document.activeElement === prevSearch;
  const caret = searchFocused ? prevSearch.selectionStart : null;
  const turned = this.vendorTickerRestockAt !== world.vendorRestockAt;
  this.vendorTickerRestockAt = world.vendorRestockAt;
  const isClient = !!world.clientActionHook;

  const sections = near.map(v => {
    // THE PATRON'S HOLD, drawn: the hold key + capacity (a NET client draws
    // against the HOST's ledger, mirrored off the snapshot).
    const holdKey = world.vendorHoldKey(v);
    const canLock = !!v.holds?.locks;
    const lockCap = isClient ? (world.netVendorCap ?? 0) : world.vendorLockCap();
    const hold = world.vendorHolds[holdKey];
    const lockedCount = hold?.locks.filter(r => !r.commission).length ?? 0;
    const stock = v.stock(world);

    // THE TRADE GATE — the engine's own predicate (a NET client reads the
    // snapshot mirror: the keeper's market, the keeper's law; absent
    // fields on an older host read as open). The gem case's FACE seal
    // retired with the one-shelf fold (skill-items M3): what stands in
    // the stock is honestly buyable — FEATURE.VENDOR_GEMS gates the
    // true-gem share at the stock builder now.
    const tradeRefusal = isClient
      ? (world.netVendorTradeOpen === false ? (isVaultAvailable(this.getAccount()) ? VENDOR_CFG.trade.hint : 'This counter cannot trade with you yet.') : null)
      : world.vendorTradeRefusal(v);

    // --- shared per-entry pieces (indices are STOCK indices — the buy and
    // lock intents speak the one array both faces draw from) --------------
    // Essence is the ONE counter currency (the delver's old echo lane is
    // gone). THE ENTRY LOCK lane (VendorDef.entryLock — the delver's depth
    // locks) disables per entry through the same predicate the engine
    // refuses with.
    const priceBits = (e: VendorEntry): { afford: boolean; priceHtml: string; pricePlain: string; tagHtml: string } => {
      const price = v.priceOf(world, e);
      const afford = (price.essences ?? []).every(c => world.canAffordEssence(seat, c));
      const priceHtml = (price.essences ?? []).map(c => this.essCostText(c)).join(' + ');
      const pricePlain = (price.essences ?? []).map(c => this.essCostPlain(c)).join(' + ');
      const tagHtml = (price.essences ?? []).map(c => this.essTagText(c, afford)).join('+');
      return { afford, priceHtml, pricePlain, tagHtml };
    };
    const entryLockOf = (e: VendorEntry): string | null => v.entryLock?.(world, e) ?? null;
    const lockTitleFor = (heldRow: VendorHoldRow | undefined, atCap: boolean): string => heldRow
      ? (heldRow.commission
        ? 'Release the standing order\'s find (the watch resumes; the slot re-rolls next restock)'
        : 'Release this reserve: the slot re-rolls on the next restock')
      : atCap ? `The reserve ledger holds ${lockCap}; release one first`
      : 'Reserve this slot: it will not re-roll until bought or released';

    // --- THE COUNTER GLASS — the ONE face (skill-items M3, §6): the
    // whole shelf packs into the grid through the bag's own cell law —
    // gear by footprint, Memory pouches and gem finds as 1×1 tiles, side
    // by side. Hover for the full story; click the glass to buy, the
    // held right-click reserves. (The gems tab, its seal, and the list rows
    // retired with the fold.)
    const waresGrid = ((): string => {
      const CELL = 34;
      const pack = world.vendorGridPack(stock, v.grid);
      const b = pack.board;
      const page = Math.min(this.vendorPages.get(v.id) ?? 0, pack.pages - 1);
      this.vendorPages.set(v.id, page);
      const vendorPageNav = pack.pages > 1 ? `<div class="bind-btns" style="margin:4px 0">
        <button data-vpage="${v.id}:${page - 1}" ${page === 0 ? 'disabled' : ''}>Previous</button>
        <span>Page ${page + 1} / ${pack.pages}</span>
        <button data-vpage="${v.id}:${page + 1}" ${page + 1 >= pack.pages ? 'disabled' : ''}>Next</button></div>` : '';
      let cells = '';
      for (let y = 0; y < b.h; y++) {
        for (let x = 0; x < b.w; x++) {
          cells += `<div style="position:absolute;left:${x * CELL}px;top:${y * CELL}px;
            width:${CELL - 2}px;height:${CELL - 2}px;background:var(--inv-cell-fill,#16131d);border:1px solid var(--inv-cell-edge,#2a2634)"></div>`;
        }
      }
      let tiles = '';
      let overflowRows = '';
      stock.forEach((e, idx) => {
        const cell = e.kind === 'item' ? pack.cells.get(e.item.uid) : pack.gemCells.get(idx);
        if (cell ? cell.page !== page : page !== 0) return;
        const { afford, priceHtml, pricePlain, tagHtml } = priceBits(e);
        // THE PRICE ON THE GLASS (VENDOR_CFG.glass.priceTag, 2026-09-11 —
        // her report: gear and pouches spoke no cost, "I'm not sure whether
        // I can go shopping"): every ware wears its price as a corner tag —
        // the count in gold (red when this seat cannot pay), the essence
        // glyph in its own ink — so the shelf reads at a glance, no hover.
        // Top-left: the lock pip keeps the top-right, the badges the foot.
        const priceTag = VENDOR_CFG.glass.priceTag === 'always' && tagHtml
          ? `<span data-vprice title="${esc(pricePlain)}${afford ? '' : ' — not enough essence'}"
              style="position:absolute;top:-1px;left:-1px;z-index:2;font-size:8px;line-height:1;padding:1px 2px;white-space:nowrap;
              background:#141019cc;border:1px solid ${afford ? '#3a3644' : '#7a2e2e'};border-radius:3px 0 3px 0">${tagHtml}</span>`
          : '';
        const entryLock = entryLockOf(e);
        const heldRow = canLock ? world.vendorEntryHold(holdKey, e) : undefined;
        const atCap = !heldRow && lockedCount >= lockCap;
        const canBuy = afford && !tradeRefusal && !entryLock;
        const holdAttr = !canLock ? '' : atCap ? `data-vhold-limit="${v.id}:${idx}"` : `data-vhold="${v.id}:${idx}"`;
        // THE QUIET GLASS (2026-09-11, her ask): only a HELD ware wears the
        // lock pip — an open padlock on every tile was noise. The gesture
        // still lands on any tile (holdAttr); the foot line names it.
        const lockPip = canLock && heldRow
          ? `<span title="${esc(lockTitleFor(heldRow, atCap))}"
              style="position:absolute;top:-1px;right:-1px;z-index:2;font-size:9px;line-height:1;padding:1px 2px;
              background:#141019cc;border:1px solid ${heldRow ? v.accent : '#3a3644'};border-radius:0 3px 0 3px;cursor:var(--cursor-point, pointer)">${heldRow ? '🔒' : '🔓'}</span>`
          : '';
        // THE BUYER'S MARK (2026-09-11): a skill this seat's build cannot
        // cast yet wears its first short gate on the glass, red — the
        // hover story carries the whole requirements line. Reserve and
        // lock marks keep precedence (they say whether it can be bought at
        // all; this only says whether it will cast).
        const missing = e.kind === 'skill' ? world.attributeIssue(e.inst.def.id, seat)?.missing[0] : undefined;
        const short = missing && e.kind === 'skill' ? ATTRIBUTES[missing].short + ' ' + e.inst.def.requirements?.[missing] : undefined;
        const badge = heldRow
          ? `<div style="position:absolute;bottom:1px;left:0;right:0;text-align:center;font-size:8px;color:${heldRow.commission ? '#7fe0d8' : v.accent}">${heldRow.commission ? 'ORDER' : 'RESERVED'}</div>`
          : entryLock
            ? `<div style="position:absolute;bottom:1px;left:0;right:0;text-align:center;font-size:8px;color:#8a8678">🔒${e.depthReq ? ` D${e.depthReq}` : ''}</div>`
            : short
              ? `<div style="position:absolute;bottom:1px;left:0;right:0;text-align:center;font-size:8px;color:#d05050;white-space:nowrap;overflow:hidden">${esc(short)}</div>`
              : '';
        if (e.kind !== 'item') {
          // A GEM find: a 1×1 tile wearing the gem's own color + initials
          // (THE ICON LAW's counter face); the rich card rides the vgem
          // tooltip lane off the LIVE stock entry.
          const name = e.kind === 'skill' ? skillInstanceName(e.inst) : e.gem.def.name;
          const col = e.kind === 'skill' ? SKILL_RARITIES[e.inst.rarity ?? 'common'].color : e.gem.def.color;
          const abilitySize = e.kind === 'support' ? ABILITY_ICON_VIEW.supportItemSize : 22;
          const at = pack.gemCells.get(idx);
          if (!at) {
            overflowRows += `
              <div ${holdAttr} class="skill-entry" style="position:relative;border-left:3px solid ${col}" data-tip="vgem" data-vgem="${v.id}:${idx}">
                <div class="name" style="color:${col}">${name}</div>
                <div class="bind-btns"><button data-vbuy="${v.id}:${idx}" ${canBuy ? '' : 'disabled'}>Buy (${priceHtml})</button></div>
              </div>`;
            return;
          }
          tiles += `<div class="ability-item" ${holdAttr} data-tip="vgem" data-vgem="${v.id}:${idx}" ${canBuy ? `data-vbuy="${v.id}:${idx}"` : ''}
            style="--ability-rarity:${col};position:absolute;left:${at.x * CELL}px;top:${at.y * CELL}px;
            width:${CELL - 2}px;height:${CELL - 2}px;background:var(--inv-item-fill,#1c1626);
            border:2px solid ${heldRow ? v.accent : col};border-radius:3px;cursor:${canBuy ? 'var(--cursor-point, pointer)' : 'var(--cursor-default, default)'};box-sizing:border-box;
            display:flex;align-items:center;justify-content:center;
            ${e.kind === 'skill' && e.inst.rarity === 'legendary' ? `box-shadow:0 0 10px ${col};` : ''}${canBuy ? '' : 'opacity:0.55;'}">
            <span class="ability-icon-holder" style="width:${abilitySize}px;height:${abilitySize}px;border-radius:4px;background:${col}33;border:1px solid ${col};
              display:flex;align-items:center;justify-content:center;font-size:8px;color:${col}">${skillIconSvg(e.kind === 'skill' ? e.inst.def : supportIconFace(e.gem.def),abilitySize)}</span>
            ${e.kind === 'support' ? supportBadgeHtml() : ''}${priceTag}${lockPip}${badge}</div>`;
          return;
        }
        const i = e.item;
        const at = pack.cells.get(i.uid);
        if (!at) {
          // The glass genuinely overflowed (the probe should have caught
          // content outgrowing it) — list the piece honestly below.
          overflowRows += `
            <div ${holdAttr} class="skill-entry" style="position:relative;border-left:3px solid ${ITEM_RARITIES[i.rarity].color}" data-tip="item" data-item-uid="${i.uid}" data-vware="${v.id}:${idx}">
              <div class="name" style="color:${ITEM_RARITIES[i.rarity].color}">${i.name} <span style="color:#9a94a8;font-size:10px">ilvl ${i.ilvl}</span></div>
              <div class="bind-btns"><button data-vbuy="${v.id}:${idx}" ${canBuy ? '' : 'disabled'}>Buy (${priceHtml})</button></div>
            </div>`;
          return;
        }
        const s = itemGridSize(i);
        const r = ITEM_RARITIES[i.rarity];
        // A MEMORY POUCH stack wears its kind's own face (color, glyph,
        // the unit-count badge) — the bag tile's counter twin.
        const mkind = memoryKindOf(i);
        const mk = mkind ? MEMORY_KINDS[mkind] : null;
        const face = mk
          ? `<span style="width:22px;height:22px;border-radius:4px;background:${mk.color}22;border:1px solid ${mk.color};
              display:flex;align-items:center;justify-content:center;font-size:11px;color:${mk.color}">${memoryWisp(mk.color,20,mk.facets)}</span>
            <span style="position:absolute;bottom:1px;right:1px;font-size:9px;line-height:10px;padding:0 2px;
              background:#241d2e;border:1px solid ${mk.color};border-radius:3px;color:#e8e0f8">${i.mem!.length}</span>`
          : itemFaceHtml(i.baseId);
        tiles += `<div ${holdAttr} data-tip="item" data-item-uid="${i.uid}" data-vware="${v.id}:${idx}" ${canBuy ? `data-vbuy="${v.id}:${idx}"` : ''}
          title="${entryLock ? esc(entryLock) : tradeRefusal ? esc(tradeRefusal) : afford ? `Buy: ${esc(i.name)} — ${esc(pricePlain)}` : `Not enough essence — ${esc(pricePlain)}`}"
          style="position:absolute;left:${at.x * CELL}px;top:${at.y * CELL}px;
          width:${s.w * CELL - 2}px;height:${s.h * CELL - 2}px;background:var(--inv-item-fill,${mk ? '#1c1626' : '#221e2c'});
          border:2px solid ${heldRow ? v.accent : (mk ? mk.color : r.color)};border-radius:3px;cursor:${canBuy ? 'var(--cursor-point, pointer)' : 'var(--cursor-default, default)'};box-sizing:border-box;
          display:flex;align-items:center;justify-content:center;font-size:${Math.min(s.w, s.h) > 1 ? 16 : 12}px;
          ${i.rarity === 'unique' ? `box-shadow:0 0 10px ${r.color};` : ''}${canBuy ? '' : 'opacity:0.55;'}">${face}${priceTag}${lockPip}${badge}</div>`;
      });
      const empty = stock.length === 0
        ? '<div style="color:#8a8678;font-size:11px;margin-top:4px">The shelf stands empty; come back after the restock.</div>' : '';
      return `${vendorPageNav}
        <div style="position:relative;width:${b.w * CELL}px;height:${b.h * CELL}px;margin-top:2px">${cells}${tiles}</div>
        ${overflowRows}${empty}
        <div style="margin-top:4px;color:#8a8678;font-size:10px">hover a ware for its full story · click it to buy${canLock && lockCap > 0 ? ` · ${this.lockHintHtml()}` : ''}</div>`;
    })();

    // THE STANDING ORDER strip (feature-gated; the Vault sells discovery,
    // so an un-bought rung shows nothing). A NET client's panel stays
    // quiet here — the order reads the KEEPER's account (host-side).
    const commStrip = ((): string => {
      if (!v.holds?.commission || isClient) return '';
      if (!featureEnabled(world.account, FEATURE.VENDOR_COMMISSION) || !memoryProgressionOpen(world.account)) return '';
      const c = hold?.commission;
      const found = hold?.locks.find(r => r.commission);
      const cDef = c ? (c.kind === 'skill' ? SKILLS[c.id] : SUPPORTS[c.id]) : undefined;
      const cName = c ? (cDef?.name ?? c.id) : null;
      const status = !c ? '<span style="color:#8a8678">none placed</span>'
        : found ? `<b style="color:${cDef?.color ?? '#7fe0d8'}">${esc(cName!)}</b>: <span style="color:#7fe0d8">found; it waits reserved on the shelf</span>`
        : `<b style="color:${cDef?.color ?? '#d8d4c8'}">${esc(cName!)}</b>: the counter watches (${((): string => {
          const p = world.commissionOdds(c);
          return p < 0.01 ? '<1%' : `~${Math.round(p * 100)}%`;
        })()} each restock)`;
      return `
        <div style="margin-top:8px;border-top:1px dashed ${v.accent}55;padding-top:6px;font-size:11px">
          ✒ Standing order: ${c ? `<span data-tip="gem-overview" data-gem-kind="${c.kind}" data-gem-id="${esc(c.id)}">${status}</span>` : status}
          ${c ? `<button data-vcomm-cancel="${v.id}" style="margin-left:6px">Withdraw</button>` : ''}
          <button data-vcomm-open="${v.id}" style="margin-left:6px">${c ? 'Change…' : 'Place an order…'}</button>
          ${this.vendorCommOpen === v.id ? commissionPickerHtml.call(this, world, v) : ''}
        </div>`;
    })();

    // The SELL lane: counters whose scrap gate is OPEN carry the full
    // salvage cluster on the SELL lane — the Breaker's Eye abroad (the
    // wheel arms like the bench's hammer, the bag is the sell menu, THE
    // SWEEPS sell by category, the keeper's locks refuse throughout). A
    // gated-shut counter explains itself (salvageLocked) — the Vault
    // sells the key.
    const scrap = v.salvage?.(world) ? `
      <div style="margin-top:8px;border-top:1px dashed ${v.accent}55;padding-top:6px">
        ${salvageClusterHtml.call(this, seat, 'sell', this.scrapMode)}
      </div>` : (v.salvage && v.salvageLocked ? `
      <div style="margin-top:8px;border-top:1px dashed ${v.accent}55;padding-top:6px;color:#8a8678;font-size:11px">
        🔒 ${isVaultAvailable(this.getAccount()) ? v.salvageLocked : 'This service is not available yet.'}</div>` : '');

    const reserveBadge = canLock && lockCap > 0
      ? ` <span style="opacity:0.8;font-size:10px;font-weight:normal">· 🔒 ${lockedCount}/${lockCap} reserved</span>`
      : '';
    // THE TRADE GATE strip: above the shelf — the whole counter explains
    // its shut till once.
    const tradeStrip = tradeRefusal
      ? `<div style="margin:4px 0;padding:5px 7px;border:1px dashed #8a6a3a88;border-radius:4px;color:#c8a86a;font-size:11px">🔒 ${esc(tradeRefusal)}</div>`
      : '';
    // THE ABILITY-ESSENCE SELL LANE (ABILITY_ESSENCE_CFG.vendor): tier
    // chips priced in tints, sell-direction only. Availability by wares
    // rung (deep counters waive) through the engine's OWN refusal
    // predicate — the panel and the buy handler can never disagree.
    const essStrip = !world.vendorMemoryServicesOpen(v) ? '' : `<div style="margin:2px 0 6px;font-size:10px;color:#8a8678">
      Memory Essence:
      ${ABILITY_ESSENCES.map(d => {
        const price = ABILITY_ESSENCE_CFG.vendor.prices[d.tier - 1];
        if (!price) return '';
        const why = world.abilityEssTierRefusal(v, d.tier);
        const afford = world.canAffordEssence(seat, price);
        return `<button data-vabuy="${v.id}:${d.tier}" ${tradeRefusal || why || !afford ? 'disabled' : ''}
          title="${why ? esc(why) : `1× ${d.label} for ${price.count}× ${ESSENCES[price.essence].label}`}">
          <span style="color:${d.color}">${d.glyph}${d.label.split(' ').pop()}</span> (${this.essCostText(price)})${why ? ' 🔒' : ''}</button>`;
      }).join('')}
    </div>`;
    // THE ONE FACE (M3): the packed glass, THE STANDING ORDER strip
    // re-homed beneath it (the gems tab it lived in retired), the scrap
    // wheel last.
    const body = `${waresGrid}${commStrip}${scrap}`;
    return `
      <div style="border:1px solid ${v.accent}44;border-radius:4px;padding:8px;margin-bottom:10px;background:${v.bg}">
        <div style="color:${v.accent};font-weight:bold;font-size:12px;margin-bottom:4px">
          ${v.label}${v.headline ? ` <span data-vheadline="${v.id}" style="opacity:0.7;font-size:10px;font-weight:normal">· ${v.headline(world)}</span>` : ''}${reserveBadge}</div>
        ${tradeStrip}
        ${essStrip}
        ${body}
      </div>`;
  }).join('') || '<div style="color:#8a8678;font-size:11px">No counter at hand; find a vendor and linger.</div>';


  // THE FORGE (the steady hand — docs/design/steady-hand.md T1): with a
  // smith's writ in the bag, Brandt's counter grows the bench: pick the
  // exact base within the writ's category (walk card 2a) and trace it.
  // The device truth for card 5's one multiply is the same pad read the
  // prompts speak (getPadActive).
  const writs = world.forgeWrits(seat);
  const traceBind = resolveBindTokens('{bind:skillSlot0}', this.getSettings(), this.getPadActive?.() ?? false);
  const cxName = (c: number): string => ['low', 'medium', 'high'][c - 1] ?? 'low';
  const forgeHtml = writs.length ? `<h3 style="margin:10px 0 4px 0">The Forge — trace the piece</h3>`
    + writs.map(w => {
      const bases = world.forgeBases(w.uid, seat);
      const resting = w.restSec > 0;
      const cap = traceSlipCapFor(w.complexity);
      return `<div class="skill-entry">
        <div class="name">Smith's Writ — a ${cxName(w.complexity)}-complexity ${esc(w.category)} piece</div>
        <div class="desc">Hold ${esc(traceBind)} to follow the line. Esc returns the writ. ${cap ? `More than ${cap} slips ruins the piece and leaves the writ to cool.` : 'Slips reduce accuracy. A steadier hand improves the roll.'}</div>
        ${resting ? `<progress data-forge-cooling="${w.uid}" aria-label="Writ cooling" max="${TRACE_CFG.failCooldownSec}" value="${TRACE_CFG.failCooldownSec-w.restSec}" style="width:100%;accent-color:#87ccde"></progress>` : ''}
        <div class="bind-btns"><select data-forge-base="${w.uid}">${bases.map(b => `<option value="${esc(b.id)}">${esc(b.name)}</option>`).join('')}</select>
        <button data-forge-begin="${w.uid}"${resting || !bases.length ? ' disabled' : ''}>Trace it</button></div>
      </div>`;
    }).join('') : '';

  this.writePanelHtml(this.vendorMenu, `
    ${this.closeGlyphHtml()}<h2>Vendors</h2>
    <div style="margin-bottom:6px">${this.essWallet(seat)}</div>
    ${sections}
    ${forgeHtml}
    <div class="bind-btns panel-foot"><button data-vendor-close>Step away</button></div>`);

  const q = <T extends HTMLElement>(sel: string): T[] => [...this.vendorMenu.querySelectorAll<T>(sel)];
  // A new clock alone can mean a zone change. Show the actual shelf
  // turn only while its counter is open and its receipt is recent.
  if (turned) for (const label of q<HTMLElement>('[data-vheadline]')) {
    const cue = world.lastRestock?.get(label.dataset.vheadline!);
    if (!cue || world.time < cue.at || world.time - cue.at > 1) continue;
    this.homecomingMotion.restock(cue, this.vendorMenu, label, () =>
      this.vendorOpen && this.getWorld() === world && this.panelSeat(this.vendorMenu) === seat &&
      world.lastRestock.get(cue.key) === cue && this.folioDrawn(this.vendorMenu));
    break;
  }
  for (const btn of q<HTMLButtonElement>('[data-vpage]')) {
    btn.onclick = () => {
      const [id, page] = btn.dataset.vpage!.split(':');
      this.vendorPages.set(id, Math.max(0, Number(page)));
      this.refreshVendor();
    };
  }
  for (const btn of [...this.vendorMenu.querySelectorAll<HTMLButtonElement>('button[data-forge-begin]')]) {
    btn.addEventListener('click', () => {
      const uid = Number(btn.dataset.forgeBegin);
      const sel = this.vendorMenu.querySelector<HTMLSelectElement>(`select[data-forge-base="${uid}"]`);
      if (!sel?.value) return;
      const previous = world.forgeBlocks.get(seat);
      let contact = btn.getBoundingClientRect();
      world.requestMeta({ t: 'forgeBegin', writUid: uid, baseId: sel.value, pad: this.getPadActive?.() ?? false });
      const refusal = world.forgeBlocks.get(seat);
      if (!refusal || refusal === previous) { this.closeVendor(); return; }
      // The counter stays open so the player can see which writ was refused.
      if (refusal.kind === 'rest') {
        this.refreshVendor();
        const locked = this.vendorMenu.querySelector<HTMLButtonElement>(`[data-forge-begin="${uid}"]`);
        if (locked) contact = locked.getBoundingClientRect();
      }
      this.forgeMotion.show(refusal, this.vendorMenu, contact, () => this.vendorOpen &&
        this.getWorld() === world && this.panelSeat(this.vendorMenu) === seat &&
        this.folioDrawn(this.vendorMenu) && world.forgeBlocks.get(seat) === refusal);
    });
  }

  const refresh = (): void => { this.refreshVendor(); this.refreshInventory(); };
  // Only an accepted action creates a fresh buyer-specific receipt.
  const exchange = (button: HTMLElement, action: () => void): void => {
    const contact = button.getBoundingClientRect();
    const last = world.lastCounterSale.get(seat), prior = world.lastMerchantBlock.get(seat);
    this.merchantMotion.stop();
    action();
    const block = world.lastMerchantBlock.get(seat);
    if (block && block !== prior) {
      // Losing access can remove this entire control on the next refresh.
      if (block.kind !== 'service' && block.kind !== 'awakening') refresh();
      const { vbuy, vabuy, vcommPick } = button.dataset;
      if (vbuy) this.merchantTile(vbuy, block);
      else if (vabuy) this.merchantAnswer(`[data-vabuy="${vabuy}"]`, block);
      else if (vcommPick) this.merchantAnswer(`[data-vcomm-pick="${CSS.escape(vcommPick)}"]`, block);
      return;
    }
    refresh();
    const cue = world.lastCounterSale.get(seat);
    if (!cue || cue === last) return;
    const owner = near.find(v => v.id === cue.vendor);
    if (owner) this.counterMotion.show(cue, owner, this.vendorMenu, contact, () =>
      this.vendorOpen && this.getWorld() === world && this.panelSeat(this.vendorMenu) === seat &&
      this.folioDrawn(this.vendorMenu) && world.lastCounterSale.get(seat) === cue);
  };
  // Disabled controls still answer a deliberate press, without issuing a
  // purchase. The engine checks the same gates again on an active click.
  const closed = (v: VendorDef): boolean => world.clientActionHook
    ? world.netVendorTradeOpen === false : !!world.vendorTradeRefusal(v);
  q<HTMLElement>('[data-vware],[data-vgem]').forEach(tile => {
    const address = tile.dataset.vware ?? tile.dataset.vgem!;
    const [vid, idx] = address.split(':'), vendor = near.find(v => v.id === vid);
    const entry = vendor?.stock(world)[Number(idx)];
    if (!entry || !vendor) return;
    const button = tile.querySelector<HTMLButtonElement>('button[data-vbuy]');
    if (tile.dataset.vbuy || (button && !button.disabled)) return;
    const respond = (): void => {
      if (vendor.stock(world)[Number(idx)] !== entry) return;
      const short = vendor.priceOf(world, entry).essences?.find(c => !world.canAffordEssence(seat, c));
      const block = closed(vendor) ? world.merchantTradeBlock()
        : vendor.entryLock?.(world, entry) ? world.merchantDepthBlock(entry)
        : short ? world.merchantPaymentBlock(seat, short) : undefined;
      if (block) this.merchantTile(address, block);
    };
    if (button) button.addEventListener('pointerdown', ev => { if (ev.button === 0) respond(); });
    else tile.addEventListener('click', respond);
  });
  q<HTMLButtonElement>('button[data-vabuy]:disabled').forEach(btn => btn.addEventListener('pointerdown', ev => {
    if (ev.button !== 0) return;
    const [vid, raw] = btn.dataset.vabuy!.split(':'), tier = Number(raw), v = near.find(x => x.id === vid);
    if (!v) return;
    const price = ABILITY_ESSENCE_CFG.vendor.prices[tier - 1];
    const block = closed(v) ? world.merchantTradeBlock()
      : world.abilityEssTierRefusal(v, tier) ? world.merchantTierBlock(v, tier)
      : price && !world.canAffordEssence(seat, price) ? world.merchantPaymentBlock(seat, price) : undefined;
    if (block) this.merchantAnswer(`[data-vabuy="${btn.dataset.vabuy}"]`, block);
  }));
  q<HTMLButtonElement>('button[data-vcomm-pick]:disabled').forEach(btn => btn.addEventListener('pointerdown', ev => {
    if (ev.button !== 0) return;
    const [, kind, ...rest] = btn.dataset.vcommPick!.split(':');
    const block = world.merchantOrderBlock(kind as 'skill' | 'support', rest.join(':'));
    if (block) this.merchantAnswer(`[data-vcomm-pick="${CSS.escape(btn.dataset.vcommPick!)}"]`, block);
  }));
  // Buy rides list buttons AND the glass's tiles alike — one attribute,
  // one handler (the selector is deliberately element-agnostic).
  q<HTMLElement>('[data-vbuy]').forEach(btn => btn.addEventListener('click', () => {
    const [vid, idx] = btn.dataset.vbuy!.split(':');
    const vendor = VENDORS.find(v => v.id === vid);
    if (!vendor) return;
    // buyT IS the intent literal — pass it through (a new counter's intent
    // needs no dispatch edit here, only its union arm + world handler).
    exchange(btn, () => world.requestMeta({ t: vendor.buyT, index: Number(idx) }));
  }));
  // The Ability Essence sell lane — one unit per click, tier by counter.
  q<HTMLButtonElement>('button[data-vabuy]').forEach(btn => btn.addEventListener('click', () => {
    const [vid, tier] = btn.dataset.vabuy!.split(':');
    exchange(btn, () => world.requestMeta({ t: 'buyAbilityEss', vendor: vid, tier: Number(tier) }));
  }));
  // THE PATRON'S HOLD: the toggle reads the row's CURRENT held state and
  // asks for the flip — the world validates capacity/nearness (host-side
  // in co-op; the client's optimistic repaint self-heals off the snapshot).
  // The shared hold consumes controller clicks after firing.
  q<HTMLElement>('[data-vhold],[data-vhold-limit]').forEach(el => el.addEventListener('pointerdown', ev => {
    const pad = ev.button === 0 && isPadPointerId(ev.pointerId);
    if ((ev.button !== 2 && !pad) || dndCarried()) return;
    const target = this.vendorHoldTarget(el); if (!target) return;
    if (!pad) { ev.preventDefault(); ev.stopPropagation(); }
    this.itemHold.begin(target, ev.clientX, ev.clientY, pad, ev.pointerId);
  }));
  this.paintLockHold();
  q<HTMLButtonElement>('button[data-vcomm-open]').forEach(btn => btn.addEventListener('click', () => {
    this.vendorCommOpen = btn.dataset.vcommOpen!;
    this.vendorCommQuery = '';
    this.refreshVendor();
  }));
  q<HTMLButtonElement>('button[data-vcomm-close]').forEach(btn => btn.addEventListener('click', () => {
    this.vendorCommOpen = null;
    this.refreshVendor();
  }));
  q<HTMLButtonElement>('button[data-vcomm-cancel]').forEach(btn => btn.addEventListener('click', () => {
    world.requestMeta({ t: 'vendorCommission', vendor: btn.dataset.vcommCancel!, gem: null });
    refresh();
  }));
  q<HTMLButtonElement>('button[data-vcomm-pick]').forEach(btn => btn.addEventListener('click', () => {
    const [vid, kind, ...rest] = btn.dataset.vcommPick!.split(':');
    exchange(btn, () => {
      const prior = world.lastMerchantBlock.get(seat);
      world.requestMeta({
        t: 'vendorCommission', vendor: vid,
        gem: { kind: kind as 'skill' | 'support', id: rest.join(':') },
      });
      if (world.lastMerchantBlock.get(seat) === prior) this.vendorCommOpen = null;
    });
  }));
  const search = this.vendorMenu.querySelector<HTMLInputElement>('input[data-vcomm-search]');
  search?.addEventListener('input', () => {
    this.vendorCommQuery = search.value;
    this.refreshVendor();
  });
  if (searchFocused && search) {
    search.focus();
    if (caret !== null) search.setSelectionRange(caret, caret);
  }
  // THE BREAKER'S EYE, abroad: the shared cluster's verbs, bound on the
  // SELL lane (bindSalvageCluster — the wheel toggle + the sell sweeps).
  bindSalvageCluster.call(this, this.vendorMenu, 'sell', {
    open: () => this.vendorOpen,
    armed: () => this.scrapMode,
    setArmed: on => { this.scrapMode = on; },
    refresh: () => this.refreshVendor(),
  });
  this.vendorMenu.querySelector<HTMLButtonElement>('[data-vendor-close]')?.addEventListener('click', () => this.closeVendor());
  this.applyBreakChrome(); // the ⚙ rides the counter + the bag while the wheel is armed
}
