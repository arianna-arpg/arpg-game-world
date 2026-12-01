import { mountSideScreen, refreshSideScreen, captureSideScreenFocus, type SideScreenContext } from './sideScreen';
import type { SideScreenProfile } from './sideScreenConfig';
import { CODEX_CFG, CODEX_SECTIONS } from '../data/codex';
import { SKILLS } from '../data/skills';
import { SUPPORTS } from '../data/supports';
import { PROCS } from '../data/procs';
import { ATTRIBUTES, ATTRIBUTE_IDS, DAMAGE_TYPES, STAT_DEFS, type DamageType } from '../engine/stats';
import type { Account } from '../meta/account';
import { codexConversion, codexEntries, codexFilter, codexSupportHosts, type CodexEntry, type CodexFilter } from '../meta/codex';
import { skillIconSvg, supportIconFace } from '../render/skillIcons';
import { mountCodexPreview, type CodexPreview } from './codexPreview';
import { mechanicTopic } from '../meta/mechanics';
import { InspectableTooltips, inspectionOpen, type InspectionReader } from './inspectableTooltips';
import { syncInspectHost } from './inspectionMode';
import { mechanicLinks, mechanicProse, mechanicText, mechanicTooltip } from './mechanicReference';
import { mountWindowedGrid, type WindowedGrid, type GridAnchor } from './windowedGrid';

const esc = (s: string): string => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const STATIC_CODEX_PAGES = new Set(['magic', 'affixes', 'rarities', 'reference', 'attributes', 'stats', 'conversions']);
const staticCodexCache = new Map<string, { stamp: string; entries: CodexEntry[] }>();
let cachedCodexRegistryCounts: string | null = null;

function staticRegistryStamp(): string {
  let attrSig = '';
  for (let i = 0; i < ATTRIBUTE_IDS.length; i++) {
    const id = ATTRIBUTE_IDS[i];
    attrSig += `${ATTRIBUTES[id].label}:${ATTRIBUTES[id].perPoint[0]?.value ?? 0},`;
  }
  cachedCodexRegistryCounts ??= `${Object.keys(STAT_DEFS).length}|${Object.keys(PROCS).length}|${Object.keys(SKILLS).length}:${Object.keys(SUPPORTS).length}`;
  return `${attrSig}|${cachedCodexRegistryCounts}|${STAT_DEFS.fireRes?.max ?? 0}|${PROCS.emberbrand_rekindle?.icd ?? 0}`;
}

function getCodexPageEntries(account: Account, page: string, ledgerView?: Readonly<Record<string, number>>): CodexEntry[] {
  if (!STATIC_CODEX_PAGES.has(page)) return codexEntries(account, page, ledgerView);
  const stamp = staticRegistryStamp();
  const cached = staticCodexCache.get(page);
  if (cached && cached.stamp === stamp) return cached.entries;
  const entries = codexEntries(account, page);
  staticCodexCache.set(page, { stamp, entries });
  return entries;
}

function accountPollStamp(a: Account, ledgerView?: Readonly<Record<string, number>>): string {
  let ledgerSum = 0, ledgerLen = 0;
  for (const k in a.ledger) {
    ledgerLen++;
    ledgerSum = (ledgerSum * 31 + k.length + (a.ledger[k] | 0)) | 0;
  }
  if (ledgerView && ledgerView !== a.ledger) {
    for (const k in ledgerView) {
      ledgerLen++;
      ledgerSum = (ledgerSum * 31 + k.length + (ledgerView[k] | 0)) | 0;
    }
  }
  let investSum = 0, investLen = 0;
  for (const k in a.invested) {
    investLen++;
    investSum = (investSum * 31 + (a.invested[k] | 0)) | 0;
  }
  return `${a.level}:${a.credits}:${a.skillGraft ? 1 : 0}:${a.unlockedSkills.size}:${a.explicitSkillUnlocks.size}:${a.unlockedSupports.size}:${a.unlockedClasses.size}:${a.pendingClassUnlocks.size}:${a.unlockedClassTiers.size}:${a.memorySecondary.size}:${a.memoryProven.size}:${a.features.size}:${a.unlockedSlots.size}:${a.packageUnlocks.size}:${a.reliquary.rank}:${a.reliquary.stash.pages}:${ledgerLen}:${ledgerSum}:${investLen}:${investSum}:${a.runRecords.length}`;
}

function hashStrPair(s: string | undefined, h1: number, h2: number): [number, number] {
  if (!s) return [Math.imul(h1 ^ 0, 16777619), (h2 * 31) | 0];
  const len = s.length;
  h1 = Math.imul(h1 ^ len, 16777619);
  h2 = (h2 * 31 + len) | 0;
  for (let i = 0; i < len; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 16777619);
    h2 = (h2 * 33 + c) | 0;
  }
  return [h1, h2];
}

function codexEntriesStamp(list: readonly CodexEntry[]): string {
  let h1 = 2166136261 | 0;
  let h2 = 5381 | 0;
  let totalChars = 0;
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    [h1, h2] = hashStrPair(e.key, h1, h2);
    h1 = Math.imul(h1 ^ (e.locked ? 1 : 0), 16777619);
    [h1, h2] = hashStrPair(e.title, h1, h2);
    [h1, h2] = hashStrPair(e.state, h1, h2);
    [h1, h2] = hashStrPair(e.color, h1, h2);
    [h1, h2] = hashStrPair(e.description, h1, h2);
    totalChars += e.description.length;
    for (let j = 0; j < e.tags.length; j++) [h1, h2] = hashStrPair(e.tags[j], h1, h2);
    for (let j = 0; j < e.facts.length; j++) {
      const f = e.facts[j];
      [h1, h2] = hashStrPair(f.label, h1, h2);
      [h1, h2] = hashStrPair(f.value, h1, h2);
      totalChars += f.value.length;
    }
  }
  return `${list.length}:${h1 >>> 0}:${h2 >>> 0}:${totalChars}`;
}
const cardSignature = (e: CodexEntry): string =>
  `${e.key}\0${e.locked ? 1 : 0}\0${e.openGoal ? 1 : 0}\0${e.title}\0${e.state}\0${e.color ?? ''}\0${e.source?.kind ?? ''}\0${e.source?.id ?? ''}`;
interface PageState extends CodexFilter { selected: string | null; scroll?: number; anchor?: GridAnchor; host?: string }
export interface CodexState { section: string; pages: Record<string, PageState>; leaves: Record<string, string>; autoplay?: boolean }
export const newCodexState = (): CodexState => ({ section: CODEX_SECTIONS[0].id, pages: {}, leaves: {}, autoplay: CODEX_CFG.autoplay });
export interface CodexOptions {
  readMechanic?: InspectionReader;
  account: () => Account; ledgerView?: () => Readonly<Record<string, number>> | undefined; back: () => void; paintPortraits: (root: HTMLElement) => void; state: CodexState; page?: string;
  shell?: { profile: SideScreenProfile; context: SideScreenContext };
}
function icon(e: CodexEntry, size = 40): string {
  if (e.locked) return '<span aria-hidden="true" class="cx-icon runescript">ᛟ</span>';
  const s = e.source;
  if (s?.kind === 'skill') return `<span class="cx-icon" style="color:${esc(e.color ?? '')}">${skillIconSvg(SKILLS[s.id], size)}</span>`;
  if (s?.kind === 'support') return `<span class="cx-icon" style="color:${esc(e.color ?? '')}">${skillIconSvg(supportIconFace(SUPPORTS[s.id] ?? {id:s.id,name:e.title,color:e.color}), size)}</span>`;
  if (s?.kind === 'monster' || s?.kind === 'class') return `<canvas class="b-port" data-${s.kind === 'monster' ? 'bport' : 'bclass'}="${esc(s.id)}" data-bpsize="${size}" width="${size * 2}" height="${size * 2}" style="width:${size}px;height:${size}px;flex:none" aria-hidden="true"></canvas>`;
  return '<span class="cx-icon" aria-hidden="true">◇</span>';
}

/** Read-only reader. Parent retains navigation, pause, and account ownership.
 * Styles load at the browser entry point; this module remains safe for headless imports. */
export function renderCodex(root: HTMLElement, opts: CodexOptions): () => void {
  const tips = new InspectableTooltips(root,opts.readMechanic ?? mechanicTooltip);
  const state = opts.state;
  if (opts.page) {
    const section = CODEX_SECTIONS.find(s => s.pages.some(p => p.id === opts.page));
    if (section) { state.section = section.id; state.leaves[section.id] = opts.page; }
  }
  let page = '', entries: CodexEntry[] = [], filtered: CodexEntry[] = [];
  let signature = '', detailSignature = '', detailKey = '', knowledge = '', lastPollStamp = '', disposed = false;
  let isCompact = false, compactKnown = false;
  let codexResizeObserver: ResizeObserver | undefined;
  let st: PageState, preview: CodexPreview | undefined, list: WindowedGrid<CodexEntry> | undefined;
  const q = <T extends HTMLElement = HTMLElement>(selector: string): T => root.querySelector<T>(selector)!;
  const compact = (): boolean => {
    if (compactKnown) return isCompact;
    const el = root.querySelector<HTMLElement>('.codex');
    if (el && el.clientWidth > 0) {
      isCompact = el.clientWidth <= 760;
      compactKnown = true;
      return isCompact;
    }
    return false;
  };
  const resetPreview = (): void => { preview?.dispose(); preview = undefined; };
  const reading = (value: boolean): void => { q('.codex').dataset.cxReading = String(value); };
  const restoreFocus = (address?: string): void => {
    if (!address || document.activeElement !== document.body) return;
    const target = root.querySelector<HTMLElement>(address);
    if (target && !target.matches(':disabled') && target.getClientRects().length) target.focus({ preventScroll: true });
  };
  const rememberScroll = (): void => {
    if (root.querySelector('.cx-grid')?.getClientRects().length && list) {
      const saved = list.snapshot(); st.scroll = saved.top; st.anchor = saved.anchor;
    }
  };
  const returnToResults = (): void => {
    const position = { top: st.scroll ?? 0, anchor: st.anchor };
    reading(false); list?.setItems(filtered, st.selected, position); list?.focus(st.selected);
  };
  const activeFilters = (): boolean => !!(st.query.trim() || st.tags.length || st.status !== 'all');
  const filterChanged = (tagsChanged = false): void => {
    st.scroll = 0; st.anchor = undefined; reading(false); results();
    if (tagsChanged) updateTags();
  };
  const resetFilters = (): void => {
    const hadTags = st.tags.length > 0;
    st.query = ''; st.tags = []; st.status = 'all';
    q<HTMLInputElement>('[data-cx-search]').value = ''; q<HTMLSelectElement>('[data-cx-status]').value = 'all'; filterChanged(hadTags);
  };
  const addTag = (tag: string): void => { if (!st.tags.includes(tag)) { st.tags.push(tag); filterChanged(true); } };
  const navState = (): void => {
    const index = filtered.findIndex(e => e.key === st.selected);
    const position = root.querySelector('.cx-entry-position');
    if (position) position.textContent = `${index + 1} / ${filtered.length}`;
    const prev = root.querySelector<HTMLButtonElement>('[data-cx-entry-prev]'), next = root.querySelector<HTMLButtonElement>('[data-cx-entry-next]');
    if (prev) prev.disabled = index <= 0; if (next) next.disabled = index < 0 || index >= filtered.length - 1;
  };
  const stepEntry = (delta: number): void => {
    const entry = filtered[filtered.findIndex(e => e.key === st.selected) + delta];
    if (!entry) return;
    const focus = captureSideScreenFocus(root);
    st.selected = entry.key; list?.select(entry.key); paintDetail(entry); navState(); reading(true); q('.cx-detail').scrollTop = 0;
    restoreFocus(focus);
    if (document.activeElement === document.body || (document.activeElement instanceof HTMLButtonElement && document.activeElement.disabled)) q('#cx-entry-title').focus({ preventScroll: true });
  };
  const paintDetail = (e?: CodexEntry): void => {
    const target = q('.cx-detail'), nextSignature = JSON.stringify(e ?? null);
    if (detailSignature === nextSignature) return;
    tips.clear();
    const focus = captureSideScreenFocus(root), scroll = target.scrollTop;
    const sameEntry = !!e && detailKey === e.key;
    if (!sameEntry) resetPreview();
    // Keep the selected demonstration's actual node and controls when only its facts change.
    const savedPreview = sameEntry ? preview?.element : undefined;
    savedPreview?.remove();
    detailSignature = nextSignature; detailKey = e?.key ?? '';
    if (e?.mechanic) target.dataset.mechanicSource = e.mechanic;
    else delete target.dataset.mechanicSource;
    if (!e) {
      target.innerHTML = '<div class="cx-empty"><span aria-hidden="true">◇</span><h2>Nothing selected</h2><p>Choose an entry from the results to read its page.</p></div>'; return;
    }
    const related = e.mechanic ? mechanicTopic(e.mechanic)?.related ?? [] : e.related ?? [];
    target.innerHTML = `<div class="cx-entry-tools"><button data-cx-results>← Results</button><div class="cx-entry-steps"><button data-cx-entry-prev aria-label="Previous entry">←</button><span class="cx-entry-position"></span><button data-cx-entry-next aria-label="Next entry">→</button></div></div>
      <div class="cx-entry-heading">${icon(e, 56)}<div><div class="cx-state">${esc(e.state)}</div><h2 id="cx-entry-title" tabindex="-1" class="${e.locked ? 'runescript' : ''}">${esc(e.title)}</h2></div></div>
      <div class="cx-badges">${e.tags.map(t => `<button data-cx-filter="${esc(t)}" title="Filter by ${esc(t)}" aria-label="Filter by ${esc(t)}">${esc(t)}</button>`).join('')}</div>
      <p class="cx-description ${e.locked && page === 'classes' ? 'runescript' : ''}">${e.locked && page === 'classes' ? esc(e.description) : mechanicProse(e.description,related)}</p>
      ${!e.locked && (e.preview || e.source?.kind === 'support') ? '<section class="cx-preview" aria-label="Art demonstration"></section>' : ''}
      ${e.facts.length ? `<dl class="cx-facts">${e.facts.map(f => `<div><dt>${esc(f.label)}</dt><dd>${mechanicText(f.value,related)}</dd></div>`).join('')}</dl>` : ''}
      ${related.length ? `<div class="cx-related"><h3>Related mechanics</h3>${mechanicLinks(related)}</div>` : ''}
      ${e.conversion ? `<section class="cx-calculator"><h3>Try a conversion</h3><p>Start with 100 damage. The result uses the current combat rules.</p><div class="cx-convert">
        <label>From<select data-cx-from>${DAMAGE_TYPES.map(t => `<option>${t}</option>`).join('')}</select></label>
        <label>To<select data-cx-to>${DAMAGE_TYPES.map(t => `<option ${t === 'fire' ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label>Percent<input data-cx-percent type="number" min="0" max="100" value="50"></label></div><output aria-live="polite" data-cx-output></output></section>` : ''}`;
    target.querySelector('[data-cx-results]')!.addEventListener('click', returnToResults);
    target.querySelector('[data-cx-entry-prev]')!.addEventListener('click', () => stepEntry(-1));
    target.querySelector('[data-cx-entry-next]')!.addEventListener('click', () => stepEntry(1));
    target.querySelectorAll<HTMLElement>('[data-cx-filter]').forEach(button => button.addEventListener('click', () => { addTag(button.dataset.cxFilter!); list?.focus(st.selected); }));
    const seat = target.querySelector<HTMLElement>('.cx-preview');
    if (seat) {
      if (savedPreview) seat.replaceWith(savedPreview);
      else preview = mountCodexPreview(seat, e, e.source?.kind === 'support' ? codexSupportHosts(opts.account(), e.source.id) : [], st.host ?? '', id => { st.host = id; }, { autoplay: state.autoplay ?? CODEX_CFG.autoplay, changed: value => { state.autoplay = value; } });
    } else resetPreview();
    if (e.conversion) {
      const convert = (): void => {
        const from = q<HTMLSelectElement>('[data-cx-from]').value as DamageType;
        const to = q<HTMLSelectElement>('[data-cx-to]').value as DamageType;
        const percent = q<HTMLInputElement>('[data-cx-percent]').valueAsNumber;
        q('[data-cx-output]').textContent = Object.entries(codexConversion(from, to, Number.isFinite(percent) ? percent : 0))
          .filter(([, v]) => v > 0).map(([type, value]) => `${Number(value.toFixed(2))} ${type}`).join(' + ');
      };
      target.querySelectorAll('select,input').forEach(el => el.addEventListener('input', convert)); convert();
    }
    opts.paintPortraits(target); navState(); target.scrollTop = sameEntry ? scroll : 0; restoreFocus(focus);
  };
  const selectEntry = (key: string, open: boolean): void => {
    const entry = filtered.find(e => e.key === key); if (!entry) return;
    st.selected = key; list?.select(key); paintDetail(entry); navState();
    if (open && compact()) { rememberScroll(); reading(true); q('.cx-detail').scrollTop = 0; q('#cx-entry-title').focus({ preventScroll: true }); q('#cx-entry-title').scrollIntoView({ block: 'nearest' }); }
  };
  const results = (): void => {
    const focus = captureSideScreenFocus(root);
    filtered = codexFilter(entries, st);
    if (!filtered.some(e => e.key === st.selected)) st.selected = filtered[0]?.key ?? null;
    const known = entries.filter(e => !e.locked && !e.openGoal).length;
    const countLabel = page === 'foundations' ? 'unlocked' : 'discovered';
    q('.cx-count').textContent = `${known} ${countLabel} · ${entries.length} entries${activeFilters() ? ` · ${filtered.length} ${filtered.length === 1 ? 'match' : 'matches'}` : ''}`;
    q('.cx-list-meta').textContent = filtered.length ? `${filtered.length} ${filtered.length === 1 ? 'entry' : 'entries'} · Scroll to explore` : 'No matching entries';
    q('.cx-tags').innerHTML = st.tags.map((tag, index) => `<button data-cx-remove="${index}" aria-label="Remove ${esc(tag)} filter">${esc(tag)} <span aria-hidden="true">×</span></button>`).join('');
    q<HTMLButtonElement>('[data-cx-clear-query]').disabled = !st.query;
    q<HTMLButtonElement>('[data-cx-clear]').disabled = !activeFilters();
    const empty = q('.cx-list-empty'); empty.hidden = filtered.length > 0; q('.cx-grid').hidden = !filtered.length;
    empty.innerHTML = filtered.length ? '' : `<div class="cx-empty"><span aria-hidden="true">◇</span><h3>${activeFilters() ? 'No known entries match' : 'An unwritten page'}</h3><p>${esc(activeFilters() ? 'Try fewer words or remove a filter. Locked names and tags stay veiled while searching.' : CODEX_SECTIONS.flatMap(s => s.pages).find(p => p.id === page)?.empty ?? 'Discover more through play to fill this part of the Codex.')}</p>${activeFilters() ? '<button data-cx-reset>Clear filters</button>' : ''}</div>`;
    root.querySelector('[data-cx-reset]')?.addEventListener('click', resetFilters);
    root.querySelectorAll<HTMLElement>('[data-cx-remove]').forEach(button => button.addEventListener('click', () => { st.tags.splice(Number(button.dataset.cxRemove), 1); filterChanged(true); }));
    list?.setItems(filtered, st.selected, { top: st.scroll ?? 0, anchor: st.anchor });
    paintDetail(filtered.find(e => e.key === st.selected)); navState(); restoreFocus(focus);
  };
  const updateTags = (): void => {
    const counts = new Map<string, number>();
    for (const e of entries) if (!e.locked) for (const tag of new Set(e.tags)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
    const select = q<HTMLSelectElement>('[data-cx-tag]');
    const html = '<option value="">Add a tag…</option>' + [...counts].sort(([a], [b]) => a.localeCompare(b))
      .map(([tag, count]) => `<option value="${esc(tag)}" ${st.tags.includes(tag) ? 'disabled' : ''}>${esc(tag)} (${count})</option>`).join('');
    if (select.innerHTML !== html) select.innerHTML = html;
  };
  const draw = (): void => {
    const focus = captureSideScreenFocus(root); list?.dispose(); list = undefined; resetPreview(); detailSignature = ''; detailKey = '';
    const section = CODEX_SECTIONS.find(s => s.id === state.section) ?? CODEX_SECTIONS[0];
    const leaf = section.pages.find(p => p.id === state.leaves[section.id]) ?? section.pages[0]; page = leaf.id;
    st = state.pages[page] ??= { query: '', tags: [], status: 'all', selected: null, scroll: 0 };
    const account = opts.account(), lv = opts.ledgerView?.();
    entries = getCodexPageEntries(account, page, lv);
    lastPollStamp = accountPollStamp(account, lv);
    signature = STATIC_CODEX_PAGES.has(page) ? page : codexEntriesStamp(entries);
    const markup = `<div class="cx-head"><header><h1>Codex</h1><p>${esc(leaf.description ?? 'Knowledge that endures across your lives.')}</p></header>
      <nav aria-label="Codex sections" class="cx-sections">${CODEX_SECTIONS.map(s => `<button data-cx-section="${s.id}" aria-current="${section.id === s.id}" tabindex="${section.id === s.id ? 0 : -1}">${esc(s.label)}</button>`).join('')}</nav>
      <nav class="cx-leaves" aria-label="${esc(section.label)} pages" ${section.pages.length === 1 ? 'hidden' : ''}>${section.pages.map(p => `<button data-cx-page="${p.id}" aria-current="${p.id === page}" tabindex="${p.id === page ? 0 : -1}">${esc(p.label)}</button>`).join('')}</nav>
      <div class="cx-tools"><div class="cx-search"><input type="search" data-cx-search aria-label="Search known ${esc(leaf.label.toLocaleLowerCase())}" placeholder="Search names, tags and details…" value="${esc(st.query)}" autocomplete="off" spellcheck="false"><button data-cx-clear-query aria-label="Clear search" title="Clear search">×</button></div>
        <select data-cx-tag aria-label="Add tag filter"></select><select data-cx-status aria-label="Discovery filter"><option value="all">All entries</option><option value="known">${page === 'foundations' ? 'Unlocked only' : 'Known only'}</option><option value="locked">${page === 'foundations' ? 'In progress only' : 'Locked only'}</option></select><button data-cx-clear>Clear filters</button></div>
      <div class="cx-search-summary"><div class="cx-tags"></div><div class="cx-count" role="status" aria-live="polite" aria-atomic="true"></div></div></div>
      <div class="cx-body"><div class="cx-list"><div class="cx-list-meta"></div><div class="cx-grid" role="group" aria-label="${esc(leaf.label)} entries"></div><div class="cx-list-empty" hidden></div></div><article class="cx-detail" aria-label="Selected entry"></article></div>
      <footer class="cx-foot"><span class="cx-help"><kbd>/</kbd> Search <span>·</span> <kbd>↑</kbd><kbd>↓</kbd> Browse <span>·</span> <kbd>Esc</kbd> Back</span><button data-cx-results-footer>Results</button><button data-cx-back>Back</button></footer>`;
    const shell = root.querySelector<HTMLElement>(':scope > .side-screen');
    const existing = (!opts.shell || (shell?.dataset.screen === opts.shell.profile.id && shell?.dataset.context === opts.shell.context))
      ? root.querySelector<HTMLElement>('.codex') : null;
    if (existing) existing.innerHTML = markup;
    else {
      root.innerHTML = `<section class="codex" aria-label="Codex">${markup}</section>`;
      compactKnown = false;
      if (typeof ResizeObserver !== 'undefined') {
        codexResizeObserver?.disconnect();
        codexResizeObserver = new ResizeObserver(records => {
          const rec = records[0];
          const w = rec?.contentBoxSize?.[0]?.inlineSize ?? rec?.contentRect.width ?? 0;
          if (w > 0) { isCompact = w <= 760; compactKnown = true; }
          else compactKnown = false;
        });
        codexResizeObserver.observe(q('.codex'));
      }
    }
    reading(false);
    q('[data-cx-back]').addEventListener('click', opts.back);
    q('[data-cx-results-footer]').addEventListener('click', returnToResults);
    root.querySelectorAll<HTMLElement>('[data-cx-section]').forEach(button => button.addEventListener('click', () => { rememberScroll(); state.section = button.dataset.cxSection!; draw(); }));
    root.querySelectorAll<HTMLElement>('[data-cx-page]').forEach(button => button.addEventListener('click', () => { rememberScroll(); state.leaves[section.id] = button.dataset.cxPage!; draw(); }));
    q<HTMLInputElement>('[data-cx-search]').addEventListener('input', ev => { st.query = (ev.target as HTMLInputElement).value; st.selected = null; filterChanged(false); });
    q('[data-cx-clear-query]').addEventListener('click', () => { st.query = ''; q<HTMLInputElement>('[data-cx-search]').value = ''; filterChanged(false); q('[data-cx-search]').focus(); });
    q<HTMLSelectElement>('[data-cx-tag]').addEventListener('change', ev => { const select = ev.target as HTMLSelectElement; if (select.value) addTag(select.value); select.value = ''; });
    const status = q<HTMLSelectElement>('[data-cx-status]'); status.value = st.status;
    status.addEventListener('change', () => { st.status = status.value as CodexFilter['status']; filterChanged(false); });
    q('[data-cx-clear]').addEventListener('click', resetFilters);
    if (opts.shell) {
      if (root.querySelector(':scope > .side-screen')) refreshSideScreen(root, opts.shell.profile, focus);
      else mountSideScreen(root, opts.shell.profile, opts.shell.context, focus);
    }
    syncInspectHost(root);
    list = mountWindowedGrid(q('.cx-grid'), {
      ...CODEX_CFG.list,
      signature: cardSignature,
      render: entry => {
        const card = document.createElement('button');
        card.className = `cx-card${entry.locked ? ' cx-locked' : ''}`; card.dataset.cxEntry = entry.key;
        card.innerHTML = `${icon(entry)}<span><b class="${entry.locked ? 'runescript' : ''}">${esc(entry.title)}</b><small>${esc(entry.state)}</small></span>`;
        return card;
      },
      selected: (card, selected, tabStop) => { card.setAttribute('aria-pressed', String(selected)); card.tabIndex = tabStop ? 0 : -1; },
      paint: opts.paintPortraits,
      scrolled: (top, anchor) => { st.scroll = top; st.anchor = anchor; },
    });
    q('.cx-grid').addEventListener('click', event => {
      const card = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-cx-entry]') : null;
      if (card) selectEntry(card.dataset.cxEntry!, true);
    });
    updateTags(); results(); restoreFocus(focus);
  };
  const onKey = (event: KeyboardEvent): void => {
    if (inspectionOpen() && (event.key === 'Escape' || (event.target as Element)?.closest?.('.inspection-tooltip'))) return;
    if (disposed || root.classList.contains('hidden') || !root.querySelector('.codex')) return;
    const target = event.target instanceof HTMLElement ? event.target : document.activeElement instanceof HTMLElement ? document.activeElement : root;
    const editing = target.matches('input,textarea,select,[contenteditable="true"]');
    const consume = (): void => { event.preventDefault(); event.stopImmediatePropagation(); };
    if ((event.key === '/' && !editing && !event.ctrlKey && !event.metaKey && !event.altKey)
      || (event.key.toLowerCase() === 'f' && (event.ctrlKey || event.metaKey))) {
      consume(); returnToResults(); q<HTMLInputElement>('[data-cx-search]').focus(); q<HTMLInputElement>('[data-cx-search]').select(); return;
    }
    if (event.key === 'Escape') {
      consume(); if (event.repeat) return;
      if (target.matches('[data-cx-search]') && st.query) { st.query = ''; q<HTMLInputElement>('[data-cx-search]').value = ''; filterChanged(false); }
      else if (compact() && q('.codex').dataset.cxReading === 'true') returnToResults();
      else opts.back();
      return;
    }
    if (target.matches('[data-cx-search]') && (event.key === 'ArrowDown' || event.key === 'Enter')) {
      consume(); list?.focus(st.selected); if (event.key === 'Enter' && document.activeElement instanceof HTMLButtonElement) document.activeElement.click(); return;
    }
    if (!root.contains(target) || editing) return;
    const tab = target.closest<HTMLElement>('[data-cx-section],[data-cx-page]');
    if (tab && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      consume(); const tabs = [...tab.parentElement!.querySelectorAll<HTMLButtonElement>('button')], i = tabs.indexOf(tab as HTMLButtonElement);
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (i + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      tabs[next].focus({ preventScroll: true }); tabs[next].click();
      requestAnimationFrame(() => { root.querySelector('nav button:focus')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }); return;
    }
    const card = target.closest<HTMLButtonElement>('.cx-card');
    if ((!card && !target.matches('.cx-grid')) || !filtered.length || !list) return;
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) return;
    consume();
    const index = card ? filtered.findIndex(e => e.key === card.dataset.cxEntry) : list.firstVisible;
    const shift = event.key === 'PageDown' ? list.pageStep : event.key === 'PageUp' ? -list.pageStep
      : event.key === 'ArrowDown' ? list.columns : event.key === 'ArrowUp' ? -list.columns : event.key === 'ArrowRight' ? 1 : -1;
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? filtered.length - 1 : Math.max(0, Math.min(filtered.length - 1, index + shift));
    selectEntry(filtered[next].key, false); list.focus(filtered[next].key);
  };
  window.addEventListener('keydown', onKey, true); draw();
  const timer = window.setInterval(() => {
    if (disposed || root.classList.contains('hidden') || !root.querySelector('.codex')) return;
    const account = opts.account(), lv = opts.ledgerView?.();
    if (!STATIC_CODEX_PAGES.has(page)) {
      const nextStamp = accountPollStamp(account, lv);
      if (nextStamp !== lastPollStamp) {
        lastPollStamp = nextStamp;
        const next = codexEntries(account, page, lv), sig = codexEntriesStamp(next);
        if (sig !== signature) { entries = next; signature = sig; results(); updateTags(); }
      }
    }
    const selected = preview && st.selected ? entries.find(e => e.key === st.selected) : undefined;
    if (selected?.source?.kind === 'support') {
      const nextKnowledge = `${account.unlockedSkills.size}:${account.features.size}:${[...account.unlockedSkills, ...account.features].join('|')}`;
      if (nextKnowledge !== knowledge) {
        knowledge = nextKnowledge;
        preview?.updateHosts(codexSupportHosts(account, selected.source.id));
      }
    }
  }, CODEX_CFG.refreshMs);
  return () => { codexResizeObserver?.disconnect(); tips.dispose(); rememberScroll(); list?.dispose(); disposed = true; clearInterval(timer); window.removeEventListener('keydown', onKey, true); resetPreview(); root.querySelector('.codex')?.remove(); };
}
