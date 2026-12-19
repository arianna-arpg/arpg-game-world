export const GATE_RIGS=['hawser','chain','boom'] as const;
export type GateRig=typeof GATE_RIGS[number];
export const GATE_BEATS={
  call:1.85,trail:2.20,bar:2.25,ash:2.45,siege:2.30,burn:2.50,refuse:1.85,restore:2.45,rebuild:2.40,
  siegeBearing:2.05,burnBearing:2.15,rebuildBearing:2.10,
} as const;
export type GateBeat=keyof typeof GATE_BEATS;
export const GATE_BEARINGS={siege:'siegeBearing',burn:'burnBearing',rebuild:'rebuildBearing'} as const;
export type GateSiteBeat=Exclude<GateBeat,'trail'|typeof GATE_BEARINGS[keyof typeof GATE_BEARINGS]>;
export type GateMoment={kind:'harborGate';rig:GateRig;beat:GateBeat};
export const gateMoment=(rig:GateRig,beat:GateBeat)=>`harborGate_${rig}_${beat}` as const;
export const GATE_MOMENTS=Object.fromEntries(GATE_RIGS.flatMap(rig=>
  (Object.keys(GATE_BEATS) as GateBeat[]).map(beat=>[gateMoment(rig,beat),{kind:'harborGate',rig,beat}])
)) as Record<ReturnType<typeof gateMoment>,GateMoment>;
