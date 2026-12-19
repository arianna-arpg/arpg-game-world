import type { EjectReason } from '../engine/possess';

export type ReturnBeat = 'open' | 'clock' | 'pain' | 'pin' | 'shatter' | 'snuff' | 'unwind';
export type ReturnArt = { kind: 'soulReturn'; beat: ReturnBeat; raised: true; witnessGap: number };
interface ReturnCue { beat: ReturnBeat; seconds: number; color: string }
export const RETURN_CUES = {
  press:    { beat: 'open',    seconds: 1.22, color: '#b6dccc' },
  duration: { beat: 'clock',   seconds: 1.42, color: '#e2c488' },
  huskPain: { beat: 'pain',    seconds: 1.22, color: '#e58c8e' },
  huskSeized:{beat: 'pin',     seconds: 1.38, color: '#b6bdd8' },
  bodyDied: { beat: 'shatter', seconds: 1.38, color: '#c3aad9' },
  huskDying:{ beat: 'snuff',   seconds: 1.48, color: '#ab91bc' },
  released: { beat: 'unwind',  seconds: 1.18, color: '#b3a9ce' },
} as const satisfies Record<Exclude<EjectReason,'travel'>, ReturnCue>;

export const returnMoment = (beat: ReturnBeat) => `soulReturn_${beat}` as const;
export const RETURN_MOMENTS = Object.fromEntries(Object.values(RETURN_CUES).map(({beat}) =>
  [returnMoment(beat), {kind:'soulReturn', beat, raised:true, witnessGap:6} satisfies ReturnArt]
)) as Record<ReturnType<typeof returnMoment>, ReturnArt>;
