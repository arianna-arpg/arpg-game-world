import type { MemoryUnlockTier } from '../data/memoryUnlocks';

/** Presentation only. The Vault's ordinary investment path owns every grant. */
export const MEMORY_REVEAL_CFG = {
  defaultMode: 'cinematic' as 'cinematic' | 'instant',
  autoplayPreview: true,
  durationMs: 2600,
  settleGuardMs: 250,
  previewWaitMs: 8000,
  reelCards: 22,
  resultIndex: 18,
  cardWidth: 126,
  cardGap: 14,
  poolPageSize: 40,
  tiers: {
    discovery: { rolling: 'A memory takes shape', title: 'Memory discovered', again: 'Reveal another memory',
      investAgain: 'Invest toward next memory', color: '#8adbd8',
      benefit: 'Permanently added to your account’s find and selection pools.',
      note: 'Find or select this Memory during play to use it. Discovery does not grant a Memory to your current inventory.' },
    secondary: { rolling: 'A memory awakens', title: 'Art awakened', again: 'Awaken another art',
      investAgain: 'Invest toward next art', color: '#e9c784',
      benefit: 'Art-tree investment and commissioning are now available for this art.',
      note: 'Art levels, ability points and vendor service requirements still apply.' },
  } satisfies Record<MemoryUnlockTier, { rolling: string; title: string; again: string; investAgain: string; color: string; benefit: string; note: string }>,
};
