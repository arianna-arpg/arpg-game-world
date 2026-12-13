import { CHOICE_GROUPS } from '../data/passiveChoices';
import { PASSIVE_NODES } from '../data/passives';
import { SKILLS } from '../data/skills';
import { SUPPORTS } from '../data/supports';
import { VESTIGES } from '../data/vestiges';
import { CHARGE_DEFS, chargeSingularLabel } from '../engine/charges';
import { resistValue } from '../engine/damage';
import { formatModLine } from '../engine/items';
import {
  instanceMods, makeSkillInstance, skillContextTags, supportFitsInstOrCrew, supportMaxLevel,
  type SkillInstance,
} from '../engine/skills';
import {
  ATTRIBUTES, DAMAGE_TYPES, STAT_DEFS, addedDamageStat, conversionStat, extraAsStat,
  type AttributeId, type DamageType,
} from '../engine/stats';
import { STATUS_DEFS } from '../engine/status';
import { treeGraph } from '../engine/skilltree';
import type { Seat, World } from '../engine/world';
import { isSkillUnlockedForDrop } from '../meta/account';
import { codexSkillIds } from '../meta/codex';
import { mechanicTitle, mechanicTopic, skillMechanics, skillReferenceKey, supportTopics } from '../meta/mechanics';
import { skillIconSvg, supportIconFace } from '../render/skillIcons';
import { esc } from './dom';
import { inspectionLink } from './inspectableTooltips';
import { mechanicLinks, mechanicProse, mechanicTextRenderer, mechanicTooltip, modifierHtml, supportDescription, supportRollHtml } from './mechanicReference';
import { tooltipSource, type TooltipContent } from './tooltip';

const RES_BY_STAT: Readonly<Record<string, DamageType>> = {
  fireRes: 'fire', coldRes: 'cold', lightningRes: 'lightning', chaosRes: 'chaos',
};

const cleanNum = (v: number, digits = 1): string => String(Number(v.toFixed(digits)));
const pctNum = (v: number, digits = 0): string => `${cleanNum(v * 100, digits)}%`;

const UBIQUITOUS_ART_TOPICS = new Set<string>([
  'basis', 'conversion', 'stat/damage', 'stat/attackSpeed', 'stat/castSpeed',
  'stat/cooldownRecovery', 'stat/aoeRadius', 'stat/effectDuration', 'stat/manaCost',
]);

let cachedMechanicSkills: Map<string, string[]> | undefined;
function getMechanicPlayerSkills(): Map<string, string[]> {
  if (cachedMechanicSkills) return cachedMechanicSkills;
  const index = new Map<string, string[]>();
  const add = (mKey: string, sid: string) => {
    if (UBIQUITOUS_ART_TOPICS.has(mKey) || mKey.startsWith('attr/')) return;
    let list = index.get(mKey);
    if (!list) index.set(mKey, list = []);
    if (!list.includes(sid)) list.push(sid);
  };
  for (const sid of codexSkillIds()) {
    const def = SKILLS[sid];
    if (!def) continue;
    for (const mk of skillMechanics(def)) add(mk, sid);
    if (def.cooldown > 8) add('rule/brewedReadiness', sid);
  }
  cachedMechanicSkills = index;
  return index;
}

function appendBuildArtLinks(
  key: string,
  kind: string,
  world: World,
  seat: Seat,
  pushLive: (label: string, html: string) => void,
): void {
  if (UBIQUITOUS_ART_TOPICS.has(key) || (kind !== 'charge' && kind !== 'status' && kind !== 'rule' && kind !== 'stat')) {
    return;
  }
  const learnedIds: string[] = [];
  for (const inst of seat.meta.knownSkills.values()) {
    const matches = (key === 'rule/brewedReadiness' && inst.def.cooldown > 8)
      || skillMechanics(inst.def, inst).includes(key);
    if (matches && !learnedIds.includes(inst.def.id)) learnedIds.push(inst.def.id);
  }
  if (learnedIds.length) {
    const links = learnedIds.slice(0, 5).map(sid => inspectionLink(skillReferenceKey(sid), SKILLS[sid]?.name ?? sid)).join(' · ');
    const more = learnedIds.length > 5 ? ` <span style="color:#8a8678">(+${learnedIds.length - 5} more)</span>` : '';
    pushLive('Your arts', links + more);
  }
  if (learnedIds.length < 4 && world.account) {
    const learnedSet = new Set(learnedIds);
    const candidates = (getMechanicPlayerSkills().get(key) ?? [])
      .filter(sid => !learnedSet.has(sid) && isSkillUnlockedForDrop(world.account, sid));
    if (candidates.length) {
      const links = candidates.slice(0, 5).map(sid => inspectionLink(skillReferenceKey(sid), SKILLS[sid]?.name ?? sid)).join(' · ');
      const more = candidates.length > 5 ? ` <span style="color:#8a8678">(+${candidates.length - 5} more)</span>` : '';
      pushLive('Unlocked arts', links + more);
    }
  }
}

export interface MechanicContextOpts {
  world?: World;
  seat?: Seat;
  source?: HTMLElement;
  parentKey?: string;
}

/** Resolve a live stat value formatted with the same units/caps as the Character Sheet. */
export function formatLiveSheetStat(
  statId: string,
  val: number,
  hero?: { sheet: { get: (id: string) => number } } & Parameters<typeof resistValue>[0],
  isGlobal = true,
): string {
  const def = STAT_DEFS[statId];
  if (!def) return cleanNum(val, 2);
  const resType = RES_BY_STAT[statId];
  if (resType && hero && isGlobal) {
    const eff = resistValue(hero, resType);
    const base = `${Math.round(eff * 100)}%`;
    return val > eff + 0.0001 ? `${base} (${Math.round(val * 100)}% uncapped)` : base;
  }
  if (def.percent || def.base === 1) return `${cleanNum(val * 100, Math.abs(val * 100) < 10 && Math.round(val * 100) !== Number((val * 100).toFixed(1)) ? 1 : 0)}%`;
  return cleanNum(val, 1);
}

function resolveOriginAnchor(source?: HTMLElement): HTMLElement | null {
  const active = tooltipSource();
  if (active && (!source || source.id === 'tooltip' || source.contains(active) || document.getElementById('tooltip')?.isConnected)) {
    if (active.isConnected) return active;
  }
  return source ?? null;
}

function resolveContextSkill(
  world: World | undefined,
  seat: Seat | undefined,
  source: HTMLElement | undefined,
  parentKey: string | undefined,
  anchor: HTMLElement | null,
): SkillInstance | undefined {
  if (!world || !seat) return undefined;
  let skillId: string | undefined;
  if (parentKey?.startsWith('skill/')) skillId = parentKey.slice(6);
  else if (parentKey?.startsWith('learned/')) skillId = parentKey.split('/')[1];
  else if (parentKey?.startsWith('form-skill/')) skillId = parentKey.slice(11);
  if (!skillId && anchor) {
    skillId = anchor.dataset.skillId;
    if (!skillId) {
      const treePane = anchor.closest<HTMLElement>('.skill-tree[id^="skill-tree-"]');
      if (treePane) skillId = treePane.id.slice('skill-tree-'.length);
    }
  }
  if (!skillId && source) {
    const treePane = source.closest<HTMLElement>('.skill-tree[id^="skill-tree-"]');
    if (treePane) skillId = treePane.id.slice('skill-tree-'.length);
    else {
      const sheetSelect = source.closest('#char-sheet')?.querySelector<HTMLSelectElement>('select[data-sheet-inspect]');
      if (sheetSelect && source.closest('[data-sheet-skill-slot]')) skillId = sheetSelect.value;
    }
  }
  if (!skillId || !SKILLS[skillId]) return undefined;
  const hero = world.seatHero(seat);
  return seat.meta.knownSkills.get(skillId) ?? world.heldSkillInst(hero, skillId) ?? makeSkillInstance(SKILLS[skillId]);
}

function resolveParentLabel(
  parentKey: string | undefined,
  source: HTMLElement | undefined,
  anchor: HTMLElement | null,
  seat: Seat | undefined,
): string | undefined {
  if (parentKey) {
    const direct = mechanicTitle(parentKey);
    if (direct) return `From ${direct}`;
    if (parentKey.startsWith('learned/')) {
      const sid = parentKey.split('/')[1];
      if (SKILLS[sid]) return `From ${SKILLS[sid].name}`;
    }
    if (parentKey.startsWith('form-skill/')) {
      const sid = parentKey.slice(11);
      if (SKILLS[sid]) return `From ${SKILLS[sid].name}`;
    }
    if (parentKey.startsWith('body/')) {
      const parts = parentKey.split('/');
      const sid = parts[3];
      if (sid && SKILLS[sid]) return `From ${SKILLS[sid].name}`;
    }
  }
  const el = anchor ?? source;
  if (!el) return undefined;
  const tip = el.dataset.tip;
  if (tip === 'pnode' && el.dataset.node && PASSIVE_NODES[el.dataset.node]) {
    return `From passive: ${PASSIVE_NODES[el.dataset.node].name}`;
  }
  if (tip === 'choice-opt' && el.dataset.choiceGroup && el.dataset.opt) {
    const opt = CHOICE_GROUPS[el.dataset.choiceGroup]?.options.find(o => o.id === el.dataset.opt);
    if (opt) return `From choice: ${opt.name}`;
  }
  if (tip === 'stnode' && el.dataset.node) {
    const pane = el.closest<HTMLElement>('.skill-tree[id^="skill-tree-"]');
    const sid = pane?.id.slice('skill-tree-'.length);
    const sk = sid ? SKILLS[sid] : undefined;
    const gn = sk ? treeGraph(sk)?.nodes.get(el.dataset.node) : undefined;
    if (sk && gn) return `From ${sk.name}: ${gn.node.name}`;
  }
  if ((tip === 'skill' || tip === 'cskill') && el.dataset.skillId && SKILLS[el.dataset.skillId]) {
    return `From art: ${SKILLS[el.dataset.skillId].name}`;
  }
  if (tip === 'socketed-support' && el.dataset.skillId && seat) {
    const inst = seat.meta.knownSkills.get(el.dataset.skillId) ?? seat.grantedInsts?.get(el.dataset.skillId);
    const gem = inst?.sockets[Number(el.dataset.socket)];
    if (gem) return `From inscription: ${gem.def.name}`;
  }
  if (tip === 'vestige' && el.dataset.vestigeId && VESTIGES[el.dataset.vestigeId]) {
    return `From vestige: ${VESTIGES[el.dataset.vestigeId].name}`;
  }
  if (tip === 'item' && el.dataset.itemUid && seat) {
    const uid = Number(el.dataset.itemUid);
    const item = seat.meta.items.find(i => i.uid === uid)
      ?? Object.values(seat.meta.equipped).find(i => i?.uid === uid);
    if (item) return `From ${item.name}`;
  }
  if (el.closest('#char-sheet')) return 'Character Sheet';
  return undefined;
}

/** Rich, succinct, context-preserving inspection card for any mechanic topic. */
export function contextualMechanicCard(key: string, opts: MechanicContextOpts = {}): TooltipContent | undefined {
  const entry = mechanicTopic(key);
  if (!entry) return undefined;

  const slash = key.indexOf('/');
  const kind = slash < 0 ? key : key.slice(0, slash);
  const id = slash < 0 ? '' : key.slice(slash + 1);

  const world = opts.world;
  const seat = opts.seat;
  const hero = world && seat ? world.seatHero(seat) : undefined;
  const anchor = resolveOriginAnchor(opts.source);
  const ctxInst = resolveContextSkill(world, seat, opts.source, opts.parentKey, anchor);
  const originLabel = resolveParentLabel(opts.parentKey, opts.source, anchor, seat);
  const tagSummary = entry.tags.slice(0, 2).join(' · ');
  const headerParts = [tagSummary, originLabel].filter(Boolean);
  const contextHeader = headerParts.length
    ? `<small class="inspect-context-source" style="display:block;color:#9a94a8;font-size:10px;margin-bottom:4px">${esc(headerParts.join(' · '))}</small>`
    : '';

  // Support Inscriptions get their own icon + color header and live art compatibility readout
  if (kind === 'support') {
    const sup = SUPPORTS[id];
    if (!sup) return mechanicTooltip(key);
    const liveCompatRows: string[] = [];
    if (world && seat && hero) {
      const candidates = [...seat.meta.knownSkills.values()];
      const fitting = candidates.filter(inst => supportFitsInstOrCrew(sup, inst, world.summonCrewSkills(inst)));
      const fitHtml = fitting.length
        ? fitting.slice(0, 6).map(inst => inspectionLink(skillReferenceKey(inst.def.id), inst.def.name)).join(' · ')
          + (fitting.length > 6 ? ` <span style="color:#8a8678">(+${fitting.length - 6} more)</span>` : '')
        : '<span style="color:#8a8678">None of your currently learned arts</span>';
      liveCompatRows.push(`<div><dt>Fits your arts</dt><dd>${fitHtml}</dd></div>`);
    }
    const modRows: string[] = [
      `<div><dt>Accepts</dt><dd>${esc(sup.requiresTags?.join(' · ') || 'Any art tag')}</dd></div>`,
    ];
    if (sup.excludeTags?.length) modRows.push(`<div><dt>Excludes</dt><dd>${esc(sup.excludeTags.join(' · '))}</dd></div>`);
    if (sup.mods.length) modRows.push(`<div><dt>At level 1</dt><dd>${sup.mods.map(modifierHtml).join(' · ')}</dd></div>`);
    if (sup.perLevel?.length) modRows.push(`<div><dt>Per additional level</dt><dd>${sup.perLevel.map(modifierHtml).join(' · ')}</dd></div>`);
    modRows.push(`<div><dt>Max trained level</dt><dd>${supportMaxLevel(sup)}</dd></div>`);
    const related = supportTopics(sup);
    return {
      title: `<span class="skill-reference-title"><span aria-hidden="true">${skillIconSvg(supportIconFace(sup), 22)}</span><span style="color:${esc(sup.color)}">${esc(sup.name)}</span></span>`,
      live: !!hero,
      description: contextHeader
        + `<p>${supportDescription(sup)}</p>`
        + supportRollHtml(sup)
        + `<dl class="inspect-values">${liveCompatRows.join('')}${modRows.join('')}</dl>`,
      meta: mechanicLinks(related),
    };
  }

  if (!hero || !seat || !world) {
    const base = mechanicTooltip(key);
    return base && contextHeader ? { ...base, description: contextHeader + base.description } : base;
  }

  const line = mechanicTextRenderer(entry.related);
  const prose = [entry.description, entry.detail].filter((s, i, a): s is string => !!s && a.indexOf(s) === i);
  const liveFacts: { label: string; html: string }[] = [];
  const pushLive = (label: string, html: string) => liveFacts.push({ label, html });
  const sTags = ctxInst ? skillContextTags(ctxInst) : undefined;
  const sExtra = ctxInst ? instanceMods(ctxInst) : undefined;

  if (kind === 'stat' && STAT_DEFS[id]) {
    const globalVal = hero.sheet.get(id);
    if (ctxInst) {
      const skillVal = hero.sheet.get(id, sTags, sExtra);
      if (Math.abs(skillVal - globalVal) > 0.0005) {
        pushLive(`With ${ctxInst.def.name}`, `<strong>${esc(formatLiveSheetStat(id, skillVal, hero, false))}</strong>`);
      }
    }
    pushLive('Your character', `<strong>${esc(formatLiveSheetStat(id, globalVal, hero, true))}</strong>`);
  } else if (kind === 'attr' && ATTRIBUTES[id as AttributeId]) {
    const adef = ATTRIBUTES[id as AttributeId];
    const total = seat.meta.attrs[id as AttributeId] ?? 0;
    const base = seat.meta.baseAttrs[id as AttributeId] ?? 0;
    const bonus = total - base;
    pushLive(`Your ${adef.label}`, `<strong>${total}</strong>${bonus > 0 ? ` <span style="color:#8a8678">(${base} base + ${bonus} bonus)</span>` : ''}`);
    if (total > 0 && adef.perPoint.length) {
      const granted = adef.perPoint.map(m => line(formatModLine(m, m.value * total))).join(' · ');
      pushLive('Total granted', granted);
    }
  } else if (kind === 'status' && STATUS_DEFS[id]) {
    const sdef = STATUS_DEFS[id];
    const activeOnHero = hero.statuses.find(s => s.id === id);
    if (activeOnHero) {
      const stacks = activeOnHero.stacks > 1 ? `${activeOnHero.stacks} stacks · ` : '';
      pushLive('Active on you', `<strong>${esc(stacks)}${cleanNum(Math.max(0, activeOnHero.remaining), 1)} s left</strong>`);
    }
    const durScale = ctxInst ? hero.sheet.get('effectDuration', sTags, sExtra) : hero.sheet.get('effectDuration');
    if (sdef.duration > 0) {
      pushLive(ctxInst && Math.abs(durScale - 1) > 0.005 ? `Duration (${ctxInst.def.name})` : 'Your effective duration',
        `<strong>${cleanNum(sdef.duration * durScale, 2)} s</strong>`);
    }
    if (sdef.stacking && sdef.maxStacks) {
      const bonusStacks = Math.round(ctxInst ? hero.sheet.get('ailmentStacks', sTags, sExtra) : hero.sheet.get('ailmentStacks'));
      if (bonusStacks !== 0) {
        pushLive('Your stack limit', `<strong>${Math.max(1, sdef.maxStacks + bonusStacks)}</strong>`);
      }
    }
    const applyId = 'apply_' + id;
    if (STAT_DEFS[applyId]) {
      const chance = ctxInst ? hero.sheet.get(applyId, sTags, sExtra) : hero.sheet.get(applyId);
      if (chance > 0.0005) {
        pushLive(ctxInst ? `Chance on hit (${ctxInst.def.name})` : 'Sheet chance on hit', `<strong>${pctNum(chance, 1)}</strong>`);
      }
    }
    const vsId = 'damageVs_' + id;
    if (STAT_DEFS[vsId]) {
      const vsBonus = ctxInst ? hero.sheet.get(vsId, sTags, sExtra) : hero.sheet.get(vsId);
      if (Math.abs(vsBonus) > 0.0005) {
        pushLive(`Damage vs ${sdef.label}`, `<strong>${vsBonus >= 0 ? '+' : ''}${pctNum(vsBonus, 1)}</strong>`);
      }
    }
  } else if (kind === 'charge' && CHARGE_DEFS[id]) {
    const cdef = CHARGE_DEFS[id];
    const sing = chargeSingularLabel(id);
    const cur = hero.charges.get(id) ?? 0;
    const cap = ctxInst ? hero.chargeCounterCap(id, ctxInst) : hero.chargeCapFor(id);
    if (cap > 0 || cur > 0) {
      pushLive('Your bank', `<strong>${cur} / ${Math.max(cur, cap)} ${Math.max(cur, cap) === 1 ? sing : cdef.label}</strong>${hero.isChargeDraining(id) ? ' · draining' : ''}`);
    }
    if (cur > 0 && cdef.perCharge?.length && (!cdef.modsWhileDraining || hero.isChargeDraining(id))) {
      pushLive('Current bonus', cdef.perCharge.map(m => line(formatModLine(m, m.value * cur))).join(' · '));
    }
    const regenPer10 = (cdef.regen ?? 0) + hero.sheet.get('chargeRegen_' + id);
    if (regenPer10 > 0.001) {
      pushLive('Your accrual', `1 every ${cleanNum(10 / regenPer10, 2)} s`);
    }
  } else if (kind === 'proc' && STAT_DEFS['proc_' + id]) {
    const chance = ctxInst ? hero.sheet.get('proc_' + id, sTags, sExtra) : hero.sheet.get('proc_' + id);
    if (chance > 0.0005) {
      pushLive(ctxInst ? `Trigger chance (${ctxInst.def.name})` : 'Your trigger chance', `<strong>${pctNum(chance, 1)}</strong>`);
    }
    if (STAT_DEFS['procPower_' + id]) {
      const pwr = ctxInst ? hero.sheet.get('procPower_' + id, sTags, sExtra) : hero.sheet.get('procPower_' + id);
      if (Math.abs(pwr - 1) > 0.005) pushLive('Your proc power', `<strong>${pctNum(pwr, 0)}</strong>`);
    }
  } else if (kind === 'combo') {
    if (STAT_DEFS['combo_' + id] && hero.sheet.get('combo_' + id) > 0) {
      pushLive('On your build', '<strong>Active</strong>');
    }
    pushLive('Your combo window', `<strong>${cleanNum(hero.sheet.get('comboWindow'), 2)} s</strong>`);
  } else if (kind === 'hit' && DAMAGE_TYPES.includes(id as DamageType)) {
    const dt = id as DamageType;
    const added = ctxInst ? hero.sheet.get(addedDamageStat(dt), sTags, sExtra) : hero.sheet.get(addedDamageStat(dt));
    if (added > 0.005) pushLive(`Added ${dt} damage`, `<strong>+${cleanNum(added, 1)}</strong>`);
    const penId = dt === 'physical' ? 'armorPen' : dt + 'Pen';
    if (STAT_DEFS[penId]) {
      const pen = ctxInst ? hero.sheet.get(penId, sTags, sExtra) : hero.sheet.get(penId);
      if (pen > 0.0005) pushLive(`${dt[0].toUpperCase() + dt.slice(1)} penetration`, `<strong>${pctNum(pen, 1)}</strong>`);
    }
  } else if (kind === 'conversion') {
    const activeConvs: string[] = [];
    for (const from of DAMAGE_TYPES) {
      for (const to of DAMAGE_TYPES) {
        if (from === to) continue;
        const cid = conversionStat(from, to);
        const v = ctxInst ? hero.sheet.get(cid, sTags, sExtra) : hero.sheet.get(cid);
        if (v > 0.0005) activeConvs.push(`${pctNum(v, 0)} ${from} → ${to}`);
      }
    }
    for (const to of DAMAGE_TYPES) {
      const eid = extraAsStat(to);
      const v = ctxInst ? hero.sheet.get(eid, sTags, sExtra) : hero.sheet.get(eid);
      if (v > 0.0005) activeConvs.push(`+${pctNum(v, 0)} extra as ${to}`);
    }
    if (activeConvs.length) {
      pushLive(ctxInst ? `Active (${ctxInst.def.name})` : 'Active on your build', esc(activeConvs.join(' · ')));
    }
  }

  appendBuildArtLinks(key, kind, world, seat, pushLive);

  const liveRowsHtml = liveFacts.map(f => `<div><dt>${esc(f.label)}</dt><dd>${f.html}</dd></div>`).join('');
  const baseRowsHtml = entry.facts.map(f => `<div><dt>${esc(f.label)}</dt><dd>${line(f.value)}</dd></div>`).join('');
  const allFactsHtml = liveRowsHtml + baseRowsHtml;

  return {
    title: esc(entry.title),
    live: true,
    description: contextHeader
      + prose.map(s => '<p>' + mechanicProse(s, entry.related, undefined, key) + '</p>').join('')
      + (allFactsHtml ? '<dl class="inspect-values">' + allFactsHtml + '</dl>' : ''),
    meta: mechanicLinks(entry.related),
  };
}
