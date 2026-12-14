// Fixed cohort from the Art-use-only rows of the combat index. These are
// minimum obligations for the specific setups in inscriptionTrials, never
// a switch for runtime art. A new world cue requires reviewing that row.
export const resolved = `
  abundant_harvest accelerando aftershocks afterspray alchemical_mulch alternating_strikes
  answering_steel answering_wall arcing auxiliary_jar_rack azure_harvest bailiffs_hand
  bandolier battering_ram beckon_beyond beckoning belligerence_gem bimetallic_coil
  bipolar_imprint blood_hour blood_pact blood_price blood_toll blooming_ground
  bodyguard_doctrine boiling_point branching_fissures brood_tender broodbearer broodclutch
  building_rhythm bulwark_of_thorns bulwark_shards bulwarks_tithe buried_charge
  calcified_vigor carried_edge carrier_strain cascade_of_knives cascading_call
  catoptric_volley chaining chambered_casting channeled_tempest chaotic_discharge charged_span
  chitinous_brood cloudborne cloudburst codicil_array coercive_flux colossal combustion
  command_gem commanding communal_rites communion_of_flesh concurrent_warrants conductive_wire
  consecrated_echo creeping_fumes crimson_harvest crosswind crystal_cistern culminant_frenzy
  curse_on_hit dead_mans_round deep_reserves dehiscent_husk detonating_passage
  diamond_ring_corona dielectric_lining dive_bomb dominating_blow double_indictment
  ebbing_ground elemental_conduction embargo enduring_bond enduring_snares epidemic
  eruption_cycle faultfinder fevered_clause fevered_hands final_bloom fire_walker firing_line
  fleeting_devotion forcing_bell forked_focus fragmentation frostbite_grip furor_gem
  galvanic_refirer gathered_casting ghostly_communion gift_of_the_choir gilded_crux
  glint_transom grace_of_dawn grafted_carapace grim_sentence guardians_aegis gyre hardy_brood
  haunted_service heavy_caliber hellhunger hex_blast hiveborn hollow_answer howdah_pulpit
  last_rites legion_call legion_doctrine letters_patent lifeline load_bearing_flaw
  lodestar_coil long_skein maddening_miasma malfeasance marrowbound_vigor meat_shield
  mending_chain mending_echoes meridian_sight miasma miasmic_ground mirror_coating
  mirrored_bounds momentum mounting_frenzy nettles no_mans_land nova_release observatory_array
  orbital_fault outrider_reins overcharge overflow_reservoir overflowing_chalice overgrowth
  overmend packed_workshop parting_gift parting_judgement patient_fury perfect_draw phalanx
  polished_quicksilver powderkeg pressure_seal process_wire pulsating_missiles pulsing_hex
  pulsing_ramparts puppet_strings pyre_legion quicksilver_joints rage_remnants ravening
  ravenous_pact razor_catenary reapers_encore reckless_rampart reckless_transfusion recurve
  remnant_conduit remnants restless_wound return_stroke reverberation ricochet ricochet_rounds
  rimebound_legion ringing_report risen_offering ritardando ritual_ground runner_rhizome
  sacrificial_rites sanguine_feed scale_peytral scattered_cascade scion_wax scorched_wake
  seeker seismic_march seismic_waltz self_destruct sequenced_invocation serpentine_fault
  severance_toll shatterrite shrapnel_gem shredding_return sidewinder silver_lining
  siphoning_strand skeletal_strike slipstream sloughing_wake slow_brew solar_aperture
  soul_priced soulwalk spark_discipline spell_cascade spirit_totem splash splintered_earth
  splitting spooling spurred_cantle square_sigil stillmind_conduit stoneblood_conduit
  stormbound_legion stunning suffusion summary_judgment sundering_flight sustained_barrage
  sweeping_blow taproot_prowler taut_wire tethered_orbit thorned_bark thoughtburn thunderhead
  tidal_ground time_fuse titanic transfusion_bond triangle_sigil tripwire_web turbulence
  twin_strings twin_terrellas undying_loyalty unmoored unsettled_earth unstable_flesh
  unstable_flight unyielding_stance vacuum_aperture ventriloquist_rig verge_escapement
  vessel_of_shadow vicious_brood victors_tempo violent_arrival violent_genesis virulence
  vital_bond volley vortex wandering_mark whirling_sigil widening_fault wild_abandon
  witchfire_leash wrathful_edge
`.trim().split(/\s+/);

export const conditional = `
  adrenal_decant alphas_bond assassins_angle at_the_brink bondbreaker bristling_riposte
  colossus_stance corpse_wagon countermelody crowd_favor cutthroat deaths_door desperation
  dominion_tithe executioners_edge exterminator fortunes_favor fowlers_eye giantsbane
  gilded_stirrups guarded_casting hunters_momentum keen_study libation limbreaver
  living_missile mineral_tuning muscle_memory opportunist opportunists_blade ostinato
  overmatch pack_instinct point_blank polyphony quailbane reciprocal_bond regicide resonance
  sanguine_feast serene_power shatterglass shieldwall_doctrine siegebreaker soul_tether
  spentbane steady_nerve trebuchet_arm understudy untouched_might uprooter vampiric
  wringing_grip
`.trim().split(/\s+/);

export const linked = `
  accelerated accelerated_decay alacrity anchored_focus apotheosis archons_wellspring
  armor_piercing ashen_corruption austerity beast_master biting_cold blightforged
  borrowed_haste brimstone_tithe brutality capacitor cataclysmic_stakes choked_spread
  cinder_penetration clamor close_order commanding_presence concentrated concussive_blows
  conflagrant controlled_burn corrosion cryo_conduction deliberate_ruin displaced_conjuring
  efficiency ephemeral eternal_reign exerting_bellow feral_momentum flameforged fleetfoot
  gentling_hand glacial_penetration hair_trigger hair_trigger_apocalypse heavy_musk hedonism
  held_note hidden_reserves insulation intensive_care iron_grip iron_trance lineage lingering
  lingering_doom lingering_moment loaded_dice long_communion malpractice mana_feeder
  measured_blade measured_blows monolith orbital_sweep overbrim overwound_mechanism
  patient_brood pinpoint plus_cold plus_fire plus_lightning plus_minion plus_projectile
  potency precision quick_draw quiet_hand rarefy rattling_salvo reckless_breadth refraction
  relentless resounding_coda ruthless scouring_grit searing_heat septic_bargain sequenced_fuse
  slow_burn slow_match slow_weather static_buildup static_charge steady_current
  stillwater_discipline stormforged suppuration swift_hands swiftness synchronicity
  teeming_warrens tempest_penetration tempest_range terminal_velocity thermic_inversion
  tinkers_arsenal trueflight umbral_focus umbral_penetration umbral_power unstable_compression
  walking_meditation warding_flesh weathervane widening wild_resilience wraith_passage
`.trim().split(/\s+/);

export const reviewIds = [...resolved, ...conditional, ...linked];
if (new Set(reviewIds).size !== 432 || reviewIds.length !== 432) throw Error('Inscription review cohort changed');
