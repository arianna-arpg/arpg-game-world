export const OMEN_CUES = {
  sceptre: 2.20, brood: 2.15, repose: 2.25, gaze: 1.95, recoil: 2.25,
  rite: 2.20, star: 2.15, tomb: 2.25, jackal: 2.05, falcon: 2.05,
  ape: 2.05, vizier: 2.05, jar: 2.05,
} as const;
export type EncounterOmen = keyof typeof OMEN_CUES;
export type WardOmen = 'jackal' | 'falcon' | 'ape' | 'vizier' | 'jar';
export interface EncounterOmenArt {
  kind: 'encounterOmen';
  beat: EncounterOmen;
  distant: boolean;
  raised: boolean;
  witnessGap: number;
}
export const omenKey = (beat: EncounterOmen, distant = false) =>
  `omen_${beat}${distant ? '_bearing' : ''}` as const;
export const OMEN_MOMENTS = Object.fromEntries(
  (Object.keys(OMEN_CUES) as EncounterOmen[]).flatMap(beat => [false, true].map(distant => [
    omenKey(beat, distant),
    { kind: 'encounterOmen', beat, distant, raised: distant || beat !== 'rite', witnessGap: distant ? 22 : 14 } satisfies EncounterOmenArt,
  ])),
) as Record<ReturnType<typeof omenKey>, EncounterOmenArt>;

export const OMEN_BEARINGS = new Map<string,string>(
  (Object.keys(OMEN_CUES) as EncounterOmen[]).map(beat => ['world:'+omenKey(beat), 'world:'+omenKey(beat,true)]),
);
