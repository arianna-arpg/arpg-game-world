// ---------------------------------------------------------------------------
// ULTIMATE ARTS — PASS 6: Bespoke Engine Fabrics & Crucible Laws
//
// 15 marked Ultimate Arts + 5 companion payloads showcasing the four bespoke
// Pass 6 engine fabrics (Glass Cage, Temporal Anchor, Domain Laws, and Gestalt
// Array Conductors) and the three new Eyecatch cut-in styles ('shatter',
// 'verdict', and 'horizon'), bringing the catalog from 75 -> 90 marked Ultimates:
//
//   GLASS CAGE (3):
//     1. cathedral_of_living_glass    — Frost/Prism Shatter Nova ('shatter')
//     2. amber_sarcophagus            — Fossil Amber Tomb + Gnatling Swarm ('shatter')
//     3. gilded_indictment            — Solar Judgment Cage + Shatter Mend ('verdict')
//
//   TEMPORAL ANCHOR (4):
//     4. second_hand_of_the_unmade    — Full Rewind + Snap-Back + 5-Cast Echo ('horizon')
//     5. phantom_troupe_curtain       — Shadow Dash + Stationary 4-Attack Clone ('flank')
//     6. deja_vu_fusillade            — 7-Bolt Salvo + Reload + Firing-Post Echo ('horizon')
//     7. echo_of_the_first_mantra     — Martial Kata Snap-Back + 5-Strike Echo ('sunder')
//
//   DOMAIN LAWS (4):
//     8. crucible_of_no_exit          — Iron Colosseum ('gravity_well' wall-slams, 'verdict')
//     9. chamber_of_infinite_angles   — 12-Facet Mirror Hall ('ricochet_cage', 'shatter')
//    10. sanguine_amphitheatre        — Crimson Covenant ('shared_ledger', 'verdict')
//    11. furnace_of_unwritten_hours   — Chronal Forge ('overdrive_floor', 'verdict')
//
//   GESTALT ARRAY CONDUCTORS (4):
//    12. grand_guignol_catenary       — Construct Star-Polygon Wire Lattice ('horizon')
//    13. constellation_of_driven_iron — Impale & Stake Star-Chord Snap ('sunder')
//    14. choir_of_the_linked_soul     — Minion Harmonic Pulse Network ('horizon')
//    15. helios_panopticon_array      — Gauge-Priced Focal Singularity Lance ('horizon')
// ---------------------------------------------------------------------------

import { mod } from '../engine/stats';
import type { SkillDef } from '../engine/skills';
import { ULTIMATE_TREES } from './ultimateTrees';

export const ULTIMATE_PASS6_SKILLS: Record<string, SkillDef> = {

  // =========================================================================
  // 1. CATHEDRAL OF LIVING GLASS — Frost / Prism Spell (Glass Cage I)
  // =========================================================================

  cathedral_of_living_glass: {
    tree: ULTIMATE_TREES.cathedral_of_living_glass,
    id: 'cathedral_of_living_glass', name: 'Cathedral of Living Glass',
    description: 'Erupt a 220-radius choir of prism-frost spires dealing cold and lightning damage,'
      + ' chilling foes and encasing every struck enemy in a 180-capacity Living Glass Cage for'
      + ' 6.5 seconds. Cracking any cage before it melts detonates a 145-radius Shatter Rupture for'
      + ' 235% of the cage\'s maximum shell as cold damage. Grants Vitreous Choir for 8 seconds'
      + ' (+24% critical chance, +30% critical multiplier, and +20% cast speed).',
    tags: ['spell', 'cold', 'lightning', 'aoe', 'duration', 'buff', 'ultimate'], color: '#8ce8ff',
    manaCost: 54, cooldown: 65, useTime: 0.55,
    baseDamage: { cold: [42, 64], lightning: [26, 42] },
    delivery: { type: 'nova', radius: 220 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'chill', chance: 1 },
      {
        type: 'glassCage', amount: 180, duration: 6.5,
        burstMult: 2.35, radius: 145, damageType: 'cold',
      },
      {
        type: 'buff', id: 'clg_vitreous_choir', duration: 8,
        mods: [
          mod('critChance', 'increased', 0.24),
          mod('critMulti', 'flat', 0.30),
          mod('castSpeed', 'increased', 0.20),
        ],
      },
    ],
    ultimate: { style: 'shatter', sub: 'every pane remembers the hammer' },
    requirements: { intelligence: 26 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 200, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('absorbPower', 'increased', 0.08)] },
  },

  // =========================================================================
  // 2. AMBER SARCOPHAGUS — Verdant / Hive Spell (Glass Cage II)
  // =========================================================================

  amber_sarcophagus: {
    tree: ULTIMATE_TREES.amber_sarcophagus,
    id: 'amber_sarcophagus', name: 'Amber Sarcophagus',
    description: 'Flood a 175-radius basin in boiling fossil resin for 6 seconds, dealing chaos and'
      + ' physical damage, inflicting poison, and sealing struck foes inside a 165-capacity Amber'
      + ' Glass Cage for 7 seconds. Shattering an Amber Cage early unleashes a 150-radius chaos'
      + ' rupture for 215% of shell capacity and pours 6–8 owned fossil gnatlings to devour survivors.',
    tags: ['spell', 'chaos', 'physical', 'minion', 'aoe', 'duration', 'ultimate'], color: '#f0b24a',
    manaCost: 52, cooldown: 65, useTime: 0.55,
    baseDamage: { chaos: [38, 58], physical: [26, 40] },
    delivery: {
      type: 'ground', radius: 175, castRange: 380, lingerDuration: 6, tickInterval: 0.5,
      domain: {
        enemyMods: [mod('moveSpeed', 'more', -0.22), mod('chaosRes', 'flat', -0.12)],
        stackGroup: 'amber_sarcophagus',
      },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'poison', chance: 0.85, magnitude: 0.45 },
      {
        type: 'glassCage', amount: 165, duration: 7,
        burstMult: 2.15, radius: 150, damageType: 'chaos',
        shatterLitePour: { monsterId: 'gnatling', count: [6, 8], scatter: 60, owned: true },
      },
    ],
    ultimate: { style: 'shatter', sub: 'ten thousand winters in a drop of gold' },
    requirements: { willpower: 22, intelligence: 14 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 340, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('minionDamage', 'increased', 0.08)] },
  },

  // =========================================================================
  // 3. GILDED INDICTMENT — Solar / Bailiff Judgment (Glass Cage III)
  // =========================================================================

  gilded_indictment: {
    tree: ULTIMATE_TREES.gilded_indictment,
    id: 'gilded_indictment', name: 'Gilded Indictment',
    description: 'Bring down a 160-radius pillar of molten sun-glass at the target point, dealing'
      + ' fire and physical damage, sundering armor, and sealing enemies in a 190-capacity Sun-Glass'
      + ' Cage for 6.5 seconds. Shattering an indicted cage detonates a 160-radius fire pyre for 225%'
      + ' of shell capacity and heals allies inside for 14% of maximum life. Grants High Bailiff for'
      + ' 8 seconds (24% more damage against Glassbound foes and 20% increased attack and cast speed).',
    tags: ['spell', 'fire', 'physical', 'aoe', 'heal', 'buff', 'ultimate'], color: '#ffd264',
    manaCost: 52, cooldown: 60, useTime: 0.5,
    baseDamage: { fire: [44, 68], physical: [30, 46] },
    delivery: {
      type: 'ground', radius: 160, castRange: 400, delay: 0.2,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'sundered', chance: 1 },
      {
        type: 'glassCage', amount: 190, duration: 6.5,
        burstMult: 2.25, radius: 160, damageType: 'fire',
        shatterHealPct: 0.14,
      },
      {
        type: 'buff', id: 'gi_high_bailiff', duration: 8,
        mods: [
          mod('damage', 'more', 0.24, ['vs:glassbound']),
          mod('attackSpeed', 'increased', 0.20),
          mod('castSpeed', 'increased', 0.20),
        ],
      },
    ],
    ultimate: { style: 'verdict', sub: 'the sentence is read in molten gold' },
    requirements: { willpower: 18, strength: 18 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 360, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('absorbPower', 'increased', 0.08)] },
  },

  // =========================================================================
  // 4. SECOND HAND OF THE UNMADE — Chronomancer (Temporal Anchor I)
  // =========================================================================

  second_hand_of_the_unmade: {
    tree: ULTIMATE_TREES.second_hand_of_the_unmade,
    id: 'second_hand_of_the_unmade', name: 'Second Hand of the Unmade',
    description: 'Stamp a Chronal Hourglass Anchor at your feet for 5 seconds while unleashing a'
      + ' 185-radius rift nova of chaos and lightning damage and gaining Borrowed Seconds (+35% cast'
      + ' speed, +30% cooldown recovery, and +25% move speed). Records up to 5 offensive arts cast'
      + ' during the span; when the anchor expires, you rewind lost Life, Mana, and Energy Shield'
      + ' back to their snapshotted floors, blink back to the anchor, detonate Chronal Collapse, and'
      + ' replay every recorded art from the anchor at 72% damage.',
    tags: ['spell', 'chaos', 'lightning', 'aoe', 'duration', 'chrono', 'buff', 'ultimate'], color: '#86d8ff',
    manaCost: 56, cooldown: 70, useTime: 0.35,
    baseDamage: { chaos: [34, 52], lightning: [30, 46] },
    delivery: { type: 'nova', radius: 185 },
    temporalAnchor: {
      duration: 5,
      recordCasts: 5,
      replayScale: 0.72,
      snapBack: true,
      rewindResources: true,
      departSkillId: 'second_hand_chronal_collapse',
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'shock', chance: 0.8 },
      {
        type: 'buff', id: 'shu_borrowed_seconds', duration: 5,
        mods: [
          mod('castSpeed', 'increased', 0.35),
          mod('cooldownRecovery', 'increased', 0.30),
          mod('moveSpeed', 'increased', 0.25),
        ],
      },
    ],
    ultimate: { style: 'horizon', sub: 'spend the future; keep the hour' },
    requirements: { intelligence: 28 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 240, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('cooldownRecovery', 'increased', 0.04)] },
  },

  second_hand_chronal_collapse: {
    id: 'second_hand_chronal_collapse', name: 'Second Hand: Chronal Collapse', noDrop: true,
    description: 'Detonate the closing Chronal Hourglass Anchor in a burst of chaos and lightning damage.',
    tags: ['spell', 'chaos', 'lightning', 'aoe', 'ultimate'], color: '#9ee4ff',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { chaos: [42, 64], lightning: [36, 54] },
    delivery: { type: 'nova', radius: 195 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'exposed', chance: 1 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 5. PHANTOM TROUPE CURTAIN — Shadow / Rogue (Temporal Anchor II)
  // =========================================================================

  phantom_troupe_curtain: {
    tree: ULTIMATE_TREES.phantom_troupe_curtain,
    id: 'phantom_troupe_curtain', name: 'Phantom Troupe Curtain',
    description: 'Leave a Stage-Mark Chronal Anchor where you stand for 4.5 seconds and slice'
      + ' forward 240 units through enemies, dealing physical and chaos damage, exposing struck foes,'
      + ' and gaining Encore Footwork (+30% attack speed, +28% critical multiplier, and +25% evasion).'
      + ' Your shadow understudy records up to 4 offensive arts and takes a Phantom Bow when the'
      + ' curtain falls, replaying every recorded strike from the Stage-Mark at 78% damage.',
    tags: ['attack', 'melee', 'movement', 'physical', 'chaos', 'duration', 'buff', 'ultimate'], color: '#c688ff',
    manaCost: 46, cooldown: 60, useTime: 0.25,
    baseDamage: { physical: [44, 68], chaos: [28, 44] },
    innateMods: [mod('phasing', 'flat', 1)],
    delivery: { type: 'dash', distance: 240, speed: 920, width: 52 },
    temporalAnchor: {
      duration: 4.5,
      recordCasts: 4,
      replayScale: 0.78,
      snapBack: false,
      rewindResources: false,
      departSkillId: 'phantom_troupe_bow',
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'exposed', chance: 1 },
      {
        type: 'buff', id: 'ptc_encore_footwork', duration: 5,
        mods: [
          mod('attackSpeed', 'increased', 0.30),
          mod('critMulti', 'flat', 0.28),
          mod('evasion', 'increased', 0.25),
        ],
      },
    ],
    ultimate: { style: 'flank', sub: 'two actors, one lethal script' },
    requirements: { dexterity: 26 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 230, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('critMulti', 'flat', 0.04)] },
  },

  phantom_troupe_bow: {
    id: 'phantom_troupe_bow', name: 'Phantom Troupe: Final Bow', noDrop: true,
    description: 'Your Stage-Mark understudy erupts in a ring of razor shadow-ribbons before beginning its replay.',
    tags: ['attack', 'physical', 'chaos', 'aoe', 'ultimate'], color: '#d4a2ff',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [36, 56], chaos: [28, 42] },
    delivery: { type: 'nova', radius: 165 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'bleed', chance: 0.8, magnitude: 0.45 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 6. DEJA-VU FUSILLADE — Gunslinger / Ranger (Temporal Anchor III)
  // =========================================================================

  deja_vu_fusillade: {
    tree: ULTIMATE_TREES.deja_vu_fusillade,
    id: 'deja_vu_fusillade', name: 'Deja-Vu Fusillade',
    description: 'Stamp a Firing-Post Chronal Anchor for 4.5 seconds, reload all munition banks, and'
      + ' loose a 7-bolt piercing fan of chronal brass rounds dealing physical and lightning damage'
      + ' while gaining Double Cylinder (+28% projectile speed, +25% attack speed, and +22% reload'
      + ' speed). Records up to 4 subsequent volleys; when the anchor closes, spent Mana and Life'
      + ' rewind to their snapshotted floors and a ghostly marksman replays all 4 volleys at 75% damage.',
    tags: ['attack', 'projectile', 'physical', 'lightning', 'reload', 'duration', 'buff', 'ultimate'], color: '#f2c868',
    manaCost: 48, cooldown: 60, useTime: 0.35,
    baseDamage: { physical: [38, 58], lightning: [26, 40] },
    delivery: {
      type: 'projectile', speed: 820, range: 520, radius: 9,
      count: 7, spreadDeg: 34, pierce: 3, shape: 'line',
    },
    temporalAnchor: {
      duration: 4.5,
      recordCasts: 4,
      replayScale: 0.75,
      snapBack: false,
      rewindResources: true,
    },
    effects: [
      { type: 'damage' },
      { type: 'restoreSkillCharges', scope: 'all' },
      {
        type: 'buff', id: 'dvf_double_cylinder', duration: 5,
        mods: [
          mod('projectileSpeed', 'increased', 0.28),
          mod('attackSpeed', 'increased', 0.25),
          mod('reloadSpeed', 'increased', 0.22),
        ],
      },
    ],
    ultimate: { style: 'horizon', sub: 'yesterday\'s bullets arrive on time' },
    requirements: { dexterity: 26 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 420, weight: 4, keepDistance: 240 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('attackSpeed', 'increased', 0.03)] },
  },

  // =========================================================================
  // 7. ECHO OF THE FIRST MANTRA — Monk / Martial Kata (Temporal Anchor IV)
  // =========================================================================

  echo_of_the_first_mantra: {
    tree: ULTIMATE_TREES.echo_of_the_first_mantra,
    id: 'echo_of_the_first_mantra', name: 'Echo of the First Mantra',
    description: 'Ground your stance in a Kata Chronal Anchor for 4.5 seconds, unleashing a'
      + ' 175-radius thunder-palm nova of physical and lightning damage that stuns enemies and grants'
      + ' Unbroken Breath (+32% attack speed, +24% melee damage, and 20% less damage taken). Records'
      + ' up to 5 offensive arts; when the breath completes, you snap back to center stance, strike'
      + ' with Zenith Palm, and watch your golden spirit replay the entire 5-art kata at 74% damage.',
    tags: ['attack', 'melee', 'physical', 'lightning', 'aoe', 'duration', 'buff', 'ultimate'], color: '#ffd978',
    manaCost: 48, cooldown: 55, useTime: 0.35,
    baseDamage: { physical: [42, 64], lightning: [28, 44] },
    delivery: { type: 'nova', radius: 175 },
    temporalAnchor: {
      duration: 4.5,
      recordCasts: 5,
      replayScale: 0.74,
      snapBack: true,
      rewindResources: false,
      departSkillId: 'first_mantra_zenith_palm',
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'stun', chance: 0.75 },
      {
        type: 'buff', id: 'efm_unbroken_breath', duration: 5,
        mods: [
          mod('attackSpeed', 'increased', 0.32),
          mod('damage', 'increased', 0.24, ['melee']),
          mod('damageTaken', 'more', -0.20),
        ],
      },
    ],
    ultimate: { style: 'sunder', sub: 'five forms, one eternal breath' },
    requirements: { strength: 18, dexterity: 18 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 190, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('attackSpeed', 'increased', 0.03)] },
  },

  first_mantra_zenith_palm: {
    id: 'first_mantra_zenith_palm', name: 'First Mantra: Zenith Palm', noDrop: true,
    description: 'Deliver the closing thunder-palm shockwave upon snapping back to your Kata Anchor.',
    tags: ['attack', 'melee', 'physical', 'lightning', 'aoe', 'ultimate'], color: '#ffe596',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [44, 66], lightning: [30, 46] },
    delivery: { type: 'nova', radius: 185 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'sundered', chance: 0.85 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 8. CRUCIBLE OF NO EXIT — Iron Colosseum (Domain Law I: gravity_well)
  // =========================================================================

  crucible_of_no_exit: {
    tree: ULTIMATE_TREES.crucible_of_no_exit,
    id: 'crucible_of_no_exit', name: 'Crucible of No Exit',
    description: 'Raise a 215-radius Iron Colosseum for 8.5 seconds governed by the Gravity-Well'
      + ' Crucible Law: hostile bodies cannot flee past the iron monolith posts, and any shove or'
      + ' knockback driving an enemy into the rim slams them as a real wall-impact for 155% crushing'
      + ' damage. Allies inside take 22% less damage and gain +140 flat Poise while you gain Pit'
      + ' Champion (+75 flat knockback and +35% melee damage).',
    tags: ['attack', 'melee', 'physical', 'aoe', 'duration', 'buff', 'ultimate'], color: '#d89c58',
    manaCost: 50, cooldown: 65, useTime: 0.5,
    baseDamage: { physical: [36, 56] },
    delivery: {
      type: 'ground', radius: 215, castRange: 300, lingerDuration: 8.5, tickInterval: 0.5,
      domain: {
        allyMods: [
          mod('damageTaken', 'more', -0.22),
          mod('poise', 'flat', 140),
          mod('knockback', 'flat', 35),
        ],
        enemyMods: [mod('moveSpeed', 'more', -0.20)],
        stackGroup: 'crucible_of_no_exit',
        law: { kind: 'gravity_well', containEnemies: true, wallImpactMult: 1.55 },
      },
    },
    effects: [
      { type: 'damage' },
      { type: 'knockback', strength: 130 },
      {
        type: 'buff', id: 'cne_pit_champion', duration: 8.5,
        mods: [
          mod('knockback', 'flat', 75),
          mod('damage', 'increased', 0.35, ['melee']),
        ],
      },
    ],
    ultimate: { style: 'verdict', sub: 'the iron ring admits no cowardice' },
    requirements: { strength: 28 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 250, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('impactDamage', 'flat', 0.04)] },
  },

  // =========================================================================
  // 9. CHAMBER OF INFINITE ANGLES — Mirror Hall (Domain Law II: ricochet_cage)
  // =========================================================================

  chamber_of_infinite_angles: {
    tree: ULTIMATE_TREES.chamber_of_infinite_angles,
    id: 'chamber_of_infinite_angles', name: 'Chamber of Infinite Angles',
    description: 'Erect a 230-radius twelve-faceted Mirror Gallery for 8.5 seconds governed by the'
      + ' Ricochet-Cage Crucible Law: foes are fenced inside, and every friendly projectile crossing'
      + ' the mirrored perimeter rebounds inward up to 2 times with 22% compounding damage per'
      + ' bounce and refreshed hit eligibility. Allies inside gain +25% projectile speed and +20%'
      + ' critical chance. Immediately unleashes an 8-ray Prism Volley inside the gallery.',
    tags: ['spell', 'projectile', 'lightning', 'cold', 'aoe', 'duration', 'ultimate'], color: '#9ef0ff',
    manaCost: 54, cooldown: 65, useTime: 0.5,
    baseDamage: { lightning: [26, 42], cold: [22, 34] },
    delivery: {
      type: 'ground', radius: 230, castRange: 360, lingerDuration: 8.5, tickInterval: 0.6,
      domain: {
        allyMods: [
          mod('projectileSpeed', 'increased', 0.25),
          mod('critChance', 'increased', 0.20),
        ],
        enemyMods: [mod('evasion', 'more', -0.25)],
        stackGroup: 'chamber_of_infinite_angles',
        law: { kind: 'ricochet_cage', bounces: 2, bounceMult: 1.22, containEnemies: true },
      },
    },
    effects: [{ type: 'damage' }],
    followUp: { skillId: 'infinite_angles_prism_volley', delay: 0.18 },
    ultimate: { style: 'shatter', sub: 'every miss returns from another mirror' },
    requirements: { dexterity: 18, intelligence: 18 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 340, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('critChance', 'increased', 0.03)] },
  },

  infinite_angles_prism_volley: {
    id: 'infinite_angles_prism_volley', name: 'Infinite Angles: Prism Volley', noDrop: true,
    description: 'Loose 8 piercing prism lances in all directions to ricochet across the Mirror Gallery.',
    tags: ['spell', 'projectile', 'lightning', 'cold', 'ultimate'], color: '#baf6ff',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { lightning: [30, 46], cold: [26, 40] },
    delivery: {
      type: 'projectile', speed: 760, range: 460, radius: 8,
      count: 8, ring: { phaseJitter: false }, pierce: 4, shape: 'line',
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'shock', chance: 0.5 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 10. SANGUINE AMPHITHEATRE — Blood Covenant (Domain Law III: shared_ledger)
  // =========================================================================

  sanguine_amphitheatre: {
    tree: ULTIMATE_TREES.sanguine_amphitheatre,
    id: 'sanguine_amphitheatre', name: 'Sanguine Amphitheatre',
    description: 'Consecrate a 225-radius Crimson Amphitheatre for 8.5 seconds governed by the'
      + ' Shared-Ledger Crucible Law: 36% of all post-mitigation hit damage dealt to any enemy'
      + ' standing inside splashes across up to 7 peer enemies in the ring. Inflicts bleed, causes'
      + ' enemies inside to take 12% more damage, and grants allies inside +12% life leech and 20%'
      + ' more damage against bleeding foes.',
    tags: ['spell', 'physical', 'chaos', 'aoe', 'duration', 'ultimate'], color: '#e84862',
    manaCost: 54, cooldown: 65, useTime: 0.55,
    baseDamage: { physical: [30, 46], chaos: [24, 38] },
    delivery: {
      type: 'ground', radius: 225, castRange: 380, lingerDuration: 8.5, tickInterval: 0.5,
      domain: {
        allyMods: [
          mod('lifeLeech', 'flat', 0.12),
          mod('damage', 'more', 0.20, ['vs:bleeding']),
        ],
        enemyMods: [mod('damageTaken', 'more', 0.12)],
        stackGroup: 'sanguine_amphitheatre',
        law: { kind: 'shared_ledger', shareFrac: 0.36, maxTargets: 7 },
      },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'bleed', chance: 0.85, magnitude: 0.45 },
    ],
    ultimate: { style: 'verdict', sub: 'one vein cut bleeds the whole chorus' },
    requirements: { willpower: 18, intelligence: 18 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 340, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('statusMagnitude', 'increased', 0.06)] },
  },

  // =========================================================================
  // 11. FURNACE OF UNWRITTEN HOURS — Overdrive Crucible (Domain Law IV)
  // =========================================================================

  furnace_of_unwritten_hours: {
    tree: ULTIMATE_TREES.furnace_of_unwritten_hours,
    id: 'furnace_of_unwritten_hours', name: 'Furnace of Unwritten Hours',
    description: 'Ignite a 210-radius Chronal Forge Floor for 8 seconds governed by the'
      + ' Overdrive-Floor Crucible Law: every non-Ultimate art cast by you or allies inside stamps'
      + ' only 42% of its normal cooldown and refunds 60% of its base mana cost. Allies inside gain'
      + ' +32% attack and cast speed while enemies suffer -15% fire and lightning resistance.',
    tags: ['spell', 'fire', 'lightning', 'aoe', 'duration', 'chrono', 'ultimate'], color: '#ff9648',
    manaCost: 56, cooldown: 70, useTime: 0.5,
    baseDamage: { fire: [28, 44], lightning: [26, 40] },
    delivery: {
      type: 'ground', radius: 210, castRange: 340, lingerDuration: 8, tickInterval: 0.5,
      domain: {
        allyMods: [
          mod('castSpeed', 'increased', 0.32),
          mod('attackSpeed', 'increased', 0.32),
        ],
        enemyMods: [
          mod('fireRes', 'flat', -0.15),
          mod('lightningRes', 'flat', -0.15),
        ],
        stackGroup: 'furnace_of_unwritten_hours',
        law: { kind: 'overdrive_floor', cooldownMult: 0.42, manaRefundFrac: 0.60, allies: true },
      },
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'burn', chance: 0.65, magnitude: 0.4 },
    ],
    ultimate: { style: 'verdict', sub: 'burn the calendar down to sparks' },
    requirements: { intelligence: 24, willpower: 14 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 300, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('castSpeed', 'increased', 0.03)] },
  },

  // =========================================================================
  // 12. GRAND GUIGNOL CATENARY — Construct Lattice (Gestalt Conductor I)
  // =========================================================================

  grand_guignol_catenary: {
    tree: ULTIMATE_TREES.grand_guignol_catenary,
    id: 'grand_guignol_catenary', name: 'Grand Guignol Catenary',
    description: 'Plant a Brass Lead-Pylon construct for 14 seconds and immediately conduct a'
      + ' Star-Polygon Gestalt Lattice across up to 8 active Constructs, stringing razor lightning'
      + ' and physical catenary wires along the perimeter and star diagonals for 235% base damage'
      + ' (+18% bonus per intersecting wire on the same victim). Grants Master Rigging (+28%'
      + ' construct cast rate and +24% construct damage for 10 seconds).',
    tags: ['spell', 'totem', 'construct', 'physical', 'lightning', 'aoe', 'duration', 'buff', 'ultimate'], color: '#ffd478',
    manaCost: 52, cooldown: 60, useTime: 0.45,
    baseDamage: { physical: [38, 58], lightning: [34, 52] },
    delivery: {
      type: 'construct', kind: 'pylon', range: 260, interval: 1.1,
      duration: 14, maxActive: 4, life: 95, placeRange: 300,
      look: 'device_grand_guignol_catenary',
      castSkillId: 'guignol_razor_pulse',
    },
    effects: [
      { type: 'damage' },
      {
        type: 'gestaltConduct', sources: ['constructs'], mode: 'lattice',
        damageScale: 2.35, width: 24,
      },
      {
        type: 'buff', id: 'ggc_master_rigging', duration: 10,
        mods: [
          mod('constructCastRate', 'increased', 0.28),
          mod('damage', 'increased', 0.24),
        ],
      },
    ],
    ultimate: { style: 'horizon', sub: 'every post pulls the wire taut' },
    requirements: { intelligence: 20, dexterity: 18 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 280, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('constructCastRate', 'increased', 0.04)] },
  },

  guignol_razor_pulse: {
    id: 'guignol_razor_pulse', name: 'Grand Guignol: Razor Pulse', noDrop: true,
    description: 'Emit a crackling ring of brass-wire shrapnel and lightning around the Lead-Pylon.',
    tags: ['spell', 'totem', 'construct', 'physical', 'lightning', 'aoe', 'ultimate'], color: '#ffe094',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [22, 34], lightning: [20, 32] },
    delivery: { type: 'nova', radius: 135 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'shock', chance: 0.45 },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 13. CONSTELLATION OF DRIVEN IRON — Impale Lattice (Gestalt Conductor II)
  // =========================================================================

  constellation_of_driven_iron: {
    tree: ULTIMATE_TREES.constellation_of_driven_iron,
    id: 'constellation_of_driven_iron', name: 'Constellation of Driven Iron',
    description: 'Hurl a 6-stake iron storm across a 210-radius killing ground that deals heavy'
      + ' physical damage and impales enemies (+65% impale power), then immediately snaps a'
      + ' Star-Polygon Gestalt Lattice connecting every impaled foe and embedded stake for 255%'
      + ' physical damage along every perimeter wire and star chord.',
    tags: ['attack', 'physical', 'storm', 'aoe', 'ultimate'], color: '#cfd8e8',
    manaCost: 48, cooldown: 60, useTime: 0.45,
    baseDamage: { physical: [46, 70] },
    innateMods: [mod('impalePower', 'flat', 0.65)],
    delivery: {
      type: 'storm', count: 6, interval: 0.05, areaRadius: 210, hitRadius: 56,
      castRange: 400, atEnemies: true, cycleEnemies: true,
    },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'bleed', chance: 0.65, magnitude: 0.4 },
    ],
    followUp: { skillId: 'driven_iron_star_snap', delay: 0.36, scaleWithUse: true },
    ultimate: { style: 'sunder', sub: 'pinned to the earth like stars to iron' },
    requirements: { strength: 22, dexterity: 16 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 360, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('impalePower', 'flat', 0.05)] },
  },

  driven_iron_star_snap: {
    id: 'driven_iron_star_snap', name: 'Driven Iron: Star-Chord Snap', noDrop: true,
    description: 'Snap razor iron chords between every impaled enemy and embedded stake in reach.',
    tags: ['attack', 'physical', 'aoe', 'ultimate'], color: '#e2eaf6',
    manaCost: 0, cooldown: 0, useTime: 0,
    baseDamage: { physical: [48, 74] },
    delivery: { type: 'self' },
    effects: [
      { type: 'damage' },
      {
        type: 'gestaltConduct', sources: ['impales', 'constructs'], mode: 'lattice',
        damageScale: 2.55, width: 26,
      },
    ],
    leveling: { perLevel: [mod('damage', 'increased', 0.12)] },
  },

  // =========================================================================
  // 14. CHOIR OF THE LINKED SOUL — Minion Harmonics (Gestalt Conductor III)
  // =========================================================================

  choir_of_the_linked_soul: {
    tree: ULTIMATE_TREES.choir_of_the_linked_soul,
    id: 'choir_of_the_linked_soul', name: 'Choir of the Linked Soul',
    description: 'Sound the Soul-Choir hymn across every active Minion and Construct, unleashing'
      + ' overlapping 145-radius Gestalt Harmonic Pulses of fire and chaos damage around each'
      + ' body (+25% bonus per overlapping ring), mending allies inside for 12% of maximum life,'
      + ' and granting Linked Fervor (+28% minion damage and +25% minion haste for 9 seconds).',
    tags: ['spell', 'minion', 'fire', 'chaos', 'aoe', 'heal', 'buff', 'ultimate'], color: '#f49ec8',
    manaCost: 52, cooldown: 60, useTime: 0.45,
    baseDamage: { fire: [36, 56], chaos: [32, 50] },
    delivery: { type: 'self' },
    effects: [
      { type: 'damage' },
      {
        type: 'gestaltConduct', sources: ['minions', 'constructs'], mode: 'detonate',
        damageScale: 1.95, width: 145, healAlliesPct: 0.12,
      },
      {
        type: 'buff', id: 'cls_linked_fervor', duration: 9,
        mods: [
          mod('minionDamage', 'increased', 0.28),
          mod('minionHaste', 'increased', 0.25),
        ],
      },
    ],
    ultimate: { style: 'horizon', sub: 'many throats, one burning chord' },
    requirements: { willpower: 26 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 260, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.11), mod('minionDamage', 'increased', 0.09)] },
  },

  // =========================================================================
  // 15. HELIOS PANOPTICON ARRAY — Focal Singularity (Gestalt Conductor IV)
  // =========================================================================

  helios_panopticon_array: {
    tree: ULTIMATE_TREES.helios_panopticon_array,
    id: 'helios_panopticon_array', name: 'Helios Panopticon Array',
    description: 'Spend a 26-Charge Solar Gauge fed by hits and kills to command every active'
      + ' Construct, Minion, and Impale anchor to fire a synchronized focal lance into the target'
      + ' singularity while pulling enemies within 230 units inward, dealing massive fire and'
      + ' lightning damage (+35% bonus per converging lance on the same foe).',
    tags: ['spell', 'construct', 'fire', 'lightning', 'aoe', 'ultimate'], color: '#ffdf6e',
    manaCost: 40, cooldown: 0, useTime: 0.45,
    gauge: {
      need: 26,
      unit: 'charge',
      lockoutSec: 6,
      feeds: [
        { on: 'hit', amount: 1 },
        { on: 'enemyDeath', amount: 2, radius: 420 },
      ],
    },
    baseDamage: { fire: [42, 64], lightning: [38, 58] },
    delivery: { type: 'ground', radius: 95, castRange: 460 },
    effects: [
      { type: 'damage' },
      { type: 'status', status: 'exposed', chance: 1 },
      {
        type: 'gestaltConduct', sources: ['constructs', 'minions', 'impales'], mode: 'converge',
        damageScale: 2.45, width: 26, pullRadius: 230,
      },
    ],
    ultimate: { style: 'horizon', sub: 'every eye turns upon one point' },
    requirements: { intelligence: 22, willpower: 16 },
    minDropLevel: 12, dropWeight: 8,
    ai: { range: 400, weight: 4 },
    leveling: { perLevel: [mod('damage', 'increased', 0.12), mod('aoeRadius', 'increased', 0.03)] },
  },

};
