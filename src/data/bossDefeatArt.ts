/** Durations include settlement after the killing blow. */
export const defeatSeconds = {
  sunderRest: 2.35, quenchedCaldera: 2.65, whiteThaw: 2.4,
  roseCinders: 2.2, stillVeil: 2.3, brokenCircuit: 1.95, emptyMaw: 2.35,
  shipFounders: 2.7, distantFoundering: 2.7, tideReleases: 2.45,
} as const;
export type BossDefeatForm = keyof typeof defeatSeconds;
export type BossDefeatArt = { kind: 'bossDefeat'; form: BossDefeatForm; raised: true };
export const defeatKey = (form: BossDefeatForm) => `defeat_${form}` as const;
export const BOSS_DEFEAT_ART = Object.fromEntries(
  (Object.keys(defeatSeconds) as BossDefeatForm[]).map(form =>
    [defeatKey(form), { kind: 'bossDefeat', form, raised: true }])
) as Record<ReturnType<typeof defeatKey>, BossDefeatArt>;
