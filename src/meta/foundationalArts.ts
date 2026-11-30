// ---------------------------------------------------------------------------
// THE WAYFARER'S REPERTOIRE — Pure account progression, progress reads & live
// settlement for Day-1 Foundational Arts and the 24 Early-Growth Art Goals.
// ---------------------------------------------------------------------------

import {
  DAY_ONE_FOUNDATIONAL_SKILLS,
  FOUNDATIONAL_ARTS_CFG,
  FOUNDATIONAL_ART_GOALS,
  type FoundationalArtGoalDef,
  type FoundationalGoalCategory,
  type FoundationalTriad,
} from '../data/foundationalArts';
import {
  gateLevelNeeds,
  gateMet,
  gateRowLabel,
  gateRowMet,
  gateRowProgress,
  type GateRow,
} from './gates';
import {
  isSkillUnlockedForDrop,
  reachedLevelKey,
  type Account,
} from './account';

export const FOUNDATIONAL_CLAIMED_PREFIX = 'foundational_claimed:';
export const foundationalClaimKey = (skillId: string): string => `${FOUNDATIONAL_CLAIMED_PREFIX}${skillId}`;

/** Union of all 11 Day-1 Foundational Arts + 24 Wayfarer's Repertoire Goal Arts. */
export const ALL_FOUNDATIONAL_SKILL_IDS: readonly string[] = [
  ...new Set([
    ...DAY_ONE_FOUNDATIONAL_SKILLS,
    ...FOUNDATIONAL_ART_GOALS.map(g => g.skillId),
  ]),
];

const FOUNDATIONAL_SKILL_SET = new Set<string>(ALL_FOUNDATIONAL_SKILL_IDS);

export function isFoundationalSkillId(id: string): boolean {
  return FOUNDATIONAL_SKILL_SET.has(id);
}

export interface FoundationalGoalRowRead {
  label: string;
  frac: number;
  met: boolean;
  current: number;
  target: number;
}

export interface FoundationalGoalRead {
  def: FoundationalArtGoalDef;
  skillId: string;
  triad: FoundationalTriad;
  category: FoundationalGoalCategory;
  /** True once unlocked on the account (via this goal, Grand Codex, or legacy save). */
  unlocked: boolean;
  /** True when the goal's own gatework condition is currently satisfied. */
  goalMet: boolean;
  /** Best avenue completion fraction in [0, 1]. */
  frac: number;
  /** Best avenue current/target integers for compact `current / target` display. */
  current: number;
  target: number;
  /** Spoken progress text, e.g. `14 / 25` or `Completed`. */
  progressText: string;
  rows: FoundationalGoalRowRead[];
}

export interface FoundationalRepertoireSummary {
  total: number;
  unlocked: number;
  remaining: number;
  completed: boolean;
  items: FoundationalGoalRead[];
}

function rowCounts(probe: Account, row: GateRow, met: boolean, frac: number): { current: number; target: number } {
  if (row.level !== undefined) {
    const target = Math.max(1, row.level);
    if (met) return { current: target, target };
    const prefix = reachedLevelKey(0).slice(0, -1);
    let best = 1;
    for (const k in probe.ledger) {
      if (!k.startsWith(prefix) || (probe.ledger[k] ?? 0) < 1) continue;
      const n = Number(k.slice(prefix.length));
      if (Number.isInteger(n) && n <= target && n > best) best = n;
    }
    return { current: Math.min(target, best), target };
  }
  const target = Math.max(1, row.n ?? 1);
  if (met) return { current: target, target };
  if (row.ledger !== undefined) {
    const raw = Math.max(0, Math.floor(probe.ledger[row.ledger] ?? 0));
    return { current: Math.min(target, raw), target };
  }
  return { current: Math.min(target, Math.floor(frac * target)), target };
}

/** Read live progress for a single Foundational Art Goal. */
export function foundationalGoalProgress(
  account: Account,
  def: FoundationalArtGoalDef,
  ledgerView?: Readonly<Record<string, number>>,
  ownedUnlock: (id: string) => boolean = () => false,
): FoundationalGoalRead {
  const probe: Account = ledgerView ? { ...account, ledger: ledgerView } : account;
  const unlocked = isSkillUnlockedForDrop(account, def.skillId);
  const rows: FoundationalGoalRowRead[] = def.goals.map(r => {
    const met = gateRowMet(probe, r, ownedUnlock);
    const frac = met ? 1 : gateRowProgress(probe, r, ownedUnlock);
    const { current, target } = rowCounts(probe, r, met, frac);
    return {
      label: gateRowLabel(r),
      frac,
      met,
      current,
      target,
    };
  });
  const bestRow = rows.reduce((best, cur) => (cur.frac > best.frac ? cur : best), rows[0]);
  const goalMet = gateMet(probe, def.goals, 'any', ownedUnlock);
  const effectiveFrac = unlocked || goalMet ? 1 : (bestRow?.frac ?? 0);
  const current = unlocked || goalMet ? (bestRow?.target ?? 1) : (bestRow?.current ?? 0);
  const target = bestRow?.target ?? 1;
  const progressText = unlocked
    ? 'Unlocked'
    : target > 1
      ? `${current.toLocaleString('en-US')} / ${target.toLocaleString('en-US')}`
      : '0 / 1';
  return {
    def,
    skillId: def.skillId,
    triad: def.triad,
    category: def.category,
    unlocked,
    goalMet,
    frac: effectiveFrac,
    current,
    target,
    progressText,
    rows,
  };
}

/** Complete Wayfarer's Repertoire summary across all 24 goals. */
export function foundationalRepertoireSummary(
  account: Account,
  ledgerView?: Readonly<Record<string, number>>,
  ownedUnlock: (id: string) => boolean = () => false,
): FoundationalRepertoireSummary {
  const items = FOUNDATIONAL_ART_GOALS.map(def =>
    foundationalGoalProgress(account, def, ledgerView, ownedUnlock));
  const unlocked = items.filter(i => i.unlocked).length;
  const total = items.length;
  const remaining = Math.max(0, total - unlocked);
  return {
    total,
    unlocked,
    remaining,
    completed: total > 0 && remaining === 0,
    items,
  };
}

/** Closest unfinished goals (sorted by highest completion fraction, then registration order). */
export function nextFoundationalGoals(
  account: Account,
  limit = FOUNDATIONAL_ARTS_CFG.vaultPreviewCount,
  ledgerView?: Readonly<Record<string, number>>,
): FoundationalGoalRead[] {
  return foundationalRepertoireSummary(account, ledgerView).items
    .filter(i => !i.unlocked)
    .sort((a, b) => b.frac - a.frac)
    .slice(0, Math.max(0, limit));
}

/** Settle all satisfied Foundational Art Goals onto `account`.
 *  Returns ONLY the goals newly unlocked by this call (each stamped once via
 *  `foundational_claimed:<skillId>`) so callers can drop one unlabelled Rough
 *  Memory per newly earned Art without ever repeating on reload. */
export function settleFoundationalArts(
  account: Account,
  ledgerView?: Readonly<Record<string, number>>,
  ownedUnlock: (id: string) => boolean = () => false,
): FoundationalArtGoalDef[] {
  const probe: Account = ledgerView ? { ...account, ledger: ledgerView } : account;
  const newlyClaimed: FoundationalArtGoalDef[] = [];
  for (const def of FOUNDATIONAL_ART_GOALS) {
    const claimKey = foundationalClaimKey(def.skillId);
    const alreadyOwned = account.unlockedSkills.has(def.skillId) && account.explicitSkillUnlocks.has(def.skillId);
    if (alreadyOwned || (account.ledger[claimKey] ?? 0) >= 1) {
      if (alreadyOwned && !account.ledger[claimKey]) {
        account.ledger[claimKey] = 1;
      }
      continue;
    }
    if (!gateMet(probe, def.goals, 'any', ownedUnlock)) continue;
    account.unlockedSkills.add(def.skillId);
    account.explicitSkillUnlocks.add(def.skillId);
    account.ledger[claimKey] = 1;
    newlyClaimed.push(def);
  }
  return newlyClaimed;
}

/** Level milestones referenced by `FOUNDATIONAL_ART_GOALS`, fed into
 *  `catalogLevelMilestones()` so `World.grantSeatXp` stamps them automatically. */
export function foundationalLevelMilestones(): number[] {
  const out = new Set<number>();
  for (const def of FOUNDATIONAL_ART_GOALS) {
    for (const n of gateLevelNeeds(def.goals)) out.add(n);
  }
  return [...out].sort((a, b) => a - b);
}
