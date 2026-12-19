/** Night Court signs use the estate ledger and the same light clock as its coach. */
export const COURT_SECONDS = {
  coach: 3.2, estate: 3.2, claim: 2.8, accession: 3, claimHerald: 2.75, royalHerald: 3,
  audience: 2.9, wounded: 2.9, burn: 2.6, release: 2.9, reknit: 2.8, downfall: 3,
} as const;
export type CourtBeat = keyof typeof COURT_SECONDS;
export type CourtArt = { kind:'nightCourt'; beat:CourtBeat };
export interface CourtCue { fed:number; capacity:number; warded:boolean }
export const courtKey = (beat:CourtBeat) => `court_${beat}` as const;
export const COURT_MOMENTS = Object.fromEntries(
  (Object.keys(COURT_SECONDS) as CourtBeat[]).map(beat=>[courtKey(beat),{kind:'nightCourt',beat}])
) as Record<ReturnType<typeof courtKey>,CourtArt>;
