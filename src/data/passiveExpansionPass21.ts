// ---------------------------------------------------------------------------
// PASS 21 — Cross-Tag Cadence Engines & Tagged Level-Scaling Riders
// (9 wheels, 54 nodes, 5 Keystones — 1 wheel per attribute wedge)
//
//   - STR: Seismic Aftershock (Melee/Warcry level-scaling Physical tremor rider)
//   - FOR: Counter-Measure (Guard/Warcry hit -> next 2 Melee arts MORE damage & -25% cost)
//   - PRW: Spellblade's Measure (Melee -> next 2 Spells faster/cheaper; Spell -> next 2 Melee MORE)
//   - DEX: Skirmisher's Volley (Projectile hit -> next 2 Movement/Trap arts MORE damage & CDR)
//   - FIN: Surgical Venom (Bleed/Poison/Burn DoTs critically strike at reduced effectiveness)
//   - INT: Arcane Spark-Line (Spell/Channel level-scaling Lightning arc rider)
//   - WIL: Hex-Fed Ruin (Curse cast -> next 2 Chaos/Corpse arts MORE damage & -30% cost)
//   - WIS: Rime-Thread (Aura/Summon/Move level-scaling Cold shard rider)
//   - CHA: Chorus of Tempo (Song/Aura cast -> next 2 Projectile/Spell arts faster + crit)
// ---------------------------------------------------------------------------

import { mod as m } from '../engine/stats';
import { n, type ExpansionCluster } from './passiveExpansionBase';

export const PASS21_CLUSTERS: ExpansionCluster[] = [
  // =========================================================================
  // STRENGTH — Seismic Aftershock (Melee & Warcry Level-Scaling Physical Rider)
  // =========================================================================
  {
    id: 'exp_p21_str_slam_rider', wedge: 'str', theme: 'impact', shape: 'fork', pass: 21,
    nodes: [
      n('entry', 'small', 'Tremor Knuckles', '10% increased melee damage; 10% increased poise damage.', m('damage', 'increased', 0.10, ['melee']), m('poiseDamage', 'increased', 0.10)),
      n('a', 'small', 'After-Shock Force', 'Melee and Warcry hits (0.35s cooldown) release a Physical tremor at 35% of Seismic Aftershock potency that chips enemy Poise.', m('tagRiderPhys', 'flat', 0.35)),
      n('b', 'small', 'Cracking Heel', '12% increased physical damage; +10% armor penetration.', m('damage', 'increased', 0.12, ['physical']), m('armorPen', 'flat', 0.10)),
      n('', 'notable', 'Seismic Aftershock', 'Melee and Warcry hits (0.35s cooldown) unleash an independent level-scaling Physical tremor (5 + 1.4 per level) that also chips extra enemy Poise.', m('tagRiderPhys', 'flat', 1.0)),
      n('tailA', 'notable', 'Faultline Echo', '+75% additional Seismic Aftershock tremor potency; 18% increased poise damage.', m('tagRiderPhys', 'flat', 0.75), m('poiseDamage', 'increased', 0.18)),
      n('tailB', 'notable', 'Concussive Cadence', 'Melee casts alternate Cleaving and Thrusting Stances (45% potency); +10% armor penetration and 14% increased melee physical damage.', m('stanceDanceMelee', 'flat', 0.45), m('armorPen', 'flat', 0.10), m('damage', 'increased', 0.14, ['melee', 'physical'])),
    ],
  },

  // =========================================================================
  // FORTITUDE — Counter-Measure (Guard / Warcry -> Next 2 Melee Arts)
  // =========================================================================
  {
    id: 'exp_p21_for_guard_to_melee', wedge: 'for', theme: 'bastion', shape: 'fork', pass: 21,
    nodes: [
      n('entry', 'small', 'Shield-Press', '10% increased guard strength; 8% increased melee damage.', m('guardStrength', 'increased', 0.10), m('damage', 'increased', 0.08, ['melee'])),
      n('a', 'small', 'Measured Reprisal', 'Guard or Warcry hits empower your next 2 Melee arts within 6s to deal 8% more damage and cost 25% less mana.', m('cadenceGuardMelee', 'flat', 0.08)),
      n('b', 'small', 'Bellowing Stride', '10% increased warcry cooldown recovery; +14 maximum endurance.', m('cooldownRecovery', 'increased', 0.10, ['warcry']), m('endurance', 'flat', 14)),
      n('', 'notable', 'Counter-Measure', 'Dealing damage with a Guard or Warcry art empowers your next 2 Melee arts within 6 seconds to deal 24% more damage and cost 25% less mana.', m('cadenceGuardMelee', 'flat', 0.24)),
      n('tailA', 'notable', 'Punishing Follow-Through', 'Guard or Warcry hits grant +14% additional more damage to your next 2 Melee arts; 15% increased melee attack speed.', m('cadenceGuardMelee', 'flat', 0.14), m('attackSpeed', 'increased', 0.15, ['melee'])),
      n('tailB', 'notable', 'Iron Guard-Line', 'Blocking slams a 45%-potency Aegis Shockwave scaled by Armor and Block Value; 15% increased guard strength and +16 maximum endurance.', m('aegisCounterBash', 'flat', 0.45), m('guardStrength', 'increased', 0.15), m('endurance', 'flat', 16)),
    ],
  },

  // =========================================================================
  // PROWESS — Spellblade's Measure (Melee <-> Spell Multi-Use Cross-Cadence)
  // =========================================================================
  {
    id: 'exp_p21_prw_melee_to_spell', wedge: 'prw', theme: 'tempo', shape: 'fork', pass: 21,
    nodes: [
      n('entry', 'small', 'Woven Hilt', '8% increased melee damage; 8% increased spell damage.', m('damage', 'increased', 0.08, ['melee']), m('damage', 'increased', 0.08, ['spell'])),
      n('a', 'small', 'Quickened Incant', 'Melee hits hasten your next 2 Spells (+8% cast speed, 30% less cost); Spell hits grant 8% more damage to your next 2 Melee arts; 6% increased cast speed.', m('cadenceMeleeSpell', 'flat', 0.08), m('castSpeed', 'increased', 0.06)),
      n('b', 'small', 'Runic Swing', '6% increased attack speed; 6% reduced spell mana cost.', m('attackSpeed', 'increased', 0.06), m('manaCost', 'more', -0.06, ['spell'])),
      n('', 'keystone', "Spellblade's Measure", 'Melee hits hasten and discount your next 2 Spells; Spell hits empower your next 2 Melee arts; 10% less area of effect.', m('cadenceMeleeSpell', 'flat', 0.25), m('aoeRadius', 'more', -0.10)),
      n('tailA', 'notable', 'Twin-Art Crescendo', '+16% additional Melee-Spell Cross-Cadence power; 10% increased attack and cast speed.', m('cadenceMeleeSpell', 'flat', 0.16), m('attackSpeed', 'increased', 0.10), m('castSpeed', 'increased', 0.10)),
      n('tailB', 'notable', 'Balanced Grip', 'Elemental hits expose the victim\'s OTHER two elemental resistances by -5% for 4s; 12% increased melee and spell damage.', m('adaptivePrismExposure', 'flat', 0.50), m('damage', 'increased', 0.12, ['melee']), m('damage', 'increased', 0.12, ['spell'])),
    ],
  },

  // =========================================================================
  // DEXTERITY — Skirmisher's Volley (Projectile -> Next 2 Movement / Trap Arts)
  // =========================================================================
  {
    id: 'exp_p21_dex_proj_to_move', wedge: 'dex', theme: 'ranged', shape: 'fork', pass: 21,
    nodes: [
      n('entry', 'small', 'Feathered Stride', '10% increased projectile damage; 6% increased movement speed.', m('damage', 'increased', 0.10, ['projectile']), m('moveSpeed', 'increased', 0.06)),
      n('a', 'small', 'Snare-Shot Tempo', 'Projectile hits grant 8% more damage and 20% faster cooldown recovery to your next 2 Movement or Trap arts within 6s; 8% increased trap damage.', m('cadenceProjMove', 'flat', 0.08), m('damage', 'increased', 0.08, ['trap'])),
      n('b', 'small', 'Vaulting Quiver', '10% increased movement art cooldown recovery; 10% increased projectile speed.', m('cooldownRecovery', 'increased', 0.10, ['movement']), m('projectileSpeed', 'increased', 0.10)),
      n('', 'notable', "Skirmisher's Volley", 'Dealing damage with a Projectile art empowers your next 2 Movement or Trap arts within 6 seconds with 25% more damage and 20% increased cooldown recovery.', m('cadenceProjMove', 'flat', 0.25)),
      n('tailA', 'notable', 'Ambush Follow-Up', 'Projectile hits grant +15% additional more damage to your next 2 Movement or Trap arts; 15% increased trap and movement damage.', m('cadenceProjMove', 'flat', 0.15), m('damage', 'increased', 0.15, ['trap']), m('damage', 'increased', 0.15, ['movement'])),
      n('tailB', 'notable', 'Fleet Reload', 'Every 4th projectile cast rains a 45%-potency Skyfall Pinning Volley; 14% increased projectile speed and 12% increased movement art cooldown recovery.', m('skyfallVolley', 'flat', 0.45), m('projectileSpeed', 'increased', 0.14), m('cooldownRecovery', 'increased', 0.12, ['movement'])),
    ],
  },

  // =========================================================================
  // FINESSE — Surgical Venom (Accessible Reduced-Effectiveness DoT Crits)
  // =========================================================================
  {
    id: 'exp_p21_fin_dot_crit_craft', wedge: 'fin', theme: 'entropy', shape: 'fork', pass: 21,
    nodes: [
      n('entry', 'small', 'Arterial Precision', '+5% critical strike chance; 10% increased ailment magnitude.', m('critChance', 'flat', 0.05), m('statusMagnitude', 'increased', 0.10)),
      n('a', 'small', 'Barbed Needle', '+15% ailment critical effectiveness; +12% critical strike multiplier.', m('dotCritMulti', 'flat', 0.15), m('critMulti', 'flat', 0.12)),
      n('b', 'small', 'Venomous Focus', '+12% bleed and poison chance; 8% increased effect duration.', m('apply_bleed', 'flat', 0.12), m('apply_poison', 'flat', 0.12), m('effectDuration', 'increased', 0.08)),
      n('', 'keystone', 'Surgical Venom', 'Bleed, Poison, and Burn can critically strike; +18% ailment magnitude, at 10% less direct hit damage.', m('dotCritMulti', 'flat', 0.50), m('statusMagnitude', 'increased', 0.18), m('damage', 'more', -0.10)),
      n('tailA', 'notable', 'Lethal Incision', '+30% additional ailment critical effectiveness; +10% critical strike chance; +20% critical strike multiplier.', m('dotCritMulti', 'flat', 0.30), m('critChance', 'flat', 0.10), m('critMulti', 'flat', 0.20)),
      n('tailB', 'notable', 'Deep Rupture', '+25% DoT rupture on expiry; 15% increased ailment magnitude.', m('dotRupture', 'flat', 0.25), m('statusMagnitude', 'increased', 0.15)),
    ],
  },

  // =========================================================================
  // INTELLIGENCE — Arcane Spark-Line (Spell & Channel Level-Scaling Lightning Rider)
  // =========================================================================
  {
    id: 'exp_p21_int_spell_rider', wedge: 'int', theme: 'lightning', shape: 'fork', pass: 21,
    nodes: [
      n('entry', 'small', 'Crackling Sigil', '10% increased lightning spell damage; +10% shock chance.', m('damage', 'increased', 0.10, ['lightning', 'spell']), m('apply_shock', 'flat', 0.10)),
      n('a', 'small', 'Live Filament', 'Spell and Channel hits (0.3s cooldown) arc a Lightning bolt at 35% of Arcane Spark-Line potency with a 25% chance to Shock.', m('tagRiderLight', 'flat', 0.35)),
      n('b', 'small', 'Arced Current', '8% increased cast speed; +6% lightning penetration.', m('castSpeed', 'increased', 0.08), m('lightningPen', 'flat', 0.06)),
      n('', 'notable', 'Arcane Spark-Line', 'Spell and Channel hits (0.3s cooldown) unleash an independent level-scaling Lightning arc (4 + 1.2 per level) with a 25% chance to inflict Shock.', m('tagRiderLight', 'flat', 1.0)),
      n('tailA', 'notable', 'High-Voltage Thread', '+75% additional Arcane Spark-Line potency; +10% lightning penetration.', m('tagRiderLight', 'flat', 0.75), m('lightningPen', 'flat', 0.10)),
      n('tailB', 'notable', 'Static Cadence', '12% increased cast speed; +20% shock chance; 14% increased lightning damage.', m('castSpeed', 'increased', 0.12), m('apply_shock', 'flat', 0.20), m('damage', 'increased', 0.14, ['lightning'])),
    ],
  },

  // =========================================================================
  // WILLPOWER — Hex-Fed Ruin (Curse -> Next 2 Chaos / Corpse Arts)
  // =========================================================================
  {
    id: 'exp_p21_wil_curse_to_dot', wedge: 'wil', theme: 'entropy', shape: 'fork', pass: 21,
    nodes: [
      n('entry', 'small', 'Omen-Bound', '10% increased curse area of effect; 10% increased chaos damage.', m('aoeRadius', 'increased', 0.10, ['curse']), m('damage', 'increased', 0.10, ['chaos'])),
      n('a', 'small', 'Cursed Conduit', 'Casting a Curse empowers your next 2 Chaos or Corpse arts within 6s with 8% more damage and 30% less mana cost; 10% increased corpse art damage.', m('cadenceCurseChaos', 'flat', 0.08), m('damage', 'increased', 0.10, ['corpse'])),
      n('b', 'small', 'Spiteful Chant', '8% increased cast speed with curse arts; +6% chaos penetration.', m('castSpeed', 'increased', 0.08, ['curse']), m('chaosPen', 'flat', 0.06)),
      n('', 'keystone', 'Hex-Fed Ruin', 'Casting a Curse art empowers your next 2 Chaos or Corpse arts within 6 seconds with 28% more damage and 30% less mana cost; curse arts cost 15% more mana.', m('cadenceCurseChaos', 'flat', 0.28), m('manaCost', 'more', 0.15, ['curse'])),
      n('tailA', 'notable', 'Doom-Fed Harvest', 'Casting a Curse grants +16% additional more damage to your next 2 Chaos or Corpse arts; 16% increased corpse art damage.', m('cadenceCurseChaos', 'flat', 0.16), m('damage', 'increased', 0.16, ['corpse'])),
      n('tailB', 'notable', 'Blighted Whisper', 'Chaos hits gain a +6% chance to trigger Abyssal Syphon life/resource drain; 18% increased curse area of effect and +8% chaos penetration.', m('chaosDrainProc', 'flat', 0.06), m('aoeRadius', 'increased', 0.18, ['curse']), m('chaosPen', 'flat', 0.08)),
    ],
  },

  // =========================================================================
  // WISDOM — Rime-Thread (Aura / Summon / Movement Level-Scaling Cold Rider)
  // =========================================================================
  {
    id: 'exp_p21_wis_frost_rider', wedge: 'wis', theme: 'cold', shape: 'fork', pass: 21,
    nodes: [
      n('entry', 'small', 'Hoarfrost Hem', '10% increased cold damage; +10% chill chance.', m('damage', 'increased', 0.10, ['cold']), m('apply_chill', 'flat', 0.10)),
      n('a', 'small', 'Winter Needle', 'Casting an Aura, Summon, or Movement art (0.4s cooldown) fires a chilling Cold shard at 35% of Rime-Thread potency.', m('tagRiderCold', 'flat', 0.35)),
      n('b', 'small', 'Glacial Stride', '8% increased movement art cooldown recovery; +6% cold penetration.', m('cooldownRecovery', 'increased', 0.08, ['movement']), m('coldPen', 'flat', 0.06)),
      n('', 'notable', 'Rime-Thread', 'Casting an Aura, Summon, or Movement art (0.4s cooldown) fires an independent level-scaling Cold shard (4 + 1.2 per level) at the nearest enemy within 220 range, inflicting Chill.', m('tagRiderCold', 'flat', 1.0)),
      n('tailA', 'notable', 'Permafrost Loom', '+75% additional Rime-Thread shard potency; +10% cold penetration; 16% increased cold damage.', m('tagRiderCold', 'flat', 0.75), m('coldPen', 'flat', 0.10), m('damage', 'increased', 0.16, ['cold'])),
      n('tailB', 'notable', 'Chilled Flock', '18% increased damage against chilled enemies; 14% increased minion damage.', m('damage', 'increased', 0.18, ['vs:chill']), m('minionDamage', 'increased', 0.14)),
    ],
  },

  // =========================================================================
  // CHARISMA — Chorus of Tempo (Song / Aura -> Next 2 Projectile / Spell Arts)
  // =========================================================================
  {
    id: 'exp_p21_cha_song_to_ally', wedge: 'cha', theme: 'chorus', shape: 'fork', pass: 21,
    nodes: [
      n('entry', 'small', 'Leading Measure', '10% increased song damage; 8% increased aura area of effect.', m('damage', 'increased', 0.10, ['song']), m('aoeRadius', 'increased', 0.08, ['aura'])),
      n('a', 'small', 'Quickened Refrain', 'Casting a Song or Aura grants your next 2 Projectile or Spell arts within 6s 8% increased attack and cast speed and +15% critical chance.', m('cadenceSongCast', 'flat', 0.08)),
      n('b', 'small', 'Bright Cadence', '+5% critical strike chance; 10% increased song cooldown recovery.', m('critChance', 'flat', 0.05), m('cooldownRecovery', 'increased', 0.10, ['song'])),
      n('', 'keystone', 'Chorus of Tempo', 'Casting a Song or Aura art empowers your next 2 Projectile or Spell arts within 6 seconds with 24% increased attack/cast speed and +15% critical strike chance; 10% less effect duration.', m('cadenceSongCast', 'flat', 0.24), m('effectDuration', 'more', -0.10)),
      n('tailA', 'notable', 'Resonant Finale', 'Casting a Song or Aura grants +16% additional speed to your next 2 Projectile or Spell arts; +25% critical strike multiplier.', m('cadenceSongCast', 'flat', 0.16), m('critMulti', 'flat', 0.25)),
      n('tailB', 'notable', 'Anthem of Reach', 'Song and Warcry casts echo a 40%-potency Totemic Refrain from active Totems; 18% increased song and aura area of effect.', m('totemVoiceEcho', 'flat', 0.40), m('aoeRadius', 'increased', 0.18, ['song']), m('aoeRadius', 'increased', 0.18, ['aura'])),
    ],
  },
];
