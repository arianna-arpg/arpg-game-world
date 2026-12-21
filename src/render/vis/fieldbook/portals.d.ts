import type { Doodad } from '../../../engine/levelgen';
export const Portals: {
  readonly colors: Readonly<Record<string, readonly string[]>>;
  theme(doorId: string, region?: string): string | undefined;
  gate(ctx: CanvasRenderingContext2D, region: string, door: Doodad, progress: number): void;
};
