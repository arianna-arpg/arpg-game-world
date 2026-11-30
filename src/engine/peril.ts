// ---------------------------------------------------------------------------
// CONTENT PERIL — DORMANT END-GAME CRUCIBLE DIFFICULTY & LOOT POTENCY SPEC
//
// Self-contained specification reserved for a future end-game progression
// system (Crucible / Ascension tiers). Deliberately detached from baseline
// runs, saves, manifests, and UI right now — during normal and mid-game
// progression, Content Roll Potency comes organically from in-world opt-in
// mechanics (Fractures, Breaches, Descents, Realms, Altars, Elites, Bosses).
//
// Tier design when activated in late end-game:
//  · Calm (-1)     — Relaxed farming: gentler foes, slightly leaner drop rate,
//                    baseline roll odds (every ilvl-legal top tier still rollable).
//  · Standard (0)  — Default world balance: exact 1.0x enemy stats, 1.0x drops,
//                    0 bonus potency (byte-identical baseline).
//  · Tempered (1)  — End-game tier I: tougher foes (+35% life, +15% dmg) in
//                    exchange for +20% drop volume and +0.55 Roll Potency.
//  · Harrowed (2)  — End-game tier II: +85% life, +32% dmg, +8% speed ->
//                    +45% drop volume and +1.15 Roll Potency.
//  · Crucible (3)  — End-game tier III: +160% life, +52% dmg, +12% speed ->
//                    +75% drop volume and +1.85 Roll Potency.
//  · Cataclysm (4) — Pinnacle end-game: +275% life, +78% dmg, +16% speed ->
//                    +115% drop volume and +2.75 Roll Potency.
// ---------------------------------------------------------------------------

import { mod, type Modifier } from './stats';

export type PerilTier = -1 | 0 | 1 | 2 | 3 | 4;

export interface PerilSpec {
  tier: PerilTier;
  id: 'calm' | 'standard' | 'tempered' | 'harrowed' | 'crucible' | 'cataclysm';
  label: string;
  color: string;
  enemyLifeMul: number;
  enemyDmgMul: number;
  enemySpeedInc: number;
  /** Content Drop Quantity multiplier (folds into World.rollDrops bounty). */
  bountyMul: number;
  /** Content Affix & Base Roll Potency (feeds RollItemOpts.potency across all rarities). */
  potencyBonus: number;
  summary: string;
}

export const PERIL_SPECS: readonly PerilSpec[] = [
  {
    tier: -1,
    id: 'calm',
    label: 'Calm',
    color: '#8cc8b4',
    enemyLifeMul: 0.80,
    enemyDmgMul: 0.85,
    enemySpeedInc: 0,
    bountyMul: 0.80,
    potencyBonus: 0,
    summary: 'Relaxed pace: -20% enemy life, -15% enemy damage, 80% drop rate, natural affix odds (all top tiers still rollable).',
  },
  {
    tier: 0,
    id: 'standard',
    label: 'Standard',
    color: '#d8d2c2',
    enemyLifeMul: 1.0,
    enemyDmgMul: 1.0,
    enemySpeedInc: 0,
    bountyMul: 1.0,
    potencyBonus: 0,
    summary: 'Standard expedition threat, drop volume, and baseline roll distributions.',
  },
  {
    tier: 1,
    id: 'tempered',
    label: 'Tempered',
    color: '#9ad8ff',
    enemyLifeMul: 1.35,
    enemyDmgMul: 1.15,
    enemySpeedInc: 0.04,
    bountyMul: 1.20,
    potencyBonus: 0.55,
    summary: '+35% enemy life, +15% damage, +4% speed · +20% drop volume & +55% Roll Potency.',
  },
  {
    tier: 2,
    id: 'harrowed',
    label: 'Harrowed',
    color: '#ffd36a',
    enemyLifeMul: 1.85,
    enemyDmgMul: 1.32,
    enemySpeedInc: 0.08,
    bountyMul: 1.45,
    potencyBonus: 1.15,
    summary: '+85% enemy life, +32% damage, +8% speed · +45% drop volume & +115% Roll Potency.',
  },
  {
    tier: 3,
    id: 'crucible',
    label: 'Crucible',
    color: '#ff9650',
    enemyLifeMul: 2.60,
    enemyDmgMul: 1.52,
    enemySpeedInc: 0.12,
    bountyMul: 1.75,
    potencyBonus: 1.85,
    summary: '+160% enemy life, +52% damage, +12% speed · +75% drop volume & +185% Roll Potency.',
  },
  {
    tier: 4,
    id: 'cataclysm',
    label: 'Cataclysm',
    color: '#e85d75',
    enemyLifeMul: 3.75,
    enemyDmgMul: 1.78,
    enemySpeedInc: 0.16,
    bountyMul: 2.15,
    potencyBonus: 2.75,
    summary: '+275% enemy life, +78% damage, +16% speed · +115% drop volume & +275% Roll Potency.',
  },
];

export const PERIL_TIER_IDS: readonly PerilTier[] = [-1, 0, 1, 2, 3, 4];

const PERIL_BY_TIER = new Map<PerilTier, PerilSpec>(PERIL_SPECS.map(s => [s.tier, s]));

export function clampPerilTier(raw: unknown): PerilTier {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 0;
  const n = Math.round(raw);
  if (n < -1) return -1;
  if (n > 4) return 4;
  return n as PerilTier;
}

export function perilSpecFor(tier: PerilTier): PerilSpec {
  return PERIL_BY_TIER.get(clampPerilTier(tier)) ?? PERIL_SPECS[1];
}

/** StatSheet modifiers applied to hostile non-minion actors in combat zones.
 *  Returns empty array at Standard (`0`) so baseline play is byte-identical. */
export function perilEnemyMods(tier: PerilTier): Modifier[] {
  const spec = perilSpecFor(tier);
  if (spec.tier === 0) return [];
  const out: Modifier[] = [];
  if (spec.enemyLifeMul !== 1) out.push(mod('life', 'more', spec.enemyLifeMul - 1));
  if (spec.enemyDmgMul !== 1) out.push(mod('damage', 'more', spec.enemyDmgMul - 1));
  if (spec.enemySpeedInc !== 0) {
    out.push(
      mod('attackSpeed', 'increased', spec.enemySpeedInc),
      mod('castSpeed', 'increased', spec.enemySpeedInc),
      mod('moveSpeed', 'increased', spec.enemySpeedInc * 0.75),
    );
  }
  return out;
}
