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
      n('', 'keystone', 'Glacial Avalanche', '+2 maximum Ice Golems, at 3× mana reservation. Commanding more than 3 Ice Golems triggers a crushing Glacial Avalanche landslide.', m('minionMaxCount', 'flat', 2, ['body:ice_golem']), m('summonReservation_summon_ice_golem', 'more', 2.0), m('iceGolemAvalanche', 'flat', 1.0)),
      n('tailA', 'notable', 'Walking Frostwall', 'Active Ice Golems act as living Frostwalls that block projectiles, shove lesser foes, and pulse chilling Hoarfrost. +15% Ice Golem life.', m('iceGolemFrostwall', 'flat', 1.0), m('minionLife', 'increased', 0.15, ['body:ice_golem'])),
      n('tailB', 'notable', 'Brittle Rime-Core', 'Ice Golems gain massive critical chance and multiplier and shatter on death, but receive more enemy critical strikes.', m('iceGolemBrittleCrit', 'flat', 1.0), m('iceGolemDeathShatter', 'flat', 0.22)),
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
      n('', 'keystone', 'Tectonic Meteor', 'Stone Golems gain 50% more life, but walk 40% slower. Movement skills catapult your Stone Golem into a stunning Tectonic Crater.', m('stoneGolemMeteor', 'flat', 1.0), m('minionLife', 'more', 0.50, ['body:stone_golem']), m('minionMoveSpeed', 'more', -0.40, ['body:stone_golem'])),
      n('tailA', 'notable', 'Granite Cue-Ball', 'Melee and fissure skills near your Stone Golem bowl it forward through enemies. Stone Golems gain 20% increased size.', m('stoneGolemBowl', 'flat', 1.0), m('minionSize', 'increased', 0.20, ['body:stone_golem'])),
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
      n('', 'keystone', 'Critical Meltdown', 'Over-stoking or critically wounding a Superheated Fire Golem detonates a Solar Meltdown and halves reform time; 15% less energy shield.', m('fireGolemMeltdown', 'flat', 1.0), m('fireGolemSuperheat', 'flat', 0.50), m('energyShield', 'more', -0.15)),
      n('tailA', 'notable', 'Stoked Reactor', 'Fire skills cast near your Fire Golem stack Superheat, growing its size, aura, and fire damage at a life burn cost. +18% Fire Golem life.', m('fireGolemSuperheat', 'flat', 1.0), m('minionLife', 'increased', 0.18, ['body:fire_golem'])),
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
      n('', 'keystone', 'Crimson Pop', 'Healing feeds your Blood Golem\'s reservoir to rupture a bleeding Crimson Nova and Life Orbs. +25% Blood Golem life; 15% less ward gained.', m('bloodGolemReservoir', 'flat', 1.0), m('minionLife', 'increased', 0.25, ['body:blood_golem']), m('wardGain', 'more', -0.15)),
      n('tailA', 'notable', 'Arterial Tether', 'Links you and your Blood Golem with a searing Crimson Wire; spending or losing life empowers the Golem. 20% increased tether width.', m('bloodGolemTether', 'flat', 1.0), m('tetherWidth', 'increased', 0.20)),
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
      n('', 'keystone', 'Charnel Siege-Engine', '+2 maximum Skeletons, but 20% less Skeleton life. Fallen or expiring Skeletons launch a bouncing Ricocheting Skull.', m('minionMaxCount', 'flat', 2, ['minion:skeleton']), m('skelDeathRicochet', 'flat', 1.0), m('minionLife', 'more', -0.20, ['minion:skeleton'])),
      n('tailA', 'notable', 'Marrow Munitions', 'Fissure, warcry, and throw skills hurl your weakest Skeleton as an explosive Bone Shrapnel cannonball. +18% Skeleton life.', m('skelCatapultToss', 'flat', 1.0), m('minionLife', 'increased', 0.18, ['minion:skeleton'])),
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
      n('tailA', 'notable', 'Rolling Charges', 'Projectile and movement skills magnetically bowl nearby armed Mines toward your aim with bonus detonation damage. +12% mine cooldown recovery.', m('mineKickBowl', 'flat', 1.0), m('cooldownRecovery', 'increased', 0.12, ['mine'])),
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
      n('', 'keystone', 'Resonant Chorus', 'Songs and Warcries ring a damaging, ally-mending Totemic Refrain from active Totems and extend their duration; 15% less Song/Warcry hit damage.', m('totemVoiceEcho', 'flat', 1.0), m('damage', 'more', -0.15, ['song']), m('damage', 'more', -0.15, ['warcry'])),
      n('tailA', 'notable', 'Wandering Idols', 'Idle Totems periodically leapfrog toward enemies with a slowing tremor and ally Ward. Totems gain 20% increased maximum life.', m('totemHopStride', 'flat', 1.0), m('minionLife', 'increased', 0.20, ['totem'])),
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
      n('', 'keystone', 'Triangulated Cage', 'Maintaining 3+ wired Constructs pulses a shocking Arc-Cage Surge at their center; Constructs have 15% less effect duration.', m('wireTrianglePrism', 'flat', 1.0), m('effectDuration', 'more', -0.15, ['construct'])),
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
      n('', 'keystone', 'Feral Tag-Team', 'Movement skills swap places with your Tamed Beast, unleashing dual Rend Shockwaves and Tag-Team Blitz; 12% slower movement cooldowns.', m('beastSwapBlitz', 'flat', 1.0), m('cooldownRecovery', 'more', -0.12, ['movement'])),
      n('tailA', 'notable', 'Fetch the Prey', 'Your active Tamed Beast periodically drags distant foes toward you and inflicts Vulnerable. +15% companion movement speed.', m('beastFetchDrag', 'flat', 1.0), m('minionMoveSpeed', 'increased', 0.15, ['companion'])),
      n('tailB', 'notable', 'Tandem Pounce', '+45% Feral Tag-Team and +40% Fetch the Prey potency; Bonded companions gain +12% critical strike chance.', m('beastSwapBlitz', 'flat', 0.45), m('beastFetchDrag', 'flat', 0.40), m('critChance', 'flat', 0.12, ['companion'])),
    ],
  },
];
