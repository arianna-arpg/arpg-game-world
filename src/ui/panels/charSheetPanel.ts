import { decorateInventoryPanel } from '../interfaceStyle';
import { ATTRIBUTES, ATTRIBUTE_IDS, STAT_DEFS } from '../../engine/stats';
import { SHEET_VITALS, sheetTabs } from '../../data/sheet';
import { resistValue } from '../../engine/damage';
import { findBagGem } from '../../engine/gemitems';
import type { InventoryPageRequest } from '../inventoryPages';
import { ARTWORK_CATALOGUES, artworkUrl } from '../artworkCatalogues';
import { inspectionLink } from '../inspectableTooltips';
import { skillReferenceKey } from '../../meta/mechanics';
import { SKILLS } from '../../data/skills';
import { uiPressHeld } from '../uiPressGuard';
import { VOCATIONS } from '../../data/vocations';
import { esc } from '../dom';
import { SHEET_RES } from './sharedFormatters';
import type { UI } from '../panels';

export function learnedSkillChoiceState(this: UI): { skill: string; expanded: boolean; body: string; drawn: boolean } {
  const drawn = this.folioDrawn(this.charSheet);
  const select = this.charSheet.querySelector<HTMLSelectElement>('[data-sheet-inspect]');
  const drawer = this.charSheet.querySelector<HTMLElement>('[data-skill-drawer]');
  const expanded = !!drawer && !drawer.hidden;
  const body = expanded ? (drawer.querySelector<HTMLSelectElement>('[data-inspect-body]')?.value ?? '') : '';
  return { skill: select?.value ?? '', expanded, body, drawn };
}

// --------------------------------------------------------- character sheet

export function toggleCharSheet(this: UI, seatId?: string, mode: InventoryPageRequest = 'toggle'): void {
  const seat = this.couchSeatFor(seatId);
  if (!this.charSheetOpen && this.pageSealed('character', seat)) return;
  this.inventoryPages.request('character', seat.id, mode);
}

/** Refresh this card independently of the surrounding sheet on a committed choice or live tick. */
export function refreshLearnedSkill(this: UI): void {
  if (!this.charSheetOpen || !this.folioDrawn(this.charSheet)) return;
  this.skillInspector.update(this.getWorld(), this.panelSeat(this.charSheet));
}

export function refreshCharSheet(this: UI): void {
  if (!this.charSheetOpen || !this.folioDrawn(this.charSheet)) return;
  // A press is in flight inside this panel — rebuilding now would swallow
  // its click (THE PRESS GUARD). Clicks fire after release, so every
  // deliberate refresh (tab flips, toggles) still lands; the timer catches
  // up within half a second.
  if (uiPressHeld(this.charSheet)) return;
  const world = this.getWorld();
  const seat = this.panelSeat(this.charSheet);
  const p = seat.actor;
  const m = seat.meta;

  const attrRows = ATTRIBUTE_IDS.map(id => {
    const total = m.attrs[id] ?? 0;
    const bonus = total - (m.baseAttrs[id] ?? 0);
    return `
    <div class="attr-row" data-tip="attr" data-attr-id="${id}" style="cursor:var(--cursor-help, help)">
      <span class="sheet-attr-total">${inspectionLink('attr/'+id, ATTRIBUTES[id].label)}<span class="val">${total}</span></span>
      ${bonus > 0 ? `<small class="sheet-tree-bonus">(+${bonus} tree)</small>` : ''}
    </div>`;
  }).join('');

  const statValHtml = (id: string): string => {
    const def = STAT_DEFS[id];
    if (!def) return '';
    const resType = SHEET_RES[id];
    const raw = p.sheet.get(id);
    const v = resType ? resistValue(p, resType) : raw;
    let text = def.percent ? `${Math.round(v * 100)}%`
      : def.base === 1 ? `${Math.round(v * 100)}%`     // multiplier-style stats
      : (Math.round(v * 10) / 10).toString();
    if (resType && raw > v + 0.0001) {
      text += ` <span style="color:#8a8678;font-size:10px">(${Math.round(raw * 100)}% raw)</span>`;
    }
    return text;
  };

  // ONE row renderer — the vitals band and every tab row alike (resist
  // rows keep their effective-vs-raw double read wherever they print).
  const statRowHtml = (id: string): string => {
    const def = STAT_DEFS[id];
    if (!def) return '';
    return `<div class="stat-row" data-tip="stat" data-stat-id="${id}" style="cursor:var(--cursor-help, help)"><span>${inspectionLink('stat/'+id,def.label)}</span><span class="val">${statValHtml(id)}</span></div>`;
  };

  // THE STATISTICS TABS (data/sheet.ts — the sheet's organization as
  // data): attributes and the vitals band stay above, always; below, one
  // tab per category. Core rows anchor a tab; the rest surface only as
  // the build touches them, so the sheet reads as the build being played
  // instead of a wall of untouched dials. Generated families and any
  // unseated stat fold in live — nothing invested is ever invisible.
  const tabModels = sheetTabs(id => p.sheet.get(id), this.charShowAll, p.sheet.candidateNonRestingStatIds());
  if (!tabModels.some(t => t.cat === this.charTab)) this.charTab = tabModels[0]?.cat ?? 'offense';
  const active = tabModels.find(t => t.cat === this.charTab);
  // Tab faces stay BARE — the invested count rides the hover title instead
  // of an always-on badge (the clutter-free doctrine: the label is the
  // read, the number is detail for whoever asks).
  const tabStrip = `<div class="book-tabs stat-tabs">${tabModels.map(t =>
    `<button class="book-tab${t.cat === this.charTab ? ' active' : ''}${t.rows.length === 0 ? ' bare' : ''}"
      data-stattab="${t.cat}" title="${esc(t.def.blurb)}${t.invested > 0
        ? `: ${t.invested} invested stat${t.invested === 1 ? '' : 's'} live here` : ''}">${t.def.label}</button>`).join('')}</div>`;
  const tabNotes = !active ? ''
    : (active.rows.length === 0
      ? `<div style="color:#8a8678;font-size:10px;padding:4px 0 2px">Nothing invested here yet;
          gear, passives and Memories that touch these stats will appear as rows.</div>` : '')
    + (!this.charShowAll && active.hidden > 0
      ? `<div style="color:#6a6478;font-size:9px;margin-top:5px">${active.hidden} untouched
          stat${active.hidden === 1 ? '' : 's'} not shown; “show unused” lists the whole shelf.</div>` : '');

  // The vocation TITLE rides the class name once granted — "Warrior, Warbringer".
  const vocTitle = m.vocations
    .map(vid => VOCATIONS[vid])
    .filter((v): v is NonNullable<typeof v> => !!v)
    .map(v => `, <span style="color:${v.color}">${v.name}</span>`)
    .join('');
  const vocPts = m.vocations.length
    ? ` · <span style="color:#e8c860">${m.vocationPoints} vocation</span>` : '';
  // The ANCHORED header: class identity + the (deliberately tiny) starter
  // safety net stay visible however far the sheet scrolls. Negative margins
  // eat the panel padding so the sticky band hugs the panel's top edge.
  // THE STAMPED OPENING (PlayerMeta.opening): the strip names the kit this
  // hero actually WOKE with — a chosen alternate, a Master's gift — never
  // ClassDef.bar, so the ↺ re-kindle offers exactly what reacquireSkill grants.
  const starterChips = m.opening.filter((s): s is string => !!s).map(sid => {
    const def = SKILLS[sid];
    if (!def) return '';
    const carried = m.knownSkills.has(sid) || !!findBagGem(m.items, 'skill', sid);
    return `<span class="sheet-starter" style="color:${carried ? 'var(--inv-muted)' : def.color}"
      title="${def.name}${carried ? ' — carried' : ' — LOST: ↺ re-kindles a granted copy (worthless to salvage or the font)'}">
      ${inspectionLink(skillReferenceKey(sid),def.name)}${carried ? '' : ` <button data-reacquire="${sid}" style="font-size:9px;padding:0 4px" title="re-kindle (granted)">↺</button>`}</span>`;
  }).join('');

  const nextStructKey = `${seat.id}|${m.classDef.id}|${vocTitle}|${p.level}|${starterChips}|${m.passivePoints}|${vocPts}|${attrRows}|${this.charShowAll ? 1 : 0}|${this.charTab}|${tabStrip}|${tabNotes}|${active ? active.rows.join(',') : ''}`;
  let overview = this.charSheet.querySelector<HTMLElement>('[data-sheet-overview]');
  let breakdown = this.charSheet.querySelector<HTMLElement>('[data-sheet-breakdown]');
  if (!overview || !breakdown) {
    this.charSheet.innerHTML = '<div data-frame-content><div data-sheet-overview></div><div data-sheet-skill-slot></div><div data-sheet-breakdown></div></div>';
    overview = this.charSheet.querySelector<HTMLElement>('[data-sheet-overview]')!;
    breakdown = this.charSheet.querySelector<HTMLElement>('[data-sheet-breakdown]')!;
    this.charSheetStructKey = '';
  }
  if (this.charSheetStructKey === nextStructKey) {
    this.skillInspector.update(world, seat);
    for (const row of this.charSheet.querySelectorAll<HTMLElement>('.stat-row[data-stat-id]')) {
      const id = row.dataset.statId!;
      const valEl = row.querySelector<HTMLElement>('.val');
      if (!valEl) continue;
      const nextVal = statValHtml(id);
      if (valEl.innerHTML !== nextVal) {
        valEl.innerHTML = nextVal;
        this.panelHtml.delete(overview.contains(row) ? overview : breakdown);
      }
    }
    return;
  }

  const vitalRows = SHEET_VITALS.map(statRowHtml).join('');
  const statRows = active ? active.rows.map(statRowHtml).join('') : '';
  // Same-scroll restore (the golden rule — a re-render must never yank
  // the sheet mid-read; gear swaps and tab flips land where you were).
  const prevScroll = this.charSheet.scrollTop;
  const classArt = ARTWORK_CATALOGUES.class?.[m.classDef.id];
  const portrait = classArt && artworkUrl(classArt.src);
  const overviewHtml = `
    <div class="sheet-heading">
      ${portrait ? `<img class="sheet-class-art" src="${esc(portrait)}" alt="" decoding="async" draggable="false">` : ''}
      ${this.closeGlyphHtml()}<h2><span data-tip="class">${m.classDef.name}</span>${vocTitle} <small>Level ${p.level}</small></h2>
      <div class="sheet-starters">Starting arts · ${starterChips}</div>
    </div>
    <h3 class="folio-section-title">Attributes</h3>
    <div class="sheet-attributes">${attrRows}</div>
    <div class="sheet-point-note"><b>${m.passivePoints} passive</b>${vocPts} points available · Allocate in Passives</div>
    <h3 class="folio-section-title sheet-stat-heading">Statistics
      <label style="font-weight:normal;font-size:10px;color:#8a8678;cursor:var(--cursor-point, pointer)"
        title="List every stat this tab organizes, invested or not; generated families still surface only once touched">
        <input type="checkbox" data-statshowall${this.charShowAll ? ' checked' : ''}
          style="width:10px;height:10px;margin:0 3px 0 0;vertical-align:-1px;accent-color:var(--gold)">show unused</label></h3>
    <div class="sheet-vitals">${vitalRows}</div>`;
  const breakdownHtml = `
    ${tabStrip}
    <div class="sheet-tab-description">${esc(active?.def.blurb ?? '')}</div>
    <div class="sheet-stat-list">${statRows}</div>${tabNotes}
    <div style="margin-top:8px;color:#8a8678;font-size:10px">
      Tag-scaled stats (damage, speed) shown without art context; each art
      applies its own tags, level, and inscriptions on use.
    </div>`;
  this.charSheetStructKey = nextStructKey;
  const overviewChanged = this.setPanelHtml(overview, overviewHtml);
  const breakdownChanged = this.setPanelHtml(breakdown, breakdownHtml);
  this.skillInspector.update(world, seat);
  if (!overviewChanged && !breakdownChanged) return;
  decorateInventoryPanel(this.charSheet);
  this.charSheet.scrollTop = prevScroll;
  if (overviewChanged) overview.querySelectorAll<HTMLButtonElement>('button[data-reacquire]').forEach(btn =>
    btn.addEventListener('click', () => {
      const contact = btn.getBoundingClientRect(), prior = world.lastRekindle?.get(seat);
      world.requestMeta({ t: 'reacquireSkill', skillId: btn.dataset.reacquire! });
      this.refreshCharSheet();
      const cue = world.lastRekindle?.get(seat);
      if (cue && cue !== prior) this.homecomingMotion.rekindle(cue, this.charSheet, contact, () =>
        this.charSheetOpen && this.folioDrawn(this.charSheet) && this.getWorld() === world &&
        this.panelSeat(this.charSheet) === seat && world.lastRekindle.get(seat) === cue);
    }));
  if (breakdownChanged) breakdown.querySelectorAll<HTMLButtonElement>('button[data-stattab]').forEach(btn =>
    btn.addEventListener('click', () => {
      this.charTab = btn.dataset.stattab!;
      this.refreshCharSheet();
    }));
  if (overviewChanged) overview.querySelector<HTMLInputElement>('input[data-statshowall]')?.addEventListener('change', e => {
    this.charShowAll = (e.target as HTMLInputElement).checked;
    this.refreshCharSheet();
  });
}
