/** Ground signs for tracking, pursuit and the end of a hunt. An unread find carries no species information. */
export const HUNT_SIGNATURES = ['splitHoof','scaleLoop','sootPad','longDigits','downwash','mixedSpoor','ironHeel'] as const;
export type HuntSignature = typeof HUNT_SIGNATURES[number];
export type HuntSignBeat = 'trail' | 'lair' | 'den' | 'arrival' | 'escape' | 'stand' | 'slain';
export interface HuntSignArt { kind:'huntSign'; shape:HuntSignature | 'unread'; beat:HuntSignBeat; raised?:true }
export const HUNT_SIGN_SECONDS = {trail:2.35,lair:2.45,den:2.35,arrival:2.15,escape:2.25,stand:1.9,slain:2.45} as const;
export function huntSignKey(shape:HuntSignArt['shape'], beat:HuntSignBeat) {
  return beat === 'trail' ? 'huntSign_unread_trail' : `huntSign_${shape}_${beat}` as const;
}
const beats = ['lair','den','arrival','escape','stand','slain'] as const;
const profiles:HuntSignArt[] = [{kind:'huntSign',shape:'unread',beat:'trail'},
  ...([...HUNT_SIGNATURES,'unread'] as const).flatMap(shape=>beats.map(beat=>({kind:'huntSign' as const,shape,beat,...(beat==='slain'?{raised:true as const}:{})})))];
export const HUNT_SIGNS = Object.fromEntries(profiles.map(art=>[huntSignKey(art.shape,art.beat),art])) as Record<ReturnType<typeof huntSignKey>,HuntSignArt>;
