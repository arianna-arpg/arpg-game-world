import { IMPALE_EDGE_MOTIF } from './impaleCues';

/** Independent ailment layers, restrained together without dropping a family.
 * Presentation thresholds only; actual low-life signaling remains separate. */
export const AFFLICTION_CUE_CFG = {
  horizon: 2, forecastSteps: 8,
  pressureStart: 0.04, pressureFull: 0.65,
  /** Sum of overlapping layer opacities. Quiet presence is reserved before stronger
   * layers share the remaining room; there is no strongest-N cutoff. */
  opacityBudget: 0.95,
  sideBand: 0.10,
  /** Set for comparisons against the original fixed placement. */
  fixedSeats: false,
  /** Replay the earlier family-only art in comparisons. */
  familyDetails: true,
  /** Pair control overlays with side art and ease the pall and blind washes. */
  specialDetails: true,
  /** Vertical bounds, thresholds for removing repetitions and mirrors,
   * material height in brush radii, and cross-fade seconds. */
  layout: { top:.158, bottom:.884, repeatLimit:3, mirrorLimit:5, inkLimit:6, extent:2.42, travel:.16 },
  armedUrgencyFloor: 0.7,
};

export type AfflictionOverlayMode = 'gentle' | 'still' | 'off';
export type AfflictionGesture = 'drip' | 'ember' | 'vignette' | 'clasp' | 'notch' | 'spike' | 'arc' | 'material';
export interface AfflictionMotif {
  gesture: AfflictionGesture;
  material?: RimMaterial;
  alphaFloor: number; alphaCeil: number;
  /** Lateral reach in short-side units; for vignettes, clear-center radius. */
  reachQuiet: number; reachUrgent: number;
  /** Fixed work per side, independent of stack count. */
  count: number;
  period: number;
  /** Paint broad haze underneath localized material effects. */
  order: number;
  /** Spike material: half-width / length, angle scatter, gentle depth motion,
   * and root inset / reach. Counts stay fixed on all four edges. */
  spikeWidth?: number; spikeLean?: number; spikeBreath?: number; spikeInset?: number;
}
// Authored positions are preferred heights. Terrain contact lives lower down,
// outside the main read and with a short reach even at high pressure.
export const RIM_MATERIALS = {
  scouring_grit_debuff: { form:'abrasion', seats:[0.285,0.550], period:1.36, depth:0.053 },
  uprooted_rot: { form:'rootRot', seats:[0.415,0.620], period:2.6, depth:0.061 },
  pin_wing: { form:'pinion', seats:[0.355,0.690], period:2.3, depth:0.059 },
  aggravated: { form:'rend', seats:[0.295,0.550], period:1.45, depth:0.06 },
  venom_coat: { form:'venomFilm', seats:[0.425,0.620], period:2.9, depth:0.058 },
  off_balance: { form:'tiltingScales', seats:[0.365,0.690], period:1.8, depth:0.055 },
  hallowed_flame: { form:'censer', seats:[0.305,0.550], period:1.8, depth:0.06 },
  aureate_judgment: { form:'verdict', seats:[0.435,0.620], period:1.41, depth:0.065 },
  scent_drawn: { form:'nectar', seats:[0.375,0.690], period:2.7, depth:0.058 },
  hastened_unwinding: { form:'fastDial', seats:[0.315,0.550], period:1.63, depth:0.06 },
  winded_airborne: { form:'updraft', seats:[0.445,0.620], period:0.64, depth:0.061 },
  barb_caught: { form:'fishhook', seats:[0.385,0.690], period:1.55, depth:0.055 },
  soul_frost:  { form:'crystal',  seats:[.26,.53,.73], period:3.2, depth:.055 },
  soul_shock:  { form:'relay',    seats:[.36,.635],    period:1.9, depth:.052 },
  soul_venom:  { form:'fang',     seats:[.24,.54],     period:2.2, depth:.052 },
  stonelashed: { form:'scree',    seats:[.54,.76],     period:1.35,depth:.047 },
  hemorrhage:  { form:'incision', seats:[.38,.49,.745], period:2.3, depth:.054 },
  wither_agony:{ form:'thorn',    seats:[.27,.43,.65], period:3.5, depth:.060 },
  unravelling: { form:'braid',    seats:[.29,.61],     period:2.8, depth:.065 },
  torment:     { form:'hook',     seats:[.27,.605],   period:3.1, depth:.058 },
  contagion:   { form:'spores',   seats:[.39,.69],     period:2.4, depth:.053 },
  bog_rot:     { form:'peat',     seats:[.64,.79],     period:3.9, depth:.048 },
  brine_burn:  { form:'salt',     seats:[.49,.717],    period:2.7, depth:.041 },
  time_rot:    { form:'sand',     seats:[.45,.75],     period:3.6, depth:.055 },
  unhorsed:           { form:'stirrup',     seats:[0.31,0.655], period:3.3, depth:0.061 },
  wilted:             { form:'leaves',      seats:[0.37,0.725], period:3.9, depth:0.06 },
  entranced:          { form:'pendulum',    seats:[0.294,0.6], period:2.55, depth:0.062 },
  stasis:             { form:'clock',       seats:[0.355,0.655], period:2.4, depth:0.06 },
  silence:            { form:'stitch',      seats:[.25,.58], period:2.4, depth:0.061 },
  disarm:             { form:'sword',       seats:[.47,.80], period:2.75, depth:0.065 },
  rooted:             { form:'roots',       seats:[.36,.69], period:3.1, depth:0.064 },
  bolted:             { form:'hooves',      seats:[0.327,0.695], period:1.6, depth:0.059 },
  transfixed:         { form:'lantern',     seats:[0.448,0.754], period:2.5, depth:0.061 },
  seized:             { form:'grip',        seats:[0.325,0.674], period:3.1, depth:0.065 },
  swallowed:          { form:'throat',      seats:[0.39,0.72], period:3.3, depth:0.065 },
  sunscorched:        { form:'sun',         seats:[0.29,0.61], period:3.6, depth:0.066 },
  beheld:             { form:'iris',        seats:[0.446,0.76], period:3.9, depth:0.066 },
  maddened:           { form:'masks',       seats:[0.298,0.598], period:1.95, depth:0.062 },
  glassbound:         { form:'prison',      seats:[0.355,0.686], period:3.8, depth:0.061 },
  living_bomb:        { form:'coal',        seats:[0.29,0.6], period:1.6, depth:0.06 },
  fulgur_brand:       { form:'web',         seats:[0.449,0.756], period:1.4, depth:0.065 },
  doombrand:          { form:'brand',       seats:[0.37,0.685], period:2.55, depth:0.061 },
  powder_charge:      { form:'keg',         seats:[0.45,0.75], period:2.85, depth:0.06 },
  armor_shred:        { form:'scales',      seats:[0.296,0.604], period:3.45, depth:0.061 },
  frailty:            { form:'ribs',        seats:[0.372,0.686], period:3.4, depth:0.059 },
  crit_vulnerability: { form:'heart',       seats:[0.446,0.75], period:2.8, depth:0.066 },
  // Movement and footing. Shallows, breakers and cold currents can coexist.
  heatstroke:         { form:'mirage',      seats:[0.285,0.57], period:2.7, depth:0.065 },
  winded_gasp:        { form:'bellows',     seats:[0.34,0.675], period:2.1, depth:0.063 },
  guttered:           { form:'wick',        seats:[0.375,0.705], period:2.4, depth:0.06 },
  sap_starved:        { form:'sap',         seats:[0.33,0.655], period:3.1, depth:0.06 },
  sporemired:         { form:'gills',       seats:[0.6,0.765], period:3.6, depth:0.057 },
  sundered:           { form:'guard',       seats:[0.443,0.737], period:3.4, depth:0.064 },
  brittle:            { form:'wax',         seats:[0.285,0.595], period:3.7, depth:0.06 },
  melting:            { form:'taper',       seats:[0.35,0.695], period:1.95, depth:0.057 },
  unmade:             { form:'echo',        seats:[0.289,0.602], period:2.7, depth:0.063 },
  winded:             { form:'breath',      seats:[0.292,0.595], period:1.55, depth:0.056 },
  infected_miasma:    { form:'vents',       seats:[0.312,0.676], period:3.75, depth:0.061 },
  infected_adrenal:   { form:'artery',      seats:[0.277,0.44], period:1.38, depth:0.057 },
  infected_mutant:    { form:'bud',         seats:[0.32,0.666], period:3.3, depth:0.065 },
  sodden:             { form:'reeds',       seats:[0.545,0.74], period:3.3, depth:0.062 },
  wading:             { form:'ford',        seats:[0.753], period:2.45, depth:0.062 },
  soulchill:          { form:'ferryman',    seats:[0.308,0.468], period:3.25, depth:0.057 },
  swimming:           { form:'breaker',     seats:[0.61], period:2.8, depth:0.067 },
  bogged:             { form:'mireGas',     seats:[0.494], period:2.95, depth:0.065 },
  lamprey_flop:       { form:'lamprey',     seats:[0.321,0.646], period:1.4, depth:0.063 },
  seabed:             { form:'shell',       seats:[0.665], period:3.25, depth:0.065 },
  ensnared:           { form:'coil',        seats:[0.307,0.62], period:2.35, depth:0.066 },
  caulmired:          { form:'caul',        seats:[0.565,0.756], period:4.2, depth:0.054 },
  blightmired:        { form:'briar',       seats:[0.45,0.77], period:3.92, depth:0.055 },
  boreal_pole:        { form:'pole',        seats:[0.447,0.751], period:2.9, depth:0.064 },
  hoof_trampled:      { form:'tread',       seats:[0.449,0.751], period:2.6, depth:0.065 },
  rattled_bones:      { form:'boneFan', seats:[0.29,0.595], period:3.12, depth:0.066 },
  vulnerable:         { form:'tornLacing', seats:[0.445,0.75], period:2.6, depth:0.062 },
  harried:            { form:'gnats', seats:[0.445,0.75], period:1.81, depth:0.066 },
  austral_pole:       { form:'lodestone', seats:[0.445,0.75], period:2.85, depth:0.064 },
  penumbra_marked:    { form:'eclipse', seats:[0.29,0.595], period:3.25, depth:0.065 },
  spore_pollinated:   { form:'pollen', seats:[0.29,0.595], period:2.48, depth:0.063 },
  aegis_sheared:      { form:'voltaic', seats:[0.445,0.75], period:2.13, depth:0.063 },
  temporal_drag:      { form:'escapement', seats:[0.31,0.63], period:4.8, depth:.065 },
  indecision:         { form:'falter', seats:[0.46,0.74], period:2.58, depth:.065 },
  slippery:           { form:'skid', seats:[0.735], period:2.5, depth:.065 },
  reeling:            { form:'lostInsight', seats:[0.31,0.59], period:2.25, depth:.065 },
  voided:             { form:'shieldRift', seats:[0.45,0.737], period:2.6, depth:.065 },
  sear:               { form:'cautery', seats:[0.29,0.62], period:3.12, depth:.065 },
  fogveiled:          { form:'fogBank', seats:[0.315,0.61], period:5.8, depth:.065 },
  canopied:           { form:'leafyBower', seats:[0.258,0.52], period:4.23, depth:.065 },
  waxlight:           { form:'candlestick', seats:[0.45,0.75], period:2.8, depth:.065 },
  bewilder:           { form:'missedShot', seats:[0.33,0.67], period:2.97, depth:.065 },
  smothered:          { form:'blindfold', seats:[0.296,0.59], period:3.8, depth:.065 },
  gloomveiled:        { form:'nightCurtain', seats:[0.456,0.74], period:4.3, depth:.065 },
  death_warrant:      { form:'warrant', seats:[0.285,0.59], period:3.45, depth:.065 },
  ignite_attractor:   { form:'kindleHeart', seats:[0.322,0.61], period:2.76, depth:.065 },
  taunted:            { form:'warHorn', seats:[0.447,0.75], period:2.57, depth:.065 },
  prey_marked:        { form:'scent', seats:[0.318,0.618], period:3.18, depth:.065 },
  exposed:            { form:'weakSeam', seats:[0.46,0.755], period:2.74, depth:.065 },
  blooming:           { form:'graveFlower', seats:[0.284,0.576], period:3.25, depth:.065 },
  crestborne:         { form:'crestRider', seats:[0.438,0.62], period:3.12, depth:.065 },
  soaked:             { form:'wetHem', seats:[0.759], period:2.88, depth:.065 },
  cultivar_seeded:    { form:'seedHitch', seats:[0.45,0.744], period:3.45, depth:.065 },
  mistfed:            { form:'mistBreath', seats:[0.295,0.588], period:3.6, depth:.065 },
  weaken:             { form:'yieldingBlade', seats:[0.444,0.748], period:3.4, depth:.065 },
  jinxed:             { form:'loadedDie', seats:[0.29,0.577], period:3.5, depth:.065 },
  despair:            { form:'lostWards', seats:[0.442,0.735], period:3.41, depth:.065 },
  agony:              { form:'rack', seats:[0.298,0.592], period:3.13, depth:.065 },
  queasy:             { form:'gutKnot', seats:[0.282,0.605], period:2.5, depth:.065 },
  retching:           { form:'heave', seats:[0.282,0.605], period:2.4, depth:.065 },
  decay:              { form:'wilt', seats:[0.444,0.74], period:3.5, depth:.065 },
  seen:               { form:'gazeLock', seats:[0.446,0.76], period:3.26, depth:.066 },
  disoriented:        { form:'compass', seats:[0.315,0.615], period:3.7, depth:.065 },
  addled:             { form:'misdeal', seats:[0.293,0.56], period:3.64, depth:.065 },
} as const;
/** A source may share ambient motion and damage pressure with its family
 * while keeping a distinct, independently timed side attachment. A motif
 * override opts out of that attachment. Only local screen art changes. */
export const FAMILY_RIMS = {
  burn:               { family:'fire', form:'kindling', seats:[0.316,0.65], period:2.84, color:'#ff7a2a' },
  soul_burn:          { family:'fire', form:'soulFlame', seats:[0.266,0.554], period:3.24, color:'#ffac60' },
  flamewreathed:      { family:'fire', form:'wildFront', seats:[0.733], period:2.37, color:'#ff9e36' },
  starfire:           { family:'fire', form:'cometTrail', seats:[0.284,0.587], period:2.68, color:'#ffdf9b' },
  scorch:             { family:'fire', form:'charScale', seats:[0.466,0.778], period:3.19, color:'#ff8234' },
  sulphur_sting:      { family:'fire', form:'sulphur', seats:[0.411,0.69], period:3.56, color:'#e0dd42' },
  scalded:            { family:'fire', form:'boilingWave', seats:[0.342,0.634], period:2.91, color:'#9fe4ea' },
  impaled:            { family:'impale', form:'lance', seats:[0.405,0.693], period:3.32, color:'#b8c5d2' },
  impaled_physical:   { family:'impale', form:'barbed', seats:[0.452,0.747], period:3.57, color:'#d2d9e1' },
  impaled_fire:       { family:'impale', form:'forge', seats:[0.438,0.741], period:2.7, color:'#ff8441' },
  impaled_cold:       { family:'impale', form:'rime', seats:[0.31,0.616], period:3.53, color:'#7fdcff' },
  impaled_lightning:  { family:'impale', form:'forkbolt', seats:[0.284,0.597], period:2.17, color:'#ffde59' },
  impaled_chaos:      { family:'impale', form:'thornhead', seats:[0.375,0.67], period:2.93, color:'#be7bea' },
  poison:             { family:'toxin', form:'venomFlask', seats:[0.326,0.617], period:3.1, color:'#9ed84a' },
  bleed:              { family:'wound', form:'lacerations', seats:[0.461,0.759], period:2.7, color:'#ed4545' },
  shock:              { family:'static', form:'electrode', seats:[0.375,0.664], period:2.08, color:'#ffe14a' },
  doom:               { family:'doom', form:'deathMask', seats:[0.258,0.571], period:3.44, color:'#ab73fe' },
  befuddlement:       { family:'befuddlement', form:'severedSpell', seats:[0.438,0.74], period:2.8, color:'#e689d7' },
  mired:              { family:'mire', form:'tarBoot', seats:[0.724], period:3.46, color:'#c29355' },
  // Same attachment for a buildup and its conversion. The room-wide
  // treatment stays in ControlRim, outside the side art's ink budget.
  chill:              { family:'frost', form:'snowBranch', seats:[.465], period:3.6, color:'#75ccff' },
  frozen:             { family:'frost', form:'icePrison', seats:[.465], period:3.6, color:'#8ceaff' },
  faintness:          { family:'pall', form:'moult', seats:[.36], period:3.2, color:'#edcde7' },
  swoon:              { family:'pall', form:'drooping', seats:[.36], period:3.2, color:'#ffdeee' },
  petrifying:         { family:'pall', form:'calcify', seats:[.655], period:3.75, color:'#cfb588' },
  petrified:          { family:'pall', form:'marble', seats:[.655], period:3.75, color:'#dfceae' },
  harrowing:          { family:'pall', form:'talons', seats:[.52], period:2.64, color:'#bd85ff' },
  horrified:          { family:'pall', form:'wail', seats:[.52], period:2.64, color:'#cd99ff' },
  blind:              { family:'darken', form:'blindfold', seats:[.42], period:3.8, color:'#bebde5' },
  stun:               { family:'stars', form:'brassBell', seats:[.58], period:1.36, color:'#ffbd4c' },
  widdershins:        { family:'spin', form:'turnabout', seats:[.315,.615], period:3.7, color:'#49e6c3' },
} as const;
export function familyRim(id:string,family:string|undefined){
  if(!Object.hasOwn(FAMILY_RIMS,id))return;
  const def=FAMILY_RIMS[id as keyof typeof FAMILY_RIMS];
  return def.family===family ? def : undefined;
}
export const AMBIENT_WEIGHT:Readonly<Record<string,number>>={
  fire:.48,impale:.50,wound:.50,toxin:0,static:.36,doom:0,befuddlement:0,mire:0,
};
export type RimMaterial = {
  form:(typeof RIM_MATERIALS)[keyof typeof RIM_MATERIALS]['form']
      |(typeof FAMILY_RIMS)[keyof typeof FAMILY_RIMS]['form'];
  seats:readonly number[];
};
export const RIM_TIMING = { enter:.19, release:.23, contactRelease:.06 };
const rims: Record<string,AfflictionMotif>={};
for(const [key, material] of Object.entries(RIM_MATERIALS)){
  rims[key]={ gesture:'material', material, order:2, count:material.seats.length,
    alphaFloor:.66, alphaCeil:.98, reachQuiet:material.depth, reachUrgent:material.depth*1.46, period:material.period };
}
for(const [id,material] of Object.entries(FAMILY_RIMS)){
  rims['detail:'+id]={gesture:'material',material,order:5,count:material.seats.length,
    alphaFloor:.65,alphaCeil:.95,reachQuiet:.065,reachUrgent:.093,period:material.period};
}
/** Profiles can be extended or replaced by content. StatusDef.screenCue
 * selects a family/color/intensity; unknown profiles use the neutral fallback. */
export const AFFLICTION_MOTIFS: Record<string, AfflictionMotif> = {
  ...rims,
  impale: IMPALE_EDGE_MOTIF,
  static: { gesture: 'arc', alphaFloor: .56, alphaCeil: .73,
    reachQuiet: .037, reachUrgent: .06, count: 3, period: 5, order: 2 },
  // statusPresentation's non-damaging fallback: a restrained authored-color edge.
  soft: { gesture:'vignette',alphaFloor:.12,alphaCeil:.25,
    reachQuiet:.48,reachUrgent:.42,count:0,period:12,order:0 },
  mire: { gesture: 'vignette', alphaFloor: 0.16, alphaCeil: 0.24,
    reachQuiet: 0.48, reachUrgent: 0.40, count: 0, period: 14, order: 0 },
  befuddlement: { gesture: 'clasp', alphaFloor: 0.24, alphaCeil: 0.40,
    reachQuiet: 0.06, reachUrgent: 0.08, count: 3, period: 8, order: 1 },
  wound: { gesture: 'drip', alphaFloor: 0.13, alphaCeil: 0.65,
    reachQuiet: 0.025, reachUrgent: 0.065, count: 6, period: 7.5, order: 2 },
  fire: { gesture: 'ember', alphaFloor: 0.16, alphaCeil: 0.70,
    reachQuiet: 0.035, reachUrgent: 0.09, count: 12, period: 6, order: 3 },
  toxin: { gesture: 'vignette', alphaFloor: 0.055, alphaCeil: 0.32,
    reachQuiet: 0.48, reachUrgent: 0.30, count: 0, period: 8, order: 0 },
  doom: { gesture: 'clasp', alphaFloor: 0.12, alphaCeil: 0.50,
    reachQuiet: 0.035, reachUrgent: 0.09, count: 3, period: 9, order: 1 },
  generic: { gesture: 'notch', alphaFloor: 0.10, alphaCeil: 0.35,
    reachQuiet: 0.018, reachUrgent: 0.045, count: 5, period: 8, order: 1 },
};
export function afflictionMotif(id: string): AfflictionMotif {
  return Object.hasOwn(AFFLICTION_MOTIFS, id) ? AFFLICTION_MOTIFS[id] : AFFLICTION_MOTIFS.generic;
}
