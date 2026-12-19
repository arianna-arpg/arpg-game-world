import type { Modifier } from '../engine/stats';
import type { IconSubject } from '../render/skillIconArt';
import { PASSIVE_STAT_SYMBOLS } from './passiveNodeSymbols';

/** A 24-unit silhouette shared by the HUD and its worn material. The pose
 * specifies where it belongs on a body. 'native' leaves existing body art in charge. */
export type BuffPose = 'hand' | 'shoulder' | 'trail' | 'rise' | 'crown' | 'native';
export interface BuffLook { subject: IconSubject; pose: BuffPose; color?: string; }
const CONDITION_MARKS: Record<string,IconSubject> = {
  fullMana:'orb', lowMana:'droplet', fullLife:'heart', lowLife:'blood', recentlyHealed:'cross',
  fullEs:'dome', hasEs:'crystal', lowEs:'brokenShield', esRecharging:'prism',
  hasWard:'dome', hasEndurance:'plate', channeling:'spiral',
  guarding:'buckler', poised:'pillar', poiseBroken:'rubble', stationary:'roots', moving:'boot',
  recentlyMoved:'wind', strided:'feather', recentlyHit:'blades', recentlyHurt:'wound', notHurtRecently:'shell',
  recentlyBlocked:'shield', recentlyEvaded:'cloak', recentlyCrit:'target', recentlyKilled:'skull',
  comboVaried:'cards', comboRepeated:'blades',
};
const ATTR_GAUGE_MARKS: Record<string, IconSubject> = {
  strength:'fist', dexterity:'feather', intelligence:'orb', willpower:'sun', charisma:'banner', luck:'die',
};
const GAUGE_MARKS: Record<string,IconSubject> = {
  still:'roots', 'foes:near':'skull', 'allies:near':'banner', minions:'paw', solitary:'crown',
  afflictions:'thorns', buffs:'star', accOver:'target', wounds:'wound',
  'es:missing':'brokenShield', 'mana:missing':'droplet', 'life:missing':'blood',
  'es:full':'dome', 'mana:full':'orb',
  ward100:'dome', ferment:'hourglass', chord:'tuningFork', tidalSwings:'wave',
  'overcap5:fire':'flame', 'overcap5:cold':'icicle', 'overcap5:lightning':'lightning', 'overcap5:chaos':'void',
  trophy:'skull', fueled:'ember', recentMinionDeaths:'skull',
};
export function passiveGateMark(mod: Modifier): IconSubject {
  if (mod.gauge?.startsWith('charge:')) return CHARGE_LOOKS[mod.gauge.slice(7)]?.subject ?? 'crystal';
  if (mod.gauge?.startsWith('status:')) return 'wound';
  if (mod.gauge?.startsWith('attr10:')) return ATTR_GAUGE_MARKS[mod.gauge.slice(7)] ?? 'rune';
  return GAUGE_MARKS[mod.gauge ?? ''] ?? CONDITION_MARKS[mod.when ?? mod.unless ?? ''] ?? 'rune';
}
const hand = (subject: IconSubject): BuffLook => ({ subject, pose: 'hand' });
const shoulder = (subject: IconSubject): BuffLook => ({ subject, pose: 'shoulder' });
const trail = (subject: IconSubject): BuffLook => ({ subject, pose: 'trail' });
const rise = (subject: IconSubject): BuffLook => ({ subject, pose: 'rise' });
const crown = (subject: IconSubject): BuffLook => ({ subject, pose: 'crown' });
const native = (subject: IconSubject): BuffLook => ({ subject, pose: 'native' });

export const BUFF_POSE_COLORS: Record<BuffPose, string> = {
  hand: '#ffbb77', shoulder: '#a8d5eb', trail: '#93ead6', rise: '#b2e99b', crown: '#d3b9fa', native: '#e6d7af',
};
export const BUFF_WEAR = { maxLayers: 3, maxPieces: 3, ink: '#fff4d9', outline: '#1c1b27' };

/** Status identities are scoped separately from buff and charge identities. */
export const BENEFICIAL_LOOKS: Record<string, BuffLook> = {
  caroming_free: trail('comet'), sealed_horizon: crown('prism'),
  moonlit: trail('eclipse'), companion_recovery: native('dome'), hedonism: hand('chalice'),
  belligerence: crown('eye'), furor: hand('claws'), rally: crown('banner'),
  verdant_communion: rise('leaf'), stone_communion: shoulder('rock'),
  attuned_physical: hand('sword'), attuned_fire: hand('flame'), attuned_cold: hand('icicle'),
  attuned_lightning: hand('lightning'), attuned_chaos: hand('void'), kindled: rise('ember'),
  consecrated: rise('cross'), phasing: trail('ghost'), caroming: native('comet'),
  windswept: trail('feather'), cloudform: trail('cloud'), aloft: native('wings'),
  cloudhaven: shoulder('cloud'), windlane: trail('wind'), stormlaced: hand('lightning'),
  silverlined: rise('droplet'), hearthglow: shoulder('lantern'), emboldened: crown('horn'),
  quickborn: trail('falcon'), wisp_ridden_pale: shoulder('wisp'), wisp_ridden_flame: hand('pyre'),
  wisp_ridden_grave: hand('skull'), wisp_ridden_gloam: crown('candle'),
  burrowed: native('grub'), mu_veiled: native('shroud'), mu_faint: native('ghost'),
  mu_sworn: native('crown'), vent_submerged: native('wave'), vent_sinking: native('geyser'),
  warded: native('shield'), basking_torpor: shoulder('shell'), basking_fury: hand('sun'),
  concealed: trail('cloak'), caulfed: rise('membrane'), blightfed: rise('mushroom'),
};

export const BUFF_LOOKS: Record<string, BuffLook> = {
  be_brood_frenzy: crown('beetle'),
  db_sanctuary_aegis: shoulder('towerShield'),
  sp_golden_wedge: shoulder('towerShield'),
  msd_zanshin_focus: hand('katana'),
  ccs_crimson_flourish: trail('slipRibbon'),
  egb_open_gates: crown('flame'),
  gbo_master_artificer: hand('gear'),
  sss_updraft_gale: trail('falcon'),
  pmw_prismatic_tempo: hand('spellsteel'),
  gn_gloaming_veil: trail('shroud'),
  bbf_corsair_panache: hand('gun'),
  dmh_house_always_wins: crown('cards'),
  idw_imperial_mandate: crown('banner'),
  pra_revolutionary_fervor: crown('flag'),
  gs_permafrost_crown: crown('snowflake'),
  lfw_living_manuscript: hand('book'),
  csh_borrowed_eternity: crown('rewoundDial'),
  aod_seraphic_grace: crown('halo'),
  css_harmonic_purity: crown('tollingBell'),
  pap_alchemical_immunity: shoulder('twinFlask'),
  aa_hierophant_shroud: shoulder('shroud'),
  ac_starlit_mantle: shoulder('star'),
  cdc_martyrs_requiem: crown('banshee'),
  cvf_astral_bond: crown('familiar'),
  ghs_packlord_frenzy: crown('wolf'),
  ebm_hivemind_synapse: crown('antenna'),
  ccq_royal_carapace: shoulder('beetle'),
  cst_solar_cataphract: crown('horse'),
  thc_winged_hussar: trail('twinPennants'),
  tls_skyweaver_grace: trail('cloud'),
  cgg_thermal_mantle: shoulder('geyser'),
  ess_titan_thew: hand('fist'),
  war_cry: crown('horn'), frenzy: hand('claws'), sun_sworn: hand('sun'), renew: rise('leaf'),
  court_shadow_cloak: trail('shroud'), mirage_step_veil: trail('ghost'), vampiric_embrace: rise('fangs'),
  life_bond: rise('heart'), stealth_step: trail('boot'), cloak: trail('cloak'), invisibility: trail('shroud'),
  iron_ward: shoulder('towerShield'), well_fed: rise('seed'), gorged: hand('maw'), quickstep: trail('feather'), stone_skin: shoulder('plate'),
  quiet_step: trail('paw'), power_surge: shoulder('crystal'), enraged: hand('fist'), stacked_deck: crown('cards'),
  convocation_mend: rise('cross'), galvanize: hand('lightning'), flame_wreath: hand('flame'),
  fresh_moult: trail('membrane'), quaffing: native('bottle'), catalyst_high: hand('prism'),
  quicksilver: trail('droplet'), stoneskin: shoulder('rock'), antidote: shoulder('bottle'),
  chaser_edge: hand('dagger'), vigil_flare: hand('candle'), stalk: trail('paw'),
  carve: hand('blade'), deep_carve: hand('axes'), cerement_shroud: shoulder('shroud'),
  oblation_life: hand('heart'), oblation_mana: hand('orb'), bone_offering: shoulder('ribs'),
  surgewind: trail('wind'), symbiote_skin: rise('vine'), bulwark_set: shoulder('towerShield'),
  last_rites_fury: hand('scythe'), hushed: shoulder('hood'), red_hour: hand('blood'), long_cold: shoulder('icicle'),
  votive_zeal: hand('candle'), pathcutter_stride: trail('machete'), tempo: hand('drum'),
  adrenal_rush: rise('heart'), quickening: trail('feather'), phase_surge: trail('ghost'),
  breakers_momentum: hand('hammer'), last_stand: shoulder('towerShield'), unbroken_wrath: hand('fist'),
  tempered_rearm: shoulder('plate'), adrenaline: hand('nerve'), necrotic_feast: rise('skull'),
  fleetfeather_refusal: trail('wings'), native_barbed_reply: shoulder('thorns'), weave_still_mercy: rise('cross'),
  weave_thermal_memory: shoulder('snowflake'), weave_warcry_verse: crown('note'), weave_missed_jackpot: crown('cards'),
  blessing_of_might: hand('hammer'), plague_blades: hand('fangs'), flame_imbue: hand('flame'), venom_ammo: hand('venom'),
  hot_streak: hand('pyre'), heating_up: hand('ember'), overpower: hand('maul'), reprisal: hand('rapier'),
  unspent_reply: hand('orb'), route_breach_spell: hand('brokenShield'), route_filled_spell: hand('prism'),
  route_move_needle: hand('dart'), route_evade_device: hand('trap'), weave_rack_memory: hand('crossbow'),
  weave_trap_hammer: hand('hammer'), weave_spell_hunger: hand('fangs'), spec_fire_relay: hand('icicle'),
  spec_cold_relay: hand('lightning'), spec_lightning_relay: hand('flame'), spec_blade_to_spell: hand('rune'),
  spec_spell_to_blade: hand('sword'), spec_quick_preparation: hand('hourglass'), spec_deliberate_release: hand('comet'),
  spec_advance: hand('spear'), spec_return: hand('bow'),
  spellweaver_surge: hand('scoreScroll'),
  tm_archmage_confluence: crown('prism'),
  mhe_graveyard_sovereign: crown('grave'),
  asc_witness_of_crowns: crown('paperCrown'),
  clg_vitreous_choir: crown('prism'),
  gi_high_bailiff: crown('gavel'),
  shu_borrowed_seconds: crown('hourglass'),
  ptc_encore_footwork: trail('masks'),
  dvf_double_cylinder: hand('gun'),
  efm_unbroken_breath: shoulder('palm'),
  cne_pit_champion: hand('maul'),
  ggc_master_rigging: hand('gear'),
  cls_linked_fervor: crown('beamedNotes'),
  ult_sovereign_mantle: shoulder('towerShield'),
  spell_sponge_ward: shoulder('dome'),
  leyden_overdrive: crown('capacitor'),
  gse_corona_umbra: crown('eclipse'),
  hlm_master_escapement: crown('clockworkMetronome'),
  wto_arbor_sovereign: crown('flower'),
  lrc_magnetar_overdrive: hand('lightning'),
  dc_lord_chancellor: crown('scoreScroll'),
  abh_heliostat_command: crown('prism'),
  trs_master_puppeteer: crown('masks'),
  hnd_deadeye_zenith: hand('gun'),
  sss_high_pontiff: crown('halo'),
  mop_cairn_covenant: shoulder('ribs'),
  web_eternal_bough: rise('leaf'),
};

/** Additional banks granted by a tree or a triggered mechanic can share a casting skill. */
export const GRANTED_BUFF_LOOKS: Record<string, BuffLook> = {
  bailiffs_zeal: hand('scoreScroll'), chancery_ward: shoulder('bookWard'),
  focal_clarity: hand('prism'), quicksilver_aegis: shoulder('crystal'),
  taut_strings: hand('blades'), crux_tempo: trail('feather'), stage_shroud: trail('shroud'),
  meridian_surge: hand('lightning'), lodestar_haste: trail('wind'), iron_bastion: shoulder('plate'),
  cavalcade_rush: trail('twinPennants'), iron_peytral_guard: shoulder('plate'), cavalcade_crest: crown('banner'),
  hp_sheathing_gale: trail('katana'), wh_astral_wake: crown('halo'), wh_blood_fervor: hand('claws'),
  db_golden_choir: crown('tollingBell'), db_iron_knell: shoulder('plate'),
  sc_storm_conductor: shoulder('lightning'),
  gc_mirrored_nave: crown('prism'), sm_meteor_plating: shoulder('meteor'),
  ca_proscenium_zeal: hand('ember'), fi_javelineer_stride: trail('spear'),
  tv_bedrock_stance: shoulder('pillar'), oa_bone_shroud: shoulder('ribs'),
  ml_penitent_wrath: hand('mace'), ml_bastion_covenant: shoulder('towerShield'),
  si_high_chancellor: crown('scoreScroll'), go_astronomer_clarity: crown('orbit'),
  be_broodlord_carapace: shoulder('shell'),
  crs_keep_garrison: shoulder('portcullis'),
  wa_lodestone_plating: shoulder('anvil'),
  bih_legionary_resolve: crown('twinPennants'),
  msd_phantom_step: trail('ghost'),
  msd_mist_step_veil: trail('shroud'),
  ccs_gilded_muleta_veil: shoulder('cloak'),
  ccs_quicksilver_stride: trail('feather'),
  cm_iron_cyclone_hide: shoulder('plate'),
  alb_bastion_shelter: shoulder('towerShield'),
  boq_porcupine_phalanx: shoulder('thorns'),
  sc_shared_communion: rise('chalice'),
  slb_gale_quiver: hand('quiver'),
  slb_hunters_camo: trail('cloak'),
  icc_storm_aegis: shoulder('lightning'),
  kotn_nightshade_shroud: trail('shroud'),
  rr_skald_fervor: crown('beamedNotes'),
  rr_valkyrie_grace: trail('chorusWing'),
  mom_velvet_mask: crown('masks'),
  mom_mirror_veil: shoulder('prism'),
  cpr_prism_aegis: shoulder('prism'),
  cp_solar_corona: crown('sun'),
  hpn_enlightened_poise: shoulder('palm'),
  aas_phoenix_reliquary: shoulder('phoenix'),
  aab_starlit_bastion: shoulder('mountain'),

  assault_orders: crown('banner'), assault_tempo: hand('drum'), enrage: hand('fist'),
  orphan_frenzy: hand('claws'), frag_ferocity: hand('fangs'), frag_bulwark: shoulder('plate'),
  boiling_blood: rise('blood'), exerted_strike: hand('hammer'), feral_momentum_haste: trail('claws'),
  slow_weather_charge: shoulder('cloud'), quick_draw_focus: hand('target'),
  mineral_attuned_physical: hand('sword'), mineral_attuned_fire: hand('flame'),
  mineral_attuned_cold: hand('icicle'), mineral_attuned_lightning: hand('lightning'),
  mineral_attuned_chaos: hand('void'),
  shrine_swiftness: trail('wings'), shrine_wrath: hand('axes'), shrine_stoneskin: shoulder('rock'),
  shrine_barrage: hand('quiver'), shrine_renewal: rise('flower'), remnant_fire: hand('flame'),
  remnant_cold: hand('icicle'), remnant_lightning: hand('lightning'),
  virtuose_probing: hand('rapier'), virtuose_stalwart: shoulder('buckler'),
  sheltering_charge: shoulder('towerShield'), pact_signal: crown('paw'), flowing_draw: hand('quiver'),
  dash_entry: hand('spear'), dash_escape: trail('boot'), prepared_warp: hand('rune'),
  sheltered_warp: shoulder('dome'), step_preparation: hand('dagger'), step_smoke: trail('cloud'),
  assassins_intent: hand('rapier'), quiet_departure: trail('feather'), sheltered_departure: shoulder('shell'),
  duelists_pass: trail('blades'), rallying_challenge: crown('horn'), defiant_challenge: shoulder('plate'),
  sentencers_stride: trail('gavel'), aegis_thorns: shoulder('thorns'), aegis_vigil: rise('cross'),
  rally_vanguard: crown('banner'), rally_preparation: hand('axe'), steel_resolve: shoulder('pillar'),
  retrievers_stride: trail('wolf'), fleet_turn: trail('wind'), borrowed_momentum: hand('hammer'),
  hunters_signal: crown('target'), iron_absolution: shoulder('shield'), steady_absolution: rise('candle'),
  returning_absolution: rise('orb'), defiant_absolution: hand('fist'), mobile_defiance: trail('wings'),
  scarlet_answer: hand('blood'), sheltering_cape: shoulder('cloak'), sheltered_riot: shoulder('buckler'),
  vanishing_orator: trail('ghost'), assault_preparation: hand('blades'), assault_shelter: shoulder('towerShield'),
  red_brace: shoulder('plate'), red_overflow: rise('chalice'), red_bloodguard: shoulder('blood'),
  blue_clarity: crown('prism'), blue_insulate: shoulder('crystal'), green_bless: trail('leaf'),
  hunters_opening: hand('bow'), warband_verdict: crown('gavel'), personal_challenge: hand('rapier'),
  cloud_shelter: shoulder('cloud'), cloud_ambush: hand('dart'), rallying_peal: crown('tollingBell'),
  leader_frenzy: crown('banner'), hivecall_fury: hand('claws'), feral_draught: hand('fangs'),
  static_discharge: hand('lightning'), astral_cadence: crown('note'), fate_broadside: hand('crossbow'),
  fate_true_bearing: crown('clock'), fate_sharpened_edge: hand('dagger'), fate_swift_tide: trail('wave'),
  fate_snake_eyes: crown('die'), lunar_zenith: crown('eclipse'), solar_zenith: crown('sun'),
  waltzing_smoke: trail('shroud'), lure_haste_spell: hand('runes'), lure_haste_attack: hand('blades'),
  frenzied_stride: trail('claws'), academic_trophy: crown('skull'), fueled_momentum: trail('ember'),
  phase_dilation: crown('hourglass'), plague_wake_haze: rise('venom'), wicker_veil: trail('scarecrow'),
  echoing_might: hand('hammer'), slipstream_surge: trail('wind'), cryo_cocoon: shoulder('rimeCocoon'),
  lithic_stone_skin: shoulder('rock'), essential_miasma: rise('mushroom'), gilded_surge: hand('rapier'),
  gilded_retinue: crown('banner'), feral_hangover: trail('wound'), beacon_radiance: crown('sun'),
  beacon_ember: hand('ember'), healing_roots: rise('roots'), soothing_voyage: trail('wave'),
  adrenal_hyperdrive: trail('nerve'), pylon_sync: crown('pylon'), devour_feast: hand('fangs'),
  dawn_haste: trail('sun'), spring_bloom_vitality: rise('flower'), extracted_surge: hand('droplet'),
  golem_stone_mantle: shoulder('rock'), golem_ice_sight: crown('icicle'), golem_blood_regen: rise('blood'),
  golem_concordat_power: crown('golem'), skel_splinter_rally: hand('skull'), skel_palisade_guard: shoulder('ribs'),
  skel_mage_cabal: crown('runes'), swarm_symbiosis_veil: trail('beetle'), beast_scent_haste: trail('paw'),
  beast_stance_boon: crown('wolf'), totem_grounded_ward: shoulder('totem'), mine_blast_escalate: hand('bomb'),
  ice_golem_brittle: shoulder('icicle'), fire_golem_superheat: rise('pyre'), blood_golem_gorged: rise('blood'),
  mine_rolled_charge: hand('detonator'), beast_tag_blitz: trail('claws'),
  juggernaut_momentum: shoulder('towerShield'), adaptive_carapace_fire: shoulder('flame'),
  adaptive_carapace_cold: shoulder('icicle'), adaptive_carapace_lightning: shoulder('lightning'),
  stance_cleaving: hand('axe'), stance_thrusting: hand('rapier'),
  mana_geyser_haste: crown('chalice'), retinue_rally_surge: crown('banner'),
  mach_slipstream: trail('wind'), skyfall_pin_slow: trail('barb'), prism_breach_expose: crown('prism'), zc_anchored_conduit: shoulder('capacitor'),
  equinox_transit: crown('halo'),
  syzygy_totality: crown('halo'),
  equinox_cadence: crown('clockworkMetronome'),
  verdant_canopy: crown('flower'),
  vernal_graft: rise('leaf'),
  spell_sponge_ward: shoulder('dome'),
  leyden_overdrive: crown('capacitor'),
  galvanic_rebound: hand('capacitor'),
  ult_sovereign_mantle: shoulder('towerShield'),
};

export const CHARGE_LOOKS: Record<string, BuffLook> = {
  fury: hand('fist'), static: hand('lightning'), stealth: trail('hood'), wisp: crown('wisp'),
  verse: crown('note'), riposte: hand('rapier'), magma: hand('magma'), rage: hand('axe'),
  bloodlust: hand('fangs'), soul: crown('ghost'), gyre: trail('spiral'), storm: hand('cloud'),
  frenzy: hand('claws'), brew: rise('kettle'), verdict: crown('gavel'), communion: rise('chalice'),
  flask_life: native('roundFlask'), flask_mana: native('tearFlask'), flask_catalyst: native('twinFlask'),
  flask_quicksilver: native('wingFlask'), flask_stoneskin: native('squareFlask'), flask_antidote: native('longFlask'),
  wakeflame: hand('ember'),
};

const MOD_LOOKS: Record<string, BuffLook> = {
  armor: shoulder('plate'), blockChance: shoulder('buckler'), damageTaken: shoulder('shield'),
  energyShield: shoulder('crystal'), hitImmune: shoulder('dome'), ailmentResist: shoulder('shell'),
  poise: shoulder('pillar'), poiseDamage: hand('hammer'), weight: shoulder('rock'),
  thorns: shoulder('thorns'), blockValue: shoulder('shield'), wardGain: shoulder('dome'),
  minionDamage: hand('claws'), minionLife: rise('paw'), minionMoveSpeed: trail('paw'),
  critMulti: hand('rapier'), reloadSpeed: hand('quiver'), statusChance: crown('runes'),
  detectionRange: crown('eye'), detectability: trail('cloak'), invisible: trail('shroud'),
  evasion: trail('feather'), phasing: trail('ghost'), moveSpeed: trail('boot'),
  bardingIntercept: shoulder('plate'), caparisonGain: crown('banner'), trampleForce: hand('hammer'),
  syzygyGain: crown('clockworkMetronome'), syzygySwing: crown('clockworkMetronome'), equinoxBurst: crown('eclipse'),
  cultivarGain: rise('flower'), cultivarGrowth: rise('seed'), scionPotency: hand('leaf'), canopyRadius: rise('tree'),
  leydenGain: crown('capacitor'), catchRadius: shoulder('dome'), reboundPotency: hand('capacitor'), spongeMitigation: shoulder('dome'),
  escapementBridge: crown('clockworkMetronome'), verdantGraft: rise('leaf'),
  attackSpeed: hand('blades'), castSpeed: hand('runes'), damage: hand('sword'),
  critChance: hand('dagger'), accuracy: crown('target'), cooldownRecovery: crown('hourglass'),
  lifeRegen: rise('leaf'), lifeRegenPct: rise('leaf'), healPower: rise('cross'),
  lifeLeech: rise('leech'), manaRegen: rise('droplet'), manaCost: crown('orb'),
  addedPhysical: hand('blade'), addedFire: hand('flame'), addedCold: hand('icicle'),
  addedLightning: hand('lightning'), addedChaos: hand('void'),
  wardThreshold: shoulder('dome'), wardPerSec: rise('dome'), manaSpentToWard: shoulder('orb'),
  missingLifeToWardRate: shoulder('blood'), bastionMitigation: shoulder('towerShield'),
  armorAppliesToDot: shoulder('plate'), fermentPower: crown('hourglass'), fermentAoe: crown('hourglass'),
  chordPower: crown('tuningFork'), tidalPendulumPower: trail('wave'),
};
/** On these stats a reduction is the boon. Mixed grants still describe all
 * lines sharing the active gate, including their costs. */
export const LOWER_BUFF_STATS = new Set(['damageTaken','minionDamageTaken','manaCost','wardDecay','detectability']);
const ELEMENT_LOOKS: Record<string, BuffLook> = {
  fire: hand('flame'), cold: hand('icicle'), lightning: hand('lightning'), chaos: hand('void'), physical: hand('sword'),
};
export function modifierBuffLook(mods: readonly Modifier[]): BuffLook {
  for (const mod of mods) {
    if (mod.stat === 'damage') for (const tag of mod.tags ?? []) if (ELEMENT_LOOKS[tag]) return ELEMENT_LOOKS[tag];
    if (MOD_LOOKS[mod.stat]) return MOD_LOOKS[mod.stat];
  }
  return crown('rune');
}

/** A triggered bonus carries its tree emblem into the hotbar. Explicit buff
 * art takes priority, and the modifiers supply the attachment pose. */
export function procBuffLook(procId: string, buff: { id: string; buffLook?: BuffLook; mods: Modifier[] }): BuffLook | undefined {
  const look = buff.buffLook ?? BUFF_LOOKS[buff.id];
  if (look) return look;
  const symbol = PASSIVE_STAT_SYMBOLS['proc_' + procId];
  if (symbol) return { ...modifierBuffLook(buff.mods), subject: symbol.icon };
}
