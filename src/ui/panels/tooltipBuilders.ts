import { chamberGroupHint } from '../../render/vis/supportCounters';
import { supportEmblemUrl } from '../../render/vis/supportEmblems';
import { supportCaption, supportMarks } from '../../engine/supportPresentation';
import { skillIconSvg, supportIconFace } from '../../render/skillIcons';
import { empowermentPoints, empowermentRank, hasEmpowermentPassive, skillInstanceName } from '../../engine/skillEmpowerment';
import { instanceBaseTags } from '../../engine/skills';
import { ATTRIBUTES, ATTRIBUTE_IDS, STAT_DEFS, attributeRequirementText, type AttributeId } from '../../engine/stats';
import { chargeLabel } from '../../engine/charges';
import { crewBoardingOpen, crewSkillsServed, instanceChargeCost, SKILL_RARITIES, socketsWithGrafts, treeSpentBranch, type SkillDef, type SkillInstance, type SupportInstance } from '../../engine/skills';
import { resolveVein, supportBaseActive, type SupportRolled } from '../../engine/supportbase';
import { ITEM_RARITIES, slotsForCategory, type ItemInstance } from '../../engine/items';
import { bagSkillSupport, skillGemPayloadOf, skillOfGemItem, supportGemPayloadOf, supportOfGemItem } from '../../engine/gemitems';
import { memoryProvenanceLabel, MEMORY_CFG, MEMORY_KINDS, memoryGroups, memoryKindOf } from '../../engine/memories';
import { findCarried } from '../../engine/containers';
import { VESTIGES } from '../../data/vestiges';
import { compareItemMods, describeItem, itemLevelReq, type ModCompareRow } from '../../engine/itemgen';
import { artName, inspectionLink } from '../inspectableTooltips';
import { formatLiveSheetStat } from '../contextualMechanicCard';
import { inspectedItemModifier, itemModifierText, linkedDescription, mechanicProse, mechanicText, modifierHtml, supportDescription, supportRollHtml, tooltipLinks } from '../mechanicReference';
import { inspectionTopic, previewMechanics, skillMechanics, skillReferenceKey, supportReferenceKey } from '../../meta/mechanics';
import { ITEM_BASES } from '../../data/itembases';
import { salvageItemYield, salvageSkillYield, salvageSupportYield, sellItemYield, sellMemoryYield, sellSkillYield, sellSupportYield } from '../../engine/crafting';
import { SKILLS } from '../../data/skills';
import { MONSTERS } from '../../data/monsters';
import type { Actor } from '../../engine/actor';
import { previewSkill, type PreviewRow } from '../../engine/skillPreview';
import type { ClassDef } from '../../data/classes';
import { SUPPORTS } from '../../data/supports';
import type { Seat, VendorEntry } from '../../engine/world';
import { esc } from '../dom';
import type { TooltipContent } from '../tooltip';
import { skillShowcaseMarkup } from '../../showcase/host';
import { VENDORS, type VendorDef } from '../../data/vendors';
import type { UI } from '../panels';

/** Tooltip for the class label in the character sheet. */
export function classTooltip(this: UI): TooltipContent {
  const c = this.panelSeat(this.charSheet).meta.classDef;
  return {
    title: esc(c.name), description: esc(c.description),
    meta: `${c.innateText ? `Innate: ${esc(c.innateText)}. ` : ''}A class is only a starting point; you can allocate any attributes and bind any art you qualify for.`,
  };
}

/** Sheet stat blurb: registry-homed (STAT_DEFS.desc), value-free by
 *  design — curves retune without staling a word. */
export function statTooltip(this: UI, id: string, extended?: boolean): TooltipContent | null {
  const world = this.getWorld();
  const seat = this.panelSeat(this.charSheet);
  const hero = world.seatHero(seat);
  const liveVal = formatLiveSheetStat(id, hero.sheet.get(id), hero, true);
  const cacheKey = `${id}:${extended ? 1 : 0}`;
  const def = STAT_DEFS[id];
  const stamp = def ? `${def.label}|${def.base}|${def.min ?? ''}|${def.max ?? ''}|${def.desc ?? ''}|${liveVal}` : '';
  const cached = this.statTooltipCache.get(cacheKey);
  if (cached && cached.stamp === stamp) {
    return cached.tip ? { ...cached.tip } : null;
  }
  const topicKey = 'stat/' + id;
  const entry = inspectionTopic(topicKey);
  if (!entry) {
    if (this.statTooltipCache.size >= 256) this.statTooltipCache.delete(this.statTooltipCache.keys().next().value!);
    this.statTooltipCache.set(cacheKey, { stamp, tip: null });
    return null;
  }
  const matched = new Set<string>();
  const baseText = entry.description;
  const prose = mechanicProse(baseText, entry.related, matched, topicKey);
  const granted = entry.related.find(key => key.startsWith('combo/') || key.startsWith('proc/'));
  const payload = granted && inspectionTopic(granted);
  const detail = payload ? payload.detail ?? payload.description : entry.detail;
  const detailHtml = extended && detail && detail !== baseText
    ? `<div style="border-top:1px dashed #4a4458;margin-top:5px;padding-top:4px;color:#b8b2c4;font-size:11px">${mechanicProse(detail, entry.related, matched, topicKey)}</div>`
    : '';
  const detailHint = !extended && detail && detail !== baseText
    ? ' · <span style="color:#c8a84b">full detail in Options</span>'
    : '';
  const linksHtml = tooltipLinks(entry.related.filter(k => /^(?:proc|combo|rule|charge|status|skill)\//.test(k)), matched);
  const tip: TooltipContent = {
    title: inspectionLink(topicKey, entry.title),
    description: prose + detailHtml,
    meta: `current ${esc(liveVal)} · base ${esc(entry.facts[0].value)}${detailHint}${linksHtml}`,
  };
  if (this.statTooltipCache.size >= 256) this.statTooltipCache.delete(this.statTooltipCache.keys().next().value!);
  this.statTooltipCache.set(cacheKey, { stamp, tip });
  return { ...tip };
}

/** Attribute blurb — the per-point grants derive LIVE from the registry's
 *  perPoint modifiers, so what Strength grants is always EXACTLY what
 *  Strength grants, however the balance pass retunes it. */
export function attrTooltip(this: UI, id: AttributeId): TooltipContent | null {
  const adef = ATTRIBUTES[id];
  const stamp = adef ? `${adef.label}|${adef.description}|${adef.perPoint.length}|${adef.perPoint[0]?.value ?? ''}` : '';
  const cached = this.attrTooltipCache.get(id);
  if (cached && cached.stamp === stamp) {
    return cached.tip ? { ...cached.tip } : null;
  }
  const entry = inspectionTopic('attr/'+id);
  if (!entry) {
    this.attrTooltipCache.set(id, { stamp, tip: null });
    return null;
  }
  const perPoint = entry.facts.map(f => mechanicProse(f.value, entry.related, undefined, entry.key)).join(' · ');
  const tip: TooltipContent = { title:inspectionLink(entry.key,entry.title), description:`Each point: ${perPoint}`, meta:mechanicProse(entry.description, entry.related, undefined, entry.key) };
  this.attrTooltipCache.set(id, { stamp, tip });
  return { ...tip };
}

/** Starting spreads use the same live attribute explanations as the sheet. */
export function startingAttributesHtml(this: UI, def: ClassDef): string {
  const rows = ATTRIBUTE_IDS.filter(id => (def.attributes[id] ?? 0) > 0).map(id =>
    `<span data-tip="attr" data-attr-id="${esc(id)}"
      style="display:inline-block;white-space:nowrap;margin:2px 6px;cursor:var(--cursor-help, help);border-bottom:1px dotted var(--text-dim)">
      ${esc(ATTRIBUTES[id].label)} ${def.attributes[id]}</span>`).join('');
  return rows ? `<div class="cattrs"><div style="margin:5px 0 2px">Starting attributes</div>${rows}</div>` : '';
}

/** Tooltip for a learned skill row (full description + key stats). */
/** THE COMPUTED BLOCK (engine/skillPreview.ts): what this skill does for
 *  THIS build, read off the live sheet through the engine's own resolvers.
 *  The authored line says what the skill IS; these rows say what it does
 *  in your hands, so nobody has to reconcile a static tooltip against a
 *  character sheet. The tooltipDetail preference chooses the detail rows
 *  before the card appears, keeping its text and shape steady. */
function previewRowsHtml(this: UI, rows: PreviewRow[], extended: boolean, inspectable = true): string {
  const shown = rows.filter(r => extended || r.group === 'headline');
  if (!shown.length) return '';
  const line = (r: PreviewRow): string => {
    if (!inspectable) {
      return `<div class="tt-preview-row"><span class="tt-preview-label">${esc(r.label)}</span>`
        + `<span class="tt-preview-val">${esc(r.value)}</span>`
        + (r.note ? `<span class="tt-preview-note">${esc(r.note)}</span>` : '')
        + '</div>';
    }
    const terms = previewMechanics(r), topic = terms[0];
    return `
    <div class="tt-preview-row">
      <span class="tt-preview-label">${topic ? inspectionLink(topic,r.label) : esc(r.label)}</span>
      <span class="tt-preview-val">${mechanicText(r.value,terms)}</span>
      ${r.note ? `<span class="tt-preview-note">${mechanicText(r.note,terms)}</span>` : ''}
    </div>`;
  };
  const hasDetail = rows.some(r => r.group === 'detail');
  return `<div class="tt-preview">
    ${shown.map(line).join('')}
    ${!extended && hasDetail
      ? '<div class="tt-preview-foot">Full breakdown available in Options</div>'
      : ''}
  </div>`;
}

/** Compact charge-price clause for the meta line, read from the LIVE
 *  resolver — a socketed SPENDER graft (Ravening / Embargo) wins over the
 *  skill's innate cost, so this names the economy the press will actually
 *  pay, which the authored prose can't know. Labels come from the charge
 *  registry, and the gate math mirrors the engine's: `optional` waives the
 *  bank check entirely, a flat amount spends what it says (minimum printed
 *  only when it demands MORE than the spend), amount 0 is a pure gate
 *  (Bloodlust needs its bank but the drain burns it), and 'all' drains
 *  the bank (minimum printed once it gates past the implicit 1). */
function chargeCostText(this: UI, inst: SkillInstance): string {
  const cc = instanceChargeCost(inst);
  if (!cc) return '';
  const label = chargeLabel(cc.charge);
  let s: string;
  if (cc.amount === 'all') {
    s = `spends all ${label}`;
    const min = cc.minimum ?? 1;
    if (!cc.optional && min > 1) s += ` (min ${min})`;
  } else if (cc.amount > 0) {
    s = `spends ${cc.amount} ${label}`;
    const min = cc.minimum ?? 0;
    if (!cc.optional && min > cc.amount) s += ` (needs ${min})`;
  } else {
    const min = cc.minimum ?? 0;
    if (cc.optional || min <= 0) return '';
    s = `needs ${min} ${label}`;
  }
  if (cc.optional) s += ' (optional)';
  const riders: string[] = [];
  if (cc.damagePerCharge) riders.push(`+${Math.round(cc.damagePerCharge * 100)}% damage`);
  if (cc.projectilesPerCharge) riders.push(`+${cc.projectilesPerCharge} projectile${cc.projectilesPerCharge > 1 ? 's' : ''}`);
  if (cc.repeatsPerCharge) riders.push(`+${cc.repeatsPerCharge} repeat${cc.repeatsPerCharge > 1 ? 's' : ''}`);
  if (riders.length) s += `, ${riders.join(', ')} per charge`;
  return s;
}

export function skillTooltip(this: UI, id: string, extended = false, seat = this.panelSeat(this.inventory)): TooltipContent | null {
  // Learned or GRANTED (THE LEGEND FABRIC): read through seatHero so couch
  // seats and possession inspect the owning hero's live Art + Inscriptions.
  const inst = seat.meta.knownSkills.get(id) ?? seat.grantedInsts?.get(id);
  if (!inst) return null;
  const hero = this.getWorld().seatHero(seat);
  return this.equippedSkillTooltip(hero, inst, extended, true, seat);
}

export function skillThresholdTooltip(this: UI, id: string, level: number): TooltipContent | null {
  const threshold = SKILLS[id]?.thresholds?.find(t => t.level === level);
  return threshold ? {title:esc(threshold.label),description:threshold.mods.map(modifierHtml).join('<br>'),meta:'Art level '+level} : null;
}

export function socketedSupportTooltip(this: UI, el: HTMLElement, seat: Seat): TooltipContent | null {
  const id = el.dataset.skillId!, socket = Number(el.dataset.socket);
  const skill = seat.meta.knownSkills.get(id) ?? seat.grantedInsts?.get(id);
  const gem = skill?.sockets[socket];
  if (!gem) return null;
  const crew = esc(el.dataset.crew ?? '');
  const refusal = this.getWorld().swapRefusal(seat, 'unsocket', id);
  const action = refusal ? `Inscription changes unavailable: ${esc(refusal)}` : 'Drag to move or swap · right-click to remove';
  return {
    title: esc(gem.def.name) + ' · Lv ' + gem.level,
    description: supportDescription(gem.def) + supportRollHtml(gem.def, gem.rolled),
    meta: [inspectionLink(supportReferenceKey(gem.def.id), 'Inscription reference'), crew, action].filter(Boolean).join(' · '),
  };
}

export function bagSocketedSupportTooltip(this: UI, el: HTMLElement, seat: Seat): TooltipContent | null {
  const uid = Number(el.dataset.itemUid), socket = Number(el.dataset.socket);
  const item = seat.meta.items.find(i => i.uid === uid);
  const gem = item ? bagSkillSupport(item, socket) : null;
  return gem ? {
    title: esc(gem.def.name) + ' · Lv ' + gem.level,
    description: supportDescription(gem.def) + supportRollHtml(gem.def, gem.rolled),
    meta: inspectionLink(supportReferenceKey(gem.def.id), 'Inscription reference') + ' · ' + (item ? `Inscribed in ${esc(item.name)} · click, right-click, or drag to move` : 'Inscribed in stored art'),
  } : null;
}

function inscriptionCapacityLabel(this: UI, filledSockets: number, totalSockets: number, graftCount = 0): string {
  const parts: string[] = [];
  if (totalSockets > 0) parts.push(`${filledSockets}/${totalSockets} slot${totalSockets === 1 ? '' : 's'}`);
  if (graftCount > 0) parts.push(`${totalSockets > 0 ? '+' : ''}${graftCount} graft${graftCount === 1 ? '' : 's'}`);
  return parts.join(' · ');
}

/** Consolidated Linked Inscriptions block shared across the Hotbar, Arts
 *  rack seats, and Arts rows so hovering an Art compiles all supporting
 *  inscriptions, levels, rolled cuts, live counters, and effects in one spot. */
function linkedInscriptionsHtml(this: UI, actor: Actor, inst: SkillInstance, inspectable: boolean, seat?: Seat): { html: string; hasRows: boolean } {
  const world = this.getWorld();
  const marks = supportMarks(world, actor, inst);
  const dormantWorn = (seat?.wornGrafts ?? []).filter(r => r.skillId === inst.def.id && r.state !== 'live');
  const filledSockets = inst.sockets.reduce((n, s) => n + (s ? 1 : 0), 0);
  const totalSockets = inst.sockets.length;
  if (!marks.length && !dormantWorn.length) {
    return { html: '', hasRows: false };
  }
  const gems = socketsWithGrafts(inst).filter((g): g is SupportInstance => !!g);
  const isSummon = inst.def.delivery.type === 'summon';
  const crew = isSummon ? (seat ? this.cachedSummonCrew(world, seat, inst) : world.summonCrewSkills(inst)) : undefined;
  const boardingOpen = crew ? crewBoardingOpen(inst) : false;
  let graftCount = 0;
  let linesHtml = '';
  for (let i = 0; i < marks.length; i++) {
    const mark = marks[i];
    if (mark.graft) graftCount++;
    const gem = gems[i]?.def.id === mark.id ? gems[i] : gems.find(g => g.def.id === mark.id);
    const def = SUPPORTS[mark.id] ?? gem?.def;
    const level = gem?.level;
    const served = def && crew && crewSkillsServed(def, inst, crew);
    const crewDetail = served && (boardingOpen
      ? 'Rides companion arts · ' + (served === 'unknowable' ? 'Depends on the raised creature' : served.map(skill => skill.name).join(', '))
      : 'Companion link dormant · Requires Resonance');
    const cap = supportCaption(mark), sep = cap.indexOf(' · ');
    const detail = sep >= 0 ? cap.slice(sep + 3) : '';
    const chamber = mark.useBank && mark.counter === 'chamber' ? chamberGroupHint(actor.skillChargeCap(inst)) : '';
    let text = mark.serving || !crewDetail ? detail : '';
    if (!mark.serving && supportBaseActive(def?.rollBase)) {
      const veinText = Object.values(resolveVein(def.rollBase, gem?.rolled)).map(r => r.line).join(' · ');
      if (veinText) text = text ? `${text} · ${veinText}` : veinText;
    }
    if (chamber) text = text ? `${text} · ${chamber}` : chamber;
    if (crewDetail) text = text ? `${text} · ${crewDetail}` : crewDetail;
    const descHtml = def
      ? (inspectable ? supportDescription(def) : esc(def.description))
      : '';
    const emblem = supportEmblemUrl(mark);
    const headName = inspectable && def ? inspectionLink(supportReferenceKey(def.id), mark.name) : esc(mark.name);
    linesHtml += '<div class="hotbar-support-detail" style="--ins-col:' + esc(mark.color) + '">'
      + '<span class="hotbar-grant-art">' + skillIconSvg(supportIconFace(mark), 26)
      + (emblem ? '<img alt="" width="15" height="15" decoding="async" src="' + emblem + '">' : '') + '</span>'
      + '<span><span class="tt-ins-head"><b>' + headName + '</b>'
      + (level !== undefined ? '<span class="tt-ins-lv">Lv ' + level + '</span>' : '')
      + (mark.graft ? '<span class="tt-ins-tag">Graft</span>' : '') + '</span>'
      + (descHtml ? '<span class="tt-ins-desc">' + descHtml + '</span>' : '')
      + (text ? '<span class="tt-ins-meta">' + esc(text) + '</span>' : '')
      + '</span></div>';
  }
  for (const r of dormantWorn) {
    const reason = r.state === 'duplicate'
      ? 'Dormant · already inscribed on this art'
      : 'Dormant · does not fit this art yet';
    const descHtml = inspectable ? supportDescription(r.def) : esc(r.def.description);
    const dormantName = inspectable ? inspectionLink(supportReferenceKey(r.def.id), r.def.name) : esc(r.def.name);
    linesHtml += '<div class="hotbar-support-detail is-dormant" style="--ins-col:#564d68">'
      + '<span class="hotbar-grant-art">' + skillIconSvg(supportIconFace(r.def), 26) + '</span>'
      + '<span><span class="tt-ins-head"><b>' + dormantName + '</b>'
      + '<span class="tt-ins-lv">Lv ' + r.level + '</span>'
      + '<span class="tt-ins-tag">Worn · dormant</span></span>'
      + '<span class="tt-ins-desc">' + descHtml + '</span>'
      + '<span class="tt-ins-meta">' + esc(reason) + '</span>'
      + '</span></div>';
  }
  const capLabel = inscriptionCapacityLabel.call(this, filledSockets, totalSockets, graftCount);
  return {
    html: '<div class="tt-inscriptions"><div class="tt-inscriptions-head"><span>Linked inscriptions</span>'
      + (capLabel ? '<span class="tt-inscriptions-cap">' + esc(capLabel) + '</span>' : '')
      + '</div>' + linesHtml + '</div>',
    hasRows: true,
  };
}

/** Matching consolidated Linked Inscriptions block for unequipped Art Memories
 *  in the bag or vendor shelf when they carry socketed inscriptions. */
function staticInscriptionsHtml(this: UI, sockets: readonly ({ def?: SupportInstance['def']; supportId?: string; level: number; rolled?: SupportRolled } | null)[],
    inspectable = true): string {
  const filled = sockets.filter((s): s is NonNullable<typeof s> => !!s);
  if (!filled.length) return '';
  let linesHtml = '';
  for (const s of filled) {
    const def = s.def ?? (s.supportId ? SUPPORTS[s.supportId] : undefined);
    const name = def?.name ?? s.supportId ?? 'Inscription';
    const col = def?.color ?? '#b8a2e8';
    const face = supportIconFace(def ?? { id: s.supportId ?? 'support', name });
    const descHtml = def
      ? (inspectable ? supportDescription(def) + supportRollHtml(def, s.rolled) : esc(def.description))
      : '';
    const staticName = inspectable && def ? inspectionLink(supportReferenceKey(def.id), name) : esc(name);
    linesHtml += '<div class="hotbar-support-detail" style="--ins-col:' + esc(col) + '">'
      + '<span class="hotbar-grant-art">' + skillIconSvg(face, 26) + '</span>'
      + '<span><span class="tt-ins-head"><b>' + staticName + '</b>'
      + '<span class="tt-ins-lv">Lv ' + s.level + '</span></span>'
      + (descHtml ? '<span class="tt-ins-desc">' + descHtml + '</span>' : '')
      + '</span></div>';
  }
  const capLabel = inscriptionCapacityLabel.call(this, filled.length, sockets.length, 0);
  return '<div class="tt-inscriptions" style="margin-top:6px;padding-top:5px;border-top:1px solid #3a3448">'
    + '<div class="tt-inscriptions-head"><span>Linked inscriptions</span>'
    + (capLabel ? '<span class="tt-inscriptions-cap">' + esc(capLabel) + '</span>' : '')
    + '</div>' + linesHtml + '</div>';
}

export function equippedSkillTooltip(this: UI, actor: Actor, inst: SkillInstance, extended: boolean, inspectable = true, seat?: Seat): TooltipContent {
  const d = inst.def;
  let sockSig = '';
  for (let i = 0; i < inst.sockets.length; i++) {
    const s = inst.sockets[i];
    sockSig += s ? `${s.def.id}@${s.level}:${s.rolled ? JSON.stringify(s.rolled) : ''},` : ',';
  }
  let graftSig = '';
  if (seat?.wornGrafts?.length) {
    for (let i = 0; i < seat.wornGrafts.length; i++) {
      const g = seat.wornGrafts[i];
      if (g.skillId === d.id) graftSig += `${g.def.id}@${g.level}:${g.state},`;
    }
  }
  const cacheKey = `${inspectable ? 1 : 0}|${seat?.id ?? ''}|${actor.id}|${d.id}|${inst.level}|${inst.rarity ?? ''}|${empowermentRank(inst)}|${extended ? 1 : 0}|${actor.level}:${actor.sheet.revision}|${inst.grantedBy ?? ''}|${inst.attunedForm ?? ''}|${sockSig}|${graftSig}|${inst.treeNodes?.join(',') ?? ''}`;
  if (cacheKey) {
    const hit = this.skillTipCache.get(cacheKey);
    if (hit) return hit;
  }
  const preview = previewSkill(actor, inst);
  const charge = chargeCostText.call(this, inst);
  // The tooltip's FIRST LINE names the picked branch (skill-mode trees,
  // §7 — at-a-glance identity beside the bar pip).
  const branch = treeSpentBranch(inst);
  const granted = inst.grantedBy ? ` · granted by ${esc(inst.grantedBy)}` : '';
  const linked = linkedInscriptionsHtml.call(this, actor, inst, inspectable, seat);
  const openSlotsNote = !linked.hasRows && inst.sockets.length > 0
    ? ` · 0/${inst.sockets.length} inscription${inst.sockets.length === 1 ? '' : 's'}` : '';
  let descBody: string;
  if (inspectable) {
    const allMechs = skillMechanics(d, inst);
    const matchedDesc = new Set<string>();
    const proseHtml = mechanicProse(d.description, allMechs, matchedDesc, skillReferenceKey(d.id));
    const shownRowTopics = new Set(preview.rows.filter(r => extended || r.group === 'headline').flatMap(previewMechanics));
    const extraPayloads = allMechs.filter(k =>
      !matchedDesc.has(k) && !shownRowTopics.has(k) && /^(?:skill|rule|status|charge)\//.test(k));
    descBody = proseHtml + (extraPayloads.length ? `<div class="tt-meta">${tooltipLinks(extraPayloads)}</div>` : '');
  } else {
    descBody = esc(d.description);
  }
  const built: TooltipContent = {
    title: `${inspectable ? inspectionLink(skillReferenceKey(d.id),skillInstanceName(inst)) : artName(d.id,skillInstanceName(inst))} — Lv ${inst.level}${branch ? ` · ${esc(branch.name)}` : ''}`,
    description: descBody
      + previewRowsHtml.call(this, preview.rows, extended, inspectable),
    meta: instanceBaseTags(inst).map(esc).join(' · ') + (charge ? ` · ${esc(charge)}` : '') + granted
      + (empowermentRank(inst) ? ` · ${empowermentPoints(inst)} empowerment passive-only points` : '')
      + openSlotsNote + linked.html,
    wide: linked.hasRows || (extended && preview.hasDetail),
  };
  if (cacheKey) {
    if (this.skillTipCache.size >= 128) {
      this.skillTipCache.delete(this.skillTipCache.keys().next().value!);
    }
    this.skillTipCache.set(cacheKey, built);
  }
  return built;
}

/** An item anywhere on a LOCAL seat — bag or doll (tooltips serve both).
 *  Seat-explicit for the couch lens; item uids are globally unique, so a
 *  wrong-seat miss is a null, never a mistaken identity. */
export function findItem(this: UI, uid: number, seat: Seat = this.getWorld().localSeat): ItemInstance | undefined {
  const m = seat.meta;
  // ONE address space: bag, doll and every side board (findCarried) …
  const carried = findCarried(m, uid);
  if (carried) return carried.item;
  // The counters' shelves: shelf gear (Memory pouches included) carries
  // the same rich tooltip (and the on-swap comparison against what you
  // wear) BEFORE you buy it — every counter's stock, one law.
  const w = this.getWorld();
  const stocks = [w.vendorStock, w.chandlerStock, w.descentStock];
  for (let s = 0; s < stocks.length; s++) {
    const arr = stocks[s];
    for (let i = 0; i < arr.length; i++) {
      const e = arr[i];
      if (e.kind === 'item' && e.item.uid === uid) return e.item;
    }
  }
  return undefined;
}

/** The candidate slots an UNWORN item could swap into that hold something
 *  today — the comparison targets. Worn items (and empty targets) compare
 *  against nothing: the plain card already reads as the whole story. */
function compareTargets(this: UI, item: ItemInstance, seat: Seat = this.getWorld().localSeat): { label: string; worn: ItemInstance }[] {
  const m = seat.meta;
  if (Object.values(m.equipped).some(i => i?.uid === item.uid)) return [];
  const base = ITEM_BASES[item.baseId];
  if (!base) return [];
  return slotsForCategory(base.category)
    .filter(s => m.equipped[s.id])
    .map(s => ({ label: s.label, worn: m.equipped[s.id]! }));
}

/** EXTENDED-HOVER comparison block: the hovered piece vs whatever fills
 *  each slot it could take (both rings, when both are worn). Rows derive
 *  from compareItemMods — the stat sheet's own folding — never from
 *  re-parsing tooltip text. */
function compareHtml(this: UI, item: ItemInstance, seat: Seat = this.getWorld().localSeat): string | null {
  const targets = compareTargets.call(this, item, seat);
  if (!targets.length) return null;
  const row = (r: ModCompareRow): string => {
    switch (r.kind) {
      case 'gain': return `<div style="color:#7ec8a0;font-size:10px">+ ${r.text}</div>`;
      case 'loss': return `<div style="color:#d05050;font-size:10px">− ${r.text}</div>`;
      case 'same': return `<div style="color:#7a7688;font-size:10px">= ${r.text}</div>`;
      case 'delta': {
        const up = (r.delta ?? 0) > 0;
        return `<div style="color:${up ? '#a8d8b8' : '#d8a8a8'};font-size:10px">${r.text}
          <span style="color:${up ? '#7ec8a0' : '#d05050'};font-size:9px;font-weight:bold">${esc(r.deltaText ?? '')}</span></div>`;
      }
    }
  };
  const sections = targets.map(t => {
    const rows = compareItemMods(item, t.worn, itemModifierText);
    return `<div style="color:#9a94a8;font-size:10px;margin-top:4px">vs ${esc(t.label)}:
        <span style="color:${ITEM_RARITIES[t.worn.rarity].color}">${esc(t.worn.name)}</span></div>
      ${rows.map(row).join('') || '<div style="color:#7a7688;font-size:10px">grants exactly the same lines</div>'}`;
  }).join('');
  return `<div style="border-top:1px dashed #4a4458;margin-top:6px;padding-top:3px">
    <div style="color:#c8a84b;font-size:9px;letter-spacing:1.2px">ON SWAP
      <span style="color:#6a6478;letter-spacing:0"> · green gained · red lost · = unchanged</span></div>
    ${sections}</div>`;
}

export function itemTooltip(this: UI, uid: number, extended?: boolean, seat: Seat = this.getWorld().localSeat, salv: 'break' | 'sell' | null = null, resolved?: ItemInstance): TooltipContent | null {
  const item = resolved
    ?? this.fastBagItem(seat.meta, uid)
    ?? this.findItem(uid, seat)
    ?? this.getWorld().bountyRewards.find(r => r.item.uid === uid)?.item
    ?? this.getWorld().bountyReceipt?.items.find(r => r.uid === uid)?.item
    ?? (seat === this.getWorld().localSeat && !this.getWorld().clientActionHook
      ? this.getWorld().account.reliquary.items.find(i => i.uid === uid) ?? seat.meta.stash?.items.find(i => i.uid === uid) : undefined);
  if (!item) return null;
  const world = this.getWorld();
  const hero = world.seatHero(seat);
  const st = this.getSettings();
  const inBag = seat.meta.items.includes(item);
  const isWorn = !inBag && Object.values(seat.meta.equipped).includes(item);
  const seatNote = !item.gem && !item.mem ? this.containerPane.tooltipNote(item) : null;
  const wornSig = !item.gem && !item.mem && extended
    ? Object.entries(seat.meta.equipped).map(([k, v]) => `${k}:${v?.uid ?? 0}`).join(',')
    : '';
  const gemSig = item.gem
    ? (item.gem.kind === 'support'
      ? `sup:${SUPPORTS[item.gem.supportId] ? this.supportCutKey(SUPPORTS[item.gem.supportId], item.gem.rolled) : item.gem.supportId}:${item.gem.level}:${this.artsLoadoutStamp(world, seat)}`
      : `s:${item.gem.skillId}:${item.gem.level}:${item.gem.rarity}:${empowermentRank(item.gem)}:${item.gem.sockets.map(s => s ? `${s.supportId}@${s.level}` : '').join(',')}`)
    : item.mem
      ? `m:${item.mem.length}`
      : `e:${item.rarity}:${item.craftedSockets ?? 0}:${item.sockets?.join(',') ?? ''}:${item.affixes.length}:${seatNote?.text ?? ''}:${wornSig}`;
  const attrsSig = ATTRIBUTE_IDS.map(a => seat.meta.attrs[a] ?? 0).join(':');
  const cacheKey = `${seat.id}|${item.uid}|${item.locked ? 1 : 0}|${inBag ? 1 : isWorn ? 2 : 0}|${salv ?? ''}|${extended ? 1 : 0}|${hero.level}:${hero.sheet.revision}|${attrsSig}|${this.lockGestureText()}|${st.tooltipDetail}|${gemSig}`;
  const cached = this.itemTipCache.get(cacheKey);
  if (cached && cached.item === item) return cached.tip;
  const tip = buildItemTooltipUncached.call(this, item, extended, seat, salv);
  if (this.itemTipCache.size >= 192) {
    this.itemTipCache.delete(this.itemTipCache.keys().next().value!);
  }
  this.itemTipCache.set(cacheKey, { item, tip });
  return tip;
}

function buildItemTooltipUncached(this: UI, item: ItemInstance, extended: boolean | undefined, seat: Seat, salv: 'break' | 'sell' | null): TooltipContent | null {
  // THE RESIDENCE (M1): a gem wrapper's card speaks the gem, not the steel.
  if (item.gem) return this.gemItemTooltip(item, seat, salv);
  // THE STONE (M2): the pouch's card speaks the composition.
  if (item.mem) return memTooltip.call(this, item, salv);
  const d = describeItem(item, inspectedItemModifier, true);
  const lines: string[] = [`<div style="color:#9a94a8;font-size:10px">${esc(d.baseLine)}</div>`];
  // THE CONTAINER FABRIC: a piece some side board takes says where it
  // stands and whether it speaks (seated = live; in the pack = silent).
  const seatNote = this.containerPane.tooltipNote(item);
  if (seatNote) lines.push(`<div style="color:${esc(seatNote.color)};font-size:10px">${esc(seatNote.text)}</div>`);
  if (item.questId) {
    const prompt = this.getWorld().questDefOf(item.questId)?.turnIn?.prompt;
    lines.unshift(`<div style="color:#e8c87a">${esc(prompt ?? 'Return this item to its quest giver.')}</div>`);
    // Even with the salvage tool armed, quest items are never for sale.
    salv = null;
  }
  if (item.locked) {
    lines.unshift(`<div style="color:#c8a84b">🔒 Locked — it stays: no salvage, no drop, no sort (${esc(this.lockGestureText())} to unlock)</div>`);
  } else if (salv && item.relicKey && !this.getWorld().canRetireRelics(seat)) {
    lines.unshift('<div>Account Relics can be sold or salvaged in your own hosted journey.</div>');
  } else if (salv) {
    const breakLine = this.fastBagItem(seat.meta, item.uid) !== undefined
      ? `<div style="color:#e8c87a;font-weight:bold">${salv === 'sell'
        ? `⚙ Click to sell for ${this.essCostText(sellItemYield(item))}`
        : `⚒ Click to break into ${this.essCostText(salvageItemYield(item))}`}</div>`
      : Object.values(seat.meta.equipped).some(i => i?.uid === item.uid)
        ? `<div style="color:#8a8678">${salv === 'sell'
          ? '⚙ Worn — take it off before the wheel can touch it'
          : '⚒ Worn — take it off before the hammer can touch it'}</div>`
        : ''; // a counter's ware — neither tool has a claim on it
    if (breakLine) lines.unshift(breakLine);
  }
  // Item-own defenses; locally-augmented values tint affix-blue (the same
  // "modified" language PoE speaks — base-white vs touched-blue).
  for (const s of d.defense) lines.push(`<div class="tt-mod-row" style="color:${s.augmented ? '#8fa3e8' : '#e0d8c8'}">${s.text}</div>`);
  for (const s of d.implicit) lines.push(`<div class="tt-mod-row" style="color:#b8a8e0">${s}</div>`);
  for (const a of d.affix) {
    const isExalt = a.tag.startsWith('EXALT');
    const isSealed = a.tag.startsWith('SEALED');
    const isExq = !isExalt && a.tag.startsWith('EX');
    const isCraft = a.tag.startsWith('CRAFT');
    const lineCol = isExalt ? '#f2c67d' : isSealed ? '#c8b89a' : isCraft ? '#b8d4e8' : '#8fa3e8';
    const tagCol = isExalt ? '#e69cff' : isSealed ? '#b89c6f' : isExq ? '#7ab4ff' : isCraft ? '#d4b475' : '#5a5668';
    const tagRule = isExalt ? 'rule/exaltedAffix'
      : isSealed ? 'rule/sealedAffix'
      : isExq ? 'rule/exquisiteAffix'
      : isCraft ? 'rule/craftedAffix' : '';
    const tagHtml = tagRule ? inspectionLink(tagRule, a.tag) : esc(a.tag);
    lines.push(`<div class="tt-mod-row" style="color:${lineCol}">${a.text}
      <span style="color:${tagCol};font-size:9px;font-weight:bold">${tagHtml}</span></div>`);
  }
  for (const s of d.unique) lines.push(`<div class="tt-mod-row" style="color:#e8a878">${s}</div>`);
  if (d.sockets) {
    for (const s of d.sockets) {
      lines.push(`<div><span style="color:${esc(s.color)}">${esc(s.glyph)}</span>
        <span style="color:#9a94a8;font-size:10px">${s.line}</span></div>`);
    }
  }
  if (d.epitaph) {
    lines.push(`<div style="color:#ffd700;font-weight:bold;margin-top:4px;letter-spacing:1px">✦ ${esc(d.epitaph.name)}</div>`);
    for (const s of d.epitaph.lines) lines.push(`<div style="color:#ffe9a8">${s}</div>`);
    if (d.epitaph.flavor) lines.push(`<div style="color:#8a7a5a;font-style:italic">${esc(d.epitaph.flavor)}</div>`);
  }
  if (d.flavor) lines.push(`<div style="color:#8a7a5a;font-style:italic;margin-top:4px">${esc(d.flavor)}</div>`);
  // Full tooltipDetail includes the comparison immediately; the compact
  // card points to the preference without promising a timed expansion.
  let compareHint = '';
  if (extended) {
    const cmp = compareHtml.call(this, item, seat);
    if (cmp) lines.push(cmp);
  } else if (compareTargets.call(this, item, seat).length) {
    compareHint = ' · <span style="color:#c8a84b">full comparison in Options</span>';
  }
  // THE LEVEL LINE (her ask 2026-09-05): the requirement wears the attribute
  // requirements' own two colours — green met, RED unmet with the hero's
  // level beside it — so a refused equip explains itself before the press
  // (the engine's equipItem gate reads the same itemLevelReq).
  const req = itemLevelReq(item);
  const heroLevel = this.getWorld().seatHero(seat).level;
  const reqHtml = heroLevel >= req
    ? `<span style="color:#6fc06f">Requires Level ${req}</span>`
    : `<span style="color:#d05050">Requires Level ${req} — you are ${heroLevel}</span>`;
  return {
    title: `<span style="color:${esc(d.color)}">${d.epitaph ? `${esc(d.epitaph.name)}: ` : ''}${esc(d.title)}</span>`,
    description: lines.join(''),
    meta: `${reqHtml} · ${esc(ITEM_RARITIES[item.rarity].label)}${compareHint}`,
  };
}

/** THE POUCH CARD (skill-items M2/M3, §3b): precision only — kind, total,
 *  the composition's top groups, newest marked; the gesture hints. Serves
 *  both pouch kinds off MEMORY_KINDS (the Preformed card names its facet
 *  law — skills only, the choice interposes at the recall). */
function memTooltip(this: UI, item: ItemInstance, salv: 'break' | 'sell' | null = null): TooltipContent | null {
  const units = item.mem!;
  const kind = memoryKindOf(item) ?? 'rough';
  const k = MEMORY_KINDS[kind];
  const groups = memoryGroups(units);
  const dropperName = (d: string): string =>
    memoryProvenanceLabel(d, MONSTERS[d]?.name);
  const lines: string[] = [];
  if (item.locked) {
    lines.push(`<div style="color:#c8a84b">🔒 Locked — it stays: no salvage, no drop, no sort (${esc(this.lockGestureText())} to unlock)</div>`);
  }
  lines.push(`<div data-memory-purpose style="color:#d8cce8;font-size:11px;line-height:1.5;margin:4px 0">${esc(k.recallDescription)}</div>`);
  lines.push(`<div style="color:#9a94a8;font-size:10px">${esc(k.rewardLabel)} · <span style="color:${k.color}">×${units.length} held</span></div>`);
  const top = groups.slice(0, MEMORY_CFG.tooltipGroups);
  for (const g of top) {
    // THE PROMISE reads on the card: a pinned group names the gem it is
    // sealed to (the boss's specific spoil, arriving as a stone).
    const pinDef = g.pin ? (g.pin.k === 'skill' ? SKILLS[g.pin.id] : SUPPORTS[g.pin.id]) : undefined;
    const pinNote = g.pin
      ? ` <span style="color:${pinDef?.color ?? '#c8a84b'}">— ${MEMORY_CFG.strings.pinned} ${esc(pinDef?.name ?? g.pin.id)}</span>`
      : '';
    lines.push(`<div style="color:#c8bce0;font-size:10px">×${g.count} — ${esc(dropperName(g.d))}${pinNote}</div>`);
  }
  if (groups.length > top.length) {
    const rest = groups.length - top.length;
    lines.push(`<div style="color:#5a5668;font-size:10px">…and ${rest} other ${rest === 1 ? 'kind' : 'kinds'}</div>`);
  }
  lines.push(`<div style="color:#8a8678;font-size:10px">newest: ${esc(dropperName(units[units.length - 1].d))}</div>`);
  // THE COUNTER'S BUY-BACK: under the armed wheel the card prices the
  // WHOLE stack (the engine's own sellMemoryYield) and says whether the
  // sale prompt stands between the click and the sale; the bench's hammer
  // says plainly that it has no use for potential.
  if (!item.locked && salv === 'sell') {
    const pay = sellMemoryYield(kind, units.length);
    lines.unshift(`<div style="color:#e8c87a;font-weight:bold">⚙ Click to sell the whole stack (×${units.length}) for ${this.essCostText(pay)}${this.memorySalePromptDue(item) ? ' — a prompt confirms first' : ''}</div>`);
  } else if (!item.locked && salv === 'break') {
    lines.unshift('<div style="color:#8a8678">⚒ The bench has no use for memories — recall them, or sell the stack at a scrap counter</div>');
  }
  lines.push(`<div style="color:#c8a84b;font-size:10px;margin-top:3px">right-click (or double-click) opens the Recall · ${esc(this.lockGestureText())} locks it · shift-click drops the stack whole</div>`);
  return {
    title: `<span style="color:${esc(k.color)}">${esc(k.name)}</span>`,
    description: lines.join(''),
    meta: `×${units.length} · each unit sealed at its drop`,
  };
}

function resolveVendorWare(this: UI, key: string): { vendor: VendorDef; entry: VendorEntry } | null {
  const colon = key.indexOf(':');
  if (colon < 0) return null;
  const vid = key.slice(0, colon);
  const v = VENDORS.find(x => x.id === vid);
  if (!v) return null;
  const e = v.stock(this.getWorld())[Number(key.slice(colon + 1))];
  return e ? { vendor: v, entry: e } : null;
}

/** THE COUNTER FOOTER (2026-09-11, her report — gear and pouches spoke no
 *  cost, only the gem card did): the tail EVERY ware's card ends on, gem
 *  card and item card alike — the reserve state, the entry lock, then
 *  "click to buy — price" (red-noted when the seat at the counter cannot
 *  pay). One helper, so a price reads the same words on every tile of
 *  the glass. Keyed "<vendorId>:<stockIdx>", resolved off the LIVE stock. */
function vendorWareFooter(this: UI, key: string): string[] {
  const found = resolveVendorWare.call(this, key);
  if (!found) return [];
  const { vendor: v, entry: e } = found;
  const world = this.getWorld();
  const price = v.priceOf(world, e);
  const seat = this.panelSeat(this.vendorMenu);
  const priceHtml = (price.essences ?? []).map(c => this.essCostText(c)).join(' + ');
  const afford = (price.essences ?? []).every(c => world.canAffordEssence(seat, c));
  const heldRow = v.holds?.locks ? world.vendorEntryHold(world.vendorHoldKey(v), e) : undefined;
  const entryLock = v.entryLock?.(world, e) ?? null;
  const lines: string[] = [];
  if (heldRow) {
    lines.push(`<div style="color:#7fe0d8;font-size:10px">${heldRow.commission ? "the standing order's find — reserved for you" : 'reserved — rides every restock until bought or released'}</div>`);
  }
  if (entryLock) lines.push(`<div style="color:#8a8678;font-size:10px">🔒 ${esc(entryLock)}</div>`);
  lines.push(`<div style="color:#e8c87a;font-size:10px;margin-top:3px">click to buy — ${priceHtml}${afford ? '' : '<span style="color:#d05050"> · not enough essence</span>'}</div>`);
  return lines;
}

/** THE COUNTER'S ITEM CARD: the ordinary item card (the steel, or the
 *  pouch's composition) ending on THE COUNTER FOOTER when the tile names
 *  its ware (data-vware); a card for anything else is the plain card. */
export function vendorWareTooltip(this: UI, uid: number, extended: boolean | undefined, wareKey: string | undefined): TooltipContent | null {
  const resolved = wareKey ? resolveVendorWare.call(this, wareKey) : null;
  const stockItem = resolved?.entry.kind === 'item' && resolved.entry.item.uid === uid ? resolved.entry.item : undefined;
  const tip = this.itemTooltip(uid, extended, this.panelSeat(this.vendorMenu), null, stockItem);
  if (!tip || !wareKey) return tip;
  return { ...tip, description: tip.description + vendorWareFooter.call(this, wareKey).join('') };
}

/** THE COUNTER GEM CARD (skill-items M3 — the one shelf's 1×1 gem tiles):
 *  the LIVE stock entry's card, resolved by "<vendorId>:<idx>" at hover
 *  time — kind label per walk-1, rarity/level/tags, the price, and the
 *  reserve/lock state. The glass tile is too small to speak; this card
 *  is its voice (the old gem-tab list rows retired with the fold). */
export function vendorGemTooltip(this: UI, key: string, extended = false): TooltipContent | null {
  const found = resolveVendorWare.call(this, key);
  if (!found || found.entry.kind === 'item') return null;
  const e = found.entry;
  const world = this.getWorld();
  const buyer = this.panelSeat(this.vendorMenu);
  const overview = this.gemOverviewTooltip(e.kind, e.kind === 'skill' ? e.inst.def.id : e.gem.def.id, buyer);
  if (!overview) return null;
  const lines: string[] = [];
  let wide = false;
  if (e.kind === 'skill') {
    const r = SKILL_RARITIES[e.inst.rarity ?? 'common'];
    lines.push(`<div style="color:#9a94a8;font-size:10px">Art Memory · <span style="color:${esc(r.color)}">${esc(r.label)}</span> · Lv ${e.inst.level} · ${e.inst.sockets.length} inscription slot${e.inst.sockets.length === 1 ? '' : 's'}</div>`);
    lines.push(overview.description);
    const preview = previewSkill(buyer.actor, e.inst);
    lines.push(previewRowsHtml.call(this, preview.rows, extended));
    const socketedHtml = staticInscriptionsHtml.call(this, e.inst.sockets, true);
    if (socketedHtml) lines.push(socketedHtml);
    wide = !!socketedHtml || (extended && preview.hasDetail);
    // THE BUYER'S READ (2026-09-11, her ask): the attribute gates the
    // counter glass kept quiet — judged against the seat AT the counter
    // (the couch lens), in the bag card's own colours, with the engine's
    // one shortfall line when the build falls short. A player knows
    // whether the gem will cast BEFORE the essence changes hands.
    const issue = world.attributeIssue(e.inst.def.id, buyer);
    if (issue) {
      const why = attributeRequirementText(e.inst.def.requirements, issue.missing);
      lines.push(`<div style="color:#ffad97;font-size:11px">${esc(why)} You can still buy this Art and learn it later.</div>`);
    }
  } else {
    lines.push(`<div style="color:#9a94a8;font-size:10px">Inscription Memory · Lv ${e.gem.level}</div>`);
    lines.push(overview.description);
    lines.push(supportRollHtml(e.gem.def,e.gem.rolled));
    lines.push(this.cachedSupportCompatibilityHtml(world, buyer, e.gem));
  }
  lines.push(...vendorWareFooter.call(this, key));
  const name = e.kind === 'skill' ? skillInstanceName(e.inst) : e.gem.def.name;
  const col = e.kind === 'skill' ? SKILL_RARITIES[e.inst.rarity ?? 'common'].color : e.gem.def.color;
  return {
    title: `<span style="color:${esc(col)}">${esc(name)}</span>`,
    description: lines.join(''),
    meta: e.kind === 'skill'
      ? inspectionLink(skillReferenceKey(e.inst.def.id), 'Art reference')
      : inspectionLink(supportReferenceKey(e.gem.def.id), 'Inscription reference'),
    wide,
  };
}

/** Definition-level card shared by shelf gems and commission choices. Reads
 *  the catalog directly: browsing never requires owning/learning the gem,
 *  and an unfilled order never pretends to have a rolled level or sockets. */
export function gemOverviewTooltip(this: UI, kind: string | undefined, id: string | undefined, seat: Seat): TooltipContent | null {
  if (!id) return null;
  const skill = kind === 'skill' ? SKILLS[id] : undefined;
  const def = skill ?? (kind === 'support' ? SUPPORTS[id] : undefined);
  if (!def) return null;
  return {
    title: `<span style="color:${esc(def.color)}">${esc(def.name)}</span>`,
    description: `<div>${skill ? linkedDescription(skill.description,skillMechanics(skill)) : supportDescription(SUPPORTS[id])}</div>` + (skill
      ? `<div style="color:#8a8678;font-size:10px">${skill.tags.map(esc).join(' · ')}</div>${requirementsLine.call(this, skill, seat)}` : ''),
    meta: skill ? inspectionLink(skillReferenceKey(skill.id), 'Art Memory') : inspectionLink(supportReferenceKey(def.id), 'Inscription Memory'),
  };
}

/** "Requires: STR 10, INT 8" — each attribute gate coloured by whether
 *  THIS seat's build clears it (green met, red short; 'none' when the
 *  skill asks nothing). The ONE requirements line the bag card and the
 *  counter glass share, so a gem reads the same before and after it is
 *  bought. The verdict itself is the engine's (World.reqShortfall); this
 *  only colours the gates. */
function requirementsLine(this: UI, def: SkillDef, seat: Seat): string {
  const m = seat.meta;
  const reqText = def.requirements
    ? Object.entries(def.requirements).map(([a, n]) => {
        const met = (m.attrs[a as AttributeId] ?? 0) >= (n ?? 0);
        return `<span style="color:${met ? '#6fc06f' : '#d05050'}">${inspectionLink('attr/'+a,ATTRIBUTES[a as AttributeId].short)} ${n}</span>`;
      }).join(', ')
    : 'none';
  return `<div style="color:#9a94a8;font-size:10px">Requires: ${reqText}</div>`;
}

/** THE MEMORY CARD (skill-items M1): the gem wrapper's tooltip — kind
 *  label per walk-1 ("Skill Memory"/"Support Memory"), the gem's own
 *  rarity/level/sockets/requirements, the armed salvage lane's price, and
 *  the gesture hints. Every line derives live from the payload + defs. */
export function gemItemTooltip(this: UI, item: ItemInstance, seat: Seat, salv: 'break' | 'sell' | null): TooltipContent | null {
  const world = this.getWorld();
  const m = seat.meta;
  const lines: string[] = [];
  const inBag = this.fastBagItem(m, item.uid) !== undefined;
  if (item.locked) {
    lines.push(`<div style="color:#c8a84b">🔒 Locked — it stays: no salvage, no drop, no sort (${esc(this.lockGestureText())} to unlock)</div>`);
  }
  const sp = skillGemPayloadOf(item);
  if (sp) {
    const def = SKILLS[sp.skillId];
    if (!def) return null;
    const r = SKILL_RARITIES[sp.rarity];
    if (!item.locked && salv && inBag) {
      const inst = skillOfGemItem(item);
      const y = inst ? (salv === 'sell' ? sellSkillYield(inst) : salvageSkillYield(inst)) : null;
      lines.unshift(`<div style="color:#e8c87a;font-weight:bold">${salv === 'sell' ? '⚙' : '⚒'} ${y
        ? `Click to ${salv === 'sell' ? 'sell for' : 'break into'} ${this.essCostText(y)}`
        : `the granted spark ${salv === 'sell' ? 'sells for' : 'breaks into'} NOTHING — a click still deletes it`}</div>`);
    }
    // THE SKILL SHOWCASE (src/showcase/host.ts), seated here for now: this gem
    // as it would cast, at its own level with its own supports.
    lines.push(skillShowcaseMarkup({ skillId: sp.skillId, level: sp.level,
      supports: sp.sockets.flatMap(s => s ? [{ id: s.supportId, level: s.level }] : []) }, { width: 258 }));
    lines.push(`<div style="color:#9a94a8;font-size:10px">Art Memory · <span style="color:${esc(r.color)};font-weight:bold">${esc(r.label)}</span> · ${sp.sockets.length} inscription slot${sp.sockets.length === 1 ? '' : 's'}${sp.granted ? ' · <span style="color:#8a8678">granted</span>' : ''}</div>`);
    lines.push(`<div style="color:#8a8678;font-size:10px">${def.tags.map(esc).join(' · ')}</div>`);
    lines.push(`<div>${linkedDescription(def.description,skillMechanics(def))}</div>`);
    if (empowermentRank(sp)) lines.push(`<div style="color:#e8b878">${empowermentPoints(sp)} passive-only point${empowermentPoints(sp) === 1 ? '' : 's'} from empowerment${hasEmpowermentPassive(def) ? '' : ' · banked until this art has a passive slot'}</div>`);
    const socketedHtml = staticInscriptionsHtml.call(this, sp.sockets, true);
    if (socketedHtml) lines.push(socketedHtml);
    lines.push(requirementsLine.call(this, def, seat));
    if (inBag && !salv) {
      // THE ONE-COPY LAW: a copy of a known skill reads the same gesture
      // as any other tile — the drop swaps the knownCopy out to the bag
      // (shown by the seat lighting and the landing, never told here).
      lines.push('<div style="color:#c8a84b;font-size:10px;margin-top:3px">drag onto a rack seat (ARTS flap) to learn · right-click or double-click = first free seat</div>');
    }
    return {
      title: `<span style="color:${esc(r.color)}">${esc(skillInstanceName({ def, ...sp }))}</span> <span style="color:#ffd700;font-size:11px">Lv ${sp.level}</span>`,
      description: lines.join(''),
      meta: `${inspectionLink(skillReferenceKey(def.id), 'Art Memory')} · ${esc(r.label)}`,
      wide: !!socketedHtml,
    };
  }
  const gp = supportGemPayloadOf(item);
  if (!gp) return null;
  const def = SUPPORTS[gp.supportId];
  if (!def) return null;
  if (!item.locked && salv && inBag) {
    const gem = supportOfGemItem(item);
    const y = gem ? (salv === 'sell' ? sellSupportYield(gem) : salvageSupportYield(gem)) : null;
    if (y) {
      lines.unshift(`<div style="color:#e8c87a;font-weight:bold">${salv === 'sell' ? '⚙' : '⚒'} Click to ${salv === 'sell' ? 'sell for' : 'break into'} ${this.essCostText(y)}</div>`);
    }
  }
  lines.push('<div style="color:#9a94a8;font-size:10px">Inscription Memory</div>');
  lines.push(`<div>${supportDescription(def)}</div>`);
  // THE CUT (the support base): the chase item must READ in the bag —
  // the rolled block is the gem's whole identity, shown before any
  // socket choice is made. Blob-less copies read the canonical cut.
  if (supportBaseActive(def.rollBase)) {
    lines.push(supportRollHtml(def,gp.rolled));
    lines.push('<div style="color:#9a94a8;font-size:10px">Cut once at the vein — fixed forever. Read it before you choose its art.</div>');
  }
  lines.push(this.cachedSupportCompatibilityHtml(world, seat, { def, rolled: gp.rolled }));
  if (inBag && !salv) {
    lines.push('<div style="color:#c8a84b;font-size:10px;margin-top:3px">drag onto an art in the ARTS flap to inscribe it</div>');
  }
  return {
    title: `<span style="color:${esc(def.color)}">${esc(def.name)}</span> <span style="color:#ffd700;font-size:11px">Lv ${gp.level}</span>`,
    description: lines.join(''),
    meta: inspectionLink(supportReferenceKey(def.id), 'Inscription Memory'),
  };
}

/** Vestige card — the per-category grant table derives LIVE from the def,
 *  so every copy reads identically and retunes never stale. */
export function vestigeTooltip(this: UI, id: string): TooltipContent | null {
  const v = VESTIGES[id];
  if (!v) return null;
  const rows = Object.entries(v.effects).map(([cat, lines]) =>
    `<div><span style="color:#9a94a8;font-size:10px;text-transform:capitalize">${esc(cat === 'default' ? 'elsewhere' : cat)}:</span>
      ${(lines ?? []).map(modifierHtml).join(' · ')}</div>`).join('');
  return {
    title: `<span style="color:${esc(v.color)}">${esc(v.glyph)} ${esc(v.name)}</span>`,
    description: rows,
    meta: 'Drag onto a socket: consumed on inlay; overwriting destroys the old vestige. Exact sequences on WHITE gear awaken Epitaphs.',
  };
}

/** Class-select starting-skill chip tooltip (name + quick description + inspectable effects). */
export function classSkillTooltip(this: UI, skillId: string): TooltipContent | null {
  const def = SKILLS[skillId];
  if (!def) return null;
  const costParts: string[] = [];
  if (def.manaCost > 0) costParts.push(`${def.manaCost} mana`);
  if (def.lifeCost) costParts.push(`${def.lifeCost} life`);
  if (def.useTime > 0) costParts.push(`${def.useTime}s cast`);
  if (def.cooldown > 0) costParts.push(`${def.cooldown}s cooldown`);
  const statsLine = costParts.length ? `<div style="color:#b8b0c8;font-size:10px;margin-top:4px">${esc(costParts.join(' · '))}</div>` : '';
  return {
    title: esc(def.name),
    description: linkedDescription(def.description, skillMechanics(def)) + statsLine,
    meta: [inspectionLink(skillReferenceKey(def.id), 'Art reference'), ...def.tags.map(esc)].join(' · '),
  };
}
