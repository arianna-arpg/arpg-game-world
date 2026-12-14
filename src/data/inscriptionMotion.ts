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
  disoriented:'arcs', addled:'chimes',
};
const triggers:Record<import('../engine/skills').TriggerKind,Cue>={
  crit:['strike','sparks'], meleeHit:['strike','blades'], damageTaken:['gather','blood'],
  channelBeat:['orbit','arcs'], channelFinish:['bloom','arcs'], overchargeStage:['rise','chimes'],
  highRoll:['rise','facets'], guardBeat:['orbit','shields'], block:['return','shields'],
  kill:['rise','souls'], flawless:['split','blades'], statusApply:['bloom','runes'],
};
const flight:Readonly<Record<string,Cue>>={
  projReturn:['return','blades'], projBounce:['return','filings'], pierceCount:['strike','teeth'],
  chainCount:['bind','arcs'], forkCount:['split','blades'], impalePower:['strike','filings'],
  unleashMax:['bloom','runes'], repeatCount:['return','blades'], chargeGain:['gather','facets'],
};
export const BROOD_MARKS:Readonly<Record<string,readonly [BurstMotif,string]>>={
  broodling:['teeth','#f2afa5'], gnatling:['petals','#a6dbb0'],
  cinder_sprite:['flame','#ffa66d'], marrowgrub:['spores','#dfc6ff'],
};
export function eventAccent(d:import('../engine/skills').SupportDef,stat?:string):Cue|undefined {
  if (INSCRIPTION_ACCENTS[d.id]) return INSCRIPTION_ACCENTS[d.id];
  if (stat && flight[stat]) return flight[stat];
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
  return flight[d.mods.find(m=>flight[m.stat])?.stat??''];
}

export const INSCRIPTION_MOTION_STYLE = {
  maxWorldCues:3, size:10, offset:12, rim:'#101820', highlight:'#fff0ce',
} as const;
