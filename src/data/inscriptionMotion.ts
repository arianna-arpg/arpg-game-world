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
};
export const INSCRIPTION_MOTION_STYLE = {
  maxWorldCues:3, size:10, offset:12, rim:'#101820', highlight:'#fff0ce',
} as const;
