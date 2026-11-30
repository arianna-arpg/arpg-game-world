// ---------------------------------------------------------------------------
// PASS 24 — Shenanigans & Transformative Archetype Wheels
// (9 wheels, 54 nodes, 9 Keystones — 1 wheel per attribute wedge)
//
//   - WIS (NW): Glacial Avalanche — +2 max Ice Golems, 3x Shape Ice Golem mana
//     reservation, >3 Ice Golems merge into a roaring Glacial Avalanche landslide
//     that crushes foes while draining Golem life en route; Walking Frostwall
//     (projectile interception + 2s Hoarfrost Nova); Brittle Rime-Core (+25%
//     crit chance & +70% crit multi, +25% enemy crit chance received, death shatter).
//   - STR: Tectonic Meteor — Stone Golem +50% MORE life / 40% slower walk,
//     movement skills catapult it into a 190px Tectonic Crater; Granite Cue-Ball
//     bowls it 260px forward on melee/slam casts.
//   - INT: Critical Meltdown — Fire spells stoke Superheat stacks on Fire Golem
//     until 5+ stacks trigger a 230px Solar Meltdown and halve reform time.
//   - WIL: Crimson Pop — Arterial Tether Crimson Wire + Gorged Blood stacks;
//     healing fills Blood Golem's reservoir to rupture a Crimson Nova + 2 Life Orbs.
//   - FOR: Charnel Siege-Engine — +2 max Skeletons (-20% MORE life), dying
//     Skeletons launch 3-bounce Ricocheting Skulls; Marrow Munitions catapults
//     a Skeleton like a cannonball on slam/warcry/throw casts.
//   - DEX: Daisy-Chain Fuse — +2 max Mines (+15% MORE cost), detonating Mines
//     vacuum foes inward toward the next queued Mine; Rolling Charges bowls
//     Mines toward enemies on projectile/movement casts (+30% MORE blast).
//   - CHA: Resonant Chorus — Song/Warcry casts echo Totemic Refrains from all
//     active Totems and extend lifespan; Wandering Idols leapfrog-hop toward foes.
//   - FIN: Triangulated Cage — 3+ wired Constructs pulse a centroid Lightning
//     Arc-Cage Surge every 1.2s; Winch & Reel yanks foes onto wire midpoints.
//   - PRW: Feral Tag-Team — Movement casts near your Tamed Beast swap positions,
//     unleash dual shockwaves, and grant Blitz speed + Phasing; Fetch the Prey
//     drags distant foes into melee range every 6s.
// ---------------------------------------------------------------------------

import { mod as m } from '../engine/stats';
import { n, type ExpansionCluster } from './passiveExpansionBase';

export const PASS24_CLUSTERS: ExpansionCluster[] = [
  // =========================================================================
  // WISDOM (NORTHWEST) — Glacial Avalanche, Walking Frostwall & Brittle Rime-Core
  // =========================================================================
  {
    id: 'exp_p24_wis_glacial_avalanche', wedge: 'wis', theme: 'cold', shape: 'fork', pass: 24,
    nodes: [
      n('entry', 'small', 'Permafrost Mass', 'Ice Golems gain 20% increased size; 12% increased cold ailment magnitude.', m('minionSize', 'increased', 0.20, ['body:ice_golem']), m('statusMagnitude', 'increased', 0.12, ['cold'])),
      n('a', 'small', 'Rapid Glaciation', 'Ice Golems reform 18% faster after death; +4% cold penetration.', m('minionRespawnTime', 'increased', -0.18, ['body:ice_golem']), m('coldPen', 'flat', 0.04)),
      n('b', 'small', 'Hoarfrost Veins', '+12% chance to chill; +25% Glacial Avalanche potency.', m('apply_chill', 'flat', 0.12), m('iceGolemAvalanche', 'flat', 0.25)),
      n('', 'keystone', 'Glacial Avalanche', '+2 maximum Ice Golem minions, but Shape Ice Golem has 200% more mana reservation (triple reservation). Whenever more than 3 Ice Golems exist on the field simultaneously, they surge forward as a roaring Glacial Avalanche landslide toward the nearest enemy — crushing and chilling foes in its path while draining 65% of the surging Ice Golems\' maximum life per second until they collapse en route.', m('minionMaxCount', 'flat', 2, ['body:ice_golem']), m('summonReservation_summon_ice_golem', 'more', 2.0), m('iceGolemAvalanche', 'flat', 1.0)),
      n('tailA', 'notable', 'Walking Frostwall', 'Active Ice Golems act as living Frostwalls: intercepting enemy projectiles within 42 range, shoving colliding lesser foes back, and pulsing a 145-radius chilling Hoarfrost Nova every 2 seconds. Ice Golems gain 15% increased maximum life.', m('iceGolemFrostwall', 'flat', 1.0), m('minionLife', 'increased', 0.15, ['body:ice_golem'])),
      n('tailB', 'notable', 'Brittle Rime-Core', 'Ice Golems are Brittle Glass: they gain +25% critical strike chance and +70% critical strike multiplier, and shatter on death in a 160-radius chilling Rime Burst for 22% of their maximum life as cold damage, at the cost of receiving +25% enemy critical strike chance.', m('iceGolemBrittleCrit', 'flat', 1.0), m('iceGolemDeathShatter', 'flat', 0.22)),
    ],
  },

  // =========================================================================
  // STRENGTH — Tectonic Meteor & Granite Cue-Ball (Stone Golem Bowling)
  // =========================================================================
  {
    id: 'exp_p24_str_tectonic_meteor', wedge: 'str', theme: 'bastion', shape: 'fork', pass: 24,
    nodes: [
      n('entry', 'small', 'Quarried Bulk', 'Stone Golems gain 18% increased size; +18% knockback strength.', m('minionSize', 'increased', 0.18, ['body:stone_golem']), m('knockback', 'flat', 0.18)),
      n('a', 'small', 'Bedrock Faultline', 'Stone Golems reform 15% faster after death; 10% increased armor.', m('minionRespawnTime', 'increased', -0.15, ['body:stone_golem']), m('armor', 'increased', 0.10)),
      n('b', 'small', 'Seismic Momentum', '+25% Tectonic Meteor potency; 12% increased melee poise damage.', m('stoneGolemMeteor', 'flat', 0.25), m('poiseDamage', 'increased', 0.12, ['melee'])),
      n('', 'keystone', 'Tectonic Meteor', 'Stone Golems gain 50% more maximum life, but walk 40% slower. Using a movement skill (4s cooldown) catapults your Stone Golem skyward to slam down at your destination in a 190-radius Tectonic Crater dealing physical damage scaled by Golem life and your armor, breaking poise and stunning foes.', m('stoneGolemMeteor', 'flat', 1.0), m('minionLife', 'more', 0.50, ['body:stone_golem']), m('minionMoveSpeed', 'more', -0.40, ['body:stone_golem'])),
      n('tailA', 'notable', 'Granite Cue-Ball', 'Using a melee or slam skill within 170 range of your Stone Golem (2.5s cooldown) bowls the Stone Golem 260 units forward toward your target, knocking back and crushing every enemy along its path for physical collision damage. Stone Golems gain 20% increased size.', m('stoneGolemBowl', 'flat', 1.0), m('minionSize', 'increased', 0.20, ['body:stone_golem'])),
      n('tailB', 'notable', 'Crater Momentum', '+40% Granite Cue-Ball and +35% Tectonic Meteor potency; 14% increased area radius.', m('stoneGolemBowl', 'flat', 0.40), m('stoneGolemMeteor', 'flat', 0.35), m('aoeRadius', 'increased', 0.14)),
    ],
  },

  // =========================================================================
  // INTELLIGENCE — Critical Meltdown & Stoked Reactor (Fire Golem Overload)
  // =========================================================================
  {
    id: 'exp_p24_int_critical_meltdown', wedge: 'int', theme: 'fire', shape: 'fork', pass: 24,
    nodes: [
      n('entry', 'small', 'Slag Ignition', 'Fire Golems reform 16% faster after death; +10% chance to burn.', m('minionRespawnTime', 'increased', -0.16, ['body:fire_golem']), m('apply_burn', 'flat', 0.10)),
      n('a', 'small', 'Venting Flues', '10% increased fire area radius; +4% fire penetration.', m('aoeRadius', 'increased', 0.10, ['fire']), m('firePen', 'flat', 0.04)),
      n('b', 'small', 'Fission Core', '+25% Critical Meltdown potency; 12% increased fire ailment magnitude.', m('fireGolemMeltdown', 'flat', 0.25), m('statusMagnitude', 'increased', 0.12, ['fire'])),
      n('', 'keystone', 'Critical Meltdown', 'Casting fire skills near your Fire Golem stokes Superheat stacks, and reaching 5+ Superheat stacks (or dropping below 20% life while Superheated, 6s cooldown) detonates the Fire Golem in a 230-radius Solar Meltdown dealing 35% of its maximum life + spell-scaled fire damage, igniting foes, and halving its reform timer; 15% less maximum energy shield.', m('fireGolemMeltdown', 'flat', 1.0), m('fireGolemSuperheat', 'flat', 0.50), m('energyShield', 'more', -0.15)),
      n('tailA', 'notable', 'Stoked Reactor', 'Fire skills cast within 340 range of your Fire Golem grant it a Superheat stack for 6s (up to 6): each stack grants +12% size, +18% aura radius, and 14% more fire damage while burning 4% of its maximum life per second. Fire Golems gain 18% increased maximum life.', m('fireGolemSuperheat', 'flat', 1.0), m('minionLife', 'increased', 0.18, ['body:fire_golem'])),
      n('tailB', 'notable', 'Isotope Slag', '+40% additional Solar Meltdown potency; Fire Golems reform 22% faster after death.', m('fireGolemMeltdown', 'flat', 0.40), m('minionRespawnTime', 'increased', -0.22, ['body:fire_golem'])),
    ],
  },

  // =========================================================================
  // WILLPOWER — Crimson Pop & Arterial Tether (Blood Golem Sanguine Engine)
  // =========================================================================
  {
    id: 'exp_p24_wil_crimson_pop', wedge: 'wil', theme: 'life', shape: 'fork', pass: 24,
    nodes: [
      n('entry', 'small', 'Vein Conduit', '14% increased tether width; Blood Golems gain 14% increased size.', m('tetherWidth', 'increased', 0.14), m('minionSize', 'increased', 0.14, ['body:blood_golem'])),
      n('a', 'small', 'Coagulated Pulse', '12% increased healing power; +4% chaos penetration.', m('healPower', 'increased', 0.12), m('chaosPen', 'flat', 0.04)),
      n('b', 'small', 'Pressurized Carotid', '+25% Crimson Pop potency; +0.6% maximum life regenerated per second.', m('bloodGolemReservoir', 'flat', 0.25), m('lifeRegenPct', 'flat', 0.006)),
      n('', 'keystone', 'Crimson Pop', 'Healing you or your Blood Golem receives feeds an Engorged Reservoir on your Blood Golem; filling 45% of its maximum life ruptures a 195-radius Crimson Nova (2.5s cooldown) for physical and chaos damage plus Bleed and spawns 2 Life Orbs without killing the Golem. Blood Golems gain 25% increased life; 15% less ward gained.', m('bloodGolemReservoir', 'flat', 1.0), m('minionLife', 'increased', 0.25, ['body:blood_golem']), m('wardGain', 'more', -0.15)),
      n('tailA', 'notable', 'Arterial Tether', 'Strings a live Crimson Wire between you and your Blood Golem within 340 range that burns enemies crossing it for physical and chaos damage; spending or losing 8% of your maximum life grants the Blood Golem Gorged Blood (+15% damage and +10% size per stack, up to 5). 20% increased tether width.', m('bloodGolemTether', 'flat', 1.0), m('tetherWidth', 'increased', 0.20)),
      n('tailB', 'notable', 'Gorged Artery', '+40% Crimson Pop and +35% Arterial Tether potency; +24 maximum life.', m('bloodGolemReservoir', 'flat', 0.40), m('bloodGolemTether', 'flat', 0.35), m('life', 'flat', 24)),
    ],
  },

  // =========================================================================
  // FORTITUDE — Charnel Siege-Engine & Marrow Munitions (Skeleton Catapult)
  // =========================================================================
  {
    id: 'exp_p24_for_charnel_siege', wedge: 'for', theme: 'host', shape: 'fork', pass: 24,
    nodes: [
      n('entry', 'small', 'Bundled Femurs', 'Skeleton summon skills recover cooldowns 12% faster; Skeletons gain 12% increased size.', m('cooldownRecovery', 'increased', 0.12, ['summon']), m('minionSize', 'increased', 0.12, ['minion:skeleton'])),
      n('a', 'small', 'Splintering Payload', '12% increased fissure and warcry area radius.', m('aoeRadius', 'increased', 0.12, ['fissure']), m('aoeRadius', 'increased', 0.12, ['warcry'])),
      n('b', 'small', 'Rattling Shrapnel', '+25% Charnel Siege-Engine potency; Skeletons reform 12% faster.', m('skelDeathRicochet', 'flat', 0.25), m('minionRespawnTime', 'increased', -0.12, ['minion:skeleton'])),
      n('', 'keystone', 'Charnel Siege-Engine', '+2 maximum Skeleton minions, but Skeletons have 20% less maximum life. Whenever any of your Skeletons dies or expires (0.5s cooldown), its skull launches as a Ricocheting Skull projectile that bounces between up to 3 nearby enemies for physical and chaos damage.', m('minionMaxCount', 'flat', 2, ['minion:skeleton']), m('skelDeathRicochet', 'flat', 1.0), m('minionLife', 'more', -0.20, ['minion:skeleton'])),
      n('tailA', 'notable', 'Marrow Munitions', 'Using a slam, warcry, or throw skill while commanding at least 3 Skeletons (3s cooldown) hurls your lowest-life Skeleton like a cannonball at the target cluster, exploding in a 155-radius Bone Shrapnel Blast for 30% of its maximum life + physical damage before collapsing. Skeletons gain 18% increased maximum life.', m('skelCatapultToss', 'flat', 1.0), m('minionLife', 'increased', 0.18, ['minion:skeleton'])),
      n('tailB', 'notable', 'Siege Ossuary', '+45% Ricocheting Skull and +35% Marrow Munitions potency; +15% knockback strength.', m('skelDeathRicochet', 'flat', 0.45), m('skelCatapultToss', 'flat', 0.35), m('knockback', 'flat', 0.15)),
    ],
  },

  // =========================================================================
  // DEXTERITY — Daisy-Chain Fuse & Rolling Charges (Magnetic Mine-Bowling)
  // =========================================================================
  {
    id: 'exp_p24_dex_daisy_chain', wedge: 'dex', theme: 'devices', shape: 'fork', pass: 24,
    nodes: [
      n('entry', 'small', 'Greased Casings', '12% increased mine cooldown recovery; 10% increased mine area radius.', m('cooldownRecovery', 'increased', 0.12, ['mine']), m('aoeRadius', 'increased', 0.10, ['mine'])),
      n('a', 'small', 'Implosive Primer', '+5% critical strike chance with mines; 10% increased construct cast rate.', m('critChance', 'flat', 0.05, ['mine']), m('constructCastRate', 'increased', 0.10)),
      n('b', 'small', 'Magnetic Spool', '+25% Daisy-Chain Fuse potency; 10% increased movement skill cooldown recovery.', m('mineVacuumChain', 'flat', 0.25), m('cooldownRecovery', 'increased', 0.10, ['movement'])),
      n('', 'keystone', 'Daisy-Chain Fuse', '+2 maximum Mines, but Mine skills cost 15% more mana. Detonating a Mine vacuums non-boss enemies within 185 range inward toward the next queued Mine in the detonation chain, pulling packs down your mine line.', m('constructMaxCount', 'flat', 2, ['mine']), m('mineVacuumChain', 'flat', 1.0), m('manaCost', 'more', 0.15, ['mine'])),
      n('tailA', 'notable', 'Rolling Charges', 'Using a projectile or movement skill (1.2s cooldown) magnetically bowls up to 3 nearby armed Mines 150 units toward your aim target and empowers rolled Mines to deal 30% more detonation damage for 4 seconds. 12% increased mine cooldown recovery.', m('mineKickBowl', 'flat', 1.0), m('cooldownRecovery', 'increased', 0.12, ['mine'])),
      n('tailB', 'notable', 'Pinsetter Salvo', '+45% Rolling Charges and +35% Daisy-Chain Fuse potency; 16% increased mine area radius.', m('mineKickBowl', 'flat', 0.45), m('mineVacuumChain', 'flat', 0.35), m('aoeRadius', 'increased', 0.16, ['mine'])),
    ],
  },

  // =========================================================================
  // CHARISMA — Resonant Chorus & Wandering Idols (Hopping & Singing Totems)
  // =========================================================================
  {
    id: 'exp_p24_cha_resonant_chorus', wedge: 'cha', theme: 'chorus', shape: 'fork', pass: 24,
    nodes: [
      n('entry', 'small', 'Hollowed Cedar', 'Totems place 12% faster; 12% increased song and warcry effect duration.', m('totemPlaceTime', 'more', -0.12), m('effectDuration', 'increased', 0.12, ['song'])),
      n('a', 'small', 'Bell-Wood Resonance', '10% increased construct attack and cast speed; 12% increased warcry area radius.', m('constructCastRate', 'increased', 0.10), m('aoeRadius', 'increased', 0.12, ['warcry'])),
      n('b', 'small', 'Choral Timber', '+25% Resonant Chorus potency; 12% increased ward gained.', m('totemVoiceEcho', 'flat', 0.25), m('wardGain', 'increased', 0.12)),
      n('', 'keystone', 'Resonant Chorus', 'Using a Song or Warcry skill (3s cooldown) causes every active Totem and Sentry to ring out a 135-radius Totemic Refrain — dealing physical and lightning damage to enemies, restoring 4% maximum life and ward to nearby allies, and extending each Totem\'s remaining duration by 1.5s; your own Song and Warcry hits deal 15% less direct damage.', m('totemVoiceEcho', 'flat', 1.0), m('damage', 'more', -0.15, ['song']), m('damage', 'more', -0.15, ['warcry'])),
      n('tailA', 'notable', 'Wandering Idols', 'Every 3 seconds, active Totems with no enemies in immediate reach leapfrog-hop up to 160 units toward your nearest enemy (or follow beside you), landing with a 110-radius slowing tremor and granting nearby allies brief Ward. Totems gain 20% increased maximum life.', m('totemHopStride', 'flat', 1.0), m('minionLife', 'increased', 0.20, ['totem'])),
      n('tailB', 'notable', 'Marching Carillon', '+45% Resonant Chorus and +40% Wandering Idols potency; +1 maximum Construct.', m('totemVoiceEcho', 'flat', 0.45), m('totemHopStride', 'flat', 0.40), m('constructMaxCount', 'flat', 1, ['totem'])),
    ],
  },

  // =========================================================================
  // FINESSE — Triangulated Cage & Winch & Reel (Geometric Wire Snare)
  // =========================================================================
  {
    id: 'exp_p24_fin_triangulated_cage', wedge: 'fin', theme: 'devices', shape: 'fork', pass: 24,
    nodes: [
      n('entry', 'small', 'Copper Spooling', '16% increased tether width; +10% chance to shock.', m('tetherWidth', 'increased', 0.16), m('apply_shock', 'flat', 0.10)),
      n('a', 'small', 'Barbed Filament', '14% increased tether damage; +10% chance to inflict bleed.', m('tetherDamage', 'increased', 0.14), m('apply_bleed', 'flat', 0.10)),
      n('b', 'small', 'Closed Circuit', '+25% Triangulated Cage potency; 10% increased construct cast rate.', m('wireTrianglePrism', 'flat', 0.25), m('constructCastRate', 'increased', 0.10)),
      n('', 'keystone', 'Triangulated Cage', 'While you maintain 3 or more wired Constructs simultaneously, their centroid pulses an electrified 160-radius Arc-Cage Surge every 1.2 seconds that shocks and damages enemies caught inside the lattice; Constructs have 15% less effect duration.', m('wireTrianglePrism', 'flat', 1.0), m('effectDuration', 'more', -0.15, ['construct'])),
      n('tailA', 'notable', 'Winch & Reel', 'Using a movement skill (3s cooldown) winches your active Wires taut, yanking enemies within 95 range of any wire inward onto the wire\'s midpoint for physical razor damage and Bleed. 25% increased tether width.', m('wireWinchPull', 'flat', 1.0), m('tetherWidth', 'increased', 0.25)),
      n('tailB', 'notable', 'High-Voltage Mesh', '+45% Triangulated Cage and +40% Winch & Reel potency; +6% lightning penetration.', m('wireTrianglePrism', 'flat', 0.45), m('wireWinchPull', 'flat', 0.40), m('lightningPen', 'flat', 0.06)),
    ],
  },

  // =========================================================================
  // PROWESS — Feral Tag-Team & Fetch the Prey (Co-Op Beast Acrobatics)
  // =========================================================================
  {
    id: 'exp_p24_prw_feral_tag_team', wedge: 'prw', theme: 'nature', shape: 'fork', pass: 24,
    nodes: [
      n('entry', 'small', 'Hamstring Jaws', 'Bonded companions gain 14% increased size; +10% chance to inflict vulnerable.', m('minionSize', 'increased', 0.14, ['companion']), m('apply_vulnerable', 'flat', 0.10)),
      n('a', 'small', 'Loping Bound', 'Bonded companions gain 12% increased movement speed; +6% bond-share efficiency.', m('minionMoveSpeed', 'increased', 0.12, ['companion']), m('bondShare', 'flat', 0.06)),
      n('b', 'small', 'Relay Instinct', '+25% Feral Tag-Team potency; Downed companions recover 18% faster.', m('beastSwapBlitz', 'flat', 0.25), m('beastReviveSpeed', 'flat', 0.18)),
      n('', 'keystone', 'Feral Tag-Team', 'Using a movement skill within 420 range of your active Tamed Beast (5s cooldown) swaps your positions, unleashes dual 135-radius physical Rend Shockwaves at both departure points, and grants both of you 3.5 seconds of Tag-Team Blitz (+25% action speed and Phasing); movement skills have 12% slower cooldown recovery.', m('beastSwapBlitz', 'flat', 1.0), m('cooldownRecovery', 'more', -0.12, ['movement'])),
      n('tailA', 'notable', 'Fetch the Prey', 'Every 6 seconds, your active Tamed Beast clamps onto a distant non-boss enemy (160–420 range from you), drags them 140 units toward you, and inflicts Vulnerable for 4 seconds. Bonded companions gain 15% increased movement speed.', m('beastFetchDrag', 'flat', 1.0), m('minionMoveSpeed', 'increased', 0.15, ['companion'])),
      n('tailB', 'notable', 'Tandem Pounce', '+45% Feral Tag-Team and +40% Fetch the Prey potency; Bonded companions gain +12% critical strike chance.', m('beastSwapBlitz', 'flat', 0.45), m('beastFetchDrag', 'flat', 0.40), m('critChance', 'flat', 0.12, ['companion'])),
    ],
  },
];
