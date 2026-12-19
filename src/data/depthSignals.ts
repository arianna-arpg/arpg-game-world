export const DEPTH_SIGNALS = {
  spring: {radius:38,seconds:1.9,color:'#b7ebfa'},
  shaft: {radius:35,seconds:2.1,color:'#d5b17c'},
  stock: {radius:24,seconds:1.5,color:'#ddbd77'},
  lower: {radius:32,seconds:1.8,color:'#dcbc89'},
  climb: {radius:30,seconds:1.8,color:'#c9aa70'},
  consumed: {radius:33,seconds:1.8,color:'#a4a0b9'},
  hauled: {radius:35,seconds:1.9,color:'#b9a584'},
  night: {radius:38,seconds:2.2,color:'#a49ac9'},
  recede: {radius:38,seconds:2.1,color:'#e4c98e'},
  whole: {radius:30,seconds:1.7,color:'#e9ca81'},
  share: {radius:30,seconds:1.7,color:'#cdb17c'},
  lost: {radius:30,seconds:1.7,color:'#a69daf'},
  vigil: {radius:36,seconds:2.1,color:'#ffe1a1'},
  convene: {radius:36,seconds:2.1,color:'#c9afd9'},
  candles: {radius:36,seconds:2.1,color:'#f4b758'},
} as const;
export type DepthSignal = keyof typeof DEPTH_SIGNALS;
export const depthKey=(beat:DepthSignal):`depth_${DepthSignal}`=>`depth_${beat}`;
export interface DepthArt {kind:'depthSignal'; beat:DepthSignal; raised:boolean}
export const DEPTH_MOMENTS=Object.fromEntries((Object.keys(DEPTH_SIGNALS) as DepthSignal[])
  .map(beat=>[depthKey(beat),{kind:'depthSignal',beat,raised:beat!=='spring'}])) as Record<ReturnType<typeof depthKey>,DepthArt>;
