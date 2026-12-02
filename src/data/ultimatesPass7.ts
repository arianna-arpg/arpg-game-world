// ---------------------------------------------------------------------------
// ULTIMATE ARTS — PASS 7: Sovereign Pillars & Vocation Capstones
//
// 12 marked Ultimate Arts + 5 companion payloads + 3 Sovereign Minion bodies
// completing full multi-ultimate parity across every bespoke gameplay pillar
// and 39-class vocation in Hollow Wake (90 -> 102 marked Ultimates):
//
//   SCALES OF THE SYZYGY (2):
//     1. grand_syzygy_eclipse            — Twin-Aspect Eclipse Storm + Totality Surge ('eclipse')
//     2. horologium_of_the_last_meridian — Sovereign Orrery + Bimetallic Bridge ('horizon')
//
//   GLASSHOUSES OF THE CULTIVAR (2):
//     3. world_tree_overbloom            — Stage-3 World-Bough + Sovereign Harvest ('horizon')
//     4. primordial_eden_canopy          — Conservatory Domain + Coppice Reseed + Seed Ring ('verdict')
//
//   SECOND-CAPSTONE PILLAR PARITY (5):
//     5. lodestar_rail_cataclysm         — Dipolar Siderite Rail-Barrage + Singularity ('sunder')
//     6. domesday_chancery               — Chancery Domain + Multi-Host Arc-Writ + Foreclosure ('verdict')
//     7. archimedes_burning_heavens      — Sovereign Burning Mirror + Convergence + Solar Ray ('eclipse')
//     8. theatre_of_the_red_strings      — Sovereign Crimson Guignol + Pirouette + Curtain Nova ('flank')
//     9. high_noon_deadeye_reckoning     — 6-Shot Piercing Salvo + Full Reload + Poise Reap ('sunder')
//
//   VOCATION CAPSTONES (3):
//    10. sanctus_of_the_seven_seals      — Walking Cathedral + Gestalt Lattice + Sentinels ('verdict')
//    11. monolith_of_the_ossuary_pact    — Cairn-Wardens + Gestalt Lattice + Barrow Quake ('verdict')
//    12. wildhunt_of_the_eternal_bough   — Verdant Harts + Pack Whistle + Harvest + Briar Surge ('flank')
// ---------------------------------------------------------------------------

import { mod } from '../engine/stats';
import type { SkillDef } from '../engine/skills';
import type { MonsterDef } from './monsters';
import { ULTIMATE_TREES } from './ultimateTrees';

export const ULTIMATE_PASS7_SKILLS: Record<string, SkillDef> = {

  // =========================================================================
  // 1. GRAND SYZYGY ECLIPSE — Scales of the Syzygy I (INT / WIL)
  // =========================================================================

  grand_syzygy_eclipse: {
    tree: ULTIMATE_TREES.grand_syzygy_eclipse,
    id: 'grand_syzygy_eclipse', name: 'Eclipse of the Twin Suns',
    description: 'Call down a 16-strike celestial storm of solar fire, lunar frost, and umbral chaos'
      + ' across a 195-radius court while swinging your Syzygy Pendulum ±100 in adaptive Equinox'
      + ' opposition to trigger both an Equinox Transit and instant Syzygy Totality. Simultaneously'
      + ' collapses all Penumbra Marked stacks within 460 range in a 185%-scale Eclipse implosion'
      + ' and grants Corona-Umbra Alignment for 8 seconds (+30% Syzygy Magnitude, +35% Equinox'
      + ' Transit Potency, and +22% cast speed).',
    tags: ['spell', 'fire', 'cold', 'chaos', 'storm', 'aoe', 'syzygy', 'buff', 'ultimate'], color: '#ffcf74',
    manaCost: 56, cooldown: 68, useTime: 0.5,
    baseDamage: { fire: [28, 44], cold: [28, 44], chaos: [18, 28] },
    delivery: {
      type: 'storm', count: 16, interval: 0.08, areaRadius: 195, hitRadius: 56,
      castRange: 460, atEnemies: true, scatter: 22, occlusion: 'free',
    },
    syzygy: {
      kind: 'vespers', aspect: 'equinox', swing: 100,
      reboundScale: 1.45, transitScale: 1.50, dualEchoScale: 0.85,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'penumbra_marked', chance: 1 },
      { type: 'status', status: 'burn', chance: 0.55, magnitude: 0.5 },
      { type: 'status', status: 'chill', chance: 0.55 },
      {
        type: 'syzygyCommand', mode: 'eclipse',
        range: 460, damageScale: 1.85, burstRadius: 160, minEquivalentNeedle: 60,
      },
      {
        type: 'buff', id: 'gse_corona_umbra', duration: 8,
        mods: [
          mod('syzygyGain', 'increased', 0.30),
          mod('equinoxBurst', 'increased', 0.35),
          mod('castSpeed', 'increased', 0.22),
        ],
      },
    ],
    ultimate: { style: 'eclipse', sub: 'sun and moon share one throne' },
    requirements: { intelligence: 22, willpower: 18 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 400, weight: 4, keepDistance: 240 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('syzygyGain', 'increased', 0.04)] },
  },

  // =========================================================================
  // 2. HOROLOGIUM OF THE LAST MERIDIAN — Scales of the Syzygy II (INT / FIN)
  // =========================================================================

  horologium_of_the_last_meridian: {
    tree: ULTIMATE_TREES.horologium_of_the_last_meridian,
    id: 'horologium_of_the_last_meridian', name: 'Horologium of the Last Meridian',
    description: 'Erect a sovereign brass-and-moonstone Horologium for 14 seconds that beats every'
      + ' 0.85 seconds across a 210 radius, alternates Solar and Lunar counterweight feeds (±18),'
      + ' and fires 135%-scale Synchronized Meridian Beams whenever you cross 0 or enter Totality.'
      + ' Immediately triggers a 195%-scale Horologe Oscillation across all active Orreries and'
      + ' grants Master Escapement for 10 seconds (Bimetallic Escapement so every attack or spell'
      + ' alternates Solar/Lunar swings, +25% Swing Amplitude, and +24% construct cast rate).',
    tags: ['spell', 'construct', 'totem', 'lightning', 'cold', 'aoe', 'duration', 'syzygy', 'buff', 'ultimate'],
    color: '#ffe08a',
    manaCost: 54, cooldown: 65, useTime: 0.45,
    baseDamage: { lightning: [34, 52], cold: [34, 52] },
    delivery: {
      type: 'construct', kind: 'relic', look: 'device_horologium_meridian',
      aims: false, invulnerable: true, life: 260,
      maxActive: 1, duration: 14, range: 320, placeRange: 380, interval: 0.85,
    },
    syzygy: {
      kind: 'orrery', aspect: 'alternate', swing: 56,
      orreryInterval: 0.85, orreryScale: 0.92, orreryRadius: 210,
      orreryFeed: 18, syncBeamScale: 1.35, maxOrreries: 1,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'penumbra_marked', chance: 0.85 },
      {
        type: 'syzygyCommand', mode: 'oscillate',
        range: 500, damageScale: 1.95, burstRadius: 175, minEquivalentNeedle: 55,
      },
      {
        type: 'buff', id: 'hlm_master_escapement', duration: 10,
        mods: [
          mod('escapementBridge', 'flat', 2),
          mod('syzygySwing', 'increased', 0.25),
          mod('constructCastRate', 'increased', 0.24),
        ],
      },
    ],
    ultimate: { style: 'horizon', sub: 'the great clock strikes zero' },
    requirements: { intelligence: 20, finesse: 18 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 340, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('syzygyGain', 'increased', 0.04)] },
  },

  // =========================================================================
  // 3. WORLD TREE OVERBLOOM — Glasshouses of the Cultivar I (WIS / INT)
  // =========================================================================

  world_tree_overbloom: {
    tree: ULTIMATE_TREES.world_tree_overbloom,
    id: 'world_tree_overbloom', name: 'Apotheosis of the World-Bough',
    description: 'Plant a towering World-Bough directly at Stage 3 Canopy for 15 seconds that mists'
      + ' a 215-radius sanctuary every 0.95 seconds (dealing physical and cold damage, dusting'
      + ' Spore-Pollinated, restoring 28 base Life and Ward to allies, and dynamically re-grafting'
      + ' its Elemental Scion whenever brushed by Fire, Cold, Lightning, or Chaos). Immediately'
      + ' reaps a 210%-scale Sovereign Harvest across all active Cultivars and grants Arbor'
      + ' Sovereign for 10 seconds (Symbiotic Foliar Feed, +32% Scion Potency, +24% Canopy Spread).',
    tags: ['spell', 'construct', 'totem', 'physical', 'cold', 'heal', 'aoe', 'duration', 'cultivar', 'buff', 'ultimate'],
    color: '#8ee878',
    manaCost: 54, cooldown: 65, useTime: 0.5,
    baseDamage: { physical: [32, 50], cold: [24, 38] },
    delivery: {
      type: 'construct', kind: 'relic', look: 'device_world_tree_bough',
      aims: false, invulnerable: true, life: 320,
      maxActive: 1, duration: 15, range: 320, placeRange: 380, interval: 0.95,
    },
    cultivar: {
      kind: 'censer', initialStrain: 'untamed', initialGrowth: 2.0,
      pulseInterval: 0.95, pulseScale: 0.95, canopyBaseRadius: 215,
      maxCultivars: 1, mendAmount: 28, mutableScion: true,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'spore_pollinated', chance: 1 },
      { type: 'cultivarCommand', mode: 'harvest', range: 520, damageScale: 2.10, burstRadius: 175 },
      {
        type: 'buff', id: 'wto_arbor_sovereign', duration: 10,
        mods: [
          mod('verdantGraft', 'flat', 2),
          mod('scionPotency', 'increased', 0.32),
          mod('canopyRadius', 'increased', 0.24),
        ],
      },
    ],
    ultimate: { style: 'horizon', sub: 'every root drinks the sky' },
    requirements: { wisdom: 22, intelligence: 16 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 340, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.11), mod('cultivarGain', 'increased', 0.05)] },
  },

  // =========================================================================
  // 4. PRIMORDIAL EDEN CANOPY — Glasshouses of the Cultivar II (INT / WIL)
  // =========================================================================

  primordial_eden_canopy: {
    tree: ULTIMATE_TREES.primordial_eden_canopy,
    id: 'primordial_eden_canopy', name: 'Glasshouse of the First Eden',
    description: 'Unseal a 215-radius verdant conservatory at the target court for 8 seconds that'
      + ' deals physical, fire, and chaos damage over time, accelerates allied Cultivar growth by'
      + ' 60% while granting 16% less damage taken, and saps enemy movement and resistances.'
      + ' Immediately triggers a 215%-scale Coppice Reseed across active Canopy Cultivars and'
      + ' follows with an 8-pod ring of Dehiscent Seed-Husks that germinate fresh Wild Radicle bulbs.',
    tags: ['spell', 'physical', 'fire', 'chaos', 'aoe', 'duration', 'cultivar', 'ultimate'], color: '#a8e868',
    manaCost: 56, cooldown: 68, useTime: 0.5,
    baseDamage: { physical: [26, 40], fire: [20, 32], chaos: [20, 32] },
    delivery: {
      type: 'ground', radius: 215, castRange: 400, delay: 0.2, lingerDuration: 8, tickInterval: 0.5,
      domain: {
        allyMods: [mod('cultivarGrowth', 'increased', 0.60), mod('damageTaken', 'more', -0.16)],
        enemyMods: [mod('moveSpeed', 'more', -0.25), mod('chaosRes', 'flat', -0.12), mod('fireRes', 'flat', -0.12)],
        stackGroup: 'primordial_eden_canopy',
      },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'spore_pollinated', chance: 1 },
      { type: 'status', status: 'poison', chance: 0.65, magnitude: 0.45 },
      { type: 'cultivarCommand', mode: 'reseed', range: 480, damageScale: 2.15, burstRadius: 165 },
    ],
    followUp: { skillId: 'eden_canopy_seedburst', delay: 0.35 },
    ultimate: { style: 'verdict', sub: 'first loam, final harvest' },
    requirements: { intelligence: 20, willpower: 18 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 360, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('cultivarGain', 'increased', 0.04)] },
  },

  eden_canopy_seedburst: {
    id: 'eden_canopy_seedburst', name: 'First Eden: Seed-Pod Ring', noDrop: true,
    description: 'Loose an 8-pod ring of barbed seed-husks that burst on impact and germinate living Wild Radicle bulbs.',
    tags: ['spell', 'projectile', 'aoe', 'physical', 'cultivar', 'ultimate'], color: '#b4f074',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [24, 38] },
    delivery: {
      type: 'projectile', speed: 560, radius: 9, range: 260, count: 8,
      ring: { phaseJitter: false }, explode: { radius: 56, damageScale: 0.55 },
    },
    cultivar: {
      kind: 'seedshot', sproutDuration: 9.0, maxCultivars: 3,
      pulseInterval: 1.0, pulseScale: 0.65, canopyBaseRadius: 135,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'spore_pollinated', chance: 0.85 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 5. LODESTAR RAIL CATACLYSM — Irons of the Telluric Compass II (STR / INT)
  // =========================================================================

  lodestar_rail_cataclysm: {
    tree: ULTIMATE_TREES.lodestar_rail_cataclysm,
    id: 'lodestar_rail_cataclysm', name: 'Magnetar Rail-Cataclysm',
    description: 'Fire a hyper-velocity 3-lance barrage of alternating-pole Siderite Rail-Shafts'
      + ' that pierce every foe in line, sunder armor, and shock targets while immediately collapsing'
      + ' all pole-stamped enemies within 520 range into a 195%-scale Magnetic Singularity.'
      + ' Grants Magnetar Overdrive for 8 seconds (+32% Telluric Magnitude, +40% Bipolar Flux'
      + ' Discharge, and +28% projectile speed).',
    tags: ['attack', 'projectile', 'physical', 'lightning', 'aoe', 'telluric', 'buff', 'ultimate'], color: '#7cc6ff',
    manaCost: 52, cooldown: 62, useTime: 0.45,
    baseDamage: { physical: [48, 74], lightning: [42, 64] },
    delivery: {
      type: 'projectile', speed: 1180, range: 640, radius: 22,
      pierce: 99, count: 3, spreadDeg: 14, shape: 'line',
    },
    telluric: { kind: 'lance', pole: 'alternate', impulseScale: 1.65 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'sundered', chance: 1 },
      { type: 'status', status: 'shock', chance: 0.85, magnitude: 0.5 },
      {
        type: 'telluricCommand', mode: 'converge',
        range: 520, damageScale: 1.95, burstRadius: 155, impulse: 320,
      },
      {
        type: 'buff', id: 'lrc_magnetar_overdrive', duration: 8,
        mods: [
          mod('telluricGain', 'increased', 0.32),
          mod('fluxDischarge', 'increased', 0.40),
          mod('projectileSpeed', 'increased', 0.28),
        ],
      },
    ],
    ultimate: { style: 'sunder', sub: 'north and south meet in iron' },
    requirements: { strength: 20, intelligence: 18 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 520, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('telluricGain', 'increased', 0.04)] },
  },

  // =========================================================================
  // 6. DOMESDAY CHANCERY — Scrolls of the Living Writ II (WIL / CHA)
  // =========================================================================

  domesday_chancery: {
    tree: ULTIMATE_TREES.domesday_chancery,
    id: 'domesday_chancery', name: 'Domesday Chancery',
    description: 'Convene a 195-radius Chancery court for 7 seconds that saps enemy lightning and'
      + ' chaos resistance, binds a Sovereign Arc-Writ onto enemies for 9 seconds (arcing to 5'
      + ' nearby debtors every 0.34 seconds at 1.55x host damage), and immediately triggers Grand'
      + ' Foreclosure across all active Writs for 210% toll burst damage and 80% duration renewal.'
      + ' Grants Lord Chancellor for 9 seconds (+2 maximum Writs, +28% Writ toll rate, +20% cast speed).',
    tags: ['spell', 'writ', 'lightning', 'chaos', 'aoe', 'duration', 'buff', 'ultimate'], color: '#e6c8ff',
    manaCost: 56, cooldown: 65, useTime: 0.5,
    baseDamage: { lightning: [26, 40], chaos: [26, 40] },
    delivery: {
      type: 'ground', radius: 195, castRange: 440, delay: 0.15, lingerDuration: 7, tickInterval: 0.5,
      domain: {
        enemyMods: [mod('lightningRes', 'flat', -0.14), mod('chaosRes', 'flat', -0.14), mod('moveSpeed', 'more', -0.20)],
        stackGroup: 'domesday_chancery',
      },
    },
    writ: {
      interval: 0.34, boundDuration: 9, unboundDuration: 9,
      bindRadius: 210, passRadius: 280, maxActive: 4, maxPerTarget: 2,
      mode: { kind: 'arc', chainRange: 215, targets: 5, hostMult: 1.55 },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'exposed', chance: 0.85 },
      { type: 'writRevoke', refreshFraction: 0.80, triggerPulse: 2.10 },
      {
        type: 'buff', id: 'dc_lord_chancellor', duration: 9,
        mods: [
          mod('writMaxCount', 'flat', 2),
          mod('writTickRate', 'increased', 0.28),
          mod('castSpeed', 'increased', 0.20),
        ],
      },
    ],
    ultimate: { style: 'verdict', sub: 'every debt entered, every seal broken' },
    requirements: { willpower: 22, charisma: 18 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 400, weight: 4, keepDistance: 240 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('writTickRate', 'increased', 0.04)] },
  },

  // =========================================================================
  // 7. ARCHIMEDES BURNING HEAVENS — Glassworks of the Speculum II (INT / FIN)
  // =========================================================================

  archimedes_burning_heavens: {
    tree: ULTIMATE_TREES.archimedes_burning_heavens,
    id: 'archimedes_burning_heavens', name: 'Burning Mirror of Archimedes',
    description: 'Deploy a sovereign Syracusan Burning Condenser for 14 seconds (1.75x optical'
      + ' magnification, splitting beams and flights into 3 rays with 110-radius Focal Flares),'
      + ' command all active Optical Apparatuses within 680 range to fire 225%-scale convergent'
      + ' rays, and sweep a searing Archimedes Solar Lance straight through the mirror to refract'
      + ' across the battlefield. Grants Heliostat Command (+28% Optical magnification, +2 Optical'
      + ' bounces, and +30% critical multiplier for 10 seconds).',
    tags: ['spell', 'construct', 'totem', 'optic', 'fire', 'lightning', 'aoe', 'duration', 'buff', 'ultimate'],
    color: '#ffd86b',
    manaCost: 54, cooldown: 64, useTime: 0.45,
    baseDamage: { fire: [32, 50], lightning: [26, 40] },
    delivery: {
      type: 'construct', kind: 'relic', look: 'device_archimedes_speculum',
      aims: false, invulnerable: true, life: 220,
      maxActive: 1, duration: 14, range: 480, placeRange: 420, interval: 0.95,
    },
    optic: {
      kind: 'lens', gain: 1.75, aimRadius: 560, splitCount: 3,
      spreadRad: 0.28, rangeMult: 1.45, flareScale: 0.95, flareRadius: 110,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'burn', chance: 0.75, magnitude: 0.5 },
      { type: 'status', status: 'blind', chance: 0.65 },
      { type: 'opticConvergence', range: 680, damageScale: 2.25, focusRadius: 145 },
      {
        type: 'buff', id: 'abh_heliostat_command', duration: 10,
        mods: [
          mod('opticGain', 'increased', 0.28),
          mod('opticBounceCount', 'flat', 2),
          mod('critMulti', 'flat', 0.30),
        ],
      },
    ],
    followUp: { skillId: 'archimedes_solar_sweep', delay: 0.20 },
    ultimate: { style: 'eclipse', sub: 'all the sun in a single glass' },
    requirements: { intelligence: 22, finesse: 18 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 380, weight: 4, keepDistance: 240 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('opticGain', 'increased', 0.04)] },
  },

  archimedes_solar_sweep: {
    id: 'archimedes_solar_sweep', name: 'Burning Mirror: Syracusan Ray', noDrop: true,
    description: 'Fire a collimated ray of solar fire and lightning toward the aim point that refracts through Optical Apparatuses.',
    tags: ['spell', 'fire', 'lightning', 'aoe', 'optic', 'ultimate'], color: '#ffe684',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { fire: [40, 62], lightning: [30, 48] },
    delivery: { type: 'cone', range: 520, arcDeg: 14, beamFx: true },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'burn', chance: 0.75, magnitude: 0.5 },
      { type: 'status', status: 'exposed', chance: 0.75 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 8. THEATRE OF THE RED STRINGS — Strings of the Bone Armature II (DEX / CHA)
  // =========================================================================

  theatre_of_the_red_strings: {
    tree: ULTIMATE_TREES.theatre_of_the_red_strings,
    id: 'theatre_of_the_red_strings', name: 'Grand Theatre of Red Strings',
    description: 'Drop a sovereign Crimson Guignol Marionette onto the stage for 15 seconds (0.72x'
      + ' relayed skill projection, 1.65x arrival slam, and razor 0.75x Catenary Wire-Shear), spin'
      + ' all active Armatures in a 220%-scale Grand Pirouette that overcharges Catenary Wires for'
      + ' 8 seconds, and follow with a sweeping Curtain Slash nova. Grants Master Puppeteer (+2'
      + ' maximum Armatures, +28% Armature Projection, and +35% Catenary Wire Tension for 10 seconds).',
    tags: ['attack', 'construct', 'totem', 'armature', 'tether', 'physical', 'chaos', 'aoe', 'duration', 'buff', 'ultimate'],
    color: '#f06e88',
    manaCost: 52, cooldown: 64, useTime: 0.45,
    baseDamage: { physical: [36, 56], chaos: [26, 40] },
    delivery: {
      type: 'construct', kind: 'relic', look: 'device_red_string_guignol',
      aims: false, invulnerable: true, life: 240,
      maxActive: 2, duration: 15, range: 340, placeRange: 420, interval: 0.90,
    },
    armature: {
      kind: 'guignol', relayGain: 0.72, relayInterval: 0.24,
      arrivalRadius: 115, arrivalScale: 1.65, sweepRadius: 38, sweepScale: 1.25,
      catenaryScale: 0.75, catenaryInterval: 0.42, catenaryWidth: 18,
      pulseRadius: 115, pulseScale: 0.68, pulseInterval: 0.90,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'bleed', chance: 0.75, magnitude: 0.45 },
      {
        type: 'armatureCommand', mode: 'pirouette',
        range: 660, damageScale: 2.20, burstRadius: 145, overchargeSec: 8,
      },
      {
        type: 'buff', id: 'trs_master_puppeteer', duration: 10,
        mods: [
          mod('armatureMaxCount', 'flat', 2),
          mod('armatureGain', 'increased', 0.28),
          mod('catenaryDamage', 'increased', 0.35),
        ],
      },
    ],
    followUp: { skillId: 'red_strings_curtain_slash', delay: 0.26 },
    ultimate: { style: 'flank', sub: 'every joint obeys the wire' },
    requirements: { dexterity: 20, charisma: 18 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 360, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('armatureGain', 'increased', 0.04)] },
  },

  red_strings_curtain_slash: {
    id: 'red_strings_curtain_slash', name: 'Red Strings: Curtain Slash', noDrop: true,
    description: 'Sweep a 185-radius ring of crimson razor-wires around yourself, inflicting bleed and exposing enemies.',
    tags: ['attack', 'physical', 'chaos', 'aoe', 'ultimate'], color: '#ff829c',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [38, 60], chaos: [28, 44] },
    delivery: { type: 'nova', radius: 185 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'bleed', chance: 0.85, magnitude: 0.5 },
      { type: 'status', status: 'exposed', chance: 0.75 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 9. HIGH NOON DEADEYE RECKONING — Black Powder / Reload II (DEX / FIN)
  // =========================================================================

  high_noon_deadeye_reckoning: {
    tree: ULTIMATE_TREES.high_noon_deadeye_reckoning,
    id: 'high_noon_deadeye_reckoning', name: 'High-Noon Deadeye',
    description: 'Instantly reload all munition banks and fan a 6-shot rapid execution salvo of'
      + ' armor-piercing black-powder slugs (each piercing 4 targets and detonating a 64-radius'
      + ' shrapnel blast), dealing bonus flat physical damage equal to 215% of maximum poise'
      + ' against poise-broken foes. Grants Deadeye Zenith for 8 seconds (+40% reload speed,'
      + ' +12% critical chance, +36% critical multiplier, and 20% armor penetration).',
    tags: ['attack', 'projectile', 'physical', 'fire', 'aoe', 'reload', 'buff', 'ultimate'], color: '#ffb85c',
    manaCost: 48, cooldown: 60, useTime: 0.35,
    baseDamage: { physical: [36, 56], fire: [28, 44] },
    poiseReap: { mult: 2.15 },
    delivery: {
      type: 'projectile', fire: 'salvo', salvoInterval: 0.06,
      speed: 980, range: 580, radius: 12, count: 6, spreadDeg: 28,
      pierce: 4, shape: 'line', explode: { radius: 64, damageScale: 0.55 },
    },
    effects: [
      { type: 'damage' },
      { type: 'restoreSkillCharges', scope: 'all' },
      { type: 'status', status: 'exposed', chance: 0.85 },
      { type: 'status', status: 'burn', chance: 0.65, magnitude: 0.45 },
      {
        type: 'buff', id: 'hnd_deadeye_zenith', duration: 8,
        mods: [
          mod('reloadSpeed', 'increased', 0.40),
          mod('critChance', 'flat', 0.12),
          mod('critMulti', 'flat', 0.36),
          mod('armorPen', 'flat', 0.20),
        ],
      },
    ],
    ultimate: { style: 'sunder', sub: 'six chambers, six graves' },
    requirements: { dexterity: 22, finesse: 18 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 500, weight: 4, keepDistance: 240 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('reloadSpeed', 'increased', 0.04)] },
  },

  // =========================================================================
  // 10. SANCTUS OF THE SEVEN SEALS — Hierophant / Devoted Capstone (WIL / CHA)
  // =========================================================================

  sanctus_of_the_seven_seals: {
    tree: ULTIMATE_TREES.sanctus_of_the_seven_seals,
    id: 'sanctus_of_the_seven_seals', name: 'Sanctus of the Seven Seals',
    description: 'Consecrate a 210-radius golden cathedral for 8.5 seconds that grants allies 20%'
      + ' less damage taken and +28% heal power while weakening enemies and searing them with'
      + ' sacred fire. Conducts a 175%-scale Aureole Gestalt Lattice across active Minions and'
      + ' Constructs (mending allies for 18% of maximum life), summons 2 armored Sanctus Sentinels,'
      + ' and blesses allies with High Pontiff (+28% damage vs weakened foes, +20% cast speed,'
      + ' and +24 life regeneration for 9 seconds).',
    tags: ['spell', 'fire', 'physical', 'minion', 'heal', 'aoe', 'duration', 'buff', 'ultimate'], color: '#ffe28a',
    manaCost: 54, cooldown: 66, useTime: 0.5,
    baseDamage: { fire: [32, 50], physical: [22, 34] },
    delivery: {
      type: 'ground', radius: 210, castRange: 380, delay: 0.15, lingerDuration: 8.5, tickInterval: 0.5,
      domain: {
        allyMods: [mod('damageTaken', 'more', -0.20), mod('healPower', 'increased', 0.28), mod('fireRes', 'flat', 0.15)],
        enemyMods: [mod('fireRes', 'flat', -0.16), mod('damage', 'more', -0.15)],
        stackGroup: 'sanctus_of_the_seven_seals',
      },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'weaken', chance: 1 },
      { type: 'status', status: 'burn', chance: 0.75, magnitude: 0.45 },
      {
        type: 'gestaltConduct', sources: ['minions', 'constructs'], mode: 'lattice',
        damageScale: 1.75, width: 26, healAlliesPct: 0.18,
      },
      {
        type: 'buff', id: 'sss_high_pontiff', affects: 'allies', radius: 250, duration: 9,
        mods: [
          mod('damage', 'increased', 0.28, ['vs:weakened']),
          mod('castSpeed', 'increased', 0.20),
          mod('lifeRegen', 'flat', 24),
        ],
      },
    ],
    followUp: { skillId: 'sanctus_sentinel_host', delay: 0.15 },
    ultimate: { style: 'verdict', sub: 'seven seals broken in white gold' },
    requirements: { willpower: 22, charisma: 18 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 340, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.11), mod('healPower', 'increased', 0.05)] },
  },

  sanctus_sentinel_host: {
    id: 'sanctus_sentinel_host', name: 'Sanctus: Anointed Sentinels', noDrop: true,
    description: 'Summon 2 armored Sanctus Sentinels for 15 seconds while mending and cleansing yourself.',
    tags: ['spell', 'summon', 'minion', 'heal', 'ultimate'], color: '#ffea9c',
    manaCost: 0, cooldown: 0, useTime: 0,
    delivery: {
      type: 'summon', monsterId: 'ult_sanctus_sentinel', count: 2, maxActive: 3, duration: 15,
    },
    effects: [
      { type: 'heal', pctMax: 0.24 },
      { type: 'cleanse', count: 3 },
    ],
    leveling: { perLevel: [mod('minionDamage', 'increased', 0.10), mod('minionLife', 'increased', 0.10)] },
  },

  // =========================================================================
  // 11. MONOLITH OF THE OSSUARY PACT — Gravebinder / Stonewrought (FOR / WIL)
  // =========================================================================

  monolith_of_the_ossuary_pact: {
    tree: ULTIMATE_TREES.monolith_of_the_ossuary_pact,
    id: 'monolith_of_the_ossuary_pact', name: 'Cairn of the Undying Compact',
    description: 'Raise 2 monolithic Ossuary Cairn-Wardens for 16 seconds, wrap yourself in a'
      + ' 280-point absorb barrier, weave a 185%-scale Bone-Stone Gestalt Lattice across all'
      + ' Minions and Constructs (mending allies for 16% of maximum life), and bless allies with'
      + ' Cairn Covenant (+35% minion life, +28% minion damage, +28% armor, and 15% less damage'
      + ' taken for 10 seconds). Immediately follows with a sundering Barrow Quake.',
    tags: ['summon', 'minion', 'physical', 'chaos', 'heal', 'aoe', 'buff', 'ultimate'], color: '#b8c8b0',
    manaCost: 52, cooldown: 68, useTime: 0.5,
    baseDamage: { physical: [38, 58], chaos: [28, 44] },
    delivery: {
      type: 'summon', monsterId: 'ult_ossuary_warden', count: 2, maxActive: 3, duration: 16,
    },
    effects: [
      { type: 'damage' },
      { type: 'absorb', amount: 280, duration: 9 },
      { type: 'commandMinions', command: 'assault', affects: 'minions', duration: 10 },
      {
        type: 'gestaltConduct', sources: ['minions', 'constructs'], mode: 'lattice',
        damageScale: 1.85, width: 28, healAlliesPct: 0.16,
      },
      {
        type: 'buff', id: 'mop_cairn_covenant', affects: 'allies', radius: 260, duration: 10,
        mods: [
          mod('minionLife', 'increased', 0.35),
          mod('minionDamage', 'increased', 0.28),
          mod('armor', 'increased', 0.28),
          mod('damageTaken', 'more', -0.15),
        ],
      },
    ],
    followUp: { skillId: 'ossuary_pact_quake', delay: 0.24 },
    ultimate: { style: 'verdict', sub: 'stone remembers every bone it buried' },
    requirements: { fortitude: 20, willpower: 18 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 280, weight: 4 },
    leveling: { perLevel: [mod('minionDamage', 'increased', 0.10), mod('minionLife', 'increased', 0.10)] },
  },

  ossuary_pact_quake: {
    id: 'ossuary_pact_quake', name: 'Undying Compact: Barrow Quake', noDrop: true,
    description: 'Shatter the ground in a 205-radius shockwave of physical and chaos damage that sunders and stuns enemies.',
    tags: ['spell', 'physical', 'chaos', 'aoe', 'ultimate'], color: '#cad8be',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [42, 64], chaos: [30, 46] },
    delivery: { type: 'nova', radius: 205 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'sundered', chance: 1 },
      { type: 'status', status: 'stun', chance: 0.55 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 12. WILDHUNT OF THE ETERNAL BOUGH — Greenwarden / Packwarden (WIS / PRO)
  // =========================================================================

  wildhunt_of_the_eternal_bough: {
    tree: ULTIMATE_TREES.wildhunt_of_the_eternal_bough,
    id: 'wildhunt_of_the_eternal_bough', name: 'Wild-Hunt of the Eternal Bough',
    description: 'Sound the horn of the Deep Wood to summon 2 antlered Verdant Harts for 16'
      + ' seconds, whistle all bonded companions back to full strength at your flank, drive your'
      + ' pack into a focused assault, reap a 165%-scale Sovereign Harvest across active Cultivars,'
      + ' and bless allies with Eternal Bough (+28% minion damage, +22% attack and movement speed,'
      + ' and +20 life regeneration for 10 seconds). Follows with an entangling Briar Surge.',
    tags: ['summon', 'minion', 'physical', 'cold', 'aoe', 'cultivar', 'buff', 'ultimate'],
    color: '#86dc94',
    manaCost: 50, cooldown: 66, useTime: 0.45,
    baseDamage: { physical: [34, 52], cold: [26, 40] },
    delivery: {
      type: 'summon', monsterId: 'ult_verdant_hart', count: 2, maxActive: 3, duration: 16,
    },
    effects: [
      { type: 'damage' },
      { type: 'whistleCompanion' },
      { type: 'commandMinions', command: 'assault', affects: 'both', duration: 10 },
      { type: 'cultivarCommand', mode: 'harvest', range: 460, damageScale: 1.65, burstRadius: 150 },
      {
        type: 'buff', id: 'web_eternal_bough', affects: 'allies', radius: 280, duration: 10,
        mods: [
          mod('minionDamage', 'increased', 0.28),
          mod('attackSpeed', 'increased', 0.22),
          mod('moveSpeed', 'increased', 0.22),
          mod('lifeRegen', 'flat', 20),
        ],
      },
    ],
    followUp: { skillId: 'eternal_bough_briar_surge', delay: 0.22 },
    ultimate: { style: 'flank', sub: 'antler, root, and talon run as one' },
    requirements: { wisdom: 20, prowess: 18 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 280, weight: 4 },
    leveling: { perLevel: [mod('minionDamage', 'increased', 0.10), mod('damage', 'increased', 0.08)] },
  },

  eternal_bough_briar_surge: {
    id: 'eternal_bough_briar_surge', name: 'Eternal Bough: Briar Surge', noDrop: true,
    description: 'Erupt a 205-radius ring of hoarfrost brambles that roots enemies and dusts Spore-Pollinated.',
    tags: ['attack', 'physical', 'cold', 'aoe', 'cultivar', 'ultimate'], color: '#9ceaa6',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [38, 58], cold: [28, 44] },
    delivery: { type: 'nova', radius: 205 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'rooted', chance: 0.75 },
      { type: 'status', status: 'spore_pollinated', chance: 1 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

};

export const ULTIMATE_PASS7_FORMS: Record<string, MonsterDef> = {
  ult_sanctus_sentinel: {
    id: 'ult_sanctus_sentinel', name: 'Sanctus Sentinel',
    color: '#ffe082', shape: 'diamond', radius: 16, material: 'metal',
    breathes: false,
    look: 'ult_sanctus_sentinel',
    base: {
      life: 440, moveSpeed: 176, accuracy: 165, armor: 82,
      energyShield: 110, mana: 180, manaRegen: 14,
    },
    mods: [
      mod('damage', 'increased', 0.38),
      mod('attackSpeed', 'increased', 0.22),
      mod('damageTaken', 'more', -0.18),
    ],
    skills: ['cleave', 'seraph_lance'],
    xp: 0,
    noBestiary: true, noNemesis: true,
  },

  ult_ossuary_warden: {
    id: 'ult_ossuary_warden', name: 'Ossuary Cairn-Warden',
    color: '#b8c8b0', shape: 'octagon', radius: 19, material: 'stone',
    breathes: false,
    look: 'ult_ossuary_warden',
    base: {
      life: 580, moveSpeed: 160, accuracy: 160, armor: 105,
      energyShield: 60, mana: 160, manaRegen: 12,
    },
    mods: [
      mod('damage', 'increased', 0.40),
      mod('poiseDamage', 'increased', 0.40),
      mod('damageTaken', 'more', -0.24),
    ],
    skills: ['cleave', 'sunder_maul', 'ground_slam'],
    xp: 0,
    noBestiary: true, noNemesis: true,
  },

  ult_verdant_hart: {
    id: 'ult_verdant_hart', name: 'Verdant Hart',
    color: '#86dc94', shape: 'circle', radius: 17, material: 'wood',
    look: 'ult_verdant_hart', adorn: 'horns',
    base: {
      life: 450, moveSpeed: 215, accuracy: 168, armor: 64,
      energyShield: 60, mana: 160, manaRegen: 12,
    },
    mods: [
      mod('damage', 'increased', 0.42),
      mod('attackSpeed', 'increased', 0.28),
      mod('damageTaken', 'more', -0.16),
    ],
    skills: ['cleave', 'glacial_cleave', 'crushing_leap'],
    xp: 0,
    noBestiary: true, noNemesis: true,
  },
};
