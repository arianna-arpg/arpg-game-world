import { renderSideScreen, sideScreenContext, captureSideScreenFocus } from '../sideScreen';
import { SIDE_SCREENS } from '../sideScreenConfig';
import { setFrontEntrance } from '../frontScreen';
import { renderCodex } from '../codex';
import { foundationalRepertoireVaultHtml, vaultBannerAltarHtml } from '../memoryBannersView';
import { ensureVaultDefaultBanner } from '../../meta/memoryBanners';
import { renderWardrobe } from '../wardrobe';
import { applyInterfaceStyle } from '../interfaceStyle';
import { presentInterfaceView } from '../interfacePage';
import { abilityArtworkImage, abilityArtworkUrl } from '../../render/abilityArtwork';
import { clearInspection } from '../inspectableTooltips';
import { SKILLS, SKILL_LIST } from '../../data/skills';
import { dndCancel } from '../dnd';
import { CLASSES } from '../../data/classes';
import { SUPPORTS } from '../../data/supports';
import { accountLevelThreshold, featureEnabled, FEATURE, isSkillUnlockedForDrop, isVaultAvailable, META_CURRENCY_LABEL, sealReckoning, type RunRecord } from '../../meta/account';
import { allUnlockables, applyUnlock, availableUnlocks, INVEST_CFG, investedToward, investUnlock, isUnlockOwned, remainingCost, sealedUnlocks, settleClassUnlocks, shroudedClassUnlocks, unlockCompleted, acknowledgeClassUnlock, classRumorRead, classUnlockProgress, VAULT_KIND_LABELS, vaultSeatOf, vaultSectionLabel, vaultSectionsFor, vaultShelfCensus, vaultStripVisible, type Unlockable } from '../../meta/unlocks';
import { esc } from '../dom';
import { hideTooltip, type TooltipContent } from '../tooltip';
import { memoryUnlockCandidates, memoryUnlockDef } from '../../meta/memoryUnlocks';
import { applyCursor } from '../../core/cursor';
import type { UI } from '../panels';

export function closeWardrobeView(this: UI): void {
  this.wardrobeDispose?.();
  this.wardrobeDispose = null;
}

export function wardrobeView(this: UI, root: HTMLElement, back: () => void): void {
  this.closeWardrobeView();
  this.closeCodexView();
  this.escRefresh = null;
  const actor = this.getWorld().seats.length ? this.getWorld().player : undefined;
  this.wardrobeDispose = renderWardrobe(root, { account: this.getAccount(), back: () => { this.closeWardrobeView(); back(); }, floatKinds:this.getSettings().floatKinds,
    hud: { get: () => this.getSettings(), save: appearance => {
      const settings = this.getSettings();
      const artworkChanged = settings.skillArtwork !== appearance.skillArtwork;
      Object.assign(settings,appearance);
      applyCursor(settings.cursor); this.saveSettings();
      if (artworkChanged && this.inventoryOpen) this.refreshInventory(true);
      if (artworkChanged && this.vendorOpen) this.refreshVendor();
      if (this.mapOpen) this.refreshMap();
    } },
    interfaceStyle: { get: () => this.getSettings().interfaceStyle, rank: () => this.getSettings().enemyRankStyle, save: (style, rank) => {
      this.getSettings().enemyRankStyle = rank;
      this.getSettings().interfaceStyle = style;
      applyInterfaceStyle(style); this.saveSettings();
    } },
    save: () => { this.saveAccount(); this.onCosmeticsChanged?.(); },
    body: actor && actor.cosmeticKind !== 'wisp' ? { shape: actor.shape, color: actor.color, radius: actor.radius, material: actor.material, look: actor.look, adorn: actor.adorn }
      : { shape: 'circle', radius: 16, color: CLASSES[0].color, look: CLASSES[0].look }, // the account Wardrobe also opens between lives
    skills: [...new Set([...(actor?.skills ?? []).flatMap(s => s ? [s.def.id] : []),
      ...(actor ? this.getWorld().localSeat.meta.knownSkills.keys() : []),
      ...(this.getAccount().cosmetics.applications ?? []).map(binding => binding.skill), ...this.getAccount().unlockedSkills])]
      .flatMap(id => SKILLS[id] ? [{ id, name: SKILLS[id].name }] : []).sort((a, b) => a.name.localeCompare(b.name)), // cosmetic overrides can be prepared between lives
  });
  presentInterfaceView(root, 'wardrobe');
}

export function closeCodexView(this: UI): void {
  this.codexDispose?.(); this.codexDispose = null;
}

export function codexView(this: UI, root: HTMLElement, back: () => void, page?: string): void {
  const context = root === this.escapeMenu ? 'world' : sideScreenContext();
  this.closeWardrobeView();
  this.closeCodexView();
  this.escRefresh = null;
  hideTooltip(); dndCancel();
  this.codexDispose = renderCodex(root, { account: () => this.getAccount(),
    ledgerView: () => {
      const w = this.getWorld();
      return w && w.localSeat && !w.gameOver && w.account === this.getAccount() && w.metaProgressionActive()
        ? w.runFoundationalLedger(w.localSeat)
        : undefined;
    },
    state: this.codexState,
    paintPortraits: el => this.paintPortraitsIn(el), page, readMechanic:this.readSkillMechanic,
    shell: { profile: SIDE_SCREENS.codex, context },
    back: () => { this.closeCodexView(); back(); },
  });
  presentInterfaceView(root, 'codex');
}

export function showCodex(this: UI, page?: string): void {
  // The same pause policy as the menu: timed rites and co-op keep their own clocks.
  this.escapeMenuOpen = true;
  this.menuBar.closeTray();
  if (!this.getWorld().harvestPauseLocked()) this.getWorld().timeflow.holdSurface('menu:escape');
  this.escapeMenu.classList.remove('hidden');
  this.codexView(this.escapeMenu, () => this.hideEscapeMenu(), page);
}

export function showWardrobe(this: UI): void {
  this.closeCodexView();
  clearInspection();
  this.escapeMenuOpen = true;
  // Account cosmetics are available even when scene character pages are sealed.
  // A timed harvest still runs: opening appearance must not bypass its pause lock.
  if (!this.getWorld().harvestPauseLocked()) this.getWorld().timeflow.holdSurface('menu:escape');
  this.escapeMenu.classList.remove('hidden');
  this.wardrobeView(this.escapeMenu, () => this.hideEscapeMenu());
}

/** The account / unlock store: spend credits on classes, gem pools, town
 *  features. `onClose` (if given) re-opens the screen we came from.
 *  Organized as SHELVES (VAULT_TABS + vaultShelfCensus, meta/unlocks.ts —
 *  organization as data, the character sheet's idiom): the ribbon strip and
 *  Back footer stay PUT; only the shelf floor scrolls between them. THE
 *  MYSTERY & RIBBON LAWS: the Vault is always separated into its individual
 *  ribbons, and any ribbon with nothing in it stays hidden so future systems
 *  are never spoiled early. */
export function showAccountScreen(this: UI, onClose?: () => void, initialTab?: string): void {
  const acc = this.getAccount();
  // Guard the shared entry point before changing screens or stamping the
  // Bounty Board lesson. Hidden buttons alone cannot protect other callers.
  if (!isVaultAvailable(acc)) return;
  const sideContext = sideScreenContext();
  this.hideAll(); // close whatever opened it (start menu / class select / …) so it never overlaps
  // THE RECKONING VISIT: a Vault opened while ANY Mortal Essence stands is
  // the run's closing prompt — the seal law arms (leaving requires the
  // confirm, and sealing lets every unassigned point go: Mortal Essence
  // never crosses between runs). A Vault opened empty is plain browsing.
  const creditsAtOpen = acc.credits;
  let reckoningSealed = false;
  if (settleClassUnlocks(acc).length) this.saveAccount();
  const prevBannerId = acc.memoryBannerId;
  ensureVaultDefaultBanner(acc);
  if (acc.memoryBannerId !== prevBannerId) this.saveAccount();
  // THE DEATH LESSON (docs/design/bounty-first-writ.md §2 — the Mireille
  // laws on the account screen): live exactly while the board stands
  // unowned — ownership IS the graduation, no completion key. The full
  // talk shows for ONE visit (the prompted-once stamp, captured at open
  // so tab flips inside the visit keep it); afterwards the row's glow
  // carries the teaching alone, until the claim closes it for good.
  const boardLessonTalk = !featureEnabled(acc, FEATURE.BOUNTY_BOARD)
    && !acc.ledger.bounty_lesson_prompted;
  if (boardLessonTalk) {
    acc.ledger.bounty_lesson_prompted = 1;
    this.saveAccount();
  }
  if (settleClassUnlocks(acc).length) this.saveAccount();
  this.vaultTab = initialTab ?? (boardLessonTalk ? vaultSeatOf('feature').id : '');
  // What THIS visit poured, for the seal prompt's honest summary.
  const visitLog = new Map<string, { label: string; put: number; done: boolean }>();
  const logPour = (u: Unlockable, put: number): void => {
    if (put <= 0) return;
    const row = visitLog.get(u.id) ?? { label: u.label, put: 0, done: false };
    row.put += put;
    // The service kinds are never "owned" — completion is the state
    // change (armed charge, cleared fallen stamp): unlockCompleted.
    row.done = unlockCompleted(acc, u);
    visitLog.set(u.id, row);
  };
  // The store keeps your place PER AISLE: capture the outgoing scroll before
  // anything replaces the body (shelf flips, fold flips and completed unlocks
  // alike — the bought card is usually mid-list; snapping loses the spot).
  const saveShelfScroll = (): void => {
    const b = this.accountScreen.querySelector<HTMLElement>('.vault-body');
    if (b) this.vaultScroll[this.vaultTab || '_empty'] = b.scrollTop;
  };
  const buyVerb = (u: Unlockable): string => u.kind === 'resurrect' ? 'Resurrect' : 'Unlock';
  const investTitle = (u: Unlockable, free: boolean): string =>
    free ? 'Click to Claim' : `Hold to Invest · Click to ${buyVerb(u)}`;
  const investButtonLabel = (u: Unlockable): string => {
    const inv = investedToward(acc, u), rem = remainingCost(acc, u);
    return rem <= 0 ? 'Claim · free' : inv > 0 ? `${buyVerb(u)} · ${rem} more` : `${buyVerb(u)} · ${u.cost}`;
  };
  const describeRibbon = (c: ReturnType<typeof vaultShelfCensus>[number]) => {
    const t = c.tab;
    const stockN = c.stock.length, rumorN = c.rumors.length, sealedN = c.sealed.length;
    const canBuy = c.stock.filter(u => acc.credits >= remainingCost(acc, u)).length;
    const shown = stockN + c.pending.length;
    const urgent = canBuy > 0 || c.pending.length > 0;
    const detail = `: ${stockN} available${c.pending.length ? `; ${c.pending.length} ready to unlock` : ''}${canBuy ? `, ${canBuy} affordable now` : ''}${sealedN ? `; ${sealedN} sealed` : ''}${rumorN ? `; ${rumorN} shrouded` : ''}`;
    return { title: t.blurb + detail, shown, urgent };
  };
  const reckoning = creditsAtOpen > 0;
  const vaultEssenceHint = (): string => acc.credits > 0
    ? `Unspent ${META_CURRENCY_LABEL} fades when you depart — invest it before sealing.`
    : reckoning
      ? `All ${META_CURRENCY_LABEL} from this reckoning has been assigned.`
      : `Earn ${META_CURRENCY_LABEL} during runs to invest in permanent unlocks.`;
  const syncVaultEssence = (): void => {
    const cred = this.accountScreen.querySelector<HTMLElement>('#vault-cred');
    if (cred) cred.textContent = String(acc.credits);
    const pill = this.accountScreen.querySelector<HTMLElement>('#vault-essence');
    if (pill) {
      pill.classList.toggle('is-live', acc.credits > 0);
      const hint = vaultEssenceHint();
      if (pill.hasAttribute('data-ui-hint')) pill.setAttribute('data-ui-hint', hint);
      else pill.setAttribute('title', hint);
      const note = pill.querySelector<HTMLElement>('.vault-essence-note');
      if (note) note.textContent = acc.credits > 0 ? '· unspent fades' : '· all assigned';
    }
  };
  let cachedCensus: ReturnType<typeof vaultShelfCensus> | null = null;
  let cachedAvailById = new Map<string, Unlockable>();
  let cachedAllById: Map<string, Unlockable> | null = null;
  const getAllById = (): Map<string, Unlockable> =>
    (cachedAllById ??= new Map(allUnlockables(acc).map(u => [u.id, u] as const)));
  // Sync partial hold-to-invest progress directly onto existing DOM nodes so
  // releasing a held button or emptying the essence pool never replaces the
  // card, drops hover tooltips, or disturbs smooth bar transitions.
  const syncLiveInvestment = (): void => {
    syncVaultEssence();
    const freshCensus = cachedCensus ?? (cachedCensus = vaultShelfCensus(acc));
    for (const c of freshCensus) {
      if (c.tab.owned || !c.visible) continue;
      const tabBtn = this.accountScreen.querySelector<HTMLButtonElement>(`[data-vtab="${CSS.escape(c.tab.id)}"]`);
      if (!tabBtn) continue;
      const info = describeRibbon(c);
      tabBtn.title = info.title;
      const badge = tabBtn.querySelector<HTMLElement>('.cnt');
      if (badge && info.shown > 0) {
        badge.textContent = String(info.shown);
        badge.classList.toggle('now', info.urgent);
      }
    }
    this.accountScreen.querySelectorAll<HTMLButtonElement>('[data-invest]').forEach(button => {
      const u = cachedAvailById.get(button.dataset.invest ?? '');
      if (!u) return;
      const inv = investedToward(acc, u), rem = remainingCost(acc, u);
      const free = rem <= 0;
      const canPour = acc.credits > 0 && rem > 0;
      button.disabled = !(canPour || free);
      button.title = investTitle(u, free);
      button.textContent = investButtonLabel(u);
      const bar = button.parentElement?.querySelector<HTMLElement>('.uinvest i');
      if (bar && u.cost > 0) bar.style.width = `${Math.min(100, Math.round((inv / u.cost) * 100))}%`;
    });
  };
  const render = (): void => {
    this.vaultPressCleanup?.();
    const sideFocus = captureSideScreenFocus(this.accountScreen);
    // Record earned rewards without acknowledging them on the player's behalf.
    if (settleClassUnlocks(acc).length) this.saveAccount();
    const innerPrevBannerId = acc.memoryBannerId;
    ensureVaultDefaultBanner(acc);
    if (acc.memoryBannerId !== innerPrevBannerId) this.saveAccount();
    // THE CENSUS (vaultShelfCensus): every shelf's stock/owned/rumors/sealed
    // and its mystery-law verdict in one read the strip, faces and floor share.
    const live = this.getWorld();
    if (live.account === acc && live.localSeat && !live.clientActionHook) {
      live.recalcPlayer(); live.markMetaDirty(live.localSeat);
    }
    const census = vaultShelfCensus(acc);
    cachedCensus = census;
    cachedAllById = null;
    cachedAvailById = new Map<string, Unlockable>();
    for (const c of census) {
      if (!c.tab.owned) {
        for (const u of c.stock) cachedAvailById.set(u.id, u);
      }
    }
    const visible = census.filter(c => !c.tab.owned && c.visible); // Owned lives in the Codex.
    const strip = vaultStripVisible(acc, census);

    // COMPACT BY DESIGN: name and price — the description lives in the
    // hover-intent tooltip (the accountScreen bind), so a shelf reads as a
    // shelf, never a wall of text. THE FACE LAW: a card never prints its
    // own classification; the section it hangs under says that (the kind
    // header of kindSections below, the tab face of a single-kind shelf,
    // the Sealed / Shrouded headers; Owned lives in the Codex), and the hover
    // story's meta line keeps the kind + the level requirement for
    // whoever asks. availableUnlocks() already excludes
    // owned + un-gated entries. THE INVESTMENT LANE: every card wears its
    // poured-progress bar (persistent across runs) and a HOLD-to-pour
    // button — partial progress is always real, so nothing on the shelf
    // is ever out of reach, only further away. The bar is rendered even
    // at zero so a live pour can fill it without a re-render (the hold
    // must never lose its button mid-press).
    // THE DEATH LESSON's glow: while the board stands unowned, its row
    // wears the tutorial pulse (the gift-flask class — one lesson look).
    const lessonGlowId = !featureEnabled(acc, FEATURE.BOUNTY_BOARD) ? 'feat_bounty_board' : '';
    const cardHtml = (u: Unlockable): string => {
      const inv = investedToward(acc, u);
      const rem = remainingCost(acc, u);
      // A FREE row (the zero-cost first door) is claimed by the same
      // click law — the button must stand enabled at an empty purse.
      const free = rem <= 0;
      const canPour = acc.credits > 0 && rem > 0;
      const pct = u.cost > 0 ? Math.min(100, Math.round((inv / u.cost) * 100)) : 0;
      const memoryDef = u.kind === 'memory' ? memoryUnlockDef(u.payload.memoryUnlockId) : undefined;
      const memoryReceipt = memoryDef ? acc.memoryReceipts[u.id] : undefined;
      const memoryName = memoryReceipt ? (memoryReceipt.kind === 'skill' ? SKILLS[memoryReceipt.id] : SUPPORTS[memoryReceipt.id])?.name ?? memoryReceipt.id : '';
      return `
          <div class="unlock-card${u.id === lessonGlowId ? ' tut-glow' : ''}" data-tip="unlock" data-unlock-id="${u.id}">
            <div class="uname">${u.label}</div>
            ${memoryDef ? `<div style="font-size:11px;color:var(--text-dim)">${memoryUnlockCandidates(acc, memoryDef).length} eligible · one new result per purchase</div>` : ''}
            ${memoryReceipt ? `<div data-memory-result="${u.id}" style="font-size:12px;color:var(--gold)">Last ${memoryReceipt.tier === 'discovery' ? 'discovered' : 'awakened'}: ${esc(memoryName)}</div>` : ''}
            <div class="uinvest"><i style="width:${pct}%"></i></div>
            <button data-invest="${u.id}" ${(canPour || free) ? '' : 'disabled'} title="${esc(investTitle(u, free))}">${investButtonLabel(u)}</button>
          </div>`;
    };
    // Pending classes show the deeds that earned their free activation.
    // The Codex keeps these same deed rows after activation.
    const earnedRowsHtml = (u: Unlockable): string => {
      if (u.kind !== 'class' || !(u.reqAnyOf?.length)) return '';
      const read = classUnlockProgress(acc, u);
      return `<div class="uobjs">${read.rows.map(r =>
        `<div class="uobj${r.met ? ' met' : ''}" title="${esc(r.label)}"><span>${r.met ? '✓' : '·'} ${esc(r.label)}</span><i style="width:${Math.round(r.frac * 100)}%"></i></div>`).join('')}</div>`;
    };
    const pendingCardHtml = (u: Unlockable): string => `
          <div class="unlock-card" data-tip="unlock" data-unlock-id="${u.id}">
            <div class="uname">${esc(u.label)}</div>
            <div class="ushroud-body" style="font-size:12px;line-height:1.5">${esc(u.description)}</div>
            ${earnedRowsHtml(u)}
            <button data-class-unlock="${u.id}">Unlock</button>
          </div>`;
    // A sealed card wears the name and the price openly (the chain is
    // walked — this IS the next link) with the lock on the button; the
    // avenues that open it live in the hover story, met roads checked.
    const sealedCardHtml = (u: Unlockable): string => `
          <div class="unlock-card usealed" style="opacity:.7" data-tip="sealedunlock" data-unlock-id="${u.id}">
            <div class="uname">${u.label}</div>
            <button disabled>🔒 ${u.cost}</button>
          </div>`;
    const grid = (rows: string): string => `<div class="unlock-grid">${rows}</div>`;
    const subHead = (label: string): string => `<h3 class="vault-sub">${esc(label)}</h3>`;
    // THE SECTION LAW (the face law's other half): classification is
    // printed ONCE, as a kind header over the cards that share it — in
    // shelf order (vaultKindOrder), empty kinds silent. Multi-kind shelves
    // group under these headers; single-kind shelves skip them because the
    // ribbon face already names their kind. Owned lives in the Codex.
    const kindSections = (rows: Unlockable[], card: (u: Unlockable) => string): string =>
      vaultSectionsFor(rows)
        .map(s => subHead(s.label) + grid(s.rows.map(card).join('')))
        .join('');
    // The SEALED rack — beneath the buyable stock, above the rumor wall:
    // the next links of walked chains, roads printed on hover.
    const sealedRack = (rows: Unlockable[]): string => rows.length
      ? subHead('Sealed: earn the road, then buy') + grid(rows.map(sealedCardHtml).join('')) : '';
    // Discovery prose and each objective use the same safe read as hover.
    // The actual name is absent until earned; pending cards remain above
    // this fold until the player acknowledges them.
    // The whole wall COLLAPSES to its one header line on a click (the
    // satchel idiom — vaultRumorsOpen), count kept on the face so a
    // closed fold still says how many wait. Hover-addressed by INDEX, not
    // id: the catalog id spells the class name, and the DOM keeps the
    // world's secrets too (index space = the ONE shrouded list, which the
    // census hands over whole).
    const shroudCard = (u: Unlockable, i: number): string => {
      if (u.kind !== 'class') return '';
      const read = classRumorRead(acc, u);
      const rows = read.rows.map(r =>
        `<div class="uobj${r.revealed ? '' : ' runescript'}${r.met ? ' met' : ''}"><span>${r.met ? '✓' : '·'} ${esc(r.label)}</span><i style="width:${Math.round(r.frac * 100)}%"></i></div>`).join('');
      return `
          <div class="unlock-card ushroud" data-tip="rumor" data-rumor-i="${i}">
            <div class="uname runescript" style="letter-spacing:2px">${esc(read.title)}</div>
            <div class="ushroud-body runescript">${esc(read.body)}</div>
            <div class="uobjs">${rows}</div>
            <button disabled>Undiscovered</button>
          </div>`;
    };
    const rumorSection = (rows: Unlockable[]): string => {
      if (!rows.length) return '';
      const open = this.vaultRumorsOpen;
      return `<h3 class="vault-sub vault-fold" data-fold="rumors" title="${open
          ? 'Hide undiscovered classes' : 'Show undiscovered classes'}"><span class="arr">${open ? '▾' : '▸'}</span>Undiscovered classes (${rows.length})</h3>`
        + (open ? grid(rows.map(shroudCard).join('')) : '');
    };

    let tabStrip = '', body = '';
    const pendingSection = (rows: Unlockable[]): string => rows.length
      ? subHead(`Ready to unlock (${rows.length})`)
        + `<div class="unlock-grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))">${rows.map(pendingCardHtml).join('')}</div>` : '';
    if (!strip) {
      this.vaultTab = '';
      body = `<div class="vault-empty">Nothing for sale right now; earn ${META_CURRENCY_LABEL} and milestones by playing.</div>`;
    } else {
      // Keep the active shelf during this visit if it still stands; otherwise
      // open directly onto the first visible ribbon (Memories on normal visits).
      if (!visible.some(c => c.tab.id === this.vaultTab)) {
        this.vaultTab = visible[0].tab.id;
      }
      const row = visible.find(c => c.tab.id === this.vaultTab)!;
      const tab = row.tab;

      // THE RIBBON STRIP — VISIBLE ribbons only (the mystery law: empty
      // ribbons are hidden so unseen categories are never spoiled). Each face
      // wears its label plus a quiet stock count — gold whenever any entry on
      // that ribbon is ready to claim or affordable now.
      tabStrip = `<nav class="book-tabs vault-tabs" aria-label="Vault shelves">${visible.map(c => {
        const t = c.tab;
        const info = describeRibbon(c);
        return `<button class="book-tab${t.id === this.vaultTab ? ' active' : ''}"
          data-vtab="${t.id}" ${t.id === this.vaultTab ? 'aria-current="page"' : ''} title="${esc(info.title)}">${t.label}${info.shown > 0
            ? `<span class="cnt${info.urgent ? ' now' : ''}">${info.shown}</span>` : ''}</button>`;
      }).join('')}</nav>`;

      // The active shelf's floor. Multi-kind shelves group under kind
      // headers (kindSections — the section law); single-kind shelves
      // skip them, the face already says it.
      { // The buying floor; claimed entries are browsed in the Codex.
        const isMemoryShelf = tab.id === vaultSeatOf('memory').id;
        const discoveryInStock = isMemoryShelf ? row.stock.find(u => u.id === 'memory_discovery') : undefined;
        const discoveryDef = isMemoryShelf ? memoryUnlockDef('memory_discovery') : undefined;
        const repertoireStrip = isMemoryShelf ? foundationalRepertoireVaultHtml(acc) : '';
        let bannerAltar = '';
        if (isMemoryShelf && discoveryDef && (discoveryInStock || row.memoryHistory)) {
          const discU = discoveryInStock ?? getAllById().get('memory_discovery')!;
          const inv = investedToward(acc, discU), rem = remainingCost(acc, discU);
          const free = rem <= 0;
          const canPour = acc.credits > 0 && rem > 0;
          const pct = discU.cost > 0 ? Math.min(100, Math.round((inv / discU.cost) * 100)) : 0;
          bannerAltar = vaultBannerAltarHtml({
            account: acc,
            discoveryDef,
            discoveryAvailable: !!discoveryInStock,
            investedPct: pct,
            canPourOrFree: canPour || free,
            investButtonTitle: investTitle(discU, free),
            investButtonText: investButtonLabel(discU),
            expanded: this.vaultBannerExpanded,
          });
        }
        const rows = bannerAltar ? row.stock.filter(u => u.id !== 'memory_discovery') : row.stock;
        const sealedRows = row.sealed;
        if (!repertoireStrip && !bannerAltar && rows.length === 0 && sealedRows.length === 0 && row.pending.length === 0 && row.rumors.length === 0) {
          body = `<div class="vault-empty">${esc(tab.emptyNote
            ?? `Nothing here right now; earn more ${META_CURRENCY_LABEL} and milestones by playing.`)}</div>`;
        } else if ((tab.kinds?.length ?? 0) > 1) {
          body = repertoireStrip + bannerAltar + kindSections(rows, cardHtml);
        } else {
          body = repertoireStrip + bannerAltar + (rows.length ? grid(rows.map(cardHtml).join('')) : '');
        }
        body = pendingSection(row.pending) + body;
        body += sealedRack(sealedRows);
        body += rumorSection(row.rumors);
      }
    }

    const hasMemoryShelf = visible.some(c => c.tab.id === vaultSeatOf('memory').id);
    const vaultHeading = `<header class="vault-head vault-header-bar">
      <h1>${reckoning ? 'The Reckoning' : 'The Vault'}</h1>
      <div class="vault-essence${acc.credits > 0 ? ' is-live' : ''}" id="vault-essence" title="${esc(vaultEssenceHint())}">
        <span class="vault-essence-gem" aria-hidden="true">◆</span>
        <b id="vault-cred">${acc.credits}</b>
        <span class="vault-essence-label">${META_CURRENCY_LABEL}</span>
        ${reckoning ? `<span class="vault-essence-note">${acc.credits > 0 ? '· unspent fades' : '· all assigned'}</span>` : ''}
      </div>
    </header>`;
    const markup = `
      ${vaultHeading}
      ${tabStrip}
      <div class="vault-body">
        ${boardLessonTalk && !featureEnabled(acc, FEATURE.BOUNTY_BOARD) ? `<div class="vault-lesson">Every run ends here: what you carried home became ${META_CURRENCY_LABEL}, and ${META_CURRENCY_LABEL} buys the town's standing services, which persist run after run.<br>The <b>Bounty Board</b> asks nothing. Claim it free, and Lastlight raises a posting board whose work pays the very essence this Vault spends.</div>` : ''}
        ${body}
      </div>
      <div class="vault-foot acct-btns">${hasMemoryShelf ? '<div class="vault-foot-memory" data-memory-foot></div>' : ''}<button id="acct-codex">Codex · Owned</button><button id="acct-wardrobe">Wardrobe</button><button id="acct-close" data-front-back>${reckoning ? 'Seal &amp; Continue' : 'Back'}</button></div>`;
    renderSideScreen(this.accountScreen, SIDE_SCREENS.vault, sideContext, markup, sideFocus);
    this.accountScreen.querySelector('#acct-codex')!.addEventListener('click', () => {
      saveShelfScroll(); this.codexView(this.accountScreen, render, 'owned');
    });
    this.accountScreen.querySelectorAll<HTMLElement>('[data-open-foundations]').forEach(btn => {
      btn.addEventListener('click', () => {
        saveShelfScroll(); this.codexView(this.accountScreen, render, 'foundations');
      });
    });
    const availMemoryDefs: NonNullable<ReturnType<typeof memoryUnlockDef>>[] = [];
    for (const u of cachedAvailById.values()) {
      if (u.kind === 'memory') {
        const def = memoryUnlockDef(u.payload.memoryUnlockId);
        if (def) availMemoryDefs.push(def);
      }
    }
    this.memoryReveal.bindVault(this.accountScreen, acc, availMemoryDefs, {
      onSelectBanner: () => { this.vaultBannerExpanded = false; saveShelfScroll(); this.saveAccount(); render(); },
      onToggleExpand: () => { saveShelfScroll(); this.vaultBannerExpanded = !this.vaultBannerExpanded; render(); },
    });
    this.accountScreen.querySelector('#acct-wardrobe')!.addEventListener('click', () => {
      saveShelfScroll();
      if (sideContext === 'entrance') setFrontEntrance(false);
      this.wardrobeView(this.accountScreen, render);
    });
    const bodyEl = this.accountScreen.querySelector<HTMLElement>('.vault-body');
    if (bodyEl) bodyEl.scrollTop = this.vaultScroll[this.vaultTab || '_empty'] ?? 0;
    this.accountScreen.querySelectorAll<HTMLElement>('[data-vtab]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.dataset.vtab === this.vaultTab) return;
        saveShelfScroll();
        this.vaultTab = btn.dataset.vtab!;
        render();
      });
    });
    this.accountScreen.querySelectorAll<HTMLButtonElement>('[data-class-unlock]').forEach(btn => {
      btn.addEventListener('click', () => {
        const u = getAllById().get(btn.dataset.classUnlock ?? '');
        if (!u || !acknowledgeClassUnlock(acc, u)) return;
        saveShelfScroll();
        this.saveAccount();
        render();
        vaultToast.call(this, `${u.label} unlocked`);
      });
    });
    // The rumor fold's latch — preserved across shelf flips.
    this.accountScreen.querySelectorAll<HTMLElement>('[data-fold]').forEach(h => {
      h.addEventListener('click', () => {
        saveShelfScroll();
        this.vaultRumorsOpen = !this.vaultRumorsOpen;
        render();
      });
    });
    // THE CLICK/HOLD SEAM (INVEST_CFG.holdDelayMs): a press released
    // inside the window is a CLICK — the outright unlock when the pool
    // covers the remainder (the typical intent: "Unlock" means unlock);
    // held past it, the press becomes THE POUR — the quiet investing
    // fallback that compounds while held and also serves when the pool
    // falls short. Ticks and partial-pour releases sync button faces,
    // progress bars, header register and ribbon badges IN PLACE without
    // rebuilding cards; completed unlocks refresh `.side-content` inside
    // the standing `.side-pane` so the Vault never fades out and back in.
    this.accountScreen.querySelectorAll<HTMLButtonElement>('[data-invest]').forEach(btn => {
      const id = btn.dataset.invest!;
      const memorySequence = acc.memoryReceipts[id]?.sequence ?? 0;
      let memoryRevealPool: ReturnType<typeof memoryUnlockCandidates> = [];
      let memoryPoolPrimed = false;
      const isVaultInteractive = (): boolean =>
        btn.isConnected && !this.accountScreen.classList.contains('hidden') && !this.memoryReveal.isOpen;
      const findU = (): Unlockable | undefined => {
        if (!isVaultInteractive() || (acc.memoryReceipts[id]?.sequence ?? 0) !== memorySequence) return undefined;
        const u = cachedAvailById.get(id);
        if (!u) return undefined;
        if (!memoryPoolPrimed) {
          memoryPoolPrimed = true;
          const def = u.kind === 'memory' ? memoryUnlockDef(u.payload.memoryUnlockId) : undefined;
          memoryRevealPool = def ? memoryUnlockCandidates(acc, def) : [];
        }
        return u;
      };
      const updateFaces = (u: Unlockable): void => {
        btn.textContent = investButtonLabel(u);
        const bar = btn.parentElement?.querySelector<HTMLElement>('.uinvest i');
        if (bar && u.cost > 0) bar.style.width = `${Math.min(100, Math.round((investedToward(acc, u) / u.cost) * 100))}%`;
        syncVaultEssence();
      };
      const doneToast = (u: Unlockable): string => u.kind === 'memory'
        ? (() => {
          const r = acc.memoryReceipts[u.id];
          const name = r ? (r.kind === 'skill' ? SKILLS[r.id] : SUPPORTS[r.id])?.name ?? r.id : u.label;
          return `${r?.tier === 'secondary' ? 'Awakened' : 'Discovered'}: ${name}`;
        })()
        : u.kind === 'graft'
        ? `⚔ ${u.label}: a charge awaits your next run's start`
        : u.kind === 'resurrect'
          ? `✦ ${u.label} RISEN: the vessel wakes in Lastlight`
          : `✦ ${u.label} UNLOCKED`;
      // "This pour finished": ownership for the permanent kinds, the state
      // change for the service kinds (unlockCompleted — the one predicate).
      const completed = (u: Unlockable): boolean => unlockCompleted(acc, u, memorySequence);
      const memoryRevealDone = (u: Unlockable): void => {
        const receipt = u.kind === 'memory' ? acc.memoryReceipts[u.id] : undefined;
        if (receipt && this.memoryReveal.celebrate(this.accountScreen, receipt, memoryRevealPool, u.id, {
          offer: () => {
            const next = availableUnlocks(acc).find(x => x.id === u.id);
            const cost = remainingCost(acc, next ?? u);
            const totalCost = (next ?? u).cost;
            const invested = next ? investedToward(acc, next) : 0;
            return {
              cost,
              totalCost,
              invested,
              available: Math.max(0, Math.floor(acc.credits)),
              currency: META_CURRENCY_LABEL,
              eligible: !!next,
              unavailable: !next ? 'No eligible Memories available.' : undefined,
            };
          },
          purchase: () => {
            // Re-resolve eligibility and price for every deliberate repeat.
            // The ordinary investment authority grants before theater reads it.
            const next = availableUnlocks(acc).find(x => x.id === u.id);
            if (!next || next.kind !== 'memory') return undefined;
            const def = memoryUnlockDef(next.payload.memoryUnlockId);
            if (!def) return undefined;
            const pool = memoryUnlockCandidates(acc, def), cost = remainingCost(acc, next);
            if (!applyUnlock(acc, next)) return undefined;
            logPour(next, cost); saveShelfScroll(); this.saveAccount(); render();
            return { receipt: { ...acc.memoryReceipts[next.id]! }, pool };
          },
          invest: (amount: number, syncSave: boolean) => {
            const next = availableUnlocks(acc).find(x => x.id === u.id);
            if (!next || next.kind !== 'memory') {
              if (syncSave) this.saveAccount();
              return { poured: 0 };
            }
            const def = memoryUnlockDef(next.payload.memoryUnlockId);
            const prevSeq = acc.memoryReceipts[next.id]?.sequence ?? 0;
            const willComplete = amount > 0 && investedToward(acc, next) + amount >= next.cost;
            const pool = def && willComplete ? memoryUnlockCandidates(acc, def) : [];
            const poured = amount > 0 ? investUnlock(acc, next, amount) : 0;
            if (poured > 0) logPour(next, poured);
            if ((acc.memoryReceipts[next.id]?.sequence ?? 0) !== prevSeq) {
              saveShelfScroll(); this.saveAccount(); render();
              return { poured, awarded: { receipt: { ...acc.memoryReceipts[next.id]! }, pool } };
            }
            if (poured > 0) {
              cachedCensus = null;
              syncLiveInvestment();
            }
            if (syncSave) this.saveAccount();
            return { poured };
          },
        }, acc)) return;
        vaultToast.call(this, doneToast(u));
      };
      const unlockOutright = (u: Unlockable): boolean => {
        const remBefore = remainingCost(acc, u);
        if (!applyUnlock(acc, u)) return false;
        logPour(u, remBefore);
        saveShelfScroll();
        this.saveAccount();
        render();
        memoryRevealDone(u);
        return true;
      };
      btn.addEventListener('pointerdown', e => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        e.preventDefault();
        if (this.vaultPressCleanup) return; // one press at a time
        const u = findU();
        if (!u) return;
        const pointerId = e.pointerId;
        this.investPointerAt = performance.now();
        this.investPointerDown = true;
        try { btn.setPointerCapture(pointerId); } catch { /* capture is best-effort */ }
        let poured = 0;
        let held = false;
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
          this.investPointerDown = false;
          this.investPointerAt = performance.now();
          if (this.vaultPressCleanup === abortPress) this.vaultPressCleanup = null;
        };
        const settle = (didPour: boolean, done?: Unlockable): void => {
          if (settled) return;
          settled = true;
          stopTimers();
          if (!didPour && !done) return; // funded Memory overflow can complete without a new payment
          this.saveAccount();
          if (done) {
            saveShelfScroll();
            render();
            memoryRevealDone(done);
          } else {
            syncLiveInvestment();
          }
        };
        const abortPress = (): void => {
          const wasPouring = held && !settled && poured > 0;
          finishPress();
          if (wasPouring) { settled = true; this.saveAccount(); }
        };
        const beginPour = (): void => {
          holdTimer = 0;
          if (!isVaultInteractive()) { finishPress(); return; }
          held = true;
          let rate = INVEST_CFG.baseRate;
          let frac = INVEST_CFG.tapAmount; // the pour opens immediately with the smallest step
          let last = performance.now();
          const stepPour = (dt: number): boolean => {
            if (!isVaultInteractive()) { settle(poured > 0); return true; }
            if (dt > 0) {
              rate = Math.min(INVEST_CFG.maxRate, rate * Math.pow(INVEST_CFG.accel, dt));
              frac += rate * dt;
            }
            const whole = Math.floor(frac);
            if (whole < 1) return false;
            frac -= whole;
            const put = investUnlock(acc, u, whole);
            poured += put;
            logPour(u, put);
            if (completed(u)) { settle(poured > 0, u); return true; }
            if (put < whole || acc.credits <= 0) { settle(poured > 0); return true; } // pool ran dry
            updateFaces(u);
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
        const onPointerEnd = (event: PointerEvent): void => {
          if (event.pointerId !== pointerId) return;
          const wasHeld = held;
          finishPress();
          if (!wasHeld) {
            // A cancelled pointer is not a purchase (including pad retirement).
            if (event.type === 'pointercancel' || !isVaultInteractive()) return;
            // THE CLICK: unlock outright when the pool covers it; short,
            // point at the hold lane instead of quietly draining.
            if (!unlockOutright(u)) {
              vaultToast.call(this, `${remainingCost(acc, u) - acc.credits} short: hold to invest what you carry`);
            }
            return;
          }
          settle(poured > 0);
        };
        const onBlur = (): void => {
          const wasHeld = held;
          finishPress();
          if (wasHeld) settle(poured > 0);
        };
        this.vaultPressCleanup = abortPress;
        holdTimer = window.setTimeout(beginPour, INVEST_CFG.holdDelayMs);
        window.addEventListener('pointerup', onPointerEnd, true);
        window.addEventListener('pointercancel', onPointerEnd, true);
        window.addEventListener('blur', onBlur);
      });
      // KEYBOARD activation (Enter/Space): the same click law — outright
      // when covered — and, holdless by nature, the covered-short press
      // invests EVERYTHING carried (the pour's own terminal state,
      // reached in one deliberate step). Pointer-originated clicks —
      // native mice AND the pad pointer's synthetic trailer — arrive
      // right after a press this driver already handled, and the stamp
      // suppresses them (the old `detail` heuristic misread the pad's
      // detail-0 clicks as keyboard).
      btn.addEventListener('click', () => {
        if (this.investPointerDown || performance.now() - this.investPointerAt < 500) return;
        const u = findU();
        if (!u) return;
        if (unlockOutright(u)) return;
        const put = investUnlock(acc, u, Math.min(acc.credits, remainingCost(acc, u)));
        logPour(u, put);
        if (put > 0) {
          this.saveAccount();
          syncLiveInvestment();
          vaultToast.call(this, `+${put} invested toward ${u.label}`);
        }
      });
    });
    this.accountScreen.querySelector<HTMLElement>('#acct-close')!.addEventListener('click', () => {
      // THE SEAL LAW: a reckoning visit (opened holding essence) never
      // just closes — the player confirms their allocation, and sealing
      // lets whatever stands unassigned go. A browsing visit closes free.
      if (!reckoning || reckoningSealed) {
        this.accountScreen.classList.add('hidden');
        if (onClose) onClose();
        return;
      }
      const spent = [...visitLog.values()];
      const spentHtml = spent.length
        ? `<div class="seal-list">${spent.map(r =>
            `<div>${r.done ? '✦' : '·'} ${esc(r.label)}: ${r.done ? 'UNLOCKED' : `+${r.put} invested`}</div>`).join('')}</div>`
        : `<div class="seal-list" style="color:var(--text-dim)">Nothing assigned this reckoning.</div>`;
      const loose = acc.credits;
      const modal = document.createElement('div');
      modal.className = 'seal-modal';
      modal.innerHTML = `
        <div class="seal-box">
          <h2>Seal the Reckoning?</h2>
          ${spentHtml}
          ${loose > 0
            ? `<div class="seal-warn"><b>${loose}</b> ${META_CURRENCY_LABEL} remains unassigned
               and will fade when you depart. Invest it now, or let it pass.</div>`
            : `<div class="seal-ok">Every point assigned. The next run starts clean.</div>`}
          <div class="acct-btns">
            <button id="seal-back" data-front-back>Keep Assigning</button>
            <button id="seal-go" class="danger">${loose > 0 ? 'Let It Pass &amp; Seal' : 'Seal &amp; Continue'}</button>
          </div>
        </div>`;
      this.accountScreen.appendChild(modal);
      modal.querySelector<HTMLElement>('#seal-back')!.addEventListener('click', () => modal.remove());
      modal.querySelector<HTMLElement>('#seal-go')!.addEventListener('click', () => {
        reckoningSealed = true;
        sealReckoning(acc);
        this.saveAccount();
        modal.remove();
        this.accountScreen.classList.add('hidden');
        if (onClose) onClose();
      });
    });
  };
  render();
  this.accountScreen.classList.remove('hidden');
}

/** A transient banner over the Vault (an unlock completing mid-pour) —
 *  self-removing; purely celebratory. */
function vaultToast(this: UI, msg: string): void {
  const t = document.createElement('div');
  t.className = 'vault-toast';
  t.textContent = msg;
  this.accountScreen.appendChild(t);
  window.setTimeout(() => t.remove(), 2400);
}

/** THE VAULT CARD's hover story: the full description the compact card no
 *  longer prints, rebuilt from the live catalog by id (never cached DOM
 *  copy). Serves Available and Owned alike — the meta line carries the
 *  price or the ✓. */
export function unlockTooltip(this: UI, id: string): TooltipContent | null {
  const acc = this.getAccount();
  // Account pass: the dynamic Fallen-shelf entries live only there.
  const u = allUnlockables(acc).find(x => x.id === id);
  if (!u) return null;
  const owned = isUnlockOwned(acc, u);
  const inv = investedToward(acc, u);
  const req = u.reqLevel ? ` · req account level ${u.reqLevel}` : '';
  const price = u.kind === 'class' && acc.pendingClassUnlocks.has(u.payload.classId) ? 'Ready to unlock'
    : owned ? '✓ owned'
    : inv > 0 ? `${inv}/${u.cost} ${META_CURRENCY_LABEL} invested · ${remainingCost(acc, u)} to go`
    : `${u.cost} ${META_CURRENCY_LABEL}`;
  return {
    title: esc(u.label),
    description: `${esc(u.description)}${classRoadsHtml.call(this, u)}`,
    meta: `${esc(vaultSectionLabel(u))}${req} · ${esc(price)}`,
    wide: true,
  };
}

/** THE ROADS of a class card, spoken plain (the owned card's hover story,
 *  2026-09-11): the hint and every deed that claims the class, met ones
 *  checked with their count — the rumor tooltip's read without the
 *  runes, because a claimed class has no secret left to keep. Empty for
 *  every other kind. */
function classRoadsHtml(this: UI, u: Unlockable): string {
  if (u.kind !== 'class' || !(u.reqAnyOf?.length)) return '';
  const acc = this.getAccount();
  const read = classUnlockProgress(acc, u);
  const line = (r: { label: string; frac: number; met: boolean }): string =>
    `<div style="color:${r.met ? 'var(--good, #7fd88f)' : 'var(--text-dim)'}">${r.met ? '✓' : '·'} ${esc(r.label)}${r.met ? '' : ` <span style="opacity:.7">(${Math.round(r.frac * 100)}%)</span>`}</div>`;
  return `${u.payload.hint ? `<div style="margin-top:6px"><i>“${esc(u.payload.hint)}”</i></div>` : ''}`
    + `<div style="margin-top:6px"><b>${read.rows.length > 1 ? 'Complete any one deed:' : 'Discovery deed:'}</b>${read.rows.map(line).join('')}</div>`;
}

/** A SEALED card's hover story: the description plus THE ROADS — every
 *  avenue that could open it, met ones checked (gatework, sealedGateLines;
 *  the any-of group prefaced so "one of these" reads at a glance). */
export function sealedUnlockTooltip(this: UI, id: string): TooltipContent | null {
  const acc = this.getAccount();
  const s = sealedUnlocks(acc).find(x => x.u.id === id);
  if (!s) return null;
  const anyOf = s.lines.filter(l => l.anyOf);
  const allOf = s.lines.filter(l => !l.anyOf);
  const line = (l: { label: string; met: boolean }): string =>
    `<div style="color:${l.met ? 'var(--good, #7fd88f)' : 'var(--text-dim)'}">${l.met ? '✓' : '·'} ${esc(l.label)}</div>`;
  const roads =
    (anyOf.length ? `<div style="margin-top:6px"><b>Opens by ANY of:</b>${anyOf.map(line).join('')}</div>` : '')
    + (allOf.length ? `<div style="margin-top:6px"><b>Also needs:</b>${allOf.map(line).join('')}</div>` : '');
  return {
    title: `🔒 ${esc(s.u.label)}`,
    description: `${esc(s.u.description)}${roads}`,
    meta: `${esc(vaultSectionLabel(s.u))} · sealed · ${s.u.cost} ${META_CURRENCY_LABEL} when open`,
    wide: true,
  };
}

/** A shrouded card's hover story shares the card's disclosure rules.
 *  Indexed off the live shrouded list so the DOM never carries the name. */
export function rumorTooltip(this: UI, index: number): TooltipContent | null {
  const acc = this.getAccount();
  const u = shroudedClassUnlocks(acc)[index];
  if (!u || u.kind !== 'class') return null;
  const read = classRumorRead(acc, u);
  const line = (r: { label: string; frac: number; met: boolean; revealed: boolean }): string => r.revealed
    ? `<div style="color:${r.met ? 'var(--good, #7fd88f)' : 'var(--text-dim)'}">${r.met ? '✓' : '·'} ${esc(r.label)}${r.met ? '' : ` <span style="opacity:.7">(${Math.round(r.frac * 100)}%)</span>`}</div>`
    : `<div class="runescript">· ${esc(r.label)}</div>`;
  return {
    title: `<span class="runescript">${esc(read.title)}</span>`,
    description: `<div class="runescript">${esc(read.body)}</div>`
      + (read.detail ? `<div style="margin-top:6px">${esc(read.detail)}</div>` : '')
      + `<div style="margin-top:6px"><b>${read.rows.length > 1 ? 'Complete any one deed:' : 'Discovery deed:'}</b>${read.rows.map(line).join('')}</div>`,
    meta: `${VAULT_KIND_LABELS.class} · undiscovered`,
    wide: true,
  };
}

// --------------------------------------------------------------- chronicle

/** THE RUN CHRONICLE — the account's own leaderboard (meta/account.ts
 *  runRecords): every remembered run, rankable by harvest (the reckoning's
 *  mint), by renown (the journey score), or by date, with the account
 *  level's progress read beside it. A personal competition: the player
 *  against every run they have ever finished. Renders into the Vault's
 *  screen element (one full-screen surface, two faces). */
export function showChronicle(this: UI, onClose?: () => void): void {
  const sideContext = sideScreenContext();
  this.hideAll();
  const acc = this.getAccount();
  const render = (): void => {
    const sideFocus = captureSideScreenFocus(this.accountScreen);
    const sort = this.chronicleSort;
    const rows = [...acc.runRecords];
    if (sort === 'essence') rows.sort((a, b) => b.essence - a.essence || b.at - a.at);
    else if (sort === 'renown') rows.sort((a, b) => b.renown - a.renown || b.at - a.at);
    else rows.sort((a, b) => b.at - a.at);
    const latestAt = acc.runRecords.reduce((m, r) => Math.max(m, r.at), 0);
    // Account-level progress, derived from the curve's own inverse.
    const prev = accountLevelThreshold(acc.level);
    const next = accountLevelThreshold(acc.level + 1);
    const pct = Math.min(100, Math.round(((acc.lifetimeCredits - prev) / Math.max(1, next - prev)) * 100));
    const reasonFace = (r: RunRecord): string =>
      r.reason === 'retire' ? '⚑ retired' : r.reason === 'forfeit' ? '↩ ended' : '☠ fell';
    const clsById = new Map(CLASSES.map(c => [c.id, c] as const));
    const dateFmt = new Intl.DateTimeFormat();
    const rowHtml = (r: RunRecord, i: number): string => {
      const cls = clsById.get(r.classId);
      const who = r.name && r.name !== (cls?.name ?? '') ? `${esc(r.name)} <span class="chron-cls">${esc(cls?.name ?? r.classId)}</span>` : esc(cls?.name ?? r.classId);
      return `
        <div class="chron-row${r.at === latestAt ? ' chron-latest' : ''}">
          <span class="chron-rank">#${i + 1}</span>
          <span class="chron-who">${who}</span>
          <span data-label="Level">${r.level}</span>
          <span data-label="Zones">${r.zones}</span>
          <span data-label="Kills">${r.kills}</span>
          <span class="chron-reason" data-label="End">${reasonFace(r)}</span>
          <span class="chron-ess" data-label="${META_CURRENCY_LABEL}" title="${META_CURRENCY_LABEL} minted at the reckoning">${r.essence}</span>
          <span class="chron-ren" data-label="Renown" title="Renown — the journey score">${r.renown}</span>
          <span class="chron-when" data-label="When">${dateFmt.format(r.at)}</span>
        </div>`;
    };
    const sortBtn = (id: typeof sort, label: string): string =>
      `<button data-chron-sort="${id}" aria-pressed="${sort === id}" class="${sort === id ? 'active' : ''}">${label}</button>`;
    const markup = `
      <nav class="book-tabs vault-tabs" aria-label="Sort remembered runs">
        ${sortBtn('essence', 'Best Harvest')}${sortBtn('renown', 'Best Renown')}${sortBtn('latest', 'Latest')}</nav>
      <div class="vault-body">
        <div class="vault-head">
          <h1>The Chronicle: Remembered Runs</h1>
          <div class="acct-head">Account Level <b>${acc.level}</b>
            <span class="chron-lvlbar" title="${acc.lifetimeCredits} lifetime ${META_CURRENCY_LABEL} — level ${acc.level + 1} at ${next}"><i style="width:${pct}%"></i></span>
            &nbsp;·&nbsp; ${acc.lifetimeCredits} lifetime ${META_CURRENCY_LABEL}
            &nbsp;·&nbsp; ${acc.runRecords.length} run${acc.runRecords.length === 1 ? '' : 's'} remembered</div>
        </div>
        ${rows.length
        ? `<div class="chron-table">
            <div class="chron-row chron-head"><span>rank</span><span>who</span><span>level</span><span>zones</span>
              <span>kills</span><span>end</span><span>${META_CURRENCY_LABEL}</span><span>renown</span><span>when</span></div>
            ${rows.map(rowHtml).join('')}</div>`
        : `<div class="vault-empty">No runs remembered yet. Conclude one — however it goes — and the chronicle begins.</div>`}
      </div>
      <div class="vault-foot acct-btns"><button id="chron-close" data-front-back>Back</button></div>`;
    renderSideScreen(this.accountScreen, SIDE_SCREENS.chronicle, sideContext, markup, sideFocus);
    this.accountScreen.querySelectorAll<HTMLElement>('[data-chron-sort]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.chronicleSort = btn.dataset.chronSort as typeof sort;
        render();
      });
    });
    this.accountScreen.querySelector<HTMLElement>('#chron-close')!.addEventListener('click', () => {
      this.accountScreen.classList.add('hidden');
      if (onClose) onClose();
    });
  };
  render();
  this.accountScreen.classList.remove('hidden');
}

// ------------------------------------------------------------ skill graft

/** THE SKILL GRAFT PICK (meta/unlocks.ts kind 'graft' — the armed charge):
 *  the run-start screen where the player chooses ONE unlocked skill to
 *  ride in beside the class kit at its plainest cut. Selection is
 *  deliberate and two-step (pick a card, then confirm) — the charge
 *  spends only when the run actually begins with the choice; beginning
 *  WITHOUT one keeps the charge armed for a later run. The list reads the
 *  account's own drop pool (isSkillUnlockedForDrop — the Grand Codex
 *  opens the whole book), the blue-mage/bestiary lane's discipline:
 *  you graft only what your line has truly unlocked. */
export function showSkillGraftPick(this: UI, onPick: (skillId: string | null) => void): void {
  this.hideAll();
  const acc = this.getAccount();
  const skills = SKILL_LIST
    .filter(s => !s.noDrop && isSkillUnlockedForDrop(acc, s.id))
    .sort((a, b) => a.name.localeCompare(b.name));
  let chosen: string | null = null;
  let query = '';
  // A skill's searchable voice: name + description (the codex-wide book
  // needs the filter far more than the young account's dozen).
  const corpus = new Map(skills.map(s =>
    [s.id, `${s.name} ${s.description ?? ''}`.toLowerCase()] as const));
  // STATIC SHELL, LIVE GRID: the head (with the search box) and the foot
  // render once and keep their focus/listeners; only the grid and the
  // confirm button's face update — typing never loses the input.
  this.accountScreen.innerHTML = `
    <div class="vault-head">
      <h1>Art Grafting: Choose the Rider</h1>
      <div class="acct-head">One unlocked art joins your class's kit at its plainest cut
        (level 1, common) — learned where your young hands can hold it, packed where they cannot.
        The charge spends as this run begins; choose, or carry it on.</div>
      <div class="acct-head"><input id="graft-search" class="tree-search" type="text"
          placeholder="search arts…" title="Matches art names and descriptions.">
        <span id="graft-search-n" class="tree-search-n"></span></div>
    </div>
    <div class="vault-body"><div class="unlock-grid" id="graft-grid"></div></div>
    <div class="vault-foot acct-btns">
      <button id="graft-go" disabled>Choose an art to graft</button>
      <button id="graft-skip" title="The charge keeps — it only spends when a run begins with a chosen art.">Begin Without a Graft</button>
    </div>`;
  const grid = this.accountScreen.querySelector<HTMLElement>('#graft-grid')!;
  const goBtn = this.accountScreen.querySelector<HTMLButtonElement>('#graft-go')!;
  const countEl = this.accountScreen.querySelector<HTMLElement>('#graft-search-n')!;
  const updateFoot = (): void => {
    goBtn.disabled = !chosen;
    goBtn.textContent = chosen
      ? `Graft ${SKILLS[chosen]?.name ?? chosen} onto this run` : 'Choose an art to graft';
  };
  const updateGrid = (): void => {
    const q = query.trim().toLowerCase();
    const shown = q ? skills.filter(s => corpus.get(s.id)!.includes(q)) : skills;
    countEl.textContent = q ? `${shown.length} of ${skills.length}` : `${skills.length} arts`;
    grid.innerHTML = shown.length ? shown.map(s => `
      <div class="unlock-card graft-card${chosen === s.id ? ' graft-chosen' : ''}" data-graft-skill="${s.id}"
        title="${esc(s.description ?? s.name)}">
        <div class="ukind" style="color:${s.color ?? 'var(--text-dim)'}">art</div>
        <div class="uname">${esc(s.name)}</div>
      </div>`).join('')
      : `<div class="vault-empty">Nothing answers to “${esc(query.trim())}”.</div>`;
    grid.querySelectorAll<HTMLElement>('[data-graft-skill]').forEach(card => {
      card.addEventListener('click', () => {
        chosen = chosen === card.dataset.graftSkill ? null : card.dataset.graftSkill!;
        if (chosen) abilityArtworkImage(abilityArtworkUrl('skill', chosen));
        grid.querySelectorAll<HTMLElement>('.graft-card').forEach(c =>
          c.classList.toggle('graft-chosen', c.dataset.graftSkill === chosen));
        updateFoot();
      });
    });
  };
  const search = this.accountScreen.querySelector<HTMLInputElement>('#graft-search')!;
  search.addEventListener('input', () => { query = search.value; updateGrid(); });
  goBtn.addEventListener('click', () => {
    if (!chosen) return;
    this.accountScreen.classList.add('hidden');
    onPick(chosen);
  });
  this.accountScreen.querySelector<HTMLElement>('#graft-skip')!.addEventListener('click', () => {
    this.accountScreen.classList.add('hidden');
    onPick(null);
  });
  updateGrid();
  this.accountScreen.classList.remove('hidden');
  search.focus();
}
