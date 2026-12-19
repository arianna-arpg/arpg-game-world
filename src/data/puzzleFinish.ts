/** Finishing gestures belong to the preset; geometry comes from the live court. */
export const COURT_FINISHES = {
  iceLatch: 'sockets', iceLattice: 'sockets',
  harp: 'heart', mute: 'heart', song: 'phrase', flies: 'phrase', tempo: 'order',
  accord: 'pairs', ember: 'ring', grave: 'single', rail: 'grid', wheel: 'ring',
  cross: 'grid', facet: 'grid', stitch: 'grid',
} as const;
export type CourtFinish = keyof typeof COURT_FINISHES;
export const COURT_FINISH_SECONDS = 1.55;
export const puzzleFinishKey = (form:CourtFinish) => `puzzleFinish_${form}` as const;
export type CourtFinishArt = {kind:'puzzleFinish'; form:CourtFinish};
export const COURT_FINISH_MOMENTS = Object.fromEntries(
  (Object.keys(COURT_FINISHES) as CourtFinish[]).map(form => [puzzleFinishKey(form), {kind:'puzzleFinish', form}])
) as Record<ReturnType<typeof puzzleFinishKey>, CourtFinishArt>;
