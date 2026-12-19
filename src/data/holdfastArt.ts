export const TOLL_STANDS = ['weighbeam','thurible','assay','crown','gemClaw'] as const;
export type TollStand = typeof TOLL_STANDS[number];
export const HOLDFAST_STAGES = ['found','short','paid','sealed','burst'] as const;
export type HoldfastStage = typeof HOLDFAST_STAGES[number];
export type HoldfastArt = { kind: 'holdfast'; stage: HoldfastStage };
export const holdfastKey = (stage: HoldfastStage) => `holdfast_${stage}` as const;
export const HOLDFAST_MOMENTS = Object.fromEntries(HOLDFAST_STAGES.map(stage =>
  [holdfastKey(stage), {kind:'holdfast', stage}])) as Record<ReturnType<typeof holdfastKey>, HoldfastArt>;
export const holdfastSeconds: Record<HoldfastStage, number> = {found:1.75,short:1.36,paid:1.8,sealed:1.65,burst:1.55};
export interface HoldfastCue {
  stand: TollStand;
  // Local offsets in world units from the toll apparatus to the payer and bar.
  fromX: number; fromY: number;
  barX: number; barY: number;
  tangent: number; halfWidth: number;
  gem?: string;
}
export const tollPalette: Record<TollStand,string> = {
  weighbeam:'#c9a460', thurible:'#9fc257', assay:'#e8d44a', crown:'#e87a3a', gemClaw:'#aaa2d3',
};
