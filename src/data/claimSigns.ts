// World-event signs. Reach is tuned in world units and grows with the owning body.
export const CLAIM_SIGNS = {
  warren:    { arrival: true, reach: 54, seconds: 2.25, trace: 'paw' },
  split:     { reach: 57, seconds: 1.95, trace: 'paw' },
  oneTunnel: { reach: 57, seconds: 1.95, trace: 'paw' },
  ratRise:   { reach: 66, seconds: 2.15, trace: 'paw' },
  ratReturn: { arrival: true, reach: 53, seconds: 2.15, trace: 'paw' },
  ratGone:   { reach: 66, seconds: 2.30, trace: 'paw' },
  vigil:     { arrival: true, reach: 50, seconds: 2.25, trace: 'wick' },
  convene:   { arrival: true, reach: 49, seconds: 2.35, trace: 'shade' },
  feud:      { arrival: true, reach: 57, seconds: 2.40, trace: 'wick' },
  snuff:     { reach: 55, seconds: 2.10, trace: 'shade' },
  frost:     { arrival: true, reach: 56, seconds: 2.25, trace: 'rime' },
  thaw:      { arrival: true, reach: 57, seconds: 2.30, trace: 'rime' },
  throne:    { arrival: true, reach: 59, seconds: 2.30, trace: 'rime' },
  dethrone:  { reach: 68, seconds: 2.35, trace: 'rime' },
  iceBreak:  { reach: 45, seconds: 1.85, trace: 'rime' },
  recede:    { arrival: true, reach: 60, seconds: 2.4, trace: 'spore' },
  thread:    { arrival: true, reach: 54, seconds: 2.30, trace: 'spore' },
  bloom:     { arrival: true, reach: 56, seconds: 2.30, trace: 'spore' },
  wither:    { reach: 66, seconds: 2.40, trace: 'spore' },
} as const;
export type ClaimSign = keyof typeof CLAIM_SIGNS;
export type ClaimArrival = { [K in ClaimSign]: typeof CLAIM_SIGNS[K] extends {arrival: true} ? K : never }[ClaimSign];
export type ClaimArt = { kind: 'territory'; sign: ClaimSign; trace: boolean };
export const claimKey = <T extends ClaimSign>(sign:T) => `claim_${sign}` as const;
export const traceKey = <T extends ClaimArrival>(sign:T) => `claimTrace_${sign}` as const;
export const CLAIM_MOMENTS = Object.fromEntries((Object.keys(CLAIM_SIGNS) as ClaimSign[]).flatMap(sign => {
  const body = [claimKey(sign), {kind:'territory', sign, trace:false}];
  return 'arrival' in CLAIM_SIGNS[sign] ? [body, [traceKey(sign as ClaimArrival), {kind:'territory', sign, trace:true}]] : [body];
})) as Record<`claim_${ClaimSign}` | `claimTrace_${ClaimArrival}`, ClaimArt>;
