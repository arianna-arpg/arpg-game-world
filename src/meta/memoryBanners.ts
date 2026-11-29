import {
  MEMORY_BANNERS,
  MEMORY_BANNER_CFG,
  type MemoryBannerCadence,
  type MemoryBannerDef,
  type MemoryBannerFeatureRef,
} from '../data/memoryBanners';
import type { MemoryKind } from '../data/memoryUnlocks';
import { isSkillUnlockedForDrop, isSupportUnlockedForDrop, type Account } from './account';

export interface ActiveMemoryBanner {
  def: MemoryBannerDef;
  /** Effective active lane right now ('standard' | 'weekly' | 'special'). */
  lane: MemoryBannerCadence;
  /** True when a 'special' Banner's debut window has ended and it graduated to weekly. */
  graduated: boolean;
  startsAtMs?: number;
  endsAtMs?: number;
  weekNumber?: number;
}

export interface UpcomingBannerScheduleRow {
  banner: MemoryBannerDef;
  graduated: boolean;
  weekNumber: number;
  startsAtMs: number;
  endsAtMs: number;
}

export interface BannerDirectoryEntry {
  banner: MemoryBannerDef;
  activeNow: boolean;
  lane: MemoryBannerCadence;
  graduated: boolean;
  nextStartsAtMs?: number;
  nextEndsAtMs?: number;
  weekNumber?: number;
}

export interface BannerFeaturedProgressItem extends MemoryBannerFeatureRef {
  owned: boolean;
}

export interface BannerFeaturedProgress {
  total: number;
  owned: number;
  remaining: number;
  completed: boolean;
  items: BannerFeaturedProgressItem[];
}

const bannerEntryKey = (kind: MemoryKind, id: string): string => `${kind}:${id}`;

export function bannerFeaturedLookup(def: MemoryBannerDef): Map<string, MemoryBannerFeatureRef> {
  const map = new Map<string, MemoryBannerFeatureRef>();
  for (const ref of def.featured) map.set(bannerEntryKey(ref.kind, ref.id), ref);
  return map;
}

export function calendarWeekWindow(nowMs = Date.now()): {
  weekIndex: number;
  weekNumber: number;
  startsAtMs: number;
  endsAtMs: number;
} {
  const dur = Math.max(60_000, MEMORY_BANNER_CFG.weekDurationMs);
  const weekIndex = Math.floor((nowMs - MEMORY_BANNER_CFG.weekEpochMs) / dur);
  const startsAtMs = MEMORY_BANNER_CFG.weekEpochMs + weekIndex * dur;
  return {
    weekIndex,
    weekNumber: Math.abs(weekIndex) + 1,
    startsAtMs,
    endsAtMs: startsAtMs + dur,
  };
}

function parseWindow(def: MemoryBannerDef): { startsAtMs: number; endsAtMs: number } | null {
  if (!def.window) return null;
  const startsAtMs = Date.parse(def.window.startsAt);
  const endsAtMs = Date.parse(def.window.endsAt);
  if (!Number.isFinite(startsAtMs) || !Number.isFinite(endsAtMs) || endsAtMs <= startsAtMs) return null;
  return { startsAtMs, endsAtMs };
}

/** Banners eligible for the weekly rotation at a given week's Monday boundary:
 *  authored 'weekly' rows first in stable registration order, followed by
 *  graduated 'special' rows ordered by graduation timestamp so newly graduating
 *  Debut Banners append cleanly at the tail without shifting existing indices. */
export function weeklyEligibleBanners(
  weekStartMs: number,
  banners: readonly MemoryBannerDef[] = MEMORY_BANNERS,
): { def: MemoryBannerDef; graduated: boolean }[] {
  const weekly: { def: MemoryBannerDef; graduated: boolean }[] = [];
  const grads: { def: MemoryBannerDef; graduated: boolean; endsAtMs: number }[] = [];
  for (const def of banners) {
    if (def.cadence === 'weekly') {
      weekly.push({ def, graduated: false });
    } else if (def.cadence === 'special' && def.window?.graduateToWeekly) {
      const win = parseWindow(def);
      if (win && win.endsAtMs <= weekStartMs) grads.push({ def, graduated: true, endsAtMs: win.endsAtMs });
    }
  }
  grads.sort((a, b) => a.endsAtMs - b.endsAtMs || a.def.id.localeCompare(b.def.id));
  return [...weekly, ...grads.map(({ def, graduated }) => ({ def, graduated }))];
}

function weeklyPicksFor(
  weekIndex: number,
  weekStartMs: number,
  banners: readonly MemoryBannerDef[],
): { def: MemoryBannerDef; graduated: boolean }[] {
  const pool = weeklyEligibleBanners(weekStartMs, banners);
  if (!pool.length) return [];
  const count = Math.max(0, Math.min(MEMORY_BANNER_CFG.weeklyActiveCount, pool.length));
  if (count <= 0) return [];
  const stride = Math.max(1, count);
  let startIdx: number;
  if (weekIndex >= 0 && weekIndex <= 5000) {
    // Advance deterministically week-by-week from epoch so a graduating Debut
    // Banner appending to `pool` never shifts the modulo cursor onto a recent week.
    const dur = Math.max(60_000, MEMORY_BANNER_CFG.weekDurationMs);
    let cursor = 0;
    for (let w = 1; w <= weekIndex; w++) {
      const wPool = weeklyEligibleBanners(MEMORY_BANNER_CFG.weekEpochMs + w * dur, banners);
      if (wPool.length > 0) cursor = (cursor + stride) % wPool.length;
    }
    startIdx = cursor % pool.length;
  } else {
    startIdx = (((weekIndex * stride) % pool.length) + pool.length) % pool.length;
  }
  const picks: { def: MemoryBannerDef; graduated: boolean }[] = [];
  for (let i = 0; i < count; i++) {
    picks.push(pool[(startIdx + i) % pool.length]);
  }
  return picks;
}

/** All Banners active at `nowMs`, ordered: Special/Debut -> Weekly -> Standard. */
export function activeMemoryBanners(
  nowMs = Date.now(),
  banners: readonly MemoryBannerDef[] = MEMORY_BANNERS,
): ActiveMemoryBanner[] {
  const special: ActiveMemoryBanner[] = [];
  const standard: ActiveMemoryBanner[] = [];

  for (const def of banners) {
    if (def.cadence === 'standard') {
      standard.push({ def, lane: 'standard', graduated: false });
    } else if (def.cadence === 'special') {
      const win = parseWindow(def);
      if (win && nowMs >= win.startsAtMs && nowMs < win.endsAtMs) {
        special.push({
          def,
          lane: 'special',
          graduated: false,
          startsAtMs: win.startsAtMs,
          endsAtMs: win.endsAtMs,
        });
      }
    }
  }

  const week = calendarWeekWindow(nowMs);
  const weekly = weeklyPicksFor(week.weekIndex, week.startsAtMs, banners).map(picked => ({
    def: picked.def,
    lane: 'weekly' as const,
    graduated: picked.graduated,
    startsAtMs: week.startsAtMs,
    endsAtMs: week.endsAtMs,
    weekNumber: week.weekNumber,
  }));

  return [...special, ...weekly, ...standard];
}

/** Active non-standard Banners (Special + Weekly) for Front-Screen & Vault highlights. */
export function featuredMemoryBanners(
  nowMs = Date.now(),
  banners: readonly MemoryBannerDef[] = MEMORY_BANNERS,
): ActiveMemoryBanner[] {
  return activeMemoryBanners(nowMs, banners).filter(b => b.lane !== 'standard');
}

/** Deterministic preview of upcoming weekly rotations (supports multi-slot `weeklyActiveCount`). */
export function upcomingWeeklyBanners(
  nowMs = Date.now(),
  weeks = MEMORY_BANNER_CFG.upcomingPreviewWeeks,
  banners: readonly MemoryBannerDef[] = MEMORY_BANNERS,
): UpcomingBannerScheduleRow[] {
  const current = calendarWeekWindow(nowMs);
  const dur = Math.max(60_000, MEMORY_BANNER_CFG.weekDurationMs);
  const rows: UpcomingBannerScheduleRow[] = [];
  for (let step = 1; step <= Math.max(0, Math.floor(weeks)); step++) {
    const startsAtMs = current.startsAtMs + step * dur;
    const endsAtMs = startsAtMs + dur;
    const weekIndex = current.weekIndex + step;
    const weekNumber = Math.abs(weekIndex) + 1;
    for (const picked of weeklyPicksFor(weekIndex, startsAtMs, banners)) {
      rows.push({
        banner: picked.def,
        graduated: picked.graduated,
        weekNumber,
        startsAtMs,
        endsAtMs,
      });
    }
  }
  return rows;
}

/** Complete directory across ALL authored Banners with each Banner's next scheduled window,
 *  so players can look up when any playstyle or specific Art will next rotate in! */
export function fullBannerCycleDirectory(
  nowMs = Date.now(),
  banners: readonly MemoryBannerDef[] = MEMORY_BANNERS,
): BannerDirectoryEntry[] {
  const active = activeMemoryBanners(nowMs, banners);
  const activeById = new Map(active.map(a => [a.def.id, a] as const));
  const nextById = new Map<string, UpcomingBannerScheduleRow>();
  // Scan enough weeks to cover the full rotation cycle plus any graduating debuts.
  const scanWeeks = Math.max(52, banners.length * 2);
  for (const row of upcomingWeeklyBanners(nowMs, scanWeeks, banners)) {
    if (!nextById.has(row.banner.id)) nextById.set(row.banner.id, row);
  }

  const entries: BannerDirectoryEntry[] = [];
  for (const def of banners) {
    const act = activeById.get(def.id);
    if (act) {
      entries.push({
        banner: def,
        activeNow: true,
        lane: act.lane,
        graduated: act.graduated,
        nextStartsAtMs: act.startsAtMs,
        nextEndsAtMs: act.endsAtMs,
        weekNumber: act.weekNumber,
      });
      continue;
    }
    if (def.cadence === 'special') {
      const win = parseWindow(def);
      if (win && win.startsAtMs > nowMs) {
        entries.push({
          banner: def,
          activeNow: false,
          lane: 'special',
          graduated: false,
          nextStartsAtMs: win.startsAtMs,
          nextEndsAtMs: win.endsAtMs,
        });
        continue;
      }
    }
    const next = nextById.get(def.id);
    entries.push({
      banner: def,
      activeNow: false,
      lane: 'weekly',
      graduated: next?.graduated ?? (def.cadence === 'special'),
      nextStartsAtMs: next?.startsAtMs,
      nextEndsAtMs: next?.endsAtMs,
      weekNumber: next?.weekNumber,
    });
  }
  return entries.sort((a, b) =>
    Number(b.activeNow) - Number(a.activeNow)
    || Number(a.lane === 'standard') - Number(b.lane === 'standard')
    || (a.nextStartsAtMs ?? Infinity) - (b.nextStartsAtMs ?? Infinity));
}

export function memoryBannerById(
  id: string | undefined,
  banners: readonly MemoryBannerDef[] = MEMORY_BANNERS,
): MemoryBannerDef | undefined {
  return id ? banners.find(b => b.id === id) : undefined;
}

/** Resolve the account's currently selected Banner if still active; else fall back to Standard.
 *  Uninitialized accounts (`memoryBannerId === ''`) resolve to Standard in headless engine
 *  calls until a Vault visit auto-attunes the top Debut/Weekly Banner via `ensureVaultDefaultBanner`. */
export function resolveSelectedMemoryBanner(
  account: Pick<Account, 'memoryBannerId'>,
  nowMs = Date.now(),
  banners: readonly MemoryBannerDef[] = MEMORY_BANNERS,
): ActiveMemoryBanner {
  const active = activeMemoryBanners(nowMs, banners);
  if (account.memoryBannerId) {
    const match = active.find(b => b.def.id === account.memoryBannerId);
    if (match) return match;
  }
  return active.find(b => b.def.id === MEMORY_BANNER_CFG.standardBannerId)
    ?? active.find(b => b.lane === 'standard')
    ?? active[0]
    ?? { def: banners[0], lane: 'standard', graduated: false };
}

/** Auto-attune the top Debut/Special or Weekly Banner when opening the Vault on an uninitialized
 *  account (`memoryBannerId === ''`) or after a previously attuned rotating Banner has expired.
 *  Preserves any currently active player selection (including an explicit `'standard'` choice). */
export function ensureVaultDefaultBanner(
  account: Account,
  nowMs = Date.now(),
  banners: readonly MemoryBannerDef[] = MEMORY_BANNERS,
): ActiveMemoryBanner {
  const active = activeMemoryBanners(nowMs, banners);
  if (account.memoryBannerId) {
    const match = active.find(b => b.def.id === account.memoryBannerId);
    if (match) return match;
  }
  const topFeatured = active.find(b => b.lane !== 'standard')
    ?? active.find(b => b.def.id === MEMORY_BANNER_CFG.standardBannerId)
    ?? active[0];
  if (topFeatured) account.memoryBannerId = topFeatured.def.id;
  return topFeatured ?? { def: banners[0], lane: 'standard', graduated: false };
}

/** Persist a player's Banner selection if that Banner is currently active. */
export function selectMemoryBanner(
  account: Account,
  bannerId: string,
  nowMs = Date.now(),
  banners: readonly MemoryBannerDef[] = MEMORY_BANNERS,
): ActiveMemoryBanner {
  const active = activeMemoryBanners(nowMs, banners);
  const target = active.find(b => b.def.id === bannerId);
  if (target) {
    account.memoryBannerId = target.def.id;
    return target;
  }
  return resolveSelectedMemoryBanner(account, nowMs, banners);
}

/** Target combined probability share (0..1) for unowned Featured entries on `def`. */
export function bannerResonanceShare(def: MemoryBannerDef, pity = 0): number {
  if (def.cadence === 'standard' || def.featured.length === 0) return 0;
  const base = Math.max(0, Math.min(1, def.featuredShare ?? MEMORY_BANNER_CFG.featuredShare));
  const steps = MEMORY_BANNER_CFG.resonanceShares;
  const streak = Math.max(0, Math.floor(pity));
  if (!steps.length || streak <= 0) return base;
  const escalated = steps[Math.min(streak, steps.length - 1)];
  return Math.max(base, Math.max(0, Math.min(1, escalated)));
}

/** Max misses required to reach 100% Guaranteed Featured (or steps.length - 1). */
export function bannerResonanceCap(): number {
  return Math.max(1, MEMORY_BANNER_CFG.resonanceShares.length - 1);
}

/** Apply Banner rate-up + Headliner spotlight + Resonance pity weights to a base pool. */
export function applyMemoryBannerWeights<T extends { kind: MemoryKind; id: string; weight: number }>(
  basePool: readonly T[],
  def: MemoryBannerDef,
  pity = 0,
): T[] {
  if (def.cadence === 'standard' || def.featured.length === 0 || basePool.length === 0) {
    return basePool.map(c => ({ ...c }));
  }
  const lookup = bannerFeaturedLookup(def);
  const featured: { item: T; rawWeight: number }[] = [];
  const other: T[] = [];
  const spotlightMult = Math.max(1, MEMORY_BANNER_CFG.spotlightMultiplier);

  for (const c of basePool) {
    const ref = lookup.get(bannerEntryKey(c.kind, c.id));
    if (ref) {
      featured.push({ item: c, rawWeight: c.weight * (ref.spotlight ? spotlightMult : 1) });
    } else {
      other.push(c);
    }
  }

  // If all featured items are already owned (or all non-featured are owned), natural weights hold.
  if (featured.length === 0 || other.length === 0) {
    if (featured.length > 0 && other.length === 0) {
      return featured.map(f => ({ ...f.item, weight: f.rawWeight }));
    }
    return basePool.map(c => ({ ...c }));
  }

  const share = bannerResonanceShare(def, pity);
  if (share <= 0) return basePool.map(c => ({ ...c }));
  if (share >= 1) {
    return featured.map(f => ({ ...f.item, weight: f.rawWeight }));
  }

  const featuredSum = featured.reduce((s, f) => s + f.rawWeight, 0);
  const otherSum = other.reduce((s, c) => s + c.weight, 0);
  if (featuredSum <= 0 || otherSum <= 0) return basePool.map(c => ({ ...c }));

  const scale = basePool.length;
  const featByKey = new Map<string, number>();
  for (const f of featured) {
    featByKey.set(bannerEntryKey(f.item.kind, f.item.id), (f.rawWeight / featuredSum) * share * scale);
  }
  return basePool.map(c => {
    const key = bannerEntryKey(c.kind, c.id);
    const fw = featByKey.get(key);
    return {
      ...c,
      weight: fw !== undefined ? fw : (c.weight / otherSum) * (1 - share) * scale,
    };
  });
}

export function bannerProgress(account: Account, def: MemoryBannerDef): BannerFeaturedProgress {
  const items: BannerFeaturedProgressItem[] = def.featured.map(ref => ({
    ...ref,
    owned: ref.kind === 'skill'
      ? isSkillUnlockedForDrop(account, ref.id)
      : isSupportUnlockedForDrop(account, ref.id),
  }));
  const owned = items.filter(i => i.owned).length;
  const total = items.length;
  const remaining = Math.max(0, total - owned);
  return { total, owned, remaining, completed: total > 0 && remaining === 0, items };
}

export function formatBannerCountdown(endsAtMs: number | undefined, nowMs = Date.now()): string {
  if (endsAtMs === undefined || !Number.isFinite(endsAtMs)) return 'Permanent';
  const diff = Math.max(0, endsAtMs - nowMs);
  const totalMinutes = Math.floor(diff / 60_000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return minutes > 0 ? `${minutes}m` : '<1m';
}

export function formatBannerWindowDate(ms: number): string {
  const d = new Date(ms);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[d.getUTCMonth()]} ${d.getUTCDate()}`;
}
