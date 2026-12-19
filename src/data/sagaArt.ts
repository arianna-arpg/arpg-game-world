import { CRESTS, type CampaignCrest } from './campaignArt';

/** The lacquered mortuary mask records rank in its silhouette. All beats use the
 * same face, from the first recognition to a broken trophy on the ground. */
export const MASK_CUTS = ['notch', 'tusk', 'horn', 'crown', 'shroud'] as const;
export type MaskCut = typeof MASK_CUTS[number];
export const SAGA_TIME = { hunter: 1.75, self: 2.1, hireling: 2.1, cheated: 2.35, ended: 2.35 } as const;
export type SagaBeat = keyof typeof SAGA_TIME;
export type GrudgeSign = 'known' | 'hated' | 'hunted';
export const GRUDGE_TIME = 2.25;
export const sagaKeyFor = (cut: MaskCut, beat: SagaBeat) => `saga_${cut}_${beat}` as const;
export const grudgeKeyFor = (sign: GrudgeSign, crest: CampaignCrest) => `grudge_${sign}_${crest}` as const;

type MaskArt = { kind: 'sagaMask'; cut: MaskCut; beat: SagaBeat; raised: true; witnessGap?: number };
type GrudgeArt = { kind: 'grudgePennant'; sign: GrudgeSign; crest: CampaignCrest; raised: true; witnessGap: number };
export const DEED_CUES = {
  creditor: { key: 'sagaCreditorTally', seconds: 1.62, gap: 7 },
  debtor: { key: 'sagaRetainerTally', seconds: 1.72, gap: 9 },
  claim: { key: 'sagaFirstSeal', seconds: 1.42, gap: 12 },
  rise: { key: 'sagaRefit', seconds: 1.45, gap: 0 },
  temper: { key: 'sagaVictoryStitch', seconds: 1.45, gap: 0 },
  scar: { key: 'sagaScarBook', seconds: 2.2, gap: 20 },
} as const;
export type DeedKind = keyof typeof DEED_CUES;
export interface SagaDeedSign {
  kind: DeedKind;
  crest: CampaignCrest;
  cloth: string;
  mask: MaskCut;
  tint: string;
  oldMask?: MaskCut;
  oldTint?: string;
}
export interface SagaImpression { sign: SagaDeedSign; title: string }
type DeedArt = { kind: 'sagaDeed'; raised: true; witnessGap: number };
const deeds = Object.fromEntries(Object.values(DEED_CUES).map(cue => [
  cue.key, { kind: 'sagaDeed', raised: true, witnessGap: cue.gap },
])) as Record<typeof DEED_CUES[DeedKind]['key'], DeedArt>;
export type SagaArt = MaskArt | GrudgeArt | DeedArt;
const masks = Object.fromEntries(MASK_CUTS.flatMap(cut =>
  (Object.keys(SAGA_TIME) as SagaBeat[]).map(beat => [
    sagaKeyFor(cut, beat), { kind: 'sagaMask', cut, beat, raised: true,
      ...(beat === 'hunter' ? { witnessGap: 0 } : beat === 'self' || beat === 'hireling' ? { witnessGap: 16 } : {}) }
  ])
)) as Record<ReturnType<typeof sagaKeyFor>, MaskArt>;
const pennants = Object.fromEntries((['known', 'hated', 'hunted'] as const).flatMap(sign => CRESTS.map(crest => [
  grudgeKeyFor(sign, crest), { kind: 'grudgePennant', sign, crest, raised: true, witnessGap: 15 }
]))) as Record<ReturnType<typeof grudgeKeyFor>, GrudgeArt>;
export const SAGA_MOMENTS = { ...masks, ...pennants, ...deeds };
