/** Material-specific shutdowns and the three population-contract finishes. */
export const SPAWNER_FINISH_SECONDS = {
  ossuary:1.65, cinders:1.55, scar:1.6, sling:1.85, rime:1.65, resonance:1.8,
  gills:1.7, clutch:1.6, wilt:1.75, caul:1.7, well:1.75, ribs:1.7, jar:1.65,
  tunnel:1.75, comb:1.65,
} as const;
export type SpawnerFinish = keyof typeof SPAWNER_FINISH_SECONDS;
export const POPULATION_FINISH_SECONDS = {...SPAWNER_FINISH_SECONDS, quota:1.55, allClear:1.7, writBook:1.65} as const;
export type PopulationFinish = keyof typeof POPULATION_FINISH_SECONDS;
export const isPopulationFinish = (form: string): form is PopulationFinish =>
  Object.prototype.hasOwnProperty.call(POPULATION_FINISH_SECONDS,form);
