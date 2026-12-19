// ---------------------------------------------------------------------------
// ULTIMATE ARTS — PASS 4: Elemental, Arcane, Chrono & Devoted Houses
//
// 12 marked Ultimate Arts + 16 companion payloads across the Intelligence and
// Willpower houses, each paired with a 15-node binary Awakening mutator tree
// in ultimateTreesPass4.ts:
//
//   1. trinity_maelstrom             — Magician (Tri-Elemental Rotation + Remnant Shedding)
//   2. cataclysm_prism_ray           — Sorcerer (Channeled Sweeping Ray + Mana-Ward Conduit)
//   3. coronal_prominence            — Pyromancer (Charge-Up Solar Beam + Flame Pillars)
//   4. glacial_sarcophagus           — Cryomancer (8-Obelisk Freeze Ring + Breakable Shatter)
//   5. lexicon_of_the_first_word     — Runeweaver (Rune-Weaving Scriptorium + Starfall)
//   6. cathedral_of_still_hours      — Chronomancer (Team-Exempt Time-Stop + Torpor Dome + Rewind)
//   7. apotheosis_of_dawn            — Cleric (Hallowed Basilica + Mass Mend/Cleanse + Judgment)
//   8. hundred_palm_nirvana          — Ascetic (Brim-Gathered Open-Palm Flurry + Poise Conduit)
//   9. carillon_of_shattered_spheres — Resonator (Tri-Attuning Bell-Shrine + Struck Peals)
//  10. panacea_and_pestilence        — Apothecary (Restore Stream + Blight Mire + Poison Shatter)
//  11. abyssal_anathema              — Hex-Hierophant (Multi-Curse Hex-Court + Curse Rupture + Fuse)
//  12. astral_conjunction            — Star-Caller (Overflow Gauge Meteor Alignment + Remnants)
// ---------------------------------------------------------------------------

import { mod } from '../engine/stats';
import type { SkillDef } from '../engine/skills';
import { ULTIMATE_TREES } from './ultimateTrees';

export const ULTIMATE_PASS4_SKILLS: Record<string, SkillDef> = {

  // =========================================================================
  // 1. TRINITY MAELSTROM — Magician (INT / WIL)
  // =========================================================================

  trinity_maelstrom: {
    tree: ULTIMATE_TREES.trinity_maelstrom,
    id: 'trinity_maelstrom', name: 'Trinity Maelstrom',
    description: 'Erupt in a tri-elemental maelstrom of fire, cold, and lightning across a'
      + ' 196-unit radius, shedding 3 collectible Elemental Remnants around you and granting'
      + ' Archmage Confluence for 8 seconds (22% more spell damage, 25% increased cast speed,'
      + ' and +8 mana regenerated per second). Follows through in rapid sequence with a'
      + ' freezing Hoarfrost Ring, a 5-jump Arc-Chain Tempest, and a crashing Solar Meteor.',
    tags: ['spell', 'fire', 'cold', 'lightning', 'aoe', 'buff', 'ultimate'], color: '#a892ff',
    manaCost: 52, cooldown: 65, useTime: 0.45,
    baseDamage: { fire: [22, 34], cold: [22, 34], lightning: [22, 34] },
    delivery: { type: 'nova', radius: 196 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'burn', chance: 0.5 },
      { type: 'status', status: 'chill', chance: 0.5 },
      { type: 'status', status: 'shock', chance: 0.5 },
      { type: 'shedRemnants', elements: ['fire', 'cold', 'lightning'], count: 3 },
      {
        type: 'buff', id: 'tm_archmage_confluence', duration: 8,
        mods: [
          mod('damage', 'more', 0.22, ['spell']),
          mod('castSpeed', 'increased', 0.25),
          mod('manaRegen', 'flat', 8),
        ],
      },
    ],
    followUps: [
      { skillId: 'trinity_frost_ring', delay: 0.25 },
      { skillId: 'trinity_arc_chain', delay: 0.5 },
      { skillId: 'trinity_solar_meteor', delay: 0.75 },
    ],
    ultimate: { sub: 'three crowns, one storm' },
    requirements: { intelligence: 22, willpower: 14 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 188, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  trinity_frost_ring: {
    id: 'trinity_frost_ring', name: 'Trinity: Hoarfrost Ring', noDrop: true,
    description: 'Sweep an outer ring of rime outward to freeze and chill enemies caught in the maelstrom.',
    tags: ['spell', 'cold', 'aoe', 'ultimate'], color: '#8ad8ff',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { cold: [30, 46] },
    delivery: { type: 'nova', radius: 192, edgeOnly: 0.36 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'frozen', chance: 0.65 },
      { type: 'status', status: 'chill', chance: 1 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  trinity_arc_chain: {
    id: 'trinity_arc_chain', name: 'Trinity: Arc-Chain Tempest', noDrop: true,
    description: 'Loose 3 homing fulmination bolts that chain up to 5 times between enemies.',
    tags: ['spell', 'projectile', 'lightning', 'ultimate'], color: '#ffe46a',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { lightning: [26, 46] },
    innateMods: [mod('chainCount', 'flat', 5)],
    delivery: {
      type: 'projectile', shape: 'line', speed: 1250, radius: 9, range: 520,
      count: 3, spreadDeg: 28, trajectory: { homing: 4.2 },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'shock', chance: 0.85 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  trinity_solar_meteor: {
    id: 'trinity_solar_meteor', name: 'Trinity: Solar Meteor', noDrop: true,
    description: 'Bring down a molten solar meteor on the target point, igniting and knocking back enemies.',
    tags: ['spell', 'fire', 'aoe', 'ultimate'], color: '#ff8e4a',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { fire: [48, 74] },
    delivery: { type: 'ground', radius: 122, castRange: 520, occlusion: 'free', delay: 0.35 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'burn', chance: 0.85 },
      { type: 'knockback', strength: 60 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 2. CATACLYSM PRISM RAY — Sorcerer (INT / WIS)
  // =========================================================================

  cataclysm_prism_ray: {
    tree: ULTIMATE_TREES.cataclysm_prism_ray,
    id: 'cataclysm_prism_ray', name: 'Cataclysm Prism Ray',
    description: 'Channel a sweeping 440-reach prismatic beam of fire, lightning, and chaos for'
      + ' up to 4.2 seconds that ramps up to +150% more damage the longer you hold it while a'
      + ' live Mana-to-Ward Conduit pumps 4% of max mana per second into protective Ward at a'
      + ' 3:1 ratio. Releasing after at least 0.35 seconds unleashes a concentrated prism burst.',
    tags: ['spell', 'fire', 'lightning', 'chaos', 'aoe', 'channel', 'ultimate'], color: '#f082ff',
    castMode: 'channel',
    manaCost: 11, cooldown: 65, useTime: 0,
    baseDamage: { fire: [14, 22], lightning: [14, 22], chaos: [14, 22] },
    delivery: { type: 'cone', range: 440, arcDeg: 10, beamFx: true },
    channel: {
      interval: 0.16, windup: 0.12, move: 'immobile',
      turnRate: 1.65, trackAim: true, maxHold: 4.2, cooldownOnEnd: true, aiHold: 2.2,
      ramp: { per: 0.36, max: 1.5 },
      release: {
        dmgRamp: { per: 0.45, max: 2.2 },
        aoeRamp: { per: 0.12, max: 1.4 },
        minHold: 0.35,
      },
    },
    conduits: [{ from: 'mana', to: 'ward', drainPct: 0.04, ratio: 3.0, floor: 0.2 }],
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'burn', chance: 0.35 },
      { type: 'status', status: 'shock', chance: 0.35 },
      { type: 'status', status: 'exposed', chance: 0.3 },
    ],
    ultimate: { sub: 'every color, one incision', holdSec: 0 },
    requirements: { intelligence: 22, wisdom: 14 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 390, weight: 4, keepDistance: 240 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 3. CORONAL PROMINENCE — Pyromancer (INT / FIN)
  // =========================================================================

  coronal_prominence: {
    tree: ULTIMATE_TREES.coronal_prominence,
    id: 'coronal_prominence', name: 'Coronal Prominence',
    description: 'Hold up to 1.5 seconds to gather solar fusion, tapering a wide flare-wash into'
      + ' a 400-reach coronal lance scaling from 65% to 280% fire damage and up to 155% reach'
      + ' on release. Unleashing the prominence triggers a 10-pillar Coronal Pillar Cascade'
      + ' across the scorched horizon.',
    tags: ['spell', 'fire', 'aoe', 'ultimate'], color: '#ffb042',
    castMode: 'charge',
    chargeUp: { maxTime: 1.5, minScale: 0.65, maxScale: 2.8, aoeScaleMax: 1.55, arcTaper: 4.5 },
    manaCost: 50, cooldown: 60, useTime: 0,
    baseDamage: { fire: [46, 72] },
    delivery: { type: 'cone', range: 400, arcDeg: 8, beamFx: true },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'burn', chance: 0.9 },
      { type: 'status', status: 'sear', chance: 0.6 },
    ],
    followUp: { skillId: 'coronal_pillar_cascade', delay: 0.28, scaleWithUse: true },
    ultimate: { sub: 'hold the sun until it breaks', holdSec: 0 },
    requirements: { intelligence: 22, finesse: 12 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 365, weight: 4, keepDistance: 230 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  coronal_pillar_cascade: {
    id: 'coronal_pillar_cascade', name: 'Coronal: Pillar Cascade', noDrop: true,
    description: 'Erupt 10 solar flame-pillars across enemies in the scorched zone.',
    tags: ['spell', 'fire', 'aoe', 'storm', 'ultimate'], color: '#ff9438',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { fire: [28, 44] },
    delivery: {
      type: 'storm', count: 10, interval: 0.08, areaRadius: 175, hitRadius: 50,
      castRange: 520, atEnemies: true, scatter: 18, occlusion: 'free',
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'burn', chance: 0.7 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  coronal_caldera_sea: {
    id: 'coronal_caldera_sea', name: 'Coronal: Caldera Sea', noDrop: true,
    description: 'Blanket the target zone in a 7-second molten solar caldera that burns and sears occupants.',
    tags: ['spell', 'fire', 'aoe', 'duration', 'ultimate'], color: '#ff7428',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { fire: [16, 26] },
    delivery: {
      type: 'ground', radius: 165, castRange: 520, occlusion: 'free',
      lingerDuration: 7, tickInterval: 0.45,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'burn', chance: 0.65 },
      { type: 'status', status: 'sear', chance: 0.45 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 4. GLACIAL SARCOPHAGUS — Cryomancer (INT / DEX)
  // =========================================================================

  glacial_sarcophagus: {
    tree: ULTIMATE_TREES.glacial_sarcophagus,
    id: 'glacial_sarcophagus', name: 'Glacial Sarcophagus',
    description: 'Raise an 8-obelisk ring of breakable permafrost pillars around the target'
      + ' point for 7 seconds that flash-bursts and pulses freezing gales while granting you a'
      + ' 260-point absorb shield and Permafrost Crown (+22% cold damage and +25% cast speed).'
      + ' Shattering your own obelisks detonates violent cold bursts, and an Absolute Shatter'
      + ' wave detonates Frozen and Chilled foes after 1.1 seconds.',
    tags: ['spell', 'cold', 'aoe', 'duration', 'totem', 'buff', 'ultimate'], color: '#7ad8f8',
    manaCost: 52, cooldown: 70, useTime: 0.5,
    baseDamage: { cold: [12, 18] },
    delivery: {
      type: 'construct', kind: 'barrier', look: 'device_glacial_sarcophagus',
      ring: { segments: 8, radius: 120 },
      range: 0, duration: 7, maxActive: 8, life: 85, placeRange: 340, clearway: true,
      breakable: { ownerMult: 2.5, affinityTags: ['cold', 'physical'], affinityMult: 2 },
      deathBurst: { radius: 102, damageScale: 1.35, damageType: 'cold' },
      fx: {
        burst: { radius: 138, damageScale: 1.15 },
        pulse: { interval: 0.85, radius: 138, damageScale: 0.45 },
      },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'frozen', chance: 0.55 },
      { type: 'status', status: 'chill', chance: 0.9 },
      { type: 'absorb', amount: 260, duration: 7 },
      {
        type: 'buff', id: 'gs_permafrost_crown', duration: 7,
        mods: [
          mod('damage', 'more', 0.22, ['cold']),
          mod('castSpeed', 'increased', 0.25),
        ],
      },
    ],
    followUp: { skillId: 'glacial_absolute_shatter', delay: 1.1 },
    ultimate: { sub: 'winter closes the lid' },
    requirements: { intelligence: 22, dexterity: 14 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 320, weight: 4, keepDistance: 220 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  glacial_absolute_shatter: {
    id: 'glacial_absolute_shatter', name: 'Glacial: Absolute Shatter', noDrop: true,
    description: 'Unleash a sub-zero shockwave that shatters Frozen and Chilled on enemies for 85% more cold damage.',
    tags: ['spell', 'cold', 'aoe', 'ultimate'], color: '#aef0ff',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { cold: [44, 68] },
    delivery: { type: 'nova', radius: 185 },
    shatterStatus: { statuses: ['frozen', 'chill'], mult: 1.85 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'exposed', chance: 0.7 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  glacial_lance_volley: {
    id: 'glacial_lance_volley', name: 'Glacial: Lance Ring', noDrop: true,
    description: 'Fire 12 piercing ice lances in a 360-degree ring, skewering foes and demolishing nearby permafrost obelisks.',
    tags: ['spell', 'projectile', 'cold', 'aoe', 'ultimate'], color: '#92e6ff',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { cold: [34, 52] },
    delivery: {
      type: 'projectile', shape: 'line', speed: 960, radius: 8, range: 280,
      ring: { phaseJitter: false }, count: 12, pierce: 6,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'chill', chance: 0.85 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 5. LEXICON OF THE FIRST WORD — Runeweaver (INT / WIL)
  // =========================================================================

  lexicon_of_the_first_word: {
    tree: ULTIMATE_TREES.lexicon_of_the_first_word,
    id: 'lexicon_of_the_first_word', name: 'Lexicon of the First Word',
    description: 'Inscribe a 185-radius Scriptorium Sigil for 9 seconds that pulses 4 times'
      + ' while instantly weaving 6 Runes (Ember, Rime, Arc ×2) into your runic bank and'
      + ' granting Living Manuscript (+3 maximum Rune capacity, 30% increased cast speed, and'
      + ' 25% more spell damage). Calls a 12-strike Tri-Runic Starfall across the sigil.',
    tags: ['spell', 'fire', 'cold', 'lightning', 'aoe', 'duration', 'pulse', 'buff', 'ultimate'],
    color: '#ffd87a',
    manaCost: 50, cooldown: 65, useTime: 0.45,
    baseDamage: { fire: [12, 18], cold: [12, 18], lightning: [12, 18] },
    delivery: {
      type: 'ground', radius: 185, castRange: 420, occlusion: 'free',
      lingerDuration: 9, tickInterval: 0.45,
      pulse: { delay: 0.9, count: 4, interval: 1.6, dmgMult: 0.9, radiusMult: 1.08 },
      domain: {
        stackGroup: 'lexicon_scriptorium_domain',
        allyMods: [mod('castSpeed', 'increased', 0.2), mod('damage', 'more', 0.16, ['spell'])],
      },
    },
    effects: [
      { type: 'damage' },
      { type: 'weaveRunes', runes: ['ember', 'rime', 'arc', 'ember', 'rime', 'arc'] },
      {
        type: 'buff', id: 'lfw_living_manuscript', duration: 9,
        mods: [
          mod('runeCap', 'flat', 3),
          mod('castSpeed', 'increased', 0.3),
          mod('damage', 'more', 0.25, ['spell']),
        ],
      },
    ],
    followUp: { skillId: 'lexicon_tri_starfall', delay: 0.35 },
    ultimate: { sub: 'written before the sky cooled' },
    requirements: { intelligence: 22, willpower: 12 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 380, weight: 4, keepDistance: 240 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  lexicon_tri_starfall: {
    id: 'lexicon_tri_starfall', name: 'Lexicon: Tri-Runic Starfall', noDrop: true,
    description: 'Rain 12 tri-elemental glyph-meteors across enemies inside the Scriptorium.',
    tags: ['spell', 'fire', 'cold', 'lightning', 'aoe', 'storm', 'ultimate'], color: '#ffe49a',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { fire: [14, 22], cold: [14, 22], lightning: [14, 22] },
    delivery: {
      type: 'storm', count: 12, interval: 0.08, areaRadius: 185, hitRadius: 52,
      castRange: 520, atEnemies: true, scatter: 18, occlusion: 'free',
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'exposed', chance: 0.55 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 6. CATHEDRAL OF STILL HOURS — Chronomancer (WIL / INT)
  // =========================================================================

  cathedral_of_still_hours: {
    tree: ULTIMATE_TREES.cathedral_of_still_hours,
    id: 'cathedral_of_still_hours', name: 'Cathedral of Still Hours',
    description: 'Stop time for 2.2 seconds for everything except you and your allies while'
      + ' raising an indestructible 182-radius Temporal Cathedral Dome for 9 seconds that slows'
      + ' enemy projectiles by 88%, rewinds all your other running cooldowns by 5 seconds plus'
      + ' 35% of remaining time, and grants Borrowed Eternity. Tolls a Twelfth-Stroke Collapse'
      + ' as the stilled hour shatters.',
    tags: ['spell', 'lightning', 'chaos', 'aoe', 'duration', 'chrono', 'totem', 'buff', 'ultimate'],
    color: '#8ae8f0',
    manaCost: 55, cooldown: 85, useTime: 0.45,
    baseDamage: { lightning: [20, 32], chaos: [20, 32] },
    delivery: {
      type: 'construct', kind: 'dome', look: 'device_cathedral_of_still_hours',
      range: 182, duration: 9, maxActive: 1, invulnerable: true, placeRange: 260,
      domeRadius: 182, domeMode: 'slow', domeSlow: 0.12,
      fx: {
        burst: { radius: 182, damageScale: 1.25 },
        pulse: { interval: 1.0, radius: 182, damageScale: 0.48 },
      },
    },
    chrono: { scale: 0, duration: 2.2, exempt: 'team', clockMotif: 'cathedral' },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'temporal_drag', chance: 0.75 },
      { type: 'reduceCooldowns', seconds: 5, fraction: 0.35 },
      {
        type: 'buff', id: 'csh_borrowed_eternity', duration: 9,
        mods: [
          mod('castSpeed', 'increased', 0.25),
          mod('attackSpeed', 'increased', 0.25),
          mod('moveSpeed', 'increased', 0.2),
        ],
      },
    ],
    followUp: { skillId: 'cathedral_twelfth_stroke', delay: 1.6 },
    ultimate: { sub: 'twelve chimes, none of them theirs' },
    requirements: { willpower: 20, intelligence: 16 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 200, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  cathedral_twelfth_stroke: {
    id: 'cathedral_twelfth_stroke', name: 'Cathedral: Twelfth Stroke', noDrop: true,
    description: 'Shatter the stilled hour in a resonant chronometric shockwave that stuns and drags enemies.',
    tags: ['spell', 'lightning', 'chaos', 'aoe', 'chrono', 'ultimate'], color: '#b4f6ff',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { lightning: [32, 50], chaos: [32, 50] },
    delivery: { type: 'nova', radius: 190 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'stun', chance: 0.65 },
      { type: 'status', status: 'temporal_drag', chance: 0.9 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 7. APOTHEOSIS OF DAWN — Cleric (WIL / WIS)
  // =========================================================================

  apotheosis_of_dawn: {
    tree: ULTIMATE_TREES.apotheosis_of_dawn,
    id: 'apotheosis_of_dawn', name: 'Apotheosis of Dawn',
    description: 'Consecrate a 196-radius Hallowed Basilica for 9 seconds that sears enemies'
      + ' while sheltering allies with 18% less damage taken and +3% max life regenerated per'
      + ' second, granting Seraphic Grace to nearby allies. Immediately pours out a Dawn'
      + ' Benediction wave (healing allies for 35% max life, cleansing 4 afflictions, and'
      + ' granting a 260-point absorb shield) and calls 12 shafts of Solar Judgment.',
    tags: ['spell', 'fire', 'physical', 'aoe', 'duration', 'heal', 'buff', 'ultimate'],
    color: '#ffe892',
    manaCost: 54, cooldown: 70, useTime: 0.5,
    baseDamage: { fire: [14, 22], physical: [10, 16] },
    delivery: {
      type: 'ground', radius: 196, castRange: 380, occlusion: 'free',
      lingerDuration: 9, tickInterval: 0.45,
      domain: {
        stackGroup: 'apotheosis_dawn_domain',
        allyMods: [mod('damageTaken', 'more', -0.18), mod('lifeRegenPct', 'flat', 0.03)],
        enemyMods: [mod('fireRes', 'flat', -0.15)],
      },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'burn', chance: 0.55 },
      { type: 'status', status: 'blind', chance: 0.45 },
      {
        type: 'buff', id: 'aod_seraphic_grace', duration: 9,
        affects: 'allies', radius: 196,
        mods: [
          mod('damage', 'more', 0.2),
          mod('healTaken', 'increased', 0.25),
        ],
      },
    ],
    followUps: [
      { skillId: 'apotheosis_dawn_benediction', delay: 0.15 },
      { skillId: 'apotheosis_solar_judgment', delay: 0.35 },
    ],
    ultimate: { sub: 'mercy for the faithful, noon for the rest' },
    requirements: { willpower: 20, wisdom: 14 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 340, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.1), mod('healPower', 'increased', 0.08)] },
  },

  apotheosis_dawn_benediction: {
    id: 'apotheosis_dawn_benediction', name: 'Apotheosis: Dawn Benediction', noDrop: true,
    description: 'Wash nearby allies in sanctifying light, healing 35% of max life, cleansing 4 afflictions, and granting an absorb shield.',
    tags: ['spell', 'aoe', 'heal', 'ultimate'], color: '#fff3b8',
    manaCost: 0, cooldown: 0, useTime: 0,
    delivery: { type: 'nova', radius: 200, affects: 'allies' },
    effects: [
      { type: 'heal', pctMax: 0.35 },
      { type: 'cleanse', count: 4 },
      { type: 'absorb', amount: 260, duration: 8 },
    ],
    leveling: { perLevel: [mod('healPower', 'increased', 0.1)] },
  },

  apotheosis_solar_judgment: {
    id: 'apotheosis_solar_judgment', name: 'Apotheosis: Solar Judgment', noDrop: true,
    description: 'Call down 12 consecrated sunfire spears across enemies in the basilica.',
    tags: ['spell', 'fire', 'physical', 'aoe', 'storm', 'ultimate'], color: '#ffd468',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { fire: [22, 36], physical: [16, 26] },
    delivery: {
      type: 'storm', count: 12, interval: 0.08, areaRadius: 190, hitRadius: 52,
      castRange: 480, atEnemies: true, scatter: 16, occlusion: 'free',
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'exposed', chance: 0.6 },
      { type: 'status', status: 'blind', chance: 0.45 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 8. HUNDRED-PALM NIRVANA — Ascetic (WIL / STR)
  // =========================================================================

  hundred_palm_nirvana: {
    tree: ULTIMATE_TREES.hundred_palm_nirvana,
    id: 'hundred_palm_nirvana', name: 'Hundred-Palm Nirvana',
    description: 'Channel a blinding open-palm shockwave flurry in a 54-degree cone while'
      + ' pumping mana directly into Poise (4.5 Poise per mana drained), building Mantra'
      + ' self-stacks (+6% more damage and +10% more poise damage per stack), and filling a'
      + ' persistent Brim gauge over 2.0 seconds. Releasing unleashes a poise-reaping palm'
      + ' detonation scaling up to 220% power followed by a Nirvana Lotus Wave.',
    tags: ['attack', 'physical', 'aoe', 'channel', 'ultimate'], color: '#f4c86a',
    castMode: 'channel',
    manaCost: 9, cooldown: 60, useTime: 0,
    baseDamage: { physical: [26, 40] },
    delivery: { type: 'cone', range: 156, arcDeg: 54 },
    channel: {
      interval: 0.14, windup: 0.1, move: 'slowed', moveFactor: 0.75,
      maxHold: 3.2, cooldownOnEnd: true, trackAim: true, aiHold: 2.0,
      brim: { fillTime: 2.0, minRelease: 0.15, minScale: 0.55, maxScale: 2.2 },
      release: {
        dmgRamp: { per: 0.5, max: 2.2 },
        aoeRamp: { per: 0.15, max: 1.4 },
        minHold: 0.3,
      },
    },
    conduits: [{ from: 'mana', to: 'poise', drainPct: 0.05, ratio: 4.5, floor: 0.15 }],
    selfStack: {
      mods: [mod('damage', 'more', 0.06), mod('poiseDamage', 'more', 0.1)],
      maxStacks: 8, duration: 6, decay: 'peel',
    },
    poiseReap: { mult: 2.0 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'sundered', chance: 0.4 },
    ],
    followUp: { skillId: 'nirvana_lotus_wave', delay: 0.2, scaleWithUse: true },
    ultimate: { sub: 'one breath, a hundred hands', holdSec: 0 },
    requirements: { willpower: 20, strength: 14 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 145, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  nirvana_lotus_wave: {
    id: 'nirvana_lotus_wave', name: 'Nirvana: Lotus Wave', noDrop: true,
    description: 'Release a golden prana shockwave around you that stuns and knocks back nearby foes.',
    tags: ['attack', 'physical', 'aoe', 'ultimate'], color: '#ffe08a',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [46, 70] },
    delivery: { type: 'nova', radius: 165 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'stun', chance: 0.7 },
      { type: 'knockback', strength: 75 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 9. CARILLON OF SHATTERED SPHERES — Resonator (WIL / INT)
  // =========================================================================

  carillon_of_shattered_spheres: {
    tree: ULTIMATE_TREES.carillon_of_shattered_spheres,
    id: 'carillon_of_shattered_spheres', name: 'Carillon of Shattered Spheres',
    description: 'Raise a heavy bronze Celestial Carillon bell-shrine for 10 seconds whose'
      + ' arrival and resonant pulses stamp Fire, Cold, and Lightning Attunement on nearby'
      + ' enemies while granting you Harmonic Purity (+22% elemental damage and +20% cast'
      + ' speed). Taunts nearby foes and rings Harmonic Peals autonomously and whenever struck'
      + ' by your attacks or enemy blows, dealing bonus damage per active elemental attunement.',
    tags: ['spell', 'fire', 'cold', 'lightning', 'aoe', 'duration', 'totem', 'buff', 'ultimate'],
    color: '#d8c4ff',
    manaCost: 50, cooldown: 65, useTime: 0.45,
    baseDamage: { fire: [10, 16], cold: [10, 16], lightning: [10, 16] },
    delivery: {
      type: 'construct', kind: 'totem', look: 'device_carillon_of_spheres',
      castSkillId: 'carillon_harmonic_peal', castOnStruck: true, taunt: true,
      interval: 0.55, range: 225, duration: 10, maxActive: 1,
      life: 560, placeRange: 260,
      fx: {
        burst: { radius: 182, damageScale: 1.3 },
        pulse: { interval: 0.9, radius: 175, damageScale: 0.52 },
      },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'attuned_fire', chance: 1 },
      { type: 'status', status: 'attuned_cold', chance: 1 },
      { type: 'status', status: 'attuned_lightning', chance: 1 },
      {
        type: 'buff', id: 'css_harmonic_purity', duration: 10,
        mods: [
          mod('damage', 'more', 0.22),
          mod('castSpeed', 'increased', 0.2),
        ],
      },
    ],
    ultimate: { sub: 'strike the bronze, crack the sky' },
    requirements: { willpower: 20, intelligence: 14 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 200, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  carillon_harmonic_peal: {
    id: 'carillon_harmonic_peal', name: 'Carillon: Harmonic Peal', noDrop: true,
    description: 'Ring an acoustic tri-elemental shockwave that deals 30% more damage for each elemental Attunement on struck targets.',
    tags: ['spell', 'fire', 'cold', 'lightning', 'aoe', 'ultimate'], color: '#e6d8ff',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { fire: [14, 22], cold: [14, 22], lightning: [14, 22] },
    innateMods: [
      mod('damage', 'more', 0.3, ['vs:attuned_fire']),
      mod('damage', 'more', 0.3, ['vs:attuned_cold']),
      mod('damage', 'more', 0.3, ['vs:attuned_lightning']),
    ],
    delivery: { type: 'nova', radius: 175 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'exposed', chance: 0.45 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  carillon_grand_shatterchord: {
    id: 'carillon_grand_shatterchord', name: 'Carillon: Grand Shatterchord', noDrop: true,
    description: 'Consume active Fire, Cold, and Lightning Attunements on enemies in a cataclysmic overtone for 55% more damage per attunement.',
    tags: ['spell', 'fire', 'cold', 'lightning', 'aoe', 'ultimate'], color: '#f6ebff',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { fire: [24, 38], cold: [24, 38], lightning: [24, 38] },
    delivery: { type: 'nova', radius: 196 },
    shatterStatus: {
      statuses: ['attuned_fire', 'attuned_cold', 'attuned_lightning'],
      mult: 1.55, perStack: true,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'stun', chance: 0.65 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 10. PANACEA AND PESTILENCE — Apothecary (WIL / FOR)
  // =========================================================================

  panacea_and_pestilence: {
    tree: ULTIMATE_TREES.panacea_and_pestilence,
    id: 'panacea_and_pestilence', name: 'Panacea and Pestilence',
    description: 'Uncork the twin grand retorts across a 192-unit radius: shatters active'
      + ' Poison and Decay on enemies for +45% more chaos damage per stack while infecting'
      + ' victims with contagious Spore Bursts, granting you Alchemical Immunity (+50% ailment'
      + ' resistance and +22% chaos damage). Simultaneously pours a Panacea Elixir Wave over'
      + ' allies and spreads an 8-second Pestilence Blight Mire under foes.',
    tags: ['spell', 'chaos', 'aoe', 'duration', 'heal', 'buff', 'ultimate'], color: '#7ae89a',
    manaCost: 50, cooldown: 65, useTime: 0.45,
    baseDamage: { chaos: [42, 66] },
    delivery: { type: 'nova', radius: 192 },
    shatterStatus: { statuses: ['poison', 'decay'], mult: 1.45, perStack: true },
    contagion: {
      skillId: 'pestilence_spore_burst',
      chance: 0.85, decay: 0.7, maxGenerations: 2, delay: 0.32, damageScale: 0.7,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'poison', chance: 0.9, magnitude: 0.35 },
      { type: 'status', status: 'decay', chance: 0.75, magnitude: 0.3 },
      { type: 'status', status: 'weaken', chance: 0.7 },
      {
        type: 'buff', id: 'pap_alchemical_immunity', duration: 8,
        mods: [
          mod('ailmentResist', 'flat', 0.5),
          mod('damage', 'more', 0.22, ['chaos']),
        ],
      },
    ],
    followUps: [
      { skillId: 'panacea_elixir_wave', delay: 0.15 },
      { skillId: 'pestilence_blight_mire', delay: 0.3 },
    ],
    ultimate: { sub: 'one flask cures, the other concludes' },
    requirements: { willpower: 22, fortitude: 10 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 185, weight: 4 },
    leveling: {
      perLevel: [
        mod('damage', 'increased', 0.1),
        mod('healPower', 'increased', 0.08),
        mod('restorePower', 'increased', 0.08),
      ],
    },
  },

  panacea_elixir_wave: {
    id: 'panacea_elixir_wave', name: 'Panacea: Elixir Wave', noDrop: true,
    description: 'Drench nearby allies in sovereign panacea, healing 20% max life immediately, cleansing 4 afflictions, and pouring 240 life over 6 seconds.',
    tags: ['spell', 'aoe', 'heal', 'duration', 'ultimate'], color: '#9ef8ba',
    manaCost: 0, cooldown: 0, useTime: 0,
    delivery: { type: 'nova', radius: 196, affects: 'allies' },
    effects: [
      { type: 'heal', pctMax: 0.2 },
      { type: 'cleanse', count: 4 },
      { type: 'restoreOverTime', resource: 'life', amount: 240, duration: 6 },
    ],
    leveling: { perLevel: [mod('healPower', 'increased', 0.1), mod('restorePower', 'increased', 0.1)] },
  },

  pestilence_blight_mire: {
    id: 'pestilence_blight_mire', name: 'Pestilence: Blight Mire', noDrop: true,
    description: 'Pool caustic blight across the ground for 8 seconds, poisoning and corroding enemies inside.',
    tags: ['spell', 'chaos', 'aoe', 'duration', 'ultimate'], color: '#68d47a',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { chaos: [14, 22] },
    delivery: {
      type: 'ground', radius: 172, castRange: 480, occlusion: 'free',
      lingerDuration: 8, tickInterval: 0.45,
      domain: {
        stackGroup: 'pestilence_mire_domain',
        enemyMods: [mod('chaosRes', 'flat', -0.18), mod('moveSpeed', 'more', -0.2)],
      },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'poison', chance: 0.7, magnitude: 0.3 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  pestilence_spore_burst: {
    id: 'pestilence_spore_burst', name: 'Pestilence: Spore Burst', noDrop: true,
    description: 'Erupt a virulent cloud of spores from an infected host, spreading poison and decay outward.',
    tags: ['spell', 'chaos', 'aoe', 'ultimate'], color: '#84ec90',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { chaos: [30, 48] },
    delivery: { type: 'nova', radius: 96 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'poison', chance: 0.85, magnitude: 0.32 },
      { type: 'status', status: 'decay', chance: 0.65, magnitude: 0.25 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 11. ABYSSAL ANATHEMA — Occult Hex-Hierophant (WIL / INT)
  // =========================================================================

  abyssal_anathema: {
    tree: ULTIMATE_TREES.abyssal_anathema,
    id: 'abyssal_anathema', name: 'Abyssal Anathema',
    description: 'Pronounce a 190-radius Abyssal Hex-Court for 8 seconds that drags enemies'
      + ' inward while arming a 1.5-second Abyssal Knell fuse: every beat stamps Despair,'
      + ' Vulnerable, Weakened, Widdershins, and Doom with 65% Curse Rupture while Hierophant'
      + ' Shroud cloaks you. Detonates an Anathema Soul Collapse as the first knell tolls.',
    tags: ['spell', 'chaos', 'curse', 'aoe', 'duration', 'buff', 'ultimate'], color: '#b468f0',
    manaCost: 54, cooldown: 70, useTime: 0.5,
    baseDamage: { chaos: [24, 38] },
    innateMods: [mod('curseRupture', 'flat', 0.65)],
    fuse: { delay: 1.5, tell: '☽' },
    delivery: {
      type: 'ground', radius: 190, castRange: 480, occlusion: 'free',
      lingerDuration: 8, tickInterval: 0.5, pull: 75, pullRadius: 205,
      domain: {
        stackGroup: 'abyssal_anathema_domain',
        enemyMods: [
          mod('chaosRes', 'flat', -0.22),
          mod('moveSpeed', 'more', -0.2),
          mod('damage', 'more', -0.18),
        ],
      },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'despair', chance: 0.9 },
      { type: 'status', status: 'vulnerable', chance: 0.9 },
      { type: 'status', status: 'weaken', chance: 0.85 },
      { type: 'status', status: 'widdershins', chance: 0.8 },
      { type: 'status', status: 'doom', chance: 0.85, magnitude: 0.45 },
      {
        type: 'buff', id: 'aa_hierophant_shroud', duration: 8,
        mods: [
          mod('damage', 'more', 0.24, ['chaos']),
          mod('castSpeed', 'increased', 0.22),
        ],
      },
    ],
    followUp: { skillId: 'anathema_soul_collapse', delay: 1.65 },
    ultimate: { sub: 'every name struck from the book' },
    requirements: { willpower: 20, intelligence: 18 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 440, weight: 4, keepDistance: 260 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  anathema_soul_collapse: {
    id: 'anathema_soul_collapse', name: 'Anathema: Soul Collapse', noDrop: true,
    description: 'Implode the hex-court in a burst of abyssal chaos damage that stuns cursed victims.',
    tags: ['spell', 'chaos', 'curse', 'aoe', 'ultimate'], color: '#d08aff',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { chaos: [52, 80] },
    delivery: { type: 'nova', radius: 190 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'stun', chance: 0.6 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 12. ASTRAL CONJUNCTION — Star-Caller (INT / WIL)
  // =========================================================================

  astral_conjunction: {
    tree: ULTIMATE_TREES.astral_conjunction,
    id: 'astral_conjunction', name: 'Astral Conjunction',
    description: 'Gather Astral Alignment from landed hits, slain foes, collected orbs, and'
      + ' starlight regen (30 stars needed; banks up to 60 for up to 200% overflow power,'
      + ' meteor count, shed remnants, and shield). Calls down an 18-meteor celestial'
      + ' bombardment of fire, cold, and lightning while shedding 3 Elemental Remnants,'
      + ' granting a 220-point absorb shield, and draping you in Starlit Mantle.',
    tags: ['spell', 'fire', 'cold', 'lightning', 'aoe', 'storm', 'buff', 'ultimate'],
    color: '#9eb8ff',
    manaCost: 0, cooldown: 0, useTime: 0.45,
    gauge: {
      need: 30, bankMult: 2, overflow: true, regen: 0.6, lockoutSec: 7, unit: 'stars',
      feeds: [
        { on: 'hit', amount: 1 },
        { on: 'kill', amount: 4 },
        { on: 'orbPickup', amount: 3 },
      ],
    },
    baseDamage: { fire: [14, 22], cold: [14, 22], lightning: [14, 22] },
    delivery: {
      type: 'storm', count: 18, interval: 0.07, areaRadius: 190, hitRadius: 58,
      castRange: 520, atEnemies: true, scatter: 22, lob: { arc: 0.45 }, occlusion: 'free',
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'burn', chance: 0.4 },
      { type: 'status', status: 'chill', chance: 0.4 },
      { type: 'status', status: 'shock', chance: 0.4 },
      { type: 'shedRemnants', elements: ['fire', 'cold', 'lightning'], count: 3 },
      { type: 'absorb', amount: 220, duration: 8 },
      {
        type: 'buff', id: 'ac_starlit_mantle', duration: 8,
        mods: [
          mod('damage', 'more', 0.22, ['spell']),
          mod('critChance', 'flat', 0.1),
        ],
      },
    ],
    ultimate: { sub: 'when the houses align, look down' },
    requirements: { intelligence: 20, willpower: 18 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 480, weight: 4, keepDistance: 260 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  astral_syzygy_implosion: {
    id: 'astral_syzygy_implosion', name: 'Astral: Syzygy Black-Star', noDrop: true,
    description: 'Collapse a gravitational black-star well at the target point that drags enemies inward before exploding.',
    tags: ['spell', 'fire', 'cold', 'lightning', 'aoe', 'duration', 'ultimate'], color: '#c4d4ff',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { fire: [12, 18], cold: [12, 18], lightning: [12, 18] },
    delivery: {
      type: 'ground', radius: 136, castRange: 540, occlusion: 'free',
      lingerDuration: 2.5, tickInterval: 0.4, pull: 120, pullRadius: 185,
      endBurst: { damageScale: 2.2, radiusScale: 1.15 },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'stun', chance: 0.5 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

};
