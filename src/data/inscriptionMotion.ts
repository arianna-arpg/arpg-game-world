import type { SupportRole } from './supportVisuals';
import type { BurstMotif } from './skillVisuals';

/** A role determines how energy moves. The individual gesture, object
 * and payload come from the same engraving recipe as the fitted socket. */
export type InscriptionMotion = 'rise'|'gather'|'orbit'|'split'|'strike'|'bind'|'bloom'|'return';
type Cue = readonly [InscriptionMotion, BurstMotif];
export const INSCRIPTION_MOTION: Readonly<Record<SupportRole,Cue>> = {
  ammo:['gather','filings'], stack:['rise','stoneChips'], seals:['gather','runes'],
  fuel:['gather','flame'], gauge:['orbit','chimes'], trigger:['strike','sparks'],
  timing:['orbit','chimes'], meta:['return','arcs'], gate:['bind','runes'],
  condition:['bind','facets'], buff:['rise','rays'], gain:['gather','sparks'],
  capacity:['orbit','facets'], target:['bind','teeth'], proc:['strike','sparks'],
  recovery:['rise','shields'], companion:['rise','souls'], field:['bloom','runes'],
  flight:['split','filings'], hit:['strike','blades'], sequence:['return','arcs'],
  wearer:['bind','shields'], resource:['gather','souls'], channel:['orbit','steam'],
  cast:['bloom','rays'], cooldown:['return','chimes'], mod:['rise','facets'],
};

/** Only these Inscription families use the Illustrated Combat Index's
 * raised engraving and world gesture. Rolls inherit the family's treatment.
 * Other confirmed events stay inside their socket, including new content.
 * This does not control the Art, its projectiles or persistent scenery. */
export const INSCRIPTION_COMBAT_CUES: ReadonlySet<string> = new Set([
  'acrid_draught','addling','ancestral_call','answered_dodge','aureate_writ','barbed_snare',
  'birefringent_cut','bleed_chance','bloodletters_rhythm','boomerang','brutal_strikes',
  'calcifying','candied_scent','cascade','cast_on_bleed','cast_on_block','cast_on_crit',
  'cast_on_damage_taken','cast_on_flawless','cast_on_high_roll','cast_on_ignition','cast_on_kill',
  'cast_on_overcharge','cast_on_poison','cast_while_channeling','cast_while_guarding','chaser',
  'chill_chance','closing_instinct','collimated_beam','concussive_reflex','corpsefire',
  'counterweight','counterwound_ribbon','creeping_doom','crescendo','crushing_hold',
  'crushing_impact','culmination','curtain_call','desperate_measures','echoing_might',
  'entropic_bloom','envenomed_tips','epiphyte_spores','exposure','flowbreaker','forking',
  'freeze_chance','fresh_ranks','fulminate','grasping_tendrils','gutterglow','hallowed_flames',
  'ignite_chance','ironshod_trample','jinxing_touch','kindled_wake','lambent_harvest',
  'lead_pendulum','lightbrand','loose_thread','maddering','metronome','multistrike','noonglass',
  'overcharged_filament','overload','overpressure_load','overture_of_ruin','pallid_touch',
  'parasitic_pact','perfect_timing','phantasmal_echo','piercing','poison_chance',
  'prolonged_totality','provocation','putrefaction','resounding_echo','returning','rising_chorus',
  'sainted_ash','sanctal_cautery','serrated_edge','shared_draught','shattering_reflex',
  'shock_chance','sickening','skewering_blows','smothering_spores','sovereign_presence',
  'spell_echo','stalwart_rhythm','startling_reek','stored_verdict','stun_chance',
  'summon_phantasm','sunbaked_edge','tectonic_echoes','teeming_vein','tormentors_glee',
  'transient_inferno','tripwire','twinned_zenith','unblinking','unleash','unnerving','updraft',
  'vaporize','vesper_pendulum','voidrend','volcanic_heart','voltaic_arc_gap','voltaic_reflex',
  'vortex_guard_rim','wide_meridian','withering_agony','wound_worrier',
]);

/** Shape changes shared between unrelated hosts travel with their Inscription. */
export const INSCRIPTION_ACCENTS: Readonly<Partial<Record<string,Cue>>> = {
  polished_quicksilver:['return','facets'], birefringent_cut:['split','facets'],
  observatory_array:['bind','rays'], collimated_beam:['strike','rays'],
  catoptric_volley:['return','filings'], solar_aperture:['bloom','flame'], glint_transom:['strike','sparks'],
  double_indictment:['split','runes'], process_wire:['bind','sparks'], codicil_array:['gather','runes'],
  severance_toll:['bloom','flame'], letters_patent:['return','runes'], bailiffs_hand:['bind','souls'],
  summary_judgment:['strike','runes'], fevered_clause:['orbit','flame'], concurrent_warrants:['split','chimes'],
  twin_strings:['return','rigging'], gilded_crux:['bind','rigging'], razor_catenary:['strike','teeth'],
  long_skein:['return','rigging'], ventriloquist_rig:['rise','rigging'], quicksilver_joints:['orbit','rigging'],
  lodestar_coil:['orbit','filings'], coercive_flux:['gather','filings'], voltaic_arc_gap:['strike','sparks'],
  wide_meridian:['split','filings'], counterwound_ribbon:['orbit','arcs'], bipolar_imprint:['bind','filings'],
  twin_terrellas:['split','sparks'], scale_peytral:['bind','shields'], spurred_cantle:['strike','tracks'],
  gilded_stirrups:['rise','shields'], ironshod_trample:['bloom','teeth'], outrider_reins:['rise','tracks'],
  howdah_pulpit:['split','shields'], lead_pendulum:['orbit','rays'], verge_escapement:['return','crescent'],
  diamond_ring_corona:['bloom','rays'], prolonged_totality:['bind','crescent'], vesper_pendulum:['orbit','crescent'],
  bimetallic_coil:['gather','sparks'], forcing_bell:['rise','petals'], scion_wax:['bind','petals'],
  runner_rhizome:['return','petals'], thorned_bark:['bloom','petals'], epiphyte_spores:['rise','spores'],
  alchemical_mulch:['gather','spores'], dehiscent_husk:['bloom','spores'], taproot_prowler:['strike','cracks'],
  vacuum_aperture:['gather','arcs'], overcharged_filament:['return','sparks'], auxiliary_jar_rack:['rise','sparks'],
  dielectric_lining:['bind','sparks'], vortex_guard_rim:['orbit','shields'], galvanic_refirer:['strike','blades'],
  orbital_fault:['orbit','cracks'], widening_fault:['bloom','cracks'], serpentine_fault:['return','cracks'],
  overgrowth:['rise','petals'], ebbing_ground:['gather','arcs'], blooming_ground:['bloom','arcs'],
  tidal_ground:['orbit','arcs'], carried_edge:['orbit','teeth'], buried_charge:['bloom','stoneChips'],
  parting_gift:['bloom','flame'], parting_judgement:['strike','runes'], answering_wall:['strike','shields'],
  detonating_passage:['bloom','flame'], scorched_wake:['return','flame'], sloughing_wake:['return','spores'],
  slipstream:['rise','tracks'], building_rhythm:['rise','chimes'], gathered_casting:['gather','rays'],
  perfect_draw:['bind','blades'], wandering_mark:['bind','rays'], overcharge:['rise','sparks'],
  meridian_sight:['bind','rays'],
  perfect_timing:['return','blades'], counterweight:['return','shields'], stalwart_rhythm:['orbit','chimes'],
  crushing_impact:['strike','cracks'], parasitic_pact:['gather','blood'], overload:['strike','arcs'],
  summon_phantasm:['rise','souls'], sainted_ash:['bloom','rays'], gutterglow:['rise','flame'],
  brutal_strikes:['strike','stoneChips'], corpsefire:['bloom','flame'], vaporize:['bloom','steam'],
  desperate_measures:['gather','facets'],
};
/** Resolve common mechanics from their real event or effect. A named
 * accent still wins when a particular socket has a stronger identity. */
const statusMaterials:Readonly<Record<string,BurstMotif>>={
  bleed:'blood', hemorrhage:'blood', poison:'spores', decay:'spores', queasy:'spores', spore_pollinated:'spores',
  burn:'flame', scorch:'flame', sunscorched:'flame', sear:'flame', chill:'ice', frozen:'ice',
  petrifying:'stoneChips', stun:'cracks', reeling:'cracks', shock:'sparks', bolted:'filings',
  ensnared:'rigging', rooted:'teeth', unravelling:'arcs', jinxed:'runes', doom:'runes',
  torment:'souls', wither_agony:'souls', winded:'steam', taunted:'shields', vulnerable:'blades',
  harrowing:'teeth', voided:'crescent', faintness:'chimes', beheld:'rays', exposed:'facets',
  disoriented:'arcs', addled:'chimes', blind:'crescent', aggravated:'blood', venom_coat:'spores',
  hallowed_flame:'flame', aureate_judgment:'runes', scent_drawn:'petals', off_balance:'cracks',
  pin_wing:'tracks', uprooted_rot:'spores', scouring_grit_debuff:'stoneChips', hastened_unwinding:'chimes',
};
const triggers:Record<import('../engine/skills').TriggerKind,Cue>={
  crit:['strike','sparks'], meleeHit:['strike','blades'], damageTaken:['gather','blood'],
  channelBeat:['orbit','arcs'], channelFinish:['bloom','arcs'], overchargeStage:['rise','chimes'],
  highRoll:['rise','facets'], guardBeat:['orbit','shields'], block:['return','shields'],
  kill:['rise','souls'], flawless:['split','blades'], statusApply:['bloom','runes'],
};
const byEffect:Readonly<Record<string,Cue>>={
  projPulse:['bloom','facets'], projAccel:['strike','rays'], homingPower:['gather','teeth'],
  erraticPower:['split','sparks'], guidePower:['bind','rigging'], spiralPower:['orbit','filings'],
  orbitPower:['orbit','facets'], spinPower:['orbit','blades'], weavePower:['return','arcs'],
  projectileCount:['split','teeth'], projectileSize:['rise','facets'], projNova:['bloom','rays'],
  fireSalvo:['strike','filings'], fireVolley:['split','rays'], volleySpacing:['split','filings'],
  spreadAngle:['bind','teeth'], projRecurve:['return','crescent'], projShrapnel:['bloom','teeth'],
  returnShrapnel:['return','teeth'], suffusion:['gather','arcs'],
  guardStrength:['bind','shields'], bashInvert:['return','shields'], bashPower:['strike','shields'],
  skillCharges:['gather','filings'], finalRoundDamage:['strike','flame'], channelThorns:['strike','teeth'],
  channelStorm:['strike','arcs'], channelBurst:['bloom','flame'], channelRamp:['rise','rays'],
  channelSpool:['orbit','runes'], channelHitSpool:['orbit','teeth'], sparkWindow:['strike','sparks'],
  splashRadius:['bloom','cracks'], meleeReverb:['return','blades'], moveExplode:['bloom','flame'],
  cloudTrail:['rise','steam'], moveTrail:['return','flame'], departSplash:['split','arcs'],
  remnantChance:['rise','facets'], costToLife:['gather','blood'], summonImpact:['bloom','stoneChips'],
  summonCount:['split','souls'], minionLife:['rise','blood'], minionDamage:['rise','teeth'],
  minionHaste:['strike','tracks'], minionRegen:['gather','petals'], minionRegenPct:['gather','petals'],
  fissureCount:['split','cracks'], fissureBranches:['split','stoneChips'], aoeShape:['bind','facets'],
  aoeSpin:['orbit','runes'], aoeScatter:['bloom','stoneChips'], pulseCount:['bloom','arcs'],
  stormCount:['split','arcs'], stormImmediate:['strike','sparks'],
  conduit_guard:['gather','shields'], conduit_es:['gather','facets'], conduit_mana:['gather','runes'],
  conduit_poise:['gather','stoneChips'], conduit_ward:['gather','sparks'],
  projReturn:['return','blades'], projBounce:['return','filings'], pierceCount:['strike','teeth'],
  chainCount:['bind','arcs'], forkCount:['split','blades'], impalePower:['strike','filings'],
  unleashMax:['bloom','runes'], repeatCount:['return','blades'], chargeGain:['gather','facets'],
  envenomedBankDps:['strike','spores'], hemorrhageOnBleed:['strike','blood'],
  hallowedFlameDps:['strike','flame'], hallowedConsumeBurst:['bloom','flame'],
  sunbakedPaneDamage:['strike','facets'], bloodletterFuryOnBleedHit:['gather','blood'],
  bloodletterBleedPerFury:['strike','blood'], autoLungeIcd:['strike','tracks'],
  aureateWritDamage:['bind','runes'], overpressureSelfDmg:['strike','flame'],
  crushingHoldBleed:['strike','blood'], projLinkTether:['bind','arcs'],
  emberFanDamage:['bloom','flame'], crosswindLaser:['split','rays'],
  crystalCisternDmg:['bloom','ice'], finalBloomChance:['bloom','flame'],
  grimSentenceDmg:['strike','runes'], minionRecoupPct:['rise','blood'],
  remnantConduitDmg:['bloom','sparks'], projRicochetCount:['return','filings'],
  waxyShellShrapnel:['bloom','stoneChips'], offBalanceWeightSap:['strike','cracks'],
  minionCohortEqualize:['gather','blood'], violentGenesisFlat:['bloom','stoneChips'],
  summonImpactFlat:['bloom','stoneChips'],
};
export const BROOD_MARKS:Readonly<Record<string,readonly [BurstMotif,string]>>={
  broodling:['teeth','#f2afa5'], gnatling:['petals','#a6dbb0'],
  cinder_sprite:['flame','#ffa66d'], marrowgrub:['spores','#dfc6ff'],
};
export function eventAccent(d:import('../engine/skills').SupportDef,stat?:string):Cue|undefined {
  if (INSCRIPTION_ACCENTS[d.id]) return INSCRIPTION_ACCENTS[d.id];
  if (stat && byEffect[stat]) return byEffect[stat];
  const spec=d.trigger;
  if (spec) {
    const id=typeof spec.status==='string'?spec.status:spec.status?.[0];
    return id && statusMaterials[id]?['bloom',statusMaterials[id]]:triggers[spec.on];
  }
  const applied=stat??d.mods.find(m=>m.stat.startsWith('apply_')||m.stat.startsWith('minionApply_'))?.stat;
  if(applied) {
    const material=statusMaterials[applied.replace(/^(apply|applyWet|minionApply)_/,'')];
    if(material) return ['strike',material];
  }
  return byEffect[d.mods.find(m=>byEffect[m.stat])?.stat??''];
}

export const INSCRIPTION_MOTION_STYLE = {
  maxWorldCues:3, size:10, offset:12, rim:'#101820', highlight:'#fff0ce',
} as const;
