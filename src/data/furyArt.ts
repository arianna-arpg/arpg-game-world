/** A single fury beat, assembled from a moving silhouette and a material.
 * Pick by definition id, independent of translated names, skins and rarity. */
export const FURY_FORMS = ['crown','tendril','bone','sinew','plate','fin','rib','shard','fist','blade','cap','tusk','briar','banner','wing','jaw','flame','bolt','prism','branch','stone','claw','chain','crook','hoof','wicker','horn','shell','linen','coil','feather','kiln','pincer','curl'] as const;
export const FURY_MATERIALS = ['sand','eyes','ghost','foam','shale','snow','spore','coin','cinder','moss','leaf','blood','rift','rune','star','lava','acid','moon','seed','ash','scale','bolt','venom','flies','mud','steam'] as const;
export type FuryForm = typeof FURY_FORMS[number];
export type FuryMaterial = typeof FURY_MATERIALS[number];
export interface FuryProfile { form:FuryForm; material:FuryMaterial; light:string }
const shape=(form:FuryForm,material:FuryMaterial,light:string):FuryProfile=>({form,material,light});
export const FURY_PROFILES = {
  fallback: shape('claw','cinder','#ff8d51'),
  tomb_regent: shape('crown','sand','#f3c863'),
  conclave_eldritch_horror: shape('tendril','eyes','#ef5783'),
  amalgam_bonelord: shape('bone','ghost','#b8ebcd'),
  amalgam_horror: shape('sinew','eyes','#abed99'),
  depthkin_brute: shape('plate','foam','#8aa9ec'),
  deep_leviathan: shape('fin','foam','#4ae8ed'),
  bone_colossus: shape('rib','shale','#f4e3b2'),
  tundra_behemoth: shape('shard','snow','#bdefff'),
  plague_bloat: shape('sinew','spore','#b3cd35'),
  bandit_bruiser: shape('fist','coin','#e9b264'),
  pit_champion: shape('blade','cinder','#ff7e39'),
  fungal_brute: shape('cap','spore','#b7e665'),
  troll_mauler: shape('tusk','moss','#96d86d'),
  siege_hulk: shape('plate','cinder','#ffa44b'),
  pit_mauler: shape('fist','cinder','#ffa473'),
  briar_beast: shape('briar','leaf','#a1d747'),
  wilds_behemoth: shape('tusk','shale','#f7b56c'),
  borough_warden: shape('banner','coin','#e8ae50'),
  balor_warlord: shape('wing','cinder','#ff5426'),
  bloodgorger: shape('jaw','blood','#fe3355'),
  pyre_titan: shape('flame','shale','#ffa13e'),
  breach_lord: shape('jaw','rift','#cb65ff'),
  vessel_ashkarra: shape('flame','blood','#ff619d'),
  vessel_thulvane: shape('bolt','rune','#8edbff'),
  vessel_nulgrave: shape('tendril','rift','#f587f6'),
  crusade_marshal: shape('banner','star','#ffe278'),
  abyssal_horror: shape('fin','eyes','#bd7dff'),
  abyssal_tyrant: shape('crown','eyes','#e98cff'),
  leyline_sovereign: shape('prism','rune','#76eaff'),
  hellion_tyrant: shape('blade','lava','#ff6e3d'),
  bolete_brute: shape('cap','moss','#ffc45b'),
  elder_treant: shape('branch','leaf','#98da57'),
  beastkin_gorer: shape('tusk','blood','#fedca2'),
  boulderback: shape('stone','shale','#cab69f'),
  flesh_amalgam: shape('sinew','blood','#f38776'),
  pyloric_warden: shape('jaw','acid','#f5ac72'),
  barrow_wight: shape('blade','ghost','#8be0db'),
  werewolf: shape('claw','moon','#dfccab'),
  pallbearer: shape('chain','ghost','#d4c6f6'),
  hollow_shepherd: shape('crook','ghost','#78ffc5'),
  dusk_rider: shape('hoof','moon','#b7a6f3'),
  harvest_effigy: shape('wicker','seed','#eca238'),
  village_warden: shape('fist','star','#f2ce71'),
  the_ashmother: shape('flame','ash','#ffad68'),
  scaffold_colossus: shape('chain','shale','#dbc184'),
  frost_giant: shape('fist','snow','#a4e9ff'),
  winter_king: shape('crown','snow','#cbf9ff'),
  petrified_warden: shape('branch','shale','#e0c687'),
  scree_shambler: shape('stone','ash','#a7a09f'),
  sarsen_ram: shape('horn','shale','#f1c99f'),
  molting_behemoth: shape('shell','scale','#f4c78f'),
  twinmaw_ettin: shape('jaw','eyes','#e6b977'),
  goblin_colossus: shape('banner','bolt','#e5fc67'),
  sarcophagus_warden: shape('linen','sand','#f4d9a5'),
  canopic_ape: shape('fist','sand','#f9cd6f'),
  sand_regent: shape('crown','rune','#ffe26b'),
  constrictor_knight: shape('coil','venom','#88e394'),
  marshal_vormaul: shape('chain','rune','#cdd2fb'),
  marshal_morgrath: shape('blade','blood','#da6884'),
  lord_surtash: shape('crown','lava','#ffa341'),
  lord_vormaul: shape('chain','cinder','#b7c7ea'),
  lord_morgrath: shape('jaw','flies','#ff6174'),
  troll_bridgewarden: shape('plate','moss','#a0d582'),
  mireback_tusker: shape('tusk','mud','#e7bc87'),
  gnoll_ravener: shape('claw','blood','#f4b854'),
  barrow_colossus: shape('rib','ghost','#8ddcd1'),
  beastkin_warbringer: shape('horn','cinder','#f7c261'),
  wolverine: shape('claw','shale','#fdd890'),
  yeti: shape('claw','snow','#def5ff'),
  yeti_alpha: shape('horn','snow','#8fe6ff'),
  hill_giant: shape('fist','shale','#c99d79'),
  vault_sphinx: shape('feather','sand','#f7dc7e'),
  maze_bull: shape('horn','rune','#e7af6c'),
  emberwyrm: shape('fin','lava','#fa8c43'),
  roost_dragon: shape('wing','lava','#ff9945'),
  trench_leviathan: shape('fin','bolt','#57cbdc'),
  urnfather: shape('kiln','lava','#ffa866'),
  great_aurochs: shape('horn','mud','#edd6a7'),
  rimeclad_elder: shape('plate','snow','#91e5ff'),
  hollow_huntsman: shape('branch','moon','#d3c2ff'),
  drumclaw_patriarch: shape('pincer','foam','#ff9855'),
  chainwright: shape('chain','bolt','#fbbe77'),
  prismbrock_matriarch: shape('prism','star','#cda9fc'),
  replete_foldmother: shape('curl','seed','#f5cd80'),
  vent_matron: shape('kiln','steam','#fb8254'),
  hunt_chimera: shape('wing','venom','#fcaf4d'),
  hunt_draugr: shape('chain','snow','#8cd7db'),
  ult_ossuary_leviathan: shape('rib','rift','#e4ade9'),
  grave_colossus: shape('crown','ghost','#c2acd7'),
  herd_colossus: shape('branch','sand','#f5b168'),
  pyre_colossus: shape('flame','cinder','#fc883f'),
  carven_colossus: shape('wicker','cinder','#feab48'),
  chitin_colossus: shape('shell','acid','#d2ed5c'),
  gnoll_colossus: shape('jaw','moon','#ffcc78'),
  odyssey_demon: shape('kiln','cinder','#ff7253'),
};
export type FuryId = keyof typeof FURY_PROFILES;
export function furyOf(id?:string):FuryId {
  return id && Object.prototype.hasOwnProperty.call(FURY_PROFILES,id)?id as FuryId:'fallback';
}

export const CALL_TIME = {
  muster:1.48, answer:1.28, orchard:1.36, roots:1.36, brood:1.62, mirage:1.32,
} as const;
export type EnemySignal = 'fury'|keyof typeof CALL_TIME;
export const CALL_VARIANTS:Record<string,Partial<Record<EnemySignal,EnemySignal>>> = {
  odyssey_carven:{orchard:'roots'},
};
export type CallBeat = keyof typeof CALL_TIME | 'hatch' | 'gourd' | 'splat';
export type FuryArt = {kind:'fury';profile:FuryProfile;bodyLayer:true}
  | {kind:'warCall';beat:CallBeat;witnessGap?:0;raised:true};
export const FURY_MOMENTS={} as Record<`fury_${FuryId}`|`call_${CallBeat}`,FuryArt>;
for(const id of Object.keys(FURY_PROFILES) as FuryId[])
  FURY_MOMENTS[`fury_${id}`]={kind:'fury',profile:FURY_PROFILES[id],bodyLayer:true};
for(const beat of Object.keys(CALL_TIME) as (keyof typeof CALL_TIME)[])
  FURY_MOMENTS[`call_${beat}`]={kind:'warCall',beat,witnessGap:0,raised:true};
for(const beat of ['hatch','gourd','splat'] as const)
  FURY_MOMENTS[`call_${beat}`]={kind:'warCall',beat,raised:true};
