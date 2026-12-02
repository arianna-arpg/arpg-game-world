import type { LookDef, PartSpec } from '../render/vis/parts';

/** Sovereigns inherit the movement and materials of their ordinary kin.
 * Each addition identifies a form at body scale. Angels have their own anatomy. */
export function ultimateFormLooks(looks: Readonly<Record<string, LookDef>>): Record<string, LookDef> {
  const dress = (base: string, ...parts: PartSpec[]): LookDef => ({
    ...looks[base], parts: [...looks[base].parts, ...parts],
  });
  return {
    ult_charnel_dreadknight: dress('revenant_knight',
      {kind:'antlers', x:.18, scale:1.04, role:'bone'}, {kind:'chains', x:-.25, scale:.68}),
    ult_reborn_wraith: dress('blade_wraith',
      {kind:'veilSashes', x:-.45, scale:1.18, role:'cloth'}, {kind:'halo', x:.32, scale:.55, role:'glow'}),
    ult_twilight_archon: dress('lich',
      {kind:'floatingShards', x:-.52, scale:1.2, role:'glow'}, {kind:'gem', x:.32, scale:.42, role:'glow'}),
    ult_primeval_alpha: dress('dire_wolf',
      {kind:'furRuff', x:-.35, scale:1.25}, {kind:'fangs', x:.65, scale:.83, role:'bone'}),
    ult_mammoth_matriarch: dress('behemoth_tundra',
      {kind:'tusks', x:.55, scale:1.6, role:'bone'}, {kind:'saddlebags', x:-.47, scale:.58}),
    ult_royal_broodqueen: dress('maggot_queen',
      {kind:'bloatSacs', x:-.73, scale:1.12}, {kind:'crown', x:.3, scale:.57, role:'bone'}),
    ult_chitin_queen: dress('molting_behemoth',
      {kind:'scutes', x:-.43, scale:1.23}, {kind:'mandibles', x:.65, scale:1.13, role:'bone'}),
    ult_ironshell_goliath: dress('bombardier_beetle',
      {kind:'armorPlates', x:-.23, scale:1.15, role:'metal'}, {kind:'ramHorns', x:.45, scale:.91}),
    ult_astral_behemoth: dress('behemoth',
      {kind:'floatingShards', x:-.38, scale:1.34, role:'glow'}, {kind:'lavaCracks', scale:.78, role:'glow'}),
    ult_sun_throne_howdah: dress('cinder_howdah',
      {kind:'banner', x:-.75, scale:1.05, role:'cloth'}, {kind:'halo', x:-.2, scale:.7, role:'metal'}),
    ult_stormwing_destrier: dress('caparison_destrier',
      {kind:'featherWings', x:-.44, scale:1.12, role:'metal'}, {kind:'harness', scale:.86}),
    ult_ashen_seraph: {
      parts:[{kind:'featherWings',x:-.35,scale:1.32,role:'cloth'}, {kind:'robe',scale:.88},
        {kind:'hood',scale:.76}, {kind:'censer',x:.48,y:.38,scale:.92}, {kind:'halo',x:.3,scale:.76,role:'metal'}],
    },
    ult_whiteflame_seraph: {
      parts:[{kind:'featherWings',x:-.37,scale:1.26,role:'glow'},
        {kind:'featherWings',x:-.02,rot:.53,scale:.82,role:'bone'}, {kind:'robe',scale:.76},
        {kind:'sword',x:.46,y:.29,scale:1.21,role:'glow'}, {kind:'crown',x:.22,scale:.81,role:'metal'}],
    },
    ult_sanctus_sentinel: dress('sentinel',
      {kind:'votiveWing', x:-.35, scale:1.05, mirror:true, role:'metal'}, {kind:'halo', x:.25, scale:.68, role:'glow'}),
    ult_ossuary_warden: dress('golem_bone_assembled',
      {kind:'quarriedBlock', x:-.22, scale:.72, role:'base'}, {kind:'shield', x:.42, y:-.58, scale:.78, role:'metal'}),
    ult_verdant_hart: dress('caparison_destrier',
      {kind:'antlers', x:.48, scale:1.28, role:'wood'}, {kind:'fronds', x:-.32, scale:.92, params:{n:5}}),
  };
}
