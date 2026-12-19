/** Marks are kept in receipt order. Directions are world-map bearings, independent of actor facing. */
export const CAMPAIGN_RELICS = {
  keystone: '#eda768', dispatch: '#da9771', chime: '#98cfca', antler: '#e8cf96',
  crucible: '#ef865e', burl: '#b3cd81', amber: '#f0bf5a', horn: '#dcbca0',
} as const;
export type CampaignRelic = keyof typeof CAMPAIGN_RELICS;

// A leader without a kit finish sheds its insignia on the ground. The
// player's atlas independently owns the recovered shard and progression.
export const FALLEN_SIGNS = {
  fallen_keystone: 1.93, fallen_dispatch: 1.85, fallen_antler: 1.85,
  fallen_crucible: 1.93, fallen_burl: 1.97, fallen_amber: 1.92, fallen_horn: 1.85,
} as const;
export type FallenSign = keyof typeof FALLEN_SIGNS;
export const isFallenSign = (form:string):form is FallenSign => Object.hasOwn(FALLEN_SIGNS,form);
export function fallenSign(id:CampaignRelic):FallenSign|undefined {
  const key='fallen_'+id;
  return isFallenSign(key)?key:undefined;
}

export interface AtlasMark { relic: CampaignRelic; bearing?: number; atSite?: boolean; enteredAt?: number }
export interface OdysseyAtlas {
  kind: 'lead' | 'victory' | 'survey';
  marks: AtlasMark[];
  claims?: number;
  surveyBearing?: number;
}
export const ATLAS_STYLE = {
  lead:   { radius: 43, seconds: 2.65 },
  victory:{ radius: 45, seconds: 2.85 },
  survey: { radius: 46, seconds: 2.85 },
} satisfies Record<OdysseyAtlas['kind'], {radius:number; seconds:number}>;
export function copyOdysseyAtlas(cue?: OdysseyAtlas): OdysseyAtlas | undefined {
  return cue && {...cue, marks: cue.marks.map(mark => ({...mark}))};
}
