// ---------------------------------------------------------------------------
// PASS 23 — Threshold-Crossing Trigger Bursts (Anti-Ping-Pong ICDs)
// (9 wheels, 54 nodes, 9 Keystones — 1 wheel per attribute wedge)
//
//   - STR: Second Wind Anchor (<50% Life, 12s ICD -> Poise refill + phys DR + shockwave)
//   - FOR: Bastion's Reflex (<45% Life, 12s ICD -> Block Chance + guard + life regen burst)
//   - PRW: Adrenaline Break (<50% Life, 12s ICD -> 5s Frenzy & Onslaught speed + crit)
//   - DEX: Smoke-Step Reflex (<50% Life, 12s ICD -> 4s Smoke Veil evasion + phasing + speed)
//   - FIN: Lucid Snap (<35% Insight, 10s ICD -> Insight refill + next 2 hits guaranteed crit)
//   - INT: Aegis Collapse (<35% ES, 12s ICD -> chilling Arcane Nova + ES recharge + Ward)
//   - WIL: Dark Wellspring (<30% Mana, 12s ICD -> Mana restore + 5s spell/chaos MORE + -25% cost)
//   - WIS: Oaken Rebound (<35% Poise, 10s ICD -> Poise refill + heal wave + minion MORE)
//   - CHA: Martyr's Renewal (<45% Life, 14s ICD -> 6s Surge Life+Mana regen to self & allies)
// ---------------------------------------------------------------------------

import { mod as m } from '../engine/stats';
import { n, type ExpansionCluster } from './passiveExpansionBase';

export const PASS23_CLUSTERS: ExpansionCluster[] = [
  // =========================================================================
  // STRENGTH — Second Wind Anchor (<50% Life Poise Refill & Shockwave, 12s ICD)
  // =========================================================================
  {
    id: 'exp_p23_str_drop_poise', wedge: 'str', theme: 'bastion', shape: 'fork', pass: 23,
    nodes: [
      n('entry', 'small', 'Braced Core', '+18 maximum life; +14 maximum poise.', m('life', 'flat', 18), m('poise', 'flat', 14)),
      n('a', 'small', 'Steadfast Anchor', '+25% Second Wind Anchor potency; 10% increased poise regeneration.', m('dropLifePoiseBurst', 'flat', 0.25), m('poiseRegenPct', 'increased', 0.10)),
      n('b', 'small', 'Heavy Footing', '10% increased armor; +12% poise stun avoidance.', m('armor', 'increased', 0.10), m('poiseCcAvoid', 'flat', 0.12)),
      n('', 'keystone', 'Second Wind Anchor', 'Dropping below 50% Life (12s cooldown) immediately refills 60% of maximum Poise, grants 4s of 20% less physical damage taken and stun immunity, and knocks back nearby foes; 8% less movement speed.', m('dropLifePoiseBurst', 'flat', 1.0), m('moveSpeed', 'more', -0.08)),
      n('tailA', 'notable', 'Iron Rebound', '+45% additional Second Wind Anchor potency; +25 maximum poise; 16% increased area of effect.', m('dropLifePoiseBurst', 'flat', 0.45), m('poise', 'flat', 25), m('aoeRadius', 'increased', 0.16)),
      n('tailB', 'notable', 'Unmoved Stance', '+35 maximum life; 18% increased armor; 15% increased poise regeneration.', m('life', 'flat', 35), m('armor', 'increased', 0.18), m('poiseRegenPct', 'increased', 0.15)),
    ],
  },

  // =========================================================================
  // FORTITUDE — Bastion's Reflex (<45% Life Block & Guard Surge, 12s ICD)
  // =========================================================================
  {
    id: 'exp_p23_for_drop_block', wedge: 'for', theme: 'bastion', shape: 'fork', pass: 23,
    nodes: [
      n('entry', 'small', 'Raised Buckler', '+3% block chance; +16 maximum life.', m('blockChance', 'flat', 0.03), m('life', 'flat', 16)),
      n('a', 'small', 'Snap Guard', '+25% Bastion\'s Reflex potency; 10% increased guard strength.', m('dropLifeBlockBurst', 'flat', 0.25), m('guardStrength', 'increased', 0.10)),
      n('b', 'small', 'Shield-Wall Vow', '+10 flat block value; 10% increased armor.', m('blockValue', 'flat', 10), m('armor', 'increased', 0.10)),
      n('', 'keystone', "Bastion's Reflex", 'Dropping below 45% Life (12s cooldown) grants 5s of +25% Block Chance, 30% increased guard strength, and +3% maximum life regenerated per second; 10% less attack speed.', m('dropLifeBlockBurst', 'flat', 1.0), m('attackSpeed', 'more', -0.10)),
      n('tailA', 'notable', 'Aegis Snap-Up', '+45% additional Bastion\'s Reflex potency; +4% block chance; 15% increased guard strength.', m('dropLifeBlockBurst', 'flat', 0.45), m('blockChance', 'flat', 0.04), m('guardStrength', 'increased', 0.15)),
      n('tailB', 'notable', 'Mending Pavise', '+20 life gained on block; +30 maximum life; 14% increased armor.', m('lifeOnBlock', 'flat', 20), m('life', 'flat', 30), m('armor', 'increased', 0.14)),
    ],
  },

  // =========================================================================
  // PROWESS — Adrenaline Break (<50% Life Frenzy & Onslaught Surge, 12s ICD)
  // =========================================================================
  {
    id: 'exp_p23_prw_drop_frenzy', wedge: 'prw', theme: 'tempo', shape: 'fork', pass: 23,
    nodes: [
      n('entry', 'small', 'Quickened Pulse', '6% increased attack speed; 6% increased cast speed.', m('attackSpeed', 'increased', 0.06), m('castSpeed', 'increased', 0.06)),
      n('a', 'small', 'Surge Nerve', '+25% Adrenaline Break potency; +4% critical strike chance.', m('dropLifeFrenzyBurst', 'flat', 0.25), m('critChance', 'flat', 0.04)),
      n('b', 'small', 'Sprint Reflex', '5% increased movement speed; +14% critical strike multiplier.', m('moveSpeed', 'increased', 0.05), m('critMulti', 'flat', 0.14)),
      n('', 'keystone', 'Adrenaline Break', 'Dropping below 50% Life (12s cooldown) grants 5s of Frenzy & Onslaught (+25% attack and cast speed, 20% increased movement speed, and +15% critical strike chance); 10% less armor.', m('dropLifeFrenzyBurst', 'flat', 1.0), m('armor', 'more', -0.10)),
      n('tailA', 'notable', 'Heart-Race Apex', '+45% additional Adrenaline Break potency; +25% critical strike multiplier.', m('dropLifeFrenzyBurst', 'flat', 0.45), m('critMulti', 'flat', 0.25)),
      n('tailB', 'notable', 'Relentless Drive', 'Attack hits build Mach Slipstream toward a 45%-potency Sonic Boom; 8% increased attack and cast speed and 8% increased movement speed.', m('sonicSlipstream', 'flat', 0.45), m('attackSpeed', 'increased', 0.08), m('castSpeed', 'increased', 0.08), m('moveSpeed', 'increased', 0.08)),
    ],
  },

  // =========================================================================
  // DEXTERITY — Smoke-Step Reflex (<50% Life Smoke Veil Surge, 12s ICD)
  // =========================================================================
  {
    id: 'exp_p23_dex_drop_evade', wedge: 'dex', theme: 'guile', shape: 'fork', pass: 23,
    nodes: [
      n('entry', 'small', 'Ash Pouch', '12% increased evasion; 5% increased movement speed.', m('evasion', 'increased', 0.12), m('moveSpeed', 'increased', 0.05)),
      n('a', 'small', 'Blurring Step', '+25% Smoke-Step Reflex potency; +5% graze chance.', m('dropLifeEvadeBurst', 'flat', 0.25), m('grazeChance', 'flat', 0.05)),
      n('b', 'small', 'Slip Away', '10% increased movement skill cooldown recovery; 10% increased evasion.', m('cooldownRecovery', 'increased', 0.10, ['movement']), m('evasion', 'increased', 0.10)),
      n('', 'keystone', 'Smoke-Step Reflex', 'Dropping below 50% Life (12s cooldown) cloaks you in 4s of Smoke Veil (+50% more evasion, Phasing, and 25% increased movement speed); 12% less maximum energy shield.', m('dropLifeEvadeBurst', 'flat', 1.0), m('energyShield', 'more', -0.12)),
      n('tailA', 'notable', 'Vanishing Wake', '+45% additional Smoke-Step Reflex potency; +18% evasion; +8% graze chance.', m('dropLifeEvadeBurst', 'flat', 0.45), m('evasion', 'increased', 0.18), m('grazeChance', 'flat', 0.08)),
      n('tailB', 'notable', 'Mist-Runner', '15% increased movement skill cooldown recovery; 10% increased movement speed; +20 life on evade.', m('cooldownRecovery', 'increased', 0.15, ['movement']), m('moveSpeed', 'increased', 0.10), m('lifeOnEvade', 'flat', 20)),
    ],
  },

  // =========================================================================
  // FINESSE — Lucid Snap (<35% Insight Refill & Guaranteed Crits, 10s ICD)
  // =========================================================================
  {
    id: 'exp_p23_fin_drop_insight', wedge: 'fin', theme: 'arcana', shape: 'fork', pass: 23,
    nodes: [
      n('entry', 'small', 'Clear Eye', '+16 maximum insight; +4% critical strike chance.', m('insight', 'flat', 16), m('critChance', 'flat', 0.04)),
      n('a', 'small', 'Snapped Focus', '+25% Lucid Snap potency; 12% increased insight efficiency.', m('dropInsightBurst', 'flat', 0.25), m('insightEfficiency', 'increased', 0.12)),
      n('b', 'small', 'Sharp Edge', '+16% critical strike multiplier; +10% accuracy.', m('critMulti', 'flat', 0.16), m('accuracy', 'increased', 0.10)),
      n('', 'keystone', 'Lucid Snap', 'Dropping below 35% Insight (10s cooldown) immediately restores 40% of maximum Insight and empowers your next 2 hits with guaranteed critical strikes and +30% critical strike multiplier; 10% less evasion.', m('dropInsightBurst', 'flat', 1.0), m('evasion', 'more', -0.10)),
      n('tailA', 'notable', 'Blinding Clarity', '+45% additional Lucid Snap potency; +25% critical strike multiplier; +20 maximum insight.', m('dropInsightBurst', 'flat', 0.45), m('critMulti', 'flat', 0.25), m('insight', 'flat', 20)),
      n('tailB', 'notable', 'Poised Precision', '18% increased insight regeneration; +8% critical strike chance.', m('insightRegenPct', 'increased', 0.18), m('critChance', 'flat', 0.08)),
    ],
  },

  // =========================================================================
  // INTELLIGENCE — Aegis Collapse (<35% ES Arcane Nova & Recharge, 12s ICD)
  // =========================================================================
  {
    id: 'exp_p23_int_drop_es', wedge: 'int', theme: 'arcana', shape: 'fork', pass: 23,
    nodes: [
      n('entry', 'small', 'Tempered Shell', '+22 maximum energy shield; 10% increased energy shield recharge rate.', m('energyShield', 'flat', 22), m('esRechargeRate', 'increased', 0.10)),
      n('a', 'small', 'Recoil Wave', '+25% Aegis Collapse potency; 10% increased area of effect.', m('dropEsBurst', 'flat', 0.25), m('aoeRadius', 'increased', 0.10)),
      n('b', 'small', 'Ward Lattice', '12% increased ward gained; 8% faster energy shield recharge start.', m('wardGain', 'increased', 0.12), m('esRechargeDelay', 'more', -0.08)),
      n('', 'keystone', 'Aegis Collapse', 'Dropping below 35% Energy Shield (12s cooldown) fires a 180px chilling Arcane Nova, immediately restarts Energy Shield recharge, and grants 18% of maximum Energy Shield as Ward; 10% less maximum life.', m('dropEsBurst', 'flat', 1.0), m('life', 'more', -0.10)),
      n('tailA', 'notable', 'Cryo-Shatter Lattice', '+45% additional Aegis Collapse potency; 18% increased area of effect; +10% cold penetration.', m('dropEsBurst', 'flat', 0.45), m('aoeRadius', 'increased', 0.18), m('coldPen', 'flat', 0.10)),
      n('tailB', 'notable', 'Steadfast Recharge', '+35 maximum energy shield; 22% increased energy shield recharge rate; 15% slower ward decay.', m('energyShield', 'flat', 35), m('esRechargeRate', 'increased', 0.22), m('wardDecay', 'more', -0.15)),
    ],
  },

  // =========================================================================
  // WILLPOWER — Dark Wellspring (<30% Mana Restore & Surge, 12s ICD)
  // =========================================================================
  {
    id: 'exp_p23_wil_drop_mana', wedge: 'wil', theme: 'arcana', shape: 'fork', pass: 23,
    nodes: [
      n('entry', 'small', 'Deep Chalice', '+22 maximum mana; 12% increased mana regeneration.', m('mana', 'flat', 22), m('manaRegen', 'increased', 0.12)),
      n('a', 'small', 'Abyssal Spring', '+25% Dark Wellspring potency; 10% increased chaos damage.', m('dropManaBurst', 'flat', 0.25), m('damage', 'increased', 0.10, ['chaos'])),
      n('b', 'small', 'Efficient Sigil', '6% less mana cost; 8% increased spell damage.', m('manaCost', 'more', -0.06), m('damage', 'increased', 0.08, ['spell'])),
      n('', 'keystone', 'Dark Wellspring', 'Dropping below 30% Mana (12s cooldown) immediately restores 35% of maximum Mana and grants 5s of 20% more spell and chaos damage with 25% less mana cost; 10% less maximum energy shield.', m('dropManaBurst', 'flat', 1.0), m('energyShield', 'more', -0.10)),
      n('tailA', 'notable', 'Overflowing Fount', '+45% additional Dark Wellspring potency; +35 maximum mana; +8% chaos penetration.', m('dropManaBurst', 'flat', 0.45), m('mana', 'flat', 35), m('chaosPen', 'flat', 0.08)),
      n('tailB', 'notable', 'Spell-Drinker', '20% increased mana regeneration; +12 mana gained on kill; 14% increased spell damage.', m('manaRegen', 'increased', 0.20), m('manaOnKill', 'flat', 12), m('damage', 'increased', 0.14, ['spell'])),
    ],
  },

  // =========================================================================
  // WISDOM — Oaken Rebound (<35% Poise Refill, Heal Wave & Minion Surge, 10s ICD)
  // =========================================================================
  {
    id: 'exp_p23_wis_drop_poise', wedge: 'wis', theme: 'host', shape: 'fork', pass: 23,
    nodes: [
      n('entry', 'small', 'Rooted Shepherd', '+14 maximum poise; 10% increased minion maximum life.', m('poise', 'flat', 14), m('minionLife', 'increased', 0.10)),
      n('a', 'small', 'Heartwood Rally', '+25% Oaken Rebound potency; 10% increased healing power.', m('dropPoiseBurst', 'flat', 0.25), m('healPower', 'increased', 0.10)),
      n('b', 'small', 'Sturdy Flock', '12% increased minion damage; 12% increased poise regeneration.', m('minionDamage', 'increased', 0.12), m('poiseRegenPct', 'increased', 0.12)),
      n('', 'keystone', 'Oaken Rebound', 'Dropping below 35% Poise (10s cooldown) refills 50% of maximum Poise, emits a 160px healing wave restoring 8% maximum life to you and allies/minions, and grants minions 5s of 25% more damage; 8% less movement speed.', m('dropPoiseBurst', 'flat', 1.0), m('moveSpeed', 'more', -0.08)),
      n('tailA', 'notable', 'Grove Resurgence', '+45% additional Oaken Rebound potency; 18% increased minion maximum life; 15% increased healing power.', m('dropPoiseBurst', 'flat', 0.45), m('minionLife', 'increased', 0.18), m('healPower', 'increased', 0.15)),
      n('tailB', 'notable', 'Unbroken Herd', '+24 maximum poise; 20% increased poise regeneration; 16% increased minion damage.', m('poise', 'flat', 24), m('poiseRegenPct', 'increased', 0.20), m('minionDamage', 'increased', 0.16)),
    ],
  },

  // =========================================================================
  // CHARISMA — Martyr's Renewal (<45% Life Surge Regen to Self & Allies, 14s ICD)
  // =========================================================================
  {
    id: 'exp_p23_cha_drop_regen', wedge: 'cha', theme: 'life', shape: 'fork', pass: 23,
    nodes: [
      n('entry', 'small', 'Samaritan Vow', '+0.5% maximum life regenerated per second; 10% increased healing power.', m('lifeRegenPct', 'flat', 0.005), m('healPower', 'increased', 0.10)),
      n('a', 'small', 'Shared Breath', '+25% Martyr\'s Renewal potency; 10% increased aura area of effect.', m('dropLifeRegenBurst', 'flat', 0.25), m('aoeRadius', 'increased', 0.10, ['aura'])),
      n('b', 'small', 'Well-Kept Spirit', '12% increased mana regeneration; +16 maximum life.', m('manaRegen', 'increased', 0.12), m('life', 'flat', 16)),
      n('', 'keystone', "Martyr's Renewal", 'Dropping below 45% Life (14s cooldown) ignites 6s of Surge Regeneration (+6% maximum life/s and +4% maximum mana/s) for you and nearby allies and minions within 220px; 10% less direct hit damage.', m('dropLifeRegenBurst', 'flat', 1.0), m('damage', 'more', -0.10)),
      n('tailA', 'notable', 'Sanctuary Tide', '+45% additional Martyr\'s Renewal potency; 18% increased healing power; 16% increased aura area of effect.', m('dropLifeRegenBurst', 'flat', 0.45), m('healPower', 'increased', 0.18), m('aoeRadius', 'increased', 0.16, ['aura'])),
      n('tailB', 'notable', 'Enduring Hymn', '25% of excess healing beyond full life overflows into Ward; +0.8% maximum life regenerated per second and 16% increased healing received.', m('overhealToWard', 'flat', 0.25), m('lifeRegenPct', 'flat', 0.008), m('healTaken', 'increased', 0.16)),
    ],
  },
];
