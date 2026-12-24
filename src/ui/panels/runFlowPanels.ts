import { nextEnemyRankStyle } from '../../meta/enemyDisplay';
import { SAVE_EXIT_DESTINATIONS, requestAppExit } from '../exitMenu';
import { flushPendingDiskSaves } from '../../meta/persistence';
import { hollowWakeBrand, hollowWakeMenuHeader } from '../brand';
import type { SceneCardSpec } from '../../data/scenes';
import { renderSideScreen, sideScreenContext, captureSideScreenFocus } from '../sideScreen';
import { SIDE_SCREENS } from '../sideScreenConfig';
import { frontScreenHtml, bindFrontScreen, setFrontEntrance } from '../frontScreen';
import { showCrashHistory } from '../errorOverlay';
import { buildFrontScreenBanners } from '../memoryBannersView';
import { selectMemoryBanner } from '../../meta/memoryBanners';
import { presentInterfaceView } from '../interfacePage';
import { replaceAbilityPanelHtml } from '../../render/abilityArtwork';
import { clearInspection } from '../inspectableTooltips';
import { configureInspection } from '../inspectionMode';
import { OPTIONS_TABS, labelOptionControls, optionsNavigation } from '../optionsNavigation';
import { ESSENCES, type EssenceId } from '../../data/essences';
import { SKILLS } from '../../data/skills';
import { sceneDue } from '../../engine/scenes';
import { applyUiScale } from '../uiScale';
import { RENDER_SCALE_CFG } from '../../render/renderScale';
import { CAMERA_MODES } from '../../render/camera';
import { CLASSES, type ClassDef } from '../../data/classes';
import { floatKindOn, noticeChannelOn, NOTICE_ANCHORS } from '../../world/bulletins';
import { DAMAGE_NUMBER_SCOPES } from '../../world/damageText';
import { featureEnabled, FEATURE, isClassUnlocked, isVaultAvailable, META_CURRENCY_LABEL, selectableSlotCount } from '../../meta/account';
import { classUnlockFor, maxSlotCount, resurrectUnlockId, shroudedClassUnlocks, classRumorRead, vaultSeatOf } from '../../meta/unlocks';
import { MENU_ANCHORS } from '../menuConfig';
import { PORTAL_ANCHORS, PORTAL_VISIBILITY } from '../portalConfig';
import { encipher } from '../../data/runescript';
import { MU_CFG, MU_SCENE_ID } from '../../data/mu';
import { STATUS_DEFS } from '../../engine/status';
import { kitChoicesFor, kitRungOf } from '../../meta/classkit';
import { rebindAction, keyDisplay, resolveBindTokens, type ActionId, type PadActionId } from '../../meta/settings';
import { PAD_CFG, padDisplay, AIM_ASSIST_MODES, connectedPadIndices } from '../../core/gamepad';
import { wipeRosterSlot, type CharacterSave } from '../../meta/character';
import { applySaveImport, buildSaveEnvelope, planSaveImport, saveEnvelopeName } from '../../meta/portage';
import { DEFAULT_MODE_ID, modeById, modesSwearableFrom, rosterCapacity, rosterOf, stageOf, type RosterEntry } from '../../meta/modes';
import { bound, defaultEnabledFor } from '../../packages/manifest';
import { isConfigured, PACKAGES } from '../../packages/registry';
import type { ContentPackage } from '../../packages/types';
import { esc } from '../dom';
import { paintSagaDeed } from '../../render/vis/saga';
import { fatalEventTitle, mountDeathEpilogue } from '../deathRecap';
import type { DeathRecap } from '../../engine/deathRecap';
import { bindTooltips, hideTooltip } from '../tooltip';
import { panelLayoutRefresh, resetPanelLayout } from '../panelmove';
import { MAP_LABEL_MODES } from '../mapConfig';
import { ESCAPE_MODES } from '../escapeConfig';
import { PKG_FALLBACK_COLOR, HINT_BAR_ENABLED, type RunReckoning } from './sharedFormatters';
import type { UI } from '../panels';

/** Rewrite the bottom hint strip from the LIVE binds — every key it names is
 *  rebindable, so the static index.html text goes stale after any remap.
 *  Called at construction and from the keybind view after each change. */
export function updateHintBar(this: UI): void {
  const el = document.getElementById('hint-bar');
  if (!el) return;
  // RETIRED BY DEFAULT (the visual-clutter law): the prologue's drill and
  // the Waking House teach the binds now — the standing strip is off. The
  // machinery stays whole behind this one lever for anyone who wants the
  // crib sheet back (a future Settings row can expose it).
  if (!HINT_BAR_ENABLED) { el.classList.add('hidden'); return; }
  el.classList.remove('hidden');
  const kb = this.getSettings().keybinds;
  const k = (a: ActionId): string => esc(keyDisplay(kb[a]));
  const move = (['moveUp', 'moveLeft', 'moveDown', 'moveRight'] as const).map(k).join('');
  const slots = (['skillSlot2', 'skillSlot3', 'skillSlot4', 'skillSlot5', 'skillSlot6', 'skillSlot7'] as const).map(k).join('/');
  el.innerHTML = `[${move}] move &nbsp; [LMB/RMB/${slots}] arts &nbsp; [${k('panelChar')}] character &nbsp; `
    + `[${k('panelInv')}] inventory &nbsp; `
    + (this.getSettings().gearPickup === 'key' ? `[${k('pickup')}] pick up &nbsp; ` : '')
    + `[${k('panelTree')}] passive tree &nbsp; [${k('panelMap')}] world map &nbsp; [Esc] menu`;
}

// ----------------------------------------------------------- story card
// THE SCENE FABRIC's narration surface (engine/scenes.ts): a full-screen
// card over the director's black — title, prose, one continue. The DOM
// shows what the engine holds pending (World.scene.card); the continue
// ACKS back through the callback (sceneCardAck), so headless probes walk
// the same stages with no DOM at all.

export function storyCardOpen(this: UI): boolean { return !this.storyCard.classList.contains('hidden'); }

export function showStoryCard(this: UI, card: SceneCardSpec, onContinue: () => void): void {
  const s = this.getSettings();
  const pad = this.getPadActive?.() ?? false;
  this.storyCard.innerHTML = `
    ${card.brandPresentation ? `<h1 class="hw-brand-heading">${hollowWakeBrand(card.brandPresentation)}</h1>` : `<h1>${esc(card.title)}</h1>`}
    ${card.lines.map(l => `<p>${esc(resolveBindTokens(l, s, pad))}</p>`).join('')}
    <button id="story-continue">${esc(card.button ?? 'Continue')}</button>`;
  this.storyCard.classList.remove('hidden');
  const btn = this.storyCard.querySelector<HTMLButtonElement>('#story-continue');
  if (btn) {
    btn.onclick = () => { this.hideStoryCard(); onContinue(); };
    btn.focus(); // Enter/Space continue for free
  }
}

export function hideStoryCard(this: UI): void {
  this.storyCard.classList.add('hidden');
  this.storyCard.innerHTML = '';
}

// ------------------------------------------------------------ the Mu card
// THE MU CARD (data/mu.ts): ONE class's card, opened by a still linger at
// an awake apparition in the hub between lives. Naming front and center,
// the life-contract row when a second mode is unlocked, one Wake button.
// Confirming resolves the name exactly like the class screen (typed name
// becomes the sticky preference) and hands the pick to the shell — which
// tears the provisional Mu world down and starts the run proper.

/** THE OPENING CHOOSER's picks for a class this offer — seeded once from
 *  the account's remembered picks (meta/classkit.ts rememberKitPicks). */
function kitPicksFor(this: UI, c: ClassDef): Record<string, string> {
  return (this.pendingKitPicks[c.id] ??= { ...(this.getAccount().kitPicks[c.id] ?? {}) });
}

/** THE OPENING CHOOSER (meta/classkit.ts kitChoicesFor): the class's
 *  starting bar as chips — one chip per seat, always the CHOSEN opening.
 *  A seat whose MASTERY alternates the account owns wears a swap badge
 *  (⇄) and opens THE SWAP LIST on click (openKitPopover — every option
 *  for that seat, the current one marked; her Risk-of-Rain read: one
 *  symbol, one list, no inline clutter, any number of alternatives);
 *  owned Master grants read as ✦ chips beside them. A class with no rung
 *  owned renders exactly its base-bar chips: the chooser is silent until
 *  there is a choice. Every chip keeps the cskill tooltip. */
function kitRowHtml(this: UI, c: ClassDef): string {
  const { slots, grants } = kitChoicesFor(this.getAccount(), c);
  const picks = kitPicksFor.call(this, c);
  const chip = (sid: string, swap?: { base: string }, grant = false): string => {
    const d = SKILLS[sid];
    if (!d) return '';
    const rung = kitRungOf(c, sid);
    return `<span class="kit-chip${grant ? ' grant' : ''}${swap ? ' swap' : ''}" data-tip="cskill" data-skill-id="${sid}"
      ${swap ? `data-kit-slot="${swap.base}"` : ''}
      style="border-color:${d.color};color:${d.color}">${d.name}${rung ? `<small> · ${rung.label}</small>` : ''}${swap ? '<b class="kit-badge">⇄</b>' : ''}</span>`;
  };
  const rows = slots.map(s => {
    const want = picks[s.base];
    const picked = want && s.options.includes(want) ? want : s.base;
    return chip(picked, s.options.length > 1 ? { base: s.base } : undefined);
  });
  const gifts = grants.map(g => chip(g.skill, undefined, true));
  const html = [...rows, ...gifts].join('');
  return html ? `<div class="kit-row">${html}</div>` : '';
}

/** Wire a card's swappable chips: a click opens the seat's swap list
 *  (never bubbling into the card's own pick); a pick in the list
 *  re-renders through `rerender`. */
function bindKitChips(this: UI, root: HTMLElement, c: ClassDef, rerender: () => void): void {
  root.querySelectorAll<HTMLElement>('[data-kit-slot]').forEach(el => {
    el.addEventListener('click', e => {
      e.stopPropagation();
      openKitPopover.call(this, el, c, el.dataset.kitSlot!, rerender);
    });
  });
}

function openKitPopover(this: UI, anchor: HTMLElement, c: ClassDef, base: string, rerender: () => void): void {
  this.closeKitPopover();
  const slot = kitChoicesFor(this.getAccount(), c).slots.find(s => s.base === base);
  if (!slot || slot.options.length < 2) return;
  hideTooltip(); // The opening chip yields its card to the hovered picker row.
  const picks = kitPicksFor.call(this, c);
  const want = picks[base];
  const picked = want && slot.options.includes(want) ? want : base;
  const baseDef = SKILLS[base];
  const pop = document.createElement('div');
  pop.className = 'kit-pop';
  pop.innerHTML = `<div class="kit-head">Opening · ${esc(baseDef?.name ?? base)}'s seat</div>`
    + slot.options.map(sid => {
      const d = SKILLS[sid];
      if (!d) return '';
      const rung = kitRungOf(c, sid);
      const on = sid === picked;
      return `<div class="kit-opt${on ? ' on' : ''}" data-kit-pick="${sid}" data-tip="cskill" data-skill-id="${sid}">
        <span style="color:${d.color}">${d.name}</span>
        <small>${rung ? esc(rung.label) : 'base'}${on ? ' · chosen' : ''}</small></div>`;
    }).join('');
  document.body.appendChild(pop);
  // Seat it under the chip, kept on screen via live bounding rects.
  const r = anchor.getBoundingClientRect();
  const pr = pop.getBoundingClientRect();
  const pw = pr.width, ph = pr.height;
  const x = Math.max(6, Math.min(window.innerWidth - pw - 6, r.left));
  const y = r.bottom + 4 + ph > window.innerHeight - 6 ? Math.max(6, r.top - ph - 4) : r.bottom + 4;
  pop.style.left = `${Math.round(x)}px`;
  pop.style.top = `${Math.round(y)}px`;
  bindTooltips(pop, (el) => el.dataset.tip === 'cskill' ? this.classSkillTooltip(el.dataset.skillId!) : null,
    { placement: 'besidePicker' });
  pop.querySelectorAll<HTMLElement>('[data-kit-pick]').forEach(row => {
    row.addEventListener('click', e => {
      e.stopPropagation();
      picks[base] = row.dataset.kitPick!;
      this.closeKitPopover();
      rerender();
    });
  });
  const onDown = (e: MouseEvent): void => { if (!pop.contains(e.target as Node)) this.closeKitPopover(); };
  const onKey = (e: KeyboardEvent): void => { if (e.key === 'Escape') { e.stopPropagation(); this.closeKitPopover(); } };
  const onScroll = (e: Event): void => {
    const t = e.target;
    if (t === pop || (t instanceof Node && pop.contains(t)) || t === document.getElementById('tooltip')) return;
    if (t instanceof Element && t.contains(anchor)) this.closeKitPopover();
  };
  // Deferred so the opening click itself never counts as "outside".
  window.setTimeout(() => {
    if (this.kitPop?.el !== pop) return;
    document.addEventListener('mousedown', onDown, true);
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('scroll', onScroll, true);
  }, 0);
  this.kitPop = {
    el: pop,
    off: () => {
      document.removeEventListener('mousedown', onDown, true);
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('scroll', onScroll, true);
    },
  };
}

export function closeKitPopover(this: UI): void {
  if (!this.kitPop) return;
  this.kitPop.off();
  this.kitPop.el.remove();
  this.kitPop = null;
  hideTooltip();
}

/** THE MU CARD's door (main.ts polls the class request beside it): one
 *  vessel's card. `offered` = THE OFFERED CONTRACT the waking rolled onto
 *  this vessel (engine/scenes.ts muOfferOf — the mode id whose marker
 *  status the body wears), null for an ordinary mortal waking. A fresh
 *  open PRE-SWEARS the offered contract; re-renders (a mode click, a kit
 *  chip) go through renderMuClassCard and keep the player's standing pick. */
export function showMuClassCard(this: UI, classId: string, onPick: (def: ClassDef, modeId?: string, name?: string, kitPicks?: Record<string, string>) => void,
    offered: string | null = null): void {
  if (!isClassUnlocked(this.getAccount(), classId)) return;
  this.muOffer = offered;
  if (offered) this.pendingModeId = offered;
  renderMuClassCard.call(this, classId, onPick);
}

function renderMuClassCard(this: UI, classId: string, onPick: (def: ClassDef, modeId?: string, name?: string, kitPicks?: Record<string, string>) => void): void {
  const def = CLASSES.find(c => c.id === classId);
  if (!def) return;
  const acc = this.getAccount();
  this.muCardOpen = true;
  this.closeKitPopover(); // a re-render seats fresh chips; a stale list must not float
  // THE OPENING CHOOSER: the chosen opening per seat, a swap badge where
  // the account owns alternates (meta/classkit.ts) — the card's one new choice.
  const chips = kitRowHtml.call(this, def);
  // The life-contract row (meta/modes.ts) through THE ONE PREDICATE
  // (modesSwearableFrom): what THIS vessel may be sworn into given what
  // the waking offered it — an `only` contract lists solely on the vessel
  // carrying its offer (the deliberation law: met, never picked), a
  // no-release offer is the whole row. Rendered only once two contracts
  // stand; the same full-roster refusal as ever.
  const modes = modesSwearableFrom(acc, this.muOffer);
  if (!modes.some(md => md.id === this.pendingModeId)) {
    this.pendingModeId = modes.some(md => md.id === DEFAULT_MODE_ID)
      ? DEFAULT_MODE_ID : (modes[0]?.id ?? DEFAULT_MODE_ID);
  }
  const picked = modeById(this.pendingModeId);
  // THE OFFERED CONTRACT's header (MU_CFG.offer): the contract NAMED where
  // the vessel's ember already showed it — lit in the marker status's own
  // ink while the offer stands selected, dimmed to its declined line once
  // stepped back to a mortal waking; the card's chrome wears the same ink.
  const offerMode = this.muOffer ? modeById(this.muOffer) : null;
  const sworn = !!offerMode && this.pendingModeId === offerMode.id;
  const offerCol = offerMode ? (STATUS_DEFS[offerMode.muOffer?.status ?? '']?.color ?? offerMode.color) : '';
  const fillMode = (s: string): string => s.replace('{mode}', (sworn ? offerMode! : picked).name);
  const offerHead = offerMode
    ? `<div id="mu-offer" style="margin-bottom:8px">
        <div style="font-size:12px;letter-spacing:3px;font-weight:bold;color:${sworn ? offerCol : 'var(--text-dim)'};${sworn ? `text-shadow:0 0 12px ${offerCol}99;` : ''}">${esc(fillMode(sworn ? MU_CFG.offer.sworn : MU_CFG.offer.declined))}</div>
        ${sworn ? `<div style="font-size:10px;color:var(--text-dim);margin-top:2px">${esc(MU_CFG.offer.swornSub)}</div>` : ''}
      </div>`
    : '';
  this.muCard.style.borderColor = sworn ? offerCol : '';
  this.muCard.style.boxShadow = sworn ? `0 0 32px ${offerCol}55` : '';
  const pickedFull = picked.save === 'roster'
    && rosterOf(acc, picked.id).length >= rosterCapacity(acc, picked);
  const modeRow = modes.length > 1
    ? `<div id="mu-mode-row" style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin:8px 0 2px 0">
        ${modes.map(md => {
  const roster = md.save === 'roster';
  const cap = roster ? rosterCapacity(acc, md) : 0;
  const used = roster ? rosterOf(acc, md.id).length : 0;
  const full = roster && used >= cap;
  const sel = this.pendingModeId === md.id;
  return `<div class="mode-card" data-mode="${md.id}" data-full="${full}"
    style="flex:0 1 220px;text-align:left;cursor:var(--cursor-point, pointer);padding:6px 9px;
      border-radius:8px;background:rgba(255,255,255,0.02);border:1px solid ${sel ? md.color : 'var(--panel-border)'};
      ${sel ? `box-shadow:0 0 10px ${md.color}44;` : ''}${full ? 'opacity:.45;' : ''}">
    <div style="font-weight:bold;font-size:11px;color:${md.color}">${sel ? '◈ ' : ''}${md.name}
      ${roster ? `<span style="float:right;font-size:9px;color:var(--text-dim)">${used}/${cap}</span>` : ''}</div>
  </div>`;
}).join('')}</div>`
    : '';
  const nameValue = this.pendingCharName ?? acc.namePref ?? '';
  this.muCard.innerHTML = `
    ${this.closeGlyphHtml('Step away')}
    ${offerHead}
    <div class="cname" style="color:${def.color};font-size:22px;letter-spacing:1px">${def.name}</div>
    <div class="cdesc" style="margin:6px 0 8px 0">${def.description}</div>
    ${this.startingAttributesHtml(def)}
    ${chips ? `<div style="margin-top:4px">${chips}</div>` : ''}
    ${def.innateText ? `<div class="cskills" style="margin-top:4px">Innate: ${def.innateText}</div>` : ''}
    <div id="name-row" style="display:flex;gap:6px;justify-content:center;align-items:center;margin:14px 0 4px 0">
      <span style="font-size:12px;color:var(--inv-text,var(--text))">⚜ Name</span>
      <input id="mu-char-name" type="text" maxlength="24" spellcheck="false"
        placeholder="named for its class" value="${esc(nameValue)}"
        style="width:200px;padding:5px 9px;font-size:13px;background:var(--panel-bg);color:var(--text);
          border:1px solid var(--panel-border);border-radius:8px;outline:none;text-align:center">
      <button id="mu-name-clear" title="Forget the name; characters go back to being named for their class"
        style="font-size:11px;padding:5px 10px">Nameless</button>
    </div>
    ${modeRow}
    ${pickedFull ? '<div style="font-size:10px;color:var(--gold);margin-top:4px">🔒 No free vessel for this contract — release one from the main menu, or unlock more in the Vault.</div>' : ''}
    <div class="esc-btns" style="margin-top:12px">
      <button id="mu-wake" ${pickedFull ? 'disabled' : ''}>Wake</button>
    </div>`;
  this.muCard.classList.remove('hidden');
  const nameInput = this.muCard.querySelector<HTMLInputElement>('#mu-char-name');
  nameInput?.addEventListener('input', () => { this.pendingCharName = nameInput.value; });
  this.muCard.querySelector<HTMLElement>('#mu-name-clear')?.addEventListener('click', () => {
    this.pendingCharName = '';
    if (nameInput) nameInput.value = '';
    const a = this.getAccount();
    if (a.namePref !== null) { a.namePref = null; this.saveAccount(); }
  });
  this.muCard.querySelectorAll<HTMLElement>('.mode-card').forEach(el => {
    el.addEventListener('click', () => {
      if (el.dataset.full !== 'true') this.pendingModeId = el.dataset.mode!;
      renderMuClassCard.call(this, classId, onPick); // re-render keeps the typed name + the offer
    });
  });
  // THE OPENING CHOOSER's chips re-render the card the same way.
  bindKitChips.call(this, this.muCard, def, () => renderMuClassCard.call(this, classId, onPick));
  const confirm = (): void => {
    // Belt to the disabled button: a full roster mode can't be sworn into.
    const md = modeById(this.pendingModeId);
    if (md.save === 'roster' && rosterOf(acc, md.id).length >= rosterCapacity(acc, md)) return;
    // Resolve THE NAME at the moment of waking — the class screen's law:
    // what the player sees in the field is what persists.
    const typed = (nameInput?.value ?? '').trim();
    const a = this.getAccount();
    if ((a.namePref ?? '') !== typed) {
      a.namePref = typed || null;
      this.saveAccount();
    }
    this.closeMuClassCard();
    onPick(def, this.pendingModeId, typed || undefined, kitPicksFor.call(this, def));
  };
  this.muCard.querySelector<HTMLElement>('#mu-wake')?.addEventListener('click', confirm);
  nameInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !pickedFull) confirm();
  });
  // Naming front and center: the field takes the pen the moment the card
  // opens (movement is blocked while the card is up, so keys are safe).
  nameInput?.focus();
  nameInput?.select();
}

export function closeMuClassCard(this: UI): void {
  this.closeKitPopover();
  this.muCardOpen = false;
  this.muOffer = null; // the offer belongs to the vessel; the next open re-reads it
  this.muCard.style.borderColor = '';
  this.muCard.style.boxShadow = '';
  this.muCard.classList.add('hidden');
  this.muCard.innerHTML = '';
}

// ---------------------------------------------------------- class select

/** Clear the cached class roster so the NEXT class select deals a fresh roll.
 *  Called when a run ends (death) — NOT on menu navigation. */
export function resetClassRoster(this: UI): void {
  this.classRoster = null;
  this.pendingKitPicks = {};
  this.pendingModeId = DEFAULT_MODE_ID;
  this.pendingCharName = null;   // back to the sticky account preference
}

export function showClassSelect(this: UI, onPick: (def: ClassDef, modeId?: string, name?: string, kitPicks?: Record<string, string>) => void, onBack?: () => void): void {
  // Whatever is in the name field RIGHT NOW survives every route back here
  // (mode picks, Vault detours, weight edits): the old input still exists
  // until the innerHTML rebuild below, so capture it first — belt to the
  // per-keystroke listener's suspenders.
  const liveName = this.classSelect.querySelector<HTMLInputElement>('#char-name');
  if (liveName) this.pendingCharName = liveName.value;
  this.hideAll();
  this.closeKitPopover();
  // THE WAY BACK (armed from the start menu's New Run; absent on co-op
  // rejoin offers): without it this screen was a one-way door — a player
  // who meant to resume a vessel or visit the Vault was soft-locked into
  // starting a run.
  this.classSelectBack = onBack ?? null;
  const acc = this.getAccount();
  const TEASER_COUNT = 4;
  const selectable = selectableSlotCount(acc);
  // THE POOL: the hand is dealt ONLY from account-unlocked classes (starters
  // + purchased Class bundles). Class Slots set the HAND SIZE; Class unlocks
  // deepen the pool the hand is dealt from.
  const pool = CLASSES.filter(c => isClassUnlocked(acc, c.id));
  // THE SHROUDED WALL (meta/unlocks.ts): every locked class is EARNED,
  // never bought — the rumor cards below whisper their hints (the name
  // stays the world's secret; the Vault's cards carry the objectives).
  // "If you don't know what you're looking for, find it first."
  const shrouded = shroudedClassUnlocks(acc);
  // Roguelike roll: shuffle the pool, surface the hand plus a few locked
  // TEASERS. Rolled ONCE per new-run offer + CACHED, so menu navigation
  // (Vault / Event Weights / Back) keeps the same offer; only a death
  // (resetClassRoster) deals a fresh hand — OR a mid-offer Vault purchase
  // that changes the deal inputs (a Class Slot widens the hand, a Class
  // bundle deepens the pool — and may REVEAL chained kin), which re-deals
  // so the purchase shows.
  const dealtFor = `${selectable}|${pool.map(c => c.id).join(',')}|${shrouded.length}`;
  if (this.classRoster && this.classRoster.dealtFor !== dealtFor) {
    this.classRoster = null;
  }
  if (!this.classRoster) {
    const shuffle = <T,>(arr: T[]): T[] => {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    };
    const shuffled = shuffle([...pool]);
    const picks = shuffled.slice(0, Math.min(selectable, shuffled.length));
    // Teasers: pool classes beyond the hand (more Class Slots surface
    // those — and the moot law keeps the next slot tier purchasable
    // exactly whenever such a teaser exists), each naming its remedy.
    // Leftover teaser slots deal RUMORS from the shrouded wall (hint
    // lines off the earned-but-unclaimed Vault entries — never a name).
    // At the ladder's TOP (maxSlotCount, data-derived) there is no wider
    // hand to sell, so beyond-hand pool classes stop teasing — they simply
    // wait for the next deal. Never a dead lock, even at the cap.
    const slotsRemedy = selectable < maxSlotCount();
    const teasers = (slotsRemedy
      ? shuffled.slice(picks.length).map(def => ({ def, reason: 'slots' as const })) : [])
      .slice(0, TEASER_COUNT);
    const rumors = shuffle([...shrouded])
      .slice(0, Math.max(0, TEASER_COUNT - teasers.length))
      .map(u => classRumorRead(acc, u).body);
    this.classRoster = { picks, teasers, rumors, dealtFor };
  }
  const { picks, teasers, rumors } = this.classRoster;

  // Starting-skill chips — hover for the full name + description (the bar
  // read straight from ClassDef, so a re-barred class shows its truth).
  const skillChips = (c: ClassDef): string => {
    const chips = c.bar.filter((s): s is string => !!s).map(sid => {
      const d = SKILLS[sid];
      return d ? `<span data-tip="cskill" data-skill-id="${sid}"
        style="display:inline-block;padding:1px 7px;margin:1px 3px 1px 0;border:1px solid ${d.color};
        border-radius:8px;font-size:9px;color:${d.color};cursor:var(--cursor-help, help)">${d.name}</span>` : '';
    }).join('');
    return chips ? `<div style="margin-top:3px">${chips}</div>` : '';
  };
  // A teaser card names its exact remedy: more Class Slots (hand size) or
  // the specific Class bundle in the Vault (pool depth) — never a dead lock.
  const lockNote = (t: { def: ClassDef; reason: 'slots' | 'class' }): string => {
    if (!isVaultAvailable(acc)) return '🔒 A calling for another waking.';
    if (t.reason === 'slots') return '🔒 Unlock more Class Slots in the Vault';
    const u = classUnlockFor(t.def.id);
    return u ? `🔒 Earned, never bought: its card hangs shrouded in the Vault`
      : '🔒 Unlocked in the Vault';
  };
  // Deal teasers share the Vault's progress-based prose, never raw deed hints.
  const rumorCard = (hint: string): string => `
    <div class="class-card locked" data-locked="true" style="opacity:.45">
      <div class="cname runescript" style="letter-spacing:3px">${encipher('unclaimed')}</div>
      <div class="cdesc runescript" style="font-style:italic">${esc(hint)}</div>
      <div class="class-lock">🔒 An undiscovered calling.${isVaultAvailable(acc) ? ' Visit the Vault.' : ''}</div>
    </div>`;
  // A dealt card wears THE OPENING CHOOSER (the chosen opening per seat,
  // a swap badge where alternates are owned); a teaser keeps the plain
  // base chips.
  const classCard = (c: ClassDef, note?: string): string => `
    <div class="class-card ${note ? 'locked' : ''}" data-id="${c.id}" data-locked="${!!note}"
      ${note ? 'style="opacity:.5"' : ''}>
      <div class="cname" style="color:${c.color}">${c.name}</div>
      <div class="cdesc">${c.description}</div>
      ${this.startingAttributesHtml(c)}
      ${note ? skillChips(c) : kitRowHtml.call(this, c)}
      ${c.innateText ? `<div class="cskills">Innate: ${c.innateText}</div>` : ''}
      ${note ? `<div class="class-lock">${note}</div>` : ''}
    </div>`;

  // THE LIFE-CONTRACT row (meta/modes.ts): rendered only once a second mode
  // is unlocked, dealt straight from the registry — a new mode is one data
  // entry there, zero edits here. Roster modes show their vessel occupancy
  // and grey out when full (click → the Vault, where more slots are sold).
  // THE ONE PREDICATE (modesSwearableFrom): this legacy screen offers no
  // vessel, so an `only` contract (the Immortal covenant — met in Mu,
  // never picked off a list) is structurally absent here.
  const modes = modesSwearableFrom(acc, null);
  if (!modes.some(md => md.id === this.pendingModeId)) this.pendingModeId = DEFAULT_MODE_ID;
  const modeCard = (md: (typeof modes)[number]): string => {
    const roster = md.save === 'roster';
    const cap = roster ? rosterCapacity(acc, md) : 0;
    const used = roster ? rosterOf(acc, md.id).length : 0;
    const full = roster && used >= cap;
    const sel = this.pendingModeId === md.id;
    return `
      <div class="mode-card" data-mode="${md.id}" data-full="${full}"
        style="flex:1 1 260px;max-width:420px;text-align:left;cursor:var(--cursor-point, pointer);padding:8px 10px;
          border-radius:8px;background:rgba(255,255,255,0.02);border:1px solid ${sel ? md.color : 'var(--panel-border)'};
          ${sel ? `box-shadow:0 0 10px ${md.color}44;` : ''}${full ? 'opacity:.45;' : ''}">
        <div style="font-weight:bold;color:${md.color}">${sel ? '◈ ' : ''}${md.name}
          ${roster ? `<span style="float:right;font-size:10px;color:var(--text-dim)">${used}/${cap} vessel${cap === 1 ? '' : 's'}</span>` : ''}</div>
        <div style="font-size:10px;color:var(--text-dim);margin-top:2px">${md.blurb}</div>
        ${full ? '<div style="font-size:10px;color:var(--gold);margin-top:3px">🔒 No free vessel: unlock more in the Vault, or release one from the main menu’s Immortal Vessels.</div>' : ''}
      </div>`;
  };
  const modeRow = modes.length > 1
    ? `<div id="mode-row" style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:6px 0 10px 0">
        ${modes.map(modeCard).join('')}</div>`
    : '';

  // THE NAME ROW (Naming/Nemesis): typed name > sticky account preference >
  // named-for-its-class. The world's memory follows whatever ends up chosen.
  const nameValue = this.pendingCharName ?? acc.namePref ?? '';
  this.classSelect.innerHTML = `
    ${onBack ? this.closeGlyphHtml('Back') : ''}
    <h1 class="hw-brand-heading">${hollowWakeBrand('panel')}</h1>
    <div id="name-row" style="display:flex;gap:6px;justify-content:center;align-items:center;margin:2px 0 8px 0">
      <span style="font-size:12px;color:var(--inv-text,var(--text))">⚜ Name</span>
      <input id="char-name" type="text" maxlength="24" spellcheck="false"
        placeholder="named for its class" value="${esc(nameValue)}"
        style="width:220px;padding:5px 9px;font-size:13px;background:var(--panel-bg);color:var(--text);
          border:1px solid var(--panel-border);border-radius:8px;outline:none;text-align:center">
      <button id="name-clear" title="Forget the name; characters go back to being named for their class"
        style="font-size:11px;padding:5px 10px">Nameless</button>
    </div>
    <div style="font-size:12px;color:var(--gold);margin-bottom:4px">
      Account Level ${acc.level} &nbsp;·&nbsp; ${acc.credits} ${META_CURRENCY_LABEL} &nbsp;·&nbsp;
      hand of ${picks.length} &nbsp;·&nbsp; ${pool.length} of ${CLASSES.length} classes earned${shrouded.length
        ? ` &nbsp;·&nbsp; ${shrouded.length} shrouded` : ''} &nbsp;(re-deals each new run)</div>
    <div class="subtitle">
      A random hand is dealt each run from the classes your account has earned.
      ${isVaultAvailable(acc) ? "Class Slots widen the hand; classes are EARNED through deeds — the Vault's shrouded cards carry each one's objectives — and deepen the pool;" : 'Classes are earned through deeds and deepen the pool;'} Mastery rungs open a class's
      alternate openings; every class you realize opens its Vocation.
      Classes are only starting points; the tree and every art stay open to any build.
      Pick a class to begin; tune the world mix under Event Weights first if you like.
    </div>
    ${modeRow}
    <div class="class-grid">${picks.map(c => classCard(c)).join('')}${teasers.map(t => classCard(t.def, lockNote(t))).join('')}${rumors.map(rumorCard).join('')}</div>
    <div class="acct-btns">
      <button id="event-weights-btn">⚙ Event Weights</button>
      ${isVaultAvailable(acc) ? '<button id="account-btn">Vault (Unlocks)</button>' : ''}
    </div>${onBack ? '<footer class="interface-footer"><button id="class-back" data-front-back>Back</button></footer>' : ''}`;
  this.classSelect.classList.remove('hidden');

  // THE NAME ROW handlers: keystrokes track into pendingCharName (so the
  // mode picker's re-renders keep the text); Nameless clears the text AND
  // the sticky account preference — back to class-named until typed anew.
  const nameInput = this.classSelect.querySelector<HTMLInputElement>('#char-name');
  nameInput?.addEventListener('input', () => { this.pendingCharName = nameInput.value; });
  this.classSelect.querySelector<HTMLElement>('#name-clear')?.addEventListener('click', () => {
    this.pendingCharName = '';
    if (nameInput) nameInput.value = '';
    const a = this.getAccount();
    if (a.namePref !== null) { a.namePref = null; this.saveAccount(); }
  });

  // A mode card selects the life-contract (a full roster mode routes to the
  // Vault instead — its remedy is sold there). Re-render keeps the same hand.
  this.classSelect.querySelectorAll<HTMLElement>('.mode-card').forEach(el => {
    el.addEventListener('click', () => {
      if (el.dataset.full === 'true') {
        this.showAccountScreen(() => this.showClassSelect(onPick, onBack));
        return;
      }
      this.pendingModeId = el.dataset.mode!;
      this.showClassSelect(onPick, onBack);
    });
  });
  // THE OPENING CHOOSER's chips on each dealt card: a pick re-renders the
  // screen (the hand is cached, so the deal holds) and never bubbles into
  // the card's own pick below.
  this.classSelect.querySelectorAll<HTMLElement>('.class-card[data-id]').forEach(card => {
    const c = CLASSES.find(x => x.id === card.dataset.id);
    if (c) bindKitChips.call(this, card, c, () => this.showClassSelect(onPick, onBack));
  });
  this.classSelect.querySelectorAll<HTMLElement>('.class-card').forEach(el => {
    el.addEventListener('click', () => {
      if (el.dataset.locked === 'true') {
        this.showAccountScreen(() => this.showClassSelect(onPick, onBack));
        return;
      }
      // A full roster mode can't be sworn into — the card click above routes
      // to the Vault, and the pick below re-checks as the belt to that brace.
      const md = modeById(this.pendingModeId);
      if (md.save === 'roster' && rosterOf(acc, md.id).length >= rosterCapacity(acc, md)) {
        this.showAccountScreen(() => this.showClassSelect(onPick, onBack));
        return;
      }
      // Resolve THE NAME at the moment of picking: a typed name is used and
      // becomes the sticky preference; an emptied field means nameless (the
      // preference clears — what the player sees is what persists).
      const typed = (this.classSelect.querySelector<HTMLInputElement>('#char-name')?.value ?? '').trim();
      const a = this.getAccount();
      if ((a.namePref ?? '') !== typed) {
        a.namePref = typed || null;
        this.saveAccount();
      }
      this.classSelect.classList.add('hidden');
      const picked = CLASSES.find(c => c.id === el.dataset.id!)!;
      onPick(picked, this.pendingModeId, typed || undefined, kitPicksFor.call(this, picked));
    });
  });
  this.classSelect.querySelector<HTMLElement>('#account-btn')?.addEventListener('click',
    () => this.showAccountScreen(() => this.showClassSelect(onPick, onBack)));
  this.classSelect.querySelector<HTMLElement>('#event-weights-btn')!.addEventListener('click',
    () => this.showExpeditionSetup(() => this.showClassSelect(onPick, onBack)));
  this.classSelect.querySelector<HTMLElement>('#class-back')?.addEventListener('click', () => onBack!());
}

// ------------------------------------------------------------ death screen

// What main.ts hands the death screen: the reckoning's appraisal
// (world.reckonRunEssence), the journey score, and the chronicle standing
// (null = a sealed stage's conclusion, off the board).
// Exported as a type so the host flow and this screen can never drift.

function mountSagaImpression(this: UI, impression?: import('../../data/sagaArt').SagaImpression | null): void {
  const body = this.deathScreen.querySelector<HTMLElement>('.death-content');
  if (!body || !impression) return;
  const badge = document.createElement('canvas');
  badge.className = 'saga-impression';
  badge.width = 144; badge.height = 100;
  badge.setAttribute('role', 'img');
  badge.setAttribute('aria-label', impression.title);
  badge.title = impression.title;
  const brush = badge.getContext('2d');
  if (!brush) return;
  brush.translate(badge.width / 2, badge.height / 2);
  brush.scale(2.9, 2.9);
  paintSagaDeed(brush, impression.sign, .96);
  (body.querySelector(':scope > div:first-child') ?? body).prepend(badge);
}

/** Remote players resume their existing class pick after inspecting their own fall. */
export function showGuestDeath(this: UI, recap: DeathRecap | undefined, onContinue: () => void, impression?: import('../../data/sagaArt').SagaImpression): void {
  this.hideAll();
  const next = mountDeathEpilogue(this.deathScreen, 'YOU HAVE DIED', recap ? fatalEventTitle(recap) : '',
    'Choose next character', recap ? [{ recap }] : []);
  mountSagaImpression.call(this, impression);
  this.deathScreen.classList.remove('hidden');
  next.onclick = onContinue;
}

/** The party's appraisal leads to the Reckoning and then to onDone. */
export function showDeath(this: UI, reck: RunReckoning, onDone: () => void, revealSec = 0): void {
  this.hideAll();
  const world = this.getWorld();
  const acc = this.getAccount();
  // RETIREMENT is the death flow wearing its good clothes: same appraisal,
  // same reckoning — but the character walked, and the copy says so.
  // THE FALL (the resurrection covenant) is the death flow keeping the
  // body: the vessel persists, fallen, and the copy points at the Vault.
  const retired = world.runEndReason === 'retire';
  const fell = world.runEndReason === 'fall';
  const fallFee = fell
    ? acc.roster.find(r => r.charId === world.meta.charId)?.fallen?.fee ?? null
    : null;
  const title = retired ? 'RETIRED FROM THE WAKE' : fell ? 'THE VESSEL FALLS' : 'YOU HAVE DIED';
  const hereName = world.regionDefAt(world.player.pos).name;
  const deed = retired
    ? `hangs up the blade at ${hereName}, and joins the mercenary roster (${acc.mercRoster.length} retired)`
    : `fell in ${reck.zoneName ?? hereName}`;
  const who = world.meta.name !== world.meta.classDef.name ? `${esc(world.meta.name)} — ` : '';
  const heroes = world.seats.filter(s => s === world.localSeat || s.couch);
  const recaps = world.runEndReason === 'death' || fell ? heroes.flatMap(s => {
    const recap = s.actor.woundHistory?.recap;
    return recap ? [{ recap, hero: heroes.length > 1 ? s.meta.name : undefined }] : [];
  }) : [];
  const rowHtml = (r: { id: EssenceId; count: number; worth: number; value: number }): string => {
    const e = ESSENCES[r.id];
    return `<div class="reck-row"><span style="color:${e.color}">${e.glyph} ${r.count} ${e.label}</span>
      <span class="reck-x">× ${r.worth}</span><span class="reck-v">${r.value}</span></div>`;
  };
  const rows = reck.rows.length
    ? reck.rows.map(rowHtml).join('')
    : `<div class="reck-row" style="color:var(--text-dim)">no essence carried — spent along the way, or never found</div>`;
  const multRow = reck.mult !== 1
    ? `<div class="reck-row"><span style="color:#b8a0e0">the covenant's tithe rate</span>
        <span class="reck-x">× ${reck.mult}</span><span class="reck-v">${reck.minted}</span></div>`
    : '';
  const st = reck.standing;
  const standingLine = !st ? ''
    : st.byEssence === 1 && st.of > 1
      ? `<div class="reck-standing" style="color:var(--gold)">Your richest harvest yet — first of ${st.of} remembered runs.</div>`
      : st.of > 1
        ? `<div class="reck-standing">Harvest #${st.byEssence} · Renown #${st.byRenown} — of ${st.of} remembered runs.</div>`
        : `<div class="reck-standing">The chronicle opens: this run is its first entry.</div>`;
  const impression = (fell || world.runEndReason === 'death') ? world.lastSagaFall : null;
  const next = mountDeathEpilogue(this.deathScreen, title, `
    <div>${who}Level ${world.player.level} ${world.meta.classDef.name}
      &nbsp;·&nbsp; ${deed} &nbsp;·&nbsp;
      ${world.visited.size} ${world.visited.size === 1 ? 'zone' : 'zones'} explored &nbsp;·&nbsp; ${world.kills} ${world.kills === 1 ? 'kill' : 'kills'}
      &nbsp;·&nbsp; Renown&nbsp;${reck.renown}</div>
    ${retired ? `<div style="margin-top:6px;color:#b8a0e0">Some future run will find them at an outpost, sword-arm for hire.</div>` : ''}
    ${fell ? `<div style="margin-top:6px;color:#b8a0e0">The covenant holds what death cannot keep: the vessel waits in Lastlight, fallen${
      fallFee !== null ? `, and <b>${fallFee} ${META_CURRENCY_LABEL}</b> resurrects it` : ''}.
      Pour it at the Vault's Fallen shelf — your mortal runs' harvests, invested across as many reckonings as it takes.</div>` : ''}
    <div class="reck-table">
      <div class="reck-head">THE APPRAISAL — carried essence, at the mortal exchange</div>
      ${rows}${multRow}
      <div class="reck-row reck-total"><span>${META_CURRENCY_LABEL} to assign</span>
        <span class="reck-x"></span><span class="reck-v" id="death-mint">${reck.minted}</span></div>
    </div>
    ${standingLine}
    <div style="margin-top:6px;color:var(--text-dim);font-size:12px">
      What you assign at the Reckoning is kept forever; what you leave does not cross to the next run.</div>`,
    reck.minted > 0 ? `The Reckoning — assign your ${META_CURRENCY_LABEL}` : retired || fell ? 'Onward' : 'Rise Again', recaps);
  mountSagaImpression.call(this, impression);
  this.deathScreen.classList.remove('hidden');
  // The deathPresentation's epilogue fades in over the dispersing body.
  // Lock the action through the reveal so a held attack cannot skip it.
  this.deathScreen.getAnimations().forEach(a => a.cancel());
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (revealSec > 0) {
    const actions = this.deathScreen.querySelectorAll<HTMLButtonElement>('.death-epilogue .death-actions button');
    actions.forEach(button => { button.disabled = true; });
    const reveal = this.deathScreen.animate(reducedMotion.matches ? [] : [{ opacity: 0 }, { opacity: 1 }],
      { duration: revealSec * 1000, easing: 'ease-in-out' });
    void reveal.finished.then(() => actions.forEach(button => { button.disabled = false; }), () => {});
  }

  // A short count-up on the minted total — the appraisal landing. The
  // interval self-heals: it dies the moment its span leaves the DOM.
  if (this.deathMintTimer) { window.clearInterval(this.deathMintTimer); this.deathMintTimer = 0; }
  const mintEl = this.deathScreen.querySelector<HTMLElement>('#death-mint');
  if (mintEl && reck.minted > 0 && !reducedMotion.matches) {
    const dur = 900;
    const start = performance.now();
    const timer = window.setInterval(() => {
      if (!mintEl.isConnected) {
        window.clearInterval(timer);
        if (this.deathMintTimer === timer) this.deathMintTimer = 0;
        return;
      }
      const t = Math.min(1, (performance.now() - start) / dur);
      const ease = 1 - Math.pow(1 - t, 3);
      mintEl.textContent = `${Math.round(reck.minted * ease)}`;
      if (t >= 1) {
        window.clearInterval(timer);
        if (this.deathMintTimer === timer) this.deathMintTimer = 0;
        mintEl.textContent = `${reck.minted}`;
        mintEl.animate(
          [{ textShadow: '0 0 18px var(--gold)', color: '#ffe9a8' }, { textShadow: 'none' }],
          { duration: 600 },
        );
      }
    }, 40);
    this.deathMintTimer = timer;
  }

  next.addEventListener('click', () => {
    this.deathScreen.classList.add('hidden');
    // Minted nothing → usually straight home — EXCEPT THE DEATH LESSON
    // (docs/design/bounty-first-writ.md §2, her word 2026-08-31): the
    // FIRST real death walks the player into the Vault even empty-handed,
    // so the Bounty Board's zero-cost unlock (the essence faucet) is met
    // before "died with nothing to assign" becomes the standing habit.
    // The Vault open itself stamps bounty_lesson_prompted (and shows the
    // one-visit talk), so later empty deaths go straight home again; a
    // board already owned never re-prompts.
    // (Legacy banked essence still reckons: credits > 0 arms the seal law.)
    const lessonDue = !featureEnabled(acc, FEATURE.BOUNTY_BOARD)
      && !(acc.ledger.bounty_lesson_prompted ?? 0);
    if (isVaultAvailable(acc) && (acc.credits > 0 || lessonDue)) this.showAccountScreen(onDone);
    else onDone();
  });
}

// ------------------------------------------------------------ escape menu

/** The in-run pause menu (Escape): resume, remap keys, end the run, or close.
 *  While it's open `escapeMenuOpen` is true, gameplay input is paused —
 *  and the WORLD ITSELF holds still: the 'menu:escape' timeflow surface
 *  (TIME_CFG.surfaces) freezes the sim while the menu is up. The engine's
 *  allowHold policy (wired in main.ts) refuses the hold in live co-op —
 *  a shared world is never one player's to stop. */
export function showEscapeMenu(this: UI): void {
  if (this.saveExitPending) return;
  // THE HARVEST PAUSE LAW (engine/harvest.ts): while a rite's world-freeze
  // stands the pause toggle REFUSES — a pause atop the freeze would hold
  // the sequence prompt still for free reading (the anti-memorize law).
  // One engine predicate + one engine voice; every road to the menu
  // (Escape, pad START) funnels through here.
  if (this.getWorld().harvestPauseLocked()) {
    this.getWorld().harvestPauseRefused();
    return;
  }
  this.closeCodexView();
  clearInspection();
  this.escapeMenuOpen = true;
  this.getWorld().timeflow.holdSurface('menu:escape');
  const root = this.escapeMenu;

  const showMain = (): void => {
    this.escRefresh = showMain; // returning from the Wardrobe restores the live couch census
    // A roster-saved character (an Immortal vessel) persists by design — its
    // "End Run" is Save & Main Menu (world.endRun reroutes there too). Only
    // run-saved mortals get the bank-and-permadeath forfeit.
    const rosterMode = !this.isCoopClient() && modeById(this.getWorld().meta.modeId).save === 'roster';
    // THE COUCH ROWS (data/couch.ts): exist ONLY when a couch session is
    // even possible — main.ts wired the flow, enough controllers are
    // connected, and a guest seat is free (or filled, for Leave). Solo
    // machines never see either.
    const couchSeated = this.getWorld().couchSeats().length;
    const activeSceneId = this.getWorld().scene?.def.id;
    const sceneBlocksCouch = !!activeSceneId && activeSceneId !== MU_SCENE_ID;
    const couchPossible = Boolean(this.onCouchJoin) && !this.isCoopClient() && !sceneBlocksCouch;
    const padCount = connectedPadIndices().length;
    const couchLabel = couchSeated > 0
      ? `Local Co-op: Manage Party (${1 + couchSeated}P)`
      : padCount > 0
        ? 'Local Co-op: Add Players'
        : 'Local Co-op: Setup / Add Players';
    const couchRow = couchPossible ? `<button id="esc-couch">${couchLabel}</button>` : '';
    const couchLeaveRow = this.onCouchLeave && couchSeated > 0
      ? `<button id="esc-couch-leave">Local Co-op: ${couchSeated > 1 ? 'All Guests Leave' : 'Guest Leaves'}</button>` : '';
    // THE TWO DOORS, told apart at a glance and on hover: End Run FORFEITS
    // (essence to the Reckoning, character lost); Save & Exit leaves the
    // game with the run saved exactly as it stands (the quit flush's
    // exact-resume promise). A co-op client owns no save — its exit is a
    // plain Exit Game.
    // A SCENE is not a run (engine/scenes.ts): while one plays — the
    // tutorial, or Mu between lives — there is nothing to forfeit and no
    // run save to promise. The menu door is plain and non-destructive
    // (world.endRun mid-scene reroutes to the menu), and the exit door
    // speaks only the account truth.
    const sceneLive = !this.isCoopClient() && !!this.getWorld().scene;
    const endTitle = this.isCoopClient() ? '' : sceneLive
      ? ' title="Return to the main menu (nothing here is lost — the account is already saved)"'
      : rosterMode
        ? ' title="Save the vessel and return to the main menu"'
        : ` title="Forfeit this run: carried essence is appraised into ${META_CURRENCY_LABEL} at the Reckoning, and the character is lost"`;
    const closeTitle = this.isCoopClient() || sceneLive ? ''
      : ` title="The run is saved exactly as it stands — ${rosterMode
        ? 'resume it from Immortal Vessels at the main menu' : 'Continue Run resumes it'}"`;
    root.innerHTML = `
      ${this.closeGlyphHtml('Resume (Esc)')}${hollowWakeMenuHeader('menu')}<h1>Paused</h1>
      <div class="esc-btns">
        <button id="esc-resume">Resume</button>
        ${couchRow}${couchLeaveRow}
        <button id="esc-codex">Codex</button>
        <button id="esc-keys">Options</button>
        <button id="esc-end"${endTitle}>${this.isCoopClient() ? 'Leave Co-op' : sceneLive ? 'Main Menu' : rosterMode ? 'Save & Main Menu' : 'End Run'}</button>
        <button id="esc-close"${closeTitle}>${this.isCoopClient() || sceneLive ? 'Exit Game' : 'Save & Exit'}</button>
      </div>`;
    presentInterfaceView(root, 'pause');
    root.querySelector<HTMLElement>('#esc-resume')!.addEventListener('click', () => this.hideEscapeMenu());
    root.querySelector<HTMLElement>('#esc-couch')?.addEventListener('click', () => {
      this.hideEscapeMenu();
      this.onCouchJoin!();
    });
    root.querySelector<HTMLElement>('#esc-couch-leave')?.addEventListener('click', () => {
      this.hideEscapeMenu();
      this.onCouchLeave!();
    });
    root.querySelector<HTMLElement>('#esc-codex')!.addEventListener('click', () => this.codexView(root, showMain));
    root.querySelector<HTMLElement>('#esc-keys')!.addEventListener('click', () => this.renderOptions(root, showMain));
    root.querySelector<HTMLElement>('#esc-end')!.addEventListener('click', () => {
      // CLIENT: world is a render SHELL — never run host-authoritative endRun()
      // (it would corrupt the shell with no effect). Leave the session instead.
      if (this.isCoopClient()) {
        if (window.confirm('Leave this co-op session?')) { this.hideEscapeMenu(); this.onLeaveCoop(); }
        return;
      }
      if (sceneLive || rosterMode) {
        // Non-destructive: endRun() reroutes scenes AND roster modes to the
        // main menu (mid-scene there is no run to forfeit at all).
        this.hideEscapeMenu();
        this.getWorld().endRun();
        return;
      }
      if (window.confirm(`End this run? Your carried essence is appraised into ${META_CURRENCY_LABEL} at the Reckoning; the character is lost (permadeath).`)) {
        this.hideEscapeMenu();
        this.getWorld().endRun();   // reuses the death → reckoning → permadeath flow
      }
    });
    root.querySelector<HTMLElement>('#esc-close')!.addEventListener('click', () => {
      root.innerHTML = `
        ${this.closeGlyphHtml('Resume (Esc)')}${hollowWakeMenuHeader('menu')}<h1>${this.isCoopClient() || sceneLive ? 'Exit Game' : 'Save &amp; Exit'}</h1>
        <div class="acct-head">${this.isCoopClient()
          ? 'Leave this co-op session and choose where to go.' : sceneLive
            ? 'Your account progress is kept. This scene will restart when you return.'
            : 'Save your progress and choose where to go.'}</div>
        <div class="esc-btns">
          ${SAVE_EXIT_DESTINATIONS.map(d => `<button data-save-exit="${d.id}" title="${esc(d.hint)}">${esc(d.label)}</button>`).join('')}
        </div><footer class="interface-footer"><button id="esc-back2">Back</button></footer>`;
      presentInterfaceView(root, 'save-exit');
      for (const destination of SAVE_EXIT_DESTINATIONS) {
        root.querySelector(`[data-save-exit="${destination.id}"]`)!.addEventListener('click', async () => {
          if (this.saveExitPending || !this.onSaveExit) return;
          this.saveExitPending = true;
          root.innerHTML = '<h1>Saving…</h1>';
          try { await this.onSaveExit(destination.id); }
          catch (error) {
            root.innerHTML = `<h1>Unable to Save</h1><div class="acct-head">${esc(String(error))}</div>
              <footer class="interface-footer"><button id="esc-back2">Back</button></footer>`;
            root.querySelector<HTMLElement>('#esc-back2')!.addEventListener('click', showMain);
          } finally { this.saveExitPending = false; }
        });
      }
      root.querySelector<HTMLElement>('#esc-back2')!.addEventListener('click', showMain);
    });
  };

  this.escRefresh = showMain; // the couch census watcher may re-render main
  showMain();
  root.classList.remove('hidden');
}

export function hideEscapeMenu(this: UI): void {
  if (this.saveExitPending) return;
  this.closeWardrobeView();
  this.closeCodexView();
  this.escapeMenuOpen = false;
  this.escRefresh = null;
  this.getWorld().timeflow.release('menu:escape'); // the world breathes again
  this.disarmRebind(); // Esc-dismissal can close the keybind sub-view mid-arm
  this.escapeMenu.classList.add('hidden');
}

/** Tear down any pending rebind capture listener (see `armedRebind`) — the
 *  keyboard one AND the pad one. Safe to call when none is armed. Invoked on
 *  every re-render and on any navigation away from the keybind view. */
export function disarmRebind(this: UI): void {
  if (this.armedRebind) {
    window.removeEventListener('keydown', this.armedRebind, true);
    this.armedRebind = null;
  }
  this.disarmPadCapture?.();
}

/** Title and pause share the same Options pages and return to their own menu. */
export function renderOptions(this: UI, root: HTMLElement, onBack: () => void): void {
  const sideFocus = captureSideScreenFocus(root);
  this.disarmRebind(); // drop any capture left armed by a prior render
  const scrollTop = root.querySelector<HTMLElement>('.options-body')?.scrollTop ?? 0;
  const s = this.getSettings();
  const tab = this.optionsTab;
  const pageId = esc(root.id || 'settings');
  const optionsMarkup = `
    ${root === this.escapeMenu ? hollowWakeMenuHeader() : ''}
    ${root === this.startMenu ? '<header class="options-heading"><h1>Options</h1></header>' : '<h1>Options</h1>'}
    ${optionsNavigation(tab,pageId)}
    <div class="options-body" role="tabpanel" id="${pageId}-options-page" aria-labelledby="${pageId}-tab-${tab}">
      ${OPTIONS_TABS[tab].render({settings:s,pending:this.savePortPending,note:this.savePortNote})}</div>
    <div class="interface-footer options-footer"><button type="button" data-options-wardrobe>Wardrobe</button><button id="esc-back" data-front-back>Back</button></div>`;
  if (root === this.startMenu) renderSideScreen(root, SIDE_SCREENS.options, 'entrance', optionsMarkup, sideFocus);
  else root.innerHTML = optionsMarkup;
  presentInterfaceView(root, 'options');
  labelOptionControls(root.querySelector<HTMLElement>('.options-body')!);
  if (root !== this.startMenu) {
    const focus = (sideFocus && root.querySelector<HTMLElement>(sideFocus)) || root.querySelector<HTMLElement>('[role=tab][aria-selected=true]');
    focus?.focus({preventScroll:true});
  }
  root.querySelector<HTMLElement>('.options-body')!.scrollTop = scrollTop;
  root.querySelector('[data-options-wardrobe]')!.addEventListener('click', () => {
    this.disarmRebind();
    const scroll = root.querySelector<HTMLElement>('.options-body')!.scrollTop;
    this.wardrobeView(root, () => {
      this.renderOptions(root,onBack);
      root.querySelector<HTMLElement>('.options-body')!.scrollTop = scroll;
      root.querySelector<HTMLElement>('[data-options-wardrobe]')!.focus({preventScroll:true});
    });
  });
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[data-opttab]')];
  for (const [index, button] of tabs.entries()) button.addEventListener('keydown', event => {
    const destination = { ArrowLeft:(index + tabs.length - 1) % tabs.length, ArrowRight:(index + 1) % tabs.length,
      Home:0, End:tabs.length - 1 }[event.key];
    if (destination === undefined) return;
    event.preventDefault(); event.stopPropagation();
    tabs[destination].focus(); tabs[destination].click();
  });
  // Tab strip: remember the shelf, drop any armed capture, re-render.
  root.querySelectorAll<HTMLElement>('[data-opttab]').forEach(btn => {
    btn.addEventListener('click', () => {
      this.optionsTab = btn.dataset.opttab as UI['optionsTab'];
      root.querySelector<HTMLElement>('.options-body')!.scrollTop = 0;
      this.disarmRebind();
      this.renderOptions(root, onBack);
    });
  });
  // The severity-scaled edge pulse is a real build choice (1/1-life and
  // heavy-reservation heroes live "low" on purpose) — so it's a toggle.
  root.querySelector<HTMLElement>('#opt-lowlife')?.addEventListener('click', () => {
    const s = this.getSettings();
    s.lowLifePulse = !s.lowLifePulse;
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  root.querySelector<HTMLElement>('#opt-affliction')?.addEventListener('click', () => {
    const s = this.getSettings();
    s.afflictionOverlays = s.afflictionOverlays === 'gentle' ? 'still' : s.afflictionOverlays === 'still' ? 'off' : 'gentle';
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  root.querySelector<HTMLElement>('#opt-damagenumbers')?.addEventListener('click', () => {
    const settings = this.getSettings();
    settings.floatKinds.dmg = !floatKindOn(settings.floatKinds, 'dmg');
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  root.querySelector<HTMLElement>('#opt-damagescope')?.addEventListener('click', () => {
    const settings = this.getSettings();
    const idx = DAMAGE_NUMBER_SCOPES.findIndex(m => m.id === settings.damageNumberScope);
    settings.damageNumberScope = DAMAGE_NUMBER_SCOPES[(idx + 1) % DAMAGE_NUMBER_SCOPES.length].id;
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  for (const [id, key] of [['opt-damagesum', 'summedDamageText'], ['opt-damagelabels', 'damageEffectLabels'], ['opt-supportready', 'supportReadyHint'], ['opt-castslot', 'castSlotHint'], ['opt-floatavoid', 'floatingTextAvoidance'], ['opt-rewardavoid', 'rewardLabelAvoidance'], ['opt-crowdedmeters', 'crowdedMeters'], ['opt-firststeps', 'firstStepsText'], ['opt-castvalues', 'castValues'], ['opt-ulttitles', 'ultimateTitles'], ['opt-castname', 'castNameHint'], ['opt-castmovement', 'castMovementHint']] as const) {
    root.querySelector<HTMLElement>('#' + id)?.addEventListener('click', () => {
      const settings = this.getSettings(); settings[key] = !settings[key];
      this.saveSettings(); this.renderOptions(root, onBack);
    });
  }
  root.querySelector<HTMLElement>('#opt-memoryreveal')?.addEventListener('click', () => {
    const settings = this.getSettings(); settings.memoryReveal = settings.memoryReveal === 'instant' ? 'cinematic' : 'instant';
    this.saveSettings(); this.renderOptions(root, onBack);
  });
  root.querySelector<HTMLElement>('#opt-memorypreview')?.addEventListener('click', () => {
    const settings = this.getSettings(); settings.memoryPreview = !settings.memoryPreview;
    this.saveSettings(); this.renderOptions(root, onBack);
  });
  root.querySelector<HTMLElement>('#opt-statusreadout')?.addEventListener('click', () => {
    const settings = this.getSettings();
    settings.statusReadout = settings.statusReadout === 'hover' ? 'focus' : settings.statusReadout === 'focus' ? 'corner' : settings.statusReadout === 'corner' ? 'off' : 'hover';
    this.saveSettings(); this.renderOptions(root, onBack);
  });
  // THE FALTER is deliberate fake lag (docs/render/falter.md) — a comfort
  // switch, never a graphics-quality one: OFF loses no information (the
  // pall carries the read), it only stops the simulated hitches.
  root.querySelector<HTMLElement>('#opt-falter')?.addEventListener('click', () => {
    const s = this.getSettings();
    s.statusFalter = !s.statusFalter;
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  // Movement inversion is a device-layer preference (main.ts flips the
  // assembled intent) — the widdershins hex composes over it as XOR.
  root.querySelector<HTMLElement>('#opt-invertmove')?.addEventListener('click', () => {
    const s = this.getSettings();
    s.invertMove = !s.invertMove;
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  // The unarmed floor is default-ON and found-not-taught; the OFF switch
  // exists so accidental empty-slot presses are the PLAYER's dial, not a
  // death the game chose for them (see settings.ts improvisedStrike).
  root.querySelector<HTMLElement>('#opt-improvised')?.addEventListener('click', () => {
    const s = this.getSettings();
    s.improvisedStrike = !s.improvisedStrike;
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  // Gear pickup feel: hoover it like gems, or keep it a deliberate press.
  root.querySelector<HTMLElement>('#opt-gearpickup')?.addEventListener('click', () => {
    const st = this.getSettings();
    st.gearPickup = st.gearPickup === 'key' ? 'vacuum' : 'key';
    this.saveSettings();
    this.updateHintBar();
    this.renderOptions(root, onBack);
  });
  // THE SALE PROMPT (the Memory QoL pass): the popup's "don't ask again"
  // writes this same setting — the row is where it comes back ON.
  root.querySelector<HTMLElement>('#opt-memsell')?.addEventListener('click', () => {
    const st = this.getSettings();
    st.confirmMemorySale = !st.confirmMemorySale;
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  // FORESIGHT: enemy ground-casts mark their landing during the wind-up.
  // OFF is the read-the-animation purist mode.
  root.querySelector<HTMLElement>('#opt-foresight')?.addEventListener('click', () => {
    const st = this.getSettings();
    st.castTelegraphs = !st.castTelegraphs;
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  // THE TYPEWRITER (render speech fabric): the master switch over every
  // per-kind/per-line typing dial — OFF is instant whole-line talk.
  root.querySelector<HTMLElement>('#opt-speechtyping')?.addEventListener('click', () => {
    const st = this.getSettings();
    st.speechTyping = !st.speechTyping;
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  root.querySelector<HTMLElement>('#opt-enemyrank')?.addEventListener('click', () => {
    const st = this.getSettings();
    st.enemyRankStyle = nextEnemyRankStyle(st.enemyRankStyle);
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  root.querySelector<HTMLElement>('#opt-targetfocus')?.addEventListener('click', () => {
    const st = this.getSettings();
    st.targetFocus = st.targetFocus === 'persistent' ? 'brief' : 'persistent';
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  root.querySelector<HTMLElement>('#opt-hovernames')?.addEventListener('click', () => {
    const st = this.getSettings();
    st.hoverNameplates = st.hoverNameplates === 'all' ? 'named' : 'all';
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  // RENDER SCALE: cycle AUTO → the notch ladder (render/renderScale.ts).
  // The governor applies it within a frame; the world view never moves.
  root.querySelector<HTMLElement>('#opt-renderscale')?.addEventListener('click', () => {
    const st = this.getSettings();
    const ring: (number | 'auto')[] = ['auto', ...RENDER_SCALE_CFG.notches];
    const i = ring.findIndex(v => v === st.renderScale);
    st.renderScale = ring[(i + 1) % ring.length];
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  // MAP ZONE NAMES: cycle the label-mode registry (ui/mapConfig.ts) — hover-
  // revealed (clean chart) or always-on (classic). pinLabel kinds (towns)
  // ignore the dial by design, and cards never hit-test in any mode.
  root.querySelector<HTMLElement>('#opt-maplabels')?.addEventListener('click', () => {
    const st = this.getSettings();
    const i = MAP_LABEL_MODES.findIndex(m => m.id === st.mapLabels);
    st.mapLabels = MAP_LABEL_MODES[(i + 1) % MAP_LABEL_MODES.length].id;
    this.saveSettings();
    this.refreshMap(); // live behind the menu if the map is open (no-op otherwise)
    this.renderOptions(root, onBack);
  });
  // REAWAKEN AFTER QUIT: where a relaunched save wakes (meta/worldstate.ts).
  // Player agency by default; a mode's `resume` pin outranks it at resume.
  root.querySelector<HTMLElement>('#opt-resume')?.addEventListener('click', () => {
    const st = this.getSettings();
    st.resumeSpawn = st.resumeSpawn === 'town' ? 'exact' : 'town';
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  // POISE/INSIGHT arcs: cycle the three view methodologies — smart hide
  // (change + build weight), strictly on-change, or always-on.
  root.querySelector<HTMLElement>('#opt-poolbars')?.addEventListener('click', () => {
    const st = this.getSettings();
    st.poolBars = st.poolBars === 'smart' ? 'recent' : st.poolBars === 'recent' ? 'always' : 'smart';
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  // SAVE PORTAGE (meta/portage.ts): export downloads the whole save set as
  // one envelope; import validates a picked file WHOLE (a refusal lands on
  // the note line, nothing written) then holds for the overwrite confirm —
  // apply stands the ordinary savers down, awaits every disk write, and
  // restarts into the imported state.
  const crashHistory = root.querySelector<HTMLElement>('[data-crash-history]');
  if (crashHistory) showCrashHistory(crashHistory);
  root.querySelector<HTMLElement>('#opt-exportsave')?.addEventListener('click', () => {
    void buildSaveEnvelope().then(env => {
      const name = saveEnvelopeName(env);
      const url = URL.createObjectURL(new Blob([JSON.stringify(env)], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url; a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      this.savePortNote = `Exported ${name}`;
      this.renderOptions(root, onBack);
    }).catch((e: unknown) => {
      this.savePortNote = `Export failed: ${String(e)}`;
      this.renderOptions(root, onBack);
    });
  });
  root.querySelector<HTMLElement>('#opt-importsave')?.addEventListener('click', () => {
    const picker = document.createElement('input');
    picker.type = 'file';
    picker.accept = '.json,application/json';
    picker.addEventListener('change', () => {
      const file = picker.files?.[0];
      if (!file) return;
      void file.text().then(text => {
        const verdict = planSaveImport(text);
        if (verdict.ok) { this.savePortPending = verdict.plan; this.savePortNote = null; }
        else { this.savePortPending = null; this.savePortNote = verdict.why; }
        this.renderOptions(root, onBack);
      }).catch(() => {
        this.savePortPending = null;
        this.savePortNote = 'Could not read that file.';
        this.renderOptions(root, onBack);
      });
    });
    picker.click();
  });
  root.querySelector<HTMLElement>('#opt-saveport-confirm')?.addEventListener('click', () => {
    const plan = this.savePortPending;
    if (!plan) return;
    this.savePortPending = null; // one press, one apply
    void applySaveImport(plan).then(() => window.location.reload());
  });
  root.querySelector<HTMLElement>('#opt-saveport-cancel')?.addEventListener('click', () => {
    this.savePortPending = null;
    this.savePortNote = null;
    this.renderOptions(root, onBack);
  });
  // Controller feel sliders: drag = immediate (padTuning reads Settings live
  // every frame), release = persist. Ranges live in the markup; loads re-clamp.
  const slider = (id: string, apply: (v: number) => void, label: (v: number) => string): void => {
    const el = root.querySelector<HTMLInputElement>('#opt-' + id);
    const val = root.querySelector<HTMLElement>('#val-' + id);
    if (!el || !val) return;
    el.addEventListener('input', () => {
      const v = Number(el.value);
      apply(v);
      val.textContent = label(v);
    });
    el.addEventListener('change', () => this.saveSettings());
  };
  slider('deadzone', v => { this.getSettings().pad.deadzone = v / 100; }, v => `${v}%`);
  slider('aimreach', v => { this.getSettings().pad.aimRadius = v; }, v => String(v));
  slider('padspeed', v => { this.getSettings().pad.pointerSpeed = v; }, v => String(v));
  slider('aimsens', v => { this.getSettings().pad.aimSensitivity = v / 100; }, v => `${v}%`);
  slider('aimassist', v => { this.getSettings().pad.aimAssist = v / 100; }, v => v <= 0 ? 'OFF' : `${v}%`);
  // AIM ASSIST STYLE: cycle the delivery-mode registry (core/gamepad.ts) —
  // 'cursor' steers the aim itself (no snap-back on a broken lock), 'view'
  // keeps the legacy bend-the-shot-only mechanic selectable.
  root.querySelector<HTMLElement>('#opt-assistmode')?.addEventListener('click', () => {
    const st = this.getSettings();
    const i = AIM_ASSIST_MODES.findIndex(m => m.id === st.pad.assistMode);
    st.pad.assistMode = AIM_ASSIST_MODES[(i + 1) % AIM_ASSIST_MODES.length].id;
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  // LINE-OF-SIGHT SHADE: the player's dial over the sight veil's dark
  // (Settings.veilDarkness → SightVeil.userMul — sheet, roof composites,
  // label gating and hidden-actor fades all dim through the ONE number).
  // The renderer reads Settings live, so the drag previews on the
  // battlefield behind the menu, next frame. Purely aesthetic; the
  // engine's own LoS ray never reads it.
  slider('damagesize', v => { this.getSettings().damageNumberSize = v; }, v => `${v}%`);
  slider('veildark', v => { this.getSettings().veilDarkness = v / 100; },
    v => v <= 0 ? 'LIFTED' : `${v}%`);
  // THE INFO STREAM (world/bulletins.ts): the player composes their own
  // stream — durations, anchor, channel mutes, per-kind battlefield text,
  // the pickup ledger. The renderer reads Settings live at draw, so every
  // change shows on the very next frame, menu still open; the toggle
  // records stay SPARSE (a missing id reads its registry default), so new
  // packages' channels and kinds arrive already wired.
  slider('noticesec', v => { this.getSettings().noticeSec = v / 10; }, v => `${(v / 10).toFixed(1)}s`);
  slider('pickupsec', v => { this.getSettings().pickupFeedSec = v / 10; }, v => `${(v / 10).toFixed(1)}s`);
  root.querySelector<HTMLElement>('#opt-noticeanchor')?.addEventListener('click', () => {
    const st = this.getSettings();
    const i = NOTICE_ANCHORS.findIndex(a => a.id === st.noticeAnchor);
    st.noticeAnchor = NOTICE_ANCHORS[(i + 1) % NOTICE_ANCHORS.length].id;
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  root.querySelector<HTMLElement>('#opt-pickup-symbols')?.addEventListener('click', () => {
    const st = this.getSettings();
    st.pickupSymbolsOnly = !st.pickupSymbolsOnly;
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  root.querySelector<HTMLElement>('#opt-pickupfeed')?.addEventListener('click', () => {
    const st = this.getSettings();
    st.pickupFeed = !st.pickupFeed;
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  // THE LAYOUT (ui/panelmove.ts): the movable-UI opt-in + the reset.
  // Flipping the toggle re-seats (ON) or returns (OFF) every shown panel
  // at once; the reset clears seats + locks and re-homes every root.
  root.querySelector<HTMLElement>('#opt-uimove')?.addEventListener('click', () => {
    const st = this.getSettings();
    st.layout.movable = !st.layout.movable;
    this.saveSettings();
    panelLayoutRefresh(this.layoutRoots());
    this.folioStrip.update();
    this.renderOptions(root, onBack);
  });
  root.querySelector<HTMLElement>('#opt-uireset')?.addEventListener('click', () => {
    resetPanelLayout(this.layoutRoots());
    this.folioStrip.update();
    this.renderOptions(root, onBack);
  });
  // THE MENU BAR (ui/menubar.ts): the anchor cycles the registry; the
  // dock flips. Both re-fold the bar at once (the sync's invalidate).
  root.querySelector<HTMLElement>('#opt-menuanchor')?.addEventListener('click', () => {
    const st = this.getSettings();
    const i = MENU_ANCHORS.findIndex(a => a.id === st.menuBar.anchor);
    st.menuBar.anchor = MENU_ANCHORS[(i + 1) % MENU_ANCHORS.length].id;
    this.saveSettings();
    this.menuBar.invalidate();
    this.renderOptions(root, onBack);
  });
  root.querySelector<HTMLElement>('#opt-menudock')?.addEventListener('click', () => {
    const st = this.getSettings();
    st.menuBar.dock = !st.menuBar.dock;
    this.saveSettings();
    this.menuBar.invalidate();
    this.renderOptions(root, onBack);
  });
  // THE TOWN PORTAL BUTTON (ui/portalbutton.ts): the anchor cycles the
  // registry; the button re-seats on its next sync.
  root.querySelector<HTMLElement>('#opt-portalanchor')?.addEventListener('click', () => {
    const st = this.getSettings();
    const i = PORTAL_ANCHORS.findIndex(a => a.id === st.portalButton.anchor);
    st.portalButton.anchor = PORTAL_ANCHORS[(i + 1) % PORTAL_ANCHORS.length].id;
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  root.querySelector<HTMLElement>('#opt-portalvisibility')?.addEventListener('click', () => {
    const st = this.getSettings();
    const i = PORTAL_VISIBILITY.findIndex(v => v.id === st.portalButton.visibility);
    st.portalButton.visibility = PORTAL_VISIBILITY[(i + 1) % PORTAL_VISIBILITY.length].id;
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  root.querySelectorAll<HTMLElement>('[data-notice-ch]').forEach(btn => {
    btn.addEventListener('click', () => {
      const st = this.getSettings();
      const id = btn.dataset.noticeCh!;
      st.noticeChannels[id] = !noticeChannelOn(st.noticeChannels, id);
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
  });
  root.querySelectorAll<HTMLElement>('[data-float-kind]').forEach(btn => {
    btn.addEventListener('click', () => {
      const st = this.getSettings();
      const id = btn.dataset.floatKind!;
      st.floatKinds[id] = !floatKindOn(st.floatKinds, id);
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
  });
  // UI SCALE: the accessibility dial (ui/uiScale.ts). Apply synchronously on
  // discrete step changes (`step="5"`), skipping no-op repeats, and persist on `change`.
  {
    const uiScaleEl = root.querySelector<HTMLInputElement>('#opt-uiscale');
    const uiScaleVal = root.querySelector<HTMLElement>('#val-uiscale');
    if (uiScaleEl && uiScaleVal) {
      const syncScale = (): void => {
        const v = Number(uiScaleEl.value);
        const label = `${v}%`;
        if (uiScaleVal.textContent !== label) uiScaleVal.textContent = label;
        const next = v / 100;
        if (this.getSettings().uiScale !== next) {
          this.getSettings().uiScale = next;
          applyUiScale(next);
        }
      };
      uiScaleEl.addEventListener('input', syncScale);
      uiScaleEl.addEventListener('change', () => {
        syncScale();
        this.saveSettings();
      });
    }
  }
  root.querySelector<HTMLElement>('#opt-destinationLabels')?.addEventListener('click', () => {
    const st = this.getSettings();
    st.destinationLabels = st.destinationLabels === 'always' ? 'near' : 'always';
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  root.querySelector<HTMLElement>('#opt-tooltipDetail')?.addEventListener('click', () => {
    const st = this.getSettings();
    st.tooltipDetail = st.tooltipDetail === 'full' ? 'compact' : 'full';
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  root.querySelector<HTMLElement>('#opt-inspectionAlways')?.addEventListener('click', () => {
    const st = this.getSettings();
    st.inspectionAlways = !st.inspectionAlways;
    configureInspection(st);
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  // THE ESCAPE POLICY (ui/escapeConfig.ts): cycle the registry's rows —
  // the cascade reads the mode at the press; nothing else changes.
  root.querySelector<HTMLElement>('#opt-escapecloses')?.addEventListener('click', () => {
    const st = this.getSettings();
    const i = ESCAPE_MODES.findIndex(m => m.id === st.escapeCloses);
    st.escapeCloses = ESCAPE_MODES[(i + 1) % ESCAPE_MODES.length]!.id;
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  // THE ABILITY POINT PROMPT: the chooser popup is opt-in — the shown
  // tells (the slot's bloom, the pips) carry the milestone either way.
  root.querySelector<HTMLElement>('#opt-treeprompt')?.addEventListener('click', () => {
    const st = this.getSettings();
    st.treePrompt = !st.treePrompt;
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  // CAMERA MODE: cycle the frame registry (render/camera.ts) — hero-locked
  // vs the classic zone frame. The renderer reads Settings live, so the
  // battlefield behind the menu re-frames next frame (the honest preview).
  root.querySelector<HTMLElement>('#opt-cameramode')?.addEventListener('click', () => {
    const st = this.getSettings();
    const i = CAMERA_MODES.findIndex(m => m.id === st.cameraMode);
    st.cameraMode = CAMERA_MODES[(i + 1) % CAMERA_MODES.length].id;
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  root.querySelector<HTMLElement>('#opt-skillcamera')?.addEventListener('click', () => {
    const st = this.getSettings();
    st.skillCameraSmooth = !st.skillCameraSmooth;
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  root.querySelector<HTMLElement>('#opt-swapsticks')?.addEventListener('click', () => {
    const st = this.getSettings();
    st.pad.swapSticks = !st.pad.swapSticks;
    this.saveSettings();
    this.renderOptions(root, onBack);
  });
  // Pad rebind rows: arm the pad capture (main injects the bridge) — the
  // next button press binds. MENU/START is the pad's hardwired Escape, so
  // capturing it CANCELS (mirror of the Esc rule below: you can never bind
  // your way out of pausing). Esc on the keyboard cancels too.
  root.querySelectorAll<HTMLElement>('[data-padrebind]').forEach(btn => {
    btn.addEventListener('click', () => {
      this.disarmRebind();           // one live capture at a time, either kind
      btn.textContent = 'press a button…';
      const action = btn.dataset.padrebind as PadActionId;
      const capture = (code: string): void => {
        if (action === 'inspectTooltips' && (code === PAD_CFG.pointer.confirm || code === PAD_CFG.pointer.cancel)) {
          const help = root.querySelector<HTMLElement>('[data-pad-bind-help]')!;
          help.textContent = `${padDisplay(code)} is the menu’s ${code === PAD_CFG.pointer.confirm ? 'select' : 'back'} button. Press another button to hold for inspection.`;
          this.armPadCapture?.(capture);
          return;
        }
        if (code !== PAD_CFG.escapeButton) {
          const binds = this.getSettings().padBinds;
          // SWAP-ON-CONFLICT, the keyboard map's rule — scoped to the pad
          // map (the two maps are separate universes; a key and a button
          // never collide).
          rebindAction(binds,action,code);
          this.saveSettings();
        }
        this.renderOptions(root, onBack);
      };
      this.armPadCapture?.(capture);
      const onKey = (e: KeyboardEvent): void => {
        if (e.key !== 'Escape' && e.key !== 'Delete' && e.key !== 'Backspace') return;
        e.preventDefault();
        e.stopImmediatePropagation();
        this.disarmRebind();
        if (e.key === 'Delete' || e.key === 'Backspace') {
          this.getSettings().padBinds[action] = '';
          this.saveSettings();
        }
        this.renderOptions(root, onBack);
      };
      this.armedRebind = onKey;
      window.addEventListener('keydown', onKey, true);
    });
  });
  root.querySelectorAll<HTMLElement>('[data-rebind]').forEach(btn => {
    btn.addEventListener('click', () => {
      this.disarmRebind(); // only one row can be armed at a time
      btn.textContent = 'press a key…';
      const onKey = (e: KeyboardEvent): void => {
        e.preventDefault();
        e.stopImmediatePropagation();  // keep the key out of the game's input
        this.disarmRebind();           // removes this very listener
        if (e.key !== 'Escape') {
          const binds = this.getSettings().keybinds;
          const action = btn.dataset.rebind as ActionId;
          const nk = action === 'inspectTooltips' && (e.key === 'Delete' || e.key === 'Backspace') ? '' : e.key.toLowerCase();
          // SWAP-ON-CONFLICT: one key must drive ONE action. justPressed()
          // is consumed by the first checker each frame, so a silent
          // duplicate leaves the second action unreachable (bind the char
          // sheet to B and the skill book can never open again). The action
          // that held the key inherits this row's old key instead.
          rebindAction(binds,action,nk);
          configureInspection(this.getSettings());
          this.saveSettings();
          this.updateHintBar();        // the strip mirrors whatever changed
        }
        this.renderOptions(root, onBack); // re-render the (possibly updated) labels
      };
      this.armedRebind = onKey;
      window.addEventListener('keydown', onKey, true);
    });
  });
  // Scope the Back lookup to THIS root — the hidden escape menu may also hold a
  // stale #esc-back, and getElementById would return that (document order),
  // stranding the start-menu Back button with no handler.
  root.querySelector<HTMLElement>('#esc-back')!.addEventListener('click', () => {
    this.disarmRebind();
    onBack();
  });
}

// ------------------------------------------------------------ start menu

/** Cache the resumable character save (from the async disk/local load) so the
 *  start menu can enable Continue. Null disables it. */
export function setContinueSave(this: UI, save: CharacterSave | null): void {
  this.continueSave = save;
  // Refresh only the menu PROPER (startMenuBack null): re-rendering while a
  // subscreen (Options, the Immortal roster) is up would yank the reader out.
  if (!this.startMenu.classList.contains('hidden') && this.startHandlers && !this.startMenuBack) this.renderStartMenu();
}

/** Refresh a boot/update notice without opening or leaving any screen. */
export function setStartMenuNotice(this: UI, notice: string | undefined): void {
  if (!this.startHandlers || !notice) return;
  this.startHandlers.notice = notice;
  if (!this.startMenu.classList.contains('hidden') && !this.startMenuBack) this.renderStartMenu();
}

/** The launch screen: New Run / Continue Run / Immortal Vessels / Vault /
 *  Chronicle / Options / Exit (+ Co-op). Subscreens render into the pane. */
export function showStartMenu(this: UI, onStart: (d: ClassDef, modeId?: string) => void,
    onContinue: (s?: CharacterSave | null) => void,
    onCoop?: () => void,
    onRoster?: (e: RosterEntry) => void,
    notice?: string): void {
  const entering = sideScreenContext() !== 'entrance';
  this.hideAll();
  this.startHandlers = { onStart, onContinue, onCoop, onRoster, notice };
  this.renderStartMenu();
  setFrontEntrance(entering);
  this.startMenu.classList.remove('hidden');
}

/** Child menus can hide their host before returning; retain the known
 * entrance origin instead of mistaking that transient hide for gameplay. */
function returnToStartMenu(this: UI): void {
  const h = this.startHandlers!;
  this.showStartMenu(h.onStart, h.onContinue, h.onCoop, h.onRoster);
  setFrontEntrance(false);
}

export function renderStartMenu(this: UI): void {
  const acc = this.getAccount();
  const h = this.startHandlers!;
  this.startMenuBack = null;  // the menu proper is showing — no subscreen to back out of
  // THE RESUME FACE: Continue Run says WHO it resumes on hover — the quit
  // flush's exact-resume promise, spoken at the door.
  const cont = this.continueSave;
  const className = cont ? CLASSES.find(c => c.id === cont.classId)?.name ?? 'Adventurer' : '';
  const previousFocus = this.startMenu.contains(document.activeElement) ? document.activeElement?.id : undefined;
  const vaultOpen = isVaultAvailable(acc);
  const frontBanners = vaultOpen ? buildFrontScreenBanners(acc) : undefined;
  if (frontBanners?.length && !frontBanners.some(b => b.id === this.frontBannerPreviewId)) {
    this.frontBannerPreviewId = frontBanners.find(b => b.id === acc.memoryBannerId)?.id ?? frontBanners[0].id;
  }
  replaceAbilityPanelHtml(this.startMenu, frontScreenHtml({
    firstLife: sceneDue(acc, 'prologue'),
    accountLevel: acc.level,
    lifetimeEssence: acc.lifetimeCredits,
    vessels: acc.roster.length,
    fallen: acc.roster.filter(e => e.fallen).length,
    records: acc.runRecords.length,
    vaultAvailable: vaultOpen,
    pendingEssence: vaultOpen ? acc.credits : 0,
    currency: META_CURRENCY_LABEL,
    coopAvailable: !!h.onCoop,
    notice: h.notice,
    resume: cont ? { name: cont.name || className, className, level: cont.level, mode: modeById(cont.modeId).name } : undefined,
    banners: frontBanners,
    activeBannerId: this.frontBannerPreviewId,
  }));
  this.startMenu.querySelectorAll<HTMLButtonElement>('[data-front-banner-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      this.frontBannerPreviewId = btn.dataset.frontBannerTab;
      this.renderStartMenu();
    });
  });
  this.startMenu.querySelector<HTMLButtonElement>('[data-front-banner-open]')?.addEventListener('click', e => {
    const id = (e.currentTarget as HTMLButtonElement).dataset.frontBannerOpen;
    if (id) {
      selectMemoryBanner(acc, id);
      this.saveAccount();
    }
    this.showAccountScreen(() => returnToStartMenu.call(this), vaultSeatOf('memory').id);
  });
  this.startMenu.querySelector<HTMLElement>('#sm-start')!.addEventListener('click', () => {
    this.startMenu.classList.add('hidden');
    // THE MU REROUTE: when the shell armed onBeginRun, the press walks the
    // Begin flow (virgin → the tutorial as Warrior; veteran → Mu, where the
    // class roster stands in the world). The legacy class screen remains
    // the fallback — and the co-op rejoin offers still use it directly.
    if (this.onBeginRun) { this.onBeginRun(); return; }
    // The way back is threaded in: class select reached from here can
    // always return (glyph or Back) instead of soft-locking into a run.
    this.showClassSelect(h.onStart, () => returnToStartMenu.call(this));
  });
  if (h.onCoop) this.startMenu.querySelector<HTMLElement>('#sm-coop')?.addEventListener('click', () => h.onCoop!());
  this.startMenu.querySelector<HTMLElement>('#sm-continue')!.addEventListener('click', () => {
    if (!this.continueSave) return;
    this.startMenu.classList.add('hidden'); h.onContinue(this.continueSave);
  });
  this.startMenu.querySelector<HTMLElement>('#sm-immortals')?.addEventListener('click', () => renderImmortalRoster.call(this));
  this.startMenu.querySelector<HTMLElement>('#sm-vault')?.addEventListener('click', () =>
    this.showAccountScreen(() => returnToStartMenu.call(this)));
  this.startMenu.querySelector<HTMLElement>('#sm-codex')!.addEventListener('click', () => {
    this.startMenuBack = () => { this.closeCodexView(); this.renderStartMenu(); };
    this.codexView(this.startMenu, this.startMenuBack);
  });
  this.startMenu.querySelector<HTMLElement>('#sm-chronicle')!.addEventListener('click', () =>
    this.showChronicle(() => returnToStartMenu.call(this)));
  this.startMenu.querySelector<HTMLElement>('#sm-keys')!.addEventListener('click', () => {
    // Mark Options as a subscreen so background roster updates cannot
    // replace it. Returning also disarms any pending rebind capture.
    this.startMenuBack = () => {
      this.disarmRebind();
      returnToStartMenu.call(this);
    };
    this.renderOptions(this.startMenu, () => returnToStartMenu.call(this));
  });
  this.startMenu.querySelector<HTMLElement>('#sm-exit')!.addEventListener('click', () => { void this.exitGame(); });
  this.onStartMenuRender?.();
  bindFrontScreen(this.startMenu, previousFocus);
}

/** Explicit exits wait for the existing disk writers before stopping the
 * desktop's loopback server. Browser storage remains the static-host fallback. */
export async function exitGame(this: UI): Promise<void> {
  this.startMenuBack = () => {}; // keep background refreshes/back presses off the saving view
  this.startMenu.innerHTML = '<h1>Saving…</h1>';
  await flushPendingDiskSaves();
  renderExitScreen.call(this);
  try { requestAppExit(); } catch { /* keep the browser/manual-close fallback */ }
}

/** THE VISIBLE DOOR's browser fallback (Exit Game with window.close()
 *  refused): everything is already saved at the menu, so say so and let the
 *  player close the window by hand — or step Back. The desktop shell closes
 *  before this ever shows. */
function renderExitScreen(this: UI): void {
  this.startMenuBack = () => this.renderStartMenu();
  this.startMenu.innerHTML = `
    ${this.closeGlyphHtml('Back')}
    <h1>SAFE TO CLOSE</h1>
    <div class="acct-head">Your account is saved — close this window or tab to exit.</div>
    <footer class="interface-footer"><button id="sm-exit-back" data-front-back>Back</button></footer>`;
  this.startMenu.querySelector<HTMLElement>('#sm-exit-back')!.addEventListener('click', () => this.renderStartMenu());
}

/** THE IMMORTAL ROSTER PANE: account-owned characters (Immortal vessels),
 *  listed straight from the index cards — no slot file is read until one is
 *  chosen. Each vessel is ONE tile: the whole face resumes, and its corner
 *  ✕ (the in-game panels' close-glyph language) is the deliberate release —
 *  confirmed, durable wipe. sideScreenConfig supplies the frame; cards adapt to
 *  viewport/UI scale while its Back and Vault controls remain anchored. */
function renderImmortalRoster(this: UI, notice?: string): void {
  const sideFocus = captureSideScreenFocus(this.startMenu);
  const rosterScroll = this.startMenu.querySelector<HTMLElement>('.roster-body')?.scrollTop ?? 0;
  const acc = this.getAccount();
  const h = this.startHandlers!;
  this.startMenuBack = () => this.renderStartMenu();  // the pane's ✕ glyph = Back
  const tiles = acc.roster.map(e => {
    const mode = modeById(e.modeId);
    // THE FALLEN LOCK (the resurrection covenant): a fallen vessel's tile
    // stays listed — dimmed, badged FALLEN, its fee printed — but leads to
    // the Vault's words instead of a run until the resurrection is paid.
    const fallen = !!e.fallen;
    const badge = fallen ? 'FALLEN' : stageOf(e.modeId, e.stage).badge ?? mode.name.toUpperCase();
    const bColor = fallen ? '#e85050' : mode.color;
    return `
      <div class="sm-roster-tile${fallen ? ' fallen' : ''}">
        <button class="sm-roster-go" id="sm-roster-go-${esc(e.charId)}" data-cid="${esc(e.charId)}"
          ${fallen ? `title="Fallen — resurrect in the Vault (${e.fallen!.fee} ${META_CURRENCY_LABEL}, invested across runs)"` : ''}>
          <span class="sm-roster-name">⟢ ${esc(e.name)}</span>
          <span class="sm-roster-sub">${esc(CLASSES.find(c => c.id === e.classId)?.name ?? e.classId)} · Level ${e.level}
            <span style="font-size:10px;color:${bColor};border:1px solid ${bColor};
              border-radius:6px;padding:0 5px;margin-left:4px">${badge}</span></span>${fallen
            ? `<span class="sm-roster-fee">☠ ${e.fallen!.fee} ${META_CURRENCY_LABEL} to resurrect</span>` : ''}
        </button>
        <button class="sm-roster-del" id="sm-roster-del-${esc(e.charId)}" data-cid="${esc(e.charId)}"
          aria-label="Release ${esc(e.name)}" title="Release this vessel: the character is permanently discarded">✕</button>
      </div>`;
  }).join('');
  const fallenN = acc.roster.filter(e => e.fallen).length;
  const markup = `
    <div class="roster-head">
      ${this.closeGlyphHtml('Back')}
      <h1>Immortal Vessels</h1>
      <div class="acct-head">${acc.roster.length} vessel${acc.roster.length === 1 ? '' : 's'} sworn
        — resume one, or release it from its corner ✕.</div>
      ${notice ? `<div class="acct-head roster-notice" role="status">${notice}</div>` : ''}
    </div>
    <div class="roster-body"><div class="sm-roster">${tiles}</div></div>
    <div class="roster-foot">
      ${fallenN && isVaultAvailable(acc) ? '<button id="sm-imm-vault">Vault — the Fallen shelf</button>' : ''}
      <button id="sm-imm-back" data-front-back>Back</button>
    </div>`;
  renderSideScreen(this.startMenu, SIDE_SCREENS.immortals, 'entrance', markup, sideFocus);
  this.startMenu.querySelector<HTMLElement>('.roster-body')!.scrollTop = rosterScroll;
  this.startMenu.querySelectorAll<HTMLElement>('.sm-roster-go').forEach(btn => {
    btn.addEventListener('click', () => {
      const entry = this.getAccount().roster.find(r => r.charId === btn.dataset.cid);
      if (!entry || !h.onRoster) return;
      // A fallen vessel never launches: the roster pane re-renders with
      // the covenant's words (main.ts's resume path is the belt behind this).
      if (entry.fallen) {
        // esc(): the vessel name is player-typed and the notice lands in innerHTML.
        renderImmortalRoster.call(this, `${esc(entry.name)} lies fallen — resurrect them in the Vault (${entry.fallen.fee} ${META_CURRENCY_LABEL}).`);
        return;
      }
      this.startMenu.classList.add('hidden');
      h.onRoster(entry);
    });
  });
  this.startMenu.querySelectorAll<HTMLElement>('.sm-roster-del').forEach(btn => {
    btn.addEventListener('click', () => {
      const roster = this.getAccount().roster;
      const i = roster.findIndex(r => r.charId === btn.dataset.cid);
      if (i < 0) return;
      const e = roster[i];
      if (!window.confirm(`Release ${e.name} (Level ${e.level})? The vessel and everything it carries are permanently discarded.`)) return;
      roster.splice(i, 1);
      // A released fallen vessel takes its half-poured resurrection with
      // it — the invested essence was that vessel's and dies with it.
      delete this.getAccount().invested[resurrectUnlockId(e.charId)];
      wipeRosterSlot(e.slot);  // durable — the slot must not resurrect on next boot
      this.saveAccount();
      // The last release empties the shelf — fall back to the menu proper.
      if (this.getAccount().roster.length) renderImmortalRoster.call(this);
      else this.renderStartMenu();
    });
  });
  // The covenant's road, one press away while any vessel lies fallen; the
  // Vault returns THROUGH the menu proper back to this pane.
  this.startMenu.querySelector<HTMLElement>('#sm-imm-vault')?.addEventListener('click', () =>
    this.showAccountScreen(() => {
      returnToStartMenu.call(this);
      if (this.getAccount().roster.length) renderImmortalRoster.call(this);
    }, 'fallen'));
  this.startMenu.querySelector<HTMLElement>('#sm-imm-back')!.addEventListener('click', () => this.renderStartMenu());
}

// ------------------------------------------------------- expedition setup

/** The per-run config screen (between class select and the run starting).
 *  Tune each unlocked package's start level + relative frequency; the choices
 *  are written to account.packageDefaults and become the run-LOCKED manifest.
 *  Sliders are editable only for packages whose config has been purchased. */
/** Optional weight editor (opened from class select via "Event Weights").
 *  Saving persists to account.packageDefaults — which the next run's manifest
 *  is built from — so a player who never opens this just keeps last run's mix. */
export function showExpeditionSetup(this: UI, onDone: () => void): void {
  this.hideAll();
  const acc = this.getAccount();
  // Only packages whose configuration the player has UNLOCKED (bought) are
  // shown here — a package you haven't discovered/unlocked runs at its default
  // (level-gated) and isn't tunable until it surfaces in the Vault. (alwaysOn
  // substrate packages are never "configured", so they're naturally excluded.)
  const pkgs = PACKAGES.filter(p => isConfigured(acc, p.id));
  const clampN = (v: number, lo: number, hi: number): number => v < lo ? lo : v > hi ? hi : v;
  // Local editable copy, seeded from saved prefs or package defaults, CLAMPED
  // into each slider's current (tier-widened) range.
  const cfg: Record<string, { enabled: boolean; weight: number; startLevel: number }> = {};
  for (const p of pkgs) {
    const pref = acc.packageDefaults[p.id];
    const wB = bound(p, 'weight', acc), sB = bound(p, 'startLevel', acc);
    cfg[p.id] = {
      // ONE rule with buildManifest (defaultEnabledFor): a purchased opt-in
      // package (The Pit) seeds ON — otherwise saving this screen untouched
      // would persist enabled:false and silently undo the purchase.
      enabled: pref ? pref.enabled : defaultEnabledFor(p, acc),
      weight: clampN(pref?.weight ?? p.defaultWeight, wB.min, wB.max),
      startLevel: clampN(pref?.startLevel ?? p.defaultStartLevel, sB.min, sB.max),
    };
  }

  // META-META: the global event-frequency crank (level-100 unlock). TWO knobs:
  // TEMPO drives RATE + CONCURRENCY together (one knob for how often and how
  // many — the "festival" regime the player chose); SEVERITY is its own axis
  // (how hard each live event runs — the overlays' severityMul). Run-locked
  // into the manifest on the next run, exactly like the package mix.
  const tempoOwned = featureEnabled(acc, FEATURE.GLOBAL_FREQUENCY);
  let tempo = clampN(acc.frequencyProfile?.rate ?? 1, 0.25, 3);
  let severity = clampN(acc.frequencyProfile?.severity ?? 1, 0.25, 3);
  const tempoHtml = (): string => {
    if (!tempoOwned) return '';
    return `<div class="exped-tempo">
      <div class="mix-label">World Tempo — global event frequency
        <span style="color:var(--text-dim);font-weight:normal">· how OFTEN events fire and how MANY run at once, world-wide</span></div>
      <div class="slider-row"><span>Tempo</span>
        <input type="range" min="0.25" max="3" step="0.25" value="${tempo}" id="exped-tempo">
        <span class="sv" id="exped-tempo-v">${Math.round(tempo * 100)}%</span></div>
      <div class="mix-label" style="margin-top:10px">World Severity
        <span style="color:var(--text-dim);font-weight:normal">· how HARD each live event runs: invasion strength, meteor rate, how fast fronts and plagues spread, how long breaches stay open</span></div>
      <div class="slider-row"><span>Severity</span>
        <input type="range" min="0.25" max="3" step="0.25" value="${severity}" id="exped-severity">
        <span class="sv" id="exped-severity-v">${Math.round(severity * 100)}%</span></div>
    </div>`;
  };

  const mixHtml = (): string => {
    // pressureless packages (The Pit) hold no share of the world mix.
    const active = pkgs.filter(p => !p.alwaysOn && !p.pressureless && cfg[p.id].enabled && cfg[p.id].startLevel <= 100);
    if (!active.length) return `<div class="mix-empty">No packages enabled: a calm world.</div>`;
    const total = active.reduce((s, p) => s + Math.max(0, cfg[p.id].weight), 0) || 1;
    return active.map(p => {
      const pct = Math.round(100 * Math.max(0, cfg[p.id].weight) / total);
      const col = p.color ?? PKG_FALLBACK_COLOR;
      return `<div class="mix-seg" style="flex:${Math.max(0.02, cfg[p.id].weight)};background:${col}" title="${p.label} ${pct}%">${pct >= 12 ? `${p.label} ${pct}%` : ''}</div>`;
    }).join('');
  };

  const card = (p: ContentPackage): string => {
    const c = cfg[p.id];
    if (p.alwaysOn) {
      return `<div class="exped-card"><div class="exped-name">${p.label}</div>
        <div class="exped-blurb">${p.blurb}</div>
        <div class="exped-always">● Always active</div></div>`;
    }
    const editable = isConfigured(acc, p.id);
    const dis = editable ? '' : 'disabled';
    // A PLACE, not an event (pressureless — The Pit): just the on/off, no
    // frequency or start-level to tune, no seat in the mix bar.
    if (p.pressureless) {
      return `
      <div class="exped-card ${c.enabled ? '' : 'exped-off'}" data-card="${p.id}">
        <label class="exped-head"><input type="checkbox" data-en="${p.id}" ${c.enabled ? 'checked' : ''} ${dis}>
          <span class="exped-name" style="color:${p.color ?? 'var(--gold)'}">${p.label}</span></label>
        <div class="exped-blurb">${p.blurb}</div>
        <div class="exped-always">● A place, not an event: no frequency to tune</div>
      </div>`;
    }
    // Slider ranges WIDEN with owned investment tiers (Investigation/Exploration).
    const wB = bound(p, 'weight', acc), sB = bound(p, 'startLevel', acc);
    const sStep = p.modifiers.find(m => m.kind === 'startLevel')?.step ?? 1;
    const wStep = p.modifiers.find(m => m.kind === 'weight')?.step ?? 5;
    const cw = clampN(c.weight, wB.min, wB.max), cs = clampN(c.startLevel, sB.min, sB.max);
    const startTxt = cs >= 101 ? 'OFF' : `Lv ${cs}`;
    const startFixed = sB.min >= sB.max; // locked (no tier widened it yet)
    return `
      <div class="exped-card ${c.enabled ? '' : 'exped-off'}" data-card="${p.id}">
        <label class="exped-head"><input type="checkbox" data-en="${p.id}" ${c.enabled ? 'checked' : ''} ${dis}>
          <span class="exped-name" style="color:${p.color ?? 'var(--gold)'}">${p.label}</span></label>
        <div class="exped-blurb">${p.blurb}</div>
        ${editable ? '' : `<div class="exped-lock">🔒 ${isVaultAvailable(acc) ? 'Buy this package in the Vault to tune it' : 'This configuration is not available yet'}</div>`}
        <div class="slider-row"><span>Begins</span><input type="range" min="${sB.min}" max="${sB.max}" step="${sStep}" value="${cs}" data-start="${p.id}" ${dis || startFixed ? 'disabled' : ''}><span class="sv" data-sv-start="${p.id}">${startTxt}</span></div>
        <div class="slider-row"><span>Frequency</span><input type="range" min="${wB.min}" max="${wB.max}" step="${wStep}" value="${cw}" data-weight="${p.id}" ${dis}><span class="sv" data-sv-weight="${p.id}">${cw}</span></div>
      </div>`;
  };

  const redrawMix = (): void => {
    const m = this.expeditionSetup.querySelector<HTMLElement>('#exped-mix');
    if (m) m.innerHTML = mixHtml();
  };

  const body = tempoHtml() + (pkgs.length === 0
    ? `<div class="mix-empty" style="padding:22px;line-height:1.7">
         No world packages unlocked yet. <b>Discover them in play</b>: e.g. reach <b>level 10</b> to find
         <b>Breaches</b>, slay a <b>Crowned</b> champion to command <b>Warbands</b>, or fell a <b>warlord</b>
         for <b>Demon Invasions</b>. ${isVaultAvailable(acc) ? 'Then unlock their configuration in the <b>Vault</b>,' : 'As their configurations become available,'} they'll appear
         here to tune. Until then the world runs on its sensible defaults.
       </div>`
    : `<div class="mix-label">World mix — relative frequency of your unlocked packages</div>
       <div class="mix-bar" id="exped-mix">${mixHtml()}</div>
       <div class="exped-grid">${pkgs.map(card).join('')}</div>`);
  this.expeditionSetup.innerHTML = `
    <h1>Event Weights</h1>
    <div class="acct-head">Tune the relative frequency of the world packages you've unlocked. These persist as your default for future runs; the next run you begin locks them in.</div>
    ${body}
    <div class="acct-btns"><button id="exped-cancel" data-front-back>Cancel</button>${(pkgs.length || tempoOwned) ? '<button id="exped-save">Save Weights</button>' : ''}</div>`;

  this.expeditionSetup.querySelectorAll<HTMLInputElement>('[data-en]').forEach(el => {
    el.addEventListener('change', () => {
      cfg[el.dataset.en!].enabled = el.checked;
      this.expeditionSetup.querySelector(`[data-card="${el.dataset.en}"]`)?.classList.toggle('exped-off', !el.checked);
      redrawMix();
    });
  });
  this.expeditionSetup.querySelectorAll<HTMLInputElement>('[data-start]').forEach(el => {
    el.addEventListener('input', () => {
      const id = el.dataset.start!;
      cfg[id].startLevel = +el.value;
      const sv = this.expeditionSetup.querySelector(`[data-sv-start="${id}"]`);
      if (sv) sv.textContent = cfg[id].startLevel >= 101 ? 'OFF' : `Lv ${cfg[id].startLevel}`;
      redrawMix();
    });
  });
  this.expeditionSetup.querySelectorAll<HTMLInputElement>('[data-weight]').forEach(el => {
    el.addEventListener('input', () => {
      const id = el.dataset.weight!;
      cfg[id].weight = +el.value;
      const sv = this.expeditionSetup.querySelector(`[data-sv-weight="${id}"]`);
      if (sv) sv.textContent = String(cfg[id].weight);
      redrawMix();
    });
  });
  const tEl = this.expeditionSetup.querySelector<HTMLInputElement>('#exped-tempo');
  tEl?.addEventListener('input', () => {
    tempo = +tEl.value;
    const v = this.expeditionSetup.querySelector<HTMLElement>('#exped-tempo-v');
    if (v) v.textContent = `${Math.round(tempo * 100)}%`;
  });
  const sevEl = this.expeditionSetup.querySelector<HTMLInputElement>('#exped-severity');
  sevEl?.addEventListener('input', () => {
    severity = +sevEl.value;
    const v = this.expeditionSetup.querySelector<HTMLElement>('#exped-severity-v');
    if (v) v.textContent = `${Math.round(severity * 100)}%`;
  });
  this.expeditionSetup.querySelector<HTMLElement>('#exped-cancel')!.addEventListener('click', () => {
    this.expeditionSetup.classList.add('hidden'); onDone();
  });
  // Save only exists when there's something unlocked to tune (packages or tempo).
  this.expeditionSetup.querySelector<HTMLElement>('#exped-save')?.addEventListener('click', () => {
    // Persist the choices as the player's default (the next run's manifest is
    // built from these). The run that begins then freezes them in (run-lock).
    for (const p of pkgs) acc.packageDefaults[p.id] = { ...cfg[p.id] };
    // The Tempo knob drives rate + concurrency together; severity is the
    // player's own second knob, written exactly as set (clampFrequency at
    // load + manifest build stays the one bounds law).
    if (tempoOwned) {
      acc.frequencyProfile = { rate: tempo, concurrency: tempo, severity };
    }
    this.saveAccount();
    this.expeditionSetup.classList.add('hidden');
    onDone();
  });

  this.expeditionSetup.classList.remove('hidden');
}
