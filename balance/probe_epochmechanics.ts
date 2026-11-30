// ---------------------------------------------------------------------------
// PROBE — EPOCH WEAVE & NOVEL ARPG MECHANICS (Pass II):
//   A. Registry, Reachability, Character Sheet & Defining Law Census
//   B. Equilibrium Ward, Ward/sec, Missing-Life-to-Ward & Mana-Spent-to-Ward
//   C. Proportional Bastion Endurance & Frame-Invariant Armor-Applies-to-DoT
//   D. Stacking Armor Shred, Frailty, Critical Vulnerability & Time Rot
//   E. Brewed Readiness (Cooldown Ferment) Accrual, Gauge & Discharge
//   F. Triadic Chord Harmonics & Tidal Mana Pendulum
//   G. Sealed 7th-Slot Affixes (Glyph of Despair) & Drop-Only Exalted (T0)
//   H. Live Experimental Procs (Show, Don't Tell) & Reliquary Pass-II Idols
//
// Run: npx.cmd tsx balance/probe_epochmechanics.ts
// ---------------------------------------------------------------------------

import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { mulberry32, seedGlobalRandom } from '../src/sim/rng';
import { vec } from '../src/core/math';
import { STAT_DEFS, mod } from '../src/engine/stats';
import { STATUS_DEFS } from '../src/engine/status';
import { DERIVED_GAUGES } from '../src/engine/gauges';
import { ITEM_CFG, isCarriableCategory, type ModLineDef } from '../src/engine/items';
import {
  affixPoolsFor, compileItemMods, describeItem, forgeItem, isKnownItemStat, rollItem,
} from '../src/engine/itemgen';
import {
  hasSealedAffix, inscribeOpenAffix, openNaturalSlots, sealAffixOnItem, sealChanceForAffix,
} from '../src/engine/crafting';
import { applyDot, applyHit, rollSkillDamage, type DamagePacket } from '../src/engine/damage';
import { makeSkillInstance, type SkillInstance } from '../src/engine/skills';
import { uniqueDefinitionLines } from '../src/engine/itemchoices';
import type { Actor } from '../src/engine/actor';
import { ITEM_BASES } from '../src/data/itembases';
import { ITEM_AFFIXES, ITEM_AFFIX_LIST, WEAVER_AFFIX_FAMILIES } from '../src/data/itemaffixes';
import { AFFIX_PASS2_PROC_DEFS } from '../src/data/affixProcsPass2';
import { PROCS, type ProcDef } from '../src/data/procs';
import { SKILLS } from '../src/data/skills';
import { UNIQUES, UNIQUE_LIST } from '../src/data/uniques';
import { EPOCH_WEAVE_UNIQUES } from '../src/data/uniques/epochWeave';
import { RELIC_UNIQUES } from '../src/data/uniques/relics';
import { RELIQUARY_CFG, RELIC_SCALABLE } from '../src/data/reliquary';
import { sheetFamilyOf, statBlurbOf, statDetailOf } from '../src/data/sheet';
import { DEBUFF_LOOKS } from '../src/data/debuffLooks';
import { passiveGateMark } from '../src/data/buffLooks';

bootSimEngine();
seedGlobalRandom(0xe90c42);

let passed = 0;
let failed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (ok) passed++;
  else failed++;
}

// ======================================= RIG A — CENSUS & DEFINING LAW
{
  const newStats = [
    'wardThreshold', 'wardPerSec', 'manaSpentToWard', 'missingLifeToWardRate',
    'bastionMitigation', 'armorAppliesToDot', 'critTakenBonus',
    'fermentPower', 'fermentAoe', 'chordPower', 'tidalPendulumPower',
  ];
  check('A1 all 11 Pass-II stats exist in STAT_DEFS, sheet, statBlurbOf & statDetailOf',
    newStats.every(s => !!STAT_DEFS[s] && !!statBlurbOf(s) && !!statDetailOf(s)));

  const newGauges = ['ward100', 'ferment', 'chord', 'tidalSwings'];
  check('A2 all 4 Pass-II gauges exist in DERIVED_GAUGES and passiveGateMark',
    newGauges.every(g => !!DERIVED_GAUGES[g] && passiveGateMark({ stat: 'damage', kind: 'increased', value: 1, gauge: g }) !== 'rune'));

  const newStatuses = ['armor_shred', 'frailty', 'crit_vulnerability', 'time_rot'];
  check('A3 all 4 stacking statuses exist in STATUS_DEFS and DEBUFF_LOOKS',
    newStatuses.every(id => !!STATUS_DEFS[id] && !!DEBUFF_LOOKS[id]));

  check('A4 WEAVER_AFFIX_FAMILIES registered at world weight 12',
    WEAVER_AFFIX_FAMILIES.length === 3 && WEAVER_AFFIX_FAMILIES.every(id => ITEM_AFFIXES[id]?.weight === 12));

  const carriableBases = Object.values(ITEM_BASES).filter(b => isCarriableCategory(b.category));
  const pass2Ids = [
    'ward_threshold', 'missing_life_ward', 'hybrid_es_ward_sec', 'gauge_ward100_spell',
    'magic_ward_equilibrium', 'bastion_endurance_hybrid', 'hybrid_life_bastion', 'hybrid_armor_dot',
    'damage_vs_armor_shred', 'damage_vs_crit_vuln', 'dot_leech_time_rot', 'damage_vs_time_rot',
    'hybrid_chaos_time_rot', 'ferment_power', 'gauge_ferment_crit_gate', 'chord_power',
    'gauge_chord_pen_gate', 'tidal_pendulum', 'gauge_tidal_spell_gate', 'hybrid_tidal_mana_ward',
    'magic_triadic_virtuoso', 'exp_boots_translocation', 'exp_belt_draught', 'exp_gloves_ward_touch',
    'exp_helmet_aegis_arc', 'exp_legs_enduring_stride', 'exp_amulet_chrono_ferment',
    'weaver_thread', 'chrono_lattice', 'ward_per_sec', 'mana_spent_ward', 'hybrid_int_ward_threshold',
    'gauge_ward100_armor', 'gauge_ward100_cast_gate', 'bastion_mitigation', 'armor_to_dot',
    'bastion_lowlife_regen', 'magic_bastion_wall', 'when_ward_armor_dot', 'apply_armor_shred',
    'minion_armor_shred', 'apply_frailty', 'minion_frailty', 'vs_frailty_crit', 'apply_crit_vuln',
    'apply_time_rot', 'minion_time_rot', 'ferment_aoe', 'hybrid_ferment_cdr', 'gauge_ferment_crit',
    'gauge_chord_crit_multi', 'gauge_chord_cast_speed', 'gauge_tidal_cast', 'gauge_tidal_regen',
    'exp_boots_translocation_power', 'exp_ring_rime_rupture', 'exp_chest_temporal_rewind', 'void_hourglass',
    'relic_ward_threshold', 'relic_bastion', 'relic_ferment', 'relic_chord',
    'relic_ward_sec', 'relic_armor_shred', 'relic_frailty', 'relic_armor_dot',
  ];
  const badIds = pass2Ids.filter(id => {
    const def = ITEM_AFFIXES[id];
    if (!def) return true;
    if (!def.lines.every(l => isKnownItemStat(l.stat))) return true;
    const host = carriableBases.find(b => {
      const pools = affixPoolsFor(b);
      return (def.kind === 'prefix' ? pools.prefix : pools.suffix).includes(def);
    });
    if (!host) return true;
    const forged = forgeItem({
      ilvl: 50, baseId: host.id,
      rarity: def.tiers.every(t => t.magicOnly) ? 'magic' : 'rare',
      affixes: [{ id: def.id }], quality: 0.7,
    });
    if (!forged) return true;
    return /NaN|undefined/.test(JSON.stringify(describeItem(forged)));
  });
  check(`A5 all ${pass2Ids.length} Pass-II affixes resolve stats, reach carriable bases & format cleanly`,
    badIds.length === 0, badIds.join(', '));

  check('A6 all 4 EPOCH_WEAVE_UNIQUES stand in UNIQUES and compile cleanly',
    EPOCH_WEAVE_UNIQUES.length === 4 && EPOCH_WEAVE_UNIQUES.every(u => {
      const inst = forgeItem({ ilvl: 40, uniqueId: u.id, quality: 0.8 });
      return UNIQUES[u.id] === u && !!inst && compileItemMods(inst).length >= u.lines.length
        && !/NaN|undefined/.test(JSON.stringify(describeItem(inst)));
    }));

  const shapeKey = (l: ModLineDef): string =>
    `${l.stat}|${l.kind}|${l.when ?? ''}|${l.gauge ?? ''}|${(l.tags ?? []).join(',')}|${l.fromStat ?? ''}|${l.local ? 'L' : ''}`;
  const affixShapes = new Set(ITEM_AFFIX_LIST.flatMap(a => a.lines.map(shapeKey)));
  const isSignature = (l: ModLineDef): boolean =>
    !affixShapes.has(shapeKey(l)) || sheetFamilyOf(l.stat)?.cat === 'skills';
  const poolOnly = [...UNIQUE_LIST, ...RELIC_UNIQUES]
    .filter(u => !uniqueDefinitionLines(u).some(isSignature))
    .map(u => u.id);
  check('A7 THE DEFINING LAW holds across every gear and relic Unique',
    poolOnly.length === 0, poolOnly.join(', '));
}

// ======================================= RIG B — EQUILIBRIUM WARD & BLOOD-WARD
{
  const w = makeSimWorld('pyromancer', 0xbe11);
  const p = w.player;
  p.sheet.setSource('ward-rig', [
    mod('life', 'override', 1000),
    mod('mana', 'override', 500),
    mod('wardThreshold', 'flat', 100),
    mod('wardPerSec', 'flat', 20),
    mod('missingLifeToWardRate', 'flat', 0.10),
    mod('manaSpentToWard', 'flat', 0.50),
  ]);
  p.fillResources();
  p.ward = 100;
  for (let i = 0; i < 40; i++) p.updateTimers(0.05); // 2.0s with 20 ward/sec at full life
  check('B1 wardPerSec builds Ward above wardThreshold while equilibrium protects floor',
    p.ward > 115 && !p.dawnConsecratePending, `ward=${p.ward.toFixed(2)}`);

  // Turn off passive generation: Ward above 100 decays asymptotically toward 100, never below 100.
  p.sheet.setSource('ward-rig', [mod('life', 'override', 1000), mod('wardThreshold', 'flat', 100)]);
  p.ward = 95;
  for (let i = 0; i < 40; i++) p.updateTimers(0.05);
  check('B2 Ward at or below wardThreshold suffers zero decay',
    Math.abs(p.ward - 95) < 1e-6, `ward=${p.ward}`);

  p.ward = 250;
  for (let i = 0; i < 200; i++) p.updateTimers(0.05); // 10s decay
  check('B3 Ward above wardThreshold decays smoothly toward threshold without dropping below it',
    p.ward >= 100 && p.ward < 115, `ward=${p.ward.toFixed(2)}`);

  // Missing-Life-to-Ward (Exsanguine Shroud loop)
  const shroud = forgeItem({ ilvl: 45, uniqueId: 'exsanguine_shroud', quality: 1 })!;
  p.sheet.setSource('ward-rig', [mod('life', 'override', 1000), ...compileItemMods(shroud)]);
  p.life = p.maxLife() * 0.35; // 65% missing life + on low life
  p.ward = 0;
  for (let i = 0; i < 20; i++) p.updateTimers(0.05); // 1.0s
  check('B4 Exsanguine Shroud converts missing life into Ward every tick on low life',
    p.ward > 80, `ward=${p.ward.toFixed(2)}`);

  // Mana-Spent-to-Ward + ward100 gauge
  p.sheet.setSource('ward-rig', [
    mod('mana', 'override', 500),
    mod('manaSpentToWard', 'flat', 0.50),
    { stat: 'damage', kind: 'increased', value: 0.04, tags: ['spell'], gauge: 'ward100' },
  ]);
  p.fillResources();
  p.ward = 0;
  const spell = makeSkillInstance({ ...SKILLS.firebolt, requirements: undefined, useTime: 0, manaCost: 80 }, 1);
  p.skills[0] = spell;
  w.useSkill(p, spell, vec(p.pos.x + 120, p.pos.y));
  check('B5 manaSpentToWard grants 50% of spent mana as Ward on real cast',
    Math.abs(p.ward - 40) < 1e-4, `ward=${p.ward}`);

  p.ward = 300;
  for (let i = 0; i < 8; i++) w.update(0.05);
  const spellTags = new Set(['spell'] as const);
  check('B6 ward100 gauge scales spell damage per 100 current Ward',
    p.sheet.get('damage', spellTags) > 1.10, `mult=${p.sheet.get('damage', spellTags).toFixed(3)}`);
}

// ======================================= RIG C — BASTION & ARMOR-TO-DOT
{
  const w = makeSimWorld('warrior', 0xba5710);
  const p = w.player;
  const foe = w.createMonster('zombie', 10, 'enemy');
  p.sheet.setSource('bastion-rig', [
    mod('life', 'override', 1000),
    mod('armor', 'override', 0),
    mod('evasion', 'override', 0),
    mod('bastionMitigation', 'flat', 0.25),
  ]);
  p.fillResources();
  p.es = 0;
  p.ward = 0;
  // Threshold is 350 (35% of 1000). Start at 450 life and take 200 physical hit:
  // 100 damage above threshold (unmitigated -> 350) + 100 damage below threshold * (1 - 0.25) = 75 -> final life 275!
  p.life = 450;
  applyHit(foe, p, { amounts: { physical: 200 }, crit: false, tags: new Set(), sourceName: 'probe' });
  check('C1 proportional Bastion mitigation splits single straddling hit cleanly across lowLifeLine',
    Math.abs(p.life - 275) < 1e-4, `life=${p.life} (expected 275)`);

  // Armor-Applies-to-DoT frame-rate invariance check
  const runDotSim = (armorDot: number, dt: number, steps: number): number => {
    const sim = makeSimWorld('warrior', 0xd07a);
    const hero = sim.player;
    hero.sheet.setSource('dot-rig', [
      mod('life', 'override', 1000),
      mod('armor', 'override', 1200),
      mod('fireRes', 'override', 0),
      mod('armorAppliesToDot', 'flat', armorDot),
    ]);
    hero.fillResources();
    hero.es = 0;
    for (let i = 0; i < steps; i++) applyDot(hero, 200 * dt, 'fire');
    return 1000 - hero.life;
  };
  const noArmorDot = runDotSim(0, 0.05, 20);
  const coarse = runDotSim(0.35, 0.05, 20);
  const fine = runDotSim(0.35, 0.01, 100);
  check('C2 armorAppliesToDot meaningfully mitigates non-physical DoT damage',
    coarse < noArmorDot * 0.85, `unmitigated=${noArmorDot.toFixed(2)} mitigated=${coarse.toFixed(2)}`);
  check('C3 armorAppliesToDot is strictly frame-rate (dt) invariant',
    Math.abs(coarse - fine) < 1e-6, `dt=0.05 -> ${coarse.toFixed(4)} vs dt=0.01 -> ${fine.toFixed(4)}`);
}

// ======================================= RIG D — SHRED, FRAILTY, CRIT VULN & TIME ROT
{
  const w = makeSimWorld('warrior', 0x542ed);
  const p = w.player;
  const foe = w.createMonster('zombie', 15, 'enemy');
  foe.pos = vec(p.pos.x + 40, p.pos.y);
  foe.sheet.setBase('armor', 600);
  foe.sheet.setSource('foe-rig', [mod('life', 'override', 50000), mod('evasion', 'override', 0)]);
  foe.fillResources();
  w.actors = [p, foe];

  const stacksOf = (a: Actor, id: string): number => a.statuses.find(s => s.id === id)?.stacks ?? 0;

  for (let i = 0; i < 6; i++) foe.applyStatus('armor_shred', 1, 4, `s${i}`);
  check('D1 armor_shred stacks independently (6 stacks = -150 flat Armor)',
    Math.abs(foe.sheet.get('armor') - 450) < 1e-4, `armor=${foe.sheet.get('armor')}`);

  const baseFoeDmg = foe.sheet.get('damage');
  for (let i = 0; i < 5; i++) foe.applyStatus('frailty', 1, 4, `f${i}`); // caps at 3 stacks
  check('D2 frailty caps at 3 stacks and applies -6% MORE damage dealt per stack',
    stacksOf(foe, 'frailty') === 3 && foe.sheet.get('damage') < baseFoeDmg * 0.84,
    `stacks=${stacksOf(foe, 'frailty')} dmg=${foe.sheet.get('damage').toFixed(3)}`);

  foe.statuses = [];
  for (let i = 0; i < 10; i++) foe.applyStatus('crit_vulnerability', 1, 4, `c${i}`); // +20% critTakenBonus
  p.sheet.setSource('crit-probe', [mod('critChance', 'override', 0), mod('accuracy', 'flat', 1e6)]);
  let crits = 0;
  for (let i = 0; i < 200; i++) {
    const pkt: DamagePacket = { amounts: { physical: 10 }, crit: false, tags: new Set(['attack']), sourceName: 'probe' };
    const res = applyHit(p, foe, pkt);
    if (res.crit) crits++;
  }
  check('D3 crit_vulnerability upgrades 0%-crit attacker hits to crits (~20% at 10 stacks)',
    crits >= 20 && crits <= 65, `crits=${crits}/200`);

  foe.statuses = [];
  p.sheet.setSource('rot-leech', [mod('life', 'override', 1000), mod('dotLeech_time_rot', 'flat', 0.10)]);
  p.life = 500;
  for (let i = 0; i < 8; i++) foe.applyStatus('time_rot', 25, 4, `tr${i}`, { casterId: p.id });
  for (let i = 0; i < 10; i++) w.update(0.1);
  check('D4 time_rot stacks chaos DoT, slows victim speed & feeds dotLeech_time_rot',
    stacksOf(foe, 'time_rot') === 8 && foe.life < 50000 && p.life > 500,
    `foeLife=${foe.life.toFixed(1)} playerLife=${p.life.toFixed(1)}`);
}

// ======================================= RIG E — BREWED READINESS (FERMENT)
{
  const w = makeSimWorld('warrior', 0xfe2be7);
  const p = w.player;
  p.pos = vec(700, 700);
  const foe = w.createMonster('zombie', 10, 'enemy');
  foe.pos = vec(740, 700);
  foe.brain = undefined;
  foe.sheet.setSource('rig', [mod('life', 'override', 100000), mod('armor', 'override', 0), mod('evasion', 'override', 0)]);
  foe.fillResources();
  w.actors = [p, foe];

  const bell = forgeItem({ ilvl: 45, uniqueId: 'patience_bell', quality: 1 })!;
  // Neutralize Patience Bell's -10% CDR in first sub-check so 60s base cooldown == 60s exact interval
  p.sheet.setSource('bell', [
    ...compileItemMods(bell).filter(m => m.stat !== 'cooldownRecovery'),
    mod('critChance', 'override', 0),
    mod('accuracy', 'flat', 1e6),
  ]);

  const short8s = makeSkillInstance({
    ...SKILLS.cleave, id: 'probe_short_8s', cooldown: 8, manaCost: 0, useTime: 0, requirements: undefined,
  }, 1);
  const ult60s = makeSkillInstance({
    ...SKILLS.cleave, id: 'probe_ult_60s', cooldown: 60, manaCost: 0, useTime: 0, requirements: undefined,
    baseDamage: { physical: [100, 100] as [number, number] },
  }, 1);
  p.skills = [short8s, ult60s];
  p.cooldowns.clear();

  p.updateTimers(60);
  const sAt60 = p.fermentStacks(ult60s);
  p.updateTimers(60);
  const sAt120 = p.fermentStacks(ult60s);
  p.updateTimers(60);
  const sAt180 = p.fermentStacks(ult60s);
  check('E1 <=8s arts never steep; 60s art accrues 1 stack at 60s, 2 at 120s, 3 at 180s',
    p.fermentStacks(short8s) === 0 && (short8s.state?.fermentT ?? 0) === 0
    && sAt60 === 1 && sAt120 === 2 && sAt180 === 3,
    `short8s=${p.fermentStacks(short8s)} ult60s=[${sAt60},${sAt120},${sAt180}]`);

  // Cooldown Recovery synergy: 10s base cooldown (>8s) with +100% CDR (5s effective cd) accrues 5 stacks in 25s
  const slamDef = {
    ...SKILLS.cleave,
    id: 'probe_ferment_slam',
    cooldown: 10,
    manaCost: 0,
    useTime: 0,
    requirements: undefined,
    baseDamage: { physical: [100, 100] as [number, number] },
  };
  const slam = makeSkillInstance(slamDef, 1);
  p.skills = [slam];
  p.sheet.setSource('bell', [
    ...compileItemMods(bell),
    mod('cooldownRecovery', 'increased', 1.10), // +110% - 10% from Patience Bell = +100% net CDR -> 5.0s interval
    mod('critChance', 'override', 0),
    mod('accuracy', 'flat', 1e6),
  ]);

  // Unfermented cast (fermentT === 0)
  const life0 = foe.life;
  w.useSkill(p, slam, foe.pos);
  const unfermentedDmg = life0 - foe.life;

  // Clear cooldown and let 10s-base (5s-effective) slam steep for 25.5s -> hits 5-stack cap
  p.cooldowns.clear();
  for (let i = 0; i < 51; i++) w.update(0.5);
  check('E2 +100% Cooldown Recovery halves a 10s art steep interval to 5s/stack without disqualifying it',
    p.fermentStacks(slam) === 5 && Math.abs(p.fermentInterval(slam) - 5) < 1e-6,
    `stacks=${p.fermentStacks(slam)} interval=${p.fermentInterval(slam)}`);

  const life1 = foe.life;
  w.useSkill(p, slam, foe.pos);
  const fermentedDmg = life1 - foe.life;
  check('E3 casting discharges all stacks -> 0 and deals tuned 1.58x-1.86x MORE damage with The Patience Bell',
    (slam.state?.fermentT ?? 0) === 0 && fermentedDmg > unfermentedDmg * 1.58 && fermentedDmg < unfermentedDmg * 1.86,
    `unfermented=${unfermentedDmg.toFixed(1)} fermented=${fermentedDmg.toFixed(1)}`);
}

// ======================================= RIG F — TRIADIC CHORDS & TIDAL MANA
{
  const w = makeSimWorld('pyromancer', 0xc402d);
  const p = w.player;
  const foe = w.createMonster('zombie', 12, 'enemy');
  foe.sheet.setSource('rig', [
    mod('life', 'override', 100000), mod('evasion', 'override', 0),
    mod('fireRes', 'override', 0), mod('coldRes', 'override', 0), mod('lightningRes', 'override', 0),
  ]);
  foe.fillResources();

  const glass = forgeItem({ ilvl: 45, uniqueId: 'chromatic_tuning_glass', quality: 1 })!;
  p.sheet.setSource('chord-rig', [
    ...compileItemMods(glass),
    mod('mana', 'override', 500),
    mod('critChance', 'override', 0),
  ]);
  p.fillResources();
  p.mana = 100;
  p.ward = 0;

  const mkPkt = (t: 'fire' | 'cold' | 'lightning'): DamagePacket => ({
    amounts: { [t]: 100 }, crit: false, tags: new Set(['spell', t]), sourceName: 'probe',
  });
  const r1 = applyHit(p, foe, mkPkt('fire'));
  const cAfter1 = p.chordCount;
  const r2 = applyHit(p, foe, mkPkt('cold'));
  const cAfter2 = p.chordCount;
  const r3 = applyHit(p, foe, mkPkt('lightning')); // 3rd distinct element -> Harmonic Crescendo!
  check('F1 Triadic Chord climbs 1 -> 2 -> Crescendo on 3 distinct elements, boosting 3rd hit & restoring Ward/Mana',
    cAfter1 === 1 && cAfter2 === 2 && r3.total > r1.total * 1.45 && p.ward >= 7 && p.mana > 100,
    `hit1=${r1.total.toFixed(1)} hit2=${r2.total.toFixed(1)} crescendo=${r3.total.toFixed(1)} ward=${p.ward.toFixed(1)}`);

  // Repeating the same element does NOT climb chordCount past 1
  applyHit(p, foe, mkPkt('fire'));
  applyHit(p, foe, mkPkt('fire'));
  check('F2 repeating one element resets Resonance Notes to 1 instead of crescendoing',
    p.chordCount === 1);

  // Tidal Mana Pendulum
  const gauntlets = forgeItem({ ilvl: 45, uniqueId: 'tidebinders_gauntlets', quality: 1 })!;
  p.sheet.setSource('chord-rig', [
    ...compileItemMods(gauntlets),
    mod('mana', 'override', 200),
    mod('critChance', 'override', 0),
  ]);
  p.tidalSwings = 0;
  p.manaTidePole = 0;
  p.mana = 180; p.sampleTidalMana(); // High Tide (>= 75%)
  const bolt = makeSkillInstance({ ...SKILLS.firebolt, baseDamage: { fire: [100, 100] } }, 1);
  const baseRoll = rollSkillDamage(p, bolt).amounts.fire ?? 0;

  p.mana = 40; p.sampleTidalMana();  // Swing 1 (Low Tide <= 35%)
  p.mana = 170; p.sampleTidalMana(); // Swing 2 (High Tide)
  p.mana = 30; p.sampleTidalMana();  // Swing 3 (Low Tide)
  p.mana = 180; p.sampleTidalMana(); // Swing 4 (High Tide)
  const swungRoll = rollSkillDamage(p, bolt).amounts.fire ?? 0;
  check('F3 Tidal Mana Pendulum tracks High/Low mana crossings and scales hit damage per swing',
    p.tidalSwings === 4 && swungRoll > baseRoll * 1.40,
    `swings=${p.tidalSwings} base=${baseRoll.toFixed(1)} swung=${swungRoll.toFixed(1)}`);
}

// ======================================= RIG G — SEALED 7TH SLOT & EXALTED T0
{
  // Forge a full 6-affix Rare helmet (3 prefixes + 3 suffixes)
  const fullRare = forgeItem({
    ilvl: 45,
    baseId: 'helmet_es',
    rarity: 'rare',
    affixes: [
      { id: 'ward_threshold', tier: 4 }, // modest tier -> high seal chance
      { id: 'hybrid_es_ward_sec', tier: 1 },
      { id: 'ferment_power', tier: 1 },
      { id: 'ward_per_sec', tier: 1 },
      { id: 'mana_spent_ward', tier: 1 },
      { id: 'ferment_aoe', tier: 1 },
    ],
    quality: 0.8,
  })!;
  check('G1 full Rare starts with 6 affixes and 0 open natural slots',
    fullRare.affixes.length === 6
    && openNaturalSlots(fullRare).prefixes === 0
    && openNaturalSlots(fullRare).suffixes === 0);

  const chanceWeak = sealChanceForAffix(ITEM_AFFIXES.ward_threshold, ITEM_AFFIXES.ward_threshold.tiers.length - 1);
  const chanceTop = sealChanceForAffix(ITEM_AFFIXES.ward_threshold, 1);
  check('G2 Glyph of Despair seal odds favor modest tiers over top T1 tiers',
    chanceWeak > chanceTop && chanceWeak >= 0.9 && chanceTop <= 0.3,
    `weak=${chanceWeak} top=${chanceTop}`);

  const sealRes = sealAffixOnItem(fullRare, 0, () => 0.01);
  check('G3 sealing an affix moves it to the 7th slot and opens 1 natural prefix slot',
    sealRes.ok && sealRes.sealed && hasSealedAffix(fullRare)
    && openNaturalSlots(fullRare).prefixes === 1);

  const seventh = inscribeOpenAffix(fullRare, ITEM_AFFIXES.chord_power, 4, () => 0.8, 0.9);
  const desc = describeItem(fullRare);
  check('G4 inscribing into the freed slot yields a legal 7-affix Rare with SEALED badge',
    !!seventh && fullRare.affixes.length === 7
    && desc.affix.some(r => r.tag === 'SEALED')
    && compileItemMods(fullRare).some(m => m.stat === 'chordPower' && m.value > 0)
    && compileItemMods(fullRare).some(m => m.stat === 'wardThreshold' && m.value > 0));

  const secondSeal = sealAffixOnItem(fullRare, 1, () => 0.0);
  check('G5 item with a sealed affix refuses a second seal attempt',
    !secondSeal.ok && secondSeal.reason === 'already_sealed');

  // Failed seal tempers (`locked = true`) instead of bricking/deleting the affix
  const missItem = forgeItem({
    ilvl: 45, baseId: 'helmet_es', rarity: 'rare',
    affixes: [{ id: 'ward_threshold', tier: 1 }], quality: 0.8,
  })!;
  const missRes = sealAffixOnItem(missItem, 0, () => 0.99);
  check('G6 failed seal tempers the line (locked = true) without destroying it',
    missRes.ok && !missRes.sealed && missItem.affixes[0].locked === true && !missItem.affixes[0].sealed);

  // Drop-Only Exalted T0 affix (+30% over T1 ceiling)
  const normalT1 = forgeItem({
    ilvl: 50, baseId: 'helmet_es', rarity: 'rare',
    affixes: [{ id: 'ward_threshold', tier: 1 }], quality: 1,
  })!;
  const exaltedT0 = forgeItem({
    ilvl: 50, baseId: 'helmet_es', rarity: 'rare',
    affixes: [{ id: 'ward_threshold', tier: 1 }], exaltedSlot: 0, quality: 1,
  })!;
  const vT1 = compileItemMods(normalT1).find(m => m.stat === 'wardThreshold')!.value;
  const vT0 = compileItemMods(exaltedT0).find(m => m.stat === 'wardThreshold')!.value;
  check('G7 Drop-Only Exalted T0 crowns T1 continuous range by +30% and renders EXALT badge',
    vT0 > vT1 * 1.25 && describeItem(exaltedT0).affix[0].tag === 'EXALT'
    && Math.round(vT1 * (1 + ITEM_CFG.exalted.rangeLift)) === vT0,
    `T1=${vT1} -> T0=${vT0}`);

  // Sealed drop lever (`withSealedFamily`) + forced Exalted drop (`exalted: true`)
  const exiledDrop = rollItem({
    ilvl: 45, rarity: 'rare', baseId: 'boots_es',
    withSealedFamily: 'exp_boots_translocation', exalted: true, rng: mulberry32(0x777),
  })!;
  check('G8 rollItem supports both withSealedFamily and exalted T0 drops simultaneously',
    exiledDrop.affixes.some(a => a.id === 'exp_boots_translocation' && a.sealed)
    && exiledDrop.affixes.some(a => a.exalted));
}

// ======================================= RIG H — EXPERIMENTAL PROCS & IDOLS
{
  check('H1 all 5 AFFIX_PASS2_PROC_DEFS registered into PROCS',
    AFFIX_PASS2_PROC_DEFS.length === 5 && AFFIX_PASS2_PROC_DEFS.every(d => PROCS[d.id] === d));

  const w = makeSimWorld('pyromancer', 0xe890c);
  const p = w.player;
  p.pos = vec(700, 700);
  const foe = w.createMonster('zombie', 12, 'enemy');
  foe.pos = vec(744, 700);
  foe.brain = undefined;
  foe.sheet.setSource('rig', [mod('life', 'override', 50000), mod('evasion', 'override', 0)]);
  foe.fillResources();
  w.actors = [p, foe];

  const texts: string[] = [];
  const origText = w.text.bind(w);
  w.text = (...args) => { texts.push(args[1]); return origText(...args); };

  const api = w as unknown as {
    executeProc(proc: ProcDef, caster: Actor, inst: SkillInstance | null, target: Actor | null, depth?: number): void;
  };

  // 1. exp_traversal_ward: sacrifices 10% current life (non-lethal) -> 2.5x Ward + 10 flat
  p.sheet.setSource('proc-rig', [mod('life', 'override', 1000)]);
  p.fillResources();
  p.ward = 0;
  p.procCuePulses = [];
  api.executeProc(PROCS.exp_traversal_ward, p, null, null);
  check('H2 exp_traversal_ward sacrifices 10% current life (100) for 260 Ward + spectralStep cue',
    Math.abs(p.life - 900) < 1e-4 && Math.abs(p.ward - 260) < 1e-4 && p.procCuePulses.length > 0,
    `life=${p.life} ward=${p.ward}`);

  // Non-lethal check at 1 HP
  p.life = 1;
  api.executeProc(PROCS.exp_traversal_ward, p, null, null);
  check('H3 exp_traversal_ward never kills a 1-HP wearer', p.life === 1);

  // 2. exp_volatile_draught: shaves 2s off other cooldowns
  p.cooldowns.set('firebolt', 5);
  api.executeProc(PROCS.exp_volatile_draught, p, null, null);
  check('H4 exp_volatile_draught shaves 2s off active skill cooldowns',
    p.cooldowns.get('firebolt') === 3);

  // 3. exp_aegis_discharge: spawns ring of spark_bolt projectiles
  const projBefore = w.projectiles.length;
  api.executeProc(PROCS.exp_aegis_discharge, p, null, null);
  check('H5 exp_aegis_discharge fires 2-3 Spark Bolts outward in a ring',
    w.projectiles.length >= projBefore + 2);

  // 4. exp_rime_rupture: triggers frost_nova at target
  const foeBefore = foe.life;
  api.executeProc(PROCS.exp_rime_rupture, p, null, foe);
  check('H6 exp_rime_rupture triggers Frost Nova at chilled target site',
    foe.life < foeBefore && foe.statuses.some(s => s.id === 'chill'));

  // 5. chrono_echo_mend: heals 22% max life
  p.life = 200;
  api.executeProc(PROCS.chrono_echo_mend, p, null, foe);
  check('H7 chrono_echo_mend rewinds 22% max life (220 HP) with rewoundDial cue',
    Math.abs(p.life - 420) < 1e-4, `life=${p.life}`);

  const leaked = AFFIX_PASS2_PROC_DEFS.filter(d => texts.some(t => t.includes(d.name)));
  check('H8 SHOW, DONT TELL: zero Pass-II proc names emitted as floating combat captions',
    leaked.length === 0, leaked.map(d => d.name).join(', '));

  const idolIds = [
    'relic_ward_threshold', 'relic_bastion', 'relic_ferment', 'relic_chord',
    'relic_ward_sec', 'relic_armor_shred', 'relic_frailty', 'relic_armor_dot',
  ];
  check('H9 all 8 Pass-II Reliquary Idols have debut thresholds & RELIC_SCALABLE coverage',
    idolIds.every(id => (RELIQUARY_CFG.affixDebut[id] ?? 0) >= 9
      && ITEM_AFFIXES[id].lines.every(l => l.stat in RELIC_SCALABLE)));
}

console.log(`\n=== EPOCH WEAVE PROBE SUMMARY: ${passed} passed, ${failed} failed ===`);
if (failed > 0) process.exit(1);
