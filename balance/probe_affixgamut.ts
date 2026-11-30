// ---------------------------------------------------------------------------
// ONE-OFF PROBE — ITEM AFFIX EXPANSION GAMUT (data/itemAffixExpansion.ts +
// data/affixProcs.ts + data/reliquary.ts).
//
// Pins the structural, mathematical, and live-engine contracts of the expanded
// itemization wardrobe:
//   RIG A — REGISTRY & CENSUS HONESTY: unique family IDs, every stat registered
//     in STAT_DEFS, zero newly unreachable affixes, and Sinter/Gloamwood world
//     registers rollable via `withFamily` at thin wild weight (12).
//   RIG B — THE DEFINING LAW: every Unique in UNIQUE_LIST and RELIC_UNIQUES
//     retains >= 1 non-affix signature `shapeKey`.
//   RIG C — DOWNWARD SIGN ORDERING & BENCH / ORACLE REROLLS: negative-top
//     ladders (`ward_retention`, `es_delay`, `planted_defense`) keep ordered
//     `[lo <= hi]` windows, lower `wardDecay` / `esRechargeDelay` on an actor
//     sheet, and craft/reroll cleanly across high- and low-score spans.
//   RIG D — MAGIC-ONLY CHASE & DISCRETE MAX-RES LADDERS: `proc_jackpot_arc`,
//     `double_damage`, `cull_strike`, and `proc_forgebound` mint on magic gear
//     only; `max_res_*` suffixes land exact +1%/+2% on rares and +3% blue-only.
//   RIG E — HYBRID LOCAL FOLDING & OVERCAPPED RESISTANCE GAUGES: paired local
//     defense + pool hybrids fold local defenses onto the base header while
//     forwarding flat pools; `overcap5:<el>` gauges scale elemental damage per
//     5% uncapped resistance above the active cap.
//   RIG F — LIVE ENGINE EXECUTION OF NEW AFFIX PROCS: `ward_glassburst`,
//     `aegis_purification`, `wisp_harvest`, `spellweaver_surge`, `iron_rebound`,
//     and `mi_undead_knell` fire their real payloads without text captions.
//   RIG G — RELIQUARY DEBUTS & EMPOWERMENT: all 8 new Relic affixes carry
//     explicit `affixDebut` gates and scale cleanly via `RELIC_SCALABLE`.
//
// Run: npx tsx balance/probe_affixgamut.ts
// ---------------------------------------------------------------------------

import { vec } from '../src/core/math';
import { AFFIX_PROC_DEFS } from '../src/data/affixProcs';
import {
  GLOAMWOOD_AFFIX_FAMILIES,
  ITEM_AFFIX_LIST,
  ITEM_AFFIXES,
  RELIC_AFFIXES,
  SINTER_AFFIX_FAMILIES,
} from '../src/data/itemaffixes';
import { PROCS, type ProcDef } from '../src/data/procs';
import { RELIC_SCALABLE, RELIQUARY_CFG } from '../src/data/reliquary';
import { sheetFamilyOf } from '../src/data/sheet';
import { SKILLS } from '../src/data/skills';
import { UNIQUE_LIST } from '../src/data/uniques';
import { RELIC_UNIQUES } from '../src/data/uniques/relics';
import type { Actor } from '../src/engine/actor';
import { rollCraftedAffix, rollRerolledAffix } from '../src/engine/crafting';
import { uniqueDefinitionLines } from '../src/engine/itemchoices';
import { compileItemMods, foldOwnStats, isKnownItemStat, rollItem } from '../src/engine/itemgen';
import { ITEM_BASES } from '../src/data/itembases';
import { makeSkillInstance, type SkillInstance } from '../src/engine/skills';
import { mod } from '../src/engine/stats';
import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { unreachableAffixes } from '../src/sim/economy';
import { mulberry32, seedGlobalRandom } from '../src/sim/rng';

let failed = 0;
const check = (name: string, ok: boolean, detail = ''): void => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failed++;
};

bootSimEngine();
seedGlobalRandom(0x4a771e);

const shapeKey = (l: {
  stat: string;
  kind: string;
  when?: string;
  gauge?: string;
  tags?: readonly string[];
  fromStat?: string;
  local?: boolean;
}): string =>
  `${l.stat}|${l.kind}|${l.when ?? ''}|${l.gauge ?? ''}|${(l.tags ?? []).join(',')}|${l.fromStat ?? ''}|${l.local ? 'L' : ''}`;

// ======================================= RIG A — REGISTRY & CENSUS HONESTY
{
  const seen = new Set<string>();
  const dupes: string[] = [];
  for (const a of ITEM_AFFIX_LIST) {
    if (seen.has(a.id)) dupes.push(a.id);
    seen.add(a.id);
  }
  check(`unique affix family ids across ${ITEM_AFFIX_LIST.length} total families`,
    dupes.length === 0, dupes.join(', '));

  const unknownStats: string[] = [];
  for (const a of ITEM_AFFIX_LIST) {
    for (const l of a.lines) {
      if (!isKnownItemStat(l.stat)) unknownStats.push(`${a.id}:${l.stat}`);
    }
  }
  check('every affix line references a known item stat (isKnownItemStat)',
    unknownStats.length === 0, unknownStats.slice(0, 8).join(', '));

  const unreachable = unreachableAffixes().map(a => a.id).sort();
  check('reachability: zero newly unreachable affixes (only future weapon/offhand block & crit_pct_local)',
    unreachable.length === 2 && unreachable[0] === 'block' && unreachable[1] === 'crit_pct_local',
    unreachable.join(', '));

  const rng = mulberry32(0x51a7e2);
  for (const [label, reg] of [
    ['Sinter', SINTER_AFFIX_FAMILIES],
    ['Gloamwood', GLOAMWOOD_AFFIX_FAMILIES],
  ] as const) {
    const okReg = reg.every(id => !!ITEM_AFFIXES[id] && ITEM_AFFIXES[id].weight === 12);
    check(`${label} register: all ${reg.length} families registered at wild weight 12`, okReg, reg.join(', '));
    for (const famId of reg) {
      const def = ITEM_AFFIXES[famId]!;
      const base = Object.values(ITEM_BASES).find(b =>
        b.dropWeight > 0 && b.category !== 'relic' && def.tags?.some(t => b.tags.includes(t)))!;
      const minted = rollItem({ ilvl: 35, rarity: 'rare', baseId: base.id, withFamily: famId, rng });
      check(`${label} register '${famId}': mints cleanly via withFamily on ${base.id}`,
        !!minted && minted.affixes.some(a => a.id === famId));
    }
  }
}

// ======================================= RIG B — THE DEFINING LAW
{
  const affixShapes = new Set<string>();
  for (const a of ITEM_AFFIX_LIST) {
    for (const l of a.lines) affixShapes.add(shapeKey(l));
  }
  const isSignature = (l: Parameters<typeof shapeKey>[0]): boolean =>
    !affixShapes.has(shapeKey(l)) || sheetFamilyOf(l.stat)?.cat === 'skills';
  const dilutedUniques = UNIQUE_LIST.filter(u =>
    !uniqueDefinitionLines(u).some(isSignature)).map(u => u.id);
  check(`THE DEFINING LAW: all ${UNIQUE_LIST.length} gear Uniques retain >= 1 exclusive signature shape`,
    dilutedUniques.length === 0, dilutedUniques.join(', '));

  const dilutedRelics = RELIC_UNIQUES.filter(u =>
    !uniqueDefinitionLines(u).some(isSignature)).map(u => u.id);
  check(`THE DEFINING LAW: all ${RELIC_UNIQUES.length} Relic Uniques retain >= 1 exclusive signature shape`,
    dilutedRelics.length === 0, dilutedRelics.join(', '));
}

// ======================================= RIG C — DOWNWARD SIGN ORDERING
{
  const inverted: string[] = [];
  for (const a of ITEM_AFFIX_LIST) {
    for (let t = 0; t < a.tiers.length; t++) {
      for (const [lo, hi] of a.tiers[t].ranges) {
        if (lo > hi) inverted.push(`${a.id}@T${t}[${lo},${hi}]`);
      }
    }
  }
  check('all affix tier windows satisfy lo <= hi (sign ordering intact)',
    inverted.length === 0, inverted.join(', '));

  const rng = mulberry32(0xc2af7);
  const w = makeSimWorld('magician', 0xc2af7);
  const p = w.player;
  const baseDecay = p.sheet.get('wardDecay');
  const baseDelay = p.sheet.get('esRechargeDelay');

  const helm = rollItem({ ilvl: 45, rarity: 'rare', baseId: 'helmet_es', withFamily: 'ward_retention', rng })!;
  const chest = rollItem({ ilvl: 45, rarity: 'rare', baseId: 'chest_es', withFamily: 'es_delay', rng })!;
  p.sheet.setSource('probe-downward', [...compileItemMods(helm), ...compileItemMods(chest)]);

  check('ward_retention lowers wardDecay on an actor sheet',
    p.sheet.get('wardDecay') < baseDecay,
    `${baseDecay.toFixed(4)} -> ${p.sheet.get('wardDecay').toFixed(4)}`);
  check('es_delay lowers esRechargeDelay on an actor sheet',
    p.sheet.get('esRechargeDelay') < baseDelay,
    `${baseDelay.toFixed(3)}s -> ${p.sheet.get('esRechargeDelay').toFixed(3)}s`);
  p.sheet.removeSource('probe-downward');

  // Bench crafting + Oracle reroll across downward ladders
  const wrDef = ITEM_AFFIXES.ward_retention;
  const lowCraft = rollCraftedAffix(wrDef, 4, () => 0.05, 0);
  const highCraft = rollCraftedAffix(wrDef, 4, () => 0.95, 1);
  const rerolled = rollRerolledAffix(wrDef, helm, () => 0.8, 0.9);
  check('downward ladder crafts and Oracle-rerolls cleanly (high minigame score climbs toward best tier)',
    !!lowCraft && !!highCraft && !!rerolled && highCraft.tier <= lowCraft.tier,
    `lowTier=${lowCraft?.tier} highTier=${highCraft?.tier} rerollTier=${rerolled?.tier}`);
}

// ======================================= RIG D — MAGIC-ONLY & MAX RESISTANCES
{
  const rng = mulberry32(0xb10e);
  for (const [famId, baseId] of [
    ['proc_jackpot_arc', 'amulet_opal'],
    ['double_damage', 'gloves_evasion'],
    ['cull_strike', 'amulet_amber'],
    ['proc_forgebound', 'ring_iron'],
  ] as const) {
    const def = ITEM_AFFIXES[famId];
    check(`magic-only chase '${famId}': every tier is magicOnly`,
      !!def && def.tiers.length > 0 && def.tiers.every(t => t.magicOnly === true));
    const blue = rollItem({ ilvl: 45, rarity: 'magic', baseId, withFamily: famId, rng });
    const rare = rollItem({ ilvl: 45, rarity: 'rare', baseId, withFamily: famId, rng });
    check(`magic-only chase '${famId}': rolls on magic ${baseId}, never on rare`,
      !!blue && blue.affixes.some(a => a.id === famId)
      && (!!rare && !rare.affixes.some(a => a.id === famId)));
  }

  for (const [famId, statId] of [
    ['max_res_fire', 'fireResMax'],
    ['max_res_cold', 'coldResMax'],
    ['max_res_lightning', 'lightningResMax'],
    ['max_res_chaos', 'chaosResMax'],
  ] as const) {
    const def = ITEM_AFFIXES[famId];
    check(`max-res '${famId}': discrete +3% (magicOnly), +2%, +1% tiers`,
      !!def && def.tiers.length === 3
      && def.tiers[0].magicOnly === true && def.tiers[0].ranges[0][0] === 0.03
      && !def.tiers[1].magicOnly && def.tiers[1].ranges[0][0] === 0.02
      && !def.tiers[2].magicOnly && def.tiers[2].ranges[0][0] === 0.01);
    const rare = rollItem({ ilvl: 50, rarity: 'rare', baseId: 'amulet_amber', withFamily: famId, rng })!;
    const modLine = compileItemMods(rare).find(m => m.stat === statId);
    check(`max-res '${famId}': rare roll lands exact 1% or 2% ceiling`,
      !!modLine && (modLine.value === 0.01 || modLine.value === 0.02),
      `value=${modLine?.value}`);
  }
}

// ======================================= RIG E — HYBRIDS & OVERCAP GAUGES
{
  const rng = mulberry32(0x0fe2ca9);
  const plainPlate = rollItem({ ilvl: 40, rarity: 'common', baseId: 'chest_armor', rng: () => 0.5 })!;
  const hybridPlate: typeof plainPlate = {
    ...plainPlate,
    rarity: 'magic',
    affixes: [{ id: 'hybrid_armor_life', tier: 1, rolls: [1, 1] }],
  };
  const baseArmor = foldOwnStats(ITEM_BASES.chest_armor, plainPlate).find(f => f.stat === 'armor')!.value;
  const hybridArmor = foldOwnStats(ITEM_BASES.chest_armor, hybridPlate).find(f => f.stat === 'armor')!.value;
  const compiled = compileItemMods(hybridPlate);
  check('hybrid_armor_life folds local % armor into header AND emits global flat life',
    hybridArmor > baseArmor && compiled.some(m => m.stat === 'life' && m.kind === 'flat' && m.value > 0),
    `armor ${baseArmor} -> ${hybridArmor}`);

  const w = makeSimWorld('pyromancer', 0x0fe2ca9);
  const p = w.player;
  const overcapRing = rollItem({ ilvl: 45, rarity: 'rare', baseId: 'ring_iron', withFamily: 'overcap_fire_dmg', rng })!;
  const fireTags = new Set(['fire'] as const);
  p.sheet.setSource('overcap-gear', compileItemMods(overcapRing));
  p.sheet.setSource('overcap-res', [mod('fireRes', 'flat', 0.75)]);
  for (let i = 0; i < 8; i++) w.update(0.05);
  const dmgAtCap = p.sheet.get('damage', fireTags);
  p.sheet.setSource('overcap-res', [mod('fireRes', 'flat', 1.00)]); // +25% over 75% cap -> 5 stacks of overcap5:fire
  for (let i = 0; i < 8; i++) w.update(0.05);
  const dmgOvercapped = p.sheet.get('damage', fireTags);
  check('overcap_fire_dmg scales fire damage when uncapped fireRes exceeds fireResMax',
    dmgOvercapped > dmgAtCap,
    `atCap=${dmgAtCap.toFixed(3)} overcapped=${dmgOvercapped.toFixed(3)}`);
}

// ======================================= RIG F — LIVE EXECUTION OF AFFIX PROCS
{
  check('all 6 AFFIX_PROC_DEFS registered into PROCS',
    AFFIX_PROC_DEFS.length === 6 && AFFIX_PROC_DEFS.every(d => PROCS[d.id] === d));

  const w = makeSimWorld('warrior', 0x920c5);
  const p = w.player;
  p.pos = vec(700, 700);
  const foe = w.createMonster('zombie', 10, 'enemy');
  foe.pos = vec(748, 700);
  foe.sheet.setSource('rig', [mod('life', 'override', 50000), mod('evasion', 'override', 0)]);
  foe.fillResources();
  w.actors = [p, foe];

  const texts: string[] = [];
  const origText = w.text.bind(w);
  w.text = (...args) => { texts.push(args[1]); return origText(...args); };

  const api = w as unknown as {
    executeProc(proc: ProcDef, caster: Actor, inst: SkillInstance | null, target: Actor | null, depth?: number): void;
  };
  const cleave = makeSkillInstance({ ...SKILLS.cleave, requirements: undefined, useTime: 0 }, 1);

  // 1. ward_glassburst: casts frost_nova on self, chilling nearby foe
  const foeLifeBefore = foe.life;
  api.executeProc(PROCS.ward_glassburst, p, null, null);
  check('live proc ward_glassburst: casts frost_nova around wearer, damaging & chilling nearby enemy',
    foe.life < foeLifeBefore && foe.statuses.some(s => s.id === 'chill'));

  // 2. aegis_purification: cleanses damaging ailments on block + emits procCue
  p.applyStatus('bleed', 10, 4, 'probe');
  p.applyStatus('burn', 10, 4, 'probe');
  p.procCuePulses = [];
  api.executeProc(PROCS.aegis_purification, p, null, foe);
  check('live proc aegis_purification: purges bleed & burn and emits ringingBuckler cue',
    !p.statuses.some(s => s.id === 'bleed' || s.id === 'burn') && p.procCuePulses.length > 0);

  // 3. wisp_harvest: grants Ward on orbPickup
  p.ward = 0;
  p.procCuePulses = [];
  api.executeProc(PROCS.wisp_harvest, p, null, null);
  check('live proc wisp_harvest: seals fresh Ward and emits shoreWard cue',
    p.ward > 6 && p.procCuePulses.length > 0, `ward=${p.ward.toFixed(1)}`);

  // 4. spellweaver_surge: grants castSpeed + manaRegen buff on esRechargeStart
  const castBefore = p.sheet.get('castSpeed');
  api.executeProc(PROCS.spellweaver_surge, p, null, null);
  check('live proc spellweaver_surge: applies spellweaver_surge buff boosting castSpeed',
    p.buffs.has('spellweaver_surge') && p.sheet.get('castSpeed') > castBefore);

  // 5. iron_rebound: banks Endurance when poise re-arms (with positive maxEndurance)
  p.sheet.setSource('endurance-pool', [mod('endurance', 'flat', 100)]);
  p.endurance = 0;
  api.executeProc(PROCS.iron_rebound, p, null, null);
  check('live proc iron_rebound: fortifies Endurance pool on poiseRearmed',
    p.endurance > 8, `endurance=${p.endurance.toFixed(1)}`);

  // 6. mi_undead_knell: tolls death_knell nova at target, damaging & weakening nearby enemies
  foe.statuses = [];
  const lifeBeforeKnell = foe.life;
  api.executeProc(PROCS.mi_undead_knell, p, cleave, foe);
  check('live proc mi_undead_knell: casts death_knell nova at slain target site',
    foe.life < lifeBeforeKnell, `damage=${(lifeBeforeKnell - foe.life).toFixed(1)}`);

  const leakedNames = AFFIX_PROC_DEFS.filter(d => texts.some(t => t.includes(d.name)));
  check('SHOW, DONT TELL: zero affix proc names emitted as floating combat captions',
    leakedNames.length === 0, leakedNames.map(d => d.name).join(', '));
}

// ======================================= RIG G — RELIQUARY DEBUTS & SCALING
{
  const newRelicIds = [
    'relic_ward', 'relic_poise', 'relic_satellite', 'relic_ambush',
    'relic_status_potency', 'relic_guard_strength', 'relic_ailment_cleansing', 'relic_poise_break',
  ];
  const missingDebut = newRelicIds.filter(id => !(RELIQUARY_CFG.affixDebut[id] > 1));
  check('all 8 new Relic affixes declare explicit progression debuts in RELIQUARY_CFG.affixDebut',
    missingDebut.length === 0, missingDebut.join(', '));

  const missingRelicReg = newRelicIds.filter(id => !RELIC_AFFIXES.some(a => a.id === id));
  check('all 8 new Relic affixes are enrolled in RELIC_AFFIXES',
    missingRelicReg.length === 0, missingRelicReg.join(', '));

  const missingScalable = ['wardGain', 'poise', 'guardStrength', 'afflictionExpiry']
    .filter(s => !(s in RELIC_SCALABLE));
  check('new Relic stat families opt into RELIC_SCALABLE empowerment caps',
    missingScalable.length === 0, missingScalable.join(', '));
}

console.log(failed === 0 ? '\nprobe_affixgamut: ALL GREEN' : `\nprobe_affixgamut: ${failed} FAILURE(S)`);
process.exit(failed === 0 ? 0 : 1);
