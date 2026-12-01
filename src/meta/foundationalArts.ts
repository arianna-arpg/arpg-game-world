// ---------------------------------------------------------------------------
// THE WAYFARER'S REPERTOIRE — Pure per-run goal evaluation, triad resolution,
// and recall-time unlocking for the 24 Early-Growth Foundational Arts.
// ---------------------------------------------------------------------------

import {
  DAY_ONE_FOUNDATIONAL_SKILLS,
  FOUNDATIONAL_ARTS_CFG,
  FOUNDATIONAL_ART_GOALS,
  type FoundationalArtGoalDef,
  type FoundationalGoalCategory,
  type FoundationalTriad,
} from '../data/foundationalArts';
import { ATTRIBUTE_TRIADS, type AttributeId, type Attributes } from '../engine/stats';
import {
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

const START_NODE_TRIAD: Readonly<Record<string, FoundationalTriad>> = {
  str_start: 'strength',
  prw_start: 'strength',
  for_start: 'strength',
  dex_start: 'dexterity',
  fin_start: 'dexterity',
  cha_start: 'dexterity',
  int_start: 'intelligence',
  wis_start: 'intelligence',
  wil_start: 'intelligence',
};

/** Resolve a class template's primary attribute triad (dominant starting triad
 *  sum across `ATTRIBUTE_TRIADS`, tie-broken by `startNode` on the passive star). */
export function classPrimaryTriad(classDef: {
  readonly attributes: Attributes;
  readonly startNode?: string;
}): FoundationalTriad {
  const tiebreak: FoundationalTriad = (classDef.startNode ? START_NODE_TRIAD[classDef.startNode] : undefined) ?? 'strength';
  let bestTriad: FoundationalTriad = tiebreak;
  let bestSum = -1;
  for (const t of ATTRIBUTE_TRIADS) {
    const triad = t.lead as FoundationalTriad;
    const sum = t.members.reduce((acc, a) => acc + (classDef.attributes[a] ?? 0), 0);
    if (sum > bestSum || (sum === bestSum && triad === tiebreak)) {
      bestSum = sum;
      bestTriad = triad;
    }
  }
  return bestTriad;
}

/** Resolve which attribute triad an active Art's requirements belong to
 *  (dominant triad requirement sum; falls back to `fallback` for colorless Arts). */
export function skillTriadOf(
  def: { readonly requirements?: Partial<Record<AttributeId, number>> },
  fallback: FoundationalTriad = 'strength',
): FoundationalTriad {
  const reqs = def.requirements;
  if (!reqs) return fallback;
  let bestTriad: FoundationalTriad = fallback;
  let bestSum = 0;
  for (const t of ATTRIBUTE_TRIADS) {
    const triad = t.lead as FoundationalTriad;
    const sum = t.members.reduce((acc, a) => acc + (reqs[a] ?? 0), 0);
    if (sum > bestSum) {
      bestSum = sum;
      bestTriad = triad;
    }
  }
  return bestSum > 0 ? bestTriad : fallback;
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
  /** True once unlocked on the account (via recall claim, Grand Codex, or dev recipe). */
  unlocked: boolean;
  /** True when the goal's single-run condition is met in `runLedger` (ready to claim on next matching recall). */
  goalMet: boolean;
  /** True when met in the current living run and awaiting a matching triad Memory recall. */
  readyToRecall: boolean;
  /** Best avenue completion fraction in [0, 1] for the active run (or 1 when unlocked). */
  frac: number;
  /** Best avenue current/target integers for compact `current / target` display. */
  current: number;
  target: number;
  /** Spoken progress text, e.g. `14 / 25`, `25 / 25`, or `Unlocked`. */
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

/** Build an isolated per-run probe so lifetime `account.ledger` and `account.features`
 *  never carry progress across runs for Wayfarer's Repertoire goals. */
function makeRunProbe(account: Account, runLedger?: Readonly<Record<string, number>>): Account {
  return {
    ...account,
    features: new Set(),
    ledger: runLedger ?? {},
  };
}

function rowCounts(probe: Account, row: GateRow, met: boolean, frac: number): { current: number; target: number } {
  if (row.level !== undefined) {
    const target = Math.max(1, row.level);
    if (met) return { current: target, target };
    const prefix = reachedLevelKey(0).slice(0, -1);
    let best = 0;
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

/** Read single-run progress for a Foundational Art Goal (`runLedger` omitted => `0` run progress). */
export function foundationalGoalProgress(
  account: Account,
  def: FoundationalArtGoalDef,
  runLedger?: Readonly<Record<string, number>>,
  ownedUnlock: (id: string) => boolean = () => false,
): FoundationalGoalRead {
  const probe = makeRunProbe(account, runLedger);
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
  const readyToRecall = !unlocked && goalMet;
  const effectiveFrac = unlocked || goalMet ? 1 : (bestRow?.frac ?? 0);
  const current = unlocked || goalMet ? (bestRow?.target ?? 1) : (bestRow?.current ?? 0);
  const target = bestRow?.target ?? 1;
  const progressText = unlocked
    ? 'Unlocked'
    : `${current.toLocaleString('en-US')} / ${target.toLocaleString('en-US')}`;
  return {
    def,
    skillId: def.skillId,
    triad: def.triad,
    category: def.category,
    unlocked,
    goalMet,
    readyToRecall,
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
  runLedger?: Readonly<Record<string, number>>,
  ownedUnlock: (id: string) => boolean = () => false,
): FoundationalRepertoireSummary {
  const items = FOUNDATIONAL_ART_GOALS.map(def =>
    foundationalGoalProgress(account, def, runLedger, ownedUnlock));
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

/** Closest unfinished goals (sorted by highest current-run completion fraction, then registration order). */
export function nextFoundationalGoals(
  account: Account,
  limit = FOUNDATIONAL_ARTS_CFG.vaultPreviewCount,
  runLedger?: Readonly<Record<string, number>>,
): FoundationalGoalRead[] {
  return foundationalRepertoireSummary(account, runLedger).items
    .filter(i => !i.unlocked)
    .sort((a, b) => b.frac - a.frac)
    .slice(0, Math.max(0, limit));
}

/** Sync `armedAt` (`goal.id -> seq`) for any unowned Wayfarer's Repertoire goal
 *  whose single-run condition is met in `runLedger`. Already-unlocked goals are
 *  pruned from `armedAt`; already-armed goals keep their original `armedAt` seq. */
export function syncArmedFoundationalGoals(
  account: Account,
  runLedger: Readonly<Record<string, number>>,
  armedAt: Record<string, number>,
  atSeq: number,
  ownedUnlock: (id: string) => boolean = () => false,
): void {
  const probe = makeRunProbe(account, runLedger);
  for (const def of FOUNDATIONAL_ART_GOALS) {
    const alreadyOwned = account.unlockedSkills.has(def.skillId) && account.explicitSkillUnlocks.has(def.skillId);
    if (alreadyOwned) {
      delete armedAt[def.id];
      continue;
    }
    if (armedAt[def.id] !== undefined) continue;
    if (gateMet(probe, def.goals, 'any', ownedUnlock)) {
      armedAt[def.id] = atSeq;
    }
  }
}

/** Return `{ min, max }` arming sequence bounds across currently armed, unowned
 *  goals (filtered to `triadFilter` when recalling a Preformed facet), or `null`
 *  when no applicable goal is armed in this run. */
export function armedSeqBoundsForRecall(
  account: Account,
  armedAt: Readonly<Record<string, number>>,
  triadFilter?: FoundationalTriad,
): { min: number; max: number } | null {
  let min = Infinity;
  let max = -Infinity;
  for (const def of FOUNDATIONAL_ART_GOALS) {
    if (triadFilter !== undefined && def.triad !== triadFilter) continue;
    const seq = armedAt[def.id];
    if (seq === undefined) continue;
    if (account.unlockedSkills.has(def.skillId) && account.explicitSkillUnlocks.has(def.skillId)) continue;
    if (seq < min) min = seq;
    if (seq > max) max = seq;
  }
  return min <= max ? { min, max } : null;
}

/** Claim & permanently unlock the next unowned Foundational Art Goal in `triad`
 *  whose condition has been fulfilled in the current living run (`runLedger`)
 *  and (when provenance tracking `armedAt` is active) whose arming sequence is
 *  `<= unitSeq` so pre-existing Memories never retroactively claim later goals.
 *  Called ONLY when a player actively recalls a Memory whose skill cut hits `triad`. */
export function claimNextFoundationalArtForTriad(
  account: Account,
  triad: FoundationalTriad,
  runLedger: Readonly<Record<string, number>>,
  ownedUnlock: (id: string) => boolean = () => false,
  unitSeq?: number,
  armedAt?: Record<string, number>,
): FoundationalArtGoalDef | null {
  if (!FOUNDATIONAL_ARTS_CFG.grantOnMatchingTriadRecall) return null;
  const probe = makeRunProbe(account, runLedger);
  for (const def of FOUNDATIONAL_ART_GOALS) {
    if (def.triad !== triad) continue;
    const alreadyOwned = account.unlockedSkills.has(def.skillId) && account.explicitSkillUnlocks.has(def.skillId);
    if (alreadyOwned) {
      if (armedAt) delete armedAt[def.id];
      continue;
    }
    if (!gateMet(probe, def.goals, 'any', ownedUnlock)) continue;
    if (armedAt !== undefined) {
      const reqSeq = armedAt[def.id];
      if (reqSeq === undefined || (unitSeq ?? 0) < reqSeq) continue;
      delete armedAt[def.id];
    }
    account.unlockedSkills.add(def.skillId);
    account.explicitSkillUnlocks.add(def.skillId);
    return def;
  }
  return null;
}
