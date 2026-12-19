/** The strain owns its motif. Exposure scales with local pressure, while a cure runs the material back down. */
export const OUTBREAK_FORMS = ['miasma', 'adrenal', 'mutant'] as const;
export type OutbreakForm = typeof OUTBREAK_FORMS[number];
export const OUTBREAK_TIME = {plant: 2.3, exposure: 2.85, source: 2.75, walk: 2.8, bearing: 2.2, cut: 2.95, wane: 2.65} as const;
export type OutbreakBeat = keyof typeof OUTBREAK_TIME;
export interface OutbreakArt {kind: 'outbreak'; form: OutbreakForm; beat: OutbreakBeat; worn: boolean}
export const outbreakKey = (form: OutbreakForm, beat: OutbreakBeat) => `outbreak_${form}_${beat}` as const;
export const OUTBREAK_MOMENTS = Object.fromEntries(OUTBREAK_FORMS.flatMap(form =>
  (Object.keys(OUTBREAK_TIME) as OutbreakBeat[]).map(beat => [
    outbreakKey(form, beat), {kind: 'outbreak', form, beat, worn: beat === 'source' || beat === 'walk'},
  ])
)) as Record<ReturnType<typeof outbreakKey>, OutbreakArt>;
