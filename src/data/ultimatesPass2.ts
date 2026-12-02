// ---------------------------------------------------------------------------
// ULTIMATE ARTS — PASS 2: Martial, Precision & Bastion Houses (STR / PRW / FOR)
//
// Completes 3-Ultimate build parity across all 12 Strength, Prowess, and
// Fortitude classes while debuting 12 distinct martial, precision, and bastion
// Ultimate mechanics, each paired with a 15-node binary mutator tree in
// ultimateTreesPass2.ts:
//
//   1. citadel_of_raised_stone  — Wallwright (Ring Fortress + Breakable Masonry)
//   2. spearhead_phalanx        — Vanguard (Drag-Shove Lance + Arrival Crash)
//   3. worldbreaker_anvil       — Breaker (Telluric Leap + Polarity Convergence)
//   4. banner_of_the_iron_hundred — Warrior (Volley Standard + Crowd Empower)
//   5. moon_severing_draw       — Blademaster (Perfect-Timing Iai Dash + Sheath Cut)
//   6. corrida_of_crimson_sand  — Matador (Decoy Pass + Banderillas + Estocada)
//   7. eight_gate_breaker       — Brawler (3-Act Super ComboChain + Fury Spender)
//   8. crimson_maelstrom        — Berserker (Mobile Ramp-Channel + Release Gale)
//   9. aegis_of_the_last_bastion — Guardian (Held Guard + Mana Conduit + 360° Bash)
//  10. colossus_unbound         — Juggernaut (ShellGuard + PoiseOvercharge Aura)
//  11. bastion_of_quills        — Sentinel (Taunting Strike-Bell Quill Obelisk)
//  12. sanguine_covenant        — Flagellant (Life-Seal DR + Missing-Life Jubilee)
// ---------------------------------------------------------------------------

import { mod } from '../engine/stats';
import type { SkillDef } from '../engine/skills';
import { ULTIMATE_TREES } from './ultimateTrees';

export const ULTIMATE_PASS2_SKILLS: Record<string, SkillDef> = {

  // =========================================================================
  // 1. CITADEL OF RAISED STONE — Wallwright (STR / FOR)
  // =========================================================================

  citadel_of_raised_stone: {
    tree: ULTIMATE_TREES.citadel_of_raised_stone,
    id: 'citadel_of_raised_stone', name: 'Citadel of Raised Stone',
    description: 'Raise a ring fortress of 10 quarried stone ramparts around the target area for'
      + ' 9 seconds, shoving overlapping enemies clear and unleashing a seismic burst on arrival'
      + ' followed by standing tremors every 0.8 seconds. Your own melee, movement, and slam arts'
      + ' can demolish the masonry at amplified damage, detonating each shattered stone in a'
      + ' heavy physical blast.',
    tags: ['spell', 'physical', 'aoe', 'totem', 'construct', 'duration', 'ultimate'], color: '#b89e78',
    manaCost: 45, cooldown: 65, useTime: 0.55,
    baseDamage: { physical: [36, 56] },
    delivery: {
      type: 'construct', kind: 'barrier', look: 'device_citadel_of_raised_stone',
      ring: { segments: 10, radius: 118 },
      range: 0, duration: 9, maxActive: 12, life: 130, placeRange: 340,
      clearway: true,
      breakable: { ownerMult: 2.5, affinityTags: ['melee', 'movement', 'aoe'], affinityMult: 1.5 },
      deathBurst: { radius: 95, damageScale: 1.85 },
      fx: {
        burst: { radius: 142, damageScale: 1.1 },
        pulse: { interval: 0.8, radius: 138, damageScale: 0.45 },
      },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'stun', chance: 0.35 },
      { type: 'knockback', strength: 90 },
    ],
    ultimate: { sub: 'quarried from the waking earth' },
    requirements: { strength: 22, fortitude: 14 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 320, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('minionLife', 'increased', 0.08)] },
  },

  citadel_breach_charge: {
    id: 'citadel_breach_charge', name: 'Citadel Breach: Battering Ram', noDrop: true,
    description: 'Drive shoulder-first into the raised stone ring, shattering segments in your path and slamming foes backward.',
    tags: ['attack', 'melee', 'movement', 'physical', 'aoe', 'ultimate'], color: '#d4b484',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [48, 74] },
    delivery: { type: 'dash', distance: 260, speed: 1250, width: 64 },
    effects: [
      { type: 'damage' },
      { type: 'knockback', strength: 150 },
      { type: 'status', status: 'stun', chance: 0.65 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 2. SPEARHEAD PHALANX — Vanguard (STR / DEX)
  // =========================================================================

  spearhead_phalanx: {
    tree: ULTIMATE_TREES.spearhead_phalanx,
    id: 'spearhead_phalanx', name: 'Spearhead Phalanx',
    description: 'Form an iron spear-wedge and charge 360 units forward, dragging caught enemies'
      + ' to the point of arrival before detonating a phalanx shield-crash and granting yourself'
      + ' Golden Wedge for 7 seconds (25% more attack damage, +20% block chance, and +25% movement speed).',
    tags: ['attack', 'melee', 'movement', 'physical', 'aoe', 'buff', 'duration', 'ultimate'], color: '#e6c268',
    manaCost: 40, cooldown: 60, useTime: 0.25,
    baseDamage: { physical: [44, 68] },
    delivery: {
      type: 'dash', distance: 360, speed: 1150, width: 66,
      onContact: { grab: { verb: 'drag' }, shove: 1.6 },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'exposed', chance: 0.75 },
      {
        type: 'buff', id: 'sp_golden_wedge', duration: 7,
        mods: [
          mod('damage', 'more', 0.25, ['attack']),
          mod('blockChance', 'flat', 0.2),
          mod('moveSpeed', 'increased', 0.25),
        ],
      },
    ],
    followUp: { skillId: 'spearhead_phalanx_crash', delay: 0.36 },
    ultimate: { sub: 'lock shields; take the line', holdSec: 0 },
    requirements: { strength: 22, dexterity: 14 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 350, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  spearhead_phalanx_crash: {
    id: 'spearhead_phalanx_crash', name: 'Spearhead Phalanx: Shield-Crash', noDrop: true,
    description: 'Shatter the gathered front with a shockwave of locked shields and spears, stunning and knocking back dragged foes.',
    tags: ['attack', 'melee', 'physical', 'aoe', 'ultimate'], color: '#f2d47e',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [58, 88] },
    delivery: { type: 'nova', radius: 122 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'stun', chance: 0.85 },
      { type: 'knockback', strength: 120 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 3. WORLDBREAKER ANVIL — Breaker / Telluric (STR / FOR)
  // =========================================================================

  worldbreaker_anvil: {
    tree: ULTIMATE_TREES.worldbreaker_anvil,
    id: 'worldbreaker_anvil', name: 'Worldbreaker Anvil',
    description: 'Vault high into the air and bring a magnetized siderite anvil crashing down onto'
      + ' the target area, dealing heavy physical and lightning damage while stamping Boreal Pole'
      + ' onto every enemy struck. Moments later, trigger a geomagnetic convergence that violently'
      + ' slams all pole-stamped enemies inward into an Austral Flux Collapse.',
    tags: ['attack', 'telluric', 'movement', 'physical', 'lightning', 'aoe', 'ultimate'], color: '#ffad58',
    manaCost: 48, cooldown: 70, useTime: 0.3,
    baseDamage: { physical: [52, 82], lightning: [26, 44] },
    delivery: {
      type: 'leap', range: 420, airTime: 0.58, radius: 150, telegraph: true,
    },
    telluric: { kind: 'maul', pole: 'boreal_pole', impulseScale: 2.2 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'boreal_pole', chance: 1 },
      { type: 'status', status: 'stun', chance: 0.6 },
    ],
    followUp: { skillId: 'worldbreaker_declination', delay: 0.68 },
    ultimate: { sub: 'the compass breaks upon the iron', holdSec: 0 },
    requirements: { strength: 24, fortitude: 16 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 400, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  worldbreaker_declination: {
    id: 'worldbreaker_declination', name: 'Worldbreaker: Magnetic Convergence', noDrop: true,
    description: 'Collapse every pole-stamped enemy within reach inward onto the crater and flip their polarity with an Austral shockwave.',
    tags: ['attack', 'telluric', 'physical', 'lightning', 'aoe', 'ultimate'], color: '#ffd07a',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [42, 66], lightning: [28, 46] },
    delivery: { type: 'ground', castRange: 520, radius: 146 },
    effects: [
      { type: 'damage' },
      { type: 'telluricCommand', mode: 'converge', range: 350, damageScale: 1.85, burstRadius: 146, impulse: 320 },
      { type: 'status', status: 'austral_pole', chance: 1 },
      { type: 'status', status: 'shock', chance: 0.65 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  worldbreaker_expel: {
    id: 'worldbreaker_expel', name: 'Worldbreaker: Rail-Gun Expulsion', noDrop: true,
    description: 'Detonate a repulsive geomagnetic pulse that rail-launches every pole-stamped enemy outward into surrounding walls.',
    tags: ['attack', 'telluric', 'physical', 'lightning', 'aoe', 'ultimate'], color: '#ffe498',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [46, 72], lightning: [32, 52] },
    delivery: { type: 'ground', castRange: 520, radius: 156 },
    effects: [
      { type: 'damage' },
      { type: 'telluricCommand', mode: 'expel', range: 365, damageScale: 2.0, burstRadius: 156, impulse: 380 },
      { type: 'status', status: 'austral_pole', chance: 1 },
      { type: 'status', status: 'stun', chance: 0.5 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 4. BANNER OF THE IRON HUNDRED — Warrior (STR / CHA)
  // =========================================================================

  banner_of_the_iron_hundred: {
    tree: ULTIMATE_TREES.banner_of_the_iron_hundred,
    id: 'banner_of_the_iron_hundred', name: 'Banner of the Iron Hundred',
    description: 'Plant the invulnerable war-standard of the Iron Hundred for 12 seconds, cleansing'
      + ' 2 afflictions and unleashing a shockwave on arrival. While raised, the banner rallies'
      + ' allies within 210 range (+30% damage, +20% attack and cast speed, 20% less damage taken),'
      + ' intimidates enemies (-15% damage dealt), and fires javelin volleys every 0.85 seconds.'
      + ' Gains 6% more damage per nearby enemy power.',
    tags: ['attack', 'physical', 'aoe', 'totem', 'aura', 'construct', 'buff', 'duration', 'ultimate'], color: '#d85c42',
    manaCost: 45, cooldown: 70, useTime: 0.45,
    baseDamage: { physical: [34, 54] },
    selfCleanse: { stacksPortion: 1 },
    empower: { radius: 280, dmgPerPower: 0.06 },
    delivery: {
      type: 'construct', kind: 'pylon', look: 'device_banner_of_the_iron_hundred',
      castSkillId: 'iron_hundred_volley',
      range: 420, duration: 12, maxActive: 1, invulnerable: true, placeRange: 280,
      interval: 0.85,
      fx: { burst: { radius: 196, damageScale: 1.4 } },
      aura: {
        radius: 210,
        allyMods: [
          mod('damage', 'increased', 0.3),
          mod('attackSpeed', 'increased', 0.2),
          mod('castSpeed', 'increased', 0.2),
          mod('damageTaken', 'more', -0.2),
        ],
        enemyMods: [
          mod('damage', 'more', -0.15),
        ],
      },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'exposed', chance: 0.5 },
    ],
    ultimate: { sub: 'one hundred spears answer the colors' },
    requirements: { strength: 22, charisma: 14 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 210, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  iron_hundred_volley: {
    id: 'iron_hundred_volley', name: 'Iron Hundred: Javelin Salvo', noDrop: true,
    description: 'Loose a fan of 5 legionary javelins toward enemies within range of the war-standard.',
    tags: ['attack', 'projectile', 'physical', 'ultimate'], color: '#e47254',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [26, 42] },
    delivery: {
      type: 'projectile', speed: 780, range: 440, radius: 9,
      count: 5, spreadDeg: 24, pierce: 1,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'bleed', chance: 0.35 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 5. MOON-SEVERING DRAW — Blademaster (PRW / DEX)
  // =========================================================================

  moon_severing_draw: {
    tree: ULTIMATE_TREES.moon_severing_draw,
    id: 'moon_severing_draw', name: 'Moon-Severing Draw',
    description: 'Hold to poise your hand on the hilt; release in the sweet window for 95% more'
      + ' damage as you flash 400 units through every enemy in a ghostly iai draw, inflicting'
      + ' Bleed, Disarm, and Exposed while granting Zanshin Focus for 6 seconds. Moments after'
      + ' you arrive, the parted air snaps shut in a lethal sheathing slash across your target.',
    tags: ['attack', 'melee', 'movement', 'physical', 'aoe', 'ultimate'], color: '#cde2ff',
    manaCost: 38, cooldown: 65, useTime: 0.55,
    castMode: 'perfect',
    timing: { kind: 'perfect', bonus: 0.95 },
    baseDamage: { physical: [62, 94] },
    delivery: {
      type: 'dash', distance: 400, speed: 1750, width: 58, phase: true,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'bleed', chance: 1 },
      { type: 'status', status: 'disarm', chance: 0.85 },
      { type: 'status', status: 'exposed', chance: 1 },
      {
        type: 'buff', id: 'msd_zanshin_focus', duration: 6,
        mods: [
          mod('critChance', 'flat', 0.15),
          mod('critMulti', 'flat', 0.35),
          mod('attackSpeed', 'increased', 0.2),
        ],
      },
    ],
    followUp: { skillId: 'moon_severing_sheath', delay: 0.65 },
    ultimate: { sub: 'already cut before the click', holdSec: 0 },
    requirements: { prowess: 22, dexterity: 18 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 380, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.13)] },
  },

  moon_severing_sheath: {
    id: 'moon_severing_sheath', name: 'Moon-Severing Draw: Sheathing Horizon', noDrop: true,
    description: 'Click the blade into its scabbard, detonating a delayed cross-horizon slash at the target area.',
    tags: ['attack', 'melee', 'physical', 'aoe', 'ultimate'], color: '#e4f0ff',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [68, 104] },
    delivery: { type: 'ground', castRange: 560, radius: 128 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'bleed', chance: 1 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.13)] },
  },

  // =========================================================================
  // 6. CORRIDA OF CRIMSON SAND — Matador (PRW / STR)
  // =========================================================================

  corrida_of_crimson_sand: {
    tree: ULTIMATE_TREES.corrida_of_crimson_sand,
    id: 'corrida_of_crimson_sand', name: 'Corrida of Crimson Sand',
    description: 'Sweep your muleta and glide 260 units through danger, leaving a taunting'
      + ' crimson cape decoy for 3.5 seconds while flinging a radial fan of 8 barbed banderillas'
      + ' that inflict Taunted, Exposed, and Bleed. Two seconds later, deliver a devastating'
      + ' Estocada execution burst upon the arena.',
    tags: ['attack', 'melee', 'movement', 'physical', 'aoe', 'buff', 'ultimate'], color: '#e03448',
    manaCost: 38, cooldown: 60, useTime: 0.2,
    baseDamage: { physical: [46, 72] },
    delivery: {
      type: 'dash', distance: 260, speed: 1650, width: 48, phase: true, decoyDuration: 3.5,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'exposed', chance: 1 },
      {
        type: 'buff', id: 'ccs_crimson_flourish', duration: 6,
        mods: [
          mod('critChance', 'flat', 0.15),
          mod('damage', 'more', 0.25, ['attack']),
          mod('evasion', 'increased', 0.35),
        ],
      },
    ],
    followUps: [{ skillId: 'corrida_banderilla_fan', delay: 0.08 }],
    followUp: { skillId: 'corrida_estocada', delay: 2.0 },
    ultimate: { sub: 'ole — the sand drinks deep', holdSec: 0 },
    requirements: { prowess: 24, strength: 16 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 300, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  corrida_banderilla_fan: {
    id: 'corrida_banderilla_fan', name: 'Corrida: Banderilla Ring', noDrop: true,
    description: 'Fling 8 barbed banderillas in all directions, bleeding, taunting, and exposing struck enemies.',
    tags: ['attack', 'projectile', 'physical', 'aoe', 'ultimate'], color: '#f25264',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [28, 44] },
    delivery: {
      type: 'projectile', speed: 740, range: 320, radius: 8,
      count: 8, spreadDeg: 360, pierce: 2,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'bleed', chance: 0.85 },
      { type: 'status', status: 'taunted', chance: 1 },
      { type: 'status', status: 'exposed', chance: 1 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  corrida_estocada: {
    id: 'corrida_estocada', name: 'Corrida: La Estocada', noDrop: true,
    description: 'Deliver the final sword-thrust across the arena, dealing massive physical damage with heightened critical lethality.',
    tags: ['attack', 'melee', 'physical', 'aoe', 'ultimate'], color: '#ff6878',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [76, 116] },
    delivery: { type: 'ground', castRange: 520, radius: 145 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'bleed', chance: 1 },
      { type: 'status', status: 'vulnerable', chance: 1 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.13)] },
  },

  // =========================================================================
  // 7. EIGHT-GATE BREAKER — Brawler (PRW / STR)
  // =========================================================================

  eight_gate_breaker: {
    tree: ULTIMATE_TREES.eight_gate_breaker,
    id: 'eight_gate_breaker', name: 'Eight-Gate Breaker',
    description: 'Open your martial gates in a 3-press fighting-game super sequence (consuming all'
      + ' held Fury for 30% more damage per charge, or granting 3 Fury if empty). First press'
      + ' unleashes a vacuum clinch shockwave that pulls nearby enemies inward; press again within'
      + ' 3.8 seconds for Pneumatic Hundred-Fist Barrage, and a third time for Sky-Shattering'
      + ' Meteor Haymaker.',
    tags: ['attack', 'melee', 'physical', 'aoe', 'buff', 'ultimate'], color: '#ff7038',
    manaCost: 35, cooldown: 60, useTime: 0.28,
    chargeCost: { charge: 'fury', amount: 'all', optional: true, damagePerCharge: 0.3 },
    comboChain: {
      skills: ['eight_gate_barrage', 'eight_gate_cataclysm'],
      window: 3.8,
    },
    baseDamage: { physical: [48, 74] },
    delivery: { type: 'nova', radius: 148 },
    effects: [
      { type: 'damage' },
      { type: 'pull' },
      { type: 'status', status: 'stun', chance: 0.5 },
      { type: 'gainCharge', charge: 'fury', amount: 3, max: 5 },
      {
        type: 'buff', id: 'egb_open_gates', duration: 6,
        mods: [
          mod('attackSpeed', 'increased', 0.25),
          mod('poiseDamage', 'more', 0.35),
          mod('damageTaken', 'more', -0.2),
        ],
      },
    ],
    ultimate: { sub: 'all eight gates, unbarred', holdSec: 0 },
    requirements: { prowess: 22, strength: 18 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 138, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  eight_gate_barrage: {
    id: 'eight_gate_barrage', name: 'Eight-Gate: Pneumatic Barrage', noDrop: true,
    description: 'Unleash a blinding storm of rapid pneumatic punches in a wide front cone, shredding armor and exposing every enemy.',
    tags: ['attack', 'melee', 'physical', 'aoe', 'ultimate'], color: '#ff8e52',
    manaCost: 0, cooldown: 0, useTime: 0.26,
    baseDamage: { physical: [64, 98] },
    delivery: { type: 'cone', range: 135, arcDeg: 105 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'sundered', chance: 1 },
      { type: 'status', status: 'vulnerable', chance: 1 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  eight_gate_cataclysm: {
    id: 'eight_gate_cataclysm', name: 'Eight-Gate: Meteor Haymaker', noDrop: true,
    description: 'Vault skyward and drive a cataclysmic haymaker into the earth, reaping poise-broken enemies for 2.0x damage and hurling survivors into walls.',
    tags: ['attack', 'melee', 'movement', 'physical', 'aoe', 'ultimate'], color: '#ffb066',
    manaCost: 0, cooldown: 0, useTime: 0.24,
    baseDamage: { physical: [86, 132] },
    poiseReap: { mult: 2.0 },
    delivery: { type: 'leap', range: 300, airTime: 0.44, radius: 144, telegraph: true },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'stun', chance: 1 },
      { type: 'knockback', strength: 220 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.13)] },
  },

  // =========================================================================
  // 8. CRIMSON MAELSTROM — Berserker (PRW / STR)
  // =========================================================================

  crimson_maelstrom: {
    tree: ULTIMATE_TREES.crimson_maelstrom,
    id: 'crimson_maelstrom', name: 'Crimson Maelstrom',
    description: 'Hold to spin forward at 110% movement speed for up to 4.4 seconds as a living'
      + ' cyclone of blades, pulling nearby enemies inward every 0.22 seconds while ramping'
      + ' quadratically up to 220% more damage and siphoning 12% of hit damage as life. Releasing'
      + ' after at least 0.5 seconds detonates a sweeping blood-gale finisher scaling up to 280% more damage.',
    tags: ['attack', 'melee', 'physical', 'aoe', 'channel', 'ultimate'], color: '#d82e38',
    manaCost: 30, cooldown: 65, useTime: 0.12,
    castMode: 'channel',
    channel: {
      interval: 0.22, windup: 0.12, move: 'normal', moveFactor: 1.1,
      maxHold: 4.4, cooldownOnEnd: true,
      ramp: { per: 0.3, max: 2.2, curve: 'quadratic' },
      release: { dmgRamp: { per: 0.45, max: 2.8 }, aoeRamp: { per: 0.12, max: 1.6 }, minHold: 0.5 },
    },
    siphon: 0.12,
    baseDamage: { physical: [22, 36] },
    delivery: { type: 'nova', radius: 122 },
    effects: [
      { type: 'damage' },
      { type: 'pull' },
      { type: 'status', status: 'bleed', chance: 0.45 },
    ],
    ultimate: { sub: 'the storm walks on iron legs', holdSec: 0 },
    requirements: { prowess: 20, strength: 20 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 118, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 9. AEGIS OF THE LAST BASTION — Guardian (FOR / WIL)
  // =========================================================================

  aegis_of_the_last_bastion: {
    tree: ULTIMATE_TREES.aegis_of_the_last_bastion,
    id: 'aegis_of_the_last_bastion', name: 'Aegis of the Last Bastion',
    description: 'Raise a towering 180-degree consecrated bulwark with 650 base shield capacity'
      + ' for up to 6 seconds, channeling mana into your guard barrier (`3.5 guard per mana`) while'
      + ' pulsing mending sanctuary shockwaves every second. Blocks within the first 0.65 seconds'
      + ' trigger a 3.0x counter-parry, and releasing or breaking the shield unleashes a 360-degree'
      + ' stunning shield-bash.',
    tags: ['attack', 'melee', 'physical', 'aoe', 'guard', 'heal', 'ultimate'], color: '#f0d68a',
    manaCost: 30, cooldown: 65, useTime: 0,
    castMode: 'guard',
    guard: {
      arcDeg: 180, shieldLife: 650, moveFactor: 0.65, turnRate: 3.5, maxDuration: 6,
      parry: { window: 0.65, counterMult: 3.0 },
      bashOnBreak: true,
      bash: { mult: 2.2, range: 182, arcDeg: 360, stunChance: 1, knockback: 140, armTime: 0.35 },
      pulse: { skillId: 'last_bastion_sanctuary', interval: 1.0 },
    },
    conduits: [{ from: 'mana', to: 'guard', drainPct: 0.08, ratio: 3.5, floor: 0.1 }],
    baseDamage: { physical: [52, 80] },
    delivery: { type: 'self' },
    effects: [
      { type: 'damage' },
      { type: 'absorb', amount: 220, duration: 6 },
    ],
    ultimate: { sub: 'not one step past this rim', holdSec: 0 },
    requirements: { fortitude: 24, willpower: 14 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 175, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.11), mod('guardStrength', 'increased', 0.06)] },
  },

  last_bastion_sanctuary: {
    id: 'last_bastion_sanctuary', name: 'Last Bastion: Sanctuary Pulse', noDrop: true,
    description: 'Emit a resonant shockwave from your raised aegis that strikes nearby enemies and mends allies for 8% of maximum life.',
    tags: ['spell', 'heal', 'physical', 'aoe', 'ultimate'], color: '#fae4a4',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [26, 42] },
    delivery: { type: 'nova', radius: 158 },
    effects: [
      { type: 'damage' },
      { type: 'heal', pctMax: 0.08 },
      { type: 'status', status: 'exposed', chance: 0.45 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.11), mod('healPower', 'increased', 0.06)] },
  },

  // =========================================================================
  // 10. COLOSSUS UNBOUND — Juggernaut (FOR / STR)
  // =========================================================================

  colossus_unbound: {
    tree: ULTIMATE_TREES.colossus_unbound,
    id: 'colossus_unbound', name: 'Colossus Unbound',
    description: 'Assume the unstoppable stride of a living bronze colossus for 9 seconds,'
      + ' restoring 250 poise, granting 5 Fury charges, and wrapping yourself in a regenerating'
      + ' 360-degree 340-capacity Shell-Guard. While active, your aura crushes nearby enemies for'
      + ' physical damage per second while granting Poise Overcharge, 65% more poise damage, +0.6'
      + ' shove authority, +50% ailment resistance, and 30% increased movement speed.',
    tags: ['spell', 'aura', 'buff', 'physical', 'aoe', 'duration', 'ultimate'], color: '#c88c52',
    manaCost: 45, cooldown: 70, useTime: 0.25,
    baseDamage: { physical: [44, 68] },
    delivery: {
      type: 'aura', mode: 'duration', duration: 9,
      shellGuard: { side: 'all', max: 340, arcDeg: 360, regenDelay: 1.5, regenRate: 70 },
      aura: {
        radius: 138,
        enemyDps: { amount: 48, type: 'physical' },
        selfMods: [
          mod('poiseOvercharge', 'flat', 1.0),
          mod('poiseDamage', 'more', 0.65),
          mod('shoveAuthority', 'flat', 0.6),
          mod('ailmentResist', 'flat', 0.5),
          mod('moveSpeed', 'increased', 0.3),
        ],
      },
    },
    effects: [
      { type: 'restore', resource: 'poise', amount: 250 },
      { type: 'gainCharge', charge: 'fury', amount: 5, max: 5 },
    ],
    ultimate: { sub: 'stone remembers how to walk' },
    requirements: { fortitude: 22, strength: 20 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 138, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.11), mod('effectDuration', 'increased', 0.05)] },
  },

  colossus_quakestop: {
    id: 'colossus_quakestop', name: 'Colossus Unbound: Quakestop', noDrop: true,
    description: 'Settle your titanic mass back into the earth when Colossus Unbound ends, unleashing a stunning seismic shockwave.',
    tags: ['attack', 'melee', 'physical', 'aoe', 'ultimate'], color: '#dfa468',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [64, 98] },
    delivery: { type: 'nova', radius: 172 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'stun', chance: 1 },
      { type: 'knockback', strength: 140 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 11. BASTION OF QUILLS — Sentinel (FOR / STR)
  // =========================================================================

  bastion_of_quills: {
    tree: ULTIMATE_TREES.bastion_of_quills,
    id: 'bastion_of_quills', name: 'Bastion of Quills',
    description: 'Deploy a towering iron-spined retaliation obelisk for 10 seconds that taunts'
      + ' nearby enemies and grants allies within 196 range +45 flat thorns, +35% thorns reflection,'
      + ' +35% increased armor, and +20% block chance. Every hit the obelisk suffers — from taunted'
      + ' enemies OR from your own strikes — rings a 16-quill piercing razor nova (up to once every 0.35s).',
    tags: ['attack', 'physical', 'aoe', 'construct', 'totem', 'duration', 'ultimate'], color: '#9eb0c2',
    manaCost: 42, cooldown: 65, useTime: 0.4,
    baseDamage: { physical: [32, 50] },
    delivery: {
      type: 'construct', kind: 'totem', look: 'device_bastion_of_quills',
      castSkillId: 'bastion_of_quills_nova',
      range: 0, duration: 10, maxActive: 1, life: 480, placeRange: 280,
      interval: 0.35, castOnStruck: true, taunt: true,
      fx: { burst: { radius: 182, damageScale: 1.25 } },
      aura: {
        radius: 196,
        allyMods: [
          mod('thorns', 'flat', 45),
          mod('thornsReflect', 'flat', 0.35),
          mod('armor', 'increased', 0.35),
          mod('blockChance', 'flat', 0.2),
        ],
      },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'bleed', chance: 0.45 },
    ],
    ultimate: { sub: 'strike the iron; reap the needles' },
    requirements: { fortitude: 24, strength: 16 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 190, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('minionLife', 'increased', 0.08)] },
  },

  bastion_of_quills_nova: {
    id: 'bastion_of_quills_nova', name: 'Bastion of Quills: Needle Ring', noDrop: true,
    description: 'Fire 16 piercing iron quills in a full 360-degree ring around the struck obelisk.',
    tags: ['attack', 'projectile', 'physical', 'aoe', 'ultimate'], color: '#bacad8',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [24, 38] },
    delivery: {
      type: 'projectile', speed: 820, range: 340, radius: 7,
      count: 16, spreadDeg: 360, pierce: 2,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'bleed', chance: 0.45 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 12. SANGUINE COVENANT — Flagellant (FOR / WIL)
  // =========================================================================

  sanguine_covenant: {
    tree: ULTIMATE_TREES.sanguine_covenant,
    id: 'sanguine_covenant', name: 'Sanguine Covenant',
    description: 'Sacrifice 35% of your current life to bind your blood under an iron covenant'
      + ' for 7 seconds: healing cannot move your sealed life bar, you gain up to 70% damage'
      + ' reduction scaling with missing life plus 40% damage stagger, and your aura drains'
      + ' nearby enemies for chaos damage while granting 55% more damage and 30% increased attack'
      + ' and cast speed. When the seal expires, Sanguine Jubilee detonates for massive chaos and'
      + ' physical damage (amplified by missing life) and restores 45% of your maximum life.',
    tags: ['spell', 'aura', 'chaos', 'physical', 'aoe', 'duration', 'heal', 'ultimate'], color: '#a8223e',
    manaCost: 0, cooldown: 70, useTime: 0.3,
    costScaling: { lifePctCur: 0.35 },
    baseDamage: { chaos: [36, 56], physical: [24, 38] },
    delivery: {
      type: 'aura', mode: 'duration', duration: 7,
      seal: { drPerMissing: 0.85, drCap: 0.7, stagger: 0.4 },
      onDeactivate: {
        skillId: 'sanguine_covenant_jubilee',
        scalePerSec: 0.18, maxScale: 3.5, missingLifeScale: 2.0,
      },
      aura: {
        radius: 154,
        enemyDps: { amount: 42, type: 'chaos' },
        siphonFraction: 0.35,
        selfMods: [
          mod('damage', 'more', 0.55),
          mod('attackSpeed', 'increased', 0.3),
          mod('castSpeed', 'increased', 0.3),
        ],
      },
    },
    effects: [
      { type: 'cleanse', count: 2 },
    ],
    ultimate: { sub: 'sealed in blood, paid in rapture' },
    requirements: { fortitude: 22, willpower: 16 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 150, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  sanguine_covenant_jubilee: {
    id: 'sanguine_covenant_jubilee', name: 'Sanguine Covenant: Jubilee', noDrop: true,
    description: 'Break the blood-seal in a cataclysmic wave of chaos and physical damage around you while mending 45% of your maximum life.',
    tags: ['spell', 'chaos', 'physical', 'heal', 'aoe', 'ultimate'], color: '#d43858',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { chaos: [54, 84], physical: [42, 66] },
    delivery: { type: 'nova', radius: 182 },
    effects: [
      { type: 'damage' },
      { type: 'heal', pctMax: 0.45 },
      { type: 'status', status: 'bleed', chance: 1 },
      { type: 'status', status: 'vulnerable', chance: 1 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('healPower', 'increased', 0.06)] },
  },

};
