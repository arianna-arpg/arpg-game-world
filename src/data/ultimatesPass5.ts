// ---------------------------------------------------------------------------
// ULTIMATE ARTS — PASS 5: Summoners, Beast-Masters, Swarm-Shepherds & Shapes
//
// 14 marked Ultimate Arts + 21 companion payloads + 13 Sovereign/Apex forms
// across the Wisdom, Summoning, Embodiment, Caparison, Conjury, Scald, Grab,
// and Mimicry houses, each paired with a 15-node binary Awakening mutator tree
// in ultimateTreesPass5.ts:
//
//   1. mausoleum_of_hungry_earth        — Necromancer (Exhume + Drag Corpses + Plural Corpse Feast)
//   2. covenant_of_the_dying_choir      — Gravebinder (Deathrattle Order + Minion Sacrifice + Rebirth)
//   3. conclave_of_the_void_familiar    — Summoner (Wisp Spender + Twilight Archon + Unmaking Storm)
//   4. great_hunt_stampede              — Tamer (Pack Whistle + Primeval Alphas + Synchronized Pounce)
//   5. eclipse_of_the_broodmother       — Hivecaller (Royal Broodqueens + Owned Lite Swarm + Pollen Vent)
//   6. ascension_of_the_ashen_seraph    — Sovereign Embodiment I (Ashen Seraph + Heeling Sky-Cloud)
//   7. carapace_of_the_chitin_queen     — Sovereign Embodiment II (Chitin Queen + Broodling Swarm)
//   8. awakening_of_the_astral_behemoth — Sovereign Embodiment III (Overflow Primal Gauge + Astral Behemoth)
//   9. cataphract_of_the_sun_throne     — Caparison Sovereign I (Siege Howdah + Dorsal Outrider)
//  10. thundering_hussar_charge         — Caparison Sovereign II (Mounted Lance-Tilt + Spur Crash)
//  11. tempest_of_the_living_sky        — Conjury Sovereign (Following Sky-Cloud + Levinstorm)
//  12. caldera_of_the_great_geyser      — Scald / Steam Sovereign (Steam Vent + Scald Rupture + Geysers)
//  13. earthshaker_sky_suplex           — Grapple Sovereign (Titan Carry Hold + Meteor Throw Crater)
//  14. apotheosis_of_the_stolen_crown   — Mimicry / Usurper Sovereign (Crowd Empower + Witness + Rewind)
// ---------------------------------------------------------------------------

import { mod } from '../engine/stats';
import type { SkillDef } from '../engine/skills';
import type { MonsterDef } from './monsters';
import { ULTIMATE_TREES } from './ultimateTrees';

export const ULTIMATE_PASS5_SKILLS: Record<string, SkillDef> = {

  // =========================================================================
  // 1. MAUSOLEUM OF HUNGRY EARTH — Necromancer (WIS / INT)
  // =========================================================================

  mausoleum_of_hungry_earth: {
    tree: ULTIMATE_TREES.mausoleum_of_hungry_earth,
    id: 'mausoleum_of_hungry_earth', name: 'Mausoleum of Hungry Earth',
    description: 'Tear open a 225-radius ossuary domain for 9 seconds that exhumes 6 fresh corpses,'
      + ' drags every corpse within 360 units into a central pyre, empowers minions inside with'
      + ' 25% more damage and 25% increased attack speed while bogging enemies, and grants'
      + ' Graveyard Sovereign (+4 Corpse Batch and 24% more spell damage). Immediately follows'
      + ' with Charnel Cremation, consuming stacked corpses in one massive fire-and-chaos blast.',
    tags: ['spell', 'corpse', 'chaos', 'fire', 'aoe', 'duration', 'buff', 'ultimate'], color: '#9ed86a',
    manaCost: 52, cooldown: 65, useTime: 0.5,
    baseDamage: { chaos: [34, 52], fire: [24, 38] },
    delivery: {
      type: 'ground', radius: 225, castRange: 380, lingerDuration: 9, tickInterval: 0.5,
      domain: {
        minionMods: [mod('damage', 'more', 0.25), mod('attackSpeed', 'increased', 0.25)],
        enemyMods: [mod('moveSpeed', 'more', -0.25), mod('chaosRes', 'flat', -0.15)],
        stackGroup: 'mausoleum_of_hungry_earth',
      },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'decay', chance: 0.75 },
      { type: 'spawnCorpse', monsterId: 'skeleton_warrior', count: 6 },
      { type: 'dragCorpses', radius: 360 },
      {
        type: 'buff', id: 'mhe_graveyard_sovereign', duration: 9,
        mods: [
          mod('corpseBatch', 'flat', 4),
          mod('damage', 'more', 0.24, ['spell']),
          mod('castSpeed', 'increased', 0.2),
        ],
      },
    ],
    followUp: { skillId: 'mausoleum_charnel_cremation', delay: 0.25 },
    ultimate: { sub: 'every grave opens at once' },
    requirements: { willpower: 22, intelligence: 16 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 320, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('minionDamage', 'increased', 0.08)] },
  },

  mausoleum_charnel_cremation: {
    id: 'mausoleum_charnel_cremation', name: 'Mausoleum: Charnel Cremation', noDrop: true,
    description: 'Detonate a gathered pile of corpses in a searing fire-and-chaos shockwave that restores life and mana per corpse consumed.',
    tags: ['spell', 'corpse', 'fire', 'chaos', 'aoe', 'ultimate'], color: '#e87848',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { fire: [36, 54], chaos: [30, 46] },
    targeting: {
      target: 'corpse', castRange: 9999, searchRadius: 240,
      corpseLifeDamage: 0.22, corpseLifeRestore: { life: 0.08, mana: 0.08 },
      plural: true, fallback: 'aim',
    },
    delivery: { type: 'nova', radius: 155 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'burn', chance: 0.75 },
      { type: 'status', status: 'poison', chance: 0.65 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  mausoleum_risen_legion: {
    id: 'mausoleum_risen_legion', name: 'Mausoleum: Risen Dreadknights', noDrop: true,
    description: 'Raise 4 armored Charnel Dreadknights from the mausoleum ground to cleave through nearby enemies.',
    tags: ['summon', 'minion', 'physical', 'chaos', 'ultimate'], color: '#8ad488',
    manaCost: 0, cooldown: 0, useTime: 0,
    delivery: {
      type: 'summon', monsterId: 'ult_charnel_dreadknight', count: 4, maxActive: 6, duration: 15,
      placeAt: { at: 'cursor', range: 9999, scatter: 56 },
    },
    effects: [],
    leveling: { perLevel: [mod('minionDamage', 'increased', 0.1), mod('minionLife', 'increased', 0.1)] },
  },

  // =========================================================================
  // 2. COVENANT OF THE DYING CHOIR — Gravebinder (WIS)
  // =========================================================================

  covenant_of_the_dying_choir: {
    tree: ULTIMATE_TREES.covenant_of_the_dying_choir,
    id: 'covenant_of_the_dying_choir', name: 'Covenant of the Dying Choir',
    description: 'Toll a 220-radius necromantic requiem that commands every living minion to unleash'
      + ' a Deathrattle Nova at its prey before detonating temporary summons for 65% of their maximum'
      + ' life, wrapping you in a 260-point absorb barrier and granting Martyr’s Requiem for 9 seconds'
      + ' (+28% increased minion damage, +25% minion haste, and 22% more chaos damage). A heartbeat'
      + ' later, 5 Reborn Wraiths rise in their place.',
    tags: ['spell', 'minion', 'chaos', 'aoe', 'buff', 'ultimate'], color: '#b478f0',
    manaCost: 50, cooldown: 65, useTime: 0.45,
    baseDamage: { chaos: [46, 70] },
    delivery: { type: 'nova', radius: 220 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'weaken', chance: 0.85 },
      { type: 'minionCast', skillId: 'dying_choir_deathrattle', at: 'enemy', range: 360 },
      { type: 'detonateMinions', fraction: 0.65 },
      { type: 'absorb', amount: 260, duration: 9 },
      {
        type: 'buff', id: 'cdc_martyrs_requiem', duration: 9,
        mods: [
          mod('minionDamage', 'increased', 0.28),
          mod('minionHaste', 'increased', 0.25),
          mod('damage', 'more', 0.22, ['chaos']),
        ],
      },
    ],
    followUp: { skillId: 'dying_choir_rebirth', delay: 0.2 },
    ultimate: { sub: 'their end is only the first verse' },
    requirements: { willpower: 24 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 210, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.11), mod('minionDamage', 'increased', 0.09)] },
  },

  dying_choir_deathrattle: {
    id: 'dying_choir_deathrattle', name: 'Dying Choir: Deathrattle', noDrop: true,
    description: 'Unleash a wailing chaos burst around the commanded minion that weakens and terrifies nearby foes.',
    tags: ['spell', 'chaos', 'aoe', 'ultimate'], color: '#c488ff',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { chaos: [34, 52] },
    delivery: { type: 'nova', radius: 115 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'horrified', chance: 0.45 },
      { type: 'status', status: 'weaken', chance: 0.85 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  dying_choir_rebirth: {
    id: 'dying_choir_rebirth', name: 'Dying Choir: Reborn Wraiths', noDrop: true,
    description: 'Call forth 5 spectral Reborn Wraiths from the choir’s ashes for 15 seconds.',
    tags: ['summon', 'minion', 'chaos', 'lightning', 'ultimate'], color: '#9cd8f8',
    manaCost: 0, cooldown: 0, useTime: 0,
    delivery: {
      type: 'summon', monsterId: 'ult_reborn_wraith', count: 5, maxActive: 7, duration: 15,
    },
    effects: [],
    leveling: { perLevel: [mod('minionDamage', 'increased', 0.1), mod('minionLife', 'increased', 0.09)] },
  },

  dying_choir_undying_benediction: {
    id: 'dying_choir_undying_benediction', name: 'Dying Choir: Undying Benediction', noDrop: true,
    description: 'Bathe nearby allies and minions in spectral grace, mending 35% of maximum life and granting an absorb ward.',
    tags: ['spell', 'heal', 'aoe', 'ultimate'], color: '#b8f0dc',
    manaCost: 0, cooldown: 0, useTime: 0,
    delivery: { type: 'nova', radius: 260, affects: 'allies' },
    effects: [
      { type: 'heal', pctMax: 0.35 },
      { type: 'absorb', amount: 220, duration: 8 },
      { type: 'cleanse', count: 2 },
    ],
    leveling: { perLevel: [mod('healPower', 'increased', 0.1)] },
  },

  // =========================================================================
  // 3. CONCLAVE OF THE VOID FAMILIAR — Summoner (WIS / INT)
  // =========================================================================

  conclave_of_the_void_familiar: {
    tree: ULTIMATE_TREES.conclave_of_the_void_familiar,
    id: 'conclave_of_the_void_familiar', name: 'Conclave of the Void Familiar',
    description: 'Convoke all mobile minions to your side and summon a towering Twilight Archon for'
      + ' 16 seconds while consuming all banked Wisps for +28% more damage per Wisp spent. Grants'
      + ' Astral Bond for 10 seconds (+26% minion damage, +22% minion haste, and +20% cast speed)'
      + ' and calls down an Unmaking Storm whose strikes scale with your Wisp expenditure.',
    tags: ['summon', 'minion', 'spell', 'lightning', 'chaos', 'buff', 'ultimate'], color: '#8894ff',
    manaCost: 52, cooldown: 65, useTime: 0.5,
    chargeCost: { charge: 'wisp', amount: 'all', optional: true, damagePerCharge: 0.28 },
    delivery: {
      type: 'summon', monsterId: 'ult_twilight_archon', count: 1, maxActive: 1, duration: 16,
    },
    effects: [
      { type: 'recallMinions', radius: 52 },
      {
        type: 'buff', id: 'cvf_astral_bond', duration: 10,
        mods: [
          mod('minionDamage', 'increased', 0.26),
          mod('minionHaste', 'increased', 0.22),
          mod('castSpeed', 'increased', 0.2),
        ],
      },
    ],
    followUp: { skillId: 'conclave_unmaking_storm', delay: 0.25, scaleWithUse: true },
    ultimate: { sub: 'every wisp answers one sovereign voice' },
    requirements: { willpower: 22, intelligence: 16 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 280, weight: 4 },
    leveling: { perLevel: [mod('minionDamage', 'increased', 0.1), mod('minionLife', 'increased', 0.09), mod('damage', 'increased', 0.1)] },
  },

  conclave_unmaking_storm: {
    id: 'conclave_unmaking_storm', name: 'Conclave: Unmaking Storm', noDrop: true,
    description: 'Rain 10 bolts of astral lightning and void fire onto nearby enemies, shocking and exposing every target struck.',
    tags: ['spell', 'lightning', 'chaos', 'storm', 'aoe', 'ultimate'], color: '#9ca6ff',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { lightning: [28, 44], chaos: [24, 38] },
    delivery: {
      type: 'storm', count: 10, interval: 0.08, areaRadius: 215, hitRadius: 58,
      castRange: 9999, atEnemies: true, cycleEnemies: true,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'shock', chance: 0.7 },
      { type: 'status', status: 'exposed', chance: 0.7 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 4. GREAT HUNT STAMPEDE — Tamer (WIS / DEX)
  // =========================================================================

  great_hunt_stampede: {
    tree: ULTIMATE_TREES.great_hunt_stampede,
    id: 'great_hunt_stampede', name: 'Great Hunt Stampede',
    description: 'Sound the horn of the Wild Hunt to summon 2 Primeval Alphas for 15 seconds,'
      + ' whistle every bonded companion back to full life at your flank, drive your entire pack'
      + ' into a focused assault on the mark, command every beast and minion to unleash a tearing'
      + ' Savagery Pounce, and bless allies within 280 units with Packlord Frenzy (+26% minion'
      + ' damage, +24% attack speed, and +20% movement speed for 9 seconds).',
    tags: ['summon', 'minion', 'physical', 'buff', 'ultimate'], color: '#d89a52',
    manaCost: 48, cooldown: 68, useTime: 0.45,
    delivery: {
      type: 'summon', monsterId: 'ult_primeval_alpha', count: 2, maxActive: 3, duration: 15,
    },
    effects: [
      { type: 'whistleCompanion' },
      { type: 'commandMinions', command: 'assault', affects: 'both', duration: 9 },
      { type: 'minionCast', skillId: 'great_hunt_pounce', at: 'enemy', range: 380 },
      {
        type: 'buff', id: 'ghs_packlord_frenzy', affects: 'allies', radius: 280, duration: 9,
        mods: [
          mod('minionDamage', 'increased', 0.26),
          mod('attackSpeed', 'increased', 0.24),
          mod('moveSpeed', 'increased', 0.2),
        ],
      },
    ],
    ultimate: { sub: 'no quarry outruns the whole forest' },
    requirements: { willpower: 20, dexterity: 16 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 280, weight: 4 },
    leveling: { perLevel: [mod('minionDamage', 'increased', 0.1), mod('minionLife', 'increased', 0.1)] },
  },

  great_hunt_pounce: {
    id: 'great_hunt_pounce', name: 'Great Hunt: Savagery Pounce', noDrop: true,
    description: 'Commanded beasts and minions tear into nearby prey, inflicting deep bleed and exposing them.',
    tags: ['attack', 'melee', 'physical', 'aoe', 'ultimate'], color: '#e08448',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [38, 58] },
    delivery: { type: 'nova', radius: 112 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'bleed', chance: 0.85, magnitude: 0.5 },
      { type: 'status', status: 'exposed', chance: 0.75 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  great_hunt_pack_mend: {
    id: 'great_hunt_pack_mend', name: 'Great Hunt: Herd-Bond Renewal', noDrop: true,
    description: 'Restore 35% of maximum life, cleanse 3 afflictions, and grant an absorb barrier to all nearby allies and beasts.',
    tags: ['spell', 'heal', 'aoe', 'ultimate'], color: '#9ce088',
    manaCost: 0, cooldown: 0, useTime: 0,
    delivery: { type: 'nova', radius: 280, affects: 'allies' },
    effects: [
      { type: 'heal', pctMax: 0.35 },
      { type: 'absorb', amount: 240, duration: 8 },
      { type: 'cleanse', count: 3 },
    ],
    leveling: { perLevel: [mod('healPower', 'increased', 0.1)] },
  },

  // =========================================================================
  // 5. ECLIPSE OF THE BROODMOTHER — Hivecaller (WIS)
  // =========================================================================

  eclipse_of_the_broodmother: {
    tree: ULTIMATE_TREES.eclipse_of_the_broodmother,
    id: 'eclipse_of_the_broodmother', name: 'Eclipse of the Broodmother',
    description: 'Unseal a royal hive rift to summon 2 Royal Broodqueens for 15 seconds, pour an'
      + ' owned bodyguard cloud of 14–18 clinging gnatlings around yourself, direct your swarm'
      + ' throngs onto the target, vent a 210-radius bank of Pollen Haze for 10 seconds, and grant'
      + ' Hivemind Synapse (+25% minion damage, +24% status magnitude, and +20% minion haste).'
      + ' Follows with a 10-volley Stinger Rain.',
    tags: ['summon', 'minion', 'chaos', 'aoe', 'buff', 'ultimate'], color: '#b6da4c',
    manaCost: 50, cooldown: 65, useTime: 0.5,
    delivery: {
      type: 'summon', monsterId: 'ult_royal_broodqueen', count: 2, maxActive: 3, duration: 15,
    },
    effects: [
      { type: 'litePour', monsterId: 'gnatling', count: [14, 18], scatter: 85, owned: true },
      { type: 'commandMinions', command: 'assault', affects: 'minions', duration: 10 },
      { type: 'vent', bank: 'pollen_haze', radius: 210, duration: 10 },
      {
        type: 'buff', id: 'ebm_hivemind_synapse', duration: 10,
        mods: [
          mod('minionDamage', 'increased', 0.25),
          mod('statusMagnitude', 'increased', 0.24),
          mod('minionHaste', 'increased', 0.2),
        ],
      },
    ],
    followUp: { skillId: 'broodmother_stinger_rain', delay: 0.25 },
    ultimate: { sub: 'the sun goes out under a million wings' },
    requirements: { willpower: 24 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 280, weight: 4 },
    leveling: { perLevel: [mod('minionDamage', 'increased', 0.1), mod('minionLife', 'increased', 0.09), mod('damage', 'increased', 0.1)] },
  },

  broodmother_stinger_rain: {
    id: 'broodmother_stinger_rain', name: 'Broodmother: Stinger Rain', noDrop: true,
    description: 'Pelt enemies in the target area with 10 venomous chitin stingers that poison and harry prey.',
    tags: ['spell', 'chaos', 'physical', 'storm', 'aoe', 'ultimate'], color: '#a8d844',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { chaos: [24, 38], physical: [18, 28] },
    delivery: {
      type: 'storm', count: 10, interval: 0.08, areaRadius: 215, hitRadius: 56,
      castRange: 9999, atEnemies: true, cycleEnemies: true,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'poison', chance: 0.85, magnitude: 0.5 },
      { type: 'status', status: 'harried', chance: 0.85 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  broodmother_spore_pop: {
    id: 'broodmother_spore_pop', name: 'Broodmother: Epidemic Spore-Burst', noDrop: true,
    description: 'Erupt a contagious burst of virulent hive spores around the afflicted host.',
    tags: ['spell', 'chaos', 'aoe', 'ultimate'], color: '#94d43c',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { chaos: [28, 44] },
    delivery: { type: 'nova', radius: 96 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'poison', chance: 0.9, magnitude: 0.5 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  broodmother_royal_nursery: {
    id: 'broodmother_royal_nursery', name: 'Broodmother: Royal Nursery', noDrop: true,
    description: 'Sanctify a 230-radius royal comb for 9 seconds that mends allies on every pulse and fortifies minions inside.',
    tags: ['spell', 'heal', 'aoe', 'duration', 'ultimate'], color: '#d8ca58',
    manaCost: 0, cooldown: 0, useTime: 0,
    delivery: {
      type: 'ground', radius: 230, castRange: 9999, lingerDuration: 9, tickInterval: 0.6,
      domain: {
        allyMods: [mod('lifeRegen', 'flat', 18), mod('damageTaken', 'more', -0.15)],
        minionMods: [mod('damage', 'more', 0.2), mod('lifeRegen', 'flat', 24)],
        stackGroup: 'broodmother_royal_nursery',
      },
    },
    effects: [
      { type: 'heal', pctMax: 0.06 },
    ],
    leveling: { perLevel: [mod('healPower', 'increased', 0.1)] },
  },

  // =========================================================================
  // 6. ASCENSION OF THE ASHEN SERAPH — Sovereign Embodiment I (WIL / INT)
  // =========================================================================

  ascension_of_the_ashen_seraph: {
    tree: ULTIMATE_TREES.ascension_of_the_ashen_seraph,
    id: 'ascension_of_the_ashen_seraph', name: 'Ascension of the Ashen Seraph',
    description: 'Shed mortal weight to embody the six-winged Ashen Seraph at 1.45× form power for'
      + ' 15 seconds, cleansing 3 afflictions, conjuring a heeling 195-radius storm-cloud beneath'
      + ' your wings that paves sky-gaps and dresses allies in Windlane and Stormlaced, and'
      + ' detonating a blinding Seraphic Ignition nova on arrival. Activate again to return to'
      + ' flesh early.',
    tags: ['spell', 'possession', 'fire', 'lightning', 'duration', 'ultimate'], color: '#ffd078',
    manaCost: 55, cooldown: 85, useTime: 0.45,
    delivery: { type: 'self' },
    effects: [
      {
        type: 'shapeshift',
        shift: { form: 'ult_ashen_seraph', powerFactor: 1.45, duration: 15 },
      },
      {
        type: 'conjure', radius: 195, duration: 15, follow: true,
        grants: [
          { status: 'windlane', side: 'allies' },
          { status: 'stormlaced', side: 'allies' },
        ],
      },
      { type: 'cleanse', count: 3 },
    ],
    followUp: { skillId: 'ashen_seraph_arrival', delay: 0.1 },
    convert: { when: 'seatAway', skillId: 'return_to_flesh' },
    ultimate: {
      tint: '#ffd078', sub: 'six wings of living ash',
      avatarDefId: 'ult_ashen_seraph',
    },
    requirements: { willpower: 22, intelligence: 16 },
    minDropLevel: 14, dropWeight: 8,
    ai: { range: 220, weight: 4 },
    leveling: { perLevel: [mod('possessPower', 'flat', 0.025), mod('damage', 'increased', 0.08)] },
  },

  ashen_seraph_arrival: {
    id: 'ashen_seraph_arrival', name: 'Ashen Seraph: Seraphic Ignition', noDrop: true,
    description: 'Erupt in a 215-radius halo of white flame and lightning as your seraphic vessel descends.',
    tags: ['spell', 'fire', 'lightning', 'aoe', 'ultimate'], color: '#ffe094',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { fire: [42, 64], lightning: [36, 54] },
    delivery: { type: 'nova', radius: 215 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'burn', chance: 0.8 },
      { type: 'status', status: 'shock', chance: 0.8 },
      { type: 'knockback', strength: 65 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  ashen_seraph_skyfall: {
    id: 'ashen_seraph_skyfall', name: 'Ashen Seraph: Judgement Skyfall', noDrop: true,
    description: 'Call down 12 lances of solar fire and storm lightning onto nearby foes.',
    tags: ['spell', 'fire', 'lightning', 'storm', 'aoe', 'ultimate'], color: '#ffd884',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { fire: [30, 46], lightning: [28, 42] },
    delivery: {
      type: 'storm', count: 12, interval: 0.09, areaRadius: 230, hitRadius: 58,
      castRange: 9999, atEnemies: true, cycleEnemies: true,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'burn', chance: 0.7 },
      { type: 'status', status: 'shock', chance: 0.7 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 7. CARAPACE OF THE CHITIN QUEEN — Sovereign Embodiment II (WIS / FOR)
  // =========================================================================

  carapace_of_the_chitin_queen: {
    tree: ULTIMATE_TREES.carapace_of_the_chitin_queen,
    id: 'carapace_of_the_chitin_queen', name: 'Carapace of the Chitin Queen',
    description: 'Molt into the armored Chitin Queen (6 Chitin Plies) at 1.45× form power for'
      + ' 15 seconds, pouring an owned cloud of 10–14 Spinney Broodlings around your plates,'
      + ' sheathing yourself in a 260-point absorb carapace and Royal Carapace (+55 armor, 16%'
      + ' less damage taken, and +24% chaos damage), and rupturing outward in a Caustic Molt'
      + ' Burst. Activate again to return to flesh early.',
    tags: ['spell', 'possession', 'chaos', 'physical', 'duration', 'buff', 'ultimate'], color: '#96d852',
    manaCost: 52, cooldown: 85, useTime: 0.45,
    delivery: { type: 'self' },
    effects: [
      {
        type: 'shapeshift',
        shift: { form: 'ult_chitin_queen', powerFactor: 1.45, duration: 15 },
      },
      { type: 'litePour', monsterId: 'spinney_broodling', count: [10, 14], scatter: 80, owned: true },
      { type: 'absorb', amount: 260, duration: 10 },
      {
        type: 'buff', id: 'ccq_royal_carapace', duration: 15,
        mods: [
          mod('armor', 'flat', 55),
          mod('damageTaken', 'more', -0.16),
          mod('damage', 'increased', 0.24, ['chaos']),
        ],
      },
    ],
    followUp: { skillId: 'chitin_queen_acid_burst', delay: 0.12 },
    convert: { when: 'seatAway', skillId: 'return_to_flesh' },
    ultimate: {
      tint: '#96d852', sub: 'the hive wears a crown',
      avatarDefId: 'ult_chitin_queen',
    },
    requirements: { willpower: 22, fortitude: 16 },
    minDropLevel: 14, dropWeight: 8,
    ai: { range: 200, weight: 4 },
    leveling: { perLevel: [mod('possessPower', 'flat', 0.025), mod('damage', 'increased', 0.08)] },
  },

  chitin_queen_acid_burst: {
    id: 'chitin_queen_acid_burst', name: 'Chitin Queen: Caustic Molt Burst', noDrop: true,
    description: 'Spray corrosive royal ichor across a 205-unit radius, poisoning and sundering enemies.',
    tags: ['spell', 'chaos', 'physical', 'aoe', 'ultimate'], color: '#a6e25c',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { chaos: [42, 64], physical: [28, 42] },
    delivery: { type: 'nova', radius: 205 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'poison', chance: 0.9, magnitude: 0.55 },
      { type: 'status', status: 'sundered', chance: 0.8 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  chitin_queen_second_clutch: {
    id: 'chitin_queen_second_clutch', name: 'Chitin Queen: Second Clutch', noDrop: true,
    description: 'Burst a second brood-sac of caustic venom and pour 10–14 additional owned Spinney Broodlings.',
    tags: ['spell', 'chaos', 'aoe', 'ultimate'], color: '#8cd44a',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { chaos: [34, 52] },
    delivery: { type: 'nova', radius: 195 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'poison', chance: 0.85, magnitude: 0.5 },
      { type: 'litePour', monsterId: 'spinney_broodling', count: [10, 14], scatter: 85, owned: true },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 8. AWAKENING OF THE ASTRAL BEHEMOTH — Sovereign Embodiment III (STR / WIL)
  // =========================================================================

  awakening_of_the_astral_behemoth: {
    tree: ULTIMATE_TREES.awakening_of_the_astral_behemoth,
    id: 'awakening_of_the_astral_behemoth', name: 'Awakening of the Astral Behemoth',
    description: 'Bank primal fury from landed blows and kills (26 primal to ready, overflowing up'
      + ' to 39 for 1.5× release power). Unleash the bank to embody the towering Astral Behemoth'
      + ' at 1.5× form power for 14 seconds, gaining a gauge-scaled 280-point absorb ward,'
      + ' shedding 3 Cold and Lightning Remnants, and slamming the earth with Star-Horn Cataclysm.'
      + ' Activate again to return to flesh early.',
    tags: ['attack', 'possession', 'physical', 'cold', 'duration', 'ultimate'], color: '#86d2ff',
    manaCost: 0, cooldown: 0, useTime: 0.45,
    gauge: {
      need: 26, bankMult: 1.5, overflow: true, unit: 'primal', lockoutSec: 7, regen: 0.5,
      feeds: [{ on: 'hit', amount: 1 }, { on: 'kill', amount: 2 }, { on: 'kill', amount: 4, eliteVictim: true }],
    },
    delivery: { type: 'self' },
    effects: [
      {
        type: 'shapeshift',
        shift: { form: 'ult_astral_behemoth', powerFactor: 1.5, duration: 14 },
      },
      { type: 'absorb', amount: 280, duration: 10 },
      { type: 'shedRemnants', elements: ['cold', 'lightning'], count: 3 },
    ],
    followUp: { skillId: 'astral_behemoth_quake', delay: 0.12, scaleWithUse: true },
    convert: { when: 'seatAway', skillId: 'return_to_flesh' },
    ultimate: {
      tint: '#86d2ff', sub: 'mountains remember how to walk',
      avatarDefId: 'ult_astral_behemoth',
    },
    requirements: { strength: 20, willpower: 18 },
    minDropLevel: 14, dropWeight: 8,
    ai: { range: 210, weight: 4 },
    leveling: { perLevel: [mod('possessPower', 'flat', 0.025), mod('damage', 'increased', 0.08)] },
  },

  astral_behemoth_quake: {
    id: 'astral_behemoth_quake', name: 'Astral Behemoth: Star-Horn Cataclysm', noDrop: true,
    description: 'Shatter the ground in a 230-radius glacier-and-granite shockwave that stuns, chills, and reaps broken poise.',
    tags: ['attack', 'melee', 'physical', 'cold', 'aoe', 'ultimate'], color: '#98dcff',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [54, 82], cold: [36, 54] },
    poiseReap: { mult: 1.8 },
    delivery: { type: 'nova', radius: 230 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'stun', chance: 0.7 },
      { type: 'status', status: 'chill', chance: 1 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  astral_behemoth_riftstorm: {
    id: 'astral_behemoth_riftstorm', name: 'Astral Behemoth: Tectonic Starfall', noDrop: true,
    description: 'Bring down 10 cosmic rime-boulders onto nearby enemies in the behemoth’s wake.',
    tags: ['attack', 'physical', 'cold', 'storm', 'aoe', 'ultimate'], color: '#7cc8ff',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [32, 48], cold: [26, 40] },
    delivery: {
      type: 'storm', count: 10, interval: 0.09, areaRadius: 235, hitRadius: 62,
      castRange: 9999, atEnemies: true, cycleEnemies: true,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'chill', chance: 0.9 },
      { type: 'status', status: 'sundered', chance: 0.65 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 9. CATAPHRACT OF THE SUN THRONE — Caparison Sovereign I (STR / CHA)
  // =========================================================================

  cataphract_of_the_sun_throne: {
    tree: ULTIMATE_TREES.cataphract_of_the_sun_throne,
    id: 'cataphract_of_the_sun_throne', name: 'Cataphract of the Sun Throne',
    description: 'Raise the gilded Sun-Throne Howdah for 18 seconds, seating yourself in its command'
      + ' pulpit alongside an autonomous Clockwork Outrider. Its heavy barding intercepts 55% of'
      + ' life wounds dealt to you, its treads trample foes at +24% Saddle Stride, its solar belly'
      + ' furnace vents fiery novas every 0.9 seconds, and Solar Cataphract grants +45% Saddle Cast'
      + ' Mobility, +35% Stirrup Poise, and +24% Caparison Gain. Follows with a Clarion Spur Nova.',
    tags: ['summon', 'minion', 'caparison', 'fire', 'physical', 'buff', 'ultimate'], color: '#f2b858',
    manaCost: 54, cooldown: 70, useTime: 0.5,
    baseDamage: { fire: [24, 38], physical: [20, 32] },
    delivery: {
      type: 'summon', monsterId: 'ult_sun_throne_howdah', count: 1, maxActive: 1, duration: 18,
      outriders: ['caparison_arbalist'],
    },
    caparison: {
      kind: 'steed', bardingShare: 0.55, saddleStrideBonus: 0.24,
      trampleRadius: 44, trampleScale: 1.1,
      jawMode: 'furnace', jawInterval: 0.9, jawScale: 1.3, jawRadius: 205,
      extraSeats: 1, outriderId: 'caparison_arbalist',
    },
    meta: { skillId: 'cantle_vault', label: 'Cantle Vault' },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'burn', chance: 0.65, magnitude: 0.45 },
      {
        type: 'buff', id: 'cst_solar_cataphract', duration: 18,
        mods: [
          mod('saddleCastMobility', 'flat', 0.45),
          mod('stirrupPoise', 'flat', 0.35),
          mod('caparisonGain', 'increased', 0.24),
        ],
      },
    ],
    followUp: { skillId: 'sun_throne_spur_nova', delay: 0.15 },
    ultimate: { sub: 'ride the golden siege-citadel' },
    requirements: { strength: 20, charisma: 18 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 200, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.1), mod('minionLife', 'increased', 0.1), mod('minionDamage', 'increased', 0.09)] },
  },

  sun_throne_spur_nova: {
    id: 'sun_throne_spur_nova', name: 'Sun Throne: Clarion Spur Nova', noDrop: true,
    description: 'Sound the golden war-horn to spur your steed into Cavalcade Rush while blasting surrounding enemies with Hoof-Trampled and solar fire.',
    tags: ['spell', 'caparison', 'fire', 'physical', 'aoe', 'ultimate'], color: '#f8ca6c',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { fire: [36, 54], physical: [28, 42] },
    delivery: { type: 'nova', radius: 210 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'hoof_trampled', chance: 1 },
      { type: 'status', status: 'burn', chance: 0.75 },
      { type: 'caparisonCommand', mode: 'spur', range: 260, burstRadius: 190, damageScale: 1.2 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  sun_throne_broadside: {
    id: 'sun_throne_broadside', name: 'Sun Throne: Outrider Broadside', noDrop: true,
    description: 'Fire an 8-bolt ring of blazing siege-bolts from the howdah’s gunwales.',
    tags: ['attack', 'projectile', 'caparison', 'fire', 'physical', 'ultimate'], color: '#f4b04c',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { fire: [28, 42], physical: [24, 36] },
    delivery: {
      type: 'projectile', speed: 620, radius: 8, range: 340, count: 8, spreadDeg: 360, ring: {},
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'hoof_trampled', chance: 0.8 },
      { type: 'status', status: 'burn', chance: 0.65 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 10. THUNDERING HUSSAR CHARGE — Caparison Sovereign II (STR / PRO)
  // =========================================================================

  thundering_hussar_charge: {
    tree: ULTIMATE_TREES.thundering_hussar_charge,
    id: 'thundering_hussar_charge', name: 'Thundering Hussar Charge',
    description: 'Couch a storm-pennoned cavalry lance and thunder 440 units down a 56-wide phasing'
      + ' corridor (driving your Caparison steed without dismounting when mounted), sowing crackling'
      + ' lightning-trampled ground behind your hooves, spurring nearby steeds, granting Winged'
      + ' Hussar for 8 seconds (+30% Saddle Stride, +25% attack speed, and +24% Trample Force), and'
      + ' finishing with a Grand Pennon Crash.',
    tags: ['attack', 'melee', 'movement', 'physical', 'lightning', 'caparison', 'buff', 'ultimate'], color: '#f0cf78',
    manaCost: 44, cooldown: 55, useTime: 0.3,
    baseDamage: { physical: [48, 72], lightning: [32, 48] },
    delivery: {
      type: 'dash', distance: 440, speed: 820, width: 56, corridorScale: 1.15, phase: true,
      trailZone: { radius: 44, duration: 4.5, tickInterval: 0.45, damageScale: 0.35 },
    },
    caparison: { kind: 'charge', impulseScale: 2.2 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'hoof_trampled', chance: 1 },
      { type: 'status', status: 'bleed', chance: 0.65, magnitude: 0.45 },
      { type: 'status', status: 'shock', chance: 0.7 },
      { type: 'caparisonCommand', mode: 'spur', range: 300, burstRadius: 180, damageScale: 1.1 },
      {
        type: 'buff', id: 'thc_winged_hussar', duration: 8,
        mods: [
          mod('saddleStride', 'increased', 0.3),
          mod('attackSpeed', 'increased', 0.25),
          mod('trampleForce', 'increased', 0.24),
        ],
      },
    ],
    followUp: { skillId: 'hussar_banner_crash', delay: 0.08 },
    ultimate: { sub: 'wings of brass, hooves of thunder' },
    requirements: { strength: 20, prowess: 18 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 360, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  hussar_banner_crash: {
    id: 'hussar_banner_crash', name: 'Hussar: Grand Pennon Crash', noDrop: true,
    description: 'Plant the storm-pennon at the charge’s terminus in a 185-radius thunderclap that stuns and tramples foes.',
    tags: ['attack', 'melee', 'caparison', 'physical', 'lightning', 'aoe', 'ultimate'], color: '#f8dc8c',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [44, 68], lightning: [30, 46] },
    delivery: { type: 'nova', radius: 185 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'stun', chance: 0.65 },
      { type: 'status', status: 'hoof_trampled', chance: 1 },
      { type: 'knockback', strength: 85 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  hussar_stampede_slam: {
    id: 'hussar_stampede_slam', name: 'Hussar: Cantle-Vault Aftershock', noDrop: true,
    description: 'Shatter a 210-radius arena of hoof-churned lightning earth for 5 seconds at the vault landing.',
    tags: ['attack', 'caparison', 'physical', 'lightning', 'aoe', 'duration', 'ultimate'], color: '#e8c468',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [34, 52], lightning: [26, 40] },
    delivery: {
      type: 'ground', radius: 210, castRange: 9999, lingerDuration: 5, tickInterval: 0.5,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'hoof_trampled', chance: 0.85 },
      { type: 'status', status: 'shock', chance: 0.65 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 11. TEMPEST OF THE LIVING SKY — Conjury Sovereign (INT / WIL)
  // =========================================================================

  tempest_of_the_living_sky: {
    tree: ULTIMATE_TREES.tempest_of_the_living_sky,
    id: 'tempest_of_the_living_sky', name: 'Tempest of the Living Sky',
    description: 'Unfurl a 225-radius supercell burst of lightning and rime while conjuring a'
      + ' heeling 225-radius Living Sky cloud at your knees for 11 seconds that paves chasms,'
      + ' grants Windlane, Stormlaced, and Silverlined to allies inside, and afflicts enemies with'
      + ' Smothered and Winded. Grants Skyweaver Grace (+24% cast speed, +22% movement speed, and'
      + ' 24% more lightning and cold damage) and calls down a 14-bolt Levinstorm.',
    tags: ['spell', 'lightning', 'cold', 'aoe', 'duration', 'buff', 'ultimate'], color: '#7ee2ff',
    manaCost: 52, cooldown: 65, useTime: 0.45,
    baseDamage: { lightning: [38, 58], cold: [28, 44] },
    delivery: { type: 'nova', radius: 225 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'shock', chance: 0.8 },
      { type: 'status', status: 'winded', chance: 0.85 },
      {
        type: 'conjure', radius: 225, duration: 11, follow: true,
        grants: [
          { status: 'windlane', side: 'allies' },
          { status: 'stormlaced', side: 'allies' },
          { status: 'silverlined', side: 'allies' },
          { status: 'smothered', side: 'enemies' },
          { status: 'winded', side: 'enemies' },
        ],
      },
      {
        type: 'buff', id: 'tls_skyweaver_grace', duration: 11,
        mods: [
          mod('castSpeed', 'increased', 0.24),
          mod('moveSpeed', 'increased', 0.22),
          mod('damage', 'more', 0.24, ['lightning']),
          mod('damage', 'more', 0.24, ['cold']),
        ],
      },
    ],
    followUp: { skillId: 'living_sky_levinstorm', delay: 0.2 },
    ultimate: { sub: 'walk on thunder, breathe the gale' },
    requirements: { intelligence: 20, willpower: 18 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 220, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  living_sky_levinstorm: {
    id: 'living_sky_levinstorm', name: 'Living Sky: Supercell Levinstorm', noDrop: true,
    description: 'Call down 14 bolts of supercell lightning and sleet across nearby enemies.',
    tags: ['spell', 'lightning', 'cold', 'storm', 'aoe', 'ultimate'], color: '#94ecff',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { lightning: [30, 46], cold: [22, 34] },
    delivery: {
      type: 'storm', count: 14, interval: 0.08, areaRadius: 235, hitRadius: 56,
      castRange: 9999, atEnemies: true, cycleEnemies: true,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'shock', chance: 0.75 },
      { type: 'status', status: 'chill', chance: 0.75 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  living_sky_silver_rain: {
    id: 'living_sky_silver_rain', name: 'Living Sky: Silverlined Cloudburst', noDrop: true,
    description: 'Shower nearby allies in silver rain, restoring 30% of maximum life, cleansing 3 afflictions, and granting an absorb ward.',
    tags: ['spell', 'heal', 'aoe', 'ultimate'], color: '#c4f6ff',
    manaCost: 0, cooldown: 0, useTime: 0,
    delivery: { type: 'nova', radius: 280, affects: 'allies' },
    effects: [
      { type: 'heal', pctMax: 0.3 },
      { type: 'absorb', amount: 260, duration: 9 },
      { type: 'cleanse', count: 3 },
    ],
    leveling: { perLevel: [mod('healPower', 'increased', 0.1)] },
  },

  // =========================================================================
  // 12. CALDERA OF THE GREAT GEYSER — Scald / Steam Sovereign (INT / FOR)
  // =========================================================================

  caldera_of_the_great_geyser: {
    tree: ULTIMATE_TREES.caldera_of_the_great_geyser,
    id: 'caldera_of_the_great_geyser', name: 'Caldera of the Great Geyser',
    description: 'Crack open a 230-radius hydrothermal caldera for 10 seconds that drenches enemies'
      + ' in heavy Scald, immediately ruptures 75% of banked Scald at 2.1× damage, plants a'
      + ' sight-occluding 235-radius Steam Bank for 11 seconds, shelters allies inside with +35%'
      + ' evasion and 14% less damage taken while stripping enemy fire resistance, and grants'
      + ' Thermal Mantle (+28% DoT Rupture, +24% status magnitude, and +20% cast speed). Follows'
      + ' with 12 erupting Geyser Spouts.',
    tags: ['spell', 'fire', 'aoe', 'duration', 'buff', 'ultimate'], color: '#78e6dc',
    manaCost: 50, cooldown: 62, useTime: 0.45,
    baseDamage: { fire: [54, 82] },
    delivery: {
      type: 'ground', radius: 230, castRange: 380, lingerDuration: 10, tickInterval: 0.5,
      domain: {
        allyMods: [mod('evasion', 'increased', 0.35), mod('damageTaken', 'more', -0.14)],
        enemyMods: [mod('fireRes', 'flat', -0.18), mod('accuracy', 'more', -0.2)],
        stackGroup: 'caldera_of_the_great_geyser',
      },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'scalded', chance: 1, magnitude: 0.65 },
      { type: 'rupture', status: 'scalded', fraction: 0.75, mul: 2.1 },
      { type: 'vent', bank: 'steam', radius: 235, duration: 11 },
      {
        type: 'buff', id: 'cgg_thermal_mantle', duration: 10,
        mods: [
          mod('dotRupture', 'flat', 0.28),
          mod('statusMagnitude', 'increased', 0.24),
          mod('castSpeed', 'increased', 0.2),
        ],
      },
    ],
    followUp: { skillId: 'caldera_geyser_spouts', delay: 0.22 },
    ultimate: { sub: 'the basin boils over on command' },
    requirements: { intelligence: 20, fortitude: 16 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 320, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  caldera_geyser_spouts: {
    id: 'caldera_geyser_spouts', name: 'Caldera: Great Geyser Spouts', noDrop: true,
    description: 'Erupt 12 pressurized hydrothermal columns under nearby enemies, scalding and launching them upward.',
    tags: ['spell', 'fire', 'storm', 'aoe', 'ultimate'], color: '#92f2e8',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { fire: [34, 52] },
    delivery: {
      type: 'storm', count: 12, interval: 0.09, areaRadius: 225, hitRadius: 58,
      castRange: 9999, atEnemies: true, cycleEnemies: true,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'scalded', chance: 1, magnitude: 0.55 },
      { type: 'knockback', strength: 55 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 13. EARTHSHAKER SKY-SUPLEX — Grapple & Throw Sovereign (STR / FOR)
  // =========================================================================

  earthshaker_sky_suplex: {
    tree: ULTIMATE_TREES.earthshaker_sky_suplex,
    id: 'earthshaker_sky_suplex', name: 'Earthshaker Sky-Suplex',
    description: 'Cleave forward with +250% Grip Power and +45% Shove Authority to hoist a struck'
      + ' enemy overhead in a Titan Carry hold while wrapping yourself in a 240-point absorb'
      + ' shield and Titan Thew (+35% impact damage, +25% attack speed, and 18% less damage taken'
      + ' for 8 seconds). Moments later, Meteor-Slam hurls any seized quarry at 540 impulse for'
      + ' 2.5× send-off damage while detonating a 245-radius tectonic crater around you.',
    tags: ['attack', 'melee', 'grab', 'throw', 'physical', 'aoe', 'buff', 'ultimate'], color: '#e8964c',
    manaCost: 44, cooldown: 55, useTime: 0.32,
    baseDamage: { physical: [68, 102] },
    innateMods: [
      mod('gripPower', 'flat', 2.5),
      mod('shoveAuthority', 'flat', 0.45),
    ],
    poiseReap: { mult: 2.0 },
    delivery: { type: 'melee', range: 66, arcDeg: 100 },
    effects: [
      { type: 'damage' },
      { type: 'grabSeize', grab: { verb: 'carry', holdSec: [3.5, 4.5], breakMult: 0.65 } },
      { type: 'status', status: 'sundered', chance: 1 },
      { type: 'absorb', amount: 240, duration: 7 },
      {
        type: 'buff', id: 'ess_titan_thew', duration: 8,
        mods: [
          mod('impactDamage', 'flat', 0.35),
          mod('attackSpeed', 'increased', 0.25),
          mod('damageTaken', 'more', -0.18),
        ],
      },
    ],
    followUp: { skillId: 'earthshaker_meteor_slam', delay: 0.3 },
    ultimate: { sub: 'pick up the mountain and put it down wrong' },
    requirements: { strength: 24, fortitude: 16 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 72, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  earthshaker_meteor_slam: {
    id: 'earthshaker_meteor_slam', name: 'Earthshaker: Meteor-Slam Crater', noDrop: true,
    description: 'Hurl your held quarry along your aim at 540 impulse for 2.5× send-off damage while shattering a 245-radius tectonic crater.',
    tags: ['attack', 'melee', 'throw', 'physical', 'aoe', 'ultimate'], color: '#f2a85c',
    manaCost: 0, cooldown: 0, useTime: 0,
    gate: { holding: true },
    baseDamage: { physical: [76, 114] },
    poiseReap: { mult: 2.2 },
    delivery: { type: 'nova', radius: 245 },
    effects: [
      { type: 'grabThrow', impulse: 540, damageMult: 2.5 },
      { type: 'damage' },
      { type: 'status', status: 'stun', chance: 0.75 },
      { type: 'status', status: 'sundered', chance: 1 },
      { type: 'knockback', strength: 75 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  earthshaker_fault_fissure: {
    id: 'earthshaker_fault_fissure', name: 'Earthshaker: Bowling Fault-Line', noDrop: true,
    description: 'Rip a 280-unit branching tectonic fissure down the throw lane that snaps shut a moment later.',
    tags: ['attack', 'physical', 'aoe', 'duration', 'ultimate'], color: '#e28844',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [48, 72] },
    delivery: {
      type: 'ground', radius: 62, castRange: 9999, lingerDuration: 4, tickInterval: 0.5,
      fissure: { length: 280, speed: 680, branches: 2, close: { delay: 0.65, damageScale: 0.85 } },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'sundered', chance: 0.85 },
      { type: 'status', status: 'stun', chance: 0.5 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 14. APOTHEOSIS OF THE STOLEN CROWN — Mimicry / Usurper Sovereign (CHA / INT)
  // =========================================================================

  apotheosis_of_the_stolen_crown: {
    tree: ULTIMATE_TREES.apotheosis_of_the_stolen_crown,
    id: 'apotheosis_of_the_stolen_crown', name: 'Apotheosis of the Stolen Crown',
    description: 'Unleash a 245-radius prismatic usurpation blast amplified by +14% more damage per'
      + ' point of nearby Crowd Power (bosses count ×6), rewinding all other skill cooldowns by'
      + ' 4 seconds plus 25% of remaining time, granting a 240-point absorb shield, and crowning'
      + ' yourself with Witness of Crowns for 12 seconds (+2 Mimic Witness range, +3 Mimic Bank'
      + ' slots, 26% more damage, and +24% attack and cast speed). Follows with a 12-shard'
      + ' Regicide Crown-Rain.',
    tags: ['spell', 'chaos', 'lightning', 'fire', 'cold', 'aoe', 'buff', 'ultimate'], color: '#e8a8ff',
    manaCost: 52, cooldown: 65, useTime: 0.45,
    baseDamage: { chaos: [26, 40], lightning: [18, 28], fire: [18, 28], cold: [18, 28] },
    empower: { radius: 300, dmgPerPower: 0.14 },
    delivery: { type: 'nova', radius: 245 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'exposed', chance: 0.85 },
      { type: 'status', status: 'weaken', chance: 0.85 },
      { type: 'reduceCooldowns', seconds: 4, fraction: 0.25 },
      { type: 'absorb', amount: 240, duration: 9 },
      {
        type: 'buff', id: 'asc_witness_of_crowns', duration: 12,
        mods: [
          mod('mimicWitness', 'flat', 2),
          mod('mimicBank', 'flat', 3),
          mod('damage', 'more', 0.26),
          mod('castSpeed', 'increased', 0.24),
          mod('attackSpeed', 'increased', 0.24),
        ],
      },
    ],
    followUp: { skillId: 'stolen_crown_shard_rain', delay: 0.22 },
    ultimate: { sub: 'every art they know belongs to you' },
    requirements: { charisma: 22, intelligence: 16 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 235, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  stolen_crown_shard_rain: {
    id: 'stolen_crown_shard_rain', name: 'Stolen Crown: Regicide Shard-Rain', noDrop: true,
    description: 'Rain 12 prismatic crown-shards of chaos, fire, cold, and lightning onto nearby enemies.',
    tags: ['spell', 'chaos', 'lightning', 'fire', 'cold', 'storm', 'aoe', 'ultimate'], color: '#f0bcff',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { chaos: [18, 28], lightning: [14, 22], fire: [14, 22], cold: [14, 22] },
    delivery: {
      type: 'storm', count: 12, interval: 0.08, areaRadius: 235, hitRadius: 56,
      castRange: 9999, atEnemies: true, cycleEnemies: true,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'exposed', chance: 0.75 },
      { type: 'status', status: 'shock', chance: 0.6 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  stolen_crown_mirror_doubles: {
    id: 'stolen_crown_mirror_doubles', name: 'Stolen Crown: Mirror-Court Doubles', noDrop: true,
    description: 'Raise 3 phantom Mimic Doubles for 9 seconds that replay your offensive arts at 52% Mirage Damage.',
    tags: ['spell', 'construct', 'ultimate'], color: '#dcb4ff',
    manaCost: 0, cooldown: 0, useTime: 0,
    delivery: {
      type: 'construct', kind: 'echo', range: 460, duration: 9, maxActive: 99, placeRange: 0,
      echo: { mode: 'mimic', count: 3, duration: 9, interval: 0.65, damageFactor: 0.52 },
    },
    effects: [],
    leveling: { perLevel: [mod('mirageDamage', 'increased', 0.08)] },
  },
};

// ---------------------------------------------------------------------------
// PASS 5 SOVEREIGN VESSELS, APEX SUMMONS & CAPARISON STEEDS
// ---------------------------------------------------------------------------

export const ULTIMATE_PASS5_FORMS: Record<string, MonsterDef> = {
  ult_charnel_dreadknight: {
    id: 'ult_charnel_dreadknight', name: 'Charnel Dreadknight',
    color: '#8ad488', shape: 'square', radius: 16, material: 'bone',
    look: 'ult_charnel_dreadknight', adorn: 'horns',
    base: {
      life: 290, moveSpeed: 162, accuracy: 150, armor: 55,
      mana: 140, manaRegen: 10,
    },
    mods: [
      mod('damage', 'increased', 0.35),
      mod('chaosRes', 'flat', 0.45),
    ],
    skills: ['cleave', 'ground_slam'],
    xp: 0,
    faction: 'undead',
    tags: ['undead'],
    noBestiary: true, noNemesis: true,
  },

  ult_reborn_wraith: {
    id: 'ult_reborn_wraith', name: 'Reborn Choir-Wraith',
    color: '#b488f8', shape: 'diamond', radius: 15, material: 'ethereal',
    look: 'ult_reborn_wraith',
    base: {
      life: 240, moveSpeed: 182, accuracy: 155, armor: 22,
      energyShield: 90, mana: 180, manaRegen: 14,
    },
    mods: [
      mod('damage', 'increased', 0.36),
      mod('attackSpeed', 'increased', 0.22),
      mod('castSpeed', 'increased', 0.22),
    ],
    skills: ['cleave', 'chain_lightning'],
    xp: 0,
    levitates: true,
    faction: 'undead',
    tags: ['undead'],
    noBestiary: true, noNemesis: true,
  },

  ult_twilight_archon: {
    id: 'ult_twilight_archon', name: 'Twilight Void-Archon',
    color: '#8894ff', shape: 'diamond', radius: 22, material: 'ethereal',
    look: 'ult_twilight_archon', adorn: 'wings',
    base: {
      life: 390, moveSpeed: 160, accuracy: 165, armor: 38,
      energyShield: 160, mana: 280, manaRegen: 18,
    },
    mods: [
      mod('damage', 'increased', 0.42),
      mod('castSpeed', 'increased', 0.28),
      mod('damageTaken', 'more', -0.16),
    ],
    skills: ['seraph_lance', 'chain_lightning', 'meteor_storm'],
    brain: { type: 'caster' },
    xp: 0,
    levitates: true,
    noBestiary: true, noNemesis: true,
  },

  ult_primeval_alpha: {
    id: 'ult_primeval_alpha', name: 'Primeval Alpha',
    color: '#d89a52', shape: 'triangle', radius: 17, material: 'fur',
    breathes: false,
    look: 'ult_primeval_alpha',
    base: {
      life: 320, moveSpeed: 205, accuracy: 160, armor: 42,
      mana: 150, manaRegen: 12,
    },
    mods: [
      mod('damage', 'increased', 0.38),
      mod('attackSpeed', 'increased', 0.26),
    ],
    skills: ['cleave', 'crushing_leap'],
    xp: 0,
    tags: ['beast'],
    noBestiary: true, noNemesis: true,
  },

  ult_mammoth_matriarch: {
    id: 'ult_mammoth_matriarch', name: 'Mammoth Herd-Matriarch',
    color: '#c8a878', shape: 'octagon', radius: 24, material: 'fur',
    breathes: false,
    look: 'ult_mammoth_matriarch', adorn: 'horns',
    base: {
      life: 520, moveSpeed: 158, accuracy: 155, armor: 85,
      mana: 160, manaRegen: 12,
    },
    mods: [
      mod('damage', 'increased', 0.36),
      mod('damageTaken', 'more', -0.22),
    ],
    skills: ['cleave', 'ground_slam', 'crushing_leap'],
    brain: { type: 'juggernaut' },
    xp: 0,
    tags: ['beast'],
    noBestiary: true, noNemesis: true,
  },

  ult_royal_broodqueen: {
    id: 'ult_royal_broodqueen', name: 'Royal Broodqueen',
    color: '#b6da4c', shape: 'hexagon', radius: 19, material: 'chitin',
    breathes: false,
    look: 'ult_royal_broodqueen',
    base: {
      life: 340, moveSpeed: 158, accuracy: 155, armor: 48,
      mana: 200, manaRegen: 14,
    },
    mods: [
      mod('damage', 'increased', 0.36),
      mod('chaosRes', 'flat', 0.45),
    ],
    skills: ['cleave', 'poison_nova'],
    xp: 0,
    noBestiary: true, noNemesis: true,
  },

  ult_ashen_seraph: {
    id: 'ult_ashen_seraph', name: 'the Ashen Seraph',
    color: '#ffd078', shape: 'star', radius: 19, material: 'ethereal',
    look: 'ult_ashen_seraph', adorn: 'wings',
    base: {
      life: 480, moveSpeed: 180, accuracy: 165, armor: 40,
      energyShield: 160, mana: 240, manaRegen: 16,
    },
    mods: [
      mod('damage', 'increased', 0.42),
      mod('castSpeed', 'increased', 0.28),
      mod('damageTaken', 'more', -0.18),
    ],
    skills: ['seraph_lance', 'pillar_of_flame', 'chain_lightning'],
    xp: 0,
    levitates: true,
    noBestiary: true, noNemesis: true,
  },

  ult_whiteflame_seraph: {
    id: 'ult_whiteflame_seraph', name: 'the Whiteflame Seraph',
    color: '#fff0a8', shape: 'star', radius: 20, material: 'ethereal',
    look: 'ult_whiteflame_seraph', adorn: 'wings',
    base: {
      life: 460, moveSpeed: 186, accuracy: 175, armor: 38,
      energyShield: 180, mana: 260, manaRegen: 18,
    },
    mods: [
      mod('damage', 'increased', 0.54),
      mod('castSpeed', 'increased', 0.34),
      mod('critChance', 'flat', 0.08),
      mod('damageTaken', 'more', -0.16),
    ],
    skills: ['seraph_lance', 'meteor_storm', 'pillar_of_flame'],
    xp: 0,
    levitates: true,
    noBestiary: true, noNemesis: true,
  },

  ult_chitin_queen: {
    id: 'ult_chitin_queen', name: 'the Chitin Queen',
    color: '#96d852', shape: 'hexagon', radius: 21, material: 'chitin',
    breathes: false,
    look: 'ult_chitin_queen', adorn: 'horns',
    plies: { count: 6 },
    base: {
      life: 560, moveSpeed: 168, accuracy: 160, armor: 72,
      energyShield: 80, mana: 220, manaRegen: 14,
    },
    mods: [
      mod('damage', 'increased', 0.42),
      mod('attackSpeed', 'increased', 0.24),
      mod('castSpeed', 'increased', 0.24),
      mod('damageTaken', 'more', -0.22),
    ],
    skills: ['cleave', 'poison_nova', 'crushing_leap'],
    xp: 0,
    noBestiary: true, noNemesis: true,
  },

  ult_ironshell_goliath: {
    id: 'ult_ironshell_goliath', name: 'the Ironshell Goliath',
    color: '#b8d868', shape: 'octagon', radius: 23, material: 'chitin',
    breathes: false,
    look: 'ult_ironshell_goliath', adorn: 'horns',
    plies: { count: 8 },
    base: {
      life: 640, moveSpeed: 162, accuracy: 165, armor: 105,
      energyShield: 80, mana: 200, manaRegen: 14,
    },
    mods: [
      mod('damage', 'increased', 0.48),
      mod('poiseDamage', 'increased', 0.45),
      mod('damageTaken', 'more', -0.28),
    ],
    skills: ['cleave', 'sunder_maul', 'earthquake', 'crushing_leap'],
    xp: 0,
    noBestiary: true, noNemesis: true,
  },

  ult_astral_behemoth: {
    id: 'ult_astral_behemoth', name: 'the Astral Behemoth',
    color: '#86d2ff', shape: 'octagon', radius: 23, material: 'stone',
    look: 'ult_astral_behemoth', adorn: 'horns',
    base: {
      life: 620, moveSpeed: 168, accuracy: 168, armor: 88,
      energyShield: 120, mana: 220, manaRegen: 14,
    },
    mods: [
      mod('damage', 'increased', 0.46),
      mod('attackSpeed', 'increased', 0.26),
      mod('damageTaken', 'more', -0.24),
    ],
    skills: ['glacial_cleave', 'earthquake', 'crushing_leap'],
    xp: 0,
    noBestiary: true, noNemesis: true,
  },

  ult_sun_throne_howdah: {
    id: 'ult_sun_throne_howdah', name: 'Sun-Throne Howdah',
    color: '#f2b858', shape: 'octagon', radius: 22, material: 'metal',
    look: 'ult_sun_throne_howdah',
    breathes: false,
    turnSpeed: 4.8,
    base: {
      life: 520, moveSpeed: 168, armor: 95, accuracy: 145, poise: 110, weight: 1.8,
      mana: 80, manaRegen: 8,
    },
    mods: [
      mod('fireRes', 'flat', 0.5),
      mod('damageTaken', 'more', -0.18),
    ],
    skills: [],
    xp: 0,
    noBestiary: true, noNemesis: true,
    rampage: true,
    mountSlot: {
      kinds: ['player', 'caparison_arbalist'],
      seats: [
        { dx: -0.08, lift: 1.08 },
        { dx: -0.40, dy: -0.22, lift: 0.94 },
        { dx: -0.40, dy: 0.22, lift: 0.94 },
      ],
    },
    brain: { type: 'juggernaut' },
  },

  ult_stormwing_destrier: {
    id: 'ult_stormwing_destrier', name: 'Stormwing Destrier',
    color: '#8ce4ff', shape: 'circle', radius: 18, material: 'metal',
    look: 'ult_stormwing_destrier', adorn: 'wings',
    breathes: false,
    turnSpeed: 6.4,
    base: {
      life: 410, moveSpeed: 232, armor: 65, accuracy: 155, poise: 85, weight: 1.4,
      mana: 80, manaRegen: 8,
    },
    mods: [
      mod('lightningRes', 'flat', 0.5),
      mod('damageTaken', 'more', -0.14),
    ],
    skills: [],
    xp: 0,
    levitates: true,
    noBestiary: true, noNemesis: true,
    mountSlot: {
      kinds: ['player', 'caparison_arbalist'],
      seats: [
        { dx: -0.14, lift: 0.98 },
        { dx: -0.44, dy: -0.18, lift: 0.88 },
        { dx: -0.44, dy: 0.18, lift: 0.88 },
      ],
    },
    brain: { type: 'flanker' },
  },
};
