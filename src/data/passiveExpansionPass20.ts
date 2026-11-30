// ---------------------------------------------------------------------------
// PASS 20 — Procs, Siphons & Reactive Defenses
// (9 wheels, 54 nodes, 7 Keystones — 1 wheel per attribute wedge)
//
//   - STR: Crimson Tithe (life cost spent -> added flat Physical damage)
//   - FOR: Goliath's Ward (Savage Blow >=20% max life -> Ward/Absorb barrier)
//   - PRW: Braced Cadence (Warcry/Guard/Cooldown art -> next incoming hit staggered)
//   - DEX: Keen Reflex (evading an attack regenerates Insight)
//   - FIN: Razor Clarity (hits striking Insight/Poise reflect Insight+Poise as Thorns)
//   - INT: Sovereign Reserve (Mana Reservation Efficiency for stacking auras/minions)
//   - WIL: Abyssal Syphon (Chaos hit proc -> level-scaling Void Drain life/mana/ES/ward)
//   - WIS: Verdant Aegis (convert Life Regeneration per second into Ward over time)
//   - CHA: Miasmic Bloom (damaging DoT ticks expand outwards in a 125px area pulse)
// ---------------------------------------------------------------------------

import { mod as m } from '../engine/stats';
import { n, type ExpansionCluster } from './passiveExpansionBase';

export const PASS20_CLUSTERS: ExpansionCluster[] = [
  // =========================================================================
  // STRENGTH — Crimson Tithe (Health Cost Expenditure -> Added Physical Damage)
  // =========================================================================
  {
    id: 'exp_p20_str_blood_forged', wedge: 'str', theme: 'life', shape: 'fork', pass: 20,
    nodes: [
      n('entry', 'small', 'Vein-Forged Grip', '+18 maximum life; 10% increased physical damage.', m('life', 'flat', 18), m('damage', 'increased', 0.10, ['physical'])),
      n('a', 'small', 'Arterial Toll', '10% of mana cost paid as life; +14 maximum life.', m('costToLife', 'flat', 0.10), m('life', 'flat', 14)),
      n('b', 'small', 'Sanguine Temper', '+15% of recent life spent on art costs added as flat physical damage.', m('lifeCostToPhys', 'flat', 0.15)),
      n('', 'keystone', 'Crimson Tithe', 'Expending life as an art cost banks life spent over the last 4 seconds (up to 40% maximum life) and adds 35% of that bank as flat physical damage on hits; 20% of mana costs are paid as life; 10% less passive life regeneration.', m('lifeCostToPhys', 'flat', 0.35), m('costToLife', 'flat', 0.20), m('lifeRegen', 'more', -0.10)),
      n('tailA', 'notable', 'Hemorrhagic Edge', '+30% additional recent life-cost converted to flat physical damage; +10% armor penetration.', m('lifeCostToPhys', 'flat', 0.30), m('armorPen', 'flat', 0.10)),
      n('tailB', 'notable', 'Iron-Blood Reserve', '+40 maximum life; +15% healing received; 15% of mana cost paid as life.', m('life', 'flat', 40), m('healTaken', 'increased', 0.15), m('costToLife', 'flat', 0.15)),
    ],
  },

  // =========================================================================
  // FORTITUDE — Goliath's Ward (Savage Blow Absorption Shield)
  // =========================================================================
  {
    id: 'exp_p20_for_savage_bulwark', wedge: 'for', theme: 'bastion', shape: 'fork', pass: 20,
    nodes: [
      n('entry', 'small', 'Braced Ribs', '+16 maximum life; 10% increased armor.', m('life', 'flat', 16), m('armor', 'increased', 0.10)),
      n('a', 'small', 'Impact Buffer', '+6% maximum life gained as Savage Blow absorption shield; 8% increased ward gained.', m('savageAbsorbPct', 'flat', 0.06), m('wardGain', 'increased', 0.08)),
      n('b', 'small', 'Heavy Mantle', '10% increased absorb shield power; +12 maximum poise.', m('absorbPower', 'increased', 0.10), m('poise', 'flat', 12)),
      n('', 'keystone', "Goliath's Ward", 'Taking a Savage Blow (>=20% of maximum life in a single hit, 5s cooldown) immediately raises an absorption Ward shield equal to 24% of your maximum life; +12% guard strength; 10% less evasion.', m('savageAbsorbPct', 'flat', 0.24), m('guardStrength', 'increased', 0.12), m('evasion', 'more', -0.10)),
      n('tailA', 'notable', 'Bastion After-Shock', '+14% additional maximum life gained as Savage Blow absorption shield; 15% increased absorb shield power.', m('savageAbsorbPct', 'flat', 0.14), m('absorbPower', 'increased', 0.15)),
      n('tailB', 'notable', 'Unshaken Frame', '+35 maximum life; 15% slower ward decay; +12% armor.', m('life', 'flat', 35), m('wardDecay', 'more', -0.15), m('armor', 'increased', 0.12)),
    ],
  },

  // =========================================================================
  // PROWESS — Braced Cadence (Warcry / Guard / Cooldown Art -> Next Hit Staggered)
  // =========================================================================
  {
    id: 'exp_p20_prw_warcry_stagger', wedge: 'prw', theme: 'bastion', shape: 'fork', pass: 20,
    nodes: [
      n('entry', 'small', 'Measured Breath', '10% increased warcry cooldown recovery; +10 maximum poise.', m('cooldownRecovery', 'increased', 0.10, ['warcry']), m('poise', 'flat', 10)),
      n('a', 'small', 'Steady Stance', '+8% next-hit stagger share from Braced Cadence; 10% increased guard cooldown recovery.', m('utilityNextStagger', 'flat', 0.08), m('cooldownRecovery', 'increased', 0.10, ['guard'])),
      n('b', 'small', 'Rolling Shoulder', '+0.4s stagger duration window; 8% increased melee damage.', m('staggerWindow', 'flat', 0.4), m('damage', 'increased', 0.08, ['melee'])),
      n('', 'notable', 'Braced Cadence', 'Using a Warcry, Guard, or Cooldown (>=2s) art (4s cooldown) arms 4s of Braced Stagger, diverting 35% of the next incoming hit into Stagger over time.', m('utilityNextStagger', 'flat', 0.35)),
      n('tailA', 'notable', 'Deep Cushion', '+18% additional next-hit stagger share from Braced Cadence; +0.6s stagger duration window.', m('utilityNextStagger', 'flat', 0.18), m('staggerWindow', 'flat', 0.6)),
      n('tailB', 'notable', 'Cadenced Recovery', '15% increased warcry and guard cooldown recovery; 12% of incoming hit damage recuperated over time.', m('cooldownRecovery', 'increased', 0.15, ['warcry']), m('cooldownRecovery', 'increased', 0.15, ['guard']), m('recuperate', 'flat', 0.12)),
    ],
  },

  // =========================================================================
  // DEXTERITY — Keen Reflex (Dodging Regenerates Insight)
  // =========================================================================
  {
    id: 'exp_p20_dex_slipstream_insight', wedge: 'dex', theme: 'guile', shape: 'fork', pass: 20,
    nodes: [
      n('entry', 'small', 'Side-Step Focus', '10% increased evasion; +12 maximum insight.', m('evasion', 'increased', 0.10), m('insight', 'flat', 12)),
      n('a', 'small', 'Clear Footwork', 'Evading an attack restores +4% of maximum insight; 6% increased movement speed.', m('evadeInsightGain', 'flat', 0.04), m('moveSpeed', 'increased', 0.06)),
      n('b', 'small', 'Measured Eye', '12% increased insight efficiency; +10% accuracy.', m('insightEfficiency', 'increased', 0.12), m('accuracy', 'increased', 0.10)),
      n('', 'notable', 'Keen Reflex', 'Evading an attack (0.5s cooldown) restores 12% of your maximum Insight; +18 maximum insight; 12% increased evasion.', m('evadeInsightGain', 'flat', 0.12), m('insight', 'flat', 18), m('evasion', 'increased', 0.12)),
      n('tailA', 'notable', 'Flowing Sidestep', 'Evading an attack restores an additional +8% of maximum insight; 18% increased insight regeneration.', m('evadeInsightGain', 'flat', 0.08), m('insightRegenPct', 'increased', 0.18)),
      n('tailB', 'notable', 'Lucid Riposte', '+10% critical strike chance and 15% increased attack speed if you have evaded recently.', m('critChance', 'flat', 0.10, undefined, 'recentlyEvaded'), m('attackSpeed', 'increased', 0.15, undefined, 'recentlyEvaded')),
    ],
  },

  // =========================================================================
  // FINESSE — Razor Clarity (Insight & Poise Gauge Thorns Reflection)
  // =========================================================================
  {
    id: 'exp_p20_fin_insight_thorns', wedge: 'fin', theme: 'bastion', shape: 'fork', pass: 20,
    nodes: [
      n('entry', 'small', 'Barbed Focus', '+14 maximum insight; +10 maximum poise.', m('insight', 'flat', 14), m('poise', 'flat', 10)),
      n('a', 'small', 'Sharp Poise', '+20% of current insight and poise reflected as thorns when struck.', m('gaugeThornsReflect', 'flat', 0.20)),
      n('b', 'small', 'Needled Riposte', '+8 thorns; 10% increased physical damage.', m('thorns', 'flat', 8), m('damage', 'increased', 0.10, ['physical'])),
      n('', 'keystone', 'Razor Clarity', 'Whenever an enemy hit strikes your Insight or Poise gauge (0.25s cooldown), reflect 75% of your current Insight and Poise back to the attacker as Thorns damage; +25 maximum insight; 12% less maximum life.', m('gaugeThornsReflect', 'flat', 0.75), m('insight', 'flat', 25), m('life', 'more', -0.12)),
      n('tailA', 'notable', 'Spined Lucidity', '+45% additional Insight and Poise gauge thorns reflection; +20 maximum poise.', m('gaugeThornsReflect', 'flat', 0.45), m('poise', 'flat', 20)),
      n('tailB', 'notable', 'Cutting Insight', '+18% insight efficiency; +12% thorns added to your hits.', m('insightEfficiency', 'increased', 0.18), m('thornsToHit', 'flat', 0.12)),
    ],
  },

  // =========================================================================
  // INTELLIGENCE — Sovereign Reserve (Mana Reservation Efficiency)
  // =========================================================================
  {
    id: 'exp_p20_int_mana_sovereignty', wedge: 'int', theme: 'arcana', shape: 'fork', pass: 20,
    nodes: [
      n('entry', 'small', 'Disciplined Tithe', '8% increased mana reservation efficiency; +15 maximum mana.', m('manaReserveEff', 'increased', 0.08), m('mana', 'flat', 15)),
      n('a', 'small', 'Tightened Seals', '10% increased mana reservation efficiency; 8% increased aura area of effect.', m('manaReserveEff', 'increased', 0.10), m('aoeRadius', 'increased', 0.08, ['aura'])),
      n('b', 'small', 'Shared Conduit', '8% increased mana reservation efficiency; 10% increased mana regeneration.', m('manaReserveEff', 'increased', 0.08), m('manaRegen', 'increased', 0.10)),
      n('', 'keystone', 'Sovereign Reserve', '30% increased mana reservation efficiency for toggle auras, strobes, Hexbrand, and persistent minion contracts; +25 maximum mana; active arts cost 10% more mana.', m('manaReserveEff', 'increased', 0.30), m('mana', 'flat', 25), m('manaUseCost', 'more', 0.10)),
      n('tailA', 'notable', 'Grand Charter', '20% increased mana reservation efficiency; +0.25 flat damage per point of reserved mana.', m('manaReserveEff', 'increased', 0.20), m('reservedDamage', 'flat', 0.25)),
      n('tailB', 'notable', 'Sustained Chorus', '10% increased mana reservation efficiency; cooldown casts rally minions with 40%-potency Retinue Command-Surge; 15% increased aura area of effect.', m('manaReserveEff', 'increased', 0.10), m('retinueCommandSurge', 'flat', 0.40), m('aoeRadius', 'increased', 0.15, ['aura'])),
    ],
  },

  // =========================================================================
  // WILLPOWER — Abyssal Syphon (Chaos Hit Independent Level-Scaling Drain Proc)
  // =========================================================================
  {
    id: 'exp_p20_wil_chaos_siphon', wedge: 'wil', theme: 'entropy', shape: 'fork', pass: 20,
    nodes: [
      n('entry', 'small', 'Void Tendril', '10% increased chaos damage; +6% chance to trigger Void Drain on chaos hits.', m('damage', 'increased', 0.10, ['chaos']), m('chaosDrainProc', 'flat', 0.06)),
      n('a', 'small', 'Hungry Rift', '+8% chance to trigger Void Drain on chaos hits; +6% chaos penetration.', m('chaosDrainProc', 'flat', 0.08), m('chaosPen', 'flat', 0.06)),
      n('b', 'small', 'Hollow Vein', '+25% Void Drain multi-resource siphon potency; +16 maximum energy shield.', m('chaosDrainMultiRes', 'flat', 0.25), m('energyShield', 'flat', 16)),
      n('', 'keystone', 'Abyssal Syphon', 'Chaos hits have a 25% chance (0.4s cooldown) to proc an independent level-scaling Void Drain burst (8 + 2 per level chaos damage) that siphons 12% of that chaos hit as Life; 10% less non-chaos damage.', m('chaosDrainProc', 'flat', 0.25), m('damage', 'more', -0.10, ['physical']), m('damage', 'more', -0.10, ['fire'])),
      n('tailA', 'notable', 'Soul-Well Syphon', 'Void Drain procs also restore Mana, Energy Shield, and Ward (+75% multi-resource siphon potency); +10% chaos penetration.', m('chaosDrainMultiRes', 'flat', 0.75), m('chaosPen', 'flat', 0.10)),
      n('tailB', 'notable', 'Ravenous Echo', '+18% chance to trigger Void Drain on chaos hits; 16% increased chaos damage; +15% healing received.', m('chaosDrainProc', 'flat', 0.18), m('damage', 'increased', 0.16, ['chaos']), m('healTaken', 'increased', 0.15)),
    ],
  },

  // =========================================================================
  // WISDOM — Verdant Aegis (Convert Life Regeneration into Ward Over Time)
  // =========================================================================
  {
    id: 'exp_p20_wis_regen_to_ward', wedge: 'wis', theme: 'life', shape: 'fork', pass: 20,
    nodes: [
      n('entry', 'small', 'Living Bark', '+0.5% maximum life regenerated per second; 10% increased ward gained.', m('lifeRegenPct', 'flat', 0.005), m('wardGain', 'increased', 0.10)),
      n('a', 'small', 'Sap-Woven Shell', '10% of life regeneration per second converted into continuous Ward generation.', m('lifeRegenToWard', 'flat', 0.10)),
      n('b', 'small', 'Patient Moss', '12% increased life regeneration; 10% slower ward decay.', m('lifeRegen', 'increased', 0.12), m('wardDecay', 'more', -0.10)),
      n('', 'keystone', 'Verdant Aegis', '35% of your passive life regeneration per second is converted into continuous Ward generation over time; +1% maximum life regenerated per second; 15% less maximum energy shield.', m('lifeRegenToWard', 'flat', 0.35), m('lifeRegenPct', 'flat', 0.01), m('energyShield', 'more', -0.15)),
      n('tailA', 'notable', 'Heartwood Mantle', '+20% additional life regeneration converted to Ward; 18% slower ward decay; 18% increased ward gained.', m('lifeRegenToWard', 'flat', 0.20), m('wardDecay', 'more', -0.18), m('wardGain', 'increased', 0.18)),
      n('tailB', 'notable', 'Overflowing Vitality', 'Near full Life, excess regeneration boils a 45%-potency Vital Steam pulse every 2s; +1.0% maximum life regenerated per second and 16% increased life regeneration.', m('vitalOverboil', 'flat', 0.45), m('lifeRegenPct', 'flat', 0.01), m('lifeRegen', 'increased', 0.16)),
    ],
  },

  // =========================================================================
  // CHARISMA — Miasmic Bloom (DoT Ticks Expand Outwards in Area Damage)
  // =========================================================================
  {
    id: 'exp_p20_cha_dot_bloom', wedge: 'cha', theme: 'entropy', shape: 'fork', pass: 20,
    nodes: [
      n('entry', 'small', 'Creeping Vapor', '10% increased ailment magnitude; 8% increased area of effect.', m('statusMagnitude', 'increased', 0.10), m('aoeRadius', 'increased', 0.08)),
      n('a', 'small', 'Spore Drift', '+10% DoT area expansion damage share; +8% ailment chance.', m('dotBloomPower', 'flat', 0.10), m('statusChance', 'flat', 0.08)),
      n('b', 'small', 'Lingering Haze', '10% increased effect duration; 10% increased area of effect.', m('effectDuration', 'increased', 0.10), m('aoeRadius', 'increased', 0.10)),
      n('', 'keystone', 'Miasmic Bloom', 'Damaging ailment ticks have a 35% chance (0.6s per-target cooldown) to expand outwards in a 125px area dealing 30% of that tick\'s damage to nearby enemies; 12% less direct hit damage.', m('dotBloomPower', 'flat', 0.30), m('damage', 'more', -0.12)),
      n('tailA', 'notable', 'Contagious Canopy', '+20% additional DoT area expansion damage share; 18% increased area of effect.', m('dotBloomPower', 'flat', 0.20), m('aoeRadius', 'increased', 0.18)),
      n('tailB', 'notable', 'Festering Chorus', '18% increased ailment magnitude; +1 maximum stackable ailment stack.', m('statusMagnitude', 'increased', 0.18), m('ailmentStacks', 'flat', 1)),
    ],
  },
];
