import { assaultArt, type AssaultFinish } from '../data/assaultFinish';
import type { World } from './world';

// The opening shows the same colours the last casualty will eventually surrender.
// Some authored assaults end in a vocation deed or never have a last casualty.
const SPECIAL = {
  crystal:'prism', highland:'crags', volcanic:'vent', grand_arena:'arena',
  mournstead:'pipes', grassland:'wheat', snowcrown:'summit', downs:'ram',
} as const;
export type StandardArt = AssaultFinish | typeof SPECIAL[keyof typeof SPECIAL] | 'pitLantern';

export interface AssaultStandard {
  next: number;
  total: number;
  art: StandardArt;
  boss: boolean;
  duration: number;
  /** Shared simulation time. The host can pause and the guest can interpolate. */
  at: number;
}

export const RELEASE_SECONDS = .32;

export function assaultStandard(world: World): AssaultStandard | undefined {
  if (world.gameOver) return;
  if (world.clientActionHook || world.appliedZoneId) return world.netAssaultStandard;
  const {objective:o, tileset} = world.zone;
  if (o.kind !== 'waves' || world.objectiveDone) return;
  const next = world.waveActive ? world.wave : world.wave + 1;
  const at = world.waveActive ? world.waveReleasedAt : world.time + world.waveTimer;
  if (world.time - at >= RELEASE_SECONDS || next < 1 || (o.waves && next > o.waves)) return;
  const local = tileset && Object.prototype.hasOwnProperty.call(SPECIAL, tileset)
    ? SPECIAL[tileset as keyof typeof SPECIAL] : undefined;
  return {
    next, total:o.waves, at, duration:world.waveDuration,
    art:o.assaultFinish ?? local ?? (o.bossArrival === 'pitLord' ? 'pitLantern' : assaultArt(tileset)),
    boss:!!(o.bossEveryWaves && o.bossId && next % o.bossEveryWaves === 0),
  };
}
