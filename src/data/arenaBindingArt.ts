import type { WorldMoment } from './worldMoments';

interface BindingArt {
  kind: string;
  light: string;
  bind: WorldMoment;
  break: WorldMoment;
  free: WorldMoment;
  manifest: WorldMoment;
}

export const ARENA_BINDINGS = {
  kiln: { kind: 'furnace_grate', light: '#fca161', bind: 'kilnBind', break: 'kilnBreak', free: 'kilnFree', manifest: 'kilnManifest' },
  palate: { kind: 'hunger_valve', light: '#dc97ab', bind: 'palateBind', break: 'palateBreak', free: 'palateFree', manifest: 'palateManifest' },
  fetters: { kind: 'infernal_fetters', light: '#f19162', bind: 'fettersBind', break: 'fettersBreak', free: 'fettersFree', manifest: 'fettersManifest' },
} as const satisfies Record<ArenaBinding, BindingArt>;

export type ArenaBinding = 'kiln' | 'palate' | 'fetters';
export type WardCount = { held: number; total: number };
