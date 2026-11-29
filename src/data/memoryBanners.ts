// ---------------------------------------------------------------------------
// VAULT MEMORY BANNERS — Full-catalog playstyle showcases, weekly cadence & debuts.
//
// Supplements the baseline uniform Memory Discovery pool ("The Unbound Archive")
// with 36 curated playstyle Banners covering 100% of discoverable non-starter
// Arts and Inscriptions:
//   - 'standard' : Permanent baseline pool where every unowned Art and
//                  Inscription shares equal weight.
//   - 'weekly'   : Rotates deterministically every calendar week (Monday 00:00 UTC).
//   - 'special'  : Active during an authored release/event window alongside the
//                  weekly Banner; when `graduateToWeekly` is set, it seamlessly
//                  enters the weekly rotation once its debut window concludes.
//
// PLAYTEST TUNING NOTE:
//   Both the Featured/Resonance escalation curve (`featuredShare`, `resonanceShares`,
//   `spotlightMultiplier`) and the number of simultaneous weekly Banners
//   (`weeklyActiveCount`) are intentionally exposed in `MEMORY_BANNER_CFG` below
//   as live balance dials. Adjust them freely as playtesting and catalog growth
//   inform pacing!
// ---------------------------------------------------------------------------

import type { MemoryKind } from './memoryUnlocks';

export type MemoryBannerCadence = 'standard' | 'weekly' | 'special';

export type MemoryBannerMotif =
  | 'archive'
  | 'eclipse'
  | 'crucible'
  | 'seraph'
  | 'ossuary'
  | 'mirage'
  | 'masquerade'
  | 'tempest'
  | 'foundry'
  | 'canopy'
  | 'cadence';

export interface MemoryBannerFeatureRef {
  kind: MemoryKind;
  id: string;
  /** Headliner centerpiece on the Banner stage, Front-Screen callout & reel. */
  spotlight?: boolean;
}

export interface MemoryBannerWindow {
  /** Inclusive UTC ISO-8601 start timestamp. */
  startsAt: string;
  /** Exclusive UTC ISO-8601 end timestamp. */
  endsAt: string;
  /** Automatically join the weekly rotation pool once `now >= endsAt`. */
  graduateToWeekly?: boolean;
}

export interface MemoryBannerPalette {
  accent: string;
  secondary: string;
  glow: string;
  surface: string;
}

export interface MemoryBannerDef {
  id: string;
  cadence: MemoryBannerCadence;
  title: string;
  subtitle: string;
  blurb: string;
  /** Short classification badge shown in UI ('Debut Banner', 'Weekly Banner', …). */
  tag: string;
  motif: MemoryBannerMotif;
  palette: MemoryBannerPalette;
  /** Featured Arts & Inscriptions boosted when this Banner is selected. */
  featured: readonly MemoryBannerFeatureRef[];
  /** Optional per-banner base featured share override (0..1). */
  featuredShare?: number;
  /** Active schedule window for 'special' cadence Banners. */
  window?: MemoryBannerWindow;
}

export const MEMORY_BANNER_CFG = {
  /** Baseline uniform Vault discovery pool id. */
  standardBannerId: 'standard',
  /** Monday 2026-01-05T00:00:00Z — ISO Monday UTC anchor for calendar-week rotation. */
  weekEpochMs: Date.parse('2026-01-05T00:00:00Z'),
  weekDurationMs: 7 * 24 * 60 * 60 * 1000,
  /** TUNABLE CADENCE DIAL: Number of rotating weekly Banners active concurrently
   *  each calendar week. Starts at 1; increase to 2 or 3 as desired when cycling
   *  through a larger roster of playstyle Banners faster. */
  weeklyActiveCount: 1,
  /** TUNABLE ODDS DIAL: Base combined probability mass granted to unowned Featured
   *  Memories on an attuned Banner (55% starting point; tune based on live playfeel). */
  featuredShare: 0.55,
  /** TUNABLE ESCALATION / GUARANTEE CURVE: Featured probability share by consecutive
   *  off-banner Discovery rolls (0 misses -> 55%, 1 miss -> 80%, 2+ misses -> 100%
   *  Guaranteed Featured!). Adjust steps or length freely as playtest feel dictates. */
  resonanceShares: [0.55, 0.80, 1.0] as readonly number[],
  /** TUNABLE HEADLINER DIAL: Relative weight boost for `spotlight: true` Headliners
   *  within the Featured probability slice. */
  spotlightMultiplier: 1.6,
  /** Default number of upcoming weekly rotations previewed before searching/expanding. */
  upcomingPreviewWeeks: 8,
  /** Initial number of Featured tiles shown directly on the Vault stage before expanding. */
  stageInitialPreviewCount: 12,
};

const art = (id: string, spotlight = false): MemoryBannerFeatureRef =>
  spotlight ? { kind: 'skill', id, spotlight: true } : { kind: 'skill', id };
const insc = (id: string, spotlight = false): MemoryBannerFeatureRef =>
  spotlight ? { kind: 'support', id, spotlight: true } : { kind: 'support', id };

export const MEMORY_BANNERS: readonly MemoryBannerDef[] = [
  {
    id: 'standard',
    cadence: 'standard',
    title: 'The Unbound Archive',
    subtitle: 'All Discoverable Arts & Inscriptions · Uniform Odds',
    blurb: 'Draw freely from the complete Vault Memory pool without directional attunement. Every unowned Art and Inscription carries an equal chance to surface, and banked Banner Resonance stays preserved.',
    tag: 'Standard Vault',
    motif: 'archive',
    palette: { accent: '#8adbd8', secondary: '#c8aa73', glow: '#4fd6c436', surface: '#102127' },
    featured: [],
  },
  {
    id: 'eclipse_woken_star',
    cadence: 'special',
    title: 'Eclipse of the Woken Star',
    subtitle: 'Ultimate Super Arts & Sovereign Inscriptions',
    blurb: 'Arts too vast for an ordinary breath: collapse event horizons, freeze the battlefield in a hundred partings, or take the Woken Hollow form alongside sovereign boss-slaying inscriptions.',
    tag: 'Debut Banner',
    motif: 'eclipse',
    palette: { accent: '#c59bff', secondary: '#f0cc7e', glow: '#9f6cff42', surface: '#1a142c' },
    window: { startsAt: '2026-11-16T00:00:00Z', endsAt: '2026-12-21T00:00:00Z', graduateToWeekly: true },
    featured: [
      art('hollow_star', true), art('hundred_partings', true), art('woken_hollow', true), art('stormcrown'),
      art('litany_of_dawn'), art('long_cold'), art('red_hour'), art('grave_tide'),
      art('doom_bell'), art('last_rites'), art('hush_of_the_wake'), art('rain_of_knives'),
      insc('overmatch', true), insc('regicide'), insc('giantsbane'), insc('overcharge'),
      insc('mounting_frenzy'), insc('dominating_blow'), insc('wraith_passage'), insc('hunters_momentum'),
    ],
  },
  {
    id: 'crucible_scald_glass',
    cadence: 'special',
    title: 'Crucible of Steam & Glass',
    subtitle: 'Scald Basin Geysers, Tides & Fourth-Wall Ricochets',
    blurb: 'Seal the edges of your vision into a rebounding arena with Caged Comet and Mirrored Bounds, or command superheated geysers, pressurized steam, and crushing undertows.',
    tag: 'Special Focus',
    motif: 'crucible',
    palette: { accent: '#ff985a', secondary: '#7ce6df', glow: '#ff7b3940', surface: '#261715' },
    window: { startsAt: '2026-11-23T00:00:00Z', endsAt: '2026-12-07T00:00:00Z', graduateToWeekly: true },
    featured: [
      art('caged_comet', true), art('scalding_lash'), art('kettle_burst', true), art('boil_over'),
      art('geyser_step'), art('head_of_steam'), art('vent_hop'), art('vent_veil'),
      art('blowhole'), art('undertow', true), art('tide_lash'), art('drowning_grasp'),
      art('tolling_ruin'), art('skipping_stone'), art('upheaval'), art('communion'),
      art('creeping_thicket'), art('updraft_burst'), insc('mirrored_bounds', true), insc('boiling_point'),
      insc('pressure_seal'), insc('vaporize'), insc('mineral_tuning'), insc('afterspray'),
      insc('acrid_draught'), insc('splash'), insc('ricochet'),
    ],
  },
  {
    id: 'masquerade_stolen_masks',
    cadence: 'special',
    title: 'Masquerade of Stolen Masks',
    subtitle: 'Mimicry, Possession, Decoys & Mind-Turning Hexes',
    blurb: 'Step into borrowed bodies, steal monster techniques mid-fight, weave shadow clones and decoys, and incite enemy packs to turn upon their own.',
    tag: 'Weekly Banner',
    motif: 'masquerade',
    palette: { accent: '#e3b25c', secondary: '#b985e8', glow: '#d89b3c3b', surface: '#21191d' },
    window: { startsAt: '2026-10-05T00:00:00Z', endsAt: '2026-11-02T00:00:00Z', graduateToWeekly: true },
    featured: [
      art('mimicry', true), art('possession', true), art('form_of_the_dire_wolf'), art('decoy'),
      art('shadow_clone', true), art('beguile'), art('incite'), art('harrowing_wail'),
      art('gourd_bomb'), art('summon_scarecrow'), insc('keen_study', true), insc('understudy'),
      insc('iron_trance'), insc('long_communion'), insc('unnerving'), insc('haunted_service'),
      insc('vessel_of_shadow'), insc('synchronicity'), insc('fleetfoot'),
    ],
  },
  {
    id: 'choir_of_the_aureole',
    cadence: 'weekly',
    title: 'Choir of the Seraphim',
    subtitle: 'Cathedral Judgements, Lightwells & Sacred Mending',
    blurb: 'Call down circular courts of radiant judgement, weave Versicle and Antiphon in sacred responsory, kindle lightwells against the dark, and mend allies under blessed fire.',
    tag: 'Weekly Banner',
    motif: 'seraph',
    palette: { accent: '#f2d583', secondary: '#fff2cc', glow: '#ebd0783d', surface: '#241f14' },
    featured: [
      art('gloriole', true), art('colonnade'), art('gloria'), art('versicle'),
      art('antiphon'), art('invoke_lampad', true), art('kindle_wick'), art('sanctified_strike'),
      art('mend'), art('consecration', true), art('cleansing_light'), art('benediction'),
      art('renew'), art('judgement'), art('lay_on_hands'), art('choir_of_light'),
      art('summon_cherub'), art('halo_of_light'), art('healing_rain'), art('marshlight'),
      art('holy_relic'), art('balmcloud'), insc('aureate_writ', true), insc('sanctal_cautery'),
      insc('mending_chain'), insc('intensive_care'), insc('overmend'), insc('mending_echoes'),
      insc('shared_draught'), insc('sidewinder'), insc('trueflight'), insc('plus_projectile'),
      insc('puppet_strings'), insc('sloughing_wake'), insc('returning'), insc('boomerang'),
      insc('ravenous_pact'), insc('parting_judgement'),
    ],
  },
  {
    id: 'covenant_of_marrow',
    cadence: 'weekly',
    title: 'Courts of Bone & Grave',
    subtitle: 'Necromancy, Skeletal Legions, Bone Golems & Corpse Rites',
    blurb: 'Raise disciplined skeletal infantry, archers, and mages, assemble towering Bone Golems, and detonate or feast upon the fallen across charnel battlefields.',
    tag: 'Weekly Banner',
    motif: 'ossuary',
    palette: { accent: '#8be0b0', secondary: '#cfd8dc', glow: '#5fc9923b', surface: '#12211c' },
    featured: [
      art('marrowhooks', true), art('raise_dead'), art('shambler_horde'), art('corpse_explosion', true),
      art('summon_bone_golem', true), art('summon_skeleton'), art('summon_skeleton_archer'), art('summon_skeleton_mage'),
      art('corpse_feast'), art('corpse_shift'), art('unholy_aura'), art('shamans_call'),
      art('raise_spectre'), art('revive'), art('gather_the_dead'), art('volatile_cinders'),
      art('summon_wraith'), art('bonespray'), art('exhume'), art('oblation_of_flesh'),
      art('bone_offering'), art('gravewisp'), insc('enduring_bond', true), insc('mana_feeder'),
      insc('soul_tether'), insc('ghostly_communion'), insc('ruthless'), insc('potency'),
      insc('undying_loyalty'), insc('soulwalk'), insc('sacrificial_rites'), insc('corpse_wagon'),
      insc('risen_offering'),
    ],
  },
  {
    id: 'brood_and_throng',
    cadence: 'weekly',
    title: 'Swarm of the Chitin Crown',
    subtitle: 'Hivecaller Throngs, Living Clutches & Rubblekin Flocks',
    blurb: 'Gather self-replenishing swarms, hurl bottled vermin, birth cinder sprites inside struck wounds, and command overwhelming multi-ply broods.',
    tag: 'Weekly Banner',
    motif: 'canopy',
    palette: { accent: '#a8e05f', secondary: '#f0b865', glow: '#8bcf443b', surface: '#182314' },
    featured: [
      art('summon_swarmlings', true), art('raise_gnatveil'), art('command_assault'), art('bottled_swarm', true),
      art('cinderwisp', true), art('summon_rubblekin'), art('gather_cinderkin'), art('loose_marrowgrubs'),
      art('cinder_swarm'), art('devouring_swarm'), art('arcswarm'), art('reaper_swarm'),
      insc('broodbearer'), insc('teeming_vein', true), insc('broodclutch'), insc('vicious_brood'),
      insc('hiveborn'), insc('exterminator'), insc('calcifying'), insc('gutterglow'),
      insc('patient_brood'), insc('hidden_reserves'), insc('teeming_warrens'), insc('chitinous_brood'),
      insc('communal_rites'),
    ],
  },
  {
    id: 'tamer_and_talon',
    cadence: 'weekly',
    title: 'Bond of Fang & Talon',
    subtitle: 'Beast Tamers, Hunting Falcons & Scentcraft Predators',
    blurb: 'Claim wild beasts as loyal companions, loose diving falcons to expose weakpoints, and bend monster instincts with formicary pheromones and grove lanterns.',
    tag: 'Weekly Banner',
    motif: 'canopy',
    palette: { accent: '#76db9b', secondary: '#e8c27a', glow: '#54c47d3b', surface: '#132219' },
    featured: [
      art('goad'), art('tame_beast', true), art('stalk'), art('cast_falcon', true),
      art('expose_weakness'), art('cloudstep'), art('panther_pounce', true), art('prey_musk'),
      art('alarm_reek'), art('honeydew_lure'), art('moult'), art('lure_lantern'),
      art('sheathed_moon'), art('pain_hounds'), art('talon_rake'), art('reap'),
      art('reavers_sweep'), insc('alphas_bond', true), insc('pack_instinct'), insc('reciprocal_bond'),
      insc('fowlers_eye'), insc('heavy_musk'), insc('candied_scent'), insc('startling_reek'),
      insc('beast_master'), insc('command_gem'),
    ],
  },
  {
    id: 'pact_of_the_familiar',
    cadence: 'weekly',
    title: 'Covenant of the Bound Will',
    subtitle: 'Arcane Familiars, Elemental Golems & Spirit Retinues',
    blurb: 'Bind arcane familiars, summon stone, flame, and ice golems, weave spirit wisps, and channel power across linked summoner courts.',
    tag: 'Weekly Banner',
    motif: 'seraph',
    palette: { accent: '#82c8f5', secondary: '#d1a3ff', glow: '#66b5ed3b', surface: '#131d29' },
    featured: [
      art('bind_familiar', true), art('conjure_wisp', true), art('convocation', true), art('guardian_bond'),
      art('call_the_rift'), art('summon_stone_golem'), art('summon_fire_golem'), art('summon_ice_golem'),
      art('summon_blood_golem'), art('beckon_palewisps'), art('summon_cleric'), art('spirit_mender'),
      art('summon_raging_spirit'), art('spirit_pyre'), art('marshals_rift'), art('forgebound'),
      art('wildwisp'), art('summon_harvester'), art('call_harvester'), art('last_rite'),
      art('wisp_call'), insc('vital_bond', true), insc('resonance'), insc('transfusion_bond'),
      insc('parasitic_pact'), insc('bondbreaker'), insc('remnant_conduit'), insc('hellhunger'),
      insc('brood_tender'), insc('gift_of_the_choir'), insc('legion_doctrine'), insc('fresh_ranks'),
      insc('communion_of_flesh'), insc('last_rites'), insc('summon_phantasm'), insc('commanding'),
      insc('titanic'), insc('legion_call'), insc('cascading_call'), insc('unstable_flesh'),
      insc('plus_minion'), insc('hardy_brood'), insc('calcified_vigor'), insc('marrowbound_vigor'),
      insc('meat_shield'), insc('bodyguard_doctrine'), insc('belligerence_gem'), insc('furor_gem'),
      insc('beckon_beyond'), insc('pyre_legion'), insc('skeletal_strike'),
    ],
  },
  {
    id: 'mirage_of_the_erg',
    cadence: 'weekly',
    title: 'Mirage of the Glass Erg',
    subtitle: 'Solar Lancers, Dune Surges & Sunbaked Blades',
    blurb: 'Strike from shimmering desert mirages with vitrified lances, scorching solar brands, blinding grit storms, and sun-forged inscriptions.',
    tag: 'Weekly Banner',
    motif: 'mirage',
    palette: { accent: '#f0b265', secondary: '#8ad8e8', glow: '#e89d423d', surface: '#251c13' },
    featured: [
      art('glass_lance', true), art('dune_surge', true), art('mirage_step'), art('sirocco_ring'),
      art('solar_brand', true), art('solar_litany'), art('mirage_knife'), art('heat_split'),
      art('salt_burst'), art('whirl_of_grit'), art('sunpiercer'), art('thousand_cuts'),
      art('sunder'), art('grit_stance'), insc('sunbaked_edge'), insc('noonglass'),
      insc('scouring_grit'), insc('phantasmal_echo', true), insc('gentling_hand'), insc('unleash'),
      insc('splintered_earth'), insc('sundering_flight'),
    ],
  },
  {
    id: 'pyre_of_cinder',
    cadence: 'weekly',
    title: 'Pyre of the Ashen Crown',
    subtitle: 'Pyromancy, Searing Rays, Fireballs & Spreading Ignites',
    blurb: 'Command direct pyromancy: hurl explosive fireballs, sweep infernal rays, fan spreading ignites, and stoke relentless combustion.',
    tag: 'Weekly Banner',
    motif: 'crucible',
    palette: { accent: '#ff7d4d', secondary: '#ffd175', glow: '#ff66333d', surface: '#261411' },
    featured: [
      art('fireball', true), art('flame_wave'), art('infernal_ray', true), art('pillar_of_flame', true),
      art('ignite'), art('pyroclast_bolt'), art('phoenix_dive'), art('summon_flame_sprite'),
      art('inferno'), art('fire_siege'), art('detonation'), art('flame_imbuement'),
      art('combustion_strike'), art('flame_spear'), art('flame_core'), art('flame_wreath'),
      art('trailblaze'), art('immolation_rush'), art('magma_lob'), insc('controlled_burn', true),
      insc('kindled_wake'), insc('brimstone_tithe'), insc('brutality'), insc('plus_fire'),
      insc('searing_heat'), insc('firing_line'), insc('ignite_chance'), insc('conflagrant'),
      insc('pinpoint'),
    ],
  },
  {
    id: 'caldera_cataclysm',
    cadence: 'weekly',
    title: 'Heart of the Caldera',
    subtitle: 'Volcanic Fissures, Meteor Storms & Righteous Pyres',
    blurb: 'Split the earth into magma fissures, call down meteoric bombardments, and wreathe yourself in standing rings of ash and righteous fire.',
    tag: 'Weekly Banner',
    motif: 'crucible',
    palette: { accent: '#f26444', secondary: '#f5b971', glow: '#e04f333d', surface: '#241313' },
    featured: [
      art('eruption'), art('volcanic_fissure', true), art('meteor_storm', true), art('meteoric_bombardment'),
      art('righteous_fire', true), art('pyre_nova'), art('brimstone_volley'), art('infernal_rift'),
      art('rain_of_ash'), art('verdict_release'), art('immolation_blast'), art('fumarole'),
      art('flame_blast'), art('flame_wall'), art('cindershell'), art('deathwatch'),
      art('requiem'), art('wildfire_sweep'), art('fissure'), art('netherfissure'),
      art('starcall'), art('gale_lash'), insc('eruption_cycle', true), insc('serpentine_fault'),
      insc('slow_brew'), insc('fire_walker'), insc('combustion'), insc('scorched_wake'),
      insc('branching_fissures'), insc('steady_nerve'),
    ],
  },
  {
    id: 'heart_of_deepwinter',
    cadence: 'weekly',
    title: 'Lances of Deepwinter',
    subtitle: 'Cryomancer Ice Spears, Flash Freezes & Cold Snaps',
    blurb: 'impale enemies with piercing ice spears, detonate frostbolts in mid-flight with Cold Snap, and shatter frozen packs in a single crisp breath.',
    tag: 'Weekly Banner',
    motif: 'archive',
    palette: { accent: '#7ad7ff', secondary: '#e0f6ff', glow: '#5cc8ff3d', surface: '#101e29' },
    featured: [
      art('frostbolt'), art('frost_pulse'), art('flash_freeze', true), art('shatterstep'),
      art('ice_spear', true), art('cold_snap', true), art('phantasm_bolt'), art('frozen_orb'),
      art('spectral_helix'), art('cold_spot'), art('ice_shards'), art('avalanche'),
      art('creeping_frost'), art('frostcreep'), art('rimeclaw'), insc('biting_cold', true),
      insc('chill_chance'), insc('monolith'), insc('slow_weather'), insc('shrapnel_gem'),
      insc('cascade_of_knives'), insc('freeze_chance'), insc('shredding_return'),
    ],
  },
  {
    id: 'glacier_bastion',
    cadence: 'weekly',
    title: 'Throne of the Glacier',
    subtitle: 'Blizzards, Rime Wards, Hailcrowns & Glacial Fields',
    blurb: 'Command lingering winter storms, encase yourself in crystalline frostwards and ice shields, and lock entire arenas beneath creeping rime.',
    tag: 'Weekly Banner',
    motif: 'eclipse',
    palette: { accent: '#9ce6ff', secondary: '#9bb5ff', glow: '#82dbff3b', surface: '#121d2b' },
    featured: [
      art('frostguard', true), art('hailcrown', true), art('ice_shield', true), art('stalactite_fall'),
      art('starfall_shard'), art('frost_storm'), art('soul_harvest'), art('icy_comet'),
      art('winters_sweep'), art('glare_ice'), art('creeping_ice'), art('absolute_zero'),
      art('blizzard_coil'), art('glacial_rampart'), art('glacial_march'), art('glacier_crown'),
      art('downburst'), insc('jinxing_touch', true), insc('refraction'), insc('stored_verdict'),
      insc('remnants'), insc('plus_cold'), insc('crescendo'), insc('maddering'),
      insc('crowd_favor'),
    ],
  },
  {
    id: 'fulmination_conduit',
    cadence: 'weekly',
    title: 'Arcs of Fulmination',
    subtitle: 'Spark Volleys, Chaining Bolts & Shock Mastery',
    blurb: 'Flood corridors with erratic sparks, hurl arcing fulmination spears, and amplify shock stacks across linked enemy packs.',
    tag: 'Weekly Banner',
    motif: 'tempest',
    palette: { accent: '#6ec4ff', secondary: '#ffe066', glow: '#52b2ff3d', surface: '#111d2a' },
    featured: [
      art('shock_nova', true), art('spark', true), art('fulminate', true), art('sparklattice'),
      art('serpent_ray'), art('ball_lightning'), art('prismatic_ray'), art('arcane_missiles'),
      art('hurricane'), art('thunderclap'), art('overload'), art('maelstrom_orb'),
      art('galvanic_reserve'), art('voltaic_orb'), art('skittering_bolt'), art('aureole'),
      art('static_discharge'), art('squall_dart'), insc('static_charge'), insc('spark_discipline', true),
      insc('forked_focus'), insc('static_buildup'), insc('carried_edge'), insc('measured_blade'),
      insc('seismic_march'), insc('shock_chance'), insc('reverberation'),
    ],
  },
  {
    id: 'tempest_pylons',
    cadence: 'weekly',
    title: 'Eye of the Tempest',
    subtitle: 'Thunderstorms, Storm Pylons, Orbs & Capacitors',
    blurb: 'Anchor the battlefield with pulsing storm pylons and orbs of storms while calling relentless skybolts down upon shocked ground.',
    tag: 'Weekly Banner',
    motif: 'tempest',
    palette: { accent: '#ffe169', secondary: '#74c7ff', glow: '#ffd6443b', surface: '#1c1d14' },
    featured: [
      art('storm_call'), art('thunderstorm', true), art('orb_of_storms', true), art('storm_pylon', true),
      art('sparkfield'), art('lightning_blast'), art('tempest'), art('gale'),
      art('squall_rune'), art('thundermark'), art('stormbind'), art('levinfall'),
      art('reclamation'), art('judgement_pillar'), art('cirrus_veil'), art('zephyr_step'),
      art('cloudcall'), art('own_sky'), art('stormcradle'), art('mistral_causeway'),
      art('low_ceiling'), insc('channeled_tempest'), insc('elemental_conduction', true), insc('capacitor'),
      insc('tempest_range'), insc('steady_current'), insc('overload'), insc('cloudburst'),
      insc('sustained_barrage'), insc('plus_lightning'), insc('lightbrand'),
    ],
  },
  {
    id: 'abyssal_unmaking',
    cadence: 'weekly',
    title: 'Loom of Unmaking',
    subtitle: 'Chaos Rifts, Null Verges & Entropic Bolts',
    blurb: 'Tear open rifts into the void, hurl bolts of pure unmaking, and Collapse reality across standing null verges.',
    tag: 'Weekly Banner',
    motif: 'eclipse',
    palette: { accent: '#b77dff', secondary: '#7ce0d3', glow: '#9d57ff3d', surface: '#1b1328' },
    featured: [
      art('ruin'), art('essence_drain'), art('unmaking_bolt', true), art('word_of_unmaking', true),
      art('null_verge', true), art('hate_eruption'), art('imperious_barrage'), art('acid_spray'),
      art('pestilent_nova'), art('soul_volley'), art('spore_burst'), art('bile_spray'),
      art('transfixing_gaze'), art('syncope'), art('blinding_ichor'), art('witching_bell'),
      art('scatterhex'), art('gut_hurl'), art('transfusion'), art('anathema'),
      art('soul_glut'), art('wandering_spirits'), art('soulflay'), art('mirespume'),
      insc('entropic_bloom', true), insc('loose_thread'), insc('umbral_power'), insc('umbral_focus'),
      insc('putrefaction'), insc('withering_agony'), insc('creeping_doom'), insc('lingering_doom'),
      insc('corrosion'), insc('voidrend'),
    ],
  },
  {
    id: 'hex_and_malediction',
    cadence: 'weekly',
    title: 'Litany of Malediction',
    subtitle: 'Doom Curses, Despair Hexes & Maddening Miasma',
    blurb: 'Layer debilitating hexes and impending Doom fuses onto foes, sap their defenses in standing miasma, and harvest ruptured curses.',
    tag: 'Weekly Banner',
    motif: 'ossuary',
    palette: { accent: '#d678e8', secondary: '#a8e079', glow: '#c155d63b', surface: '#221326' },
    featured: [
      art('despair', true), art('hex_pulse', true), art('doom_chant', true), art('agony'),
      art('indecision'), art('befuddlement'), art('bewilder'), art('word_of_doom'),
      art('soporific_veil'), art('venom_ammunition'), art('epidemic'), art('draw_corruption'),
      art('malediction'), art('fulgurweb'), art('doombrand'), art('grasping_chasm'),
      art('seal_of_death'), art('doomsayers_word'), insc('grasping_tendrils', true), insc('tormentors_glee'),
      insc('curse_on_hit'), insc('maddening_miasma'), insc('pulsing_hex'), insc('hex_blast'),
      insc('malfeasance'), insc('hedonism'), insc('grim_sentence'), insc('miasma'),
      insc('miasmic_ground'),
    ],
  },
  {
    id: 'chronos_and_astrolabe',
    cadence: 'weekly',
    title: 'Pendulum of the Unmade',
    subtitle: 'Chronomancy, Stasis Fields, Teleports & Spatial Warps',
    blurb: 'Bend the flow of time and space: freeze threats in stasis, slow projectiles inside dilated domes, blink across rifts, and rewind cooldowns.',
    tag: 'Weekly Banner',
    motif: 'archive',
    palette: { accent: '#8adbd8', secondary: '#d3c5ef', glow: '#66cfc93d', surface: '#112026' },
    featured: [
      art('stasis_lock', true), art('torpor_field', true), art('time_dilation', true), art('temporal_pad'),
      art('gate_shift'), art('warp'), art('teleport'), art('riftstep'),
      art('riftstorm'), art('timed_strike'), art('crumble'), art('carillon'),
      art('rising_knell'), art('time_stop'), art('galewisp'), insc('lingering_moment'),
      insc('borrowed_haste', true), insc('volcanic_heart'), insc('creeping_fumes'), insc('overgrowth'),
      insc('ebbing_ground'), insc('blooming_ground'), insc('tidal_ground'), insc('measured_blows'),
      insc('time_fuse'), insc('slow_match'), insc('cascade'), insc('no_mans_land'),
      insc('alacrity'), insc('swift_hands'), insc('austerity'), insc('apotheosis'),
      insc('return_stroke'),
    ],
  },
  {
    id: 'weave_of_runes',
    cadence: 'weekly',
    title: 'Sigils of the Runeweaver',
    subtitle: 'Elemental Invocations, Resonant Chords & Arcane Sigils',
    blurb: 'Queue elemental runes into combined invocations, attune enemies to harmonic tones before shattering them with a single chord, and shape spell geometry.',
    tag: 'Weekly Banner',
    motif: 'cadence',
    palette: { accent: '#9eb8ff', secondary: '#f2c97d', glow: '#7fa1ff3d', surface: '#151a2b' },
    featured: [
      art('invocation', true), art('rune_of_power', true), art('tuning_strike'), art('shatterchord', true),
      art('purity_of_elements'), art('focusing_ray'), art('unstable_barrage'), art('greater_mending'),
      art('healing_stream'), art('stone_gaze'), art('hurl_debris'), art('tornado'),
      art('the_amalgam'), art('cerement'), art('surgewind'), art('marrow_communion'),
      art('kindled_ruin'), insc('nova_release', true), insc('cast_while_channeling'), insc('overbrim'),
      insc('archons_wellspring'), insc('nettles'), insc('libation'), insc('chaser'),
      insc('accelerated'), insc('efficiency'), insc('slipstream'), insc('walking_meditation'),
      insc('weathervane'), insc('spell_echo'), insc('anchored_focus'), insc('whirling_sigil'),
      insc('deliberate_ruin'), insc('ritual_ground'), insc('terminal_velocity'), insc('desperate_measures'),
    ],
  },
  {
    id: 'crimson_berserker',
    cadence: 'weekly',
    title: 'Fury of the Red Hour',
    subtitle: 'Berserker Cleaves, Whirlwinds, Frenzy & Carnage',
    blurb: 'Build unstoppable momentum through sweeping cleaves, whirling steel, and savage war-frenzy that grows deadlier with every felled enemy.',
    tag: 'Weekly Banner',
    motif: 'foundry',
    palette: { accent: '#e8685a', secondary: '#f0c27b', glow: '#d94e3f3d', surface: '#261414' },
    featured: [
      art('heavy_strike', true), art('whirlwind', true), art('carve'), art('berserk', true),
      art('frenzy'), art('gore_rend'), art('dash'), art('reckoning'),
      art('severing_lash'), art('whirling_reap'), art('zealots_cadence'), art('siphon_strike'),
      art('scythe_arc'), art('living_barrage'), art('trisect'), art('deep_carve'),
      art('caul_lash'), art('devouring_maw'), insc('rage_remnants', true), insc('victors_tempo'),
      insc('loaded_dice'), insc('faultfinder'), insc('culminant_frenzy'), insc('hallowed_flames'),
      insc('grace_of_dawn'), insc('patient_fury'), insc('spooling'), insc('brutal_strikes'),
      insc('reapers_encore'), insc('alternating_strikes'), insc('wild_abandon'), insc('multistrike'),
      insc('ravening'), insc('embargo'),
    ],
  },
  {
    id: 'swordsaint_zanshin',
    cadence: 'weekly',
    title: 'Edge of Still Water',
    subtitle: 'Blademaster Iai Cuts, Ripostes & Strike-Timing Mastery',
    blurb: 'Hold a thousand cuts in a single drawn breath: execute precision iai dashes, parry incoming blows into lethal ripostes, and master strike timing.',
    tag: 'Weekly Banner',
    motif: 'cadence',
    palette: { accent: '#b8d8e8', secondary: '#e8c987', glow: '#96c4db3d', surface: '#141f26' },
    featured: [
      art('iai_strike', true), art('zanshin_cut', true), art('riposte', true), art('buckler_strike'),
      art('wild_strike'), art('dash_strike'), art('surgical_strike'), art('zeal'),
      art('infinite_slashes'), art('execution'), art('closing_shears'), art('gyreblade'),
      art('gyre_hurl'), insc('momentum'), insc('building_rhythm'), insc('bristling_riposte', true),
      insc('answering_steel'), insc('untouched_might'), insc('muscle_memory'), insc('relentless'),
      insc('quiet_hand'), insc('updraft'), insc('cloudborne'), insc('flowbreaker'),
      insc('pallid_touch'), insc('sickening'),
    ],
  },
  {
    id: 'matador_and_sharper',
    cadence: 'weekly',
    title: 'Velvet Cape & Stacked Deck',
    subtitle: 'Matador Goads, Sharper Cards & Critical Gambits',
    blurb: 'Bait charging foes past a crimson cape, hurl razor-edged cards from a rigged deck, and stack critical fortune in your favor.',
    tag: 'Weekly Banner',
    motif: 'masquerade',
    palette: { accent: '#f08a6c', secondary: '#f5dc84', glow: '#e06c4d3d', surface: '#261716' },
    featured: [
      art('planted_banderilla'), art('cape_feint', true), art('perfect_strike'), art('thrown_ace', true),
      art('stack_the_deck', true), art('quiet_step'), art('caroms'), art('emberbind'),
      insc('exposure', true), insc('fortunes_favor'), insc('cast_on_crit'), insc('wrathful_edge'),
      insc('suppuration'), insc('bandolier'), insc('addling'), insc('shatterglass'),
      insc('at_the_brink'), insc('fevered_hands'), insc('answered_dodge'),
    ],
  },
  {
    id: 'shadow_and_fang',
    cadence: 'weekly',
    title: 'Knives in the Gloaming',
    subtitle: 'Assassin Stealth, Deep Bleeds & Umbral Executions',
    blurb: 'Slip unseen through the dark, open arterial bleeds from stealth, flicker behind isolated prey, and cash out stacked wounds with Eviscerate.',
    tag: 'Weekly Banner',
    motif: 'eclipse',
    palette: { accent: '#c96f8f', secondary: '#9fb4d8', glow: '#b54c733d', surface: '#21131b' },
    featured: [
      art('rend', true), art('eviscerate', true), art('invisibility', true), art('stealth'),
      art('closing_fang'), art('flickerstep'), art('scythe_sweep'), art('harvest_stroke'),
      art('earthrender'), insc('serrated_edge', true), insc('wound_worrier'), insc('sanguine_feast'),
      insc('restless_wound'), insc('cast_on_damage_taken'), insc('cast_on_bleed'), insc('cutthroat'),
      insc('bleed_chance'), insc('assassins_angle'),
    ],
  },
  {
    id: 'apothecary_plague',
    cadence: 'weekly',
    title: 'Alembic of Venom & Remedy',
    subtitle: 'Apothecary Toxins, Spore Domains & Alchemical Doses',
    blurb: 'Brew virulent plagues, seed choking spore clouds and thorn-choked briars, and transmute lethal hits into festering alchemical afflictions.',
    tag: 'Weekly Banner',
    motif: 'canopy',
    palette: { accent: '#8be068', secondary: '#be94f5', glow: '#72cf4c3d', surface: '#162417' },
    featured: [
      art('venom_bolt'), art('spore_bloom', true), art('contagion', true), art('expunge'),
      art('poison_nova', true), art('toxic_domain'), art('plague_benediction'), art('blowdart'),
      art('machete_arc'), art('vine_lash'), art('entangle'), art('sporefall'),
      art('summon_plaguefather'), art('toxic_cloud'), art('summon_sporeling'), art('venomous_aura'),
      art('root_grasp'), art('lash_roots'), art('digest'), art('life_flask'),
      art('mana_flask'), art('catalyst_flask'), art('quicksilver_flask'), art('stoneskin_flask'),
      art('antidote_flask'), insc('envenomed_tips'), insc('poison_chance'), insc('smothering_spores'),
      insc('septic_bargain', true), insc('abundant_harvest'), insc('cast_on_poison'), insc('carrier_strain'),
      insc('final_bloom'), insc('opportunist'), insc('crimson_harvest'), insc('azure_harvest'),
      insc('adrenal_decant'), insc('virulence'), insc('malpractice'),
    ],
  },
  {
    id: 'fletcher_horizon',
    cadence: 'weekly',
    title: 'Horizon of the Longbow',
    subtitle: 'Ranger Volleys, Piercing Arrows & Mirage Archers',
    blurb: 'Command the far edge of the screen with disciplined bowcraft, phantom fletcher echoes, splitting volleys, and wind-guided marksmanship.',
    tag: 'Weekly Banner',
    motif: 'mirage',
    palette: { accent: '#88d99c', secondary: '#e8cf87', glow: '#6bc4823d', surface: '#142219' },
    featured: [
      art('piercing_arrow', true), art('fan_of_blades', true), art('quickstep'), art('flame_arrow'),
      art('mirage_archer', true), art('snipe'), art('splinter_volley'), art('web_shot'),
      art('barrage'), art('bolt_repeater'), art('scattergun'), art('arquebus'),
      art('arclight_rain'), art('hanging_volley'), art('heartchaser'), art('splayshot'),
      art('arrowfall'), art('whirlaxe'), art('feather_volley'), insc('perfect_draw', true),
      insc('wandering_mark'), insc('ringing_report'), insc('dive_bomb'), insc('parting_gift'),
      insc('point_blank'), insc('pulsating_missiles'), insc('chaining'), insc('colossal'),
      insc('volley'), insc('swiftness'), insc('seeker'), insc('unstable_flight'),
      insc('crosswind'), insc('gyre'), insc('fulminate'), insc('lineage'),
      insc('rattling_salvo'), insc('close_order'), insc('choked_spread'), insc('forking'),
      insc('recurve'), insc('suffusion'),
    ],
  },
  {
    id: 'forest_of_spears',
    cadence: 'weekly',
    title: 'Phalanx of Driven Iron',
    subtitle: 'Lancer Skewers, Lodged Spears & Wrenching Recalls',
    blurb: 'Drive barbed shafts deep into monsters and terrain alike, string tripwire webs between planted spears, and wrench every lodged blade home.',
    tag: 'Weekly Banner',
    motif: 'foundry',
    palette: { accent: '#d8b47c', secondary: '#8cc4d8', glow: '#c49b5e3d', surface: '#221c14' },
    featured: [
      art('skewer', true), art('pinning_spear', true), art('spear_recall', true), art('mark'),
      art('seraph_lance'), art('umbral_lance'), art('null_lance'), art('lightning_bolt'),
      art('lifedrain'), art('archon_lance'), art('sanguine_leech'), art('impale_lance'),
      art('voltspear'), art('blightspear'), art('skyfall_volley'), art('bastion_thrust'),
      art('radiant_lance'), insc('skewering_blows', true), insc('tripwire_web'), insc('limbreaver'),
      insc('tethered_orbit'), insc('lifeline'), insc('witchfire_leash'), insc('taut_wire'),
      insc('charged_span'), insc('reckless_breadth'),
    ],
  },
  {
    id: 'earthshaker_breaker',
    cadence: 'weekly',
    title: 'Anvil of the Breaker',
    subtitle: 'Juggernaut Slams, Earthquakes, Poise Breaks & Mass',
    blurb: 'Shatter enemy poise with seismic mauls, walk cascading tectonic shocks forward, and crush staggered foes under sheer physical authority.',
    tag: 'Weekly Banner',
    motif: 'foundry',
    palette: { accent: '#d99b66', secondary: '#c7cfd4', glow: '#c7834a3d', surface: '#241a13' },
    featured: [
      art('sunder_maul', true), art('earthquake', true), art('verdict'), art('ground_slam'),
      art('piledriver', true), art('groundswell'), art('crushing_leap'), art('skyfall'),
      art('epicenter'), art('faultbreak'), art('restless_earth'), art('mortis_seal'),
      insc('concussive_blows', true), insc('crushing_impact'), insc('battering_ram'), insc('spentbane'),
      insc('uprooter'), insc('unstable_compression'), insc('epidemic'), insc('widening_fault'),
      insc('widening'), insc('stunning'), insc('accelerando'), insc('ritardando'),
      insc('turbulence'), insc('spell_cascade'), insc('scattered_cascade'), insc('heavy_caliber'),
      insc('stun_chance'), insc('opportunists_blade'),
    ],
  },
  {
    id: 'iron_bastion',
    cadence: 'weekly',
    title: 'Bulwark of the Unmoved',
    subtitle: 'Guardian Shields, Marching Bulwarks & Spiked Reprisals',
    blurb: 'Advance behind an unyielding shield wall, bowl through enemy lines, absorb lethal barrages, and punish every reckless strike with iron thorns.',
    tag: 'Weekly Banner',
    motif: 'seraph',
    palette: { accent: '#d4c598', secondary: '#8ab8d8', glow: '#bfb0803d', surface: '#1e1f1a' },
    featured: [
      art('hammer_of_judgment', true), art('aegis_ward'), art('rallying_howl'), art('spiked_bulwark', true),
      art('bristleback'), art('reprisal'), art('charge'), art('shockfront'),
      art('marching_bulwark', true), art('defiant_bulwark'), art('runeward'), art('stone_communion'),
      art('power_surge'), art('magma_ward'), art('rearguard_aegis'), art('sacrament_of_ruin'),
      insc('stoneblood_conduit'), insc('bulwarks_tithe'), insc('phalanx', true), insc('bulwark_shards'),
      insc('fragmentation'), insc('unyielding_stance'), insc('bulwark_of_thorns'), insc('counterweight'),
      insc('shieldwall_doctrine'), insc('cast_while_guarding'), insc('cast_on_block'), insc('reckless_rampart'),
      insc('answering_wall'), insc('hollow_answer'), insc('stalwart_rhythm'), insc('perfect_timing'),
      insc('mirror_coating'), insc('guardians_aegis'), insc('grafted_carapace'), insc('guarded_casting'),
      insc('reckless_transfusion'), insc('crystal_cistern'), insc('stillmind_conduit'),
    ],
  },
  {
    id: 'temper_and_aegis',
    cadence: 'weekly',
    title: 'Sanctuary of Tempered Auras',
    subtitle: 'Elemental Purities, Mana Shields, Wards & Standing Auras',
    blurb: 'Fortify yourself and nearby allies with layered elemental purities, stone skin, arcane mana shields, and enduring defensive reservations.',
    tag: 'Weekly Banner',
    motif: 'archive',
    palette: { accent: '#96d4c8', secondary: '#e8d49b', glow: '#76bfb13d', surface: '#122120' },
    featured: [
      art('stone_skin', true), art('determination'), art('purity_of_fire', true), art('purity_of_cold'),
      art('purity_of_lightning'), art('discipline'), art('mana_shield', true), art('aegis_of_dawn'),
      art('preservation'), art('belligerence'), art('furor'), art('devotion'),
      art('static_shock'), art('iron_ward'), art('soul_link'), art('thurible'),
      art('eye_of_the_storm'), art('static_field'), art('galvanize'), art('winters_mantle'),
      art('oblation_of_mana'), art('symbiote_skin'), art('lancing_flurry'), art('arrears'),
      art('votive_ward'), art('tailwind'), insc('warding_flesh', true), insc('sequenced_invocation'),
      insc('fleeting_devotion'), insc('blood_pact'), insc('dominion_tithe'), insc('insulation'),
      insc('serene_power'), insc('lambent_harvest'), insc('lingering'), insc('ephemeral'),
      insc('vortex'), insc('sweeping_blow'), insc('deep_reserves'), insc('closing_instinct'),
      insc('thoughtburn'), insc('overflow_reservoir'),
    ],
  },
  {
    id: 'knuckle_and_chain',
    cadence: 'weekly',
    title: 'Scarred Knuckles & Still Breath',
    subtitle: 'Brawler Haymakers, Chain Pulls, Grapples & Ascetic Palms',
    blurb: 'Drag fleeing foes into reach with iron chains, build fury with rapid jabs, channel mana into tranquil poise, and release devastating open-palm blasts.',
    tag: 'Weekly Banner',
    motif: 'cadence',
    palette: { accent: '#e8a468', secondary: '#9ad8c8', glow: '#d68b4b3d', surface: '#241b14' },
    featured: [
      art('one_two'), art('chain_pull', true), art('haymaker', true), art('mantra_strike', true),
      art('wellspring_stance'), art('long_exhale'), art('event_horizon'), art('backdraft'),
      art('call_of_the_deep'), art('cold_vortex'), art('fleshspur'), art('seize'),
      art('heave'), art('void_hook'), art('tongue_reel'), art('maw_bloom'),
      art('skyhook'), insc('echoing_might', true), insc('colossus_stance'), insc('stillwater_discipline'),
      insc('iron_grip'), insc('wringing_grip'), insc('dead_mans_round'), insc('frostbite_grip'),
    ],
  },
  {
    id: 'banners_and_verses',
    cadence: 'weekly',
    title: 'Standards & Battle-Hymns',
    subtitle: 'Warlord Banners, Taunting Shouts & Skaldic Counterpoint',
    blurb: 'Plant rallying battle standards, command priority targets with thundering warcries, and weave Skaldic verses into resounding codas.',
    tag: 'Weekly Banner',
    motif: 'cadence',
    palette: { accent: '#e58ca6', secondary: '#e8c987', glow: '#d96e8f3b', surface: '#24151c' },
    featured: [
      art('battle_standard', true), art('single_out'), art('challenging_shout'), art('war_chant', true),
      art('dissonance'), art('coda', true), art('trumpet_peal'), art('blessing_of_might'),
      art('keening_shriek'), art('turnwise_hex'), art('summon_bats'), art('war_horn'),
      art('gust_burst'), insc('provocation'), insc('clamor'), insc('held_note'),
      insc('countermelody'), insc('rising_chorus'), insc('commanding_presence'), insc('polyphony', true),
      insc('ostinato'), insc('metronome'), insc('seismic_waltz'), insc('cast_on_flawless'),
      insc('cast_on_overcharge'), insc('cast_on_high_roll'), insc('culmination'), insc('cast_on_ignition'),
      insc('cast_on_kill'), insc('consecrated_echo'), insc('thunderhead'), insc('silver_lining'),
      insc('resounding_echo'),
    ],
  },
  {
    id: 'sunken_trapworks',
    cadence: 'weekly',
    title: 'Workshop of Toothed Halls',
    subtitle: 'Trapper Caltrops, Buried Snares & Triggered Mines',
    blurb: 'Prepare the ground in silence: scatter armour-piercing caltrops, arm buried aftershock snares, and detonate chained minefields on command.',
    tag: 'Weekly Banner',
    motif: 'foundry',
    palette: { accent: '#c9b47c', secondary: '#8ad4b8', glow: '#b59d603d', surface: '#201e15' },
    featured: [
      art('caltrops', true), art('aftershock_snare', true), art('frost_trap'), art('fire_mine', true),
      art('detonate_mines'), art('cinderwhirl_trap'), art('nerve_pulse'), insc('tripwire'),
      insc('enduring_snares'), insc('overwound_mechanism', true), insc('hair_trigger'), insc('tinkers_arsenal'),
      insc('chaotic_discharge'), insc('barbed_snare'), insc('tectonic_echoes'), insc('buried_charge'),
      insc('unsettled_earth'), insc('corpsefire'), insc('self_destruct'),
    ],
  },
  {
    id: 'totem_and_ballista',
    cadence: 'weekly',
    title: 'Idols & Clockwork Sentries',
    subtitle: 'Ballista Turrets, Elemental Totems & Field Constructs',
    blurb: 'Raise autonomous ballista sentries, spirit totems, and arcane obelisks that crossfire across every lane of the battlefield.',
    tag: 'Weekly Banner',
    motif: 'foundry',
    palette: { accent: '#d89e6c', secondary: '#94d2db', glow: '#c486523d', surface: '#221914' },
    featured: [
      art('ballista_sentry', true), art('flame_totem', true), art('lodestone'), art('bone_prison'),
      art('bone_cage'), art('sanctuary'), art('repulsor_beacon'), art('tree_of_life'),
      art('font_of_renewal'), art('lay_brood_egg'), art('lay_chitin_clutch'), art('lay_grub_clutch'),
      art('strangler_seed'), art('bramble_hedge'), art('hell_rift'), art('volcano'),
      art('solar_orb'), art('lay_formic_clutch'), art('warden_relic'), art('mender_relic'),
      art('stone_spires'), art('frost_wall'), art('wall_of_meat'), art('shardrift'),
      art('stormbrand_beacon'), art('glacial_bulwark'), art('broodpod'), art('nitrocask'),
      art('tolling_bell'), insc('packed_workshop', true), insc('load_bearing_flaw'), insc('unmoored'),
      insc('beckoning'), insc('transient_inferno'), insc('displaced_conjuring'), insc('spirit_totem', true),
      insc('pulsing_ramparts'), insc('violent_genesis'), insc('shatterrite'),
    ],
  },
  {
    id: 'ordnance_and_rampart',
    cadence: 'weekly',
    title: 'Ramparts & Hellbore Powder',
    subtitle: 'Wallwright Fortifications, Cannons & Siege Ordnance',
    blurb: 'Raise stone ramparts to funnel packs, topple walls onto advancing lines, and shell the warfront with Hellbore mortars and rolling cannonades.',
    tag: 'Weekly Banner',
    motif: 'foundry',
    palette: { accent: '#e07a5f', secondary: '#d4c5a9', glow: '#d664473d', surface: '#241715' },
    featured: [
      art('stone_rampart', true), art('toppling_stroke'), art('shield_charge'), art('hellbore_mortar', true),
      art('rolling_cannonade', true), art('powderkeg_arrow'), art('grenado'), art('infernal_bombardment'),
      art('infernal_cannonade'), art('living_bomb'), insc('powderkeg'), insc('siegebreaker', true),
      insc('trebuchet_arm'), insc('quailbane'), insc('aftershocks'), insc('detonating_passage'),
      insc('violent_arrival'),
    ],
  },
  {
    id: 'scars_of_penance',
    cadence: 'weekly',
    title: 'Covenant of Blood & Ash',
    subtitle: 'Flagellant Blood-Rites, Vampiric Hunger & Last Gasp',
    blurb: 'Spend your own lifeblood to fuel devastating crimson rites, drain vitality through vampiric hunger, and fight hardest at death’s threshold.',
    tag: 'Weekly Banner',
    motif: 'ossuary',
    palette: { accent: '#d95b6a', secondary: '#e0c294', glow: '#c43e4f3d', surface: '#241216' },
    featured: [
      art('ashen_vow', true), art('transgression'), art('blood_mortgage', true), art('reapers_toll', true),
      art('vampiric_embrace'), art('vampiric_presence'), art('dark_pact'), art('bloodlet'),
      art('sanguine_burst'), art('bloodlust'), art('siphon_blood'), art('oblation_of_life'),
      insc('bloodletters_rhythm', true), insc('blood_toll'), insc('sainted_ash'), insc('desperation'),
      insc('vampiric'), insc('blood_price'), insc('sanguine_feed'), insc('executioners_edge'),
      insc('deaths_door'),
    ],
  },
  {
    id: 'spellblade_concord',
    cadence: 'weekly',
    title: 'Edge of Storm & Ember',
    subtitle: 'Spellblade Enchanted Strikes, Satellites & Elemental Wakes',
    blurb: 'Wield steel and sorcery as a single art: lash with hellfire, orbit spectral blades around your stride, and weave attacks seamlessly into spells.',
    tag: 'Weekly Banner',
    motif: 'tempest',
    palette: { accent: '#7cd4f0', secondary: '#ff9e6d', glow: '#5bc2e63d', surface: '#152028' },
    featured: [
      art('static_strike', true), art('hellfire_lash', true), art('ice_blade'), art('orbital_blades', true),
      art('summon_blade_wraith'), art('overclock'), art('surge'), art('tempest_gathering'),
      art('tendril_lash'), art('squall_bite'), insc('ancestral_call', true), insc('orbital_fault'),
      insc('gathered_casting'), insc('square_sigil'), insc('triangle_sigil'), insc('flameforged'),
      insc('chambered_casting'), insc('orbital_sweep'), insc('rarefy'), insc('unblinking'),
    ],
  },
];
