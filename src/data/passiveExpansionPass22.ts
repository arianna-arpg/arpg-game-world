// ---------------------------------------------------------------------------
// PASS 22 — High-Threshold Dominance & Low-Threshold Desperation
// (9 wheels, 54 nodes, 5 Keystones — 1 wheel per attribute wedge)
//
//   - STR: Cornered Fury (Low Life -> pulsing Cornered Frenzy + melee MORE + leech)
//   - FOR: Sovereign Presence (Above 75% Life -> pulsing oppressive aura weakens foes)
//   - PRW: Unblemished Form (Above 75% Life -> MORE attack damage & attack speed)
//   - DEX: Untouched Stride (Above 75% Life -> MORE evasion & movement speed)
//   - FIN: Desperate Clarity (Below 35% Insight -> permanent Clarity floor stacks)
//   - INT: Fractured Prism (Low ES -> block chance, MORE spell damage & periodic Ward pulse)
//   - WIL: Thirst of the Hollow (Low Life -> all-damage life leech, MORE chaos & higher Low-Life threshold)
//   - WIS: Unbowed Spirit (Below 35% Poise -> block chance, poise recovery & MORE minion/construct damage)
//   - CHA: Radiant Standard (Above 75% Life -> rallying aura for allies/minions)
// ---------------------------------------------------------------------------

import { mod as m } from '../engine/stats';
import { n, type ExpansionCluster } from './passiveExpansionBase';

export const PASS22_CLUSTERS: ExpansionCluster[] = [
  // =========================================================================
  // STRENGTH — Cornered Fury (Low-Life Pulsing Berserk / Frenzy)
  // =========================================================================
  {
    id: 'exp_p22_str_low_berserk', wedge: 'str', theme: 'impact', shape: 'fork', pass: 22,
    nodes: [
      n('entry', 'small', 'Blood-Haze', '14% increased melee damage while on low life; +16 maximum life.', m('damage', 'increased', 0.14, ['melee'], 'lowLife'), m('life', 'flat', 16)),
      n('a', 'small', 'Frenzied Pulse', '10% increased attack speed while on low life; +2% life leech while on low life.', m('attackSpeed', 'increased', 0.10, undefined, 'lowLife'), m('lifeLeech', 'flat', 0.02, undefined, 'lowLife')),
      n('b', 'small', 'Savage Grit', '+25% Cornered Berserk potency; +12% armor while on low life.', m('lowLifeBerserk', 'flat', 0.25), m('armor', 'increased', 0.12, undefined, 'lowLife')),
      n('', 'keystone', 'Cornered Fury', 'While on Low Life, pulse 3s of Cornered Frenzy every 3s (+15% attack speed, 15% more melee damage, and +3% life leech); 10% less armor while above 75% life.', m('lowLifeBerserk', 'flat', 1.0), m('armor', 'more', -0.10, undefined, 'highLife')),
      n('tailA', 'notable', 'Raging Heartbeat', '+45% additional Cornered Berserk potency; +10% critical strike chance while on low life.', m('lowLifeBerserk', 'flat', 0.45), m('critChance', 'flat', 0.10, undefined, 'lowLife')),
      n('tailB', 'notable', 'Defiant Blood', '+35 maximum life; take 10% less damage while on low life; +15% healing received while on low life.', m('life', 'flat', 35), m('damageTaken', 'more', -0.10, undefined, 'lowLife'), m('healTaken', 'increased', 0.15, undefined, 'lowLife')),
    ],
  },

  // =========================================================================
  // FORTITUDE — Sovereign Presence (Above 75% Life Oppressive Aura)
  // =========================================================================
  {
    id: 'exp_p22_for_high_oppress', wedge: 'for', theme: 'bastion', shape: 'fork', pass: 22,
    nodes: [
      n('entry', 'small', 'Imposing Stature', '12% increased armor while above 75% life; +16 maximum life.', m('armor', 'increased', 0.12, undefined, 'highLife'), m('life', 'flat', 16)),
      n('a', 'small', 'Heavy Gaze', '+4% nearby enemy damage reduction from Sovereign Presence; 8% increased area of effect.', m('highLifeOppress', 'flat', 0.04), m('aoeRadius', 'increased', 0.08)),
      n('b', 'small', 'Unbroken Wall', '+4% block chance while above 75% life; +12 maximum poise.', m('blockChance', 'flat', 0.04, undefined, 'highLife'), m('poise', 'flat', 12)),
      n('', 'keystone', 'Sovereign Presence', 'While above 75% Life, project a 220px oppressive aura every 0.8s reducing nearby enemies\' damage dealt by 12%; +14% armor and +5% block chance while above 75% life; take 8% more damage while on low life.', m('highLifeOppress', 'flat', 0.12), m('armor', 'increased', 0.14, undefined, 'highLife'), m('blockChance', 'flat', 0.05, undefined, 'highLife'), m('damageTaken', 'more', 0.08, undefined, 'lowLife')),
      n('tailA', 'notable', 'Crushing Authority', '+8% additional nearby enemy damage reduction from Sovereign Presence; 18% increased aura area of effect.', m('highLifeOppress', 'flat', 0.08), m('aoeRadius', 'increased', 0.18, ['aura'])),
      n('tailB', 'notable', 'Gilded Fortitude', '+35 maximum life; +1% maximum life regenerated per second while above 75% life; +12% guard strength.', m('life', 'flat', 35), m('lifeRegenPct', 'flat', 0.01, undefined, 'highLife'), m('guardStrength', 'increased', 0.12)),
    ],
  },

  // =========================================================================
  // PROWESS — Unblemished Form (Above 75% Life MORE Damage & Attack Speed)
  // =========================================================================
  {
    id: 'exp_p22_prw_high_tempo', wedge: 'prw', theme: 'tempo', shape: 'fork', pass: 22,
    nodes: [
      n('entry', 'small', 'Poised Opening', '12% increased attack damage while above 75% life; +8% accuracy.', m('damage', 'increased', 0.12, ['attack'], 'highLife'), m('accuracy', 'increased', 0.08)),
      n('a', 'small', 'Clean Rhythm', '8% increased attack speed while above 75% life.', m('attackSpeed', 'increased', 0.08, undefined, 'highLife')),
      n('b', 'small', 'Keen Stance', '+6% critical strike chance while above 75% life.', m('critChance', 'flat', 0.06, undefined, 'highLife')),
      n('', 'notable', 'Unblemished Form', 'While above 75% Life: 16% more attack damage and 12% increased attack speed.', m('damage', 'more', 0.16, ['attack'], 'highLife'), m('attackSpeed', 'increased', 0.12, undefined, 'highLife')),
      n('tailA', 'notable', 'Flawless Execution', 'While above 75% Life: +30% critical strike multiplier and 10% more attack damage.', m('critMulti', 'flat', 0.30, undefined, 'highLife'), m('damage', 'more', 0.10, ['attack'], 'highLife')),
      n('tailB', 'notable', 'Untouched Tempo', 'While above 75% Life: 12% increased movement speed and +10% evasion.', m('moveSpeed', 'increased', 0.12, undefined, 'highLife'), m('evasion', 'increased', 0.10, undefined, 'highLife')),
    ],
  },

  // =========================================================================
  // DEXTERITY — Untouched Stride (Above 75% Life MORE Evasion & Speed)
  // =========================================================================
  {
    id: 'exp_p22_dex_high_mirage', wedge: 'dex', theme: 'guile', shape: 'fork', pass: 22,
    nodes: [
      n('entry', 'small', 'Light Footing', '14% increased evasion while above 75% life; 5% increased movement speed.', m('evasion', 'increased', 0.14, undefined, 'highLife'), m('moveSpeed', 'increased', 0.05)),
      n('a', 'small', 'Gossamer Step', '8% increased movement speed while above 75% life; +5% graze chance.', m('moveSpeed', 'increased', 0.08, undefined, 'highLife'), m('grazeChance', 'flat', 0.05)),
      n('b', 'small', 'Clean Sightline', '12% increased projectile damage while above 75% life; 10% increased evasion.', m('damage', 'increased', 0.12, ['projectile'], 'highLife'), m('evasion', 'increased', 0.10)),
      n('', 'notable', 'Untouched Stride', 'While above 75% Life: 24% more evasion and 10% increased movement speed.', m('evasion', 'more', 0.24, undefined, 'highLife'), m('moveSpeed', 'increased', 0.10, undefined, 'highLife')),
      n('tailA', 'notable', 'Phantom Horizon', 'While above 75% Life: 15% more evasion, +10% graze chance, and 14% increased attack speed.', m('evasion', 'more', 0.15, undefined, 'highLife'), m('grazeChance', 'flat', 0.10, undefined, 'highLife'), m('attackSpeed', 'increased', 0.14, undefined, 'highLife')),
      n('tailB', 'notable', 'Wind-Kept Distance', 'While above 75% Life: 16% increased projectile speed and up to +14% far-shot damage.', m('projectileSpeed', 'increased', 0.16, undefined, 'highLife'), m('farShotDamage', 'flat', 0.14, undefined, 'highLife')),
    ],
  },

  // =========================================================================
  // FINESSE — Desperate Clarity (Below 35% Insight Permanent Clarity Floor)
  // =========================================================================
  {
    id: 'exp_p22_fin_low_insight_floor', wedge: 'fin', theme: 'guile', shape: 'fork', pass: 22,
    nodes: [
      n('entry', 'small', 'Thinning Focus', '+14 maximum insight; 12% increased evasion while below 35% insight.', m('insight', 'flat', 14), m('evasion', 'increased', 0.12, undefined, 'lowInsight')),
      n('a', 'small', 'Edge of Lucidity', '+25% Desperate Clarity potency; +8% critical strike chance while below 35% insight.', m('lowInsightFloor', 'flat', 0.25), m('critChance', 'flat', 0.08, undefined, 'lowInsight')),
      n('b', 'small', 'Keen Recovery', '15% increased insight regeneration while below 35% insight; +10% critical strike multiplier.', m('insightRegenPct', 'increased', 0.15, undefined, 'lowInsight'), m('critMulti', 'flat', 0.10)),
      n('', 'keystone', 'Desperate Clarity', 'While below 35% Insight, permanently maintain Desperate Clarity (+18% critical strike chance, +25% critical strike multiplier, and 12% increased movement speed); +15% evasion while below 35% insight; 12% less maximum insight.', m('lowInsightFloor', 'flat', 1.0), m('evasion', 'increased', 0.15, undefined, 'lowInsight'), m('insight', 'more', -0.12)),
      n('tailA', 'notable', 'Razor Instinct', '+45% additional Desperate Clarity potency; 12% more damage while below 35% insight.', m('lowInsightFloor', 'flat', 0.45), m('damage', 'more', 0.12, undefined, 'lowInsight')),
      n('tailB', 'notable', 'Second Sight', '25% increased insight regeneration while below 35% insight; +18% evasion.', m('insightRegenPct', 'increased', 0.25, undefined, 'lowInsight'), m('evasion', 'increased', 0.18)),
    ],
  },

  // =========================================================================
  // INTELLIGENCE — Fractured Prism (Low ES Block, Spell Power & Ward Pulse)
  // =========================================================================
  {
    id: 'exp_p22_int_low_es_ward', wedge: 'int', theme: 'arcana', shape: 'fork', pass: 22,
    nodes: [
      n('entry', 'small', 'Cracked Lattice', '+20 maximum energy shield; +4% block chance while on low energy shield.', m('energyShield', 'flat', 20), m('blockChance', 'flat', 0.04, undefined, 'lowEs')),
      n('a', 'small', 'Splintered Focus', '16% increased spell damage while on low energy shield; +25% Low-ES Ward pulse potency.', m('damage', 'increased', 0.16, ['spell'], 'lowEs'), m('lowEsPulse', 'flat', 0.25)),
      n('b', 'small', 'Aegis Shard', '15% increased energy shield recharge rate while on low energy shield; 12% increased ward gained.', m('esRechargeRate', 'increased', 0.15, undefined, 'lowEs'), m('wardGain', 'increased', 0.12)),
      n('', 'notable', 'Fractured Prism', 'While on Low Energy Shield: +10% block chance, 18% more spell damage, and pulse 6% of maximum Energy Shield as Ward every 2.5 seconds.', m('blockChance', 'flat', 0.10, undefined, 'lowEs'), m('damage', 'more', 0.18, ['spell'], 'lowEs'), m('lowEsPulse', 'flat', 1.0)),
      n('tailA', 'notable', 'Shattered Radiance', '+45% additional Low-ES Ward pulse potency; +6% block chance and 10% more spell damage while on low energy shield.', m('lowEsPulse', 'flat', 0.45), m('blockChance', 'flat', 0.06, undefined, 'lowEs'), m('damage', 'more', 0.10, ['spell'], 'lowEs')),
      n('tailB', 'notable', 'Reforged Lattice', '25% faster energy shield recharge start; 20% increased energy shield recharge rate; +30 maximum energy shield.', m('esRechargeDelay', 'more', -0.25), m('esRechargeRate', 'increased', 0.20), m('energyShield', 'flat', 30)),
    ],
  },

  // =========================================================================
  // WILLPOWER — Thirst of the Hollow (Low-Life Leech, Chaos Power & Raised Threshold)
  // =========================================================================
  {
    id: 'exp_p22_wil_low_life_leech', wedge: 'wil', theme: 'life', shape: 'fork', pass: 22,
    nodes: [
      n('entry', 'small', 'Hollow Hunger', '+2% life leech while on low life; 12% increased chaos damage while on low life.', m('lifeLeech', 'flat', 0.02, undefined, 'lowLife'), m('damage', 'increased', 0.12, ['chaos'], 'lowLife')),
      n('a', 'small', 'Thinning Threshold', '+5% Low-Life threshold; 10% increased ailment magnitude while on low life.', m('lowLifeLine', 'flat', 0.05), m('statusMagnitude', 'increased', 0.10, undefined, 'lowLife')),
      n('b', 'small', 'Dread Siphon', '14% increased chaos damage while on low life; +16 maximum energy shield.', m('damage', 'increased', 0.14, ['chaos'], 'lowLife'), m('energyShield', 'flat', 16)),
      n('', 'keystone', 'Thirst of the Hollow', 'Your Low-Life threshold is raised by +15% (e.g. 35% -> 50%); while on Low Life, gain +4% life leech and 20% more chaos damage; 12% less maximum life.', m('lowLifeLine', 'flat', 0.15), m('lifeLeech', 'flat', 0.04, undefined, 'lowLife'), m('damage', 'more', 0.20, ['chaos'], 'lowLife'), m('life', 'more', -0.12)),
      n('tailA', 'notable', 'Bottomless Draught', '+3% additional life leech and 20% increased ailment magnitude while on low life; +8% chaos penetration.', m('lifeLeech', 'flat', 0.03, undefined, 'lowLife'), m('statusMagnitude', 'increased', 0.20, undefined, 'lowLife'), m('chaosPen', 'flat', 0.08)),
      n('tailB', 'notable', 'Shroud of the Dying', '+25% energy shield while on low life; 20% of life leech redirected to energy shield.', m('energyShield', 'increased', 0.25, undefined, 'lowLife'), m('lifeLeechToEs', 'flat', 0.20)),
    ],
  },

  // =========================================================================
  // WISDOM — Unbowed Spirit (Below 35% Poise Block, Recovery & Minion/Construct Power)
  // =========================================================================
  {
    id: 'exp_p22_wis_low_poise_resolve', wedge: 'wis', theme: 'host', shape: 'fork', pass: 22,
    nodes: [
      n('entry', 'small', 'Bent Reed', '+6% block chance while below 35% poise; +12 maximum poise.', m('blockChance', 'flat', 0.06, undefined, 'lowPoise'), m('poise', 'flat', 12)),
      n('a', 'small', 'Unyielding Command', '14% increased minion and construct damage while below 35% poise.', m('minionDamage', 'increased', 0.14, undefined, 'lowPoise'), m('damage', 'increased', 0.14, ['construct'], 'lowPoise')),
      n('b', 'small', 'Rooted Footing', '18% increased poise regeneration while below 35% poise.', m('poiseRegenPct', 'increased', 0.18, undefined, 'lowPoise')),
      n('', 'notable', 'Unbowed Spirit', 'While below 35% Poise: +14% block chance, 25% increased poise regeneration, and 14% more minion and construct damage.', m('blockChance', 'flat', 0.14, undefined, 'lowPoise'), m('poiseRegenPct', 'increased', 0.25, undefined, 'lowPoise'), m('minionDamage', 'more', 0.14, undefined, 'lowPoise'), m('damage', 'more', 0.14, ['construct'], 'lowPoise')),
      n('tailA', 'notable', 'Last Bastion of the Flock', 'While below 35% Poise: minions take 15% less damage and you gain 15% increased guard strength.', m('minionDamageTaken', 'more', -0.15, undefined, 'lowPoise'), m('guardStrength', 'increased', 0.15, undefined, 'lowPoise')),
      n('tailB', 'notable', 'Calm Recovery', '25% increased poise regeneration; +24 maximum poise; +12% ward gained while below 35% poise.', m('poiseRegenPct', 'increased', 0.25), m('poise', 'flat', 24), m('wardGain', 'increased', 0.12, undefined, 'lowPoise')),
    ],
  },

  // =========================================================================
  // CHARISMA — Radiant Standard (Above 75% Life Rallying Aura)
  // =========================================================================
  {
    id: 'exp_p22_cha_high_banner', wedge: 'cha', theme: 'chorus', shape: 'fork', pass: 22,
    nodes: [
      n('entry', 'small', 'Held Pennant', '10% increased aura area of effect; +12% minion damage while above 75% life.', m('aoeRadius', 'increased', 0.10, ['aura']), m('minionDamage', 'increased', 0.12, undefined, 'highLife')),
      n('a', 'small', 'Bright Standard', '+25% Radiant Standard aura potency; +6% fire, cold, and lightning resistance while above 75% life.', m('highLifeBanner', 'flat', 0.25), m('fireRes', 'flat', 0.06, undefined, 'highLife'), m('coldRes', 'flat', 0.06, undefined, 'highLife'), m('lightningRes', 'flat', 0.06, undefined, 'highLife')),
      n('b', 'small', 'Inspired Ranks', '8% increased attack and cast speed while above 75% life.', m('attackSpeed', 'increased', 0.08, undefined, 'highLife'), m('castSpeed', 'increased', 0.08, undefined, 'highLife')),
      n('', 'keystone', 'Radiant Standard', 'While above 75% Life, project a 240px rallying aura granting you and nearby allies/minions 14% increased attack/cast speed and +10% elemental resistances; 10% less maximum life.', m('highLifeBanner', 'flat', 1.0), m('life', 'more', -0.10)),
      n('tailA', 'notable', 'Gilded Banner-Guard', '+45% additional Radiant Standard aura potency; 18% increased aura area of effect.', m('highLifeBanner', 'flat', 0.45), m('aoeRadius', 'increased', 0.18, ['aura'])),
      n('tailB', 'notable', 'Chorus of Valor', 'While above 75% Life: 16% increased minion action speed and +15% healing power.', m('minionHaste', 'increased', 0.16, undefined, 'highLife'), m('healPower', 'increased', 0.15, undefined, 'highLife')),
    ],
  },
];
