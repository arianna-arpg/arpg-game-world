/** The moving material of a fielded environmental front. Pigments progress
 * from substrate to midtone, raised surface and reflected light. */
interface FrontFinish {
  medium: 'water' | 'talus' | 'fire' | 'tissue';
  deep: string;
  body: string;
  face: string;
  light: string;
  tempo: number;
  spacing: number;
}
function finish(medium: FrontFinish['medium'], deep: string, body: string, face: string,
  light: string, tempo: number, spacing: number): FrontFinish {
  return { medium, deep, body, face, light, tempo, spacing };
}
export const FRONT_FINISH = {
  shoreBreak:     finish('water', '#1e5960', '#438e90', '#8ac1b2', '#e6efda', .72, 26),
  stormSpindrift: finish('water', '#243f54', '#3c7587', '#8bb8c1', '#e3eeea', 1.32, 22),
  brineFans:      finish('water', '#507c78', '#83ada0', '#b7cdb6', '#ede5c6', .52, 31),
  saltScour:      finish('water', '#3e6171', '#6893a0', '#abc2ba', '#eee3c7', 1.11, 25),
  kelpRoll:       finish('water', '#234e57', '#487c79', '#8baea0', '#c5d6b8', .71, 28),
  wreckSurge:     finish('water', '#2c4851', '#547f86', '#9cb8b7', '#dee4d4', 1.05, 26),
  screeSkip:      finish('talus', '#665946', '#92816c', '#aba18b', '#d0c3a7', 1.22, 16),
  rimeSpall:      finish('talus', '#445461', '#70848d', '#a4b8c0', '#dbe9e8', .94, 20),
  powderFold:     finish('talus', '#738897', '#9fb5bf', '#cbdadd', '#eff2e9', .83, 20),
  basaltTumble:   finish('talus', '#4b4141', '#71675e', '#968b79', '#bbad95', .75, 23),
  scrubKindle:    finish('fire', '#473125', '#825039', '#c56c36', '#ffc572', .94, 23),
  cinderStream:   finish('fire', '#532f28', '#965037', '#d4773b', '#ffcf81', 1.33, 24),
  arteryPulse:    finish('tissue', '#562b40', '#8e4858', '#ba727a', '#e0a2a0', .93, 20),
  gutPleats:      finish('tissue', '#604234', '#92714e', '#b49a69', '#d9c698', .68, 19),
} as const;
export type FrontArrival = keyof typeof FRONT_FINISH;
