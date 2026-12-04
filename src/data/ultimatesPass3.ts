// ---------------------------------------------------------------------------
// ULTIMATE ARTS — PASS 3: Cunning, Ballistics, Field-Craft & Chorus Houses
//
// Completes 3-Ultimate build parity across all 13 Dexterity, Finesse, and
// Charisma classes while debuting 13 distinct cunning, ballistic, artificer,
// and chorus Ultimate mechanics, each paired with a 15-node binary mutator
// tree in ultimateTreesPass3.ts:
//
//   1. sky_lattice_barrage        — Ranger (Volley + Arc-To Convergence + Embed Beam Lattice)
//   2. iron_crux_cage             — Lancer (360° Impale Ring + Embed Arcs + Delayed Wrench)
//   3. grand_battery_overdrive    — Trapper (Twin-Barrel Siege Autocannon + Cluster Minelayer)
//   4. stoop_of_the_sky_sovereign — Falconer (Sky Strike + Exposed/Blind + Gale Cloud + Talon Storm)
//   5. prismatic_mirage_waltz     — Spellblade (Tri-Blink + Static Discharge + Cross Slash + Hover Mirages)
//   6. gloaming_nocturne          — Rogue (Rear Ambush Blink + Gloaming Veil + 3x Shadow-Cut Flurry)
//   7. broadside_of_the_black_flag — Swashbuckler (7-Shot Zig-Zag Ricochet Broadside + Riposte Lunge)
//   8. kiss_of_the_nightshade     — Assassin (Phase Fang-Dash + Poison Rupture + Doom + Contagion)
//   9. dead_mans_hand             — Sharper (Wide-Roll 5-Element Boomerang Cards + House Always Wins)
//  10. imperial_death_warrant     — Warlord (Warcry Nova + Squad Assault Command + Archers Volley)
//  11. ragnarok_refrain           — Skald (All-Verse Mobile Battle-Hymn + 4 Pulses + Finale Burst)
//  12. masquerade_of_mirrors      — Beguiler (3-Clone Mimic Substitution + Madness/Widdershins Nova)
//  13. pandemonium_riot_act       — Firebrand (Maddened/Addled Riot Nova + Contagion + Firebomb Rain)
// ---------------------------------------------------------------------------

import { mod } from '../engine/stats';
import type { SkillDef } from '../engine/skills';
import type { MonsterDef } from './monsters';
import { ULTIMATE_TREES } from './ultimateTrees';

export const ULTIMATE_PASS3_SKILLS: Record<string, SkillDef> = {

  // =========================================================================
  // 1. SKY-LATTICE BARRAGE — Ranger (DEX / FIN)
  // =========================================================================

  sky_lattice_barrage: {
    tree: ULTIMATE_TREES.sky_lattice_barrage,
    id: 'sky_lattice_barrage', name: 'Sky-Lattice Barrage',
    description: 'Loose a parallel firing-squad volley of 9 razor-arrows that curve inward to'
      + ' converge on your mark, exploding on impact and lodging as standing arrow-anchors for'
      + ' 7 seconds. Lodged anchors string live slicing bowstring-beams between one another'
      + ' every 0.65 seconds across the kill-zone.',
    tags: ['attack', 'projectile', 'physical', 'aoe', 'duration', 'ultimate'], color: '#78d488',
    manaCost: 42, cooldown: 60, useTime: 0.45,
    baseDamage: { physical: [30, 48] },
    innateMods: [mod('constructMaxCount', 'flat', 4)],
    delivery: {
      type: 'projectile', shape: 'line', speed: 1280, radius: 7, range: 480,
      fire: 'volley', count: 9, volleySpacing: 24, pierce: 3,
      trajectory: { accel: 0.35 },
      explode: { radius: 44, damageScale: 0.5 },
      plantOnLand: {
        duration: 7, life: 35, look: 'device_sky_lattice_anchor',
        embed: { beam: { interval: 0.65, range: 260, damageScale: 0.45, width: 12 } },
      },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'bleed', chance: 0.45 },
    ],
    ultimate: { sub: 'every shaft a taut wire' },
    requirements: { dexterity: 22, finesse: 14 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 460, weight: 4, keepDistance: 260 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  sky_lattice_snap: {
    id: 'sky_lattice_snap', name: 'Sky-Lattice: Snare Snap', noDrop: true,
    description: 'Detonate a stepped-on arrow-anchor in a razor snare burst that roots and bleeds nearby foes.',
    tags: ['attack', 'physical', 'aoe', 'ultimate'], color: '#94e8a4',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [34, 52] },
    delivery: { type: 'nova', radius: 74 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'rooted', chance: 0.85 },
      { type: 'status', status: 'bleed', chance: 0.65 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 2. IRON CRUX CAGE — Lancer (DEX / STR)
  // =========================================================================

  iron_crux_cage: {
    tree: ULTIMATE_TREES.iron_crux_cage,
    id: 'iron_crux_cage', name: 'Iron Crux Cage',
    description: 'Hurl 8 lightning-forged impaling lances in an even 360-degree ring that skewer'
      + ' enemies for heavy physical and lightning damage, drive in deep Impales, and plant on'
      + ' landing as a live Faraday cage arcing lightning beams every 0.55 seconds. After 2'
      + ' seconds, wrench every lodged impale free across the battlefield.',
    tags: ['attack', 'projectile', 'physical', 'lightning', 'aoe', 'duration', 'ultimate'], color: '#9ad4ff',
    manaCost: 44, cooldown: 65, useTime: 0.45,
    baseDamage: { physical: [28, 44], lightning: [16, 28] },
    innateMods: [
      mod('impalePower', 'flat', 0.45),
      mod('apply_impaled_lightning', 'flat', 0.45),
      mod('constructMaxCount', 'flat', 4),
    ],
    delivery: {
      type: 'projectile', shape: 'line', speed: 920, radius: 8, range: 320,
      ring: { phaseJitter: false }, count: 8, pierce: 6,
      plantOnLand: {
        duration: 6, life: 40, look: 'device_iron_crux_lance',
        embed: { beam: { interval: 0.55, range: 300, damageScale: 0.5, width: 13 } },
      },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'shock', chance: 0.55 },
    ],
    followUp: { skillId: 'iron_crux_wrench', delay: 2.0 },
    ultimate: { sub: 'eight spears, one wrench' },
    requirements: { dexterity: 22, strength: 16 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 280, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  iron_crux_wrench: {
    id: 'iron_crux_wrench', name: 'Iron Crux: Extraction Wrench', noDrop: true,
    description: 'Rip every lodged impale free from nearby enemies, detonating stored impale banks and yanking steel homeward.',
    tags: ['attack', 'physical', 'lightning', 'aoe', 'ultimate'], color: '#bce4ff',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [26, 40], lightning: [14, 24] },
    delivery: { type: 'nova', radius: 182, lanceFx: true },
    effects: [
      { type: 'damage' },
      { type: 'recallImpales', radius: 245, damageScale: 1.35, spearShare: 0.65 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 3. GRAND BATTERY OVERDRIVE — Trapper (DEX / FIN)
  // =========================================================================

  grand_battery_overdrive: {
    tree: ULTIMATE_TREES.grand_battery_overdrive,
    id: 'grand_battery_overdrive', name: 'Grand Battery Overdrive',
    description: 'Deploy an indestructible Twin-Barrel Siege Autocannon for 12 seconds that slams'
      + ' down with a heavy blast, rakes enemies with piercing explosive broadsides every 0.45'
      + ' seconds, grants Master Artificer (+35% construct cast rate and +1 maximum construct),'
      + ' and scatters a ring of 6 cluster-shells around itself.',
    tags: ['attack', 'totem', 'construct', 'physical', 'projectile', 'aoe', 'buff', 'duration', 'ultimate'], color: '#e2a856',
    manaCost: 46, cooldown: 65, useTime: 0.5,
    baseDamage: { physical: [36, 56] },
    delivery: {
      type: 'construct', kind: 'totem', look: 'device_grand_battery_overdrive',
      castSkillId: 'grand_battery_broadside', interval: 0.45,
      range: 500, duration: 12, maxActive: 1, invulnerable: true, placeRange: 280,
      fx: { burst: { radius: 154, damageScale: 1.2 } },
    },
    effects: [
      { type: 'damage' },
      {
        type: 'buff', id: 'gbo_master_artificer', duration: 12,
        mods: [mod('constructCastRate', 'increased', 0.35), mod('constructMaxCount', 'flat', 1)],
      },
    ],
    followUp: { skillId: 'grand_battery_minelayer', delay: 0.35 },
    ultimate: { sub: 'all barrels clear' },
    requirements: { dexterity: 20, finesse: 16 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 360, weight: 4, keepDistance: 220 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('constructCastRate', 'increased', 0.03)] },
  },

  grand_battery_broadside: {
    id: 'grand_battery_broadside', name: 'Grand Battery: Autocannon Broadside', noDrop: true,
    description: 'Fire a 4-round fan of armor-piercing explosive autocannon shells.',
    tags: ['attack', 'projectile', 'physical', 'aoe', 'ultimate'], color: '#f0bc68',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [16, 26] },
    delivery: {
      type: 'projectile', shape: 'line', speed: 740, radius: 6, range: 500,
      count: 4, spreadDeg: 16, pierce: 2,
      explode: { radius: 40, damageScale: 0.55 },
    },
    effects: [{ type: 'damage' }],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  grand_battery_mortar: {
    id: 'grand_battery_mortar', name: 'Grand Battery: Siege Mortar', noDrop: true,
    description: 'Lob a heavy high-explosive mortar shell onto targeted enemies.',
    tags: ['attack', 'physical', 'fire', 'aoe', 'ultimate'], color: '#ff9648',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [28, 44], fire: [18, 30] },
    delivery: { type: 'ground', radius: 80, castRange: 520, occlusion: 'free', delay: 0.35 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'burn', chance: 0.5 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  grand_battery_minelayer: {
    id: 'grand_battery_minelayer', name: 'Grand Battery: Cluster Minelayer', noDrop: true,
    description: 'Scatter 6 explosive cluster-canisters in a 360-degree ring that detonate and leave burning shrapnel zones.',
    tags: ['attack', 'projectile', 'physical', 'fire', 'aoe', 'duration', 'ultimate'], color: '#f4a24c',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [22, 34], fire: [12, 20] },
    delivery: {
      type: 'projectile', shape: 'circle', speed: 340, radius: 8, range: 175,
      ring: { phaseJitter: true }, count: 6,
      explode: { radius: 56, damageScale: 0.75 },
      endZone: { radius: 48, duration: 4.5, tickInterval: 0.45, damageScale: 0.4 },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'burn', chance: 0.45 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 4. STOOP OF THE SKY SOVEREIGN — Falconer (DEX / INT)
  // =========================================================================

  stoop_of_the_sky_sovereign: {
    tree: ULTIMATE_TREES.stoop_of_the_sky_sovereign,
    id: 'stoop_of_the_sky_sovereign', name: 'Stoop of the Sky Sovereign',
    description: 'Call down an apex storm-raptor dive onto the target area, dealing physical and'
      + ' lightning damage while stamping Exposed, Blind, and Shock, conjuring a standing'
      + ' Gale-Cloud for 8 seconds, granting Updraft Gale (+30% movement speed, +22% attack'
      + ' speed, +25% evasion), and unleashing a 10-strike Sky-Sovereign Talons storm.',
    tags: ['attack', 'physical', 'lightning', 'aoe', 'storm', 'buff', 'duration', 'ultimate'], color: '#8ce4ff',
    manaCost: 44, cooldown: 60, useTime: 0.45,
    baseDamage: { physical: [34, 52], lightning: [22, 36] },
    delivery: { type: 'ground', radius: 148, castRange: 520, occlusion: 'free', delay: 0.35 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'exposed', chance: 1 },
      { type: 'status', status: 'blind', chance: 0.85 },
      { type: 'status', status: 'shock', chance: 0.65 },
      { type: 'conjure', radius: 134, duration: 8 },
      {
        type: 'buff', id: 'sss_updraft_gale', duration: 8,
        mods: [mod('moveSpeed', 'increased', 0.3), mod('attackSpeed', 'increased', 0.22), mod('evasion', 'increased', 0.25)],
      },
    ],
    followUp: { skillId: 'sky_sovereign_talons', delay: 0.45 },
    ultimate: { sub: 'shadow of the apex wing' },
    requirements: { dexterity: 20, intelligence: 16 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 460, weight: 4, keepDistance: 240 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  sky_sovereign_talons: {
    id: 'sky_sovereign_talons', name: 'Sky Sovereign: Raking Talons', noDrop: true,
    description: 'Unleash 10 targeted raptor-talon strikes cycling across enemies in the gale.',
    tags: ['attack', 'physical', 'lightning', 'aoe', 'storm', 'ultimate'], color: '#aaf0ff',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [18, 28], lightning: [12, 20] },
    delivery: {
      type: 'storm', count: 10, interval: 0.08, areaRadius: 162, hitRadius: 48,
      castRange: 560, atEnemies: true, cycleEnemies: true, scatter: 16, occlusion: 'free',
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'bleed', chance: 0.4 },
      { type: 'status', status: 'shock', chance: 0.4 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  sky_sovereign_mend: {
    id: 'sky_sovereign_mend', name: 'Sky Sovereign: Restorative Updraft', noDrop: true,
    description: 'Wash nearby allies in a bracing sky-wind, healing for 22% of maximum life.',
    tags: ['spell', 'heal', 'aoe', 'ultimate'], color: '#baf6ff',
    manaCost: 0, cooldown: 0, useTime: 0,
    delivery: { type: 'nova', radius: 182 },
    effects: [{ type: 'heal', pctMax: 0.22 }],
  },

  // =========================================================================
  // 5. PRISMATIC MIRAGE WALTZ — Spellblade (DEX / INT / STR)
  // =========================================================================

  prismatic_mirage_waltz: {
    tree: ULTIMATE_TREES.prismatic_mirage_waltz,
    id: 'prismatic_mirage_waltz', name: 'Prismatic Mirage Waltz',
    description: 'Flash-step up to 380 units in a tri-elemental eruption at both departure and'
      + ' arrival, banking 6 Static charges that automatically arc tri-elemental bolts to nearby'
      + ' foes every 0.35 seconds, carving a Prismatic Cross-Slash on arrival, and raising 2'
      + ' hovering Spellblade Mirages for 9 seconds that hurl tri-elemental blade-waves.',
    tags: ['spell', 'attack', 'fire', 'cold', 'lightning', 'movement', 'aoe', 'buff', 'duration', 'ultimate'], color: '#d6a4ff',
    manaCost: 42, cooldown: 55, useTime: 0.2,
    baseDamage: { fire: [20, 32], cold: [20, 32], lightning: [20, 32] },
    innateMods: [mod('moveExplode', 'flat', 1)],
    delivery: { type: 'blink', range: 380 },
    discharge: { charge: 'static', interval: 0.35, range: 200, damageScale: 0.55, intervalPerCharge: 0.03 },
    effects: [
      { type: 'damage' },
      { type: 'gainCharge', charge: 'static', amount: 6, max: 6 },
      {
        type: 'buff', id: 'pmw_prismatic_tempo', duration: 9,
        mods: [mod('attackSpeed', 'increased', 0.22), mod('castSpeed', 'increased', 0.22), mod('moveSpeed', 'increased', 0.2)],
      },
    ],
    followUps: [
      { skillId: 'prismatic_mirage_cross', delay: 0.12 },
      { skillId: 'prismatic_mirage_dancers', delay: 0.2 },
    ],
    ultimate: { sub: 'three elements, one measure' },
    requirements: { dexterity: 18, intelligence: 16, strength: 12 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 340, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  prismatic_mirage_cross: {
    id: 'prismatic_mirage_cross', name: 'Prismatic Waltz: Cross-Slash', noDrop: true,
    description: 'Carve a tri-elemental lance-nova around your arrival point, scorching, chilling, and shocking foes.',
    tags: ['spell', 'attack', 'fire', 'cold', 'lightning', 'aoe', 'ultimate'], color: '#e6c2ff',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { fire: [18, 28], cold: [18, 28], lightning: [18, 28] },
    delivery: { type: 'nova', radius: 122, lanceFx: true },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'burn', chance: 0.45 },
      { type: 'status', status: 'chill', chance: 0.45 },
      { type: 'status', status: 'shock', chance: 0.45 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  prismatic_mirage_dancers: {
    id: 'prismatic_mirage_dancers', name: 'Prismatic Waltz: Blade Chorus', noDrop: true,
    description: 'Conjure 2 hovering Spellblade mirages at your shoulders for 9 seconds that fire tri-elemental blade-waves.',
    tags: ['spell', 'fire', 'cold', 'lightning', 'projectile', 'mirage', 'totem', 'duration', 'ultimate'], color: '#c898ff',
    manaCost: 0, cooldown: 0, useTime: 0,
    delivery: {
      type: 'construct', kind: 'echo', castSkillId: 'prismatic_mirage_wave',
      range: 440, duration: 9, maxActive: 99, placeRange: 0, invulnerable: true,
      echo: { mode: 'hover', count: 2, duration: 9, interval: 0.7, damageFactor: 0.5 },
    },
    effects: [],
    leveling: { perLevel: [mod('mirageDamage', 'increased', 0.08)] },
  },

  prismatic_mirage_wave: {
    id: 'prismatic_mirage_wave', name: 'Prismatic Waltz: Blade-Wave', noDrop: true,
    description: 'Loose a 3-wave fan of piercing tri-elemental arc-blades.',
    tags: ['spell', 'attack', 'fire', 'cold', 'lightning', 'projectile', 'aoe', 'ultimate'], color: '#deb4ff',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { fire: [10, 16], cold: [10, 16], lightning: [10, 16] },
    delivery: {
      type: 'projectile', shape: 'wave', speed: 540, radius: 12, range: 420,
      count: 3, spreadDeg: 18, pierce: 3,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'shock', chance: 0.3 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 6. GLOAMING NOCTURNE — Rogue (FIN / DEX)
  // =========================================================================

  gloaming_nocturne: {
    tree: ULTIMATE_TREES.gloaming_nocturne,
    id: 'gloaming_nocturne', name: 'Gloaming Nocturne',
    description: 'Shadow-blink up to 480 units directly behind a targeted enemy in an umbral'
      + ' blast that stamps Exposed and Blind, drapes you in Gloaming Veil for 6 seconds'
      + ' (Concealment, +35% movement speed, +20% critical strike chance), and carves 3 rapid'
      + ' backstabbing Shadow-Cuts into their spine.',
    tags: ['attack', 'melee', 'movement', 'physical', 'chaos', 'aoe', 'buff', 'duration', 'ultimate'], color: '#8a6ad6',
    manaCost: 40, cooldown: 60, useTime: 0.2,
    baseDamage: { physical: [32, 50], chaos: [20, 32] },
    backstabMult: 0.55,
    innateMods: [mod('moveExplode', 'flat', 1)],
    targeting: { target: 'enemy', castRange: 480, fallback: 'aim' },
    delivery: { type: 'blink', range: 480, behindTarget: true },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'exposed', chance: 1 },
      { type: 'status', status: 'blind', chance: 0.85 },
      {
        type: 'buff', id: 'gn_gloaming_veil', duration: 6,
        mods: [mod('concealment', 'flat', 1), mod('moveSpeed', 'increased', 0.35), mod('critChance', 'flat', 0.2)],
      },
    ],
    followUps: [
      { skillId: 'gloaming_shadow_cut', delay: 0.18 },
      { skillId: 'gloaming_shadow_cut', delay: 0.36 },
      { skillId: 'gloaming_shadow_cut', delay: 0.54 },
    ],
    ultimate: { sub: 'already behind you' },
    requirements: { finesse: 20, dexterity: 18 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 420, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  gloaming_shadow_cut: {
    id: 'gloaming_shadow_cut', name: 'Gloaming Nocturne: Shadow-Cut', noDrop: true,
    description: 'Carve a rapid umbral backstab sweep into enemies ahead of you.',
    tags: ['attack', 'melee', 'physical', 'chaos', 'aoe', 'ultimate'], color: '#a282ec',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [24, 38], chaos: [14, 24] },
    backstabMult: 0.55,
    delivery: { type: 'melee', range: 68, arcDeg: 120 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'bleed', chance: 0.45 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  gloaming_smoke_curtain: {
    id: 'gloaming_smoke_curtain', name: 'Gloaming Nocturne: Blackout Curtain', noDrop: true,
    description: 'Drop a choking pitch-smoke curtain for 6 seconds that blinds and slows enemies inside.',
    tags: ['spell', 'chaos', 'aoe', 'duration', 'ultimate'], color: '#5c4888',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { chaos: [12, 20] },
    delivery: {
      type: 'ground', radius: 116, castRange: 0, lingerDuration: 6, tickInterval: 0.45,
      domain: {
        stackGroup: 'gloaming_smoke_domain',
        enemyMods: [mod('accuracy', 'more', -0.35), mod('moveSpeed', 'more', -0.25)],
      },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'blind', chance: 0.75 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 7. BROADSIDE OF THE BLACK FLAG — Swashbuckler (FIN / DEX / CHA)
  // =========================================================================

  broadside_of_the_black_flag: {
    tree: ULTIMATE_TREES.broadside_of_the_black_flag,
    id: 'broadside_of_the_black_flag', name: 'Broadside of the Black Flag',
    description: 'Fire a 7-shot fan of ricocheting zig-zag grapeshot shells that kink sharply,'
      + ' shed shrapnel on every turn, bounce 3 times off walls, and detonate in fiery blasts,'
      + " while granting Corsair's Panache (+25% evasion, +25% attack speed, +0.3s parry window)"
      + ' and following through with a Cutlass Riposte Lunge.',
    tags: ['attack', 'projectile', 'physical', 'fire', 'aoe', 'buff', 'duration', 'ultimate'], color: '#e88a48',
    manaCost: 42, cooldown: 55, useTime: 0.4,
    baseDamage: { physical: [26, 42], fire: [14, 24] },
    delivery: {
      type: 'projectile', shape: 'circle', speed: 620, radius: 7, range: 460,
      count: 7, spreadDeg: 32, pierce: 2,
      trajectory: {
        bounce: 3,
        zigzag: { interval: 0.22, angleDeg: 32, onHit: true, shed: 1 },
      },
      explode: { radius: 58, damageScale: 0.65 },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'burn', chance: 0.4 },
      {
        type: 'buff', id: 'bbf_corsair_panache', duration: 8,
        mods: [mod('evasion', 'increased', 0.25), mod('attackSpeed', 'increased', 0.25), mod('guardParry', 'flat', 0.3)],
      },
    ],
    followUp: { skillId: 'black_flag_riposte_lunge', delay: 0.32 },
    ultimate: { sub: 'no quarter, all gunports' },
    requirements: { finesse: 20, dexterity: 16, charisma: 12 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 380, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  black_flag_riposte_lunge: {
    id: 'black_flag_riposte_lunge', name: 'Black Flag: Cutlass Riposte', noDrop: true,
    description: 'Sweep a wide boarding-cutlass arc that exposes enemies in melee reach.',
    tags: ['attack', 'melee', 'physical', 'aoe', 'ultimate'], color: '#f4a862',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [32, 50] },
    delivery: { type: 'melee', range: 76, arcDeg: 135 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'exposed', chance: 0.85 },
      { type: 'status', status: 'bleed', chance: 0.5 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  black_flag_powder_keg: {
    id: 'black_flag_powder_keg', name: 'Black Flag: Powder-Keg', noDrop: true,
    description: 'Toss a tarred Black-Powder Keg that detonates in a massive fiery blast after 1.6 seconds or immediately when struck.',
    tags: ['attack', 'fire', 'physical', 'totem', 'construct', 'duration', 'ultimate'], color: '#d86832',
    manaCost: 0, cooldown: 0, useTime: 0,
    delivery: {
      type: 'construct', kind: 'pod', look: 'device_black_flag_powder_keg',
      range: 0, duration: 1.6, maxActive: 2, life: 35, placeRange: 260,
      breakable: { ownerMult: 3 },
      hatch: { skillId: 'black_flag_keg_blast', onBreak: 'hatch' },
    },
    effects: [],
  },

  black_flag_keg_blast: {
    id: 'black_flag_keg_blast', name: 'Black Flag: Magazine Detonation', noDrop: true,
    description: 'Detonate the Black-Powder Keg in a room-shaking fiery explosion.',
    tags: ['attack', 'fire', 'physical', 'aoe', 'ultimate'], color: '#ff6e2e',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { fire: [48, 76], physical: [32, 50] },
    delivery: { type: 'nova', radius: 136 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'burn', chance: 0.85 },
      { type: 'status', status: 'stun', chance: 0.55 },
      { type: 'knockback', strength: 130 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 8. KISS OF THE NIGHTSHADE — Assassin (FIN / DEX)
  // =========================================================================

  kiss_of_the_nightshade: {
    tree: ULTIMATE_TREES.kiss_of_the_nightshade,
    id: 'kiss_of_the_nightshade', name: 'Kiss of the Nightshade',
    description: 'Phase-dash 320 units through the crowd in a venomous fang-strike that consumes'
      + ' active Poison and Bleed stacks for +35% more hit damage per stack, inflicts fresh Poison,'
      + ' Bleed, and lethal-culling Doom, and infects struck victims with Nightshade Bloom'
      + ' contagion that erupts outward across up to 3 generations.',
    tags: ['attack', 'melee', 'movement', 'chaos', 'physical', 'aoe', 'ultimate'], color: '#6ad85c',
    manaCost: 42, cooldown: 60, useTime: 0.25,
    baseDamage: { chaos: [34, 54], physical: [22, 34] },
    delivery: { type: 'dash', distance: 320, speed: 1350, width: 50, phase: true },
    shatterStatus: { statuses: ['poison', 'bleed'], mult: 1.35, perStack: true },
    contagion: {
      skillId: 'nightshade_bloom', chance: 1, decay: 0.75,
      maxGenerations: 3, delay: 0.3, damageScale: 0.75,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'poison', chance: 1 },
      { type: 'status', status: 'bleed', chance: 0.75 },
      { type: 'status', status: 'doom', chance: 1 },
    ],
    ultimate: { sub: 'one drop for the whole room', holdSec: 0 },
    requirements: { finesse: 22, dexterity: 16 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 300, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('statusMagnitude', 'increased', 0.05)] },
  },

  nightshade_bloom: {
    id: 'nightshade_bloom', name: 'Nightshade: Epidemic Bloom', noDrop: true,
    description: 'Erupt from an infected host in a virulent cloud of nightshade toxin, spreading Poison and Doom.',
    tags: ['spell', 'chaos', 'aoe', 'ultimate'], color: '#84ec72',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { chaos: [26, 42] },
    delivery: { type: 'nova', radius: 102 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'poison', chance: 1 },
      { type: 'status', status: 'doom', chance: 0.65 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 9. DEAD MAN'S HAND — Sharper (FIN / CHA)
  // =========================================================================

  dead_mans_hand: {
    tree: ULTIMATE_TREES.dead_mans_hand,
    id: 'dead_mans_hand', name: "Dead Man's Hand",
    description: 'Fling a 5-card fan of wide-variance razor cards dealing all five damage types'
      + ' (8–48 each) with wildly shifting blast areas (75%–165%), piercing every target'
      + ' outbound and boomeranging back to your hand, while granting House Always Wins for 8'
      + ' seconds (+65% Lucky Hit chance, +45% proc Luck, +20% high-roll window, +15% crit chance).',
    tags: ['attack', 'projectile', 'physical', 'fire', 'cold', 'lightning', 'chaos', 'aoe', 'buff', 'duration', 'ultimate'], color: '#f2c85b',
    manaCost: 40, cooldown: 55, useTime: 0.35,
    baseDamage: {
      physical: [8, 48], fire: [8, 48], cold: [8, 48], lightning: [8, 48], chaos: [8, 48],
    },
    variance: { aoe: [0.75, 1.65] },
    delivery: {
      type: 'projectile', shape: 'octagon', speed: 660, radius: 9, range: 430,
      count: 5, spreadDeg: 26, pierce: 99, returns: 'caster',
      explode: { radius: 56, damageScale: 0.55 },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'bleed', chance: 0.35 },
      { type: 'status', status: 'shock', chance: 0.35 },
      {
        type: 'buff', id: 'dmh_house_always_wins', duration: 8,
        mods: [
          mod('luckyChance', 'flat', 0.65),
          mod('luck', 'flat', 0.45),
          mod('highRollWindow', 'flat', 0.2),
          mod('critChance', 'flat', 0.15),
        ],
      },
    ],
    ultimate: { sub: 'aces and eights, dealer takes all' },
    requirements: { finesse: 22, charisma: 16 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 400, weight: 4, keepDistance: 240 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 10. IMPERIAL DEATH WARRANT — Warlord (CHA / STR)
  // =========================================================================

  imperial_death_warrant: {
    tree: ULTIMATE_TREES.imperial_death_warrant,
    id: 'imperial_death_warrant', name: 'Imperial Death Warrant',
    description: 'Bellow a sovereign 225-radius warcry blast that stamps Exposed, Vulnerable, and'
      + ' Taunted on enemies, grants allies Imperial Mandate (+28% more damage, +22% action'
      + ' speed, and a 280 absorb shield), orders all minions and squadmates into a disciplined'
      + ' focus-fire assault, and calls down a 12-bolt Imperial Archers Volley.',
    tags: ['warcry', 'attack', 'physical', 'aoe', 'buff', 'duration', 'ultimate'], color: '#ecc054',
    manaCost: 45, cooldown: 60, useTime: 0.45,
    baseDamage: { physical: [38, 60] },
    delivery: { type: 'nova', radius: 225 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'exposed', chance: 1 },
      { type: 'status', status: 'vulnerable', chance: 1 },
      { type: 'status', status: 'taunted', chance: 1 },
      { type: 'absorb', amount: 280, duration: 8 },
      {
        type: 'buff', id: 'idw_imperial_mandate', duration: 8, affects: 'allies', radius: 225,
        mods: [mod('damage', 'more', 0.28), mod('attackSpeed', 'increased', 0.22), mod('castSpeed', 'increased', 0.22), mod('minionHaste', 'increased', 0.25)],
      },
      { type: 'commandMinions', command: 'assault', affects: 'both', duration: 8, discipline: 1 },
    ],
    followUp: { skillId: 'imperial_archers_volley', delay: 0.4 },
    ultimate: { sub: 'by order of the iron crown' },
    requirements: { charisma: 22, strength: 16 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 215, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('minionDamage', 'increased', 0.08)] },
  },

  imperial_archers_volley: {
    id: 'imperial_archers_volley', name: 'Imperial Warrant: Archers Volley', noDrop: true,
    description: 'Rain 12 armor-piercing siege bolts directly onto enemies inside the warrant area.',
    tags: ['attack', 'physical', 'aoe', 'storm', 'ultimate'], color: '#f6d676',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [22, 34] },
    delivery: {
      type: 'storm', count: 12, interval: 0.06, areaRadius: 182, hitRadius: 46,
      castRange: 520, atEnemies: true, cycleEnemies: true, scatter: 18, occlusion: 'free',
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'bleed', chance: 0.35 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  imperial_honor_guard: {
    id: 'imperial_honor_guard', name: 'Imperial Warrant: Honor Guard', noDrop: true,
    description: 'Muster 3 armored Imperial Legionaries for 12 seconds to enforce the crown decree.',
    tags: ['spell', 'summon', 'minion', 'physical', 'duration', 'ultimate'], color: '#e8c468',
    manaCost: 0, cooldown: 0, useTime: 0,
    delivery: {
      type: 'summon', monsterId: 'ult_imperial_legionary',
      count: 3, maxActive: 4, duration: 12,
    },
    effects: [],
    leveling: { perLevel: [mod('minionDamage', 'increased', 0.1), mod('minionLife', 'increased', 0.1)] },
  },

  imperial_rally_mend: {
    id: 'imperial_rally_mend', name: 'Imperial Warrant: Field Triage', noDrop: true,
    description: 'Heal nearby allies and minions for 25% of maximum life.',
    tags: ['warcry', 'heal', 'aoe', 'ultimate'], color: '#ffe494',
    manaCost: 0, cooldown: 0, useTime: 0,
    delivery: { type: 'nova', radius: 210 },
    effects: [{ type: 'heal', pctMax: 0.25 }],
  },

  // =========================================================================
  // 11. RAGNAROK REFRAIN — Skald (CHA / WIL)
  // =========================================================================

  ragnarok_refrain: {
    tree: ULTIMATE_TREES.ragnarok_refrain,
    id: 'ragnarok_refrain', name: 'Ragnarok Refrain',
    description: 'Spend all banked Verse charges (+32% more damage per Verse) to sing an 8-second'
      + ' Battle-Hymn of the World-End that follows you across the field, pulsing 4 thunderous'
      + ' shockwaves, empowering allies while weakening enemies inside the ring, and culminating'
      + ' in a 190%-damage cataclysmic end-burst.',
    tags: ['spell', 'warcry', 'physical', 'lightning', 'aoe', 'duration', 'ultimate'], color: '#78d8f8',
    manaCost: 46, cooldown: 55, useTime: 0.5,
    chargeCost: { charge: 'verse', amount: 'all', optional: true, damagePerCharge: 0.32 },
    baseDamage: { physical: [22, 34], lightning: [22, 34] },
    delivery: {
      type: 'ground', radius: 168, castRange: 0, lingerDuration: 8, tickInterval: 0.45,
      follow: true,
      pulse: { delay: 1.2, count: 4, interval: 1.5, dmgMult: 0.85, radiusMult: 1.08 },
      domain: {
        stackGroup: 'ragnarok_refrain_domain',
        allyMods: [mod('damage', 'more', 0.22), mod('attackSpeed', 'increased', 0.18), mod('castSpeed', 'increased', 0.18)],
        enemyMods: [mod('damage', 'more', -0.18), mod('lightningRes', 'flat', -0.15)],
      },
      endBurst: { damageScale: 1.9, radiusScale: 1.25 },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'bewilder', chance: 0.75 },
      { type: 'status', status: 'shock', chance: 0.65 },
    ],
    ultimate: { sub: 'sing until the sky splits' },
    requirements: { charisma: 22, willpower: 14 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 160, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  ragnarok_valkyrie_mend: {
    id: 'ragnarok_valkyrie_mend', name: 'Ragnarok Refrain: Valkyrie Benediction', noDrop: true,
    description: 'Wash nearby allies in a valkyrie chorus, restoring 28% of maximum life.',
    tags: ['spell', 'heal', 'aoe', 'ultimate'], color: '#aaf0ff',
    manaCost: 0, cooldown: 0, useTime: 0,
    delivery: { type: 'nova', radius: 190 },
    effects: [{ type: 'heal', pctMax: 0.28 }],
  },

  // =========================================================================
  // 12. MASQUERADE OF MIRRORS — Beguiler (CHA / FIN)
  // =========================================================================

  masquerade_of_mirrors: {
    tree: ULTIMATE_TREES.masquerade_of_mirrors,
    id: 'masquerade_of_mirrors', name: 'Masquerade of Mirrors',
    description: 'Smoke-step backward and leave 3 Phantom Mirror-Doubles wearing your silhouette'
      + ' for 10 seconds that replay your offensive spells and attacks in converging crossfire'
      + ' at 50% damage, while detonating a Curtain-Call glamour nova that inflicts Maddened,'
      + ' Befuddled, and Widdershins on nearby foes.',
    tags: ['spell', 'clone', 'totem', 'construct', 'chaos', 'duration', 'ultimate'], color: '#e47cd4',
    manaCost: 44, cooldown: 60, useTime: 0.35,
    delivery: {
      type: 'construct', kind: 'echo', range: 460, duration: 10, maxActive: 99, placeRange: 0,
      echo: { mode: 'mimic', count: 3, duration: 10, interval: 0.65, damageFactor: 0.5, substitute: 48 },
    },
    effects: [],
    followUp: { skillId: 'masquerade_curtain_call', delay: 0.15 },
    ultimate: { sub: 'every mask wears your face' },
    requirements: { charisma: 22, finesse: 16 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 260, weight: 4 },
    leveling: { perLevel: [mod('mirageDamage', 'increased', 0.08), mod('effectDuration', 'increased', 0.04)] },
  },

  masquerade_curtain_call: {
    id: 'masquerade_curtain_call', name: 'Masquerade: Curtain-Call Glamour', noDrop: true,
    description: 'Shatter enemy perception in a chaos glamour burst that inflicts Maddened, Befuddled, and Widdershins.',
    tags: ['spell', 'curse', 'chaos', 'aoe', 'ultimate'], color: '#f29ce6',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { chaos: [34, 54] },
    delivery: { type: 'nova', radius: 182 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'maddened', chance: 1 },
      { type: 'status', status: 'befuddlement', chance: 0.85 },
      { type: 'status', status: 'widdershins', chance: 0.75 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  masquerade_glass_dagger: {
    id: 'masquerade_glass_dagger', name: 'Masquerade: Glass-Dagger Volley', noDrop: true,
    description: 'Hurl a 3-blade fan of razor-edged silvered glass daggers dealing physical and chaos damage.',
    tags: ['spell', 'projectile', 'physical', 'chaos', 'ultimate'], color: '#f4b4ec',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [14, 22], chaos: [16, 26] },
    delivery: {
      type: 'projectile', shape: 'line', speed: 680, radius: 6, range: 460,
      count: 3, spreadDeg: 16, pierce: 2,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'bleed', chance: 0.35 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 13. PANDEMONIUM RIOT ACT — Firebrand (CHA / WIL)
  // =========================================================================

  pandemonium_riot_act: {
    tree: ULTIMATE_TREES.pandemonium_riot_act,
    id: 'pandemonium_riot_act', name: 'Pandemonium Riot Act',
    description: 'Ignite an insurrection in a 218-radius fire and chaos burst that inflicts'
      + ' Maddened (turning enemy packs on each other), Addled (scrambling enemy casts), and'
      + ' Burn, grants allies Revolutionary Fervor (+25% damage, +22% attack and cast speed),'
      + ' spreads Pandemonium Echo contagion, and calls down a 10-shell Firebomb Rain.',
    tags: ['spell', 'warcry', 'fire', 'chaos', 'aoe', 'buff', 'duration', 'ultimate'], color: '#ff6e4a',
    manaCost: 46, cooldown: 60, useTime: 0.45,
    baseDamage: { fire: [30, 48], chaos: [24, 38] },
    delivery: { type: 'nova', radius: 218 },
    contagion: {
      skillId: 'pandemonium_echo_peal', chance: 0.85, decay: 0.65,
      maxGenerations: 2, delay: 0.35, damageScale: 0.65,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'maddened', chance: 1 },
      { type: 'status', status: 'addled', chance: 0.85 },
      { type: 'status', status: 'burn', chance: 0.75 },
      {
        type: 'buff', id: 'pra_revolutionary_fervor', duration: 8, affects: 'allies', radius: 218,
        mods: [mod('damage', 'increased', 0.25), mod('attackSpeed', 'increased', 0.22), mod('castSpeed', 'increased', 0.22)],
      },
    ],
    followUp: { skillId: 'pandemonium_firebomb_rain', delay: 0.4 },
    ultimate: { sub: 'every street a powder-house' },
    requirements: { charisma: 22, willpower: 16 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 205, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  pandemonium_echo_peal: {
    id: 'pandemonium_echo_peal', name: 'Pandemonium: Riot Peal', noDrop: true,
    description: 'Re-erupt from a riot-struck enemy in a fire and chaos shockwave that spreads Maddened and Burn.',
    tags: ['spell', 'fire', 'chaos', 'aoe', 'ultimate'], color: '#ff8a5e',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { fire: [20, 32], chaos: [16, 26] },
    delivery: { type: 'nova', radius: 98 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'maddened', chance: 0.75 },
      { type: 'status', status: 'burn', chance: 0.65 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  pandemonium_firebomb_rain: {
    id: 'pandemonium_firebomb_rain', name: 'Pandemonium: Firebomb Rain', noDrop: true,
    description: 'Lob 10 incendiary riot-bottles across enemies in the area.',
    tags: ['spell', 'fire', 'chaos', 'aoe', 'storm', 'ultimate'], color: '#ff9650',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { fire: [18, 28], chaos: [12, 20] },
    delivery: {
      type: 'storm', count: 10, interval: 0.08, areaRadius: 182, hitRadius: 50,
      castRange: 480, atEnemies: true, scatter: 24, lob: { arc: 0.34 }, occlusion: 'free',
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'burn', chance: 0.6 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  pandemonium_pyre_ring: {
    id: 'pandemonium_pyre_ring', name: 'Pandemonium: Barricade Pyre', noDrop: true,
    description: 'Raise a burning 8-second barricade ring that bolsters allied damage and scorches enemies.',
    tags: ['spell', 'fire', 'chaos', 'aoe', 'duration', 'ultimate'], color: '#ff7a3c',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { fire: [14, 22], chaos: [10, 16] },
    delivery: {
      type: 'ground', radius: 158, castRange: 0, lingerDuration: 8, tickInterval: 0.45,
      domain: {
        stackGroup: 'pandemonium_pyre_domain',
        allyMods: [mod('damage', 'more', 0.18), mod('moveSpeed', 'increased', 0.2)],
        enemyMods: [mod('fireRes', 'flat', -0.15), mod('chaosRes', 'flat', -0.15), mod('moveSpeed', 'more', -0.2)],
      },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'burn', chance: 0.5 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },
};

export const ULTIMATE_PASS3_FORMS: Record<string, MonsterDef> = {
  ult_imperial_legionary: {
    id: 'ult_imperial_legionary', name: 'Imperial Honor-Guard',
    color: '#e8c468', shape: 'pentagon', radius: 15, material: 'metal',
    look: 'class_vanguard',
    base: {
      life: 240, moveSpeed: 165, accuracy: 155, armor: 48,
      mana: 120, manaRegen: 10,
    },
    mods: [
      mod('damage', 'increased', 0.35),
      mod('attackSpeed', 'increased', 0.2),
      mod('damageTaken', 'more', -0.18),
    ],
    skills: ['cleave', 'ground_slam'],
    xp: 0,
    noBestiary: true, noNemesis: true,
  },
};
