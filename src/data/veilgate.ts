// Warded courts already materialize with the released binding. They send
// the matching bearing, but never attach a second arrival to the same body.
const carried = { kind:'veilgate', guide:false, worn:true, upright:true, raised:true } as const;
const distant = { kind:'veilgate', guide:true, raised:true, witnessGap:23 } as const;
export const VEILGATE_MOMENTS = {
  veilgate_rime: { ...carried, form:'rime' },
  veilgate_arc: { ...carried, form:'arc' },
  veilgate_ashkarra_guide: { ...distant, form:'rose' },
  veilgate_thulvane_guide: { ...distant, form:'rime' },
  veilgate_vexira_guide: { ...distant, form:'arc' },
  veilgate_nulgrave_guide: { ...distant, form:'hunger' },
} as const;
export type VeilgateArt = typeof VEILGATE_MOMENTS[keyof typeof VEILGATE_MOMENTS];
export const COURT_ENTRANCES = {
  rose: { guide:'veilgate_ashkarra_guide', seconds:1.95 },
  rime: { guide:'veilgate_thulvane_guide', effect:'veilgate_rime', seconds:2.05 },
  arc: { guide:'veilgate_vexira_guide', effect:'veilgate_arc', seconds:1.85 },
  hunger: { guide:'veilgate_nulgrave_guide', seconds:1.95 },
} as const;
export type CourtArrival = keyof typeof COURT_ENTRANCES;
export const veilgateGuides = new Set<string>(Object.values(COURT_ENTRANCES).map(row=>'world:'+row.guide));
