// ---------------------------------------------------------------------------
// ULTIMATE ARTS — PASS 1: Mechanic Spotlight & Starved-Attribute Roster
//
// Elevates 12 previously unrepresented or single-skill mechanics into full
// Ultimate Arts across all 9 attributes (including Prowess, Fortitude,
// Finesse, Charisma, and Wisdom), each paired with a 15-node binary mutator
// Awakening tree in ultimateTrees.ts:
//
//   1. zenith_cataclysm      — Native Overcharge + Spark-release cataclysm ray
//   2. glass_cathedral       — Sealed Horizon (frameLock) + frameBounce lances
//   3. sovereign_meteor      — Momentum-gauged Carom pinball meteor
//   4. crimson_deluge        — Multi-ailment DamagePool reservoir (burst/vent)
//   5. court_of_ashes        — Delayed Doom Fuse + triple Ailment Rupture court
//   6. forest_of_iron        — Impale sky-pike storm + mass Extraction followUp
//   7. tectonic_verdict      — Closing fault-line fissure + AoE Poise Reap
//   8. ossuary_apotheosis    — Channeled Amalgam devouring legion into Titan
//   9. brood_eclipse         — Owned Lite-tier Swarm pour + Throng command
//  10. martyrs_ledger        — Room-wide Taunt + Iron Ward pain reckoning
//  11. supreme_indictment    — Sovereign Living Writ + Grand Foreclosure
//  12. grand_orrery          — Simultaneous Optic Convergence + Armature Reel
// ---------------------------------------------------------------------------

import { mod } from '../engine/stats';
import type { SkillDef } from '../engine/skills';
import type { MonsterDef } from './monsters';
import { ULTIMATE_TREES } from './ultimateTrees';

export const ULTIMATE_PASS1_SKILLS: Record<string, SkillDef> = {

  // --- Legacy-tree companion payloads (noDrop, wear 'ultimate' tag only) ----

  doom_bell_sanctuary: {
    id: 'doom_bell_sanctuary', name: 'Doom Bell: Sanctuary Carillon', noDrop: true,
    description: 'Release a resonant consecration wave around you that heals nearby allies for 25% of their maximum life and grants 20% less damage taken for 6 seconds.',
    tags: ['spell', 'heal', 'buff', 'aoe', 'duration', 'ultimate'], color: '#e8d080',
    manaCost: 0, cooldown: 0, useTime: 0,
    delivery: { type: 'nova', radius: 240 },
    effects: [
      { type: 'heal', pctMax: 0.25 },
      { type: 'buff', id: 'db_sanctuary_aegis', duration: 6, affects: 'allies', radius: 240, mods: [mod('damageTaken', 'more', -0.2)] },
    ],
    leveling: { perLevel: [mod('healPower', 'increased', 0.08)] },
  },

  last_rites_sanctuary: {
    id: 'last_rites_sanctuary', name: 'Last Rites: Sanctuary Toll', noDrop: true,
    description: 'Release a consecrated shockwave that stuns enemies while healing nearby allies for 25% of maximum life and cleansing 2 afflictions.',
    tags: ['spell', 'heal', 'aoe', 'physical', 'ultimate'], color: '#e07878',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [50, 80] },
    delivery: { type: 'nova', radius: 196 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'stun', chance: 1 },
      { type: 'heal', pctMax: 0.25 },
      { type: 'cleanse', count: 2 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.1), mod('healPower', 'increased', 0.06)] },
  },

  // =========================================================================
  // 1. ZENITH CATACLYSM — First native Overcharge player Ultimate
  // =========================================================================

  zenith_cataclysm: {
    tree: ULTIMATE_TREES.zenith_cataclysm,
    id: 'zenith_cataclysm', name: 'Zenith Cataclysm',
    description: 'Hold to overcharge up to 4 astral limit stages (0.55 seconds per stage), gaining'
      + ' 45% more damage and 18% larger area per banked stage, then unleash a searing cosmic ray'
      + ' of fire and lightning. Releasing within 0.24 seconds of banking a stage triggers a Spark'
      + ' for 50% more damage.',
    tags: ['spell', 'fire', 'lightning', 'aoe', 'ultimate'], color: '#ffd468',
    manaCost: 35, cooldown: 70, useTime: 0.55,
    castMode: 'overcharge',
    overcharge: {
      stages: 4, time: 0.55, perStage: 0.45, aoePerStage: 0.18,
      window: 0.24, windowBonus: 0.5, costPerStage: 0.35,
    },
    baseDamage: { fire: [42, 68], lightning: [42, 68] },
    delivery: { type: 'cone', range: 440, arcDeg: 16, beamFx: true },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'burn', chance: 0.5, magnitude: 0.5 },
      { type: 'status', status: 'shock', chance: 0.5 },
    ],
    ultimate: { style: 'eclipse', sub: 'hold past the fourth seal' },
    requirements: { intelligence: 24, willpower: 16 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 400, weight: 4, keepDistance: 250 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 2. GLASS CATHEDRAL — First innate frameBounce + Sealed Horizon Ultimate
  // =========================================================================

  glass_cathedral: {
    tree: ULTIMATE_TREES.glass_cathedral,
    id: 'glass_cathedral', name: 'Glass Cathedral',
    description: 'Seal the edge of your vision for 5 seconds and loose a fan of 7 piercing crystal'
      + ' lances of cold and lightning that rebound up to 4 times off the edge of your vision,'
      + ' carving repeatedly through every enemy inside.',
    tags: ['spell', 'projectile', 'cold', 'lightning', 'aoe', 'duration', 'ultimate'], color: '#a8ecff',
    manaCost: 55, cooldown: 65, useTime: 0.25,
    baseDamage: { cold: [18, 30], lightning: [18, 30] },
    delivery: {
      type: 'projectile', speed: 680, radius: 9, range: 1600,
      count: 7, spreadDeg: 40, pierce: 99,
      trajectory: { frameBounce: 4 },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'chill', chance: 0.45 },
      { type: 'status', status: 'shock', chance: 0.35 },
    ],
    followUp: { skillId: 'glass_cathedral_seal', delay: 0 },
    ultimate: { sub: 'where sight ends, the blades turn back' },
    requirements: { finesse: 24, intelligence: 16 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 460, weight: 4, keepDistance: 260 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  glass_cathedral_seal: {
    id: 'glass_cathedral_seal', name: 'Glass Cathedral: Sealed Horizon', noDrop: true,
    description: 'Freeze the governing edge of your vision in place for 5 seconds.',
    tags: ['spell', 'buff', 'duration', 'ultimate'], color: '#a8ecff',
    manaCost: 0, cooldown: 0, useTime: 0,
    delivery: { type: 'self' },
    effects: [{ type: 'status', status: 'sealed_horizon', chance: 1 }],
  },

  // =========================================================================
  // 3. SOVEREIGN METEOR — Momentum-gauged Fourth-Wall Carom Ultimate
  // =========================================================================

  sovereign_meteor: {
    tree: ULTIMATE_TREES.sovereign_meteor,
    id: 'sovereign_meteor', name: 'Sovereign Meteor',
    description: 'Build Momentum from hits and kills (24 to launch, or cast early from 6). Seal'
      + ' the edge of your vision for 3.6 seconds and hurl yourself as a blazing iron meteor that'
      + ' ricochets off walls and the edge of your vision, gaining speed and damage with every'
      + ' rebound up to 7 stacks while blasting enemies in your path.',
    tags: ['attack', 'melee', 'movement', 'physical', 'fire', 'aoe', 'duration', 'ultimate'], color: '#ff9642',
    manaCost: 30, cooldown: 0, useTime: 0.25,
    baseDamage: { physical: [24, 38], fire: [16, 26] },
    delivery: {
      type: 'carom', speed: 1020, duration: 3.6, rehit: 0.3,
      bounceSpeedPct: 0.14, bounceDamagePct: 0.18, maxBounceStacks: 7,
      blastRadius: 66, magnetArcRad: 0.38,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'stun', chance: 0.35 },
      { type: 'knockback', strength: 90 },
    ],
    gauge: {
      need: 24, unit: 'momentum', lockoutSec: 8,
      feeds: [{ on: 'hit', amount: 1 }, { on: 'kill', amount: 3 }],
      partial: { minFrac: 0.25, floorPower: 0.35 },
    },
    ultimate: { holdSec: 0, sub: 'become the falling star' },
    requirements: { fortitude: 22, strength: 18 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 400, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 4. CRIMSON DELUGE — Multi-Ailment DamagePool Reservoir Ultimate
  // =========================================================================

  crimson_deluge: {
    tree: ULTIMATE_TREES.crimson_deluge,
    id: 'crimson_deluge', name: 'Crimson Deluge',
    description: 'Passively banks 100% of bleed, poison, and decay payloads applied and 30% of'
      + ' physical and chaos hit damage dealt (up to 1,400; minimum 150 to activate). Unleash'
      + ' the entire reservoir around you for 150% of banked damage as chaos.',
    tags: ['spell', 'chaos', 'aoe', 'ultimate'], color: '#d83a62',
    manaCost: 35, cooldown: 50, useTime: 0.4,
    pool: {
      id: 'ichor', cap: 1400, min: 150, damageType: 'chaos',
      fromDot: { bleed: 1, poison: 1, decay: 1 },
      fromDamage: { physical: 0.3, chaos: 0.3 },
      release: { mode: 'burst', radius: 238, ratio: 1.5 },
    },
    delivery: { type: 'self' },
    effects: [],
    ultimate: { style: 'eclipse', sub: 'every drop accounted for' },
    requirements: { finesse: 22, wisdom: 18 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 210, weight: 4 },
    leveling: { perLevel: [mod('poolCap', 'increased', 0.1), mod('damage', 'increased', 0.08)] },
  },

  // =========================================================================
  // 5. COURT OF ASHES — Delayed Doom Fuse + Triple Ailment Rupture Ultimate
  // =========================================================================

  court_of_ashes: {
    tree: ULTIMATE_TREES.court_of_ashes,
    id: 'court_of_ashes', name: 'Court of Ashes',
    description: 'Stamp a 196-radius execution court at the target area with a 2.5-second Doom'
      + ' Fuse. When the fuse expires, deal heavy physical and fire damage based on your live'
      + ' stats, inflict Scalded, Burn, and Bleed with 50% upfront DoT rupture, and detonate'
      + ' 85% of stacked Scald on enemies hit for 150% burst damage.',
    tags: ['spell', 'physical', 'fire', 'aoe', 'duration', 'ultimate'], color: '#ff6e48',
    manaCost: 55, cooldown: 65, useTime: 0.55,
    baseDamage: { physical: [38, 58], fire: [38, 58] },
    innateMods: [mod('dotRupture', 'flat', 0.5)],
    fuse: { delay: 2.5, tell: 'numbered…' },
    delivery: { type: 'ground', radius: 196, castRange: 440, occlusion: 'free' },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'scalded', chance: 1, magnitude: 1.0 },
      { type: 'status', status: 'burn', chance: 0.6, magnitude: 0.6 },
      { type: 'status', status: 'bleed', chance: 0.6, magnitude: 0.6 },
      { type: 'rupture', status: 'scalded', fraction: 0.85, mul: 1.5 },
    ],
    ultimate: { sub: 'ash pays in full' },
    requirements: { prowess: 22, finesse: 18 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 400, weight: 4, keepDistance: 240 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 6. FOREST OF IRON — Impale Storm + Mass Battlefield Extraction Ultimate
  // =========================================================================

  forest_of_iron: {
    tree: ULTIMATE_TREES.forest_of_iron,
    id: 'forest_of_iron', name: 'Forest of Iron',
    description: 'Rain 18 barbed sky-pikes onto enemies near the target area, dealing physical'
      + ' damage and impaling targets for 60% of physical damage dealt. When the rain finishes,'
      + ' rip every lodged spear from enemies within 380 range for 150% stored impale damage and'
      + ' recall piercing shafts back to your hand.',
    tags: ['attack', 'javelin', 'physical', 'aoe', 'storm', 'ultimate'], color: '#c4d0e0',
    manaCost: 50, cooldown: 70, useTime: 0.55,
    baseDamage: { physical: [22, 36] },
    innateMods: [mod('impalePower', 'flat', 0.6)],
    delivery: {
      type: 'storm', count: 18, interval: 0.06, areaRadius: 162, hitRadius: 34,
      castRange: 480, atEnemies: true, scatter: 16, occlusion: 'free',
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'bleed', chance: 0.35, magnitude: 0.35 },
    ],
    followUp: { skillId: 'forest_of_iron_reap', delay: 1.45 },
    ultimate: { sub: 'plant the sky, harvest the iron' },
    requirements: { dexterity: 22, prowess: 20 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 440, weight: 4, keepDistance: 260 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  forest_of_iron_reap: {
    id: 'forest_of_iron_reap', name: 'Forest of Iron: Great Wrench', noDrop: true,
    description: 'Wrench all impaled spears from enemies within 380 range for 150% stored damage and recall piercing shafts home.',
    tags: ['attack', 'physical', 'aoe', 'instant', 'ultimate'], color: '#c4d0e0',
    manaCost: 0, cooldown: 0, useTime: 0,
    delivery: { type: 'self' },
    effects: [{ type: 'recallImpales', radius: 380, damageScale: 1.5, spearShare: 0.75 }],
    leveling: { perLevel: [mod('aoeRadius', 'increased', 0.04)] },
  },

  forest_of_iron_thicket: {
    id: 'forest_of_iron_thicket', name: 'Forest of Iron: Razor Thicket', noDrop: true,
    description: 'Blanket the target area in embedded iron pikes for 5 seconds, dealing physical damage over time and slowing enemies.',
    tags: ['attack', 'physical', 'aoe', 'duration', 'ultimate'], color: '#9aaaba',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [14, 22] },
    delivery: {
      type: 'ground', radius: 162, castRange: 520, occlusion: 'free',
      lingerDuration: 5, tickInterval: 0.5,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'mired', chance: 0.6 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.1)] },
  },

  // =========================================================================
  // 7. TECTONIC VERDICT — Closing Fault-Line Fissure + AoE Poise Reap Ultimate
  // =========================================================================

  tectonic_verdict: {
    tree: ULTIMATE_TREES.tectonic_verdict,
    id: 'tectonic_verdict', name: 'Tectonic Verdict',
    description: 'Slam the earth to tear a 380-length fault-line that deals massive poise damage,'
      + ' inflicts Sundered and Stun, and snaps shut 0.85 seconds later for 115% damage. Against'
      + ' poise-broken enemies, both strikes deal bonus flat physical damage equal to 220% of the'
      + ' target’s maximum poise.',
    tags: ['attack', 'melee', 'physical', 'aoe', 'fissure', 'ultimate'], color: '#d88a4a',
    manaCost: 50, cooldown: 65, useTime: 0.65,
    baseDamage: { physical: [44, 70] },
    innateMods: [mod('poiseDamage', 'more', 1.2)],
    poiseReap: { mult: 2.2 },
    delivery: {
      type: 'ground', radius: 54, castRange: 140, delay: 0.12,
      tickInterval: 0.5,
      fissure: { length: 380, speed: 620, close: { delay: 0.85, damageScale: 1.15 } },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'sundered', chance: 1 },
      { type: 'status', status: 'stun', chance: 0.65 },
    ],
    ultimate: { style: 'sunder', sub: 'the bedrock passes sentence' },
    requirements: { strength: 22, fortitude: 20 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 300, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 8. OSSUARY APOTHEOSIS — Channeled Grand Amalgam Colossus Ultimate
  // =========================================================================

  ossuary_apotheosis: {
    tree: ULTIMATE_TREES.ossuary_apotheosis,
    recoveryCues: { arrive: { motion: 'condense', ground: 'flesh' } },
    id: 'ossuary_apotheosis', name: 'Ossuary Apotheosis',
    description: 'Channel while stationary to devour nearby friendly minions within 240 range'
      + ' (up to 12), then release to fuse them into a towering Ossuary Leviathan for 28 seconds'
      + ' that gains 22% more damage, 28% more life, and 10% increased size per minion fused.',
    tags: ['spell', 'chaos', 'summon', 'minion', 'channel', 'duration', 'ultimate'], color: '#b878a8',
    manaCost: 12, cooldown: 85, useTime: 0,
    castMode: 'channel',
    channel: { interval: 0.3, windup: 0.18, move: 'immobile', trackAim: false, cooldownOnEnd: true },
    amalgam: {
      radius: 240, monsterId: 'ult_ossuary_leviathan', cap: 12,
      perMinion: { size: 0.1, damage: 0.22, life: 0.28 },
      duration: 28,
    },
    delivery: { type: 'self' },
    effects: [],
    ultimate: {
      style: 'eclipse', sub: 'many graves, one spine',
      avatarDefId: 'ult_ossuary_leviathan',
    },
    requirements: { wisdom: 26, willpower: 14 },
    minDropLevel: 14, dropWeight: 8,
    ai: { range: 220, weight: 4 },
    leveling: { perLevel: [mod('minionDamage', 'increased', 0.12), mod('minionLife', 'increased', 0.12)] },
  },

  // =========================================================================
  // 9. BROOD ECLIPSE — Owned Lite-Tier Swarm Deluge Ultimate
  // =========================================================================

  brood_eclipse: {
    tree: ULTIMATE_TREES.brood_eclipse,
    id: 'brood_eclipse', name: 'Brood Eclipse',
    description: 'Tear open a ravenous brood-chasm at the target area for 5 seconds that deals'
      + ' chaos damage over time, pours 14 to 18 owned Husk Swarmers onto the field, commands'
      + ' your active swarms to converge on the chasm, and grants Brood Frenzy (+30% minion'
      + ' haste and movement speed for 8 seconds).',
    tags: ['spell', 'chaos', 'minion', 'aoe', 'duration', 'ultimate'], color: '#9ac858',
    manaCost: 55, cooldown: 65, useTime: 0.6,
    baseDamage: { chaos: [12, 20] },
    delivery: {
      type: 'ground', radius: 122, castRange: 440, occlusion: 'free',
      delay: 0.2, lingerDuration: 5, tickInterval: 0.5,
    },
    effects: [
      { type: 'damage' },
      { type: 'litePour', monsterId: 'husk_swarmer', count: [14, 18], scatter: 68, owned: true },
      { type: 'throngDirect' },
      {
        type: 'buff', id: 'be_brood_frenzy', duration: 8, affects: 'minions',
        mods: [mod('minionHaste', 'increased', 0.3), mod('minionMoveSpeed', 'increased', 0.3)],
      },
    ],
    throng: {
      monsterId: 'husk_swarmer', cap: 18,
      sources: [{ kind: 'onKill', chance: 0.25 }],
      tier: 'lite',
    },
    ultimate: { sub: 'the earth opens its hives' },
    requirements: { wisdom: 22, charisma: 18 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 400, weight: 4, keepDistance: 240 },
    leveling: { perLevel: [mod('damage', 'increased', 0.1), mod('minionDamage', 'increased', 0.1)] },
  },

  // =========================================================================
  // 10. MARTYR'S LEDGER — Room-Wide Taunt + Sovereign Iron Ward Ultimate
  // =========================================================================

  martyrs_ledger: {
    tree: ULTIMATE_TREES.martyrs_ledger,
    id: 'martyrs_ledger', name: "Martyr's Ledger",
    description: 'Taunt all nearby enemies while sheathing yourself in Sovereign Iron for 6'
      + ' seconds: heal 20% of maximum life, take 55% less damage, and store all damage still'
      + ' taken (up to 1,500), detonating 200% of the stored amount as physical damage in a'
      + ' 225 radius when the ward expires.',
    tags: ['spell', 'buff', 'physical', 'aoe', 'duration', 'instant', 'ultimate'], color: '#e2c898',
    manaCost: 35, cooldown: 70, useTime: 0,
    reflex: true,
    delivery: { type: 'self' },
    effects: [
      { type: 'heal', pctMax: 0.2 },
      { type: 'ironWard', duration: 6, reduce: 0.55, ratio: 2.0, cap: 1500, radius: 225 },
    ],
    followUp: { skillId: 'martyrs_ledger_taunt', delay: 0.05 },
    ultimate: { sub: 'strike me, and sign your name' },
    requirements: { fortitude: 24, charisma: 16 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 200, weight: 4 },
    leveling: { perLevel: [mod('poolCap', 'increased', 0.1), mod('healPower', 'increased', 0.06)] },
  },

  martyrs_ledger_taunt: {
    id: 'martyrs_ledger_taunt', name: "Martyr's Ledger: Summons", noDrop: true,
    description: 'Compel nearby enemies within 240 range to attack you and weaken their blows.',
    tags: ['spell', 'warcry', 'aoe', 'ultimate'], color: '#e2c898',
    manaCost: 0, cooldown: 0, useTime: 0,
    delivery: { type: 'nova', radius: 240, affects: 'enemies' },
    effects: [
      { type: 'status', status: 'taunted', chance: 1 },
      { type: 'status', status: 'weaken', chance: 0.5 },
    ],
  },

  // =========================================================================
  // 11. SUPREME INDICTMENT — Living Writ + Grand Foreclosure Ultimate
  // =========================================================================

  supreme_indictment: {
    tree: ULTIMATE_TREES.supreme_indictment,
    id: 'supreme_indictment', name: 'Supreme Indictment',
    description: 'Inscribe a Sovereign Arraignment Writ onto the target court that binds to'
      + ' enemies for 8 seconds, tolling rapidly to build indictment stages before detonating'
      + ' heavy physical and lightning verdicts, then immediately triggers Grand Foreclosure'
      + ' across all of your active Writs for 185% toll damage and 65% duration renewal.',
    tags: ['spell', 'writ', 'physical', 'lightning', 'aoe', 'duration', 'ultimate'], color: '#f0d4ff',
    manaCost: 55, cooldown: 60, useTime: 0.5,
    baseDamage: { physical: [18, 28], lightning: [18, 28] },
    delivery: { type: 'ground', radius: 108, castRange: 480, occlusion: 'free' },
    writ: {
      interval: 0.35, boundDuration: 8, unboundDuration: 8,
      bindRadius: 170, passRadius: 250,
      mode: { kind: 'ramp', radius: 116, maxStages: 5, stageBonus: 0.45, burstScale: 1.85, hostMult: 1.5 },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'exposed', chance: 0.6 },
    ],
    followUp: { skillId: 'supreme_indictment_foreclose', delay: 0.35 },
    ultimate: { sub: 'the high court is in session' },
    requirements: { willpower: 22, charisma: 20 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 440, weight: 4, keepDistance: 260 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  supreme_indictment_foreclose: {
    id: 'supreme_indictment_foreclose', name: 'Supreme Indictment: Grand Foreclosure', noDrop: true,
    description: 'Snap all active Writs into a ring around you, firing a 185% toll burst and restoring 65% of their duration.',
    tags: ['spell', 'writ', 'aoe', 'instant', 'ultimate'], color: '#f0d4ff',
    manaCost: 0, cooldown: 0, useTime: 0,
    delivery: { type: 'self' },
    effects: [{ type: 'writRevoke', refreshFraction: 0.65, triggerPulse: 1.85 }],
  },

  // =========================================================================
  // 12. GRAND ORRERY — Dual Optical Convergence + Bone Armature Finale
  // =========================================================================

  grand_orrery: {
    tree: ULTIMATE_TREES.grand_orrery,
    id: 'grand_orrery', name: 'Grand Orrery',
    description: 'Conjure a blazing celestial orrery at the target court for 4 seconds that'
      + ' burns and exposes enemies while commanding every active Optical Apparatus within 560'
      + ' range to fire 220%-scale convergent rays AND every active Bone Armature within 560'
      + ' range to unleash a 220%-scale razor pirouette.',
    tags: ['spell', 'optic', 'armature', 'fire', 'lightning', 'aoe', 'duration', 'ultimate'], color: '#ffe898',
    manaCost: 60, cooldown: 65, useTime: 0.55,
    baseDamage: { fire: [22, 36], lightning: [22, 36] },
    delivery: {
      type: 'ground', radius: 130, castRange: 520, occlusion: 'free',
      lingerDuration: 4, tickInterval: 0.4,
    },
    effects: [
      { type: 'damage' },
      { type: 'opticConvergence', range: 560, damageScale: 2.2, focusRadius: 130 },
      { type: 'armatureCommand', mode: 'pirouette', range: 560, damageScale: 2.2, burstRadius: 130 },
      { type: 'status', status: 'burn', chance: 0.5, magnitude: 0.5 },
      { type: 'status', status: 'exposed', chance: 0.65 },
    ],
    ultimate: { style: 'eclipse', sub: 'every lens, every wire, aligned' },
    requirements: { intelligence: 20, finesse: 18, charisma: 14 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 460, weight: 4, keepDistance: 260 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },
};

export const ULTIMATE_PASS1_FORMS: Record<string, MonsterDef> = {
  ult_solar_archon: {
    id: 'ult_solar_archon', name: 'the Solar Archon',
    color: '#ffe078', shape: 'diamond', radius: 18, material: 'ethereal',
    look: 'spirit', adorn: 'wings',
    base: {
      life: 390, moveSpeed: 170, accuracy: 165, armor: 25,
      energyShield: 180, mana: 280, manaRegen: 18,
    },
    mods: [
      mod('damage', 'increased', 0.42),
      mod('castSpeed', 'increased', 0.3),
      mod('damageTaken', 'more', -0.15),
    ],
    skills: ['seraph_lance', 'chain_lightning', 'meteor_storm'],
    xp: 0,
    levitates: true,
    noBestiary: true, noNemesis: true,
  },

  ult_ravenous_husk: {
    id: 'ult_ravenous_husk', name: 'the Ravenous Husk',
    color: '#d84848', shape: 'star', radius: 20, material: 'flesh',
    look: 'brute', adorn: 'horns',
    base: {
      life: 540, moveSpeed: 175, accuracy: 165, armor: 55,
      energyShield: 60, mana: 180, manaRegen: 12,
    },
    mods: [
      mod('damage', 'increased', 0.45),
      mod('attackSpeed', 'increased', 0.28),
      mod('lifeLeech', 'flat', 0.08),
      mod('damageTaken', 'more', -0.22),
    ],
    skills: ['cleave', 'crushing_leap', 'ground_slam'],
    xp: 0,
    noBestiary: true, noNemesis: true,
  },

  ult_ossuary_leviathan: {
    id: 'ult_ossuary_leviathan', name: 'Ossuary Leviathan',
    color: '#c898c0', shape: 'hexagon', radius: 26, material: 'bone',
    look: 'amalgam_stitched', adorn: 'horns',
    base: {
      life: 360, moveSpeed: 138, accuracy: 145, armor: 45,
      mana: 200, manaRegen: 12,
    },
    mods: [
      mod('chaosRes', 'flat', 0.45),
      mod('damageTaken', 'more', -0.15),
    ],
    skills: ['cleave', 'ground_slam', 'bonespray'],
    brain: { type: 'juggernaut', enrage: 0.35 },
    boss: true,
    xp: 0,
    faction: 'amalgam',
    scaling: { life: { incPerLevel: 0.14 } },
    detection: 1.3,
    noBestiary: true, noNemesis: true,
  },

  ult_choir_seraph: {
    id: 'ult_choir_seraph', name: 'Choir Seraph',
    color: '#f4d898', shape: 'diamond', radius: 22, material: 'ethereal',
    look: 'spirit', adorn: 'wings',
    base: {
      life: 280, moveSpeed: 155, accuracy: 160, armor: 25,
      energyShield: 140, mana: 260, manaRegen: 16,
    },
    mods: [
      mod('fireRes', 'flat', 0.4),
      mod('lightningRes', 'flat', 0.4),
      mod('castSpeed', 'increased', 0.25),
    ],
    skills: ['seraph_lance', 'chain_lightning', 'meteor_storm'],
    brain: { type: 'caster' },
    boss: true,
    xp: 0,
    levitates: true,
    faction: 'amalgam',
    scaling: { life: { incPerLevel: 0.12 } },
    detection: 1.35,
    noBestiary: true, noNemesis: true,
  },
};
