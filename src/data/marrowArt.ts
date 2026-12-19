// Every seam draws from the same four encounter transitions. The look selects
// the substance. The encounter supplies the actual scale and swarm behavior.
export const MARROW_MATERIALS = ['crystal', 'sap', 'wisp', 'gill', 'brine', 'sinew', 'slag'] as const;
export type MarrowMaterial = typeof MARROW_MATERIALS[number];
const stages = ['found', 'tapped', 'depleted', 'shattered'] as const;
export type MarrowStage = typeof stages[number];
export type MarrowMoment = { kind: 'marrow'; material: MarrowMaterial; stage: MarrowStage };
export interface MarrowDraw {
  beds: number;
  focus: number;
  defender: boolean;
  drainedNode?: string;
  bodyFacing?: number;
}
export const marrowKey = (material: MarrowMaterial, stage: MarrowStage) => `marrow_${material}_${stage}` as const;
export const MARROW_MOMENTS = Object.fromEntries(MARROW_MATERIALS.flatMap(material =>
  stages.map(stage => [marrowKey(material, stage), { kind: 'marrow', material, stage }])
)) as Record<ReturnType<typeof marrowKey>, MarrowMoment>;
export const MARROW_REACH_PER_RADIUS = 2.6;
export const MARROW_SECONDS: Record<MarrowStage, number> = { found: 1.15, tapped: 1.8, depleted: 1.65, shattered: 1.32 };
