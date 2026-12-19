import type { QuarryTrack } from './worldMoments';
import { GATE_RIGS, type GateRig } from './harborGateArt';

// The same authored track selects both the takeoff and the subsequent prints.
// A missing phase is a type error, including when another species is added.
export const HUNT_BREAKS = {
  gorehornHooves:'#f4cb89', gorehornFurrows:'#d29454',
  chimeraSpoor:'#f1bf68', chimeraCinders:'#ff692b',
  knuckerScales:'#97e46b', knuckerWake:'#67e2ea',
  barghestSoot:'#aeacff', barghestRake:'#dfbaf1', barghestDrag:'#dda6b9',
  wendigoDigits:'#d3efc8', wendigoGouges:'#ffdfaf',
  rocDownwash:'#def8ff', rocBrokenQuills:'#ded0ae', draugrHeel:'#92c7dc',
} satisfies Record<QuarryTrack,string>;
export const huntBreak = (track:QuarryTrack) => `huntBreak_${track}` as const;

export const FERRY_SHORES = {
  rift:'#be98ff', steppes:'#ebc272', warfront:'#ff8859', volcanic:'#ff623d',
  flesh:'#fa8586', caul:'#c7e789', durance:'#b6c7e4', grave:'#90dacb', strand:'#dae9ef',
};
export type Shore = keyof typeof FERRY_SHORES;
export const shoreOf = (biome:string):Shore =>
  Object.prototype.hasOwnProperty.call(FERRY_SHORES,biome) ? biome as Shore : 'strand';
export const ferryCall = (shore:Shore) => `ferryCall_${shore}` as const;
export const PORT_MARKS = ['haven','cove','dock','ferry'] as const;
export type PortMark = typeof PORT_MARKS[number];
export const portMark = (mark:PortMark) => `portMark_${mark}` as const;
export const quaySignal = (rig:GateRig,state:'fallen'|'besieged') => `quaySignal_${rig}_${state}` as const;
export type WakewayArt = {raised:true} & (
  | {kind:'huntBreak'; track:QuarryTrack; witnessGap:0}
  | {kind:'portMark'; mark:PortMark}
  | {kind:'ferryCall'; shore:Shore}
  | {kind:'closedQuay'; rig:GateRig; state:'fallen'|'besieged'}
);
type Key=ReturnType<typeof huntBreak|typeof quaySignal|typeof ferryCall|typeof portMark>;
export const WAKEWAY_MOMENTS={} as Record<Key,WakewayArt>;
for(const track of Object.keys(HUNT_BREAKS) as QuarryTrack[])
  WAKEWAY_MOMENTS[huntBreak(track)]={kind:'huntBreak',track,raised:true,witnessGap:0};
for(const rig of GATE_RIGS)for(const state of ['fallen','besieged'] as const)
  WAKEWAY_MOMENTS[quaySignal(rig,state)]={kind:'closedQuay',rig,state,raised:true};
for(const mark of PORT_MARKS) WAKEWAY_MOMENTS[portMark(mark)]={kind:'portMark',mark,raised:true};
for(const shore of Object.keys(FERRY_SHORES) as Shore[])
  WAKEWAY_MOMENTS[ferryCall(shore)]={kind:'ferryCall',shore,raised:true};
