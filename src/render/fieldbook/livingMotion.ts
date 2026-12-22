import type {Brush} from './portraitInk';

// Grounded four-beat walkers. The same roster supplies the body gait and
// the independent breathing periods used by the fieldbook brush.
export const marchPeriods: ReadonlyMap<string, number> = new Map([
  ['hunt_draugr', 7.7],
  ['balor_warlord', 5.5], ['hellion_tyrant', 6.4], ['emberkin_matriarch', 5.7],
  ['canopic_ape', 5.5], ['sand_regent', 6.4], ['season_king', 8.4], ['heartwood_shepherd', 5.8],
  ['the_ashmother', 5.1], ['yeti', 4.5], ['yeti_alpha', 5.6],
  ['the_long_yoke', 5.8], ['muck_sow', 4.3],
  ['pyre_titan', 6.3], ['hatebound_hulk', 5.1], ['lord_vormaul', 6.4],
  ['stone_golem', 5.8], ['fire_golem', 3.6], ['ice_golem', 4.8], ['blood_golem', 3.2],
  ['bone_golem', 4.6], ['slag_brute', 5.6], ['ruin_sentinel', 6.4], ['petrified_warden', 5.4],
  ['spur_harrow', 4.8], ['vault_sphinx', 5.8],
  ['fumelung', 4.6], ['plague_bloat', 5.1], ['vile_broodmother', 4.8], ['brood_matron', 4.2],
  ['migration_strider', 3.8], ['roost_dragon', 5.8], ['siegeback_aurochs', 4.1],
  ['tundra_behemoth', 4.8], ['rimeclad_elder', 4.6], ['ult_mammoth_matriarch', 4.2],
  ['boulderback', 4], ['sarsen_ram', 3.8], ['rime_wrecker', 3.6],
  ['migration_aurochs', 3.3], ['migration_tusker', 4], ['wilds_behemoth', 4.4],
  ['great_aurochs', 3.8], ['mireback_tusker', 4.1], ['stormbrow_bull', 3.4],
  ['cinder_howdah', 3.6], ['ult_sun_throne_howdah', 4.4], ['ult_astral_behemoth', 5.4],
  ['plow_ox', 5.4],
  ['sepulcher_apis', 4.8], ['sapbleeder', 4.8],
]);

// Each commander and both breakable mantles read the same idle clock.
// In motion the equipment is sampled from the carrier's travelled distance.
const fathers = new Map<string, number>();
const mantles = new Map<string, number>();
for (const [id, voice, heart, period] of [
  ['grave_colossus', 'gravefather_knell', 'gravefather_reliquary', 6.4],
  ['herd_colossus', 'herdfather_wardrum', 'herdfather_standard', 5.8],
  ['pyre_colossus', 'pyrefather_censer', 'pyrefather_icon', 5.5],
  ['carven_colossus', 'harvestfather_lantern', 'harvestfather_gourd', 5.9],
  ['chitin_colossus', 'swarmfather_shrillcase', 'swarmfather_clutch', 4.8],
  ['gnoll_colossus', 'packfather_skin', 'packfather_cache', 5.2],
] as const) {
  fathers.set(id, period);
  mantles.set(voice, period);
  mantles.set(heart, period);
}
export const fatherPeriods: ReadonlyMap<string, number> = fathers;

// These paintings have two states. At rest a clock drives feelers, jaws
// and other details. In motion a separate set of frames follows travel.
// The values here are seconds per idle cycle, independent of stride length.
export const articulated: ReadonlyMap<string, number> = new Map([
  ...fatherPeriods,
  ['townsfolk_patron', 6.15], ['townsfolk_lodger', 7.35],
  ['borough_villager', 5.85], ['borough_warden', 6.45],
  ['wayward_vanguard', 5.78], ['wayward_mender', 6.28], ['wayward_arcanist', 5.87],
  ['wayward_scout', 4.86], ['deadwake_gravewretch', 5.38], ['deadwake_revenant_knight', 6.85],
  ['deadwake_grave_wight', 6.35], ['barrow_wight', 6.65], ['caparison_arbalist', 4.54],
  ['gnasher_hopper', 3.84], ['gnasher_prodder', 4.86], ['hollow_huntsman', 6.18],
  ['magpie_snatch', 3.85], ['magpie_shrikeblade', 5.1], ['nimbus_shepherd', 6.75],
  ['the_factor', 5.85], ['pyre_acolyte', 4.95], ['storm_acolyte', 4.35],
  ['goblin_shaman', 4.6],
  ['depthkin_brute', 6.35], ['deadwake_bonecaller', 5.8], ['deadwake_pale_shepherd', 7.1],
  ['goblin_warboss', 5.9], ['beastkin_warbringer', 6.55], ['warband_chieftain', 5.75],
  ['goblin_chief', 4.55], ['camp_bannerman', 5.25], ['grind_bannerman', 6.2],
  ['lich_marshal', 6.8], ['toll_king', 6.35], ['gnoll_matron', 5.8],
  ['gnoll_longshot', 5.3], ['gnoll_impaler', 4.35], ['hobgoblin_taskmaster', 5.2],
  ['skeletal_fire_spellsword', 4.65], ['skeletal_cold_spellsword', 5.8], ['skeletal_storm_spellsword', 4.5],
  ['skeletal_venom_spellsword', 5.35], ['skeletal_assassin', 4.23], ['skeletal_duelist', 5.22],
  ['barrow_swordsaint', 6.44], ['skeletal_sentinel', 5.85], ['skeletal_cleric', 6.1],
  ['grave_shaman', 5.32], ['gravecaller', 7.2], ['crypt_lich', 6.75],
  ['crimp_captain', 5.8], ['press_ganger', 4.85], ['gutter_shiv', 4.12],
  ['caravan_cart', 4.65], ['caravan_master', 5.4], ['compact_tallykeeper', 6.15],
  ['wayfarer_pilgrim', 6.4], ['wayfarer_hunter', 5.2], ['drove_reeve', 5.8],
  ['barrow_watchman', 6.3], ['barrow_gravemaker', 6.85], ['barrow_lich', 7.5],
  ['ult_sanctus_sentinel', 6.8], ['ult_ossuary_warden', 6.1], ['ult_charnel_dreadknight', 5.6],
  ['crusade_standard_bearer', 5.7], ['crusade_arbalest', 5.25], ['crusade_marshal', 6.4],
  ['bandit_fusilier', 4.6], ['bandit_matchlock', 6.05], ['crusade_culverin', 6.3],
  ['steppe_ronin', 6.15], ['bandit_wardcaster', 5.55], ['unmaker_acolyte', 5.75],
  ['tithe_reaper', 4.8], ['marshal_molochai', 5.9], ['lord_molochai', 7.6],
  ['marshal_surtash', 4.45], ['marshal_vormaul', 6.3], ['marshal_bhorog', 5.8],
  ['horn_thegn', 6.7], ['sleepless_warden', 7.2], ['levin_thegn', 4.9],
  ['first_dynast', 7.8], ['ult_woken_hollow', 5.4],
  ['seam_ripper', 4.4], ['graft_chirurgeon', 6.2], ['ossein_lancer', 5.25], ['amalgam_bonelord', 5.95], ['amalgam_gravewarden', 6.1],
  ['skeletal_pyromancer', 4.55], ['skeletal_cryomancer', 5.85], ['skeletal_stormcaller', 4.45], ['skeletal_venomancer', 5.5], ['ossuary_lich', 7.1],
  ['winter_king', 6.8], ['winter_herald', 5.6], ['hoarfrost_lancer', 4.8],
  ['avalanche_herald', 6.4], ['frost_witch', 5.75], ['hoarfrost_wight', 5.1],
  ['gnoll_pyrekeeper', 4.85], ['fire_cultist', 4.55], ['ember_shepherd', 5.85],
  ['pyroclast_magus', 6.25], ['volatile_zealot', 3.72], ['ruin_chanter', 5.4],
  ['drowned_oarsman', 5.35], ['barnacle_knight', 6.25], ['sunken_courtier', 4.95],
  ['tidebound_regent', 6.6], ['farshore_warden', 6.35], ['vampire_countess', 6.8],
  ['vampire_thrall', 4.55], ['blood_cardinal', 5.95], ['feeding_thrall', 3.85],
  ['night_hunter', 4.2], ['umbral_footpad', 3.95], ['umbral_whisper', 5.65],
  ['hill_giant', 5.65], ['frost_giant', 6.5], ['troll_mauler', 5.25],
  ['troll_cairncaller', 6.6], ['troll_bridgewarden', 5.8], ['cindermaw_toolthief', 5.15],
  ['grave_hag', 6.25], ['mire_hag', 5.45], ['crowfeather_piper', 4.9],
  ['blowgun_wretch', 4.55], ['spore_caller', 5.9], ['verminkin_skulker', 3.7],
  ['beastkin_gorer', 4.75], ['beastkin_chaser', 4.2], ['beastkin_flayer', 3.85],
  ['beastkin_impaler', 5.45], ['beastkin_earthshaker', 6.25], ['beastlord_khan', 6.8],
  ['beastkin_ritualist', 5.75], ['beastkin_horncaller', 6.2], ['gnoll_howler', 5.4],
  ['gnoll_prowler', 3.95], ['gnoll_ravener', 4.6], ['gnoll_bonepicker', 4.25],
  ['gaff_wrangler', 4.8], ['bandit_trapsmith', 4.5], ['gnoll_trapper', 3.9],
  ['ashen_houndmaster', 5.7], ['shadow_bailiff', 5.1], ['drowned_hauler', 6.4],
  ['bandit_keeper', 4.6], ['miasma_piper', 5.3], ['ninth_haruspex', 6],
  ['goblin_sapper', 3.75], ['bandit_grenadier', 4.8], ['bandit_powder_witch', 5.15],
  ['mirage_dancer', 3.85], ['sun_priest', 5.6], ['mirage_khagan', 6.4],
  ['hex_scrivener', 4.6], ['dusk_advocate', 5.7], ['ledger_arbiter', 5.1],
  ['hex_weaver', 4.7], ['transfusion_acolyte', 4.2], ['amalgam_fleshweaver', 5.8],
  ['meteor_herald', 5.3], ['cinder_chorister', 4.2],
  ['tempo_drummer', 4], ['vent_shaman', 5.4], ['scald_lancer', 5.2],
  ['cadence_fencer', 3.8], ['cadence_cantor', 5.6], ['cadence_maestro', 4.7],
  ['vermin_piper', 3.9], ['warband_skald', 5.8],
  ['dread_fiend', 3.7], ['abyssal_flayer', 3.4],
  ['brimstone_cantor', 4.9], ['doomherald', 5.6], ['vent_priest', 4.6],
  ['canopic_jackal', 3.8], ['canopic_vizier', 5.6], ['canopic_bearer', 4.8],
  ['charnel_ghoul', 4.9], ['deadwake_ghoul', 3.4], ['gorged_ghoul', 5.9],
  ['deadwake_plague_bearer', 5.2], ['patient_zero', 6.1],
  ['bombard_demon', 3.3], ['pit_lord', 5.6],
  ['the_antipode', 4.8], ['gilded_scamp', 2.9], ['gilded_hoarder', 4.1],
  ['shepherds_hound', 3.6], ['broken_ewe', 4.7], ['wool_sheep', 3.9], ['maze_bull', 4.6],
  ['marshal_morgrath', 4.5], ['pox_bearer', 4.8], ['barrow_shambler', 5.1],
  ['verminkin_broodpriest', 3.7], ['tidewrack_shambler', 5.5],
  ['bone_steed', 4.8], ['dusk_rider', 5.3], ['caparison_destrier', 4.2],
  ['warg', 3.7], ['goblin_wolfrider', 3.3], ['goblin_whelpsling', 4.1],
  ['taiga_elk', 5.4], ['whistle_marmot', 3.2], ['arcane_familiar', 3.8],
  ['perigee_hound', 4.4], ['grave_mite', 2.9],
  ['emberling', 2.9], ['smoulderling', 3.2], ['cinderling', 3.5],
  ['cinderkin', 3.1], ['ash_wretch', 4.6], ['lash_maiden', 4.3],
  ['skinshed_dervish', 4.7], ['stygian_doll', 3.7],
  ['kettle_minnow', 2.6], ['depthkin_lurker', 4.5], ['bog_dweller', 4.9],
  ['stilt_strider', 4.4], ['spout_hopper', 3.2], ['rime_skater', 4.6],
  ['mesa_baboon', 3.5], ['baboon_king', 4.5], ['werewolf', 3.6], ['hunt_wendigo', 5.7],
  ['dooryard_hen', 3.5], ['feral_hen', 2.9],
  ['rat_king', 4.6], ['gutter_rat', 3.1], ['warren_rat', 3.7], ['fester_rat', 4.1],
  ['vermin_tide', 2.9], ['squirrel', 3.5], ['sounder_boar', 3.6], ['muck_farrow', 3.2],
  ['pit_mauler', 4.7], ['feral_aurochs', 4.3], ['cave_gnasher', 3.4], ['gnasher_whelp', 3],
  ['great_gnasher', 4.6], ['crag_chorister', 4.1], ['veilstalker', 4.7], ['gloom_stalker', 4],
  ['bell_ram', 3.8], ['the_bellwether', 4.6], ['bell_penitent', 5.2], ['barrow_colossus', 6],
  ['glacier_shaman', 4.7], ['chain_warden', 4.5], ['chained_tormentor', 3.7], ['anchor_wight', 5.7],
  ['pit_champion', 4], ['goetic_binder', 5.3], ['bellows_stoker', 3.4], ['skeletal_mortarman', 4.4],
  ['chainwright', 5.4],
  ['colossus_shard', 5.7], ['fern_stalker', 3.7], ['verdant_tyrant', 5.2], ['rootlash_snapper', 4.1],
  ['court_abomination', 5.4], ['amalgam_horror', 4.6], ['bone_colossus', 6.4],
  ['deadwake_gravemaw', 5.8], ['zombie_crawler', 4.4], ['ult_ravenous_husk', 4.1],
  ['abyssal_crawler', 3.1], ['abyssal_wretch', 4.6], ['abyssal_render', 3.5], ['abyssal_vanguard', 4.8],
  ['cinder_fiend', 3.6], ['searing_spawn', 2.4], ['chalice_blood_avatar', 3.8],
  ['hive_sovereign', 5.2], ['hive_royal_guard', 3.1], ['ult_royal_broodqueen', 5.8],
  ['ult_chitin_queen', 4.9], ['broodling', 3.5], ['swarmling', 2.85],
  ['dune_stalker', 5.3], ['spitting_horror', 4.2], ['bulwark_scuttler', 5.4],
  ['primeval_spawn', 3.3], ['depthkin_crawler', 4.6], ['marrowgrub', 4.8],
  ['sand_skitterer', 3.45], ['husk_swarmer', 3.65], ['spinney_broodling', 4.1],
  ['vile_spawn', 3.6], ['blood_mite', 3.95], ['scuttle_mite', 3.2],
  ['bauble_golem', 3.9], ['vault_golem', 5.4], ['vault_tick', 2.6], ['gnomon_lancer', 5.6],
  ['rubblekin', 3.2], ['stone_sentinel', 5.2], ['sarcophagus_warden', 6],
  ['ushabti_sentinel', 4.8], ['ushabti_file', 4.8], ['salt_husk', 5.3], ['siege_hulk', 5.8],
  ['gravity_warden', 4.4], ['starfall_shardling', 3.2], ['skyglass_lurker', 4.2],
  ['glass_stalker', 3.8], ['meridian_crawler', 5.6],
  ['pen_harrower', 3.6], ['woodgrouse', 4.6], ['ptarmigan', 4.2], ['dust_quail', 3.7],
  ['strand_piper', 3.4], ['bog_heron', 5.8], ['greylag_goose', 4.9],
  ['plague_carrier', 3.4], ['sap_sleeper', 5.2], ['cinderback', 3.8], ['wool_aphid', 3.5],
  ['gutter_roach', 2.7], ['cave_cricket', 4.1], ['ash_hopper', 2.9], ['mole_cricket', 3.8],
  ['pale_strider', 4.6], ['dripstone_weaver', 4.3], ['strand_drummer', 3.2],
  ['shore_crab', 4.2], ['land_crab', 3.6], ['vent_crab', 3.9], ['kettleback', 5.2],
  ['hermit_scuttler', 4.5], ['gilded_scuttler', 3.6],
  ['gorge_gulper', 4.5], ['shelf_lurker', 5.6], ['strangler_maw', 4.9],
  ['bloodgorger', 3.8], ['charnel_glutton', 4.1], ['plaguefather', 4.7],
  ['plague_spitter', 3.6], ['polyp_shepherd', 5.3], ['bloat_mother', 4.8], ['bloom_matron', 5.5],
  ['trench_leviathan', 5.8], ['hunt_knucker', 3.9], ['urnfather', 5.6], ['emberwyrm', 3.7],
  ['vast_constrictor', 4.6],
  ['snow_swimmer', 3.2], ['sand_wyrm', 4.8], ['sandmaw_burrower', 3.6],
  ['mire_burrower', 3.9], ['magma_worm', 3.5], ['marrow_whip', 2.9],
  ['ant_trail', 2.4], ['mudpot_skipper', 2.8], ['bone_serpent', 3.4],
  ['brood_coiler', 4.7], ['basilisk', 4.4],
  ['molting_behemoth', 5.4], ['pressure_hulk', 4.8], ['clock_crab', 3.6],
  ['terrace_warden', 5.3], ['ult_ironshell_goliath', 5.1],
  ['breach_emberkin', 2.6], ['breach_rimehusk', 4.6],
  ['lord_morgrath', 4.6], ['lord_bhorog', 5.2], ['ult_ossuary_leviathan', 5.6],
  ['spinney_matron', 4.3], ['drumclaw_patriarch', 3.5], ['vent_matron', 4.8], ['false_sovereign', 3.8],
  ['primeval_wyrm_head', 6.2], ['hunt_chimera', 4.4], ['twinmaw_ettin', 4.9],
  ['goblin_colossus', 5.3], ['pavise_crab', 3.7], ['ordnance_master', 4.4],
  ['hollow_bannerman', 4.2], ['thurible_bearer', 4.2], ['effigy_porter', 4.2],
  ['cistern_warden', 4.2], ['tomb_regent', 4.2],
  ['primeval_ironbell', 6.4], ['bell_keeper', 4.6], ['toll_wretch', 3.8],
  ['glassguard_sentinel', 4.2], ['sloughed_colossus', 4.7], ['fruiting_titan', 5.4],
  ['canopic_palanquin', 5.1], ['powder_wagon', 3.5], ['frost_bier', 5.5],
  ['titan_cindergait', 6.1], ['tide_whelk', 4.8], ['mortar_whelk', 5.2],
  ['magma_lurker', 4.7], ['rockling', 4.3], ['karst_slinger', 3.7],
  ['scree_shambler', 5], ['scree_skitter', 2.6], ['lode_thrall', 4.6],
  ['wickling', 2.4], ['wax_footman', 3.1], ['wax_chandler', 3.8], ['chandler_queen', 4.6],
  ['taper_knight', 3.5], ['snuffer_priest', 4.3], ['candelabrum_hulk', 4.8],
  ['dusk_sexton', 3.9], ['hush_warden', 4.5],
  ['wick_keeper', 3.6], ['pallbearer', 4.4], ['gloom_coach', 5], ['blood_cortege', 4.2],
  ['dew_porter', 3.4], ['shard_gardener', 4], ['glowworm_grub', 3.8],
  ['caul_tick', 2.2], ['dream_tick', 3.6], ['amnion_creeper', 4.4],
  ['chrysalid_broodmother', 4.8], ['caul_midwife', 3.8], ['seep_burrower', 3.2],
  ['hemophage', 2.8], ['vein_glutton', 4.2], ['tract_worm', 3.2],
  ['clot_shambler', 3.8], ['flesh_amalgam', 4.6], ['pyloric_warden', 4.2],
  ['vat_sow', 4.4], ['marrow_tyrant', 4.8], ['gutwall_titan', 5.2],
  ['power_of_the_bastion', 4.2], ['radiant_sentinel', 3.2], ['dominion_scales', 4.6],
  ['censer_warden', 3.8], ['reliquary_ark', 5],
  ...marchPeriods, ['ult_verdant_hart', 4.2], ['gloam_courser', 3.6],
  ['chitin_drone', 1.8], ['chitin_lancer', 2.4], ['chitin_spitter', 2.6],
  ['chitin_burrower', 2.2], ['chitin_broodtender', 3], ['brood_sovereign', 3.2],
  ['chitin_saltant', 1.8], ['formic_worker', 2], ['formic_soldier', 2.6],
  ['formic_forager', 2.4], ['formic_tender', 1.8], ['formic_alate', 1.15],
  ['formic_major', 2.8], ['formic_matriarch', 3.4], ['formic_porter', 2.4],
  ['formic_gluewright', 2.2], ['replete_foldmother', 3.6], ['emerald_mantis', 2.8],
  ['mantid_duelist', 2.2], ['mantid_headsman', 3.2], ['mantid_augur', 2.6],
  ['mantid_penitent', 3], ['mantis_abbess', 3.4], ['spiderling', 1.8],
  ['broodmother', 3.2], ['orb_weaver', 2.6], ['widow_matron', 2.8],
  ['sand_scorpion', 3.4], ['pillbug_redoubt', 2.8], ['bronze_scarab', 2.6],
  ['bombardier_beetle', 2.4], ['jewel_beetle', 2.2], ['bone_scarab', 2.6],
  ['tomb_scarab', 3], ['giant_maggot', 3.6], ['maggot_queen', 4.6],
  ['rockgrub', 4],
  ['sylvan_sapling', 2.2], ['twig_snarl', 1.8], ['treant_warden', 3.6],
  ['elder_treant', 4], ['sylvan_warden', 3.2], ['briar_beast', 3.4],
  ['rootwild_coppice', 3.2], ['rootwild_rhizarch', 3.8], ['rootwild_thornfan', 2.4],
  ['rootwild_brambleback', 3.2], ['rootwild_burrling', 1.8], ['mushroomling', 1.6],
  ['myconid_warrior', 2.6], ['myconid_capcaller', 2.8], ['bolete_brute', 3.2],
  ['amanita_sovereign', 3.6], ['fungal_sporeling', 1.8], ['fungal_brute', 3.4],
  ['sepal_warden', 3.2], ['seedcase_bombardier', 2.6], ['orchid_veil', 2.8],
  ['tithe_gourd', 3], ['gourdling', 1.8], ['patch_lurker', 2.8],
  ['banded_slug', 3.4], ['mire_leech', 3], ['marrow_leech', 2.8],
  ['meadow_hare', 2.2], ['snow_hare', 2.8], ['jerboa', 1.8],
  ['reed_frog', 2.4], ['marsh_toad', 3.2], ['mere_leaper', 3],
  ['blind_salamander', 3.2], ['vent_salamander', 2.6], ['pool_newt', 2.2],
  ['pallid_creeper', 2.8], ['scald_spawn', 1.8], ['garden_snail', 3.8],
  ['dripstone_snail', 4], ['prism_snail', 3.6], ['snapping_terrapin', 3.2],
  ['welkin_tortoise', 4.2], ['saurian_bulwark', 3.6], ['scald_basker', 3],
  ['scald_wallower', 3.8], ['vent_lamprey', 2.2], ['horned_viper', 3],
  ['heath_adder', 2.8], ['marsh_adder', 2.6], ['bog_strider', 2.8],
  ['hooded_spitter', 2.6], ['fang_priest', 3], ['constrictor_knight', 3.2],
  ['siren_adder', 3.2], ['coil_matriarch', 3.8],
  ['plains_wolf', 3], ['red_fox', 2.8], ['pan_jackal', 2.6],
  ['thicket_stalker', 3.6], ['stakebound_hound', 3.2], ['pain_hound', 2.8],
  ['manor_mouser', 3.4], ['lynx', 2.8], ['crag_lynx', 3.2],
  ['dust_lion', 3.8], ['dust_pard', 3], ['larder_pard', 3.6],
  ['prism_brock', 3], ['prismbrock_matriarch', 4], ['sun_hyrax', 2.4],
  ['river_otter', 2.6], ['wolverine', 3.2], ['ruin_tailthief', 2.8],
  ['roe_deer', 3.2], ['pale_hart', 3.8], ['white_hart', 4],
  ['salt_ibex', 3.6], ['veld_oryx', 3.4], ['sod_boar', 2.8],
  ['den_whelp', 2.1], ['den_matron', 3.7], ['dire_wolf', 3.2],
  ['moon_howler', 4.6], ['rime_hound', 3.6], ['fen_hound', 3.1],
  ['alpha_stalker', 3.8], ['marsh_stalker', 3.4], ['emerald_prowler', 3.6],
  ['murk_prowler', 4], ['hunt_barghest', 4.2], ['ult_primeval_alpha', 3.9],
  ['hellhound', 2.4], ['cinder_hound', 2], ['ash_whelp', 1.8],
  ['cinder_jackal', 2.8], ['barrow_hound', 3.2], ['gravemaw_hound', 3.4],
]);

// The original 12 steps and 24 beats are phase units, not frame limits.
// Evaluate the actual brush between these landmarks. Long strides need more
// samples, especially the Queen (one contraction takes ~3.7 s at base speed).
const longStrides = new Map<string, number>([
  // Guests walk at half speed between furnishings.
  ['townsfolk_lodger', 9], ['townsfolk_patron', 8],
  // Leave enough poses for the largest naturally rolled bodies. Their
  // longer steps cover fewer cycles per second at the same movement speed.
  ['wayward_vanguard', 6], ['wayward_mender', 5], ['wayward_arcanist', 5],
  ['wayward_scout', 4], ['deadwake_gravewretch', 5], ['deadwake_revenant_knight', 7],
  ['deadwake_grave_wight', 5], ['barrow_wight', 6], ['caparison_arbalist', 5],
  ['gnasher_hopper', 4], ['gnasher_prodder', 4], ['hollow_huntsman', 5],
  ['magpie_snatch', 4], ['magpie_shrikeblade', 4], ['nimbus_shepherd', 8],
  ['the_factor', 5], ['pyre_acolyte', 6], ['storm_acolyte', 5],
  ['goblin_shaman', 5],
  ['depthkin_brute', 8], ['deadwake_bonecaller', 6], ['deadwake_pale_shepherd', 8],
  ['goblin_warboss', 6], ['beastkin_warbringer', 5], ['warband_chieftain', 6],
  ['goblin_chief', 6], ['camp_bannerman', 5], ['grind_bannerman', 5],
  ['lich_marshal', 6], ['toll_king', 8], ['gnoll_matron', 5],
  ['gnoll_longshot', 4], ['gnoll_impaler', 4], ['hobgoblin_taskmaster', 5],
  ['skeletal_fire_spellsword', 5], ['skeletal_cold_spellsword', 5], ['skeletal_storm_spellsword', 5],
  ['skeletal_venom_spellsword', 5], ['skeletal_assassin', 5], ['skeletal_duelist', 5],
  ['barrow_swordsaint', 5], ['skeletal_sentinel', 6], ['skeletal_cleric', 5],
  ['grave_shaman', 6], ['gravecaller', 10], ['crypt_lich', 7],
  ['ult_sanctus_sentinel', 5], ['ult_ossuary_warden', 6], ['ult_charnel_dreadknight', 5],
  ['crusade_standard_bearer', 7], ['crusade_arbalest', 5], ['crusade_marshal', 11],
  ['bandit_fusilier', 5], ['bandit_matchlock', 6], ['crusade_culverin', 8],
  ['steppe_ronin', 5], ['bandit_wardcaster', 6], ['unmaker_acolyte', 6],
  ['tithe_reaper', 6], ['marshal_molochai', 7], ['lord_molochai', 11],
  ['marshal_surtash', 7], ['marshal_vormaul', 10], ['marshal_bhorog', 10],
  ['horn_thegn', 7], ['sleepless_warden', 12], ['levin_thegn', 7],
  ['hunt_draugr', 14], ['first_dynast', 15], ['ult_woken_hollow', 6],
  ['seam_ripper', 6], ['graft_chirurgeon', 7], ['ossein_lancer', 6], ['amalgam_bonelord', 7], ['amalgam_gravewarden', 9],
  ['skeletal_pyromancer', 6], ['skeletal_cryomancer', 6], ['skeletal_stormcaller', 6], ['skeletal_venomancer', 6], ['ossuary_lich', 9],
  ['winter_king', 11], ['winter_herald', 7], ['hoarfrost_lancer', 6],
  ['avalanche_herald', 10], ['frost_witch', 7], ['hoarfrost_wight', 6],
  ['gnoll_pyrekeeper', 6], ['fire_cultist', 6], ['ember_shepherd', 7],
  ['pyroclast_magus', 7], ['volatile_zealot', 5], ['ruin_chanter', 7],
  ['drowned_oarsman', 6], ['barnacle_knight', 9], ['sunken_courtier', 5],
  ['tidebound_regent', 11], ['farshore_warden', 7], ['vampire_countess', 6],
  ['vampire_thrall', 5], ['blood_cardinal', 8], ['feeding_thrall', 5],
  ['night_hunter', 6], ['umbral_footpad', 5], ['umbral_whisper', 5],
  ['hill_giant', 9], ['frost_giant', 10], ['troll_mauler', 8],
  ['troll_cairncaller', 8], ['troll_bridgewarden', 9], ['cindermaw_toolthief', 9],
  ['grave_hag', 6], ['mire_hag', 6], ['crowfeather_piper', 7],
  ['blowgun_wretch', 5], ['spore_caller', 8], ['verminkin_skulker', 5],
  ['beastkin_gorer', 6], ['beastkin_chaser', 5], ['beastkin_flayer', 5],
  ['beastkin_impaler', 6], ['beastkin_earthshaker', 8], ['beastlord_khan', 8],
  ['beastkin_ritualist', 6], ['beastkin_horncaller', 6], ['gnoll_howler', 7],
  ['gnoll_prowler', 5], ['gnoll_ravener', 6], ['gnoll_bonepicker', 5],
  ['gaff_wrangler', 6], ['bandit_trapsmith', 6], ['gnoll_trapper', 6],
  ['ashen_houndmaster', 9], ['shadow_bailiff', 7], ['drowned_hauler', 9],
  ['bandit_keeper', 6], ['miasma_piper', 6], ['ninth_haruspex', 8],
  ['goblin_sapper', 6], ['bandit_grenadier', 7], ['bandit_powder_witch', 6],
  ['mirage_dancer', 6], ['sun_priest', 8], ['mirage_khagan', 8],
  ['hex_scrivener', 6], ['dusk_advocate', 6], ['ledger_arbiter', 6],
  ['hex_weaver', 6], ['transfusion_acolyte', 7], ['amalgam_fleshweaver', 8],
  ['meteor_herald', 7], ['cinder_chorister', 6],
  ['tempo_drummer', 8], ['vent_shaman', 7], ['scald_lancer', 7],
  ['cadence_fencer', 6], ['cadence_cantor', 6], ['cadence_maestro', 6],
  ['vermin_piper', 6], ['warband_skald', 6],
  ['dread_fiend', 5], ['abyssal_flayer', 5], ['balor_warlord', 7], ['hellion_tyrant', 9],
  ['brimstone_cantor', 6], ['doomherald', 6], ['vent_priest', 7], ['emberkin_matriarch', 7],
  ['canopic_jackal', 5], ['canopic_ape', 7], ['canopic_vizier', 6], ['canopic_bearer', 6],
  ['sand_regent', 9], ['heartwood_shepherd', 7], ['season_king', 8],
  ['charnel_ghoul', 5], ['deadwake_ghoul', 5], ['gorged_ghoul', 7],
  ['deadwake_plague_bearer', 6], ['patient_zero', 8], ['pit_lord', 7],
  ['the_antipode', 5], ['gilded_scamp', 5], ['gilded_hoarder', 5],
  ['shepherds_hound', 5], ['plow_ox', 5], ['maze_bull', 5],
  ['barrow_shambler', 8], ['tidewrack_shambler', 7], ['pox_bearer', 5],
  ['goblin_wolfrider', 5], ['arcane_familiar', 5], ['perigee_hound', 5],
  ['stilt_strider', 6], ['rime_skater', 6], ['bog_dweller', 5],
  ...Array.from(fatherPeriods.keys(), id => [id, 16] as const),
  ['the_ashmother', 6], ['ash_wretch', 5],
  ['yeti', 7], ['yeti_alpha', 11], ['hunt_wendigo', 8], ['baboon_king', 5],
  ['the_long_yoke', 12], ['muck_sow', 6], ['pit_mauler', 6], ['great_gnasher', 6],
  ['pyre_titan', 7], ['hatebound_hulk', 7], ['lord_vormaul', 10],
  ['barrow_colossus', 6], ['anchor_wight', 5], ['chainwright', 5],
  ['stone_golem', 5], ['bone_golem', 5], ['slag_brute', 6], ['ruin_sentinel', 8],
  ['petrified_warden', 6], ['colossus_shard', 7], ['verdant_tyrant', 5], ['court_abomination', 6],
  ['bone_colossus', 9], ['deadwake_gravemaw', 5], ['ult_ravenous_husk', 5],
  ['abyssal_wretch', 5], ['abyssal_render', 6], ['abyssal_vanguard', 8],
  ['cinder_fiend', 5], ['chalice_blood_avatar', 7],
  ['hive_sovereign', 5], ['ult_royal_broodqueen', 5], ['ult_chitin_queen', 5],
  ['spitting_horror', 6], ['bulwark_scuttler', 5], ['marrowgrub', 6],
  ['bauble_golem', 5], ['vault_golem', 5], ['stone_sentinel', 5], ['sarcophagus_warden', 6],
  ['salt_husk', 5], ['spur_harrow', 5], ['siege_hulk', 5], ['meridian_crawler', 6],
  ['vault_sphinx', 6],
  ['plague_carrier', 6], ['pale_strider', 12], ['sap_sleeper', 5], ['kettleback', 5],
  ['gorge_gulper', 7], ['strangler_maw', 11], ['bloodgorger', 7], ['charnel_glutton', 5],
  ['plaguefather', 6], ['plague_bloat', 10], ['polyp_shepherd', 6], ['fumelung', 6],
  ['vile_broodmother', 7], ['bloat_mother', 10], ['brood_matron', 6], ['bloom_matron', 11],
  ['trench_leviathan', 6], ['hunt_knucker', 5], ['urnfather', 8], ['emberwyrm', 5],
  ['breach_rimehusk', 6], ['molting_behemoth', 5],
  ['lord_morgrath', 5], ['lord_bhorog', 7], ['ult_ossuary_leviathan', 5],
  ['primeval_wyrm_head', 20], ['hunt_chimera', 6], ['twinmaw_ettin', 6],
  ['goblin_colossus', 16], ['roost_dragon', 7], ['siegeback_aurochs', 7],
  ['ordnance_master', 5], ['effigy_porter', 5],
  ['gloom_coach', 20], ['blood_cortege', 10], ['glowworm_grub', 12],
  ['primeval_ironbell', 20], ['powder_wagon', 13], ['sloughed_colossus', 9],
  ['caravan_cart', 13], ['barrow_gravemaker', 8], ['barrow_lich', 5], ['press_ganger', 6],
  ['crimp_captain', 5], ['drove_reeve', 5],
  ['toll_wretch', 6], ['canopic_palanquin', 6], ['frost_bier', 6], ['fruiting_titan', 7],
  ['candelabrum_hulk', 6], ['titan_cindergait', 20], ['magma_lurker', 8],
  ['tide_whelk', 12], ['mortar_whelk', 15], ['rockling', 8], ['lode_thrall', 8],
  ['amnion_creeper', 7], ['chrysalid_broodmother', 6], ['tract_worm', 5],
  ['clot_shambler', 6], ['vein_glutton', 11], ['vat_sow', 13],
  ['flesh_amalgam', 5], ['pyloric_warden', 6], ['gutwall_titan', 6],
  ['dominion_scales', 7], ['reliquary_ark', 7],
  ['tundra_behemoth', 12], ['rimeclad_elder', 12], ['ult_mammoth_matriarch', 6],
  ['boulderback', 8], ['sarsen_ram', 8], ['rime_wrecker', 8],
  ['migration_aurochs', 6], ['migration_tusker', 8], ['wilds_behemoth', 12],
  ['great_aurochs', 8], ['mireback_tusker', 8], ['stormbrow_bull', 6],
  ['cinder_howdah', 5], ['ult_sun_throne_howdah', 5], ['ult_astral_behemoth', 5],
  ['sepulcher_apis', 6],
  ['maggot_queen', 20], ['giant_maggot', 12], ['rockgrub', 12],
  ['garden_snail', 12], ['dripstone_snail', 12], ['prism_snail', 12],
  ['banded_slug', 10], ['mire_leech', 8], ['marrow_leech', 8],
  ['blind_salamander', 6], ['coil_matriarch', 8], ['constrictor_knight', 6],
  ['fang_priest', 6], ['siren_adder', 6], ['hooded_spitter', 6],
  ['marsh_adder', 6], ['bog_strider', 6], ['horned_viper', 6], ['heath_adder', 6],
]);
export const STRIDE_FRAMES = 12;
export function strideSamples(id: string): number {
  return STRIDE_FRAMES * (longStrides.get(id) ?? 4);
}
export const RADIANS_PER_STEP = 2 * Math.PI / STRIDE_FRAMES;
export function strideFrame(id: string, phase: number, weight: number): number | undefined {
  if (weight < .5 || !articulated.has(id)) return undefined;
  const count = strideSamples(id);
  const index = Math.round(phase * count / (2 * Math.PI));
  return ((index % count + count) % count) / (count / STRIDE_FRAMES);
}

// Each carrier is one moving body. Its breakable feet and bearers are
// actors with fixed sockets and no travel of their own. Offset their steps
// on the parent's cycle without moving their simulation coordinates.
export function carrierOffset(id: string, dx: number, dy: number): number | undefined {
  if (id === 'primeval_ironbell_leg') return (dx < 0 ? 1 : 0) * Math.PI / 2 + (dy < 0 ? Math.PI : 0);
  if (id === 'palanquin_bearer' || id === 'bier_bearer') return dy < 0 ? Math.PI : 0;
  if (id === 'primeval_ironbell_bell' || mantles.has(id)) return 0;
  return undefined;
}

// Alternating tripods for insects, with a slight fore-to-aft delay on
// spiders and a longer wave along rows of legs. Reach retreats in stance.
// During recovery the foot tucks inward and swings back to the front.
export function footfall(phase: number, side: number, index: number, delay = 0) {
  const angle = phase - index * delay;
  const sign = (index % 2 ? -side : side);
  return { reach: sign * Math.cos(angle), lift: Math.max(0, -sign * Math.sin(angle)) };
}

// Distance runs from the rigid head towards the tail. Sample the same
// travelling curve for the hide, its markings and each fin root. The
// tangent points forward (+x), opposite the direction of propagation.
export function swimLine(phase: number | undefined, distance: number, span: number, amplitude: number) {
  if (phase === undefined || distance <= 0) return { y: 0, turn: 0 };
  const u = distance / span, a = phase - 3.6 * u;
  const y = amplitude * u * u * Math.sin(a);
  const slope = amplitude * u * (3.6 * u * Math.cos(a) - 2 * Math.sin(a)) / span;
  return { y, turn: Math.atan(slope) };
}

// Both hocks release together as the body leaves the ground. The toes
// sweep forward before contact, then stay spread while the body loads up.
export function springLegs(stride: number) {
  const height = Math.sin(stride);
  return {
    tuck: Math.max(0, height) ** 2,
    load: Math.max(0, -height) ** 2,
    kick: Math.cos(stride) * Math.max(0, height) * 2,
  };
}

// Work outwards from the fixed cuff. Each new link starts exactly one
// pitch from its neighbour, so a pendant can share the last link's centre.
export function swingChain(x: number, y: number, count: number, pitch: number,
    angle: number, phase: number, amplitude: number,
    draw: (i: number, x: number, y: number, angle: number) => void) {
  let tangent = angle;
  for (let i = 0; i < count; i++) {
    tangent = angle + .16 * Math.cos(i * .8) + amplitude * Math.sin(phase - .34 * i);
    if (i > 0) {
      x += pitch * Math.cos(tangent);
      y += pitch * Math.sin(tangent);
    }
    draw(i, x, y, tangent);
  }
  return { x, y, tangent };
}

// The leather, handles and torch are painted in two different passes.
export function stokerPump(d: Brush) {
  const phase = d.phase ?? d.stride;
  const stroke = d.stride === undefined ? 1 : .62;
  const pressure = stroke * pulseAt(phase, 2.04, 4);
  const flare = stroke * pulseAt(phase, 2.69, 5);
  return { fold: 1 - .37 * pressure, flare,
    x: 65 + (phase === undefined ? 0 : 10 * d.t), y: 64 - 7 * pressure };
}

// Extra feet sit beneath the existing fleece and disappear in static poses.
export function ramHooves(d: Brush) {
  const stride = d.stride;
  if (stride === undefined) return;
  d.pair(s => {
    for (const fore of [false, true]) {
      const { reach, lift } = hoofStep(stride, s, fore);
      const hip = fore ? 33 : -57;
      const x = hip + reach * 27, y = (fore ? 57 : 65) - 14 * lift;
      d.cord('#887464', 11, hip, 24, x, y);
      d.oval('#483b39', x, y, 12, 7, -.26 * lift);
    }
  });
}

// The hands holding a rigid prop share the exact rotation used to paint it.
// Offsets u, v are measured from the prop's pivot in its local coordinates.
export function gripPoint(x:number,y:number,angle:number,u:number,v=0) {
  const cos=Math.cos(angle),sin=Math.sin(angle);
  return {x:x+u*cos-v*sin,y:y+u*sin+v*cos};
}

// Heavy constructs roll from heel to toe. The arm on the same side
// counterbalances the foot and settles a little later than the heel.
export function golemStep(stride: number, side: number) {
  const foot = footfall(stride, side, 0);
  const arm = footfall(stride - .38, -side, 0);
  return { reach: foot.reach, lift: foot.lift, swing: arm.reach, curl: arm.lift,
    settle: pulseAt(stride, (side > 0 ? 0 : Math.PI) + .22, 12) };
}

// One measured step for the processional dead. The cut of each robe
// determines stance width, while the load only affects the upper body.
export function processionStep(d: Brush, color: string, width: number) {
  const stride = d.stride;
  if (stride === undefined) return;
  d.pair(s => {
    const step = footfall(stride, s, 0);
    d.oval(color, -18 + 29 * step.reach, width - 10 * step.lift, 24, 13);
  });
}

// Lateral sequence walk. Each hind foot leads its forefoot by a
// quarter turn. Keep at least two feet down through the weight transfer.
export function hoofStep(stride: number, side: number, fore: boolean) {
  const u = cycleProgress(stride, (side < 0 ? Math.PI : 0) + (fore ? Math.PI * .5 : 0));
  const stance = .65;
  if (u < stance) return { reach: Math.cos(Math.PI * u / stance), lift: 0 };
  const swing = Math.PI * (u - stance) / (1 - stance);
  return { reach: -Math.cos(swing), lift: Math.sin(swing) ** 2 };
}

// A larva shortens along its spine, swelling where neighboring rings crowd
// together. At rest only the girth pulses. Neither end sweeps sideways.
export function grubRing(phase: number | undefined, stride: number | undefined, index: number) {
  const lag = index * .62;
  const push = swayAt(stride, lag);
  const swell = stride === undefined
    ? .065 * pulseAt(phase, 2 + .08 * index, 3)
    : .20 * Math.cos(stride - lag);
  return { shift: 12 * push, swell };
}

// The whole flight phrase, including any glides. These wings beat on
// the same clock in a hover and in flight, independent of ground strides.
export const flightPeriods: ReadonlyMap<string, number> = new Map([
  ['cistern_crone', 5.9],
  ['brine_cantor', 5.2],
  ['hellgate_caller', 5.2], ['sirocco_hourglass_diviner', 6.6],
  ['deadwake_hollow_choir', 5.4], ['deadwake_bonelord', 6.8], ['conclave_blood_demon', 3.7],
  ['lesser_brute', 5.6], ['lesser_conjurer', 4.8], ['lesser_herald', 3.8],
  ['shadow_self', 4.2], ['tide_vicar', 5.6], ['rift_ascetic', 5.2],
  ['marshal_vethriss', 5.7], ['ult_reborn_wraith', 4.9], ['starfall_prism', 4.6],
  ['ashling', 4.4], ['court_ember', 3.3], ['court_vigil_flame', 4.9],
  ['quiet_sibyl', 5.6], ['taperwight', 5.3], ['court_reaper_wraith', 5.7],
  ['gloam', 4], ['gloomling', 2.8], ['quicksilver_shade', 4.5],
  ['tomb_dove', 2.9], ['cherub', 3.8], ['pale_watcher', 6.2], ['cloud_grazer', 5.1],
  ['ossuarch_of_the_host', 5.6],
  ['breach_spawn', 3.8], ['breach_pyrelight', 3.7], ['breach_hollowchill', 5.2],
  ['breach_arcling', 2.8], ['breach_stormveil', 4.1], ['breach_gnawmouth', 3.9],
  ['vessel_ashkarra', 4.8], ['vessel_thulvane', 6.2], ['vessel_vexira', 4.4], ['vessel_nulgrave', 5.3],
  ['lord_vethriss', 6.4], ['morthessa_unburied', 5.8], ['primeval_ashvein', 6.8],
  ['lord_surtash', 5.2], ['hunt_roc', 6.4],
  // Suspended figures keep their own cadence, even while advancing.
  ['veil_drifter', 3.7], ['soul_minnow', 1.85], ['river_naiad', 4.8],
  ['steam_wisp', 3.2], ['vaporling', 3.6], ['gale_djinn', 4.3], ['dust_djinn', 3.8],
  ['will_o_wisp', 3.3], ['widdershin_wisp', 4.6],
  ['pale_light', 4.2], ['fen_flame', 2.7], ['grave_light', 5.1], ['gloam_light', 5.8],
  ['triune_elemental', 6.2], ['starfall_ephemerist', 7.4],
  ['river_obol_cantor', 4.6], ['wailing_one', 4.8], ['first_chord', 5.4],
  ['glasschanter', 4.2], ['khamsin_dervish', 3.8], ['discord_siren', 4],
  ['hushmaiden', 3.6], ['veil_stalker', 4.3], ['marshal_nyxara', 4.4],
  ['lord_nyxara', 5.7], ['marshal_ozrimoth', 4.2], ['lord_ozrimoth', 5.6],
  ['geodeling', 4.6], ['ember_elemental', 2.65], ['gale_elemental', 3.4],
  ['frost_elemental', 5.2],
  ['snuffwick', 2.6], ['glimmerling', 2.9], ['glimmer_courtier', 3.6],
  ['glimmer_lantern_weaver', 3.2], ['lampwright', 2.4], ['duskveil_dancer', 4.2],
  ['mere_wisp', 3.2], ['mere_dancer', 4.5], ['mere_sovereign', 5.6],
  ['maw_entire', 5.6],
  ['cherub_wisp', 2.3], ['watcher_unblinking', 4.3], ['ophan_wheel', 6],
  ['throne_of_the_law', 7.2], ['lampad_of_the_vigil', 3.8], ['principality_of_dawn', 5.2],
  ['herald_of_the_choir', 3.6], ['seraphal_lyrist', 3.5], ['chorister_of_the_veil', 4.4],
  ['gloria_cantor', 4.2], ['voice_of_the_throne', 5.2], ['ult_choir_seraph', 4.5],
  ['aureole_tribune', 4.2], ['virtue_lance', 2.9], ['dawn_tribunal', 5.4],
  ['ult_solar_archon', 6.4], ['ult_twilight_archon', 5.7], ['ult_ashen_seraph', 4.6],
  ['ult_whiteflame_seraph', 3.4],
  ['lumen_wisp', 4.8], ['palewisp', 4.2], ['spirit_wisp', 3.6], ['soul_mote', 3.2],
  ['mender_sprite', 4.4], ['lampad_chorister', 5.2],
  ['emberwisp', 2.8], ['ember_wisp', 3.8], ['cinder_sprite', 2.4], ['flame_sprite', 2.6],
  ['flame_core', 4.6], ['primeval_cinder', 3.4],
  ['rimewick', 3.8], ['rimewick_matron', 6.4], ['soot_veil', 4.2],
  ['heat_double', 4.6], ['lorn_shade', 5.1], ['court_hex_wraith', 5.6],
  ['abyssal_tyrant', 6.4], ['abyssal_broodling', 3.3], ['imp', 2.8], ['fulgur_imp', 2.4],
  ['demonkin_darter', 3.1], ['archfiend_legate', 5.6], ['cavern_shrieker', 3.8],
  ['depthkin_seer', 5.3], ['finger_mage', 4.6], ['phantasm', 4.9], ['surge_echo', 4.2],
  ['aphelion_watcher', 5.6],
  ['shrike_juggler', 2.85], ['the_magpie_king', 4.8], ['mockthrush', 2.8], ['canopic_falcon', 4.6],
  ['snow_owl', 4.4], ['stream_shrike', 3.3], ['crag_condor', 5.8], ['gale_swift', 1.85],
  ['dune_vulture', 4.8], ['carrion_shrike', 2.6],
  ['peak_roc', 3.6], ['hunting_falcon', 2.4], ['steppe_harrier', 3.2],
  ['gore_hawk', 2.5], ['ember_shrike', 1.9], ['ult_stormwing_destrier', 3.2],
  ['harbor_gull', 3.4], ['scald_gull', 2.7], ['gorge_swift', 2],
  ['canopy_screecher', 2.1], ['gleam_dove', 2.6], ['carrion_crow', 2.8],
  ['cave_bat', 1.75], ['crimson_bat', 2], ['bloodwing', 1.6],
  ['spring_moth', 1.6], ['marrow_moth', 2.2], ['gnatling', 1.2],
]);

// Continuous cycles without a stride, including individually targetable fittings.
export const independentPeriods: ReadonlyMap<string, number> = new Map([
  ...mantles,
  // Rooted sites have their own clock, independent of locomotion and interaction.
  ['stillwater_basin', 4.25], ['marrow_wellspring', 4.7], ['marrow_brinepool', 5.25], ['mooring_stone', 6.6],
  ['marrow_bole', 6.8], ['marrow_sporecrown', 5.9], ['marrow_gorebloom', 6.35], ['pack_stone', 5.55],
  ['marrow_gloamheart', 6.4], ['marrow_cinderseam', 4.6], ['barrow_stone', 7.1], ['stonefather_menhir', 6.15],
  // Shopkeepers and residents work in place, even when a visitor walks past.
  ['townsfolk_smith', 4.8], ['townsfolk_innkeep', 6.7], ['townsfolk_questgiver', 7.45],
  ['townsfolk_oracle', 7.9], ['townsfolk_tracker', 6.6], ['townsfolk_caravanner', 5.85],
  ['townsfolk_resident_matron', 6.9], ['townsfolk_resident_crofter', 6.05],
  ['townsfolk_resident_scribe', 5.35], ['townsfolk_harbormaster', 8.3],
  ['townsfolk_chandler', 6.35], ['merc_captain', 7.2],
  ['conclave_cultist', 6.55], ['descent_delver', 6.9],
  ['amalgam_necromancer', 6.8], ['skeletal_phylactery', 5.7],
  ['gearwright_wreck', 8.4], ['chime_crystal', 2.6], ['tempo_crystal', 1.9],
  ['bone_altar', 6.3], ['ember_rift', 4.3], ['breach_scar', 4.8],
  ['heartwood_warden', 6.2], ['brood_heart', 5.6], ['bat_roost', 4.8], ['fallen_star', 4.3],
  ['kings_phylactery', 5.8], ['grief_anchor', 5.1],
  ['clutch_egg', 5.7], ['kettle_bladder', 4.4], ['bloodwing_nest', 6.2],
  ['tick_reliquary', 4.6], ['marrow_midden', 5.2], ['warren_nest', 5.9],
  ['root_wraith', 6.3], ['hellbore_engine', 5.6],
  ['soul_wellspring', 5.6],
  ['casket_maw', 5.7], ['plague_tendril', 4.4], ['nightbloom', 6.8], ['maw_bloom', 4.8],
  // The passing Vhorun is driven by the encounter, with no walk stamp.
  ['primeval_wyrm_passing', 6.4], ['arena_boss_organ', 5.6], ['arena_boss_crucible', 4.5], ['arena_boss_mireheart', 3.9],
  ['stormcrown_caller', 4.8], ['hell_trebuchet', 5.4], ['primeval_wyrm_maw', 4.3],
  ['primeval_wyrm_coil', 3.7], ['chimera_goat_head', 4.1], ['chimera_serpent_tail', 2.9],
  ['ogre_maw_ember', 4.9], ['ogre_maw_rime', 4.9], ['drake_wingspan', 5.8],
  ['hordefather_warhorn', 4.3], ['hordefather_idol', 3.6], ['howdah_archer', 4.9],
  ['trebuchet_arm', 5.4], ['pavise_board', 3.7], ['shot_rack', 3.4],
  ['war_banner_mast', 3.8], ['swung_censer', 3.2], ['carven_idol', 4.2],
  ['arena_boss_bass_pipe', 5.6], ['arena_boss_treble_pipe', 5.6], ['levin_rod', 4.8],
  ['soul_cistern', 3.9], ['tomb_phylactery', 4.8],
  ['panoply_saint', 5.2], ['null_adept', 4], ['primeval_velketh', 6],
  ['primeval_ironbell_leg', 5.2], ['primeval_ironbell_bell', 5.3], ['saint_crown', 4.4],
  ['saint_hand', 3.8], ['chord_facet_ember', 5.4], ['chord_facet_rime', 5.4],
  ['chord_facet_storm', 5.4], ['primeval_velketh_arm', 4.7], ['molt_husk', 3.4],
  ['venom_gland', 4.1], ['plague_cap', 4.6], ['dart_cap', 3.7],
  ['palanquin_bearer', 4.3], ['regents_urn', 5.2], ['powder_keg_rack', 3.8],
  ['wagon_gunner', 4.6], ['bier_bearer', 4.4], ['heart_of_winter', 5.2],
  ['vigil_altarpiece', 5.2], ['primeval_cragmaw', 6.6], ['primeval_cragmaw_fist', 5.4],
  ['titan_istral', 6.2], ['sovereign_rimeheart', 6], ['sovereign_stormcrown', 5.3],
  ['marsh_leviathan', 5.5], ['leviathan_head', 4.4], ['leviathan_claw', 3.8],
  ['leviathan_tail', 3.6], ['lake_horror', 4.3], ['mire_maw', 4.8],
  ['whelk_mortar', 4.9], ['geysermaw', 5.6], ['tideheart_matron', 4.8],
  ['glacial_horror', 3.7], ['magma_swimmer', 3.2],
  ['candle_shrine', 4.8], ['wax_pool', 4.4], ['chandelier_warden', 5.6],
  ['prism_lancer', 2.8], ['cortege_lantern', 3.1], ['reliquary_casket', 4.1],
  ['gleam_pendant', 3.6], ['altar_taper', 2.9], ['vigil_seal', 4.8],
  ['pale_corpuscle', 2.6], ['gutspray_hurler', 3.6], ['bile_retcher', 3.2],
  ['membrane', 4.6], ['birthing_sac', 3.4], ['corpse_bloom', 4.4],
  ['caul_lasher', 4.2], ['vor_maw', 4.8],
]);

// One cycle in seconds per painting. Only these studies need to distinguish
// the outward stroke from the return stroke (e.g. a pulse moving along a cord).
export const livingPeriods: ReadonlyMap<string, number> = new Map([
  ['lidless_watcher', 2.8], ['weeping_orb', 2.4], ['stalk_shepherd', 3],
  ['spire_of_eyes', 2.6], ['gaze_warden', 3.2], ['abyssal_seer', 2.8],
  ['breach_horror', 2.8], ['breach_lord', 2.4],
  ['nerve_weaver', 1.8], ['caul_heart', 1.35], ['birthing_pod', 2.6],
  ['moon_jelly', 2.2], ['silver_shoal', 2.4], ['deep_angler', 2.6],
  ['hadal_lantern', 2], ['void_angler', 2.8], ['murk_angler', 2.4],
  ['rootwild_coilmaw', 2.8], ['rootwild_hingejaw', 2.2], ['rootwild_hookvine', 3],
  ['rootwild_dragbloom', 2.8], ['rootwild_nectar_bell', 2.6],
  ['rootwild_sporependulum', 2.4], ['rootwild_pitcher', 2.8], ['spore_puff', 2.4],
  ['viscous_ooze', 2.4], ['lesser_ooze', 1.8], ['galvanic_ooze', 2],
  ['galvanic_globule', 1.6], ['quag_gel', 2.6], ['quag_gelling', 1.8],
  ['orrery_keeper', 3.2], ['astrolabe_warden', 3],
  ['conclave_eldritch_horror', 2.6], ['breach_unshaped', 2.8], ['abyssal_horror', 2.2],
  ['abyssal_foldwright', 2.4], ['abyssal_horologist', 2.4], ['rift_maw', 2.8],
  ['prism_creeper', 2], ['resonant_shardling', 2.2], ['facet_stalker', 2.2],
  ['chime_haunt', 2], ['geode_shellback', 2.8], ['aegis_crystal', 2.4],
  ['brass_sentinel', 2.6], ['verdigris_wright', 2], ['coil_warden', 1.8],
  ['scaffold_colossus', 2.8], ['awakened_custodian', 2.4], ['the_custodian', 2.8],
  ['glass_choir', 2.4], ['helm_choir', 2.4], ['gauntlet_swarm', 2.6],
  ['murmur_quorum', 2.6], ['spore_drifter', 2.8], ['blade_swarm', 1.8],
  ['unmade_chronophage', 3], ['vhal_serrat', 2.8], ['leyline_sovereign', 2.4],
  ['the_long_winter', 2.8], ['elemental_concordance', 2.8], ['glut_incarnate', 2.6],
  ['deep_thresher', 1.35], ['deep_tidecaller', 2.8], ['deep_leviathan', 3.2],
  ['tide_skitter', 1.25], ['reef_lurcher', 2.4], ['wandering_polyp', 2.6],
  ['cirrus_fingerling', 1.2], ['drift_ray', 2.6], ['zephyr_eel', 1.8],
  ['levin_medusa', 2.2], ['thunderhead_tyrant', 3.4], ['derecho_ram', 2],
  ['mistwing_shrike', 1.05], ['zenith_falcon', 1.8], ['rookery_condor', 2.8],
  ['balmbill_ibis', 2.4], ['blister_fly', 0.68], ['zephyr_darter', 0.84],
  ['glow_moth', 1.4], ['mazer_moth', 1.8], ['star_moth', 1.6],
  ['cinder_moth', 1.15], ['soul_moth', 1.45], ['lumen_moth', 1.8],
  ['eventide_whale', 3.6], ['aurora_weaver', 3.2], ['noctarch_of_the_wane', 3.4],
  ['comet_hound', 1.9], ['star_grazer', 3.2], ['zephyrid_matron', 3],
  ['hollow_vanguard', 2.6], ['the_unworn', 3.4], ['shield_anima', 2.4],
  ['vacant_shell', 2.8], ['bannered_lance', 2.8], ['hollow_scripture_harness', 3.2],
  ['sheeted_haunt', 2.6], ['hollow_butler', 3], ['lady_of_the_house', 3.4],
  ['poltergeist', 2.6], ['bound_scarecrow', 2.6], ['banshee', 3.2],
  ['gravebound_shade', 2.8], ['blade_wraith', 2.2], ['harvester', 3.4],
  ['lesser_reaper', 2.4], ['decay_wraith', 2.8], ['wraith_piper', 2.8],
  ['sexton_shade', 2.8], ['seatless_usher', 2.4], ['hollow_shepherd', 3.6],
  ['hollow_lantern', 2.4], ['raging_spirit', 1.6], ['voltaic_shade', 2.2],
  ['mimic', 3.2], ['masque_haunt', 2.6], ['the_understudy', 3.2],
  ['mirror_husk', 2.8], ['mirrorkin_reflection', 2.6], ['glasskin_aper', 2.4],
  ...articulated,
  ...flightPeriods,
  ...independentPeriods,
  ['root_snarl', 3], ['treant_bough', 3.2], ['thorn_sprite', 1.8],
  ['grove_singer', 2.8], ['rootwild_windseed', 2.2], ['rootwild_sundew', 2.8],
  ['liana_garrote', 2.6], ['spore_sac', 2.8], ['fungal_puffball', 2.8],
  ['fungal_spitter', 2.4], ['fungal_tender', 3.2], ['fungal_heartbloom', 3],
  ['petal_dancer', 2.4], ['pollen_sylph', 2.2], ['foxglove_chorister', 3],
  ['bloom_scentweaver', 3.4], ['skep_bee', 0.84], ['nettle_dervish', 1.8],
  ['bramble_matron', 3.4], ['vine_marionette', 2.6], ['scarecrow_watcher', 3.6],
  ['lantern_sower', 3], ['harvest_effigy', 3.4], ['carven_king', 3.8],
  ['chitin_wingling', 0.8], ['chitin_alate', 1], ['chitin_replete', 1.8],
  ['chitin_skimmer', 0.92], ['chitin_stridulant', 1.4], ['formic_burrow', 2.8],
  ['hive_node', 3.2], ['spider_nest', 3.4], ['grub_clutch', 3.2],
  ['stalagmite_lurker', 3.6], ['gloom_fisher', 2.8],
]);

// Uncached portraits use exact time. Articulated bodies in play share a
// finite grid at 60 samples/s or better, regardless of the idle period.
export const BEATS = 24;
export const RADIANS_PER_BEAT = 2 * Math.PI / BEATS;
export function idleSamples(id: string): number {
  const period = articulated.get(id) ?? flightPeriods.get(id) ?? independentPeriods.get(id);
  return period ? BEATS * Math.ceil(period * 60 / BEATS) : BEATS;
}

// Spur and scale changes on the inner links are tiny. Keep their cache
// footprint bounded independently of the head and final rattle. This does
// not quantize position or facing, which come from the simulation.
export function scaleBeat(beat: number | undefined, end: boolean): number | undefined {
  return beat === undefined || end ? beat : Math.floor(beat * 2) / 2;
}

// The smaller links have working joints or legs. Their silhouettes need
// the full clock even mid-chain. Large plates flex after the cache lookup.
const jointedLinks = new Set([
  'snow_swimmer', 'mire_burrower', 'sand_wyrm', 'sandmaw_burrower', 'magma_worm',
  'bone_serpent', 'marrow_whip', 'ant_trail', 'mudpot_skipper', 'vast_constrictor',
]);
export function trailBeat(id: string, beat: number | undefined, end: boolean) {
  return scaleBeat(beat, end || jointedLinks.has(id));
}

// These tapers shrink faster than the gap between successive centres.
// Bridge just the exposed joints with a narrow tendon, behind the plates.
// The two files of separate animals must never acquire a connecting spine.
const spineJoints = new Map<string, [string, string, number]>([
  ['snow_swimmer', ['#759bbc', '#c7e6f2', .46]],
  ['sand_wyrm', ['#725039', '#b98749', .52]],
  ['mire_burrower', ['#655235', '#938553', .38]],
  ['magma_worm', ['#8a3830', '#ed662d', .45]],
  ['marrow_whip', ['#71564e', '#af8875', .23]],
  ['bone_serpent', ['#866d64', '#c8ab84', .2]],
]);
export function paintSpineJoint(ctx: CanvasRenderingContext2D, id: string, r: number, dx: number, dy: number) {
  const joint = spineJoints.get(id);
  if (!joint) return;
  const gap = Math.sqrt(dx * dx + dy * dy);
  const width = joint[2] * r;
  ctx.fillStyle = joint[0];
  ctx.fillRect(0, -.5 * width, gap, width);
  ctx.fillStyle = joint[1];
  ctx.fillRect(0, -.29 * width, gap, .58 * width);
}

// Bend around the centre of each plate. Ridges, glints and wounds ride
// with the plate and the physical spine stays where updateWorms left it.
export function flexPlate(ctx: CanvasRenderingContext2D, id: string, index: number, beat: number | undefined) {
  if (beat === undefined) return;
  const phase = beat * RADIANS_PER_BEAT;
  let turn = 0, swell = 0;
  switch (id) {
    case 'trench_leviathan':
      turn = .085 * Math.sin(phase - .48 * index);
      swell = .15 * pulseAt(phase, .48 * index, 3);
      break;
    case 'hunt_knucker':
      turn = .16 * Math.sin(phase - .62 * index);
      swell = .08 * Math.sin(phase - .62 * index - .9);
      break;
    case 'primeval_wyrm_passing':
      turn = .065 * Math.sin(phase - .4 * index);
      swell = .075 * pulseAt(phase, .4 * index);
      break;
    case 'urnfather':
      swell = .13 * pulseAt(phase, .55 * index, 5);
      break;
    case 'emberwyrm':
      turn = .11 * Math.sin(phase - .71 * index);
      swell = .09 * pulseAt(phase, .71 * index);
      break;
    default: return;
  }
  ctx.rotate(turn);
  ctx.scale(1, 1 + swell);
}

// A single machine, duet or discharge shares a phase. Independent
// riders and grafts keep their own clocks, even on the same mount.
export function sharesPulse(id: string) {
  return mantles.has(id) || id === 'trebuchet_arm' || id === 'levin_rod' || id === 'drake_wingspan'
    || id === 'ogre_maw_ember' || id === 'ogre_maw_rime' || id === 'pavise_board'
    || id === 'arena_boss_bass_pipe' || id === 'arena_boss_treble_pipe';
}

// Puzzle nodes ring once inside the actual kindle window. Solved notes
// stay lit for the encounter and must never suggest another input.
export function puzzleNoteBeat(note?: { remaining: number; statusDuration?: number }): number {
  const span = note?.statusDuration;
  if (!note || !span || span <= 0 || span >= 9999 || note.remaining <= 0) return 0;
  return Math.floor((1 - Math.min(1, note.remaining / span)) * BEATS * 8) / 8;
}

export function livingBeat(id: string, time: number, seed?: number): number | undefined {
  const period = livingPeriods.get(id);
  if (!period) return undefined;
  const turns = time / period + (seed ?? 0) * .243;
  const beat = (turns - Math.floor(turns)) * BEATS;
  if (seed === undefined) return beat;
  const subdivisions = idleSamples(id) / BEATS;
  return Math.floor(beat * subdivisions) / subdivisions;
}

// Sample the cloth at a fraction of the distance from the pole. The hoist
// stays pinned as a fold travels through the field, device and torn fly.
export function flagFold(d:Brush, depth:number, snap=0) {
  const beat=d.phase??d.stride;
  if(beat===undefined)return 0;
  const wave=beat*(d.stride===undefined?2:1)-depth*2.5;
  return depth*((d.stride===undefined?10:15)*Math.sin(wave)+4*Math.sin(2*wave+.6)+snap);
}

// Offsets are in radians. A missing phase leaves the signed pose alone
// during combat, reduced motion and static portrait rendering.
export function swayAt(phase: number | undefined, offset = 0): number {
  return phase === undefined ? 0 : Math.sin(phase - offset);
}

// A highlight on a moving thread must follow the same quadratic as the
// stroke. Fade it at both anchors before it starts the next crossing.
export function threadFlow(d: Brush, color: string, light: string, width: number, u: number,
  x: number, y: number, cx: number, cy: number, endX: number, endY: number) {
  const c = d.c;
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(cx, cy, endX, endY);
  c.strokeStyle = d.shade(color);
  c.lineWidth = width + 2;
  c.stroke();
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
  const v = 1 - u;
  const px = v*v*x + 2*u*v*cx + u*u*endX, py = v*v*y + 2*u*v*cy + u*u*endY;
  const strength = Math.sin(Math.PI*u) ** 2;
  if (strength > .001) {
    d.halo(light, px, py, 14*strength);
    d.fleck(light, px, py, (width + 2)*strength);
  }
}

// The Matron's outer ice crystals and the underlying ring are painted in
// different layers, but both follow this inclination.
export function rimeInclination(t:number, phase?:number):number {
  return -.52-.09*t-.46*swayAt(phase,1.5);
}

/** Keep luminous details inside their parent's opacity, including hidden portrait layers. */
export function withOpacity(d: Brush, opacity: number, paint: () => void) {
  if (opacity <= 0) return;
  d.c.save();
  d.c.globalAlpha *= Math.min(1, opacity);
  paint();
  d.c.restore();
}

/** Wrap a delayed emission into [0, 1). Fade its ends before the next cycle. */
export function cycleProgress(phase: number, offset = 0): number {
  const turn = (phase - offset) / (2 * Math.PI);
  return turn - Math.floor(turn);
}

/** Smooth, periodic flash with a dark interval. */
export function pulseAt(phase: number | undefined, offset = 0, sharpness = 4): number {
  return phase === undefined ? 0 : (.5 + .5 * Math.cos(phase - offset)) ** sharpness;
}
