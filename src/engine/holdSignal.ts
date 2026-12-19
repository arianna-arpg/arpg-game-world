import type { Vec2 } from '../core/math';

export type HoldPhase = 'idle' | 'banked' | 'building' | 'contested' | 'draining' | 'recouping';
export type HoldKind = 'beacon' | 'rift' | 'pyre' | 'digsite';
export type HoldWeights = Record<HoldPhase, number>;
export interface HoldChange { at: number; from: HoldWeights }
export interface HoldStamp { phase: HoldPhase; change?: HoldChange }
export interface HoldSignal extends HoldStamp {
  regionId?: string;
  pos: Vec2;
  kind: HoldKind;
  face: string;
  radius: number;
  rotation: number;
  frac: number;
  count: number;
  filled: number;
}
export interface HoldSignalWire {
  regionId?: string;
  x: number; y: number; k: string; f?: number; tk?: HoldKind;
  st?: 1 | 2 | 3;
  building?: true;
  shift?: HoldChange;
}

export const HOLD_BLEND = .22;

export function holdPhase(read: {contested:boolean; draining:boolean; recouping:boolean} | undefined,
  held:boolean, charge:number): HoldPhase {
  return read?.draining ? 'draining' : read?.contested ? 'contested' : read?.recouping ? 'recouping'
    : held ? 'building' : charge > 0 ? 'banked' : 'idle';
}

export function holdWeights(s:HoldStamp, now:number): HoldWeights {
  const w: HoldWeights={idle:0,banked:0,building:0,contested:0,draining:0,recouping:0};
  const shift=s.change;
  if(!shift || now>=shift.at+HOLD_BLEND){w[s.phase]=1;return w;}
  const u=Math.max(0,(now-shift.at)/HOLD_BLEND),t=u*u*(3-2*u);
  for(const k of Object.keys(w) as HoldPhase[])w[k]=shift.from[k]*(1-t);
  w[s.phase]+=t;
  return w;
}

// Take the pose already on screen on each reversal. Oscillating at the edge
// of the contest never snaps to an animation that had only just begun.
export function stampHoldSignal(last:HoldStamp|undefined,phase:HoldPhase,now:number):HoldStamp {
  if(last?.phase===phase)return last;
  const from=holdWeights(last??{phase:'idle'},now);
  return {phase,change:{at:now,from}};
}
