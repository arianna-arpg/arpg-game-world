// Direction, footprint and lifetime for short, source-owned crossing tells.
export const CROSSING_CUES = {
  vapor: { radius: 24, seconds: .73, color: '#cfdfef' },
  geyser: { radius: 48, seconds: 1.85, color: '#a4ddf2' },
  ascent: { radius: 50, seconds: 2.0, color: '#ffe4a0' },
  cloudfall: { radius: 48, seconds: 1.05, color: '#bacce5' },
  chasm: { radius: 31, seconds: 1.05, color: '#bc9e82' },
  stoneCauseway: { radius: 43, seconds: 1.75, color: '#e8c18b' },
  causeway: { radius: 43, seconds: 1.75, color: '#e8c18b' },
  drift: { radius: 46, seconds: 1.65, color: '#d4e5f2' },
  gust: { radius: 50, seconds: 1.6, color: '#d4f1ff' },
  scramble: { radius: 27, seconds: 1.22, color: '#d9c699' },
  bedrock: { radius: 29, seconds: 1.35, color: '#baa4c5' },
  hollow: { radius: 30, seconds: 1.35, color: '#cab8a5' },
  touchdown: { radius: 33, seconds: 1.7, color: '#bbd8ef' },
} as const;
export type CrossingCue = keyof typeof CROSSING_CUES;
export interface CrossingArt { kind: 'crossing'; cue: CrossingCue; raised: boolean }
export const crossingKey = (cue: CrossingCue): `crossing_${CrossingCue}` => `crossing_${cue}`;
export const CROSSING_MOMENTS = Object.fromEntries((Object.keys(CROSSING_CUES) as CrossingCue[])
  .map(cue=>[crossingKey(cue),{kind:'crossing',cue,raised:cue==='geyser'||cue==='ascent'}])) as Record<ReturnType<typeof crossingKey>,CrossingArt>;
