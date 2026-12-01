// ---------------------------------------------------------------------------
// MONSTER RARITY — the elite tier ladder.
//
// Ambient encounters span normal → magic (shared cohort puzzle) → rare
// (singular monstrosity, solo or retinue-master) → champion (empowered rare
// miniboss variant from CHAMPION_MIN_LEVEL onward). CROWNED has 0 ambient
// weight and is reserved strictly for exceptional warbands and apex events;
// slaying one drives the Warbands package unlock (killHandlers + ledger).
//
// STAT DISCIPLINE: rarity damage multipliers are capped at 1.50× across the
// ladder so high-tier elites challenge through readable spatial, defensive,
// reactive and retinue mechanics (engine/eliteAffixes.ts) rather than one-shot
// spikes or un-interactive health sponges.
// ---------------------------------------------------------------------------

import { chance, rand } from '../core/math';
import { mod, type Modifier } from './stats';

export type MonsterRarity = 'normal' | 'magic' | 'rare' | 'champion' | 'crowned';

export interface RarityDef {
  /** Display prefix ('' for normal). */
  label: string;
  /** Selection weight among the non-crowned ambient tiers. */
  weight: number;
  /** Baseline slot ceiling for individual elites (magic cohorts use recipes). */
  affixes: number;
  lifeMul: number;   // final life multiplier
  dmgMul: number;    // final damage multiplier (≤ 1.50× law)
  sizeMul: number;   // body-radius scale
  xpMul: number;     // xp-reward multiplier
  /** Guaranteed bonus gem drops on death. */
  drops: number;
  /** Outline-ring colour drawn by the renderer ('' = none). */
  ring: string;
}

/** Earliest monster/zone level at which ambient Empowered Rare (Champion) rolls unlock. */
export const CHAMPION_MIN_LEVEL = 15;

export const RARITY_DEFS: Record<MonsterRarity, RarityDef> = {
  // Keep total ambient weight at 131 (110 + 12 + 8 + 1) to preserve seeded world stream parity.
  normal:   { label: '',         weight: 110, affixes: 0, lifeMul: 1,    dmgMul: 1,    sizeMul: 1,    xpMul: 1,   drops: 0, ring: '' },
  magic:    { label: 'Magic',    weight: 12,  affixes: 1, lifeMul: 1.7,  dmgMul: 1.2,  sizeMul: 1.08, xpMul: 2,   drops: 0, ring: '#6c9cff' },
  rare:     { label: 'Rare',     weight: 8,   affixes: 3, lifeMul: 2.7,  dmgMul: 1.4,  sizeMul: 1.18, xpMul: 4.5, drops: 1, ring: '#ffd34d' },
  champion: { label: 'Champion', weight: 1,   affixes: 4, lifeMul: 3.4,  dmgMul: 1.5,  sizeMul: 1.26, xpMul: 8,   drops: 1, ring: '#ff8a3d' },
  crowned:  { label: 'Crowned',  weight: 0,   affixes: 5, lifeMul: 3.5,  dmgMul: 1.5,  sizeMul: 1.30, xpMul: 10,  drops: 2, ring: '#e64db4' },
};

export interface Affix { id: string; label: string; mods: Modifier[]; }

/** Minimal fallback modifier rows for headless callers of rarityMods() that do
 *  not pass through World.promoteRarity's categorized EliteAffix conductor. */
export const AFFIXES: Affix[] = [
  { id: 'iron_orbit',       label: 'Iron-Wreathed', mods: [mod('satelliteCount_iron_wake', 'flat', 2)] },
  { id: 'frost_wake',       label: 'Rime-Trailed',  mods: [mod('satelliteCount_rime_wake', 'flat', 1)] },
  { id: 'thunder_obelisk',  label: 'Storm-Pylon',   mods: [mod('satelliteCount_storm_wake', 'flat', 1)] },
  { id: 'barrow_host',      label: 'Barrow-Kept',   mods: [mod('creeperCount_barrow', 'flat', 2)] },
  { id: 'pall_shroud',      label: 'Pall-Bearer',   mods: [mod('auroraCapacity_pall', 'flat', 8)] },
  { id: 'graveglass_ward',  label: 'Glass-Kept',    mods: [mod('guardianCount_graveglass', 'flat', 3)] },
];

/** Chance an explicitly eligible warband/invasion host is led by an exceptional Crowned sovereign. */
const CROWNED_CHANCE = 0.05;

/** Roll an encounter rarity. `crownedEligible` is false on ordinary ambient
 *  zone packs and true only on invasion/warband hosts where an exceptional
 *  warband may field a Crowned sovereign. */
export function rollRarity(crownedEligible: boolean, magicEligible = true, atLevel = 99): MonsterRarity {
  if (crownedEligible && chance(CROWNED_CHANCE)) return 'crowned';
  return rollAmbientRarity(magicEligible, atLevel).rarity;
}

/** Ambient pack rarity roll that also reports the historical stream draw count
 *  (4 draws across the top 2 weight points of the 131-point ambient band) so
 *  level-gated Champion→Rare folds keep seeded world layouts byte-aligned. */
export function rollAmbientRarity(
  magicEligible = true,
  atLevel = 99,
): { rarity: MonsterRarity; streamDraws: number } {
  const tiers: MonsterRarity[] = magicEligible ? ['normal', 'magic', 'rare', 'champion'] : ['normal', 'rare', 'champion'];
  const total = tiers.reduce((s, t) => s + RARITY_DEFS[t].weight, 0);
  const raw = rand(0, total);
  const topTwoBand = raw >= total - 2;
  let r = raw;
  for (const t of tiers) {
    r -= RARITY_DEFS[t].weight;
    if (r < 0) {
      const rarity = t === 'champion' && atLevel < CHAMPION_MIN_LEVEL ? 'rare' : t;
      const streamDraws = topTwoBand && rarity === 'rare' ? 4 : RARITY_DEFS[rarity].affixes;
      return { rarity, streamDraws };
    }
  }
  return { rarity: 'normal', streamDraws: 0 };
}

/** N distinct fallback affixes (clamped to pool size). */
export function pickAffixes(n: number): Affix[] {
  const pool = [...AFFIXES];
  const out: Affix[] = [];
  for (let i = 0; i < n && pool.length > 0; i++) {
    out.push(pool.splice(Math.floor(rand(0, pool.length)), 1)[0]);
  }
  return out;
}

/** Pure tier life/damage multipliers for the actor's 'rarity' StatSheet source. */
export function rarityTierMods(rarity: MonsterRarity): Modifier[] {
  const def = RARITY_DEFS[rarity];
  const mods: Modifier[] = [];
  if (def.lifeMul !== 1) mods.push(mod('life', 'more', def.lifeMul - 1));
  if (def.dmgMul !== 1) mods.push(mod('damage', 'more', def.dmgMul - 1));
  return mods;
}

/** Tier buffs (+ fallback modifier rows when called outside EliteAffixes). */
export function rarityMods(rarity: MonsterRarity, withAffixes = true): Modifier[] {
  const def = RARITY_DEFS[rarity];
  const mods = rarityTierMods(rarity);
  for (const a of pickAffixes(withAffixes ? def.affixes : 0)) mods.push(...a.mods);
  return mods;
}
