import { fatherPeriods, marchPeriods } from '../fieldbook/livingMotion';
import type { BodyActionPose } from '../../engine/bodyAction';
import type { BodyWalkPose } from '../../engine/bodyWalk';

// Fieldbook families describe art, not always anatomy. Beast also includes
// stationary plants, snakes and snails. Give the bounding gait only to
// known four-footed silhouettes. Unclassified paintings keep their own loop.
const quadrupeds = new Set([
  'stakebound_hound', 'pain_hound', 'barrow_hound', 'bone_steed', 'dusk_rider',
  'plains_wolf', 'thicket_stalker', 'fen_hound',
  'alpha_stalker', 'taiga_elk', 'the_bellwether',
  'sounder_boar', 'den_matron', 'den_whelp', 'dire_wolf', 'moon_howler', 'rime_hound',
  'gravemaw_hound', 'star_grazer',
  'comet_hound', 'bell_ram',
  'warg', 'lynx', 'wolverine', 'roe_deer', 'red_fox', 'salt_ibex',
  'manor_mouser', 'pale_hart', 'gloam_courser', 'prism_brock',
  'prismbrock_matriarch', 'veld_oryx', 'sun_hyrax', 'dust_pard', 'pan_jackal',
  'larder_pard', 'hunt_chimera', 'hunt_barghest', 'sod_boar', 'dust_lion', 'crag_lynx',
  'white_hart', 'cinder_jackal', 'caparison_destrier',
  'ult_primeval_alpha', 'ult_verdant_hart',
  'cinder_hound', 'hellhound', 'ash_whelp', 'emerald_prowler', 'murk_prowler', 'marsh_stalker',
  'pit_mauler', 'feral_aurochs', 'broken_ewe',
  'wool_sheep',
  'ruin_tailthief', 'river_otter',
  'briar_beast',
  'plague_carrier', 'rat_king',
]);

// Folded hocks spring together. Splayed feet keep contact with the ground.
const hoppers = new Set(['meadow_hare', 'snow_hare', 'jerboa', 'reed_frog', 'mere_leaper', 'marsh_toad', 'gorge_gulper', 'mushroomling']);
// Classify only paintings with feet or articulated roots. Bloom and Sylvan
// also cover airborne spores, detached boughs and stationary snares.
const walkers = new Set([
  'chained_tormentor',
  'vault_golem', 'stone_sentinel', 'sarcophagus_warden', 'ushabti_sentinel', 'ushabti_file', 'salt_husk',
  'candelabrum_hulk', 'glassguard_sentinel', 'fruiting_titan', 'rockling', 'karst_slinger', 'scree_shambler', 'wick_keeper', 'pallbearer', 'reliquary_ark',
  'sylvan_sapling', 'twig_snarl', 'treant_warden', 'elder_treant', 'sylvan_warden',
  'myconid_warrior', 'myconid_capcaller', 'bolete_brute', 'amanita_sovereign',
  'fungal_sporeling', 'fungal_brute',
]);
const crawlers = new Set([
  'shelf_lurker',
  'amnion_creeper', 'chrysalid_broodmother', 'clot_shambler', 'flesh_amalgam',
  'pyloric_warden', 'marrow_tyrant', 'gutwall_titan',
  'rootwild_coppice', 'rootwild_rhizarch', 'rootwild_thornfan', 'rootwild_brambleback', 'rootwild_burrling',
  'sepal_warden', 'seedcase_bombardier', 'tithe_gourd', 'gourdling', 'patch_lurker',
  'magma_lurker', 'blind_salamander', 'vent_salamander', 'pallid_creeper', 'pool_newt', 'saurian_bulwark',
  'scald_basker', 'scald_wallower', 'snapping_terrapin', 'welkin_tortoise',
]);
const grubs = new Set(['glowworm_grub', 'giant_maggot', 'maggot_queen', 'rockgrub']);
const sliders = new Set([
  'strangler_maw', 'bloodgorger', 'charnel_glutton', 'plaguefather', 'polyp_shepherd', 'bloat_mother', 'bloom_matron',
  'vat_sow', 'hemophage', 'vein_glutton',
  'toll_wretch', 'tide_whelk', 'mortar_whelk', 'lode_thrall', 'garden_snail', 'banded_slug', 'dripstone_snail', 'prism_snail', 'mire_leech', 'marrow_leech']);
const serpents = new Set([
  'scald_spawn', 'vent_lamprey',
  'marsh_adder', 'bog_strider', 'hooded_spitter', 'fang_priest', 'constrictor_knight',
  'siren_adder', 'coil_matriarch', 'bone_serpent', 'magma_worm', 'tract_worm',
]);

export type MotionKind = keyof typeof MOTION;

export function hasBoundingGait(kind: MotionKind) {
  return kind === 'bound' || kind === 'scamper';
}

// Drifting figures keep the same lift through casting and collapse as
// other hoverers. Travel only drives their painted streamers and regalia.
export function hasHoverLift(kind: MotionKind) {
  return kind === 'hover' || kind === 'drift';
}

export function motionKind(id: string, family: string, airborne: boolean): MotionKind {
  if (family === 'Training') return 'post';
  if (id === 'gnasher_hopper' || id === 'gnasher_prodder' || id === 'caparison_arbalist') return 'scurry';
  if (id === 'wayward_vanguard' || id === 'wayward_mender' || id === 'wayward_arcanist'
    || id === 'wayward_scout' || id === 'deadwake_gravewretch' || id === 'deadwake_revenant_knight'
    || id === 'deadwake_grave_wight' || id === 'barrow_wight' || id === 'hollow_huntsman') return 'longStep';
  if (id === 'magpie_snatch' || id === 'magpie_shrikeblade' || id === 'goblin_shaman') return 'scurry';
  if (id === 'nimbus_shepherd' || id === 'the_factor' || id === 'pyre_acolyte'
    || id === 'storm_acolyte' || id === 'depthkin_brute'
    || id === 'deadwake_bonecaller' || id === 'deadwake_pale_shepherd') return 'longStep';
  if (id === 'gnoll_longshot' || id === 'gnoll_impaler' || id === 'goblin_chief') return 'scurry';
  if (id === 'goblin_warboss' || id === 'beastkin_warbringer' || id === 'warband_chieftain'
    || id === 'camp_bannerman' || id === 'grind_bannerman' || id === 'lich_marshal'
    || id === 'toll_king' || id === 'gnoll_matron' || id === 'hobgoblin_taskmaster') return 'longStep';
  if (id === 'skeletal_fire_spellsword' || id === 'skeletal_cold_spellsword'
    || id === 'skeletal_storm_spellsword' || id === 'skeletal_venom_spellsword'
    || id === 'skeletal_assassin' || id === 'skeletal_duelist' || id === 'barrow_swordsaint'
    || id === 'skeletal_sentinel' || id === 'skeletal_cleric' || id === 'grave_shaman'
    || id === 'gravecaller') return 'longStep';
  if (id === 'crypt_lich') return 'drift';
  if (id === 'crimp_captain' || id === 'press_ganger' || id === 'gutter_shiv'
    || id === 'caravan_master' || id === 'compact_tallykeeper' || id === 'drove_reeve'
    || id === 'wayfarer_pilgrim' || id === 'wayfarer_hunter'
    || id === 'barrow_watchman' || id === 'barrow_gravemaker') return 'longStep';
  if (id === 'ult_sanctus_sentinel' || id === 'ult_ossuary_warden' || id === 'ult_charnel_dreadknight'
    || id === 'crusade_standard_bearer' || id === 'crusade_arbalest' || id === 'crusade_marshal'
    || id === 'bandit_fusilier' || id === 'bandit_matchlock' || id === 'crusade_culverin'
    || id === 'steppe_ronin' || id === 'bandit_wardcaster' || id === 'unmaker_acolyte') return 'longStep';
  if (id === 'first_dynast' || id === 'ult_woken_hollow' || id === 'barrow_lich') return 'drift';
  if (id === 'tithe_reaper' || id === 'marshal_molochai' || id === 'lord_molochai'
    || id === 'marshal_surtash' || id === 'marshal_vormaul' || id === 'marshal_bhorog'
    || id === 'horn_thegn' || id === 'sleepless_warden' || id === 'levin_thegn') return 'longStep';
  // Small hoppers cover nearly forty radii a second. One spring takes
  // the distance of several running steps. Keep the same hop silhouette.
  if (id === 'ash_hopper' || id === 'cave_cricket') return 'leap';
  if (id === 'emberling' || id === 'smoulderling' || id === 'cinderling'
    || id === 'cinderkin' || id === 'stygian_doll') return 'dash';
  if (id === 'seam_ripper' || id === 'graft_chirurgeon' || id === 'ossein_lancer'
    || id === 'amalgam_bonelord' || id === 'amalgam_gravewarden' || id === 'ossuary_lich'
    || id === 'skeletal_pyromancer' || id === 'skeletal_cryomancer'
    || id === 'skeletal_stormcaller' || id === 'skeletal_venomancer') return 'longStep';
  if (id === 'winter_king' || id === 'winter_herald' || id === 'hoarfrost_lancer'
    || id === 'avalanche_herald' || id === 'frost_witch' || id === 'gnoll_pyrekeeper'
    || id === 'fire_cultist' || id === 'ember_shepherd' || id === 'pyroclast_magus'
    || id === 'ruin_chanter') return 'longStep';
  if (id === 'volatile_zealot') return 'dash';
  if (id === 'hoarfrost_wight') return 'glide';
  if (id === 'drowned_oarsman' || id === 'barnacle_knight' || id === 'sunken_courtier'
    || id === 'vampire_thrall' || id === 'blood_cardinal') return 'longStep';
  if (id === 'tidebound_regent' || id === 'farshore_warden'
    || id === 'vampire_countess' || id === 'umbral_whisper') return 'glide';
  if (id === 'feeding_thrall') return 'scurry';
  if (id === 'night_hunter' || id === 'umbral_footpad') return 'dash';
  if (id === 'grave_hag' || id === 'mire_hag' || id === 'crowfeather_piper'
    || id === 'blowgun_wretch' || id === 'spore_caller') return 'longStep';
  if (id === 'verminkin_skulker') return 'scurry';
  if (id === 'beastkin_chaser' || id === 'beastkin_flayer' || id === 'gnoll_prowler'
    || id === 'gnoll_ravener' || id === 'gnoll_bonepicker') return 'scurry';
  if (id === 'beastkin_gorer' || id === 'beastkin_impaler' || id === 'beastkin_earthshaker'
    || id === 'beastlord_khan' || id === 'beastkin_ritualist' || id === 'beastkin_horncaller'
    || id === 'gnoll_howler') return 'longStep';
  if (id === 'gnoll_trapper' || id === 'goblin_sapper') return 'scurry';
  if (id === 'gaff_wrangler' || id === 'bandit_trapsmith' || id === 'ashen_houndmaster'
    || id === 'shadow_bailiff' || id === 'drowned_hauler' || id === 'bandit_keeper'
    || id === 'miasma_piper' || id === 'ninth_haruspex' || id === 'bandit_grenadier'
    || id === 'bandit_powder_witch') return 'longStep';
  if (id === 'mirage_dancer') return 'dash';
  if (id === 'sun_priest' || id === 'mirage_khagan' || id === 'hex_scrivener'
    || id === 'dusk_advocate' || id === 'ledger_arbiter' || id === 'hex_weaver'
    || id === 'transfusion_acolyte' || id === 'amalgam_fleshweaver'
    || id === 'meteor_herald' || id === 'cinder_chorister') return 'longStep';
  if (id === 'cistern_crone') return 'hover';
  if (id === 'tempo_drummer' || id === 'vent_shaman' || id === 'scald_lancer') return 'wade';
  if (id === 'cadence_fencer' || id === 'cadence_cantor' || id === 'cadence_maestro' || id === 'warband_skald') return 'longStep';
  if (id === 'vermin_piper') return 'scurry';
  if (id === 'brine_cantor') return 'hover';
  if (id === 'dread_fiend' || id === 'abyssal_flayer') return 'scurry';
  if (id === 'brimstone_cantor' || id === 'doomherald' || id === 'vent_priest') return 'longStep';
  if (id === 'hellgate_caller') return 'hover';
  if (id === 'canopic_jackal' || id === 'canopic_vizier' || id === 'canopic_bearer') return 'longStep';
  if (id === 'sirocco_hourglass_diviner') return 'hover';
  if (id === 'charnel_ghoul' || id === 'deadwake_ghoul') return 'scurry';
  if (id === 'gorged_ghoul') return 'longStep';
  if (id === 'bombard_demon') return 'dash';
  if (id === 'deadwake_hollow_choir' || id === 'conclave_blood_demon') return 'hover';
  if (id === 'ash_wretch' || id === 'lash_maiden') return 'scurry';
  if (id === 'skinshed_dervish') return 'glide';
  if (id === 'ashling' || id === 'gloam' || id === 'gloomling') return 'hover';
  if (id === 'kettle_minnow') return 'skip';
  if (id === 'depthkin_lurker') return 'glide';
  if (id === 'bog_dweller') return 'crawl';
  if (id === 'stilt_strider' || id === 'rime_skater' || id === 'hunt_wendigo') return 'wade';
  if (id === 'spout_hopper') return 'spring';
  if (id === 'mesa_baboon' || id === 'baboon_king' || id === 'werewolf') return 'scurry';
  if (id === 'feral_hen' || id === 'dooryard_hen') return 'dash';
  // Display flights are visual only. They do not grant the actor flight.
  if (id === 'spirit_wisp' || id === 'soul_mote' || id === 'flame_sprite'
    || id === 'flame_core' || id === 'emberwisp' || id === 'ember_wisp' || id === 'lorn_shade') return 'hover';
  if (id === 'abyssal_tyrant' || id === 'imp' || id === 'fulgur_imp' || id === 'demonkin_darter'
    || id === 'archfiend_legate' || id === 'cavern_shrieker' || id === 'finger_mage') return 'hover';
  if (id === 'tomb_dove' || id === 'cloud_grazer' || id === 'aphelion_watcher') return 'hover';
  if (id === 'the_magpie_king' || id === 'shrike_juggler' || id === 'mockthrush' || id === 'canopic_falcon'
    || id === 'snow_owl' || id === 'stream_shrike' || id === 'crag_condor' || id === 'gale_swift'
    || id === 'dune_vulture' || id === 'carrion_shrike') return 'hover';
  if (id === 'colossus_shard' || id === 'zombie_crawler') return 'crawl';
  if (id === 'fern_stalker' || id === 'verdant_tyrant') return 'bound';
  if (id === 'rootlash_snapper') return 'glide';
  if (id === 'ult_ravenous_husk') return 'scurry';
  if (id === 'abyssal_crawler' || id === 'searing_spawn') return 'dash';
  if (id === 'abyssal_wretch') return 'glide';
  if (id === 'abyssal_render' || id === 'abyssal_vanguard' || id === 'cinder_fiend'
    || id === 'chalice_blood_avatar') return 'scurry';
  if (id === 'hive_sovereign' || id === 'ult_royal_broodqueen' || id === 'ult_chitin_queen'
    || id === 'dune_stalker' || id === 'spitting_horror' || id === 'bulwark_scuttler'
    || id === 'primeval_spawn' || id === 'depthkin_crawler') return 'scurry';
  if (id === 'hive_royal_guard' || id === 'broodling' || id === 'swarmling'
    || id === 'sand_skitterer' || id === 'husk_swarmer' || id === 'spinney_broodling'
    || id === 'vile_spawn' || id === 'blood_mite' || id === 'scuttle_mite') return 'dash';
  if (id === 'marrowgrub') return 'inchworm';
  if (id === 'vault_tick' || id === 'starfall_shardling') return 'dash';
  if (id === 'gnomon_lancer' || id === 'rubblekin' || id === 'skyglass_lurker' || id === 'glass_stalker') return 'scurry';
  if (id === 'bauble_golem') return 'heavyScuttle';
  if (id === 'meridian_crawler') return 'glide';
  if (id === 'gutter_roach' || id === 'woodgrouse' || id === 'ptarmigan'
    || id === 'strand_piper' || id === 'dust_quail') return 'dash';
  if (id === 'pen_harrower') return 'scurry';
  if (id === 'bog_heron' || id === 'greylag_goose') return 'wade';
  if (id === 'wool_aphid' || id === 'gilded_scuttler' || id === 'land_crab') return 'scurry';
  if (id === 'pale_strider') return 'glide';
  if (id === 'kettleback' || id === 'sap_sleeper' || id === 'mole_cricket'
    || id === 'shore_crab' || id === 'hermit_scuttler' || id === 'vent_crab'
    || id === 'strand_drummer' || id === 'dripstone_weaver' || id === 'cinderback') return 'heavyScuttle';
  if (id === 'false_sovereign' || id === 'ult_ironshell_goliath' || id === 'plague_spitter') return 'heavyScuttle';
  if (id === 'ant_trail' || id === 'breach_emberkin') return 'scurry';
  if (id === 'mudpot_skipper') return 'skip';
  if (id === 'sandmaw_burrower') return 'coil';
  if (id === 'basilisk') return 'crawl';
  if (id === 'brood_coiler') return 'glide';
  if (id === 'breach_rimehusk') return 'glide';
  if (id === 'breach_spawn' || id === 'breach_pyrelight' || id === 'breach_hollowchill'
    || id === 'breach_arcling' || id === 'breach_stormveil' || id === 'breach_gnawmouth'
    || id === 'vessel_ashkarra' || id === 'vessel_thulvane' || id === 'vessel_vexira' || id === 'vessel_nulgrave') return 'hover';
  if (id === 'primeval_wyrm_head') return 'wyrm';
  if (id === 'lord_surtash' || id === 'hunt_roc') return 'hover';
  if (id === 'lord_bhorog') return 'step';
  if (id === 'lord_morgrath') return 'crawl';
  if (id === 'ult_ossuary_leviathan') return 'coil';
  if (id === 'stormcrown_caller') return 'default';
  if (fatherPeriods.has(id)) return 'carry';
  if (id === 'siege_hulk' || id === 'primeval_ironbell' || id === 'canopic_palanquin' || id === 'frost_bier') return 'carry';
  if (id === 'panoply_saint' || id === 'saint_crown' || id === 'saint_hand') return 'suspend';
  if (id === 'glasschanter' || id === 'discord_siren' || id.startsWith('chord_facet_')
    || id === 'hushmaiden' || id === 'marshal_nyxara' || id === 'lord_nyxara'
    || id === 'marshal_ozrimoth' || id === 'lord_ozrimoth') return 'hover';
  if (id === 'vigil_altarpiece' || id === 'altar_taper' || id === 'vigil_seal') return 'suspend';
  if (id === 'wickling' || id === 'scree_skitter') return 'scurry';
  if (id === 'titan_cindergait') return 'trudge';
  if (id === 'geodeling' || id === 'ember_elemental' || id === 'gale_elemental' || id === 'frost_elemental') return 'hover';
  if (airborne || family === 'Spirit' || id === 'will_o_wisp') return 'hover';
  if (id === 'powder_wagon' || id === 'gloom_coach' || id === 'blood_cortege' || id === 'caravan_cart') return 'roll';
  if (id === 'starfall_prism' || id === 'lesser_brute' || id === 'lesser_conjurer' || id === 'lesser_herald') return 'hover';
  if (id === 'gilded_scamp') return 'dash';
  if (id === 'gilded_hoarder' || id === 'the_antipode') return 'longStep';
  if (id === 'maze_bull' || id === 'tidewrack_shambler'
    || id === 'verminkin_broodpriest' || id === 'pox_bearer') return 'step';
  if (id === 'marshal_morgrath') return 'crawl';
  if (id === 'grave_mite') return 'dash';
  if (id === 'shepherds_hound' || id === 'whistle_marmot' || id === 'arcane_familiar'
    || id === 'goblin_wolfrider' || id === 'perigee_hound') return 'scamper';
  if (id === 'gutter_rat' || id === 'warren_rat' || id === 'fester_rat'
    || id === 'vermin_tide' || id === 'squirrel' || id === 'muck_farrow') return 'scamper';
  if (id === 'cave_gnasher' || id === 'gnasher_whelp' || id === 'great_gnasher') return 'spring';
  if (id === 'crag_chorister' || id === 'veilstalker' || id === 'gloom_stalker') return 'scurry';
  if (marchPeriods.has(id)) return 'march';
  if (quadrupeds.has(id)) return 'bound';
  if (hoppers.has(id)) return 'hop';
  if (crawlers.has(id)) return 'crawl';
  if (walkers.has(id) || family === 'Upright' || family === 'Townsfolk' || family === 'Undead') return 'step';
  if (grubs.has(id)) return 'grub';
  if (sliders.has(id)) return 'glide';
  if (id === 'caul_tick' || id === 'seep_burrower') return 'scuttle';
  if (family === 'Arthropod' || id === 'shore_crab' || id === 'sand_scorpion') return 'scuttle';
  if (family === 'Coiled' || serpents.has(id)) return 'coil';
  return 'default';
}

// Cycle is measured in radii of real ground travel. Idle controls the painted
// joints, independently of the small continuous weight transfer below.
export const MOTION = {
  // Tiny runners cover 19–25 radii per second. Keep their scuttle at a third of the usual cadence.
  // A file of fish leaps one by one inside the brush, including its leader.
  skip:    { cycle: 15, rate: 1.8, idle: .12, breath: 0 },
  leap:    { cycle: 23, rate: 2.8, idle: .28, breath: .35 },
  wade:    { cycle: 10.4, rate: 2, idle: .25, breath: .22 },
  dash:    { cycle: 12, rate: 4.2, idle: .35, breath: .22 },
  scurry:  { cycle: 7.8, rate: 4.2,  idle: .35, breath: .22 },
  carry:   { cycle: 3.25, rate: 1.4, idle: .3, breath: 0 },
  trudge:  { cycle: 1.05, rate: 1.0, idle: .28, breath: .15 },
  suspend: { cycle: 0, rate: 2 * Math.PI / 5.2, idle: .25, breath: 0 },
  roll:    { cycle: 9.2, rate: 1.2,  idle: .24, breath: 0 },
  step:    { cycle: 3.8, rate: 2.65, idle: .42, breath: .55 },
  // Keep a walking weight transfer for small bipeds moving 11 radii per second.
  longStep: { cycle: 7.4, rate: 2.65, idle: .42, breath: .55 },
  march:   { cycle: 5.2, rate: 2.0,  idle: .32, breath: .38 },
  // Small runners cover many collision radii per second. Lengthen the
  // distance per stride without reducing animation samples or game speed.
  scamper: { cycle: 11.4, rate: 3.1, idle: .52, breath: .70 },
  spring:  { cycle: 9.6, rate: 3.65, idle: .28, breath: .54 },
  bound:   { cycle: 4.8, rate: 3.1,  idle: .52, breath: .70 },
  hop:     { cycle: 5.6, rate: 3.65, idle: .28, breath: .54 },
  crawl:   { cycle: 3.2, rate: 1.85, idle: .36, breath: .26 },
  // The long-legged predators cover more ground on each placement.
  // Keep the same lateral transfer, attack brace and pose sampling.
  heavyScuttle: { cycle: 4.2, rate: 4.2, idle: .35, breath: .22 },
  scuttle: { cycle: 2.6, rate: 4.2,  idle: .35, breath: .22 },
  // The tiny marrowgrub covers 31 radii a second. Keep one complete
  // contraction near a second, with the plates supplying all the motion.
  inchworm: { cycle: 32, rate: 1.4, idle: 0, breath: 0 },
  grub:    { cycle: 9.6, rate: 1.4,  idle: 0,   breath: 0 },
  glide:   { cycle: 7.2, rate: 1.65, idle: .16, breath: .1 },
  // Vhorun advances less than one radius per second. Keep its weight
  // transfer smooth within the existing 240-pose cache budget.
  wyrm:    { cycle: 3.15, rate: 1.35, idle: .58, breath: .42 },
  coil:    { cycle: 5.2, rate: 2.15, idle: .58, breath: .42 },
  hover:   { cycle: 0,   rate: 2.1,  idle: .78, breath: .32 },
  drift:   { cycle: 7.2, rate: 1.6,  idle: .43, breath: .24 },
  post:    { cycle: 0,   rate: 0,    idle: 0,   breath: 0 },
  default: { cycle: 0,   rate: 3.4,  idle: .68, breath: 1 },
} as const;

export function applyCreatureMotion(ctx: CanvasRenderingContext2D, kind: MotionKind,
  radius: number, idlePhase: number, flying: boolean, action?: BodyActionPose, walk?: BodyWalkPose): void {
  if (kind === 'suspend') {
    ctx.translate(0, -Math.min(5, radius * .17) * (1 + .47 * Math.sin(idlePhase)));
    return;
  }
  const hop = kind === 'hop' || kind === 'spring' || kind === 'leap';
  const quick = kind === 'inchworm' || kind === 'dash' || kind === 'scuttle' || kind === 'heavyScuttle' || kind === 'scurry';
  if (hasHoverLift(kind) && !flying) {
    ctx.translate(0, -Math.min(5, radius * .25) * (1 + .6 * Math.sin(idlePhase)));
  }
  // The existing skill supplies facing, windup and release. A lunge adds
  // reach, a floating caster rises under load, a crawler braces down.
  if (action) {
    const load = action.prepare ?? 0, fire = action.strike ?? 0;
    if (hasHoverLift(kind)) ctx.translate(0, radius * (.09 * fire - .18 * load));
    const beast = hasBoundingGait(kind) || kind === 'march';
    if (beast || quick || hop || kind === 'crawl') {
      const drive = beast ? .18 * fire - .10 * load : .07 * fire - .04 * load;
      ctx.rotate(action.facing);
      ctx.translate(radius * drive, 0);
      ctx.scale(1 + .5 * drive, 1 - .3 * drive);
      ctx.rotate(-action.facing);
    }
    return;
  }
  // The wheels, foot or contracting rings supply the motion. Avoid whole-body yaw.
  if (!walk || !MOTION[kind].cycle || kind === 'drift' || kind === 'skip' || kind === 'inchworm' || kind === 'grub' || kind === 'glide' || kind === 'roll' || kind === 'trudge' || kind === 'carry') return;
  const phase = walk.travel * 2 * Math.PI / MOTION[kind].cycle;
  const side = Math.sin(phase) * walk.weight, beat = Math.cos(phase * 2) * walk.weight;
  if (hop) ctx.translate(0, -radius * .32 * Math.max(0, side));
  ctx.rotate(walk.direction);
  if (hop) {
    // The painted hocks extend at the crest. Keep the ground shadow planted
    // and lift in screen space, even when travelling vertically.
    ctx.scale(1 + .12 * side, 1 - .08 * side);
  } else if (kind === 'crawl') {
    ctx.translate(.018 * radius * beat, .035 * radius * side);
    ctx.rotate(.082 * side);
  } else if (kind === 'march') {
    // Rock across the supporting pair, with two small settles per stride.
    ctx.translate(.012 * radius * beat, .034 * radius * side);
    ctx.rotate(.026 * side);
    ctx.scale(1 - .012 * beat, 1 + .012 * beat);
  } else if (hasBoundingGait(kind)) {
    // Gather the haunches, then extend through the airborne half-stride.
    const reach = Math.cos(phase) * walk.weight;
    ctx.translate(.065 * radius * side, 0);
    ctx.scale(1 + .065 * reach, 1 - .04 * reach);
  } else {
    const coil = kind === 'coil' || kind === 'wyrm';
    ctx.translate((coil ? 0 : .025) * radius * beat, radius * side * (coil ? .07 : quick ? .024 : .046));
    ctx.rotate(side * (coil ? .09 : quick ? .024 : .045));
  }
  ctx.rotate(-walk.direction);
}

// These breakable pieces have their own targets and attacks. Reproduce the
// parent's step about its centre, then let each neck take up the weight.
// Never write a visual offset back into the actor or its socket.
const stepMounts = new Map([
  ['ogre_maw_ember', 'twinmaw_ettin'], ['ogre_maw_rime', 'twinmaw_ettin'],
  ['hordefather_warhorn', 'goblin_colossus'], ['hordefather_idol', 'goblin_colossus'],
  ['war_banner_mast', 'hollow_bannerman'], ['swung_censer', 'thurible_bearer'],
  ['soul_cistern', 'cistern_warden'], ['tomb_phylactery', 'tomb_regent'],
]);
export function applyMountedStep(ctx: CanvasRenderingContext2D, id: string,
  host: string | undefined, radius: number, facing: number, dx: number, dy: number, walk: BodyWalkPose): void {
  if (!host || stepMounts.get(id) !== host) return;
  const cos = Math.cos(facing), sin = Math.sin(facing);
  const x = radius * (dx * cos - dy * sin), y = radius * (dx * sin + dy * cos);
  ctx.translate(-x, -y);
  applyCreatureMotion(ctx, 'step', radius, 0, false, undefined, walk);
  ctx.translate(x, y);
  if (host !== 'twinmaw_ettin') return;
  const phase = walk.travel * 2 * Math.PI / MOTION.step.cycle;
  const side = Math.sign(dy), drive = side * Math.sin(phase - .48) * walk.weight;
  ctx.rotate(facing);
  ctx.translate(.145 * radius * drive, .048 * radius * walk.weight * Math.cos(phase - .48));
  ctx.rotate(.115 * side * Math.sin(phase - 1.08) * walk.weight);
  ctx.rotate(-facing);
}

/** The post rocks about its foot on a confirmed hit, then seats itself.
 * A stone block has far less give than a tied plank. */
export function postRecoil(hitFlash: number, stone: boolean): number {
  const age = 1 - Math.min(1, hitFlash / .15);
  return age >= 1 ? 0 : (stone ? .065 : .21) * Math.sin(age * 2.2 * Math.PI) * (1 - age) ** 1.5;
}
