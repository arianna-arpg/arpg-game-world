/** Authored final beats for a claimed hunting ground or a defeated den keeper. */
export const LAIR_FINISH_SECONDS = {
  foldLeaves: 1.8, cairnStones: 1.85, watchLantern: 1.9, mootCord: 1.65,
  springPetals: 2.1, wallowReeds: 2.05, wickSnuff: 1.85, groundedFork: 1.65,
  beardThaw: 1.8, unhex: 1.85, mazeHorns: 1.65, coolCoil: 2.0,
  looseSilk: 1.95, bankedWing: 1.9, sounding: 2.05, extinction: 1.9,
} as const;
export type LairFinish = keyof typeof LAIR_FINISH_SECONDS;
export const isLairFinish = (form: string): form is LairFinish =>
  Object.prototype.hasOwnProperty.call(LAIR_FINISH_SECONDS, form);
