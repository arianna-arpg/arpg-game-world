import { MEMORY_UNLOCK_CFG, MEMORY_UNLOCKS, type MemoryKind, type MemorySecondaryMechanic, type MemoryUnlockDef } from '../data/memoryUnlocks';
import { SKILLS } from '../data/skills';
import { SUPPORTS } from '../data/supports';
import { powerProgressionOpen } from '../data/powerProgression';
import { FEATURE, gemDropKey, isSkillUnlockedForDrop, isSupportUnlockedForDrop, type Account } from './account';
import { FOUNDATIONAL_ARTS_CFG } from '../data/foundationalArts';
import { isFoundationalSkillId } from './foundationalArts';
import {
  applyMemoryBannerWeights,
  bannerFeaturedLookup,
  memoryBannerById,
  resolveSelectedMemoryBanner,
} from './memoryBanners';

export interface MemoryCandidate {
  kind: MemoryKind;
  id: string;
  name: string;
  weight: number;
  featured?: boolean;
  spotlight?: boolean;
}

export interface MemoryReceipt {
  sequence: number;
  kind: MemoryKind;
  id: string;
  tier: 'discovery' | 'secondary';
  bannerId?: string;
  featured?: boolean;
  spotlight?: boolean;
}

export interface MemoryCandidateOptions {
  bannerId?: string;
  nowMs?: number;
}

export const memoryKey = (kind: MemoryKind, id: string): string => `${kind}:${id}`;
export const memoryUnlockDef = (id: string): MemoryUnlockDef | undefined => MEMORY_UNLOCKS.find(r => r.id === id);

/** Authored drop eligibility, independent of account, level or old bundle lists. */
export function memoryCatalog(): MemoryCandidate[] {
  return [
    ...Object.values(SKILLS).filter(s => !s.noDrop && (s.dropWeight ?? 100) > 0)
      .map(s => ({ kind: 'skill' as const, id: s.id, name: s.name, weight: s.dropWeight ?? 100 })),
    ...Object.values(SUPPORTS).filter(s => s.weight > 0)
      .map(s => ({ kind: 'support' as const, id: s.id, name: s.name, weight: s.weight })),
  ].filter(c => !MEMORY_UNLOCK_CFG.excluded.includes(memoryKey(c.kind, c.id)));
}

export function memoryDiscovered(a: Account, kind: MemoryKind, id: string): boolean {
  return kind === 'skill' ? isSkillUnlockedForDrop(a, id) : isSupportUnlockedForDrop(a, id);
}

/** True once the Art has reached provenLevel (default 5) on any rarity — unlocks Legendary drops & commissioning. */
export function memoryProven(a: Account, kind: MemoryKind, id: string): boolean {
  return a.memoryProven.has(memoryKey(kind, id))
    || (MEMORY_UNLOCK_CFG.debugCodexBypassesSecondary && a.features.has(FEATURE.UNLOCK_ALL_GEMS));
}

/** True once a Legendary copy has been obtained via field drop, Font merge, or Bounty/Quest. */
export function memoryLegendaryOwned(a: Account, kind: MemoryKind, id: string): boolean {
  return a.memorySecondary.has(memoryKey(kind, id))
    || (MEMORY_UNLOCK_CFG.debugCodexBypassesSecondary && a.features.has(FEATURE.UNLOCK_ALL_GEMS));
}

/** Converging Awakening predicate: Odyssey 2 AND Proven (Level 5) AND Legendary obtained. */
export function memorySecondaryOwned(a: Account, kind: MemoryKind, id: string): boolean {
  const key = memoryKey(kind, id);
  return memoryProgressionOpen(a) && ((a.memorySecondary.has(key) && a.memoryProven.has(key))
    || (MEMORY_UNLOCK_CFG.debugCodexBypassesSecondary && a.features.has(FEATURE.UNLOCK_ALL_GEMS)));
}

/** Legendary & Proven receipts can predate the Odyssey 2 milestone; access becomes live here. */
export function memoryProgressionOpen(a: Account): boolean {
  return powerProgressionOpen(a.ledger, 'awakening')
    || (MEMORY_UNLOCK_CFG.debugCodexBypassesSecondary && a.features.has(FEATURE.UNLOCK_ALL_GEMS));
}

/** One switch per mechanic; future prestige consumers use this same read. */
export function memorySecondaryOpen(a: Account, kind: MemoryKind, id: string, mechanic: MemorySecondaryMechanic): boolean {
  if (MEMORY_UNLOCK_CFG.secondary.mechanics[mechanic] && !memoryProgressionOpen(a)) return false;
  if (!MEMORY_UNLOCK_CFG.secondary.mechanics[mechanic] || !MEMORY_UNLOCK_CFG.secondary.kinds.includes(kind)) return true;
  // Brandt's Standing Order opens at Proven (Level 5) so players can commission Rare fodder for Font Awakening.
  if (mechanic === 'commission') return memoryProven(a, kind, id);
  return memorySecondaryOwned(a, kind, id);
}

export function memoryCommissionReady(a: Account, kind: MemoryKind, id: string, need: number): boolean {
  if (!memoryProgressionOpen(a) || !memoryDiscovered(a, kind, id)) return false;
  return MEMORY_UNLOCK_CFG.secondary.mechanics.commission && MEMORY_UNLOCK_CFG.secondary.kinds.includes(kind)
    ? memoryProven(a, kind, id) : (a.ledger[gemDropKey(id)] ?? 0) >= need;
}

/** Shared filter for curated Legendary pools (Memories, direct drops, Bounties, Quests). */
export function provenLegendaryPool<T>(a: Account, pool: readonly T[], idOf: (item: T) => string): T[] {
  return pool.filter(item => memoryProven(a, 'skill', idOf(item)));
}

function baseMemoryCandidates(a: Account, def: MemoryUnlockDef): MemoryCandidate[] {
  if (def.tier === 'secondary' && (!MEMORY_UNLOCK_CFG.secondary.vault || !memoryProgressionOpen(a))) return [];
  return memoryCatalog().filter(c => def.tier === 'discovery'
    ? !memoryDiscovered(a, c.kind, c.id)
      && !(FOUNDATIONAL_ARTS_CFG.excludeFromVaultDiscovery && c.kind === 'skill' && isFoundationalSkillId(c.id))
    : MEMORY_UNLOCK_CFG.secondary.kinds.includes(c.kind)
      && memoryDiscovered(a, c.kind, c.id) && !memorySecondaryOwned(a, c.kind, c.id))
    .map(c => ({ ...c, weight: def.weights[c.kind]
      * (MEMORY_UNLOCK_CFG.weighting === 'drop' ? c.weight : 1)
      * (MEMORY_UNLOCK_CFG.weightOverrides[memoryKey(c.kind, c.id)] ?? 1) }))
    .filter(c => Number.isFinite(c.weight) && c.weight > 0);
}

export function memoryUnlockCandidates(a: Account, def: MemoryUnlockDef, opts?: MemoryCandidateOptions): MemoryCandidate[] {
  const base = baseMemoryCandidates(a, def);
  if (def.tier !== 'discovery' || !base.length) return base;
  const banner = opts?.bannerId
    ? memoryBannerById(opts.bannerId) ?? resolveSelectedMemoryBanner(a, opts?.nowMs).def
    : resolveSelectedMemoryBanner(a, opts?.nowMs).def;
  if (banner.cadence === 'standard' || banner.featured.length === 0) return base;
  const lookup = bannerFeaturedLookup(banner);
  const weighted = applyMemoryBannerWeights(base, banner, a.memoryBannerPity ?? 0);
  return weighted.map(c => {
    const ref = lookup.get(memoryKey(c.kind, c.id));
    if (!ref) return c;
    return {
      ...c,
      featured: true,
      ...(ref.spotlight ? { spotlight: true } : {}),
    };
  });
}

/** Called only for a completed, funded purchase. Empty pools consume nothing. */
export function grantMemoryUnlock(
  a: Account,
  def: MemoryUnlockDef,
  random = Math.random,
  nowMs = Date.now(),
): MemoryReceipt | null {
  const base = baseMemoryCandidates(a, def);
  if (!base.length) return null;
  const activeBanner = def.tier === 'discovery' ? resolveSelectedMemoryBanner(a, nowMs).def : undefined;
  const lookup = activeBanner && activeBanner.cadence !== 'standard' ? bannerFeaturedLookup(activeBanner) : undefined;
  const hadUnownedFeatured = !!lookup && base.some(c => lookup.has(memoryKey(c.kind, c.id)));
  const pool = memoryUnlockCandidates(a, def, { nowMs });
  if (!pool.length) return null;
  const roll = random();
  if (!Number.isFinite(roll) || roll < 0 || roll >= 1) return null;
  let cursor = roll * pool.reduce((sum, c) => sum + c.weight, 0);
  const picked = pool.find(c => { cursor -= c.weight; return cursor < 0; }) ?? pool[pool.length - 1];
  if (def.tier === 'discovery') {
    (picked.kind === 'skill' ? a.unlockedSkills : a.unlockedSupports).add(picked.id);
    if (picked.kind === 'skill') a.explicitSkillUnlocks.add(picked.id);
  } else {
    const key = memoryKey(picked.kind, picked.id);
    a.memorySecondary.add(key);
    a.memoryProven.add(key);
  }

  let bannerMeta: Pick<MemoryReceipt, 'bannerId' | 'featured' | 'spotlight'> = {};
  if (def.tier === 'discovery' && activeBanner && activeBanner.cadence !== 'standard') {
    const ref = lookup?.get(memoryKey(picked.kind, picked.id));
    if (ref) {
      a.memoryBannerPity = 0;
      bannerMeta = {
        bannerId: activeBanner.id,
        featured: true,
        ...(ref.spotlight ? { spotlight: true } : {}),
      };
    } else {
      if (hadUnownedFeatured) {
        a.memoryBannerPity = Math.max(0, Math.floor(a.memoryBannerPity ?? 0)) + 1;
      }
      bannerMeta = {
        bannerId: activeBanner.id,
        featured: false,
      };
    }
  }

  const receipt: MemoryReceipt = {
    sequence: (a.memoryReceipts[def.id]?.sequence ?? 0) + 1,
    kind: picked.kind,
    id: picked.id,
    tier: def.tier,
    ...bannerMeta,
  };
  a.memoryReceipts[def.id] = receipt;
  return receipt;
}

/** Stamps the Proven receipt once an Art reaches provenLevel (default 5) on any rarity. */
export function proveMemoryFromLevel(a: Account, id: string, level: number): boolean {
  if (!MEMORY_UNLOCK_CFG.secondary.kinds.includes('skill')
    || level < MEMORY_UNLOCK_CFG.secondary.provenLevel
    || !SKILLS[id] || SKILLS[id].noDrop) return false;
  const key = memoryKey('skill', id);
  if (a.memoryProven.has(key)) return false;
  a.memoryProven.add(key);
  return true;
}

/** Genuine legendary receipts only; never purchases or transfers. Before
 * Proven (Level 5) and Odyssey 2 these remain dormant, retained across saves. */
export function awakenMemoryFromDrop(a: Account, id: string, rarity?: string): boolean {
  if (!MEMORY_UNLOCK_CFG.secondary.legendaryFinds || !MEMORY_UNLOCK_CFG.secondary.kinds.includes('skill')
    || rarity !== 'legendary' || !SKILLS[id] || SKILLS[id].noDrop) return false;
  const key = memoryKey('skill', id);
  if (a.memorySecondary.has(key)) return false;
  // A regional or fixed find may legitimately precede global discovery.
  a.unlockedSkills.add(id);
  a.memorySecondary.add(key);
  return true;
}

/** Deterministic Sacrificial Font 5-Rare → Legendary merge stamps the same Legendary receipt.
 * Allowed even before Level 5 (dormant until Proven + Odyssey 2). */
export function awakenMemoryFromFontMerge(a: Account, id: string, rarity?: string): boolean {
  if (!MEMORY_UNLOCK_CFG.secondary.fontMergeLegendary || !MEMORY_UNLOCK_CFG.secondary.kinds.includes('skill')
    || rarity !== 'legendary' || !SKILLS[id] || SKILLS[id].noDrop) return false;
  const key = memoryKey('skill', id);
  if (a.memorySecondary.has(key)) return false;
  a.memorySecondary.add(key);
  return true;
}

/** Mirrors the session host's gate on remote clients, without copying its account. */
export type MemoryAccess = Partial<Record<MemorySecondaryMechanic, string[] | null>> & { progression?: boolean };
export function memoryAccessView(a: Account): MemoryAccess {
  return { progression: memoryProgressionOpen(a), ...Object.fromEntries(Object.entries(MEMORY_UNLOCK_CFG.secondary.mechanics).map(([mechanic, gated]) => [mechanic,
    !gated || !MEMORY_UNLOCK_CFG.secondary.kinds.includes('skill')
      || (MEMORY_UNLOCK_CFG.debugCodexBypassesSecondary && a.features.has(FEATURE.UNLOCK_ALL_GEMS))
      ? null : memoryProgressionOpen(a)
        ? mechanic === 'commission'
          ? [...a.memoryProven].filter(k => k.startsWith('skill:')).map(k => k.slice(6))
          : [...a.memorySecondary].filter(k => k.startsWith('skill:') && a.memoryProven.has(k)).map(k => k.slice(6))
        : [],
  ])) };
}
