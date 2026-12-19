// ---------------------------------------------------------------------------
// PROBE — PLAYER TEXT & TOOLTIP LEGIBILITY GATE.
//
// Enforces zero encoding artifacts (UTF-8 mojibake, replacement characters,
// embedded BOMs), zero leaked programmer tokens (camelCase/snake_case IDs,
// colon-prefixed engine tags, backtick code literals, unresolved {v} templates,
// runtime undefined/NaN), zero formatter grammar/unit stutters (double-% labels,
// "poise poise" / "status · status:", "1 seconds", "at 2 second"), registered
// STAT_DEFS coverage for every Modifier across all catalogs, and clean player-
// facing prose free of internal jargon (ICD, 0..N, next-N, fourth-wall screen).
// Run: npx tsx balance/probe_textlegibility.ts
// ---------------------------------------------------------------------------

import * as fs from 'node:fs';
import * as path from 'node:path';
import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { PASSIVE_NODES } from '../src/data/passives';
import { CHOICE_GROUPS } from '../src/data/passiveChoices';
import { PASSIVE_REALMS } from '../src/data/passiveRealms';
import { PASSIVE_NODE_DETAILS } from '../src/data/passiveDetails';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { treeGraph } from '../src/engine/skilltree';
import { makeSkillInstance } from '../src/engine/skills';
import { previewSkill } from '../src/engine/skillPreview';
import { resolveVein, supportBaseActive } from '../src/engine/supportbase';
import { STAT_DEFS, ATTRIBUTES, ATTRIBUTE_IDS, isAttributeId, type Modifier } from '../src/engine/stats';
import { SEATED_CAT_BY_STAT, SHEET_CATS, SHEET_OMIT, statBlurbOf, statDetailOf } from '../src/data/sheet';
import { STATUS_DEFS } from '../src/engine/status';
import { PROCS } from '../src/data/procs';
import { COMBO_RULES } from '../src/data/combos';
import { UNIQUE_LIST } from '../src/data/uniques';
import { ITEM_AFFIX_LIST } from '../src/data/itemaffixes';
import { ITEM_BASES } from '../src/data/itembases';
import { ELITE_AFFIXES } from '../src/data/eliteAffixes';
import { MAGIC_PACKS } from '../src/data/magicPacks';
import { VESTIGE_LIST, EPITAPH_LIST } from '../src/data/vestiges';
import { ESSENCES, ABILITY_ESSENCES } from '../src/data/essences';
import { POCKET_GRANTS } from '../src/engine/fieldgrants';
import { CLASSES } from '../src/data/classes';
import { VOCATIONS } from '../src/data/vocations';
import { QUESTS } from '../src/quests/defs';
import { allUnlockables } from '../src/meta/unlocks';
import { MEMORY_BANNERS } from '../src/data/memoryBanners';
import { MENU_ENTRIES } from '../src/engine/menu';
import '../src/data/menu';
import { MODES } from '../src/meta/modes';
import { CHARGE_DEFS } from '../src/engine/charges';
import { formatModLine, formatSkillTag, gaugeLabel, speakLineText } from '../src/engine/items';
import { CODEX_PROVIDERS } from '../src/meta/codex';
import { FEATURE, makeAccount } from '../src/meta/account';
import { bestiaryKey, bestiaryList, bestiaryThreshold } from '../src/data/bestiary';
import { uniqueDefinitionLines } from '../src/engine/itemchoices';
import { procReference } from '../src/engine/procReference';
import { mechanicKeys, mechanicTopic, modifierTopics, skillTreeNodeTopics, statRuleTopics, supportReferenceKey } from '../src/meta/mechanics';
import { contextualMechanicCard } from '../src/ui/contextualMechanicCard';
import { itemModifierText, linkedDescription, mechanicLinks, mechanicProse, mechanicTooltip, modifierHtml, supportDescription } from '../src/ui/mechanicReference';

let failed = 0;
const check = (name: string, ok: boolean, detail = ''): void => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failed++;
};
const sample = (items: readonly string[], limit = 6): string =>
  items.slice(0, limit).join(' | ') + (items.length > limit ? ` … (+${items.length - limit} more)` : '');

seedGlobalRandom(0x7EA1);
bootSimEngine();
const world = makeSimWorld('warrior', 0x7EA1);
const hero = world.player;

const MOJIBAKE_RE = /Ã.|â€.|â†.|âˆ.|â‰.|Â[^\w\s]|\uFFFD/;
const BAD_TOKEN_RE = /\b(?:undefined|NaN)\b|\[object /;
const UNRESOLVED_TEMPLATE_RE = /\{[^}]*\}|\$\{/;
const CAMEL_ID_RE = /\b[a-z]+[A-Z][A-Za-z0-9_]*\b/g;
const SNAKE_ID_RE = /\b[a-z]+_[a-z0-9_]+\b/g;
const COLON_TAG_RE = /\b(?:body|minion|cast|skill|slot|vs|status|charge|reserve|brim|attr|attr10|overcap5|seated|family|delivery|surface|exclusive|affliction|satellite|aurora|creeper|flight|pour|barCast|minionLifecycle):[A-Za-z0-9_:-]+/g;

// --- 1) Source-tree encoding hygiene (UTF-8 clean, no mojibake or stray BOMs) --
{
  const walk = (dir: string, out: string[] = []): string[] => {
    if (!fs.existsSync(dir)) return out;
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (['node_modules', '.git', 'dist', 'release', 'saves'].includes(ent.name)) continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(full, out);
      else if (/\.(ts|js|mjs|cjs|html|css)$/.test(ent.name)) out.push(full);
    }
    return out;
  };
  const mojiFiles: string[] = [];
  const bomFiles: string[] = [];
  for (const file of [...walk('src'), ...walk('launcher'), 'index.html', 'showcase.html'].filter(f => fs.existsSync(f))) {
    const txt = fs.readFileSync(file, 'utf8');
    if (txt.includes('\uFEFF')) bomFiles.push(file);
    const lines = txt.split(/\r?\n/);
    lines.forEach((line, idx) => {
      if (MOJIBAKE_RE.test(line)) mojiFiles.push(`${file}:${idx + 1}`);
    });
  }
  check('encoding: zero UTF-8 mojibake sequences across src/, launcher/, and HTML entrypoints',
    mojiFiles.length === 0, sample(mojiFiles));
  check('encoding: zero BOM / U+FEFF characters embedded in source files',
    bomFiles.length === 0, sample(bomFiles));
}

// --- 2) Complete Modifier & formatModLine legibility census --------------------
{
  const allMods: { where: string; mod: Modifier }[] = [];
  for (const n of Object.values(PASSIVE_NODES)) {
    (n.mods ?? []).forEach((m, i) => allMods.push({ where: `passive:${n.id}#${i}`, mod: m }));
  }
  for (const g of Object.values(CHOICE_GROUPS)) {
    g.options.forEach(o => (o.mods ?? []).forEach((m, i) => allMods.push({ where: `choice:${g.id}/${o.id}#${i}`, mod: m })));
  }
  for (const sk of Object.values(SKILLS)) {
    (sk.innateMods ?? []).forEach((m, i) => allMods.push({ where: `skillInnate:${sk.id}#${i}`, mod: m }));
    (sk.equipMods ?? []).forEach((m, i) => allMods.push({ where: `skillEquip:${sk.id}#${i}`, mod: m }));
    (sk.thresholds ?? []).forEach(t => t.mods.forEach((m, i) => allMods.push({ where: `skillThresh:${sk.id}@${t.level}#${i}`, mod: m })));
    sk.effects.forEach((ef, ei) => {
      if (ef.type === 'buff') (ef.mods ?? []).forEach((m, i) => allMods.push({ where: `skillBuff:${sk.id}[${ei}]#${i}`, mod: m }));
    });
    const tg = treeGraph(sk);
    if (tg) {
      for (const [nid, gn] of tg.nodes) {
        (gn.node.mods ?? []).forEach((m, i) => allMods.push({ where: `tree:${sk.id}/${nid}#${i}`, mod: m }));
        (gn.node.buffs ?? []).forEach((b, bi) => {
          (b.mods ?? []).forEach((m, mi) => allMods.push({ where: `treeBuff:${sk.id}/${nid}[${bi}]#${mi}`, mod: m }));
        });
      }
    }
  }
  for (const sp of Object.values(SUPPORTS)) {
    sp.mods.forEach((m, i) => allMods.push({ where: `support:${sp.id}#${i}`, mod: m }));
    (sp.perLevel ?? []).forEach((m, i) => allMods.push({ where: `supportLvl:${sp.id}#${i}`, mod: m }));
    if (supportBaseActive(sp.rollBase)) {
      for (const [vk, row] of Object.entries(resolveVein(sp.rollBase))) {
        (row.mods ?? []).forEach((m, i) => allMods.push({ where: `supportVein:${sp.id}/${vk}#${i}`, mod: m }));
      }
    }
  }
  for (const af of ITEM_AFFIX_LIST) {
    (af.lines ?? []).forEach((l, i) => {
      const val = af.tiers?.[0]?.ranges?.[i]?.[1] ?? 1;
      allMods.push({
        where: `affix:${af.id}#${i}`,
        mod: { stat: l.stat, kind: l.kind, value: val, tags: l.tags, when: l.when, unless: l.unless, gauge: l.gauge, gaugeAt: l.gaugeAt, fromStat: l.fromStat, linkTarget: l.linkTarget },
      });
    });
  }
  for (const b of Object.values(ITEM_BASES)) {
    (b.implicits ?? []).forEach((l, i) => allMods.push({
      where: `baseImplicit:${b.id}#${i}`,
      mod: { stat: l.stat, kind: l.kind, value: l.range[1], tags: l.tags, when: l.when, unless: l.unless, gauge: l.gauge, gaugeAt: l.gaugeAt, fromStat: l.fromStat, linkTarget: l.linkTarget },
    }));
  }
  for (const u of UNIQUE_LIST) {
    uniqueDefinitionLines(u).forEach((l, i) => allMods.push({
      where: `unique:${u.id}#${i}`,
      mod: { stat: l.stat, kind: l.kind, value: l.range ? l.range[1] : 1, tags: l.tags, when: l.when, unless: l.unless, gauge: l.gauge, gaugeAt: l.gaugeAt, fromStat: l.fromStat, linkTarget: l.linkTarget },
    }));
  }
  for (const [id, st] of Object.entries(STATUS_DEFS)) {
    (st.mods ?? []).forEach((m, i) => allMods.push({ where: `status:${id}#${i}`, mod: m }));
  }
  for (const [id, pr] of Object.entries(PROCS)) {
    if (pr.effect.type === 'buff') (pr.effect.buff.mods ?? []).forEach((m, i) => allMods.push({ where: `procBuff:${id}#${i}`, mod: m }));
  }
  for (const [id, cb] of Object.entries(COMBO_RULES)) {
    if (cb.effect.type === 'buff') (cb.effect.buff.mods ?? []).forEach((m, i) => allMods.push({ where: `comboBuff:${id}#${i}`, mod: m }));
  }
  for (const v of VESTIGE_LIST) {
    for (const [slot, mods] of Object.entries(v.effects ?? {})) {
      (mods ?? []).forEach((m, i) => allMods.push({ where: `vestige:${v.id}/${slot}#${i}`, mod: m }));
    }
  }
  for (const ep of EPITAPH_LIST) {
    ep.effects.forEach((m, i) => allMods.push({ where: `epitaph:${ep.id}#${i}`, mod: m }));
  }
  for (const [id, pg] of Object.entries(POCKET_GRANTS)) {
    pg.inside.forEach((m, i) => allMods.push({ where: `pocketIn:${id}#${i}`, mod: m }));
    pg.outside.forEach((m, i) => allMods.push({ where: `pocketOut:${id}#${i}`, mod: m }));
  }

  const unregisteredStats: string[] = [];
  const rawIdLeaks: string[] = [];
  const doublePercentLeaks: string[] = [];
  const gaugeGrammarLeaks: string[] = [];

  for (const { where, mod } of allMods) {
    if (!STAT_DEFS[mod.stat] && !isAttributeId(mod.stat)) {
      unregisteredStats.push(`${mod.stat} (${where})`);
    }
    const fmt = formatModLine(mod, mod.value);
    if (BAD_TOKEN_RE.test(fmt) || CAMEL_ID_RE.test(fmt) || SNAKE_ID_RE.test(fmt) || COLON_TAG_RE.test(fmt)) {
      CAMEL_ID_RE.lastIndex = 0; SNAKE_ID_RE.lastIndex = 0; COLON_TAG_RE.lastIndex = 0;
      rawIdLeaks.push(`${where}: "${fmt}"`);
    }
    if (/%\s+[^.;,]*\s+%(\b|$)/.test(fmt)) doublePercentLeaks.push(`${where}: "${fmt}"`);
    if (/(?<![.\d])(?:[2-9]|\d{2,})\s+second\b|(?<![.\d])1\s+seconds\b|\bat\s+\d+\s+\d+/i.test(fmt)) gaugeGrammarLeaks.push(`${where}: "${fmt}"`);
  }

  for (const id of Object.keys(STAT_DEFS)) {
    if (SHEET_OMIT.has(id)) continue;
    const flatFmt = formatModLine({ stat: id, kind: 'flat' }, 1);
    if (/%\s+[^.;,]*\s+%(\b|$)/.test(flatFmt)) doublePercentLeaks.push(`stat:${id}: "${flatFmt}"`);
  }

  check(`modifiers: all ${allMods.length} modifiers across data registries reference registered STAT_DEFS or ATTRIBUTES`,
    unregisteredStats.length === 0, sample(unregisteredStats));
  check('formatModLine: zero camelCase, snake_case, colon-tag, or undefined/NaN leaks across all modifiers',
    rawIdLeaks.length === 0, sample(rawIdLeaks));
  check('formatModLine: zero double-percent ("% ... %") stat label stutters',
    doublePercentLeaks.length === 0, sample(doublePercentLeaks));
  check('formatModLine: zero singular/plural time-threshold grammar glitches ("at 2 second", "1 seconds")',
    gaugeGrammarLeaks.length === 0, sample(gaugeGrammarLeaks));
}

// --- 3) Player-facing prose, skill preview, procReference & reference cards ----
{
  interface ProseEntry { where: string; text: string; gameplayProse?: boolean; }
  const entries: ProseEntry[] = [];
  const push = (where: string, text: unknown, gameplayProse = false): void => {
    if (typeof text === 'string') entries.push({ where, text, gameplayProse });
  };

  const emptyPassives: string[] = [];
  for (const n of Object.values(PASSIVE_NODES)) {
    push(`passive:${n.id}.name`, n.name);
    if (n.kind !== 'start' && !n.description.trim()) emptyPassives.push(n.id);
    push(`passive:${n.id}.desc`, n.description, true);
  }
  for (const r of Object.values(PASSIVE_REALMS)) {
    push(`realm:${r.id}.label`, r.label);
    push(`realm:${r.id}.blurb`, r.blurb);
  }
  for (const g of Object.values(CHOICE_GROUPS)) {
    push(`choiceGroup:${g.id}.name`, g.name);
    for (const o of g.options) {
      push(`choiceOpt:${g.id}/${o.id}.name`, o.name);
      push(`choiceOpt:${g.id}/${o.id}.desc`, o.description, true);
    }
  }
  for (const [nid, rows] of Object.entries(PASSIVE_NODE_DETAILS)) {
    rows?.forEach((r, i) => {
      push(`passiveDetail:${nid}#${i}.label`, r.label);
      push(`passiveDetail:${nid}#${i}.value`, r.value);
    });
  }
  for (const sk of Object.values(SKILLS)) {
    const playerVisible = !sk.noDrop;
    if (playerVisible) {
      push(`skill:${sk.id}.name`, sk.name);
      push(`skill:${sk.id}.desc`, sk.description, true);
      const prev = previewSkill(hero, makeSkillInstance(sk));
      for (const row of prev.rows) {
        push(`preview:${sk.id}/${row.key}.label`, row.label);
        push(`preview:${sk.id}/${row.key}.value`, row.value);
        if (row.note) push(`preview:${sk.id}/${row.key}.note`, row.note);
      }
    }
    const tg = treeGraph(sk);
    if (tg) {
      for (const [nid, gn] of tg.nodes) {
        push(`tree:${sk.id}/${nid}.name`, gn.node.name);
        push(`tree:${sk.id}/${nid}.desc`, gn.node.description, true);
      }
    }
  }
  for (const sp of Object.values(SUPPORTS)) {
    push(`support:${sp.id}.name`, sp.name);
    push(`support:${sp.id}.desc`, sp.description, true);
    if (supportBaseActive(sp.rollBase)) {
      for (const [vk, row] of Object.entries(resolveVein(sp.rollBase))) {
        push(`supportVein:${sp.id}/${vk}.line`, row.line, true);
      }
    }
  }
  for (const id of Object.keys(STAT_DEFS)) {
    if (SHEET_OMIT.has(id)) continue;
    push(`stat:${id}.label`, STAT_DEFS[id].label);
    push(`stat:${id}.blurb`, statBlurbOf(id), true);
    push(`stat:${id}.detail`, statDetailOf(id), true);
  }
  for (const a of ATTRIBUTE_IDS) {
    push(`attr:${a}.label`, ATTRIBUTES[a].label);
    push(`attr:${a}.desc`, ATTRIBUTES[a].description, true);
  }
  for (const [id, st] of Object.entries(STATUS_DEFS)) {
    push(`status:${id}.label`, st.label);
    push(`status:${id}.desc`, st.description, true);
  }
  for (const [id, pr] of Object.entries(PROCS)) {
    push(`proc:${id}.name`, pr.name);
    push(`proc:${id}.ref`, procReference(pr), true);
  }
  for (const [id, cb] of Object.entries(COMBO_RULES)) {
    push(`combo:${id}.name`, cb.name);
    push(`combo:${id}.blurb`, cb.blurb, true);
    push(`combo:${id}.detail`, cb.detail, true);
  }
  for (const u of UNIQUE_LIST) {
    push(`unique:${u.id}.name`, u.name);
    uniqueDefinitionLines(u).forEach((l, i) => {
      if (l.text) push(`unique:${u.id}#${i}.spoken`, speakLineText(l.text, l.stat, l.kind, l.range ? l.range[1] : 1), true);
    });
  }
  for (const v of VESTIGE_LIST) { push(`vestige:${v.id}.name`, v.name); }
  for (const ep of EPITAPH_LIST) { push(`epitaph:${ep.id}.name`, ep.name); push(`epitaph:${ep.id}.flavor`, ep.flavor); }
  for (const e of Object.values(ESSENCES)) { push(`essence:${e.id}.label`, e.label); }
  for (const e of ABILITY_ESSENCES) { push(`abilityEssence:${e.id}.label`, e.label); }
  for (const c of CLASSES) { push(`class:${c.id}.name`, c.name); push(`class:${c.id}.desc`, c.description); }
  for (const v of Object.values(VOCATIONS)) { push(`vocation:${v.id}.name`, v.name); push(`vocation:${v.id}.blurb`, v.blurb); }
  for (const u of allUnlockables()) { push(`unlock:${u.id}.label`, u.label); push(`unlock:${u.id}.desc`, u.description); }
  for (const q of Object.values(QUESTS)) { push(`quest:${q.id}.offer`, q.offerLabel); push(`quest:${q.id}.turnIn`, q.turnIn?.prompt); }
  for (const mb of MEMORY_BANNERS) { push(`banner:${mb.id}.title`, mb.title); push(`banner:${mb.id}.subtitle`, mb.subtitle); push(`banner:${mb.id}.blurb`, mb.blurb, true); }
  for (const ea of Object.values(ELITE_AFFIXES)) { push(`eliteAffix:${ea.id}.name`, ea.name); push(`eliteAffix:${ea.id}.hint`, ea.hint, true); }
  for (const mp of Object.values(MAGIC_PACKS)) { push(`magicPack:${mp.id}.name`, mp.name); push(`magicPack:${mp.id}.hint`, mp.hint, true); push(`magicPack:${mp.id}.active`, mp.activeLabel); push(`magicPack:${mp.id}.inactive`, mp.inactiveLabel); }
  for (const me of MENU_ENTRIES) { push(`menu:${me.id}.label`, me.label); push(`menu:${me.id}.blurb`, me.blurb); }
  for (const md of MODES) { push(`mode:${md.id}.name`, md.name); push(`mode:${md.id}.blurb`, md.blurb); }
  for (const k of [...mechanicKeys(), ...Object.keys(SUPPORTS).map(supportReferenceKey)]) {
    const t = mechanicTopic(k);
    if (t) {
      push(`topic:${k}.title`, t.title);
      push(`topic:${k}.desc`, t.description);
      t.facts.forEach((f, i) => { push(`topic:${k}#${i}.label`, f.label); push(`topic:${k}#${i}.value`, f.value); });
    }
  }

  const artifacts: string[] = [];
  const rawTokens: string[] = [];
  const jargonLeaks: string[] = [];
  const procStutters: string[] = [];

  const JARGON_RE = /\b(?:ICD|hitRadius|areaRadius|bashInvert|addedCooldown)\b|\b\d+\.\.\d+\b|next-\d|[<>]=|(?<![.\d])1\s+seconds\b|\bscreen(?:-edge| edges| frame)\b|\bedge of the screen\b/;

  for (const { where, text, gameplayProse } of entries) {
    if (!text) continue;
    if (MOJIBAKE_RE.test(text) || text.includes('\uFEFF')) artifacts.push(`${where}: "${text}"`);
    if (BAD_TOKEN_RE.test(text) || UNRESOLVED_TEMPLATE_RE.test(text) || /`[^`]+`/.test(text)) {
      rawTokens.push(`${where}: "${text}"`);
    }
    if (CAMEL_ID_RE.test(text) || SNAKE_ID_RE.test(text)) {
      CAMEL_ID_RE.lastIndex = 0; SNAKE_ID_RE.lastIndex = 0;
      rawTokens.push(`${where}: "${text}"`);
    }
    if (gameplayProse && JARGON_RE.test(text)) {
      jargonLeaks.push(`${where}: "${text}"`);
    }
    if (where.startsWith('proc:') && (/\b(poise|mana|life|ward|endurance|insight)\s+\1\b/i.test(text) || /maximum es\b/i.test(text) || /status · status:/i.test(text))) {
      procStutters.push(`${where}: "${text}"`);
    }
  }

  check('passives: every non-start passive node carries a non-empty player description',
    emptyPassives.length === 0, sample(emptyPassives));
  check(`prose: zero encoding artifacts across ${entries.length} player-facing strings`,
    artifacts.length === 0, sample(artifacts));
  check('prose: zero raw identifiers, backtick code, unresolved templates, or undefined/NaN in player-facing strings',
    rawTokens.length === 0, sample(rawTokens));
  check('prose: zero developer shorthand (ICD, 0..N, next-N, >=/<=, 1 seconds, screen-edge) in gameplay descriptions',
    jargonLeaks.length === 0, sample(jargonLeaks));
  check('procReference: zero double-pool ("poise poise", "maximum es") or "status · status:" stutters',
    procStutters.length === 0, sample(procStutters));
}

// --- 4) Targeted regressions (Soul Battery, Flask charges, Hearthglow, Cloudform, Wakeflames, Vocations)
{
  const soul = PASSIVE_NODES.sum_es1;
  check('regression: Soul Battery reads cleanly in one pass with zero mojibake or misleading trickle/compounding wording',
    !!soul && !MOJIBAKE_RE.test(soul.description) && !/trickling|compounding|once it starts/i.test(soul.description)
    && /energy shield/i.test(soul.description));

  const flaskPrev = previewSkill(hero, makeSkillInstance(SKILLS.life_flask));
  const chargeRow = flaskPrev.rows.find(r => r.key === 'chargeCost');
  check('regression: flask skill preview uses human charge label ("1 Life Fount charge") instead of snake_case id',
    chargeRow?.value === '1 Life Fount charge', chargeRow?.value ?? 'missing');

  const hearth = mechanicTopic('status/hearthglow');
  const cloud = mechanicTopic('status/cloudform');
  check('regression: Hearthglow and Cloudform status topics resolve human stat labels ("+1 Windchill Shelter", "+1 Levitation")',
    !!hearth?.facts.some(f => f.value === '+1 Windchill Shelter')
    && !!cloud?.facts.some(f => f.value === '+1 Levitation'));

  const wakeTip = mechanicTooltip('rule/wakeflame');
  const wakeNode = PASSIVE_NODES.cl_wake_hurt;
  const wakeHtml = linkedDescription(wakeNode.description, [...modifierTopics(wakeNode.mods ?? []), ...(wakeNode.mods ?? []).flatMap(m => statRuleTopics(m.stat))]);
  check('regression: Wakeflames carries an inspectable mechanic topic linked from Wakeflame passives',
    !!wakeTip?.title && wakeHtml.includes('data-inspect-topic="rule/wakeflame"'));

  check('regression: Impaler and Veilweaver vocation keystones accurately state all granted modifiers',
    /10% more projectile damage/i.test(PASSIVE_NODES.voc_impaler_k1.description)
    && /20% increased damage against Rooted/i.test(PASSIVE_NODES.voc_impaler_k1.description)
    && /10% more damage/i.test(PASSIVE_NODES.voc_veilweaver_k1.description)
    && /15% increased damage against Disoriented/i.test(PASSIVE_NODES.voc_veilweaver_k1.description));
}

// --- 5) Full inspectable tooltip coverage & contextual build retention --------
{
  const registeredSet = new Set(mechanicKeys());
  const missingCharges: string[] = [];
  for (const cid of Object.keys(CHARGE_DEFS)) {
    const key = 'charge/' + cid;
    const topic = mechanicTopic(key);
    if (!registeredSet.has(key) || !topic?.title || !topic.description.trim() || topic.facts.length === 0) {
      missingCharges.push(cid);
    }
  }
  check(`coverage: all ${Object.keys(CHARGE_DEFS).length} CHARGE_DEFS resolve first-class inspectable charge/<id> topics`,
    missingCharges.length === 0, sample(missingCharges));

  const unlinkedSupports: string[] = [];
  const missingSupportTopics: string[] = [];
  for (const sp of Object.values(SUPPORTS)) {
    const key = supportReferenceKey(sp.id);
    const topic = mechanicTopic(key);
    if (registeredSet.has(key) || !topic?.title || !topic.description.trim()) {
      missingSupportTopics.push(sp.id);
    }
    if (!supportDescription(sp).includes('data-inspect-topic=')) {
      unlinkedSupports.push(sp.id);
    }
  }
  check(`coverage: all ${Object.keys(SUPPORTS).length} SUPPORTS resolve on-demand support/<id> cards without leaking shrouded Codex entries`,
    missingSupportTopics.length === 0, sample(missingSupportTopics));
  check(`coverage: 100% of ${Object.keys(SUPPORTS).length} Support Inscription descriptions carry selectable mechanic links`,
    unlinkedSupports.length === 0, sample(unlinkedSupports));

  const unlinkedTreeNodes: string[] = [];
  let totalTreeNodes = 0;
  for (const sk of Object.values(SKILLS)) {
    const tg = treeGraph(sk);
    if (!tg) continue;
    const inst = makeSkillInstance(sk);
    for (const [nid, gn] of tg.nodes) {
      totalTreeNodes++;
      const node = gn.node;
      const over = node.over;
      const printedMods = [
        ...(node.mods ?? []),
        ...(over?.aura?.selfMods ?? []),
        ...(over?.aura?.allyMods ?? []),
        ...(over?.aura?.enemyMods ?? []),
        ...(node.buffs ?? []).flatMap(b => b.mods ?? []),
      ];
      const printedModTopics = new Set(modifierTopics(printedMods));
      const nodeTopics = skillTreeNodeTopics(sk, inst, node);
      const matched = new Set<string>();
      const descHtml = node.description ? mechanicProse(node.description, nodeTopics, matched) : '';
      const extra = nodeTopics.filter(k => !matched.has(k) && !printedModTopics.has(k));
      const fullHtml = descHtml + printedMods.map(modifierHtml).join('') + (extra.length ? mechanicLinks(extra) : '');
      if (!fullHtml.includes('data-inspect-topic=') && !node.graft) {
        unlinkedTreeNodes.push(`${sk.id}/${nid}`);
      }
    }
  }
  check(`coverage: 100% of ${totalTreeNodes} Skill-Tree nodes carry selectable mechanic or inscription links`,
    unlinkedTreeNodes.length === 0, sample(unlinkedTreeNodes));

  const vocationSigTopics = (vocationId: string): string[] => {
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
    return [...seen].slice(0, 5);
  };

  const unlinkedPassives: string[] = [];
  let totalPassives = 0;
  for (const p of Object.values(PASSIVE_NODES)) {
    if (p.kind === 'start') continue;
    totalPassives++;
    const group = p.choice ? CHOICE_GROUPS[p.choice.group] : undefined;
    const choicePoolTopics = p.choice && group
      ? [...new Set(group.options.flatMap(o => [
        ...Object.keys(o.attributes ?? {}).map(a => 'attr/' + a),
        ...Object.keys(o.attributesPct ?? {}).map(a => 'attr/' + a),
        ...modifierTopics(o.mods ?? []),
        ...(o.mods ?? []).flatMap(mo => statRuleTopics(mo.stat)),
      ]))].slice(0, 6)
      : [];
    const vocRootTopics = p.vocation !== undefined && !p.mods?.length && !p.choice && !p.graft
      ? vocationSigTopics(p.vocation)
      : [];
    const topics = [
      ...modifierTopics(p.mods ?? []),
      ...(p.mods ?? []).flatMap(m => statRuleTopics(m.stat)),
      ...choicePoolTopics,
      ...vocRootTopics,
    ];
    const html = p.description ? linkedDescription(p.description, topics) : '';
    const hasAttr = !!(p.attributes && Object.keys(p.attributes).length) || !!(p.attributesPct && Object.keys(p.attributesPct).length);
    if (!html.includes('data-inspect-topic=') && !hasAttr && !p.graft) {
      unlinkedPassives.push(p.id);
    }
  }
  check(`coverage: 100% of ${totalPassives} non-start Passive nodes carry selectable mechanic links`,
    unlinkedPassives.length === 0, sample(unlinkedPassives));

  const unlinkedChoices: string[] = [];
  let totalChoices = 0;
  for (const g of Object.values(CHOICE_GROUPS)) {
    for (const o of g.options) {
      totalChoices++;
      const topics = [
        ...modifierTopics(o.mods ?? []),
        ...(o.mods ?? []).flatMap(mo => statRuleTopics(mo.stat)),
        ...Object.keys(o.attributes ?? {}).map(a => 'attr/' + a),
        ...Object.keys(o.attributesPct ?? {}).map(a => 'attr/' + a),
      ];
      const html = linkedDescription(o.description, topics);
      if (!html.includes('data-inspect-topic=') && !o.attributes && !o.attributesPct && !o.graft) {
        unlinkedChoices.push(`${g.id}/${o.id}`);
      }
    }
  }
  check(`coverage: 100% of ${totalChoices} Passive Choice options carry selectable mechanic links`,
    unlinkedChoices.length === 0, sample(unlinkedChoices));

  const vagueStatuses: string[] = [];
  for (const id of Object.keys(STATUS_DEFS)) {
    const t = mechanicTopic('status/' + id);
    if (!t || /Changes the bearer’s statistics while active|Arts and effects can apply or respond to/.test(t.description)) {
      vagueStatuses.push(id);
    }
  }
  check(`coverage: zero vague placeholder descriptions across all ${Object.keys(STATUS_DEFS).length} STATUS_DEFS topics`,
    vagueStatuses.length === 0, sample(vagueStatuses));

  // Verify live contextual card behavior (parent breadcrumb, skill-scoped vs global stat diff, charge bank, support compatibility, pre-run omit).
  const seat = world.localSeat;
  const ctxWorld = makeSimWorld('magician', 0xC07E);
  const ctxSeat = ctxWorld.localSeat;
  const ctxHero = ctxWorld.seatHero(ctxSeat);
  ctxHero.sheet.setSource('qa_spell_dmg', [{ stat: 'damage', kind: 'increased', value: 0.5, tags: ['spell'] }]);
  const dmgCard = contextualMechanicCard('stat/damage', {
    world: ctxWorld,
    seat: ctxSeat,
    parentKey: 'skill/firebolt',
  });
  check('context: contextualMechanicCard retains parent breadcrumb ("From Firebolt") and distinguishes skill-tagged vs character stats',
    !!dmgCard?.live
    && dmgCard.description.includes('From Firebolt')
    && dmgCard.description.includes('With Firebolt')
    && dmgCard.description.includes('Your character'));

  const chargeCard = contextualMechanicCard('charge/frenzy', { world, seat, parentKey: 'skill/cleave' });
  const statusCard = contextualMechanicCard('status/burn', { world, seat, parentKey: 'skill/firebolt' });
  const attrCard = contextualMechanicCard('attr/strength', { world, seat, parentKey: 'stat/life' });
  const supportCard = contextualMechanicCard('support/' + Object.keys(SUPPORTS)[0], { world, seat, parentKey: 'skill/cleave' });
  const preRunCard = contextualMechanicCard('stat/damage', { parentKey: 'skill/firebolt' });
  check('context: charge, status, attribute, support, and pre-run inspection cards preserve origin context and live build facts cleanly',
    !!chargeCard?.description.includes('From Cleave') && chargeCard.description.includes('Your bank')
    && !!statusCard?.description.includes('From Firebolt') && statusCard.description.includes('Your effective duration')
    && !!attrCard?.description.includes('From Maximum Life') && attrCard.description.includes('Your Strength')
    && !!supportCard?.description.includes('From Cleave') && supportCard.description.includes('Fits your arts')
    && !!preRunCard?.description.includes('From Firebolt') && !preRunCard.description.includes('Your character') && !preRunCard.live);

  // --- 6) Standalone modifier clarity, condition/gauge selection & mechanic chains
  check('standalone: stepped and multi-word gauge thresholds format natural English ("at 300 or more current Ward", "at 5 Brewed Readiness stacks")',
    formatModLine({ stat: 'castSpeed', kind: 'increased', gauge: 'ward100', gaugeAt: 3 }, 0.16).includes('at 300 or more current Ward')
    && formatModLine({ stat: 'damage', kind: 'increased', gauge: 'es:full', gaugeAt: 1 }, 0.06).includes('at 10% or more remaining energy shield')
    && formatModLine({ stat: 'critMulti', kind: 'flat', gauge: 'ferment', gaugeAt: 5 }, 0.32).includes('at 5 Brewed Readiness stacks')
    && formatModLine({ stat: 'firePen', kind: 'flat', gauge: 'chord', gaugeAt: 3 }, 0.10).includes('at 3 Resonance Notes'));

  check('standalone: +1 countable plurals singularize cleanly and boolean flags read as natural grants',
    formatModLine({ stat: 'minionPlies', kind: 'flat' }, 1) === '+1 Minion Ply'
    && formatModLine({ stat: 'minionPlies', kind: 'flat' }, 2) === '+2 Minion Plies'
    && formatModLine({ stat: 'mirageCount', kind: 'flat' }, 1) === '+1 Additional Mirage'
    && formatModLine({ stat: 'phasing', kind: 'flat' }, 1) === 'Grants Phasing'
    && formatModLine({ stat: 'cannotMiss', kind: 'flat' }, 1) === 'Attacks Cannot Be Evaded'
    && formatModLine({ stat: 'thirstless', kind: 'flat' }, 1).startsWith('Grants Thirstless'));

  const unlinkedConds: string[] = [];
  const unlinkedGauges: string[] = [];
  const condLines = [
    ...ITEM_AFFIX_LIST.flatMap(af => af.lines),
    ...UNIQUE_LIST.flatMap(u => uniqueDefinitionLines(u)),
    ...Object.values(PASSIVE_NODES).flatMap(p => p.mods ?? []),
    ...Object.values(SUPPORTS).flatMap(s => s.mods),
  ];
  const seenConds = new Set<string>();
  const seenGauges = new Set<string>();
  for (const ln of condLines) {
    const cond = ln.when ?? ln.unless;
    if (cond && !seenConds.has(cond)) {
      seenConds.add(cond);
      const html = itemModifierText(formatModLine(ln, 1), ln);
      const topics = new Set([...html.matchAll(/data-inspect-topic="([^"]+)"/g)].map(m => m[1]));
      if (topics.size < 2) unlinkedConds.push(cond);
    }
    if (ln.gauge && ln.gauge !== 'level' && !seenGauges.has(ln.gauge)) {
      seenGauges.add(ln.gauge);
      const html = itemModifierText(formatModLine(ln, 1), ln);
      const topics = new Set([...html.matchAll(/data-inspect-topic="([^"]+)"/g)].map(m => m[1]));
      if (topics.size < 2) unlinkedGauges.push(ln.gauge);
    }
  }
  check(`chains: 100% of ${seenConds.size} active Condition clauses on modifiers link an inspectable condition/rule topic`,
    unlinkedConds.length === 0, sample(unlinkedConds));
  check(`chains: 100% of ${seenGauges.size} active non-level Gauge clauses on modifiers link an inspectable gauge/rule topic`,
    unlinkedGauges.length === 0, sample(unlinkedGauges));

  const missingOrDupSeatedDetails: string[] = [];
  const genericFallbackSeatedStats: string[] = [];
  const coreFallbacks = new Map<string, string[]>(
    Object.entries(SHEET_CATS).map(([cid, cat]) => [cid, cat.core.slice(0, 3).map(s => 'stat/' + s)]),
  );
  for (const [statId, catId] of SEATED_CAT_BY_STAT.entries()) {
    const blurb = statBlurbOf(statId) ?? '';
    const detail = statDetailOf(statId) ?? '';
    if (!detail || detail === blurb) missingOrDupSeatedDetails.push(statId);
    const topic = mechanicTopic('stat/' + statId)!;
    const fb = coreFallbacks.get(catId) ?? [];
    if (topic.related.length > 0 && topic.related.every(r => fb.includes(r)) && !fb.includes('stat/' + statId)) {
      genericFallbackSeatedStats.push(statId);
    }
  }
  check(`chains: 100% of ${SEATED_CAT_BY_STAT.size} seated stats carry distinct mechanical STAT_DETAILS beyond their summary blurb`,
    missingOrDupSeatedDetails.length === 0, sample(missingOrDupSeatedDetails));
  check(`chains: zero seated stats fall back to generic tab-core related links (all ${SEATED_CAT_BY_STAT.size} connect to real domain peers/rules)`,
    genericFallbackSeatedStats.length === 0, sample(genericFallbackSeatedStats));

  const oneWayRules: string[] = [];
  for (const rk of mechanicKeys().filter(k => k.startsWith('rule/'))) {
    const rt = mechanicTopic(rk)!;
    for (const target of rt.related) {
      const tt = mechanicTopic(target);
      if (tt && !tt.related.includes(rk)) oneWayRules.push(`${rk} -> ${target}`);
    }
  }
  check('chains: 100% bidirectional closure between all gameplay rules and their related stats, statuses, charges, and sub-rules',
    oneWayRules.length === 0, sample(oneWayRules));

  const burnBuildCard = contextualMechanicCard('status/burn', { world: ctxWorld, seat: ctxSeat, parentKey: 'skill/firebolt' });
  check('buildcraft: inspected status/charge/rule cards surface Your arts / Unlocked arts links for immediate build planning',
    !!burnBuildCard?.description.includes('Your arts') && burnBuildCard.description.includes('data-inspect-topic="skill/'));
}

// --- 8) Engine gauge/proc/Codex & exported website data programmatic-leak gate
{
  check('gauges: seated, reserve, brim, and fallback gauge labels speak plain English without colon IDs',
    !COLON_TAG_RE.test(gaugeLabel('seated:reliquary'))
    && !COLON_TAG_RE.test(gaugeLabel('reserve:wick'))
    && !COLON_TAG_RE.test(gaugeLabel('brim:crucible'))
    && formatSkillTag('cast:instant') === 'instant-cast'
    && formatSkillTag('cast:timed') === 'cast-time');

  const fullAcct = makeAccount();
  fullAcct.features.add(FEATURE.TRACKER);
  fullAcct.features.add(FEATURE.UNLOCK_ALL_GEMS);
  for (const c of CLASSES) fullAcct.unlockedClasses.add(c.id);
  for (const m of bestiaryList()) fullAcct.ledger[bestiaryKey(m.id)] = bestiaryThreshold(m) + 10;

  const codexLeaks: string[] = [];
  for (const [pageId, provider] of Object.entries(CODEX_PROVIDERS)) {
    for (const e of provider(fullAcct)) {
      if (e.locked) continue;
      for (const piece of [e.title, e.description, ...e.facts.flatMap(f => [f.label, f.value])]) {
        COLON_TAG_RE.lastIndex = 0;
        const m = piece.match(COLON_TAG_RE);
        if (m) codexLeaks.push(`codex:${pageId}:${e.key} [${m[0]}]`);
      }
    }
  }
  check('codex: zero raw colon-prefixed gauge/tag tokens across all unlocked Codex & Bestiary entries',
    codexLeaks.length === 0, sample(codexLeaks));

  const siteDataDir = path.resolve('site/data');
  if (fs.existsSync(path.join(siteDataDir, 'uniques.json'))) {
    const siteUniques = JSON.parse(fs.readFileSync(path.join(siteDataDir, 'uniques.json'), 'utf8')) as Array<{ id: string; name: string; mods: Array<{ text: string }> }>;
    const siteCollection = JSON.parse(fs.readFileSync(path.join(siteDataDir, 'collection.json'), 'utf8')) as { uniques: Array<{ id: string; mods: Array<{ text: string }> }> };
    const siteBiomes = JSON.parse(fs.readFileSync(path.join(siteDataDir, 'biomes.json'), 'utf8')) as Array<{ id: string; ambientFx: string[]; fabrics: string[] }>;
    const sitePassives = JSON.parse(fs.readFileSync(path.join(siteDataDir, 'passives.json'), 'utf8')) as {
      nodes: Array<{ id: string; mods?: Array<{ stat: string; fromStat?: string; tags?: string[] }> }>;
      statLabels?: Record<string, string>;
      tagLabels?: Record<string, string>;
    };

    const webLeaks: string[] = [];
    for (const u of siteUniques) {
      for (const [i, mod] of (u.mods ?? []).entries()) {
        const t = mod.text ?? '';
        if (/\b[a-zA-Z_][a-zA-Z0-9_]*:[a-zA-Z0-9_]+\b/.test(t) || /\b[a-zA-Z0-9]+_[a-zA-Z0-9_]+\b/.test(t) || /\b[a-z]+[A-Z][A-Za-z0-9]*\b/.test(t) || UNRESOLVED_TEMPLATE_RE.test(t)) {
          webLeaks.push(`uniques.json:${u.id}[${i}]="${t}"`);
        }
      }
      const srcU = UNIQUE_LIST.find(x => x.id === u.id);
      if (srcU?.choices?.length && (u.mods?.length ?? 0) <= srcU.lines.length) {
        webLeaks.push(`uniques.json:${u.id} missing choice mods`);
      }
    }
    for (const u of siteCollection.uniques ?? []) {
      for (const [i, mod] of (u.mods ?? []).entries()) {
        const t = mod.text ?? '';
        if (/\b[a-zA-Z_][a-zA-Z0-9_]*:[a-zA-Z0-9_]+\b/.test(t) || /\b[a-zA-Z0-9]+_[a-zA-Z0-9_]+\b/.test(t)) {
          webLeaks.push(`collection.json:${u.id}[${i}]="${t}"`);
        }
      }
    }
    for (const b of siteBiomes) {
      for (const fx of [...(b.ambientFx ?? []), ...(b.fabrics ?? [])]) {
        if (/\b[a-z]+[A-Z][A-Za-z0-9]*\b/.test(fx) || /_/.test(fx)) webLeaks.push(`biomes.json:${b.id}="${fx}"`);
      }
    }
    const statMap = sitePassives.statLabels ?? {};
    const tagMap = sitePassives.tagLabels ?? {};
    for (const n of sitePassives.nodes ?? []) {
      for (const m of n.mods ?? []) {
        if (!statMap[m.stat] || /_/.test(statMap[m.stat])) webLeaks.push(`passives.json:${n.id}:statLabel(${m.stat})`);
        for (const t of m.tags ?? []) {
          if (!tagMap[t] || /[:_]/.test(tagMap[t])) webLeaks.push(`passives.json:${n.id}:tagLabel(${t})`);
        }
      }
    }
    const tally = siteUniques.find(u => u.id === 'tally_idol');
    if (!tally || !/for each Relic placed in your Reliquary/i.test(tally.mods?.[0]?.text ?? '')) {
      webLeaks.push(`tally_idol text mismatch: ${tally?.mods?.[0]?.text ?? 'missing'}`);
    }
    check(`web-export: all ${siteUniques.length} exported Uniques, collection cards, biomes, and passive tree labels contain zero programmatic identifiers`,
      webLeaks.length === 0, sample(webLeaks));
  }
}

if (failed > 0) {
  console.error(`\n${failed} text-legibility check(s) FAILED.`);
  process.exit(1);
}
console.log('\nALL TEXT-LEGIBILITY CHECKS PASSED.');
process.exit(0);
