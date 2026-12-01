// ---------------------------------------------------------------------------
// ELITE AFFIX CATALOG — 54 visual-first mechanics across 5 categorized slots
// and Levels 1 → 80+ (debut-surging over 18 levels, then evergreen-tapering).
// ---------------------------------------------------------------------------

import './satellites';
import './auroras';
import './guardians';
import './creepers';
import { mod } from '../engine/stats';
import { satelliteCountStat } from '../engine/satelliteSpec';
import { auroraCapacityStat } from '../engine/auroraSpec';
import { guardianCountStat } from '../engine/guardianSpec';
import { creeperCountStat } from '../engine/creeperSpec';
import type { EliteAffixDef } from '../engine/eliteAffixes';

export const ELITE_AFFIX_CFG = {
  engageRadius: 740,
  debutSpan: 18,
  debutMult: 3.5,
  evergreenMult: 1.2,
} as const;

export const ELITE_AFFIXES: Record<string, EliteAffixDef> = {
  // =========================================================================
  // SLOT A1 — LONE MONSTROSITY SIGNATURES (16 affixes · spawns solo, n = 1)
  // =========================================================================
  iron_orbit: {
    id: 'iron_orbit', name: 'Iron-Wreathed', slot: 'signature', paradigm: 'Pocket',
    minLevel: 1, weight: 10, color: '#c5c9d2', bossSafe: true,
    hint: 'Two hollow iron satellites orbit at close range; step inside the inner pocket or fight past their rim.',
    mods: [mod(satelliteCountStat('iron_wake'), 'flat', 2)],
  },
  mortar_barrage: {
    id: 'mortar_barrage', name: 'Bombardier', slot: 'signature', paradigm: 'Pocket',
    minLevel: 1, weight: 10, color: '#ff944d', bossSafe: true,
    hint: 'Carries a cinder satellite and lobs three-ring mortar salvos into fixed ground marks at range.',
    mods: [mod(satelliteCountStat('cinder_wake'), 'flat', 1)],
    cycle: { kind: 'mortar', cooldown: 6.8, initialDelay: 2.2, warning: 1.25, range: 440, radius: 52, count: 3, skill: 'elite_mortar_shell' },
  },
  bull_rush: {
    id: 'bull_rush', name: 'Stampeding', slot: 'signature', paradigm: 'Angle',
    minLevel: 2, weight: 10, color: '#e0a96d', bossSafe: false, excludeStationary: true,
    hint: 'Scrapes a linear charge lane before lunging; baiting the rush into solid stone stuns it.',
    cycle: { kind: 'rush', cooldown: 7.0, initialDelay: 2.8, warning: 1.2, range: 300, radius: 40, skill: 'elite_bull_rush' },
  },
  frost_wake: {
    id: 'frost_wake', name: 'Rime-Trailed', slot: 'signature', paradigm: 'Footing',
    minLevel: 4, weight: 10, color: '#9ee6ff', bossSafe: true, excludeStationary: true,
    hint: 'Fires rime needles and sheds lingering frost pools along its stride.',
    mods: [mod(satelliteCountStat('rime_wake'), 'flat', 1)],
    wake: { skill: 'elite_frost_trail', everyDist: 38 },
  },
  thunder_obelisk: {
    id: 'thunder_obelisk', name: 'Storm-Pylon', slot: 'signature', paradigm: 'Props',
    minLevel: 7, weight: 10, color: '#7cc8ff', bossSafe: true,
    hint: 'Plants a destructible storm rod and channels a warned lightning arc back to itself.',
    mods: [mod(satelliteCountStat('storm_wake'), 'flat', 1)],
    cycle: { kind: 'pylon', cooldown: 8.5, initialDelay: 2.4, warning: 1.5, range: 420, plies: 3, skill: 'elite_storm_pylon_arc' },
  },
  barrow_host: {
    id: 'barrow_host', name: 'Barrow-Kept', slot: 'signature', paradigm: 'Footing',
    minLevel: 10, weight: 9, color: '#b9c88a', bossSafe: true,
    hint: 'Two burrowing creepers hunt nearby prey and erupt beneath them unless kited past their leash.',
    mods: [mod(creeperCountStat('barrow'), 'flat', 2)],
  },
  eye_of_the_storm: {
    id: 'eye_of_the_storm', name: 'Tempest-Eye', slot: 'signature', paradigm: 'Pocket',
    minLevel: 14, weight: 10, color: '#9cd8f0', bossSafe: true,
    hint: 'Channels a howling outer gale that spares the calm inner eye right beside it.',
    cycle: { kind: 'ring', cooldown: 8.0, initialDelay: 3.0, warning: 1.6, range: 360, radius: 210, innerRadius: 95, skill: 'elite_tempest_eye' },
  },
  pall_shroud: {
    id: 'pall_shroud', name: 'Pall-Bearer', slot: 'signature', paradigm: 'Pocket',
    minLevel: 18, weight: 9, color: '#b8b8ec', bossSafe: true,
    hint: 'Wears a replenishing ring of pale chaos bubbles that cascade outward when approached.',
    mods: [mod(auroraCapacityStat('pall'), 'flat', 8)],
  },
  sniper_deadlock: {
    id: 'sniper_deadlock', name: 'Deadlock', slot: 'signature', paradigm: 'LoS',
    minLevel: 23, weight: 10, color: '#ffd978', bossSafe: true,
    hint: 'Paints a golden sight-beam before loosing an exposing lance; break line of sight behind cover.',
    cycle: { kind: 'sniper', cooldown: 7.5, initialDelay: 2.8, warning: 1.65, range: 480, skill: 'elite_sniper_lance' },
  },
  prism_spindle: {
    id: 'prism_spindle', name: 'Prism-Spindle', slot: 'signature', paradigm: 'Pocket',
    minLevel: 28, weight: 10, color: '#d896ff', bossSafe: true,
    hint: 'Plants a crystal hub whose three rotating chaos beams clip cleanly against walls.',
    cycle: { kind: 'spindle', cooldown: 9.0, initialDelay: 2.8, warning: 1.5, range: 400, radius: 145, duration: 6.0, spokes: 3, turnSpeed: 0.78, tick: 0.45, skill: 'elite_prism_spoke' },
  },
  contested_shrine: {
    id: 'contested_shrine', name: 'Usurper', slot: 'signature', paradigm: 'Props',
    minLevel: 34, weight: 9, color: '#f5cb5c', bossSafe: true,
    hint: 'Calls down a contested dominion circle; stand inside to claim its haste and power before the elite does.',
    cycle: { kind: 'shrine', cooldown: 11.0, initialDelay: 3.2, warning: 0.5, range: 420, radius: 85, duration: 2.4 },
  },
  vortex_well: {
    id: 'vortex_well', name: 'Graviton', slot: 'signature', paradigm: 'Footing',
    minLevel: 40, weight: 10, color: '#c89b54', bossSafe: false,
    hint: 'Draws nearby foes inward with a warned gravity ripple, then slams its inner core.',
    cycle: { kind: 'graviton', cooldown: 9.5, initialDelay: 3.4, warning: 1.4, range: 320, radius: 210, innerRadius: 95, skill: 'elite_graviton_slam' },
  },
  phase_stalker: {
    id: 'phase_stalker', name: 'Phase-Stalker', slot: 'signature', paradigm: 'Angle',
    minLevel: 48, weight: 9, color: '#8fd3ff', bossSafe: false, excludeStationary: true,
    hint: 'Marks a rift behind distant prey before blinking through with a brief arrival recovery beat.',
    cycle: { kind: 'blink', cooldown: 7.5, initialDelay: 2.8, warning: 0.75, range: 460 },
  },
  medusa_glare: {
    id: 'medusa_glare', name: 'Stone-Gaze', slot: 'signature', paradigm: 'LoS',
    minLevel: 56, weight: 9, color: '#d4d896', bossSafe: true,
    hint: 'Flares a blinding eye; turn your facing away or step behind cover before the flash petrifies.',
    cycle: { kind: 'gaze', cooldown: 9.0, initialDelay: 3.5, warning: 1.5, range: 360, skill: 'elite_stone_gaze' },
  },
  ricochet_crown: {
    id: 'ricochet_crown', name: 'Mirror-Shot', slot: 'signature', paradigm: 'LoS',
    minLevel: 66, weight: 9, color: '#b4e8ff', bossSafe: true,
    hint: 'Looses diamond fans that bank once off stone walls and the edge of the screen.',
    cycle: { kind: 'ricochet', cooldown: 5.8, initialDelay: 2.2, warning: 0.3, range: 440, count: 3, skill: 'elite_mirror_shard' },
  },
  chrono_wake: {
    id: 'chrono_wake', name: 'Echo-Strider', slot: 'signature', paradigm: 'Pocket',
    minLevel: 78, weight: 9, color: '#7ce8e0', bossSafe: false, excludeStationary: true,
    hint: 'Leaves temporal afterimages along its path that detonate a beat after it passes.',
    cycle: { kind: 'chronoWake', cooldown: 2.2, initialDelay: 1.8, warning: 1.6, range: 420, radius: 62, skill: 'elite_chrono_echo' },
  },

  // =========================================================================
  // SLOT A2 — COMMANDER / RETINUE SIGNATURES (10 affixes · spawns +2–5 kin)
  // =========================================================================
  banner_lord: {
    id: 'banner_lord', name: 'Banner-Lord', slot: 'commander', paradigm: 'Social',
    minLevel: 1, weight: 9, color: '#e8c66a',
    hint: 'Rallies bound followers with golden banner swells while standing unwarded itself.',
    commander: {
      retinueCount: [3, 3], radius: 340, linkStyle: 'banner',
      followerMods: [
        mod('moveSpeed', 'increased', 0.2),
        mod('attackSpeed', 'increased', 0.16),
        mod('damageTaken', 'more', -0.25),
      ],
    },
  },
  soul_conduit: {
    id: 'soul_conduit', name: 'Soul-Bound', slot: 'commander', paradigm: 'Social',
    minLevel: 6, weight: 9, color: '#64b8ff',
    hint: 'Draws heavy protection from tethered soul-anchors until its retinue is slain or separated.',
    commander: {
      retinueCount: [2, 3], radius: 340, linkStyle: 'beam',
      leaderWardMods: [mod('damageTaken', 'more', -0.45)],
    },
  },
  shield_phalanx: {
    id: 'shield_phalanx', name: 'Phalanx-Captain', slot: 'commander', paradigm: 'Angle',
    minLevel: 12, weight: 8, color: '#9ab8d8',
    hint: 'Commands front-shielded bodyguards whose directional wards invite flanking or area strikes.',
    commander: {
      retinueCount: [3, 3], radius: 320, linkStyle: 'banner',
      followerShell: { side: 'front', arcDeg: 150, maxFrac: 0.55, regenDelay: 4.0, color: '#9ab8d8' },
    },
  },
  taskmaster: {
    id: 'taskmaster', name: 'Taskmaster', slot: 'commander', paradigm: 'Props',
    minLevel: 19, weight: 8, color: '#e25b5b',
    hint: 'When wounded, channels a crimson cord to devour a living follower for life and haste.',
    commander: {
      retinueCount: [4, 4], radius: 360, linkStyle: 'chain',
      devour: {
        belowLife: 0.7, cooldown: 9.0, warning: 1.8, range: 320, healFrac: 0.2,
        buffMods: [mod('attackSpeed', 'increased', 0.25), mod('moveSpeed', 'increased', 0.2)],
        buffSec: 6.0,
      },
    },
  },
  pack_houndmaster: {
    id: 'pack_houndmaster', name: 'Houndmaster', slot: 'commander', paradigm: 'Tethers',
    minLevel: 26, weight: 8, color: '#d8a45c', excludeStationary: true,
    hint: 'Holds swift kin on physical leashes; felling the master snaps the cords and scatters the hounds in fear.',
    commander: {
      retinueCount: [2, 3], radius: 300, linkStyle: 'chain',
      followerMods: [mod('moveSpeed', 'increased', 0.22), mod('attackSpeed', 'increased', 0.18)],
      tether: { maxLen: 185, panicOnLeaderDeath: true },
    },
  },
  death_caller: {
    id: 'death_caller', name: 'Death-Caller', slot: 'commander', paradigm: 'Props',
    minLevel: 35, weight: 8, color: '#9ed8b8',
    hint: 'Channels pale cords to raise fallen retinue corpses unless interrupted or lured clear.',
    commander: {
      retinueCount: [3, 4], radius: 360, linkStyle: 'root',
      revive: { cooldown: 8.5, warning: 1.8, range: 340, lifeFrac: 0.65 },
    },
  },
  martyr_sworn: {
    id: 'martyr_sworn', name: 'Martyr-Sworn', slot: 'commander', paradigm: 'Tempo',
    minLevel: 45, weight: 8, color: '#ff785a',
    hint: 'Slain followers detonate after a clear tell and grant their master a decaying stack of fury.',
    commander: {
      retinueCount: [3, 4], radius: 360, linkStyle: 'beam',
      martyr: {
        warning: 1.35, radius: 85, skill: 'elite_martyr_blast',
        buffMods: [mod('attackSpeed', 'increased', 0.12), mod('moveSpeed', 'increased', 0.08)],
        buffSec: 8.0, maxStacks: 4,
      },
    },
  },
  living_artillery: {
    id: 'living_artillery', name: 'Fling-Master', slot: 'commander', paradigm: 'Physics',
    minLevel: 55, weight: 8, color: '#d89c60',
    hint: 'Hoists a bound retinue pawn and hurls it crashing into a marked landing ring.',
    commander: {
      retinueCount: [3, 4], radius: 340, linkStyle: 'chain',
      artillery: { cooldown: 7.5, warning: 1.4, range: 440, radius: 88, skill: 'elite_artillery_lob' },
    },
  },
  relay_chorus: {
    id: 'relay_chorus', name: 'Choir-Master', slot: 'commander', paradigm: 'Angle',
    minLevel: 68, weight: 8, color: '#d6a4ff',
    hint: 'Synchronizes resonance rings through every living retinue member; thin the choir to open safe ground.',
    commander: {
      retinueCount: [3, 3], radius: 360, linkStyle: 'beam',
      echoCast: { cooldown: 7.5, warning: 1.5, radius: 95, skill: 'elite_choir_echo' },
    },
  },
  usurper_throne: {
    id: 'usurper_throne', name: 'Heir-Bound', slot: 'commander', paradigm: 'Social',
    minLevel: 80, weight: 8, color: '#f2c14e',
    hint: 'Warded while its court lives, yet felling the monarch first passes half the crown to its healthiest heir.',
    commander: {
      retinueCount: [3, 4], radius: 360, linkStyle: 'banner',
      leaderWardMods: [mod('damageTaken', 'more', -0.35)],
      heir: {
        mods: [
          mod('life', 'more', 0.65),
          mod('damage', 'more', 0.22),
          mod('attackSpeed', 'increased', 0.2),
        ],
        healFrac: 0.5,
      },
    },
  },

  // =========================================================================
  // SLOT B — DEFENSIVE / BODY ARCHITECTURE (11 affixes · Lv 3 → Lv 72)
  // =========================================================================
  front_aegis: {
    id: 'front_aegis', name: 'Bulwark', slot: 'defense', paradigm: 'Angle',
    minLevel: 3, weight: 10, color: '#9abde0', bossSafe: false, excludeStationary: true,
    hint: 'Bears a heavy forward shield arc and turns slowly, exposing an unguarded flank behind.',
    shell: { side: 'front', arcDeg: 150, maxFrac: 0.65, regenDelay: 4.0, color: '#9abde0', turnMul: 0.68 },
  },
  graveglass_ward: {
    id: 'graveglass_ward', name: 'Glass-Kept', slot: 'defense', paradigm: 'Tempo',
    minLevel: 6, weight: 10, color: '#a7d8cc', bossSafe: true,
    hint: 'Three spectral panes intercept incoming projectiles one-for-one while melee and ground arts pass freely.',
    mods: [mod(guardianCountStat('graveglass'), 'flat', 3)],
  },
  plated_plies: {
    id: 'plated_plies', name: 'Carapaced', slot: 'defense', paradigm: 'Tempo',
    minLevel: 10, weight: 10, color: '#c8b89a', bossSafe: false,
    hint: 'Wears a four-ply outer shell stripped swiftly by rapid strikes and ailments.',
    plies: { count: 4, reformSec: 7.0 },
  },
  rear_carapace: {
    id: 'rear_carapace', name: 'Tortoise-Shell', slot: 'defense', paradigm: 'Angle',
    minLevel: 15, weight: 9, color: '#a8997c', bossSafe: false, excludeStationary: true,
    hint: 'Armored across its backplate against parting shots, leaving its jaw open when faced head-on.',
    shell: { side: 'rear', arcDeg: 170, maxFrac: 0.7, regenDelay: 4.0, color: '#a8997c' },
  },
  basking_scales: {
    id: 'basking_scales', name: 'Thermic', slot: 'defense', paradigm: 'Tempo',
    minLevel: 21, weight: 10, color: '#74b8ff', bossSafe: true,
    hint: 'Cycles between hardened cool scales and glowing overheated vents that take extra damage.',
    cycleState: {
      coolSec: 6.5, coolMods: [mod('damageTaken', 'more', -0.3)],
      hotSec: 5.0, hotMods: [mod('damageTaken', 'more', 0.25), mod('attackSpeed', 'increased', 0.22), mod('castSpeed', 'increased', 0.22)],
    },
  },
  dampening_dome: {
    id: 'dampening_dome', name: 'Dampening', slot: 'defense', paradigm: 'Pocket',
    minLevel: 28, weight: 10, color: '#7eb8ff', bossSafe: true,
    hint: 'Projects a shimmering dome that slows outside projectiles and blunts distant attacks; step inside for full damage.',
    dome: { radius: 160, outsideDmgMul: 0.6, projSlow: 0.5, color: '#7eb8ff' },
  },
  iron_poise: {
    id: 'iron_poise', name: 'Unstoppable', slot: 'defense', paradigm: 'Tempo',
    minLevel: 36, weight: 9, color: '#d2c6b2', bossSafe: false,
    hint: 'Shrugs crowd control behind a deep poise bar, then reels sundered once that poise breaks.',
    poise: { mult: 2.2, drBonus: 0.2, sunderVuln: 0.3, sunderSec: 3.5 },
  },
  attuned_hide: {
    id: 'attuned_hide', name: 'Chromatic', slot: 'defense', paradigm: 'Tempo',
    minLevel: 44, weight: 9, color: '#b8e0d2', bossSafe: true,
    hint: 'Tunes its hide to resist the element that struck it last until answered by another damage type.',
    tune: { resistBonus: 0.4 },
  },
  breathing_ward: {
    id: 'breathing_ward', name: 'Tidal-Shell', slot: 'defense', paradigm: 'Angle',
    minLevel: 54, weight: 9, color: '#78d8d0', bossSafe: true,
    hint: 'Its wrap-around shell breathes open and shut on a steady tide, exposing a wide gap at every ebb.',
    shell: { side: 'all', arcDeg: 230, maxFrac: 0.6, regenDelay: 4.5, color: '#78d8d0', breathe: { period: 4.5, minFrac: 0.35 } },
  },
  umbilical_totem: {
    id: 'umbilical_totem', name: 'Totem-Warded', slot: 'defense', paradigm: 'Props',
    minLevel: 64, weight: 9, color: '#7ee0a8', bossSafe: true,
    hint: 'Drinks steady mending from a planted three-ply totem; smashing the totem jolts the elite into a stun.',
    cycle: { kind: 'pylon', cooldown: 11.0, initialDelay: 2.0, warning: 0.5, range: 460, plies: 3, wardHealFrac: 0.045 },
  },
  eclipse_shroud: {
    id: 'eclipse_shroud', name: 'Shadow-Veiled', slot: 'defense', paradigm: 'Light',
    minLevel: 72, weight: 9, color: '#8f74d8', bossSafe: true,
    hint: 'Cloaked in dusk that blunts distant strikes unless fought inside lantern reach or lit by fire or shock.',
    dome: { radius: 180, outsideDmgMul: 0.65, litWaiver: true, color: '#8f74d8' },
  },

  // =========================================================================
  // SLOT C — REACTIVE / TEMPO / AFTERMATH (11 affixes · Lv 2 → Lv 74)
  // =========================================================================
  volatile_ember: {
    id: 'volatile_ember', name: 'Magma-Core', slot: 'reactive', paradigm: 'Pocket',
    minLevel: 1, weight: 10, color: '#ff7a3d', bossSafe: true,
    hint: 'Coalesces on death into a slow magma sphere that flares and detonates on contact.',
    deathBurst: {
      mode: 'orb', damageType: 'fire', damageFrac: 0.28, coalesce: 0.8,
      orbDuration: 2.8, orbSpeed: 105, orbTurn: 1.8, detonateOnContact: true, contactFuse: 0.35,
    },
  },
  rime_shatter: {
    id: 'rime_shatter', name: 'Hoarfrost', slot: 'reactive', paradigm: 'Pocket',
    minLevel: 5, weight: 10, color: '#a6ecff', bossSafe: true,
    hint: 'Releases a warned hoarfrost ring at half life and implodes in frost when slain.',
    threshold: { stepFrac: 0.5, warning: 1.1, radius: 105, skill: 'elite_hoarfrost_burst', mode: 'ring' },
    deathBurst: { mode: 'implode', damageType: 'cold', damageFrac: 0.24, radius: 95, coalesce: 0.9 },
  },
  thorn_vent: {
    id: 'thorn_vent', name: 'Spined', slot: 'reactive', paradigm: 'Tempo',
    minLevel: 8, weight: 10, color: '#c9b896', bossSafe: true,
    hint: 'Extends an armed spine-mantle that answers a landed blow with a narrow three-quill fan before retracting.',
    retaliate: { icd: 2.4, windup: 0.45, skill: 'elite_thorn_spike', count: 3, spread: 0.32 },
  },
  crushing_cadence: {
    id: 'crushing_cadence', name: 'Crushing', slot: 'reactive', paradigm: 'Pocket',
    minLevel: 12, weight: 10, color: '#f0c45a', bossSafe: true,
    hint: 'Builds a golden cadence halo and slams a telegraphed armor-shredding shockwave every third action.',
    cadence: { everyActions: 3, warning: 1.0, radius: 75, skill: 'elite_crushing_ring' },
  },
  tar_spoor: {
    id: 'tar_spoor', name: 'Mire-Blood', slot: 'reactive', paradigm: 'Footing',
    minLevel: 17, weight: 9, color: '#7d7260', bossSafe: true,
    hint: 'Splatters lingering mire pools whenever chunks of its life are carved away.',
    threshold: { stepFrac: 0.2, skill: 'elite_tar_pool', count: 2, mode: 'pool' },
  },
  crimson_siphon: {
    id: 'crimson_siphon', name: 'Sanguine', slot: 'reactive', paradigm: 'Tethers',
    minLevel: 24, weight: 9, color: '#e25266', bossSafe: true,
    hint: 'Latches a short-range blood cord onto nearby prey; step clear or stun to snap the drain.',
    siphon: { range: 145, breakRange: 160, tickSec: 0.75, skill: 'elite_crimson_siphon', healFrac: 0.025, cooldown: 4.5 },
  },
  berserk_slump: {
    id: 'berserk_slump', name: 'Overdriven', slot: 'reactive', paradigm: 'Tempo',
    minLevel: 32, weight: 9, color: '#ff5c5c', bossSafe: false,
    hint: 'Once bloodied, alternates between crimson frenzy surges and exhausted vulnerable slumps.',
    cycleState: {
      belowLife: 0.65,
      coolSec: 2.6, coolMods: [mod('moveSpeed', 'more', -0.4), mod('damageTaken', 'more', 0.25)],
      hotSec: 4.2, hotMods: [mod('moveSpeed', 'increased', 0.28), mod('attackSpeed', 'increased', 0.28)],
    },
  },
  counter_bell: {
    id: 'counter_bell', name: 'Mirror-Bell', slot: 'reactive', paradigm: 'Tempo',
    minLevel: 42, weight: 9, color: '#f2d47e', bossSafe: true,
    hint: 'Periodically raises a brief brass parry arc in front; hold fire for a beat or strike from behind.',
    retaliate: { icd: 0.5, windup: 0.25, skill: 'elite_mirror_bell', parryWindow: { every: 9.0, duration: 1.4, frontOnly: true } },
  },
  spark_shedder: {
    id: 'spark_shedder', name: 'Arc-Blood', slot: 'reactive', paradigm: 'Pocket',
    minLevel: 52, weight: 9, color: '#82d4ff', bossSafe: true,
    hint: 'Bleeds slow ball-lightning motes in three lanes across major wound thresholds.',
    threshold: { stepFrac: 0.15, skill: 'elite_arc_mote', count: 3, mode: 'projectile' },
  },
  cinder_bowling: {
    id: 'cinder_bowling', name: 'Cinder-Seed', slot: 'reactive', paradigm: 'Physics',
    minLevel: 62, weight: 9, color: '#ff7b3d', bossSafe: true,
    hint: 'Coughs an armed ember-sphere onto the floor; strike the sphere to punt its blast back into enemies.',
    billiards: { cooldown: 8.0, initialDelay: 2.8, fuse: 2.5, radius: 80, skill: 'elite_cinder_seed' },
  },
  doom_retort: {
    id: 'doom_retort', name: 'Doom-Marked', slot: 'reactive', paradigm: 'Footing',
    minLevel: 74, weight: 9, color: '#c768e8', bossSafe: true,
    hint: 'Sustained flurries brand the ground beneath the attacker with a delayed doom rupture.',
    cadence: { rapidStruck: { count: 8, window: 3.0 }, warning: 1.6, radius: 72, skill: 'elite_doom_retort' },
  },

  // =========================================================================
  // SLOT D — EMPOWERED KEYSTONES (6 miniboss keystones · Lv 15 → Lv 80)
  // =========================================================================
  soul_eater: {
    id: 'soul_eater', name: 'Soul-Gorged', slot: 'empowered', paradigm: 'Social',
    minLevel: 15, weight: 10, color: '#ffba49',
    hint: 'Nearby enemy deaths feed golden soul-stacks into this champion, swelling its stature and speed.',
    keystone: { kind: 'soul_eater', radius: 320 },
  },
  chrono_anchor: {
    id: 'chrono_anchor', name: 'Time-Tethered', slot: 'empowered', paradigm: 'Props',
    minLevel: 25, weight: 10, color: '#72ece4',
    hint: 'Plants a four-ply hourglass on engage and rewinds along its cord when near death unless the glass is shattered.',
    keystone: { kind: 'chrono_anchor' },
  },
  crucible_court: {
    id: 'crucible_court', name: 'Crucible-Bound', slot: 'empowered', paradigm: 'Pocket',
    minLevel: 38, weight: 10, color: '#ff9642',
    hint: 'Claims a ringed dueling court swept continuously by twin rotating flame arms.',
    keystone: { kind: 'crucible_court', radius: 245, skill: 'elite_crucible_sweep' },
  },
  twin_vessel: {
    id: 'twin_vessel', name: 'Split-Soul', slot: 'empowered', paradigm: 'Social',
    minLevel: 50, weight: 9, color: '#7ae4ff',
    hint: 'Splits off a translucent shade at half life to press from a second angle.',
    keystone: { kind: 'twin_vessel' },
  },
  fourfold_seal: {
    id: 'fourfold_seal', name: 'Four-Seated', slot: 'empowered', paradigm: 'Props',
    minLevel: 65, weight: 9, color: '#ffd966',
    hint: 'Raises a crystal-bound ward at major wounds; shattering all three crystals cracks it into a stunned stagger.',
    keystone: { kind: 'fourfold_seal' },
  },
  eclipse_monarch: {
    id: 'eclipse_monarch', name: 'Eclipse-Crowned', slot: 'empowered', paradigm: 'Light',
    minLevel: 80, weight: 9, color: '#c4b2ff',
    hint: 'Alternates between searing Solar outer rings (safe up close) and freezing Lunar inner rings (safe at range).',
    keystone: { kind: 'eclipse_monarch', skill: 'elite_eclipse_solar', altSkill: 'elite_eclipse_lunar' },
  },
};
