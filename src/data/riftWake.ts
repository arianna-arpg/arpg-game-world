/** Lifetimes belong to outcomes. Material is independent of how the hunt ended. */
export const RIFT_WAKE_SECONDS = {
  faultBloom: 1.06, faultTurn: 1.3, faultFlight: 1.82, faultSeal: 1.75,
  faultGate: 1.94, faultSink: 1.52, faultHush: 1.26,
} as const;
export type RiftWake = keyof typeof RIFT_WAKE_SECONDS;
export const isRiftWake = (form:string):form is RiftWake => Object.hasOwn(RIFT_WAKE_SECONDS,form);

export const RIFT_MATERIALS = {
  abyssal: {grain:'tendon', vein:'#ba88ec', edge:'#f1ceff', dark:'#381e4c'},
  leyline: {grain:'prism', vein:'#69dad8', edge:'#e4fffd', dark:'#174760'},
  hellion: {grain:'slag', vein:'#ff8443', edge:'#ffe996', dark:'#672522'},
} as const;
export interface FaultTrace {
  variant:string;
  rock:string;
  seed:number;
  /** The last piece of the real fissure, including its approach angle. */
  trail:{x:number;y:number}[];
}
export function copyFaultTrace(t?: FaultTrace): FaultTrace | undefined {
  return t && {...t,trail:t.trail.map(p=>({...p}))};
}
