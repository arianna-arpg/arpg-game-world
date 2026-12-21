export { nestYoung } from '../nestYoung';
export { paintShards, paintPitch } from '../brokenMaterials';
export { drawGeyserBroil, drawGeyserColumns } from '../geyserLayer';
export { sunFly, castSeam } from '../roadCloth';
export { paintRunnels, paintCrevice, colossusRoll, paintColossus } from '../ruinStone';
export { moltLooks, mirageSeed, miragePieces } from './strand';
export interface ChimeCue {
  event: 'wrong' | 'timeout' | 'correct' | 'complete' | 'listen' | 'ready' | 'return';
  at: number;
  node?: number;
  length?: number;
  strikes?: number[];
}

export const CHIME_TIMING = { fade: .68, rest: .26, echo: 1.24, solved: 1.85 };
export function noteLight(cue: ChimeCue | undefined, node: number, now: number): number {
  if (!cue) return 0;
  const age = Math.max(0, now - cue.at);
  if (cue.event === 'listen') {
    if (cue.node !== node) return 0;
    const q = age / (cue.length ?? .45);
    return Math.min(1, q * 7, Math.max(0, (1 - q) * 2));
  }
  if (cue.event === 'complete') return Math.max(0, 1 - (age / CHIME_TIMING.solved) ** 2);
  const strike = cue.strikes?.[node];
  if (strike == null) return 0;
  const tail = Math.min(1, Math.max(0, (1 - (now - strike) / CHIME_TIMING.echo) * 1.7));
  return cue.event === 'wrong' || cue.event === 'timeout' ? tail * Math.max(0, 1 - age / .42) : tail;
}
