import type { CampaignCrest } from './campaignArt';

export interface CompanyDevice {
  color: string;
  crest?: CampaignCrest;
  weave: number;
}

export const COMPANY_CUES = {
  muster:   { seconds: 1.9,  gap: 13 },
  depart:   { seconds: 1.84, gap: 0 },
  spoor:    { seconds: 0.8,  gap: 0 },
  breach:   { seconds: 2,    gap: 13 },
  contest:  { seconds: 2.25, gap: 14 },
  battle:   { seconds: 2.25, gap: 15 },
  approach: { seconds: 2,    gap: 13 },
  capital:  { seconds: 2.15, gap: 14 },
} as const;

export type CompanyBeat = keyof typeof COMPANY_CUES;
export interface CompanyArt {
  kind: 'fieldCompany';
  beat: CompanyBeat;
  raised: boolean;
  witnessGap: number;
}

export const companyKey = (beat: CompanyBeat) => `company_${beat}` as const;
export const COMPANY_MOMENTS = Object.fromEntries(
  (Object.keys(COMPANY_CUES) as CompanyBeat[]).map(beat => [
    companyKey(beat),
    { kind: 'fieldCompany', beat, raised: beat !== 'spoor', witnessGap: COMPANY_CUES[beat].gap } satisfies CompanyArt,
  ]),
) as Record<ReturnType<typeof companyKey>, CompanyArt>;
