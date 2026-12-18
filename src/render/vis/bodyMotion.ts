import type { BodyActionPose } from '../../engine/bodyAction';
import type { BodyWalkPose } from '../../engine/bodyWalk';

// Fieldbook families describe art, not always anatomy. Beast also includes
// stationary plants, snakes and snails. Give the bounding gait only to
// known four-footed silhouettes. Unclassified paintings keep their own loop.
const quadrupeds = new Set([
  'stakebound_hound', 'pain_hound', 'barrow_hound', 'tundra_behemoth', 'bone_steed',
  'migration_aurochs', 'migration_tusker', 'plains_wolf', 'thicket_stalker', 'fen_hound',
  'alpha_stalker', 'wilds_behemoth', 'taiga_elk', 'shepherds_hound', 'the_bellwether',
  'sounder_boar', 'den_matron', 'den_whelp', 'dire_wolf', 'moon_howler', 'rime_hound',
  'gravemaw_hound', 'sarsen_ram', 'siegeback_aurochs', 'stormbrow_bull', 'star_grazer',
  'comet_hound', 'goblin_wolfrider', 'bell_ram', 'muck_sow', 'muck_farrow', 'mireback_tusker',
  'perigee_hound', 'warg', 'lynx', 'wolverine', 'roe_deer', 'red_fox', 'salt_ibex',
  'manor_mouser', 'pale_hart', 'great_aurochs', 'gloam_courser', 'prism_brock',
  'prismbrock_matriarch', 'veld_oryx', 'sun_hyrax', 'dust_pard', 'pan_jackal',
  'larder_pard', 'hunt_chimera', 'hunt_barghest', 'sod_boar', 'dust_lion', 'crag_lynx',
  'white_hart', 'cinder_jackal', 'caparison_destrier', 'cinder_howdah',
  'ult_primeval_alpha', 'ult_mammoth_matriarch', 'ult_astral_behemoth', 'ult_verdant_hart',
]);

export type MotionKind = 'post' | 'hover' | 'bound' | 'step' | 'scuttle' | 'coil' | 'default';

export function motionKind(id: string, family: string, airborne: boolean): MotionKind {
  if (family === 'Training') return 'post';
  if (airborne || family === 'Spirit' || id === 'will_o_wisp') return 'hover';
  if (quadrupeds.has(id)) return 'bound';
  if (family === 'Upright' || family === 'Townsfolk' || family === 'Undead') return 'step';
  if (family === 'Arthropod' || id === 'shore_crab') return 'scuttle';
  if (family === 'Coiled') return 'coil';
  return 'default';
}

// Cycle is measured in radii of real ground travel. Idle controls the painted
// joints, independently of the small continuous weight transfer below.
export const MOTION = {
  step:    { cycle: 3.8, rate: 2.65, idle: .42, breath: .55 },
  bound:   { cycle: 4.8, rate: 3.1,  idle: .52, breath: .70 },
  scuttle: { cycle: 2.6, rate: 4.2,  idle: .35, breath: .22 },
  coil:    { cycle: 5.2, rate: 2.15, idle: .58, breath: .42 },
  hover:   { cycle: 0,   rate: 2.1,  idle: .78, breath: .32 },
  post:    { cycle: 0,   rate: 0,    idle: 0,   breath: 0 },
  default: { cycle: 0,   rate: 3.4,  idle: .68, breath: 1 },
} as const;

export function applyCreatureMotion(ctx: CanvasRenderingContext2D, kind: MotionKind,
  radius: number, idlePhase: number, flying: boolean, action?: BodyActionPose, walk?: BodyWalkPose): void {
  if (kind === 'hover' && !flying) {
    ctx.translate(0, -Math.min(5, radius * .25) * (1 + .6 * Math.sin(idlePhase)));
  }
  // The existing skill supplies facing, windup and release. A lunge adds
  // reach, a floating caster rises under load, a crawler braces down.
  if (action) {
    const load = action.prepare ?? 0, fire = action.strike ?? 0;
    if (kind === 'hover') ctx.translate(0, radius * (.09 * fire - .18 * load));
    if (kind === 'bound' || kind === 'scuttle') {
      const drive = kind === 'bound' ? .18 * fire - .10 * load : .07 * fire - .04 * load;
      ctx.rotate(action.facing);
      ctx.translate(radius * drive, 0);
      ctx.scale(1 + .5 * drive, 1 - .3 * drive);
      ctx.rotate(-action.facing);
    }
    return;
  }
  if (!walk || !MOTION[kind].cycle) return;
  const phase = walk.travel * 2 * Math.PI / MOTION[kind].cycle;
  const side = Math.sin(phase) * walk.weight, beat = Math.cos(phase * 2) * walk.weight;
  ctx.rotate(walk.direction);
  if (kind === 'bound') {
    // Gather the haunches, then extend through the airborne half-stride.
    const reach = Math.cos(phase) * walk.weight;
    ctx.translate(.065 * radius * side, 0);
    ctx.scale(1 + .065 * reach, 1 - .04 * reach);
  } else {
    const coil = kind === 'coil', quick = kind === 'scuttle';
    ctx.translate((coil ? 0 : .025) * radius * beat, radius * side * (coil ? .07 : quick ? .024 : .046));
    ctx.rotate(side * (coil ? .09 : quick ? .024 : .045));
  }
  ctx.rotate(-walk.direction);
}

/** The post rocks about its foot on a confirmed hit, then seats itself.
 * A stone block has far less give than a tied plank. */
export function postRecoil(hitFlash: number, stone: boolean): number {
  const age = 1 - Math.min(1, hitFlash / .15);
  return age >= 1 ? 0 : (stone ? .065 : .21) * Math.sin(age * 2.2 * Math.PI) * (1 - age) ** 1.5;
}
